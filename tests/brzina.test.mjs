// Brzina na mobitelu: štedljive matrice (matrice.js) i automatska kvaliteta (automatika.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { THREE, js } = await sviSvjetovi();
const { Automatika, koraciKvalitete } = await js('automatika.js');
const { stedljiveMatrice, preskociSkriveno } = await js('matrice.js');

const x = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).x;

test('matrice: pomak, novi roditelj i skriveni kraj daju iste položaje kao i prije', () => {
  stedljiveMatrice();
  const scene = new THREE.Scene();
  preskociSkriveno(scene);
  const a = new THREE.Group();
  const b = new THREE.Group();
  const c = new THREE.Object3D();
  scene.add(a, b);
  a.add(c);
  a.position.x = 5;
  b.position.x = 50;
  c.position.x = 1;
  scene.updateMatrixWorld();
  assert.equal(x(c), 6);
  // roditelj se pomakne, a netko ga izmjeri prije crtanja
  a.position.x = 7;
  a.getWorldPosition(new THREE.Vector3());
  scene.updateMatrixWorld();
  assert.equal(x(c), 8);
  // novi roditelj, isti lokalni položaj
  b.add(c);
  scene.updateMatrixWorld();
  assert.equal(x(c), 51);
  // skriveno se ne računa, a kad se pokaže, sve je na mjestu
  b.visible = false;
  b.position.x = 60;
  c.rotation.y = 1;
  c.position.x = 2;
  scene.updateMatrixWorld();
  assert.equal(x(c), 51);
  b.visible = true;
  scene.updateMatrixWorld();
  assert.equal(x(c), 62);
  // dodano dok je kraj skriven
  b.visible = false;
  const d = new THREE.Object3D();
  d.position.x = 3;
  c.rotation.y = 0;
  c.add(d);
  scene.updateMatrixWorld();
  b.visible = true;
  scene.updateMatrixWorld();
  assert.equal(x(d), 65);
});

const vrti = (a, fps, n, udio = 0.3) => {
  for (let i = 0; i < n; i++) a.mjera(typeof fps === 'function' ? fps(a.korak) : fps, udio);
};

test('automatika: na gustom zaslonu slika nikad nije mutnija od 0,85 piksela po CSS pikselu', () => {
  for (const g of ['low', 'medium', 'high', 'ultra']) for (const k of koraciKvalitete(g, 3)) assert.ok(k.ostrina >= 0.85, `${g}: ${k.ostrina}`);
});

test('automatika: ako mobitel drži 30 slika u sekundi, slika ostaje kakva je bila', () => {
  const a = new Automatika(koraciKvalitete('medium', 3));
  vrti(a, 30, 40);
  assert.equal(a.i, 0);
});

test('automatika: spora grafika dobije manje piksela i na tome ostane', () => {
  const a = new Automatika(koraciKvalitete('medium', 3));
  const brzina = (k) => Math.min(60, 66 / k.ostrina ** 2);
  vrti(a, brzina, 60);
  assert.equal(a.korak.gfx, 'medium');
  assert.ok(brzina(a.korak) >= 40);
  const i = a.i;
  vrti(a, brzina, 200);
  assert.equal(a.i, i, 'ne skače gore-dolje');
});

test('automatika: kad kasni procesor, prvo se crta manje, a ne mutnije', () => {
  const a = new Automatika(koraciKvalitete('medium', 3));
  vrti(a, (k) => (k.gfx === 'low' ? 50 : 32), 10, 0.9);
  assert.equal(a.korak.gfx, 'low');
  assert.ok(a.korak.ostrina >= 1);
});

test('automatika: u lakšem kraju se kvaliteta vrati', () => {
  const a = new Automatika(koraciKvalitete('medium', 3));
  vrti(a, (k) => 40 / k.ostrina ** 2, 30);
  assert.ok(a.i > 0);
  a.noviKraj();
  vrti(a, 60, 60);
  assert.equal(a.i, 0);
});

test('memorija: slike napuštenog kraja se oslobode, a zajedničke ostanu', async () => {
  const { oslobodiKraj } = await js('memorija.js');
  const scena = new THREE.Scene();
  const slika = () => {
    const t = new THREE.CanvasTexture({ width: 4, height: 4 });
    t.addEventListener('dispose', () => (t.puklo = true));
    return t;
  };
  const m = (map) => new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map }));
  const [samo, obje] = [slika(), slika()];
  const stari = new THREE.Group().add(m(samo), m(obje));
  const novi = new THREE.Group().add(m(obje));
  stari.visible = false;
  scena.add(stari, novi);
  assert.equal(oslobodiKraj(scena, stari), 1);
  assert.ok(samo.puklo);
  assert.ok(!obje.puklo);
});
