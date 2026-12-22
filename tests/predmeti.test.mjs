// Svako mjesto u questu ima svoj predmet, i svaki završni razgovor svoju zahvalu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./pomoc/three-hook.mjs', import.meta.url);
const { ALL_QUESTS, NPC_BY_ID } = await import('../public/js/content.js');
const { nadiOblik, stvoriPredmet, STARI_OBLICI, STOJI_U_SVIJETU } = await import('../public/js/predmeti.js');
const { ponuda } = await import('../public/js/trznice-logika.js');
const { NavGrid } = await import('../public/js/pathfind.js');

const mjesta = ALL_QUESTS.flatMap((q) => q.steps.flatMap((s) => {
  if (s.type === 'dostava') return [[q.id, s.label]];
  return ['spots', 'hiddenSpots', 'dig'].includes(s.type) ? s.spots.map((p) => [q.id, p.label]) : [];
}));

test('svaka oznaka mjesta ima svoj predmet', () => {
  const bez = mjesta.filter(([, l]) => !STARI_OBLICI.includes(l) && !STOJI_U_SVIJETU.test(l) && !nadiOblik(l));
  assert.deepEqual(bez, [], 'dodaj oblik u OBLICI (predmeti.js)');
});

test('predmeti su razumne veličine i stoje na tlu', () => {
  for (const l of new Set(mjesta.map((m) => m[1]))) {
    const p = stvoriPredmet(l);
    if (!p) continue;
    let n = 0;
    p.grupa.traverse((o) => { if (o.isMesh) n++; });
    assert.ok(n > 0, `${l}: prazno`);
    assert.ok(n <= 45, `${l}: previše dijelova (${n})`);
  }
});

test('što ostaje na mjestu ima svoj oblik', () => {
  for (const q of ALL_QUESTS) for (const s of q.steps) if (s.ostaje) assert.ok(nadiOblik(s.ostaje), `${q.id}: ${s.ostaje}`);
});

test('lik na kraju questa zahvaljuje za baš taj posao', () => {
  const vidjeno = new Map();
  for (const q of ALL_QUESTS) {
    const s = q.steps.at(-1);
    if (s.type !== 'talk') continue;
    const id = s.npc || q.giver;
    const l = (Array.isArray(s.lines) ? s.lines : s.lines?.[id]) || q.thanks || NPC_BY_ID[id].thanks;
    assert.ok(l?.length, `${q.id}: ${id} nema svoju zahvalu`);
    const k = l.join('|');
    assert.ok(!vidjeno.has(k), `${q.id} i ${vidjeno.get(k)} imaju istu zahvalu`);
    vidjeno.set(k, q.id);
  }
});

test('zimska tržnica uvijek ima vlakna za Nevenkin šal', () => {
  for (let d = 0; d < 60; d++) {
    const mat = ponuda('papuk', `2026-12-${d}`).filter((p) => p.kind === 'mat').map((p) => p.id);
    assert.ok(mat.includes('vlakna'), `dan ${d}`);
    assert.equal(new Set(mat).size, mat.length, `dan ${d}: ista stvar dvaput`);
  }
});

test('mjesta za penjanje otvaraju mrežu puteva', () => {
  const zid = { minX: 4, maxX: 8, minZ: 4, maxZ: 8, x: 6, z: 6, hw: 2, hd: 2, h: 3, rot: 0 };
  const svijet = { bounds: { minX: 0, maxX: 12, minZ: 0, maxZ: 12 }, colliders: [zid], navOtvori: [{ minX: 5, maxX: 6.5, minZ: 5, maxZ: 11 }] };
  const n = new NavGrid(svijet);
  assert.equal(n.cost[n.idx(...n.cellOf(5.5, 5.5))], 2);
  assert.equal(n.cost[n.idx(...n.cellOf(7.5, 7.5))], 255);
});
