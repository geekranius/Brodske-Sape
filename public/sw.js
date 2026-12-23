// Service worker: igra se može instalirati i pokrenuti iz ikone, i otvara se i kad poslužitelj ne odgovara.
// Pri svakom otvaranju server jednim popisom (popis.json) kaže otisak svake datoteke. Što se
// nije promijenilo uzme se iz spremljene kopije, a skida se samo novo. Kad je novoga puno (prvi
// posjet), sve stigne jednim zahtjevom (paket.txt) umjesto s dvjestotinjak. Bez popisa (drugi
// hosting) vrijedi staro pravilo: prvo mreža, a spremljena kopija samo kad nema interneta.
const CACHE = 'brodske-sape-v1';
const PAKET = '/paket.txt';
const PAKET_OD = 20; // toliko datoteka mora nedostajati da se isplati cijeli paket
const ROK_MS = 8000;
const VRSTE = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json' };

let popis = null; // obećanje: { '/js/game.js': otisak, … }, null (hosting bez popisa) ili false (poslužitelj ne odgovara)
let iz = new Map(); // datoteke iz paketa dok se ne spreme: putanja → { tekst, otisak }

async function sRokom(url, o = {}, ms = ROK_MS) {
  const prekid = new AbortController();
  const t = setTimeout(() => prekid.abort(), ms);
  try {
    return await fetch(url, { ...o, signal: prekid.signal });
  } finally {
    clearTimeout(t);
  }
}

function ucitajPopis() {
  const p = (async () => {
    let sve;
    try {
      const r = await sRokom('popis.json', { cache: 'no-store' });
      if (r.status === 404) return null;
      if (!r.ok) return false;
      sve = await r.json();
    } catch {
      return false;
    }
    await uzmiPaket(sve).catch(() => {});
    return sve;
  })();
  popis = p;
  // neuspjeh se ne pamti dugo: kad se poslužitelj vrati, opet vrijedi popis
  p.then((v) => v || setTimeout(() => popis === p && (popis = null), 30000));
  return p;
}

const otisakKopije = (r) => r?.headers.get('x-otisak');

async function uzmiPaket(sve) {
  if (!sve[PAKET]) return;
  const cache = await caches.open(CACHE);
  const imam = new Map((await cache.matchAll()).map((r) => [new URL(r.url || r.headers.get('x-putanja'), location.origin).pathname, otisakKopije(r)]));
  const fali = Object.keys(sve).filter((p) => /\.(js|css)$/.test(p) && imam.get(p) !== sve[p] && iz.get(p)?.otisak !== sve[p]);
  if (fali.length < PAKET_OD) return;
  const r = await fetch(PAKET, { cache: 'no-store' });
  if (!r.ok) return;
  // prvi red je popis [putanja, duljina, otisak], a iza njega idu same datoteke
  const tekst = await r.text();
  let kraj = tekst.indexOf('\n');
  const novo = new Map();
  for (const [p, duljina, otisak] of JSON.parse(tekst.slice(0, kraj++))) {
    if (sve[p] === otisak) novo.set(p, { tekst: tekst.slice(kraj, kraj + duljina), otisak });
    kraj += duljina;
  }
  iz = novo;
  spremiPaket(cache, novo).catch(() => {});
}

function izPaketa(p) {
  const d = iz.get(p);
  return d && new Response(d.tekst, { headers: { 'content-type': `${VRSTE[p.split('.').pop()] || 'text/plain'}; charset=utf-8`, 'x-otisak': d.otisak, 'x-putanja': p } });
}
async function spremiPaket(cache, novo) {
  for (const p of novo.keys()) await cache.put(p, izPaketa(p));
  // stranica s prvog posjeta nije prošla ovuda, a treba za otvaranje bez poslužitelja
  if (novo.has('/index.html') && !(await cache.match('/'))) await cache.put('/', izPaketa('/index.html'));
  if (iz === novo) iz = new Map();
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
  // spremanje paketa smije trajati dulje od preuzimanja stranice
  e.waitUntil((popis || ucitajPopis()).catch(() => {}));
});

const kopijaOd = (req, url) => caches.match(req, { cacheName: CACHE, ignoreSearch: url.pathname.endsWith('/') || url.pathname.endsWith('.html') });

async function odgovori(req, url) {
  const stranica = req.mode === 'navigate';
  const sve = await (popis || ucitajPopis());
  const otisak = sve && sve[url.pathname];
  if (!stranica && otisak) {
    if (iz.get(url.pathname)?.otisak === otisak) return izPaketa(url.pathname);
    const kopija = await caches.match(req, { cacheName: CACHE });
    if (otisakKopije(kopija) === otisak) return kopija;
  }
  const stara = await kopijaOd(req, url);
  // poslužitelj ne odgovara: cijela igra iz spremljene kopije, da se verzije ne miješaju
  if (sve === false && stara) return stara;
  try {
    const res = sve === false || (stranica && stara) ? await sRokom(req, { cache: 'no-cache' }) : await fetch(req, { cache: 'no-cache' });
    if (res.ok && res.type === 'basic') {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
    }
    if (stara && (res.status === 429 || res.status >= 500)) return stara;
    return res;
  } catch (err) {
    if (stara) return stara;
    throw err;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // API, WebSocket i tuđe adrese ne diramo
  if (url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws')) return;
  // svako otvaranje stranice traži svjež popis, pa se verzije ne miješaju
  if (req.mode === 'navigate') ucitajPopis();
  e.respondWith(odgovori(req, url));
});
