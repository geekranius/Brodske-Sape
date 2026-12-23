// Prizori izvan Divljine (prizori.js): modeli su ispravni i ne prekrivaju ono što igrač traži.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { THREE, worlds, js } = await sviSvjetovi();
const P = await js('prizori.js');
const { staticEntities } = await js('razmak.js');
const { uljepsajPrirodu } = await js('priroda.js');
const { Daljina } = await js('dalje.js');

test('raslinje i stijene: nema neispravnih točaka, a biljke rastu iz tla', () => {
  const geo = { paprat: P.papratGeo(), busen: P.busenGeo(), cvijet: P.cvijetGeo(0xffffff), klas: P.klasGeo(), stijena: P.stijenaGeo(1) };
  for (const v of ['mrkva', 'salata', 'kupus', 'rajcica', 'bundeva', 'suncokret']) geo[v] = P.biljkaGeo(v);
  for (const [ime, g] of Object.entries(geo)) {
    assert.ok(g.attributes.position.array.every(Number.isFinite), ime);
    g.computeBoundingBox();
    if (ime !== 'stijena') assert.ok(g.boundingBox.min.y > -0.15 && g.boundingBox.min.y < 0.2, `${ime}: dno ${g.boundingBox.min.y}`);
  }
});

test('u Vrtu ništa ne raste na mjestu gdje se kopa ili stoji lik', () => {
  const m = new THREE.Matrix4();
  const stvari = staticEntities().filter((e) => e.region === 'brod' && !e.soft && e.x > 0 && e.x < 26 && e.z > -81 && e.z < -53);
  assert.ok(stvari.length >= 7);
  let biljaka = 0;
  worlds.brod.root.traverse((o) => {
    if (o.name !== 'povrće') return;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      biljaka++;
      for (const e of stvari) assert.ok(Math.hypot(e.x - m.elements[12], e.z - m.elements[14]) > 0.6, `${e.kind} ${e.id}`);
    }
  });
  assert.ok(biljaka > 90, `${biljaka} biljaka`);
});

test('na jezercu pod slapom Skakavac i pred njim nema stabala', () => {
  const stabla = worlds.papuk.colliders.filter((c) => c.kind === 'tree' && Math.hypot(c.cx - 96, c.cz + 92) < 9);
  assert.equal(stabla.length, 0);
});

test('sitno raslinje se dijeli na komade i gasi u daljini', () => {
  const root = new THREE.Group();
  const im = new THREE.InstancedMesh(P.busenGeo(), P.raslinjeMat(), 2);
  im.setMatrixAt(0, new THREE.Matrix4().makeTranslation(5, 0, 5));
  im.setMatrixAt(1, new THREE.Matrix4().makeTranslation(300, 0, 5));
  root.add(im);
  uljepsajPrirodu(root);
  const komadi = [];
  root.traverse((o) => { if (o.isInstancedMesh) komadi.push(o); });
  assert.equal(komadi.length, 2);
  const d = new Daljina();
  d.setKvaliteta('medium');
  const kamera = new THREE.PerspectiveCamera();
  root.updateMatrixWorld(true);
  d.update(0.1, root, kamera);
  assert.deepEqual(komadi.map((o) => o.layers.mask), [1, 0]);
  kamera.position.set(300, 0, 5);
  d.update(0.1, root, kamera);
  assert.deepEqual(komadi.map((o) => o.layers.mask), [0, 1]);
});
