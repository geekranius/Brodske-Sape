// Ukras na zidovima tamnica ne smije ulaziti u prostor kojim pas hoda, a mokri kamen na visokoj
// grafici mora raditi i na plohama s oštrim bridovima (flatShading nema vNormal).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './pomoc/svjetovi.mjs';

test('sjenilo površina ima granu za oštre bridove', () => {
  const s = readFileSync(new URL('../public/js/povrsine.js', import.meta.url), 'utf8');
  const i = s.lastIndexOf('#ifdef FLAT_SHADED', s.indexOf('vec3 povGore'));
  assert.ok(i > 0);
  const grana = s.slice(i, s.indexOf('#else', i)).replace(/\/\/.*/g, '');
  assert.match(grana, /dFdx\(\s*vViewPosition\s*\)/);
  assert.doesNotMatch(grana, /vNormal/);
});

test('ruho stoji uz zid, a prolaz ostaje slobodan', async () => {
  const THREE = await import('three');
  const { odjeniTamnicu } = await import('../public/js/ruho-tamnice.js');
  for (const stup of ['kamen', 'okrugli', 'drvo', 'siga']) {
    const root = new THREE.Group();
    const updaters = [];
    const baklje = [];
    for (let z = 20; z > -58; z -= 9) baklje.push([-12, 0, z], [12, 0, z]);
    const { stupovi } = odjeniTamnicu({
      root, updaters, W: 11.9, H: 7, baklje, dionice: [{ z1: -60, z2: 24, y: 0 }], poprecni: [{ z: -14, y: 0, hw: 2 }],
      stil: { rub: 0x888888, stup, visi: 'lijana', visiBoja: 0x448844, sjaj: 0xffaa44, prasina: 0xffffff },
    });
    assert.ok(stupovi > 4);
    assert.ok(root.children.length <= 7, 'najviše sedam crteža');
    const p = root.children[0].geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      if (y > 2.4) continue; // iznad glave psa
      const uZidu = Math.abs(z + 14) < 0.75;
      if (uZidu) assert.ok(Math.abs(x) > 1.9, `${stup}: u prolazu na x=${x}`);
      else assert.ok(Math.abs(x) > 11, `${stup}: predaleko od zida, x=${x} y=${y}`);
    }
    updaters.forEach((f) => f(0.03, 1));
  }
});
