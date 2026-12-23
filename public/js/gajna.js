// Gajna: poplavni pašnjak uz Savu istočno od Broda. Pastirski stan, podolci, posavci i crne
// svinje, promatračnica Čardak, kanal s ustavom i bare koje se u questu ponovno napune.
// Oblik zemlje i mjesta su u krajevi-teren.js, likovi i zadaci u gajna-sadrzaj.js.
import * as THREE from 'three';
import { attachPhysics } from './physics.js';
import { makeWaterMaterial } from './water.js';
import { createHorse } from './likovi.js';
import { Graditelj, slucajni, zauzetaMjestaIz, lam } from './krajevi-alati.js';
import { busenGeo, cvijetGeo, raslinjeMat } from './prizori.js';
import { podolac, crnaSvinja, pticaBare } from './krajevi-zivotinje.js';
import {
  GJ, GJ_BOUNDS, GJ_SUHO, GJ_PUNO, GJ_SAVA, GJ_BARE, GJ_KANAL, GJ_MOL, GJ_MOSTIC, GJ_STAZE,
  gjMreza, gjTlo, naGjMolu, naGjMosticu, naStaziOd, distPolyline, glatko,
} from './krajevi-teren.js';
import { GJ_ZONES, GJ_SPAWN, GJ_NPCS, GJ_QUESTS, GJ_BONES, GJ_PLOCE, GJ_KOTACI, GJ_GNIJEZDO } from './gajna-sadrzaj.js';
import { KRAJSKI_LIKOVI } from './krajska-podaci.js';
import { KN_QUESTS } from './knjiga-sadrzaj.js';

const USTAVA_Z = -64.4;
const B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const C = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);

export function createGajnaWorld(scene) {
  const G = new Graditelj(scene, 'gajna', gjTlo);
  const { root, colliders, roads, updaters } = G;
  const rnd = slucajni(1990);
  const drvo = lam(0x7a5c3c);
  const staro = lam(0x8f8676);
  const tamno = lam(0x4f3b28);

  // ---------------- tlo i staze
  const trava = [new THREE.Color(0x86a848), new THREE.Color(0x9db858), new THREE.Color(0x6f9440)];
  const blato = new THREE.Color(0x7d6a4a);
  const pijesak = new THREE.Color(0xc2ab7c);
  const c = new THREE.Color();
  G.teren(gjMreza, (x, z, h) => {
    const n = 0.5 + 0.5 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * Math.cos(z * 0.09);
    c.copy(trava[0]).lerp(trava[n > 0.5 ? 1 : 2], Math.abs(n - 0.5) * 1.6);
    c.lerp(blato, 1 - glatko(-0.35, 0.22, h));
    if (z > 76 && z < 140) c.lerp(pijesak, glatko(76, 80, z) * 0.8);
    return c;
  }, 'teren-gajna');
  G.staze(GJ_STAZE, { preskoci: (x, z) => naGjMolu(x, z) || naGjMosticu(x, z) });

  // ---------------- voda: Sava, zaustavljena voda iza ustave i bare
  const ravnina = (x1, z1, x2, z2, y, opts) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1, Math.ceil((x2 - x1) / 8), Math.ceil((z2 - z1) / 8)).rotateX(-Math.PI / 2), makeWaterMaterial(opts));
    o.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    o.name = 'voda';
    root.add(o);
    return o;
  };
  ravnina(-170, 78, 170, 150, GJ_SAVA, { shallow: 0x5f9088, deep: 0x3a6a6a, flow: [0.6, 0.02] });
  ravnina(-68, -78, -52, USTAVA_Z, GJ_PUNO, { flow: [0.02, 0.3], foam: 0.4 });
  const bara = ravnina(-68, USTAVA_Z, 110, 30, GJ_SUHO, { shallow: 0x5a9488, deep: 0x2f6660, flow: [0.12, 0.04], foam: 0.4 });
  let razina = GJ_SUHO;
  let cilj = GJ_SUHO;

  // ---------------- skela i mol
  {
    const g = new THREE.Group();
    root.add(g);
    const dz = GJ_MOL.z2 - GJ_MOL.z1;
    const cx = (GJ_MOL.x1 + GJ_MOL.x2) / 2;
    const n = Math.round(dz / 0.5);
    for (let i = 0; i < n; i++) G.dio(g, B(6, 0.12, 0.44), i % 3 ? staro : drvo, cx, GJ_MOL.y - 0.06, GJ_MOL.z1 + (i + 0.5) * 0.5);
    for (const sx of [GJ_MOL.x1 + 0.2, GJ_MOL.x2 - 0.2]) for (let z = GJ_MOL.z1 + 0.5; z <= GJ_MOL.z2; z += 4) G.dio(g, C(0.16, 0.18, 4.6), tamno, sx, -0.7, z);
    // splav na užetu
    const s = new THREE.Group();
    s.position.set(cx, 0.5, GJ_MOL.z2 + 2.6);
    root.add(s);
    for (let i = 0; i < 9; i++) G.dio(s, B(7, 0.16, 0.5), i % 2 ? drvo : staro, 0, 0, -2 + i * 0.52);
    for (const z of [-1.6, 1.8]) G.dio(s, C(0.4, 0.4, 7.4), tamno, 0, -0.45, z, 0, 0, Math.PI / 2);
    for (const x of [-3.3, 3.3]) {
      G.dio(s, B(0.1, 0.9, 0.1), tamno, x, 0.5, -1.9);
      G.dio(s, B(0.1, 0.9, 0.1), tamno, x, 0.5, 2);
      G.dio(s, B(0.08, 0.08, 4), tamno, x, 0.92, 0);
    }
    updaters.push((dt, t) => { s.position.y = 0.5 + Math.sin(t * 0.9) * 0.05; s.rotation.z = Math.sin(t * 0.7) * 0.012; });
    G.box(cx, GJ_MOL.z2 + 2.6, 7, 4.6, 0, 0.6, { base: 0, top: true });
    G.dio(root, C(0.03, 0.03, 150, 5), 0x3a342c, cx, 2.6, GJ_MOL.z2 + 5, 0, 0, Math.PI / 2);
    G.natpis(['SKELA', 'Poloj'], -89.5, 76, 0.5, { bg: '#2f4a5a', color: '#ffffff' });
  }

  // ---------------- pastirski stan: kuća, đeram, sjenik i rodino gnijezdo
  G.kuca(-58, 29, 0, { zid: 0xe4d6b8, krov: 0xb39a5c });
  {
    const g = G.skupina(-50, 53.5);
    G.dio(g, C(0.95, 1, 0.9, 14), 0x9a9486, 0, 0.45, 0);
    G.dio(g, C(0.75, 0.75, 0.06, 14), 0x1d3a40, 0, 0.9, 0);
    G.krug(-50, 53.5, 1, 0.9);
    const s = G.skupina(-46, 53.5);
    for (const z of [-0.18, 0.18]) G.dio(s, B(0.16, 4.4, 0.12), drvo, 0, 2.2, z);
    const poluga = new THREE.Group();
    poluga.position.y = 4.1;
    s.add(poluga);
    G.dio(poluga, C(0.07, 0.11, 8.4, 7), drvo, 0, 0, 0, 0, 0, Math.PI / 2);
    G.dio(poluga, B(0.6, 0.5, 0.4), tamno, 3.9, -0.1, 0);
    poluga.rotation.z = 0.12;
    G.dio(s, C(0.02, 0.02, 2.6, 5), tamno, -4, 2.35, 0);
    G.dio(s, C(0.2, 0.16, 0.34, 9), drvo, -4, 1.1, 0);
    G.krug(-46, 53.5, 0.35, 4.4);
    for (const [x, z, r] of [[-66, 41, 1.7], [-69.5, 45, 1.4]]) {
      const k = G.skupina(x, z);
      G.dio(k, new THREE.ConeGeometry(r, r * 1.7, 12), 0xd2b25a, 0, r * 0.85 + 0.5, 0);
      G.dio(k, C(r, r * 0.9, 0.6, 12), 0xc2a24c, 0, 0.3, 0);
      G.krug(x, z, r, r * 2);
    }
  }
  const rode = new THREE.Group();
  {
    const g = G.skupina(GJ_GNIJEZDO.x, GJ_GNIJEZDO.z);
    G.dio(g, C(0.15, 0.2, 6.2, 9), staro, 0, 3.1, 0);
    G.dio(g, C(0.85, 0.6, 0.45, 12), 0x8a6e48, 0, 6.4, 0);
    G.krug(GJ_GNIJEZDO.x, GJ_GNIJEZDO.z, 0.22, 6);
    rode.position.set(0, 6.6, 0);
    g.add(rode);
    [[-0.2, 0.1, 0.4], [0.3, -0.15, -0.8]].forEach(([x, z, ry], i) => {
      const r = pticaBare('roda', i * 2);
      r.position.set(x, 0, z);
      r.rotation.y = ry;
      rode.add(r);
      updaters.push((dt, t) => rode.visible && r.userData.update(dt, t));
    });
    rode.visible = false;
  }

  // ---------------- stoka
  const postavi = (o, x, z, ry, r, h) => {
    o.position.set(x, gjTlo(x, z), z);
    o.rotation.y = ry;
    root.add(o);
    if (r) G.krug(x, z, r, h, { kind: 'zivotinja' });
    if (o.userData.update) updaters.push(o.userData.update);
    return o;
  };
  [[4, 44, 0.6], [12, 50, 2.1], [-3, 56, -0.7], [20, 57, 1.4], [10, 36.5, -1.8], [23, 47, 3], [2, 63, 0.2], [13, 63, -2.4]].forEach(([x, z, ry], i) => {
    postavi(podolac({ boja: [0xb9b6ae, 0xa5a29b, 0xc9c6bd][i % 3], zvono: i === 0, mjera: i === 6 ? 0.6 : 1, faza: i * 1.3 }), x, z, ry, i === 6 ? 0.6 : 0.95, 1.7);
  });
  [[66, 35.2, 0x7a4e2c, 0x2b1c12, 1.6], [74, 50.4, 0x9a6a3c, 0xe4d2a8, -1.5], [62, 54.9, 0x3f2c20, 0x1b130e, 1.4], [84, 44, 0x8a5a34, 0x2b1c12, 0.4]].forEach(([x, z, body, mane, ry]) => {
    const k = createHorse({ look: { body, mane, muzzle: 0xb89a80 } });
    k.scale.set(1.08, 0.98, 1);
    postavi(k, x, z, ry, 0.9, 2);
  });
  [[-93, -5, 0.5, 1], [-90, -9, 2.4, 1.05], [-84.5, -13, -1, 0.95], [-95, -11, -2, 1], [-86, -6, 1.2, 0.5], [-87.6, -4.6, 0.3, 0.5], [-91, -13.5, 3, 0.55]].forEach(([x, z, ry, mjera], i) => {
    postavi(crnaSvinja({ mjera, faza: i }), x, z, ry, 0.5 * mjera, 0.9 * mjera);
  });

  // ---------------- Čardak: promatračnica na koju se pas popne
  {
    const { x, z } = GJ.cardak;
    const y = gjTlo(x, z);
    const g = G.skupina(x, z);
    const vis = 3.6;
    for (const sx of [-2.2, 2.2]) for (const sz of [-2.2, 2.2]) {
      G.dio(g, C(0.16, 0.2, 6.6, 8), drvo, sx, 3.3, sz);
      G.krug(x + sx, z + sz, 0.2, 6.4);
    }
    for (let i = 0; i < 10; i++) G.dio(g, B(5, 0.14, 0.46), i % 2 ? staro : drvo, 0, vis - 0.07, -2.25 + i * 0.5);
    G.box(x, z, 5, 5, 0, vis, { top: true, kind: 'pod' }).under = y + vis - 0.2;
    // ograda na platformi (otvor je prema stubama)
    for (const [ox, oz, w, d] of [[-2.4, 0, 0.12, 5], [0, -2.4, 5, 0.12], [0, 2.4, 5, 0.12], [2.4, -1.75, 0.12, 1.5], [2.4, 1.75, 0.12, 1.5]]) {
      for (const h of [0.45, 0.9]) G.dio(g, B(w, 0.1, d), drvo, ox, vis + h, oz);
      G.box(x + ox, z + oz, w + 0.1, d, 0, vis + 1, { kind: 'pod' }).under = y + vis - 0.2;
    }
    G.dio(g, new THREE.ConeGeometry(4.2, 1.9, 4), 0xb39a5c, 0, 7.4, 0, 0, Math.PI / 4);
    for (let i = 0; i < 12; i++) {
      const h = 0.3 * (i + 1);
      G.dio(g, B(0.52, 0.12, 1.9), i % 2 ? staro : drvo, 8.25 - i * 0.5, h - 0.06, 0);
      G.box(x + 8.25 - i * 0.5, z, 0.5, 1.9, 0, h, { base: y, top: true, kind: 'stube' });
    }
    for (const sz of [-0.95, 0.95]) G.dio(g, B(6.9, 0.18, 0.1), tamno, 5.5, 1.75, sz, 0, 0, -Math.atan2(3.3, 5.5));
    G.natpis('ČARDAK', 16.5, 8.6, 0.4);
  }

  // ---------------- mostić preko kanala
  {
    const M = GJ_MOSTIC;
    const g = new THREE.Group();
    g.position.set(M.x, M.y, M.z);
    root.add(g);
    for (let i = 0; i < 24; i++) G.dio(g, B(M.w, 0.1, 0.46), i % 3 ? staro : drvo, 0, -0.05, -M.d / 2 + 0.25 + i * 0.5);
    for (const sx of [-1.3, 1.3]) {
      G.dio(g, B(0.1, 0.1, 7), drvo, sx, 0.75, 0);
      for (const z of [-3.4, 0, 3.4]) G.dio(g, B(0.12, 1.9, 0.12), drvo, sx, -0.1, z);
    }
  }

  // ---------------- ustava s trima kotačima
  const zapornica = new THREE.Group();
  const kotaci = [];
  {
    const g = new THREE.Group();
    g.position.set(GJ.ustava.x, 0, USTAVA_Z);
    root.add(g);
    const beton = lam(0xa7a59c);
    for (const sx of [-4.6, 4.6]) G.dio(g, B(4.4, 3, 0.9), beton, sx, 0.1, 0);
    G.dio(g, B(13.6, 0.24, 1), beton, 0, 1.72, 0);
    G.dio(zapornica, B(4.8, 1.7, 0.2), 0x5a6a72, 0, 0.05, 0);
    for (const y of [-0.4, 0.4]) G.dio(zapornica, B(4.8, 0.12, 0.3), 0x3f4c52, 0, y, 0);
    g.add(zapornica);
    GJ_KOTACI.forEach((k) => {
      const w = new THREE.Group();
      w.position.set(k.x - GJ.ustava.x, 1.75, 0.78);
      G.dio(w, new THREE.TorusGeometry(0.62, 0.09, 8, 22), k.boja);
      for (let i = 0; i < 3; i++) G.dio(w, B(1.2, 0.09, 0.08), k.boja, 0, 0, 0, 0, 0, (i * Math.PI) / 3);
      g.add(w);
      G.dio(g, B(0.2, 0.2, 0.5), 0x3f4c52, k.x - GJ.ustava.x, 1.75, 0.6);
      kotaci.push(w);
    });
    G.box(GJ.ustava.x, USTAVA_Z, 13.6, 1, 0, 1.9, { base: 0 });
    // cijev kroz nasip
    G.dio(root, C(1, 1, 5, 16), beton, -60, 0.1, -78, Math.PI / 2);
  }

  // ---------------- ptičja sjenica i nasukana lađa
  {
    const { x, z } = GJ.sjenica;
    const g = G.skupina(x, z, -0.2);
    for (const sx of [-2.4, 2.4]) for (const sz of [-1.2, 1.2]) G.dio(g, B(0.14, 2.5, 0.14), tamno, sx, 1.25, sz);
    G.dio(g, B(5, 0.9, 0.1), staro, 0, 0.45, 1.2);
    G.dio(g, B(5, 0.7, 0.1), staro, 0, 2.05, 1.2);
    for (const sx of [-2.4, 2.4]) G.dio(g, B(0.1, 2.3, 2.4), staro, sx, 1.15, 0);
    G.dio(g, B(5.6, 0.14, 3.2), 0xb39a5c, 0, 2.6, 0, 0.1);
    G.box(x, z, 5, 2.6, -0.2, 2.6);
    G.natpis('PTIČJA SJENICA', 70, -52, 0.3, { bg: '#3f5a3a', color: '#ffffff' });
  }
  {
    const { x, z } = GJ.ladja;
    const g = G.skupina(x, z, 0, 0.1);
    const v = [];
    const idx = [];
    const N = 20;
    const M = 8;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * 2 - 1;
      const w = 1.9 * (1 - Math.abs(t) ** 3);
      const dno = 0.7 * Math.abs(t) ** 3;
      for (let k = 0; k <= M; k++) {
        const a = (k / M) * Math.PI;
        v.push(t * 6.4, dno + (1.6 + 0.5 * t * t - dno) * (1 - Math.sin(a) ** 0.7), Math.cos(a) * w);
        if (i && k) {
          const q = i * (M + 1) + k;
          idx.push(q, q - 1, q - M - 1, q - 1, q - M - 2, q - M - 1);
        }
      }
    }
    const trup = new THREE.BufferGeometry();
    trup.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    trup.setIndex(idx);
    trup.computeVertexNormals();
    G.dio(g, trup, new THREE.MeshLambertMaterial({ color: 0x6b4c30, side: THREE.DoubleSide }));
    for (const tx of [-4, -2, 0, 2, 4]) G.dio(g, B(0.16, 0.14, 3.2), tamno, tx, 1.5, 0);
    G.dio(g, C(0.1, 0.15, 4.4, 8), drvo, -1, 2.6, 0, 0, 0, 0.35);
    g.rotation.x = 0.16;
    G.box(x, z, 12.6, 4, 0, 2);
  }

  // ---------------- ptice koje se vrate s vodom
  const ptice = new THREE.Group();
  root.add(ptice);
  [['roda', -42.6, -19, 2.4], ['bijela', -9.4, -42, -2], ['siva', 47.4, -23, 0.6], ['zlicarka', 75.4, 7.2, 1.8], ['patka', 93.2, 24.6, 3],
    ['bijela', -30, -45.5, 0.4], ['patka', 34, -9, 2], ['siva', 62, -34, -2.6], ['roda', 78, 18, 1]].forEach(([vrsta, x, z, ry], i) => {
    const p = pticaBare(vrsta, i * 1.7);
    p.position.set(x, gjTlo(x, z), z);
    p.rotation.y = ry;
    ptice.add(p);
    updaters.push((dt, t) => ptice.visible && p.userData.update(dt, t));
  });
  ptice.visible = false;

  // ---------------- ploče
  for (const p of GJ_PLOCE) {
    // čita se s mjesta metar ispred ploče
    G.natpis(p.natpis, p.x - Math.sin(p.ry) * 1.3, p.z - Math.cos(p.ry) * 1.3, p.ry, { bg: '#3f5a3a', color: '#ffffff' });
  }

  // ---------------- raslinje
  const slobodno = zauzetaMjestaIz('gajna', [...GJ_NPCS, ...KRAJSKI_LIKOVI], [...GJ_QUESTS, ...KN_QUESTS], [...GJ_BONES, ...GJ_PLOCE, GJ_SPAWN, GJ_GNIJEZDO]);
  const naVodi = (x, z, pad) => GJ_BARE.some((b) => Math.hypot((x - b.x) / (b.rx + pad), (z - b.z) / (b.rz + pad)) < 1.25) || distPolyline(GJ_KANAL, x, z) < 4 + pad;
  const gradjevine = [[-58, 29, 9], [10, 4, 12], [-60, -65, 10], [80, -52, 7], [88, 74, 10], [-50, 53, 8], [-66, 42, 6], [-84, 84, 10]];
  const okoGradnje = (x, z) => gradjevine.some(([a, b, r]) => Math.hypot(a - x, b - z) < r);
  const stabla = [];
  const sadi = (x, z, s, mm, razmak = 4.4) => {
    if (!slobodno(x, z, 4.6) || naVodi(x, z, 1.5) || okoGradnje(x, z) || naStaziOd(GJ_STAZE, x, z, 2.6)) return;
    if (stabla.some((t) => Math.hypot(t.x - x, t.z - z) < razmak)) return;
    stabla.push({ x, z, s, m: mm, r: rnd() * 6, vani: z > 130 });
  };
  for (let i = 0; i < 150; i++) sadi(-112 + rnd() * 42, -34 + rnd() * 48, 1.15 + rnd() * 0.6, 0, 5.4); // hrastik
  for (let i = 0; i < 90; i++) sadi(-114 + rnd() * 228, 70 + rnd() * 7, 0.8 + rnd() * 0.4, 1, 9); // vrbe uz Savu
  for (let i = 0; i < 160; i++) sadi(-112 + rnd() * 224, -74 + rnd() * 140, 0.75 + rnd() * 0.5, i % 2, 17); // samci na pašnjaku
  for (let i = 0; i < 120; i++) sadi(-160 + rnd() * 320, 147 + rnd() * 18, 1 + rnd() * 0.7, i % 2, 6);
  G.suma(stabla, [0x5f8238, 0x86a45a]);

  const busen = [];
  for (let i = 0; i < 2600; i++) {
    const x = -114 + rnd() * 228;
    const z = -76 + rnd() * 153;
    if (naVodi(x, z, 0) || naStaziOd(GJ_STAZE, x, z, 0.3) || naGjMolu(x, z)) continue;
    busen.push({ x, z, s: 0.6 + rnd() * 0.8, r: rnd() * 6 });
  }
  const naTlu = (dy) => (p, d) => {
    d.position.y = gjTlo(p.x, p.z) + dy * p.s;
    d.rotation.y = p.r;
    d.scale.setScalar(p.s);
  };
  G.mnogo(busenGeo(), raslinjeMat(), busen, naTlu(0), false);
  const cvijece = [[], [], []];
  for (let i = 0; i < 480; i++) {
    const x = -112 + rnd() * 224;
    const z = -70 + rnd() * 142;
    if (naVodi(x, z, 0) || naStaziOd(GJ_STAZE, x, z, 0.4)) continue;
    cvijece[i % 3].push({ x, z, s: 0.8 + rnd() * 0.5, r: 0 });
  }
  cvijece.forEach((l, i) => G.mnogo(cvijetGeo(...[[0xffffff], [0xf7d24a, 0xd98a1e], [0xb070c8, 0xf4e08a]][i]), raslinjeMat(), l, naTlu(0), false));
  const trska = [];
  for (const b of GJ_BARE) for (let i = 0; i < 130; i++) {
    const a = rnd() * 6.283;
    const k = 1.02 + rnd() * 0.22;
    const x = b.x + Math.cos(a) * b.rx * k;
    const z = b.z + Math.sin(a) * b.rz * k;
    if (slobodno(x, z, 1.8) && !naStaziOd(GJ_STAZE, x, z, 0.8) && !naGjMosticu(x, z)) trska.push({ x, z, s: 0.8 + rnd() * 0.5, r: rnd() * 6 });
  }
  G.mnogo(C(0.03, 0.05, 1.7, 5), 0x9aa85a, trska, naTlu(0.8), false);
  G.mnogo(C(0.06, 0.06, 0.3, 6), 0x6a4a2c, trska.filter((t, i) => i % 2 === 0), naTlu(1.65), false);

  // ---------------- javne funkcije
  const razinaNa = (x, z) => (z > 76 ? GJ_SAVA : z < USTAVA_Z ? GJ_PUNO : razina);
  const isWater = (x, z) => !naGjMolu(x, z) && gjTlo(x, z) < (z > 76 ? GJ_SAVA : z < USTAVA_Z ? GJ_PUNO : cilj) - 0.45;
  function zoneAt(x, z) {
    return GJ_ZONES.find(({ rect: [x1, z1, x2, z2] }) => x >= x1 && x <= x2 && z >= z1 && z <= z2) || GJ_ZONES[GJ_ZONES.length - 1];
  }

  return attachPhysics({
    id: 'gajna',
    hilly: true,
    root,
    colliders,
    roads,
    groundHeight: gjTlo,
    navCost: (x, z) => (naStaziOd(GJ_STAZE, x, z, 0.6) ? 1 : 1.8),
    isWater,
    zoneAt,
    zones: GJ_ZONES,
    update(dt, t) {
      for (const fn of updaters) fn(dt, t);
      if (razina !== cilj) {
        razina += Math.sign(cilj - razina) * Math.min(Math.abs(cilj - razina), dt * 0.25);
        bara.position.y = razina;
        const k = (razina - GJ_SUHO) / (GJ_PUNO - GJ_SUHO);
        zapornica.position.y = k * 1.1;
        kotaci.forEach((w) => { w.rotation.z = k * 9; });
      }
    },
    spawn: GJ_SPAWN,
    bounds: { ...GJ_BOUNDS },
    fog: { color: 0xdbe6d8, near: 80, far: 280 },
    waterY: GJ_SAVA - 0.4,
    swimYAt: (x, z) => razinaNa(x, z) - 0.45,
    waterSurfaceAt: razinaNa,
    map: { ponds: GJ_BARE.map((b) => ({ x: b.x, z: b.z, r: (b.rx + b.rz) / 2 })), water: [{ x1: -116, z1: 82, x2: 116, z2: 96 }], bg: '#6f8f45' },
    name: 'Gajna',
    /** Voda s Dilja u barama (nakon questa). Odmah = bez polaganog dizanja (pri ulasku u svijet). */
    setVoda(on, odmah = false) {
      cilj = on ? GJ_PUNO : GJ_SUHO;
      ptice.visible = !!on;
      rode.visible = !!on;
      if (odmah) {
        razina = cilj;
        bara.position.y = razina;
        zapornica.position.y = on ? 1.1 : 0;
      }
    },
  });
}
