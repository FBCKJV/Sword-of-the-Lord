// Planted lives at planted.fbckjv.app now. This replaces the old worker: it drops the old game's
// saved files and keeps only the page that forwards people with their progress.
const CACHE='planted-moved';
self.addEventListener('install',e=>{ self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c=>c.add(new Request('./',{cache:'reload'})))); });
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>(x.startsWith('planted-')&&x!==CACHE)||x==='kjv-books').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{ if(e.request.mode==='navigate') e.respondWith(fetch(e.request).catch(()=>caches.match('./'))); });
