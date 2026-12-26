/* Busca a versão nova quando há internet; sem internet usa a cópia guardada. */
const N='rende-v3',A=['./','index.html','style.css','calc.js','app.js','manifest.json','montserrat.woff2','poppins-400.woff2','poppins-500.woff2','poppins-600.woff2','poppins-700.woff2','visual-1.jpg','visual-2.jpg','visual-3.jpg','visual-4.jpg','icon-180.png','icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(N).then(c=>c.addAll(A)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('rende-')&&x!==N).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(N).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.open(N).then(x=>x.match(e.request,{ignoreSearch:true}))));
});
