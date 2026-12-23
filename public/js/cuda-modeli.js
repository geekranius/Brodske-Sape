// Izgled osam čuda Divljine i vatrometa na Vatrištu. Svako čudo se gradi tek kad mu se pas približi
// (world.mjesto), a dijelovi koje igra miče ostaju zasebni i spremljeni su u world.cuda[id].
import * as THREE from 'three';
import { alat } from './divljina-mjesta.js';
import { circleCollider } from './physics.js';
import { KAMERA } from './izgled.js';
import {
  CUDO, METE, VATRISTE_CUDA, TIPKE, BOJE_TIPKI, KLAVIR, KLOBUCI, ZVJEZDICE, TOBOGAN, stazaTobogana, PATKICE, KRISTALI, NAPITAK, STOLICI, GRUDA,
} from './cuda-podaci.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const sjajni = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide });
const DUGA = [0xff5a5a, 0xff9a3d, 0xffd23f, 0x7ddc5a, 0x4aa8ff, 0x8f7bff];
const dio = (g, geo, mat, x = 0, y = 0, z = 0, sjena = true) => {
  const m = new THREE.Mesh(geo, typeof mat === 'number' ? lam(mat) : mat);
  m.position.set(x, y, z);
  m.castShadow = sjena;
  m.receiveShadow = true;
  g.add(m);
  return m;
};
const giba = (o) => {
  o.userData.giba = true;
  return o;
};

// Ono što je između kamere i psa točkasto se razrijedi (izgled.js). Dinka, top, žlijeb i tanjur
// igrač baš tada želi vidjeti, pa se dok vozi ne razrjeđuju.
const NISTA = new THREE.Vector4(0, 1, 1, 0);
const KAMERA_VOZILA = { value: KAMERA.value };
export const vidiVozilo = (vozi) => (KAMERA_VOZILA.value = vozi ? NISTA : KAMERA.value);
export function vozilo(o) {
  o.traverse((m) => {
    if (!m.isMesh || m.material.userData.vozilo) return;
    const prije = m.material.onBeforeCompile;
    m.material.userData.vozilo = true;
    m.material.onBeforeCompile = function (sh, r) {
      prije.call(this, sh, r);
      sh.uniforms.uKamera = KAMERA_VOZILA;
    };
  });
  return o;
}

function zvijezdaGeo(r = 0.5, debljina = 0.18) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const q = i % 2 ? r * 0.46 : r;
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: debljina, bevelEnabled: false }).translate(0, 0, -debljina / 2);
}

// ------------------------------------------------------------------ dinosaur (Dinko i mala Dina)
/** Prijateljski dugovrati dinosaur, okrenut prema +z. Stopala su na y = 0, leđa na oko 5 m. */
export function napraviDinosaura(boja = 0x5fbf7a, trbuh = 0xe6f0b8, pjege = 0x3f9a66) {
  const root = new THREE.Group();
  root.name = 'dinosaur';
  const tijelo = new THREE.Group();
  root.add(tijelo);
  const K = lam(boja);
  const T = lam(trbuh);
  const P = lam(pjege);
  dio(tijelo, new THREE.SphereGeometry(1, 20, 14), K, 0, 3.7, 0).scale.set(1.55, 1.4, 2.5);
  dio(tijelo, new THREE.SphereGeometry(1, 16, 12), T, 0, 3.3, 0.05).scale.set(1.35, 1.22, 2.3);
  for (let i = 0; i < 7; i++) dio(tijelo, new THREE.SphereGeometry(0.3 + (i % 3) * 0.08, 8, 6), P, (i % 2 ? 1 : -1) * (0.75 + (i % 3) * 0.2), 4.55 - (i % 3) * 0.12, -1.7 + i * 0.52).scale.set(1, 0.5, 1);
  // sedlo za pse
  dio(tijelo, new THREE.CylinderGeometry(0.85, 0.95, 0.3, 14), 0xd0402f, 0, 5.02, -0.1).scale.z = 1.35;
  dio(tijelo, new THREE.TorusGeometry(0.85, 0.12, 6, 18), 0xffd23f, 0, 5.17, -0.1).rotation.x = Math.PI / 2;
  // vrat i glava
  const vrat = new THREE.Group();
  vrat.position.set(0, 4.1, 1.9);
  tijelo.add(vrat);
  for (let i = 0; i < 7; i++) {
    const k = i / 6;
    dio(vrat, new THREE.SphereGeometry(0.78 - k * 0.36, 12, 9), K, 0, k * 3.4, 0.2 + Math.sin(k * 1.5) * 1.35).scale.y = 1.25;
  }
  const glava = new THREE.Group();
  glava.position.set(0, 3.95, 1.75);
  vrat.add(glava);
  dio(glava, new THREE.SphereGeometry(0.62, 16, 12), K, 0, 0, 0.1).scale.set(0.95, 0.9, 1.15);
  dio(glava, new THREE.SphereGeometry(0.5, 14, 10), T, 0, -0.14, 0.62).scale.set(0.95, 0.72, 1);
  for (const s of [-1, 1]) {
    dio(glava, new THREE.SphereGeometry(0.17, 10, 8), 0xffffff, s * 0.42, 0.26, 0.42);
    dio(glava, new THREE.SphereGeometry(0.1, 8, 6), 0x1a1a22, s * 0.49, 0.27, 0.53);
    dio(glava, new THREE.SphereGeometry(0.05, 6, 5), 0x2f5a3a, s * 0.16, 0.02, 1.08);
    dio(glava, new THREE.SphereGeometry(0.13, 8, 6), 0xff9aa8, s * 0.42, -0.08, 0.72).scale.z = 0.5;
  }
  const osmijeh = dio(glava, new THREE.TorusGeometry(0.3, 0.035, 5, 14, Math.PI), 0x2f5a3a, 0, -0.16, 0.98);
  osmijeh.rotation.set(0.25, 0, Math.PI);
  // rep
  const rep = [];
  let rod = new THREE.Group();
  rod.position.set(0, 3.7, -2.1);
  tijelo.add(rod);
  for (let i = 0; i < 6; i++) {
    dio(rod, new THREE.SphereGeometry(0.95 - i * 0.145, 12, 9), K, 0, 0, -0.35).scale.z = 1.35;
    rep.push(rod);
    const n = new THREE.Group();
    n.position.set(0, -0.12, -0.9);
    rod.add(n);
    rod = n;
  }
  // noge
  const noge = [];
  for (const [x, z] of [[-0.95, 1.35], [0.95, 1.35], [-0.95, -1.35], [0.95, -1.35]]) {
    const n = new THREE.Group();
    n.position.set(x, 3, z);
    root.add(n);
    dio(n, new THREE.CylinderGeometry(0.55, 0.5, 2.6, 12), K, 0, -1.4, 0);
    dio(n, new THREE.CylinderGeometry(0.56, 0.64, 0.4, 12), K, 0, -2.8, 0);
    for (const q of [-0.3, 0, 0.3]) dio(n, new THREE.SphereGeometry(0.15, 7, 5), 0xfff6dc, q, -2.88, 0.55, false);
    noge.push(n);
  }
  giba(root);
  let propinje = 0;
  root.userData.propni = () => (propinje = 1.6);
  root.userData.nagib = 0;
  root.userData.update = (dt, t, hoda = true, tempo = 1) => {
    propinje = Math.max(0, propinje - dt);
    const p = Math.sin(Math.min(1, propinje / 1.6) * Math.PI);
    root.userData.nagib = p;
    tijelo.rotation.x = -p * 0.3;
    tijelo.position.y = (hoda ? Math.abs(Math.sin(t * 2.2 * tempo)) * 0.09 : 0) + p * 0.5;
    noge.forEach((n, i) => (n.rotation.x = hoda ? Math.sin(t * 2.2 * tempo + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.32 : 0));
    if (p > 0) for (const i of [0, 1]) noge[i].rotation.x = -p * 0.9;
    vrat.rotation.set(Math.sin(t * 1.1) * 0.06 - p * 0.25, Math.sin(t * 0.5) * 0.25, 0);
    glava.rotation.set(Math.sin(t * 1.7) * 0.08 - p * 0.4, Math.sin(t * 0.7) * 0.2, 0);
    rep.forEach((r, i) => (r.rotation.y = Math.sin(t * 1.4 - i * 0.6) * 0.13));
  };
  return root;
}

// ------------------------------------------------------------------ leteći tanjur
/** Tanjur s prozirnom kupolom; sjedalo je na y = 0. */
export function napraviTanjur() {
  const root = new THREE.Group();
  root.name = 'tanjur';
  giba(root);
  const disk = new THREE.Group();
  root.add(disk);
  dio(disk, new THREE.CylinderGeometry(1.5, 3.4, 0.7, 28), 0xc9d2e6, 0, -0.05, 0);
  dio(disk, new THREE.CylinderGeometry(3.4, 1.7, 0.75, 28), 0x8f7bd8, 0, -0.77, 0);
  dio(disk, new THREE.TorusGeometry(3.4, 0.14, 8, 32), 0xffd23f, 0, -0.4, 0).rotation.x = Math.PI / 2;
  dio(disk, new THREE.CylinderGeometry(1.1, 0.7, 0.35, 20), sjajni(0x9affd8), 0, -1.25, 0, false);
  const lampice = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    lampice.push(dio(disk, new THREE.SphereGeometry(0.17, 8, 6), new THREE.MeshBasicMaterial({ color: DUGA[i % 6] }), Math.cos(a) * 2.75, 0.06, Math.sin(a) * 2.75, false));
  }
  const kupola = dio(root, new THREE.SphereGeometry(1.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xaef0ff, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide }), 0, 0.28, 0, false);
  kupola.scale.y = 1.05;
  const zraka = dio(root, new THREE.ConeGeometry(3, 9, 24, 1, true), sjajni(0x9affd8, 0.24), 0, -5.7, 0, false);
  zraka.visible = false;
  for (const o of [kupola, zraka]) o.userData.razmakIgnore = true;
  root.userData.zraka = zraka;
  root.userData.update = (dt, t) => {
    disk.rotation.y += dt * 1.3;
    lampice.forEach((l, i) => l.scale.setScalar(0.8 + 0.5 * Math.max(0, Math.sin(t * 6 - i))));
  };
  return root;
}

// mali zeleni pas iz svemira
function napraviZukija() {
  const g = giba(new THREE.Group());
  const Z = lam(0x7be08a);
  dio(g, new THREE.SphereGeometry(0.42, 14, 10), Z, 0, 0.55, 0).scale.set(0.85, 0.9, 1.1);
  const gl = new THREE.Group();
  gl.position.set(0, 1.18, 0.22);
  g.add(gl);
  dio(gl, new THREE.SphereGeometry(0.46, 16, 12), Z);
  dio(gl, new THREE.SphereGeometry(0.2, 10, 8), 0xc8f5c0, 0, -0.12, 0.38);
  dio(gl, new THREE.SphereGeometry(0.07, 8, 6), 0x2a4a3a, 0, -0.05, 0.57);
  for (const s of [-1, 1]) {
    dio(gl, new THREE.SphereGeometry(0.15, 12, 9), 0x15151f, s * 0.2, 0.1, 0.35).scale.set(0.85, 1.2, 0.6);
    dio(gl, new THREE.SphereGeometry(0.045, 6, 5), 0xffffff, s * 0.17, 0.17, 0.45, false);
    dio(gl, new THREE.CylinderGeometry(0.025, 0.025, 0.42, 5), Z, s * 0.2, 0.58, 0).rotation.z = -s * 0.35;
    dio(gl, new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd23f }), s * 0.275, 0.79, 0, false);
    for (const z of [-0.22, 0.24]) dio(g, new THREE.CylinderGeometry(0.1, 0.11, 0.35, 8), Z, s * 0.2, 0.18, z);
  }
  g.userData.glava = gl;
  return g;
}

// ------------------------------------------------------------------ crtači pojedinih čuda
const CRTAJ = {
  klavir(A, R) {
    const { sirina: s, duzina: d } = KLAVIR;
    const W = s * 10;
    A.kutija(W + 1.2, 0.1, d + 1.2, 0x2a2430, 0, 0.03, 0);
    // crveni sagovi i zlatni rub
    for (const z of [-1, 1]) A.kutija(W + 1.4, 0.16, 0.24, 0xe8b83a, 0, 0.08, z * (d / 2 + 0.6));
    for (const x of [-1, 1]) A.kutija(0.24, 0.16, d + 1.4, 0xe8b83a, x * (W / 2 + 0.6), 0.08, 0);
    R.tipke = TIPKE.map((t) => {
      const m = giba(dio(A.g, new THREE.BoxGeometry(t.w - 0.08, 0.14, t.d - 0.06), new THREE.MeshLambertMaterial({ color: t.crna ? 0x26222e : 0xfffdf6 }), t.x, t.crna ? 0.17 : 0.13, t.z, false));
      m.userData.boja0 = m.material.color.clone();
      m.userData.sjaj = new THREE.Color(t.crna ? 0xb48cff : BOJE_TIPKI[t.i]);
      m.userData.y0 = m.position.y;
      return m;
    });
    // šarene točke na bijelim tipkama
    TIPKE.filter((t) => !t.crna).forEach((t) => (dio(A.g, new THREE.CylinderGeometry(0.42, 0.42, 0.03, 18), lam(BOJE_TIPKI[t.i]), t.x, 0.215, d / 2 - 1.1, false).userData.razmakIgnore = true));
    // poklopac klavira na sjevernoj strani i note koje plešu
    A.kutija(W + 1.2, 2.6, 0.5, 0x2a2430, 0, 1.3, -d / 2 - 1.2);
    A.kutija(W + 1.6, 0.25, 0.9, 0x3d3446, 0, 2.7, -d / 2 - 1.2);
    A.zid(0, -d / 2 - 1.2, W + 1.2, 0.8, 2.8);
    A.ploca(['🎹 DIVOVSKI KLAVIR', 'trči po tipkama!'], 0, 1.4, -d / 2 - 0.93, 0, 9, 1.7, '#5a2a6a');
    for (let i = 0; i < 5; i++) {
      const n = new THREE.Group();
      dio(n, new THREE.SphereGeometry(0.34, 10, 8), DUGA[i]).scale.set(1.2, 0.85, 0.7);
      dio(n, new THREE.CylinderGeometry(0.06, 0.06, 1.3, 6), DUGA[i], 0.32, 0.66, 0);
      dio(n, new THREE.BoxGeometry(0.5, 0.18, 0.08), DUGA[i], 0.55, 1.22, 0);
      n.position.set(-9 + i * 4.5, 4, -d / 2 - 1.2);
      A.g.add(n);
      A.mice(n, (o, dt, t) => {
        o.position.y = 4 + Math.sin(t * 2 + i * 1.1) * 0.5;
        o.rotation.z = Math.sin(t * 1.6 + i) * 0.25;
      });
    }
    // notni stalak za pjesme
    A.valjak(0.09, 0.3, 1.5, 0x6b4a2e, 0, 0.75, d / 2 + 2.4, 8);
    A.kutija(1.5, 1, 0.1, 0xfffdf6, 0, 1.75, d / 2 + 2.4).rotation.x = -0.35;
    A.ploca(['♪ ♫ ♪', 'PJESME'], 0, 1.77, d / 2 + 2.48, 0, 1.3, 0.8, '#5a2a6a').rotation.x = -0.35;
    A.krug(0, d / 2 + 2.4, 0.4, 2.1);
  },

  gljive(A, R) {
    const boje = [0xff5a5a, 0xff9a3d, 0xffc93f, 0x7ddc5a, 0x3fc9b0, 0x4aa8ff, 0x8f7bff, 0xff7ac8];
    R.klobuci = KLOBUCI.map((k, i) => {
      A.valjak(0.42, 0.62, k.h, 0xf3e8d2, k.x, k.h / 2 - 0.1, k.z, 12);
      const kl = giba(new THREE.Group());
      kl.position.set(k.x, k.h, k.z);
      dio(kl, new THREE.SphereGeometry(k.r, 22, 9, 0, Math.PI * 2, 0, Math.PI / 2), boje[i], 0, -0.42, 0).scale.y = 0.24;
      dio(kl, new THREE.CylinderGeometry(k.r, 0.6, 0.3, 22), 0xfff3dc, 0, -0.57, 0);
      for (let q = 0; q < 6; q++) {
        const a = q * 1.05 + i;
        dio(kl, new THREE.CylinderGeometry(0.2, 0.2, 0.05, 10), 0xffffff, Math.cos(a) * 1.05, -0.09, Math.sin(a) * 1.05, false);
      }
      A.g.add(kl);
      return kl;
    });
    const geo = zvijezdaGeo(0.62);
    R.zvjezdice = ZVJEZDICE.map((z) => giba(dio(A.g, geo, new THREE.MeshBasicMaterial({ color: 0xffd23f }), z.x, z.y, z.z, false)));
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + 0.2;
      const r = 14.5 + (i % 3) * 1.6;
      A.valjak(0.1, 0.14, 0.5, 0xf3e8d2, Math.cos(a) * r, 0.25, Math.sin(a) * r, 7);
      A.kugla(0.34, boje[i % 8], Math.cos(a) * r, 0.52, Math.sin(a) * r, [1, 0.6, 1]);
    }
    natpis(A, 5, 17.5, ['🍄 SKAKUTAVE GLJIVE', 'drži skok = jače!'], '#a8402f');
  },

  dino(A, R) {
    // staza kojom Dinko hoda, jezerce i divovske paprati
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      A.valjak(0.62, 0.62, 0.05, 0xb98a5a, Math.cos(a) * 19 + (i % 2 ? 0.8 : -0.8) * Math.cos(a), 0.02, Math.sin(a) * 19 + (i % 2 ? 0.8 : -0.8) * Math.sin(a), 9);
    }
    A.valjak(5, 5, 0.06, 0x5ab8d0, 0, 0.02, 0, 26);
    for (let i = 0; i < 12; i++) A.kugla(0.6 + (i % 3) * 0.15, 0x9a7a5c, Math.cos(i * 0.524) * 5.3, 0.15, Math.sin(i * 0.524) * 5.3, [1, 0.6, 1]);
    for (const [x, z] of [[8, 7], [-8, 8], [-9, -7], [8, -8], [26, 12], [-12, 25], [13, -25]]) {
      A.valjak(0.22, 0.34, 2.8, 0x8a5a3a, x, 1.4, z, 8);
      for (let q = 0; q < 7; q++) {
        const l = A.kutija(0.5, 0.07, 2.3, q % 2 ? 0x4fa84a : 0x6cc45a, x + Math.sin(q * 0.9) * 0.95, 2.75, z + Math.cos(q * 0.9) * 0.95);
        l.rotation.order = 'YXZ';
        l.rotation.set(0.45, q * 0.9, 0);
      }
      A.krug(x, z, 0.4, 2.8);
    }
    // gnijezdo s jajima
    for (let i = 0; i < 10; i++) A.valjak(0.13, 0.13, 1.7, 0xa07a45, Math.cos(i * 0.63) * 1.3 - 0.5, 0.22 + (i % 2) * 0.14, Math.sin(i * 0.63) * 1.3 + 10, 6, [Math.PI / 2, 0, i * 0.63]);
    for (const [x, z, b] of [[-0.9, 9.8, 0xffe0a8], [-0.1, 9.6, 0xbfe8ff], [-0.5, 10.5, 0xffc8dc]]) A.kugla(0.42, b, x, 0.55, z, [1, 1.35, 1]);
    A.krug(-0.5, 10, 1.6, 0.6);
    R.dinko = vozilo(napraviDinosaura());
    R.dina = napraviDinosaura(0xff9ab0, 0xfff0d8, 0xe0607a);
    R.dina.scale.setScalar(0.24);
    R.dina.position.set(-3, 0, 11);
    A.g.add(R.dinko, R.dina);
    natpis(A, -27, 3.5, ['🦕 DINKOVA DOLINA', 'popni se na Dinka!'], '#2f7a4a', -Math.PI / 2);
  },

  tobogan(A, R) {
    // toranj
    A.valjak(1.05, 1.5, 15.4, 0xffd23f, 0, 7.7, 0, 14);
    for (let i = 0; i < 5; i++) A.valjak(1.38 - i * 0.07, 1.42 - i * 0.07, 0.7, i % 2 ? 0x4aa8ff : 0xff5a7a, 0, 1.6 + i * 3, 0, 14);
    A.valjak(2.4, 2.4, 0.3, 0xffffff, 0, 15.5, 0, 18);
    A.kutija(1.8, 0.24, 4.4, 0xffffff, 0, 15.55, -3.6);
    A.stozac(2.7, 2, 0xff5a7a, 0, 18.7, 0, 16);
    for (let i = 0; i < 6; i++) A.valjak(0.09, 0.09, 2.2, 0xffffff, Math.cos(i * 1.047) * 2.1, 16.7, Math.sin(i * 1.047) * 2.1, 6);
    A.krug(0, 0, 1.6, 4); // nizak sudar: kamera na toboganu ne zapinje za toranj
    // žlijeb: presjek u obliku slova U duž staze
    const st = stazaTobogana();
    const presjek = 9;
    const pos = [];
    const boja = [];
    const idx = [];
    const c = new THREE.Color();
    st.forEach(([x, y, z], i) => {
      const [x2, , z2] = st[Math.min(st.length - 1, i + 1)];
      const [x1, , z1] = st[Math.max(0, i - 1)];
      const L = Math.hypot(x2 - x1, z2 - z1) || 1;
      const nx = -(z2 - z1) / L;
      const nz = (x2 - x1) / L;
      c.setHex(DUGA[Math.floor(i / 8) % 6]);
      for (let k = 0; k < presjek; k++) {
        const u = (k / (presjek - 1)) * 2 - 1;
        const w = u * (TOBOGAN.sirina + 0.45);
        pos.push(x + nx * w, y + u * u * 0.95 - 0.06, z + nz * w);
        boja.push(c.r, c.g, c.b);
      }
      if (i) for (let k = 0; k < presjek - 1; k++) {
        const a = (i - 1) * presjek + k;
        idx.push(a, a + 1, a + presjek, a + 1, a + presjek + 1, a + presjek);
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(boja, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const zlijeb = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    zlijeb.name = 'zlijeb';
    zlijeb.castShadow = true;
    zlijeb.receiveShadow = true;
    zlijeb.userData.razmakIgnore = true;
    A.g.add(vozilo(zlijeb));
    // stupovi ispod staze
    for (let i = 14; i < st.length - 20; i += 19) {
      const [x, y, z] = st[i];
      const y0 = A.tlo(x, z);
      if (y - y0 < 1.2) continue;
      const nize = st.some((p, j) => Math.abs(j - i) > 10 && Math.hypot(p[0] - x, p[2] - z) < 1.9 && p[1] < y - 1);
      if (nize) {
        // greda do tornja umjesto stupa kroz donji krug
        const L = Math.hypot(x, z);
        A.kutija(0.24, 0.24, L, 0xffffff, x / 2, y - 0.3, z / 2, Math.atan2(x, z));
        continue;
      }
      A.valjak(0.14, 0.18, y - y0, 0xffffff, x, (y + y0) / 2 - 0.1, z, 7);
      A.krug(x, z, 0.25, y);
    }
    R.patkice = PATKICE.map(([k, off]) => {
      const i = Math.round(k * (st.length - 1));
      const [x, y, z] = st[i];
      const [x2, , z2] = st[i + 1];
      const L = Math.hypot(x2 - x, z2 - z) || 1;
      const p = giba(new THREE.Group());
      dio(p, new THREE.SphereGeometry(0.36, 12, 9), 0xffd62e, 0, 0.25, 0, false).scale.set(0.9, 0.75, 1.15);
      dio(p, new THREE.SphereGeometry(0.24, 10, 8), 0xffd62e, 0, 0.62, 0.24, false);
      dio(p, new THREE.ConeGeometry(0.11, 0.24, 6), 0xff7a2a, 0, 0.6, 0.52, false).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) dio(p, new THREE.SphereGeometry(0.045, 6, 5), 0x1a1a1a, s * 0.13, 0.68, 0.42, false);
      const w = off * TOBOGAN.sirina;
      p.position.set(x - ((z2 - z) / L) * w, y + off * off * 0.5 + 0.05, z + ((x2 - x) / L) * w);
      p.rotation.y = Math.atan2(x2 - x, z2 - z) + Math.PI;
      A.g.add(p);
      return p;
    });
    R.mjehur = giba(A.sjaj(new THREE.SphereGeometry(1.25, 18, 12), 0xb8f0ff, 0.35, 0, 1, -7.5));
    R.mjehur.visible = false;
    A.valjak(1.4, 1.4, 0.12, 0x4aa8ff, 0, 0.06, -7.5, 20);
    A.valjak(1, 1, 0.16, 0xffffff, 0, 0.06, -7.5, 20);
    natpis(A, 3.4, -8.6, ['🛝 VODENI TOBOGAN', 'stani na plavi krug'], '#1f6aa8', Math.PI);
  },

  top(A, R) {
    for (let i = 0; i < 12; i++) A.kutija(2.7, 0.14, 0.9, i % 2 ? 0xff5a5a : 0xfff6e6, Math.cos(i * 0.5236) * 4.8, 0.07, Math.sin(i * 0.5236) * 4.8, -i * 0.5236 + Math.PI / 2);
    A.valjak(3.6, 3.8, 0.3, 0x8a3a5a, 0, 0.12, 0, 24);
    A.valjak(2.2, 2.4, 0.4, 0xffd23f, 0, 0.35, 0, 20);
    A.krug(0, 0, 1.8, 1.2);
    const top = giba(new THREE.Group());
    top.position.y = 0.5;
    A.g.add(top);
    for (const s of [-1, 1]) {
      const k = dio(top, new THREE.TorusGeometry(0.85, 0.16, 8, 20), 0xffd23f, s * 1.15, 0.85, -0.2);
      k.rotation.y = Math.PI / 2;
      for (let q = 0; q < 4; q++) dio(top, new THREE.BoxGeometry(0.1, 1.6, 0.14), 0xffd23f, s * 1.15, 0.85, -0.2).rotation.x = (q * Math.PI) / 4;
      dio(top, new THREE.BoxGeometry(0.24, 1.2, 0.9), 0x5a2a6a, s * 0.95, 0.9, -0.2);
    }
    const cijev = new THREE.Group();
    cijev.position.set(0, 1.3, -0.2);
    top.add(cijev);
    const C = dio(cijev, new THREE.CylinderGeometry(0.92, 0.72, 3.1, 20, 1, true), new THREE.MeshLambertMaterial({ color: 0x3a5ad0, side: THREE.DoubleSide }), 0, 0, 0.75);
    C.rotation.x = Math.PI / 2;
    dio(cijev, new THREE.SphereGeometry(0.74, 16, 10), 0x3a5ad0, 0, 0, -0.8);
    for (const [z, r, b] of [[2.28, 0.95, 0xffd23f], [1.2, 0.87, 0xff5a5a], [0, 0.79, 0xffd23f]]) dio(cijev, new THREE.TorusGeometry(r, 0.12, 8, 22), b, 0, 0, z);
    for (let i = 0; i < 5; i++) dio(cijev, zvijezdaGeo(0.2, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff }), Math.cos(i * 1.257) * 0.85, Math.sin(i * 1.257) * 0.85, 0.62, false).quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.cos(i * 1.257), Math.sin(i * 1.257), 0));
    cijev.rotation.x = -0.87;
    R.top = vozilo(top);
    R.cijev = cijev;
    // cirkuski šator uz rub i zastavice
    A.valjak(2.6, 2.6, 2.2, 0xfff6e6, -7.4, 1.1, -6.6, 12);
    for (let i = 0; i < 6; i++) A.kutija(0.9, 2.22, 0.1, 0xff5a5a, -7.4 + Math.sin(i * 1.047) * 2.56, 1.1, -6.6 + Math.cos(i * 1.047) * 2.56, i * 1.047);
    A.stozac(3.2, 2.4, 0xff5a5a, -7.4, 3.4, -6.6, 12);
    A.kugla(0.25, 0xffd23f, -7.4, 4.7, -6.6);
    A.krug(-7.4, -6.6, 2.7, 4);
    natpis(A, -6, 5.5, ['🎪 CIRKUSKI TOP', 'uđi i poleti!'], '#8a3a5a', -0.7);
  },

  tanjur(A, R) {
    A.valjak(4.6, 4.9, 0.3, 0x5a5a78, 0, 0.14, 0, 28);
    A.valjak(3.6, 3.6, 0.34, 0x8f7bd8, 0, 0.15, 0, 28);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const s = giba(dio(A.g, new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: DUGA[i % 6] }), Math.cos(a) * 4.2, 0.36, Math.sin(a) * 4.2, false));
      A.mice(s, (o, dt, t) => o.scale.setScalar(0.7 + 0.6 * Math.max(0, Math.sin(t * 4 - i * 0.52))));
    }
    R.tanjur = vozilo(napraviTanjur());
    R.tanjur.position.set(0, 1.9, 0);
    A.g.add(R.tanjur);
    R.zuki = napraviZukija();
    R.zuki.position.set(5.6, 0, 4.2);
    R.zuki.rotation.y = 0.8;
    A.g.add(R.zuki);
    A.mice(R.zuki, (o, dt, t) => {
      o.position.y = Math.max(0, Math.sin(t * 2.4)) * 0.25;
      o.userData.glava.rotation.z = Math.sin(t * 1.3) * 0.25;
    });
    A.krug(5.6, 4.2, 0.5, 1.6);
    natpis(A, -5.6, 6, ['🛸 LETEĆI TANJUR', 'Zuki te vozi u zrak!'], '#4a3a8a', -0.4);
  },

  kotlic(A, R) {
    // kotao na vatri
    for (let i = 0; i < 7; i++) A.kugla(0.42, 0x8a857c, Math.cos(i * 0.9) * 1.75, 0.2, Math.sin(i * 0.9) * 1.75);
    const kotao = A.mesh(new THREE.SphereGeometry(1.5, 20, 12, 0, Math.PI * 2, 0.7, Math.PI - 0.7), lam(0x3a3644, { side: THREE.DoubleSide }), 0, 1.6, 0);
    kotao.scale.y = 0.95;
    A.mesh(new THREE.TorusGeometry(1, 0.15, 8, 24), 0x55506a, 0, 2.7, 0, [Math.PI / 2, 0, 0]);
    R.juha = giba(A.mesh(new THREE.CircleGeometry(0.98, 24), new THREE.MeshBasicMaterial({ color: 0x9aff6a }), 0, 2.55, 0, [-Math.PI / 2, 0, 0], false));
    for (let i = 0; i < 6; i++) {
      const s = A.sjaj(new THREE.SphereGeometry(0.16 + (i % 3) * 0.06, 8, 6), DUGA[i], 0.65, 0, 0, 0);
      A.mice(s, (o, dt, t) => {
        const f = (t * 0.45 + i / 6) % 1;
        o.position.set(Math.cos(i * 2.2) * 0.6 * (1 + f), 2.6 + f * 2.8, Math.sin(i * 2.2) * 0.6 * (1 + f));
        o.material.opacity = 0.7 * (1 - f);
      });
    }
    const zlica = A.valjak(0.07, 0.07, 2.8, 0x8a5a32, 0.4, 3.2, 0, 6, [0, 0, -0.35]);
    A.mice(zlica, (o, dt, t) => o.position.set(Math.cos(t * 1.5) * 0.45, 3.2, Math.sin(t * 1.5) * 0.45));
    A.krug(0, 0, 1.7, 2.6);
    // panjevi s bocama
    for (const s of STOLICI) {
      const n = NAPITAK[s.id];
      A.valjak(0.62, 0.72, 0.9, 0x7a5636, s.x, 0.45, s.z, 12);
      A.valjak(0.6, 0.6, 0.05, 0xe0c290, s.x, 0.92, s.z, 12);
      A.krug(s.x, s.z, 0.68, 0.95);
      const b = giba(new THREE.Group());
      b.position.set(s.x, 0.95, s.z);
      dio(b, new THREE.SphereGeometry(0.33, 14, 10), new THREE.MeshLambertMaterial({ color: n.boja, emissive: n.boja, emissiveIntensity: 0.35 }), 0, 0.33, 0);
      dio(b, new THREE.CylinderGeometry(0.11, 0.13, 0.35, 10), 0xe8f6ff, 0, 0.75, 0);
      dio(b, new THREE.CylinderGeometry(0.13, 0.11, 0.16, 8), 0xb98a5a, 0, 0.97, 0);
      A.g.add(b);
      A.mice(b, (o, dt, t) => {
        o.rotation.y = t;
        o.position.y = 0.98 + Math.sin(t * 2 + s.x) * 0.06;
      });
      const ry = Math.atan2(s.x, s.z);
      A.ploca([`${n.icon} ${n.ime.replace(/[ -](napitak|potion)/i, '')}`], s.x * 1.145, 0.5, s.z * 1.145, ry, 1.3, 0.42, '#5a3b1e');
    }
    // vesele svijeće gljive oko čistine
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + 3.3;
      A.valjak(0.12, 0.18, 0.7, 0xf3e8d2, Math.cos(a) * 9.4, 0.35, Math.sin(a) * 9.4, 8);
      A.kugla(0.42, DUGA[i % 6], Math.cos(a) * 9.4, 0.74, Math.sin(a) * 9.4, [1, 0.55, 1]);
    }
    natpis(A, -3.5, 8.6, ['🧪 ČAROBNI KOTLIĆ', 'odaberi napitak'], '#3a6a2a');
  },

  snjegovic(A, R) {
    // krug u koji se gura gruda
    R.krug = giba(A.sjaj(new THREE.RingGeometry(GRUDA.krug - 0.3, GRUDA.krug, 40).rotateX(-Math.PI / 2), 0xff6a6a, 0.85, 0, 0.06, 0));
    const sn = lam(0xf6fbff);
    R.dijelovi = [1.5, 1.1, 0.8].map((r, i) => {
      const o = giba(dio(A.g, new THREE.SphereGeometry(r, 24, 16), sn, 0, [1.3, 3.35, 4.9][i], 0));
      o.visible = false;
      return o;
    });
    // lice, šešir, šal i ruke dolaze s glavom
    const u = giba(new THREE.Group());
    u.visible = false;
    A.g.add(u);
    const gl = new THREE.Group();
    gl.position.y = 4.9;
    u.add(gl);
    for (const s of [-1, 1]) dio(gl, new THREE.SphereGeometry(0.11, 8, 6), 0x15151a, s * 0.28, 0.2, 0.72);
    dio(gl, new THREE.ConeGeometry(0.13, 0.9, 8), 0xff8a2a, 0, 0.02, 1.15).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) dio(gl, new THREE.SphereGeometry(0.06, 6, 5), 0x15151a, (i - 2) * 0.17, -0.3 + Math.abs(i - 2) * 0.07, 0.72);
    dio(gl, new THREE.CylinderGeometry(0.95, 0.95, 0.1, 20), 0x3a3a55, 0, 0.62, 0);
    dio(gl, new THREE.CylinderGeometry(0.58, 0.62, 0.85, 18), 0x3a3a55, 0, 1.05, 0);
    dio(gl, new THREE.CylinderGeometry(0.63, 0.64, 0.2, 18), 0xff5a5a, 0, 0.78, 0);
    dio(u, new THREE.TorusGeometry(0.72, 0.2, 8, 22), 0xff5a5a, 0, 4.25, 0).rotation.x = Math.PI / 2;
    dio(u, new THREE.BoxGeometry(0.36, 1.2, 0.16), 0xff5a5a, 0.35, 3.75, 0.98).rotation.x = -0.12;
    for (let i = 0; i < 3; i++) dio(u, new THREE.SphereGeometry(0.11, 8, 6), 0x2a4ad0, 0, 3.0 + i * 0.36, 1.07 - Math.abs(i - 1) * 0.06);
    R.ruke = [-1, 1].map((s) => {
      const r = new THREE.Group();
      r.position.set(s * 0.95, 3.6, 0);
      dio(r, new THREE.CylinderGeometry(0.06, 0.09, 1.9, 6), 0x6b4a2e, s * 0.85, 0.35, 0).rotation.z = -s * 1.15;
      for (const q of [-0.4, 0.3]) dio(r, new THREE.CylinderGeometry(0.03, 0.04, 0.5, 5), 0x6b4a2e, s * 1.75, 0.8, q * 0.3).rotation.z = -s * (1 + q);
      u.add(r);
      return r;
    });
    R.ukrasi = u;
    R.glava = gl;
    R.gruda = giba(dio(A.g, new THREE.IcosahedronGeometry(1, 2), lam(0xeef6fc), 0, -5, 0));
    R.gruda.visible = false;
    R.strelica = giba(A.sjaj(new THREE.ConeGeometry(0.4, 0.9, 4).rotateX(Math.PI), 0xffd23f, 0.95, 0, -5, 0));
    // jelke s lampicama i sanke uz rub
    for (const a of [0.5, 1.35, 2.4, 3.3, 4.1, 5.4]) {
      const [x, z] = [Math.cos(a) * 18.8, Math.sin(a) * 18.8];
      A.valjak(0.2, 0.28, 0.9, 0x6b4a2e, x, 0.4, z, 7);
      for (let i = 0; i < 3; i++) A.stozac(1.5 - i * 0.38, 1.5, 0x2f7a4a, x, 1.4 + i * 0.95, z, 9);
      for (let i = 0; i < 7; i++) A.kugla(0.12, DUGA[i % 6], x + Math.cos(i * 0.9) * (1.35 - i * 0.14), 1.05 + i * 0.36, z + Math.sin(i * 0.9) * (1.35 - i * 0.14));
      A.krug(x, z, 0.6, 3.6);
    }
    natpis(A, 6, 17, ['⛄ DIVOVSKI SNJEGOVIĆ', 'guraj grudu njuškom'], '#2a5a8a');
  },
};

function natpis(A, x, z, linije, bg, ry = 0) {
  A.valjak(0.09, 0.11, 2.2, 0x6b4a2e, x, 1.1, z, 7);
  const [c, s] = [Math.cos(ry), Math.sin(ry)];
  A.kutija(3.3, 1.05, 0.1, 0x6b4a2e, x, 2.1, z, ry);
  A.ploca(linije, x + s * 0.07, 2.1, z + c * 0.07, ry, 3.1, 0.9, bg);
  A.ploca(linije, x - s * 0.07, 2.1, z - c * 0.07, ry + Math.PI, 3.1, 0.9, bg);
  A.krug(x, z, 0.2, 2.6);
}

function jastuk(m, W, i) {
  const A = alat(m, W);
  const r = m.r - 0.3;
  [[r, 0xff5a5a, 0.5], [r * 0.7, 0xffffff, 0.62], [r * 0.38, 0xffd23f, 0.74]].forEach(([q, b, h]) => A.valjak(q, q * 1.02, h, b, 0, h / 2, 0, 28));
  A.valjak(0.07, 0.09, 5, 0xffffff, r + 0.8, 2.5, 0, 7);
  A.krug(r + 0.8, 0, 0.2, 5);
  const f = A.mesh(new THREE.PlaneGeometry(1.8, 1.1).translate(0.9, 0, 0), lam([0x7ddc5a, 0x4aa8ff, 0xff7ac8][i], { side: THREE.DoubleSide }), r + 0.85, 4.4, 0);
  A.mice(f, (o, dt, t) => (o.rotation.y = Math.sin(t * 2.4 + i) * 0.35));
  return A;
}

/** Prijavi čuda svijetu Divljine. Vraća world.cuda: { klavir: { … }, … } s dijelovima koje igra miče. */
export function dodajCuda(W) {
  const cuda = {};
  const gibaju = [];
  const uzmi = (A) => {
    for (const [o, fn] of A.giba) gibaju.push([A.g, o, fn]);
    return A.g;
  };
  // sudari vrijede i prije nego što se mjesto nacrta
  const G = CUDO.gljive;
  const gy = W.gy(G.x, G.z);
  for (const k of KLOBUCI) {
    const dolje = gy + k.h - 0.6;
    W.stalniSudar(Object.assign(circleCollider(G.x + k.x, G.z + k.z, k.r, gy + k.h, { top: true, kind: 'klobuk' }), { base: gy - 1, ...(k.h > 1.6 ? { under: dolje } : {}) }));
    if (k.h > 1.6) W.stalniSudar(Object.assign(circleCollider(G.x + k.x, G.z + k.z, 0.5, dolje), { base: gy - 1 }));
  }
  METE.forEach((m, i) => {
    const y = W.gy(m.x, m.z);
    W.stalniSudar(Object.assign(circleCollider(m.x, m.z, m.r - 0.3, y + 0.5, { top: true, kind: 'jastuk' }), { base: y - 1 }));
    W.mjesto(m.x, m.z, () => uzmi(jastuk(m, W, i)), { doseg: 300, r: m.r, spoji: true });
  });
  for (const [id, m] of Object.entries(CUDO)) {
    const R = (cuda[id] = { g: null });
    W.mjesto(m.x, m.z, () => {
      const A = alat(m, W);
      CRTAJ[id](A, R);
      R.g = A.g;
      return uzmi(A);
    }, { doseg: 420, r: id === 'tobogan' ? 28 : m.r, spoji: true });
  }
  // zvjezdani kristali oko tanjura (vide se samo dok se leti)
  const T = CUDO.tanjur;
  cuda.kristali = new THREE.Group();
  cuda.kristali.name = 'zvjezdani kristali';
  cuda.kristali.userData.razmakIgnore = true;
  cuda.kristali.visible = false;
  const kg = new THREE.OctahedronGeometry(0.8, 0).scale(0.75, 1.3, 0.75);
  for (const k of KRISTALI) {
    const o = new THREE.Group();
    o.position.set(T.x + k.x, W.gy(T.x + k.x, T.z + k.z), T.z + k.z);
    const kr = dio(o, kg, new THREE.MeshLambertMaterial({ color: 0xff8ae0, emissive: 0xc03aa0 }), 0, 1.6, 0, false);
    const st = dio(o, new THREE.CylinderGeometry(0.35, 0.35, 34, 10, 1, true), sjajni(0xff8ae0, 0.3), 0, 17, 0, false);
    for (const q of [kr, st]) q.userData.razmakIgnore = true;
    cuda.kristali.add(o);
  }
  W.root.add(cuda.kristali);
  // Vatrište: ploča s čudima i vatromet
  {
    const p = VATRISTE_CUDA.ploca;
    W.mjesto(p.x, p.z, () => {
      const A = alat({ id: 'ploca_cuda', ...p }, W);
      for (const s of [-1, 1]) A.valjak(0.1, 0.13, 2.7, 0x6b4a2e, s * 1.3, 1.35, 0, 7);
      A.kutija(3.1, 1.7, 0.12, 0x6b4a2e, 0, 1.75, 0);
      A.ploca(['🎪 OSAM ČUDA', '🎹 🍄 🦕 🛝', '🎪 🛸 🧪 ⛄'], 0, 1.75, 0.08, 0, 2.9, 1.5, '#8a2f6a');
      A.g.rotation.y = -Math.PI / 2;
      return uzmi(A);
    }, { doseg: 160, r: 3, spoji: true });
    const y = W.gy(p.x, p.z);
    W.stalniSudar(Object.assign(circleCollider(p.x, p.z, 0.5, y + 2.6), { base: y - 1 }));
    for (const s of [-1, 1]) W.stalniSudar(Object.assign(circleCollider(p.x, p.z + s * 1.1, 0.4, y + 2.6), { base: y - 1 }));
    const v = VATRISTE_CUDA.vatromet;
    W.mjesto(v.x, v.z, () => {
      const A = alat({ id: 'vatromet', ...v }, W);
      A.kutija(2.2, 0.4, 1.3, 0x8a5a32, 0, 0.2, 0);
      for (let i = 0; i < 5; i++) {
        const x = -0.8 + i * 0.4;
        A.valjak(0.14, 0.14, 0.85, DUGA[i], x, 0.8, 0, 9);
        A.stozac(0.2, 0.36, 0xffffff, x, 1.4, 0, 9);
      }
      A.ploca(['🎆 VATROMET'], 0, 0.21, 0.67, 0, 1.9, 0.36, '#2a2a5a');
      return uzmi(A);
    }, { doseg: 160, r: 3, spoji: true });
    const vy = W.gy(v.x, v.z);
    W.stalniSudar(Object.assign(circleCollider(v.x, v.z, 1.1, vy + 1.3), { base: vy - 1 }));
  }
  W.updaters.push((dt, t) => {
    for (const [g, o, fn] of gibaju) if (g.visible) fn(o, dt, t);
  });
  return cuda;
}
