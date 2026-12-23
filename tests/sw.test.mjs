// Nadogradnja igre (public/sw.js): nijedan prekid ne smije ostaviti pola stare i pola nove verzije.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const KOD = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
const ADRESA = 'https://igra.test';
const IMENA = ['/index.html', ...Array.from({ length: 30 }, (_, i) => `/js/d${i}.js`)];

/** Izdanje u kojem se od broja razlikuju sve datoteke (`sve`) ili samo tri. */
function izdanje(broj, sve = true) {
  const datoteke = {};
  IMENA.forEach((p, i) => {
    const v = sve || i < 3 ? broj : 1;
    datoteke[p] = { tekst: `${p} v${v} šapa`, otisak: `o${i}-${v}` };
  });
  return datoteke;
}

class Spremnik {
  mapa = new Map();
  k(u) {
    const x = new URL(u.url || u, ADRESA);
    return x.href;
  }
  async match(u, o = {}) {
    if (!o.ignoreSearch) return this.mapa.get(this.k(u))?.clone();
    const p = new URL(this.k(u)).pathname;
    for (const [k, r] of this.mapa) if (new URL(k).pathname === p) return r.clone();
    return undefined;
  }
  async put(u, r) {
    this.mapa.set(this.k(u), r);
  }
  async delete(u) {
    return this.mapa.delete(this.k(u));
  }
  async keys() {
    return [...this.mapa.keys()].map((url) => ({ url }));
  }
}

/** Poslužitelj i preglednik oko pravog sw.js; `pokreni()` je novi SW nad istim spremnikom. */
function svijet() {
  const s = { izdanje: izdanje(1), kvar: null, zahtjevi: [], spremnik: new Spremnik() };
  const posluzi = async (u) => {
    const p = new URL(u.url || u, ADRESA).pathname;
    s.zahtjevi.push(p);
    const kvar = s.kvar?.(p);
    if (kvar === 'mreza') throw new TypeError('nema mreže');
    if (kvar) return new Response('error code: 1027', { status: kvar });
    const d = s.izdanje;
    if (p === '/popis.json') return Response.json({ ...Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.otisak])), '/paket.txt': 'x' });
    if (p === '/paket.txt') {
      const popis = Object.entries(d).map(([k, v]) => [k, v.tekst.length, v.otisak]);
      return new Response(JSON.stringify(popis) + '\n' + Object.values(d).map((v) => v.tekst).join(''));
    }
    const f = d[p === '/' ? '/index.html' : p];
    return f ? new Response(f.tekst, { headers: { 'x-otisak': f.otisak } }) : new Response('', { status: 404 });
  };
  s.pokreni = () => {
    const slusa = {};
    const self = { addEventListener: (ime, f) => (slusa[ime] = f), skipWaiting() {}, clients: { claim: async () => {} } };
    vm.runInNewContext(KOD, {
      self, URL, Response, AbortController, clearTimeout,
      setTimeout: (f, ms) => setTimeout(f, ms).unref(),
      location: { origin: ADRESA },
      caches: { open: async () => s.spremnik, keys: async () => [], delete: async () => true },
      fetch: posluzi,
    });
    const uzmi = async (p, mode) => {
      let odgovor;
      let kraj;
      slusa.fetch({
        request: { method: 'GET', url: ADRESA + p, mode },
        waitUntil: (o) => (kraj = o),
        respondWith: (o) => (odgovor = o),
      });
      const r = await odgovor;
      const tekst = await r.text();
      await kraj;
      return r.ok ? tekst : `greška ${r.status}`;
    };
    /** Otvori igru: stranica pa sve skripte. Vraća sve različite verzije koje je dobila. */
    s.otvori = async () => {
      const dobio = [await uzmi('/', 'navigate')];
      for (const p of IMENA.slice(1)) dobio.push(await uzmi(p, 'cors'));
      await new Promise((ok) => setTimeout(ok, 20)); // spremanje u pozadini
      return dobio;
    };
  };
  s.pokreni();
  return s;
}
const tekstovi = (d) => Object.values(d).map((v) => v.tekst);

test('prvi posjet uzme paket, a igra se poslije otvara i bez poslužitelja', async () => {
  const s = svijet();
  assert.deepEqual(await s.otvori(), tekstovi(izdanje(1)));
  assert.deepEqual(s.zahtjevi, ['/popis.json', '/paket.txt']);
  for (const kvar of ['mreza', 429, 503]) {
    s.kvar = () => kvar;
    s.pokreni();
    assert.deepEqual(await s.otvori(), tekstovi(izdanje(1)), String(kvar));
  }
});

test('mala objava skida samo promijenjeno', async () => {
  const s = svijet();
  await s.otvori();
  s.izdanje = izdanje(2, false);
  s.zahtjevi = [];
  s.pokreni();
  assert.deepEqual(await s.otvori(), tekstovi(s.izdanje));
  assert.deepEqual(s.zahtjevi.sort(), ['/index.html', '/js/d0.js', '/js/d1.js', '/popis.json']);
});

test('prekid usred skidanja ostavlja cijelu staru verziju, a sljedeće otvaranje dobije novu', async () => {
  for (const sve of [true, false]) {
    const s = svijet();
    await s.otvori();
    s.izdanje = izdanje(2, sve);
    s.kvar = (p) => (p === '/paket.txt' || p === '/js/d1.js' ? 'mreza' : null);
    s.pokreni();
    assert.deepEqual(await s.otvori(), tekstovi(izdanje(1)));
    s.kvar = () => 'mreza';
    s.pokreni();
    assert.deepEqual(await s.otvori(), tekstovi(izdanje(1)));
    s.kvar = null;
    s.pokreni();
    assert.deepEqual(await s.otvori(), tekstovi(s.izdanje));
  }
});

test('objava usred skidanja: igrač dobije cijelu najnoviju verziju', async () => {
  const s = svijet();
  await s.otvori();
  s.izdanje = izdanje(2, false);
  s.kvar = (p) => {
    if (p === '/js/d1.js') s.izdanje = izdanje(3, false);
    return null;
  };
  s.pokreni();
  assert.deepEqual(await s.otvori(), tekstovi(izdanje(3, false)));
});

test('u spremniku ostaju samo zadnje dvije verzije', async () => {
  const s = svijet();
  for (const broj of [1, 2, 3, 4]) {
    s.izdanje = izdanje(broj);
    s.pokreni();
    await s.otvori();
  }
  const kljucevi = [...s.spremnik.mapa.keys()];
  assert.equal(kljucevi.length, 2 * IMENA.length + 1);
  assert.ok(!kljucevi.some((k) => /-[12]$/.test(k)));
});
