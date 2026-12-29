// Bump this on every deploy — it is the only thing that forces clients to
// fetch fresh files instead of serving the previous cache. Same pattern as
// the Hymns app: one version string, cache name derived from it, old caches
// swept on activate.
const VERSION = 'v20';
const CACHE_NAME = `sword-of-the-lord-${VERSION}`;

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './3d/css/style.css',
  './3d/js/armour.js',
  './3d/js/audio-state.js',
  './3d/js/creature.js',
  './3d/js/duel.js',
  './3d/js/dungeon.js',
  './3d/js/game.js',
  './3d/js/levels.js',
  './3d/js/marks.js',
  './3d/js/scores.js',
  './3d/js/textures.js',
  './3d/models/arm.glb',
  './3d/models/bladefiend.glb',
  './3d/models/boneguard.glb',
  './3d/models/flameimp.glb',
  './3d/models/hellhound.glb',
  './3d/models/satan.glb',
  './3d/models/shadowdervish.glb',
  './3d/models/wraith.glb',
  './3d/vendor/three.js',
  './js/core/audio-context.js',
  './js/data/demons.js',
  './js/data/difficulty.js',
  './js/data/verses.js',
  './js/ui/mastery.js',
  './js/ui/music.js',
  './js/ui/sound.js',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/favicon.ico'
];

// The page itself decides when to reload into a new version (at the title
// screen, never mid-fight), so a new worker can take over straight away.
// cache:'reload' skips the browser's HTTP cache, which could hold old files.
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS.map(u => new Request(u, { cache: 'reload' }))))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('sword-of-the-lord-') && key !== CACHE_NAME).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// Lets the page force this waiting worker to activate immediately
// (used by the "update available" banner in main.js).
self.addEventListener('message', event => {
  if(event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin !== self.location.origin) return; // let CDN/font/Firestore requests pass through untouched

  if(url.pathname.startsWith('/planted')) return; // Planted has its own worker

  if(req.mode === 'navigate'){
    event.respondWith(
      fetch(req).catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(cached => {
      if(cached) return cached;
      return fetch(req).then(res => {
        if(res.ok){
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
