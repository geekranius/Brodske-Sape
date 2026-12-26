// Blagdansko ruho Zagreba: kućice sa štandovima, bor i adventski vijenac na Trgu, lampice nad ulicama,
// Ledeni park, zasniježeni drvoredi, pseći gradić na Ribnjaku i vrata teleportera na Europskom trgu.
// Teleporteri i gradić stoje cijele godine, a ostalo dok traju blagdani (world.blagdan).
import * as THREE from 'three';
import { napraviBor, napraviLampice, poklonPoRedu } from './bozic-modeli.js';
import { textBoard } from './papuk.js';
import { ZG, zgTlo, kvartAt } from './zagreb-teren.js';
import { STANDOVI_ZG, PORTALI, portalNa, KUCICE, GRADIC } from './zagreb-sadrzaj.js';

const PI = Math.PI;
const B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const C = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const S = (r, n = 10, m = 7) => new THREE.SphereGeometry(r, n, m);
const giba = (o) => {
  o.userData.giba = true;
  return o;
};
const svijetli = new Map();
const zar = (h) => svijetli.get(h) || svijetli.set(h, new THREE.MeshBasicMaterial({ color: h })).get(h);
const DUGA = [0xff4a3a, 0xffd23f, 0x4fd06a, 0x4aa0ff, 0xff7ac8];

function natpis(G, g, tekst, w, h, x, y, z, ry = 0, bg = '#7a2420', color = '#fff3d0') {
  const o = G.dio(g, new THREE.PlaneGeometry(w, h), textBoard(tekst, { w, h, bg, color, size: 110 }), x, y, z, 0, ry);
  o.castShadow = false;
  return o;
}

// ------------------------------------------------------------------ adventska kućica
const ROBA_BOJE = {
  fritule: [0xd89a4a, 0xf4e6cc, 0xc88a3a], licitar: [0xd8202a, 0xb8161f, 0xe03a44], kesten: [0x5a3420, 0x6a4028, 0x4a2a1a], slavlje: [0x4aa0ff, 0xffd23f, 0xff5a8a],
  struklji: [0xf0dca8, 0xe8c888, 0xf4ead0], caj: [0xc8282c, 0x2f8a46, 0xf4f0e6], ukrasi: [0xffd23f, 0xd8202a, 0x2f8a46], fuliranje: [0xa84a2a, 0xc86a3a, 0xf0c860],
  led: [0xf4f0e6, 0x7ab8e0, 0xc8602a], vidik: [0xf0dca8, 0xd89a4a, 0xc8282c], psici: [0xf4d8b0, 0xe07ab0, 0xd8a060],
};
export function kucica(G, g, s, id) {
  const drvo = 0x9a6a3e;
  const tam = 0x6b4526;
  G.dio(g, B(3.6, 0.16, 2.6), tam, 0, 0.08, 0);
  G.dio(g, B(3.4, 2.5, 0.12), drvo, 0, 1.3, -1.15);
  for (const q of [-1, 1]) {
    G.dio(g, B(0.12, 2.5, 2.4), drvo, q * 1.66, 1.3, 0);
    G.dio(g, B(0.16, 2.6, 0.16), tam, q * 1.66, 1.3, 1.15);
  }
  G.dio(g, B(3.4, 1.02, 0.12), drvo, 0, 0.6, 1.12);
  for (let i = -4; i <= 4; i++) G.dio(g, B(0.03, 1, 0.02), tam, i * 0.37, 0.6, 1.19).castShadow = false;
  G.dio(g, B(3.6, 0.1, 0.62), 0xb98a54, 0, 1.14, 1.3);
  G.dio(g, B(3.4, 0.4, 0.1), tam, 0, 2.45, 1.16);
  // krov sa snijegom i zakrivljenim rubom
  const kut = 0.62;
  for (const q of [-1, 1]) {
    G.dio(g, B(4.1, 0.12, 1.85), s.krov, 0, 3.05, q * 0.74, q * kut);
    G.dio(g, B(4.16, 0.14, 1.5), 0xf4f8fc, 0, 3.2, q * 0.62, q * kut);
  }
  for (const q of [-1, 1]) {
    const z = new THREE.BufferGeometry();
    z.setAttribute('position', new THREE.Float32BufferAttribute(q > 0 ? [0, 2.5, 1.2, 0, 2.5, -1.2, 0, 3.42, 0] : [0, 2.5, -1.2, 0, 2.5, 1.2, 0, 3.42, 0], 3));
    z.computeVertexNormals();
    G.dio(g, z, drvo, q * 1.68, 0, 0);
  }
  for (let i = 0; i < 13; i++) G.dio(g, S(0.13, 6, 4), 0xf4f8fc, -2 + i * 0.335, 2.52 - (i % 3) * 0.03, 1.5).castShadow = false;
  // girlanda i lampice
  for (let i = 0; i < 12; i++) G.dio(g, S(0.12, 6, 4), 0x2f7a46, -1.75 + i * 0.32, 2.24 - Math.sin((i / 11) * PI * 3) ** 2 * 0.14, 1.28).castShadow = false;
  for (let i = 0; i < 11; i++) G.dio(g, S(0.055, 6, 4), zar(DUGA[i % 5]), -1.6 + i * 0.32, 2.18 - Math.sin((i / 11) * PI * 3) ** 2 * 0.14, 1.4).castShadow = false;
  natpis(G, g, `${s.icon} ${s.ime}`, 3.2, 0.42, 0, 2.66, 1.36, 0, `#${s.krov.toString(16).padStart(6, '0')}`);
  G.dio(g, S(0.14, 8, 6), zar(0xffe0a0), 0, 2.2, 0.2);
  // roba na pultu
  const b = ROBA_BOJE[id] || ROBA_BOJE.fritule;
  for (let i = 0; i < 9; i++) {
    const x = -1.45 + i * 0.36;
    if (i % 3 === 0) {
      G.dio(g, C(0.2, 0.16, 0.12, 10), 0xe8e0d0, x, 1.25, 1.3);
      for (let k = 0; k < 5; k++) G.dio(g, S(0.075, 6, 4), b[k % 3], x + Math.cos(k * 1.3) * 0.09, 1.34 + (k === 4 ? 0.07 : 0), 1.3 + Math.sin(k * 1.3) * 0.09).castShadow = false;
    } else if (i % 3 === 1) G.dio(g, C(0.09, 0.07, 0.2, 9), b[i % 2], x, 1.29, 1.36);
    else G.dio(g, B(0.2, 0.26, 0.1), b[2], x, 1.32, 1.28, -0.2);
  }
  for (const [x, y] of [[-1.1, 1.75], [-0.4, 1.75], [0.4, 1.75], [1.1, 1.75]]) {
    G.dio(g, B(0.6, 0.05, 0.25), tam, x, y, -1);
    for (let k = -1; k <= 1; k++) G.dio(g, S(0.09, 6, 5), b[(k + 1) % 3], x + k * 0.19, y + 0.12, -1).castShadow = false;
  }
}

/** Barski stol s bačvom i toplim svjetlom. */
function stolic(G, x, z) {
  G.mjesto(x, z, 1.5, (g) => {
    G.dio(g, C(0.36, 0.32, 0.95, 12), 0x8a5f3a, 0, 0.48, 0);
    for (const y of [0.2, 0.75]) G.dio(g, C(0.375, 0.375, 0.06, 12), 0x4a4a4a, 0, y, 0);
    G.dio(g, C(0.5, 0.5, 0.06, 16), 0xb98a54, 0, 0.98, 0);
    G.dio(g, C(0.07, 0.06, 0.14, 8), 0xc8282c, 0.2, 1.08, 0.1);
    G.dio(g, C(0.07, 0.06, 0.14, 8), 0x2f7a46, -0.18, 1.08, -0.12);
    G.dio(g, S(0.08, 7, 5), zar(0xffc060), 0, 1.1, 0);
  }, { blagdan: true, doseg: 110 });
  G.blagdanKrug(x, z, 0.45, 1);
}

export function dodajAdvent(G) {
  const van = { stanovi: [] };
  // sudari blagdanskih stvari: miču se zajedno s njima
  const kol = [];
  let ima = true;
  G.blagdanKrug = (x, z, r, h, o) => kol.push(G.krug(x, z, r, h, o));
  G.blagdanBox = (x, z, w, d, ry, h, o) => kol.push(G.box(x, z, w, d, ry, h, o));
  van.sudari = (on) => {
    if (on === ima) return;
    ima = on;
    for (const c of kol) {
      if (on) {
        c.h = c.staroH;
        c.under = undefined;
      } else {
        c.staroH = c.h;
        c.h = -999; // iznad svega je, pa ne zaustavlja
        c.top = false;
      }
    }
  };

  // ================================================================ kućice
  for (const [id, s] of Object.entries(STANDOVI_ZG)) {
    G.mjesto(s.x, s.z, 3, (g) => kucica(G, g, s, id), { ry: s.ry, blagdan: true, doseg: 190 });
    // tri zida; pult je sprijeda, a prodavač stoji ispred njega sa strane kupaca
    G.blagdanBox(s.x, s.z, 3.6, 2.7, s.ry, 3.4);
  }

  // ================================================================ Trg: bor, vijenac i ulazni luk
  let bor = null;
  G.mjesto(ZG.bor.x, ZG.bor.z, 6, (g) => {
    bor = napraviBor({ h: 15, pokloni: 11 });
    g.add(bor.root);
  }, { blagdan: true, spoji: false, doseg: 330, ry: 0.6, update: (dt, t) => bor?.update(t) });
  G.blagdanKrug(ZG.bor.x, ZG.bor.z, 2.9, 12, { kind: 'tree' });

  // adventski vijenac oko Manduševca: četiri svijeće gore
  G.mjesto(ZG.mandusevac.x, ZG.mandusevac.z, 6, (g) => {
    const R = ZG.mandusevac.r + 0.15;
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * PI * 2;
      G.dio(g, S(0.42, 7, 5), i % 2 ? 0x2c6b40 : 0x357a4a, Math.cos(a) * R, 0.78 + (i % 3) * 0.06, Math.sin(a) * R).scale.set(1, 0.75, 1);
      if (i % 4 === 1) G.dio(g, S(0.17, 8, 6), i % 8 === 1 ? 0xd8202a : 0xf0c23a, Math.cos(a) * (R + 0.25), 1.05, Math.sin(a) * (R + 0.25));
      if (i % 2) G.dio(g, S(0.06, 5, 4), zar(0xffe9b0), Math.cos(a) * (R + 0.32), 0.92, Math.sin(a) * (R + 0.32)).castShadow = false;
    }
    g.userData.plam = [];
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4;
      const x = Math.cos(a) * R;
      const z = Math.sin(a) * R;
      G.dio(g, C(0.34, 0.36, 2.1, 14), 0x7a2a8a, x, 1.9, z);
      G.dio(g, C(0.42, 0.42, 0.14, 14), 0xf0c23a, x, 1.05, z);
      const p = giba(G.dio(g, new THREE.ConeGeometry(0.16, 0.6, 8), zar(0xffc24a), x, 3.3, z));
      p.castShadow = false;
      g.userData.plam.push(p);
    }
  }, { blagdan: true, update: (dt, t, g) => g.userData.plam?.forEach((p, i) => p.scale.set(1 + Math.sin(t * 9 + i) * 0.12, 1 + Math.sin(t * 7 + i * 2) * 0.16, 1)) });

  const luk = (x, z, ry, tekst, w = 9, boja = 0xb8262c) => {
    G.mjesto(x, z, 6, (g) => {
      for (const q of [-1, 1]) {
        G.dio(g, B(0.5, 5, 0.5), 0xf4f0e6, (q * w) / 2, 2.5, 0);
        for (let k = 0; k < 7; k++) G.dio(g, B(0.53, 0.3, 0.53), boja, (q * w) / 2, 0.5 + k * 0.7, 0, 0, 0, 0);
        G.dio(g, S(0.42, 12, 8), 0xf0c23a, (q * w) / 2, 5.3, 0);
      }
      G.dio(g, B(w, 0.9, 0.35), boja, 0, 5, 0);
      for (const q of [1, -1]) natpis(G, g, tekst, w - 0.8, 0.8, 0, 5, q * 0.19, q > 0 ? 0 : PI, `#${boja.toString(16).padStart(6, '0')}`);
      for (let i = 0; i <= 22; i++) for (const y of [4.5, 5.52]) G.dio(g, S(0.07, 5, 4), zar(DUGA[i % 5]), -w / 2 + (i * w) / 22, y, 0.1).castShadow = false;
    }, { ry, blagdan: true, doseg: 200 });
    for (const q of [-1, 1]) G.blagdanBox(x + (Math.cos(ry) * q * w) / 2, z - (Math.sin(ry) * q * w) / 2, 0.5, 0.5, ry, 5.5);
  };
  luk(36, 97.5, 0.05, '✨ ADVENT NA ZRINJEVCU ✨', 8);
  luk(-31, -44.6, 0.1, '⭐ TKALČIĆEVA ⭐', 7, 0x2f7a46);
  luk(103, -118, 0.15, '🐾 PSEĆI GRADIĆ 🐾', 7, 0xd8609a);

  // ================================================================ lampice preko ulica i trga
  const nizovi = [];
  const preko = (pts, kor, w, h, pro = 1) => {
    let ost = kor / 2;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1];
      const [bx, bz] = pts[i];
      const L = Math.hypot(bx - ax, bz - az);
      const nx = -(bz - az) / L;
      const nz = (bx - ax) / L;
      let s = ost;
      for (; s < L; s += kor) {
        const x = ax + ((bx - ax) * s) / L;
        const z = az + ((bz - az) * s) / L;
        const y = zgTlo(x, z) + h;
        nizovi.push([x - nx * w, y, z - nz * w, x + nx * w, y, z + nz * w, pro]);
      }
      ost = s - L;
    }
  };
  preko([[-60, 0], [-106, -1], [-163, -6], [-200, -7]], 9, 4.2, 7.4); // Ilica
  preko([[-31, -46], [-40, -58], [-43.5, -70], [-45, -82], [-41.5, -94], [-37, -106], [-34, -118], [-31, -130], [-31, -142], [-30, -154], [-32, -166], [-30.5, -190], [-31.5, -202], [-36, -226], [-41, -250]], 9, 2.7, 5, 0.6); // Tkalča
  preko([[-54, -46], [-60, -70], [-64.5, -106], [-64, -130], [-64.5, -142]], 11, 2.4, 5.2, 0.6); // Radićeva
  preko([[13, 30], [9, 74]], 9, 3, 7.2); // Praška
  preko([[-46, 47], [-105, 47]], 9, 2.8, 6.4); // Bogovićeva
  preko([[-150, -95], [-146, -150]], 11, 2.2, 5.2, 0.6); // Ćirilometodska
  // Trg: zvjezdasti šator lampica od vrha bora
  const by = zgTlo(ZG.bor.x, ZG.bor.z);
  for (const [x, z] of [[-41, 4], [-33, 12], [-20, 14], [-8, 12], [-6, -14], [-14, -21], [-30, -22], [-40, -12]]) nizovi.push([ZG.bor.x, by + 14.4, ZG.bor.z, x, zgTlo(x, z) + 6.2, z, 1.6]);
  // komad po komad, da se daleke ne crtaju
  const poK = new Map();
  for (const n of nizovi) {
    const k = `${Math.floor(n[0] / 60)},${Math.floor(n[2] / 60)}`;
    if (!poK.has(k)) poK.set(k, []);
    poK.get(k).push(n);
  }
  for (const [k, l] of poK) {
    const [i, j] = k.split(',').map(Number);
    let L = null;
    G.mjesto((i + 0.5) * 60, (j + 0.5) * 60, 44, (g) => {
      g.position.set(0, 0, 0);
      L = napraviLampice(l, 0.8);
      g.add(L.root);
    }, { spoji: false, blagdan: true, doseg: 170, update: (dt, t) => L?.update(t) });
  }

  // ================================================================ drvoredi u lampicama (Zrinjevac, Strossmayerov trg, Tomislavac, Trg)
  van.okitiStabla = (stabla) => {
    const po = new Map();
    for (const [x, z] of stabla) {
      const kv = kvartAt(x, z);
      if (!['zrinjevac', 'strossmayerov', 'trg', 'cvjetni', 'strossmayerovo', 'europski'].includes(kv)) continue;
      const k = `${Math.floor(x / 48)},${Math.floor(z / 48)}`;
      if (!po.has(k)) po.set(k, []);
      po.get(k).push([x, z, kv === 'zrinjevac' ? 1.35 : 1]);
    }
    const geo = new THREE.OctahedronGeometry(0.085, 0);
    for (const [k, l] of po) {
      const [i, j] = k.split(',').map(Number);
      const N = 26;
      G.mjesto((i + 0.5) * 48, (j + 0.5) * 48, 34, (g) => {
        g.position.y = 0;
        const d = new THREE.Object3D();
        const c = new THREE.Color();
        g.userData.m = [0, 1].map((q) => {
          const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), l.length * N);
          l.forEach(([x, z, s], b) => {
            const y = zgTlo(x, z);
            for (let n = 0; n < N; n++) {
              const u = (n + q * 0.5) / N;
              const deblo = u < 0.45;
              const a = u * 34 + b;
              const r = deblo ? 0.34 : 0.5 + Math.sin((u - 0.45) * 5.7) * 1.7;
              d.position.set(x - g.position.x + Math.cos(a) * r * s, y + (deblo ? 0.4 + u * 5.4 : 2.9 + (u - 0.45) * 4.6) * s, z - g.position.z + Math.sin(a) * r * s);
              d.updateMatrix();
              m.setMatrixAt(b * N + n, d.matrix);
              m.setColorAt(b * N + n, c.setHex(q ? 0xffe2a0 : 0xfff4dc));
            }
          });
          m.castShadow = false;
          g.add(m);
          return m;
        });
      }, { spoji: false, blagdan: true, doseg: 130, update: (dt, t, g) => g.userData.m?.forEach((m, q) => m.material.color.setScalar(0.95 + Math.sin(t * 1.8 + q * PI) * 0.35)) });
    }
  };

  // ================================================================ Ledeni park na Tomislavcu
  {
    const { x, z, rx, rz } = ZG.led;
    G.mjesto(x, z, 32, (g) => {
      const led = new THREE.Mesh(new THREE.RingGeometry(0.42, 1, 56, 1), new THREE.MeshLambertMaterial({ color: 0xcfe8f6, emissive: 0x1c3444, side: THREE.DoubleSide }));
      led.rotation.x = -PI / 2;
      led.scale.set(rx, rz, 1);
      led.position.y = 0.1;
      led.receiveShadow = true;
      g.add(led);
      for (const [k, h] of [[1, 0.62], [0.42, 0.5]]) for (let i = 0; i < 60; i++) {
        const a = (i / 60) * PI * 2;
        const X = Math.cos(a) * rx * k;
        const Z = Math.sin(a) * rz * k;
        if (k === 1 && (i % 30 < 2 || i % 30 > 28)) continue; // ulazi s istoka i zapada
        const a2 = ((i + 1) / 60) * PI * 2;
        const l = Math.hypot((Math.cos(a2) - Math.cos(a)) * rx * k, (Math.sin(a2) - Math.sin(a)) * rz * k);
        const ry = Math.atan2(-(Math.sin(a2) - Math.sin(a)) * rz, (Math.cos(a2) - Math.cos(a)) * rx);
        G.dio(g, B(l + 0.05, h, 0.14), i % 2 ? 0xf6fafd : 0x5aa8d8, (X + Math.cos(a2) * rx * k) / 2, h / 2, (Z + Math.sin(a2) * rz * k) / 2, 0, ry);
        if (i % 3 === 0) G.dio(g, S(0.1, 6, 4), zar(i % 2 ? 0xbfe8ff : 0xffe2a0), X, h + 0.12, Z).castShadow = false;
      }
      // zasniježene jelke i snjegović u sredini
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7;
        const X = Math.cos(a) * rx * 0.24;
        const Z = Math.sin(a) * rz * 0.28;
        for (const [r, h, y] of [[1.2, 1.8, 1.3], [0.85, 1.5, 2.3], [0.5, 1.2, 3.2]]) {
          G.dio(g, new THREE.ConeGeometry(r, h, 9), 0x2c6b44, X, y, Z);
          G.dio(g, new THREE.ConeGeometry(r * 0.62, h * 0.62, 9), 0xf2f7fc, X, y + h * 0.22, Z);
        }
      }
      for (const [r, y] of [[0.95, 0.8], [0.68, 2], [0.45, 2.9]]) G.dio(g, S(r, 14, 10), 0xf8fbff, 0, y, 0);
      G.dio(g, new THREE.ConeGeometry(0.09, 0.55, 7), 0xf08030, 0, 2.9, 0.6, PI / 2);
      for (const q of [-1, 1]) G.dio(g, S(0.06, 6, 5), 0x1c1c1c, q * 0.16, 3.05, 0.4);
      G.dio(g, C(0.42, 0.42, 0.1, 14), 0x22242c, 0, 3.3, 0);
      G.dio(g, C(0.28, 0.28, 0.5, 14), 0x22242c, 0, 3.55, 0);
      G.dio(g, new THREE.TorusGeometry(0.46, 0.12, 6, 14), 0xd8302c, 0, 2.5, 0, PI / 2);
    }, { blagdan: true, doseg: 220 });
    for (let i = 0; i < 60; i++) for (const k of [1, 0.42]) {
      if (k === 1 && (i % 30 < 2 || i % 30 > 28)) continue;
      const a = ((i + 0.5) / 60) * PI * 2;
      const l = Math.hypot(Math.sin(a) * rx * k, Math.cos(a) * rz * k) * ((PI * 2) / 60);
      G.blagdanBox(x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k, l + 0.1, 0.25, Math.atan2(-Math.cos(a) * rz, -Math.sin(a) * rx), 0.7, { kind: 'fence' });
    }
    van.naLedu = (px, pz) => {
      const e = ((px - x) / rx) ** 2 + ((pz - z) / rz) ** 2;
      return e < 0.97 && e > 0.19;
    };
  }

  // ================================================================ stolići uz štandove i ljudi koji uživaju
  van.stolici = [[-19.6, -15.6], [-11, -13.6], [16.6, -8.8], [9.6, -10.6], [-22, 8.6], [27.6, 146.6], [28.4, 137.6], [45.6, 243], [45.8, 251], [36.4, 346.8], [-181, -72.4], [-190, -72.2], [104, -177.4], [-112, 59]];
  for (const [x, z] of van.stolici) stolic(G, x, z);

  // ================================================================ pseći gradić
  KUCICE.forEach((k, i) => {
    G.mjesto(k.x, k.z, 3.5, (g) => {
      G.dio(g, B(3.4, 0.3, 3), 0x9b9488, 0, 0.05, 0);
      G.dio(g, B(3, 2, 2.6), k.zid, 0, 1.15, 0);
      for (const q of [-1, 1]) {
        G.dio(g, B(3.6, 0.16, 2.15), k.krov, 0, 2.75, q * 0.86, q * 0.72);
        G.dio(g, B(3.64, 0.14, 1.7), 0xf4f8fc, 0, 2.92, q * 0.72, q * 0.72);
        const z = new THREE.BufferGeometry();
        z.setAttribute('position', new THREE.Float32BufferAttribute(q > 0 ? [0, 2.1, 1.3, 0, 2.1, -1.3, 0, 3.3, 0] : [0, 2.1, -1.3, 0, 2.1, 1.3, 0, 3.3, 0], 3));
        z.computeVertexNormals();
        G.dio(g, z, k.zid, q * 1.5, 0, 0);
      }
      // okrugla pseća vrata, prozor sa srcem, dimnjak i kost iznad ulaza
      G.dio(g, new THREE.CircleGeometry(0.62, 22), 0x4a2e1c, -0.45, 0.95, 1.315);
      G.dio(g, new THREE.TorusGeometry(0.64, 0.09, 6, 22), 0xfaf4e4, -0.45, 0.95, 1.32);
      G.dio(g, B(0.62, 0.62, 0.08), zar(0xffd98a), 0.85, 1.35, 1.31).castShadow = false;
      G.dio(g, B(0.78, 0.09, 0.14), 0xfaf4e4, 0.85, 0.99, 1.34);
      for (const [a, b] of [[0, 0.62], [0.62, 0]]) G.dio(g, B(b ? 0.05 : 0.62, b ? 0.62 : 0.05, 0.1), 0xfaf4e4, 0.85, 1.35, 1.33, 0, 0, a * 0);
      G.dio(g, B(0.9, 0.12, 0.1), 0xfaf4e4, -0.45, 1.95, 1.36);
      for (const [x, y] of [[-0.92, 2.02], [-0.92, 1.88], [0.02, 2.02], [0.02, 1.88]]) G.dio(g, S(0.1, 7, 5), 0xfaf4e4, x, y, 1.36);
      G.dio(g, B(0.45, 1.1, 0.45), 0xb06a4a, 0.9, 3.2, -0.5);
      // vijenac i lampice uz rub krova
      G.dio(g, new THREE.TorusGeometry(0.22, 0.08, 6, 14), 0x2f7a46, 0.2, 1.7, 1.36);
      for (let q = 0; q < 10; q++) G.dio(g, S(0.055, 5, 4), zar(DUGA[(q + i) % 5]), -1.65 + q * 0.366, 1.98, 1.66).castShadow = false;
      // zdjelica
      G.dio(g, C(0.28, 0.2, 0.16, 12), DUGA[i % 5], -1.3, 0.28, 2);
    }, { ry: k.ry, doseg: 170 });
    G.box(k.x, k.z, 3.2, 2.8, k.ry, 3);
  });
  G.mjesto(GRADIC.x, GRADIC.z, 4, (g) => {
    // zdenac u obliku šape
    G.dio(g, C(2.1, 2.3, 0.55, 22), 0xcfc6b4, 0, 0.27, 0);
    G.dio(g, new THREE.CircleGeometry(1.9, 22), 0xbfe4f4, 0, 0.56, 0, -PI / 2);
    G.dio(g, C(0.3, 0.45, 1.2, 10), 0xcfc6b4, 0, 1, 0);
    const kost = 0xfaf4e4;
    G.dio(g, C(0.16, 0.16, 1.4, 10), kost, 0, 2, 0, 0, 0, PI / 2);
    for (const x of [-0.75, 0.75]) for (const y of [-0.16, 0.16]) G.dio(g, S(0.24, 9, 7), kost, x, 2 + y, 0);
  });
  G.krug(GRADIC.x, GRADIC.z, 2.3, 2.2);

  // ================================================================ teleporteri
  const portali = [];
  PORTALI.forEach((p, i) => {
    const { x, z, ry } = portalNa(i);
    G.mjesto(x, z, 3, (g) => {
      const kam = 0x8f8a9a;
      for (let k = 0; k <= 12; k++) {
        const a = (k / 12) * PI;
        G.dio(g, B(0.52, 0.62, 0.6), k % 2 ? kam : 0xa9a4b2, Math.cos(a) * 1.35, 1.75 + Math.sin(a) * 1.35, 0, 0, 0, a);
      }
      for (const q of [-1, 1]) for (let k = 0; k < 3; k++) G.dio(g, B(0.6, 0.6, 0.66), k % 2 ? kam : 0xa9a4b2, q * 1.36, 0.3 + k * 0.58, 0);
      G.dio(g, B(3.6, 0.16, 1.8), 0x77727f, 0, 0.08, 0.3);
      const o = new THREE.Shape();
      o.absarc(0, 0, 1.12, 0, PI);
      o.lineTo(-1.12, -1.6);
      o.lineTo(1.12, -1.6);
      const m = new THREE.ShaderMaterial({
        transparent: true, side: THREE.DoubleSide, depthWrite: false,
        uniforms: { uT: { value: 0 }, uB: { value: new THREE.Color(p.boja) } },
        vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uT; uniform vec3 uB; varying vec2 v;
void main(){ vec2 p = v - vec2(0.0, -0.3); float r = length(p); float a = atan(p.y, p.x);
float s = 0.5 + 0.5 * sin(a * 3.0 + r * 7.0 - uT * 2.6); float s2 = 0.5 + 0.5 * sin(a * 5.0 - r * 11.0 + uT * 1.7);
vec3 c = mix(uB * 0.55, vec3(1.0), s * s2 * 0.75) + uB * exp(-r * 2.2) * 0.8; gl_FragColor = vec4(c, 0.72 + 0.2 * s);
#include <colorspace_fragment>
}`,
      });
      const v = giba(new THREE.Mesh(new THREE.ShapeGeometry(o, 18), m));
      v.position.set(0, 1.75, 0);
      g.add(v);
      g.userData.v = v;
      for (const q of [1, -1]) natpis(G, g, `${p.icon} ${p.ime}`, 3.4, 0.5, 0, 3.72, q * 0.34, q > 0 ? 0 : PI, '#2a2438', '#ffe9b0');
    }, { ry, doseg: 200, update: (dt, t, g) => g.userData.v && (g.userData.v.material.uniforms.uT.value = t + i) });
    for (const q of [-1, 1]) G.box(x + q * 1.36, z, 0.62, 0.7, ry, 3);
    portali.push({ ...p, x, z });
  });
  van.portali = portali;
  // putokaz s Trga prema teleporterima
  G.mjesto(43, -1.5, 2, (g) => {
    G.dio(g, C(0.08, 0.11, 3.2, 8), 0x6b4526, 0, 1.6, 0);
    natpis(G, g, '🌀 TELEPORTERI ➜', 2.6, 0.5, 0.4, 2.8, 0.06, 0, '#2a2438', '#ffe9b0');
    natpis(G, g, '⬅ 🎄 TRG', 2.2, 0.42, -0.2, 2.25, 0.06, 0, '#7a2420');
  }, { ry: 0.1 });
  G.krug(43, -1.5, 0.2, 3.2);

  // pokloni na nekoliko mjesta, čisto za oko
  [[-31, 5.4], [31.5, -4], [-120, 42.4], [44.8, 153], [56, 236], [-132, -161]].forEach(([x, z], i) => {
    G.mjesto(x, z, 1.5, (g) => {
      for (let k = 0; k < 3; k++) {
        const p = poklonPoRedu(i + k * 2, 0.6 + k * 0.15, 0.6 + k * 0.12);
        p.position.set((k - 1) * 0.75, 0, (k % 2) * 0.55);
        p.rotation.y = k;
        p.userData.odvojeno = true; // već je spojen i ima svoje boje
        g.add(p);
      }
    }, { blagdan: true, doseg: 80 });
    G.blagdanKrug(x, z, 1, 0.8);
  });
  return van;
}
