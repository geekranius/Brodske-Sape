// Životinje novih krajeva: slavonski podolac, crna svinja i ptice s bara. Jednostavni modeli
// od zaobljenih dijelova, svaki s malim pokretom (rep, glava), bez kostura.
import * as THREE from 'three';
import { lam } from './krajevi-alati.js';

const kugla = new THREE.SphereGeometry(1, 12, 9);
const mats = new Map();
const m = (c) => {
  if (!mats.has(c)) mats.set(c, lam(c));
  return mats.get(c);
};
function dio(g, geo, boja, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, m(boja));
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  o.rotation.set(rx, ry, rz);
  o.castShadow = true;
  g.add(o);
  return o;
}
const noga = new THREE.CylinderGeometry(1, 0.8, 1, 8);
const stozac = new THREE.ConeGeometry(1, 1, 8);

/** Slavonski podolac: sivo govedo dugih rogova. Gleda prema +z. */
export function podolac({ boja = 0xb9b6ae, zvono = false, mjera = 1, faza = 0 } = {}) {
  const g = new THREE.Group();
  const tamno = 0x6f6c66;
  dio(g, kugla, boja, 0, 1.12, 0, 0.5, 0.52, 1.02);
  dio(g, kugla, boja, 0, 1.24, 0.6, 0.44, 0.5, 0.5);
  dio(g, kugla, tamno, 0, 0.92, 0.72, 0.24, 0.36, 0.3);
  for (const [x, z] of [[-0.27, 0.62], [0.27, 0.62], [-0.27, -0.66], [0.27, -0.66]]) {
    dio(g, noga, boja, x, 0.46, z, 0.115, 0.92, 0.115);
    dio(g, noga, 0x2f2a26, x, 0.06, z, 0.12, 0.12, 0.12);
  }
  const glava = new THREE.Group();
  glava.position.set(0, 1.42, 1.02);
  g.add(glava);
  dio(glava, kugla, boja, 0, 0, 0.12, 0.2, 0.23, 0.34);
  dio(glava, kugla, 0x3a3430, 0, -0.1, 0.42, 0.14, 0.12, 0.12);
  for (const s of [-1, 1]) {
    dio(glava, kugla, tamno, s * 0.27, 0.06, -0.02, 0.15, 0.06, 0.08, 0, 0, s * -0.3);
    dio(glava, kugla, 0x14110f, s * 0.165, 0.07, 0.2, 0.035, 0.04, 0.04);
    const rog = dio(glava, new THREE.TorusGeometry(0.34, 0.036, 7, 12, Math.PI * 0.62), 0xe9e0c8, s * 0.12, 0.46, -0.02);
    rog.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI * 0.88;
  }
  if (zvono) dio(glava, stozac, 0xd9a832, 0, -0.42, -0.02, 0.1, 0.18, 0.1);
  const rep = new THREE.Group();
  rep.position.set(0, 1.4, -0.98);
  dio(rep, noga, boja, 0, -0.35, -0.06, 0.035, 0.72, 0.035, 0.12);
  dio(rep, kugla, 0x3a3430, 0, -0.76, -0.1, 0.06, 0.14, 0.06);
  g.add(rep);
  g.scale.setScalar(mjera);
  g.userData.update = (dt, t) => {
    rep.rotation.z = Math.sin(t * 1.6 + faza) * 0.35;
    // paša: glava se polako spušta do trave i vraća
    const k = Math.max(0, Math.sin(t * 0.22 + faza));
    glava.position.y = 1.42 - k * 0.85;
    glava.rotation.x = k * 0.75;
  };
  return g;
}

/** Crna slavonska svinja; prase kad je mjera mala. */
export function crnaSvinja({ mjera = 1, faza = 0 } = {}) {
  const g = new THREE.Group();
  const c = 0x2b2726;
  dio(g, kugla, c, 0, 0.52, 0, 0.32, 0.33, 0.6);
  dio(g, kugla, c, 0, 0.55, 0.52, 0.22, 0.23, 0.26);
  dio(g, new THREE.CylinderGeometry(0.095, 0.11, 0.2, 10), 0x5a4644, 0, 0.49, 0.78, 1, 1, 1, Math.PI / 2);
  for (const s of [-1, 1]) {
    dio(g, stozac, 0x3a3331, s * 0.15, 0.74, 0.56, 0.085, 0.2, 0.04, 0.6, 0, s * -0.5);
    dio(g, kugla, 0xe8e2da, s * 0.12, 0.6, 0.71, 0.028, 0.032, 0.028);
    for (const z of [0.34, -0.36]) dio(g, noga, c, s * 0.18, 0.16, z, 0.075, 0.34, 0.075);
  }
  const rep = dio(g, new THREE.TorusGeometry(0.075, 0.02, 6, 12, 5), c, 0, 0.66, -0.6, 1, 1, 1, 0, Math.PI / 2);
  g.scale.setScalar(mjera);
  g.userData.update = (dt, t) => {
    rep.rotation.z = Math.sin(t * 7 + faza) * 0.4;
    g.rotation.x = Math.max(0, Math.sin(t * 0.6 + faza)) * 0.12;
  };
  return g;
}

/** Ptica s bare: roda, bijela čaplja, siva čaplja, žličarka ili patka. */
export function pticaBare(vrsta, faza = 0) {
  const g = new THREE.Group();
  const V = {
    roda: { tijelo: 0xf6f4ee, krilo: 0x1d1c1b, kljun: 0xd8402a, noge: 0xd8402a, h: 0.62, vrat: 0.42 },
    bijela: { tijelo: 0xffffff, krilo: 0xf4f4f4, kljun: 0xe0b030, noge: 0x2a2a2a, h: 0.58, vrat: 0.55 },
    siva: { tijelo: 0x9aa6b0, krilo: 0x5a6672, kljun: 0xd9a040, noge: 0x8a7a50, h: 0.6, vrat: 0.55 },
    zlicarka: { tijelo: 0xfbf8ee, krilo: 0xf2ecd8, kljun: 0x22201e, noge: 0x22201e, h: 0.5, vrat: 0.38 },
    patka: { tijelo: 0x9a8a72, krilo: 0x6a5a48, kljun: 0xe0b030, noge: 0xe08030, h: 0.1, vrat: 0.14 },
  }[vrsta];
  dio(g, kugla, V.tijelo, 0, V.h + 0.16, 0, 0.17, 0.18, 0.32);
  for (const s of [-1, 1]) {
    dio(g, kugla, V.krilo, s * 0.14, V.h + 0.18, -0.08, 0.05, 0.13, 0.3);
    if (V.h > 0.2) dio(g, noga, V.noge, s * 0.06, V.h / 2, 0, 0.018, V.h, 0.018);
  }
  const vrat = new THREE.Group();
  vrat.position.set(0, V.h + 0.24, 0.24);
  g.add(vrat);
  g.userData.vrat = vrat;
  dio(vrat, noga, V.tijelo, 0, V.vrat / 2, 0.04, 0.05, V.vrat, 0.05, 0.15);
  dio(vrat, kugla, vrsta === 'patka' ? 0x1f6a48 : V.tijelo, 0, V.vrat + 0.05, 0.09, 0.08, 0.085, 0.1);
  if (vrsta === 'zlicarka') {
    dio(vrat, noga, V.kljun, 0, V.vrat + 0.01, 0.28, 0.022, 0.26, 0.022, Math.PI / 2 + 0.15);
    dio(vrat, kugla, V.kljun, 0, V.vrat - 0.02, 0.43, 0.06, 0.018, 0.075);
  } else dio(vrat, stozac, V.kljun, 0, V.vrat + 0.03, vrsta === 'patka' ? 0.2 : 0.3, 0.03, vrsta === 'patka' ? 0.12 : 0.32, 0.025, Math.PI / 2 + 0.1);
  for (const s of [-1, 1]) dio(vrat, kugla, 0x14110f, s * 0.065, V.vrat + 0.07, 0.13, 0.014, 0.014, 0.014);
  g.userData.update = (dt, t) => {
    const k = Math.max(0, Math.sin(t * 0.35 + faza) - 0.55) * 2.2;
    vrat.rotation.x = k * 1.5;
    vrat.rotation.y = Math.sin(t * 0.5 + faza * 2) * 0.35 * (1 - Math.min(1, k));
  };
  return g;
}
