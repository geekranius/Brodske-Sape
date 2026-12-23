// Izazovi s medaljama: „Brodski trojac” mora biti jednako dostižan svakom psu, a brzima ne smije postati lakši.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { js } = await sviSvjetovi();
const C = await js('content.js');
const X = await js('challenges.js');
const { CHALLENGES, DOGS, ATTR_BY_ID, ATTR_RULES } = C;
const trk = CHALLENGES.trk;
const po = ATTR_BY_ID.spretnost.per;
// izmjereno botom u igri: vrijeme sprinta × brzina psa = 9,33 s (Mo, Koda i Balto, 0–16 bodova)
const SPRINT = 9.33;
const bodova = (d, treba) => {
  for (let n = 0; n <= ATTR_RULES.max - d.attrs.spretnost; n++) if (treba(n)) return n;
  return Infinity;
};

test('srebro u sprintu svaki pas stigne s istim brojem bodova Spretnosti, bez ikakve opreme', () => {
  const n = DOGS.map((d) => bodova(d, (k) => X.medalFor(trk, SPRINT / (d.stats.speed * (1 + po.speed * k)), d.id) >= 1));
  assert.ok(Math.max(...n) <= 9, `${DOGS.map((d, i) => `${d.id} ${n[i]}`)}`);
  assert.ok(Math.min(...n) >= 7, `srebro ne smije biti prelako: ${n}`);
  assert.ok(Math.max(...n) - Math.min(...n) <= 1, `${n}`);
  for (const d of DOGS) assert.equal(X.medalFor(trk, SPRINT / d.stats.speed, d.id), 0, `${d.id}: neizvježban pas dobije broncu`);
});

test('najbržem psu granice ostaju iste, a nijednom psu nisu strože nego prije', () => {
  assert.deepEqual(C.graniceMedalja(trk, 'roxy'), trk.times);
  assert.deepEqual(C.graniceMedalja(trk, 'nepoznat'), trk.times);
  assert.deepEqual(C.graniceMedalja(CHALLENGES.plivanje, 'mo'), CHALLENGES.plivanje.times);
  for (const d of DOGS) {
    const g = C.graniceMedalja(trk, d.id);
    assert.ok(g.every((t, i) => t >= trk.times[i]) && g[0] > g[1] && g[1] > g[2], `${d.id}: ${g}`);
  }
});

test('srebrno zvono na tornju dohvati svaki pas samo bodovima Spretnosti', () => {
  const visina = X.towerRises()[1];
  for (const d of DOGS) assert.ok(bodova(d, (k) => X.jumpReach(d.stats.jump * (1 + po.jump * k)) >= visina) <= 13, d.id);
});

test('stara medalja ostaje, a staro vrijeme koje sada vrijedi za srebro donese srebro', () => {
  const dodijeljeno = [];
  const ja = (challenges, dogId) => Object.assign(Object.create(X.Challenges.prototype), {
    game: { dogId, progress: { challenges } }, award: (id, m, t) => dodijeljeno.push([id, m, t]),
  });
  ja({ trk: { best: 8.9, medal: 0 }, skok: { best: null, medal: 1 } }, 'mo').uskladi();
  assert.deepEqual(dodijeljeno.splice(0), [['trk', 1, 8.9]]);
  ja({ trk: { best: 8.9, medal: 0 } }, 'roxy').uskladi();
  ja({ trk: { best: 9.9, medal: 2 } }, 'mo').uskladi();
  ja({}, 'mo').uskladi();
  assert.deepEqual(dodijeljeno, []);
});
