const CACHE='lama-road-copilot-v0.2.0';
const CORE=['./','./index.html','./styles.css','./app.js','./manifest.webmanifest','./assets/lama-neiva.jpeg','./assets/barcino.png','./assets/icon-192.png','./assets/icon-512.png','./assets/apple-touch-icon.png'];
self.addEventListener('install',event=>{self.skipWaiting();event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)));});
self.addEventListener('activate',event=>{event.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))),self.clients.claim()]));});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET') return;
  const req=event.request;
  if(req.mode==='navigate'){
    event.respondWith(fetch(req).then(resp=>{const clone=resp.clone();caches.open(CACHE).then(c=>c.put('./index.html',clone));return resp;}).catch(()=>caches.match('./index.html')));
    return;
  }
  if(new URL(req.url).origin!==self.location.origin) return;
  event.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(resp=>{const clone=resp.clone();caches.open(CACHE).then(c=>c.put(req,clone));return resp;})));
});
