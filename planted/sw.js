// Newest copy when online, the saved copy when not. Nothing to bump on a deploy
// unless a file is added to the list.
const CACHE='planted-10', FILES=['./','index.html','style.css','verses.js','chapters.js','art.js','music.js','game.js','manifest.json','icon-192.png','logo.webp','card.jpg'];
self.addEventListener('install',e=>{ self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))); });
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('planted-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// Books of the Bible never change, so once read they are kept for good, in a cache of their own.
self.addEventListener('fetch',e=>{ const r=e.request, u=new URL(r.url); if(r.method==='GET'&&u.origin===location.origin&&u.pathname.includes('/bible/')) return e.respondWith(caches.open('kjv-books').then(c=>c.match(r).then(x=>x||fetch(r).then(y=>{ if(y.ok) c.put(r,y.clone()); return y; })))); const font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname); if(r.method!=='GET'||(u.origin!==location.origin&&!font)) return;
  const net=()=>fetch(r,font?{}:{cache:'no-cache'}).then(x=>{ if(x.ok||x.type==='opaque'){ const y=x.clone(); e.waitUntil(caches.open(CACHE).then(c=>c.put(r,y))); } return x; });
  e.respondWith(font?caches.match(r).then(x=>x||net()):net().catch(()=>caches.match(r,{ignoreSearch:true}).then(x=>x||(r.mode==='navigate'?caches.match('index.html'):Response.error())))); });
