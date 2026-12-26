const CACHE = 'mds_v1_cache_1';
const ASSETS = ['./', './index.html', './manifest.json', './drill900.html',
  './foto-profil.jpg', './logo-unair.png', './logo-meratus.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  // allSettled: file yang belum ada tidak menggagalkan instalasi
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.allSettled(ASSETS.map(a => c.add(a))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys
      .filter(k => k.startsWith('mds_v1_cache_') && k !== CACHE)
      .map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function fallback(req) {
  if (req.mode !== 'navigate') return new Response('', { status: 404 });
  return new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
    '<p style="font-family:sans-serif">Halaman ini belum ada atau belum tersimpan offline. ' +
    '<a href="./index.html">Balik ke beranda</a></p>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

// Online: ambil yang terbaru lalu simpan. Offline: pakai cache.
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.origin !== location.origin && !FONT_HOSTS.includes(url.hostname)) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') {
        cache.put(req, res.clone()).catch(() => {});
        return res;
      }
      return (await cache.match(req)) || (res.status === 404 ? fallback(req) : res);
    } catch (err) {
      return (await cache.match(req, { ignoreSearch: true })) || fallback(req);
    }
  })());
});
