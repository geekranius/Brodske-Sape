// Zajednička događanja u Brodu: raspored odvojen od Divljine, pravila servera, slobodna mjesta i to da
// jedan pas na prvoj razini sam stigne do cilja.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const W = worlds.brod;
const P = await js('dogadanja-podaci.js');
const G = await js('gradska-podaci.js');
const C = await js('content.js');
const { staticEntities } = await js('razmak.js');
const { DogadanjaHost } = await js('dogadanja-host.js');
const { BOR_BROD, VILKO } = await js('bozic-podaci.js');
const { ciljevi } = await js('ciljevi.js');

/** Server s lažnim satom i psima u Brodu. */
function server(...imena) {
  let sat = 1.8e12;
  const host = { players: new Map(), clients: new Set(), send: (c, m) => c.poruke.push(m) };
  const psi = imena.map((ime) => {
    const p = { id: ime, name: ime, region: 'brod', x: 0, y: 0, z: 0 };
    const c = { player: p, poruke: [], closed: false };
    host.players.set(ime, p);
    host.clients.add(c);
    return c;
  });
  const h = new DogadanjaHost(host, () => sat, 'brod');
  const teci = (ms) => {
    for (let t = 0; t < ms; t += 66) {
      sat += 66;
      h.tik();
    }
  };
  const pocni = (v) => {
    h.tik();
    h.receive(psi[0], { a: 'zovi', v });
    teci(P.NAJAVA + 200);
    assert.equal(h.e.faza, 'traje', v);
  };
  const na = (c, x, z) => Object.assign(c.player, { x: P.IGRALISTE[h.e.v].x + x, z: P.IGRALISTE[h.e.v].z + z });
  const korak = (c, i = 0) => h.receive(c, { a: 'korak', e: h.e.id, i });
  return { h, psi, teci, pocni, na, korak, t: () => (sat - h.e.od) / 1000 };
}

/** Bot trči 5,5 m/s (najsporiji pas na prvoj razini) i svaki otkucaj odluči kamo i što dalje. */
function odigraj(s, v, psi = s.psi) {
  const seme = P.sjemeOd(s.h.e.id);
  const st = new Map(psi.map((c) => {
    const d = G.DOLAZAK_GRAD[v];
    return [c, { x: d.x, z: d.z, uzeto: new Set(), red: 0, runda: -1 }];
  }));
  const idi = (q, x, z) => {
    const d = Math.hypot(x - q.x, z - q.z);
    const k = Math.min(1, (5.5 * 0.066) / (d || 1));
    q.x += (x - q.x) * k;
    q.z += (z - q.z) * k;
    return d * (1 - k);
  };
  while (s.h.e?.faza === 'traje') {
    const t = s.t();
    for (const [c, q] of st) {
      const potez = (i) => {
        s.na(c, q.x, q.z);
        const n = s.h.e.s.get(c.player.id) || 0;
        s.korak(c, i);
        return (s.h.e.s.get(c.player.id) || 0) > n;
      };
      if (v === 'kolo') {
        const k = G.koloNa(t);
        if (k.hop) potez(1 + k.stih);
        else {
          // najbliže svjetlo
          const korak = (Math.PI * 2) / G.KOLO.svjetala;
          const a = Math.atan2(q.z, q.x);
          const cilj = k.kut + Math.round((a - k.kut) / korak) * korak;
          idi(q, Math.cos(cilj) * G.KOLO.r, Math.sin(cilj) * G.KOLO.r);
          if (G.uSvjetlu(q.x, q.z, t)) potez(0);
        }
      } else if (v === 'bubnjevi') {
        const b = G.bubnjeviNa(seme, t);
        if (b.runda !== q.runda) Object.assign(q, { runda: b.runda, red: 0 });
        if (b.faza === 'ponovi' && q.red < b.niz.length) {
          const m = G.BUBNJEVI[b.niz[q.red]];
          if (idi(q, m.x, m.z) < 1 && potez(G.brojUdarca(b.runda, q.red))) q.red++;
        }
      } else if (v === 'vrane') {
        const l = G.vraneNa(t).filter((i) => !q.uzeto.has(i)).map((i) => G.vrana(seme, i)).filter((w) => t > w.t + G.VRANE.leti);
        const w = l.sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0];
        if (w && idi(q, w.x, w.z) < G.VRANE.doseg && potez(w.i)) q.uzeto.add(w.i);
      } else {
        idi(q, 0, 0);
        const r = G.rukNa(t);
        if (r.ruk && !q.uzeto.has(r.i) && potez(r.i)) q.uzeto.add(r.i);
      }
    }
    s.teci(1);
  }
  return s.h.e;
}

test('jedan pas na prvoj razini sam ispuni svaki cilj, a ostane mu vremena za igru', () => {
  const sek = {};
  for (const v of P.GRAD_IDS) {
    const s = server('Ana');
    s.pocni(v);
    const od = s.h.e.od;
    const e = odigraj(s, v);
    assert.ok(e.uspjeh, `${v}: ${e.n}/${e.cilj}`);
    sek[v] = (e.do - P.KRAJ_MS - od) / 1000;
    // dijete griješi: savršen bot treba biti gotov u najviše dvije trećine vremena, ali ne odmah
    assert.ok(sek[v] < P.DOGADANJA[v].traje * 0.67 && sek[v] > 25, `${v}: ${sek[v].toFixed(0)} s`);
  }
});

test('dva i četiri psa rade usporedno, svaki sa svojim, a cilj raste s njima', () => {
  for (const v of P.GRAD_IDS) for (const n of [2, 4]) {
    const s = server(...['Ana', 'Ivo', 'Eva', 'Jan'].slice(0, n));
    s.pocni(v);
    const e = odigraj(s, v);
    assert.ok(e.uspjeh, `${v} (${n}): ${e.n}/${e.cilj}`);
    assert.equal(e.s.size, n);
    assert.ok([...e.s.values()].every((k) => k >= P.MIN_TRUD), `${v}: svi su zaslužili škrinju`);
    assert.ok(e.cilj > P.DOGADANJA[v].cilj);
  }
});

test('server ne priznaje potez izdaleka, prerano, preko reda ni dvaput', () => {
  const s = server('Ana');
  const [c] = s.psi;
  s.pocni('splav');
  s.na(c, 0, 0);
  s.teci(500);
  s.korak(c, 0);
  assert.equal(s.h.e.n, 0, 'konop još nije zategnut');
  while (!G.rukNa(s.t()).ruk) s.teci(1);
  s.na(c, 30, -30);
  s.korak(c, 0);
  assert.equal(s.h.e.n, 0, 'pas nije na rivi');
  s.na(c, 0, 0);
  for (let i = 0; i < 5; i++) s.korak(c, 0);
  assert.equal(s.h.e.n, 1);

  const b = server('Ana');
  b.pocni('bubnjevi');
  const seme = P.sjemeOd(b.h.e.id);
  while (G.bubnjeviNa(seme, b.t()).faza !== 'ponovi') b.teci(1);
  const { niz } = G.bubnjeviNa(seme, b.t());
  const stani = (red) => b.na(b.psi[0], G.BUBNJEVI[niz[red]].x, G.BUBNJEVI[niz[red]].z);
  stani(1);
  b.korak(b.psi[0], 1);
  assert.equal(b.h.e.n, 0, 'drugi udarac ne vrijedi prije prvoga');
  stani(0);
  b.korak(b.psi[0], 0);
  b.teci(600);
  b.korak(b.psi[0], 0);
  assert.equal(b.h.e.n, 1);
  for (const i of [-1, 1e9, 'x', NaN]) b.korak(b.psi[0], i);
  assert.equal(b.h.e.n, 1);
});

test('Brod i Divljina imaju svaki svoj raspored', () => {
  const s = server('Ana');
  s.h.receive(s.psi[0], { a: 'zovi', v: 'jezero' });
  assert.equal(s.h.e, null, 'iz Broda se ne zove događanje u Divljini');
  s.teci(P.PRVO + 500);
  assert.ok(P.GRAD_IDS.includes(s.h.e.v));
  s.psi[0].player.region = 'divljina';
  s.h.tik();
  assert.equal(s.h.e, null);
  assert.equal(P.DOG_IDS.length, 9);
  assert.ok(!P.DOG_IDS.some((v) => P.GRAD_IDS.includes(v)));
  assert.ok(P.dogadanjaSada(Date.now(), 'brod').every((v) => P.regijaDog(v) === 'brod'));
});

test('igrališta u gradu su slobodna, a stalne stvari i Božić im ne smetaju', () => {
  const slobodno = (a, x, z, sto, r = 0.5) => assert.ok(!W.isBlocked(a.x + x, a.z + z, r, W.groundHeight(a.x + x, a.z + z)) && !W.isWater(a.x + x, a.z + z), `${a.v}: ${sto} (${x.toFixed(1)}, ${z.toFixed(1)}) nije slobodno`);
  const likovi = [...staticEntities().filter((e) => e.region === 'brod' && e.kind === 'lik'), { id: 'bor', ...BOR_BROD }, { r: 0.45, ...VILKO }];
  const daleko = (a, x, z, r, sto) => {
    for (const e of likovi) assert.ok(Math.hypot(a.x + x - e.x, a.z + z - e.z) > r + e.r, `${a.v}: ${sto} je na „${e.id}”`);
  };
  for (const a of G.IGRALISTA_GRADA) {
    const d = P.dolazak(a.v);
    slobodno(a, d.x - a.x, d.z - a.z, 'dolazak');
    slobodno(a, ...P.SKRINJA[a.v], 'škrinja');
    assert.ok(P.naMjestu(a.v, d));
  }
  const [kolo, bubnjevi, vrt, splav] = G.IGRALISTA_GRADA;
  for (let k = 0; k < 6.28; k += 0.1) for (const r of [5.7, G.KOLO.r, 7.9]) {
    slobodno(kolo, Math.cos(k) * r, Math.sin(k) * r, 'kolo', 0.4);
    daleko(kolo, Math.cos(k) * r, Math.sin(k) * r, 0.3, 'kolo');
  }
  for (const b of G.BUBNJEVI) {
    slobodno(bubnjevi, b.x, b.z, 'bubanj', G.BUBANJ.r);
    daleko(bubnjevi, b.x, b.z, G.BUBANJ.r, 'bubanj');
  }
  for (let z = -4; z <= 5; z++) for (const x of [-2, 0, 2]) slobodno(splav, x, z, 'konop');
  // vrana smije sletjeti i na drvo, ali do nje se mora moći dolajati
  for (let i = 0; i < 120; i++) {
    const v = G.vrana(77, i);
    let ima = false;
    for (let k = 0; k < 6.28 && !ima; k += 0.5) for (const r of [0, 2, 4]) if (!W.isBlocked(vrt.x + v.x + Math.cos(k) * r, vrt.z + v.z + Math.sin(k) * r, 0.5, 0)) ima = true;
    assert.ok(ima, `vrana ${i}`);
    assert.ok(vrt.x + v.x > 0 && vrt.x + v.x < 26 && vrt.z + v.z > -81 && vrt.z + v.z < -53, `vrana ${i} je izvan Vrta`);
  }
});

test('škrinja iz grada: kosti, iskustvo i poslastica, bez stvari iz Divljine', () => {
  for (const v of P.GRAD_IDS) {
    const D = P.DOGADANJA[v];
    assert.ok(C.TREATS[D.slastica], v);
    const n = P.nagradaZa(v, { uspjeh: true, moje: 12 });
    assert.ok(n.bones > 0 && n.bones <= 90 && n.xp > 0 && n.slastica === D.slastica);
    assert.deepEqual(n.res, {});
    assert.equal(P.nagradaZa(v, { uspjeh: true, moje: 12, udio: 0.35 }).slastica, null, 'cijeli dan isto ne donosi sve više');
    assert.ok(D.poziv.length > 20 && D.kako.length > 40 && D.kako.length < 150, v);
  }
  const s = P.popraviDogadanja({ vrste: { kolo: 2, dine: 1 }, ceka: { id: 'kolo-1', v: 'kolo', uspjeh: true, moje: 5 } });
  assert.deepEqual([s.vrste, s.ceka.v], [{ dine: 1, kolo: 2 }, 'kolo']);
});

test('„Što sada?” zna i za događanja u Brodu', () => {
  const l = ciljevi({}, { razina: 12, region: 'brod', otkriven: (k) => k === 'brod' });
  const d = l.find((c) => c.id.startsWith('dogadanje:'));
  assert.equal(d.kraj, 'brod');
  assert.match(d.opis, /ploče na Trgu/);
});
