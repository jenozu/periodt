import {deriveKey,randomSalt,seal,openEnvelope} from './crypto.mjs';
export const DB_NAME='periodt-batch-a-synthetic-v1';
const STORES=['meta','records','outbox'];
function request(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function connect(){return new Promise((resolve,reject)=>{
  const req=indexedDB.open(DB_NAME,1);
  req.onupgradeneeded=()=>{for(const name of STORES) req.result.createObjectStore(name,{keyPath:'id'});};
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();resolve(db);};
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('Close other lab tabs.'));
});}
async function transact(names,mode,work){
  const db=await connect();
  try {
    const tx=db.transaction(names,mode);
    const done=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('Transaction aborted'));tx.onerror=()=>{};});
    // Attach rejection immediately, including when a request fails before completion.
    done.catch(()=>{});
    let value;
    try{value=await work(tx);}catch(e){try{tx.abort();}catch{} await done.catch(()=>{});throw e;}
    await done;return value;
  } finally {db.close();}
}
const get=(store,id)=>transact([store],'readonly',tx=>request(tx.objectStore(store).get(id)));
export async function unlock(passphrase){
  const existing=await get('meta','vault');
  if(existing){
    const key=await deriveKey(passphrase,existing.salt);
    const value=await openEnvelope(key,'verifier',existing.verifier);
    if(value.marker!=='synthetic-v1')throw new Error('Invalid verifier');
    return {key,salt:existing.salt};
  }
  const salt=randomSalt(),key=await deriveKey(passphrase,salt);
  const verifier=await seal(key,'verifier',{marker:'synthetic-v1'});
  // add rather than put prevents concurrent initialization overwriting an existing vault.
  await transact(['meta'],'readwrite',tx=>request(tx.objectStore('meta').add({id:'vault',salt,verifier})));
  return {key,salt};
}
const equal=(a,b)=>a?.length===b?.length&&a.every((v,i)=>v===b[i]);
export async function saveFixture(session,revision){
  if(![1,2].includes(revision))throw new Error('Only predefined synthetic fixtures allowed');
  const {key,salt}=session;
  const record=await seal(key,'fixture',{kind:'SYNTHETIC_ONLY',revision,marker:'FICTITIOUS-FIXTURE'});
  const mutationId=crypto.randomUUID();
  const outbox=await seal(key,mutationId,{kind:'SYNTHETIC_ONLY',recordId:'fixture',revision});
  // Check session salt inside the same transaction to reject writes from a purged/recreated vault.
  await transact(STORES,'readwrite',async tx=>{
    const meta=await request(tx.objectStore('meta').get('vault'));
    if(!meta||!equal(meta.salt,salt))throw new Error('Vault changed; unlock again');
    await Promise.all([request(tx.objectStore('records').put(record)),request(tx.objectStore('outbox').add(outbox))]);
  });
}
export async function readFixture(session){
  const found=await transact(['meta','records'],'readonly',async tx=>{
    const meta=await request(tx.objectStore('meta').get('vault'));
    if(!meta||!equal(meta.salt,session.salt))throw new Error('Vault changed; unlock again');
    return request(tx.objectStore('records').get('fixture'));
  });
  return found?openEnvelope(session.key,'fixture',found):null;
}
export async function purgeVault(session){
  await transact(STORES,'readwrite',async tx=>{
    const meta=await request(tx.objectStore('meta').get('vault'));
    if(!meta||!equal(meta.salt,session.salt))throw new Error('Vault changed; unlock again');
    await Promise.all(STORES.map(name=>request(tx.objectStore(name).clear())));
  });
}
