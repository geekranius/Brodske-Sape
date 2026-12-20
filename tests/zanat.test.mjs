// Zanat (v1.11): stablo vještina, stablo zanata, dragulji, rune, runske riječi, rastavljanje.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TREE, BRANCHES, DOG_HOME, startNode, canAllocate, canRemove, treeSummary } from '../public/js/stablo.js';
import {
  CRAFT_TREE, craftCanAllocate, craftFx, craftPoints, itemExtraFx, runewordOf, socketCount, salvageYield, sellPrice,
  RECIPES, MATERIALS, GEMS, RUNES, RUNEWORDS, zanatLevel, digExtras, validGift, parseGem, gemName, displayName, AFFIXES,
} from '../public/js/zanat.js';
import { ITEMS, TREATS, DOGS } from '../public/js/content.js';
import { fxLines, sumFx, fxAttrs } from '../public/js/fx.js';

test('stablo vještina je veliko i svaki čvor je dostupan iz Srca Broda', () => {
  const ids = Object.keys(TREE.nodes);
  assert.ok(ids.length >= 85, `samo ${ids.length} čvorova`);
  const seen = new Set(['srce']);
  const q = ['srce'];
  while (q.length) for (const nb of TREE.adj[q.shift()]) if (!seen.has(nb)) (seen.add(nb), q.push(nb));
  assert.equal(seen.size, ids.length);
  for (const [a, b] of TREE.links) assert.ok(TREE.nodes[a] && TREE.nodes[b]);
  // svaka grana ima 2 ključne vještine i 4 istaknuta čvora
  for (const b of BRANCHES) {
    const own = Object.values(TREE.nodes).filter((n) => n.branch === b.id);
    assert.equal(own.filter((n) => n.kind === 'keystone').length, 2, b.id);
    assert.equal(own.filter((n) => n.kind === 'notable').length, 4, b.id);
  }
});

test('čvorovi se ne preklapaju na prikazu', () => {
  const list = Object.values(TREE.nodes);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const d = Math.hypot(list[i].x - list[j].x, list[i].y - list[j].y);
    assert.ok(d >= 44, `${list[i].id} i ${list[j].id} su preblizu (${d.toFixed(0)})`);
  }
});

test('svaki pas ima svoj dom, dušu i drugačiji početak', () => {
  const starts = new Set();
  for (const d of DOGS) {
    assert.ok(DOG_HOME[d.id], `pas ${d.id} nema dom u stablu`);
    starts.add(startNode(d.id));
    assert.ok(TREE.nodes[`dusa_${d.id}`], `pas ${d.id} nema dušu`);
  }
  assert.equal(starts.size, DOGS.length);
  // tuđa duša se ne može uzeti ni kad je susjedna
  assert.equal(canAllocate([], 'dusa_mo', 'roxy'), false);
  assert.equal(canAllocate([], 'dusa_roxy', 'roxy'), true);
});

test('ulaganje ide samo po susjedima, a vraćanje ne smije prekinuti stablo', () => {
  assert.equal(canAllocate([], 'spretnost_p1', 'roxy'), true);
  assert.equal(canAllocate([], 'spretnost_p2', 'roxy'), false);
  assert.equal(canAllocate(['spretnost_p1'], 'spretnost_p2', 'roxy'), true);
  assert.equal(canAllocate([], 'srce', 'roxy'), true);
  assert.equal(canRemove(['spretnost_p1', 'spretnost_p2'], 'spretnost_p1', 'roxy'), false);
  assert.equal(canRemove(['spretnost_p1', 'spretnost_p2'], 'spretnost_p2', 'roxy'), true);
  const sum = treeSummary(['spretnost_p1', 'spretnost_L1'], 'roxy');
  assert.ok(sum.speed > 0.14);
});

test('stablo zanata: bodovi iz razine zanata, put od radnog stola', () => {
  assert.equal(Object.keys(CRAFT_TREE.nodes).length, 26);
  assert.equal(craftPoints(0, []), 1);
  assert.equal(craftCanAllocate([], 'kovac_1'), true);
  assert.equal(craftCanAllocate([], 'kovac_2'), false);
  assert.ok(craftFx(['draguljar_1']).gemPower > 0);
  assert.equal(zanatLevel(100).level, 3);
});

test('dragulji: odjeća daje osobinu, nakit postotak; runska riječ radi samo u pravom redu', () => {
  const vest = itemExtraFx('vest_rain', { s: ['g:rubin_3'] });
  assert.deepEqual(fxAttrs(sumFx(vest)), { snaga: 2 });
  const collar = sumFx(itemExtraFx('collar_silver', { s: ['g:ametist_4'] }));
  assert.ok(Math.abs(collar.xp - 0.12) < 1e-9);
  // epska ogrlica trojca ima 2 utora → „AS”
  assert.equal(socketCount('collar_trojac', {}), 2);
  assert.equal(runewordOf('collar_trojac', { s: ['r:A', 'r:S'] })?.name, 'As');
  assert.equal(runewordOf('collar_trojac', { s: ['r:S', 'r:A'] }), null);
  // legendarna ogrlica majstora: 3 utora → „MOJ” daje sve osobine
  const moj = sumFx(itemExtraFx('collar_majstor', { s: ['r:M', 'r:O', 'r:J'] }));
  assert.equal(fxAttrs(moj).sarm, 1);
  // Kraljevski draguljar: dragulj daje oboje
  const both = sumFx(itemExtraFx('vest_rain', { s: ['g:topaz_2'] }, { gemsBoth: 1 }));
  assert.ok(both.sniff > 0 && fxAttrs(both).njuh === 1);
  // ojačanje +5 jača postotke i daje osobine
  const up = sumFx(itemExtraFx('hat_helmet', { u: 5 }));
  assert.ok(up.jump > 0.08 && fxAttrs(up).snaga === 2);
  assert.ok(displayName('hat_cap', { a: 'vjetra', u: 2 }).includes('vjetra +2'));
});

test('rastavljanje i prodaja daju nešto, svi recepti postoje', () => {
  let i = 0;
  const rng = () => ((i = (i * 9301 + 49297) % 233280) / 233280);
  for (const id of Object.keys(ITEMS)) {
    const y = salvageYield('item', id, {}, rng);
    const n = Object.values(y.mats).reduce((a, b) => a + b, 0) + Object.keys(y.gems).length + Object.keys(y.runes).length;
    assert.ok(n > 0, `rastavljanje ${id} ne daje ništa`);
    assert.ok(sellPrice('item', id) > 0);
    for (const k of Object.keys(y.mats)) assert.ok(MATERIALS[k], k);
    for (const k of Object.keys(y.gems)) assert.ok(parseGem(k), k);
  }
  for (const r of RECIPES) {
    for (const m of Object.keys(r.need.mats || {})) assert.ok(MATERIALS[m], `${r.id}: ${m}`);
    if (r.gives.treat) assert.ok(TREATS[r.gives.treat], r.id);
    if (r.gives.item) assert.ok(ITEMS[r.gives.item], r.id);
    if (r.node) assert.ok(CRAFT_TREE.nodes[r.node], r.id);
  }
  const out = digExtras('brod', { digMat: 1 }, 1, () => 0.99);
  assert.ok(Object.keys(out.mats).length >= 1);
  assert.equal(gemName('rubin_1'), 'Krhotina rubina');
});

test('pokloni: prihvaćaju se samo stvari koje postoje', () => {
  assert.equal(validGift('item', 'hat_cap'), true);
  assert.equal(validGift('item', 'nepostoji'), false);
  assert.equal(validGift('mat', 'kristal'), true);
  assert.equal(validGift('gem', 'safir_4'), true);
  assert.equal(validGift('gem', 'safir_9'), false);
  assert.equal(validGift('rune', 'M'), true);
  assert.equal(validGift('piece', 'stari_brod:kovanica'), true);
  assert.equal(validGift('treat', '<script>'), false);
});

test('svi učinci imaju čitljiv opis', () => {
  const all = [
    ...Object.values(TREE.nodes).map((n) => n.fx),
    ...Object.values(CRAFT_TREE.nodes).map((n) => n.fx),
    ...Object.values(RUNES).map((r) => r.fx),
    ...RUNEWORDS.map((w) => w.fx),
    ...Object.values(AFFIXES).map((a) => a.fx),
  ];
  for (const fx of all) {
    const lines = fxLines(fx);
    assert.ok(lines.length >= 1, JSON.stringify(fx));
    for (const l of lines) assert.ok(!/undefined|NaN/.test(l), l);
  }
  assert.equal(Object.keys(GEMS).length, 6);
});
