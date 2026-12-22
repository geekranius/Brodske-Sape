// Zajednički alati za modele ukrasa: oblici i materijali se prave jednom i dijele.
import * as THREE from 'three';

const G = new Map();
export const geo = (key, make) => {
  if (!G.has(key)) G.set(key, make());
  return G.get(key);
};
const M = new Map();
export function mat(color, extra = {}) {
  const key = `${color}|${JSON.stringify(extra)}`;
  if (!M.has(key)) M.set(key, new THREE.MeshLambertMaterial({ color, ...extra }));
  return M.get(key);
}
export const matSlika = (key, tex, extra) => {
  if (!M.has(key)) M.set(key, new THREE.MeshLambertMaterial({ map: tex(), side: THREE.DoubleSide, ...extra }));
  return M.get(key);
};
export const kugla = (r) => geo(`s${r}`, () => new THREE.SphereGeometry(r, 12, 9));
export const stozac = (r, h, s = 14) => geo(`k${r}|${h}|${s}`, () => new THREE.ConeGeometry(r, h, s));
export const valjak = (a, b, h, s = 16) => geo(`v${a}|${b}|${h}|${s}`, () => new THREE.CylinderGeometry(a, b, h, s));
export const obruc = (R, r, luk = Math.PI * 2) => geo(`t${R}|${r}|${luk}`, () => new THREE.TorusGeometry(R, r, 8, 24, luk));
export const kutija = (x, y, z) => geo(`b${x}|${y}|${z}`, () => new THREE.BoxGeometry(x, y, z));

export function dodaj(g, geometrija, materijal, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geometrija, materijal);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  g.add(m);
  return m;
}
export const t0 = () => performance.now() / 1000;

export const plocha = (key, tocke) => geo(key, () => {
  const sh = new THREE.Shape();
  tocke.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  return new THREE.ShapeGeometry(sh);
});

// obruč oko vrata: nagnut je naprijed da leži preko guste dlake na prsima, a ne kroz nju
export const VRAT = { R: 0.258, y: 0.79, z: 0.365, nagib: -0.95 };
export const okoVrata = (g, r, m) => dodaj(g, obruc(VRAT.R, r), m, 0, VRAT.y, VRAT.z, VRAT.nagib);

// dva krila koja mašu; krilo(strana) vraća model krila s korijenom u ishodištu, prema +x
export function krila(g, krilo, { brzina = 3, mah = 0.35, dizanje = 0.55 } = {}) {
  for (const s of [-1, 1]) {
    const zglob = new THREE.Group();
    zglob.position.set(s * 0.09, 0.86, 0.06);
    const k = krilo();
    k.scale.x *= s;
    zglob.add(k);
    g.add(zglob);
    let prvi = null;
    k.traverse((o) => {
      if (o.isMesh) prvi ||= o;
    });
    zglob.rotation.z = s * dizanje;
    if (prvi) prvi.onBeforeRender = () => {
      zglob.rotation.z = s * (dizanje + Math.sin(t0() * brzina) * mah);
    };
  }
}
export function masna(g, m, x, y, z, k = 1) {
  const b = new THREE.Group();
  for (const s of [-1, 1]) {
    const p = dodaj(b, stozac(0.075, 0.13, 10), m, s * 0.07, 0, 0, 0, 0, s * (Math.PI / 2));
    p.scale.z = 0.55;
  }
  dodaj(b, kugla(0.035), m);
  b.position.set(x, y, z);
  b.scale.setScalar(k);
  g.add(b);
  return b;
}
