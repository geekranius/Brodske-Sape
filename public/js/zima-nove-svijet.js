// Izgled novih zimskih igara na Papuku: bob staza, snowpark, golovi, pak, bob i daska.
import * as THREE from 'three';
import { BOB, bobStaza, bobTocka } from './bob-staza.js';
import { PARK, LED, papukTlo } from './papuk-teren.js';
import { HOKEJ, PLES, TIMOVI } from './zima-nove.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });

// presjek žlijeba: [bočno, visina, boja]; dno prati formulu iz bobTocka
const PRESJEK = [
  [-1.75, 0.95, 'rub'], [-1.6, 1.0, 'rub'], [-1.5, 0.72, 'led'], [-1, 0.32, 'led'], [-0.5, 0.08, 'led'],
  [0, 0, 'crta'], [0.5, 0.08, 'led'], [1, 0.32, 'led'], [1.5, 0.72, 'led'], [1.6, 1.0, 'rub'], [1.75, 0.95, 'rub'], [1.75, -0.35, 'van'], [-1.75, -0.35, 'van'], [-1.75, 0.95, 'van'],
];
const BOJE = { rub: new THREE.Color(0xd0302a), led: new THREE.Color(0xc4e8f8), crta: new THREE.Color(0x8fcdf0), van: new THREE.Color(0x4d79a8) };

/** Žlijeb kao jedna mreža, stupovi kao instance. */
export function dodajBobStazu(root, textBoard) {
  const { pts } = bobStaza();
  const verts = [];
  const cols = [];
  const idx = [];
  const m = PRESJEK.length;
  pts.forEach((p, i) => {
    const c = Math.cos(p.h);
    const s = Math.sin(p.h);
    for (const [u, v, b] of PRESJEK) {
      verts.push(p.x + c * u, p.y + v, p.z - s * u);
      // svakih deset metara tamnija crta, da se osjeti brzina
      const k = b === 'led' && i % 10 === 0 ? BOJE.crta : BOJE[b];
      cols.push(k.r, k.g, k.b);
    }
    if (!i) return;
    for (let j = 0; j < m - 1; j++) {
      const a = (i - 1) * m + j;
      const d = i * m + j;
      idx.push(a, d, a + 1, a + 1, d, d + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const staza = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  staza.receiveShadow = true;
  staza.name = 'bobStaza';
  staza.userData.razmakIgnore = true;
  root.add(staza);
  // stupovi: samo gdje je staza dovoljno iznad snijega i ne bi prošli kroz donji dio kruga
  const stupovi = [];
  for (let i = 4; i < pts.length; i += 8) {
    const p = pts[i];
    const tlo = papukTlo(p.x, p.z);
    if (p.y - tlo < 1.2) continue;
    if (pts.some((q, k) => Math.abs(k - i) > 12 && q.y < p.y && Math.hypot(q.x - p.x, q.z - p.z) < BOB.pol + 0.7)) continue;
    stupovi.push([p.x, tlo, p.z, p.y - 0.3 - tlo]);
  }
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.2, 1, 6), lam(0x7a8592), stupovi.length);
  const d = new THREE.Object3D();
  stupovi.forEach(([x, y, z, h], i) => {
    d.position.set(x, y + h / 2, z);
    d.scale.set(1, h, 1);
    d.updateMatrix();
    im.setMatrixAt(i, d.matrix);
  });
  im.userData.razmakIgnore = true;
  root.add(im);
  // portali na startu i cilju
  for (const [s, tekst, bg] of [[2, 'BOB STAZA · START', '#1f4f7a'], [bobStaza().duljina - 2, 'BOB STAZA · CILJ', '#1d6f5a']]) {
    const t = bobTocka(s);
    const p = new THREE.Group();
    for (const k of [-1, 1]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.6, 0.2), lam(0x23272e));
      st.position.set(k * 2.1, 1.4, 0);
      p.add(st);
    }
    for (const k of [0, Math.PI]) {
      const n = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.8), textBoard([tekst], { w: 4.4, h: 0.8, bg, size: 50 }));
      n.position.set(0, 3.1, k ? -0.12 : 0.12);
      n.rotation.y = k;
      p.add(n);
    }
    p.position.set(t.x, t.y, t.z);
    p.rotation.y = t.h;
    p.userData.razmakIgnore = true;
    root.add(p);
  }
}

/** Snowpark: pet rampi, štapovi uz rub, natpis na startu i crta cilja. */
export function dodajPark(root, textBoard) {
  const plava = lam(0x7a4ab0);
  for (const s of PARK.skokovi) {
    // rampa prati isto tlo po kojem pas vozi (papukTlo), malo iznad njega
    const n = 10;
    const v = [];
    const idx = [];
    for (let i = 0; i <= n; i++) {
      const z = s.z - PARK.dul + (PARK.dul * i) / n - (i === n ? 0.001 : 0);
      for (const k of [-1, 1]) {
        const x = s.x + k * (PARK.sir / 2 - 0.01);
        v.push(x, papukTlo(x, z) + 0.05, z, x, papukTlo(x + k * 0.1, z) - 0.5, z);
      }
      if (!i) continue;
      const a = (i - 1) * 4;
      const b = i * 4;
      idx.push(a, b, a + 2, a + 2, b, b + 2); // ploha
      idx.push(a + 1, b + 1, a, a, b + 1, b); // bokovi
      idx.push(a + 2, b + 2, a + 3, a + 3, b + 2, b + 3);
    }
    const e = n * 4;
    idx.push(e, e + 1, e + 2, e + 2, e + 1, e + 3); // čelo
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    const ravna = g.toNonIndexed();
    ravna.computeVertexNormals();
    const m = new THREE.Mesh(ravna, lam(0xdcebf7, { side: THREE.DoubleSide }));
    m.receiveShadow = true;
    m.userData.razmakIgnore = true;
    root.add(m);
    const rub = new THREE.Mesh(new THREE.BoxGeometry(PARK.sir, 0.08, 0.25), plava);
    rub.position.set(s.x, papukTlo(s.x, s.z - 0.05) + 0.06, s.z - 0.12);
    rub.userData.razmakIgnore = true;
    root.add(rub);
    for (const k of [-1, 1]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 6), plava);
      const x = s.x + k * (PARK.sir / 2 + 0.15);
      st.position.set(x, papukTlo(x, s.z) + 0.9, s.z);
      st.userData.razmakIgnore = true;
      root.add(st);
    }
  }
  const natpis = (z, tekst) => {
    const g = new THREE.Group();
    for (const k of [-1, 1]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.4, 0.22), lam(0x23272e));
      const x = k * (PARK.w / 2);
      st.position.set(x, papukTlo(PARK.x + x, z) - papukTlo(PARK.x, z) + 1.7, 0);
      g.add(st);
    }
    for (const k of [0, Math.PI]) {
      const n = new THREE.Mesh(new THREE.PlaneGeometry(PARK.w, 1), textBoard([tekst], { w: PARK.w, h: 1, bg: '#7a4ab0', size: 48 }));
      n.position.set(0, 3.2, k ? -0.13 : 0.13);
      n.rotation.y = k;
      g.add(n);
    }
    g.position.set(PARK.x, papukTlo(PARK.x, z), z);
    g.userData.razmakIgnore = true;
    root.add(g);
  };
  natpis(PARK.zStart + 2, 'SNOWPARK · START');
  natpis(PARK.zCilj, 'SNOWPARK · CILJ');
}

export function bobMesh() {
  const g = new THREE.Group();
  const plava = lam(0x2f7fc1);
  const bijela = lam(0xf4f4f4);
  const trup = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 3.5), plava);
  trup.position.y = 0.2;
  g.add(trup);
  for (const s of [-1, 1]) {
    const bok = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 3.3), plava);
    bok.position.set(s * 0.5, 0.5, 0);
    g.add(bok);
    const pruga = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 3.3), bijela);
    pruga.position.set(s * 0.55, 0.55, 0);
    g.add(pruga);
    const sanjka = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 3.7), lam(0x5a6470));
    sanjka.position.set(s * 0.38, 0.03, 0);
    g.add(sanjka);
  }
  const nos = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.0, 10), plava);
  nos.rotation.x = Math.PI / 2;
  nos.scale.set(0.95, 1, 0.6);
  nos.position.set(0, 0.36, 2.2);
  g.add(nos);
  g.userData.razmakIgnore = true;
  return g;
}
export function daskaMesh() {
  const g = new THREE.Group();
  const d = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.5, 4, 12), lam(0x7a4ab0));
  d.rotation.x = Math.PI / 2;
  d.scale.set(1, 1, 0.12);
  d.position.y = 0.05;
  g.add(d);
  const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 1.3), lam(0xffc83d));
  p.position.y = 0.09;
  g.add(p);
  return g;
}

/** Hokejska oprema: golovi, pak, vratari i botovi. Vidi se samo dok traje utakmica. */
export function hokejOprema(napraviPsa) {
  const g = new THREE.Group();
  g.visible = false;
  const mreza = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  HOKEJ.gol.forEach((x, tim) => {
    const boja = lam(TIMOVI[tim].boja);
    const van = tim ? 1 : -1;
    for (const k of [-1, 1]) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8), boja);
      s.position.set(x, 0.7, HOKEJ.z + k * HOKEJ.pola);
      g.add(s);
      const bok = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), mreza);
      bok.position.set(x + van * 0.55, 0.7, HOKEJ.z + k * HOKEJ.pola);
      g.add(bok);
    }
    const precka = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, HOKEJ.pola * 2, 8), boja);
    precka.rotation.x = Math.PI / 2;
    precka.position.set(x, 1.4, HOKEJ.z);
    g.add(precka);
    const iza = new THREE.Mesh(new THREE.PlaneGeometry(HOKEJ.pola * 2, 1.4), mreza);
    iza.rotation.y = Math.PI / 2;
    iza.position.set(x + van * 1.1, 0.7, HOKEJ.z);
    g.add(iza);
    const crta = new THREE.Mesh(new THREE.PlaneGeometry(0.15, LED.z2 - LED.z1), new THREE.MeshBasicMaterial({ color: TIMOVI[tim].boja }));
    crta.rotation.x = -Math.PI / 2;
    crta.position.set(x, 0.07, HOKEJ.z);
    g.add(crta);
  });
  const pak = new THREE.Group();
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(HOKEJ.r, HOKEJ.r, 0.16, 18), lam(0x15181d));
  disk.position.y = 0.14;
  pak.add(disk);
  const sjaj = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 24), new THREE.MeshBasicMaterial({ color: 0xffc83d, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  sjaj.rotation.x = -Math.PI / 2;
  sjaj.position.y = 0.09;
  pak.add(sjaj);
  pak.userData.sjaj = sjaj;
  pak.position.set(HOKEJ.x, 0, HOKEJ.z);
  g.add(pak);
  const vratari = [0, 1].map((tim) => napraviPsa(tim));
  g.add(...vratari);
  const botovi = [[], []];
  g.userData.razmakIgnore = true;
  return {
    g, pak, vratari,
    bot(tim, i) {
      if (!botovi[tim][i]) {
        const p = napraviPsa(tim);
        p.visible = false;
        g.add(p);
        botovi[tim][i] = p;
      }
      return botovi[tim][i];
    },
    sakrij: (uzeti) => botovi.forEach((l, tim) => l.forEach((p, i) => { if (i >= uzeti[tim]) p.visible = false; })),
  };
}
/** Krug u boji momčadi ispod psa i hokejska palica uz njušku. */
export function krugTima(tim) {
  const g = new THREE.Group();
  const k = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 28), new THREE.MeshBasicMaterial({ color: TIMOVI[tim].boja, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
  k.rotation.x = -Math.PI / 2;
  k.position.y = 0.09;
  g.add(k);
  const od = new THREE.Vector3(-0.12, 0.92, 0.62);
  const dol = new THREE.Vector3(0.3, 0.1, 1.05);
  const drzak = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, od.distanceTo(dol), 6), lam(0xb0703a));
  drzak.position.copy(od).add(dol).multiplyScalar(0.5);
  drzak.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dol.clone().sub(od).normalize());
  g.add(drzak);
  const list = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.05), lam(TIMOVI[tim].boja));
  list.position.set(0.14, 0.1, 1.08);
  g.add(list);
  return g;
}
/** Oznaka figure na ledu: krug i ikona iznad njega. */
export function figuraMesh() {
  const g = new THREE.Group();
  const k = new THREE.Mesh(new THREE.RingGeometry(PLES.r - 0.35, PLES.r, 44), new THREE.MeshBasicMaterial({ color: 0xff7ab3, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  k.rotation.x = -Math.PI / 2;
  k.position.y = 0.1;
  g.add(k);
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.position.y = 2.3;
  s.scale.setScalar(1.3);
  g.add(s);
  g.visible = false;
  let zadnja = '';
  g.userData.postavi = (ikona) => {
    if (ikona === zadnja) return;
    zadnja = ikona;
    const c = cv.getContext('2d');
    c.clearRect(0, 0, 128, 128);
    c.fillStyle = '#23304a';
    c.beginPath();
    c.arc(64, 64, 62, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.font = 'bold 74px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(ikona, 64, 70);
    tex.needsUpdate = true;
  };
  g.userData.krug = k;
  return g;
}
