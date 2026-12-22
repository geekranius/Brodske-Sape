// Vlakić: parna lokomotiva i dva otvorena vagona u kojima sjede psi. Svako vozilo je skupina s
// ishodištem na šinama, a prednja strana gleda u +z.
import * as THREE from 'three';
import { spojiNepomicno } from './spoji.js';
import { textBoard } from './papuk.js';

// položaj vozila: koliko je sredina iza nosa vlakića i koliko su osovine od sredine
export const VOZILA = [
  { iza: 2.6, os: 1.6, duljina: 5.2 },
  { iza: 7.8, os: 1.3, duljina: 4 },
  { iza: 12.4, os: 1.3, duljina: 4 },
];
// sjedala: [vozilo, uzduž (+ naprijed), visina]; prvo je strojovođino
export const SJEDALA = [[0, -1.55, 0.98], [1, 0.85, 0.86], [1, -0.85, 0.86], [2, 0.85, 0.86], [2, -0.85, 0.86]];

const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });

export function napraviVlak(V) {
  const boja = lam(V.boja);
  const boja2 = lam(V.boja2);
  const crna = lam(0x25282c);
  const siva = lam(0x7d858d);
  const zlato = lam(0xe0aa3a);
  const drvo = lam(0x9a6a3e);
  const vozila = [];
  const kotaci = [];
  const kocka = (g, w, h, l, m, x, y, z, rx = 0) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m);
    o.position.set(x, y, z);
    o.rotation.x = rx;
    o.castShadow = true;
    g.add(o);
    return o;
  };
  const valjak = (g, a, b, h, m, x, y, z, rx = 0, rz = 0, n = 14) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, n), m);
    o.position.set(x, y, z);
    o.rotation.set(rx, 0, rz);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  const kotac = (g, r, z) => {
    // osovina s dva kotača i prečkama, da se vidi kako se vrti
    const k = new THREE.Group();
    k.userData.giba = true;
    for (const x of [-0.64, 0.64]) {
      valjak(k, r, r, 0.14, crna, x, 0, 0, 0, Math.PI / 2, 16);
      for (const s of [0, 1]) kocka(k, 0.17, r * 1.7, 0.09, zlato, x, 0, 0, s * 1.571);
    }
    spojiNepomicno(k);
    k.position.set(0, r, z);
    k.userData.r = r;
    g.add(k);
    kotaci.push(k);
  };

  // ---- lokomotiva
  {
    const g = new THREE.Group();
    kocka(g, 1.7, 0.26, 5, crna, 0, 0.72, 0);
    valjak(g, 0.62, 0.62, 2.7, boja, 0, 1.48, 0.95, Math.PI / 2, 0, 18);
    for (const z of [-0.2, 0.8, 1.8]) valjak(g, 0.65, 0.65, 0.1, zlato, 0, 1.48, z, Math.PI / 2, 0, 18);
    valjak(g, 0.6, 0.6, 0.12, crna, 0, 1.48, 2.36, Math.PI / 2, 0, 18);
    valjak(g, 0.16, 0.16, 0.8, crna, 0, 2.3, 1.9);
    valjak(g, 0.34, 0.18, 0.34, boja2, 0, 2.8, 1.9);
    valjak(g, 0.24, 0.26, 0.3, zlato, 0, 2.18, 0.7);
    const kupola = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), zlato);
    kupola.position.set(0, 2.32, 0.7);
    g.add(kupola);
    // plug i odbojnici
    kocka(g, 1.6, 0.42, 0.16, boja2, 0, 0.42, 2.62, -0.5);
    for (const x of [-0.6, 0.6]) valjak(g, 0.13, 0.13, 0.26, siva, x, 0.78, 2.6, Math.PI / 2);
    // kabina bez stražnjeg zida, da se vidi pas za upravljačem
    kocka(g, 1.8, 0.12, 1.9, drvo, 0, 0.9, -1.5);
    kocka(g, 1.8, 0.75, 0.12, boja, 0, 1.3, -0.62);
    for (const x of [-0.86, 0.86]) {
      kocka(g, 0.1, 0.72, 1.8, boja, x, 1.28, -1.5);
      kocka(g, 0.14, 0.1, 1.84, zlato, x, 1.68, -1.5);
      for (const z of [-0.65, -2.35]) kocka(g, 0.1, 1.3, 0.1, boja2, x, 2.25, z);
    }
    kocka(g, 2.1, 0.12, 2.3, boja2, 0, 2.95, -1.5);
    kocka(g, 1.5, 0.12, 1.9, boja, 0, 3.05, -1.5);
    for (const x of [-0.45, 0.45]) valjak(g, 0.12, 0.12, 0.05, zlato, x, 1.82, -0.7, Math.PI / 2);
    const lampa = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 8), lam(0xfff0b8, { emissive: 0xffd070 }));
    lampa.position.set(0, 2.05, 2.36);
    lampa.name = 'lampa';
    g.add(lampa);
    // poluge na velikim kotačima
    for (const z of [-1.5, 0, 1.3]) kotac(g, z === 1.3 ? 0.36 : 0.46, z);
    const ploca = textBoard(V.ime.toUpperCase(), { w: 1.5, h: 0.36, bg: '#2a2018', color: '#ffe08a', size: 90 });
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.36), ploca);
      p.position.set(s * 0.93, 1.3, -1.5);
      p.rotation.y = (s * Math.PI) / 2;
      g.add(p);
    }
    vozila.push(g);
  }
  // ---- vagoni
  for (let i = 1; i < 3; i++) {
    const g = new THREE.Group();
    const m = i === 1 ? boja2 : boja;
    const r = i === 1 ? boja : boja2;
    kocka(g, 1.8, 0.16, 3.9, drvo, 0, 0.76, 0);
    for (const x of [-0.86, 0.86]) {
      kocka(g, 0.1, 0.5, 3.9, m, x, 1.06, 0);
      kocka(g, 0.16, 0.1, 3.96, r, x, 1.33, 0);
    }
    for (const z of [-1.9, 1.9]) {
      kocka(g, 1.8, 0.5, 0.1, m, 0, 1.06, z);
      kocka(g, 1.84, 0.1, 0.16, r, 0, 1.33, z);
    }
    for (const z of [0.15, -1.55]) kocka(g, 1.5, 0.45, 0.14, drvo, 0, 1.06, z);
    kocka(g, 0.18, 0.12, 0.9, crna, 0, 0.62, 2.2);
    for (const z of [-1.2, 1.2]) kotac(g, 0.34, z);
    vozila.push(g);
  }
  for (const g of vozila) {
    g.name = 'vlakic';
    spojiNepomicno(g);
    g.visible = false;
  }
  return {
    vozila,
    okreni(m) {
      for (const k of kotaci) k.rotation.x += m / k.userData.r;
    },
    dispose() {
      for (const g of vozila) {
        g.removeFromParent();
        g.traverse((o) => {
          if (!o.isMesh || o.userData.spojeno && !o.geometry) return;
          o.geometry.dispose();
          if (o.material.map) {
            o.material.map.dispose();
            o.material.dispose();
          }
        });
      }
    },
  };
}
