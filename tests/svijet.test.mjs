// Trajni zapis svijeta (gradilišta i čopori): ključ igrača, spremanje i uvoz.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GameHost, kljucIgraca } from '../public/js/hostcore.js';
import { noviSvijet, novijiSvijet, exportJson, parseWorldFile } from '../public/js/worldstore.js';

test('ključ igrača: račun, a bez računa pas i ime bez obzira na zapis', () => {
  assert.equal(kljucIgraca({ racun: 'abc', dogId: 'roxy', name: 'Ana' }), 'r:abc');
  assert.equal(kljucIgraca({ dogId: 'roxy', name: 'Žana Š.' }), kljucIgraca({ dogId: 'roxy', name: 'zanas' }));
  assert.equal(kljucIgraca({ kljuc: 'r:stari', name: 'Igrač 123' }), 'r:stari');
  assert.equal(kljucIgraca(null), '');
});

test('domaćin mijenja isti objekt koji je dobio i javi promjenu', () => {
  const svijet = {};
  let n = 0;
  const h = new GameHost({ store: {}, svijet, onSvijet: () => n++ });
  h.svijet.gradilista[3] = { vl: 'r:x' };
  h.svijetPromijenjen();
  assert.equal(svijet.gradilista[3].vl, 'r:x');
  assert.deepEqual(svijet.copori, {});
  assert.ok(svijet.t > 0);
  assert.equal(n, 1);
  h.stop();
});

test('izvoz i uvoz svijeta čuvaju gradilišta i čopore, a novija inačica pobjeđuje', () => {
  const svijet = { gradilista: { 5: { vl: 'r:a' } }, copori: { c1: { ime: [1, 2] } }, t: 50 };
  const w = parseWorldFile(exportJson({ name: 'S', room: 'ABCDEF', hostKey: 'k', progress: {}, svijet }));
  assert.deepEqual(w.svijet, svijet);
  assert.equal(novijiSvijet(svijet, { t: 60 }).t, 60);
  assert.deepEqual(novijiSvijet(svijet, undefined), svijet);
  assert.deepEqual(noviSvijet([1]), { gradilista: {}, copori: {}, t: 0 });
});
