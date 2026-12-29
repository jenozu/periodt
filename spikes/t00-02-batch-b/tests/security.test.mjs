import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import net from 'node:net';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import { createService, hashInvite, newInvite, withActor } from '../service.mjs';

const origin='https://periodt.example.invalid';
const password='synthetic-password-123';
const email = name => name+'@example.invalid';
const creds=()=>randomBytes(32).toString('hex');
const freePort=async()=>{const server=net.createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;await new Promise(r=>server.close(r));return port;};

test('Batch B actual PostgreSQL and Better Auth integration',async t=>{
  const temp=await mkdtemp(join(tmpdir(),'periodt-batch-b-'));
  const port=await freePort();
  const server=new EmbeddedPostgres({databaseDir:join(temp,'db'),user:'postgres',password:creds(),port,persistent:false,authMethod:'scram-sha-256',
    postgresFlags:['-h','127.0.0.1','-c','unix_socket_directories='],initdbFlags:['--encoding=UTF8','--locale=C'],onLog:()=>{},onError:()=>{}});
  const pools=[];
  let admin, started=false;
  try {
    await server.initialise(); await server.start(); started=true;
    admin=server.getPgClient(); await admin.connect();
    await admin.query(await readFile(new URL('../migration.sql',import.meta.url),'utf8'));
    console.log('PostgreSQL:',(await admin.query('SHOW server_version')).rows[0].server_version, 'encoding:', (await admin.query('SHOW server_encoding')).rows[0].server_encoding);
    for (const role of ['periodt_auth','periodt_enroll','periodt_data']) {
      const pass=creds(); await admin.query(`ALTER ROLE ${role} LOGIN PASSWORD '${pass}'`);
      pools.push(new pg.Pool({host:'127.0.0.1',port,database:'postgres',user:role,password:pass,max:role==='periodt_enroll'?2:1}));
    }
    const [authPool,enrollPool,dataPool]=pools;
    const handler=createService({authPool,enrollPool,dataPool,origin,secret:creds()});
    const request=(path,{body,cookie,from=origin,extra={}}={})=>handler(new Request(origin+path,{
      method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'content-type':'application/json',origin:from}),...(cookie?{cookie}:{}),...extra},
      ...(body===undefined?{}:{body:JSON.stringify(body)})}));
    const call=async(path,args,status)=>{const r=await request(path,args);assert.equal(r.status,status,path+' '+await r.clone().text());assert.equal(r.headers.get('cache-control'),'no-store');return r;};
    const seed=async(name,{expires=3600,revoked=false}={})=>{
      const token=newInvite();
      await admin.query("INSERT INTO periodt.invitations(token_hash,email,kind,expires_at,revoked_at) VALUES($1,$2,'owner',clock_timestamp()+$3*interval '1 second',CASE WHEN $4 THEN clock_timestamp() END)",[hashInvite(token),email(name),expires,revoked]);
      return token;
    };
    const enroll=(name,token,extra={})=>({body:{token,email:email(name),name,password,...extra}});
    const signin=async name=>{
      const r=await call('/api/auth/sign-in/email',{body:{email:email(name),password}},200);
      const c=r.headers.getSetCookie().find(x=>x.includes('session_token='));
      assert.ok(c); assert.match(c,/Secure/i);assert.match(c,/HttpOnly/i);assert.match(c,/SameSite=Strict/i);assert.match(c,/Path=\//i);
      assert.match(c,/^__Secure-/);assert.doesNotMatch(c,/Domain=/i);
      assert.deepEqual(await r.json(),{signedIn:true});
      const cookie=c.split(';')[0];
      const profile=await (await call('/api/auth/get-session',{cookie},200)).json();
      return {cookie,...profile};
    };
    let a,b,p,q;
    await t.test('default deny; missing, expired, revoked and mismatched invite; CSRF',async()=>{
      await call('/api/auth/sign-up/email',{body:{email:email('x'),password,name:'x'}},404);
      await call('/private',{},401);
      await call('/api/auth/sign-in/email',{body:{email:email('unknown'),password}},401);
      await call('/enroll',enroll('x',newInvite()),403);
      await call('/enroll',enroll('expired',await seed('expired',{expires:-1})),403);
      await call('/enroll',enroll('revoked',await seed('revoked',{revoked:true})),403);
      const token=await seed('a');
      await call('/enroll',enroll('wrong',token),403);
      await call('/enroll',{...enroll('a',token),from:'https://evil.invalid'},403);
      await call('/enroll',{...enroll('a',token),extra:{'sec-fetch-site':'cross-site'}},403);
      await call('/api/auth/sign-in/email',{body:{email:email('a'),password},from:'https://evil.invalid'},403);
      await call('/enroll',enroll('a',token,{kind:'partner'}),201);
      await call('/enroll',enroll('a',token),403);
      await call('/api/auth/sign-in/email',{body:{email:email('a'),password:'synthetic-wrong-password'}},401);
      a=await signin('a');assert.equal(a.kind,'owner');
      const tokenB=await seed('b');
      const race=await Promise.all([request('/enroll',enroll('b',tokenB)),request('/enroll',enroll('b',tokenB))]);
      assert.deepEqual(race.map(r=>r.status).sort(),[201,403]);
      b=await signin('b');assert.notEqual(a.id,b.id);
      assert.equal((await admin.query('SELECT count(*)::int AS n FROM identity_auth."user"')).rows[0].n,2);
      assert.equal((await admin.query('SELECT count(*)::int AS n FROM identity_auth.account WHERE password=$1',[password])).rows[0].n,0);
    });
    await t.test('owner-issued partner invites, revocation, no implicit consent',async()=>{
      const issue=async(owner,name)=>(await (await call('/invitations',{cookie:owner.cookie,body:{email:email(name),kind:'owner'}},201)).json()).token;
      const gone=await issue(a,'gone');
      await call('/invitations/revoke',{cookie:b.cookie,body:{token:gone}},404);
      await call('/invitations/revoke',{cookie:a.cookie,body:{token:gone}},200);
      await call('/enroll',enroll('gone',gone),403);
      const token=await issue(a,'p');
      await call('/enroll',enroll('p',token,{kind:'owner',ownerId:b.id}),201);
      p=await signin('p');assert.equal(p.kind,'partner');
      const token2=await issue(b,'q');await call('/enroll',enroll('q',token2),201);
      q=await signin('q');assert.equal(q.kind,'partner');
      await call('/enroll',enroll('p',token),403);
      assert.equal((await admin.query('SELECT count(*)::int AS n FROM periodt.invitations WHERE token_hash=$1',[token])).rows[0].n,0);
      await call('/invitations',{cookie:p.cookie,body:{email:email('z')}},403);
      assert.deepEqual(await (await call('/shared',{cookie:p.cookie},200)).json(),[]);
    });
    await t.test('owner isolation, direct SQL cross-account write rejection and pooled context reset',async()=>{
      for(const owner of [a,b]) await call('/private',{cookie:owner.cookie,body:{id:owner.id,ownerId:owner===a?b.id:a.id,marker:'synthetic-private'}},201);
      assert.deepEqual((await (await call('/private',{cookie:a.cookie},200)).json()).map(r=>r.ownerId),[a.id]);
      await call('/private',{cookie:p.cookie},403);
      await call('/private',{cookie:p.cookie,body:{id:'forbidden',marker:'synthetic-no'}},403);
      const run=(actor,sql,params=[])=>withActor(dataPool,actor,(_,c)=>c.query(sql,params));
      const first=await run(a.id,'SELECT pg_backend_pid() AS pid, owner_id FROM periodt.private_records');
      assert.equal(first.rows[0].owner_id,a.id);
      assert.equal((await run(a.id,'SELECT * FROM periodt.private_records WHERE owner_id=$1',[b.id])).rowCount,0);
      assert.equal((await run(a.id,'UPDATE periodt.private_records SET marker=$1 WHERE owner_id=$2',['forged',b.id])).rowCount,0);
      assert.equal((await run(a.id,'DELETE FROM periodt.private_records WHERE owner_id=$1',[b.id])).rowCount,0);
      await assert.rejects(run(a.id,'INSERT INTO periodt.private_records VALUES($1,$2,$3)',['forged',b.id,'synthetic-no']),{code:'42501'});
      await assert.rejects(run(p.id,'INSERT INTO periodt.private_records VALUES($1,$2,$3)',['forged',p.id,'synthetic-no']),{code:'42501'});
      await assert.rejects(run(p.id,'UPDATE periodt.profiles SET kind=\'owner\''),{code:'42501'});
      const raw=await dataPool.query("SELECT pg_backend_pid() AS pid, nullif(current_setting('periodt.actor',true),'') AS actor");
      assert.equal(raw.rows[0].pid,first.rows[0].pid);assert.equal(raw.rows[0].actor,null);
      assert.equal((await run(null,'SELECT * FROM periodt.private_records')).rowCount,0);
      const second=await run(b.id,'SELECT pg_backend_pid() AS pid, owner_id FROM periodt.private_records');
      assert.equal(second.rows[0].pid,first.rows[0].pid);assert.equal(second.rows[0].owner_id,b.id);
      assert.equal((await run(null,'SELECT * FROM periodt.private_records')).rowCount,0);
      assert.equal((await run(p.id,'SELECT * FROM periodt.private_records')).rowCount,0);
      await assert.rejects(dataPool.query('SELECT * FROM identity_auth.session'),{code:'42501'});
      await assert.rejects(authPool.query('SELECT * FROM periodt.private_records'),{code:'42501'});
      await assert.rejects(enrollPool.query('SELECT * FROM periodt.private_records'),{code:'42501'});
      await assert.rejects(dataPool.query('SET ROLE periodt_auth'),{code:'42501'});
      await assert.rejects(dataPool.query('TRUNCATE periodt.private_records'),{code:'42501'});
      await assert.rejects(authPool.query('INSERT INTO identity_auth."user" (id) VALUES ($1)',['forged']),{code:'42501'});
      await assert.rejects(withActor(dataPool,a.id,(_,c)=>c.query('SET LOCAL row_security=off').then(()=>c.query('SELECT * FROM periodt.private_records'))),{code:'42501'});
      const roles=await admin.query("SELECT rolname,rolsuper,rolbypassrls,rolcreaterole,rolcreatedb FROM pg_roles WHERE rolname LIKE 'periodt_%'");
      assert.equal(roles.rowCount,3);
      for(const r of roles.rows) assert.ok(!r.rolsuper&&!r.rolbypassrls&&!r.rolcreaterole&&!r.rolcreatedb);
      assert.equal((await admin.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='periodt' AND c.relkind='r' AND c.relrowsecurity AND c.relforcerowsecurity")).rows[0].n,6);
    });
    await t.test('explicit category permission, wrong recipient, expiry, grant and pairing revocation',async()=>{
      for(const owner of [a,b]) for(const category of ['calendar','support']) await call('/projection',{cookie:owner.cookie,body:{category,marker:'synthetic-'+category}},201);
      const shared=async partner=>await (await call('/shared',{cookie:partner.cookie},200)).json();
      assert.deepEqual(await shared(p),[]);
      await call('/grants',{cookie:a.cookie,body:{partnerId:p.id,category:'calendar',consent:false}},400);
      await call('/grants',{cookie:p.cookie,body:{partnerId:p.id,category:'calendar',consent:true}},403);
      await call('/grants',{cookie:a.cookie,body:{partnerId:q.id,category:'calendar',consent:true}},403);
      await call('/grants',{cookie:a.cookie,body:{partnerId:p.id,category:'journal',consent:true}},400);
      await call('/grants',{cookie:a.cookie,body:{partnerId:p.id,category:'calendar',consent:true}},201);
      assert.deepEqual(await shared(p),[{ownerId:a.id,category:'calendar',marker:'synthetic-calendar'}]);
      assert.deepEqual(await shared(q),[]);
      await assert.rejects(withActor(dataPool,p.id,(_,c)=>c.query("INSERT INTO periodt.grants(owner_id,partner_id,category,expires_at) VALUES($1,$2,'support',clock_timestamp()+interval '1 hour')",[a.id,p.id])),{code:'42501'});
      assert.equal((await withActor(dataPool,p.id,(_,c)=>c.query("UPDATE periodt.projections SET marker='synthetic-tampered'"))).rowCount,0);
      await call('/grants/revoke',{cookie:b.cookie,body:{partnerId:p.id,category:'calendar'}},404);
      await call('/grants/revoke',{cookie:a.cookie,body:{partnerId:p.id,category:'calendar'}},200);
      assert.equal((await withActor(dataPool,a.id,(_,c)=>c.query('UPDATE periodt.grants SET revoked_at=NULL WHERE partner_id=$1',[p.id]))).rowCount,0);
      assert.deepEqual(await shared(p),[]);
      await call('/grants',{cookie:a.cookie,body:{partnerId:p.id,category:'support',consent:true}},201);
      assert.equal((await shared(p)).length,1);
      await admin.query("UPDATE periodt.grants SET expires_at=clock_timestamp()-interval '1 second' WHERE owner_id=$1 AND category='support'",[a.id]);
      assert.deepEqual(await shared(p),[]);
      await call('/grants',{cookie:b.cookie,body:{partnerId:q.id,category:'calendar',consent:true}},201);
      assert.equal((await shared(q)).length,1);
      await call('/pairings/revoke',{cookie:b.cookie,body:{partnerId:q.id}},200);
      assert.deepEqual(await shared(q),[]);
    });
    await t.test('invalid, expired and revoked session cookies rejected; CSRF on protected mutation',async()=>{
      await call('/private',{cookie:a.cookie+'tampered'},401);
      await call('/private',{cookie:a.cookie,body:{id:'csrf',marker:'synthetic-no'},from:'https://evil.invalid'},403);
      await call('/api/auth/sign-out',{cookie:a.cookie,body:{},from:'https://evil.invalid'},403);
      await call('/api/auth/sign-out',{cookie:a.cookie,body:{}},200);
      await call('/private',{cookie:a.cookie},401);
      await admin.query("UPDATE identity_auth.session SET expires_at=clock_timestamp()-interval '1 second' WHERE user_id=$1",[b.id]);
      await call('/private',{cookie:b.cookie},401);
      await admin.query('DELETE FROM identity_auth.session WHERE user_id=$1',[p.id]);
      await call('/shared',{cookie:p.cookie},401);
    });
  } finally {
    await Promise.all(pools.map(p=>p.end()));
    if(admin) await admin.end();
    if(started) await server.stop();
    await rm(temp,{recursive:true,force:true});
  }
});
