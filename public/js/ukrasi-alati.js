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

// ---------------------------------------------------------------- zajednički oblici i pokret
export const PI = Math.PI;
export const dvo = { side: THREE.DoubleSide };
export const sjaj = (b, k = 0.5) => mat(b, { emissive: b, emissiveIntensity: k });
export const zlato = () => mat(0xf2c14e, { emissive: 0x4a3200 });
export const srebro = () => mat(0xc9d0da, { emissive: 0x1c2026 });
export const staklo = (b, o = 0.35) => mat(b, { transparent: true, opacity: o, depthWrite: false });
export const okt = (r) => geo(`okt${r}`, () => new THREE.OctahedronGeometry(r));
export const kupola = (r, kut = PI / 2) => geo(`kup${r}|${kut}`, () => new THREE.SphereGeometry(r, 18, 10, 0, PI * 2, 0, kut));
export const cijev = (r1, r2, h, s = 20) => geo(`cij${r1}|${r2}|${h}|${s}`, () => new THREE.CylinderGeometry(r1, r2, h, s, 1, true));
export const luk = (R, r, k) => obruc(R, r, k);
export const krug = (n, f) => {
  for (let i = 0; i < n; i++) f((i / n) * PI * 2, i);
};
export const rast = (m, x, y, z) => {
  m.scale.set(x, y, z);
  return m;
};
export const grupa = (g, x = 0, y = 0, z = 0) => {
  const k = new THREE.Group();
  k.position.set(x, y, z);
  g.add(k);
  return k;
};
// pokret: prvi dio modela svaku sliku namjesti cijelu grupu
export const zivo = (m, f) => {
  m.onBeforeRender = () => f(t0());
  f(0);
  return m;
};
export const oblik = (key, crtaj, d = 0.02) => geo(key, () => {
  const s = new THREE.Shape();
  crtaj(s);
  const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 });
  e.translate(0, 0, -d / 2);
  return e;
});
export const zvijezda = (r, d = 0.02) => oblik(`zv${r}|${d}`, (s) => {
  for (let i = 0; i < 10; i++) {
    const a = PI / 2 + (i * PI) / 5;
    const q = i % 2 ? r * 0.45 : r;
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
}, d);
export const srce = (r, d = 0.02) => oblik(`sr${r}|${d}`, (s) => {
  s.moveTo(0, -r);
  s.bezierCurveTo(-r * 1.8, r * 0.1, -r * 0.9, r * 1.3, 0, r * 0.45);
  s.bezierCurveTo(r * 0.9, r * 1.3, r * 1.8, r * 0.1, 0, -r);
}, d);
export const cvijet = (g, x, y, z, b, k = 1) => {
  const c = grupa(g, x, y, z);
  krug(5, (a) => rast(dodaj(c, kugla(0.028), mat(b), Math.cos(a) * 0.032, Math.sin(a) * 0.032, 0), 1, 1, 0.5));
  dodaj(c, kugla(0.02), mat(0xffd23f), 0, 0, 0.012);
  c.scale.setScalar(k);
  return c;
};

// točka na obruču oko vrata; a = 0 je sprijeda dolje
export const naVratu = (a, R = VRAT.R) => new THREE.Vector3(Math.sin(a) * R, -Math.cos(a) * R, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), VRAT.nagib).add(new THREE.Vector3(0, VRAT.y, VRAT.z));
export const niz = (n, f) => krug(n, (a, i) => f(naVratu(a), i, a));
export const remenje = (g, b = 0x5a3a24) => {
  for (const z of [0.1, -0.2]) dodaj(g, obruc(0.265, 0.016), mat(b), 0, 0.67, z);
};
export const plamen = (g, x, y, z, k = 1, rx = 0) => {
  const p = grupa(g, x, y, z);
  p.rotation.x = rx;
  const v = dodaj(p, stozac(0.05 * k, 0.2 * k, 9), new THREE.MeshBasicMaterial({ color: 0xff7a1f, transparent: true, opacity: 0.7, depthWrite: false }), 0, 0.1 * k, 0);
  const u = dodaj(p, stozac(0.03 * k, 0.13 * k, 8), new THREE.MeshBasicMaterial({ color: 0xffe25a }), 0, 0.065 * k, 0);
  v.castShadow = u.castShadow = false;
  const f = Math.random() * 6;
  zivo(v, (t) => p.scale.set(1, 1 + Math.sin(t * 13 + f) * 0.22, 1));
  return p;
};
export const kruzi = (g, n, napravi, { R = 0.62, y = 0.75, brzina = 0.8, val = 0.12 } = {}) => {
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
export const sv = (b) => new THREE.MeshBasicMaterial({ color: b });
