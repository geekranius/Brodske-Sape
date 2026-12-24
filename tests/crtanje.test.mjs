// Manje poziva crtanja: strane kutije istog materijala i likovi u daljini.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { THREE, js } = await sviSvjetovi();
const { sazmiStrane } = await js('spoji.js');
const { Daljina } = await js('dalje.js');
const { createDog } = await js('models.js');

/** Trokuti svakog materijala, kao popis vrhova. */
const strane = (m) => {
  const po = new Map();
  for (const g of m.geometry.groups) {
    const mat = m.material[g.materialIndex];
    po.set(mat, [...(po.get(mat) || []), ...m.geometry.index.array.slice(g.start, g.start + g.count)]);
  }
  return po;
};

test('kuća: strane istog materijala postanu jedan poziv, a svaka strana zadrži svoj materijal', () => {
  const a = new THREE.MeshLambertMaterial();
  const b = new THREE.MeshLambertMaterial();
  const kuca = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 4), [a, a, b, b, a, a]);
  const prije = strane(kuca);
  const izvor = kuca.geometry;
  const grupa = new THREE.Group().add(kuca);
  assert.equal(sazmiStrane(grupa), 4);
  assert.equal(kuca.geometry.groups.length, 2);
  assert.notEqual(kuca.geometry, izvor, 'zajednička geometrija ostaje netaknuta');
  const poslije = strane(kuca);
  for (const m of [a, b]) assert.deepEqual(poslije.get(m), prije.get(m));
  assert.equal(sazmiStrane(grupa), 0);
});

test('kutija kojoj su sve strane iste dobije jedan materijal', () => {
  const a = new THREE.MeshLambertMaterial();
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [a, a, a, a, a, a]);
  sazmiStrane(new THREE.Group().add(m));
  assert.equal(m.material, a);
  assert.equal(m.geometry.index.count, 36);
});

test('lik u daljini se ne crta, a kad mu priđeš, opet je cijeli', () => {
  const pas = createDog('mo');
  const kamera = new THREE.PerspectiveCamera();
  const d = new Daljina();
  d.setKvaliteta('medium');
  const mreze = () => { let n = 0; pas.traverse((o) => { if (o.isMesh && o.layers.mask) n++; }); return n; };
  const na = (x) => { pas.position.x = x; pas.updateMatrixWorld(true); d.gasiLikove(1, [pas], kamera); return mreze(); };
  const svi = na(5);
  assert.ok(svi > 20);
  assert.equal(na(400), 0);
  assert.equal(na(60), svi);
  assert.equal(pas.userData.dalje, undefined);
  // obučen pas u srednjoj daljini ostane bez sitnih dijelova
  pas.userData.krzno = {};
  const srednje = na(60);
  assert.ok(srednje > 0 && srednje < svi - 8, `${srednje} od ${svi}`);
  assert.equal(na(400), 0);
  assert.equal(na(60), srednje);
  assert.equal(na(5), svi);
});

test('oprema skinuta dok je pas daleko vidi se kad se opet stavi', () => {
  const pas = createDog('mo');
  const kapa = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial());
  pas.userData.parts.equipHead.add(kapa);
  const d = new Daljina();
  pas.position.x = 400;
  d.gasiLikove(1, [pas], new THREE.PerspectiveCamera());
  assert.equal(kapa.layers.mask, 0);
  kapa.removeFromParent();
  d.gasiLikove(1, [pas], new THREE.PerspectiveCamera());
  assert.equal(kapa.layers.mask, 1);
});

test('predmet tek dodan daleko od ishodišta ne nestane dok mu položaj nije preračunat', () => {
  const korijen = new THREE.Group();
  const avion = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial());
  avion.position.set(1260, 3, -427);
  korijen.add(avion);
  const kamera = new THREE.PerspectiveCamera();
  kamera.position.set(1260, 5, -420);
  const d = new Daljina();
  d.update(0.1, korijen, kamera);
  assert.notEqual(avion.layers.mask, 0, 'avion pred kamerom mora se crtati od prve slike');
  avion.position.set(0, 0, 0);
  korijen.updateMatrixWorld(true);
  d.update(0.1, korijen, kamera);
  assert.equal(avion.layers.mask, 0, 'a kad je stvarno daleko, ne crta se');
});
