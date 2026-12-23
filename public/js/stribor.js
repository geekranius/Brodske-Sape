// Šuma Striborova: svijet iz knjige. Sumrak, svijetleće gljive, rijeka Zlovoda s dva mosta,
// bakina koliba, Zlatna polja, Striborov hrast, Vjestova krčevina, Palunkova uvala, Kamenita
// visoravan i ruševine Legen-grada. Zemlja i mjesta su u krajevi-teren.js, sadržaj u stribor-sadrzaj.js.
import * as THREE from 'three';
import { attachPhysics } from './physics.js';
import { makeWaterMaterial } from './water.js';
import { Graditelj, slucajni, zauzetaMjestaIz, lam } from './krajevi-alati.js';
import { busenGeo, cvijetGeo, klasGeo, raslinjeMat } from './prizori.js';
import { ST, ST_BOUNDS, ST_VODA, ST_MOSTOVI, ST_STAZE, ST_RIJEKA, stMreza, stTlo, naStMostu, naStaziOd, distPolyline, glatko } from './krajevi-teren.js';
import { ST_ZONES, ST_SPAWN, ST_IZLAZ, ST_OGNJISTE, ST_OGANJ, ST_NPCS, ST_QUESTS, ST_BONES } from './stribor-sadrzaj.js';
import { KRAJSKI_LIKOVI } from './krajska-podaci.js';
import { KN_QUESTS } from './knjiga-sadrzaj.js';
import { dodajNovaMjesta } from './stribor-nove.js';

const B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const C = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const sjaj = (boja, e = boja) => new THREE.MeshLambertMaterial({ color: boja, emissive: e });

/** Otvorena knjiga koja svijetli: ulaz (Brod) i izlaz (Šuma Striborova). Vraća skupinu za animaciju. */
export function otvorenaKnjiga(dio, g, mjera = 1) {
  const k = new THREE.Group();
  g.add(k);
  k.scale.setScalar(mjera);
  for (const s of [-1, 1]) {
    dio(k, B(0.95, 0.08, 1.25), 0x7a2f3a, s * 0.48, 0, 0, 0, 0, s * 0.22);
    dio(k, B(0.88, 0.1, 1.15), sjaj(0xfff4d8, 0x6a5a30), s * 0.46, 0.08, 0, 0, 0, s * 0.22);
    for (let i = 0; i < 5; i++) dio(k, B(0.6, 0.012, 0.045), 0x5a4a3a, s * 0.46, 0.14, -0.4 + i * 0.2, 0, 0, s * 0.22);
  }
  return k;
}

export function createStriborWorld(scene) {
  const G = new Graditelj(scene, 'stribor', stTlo);
  const { root, colliders, roads, updaters } = G;
  const rnd = slucajni(1916);
  const drvo = lam(0x6b5138);
  const tamno = lam(0x43321f);
  const kamen = lam(0x9a96a4);
  const kamenT = lam(0x7c7888);

  // ---------------- tlo
  const c = new THREE.Color();
  const T = { trava: new THREE.Color(0x4f8058), mah: new THREE.Color(0x3a6a58), zlato: new THREE.Color(0xc2a04a), kamen: new THREE.Color(0x8c8898), pijesak: new THREE.Color(0xa89a7a), ljub: new THREE.Color(0x6a6a90) };
  const blizu = (p, r1, r2, x, z) => 1 - glatko(r1, r2, Math.hypot(x - p.x, z - p.z));
  G.teren(stMreza, (x, z, h) => {
    const n = 0.5 + 0.5 * Math.sin(x * 0.12 + Math.sin(z * 0.08) * 2) * Math.cos(z * 0.1);
    c.copy(T.trava).lerp(T.mah, n);
    c.lerp(T.ljub, Math.max(0, n - 0.7) * 0.9);
    c.lerp(T.zlato, blizu(ST.polja, 13, 21, x, z) * 0.75);
    c.lerp(T.kamen, Math.max(blizu(ST.zdenac, 8, 17, x, z), blizu(ST.legen, 14, 24, x, z)) * 0.85);
    c.lerp(T.pijesak, (1 - glatko(0, 0.7, h)) * 0.85);
    return c;
  }, 'teren-stribor');
  G.staze(ST_STAZE, { osnova: '#a8926e', tocke: ['rgba(120,100,80,0.5)', 'rgba(210,195,160,0.45)'], preskoci: (x, z) => !!naStMostu(x, z) });

  // ---------------- voda
  const voda = (geo, x, y, z, opts) => {
    const o = new THREE.Mesh(geo.rotateX(-Math.PI / 2), makeWaterMaterial(opts));
    o.position.set(x, y, z);
    o.name = 'voda';
    root.add(o);
    return o;
  };
  voda(new THREE.PlaneGeometry(340, 78, 42, 10), 0, ST_VODA, 9, { shallow: 0x5a8fb0, deep: 0x2f4f80, flow: [0.5, 0.05], foam: 0.7 });
  const poplava = voda(new THREE.CircleGeometry(9.5, 36), 47, stTlo(47, 53) + 0.1, 53, { shallow: 0x6a9ab0, deep: 0x4a7a98, opacity: 0.72, flow: [0.1, 0.1], foam: 0.3 });
  poplava.userData.razmakIgnore = true;

  // ---------------- knjiga (izlaz) na rubu šume
  {
    const g = G.skupina(ST_IZLAZ.x, ST_IZLAZ.z + 2);
    G.dio(g, C(0.75, 0.95, 0.9, 8), kamen, 0, 0.45, 0);
    const k = otvorenaKnjiga((...a) => G.dio(...a), g, 1.35);
    k.position.y = 1.15;
    k.rotation.x = 0.25;
    G.krug(ST_IZLAZ.x, ST_IZLAZ.z + 2, 1, 1.4);
    updaters.push((dt, t) => { k.position.y = 1.2 + Math.sin(t * 1.3) * 0.08; });
    // kameni luk iza knjige
    for (const s of [-1, 1]) G.dio(g, B(0.7, 4, 0.7), kamenT, s * 2.4, 2, 2);
    G.dio(g, B(6, 0.7, 0.8), kamenT, 0, 4.2, 2);
    for (const s of [-1, 1]) G.box(ST_IZLAZ.x + s * 2.4, ST_IZLAZ.z + 4, 0.8, 0.8, 0, 4);
    G.natpis('ŠUMA STRIBOROVA', -5.2, 77, 0.5, { bg: '#2f2a4a', color: '#ffe9b0' });
  }

  // ---------------- mostovi
  for (const m of ST_MOSTOVI) {
    const g = new THREE.Group();
    g.position.set(m.x, m.y, m.z);
    root.add(g);
    const n = Math.round(m.d / 0.5);
    for (let i = 0; i < n; i++) G.dio(g, B(m.w, 0.12, 0.46), i % 3 ? drvo : lam(0x7f6446), 0, -0.06, -m.d / 2 + (i + 0.5) * 0.5);
    for (const s of [-1, 1]) {
      const ox = s * (m.w / 2 - 0.05);
      for (let z = -m.d / 2 + 0.6; z <= m.d / 2; z += 2.6) G.dio(g, B(0.16, 3.2, 0.16), tamno, ox, -0.6, z);
      G.dio(g, B(0.12, 0.12, m.d - 0.6), tamno, ox, 0.85, 0);
    }
  }

  // ---------------- vatre
  const plamen = (g, y, s) => {
    const f = new THREE.Group();
    f.position.y = y;
    [[0xff7a1a, 0.42, 1.2], [0xffb02a, 0.28, 0.9], [0xfff0a0, 0.15, 0.55]].forEach(([b, r, h]) => G.dio(f, new THREE.ConeGeometry(r * s, h * s, 8), new THREE.MeshBasicMaterial({ color: b }), 0, (h * s) / 2, 0));
    g.add(f);
    updaters.push((dt, t) => { if (f.visible) f.scale.set(1 + Math.sin(t * 9) * 0.08, 1 + Math.sin(t * 13 + 1) * 0.14, 1 + Math.cos(t * 8) * 0.08); });
    return f;
  };
  const vatriste = (p, r, n) => {
    const g = G.skupina(p.x, p.z);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283;
      G.dio(g, new THREE.DodecahedronGeometry(0.26), kamenT, Math.cos(a) * r, 0.14, Math.sin(a) * r, a, a);
    }
    for (let i = 0; i < 4; i++) G.dio(g, C(0.09, 0.09, r * 1.7, 6), tamno, 0, 0.18 + i * 0.05, 0, Math.PI / 2, (i * Math.PI) / 4);
    G.krug(p.x, p.z, r + 0.15, 0.9);
    return g;
  };
  plamen(vatriste(ST_OGNJISTE, 0.75, 9), 0.2, 1);
  const oganj = plamen(vatriste(ST_OGANJ, 1.1, 12), 0.25, 2);
  oganj.visible = false;

  // ---------------- bakina koliba
  G.kuca(-46, 54, 0, { w: 9, d: 6, h: 2.7, zid: 0xe2d2b4, krov: 0x9a7a44 });
  {
    const g = G.skupina(-54.5, 60.5, 0.5);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) G.dio(g, C(0.2, 0.2, 1.7, 8), drvo, (i - (3 - r) / 2) * 0.42, 0.2 + r * 0.36, 0, Math.PI / 2);
    G.box(-54.5, 60.5, 1.8, 1.8, 0.5, 1.2);
  }

  // ---------------- Striborov hrast s dvorom u deblu
  {
    const { x, z } = ST.hrast;
    const g = G.skupina(x, z);
    G.dio(g, new THREE.CylinderGeometry(2.3, 3.5, 13, 14), 0x5a4632, 0, 6.3, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283 + 0.4;
      const k = G.dio(g, new THREE.ConeGeometry(0.9, 3.4, 7), 0x4f3d2b, Math.cos(a) * 3.3, 0.5, Math.sin(a) * 3.3);
      k.rotation.set(Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      const k = G.dio(g, C(0.35, 0.8, 7, 8), 0x5a4632, Math.cos(a) * 3.3, 13, Math.sin(a) * 3.3);
      k.rotation.set(Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95);
      G.dio(g, new THREE.IcosahedronGeometry(4.6, 1), i % 2 ? 0x4f8a4c : 0x5f9a50, Math.cos(a) * 6.4, 16.5 + (i % 3), Math.sin(a) * 6.4);
    }
    G.dio(g, new THREE.IcosahedronGeometry(5.6, 1), 0x5a9450, 0, 20.5, 0);
    // vrata i sedam zlatnih prozora
    const zlato = sjaj(0xffd66a, 0xa87a1a);
    G.dio(g, B(1.5, 2.4, 0.3), 0x3a2716, 0, 1.3, 3.3);
    G.dio(g, new THREE.TorusGeometry(0.85, 0.12, 8, 16, Math.PI), zlato, 0, 2.5, 3.36);
    [[-1.1, 4.2], [1.1, 4.2], [0, 5.4], [-1, 6.8], [1, 6.8], [0, 8.2], [0, 9.8]].forEach(([wx, wy]) => {
      const rr = 3.5 - (wy / 13) * 1.2;
      const a = wx / rr;
      G.dio(g, C(0.3, 0.3, 0.14, 12), zlato, Math.sin(a) * rr, wy, Math.cos(a) * rr, Math.PI / 2, 0, -a);
    });
    G.krug(x, z, 3.7, 13);
  }

  // ---------------- Vjestova krčevina
  {
    const s = G.kuca(-45, -31.5, 0, { w: 6, d: 4.4, h: 2.3, zid: 0x7a5f42, krov: 0x5f6a3a, dimnjak: false });
    s.name = 'vjestova-koliba';
    for (const [x, z, ry] of [[-47.5, -22, 1.4], [-41, -25.4, 0.7]]) {
      const g = G.skupina(x, z, ry);
      G.dio(g, C(0.28, 0.28, 2.2, 9), drvo, 0, 0.3, 0, 0, 0, Math.PI / 2);
      G.box(x, z, 2.2, 0.6, ry, 0.58, { top: true });
    }
    for (const [x, z] of [[-34, -13], [-52, -12], [-57, -22], [-31, -25]]) {
      const g = G.skupina(x, z);
      G.dio(g, C(0.45, 0.55, 0.6, 10), drvo, 0, 0.3, 0);
      G.dio(g, C(0.4, 0.4, 0.03, 10), 0xd2b284, 0, 0.61, 0);
      G.krug(x, z, 0.5, 0.6, { top: true });
    }
  }

  // ---------------- Palunkova uvala: barka i mol
  {
    const g = G.skupina(-69, -9.5, 0.2);
    G.dio(g, B(3.4, 0.14, 0.1), tamno, 0, 1.5, 0);
    for (const s of [-1.6, 1.6]) G.dio(g, C(0.07, 0.09, 1.6, 6), tamno, s, 0.8, 0);
    G.dio(g, new THREE.PlaneGeometry(3, 1.2, 1, 1), new THREE.MeshLambertMaterial({ color: 0xd8d0b8, transparent: true, opacity: 0.5, side: THREE.DoubleSide }), 0, 0.9, 0);
    G.box(-69, -9.5, 3.4, 0.3, 0.2, 1.5);
    const b = new THREE.Group();
    b.position.set(-76, 0.1, 2);
    b.rotation.y = 0.7;
    root.add(b);
    G.dio(b, new THREE.SphereGeometry(1, 14, 8, 0, 6.283, Math.PI / 2, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x4a7a9a, side: THREE.DoubleSide }), 0, 0.35, 0, 0, 0, 0).scale.set(0.85, 0.7, 2.1);
    G.dio(b, B(1.5, 0.08, 0.35), drvo, 0, 0.25, 0.3);
    updaters.push((dt, t) => { b.position.y = 0.1 + Math.sin(t * 1.1) * 0.06; b.rotation.z = Math.sin(t * 0.9) * 0.05; });
    G.krug(-76, 2, 1.1, 0.8);
  }

  // ---------------- zdenac na Kamenitoj visoravni
  {
    const g = G.skupina(-59, -71);
    G.dio(g, C(1.1, 1.2, 1, 14), kamen, 0, 0.5, 0);
    G.dio(g, C(0.85, 0.85, 0.05, 14), sjaj(0x3f7fb0, 0x1a4a7a), 0, 1, 0);
    for (const s of [-1, 1]) G.dio(g, B(0.14, 2.4, 0.14), tamno, s * 1.05, 1.9, 0);
    G.dio(g, new THREE.ConeGeometry(1.7, 1, 4), 0x7a4a3a, 0, 3.5, 0, 0, Math.PI / 4);
    G.krug(-59, -71, 1.25, 3);
    for (const [x, z, s] of [[-66, -64, 1.6], [-51, -72, 1.3], [-64, -77, 2], [-52, -79, 1.2]]) {
      const k = G.skupina(x, z, s);
      G.dio(k, B(0.9 * s, 2 * s, 0.6 * s), kamenT, 0, s * 0.95, 0, 0.06, 0, 0.08);
      G.krug(x, z, 0.65 * s, 2 * s);
    }
  }

  // ---------------- Legen-grad: zidovi, kule, stupovi i Regočeve hrpe
  {
    const zid = (x, z, w, h, ry) => {
      const g = G.skupina(x, z, ry);
      G.dio(g, B(w, h, 1), kamen, 0, h / 2 - 0.1, 0);
      const n = Math.floor(w / 1.4);
      for (let i = 0; i < n; i++) if ((i * 7 + Math.round(x)) % 3) G.dio(g, B(0.8, 0.7, 1), kamenT, -w / 2 + 0.7 + i * 1.4, h + 0.2, 0);
      G.box(x, z, w, 1, ry, h + 0.4);
    };
    zid(60, -83, 22, 4.2, 0);
    zid(44, -78, 9, 3, 0.9);
    zid(77.5, -76, 10, 3.6, -1.1);
    zid(77.5, -57, 8, 2.4, 1.35);
    for (const [x, z, h] of [[47.5, -84, 7.5], [73, -83, 9.5], [80.5, -66, 5]]) {
      const g = G.skupina(x, z);
      G.dio(g, C(2, 2.3, h, 12), kamen, 0, h / 2 - 0.2, 0);
      for (let i = 0; i < 8; i++) if (i % 4 !== 1) G.dio(g, B(0.7, 0.8, 0.5), kamenT, Math.cos(i * 0.785) * 1.75, h + 0.1, Math.sin(i * 0.785) * 1.75, 0, -i * 0.785 + Math.PI / 2);
      G.dio(g, B(0.7, 1.3, 0.2), sjaj(0x9ac0ff, 0x3a5a9a), 0, h * 0.6, 2.1);
      G.krug(x, z, 2.3, h);
    }
    for (const [x, z, h] of [[53, -76, 3.4], [58.5, -76, 1.4], [64, -76, 3.9], [53, -65, 1]]) {
      const g = G.skupina(x, z);
      G.dio(g, C(0.42, 0.48, h, 10), kamen, 0, h / 2, 0);
      G.dio(g, B(1.1, 0.25, 1.1), kamenT, 0, 0.12, 0);
      G.krug(x, z, 0.6, h);
    }
    // deset hrpa po deset kamenova, u luku iza Regoča
    for (let i = 0; i < 10; i++) {
      const a = -0.15 + (i / 9) * 3.45;
      const x = 59 + Math.cos(a) * 6.6;
      const z = -66.5 - Math.sin(a) * 5.4;
      if (Math.hypot(x - 71, z + 70) < 2 || Math.hypot(x - 50, z + 70) < 2) continue;
      const g = G.skupina(x, z);
      for (let k = 0; k < 10; k++) {
        const r = k < 6 ? 0.42 : k < 9 ? 0.2 : 0;
        const b = k * 1.047 + (k > 5 ? 0.5 : 0);
        G.dio(g, new THREE.DodecahedronGeometry(0.2), k % 2 ? kamen : kamenT, Math.cos(b) * r, k < 6 ? 0.14 : k < 9 ? 0.42 : 0.68, Math.sin(b) * r, b, b);
      }
      G.krug(x, z, 0.62, 0.8);
    }
  }

  // ---------------- nasip koji složi Regoč
  const nasip = new THREE.Group();
  root.add(nasip);
  for (let i = 0; i < 14; i++) {
    const x = 27 + i * 1.15;
    const z = 32.3 + Math.sin(i * 0.5) * 0.4;
    const o = G.dio(nasip, new THREE.DodecahedronGeometry(0.85 + (i % 3) * 0.14), i % 2 ? kamen : kamenT, x, stTlo(x, z) + 0.35, z, i, i * 2);
    o.scale.y = 0.85;
  }
  nasip.visible = false;

  const nova = dodajNovaMjesta(G);

  // ---------------- raslinje: stabla, gljive, žito, jaglaci
  const slobodno = zauzetaMjestaIz('stribor', [...ST_NPCS, ...KRAJSKI_LIKOVI], [...ST_QUESTS, ...KN_QUESTS], [...ST_BONES, ST_SPAWN, ST_IZLAZ, ST_OGNJISTE, ST_OGANJ]);
  const kraj = [[-46, 55, 13], [52, 58, 19], [0, -14, 14], [-44, -23, 14], [-86, -6, 20], [-59, -71, 12], [61, -69, 23], [80, -14, 12], [0, 86, 11], [35, 38, 6], [-27, 78, 15], [ST.mlin.x + 3, 38, 14], [ST.vrt.x, ST.vrt.z + 1, 13], [ST.stala.x + 1, ST.stala.z, 13], [ST.mokos.x, ST.mokos.z, 6]];
  const naKraju = (x, z) => kraj.some(([a, b, r]) => Math.hypot(a - x, b - z) < r);
  const uRijeci = (x, z, r = 8) => distPolyline(ST_RIJEKA, x, z) < r;
  const stabla = [];
  for (let i = 0; i < 1500 && stabla.length < 300; i++) {
    const x = -122 + rnd() * 244;
    const z = -118 + rnd() * 232;
    if (!slobodno(x, z, 5) || naKraju(x, z) || uRijeci(x, z) || naStaziOd(ST_STAZE, x, z, 3)) continue;
    if (stabla.some((t) => Math.hypot(t.x - x, t.z - z) < 6.2)) continue;
    stabla.push({ x, z, s: 1.25 + rnd() * 0.9, m: i % 3, r: rnd() * 6, vani: Math.abs(x) > 108 || Math.abs(z) > 104 });
  }
  G.suma(stabla, [0x3f7a50, 0x4c8a5e, 0x5a8a48], { deblo: 0x4a3a34, visina: 4.6, sirina: 1.15 });

  const mjesta = (n, uvjet) => {
    const out = [];
    for (let i = 0; i < n * 6 && out.length < n; i++) {
      const p = { x: -102 + rnd() * 204, z: -98 + rnd() * 194, s: 0.6 + rnd() * 0.9, r: rnd() * 6 };
      if (uvjet(p.x, p.z) && !naStaziOd(ST_STAZE, p.x, p.z, 0.5) && slobodno(p.x, p.z, 1.5)) out.push(p);
    }
    return out;
  };
  const naTlu = (dy, sy = 1) => (p, d) => {
    d.position.y = stTlo(p.x, p.z) + dy * p.s;
    d.rotation.y = p.r;
    d.scale.set(p.s, p.s * sy, p.s);
  };
  const suho = (x, z) => !uRijeci(x, z, 6) && stTlo(x, z) > 0.6;
  const gljive = mjesta(170, suho);
  G.mnogo(C(0.07, 0.1, 0.42, 7), 0xe8e0d0, gljive, naTlu(0.2), false);
  const klobuk = new THREE.SphereGeometry(0.26, 10, 6, 0, 6.283, 0, Math.PI / 2);
  [[0x6ad8e8, 0x2a7a90], [0xc88af0, 0x6a3a98], [0xf0a060, 0x8a4a1a]].forEach(([b, e], i) => G.mnogo(klobuk, sjaj(b, e), gljive.filter((g, k) => k % 3 === i), naTlu(0.38), false));
  G.mnogo(busenGeo(0x3f7458, 0x86c492), raslinjeMat(), mjesta(1500, suho), naTlu(0), false);
  // žito na Zlatnim poljima
  const zito = [];
  for (let i = 0; i < 2600; i++) {
    const a = rnd() * 6.283;
    const r = Math.sqrt(rnd()) * 16.5;
    const x = ST.polja.x + Math.cos(a) * r;
    const z = ST.polja.z + Math.sin(a) * r;
    if (slobodno(x, z, 1.7) && !naStaziOd(ST_STAZE, x, z, 0.5)) zito.push({ x, z, s: 0.8 + rnd() * 0.4, r: rnd() * 6 });
  }
  G.mnogo(klasGeo(), raslinjeMat(), zito, naTlu(0), false);
  const jaglaci = [];
  for (let i = 0; i < 420; i++) {
    const a = rnd() * 6.283;
    const r = Math.sqrt(rnd()) * 14;
    const x = ST.jaglac.x + Math.cos(a) * r;
    const z = ST.jaglac.z + Math.sin(a) * r;
    if (slobodno(x, z, 1) && !naStaziOd(ST_STAZE, x, z, 0.4)) jaglaci.push({ x, z, s: 0.8 + rnd() * 0.5, r: 0 });
  }
  G.mnogo(cvijetGeo(0xffe45c, 0xf09a1c), raslinjeMat(0x3a300a), jaglaci, naTlu(0), false);

  // krijesnice
  {
    const n = 260;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = -100 + rnd() * 200;
      const z = -96 + rnd() * 190;
      p.set([x, stTlo(x, z) + 0.8 + rnd() * 3.4, z], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({ color: 0xffef9a, size: 0.16, transparent: true, opacity: 0.9, depthWrite: false });
    m.userData.unique = true;
    const o = new THREE.Points(geo, m);
    root.add(o);
    updaters.push((dt, t) => { o.position.set(Math.sin(t * 0.3) * 0.8, Math.sin(t * 0.7) * 0.3, Math.cos(t * 0.25) * 0.8); m.opacity = 0.6 + Math.sin(t * 2.1) * 0.3; });
  }

  function zoneAt(x, z) {
    return ST_ZONES.find(({ rect: [x1, z1, x2, z2] }) => x >= x1 && x <= x2 && z >= z1 && z <= z2) || ST_ZONES[ST_ZONES.length - 1];
  }

  return attachPhysics({
    id: 'stribor',
    hilly: true,
    root,
    colliders,
    roads,
    groundHeight: stTlo,
    navCost: (x, z) => (nova.izaZida(x, z) ? 255 : naStaziOd(ST_STAZE, x, z, 0.6) ? 1 : 2.2),
    isWater: (x, z) => stTlo(x, z) < ST_VODA - 0.45,
    zoneAt,
    zones: ST_ZONES,
    update(dt, t) { for (const fn of updaters) fn(dt, t); },
    spawn: ST_SPAWN,
    bounds: { ...ST_BOUNDS },
    fog: { color: 0x8f92c4, near: 40, far: 190 },
    waterY: ST_VODA - 0.4,
    swimYAt: () => ST_VODA - 0.45,
    waterSurfaceAt: () => ST_VODA,
    map: { ponds: [{ x: ST.uvala.x, z: ST.uvala.z, r: ST.uvala.r + 1 }], water: rijekaZaKartu(), bg: '#3a5a58' },
    name: 'Šuma Striborova',
    setNasip(on) {
      nasip.visible = !!on;
      poplava.visible = !on;
    },
    setOganj(on) { oganj.visible = !!on; },
    setMlin: nova.setMlin,
    setZid: nova.setZid,
  });
}

// karta crta vodu kao pravokutnike: rijeka je niz kratkih odsječaka
function rijekaZaKartu() {
  const out = [];
  for (let x = -104; x < 104; x += 4) {
    const i = Math.max(1, ST_RIJEKA.findIndex((p) => p[0] >= x + 2));
    const [ax, az] = ST_RIJEKA[i - 1];
    const [bx, bz] = ST_RIJEKA[i];
    const z = az + ((bz - az) * (x + 2 - ax)) / (bx - ax);
    out.push({ x1: x, z1: z - 4, x2: x + 4.2, z2: z + 4 });
  }
  return out;
}
