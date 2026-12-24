import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./pomoc/three-hook.mjs', import.meta.url);
const { Pohod } = await import('../public/js/pohod.js');
const { slozi } = await import('../public/js/pohod-logika.js');

function igrac(pohodi) {
  const zastavice = [];
  const g = {
    progress: { bones: 0, ...(pohodi ? { pohodi } : {}) }, region: 'pohod', selfId: 1, levelInfo: { level: 10 },
    getStats: () => ({ bones: 1, xp: 1 }), attrTotal: () => 3, addXp() {}, updateHud() {}, saveSoon() {}, addEquipment() {},
    setFlag: (f) => zastavice.push(f), unlock() {}, audio: { levelUp() {} }, effects: { fireworks() {} },
  };
  const h = Object.create(Pohod.prototype);
  Object.assign(h, { g, sada: () => 0, uSobi: () => null, crtajHud() {}, crtaj() {}, rezT: 0 });
  return { h, g, zastavice };
}
const kraj = { zvj: 3, n: 3, zlatne: 0, vrijeme: 90000, tim: {} };

test('prijeđen pohod otključa sljedeći izazov i upiše se klasi', () => {
  const { h, g, zastavice } = igrac();
  for (let i = 0; i < 4; i++) {
    h.L = slozi({ seed: 7 + i, izazov: g.progress.pohodi?.izazov || 0, razina: 10 });
    h.nagradeno = false;
    h.zavrsi(kraj);
    clearTimeout(h.rezT);
    assert.equal(g.progress.pohodi.izazov, i + 1);
  }
  assert.equal(g.progress.pohodi.n, 4);
  assert.equal(g.progress.pohodi.kn[h.klasa], 4);
  assert.ok(zastavice.includes('poh_izazov3'), 'quest „Pravi čopor” mora se moći završiti');
});

test('stari zapis dobije nova polja, a ono što ima ostaje', () => {
  const { h, g } = igrac({ izazov: 2, n: 5, teme: ['led'] });
  assert.equal(h.p, h.p);
  assert.deepEqual([h.p.izazov, h.p.n, h.p.teme, h.p.kn, g.progress.pohodi.tocka], [2, 5, ['led'], {}, null]);
});
