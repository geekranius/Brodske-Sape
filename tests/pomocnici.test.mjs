// Klase, psi pomoćnici i njihova pamet: s jednim pomoćnikom se može prijeći svaki pohod, a pomoćnik
// nikad ne rješava umjesto igrača niti se pretvara u igrača.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../public/js/pohod-logika.js';
import { KLASE, KLASE_IDS, RANGOVI, klasaZa, cistiLik, klaseEkipe, sKlasama, rangKlase, doRanga } from '../public/js/klase.js';
import { POMOCNICI, POMOCNICI_IDS, NAJAM_MS, MJESTA, cijenaNajma, osobinePomocnika, vrijediJos } from '../public/js/pomocnici.js';
import { ODBROJ_MS } from '../public/js/pohod-ekipe.js';
import { GameHost } from '../public/js/hostcore.js';
import { Mjesovita } from './pomoc/botovi.mjs';

const SVE = ['tamnica', 'oblaci', 'vrt'];

test('klase: jedna po osobini, zadana je najjača osobina, izmišljeno se odbaci', () => {
  assert.equal(new Set(Object.values(KLASE).map((k) => k.attr)).size, 6);
  assert.equal(klasaZa({ snaga: 3, njuh: 7, pamet: 5 }), 'tragac');
  assert.deepEqual(cistiLik({ kl: 'bog', r: 99, at: [900, 'x', -5] }), { kl: 'cuvar', r: 5, at: [60, 3, 1, 3, 3, 3] });
  assert.equal(rangKlase(0), 1);
  assert.equal(rangKlase(RANGOVI.at(-1)), RANGOVI.length);
  assert.equal(doRanga(1), 1);
  assert.deepEqual(klaseEkipe([{ kl: 'cuvar', r: 1 }, { kl: 'cuvar', r: 3 }, { kl: 'srce', kl2: 'mudrac', r: 2 }]), { cuvar: 3, srce: 2, mudrac: 2 });
});

test('svaka klasa olakšava pohod, a viši rang barem jednako', () => {
  const vise = ['srca', 'popust', 'ples', 'krug', 'prozor', 'radost', 'pad', 'svijetli', 'oprost'];
  for (const [razina, izazov] of [[1, 0], [30, 7], [50, 15]]) {
    const P0 = P.parametri({ razina, izazov });
    for (const id of KLASE_IDS) {
      let prije = P0;
      for (let r = 1; r <= 5; r++) {
        const Q = sKlasama(P0, { [id]: r });
        assert.notDeepEqual(Q, P0);
        for (const k of Object.keys(Q)) {
          if (Q[k] === (prije[k] ?? 0)) continue;
          assert.ok(vise.includes(k) ? Q[k] >= (prije[k] ?? 0) : Q[k] <= prije[k], `${id} ${k}`);
        }
        prije = Q;
      }
    }
  }
});

// jedna soba duboke tamnice sa samim psom zadane klase
function samUSobi(tip, kl, r = 1) {
  const sim = new P.PohodSim({ seed: 5, vrsta: 'duboka', mjesto: 'led', razina: 50, izazov: 15 }, 1e6);
  const soba = sim.L.sobe[1];
  soba.tip = tip;
  soba.m = P.ZAGONETKE[tip].gen(P.slucajni(3), sim.L.P, 13.5);
  const pas = { id: 'p', kl, r, y: soba.y, anim: 'idle', ry: 0, ...P.globalno(soba, 0, 8) };
  sim.i = 1;
  sim.s = P.ZAGONETKE[tip].pocetak(sim.pravila([pas]));
  let now = 1e6;
  const tik = (ms = 60) => { sim.tik((now += ms), [pas]); return sim.fx.map((f) => f.v); };
  return { sim, soba, pas, tik, sad: () => now };
}

test('Mudrac: prva pogreška u sobi se ne broji, ni pad, ni valjak, ni srce kod čuvara', () => {
  for (const v of ['pad', 'valjak']) {
    const { sim, tik } = samUSobi('straza', 'mudrac');
    sim.udarac(v);
    assert.ok(tik().includes('oprost'), 'ekipa vidi da je oprošteno');
    assert.equal(sim.greske, 0);
    sim.udarac(v);
    tik();
    assert.equal(sim.greske, 1, 'druga se broji');
    const bez = samUSobi('straza', 'srce');
    bez.sim.udarac(v);
    bez.tik();
    assert.equal(bez.sim.greske, 1);
  }
  for (const [kl, manje] of [['mudrac', 0], ['srce', 1]]) {
    const { sim, tik, sad } = samUSobi('cuvar', kl);
    tik();
    Object.assign(sim.s, { f: 1, e: { v: 'val', od: sad(), do: sad() + 100, hit: 0 } });
    const h = sim.s.h;
    sim.udarac('val');
    tik();
    tik(200);
    assert.equal(sim.s.e, null);
    assert.equal(h - sim.s.h, manje, kl);
  }
});

test('Skakač: most stoji dulje i kad je pas sam', () => {
  const stoji = (kl, r) => {
    const { soba, pas, tik, sad, sim } = samUSobi('most', kl, r);
    Object.assign(pas, P.globalno(soba, soba.m.blizu[0].x, soba.m.blizu[0].z));
    tik();
    Object.assign(pas, P.globalno(soba, 0, 11));
    const od = sad();
    while (tik() && sim.s.o);
    return sad() - od;
  };
  assert.ok(stoji('skakac', 1) > stoji('srce', 1) + 500);
  assert.ok(stoji('skakac', 5) > stoji('skakac', 1) + 300);
});

test('jedan igrač s jednim ili dva pomoćnika prijeđe svaki pohod', () => {
  const vidjeno = new Set();
  for (let i = 0; i < 72; i++) {
    const o = { seed: 500 + i * 37, vrsta: SVE[i % 3], razina: [1, 12, 30, 50][i % 4], izazov: [0, 4, 12][Math.floor(i / 12) % 3] };
    const e = new Mjesovita(o, 1 + (Math.floor(i / 6) % 2), 1 + (Math.floor(i / 3) % 2), i % 2 === 1);
    const ok = e.igraj();
    const z = e.poSobi.at(-1);
    assert.ok(ok, `zapelo: ${JSON.stringify(o)} ljudi ${e.ljudi.length} botova ${e.botovi.length} soba ${z.i} ${z.tip} ${JSON.stringify(e.sim.s)} ${JSON.stringify(e.psi.map((p) => e.lok(p)))}`);
    e.poSobi.forEach((s) => vidjeno.add(s.tip));
  }
  for (const t of Object.keys(P.ZAGONETKE).filter((x) => !P.ZAGONETKE[x].dub)) assert.ok(vidjeno.has(t), `zagonetka ${t} nije odigrana`);
});

test('cijena najma: raste s razinom, a jedan dobar pohod je vrati', () => {
  for (const id of POMOCNICI_IDS) {
    for (const razina of [1, 10, 25, 50]) {
      const c = cijenaNajma(id, razina);
      if (razina > 1) assert.ok(c > cijenaNajma(id, 1));
      const n = P.nagrada({ razina, izazov: 0, zvj: 3, n: 2 }).bones;
      assert.ok(n * (POMOCNICI[id].kl.length > 1 ? 2 : 1.05) > c, `${id} ${razina}: ${c} prema ${n}`);
      assert.ok(c > n * 0.6, 'najam nije poklon');
    }
    const at = osobinePomocnika(id, 50);
    assert.equal(at.length, 6);
  }
  assert.equal(new Set(POMOCNICI_IDS.flatMap((id) => POMOCNICI[id].kl)).size, KLASE_IDS.length);
  assert.equal(vrijediJos({ grom: 1000 + NAJAM_MS }, 'grom', 1000), NAJAM_MS);
  assert.equal(vrijediJos({}, 'grom'), 0);
});

test('mjesta pomoćnika u predvorju: svaki ima svoje, ništa se ne dira', async () => {
  const { PORTALI, PREDVORJE_PLOCA, PREDVORJE_IZLAZ, PREDVORJE_SPAWN } = await import('../public/js/pohod-sadrzaj.js');
  assert.deepEqual(MJESTA.map((m) => m.id).sort(), [...POMOCNICI_IDS].sort());
  const ostalo = [...PORTALI.map((p) => ({ ...p, r: 6 })), { ...PREDVORJE_PLOCA, r: 5 }, { ...PREDVORJE_IZLAZ, r: 6 }, { ...PREDVORJE_SPAWN, r: 4 }, { x: 6.5, z: 9, r: 4 }];
  for (const [i, m] of MJESTA.entries()) {
    assert.ok(Math.hypot(m.x, m.z) < 24, `${m.id} je na otoku`);
    for (const o of ostalo) assert.ok(Math.hypot(o.x - m.x, o.z - m.z) > o.r, `${m.id} preblizu`);
    for (const n of MJESTA.slice(i + 1)) assert.ok(Math.hypot(n.x - m.x, n.z - m.z) > 2.8);
  }
});

// ---- domaćin
function soba() {
  const host = new GameHost({ persistence: { load: async () => ({}), save: async () => {} }, log() {}, warn() {} });
  const uđi = (ime, pas, lv = 12) => {
    const c = { send: (m) => c.poruke.push(m), poruke: [], closed: false };
    const k = host.connect ? host.connect(c) : c;
    return { c, k, ime, pas, lv };
  };
  return { host, uđi };
}
void soba;
void ODBROJ_MS;
