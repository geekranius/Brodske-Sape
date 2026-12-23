// Modeli za mini igre na otvorenom (zabava.js): ploče, lopta, krtice, grozdovi, rukavice, ribe…
import * as THREE from 'three';
import { ZABAVA, BOJE, RUKAVICE } from './zabava-sadrzaj.js';
import { rupe, hrpe, plocaSredina } from './zabava-logika.js';
import { boxCollider, circleCollider } from './physics.js';

export const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const sjaj = (c, op = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, depthWrite: op >= 1, side: THREE.DoubleSide });
const KUGLA = new THREE.SphereGeometry(1, 14, 10);
const dio = (geo, m, x = 0, y = 0, z = 0, s = null) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  if (s) o.scale.set(...s);
  return o;
};
const kugla = (m, x, y, z, sx, sy = sx, sz = sx) => {
  const o = dio(KUGLA, m, x, y, z, [sx, sy, sz]);
  o.userData.bezKrosnje = true; // zelene kugle bi priroda.js pretvorio u krošnje
  return o;
};

function slikaNaPloci(crtaj, px = 128) {
  const cv = document.createElement('canvas');
  cv.width = px;
  cv.height = px;
  crtaj(cv.getContext('2d'), px);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

/** Okrugla ploča za početak igre, sa sličicom igre. */
function pocetnaPloca(def) {
  const g = new THREE.Group();
  const rub = dio(new THREE.CylinderGeometry(0.95, 1.05, 0.08, 28), lam(0xf2a541), 0, 0.04, 0);
  const t = slikaNaPloci((c, p) => {
    c.fillStyle = '#fff6dc';
    c.fillRect(0, 0, p, p);
    c.font = `${p * 0.55}px system-ui, "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(def.icon, p / 2, p * 0.54);
  });
  const lice = dio(new THREE.CircleGeometry(0.82, 28), new THREE.MeshLambertMaterial({ map: t }), 0, 0.09, 0);
  lice.rotation.x = -Math.PI / 2;
  g.add(rub, lice);
  g.traverse((o) => { o.userData.razmakIgnore = true; });
  return g;
}

/** Bijela crta po travi (kutija od 2 cm). */
function crta(root, x, z, w, d, y = 0.03, boja = 0xffffff) {
  const m = dio(new THREE.BoxGeometry(w, 0.03, d), lam(boja), x, y, z);
  m.userData.razmakIgnore = true;
  root.add(m);
  return m;
}
function krug(r1, r2, boja, op) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r1, r2, 40), sjaj(boja, op));
  m.rotation.x = -Math.PI / 2;
  m.userData.razmakIgnore = true;
  return m;
}

function dodajPloce(w, def, ref) {
  const mats = BOJE.map((b) => {
    const m = new THREE.MeshLambertMaterial({ map: slikaNaPloci((c, p) => {
      c.fillStyle = hex(b.hex);
      c.fillRect(0, 0, p, p);
      c.fillStyle = 'rgba(255,255,255,.88)';
      c.font = `bold ${p * 0.56}px system-ui, "Segoe UI Symbol", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(b.znak, p / 2, p * 0.54);
    }) });
    m.userData.unique = true;
    return m;
  });
  const geo = new THREE.BoxGeometry(def.a - 0.1, 0.1, def.a - 0.1);
  const pol = (def.n * def.a) / 2;
  const pod = dio(new THREE.BoxGeometry(pol * 2 + 0.7, 0.04, pol * 2 + 0.7), lam(0x2d2440), def.c.x, 0.02, def.c.z);
  pod.userData.razmakIgnore = true;
  w.root.add(pod);
  for (const s of [-1, 1]) {
    crta(w.root, def.c.x + s * (pol + 0.3), def.c.z, 0.14, pol * 2 + 0.74, 0.08, 0xffe2a0);
    crta(w.root, def.c.x, def.c.z + s * (pol + 0.3), pol * 2 + 0.74, 0.14, 0.08, 0xffe2a0);
  }
  ref.mats = mats;
  ref.ploce = [];
  for (let i = 0; i < def.n ** 2; i++) {
    const p = plocaSredina(i, def);
    const m = dio(geo, mats[(i + Math.floor(i / def.n)) % mats.length], p.x, 0.09, p.z);
    m.receiveShadow = true;
    m.userData.razmakIgnore = true;
    m.userData.uniqueMaterial = true;
    w.root.add(m);
    ref.ploce.push(m);
  }
}

function dodajIgraliste(w, def, ref) {
  const { c, l } = def;
  const W = def.w;
  crta(w.root, c.x - W / 2, c.z, 0.12, l);
  crta(w.root, c.x + W / 2, c.z, 0.12, l);
  crta(w.root, c.x, c.z + l / 2, W, 0.12);
  crta(w.root, c.x, c.z, W, 0.1);
  const bok = (W - def.gol) / 2;
  for (const s of [-1, 1]) crta(w.root, c.x + s * (def.gol / 2 + bok / 2), c.z - l / 2, bok, 0.12);
  const sred = krug(1.9, 2.02, 0xffffff, 1);
  sred.position.set(c.x, 0.04, c.z);
  w.root.add(sred);
  // gol s mrežom
  const bijelo = lam(0xf6f6f6);
  const gz = c.z - l / 2;
  const h = 2;
  for (const s of [-1, 1]) {
    const st = dio(new THREE.CylinderGeometry(0.07, 0.07, h, 10), bijelo, c.x + s * (def.gol / 2), h / 2, gz);
    st.castShadow = true;
    w.root.add(st);
    w.colliders.push(circleCollider(c.x + s * (def.gol / 2), gz, 0.1, h, { kind: 'stativa' }));
  }
  const pre = dio(new THREE.CylinderGeometry(0.07, 0.07, def.gol + 0.14, 10), bijelo, c.x, h, gz);
  pre.rotation.z = Math.PI / 2;
  w.root.add(pre);
  const mrezaT = slikaNaPloci((x, p) => {
    x.clearRect(0, 0, p, p);
    x.strokeStyle = 'rgba(255,255,255,.9)';
    x.lineWidth = 5;
    x.strokeRect(0, 0, p, p);
  }, 64);
  mrezaT.wrapS = mrezaT.wrapT = THREE.RepeatWrapping;
  const mreza = (gw, gh, rx, ry) => {
    const t = mrezaT.clone();
    t.needsUpdate = true;
    t.repeat.set(gw / 0.4, gh / 0.4);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.set(rx, ry, 0);
    m.userData.razmakIgnore = true;
    w.root.add(m);
    return m;
  };
  mreza(def.gol, h, 0, 0).position.set(c.x, h / 2, gz - 1.3);
  mreza(def.gol, 1.3, Math.PI / 2, 0).position.set(c.x, h, gz - 0.65);
  for (const s of [-1, 1]) mreza(1.3, h, 0, Math.PI / 2).position.set(c.x + (s * def.gol) / 2, h / 2, gz - 0.65);
  ref.golZ = gz;
}

function dodajKacu(w, def, ref) {
  const { x, z } = def.kaca;
  const y = w.groundHeight(x, z);
  const g = new THREE.Group();
  const drvo = lam(0x9a6a3a);
  const b = dio(new THREE.CylinderGeometry(1, 0.86, 0.95, 20, 1, true), new THREE.MeshLambertMaterial({ color: 0x9a6a3a, side: THREE.DoubleSide }), 0, 0.48, 0);
  b.castShadow = true;
  g.add(b, dio(new THREE.CylinderGeometry(0.84, 0.84, 0.06, 20), drvo, 0, 0.05, 0));
  for (const h of [0.2, 0.75]) {
    const o = dio(new THREE.TorusGeometry(0.93 + h * 0.07, 0.035, 6, 24), lam(0x55595e), 0, h, 0);
    o.rotation.x = Math.PI / 2;
    g.add(o);
  }
  const vrh = dio(new THREE.CylinderGeometry(0.9, 0.9, 0.05, 20), lam(0x6b2f7a), 0, 0.2, 0);
  g.add(vrh);
  ref.vrh = vrh;
  g.position.set(x, y, z);
  g.traverse((o) => { o.userData.razmakIgnore = true; });
  w.root.add(g);
  w.colliders.push(Object.assign(circleCollider(x, z, 0.98, y + 0.95, { kind: 'kaca' }), { base: y }));
  const k = krug(def.r - 0.12, def.r, 0xd9b3ff, 0.55);
  k.position.set(def.c.x, w.groundHeight(def.c.x, def.c.z) + 0.05, def.c.z);
  w.root.add(k);
}

function dodajRupe(w, def, ref) {
  const zemlja = lam(0x6b4a2c);
  const mrak = lam(0x1c120a);
  ref.rupe = rupe(def).map((p) => {
    const y = w.groundHeight(p.x, p.z);
    const hum = dio(new THREE.CylinderGeometry(0.55, 0.95, 0.24, 18), zemlja, p.x, y + 0.06, p.z);
    const otvor = dio(new THREE.CylinderGeometry(0.44, 0.44, 0.03, 18), mrak, p.x, y + 0.18, p.z);
    hum.userData.razmakIgnore = otvor.userData.razmakIgnore = true;
    w.root.add(hum, otvor);
    return { ...p, y };
  });
}

function dodajHrpe(w, def, ref) {
  const snijeg = lam(0xf4f9ff);
  const geo = new THREE.SphereGeometry(0.72, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  ref.hrpe = hrpe(def).map((p) => {
    const y = w.groundHeight(p.x, p.z);
    const m = dio(geo, snijeg, p.x, y - 0.03, p.z, [1, 0.72, 1]);
    m.castShadow = true;
    m.userData.razmakIgnore = true;
    w.root.add(m);
    return { ...p, y, mesh: m };
  });
}

const DASKE_Y = 0.2;
function dodajDaske(w, def) {
  const { x, z } = def.start;
  const drvo = lam(0xa9804f);
  const L = 5 * 0.6;
  // pas stoji na daskama, a ne u njima
  w.colliders.push(boxCollider(x, z - 1.2 + L / 2, 2.3, L, 0, DASKE_Y, { top: true, kind: 'most' }));
  for (const o of [-0.85, 0.85]) {
    const g = dio(new THREE.BoxGeometry(0.16, 0.3, L), lam(0x7d5a34), x + o, DASKE_Y - 0.23, z - 1.2 + L / 2);
    g.userData.razmakIgnore = true;
    w.root.add(g);
  }
  for (let i = 0; i < 5; i++) {
    const m = dio(new THREE.BoxGeometry(2.3, 0.1, 0.55), drvo, x, DASKE_Y - 0.05, z - 0.9 + i * 0.6);
    m.receiveShadow = true;
    m.userData.razmakIgnore = true;
    w.root.add(m);
  }
}

/** Mjesta na kojima ne raste trava i ne kopa se blago (ambient.js, explore.js). */
function bezTrave(id, def) {
  const p = (o, w, d = w) => ({ x: o.x, z: o.z, w, d });
  if (id === 'pecanje') return [{ x: def.start.x, z: def.start.z + 0.9, w: 2.5, d: 4.4 }];
  const out = [p(def.start, 2.3)];
  if (id === 'ploce') out.push(p(def.c, def.n * def.a + 0.9));
  if (id === 'berba') out.push(p(def.kaca, 2.2));
  if (id === 'krtice') out.push(...rupe(def).map((r) => p(r, 1.9)));
  return out;
}

/** Stalni dijelovi igara u svjetovima. Poziva se jednom (main.js), kao addIgriceProps. */
export function addZabavaProps(worlds) {
  for (const [id, def] of Object.entries(ZABAVA)) {
    const w = worlds[def.region];
    if (!w) continue;
    w.zabava = w.zabava || {};
    const ref = (w.zabava[id] = {});
    w.noDig = [...(w.noDig || []), ...bezTrave(id, def)];
    const p = pocetnaPloca(def);
    if (id !== 'pecanje') {
      p.position.set(def.start.x, w.groundHeight(def.start.x, def.start.z), def.start.z);
      w.root.add(p);
    }
    if (id === 'disk') {
      const k = krug(def.r - 0.14, def.r, 0xffffff, 0.5);
      k.position.set(def.c.x, 0.05, def.c.z);
      w.root.add(k);
    }
    if (id === 'ploce') dodajPloce(w, def, ref);
    if (id === 'nogomet') dodajIgraliste(w, def, ref);
    if (id === 'berba') dodajKacu(w, def, ref);
    if (id === 'krtice') dodajRupe(w, def, ref);
    if (id === 'rukavice') dodajHrpe(w, def, ref);
    if (id === 'pecanje') dodajDaske(w, def);
  }
}

// ------------------------------------------------------------------ privremeni predmeti
export function diskMesh(zlatni) {
  const g = new THREE.Group();
  const m = lam(zlatni ? 0xffc83d : 0xff5a5f, zlatni ? { emissive: 0x6a4a00 } : { emissive: 0x3a0a0c });
  g.add(dio(new THREE.CylinderGeometry(0.34, 0.4, 0.07, 22), m));
  const o = dio(new THREE.TorusGeometry(0.38, 0.05, 8, 24), lam(0xffffff));
  o.rotation.x = Math.PI / 2;
  g.add(o);
  return g;
}
/** Uskličnik iznad plovka kad riba zagrize: vidi se i kad igrač ne gleda natpis na vrhu. */
export function usklicnik() {
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
  const k = c.getContext('2d');
  k.fillStyle = '#ffc83d';
  k.beginPath();
  k.arc(32, 32, 30, 0, Math.PI * 2);
  k.fill();
  k.fillStyle = '#3a2408';
  k.font = '900 46px system-ui, sans-serif';
  k.textAlign = 'center';
  k.textBaseline = 'middle';
  k.fillText('!', 32, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.setScalar(0.9);
  return s;
}
export const metaMesh = (boja) => {
  const g = new THREE.Group();
  const v = krug(0.95, 1.15, boja, 0.9);
  const p = new THREE.Mesh(new THREE.CircleGeometry(0.95, 28), sjaj(boja, 0.22));
  p.rotation.x = -Math.PI / 2;
  g.add(v, p);
  g.userData.vanjski = v;
  return g;
};
export function loptaMesh(r) {
  const g = new THREE.Group();
  const l = kugla(lam(0xffffff), 0, 0, 0, r);
  l.castShadow = true;
  g.add(l);
  const crno = lam(0x22252b);
  const f = (1 + Math.sqrt(5)) / 2;
  for (const a of [-1, 1]) for (const b of [-f, f]) for (const v of [[0, a, b], [a, b, 0], [b, 0, a]]) {
    const n = new THREE.Vector3(...v).normalize();
    const p = new THREE.Mesh(new THREE.CircleGeometry(r * 0.3, 5), crno);
    p.position.copy(n).multiplyScalar(r * 1.005);
    p.lookAt(n.clone().multiplyScalar(3));
    g.add(p);
  }
  return g;
}
export function krticaMesh(vrsta) {
  const g = new THREE.Group();
  if (vrsta === 'jez') {
    const lice = lam(0xe2c08f);
    g.add(kugla(lam(0x6a5140), 0, 0.3, 0, 0.36, 0.36, 0.36), kugla(lice, 0, 0.26, 0.22, 0.2, 0.18, 0.24), kugla(lam(0x1a1412), 0, 0.27, 0.47, 0.055));
    const bod = new THREE.ConeGeometry(0.05, 0.26, 5);
    const bm = lam(0x3f3028);
    for (let i = 0; i < 34; i++) {
      const y = 1 - (i / 33) * 1.25;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const a = i * 2.4;
      const n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      if (n.z > 0.55 && n.y < 0.6) continue;
      const c = new THREE.Mesh(bod, bm);
      c.position.set(n.x * 0.42, 0.3 + n.y * 0.42, n.z * 0.42);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      g.add(c);
    }
  } else {
    const krzno = vrsta === 'zlatna' ? lam(0xffc83d, { emissive: 0x5a3c00 }) : lam(0x4d4350);
    const roza = lam(0xffa3b1);
    g.add(kugla(krzno, 0, 0.3, 0, 0.33, 0.5, 0.33), kugla(krzno, 0, 0.5, 0.16, 0.22, 0.2, 0.24), kugla(roza, 0, 0.52, 0.42, 0.075));
    for (const s of [-1, 1]) g.add(kugla(roza, s * 0.3, 0.26, 0.2, 0.12, 0.06, 0.14));
  }
  const oko = lam(0x111111);
  const y = vrsta === 'jez' ? 0.36 : 0.62;
  for (const s of [-1, 1]) g.add(kugla(oko, s * 0.1, y, vrsta === 'jez' ? 0.37 : 0.31, 0.04));
  return g;
}
export function grozdMesh(zlatni) {
  const g = new THREE.Group();
  const m = zlatni ? lam(0xffc83d, { emissive: 0x6a4a00 }) : lam(0x7a3fa0, { emissive: 0x1e0a2c });
  for (const [x, y, z] of [[0, 0, 0], [0.13, 0.13, 0], [-0.12, 0.13, 0.06], [0, 0.13, -0.13], [0.17, 0.28, 0.08], [-0.17, 0.28, -0.05], [0.02, 0.28, 0.16], [0, 0.28, -0.1]]) g.add(kugla(m, x, y, z, 0.12));
  g.add(dio(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 5), lam(0x6a4a2a), 0, 0.46, 0));
  return g;
}
export function osaMesh() {
  const g = new THREE.Group();
  g.add(kugla(lam(0xffc21f), 0, 0, 0, 0.16, 0.15, 0.24), kugla(lam(0x1d1a16), 0, 0, 0.24, 0.12));
  for (const z of [-0.12, 0, 0.12]) g.add(dio(new THREE.TorusGeometry(0.145, 0.025, 6, 14), lam(0x1d1a16), 0, 0, z));
  const krila = [];
  for (const s of [-1, 1]) {
    const k = kugla(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false }), s * 0.17, 0.15, 0, 0.17, 0.02, 0.09);
    krila.push(k);
    g.add(k);
  }
  g.userData.krila = krila;
  return g;
}
/** Košara na leđima psa: napuni se kuglicama. */
export function kosaraMesh() {
  const g = new THREE.Group();
  g.add(dio(new THREE.CylinderGeometry(0.24, 0.18, 0.24, 14, 1, true), new THREE.MeshLambertMaterial({ color: 0xc79a5a, side: THREE.DoubleSide }), 0, 0.12, 0));
  const puno = kugla(lam(0x7a3fa0), 0, 0.14, 0, 0.21, 0.001, 0.21);
  puno.visible = false;
  g.add(puno);
  g.userData.puno = puno;
  return g;
}
export function rukavicaMesh(i) {
  const r = RUKAVICE[i];
  const g = new THREE.Group();
  const m = lam(r.hex);
  g.add(kugla(m, 0, 0.34, 0, 0.26, 0.32, 0.12), kugla(m, 0.26, 0.26, 0, 0.1, 0.17, 0.09), dio(new THREE.CylinderGeometry(0.19, 0.19, 0.16, 14), lam(0xffffff), 0, 0.02, 0));
  const t = slikaNaPloci((c, p) => {
    c.clearRect(0, 0, p, p);
    c.fillStyle = '#ffffff';
    c.font = `bold ${p * 0.8}px system-ui, "Segoe UI Symbol", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(r.znak, p / 2, p * 0.54);
  }, 64);
  for (const s of [-1, 1]) {
    const z = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    z.position.set(0, 0.36, s * 0.13);
    if (s < 0) z.rotation.y = Math.PI;
    g.add(z);
  }
  return g;
}
export function plovakMesh() {
  const g = new THREE.Group();
  g.scale.setScalar(1.7); // vidi se i s obale
  g.add(kugla(lam(0xffffff), 0, 0, 0, 0.17), kugla(lam(0xff3b30, { emissive: 0x4a0a06 }), 0, 0.07, 0, 0.165, 0.13, 0.165), dio(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6), lam(0xff3b30), 0, 0.3, 0));
  return g;
}
export function ribaMesh(riba) {
  const g = new THREE.Group();
  const m = lam(riba.boja);
  const s = Math.min(1.5, 0.55 + Math.sqrt(riba.kg[1]) * 0.13);
  g.add(kugla(m, 0, 0, 0, 0.13, 0.2, 0.46));
  const rep = dio(new THREE.ConeGeometry(0.2, 0.3, 4), m, 0, 0, -0.54, [0.25, 1, 1]);
  rep.rotation.x = Math.PI / 2;
  const leda = dio(new THREE.ConeGeometry(0.13, 0.22, 4), m, 0, 0.22, -0.02, [0.25, 1, 1]);
  g.add(rep, leda);
  for (const x of [-1, 1]) g.add(kugla(lam(0xffffff), x * 0.1, 0.05, 0.3, 0.045), kugla(lam(0x111111), x * 0.13, 0.05, 0.31, 0.025));
  g.scale.setScalar(s);
  return g;
}
export function oslobodi(o) {
  o.parent?.remove(o);
  o.traverse?.((m) => {
    if (m.geometry && m.geometry !== KUGLA) m.geometry.dispose?.();
    if (m.material && !m.material.userData?.unique) {
      m.material.map?.dispose?.();
      m.material.dispose?.();
    }
  });
}
