// Izgled svijeta: krošnje i jele zamjenjuju kugle i stošce, šume se crtaju u komadima i ništa se
// pritom ne izgubi, a sitnice u daljini se gase i pale bez diranja `visible`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { THREE, js } = await sviSvjetovi();
const { uljepsajPrirodu } = await js('priroda.js');
const { Daljina } = await js('dalje.js');

function suma(n) {
  const root = new THREE.Group();
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.5, 1), new THREE.MeshLambertMaterial({ color: 0x4f8f3a }), n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) im.setMatrixAt(i, m.makeTranslation((i % 20) * 12 - 120, 4, Math.floor(i / 20) * 12 - 60));
  root.add(im);
  return root;
}

test('velika šuma se dijeli na komade, a broj krošnji i njihova mjesta ostaju isti', () => {
  const root = suma(200);
  uljepsajPrirodu(root);
  const komadi = [];
  root.traverse((o) => o.isInstancedMesh && komadi.push(o));
  assert.ok(komadi.length > 1, 'šuma nije podijeljena');
  assert.equal(komadi.reduce((s, o) => s + o.count, 0), 200);
  const m = new THREE.Matrix4();
  const mjesta = new Set();
  for (const o of komadi) for (let i = 0; i < o.count; i++) {
    o.getMatrixAt(i, m);
    mjesta.add(`${Math.round(m.elements[12])},${Math.round(m.elements[14])}`);
  }
  assert.equal(mjesta.size, 200);
});

test('šuma u daljini dobije jednostavniji oblik i vrati se kad pas priđe', () => {
  const root = suma(200);
  uljepsajPrirodu(root);
  root.updateMatrixWorld(true);
  const d = new Daljina();
  const kamera = { position: new THREE.Vector3(2000, 5, 0) };
  d.update(0.016, root, kamera);
  assert.ok(d.sume.length > 1);
  assert.ok(d.sume.every((o) => o.geometry.userData.blizu), 'daleka šuma nije pojednostavljena');
  const trokuta = (g) => g.index.count / 3;
  assert.ok(d.sume.every((o) => trokuta(o.geometry) * 2 < trokuta(o.geometry.userData.blizu)));
  kamera.position.set(0, 5, 0);
  d.update(0.016, root, kamera);
  assert.ok(d.sume.some((o) => o.geometry.userData.daleko), 'bliza šuma se nije vratila');
});

test('sitnica u daljini se ne crta, a `visible` ostaje kakav je igra postavila', () => {
  const root = new THREE.Group();
  const kost = new THREE.Mesh(new THREE.SphereGeometry(0.1), new THREE.MeshLambertMaterial());
  const kuca = new THREE.Mesh(new THREE.BoxGeometry(10, 8, 10), new THREE.MeshLambertMaterial());
  root.add(kost, kuca);
  root.updateMatrixWorld(true);
  const d = new Daljina();
  d.setKvaliteta('low');
  const kamera = { position: new THREE.Vector3(0, 2, 60) };
  d.update(0.016, root, kamera);
  assert.equal(kost.layers.mask, 0);
  assert.equal(kuca.layers.mask, 1);
  assert.equal(kost.visible, true);
  kamera.position.z = 3;
  d.update(0.016, root, kamera);
  assert.equal(kost.layers.mask, 1);
});
