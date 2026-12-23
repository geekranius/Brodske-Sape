// Service worker: igra se može instalirati i pokrenuti iz ikone, i otvara se i kad poslužitelj ne odgovara.
//
// Server jednim popisom (popis.json) kaže otisak svake datoteke. Spremnik čuva datoteke po otisku, pa
// stara i nova verzija stoje jedna uz drugu. Nova se počne koristiti tek kad je skinuta cijela: prekid
// usred skidanja ili objava usred otvaranja nikad ne pomiješaju dvije verzije.
// Skida se samo što se promijenilo, a kad toga ima puno (prvi posjet), sve stigne jednim zahtjevom
// (paket.txt).
//
// Igra na engleskom stoji pod /en/. U popisu su pod /en/ samo datoteke koje se razlikuju, a ostale su iste kao
// u korijenu i ne skidaju se ponovno. Umjesto prevedenih datoteka stižu njihove izmjene (izmjene.txt). Svaki
// jezik ima svoj zapis o cijeloj verziji. Bez popisa (drugi hosting) vrijedi: prvo mreža, a kopija samo kad nema interneta.
const CACHE = 'brodske-sape-v1';
const PAKET = '/paket.txt';
const IZMJENE = '/en/izmjene.txt';
const CIJELA = { hr: '/__cijela-verzija', en: '/en/__cijela-verzija' }; // zapis u spremniku: popisi zadnje i pretposljednje potpuno skinute verzije
const PAKET_OD = 20; // toliko datoteka mora nedostajati da se isplati cijeli paket
const POPIS_MS = 6000;
const NADOGRADNJA_MS = 7000; // dulje se na novu verziju ne čeka ako postoji cijela stara
const ROK_MS = 8000;
const VRSTE = { js: 'text/javascript', css: 'text/css', html: 'text/html' };
const TREBA = (p) => /\.(js|css|woff2)$/.test(p) || /^\/(en\/)?index\.html$/.test(p);
const jezikOd = (p) => (p.startsWith('/en/') ? 'en' : 'hr');
/** Putanja pod kojom popis zna datoteku: /en/css/x.css je /css/x.css. */
const uPopisu = (popis, p) => (popis && !popis[p] && p.startsWith('/en/') && popis[p.slice(3)] ? p.slice(3) : p);
/** Dio popisa koji treba igri na tom jeziku. */
function zaJezik(popis, jezik) {
  const van = {};
  for (const p of Object.keys(popis)) {
    if (p.startsWith('/en/') ? jezik === 'en' : jezik === 'hr' || !popis['/en' + p]) van[p] = popis[p];
  }
  return van;
}

const verzija = {}; // jezik → obećanje { popis, cijela } po kojem se poslužuju datoteke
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
async function zapisCijele(cache, jezik) {
  try {
    return (await (await cache.match(CIJELA[jezik])).json()) || {};
  } catch {
    return {};
  }
}
const zadnjaCijela = async (cache, jezik) => (await zapisCijele(cache, jezik)).sada || null;
async function upisiCijelu(cache, popis, jezik) {
  const prije = await zadnjaCijela(cache, jezik);
  await cache.put(CIJELA[jezik], new Response(JSON.stringify({ sada: popis, prije })));
  // Ostaje i prošla verzija, jer je možda još otvorena u drugoj kartici, i igra na drugom jeziku. Sve starije ide van.
  const treba = new Set(Object.values(CIJELA));
  const drugi = await zapisCijele(cache, jezik === 'en' ? 'hr' : 'en');
  for (const v of [popis, prije, drugi.sada, drugi.prije]) for (const [p, o] of Object.entries(v || {})) treba.add(kljuc(p, o)).add(p);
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
async function skiniCijelu(cache, popis, jezik) {
  const fali = [];
  const imam = new Set((await cache.keys()).map((r) => new URL(r.url)).map((u) => u.pathname + u.search));
  for (const p of Object.keys(popis).filter(TREBA)) {
    if (memorija.has(kljuc(p, popis[p])) || imam.has(kljuc(p, popis[p]))) continue;
    if (imam.has(p) && otisakOd(await cache.match(p)) === popis[p]) continue;
    fali.push(p);
  }
  let spremi = Promise.resolve();
  if (fali.length >= PAKET_OD) {
    const novo = jezik === 'en' ? await uzmiEngleski(cache, popis, fali) : await uzmiPaket(popis);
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
  return { gotovo: spremi.then(() => upisiCijelu(cache, popis, jezik)) };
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

/** Engleske datoteke: hrvatske iz spremnika ili paketa, pa na njih izmjene. */
async function uzmiEngleski(cache, popis, fali) {
  const r = await fetch(IZMJENE, { cache: 'no-store' });
  if (!r.ok) throw new Error('izmjene ' + r.status);
  const tekst = await r.text();
  let od = tekst.indexOf('\n') + 1;
  const red = JSON.parse(tekst.slice(0, od));
  const osnove = {};
  for (const [p, , , otisak] of red) if (TREBA('/en' + p)) osnove[p] = otisak;
  for (const p of fali) if (!p.startsWith('/en/')) osnove[p] = popis[p];
  const hrvatske = new Map();
  let sve = true;
  for (const [p, otisak] of Object.entries(osnove)) {
    const ima = await izSpremnika(cache, p, otisak);
    if (!ima) {
      sve = false;
      break;
    }
    hrvatske.set(kljuc(p, otisak), { p, tekst: await ima.text(), otisak });
  }
  if (!sve) for (const [k, v] of await uzmiPaket(osnove)) hrvatske.set(k, v);
  const novo = new Map();
  for (const p of fali) if (hrvatske.has(kljuc(p, popis[p]))) novo.set(kljuc(p, popis[p]), hrvatske.get(kljuc(p, popis[p])));
  for (const [p, duljina, otisak, osnova] of red) {
    const blok = tekst.slice(od, (od += duljina));
    if (blok.length !== duljina) throw new Error('izmjene nisu cijele');
    const en = '/en' + p;
    const hr = hrvatske.get(kljuc(p, osnova));
    if (hr && TREBA(en) && popis[en] === otisak) novo.set(kljuc(en, otisak), { p: en, tekst: nanesi(hr.tekst, JSON.parse(blok)), otisak });
  }
  return novo;
}
/** Zapis izmjena: [koliko prepisati, koliko preskočiti, novo, …]. */
function nanesi(tekst, l) {
  let van = '';
  let a = 0;
  for (let i = 0; i < l.length; i += 3) {
    van += tekst.slice(a, a + l[i]) + l[i + 2];
    a += l[i] + l[i + 1];
  }
  return van + tekst.slice(a);
}

/** Odredi verziju za otvaranje igre. */
async function odaberiVerziju(jezik) {
  const cache = await caches.open(CACHE);
  const stara = await zadnjaCijela(cache, jezik);
  for (let i = 0; i < 2; i++) {
    const cijeli = await dohvatiPopis();
    const popis = cijeli && zaJezik(cijeli, jezik);
    if (!popis) return stara ? { popis: stara, cijela: true } : { popis, cijela: false };
    // Node server nema paket: datoteke se uzimaju jedna po jedna, kako ih stranica traži
    if (!cijeli[PAKET]) return { popis, cijela: false };
    const skidanje = skiniCijelu(cache, popis, jezik);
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
function nova(jezik) {
  verzija[jezik] = odaberiVerziju(jezik).catch(() => ({ popis: null, cijela: false }));
  return verzija[jezik];
}
/** Verzija za datoteke otvorene stranice. Preglednik gasi SW kad miruje, pa se tada nastavlja sa spremljenom. */
function trenutna(jezik) {
  verzija[jezik] ||= (async () => {
    const stara = await zadnjaCijela(await caches.open(CACHE), jezik).catch(() => null);
    return stara ? { popis: stara, cijela: true } : odaberiVerziju(jezik);
  })().catch(() => ({ popis: null, cijela: false }));
  return verzija[jezik];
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
  self.clients
    .matchAll?.({ type: 'window', includeUncontrolled: true })
    .then((l) => new Set(l.map((k) => jezikOd(new URL(k.url).pathname))).forEach(trenutna))
    .catch(() => {});
});

async function odgovori(req, url, cekaj) {
  const stranica = req.mode === 'navigate';
  const jezik = jezikOd(url.pathname);
  const { popis, cijela } = await (stranica ? nova(jezik) : trenutna(jezik));
  const cache = await caches.open(CACHE).catch(() => null);
  const p = uPopisu(popis, url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname);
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
  if (req.mode === 'navigate' && !/^\/(en\/)?(index\.html)?$/.test(url.pathname)) return;
  let gotovo;
  e.waitUntil(new Promise((ok) => (gotovo = ok)));
  const dalje = [];
  const odgovor = odgovori(req, url, (o) => dalje.push(o));
  odgovor.catch(() => {}).then(() => Promise.all(dalje)).then(gotovo);
  e.respondWith(odgovor);
});
