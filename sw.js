// Offline support. Network-first so new updates show up right away when online;
// falls back to the cache when offline.
const CACHE = 'pokenotmon-v0.4.1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/prism.css',
  './css/style.css',
  './js/art.js',
  './js/audio.js',
  './js/battle.js',
  './js/brand.js',
  './js/camera.js',
  './js/config.js',
  './js/data/monsters.js',
  './js/data/moves.js',
  './js/data/types.js',
  './js/input.js',
  './js/layout.js',
  './js/main.js',
  './js/maps.js',
  './js/monart.js',
  './js/monster.js',
  './js/prism.js',
  './js/render.js',
  './js/save.js',
  './js/scenery.js',
  './js/screens.js',
  './js/sprites.js',
  './js/story.js',
  './js/travel.js',
  './js/ui.js',
  './js/world.js',
  './art/arenas.webp',
  './art/bestiary.webp',
  './art/interiors.webp',
  './art/landmarks.webp',
  './art/people.webp',
  './art/prismfall.webp',
  './art/rangers.webp',
  './art/valley.webp',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('pokenotmon-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))),
  );
});
