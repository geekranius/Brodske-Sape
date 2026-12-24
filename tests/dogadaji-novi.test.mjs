// Novi događaji u svijetu: isti raspored za sve, nikad ista vrsta dvaput zaredom, mjesto je dostupno
// pješice, a svaku malu igru može dovršiti pas koji radi ono što piše u uputi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
globalThis.document.body.classList ??= { contains: () => false, add() {}, remove() {}, toggle() {} };
const { eventFor, EVENTS, EVENT_REGIONS, Divljina } = await js('divljina.js');
const { NOVI, NOVI_OPISI } = await js('dogadaji-novi.js');
const { NavGrid } = await js('pathfind.js');
const C = await js('content.js');
const { zadaciZaDan } = await js('dnevni.js');
const SP = { brod: C.SPAWN, poloj: C.POLOJ_SPAWN, ramarin: C.RAMARIN_SPAWN, vinogorje: C.VINOGORJE_SPAWN, dilj: C.DILJ_SPAWN, gajna: C.GJ_SPAWN, stribor: C.ST_SPAWN, papuk: C.PAPUK_SPAWN, basne: C.BS_SPAWN };

function lazna(region) {
  const toasts = [];
  const nagrade = [];
  const game = {
    worlds, region, world: worlds[region], pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, z: 0 }, time: 0, levelInfo: { level: 1 },
    progress: { flags: {}, quests: {}, events: { n: 0, done: [] } },
    ui: { toast: (t) => toasts.push(t), addChat() {}, openDialogue() {} }, audio: { pickup() {}, error() {} }, effects: { burst() {}, confetti() {}, ring() {} },
    updateTracker() {}, saveSoon() {}, unlock() {}, addTreat() {}, rewardSimple: (r) => nagrade.push(r),
  };
  return { game, toasts, nagrade };
}

test('raspored događaja: sve vrste dođu na red, nikad ista dvaput zaredom', () => {
  for (const region of EVENT_REGIONS) {
    const vrsta = Object.keys(EVENTS).filter((k) => EVENTS[k].regions.includes(region));
    assert.ok(vrsta.length >= 5, `${region}: samo ${vrsta.length} vrsta`);
    let zadnja = null;
    const vidjeno = new Set();
    for (let n = 6000000; n < 6000400; n++) {
      const e = eventFor(region, n);
      if (e) { assert.notEqual(e.kind, zadnja, `${region} ${n}`); vidjeno.add(e.kind); }
      zadnja = e?.kind ?? null;
    }
    assert.equal(vidjeno.size, vrsta.length, region);
  }
});

test('do svakog događaja dolazi se pješice', () => {
  const lose = [];
  for (const region of EVENT_REGIONS) {
    const { game } = lazna(region);
    const d = new Divljina(game);
    const nav = new NavGrid(worlds[region]);
    for (let n = 6000000; n < 6000040; n++) {
      const e = eventFor(region, n);
      if (!e) continue;
      d.startEvent(e);
      const s = d.ev?.spot;
      const end = s && nav.findPath(SP[region].x, SP[region].z, s.x, s.z)?.at(-1);
      if (!end || Math.hypot(end[0] - s.x, end[1] - s.z) > 2.5) lose.push(`${region} ${e.kind} ${JSON.stringify(s)}`);
      d.clearEvent();
    }
  }
  assert.deepEqual(lose, []);
});

// pas koji slijedi uputu: trči do cilja 7 m/s
function odigraj(D, game, ev) {
  const W = game.world;
  const dt = 1 / 30;
  const idi = (x, z, v = 7) => {
    const dx = x - game.pos.x;
    const dz = z - game.pos.z;
    const L = Math.hypot(dx, dz);
    const k = L > 0.05 ? Math.min(v, L / dt) / L : 0;
    game.vel = { x: dx * k, z: dz * k };
    game.pos.x += dx * k * dt;
    game.pos.z += dz * k * dt;
    game.pos.y = W.groundHeight(game.pos.x, game.pos.z);
  };
  game.pos = { x: ev.spot.x + 1, y: 0, z: ev.spot.z + 3 };
  for (let i = 0; i < 30 * 120 && !D.isDone(ev); i++) {
    const meta = D.meta(ev);
    if (ev.kind === 'lopta') {
      // stani iza lopte pa je guraj prema krugu
      const a = Math.atan2(ev.gol.x - ev.l.x, ev.gol.z - ev.l.z);
      const iza = { x: ev.l.x - Math.sin(a) * 1.6, z: ev.l.z - Math.cos(a) * 1.6 };
      const kut = Math.atan2(ev.l.x - game.pos.x, ev.l.z - game.pos.z);
      if (Math.abs(Math.atan2(Math.sin(kut - a), Math.cos(kut - a))) < 0.5) idi(ev.l.x, ev.l.z, 5);
      else idi(iza.x + Math.cos(a) * 1.2, iza.z - Math.sin(a) * 1.2);
    } else if (ev.kind === 'pahulje') {
      const p = [...ev.pahulje].sort((a, b) => a.h - b.h).find((x) => x.h > 0.6);
      if (p) idi(p.x, p.z);
    } else if (ev.kind === 'vila') {
      const a = Math.atan2(game.pos.z - ev.spot.z, game.pos.x - ev.spot.x) + ev.smjer * 0.4;
      idi(ev.spot.x + Math.cos(a) * 3, ev.spot.z + Math.sin(a) * 3);
    } else if (ev.kind === 'tamburas') {
      const od = ev.t % NOVI.tamburas.PERIOD;
      if (od < dt * 1.5) D.onBark();
    } else if (ev.kind === 'sesiri') {
      const s = ev.sesiri[ev.kod];
      if (ev.faza === 'biraj') { idi(s.x, s.z + 0.4); if (Math.hypot(game.pos.x - s.x, game.pos.z - s.z) < 0.6) D.interactions().find((x) => /šešir/.test(x.prompt)).run(); }
    } else idi(meta.x, meta.z);
    D.tickEvent(dt, Date.now());
  }
  return ev.t;
}

test('svaku novu malu igru dovrši pas koji slijedi uputu, u svakom kraju', () => {
  const lose = [];
  for (const [kind, def] of Object.entries(NOVI_OPISI)) {
    for (const region of def.regions) {
      for (const seed of [11, 987654, 55555]) {
        const { game, nagrade } = lazna(region);
        const D = new Divljina(game);
        const sad = Date.now();
        D.startEvent({ key: `${region}:${kind}:${seed}`, region, kind, seed, start: sad, end: sad + 170000 });
        const ev = D.ev;
        if (!ev) { lose.push(`${kind} ${region} ${seed}: nema mjesta`); continue; }
        if (kind === 'pacici' && ev.pacici.length < 3) lose.push(`${kind} ${region} ${seed}: samo ${ev.pacici.length} pačića`);
        if (kind === 'pismo' && ev.put.length < 3) lose.push(`${kind} ${region} ${seed}: samo ${ev.put.length} skoka`);
        assert.ok(D.trackerItem().step.length > 10);
        const t = odigraj(D, game, ev);
        if (!D.isDone(ev)) lose.push(`${kind} ${region} ${seed}: nije dovršeno za ${t.toFixed(0)} s`);
        else if (t > 75) lose.push(`${kind} ${region} ${seed}: predugo, ${t.toFixed(0)} s`);
        assert.equal(nagrade.length, D.isDone(ev) ? 1 : 0);
        D.clearEvent();
      }
    }
  }
  assert.deepEqual(lose, []);
});

test('tamburaš: lavež izvan takta ne vrijedi, a u istom taktu vrijedi jednom', () => {
  const { game } = lazna('brod');
  const D = new Divljina(game);
  D.startEvent({ key: 'x', region: 'brod', kind: 'tamburas', seed: 4, start: 0, end: Date.now() + 1e5 });
  const ev = D.ev;
  game.pos = { ...ev.spot, y: 0 };
  ev.t = NOVI.tamburas.PERIOD * 1.5;
  D.onBark();
  assert.equal(ev.n, 0);
  ev.t = NOVI.tamburas.PERIOD * 2 - 0.1;
  D.onBark();
  ev.t += 0.2;
  D.onBark();
  assert.equal(ev.n, 1);
});

test('dnevni zadaci: isti za sve, a nijedan se ne vrati idućih dana', () => {
  const ids = C.DAILY_TASKS.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  const dan = (i) => new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10);
  const broj = {};
  for (let i = 0; i < 210; i++) {
    const a = zadaciZaDan(dan(i), ids);
    assert.equal(new Set(a).size, 3);
    assert.deepEqual(a, zadaciZaDan(dan(i), ids));
    const b = zadaciZaDan(dan(i + 1), ids);
    assert.ok(!a.some((x) => b.includes(x)), `${dan(i)}: ${a} pa ${b}`);
    for (const x of a) broj[x] = (broj[x] || 0) + 1;
  }
  for (const id of ids) assert.equal(broj[id] >= 28 && broj[id] <= 32, true, `${id}: ${broj[id]}`);
});

test('uz lika na obali [E] prvo nudi razgovor, a punjenje kante tek kad se pas odmakne', async () => {
  const { Gradnja } = await import('../public/js/gradnja.js');
  const red = (lik) => {
    const ja = {
      uDivljini: true, st: { kanta: false, dijelovi: [] }, w: { isWater: () => true, javna: {} }, mojPlot: null,
      nap: { interactions: () => [] }, copor: { interactions: () => [] }, parcele: new Map(),
      najbliziIzvor: () => null, g: { pos: { x: 0, z: 0 }, ry: 0, nearestNpc: () => lik },
    };
    return Gradnja.prototype.interactions.call(ja).find((x) => /kantu/.test(x.prompt)).d;
  };
  assert.ok(red({}) > 3.8, 'lik je u dometu do 3,8 m');
  assert.ok(red(null) < 1);
});

test('sitnice s tla ne zatrpaju torbu: ostane mjesta za drvo, a višak se može istresti', async () => {
  const L = await import('../public/js/gradnja-logika.js');
  const st = { res: { grancica: 111, kamencic: 54, travka: 46, perce: 13, zir: 10, skoljka: 16 }, vj: {} };
  assert.equal(L.ukupno(st.res), L.kapacitetTorbe(st), 'tako je bila puna Roxyna torba prije prve breze');
  assert.ok(L.ostaviSitnicu(st, 'grancica') && !L.ostaviSitnicu(st, 'perce'));
  const van = L.istresiSitnice(st, ['grancica', 'kamencic', 'travka', 'perce', 'zir', 'skoljka']);
  assert.deepEqual(van, { grancica: L.MJESTA_ZA_GRADU });
  assert.equal(L.dodaj(st, 'breza', 4), 4);
  assert.ok(!L.ostaviSitnicu({ res: { grancica: 30 }, vj: {} }, 'grancica'), 'dok ima mjesta, skuplja sve');
  const drvo = { res: { breza: 250 }, vj: {} };
  assert.deepEqual(L.istresiSitnice(drvo, ['grancica']), {}, 'građa se nikad ne baca');
});
