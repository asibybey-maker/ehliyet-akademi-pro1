const CACHE = 'ehliyet-pro-v6';
const ASSETS = [
  '/', '/index.html', '/manifest.webmanifest', '/icon.svg', '/src/styles.css', '/src/main.js',
  '/src/license.js', '/src/views/license.js', '/src/data/license-config.js',
  '/assets/signs/tehlike-uyari.svg', '/assets/signs/trafik-tanzim.svg', '/assets/signs/bilgi.svg',
  '/assets/signs/park.svg', '/assets/signs/otoyol.svg', '/assets/signs/yatay-isaretleme.svg',
  '/assets/signs/isikli-zabita.svg', '/assets/signs/ek-panel.svg',
  '/src/data/questions/questions-part-1.json', '/src/data/questions/questions-part-2.json',
  '/src/data/questions/questions-part-3.json', '/src/data/questions/questions-part-4.json',
  '/src/data/signs/signs-part-1.json', '/src/data/signs/signs-part-2.json',
  '/src/data/signs/signs-part-3.json', '/src/data/signs/signs-part-4.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => Promise.all(ASSETS.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Ağ öncelikli: çevrimiçiyken güncel dosya alınır, çevrimdışıyken önbellekten sunulur.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('/index.html') : Response.error())))
  );
});
