// Ono na čemu je igrač zapinjao kad je bot (tests/igranje) prvi put prošao sve tamnice do kraja.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const { DOGS, REGION_INFO, ALL_QUESTS } = await js('content.js').then((m) => ({ ...m, DOGS: m.DOGS || m.BREEDS }));
const { TAMNICE_SPECS } = await js('razine.js');
const P = await js('tamnice-divljine-podaci.js');
const D = await js('dungeon.js');

test('strelica do ulaza u tamnicu staje tamo gdje se [E] već vidi', () => {
  for (const t of P.DVT) {
    const { x, z, r, out } = t.entrance;
    assert.ok(Math.hypot(out.x - x, out.z - z) < r - 0.5, `${t.id}: strelica je izvan dosega ulaza`);
  }
  for (const s of TAMNICE_SPECS) {
    const korak = ALL_QUESTS.find((q) => q.id === s.quest).steps[0];
    assert.ok(Math.hypot(korak.x - s.entrance.x, korak.z - s.entrance.z) < (s.entrance.r || 3.6), `${s.id}: korak „${korak.title}” je izvan dosega ulaza`);
  }
});

test('katakombe: na izbočinu se popne i pas s najslabijim skokom, sam', () => {
  const najslabiji = Math.min(...Object.values(DOGS).map((d) => d.stats?.jump ?? 1));
  const visina = (6.6 * najslabiji) ** 2 / (2 * 19); // kao skok u game.js
  const kat = worlds.katakombe;
  const izbocina = kat.groundHeight(5, -28);
  assert.equal(izbocina, D.KAT_F);
  const sanduk = D.TEZAK_SANDUK;
  assert.ok(sanduk.h < visina, `sanduk ${sanduk.h} m, skok ${visina.toFixed(2)} m`);
  assert.ok(izbocina - sanduk.h < visina, `sa sanduka treba ${(izbocina - sanduk.h).toFixed(2)} m, skok ${visina.toFixed(2)} m`);
  assert.ok(izbocina > visina + 0.3, 'bez sanduka mora ostati previsoko');
});

test('karta podzemlja vodi do najbliže tamnice koja još nije otvorena', () => {
  const pr = { tamnice: { dt_krijesnice: { firstDone: true } }, flags: {} };
  const { entrance: e } = P.DVT_PO_ID.dt_krijesnice;
  assert.equal(P.sljedecaTamnica(pr, e).id, 'dt_medvjed');
  for (const id of P.DVT_IDS.filter((x) => x !== 'dt_srce')) pr.tamnice[id] = { firstDone: true };
  assert.equal(P.sljedecaTamnica(pr, e), null, 'zaključano Srce se ne nudi');
  pr.flags.dt_kljuc = true;
  assert.equal(P.sljedecaTamnica(pr, e).id, 'dt_srce');
});

test('iz srca labirinta strelica vodi prečacem, a ne natrag kroz kukuruz', () => {
  const via = worlds.labirint.routeVia({ x: 0, z: -46 }, { x: -5.5, z: 44.5 });
  assert.ok(via && via.z < -40, 'nema prečaca');
  assert.equal(worlds.labirint.routeVia({ x: 0, z: 20 }, { x: 0, z: -5 }), null, 'put kroz kukuruz igrač traži sam');
});

test('„Dobrodošao u …” ima ime tamnice u pravom padežu', () => {
  assert.equal(REGION_INFO.dt_krijesnice.kamo, 'Krijesničku špilju');
  for (const s of TAMNICE_SPECS) {
    const { kamo } = REGION_INFO[s.id];
    assert.ok(kamo && !/(ska|čka|na|va|ra|ica) /.test(`${kamo.split(' ')[0]} `), `${s.id}: ${kamo}`);
  }
});
