// Oblici odjeće za psa: prsluk koji prati trup, čizmice, kapa i kaciga.
// Prsluk se kroji prema tijelu baš tog psa, pa jednako dobro stoji vitkom Balti i punijem huskiju.
import * as THREE from 'three';

export const OS_Y = 0.66; // visina osi trupa od tla (pas veličine 1)

const OD = -0.3; // prsluk seže od kukova do ramena
const DO = 0.19;

/** Polumjer trupa na presjeku z u smjeru a (0 = leđa, ±π = trbuh). trup: [y, z, sx, sy, sz][], sz < 0 = valjak te duljine. */
export function polumjer(trup, z, a) {
  const dx = Math.sin(a);
  const dy = Math.cos(a);
  let r = 0.12;
  for (const [cy, cz, sx, sy, sz] of trup) {
    const u = (z - cz) / Math.abs(sz);
    if (Math.abs(u) >= 1) continue;
    const k = sz < 0 ? 1 : Math.sqrt(1 - u * u);
    const ex = sx * k;
    const ey = sy * k;
    const oy = OS_Y - cy;
    // zraka iz osi trupa na elipsu presjeka
    const A = (dx / ex) ** 2 + (dy / ey) ** 2;
    const B = (oy * dy) / (ey * ey);
    const C = (oy / ey) ** 2 - 1;
    const D = B * B - A * C;
    if (D > 0) r = Math.max(r, (-B + Math.sqrt(D)) / A);
  }
  return r;
}

/** Komad tkanine na trupu: od z0 do z1 i od kuta a0 do a1, odmaknut od tijela za m. */
export function krpa(trup, z0, z1, a0, a1, m) {
  const nz = Math.max(2, Math.round(Math.abs(z1 - z0) / 0.045));
  const na = Math.max(2, Math.round(Math.abs(a1 - a0) / 0.2));
  const poz = [];
  const uv = []; // slika na tkanini: gore = prema glavi, gledano izvana
  const idx = [];
  for (let i = 0; i <= nz; i++) {
    const z = z0 + ((z1 - z0) * i) / nz;
    for (let j = 0; j <= na; j++) {
      const a = a0 + ((a1 - a0) * j) / na;
      // tkanina je napeta od ramena do kukova: ne uvlači se u svaki pregib
      const t = Math.min(1, Math.max(0, (z - OD) / (DO - OD)));
      const napeto = polumjer(trup, OD, a) * (1 - t) + polumjer(trup, DO, a) * t - 0.03 * Math.sin(Math.PI * t);
      const R = Math.max(polumjer(trup, z, a), napeto) + m;
      poz.push(Math.sin(a) * R, OS_Y + Math.cos(a) * R, z);
      uv.push(1 - j / na, i / nz);
      if (i < nz && j < na) {
        const q = i * (na + 1) + j;
        idx.push(q, q + na + 1, q + 1, q + 1, q + na + 1, q + na + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const RUB = 2.0; // dokle prsluk ide niz bok (radijani od leđa)
/** Dijelovi prsluka: [geometrija, 'tkanina' | 'traka' | 'sjaj' | 'dzep'][] */
export function prsluk(trup, vrsta) {
  const od = OD;
  const kraj = DO;
  const m = 0.064; // iznad krzna
  const v = [
    [krpa(trup, od, kraj, -RUB, RUB, m), 'tkanina'],
    [krpa(trup, od - 0.008, od + 0.024, -RUB, RUB, m + 0.008), 'traka'],
    [krpa(trup, kraj - 0.024, kraj + 0.008, -RUB, RUB, m + 0.008), 'traka'],
    // remen ispod trbuha drži prsluk
    [krpa(trup, -0.1, -0.03, RUB - 0.05, Math.PI * 2 - RUB + 0.05, 0.045), 'dzep'],
  ];
  for (const s of [-1, 1]) {
    const p = (z0, z1, a0, a1, dm, sto) => v.push([krpa(trup, z0, z1, s > 0 ? a0 : -a1, s > 0 ? a1 : -a0, m + dm), sto]);
    p(od, kraj, RUB - 0.13, RUB, 0.008, 'traka');
    if (vrsta === 'vest_pockets') {
      for (const z of [-0.25, 0.0]) {
        p(z, z + 0.15, 1.12, 1.68, 0.024, 'dzep');
        p(z - 0.006, z + 0.156, 1.05, 1.24, 0.032, 'traka');
      }
    } else if (vrsta === 'vest_reflect') p(od, kraj, 1.2, 1.42, 0.01, 'sjaj');
  }
  if (vrsta === 'vest_reflect') v.push([krpa(trup, -0.11, -0.05, -RUB, RUB, m + 0.01), 'sjaj']);
  return v;
}

const S = (g) => { g.computeVertexNormals(); return g; };
let G = null;
/** Zajednička geometrija čizmica, kape i kacige (nacrta se kad prvi put zatreba). */
export function oblici() {
  if (G) return G;
  const prsti = new THREE.SphereGeometry(1, 14, 10);
  prsti.scale(0.106, 0.08, 0.142);
  const krov = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  // šilt: zaobljen i malo savijen prema dolje na bokovima
  const silt = new THREE.CylinderGeometry(0.2, 0.2, 0.022, 20, 1, false, -Math.PI / 2, Math.PI);
  silt.scale(0.92, 1, 1.05);
  const P = silt.attributes.position;
  for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) - P.getX(i) ** 2 * 1.3 - Math.max(0, P.getZ(i)) * 0.12);
  G = {
    prsti,
    cijev: new THREE.CylinderGeometry(0.09, 0.084, 0.13, 14),
    obrub: new THREE.TorusGeometry(0.086, 0.016, 6, 16).rotateX(Math.PI / 2),
    potplat: new THREE.CylinderGeometry(1, 1, 0.024, 16).scale(0.107, 1, 0.144),
    krov,
    silt: S(silt),
    rub: new THREE.TorusGeometry(1, 0.055, 6, 24).rotateX(Math.PI / 2),
    greben: new THREE.TorusGeometry(1, 0.05, 6, 16, Math.PI).rotateY(Math.PI / 2),
    gumb: new THREE.SphereGeometry(0.018, 8, 6),
  };
  return G;
}
