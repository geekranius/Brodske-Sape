// Modeli ukrasa s Adventa u Zagrebu i iz paketa za doček. Isti alati kao u ukrasi-modeli.js.
import * as THREE from 'three';
import { dodaj, geo, kugla, kutija, mat, obruc, okoVrata, stozac, t0, valjak, VRAT, sjaj, PI } from './ukrasi-alati.js';

const SARENO = [0xff4a3a, 0xffd23f, 0x4fd06a, 0x4aa0ff, 0xff7ac8];
const oko = (g) => {
  const o = new THREE.Group();
  o.position.set(0, VRAT.y, VRAT.z);
  o.rotation.x = VRAT.nagib;
  g.add(o);
  return o;
};
/** Znamenke 2027 od kockica: svaka je mreža 3 × 5. */
const ZNAM = { 2: ['111', '001', '111', '100', '111'], 0: ['111', '101', '101', '101', '111'], 7: ['111', '001', '010', '010', '010'] };
function brojke(g, y, z, k, m) {
  const o = new THREE.Group();
  o.position.set(0, y, z);
  g.add(o);
  [...'2027'].forEach((c, i) => ZNAM[c].forEach((red, r) => [...red].forEach((p, s) => p === '1' && dodaj(o, kutija(1, 1, 0.8), m, ((i - 1.5) * 4 + s - 1) * k, (2 - r) * k, 0).scale.setScalar(k))));
  return o;
}
const srceGeo = () => geo('licitarSrce', () => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.1);
  s.bezierCurveTo(-0.16, 0.02, -0.1, 0.12, 0, 0.05);
  s.bezierCurveTo(0.1, 0.12, 0.16, 0.02, 0, -0.1);
  return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2 }).translate(0, 0, -0.015);
});

export const GRADI_ADVENT = {
  g_vilenjak(g) {
    dodaj(g, obruc(0.165, 0.035), mat(0xffffff), 0, 0.2, 0, PI / 2);
    dodaj(g, stozac(0.16, 0.34), mat(0x2f8a46), 0, 0.37, -0.02, -0.15);
    dodaj(g, kugla(0.05), mat(0xffd23f), 0, 0.55, -0.05);
    for (const s of [-1, 1]) dodaj(g, kugla(0.026), mat(0xd8302c), s * 0.03, 0.27, 0.145);
  },
  g_docek(g) {
    dodaj(g, stozac(0.135, 0.34), mat(0x3a5ad8), 0, 0.37, 0);
    dodaj(g, obruc(0.135, 0.018), mat(0xffd84a), 0, 0.2, 0, PI / 2);
    for (let i = 0; i < 9; i++) {
      const u = i / 9;
      dodaj(g, kugla(0.018), sjaj(SARENO[i % 5]), Math.cos(i * 2.2) * 0.125 * (1 - u), 0.23 + u * 0.28, Math.sin(i * 2.2) * 0.125 * (1 - u));
    }
    for (let i = 0; i < 6; i++) dodaj(g, stozac(0.014, 0.11, 6), mat(SARENO[i % 5]), Math.cos(i) * 0.04, 0.57, Math.sin(i) * 0.04, Math.sin(i) * 0.7, 0, -Math.cos(i) * 0.7);
  },
  g_brojke(g) {
    dodaj(g, obruc(0.17, 0.014), mat(0xe8c25a), 0, 0.19, 0, PI / 2);
    brojke(g, 0.35, 0.06, 0.03, sjaj(0xffd23f, 0.8));
  },
  g_borak(g) {
    const z = mat(0x2c7340);
    for (const [r, h, y] of [[0.18, 0.17, 0.27], [0.14, 0.16, 0.37], [0.095, 0.15, 0.47]]) dodaj(g, stozac(r, h, 12), z, 0, y, 0);
    for (let i = 0; i < 10; i++) {
      const u = i / 10;
      const r = 0.165 * (1 - u * 0.62);
      dodaj(g, kugla(0.02), sjaj(SARENO[i % 5], 0.7), Math.cos(i * 2.4) * r, 0.24 + u * 0.26, Math.sin(i * 2.4) * r);
    }
    dodaj(g, kugla(0.035), sjaj(0xffd84a, 0.9), 0, 0.57, 0);
  },
  g_nazigac(g) {
    const c = mat(0x23232b);
    dodaj(g, valjak(0.22, 0.22, 0.02, 20), c, 0, 0.19, 0);
    dodaj(g, valjak(0.13, 0.14, 0.24, 18), c, 0, 0.31, 0);
    dodaj(g, valjak(0.143, 0.146, 0.04, 18), mat(0xc8a24a), 0, 0.22, 0);
    dodaj(g, valjak(0.008, 0.008, 0.2, 6), mat(0xc8a24a), 0.17, 0.33, 0);
    dodaj(g, kugla(0.035), sjaj(0xffb84a, 1), 0.17, 0.45, 0);
  },
  o_godina(g) {
    brojke(g, 0.05, 0.2, 0.026, sjaj(0xff4a8a, 0.6));
    for (const s of [-1, 1]) dodaj(g, kutija(0.012, 0.014, 0.2), mat(0xffd84a), s * 0.17, 0.05, 0.11);
  },
  v_medeno(g) {
    okoVrata(g, 0.014, mat(0xffffff));
    const o = oko(g);
    const m = dodaj(o, srceGeo(), mat(0xd8202a), 0, -VRAT.R - 0.05, 0.03, 0.55);
    m.scale.setScalar(1.05);
    dodaj(o, kugla(0.026), mat(0xffffff), 0, -VRAT.R - 0.035, 0.075);
  },
  v_zvonca(g) {
    okoVrata(g, 0.02, mat(0xb8262c));
    const o = oko(g);
    for (let i = 0; i < 7; i++) {
      const a = -PI / 2 + (i - 3) * 0.42;
      const z = dodaj(o, kugla(0.034), mat(0xffd23f, { emissive: 0x4a3404 }), Math.cos(a) * (VRAT.R + 0.03), Math.sin(a) * (VRAT.R + 0.03), 0.01);
      z.onBeforeRender = () => { z.rotation.z = Math.sin(t0() * 6 + i) * 0.4; };
    }
  },
  v_zimski(g) {
    const p = mat(0x2f6ab0);
    const b = mat(0xf4f8fc);
    dodaj(g, obruc(VRAT.R, 0.05), p, 0, VRAT.y, VRAT.z, VRAT.nagib);
    dodaj(g, obruc(VRAT.R + 0.012, 0.044), b, 0, VRAT.y + 0.035, VRAT.z + 0.025, VRAT.nagib);
    dodaj(g, kutija(0.09, 0.26, 0.03), p, 0.1, VRAT.y - 0.2, VRAT.z + 0.22, -0.2, 0, 0.12);
    for (let i = 0; i < 3; i++) dodaj(g, kugla(0.014), b, 0.1 - i * 0.012, VRAT.y - 0.12 - i * 0.07, VRAT.z + 0.24 - i * 0.012);
  },
  v_sjaj(g) {
    const m = new THREE.MeshBasicMaterial({ color: 0x7af0ff });
    const o = okoVrata(g, 0.024, m);
    o.castShadow = false;
    const c = new THREE.Color();
    o.onBeforeRender = () => m.color.copy(c.setHSL((t0() * 0.09) % 1, 0.9, 0.68));
  },
  l_saonice(g) {
    const d = mat(0x8a5a32);
    for (const s of [-1, 1]) {
      dodaj(g, kutija(0.025, 0.03, 0.5), mat(0xc8a24a), s * 0.13, 0.87, -0.02);
      dodaj(g, obruc(0.06, 0.013, PI), mat(0xc8a24a), s * 0.13, 0.93, 0.23, 0, PI / 2);
      for (const z of [-0.16, 0.12]) dodaj(g, kutija(0.02, 0.09, 0.02), d, s * 0.13, 0.92, z);
    }
    dodaj(g, kutija(0.3, 0.025, 0.42), d, 0, 0.97, -0.03);
    [[-0.06, 0.05, 0.13, 0xd8302c, 0xffe27a], [0.07, -0.1, 0.12, 0x2f8a46, 0xffffff], [-0.05, -0.16, 0.1, 0x3a6ad0, 0xffd23f]].forEach(([x, z, v, b, t]) => {
      dodaj(g, kutija(v, v, v), mat(b), x, 0.985 + v / 2, z);
      dodaj(g, kutija(v * 1.04, v * 1.04, v * 0.2), mat(t), x, 0.985 + v / 2, z);
      dodaj(g, kutija(v * 0.2, v * 1.04, v * 1.04), mat(t), x, 0.985 + v / 2, z);
    });
  },
  r_kuglica(g) {
    dodaj(g, valjak(0.004, 0.004, 0.09, 5), mat(0xe8c25a), 0, 0.05, 0);
    dodaj(g, kugla(0.06), mat(0xd8202a, { emissive: 0x3a0406 }), 0, -0.02, 0);
    dodaj(g, obruc(0.061, 0.008), mat(0xffe27a), 0, -0.02, 0, PI / 2);
    dodaj(g, valjak(0.016, 0.02, 0.025, 8), mat(0xe8c25a), 0, 0.045, 0);
  },
};
