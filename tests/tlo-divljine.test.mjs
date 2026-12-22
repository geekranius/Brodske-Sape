// Tlo Divljine dok pas hoda: komad koji se makne ne smije s grafičke obrisati ono što ostali još
// koriste. Three.js na dispose() briše i indeks mreže, a dijele ga svi komadi, pa je na mobitelu
// tlo znalo nestati (ostali su samo voda, stabla i nebo).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { THREE, worlds } = await sviSvjetovi();

test('micanje komada tla ne briše indeks koji koriste ostali komadi', () => {
  const w = worlds.divljina;
  const kamera = new THREE.PerspectiveCamera(58, 2, 0.3, 700);
  const tla = () => w.root.children.filter((o) => o.name === 'ground');
  const praceni = new Set();
  let obrisano = 0;
  for (const x of [400, 440, 480, 520, 560, 600, 560, 500]) {
    kamera.position.set(x, 12, 470);
    kamera.lookAt(x, 2, 400);
    kamera.updateMatrixWorld(true);
    do {
      w.prijeCrtanja(kamera, 'medium');
      for (const o of tla()) {
        if (praceni.has(o.geometry)) continue;
        praceni.add(o.geometry);
        o.geometry.addEventListener('dispose', (e) => {
          obrisano++;
          const { index } = e.target;
          assert.ok(!index || !tla().some((q) => q.geometry !== e.target && q.geometry.index === index), 'obrisan je zajednički indeks');
        });
      }
    } while (w.stanje().ceka);
    assert.ok(tla().length > 20 && tla().every((o) => o.geometry.index), 'komadi oko psa moraju imati potpunu mrežu');
  }
  assert.ok(obrisano > 5, 'test mora stvarno maknuti komade');
});
