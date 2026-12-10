/* Offline-Unterstützung: erst Netz (immer aktuell), sonst gespeicherte Kopie. */
const CACHE = 'lm-demo-v1';
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'data.js', 'data-en.js', 'icons.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  ...['anstossen-abendsonne', 'berghuette', 'gastgeberin-kraeuter', 'gruppe-draussen', 'hero-wandergruppe', 'keramik', 'kraeuterwanderung', 'sonnenaufgang-gruppe', 'sonnenaufgang-wanderin', 'wanderin-portrait', 'wein-kaese-alpe', 'weinverkostung'].map(n => `img/${n}.jpg`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
    .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
