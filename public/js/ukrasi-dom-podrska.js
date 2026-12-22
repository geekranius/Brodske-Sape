// Modeli ukrasa za dom iz „Podrži igru”. Gledaju prema +z, zid je na -z (kao u ukrasi-dom.js).
import * as THREE from 'three';
import { dodaj, geo, kugla, kutija, mat, obruc, stozac, t0, valjak } from './ukrasi-alati.js';
import { DUGA, slikaGalaksija, slikaVitraj, slikaZaslon } from './ukrasi-slike.js';

const PI = Math.PI;
const zlato = () => mat(0xe8b94a, { emissive: 0x4a3200 });
const slikaMat = (tex, k = 0.35) => new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: k });
const krug = (n, f) => {
  for (let i = 0; i < n; i++) f((i / n) * PI * 2, i);
};
const skala = (m, x, y, z) => {
  m.scale.set(x, y, z);
  return m;
};
const grupa = (g, x = 0, y = 0, z = 0) => {
  const k = new THREE.Group();
  k.position.set(x, y, z);
  g.add(k);
  return k;
};
const zivo = (m, f) => {
  m.onBeforeRender = () => f(t0());
  f(0);
};
// pas koji sjedi (kip, vrtuljak)
function pasKip(g, m, k = 1) {
  const p = grupa(g);
  skala(dodaj(p, kugla(0.16), m, 0, 0.16, -0.05), 0.9, 1.1, 1);
  skala(dodaj(p, kugla(0.12), m, 0, 0.33, 0.03), 0.9, 1.35, 0.9);
  dodaj(p, kugla(0.115), m, 0, 0.53, 0.08);
  dodaj(p, kutija(0.09, 0.075, 0.13), m, 0, 0.505, 0.2);
  for (const x of [-0.065, 0.065]) {
    dodaj(p, stozac(0.042, 0.13, 6), m, x, 0.66, 0.05);
    dodaj(p, valjak(0.035, 0.04, 0.26, 8), m, x, 0.13, 0.11);
  }
  dodaj(p, valjak(0.02, 0.03, 0.22, 8), m, 0, 0.18, -0.24, -0.9);
  p.scale.setScalar(k);
  return p;
}

export const ZIDNI_PODRSKA = {
  u_licitar_zid(v) {
    dodaj(v, geo('licZid', () => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.55);
      s.bezierCurveTo(-1.0, 0.1, -0.5, 0.75, 0, 0.27);
      s.bezierCurveTo(0.5, 0.75, 1.0, 0.1, 0, -0.55);
      return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
    }), mat(0xc81a2a, { emissive: 0x3a0408 }), 0, 0, 0.03);
    const b = mat(0xffffff);
    for (let i = 0; i < 30; i++) {
      const t = (i / 30) * PI * 2;
      const x = 16 * Math.sin(t) ** 3;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      dodaj(v, kugla(0.026), b, x * 0.032, y * 0.031 + 0.05, 0.12);
    }
    dodaj(v, kutija(0.26, 0.3, 0.02), mat(0xd8ecf8, { emissive: 0x2a3a44 }), 0, 0.04, 0.125);
    for (const s of [-1, 1]) {
      skala(dodaj(v, kugla(0.05), mat(0xffd23f), s * 0.23, 0.05, 0.13), 1, 1, 0.5);
      skala(dodaj(v, kugla(0.05), mat(0x3f9f55), s * 0.23, -0.05, 0.125), 0.6, 1.2, 0.4);
    }
  },
  u_vitraj(v) {
    dodaj(v, kutija(1.06, 1.36, 0.05), mat(0x2a2430), 0, 0, 0.03);
    dodaj(v, geo('vitrajP', () => new THREE.PlaneGeometry(0.96, 1.26)), slikaMat(slikaVitraj(), 0.6), 0, 0, 0.06);
    for (const x of [-0.53, 0.53]) dodaj(v, valjak(0.04, 0.04, 1.4, 8), mat(0x6a6070), x, 0, 0.05);
    dodaj(v, geo('vitrajL', () => new THREE.TorusGeometry(0.53, 0.04, 8, 20, PI)), mat(0x6a6070), 0, 0.68, 0.05).scale.y = 0.35;
  },
};

export const DOM_PODRSKA = {
  u_tepih_galaksija(g, oy) {
    const m = dodaj(g, valjak(0.96, 0.96, 0.03, 36), [mat(0x2a1a5a), slikaMat(slikaGalaksija(), 0.55), mat(0x2a1a5a)], 0, oy + 0.02, 0);
    m.receiveShadow = true;
    return {};
  },
  u_prijestolje(g, oy) {
    const c = mat(0xa01830);
    dodaj(g, kutija(1.2, 0.12, 1.2), mat(0x8a8494), 0, oy + 0.06, 0);
    dodaj(g, kutija(0.95, 0.36, 0.8), zlato(), 0, oy + 0.3, -0.05);
    dodaj(g, kutija(0.76, 0.12, 0.7), c, 0, oy + 0.53, 0);
    dodaj(g, kutija(0.95, 1.2, 0.14), zlato(), 0, oy + 1.05, -0.42);
    dodaj(g, kutija(0.72, 0.95, 0.06), c, 0, oy + 1.05, -0.33);
    for (let i = 0; i < 6; i++) dodaj(g, kugla(0.028), zlato(), (i % 2 ? 0.16 : -0.16), oy + 0.78 + Math.floor(i / 2) * 0.25, -0.295);
    for (const s of [-1, 1]) {
      dodaj(g, kutija(0.12, 0.1, 0.75), zlato(), s * 0.42, oy + 0.76, -0.03);
      dodaj(g, valjak(0.04, 0.05, 0.26, 10), zlato(), s * 0.42, oy + 0.6, 0.28);
      dodaj(g, kugla(0.085), zlato(), s * 0.42, oy + 0.81, 0.35);
      dodaj(g, stozac(0.075, 0.26, 8), zlato(), s * 0.4, oy + 1.77, -0.42);
    }
    skala(dodaj(g, kugla(0.12), mat(0x40b0ff, { emissive: 0x0a4a8a }), 0, oy + 1.72, -0.4), 1, 1.2, 0.6);
    dodaj(g, obruc(0.13, 0.03), zlato(), 0, oy + 1.72, -0.4);
    return { box: [1.2, 1.2], h: 1.6 };
  },
  u_kip_zlatni(g, oy) {
    dodaj(g, valjak(0.62, 0.7, 0.16, 8), mat(0x4a4652), 0, oy + 0.08, 0);
    dodaj(g, valjak(0.46, 0.52, 0.42, 8), mat(0xf4f0ea), 0, oy + 0.37, 0, 0, PI / 8);
    dodaj(g, valjak(0.55, 0.5, 0.09, 8), mat(0x4a4652), 0, oy + 0.62, 0);
    dodaj(g, kutija(0.34, 0.16, 0.02), zlato(), 0, oy + 0.38, 0.47);
    pasKip(g, mat(0xffc83f, { emissive: 0x7a4e00 }), 1.55).position.y = oy + 0.66;
    for (let i = 0; i < 5; i++) {
      const m = dodaj(g, geo('iskra', () => new THREE.OctahedronGeometry(0.035)), new THREE.MeshBasicMaterial({ color: 0xfff3c0 }));
      m.castShadow = false;
      zivo(m, (t) => {
        m.position.set(Math.cos(i * 2.5) * 0.42, oy + 0.95 + i * 0.17, Math.sin(i * 2.5) * 0.42);
        m.scale.setScalar(Math.max(0.01, Math.sin(t * 2 + i * 1.7)));
      });
    }
    return { krug: 0.62, h: 1.7 };
  },
  u_teleskop(g, oy) {
    const d = mat(0x7a4a26);
    krug(3, (a) => {
      const m = dodaj(g, valjak(0.022, 0.03, 1.0, 8), d, Math.sin(a) * 0.2, oy + 0.47, Math.cos(a) * 0.2);
      m.rotation.set(-Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4);
    });
    dodaj(g, kugla(0.075), zlato(), 0, oy + 0.95, 0);
    const k = grupa(g, 0, oy + 1.08, 0);
    k.rotation.x = -0.6;
    dodaj(k, valjak(0.1, 0.1, 0.6, 18), mat(0x24406a), 0, 0, 0.16, PI / 2);
    dodaj(k, valjak(0.125, 0.115, 0.14, 18), zlato(), 0, 0, 0.5, PI / 2);
    dodaj(k, valjak(0.105, 0.105, 0.01, 18), mat(0x9fe0ff, { emissive: 0x1f5a7a }), 0, 0, 0.573, PI / 2);
    dodaj(k, valjak(0.07, 0.07, 0.24, 14), zlato(), 0, 0, -0.24, PI / 2);
    dodaj(k, valjak(0.045, 0.055, 0.1, 12), mat(0x1c1a20), 0, 0, -0.4, PI / 2);
    dodaj(k, valjak(0.022, 0.022, 0.26, 10), zlato(), 0, 0.14, -0.05, PI / 2);
    return { krug: 0.4, h: 1.3 };
  },
  u_dvorac(g, oy) {
    const z = mat(0xf0d8e8);
    const k = mat(0x8a4fd0);
    dodaj(g, kutija(1.45, 0.75, 1.1), z, 0, oy + 0.38, -0.05);
    for (let i = 0; i < 7; i++) for (const q of [-0.56, 0.46]) dodaj(g, kutija(0.12, 0.12, 0.08), z, -0.63 + i * 0.21, oy + 0.81, q);
    for (const x of [-0.72, 0.72]) for (const q of [-0.6, 0.5]) {
      dodaj(g, valjak(0.2, 0.21, 1.15, 14), z, x, oy + 0.58, q);
      dodaj(g, stozac(0.27, 0.45, 14), k, x, oy + 1.38, q);
      dodaj(g, kutija(0.07, 0.15, 0.03), mat(0x3a2a52), x, oy + 0.85, q + 0.2 * Math.sign(q));
    }
    dodaj(g, valjak(0.25, 0.27, 0.8, 14), z, 0, oy + 1.1, -0.15);
    dodaj(g, stozac(0.34, 0.55, 14), k, 0, oy + 1.77, -0.15);
    dodaj(g, valjak(0.012, 0.012, 0.26, 6), zlato(), 0, oy + 2.12, -0.15);
    dodaj(g, kutija(0.2, 0.11, 0.01), mat(0xff5f8a), 0.1, oy + 2.19, -0.15);
    dodaj(g, valjak(0.24, 0.24, 0.05, 20), mat(0x3a2418), 0, oy + 0.36, 0.5, PI / 2);
    dodaj(g, kutija(0.48, 0.36, 0.05), mat(0x3a2418), 0, oy + 0.18, 0.5);
    dodaj(g, obruc(0.25, 0.03, PI), zlato(), 0, oy + 0.36, 0.52);
    skala(dodaj(g, kugla(0.09), zlato(), 0, oy + 0.7, 0.51), 1, 0.8, 0.3);
    return { box: [1.8, 1.5], h: 1.5 };
  },
  u_gramofon(g, oy) {
    dodaj(g, kutija(0.62, 0.7, 0.62), mat(0x6a3a1c), 0, oy + 0.35, 0);
    for (const y of [0.18, 0.5]) dodaj(g, kutija(0.5, 0.26, 0.02), mat(0x8a5228), 0, oy + y, 0.315);
    dodaj(g, kutija(0.68, 0.05, 0.68), mat(0x4a2612), 0, oy + 0.72, 0);
    const p = grupa(g, 0, oy + 0.77, 0.04);
    const o = dodaj(p, valjak(0.25, 0.25, 0.015, 28), mat(0x16141a));
    dodaj(p, valjak(0.08, 0.08, 0.018, 18), mat(0xd0342f), 0, 0.002, 0);
    dodaj(p, kutija(0.03, 0.02, 0.14), mat(0xf4e8d0), 0.0, 0.003, 0.0);
    zivo(o, (t) => (p.rotation.y = -t * 2.6));
    dodaj(g, valjak(0.022, 0.03, 0.4, 8), zlato(), 0, oy + 0.95, -0.27);
    dodaj(g, geo('gramRog', () => new THREE.LatheGeometry([[0.025, 0], [0.045, 0.15], [0.09, 0.3], [0.19, 0.42], [0.36, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 20)), mat(0xe8b94a, { emissive: 0x4a3200, side: THREE.DoubleSide }), 0, oy + 1.12, -0.28, 0.95);
    return { box: [0.68, 0.68], h: 1.1 };
  },
  u_arkada(g, oy) {
    const c = mat(0x2a2f6a);
    dodaj(g, kutija(0.82, 0.9, 0.75), c, 0, oy + 0.45, -0.05);
    dodaj(g, kutija(0.82, 0.95, 0.42), c, 0, oy + 1.3, -0.21);
    dodaj(g, kutija(0.82, 0.24, 0.62), mat(0xff4f8a, { emissive: 0x6a1030 }), 0, oy + 1.84, -0.12);
    const z = dodaj(g, geo('arkZaslon', () => new THREE.PlaneGeometry(0.64, 0.56)), slikaMat(slikaZaslon(), 0.9), 0, oy + 1.32, 0.03, -0.18);
    zivo(z, (t) => (z.material.emissiveIntensity = 0.85 + Math.sin(t * 9) * 0.06));
    dodaj(g, kutija(0.8, 0.06, 0.36), mat(0x16183a), 0, oy + 0.93, 0.17, 0.2);
    dodaj(g, valjak(0.014, 0.014, 0.14, 8), mat(0xc9d0da), -0.22, oy + 1.02, 0.18);
    dodaj(g, kugla(0.045), mat(0xe8302f), -0.22, oy + 1.1, 0.18);
    [0xffd23f, 0x4fd66b, 0x4fb0ff].forEach((b, i) => dodaj(g, valjak(0.04, 0.04, 0.03, 14), mat(b, { emissive: b, emissiveIntensity: 0.4 }), 0.04 + i * 0.11, oy + 0.975, 0.18, 0.2));
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) dodaj(g, kutija(0.012, 0.05, 0.62), mat(new THREE.Color(DUGA[i]).getHex()), s * 0.412, oy + 0.3 + i * 0.05, -0.06);
    for (const x of [-0.12, 0.12]) dodaj(g, kutija(0.12, 0.17, 0.02), mat(0x0c0c14), x, oy + 0.45, 0.33);
    return { box: [0.84, 0.95], h: 1.95 };
  },
  u_dzuboks(g, oy) {
    dodaj(g, kutija(0.95, 1.05, 0.6), mat(0x7a2a1a), 0, oy + 0.53, -0.05);
    dodaj(g, valjak(0.475, 0.475, 0.6, 26), mat(0x7a2a1a), 0, oy + 1.05, -0.05, PI / 2);
    [[0.44, 0], [0.37, 1], [0.3, 2]].forEach(([r, i]) => {
      const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const o = dodaj(g, geo(`dzLuk${r}`, () => new THREE.TorusGeometry(r, 0.026, 8, 26, PI)), m, 0, oy + 1.05, 0.27);
      for (const s of [-1, 1]) dodaj(g, valjak(0.026, 0.026, 0.75, 8), m, s * r, oy + 0.67, 0.27);
      zivo(o, (t) => m.color.setHSL((t * 0.09 + i * 0.16) % 1, 0.95, 0.62));
    });
    dodaj(g, kutija(0.5, 0.3, 0.03), mat(0xfff0c8, { emissive: 0x7a5a20 }), 0, oy + 0.98, 0.26);
    for (let i = 0; i < 6; i++) dodaj(g, kutija(0.2, 0.035, 0.01), mat(i % 2 ? 0xd0342f : 0x2f5fb0), (i % 2 ? 0.12 : -0.12), oy + 1.07 - Math.floor(i / 2) * 0.09, 0.28);
    for (let i = 0; i < 6; i++) dodaj(g, kutija(0.5, 0.025, 0.03), zlato(), 0, oy + 0.32 + i * 0.07, 0.26);
    dodaj(g, kutija(1.0, 0.12, 0.66), mat(0xc9d0da), 0, oy + 0.06, -0.03);
    return { box: [1.0, 0.72], h: 1.5 };
  },
  u_vrtuljak(g, oy) {
    dodaj(g, valjak(0.94, 0.98, 0.14, 28), mat(0xd0304a), 0, oy + 0.07, 0);
    dodaj(g, obruc(0.95, 0.03), zlato(), 0, oy + 0.13, 0, PI / 2);
    const k = grupa(g, 0, oy + 0.14, 0);
    const s = dodaj(k, valjak(0.1, 0.12, 1.5, 14), zlato(), 0, 0.75, 0);
    for (let i = 0; i < 12; i++) dodaj(k, geo(`vrtKrov${i}`, () => new THREE.ConeGeometry(0.98, 0.5, 1, 1, true, (i / 12) * PI * 2, PI / 6)), mat(i % 2 ? 0xffffff : 0xd0304a, { side: THREE.DoubleSide }), 0, 1.72, 0);
    dodaj(k, kugla(0.09), zlato(), 0, 2.0, 0);
    krug(12, (a, i) => dodaj(k, kugla(0.04), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffe08a : 0x8ae8ff }), Math.cos(a) * 0.95, 1.46, Math.sin(a) * 0.95));
    const psi = [0xf4f0ea, 0x8a5a32, 0x4a4e5a, 0xe0a04a].map((b, i) => {
      const a = (i / 4) * PI * 2;
      dodaj(k, valjak(0.016, 0.016, 1.45, 8), zlato(), Math.cos(a) * 0.62, 0.73, Math.sin(a) * 0.62);
      const p = pasKip(k, mat(b), 0.7);
      p.position.set(Math.cos(a) * 0.62, 0.3, Math.sin(a) * 0.62);
      p.rotation.y = -a;
      return p;
    });
    zivo(s, (t) => {
      k.rotation.y = -t * 0.6;
      psi.forEach((p, i) => (p.position.y = 0.32 + Math.sin(t * 1.8 + i * 1.6) * 0.13));
    });
    return { krug: 0.95, h: 1.7 };
  },
  u_globus(g, oy) {
    const d = mat(0x6a3a1c);
    dodaj(g, valjak(0.3, 0.34, 0.06, 20), d, 0, oy + 0.03, 0);
    dodaj(g, valjak(0.04, 0.06, 0.5, 10), d, 0, oy + 0.3, 0);
    dodaj(g, obruc(0.46, 0.022, PI * 1.1), zlato(), 0, oy + 1.0, 0, 0, 0, -PI * 0.95);
    const k = grupa(g, 0, oy + 1.0, 0);
    k.rotation.z = -0.4;
    const v = grupa(k);
    const m = dodaj(v, geo('globus', () => new THREE.SphereGeometry(0.4, 26, 18)), mat(0x2f7fc0, { emissive: 0x0a2440 }));
    // kopna: plitke zelene mrlje na kugli
    for (const [la, lo, r] of [[0.8, 0.3, 0.16], [0.5, 0.7, 0.11], [0.1, 0.35, 0.15], [-0.25, 0.5, 0.1], [0.85, 1.6, 0.2], [0.55, 2.2, 0.15], [-0.4, 2.6, 0.12], [0.75, 4.3, 0.17], [0.35, 4.6, 0.1], [-0.15, 5.0, 0.13], [-0.55, 5.1, 0.08], [-1.4, 0, 0.14]]) {
      const n = new THREE.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
      const o = dodaj(v, kugla(0.5), mat(la < -1 ? 0xf4f8ff : 0x5fae4f), n.x * 0.385, n.y * 0.385, n.z * 0.385);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
      o.scale.set(r * 2, r * 1.5, 0.055);
    }
    zivo(m, (t) => (v.rotation.y = t * 0.35));
    return { krug: 0.42, h: 1.4 };
  },
};
