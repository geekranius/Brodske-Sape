// Izgled vozila za utrke. Svako vozilo iz garaže (vozila-podaci.js) ima svoju funkciju u IZGLED[vrsta][id].
// Vozilo gleda prema +z, kotači su na y = 0, a boja je boja igrača: po njoj ga se nađe na stazi i na karti.
// Funkcija gradi u `A` (dio, kotac, volani…) i vraća { sjedalo: { y, z }, plamen, mjehur, pedale }.
import * as THREE from 'three';
import { TRKALISTE } from './utrke-staze.js';
import { cistoVozilo } from './vozila-podaci.js';
import { spojiNepomicno } from './spoji.js';
import { vozilo } from './cuda-modeli.js';
import { buggy } from './utrke-buggy-modeli.js';

const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
export const BOJE_VOZILA = [0xe8413a, 0x2f7fe0, 0xf2b632, 0x3fae5a, 0x9a5fd0, 0xff8a3d, 0x2fb8b0, 0xf07ab0];

// ------------------------------------------------------------------ zajednički dijelovi
const pola = Math.PI / 2;
/** Dva oka s crnim zjenicama, okrenuta naprijed. */
function oci({ dio, krem, crna }, x, y, z, r) {
  for (const s of [-1, 1]) {
    dio(new THREE.SphereGeometry(r, 12, 9), krem, s * x, y, z);
    dio(new THREE.SphereGeometry(r * 0.52, 8, 6), crna, s * x, y + r * 0.3, z + r * 0.76);
  }
}
/** Četiri kotača (prednji skreću) i volan ispred psa. */
function podvozje({ skupina, kotac, volani, tijelo, dio, crna }, { sprijeda, straga, volan, naplatak }) {
  const [x1, r1, s1, z1] = sprijeda;
  const [x2, r2, s2, z2] = straga;
  for (const s of [-1, 1]) {
    const p = skupina(tijelo, s * x1, r1, z1);
    p.userData.volan = 0.5;
    p.userData.okomito = true;
    volani.push(p);
    kotac(p, 0, 0, 0, r1, s1, { naplatak });
    kotac(tijelo, s * x2, r2, z2, r2, s2, { naplatak });
  }
  const v = skupina(tijelo, 0, volan[0], volan[1]);
  dio(new THREE.TorusGeometry(0.19, 0.035, 8, 18), crna, 0, 0, 0, [-0.7, 0, 0], v);
  v.userData.volan = 1;
  volani.push(v);
}
/** Cijev od točke do točke. */
function cijev({ dio, mb, tijelo }, a, b, r = 0.035, m = mb, p = tijelo) {
  const od = new THREE.Vector3(...a);
  const d = new THREE.Vector3(...b);
  const o = dio(new THREE.CylinderGeometry(r, r, od.distanceTo(d), 7), m, 0, 0, 0, null, p);
  o.position.copy(od).add(d).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.sub(od).normalize());
}
/** Prednja vilica s volanom na dva kotača; sve u njoj skreće. */
function vilica({ skupina, volani, tijelo }, y, z, volan) {
  const p = skupina(tijelo, 0, y, z);
  p.userData.volan = volan;
  p.userData.okomito = true;
  volani.push(p);
  return p;
}

// ------------------------------------------------------------------ auti
const auto = {
  sapko(A) {
    const { dio, mb, tam, crna, siva, krem } = A;
    dio(new THREE.BoxGeometry(1.15, 0.2, 2.1), tam, 0, 0.3, 0);
    dio(new THREE.CapsuleGeometry(0.42, 0.7, 6, 14), mb, 0, 0.42, 0.95, [pola, 0, 0]).scale.set(1.15, 1, 0.62);
    // njuška sprijeda: nos i dva oka, uši na vrhu
    dio(new THREE.SphereGeometry(0.13, 12, 9), crna, 0, 0.5, 1.72);
    oci({ dio, krem, crna }, 0.2, 0.66, 1.3, 0.12);
    for (const s of [-1, 1]) {
      dio(new THREE.CapsuleGeometry(0.24, 1.1, 5, 12), mb, s * 0.68, 0.42, -0.15, [pola, 0, 0]);
      dio(new THREE.SphereGeometry(0.15, 10, 8), tam, s * 0.36, 0.72, 0.98).scale.set(0.6, 1, 0.35);
      dio(new THREE.CylinderGeometry(0.07, 0.09, 0.5, 8), siva, s * 0.25, 0.55, -1.2, [pola - 0.3, 0, 0]);
      dio(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6), crna, s * 0.45, 0.8, -1.0);
    }
    dio(new THREE.BoxGeometry(1.0, 0.62, 0.16), tam, 0, 0.66, -0.74, [-0.2, 0, 0]);
    dio(new THREE.BoxGeometry(1.5, 0.07, 0.36), mb, 0, 1.06, -1.05);
    podvozje(A, { sprijeda: [0.78, 0.3, 0.3, 0.82], straga: [0.8, 0.35, 0.38, -0.82], volan: [0.78, 0.36] });
    return { sjedalo: { y: 0.34, z: -0.28 }, plamen: [[-0.25, 0.52, -1.75], [0.25, 0.52, -1.75]] };
  },
  munja(A) {
    const { dio, mb, tam, crna, siva, krem } = A;
    const zuta = lam(0xffd23f);
    dio(new THREE.BoxGeometry(0.86, 0.16, 2.9), tam, 0, 0.24, 0.05);
    // dugi šiljasti nos s prednjim krilom
    dio(new THREE.CylinderGeometry(0.1, 0.42, 1.7, 14), mb, 0, 0.36, 1.45, [pola, 0, 0]).scale.set(1, 1, 0.6);
    dio(new THREE.BoxGeometry(1.75, 0.05, 0.36), mb, 0, 0.2, 2.15);
    dio(new THREE.SphereGeometry(0.1, 10, 8), crna, 0, 0.36, 2.3);
    oci(A, 0.15, 0.56, 1.0, 0.09);
    for (const s of [-1, 1]) {
      dio(new THREE.BoxGeometry(0.05, 0.2, 0.42), zuta, s * 0.87, 0.26, 2.15);
      dio(new THREE.BoxGeometry(0.34, 0.3, 1.25), mb, s * 0.56, 0.38, -0.25);
      // munja na boku
      dio(new THREE.BoxGeometry(0.03, 0.09, 0.5), zuta, s * 0.74, 0.46, 0.0, [0.5, 0, 0]);
      dio(new THREE.BoxGeometry(0.03, 0.09, 0.5), zuta, s * 0.74, 0.36, -0.36, [0.5, 0, 0]);
      dio(new THREE.BoxGeometry(0.06, 0.62, 0.3), tam, s * 0.42, 0.78, -1.42);
      dio(new THREE.BoxGeometry(0.05, 0.3, 0.55), zuta, s * 0.92, 1.12, -1.45);
    }
    dio(new THREE.BoxGeometry(1.85, 0.07, 0.5), mb, 0, 1.12, -1.45, [0.14, 0, 0]);
    dio(new THREE.BoxGeometry(0.7, 0.56, 0.12), tam, 0, 0.62, -0.82, [-0.35, 0, 0]);
    dio(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 12), siva, 0, 0.42, -1.55, [pola, 0, 0]);
    podvozje(A, { sprijeda: [0.82, 0.3, 0.26, 1.15], straga: [0.84, 0.38, 0.46, -1.1], volan: [0.66, 0.34], naplatak: krem });
    return { sjedalo: { y: 0.26, z: -0.3 }, plamen: [[0, 0.42, -2.2]], mjehur: 2 };
  },
  buba(A) {
    const { dio, mb, crna, krem } = A;
    dio(new THREE.SphereGeometry(0.95, 20, 12), mb, 0, 0.36, -0.12).scale.set(0.95, 0.42, 1.12);
    dio(new THREE.TorusGeometry(0.93, 0.07, 8, 26), crna, 0, 0.32, -0.12, [pola, 0, 0]).scale.set(0.96, 1.13, 1);
    // glava s očima i ticalima
    dio(new THREE.SphereGeometry(0.46, 16, 12), crna, 0, 0.5, 1.02).scale.set(1.05, 0.85, 0.8);
    for (const s of [-1, 1]) {
      dio(new THREE.SphereGeometry(0.16, 12, 9), krem, s * 0.2, 0.66, 1.3);
      dio(new THREE.SphereGeometry(0.08, 8, 6), crna, s * 0.2, 0.7, 1.43);
      cijev(A, [s * 0.16, 0.85, 1.0], [s * 0.34, 1.18, 1.2], 0.025, crna);
      dio(new THREE.SphereGeometry(0.075, 8, 6), mb, s * 0.34, 1.2, 1.22);
      // krila otvorena sa strane, s točkama
      dio(new THREE.SphereGeometry(0.62, 16, 10), mb, s * 0.55, 0.72, -0.72, [0.25, s * 0.35, -s * 0.55]).scale.set(0.42, 0.62, 1);
      for (const [y, z, r] of [[0.92, -0.42, 0.12], [0.8, -0.84, 0.14]]) dio(new THREE.SphereGeometry(r, 10, 8), crna, s * 0.8, y, z).scale.set(0.35, 1, 1);
      dio(new THREE.SphereGeometry(0.13, 10, 8), crna, s * 0.55, 0.6, 0.45).scale.set(1, 0.4, 1);
    }
    podvozje(A, { sprijeda: [0.74, 0.26, 0.26, 0.62], straga: [0.76, 0.28, 0.3, -0.75], volan: [0.88, 0.4] });
    return { sjedalo: { y: 0.42, z: -0.2 }, plamen: [[0, 0.42, -1.6]], mjehur: 1.55 };
  },
  medo(A) {
    const { dio, mb, tam, crna, siva, krem } = A;
    dio(new THREE.BoxGeometry(0.9, 0.16, 2.3), crna, 0, 0.62, 0);
    dio(new THREE.BoxGeometry(1.2, 0.34, 2.2), mb, 0, 0.82, 0);
    dio(new THREE.BoxGeometry(1.12, 0.3, 0.85), mb, 0, 1.08, 0.78);
    // medvjeđa njuška i uši
    dio(new THREE.SphereGeometry(0.3, 14, 10), krem, 0, 0.98, 1.2).scale.set(1.2, 0.8, 0.7);
    dio(new THREE.SphereGeometry(0.11, 10, 8), crna, 0, 1.08, 1.42);
    oci(A, 0.32, 1.28, 1.16, 0.1);
    for (const s of [-1, 1]) {
      dio(new THREE.SphereGeometry(0.2, 12, 9), mb, s * 0.45, 1.32, 0.86).scale.set(1, 1, 0.5);
      dio(new THREE.SphereGeometry(0.11, 10, 8), krem, s * 0.45, 1.32, 0.95).scale.set(1, 1, 0.4);
      dio(new THREE.BoxGeometry(0.42, 0.08, 0.95), tam, s * 0.86, 1.2, 0.9);
      dio(new THREE.BoxGeometry(0.46, 0.08, 1.05), tam, s * 0.88, 1.24, -0.9);
      dio(new THREE.CylinderGeometry(0.07, 0.07, 0.95, 9), siva, s * 0.52, 1.4, -1.02);
      cijev(A, [s * 0.6, 0.98, -0.82], [s * 0.5, 1.75, -0.86], 0.05, siva);
    }
    cijev(A, [-0.5, 1.75, -0.86], [0.5, 1.75, -0.86], 0.05, siva);
    dio(new THREE.BoxGeometry(1.3, 0.16, 0.14), siva, 0, 0.74, 1.24);
    podvozje(A, { sprijeda: [0.9, 0.54, 0.46, 0.9], straga: [0.92, 0.56, 0.52, -0.9], volan: [1.3, 0.36] });
    return { sjedalo: { y: 0.9, z: -0.3 }, plamen: [[-0.3, 0.8, -1.55], [0.3, 0.8, -1.55]], mjehur: 2 };
  },
};

// ------------------------------------------------------------------ motori
/** Ono što svaki motor ima: kotače, vilicu, ručke, motor i sjedalo. */
function motorOsnova(A, { r = 0.42, sir = [0.18, 0.24], z = [0.78, -0.78], dize = 0, rucke = 0.88 }) {
  const { dio, kotac, tijelo, crna, siva } = A;
  const p = vilica(A, r, z[0], 0.4);
  kotac(p, 0, 0, 0, r, sir[0]);
  kotac(tijelo, 0, r, z[1], r, sir[1]);
  for (const s of [-1, 1]) {
    dio(new THREE.CylinderGeometry(0.035, 0.035, 0.95 + dize, 7), siva, s * 0.14, 0.42 + dize / 2, -0.12, [-0.35, 0, 0], p);
    dio(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 7), crna, s * 0.4, rucke + dize, -0.3, [0, 0, pola], p);
    dio(new THREE.BoxGeometry(0.05, 0.07, 0.8), siva, s * 0.17, 0.46 + dize * 0.4, -0.5, [dize * 0.6, 0, 0]);
  }
  dio(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 7), siva, 0, rucke + dize, -0.3, [0, 0, pola], p);
  dio(new THREE.BoxGeometry(0.3, 0.36, 0.5), siva, 0, 0.5 + dize, 0.02);
  return p;
}
const motor = {
  kros(A) {
    const { dio, mb, crna, siva, krem } = A;
    const p = motorOsnova(A, {});
    dio(new THREE.BoxGeometry(0.26, 0.05, 0.7), mb, 0, 0.5, 0.02, [0.12, 0, 0], p); // blatobran
    dio(new THREE.BoxGeometry(0.3, 0.34, 0.05), krem, 0, 0.78, 0, [-0.3, 0, 0], p);
    dio(new THREE.CapsuleGeometry(0.2, 0.36, 5, 12), mb, 0, 0.86, 0.22, [pola - 0.25, 0, 0]);
    dio(new THREE.BoxGeometry(0.34, 0.14, 0.95), crna, 0, 0.78, -0.42);
    dio(new THREE.BoxGeometry(0.28, 0.05, 0.6), mb, 0, 0.86, -1.05, [0.25, 0, 0]);
    dio(new THREE.CylinderGeometry(0.07, 0.05, 0.9, 8), siva, 0.24, 0.52, -0.6, [pola - 0.2, 0, 0]);
    return { sjedalo: { y: 0.62, z: -0.28 } };
  },
  zmaj(A) {
    const { dio, mb, tam, crna, siva } = A;
    const nar = lam(0xff8a2a);
    const zuta = lam(0xffd23f);
    const p = motorOsnova(A, { r: 0.38, sir: [0.2, 0.32], z: [0.86, -0.8], rucke: 0.78 });
    // oklop sprijeda sa staklom i svjetlima
    dio(new THREE.SphereGeometry(0.34, 16, 12), mb, 0, 0.72, 0.62).scale.set(0.9, 0.95, 1.5);
    dio(new THREE.BoxGeometry(0.34, 0.3, 0.05), lam(0x9fd8ff), 0, 1.04, 0.62, [-0.75, 0, 0]);
    for (const s of [-1, 1]) {
      dio(new THREE.SphereGeometry(0.07, 8, 6), zuta, s * 0.15, 0.78, 1.06);
      dio(new THREE.BoxGeometry(0.05, 0.42, 0.95), mb, s * 0.27, 0.52, 0.2, [0.12, 0, 0]);
      // plamen na boku
      for (const [y, z, q] of [[0.6, 0.35, 0.34], [0.5, 0.12, 0.44], [0.4, 0.3, 0.34]]) dio(new THREE.ConeGeometry(0.06, q, 6), y === 0.5 ? zuta : nar, s * 0.3, y, z, [-pola, 0, 0]);
      dio(new THREE.CylinderGeometry(0.09, 0.06, 1.0, 10), siva, s * 0.24, 0.5, -0.72, [pola - 0.28, 0, 0]);
    }
    dio(new THREE.BoxGeometry(0.22, 0.04, 0.5), tam, 0, 0.44, 0, null, p);
    dio(new THREE.BoxGeometry(0.34, 0.12, 0.7), crna, 0, 0.68, -0.36);
    dio(new THREE.ConeGeometry(0.2, 0.75, 10), mb, 0, 0.84, -0.98, [-pola + 0.35, 0, 0]);
    return { sjedalo: { y: 0.54, z: -0.32 }, plamen: [[-0.24, 0.62, -1.6], [0.24, 0.62, -1.6]] };
  },
  skakavac(A) {
    const { dio, mb, crna, siva, krem } = A;
    const zelena = lam(0x9be04a);
    const p = motorOsnova(A, { r: 0.44, sir: [0.13, 0.18], z: [0.86, -0.84], dize: 0.18 });
    // dugi kljun iznad kotača, oči i ticala skakavca
    dio(new THREE.BoxGeometry(0.2, 0.05, 1.0), zelena, 0, 0.68, 0.16, [0.2, 0, 0], p);
    dio(new THREE.BoxGeometry(0.26, 0.36, 0.05), krem, 0, 0.96, -0.02, [-0.3, 0, 0], p);
    for (const s of [-1, 1]) {
      dio(new THREE.SphereGeometry(0.1, 10, 8), zelena, s * 0.15, 1.12, 0.02, null, p);
      dio(new THREE.SphereGeometry(0.05, 8, 6), crna, s * 0.17, 1.13, 0.1, null, p);
      cijev(A, [s * 0.1, 1.2, 0], [s * 0.26, 1.5, -0.24], 0.015, crna, p);
      // duge stražnje noge: opruge
      cijev(A, [s * 0.22, 0.86, -0.3], [s * 0.26, 1.02, -0.86], 0.05, zelena);
      cijev(A, [s * 0.26, 1.02, -0.86], [s * 0.2, 0.44, -0.84], 0.04, zelena);
    }
    dio(new THREE.CapsuleGeometry(0.15, 0.4, 5, 12), mb, 0, 1.0, 0.2, [pola - 0.3, 0, 0]);
    dio(new THREE.BoxGeometry(0.26, 0.12, 1.0), crna, 0, 0.94, -0.4);
    dio(new THREE.BoxGeometry(0.22, 0.05, 0.8), mb, 0, 1.06, -1.12, [0.4, 0, 0]);
    dio(new THREE.CylinderGeometry(0.06, 0.04, 0.8, 8), siva, 0.22, 0.76, -0.7, [pola - 0.35, 0, 0]);
    return { sjedalo: { y: 0.78, z: -0.3 }, plamen: [[0, 0.7, -1.75]], mjehur: 1.8 };
  },
  tegljac(A) {
    const { dio, mb, tam, crna, siva, krem } = A;
    const p = motorOsnova(A, { r: 0.46, sir: [0.34, 0.44], z: [0.88, -0.84], rucke: 0.94 });
    // glava bizona s rogovima
    dio(new THREE.SphereGeometry(0.27, 14, 10), tam, 0, 0.88, 0.02, null, p).scale.set(1, 1, 0.8);
    dio(new THREE.SphereGeometry(0.15, 10, 8), krem, 0, 0.78, 0.2, null, p);
    for (const s of [-1, 1]) {
      dio(new THREE.SphereGeometry(0.05, 8, 6), crna, s * 0.12, 0.94, 0.2, null, p);
      cijev(A, [s * 0.2, 0.98, 0], [s * 0.46, 1.06, 0], 0.055, krem, p);
      cijev(A, [s * 0.46, 1.06, 0], [s * 0.52, 1.32, 0.02], 0.04, krem, p);
      dio(new THREE.BoxGeometry(0.2, 0.4, 0.62), tam, s * 0.36, 0.72, -0.86); // bisage
      dio(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 9), siva, s * 0.26, 0.36, -0.5, [pola - 0.05, 0, 0]);
    }
    dio(new THREE.BoxGeometry(0.42, 0.06, 0.8), mb, 0, 0.54, 0, null, p);
    dio(new THREE.CapsuleGeometry(0.29, 0.42, 6, 14), mb, 0, 0.88, 0.22, [pola - 0.12, 0, 0]);
    dio(new THREE.BoxGeometry(0.48, 0.16, 0.8), crna, 0, 0.76, -0.4);
    dio(new THREE.BoxGeometry(0.46, 0.07, 0.9), mb, 0, 0.98, -0.96, [0.1, 0, 0]);
    return { sjedalo: { y: 0.64, z: -0.3 }, plamen: [[-0.26, 0.4, -1.55], [0.26, 0.4, -1.55]], mjehur: 1.8 };
  },
};

// ------------------------------------------------------------------ bicikli
/** Okvir, kotači, vilica i pedale. t: visina pogona, sjedala i glave okvira. */
function biciklOsnova(A, { r = 0.42, z = [0.66, -0.62], pogon = 0.4, sic = 0.84, glava = 0.86, debljina = 0.035, gume = 0, rucke = 0.64, sirina = 0.3, visina = 0.56 }) {
  const { dio, kotac, skupina, tijelo, crna, siva, mb } = A;
  const p = vilica(A, r, z[0], 0.45);
  const o = gume ? {} : { zbice: true };
  kotac(p, 0, 0, 0, r, gume, o);
  kotac(tijelo, 0, r, z[1], r, gume, o);
  const [G, P, S, K] = [[0, glava, z[0] - 0.2], [0, pogon, -0.02], [0, sic, -0.26], [0, r, z[1]]];
  for (const [a, b] of [[K, P], [P, G], [P, S], [S, K], [[0, sic - 0.04, -0.22], [0, glava + 0.03, z[0] - 0.22]]]) cijev(A, a, b, debljina, mb);
  for (const s of [-1, 1]) cijev(A, [s * (0.07 + gume / 2), 0, 0], [s * 0.07, visina, -0.2], 0.028, siva, p);
  cijev(A, [-sirina, rucke, -0.2], [sirina, rucke, -0.2], 0.03, crna, p);
  dio(new THREE.BoxGeometry(0.3, 0.1, 0.42), crna, 0, sic, -0.32);
  const pedale = skupina(tijelo, 0, pogon, -0.02);
  dio(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 14), siva, 0.07, 0, 0, [0, 0, pola], pedale);
  for (const s of [-1, 1]) {
    dio(new THREE.BoxGeometry(0.03, 0.2, 0.04), siva, s * 0.11, s * 0.1, 0, null, pedale);
    dio(new THREE.BoxGeometry(0.14, 0.03, 0.1), crna, s * 0.18, s * 0.2, 0, null, pedale);
  }
  return { p, pedale };
}
const bicikl = {
  gradski(A) {
    const { p, pedale } = biciklOsnova(A, {});
    // košarica s kosti i blatobrani
    A.dio(new THREE.BoxGeometry(0.42, 0.26, 0.28), lam(0xc99a5a), 0, 0.56, 0.12, null, p);
    A.dio(new THREE.CapsuleGeometry(0.04, 0.24, 4, 8), A.krem, 0, 0.72, 0.12, [0, 0, pola], p);
    A.dio(new THREE.BoxGeometry(0.12, 0.03, 0.5), A.tam, 0, 0.88, -0.7, [-0.15, 0, 0]);
    return { sjedalo: { y: 0.66, z: -0.3 }, pedale };
  },
  cestovni(A) {
    const { dio, mb, crna, krem, tijelo } = A;
    const { p, pedale } = biciklOsnova(A, { r: 0.45, z: [0.74, -0.66], sic: 0.94, glava: 0.86, debljina: 0.028, rucke: 0.58, sirina: 0.24 });
    // spušteni volan, puni stražnji kotač i broj
    for (const s of [-1, 1]) {
      cijev(A, [s * 0.24, 0.58, -0.2], [s * 0.24, 0.54, 0.06], 0.03, crna, p);
      cijev(A, [s * 0.24, 0.54, 0.06], [s * 0.24, 0.36, -0.06], 0.03, crna, p);
      dio(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 8), krem, s * 0.0, 0.6 + s * 0.06, 0.18, [-0.6, 0, 0], tijelo);
    }
    dio(new THREE.CylinderGeometry(0.41, 0.41, 0.05, 26), mb, 0, 0.45, -0.66, [0, 0, pola]);
    dio(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 20), krem, 0, 0.45, -0.66, [0, 0, pola]);
    return { sjedalo: { y: 0.74, z: -0.32 }, pedale };
  },
  brdski(A) {
    const { dio, mb, tam, crna } = A;
    const zuta = lam(0xffd23f);
    const { p, pedale } = biciklOsnova(A, { r: 0.45, z: [0.74, -0.68], pogon: 0.46, sic: 0.88, glava: 0.96, debljina: 0.055, gume: 0.17, rucke: 0.74, sirina: 0.42, visina: 0.66 });
    for (const s of [-1, 1]) {
      dio(new THREE.CylinderGeometry(0.055, 0.055, 0.32, 9), zuta, s * 0.15, 0.24, -0.08, [-0.3, 0, 0], p); // amortizeri
      dio(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 8), zuta, s * 0.4, 0.74, -0.2, [0, 0, pola], p);
    }
    dio(new THREE.BoxGeometry(0.2, 0.04, 0.62), mb, 0, 0.52, 0.02, [0.1, 0, 0], p);
    dio(new THREE.BoxGeometry(0.2, 0.04, 0.6), mb, 0, 1.0, -0.86, [0.25, 0, 0]);
    dio(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 10), zuta, 0, 0.7, -0.4, [0.9, 0, 0]);
    dio(new THREE.BoxGeometry(0.12, 0.2, 0.3), tam, 0, 0.66, 0.16);
    dio(new THREE.SphereGeometry(0.08, 10, 8), crna, 0, 0.74, -0.06, null, p);
    return { sjedalo: { y: 0.7, z: -0.32 }, pedale };
  },
  bmx(A) {
    const { dio, siva, krem } = A;
    const { p, pedale } = biciklOsnova(A, { r: 0.31, z: [0.56, -0.52], pogon: 0.34, sic: 0.66, glava: 0.72, debljina: 0.045, gume: 0.12, rucke: 0.86, sirina: 0.4, visina: 0.5 });
    for (const s of [-1, 1]) {
      cijev(A, [s * 0.08, 0.5, -0.2], [s * 0.26, 0.86, -0.2], 0.026, siva, p);
      cijev(A, [s * 0.08, 0, 0], [s * 0.3, 0, 0], 0.035, siva, p); // nogari na osovinama
      cijev(A, [s * 0.08, 0.31, -0.52], [s * 0.3, 0.31, -0.52], 0.035, siva);
    }
    cijev(A, [-0.2, 0.74, -0.2], [0.2, 0.74, -0.2], 0.024, siva, p);
    dio(new THREE.BoxGeometry(0.34, 0.26, 0.04), krem, 0, 0.7, -0.12, [-0.15, 0, 0], p); // pločica s brojem
    dio(new THREE.SphereGeometry(0.07, 8, 6), A.mb, 0, 0.7, -0.09, null, p);
    return { sjedalo: { y: 0.48, z: -0.28 }, pedale, mjehur: 1.5 };
  },
};
export const IZGLED = { auto, motor, bicikl, buggy };

// ------------------------------------------------------------------ vozilo
/** Vozilo okrenuto prema +z, kotači na y = 0. userData: sjedalo, osvjezi(dt, b) i pokazi(b). */
export function napraviVozilo(vrsta, boja, model = '') {
  const id = cistoVozilo(vrsta, model);
  const root = new THREE.Group();
  const tijelo = new THREE.Group(); // naginje se u zavoju
  root.add(tijelo);
  const kotaci = [];
  const volani = [];
  const crna = lam(0x24262b);
  const siva = lam(0xaeb4bb);
  const mb = lam(boja);
  const tam = lam(new THREE.Color(boja).multiplyScalar(0.62).getHex());
  const krem = lam(0xfff0d6);
  const dio = (geo, m, x, y, z, rot = null, p = tijelo) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    if (rot) o.rotation.set(...rot);
    o.castShadow = true;
    o.userData.bezKrosnje = true;
    p.add(o);
    return o;
  };
  const skupina = (p, x, y, z) => {
    const o = new THREE.Group();
    o.position.set(x, y, z);
    o.userData.giba = true;
    p.add(o);
    return o;
  };
  const kotac = (p, x, y, z, r, sir, { zbice = false, naplatak = mb } = {}) => {
    const k = skupina(p, x, y, z);
    k.userData.r = r;
    if (zbice) {
      dio(new THREE.TorusGeometry(r - 0.03, 0.04, 8, 28), crna, 0, 0, 0, [0, Math.PI / 2, 0], k);
      for (let i = 0; i < 5; i++) dio(new THREE.BoxGeometry(0.015, r * 1.9, 0.015), siva, 0, 0, 0, [(i * Math.PI) / 5, 0, 0], k);
      dio(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), siva, 0, 0, 0, [0, 0, Math.PI / 2], k);
    } else {
      dio(new THREE.CylinderGeometry(r, r, sir, 18), crna, 0, 0, 0, [0, 0, Math.PI / 2], k);
      dio(new THREE.CylinderGeometry(r * 0.55, r * 0.55, sir + 0.03, 12), krem, 0, 0, 0, [0, 0, Math.PI / 2], k);
      for (let i = 0; i < 3; i++) dio(new THREE.BoxGeometry(sir + 0.05, r * 1, r * 0.16), naplatak, 0, 0, 0, [(i * Math.PI) / 3, 0, 0], k);
    }
    spojiNepomicno(k);
    kotaci.push(k);
    return k;
  };
  let mjehurR = 1.7;
  let plamenovi = [[0, 0.52, -1.75]];
  const A = { dio, skupina, kotac, volani, kotaci, tijelo, mb, tam, crna, siva, krem, boja };
  const izgled = (IZGLED[vrsta]?.[id] || IZGLED.auto.sapko)(A);
  const { sjedalo, pedale = null } = izgled;
  plamenovi = izgled.plamen || plamenovi;
  mjehurR = izgled.mjehur || mjehurR;
  if (pedale) spojiNepomicno(pedale);
  for (const v of volani) spojiNepomicno(v);
  spojiNepomicno(tijelo);
  // mjehurić štita, iskre i plamen turba
  const mjehur = new THREE.Mesh(new THREE.SphereGeometry(mjehurR, 20, 14), new THREE.MeshBasicMaterial({ color: 0xaee8ff, transparent: true, opacity: 0.28, depthWrite: false }));
  mjehur.position.y = 0.95;
  mjehur.visible = false;
  mjehur.userData.bezKrosnje = true;
  const plamen = new THREE.Group();
  for (const [px, py, pz] of plamenovi) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.95, 9), new THREE.MeshBasicMaterial({ color: 0xffa52e, transparent: true, opacity: 0.9 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(px, py, pz);
    plamen.add(m);
  }
  plamen.visible = false;
  root.add(mjehur, plamen);
  root.name = `vozilo ${vrsta} ${id}`;
  const naDvaKotaca = kotaci.length === 2;
  root.userData.razmakIgnore = true;
  root.userData.giba = true;
  let okret = 0;
  let nagnut = 0;
  let zanos = 0;
  Object.assign(root.userData, {
    sjedalo,
    tijelo,
    /** b: { x, y, z, h, v, volan, nagib, klizi, vrti, turbo, stit } lokalno na trkalištu. Vraća kut psa. */
    osvjezi(dt, b, t) {
      const m = Math.min(1, dt * 9);
      nagnut += ((!naDvaKotaca ? b.volan * 0.07 : -b.volan * Math.min(1, b.v / 10) * 0.42) - nagnut) * m;
      zanos += ((b.klizi || 0) * 0.42 - zanos) * m;
      const vrtnja = b.vrti > 0 ? (0.95 - b.vrti) * Math.PI * 4.2 : 0;
      root.position.set(b.x + TRKALISTE.x, b.y + TRKALISTE.y + 0.08, b.z + TRKALISTE.z);
      root.rotation.set(-(b.nagib || 0), b.h + zanos + vrtnja, b.bok || 0, 'YXZ');
      tijelo.rotation.z = nagnut;
      tijelo.position.y = b.v > 3 && !b.zrak ? Math.sin(t * 34) * (b.trava ? 0.035 : 0.008) : 0;
      okret += b.v * dt;
      for (const k of kotaci) k.rotation.x = okret / k.userData.r;
      for (const v of volani) {
        if (v.userData.okomito) v.rotation.y = b.volan * v.userData.volan;
        else v.rotation.z = -b.volan * v.userData.volan;
      }
      if (pedale) pedale.rotation.x = okret * 1.1;
      mjehur.visible = b.stit > 0 && (b.stit > 2 || Math.sin(t * 16) > 0);
      plamen.visible = b.turbo > 0;
      plamen.scale.setScalar(0.8 + Math.sin(t * 50) * 0.25);
      return b.h + zanos + vrtnja;
    },
    dispose() {
      root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
      root.removeFromParent();
    },
  });
  return vozilo(root);
}

