import {unlock,saveFixture,readFixture,purgeVault} from './vault.mjs';
import {readTheme,writeTheme} from './themes.mjs';
const $=id=>document.getElementById(id);
let session=null,busy=false;
function controls(){
  for(const id of ['lock','save','edit','read','purge'])$(id).disabled=busy||!session;
  $('unlock').disabled=busy||!!session;$('passphrase').disabled=busy||!!session;
}
function lock(){session=null;$('passphrase').value='';$('fixture').textContent='No fixture loaded.';$('vault-status').textContent='Locked';controls();}
function run(fn){return async()=>{if(busy)return;busy=true;controls();try{await fn();}catch{$('vault-status').textContent='Operation failed. Check passphrase or local storage. Lock and retry if needed.';}finally{busy=false;controls();}};}
$('unlock').addEventListener('click',run(async()=>{const phrase=$('passphrase').value;$('passphrase').value='';session=await unlock(phrase);$('vault-status').textContent='Unlocked (synthetic only)';}));
$('lock').addEventListener('click',lock);
$('save').addEventListener('click',run(async()=>{await saveFixture(session,1);$('fixture').textContent='Synthetic fixture revision 1 saved.';}));
$('edit').addEventListener('click',run(async()=>{await saveFixture(session,2);$('fixture').textContent='Synthetic fixture revision 2 saved.';}));
$('read').addEventListener('click',run(async()=>{const value=await readFixture(session);$('fixture').textContent=value?'Synthetic fixture revision '+value.revision+' loaded.':'No fixture exists.';}));
$('purge').addEventListener('click',run(async()=>{await purgeVault(session);lock();$('vault-status').textContent='Local vault erased; locked.';}));
function theme(value){document.documentElement.dataset.theme=value;$('theme').value=value;}
theme(readTheme(localStorage));$('theme').addEventListener('change',()=>theme(writeTheme(localStorage,$('theme').value)));
function network(){$('network').textContent=navigator.onLine?'Browser reports online':'Browser reports offline';}
window.addEventListener('online',network);window.addEventListener('offline',network);network();controls();
if('serviceWorker' in navigator && isSecureContext){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
    $('worker').textContent='Offline shell installed; reload to verify.';
  }).catch(()=>{$('worker').textContent='Offline shell unavailable.';});
}else $('worker').textContent='Service worker requires a secure context.';
