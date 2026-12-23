// Ciljevi poslije questova (public/js/ciljevi.js): iskusan pas uvijek zna što dalje.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { js } = await sviSvjetovi();
const { ciljevi, sljedeceVeliko } = await js('ciljevi.js');
const { TAMNICE_SPECS } = await js('razine.js');
const { LEVELS, REGION_INFO, DAILY_TASKS } = await js('content.js');
const { ZABAVA_IDS } = await js('zabava-sadrzaj.js');
const { DOGADANJA } = await js('dogadanja-podaci.js');
const { udioZaDanas, danasnjiDan } = await js('nagrade.js');

const sad = new Date(2026, 11, 23, 12);
const o = { razina: 30, tamnice: TAMNICE_SPECS, sad };
const sveProslo = () => ({
  tamnice: Object.fromEntries(TAMNICE_SPECS.map((s) => [s.id, { firstDone: true, lastDay: '2026-12-22' }])),
  zabava: Object.fromEntries(ZABAVA_IDS.map((id) => [id, { m: 3 }])),
  dogadanja: { vrste: Object.fromEntries(Object.keys(DOGADANJA).map((v) => [v, 1])) },
});

test('pas bez ijednog questa dobije tamnicu, događanje i mini igru, svaku s mjestom i nagradom', () => {
  const l = ciljevi({}, o);
  assert.deepEqual(l.map((c) => c.id.split(':')[0]).sort(), ['dogadanje', 'igra', 'tamnica']);
  for (const c of l) {
    assert.ok(c.title && c.opis && c.korak && c.icon, c.id);
    assert.ok(Number.isFinite(c.x) && Number.isFinite(c.z) && REGION_INFO[c.kraj], c.id);
    assert.ok(c.xp > 0 && c.novo);
  }
});

test('i kad je sve već jednom prošao, danas ima što raditi', () => {
  const l = ciljevi(sveProslo(), o);
  assert.equal(l.length, 3);
  assert.ok(l.every((c) => !c.novo));
});

test('ono što je danas gotovo nestane s popisa, a sutra se vrati', () => {
  const p = sveProslo();
  for (const s of TAMNICE_SPECS) p.tamnice[s.id].lastDay = '2026-12-23';
  for (const v of Object.keys(DOGADANJA)) udioZaDanas(p, `dog_${v}`, danasnjiDan(sad));
  for (const id of ZABAVA_IDS) udioZaDanas(p, `zb_${id}`, danasnjiDan(sad));
  assert.deepEqual(ciljevi(p, o), []);
  assert.equal(ciljevi(p, { ...o, sad: new Date(2026, 11, 24, 12) }).length, 3);
});

test('ne šalje u kraj koji pas još nije otkrio, i prati samo zadani cilj', () => {
  for (const c of ciljevi({}, { ...o, otkriven: (r) => r === 'divljina' })) assert.equal(c.kraj, 'divljina');
  const daleka = TAMNICE_SPECS.at(-1).id;
  assert.ok(ciljevi({}, { ...o, samo: `tamnica:${daleka}` }).some((c) => c.id === `tamnica:${daleka}`));
});

test('sljedeća velika nagrada postoji na svakoj razini, a poslije 50. su to zvijezde', () => {
  LEVELS.forEach((l, i) => {
    const v = sljedeceVeliko(l.xp, 'roxy');
    assert.ok(v && v.jos > 0 && v.sto.length, `razina ${i + 1}`);
    if (i + 1 < LEVELS.length) assert.ok(v.razina > i + 1);
    else assert.equal(v.razina, null);
  });
});

test('dnevni zadatak „Dovrši…” izvediv je i bez ijednog preostalog questa', () => {
  assert.match(DAILY_TASKS.find((t) => t.type === 'quest').title, /tamnic|događanj/);
});
