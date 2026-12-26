// Ukrasi za dom u Divljini: slike, tepisi, namještaj. Model gleda prema +z (prema psu koji ga
// postavlja), a zid na kojem slika visi je na -z. Ništa od ovoga ne tjera sjene i ne daje moći.
import * as THREE from 'three';
import { UKRASI_KUCA } from './ukrasi-podaci.js';
import { DOM_PODRSKA, ZIDNI_PODRSKA } from './ukrasi-dom-podrska.js';
import { DUGA, slikaSape, slikaSava, slikaTepih, slikaTepihSapa, slikaTvrdava } from './ukrasi-slike.js';

export const ZID_MOJ = -0.745; // lice zida koji stoji u istom polju
export const ZID_SUSJED = -0.995; // zid ili blok u susjednom polju

const G = new Map();
const geo = (key, make) => {
  if (!G.has(key)) G.set(key, make());
  return G.get(key);
};
const M = new Map();
function mat(color, extra = {}) {
  const key = `${color}|${JSON.stringify(extra)}`;
  if (!M.has(key)) M.set(key, new THREE.MeshLambertMaterial({ color, ...extra }));
  return M.get(key);
}
const saSlikom = (tex) => {
  if (!M.has(tex)) M.set(tex, new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.18 }));
  return M.get(tex);
};
const B = (x, y, z) => geo(`b${x}|${y}|${z}`, () => new THREE.BoxGeometry(x, y, z));
const C = (a, b, h, s = 14) => geo(`c${a}|${b}|${h}|${s}`, () => new THREE.CylinderGeometry(a, b, h, s));
const S = (r) => geo(`s${r}`, () => new THREE.SphereGeometry(r, 12, 9));
const K = (r, h, s = 12) => geo(`k${r}|${h}|${s}`, () => new THREE.ConeGeometry(r, h, s));
const T = (R, r, luk = Math.PI * 2) => geo(`t${R}|${r}|${luk}`, () => new THREE.TorusGeometry(R, r, 7, 22, luk));
const P = (w, h) => geo(`p${w}|${h}`, () => new THREE.PlaneGeometry(w, h));

function dodaj(g, geometrija, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geometrija, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.castShadow = true;
  o.receiveShadow = true;
  g.add(o);
  return o;
}
const sada = () => performance.now() / 1000;

function okvir(v, tex, w, h, boja, d = 0.07) {
  dodaj(v, B(w + d * 2, h + d * 2, 0.05), mat(boja), 0, 0, 0.03);
  dodaj(v, P(w, h), saSlikom(tex), 0, 0, 0.058);
}
const ZIDNI = {
  u_slika_tvrdava: (v) => okvir(v, slikaTvrdava(), 1.2, 0.82, 0x7a4a26),
  u_slika_sava: (v) => okvir(v, slikaSava(), 1.2, 0.82, 0x2c2430),
  u_slika_sape: (v) => okvir(v, slikaSape(), 0.95, 0.95, 0xf7f3e8, 0.05),
  u_portret: (v, opt) => okvir(v, opt.portret?.() || slikaSape(), 0.9, 0.9, 0x8a5a32, 0.08),
  u_portret_zlatni(v, opt) {
    const z = mat(0xf2c14e, { emissive: 0x5a3f00 });
    okvir(v, opt.portret?.() || slikaSape(), 1.12, 1.12, 0xf2c14e, 0.13);
    for (const x of [-1, 1]) for (const y of [-1, 1]) dodaj(v, S(0.1), z, x * 0.63, y * 0.63, 0.06).scale.z = 0.5;
    for (const [x, y, w, h] of [[0, 0.585, 1.17, 0.03], [0, -0.585, 1.17, 0.03], [0.585, 0, 0.03, 1.17], [-0.585, 0, 0.03, 1.17]]) dodaj(v, B(w, h, 0.03), mat(0xb8862a), x, y, 0.065);
    dodaj(v, K(0.12, 0.17, 5), z, 0, 0.76, 0.05).scale.z = 0.5;
  },
  u_sat(v) {
    dodaj(v, C(0.36, 0.36, 0.08, 28), mat(0x7a4a26), 0, 0, 0.04, Math.PI / 2);
    dodaj(v, C(0.3, 0.3, 0.02, 28), mat(0xfff8e6), 0, 0, 0.085, Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      dodaj(v, B(0.018, i % 3 ? 0.035 : 0.07, 0.01), mat(0x2b2018), Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0.1, 0, 0, -a);
    }
    const kazaljka = (l, w) => {
      const k = new THREE.Group();
      dodaj(k, B(w, l, 0.012), mat(0x2b2018), 0, l / 2 - 0.02, 0);
      k.position.z = 0.112;
      v.add(k);
      return k;
    };
    const sat = kazaljka(0.15, 0.03);
    const min = kazaljka(0.23, 0.02);
    const namjesti = () => {
      const d = new Date();
      min.rotation.z = -(d.getMinutes() / 60) * Math.PI * 2;
      sat.rotation.z = -(((d.getHours() % 12) + d.getMinutes() / 60) / 12) * Math.PI * 2;
    };
    namjesti();
    dodaj(v, S(0.025), mat(0xd9452b), 0, 0, 0.12).onBeforeRender = namjesti;
  },
  u_lampice(v) {
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      const x = -0.92 + u * 1.84;
      const y = 0.62 - Math.sin((u * 2 % 1.0001) * Math.PI) * 0.17;
      if (i < 8) {
        const x2 = -0.92 + ((i + 1) / 8) * 1.84;
        const y2 = 0.62 - Math.sin((((i + 1) / 8) * 2 % 1.0001) * Math.PI) * 0.17;
        dodaj(v, C(0.008, 0.008, Math.hypot(x2 - x, y2 - y), 5), mat(0x2f5a35), (x + x2) / 2, (y + y2) / 2, 0.05, 0, 0, Math.atan2(y2 - y, x2 - x) - Math.PI / 2);
      }
      const b = new THREE.Color(DUGA[i % DUGA.length]);
      const m = new THREE.MeshBasicMaterial({ color: b });
      const l = dodaj(v, S(0.045), m, x, y - 0.055, 0.06);
      l.castShadow = false;
      l.onBeforeRender = () => m.color.copy(b).multiplyScalar(0.72 + 0.28 * Math.sin(sada() * 2.4 + i * 1.7));
    }
  },
  u_neon(v) {
    dodaj(v, B(1.15, 1.05, 0.04), mat(0x1d1a2a), 0, 0, 0.02);
    const m = new THREE.MeshBasicMaterial({ color: 0xff6fe0 });
    const m2 = new THREE.MeshBasicMaterial({ color: 0x7df0ff });
    const cijev = (R, mm, x, y, sx, sy, rz = 0) => {
      const o = dodaj(v, T(R, 0.022), mm, x, y, 0.075, 0, 0, rz);
      o.scale.set(sx, sy, 1);
      o.castShadow = false;
      return o;
    };
    cijev(0.22, m, 0, -0.17, 1.15, 0.9).onBeforeRender = () => m.color.setHSL(0.87 + Math.sin(sada() * 0.8) * 0.06, 1, 0.72);
    for (const [x, y, r] of [[-0.36, 0.08, 0.35], [-0.14, 0.28, 0.1], [0.14, 0.28, -0.1], [0.36, 0.08, -0.35]]) cijev(0.1, m2, x, y, 0.85, 1.2, r);
  },
};

const DOM = {
  u_tepih(g, oy) {
    dodaj(g, C(0.95, 0.95, 0.03, 30), [mat(0x8a3028), saSlikom(slikaTepih()), mat(0x8a3028)], 0, oy + 0.02, 0);
    return {};
  },
  u_tepih_sapa(g, oy) {
    dodaj(g, B(1.8, 0.03, 1.8), mat(0x24497a), 0, oy + 0.02, 0);
    dodaj(g, P(1.76, 1.76), saSlikom(slikaTepihSapa()), 0, oy + 0.037, 0, -Math.PI / 2);
    return {};
  },
  u_biljka(g, oy) {
    dodaj(g, C(0.28, 0.2, 0.42), mat(0xf3e3c3), 0, oy + 0.21, 0);
    dodaj(g, C(0.25, 0.25, 0.02), mat(0x4a3220), 0, oy + 0.42, 0);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const n = 0.35 + (i % 3) * 0.22;
      const l = dodaj(g, S(0.5), mat(i % 2 ? 0x3f8f45 : 0x5aac4f), Math.sin(a) * 0.2, oy + 0.78 + (i % 3) * 0.17, Math.cos(a) * 0.2);
      l.scale.set(0.2, 0.72, 0.06);
      l.rotation.set(n, a, 0, 'YXZ');
    }
    return { krug: 0.3, h: 1.3 };
  },
  u_snjegovic(g, oy) {
    const b = mat(0xffffff, { emissive: 0x20242c });
    const c = mat(0x24202a);
    for (const [y, r] of [[0.34, 0.38], [0.88, 0.28], [1.29, 0.2]]) dodaj(g, S(r), b, 0, oy + y, 0);
    dodaj(g, K(0.045, 0.24, 8), mat(0xf08a2a), 0, oy + 1.29, 0.29, Math.PI / 2);
    for (const x of [-0.075, 0.075]) dodaj(g, S(0.026), c, x, oy + 1.36, 0.18);
    for (const y of [0.78, 0.9, 1.02]) dodaj(g, S(0.026), c, 0, oy + y, 0.275 - Math.abs(y - 0.9) * 0.15);
    dodaj(g, C(0.27, 0.27, 0.03, 18), c, 0, oy + 1.47, 0);
    dodaj(g, C(0.17, 0.18, 0.25, 18), c, 0, oy + 1.6, 0);
    dodaj(g, T(0.19, 0.05), mat(0xd9452b), 0, oy + 1.12, 0, Math.PI / 2);
    for (const s of [-1, 1]) dodaj(g, C(0.015, 0.022, 0.5, 6), mat(0x6b4a2e), s * 0.46, oy + 1.0, 0, 0, 0, -s * 1.1);
    return { krug: 0.4, h: 1.6 };
  },
  u_lampa(g, oy) {
    const m = mat(0x3a3440);
    dodaj(g, C(0.22, 0.24, 0.05, 20), m, 0, oy + 0.025, 0);
    dodaj(g, C(0.022, 0.022, 1.4, 8), m, 0, oy + 0.72, 0);
    dodaj(g, geo('sjenilo', () => new THREE.CylinderGeometry(0.17, 0.3, 0.34, 20, 1, true)), mat(0xffdf9a, { emissive: 0xc98a30, side: THREE.DoubleSide }), 0, oy + 1.48, 0);
    return { krug: 0.24, h: 1.6 };
  },
  u_fotelja(g, oy) {
    const a = mat(0x3f8f6a);
    const b = mat(0x55a882);
    dodaj(g, B(1.0, 0.3, 0.85), a, 0, oy + 0.27, 0);
    dodaj(g, B(0.72, 0.14, 0.7), b, 0, oy + 0.48, 0.06);
    dodaj(g, B(1.0, 0.72, 0.2), a, 0, oy + 0.72, -0.38, -0.08);
    for (const x of [-0.44, 0.44]) dodaj(g, B(0.17, 0.34, 0.85), a, x, oy + 0.55, 0);
    dodaj(g, B(0.36, 0.34, 0.12), mat(0xffce7a), 0.05, oy + 0.7, -0.2, -0.3, 0, 0.12);
    for (const x of [-0.42, 0.42]) for (const z of [-0.35, 0.35]) dodaj(g, C(0.035, 0.025, 0.14, 8), mat(0x6b4a2e), x, oy + 0.07, z);
    return { box: [1.0, 0.95], h: 1.05 };
  },
  u_kauc(g, oy) {
    const a = mat(0x7a5ab0);
    const b = mat(0x946fd0);
    dodaj(g, B(1.85, 0.3, 0.85), a, 0, oy + 0.27, 0);
    for (const x of [-0.4, 0.4]) dodaj(g, B(0.76, 0.14, 0.7), b, x, oy + 0.48, 0.06);
    dodaj(g, B(1.85, 0.7, 0.2), a, 0, oy + 0.7, -0.38, -0.08);
    for (const x of [-0.86, 0.86]) dodaj(g, B(0.17, 0.36, 0.85), a, x, oy + 0.55, 0);
    dodaj(g, B(0.34, 0.32, 0.12), mat(0xff8fb1), -0.55, oy + 0.7, -0.18, -0.3, 0, 0.15);
    dodaj(g, B(0.34, 0.32, 0.12), mat(0xffe14d), 0.55, oy + 0.7, -0.18, -0.3, 0, -0.15);
    for (const x of [-0.82, 0.82]) for (const z of [-0.35, 0.35]) dodaj(g, C(0.035, 0.025, 0.14, 8), mat(0x6b4a2e), x, oy + 0.07, z);
    return { box: [1.85, 0.95], h: 1.05 };
  },
  u_polica(g, oy) {
    const d = mat(0x8a5a32);
    dodaj(g, B(1.3, 1.75, 0.04), mat(0x6b4326), 0, oy + 0.88, -0.19);
    for (const x of [-0.66, 0.66]) dodaj(g, B(0.06, 1.75, 0.4), d, x, oy + 0.88, 0);
    for (let i = 0; i < 5; i++) dodaj(g, B(1.3, 0.05, 0.4), d, 0, oy + 0.03 + i * 0.425, 0);
    const boje = [0xc4302a, 0x2f6fb0, 0xe0a53a, 0x3f8f5f, 0x7a5ab0, 0xf3e3c3];
    for (let p = 0; p < 4; p++) {
      let x = -0.58;
      for (let i = 0; x < 0.5; i++) {
        const w = 0.06 + ((i * 7 + p * 3) % 4) * 0.014;
        const h = 0.24 + ((i * 5 + p) % 4) * 0.025;
        if ((i + p * 2) % 9 !== 6) dodaj(g, B(w, h, 0.24), mat(boje[(i * 5 + p) % 6]), x + w / 2, oy + 0.057 + p * 0.425 + h / 2, 0.02);
        x += w + 0.012;
      }
    }
    return { box: [1.4, 0.42], h: 1.75 };
  },
  u_bor(g, oy) {
    dodaj(g, C(0.09, 0.11, 0.3, 8), mat(0x6b4a2e), 0, oy + 0.15, 0);
    for (const [r, h, y] of [[0.72, 0.7, 0.6], [0.56, 0.62, 1.0], [0.38, 0.55, 1.38]]) dodaj(g, K(r, h, 16), mat(0x2f7a3f), 0, oy + y, 0);
    const boje = [0xd02f2f, 0xffce3a, 0x4fb0ff, 0xff8fb1];
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4;
      const u = i / 15;
      const r = 0.6 - u * 0.47;
      dodaj(g, S(0.055), mat(boje[i % 4], { emissive: boje[i % 4], emissiveIntensity: 0.25 }), Math.sin(a) * r, oy + 0.42 + u * 1.05, Math.cos(a) * r);
    }
    dodaj(g, geo('zvijezda', () => {
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 0.065 : 0.15;
        if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      const e = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
      e.translate(0, 0, -0.025);
      return e;
    }), mat(0xffe14d, { emissive: 0x9a7000 }), 0, oy + 1.76, 0);
    return { krug: 0.55, h: 1.6 };
  },
  u_akvarij(g, oy) {
    dodaj(g, B(1.4, 0.6, 0.6), mat(0x5a4636), 0, oy + 0.3, 0);
    dodaj(g, B(1.34, 0.06, 0.54), mat(0xe8cf8a), 0, oy + 0.64, 0);
    for (const x of [-0.45, 0.1, 0.5]) dodaj(g, K(0.05, 0.36, 6), mat(0x3f9f55), x, oy + 0.84, -0.12);
    [0xff8a2a, 0xffe14d, 0xff5f8a, 0x4fd0ff].forEach((b, i) => {
      const r = new THREE.Group();
      dodaj(r, S(0.055), mat(b, { emissive: b, emissiveIntensity: 0.3 })).scale.set(1.35, 0.85, 0.5);
      dodaj(r, K(0.045, 0.08, 6), mat(b), -0.1, 0, 0, 0, 0, -Math.PI / 2).scale.z = 0.4;
      g.add(r);
      const plivaj = () => {
        const t = sada() * (0.35 + i * 0.08) + i * 1.9;
        r.position.set(Math.sin(t) * 0.48, oy + 0.8 + i * 0.085 + Math.sin(t * 2.3) * 0.03, Math.cos(t) * 0.14);
        r.rotation.y = Math.atan2(Math.sin(t) * 0.14, Math.cos(t) * 0.48);
      };
      plivaj();
      r.children[0].onBeforeRender = plivaj;
    });
    dodaj(g, B(1.36, 0.6, 0.56), mat(0x7fd0f0, { transparent: true, opacity: 0.32, depthWrite: false }), 0, oy + 0.92, 0).castShadow = false;
    dodaj(g, B(1.42, 0.06, 0.62), mat(0x2c2430), 0, oy + 1.24, 0);
    return { box: [1.4, 0.6], h: 1.27 };
  },
  u_baloni(g, oy) {
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI;
      for (const [k, z] of [[0, 0.07], [1, -0.09]]) {
        const o = dodaj(g, S(0.13), mat(new THREE.Color(DUGA[(i + k * 3) % 6]).getHex()), Math.cos(a + k * 0.1) * 0.82, oy + 0.16 + Math.sin(a + k * 0.1) * 1.55, z);
        o.scale.y = 1.12;
      }
    }
    return {}; // pas prolazi kroz luk
  },
  u_klavir(g, oy) {
    const c = mat(0x1d1a22);
    dodaj(g, B(1.5, 1.05, 0.42), c, 0, oy + 0.6, -0.4);
    dodaj(g, B(1.56, 0.05, 0.48), c, 0, oy + 1.15, -0.4);
    dodaj(g, B(1.5, 0.1, 0.34), c, 0, oy + 0.66, -0.06);
    dodaj(g, B(1.36, 0.03, 0.2), mat(0xffffff), 0, oy + 0.72, -0.03);
    for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) dodaj(g, B(0.045, 0.03, 0.12), c, -0.6 + i * 0.094, oy + 0.745, -0.07);
    for (const x of [-0.68, 0.68]) dodaj(g, B(0.08, 0.62, 0.08), c, x, oy + 0.31, 0.05);
    dodaj(g, B(0.34, 0.26, 0.02), mat(0xfff8e6), 0, oy + 0.9, -0.17, -0.15);
    dodaj(g, B(0.7, 0.08, 0.32), mat(0x8a2f3a), 0, oy + 0.46, 0.52);
    for (const x of [-0.3, 0.3]) for (const z of [0.41, 0.63]) dodaj(g, B(0.05, 0.42, 0.05), c, x, oy + 0.21, z);
    return { box: [1.5, 1.3], h: 1.17 };
  },
  u_krevet_kralj(g, oy) {
    const zlato = mat(0xe8b94a, { emissive: 0x3f2c00 });
    const plavo = mat(0x6a2fa0, { side: THREE.DoubleSide });
    dodaj(g, B(1.7, 0.26, 1.7), mat(0x7a4a26), 0, oy + 0.16, 0);
    dodaj(g, B(1.55, 0.18, 1.55), mat(0xfff3e0), 0, oy + 0.37, 0);
    dodaj(g, B(1.58, 0.08, 1.0), mat(0x8f4fd0), 0, oy + 0.46, 0.29);
    dodaj(g, S(0.3), mat(0xffce7a), 0, oy + 0.5, -0.5).scale.set(1.5, 0.45, 0.7);
    for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) {
      dodaj(g, C(0.045, 0.055, 1.75, 10), zlato, x, oy + 0.9, z);
      dodaj(g, S(0.08), zlato, x, oy + 1.8, z);
    }
    dodaj(g, geo('baldahin', () => new THREE.ConeGeometry(1.24, 0.35, 4, 1, true, Math.PI / 4)), plavo, 0, oy + 1.86, 0);
    dodaj(g, S(0.09), zlato, 0, oy + 2.05, 0);
    for (const [x, z, ry] of [[0, -0.81, 0], [-0.81, 0, Math.PI / 2], [0.81, 0, Math.PI / 2], [0, 0.81, 0]]) dodaj(g, B(1.62, 0.14, 0.02), plavo, x, oy + 1.66, z, 0, ry);
    for (const x of [-0.66, 0.66]) dodaj(g, B(0.24, 1.2, 0.03), plavo, x, oy + 1.05, -0.8);
    dodaj(g, B(1.6, 0.6, 0.08), zlato, 0, oy + 0.6, -0.82);
    return { box: [1.7, 1.7], h: 0.5 };
  },
  u_fontana(g, oy) {
    const k = mat(0xc9c4ba);
    const k2 = mat(0xaaa498);
    const voda = mat(0x5fc0e8, { transparent: true, opacity: 0.78 });
    dodaj(g, C(0.95, 0.98, 0.12, 26), k2, 0, oy + 0.06, 0);
    dodaj(g, geo('bazen', () => new THREE.CylinderGeometry(0.88, 0.88, 0.36, 26, 1, true)), mat(0xc9c4ba, { side: THREE.DoubleSide }), 0, oy + 0.28, 0);
    dodaj(g, T(0.88, 0.06), k, 0, oy + 0.46, 0, Math.PI / 2);
    dodaj(g, C(0.86, 0.86, 0.02, 26), voda, 0, oy + 0.38, 0).castShadow = false;
    dodaj(g, C(0.16, 0.24, 0.6, 14), k2, 0, oy + 0.55, 0);
    dodaj(g, C(0.42, 0.14, 0.14, 20), k, 0, oy + 0.9, 0);
    // kip psa koji sjedi
    const p = new THREE.Group();
    dodaj(p, S(0.16), k, 0, 0.16, -0.05).scale.set(0.9, 1.1, 1);
    dodaj(p, S(0.12), k, 0, 0.32, 0.03).scale.set(0.9, 1.35, 0.9);
    dodaj(p, S(0.115), k, 0, 0.52, 0.08);
    dodaj(p, B(0.09, 0.075, 0.13), k, 0, 0.495, 0.2);
    for (const x of [-0.065, 0.065]) {
      dodaj(p, K(0.042, 0.13, 6), k, x, 0.65, 0.05);
      dodaj(p, C(0.035, 0.04, 0.26, 8), k, x, 0.13, 0.11);
    }
    p.position.set(0, oy + 0.95, 0);
    g.add(p);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      const zglob = new THREE.Group();
      zglob.rotation.y = a;
      zglob.position.y = oy + 0.4;
      const mlaz = dodaj(zglob, T(0.24, 0.016, Math.PI * 0.62), voda, 0.34, 0.33, 0, 0, 0, -0.12);
      mlaz.scale.y = 1.0;
      mlaz.castShadow = false;
      mlaz.onBeforeRender = () => mlaz.scale.setY(1 + Math.sin(sada() * 5 + i) * 0.05);
      g.add(zglob);
    }
    return { krug: 0.95, h: 1.0 };
  },
};

Object.assign(ZIDNI, ZIDNI_PODRSKA);
Object.assign(DOM, DOM_PODRSKA);

/** Ima li ukras model (test: svaki ukras za dom ga mora imati). */
export const imaModelDoma = (id) => Object.hasOwn(ZIDNI, id) || Object.hasOwn(DOM, id);

/** Nacrtaj ukras u grupu dijela. Vraća oblik sudara ({} = bez sudara) ili null ako nije ukras. */
export function ukrasDoma(id, g, oy = 0, opt = {}) {
  if (UKRASI_KUCA[id]?.zidni && ZIDNI[id]) {
    const v = new THREE.Group();
    v.position.set(0, 1.12, opt.uSusjeda ? ZID_SUSJED : ZID_MOJ);
    ZIDNI[id](v, opt);
    g.add(v);
    g.userData.visi = v;
    return {};
  }
  return Object.hasOwn(DOM, id) ? DOM[id](g, oy, opt) : null;
}
