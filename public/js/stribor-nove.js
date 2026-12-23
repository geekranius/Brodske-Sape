// Šuma Striborova: Nevin mlin na Zlovodi, zidani vrt župana Jurine i Jagorova štalica.
// Mjesta su u krajevi-teren.js, sadržaj u stribor-nove-sadrzaj.js.
import * as THREE from 'three';
import { lam } from './krajevi-alati.js';
import { ST, stTlo } from './krajevi-teren.js';
import { ST_VRT, ST_SEDMI } from './stribor-nove-sadrzaj.js';
import { createBasna } from './basne-likovi.js';

const B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const C = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);

/** Dodaje tri mjesta; vraća postavke koje mijenjaju questovi. */
export function dodajNovaMjesta(G) {
  const { updaters } = G;
  const drvo = lam(0x7a5c40);
  const tamno = lam(0x4a3726);
  const kamen = lam(0xa49eac);
  const kamenT = lam(0x827c8c);

  // ---------------- Nevin mlin: kuća uz rijeku i kotač koji se okrene kad se otopi led
  let melje = false;
  const led = new THREE.Group();
  {
    const { x, z } = ST.mlin;
    G.kuca(x, z, 0, { w: 8.4, d: 5.6, h: 3, zid: 0xeef2f6, krov: 0x5a6a8a });
    const os = new THREE.Group();
    os.position.set(x, 1.5, z - 5.1);
    G.root.add(os);
    G.dio(os, C(0.16, 0.16, 4.4, 9), tamno, 0, 0, 1, Math.PI / 2);
    const kotac = new THREE.Group();
    os.add(kotac);
    for (const dz of [-0.55, 0.55]) G.dio(kotac, new THREE.TorusGeometry(2, 0.1, 7, 28), drvo, 0, 0, dz);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      G.dio(kotac, B(0.5, 0.07, 1.15), i % 2 ? drvo : tamno, Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0, 0, 0, a);
      if (i % 2) for (const dz of [-0.55, 0.55]) G.dio(kotac, B(2, 0.08, 0.07), tamno, Math.cos(a), Math.sin(a), dz, 0, 0, a);
    }
    os.add(led);
    const m = new THREE.MeshLambertMaterial({ color: 0xc4e8fa, emissive: 0x2a4a5a, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 11; i++) {
      const a = -0.3 - (i / 10) * 2.6;
      G.dio(led, new THREE.ConeGeometry(0.13 + (i % 3) * 0.05, 0.8 + (i % 4) * 0.2, 6), m, Math.cos(a) * 2, Math.sin(a) * 1.95 - 0.2, (i % 2) * 0.7 - 0.35, Math.PI);
    }
    G.box(x, z - 5.1, 4.2, 1.5, 0, 4);
    updaters.push((dt) => { if (melje) kotac.rotation.z -= dt * 0.75; });
    // stol s pogačom i vreće brašna
    const s = G.skupina(-81, 41.6, 0.25);
    G.dio(s, B(1.7, 0.1, 0.9), drvo, 0, 0.75, 0);
    for (const sx of [-0.7, 0.7]) G.dio(s, B(0.1, 0.75, 0.7), tamno, sx, 0.37, 0);
    G.dio(s, B(1.2, 0.02, 0.95), 0xe8f0fa, 0, 0.81, 0);
    G.box(-81, 41.6, 1.8, 1, 0.25, 0.8, { top: true });
    for (const [vx, vz, r] of [[-97.2, 37.4, 0], [-96.2, 38, 1], [-97.4, 38.5, 2]]) {
      const v = G.skupina(vx, vz, r);
      G.dio(v, new THREE.SphereGeometry(0.42, 10, 8), 0xe8dcc0, 0, 0.42, 0).scale.set(0.95, 1.1, 0.8);
      G.dio(v, C(0.1, 0.18, 0.2, 8), 0xd8c8a4, 0, 0.94, 0);
      G.krug(vx, vz, 0.42, 1);
    }
    G.natpis('NEVIN MLIN', -77.6, 47.6, 0.9, { bg: '#4a5a7a', color: '#ffffff' });
  }

  // ---------------- vrt župana Jurine: devet javorića iza zida
  const zid = new THREE.Group();
  const klupe = new THREE.Group();
  G.root.add(zid, klupe);
  const zidSudari = [];
  {
    const { x, z, r } = ST_VRT;
    const n = 18;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const pz = z + Math.sin(a) * r;
      const g = new THREE.Group();
      g.position.set(px, stTlo(px, pz), pz);
      g.rotation.y = -a - Math.PI / 2;
      zid.add(g);
      const w = 2 * r * Math.tan(Math.PI / n) + 0.12;
      for (let red = 0; red < 4; red++) for (let k = 0; k < 2; k++) {
        const s = w / 2;
        const o = G.dio(g, B(s - 0.05, 0.38, 0.55 + ((i + red + k) % 3) * 0.06), (i + red * 2 + k) % 3 ? kamen : kamenT, (k - 0.5) * s + (red % 2 ? 0.08 : -0.08), 0.18 + red * 0.39, 0);
        o.rotation.z = ((i * 7 + red * 3 + k) % 5 - 2) * 0.012;
      }
      zidSudari.push(G.box(px, pz, w, 0.7, g.rotation.y, 1.65));
    }
    // osam braće (deveti je lik s kojim se razgovara)
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * 0.72 + (i / 7) * Math.PI * 1.56;
      const px = x + Math.cos(a) * 3.7;
      const pz = z + Math.sin(a) * 3.7;
      const o = createBasna({ vrsta: 'stablo', x: px, z: pz, look: { deblo: 0x9a7048, krosnja: [0xe08a34, 0xd8602e, 0xe8b03a, 0xc84a2c][i % 4], vrsta: i % 2 ? 'breza2' : 'jasen' } });
      o.position.set(px, stTlo(px, pz), pz);
      o.rotation.y = Math.atan2(x - px, z + 8 - pz);
      o.scale.setScalar(0.36 + (i % 3) * 0.03);
      G.root.add(o);
      updaters.push(o.userData.update);
      G.krug(px, pz, 0.3, 1.9);
    }
    // klupe od kamenja iz zida: pojave se kad zid padne
    for (const [kx, kz, ry] of [[-14.6, -60, 0.9], [-1.5, -58.4, -0.8], [-15.4, -67, 1.7]]) {
      const g = new THREE.Group();
      g.position.set(kx, stTlo(kx, kz), kz);
      g.rotation.y = ry;
      klupe.add(g);
      for (const s of [-0.65, 0.65]) G.dio(g, B(0.4, 0.4, 0.5), kamenT, s, 0.2, 0);
      G.dio(g, B(1.9, 0.16, 0.6), kamen, 0, 0.47, 0);
    }
    klupe.visible = false;
    // sedmi kamen ima svoj znak: šest kamenčića u nizu vodi do njega
    for (let i = 0; i < 6; i++) {
      const k = G.skupina(ST_SEDMI.x + 5.4 - i * 0.72, ST_SEDMI.z + 0.7 - Math.sin(i * 0.6) * 0.3, i);
      G.dio(k, new THREE.DodecahedronGeometry(0.17), i % 2 ? kamen : kamenT, 0, 0.1, 0);
    }
    G.natpis('VRT ŽUPANA JURINE', 2.4, -48.4, -0.4, { w: 3, bg: '#5a2a30', color: '#ffe9b0' });
  }

  // ---------------- Jagorova štalica: otvorena prema zapadu, krava i snop žita
  {
    const { x, z } = ST.stala;
    const g = G.skupina(x + 4, z, -Math.PI / 2);
    const w = 8.4;
    const d = 5;
    for (const sx of [-w / 2, 0, w / 2]) for (const sz of [-d / 2, d / 2]) G.dio(g, B(0.24, sz > 0 ? 2.9 : 2.5, 0.24), tamno, sx, sz > 0 ? 1.45 : 1.25, sz);
    for (let i = 0; i < 7; i++) G.dio(g, B(w, 0.33, 0.1), i % 2 ? drvo : lam(0x8a6a4a), 0, 0.2 + i * 0.35, -d / 2);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) G.dio(g, B(0.1, 0.33, d), i % 2 ? drvo : lam(0x8a6a4a), (s * w) / 2, 0.2 + i * 0.35, 0);
    G.dio(g, B(w + 1, 0.2, d + 1.2), 0xc8a24e, 0, 2.95, 0, 0.08);
    G.dio(g, B(w + 1.1, 0.1, 0.3), 0xa8843a, 0, 3.12, d / 2 + 0.55, 0.08);
    // jaslice sa sijenom
    G.dio(g, B(2.6, 0.5, 0.7), drvo, 2.2, 0.45, -1.9);
    for (let i = 0; i < 7; i++) G.dio(g, new THREE.SphereGeometry(0.24, 7, 5), i % 2 ? 0xd8bc5a : 0xc8a848, 1.2 + i * 0.34, 0.76, -1.9 + (i % 2) * 0.14).scale.y = 0.6;
    G.dio(g, C(0.02, 0.02, 0.6, 5), tamno, -1, 2.4, 1.6);
    G.dio(g, new THREE.SphereGeometry(0.15, 9, 7), new THREE.MeshLambertMaterial({ color: 0xffd98a, emissive: 0xb07a20 }), -1, 2.05, 1.6);
    const zx = x + 4;
    G.box(zx + d / 2, z, 0.3, w, 0, 2.6);
    for (const s of [-1, 1]) G.box(zx, z + (s * w) / 2, d, 0.3, 0, 2.6);
    G.box(zx + 1.9, z + 2.2, 0.8, 2.7, 0, 0.7);
    const krava = createBasna({ vrsta: 'krava', x, z, look: { fur: 0xb07a4a, light: 0xf0e0c8 } });
    krava.position.set(zx - 0.4, stTlo(zx - 0.4, z + 2.1), z + 2.1);
    krava.rotation.y = Math.PI / 2 + 0.2;
    G.root.add(krava);
    updaters.push(krava.userData.update);
    G.krug(zx - 0.4, z + 2.1, 0.85, 1.6, { kind: 'zivotinja' });
    const s = G.skupina(99.5, 66.5);
    G.dio(s, new THREE.ConeGeometry(1.5, 2.6, 12), 0xd2b25a, 0, 1.8, 0);
    G.dio(s, C(1.5, 1.3, 0.6, 12), 0xc2a24c, 0, 0.3, 0);
    G.krug(99.5, 66.5, 1.5, 3);
    G.natpis('JAGOROVA ŠTALICA', 82, 52, -0.7, { w: 2.9, bg: '#6a4a2a', color: '#ffe9b0' });
  }

  let srusen = false;
  return {
    /** Dok zid stoji, njuška vodi do njega, a ne u vrt. */
    izaZida: (x, z) => !srusen && Math.hypot(x - ST_VRT.x, z - ST_VRT.z) < ST_VRT.r,
    setMlin(on) {
      melje = !!on;
      led.visible = !on;
    },
    /** Zid padne: više nije prepreka ni psu ni njuški. Vraća true ako se nešto promijenilo. */
    setZid(padne) {
      if (srusen === !!padne) return false;
      srusen = !!padne;
      zid.visible = !srusen;
      klupe.visible = srusen;
      for (const c of zidSudari) {
        c.punaVisina ??= c.h;
        c.h = srusen ? -1 : c.punaVisina;
        c.moving = srusen; // mreža puteva ga tada ne broji
      }
      return true;
    },
  };
}
