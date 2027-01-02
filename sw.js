// Service worker TAS Intervisibilità: app offline, DEM e mappe in cache
const V='tas-app-v131';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192-v5.png','./icon-512-v5.png','./logo-v2.png','./apple-touch-icon-v5.png','./favicon-chiaro-v5.png','./favicon-scuro-v5.png','./regioni.json','./icon-maskable-v5.png',
 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css','https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js',
 'https://cdn.jsdelivr.net/npm/proj4@2.12.1/dist/proj4.js','https://cdn.jsdelivr.net/npm/geotiff@2.1.3/dist-browser/geotiff.js',
 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js','https://cdn.jsdelivr.net/npm/fflate@0.8.2/umd/index.js','https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js','https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('tas-app-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
const cacheFirst=async(req,name)=>{const c=await caches.open(name);const hit=await c.match(req);if(hit&&!(req.mode==='cors'&&hit.type==='opaque'))return hit;const r=await fetch(req);if(r.ok||r.type==='opaque')c.put(req,r.clone()).catch(()=>{});return r};
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 if(u.hostname.includes('elevation-tiles-prod')||u.pathname.includes('/elevation-tiles-prod/'))return e.respondWith(cacheFirst(e.request,'dem-z13'));
 if(/opentopomap\.org|openstreetmap\.org|arcgisonline\.com|cartocdn\.com/.test(u.hostname))return e.respondWith(cacheFirst(e.request,'mappe'));
 if(u.origin===location.origin&&(e.request.mode==='navigate'||u.pathname.endsWith('index.html')))
  {// pagina: dalla rete senza cache del browser; se la rete tarda più di 2,5 s si apre subito la copia salvata (l'aggiornamento arriva comunque)
   const net=fetch(u.origin+u.pathname,{cache:'no-store'}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put('./index.html',c))}return r});e.waitUntil(net.catch(()=>{}));
   if(u.searchParams.has('v'))return e.respondWith(net.catch(()=>caches.match('./index.html')));
   return e.respondWith((async()=>{const old=await caches.match('./index.html');if(!old)return net;const r=await Promise.race([net.catch(()=>null),new Promise(ok=>setTimeout(()=>ok(null),2500))]);return r&&r.ok?r:old})())}
 if(u.origin===location.origin||u.hostname==='cdn.jsdelivr.net')return e.respondWith(cacheFirst(e.request,V));
});
