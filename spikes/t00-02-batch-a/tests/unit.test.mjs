import test from 'node:test';
import assert from 'node:assert/strict';
import {deriveKey,randomSalt,seal,openEnvelope} from '../public/crypto.mjs';
import {readTheme,writeTheme,THEME_KEY} from '../public/themes.mjs';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import 'fake-indexeddb/auto';
import {unlock,saveFixture,readFixture,purgeVault,DB_NAME} from '../public/vault.mjs';
const phrase='invented-test-passphrase';
test('AES-GCM round trip, wrong key, tamper and record binding',async()=>{
 const salt=randomSalt(),key=await deriveKey(phrase,salt),wrong=await deriveKey('different-test-passphrase',salt);
 const value={marker:'SYNTHETIC_ONLY'},a=await seal(key,'a',value),b=await seal(key,'a',value);
 assert.equal(key.extractable,false);assert.notDeepEqual(a.iv,b.iv);assert.deepEqual(await openEnvelope(key,'a',a),value);
 await assert.rejects(openEnvelope(wrong,'a',a));await assert.rejects(openEnvelope(key,'b',{...a,id:'b'}));
 const tampered=a.ciphertext.slice(0);new Uint8Array(tampered)[0]^=1;
 await assert.rejects(openEnvelope(key,'a',{...a,ciphertext:tampered}));
 await assert.rejects(deriveKey('short',salt));
});
function req(request){return new Promise((resolve,reject)=>{request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
async function raw(){
 const db=await req(indexedDB.open(DB_NAME,1));
 try{const tx=db.transaction(['meta','records','outbox'],'readonly');
 return await Promise.all(['meta','records','outbox'].map(n=>req(tx.objectStore(n).getAll())));}
 finally{db.close();}
}
test('IndexedDB emulator persistence, encrypted records/outbox, purge and stale session',async()=>{
 const first=await unlock(phrase);assert.equal(await readFixture(first),null);
 await saveFixture(first,1);const reloaded=await unlock(phrase);assert.equal((await readFixture(reloaded)).revision,1);
 await assert.rejects(unlock('incorrect-test-passphrase'));await assert.rejects(saveFixture(reloaded,3));
 await saveFixture(reloaded,2);assert.equal((await readFixture(await unlock(phrase))).revision,2);
 const [meta,records,outbox]=await raw();assert.equal(meta.length,1);assert.equal(records.length,1);assert.equal(outbox.length,2);
 for(const envelope of [...records,...outbox]){assert.deepEqual(Object.keys(envelope).sort(),['ciphertext','id','iv','version']);assert.ok(envelope.ciphertext instanceof ArrayBuffer);assert.ok(!new TextDecoder().decode(envelope.ciphertext).includes('SYNTHETIC_ONLY'));}
 assert.notDeepEqual(outbox[0].iv,outbox[1].iv);
 await purgeVault(reloaded);assert.deepEqual(await raw(),[[],[],[]]);await assert.rejects(saveFixture(first,1));
 const fresh=await unlock('fresh-fixture-passphrase');assert.equal(await readFixture(fresh),null);await assert.rejects(saveFixture(first,1));await assert.rejects(purgeVault(first));await purgeVault(fresh);
});
test('theme preference only, fallback and persistence',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 assert.equal(readTheme(storage),'rose');assert.equal(writeTheme(storage,'midnight'),'midnight');assert.equal(readTheme(storage),'midnight');assert.deepEqual([...data],[[THEME_KEY,'midnight']]);assert.equal(writeTheme(storage,'invalid'),'rose');
 assert.equal(readTheme({getItem(){throw Error();}}),'rose');
});
const rgb=h=>h.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
const lum=h=>rgb(h).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
test('theme token contrast and reduced-motion CSS',async()=>{
 const css=await readFile(new URL('../public/style.css',import.meta.url),'utf8');
 const blocks=[...css.matchAll(/:root(?:\[data-theme="([a-z]+)"\])?\s*\{([^}]+)\}/g)];
 assert.equal(blocks.length,3);
 for(const [,name,block] of blocks){const t=Object.fromEntries([...block.matchAll(/--([a-z-]+):(#[0-9a-f]{6})/gi)].map(m=>[m[1],m[2]]));
 for(const [a,b] of [['ink','bg'],['ink','panel'],['muted','bg'],['muted','panel'],['accent','on-accent']])assert.ok(contrast(t[a],t[b])>=4.5,(name||'rose')+a+b);
 assert.ok(contrast(t.border,t.panel)>=3);assert.ok(contrast(t.accent,t.panel)>=3);}
 assert.match(css,/prefers-reduced-motion:reduce.*transition:none!important/);
});
test('manifest and service worker exact allowlist, no authenticated/API cache',async()=>{
 const manifest=JSON.parse(await readFile(new URL('../public/manifest.webmanifest',import.meta.url),'utf8'));assert.equal(manifest.display,'standalone');
 for(const icon of manifest.icons){const png=await readFile(new URL('../public/'+icon.src,import.meta.url));const size=Number(icon.sizes.split('x')[0]);assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);}
 const handlers={},cached=[], scope='http://localhost:4173/';
 const cache={addAll:async urls=>cached.push(...urls),match:async()=>({fixture:'shell'})};
 const ctx={URL,Set,Promise,fetch:async()=>{},caches:{open:async()=>cache,keys:async()=>[],delete:async()=>true},self:{registration:{scope},addEventListener:(n,fn)=>handlers[n]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}}};
 vm.runInNewContext(await readFile(new URL('../public/sw.js',import.meta.url),'utf8'),ctx);
 let install;handlers.install({waitUntil:p=>install=p});await install;assert.equal(cached.length,10);
 for(const [url,method,auth,expected] of [['/', 'GET',false,true],['/app.mjs','GET',false,true],['/api/records','GET',false,false],['/?secret=x','GET',false,false],['/','POST',false,false],['/','GET',true,false]]){
 let response;handlers.fetch({request:{url:new URL(url,scope).href,method,headers:{has:()=>auth}},respondWith:p=>response=p});assert.equal(Boolean(response),expected);if(response)await response;}
});
