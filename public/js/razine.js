// Nove razine (v1.12): popis tamnica, gradnja njihovih svjetova, ulazi i ukrasi za nove questove.
// main.js i testovi zovu samo ovo, pa nova tamnica traži unos ovdje i u content.js.
import * as THREE from 'three';
import { circleCollider } from './physics.js';
import { createTamnicaWorld, addTamnicaEntrance } from './tamnica.js';
import { LOZNICA } from './loznica.js';
import { MARSONIJA } from './marsonija.js';
import { JELAS } from './jelas.js';
import { LEDENA } from './ledena.js';
import { DVT_SPECS } from './tamnice-divljine.js';

export const TAMNICE_SPECS = [LOZNICA, MARSONIJA, JELAS, LEDENA, ...DVT_SPECS];

// svjetovi tamnica (skriveni dok pas nije unutra)
export function createTamniceWorlds(scene) {
  const out = {};
  for (const s of TAMNICE_SPECS) {
    out[s.id] = createTamnicaWorld(scene, s);
    out[s.id].root.visible = false;
  }
  return out;
}

const lam = (c) => new THREE.MeshLambertMaterial({ color: c });

// rodin stup s gnijezdom (Poloj, quest „Rodino gnijezdo”)
export const RODIN_STUP = { x: -32, z: 34 };
// dabrova kućica uz vodu (Poloj, quest „Dabar se vratio”)
export const DABROVA_KUCICA = { x: 62, z: 66.5 };

function rodinStup(world) {
  const g = new THREE.Group();
  g.name = 'rodinStup';
  g.position.set(RODIN_STUP.x, 0, RODIN_STUP.z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6, 8), lam(0x6b4a2a));
  pole.position.y = 3;
  pole.castShadow = true;
  g.add(pole);
  const nest = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.7, 0.45, 12), lam(0x7a5a32));
  nest.position.y = 6.15;
  g.add(nest);
  // roda: bijelo tijelo, crna krila, crveni kljun i noge
  const stork = new THREE.Group();
  stork.position.y = 6.4;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), lam(0xf2f2ee));
  body.scale.set(0.8, 0.85, 1.35);
  body.position.y = 0.75;
  stork.add(body);
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.75), lam(0x1d1d1d));
    wing.position.set(sx * 0.24, 0.75, -0.12);
    stork.add(wing);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 5), lam(0xd0402f));
    leg.position.set(sx * 0.08, 0.3, 0);
    stork.add(leg);
  }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 8), lam(0xf2f2ee));
  neck.position.set(0, 1.12, 0.3);
  neck.rotation.x = 0.3;
  stork.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), lam(0xf2f2ee));
  head.position.set(0, 1.38, 0.4);
  stork.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.42, 6), lam(0xd0402f));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 1.36, 0.66);
  stork.add(beak);
  g.add(stork);
  world.root.add(g);
  world.colliders.push(circleCollider(RODIN_STUP.x, RODIN_STUP.z, 0.3, 6));
  world.updaters?.push?.((dt, t) => { stork.rotation.y = Math.sin(t * 0.3) * 0.8; });
}

function dabrovaKucica(world) {
  const g = new THREE.Group();
  g.name = 'dabrovaKucica';
  g.position.set(DABROVA_KUCICA.x, 0, DABROVA_KUCICA.z);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(0x5a4028));
  mound.scale.y = 0.7;
  g.add(mound);
  for (let i = 0; i < 14; i++) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.8 + (i % 3) * 0.3, 5), lam(0x7a5a32));
    const a = (i / 14) * Math.PI * 2;
    st.position.set(Math.cos(a) * 1.1, 0.6, Math.sin(a) * 1.1);
    st.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
    g.add(st);
  }
  world.root.add(g);
  world.colliders.push(circleCollider(DABROVA_KUCICA.x, DABROVA_KUCICA.z, 1.6, 1.2));
}

// ulazi u tamnice i ukrasi za questove u postojećim svjetovima
export function addNoveRazine(worlds) {
  for (const s of TAMNICE_SPECS) {
    const w = worlds[s.entrance.region];
    const { x, z } = s.entrance;
    // ulaz izvan granica svijeta (manja karta) se ne gradi
    if (w && x > w.bounds.minX && x < w.bounds.maxX && z > w.bounds.minZ && z < w.bounds.maxZ) addTamnicaEntrance(w, s);
  }
  if (worlds.poloj) {
    rodinStup(worlds.poloj);
    dabrovaKucica(worlds.poloj);
  }
}
