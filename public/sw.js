// Service worker: igra se može instalirati i pokrenuti iz ikone, i otvara se i kad poslužitelj ne odgovara.
//
// Server jednim popisom (popis.json) kaže otisak svake datoteke. Spremnik čuva datoteke po otisku, pa
// stara i nova verzija stoje jedna uz drugu. Nova se počne koristiti tek kad je skinuta cijela: prekid
// usred skidanja ili objava usred otvaranja nikad ne pomiješaju dvije verzije.
// Skida se samo što se promijenilo, a kad toga ima puno (prvi posjet), sve stigne jednim zahtjevom
// (paket.txt). Bez popisa (drugi hosting) vrijedi: prvo mreža, a kopija samo kad nema interneta.
const CACHE = 'brodske-sape-v1';
const PAKET = '/paket.txt';
const CIJELA = '/__cijela-verzija'; // zapis u spremniku: popisi zadnje i pretposljednje potpuno skinute verzije
const PAKET_OD = 20; // toliko datoteka mora nedostajati da se isplati cijeli paket
const POPIS_MS = 6000;
const NADOGRADNJA_MS = 7000; // dulje se na novu verziju ne čeka ako postoji cijela stara
const ROK_MS = 8000;
const VRSTE = { js: 'text/javascript', css: 'text/css', html: 'text/html' };
const TREBA = (p) => /\.(js|css|woff2)$/.test(p) || p === '/index.html';

let verzija = null; // obećanje: { popis, cijela } po kojem se poslužuju datoteke
let memorija = new Map(); // ključ → { p, tekst, otisak }: datoteke iz paketa dok se ne spreme

const kljuc = (p, otisak) => `${p}?o=${otisak}`;
const otisakOd = (r) => r?.headers.get('x-otisak');

async function sRokom(url, o, ms) {
  const prekid = new AbortController();
  const t = setTimeout(() => prekid.abort(), ms);
  try {
    return await fetch(url, { ...o, signal: prekid.signal });
  } finally {
    clearTimeout(t);
  }
}
const nakon = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ---------------------------------------------------------------- spremnik
async function izSpremnika(cache, p, otisak) {
  const m = memorija.get(kljuc(p, otisak));
  if (m) return odgovorIz(m);
  const r = await cache.match(kljuc(p, otisak));
  if (r) return r;
  // zapis starijih verzija igre: pod samom putanjom
  const stari = await cache.match(p);
  return otisakOd(stari) === otisak ? stari : null;
}
function odgovorIz({ p, tekst, otisak }) {
  return new Response(tekst, { headers: { 'content-type': `${VRSTE[p.split('.').pop()] || 'text/plain'}; charset=utf-8`, 'x-otisak': otisak } });
}
async function zadnjaCijela(cache) {
  try {
    return (await (await cache.match(CIJELA)).json()).sada;
  } catch {
    return null;
  }
}
async function upisiCijelu(cache, popis) {
  const prije = await zadnjaCijela(cache);
  await cache.put(CIJELA, new Response(JSON.stringify({ sada: popis, prije })));
  // Ostaje i prošla verzija, jer je možda još otvorena u drugoj kartici. Sve starije ide van.
  const treba = new Set([CIJELA]);
  for (const v of [popis, prije]) for (const [p, o] of Object.entries(v || {})) treba.add(kljuc(p, o)).add(p);
  for (const req of await cache.keys()) {
    const u = new URL(req.url);
    if (!treba.has(u.pathname + (u.searchParams.has('o') ? u.search : ''))) await cache.delete(req);
  }
}

// ---------------------------------------------------------------- nova verzija
/** Popis sa servera; null = hosting bez popisa, false = poslužitelj ne odgovara. */
async function dohvatiPopis() {
  try {
    const r = await sRokom('/popis.json', { cache: 'no-store' }, POPIS_MS);
    if (r.status === 404) return null;
    return r.ok ? await r.json() : false;
  } catch {
    return false;
  }
}

/** Skini sve što verziji nedostaje. Baci grešku ako nešto ne stigne ili je u međuvremenu izašla nova. */
async function skiniCijelu(cache, popis) {
  const fali = [];
  const imam = new Set((await cache.keys()).map((r) => new URL(r.url)).map((u) => u.pathname + u.search));
  for (const p of Object.keys(popis).filter(TREBA)) {
    if (memorija.has(kljuc(p, popis[p])) || imam.has(kljuc(p, popis[p]))) continue;
    if (imam.has(p) && otisakOd(await cache.match(p)) === popis[p]) continue;
    fali.push(p);
  }
  let spremi = Promise.resolve();
  if (fali.length >= PAKET_OD) {
    const novo = await uzmiPaket(popis);
    for (const [k, v] of novo) memorija.set(k, v);
    spremi = (async () => {
      for (const [k, v] of novo) await cache.put(k, odgovorIz(v));
      for (const k of novo.keys()) memorija.delete(k);
    })();
  }
  const red = fali.filter((p) => !memorija.has(kljuc(p, popis[p])));
  const radnik = async () => {
    for (let p = red.shift(); p; p = red.shift()) {
      const r = await fetch(p, { cache: 'no-cache' });
      if (!r.ok || otisakOd(r) !== popis[p]) throw new Error('druga verzija: ' + p);
      await cache.put(kljuc(p, popis[p]), r);
    }
  };
  await Promise.all(Array.from({ length: 6 }, radnik));
  // zapis da je verzija cijela tek kad je sve stvarno spremljeno
  return { gotovo: spremi.then(() => upisiCijelu(cache, popis)) };
}

async function uzmiPaket(popis) {
  const r = await fetch(PAKET, { cache: 'no-store' });
  if (!r.ok) throw new Error('paket ' + r.status);
  // prvi red je popis [putanja, duljina, otisak], a iza njega idu same datoteke
  const tekst = await r.text();
  let od = tekst.indexOf('\n') + 1;
  const novo = new Map();
  for (const [p, duljina, otisak] of JSON.parse(tekst.slice(0, od))) {
    const dio = tekst.slice(od, (od += duljina));
    if (dio.length !== duljina) throw new Error('paket nije cijeli');
    if (TREBA(p) && popis[p] === otisak) novo.set(kljuc(p, otisak), { p, tekst: dio, otisak });
  }
  return novo;
}

/** Odredi verziju za otvaranje igre. */
async function odaberiVerziju() {
  const cache = await caches.open(CACHE);
  const stara = await zadnjaCijela(cache);
  for (let i = 0; i < 2; i++) {
    const popis = await dohvatiPopis();
    if (!popis) return stara ? { popis: stara, cijela: true } : { popis, cijela: false };
    // Node server nema paket: datoteke se uzimaju jedna po jedna, kako ih stranica traži
    if (!popis[PAKET]) return { popis, cijela: false };
    const skidanje = skiniCijelu(cache, popis);
    skidanje.then((s) => s.gotovo).catch(() => {});
    try {
      const s = await (stara ? Promise.race([skidanje, nakon(NADOGRADNJA_MS)]) : skidanje);
      // spora mreža: igraj odmah staru verziju, a nova se skida dalje i čeka iduće otvaranje
      if (!s) return { popis: stara, cijela: true };
      return { popis, cijela: true };
    } catch {
      /* objava usred skidanja ili prekid: još jednom sa svježim popisom */
    }
  }
  return stara ? { popis: stara, cijela: true } : { popis: null, cijela: false };
}
function nova() {
  const v = odaberiVerziju().catch(() => ({ popis: null, cijela: false }));
  verzija = v;
  return v;
}
/** Verzija za datoteke otvorene stranice. Preglednik gasi SW kad miruje, pa se tada nastavlja sa spremljenom. */
function trenutna() {
  verzija ||= (async () => {
    const stara = await zadnjaCijela(await caches.open(CACHE)).catch(() => null);
    return stara ? { popis: stara, cijela: true } : odaberiVerziju();
  })().catch(() => ({ popis: null, cijela: false }));
  return verzija;
}

// ---------------------------------------------------------------- događaji
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      // transformers-cache = model za prepoznavanje psa na uređaju („Moj pas”, ~90 MB): ne brisati
      for (const k of await caches.keys()) if (k !== CACHE && !k.startsWith('transformers')) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
  // ne u waitUntil: dok aktivacija traje, preglednik ne pušta zahtjeve stranice
  trenutna();
});

async function odgovori(req, url, cekaj) {
  const stranica = req.mode === 'navigate';
  const { popis, cijela } = await (stranica ? nova() : trenutna());
  const cache = await caches.open(CACHE).catch(() => null);
  const p = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
  const otisak = popis?.[p];
  if (cache && otisak && (cijela || !stranica)) {
    const r = await izSpremnika(cache, p, otisak).catch(() => null);
    if (r) return r;
  }
  const rezerva = async () => cache && (await cache.match(url.pathname, { ignoreSearch: true }));
  let res;
  try {
    res = popis === false ? await sRokom(req, { cache: 'no-cache' }, ROK_MS) : await fetch(req, { cache: 'no-cache' });
  } catch (err) {
    const r = await rezerva();
    if (r) return r;
    throw err;
  }
  if (res.status === 429 || res.status >= 500) return (await rezerva()) || res;
  if (cache && res.ok && res.type === 'basic') {
    // datoteka druge verzije od one koja se poslužuje ne ide u spremnik
    const k = !popis ? url.pathname : otisakOd(res) === otisak ? kljuc(p, otisak) : null;
    if (k) cekaj(cache.put(k, res.clone()).catch(() => {}));
  }
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // API, WebSocket i tuđe adrese ne diramo
  if (url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws')) return;
  // druge stranice (privatnost, nova lozinka…) idu ravno na mrežu
  if (req.mode === 'navigate' && !/^\/(index\.html)?$/.test(url.pathname)) return;
  let gotovo;
  e.waitUntil(new Promise((ok) => (gotovo = ok)));
  const dalje = [];
  const odgovor = odgovori(req, url, (o) => dalje.push(o));
  odgovor.catch(() => {}).then(() => Promise.all(dalje)).then(gotovo);
  e.respondWith(odgovor);
});
