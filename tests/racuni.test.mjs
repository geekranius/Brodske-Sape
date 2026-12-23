// Računi: pravi Worker (worker.js) na bazi u memoriji i pravi racun.js na dva „uređaja”.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as nodeModule from 'node:module';
import { noviD1 } from './pomoc/d1.mjs';

const imaSqlite = await import('node:sqlite').then(() => true, () => false);
const opt = { skip: !imaSqlite || !nodeModule.registerHooks ? 'treba noviji Node 22' : false };
if (!opt.skip) {
  // worker.js uvozi DurableObject iz okoline Cloudflarea
  const lazni = 'data:text/javascript,export class DurableObject{}';
  nodeModule.registerHooks({ resolve: (s, c, n) => (s === 'cloudflare:workers' ? { url: lazni, shortCircuit: true } : n(s, c)) });
}
globalThis.window ??= { addEventListener() {} };
const worker = opt.skip ? null : (await import('../cloudflare/src/worker.js')).default;
const { Racun } = await import('../public/js/racun.js');

const cekaj = () => new Promise((ok) => setTimeout(ok, 0));

/** Poslužitelj i uređaji. Svaki uređaj ima svoje spremište, svoj sat i može ostati bez veze. */
async function svijet() {
  const env = { DB: await noviD1(), TAJNA: 'izmisljena-tajna-za-test' };
  let aktivan = null;
  globalThis.localStorage = {
    getItem: (k) => aktivan.spremnik.get(k) ?? null,
    setItem: (k, v) => void aktivan.spremnik.set(k, String(v)),
    removeItem: (k) => void aktivan.spremnik.delete(k),
    key: (i) => [...aktivan.spremnik.keys()][i] ?? null,
    get length() {
      return aktivan.spremnik.size;
    },
  };
  globalThis.fetch = async (url, o = {}) => {
    const u = aktivan;
    if (u.bezVeze) throw new Error('nema veze');
    const r = await worker.fetch(new Request(url, { method: o.method, headers: { ...o.headers, 'cf-connecting-ip': u.ip }, body: o.body }), env, { waitUntil: (p) => p?.catch?.(() => {}) });
    if (u.odgovorSeGubi) throw new Error('veza je pukla prije odgovora');
    return r;
  };
  const satSada = Date.now;
  const uredaj = (ip) => {
    const u = { ip, spremnik: new Map(), pomak: 0, bezVeze: false, odgovorSeGubi: false };
    // na uređaju: spremište, sat i mreža su njegovi dok radnja traje
    u.na = async (fn) => {
      aktivan = u;
      u.r ??= new Racun('https://igra.test');
      return fn(u.r);
    };
    u.zatvori = () => {
      clearTimeout(u.r?.saveTimer);
      u.r = null;
    };
    u.spremi = (data) =>
      u.na(async (r) => {
        Date.now = () => satSada() + u.pomak;
        try {
          r.save(data);
          await r.flush();
          await cekaj();
        } finally {
          Date.now = satSada;
          clearTimeout(r.saveTimer);
        }
      });
    return u;
  };
  const zovi = async (put, { token, tijelo, metoda, ip = 'x' } = {}) => {
    const r = await worker.fetch(new Request('https://igra.test' + put, { method: metoda || (tijelo ? 'POST' : 'GET'), headers: { ...(token ? { authorization: 'Bearer ' + token } : {}), 'cf-connecting-ip': ip }, body: tijelo ? JSON.stringify(tijelo) : undefined }), env, { waitUntil: (p) => p?.catch?.(() => {}) });
    return { status: r.status, ...(await r.json()) };
  };
  return { env, uredaj, zovi };
}
const LOZINKA = 'plavi-bicikl-42';
async function dvaUredaja() {
  const s = await svijet();
  const A = s.uredaj('1');
  const B = s.uredaj('2');
  await A.na((r) => r.register('Proba Jedan', LOZINKA, 'proba@primjer.hr'));
  await B.na((r) => r.login('Proba Jedan', LOZINKA));
  return { ...s, A, B };
}
const kreni = (u, pas = 'roxy') => u.na(async (r) => {
  const d = (await r.startGame(pas, '')).data;
  clearTimeout(r.saveTimer);
  return d?.xp ?? null;
});

test('računi: tuđi napredak se ne može ni pročitati ni prepisati', opt, async () => {
  const s = await dvaUredaja();
  await kreni(s.A);
  await s.A.spremi({ xp: 100 });
  const C = s.uredaj('3');
  await C.na((r) => r.register('Proba Dva', LOZINKA, 'dva@primjer.hr'));
  const mojId = s.A.r.state.id;
  const token = C.r.state.token;
  const igra = s.A.r.game.igra;
  assert.equal(await kreni(C), null, 'drugi račun dobiva svoj, prazan napredak');
  for (const tijelo of [
    { dogId: 'roxy', igra, data: { xp: 1 } },
    { dogId: 'roxy', igra, data: { xp: 1 }, racun: mojId, id: mojId },
  ]) assert.equal((await s.zovi('/api/racun/napredak', { token, tijelo })).status, 409);
  await s.zovi('/api/racun/napredak', { token, tijelo: { dogId: 'roxy', data: { xp: 2 }, uvoz: true, racun: mojId } });
  for (const put of ['/api/racun/ja', '/api/racun/izvoz']) {
    assert.equal((await s.zovi(put)).status, 401);
    assert.ok(!JSON.stringify(await s.zovi(put, { token })).includes(mojId));
  }
  assert.equal((await s.zovi('/api/progress/roxy')).status, 401);
  assert.equal(await kreni(s.B), 100);
});

test('računi: mnogo pokušaja lozinke odjednom ne prolazi ograničenje', opt, async () => {
  const s = await dvaUredaja();
  // prava baza je preko mreže, pa odgovor na čitanje kasni i upiti se isprepletu
  const { prepare } = s.env.DB;
  const spora = (q) => ({ ...q, bind: (...a) => spora(q.bind(...a)), first: async () => { const r = await q.first(); await new Promise((ok) => setTimeout(ok, 30)); return r; } });
  s.env.DB.prepare = (sql) => spora(prepare(sql));
  const l = await Promise.all(Array.from({ length: 40 }, (_, i) => s.zovi('/api/racun/prijava', { ip: 'n' + i, tijelo: { ime: 'Proba Jedan', lozinka: 'kriva-lozinka-' + i } })));
  assert.ok(l.filter((r) => r.status !== 429).length <= 10, `${l.filter((r) => r.status !== 429).length} pokušaja je provjereno`);
});

test('dva uređaja: noviji preuzima igru, stari više ne sprema', opt, async () => {
  const { A, B } = await dvaUredaja();
  await kreni(A);
  await A.spremi({ xp: 100 });
  assert.equal(await kreni(B), 100);
  await B.spremi({ xp: 200 });
  await A.spremi({ xp: 101 });
  assert.equal(A.r.game.lost, true);
  assert.equal(await kreni(A), 200);
});

test('dva uređaja: stara kopija s krivim satom ne pregazi noviji napredak', opt, async () => {
  const { A, B } = await dvaUredaja();
  await kreni(A);
  await A.spremi({ xp: 100 });
  A.pomak = 3 * 3600_000; // sat na uređaju žuri tri sata
  A.bezVeze = true;
  await A.spremi({ xp: 110 });
  A.zatvori();
  A.bezVeze = false;
  await kreni(B);
  await B.spremi({ xp: 500 });
  assert.equal(await kreni(A), 500);
});

test('jedan uređaj: napredak bez interneta čeka i kad sat kasni', opt, async () => {
  const { A } = await dvaUredaja();
  await kreni(A);
  await A.spremi({ xp: 100 });
  A.pomak = -3 * 3600_000;
  A.bezVeze = true;
  await A.spremi({ xp: 150 });
  A.zatvori();
  A.bezVeze = false;
  assert.equal(await kreni(A), 150);
  // zatvoreno prije nego što je stiglo na server: kopija mora ostati
  A.zatvori();
  assert.equal(await kreni(A), 150);
});

test('jedan uređaj: server je spremio, ali odgovor nije stigao', opt, async () => {
  const { A } = await dvaUredaja();
  await kreni(A);
  await A.spremi({ xp: 100 });
  A.odgovorSeGubi = true;
  await A.spremi({ xp: 150 });
  A.odgovorSeGubi = false;
  A.bezVeze = true;
  A.pomak = -3600_000;
  await A.spremi({ xp: 160 });
  A.zatvori();
  A.bezVeze = false;
  assert.equal(await kreni(A), 160);
});

test('jedan uređaj: kopija jednog psa preživi igru s drugim psom i drugim računom', opt, async () => {
  const { A } = await dvaUredaja();
  await kreni(A);
  A.bezVeze = true;
  await A.spremi({ xp: 150 });
  A.zatvori();
  A.bezVeze = false;
  await kreni(A, 'mo');
  await A.spremi({ xp: 5 });
  await A.na((r) => r.endGame());
  await A.na((r) => r.logout());
  await A.na((r) => r.register('Proba Tri', LOZINKA, 'tri@primjer.hr'));
  assert.equal(await kreni(A), null, 'drugi račun ne dobiva tuđu kopiju');
  await A.spremi({ xp: 7 });
  await A.na((r) => r.endGame());
  await A.na((r) => r.logout());
  await A.na((r) => r.login('Proba Jedan', LOZINKA));
  assert.equal(await kreni(A), 150);
});

test('kopija iz starije verzije igre i dalje vrijedi', opt, async () => {
  const { A } = await dvaUredaja();
  await kreni(A);
  await A.spremi({ xp: 100 });
  const racun = A.r.state.id;
  A.zatvori();
  A.spremnik.set('bs_racun_cekanje', JSON.stringify({ racun, dogId: 'roxy', data: { xp: 130 }, t: Date.now() + 1000 }));
  assert.equal(await kreni(A), 130);
  assert.equal(A.spremnik.has('bs_racun_cekanje'), false);
});
