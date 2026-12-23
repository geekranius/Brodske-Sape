// Vlakić: parna lokomotiva i dva otvorena vagona u kojima sjede psi. Svako vozilo je skupina s
// ishodištem na šinama, a prednja strana gleda u +z. Mjere i sjedala vrijede i za server i za sudare.
import * as THREE from 'three';
import { spojiNepomicno, spojiPoMaterijalu } from './spoji.js';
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

/** Ista ploha okrenuta na drugu stranu: spojena mreža crta samo prednje strane. */
function nalicje(geo) {
  const g = geo.clone();
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  const i = g.index.array;
  for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]];
  return g;
}

export function napraviVlak(V) {
  const boja = lam(V.boja);
  const boja2 = lam(V.boja2);
  const crna = lam(0x25282c);
  const siva = lam(0x7d858d);
  const zlato = lam(0xe0aa3a);
  const drvo = lam(0x9a6a3e);
  const bijela = lam(0xffffff);
  const krem = lam(0xfff0d6);
  const svjetlo = lam(0xfff0b8, { emissive: 0xffd070 });
  const zrakaM = new THREE.MeshBasicMaterial({ color: 0xffe9a8, vertexColors: true, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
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
  const oblik = (g, geo, m, x, y, z, rot = null, sjena = true) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    if (rot) o.rotation.set(...rot);
    o.castShadow = sjena;
    g.add(o);
    return o;
  };
  const kotac = (g, r, z) => {
    // osovina s dva kotača, obojenim obručem i žbicama, da se vidi kako se vrti
    const k = new THREE.Group();
    k.userData.giba = true;
    for (const x of [-0.64, 0.64]) {
      valjak(k, r, r, 0.12, crna, x, 0, 0, 0, Math.PI / 2, 20);
      oblik(k, new THREE.TorusGeometry(r * 0.8, 0.035, 6, 20), boja, x * 1.1, 0, 0, [0, Math.PI / 2, 0], false);
      for (const s of [0, 1, 2]) kocka(k, 0.16, r * 1.56, 0.06, zlato, x, 0, 0, s * 1.047);
      valjak(k, 0.09, 0.09, 0.2, zlato, x, 0, 0, 0, Math.PI / 2, 10);
    }
    spojiNepomicno(k);
    k.position.set(0, r, z);
    k.userData.r = r;
    g.add(k);
    kotaci.push(k);
  };
  /** Šapa na boku: jastučić i četiri prsta. */
  const sapa = (g, m, x, y, z, v) => {
    const s = Math.sign(x);
    const tocka = (r, dz, dy) => oblik(g, new THREE.CircleGeometry(r * v, 14), m, x, y + dy * v, z + dz * v, [0, (s * Math.PI) / 2, 0], false);
    tocka(0.13, 0, -0.06);
    for (const [dz, dy] of [[-0.18, 0.07], [-0.065, 0.16], [0.065, 0.16], [0.18, 0.07]]) tocka(0.06, dz, dy);
  };
  const poluge = [];
  const krov = new THREE.Group();
  krov.name = 'krov';
  const noc = [];

  // ---- lokomotiva: ima njušku, uši i osmijeh
  {
    const g = new THREE.Group();
    kocka(g, 1.66, 0.22, 5, crna, 0, 0.74, 0);
    kocka(g, 1.8, 0.07, 3.1, boja2, 0, 0.88, 0.95);
    valjak(g, 0.6, 0.62, 2.7, boja, 0, 1.46, 0.95, Math.PI / 2, 0, 28);
    for (const z of [-0.25, 0.85, 1.75]) oblik(g, new THREE.TorusGeometry(0.62, 0.035, 8, 32), zlato, 0, 1.46, z);
    // lice
    valjak(g, 0.64, 0.64, 0.24, crna, 0, 1.46, 2.28, Math.PI / 2, 0, 28);
    oblik(g, new THREE.SphereGeometry(0.57, 26, 14), krem, 0, 1.46, 2.36).scale.z = 0.3;
    oblik(g, new THREE.SphereGeometry(0.25, 18, 12), krem, 0, 1.32, 2.54).scale.set(1.15, 0.8, 0.8);
    oblik(g, new THREE.SphereGeometry(0.1, 12, 9), crna, 0, 1.42, 2.74).scale.set(1.25, 0.85, 0.8);
    for (const s of [-1, 1]) {
      oblik(g, new THREE.SphereGeometry(0.12, 14, 10), bijela, s * 0.23, 1.62, 2.48, null, false).scale.z = 0.6;
      oblik(g, new THREE.SphereGeometry(0.065, 12, 9), crna, s * 0.215, 1.61, 2.545, null, false).scale.z = 0.5;
      oblik(g, new THREE.SphereGeometry(0.02, 6, 5), bijela, s * 0.195, 1.64, 2.578, null, false);
      oblik(g, new THREE.TorusGeometry(0.085, 0.018, 5, 12, Math.PI), crna, s * 0.085, 1.27, 2.735, [0, 0, Math.PI], false);
      // preklopljene uši
      oblik(g, new THREE.SphereGeometry(0.2, 14, 10), boja2, s * 0.5, 1.98, 2.16, [0.1, 0, s * 0.75]).scale.set(0.62, 1.35, 0.42);
    }
    // dimnjak je nizak i uzak, da strojovođa vidi prugu
    valjak(g, 0.14, 0.17, 0.5, crna, 0, 2.22, 1.72, 0, 0, 16);
    valjak(g, 0.24, 0.15, 0.2, boja2, 0, 2.5, 1.72, 0, 0, 18);
    oblik(g, new THREE.TorusGeometry(0.24, 0.03, 6, 20), zlato, 0, 2.6, 1.72, [Math.PI / 2, 0, 0]);
    // kupola i zvonce
    valjak(g, 0.2, 0.23, 0.14, zlato, 0, 2.08, 0.75, 0, 0, 18);
    oblik(g, new THREE.SphereGeometry(0.2, 16, 9, 0, Math.PI * 2, 0, Math.PI / 2), zlato, 0, 2.15, 0.75);
    for (const s of [-1, 1]) kocka(g, 0.04, 0.3, 0.04, crna, s * 0.14, 2.18, 0.1);
    kocka(g, 0.34, 0.04, 0.05, crna, 0, 2.33, 0.1);
    valjak(g, 0.05, 0.11, 0.16, zlato, 0, 2.23, 0.1, 0, 0, 12);
    // plug, odbojnici i cilindri
    for (let i = -3; i <= 3; i++) kocka(g, 0.1, 0.46, 0.07, boja2, i * 0.23, 0.42, 2.62, -0.45);
    kocka(g, 1.7, 0.1, 0.12, boja, 0, 0.64, 2.56);
    for (const s of [-1, 1]) {
      valjak(g, 0.13, 0.13, 0.2, siva, s * 0.62, 0.8, 2.56, Math.PI / 2);
      valjak(g, 0.17, 0.17, 0.6, boja, s * 0.78, 0.62, 1.95, Math.PI / 2, 0, 16);
      for (const z of [1.66, 2.24]) valjak(g, 0.185, 0.185, 0.05, zlato, s * 0.78, 0.62, z, Math.PI / 2, 0, 16);
      oblik(g, new THREE.CylinderGeometry(0.022, 0.022, 2.3, 6), zlato, s * 0.67, 1.66, 0.85, [Math.PI / 2, 0, 0], false);
    }
    // kabina: niska ograda, a krov na četiri tanka stupa
    kocka(g, 1.8, 0.1, 1.9, drvo, 0, 0.92, -1.5);
    kocka(g, 1.72, 0.7, 0.1, boja, 0, 1.3, -0.6);
    for (const s of [-1, 1]) {
      kocka(g, 0.08, 0.7, 1.85, boja, s * 0.86, 1.3, -1.5);
      valjak(g, 0.055, 0.055, 1.9, zlato, s * 0.86, 1.67, -1.5, Math.PI / 2, 0, 8);
      for (const z of [-0.62, -2.38]) valjak(krov, 0.035, 0.035, 1.12, zlato, s * 0.86, 2.22, z, 0, 0, 8);
    }
    valjak(g, 0.055, 0.055, 1.72, zlato, 0, 1.67, -0.6, 0, Math.PI / 2, 8);
    const luk = (r, w, l, m, y) => {
      const k = Math.asin(w / 2 / r);
      const geo = new THREE.CylinderGeometry(r, r, l, 18, 1, true, -k, k * 2).rotateX(-Math.PI / 2);
      oblik(krov, geo, m, 0, y - r, -1.5);
      oblik(krov, nalicje(geo), krem, 0, y - r - 0.03, -1.5);
    };
    luk(1.6, 2.14, 2.36, boja, 3.12);
    for (const z of [-0.33, -2.67]) {
      const k = Math.asin(1.07 / 1.6);
      oblik(krov, new THREE.TorusGeometry(1.6, 0.045, 6, 18, k * 2), boja2, 0, 1.52, z, [0, 0, Math.PI / 2 - k]);
    }
    // ploča sa satovima i ručicom
    for (const [x, m] of [[-0.42, bijela], [0, zlato], [0.42, bijela]]) valjak(g, 0.12, 0.12, 0.05, m, x, 1.5, -0.68, Math.PI / 2, 0, 16);
    valjak(g, 0.025, 0.025, 0.42, siva, 0.62, 1.62, -0.78, 0.4, 0, 6);
    oblik(g, new THREE.SphereGeometry(0.065, 10, 8), boja2, 0.62, 1.82, -0.7);
    const lampa = oblik(g, new THREE.SphereGeometry(0.13, 14, 9), svjetlo, 0, 2.18, 2.3, null, false);
    lampa.name = 'lampa';
    valjak(g, 0.16, 0.13, 0.2, zlato, 0, 2.18, 2.17, Math.PI / 2, 0, 16);
    // snop svjetla se prema kraju posve izgubi
    const snop = new THREE.CylinderGeometry(0.12, 1.9, 11, 20, 4, true).translate(0, -5.5, 0);
    const sy = snop.attributes.position;
    snop.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: sy.count }, (_, i) => [1, 1, 1, (1 + sy.getY(i) / 11) ** 2]).flat()), 4));
    const zraka = oblik(g, snop, zrakaM, 0, 2.16, 2.35, [-Math.PI / 2 + 0.12, 0, 0], false);
    zraka.visible = false;
    noc.push(zraka);
    for (const z of [-1.5, 0, 1.3]) kotac(g, z === 1.3 ? 0.36 : 0.46, z);
    for (const s of [-1, 1]) {
      const o = kocka(g, 0.06, 0.09, 1.72, siva, s * 0.77, 0.46, -0.75);
      o.userData.giba = true;
      poluge.push(o);
    }
    const ploca = textBoard(V.ime.toUpperCase(), { w: 1.3, h: 0.32, bg: '#2a2018', color: '#ffe08a', size: 90 });
    for (const s of [-1, 1]) oblik(g, new THREE.PlaneGeometry(1.3, 0.32), ploca, s * 0.91, 1.3, -1.5, [0, (s * Math.PI) / 2, 0], false);
    vozila.push(g);
  }
  // ---- vagoni: klupe s jastucima, šape na bokovima i zastavice na uglovima
  for (let i = 1; i < 3; i++) {
    const g = new THREE.Group();
    const m = i === 1 ? boja2 : boja;
    const r = i === 1 ? boja : boja2;
    kocka(g, 1.66, 0.12, 3.9, crna, 0, 0.68, 0);
    kocka(g, 1.8, 0.1, 3.94, drvo, 0, 0.78, 0);
    for (const s of [-1, 1]) {
      kocka(g, 0.08, 0.52, 3.8, m, s * 0.86, 1.07, 0);
      kocka(g, 0.1, 0.1, 3.84, r, s * 0.865, 0.9, 0);
      valjak(g, 0.06, 0.06, 3.86, zlato, s * 0.86, 1.35, 0, Math.PI / 2, 0, 8);
      for (const z of [-1.1, 0, 1.1]) sapa(g, i === 1 ? boja : krem, s * 0.905, 1.13, z, 0.95);
      for (const z of [-1.88, 1.88]) {
        valjak(g, 0.07, 0.07, 0.66, zlato, s * 0.86, 1.1, z, 0, 0, 10);
        oblik(g, new THREE.SphereGeometry(0.1, 12, 9), svjetlo, s * 0.86, 1.52, z, null, false);
      }
    }
    for (const z of [-1.9, 1.9]) {
      kocka(g, 1.72, 0.52, 0.08, m, 0, 1.07, z);
      valjak(g, 0.055, 0.055, 1.72, zlato, 0, 1.35, z, 0, Math.PI / 2, 8);
    }
    for (const z of [0.12, -1.58]) {
      kocka(g, 1.5, 0.44, 0.1, drvo, 0, 1.06, z);
      kocka(g, 1.4, 0.34, 0.06, r, 0, 1.08, z + 0.07);
    }
    for (const z of [0.85, -0.85]) kocka(g, 1.4, 0.05, 0.9, r, 0, 0.84, z);
    kocka(g, 0.16, 0.1, 0.9, siva, 0, 0.62, 2.2);
    // zadnji vagon nosi zastavicu
    if (i === 2) {
      valjak(g, 0.022, 0.022, 1.3, zlato, 0.7, 1.95, -1.88, 0, 0, 6);
      const zastava = new THREE.CircleGeometry(0.34, 3).scale(1, 0.75, 1).rotateY(Math.PI / 2);
      for (const z of [zastava, nalicje(zastava)]) oblik(g, z, boja2, 0.7, 2.36, -2.06, null, false);
    }
    for (const z of [-1.2, 1.2]) kotac(g, 0.34, z);
    vozila.push(g);
  }
  for (const g of vozila) {
    g.name = 'vlakic';
    spojiNepomicno(g);
    spojiPoMaterijalu(g); // svjetiljke i ploče s imenom
    g.visible = false;
  }
  // krov ostaje svoja mreža (tek sada u lokomotivu), da se može maknuti iz pogleda
  spojiNepomicno(krov);
  vozila[0].add(krov);
  return {
    vozila,
    okreni(m) {
      for (const k of kotaci) k.rotation.x += m / k.userData.r;
      // poluga spaja dva velika kotača i kruži s njima
      const a = kotaci[0].rotation.x;
      for (const o of poluge) o.position.set(o.position.x, 0.46 + Math.cos(a) * 0.22, -0.75 + Math.sin(a) * 0.22);
    },
    /** Noću svijetli far. Krov se makne samo onome tko gleda iz kabine. */
    izgled({ mrak, bezKrova }) {
      for (const o of noc) o.visible = mrak;
      krov.visible = !bezKrova;
      if (bezKrova) noc[0].visible = false; // iz kabine bi se snop vidio kao krug preko pruge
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
