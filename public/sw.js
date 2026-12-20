// Service worker: igra se može instalirati i pokrenuti iz ikone.
// Strategija: uvijek prvo mreža (nova verzija se učita čim je objavljena),
// a spremljena kopija služi samo kad nema interneta.
const CACHE = 'brodske-sape-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      // transformers-cache = model za prepoznavanje psa na uređaju („Moj pas”, ~90 MB): ne brisati
      for (const k of await caches.keys()) if (k !== CACHE && !k.startsWith('transformers')) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // API, WebSocket i tuđe adrese ne diramo
  if (url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws')) return;
  e.respondWith(
    (async () => {
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      } catch (err) {
        const hit = await caches.match(req, { ignoreSearch: url.pathname.endsWith('/') || url.pathname.endsWith('.html') });
        if (hit) return hit;
        throw err;
      }
    })(),
  );
});
