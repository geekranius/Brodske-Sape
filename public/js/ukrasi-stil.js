// Modeli ukrasa u stilovima (za kujice, za mužjake, za sve). Svaki pas smije nositi svaki.
// gradi(g, i, b, pas): i = koja noga ili uho, b = odabrana boja, pas = dijelovi psa.
// Prostor je isti kao u ukrasi-podrska.js; uho ima korijen u ishodištu, a vrh na y 0,22.
import * as THREE from 'three';
import {
  cijev, cvijet, dodaj, dvo, geo, grupa, krila, krug, kruzi, kugla, kupola, kutija, luk, masna, mat, matSlika, naVratu, niz, obruc, oblik, okoVrata, okt, PI, rast, remenje,
  sjaj, srce, srebro, staklo, stozac, sv, t0, valjak, VRAT, zivo, zlato, zvijezda,
} from './ukrasi-alati.js';
import { slikaKocke } from './ukrasi-slike.js';

export const tamnije = (b, k = 0.55) => new THREE.Color(b).multiplyScalar(k).getHex();
export const svjetlije = (b, k = 0.5) => new THREE.Color(b).lerp(new THREE.Color(0xffffff), k).getHex();
const CRNO = 0x1f1c24;
const BIJELO = 0xffffff;
const kapsula = (r, h) => geo(`kap${r}|${h}`, () => new THREE.CapsuleGeometry(r, h, 5, 12));
const latica = (g, m, x, y, z, l, s, a) => rast(dodaj(g, kugla(0.5), m, x, y, z, 0, 0, a), s, l, s * 0.4);
const ruza = (g, x, y, z, b, k = 1) => {
  const r = grupa(g, x, y, z);
  dodaj(r, kugla(0.026), mat(tamnije(b, 0.6)));
  krug(5, (a) => rast(dodaj(r, kugla(0.026), mat(b), Math.cos(a) * 0.024, Math.sin(a) * 0.024, -0.004, 0, 0, a), 0.75, 1.1, 0.7));
  krug(5, (a) => rast(dodaj(r, kugla(0.028), mat(svjetlije(b, 0.18)), Math.cos(a + 0.6) * 0.043, Math.sin(a + 0.6) * 0.043, -0.014, 0, 0, a + 0.6), 0.7, 1.2, 0.55));
  r.scale.setScalar(k);
  return r;
};
const list = (g, x, y, z, a, k = 1) => rast(dodaj(g, kugla(0.05), mat(0x4a9a4a), x, y, z, 0, 0, a), 1.1 * k, 0.35 * k, 0.2 * k);
const val = (m, x, y, z, k) => {
  m.position.set(x, y, z);
  m.scale.setScalar(k);
};

// ---------------------------------------------------------------- glava
const GLAVA = {
  g_tijara(g, i, b) {
    const z = zlato();
    dodaj(g, luk(0.178, 0.012, PI), z, 0, 0.13, 0.03, PI / 2 - 1.15);
    for (let j = -3; j <= 3; j++) {
      const a = j * 0.34;
      const v = 0.15 - Math.abs(j) * 0.028;
      const k = grupa(g, Math.sin(a) * 0.178, 0.2 - j * j * 0.006, Math.cos(a) * 0.15 - 0.015);
      k.rotation.set(-0.15, a, 0);
      dodaj(k, stozac(0.03, v, 4), z, 0, v / 2, 0).scale.z = 0.4;
      rast(dodaj(k, okt(0.026), sjaj(j % 2 ? 0xffffff : b, 0.45), 0, v + 0.012, 0.004), 0.8, 1.1, 0.8);
      dodaj(k, kugla(0.012), mat(BIJELO), 0, 0.015, 0.018);
    }
    rast(dodaj(g, okt(0.04), sjaj(b, 0.5), 0, 0.255, 0.165), 0.85, 1.15, 0.6);
  },
  g_masna(g, i, b) {
    const m = mat(b, dvo);
    const k = grupa(g, 0, 0.27, 0);
    for (const s of [-1, 1]) {
      const p = grupa(k);
      p.scale.x = s;
      dodaj(p, oblik('masnaKrilo', (q) => {
        q.moveTo(0, 0);
        q.bezierCurveTo(0.08, 0.17, 0.27, 0.17, 0.26, 0.03);
        q.bezierCurveTo(0.27, -0.12, 0.1, -0.11, 0, 0);
      }, 0.055), m, 0, 0, 0, 0, -0.25, 0.1);
      dodaj(p, oblik('masnaUnutra', (q) => {
        q.moveTo(0.05, 0.005);
        q.bezierCurveTo(0.1, 0.1, 0.22, 0.1, 0.215, 0.03);
        q.bezierCurveTo(0.21, -0.06, 0.12, -0.05, 0.05, 0.005);
      }, 0.064), mat(tamnije(b, 0.62)), 0, 0, 0, 0, -0.25, 0.1);
      dodaj(p, oblik('masnaTraka', (q) => {
        q.moveTo(0, 0);
        q.lineTo(0.13, -0.14);
        q.lineTo(0.09, -0.135);
        q.lineTo(0.065, -0.17);
      }, 0.02), m, 0.01, -0.01, 0.02);
    }
    rast(dodaj(k, kugla(0.05), mat(svjetlije(b, 0.2)), 0, 0, 0.01), 0.9, 1.1, 0.95);
  },
  g_dama(g, i, b) {
    const s = mat(b);
    const o = dodaj(g, geo('damaObod', () => {
      const q = new THREE.CylinderGeometry(0.4, 0.4, 0.018, 36, 1);
      const a = q.attributes.position;
      for (let n = 0; n < a.count; n++) a.setY(n, a.getY(n) - a.getX(n) ** 2 * 0.7 + Math.sin(Math.atan2(a.getZ(n), a.getX(n)) * 3) * 0.016);
      q.computeVertexNormals();
      return q;
    }), s, 0, 0.215, -0.01, -0.1, 0, 0.08);
    rast(dodaj(o, kupola(0.175), s, 0, 0, 0), 1, 0.85, 1);
    dodaj(o, obruc(0.174, 0.022), mat(tamnije(b, 0.4)), 0, 0.025, 0, PI / 2);
    ruza(o, 0.11, 0.06, 0.15, 0xffffff, 1.35).rotation.y = 0.6;
    ruza(o, 0.02, 0.05, 0.19, svjetlije(b, 0.45), 1.05).rotation.y = 0.1;
    list(o, -0.06, 0.045, 0.185, 0.3);
  },
  g_beretka(g, i, b) {
    const m = mat(b);
    dodaj(g, obruc(0.155, 0.022), mat(tamnije(b, 0.5)), 0, 0.17, 0, PI / 2);
    rast(dodaj(g, kugla(0.235), m, 0.045, 0.235, -0.015, 0, 0, -0.2), 1, 0.36, 0.95);
    dodaj(g, valjak(0.008, 0.012, 0.055, 6), m, 0.06, 0.335, -0.015, 0, 0, -0.3);
  },
  g_skoljke(g, i, b) {
    dodaj(g, obruc(0.172, 0.014), mat(0xf2d7b0), 0, 0.185, 0, PI / 2);
    krug(9, (a, j) => {
      const s = dodaj(g, oblik('skoljka', (q) => {
        q.moveTo(0, -0.02);
        for (let n = 0; n <= 8; n++) {
          const t = PI * (0.98 - (n / 8) * 0.96);
          q.lineTo(Math.cos(t) * 0.07 * (n % 2 ? 0.92 : 1), 0.02 + Math.sin(t) * 0.075 * (n % 2 ? 0.92 : 1));
        }
      }, 0.022), mat([b, 0xfff0dc, 0x8fe0e0][j % 3]), Math.sin(a) * 0.178, 0.215, Math.cos(a) * 0.178, -0.12, a, 0);
      s.scale.setScalar(j ? 0.85 : 1.25);
      dodaj(g, kugla(0.016), mat(0xfff8f0, { emissive: 0x3a3230 }), Math.sin(a + 0.35) * 0.185, 0.205, Math.cos(a + 0.35) * 0.185);
    });
    dodaj(g, geo('zvijezdaMorska', () => new THREE.ConeGeometry(0.03, 0.05, 5)), mat(0xff9f5f), 0, 0.33, 0.17);
  },
  g_maca(g, i, b) {
    dodaj(g, luk(0.19, 0.012, PI), mat(CRNO), 0, 0.03, 0.045);
    for (const s of [-1, 1]) {
      const u = grupa(g, s * 0.085, 0.195, 0.045);
      u.rotation.z = -s * 0.28;
      u.scale.setScalar(1.35);
      rast(dodaj(u, stozac(0.075, 0.15, 4), mat(b), 0, 0.06, 0, 0, PI / 4), 1, 1, 0.55);
      rast(dodaj(u, stozac(0.05, 0.1, 4), mat(0xffb0c8), 0, 0.05, 0.017, 0, PI / 4), 1, 1, 0.5);
    }
  },
  g_zeko(g, i, b) {
    dodaj(g, luk(0.19, 0.013, PI), mat(b), 0, 0.03, 0.045);
    for (const s of [-1, 1]) {
      const u = grupa(g, s * 0.06, 0.2, 0.045);
      u.rotation.z = -s * 0.15;
      rast(dodaj(u, kapsula(0.05, 0.24), mat(b), 0, 0.15, 0), 1, 1, 0.5);
      rast(dodaj(u, kapsula(0.028, 0.2), mat(0xffb0c8), 0, 0.15, 0.018), 1, 1, 0.5);
      if (s > 0) u.children.forEach((m) => {
        m.position.y = 0.11;
        m.scale.y = 0.6;
      });
      if (s > 0) {
        const v = grupa(u, 0, 0.21, 0.01);
        v.rotation.x = 1.9;
        rast(dodaj(v, kapsula(0.05, 0.09), mat(b), 0, 0.06, 0), 1, 1, 0.5);
      }
    }
  },
  g_ruze(g, i, b) {
    dodaj(g, obruc(0.175, 0.016), mat(0x3f8045), 0, 0.185, 0, PI / 2);
    krug(8, (a, j) => {
      ruza(g, Math.sin(a) * 0.185, 0.21, Math.cos(a) * 0.185, j % 2 ? svjetlije(b, 0.55) : b, j % 2 ? 0.95 : 1.25).rotation.set(-0.35, a, 0, 'YXZ');
      const l = grupa(g, Math.sin(a + 0.39) * 0.19, 0.19, Math.cos(a + 0.39) * 0.19);
      l.rotation.y = a + 0.39;
      list(l, 0, 0, 0, j % 2 ? 0.7 : -0.7, 0.9);
    });
  },
  g_silterica(g, i, b) {
    const m = mat(b);
    rast(dodaj(g, kupola(0.2), m, 0, 0.115, -0.005), 1, 0.95, 1.02);
    for (let j = 0; j < 3; j++) rast(dodaj(g, luk(0.201, 0.005, PI), mat(tamnije(b, 0.7)), 0, 0.115, -0.005, 0, (j * PI) / 3), 1, 0.95, 1.02);
    // šilt okrenut unatrag
    dodaj(g, geo('siltNatrag', () => {
      const q = new THREE.CylinderGeometry(0.2, 0.2, 0.018, 20, 1, false, PI / 2, PI);
      q.scale(0.95, 1, 1);
      const a = q.attributes.position;
      for (let n = 0; n < a.count; n++) a.setY(n, a.getY(n) - a.getX(n) ** 2 * 1.2 + a.getZ(n) * 0.15);
      q.computeVertexNormals();
      return q;
    }), mat(tamnije(b, 0.6)), 0, 0.135, -0.1);
    dodaj(g, kugla(0.018), mat(tamnije(b, 0.6)), 0, 0.31, -0.005);
    dodaj(g, luk(0.075, 0.012, PI), mat(BIJELO), 0, 0.13, 0.185, -0.3);
  },
  g_mohawk(g, i, b) {
    for (let j = 0; j < 8; j++) {
      const a = 0.75 - j * 0.33;
      const v = 0.2 + Math.sin((j / 7) * PI) * 0.09;
      const m = dodaj(g, stozac(0.045, v, 7), mat(j % 2 ? b : svjetlije(b, 0.25), { emissive: tamnije(b, 0.25) }), 0, 0.03 + Math.cos(a) * (0.13 + v / 2), Math.sin(a) * (0.14 + v / 2) - 0.02, a);
      m.scale.x = 0.55;
    }
  },
  g_moto(g, i, b) {
    dodaj(g, geo('motoKaciga', () => new THREE.SphereGeometry(0.235, 24, 12, 0, PI * 2, 0, PI * 0.58)), mat(b, { emissive: tamnije(b, 0.12), ...dvo }), 0, 0.125, -0.02);
    dodaj(g, geo('motoVizir', () => new THREE.SphereGeometry(0.242, 20, 6, PI * 0.18, PI * 0.64, PI * 0.2, PI * 0.16)), mat(0x20283a, { emissive: 0x101a30 }), 0, 0.135, -0.015);
    for (const x of [-0.035, 0.035]) dodaj(g, luk(0.238, 0.011, PI * 0.9), mat(BIJELO), x, 0.125, -0.02, 0, PI / 2, 0);
    for (const s of [-1, 1]) dodaj(g, valjak(0.035, 0.035, 0.02, 14), srebro(), s * 0.238, 0.15, 0, 0, 0, PI / 2);
    dodaj(g, stozac(0.02, 0.09, 6), mat(CRNO), 0, 0.385, -0.02);
  },
  g_radnik(g, i, b) {
    const m = mat(b, { emissive: tamnije(b, 0.12) });
    rast(dodaj(g, kupola(0.205), m, 0, 0.14, 0), 1, 0.95, 1.08);
    dodaj(g, valjak(0.225, 0.23, 0.02, 24), m, 0, 0.145, 0.02);
    for (const x of [-0.06, 0, 0.06]) rast(dodaj(g, luk(0.203, 0.014, PI), m, x, 0.14, 0, 0, PI / 2), 1.08, 0.97, 1);
    dodaj(g, valjak(0.045, 0.045, 0.05, 14), mat(0x3a3440), 0, 0.235, 0.21, PI / 2 - 0.35);
    const l = dodaj(g, valjak(0.035, 0.035, 0.054, 14), sv(0xfff6b0), 0, 0.236, 0.214, PI / 2 - 0.35);
    l.castShadow = false;
  },
  g_detektiv(g, i, b) {
    const m = mat(b);
    const t = mat(tamnije(b, 0.6));
    rast(dodaj(g, kupola(0.195), m, 0, 0.13, 0), 1, 0.95, 1.05);
    for (let j = 0; j < 4; j++) rast(dodaj(g, luk(0.196, 0.006, PI), t, 0, 0.13, 0, 0, (j * PI) / 4), 1, 0.95, 1.05);
    for (const s of [-1, 1]) {
      dodaj(g, geo('detSilt', () => new THREE.CylinderGeometry(0.17, 0.17, 0.016, 16, 1, false, -PI / 2, PI)), t, 0, 0.145, s * 0.11, s * 0.2, s > 0 ? 0 : PI, 0);
      rast(dodaj(g, kugla(0.08), m, s * 0.085, 0.31, 0, 0, 0, -s * 0.9), 0.35, 1.05, 0.75);
    }
    masna(g, t, 0, 0.335, 0, 0.6);
  },
  g_ragbi(g, i, b) {
    const m = mat(b, { emissive: tamnije(b, 0.12), ...dvo });
    dodaj(g, geo('ragbi', () => new THREE.SphereGeometry(0.24, 22, 12, 0, PI * 2, 0, PI * 0.5)), m, 0, 0.09, -0.03);
    dodaj(g, luk(0.243, 0.018, PI), mat(BIJELO), 0, 0.09, -0.03, 0, PI / 2);
    const r = srebro();
    for (const y of [-0.1, -0.035]) dodaj(g, luk(0.215, 0.012, PI * 0.8), r, 0, y, 0.16, PI / 2, 0, PI * 0.1);
    for (const x of [-0.07, 0.07]) dodaj(g, valjak(0.01, 0.01, 0.12, 6), r, x, -0.045, 0.365);
    for (const s of [-1, 1]) dodaj(g, valjak(0.03, 0.03, 0.02, 12), r, s * 0.235, 0.06, 0, 0, 0, PI / 2);
  },
  g_zaba(g, i, b) {
    const m = mat(b);
    rast(dodaj(g, kupola(0.2), m, 0, 0.12, 0), 1.02, 0.85, 1);
    for (const s of [-1, 1]) {
      dodaj(g, kugla(0.068), m, s * 0.105, 0.29, 0.07);
      dodaj(g, kugla(0.05), mat(BIJELO), s * 0.11, 0.3, 0.1);
      dodaj(g, kugla(0.027), mat(CRNO), s * 0.112, 0.305, 0.132);
      rast(dodaj(g, kugla(0.03), mat(0xff9fb0), s * 0.13, 0.175, 0.13), 1, 0.6, 0.5);
    }
    dodaj(g, luk(0.07, 0.008, PI), mat(tamnije(b, 0.4)), 0, 0.225, 0.172, -0.35, 0, PI);
  },
  g_patka(g) {
    const z = mat(0xffd23f);
    const k = grupa(g, 0, 0.18, 0);
    const t = rast(dodaj(k, kugla(0.12), z, 0, 0.075, -0.02), 1, 0.75, 1.2);
    dodaj(k, stozac(0.05, 0.1, 8), z, 0, 0.13, -0.15, -0.9);
    dodaj(k, kugla(0.078), z, 0, 0.2, 0.07);
    rast(dodaj(k, kugla(0.04), mat(0xff8a2a), 0, 0.185, 0.15), 1.1, 0.4, 1);
    for (const s of [-1, 1]) {
      dodaj(k, kugla(0.013), mat(CRNO), s * 0.04, 0.22, 0.132);
      rast(dodaj(k, kugla(0.06), mat(0xf5b81f), s * 0.11, 0.085, -0.03), 0.4, 0.7, 1.2);
    }
    zivo(t, (s) => (k.rotation.z = Math.sin(s * 2.2) * 0.07));
  },
  g_pizza(g) {
    const k = grupa(g, 0, 0.22, 0);
    k.rotation.set(0.1, 0, -0.08);
    dodaj(k, oblik('pizza', (q) => {
      q.moveTo(0, 0.24);
      q.lineTo(-0.19, -0.14);
      q.quadraticCurveTo(0, -0.2, 0.19, -0.14);
    }, 0.03), mat(0xffcf5a), 0, 0, 0, PI / 2);
    dodaj(k, geo('pizzaRub', () => new THREE.CapsuleGeometry(0.034, 0.34, 5, 10)), mat(0xc98a45), 0, 0.012, -0.165, 0, 0, PI / 2);
    for (const [x, z] of [[-0.07, -0.08], [0.075, -0.07], [0.0, 0.03], [0.02, 0.14]]) dodaj(k, valjak(0.036, 0.036, 0.014, 14), mat(0xc4342a), x, 0.02, z);
    for (const [x, z] of [[0.005, -0.09], [-0.05, 0.01], [0.055, 0.03]]) rast(dodaj(k, kugla(0.024), mat(0x3f9a45), x, 0.02, z), 1.2, 0.4, 0.7);
    for (const [x, z] of [[-0.1, -0.02], [0.05, 0.13]]) dodaj(k, kapsula(0.012, 0.06), mat(0xffcf5a), x, -0.045, z);
  },
  g_sladoled(g, i, b) {
    // kornet je pao naopačke na glavu
    const k = grupa(g, 0.02, 0.2, 0);
    k.rotation.z = -0.16;
    rast(dodaj(k, kugla(0.125), mat(b), 0, 0.05, 0), 1.05, 0.85, 1.05);
    krug(7, (a, j) => rast(dodaj(k, kugla(0.036), mat(b), Math.cos(a) * 0.12, 0.0 - (j % 3) * 0.02, Math.sin(a) * 0.12), 1, 1.5, 0.8));
    dodaj(k, stozac(0.105, 0.28, 16), mat(0xe0a95a), 0, 0.25, 0);
    for (let j = 0; j < 4; j++) dodaj(k, obruc(0.092 - j * 0.024, 0.005), mat(0xb87a35), 0, 0.15 + j * 0.062, 0, PI / 2 + (j % 2 ? 0.14 : -0.14));
    krug(8, (a, j) => dodaj(k, kapsula(0.007, 0.018), mat([0xff4f5f, 0x4fb0ff, 0xffe14d, 0x6fd66b][j % 4]), Math.cos(a) * 0.115, 0.07 + (j % 2) * 0.025, Math.sin(a) * 0.115, a, 0, j));
  },
  g_ananas(g) {
    rast(dodaj(g, kugla(0.14), mat(0xf2b52f), 0, 0.3, 0), 1, 1.2, 1);
    for (let r = 0; r < 4; r++) krug(8, (a) => {
      const v = -0.95 + r * 0.6;
      const q = a + (r % 2) * 0.39;
      dodaj(g, okt(0.024), mat(0xb8781f), Math.sin(q) * Math.cos(v) * 0.14, 0.3 + Math.sin(v) * 0.165, Math.cos(q) * Math.cos(v) * 0.14);
    });
    for (let r = 0; r < 3; r++) krug(6 - r, (a) => dodaj(g, stozac(0.022, 0.16, 5), mat(r % 2 ? 0x5fb84f : 0x3f8f45), Math.cos(a + r) * (0.055 - r * 0.02), 0.51 + r * 0.03, Math.sin(a + r) * (0.055 - r * 0.02), Math.sin(a + r) * (0.6 - r * 0.2), 0, -Math.cos(a + r) * (0.6 - r * 0.2)));
  },
  g_zarulja(g) {
    const m = new THREE.MeshBasicMaterial({ color: 0xffe96a, transparent: true, opacity: 0.9 });
    const k = grupa(g, 0, 0.42, 0);
    const z = dodaj(k, kugla(0.095), m, 0, 0.06, 0);
    z.castShadow = false;
    dodaj(k, valjak(0.075, 0.04, 0.06, 14), m, 0, -0.03, 0).castShadow = false;
    for (let j = 0; j < 3; j++) dodaj(k, valjak(0.042, 0.042, 0.016, 12), srebro(), 0, -0.07 - j * 0.02, 0);
    krug(7, (a) => dodaj(k, kapsula(0.008, 0.045), sv(0xfff3a0), Math.cos(a) * 0.165, 0.06 + Math.sin(a) * 0.165, 0, 0, 0, a + PI / 2).castShadow = false);
    zivo(z, (t) => {
      k.position.y = 0.42 + Math.sin(t * 2) * 0.015;
      m.color.setHSL(0.14, 1, 0.62 + Math.max(0, Math.sin(t * 2.6)) * 0.2);
    });
  },
  g_gnijezdo(g, i, b) {
    for (let j = 0; j < 4; j++) dodaj(g, obruc(0.13 + (j % 2) * 0.022, 0.026), mat([0x8a6038, 0xa8784a, 0x6f4a2a, 0x9a6a3e][j]), 0, 0.19 + j * 0.028, 0, PI / 2 + (j % 2 ? 0.08 : -0.08), 0, j);
    dodaj(g, valjak(0.13, 0.1, 0.03, 14), mat(0x6f4a2a), 0, 0.2, 0);
    const p = grupa(g, 0, 0.29, 0);
    const t = rast(dodaj(p, kugla(0.075), mat(b), 0, 0.02, 0), 1, 1, 1.15);
    dodaj(p, kugla(0.055), mat(b), 0, 0.105, 0.045);
    dodaj(p, stozac(0.016, 0.045, 6), mat(0xffa02a), 0, 0.1, 0.112, PI / 2);
    for (const s of [-1, 1]) dodaj(p, kugla(0.01), mat(CRNO), s * 0.026, 0.12, 0.09);
    dodaj(p, stozac(0.028, 0.1, 6), mat(tamnije(b, 0.7)), 0, 0.05, -0.1, -1.1);
    for (const [x, z] of [[-0.085, 0.05], [0.09, 0.02]]) rast(dodaj(g, kugla(0.032), mat(0xd8f0ff), x, 0.285, z), 0.85, 1.15, 0.85);
    zivo(t, (s) => {
      p.rotation.y = Math.sin(s * 0.9) * 0.7;
      p.position.y = 0.29 + Math.abs(Math.sin(s * 3)) * 0.012;
    });
  },
  g_hobotnica(g, i, b) {
    const m = mat(b);
    const t = rast(dodaj(g, kugla(0.15), m, 0, 0.3, -0.01), 1, 1.05, 1);
    for (const s of [-1, 1]) {
      dodaj(g, kugla(0.036), mat(BIJELO), s * 0.055, 0.32, 0.125);
      dodaj(g, kugla(0.02), mat(CRNO), s * 0.055, 0.32, 0.155);
    }
    dodaj(g, luk(0.026, 0.007, PI), mat(tamnije(b, 0.4)), 0, 0.275, 0.14, 0, 0, PI);
    const kraci = [];
    krug(8, (a) => {
      const k = grupa(g, Math.cos(a) * 0.1, 0.215, Math.sin(a) * 0.1);
      k.rotation.y = -a;
      rast(dodaj(k, kugla(0.045), m, 0.045, -0.012, 0), 1.5, 0.75, 0.8);
      dodaj(k, kugla(0.03), m, 0.108, -0.05, 0);
      dodaj(k, kugla(0.021), mat(svjetlije(b, 0.4)), 0.125, -0.09, 0);
      kraci.push(k);
    });
    zivo(t, (s) => kraci.forEach((k, j) => (k.rotation.z = Math.sin(s * 2.5 + j * 0.8) * 0.16)));
  },
};

// ---------------------------------------------------------------- uši (g po uhu, i = 0 lijevo, 1 desno)
const strana = (i) => (i ? 1 : -1);
// visi: grupa u kojoj „dolje” ostaje dolje ma kako uho stajalo
const visi = (g, i, pas, y = 0.03) => {
  const uho = i ? pas.earR : pas.earL;
  const k = grupa(g, strana(i) * 0.085, y, 0.02);
  k.quaternion.copy(uho.quaternion).invert();
  return k;
};
// ukras sprijeda na uhu: uspravno uho ga nosi na sebi, preklopljeno je deblje, a na klempavom
// (leži prema naprijed) ukras stoji uspravno iznad njega
const naUhu = (g, i, pas) => {
  const uho = i ? pas.earR : pas.earL;
  const k = grupa(g);
  if (uho.userData.baseX > 1) {
    k.position.set(strana(i) * 0.02, 0.03, -0.045);
    k.quaternion.copy(uho.quaternion).invert();
  } else if (uho.children.length > 2) k.position.z = 0.035;
  return k;
};
const USI = {
  h_masnice(g, i, b, pas) {
    const k = masna(naUhu(g, i, pas), mat(b), 0, 0.045, 0.06, 0.85);
    dodaj(k, kugla(0.02), mat(BIJELO), 0, 0, 0.03);
  },
  h_cvijet(g, i, b, pas) {
    if (!i) return;
    const c = grupa(naUhu(g, i, pas), 0.01, 0.045, 0.065);
    krug(6, (a) => latica(c, mat(b), Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0, 0.09, 0.055, a - PI / 2));
    krug(6, (a) => latica(c, mat(svjetlije(b, 0.5)), Math.cos(a + 0.5) * 0.03, Math.sin(a + 0.5) * 0.03, 0.012, 0.055, 0.035, a + 0.5 - PI / 2));
    dodaj(c, kugla(0.02), mat(0xffd23f), 0, 0, 0.022);
    list(c, -0.085, -0.03, -0.012, 0.5, 1.1);
  },
  h_nausnice(g, i, b, pas) {
    const k = visi(g, i, pas);
    dodaj(k, kugla(0.016), zlato());
    dodaj(k, valjak(0.004, 0.004, 0.05, 5), zlato(), 0, -0.03, 0);
    const d = rast(dodaj(k, okt(0.032), sjaj(b, 0.4), 0, -0.095, 0), 1, 1.6, 1);
    zivo(d, (t) => (d.rotation.y = t * 1.5));
  },
  h_perje(o, i, b, pas) {
    const g = naUhu(o, i, pas);
    const s = strana(i);
    [[b, 0.24, 0.35], [BIJELO, 0.2, 0.62], [tamnije(b, 0.5), 0.17, 0.9]].forEach(([c, l, a], j) => {
      const p = grupa(g, s * 0.025, 0.03, -0.02 - j * 0.012);
      p.rotation.z = -s * a;
      rast(dodaj(p, kugla(0.5), mat(c), 0, l / 2, 0), 0.05, l, 0.014);
      dodaj(p, valjak(0.004, 0.004, l * 0.95, 4), mat(0xf7efe2), 0, l / 2, 0.008);
    });
    dodaj(g, kugla(0.02), zlato(), s * 0.025, 0.03, 0.015);
  },
  h_karike(g, i) {
    const s = strana(i);
    for (const [y, r] of [[0.045, 0.038], [0.095, 0.03], [0.14, 0.024]].slice(0, i ? 3 : 1)) dodaj(g, obruc(r, 0.0085), zlato(), s * (0.1 - y * 0.42), y, 0.015, 0, 0.5);
  },
  h_zvijezde(o, i, b, pas) {
    const g = naUhu(o, i, pas);
    dodaj(g, zvijezda(0.055, 0.02), sjaj(b, 0.4), 0, 0.055, 0.062, -0.1);
    dodaj(g, zvijezda(0.028, 0.018), mat(BIJELO), strana(i) * 0.03, 0.12, 0.045, -0.1);
  },
  h_tresnje(g, i, b, pas) {
    const k = visi(g, i, pas);
    const s = strana(i) * 0.012;
    rast(dodaj(k, kugla(0.035), mat(0x4faf55), s + 0.02, 0.02, 0, 0, 0, 0.5), 1.2, 0.35, 0.7);
    for (const q of [-1, 1]) {
      dodaj(k, valjak(0.0045, 0.0045, 0.09, 5), mat(0x5a8a3a), s + q * 0.014, -0.035, 0, 0, 0, q * 0.32);
      dodaj(k, kugla(0.036), mat(0xd8202f, { emissive: 0x3a0408 }), s + q * 0.033, -0.09, 0);
      dodaj(k, kugla(0.007), mat(BIJELO), s + q * 0.033 - 0.01, -0.078, 0.025);
    }
  },
  h_munje(g, i, b, pas) {
    dodaj(naUhu(g, i, pas), oblik('munjaUho', (q) => {
      for (const [n, [x, y]] of [[0.02, 0.09], [-0.045, -0.005], [-0.006, -0.005], [-0.02, -0.08], [0.045, 0.02], [0.008, 0.02]].entries()) q[n ? 'lineTo' : 'moveTo'](x, y);
    }, 0.018), sjaj(b, 0.6), 0, 0.075, 0.06, -0.1, 0, strana(i) * -0.15);
  },
  h_pomponi(o, i, b, pas) {
    const uho = i ? pas.earR : pas.earL;
    const g = grupa(o, 0, uho.children.length > 2 ? -0.05 : 0, uho.children.length > 2 ? 0.02 : 0);
    dodaj(g, kugla(0.048), mat(b), 0, 0.225, 0);
    krug(8, (a, j) => dodaj(g, kugla(0.02), mat(svjetlije(b, 0.25)), Math.cos(a) * 0.04, 0.225 + (j % 2 ? 0.024 : -0.02), Math.sin(a) * 0.04));
  },
  h_agent(o, i, b, pas) {
    if (!i) return;
    const g = naUhu(o, i, pas);
    dodaj(g, kapsula(0.034, 0.04), mat(CRNO), 0.05, 0.04, 0.075, 0, 0, -0.3);
    const l = dodaj(g, kugla(0.014), sv(0x40ff70), 0.055, 0.055, 0.108);
    zivo(l, (t) => l.material.color.setHex(t % 1.6 < 0.8 ? 0x40ff70 : 0x0f4a20));
    for (let j = 0; j < 6; j++) dodaj(g, kugla(0.012), mat(0xe8e8f0), 0.085 + Math.sin(j) * 0.008 + j * 0.006, -0.005 - j * 0.02, 0.07 - j * 0.01);
  },
};

// ---------------------------------------------------------------- oči
const drzac = (g, c, y = 0.065) => {
  for (const s of [-1, 1]) dodaj(g, kutija(0.012, 0.014, 0.2), mat(c), s * 0.178, y, 0.1, 0, s * 0.12);
};
const OCI = {
  o_macje(g, i, b) {
    const m = mat(b);
    for (const s of [-1, 1]) {
      const k = grupa(g, s * 0.087, 0.057, 0.222);
      k.scale.x = s;
      k.rotation.y = s * 0.18;
      dodaj(k, geo('macjiOkvir', () => {
        const q = new THREE.Shape();
        q.moveTo(-0.055, 0.03);
        q.quadraticCurveTo(0.02, 0.05, 0.1, 0.09);
        q.quadraticCurveTo(0.09, -0.05, 0.01, -0.055);
        q.quadraticCurveTo(-0.06, -0.05, -0.055, 0.03);
        return new THREE.ExtrudeGeometry(q, { depth: 0.014, bevelEnabled: false });
      }), m);
      rast(dodaj(k, kugla(0.04), mat(0x241c30, { emissive: 0x0c0814 }), 0.005, -0.002, 0.012), 1.05, 0.88, 0.3);
      for (const [x, y] of [[0.078, 0.07], [0.06, 0.056]]) dodaj(k, okt(0.009), sv(BIJELO), x, y, 0.018);
    }
    dodaj(g, kutija(0.06, 0.014, 0.014), m, 0, 0.075, 0.234);
    drzac(g, b, 0.09);
  },
  o_leptir(g, i, b) {
    for (const s of [-1, 1]) {
      const k = grupa(g, 0, 0.065, 0.225);
      k.scale.x = s;
      k.rotation.y = s * 0.28;
      dodaj(k, geo('leptirMaska', () => {
        const q = new THREE.Shape();
        q.moveTo(0, 0.02);
        q.bezierCurveTo(0.03, 0.13, 0.19, 0.2, 0.22, 0.11);
        q.bezierCurveTo(0.23, 0.04, 0.17, 0.0, 0.15, -0.02);
        q.bezierCurveTo(0.16, -0.1, 0.05, -0.1, 0, -0.03);
        const r = new THREE.Path();
        r.absellipse(0.088, -0.008, 0.045, 0.04, 0, PI * 2, true);
        q.holes.push(r);
        return new THREE.ExtrudeGeometry(q, { depth: 0.012, bevelEnabled: false });
      }), mat(b, dvo));
      dodaj(k, geo('leptirRub', () => new THREE.TorusGeometry(0.047, 0.006, 6, 20)), zlato(), 0.088, -0.008, 0.012).scale.y = 0.9;
      for (const [x, y, r] of [[0.17, 0.115, 0.018], [0.125, 0.09, 0.013], [0.19, 0.08, 0.01]]) dodaj(k, okt(r), sjaj(svjetlije(b, 0.6), 0.5), x, y, 0.015);
    }
    drzac(g, b, 0.09);
  },
  o_trepavice(g) {
    const c = mat(CRNO);
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) {
      const a = -0.5 + j * 0.33;
      const k = grupa(g, s * (0.09 + Math.sin(a) * 0.043), 0.062 + Math.cos(a) * 0.038, 0.185);
      k.rotation.set(0.75, 0, -s * a);
      dodaj(k, stozac(0.008, 0.065, 5), c, 0, 0.03, 0);
    }
    for (const s of [-1, 1]) rast(dodaj(g, kugla(0.03), mat(0xff8fa8, { transparent: true, opacity: 0.6, depthWrite: false }), s * 0.135, -0.03, 0.12), 0.9, 0.55, 0.4);
  },
  o_junak(g, i, b) {
    const m = mat(b, dvo);
    for (const s of [-1, 1]) {
      const k = grupa(g, 0, 0.057, 0.216);
      k.scale.x = s;
      k.rotation.y = s * 0.33;
      dodaj(k, geo('junakPola', () => {
        const q = new THREE.Shape();
        q.moveTo(0, 0.045);
        q.quadraticCurveTo(0.09, 0.09, 0.2, 0.08);
        q.quadraticCurveTo(0.18, -0.05, 0.1, -0.065);
        q.quadraticCurveTo(0.03, -0.065, 0, -0.02);
        const r = new THREE.Path();
        r.absellipse(0.092, 0, 0.044, 0.036, 0, PI * 2, true);
        q.holes.push(r);
        return new THREE.ExtrudeGeometry(q, { depth: 0.014, bevelEnabled: false });
      }), m);
    }
    dodaj(g, obruc(0.19, 0.014), m, 0, 0.075, -0.005, PI / 2);
    for (const s of [-1, 1]) dodaj(g, kutija(0.035, 0.14, 0.008), m, s * 0.03, 0.02, -0.2, 0.3, 0, s * 0.3);
  },
  o_povez(g) {
    const c = mat(CRNO);
    rast(dodaj(g, kugla(0.066), c, 0.088, 0.055, 0.175, 0, 0.3), 1, 1, 0.55);
    dodaj(g, obruc(0.196, 0.011), c, 0, 0.09, 0.0, PI / 2 - 0.05, 0.3, 0);
    dodaj(g, zvijezda(0.024, 0.006), mat(0xf7f3e8), 0.097, 0.057, 0.213, 0, 0.3);
  },
  o_skijaske(g, i, b) {
    rast(dodaj(g, geo('skiOkvir', () => new THREE.TorusGeometry(0.1, 0.021, 8, 28)), mat(BIJELO), 0, 0.06, 0.2), 1.6, 0.82, 1.4);
    dodaj(g, geo('skiStaklo', () => {
      const q = new THREE.SphereGeometry(0.1, 22, 12);
      q.scale(1.58, 0.8, 0.45);
      return q;
    }), mat(b, { emissive: tamnije(b, 0.45) }), 0, 0.06, 0.2);
    for (const [x, r] of [[-0.07, 0.4], [-0.035, 0.4]]) dodaj(g, kutija(0.012, 0.09, 0.004), staklo(BIJELO, 0.6), x, 0.07, 0.246, 0, 0, -r).castShadow = false;
    dodaj(g, cijev(0.197, 0.197, 0.05), mat(tamnije(b, 0.45), dvo), 0, 0.065, -0.005);
  },
  o_piksel(g) {
    const c = mat(0x0c0c12);
    const P = ['11111111111111', '.111111.11111.', '.11w111.1w111.', '..1111...1111.'];
    P.forEach((red, y) => [...red].forEach((z, x) => z !== '.' && dodaj(g, kutija(0.0235, 0.0235, 0.018), z === 'w' ? mat(BIJELO) : c, (x - 6.5) * 0.0235, 0.095 - y * 0.0235, 0.232)));
    drzac(g, 0x0c0c12, 0.095);
  },
  o_kino(g) {
    const b = mat(0xf7f3ea);
    for (const s of [-1, 1]) {
      dodaj(g, kutija(0.14, 0.095, 0.01), b, s * 0.077, 0.058, 0.222, 0, s * 0.16);
      dodaj(g, kutija(0.105, 0.06, 0.014), mat(s < 0 ? 0xe83040 : 0x2f8ff0, { emissive: s < 0 ? 0x5a0a10 : 0x0a2a5a }), s * 0.08, 0.058, 0.223, 0, s * 0.16);
    }
    drzac(g, 0xf7f3ea);
  },
  o_brkovi(g, i, b) {
    // velike naočale s nosom i brkovima, klasična maškara
    const c = mat(CRNO);
    for (const s of [-1, 1]) {
      dodaj(g, obruc(0.062, 0.013), c, s * 0.085, 0.055, 0.215, 0, s * 0.18);
      rast(dodaj(g, kugla(0.05), mat(b), s * 0.085, 0.135, 0.205, 0, 0, s * -0.12), 1.25, 0.35, 0.45);
      rast(dodaj(g, kugla(0.05), mat(b), s * 0.05, -0.052, 0.335, 0, s * 0.35, s * -0.25), 1.25, 0.5, 0.45);
    }
    rast(dodaj(g, kugla(0.05), mat(0xffb898), 0, 0.0, 0.335), 0.85, 0.95, 1);
    dodaj(g, kutija(0.05, 0.013, 0.013), c, 0, 0.065, 0.228);
    drzac(g, CRNO);
  },
};

// ---------------------------------------------------------------- vrat
// lančić leži na krznu, zato je krug malo veći od ogrlice
const lancic = (g, m, r = 0.02, n = 30) => krug(n, (a) => {
  const p = naVratu(a, VRAT.R * 1.12);
  dodaj(g, kugla(r), m, p.x, p.y, p.z + 0.03);
});
const VRATNI = {
  v_cipka(g, i, b) {
    const m = mat(b, dvo);
    niz(20, (p, j, a) => {
      const k = grupa(g, p.x, p.y, p.z);
      k.rotation.set(VRAT.nagib, 0, a);
      rast(dodaj(k, kugla(0.05), m, 0, -0.035, 0.0), 1, 1.2, 0.25);
      dodaj(k, kugla(0.011), mat(tamnije(b, 0.75)), 0, -0.05, 0.013);
    });
    okoVrata(g, 0.024, mat(svjetlije(b, 0.4)));
    ruza(g, 0, 0.62, 0.625, 0xffffff, 1.05);
  },
  v_srce(g, i, b) {
    lancic(g, zlato());
    const k = grupa(g, 0, 0.55, 0.61);
    const s = dodaj(k, srce(0.07, 0.035), mat(b, { emissive: tamnije(b, 0.35) }));
    rast(dodaj(k, srce(0.08, 0.02), zlato(), 0, 0, -0.004), 1.06, 1.06, 1);
    dodaj(k, kugla(0.013), sv(BIJELO), -0.032, 0.028, 0.022);
    zivo(s, (t) => k.scale.setScalar(1 + Math.max(0, Math.sin(t * 4)) ** 4 * 0.12));
  },
  v_boa(g, i, b) {
    const M = [mat(b), mat(svjetlije(b, 0.3)), mat(svjetlije(b, 0.55))];
    niz(24, (p, j, a) => {
      for (let q = 0; q < 2; q++) {
        const m = rast(dodaj(g, kugla(0.05), M[(j + q) % 3], p.x + Math.sin(a) * q * 0.03, p.y + (q ? -0.02 : 0.02), p.z + (q ? 0.025 : -0.01)), 0.55, 1.35, 0.8);
        m.rotation.set(j * 1.7, j * 0.9, a + (q ? 0.8 : -0.8));
      }
    });
    for (let j = 0; j < 7; j++) rast(dodaj(g, kugla(0.05), M[j % 3], 0.13 + (j % 2) * 0.03, 0.62 - j * 0.045, 0.56, 0, 0, j % 2 ? 0.7 : -0.7), 0.6, 1.3, 0.75);
  },
  v_bandana(g, i, b) {
    const m = matSlika(`kosti${b}`, () => slikaKocke('kosti', b));
    okoVrata(g, 0.036, mat(b));
    dodaj(g, geo('bandana', () => {
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute([-0.24, 0.1, -0.13, 0, 0.0, 0.035, 0.24, 0.1, -0.13, 0, -0.29, -0.03], 3));
      q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0.5, 0.75, 1, 1, 0.5, 0], 2));
      q.setIndex([0, 3, 1, 1, 3, 2]);
      q.computeVertexNormals();
      return q;
    }), m, 0, 0.64, 0.615);
  },
  v_siljci(g, i, b) {
    okoVrata(g, 0.042, mat(b));
    niz(13, (p, j, a) => {
      const m = dodaj(g, stozac(0.022, 0.075, 8), srebro(), p.x * 1.17, p.y - Math.cos(a) * 0.02, p.z + Math.cos(a) * 0.04);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(a), -Math.cos(a) * 0.58, Math.cos(a) * 0.81).normalize());
    });
  },
  v_plocice(g) {
    lancic(g, srebro());
    const k = grupa(g, 0, 0.55, 0.605);
    let prvi = null;
    for (const s of [-1, 1]) {
      const m = dodaj(k, geo('plocica', () => {
        const q = new THREE.CapsuleGeometry(0.036, 0.05, 6, 14);
        q.scale(1, 1, 0.16);
        return q;
      }), srebro(), s * 0.024, -0.01, s * 0.008, 0, 0, s * 0.22);
      for (let j = 0; j < 3; j++) dodaj(m, kutija(0.04 - j * 0.006, 0.005, 0.003), mat(0x6a7280), 0, 0.022 - j * 0.017, 0.007);
      prvi ||= m;
    }
    zivo(prvi, (t) => (k.rotation.z = Math.sin(t * 2.6) * 0.09));
  },
  v_zvizdaljka(g, i, b) {
    okoVrata(g, 0.034, mat(CRNO));
    const k = grupa(g, 0, 0.545, 0.615);
    k.rotation.z = 0.2;
    dodaj(k, valjak(0.045, 0.045, 0.05, 18), mat(b), 0, 0, 0, PI / 2);
    dodaj(k, kutija(0.075, 0.034, 0.05), mat(b), 0.055, 0.028, 0);
    dodaj(k, valjak(0.018, 0.018, 0.052, 12), mat(tamnije(b, 0.4)), 0, 0, 0, PI / 2);
    dodaj(k, obruc(0.018, 0.005), srebro(), -0.03, 0.055, 0);
  },
  v_kamera(g, i, b) {
    okoVrata(g, 0.034, mat(0x6a4a2a));
    const k = grupa(g, 0, 0.53, 0.62);
    dodaj(k, kutija(0.17, 0.105, 0.06), mat(b));
    dodaj(k, kutija(0.172, 0.04, 0.062), mat(0x2a2630), 0, -0.012, 0);
    dodaj(k, valjak(0.045, 0.045, 0.05, 18), mat(0x2a2630), 0, -0.005, 0.045, PI / 2);
    dodaj(k, valjak(0.03, 0.03, 0.054, 18), mat(0x5f9ad8, { emissive: 0x14304a }), 0, -0.005, 0.046, PI / 2);
    dodaj(k, valjak(0.013, 0.013, 0.02, 10), mat(0xe83a3a), 0.055, 0.06, 0);
    const f = dodaj(k, kutija(0.04, 0.022, 0.01), new THREE.MeshBasicMaterial({ color: 0xd8d8e0 }), -0.05, 0.034, 0.03);
    zivo(f, (t) => f.material.color.setHex(t % 5 < 0.12 ? 0xffffff : 0x9aa0b0));
  },
  v_djetelina(g) {
    okoVrata(g, 0.034, mat(0x8a5a32));
    const k = grupa(g, 0, 0.55, 0.61);
    const m = mat(0x3fb04f, { emissive: 0x0a2a10 });
    krug(4, (a) => dodaj(k, srce(0.036, 0.018), m, Math.cos(a + PI / 4) * 0.045, Math.sin(a + PI / 4) * 0.045, 0, 0, 0, a + PI / 4 - PI / 2));
    dodaj(k, valjak(0.005, 0.007, 0.075, 6), m, 0.015, -0.085, 0, 0, 0, 0.2);
    dodaj(k, kugla(0.012), zlato(), 0, 0, 0.012);
  },
  v_krafna(g, i, b) {
    okoVrata(g, 0.082, mat(0xd99a55));
    dodaj(g, geo('glazura', () => new THREE.TorusGeometry(VRAT.R + 0.008, 0.078, 10, 30)), mat(b), 0, VRAT.y + 0.017, VRAT.z + 0.024, VRAT.nagib);
    const o = grupa(g, 0, VRAT.y + 0.017, VRAT.z + 0.024);
    o.rotation.x = VRAT.nagib;
    krug(34, (a, j) => {
      const t = 0.5 + ((j * 0.618) % 1) * 2;
      const R = VRAT.R + 0.008 + Math.cos(t) * 0.08;
      dodaj(o, kapsula(0.009, 0.026), mat([0xffffff, 0xffe14d, 0x4fb0ff, 0x7fe08a, 0xff5f7a][j % 5]), Math.cos(a) * R, Math.sin(a) * R, Math.sin(t) * 0.08, 0, 0, j * 1.9);
    });
  },
};

// ---------------------------------------------------------------- leđa
const LEDA = {
  l_srce(g, i, b) {
    krila(g, () => {
      const k = new THREE.Group();
      dodaj(k, srce(0.2, 0.02), mat(b, { emissive: tamnije(b, 0.3) }), 0.27, 0.16, 0, 0, 0, -PI / 2 + 0.5);
      dodaj(k, srce(0.13, 0.03), mat(svjetlije(b, 0.5)), 0.27, 0.16, 0, 0, 0, -PI / 2 + 0.5);
      dodaj(k, srce(0.11, 0.02), mat(b, { emissive: tamnije(b, 0.3) }), 0.2, -0.08, -0.01, 0, 0, -PI / 2 - 0.4);
      k.rotation.y = 0.45;
      return k;
    }, { brzina: 4, mah: 0.32, dizanje: 0.35 });
  },
  l_cvjetna(g, i, b) {
    krila(g, () => {
      const k = new THREE.Group();
      const zel = mat(0x4a9a4a);
      dodaj(k, valjak(0.01, 0.016, 0.62, 6), zel, 0.27, 0.13, 0, 0, 0, -PI / 2 + 0.45);
      for (const [x, y, q, c] of [[0.17, 0.12, 1.6, b], [0.32, 0.2, 2, svjetlije(b, 0.4)], [0.49, 0.29, 1.7, 0xffffff], [0.27, 0.02, 1.3, 0xffd86a], [0.43, 0.13, 1.4, b]]) cvijet(k, x, y, 0.012, c, q);
      for (const [x, y, a] of [[0.1, 0.0, -0.6], [0.24, 0.29, 1.3], [0.41, 0.38, 1.2], [0.37, 0.02, -0.5], [0.58, 0.24, 0.1]]) list(k, x, y, -0.005, a, 1.7);
      k.rotation.y = 0.4;
      return k;
    }, { brzina: 2.4, mah: 0.2, dizanje: 0.42 });
  },
  l_torbica(g, i, b) {
    dodaj(g, obruc(0.29, 0.013), zlato(), 0, 0.68, -0.05, 0, 0.0, 0);
    const k = grupa(g, -0.33, 0.62, -0.05);
    k.rotation.set(0, -PI / 2, 0);
    dodaj(k, kutija(0.24, 0.16, 0.08), mat(b));
    dodaj(k, geo('torbaKlop', () => new THREE.CylinderGeometry(0.12, 0.12, 0.09, 20, 1, false, PI / 2, PI)), mat(tamnije(b, 0.75)), 0, 0.08, 0.002, PI / 2);
    dodaj(k, srce(0.026, 0.02), zlato(), 0, -0.02, 0.055);
    dodaj(k, luk(0.075, 0.01, PI), zlato(), 0, 0.08, 0);
  },
  l_skejt(g, i, b) {
    remenje(g, CRNO);
    const k = grupa(g, 0, 0.97, -0.06);
    k.rotation.set(0, 0.35, 0);
    dodaj(k, geo('skejt', () => {
      const s = new THREE.Shape();
      s.absarc(0, 0.3, 0.115, 0, PI, false);
      s.absarc(0, -0.3, 0.115, PI, PI * 2, false);
      const e = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false, curveSegments: 12, steps: 1 });
      e.rotateX(PI / 2);
      const a = e.attributes.position;
      for (let n = 0; n < a.count; n++) a.setY(n, a.getY(n) + Math.max(0, Math.abs(a.getZ(n)) - 0.27) * 0.45);
      e.computeVertexNormals();
      return e;
    }), mat(b), 0, 0.02, 0);
    // kotači gledaju gore: daska je naopačke na leđima
    for (const z of [-0.21, 0.21]) {
      dodaj(k, valjak(0.011, 0.011, 0.2, 8), srebro(), 0, 0.055, z, 0, 0, PI / 2);
      for (const s of [-1, 1]) dodaj(k, valjak(0.035, 0.035, 0.035, 14), mat(0xfff3de), s * 0.095, 0.055, z, 0, 0, PI / 2);
    }
    dodaj(k, oblik('skejtMunja', (q) => {
      for (const [n, [x, y]] of [[0.03, 0.12], [-0.06, 0], [-0.008, 0], [-0.03, -0.12], [0.06, 0.02], [0.01, 0.02]].entries()) q[n ? 'lineTo' : 'moveTo'](x, y);
    }, 0.006), mat(BIJELO), 0, 0.024, 0, -PI / 2);
  },
  l_gitara(g, i, b) {
    dodaj(g, obruc(0.29, 0.014), mat(CRNO), 0, 0.7, 0, 0.15, 0, 0);
    const k = grupa(g, 0, 0.98, -0.1);
    k.rotation.set(-PI / 2 + 0.1, 0, 0.5);
    dodaj(k, oblik('elGitara', (s) => {
      s.moveTo(-0.03, 0.05);
      s.bezierCurveTo(-0.1, 0.14, -0.17, 0.12, -0.13, 0.0);
      s.bezierCurveTo(-0.1, -0.06, -0.19, -0.14, -0.15, -0.24);
      s.bezierCurveTo(-0.08, -0.32, 0.08, -0.32, 0.15, -0.24);
      s.bezierCurveTo(0.19, -0.14, 0.1, -0.06, 0.13, 0.02);
      s.bezierCurveTo(0.15, 0.09, 0.08, 0.09, 0.03, 0.05);
    }, 0.05), mat(b, { emissive: tamnije(b, 0.15) }));
    dodaj(k, oblik('elGitaraPloca', (s) => {
      s.moveTo(-0.05, 0.03);
      s.lineTo(0.08, 0.02);
      s.quadraticCurveTo(0.06, -0.12, 0.1, -0.22);
      s.lineTo(-0.02, -0.15);
    }, 0.056), mat(BIJELO));
    dodaj(k, kutija(0.04, 0.46, 0.028), mat(0x7a4a26), 0, 0.27, 0.02);
    for (let j = 0; j < 8; j++) dodaj(k, kutija(0.04, 0.004, 0.004), srebro(), 0, 0.12 + j * 0.045, 0.036);
    dodaj(k, oblik('elGitaraGlava', (s) => {
      s.moveTo(-0.025, 0);
      s.lineTo(0.025, 0);
      s.lineTo(0.05, 0.14);
      s.lineTo(-0.045, 0.1);
    }, 0.026), mat(b), 0, 0.49, 0.015);
    for (const y of [-0.09, -0.15]) dodaj(k, kutija(0.075, 0.022, 0.012), mat(CRNO), 0, y, 0.032);
    for (let j = 0; j < 4; j++) dodaj(k, kutija(0.003, 0.72, 0.003), mat(0xf4f4f8), -0.012 + j * 0.008, 0.16, 0.041);
  },
  l_mac(g, i, b) {
    remenje(g);
    const k = grupa(g, 0, 0.95, -0.08);
    rast(dodaj(k, valjak(0.19, 0.19, 0.035, 26), mat(b), 0, 0, 0), 1, 1, 1);
    dodaj(k, obruc(0.19, 0.022), srebro(), 0, 0.008, 0, PI / 2);
    dodaj(k, zvijezda(0.1, 0.02), zlato(), 0, 0.025, 0, -PI / 2);
    const m = grupa(k, 0, 0.055, 0);
    m.rotation.set(0, 0.75, 0);
    dodaj(m, kutija(0.05, 0.014, 0.5), mat(0xd8b88a), 0, 0, -0.1);
    dodaj(m, stozac(0.035, 0.08, 4), mat(0xd8b88a), 0, 0, -0.39, -PI / 2, PI / 4).scale.z = 0.3;
    dodaj(m, kutija(0.17, 0.03, 0.035), mat(0x7a4a26), 0, 0, 0.16);
    dodaj(m, valjak(0.018, 0.018, 0.13, 8), mat(0x5a3218), 0, 0, 0.24, PI / 2);
    dodaj(m, kugla(0.028), zlato(), 0, 0, 0.31);
  },
  l_lopta(g, i, b) {
    remenje(g, CRNO);
    const k = grupa(g, 0, 1.06, -0.08);
    dodaj(k, geo('lopta', () => new THREE.IcosahedronGeometry(0.17, 3)), mat(BIJELO));
    const F = 1.618;
    for (const [x, y, z] of [[0, 1, F], [0, -1, F], [0, 1, -F], [0, -1, -F], [1, F, 0], [-1, F, 0], [1, -F, 0], [-1, -F, 0], [F, 0, 1], [F, 0, -1], [-F, 0, 1], [-F, 0, -1]]) {
      const v = new THREE.Vector3(x, y, z).normalize();
      const m = dodaj(k, geo('petokut', () => new THREE.CylinderGeometry(0.055, 0.062, 0.012, 5)), mat(b), v.x * 0.166, v.y * 0.166, v.z * 0.166);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    }
    for (let j = 0; j < 3; j++) dodaj(k, obruc(0.18, 0.005), mat(0xdfe4ea), 0, 0, 0, 0, (j * PI) / 3);
  },
  l_medo(g, i, b) {
    remenje(g, 0xb8543a);
    const m = mat(b);
    const s = mat(svjetlije(b, 0.5));
    const k = grupa(g, 0, 0.96, -0.1);
    const t = rast(dodaj(k, kugla(0.11), m, 0, 0.09, 0), 1, 1.1, 0.95);
    rast(dodaj(k, kugla(0.075), s, 0, 0.085, 0.052), 1, 1.1, 0.8);
    const gl = grupa(k, 0, 0.26, 0.015);
    dodaj(gl, kugla(0.09), m);
    rast(dodaj(gl, kugla(0.042), s, 0, -0.02, 0.07), 1.1, 0.85, 0.9);
    dodaj(gl, kugla(0.015), mat(CRNO), 0, -0.004, 0.107);
    for (const q of [-1, 1]) {
      dodaj(gl, kugla(0.036), m, q * 0.068, 0.07, 0);
      dodaj(gl, kugla(0.02), s, q * 0.068, 0.07, 0.024);
      dodaj(gl, kugla(0.012), mat(CRNO), q * 0.034, 0.02, 0.082);
      rast(dodaj(k, kugla(0.045), m, q * 0.11, 0.12, 0.04, 0.5, 0, q * 0.7), 0.8, 1.5, 0.8);
      rast(dodaj(k, kugla(0.05), m, q * 0.07, 0.01, 0.1), 0.9, 0.85, 1.4);
    }
    masna(gl, mat(0xe83a4a), 0, -0.085, 0.07, 0.6);
    zivo(t, (u) => (gl.rotation.z = Math.sin(u * 1.8) * 0.12));
  },
  l_papiga(g, i, b) {
    const k = grupa(g, -0.13, 0.93, 0.08);
    k.rotation.y = -0.35;
    const t = rast(dodaj(k, kugla(0.075), mat(b), 0, 0.09, 0, 0.35), 0.9, 1.35, 0.95);
    rast(dodaj(k, kugla(0.05), mat(0xffd23f), 0, 0.08, 0.045), 0.9, 1.3, 0.6);
    const gl = grupa(k, 0, 0.21, 0.03);
    dodaj(gl, kugla(0.062), mat(b));
    dodaj(gl, stozac(0.024, 0.06, 8), mat(0x2a2630), 0, -0.01, 0.07, 2.2);
    for (const s of [-1, 1]) {
      dodaj(gl, kugla(0.02), mat(BIJELO), s * 0.038, 0.016, 0.038);
      dodaj(gl, kugla(0.011), mat(CRNO), s * 0.045, 0.018, 0.053);
      rast(dodaj(k, kugla(0.06), mat(0x2f7fe0), s * 0.07, 0.09, -0.03, 0.4), 0.35, 1.4, 0.9);
    }
    [0xffd23f, 0x2f7fe0, b].forEach((c, j) => rast(dodaj(k, kugla(0.05), mat(c), (j - 1) * 0.022, -0.03, -0.11, 0.9), 0.35, 2.2, 0.3));
    for (let j = 0; j < 3; j++) dodaj(gl, stozac(0.012, 0.07, 5), mat(0xffd23f), 0, 0.075, -0.01 - j * 0.018, -0.3 - j * 0.35);
    zivo(t, (u) => {
      gl.rotation.y = Math.sin(u * 1.1) * 0.8;
      gl.rotation.z = Math.sin(u * 2.3) * 0.15;
    });
  },
  l_puz(g, i, b) {
    remenje(g, tamnije(b, 0.5));
    const k = grupa(g, 0, 1.08, -0.1);
    k.rotation.y = PI / 2;
    for (let j = 0; j < 26; j++) {
      const a = j * 0.44;
      const R = 0.19 * (1 - j / 30);
      dodaj(k, kugla(0.05), mat(j % 4 < 2 ? b : svjetlije(b, 0.4)), Math.cos(a - 1.2) * R * 0.82, Math.sin(a - 1.2) * R * 0.82, 0).scale.setScalar(1.6 * (1 - j / 34));
    }
  },
  l_kisobran(g, i, b) {
    remenje(g, tamnije(b, 0.6));
    dodaj(g, valjak(0.012, 0.014, 0.75, 8), mat(0x7a4a26), 0, 1.2, -0.12);
    const k = grupa(g, 0, 1.4, -0.12);
    for (let j = 0; j < 8; j++) dodaj(k, geo(`kisob${j}`, () => {
      const q = new THREE.SphereGeometry(0.52, 5, 6, (j / 8) * PI * 2, PI / 4, 0, PI * 0.42);
      q.scale(1, 0.62, 1);
      return q;
    }), mat(j % 2 ? BIJELO : b, dvo), 0, 0, 0);
    dodaj(k, stozac(0.018, 0.08, 8), zlato(), 0, 0.35, 0);
  },
  l_navijanje(g) {
    // kao mehanička igračka
    dodaj(g, valjak(0.05, 0.06, 0.03, 16), srebro(), 0, 0.93, -0.1);
    const k = grupa(g, 0, 0.94, -0.1);
    const o = dodaj(k, valjak(0.016, 0.016, 0.18, 10), zlato(), 0, 0.09, 0);
    for (const s of [-1, 1]) dodaj(k, obruc(0.062, 0.02), zlato(), s * 0.072, 0.22, 0);
    dodaj(k, kugla(0.028), zlato(), 0, 0.22, 0);
    zivo(o, (t) => (k.rotation.y = Math.floor(t * 1.5) * 0.8 + Math.min(1, (t * 1.5) % 1 * 3) * 0.8));
  },
};

// ---------------------------------------------------------------- šape (g po nozi, i = 0..3)
const obuca = (g, m, potplat) => {
  // prsti su ispred šape, pa kapica ide sve do njih
  dodaj(g, valjak(0.082, 0.08, 0.1, 14), m, 0, -0.41, 0);
  rast(dodaj(g, kugla(0.09), m, 0, -0.465, 0.055), 1.14, 0.74, 1.52);
  rast(dodaj(g, valjak(0.095, 0.095, 0.026, 16), potplat, 0, -0.52, 0.055), 1.1, 1, 1.48);
};
const SAPE = {
  s_tenisice(g, i, b) {
    obuca(g, mat(b), mat(BIJELO));
    rast(dodaj(g, kugla(0.06), mat(BIJELO), 0, -0.48, 0.135), 1.5, 0.75, 1.0);
    for (let j = 0; j < 3; j++) dodaj(g, kutija(0.075, 0.009, 0.01), mat(BIJELO), 0, -0.4 - j * 0.022, 0.085 + j * 0.012, -0.3, 0, j % 2 ? 0.15 : -0.15);
    for (const s of [-1, 1]) dodaj(g, zvijezda(0.026, 0.006), mat(BIJELO), s * 0.086, -0.42, 0, 0, PI / 2);
  },
  s_balet(g, i, b) {
    const m = mat(b);
    rast(dodaj(g, kugla(0.088), m, 0, -0.482, 0.055), 1.16, 0.62, 1.55);
    for (const [y, r] of [[-0.42, 0.5], [-0.37, -0.5], [-0.32, 0.5]]) dodaj(g, obruc(0.066, 0.0085), m, 0, y, 0, PI / 2 + r * 0.55);
    masna(g, m, 0, -0.43, 0.14, 0.45);
  },
  s_lak(g, i, b) {
    // lakirani noktići i prsten s kamenčićem
    for (const x of [-0.045, 0, 0.045]) rast(dodaj(g, kugla(0.021), mat(b, { emissive: tamnije(b, 0.4) }), x, -0.5, 0.135 + (x ? 0 : 0.015)), 0.85, 0.8, 1.3);
    dodaj(g, obruc(0.066, 0.008), zlato(), 0, -0.4, 0, PI / 2);
    dodaj(g, okt(0.018), sjaj(b, 0.5), 0, -0.4, 0.072);
  },
  s_carape(g, i, b) {
    for (let j = 0; j < 6; j++) dodaj(g, valjak(0.076 + j * 0.0008, 0.077, 0.032, 14), mat(j % 2 ? BIJELO : b), 0, -0.29 - j * 0.031, 0);
    dodaj(g, obruc(0.076, 0.014), mat(b), 0, -0.275, 0, PI / 2);
    rast(dodaj(g, kugla(0.088), mat(b), 0, -0.48, 0.05), 1.16, 0.68, 1.5);
    rast(dodaj(g, kugla(0.05), mat(BIJELO), 0, -0.48, 0.135), 1.7, 0.95, 1.05);
  },
  s_koturaljke(g, i, b) {
    obuca(g, mat(BIJELO), mat(b));
    dodaj(g, obruc(0.082, 0.013), mat(b), 0, -0.36, 0, PI / 2);
    for (const z of [-0.035, 0.105]) for (const s of [-1, 1]) dodaj(g, valjak(0.027, 0.027, 0.022, 12), mat(b), s * 0.06, -0.545, z, 0, 0, PI / 2);
    dodaj(g, zvijezda(0.028, 0.01), mat(0xffd23f), i % 2 ? 0.086 : -0.086, -0.42, 0, 0, PI / 2);
  },
  s_kopacke(g, i, b) {
    obuca(g, mat(b), mat(CRNO));
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) dodaj(g, kutija(0.006, 0.055, 0.012), mat(BIJELO), s * 0.1, -0.452, 0.02 + j * 0.026, -0.4);
    krug(5, (a) => dodaj(g, stozac(0.011, 0.024, 6), mat(BIJELO), Math.cos(a) * 0.06, -0.54, 0.035 + Math.sin(a) * 0.08, PI));
  },
  s_narukvice(g, i) {
    [0xff5a5a, 0xffc83f, 0x5fd66b, 0x4fb0ff, 0xb07aff].forEach((c, j) => dodaj(g, obruc(0.066, 0.0095), mat(c), 0, -0.315 - j * 0.021, 0, PI / 2 + Math.sin(j * 2 + i) * 0.12));
    dodaj(g, i % 2 ? srce(0.017, 0.012) : zvijezda(0.022, 0.012), zlato(), 0, -0.36, 0.078);
  },
  s_papuce(g, i, b) {
    const m = mat(b);
    rast(dodaj(g, kugla(0.1), m, 0, -0.47, 0.055), 1.08, 0.72, 1.45);
    dodaj(g, obruc(0.072, 0.024), mat(svjetlije(b, 0.6)), 0, -0.425, -0.01, PI / 2);
    for (const s of [-1, 1]) {
      rast(dodaj(g, kapsula(0.018, 0.055), m, s * 0.034, -0.39, 0.09, -0.7, 0, -s * 0.25), 1, 1, 0.55);
      dodaj(g, kugla(0.0095), mat(CRNO), s * 0.035, -0.45, 0.178);
    }
    dodaj(g, kugla(0.013), mat(0xff8fa8), 0, -0.47, 0.2);
  },
  s_cudoviste(g, i, b) {
    rast(dodaj(g, kugla(0.1), mat(b), 0, -0.47, 0.05), 1.14, 0.74, 1.42);
    krug(11, (a, j) => dodaj(g, stozac(0.024, 0.075, 5), mat(j % 2 ? b : tamnije(b, 0.7)), Math.cos(a) * 0.075, -0.4, Math.sin(a) * 0.075, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5));
    for (const x of [-0.062, 0, 0.062]) dodaj(g, stozac(0.021, 0.075, 7), mat(0xfff3de), x, -0.49, 0.175, PI / 2 + 0.35);
  },
};

// ---------------------------------------------------------------- rep
const REP = {
  r_perjanica(g, i, b) {
    dodaj(g, obruc(0.075, 0.017), zlato(), 0, 0, -0.1);
    krug(9, (a, j) => {
      const k = grupa(g, Math.cos(a) * 0.05, Math.sin(a) * 0.05, -0.12);
      k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * 0.75, Math.sin(a) * 0.75 + 0.2, -0.7).normalize());
      rast(dodaj(k, kugla(0.5), mat(j % 2 ? b : svjetlije(b, 0.45)), 0, 0.12, 0), 0.075, 0.25, 0.04);
      dodaj(k, okt(0.014), sv(BIJELO), 0, 0.24, 0);
    });
  },
  r_vrpce(g, i, b) {
    masna(g, mat(b), 0, 0.075, -0.1, 0.95);
    dodaj(g, obruc(0.072, 0.014), mat(b), 0, 0, -0.1);
    [b, BIJELO, svjetlije(b, 0.45), tamnije(b, 0.7)].forEach((c, j) => {
      const v = dodaj(g, geo('vrpca', () => {
        const q = new THREE.PlaneGeometry(0.032, 0.42, 1, 12);
        const a = q.attributes.position;
        for (let n = 0; n < a.count; n++) a.setZ(n, Math.sin((0.21 - a.getY(n)) * 17) * 0.028);
        q.translate(0, -0.21, 0);
        q.computeVertexNormals();
        return q;
      }), mat(c, dvo), (j - 1.5) * 0.035, 0.05, -0.12);
      zivo(v, (t) => v.rotation.set(0.7 + Math.sin(t * 2.7 + j) * 0.18, 0, (j - 1.5) * 0.14 + Math.sin(t * 2 + j) * 0.1));
    });
  },
  r_lav(g, i, b) {
    dodaj(g, obruc(0.07, 0.013), zlato(), 0, 0, -0.08);
    for (let r = 0; r < 3; r++) krug(9 - r * 2, (a, j) => {
      const m = dodaj(g, stozac(0.034, 0.19, 6), mat([b, tamnije(b, 0.75), svjetlije(b, 0.2)][(j + r) % 3]), Math.cos(a) * (0.085 - r * 0.028), Math.sin(a) * (0.085 - r * 0.028), -0.15 - r * 0.045);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * (0.75 - r * 0.25), Math.sin(a) * (0.75 - r * 0.25), -0.75).normalize());
    });
  },
  r_bodlje(g, i, b) {
    for (let j = 0; j < 3; j++) {
      dodaj(g, obruc(0.076 - j * 0.004, 0.014), mat(tamnije(b, 0.5)), 0, 0, -0.045 - j * 0.055);
      for (const a of [PI / 2, PI / 2 - 0.85, PI / 2 + 0.85]) {
        const m = dodaj(g, stozac(0.024, 0.11 - j * 0.012, 6), mat(b), Math.cos(a) * 0.115, Math.sin(a) * 0.115, -0.05 - j * 0.055);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), Math.sin(a), -0.35).normalize());
      }
    }
  },
  r_komet(g, i, b) {
    const k = grupa(g, 0, 0, -0.12);
    const m = dodaj(k, geo('komet', () => new THREE.IcosahedronGeometry(0.06, 0)), sjaj(b, 0.6));
    for (let j = 0; j < 7; j++) {
      const p = dodaj(k, kugla(0.045), new THREE.MeshBasicMaterial({ color: svjetlije(b, 0.2 + j * 0.08), transparent: true, opacity: 0.7 - j * 0.08, depthWrite: false }));
      p.castShadow = false;
      zivo(p, (t) => val(p, Math.cos(t * 2.2 - (j + 1) * 0.24) * 0.17, Math.sin(t * 2.2 - (j + 1) * 0.24) * 0.17, 0, 1 - j * 0.11));
    }
    zivo(m, (t) => {
      m.position.set(Math.cos(t * 2.2) * 0.17, Math.sin(t * 2.2) * 0.17, 0);
      m.rotation.set(t * 2, t * 1.5, 0);
    });
  },
  r_peraja(g, i, b) {
    for (const s of [-1, 1]) {
      const m = dodaj(g, oblik('sirenaPeraja', (q) => {
        q.moveTo(0, 0);
        q.bezierCurveTo(0.03, 0.09, 0.1, 0.13, 0.13, 0.27);
        q.bezierCurveTo(0.18, 0.12, 0.13, 0.02, 0, 0);
      }, 0.016), mat(b, { emissive: tamnije(b, 0.3) }), 0, 0, -0.13, -PI / 2 + 0.25, 0, 0);
      m.scale.set(s * 1.25, 1.25, 1);
    }
    for (let j = 0; j < 3; j++) krug(8, (a) => rast(dodaj(g, kugla(0.024), mat(j % 2 ? b : svjetlije(b, 0.3)), Math.cos(a + j * 0.39) * 0.074, Math.sin(a + j * 0.39) * 0.074, -0.03 - j * 0.035), 1, 1, 0.8));
  },
  r_zastavica(g) {
    dodaj(g, obruc(0.072, 0.014), mat(CRNO), 0, 0, -0.1);
    // koplje ide ukoso, da zastavica ne stoji u repu
    const o = grupa(g, 0, 0, -0.1);
    o.rotation.z = -0.85;
    dodaj(o, valjak(0.009, 0.01, 0.46, 6), srebro(), 0, 0.29, 0);
    const t = grupa(o, 0, 0.43, 0);
    const m = dodaj(t, geo('kockasta', () => {
      const q = new THREE.PlaneGeometry(0.26, 0.17, 10, 4);
      q.translate(0.13, 0, 0);
      return q;
    }), matSlika('kockasta', () => slikaKocke('kocke', 0x111116)));
    zivo(m, (s) => (t.rotation.y = PI / 2 + Math.sin(s * 5) * 0.3));
  },
  r_mis(g, i, b) {
    dodaj(g, obruc(0.07, 0.01), mat(0xff5f8a), 0, 0, -0.12);
    const k = grupa(g, 0, -0.06, -0.14);
    dodaj(k, valjak(0.004, 0.004, 0.2, 4), mat(0xff5f8a), 0, -0.1, 0);
    const m = rast(dodaj(k, kugla(0.05), mat(b), 0, -0.24, 0), 0.85, 1.25, 0.85);
    for (const s of [-1, 1]) {
      dodaj(k, valjak(0.024, 0.024, 0.008, 12), mat(0xffb0c0), s * 0.034, -0.285, 0, PI / 2);
      dodaj(k, kugla(0.007), mat(CRNO), s * 0.017, -0.28, 0.038);
    }
    dodaj(k, kugla(0.009), mat(0xff7f98), 0, -0.303, 0.01);
    zivo(m, (t) => (k.rotation.x = Math.sin(t * 3.2) * 0.35));
  },
};

// ---------------------------------------------------------------- sjaj oko psa
const AURA = {
  a_leptiri(g, i, b) {
    kruzi(g, 6, (k, j) => {
      const c = [b, svjetlije(b, 0.45), 0xffd86a][j % 3];
      const krilca = [-1, 1].map((s) => {
        const q = grupa(k);
        rast(dodaj(q, kugla(0.5), sv(c), s * 0.045, 0.018, 0), 0.085, 0.09, 0.008);
        rast(dodaj(q, kugla(0.5), sv(c), s * 0.034, -0.035, 0), 0.06, 0.06, 0.008);
        return q;
      });
      const m = dodaj(k, kapsula(0.007, 0.05), sv(CRNO));
      krilca[0].children[0].onBeforeRender = () => {
        const a = Math.sin(t0() * 14 + j) * 0.9;
        krilca[0].rotation.y = a;
        krilca[1].rotation.y = -a;
      };
      return m;
    }, { R: 0.68, y: 0.85, brzina: 0.55, val: 0.28 });
  },
  a_latice(g, i, b) {
    for (let j = 0; j < 16; j++) {
      const m = rast(dodaj(g, kugla(0.5), sv(j % 3 ? b : svjetlije(b, 0.5))), 0.055, 0.075, 0.012);
      m.castShadow = false;
      zivo(m, (t) => {
        const u = (t * 0.16 + j / 16) % 1;
        const a = j * 2.4 + t * 0.9;
        const R = 0.45 + (j % 3) * 0.14;
        m.position.set(Math.cos(a) * R, 1.55 - u * 1.5, Math.sin(a) * R);
        m.rotation.set(t * 1.7 + j, t + j, 0);
      });
    }
  },
  a_zvjezdice(g, i, b) {
    kruzi(g, 8, (k, j) => {
      const m = dodaj(k, zvijezda(j % 2 ? 0.045 : 0.07, 0.02), sv(j % 2 ? BIJELO : b));
      return m;
    }, { R: 0.66, y: 0.8, brzina: 0.9, val: 0.34 });
  },
  a_oluja(g, i, b) {
    const O = mat(0x5a6478, { emissive: 0x161c28 });
    krug(9, (a, j) => dodaj(g, kugla(0.09), O, Math.cos(a) * 0.36, 1.55 + (j % 2) * 0.05, Math.sin(a) * 0.36).scale.setScalar(1 + (j % 3) * 0.35));
    for (let j = 0; j < 4; j++) {
      const m = dodaj(g, oblik('olujaMunja', (q) => {
        for (const [n, [x, y]] of [[0.02, 0.2], [-0.06, 0], [-0.01, 0], [-0.03, -0.2], [0.06, 0.04], [0.01, 0.04]].entries()) q[n ? 'lineTo' : 'moveTo'](x, y);
      }, 0.012), sv(b));
      m.castShadow = false;
      zivo(m, (t) => {
        const u = (t * 0.8 + j * 0.27) % 1;
        const a = Math.floor(t * 0.8 + j * 0.27) * 2.1 + j * 1.6;
        m.position.set(Math.cos(a) * 0.52, 1.2, Math.sin(a) * 0.52);
        m.rotation.y = -a + PI / 2;
        m.scale.setScalar(u < 0.22 && Math.sin(t * 60) > -0.5 ? 1.3 : 0.001);
      });
    }
  },
  a_note(g, i, b) {
    kruzi(g, 6, (k, j) => {
      const m = rast(dodaj(k, kugla(0.035), sv(j % 2 ? b : BIJELO)), 1.2, 0.85, 0.6);
      dodaj(k, valjak(0.006, 0.006, 0.13, 5), m.material, 0.036, 0.065, 0);
      dodaj(k, kutija(0.045, 0.02, 0.008), m.material, 0.055, 0.12, 0, 0, 0, -0.5);
      return m;
    }, { R: 0.66, y: 0.85, brzina: 0.7, val: 0.25 });
  },
  a_kosti(g, i, b) {
    kruzi(g, 5, (k, j) => {
      const m = dodaj(k, valjak(0.018, 0.018, 0.12, 8), sv(b), 0, 0, 0, 0, 0, 0.6);
      for (const s of [-1, 1]) for (const q of [-1, 1]) dodaj(m, kugla(0.024), m.material, q * 0.017, s * 0.065, 0);
      return m;
    }, { R: 0.7, y: 0.75, brzina: 0.8, val: 0.2 });
  },
  a_lopte(g, i, b) {
    for (let j = 0; j < 4; j++) {
      const k = grupa(g);
      const m = dodaj(k, kugla(0.075), mat([b, 0xff7a3f, 0x4fb0ff, 0xffffff][j]));
      dodaj(k, obruc(0.074, 0.006), mat(BIJELO), 0, 0, 0, 0.6);
      zivo(m, (t) => {
        const a = t * 0.6 + (j * PI) / 2;
        k.position.set(Math.cos(a) * 0.68, 0.09 + Math.abs(Math.sin(t * 3 + j * 1.1)) * 0.5, Math.sin(a) * 0.68);
        k.rotation.set(t * 4, 0, t * 2);
      });
    }
  },
  a_duga(g) {
    [0xff5a5a, 0xff9f3f, 0xffe14d, 0x5fd66b, 0x4fb0ff, 0xa578ff].forEach((c, j) => {
      const m = dodaj(g, geo(`dugaLuk${j}`, () => new THREE.TorusGeometry(0.78 - j * 0.034, 0.017, 6, 36, PI)), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85 }), 0, 0.72, -0.1);
      m.castShadow = false;
    });
    for (const s of [-1, 1]) for (const [x, y, r] of [[0, 0, 0.1], [0.09, -0.02, 0.075], [-0.09, -0.02, 0.08], [0.02, 0.06, 0.07]]) dodaj(g, kugla(0.1), mat(BIJELO, { emissive: 0x3a4048 }), s * 0.69 + x, 0.72 + y, -0.1).scale.setScalar(r * 10);
  },
};

// idu na vrh repa, a ne na početak
export const VRH_REPA = new Set(['r_lav', 'r_peraja']);
// kape koje pokrivaju uši
export const USI_VAN_STIL = ['g_dama', 'g_silterica', 'g_moto', 'g_radnik', 'g_detektiv', 'g_ragbi', 'g_zaba', 'g_beretka', 'g_maca'];

export const GRADI_STIL = { ...GLAVA, ...USI, ...OCI, ...VRATNI, ...LEDA, ...SAPE, ...REP, ...AURA };
