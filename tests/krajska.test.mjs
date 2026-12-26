// Događanja na Gajni, u Šumi Striborovoj, u Vinogorju i na Dilju: počnu samo na poziv, jedan pas ih sam može dovršiti, a
// svaka pomoć ostavi trag u svijetu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const P = await js('dogadanja-podaci.js');
const K = await js('krajska-podaci.js');
const C = await js('content.js');
const { staticEntities } = await js('razmak.js');
const { DogadanjaHost } = await js('dogadanja-host.js');
const { ciljevi } = await js('ciljevi.js');
const { NOVO, zaPovratnika } = await js('novosti.js');
const VRSTE = Object.keys(K.KRAJSKA);

function server(regija, ...imena) {
  let sat = 1.8e12;
  const host = { players: new Map(), clients: new Set(), send: (c, m) => c.poruke.push(m) };
  const psi = imena.map((ime) => {
    const p = { id: ime, name: ime, region: regija, x: 0, y: 0, z: 0 };
    const c = { player: p, poruke: [], closed: false };
    host.players.set(ime, p);
    host.clients.add(c);
    return c;
  });
  const h = new DogadanjaHost(host, () => sat, regija);
  const teci = (ms) => {
    for (let t = 0; t < ms; t += 66) {
      sat += 66;
      h.tik();
    }
  };
  const pocni = (v) => {
    h.receive(psi[0], { a: 'zovi', v });
    while (h.e.faza !== 'traje') teci(66);
  };
  const na = (c, x, z) => Object.assign(c.player, { x: P.IGRALISTE[h.e.v].x + x, z: P.IGRALISTE[h.e.v].z + z });
  const korak = (c, i) => h.receive(c, { a: 'korak', e: h.e.id, i });
  return { h, psi, teci, pocni, na, korak, t: () => (sat - h.e.od) / 1000 };
}

/** Bot od 5,5 m/s koji ide na najbliže, a pred čapljom stane. */
function odigraj(s, v) {
  const seme = P.sjemeOd(s.h.e.id);
  const st = new Map(s.psi.map((c) => [c, { x: K.DOLAZAK_KRAJ[v].x, z: K.DOLAZAK_KRAJ[v].z, uzeto: new Set() }]));
  while (s.h.e.faza === 'traje') {
    const t = s.t();
    for (const [c, q] of st) {
      const potez = (i) => {
        s.na(c, q.x, q.z);
        const n = s.h.e.s.get(c.player.id) || 0;
        s.korak(c, i);
        if ((s.h.e.s.get(c.player.id) || 0) > n) q.uzeto.add(i);
      };
      const f = K.capljaNa(t);
      if (v === 'caplja' && f.faza !== 'slobodno') {
        if (f.faza === 'gleda' && f.f > K.CAPLJA.gleda * 0.72 && !q.uzeto.has(f.i)) potez(f.i);
        continue;
      }
      const l = v === 'kaca'
        ? K.hrpeNa(t).map((i) => K.hrpaGrozda(seme, i)).filter((h) => t > K.zreloOd(h))
        : v === 'jezevi'
          ? K.jezeviNa(t).map((i) => ({ ...K.LISCE[K.hrpaJezica(seme, i)], i }))
          : v === 'caplja'
        ? K.peraNa(t).map((i) => ({ ...K.pero(seme, i), i: K.PERO_OD + i })).filter((w) => t > w.t + K.CAPLJA.pada)
        : K.domaciZivi(t).map((i) => ({ ...K.domaciNa(seme, i, t), i }));
      const w = l.filter((o) => !q.uzeto.has(o.i)).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0];
      if (!w) continue;
      const d = Math.hypot(w.x - q.x, w.z - q.z);
      const k = Math.min(1, (5.5 * 0.066) / (d || 1));
      q.x += (w.x - q.x) * k;
      q.z += (w.z - q.z) * k;
      if (d * (1 - k) < 1.6) potez(w.i);
    }
    s.teci(1);
  }
  return s.h.e;
}

test('u krajevima ništa ne zove samo od sebe, a događanje počne kad ga netko zatraži', () => {
  for (const v of VRSTE) {
    const s = server(P.regijaDog(v), 'Ana');
    s.teci(20 * 60000);
    assert.equal(s.h.e, null);
    assert.equal(s.h.sljedece, null);
    assert.ok(s.psi[0].poruke.every((m) => !m.e && !m.sl));
    s.h.receive(s.psi[0], { a: 'zovi', v: 'kolo' });
    assert.equal(s.h.e, null, 'događanje iz grada ovdje ne postoji');
    s.h.receive(s.psi[0], { a: 'zovi', v });
    assert.equal(s.h.e.faza, 'najava');
    s.teci(P.NAJAVA_SAM + 200);
    assert.equal(s.h.e.faza, 'traje', 'pas koji je sam ne čeka društvo');
    s.teci(P.DOGADANJA[v].traje * 1000 + P.KRAJ_MS + 1000);
    assert.equal(s.h.e, null);
    s.teci(10 * 60000);
    assert.equal(s.h.e, null, 'poslije kraja se ne ponavlja samo');
    const d = server(P.regijaDog(v), 'Ana', 'Ivo');
    d.h.receive(d.psi[0], { a: 'zovi', v });
    d.teci(P.NAJAVA_SAM + 2000);
    assert.equal(d.h.e.faza, 'najava', 'drugi pas ima vremena dotrčati');
  }
  assert.ok(P.imaRaspored('brod') && P.imaRaspored('divljina'));
  assert.equal(P.GRAD_IDS.length, 4);
  assert.equal(P.DOG_IDS.length, 9);
});

test('jedan pas sam ispuni cilj, a dva i četiri rade usporedno', () => {
  for (const v of VRSTE) for (const n of [1, 2, 4]) {
    const s = server(P.regijaDog(v), ...['Ana', 'Ivo', 'Eva', 'Jan'].slice(0, n));
    s.pocni(v);
    const od = s.h.e.od;
    const e = odigraj(s, v);
    assert.ok(e.uspjeh, `${v} (${n}): ${e.n}/${e.cilj}`);
    assert.ok([...e.s.values()].every((k) => k >= P.MIN_TRUD));
    const sek = (e.do - P.KRAJ_MS - od) / 1000;
    if (n === 1) assert.ok(sek > 25 && sek < P.DOGADANJA[v].traje * 0.67, `${v}: ${sek.toFixed(0)} s`);
  }
});

test('server ne priznaje pero dok čaplja gleda, ulov izdaleka ni isti ulov dvaput', () => {
  const s = server('gajna', 'Ana');
  const [c] = s.psi;
  s.pocni('caplja');
  const seme = P.sjemeOd(s.h.e.id);
  while (!(K.capljaNa(s.t()).faza === 'gleda' && K.capljaNa(s.t()).f > 1)) s.teci(1);
  const w = K.pero(seme, 1);
  s.na(c, w.x, w.z);
  s.korak(c, K.PERO_OD + 1);
  assert.equal(s.h.e.n, 0);
  s.korak(c, 3);
  assert.equal(s.h.e.n, 0, 'krug koji još nije došao');

  const d = server('stribor', 'Ana');
  d.pocni('domaci');
  d.teci(3000);
  const m = K.domaciNa(P.sjemeOd(d.h.e.id), 0, d.t());
  d.na(d.psi[0], m.x + 8, m.z);
  d.korak(d.psi[0], 0);
  assert.equal(d.h.e.n, 0);
  d.na(d.psi[0], m.x, m.z);
  d.korak(d.psi[0], 0);
  d.teci(700);
  d.korak(d.psi[0], 0);
  assert.equal(d.h.e.n, 1);
});

test('Domaći su sporiji od najsporijeg psa i ostaju na proplanku', () => {
  for (let i = 0; i < 80; i++) {
    let p = null;
    for (let t = i * 2; t < i * 2 + 15; t += 0.1) {
      const q = K.domaciNa(99, i, t);
      assert.ok(Math.hypot(q.x, q.z) < 11.2, `${i}: ${Math.hypot(q.x, q.z)}`);
      if (p) assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 1, 'nema teleportiranja');
      p = q;
    }
  }
});

test('grožđe s osom čeka, a ježići se ne skrivaju po dvoje', () => {
  const s = server('vinogorje', 'Ana');
  const [c] = s.psi;
  s.pocni('kaca');
  const seme = P.sjemeOd(s.h.e.id);
  const h = K.hrpaGrozda(seme, 2);
  assert.ok(h.osa);
  s.teci((h.t + K.KACA.raste + 1) * 1000);
  s.na(c, h.x, h.z);
  s.korak(c, 2);
  assert.equal(s.h.e.n, 0, 'osa još sjedi');
  s.teci(K.KACA.osa * 1000);
  s.korak(c, 2);
  s.teci(1000);
  s.korak(c, 2);
  assert.equal(s.h.e.n, 1, 'ista hrpa broji se jednom');
  for (const l of K.LISCE) assert.ok(Math.hypot(l.x, l.z) < 10.2);
  for (const [i, a] of K.LISCE.entries()) for (const b of K.LISCE.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 3.2, 'između hrpa se može proći');
  for (const q of [3, 77, 4242]) for (let t = 0; t < K.KRAJSKA.jezevi.traje; t += 0.5) {
    const l = K.jezeviNa(t).map((i) => K.hrpaJezica(q, i));
    assert.equal(new Set(l).size, l.length, `${q} ${t}`);
  }
});

test('igrališta, likovi, slika i fenjeri stoje na slobodnom mjestu', () => {
  const e = staticEntities();
  for (const a of K.IGRALISTA_KRAJA) {
    const w = worlds[P.regijaDog(a.v)];
    const slobodno = (x, z, sto) => assert.ok(!w.isBlocked(x, z, 0.45, w.groundHeight(x, z)) && !w.isWater(x, z), `${a.v}: ${sto} (${x.toFixed(1)}, ${z.toFixed(1)})`);
    for (let k = 0; k < 6.28; k += 0.2) for (const r of [0, 3, 6, 9, a.r - 0.8]) slobodno(a.x + Math.cos(k) * r, a.z + Math.sin(k) * r, 'igralište');
    const d = P.dolazak(a.v);
    assert.ok(P.naMjestu(a.v, d));
    // licem prema sredini
    assert.ok(Math.sin(d.ry) * (a.x - d.x) + Math.cos(d.ry) * (a.z - d.z) > 0, a.v);
    const lik = C.NPC_BY_ID[P.DOGADANJA[a.v].lik];
    assert.equal(lik.zove, a.v);
    assert.equal(lik.region, P.regijaDog(a.v));
    const du = Math.hypot(lik.x - a.x, lik.z - a.z);
    assert.ok(du > a.r + 0.8 && du < a.r + 6, 'lik je uz rub, a ne na igralištu');
    for (const q of e) if (q.region === w.id && !q.soft && Number.isFinite(q.x)) assert.ok(Math.hypot(q.x - a.x, q.z - a.z) > a.r, `${q.id} je na igralištu`);
  }
});

test('trag u svijetu raste s pomoći, a nagrada za punu zbirku je jedna', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 7, 9, 10, 50].map(K.koliko), [0, 1, 2, 2, 3, 4, 4, 5, 5]);
  assert.deepEqual([0, 1, 2, 4, 9, 10, 60].map(K.josDo), [1, 1, 2, 3, 1, 0, 0]);
  for (const v of VRSTE) {
    assert.equal(K.ZBIRKA[v].sto.length, K.PRAG.length);
    assert.ok(C.ACHIEVEMENTS.some((a) => a.id === K.ZBIRKA[v].znacka));
    const n = P.nagradaZa(v, { uspjeh: true, moje: 12 });
    assert.ok(n.bones <= 90 && C.TREATS[n.slastica] && !Object.keys(n.res).length);
    assert.ok(P.DOGADANJA[v].kako.length < 150);
  }
  assert.equal(typeof worlds.gajna.zbirka.caplja, 'function');
  assert.equal(typeof worlds.stribor.zbirka.domaci, 'function');
  assert.equal(typeof worlds.vinogorje.zbirka.kaca, 'function');
  assert.equal(typeof worlds.dilj.zbirka.jezevi, 'function');
});

test('„Što sada?” i „Što je novo” vode do lika', () => {
  const l = ciljevi({}, { razina: 20, region: 'gajna', pos: { x: 0, z: 0 }, otkriven: (k) => k === 'gajna' });
  const d = l.find((c) => c.id === 'dogadanje:caplja');
  assert.match(d.korak, /Perka/);
  assert.deepEqual([d.x, d.z], [C.NPC_BY_ID.gj_perka.x, C.NPC_BY_ID.gj_perka.z]);
  const n = NOVO.find((x) => x.id === 'krajevi');
  assert.equal(n.kamo({ flags: { st_otvoren: true } }, { kraj: 'brod' }).kraj, 'stribor');
  assert.equal(n.kamo({ flags: {} }, { kraj: 'brod' }).kraj, 'gajna');
  assert.ok(!n.probao({ dogadanja: { vrste: { kolo: 3 } } }) && n.probao({ dogadanja: { vrste: { domaci: 1 } } }));
  assert.ok(n.opis.length <= 110);
  assert.ok(zaPovratnika({ flags: { visitedGajna: true, visitedBasne: true, visitedZagreb: true }, docek: { docekao: true }, igrice: { skrivaca: { wins: 2 } } }, { zadnjiPut: Date.parse('2026-12-23T00:00:00Z'), razina: 15, sad: Date.parse('2026-12-23T12:00:00Z') }).some((x) => x.id === 'krajevi'));
  const m = NOVO.find((x) => x.id === 'kaca');
  assert.equal(m.kamo({ flags: { visitedVinogorje: true } }, { kraj: 'brod' }).kraj, 'vinogorje');
  assert.equal(m.kamo({ flags: { visitedVinogorje: true, visitedDilj: true } }, { kraj: 'dilj' }).kraj, 'dilj');
  assert.ok(m.probao({ dogadanja: { vrste: { jezevi: 1 } } }) && !m.treba({ flags: {} }) && m.opis.length <= 110);
  assert.ok(!zaPovratnika({}, { zadnjiPut: Date.parse('2026-12-23T00:00:00Z'), razina: 15, sad: Date.parse('2026-12-23T12:00:00Z') }).some((x) => x.id === 'krajevi'), 'tko još ne može na Gajnu, ne dobiva poziv');
});

test('lik koji poziva na igru zove na nju i dok nudi svoj quest', async () => {
  const { Game } = await js('game.js');
  for (const npc of C.ALL_NPCS.filter((n) => n.zove)) {
    const q = C.ALL_QUESTS.find((x) => x.giver === npc.id);
    if (!q) continue;
    const uvjet = [q.require?.quest, ...(q.require?.allQuests || [])].filter(Boolean);
    let razgovor = null;
    const zvao = [];
    const g = Object.assign(Object.create(Game.prototype), {
      pos: { x: 0, z: 0 }, koraci: { razgovor: () => false }, playersInRegion: () => 1, dogadanja: { razgovor: (n) => zvao.push(n.id) },
      progress: { quests: Object.fromEntries(uvjet.map((id) => [id, { status: 'done' }])), flags: {}, xp: 1e6, pickedBones: [], achievements: [] },
      ui: { openDialogue: (d) => { razgovor = d; }, closeDialogue() {} },
    });
    g.talk({ npc, mesh: { rotation: {} } });
    const o = razgovor?.options.find((x) => x.label.includes(npc.pocni));
    assert.ok(o, `${npc.id}: ${JSON.stringify(razgovor?.options.map((x) => x.label))}`);
    o.action();
    assert.deepEqual(zvao, [npc.id]);
  }
});
