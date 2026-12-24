/* Caudalie — service worker : l'app s'ouvre sans réseau. Changer VERSION à chaque mise en ligne. */
const VERSION = 'caudalie-1.7.1';
const SHELL = ['./','index.html','manifest.webmanifest','css/app.css','js/ref.js','js/db.js','js/ai.js','js/geo.js','js/places.js','js/map.js','js/learn-data.js','js/learn-more.js','js/learn-fiches.js','js/pair.js','js/geo-detail.js','js/app.js','vendor/zxing.min.js',
  'fonts/inter.woff2','fonts/spacegrotesk.woff2','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if(e.request.method !== 'GET' || u.origin !== location.origin) return; /* Gemini et Open Food Facts : toujours en direct */
  /* réseau d'abord (mises à jour immédiates), copie locale si pas de réseau */
  e.respondWith(fetch(e.request).then(r => {
    if(r.ok){ const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch:true}).then(hit => hit || caches.match('index.html'))));
});
