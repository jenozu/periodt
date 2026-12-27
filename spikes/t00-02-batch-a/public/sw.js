// Cache only versioned, public static shell files; no runtime caching.
const PREFIX='periodt-batch-a-shell-';
const CACHE=PREFIX+'v1';
const SHELL=['./','./index.html','./style.css','./app.mjs','./crypto.mjs','./vault.mjs','./themes.mjs','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const allowed=new Set(SHELL.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([...allowed])).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!allowed.has(event.request.url)||event.request.headers.has('Authorization'))return;
  event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(event.request))||fetch(event.request)));
});
