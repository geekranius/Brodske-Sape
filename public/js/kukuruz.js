/**
 * Izgled Kukuruznog labirinta: prave stabljike uz zidove, polje iza zidova i ukrasi dvorišta.
 * Ovdje nema nijednog sudara: staze, zidovi i zagonetke su u maze.js.
 */
import * as THREE from 'three';
import { spojiObojeno, posadi, strasilo, bacva, busenGeo, raslinjeMat, biljkaMat } from './prizori.js';
import { dodajKameru } from './izgled.js';

const zapamceno = new Map();
const jednom = (k, f) => {
  if (!zapamceno.has(k)) zapamceno.set(k, f());
  return zapamceno.get(k);
};
export const slucaj = (i) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// ------------------------------------------------------------------ biljka
/** Skuplja trokute s bojom svakog vrha; normale gledaju uglavnom gore, pa je lišće ravnomjerno osvijetljeno. */
function trokuti() {
  const poz = [];
  const nor = [];
  const boje = [];
  const c = new THREE.Color();
  return {
    dodaj(vrhovi, nijanse, n = [0, 1, 0]) {
      vrhovi.forEach((v, i) => {
        poz.push(...v);
        nor.push(...n);
        c.set(nijanse[i]);
        boje.push(c.r, c.g, c.b);
      });
    },
    gotovo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(boje, 3));
      return g;
    },
  };
}

/** Jedna stabljika: list se diže, savije i visi; gore metlica, na sredini klip sa svilom. */
function stabljika(T, x, z, h, sjeme, klip) {
  const DNO = 0x4c6a24;
  const VRH = 0x9dbb48;
  const R = 0.03;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.283;
    const b = ((i + 1) / 3) * 6.283;
    const P = (k, r, y) => [x + Math.cos(k) * r, y, z + Math.sin(k) * r];
    const n = [Math.cos(a + 1.05) * 0.8, 0.6, Math.sin(a + 1.05) * 0.8];
    T.dodaj([P(a, R, 0), P(a, R * 0.5, h), P(b, R, 0)], [DNO, VRH, DNO], n);
    T.dodaj([P(b, R, 0), P(a, R * 0.5, h), P(b, R * 0.5, h)], [DNO, VRH, VRH], n);
  }
  const listova = 7;
  for (let i = 0; i < listova; i++) {
    const a = sjeme + i * 2.55;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const y = 0.35 + (i / listova) * (h - 0.55);
    const L = 0.62 + slucaj(sjeme * 7 + i) * 0.26;
    const W = 0.062;
    // točke po duljini lista: [udaljenost od stabljike, visina, poluširina]
    const t = [[0.02, 0, 0.03], [L * 0.36, 0.3, W], [L * 0.74, 0.27, W * 0.8], [L, -0.04, 0]];
    const V = ([d, dy, w], strana) => [x + c * d - s * w * strana, y + dy, z + s * d + c * w * strana];
    const k = y / h;
    const tamna = new THREE.Color(0x4f7426).lerp(new THREE.Color(0x7fa53a), k);
    const svijetla = new THREE.Color(0x7c9f3c).lerp(new THREE.Color(0xc0d466), k);
    const suho = new THREE.Color(i < 2 ? 0xb59a52 : 0xa9bf52);
    const n = [c * 0.35, 0.94, s * 0.35];
    T.dodaj([V(t[0], -1), V(t[1], -1), V(t[0], 1)], [tamna, svijetla, tamna], n);
    T.dodaj([V(t[0], 1), V(t[1], -1), V(t[1], 1)], [tamna, svijetla, tamna], n);
    T.dodaj([V(t[1], -1), V(t[2], -1), V(t[1], 1)], [svijetla, svijetla, tamna], n);
    T.dodaj([V(t[1], 1), V(t[2], -1), V(t[2], 1)], [tamna, svijetla, tamna], n);
    T.dodaj([V(t[2], -1), V(t[3], 0), V(t[2], 1)], [svijetla, suho, tamna], n);
  }
  // metlica
  for (let i = 0; i < 6; i++) {
    const a = sjeme + i * 1.05;
    const d = i ? 0.13 : 0.01;
    const vrh = [x + Math.cos(a) * d, h + (i ? 0.3 : 0.44), z + Math.sin(a) * d];
    T.dodaj([[x - Math.sin(a) * 0.022, h - 0.05, z + Math.cos(a) * 0.022], vrh, [x + Math.sin(a) * 0.022, h - 0.05, z - Math.cos(a) * 0.022]], [0xb8a04a, 0xf0d98a, 0xb8a04a]);
  }
  if (!klip) return;
  // klip koji viri iz komušine
  const a = sjeme + 0.6;
  const [cx, cz] = [x + Math.cos(a) * 0.1, z + Math.sin(a) * 0.1];
  const y0 = h * 0.42;
  const nagib = 0.12;
  const T2 = (k, r, y) => [cx + Math.cos(a) * nagib * ((y - y0) / 0.4) + Math.cos(k) * r, y, cz + Math.sin(a) * nagib * ((y - y0) / 0.4) + Math.sin(k) * r];
  for (let i = 0; i < 5; i++) {
    const p = (i / 5) * 6.283;
    const q = ((i + 1) / 5) * 6.283;
    const n = [Math.cos(p + 0.6) * 0.7, 0.7, Math.sin(p + 0.6) * 0.7];
    T.dodaj([T2(p, 0.025, y0), T2(p, 0.065, y0 + 0.17), T2(q, 0.025, y0)], [0x7d9a3c, 0xb9cf6a, 0x7d9a3c], n);
    T.dodaj([T2(q, 0.025, y0), T2(p, 0.065, y0 + 0.17), T2(q, 0.065, y0 + 0.17)], [0x7d9a3c, 0xb9cf6a, 0xb9cf6a], n);
    T.dodaj([T2(p, 0.058, y0 + 0.15), T2(0, 0.004, y0 + 0.42), T2(q, 0.058, y0 + 0.15)], [0xf2b52c, 0xffe07a, 0xf7c23e], n);
  }
}

/** Busen od dvije stabljike, visina oko 3 m. Jedan oblik za sve: manje poziva crtanja. */
export const kukuruzGeo = () => jednom('kukuruz', () => {
  const T = trokuti();
  stabljika(T, -0.13, 0.12, 2.72, 0.4, true);
  stabljika(T, 0.15, -0.13, 2.5, 2.9, false);
  const g = T.gotovo();
  g.userData.sitno = true; // dalje.js gasi daleke komade
  return g;
});

/** Vršak biljke za polje iza zidova: samo ono što viri iznad ostalih. */
const vrsakGeo = () => jednom('vrsak', () => {
  const T = trokuti();
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    T.dodaj([[c * 0.03 - s * 0.08, -0.25, s * 0.03 + c * 0.08], [c * 0.3, 0.3, s * 0.3], [c * 0.03 + s * 0.08, -0.25, s * 0.03 - c * 0.08]], [0x5f8230, 0xb2ca5c, 0x6f9236]);
    T.dodaj([[-s * 0.02, 0, c * 0.02], [c * 0.1, 0.72, s * 0.1], [s * 0.02, 0, -c * 0.02]], [0xb8a04a, 0xf0d98a, 0xb8a04a]);
  }
  return T.gotovo();
});

const VJETAR = { value: 0 };
/** Lišće se njiše na vjetru: dno stoji, vrh se miče najviše. */
const kukuruzMat = () => jednom('mat', () => {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.userData.unique = true;
  m.onBeforeCompile = (sh) => {
    dodajKameru(sh, m);
    sh.uniforms.uKukuruz = VJETAR;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uKukuruz;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
{
  vec2 kM = vec2( instanceMatrix[3].x, instanceMatrix[3].z );
  float kV = smoothstep( 0.2, 3.0, position.y ) * 0.11 + length( position.xz ) * 0.05;
  transformed.x += sin( uKukuruz * 1.3 + kM.x * 0.4 + kM.y * 0.3 ) * kV;
  transformed.z += cos( uKukuruz * 1.05 + kM.x * 0.3 - kM.y * 0.4 + position.y ) * kV * 0.7;
}
#endif`);
    // obje strane lista svijetle jednako
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;');
  };
  m.customProgramCacheKey = () => 'bsKukuruz';
  return m;
});
export const vjetar = (t) => { VJETAR.value = t % 3600; };

const ukras = (o) => {
  o.traverse((q) => { q.userData.razmakIgnore = true; });
  return o;
};

/** Mjesta [{x,z,s,ry}] u komadima od 14 m, da se ono iza kamere i daleko ne crta. */
function uKomade(geo, mat, mjesta, KOMAD = 14) {
  const g = new THREE.Group();
  const komadi = new Map();
  for (const m of mjesta) {
    const k = `${Math.floor(m.x / KOMAD)}|${Math.floor(m.z / KOMAD)}`;
    if (!komadi.has(k)) komadi.set(k, []);
    komadi.get(k).push(m);
  }
  const o = new THREE.Object3D();
  for (const dio of komadi.values()) {
    const im = new THREE.InstancedMesh(geo, mat, dio.length);
    dio.forEach((m, i) => {
      o.position.set(m.x, m.y || 0, m.z);
      o.rotation.set(0, m.ry, 0);
      o.scale.set(1, m.s, 1);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
    im.receiveShadow = true;
    g.add(im);
  }
  return ukras(g);
}

/** Stabljike duž zidova. crte: [x1, z1, x2, z2] */
export function redoviKukuruza(crte) {
  const biljke = [];
  const trava = [];
  let k = 0;
  for (const [x1, z1, x2, z2] of crte) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const [ux, uz] = [(x2 - x1) / len, (z2 - z1) / len];
    const n = Math.max(1, Math.round(len / 0.44));
    for (let i = 0; i <= n; i++) {
      k++;
      const t = (i / n) * len;
      const bok = (i % 2 ? 1 : -1) * (0.17 + slucaj(k) * 0.08);
      biljke.push({ x: x1 + ux * t - uz * bok, z: z1 + uz * t + ux * bok, s: 0.9 + slucaj(k + 0.3) * 0.2, ry: slucaj(k + 0.6) * 6.283 });
      if (i % 3 === 1) {
        const st = slucaj(k + 0.8) > 0.5 ? 0.52 : -0.52;
        trava.push({ x: x1 + ux * t - uz * st, z: z1 + uz * t + ux * st, s: 0.7 + slucaj(k + 0.9) * 0.6, ry: slucaj(k) * 6.283 });
      }
    }
  }
  const g = new THREE.Group();
  g.name = 'kukuruz';
  g.add(uKomade(kukuruzGeo(), kukuruzMat(), biljke), uKomade(busenGeo(), raslinjeMat(), trava, 24));
  return ukras(g);
}

// ------------------------------------------------------------------ polje iza zidova
/** Krošnje kukuruza u redovima, viđene odozgo (s vidikovca). */
function poljeTekstura() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#3f5a22';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) {
    const red = Math.floor(slucaj(i) * 8) * 32 + 16;
    const px = red + (slucaj(i + 0.2) - 0.5) * 24;
    const py = slucaj(i + 0.4) * 256;
    const a = slucaj(i + 0.6) * 6.283;
    x.strokeStyle = ['#6f9236', '#86a842', '#a3bf55', '#c4cf74', '#59792b'][i % 5];
    x.lineWidth = 2 + slucaj(i + 0.8) * 2;
    x.beginPath();
    x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(a) * 8, py + Math.sin(a) * 8, px + Math.cos(a + 0.5) * 15, py + Math.sin(a + 0.5) * 15);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Vrhovi gustog kukuruza na poljima [x1, x2, z1, z2]: ravnina s crtežom i vršci iznad nje. */
export function poljeKukuruza(polja) {
  const g = new THREE.Group();
  const mat = jednom('poljeMat', () => new THREE.MeshLambertMaterial({ map: poljeTekstura() }));
  const mjesta = [];
  let k = 5000;
  for (const [ax, bx, az, bz] of polja) {
    const geo = new THREE.PlaneGeometry(bx - ax, bz - az);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (bx - ax)) / 6, (uv.getY(i) * (bz - az)) / 6);
    const p = new THREE.Mesh(geo, mat);
    p.rotation.x = -Math.PI / 2;
    p.position.set((ax + bx) / 2, 2.35, (az + bz) / 2);
    p.receiveShadow = true;
    g.add(p);
    const n = Math.round((bx - ax) * (bz - az) * 0.16);
    for (let i = 0; i < n; i++) {
      k++;
      const red = Math.round((ax + slucaj(k) * (bx - ax)) / 0.75) * 0.75;
      mjesta.push({ x: Math.min(bx - 0.5, Math.max(ax + 0.5, red)), y: 2.4, z: az + 0.5 + slucaj(k + 0.5) * (bz - az - 1), s: 0.8 + slucaj(k + 0.7) * 0.7, ry: slucaj(k + 0.9) * 6.283 });
    }
  }
  g.add(uKomade(vrsakGeo(), kukuruzMat(), mjesta, 40));
  return ukras(g);
}

/** Cijelo kukuruzište u drugom svijetu: puna jezgra, stabljike uz rub i vršci u sredini. */
export function kukuruziste({ x1, x2, z1, z2 }, bok) {
  const [w, d, h] = [x2 - x1 - 0.8, z2 - z1 - 0.8, 2.35];
  const geo = new THREE.BoxGeometry(w, h, d);
  const { uv, normal } = geo.attributes;
  for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * (Math.abs(normal.getX(i)) > 0.5 ? d : w)) / 3);
  const jezgra = new THREE.Mesh(geo, bok);
  jezgra.position.set((x1 + x2) / 2, h / 2 - 0.02, (z1 + z2) / 2);
  jezgra.castShadow = jezgra.receiveShadow = true;
  const [a, b, c, e] = [x1 + 0.35, x2 - 0.35, z1 + 0.35, z2 - 0.35];
  const g = new THREE.Group();
  g.add(jezgra, poljeKukuruza([[x1 + 0.4, x2 - 0.4, z1 + 0.4, z2 - 0.4]]), redoviKukuruza([[a, c, b, c], [a, e, b, e], [a, c, a, e], [b, c, b, e]]));
  return ukras(g);
}

// ------------------------------------------------------------------ dvorište
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });

/** Suncokreti u redu od (x1,z1) do (x2,z2); cvijet gleda pod kutom ry. */
export function suncokreti(redovi) {
  const g = new THREE.Group();
  let k = 900;
  for (const [x1, z1, x2, z2, n, ry] of redovi) {
    const m = [];
    for (let i = 0; i < n; i++) {
      k++;
      const t = n > 1 ? i / (n - 1) : 0;
      m.push([x1 + (x2 - x1) * t + (slucaj(k) - 0.5) * 0.16, 0, z1 + (z2 - z1) * t + (slucaj(k + 0.5) - 0.5) * 0.16, 0.95 + slucaj(k + 0.2) * 0.25]);
    }
    g.add(posadi('suncokret', m, ry));
  }
  return ukras(g);
}

/** Zastavice na užetu između dvije točke. */
export function zastavice(tocke) {
  const T = trokuti();
  const BOJE = [0xd94f3d, 0xf2c14e, 0x3f7fd0, 0x5fb35a, 0xf4efe2];
  for (const [a, b, ovjes = 0.7] of tocke) {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const n = Math.max(4, Math.round(A.distanceTo(B) / 0.42));
    const P = (t) => A.clone().lerp(B, t).add(new THREE.Vector3(0, -Math.sin(t * Math.PI) * ovjes, 0));
    for (let i = 0; i < n; i++) {
      const p = P(i / n);
      const q = P((i + 1) / n);
      const s = p.clone().lerp(q, 0.5).add(new THREE.Vector3(0, -0.36, 0));
      const u = p.clone().add(new THREE.Vector3(0, 0.025, 0));
      const v = q.clone().add(new THREE.Vector3(0, 0.025, 0));
      const boja = BOJE[i % BOJE.length];
      const l = p.clone().lerp(q, 0.1);
      const d = p.clone().lerp(q, 0.9);
      T.dodaj([l.toArray(), d.toArray(), s.toArray()], [boja, boja, boja]);
      T.dodaj([u.toArray(), v.toArray(), q.toArray()], [0x5a4330, 0x5a4330, 0x5a4330]);
      T.dodaj([u.toArray(), q.toArray(), p.toArray()], [0x5a4330, 0x5a4330, 0x5a4330]);
    }
  }
  const m = new THREE.Mesh(T.gotovo(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  return ukras(m);
}

/** Drveni slavoluk iznad prolaza: stupovi stoje u zidu, greda je iznad glave. */
export function slavoluk(x, z, pola) {
  const k = new THREE.BoxGeometry(1, 1, 1);
  const d = [];
  for (const s of [-1, 1]) {
    d.push([k, 0x7a5636, s * pola, 1.75, 0, 0, 0, 0, [0.3, 3.5, 0.3]], [k, 0x5d4028, s * pola, 0.12, 0, 0, 0, 0, [0.46, 0.24, 0.46]]);
    d.push([k, 0x8a6440, s * (pola - 0.42), 3.12, 0, 0, 0, s * 0.8, [0.14, 1.05, 0.14]]);
  }
  d.push([k, 0x8a6440, 0, 3.6, 0, 0, 0, 0, [pola * 2 + 1, 0.26, 0.34]], [k, 0x6b4a2c, 0, 3.8, 0, 0, 0, 0, [pola * 2 + 1.3, 0.12, 0.5]]);
  // klipovi na gredi
  const zrno = new THREE.SphereGeometry(0.13, 8, 6);
  const list = new THREE.ConeGeometry(0.09, 0.5, 4);
  for (const s of [-1, 0, 1]) {
    d.push([zrno, 0xf5bd35, s * pola * 0.62, 3.46, 0.22, 0, 0, 0, [0.85, 2, 0.85]]);
    for (const q of [-1, 1]) d.push([list, 0x8fae48, s * pola * 0.62 + q * 0.12, 3.62, 0.2, 0, 0, q * 0.5 + Math.PI]);
  }
  const m = new THREE.Mesh(spojiObojeno(d), biljkaMat());
  m.position.set(x, 0, z);
  m.castShadow = true;
  return ukras(m);
}

/** Vrane na vrhu zidova: [x, y, z, ry] */
export function vrane(mjesta) {
  const geo = jednom('vrana', () => {
    const kugla = new THREE.SphereGeometry(1, 8, 6);
    const stozac = new THREE.ConeGeometry(1, 1, 5);
    const d = [
      [kugla, 0x23242c, 0, 0.17, 0, 0.35, 0, 0, [0.1, 0.11, 0.19]],
      [kugla, 0x2c2d37, 0, 0.32, 0.13, 0, 0, 0, 0.08],
      [stozac, 0xd9a13a, 0, 0.31, 0.24, Math.PI / 2, 0, 0, [0.025, 0.11, 0.025]],
      [stozac, 0x1a1b22, 0, 0.12, -0.24, -1.3, 0, 0, [0.07, 0.24, 0.03]],
    ];
    for (const s of [-1, 1]) d.push([kugla, 0x1d1e26, s * 0.09, 0.19, -0.03, 0.35, 0, 0, [0.03, 0.08, 0.17]], [kugla, 0xf2ead0, s * 0.05, 0.35, 0.185, 0, 0, 0, 0.016]);
    return spojiObojeno(d);
  });
  const im = new THREE.InstancedMesh(geo, biljkaMat(), mjesta.length);
  const o = new THREE.Object3D();
  mjesta.forEach(([x, y, z, ry], i) => {
    o.position.set(x, y, z);
    o.rotation.set(0, ry, 0);
    o.scale.setScalar(1.25);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  });
  im.name = 'vrane';
  return ukras(im);
}

/** Hrpe bundeva: [x, z, veličina] */
export function bundeve(mjesta) {
  return ukras(posadi('bundeva', mjesta.map(([x, z, s]) => [x, 0, z, s])));
}
export function bacve(mjesta) {
  const g = new THREE.Group();
  for (const [x, z] of mjesta) {
    const b = bacva();
    b.position.set(x, 0, z);
    g.add(b);
  }
  return ukras(g);
}
export function malaStrasila(mjesta) {
  const g = new THREE.Group();
  for (const [x, z, ry] of mjesta) {
    const s = strasilo();
    s.position.set(x, 0, z);
    s.rotation.y = ry;
    g.add(s);
  }
  return ukras(g);
}

/** Kosnici i stupovi na zidovima vidikovca, pa više nije gola kutija. */
export function okvirVidikovca({ x, z, hw, hd, h }) {
  const k = new THREE.BoxGeometry(1, 1, 1);
  const d = [];
  const T = 0.05;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) d.push([k, 0x5d4028, sx * hw, h / 2, sz * hd, 0, 0, 0, [0.26, h, 0.26]]);
  const kut = Math.atan2(h - 0.5, hw * 2);
  const duz = Math.hypot(h - 0.5, hw * 2) - 0.2;
  for (const s of [-1, 1]) for (const y of [0.18, h - 0.18]) d.push([k, 0xa87a4a, 0, y, s * (hd + T), 0, 0, 0, [hw * 2, 0.24, 0.1]], [k, 0xa87a4a, s * (hw + T), y, 0, 0, 0, 0, [0.1, 0.24, hd * 2]]);
  for (const q of [-1, 1]) {
    d.push([k, 0x96693e, 0, h / 2, -(hd + T), 0, 0, q * kut, [duz, 0.18, 0.08]]);
    for (const s of [-1, 1]) d.push([k, 0x96693e, s * (hw + T), h / 2, 0, q * kut, 0, 0, [0.08, 0.18, duz]]);
  }
  const m = new THREE.Mesh(spojiObojeno(d), biljkaMat());
  m.position.set(x, 0, z);
  m.castShadow = true;
  return ukras(m);
}

// ------------------------------------------------------------------ dijelovi zagonetki
/** Suncokret na putu: tijelo (jedna mreža) i latice koje svijetle posebnim materijalom. */
export const suncokretTijelo = () => jednom('sunTijelo', () => {
  const kugla = new THREE.SphereGeometry(1, 10, 6);
  const list = new THREE.ConeGeometry(0.13, 0.5, 4);
  const d = [[new THREE.CylinderGeometry(0.04, 0.06, 1.55, 6), 0x4f7a2a, 0, 0.77, 0], [kugla, 0x4a2c14, 0, 1.58, 0.05, -0.5, 0, 0, [0.21, 0.21, 0.08]], [kugla, 0x7a4c20, 0, 1.6, 0.09, -0.5, 0, 0, [0.12, 0.12, 0.06]]];
  for (const [y, s] of [[0.45, 1], [0.75, -1], [1.05, 1]]) d.push([list, 0x5d9438, s * 0.2, y, 0, 0, 0, -s * 1.1, [1, 1, 0.3]]);
  return spojiObojeno(d);
});
export const suncokretLatice = () => jednom('sunLatice', () => {
  const list = new THREE.ConeGeometry(0.085, 0.32, 4);
  const d = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283;
    d.push([list, 0xffffff, -Math.sin(a) * 0.31, Math.cos(a) * 0.31, i % 2 ? 0.02 : -0.02, 0, 0, a, [1, 1, 0.3]]);
  }
  const g = spojiObojeno(d);
  g.deleteAttribute('color');
  g.rotateX(-0.5);
  g.translate(0, 1.57, 0.03);
  return g;
});

/** Strašilo koje pjeva: odjeća, slama i lice. Šešir je zaseban jer svijetli svojom bojom. */
export function strasiloTijelo(boja) {
  const k = new THREE.BoxGeometry(1, 1, 1);
  const kugla = new THREE.SphereGeometry(1, 12, 9);
  const slamka = new THREE.ConeGeometry(0.035, 0.32, 3);
  const majica = new THREE.Color(boja).lerp(new THREE.Color(0x8a7a5a), 0.45).getHex();
  const d = [
    [new THREE.CylinderGeometry(0.07, 0.09, 2.2, 7), 0x6b4a2a, 0, 1.1, 0],
    [new THREE.CylinderGeometry(0.05, 0.05, 1.9, 6), 0x6b4a2a, 0, 1.68, 0, 0, 0, Math.PI / 2],
    [new THREE.CylinderGeometry(0.3, 0.38, 0.85, 9), majica, 0, 1.45, 0, 0, 0, 0, [1, 1, 0.62]],
    [new THREE.CylinderGeometry(0.39, 0.36, 0.09, 9), 0x4a3524, 0, 1.06, 0, 0, 0, 0, [1, 1, 0.64]],
    [k, 0xf0c24a, 0.14, 1.32, 0.225, 0, 0, 0.12, [0.17, 0.17, 0.02]],
    [k, 0x3f5f8a, -0.13, 1.6, 0.19, -0.1, 0, -0.1, [0.14, 0.14, 0.02]],
    [kugla, 0xe6cf9a, 0, 2.17, 0, 0, 0, 0, [0.29, 0.31, 0.28]],
    [kugla, 0x2a1d14, 0.1, 2.22, 0.255, 0, 0, 0, 0.038],
    [kugla, 0x2a1d14, -0.1, 2.22, 0.255, 0, 0, 0, 0.038],
    [new THREE.ConeGeometry(0.045, 0.2, 5), 0xe0772a, 0, 2.15, 0.35, Math.PI / 2],
    [k, 0x6b3a22, 0, 2.03, 0.262, 0, 0, 0, [0.2, 0.025, 0.02]],
    [new THREE.TorusGeometry(0.22, 0.06, 5, 12), 0xb8452f, 0, 1.9, 0, Math.PI / 2],
  ];
  for (const s of [-1, 1]) {
    d.push([new THREE.CylinderGeometry(0.12, 0.17, 0.62, 7), majica, s * 0.52, 1.68, 0, 0, 0, s * Math.PI / 2], [k, 0x6b3a22, s * 0.11, 2.05, 0.262, 0, 0, s * 0.6, [0.06, 0.02, 0.02]]);
    for (let i = 0; i < 6; i++) d.push([slamka, 0xe2c25e, s * 0.93, 1.68, 0, (i - 2.5) * 0.3, 0, -s * (Math.PI / 2 + (i - 2.5) * 0.18)]);
  }
  for (let i = 0; i < 9; i++) d.push([slamka, i % 2 ? 0xe2c25e : 0xc9a548, Math.cos(i * 0.7) * 0.3, 0.92, Math.sin(i * 0.7) * 0.18, Math.PI, 0, Math.cos(i * 0.7) * 0.25]);
  const m = new THREE.Mesh(spojiObojeno(d), biljkaMat());
  m.castShadow = true;
  return m;
}

/** Krak vjetrenjače: greda, rešetka i platno. */
export const krakGeo = () => jednom('krak', () => {
  const k = new THREE.BoxGeometry(1, 1, 1);
  const d = [[k, 0x6b4a2a, 0, 1.7, 0, 0, 0, 0, [0.12, 3.4, 0.1]], [k, 0xf4efe2, 0.36, 1.95, 0.01, 0, 0, 0, [0.6, 2.7, 0.03]]];
  for (let i = 0; i < 6; i++) d.push([k, 0x8a6440, 0.34, 0.65 + i * 0.52, 0.04, 0, 0, 0, [0.72, 0.05, 0.05]]);
  d.push([k, 0x8a6440, 0.68, 1.95, 0.04, 0, 0, 0, [0.05, 2.7, 0.05]]);
  return spojiObojeno(d);
});
/** Prozori, vrata, prsten i osovina vjetrenjače (prednja strana je +z). */
export function mlinUkras() {
  const k = new THREE.BoxGeometry(1, 1, 1);
  const d = [
    [k, 0x6b4a2a, 0, 0.95, 1.5, -0.08, 0, 0, [1, 1.9, 0.2]], [k, 0x9a6b3c, 0, 0.92, 1.58, -0.08, 0, 0, [0.76, 1.66, 0.14]],
    [k, 0x6b4a2a, 0, 3.1, 1.33, -0.08, 0, 0, [0.7, 0.8, 0.14]], [k, 0xffdf8a, 0, 3.1, 1.38, -0.08, 0, 0, [0.5, 0.6, 0.12]], [k, 0x6b4a2a, 0, 3.1, 1.45, -0.08, 0, 0, [0.06, 0.6, 0.06]],
    [new THREE.CylinderGeometry(1.24, 1.28, 0.2, 14), 0x8a6440, 0, 5.95, 0],
    [new THREE.CylinderGeometry(0.16, 0.16, 0.9, 8), 0x5a4330, 0, 5.4, 1.25, Math.PI / 2],
  ];
  const m = new THREE.Mesh(spojiObojeno(d), biljkaMat());
  return ukras(m);
}
