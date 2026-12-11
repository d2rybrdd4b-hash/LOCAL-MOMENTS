/* Offline-Unterstützung: erst Netz (immer aktuell), sonst gespeicherte Kopie. */
const CACHE = 'lm-demo-v3';
const FILES = ['./', 'index.html', 'betreiber/', 'betreiber/index.html', 'app.css', 'app.js', 'data.js', 'data-en.js', 'data-demo.js', 'icons.js', 'manifest.webmanifest',
  'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'img/hero/splash-1000.webp', 'img/hero/splash-1800.webp', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png',
  'vendor/fonts/newsreader-latin-500-normal.woff2', 'vendor/fonts/newsreader-latin-600-normal.woff2', 'vendor/fonts/newsreader-latin-400-italic.woff2',
  ...['explore','community','events','genuss','wandern','biken','kreativ','kochen','yoga','familie','bookmark','gastgeber'].map(n => `img/li/${n}.png`),
  // Weitere Fotos landen beim ersten Anzeigen im Cache.
  'vendor/qrcode/qrcode.js',
  ...['brotzeit-alpe', 'weinabend', 'toepfern', 'gipfel-sonnenaufgang', 'kochkurs'].map(n => `img/${n}.jpg`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
    .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
