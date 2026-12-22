// Modeli napadača u Divljini: okrugle, smiješne životinje iz jednostavnih oblika.
// Svaki model gleda prema +z i ima userData.update(dt, t, { hoda, tip, stanje, k }).
// Geometrije i materijali se dijele, pa nov napadač ne troši memoriju.
import * as THREE from 'three';
import { mat } from './gradnja-modeli.js';

const KUGLA = new THREE.SphereGeometry(1, 14, 11);
const STOZAC = new THREE.ConeGeometry(1, 1, 10);
const VALJAK = new THREE.CylinderGeometry(1, 1, 1, 8);
const OKO = new THREE.SphereGeometry(1, 8, 6);
const bijelo = new THREE.MeshBasicMaterial({ color: 0xffffff });
const crno = new THREE.MeshBasicMaterial({ color: 0x17120e });

function dio(g, geo, m, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  o.rotation.set(rx, ry, rz);
  o.castShadow = m !== bijelo && m !== crno && !m.transparent;
  g.add(o);
  return o;
}
function oci(g, x, y, z, r) {
  for (const s of [-1, 1]) {
    dio(g, OKO, bijelo, s * x, y, z, r);
    dio(g, OKO, crno, s * x * 0.96, y, z + r * 0.6, r * 0.6);
  }
}
function noge(g, m, x, z, h, r) {
  return [[-x, z], [x, z], [-x, -z], [x, -z]].map(([a, b]) => {
    const n = new THREE.Group();
    n.position.set(a, h, b);
    dio(n, VALJAK, m, 0, -h / 2, 0, r, h, r);
    g.add(n);
    return n;
  });
}
function hod(l, t, hoda, brzo = 14) {
  l.forEach((n, i) => {
    n.rotation.x = hoda ? Math.sin(t * brzo + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.65 : 0;
  });
}
function krila(g, m, y, z, dug, sir) {
  return [-1, 1].map((s) => {
    const k = new THREE.Group();
    k.position.set(s * 0.12, y, z);
    dio(k, KUGLA, m, (s * dug) / 2, 0, 0, dug / 2, 0.035, sir);
    g.add(k);
    return k;
  });
}

function lisac() {
  const g = new THREE.Group();
  const r = mat(0xe0752c);
  const b = mat(0xfaf0e0);
  const c = mat(0x3a2a22);
  dio(g, KUGLA, r, 0, 0.5, 0, 0.23, 0.22, 0.42);
  dio(g, KUGLA, b, 0, 0.44, 0.16, 0.17, 0.17, 0.26);
  const gl = new THREE.Group();
  gl.position.set(0, 0.74, 0.42);
  g.add(gl);
  dio(gl, KUGLA, r, 0, 0, 0, 0.21, 0.18, 0.2);
  dio(gl, KUGLA, b, 0, -0.06, 0.1, 0.15, 0.1, 0.16);
  dio(gl, STOZAC, r, 0, -0.04, 0.24, 0.1, 0.24, 0.09, Math.PI / 2);
  dio(gl, OKO, c, 0, -0.03, 0.37, 0.04);
  for (const s of [-1, 1]) {
    dio(gl, STOZAC, r, s * 0.13, 0.22, -0.02, 0.08, 0.22, 0.05, 0, 0, -s * 0.18);
    dio(gl, STOZAC, c, s * 0.145, 0.28, -0.02, 0.045, 0.11, 0.04, 0, 0, -s * 0.18);
  }
  oci(gl, 0.09, 0.04, 0.16, 0.042);
  const rep = new THREE.Group();
  rep.position.set(0, 0.55, -0.38);
  g.add(rep);
  dio(rep, KUGLA, r, 0, 0.05, -0.26, 0.13, 0.13, 0.32, 0.25);
  dio(rep, KUGLA, b, 0, 0.13, -0.54, 0.09, 0.09, 0.14, 0.25);
  const n = noge(g, c, 0.13, 0.24, 0.36, 0.05);
  g.userData.update = (dt, t, o) => {
    hod(n, t, o.hoda);
    rep.rotation.y = Math.sin(t * (o.hoda ? 7 : 2)) * 0.35;
    // kad ga gledaš, ukipi se i samo žmirka; kad se šulja, spušten je
    g.scale.y = o.stanje === 'prilazi' && o.hoda ? 0.86 : 1;
    gl.rotation.z = o.stanje === 'prilazi' && !o.hoda ? Math.sin(t * 1.5) * 0.18 : 0;
  };
  return g;
}

function svraka() {
  const g = new THREE.Group();
  const c = mat(0x1d2230);
  const b = mat(0xf6f4ee);
  const p = mat(0x2d5a8a);
  dio(g, KUGLA, c, 0, 0.3, 0, 0.15, 0.15, 0.25);
  dio(g, KUGLA, b, 0, 0.26, 0.05, 0.135, 0.13, 0.18);
  dio(g, KUGLA, c, 0, 0.46, 0.2, 0.12);
  dio(g, STOZAC, mat(0x3a3a3a), 0, 0.45, 0.36, 0.04, 0.16, 0.04, Math.PI / 2);
  oci(g, 0.07, 0.49, 0.28, 0.03);
  dio(g, KUGLA, p, 0, 0.34, -0.42, 0.06, 0.025, 0.3, 0.12);
  const k = krila(g, c, 0.36, 0, 0.5, 0.15);
  k.forEach((x, i) => dio(x, KUGLA, b, (i ? 1 : -1) * 0.38, 0.01, 0, 0.13, 0.03, 0.1));
  g.userData.update = (dt, t, o) => {
    const v = o.stanje === 'cilja' ? 0.5 : Math.sin(t * 16) * 0.75;
    k[0].rotation.z = -v;
    k[1].rotation.z = v;
    g.rotation.x = o.stanje === 'cilja' ? 0.5 : 0;
  };
  g.scale.setScalar(1.35);
  return g;
}

function vepar() {
  const g = new THREE.Group();
  const s = mat(0x6b5444);
  const t1 = mat(0x3d3029);
  const nj = mat(0xc98d7d);
  const kl = mat(0xf7f0dc);
  dio(g, KUGLA, s, 0, 0.62, -0.05, 0.4, 0.38, 0.58);
  dio(g, KUGLA, t1, 0, 0.82, 0, 0.12, 0.25, 0.5);
  const gl = new THREE.Group();
  gl.position.set(0, 0.62, 0.52);
  g.add(gl);
  dio(gl, KUGLA, s, 0, 0, 0, 0.29, 0.27, 0.28);
  dio(gl, VALJAK, nj, 0, -0.07, 0.3, 0.13, 0.16, 0.11, Math.PI / 2);
  for (const x of [-1, 1]) {
    dio(gl, OKO, crno, x * 0.05, -0.06, 0.385, 0.025);
    dio(gl, STOZAC, kl, x * 0.17, -0.06, 0.27, 0.035, 0.17, 0.035, 0.35, 0, -x * 0.35);
    dio(gl, STOZAC, t1, x * 0.2, 0.26, -0.02, 0.09, 0.18, 0.05, 0, 0, -x * 0.45);
  }
  oci(gl, 0.13, 0.08, 0.22, 0.045);
  const n = noge(g, t1, 0.22, 0.3, 0.36, 0.08);
  // zvjezdice kad udari u stablo
  const zv = new THREE.Group();
  zv.position.set(0, 1.35, 0.4);
  const zuta = new THREE.MeshBasicMaterial({ color: 0xffd84a });
  for (let i = 0; i < 4; i++) dio(zv, OKO, zuta, Math.cos(i * 1.57) * 0.38, 0, Math.sin(i * 1.57) * 0.38, 0.07);
  zv.visible = false;
  g.add(zv);
  g.userData.update = (dt, t, o) => {
    hod(n, t, o.hoda, o.stanje === 'juris' ? 24 : 12);
    if (o.stanje === 'cilja') n[1].rotation.x = Math.max(0, Math.sin(t * 11)) * -0.9;
    gl.rotation.x = o.stanje === 'cilja' || o.stanje === 'juris' ? 0.35 : 0;
    zv.visible = o.stanje === 'vrti';
    zv.rotation.y = t * 5;
    gl.rotation.z = o.stanje === 'vrti' ? Math.sin(t * 5) * 0.3 : 0;
  };
  return g;
}

function gusak() {
  const g = new THREE.Group();
  const b = mat(0xf7f5ef);
  const n = mat(0xf09a2e);
  dio(g, KUGLA, b, 0, 0.5, 0, 0.27, 0.25, 0.4);
  dio(g, STOZAC, b, 0, 0.6, -0.42, 0.13, 0.26, 0.09, -1.9);
  const v = new THREE.Group();
  v.position.set(0, 0.6, 0.28);
  g.add(v);
  dio(v, VALJAK, b, 0, 0.24, 0.05, 0.075, 0.54, 0.075, 0.18);
  dio(v, KUGLA, b, 0, 0.54, 0.12, 0.12, 0.11, 0.14);
  dio(v, STOZAC, n, 0, 0.52, 0.32, 0.055, 0.2, 0.045, Math.PI / 2);
  oci(v, 0.08, 0.58, 0.18, 0.03);
  // ljute obrve
  for (const s of [-1, 1]) dio(v, KUGLA, crno, s * 0.07, 0.645, 0.205, 0.05, 0.012, 0.015, 0, 0, s * 0.45);
  const k = krila(g, b, 0.58, -0.02, 0.5, 0.2);
  const l = [-1, 1].map((s) => {
    const x = new THREE.Group();
    x.position.set(s * 0.11, 0.3, 0);
    dio(x, VALJAK, n, 0, -0.14, 0, 0.025, 0.28, 0.025);
    dio(x, KUGLA, n, 0, -0.28, 0.05, 0.08, 0.02, 0.1);
    g.add(x);
    return x;
  });
  g.userData.update = (dt, t, o) => {
    l[0].rotation.x = o.hoda ? Math.sin(t * 16) * 0.7 : 0;
    l[1].rotation.x = o.hoda ? -Math.sin(t * 16) * 0.7 : 0;
    g.rotation.z = o.hoda ? Math.sin(t * 16) * 0.07 : 0;
    const s = o.hoda ? 0.5 + Math.sin(t * 18) * 0.5 : -0.9;
    k[0].rotation.z = -s;
    k[1].rotation.z = s;
    // vrat ispružen naprijed kad juri
    v.rotation.x = o.stanje === 'prilazi' ? 0.75 : 0;
  };
  return g;
}

function blatko() {
  const g = new THREE.Group();
  const m = mat(0x6f7a3c);
  const m2 = mat(0x8f9c50);
  const t = new THREE.Group();
  g.add(t);
  dio(t, KUGLA, m, 0, 0.38, 0, 0.5, 0.46, 0.48);
  dio(t, KUGLA, m2, 0.18, 0.62, 0.05, 0.2, 0.18, 0.2);
  dio(t, KUGLA, m2, -0.26, 0.3, 0.2, 0.2, 0.18, 0.2);
  dio(t, KUGLA, m, 0, 0.08, 0, 0.68, 0.1, 0.66);
  oci(t, 0.16, 0.55, 0.4, 0.105);
  dio(t, KUGLA, crno, 0, 0.32, 0.47, 0.13, 0.05, 0.03);
  // ručice od blata i lopoč na glavi
  for (const s of [-1, 1]) dio(t, KUGLA, m2, s * 0.52, 0.42, 0.16, 0.13, 0.2, 0.13, 0, 0, s * 0.5);
  dio(t, KUGLA, mat(0x3f8a4a), 0, 0.84, -0.02, 0.3, 0.035, 0.28);
  dio(t, KUGLA, mat(0xf2a6c4), 0.1, 0.9, 0, 0.1, 0.07, 0.1);
  for (const [x, a] of [[-0.05, 0.35], [0.03, -0.2]]) dio(t, STOZAC, mat(0x6fa83f), x - 0.08, 0.96, -0.08, 0.03, 0.26, 0.03, 0, 0, a);
  g.userData.update = (dt, tt, o) => {
    const s = Math.sin(tt * (o.hoda ? 9 : 3)) * (o.hoda ? 0.12 : 0.05);
    const v = 1 - (o.k || 0) * 0.55; // svaki pljusak ga smanji
    t.scale.set(v * (1 - s * 0.6), v * (1 + s), v * (1 - s * 0.6));
  };
  return g;
}

function vihor() {
  const g = new THREE.Group();
  const m = mat(0xdfeaf2, { transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  const kolut = [];
  for (let i = 0; i < 6; i++) {
    const r = 0.25 + i * 0.17;
    const o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.09 + i * 0.012, 6, 18), m);
    o.rotation.x = Math.PI / 2;
    o.position.y = 0.2 + i * 0.36;
    g.add(o);
    kolut.push(o);
  }
  const lice = new THREE.Group();
  lice.position.set(0, 1.3, 0.72);
  oci(lice, 0.2, 0, 0, 0.11);
  g.add(lice);
  const listovi = [];
  const boje = [0xd9a441, 0x7a9a4a, 0xc4602f];
  for (let i = 0; i < 7; i++) listovi.push(dio(g, KUGLA, mat(boje[i % 3]), 0, 0.4 + i * 0.27, 0, 0.09, 0.02, 0.06));
  g.userData.update = (dt, t) => {
    kolut.forEach((o, i) => {
      o.position.x = Math.sin(t * 5 + i * 0.7) * 0.06 * i;
      o.position.z = Math.cos(t * 5 + i * 0.7) * 0.06 * i;
    });
    listovi.forEach((l, i) => {
      const a = t * 7 + i * 1.9;
      const r = 0.35 + i * 0.13;
      l.position.x = Math.cos(a) * r;
      l.position.z = Math.sin(a) * r;
      l.rotation.y = a * 2;
    });
  };
  return g;
}

function grudvas() {
  const g = new THREE.Group();
  const s = mat(0xf7fbff);
  dio(g, KUGLA, s, 0, 0.34, 0, 0.36);
  dio(g, KUGLA, s, 0, 0.82, 0, 0.27);
  dio(g, KUGLA, s, 0, 1.18, 0, 0.2);
  dio(g, STOZAC, mat(0xf08a2e), 0, 1.17, 0.29, 0.045, 0.22, 0.045, Math.PI / 2);
  oci(g, 0.075, 1.24, 0.165, 0.034);
  dio(g, VALJAK, mat(0xc4392f), 0, 1.01, 0, 0.22, 0.08, 0.22);
  dio(g, KUGLA, mat(0xc4392f), 0.13, 0.88, 0.2, 0.06, 0.15, 0.04);
  dio(g, STOZAC, mat(0x2f6f9a), 0, 1.45, 0, 0.18, 0.28, 0.18);
  dio(g, KUGLA, s, 0, 1.61, 0, 0.06);
  const ruke = [-1, 1].map((x) => {
    const r = new THREE.Group();
    r.position.set(x * 0.24, 0.9, 0);
    dio(r, VALJAK, mat(0x6b4a2e), x * 0.2, 0.08, 0, 0.022, 0.42, 0.022, 0, 0, -x * 1.1);
    g.add(r);
    return r;
  });
  g.userData.update = (dt, t, o) => {
    g.rotation.z = o.hoda ? Math.sin(t * 10) * 0.12 : 0;
    ruke[1].rotation.x = o.baca ? -1.6 : Math.sin(t * 3) * 0.2;
  };
  return g;
}

function pjescanko() {
  const g = new THREE.Group();
  const p = mat(0xd9b872);
  const k = mat(0xb98a4a);
  // brežuljak koji putuje, a kad stane, izviri njuška
  dio(g, KUGLA, p, 0, 0, 0, 0.62, 0.26, 0.7);
  dio(g, KUGLA, p, 0, -0.04, -0.7, 0.42, 0.18, 0.5);
  dio(g, KUGLA, p, 0, -0.06, -1.25, 0.28, 0.13, 0.36);
  const gl = new THREE.Group();
  gl.position.set(0, 0.1, 0.25);
  g.add(gl);
  dio(gl, KUGLA, k, 0, 0.16, 0, 0.24, 0.23, 0.26);
  dio(gl, STOZAC, mat(0xe8b0a0), 0, 0.15, 0.3, 0.07, 0.18, 0.07, Math.PI / 2);
  oci(gl, 0.1, 0.27, 0.17, 0.045);
  for (const s of [-1, 1]) dio(gl, KUGLA, k, s * 0.21, 0.38, -0.02, 0.11, 0.14, 0.04);
  for (let i = 0; i < 5; i++) dio(gl, STOZAC, mat(0x7a5a34), (i - 2) * 0.08, 0.38, -0.12, 0.03, 0.16, 0.03, -0.5);
  g.userData.update = (dt, t, o) => {
    const c = o.hoda && o.stanje !== 'jede' ? -0.22 : 0.08;
    gl.position.y += (c - gl.position.y) * Math.min(1, dt * 6);
    gl.rotation.y = o.hoda ? 0 : Math.sin(t * 2.4) * 0.6;
  };
  return g;
}

function cikavac() {
  const g = new THREE.Group();
  const m = mat(0x5a4a78);
  const o1 = mat(0x7a68a0);
  dio(g, KUGLA, m, 0, 0.3, 0, 0.2, 0.2, 0.18);
  dio(g, KUGLA, o1, 0, 0.27, 0.07, 0.14, 0.14, 0.13);
  for (const s of [-1, 1]) {
    dio(g, STOZAC, m, s * 0.12, 0.54, 0, 0.09, 0.24, 0.04, 0, 0, -s * 0.25);
    dio(g, STOZAC, mat(0xe0a0b8), s * 0.12, 0.52, 0.02, 0.05, 0.16, 0.035, 0, 0, -s * 0.25);
    dio(g, STOZAC, bijelo, s * 0.035, 0.2, 0.19, 0.014, 0.05, 0.014, Math.PI);
  }
  oci(g, 0.08, 0.36, 0.15, 0.052);
  const k = krila(g, o1, 0.34, 0, 0.62, 0.17);
  g.userData.update = (dt, t) => {
    const v = Math.sin(t * 20) * 0.8;
    k[0].rotation.z = -v;
    k[1].rotation.z = v;
  };
  g.scale.setScalar(1.3);
  return g;
}

function jazavac() {
  const g = new THREE.Group();
  const s = mat(0x7d7a76);
  const c = mat(0x26231f);
  const b = mat(0xf4f0e6);
  dio(g, KUGLA, s, 0, 0.36, 0, 0.3, 0.24, 0.46);
  const gl = new THREE.Group();
  gl.position.set(0, 0.42, 0.46);
  g.add(gl);
  dio(gl, KUGLA, b, 0, 0, 0, 0.18, 0.16, 0.24);
  for (const x of [-1, 1]) {
    dio(gl, KUGLA, c, x * 0.1, 0.04, 0.02, 0.065, 0.13, 0.23);
    dio(gl, KUGLA, c, x * 0.13, 0.15, -0.08, 0.05);
  }
  dio(gl, OKO, crno, 0, -0.02, 0.25, 0.045);
  oci(gl, 0.1, 0.07, 0.17, 0.03);
  dio(g, KUGLA, s, 0, 0.4, -0.48, 0.08, 0.08, 0.16);
  const n = noge(g, c, 0.18, 0.26, 0.22, 0.065);
  g.userData.update = (dt, t, o) => {
    hod(n, t, o.hoda, 15);
    gl.rotation.x = o.stanje === 'jede' ? 0.5 + Math.sin(t * 12) * 0.2 : 0;
  };
  return g;
}

function kuna() {
  const g = new THREE.Group();
  const s = mat(0x7a4f30);
  const b = mat(0xf7dfa8);
  dio(g, KUGLA, s, 0, 0.3, 0, 0.13, 0.13, 0.42);
  dio(g, KUGLA, b, 0, 0.32, 0.3, 0.1, 0.11, 0.14);
  const gl = new THREE.Group();
  gl.position.set(0, 0.46, 0.44);
  g.add(gl);
  dio(gl, KUGLA, s, 0, 0, 0, 0.13, 0.12, 0.15);
  dio(gl, OKO, crno, 0, -0.01, 0.16, 0.028);
  for (const x of [-1, 1]) dio(gl, KUGLA, b, x * 0.09, 0.1, -0.02, 0.05, 0.055, 0.025);
  oci(gl, 0.06, 0.04, 0.11, 0.028);
  const rep = new THREE.Group();
  rep.position.set(0, 0.34, -0.38);
  dio(rep, KUGLA, s, 0, 0.05, -0.24, 0.09, 0.09, 0.28, 0.2);
  g.add(rep);
  const n = noge(g, s, 0.08, 0.26, 0.2, 0.04);
  g.userData.update = (dt, t, o) => {
    hod(n, t, o.hoda, 20);
    rep.rotation.y = Math.sin(t * 9) * 0.4;
    g.rotation.x = o.penje ? -0.6 : 0;
  };
  return g;
}

function jato() {
  const g = new THREE.Group();
  const ptice = [[-0.7, 0.2, -0.4], [0.65, 0, -0.2], [0, 0.35, 0.5]].map(([x, y, z], i) => {
    const s = svraka();
    s.scale.setScalar(0.95);
    s.position.set(x, y, z);
    s.userData.f = i * 1.3;
    g.add(s);
    return s;
  });
  g.userData.update = (dt, t, o) => {
    for (const p of ptice) {
      p.userData.update(dt, t + p.userData.f, o);
      p.position.y += Math.sin(t * 4 + p.userData.f) * 0.004;
    }
  };
  return g;
}

const MODELI = { lisac, svraka, vepar, gusak, blatko, vihor, grudvas, pjescanko, cikavac, jazavac, kuna, jato };
export const MODELI_IDS = Object.keys(MODELI);

/** Model napadača s vrećicom plijena koja se vidi kad nešto nosi. */
export function modelNapadaca(tip) {
  const g = (MODELI[tip] || lisac)();
  const korijen = new THREE.Group();
  korijen.add(g);
  const plijen = new THREE.Group();
  dio(plijen, KUGLA, mat(0xc9a066), 0, 0, 0, 0.2, 0.19, 0.2);
  dio(plijen, STOZAC, mat(0xa87c45), 0, 0.2, 0, 0.1, 0.14, 0.1, Math.PI);
  const V = { lisac: [0, 0.95, 0.05], gusak: [0, 0.95, -0.1], blatko: [0, 1.1, 0], pjescanko: [0, 0.55, -0.4], jazavac: [0, 0.75, -0.05], kuna: [0, 0.58, -0.05] }[tip] || [0, 0.05, 0.05];
  plijen.position.set(...V);
  plijen.visible = false;
  korijen.add(plijen);
  korijen.userData = { plijen, razmakIgnore: true, update: g.userData.update };
  korijen.traverse((o) => { o.userData.razmakIgnore = true; });
  return korijen;
}

/** Skrovište: humak s tamnim otvorom i hrpa ukradenih stvari koja se vidi kad ima tvojih. */
export function modelSkrovista(kraj) {
  const g = new THREE.Group();
  const boje = { snijeg: 0xeaf2f8, dine: 0xdcc07c, kanjon: 0xa85a38, kristal: 0x8f86b8, gljive: 0x6b4d66, brijeg: 0x8d8572, mocvara: 0x5b4a34 };
  const m = mat(boje[kraj] || 0x7a5a38);
  dio(g, KUGLA, m, 0, 0.05, -0.5, 1.5, 0.95, 1.25);
  dio(g, KUGLA, m, -1.05, 0, 0.1, 0.65, 0.42, 0.6);
  dio(g, KUGLA, m, 1.1, 0, 0, 0.6, 0.36, 0.55);
  const rupa = dio(g, KUGLA, crno, 0, 0.3, 0.52, 0.5, 0.42, 0.28);
  rupa.castShadow = false;
  for (const [x, r] of [[-0.6, 0.5], [0.62, -0.5]]) dio(g, VALJAK, mat(0x6b4a2e), x, 0.4, 0.62, 0.07, 0.95, 0.07, 0, 0, r);
  const blago = new THREE.Group();
  blago.position.set(0, 0, 1.25);
  dio(blago, KUGLA, mat(0xc9a066), -0.25, 0.2, 0, 0.28, 0.24, 0.26);
  dio(blago, KUGLA, mat(0xb88a50), 0.28, 0.17, 0.08, 0.23, 0.2, 0.22);
  const kost = mat(0xfff6e0);
  dio(blago, VALJAK, kost, 0.02, 0.42, 0.1, 0.045, 0.42, 0.045, 0, 0, 1.2);
  for (const [x, y] of [[-0.18, 0.34], [0.22, 0.5]]) dio(blago, KUGLA, kost, x, y, 0.1, 0.08);
  const sjaj = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 28), new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
  sjaj.rotation.x = -Math.PI / 2;
  sjaj.position.y = 0.06;
  blago.add(sjaj);
  blago.visible = false;
  g.add(blago);
  g.userData = { blago, sjaj, razmakIgnore: true };
  return g;
}

export function modelVrecice() {
  const g = new THREE.Group();
  dio(g, KUGLA, mat(0xc9a066), 0, 0.22, 0, 0.22, 0.2, 0.22);
  dio(g, STOZAC, mat(0xa87c45), 0, 0.44, 0, 0.11, 0.16, 0.11, Math.PI);
  const p = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.52, 22), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  p.rotation.x = -Math.PI / 2;
  p.position.y = 0.05;
  g.add(p);
  return g;
}
