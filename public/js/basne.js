// Dolina basni: selo Davor uz Savu, potok s tri mosta, Kolo basni, Kopunovo dvorište, polje lana,
// Kurjakova stijena, Ždralova bara, Gaj koji hoda, lončarnica i Vjetrovito brdo.
// Oblik tla i mjesta su u basne-teren.js, sadržaj u basne-sadrzaj.js, likovi u basne-likovi.js.
import * as THREE from 'three';
import { attachPhysics } from './physics.js';
import { makeWaterMaterial } from './water.js';
import { Graditelj, slucajni, zauzetaMjestaIz, lam, textBoard } from './krajevi-alati.js';
import { busenGeo, cvijetGeo, raslinjeMat, stijenaGeo, posadi, strasilo } from './prizori.js';
import { BS, BS_BOUNDS, BS_VODA, BS_POTOK, BS_MOSTOVI, BS_STAZE, bsMreza, bsTlo, naBsMostu, naStaziOd, distPolyline, glatko } from './basne-teren.js';
import { BS_ZONES, BS_SPAWN, BS_NPCS, BS_QUESTS, BS_BONES, BS_MREZE, BS_PTICA, BS_KIPOVI, BS_FAST_TRAVEL } from './basne-sadrzaj.js';
import { createBasna } from './basne-likovi.js';
import { dodajBibliobus } from './bibliobus.js';

const B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const C = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const S = (r, n = 12, m = 9) => new THREE.SphereGeometry(r, n, m);
const K = (r, h, n = 9) => new THREE.ConeGeometry(r, h, n);

/** Darina ptica zviždaljka: šarena glinena ptica s okom od bisera (visina oko 0,8 m). */
export function glinenaPtica(G, g, y = 0, mat = null) {
  const p = new THREE.Group();
  p.position.y = y;
  g.add(p);
  const glina = mat || lam(0xc8703e);
  const plava = mat || lam(0x3a62b8);
  const crvena = mat || lam(0xd8382e);
  const zuta = mat || lam(0xf2c238);
  G.dio(p, C(0.16, 0.22, 0.12, 12), glina, 0, 0.06, 0);
  G.dio(p, S(0.3), glina, 0, 0.38, 0, 0.25).scale.set(0.85, 0.85, 1.2);
  G.dio(p, S(0.19), glina, 0, 0.72, 0.22);
  G.dio(p, K(0.065, 0.18, 8), zuta, 0, 0.71, 0.44, Math.PI / 2);
  G.dio(p, C(0.05, 0.085, 0.34, 8), plava, 0, 0.5, -0.42, -1.05); // rep je pisak
  for (const s of [-1, 1]) {
    G.dio(p, S(0.17), plava, s * 0.23, 0.42, -0.03, 0.3).scale.set(0.35, 0.75, 1.15);
    for (let i = 0; i < 3; i++) G.dio(p, S(0.035, 7, 5), i % 2 ? crvena : zuta, s * 0.285, 0.38 + i * 0.055, 0.06 - i * 0.085);
    G.dio(p, S(0.042, 9, 7), mat || lam(0xfaf6ee, 0x55524a), s * 0.155, 0.765, 0.3);
  }
  for (let i = 0; i < 3; i++) G.dio(p, K(0.035, 0.13, 6), crvena, 0, 0.93 - Math.abs(i - 1) * 0.015, 0.27 - i * 0.075, -0.25 + i * -0.2);
  return p;
}

export function createBasneWorld(scene) {
  const G = new Graditelj(scene, 'basne', bsTlo);
  const { root, colliders, roads, updaters } = G;
  const rnd = slucajni(1762); // godina prvog izdanja „Satira”
  const drvo = lam(0x8a6844);
  const tamno = lam(0x5a4430);
  const kamen = lam(0xaaa498);
  const kamenT = lam(0x87817a);
  const cigla = lam(0xb0603e);

  // ---------------- tlo
  const c = new THREE.Color();
  const T = Object.fromEntries(Object.entries({ trava: 0x7fae4c, svijetla: 0xa4c65e, suha: 0xc6bd6c, sljunak: 0xb4a888, pijesak: 0xcab98a, glina: 0xb07a50, lan: 0x7f9f58, sjena: 0x5f8f42 }).map(([k, v]) => [k, new THREE.Color(v)]));
  const blizu = (p, r1, r2, x, z) => 1 - glatko(r1, r2, Math.hypot(x - p.x, z - p.z));
  G.teren(bsMreza, (x, z, h) => {
    const n = 0.5 + 0.5 * Math.sin(x * 0.09 + Math.sin(z * 0.07) * 2) * Math.cos(z * 0.08 + 1);
    c.copy(T.trava).lerp(T.svijetla, n);
    c.lerp(T.suha, Math.max(0, n - 0.72) * 1.2);
    c.lerp(T.sjena, Math.max(blizu(BS.gaj, 9, 17, x, z), blizu(BS.gajKojiHoda, 9, 17, x, z)) * 0.7);
    c.lerp(T.sljunak, Math.max(blizu(BS.stijena, 7, 14, x, z), blizu(BS.kolo, 6, 11, x, z) * 0.75, blizu(BS.zdenac, 3, 6, x, z) * 0.7));
    c.lerp(T.glina, Math.max(blizu(BS.loncarnica, 5, 13, x, z) * 0.5, blizu(BS.dvor, 6, 12, x, z) * 0.45, (1 - glatko(5, 9, distPolyline(BS_POTOK, x, z))) * 0.3));
    c.lerp(T.lan, blizu(BS.lan, 11, 15, x, z) * 0.7);
    c.lerp(T.pijesak, (1 - glatko(0, 0.75, h)) * 0.85);
    return c;
  }, 'teren-basne');
  G.staze(BS_STAZE, { osnova: '#b89a6a', tocke: ['rgba(130,100,64,0.45)', 'rgba(220,200,155,0.45)'], preskoci: (x, z) => !!naBsMostu(x, z) });

  // ---------------- voda: ista ravnina za Savu, potok i baru (tlo je drugdje više od nje)
  {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(340, 340, 40, 40).rotateX(-Math.PI / 2), makeWaterMaterial({ shallow: 0x62a8a4, deep: 0x2f6d80, flow: [0.25, 0.3], foam: 0.5 }));
    o.position.y = BS_VODA;
    o.name = 'voda';
    root.add(o);
  }

  // ---------------- mostovi (idu istok-zapad); srednji je brvno iz basne o psu i njegovoj slici
  for (const m of BS_MOSTOVI) {
    const g = new THREE.Group();
    g.position.set(m.x, m.y, m.z);
    root.add(g);
    if (m.brvno) {
      for (const [z, r] of [[-0.85, 0.42], [0, 0.46], [0.85, 0.42]]) G.dio(g, C(r, r, m.w, 12), z ? drvo : lam(0x9a7850), 0, -r + 0.02, z, 0, 0, Math.PI / 2);
      for (const x of [-m.w * 0.36, 0, m.w * 0.36]) G.dio(g, B(0.16, 0.06, 2.6), tamno, x, 0.03, 0);
    } else {
      const n = Math.round(m.w / 0.5);
      for (let i = 0; i < n; i++) G.dio(g, B(0.46, 0.12, m.d), i % 3 ? drvo : lam(0x97754e), -m.w / 2 + (i + 0.5) * 0.5, -0.06, 0);
      for (const s of [-1, 1]) {
        for (let x = -m.w / 2 + 0.6; x <= m.w / 2; x += 2.6) G.dio(g, B(0.16, 3, 0.16), tamno, x, -0.55, s * (m.d / 2 - 0.05));
        G.dio(g, B(m.w - 0.6, 0.12, 0.12), tamno, 0, 0.85, s * (m.d / 2 - 0.05));
      }
    }
  }

  // ---------------- stanica bibliobusa
  dodajBibliobus(G, BS.bus.x, BS.bus.z, 0);
  G.natpis(['DOLINA BASNI', 'ovdje i životinje pričaju'], 22, 74.6, Math.PI + 0.3, { w: 3.6, h: 1, bg: '#7a3a2a', color: '#fff0c8' });

  // ---------------- Davor: škola, kuće, zdenac, čiklja na Savi
  G.kuca(BS.skola.x, BS.skola.z, 0, { w: 10, d: 6, h: 3.2, zid: 0xf4e6b8, krov: 0xa8503a });
  {
    const g = G.skupina(BS.skola.x, BS.skola.z);
    G.dio(g, B(0.9, 1.1, 0.9), 0xf4e6b8, 0, 5.6, 0);
    G.dio(g, K(0.85, 0.9, 4), 0xa8503a, 0, 6.6, 0, 0, Math.PI / 4);
    const zvono = G.dio(g, K(0.26, 0.4, 10), lam(0xd8a838, 0x3a2a08), 0, 5.65, 0.5);
    updaters.push((dt, t) => { zvono.rotation.z = Math.sin(t * 2.4) * 0.3 * Math.max(0, Math.sin(t * 0.35)); });
    G.dio(g, new THREE.PlaneGeometry(2.6, 0.55), textBoard('ŠKOLA', { w: 2.6, h: 0.55, bg: '#5a3a2a', color: '#ffe9b0' }), 0, 2.75, 3.08);
    // školska ploča vani: ljeti se uči pod vedrim nebom
    const p = G.skupina(-19.2, 46.2, 0.7);
    G.dio(p, B(1.9, 1.15, 0.08), 0x2f4a3c, 0, 1.25, 0);
    G.dio(p, new THREE.PlaneGeometry(1.75, 1), textBoard(['A  B  C  Č  Ć', 'tko pita, taj zna'], { w: 1.75, h: 1, bg: '#2f4a3c', color: '#f4f4ea' }), 0, 1.25, 0.05);
    for (const s of [-0.85, 0.85]) G.dio(p, B(0.08, 1.9, 0.08), tamno, s, 0.95, 0);
    G.box(-19.2, 46.2, 2, 0.3, 0.7, 1.9);
  }
  G.kuca(16, 50.5, -Math.PI / 2, { w: 7.5, d: 5.4, h: 2.8, zid: 0xe8f0ea, krov: 0x8a4a32 });
  G.kuca(-8, 70.6, Math.PI, { w: 8, d: 5.4, h: 2.8, zid: 0xf0d8b0, krov: 0x7a4a3a });
  G.kuca(4.8, 71, Math.PI, { w: 7.5, d: 5.4, h: 2.7, zid: 0xd8e4ee, krov: 0xa05a3a });
  G.natpis(['DAVOR', 'nekad Svinjar'], 10.6, 64.8, 0.6, { w: 2.6, h: 0.8, bg: '#2f4a5a', color: '#ffffff' });

  const bistro = lam(0x4fb4d8, 0x123a48);
  const mutno = lam(0x5a6238);
  let povrsinaZdenca;
  const zapusteno = new THREE.Group();
  {
    const { x, z } = BS.zdenac;
    const g = G.skupina(x, z);
    G.dio(g, C(1.15, 1.25, 1, 14), kamen, 0, 0.5, 0);
    G.dio(g, new THREE.TorusGeometry(1.08, 0.14, 7, 18), kamenT, 0, 1, 0, Math.PI / 2);
    povrsinaZdenca = G.dio(g, C(0.95, 0.95, 0.06, 16), mutno, 0, 0.99, 0);
    for (const s of [-1, 1]) G.dio(g, B(0.16, 2.6, 0.16), tamno, s * 1.12, 1.9, 0);
    G.dio(g, C(0.09, 0.09, 2.5, 8), drvo, 0, 2.35, 0, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) G.dio(g, B(3, 0.1, 1.3), cigla, 0, 3.35, s * 0.5, s * 0.6);
    G.dio(g, C(0.015, 0.015, 0.8, 5), 0xd8c8a0, 0, 1.95, 0);
    G.dio(g, C(0.2, 0.16, 0.3, 10), drvo, 0, 1.45, 0);
    G.krug(x, z, 1.3, 3);
    g.add(zapusteno);
    for (let i = 0; i < 12; i++) {
      const a = i * 0.9;
      const k = G.dio(zapusteno, S(0.24, 7, 5), i % 3 ? 0x4f7a34 : 0x7a8a3a, Math.cos(a) * 1.22, 0.15 + (i % 4) * 0.28, Math.sin(a) * 1.22);
      k.scale.set(1.2, 0.5, 1.2);
    }
    for (let i = 0; i < 6; i++) G.dio(zapusteno, S(0.13, 6, 4), i % 2 ? 0xa86a30 : 0x8a7a34, Math.cos(i * 1.9) * 0.55, 1.04, Math.sin(i * 1.9) * 0.55).scale.y = 0.2;
  }
  {
    // čiklja: plitki ribarski čamac, privezan uz obalu
    const b = new THREE.Group();
    b.position.set(-16, 0.1, 82.5);
    b.rotation.y = 1.35;
    root.add(b);
    G.dio(b, new THREE.SphereGeometry(1, 14, 8, 0, 6.283, Math.PI / 2, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6a4a30, side: THREE.DoubleSide }), 0, 0.32, 0).scale.set(0.75, 0.6, 2.6);
    for (const z of [-0.8, 0.7]) G.dio(b, B(1.3, 0.07, 0.3), drvo, 0, 0.24, z);
    updaters.push((dt, t) => { b.position.y = 0.1 + Math.sin(t * 1.1) * 0.05; b.rotation.z = Math.sin(t * 0.8) * 0.05; });
    G.krug(-16, 82.5, 1.1, 0.8, { base: 0 });
  }

  // ---------------- Satirov gaj: debla za sjedenje i krug gljiva
  for (const [x, z, ry] of [[-71.5, 38.5, 0.6], [-60, 36.5, -0.5], [-72, 48, 2.2]]) {
    const g = G.skupina(x, z, ry);
    G.dio(g, C(0.34, 0.34, 2.6, 10), tamno, 0, 0.32, 0, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) G.dio(g, C(0.3, 0.3, 0.02, 10), 0xd8ba8a, s * 1.31, 0.32, 0, 0, 0, Math.PI / 2);
    G.box(x, z, 2.6, 0.7, ry, 0.64, { top: true });
  }
  {
    const g = G.skupina(BS.gaj.x, BS.gaj.z - 7.5);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283;
      const k = 0.8 + (i % 3) * 0.25;
      G.dio(g, C(0.06 * k, 0.09 * k, 0.34 * k, 7), 0xf2e8d4, Math.cos(a) * 2, 0.17 * k, Math.sin(a) * 2);
      G.dio(g, new THREE.SphereGeometry(0.24 * k, 10, 6, 0, 6.283, 0, Math.PI / 2), i % 2 ? 0xd8402e : 0xe0a040, Math.cos(a) * 2, 0.3 * k, Math.sin(a) * 2);
    }
  }

  // ---------------- Kolo basni: kameno kolo, sedam postolja i kipovi koji dođu kad se basna raspetlja
  const kipovi = {};
  const fenjeri = [];
  {
    const { x, z } = BS.kolo;
    const g = G.skupina(x, z);
    G.dio(g, C(3.4, 3.6, 0.16, 28), kamen, 0, 0.06, 0).castShadow = false;
    G.dio(g, new THREE.TorusGeometry(2.6, 0.07, 6, 32), kamenT, 0, 0.15, 0, Math.PI / 2);
    const bijeli = lam(0xd8d2c2);
    const kip = {
      bs_zdenac: (k) => {
        G.dio(k, C(0.4, 0.45, 0.4, 12), bijeli, 0, 0.2, 0);
        for (const s of [-1, 1]) G.dio(k, B(0.07, 0.9, 0.07), bijeli, s * 0.4, 0.65, 0);
        G.dio(k, K(0.62, 0.35, 4), bijeli, 0, 1.25, 0, 0, Math.PI / 4);
      },
      bs_slika: (k) => {
        // pas i njegova slika: isti pas još jednom, okrenut naglavce u „vodi”
        const pas = (s) => {
          const p = new THREE.Group();
          k.add(p);
          p.scale.y = s;
          p.position.y = 0.72;
          const d = (geo, x0, y0, z0, sx, sy, sz, rx = 0) => G.dio(p, geo, s > 0 ? bijeli : lam(0x8fc0d0), x0, y0, z0, rx).scale.set(sx, sy, sz);
          d(S(1), 0, 0.42, 0, 0.17, 0.17, 0.32);
          d(S(1), 0, 0.68, 0.32, 0.15, 0.15, 0.16);
          d(S(1), 0, 0.63, 0.48, 0.07, 0.06, 0.11);
          d(B(1, 1, 1), 0, 0.6, 0.58, 0.3, 0.06, 0.06);
          for (const a of [-1, 1]) {
            d(S(1), a * 0.13, 0.7, 0.29, 0.04, 0.12, 0.08);
            for (const z0 of [-0.2, 0.2]) d(C(1, 1, 1, 8), a * 0.1, 0.16, z0, 0.05, 0.32, 0.05);
          }
          d(C(1, 0.6, 1, 7), 0, 0.6, -0.34, 0.035, 0.32, 0.035, -0.5);
        };
        pas(1);
        pas(-0.75);
        G.dio(k, C(0.62, 0.62, 0.05, 20), lam(0x6ab0c8), 0, 0.72, 0);
      },
      bs_ptica: (k) => glinenaPtica(G, k, 0.05, bijeli).scale.setScalar(1.35),
      ...Object.fromEntries([['bs_biser', 'kopun', 0.95], ['bs_kost', 'kurjak', 0.8], ['bs_mreze', 'ptica', 0.75], ['bs_drvece', 'stablo', 0.36]].map(([q, vrsta, s]) => [q, (k) => {
        const o = createBasna({ vrsta, look: { fur: 0, light: 0, dark: 0, deblo: 0, krosnja: 0, vrsta: 'jasen' } });
        o.traverse((m) => { if (m.isMesh) m.material = bijeli; });
        delete o.userData.update;
        o.scale.setScalar(s);
        k.add(o);
      }])),
    };
    for (const k of BS_KIPOVI) {
      const p = G.skupina(k.x, k.z, k.ry);
      G.dio(p, B(1.5, 0.7, 1.3), kamenT, 0, 0.35, 0);
      G.dio(p, B(1.7, 0.12, 1.5), kamen, 0, 0.74, 0);
      G.dio(p, new THREE.PlaneGeometry(1.4, 0.36), textBoard(k.natpis, { w: 1.4, h: 0.36, bg: '#4a4238', color: '#ffe9b0', size: 80 }), 0, 0.36, 0.66);
      G.box(k.x, k.z, 1.7, 1.5, k.ry, 0.8);
      const s = new THREE.Group();
      s.position.y = 0.8;
      s.visible = false;
      p.add(s);
      kip[k.quest](s);
      kipovi[k.quest] = s;
    }
    // fenjeri između postolja: upale se za Večer basni
    for (let i = 0; i < 8; i++) {
      const a = -2.92 + i * 0.6;
      const fx = x + Math.cos(a) * 10.4;
      const fz = z + Math.sin(a) * 10.4;
      const f = G.skupina(fx, fz);
      G.dio(f, C(0.05, 0.07, 2.4, 7), tamno, 0, 1.2, 0);
      const m = new THREE.MeshLambertMaterial({ color: 0x9a9484 });
      m.userData.unique = true;
      G.dio(f, C(0.17, 0.17, 0.36, 8), m, 0, 2.5, 0);
      G.dio(f, K(0.24, 0.2, 8), tamno, 0, 2.78, 0);
      G.krug(fx, fz, 0.14, 2.6);
      fenjeri.push({ m, boja: [0xffd070, 0xff9a70, 0xa8e08a, 0x90c8ff][i % 4] });
    }
  }
  G.natpis('KOLO BASNI', 9.4, 23.4, 0.15, { bg: '#4a4238', color: '#ffe9b0' });

  // ---------------- Kopunovo dvorište
  {
    const g = G.skupina(63.5, 44, -Math.PI / 2);
    for (const x of [-1.2, 1.2]) for (const z of [-0.8, 0.8]) G.dio(g, B(0.12, 0.7, 0.12), tamno, x, 0.35, z);
    G.dio(g, B(2.9, 1.5, 2.1), 0xc8583a, 0, 1.4, 0);
    for (const s of [-1, 1]) G.dio(g, B(3.4, 0.1, 1.45), tamno, 0, 2.5, s * 0.58, s * 0.62);
    G.dio(g, B(0.7, 0.8, 0.06), 0x2a1c12, 0, 1.15, 1.06);
    G.dio(g, B(0.7, 0.07, 1.7), drvo, 0, 0.4, 1.75, 0.48);
    G.box(63.5, 44, 3, 2.3, -Math.PI / 2, 2.9);
    // kokoši: isti model kao Krešo, manje i mirnijih boja
    [[52, 47, 0.7, 0xf0e8d8], [59.5, 49, 2.4, 0xb8763a], [68, 48.5, -1.2, 0x5a4a44], [61.5, 36, 1.7, 0xe0c090]].forEach(([x, z, ry, fur], i) => {
      const k = createBasna({ vrsta: 'kopun', x, z, look: { fur, light: fur, dark: new THREE.Color(fur).multiplyScalar(0.7).getHex() } });
      k.position.set(x, bsTlo(x, z), z);
      k.rotation.y = ry;
      k.scale.setScalar(0.62 + (i % 2) * 0.06);
      root.add(k);
      updaters.push(k.userData.update);
      G.krug(x, z, 0.26, 0.6, { kind: 'zivotinja' });
    });
    const s = G.skupina(70, 55);
    G.dio(s, K(2, 3.2, 12), 0xd8b458, 0, 2.1, 0);
    G.dio(s, C(2, 1.75, 0.8, 12), 0xc8a248, 0, 0.4, 0);
    G.krug(70, 55, 1.95, 3.6);
    const ograda = (x1, z1, x2, z2) => {
      const L = Math.hypot(x2 - x1, z2 - z1);
      const ry = Math.atan2(-(z2 - z1), x2 - x1);
      const mx = (x1 + x2) / 2;
      const mz = (z1 + z2) / 2;
      const o = G.skupina(mx, mz, ry);
      for (let i = 0; i <= Math.round(L / 1.9); i++) G.dio(o, B(0.13, 1.1, 0.13), tamno, -L / 2 + (i * L) / Math.round(L / 1.9), 0.55, 0);
      for (const y of [0.45, 0.85]) G.dio(o, B(L, 0.09, 0.06), drvo, 0, y, 0);
      G.box(mx, mz, L, 0.25, ry, 1.1);
    };
    ograda(50, 58.5, 76.5, 58.5);
    ograda(76.5, 58.5, 76.5, 40);
    ograda(76.5, 32.5, 60, 32.5);
  }

  // ---------------- polje lana i mreže na motkama
  const mreze = new THREE.Group();
  root.add(mreze);
  {
    const konac = new THREE.LineBasicMaterial({ color: 0xf0e8d0 });
    for (const m of BS_MREZE) {
      const dx = m.x - BS.lan.x;
      const dz = m.z - BS.lan.z;
      const l = Math.hypot(dx, dz);
      const x = m.x + (dx / l) * 1.3;
      const z = m.z + (dz / l) * 1.3;
      const g = new THREE.Group();
      g.position.set(x, bsTlo(x, z), z);
      g.rotation.y = Math.atan2(dx, dz);
      mreze.add(g);
      for (const s of [-1, 1]) G.dio(g, C(0.05, 0.07, 2.7, 7), tamno, s * 1.6, 1.35, 0);
      const t = [];
      const dno = (u) => 0.45 + Math.pow(Math.abs(u) / 1.6, 2) * 0.25;
      for (let i = -8; i <= 8; i++) t.push(i * 0.2, dno(i * 0.2), 0, i * 0.2, 2.5, 0);
      for (let j = 0; j < 9; j++) for (let i = -8; i < 8; i++) {
        const y = (u) => dno(u) + ((2.5 - dno(u)) * j) / 8;
        t.push(i * 0.2, y(i * 0.2), 0, (i + 1) * 0.2, y((i + 1) * 0.2), 0);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(t, 3));
      g.add(new THREE.LineSegments(geo, konac));
    }
    const s = strasilo();
    s.position.set(62.5, bsTlo(62.5, 7), 7);
    s.rotation.y = -0.6;
    root.add(s);
    G.krug(62.5, 7, 0.25, 2);
  }

  // ---------------- Kurjakova stijena
  for (const [x, z, sx, sy, sz, n] of [[-76.5, -15, 3.6, 4.4, 3, 1], [-71.5, -17.6, 2.4, 2.6, 2, 2], [-78, -8.5, 2, 2, 2.2, 3], [-65.5, -14.5, 1, 0.9, 1.1, 2]]) {
    const o = G.dio(G.skupina(x, z, n), stijenaGeo(n), n % 2 ? kamenT : kamen, 0, sy * 0.35, 0);
    o.scale.set(sx, sy, sz);
    G.krug(x, z, (sx + sz) / 2, sy * 1.3);
  }

  // ---------------- Darina lončarnica: kuća, peć s dimom, stol i police s posudama
  {
    G.kuca(54, -50, 0, { w: 8, d: 5, h: 2.8, zid: 0xe8c8a0, krov: 0x7a4030, dimnjak: false });
    const p = G.skupina(45.2, -50);
    G.dio(p, C(1.35, 1.6, 1.3, 14), cigla, 0, 0.65, 0);
    G.dio(p, new THREE.SphereGeometry(1.35, 14, 8, 0, 6.283, 0, Math.PI / 2), cigla, 0, 1.3, 0);
    G.dio(p, C(0.28, 0.34, 1.1, 9), kamenT, 0, 2.85, 0);
    G.dio(p, B(0.85, 0.75, 0.2), 0x2a1a12, 0, 0.55, 1.48);
    const zar = new THREE.MeshLambertMaterial({ color: 0xd8601a, emissive: 0x7a2c04 });
    zar.userData.unique = true;
    G.dio(p, B(0.6, 0.35, 0.12), zar, 0, 0.42, 1.56);
    G.krug(45.2, -50, 1.65, 3.2);
    const dim = [0, 1, 2, 3].map((i) => {
      const m = new THREE.MeshLambertMaterial({ color: 0xf0ece4, transparent: true, opacity: 0.5, depthWrite: false });
      m.userData.unique = true;
      const o = new THREE.Mesh(S(0.3, 9, 7), m);
      o.userData.i = i;
      p.add(o);
      return o;
    });
    updaters.push((dt, t) => {
      zar.emissive.setHex(0x7a2c04).multiplyScalar(0.8 + Math.sin(t * 7) * 0.15);
      for (const o of dim) {
        const u = (t * 0.16 + o.userData.i / 4) % 1;
        o.position.set(u * 1.3, 3.4 + u * 3.2, Math.sin(u * 5) * 0.2);
        o.scale.setScalar(0.6 + u * 1.7);
        o.material.opacity = 0.5 * (1 - u);
      }
    });
    const s = G.skupina(53.5, -43.8);
    G.dio(s, B(4.2, 0.1, 1), drvo, 0, 0.85, 0);
    for (const x of [-1.9, 1.9]) for (const z of [-0.38, 0.38]) G.dio(s, B(0.1, 0.85, 0.1), tamno, x, 0.42, z);
    [0xb8623a, 0xd08850, 0x3a6a8a, 0xa84a32, 0xd8b070, 0x5a8a5a].forEach((b, i) => {
      const lonac = new THREE.LatheGeometry([[0.1, 0], [0.2, 0.08], [0.24, 0.2], [0.17, 0.34], [0.13, 0.4], [0.17, 0.46]].map(([r, y]) => new THREE.Vector2(r * (1 + (i % 2) * 0.15), y * (0.8 + (i % 3) * 0.2))), 14);
      G.dio(s, lonac, new THREE.MeshLambertMaterial({ color: b, side: THREE.DoubleSide }), -1.75 + i * 0.7, 0.9, (i % 2) * 0.24 - 0.12);
    });
    G.box(53.5, -43.8, 4.3, 1.1, 0, 0.92, { top: true });
    G.natpis('LONČARNICA', 38.6, -46, 0.7, { bg: '#7a3a22', color: '#ffe9c0' });
  }

  // ---------------- Vjetrovito brdo: kameni stup za pticu i trake koje pokazuju vjetar
  let ptica;
  {
    const g = G.skupina(BS_PTICA.x, BS_PTICA.z);
    G.dio(g, C(0.55, 0.75, 1.5, 9), kamen, 0, 0.75, 0);
    G.dio(g, C(0.7, 0.62, 0.16, 9), kamenT, 0, 1.56, 0);
    G.krug(BS_PTICA.x, BS_PTICA.z, 0.8, 1.6);
    ptica = glinenaPtica(G, g, 1.64);
    ptica.scale.setScalar(1.5);
    ptica.visible = false;
    const note = [0, 1, 2].map((i) => {
      const n = new THREE.Group();
      const m = new THREE.MeshBasicMaterial({ color: [0xffe08a, 0x9ad8ff, 0xffa8c0][i] });
      n.add(new THREE.Mesh(S(0.09, 8, 6), m));
      const d = new THREE.Mesh(B(0.025, 0.34, 0.025), m);
      d.position.set(0.08, 0.17, 0);
      n.add(d);
      g.add(n);
      return n;
    });
    updaters.push((dt, t) => {
      if (ptica.visible) ptica.rotation.y = 0.6 + Math.sin(t * 0.5) * 0.35;
      note.forEach((n, i) => {
        n.visible = ptica.visible;
        const u = (t * 0.28 + i / 3) % 1;
        n.position.set(Math.sin(u * 6 + i) * 0.5, 2.9 + u * 1.6, 0.3 + u * 0.8);
        n.scale.setScalar(Math.sin(u * Math.PI));
      });
    });
    const m = G.skupina(84.5, -79);
    G.dio(m, C(0.06, 0.1, 4.4, 8), tamno, 0, 2.2, 0);
    G.krug(84.5, -79, 0.16, 4.4);
    const trake = [0xd8403a, 0xf2c238, 0x3a6ab8].map((b, i) => {
      const geo = new THREE.PlaneGeometry(2, 0.16, 10, 1);
      geo.translate(1, 0, 0);
      const o = G.dio(m, geo, new THREE.MeshLambertMaterial({ color: b, side: THREE.DoubleSide }), 0, 4.2 - i * 0.24, 0);
      o.userData.baza = geo.attributes.position.array.slice();
      return o;
    });
    updaters.push((dt, t) => trake.forEach((o, i) => {
      const p = o.geometry.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const x = o.userData.baza[k * 3];
        p.setZ(k, Math.sin(x * 3 - t * 6 + i) * 0.16 * x);
        p.setY(k, o.userData.baza[k * 3 + 1] + Math.sin(x * 2 - t * 4 + i * 2) * 0.08 * x);
      }
      p.needsUpdate = true;
    }));
    G.natpis('VJETROVITO BRDO', 72, -71.6, 0.6, { w: 2.9, bg: '#4a6a8a', color: '#ffffff' });
  }

  // ---------------- Gaj koji hoda: rupe koje su ostale za drvećem i tri mlada stabla
  const rupe = new THREE.Group();
  const mladice = new THREE.Group();
  root.add(rupe, mladice);
  for (const n of BS_NPCS.filter((l) => /_doma$/.test(l.id))) {
    const y = bsTlo(n.x, n.z);
    const zemlja = G.dio(rupe, new THREE.CircleGeometry(1.15, 18).rotateX(-Math.PI / 2), 0x5a4028, n.x, y + 0.06, n.z);
    zemlja.castShadow = false;
    zemlja.userData.razmakIgnore = true;
    for (let i = 0; i < 9; i++) G.dio(rupe, new THREE.DodecahedronGeometry(0.16 + (i % 3) * 0.05), 0x7a5a3a, n.x + Math.cos(i * 0.7) * 1.15, y + 0.06, n.z + Math.sin(i * 0.7) * 1.15);
    G.dio(mladice, C(0.04, 0.06, 1.1, 6), 0x7a5a3a, n.x, y + 0.55, n.z);
    G.dio(mladice, new THREE.IcosahedronGeometry(0.42, 1), 0x8fd05a, n.x, y + 1.25, n.z);
    G.dio(mladice, B(0.06, 1, 0.06), drvo, n.x + 0.25, y + 0.5, n.z);
  }
  mladice.visible = false;

  // ---------------- raslinje
  const slobodno = zauzetaMjestaIz('basne', BS_NPCS, BS_QUESTS, [...BS_BONES, BS_SPAWN, ...BS_FAST_TRAVEL, ...BS_KIPOVI, BS_PTICA]);
  const kraj = [[2, 58, 24], [-14, 42, 13], [BS.bus.x, BS.bus.z, 11], [BS.gaj.x, BS.gaj.z - 2, 11], [BS.kolo.x, BS.kolo.z, 15], [60, 45, 20], [58, 3, 19], [-72, -12, 13], [-76, -54, 14], [2, -56, 9], [51, -46, 15], [80, -78, 10], [18, 50, 7]];
  const naKraju = (x, z) => kraj.some(([a, b, r]) => Math.hypot(a - x, b - z) < r);
  const uVodi = (x, z, r = 7.5) => distPolyline(BS_POTOK, x, z) < r || z > 73;
  const stabla = [];
  const uGaju = (x, z) => [BS.gaj, BS.gajKojiHoda].some((p) => Math.hypot(p.x - x, p.z - z) < 21);
  const dodaj = (x, z, razmak) => {
    if (!slobodno(x, z, 5) || naKraju(x, z) || uVodi(x, z) || naStaziOd(BS_STAZE, x, z, 3)) return;
    if (stabla.some((t) => Math.hypot(t.x - x, t.z - z) < razmak)) return;
    stabla.push({ x, z, s: 1 + rnd() * 0.75, m: stabla.length % 3, r: rnd() * 6, vani: Math.abs(x) > 104 || z < -102 });
  };
  for (let i = 0; i < 260; i++) {
    const p = i % 2 ? BS.gaj : BS.gajKojiHoda;
    const a = rnd() * 6.283;
    const r = 9 + rnd() * 12;
    dodaj(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 5);
  }
  for (let i = 0; i < 900 && stabla.length < 190; i++) dodaj(-124 + rnd() * 248, -122 + rnd() * 194, uGaju(0, 0) ? 6 : 8.5);
  G.suma(stabla, [0x6a9f3e, 0x84b04a, 0x5a9048], { deblo: 0x6a5038 });

  const mjesta = (n, uvjet, razmak = 1.4) => {
    const out = [];
    for (let i = 0; i < n * 6 && out.length < n; i++) {
      const p = { x: -96 + rnd() * 192, z: -94 + rnd() * 168, s: 0.6 + rnd() * 0.9, r: rnd() * 6 };
      if (uvjet(p.x, p.z) && !naStaziOd(BS_STAZE, p.x, p.z, 0.5) && slobodno(p.x, p.z, razmak)) out.push(p);
    }
    return out;
  };
  const naTlu = (p, d) => {
    d.position.y = bsTlo(p.x, p.z);
    d.rotation.y = p.r;
    d.scale.setScalar(p.s);
  };
  const suho = (x, z) => !uVodi(x, z, 5.5) && bsTlo(x, z) > 0.6 && Math.hypot(x - BS.kolo.x, z - BS.kolo.z) > 4.5 && Math.hypot(x - BS.zdenac.x, z - BS.zdenac.z) > 3;
  const uLanu = (x, z) => Math.hypot(x - BS.lan.x, z - BS.lan.z) < 15;
  G.mnogo(busenGeo(0x5f9a3a, 0xa8cf62), raslinjeMat(), mjesta(1500, (x, z) => suho(x, z) && !uLanu(x, z)), naTlu, false);
  G.mnogo(cvijetGeo(0xe03a2c, 0x2a1a1a), raslinjeMat(0x2a0a08), mjesta(150, (x, z) => suho(x, z) && !uLanu(x, z)), naTlu, false);
  G.mnogo(cvijetGeo(0xf8d43a, 0xf0a020), raslinjeMat(0x3a300a), mjesta(170, (x, z) => suho(x, z) && !uLanu(x, z)), naTlu, false);
  G.mnogo(cvijetGeo(0xffffff, 0xf4c430), raslinjeMat(0x2a2a24), mjesta(170, (x, z) => suho(x, z) && !uLanu(x, z)), naTlu, false);
  const lan = [];
  for (let i = 0; i < 1500; i++) {
    const a = rnd() * 6.283;
    const r = Math.sqrt(rnd()) * 13;
    const x = BS.lan.x + Math.cos(a) * r;
    const z = BS.lan.z + Math.sin(a) * r;
    if (slobodno(x, z, 1.5) && !naStaziOd(BS_STAZE, x, z, 0.5)) lan.push({ x, z, s: 0.9 + rnd() * 0.5, r: rnd() * 6 });
  }
  G.mnogo(busenGeo(0x6f9a4a, 0x9fbf6a), raslinjeMat(), lan.filter((_, i) => i % 3 === 0), naTlu, false);
  G.mnogo(cvijetGeo(0x5f8af0, 0xf4f0c8), raslinjeMat(0x0c1a40), lan, naTlu, false);
  // rogoz oko bare i uz potok
  {
    const sasina = [];
    for (let i = 0; i < 260; i++) {
      const a = rnd() * 6.283;
      const bara = i < 130;
      const p = bara ? { x: BS.bara.x + Math.cos(a) * (8.6 + rnd() * 2), z: BS.bara.z + Math.sin(a) * (8.6 + rnd() * 2) } : { x: -48 + rnd() * 32, z: -90 + rnd() * 160 };
      const h = bsTlo(p.x, p.z);
      if (h < -0.35 || h > 0.45 || !slobodno(p.x, p.z, 1.8) || BS_MOSTOVI.some((m) => Math.abs(m.z - p.z) < 3.5)) continue;
      sasina.push({ ...p, s: 0.8 + rnd() * 0.6, r: rnd() * 6 });
    }
    G.mnogo(C(0.025, 0.035, 1.7, 5), 0x7a9a44, sasina, (p, d) => { naTlu(p, d); d.position.y += 0.85 * p.s; }, false);
    G.mnogo(C(0.07, 0.07, 0.36, 7), 0x6a4024, sasina, (p, d) => { naTlu(p, d); d.position.y += 1.62 * p.s; }, false);
  }
  {
    const m = [];
    for (let i = 0; i < 7; i++) m.push([10.4 + i * 0.95, bsTlo(10.4 + i * 0.95, 56.2), 56.2, 0.85]);
    root.add(posadi('suncokret', m, 0));
  }

  function zoneAt(x, z) {
    return BS_ZONES.find(({ rect: [x1, z1, x2, z2] }) => x >= x1 && x <= x2 && z >= z1 && z <= z2) || BS_ZONES[BS_ZONES.length - 1];
  }

  return attachPhysics({
    id: 'basne',
    hilly: true,
    root,
    colliders,
    roads,
    groundHeight: bsTlo,
    navCost: (x, z) => (naStaziOd(BS_STAZE, x, z, 0.6) ? 1 : 2.2),
    isWater: (x, z) => bsTlo(x, z) < BS_VODA - 0.45,
    zoneAt,
    zones: BS_ZONES,
    update(dt, t) { for (const fn of updaters) fn(dt, t); },
    spawn: BS_SPAWN,
    bounds: { ...BS_BOUNDS },
    fog: { color: 0xcfe0e4, near: 60, far: 250 },
    waterY: BS_VODA - 0.4,
    swimYAt: () => BS_VODA - 0.45,
    waterSurfaceAt: () => BS_VODA,
    map: { ponds: [{ x: BS.bara.x, z: BS.bara.z, r: BS.bara.r }], water: vodaZaKartu(), bg: '#6f9a4c' },
    name: 'Dolina basni',
    setZdenac(on) {
      povrsinaZdenca.material = on ? bistro : mutno;
      zapusteno.visible = !on;
    },
    setMreze(on) { mreze.visible = !!on; },
    setPtica(on) { ptica.visible = !!on; },
    setDrvece(doma, mlada) {
      rupe.visible = !doma && !mlada;
      mladice.visible = !!mlada;
    },
    setKip(quest, on) { if (kipovi[quest]) kipovi[quest].visible = !!on; },
    setFenjeri(on) {
      for (const { m, boja } of fenjeri) {
        m.color.setHex(on ? boja : 0x9a9484);
        m.emissive.setHex(on ? boja : 0).multiplyScalar(on ? 0.7 : 0);
      }
    },
  });
}

// karta crta vodu kao pravokutnike: Sava i potok u kratkim odsječcima
function vodaZaKartu() {
  const out = [{ x1: -104, z1: 81, x2: 104, z2: 96 }];
  for (let z = -100; z < 80; z += 4) {
    const i = Math.max(1, BS_POTOK.findIndex((p) => p[1] >= z + 2));
    const [ax, az] = BS_POTOK[i - 1];
    const [bx, bz] = BS_POTOK[i];
    const x = ax + ((bx - ax) * (z + 2 - az)) / (bz - az);
    out.push({ x1: x - 3.4, z1: z, x2: x + 3.4, z2: z + 4.2 });
  }
  return out;
}
