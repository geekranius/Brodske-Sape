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
    u.zahtjevi++;
    if (u.bezVeze) throw new Error('nema veze');
    // Cloudflare kad je dnevna kvota potrošena: stranica s greškom 1027, bez našeg JSON-a
    if (u.odbija) return new Response('<html>error code: 1027</html>', { status: u.odbija });
    const r = await worker.fetch(new Request(url, { method: o.method, headers: { ...o.headers, 'cf-connecting-ip': u.ip }, body: o.body }), env, { waitUntil: (p) => p?.catch?.(() => {}) });
    if (u.odgovorSeGubi) throw new Error('veza je pukla prije odgovora');
    return r;
  };
  const satSada = Date.now;
  const uredaj = (ip) => {
    const u = { ip, spremnik: new Map(), pomak: 0, bezVeze: false, odgovorSeGubi: false, odbija: 0, zahtjevi: 0 };
    // na uređaju: spremište, sat i mreža su njegovi dok radnja traje
    u.na = async (fn) => {
      aktivan = u;
      u.r ??= new Racun('https://igra.test');
      return fn(u.r);
    };
    u.zatvori = () => {
      clearTimeout(u.r?.saveTimer);
      clearTimeout(u.r?.kopijaTimer);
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
          clearTimeout(r.kopijaTimer);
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

for (const [ime, kvar] of [['kvota potrošena (429)', { odbija: 429 }], ['kvar (503)', { odbija: 503 }], ['bez odgovora', { bezVeze: true }]]) {
  test(`poslužitelj ne radi, ${ime}: igra se s uređaja, a napredak kasnije stigne na račun`, opt, async () => {
    const { A, B } = await dvaUredaja();
    await kreni(A);
    await A.spremi({ xp: 100 });
    A.zatvori();
    Object.assign(A, kvar);
    const start = await A.na((r) => r.startGame('roxy', ''));
    assert.deepEqual([start.data.xp, start.bezPosluzitelja, start.ime], [100, true, 'Proba Jedan']);
    await A.spremi({ xp: 180 });
    A.zatvori(); // osvježena stranica dok poslužitelja još nema
    assert.equal(await kreni(A), 180);
    const poruke = [];
    A.r.net = { emit: (t) => poruke.push(t) };
    await A.spremi({ xp: 220 });
    Object.assign(A, { odbija: 0, bezVeze: false });
    await A.spremi({ xp: 230 });
    assert.deepEqual(poruke, ['racun_opet']);
    assert.equal(await kreni(B), 230, 'drugi uređaj vidi napredak s računa');
  });
}

test('poslužitelj ne radi: pas kojeg nema na uređaju ne kreće ispočetka', opt, async () => {
  const { A, B } = await dvaUredaja();
  await kreni(B, 'mo');
  await B.spremi({ xp: 900 });
  await kreni(A);
  A.zatvori();
  A.odbija = 429;
  await assert.rejects(kreni(A, 'mo'), (e) => e.nedostupan && /Na računu je siguran.*Roxy/.test(e.message));
  A.odbija = 0;
  assert.equal(await kreni(A, 'mo'), 900);
});

test('poslužitelj ne radi: ne pita ga se sve češće, a kopija na uređaju je uvijek zadnja', opt, async () => {
  const { A } = await dvaUredaja();
  await kreni(A);
  A.odbija = 429;
  const razmaci = [];
  for (let i = 1; i <= 8; i++) {
    await A.spremi({ xp: i });
    razmaci.push(Math.round((A.r.opetOd - Date.now()) / 1000));
  }
  assert.deepEqual(razmaci, [8, 16, 32, 64, 128, 256, 300, 300]);
  const prije = A.zahtjevi;
  await A.na(async (r) => {
    r.save({ xp: 9 });
    await r.flush(true); // kartica u pozadini ili zatvorena
    clearTimeout(r.saveTimer);
    clearTimeout(r.kopijaTimer);
  });
  assert.equal(A.zahtjevi, prije);
  A.zatvori();
  assert.equal(await kreni(A), 9);
});

test('igralo se na oba uređaja bez veze: igrač bira, ništa se ne briše samo', opt, async () => {
  for (const odabir of [true, false]) {
    const { A, B } = await dvaUredaja();
    await kreni(A);
    await A.spremi({ xp: 100 });
    A.odbija = 429;
    await A.spremi({ xp: 400 });
    await kreni(B);
    await B.spremi({ xp: 150 });
    A.odbija = 0;
    await A.spremi({ xp: 410 });
    assert.equal(A.r.game.lost, true, 'račun čuva ono s drugog uređaja');
    await A.spremi({ xp: 420 });
    const pitanja = [];
    A.r.pitaj = async (o) => pitanja.push([o.ovdje.xp, o.racun.xp]) && odabir;
    assert.equal(await kreni(A), odabir ? 420 : 150);
    assert.deepEqual(pitanja, [[420, 150]]);
  }
});

test('napredak drugog psa koji je ostao na uređaju ode na račun pri otvaranju igre', opt, async () => {
  const { A, B } = await dvaUredaja();
  await kreni(A, 'mo');
  A.odbija = 503;
  await A.spremi({ xp: 70 });
  A.zatvori();
  A.odbija = 0;
  await A.na((r) => r.me());
  for (let i = 0; i < 20; i++) await new Promise((ok) => setTimeout(ok, 5));
  assert.equal(await kreni(B, 'mo'), 70);
});

test('puna memorija uređaja: ne ostaje stara kopija kao da je zadnja', opt, async () => {
  const { A } = await dvaUredaja();
  await kreni(A);
  await A.spremi({ xp: 100 });
  const set = A.spremnik.set.bind(A.spremnik);
  A.spremnik.set = () => { throw new Error('QuotaExceededError'); };
  await A.spremi({ xp: 200 });
  A.spremnik.set = set;
  assert.deepEqual(await A.na((r) => r.psiNaUredaju()), []);
  assert.equal(await kreni(A), 200);
});

test('stanje poslužitelja: jedna pukla veza ne sakrije „Isprobaj odmah”', async () => {
  const { stanjePosluzitelja } = await import('../public/js/posluzitelj.js');
  let n = 0;
  const dohvati = async () => {
    if (!n++) throw new TypeError('Failed to fetch');
    return Response.json({ game: 'brodske-sape', mode: 'cloud' });
  };
  const o = await stanjePosluzitelja({ spremnik: null, cekajMs: 1, dohvati });
  assert.equal(o.status.mode, 'cloud');
  assert.equal(n, 2);
});

test('stanje poslužitelja: odbijanje i tišina vrijede kao Cloudflare, a 404 kao obični hosting', async () => {
  const { stanjePosluzitelja } = await import('../public/js/posluzitelj.js');
  const m = new Map();
  const spremnik = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  const s = (r) => stanjePosluzitelja({ spremnik, cekajMs: 1, dohvati: async () => { if (!r) throw new Error('mreža'); return r; } });
  assert.deepEqual(await s(null), { status: null, odmaraSe: false }, 'nepoznata adresa bez odgovora');
  assert.equal((await s(new Response('1027', { status: 429 }))).status.mode, 'cloud');
  assert.deepEqual(await s(new Response('', { status: 404 })), { status: null, odmaraSe: false });
  await s(Response.json({ game: 'brodske-sape', mode: 'cloud', version: '9.9.9' }));
  for (const r of [null, new Response('', { status: 503 })]) {
    const o = await s(r);
    assert.deepEqual([o.status.version, o.odmaraSe], ['9.9.9', true]);
  }
});

test('puno novih igrača iza iste IP adrese: računi se otvaraju, a dobrodošlice čuvaju dnevnu granicu mailova', opt, async (t) => {
  const { env, zovi } = await svijet();
  const pravi = globalThis.fetch;
  t.after(() => (globalThis.fetch = pravi));
  let poslano = 0;
  globalThis.fetch = async () => (poslano++, new Response('{"ok":true}'));
  Object.assign(env, { APPS_SCRIPT_URL: 'https://mail.test', APPS_SCRIPT_KLJUC: 'x' });
  const odgovori = [];
  for (let i = 0; i < 41; i++) odgovori.push(await zovi('/api/racun/novi', { ip: 'skola', tijelo: { ime: 'Novi' + i, lozinka: 'lozinka-1', email: `n${i}@example.com` } }));
  await cekaj();
  assert.ok(odgovori.slice(0, 40).every((r) => r.status === 200));
  assert.equal(odgovori[40].status, 429);
  assert.equal(poslano, 25);
  assert.equal(odgovori.filter((r) => r.mail).length, 25); // igra ne tvrdi da je mail poslan kad nije
  // zaboravljena lozinka i dalje šalje
  await zovi('/api/racun/zaboravljena', { ip: 'skola', tijelo: { ime: 'Novi39' } });
  await cekaj();
  assert.equal(poslano, 26);
});

/** Uz lažni sat: pusti da započeto slanje stvarno završi. */
async function smiri(r) {
  do await new Promise((ok) => setImmediate(ok));
  while (r.saving || r.bridge.busy);
}

test('sat igranja troši najviše 30 zahtjeva, a napredak je uvijek na uređaju', opt, async (t) => {
  const { A } = await dvaUredaja();
  await kreni(A);
  const prije = A.zahtjevi;
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: Date.now() });
  A.r.startBridge();
  await A.na(async (r) => {
    // spremanje svakih 5 s, kao kad pas stalno nešto skuplja
    for (let s = 5; s <= 3600; s += 5) {
      r.save({ xp: s });
      t.mock.timers.tick(5000);
      await smiri(r);
      const naUredaju = [...A.spremnik].filter(([k]) => k.startsWith('bs_racun_cekanje:')).map(([, v]) => JSON.parse(v).data?.xp);
      assert.ok(naUredaju.includes(s), `kopija kasni u ${s}. sekundi`);
    }
  });
  const uSatu = A.zahtjevi - prije;
  assert.ok(uSatu >= 10 && uSatu <= 30, `${uSatu} zahtjeva`);
  t.diagnostic(`${uSatu} zahtjeva u satu`);
  A.r.stopBridge();
  A.zatvori();
  t.mock.timers.reset();
});

test('zatvaranje kartice šalje napredak jednom, iako ga preglednik javi više puta', opt, async () => {
  const { A } = await dvaUredaja();
  await kreni(A);
  const prije = A.zahtjevi;
  await A.na(async (r) => {
    // visibilitychange, beforeunload i pagehide
    const slanja = [];
    for (let i = 0; i < 3; i++) {
      r.save({ xp: 70 });
      slanja.push(r.flush(true));
    }
    await Promise.all(slanja);
  });
  assert.equal(A.zahtjevi, prije + 1);
  A.zatvori();
  assert.equal(await kreni(A), 70);
});

test('zatvaranje kartice: ako slanje ne stigne, napredak čeka na uređaju', opt, async () => {
  const { A } = await dvaUredaja();
  await kreni(A);
  A.bezVeze = true;
  await A.na(async (r) => {
    const slanja = [];
    for (let i = 0; i < 2; i++) {
      r.save({ xp: 80 });
      slanja.push(r.flush(true));
    }
    await Promise.all(slanja);
  });
  A.zatvori();
  A.bezVeze = false;
  assert.equal(await kreni(A), 80);
});

test('preglednik koji ne sprema na uređaj šalje na račun češće', opt, async (t) => {
  const { A } = await dvaUredaja();
  await kreni(A);
  globalThis.localStorage.setItem = () => {
    throw new Error('puno');
  };
  const prije = A.zahtjevi;
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  await A.na(async (r) => {
    for (let s = 5; s <= 300; s += 5) {
      r.save({ xp: s });
      t.mock.timers.tick(5000);
      await smiri(r);
    }
  });
  assert.ok(A.zahtjevi - prije >= 5, `${A.zahtjevi - prije} zahtjeva`);
  A.zatvori();
  t.mock.timers.reset();
});

test('osvježavanje usred igre: kopija na uređaju je zadnja i kad poslužitelj ne odgovara', opt, async () => {
  const { A } = await dvaUredaja();
  await kreni(A);
  await A.spremi({ xp: 100 });
  A.bezVeze = true;
  // game.js na beforeunload samo zapiše kopiju, jer igrač može i ostati
  await A.na((r) => {
    r.save({ xp: 130 });
    r.kopijaSada();
  });
  A.zatvori();
  A.bezVeze = false;
  assert.equal(await kreni(A), 130);
});
