// Mjesto prijave za sport: krug na tlu i ploča s imenom. Tu pas pritisne [E].
import * as THREE from 'three';
import { textBoard } from './papuk.js';

const KRUG = new THREE.RingGeometry(1.15, 1.45, 32);
const KRUG_MAT = new THREE.MeshBasicMaterial({ color: 0xf2a541, transparent: true, opacity: 0.85, depthWrite: false });
const STUP = new THREE.CylinderGeometry(0.06, 0.06, 2.3, 7);
const STUP_MAT = new THREE.MeshLambertMaterial({ color: 0x5a6470 });

/** x, y, z u svijetu; ry je smjer u kojem ploča gleda. Ploča stoji iza kruga. */
export function oznakaPrijave(ime, { x, z }, y, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  g.userData.razmakIgnore = true;
  const k = new THREE.Mesh(KRUG, KRUG_MAT);
  k.rotation.x = -Math.PI / 2;
  k.position.y = 0.05;
  g.add(k);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(STUP, STUP_MAT);
    m.position.set(s * 1.25, 1.15, -1.75);
    g.add(m);
  }
  const p = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.75), textBoard([ime], { w: 2.7, h: 0.75, bg: '#1f4f7a', size: 80 }));
  p.position.set(0, 2.05, -1.72);
  const iza = p.clone();
  iza.rotation.y = Math.PI;
  iza.position.z = -1.78;
  g.add(p, iza);
  return g;
}
