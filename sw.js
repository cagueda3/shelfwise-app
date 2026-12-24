// ShelfWise offline support: the app opens even without internet.
// The page itself is fetched fresh when online (so updates arrive), with the saved copy as backup.
const V='shelfwise-v4';
const SHELL=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/logo.webp','./vendor/zxing-0.21.3.min.js','./cards.html'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  // Kitchen data, the key check and product lookups always go to the network.
  if(u.hostname==='api.github.com'||u.hostname.endsWith('openfoodfacts.org')||u.pathname.endsWith('key.json'))return;
  const page=r.mode==='navigate'||u.pathname.endsWith('/index.html');
  if(page){
    e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(V).then(ca=>ca.put('./index.html',c));return res}).catch(()=>caches.match('./index.html')));
    return;
  }
  // Everything else (icons, fonts, the barcode reader kept in vendor/): saved copy first, then network.
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(V).then(ca=>ca.put(r,c))}return res})));
});
