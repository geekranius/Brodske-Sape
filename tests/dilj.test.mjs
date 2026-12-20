// Dilj gora i događaji u svijetu: svaki quest kaže što i kamo, do svakog cilja se može doći
// pješice od podnožja, a događaji uvijek nađu slobodno mjesto u svakoj regiji.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const { DILJ_QUESTS, DILJ_NPCS, DILJ_ZONES, DILJ_SPAWN, DILJ_KAMENJE } = await js('dilj-sadrzaj.js');
const { ALL_NPCS, QUEST_BY_ID, ITEMS, ACHIEVEMENTS } = await js('content.js');
const { NavGrid } = await js('pathfind.js');
const { eventFor, EVENTS, EVENT_REGIONS, Divljina } = await js('divljina.js');
const { STAZE, diljTlo } = await js('dilj-teren.js');

globalThis.document.body.classList ??= { contains: () => false, add() {}, remove() {}, toggle() {} };
const NPC = Object.fromEntries(ALL_NPCS.map((n) => [n.id, n]));
const dilj = worlds.dilj;

test('svaki korak Dilj questa ima uputu „Kako” i postojeće likove', () => {
  const lose = [];
  for (const q of DILJ_QUESTS) {
    if (!NPC[q.giver]) lose.push(`${q.id}: nema davatelja ${q.giver}`);
    if (q.require?.quest && !QUEST_BY_ID[q.require.quest]) lose.push(`${q.id}: traži nepostojeći quest ${q.require.quest}`);
    q.steps.forEach((s, i) => {
      if (!s.how || s.how.length < 20) lose.push(`${q.id}#${i}: nema jasne upute (how)`);
      if (/[{}]/.test(s.title)) lose.push(`${q.id}#${i}: naslov ne smije imati {muški|ženski}`);
      if (s.type === 'talk' && !NPC[s.npc || q.giver]) lose.push(`${q.id}#${i}: nema lika ${s.npc}`);
    });
    if (q.reward?.item && !ITEMS[q.reward.item]) lose.push(`${q.id}: nagrada ${q.reward.item} ne postoji`);
  }
  assert.deepEqual(lose, []);
});

test('tekstovi Dilja nemaju ćirilicu ni kvačice koje nedostaju', () => {
  const sve = JSON.stringify([DILJ_QUESTS, DILJ_NPCS, DILJ_ZONES, DILJ_KAMENJE]);
  assert.ok(!/[\u0400-\u04FF]/.test(sve), 'ćirilica u tekstu');
  for (const id of ['gorstak', 'dilj_sve', 'torbar', 'svjedok', 'lovac_dogadaja']) assert.ok(ACHIEVEMENTS.some((a) => a.id === id), id);
});

test('do svakog cilja na Dilju dolazi se pješice od podnožja', () => {
  const nav = new NavGrid(dilj);
  const ciljevi = [];
  for (const n of DILJ_NPCS) if (n.region === 'dilj') ciljevi.push({ id: n.id, x: n.x, z: n.z });
  for (const q of DILJ_QUESTS) {
    q.steps.forEach((s, i) => {
      if ((s.region || q.region) !== 'dilj') return;
      for (const k of ['spots', 'points']) (s[k] || []).forEach((p, j) => ciljevi.push({ id: `${q.id}#${i}.${j}`, ...p }));
      if (s.x != null) ciljevi.push({ id: `${q.id}#${i}`, x: s.x, z: s.z });
    });
  }
  for (const k of DILJ_KAMENJE) ciljevi.push(k);
  const lose = [];
  for (const c of ciljevi) {
    const p = nav.findPath(DILJ_SPAWN.x, DILJ_SPAWN.z, c.x, c.z);
    if (!p) { lose.push(`${c.id} (${c.x}, ${c.z})`); continue; }
    const [lx, lz] = p[p.length - 1];
    if (Math.hypot(lx - c.x, lz - c.z) > 3) lose.push(`${c.id}: put staje ${Math.hypot(lx - c.x, lz - c.z).toFixed(1)} m prije`);
  }
  assert.deepEqual(lose, []);
});

test('puteljci nisu zidovi: nagib staze je pas-prohodan', () => {
  for (const s of STAZE) {
    for (let i = 0; i < s.pts.length - 1; i++) {
      const [ax, az] = s.pts[i];
      const [bx, bz] = s.pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az);
      for (let t = 0; t + 1 < L; t += 1) {
        const x = ax + ((bx - ax) * t) / L;
        const z = az + ((bz - az) * t) / L;
        const d = Math.abs(diljTlo(x + (bx - ax) / L, z + (bz - az) / L) - diljTlo(x, z));
        assert.ok(d < 1.6, `${s.id} kod (${x.toFixed(0)}, ${z.toFixed(0)}): ${d.toFixed(2)} m na metar`);
      }
    }
  }
});

test('događaji su isti za sve igrače i uvijek nađu slobodno mjesto', () => {
  assert.deepEqual(eventFor('poloj', 123456), eventFor('poloj', 123456));
  // lažna igra: samo ono što konstruktor i startEvent trebaju
  const game = { worlds, progress: { flags: {}, quests: {}, events: { n: 0, done: [] } }, region: 'brod', ui: { toast() {}, addChat() {} }, audio: {}, updateTracker() {} };
  const d = new Divljina(game);
  const vrste = new Set();
  let n = 0;
  for (const region of EVENT_REGIONS) {
    for (let slot = 5000000; slot < 5000060; slot++) {
      const e = eventFor(region, slot);
      if (!e) continue;
      assert.ok(EVENTS[e.kind].regions.includes(region));
      assert.ok(e.end - e.start >= 150000);
      game.region = region;
      d.startEvent(e);
      assert.ok(d.ev?.spot, `${region} ${e.kind}: nema mjesta`);
      const { x, z } = d.ev.spot;
      const w = worlds[region];
      assert.ok(!w.isWater(x, z), `${region}: događaj u vodi`);
      assert.ok(!w.isBlocked(x, z, 1, w.groundHeight(x, z)), `${region}: događaj u prepreci`);
      vrste.add(e.kind);
      d.clearEvent();
      n++;
    }
  }
  assert.ok(n > 150, `premalo događaja: ${n}`);
  assert.equal(vrste.size, Object.keys(EVENTS).length);
});
