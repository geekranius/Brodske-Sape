// Service worker: igra se može instalirati i pokrenuti iz ikone.
// Pri svakom otvaranju server jednim popisom (popis.json) kaže otisak svake datoteke. Što se
// nije promijenilo uzme se iz spremljene kopije, a skida se samo novo. Bez popisa (drugi
// hosting) vrijedi staro pravilo: prvo mreža, a spremljena kopija samo kad nema interneta.
const CACHE = 'brodske-sape-v1';

let popis = null; // obećanje: { '/js/game.js': otisak, … } ili null
function ucitajPopis() {
  popis = fetch('popis.json', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  return popis;
}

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
  // svako otvaranje stranice traži svjež popis, pa se verzije ne miješaju
  if (req.mode === 'navigate') ucitajPopis();
  e.respondWith(
    (async () => {
      if (req.mode !== 'navigate') {
        const otisak = (await (popis || ucitajPopis()))?.[url.pathname];
        const kopija = otisak && (await caches.match(req, { cacheName: CACHE }));
        if (kopija && kopija.headers.get('x-otisak') === otisak) return kopija;
      }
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
