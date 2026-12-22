// Modeli ukrasa za psa iz „Podrži igru”. Svaki je svoj oblik, nijedan nije prebojana kopija drugog.
// Prostor: glava (0,0,0) = sredina glave, tjeme je na y 0,18, oči na (±0,08, 0,055, 0,18), njuška
// prema +z. Vrat, leđa i sjaj su u prostoru tijela (leđa na y 0,9, rep na -z). Šape: g po nozi.
import * as THREE from 'three';
import { dodaj, geo, krila, kugla, kutija, mat, obruc, okoVrata, plocha, stozac, t0, valjak, VRAT } from './ukrasi-alati.js';
import { DUGA } from './ukrasi-slike.js';

const PI = Math.PI;
const dvo = { side: THREE.DoubleSide };
const sjaj = (b, k = 0.5) => mat(b, { emissive: b, emissiveIntensity: k });
const zlato = () => mat(0xf2c14e, { emissive: 0x4a3200 });
const srebro = () => mat(0xc9d0da, { emissive: 0x1c2026 });
const staklo = (b, o = 0.35) => mat(b, { transparent: true, opacity: o, depthWrite: false });
const okt = (r) => geo(`okt${r}`, () => new THREE.OctahedronGeometry(r));
const kupola = (r, kut = PI / 2) => geo(`kup${r}|${kut}`, () => new THREE.SphereGeometry(r, 18, 10, 0, PI * 2, 0, kut));
const cijev = (r1, r2, h, s = 20) => geo(`cij${r1}|${r2}|${h}|${s}`, () => new THREE.CylinderGeometry(r1, r2, h, s, 1, true));
const luk = (R, r, k) => obruc(R, r, k);
const krug = (n, f) => {
  for (let i = 0; i < n; i++) f((i / n) * PI * 2, i);
};
const rast = (m, x, y, z) => {
  m.scale.set(x, y, z);
  return m;
};
const grupa = (g, x = 0, y = 0, z = 0) => {
  const k = new THREE.Group();
  k.position.set(x, y, z);
  g.add(k);
  return k;
};
// pokret: prvi dio modela svaku sliku namjesti cijelu grupu
const zivo = (m, f) => {
  m.onBeforeRender = () => f(t0());
  f(0);
  return m;
};
const oblik = (key, crtaj, d = 0.02) => geo(key, () => {
  const s = new THREE.Shape();
  crtaj(s);
  const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 });
  e.translate(0, 0, -d / 2);
  return e;
});
const zvijezda = (r, d = 0.02) => oblik(`zv${r}|${d}`, (s) => {
  for (let i = 0; i < 10; i++) {
    const a = PI / 2 + (i * PI) / 5;
    const q = i % 2 ? r * 0.45 : r;
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
}, d);
const srce = (r, d = 0.02) => oblik(`sr${r}|${d}`, (s) => {
  s.moveTo(0, -r);
  s.bezierCurveTo(-r * 1.8, r * 0.1, -r * 0.9, r * 1.3, 0, r * 0.45);
  s.bezierCurveTo(r * 0.9, r * 1.3, r * 1.8, r * 0.1, 0, -r);
}, d);
const cvijet = (g, x, y, z, b, k = 1) => {
  const c = grupa(g, x, y, z);
  krug(5, (a) => rast(dodaj(c, kugla(0.028), mat(b), Math.cos(a) * 0.032, Math.sin(a) * 0.032, 0), 1, 1, 0.5));
  dodaj(c, kugla(0.02), mat(0xffd23f), 0, 0, 0.012);
  c.scale.setScalar(k);
  return c;
};

// ---------------------------------------------------------------- glava
const GLAVA = {
  g_sokac(g) {
    const c = mat(0x1c1a20);
    dodaj(g, valjak(0.29, 0.3, 0.03, 24), c, 0, 0.2, 0);
    dodaj(g, valjak(0.17, 0.18, 0.17, 20), c, 0, 0.29, 0);
    dodaj(g, valjak(0.183, 0.187, 0.05, 20), mat(0xc4202f), 0, 0.235, 0);
    [0xffffff, 0xff5f7a, 0xffc13d, 0x5fa0ff].forEach((b, i) => cvijet(g, -0.09 + i * 0.06, 0.25, 0.2 - Math.abs(i - 1.5) * 0.015, b, 0.95));
    for (const x of [0.17, 0.2]) rast(dodaj(g, kugla(0.5), mat(0xf7f3e8), x, 0.42, -0.02, 0, 0, -0.35), 0.05, 0.3, 0.03);
  },
  g_viking(g) {
    dodaj(g, kupola(0.2), srebro(), 0, 0.16, 0);
    dodaj(g, obruc(0.2, 0.022), zlato(), 0, 0.17, 0, PI / 2);
    dodaj(g, luk(0.2, 0.018, PI), zlato(), 0, 0.17, 0, 0, PI / 2);
    dodaj(g, kutija(0.035, 0.11, 0.02), zlato(), 0, 0.13, 0.195);
    for (const s of [-1, 1]) {
      const r = mat(0xf3e3c3);
      dodaj(g, valjak(0.035, 0.05, 0.12, 10), r, s * 0.235, 0.23, 0, 0, 0, -s * 1.1);
      dodaj(g, valjak(0.022, 0.035, 0.11, 10), r, s * 0.305, 0.3, 0, 0, 0, -s * 0.45);
      dodaj(g, stozac(0.022, 0.12, 10), r, s * 0.315, 0.405, 0, 0, 0, s * 0.15);
    }
  },
  g_astronaut(g) {
    dodaj(g, obruc(0.25, 0.04), mat(0xf4f4f8), 0, -0.13, 0.03, PI / 2);
    dodaj(g, kugla(0.36), staklo(0xbfe8ff, 0.24), 0, 0.1, 0.08).castShadow = false;
    for (const s of [-1, 1]) dodaj(g, valjak(0.06, 0.06, 0.05), mat(0xe8542f), s * 0.355, 0.08, 0.06, 0, 0, PI / 2);
    dodaj(g, valjak(0.008, 0.008, 0.16, 6), srebro(), 0.34, 0.2, 0.06);
    const l = dodaj(g, kugla(0.025), new THREE.MeshBasicMaterial({ color: 0xff4040 }), 0.34, 0.29, 0.06);
    zivo(l, (t) => l.material.color.setHex(Math.sin(t * 5) > 0 ? 0xff5040 : 0x601818));
  },
  g_kuhar(g) {
    const b = mat(0xffffff, { emissive: 0x24242a });
    dodaj(g, valjak(0.17, 0.165, 0.14, 20), b, 0, 0.25, 0);
    krug(7, (a) => dodaj(g, kugla(0.1), b, Math.cos(a) * 0.12, 0.37, Math.sin(a) * 0.12));
    dodaj(g, kugla(0.13), b, 0, 0.41, 0);
  },
  g_kauboj(g) {
    const c = mat(0x9a6536);
    const o = dodaj(g, geo('kaubojObod', () => {
      const q = new THREE.CylinderGeometry(0.34, 0.34, 0.025, 28, 1);
      const a = q.attributes.position;
      for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + (a.getX(i) ** 2) * 1.35);
      q.computeVertexNormals();
      return q;
    }), c, 0, 0.19, 0);
    o.scale.z = 0.85;
    rast(dodaj(g, valjak(0.13, 0.17, 0.19, 18), c, 0, 0.29, 0), 0.9, 1, 1.05);
    for (const s of [-1, 1]) rast(dodaj(g, kugla(0.08), c, s * 0.055, 0.38, 0), 0.7, 0.6, 1.3);
    rast(dodaj(g, obruc(0.165, 0.017), mat(0x4a2a18), 0, 0.225, 0, PI / 2), 0.92, 1.06, 1);
    dodaj(g, zvijezda(0.045), zlato(), 0, 0.27, 0.175);
  },
  g_faraon(g) {
    const z = zlato();
    const p = mat(0x2456b8);
    dodaj(g, kupola(0.2), z, 0, 0.12, -0.02);
    for (let i = 0; i < 4; i++) dodaj(g, luk(0.203, 0.012, PI), p, 0, 0.12, -0.02, 0.2 + i * 0.38 - 1.1, 0, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) dodaj(g, kutija(0.075 + i * 0.006, 0.055, 0.12), i % 2 ? p : z, s * (0.2 + i * 0.008), 0.1 - i * 0.055, -0.03);
    dodaj(g, valjak(0.016, 0.022, 0.13, 8), z, 0, 0.26, 0.19, 0.25);
    rast(dodaj(g, kugla(0.045), z, 0, 0.32, 0.2), 1, 0.8, 0.45);
    for (const s of [-1, 1]) dodaj(g, kugla(0.008), mat(0xd02020), s * 0.018, 0.325, 0.222);
  },
  g_samuraj(g) {
    const c = mat(0x8a1824);
    dodaj(g, kupola(0.205), c, 0, 0.14, 0);
    for (let i = 0; i < 3; i++) dodaj(g, geo(`samVrat${i}`, () => new THREE.CylinderGeometry(0.21 + i * 0.025, 0.235 + i * 0.025, 0.05, 20, 1, true, PI * 0.5, PI)), mat(i % 2 ? 0x2a2230 : 0x8a1824, dvo), 0, 0.12 - i * 0.05, 0);
    dodaj(g, kutija(0.24, 0.02, 0.09), mat(0x2a2230), 0, 0.155, 0.2, 0.3);
    dodaj(g, oblik('mjesecKaciga', (s) => {
      s.absarc(0, 0, 0.2, PI * 0.98, PI * 0.02, false);
      s.absarc(0, 0.055, 0.185, -PI * 0.05, PI * 1.05, true);
    }), zlato(), 0, 0.42, 0.17);
    dodaj(g, valjak(0.035, 0.035, 0.02, 14), zlato(), 0, 0.225, 0.19, PI / 2);
    dodaj(g, kugla(0.025), zlato(), 0, 0.35, 0);
  },
  g_vitez(g) {
    dodaj(g, kupola(0.215), srebro(), 0, 0.12, 0);
    dodaj(g, cijev(0.216, 0.219, 0.05), zlato(), 0, 0.115, 0);
    for (let i = 0; i < 3; i++) dodaj(g, luk(0.225 - i * 0.003, 0.012, PI * 0.8), mat(0x8a94a2), 0, 0.17 + i * 0.03, 0.02, PI / 2, 0, PI * 0.1);
    for (const s of [-1, 1]) dodaj(g, valjak(0.035, 0.035, 0.03, 12), zlato(), s * 0.22, 0.17, 0, 0, 0, PI / 2);
    for (let i = 0; i < 7; i++) dodaj(g, kugla(0.055 - i * 0.003), mat(i % 2 ? 0x2f6fd0 : 0x4f8ff0), 0, 0.355 + Math.sin(i * 0.5) * 0.06, 0.04 - i * 0.055);
  },
  g_robot(g) {
    dodaj(g, luk(0.2, 0.022, PI), srebro(), 0, 0.03, -0.01);
    for (const s of [-1, 1]) {
      dodaj(g, valjak(0.055, 0.055, 0.05, 6), mat(0x4a5464), s * 0.21, 0.04, 0, 0, 0, PI / 2);
      dodaj(g, valjak(0.01, 0.01, 0.2, 6), srebro(), s * 0.09, 0.3, 0, 0, 0, -s * 0.25);
      const l = dodaj(g, kugla(0.035), new THREE.MeshBasicMaterial({ color: 0x7dffb0 }), s * 0.115, 0.41, 0);
      zivo(l, (t) => l.material.color.setHSL(0.4 + s * 0.08, 1, 0.55 + Math.sin(t * 4 + s) * 0.2));
    }
    dodaj(g, okt(0.05), sjaj(0x4fd0ff), 0, 0.26, 0.02);
  },
  g_zmajrog(g) {
    for (const s of [-1, 1]) {
      let k = grupa(g, s * 0.1, 0.15, -0.03);
      k.rotation.set(-0.5, 0, -s * 0.35);
      for (let i = 0; i < 5; i++) {
        dodaj(k, valjak(0.036 - i * 0.007, 0.043 - i * 0.007, 0.085, 9), mat([0x3a2030, 0x5a2a3a, 0x8a3a3a, 0xb8543a, 0xe08a4a][i]), 0, 0.04, 0);
        k = grupa(k, 0, 0.075, 0);
        k.rotation.x = -0.28;
      }
      dodaj(k, stozac(0.012, 0.06, 8), sjaj(0xffc06a), 0, 0.02, 0);
    }
    for (let i = 0; i < 4; i++) dodaj(g, stozac(0.03 - i * 0.003, 0.09, 4), mat(0x8a3a3a), 0, 0.21 - i * i * 0.012, 0.08 - i * 0.075, -0.3 * i);
  },
  g_aureola(g) {
    const k = grupa(g, 0, 0.45, 0);
    const o = dodaj(k, obruc(0.15, 0.02), new THREE.MeshBasicMaterial({ color: 0xffe88a }), 0, 0, 0, PI / 2);
    o.castShadow = false;
    dodaj(k, obruc(0.15, 0.042), staklo(0xffe88a, 0.25), 0, 0, 0, PI / 2).castShadow = false;
    zivo(o, (t) => {
      k.position.y = 0.45 + Math.sin(t * 2) * 0.02;
      k.rotation.z = Math.sin(t * 1.3) * 0.08;
    });
  },
  g_cilindar(g) {
    const c = mat(0x2a2233);
    rast(dodaj(g, valjak(0.27, 0.27, 0.022, 26), c, 0, 0.2, 0), 1, 1, 0.9);
    dodaj(g, valjak(0.18, 0.16, 0.3, 24), c, 0, 0.355, 0);
    dodaj(g, valjak(0.166, 0.165, 0.055, 24), mat(0x8a4fd0), 0, 0.24, 0);
    dodaj(g, kutija(0.075, 0.1, 0.006), mat(0xfff6e0), 0.115, 0.29, 0.14, 0, 0.7, -0.15);
  },
  g_slusalice(g) {
    dodaj(g, luk(0.225, 0.02, PI), mat(0x24222c), 0, 0.03, -0.01);
    for (const s of [-1, 1]) {
      dodaj(g, valjak(0.085, 0.085, 0.06, 18), mat(0xff4f8a), s * 0.225, 0.02, 0, 0, 0, PI / 2);
      dodaj(g, valjak(0.062, 0.062, 0.075, 18), mat(0x24222c), s * 0.228, 0.02, 0, 0, 0, PI / 2);
      const o = dodaj(g, obruc(0.05, 0.009), new THREE.MeshBasicMaterial({ color: 0x7df0ff }), s * 0.268, 0.02, 0, 0, PI / 2);
      zivo(o, (t) => o.material.color.setHSL((t * 0.2) % 1, 1, 0.65));
    }
    dodaj(g, valjak(0.008, 0.008, 0.17, 6), mat(0x24222c), -0.2, -0.07, 0.1, 1.1);
    dodaj(g, kugla(0.022), mat(0x24222c), -0.19, -0.11, 0.18);
  },
  g_gljiva(g) {
    dodaj(g, valjak(0.12, 0.14, 0.09, 16), mat(0xfff3de), 0, 0.2, 0);
    rast(dodaj(g, kupola(0.29), mat(0xd9282f), 0, 0.22, 0), 1, 0.85, 1);
    dodaj(g, valjak(0.285, 0.2, 0.03, 22), mat(0xf7e3c8), 0, 0.215, 0);
    for (const [a, v] of [[0.2, 0.5], [1.4, 0.8], [2.5, 0.45], [3.7, 0.7], [4.9, 0.5], [5.7, 1.0], [0, 1.5]]) {
      const m = dodaj(g, kugla(0.048), mat(0xffffff), Math.sin(a) * Math.cos(v) * 0.285, 0.22 + Math.sin(v) * 0.245, Math.cos(a) * Math.cos(v) * 0.285);
      m.scale.setScalar(0.75 + (a % 1) * 0.35);
    }
  },
  g_lubenica(g) {
    dodaj(g, kupola(0.215), mat(0x2f8a3f), 0, 0.13, 0);
    for (let i = 0; i < 5; i++) dodaj(g, luk(0.214, 0.013, PI), mat(0x17592a), 0, 0.13, 0, 0, (i / 5) * PI);
    dodaj(g, obruc(0.205, 0.022), mat(0xf4ffe8), 0, 0.135, 0, PI / 2);
    dodaj(g, obruc(0.19, 0.022), mat(0xff4f5f), 0, 0.12, 0, PI / 2);
    dodaj(g, valjak(0.01, 0.016, 0.07, 6), mat(0x6b8a3a), 0, 0.37, 0, 0, 0, 0.4);
  },
  g_peraja(g) {
    dodaj(g, kupola(0.2), mat(0x6f8ca3), 0, 0.12, 0);
    dodaj(g, oblik('peraja', (s) => {
      s.moveTo(-0.13, 0);
      s.quadraticCurveTo(-0.13, 0.24, -0.22, 0.32);
      s.quadraticCurveTo(0.05, 0.27, 0.13, 0);
    }, 0.035), mat(0x5a7690), 0, 0.27, 0.0, 0, -PI / 2);
    for (const s of [-1, 1]) dodaj(g, kugla(0.022), mat(0x14181c), s * 0.12, 0.22, 0.13);
    for (let i = 0; i < 9; i++) dodaj(g, stozac(0.018, 0.045, 4), mat(0xffffff), -0.14 + i * 0.035, 0.125, 0.14 + Math.sin((i / 8) * PI) * 0.055, PI);
  },
  g_propeler(g) {
    for (let i = 0; i < 6; i++) dodaj(g, geo(`prop${i}`, () => new THREE.SphereGeometry(0.2, 6, 9, (i / 6) * PI * 2, PI / 3, 0, PI / 2)), mat(new THREE.Color(DUGA[i]).getHex()), 0, 0.14, 0);
    dodaj(g, valjak(0.012, 0.012, 0.09, 6), mat(0x3a3440), 0, 0.37, 0);
    const k = grupa(g, 0, 0.415, 0);
    const l = dodaj(k, kugla(0.025), mat(0xffd23f));
    for (const s of [-1, 1]) rast(dodaj(k, kugla(0.5), mat(s > 0 ? 0xff4040 : 0x3f9fff), s * 0.11, 0, 0, s * 0.35), 0.21, 0.012, 0.07);
    zivo(l, (t) => (k.rotation.y = t * 9));
  },
  g_vatrogasac(g) {
    const c = mat(0xd0241f);
    rast(dodaj(g, kupola(0.2), c, 0, 0.16, 0), 1, 1.05, 1.1);
    const o = dodaj(g, valjak(0.27, 0.28, 0.022, 26), c, 0, 0.17, -0.04);
    o.scale.z = 1.12;
    for (let i = 0; i < 3; i++) dodaj(g, luk(0.215, 0.012, PI), mat(0xa01a18), 0, 0.16, 0, 0, PI / 2 + (i - 1) * 0.5);
    dodaj(g, oblik('stitVatra', (s) => {
      s.moveTo(-0.07, 0.08);
      s.lineTo(0.07, 0.08);
      s.lineTo(0.07, 0);
      s.quadraticCurveTo(0.05, -0.07, 0, -0.1);
      s.quadraticCurveTo(-0.05, -0.07, -0.07, 0);
    }), zlato(), 0, 0.29, 0.21, -0.25);
    dodaj(g, stozac(0.028, 0.08, 8), sjaj(0xff7a1f), 0, 0.3, 0.228, -0.25);
  },
  g_kapetan(g) {
    const b = mat(0xffffff);
    dodaj(g, valjak(0.17, 0.17, 0.07, 22), mat(0x1f2f52), 0, 0.215, 0);
    const v = dodaj(g, valjak(0.235, 0.18, 0.075, 24), b, 0, 0.285, -0.01, 0.12);
    dodaj(v, valjak(0.2, 0.235, 0.03, 24), b, 0, 0.05, 0);
    dodaj(g, geo('siltKap', () => new THREE.CylinderGeometry(0.24, 0.24, 0.018, 18, 1, false, -0.95, 1.9)), mat(0x14141a), 0, 0.185, 0.03, 0.22);
    dodaj(g, luk(0.174, 0.012, PI), zlato(), 0, 0.2, 0, PI / 2);
    dodaj(g, obruc(0.026, 0.007), zlato(), 0, 0.275, 0.205);
    dodaj(g, kutija(0.01, 0.07, 0.01), zlato(), 0, 0.225, 0.195);
    dodaj(g, luk(0.032, 0.007, PI), zlato(), 0, 0.22, 0.197, 0, 0, PI);
  },
  g_oblak(g) {
    const k = grupa(g, 0, 0.5, 0);
    const b = mat(0xe4ecf6, { emissive: 0x2a3038 });
    const prvi = dodaj(k, kugla(0.12), b);
    for (const [x, y, z, r] of [[0.12, -0.02, 0.02, 0.09], [-0.13, -0.02, 0, 0.095], [0.05, 0.05, -0.06, 0.09], [-0.05, 0.0, 0.08, 0.085], [0.19, -0.04, -0.01, 0.06]]) dodaj(k, kugla(r), b, x, y, z);
    zivo(prvi, (t) => (k.position.y = 0.5 + Math.sin(t * 1.4) * 0.02));
    for (let i = 0; i < 7; i++) {
      const p = rast(dodaj(g, kugla(0.012), sjaj(0x5fb8ff), Math.cos(i * 2.4) * 0.12, 0.3, Math.sin(i * 2.4) * 0.09), 0.8, 2, 0.8);
      p.castShadow = false;
      zivo(p, (t) => (p.position.y = 0.42 - ((t * 0.7 + i * 0.37) % 1) * 0.2));
    }
  },
  g_vulkan(g) {
    dodaj(g, valjak(0.075, 0.23, 0.26, 9), mat(0x5a4038), 0, 0.3, 0);
    dodaj(g, valjak(0.066, 0.05, 0.02, 9), new THREE.MeshBasicMaterial({ color: 0xff8a1f }), 0, 0.427, 0);
    krug(4, (a, i) => rast(dodaj(g, kugla(0.5), sjaj(0xff5a14, 0.8), Math.cos(a) * 0.125, 0.35 - (i % 2) * 0.03, Math.sin(a) * 0.125, Math.sin(a) * 0.54, 0, -Math.cos(a) * -0.54), 0.045, 0.2, 0.045));
    for (let i = 0; i < 6; i++) {
      const p = dodaj(g, okt(0.024), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd23f : 0xff5a14 }));
      p.castShadow = false;
      zivo(p, (t) => {
        const u = (t * 0.6 + i / 6) % 1;
        p.position.set(Math.cos(i * 2.1) * u * 0.14, 0.43 + u * 0.32 - u * u * 0.22, Math.sin(i * 2.1) * u * 0.14);
        p.scale.setScalar(1.2 - u);
      });
    }
  },
  g_ledena(g) {
    const led = mat(0xaee6ff, { emissive: 0x2f6f9a, transparent: true, opacity: 0.88 });
    dodaj(g, cijev(0.185, 0.17, 0.06), mat(0xd8f4ff, { emissive: 0x2f5f80, ...dvo }), 0, 0.2, 0);
    krug(11, (a, i) => dodaj(g, stozac(0.034, i === 0 ? 0.36 : i % 2 ? 0.15 : 0.24, 5), led, Math.sin(a) * 0.178, 0.22 + (i === 0 ? 0.18 : i % 2 ? 0.075 : 0.12), Math.cos(a) * 0.178, Math.cos(a) * 0.16, 0, -Math.sin(a) * 0.16));
    dodaj(g, okt(0.04), sjaj(0x4fa8ff), 0, 0.215, 0.19);
  },
  g_torta(g) {
    dodaj(g, valjak(0.2, 0.2, 0.1, 22), mat(0xf7d9a8), 0, 0.23, 0);
    dodaj(g, valjak(0.205, 0.205, 0.035, 22), mat(0xff9fc8), 0, 0.29, 0);
    krug(8, (a, i) => dodaj(g, kugla(0.027), mat(0xff9fc8), Math.cos(a) * 0.196, 0.262 - (i % 2) * 0.018, Math.sin(a) * 0.196));
    dodaj(g, valjak(0.125, 0.125, 0.08, 20), mat(0xfff6ea), 0, 0.345, 0);
    krug(6, (a) => dodaj(g, kugla(0.02), mat(0xd9202f), Math.cos(a) * 0.105, 0.395, Math.sin(a) * 0.105));
    dodaj(g, valjak(0.014, 0.014, 0.1, 8), mat(0x5fb8ff), 0, 0.43, 0);
    const p = rast(dodaj(g, kugla(0.02), new THREE.MeshBasicMaterial({ color: 0xffc23f }), 0, 0.505, 0), 0.8, 1.7, 0.8);
    p.castShadow = false;
    zivo(p, (t) => p.scale.set(0.8, 1.6 + Math.sin(t * 11) * 0.25, 0.8));
  },
};

// ---------------------------------------------------------------- oči
const stakla = (g, geometrija, m, { x = 0.085, y = 0.055, z = 0.226, okvir = null, ruc = 0x24222c } = {}) => {
  for (const s of [-1, 1]) {
    dodaj(g, geometrija, m, s * x, y, z, 0, s * 0.18);
    if (okvir) dodaj(g, okvir[0], okvir[1], s * x, y, z, 0, s * 0.18);
    dodaj(g, kutija(0.012, 0.014, 0.2), mat(ruc), s * 0.178, y + 0.01, 0.1, 0, s * 0.12);
  }
  dodaj(g, kutija(0.05, 0.012, 0.012), mat(ruc), 0, y + 0.015, z + 0.012);
};
const OCI = {
  o_sunce(g) {
    stakla(g, geo('sunceSt', () => {
      const q = new THREE.CylinderGeometry(0.068, 0.056, 0.016, 4, 1, false, PI / 4);
      q.rotateX(PI / 2);
      q.scale(1.25, 0.95, 1);
      return q;
    }), mat(0x16161e, { emissive: 0x0a0a18 }));
    dodaj(g, kutija(0.3, 0.018, 0.018), mat(0x16161e), 0, 0.105, 0.23);
    for (const s of [-1, 1]) dodaj(g, kutija(0.008, 0.055, 0.004), mat(0x9ab0d0), s * 0.085 + 0.02, 0.06, 0.24, 0, s * 0.18, -0.5);
  },
  o_srca: (g) => stakla(g, srce(0.062, 0.018), mat(0xff3f6a, { emissive: 0x5a0a20 }), { ruc: 0xc42048 }),
  o_zvijezde: (g) => stakla(g, zvijezda(0.085, 0.018), mat(0xffc81f, { emissive: 0x6a4800 }), { ruc: 0xe09a1a }),
  o_okrugle: (g) => stakla(g, valjak(0.052, 0.052, 0.004, 20), staklo(0xcfe8ff, 0.12), { okvir: [obruc(0.056, 0.009), mat(0x1c1a20)], ruc: 0x1c1a20, z: 0.205 }),
  o_monokl(g) {
    dodaj(g, obruc(0.06, 0.011), zlato(), 0.085, 0.055, 0.205, 0, 0.18);
    for (let i = 0; i < 9; i++) dodaj(g, kugla(0.0085), zlato(), 0.145 + i * 0.006, 0.02 - i * 0.022, 0.19 - i * 0.012);
    for (const s of [-1, 1]) rast(dodaj(g, kugla(0.5), mat(0x3a2418), s * 0.045, -0.055, 0.345, 0, s * 0.3, s * 0.35), 0.1, 0.03, 0.03);
  },
  o_ronilac(g) {
    dodaj(g, geo('maskaRon', () => new THREE.TorusGeometry(0.1, 0.022, 8, 26)), mat(0x1f8ad0), 0, 0.055, 0.195).scale.set(1.62, 0.82, 1.3);
    rast(dodaj(g, valjak(0.1, 0.1, 0.01, 26), staklo(0x9fe8ff, 0.32), 0, 0.055, 0.2, PI / 2), 1.6, 1, 0.8).castShadow = false;
    dodaj(g, obruc(0.19, 0.014), mat(0x14507a), 0, 0.055, 0.0, PI / 2);
    dodaj(g, valjak(0.018, 0.018, 0.34, 8), mat(0xffb01f), 0.225, 0.17, 0.04);
    dodaj(g, valjak(0.024, 0.024, 0.05, 8), mat(0xff5a2a), 0.225, 0.35, 0.04);
  },
  o_pilot(g) {
    const koza = mat(0x7a4a28);
    dodaj(g, obruc(0.192, 0.02), koza, 0, 0.12, -0.005, PI / 2 - 0.15);
    for (const s of [-1, 1]) {
      dodaj(g, valjak(0.068, 0.06, 0.05, 18), mat(0xb8843a, { emissive: 0x2a1a00 }), s * 0.078, 0.145, 0.17, PI / 2 - 0.35);
      dodaj(g, valjak(0.052, 0.052, 0.054, 18), mat(0x4a8a9a, { emissive: 0x123a44 }), s * 0.078, 0.147, 0.174, PI / 2 - 0.35);
    }
    dodaj(g, kutija(0.04, 0.02, 0.02), koza, 0, 0.15, 0.19);
  },
  o_vizir(g) {
    dodaj(g, geo('vizir', () => new THREE.CylinderGeometry(0.245, 0.24, 0.1, 24, 1, true, -1.3, 2.6)), mat(0x1a2230, dvo), 0, 0.06, 0.0);
    const s = dodaj(g, kutija(0.05, 0.02, 0.012), new THREE.MeshBasicMaterial({ color: 0xff3040 }));
    s.castShadow = false;
    zivo(s, (t) => {
      const a = Math.sin(t * 2.4) * 0.75;
      s.position.set(Math.sin(a) * 0.246, 0.06, Math.cos(a) * 0.246);
      s.rotation.y = a;
    });
    for (const q of [-1, 1]) dodaj(g, valjak(0.038, 0.038, 0.03, 6), srebro(), q * 0.235, 0.06, 0.05, 0, 0, PI / 2);
  },
};

// ---------------------------------------------------------------- vrat
// točka na obruču oko vrata; a = 0 je sprijeda dolje
const naVratu = (a, R = VRAT.R) => new THREE.Vector3(Math.sin(a) * R, -Math.cos(a) * R, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), VRAT.nagib).add(new THREE.Vector3(0, VRAT.y, VRAT.z));
const niz = (n, f) => krug(n, (a, i) => f(naVratu(a), i, a));
const VRATNI = {
  v_biseri(g) {
    niz(22, (p, i) => dodaj(g, kugla(0.034), mat(0xfff4ea, { emissive: 0x3a302c }), p.x, p.y, p.z).scale.setScalar(i === 0 ? 1.5 : 1));
  },
  v_zvono(g) {
    okoVrata(g, 0.035, mat(0x7a2a24));
    niz(8, (p, i) => i && i < 8 && dodaj(g, zvijezda(0.026, 0.03), mat(0xffffff), p.x * 1.1, p.y, p.z + 0.03));
    const k = grupa(g, 0, 0.6, 0.6);
    const z = dodaj(k, geo('zvonoAlp', () => new THREE.LatheGeometry([[0.03, 0], [0.062, -0.03], [0.072, -0.1], [0.1, -0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 18)), mat(0xe0a83a, { emissive: 0x3a2400, ...dvo }));
    dodaj(k, kugla(0.026), mat(0x6a4a1a), 0, -0.14, 0);
    dodaj(k, kugla(0.03), mat(0xe0a83a), 0, 0, 0);
    zivo(z, (t) => (k.rotation.z = Math.sin(t * 3) * 0.16));
  },
  v_medalja(g) {
    okoVrata(g, 0.024, mat(0x2456b8));
    for (const s of [-1, 1]) dodaj(g, kutija(0.045, 0.13, 0.012), mat(s > 0 ? 0xd0242f : 0x2456b8), s * 0.028, 0.58, 0.608, 0.1, 0, -s * 0.32);
    dodaj(g, valjak(0.082, 0.082, 0.024, 24), zlato(), 0, 0.46, 0.605, PI / 2 + 0.08);
    dodaj(g, obruc(0.074, 0.009), mat(0xb8862a), 0, 0.46, 0.62, 0.08);
    dodaj(g, zvijezda(0.05), mat(0xfff0b0, { emissive: 0x6a5000 }), 0, 0.46, 0.622, 0.08);
  },
  v_lanac(g) {
    niz(18, (p, i, a) => dodaj(g, obruc(0.036, 0.013), zlato(), p.x, p.y, p.z, VRAT.nagib + (i % 2 ? PI / 2 : 0), 0, a));
    const k = dodaj(g, valjak(0.085, 0.085, 0.03, 6), zlato(), 0, 0.53, 0.6, PI / 2);
    rast(dodaj(k, kugla(0.03), mat(0x8a5a12), 0, 0.018, 0.015), 1.2, 0.4, 1);
    for (const [x, z] of [[-0.036, -0.012], [-0.013, -0.035], [0.013, -0.035], [0.036, -0.012]]) rast(dodaj(k, kugla(0.012), mat(0x8a5a12), x, 0.018, z), 1, 0.5, 1.3);
  },
  v_hawaii(g) {
    okoVrata(g, 0.026, mat(0x3f8f45));
    const b = [0xff5f9a, 0xffffff, 0xff9f3f, 0xb46aff];
    niz(15, (p, i, a) => {
      const c = cvijet(g, p.x * 1.08, p.y, p.z, b[i % 4], 1.45);
      c.rotation.set(-0.4, Math.atan2(p.x, p.z - VRAT.z + 0.05), 0);
      c.rotation.z = a;
    });
  },
  v_dukati(g) {
    okoVrata(g, 0.018, mat(0xb8202f));
    for (let r = 0; r < 3; r++) for (let i = -3 + r; i <= 3 - r; i++) {
      const m = dodaj(g, valjak(0.036, 0.036, 0.01, 16), zlato(), i * 0.068, 0.62 - r * 0.068 + i * i * 0.012, 0.605 - i * i * 0.013 - r * 0.004, PI / 2 + 0.1);
      dodaj(m, obruc(0.026, 0.004), mat(0xb8862a), 0, 0.007, 0, PI / 2);
    }
    rast(dodaj(g, valjak(0.06, 0.06, 0.014, 20), zlato(), 0, 0.4, 0.59, PI / 2 + 0.1), 1, 1, 1);
  },
  v_kobasice(g) {
    niz(10, (p, i, a) => {
      const k = dodaj(g, geo('kobasica', () => new THREE.CapsuleGeometry(0.034, 0.085, 5, 10)), mat(i % 2 ? 0xa83a24 : 0xc2502f), p.x, p.y, p.z);
      k.rotation.set(VRAT.nagib, 0, a + PI / 2);
    });
    dodaj(g, geo('kobasica', () => new THREE.CapsuleGeometry(0.034, 0.085, 5, 10)), mat(0xa83a24), 0.03, 0.53, 0.6, 0, 0, 0.25).scale.setScalar(1.25);
  },
  v_griva(g) {
    const b = [0xc26a1f, 0xe08a2f, 0xa8521a];
    for (let r = 0; r < 2; r++) krug(18, (a, i) => {
      const p = naVratu(a + r * 0.17, 0.25 + r * 0.05);
      const m = dodaj(g, stozac(0.062, 0.2, 6), mat(b[(i + r) % 3]), p.x, p.y + 0.02 - r * 0.02, p.z - r * 0.07);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(a), -Math.cos(a) * 0.75, -0.35).normalize());
    });
  },
  v_kravata(g) {
    okoVrata(g, 0.03, mat(0xffffff));
    dodaj(g, valjak(0.045, 0.03, 0.06, 4), mat(0xb8202f), 0, 0.62, 0.62, 0, PI / 4);
    const k = dodaj(g, oblik('kravata', (s) => {
      s.moveTo(-0.028, 0);
      s.lineTo(0.028, 0);
      s.lineTo(0.068, -0.25);
      s.lineTo(0, -0.32);
      s.lineTo(-0.068, -0.25);
    }), mat(0xb8202f), 0, 0.6, 0.615, 0.12);
    for (let i = 0; i < 6; i++) dodaj(k, kutija(0.028, 0.028, 0.006), mat(i % 2 ? 0xffffff : 0xe8e8f0), (i % 2 ? 0.018 : -0.018), -0.07 - i * 0.033, 0.012);
  },
  v_kristal(g) {
    niz(14, (p, i) => i && dodaj(g, kugla(0.018), mat(0x3a2a4a), p.x, p.y, p.z));
    okoVrata(g, 0.009, mat(0x3a2a4a));
    const k = grupa(g, 0, 0.52, 0.62);
    const o = rast(dodaj(k, okt(0.075), new THREE.MeshBasicMaterial({ color: 0x7dffd8 })), 0.75, 1.35, 0.75);
    dodaj(k, obruc(0.07, 0.01), srebro(), 0, 0.015, 0, PI / 2);
    rast(dodaj(k, kugla(0.13), staklo(0x7dffd8, 0.16)), 1, 1.2, 1).castShadow = false;
    zivo(o, (t) => {
      o.rotation.y = t;
      o.material.color.setHSL(0.45 + Math.sin(t * 0.5) * 0.12, 1, 0.7);
    });
  },
};

// ---------------------------------------------------------------- leđa
const remenje = (g, b = 0x5a3a24) => {
  for (const z of [0.1, -0.2]) dodaj(g, obruc(0.265, 0.016), mat(b), 0, 0.67, z);
};
const plamen = (g, x, y, z, k = 1, rx = 0) => {
  const p = grupa(g, x, y, z);
  p.rotation.x = rx;
  const v = dodaj(p, stozac(0.05 * k, 0.2 * k, 9), new THREE.MeshBasicMaterial({ color: 0xff7a1f, transparent: true, opacity: 0.7, depthWrite: false }), 0, 0.1 * k, 0);
  const u = dodaj(p, stozac(0.03 * k, 0.13 * k, 8), new THREE.MeshBasicMaterial({ color: 0xffe25a }), 0, 0.065 * k, 0);
  v.castShadow = u.castShadow = false;
  const f = Math.random() * 6;
  zivo(v, (t) => p.scale.set(1, 1 + Math.sin(t * 13 + f) * 0.22, 1));
  return p;
};
const opnaKrila = (key, tocke) => plocha(key, tocke);
const LEDA = {
  l_raketa(g) {
    remenje(g, 0x3a3a48);
    for (const s of [-1, 1]) {
      dodaj(g, valjak(0.075, 0.075, 0.42, 16), mat(0xf4f4f8), s * 0.09, 0.98, -0.06, PI / 2);
      dodaj(g, stozac(0.075, 0.14, 16), mat(0xe8402f), s * 0.09, 0.98, 0.22, PI / 2);
      dodaj(g, valjak(0.045, 0.068, 0.07, 14), mat(0x4a4e5a), s * 0.09, 0.98, -0.3, PI / 2);
      dodaj(g, valjak(0.0765, 0.0765, 0.05, 16), mat(0x2f7fd0), s * 0.09, 0.98, 0.06, PI / 2);
      dodaj(g, kutija(0.12, 0.015, 0.14), mat(0xe8402f), s * 0.19, 0.98, -0.2, 0, s * 0.35);
      plamen(g, s * 0.09, 0.98, -0.33, 1.1, -PI / 2);
    }
  },
  l_pcela(g) {
    remenje(g, 0x2a2018);
    for (let i = 0; i < 4; i++) dodaj(g, obruc(0.262 - Math.abs(i - 1.5) * 0.008, 0.03), mat(i % 2 ? 0x1f1a14 : 0xffc81f), 0, 0.66, 0.0 - i * 0.085);
    krila(g, () => {
      const k = new THREE.Group();
      const m = staklo(0xe8f6ff, 0.62);
      rast(dodaj(k, kugla(0.5), m, 0.24, 0.1, 0, 0, 0, 0.35), 0.48, 0.02, 0.22);
      rast(dodaj(k, kugla(0.5), m, 0.18, 0.04, -0.16, 0, 0.35, 0.2), 0.34, 0.02, 0.16);
      return k;
    }, { brzina: 26, mah: 0.24, dizanje: 0.35 });
    dodaj(g, stozac(0.035, 0.12, 8), mat(0x1f1a14), 0, 0.72, -0.62, -PI / 2);
  },
  l_vila(g) {
    const m = mat(0x9affd8, { transparent: true, opacity: 0.72, emissive: 0x2f9a7a, ...dvo });
    krila(g, () => {
      const k = new THREE.Group();
      dodaj(k, oblik('vilaG', (s) => {
        s.moveTo(0, 0);
        s.bezierCurveTo(0.05, 0.4, 0.4, 0.62, 0.62, 0.6);
        s.bezierCurveTo(0.6, 0.35, 0.35, 0.05, 0, 0);
      }, 0.006), m);
      dodaj(k, oblik('vilaD', (s) => {
        s.moveTo(0, 0);
        s.bezierCurveTo(0.2, 0.05, 0.42, -0.05, 0.46, -0.2);
        s.bezierCurveTo(0.3, -0.3, 0.1, -0.2, 0, 0);
      }, 0.006), m);
      for (const [x, y] of [[0.2, 0.25], [0.36, 0.42], [0.5, 0.52], [0.3, -0.12]]) dodaj(k, okt(0.022), new THREE.MeshBasicMaterial({ color: 0xffffff }), x, y, 0.012).castShadow = false;
      k.rotation.y = 0.45;
      return k;
    }, { brzina: 6, mah: 0.3, dizanje: 0.2 });
  },
  l_feniks(g) {
    const b = [0xffd23f, 0xff8a1f, 0xe83a1f, 0xa81a3a];
    krila(g, () => {
      const k = new THREE.Group();
      for (let r = 0; r < 4; r++) for (let i = 0; i < 7 - r; i++) {
        const l = 0.3 + r * 0.1 - i * 0.012;
        const a = -1.0 + i * 0.26;
        rast(dodaj(k, kugla(0.5), sjaj(b[r], 0.55), 0.08 + i * 0.095 + Math.sin(a) * l * 0.35, 0.08 + i * 0.045 - Math.cos(a) * l * 0.4, -r * 0.014, 0, 0, a), 0.085, l, 0.025);
      }
      rast(dodaj(k, kugla(0.5), sjaj(0xffe88a, 0.6), 0.34, 0.2, 0.02, 0, 0, 0.42), 0.78, 0.08, 0.07);
      k.rotation.y = 0.4;
      return k;
    }, { brzina: 2.6, mah: 0.32, dizanje: 0.42 });
    for (const x of [-0.05, 0.05]) plamen(g, x, 0.9, -0.12 - x, 0.9);
  },
  l_mehanicka(g) {
    remenje(g);
    const mj = mat(0xb8803a, { emissive: 0x2a1800 });
    dodaj(g, kutija(0.22, 0.1, 0.3), mat(0x6a4a2a), 0, 0.93, -0.03);
    for (const [x, z, r, s] of [[-0.05, 0.05, 0.07, 1], [0.05, -0.08, 0.055, -1.3]]) {
      const k = grupa(g, x, 0.99, z);
      const o = dodaj(k, valjak(r * 0.75, r * 0.75, 0.02, 14), zlato());
      krug(8, (a) => dodaj(k, kutija(0.02, 0.018, 0.02), zlato(), Math.cos(a) * r * 0.85, 0, Math.sin(a) * r * 0.85, 0, -a));
      zivo(o, (t) => (k.rotation.y = t * 1.6 * s));
    }
    krila(g, () => {
      const k = new THREE.Group();
      dodaj(k, valjak(0.018, 0.024, 0.8, 8), mj, 0.38, 0.12, 0, 0, 0, -PI / 2 + 0.3);
      for (let i = 0; i < 6; i++) {
        const l = 0.42 - i * 0.045;
        dodaj(k, kutija(0.085, l, 0.012), i % 2 ? srebro() : mj, 0.12 + i * 0.12, 0.03 + i * 0.037 - l / 2, 0, 0, 0, 0.1 + i * 0.07);
        dodaj(k, kugla(0.017), zlato(), 0.12 + i * 0.12, 0.03 + i * 0.037, 0.018);
      }
      k.rotation.y = 0.35;
      return k;
    }, { brzina: 2, mah: 0.26, dizanje: 0.4 });
  },
  l_sismis(g) {
    krila(g, () => {
      const k = new THREE.Group();
      dodaj(k, opnaKrila('sismis', [[0, 0.05], [0.2, 0.2], [0.24, 0.3], [0.28, 0.2], [0.62, 0.16], [0.52, 0.0], [0.42, 0.06], [0.34, -0.1], [0.23, -0.02], [0.12, -0.14], [0.06, -0.04]]), mat(0x3a2a52, { ...dvo, emissive: 0x140a24 }));
      k.rotation.y = 0.35;
      k.scale.setScalar(1.35);
      return k;
    }, { brzina: 7, mah: 0.4, dizanje: 0.45 });
  },
  l_kornjaca(g) {
    remenje(g);
    rast(dodaj(g, kupola(0.31), mat(0x4a8a3a), 0, 0.83, -0.08), 0.95, 0.75, 1.25);
    dodaj(g, obruc(0.3, 0.03), mat(0xd8c07a), 0, 0.84, -0.08, PI / 2).scale.set(0.95, 1.25, 1);
    const p = mat(0x2f6428);
    dodaj(g, valjak(0.09, 0.105, 0.03, 6), p, 0, 1.055, -0.08);
    krug(6, (a) => {
      const m = dodaj(g, valjak(0.065, 0.08, 0.03, 6), p, Math.sin(a) * 0.185, 0.985, -0.08 + Math.cos(a) * 0.24);
      m.rotation.set(Math.cos(a) * 0.62, 0, -Math.sin(a) * 0.68);
    });
  },
  l_tambura(g) {
    const d = mat(0xb8702f);
    dodaj(g, obruc(0.29, 0.014), mat(0xc4202f), 0, 0.7, 0, 0.15, 0, 0);
    const k = grupa(g, 0, 0.98, -0.1);
    k.rotation.set(-PI / 2 + 0.1, 0, 0.5);
    rast(dodaj(k, kugla(0.15), d, 0, -0.12, 0), 1, 1.25, 0.42);
    dodaj(k, valjak(0.035, 0.035, 0.012, 16), mat(0x2a1810), 0, -0.08, 0.062, PI / 2);
    dodaj(k, kutija(0.04, 0.42, 0.03), mat(0x5a3218), 0, 0.24, 0.04);
    dodaj(k, kutija(0.075, 0.12, 0.03), mat(0x5a3218), 0, 0.49, 0.03, -0.2);
    for (const s of [-1, 1]) for (const y of [0.46, 0.52]) dodaj(k, kugla(0.013), mat(0xfff3de), s * 0.05, y, 0.03);
    for (let i = 0; i < 4; i++) dodaj(k, kutija(0.003, 0.6, 0.003), mat(0xf4f4f8), -0.012 + i * 0.008, 0.14, 0.068);
    dodaj(k, kutija(0.09, 0.016, 0.02), mat(0x2a1810), 0, -0.17, 0.066);
  },
  l_baloni(g) {
    remenje(g, 0xffffff);
    const k = grupa(g, 0, 0.92, -0.08);
    const b = [0xff4f5f, 0xffc81f, 0x3fb0ff, 0x6fd66b, 0xc07aff];
    b.forEach((c, i) => {
      const x = Math.cos(i * 1.26) * 0.15 * (i ? 1 : 0);
      const z = Math.sin(i * 1.26) * 0.15 * (i ? 1 : 0);
      const y = 0.52 + (i % 2) * 0.1 + (i ? 0 : 0.14);
      const m = dodaj(k, kugla(0.105), mat(c, { emissive: c, emissiveIntensity: 0.14 }), x, y, z);
      m.scale.y = 1.2;
      const v = dodaj(k, valjak(0.004, 0.004, 1, 4), mat(0xf4f4f8), x / 2, (y - 0.12) / 2, z / 2);
      v.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y - 0.12, z).normalize());
      v.scale.y = Math.hypot(x, y - 0.12, z);
      if (!i) zivo(m, (t) => k.rotation.set(Math.sin(t * 1.3) * 0.08, 0, Math.sin(t * 1.7) * 0.1));
    });
  },
  l_jezinac(g) {
    for (let r = 0; r < 7; r++) for (let i = -3; i <= 3; i++) {
      const a = i * 0.36 + (r % 2) * 0.18;
      const m = dodaj(g, stozac(0.028, 0.19, 6), mat((r + i) % 2 ? 0x5a4030 : 0xd8b88a), Math.sin(a) * 0.23, 0.67 + Math.cos(a) * 0.23, 0.2 - r * 0.1);
      m.rotation.set(-0.45, 0, -a);
    }
  },
  l_dinosaur(g) {
    const b = [0x3f9a5a, 0xf08a2f];
    for (let i = 0; i < 7; i++) {
      const v = 0.11 + Math.sin(((i + 0.8) / 7.6) * PI) * 0.17;
      for (const [k, c] of [[1, b[0]], [0.6, b[1]]]) dodaj(g, oblik('dinoPloca', (s) => {
        s.moveTo(-0.4, 0);
        s.lineTo(-0.5, 0.5);
        s.lineTo(0, 1);
        s.lineTo(0.5, 0.5);
        s.lineTo(0.4, 0);
      }, 0.08), mat(c), (i % 2 ? 0.035 : -0.035), 0.87, 0.26 - i * 0.115, 0, PI / 2, 0).scale.set(v * k, v * k, k === 1 ? 0.3 : 0.42);
    }
  },
  l_ronilac(g) {
    remenje(g, 0x24222c);
    for (const s of [-1, 1]) {
      dodaj(g, geo('boca', () => new THREE.CapsuleGeometry(0.075, 0.3, 6, 14)), mat(0xffb81f), s * 0.085, 0.97, -0.07, PI / 2);
      dodaj(g, valjak(0.022, 0.03, 0.05, 10), srebro(), s * 0.085, 0.97, 0.18, PI / 2);
      dodaj(g, obruc(0.077, 0.01), mat(0x24222c), s * 0.085, 0.97, -0.1);
    }
    dodaj(g, valjak(0.012, 0.012, 0.17, 6), mat(0x24222c), 0, 0.97, 0.2, 0, 0, PI / 2);
    dodaj(g, luk(0.17, 0.012, PI), mat(0x24222c), 0.17, 0.92, 0.26, 0, PI / 2 - 0.5, 0.3);
    for (let i = 0; i < 4; i++) {
      const m = dodaj(g, kugla(0.022), staklo(0xbfefff, 0.7), 0, 1.1, 0.2);
      m.castShadow = false;
      zivo(m, (t) => {
        const u = (t * 0.5 + i / 4) % 1;
        m.position.set(Math.sin(t * 3 + i * 2) * 0.03, 1.02 + u * 0.45, 0.2);
        m.scale.setScalar(0.5 + u);
      });
    }
  },
  l_stijeg(g) {
    remenje(g);
    dodaj(g, valjak(0.014, 0.016, 0.85, 8), mat(0x7a4a26), 0, 1.3, -0.15);
    dodaj(g, stozac(0.03, 0.08, 6), zlato(), 0, 1.76, -0.15);
    const tk = dodaj(g, geo('stijeg', () => {
      const q = new THREE.PlaneGeometry(0.46, 0.32, 10, 4);
      q.translate(0.23, 0, 0);
      return q;
    }), mat(0x2f6fc0, dvo), 0, 1.54, -0.15, 0, PI / 2);
    dodaj(tk, kutija(0.44, 0.05, 0.004), mat(0xffffff), 0.23, -0.03, 0);
    dodaj(tk, zvijezda(0.055, 0.006), mat(0xffd23f), 0.22, 0.075, 0);
    zivo(tk, (t) => (tk.rotation.y = PI / 2 + Math.sin(t * 3.4) * 0.22));
  },
  l_galaksija(g) {
    okoVrata(g, 0.024, srebro());
    const k = grupa(g, 0, 1.0, 0.12);
    const pl = dodaj(k, geo('galPlast', () => {
      const p = new THREE.PlaneGeometry(0.56, 1.05, 10, 14);
      const a = p.attributes.position;
      const boje = new Float32Array(a.count * 3);
      const c = new THREE.Color();
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i);
        const u = 0.5 - a.getY(i) / 1.05;
        const w = x * (0.8 + u * 0.75);
        a.setXYZ(i, w, -w * w * 2 - u * u * 0.05 + Math.sin(u * 8 + x * 6) * 0.04 * u, -u * 1.02);
        c.setHSL(0.62 + u * 0.24 + Math.sin(x * 9) * 0.04, 0.75, 0.2 + u * 0.16);
        c.toArray(boje, i * 3);
      }
      p.setAttribute('color', new THREE.BufferAttribute(boje, 3));
      p.computeVertexNormals();
      return p;
    }), mat(0xffffff, { vertexColors: true, emissive: 0x1a0a3a, ...dvo }));
    zivo(pl, (t) => (k.rotation.x = 0.1 + Math.sin(t * 2.6) * 0.05));
    for (let i = 0; i < 22; i++) {
      const u = 0.12 + ((i * 0.377) % 0.85);
      const x = (((i * 0.619) % 1) - 0.5) * 0.44 * (0.8 + u * 0.75);
      const m = dodaj(k, okt(0.013), new THREE.MeshBasicMaterial({ color: i % 3 ? 0xffffff : 0xffe08a }), x, 0.025 - x * x * 2 - u * u * 0.05 + Math.sin(u * 8 + x * 5) * 0.04 * u, -u * 1.02);
      m.castShadow = false;
      if (i % 2) zivo(m, (t) => m.scale.setScalar(0.8 + Math.sin(t * 3 + i) * 0.6));
    }
  },
  l_poklon(g) {
    dodaj(g, kutija(0.3, 0.24, 0.3), mat(0x2fa06a), 0, 1.0, -0.08);
    dodaj(g, kutija(0.33, 0.06, 0.33), mat(0x38bd7d), 0, 1.13, -0.08);
    const c = mat(0xe8304a);
    dodaj(g, kutija(0.06, 0.31, 0.335), c, 0, 1.01, -0.08);
    dodaj(g, kutija(0.335, 0.31, 0.06), c, 0, 1.01, -0.08);
    for (const s of [-1, 1]) dodaj(g, obruc(0.055, 0.018), c, s * 0.055, 1.2, -0.08, 0, 0.3, s * 0.6).scale.y = 0.75;
    remenje(g, 0xe8304a);
  },
};

// ---------------------------------------------------------------- šape (g po nozi, i = 0..3)
const SAPE = {
  s_cizme(g) {
    const c = mat(0xe83a4a);
    dodaj(g, valjak(0.085, 0.075, 0.17, 14), c, 0, -0.36, 0);
    rast(dodaj(g, kugla(0.09), c, 0, -0.465, 0.035), 1, 0.72, 1.25);
    dodaj(g, obruc(0.085, 0.017), mat(0xffffff), 0, -0.275, 0, PI / 2);
    rast(dodaj(g, valjak(0.095, 0.095, 0.022, 16), mat(0x5a1a24), 0, -0.52, 0.035), 1, 1, 1.25);
  },
  s_vatra(g, i) {
    krug(5, (a) => plamen(g, Math.cos(a + i) * 0.075, -0.5, 0.02 + Math.sin(a + i) * 0.085, 0.8));
  },
  s_led(g) {
    const l = mat(0xaee6ff, { emissive: 0x2f7faa, transparent: true, opacity: 0.88 });
    dodaj(g, valjak(0.09, 0.1, 0.05, 7), l, 0, -0.49, 0.03);
    krug(7, (a, i) => dodaj(g, stozac(0.026, 0.11 + (i % 3) * 0.035, 5), l, Math.cos(a) * 0.085, -0.43, 0.02 + Math.sin(a) * 0.09, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35));
  },
  s_zlato(g, i) {
    for (const y of [-0.33, -0.375]) dodaj(g, obruc(0.072, 0.014), zlato(), 0, y, 0, PI / 2);
    dodaj(g, okt(0.028), sjaj([0xff4060, 0x40a0ff, 0x50e080, 0xc070ff][i]), 0, -0.352, 0.082);
  },
  s_opanci(g) {
    const k = mat(0x8a5228);
    rast(dodaj(g, kugla(0.09), k, 0, -0.485, 0.035), 1, 0.55, 1.3);
    dodaj(g, stozac(0.03, 0.09, 8), k, 0, -0.44, 0.15, -0.5);
    for (let i = 0; i < 3; i++) dodaj(g, obruc(0.068, 0.009), mat(i % 2 ? 0xc4202f : 0x5a3218), 0, -0.4 + i * 0.045, 0, PI / 2 + (i % 2 ? 0.25 : -0.25));
  },
  s_krila(g, i) {
    const s = g.userData.strana || (i % 2 ? 1 : -1);
    dodaj(g, obruc(0.07, 0.013), zlato(), 0, -0.39, 0, PI / 2);
    const k = grupa(g, s * 0.06, -0.38, 0);
    let prvi = null;
    for (let j = 0; j < 3; j++) {
      const m = rast(dodaj(k, kugla(0.5), mat(0xffffff, { emissive: 0x3a3a48 }), s * 0.03, 0.07 - j * 0.035, -0.045 - j * 0.004, -0.75 - j * 0.35, 0, -s * 0.35), 0.035, 0.22 - j * 0.045, 0.07);
      prvi ||= m;
    }
    zivo(prvi, (t) => (k.rotation.z = s * Math.sin(t * 8 + i) * 0.25));
  },
};

// ---------------------------------------------------------------- rep (prvi dio repa, prema -z)
const REP = {
  r_plamen(g) {
    const gore = new THREE.Vector3(0, 1, 0);
    dodaj(g, obruc(0.07, 0.014), mat(0x4a2a24), 0, 0, -0.12);
    krug(6, (a) => plamen(g, Math.cos(a) * 0.065, Math.sin(a) * 0.065, -0.12, 0.85).quaternion.setFromUnitVectors(gore, new THREE.Vector3(Math.cos(a), Math.sin(a), -0.7).normalize()));
  },
  r_zvoncic(g) {
    dodaj(g, obruc(0.075, 0.018), mat(0xc4202f), 0, 0, -0.12);
    const k = grupa(g, 0, -0.09, -0.12);
    const z = dodaj(k, kugla(0.05), zlato(), 0, -0.03, 0);
    dodaj(k, kutija(0.075, 0.008, 0.012), mat(0x4a3200), 0, -0.05, 0.035);
    zivo(z, (t) => (k.rotation.z = Math.sin(t * 5) * 0.3));
  },
  r_zvijezda(g) {
    const k = grupa(g, 0, 0.17, -0.14);
    const z = dodaj(k, zvijezda(0.085, 0.035), new THREE.MeshBasicMaterial({ color: 0xffe25a }));
    for (const s of [-1, 1]) dodaj(k, okt(0.022), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * 0.12, s * 0.04, 0);
    zivo(z, (t) => {
      k.rotation.y = t * 1.8;
      k.position.y = 0.17 + Math.sin(t * 2.4) * 0.02;
    });
  },
  r_propeler(g) {
    dodaj(g, obruc(0.075, 0.016), mat(0x4a4e5a), 0, 0, -0.12);
    dodaj(g, valjak(0.018, 0.018, 0.1, 8), mat(0x4a4e5a), 0, 0.12, -0.12);
    const k = grupa(g, 0, 0.18, -0.12);
    const o = dodaj(k, kugla(0.03), mat(0xe8402f));
    for (let i = 0; i < 3; i++) {
      const l = grupa(k);
      l.rotation.y = (i / 3) * PI * 2;
      rast(dodaj(l, kugla(0.5), mat(0xffd23f), 0.11, 0, 0, 0.4), 0.19, 0.014, 0.065);
    }
    zivo(o, (t) => (k.rotation.y = t * 12));
  },
  r_cvijet(g) {
    dodaj(g, obruc(0.072, 0.014), mat(0x3f8f45), 0, 0, -0.12);
    const c = grupa(g, 0, 0.1, -0.12);
    c.rotation.x = -PI / 2 - 0.65;
    krug(8, (a) => rast(dodaj(c, kugla(0.05), mat(0xffb81f), Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0, 0, 0, a), 1.1, 0.55, 0.25));
    rast(dodaj(c, kugla(0.05), mat(0x5a3218)), 1, 1, 0.5);
    for (const s of [-1, 1]) rast(dodaj(g, kugla(0.05), mat(0x4faf55), s * 0.09, 0.05, -0.12, 0, 0, s * 0.5), 1.1, 0.25, 0.6);
  },
  r_balon(g) {
    dodaj(g, obruc(0.072, 0.01), mat(0xffffff), 0, 0, -0.12);
    const k = grupa(g, 0, 0.06, -0.12);
    dodaj(k, valjak(0.004, 0.004, 0.36, 4), mat(0xffffff), 0, 0.18, 0);
    const b = dodaj(k, srce(0.13, 0.07), mat(0xff4f7a, { emissive: 0x5a1024 }), 0, 0.47, 0);
    zivo(b, (t) => {
      k.rotation.x = 0.25 + Math.sin(t * 1.6) * 0.12;
      b.rotation.y = Math.sin(t) * 0.7;
    });
  },
};

// ---------------------------------------------------------------- sjaj oko psa
const kruzi = (g, n, napravi, { R = 0.62, y = 0.75, brzina = 0.8, val = 0.12 } = {}) => {
  for (let i = 0; i < n; i++) {
    const k = grupa(g);
    const m = napravi(k, i);
    k.traverse((o) => {
      o.castShadow = false;
    });
    zivo(m, (t) => {
      const a = t * brzina + (i / n) * PI * 2;
      k.position.set(Math.cos(a) * R, y + Math.sin(a * 2 + i) * val, Math.sin(a) * R - 0.02);
      k.rotation.y = -a;
    });
  }
};
const sv = (b) => new THREE.MeshBasicMaterial({ color: b });
const AURA = {
  a_krijesnice(g) {
    for (let i = 0; i < 10; i++) {
      const m = dodaj(g, kugla(0.032), sv(0xd8ff5a));
      m.castShadow = false;
      zivo(m, (t) => {
        m.position.set(Math.sin(t * 0.5 + i * 2.1) * 0.6, 0.75 + Math.sin(t * 0.8 + i * 1.3) * 0.42, Math.cos(t * 0.43 + i * 1.7) * 0.65);
        m.scale.setScalar(0.55 + Math.max(0, Math.sin(t * 2.2 + i * 1.9)));
      });
    }
  },
  a_planeti(g) {
    const P = [[0.07, 0xe8a05a, 0], [0.045, 0x5fa8ff, 0], [0.085, 0xf0d08a, 1], [0.035, 0xe85a3a, 0]];
    kruzi(g, 4, (k, i) => {
      const m = dodaj(k, kugla(P[i][0]), sjaj(P[i][1], 0.35));
      if (P[i][2]) dodaj(k, obruc(0.13, 0.012), sjaj(0xd8b0ff, 0.4), 0, 0, 0, PI / 2 - 0.4);
      return m;
    }, { R: 0.72, y: 0.85, brzina: 0.6, val: 0.1 });
  },
  a_snijeg(g) {
    for (let i = 0; i < 14; i++) {
      const k = grupa(g);
      let prvi = null;
      for (let j = 0; j < 3; j++) {
        const m = dodaj(k, kutija(0.085, 0.013, 0.013), sv(0xe8f8ff), 0, 0, 0, 0, 0, (j * PI) / 3);
        m.castShadow = false;
        prvi ||= m;
      }
      zivo(prvi, (t) => {
        const u = (t * 0.22 + i * 0.171) % 1;
        k.position.set(Math.cos(i * 2.4) * (0.3 + (i % 3) * 0.17) + Math.sin(t + i) * 0.05, 1.5 - u * 1.4, Math.sin(i * 2.4) * (0.35 + (i % 3) * 0.16));
        k.rotation.set(t * 0.7 + i, t + i, 0);
        k.scale.setScalar(Math.min(1, u * 8, (1 - u) * 8));
      });
    }
  },
  a_srca(g) {
    for (let i = 0; i < 7; i++) {
      const m = dodaj(g, srce(0.05, 0.02), sv([0xff5f8a, 0xff9fc0, 0xff3050][i % 3]));
      m.castShadow = false;
      zivo(m, (t) => {
        const u = (t * 0.32 + i / 7) % 1;
        m.position.set(Math.cos(i * 2.4) * 0.45 + Math.sin(t * 2 + i) * 0.05, 0.35 + u * 1.15, Math.sin(i * 2.4) * 0.5);
        m.rotation.y = t + i;
        m.scale.setScalar(Math.sin(u * PI) * 1.3);
      });
    }
  },
  a_rune(g) {
    const k = grupa(g, 0, 0.06, 0);
    const o = dodaj(k, obruc(0.72, 0.014), sv(0x7dd0ff), 0, 0, 0, PI / 2);
    dodaj(k, obruc(0.56, 0.008), sv(0xb890ff), 0, 0, 0, PI / 2);
    for (let j = 0; j < 2; j++) krug(3, (a) => dodaj(k, kutija(0.97, 0.008, 0.01), sv(0xb890ff), Math.cos(a + j * PI) * 0.28, 0, Math.sin(a + j * PI) * 0.28, 0, -(a + j * PI) + PI / 2));
    krug(6, (a) => dodaj(k, okt(0.035), sv(0xffffff), Math.cos(a) * 0.72, 0.02, Math.sin(a) * 0.72));
    k.traverse((m) => {
      m.castShadow = false;
    });
    zivo(o, (t) => {
      k.rotation.y = t * 0.45;
      k.position.y = 0.06 + Math.sin(t * 1.5) * 0.02;
    });
  },
};

// zatvorene kacige i šeširi s obodom: uši vire sa strane
export const USI_VAN = new Set(['g_sokac', 'g_viking', 'g_kuhar', 'g_kauboj', 'g_faraon', 'g_samuraj', 'g_vitez', 'g_cilindar', 'g_gljiva', 'g_lubenica', 'g_peraja', 'g_propeler', 'g_vatrogasac', 'g_kapetan', 'g_vulkan', 'g_torta']);

export const GRADI_PODRSKA = { ...GLAVA, ...OCI, ...VRATNI, ...LEDA, ...SAPE, ...REP, ...AURA };
