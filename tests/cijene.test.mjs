// Procjena cijena u prodavaonicama čopora.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../public/js/content.js';
import { MATERIALS, RUNES, gemKey, GEMS, sellPrice, CRAFT_TREE } from '../public/js/zanat.js';
import { noviPredmet, RIJ_REDOM, slozi, rastaviId } from '../public/js/oprema-podaci.js';
import { procijeni, cijenaStavke, racunOpreme, podijeli, PONUDE } from '../public/js/cijene.js';

const sjeme = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const srednja = (rarity, razina) => {
  const rng = sjeme(7);
  let n = 0;
  for (let i = 0; i < 80; i++) n += procijeni('item', noviPredmet({ razina, rarity, rng }));
  return n / 80;
};

test('bolja rijetkost i viša razina uvijek vrijede više', () => {
  for (const lvl of [30, 45, 50]) {
    const c = RIJ_REDOM.filter((r) => r !== 'ancient' || lvl >= 45).map((r) => srednja(r, lvl));
    for (let i = 1; i < c.length; i++) assert.ok(c[i] > c[i - 1], `${RIJ_REDOM[i]} na ${lvl}: ${c}`);
  }
  assert.ok(srednja('epic', 50) > srednja('epic', 20));
});

test('kvaliteta dodataka, ojačanje, dragulji, rune i začaranost dižu cijenu', () => {
  const id = noviPredmet({ razina: 40, rarity: 'epic', slot: 'hat', rng: sjeme(3) });
  const r = rastaviId(id);
  const s = (q) => slozi({ ...r, osnova: r.osnova.id, dodaci: r.dodaci.map((d) => ({ s: d.s, q })) });
  assert.ok(procijeni('item', s(35)) > procijeni('item', s(0)));
  const cist = procijeni('item', id);
  for (const m of [{ u: 1 }, { x: 1 }, { a: 'sove' }, { s: ['g:dijamant_1'] }, { s: ['r:A'] }]) assert.ok(procijeni('item', id, m) > cist, JSON.stringify(m));
  assert.ok(procijeni('item', id, { s: ['g:dijamant_4'] }) > procijeni('item', id, { s: ['g:dijamant_1'] }));
  assert.ok(procijeni('item', id, { u: 5 }) > procijeni('item', id, { u: 2 }));
  assert.ok(racunOpreme(id, { u: 2, s: ['g:rubin_2'] }).some((x) => x.ime === 'Dragulji'));
});

test('ni najjeftinija ponuda nije ispod onoga što plaća trgovina, ni uz sve vještine zanata', () => {
  const sellMore = Object.values(CRAFT_TREE.nodes || CRAFT_TREE).reduce((n, x) => n + (x.fx?.sellMore || 0), 0);
  assert.ok(sellMore > 0);
  const provjeri = (k, id) => {
    const c = cijenaStavke({ k, id, n: 1 }, 'jeftino');
    if (c) assert.ok(c >= sellPrice(k, id, { sellMore }), `${k} ${id}: ${c} < ${sellPrice(k, id, { sellMore })}`);
  };
  for (const id of Object.keys(ITEMS)) provjeri('item', id);
  for (const id of Object.keys(MATERIALS)) provjeri('mat', id);
  for (const id of Object.keys(RUNES)) provjeri('rune', id);
  for (const g of Object.keys(GEMS)) for (const t of [1, 2, 3, 4]) provjeri('gem', gemKey(g, t));
  const rng = sjeme(11);
  for (const rarity of RIJ_REDOM) for (let i = 0; i < 60; i++) provjeri('item', noviPredmet({ razina: 1 + Math.floor(rng() * 50), rarity, rng }));
});

test('izmišljeno i vezano se ne može prodati, a cijena je samo jedna od tri', () => {
  for (const [k, id] of [['item', 'nema'], ['item', 'constructor'], ['kosti', 'kosti'], ['item', 'hat_sum:l99:abcdef']]) assert.equal(procijeni(k, id), 0, id);
  const vezan = Object.values(ITEMS).find((i) => i.vezano);
  if (vezan) assert.equal(procijeni('item', vezan.id), 0);
  assert.equal(cijenaStavke({ k: 'item', id: 'hat_cap', n: 1 }, 'milijun'), 0);
  assert.equal(cijenaStavke({ k: 'item', id: 'hat_cap', n: 1 }, 'constructor'), 0);
  const c = Object.keys(PONUDE).map((p) => cijenaStavke({ k: 'item', id: 'hat_cap', n: 1 }, p));
  assert.ok(c[0] < c[1] && c[1] < c[2]);
});

test('podjela prodaje ne stvara ni ne gubi kosti', () => {
  for (const c of [1, 19, 20, 333, 5000]) {
    const p = podijeli(c);
    assert.equal(p.prodavac + p.blagajna, c);
  }
});
