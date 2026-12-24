// Izgled sanjki i boba na Papuku. Sva vozila gledaju prema +z, a skije su na y = 0.
// Brojke i opis pojedinog modela su u vozila-podaci.js (GARAZA.sanjke i GARAZA.bob).
import * as THREE from 'three';
import { cistoVozilo } from './vozila-podaci.js';

const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
const dio = (g, geo, mat, x = 0, y = 0, z = 0, rot = null) => {
  const m = new THREE.Mesh(geo, typeof mat === 'number' ? lam(mat) : mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(...rot);
  g.add(m);
  return m;
};
const POLA = Math.PI / 2;

// ------------------------------------------------------------------ sanjke
const METAL = 0x5a6470;
function skije(g, x, duljina, noge) {
  for (const s of [-x, x]) {
    dio(g, new THREE.BoxGeometry(0.05, 0.05, duljina), METAL, s, 0.05, 0.05);
    dio(g, new THREE.TorusGeometry(0.16, 0.025, 5, 10, POLA), METAL, s, 0.2, duljina / 2 + 0.05, [0, POLA, 0]);
    for (const z of noge) dio(g, new THREE.BoxGeometry(0.04, 0.17, 0.04), METAL, s, 0.12, z);
  }
}
const SANJKE_IZGLED = {
  drvene(g, zaprega) {
    dio(g, new THREE.BoxGeometry(0.75, 0.08, 1.4), zaprega ? 0xb0703a : 0xd0302a, 0, 0.22, 0);
    skije(g, 0.32, 1.7, [-0.45, 0.45]);
  },
  strijela(g) {
    // duga niska ljuska s oštrim nosom i perajama straga
    dio(g, new THREE.BoxGeometry(0.62, 0.12, 1.7), 0x35b6e8, 0, 0.19, -0.1);
    dio(g, new THREE.ConeGeometry(0.44, 0.95, 4), 0x35b6e8, 0, 0.19, 1.2, [POLA, POLA / 2, 0]).scale.set(1, 1, 0.2);
    dio(g, new THREE.BoxGeometry(0.14, 0.02, 1.7), 0xffffff, 0, 0.26, -0.1);
    for (const s of [-1, 1]) {
      dio(g, new THREE.BoxGeometry(0.05, 0.42, 0.42), 0xe8f7ff, s * 0.3, 0.4, -0.82, [0.35, 0, s * -0.25]);
      dio(g, new THREE.BoxGeometry(0.05, 0.14, 1.5), 0x1f6fa8, s * 0.33, 0.27, -0.1);
    }
    skije(g, 0.24, 2.3, [-0.6, 0.5]);
  },
  tanjur(g) {
    // plitka zdjela s prugama i dvije ručke
    dio(g, new THREE.CylinderGeometry(0.88, 0.56, 0.2, 28), 0xffa62e, 0, 0.13, 0);
    dio(g, new THREE.TorusGeometry(0.88, 0.07, 8, 32), 0x7a3fc0, 0, 0.24, 0, [POLA, 0, 0]);
    dio(g, new THREE.TorusGeometry(0.55, 0.035, 6, 28), 0xfff2c8, 0, 0.235, 0, [POLA, 0, 0]);
    for (const s of [-1, 1]) dio(g, new THREE.TorusGeometry(0.15, 0.035, 6, 14, Math.PI), 0x3a3a45, s * 0.74, 0.27, 0, [0, POLA, 0]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      dio(g, new THREE.SphereGeometry(0.055, 8, 6), 0x8ff0c0, Math.sin(a) * 0.9, 0.16, Math.cos(a) * 0.9);
    }
  },
};
/** Sanjke po modelu iz garaže; saonice za zapregu su uvijek iste. */
export function sanjkeMesh(zaprega = false, model = '') {
  const g = new THREE.Group();
  SANJKE_IZGLED[zaprega ? 'drvene' : cistoVozilo('sanjke', model)](g, zaprega);
  if (zaprega) {
    // mali Leo sjedi na saonicama, u plavoj jakni i crvenoj kapi
    const kid = new THREE.Group();
    dio(kid, new THREE.CylinderGeometry(0.2, 0.26, 0.55, 8), 0x2f7fc1, 0, 0.55, 0);
    dio(kid, new THREE.SphereGeometry(0.15, 10, 8), 0xf0c8a0, 0, 0.95, 0);
    dio(kid, new THREE.ConeGeometry(0.16, 0.25, 8), 0xd0302a, 0, 1.12, 0);
    dio(kid, new THREE.SphereGeometry(0.05, 6, 5), 0xffffff, 0, 1.25, 0);
    kid.position.z = -0.25;
    g.add(kid);
    g.userData.kid = kid;
    // užad do psa
    for (const sx of [-0.2, 0.2]) dio(g, new THREE.CylinderGeometry(0.012, 0.012, 1.1, 4), 0x3a2a1a, sx * 0.6, 0.35, 1.25, [POLA - 0.25, 0, 0]);
  }
  return g;
}

// ------------------------------------------------------------------ bob
function trupBoba(g, boja, pruga, sirina = 1) {
  dio(g, new THREE.BoxGeometry(sirina, 0.3, 3.5), boja, 0, 0.2, 0);
  for (const s of [-1, 1]) {
    dio(g, new THREE.BoxGeometry(0.08, 0.42, 3.3), boja, s * sirina * 0.5, 0.5, 0);
    dio(g, new THREE.BoxGeometry(0.02, 0.1, 3.3), pruga, s * (sirina * 0.5 + 0.05), 0.55, 0);
    dio(g, new THREE.BoxGeometry(0.07, 0.07, 3.7), METAL, s * 0.38, 0.03, 0);
  }
}
const BOB_IZGLED = {
  plavi(g) {
    trupBoba(g, 0x2f7fc1, 0xf4f4f4);
    dio(g, new THREE.ConeGeometry(0.55, 1.0, 10), 0x2f7fc1, 0, 0.36, 2.2, [POLA, 0, 0]).scale.set(0.95, 1, 0.6);
  },
  raketa(g) {
    trupBoba(g, 0xe2382f, 0xffc62e, 0.94);
    dio(g, new THREE.ConeGeometry(0.52, 1.9, 14), 0xffffff, 0, 0.38, 2.65, [POLA, 0, 0]).scale.set(0.92, 1, 0.62);
    dio(g, new THREE.ConeGeometry(0.19, 0.7, 12), 0xffc62e, 0, 0.38, 3.27, [POLA, 0, 0]).scale.set(0.92, 1, 0.66);
    for (const s of [-1, 1]) {
      dio(g, new THREE.BoxGeometry(0.07, 0.75, 0.75), 0xffc62e, s * 0.52, 0.85, -1.45, [0.4, 0, s * -0.3]);
      dio(g, new THREE.CylinderGeometry(0.17, 0.23, 0.5, 12), 0x3a3f48, s * 0.24, 0.38, -1.95, [POLA, 0, 0]);
      dio(g, new THREE.CircleGeometry(0.17, 12), new THREE.MeshBasicMaterial({ color: 0xff9a2e }), s * 0.24, 0.38, -2.21, [0, Math.PI, 0]);
    }
  },
  tuljan(g) {
    const siva = 0x7d8c9c;
    trupBoba(g, siva, 0xd9e2ea, 1.14);
    dio(g, new THREE.SphereGeometry(0.64, 20, 14), siva, 0, 0.44, 1.95).scale.set(0.98, 0.78, 1);
    // njuška, brkovi, oči i peraje
    for (const s of [-1, 1]) {
      dio(g, new THREE.SphereGeometry(0.17, 12, 9), 0xe9eef2, s * 0.13, 0.4, 2.53);
      dio(g, new THREE.SphereGeometry(0.1, 12, 9), 0x16181c, s * 0.29, 0.74, 2.37);
      dio(g, new THREE.SphereGeometry(0.035, 8, 6), 0xffffff, s * 0.26, 0.78, 2.46);
      for (const k of [-1, 0, 1]) dio(g, new THREE.CylinderGeometry(0.009, 0.009, 0.46, 4), 0xffffff, s * 0.42, 0.4 + k * 0.07, 2.58, [0, 0, POLA + s * k * 0.22]);
      dio(g, new THREE.SphereGeometry(0.3, 12, 8), siva, s * 0.72, 0.3, 0.9, [0, s * 0.5, s * -0.3]).scale.set(1, 0.24, 0.62);
      dio(g, new THREE.SphereGeometry(0.34, 12, 8), siva, s * 0.3, 0.45, -1.95, [0.2, s * -0.4, 0]).scale.set(0.62, 0.24, 1.25);
    }
    dio(g, new THREE.SphereGeometry(0.075, 10, 8), 0x16181c, 0, 0.53, 2.64);
  },
};
export function bobMesh(model = '') {
  const g = new THREE.Group();
  BOB_IZGLED[cistoVozilo('bob', model)](g);
  g.userData.razmakIgnore = true;
  return g;
}
