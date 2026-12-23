// Prizori: ukrasi koji daju život mjestima izvan Divljine (paprat, slapovi, stijene, povrtnjak,
// dvorište Tvrđave). Sve su to samo modeli; sudare dodaje svijet koji ih postavlja.
import * as THREE from 'three';
import { povrsina } from './povrsine.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const bojano = (extra = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...extra });
const spremno = new Map();
const jednom = (k, f) => { if (!spremno.has(k)) spremno.set(k, f()); return spremno.get(k); };

/** Ponovljiv šum po točki (0–1): svijet je svaki put isti. */
const sum = (a, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };

/** Spoji dijelove [geometrija, boja, x, y, z, rx, ry, rz, s] u jednu obojenu mrežu (jedan poziv crtanja). */
export function spojiObojeno(dijelovi) {
  const poz = [];
  const nor = [];
  const boje = [];
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  for (const [geo, boja, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1] of dijelovi) {
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    if (Array.isArray(s)) o.scale.set(...s);
    else o.scale.setScalar(s);
    o.updateMatrix();
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(o.matrix);
    c.set(boja);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      poz.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i));
      boje.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(boje, 3));
  return g;
}

// ------------------------------------------------------------------ paprat
/** Rozeta paprati: listovi u luku s parovima listića koji se prema vrhu smanjuju. Visina oko 0,6 m. */
export function papratGeo(listova = 7, parova = 4) {
  return jednom(`paprat${listova}|${parova}`, () => {
    const poz = [];
    const nor = [];
    const boje = [];
    const a = new THREE.Color(0x3f7a2c);
    const b = new THREE.Color(0x8cc152);
    const c = new THREE.Color();
    const rebro = (t, k, d) => { const r = d * t; const y = 0.62 * Math.sin(t * 2.25) * (0.85 + k * 0.3); return [r, y]; };
    for (let i = 0; i < listova; i++) {
      const kut = (i / listova) * Math.PI * 2 + sum(i, 3) * 0.5;
      const k = sum(i, 7);
      const d = 0.75 + k * 0.25;
      const cs = Math.cos(kut);
      const sn = Math.sin(kut);
      const T = (t, bok, dy = 0) => { const [r, y] = rebro(t, k, d); return [cs * r - sn * bok, y + dy, sn * r + cs * bok]; };
      const trokut = (v, t) => {
        c.copy(a).lerp(b, t);
        for (const p of v) {
          poz.push(...p);
          nor.push(cs * 0.25, 0.94, sn * 0.25); // meko svjetlo odozgo, kao lišće
          boje.push(c.r, c.g, c.b);
        }
      };
      for (let j = 0; j < parova; j++) {
        const t0 = 0.12 + (j / parova) * 0.8;
        const t1 = t0 + 0.8 / parova;
        const s = 0.25 * Math.sin(Math.PI * (0.22 + 0.72 * (j / parova)));
        for (const strana of [1, -1]) trokut([T(t0, 0), T(t0 + 0.09, strana * s, -0.05), T(t1 + 0.02, 0)], j / parova);
      }
      trokut([T(0.86, 0.045), T(1, 0), T(0.86, -0.045)], 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(boje, 3));
    g.userData.sitno = true;
    return g;
  });
}
export const papratMat = () => jednom('papratMat', () => bojano({ side: THREE.DoubleSide }));

// ------------------------------------------------------------------ trava i cvijeće (dno je y = 0)
function odTrokuta(trokuti) {
  const poz = [];
  const nor = [];
  const boje = [];
  const c = new THREE.Color();
  // obje strane su zasebni trokuti: DoubleSide bi stražnjoj okrenuo normalu i zacrnio je
  for (const [vrhovi, nijanse] of trokuti) for (const red of [[0, 1, 2], [0, 2, 1]]) for (const i of red) {
    poz.push(...vrhovi[i]);
    nor.push(0, 1, 0); // svjetlo odozgo, kao tlo ispod
    c.set(Array.isArray(nijanse) ? nijanse[i] : nijanse);
    boje.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(boje, 3));
  g.userData.sitno = true; // priroda.js ga podijeli na komade, dalje.js gasi daleke
  return g;
}

/** Busen trave: vlati u raznim smjerovima, tamnije pri dnu. */
export const busenGeo = (dno = 0x5f8a34, vrh = 0xa6c95c) => jednom(`busen${dno}|${vrh}`, () => odTrokuta(Array.from({ length: 7 }, (_, i) => {
  const a = i * 0.9 + sum(i, 1);
  const h = 0.32 + sum(i, 2) * 0.3;
  const n = 0.1 + sum(i, 3) * 0.2;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [[[c * 0.03 - s * 0.03, 0, s * 0.03 + c * 0.03], [c * 0.03 + s * 0.03, 0, s * 0.03 - c * 0.03], [c * (0.03 + n), h, s * (0.03 + n)]], [dno, dno, vrh]];
})));

/** Cvijet s pet latica, sredinom i stabljikom s listom. */
export const cvijetGeo = (latica, sredina = 0xf0b429, h = 0.3) => jednom(`cvijet${latica}|${sredina}|${h}`, () => {
  const t = [[[[-0.012, 0, 0], [0.012, 0, 0], [0, h, 0]], 0x5a9440], [[[0, 0, -0.012], [0, 0, 0.012], [0, h, 0]], 0x5a9440], [[[0, 0.05, 0], [0.13, 0.13, 0.04], [0.02, 0.1, 0]], 0x6aa548]];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const T = (r, k, y) => [Math.cos(a + k) * r, h + y, Math.sin(a + k) * r];
    t.push([[T(0.015, 0, 0), T(0.1, -0.42, 0.03), T(0.13, 0, 0.02)], latica], [[T(0.015, 0, 0), T(0.13, 0, 0.02), T(0.1, 0.42, 0.03)], latica]);
    t.push([[T(0.036, 0, 0.022), T(0.036, 1.2567, 0.022), [0, h + 0.05, 0]], sredina]);
  }
  return odTrokuta(t);
});

/** Busen trske: ravne stabljike, savijeni listovi i smeđi klipovi rogoza. Visina oko 3 m. */
export const trskaGeo = () => jednom('trska', () => {
  const d = [];
  const stabljika = new THREE.CylinderGeometry(0.012, 0.022, 1, 3, 1, true);
  const list = new THREE.ConeGeometry(0.05, 1, 3, 1, true);
  for (let i = 0; i < 4; i++) {
    const h = 2.1 + sum(i, 1) * 0.9;
    const x = (sum(i, 2) - 0.5) * 0.4;
    const z = (sum(i, 3) - 0.5) * 0.4;
    d.push([stabljika, i % 2 ? 0x9aa850 : 0x7d9440, x, h / 2, z, 0, 0, 0, [1, h, 1]]);
    if (i % 2 === 0) d.push([new THREE.CylinderGeometry(0.05, 0.05, 0.3, 4, 1, true), 0x6b4424, x, h - 0.05, z]);
    for (let q = 0; q < 2; q++) d.push([list, q ? 0xa9b95c : 0x6f8c3a, x + (q - 0.5) * 0.22, 0.75 + i * 0.22, z, 0.12, 0, (q - 0.5) * -0.6, [0.8, 1.3, 0.35]]);
  }
  const g = spojiObojeno(d);
  g.userData.sitno = true; // dalje.js gasi daleke komade
  return g;
});

/** Klas žita: vlat, list i klas koji se malo naginje. */
export const klasGeo = () => jednom('klas', () => {
  const t = [[[[-0.014, 0, 0], [0.014, 0, 0], [0.03, 0.72, 0]], [0xa88a3a, 0xa88a3a, 0xe0bc55]], [[[0, 0, -0.014], [0, 0, 0.014], [0.03, 0.72, 0]], [0xa88a3a, 0xa88a3a, 0xe0bc55]], [[[0.01, 0.25, 0], [0.2, 0.42, 0.06], [0.02, 0.33, 0]], 0xc9a548]];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const b = a + Math.PI / 2;
    const R = (k) => [0.05 + Math.cos(k) * 0.04, 0.82, Math.sin(k) * 0.04];
    t.push([[[0.03, 0.68, 0], R(a), R(b)], i % 2 ? 0xe8c25c : 0xd4a63e], [[R(a), R(b), [0.11, 1.02, 0]], i % 2 ? 0xf2d57c : 0xe0b850]);
  }
  return odTrokuta(t);
});
/** Materijal za travu i cvijeće. sjaj > 0: boja lagano svijetli i noću (čarobna šuma). */
export const raslinjeMat = (sjaj = 0) => jednom(`raslinje${sjaj}`, () => bojano({ emissive: sjaj }));

// ------------------------------------------------------------------ stijene
/** Oštra stijena polumjera oko 1. */
export function stijenaGeo(sjeme = 1) {
  return jednom(`stijena${sjeme}`, () => {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      // isti vrh u susjednim trokutima mora dobiti isti pomak, inače stijena pukne
      const X = Math.round(v.x * 50);
      const Y = Math.round(v.y * 50);
      const Z = Math.round(v.z * 50);
      const krupno = Math.sin(v.x * 2.7 + sjeme) * Math.cos(v.z * 3.1 - sjeme * 2) * 0.14;
      v.multiplyScalar(0.9 + krupno + sum(X, Y + sjeme, Z) * 0.16);
      v.y = Math.round(v.y * 3.2 + sum(X, Z) * 0.6) / 3.2 * 0.6 + v.y * 0.4; // police u kamenu
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  });
}

/** Stijena sa slapom umjesto glatke kutije: hrpa kamenja koja pokriva w × h × d. Prednja strana je +z. */
export function litica({ w, h, d, boja = 0x7d766a, sjeme = 1, snijeg = false, prolaz = 0 }) {
  const g = new THREE.Group();
  const m = povrsina(lam(boja), 'beton'); // 'kamen' je zid od klesanih blokova
  const redova = Math.max(2, Math.round(h / 1.7));
  const stupaca = Math.max(3, Math.round(w / 1.5));
  for (let r = 0; r < redova; r++) {
    for (let s = 0; s < stupaca; s++) {
      const q = sum(r + sjeme, s);
      const x = -w / 2 + ((s + 0.5) / stupaca) * w;
      // vrh litice je razveden, a na mjestu vode stijena je malo uvučena
      const vrh = r === redova - 1 ? (q - 0.5) * h * 0.16 : 0;
      const k = new THREE.Mesh(stijenaGeo(1 + ((r * 3 + s + sjeme) % 4)), m);
      k.scale.set((w / stupaca) * (0.72 + q * 0.2), (h / redova) * 0.78, d * (0.5 + q * 0.12));
      k.position.set(x, ((r + 0.42) / redova) * h + vrh, Math.abs(x) < prolaz / 2 ? -d * 0.1 : (q - 0.5) * d * 0.16);
      k.rotation.set(0, q * 0.7 - 0.35, (q - 0.5) * 0.2);
      k.castShadow = k.receiveShadow = true;
      k.userData.razmakIgnore = true;
      g.add(k);
      if (snijeg && r === redova - 1) {
        const kapa = new THREE.Mesh(stijenaGeo(2), jednom('snijegKapa', () => povrsina(lam(0xf4f8fc), 'snijeg')));
        kapa.scale.set(k.scale.x * 0.95, 0.4, k.scale.z * 0.95);
        kapa.position.set(k.position.x, k.position.y + k.scale.y * 0.82, k.position.z);
        kapa.userData.razmakIgnore = true;
        g.add(kapa);
      }
    }
  }
  return g;
}

// ------------------------------------------------------------------ slap
function mlazTekstura() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 128, 256);
  // podloga: prozirna voda, rjeđa prema rubovima
  const g = x.createLinearGradient(0, 0, 128, 0);
  for (const [k, a] of [[0, 0], [0.18, 0.5], [0.5, 0.62], [0.82, 0.5], [1, 0]]) g.addColorStop(k, `rgba(150,205,224,${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 256);
  // mlazovi: mekani krajevi; svaki ide i preko ruba, pa se slika po visini ponavlja bez prekida
  for (let i = 0; i < 90; i++) {
    const px = 10 + sum(i, 1) * 104;
    const rub = Math.min(1, (Math.min(px, 128 - px) / 64) * 2.2);
    const dug = 60 + sum(i, 2) * 150;
    const sir = 3 + sum(i, 5) * 9;
    const jako = (0.12 + sum(i, 4) * 0.3) * rub;
    for (const y of [sum(i, 3) * 256, sum(i, 3) * 256 - 256]) {
      const m = x.createLinearGradient(0, y, 0, y + dug);
      m.addColorStop(0, 'rgba(255,255,255,0)');
      m.addColorStop(0.35, `rgba(255,255,255,${jako})`);
      m.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = m;
      for (const k of [1, 0.5]) x.fillRect(px - (sir * k) / 2, y, sir * k, dug);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Voda koja pada: dva sloja mlazova u luku i pjena na dnu. Vraća { grupa, update }. Dno je y = 0, voda gleda prema +z. */
export function slap({ w = 1.4, h = 3.8, izboj = 0.5 }) {
  const grupa = new THREE.Group();
  const slojevi = [];
  const osnova = jednom('mlaz', mlazTekstura);
  for (const [sir, z, brz, jako] of [[1, 0, 0.55, 0.95], [0.72, 0.12, 0.85, 0.8]]) {
    const geo = new THREE.PlaneGeometry(w * sir, h, 6, 12);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = 0.5 - p.getY(i) / h; // 0 vrh, 1 dno
      const u = p.getX(i) / (w * sir);
      p.setX(i, p.getX(i) * (0.82 + t * 0.3));
      p.setZ(i, izboj * Math.sqrt(t) + (0.25 - u * u) * 0.5);
    }
    geo.computeVertexNormals();
    const t = osnova.clone();
    t.needsUpdate = true;
    t.repeat.set(1, h / 5);
    const m = lam(0xffffff, { map: t, transparent: true, opacity: jako, side: THREE.DoubleSide, depthWrite: false, emissive: 0x24404a });
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(0, h / 2, z);
    mesh.userData.razmakIgnore = true;
    grupa.add(mesh);
    slojevi.push([t, brz]);
  }
  const pjena = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), lam(0xffffff, { transparent: true, opacity: 0.5, depthWrite: false, emissive: 0x2a4048 }), 16);
  pjena.frustumCulled = false;
  pjena.userData.bezKrosnje = true;
  grupa.add(pjena);
  const o = new THREE.Object3D();
  const update = (dt, t) => {
    for (const [tex, brz] of slojevi) tex.offset.y = (t * brz) % 1;
    for (let i = 0; i < 16; i++) {
      const f = (t * (0.5 + sum(i, 9) * 0.5) + sum(i, 8)) % 1;
      o.position.set((sum(i, 1) - 0.5) * w * 1.25, 0.05 + Math.sin(f * Math.PI) * 0.28, izboj + 0.1 + sum(i, 2) * 0.45 * (0.4 + f));
      o.scale.setScalar(Math.max(0.001, (0.09 + sum(i, 3) * 0.14) * Math.sin(f * Math.PI)));
      o.updateMatrix();
      pjena.setMatrixAt(i, o.matrix);
    }
    pjena.instanceMatrix.needsUpdate = true;
  };
  update(0, 0);
  return { grupa, update };
}

/** Smrznuti slap: ledeni stupovi različite debljine. Dno je y = 0. */
export function ledeniSlap({ w = 3.2, h = 9 }) {
  const dijelovi = [];
  const n = Math.round(w * 5);
  const led = new THREE.CylinderGeometry(1, 0.55, 1, 7, 5);
  const p = led.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const s = 0.82 + sum(Math.round(p.getY(i) * 10), Math.round(Math.atan2(p.getZ(i), p.getX(i)) * 3)) * 0.36;
    p.setX(i, p.getX(i) * s);
    p.setZ(i, p.getZ(i) * s);
  }
  led.computeVertexNormals();
  for (let i = 0; i < n; i++) {
    const q = sum(i, 4);
    const u = (i + 0.5) / n - 0.5;
    const cijeli = q > 0.35;
    const dug = cijeli ? h * (0.98 - Math.abs(u) * 0.2) : h * (0.35 + q);
    const r = 0.16 + sum(i, 5) * 0.24;
    dijelovi.push([led, [0xe9f8ff, 0xbfe6f5, 0xa4d6ec][i % 3], u * w, h - dug / 2, (0.25 - u * u) * 1.1 + (q - 0.5) * 0.3, 0, i, 0, [r, dug, r]]);
    if (cijeli) dijelovi.push([led, 0xf2fbff, u * w * 1.15, 0.3, 0.45 + q * 0.4, 0, i, 0, [r * 2, 0.8, r * 2]]);
  }
  const m = new THREE.Mesh(spojiObojeno(dijelovi), bojano({ transparent: true, opacity: 0.92, emissive: 0x15323e }));
  m.userData.razmakIgnore = true;
  return m;
}

// ------------------------------------------------------------------ povrtnjak
const kugla = (r, a = 8, b = 6) => jednom(`k${r}|${a}|${b}`, () => new THREE.SphereGeometry(r, a, b));
const valjak = (a, b, h, s = 6) => jednom(`v${a}|${b}|${h}|${s}`, () => new THREE.CylinderGeometry(a, b, h, s));
const list = (sir, dug) => jednom(`l${sir}|${dug}`, () => {
  const g = new THREE.ConeGeometry(sir, dug, 4, 1);
  g.scale(1, 1, 0.25);
  g.translate(0, dug / 2, 0);
  return g;
});

const BILJKE = {
  mrkva: () => {
    const d = [[kugla(0.07), 0xf08a2c, 0, 0.02, 0]];
    for (let i = 0; i < 6; i++) d.push([list(0.045, 0.42), i % 2 ? 0x4f9a35 : 0x6cb744, 0, 0.04, 0, 0.5 * Math.cos(i * 1.05), 0, 0.5 * Math.sin(i * 1.05)]);
    return d;
  },
  salata: () => {
    const d = [[kugla(0.13), 0xb9df6d, 0, 0.1, 0]];
    for (let i = 0; i < 8; i++) d.push([kugla(0.13, 6, 4), i % 2 ? 0x7cc24a : 0x95d25c, Math.cos(i * 0.785) * 0.15, 0.08, Math.sin(i * 0.785) * 0.15, 0.5 * Math.sin(i * 0.785), 0, -0.5 * Math.cos(i * 0.785), [1, 0.35, 1]]);
    return d;
  },
  kupus: () => {
    const d = [[kugla(0.19, 10, 7), 0xa4b8d8, 0, 0.17, 0]];
    for (let i = 0; i < 7; i++) d.push([kugla(0.18, 6, 4), i % 2 ? 0x6b4a86 : 0x7d5c9c, Math.cos(i * 0.9) * 0.2, 0.1, Math.sin(i * 0.9) * 0.2, 0.7 * Math.sin(i * 0.9), 0, -0.7 * Math.cos(i * 0.9), [1, 0.3, 1]]);
    return d;
  },
  rajcica: () => {
    const d = [[valjak(0.018, 0.022, 1.15), 0xb08a58, 0, 0.57, 0], [valjak(0.02, 0.025, 0.95), 0x4c8a34, 0.03, 0.47, 0]];
    for (let i = 0; i < 9; i++) d.push([list(0.09, 0.26), i % 2 ? 0x3f8030 : 0x58a040, 0, 0.2 + i * 0.09, 0, 1.2 * Math.cos(i * 2.3), 0, 1.2 * Math.sin(i * 2.3)]);
    for (let i = 0; i < 6; i++) d.push([kugla(0.065), i === 5 ? 0xf0a83a : 0xdd3a2c, Math.cos(i * 1.9) * 0.13, 0.28 + i * 0.11, Math.sin(i * 1.9) * 0.13]);
    return d;
  },
  bundeva: () => {
    const d = [];
    for (let i = 0; i < 7; i++) d.push([kugla(0.17, 8, 6), i % 2 ? 0xf0902e : 0xe27a1e, Math.cos(i * 0.9) * 0.1, 0.16, Math.sin(i * 0.9) * 0.1, 0, 0, 0, [0.85, 0.95, 0.85]]);
    d.push([valjak(0.03, 0.045, 0.14), 0x5f7a35, 0, 0.36, 0, 0.2]);
    for (let i = 0; i < 4; i++) d.push([kugla(0.2, 6, 4), 0x4f9440, Math.cos(i * 1.6 + 0.4) * 0.38, 0.13, Math.sin(i * 1.6 + 0.4) * 0.38, 0, 0, 0, [1, 0.18, 1]]);
    return d;
  },
  suncokret: () => {
    const d = [[valjak(0.03, 0.045, 1.9), 0x5a9a3a, 0, 0.95, 0], [kugla(0.17, 10, 6), 0x5a3418, 0, 1.93, 0.07, 0, 0, 0, [1, 1, 0.35]]];
    for (let i = 0; i < 14; i++) d.push([list(0.065, 0.22), i % 2 ? 0xffcf33 : 0xf7b320, -Math.sin((i / 14) * 6.283) * 0.14, 1.93 + Math.cos((i / 14) * 6.283) * 0.14, 0.06, 0, 0, (i / 14) * 6.283]);
    for (const [y, a] of [[0.5, 1], [0.85, -1], [1.2, 1]]) d.push([list(0.13, 0.42), 0x4f9440, 0, y, 0, 0, 0, a * 1.15]);
    return d;
  },
};
export const biljkaGeo = (vrsta) => jednom(`biljka:${vrsta}`, () => spojiObojeno(BILJKE[vrsta]()));
export const biljkaMat = () => jednom('biljkaMat', () => bojano());

/** Biljke iste vrste na zadanim mjestima [[x, y, z, s]]. */
export function posadi(vrsta, mjesta, kut = null) {
  const im = new THREE.InstancedMesh(biljkaGeo(vrsta), biljkaMat(), mjesta.length);
  const o = new THREE.Object3D();
  mjesta.forEach(([x, y, z, s = 1], i) => {
    o.position.set(x, y, z);
    o.rotation.set(0, kut ?? sum(x, z) * 6.283, 0);
    o.scale.setScalar(s * (0.85 + sum(z, x) * 0.3));
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  });
  im.castShadow = im.receiveShadow = true;
  im.name = 'povrće';
  im.userData.bezKrosnje = true;
  return im;
}

/** Gredica s drvenim okvirom i brazdama zemlje. w × d, zemlja je na visini 0,2 m. */
export function gredica(w, d) {
  const g = new THREE.Group();
  const drvo = povrsina(lam(0xa07848), 'drvo');
  for (const [sx, sz, x, z] of [[w + 0.16, 0.1, 0, d / 2], [w + 0.16, 0.1, 0, -d / 2], [0.1, d, w / 2, 0], [0.1, d, -w / 2, 0]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.24, sz), drvo);
    b.position.set(x, 0.12, z);
    b.castShadow = true;
    g.add(b);
  }
  const zemlja = new THREE.PlaneGeometry(w, d, 18, 1);
  zemlja.rotateX(-Math.PI / 2);
  const p = zemlja.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, 0.15 + Math.cos((p.getX(i) / w) * Math.PI * 6 + Math.PI) * 0.035);
  zemlja.computeVertexNormals();
  const z = new THREE.Mesh(zemlja, povrsina(lam(0x4e3522), 'zemlja'));
  z.receiveShadow = true;
  g.add(z);
  return g;
}

/** Strašilo sa šeširom i raširenim rukama (visina oko 2 m). */
export function strasilo() {
  const k = jednom('b1', () => new THREE.BoxGeometry(1, 1, 1));
  const d = [
    [valjak(0.05, 0.06, 1.7), 0x8a6440, 0, 0.85, 0],
    [valjak(0.04, 0.04, 1.5), 0x8a6440, 0, 1.28, 0, 0, 0, Math.PI / 2],
    [k, 0xb8452f, 0, 1.12, 0, 0, 0, 0, [0.42, 0.56, 0.24]],
    [k, 0xb8452f, 0.4, 1.28, 0, 0, 0, -0.06, [0.46, 0.17, 0.18]],
    [k, 0xb8452f, -0.4, 1.28, 0, 0, 0, 0.06, [0.46, 0.17, 0.18]],
    [k, 0xf0c24a, 0.1, 1.05, 0.13, 0, 0, 0.1, [0.14, 0.14, 0.02]],
    [k, 0x3f5f8a, 0, 0.74, 0, 0, 0, 0, [0.4, 0.24, 0.22]],
    [kugla(0.17, 10, 8), 0xe6cf9a, 0, 1.6, 0],
    [kugla(0.025), 0x2a1d14, 0.06, 1.63, 0.155],
    [kugla(0.025), 0x2a1d14, -0.06, 1.63, 0.155],
    [list(0.03, 0.12), 0xe0772a, 0, 1.59, 0.16, Math.PI / 2],
    [valjak(0.32, 0.34, 0.03, 14), 0xc9a45a, 0, 1.71, 0],
    [valjak(0.12, 0.19, 0.22, 12), 0xc9a45a, 0, 1.82, 0],
    [valjak(0.195, 0.2, 0.05, 12), 0x8a3a2a, 0, 1.75, 0],
  ];
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) d.push([list(0.025, 0.2), 0xe2c25e, s * 0.7, 1.28, 0, (i - 2) * 0.3, 0, -s * (Math.PI / 2 + (i - 2) * 0.22)]);
  const m = new THREE.Mesh(spojiObojeno(d), biljkaMat());
  m.castShadow = true;
  return m;
}

// ------------------------------------------------------------------ dvorište Tvrđave
/** Slijepi luk u zidini (kazamat) od opeke s drvenim vratima. Naslanja se na zid, gleda prema +z. */
export function kazamat({ w = 3.4, h = 3.6, vrata = true }) {
  const g = new THREE.Group();
  const r = w / 2;
  const ravno = h - r;
  const cigla = jednom('ciglaKaz', () => povrsina(lam(0xb0694a), 'kamen'));
  const tamno = jednom('tamnoKaz', () => lam(0x2a211b));
  const oblik = (R, dno = 0) => { const s = new THREE.Shape(); s.moveTo(-R, dno); s.lineTo(R, dno); s.lineTo(R, ravno); s.absarc(0, ravno, R, 0, Math.PI, false); s.lineTo(-R, dno); return s; };
  const okvir = oblik(r + 0.42);
  const rupa = new THREE.Path();
  rupa.moveTo(-r, 0.001); rupa.lineTo(-r, ravno); rupa.absarc(0, ravno, r, Math.PI, 0, true); rupa.lineTo(r, 0.001); rupa.lineTo(-r, 0.001);
  okvir.holes.push(rupa);
  const o = new THREE.Mesh(new THREE.ExtrudeGeometry(okvir, { depth: 0.34, bevelEnabled: false, curveSegments: 14 }), cigla);
  o.castShadow = o.receiveShadow = true;
  g.add(o);
  const p = new THREE.Mesh(new THREE.ShapeGeometry(oblik(r), 14), vrata ? jednom('vrataKaz', () => povrsina(lam(0x6b4a2c), 'drvo')) : tamno);
  p.position.z = 0.1;
  g.add(p);
  if (vrata) {
    const zeljezo = jednom('zeljezoKaz', () => povrsina(lam(0x33343a), 'metal'));
    for (const y of [0.7, ravno]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.12, 0.06), zeljezo);
      b.position.set(0, y, 0.14);
      g.add(b);
    }
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, h - 0.1, 0.05), tamno);
    sp.position.set(0, h / 2, 0.13);
    g.add(sp);
  }
  return g;
}

/** Piramida topovskih kugli. */
export function kugle(R = 0.17) {
  const d = [];
  for (let s = 3, y = R; s > 0; s--, y += R * 1.5) for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) d.push([kugla(1, 10, 8), 0x3b3c42, (i - (s - 1) / 2) * R * 2, y, (j - (s - 1) / 2) * R * 2, 0, 0, 0, R]);
  const m = new THREE.Mesh(spojiObojeno(d), biljkaMat());
  m.castShadow = true;
  return m;
}

/** Topovska kolica i cijev; cijev gleda prema +z. */
export function top() {
  const g = new THREE.Group();
  const drvo = jednom('topDrvo', () => povrsina(lam(0x7a5230), 'drvo'));
  const zeljezo = jednom('topZeljezo', () => povrsina(lam(0x3a3b40), 'metal'));
  const add = (geo, m, x, y, z, rx = 0, rz = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.rotation.set(rx, 0, rz);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  const tocke = [[0.02, -1.5], [0.18, -1.45], [0.2, -1.32], [0.4, -1.25], [0.42, -1.05], [0.38, -1], [0.33, 0.1], [0.36, 0.15], [0.3, 0.2], [0.26, 1.35], [0.34, 1.5], [0.32, 1.62], [0.17, 1.62], [0.17, 1.1]];
  const cijev = new THREE.LatheGeometry(tocke.map(([r, y]) => new THREE.Vector2(r, y)), 16);
  add(cijev, zeljezo, 0, 1.05, 0.15, Math.PI / 2 - 0.12);
  for (const s of [1, -1]) {
    add(new THREE.BoxGeometry(0.16, 0.5, 2), drvo, s * 0.48, 0.72, -0.1, 0.08);
    for (const [z, r] of [[0.6, 0.5], [-0.75, 0.38]]) {
      add(new THREE.TorusGeometry(r - 0.06, 0.07, 6, 18), drvo, s * 0.72, r, z).rotation.y = Math.PI / 2;
      add(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 10), zeljezo, s * 0.72, r, z, 0, Math.PI / 2);
      for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.05, (r - 0.08) * 2, 0.07), drvo, s * 0.72, r, z, (i * Math.PI) / 4);
    }
  }
  add(new THREE.BoxGeometry(1.4, 0.12, 0.14), drvo, 0, 0.5, 0.6);
  add(new THREE.BoxGeometry(1.4, 0.12, 0.14), drvo, 0, 0.38, -0.75);
  return g;
}

/** Bačva s obručima. */
export function bacva() {
  const g = jednom('bacvaGeo', () => {
    const tijelo = new THREE.LatheGeometry([[0.001, 0], [0.32, 0], [0.4, 0.25], [0.42, 0.45], [0.4, 0.65], [0.32, 0.9], [0.001, 0.9]].map(([r, y]) => new THREE.Vector2(r, y)), 14);
    const ob = new THREE.TorusGeometry(1, 0.045, 4, 18);
    return spojiObojeno([[tijelo, 0x9a6b3c], ...[[0.12, 0.365], [0.32, 0.412], [0.58, 0.412], [0.78, 0.365]].map(([y, r]) => [ob, 0x4a4a50, 0, y, 0, Math.PI / 2, 0, 0, r])]);
  });
  const m = new THREE.Mesh(g, biljkaMat());
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Duga zastava na zidu, s bijelom šapom. Vrh je y = 0. */
export function zidnaZastava(boja = '#b3372c') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = boja;
  x.beginPath();
  x.moveTo(0, 0); x.lineTo(128, 0); x.lineTo(128, 256); x.lineTo(64, 214); x.lineTo(0, 256);
  x.closePath();
  x.fill();
  x.fillStyle = '#f3c14b';
  x.fillRect(0, 0, 8, 250);
  x.fillRect(120, 0, 8, 250);
  x.fillStyle = '#fff6e2';
  for (const [px, py, r] of [[64, 122, 24], [32, 90, 11], [52, 72, 12], [76, 72, 12], [96, 90, 11]]) { x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3), lam(0xffffff, { map: t, alphaTest: 0.5, side: THREE.DoubleSide }));
  m.geometry.translate(0, -1.5, 0);
  return m;
}
