// „Zvijezde Velikog Psa”: zadaci se mogu riješiti i sa sporim psom, sam i u društvu, a priča ide redom.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const { ZvjezdaniZadatak, kamenje, DOHVAT } = await js('zvijezde-logika.js');
const { ZV_QUESTS, ZV_RAZINE, ZVIJEZDE_PSA, ZV_ITEMS, ZV_ACHIEVEMENTS, ZV_PAMTI } = await js('zvijezde-sadrzaj.js');
const { ALL_QUESTS, QUEST_BY_ID, NPC_BY_ID, ITEMS, ACHIEVEMENTS, LEVELS } = await js('content.js');
const { meetsRequire } = await js('ui.js');
const { stepRegion } = await js('game.js').catch(() => ({ stepRegion: (q, s) => s.region || q.region }));
const { NavGrid } = await js('pathfind.js');
const { GameHost } = await js('hostcore.js');

const DT = 1 / 30;
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const slucaj = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const zadaci = ZV_QUESTS.flatMap((q) => q.steps.map((s, i) => ({ q, s, i })).filter((x) => x.s.type === 'zvijezda'));

/** Pas koji trči brzinom v i reagira s malim zakašnjenjem, kao dijete. */
function odigraj(s, n, v, sjeme) {
  const z = new ZvjezdaniZadatak(s, slucaj(sjeme));
  const psi = Array.from({ length: n }, (_, i) => ({ x: s.x + i * 2, z: s.z + 3, lavez: 0, vidi: null, misli: 0 }));
  let red = [];
  let zadnji = -1;
  while (!z.gotovo && z.t < 400) {
    const l = z.svijetli?.();
    if (s.igra === 'ples') {
      if (z.gleda) { if (z.ft < 0) red = []; if (l !== zadnji && l >= 0) red.push(l); zadnji = l; }
    }
    psi.forEach((p, i) => {
      p.misli -= DT;
      p.lavez -= DT;
      if (p.misli <= 0) {
        p.misli = 0.25;
        if (z.sjene.length) {
          const po = [...z.sjene].sort((a, b) => d2(a, s) - d2(b, s) || a.id - b.id);
          p.vidi = { ...po[Math.min(po.length - 1, i)], stani: 3.5 };
        } else if (s.igra === 'ples') p.vidi = z.gleda ? null : i ? null : { ...kamenje(s)[red[z.dalje]], stani: 0.3 };
        else p.vidi = { ...z.gdje(), stani: s.igra === 'iskra' ? 0.2 : 3 };
        if (s.igra === 'crta') p.vidi = { ...(z.nosi ? s.tocke[s.crte[z.n][1]] : z.i), stani: 0.5 };
      }
      if (!p.vidi) return;
      const d = d2(p, p.vidi);
      if (d > p.vidi.stani) { p.x += ((p.vidi.x - p.x) / d) * Math.min(d, v * DT); p.z += ((p.vidi.z - p.z) / d) * Math.min(d, v * DT); }
      if (z.sjene.length && d < DOHVAT.sjena - 0.8 && p.lavez <= 0) { p.lavez = 0.5; z.lavez(p.x, p.z); }
    });
    z.korak(DT, psi);
  }
  return z;
}

test('svaki zadatak prođe i pas koji samo hoda, sam i u društvu', () => {
  for (const { q, s, i } of zadaci) {
    for (const n of [1, 2, 4]) {
      for (const v of [4.3, 7.5]) {
        for (let k = 1; k <= 6; k++) {
          const z = odigraj(s, n, v, k * 97);
          assert.ok(z.gotovo, `${q.id}#${i} ${s.igra}: ${n} pasa, ${v} m/s, sjeme ${k}`);
          assert.ok(z.t < 240, `${q.id}#${i} ${s.igra}: predugo, ${z.t.toFixed(0)} s (${n} pasa, ${v} m/s)`);
        }
      }
    }
  }
});

test('straža se ne može proći stajanjem na mjestu, a zvijezda sama ne ide', () => {
  const straza = zadaci.find((x) => x.s.igra === 'straza').s;
  const z = new ZvjezdaniZadatak(straza, slucaj(5));
  while (z.t < 120 && !z.gotovo) { z.korak(DT, [straza]); if (Math.floor(z.t * 2) !== Math.floor((z.t - DT) * 2)) z.lavez(straza.x, straza.z); }
  assert.equal(z.gotovo, false);
  const p = zadaci.find((x) => x.s.igra === 'pratnja').s;
  const w = new ZvjezdaniZadatak(p, slucaj(5));
  for (let t = 0; t < 60; t += DT) w.korak(DT, [{ x: p.x + 20, z: p.z }]);
  assert.equal(w.tocka, 1);
});

test('u plesu tko pretrči preko krivog kamena ne griješi, a tko stane, gleda isti red ponovno', () => {
  const s = zadaci.find((x) => x.s.igra === 'ples').s;
  const z = new ZvjezdaniZadatak(s, slucaj(3));
  const k = kamenje(s);
  const daleko = { x: s.x, z: s.z };
  while (z.gleda) z.korak(DT, [daleko]);
  const krivi = k.findIndex((_, i) => i !== z.red[0]);
  for (let t = 0; t < 0.35; t += DT) z.korak(DT, [k[krivi]]);
  z.korak(DT, [daleko]);
  assert.equal(z.gleda, false);
  const red = [...z.red];
  for (let t = 0; t < 1; t += DT) z.korak(DT, [k[krivi]]);
  assert.equal(z.gleda, true);
  assert.deepEqual(z.red, red);
});

test('u crtanju svjetlo bez psa izblijedi i vrati se, a svaki pokušaj ima više vremena', () => {
  const s = zadaci.find((x) => x.s.igra === 'crta').s;
  const z = new ZvjezdaniZadatak(s, slucaj(3));
  const a = s.tocke[s.crte[0][0]];
  const traje = () => { let t = 0; do { z.korak(DT, [{ x: a.x, z: a.z }]); t += DT; } while (z.nosi && t < 60); return t; };
  const prvi = traje();
  assert.ok(prvi < 20);
  assert.equal(z.n, 0);
  assert.deepEqual([z.i.x, z.i.z], [a.x, a.z]);
  assert.ok(traje() > prvi * 1.3);
});

test('slika stanja je dovoljno mala i poslužitelj je prosljeđuje samo psima u istom kraju', () => {
  for (const { s } of zadaci) {
    const z = new ZvjezdaniZadatak(s, slucaj(9));
    for (let i = 0; i < 40; i++) z.dodajSjenu(-123.45 + i, 345.67);
    assert.ok(JSON.stringify(z.slika()).length < 900, s.igra);
  }
  const poslano = [];
  const h = Object.assign(Object.create(GameHost.prototype), { send: (c, m) => poslano.push([c.id, m]), clients: null });
  const klijent = (id, region) => ({ id, closed: false, msgWindow: Date.now(), msgCount: 0, player: { id, region } });
  const a = klijent('a', 'dilj');
  h.clients = [a, klijent('b', 'dilj'), klijent('c', 'brod')];
  h.receive(a, { t: 'zvj', k: 'zv_adhara.2', s: { p: 1 } });
  h.receive(a, { t: 'zvj', k: 'bilo.sto', s: { p: 1 } });
  h.receive(a, { t: 'zvj', k: 'zv_adhara.2', s: { p: 'x'.repeat(2000) } });
  assert.deepEqual(poslano, [['b', { t: 'zvj', id: 'a', k: 'zv_adhara.2', s: { p: 1 } }]]);
});

test('poglavlja idu redom, svako traži svoju razinu i vraća svoju zvijezdu', () => {
  const p = { quests: { kn_gajna: { status: 'done' }, kn_knjiga: { status: 'done' } }, flags: {}, xp: 0 };
  ZV_QUESTS.forEach((q, i) => {
    assert.equal(QUEST_BY_ID[q.id], q);
    assert.equal(q.zv, i + 1);
    assert.equal(q.require.level, ZV_RAZINE[i]);
    p.xp = LEVELS[ZV_RAZINE[i] - 1].xp - 1;
    assert.equal(meetsRequire(q, p), false, `${q.id} je prerano dostupan`);
    p.xp += 1;
    assert.equal(meetsRequire(q, p), true, q.id);
    p.quests[q.id] = { status: 'done' };
    const zad = q.steps.filter((s) => s.type === 'zvijezda');
    assert.ok(zad.length, q.id);
    assert.equal(zad.filter((s) => s.setFlag === (q.id === 'zv_finale' ? 'zv_cijeli' : `zv_${s.zvijezda}`) && ZVIJEZDE_PSA.some((z) => z.id === s.zvijezda)).length, 1, q.id);
    // XP poglavlja ne smije preskočiti cijeli razmak do sljedećeg
    if (ZV_RAZINE[i + 1]) assert.ok(q.reward.xp < LEVELS[ZV_RAZINE[i + 1] - 1].xp - LEVELS[ZV_RAZINE[i] - 1].xp);
    for (const s of q.steps) {
      assert.ok(s.how?.length > 20, `${q.id}: ${s.title}`);
      assert.ok(!/[{}]/.test(s.title), s.title);
      for (const n of [s.npc, ...(s.type === 'talkMany' ? s.targets : [])]) if (n) assert.ok(NPC_BY_ID[n], n);
      if (s.points) assert.equal(s.count, s.points.length);
    }
  });
  for (const id of Object.keys(ZV_ITEMS)) assert.ok(ITEMS[id]);
  for (const a of ZV_ACHIEVEMENTS) assert.ok(ACHIEVEMENTS.includes(a));
  for (const id of Object.keys(ZV_PAMTI)) assert.ok(NPC_BY_ID[id]);
  assert.ok(!/[\u0400-\u04FF]/.test(JSON.stringify(ZV_QUESTS)));
  assert.equal(new Set(ALL_QUESTS.map((q) => q.id)).size, ALL_QUESTS.length);
});

test('krugovi su prohodni, a do svih mjesta vodi put', () => {
  const nav = {};
  const lose = [];
  for (const q of ZV_QUESTS) q.steps.forEach((s, i) => {
    const r = stepRegion(q, s);
    const w = worlds[r];
    const n = (nav[r] ??= new NavGrid(w));
    const zid = (x, z) => n.cost[n.idx(...n.cellOf(x, z))] >= 200 || w.isWater?.(x, z);
    if (s.type === 'zvijezda') {
      let b = 0;
      let sve = 0;
      for (let R = 0; R <= s.r; R++) for (let a = 0; a < 24; a++) { sve++; if (zid(s.x + Math.cos(a / 3.82) * R, s.z + Math.sin(a / 3.82) * R)) b++; }
      if (b / sve > 0.07) lose.push(`${q.id}#${i}: krug zakrčen ${b}/${sve}`);
      if (s.igra === 'ples') for (const k of kamenje(s)) if (zid(k.x, k.z)) lose.push(`${q.id}#${i}: kamen u prepreci`);
    }
    const giver = NPC_BY_ID[q.giver];
    const od = giver.region === r ? giver : null;
    for (const p of [...(s.spots || []), ...(s.points || []), ...(s.put || []), ...(s.tocke || []), ...(s.x != null ? [s] : [])]) {
      if (zid(p.x, p.z)) lose.push(`${q.id}#${i}: (${p.x}, ${p.z}) u prepreci`);
      if (!od) continue;
      const put = n.findPath(od.x, od.z, p.x, p.z);
      const kraj = put?.at(-1);
      if (!kraj || Math.hypot(kraj[0] - p.x, kraj[1] - p.z) > 3) lose.push(`${q.id}#${i}: nema puta do (${p.x}, ${p.z})`);
    }
  });
  assert.deepEqual(lose, []);
});
