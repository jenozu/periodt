import { randomBytes, createHash } from 'node:crypto';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import { authSchema, profiles, privateRecords, projections } from './schema.mjs';

export const hashInvite = token => createHash('sha256').update(token).digest('hex');
export const newInvite = () => randomBytes(32).toString('base64url');
const tokenValid = token => typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token);
const emailValid = email => typeof email === 'string' && /^[^\s@]+@[^\s@]+\.invalid$/.test(email) && email.length <= 254;
const categoryValid = category => ['calendar','support'].includes(category);
const markerValid = marker => typeof marker === 'string' && /^synthetic-[a-z0-9-]{1,64}$/.test(marker);
const idValid = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(id);
const json = (status, body, cookies = []) => {
  const headers = new Headers({'content-type':'application/json','cache-control':'no-store', 'x-content-type-options':'nosniff'});
  for (const cookie of cookies) headers.append('set-cookie',cookie);
  return new Response(JSON.stringify(body), {status,headers});
};
const reject = (status) => json(status,{error: ({400:'invalid_request',401:'unauthenticated',403:'forbidden',404:'not_found',409:'conflict',429:'rate_limited',500:'internal_error'})[status] ?? 'request_rejected'});
const options = (db, config, enrollment = false) => ({
  database: drizzleAdapter(db, {provider:'pg', schema:authSchema, transaction:!enrollment}),
  baseURL:config.origin, secret:config.secret, trustedOrigins:[config.origin],
  emailAndPassword:{enabled:true, disableSignUp:!enrollment, autoSignIn:false, minPasswordLength:12, maxPasswordLength:128},
  session:{expiresIn:3600, disableSessionRefresh:true, cookieCache:{enabled:false}},
  advanced:{useSecureCookies:true, defaultCookieAttributes:{httpOnly:true,secure:true,sameSite:'strict',path:'/'}},
  telemetry:{enabled:false}, logger:{disabled:true},
  rateLimit:{enabled:!enrollment,window:60,max:100,customRules:{'/sign-in/email':{window:60,max:10}}}
});

// GUC context is a trusted server assertion, not a credential, never client supplied.
export async function withActor(pool, actor, fn) {
  const client = await pool.connect();
  let failed = false;
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('periodt.actor', $1, true)", [actor ?? '']);
    const result = await fn(drizzle(client), client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch { failed = true; }
    throw error;
  } finally { client.release(failed); }
}

export function createService({authPool,enrollPool,dataPool,origin,secret}) {
  if (new URL(origin).origin !== origin || !origin.startsWith('https://') || secret.length < 32) throw new Error('HTTPS and random secret required');
  const config = {origin,secret};
  const auth = betterAuth(options(drizzle(authPool),config));
  let enrollmentWindow = Date.now(), enrollmentAttempts = 0;
  async function enroll(body) {
    const {token,email,password,name} = body;
    if (!tokenValid(token) || !emailValid(email) || typeof password !== 'string' || password.length < 12 || password.length > 128 ||
        typeof name !== 'string' || name.length > 80 || !name.trim()) return reject(400);
    if (Date.now()-enrollmentWindow > 60000) { enrollmentWindow=Date.now(); enrollmentAttempts=0; }
    if (++enrollmentAttempts > 40) return reject(429);
    const client = await enrollPool.connect();
    let failed = false;
    try {
      await client.query('BEGIN');
      const hash = hashInvite(token);
      const {rows:[invite]} = await client.query(
        'SELECT * FROM periodt.invitations WHERE token_hash=$1 AND email=$2 AND consumed_at IS NULL AND revoked_at IS NULL AND expires_at>clock_timestamp() FOR UPDATE',
        [hash,email.toLowerCase()]);
      if (!invite) { await client.query('ROLLBACK'); return reject(403); }
      const existing = await client.query('SELECT id FROM identity_auth."user" WHERE email=$1',[invite.email]);
      if (existing.rowCount) { await client.query('ROLLBACK'); return reject(403); }
      // The only enabled sign-up instance is private, bound to this transaction.
      const internal = betterAuth(options(drizzle(client),config,true));
      const result = await internal.api.signUpEmail({body:{email:invite.email,password,name}});
      const userId = result.user.id;
      await client.query('INSERT INTO periodt.profiles(id,kind) VALUES($1,$2)',[userId,invite.kind]);
      if (invite.kind==='partner') await client.query('INSERT INTO periodt.pairings(owner_id,partner_id) VALUES($1,$2)',[invite.owner_id,userId]);
      const consumed = await client.query('UPDATE periodt.invitations SET consumed_at=clock_timestamp() WHERE token_hash=$1 AND consumed_at IS NULL AND revoked_at IS NULL AND expires_at>clock_timestamp()',[hash]);
      if (consumed.rowCount!==1) { await client.query('ROLLBACK'); return reject(403); }
      await client.query('COMMIT');
      return json(201,{registered:true});
    } catch (error) {
      try { await client.query('ROLLBACK'); } catch { failed=true; }
      return reject(error.code==='23505'?403:500);
    } finally { client.release(failed); }
  }
  return async function handler(request) {
    try {
      const url = new URL(request.url);
      if (url.origin !== origin) return reject(403);
      const path=url.pathname, method=request.method;
      if (!['GET','POST'].includes(method)) return reject(404);
      if (method==='POST' && (request.headers.get('origin')!==origin || request.headers.get('sec-fetch-site')==='cross-site' ||
          !request.headers.get('content-type')?.startsWith('application/json'))) return reject(403);
      if (path==='/enroll' && method==='POST') return await enroll(await request.json());
      if (path==='/api/auth/sign-in/email' && method==='POST') {
        const body=await request.clone().json();
        if (!emailValid(body.email) || typeof body.password!=='string') return reject(400);
        // Ignore unneeded input including callback URLs and remember-me overrides.
        const response=await auth.handler(new Request(url,{method,headers:request.headers,body:JSON.stringify({email:body.email,password:body.password})}));
        if (!response.ok) return reject(response.status);
        return json(200,{signedIn:true},response.headers.getSetCookie());
      }
      if (path==='/api/auth/sign-out' && method==='POST') {
        const response=await auth.handler(request);
        return response.ok ? json(200,{signedOut:true},response.headers.getSetCookie()) : reject(response.status);
      }
      // Public auth surface is an exact allowlist; Better Auth signup and other endpoints are inaccessible.
      if (path.startsWith('/api/auth/') && !(path==='/api/auth/get-session' && method==='GET')) return reject(404);
      const session=await auth.api.getSession({headers:request.headers});
      if (!session) return reject(401);
      return await withActor(dataPool,session.user.id,async (db,client)=>{
        const [profile]=await db.select().from(profiles).where(eq(profiles.id,session.user.id));
        if (!profile) return reject(403);
        if (path==='/api/auth/get-session' && method==='GET') return json(200,{id:profile.id,kind:profile.kind});
        if (path==='/shared' && method==='GET' && profile.kind==='partner') return json(200,await db.select().from(projections));
        if (profile.kind!=='owner') return reject(403);
        if (path==='/private' && method==='GET') return json(200,await db.select().from(privateRecords));
        if (method!=='POST') return reject(404);
        const b=await request.json();
        if (path==='/private' && idValid(b.id) && markerValid(b.marker)) {
          await db.insert(privateRecords).values({id:b.id,ownerId:profile.id,marker:b.marker});
          return json(201,{created:true});
        }
        if (path==='/projection' && categoryValid(b.category) && markerValid(b.marker)) {
          await db.insert(projections).values({ownerId:profile.id,category:b.category,marker:b.marker});
          return json(201,{created:true});
        }
        if (path==='/invitations' && emailValid(b.email)) {
          const token=newInvite();
          await client.query("INSERT INTO periodt.invitations(token_hash,email,kind,owner_id,expires_at) VALUES($1,$2,'partner',$3,clock_timestamp()+interval '1 hour')",[hashInvite(token),b.email.toLowerCase(),profile.id]);
          return json(201,{token});
        }
        if (path==='/invitations/revoke' && tokenValid(b.token)) {
          const result=await client.query('UPDATE periodt.invitations SET revoked_at=clock_timestamp() WHERE token_hash=$1',[hashInvite(b.token)]);
          return result.rowCount===1?json(200,{revoked:true}):reject(404);
        }
        if (path==='/grants' && idValid(b.partnerId) && categoryValid(b.category) && b.consent===true) {
          await client.query("INSERT INTO periodt.grants(owner_id,partner_id,category,expires_at) VALUES($1,$2,$3,clock_timestamp()+interval '1 hour')",[profile.id,b.partnerId,b.category]);
          return json(201,{granted:true});
        }
        if (path==='/grants/revoke' && idValid(b.partnerId) && categoryValid(b.category)) {
          const result=await client.query('UPDATE periodt.grants SET revoked_at=clock_timestamp() WHERE owner_id=$1 AND partner_id=$2 AND category=$3',[profile.id,b.partnerId,b.category]);
          return result.rowCount===1?json(200,{revoked:true}):reject(404);
        }
        if (path==='/pairings/revoke' && idValid(b.partnerId)) {
          const result=await client.query('UPDATE periodt.pairings SET revoked_at=clock_timestamp() WHERE owner_id=$1 AND partner_id=$2',[profile.id,b.partnerId]);
          return result.rowCount===1?json(200,{revoked:true}):reject(404);
        }
        return reject(400);
      });
    } catch (error) {
      return reject(error instanceof SyntaxError?400:error.code==='42501'?403:error.code==='23505'?409:500);
    }
  };
}
