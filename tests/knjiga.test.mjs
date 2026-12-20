// Knjiga bodova (faza 3): provjera aktivnosti iz Paw to Paw i nagrade uz dnevne stropove.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STROP, nagrada, niz, noviNizovi, procitaj, stanjeDana, upisi } from '../cloudflare/src/knjiga.js';

const SADA = Date.parse('2026-12-20T12:00:00Z');
const MIN = 60 * 1000;
const setnja = (o = {}) => ({ id: 'w1', kind: 'walk', start: SADA - 60 * MIN, end: SADA - 15 * MIN, dur: 45 * 60, km: 3.2, gps: true, pts: 300, ...o });
const trening = (o = {}) => ({ id: 's1', kind: 'training', at: SADA - 30 * MIN, dur: 300, reps: 8, skill: 'Sjedni', ...o });
const prazno = () => stanjeDana([]);

test('šetnja s GPS-om donosi XP, kosti i km', () => {
  const p = procitaj(setnja(), SADA);
  assert.equal(p.ok, true);
  const r = nagrada(p.a, prazno());
  assert.equal(r.ok, true);
  assert.equal(r.km, 3.2);
  assert.ok(r.xp > 0 && r.xp <= 80 && r.kosti > 0 && r.kosti <= 60);
});

test('šetnja bez GPS-a: kilometri se ne priznaju, samo vrijeme', () => {
  const p = procitaj(setnja({ gps: false, pts: 0, km: 9 }), SADA);
  assert.equal(p.a.km, 0);
  const r = nagrada(p.a, prazno());
  assert.equal(r.km, 0);
  assert.ok(r.xp > 0 && r.xp < 25);
});

test('nemoguće šetnje se odbijaju', () => {
  assert.equal(procitaj(setnja({ km: 20 }), SADA).razlog, 'prebrzo'); // 20 km u 45 min
  assert.equal(procitaj(setnja({ dur: 120 }), SADA).razlog, 'prekratko');
  assert.equal(procitaj(setnja({ dur: 5 * 60 * 60 }), SADA).razlog, 'predugo');
  assert.equal(procitaj(setnja({ start: SADA - 10 * 24 * 60 * MIN, end: SADA - 10 * 24 * 60 * MIN + 45 * MIN }), SADA).razlog, 'staro');
  assert.equal(procitaj(setnja({ start: SADA + 60 * MIN, end: SADA + 105 * MIN }), SADA).razlog, 'buducnost');
  assert.equal(procitaj(setnja({ end: SADA - 50 * MIN }), SADA).razlog, 'nemoguce'); // trajanje dulje od vremena
  assert.equal(procitaj({ id: '<x>', kind: 'walk' }, SADA).ok, false);
  assert.equal(procitaj({ id: 'a', kind: 'kazna' }, SADA).razlog, 'nepoznato');
});

test('preklapanje šetnji i dnevni strop od 10 km', () => {
  const st = prazno();
  const a = procitaj(setnja({ km: 7, dur: 100 * 60, start: SADA - 200 * MIN, end: SADA - 100 * MIN }), SADA).a;
  const r1 = nagrada(a, st);
  upisi(st, a, r1);
  assert.equal(r1.km, 7);
  // ista šetnja s drugog uređaja (drugi id, isto vrijeme) ne vrijedi dvaput
  const dup = procitaj(setnja({ id: 'w2', km: 6, dur: 90 * 60, start: SADA - 190 * MIN, end: SADA - 95 * MIN }), SADA).a;
  assert.equal(nagrada(dup, st).razlog, 'preklapanje');
  const b = procitaj(setnja({ id: 'w3', km: 6, dur: 60 * 60, start: SADA - 80 * MIN, end: SADA - 20 * MIN }), SADA).a;
  const r2 = nagrada(b, st);
  assert.equal(r2.km, 3); // do 10 km dnevno
});

test('trening: najmanje 3 ponavljanja, razmak 5 min, najviše 5 dnevno', () => {
  assert.equal(procitaj(trening({ reps: 2 }), SADA).razlog, 'prekratko');
  assert.equal(procitaj(trening({ dur: 20 }), SADA).razlog, 'prekratko');
  const st = prazno();
  for (let i = 0; i < 5; i++) {
    const a = procitaj(trening({ id: 's' + i, at: SADA - (i + 1) * 20 * MIN }), SADA).a;
    const r = nagrada(a, st);
    assert.equal(r.ok, true, 'trening ' + i);
    upisi(st, a, r);
  }
  const blizu = procitaj(trening({ id: 'sx', at: SADA - 20 * MIN + 2 * MIN }), SADA).a;
  assert.equal(nagrada(blizu, st).razlog, 'strop');
  const st2 = prazno();
  const a = procitaj(trening({ id: 'a' }), SADA).a;
  upisi(st2, a, nagrada(a, st2));
  assert.equal(nagrada(procitaj(trening({ id: 'b', at: a.at + 2 * MIN }), SADA).a, st2).razlog, 'preklapanje');
});

test('dnevni strop XP-a i kostiju', () => {
  const st = { ...prazno(), xp: STROP.xp - 5, kosti: STROP.kosti - 3 };
  const r = nagrada(procitaj(trening(), SADA).a, st);
  assert.equal(r.xp, 5);
  assert.equal(r.kosti, 3);
  assert.equal(r.ograniceno, true);
});

test('vještina: jedna nagrada po vještini (id dolazi od imena vještine)', () => {
  const a = procitaj({ id: 'bilo-sto', kind: 'skill', at: SADA - MIN, skill: 'sjedni', title: 'Sjedni' }, SADA).a;
  const b = procitaj({ id: 'drugo', kind: 'skill', at: SADA - MIN, skill: 'sjedni' }, SADA).a;
  assert.equal(a.id, b.id);
  assert.equal(nagrada(a, prazno()).xp, 50);
});

test('niz dana zaredom i jednokratne nagrade', () => {
  assert.equal(niz([]), 0);
  assert.equal(niz(['2026-12-18', '2026-12-19', '2026-12-20']), 3);
  assert.equal(niz(['2026-12-15', '2026-12-19', '2026-12-20']), 2);
  assert.deepEqual(noviNizovi(7, ['niz:3']).map((x) => x.dana), [7]);
  assert.deepEqual(noviNizovi(2, []), []);
});

test('nagrada za niz ne troši dnevni strop', () => {
  const s = stanjeDana([{ vrsta: 'niz', xp: 300, kosti: 300, at: SADA }, { vrsta: 'training', xp: 10, kosti: 5, at: SADA }]);
  assert.equal(s.xp, 10);
  assert.equal(s.treninga, 1);
});
