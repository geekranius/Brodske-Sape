// Tuđi serveri: prijava samo na službenoj adresi, granice napretka na računu, prestar i blokiran server.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as nodeModule from 'node:module';
import { readFileSync } from 'node:fs';
import { noviD1 } from './pomoc/d1.mjs';
import { GRANICE, moguce, prijenosMoguc } from '../cloudflare/src/granice.js';

const SAT = 3600_000;
const imaSqlite = await import('node:sqlite').then(() => true, () => false);
const opt = { skip: !imaSqlite || !nodeModule.registerHooks ? 'treba noviji Node 22' : false };
if (!opt.skip) {
  const lazni = 'data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}';
  nodeModule.registerHooks({ resolve: (s, c, n) => (s === 'cloudflare:workers' ? { url: lazni, shortCircuit: true } : n(s, c)) });
}
const mod = opt.skip ? null : await import('../cloudflare/src/worker.js');

async function racunica(dodatak = {}) {
  const env = { DB: await noviD1(), TAJNA: 'izmisljena-tajna-za-test', JAVNI_URL: 'https://igra.test', ...dodatak };
  const zovi = async (put, tijelo, { token, origin } = {}) => {
    const headers = { 'cf-connecting-ip': 'x', ...(token ? { authorization: 'Bearer ' + token } : {}), ...(origin ? { origin } : {}) };
    const r = await mod.default.fetch(new Request('https://igra.test' + put, { method: 'POST', headers, body: JSON.stringify(tijelo) }), env, { waitUntil: (p) => p?.catch?.(() => {}) });
    return { status: r.status, ...(await r.json()) };
  };
  const novi = await zovi('/api/racun/novi', { ime: 'Proba Jedan', lozinka: 'plavi-bicikl-42', email: 'proba@primjer.hr' });
  assert.ok(novi.token);
  const { igra } = await zovi('/api/racun/igra', { dogId: 'roxy' }, { token: novi.token });
  const spremi = (data, jos = {}) => zovi('/api/racun/napredak', { dogId: 'roxy', igra, data, ...jos }, { token: novi.token });
  const naRacunu = async () => JSON.parse((await env.DB.prepare("SELECT data FROM racun_psi WHERE dog_id = 'roxy'").first()).data);
  return { env, zovi, spremi, naRacunu, token: novi.token };
}

test('lozinku i token računa prima samo službena stranica, a ulaznicu smije provjeriti svaki server', opt, async () => {
  const s = await racunica();
  const prijava = { ime: 'Proba Jedan', lozinka: 'plavi-bicikl-42' };
  assert.equal((await s.zovi('/api/racun/prijava', prijava, { origin: 'https://igra.test' })).status, 200);
  for (const origin of ['http://192.168.1.16:3000', 'http://127.0.0.1:3077', 'https://nesto.trycloudflare.com', 'null']) {
    const r = await s.zovi('/api/racun/prijava', prijava, { origin });
    assert.equal(r.status, 403, origin);
    assert.match(r.error, /samo na igra\.test/);
    assert.equal((await s.zovi('/api/racun/ulaznica', {}, { origin, token: s.token })).status, 403);
  }
  const { ulaznica } = await s.zovi('/api/racun/ulaznica', { soba: 'ABC234' }, { token: s.token });
  assert.equal((await s.zovi('/api/racun/provjeri', { ulaznica }, { origin: 'http://127.0.0.1:3077' })).ime, 'Proba Jedan');
});

test('granice: najbolji igrač prođe, izmišljeni skok ne', () => {
  const p = { xp: 5000, kosti: 200, od: 0 };
  assert.ok(moguce(p, { xp: 5000 + 6400 * 4, kosti: 5000 }, 0), 'najveći quest uz sve bonuse, odmah');
  assert.ok(!moguce(p, { xp: 115_600, kosti: 0 }, SAT), 'od početka do 50. razine za sat');
  assert.ok(!moguce(p, { xp: 5000, kosti: 1e6 }, SAT));
  assert.ok(moguce(p, { xp: 0, kosti: 0 }, 0), 'manje nego prije uvijek smije (novi početak, potrošene kosti)');
  const dugo = p.xp + GRANICE.xp.odmah + GRANICE.xp.naSat * 72;
  assert.ok(moguce(p, { xp: dugo, kosti: 0 }, 1000 * SAT));
  assert.ok(!moguce(p, { xp: dugo + 1, kosti: 0 }, 1000 * SAT));
  assert.ok(prijenosMoguc({ xp: 300_000, bones: 50_000 }));
  assert.ok(!prijenosMoguc({ xp: 1e12 }));
});

test('nemoguć napredak ne prelazi na račun, a prijašnji ostaje', opt, async () => {
  const s = await racunica();
  assert.equal((await s.spremi({ xp: 900, bones: 40 })).status, 200);
  const r = await s.spremi({ xp: 5_000_000, bones: 40 });
  assert.deepEqual([r.status, r.granica], [422, true]);
  assert.equal((await s.naRacunu()).xp, 900);
  // ni u puno malih koraka
  let zadnji = 900;
  for (let xp = 9000; xp < 200_000; xp += 9000) if ((await s.spremi({ xp })).status === 200) zadnji = xp;
  assert.ok(zadnji <= GRANICE.xp.odmah + 1000, `${zadnji} XP`);
});

test('granica raste s vremenom, i kad se početno stanje pomakne nakon jednog dana', opt, async (t) => {
  const s = await racunica();
  const pravo = Date.now;
  let sati = 0;
  Date.now = () => pravo() + sati * SAT;
  t.after(() => (Date.now = pravo));
  assert.equal((await s.spremi({ xp: 25_000 })).status, 200);
  assert.equal((await s.spremi({ xp: 60_000 })).status, 422);
  sati = 4;
  assert.equal((await s.spremi({ xp: 60_000 })).status, 200);
  sati = 30;
  assert.equal((await s.spremi({ xp: 340_000 + 60_000 })).status, 422);
  assert.equal((await s.spremi({ xp: 300_000 })).status, 200, 'dan bez spremanja: 30 000 + 26 h igre');
});

test('stari napredak prelazi na račun i kad je velik, a nemoguć ne', opt, async () => {
  const s = await racunica();
  assert.equal((await s.spremi({ xp: 150_000 }, { prijenos: true })).status, 200, 'sa svijeta u koji je ušao');
  assert.equal((await s.spremi({ xp: 151_000 })).status, 200);
  assert.equal((await s.spremi({ xp: 1e9 }, { prijenos: true })).status, 422);
  const uvoz = (xp) => s.zovi('/api/racun/napredak', { dogId: 'mo', data: { xp }, uvoz: true }, { token: s.token });
  assert.equal((await uvoz(200_000)).status, 200);
  assert.equal((await uvoz(1e9)).status, 422);
});

test('soba: prestar i blokiran server je ne mogu otvoriti, a blokada se može maknuti', opt, async () => {
  const spremiste = new Map();
  const zatvoreni = [];
  const domacin = { send: (m) => zatvoreni.push(JSON.parse(m).t), close: (k) => zatvoreni.push(k) };
  const ctx = {
    setWebSocketAutoResponse() {},
    getWebSockets: (v) => (v === 'host' ? [domacin] : []),
    acceptWebSocket() {},
    storage: { get: async (k) => spremiste.get(k), put: async (k, v) => void spremiste.set(k, v), delete: async (k) => spremiste.delete(k) },
  };
  globalThis.WebSocketRequestResponsePair ??= class {};
  const soba = new mod.Soba(ctx, {});
  soba.odbij = (s, c, razlog) => razlog;
  globalThis.WebSocketPair = class { constructor() { return { 0: {}, 1: { serializeAttachment() {}, send() {} } }; } };
  const PravaResponse = globalThis.Response;
  // Node ne dopušta status 101
  globalThis.Response = class extends PravaResponse { constructor(b, o) { super(b, o?.status === 101 ? { status: 200 } : o); } };
  try {
    const otvori = (v) => soba.fetch(new Request(`https://x/signal/ABC234?uloga=host&kljuc=${'k'.repeat(20)}${v ? '&v=' + v : ''}`));
    const blokiraj = (blokirano) => soba.fetch(new Request('https://soba/blokada', { method: 'POST', body: JSON.stringify({ blokirano }) }));
    assert.match(await otvori('1.70.0'), /prestaru verziju/);
    assert.equal((await otvori('1.85.0')).status, 200);
    assert.equal((await otvori('')).status, 200, 'igra prije 1.85.0 nije slala verziju');
    await blokiraj(true);
    assert.ok(zatvoreni.includes('greska') && zatvoreni.includes(4003));
    assert.match(await otvori('1.85.0'), /blokirao/);
    await blokiraj(false);
    assert.equal((await otvori('1.85.0')).status, 200);
  } finally {
    globalThis.Response = PravaResponse;
  }
});

test('broj konzole je isti u host.mjs i u Workeru, a datum licence je valjan', () => {
  const citaj = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
  const w = citaj('../cloudflare/src/worker.js');
  assert.equal(w.match(/const KONZOLA = (\d+)/)[1], citaj('../host.mjs').match(/const KONZOLA = (\d+)/)[1]);
  assert.match(w, /const LICENCA = '\d{4}-\d\d-\d\d'/);
});
