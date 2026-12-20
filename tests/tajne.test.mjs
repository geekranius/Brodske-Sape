// Glasine i skrivene tajne: svaka tajna ima jasnu glasinu, stoji na slobodnom mjestu
// do kojeg se dolazi pješice, a likovi pričaju glasine u običnom razgovoru.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
globalThis.document.body.classList ??= { contains: () => false, add() {}, remove() {}, toggle() {} };
const { TAJNE, TAJNE_ACHIEVEMENTS, tajnaKrug, TAJNA_NJUH, TAJNA_KRUG } = await js('tajne-sadrzaj.js');
const { Tajne } = await js('tajne.js');
const C = await js('content.js');
const { NavGrid } = await js('pathfind.js');
const SP = { brod: C.SPAWN, poloj: C.POLOJ_SPAWN, ramarin: C.RAMARIN_SPAWN, vinogorje: C.VINOGORJE_SPAWN, dilj: C.DILJ_SPAWN };

test('svaka tajna ima glasinu, nalaz, zanimljivost i nagradu', () => {
  const ids = new Set();
  for (const t of TAJNE) {
    assert.ok(!ids.has(t.id), `dvostruki id ${t.id}`);
    ids.add(t.id);
    assert.ok(SP[t.region], `${t.id}: nepoznata regija`);
    assert.ok(t.glasina.length > 40 && t.nalaz && t.fact && t.bones > 0 && t.xp > 0, t.id);
    assert.ok(!/[\u0400-\u04FF]/.test(JSON.stringify(t)), `${t.id}: ćirilica`);
  }
  for (const a of TAJNE_ACHIEVEMENTS) assert.ok(C.ACHIEVEMENTS.some((x) => x.id === a.id), a.id);
});

test('tajne su na suhom i slobodnom, a krug na karti ih pokriva', () => {
  for (const t of TAJNE) {
    const w = worlds[t.region];
    assert.ok(!w.isWater(t.x, t.z), `${t.id}: u vodi`);
    assert.ok(!w.isBlocked(t.x, t.z, 0.8, w.groundHeight(t.x, t.z)), `${t.id}: u prepreci`);
    const k = tajnaKrug(t);
    assert.ok(Math.hypot(k.x - t.x, k.z - t.z) < Math.min(TAJNA_KRUG, TAJNA_NJUH) - 2, `${t.id}: krug predaleko`);
  }
});

test('do svake tajne dolazi se pješice od početka regije', () => {
  const navs = {};
  const lose = [];
  for (const t of TAJNE) {
    navs[t.region] ??= new NavGrid(worlds[t.region]);
    const p = navs[t.region].findPath(SP[t.region].x, SP[t.region].z, t.x, t.z);
    const end = p && p[p.length - 1];
    if (!end || Math.hypot(end[0] - t.x, end[1] - t.z) > 2) lose.push(t.id);
  }
  assert.deepEqual(lose, []);
});

test('lik u običnom razgovoru nudi glasinu, a njuh i kopanje nađu tajnu', () => {
  const t = TAJNE[0];
  let dlg = null;
  const toasts = [];
  const game = {
    worlds, region: t.region, pos: { x: t.x + 5, y: 0, z: t.z }, time: 0,
    progress: { flags: {}, quests: {}, achievements: [] },
    regionUnlocked: (r) => r === 'brod',
    ui: { openDialogue: (d) => { dlg = d; }, closeDialogue() {}, toast: (x) => toasts.push(x) },
    audio: {}, unlock(id) { this.progress.achievements.push(id); }, updateTracker() {}, saveSoon() {},
    rewardSimple: (r) => toasts.push(r),
  };
  const tj = new Tajne(game);
  const npc = C.ALL_NPCS.find((n) => (n.region || 'brod') === 'brod' && n.kind !== 'owl');
  assert.ok(tj.idleTalk(npc, ['Dobar dan.']));
  assert.match(dlg.options[0].label, /glasine/);
  dlg.options[0].action();
  assert.equal(dlg.questTag, 'GLASINA');
  dlg.options[0].action();
  const heard = game.progress.tajne.heard[0];
  assert.ok(heard && game.progress.achievements.includes('glasine'));
  const h = TAJNE.find((x) => x.id === heard);
  game.pos = { x: h.x + 6, y: 0, z: h.z };
  assert.ok(tj.trackerItem());
  assert.ok(tj.onSniff(), 'njuh mora otkriti tajnu');
  game.pos = { x: h.x + 1, y: 0, z: h.z };
  const it = tj.interactions();
  assert.equal(it.length, 1);
  it[0].run();
  assert.ok(game.progress.tajne.found.includes(h.id));
  tj.dispose();
});
