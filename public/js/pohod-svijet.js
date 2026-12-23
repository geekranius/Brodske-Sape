// Pohodi čopora: 3D. Predvorje (stalni svijet s tri portala), portal u Brodu i svijet pohoda koji se
// svaki put izgradi iz rasporeda (pohod-logika.js: slozi). Sedam tema: pet tamnica i dva svijeta vani.
// Zagonetke i čuvar imaju svoje 3D u pohod-zagonetke.js.
import * as THREE from 'three';
import { boxCollider, circleCollider, attachPhysics } from './physics.js';
import { canvasTex, glyphTexture, spriteOf, rnd, brickTex, marbleTex, plankFloorTex, grassTex, iceTex, snowFloorTex } from './tamnica.js';
import { HODNIK, ZAGONETKE, SMJER, tlo, tockeSobe, zakret, globalno, imeTamnice } from './pohod-logika.js';
import { DUBOKE } from './dungeoni.js';
import { PREDVORJE_ZONES, PREDVORJE_SPAWN, PREDVORJE_IZLAZ, PREDVORJE_PLOCA, PORTALI, POHOD_ZONES, POHOD_SPAWN, POHOD_ULAZ } from './pohod-sadrzaj.js';
import { prikazZagonetke } from './pohod-zagonetke.js';

const OFF = -50; // visina isključenog sudara (otvorena vrata)
const ZID_H = 5.6;

// ------------------------------------------------------------------ slaganje geometrije
// Svi nepomični dijelovi sobe s istim materijalom spoje se u jednu mrežu: malo crtanja i na mobitelu.
const V = new THREE.Vector3();
const N = new THREE.Vector3();
class Slagalica {
  constructor() {
    this.po = new Map();
  }

  dodaj(geo, mat, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    if (!this.po.has(mat)) this.po.set(mat, []);
    this.po.get(mat).push({ geo, m });
  }

  zavrsi(grupa, { sjena = true } = {}) {
    for (const [mat, dijelovi] of this.po) {
      const poz = [];
      const nor = [];
      const uv = [];
      const ind = [];
      for (const { geo, m } of dijelovi) {
        const p = geo.attributes.position;
        const n = geo.attributes.normal;
        const u = geo.attributes.uv;
        const od = poz.length / 3;
        const nm = new THREE.Matrix3().getNormalMatrix(m);
        for (let i = 0; i < p.count; i++) {
          V.fromBufferAttribute(p, i).applyMatrix4(m);
          N.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
          poz.push(V.x, V.y, V.z);
          nor.push(N.x, N.y, N.z);
          uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
        }
        if (geo.index) for (let i = 0; i < geo.index.count; i++) ind.push(od + geo.index.getX(i));
        else for (let i = 0; i < p.count; i++) ind.push(od + i);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(ind);
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = sjena && !mat.transparent && mat.type !== 'MeshBasicMaterial';
      mesh.receiveShadow = true;
      mesh.userData.razmakIgnore = true;
      grupa.add(mesh);
    }
    this.po.clear();
  }
}

/** Kutija čija se tekstura ponavlja svaka 4 m, bez obzira na veličinu. */
function kutija(w, h, d, korak = 4) {
  const g = new THREE.BoxGeometry(w, h, d);
  const u = g.attributes.uv;
  const mj = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < u.count; i++) {
    const [a, b] = mj[Math.floor(i / 4)];
    u.setXY(i, (u.getX(i) * a) / korak, (u.getY(i) * b) / korak);
  }
  return g;
}

// zajednički oblici (ne brišu se kad se pohod rastavi)
const G = {
  kugla: new THREE.SphereGeometry(1, 10, 8),
  kristal: new THREE.OctahedronGeometry(1, 0),
  stozac: new THREE.ConeGeometry(1, 1, 7),
  valjak: new THREE.CylinderGeometry(1, 1, 1, 12),
  bacva: new THREE.CylinderGeometry(0.85, 0.85, 1, 12),
  kocka: new THREE.BoxGeometry(1, 1, 1),
  kamen: new THREE.IcosahedronGeometry(1, 0),
  luk: new THREE.TorusGeometry(1, 0.12, 7, 18, Math.PI),
  prsten: new THREE.TorusGeometry(1, 0.08, 7, 28),
  klobuk: new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
  latica: new THREE.SphereGeometry(1, 8, 6),
};
const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const sjaj = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });

// ------------------------------------------------------------------ teksture samo za pohode
function stijenaTex(baza, zile, seed) {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(seed);
    ctx.fillStyle = baza;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) {
      const v = r();
      ctx.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
      const x = r() * s;
      const y = r() * s;
      const w = 18 + r() * 46;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) ctx.lineTo(x + (r() - 0.3) * w, y + (r() - 0.3) * w);
      ctx.fill();
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      ctx.strokeStyle = zile;
      ctx.lineWidth = 1 + r() * 4;
      ctx.beginPath();
      let x = r() * s;
      let y = r() * s;
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (r() - 0.5) * 60;
        y += r() * 36;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}
function plociceTex(baza, fuga, seed) {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(seed);
    ctx.fillStyle = fuga;
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = baza;
        ctx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
        ctx.fillStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.12})` : `rgba(0,0,0,${r() * 0.12})`;
        ctx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
      }
    }
  });
}
function zemljaTex() {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(83);
    ctx.fillStyle = '#6b4a2e';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1100; i++) {
      const v = r();
      ctx.fillStyle = v > 0.7 ? 'rgba(170,125,80,0.45)' : v > 0.35 ? 'rgba(40,24,12,0.3)' : 'rgba(110,150,60,0.4)';
      ctx.fillRect(r() * s, r() * s, 2 + r() * 5, 2 + r() * 4);
    }
  });
}
function daskeTex() {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(87);
    for (let x = 0; x < 4; x++) {
      const v = 0.85 + r() * 0.25;
      ctx.fillStyle = `rgb(${Math.round(168 * v)},${Math.round(116 * v)},${Math.round(66 * v)})`;
      ctx.fillRect(x * 64, 0, 64, s);
      ctx.fillStyle = 'rgba(50,28,12,0.7)';
      ctx.fillRect(x * 64, 0, 3, s);
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = 'rgba(70,40,18,0.22)';
        ctx.fillRect(x * 64 + 8 + r() * 48, r() * s, 2, 30 + r() * 80);
      }
    }
  });
}
function oblakTex() {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(91);
    ctx.fillStyle = '#e6effc';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      const x = r() * s;
      const y = r() * s;
      const R = 14 + r() * 34;
      for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) {
        const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R);
        g.addColorStop(0, 'rgba(255,255,255,0.75)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x + dx - R, y + dy - R, R * 2, R * 2);
      }
    }
  });
}
const sjajTex = (() => {
  let t = null;
  return () => (t ||= canvasTex(64, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }));
})();
export function aureola(boja, vel, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sjajTex(), color: boja, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.set(vel, vel, 1);
  s.userData.razmakIgnore = true;
  return s;
}

// ------------------------------------------------------------------ teme
// Materijali jedne teme naprave se jednom i ostanu (teksture su skupe, a tema se često ponovi).
const IZGLED = {
  opeka: { zid: brickTex, pod: plankFloorTex, rub: 0x4a3226, svjetlo: 0xffb347, magla: [0x2b1f19, 26, 92], jama: 0xff7a2f, kamen: 0x9a5a44, mood: 'cave', sam: 0x4a2c1c },
  kristal: { zid: () => stijenaTex('#3a2f63', 'rgba(170,140,255,0.4)', 71), pod: () => plociceTex('#4d4380', '#2b2350', 73), rub: 0x6a58b8, svjetlo: 0xb79cff, magla: [0x211a42, 26, 92], jama: 0x8f5cff, kamen: 0x7d6ad0, mood: 'cave', sam: 0x5c4a8c },
  led: { ton: 0xb9d6ff, zid: iceTex, pod: snowFloorTex, rub: 0xbfe3f2, svjetlo: 0xd6f4ff, magla: [0x9fc9de, 30, 110], jama: 0x4fb8ea, kamen: 0xbfe6f5, mood: 'cave', sam: 0x5f8fb4 },
  korijen: { zid: () => stijenaTex('#4b3a26', 'rgba(140,100,55,0.75)', 77), pod: () => stijenaTex('#5a5a30', 'rgba(120,150,70,0.35)', 79), rub: 0x6d4c2c, svjetlo: 0xb6ff8a, magla: [0x20261a, 26, 92], jama: 0x58c46a, kamen: 0x7a6a4a, mood: 'cave', sam: 0x46502a },
  mramor: { zid: () => marbleTex(33), pod: () => plociceTex('#cfc7b4', '#8fa8a4', 81), rub: 0xc9b98f, svjetlo: 0x9ff0e4, magla: [0x3d5454, 28, 100], jama: 0x2fb6b0, kamen: 0xd6ccb6, mood: 'cave', sam: 0x3c4a46 },
  oblaci: { zid: () => plociceTex('#dfe7f5', '#c6a858', 85), pod: () => plociceTex('#f2f5fb', '#d9bf78', 85), rub: 0xe3c06a, svjetlo: 0xfff0b0, magla: [0xcfe2fa, 70, 260], jama: 0xffffff, kamen: 0xe9eefb, mood: 'day', vani: true },
  vrt: { zid: daskeTex, pod: zemljaTex, rub: 0x8a5a30, svjetlo: 0xfff0a0, magla: [0xd4e8bd, 70, 250], jama: 0x7fae4a, kamen: 0x9a9384, mood: 'day', vani: true },
};
// tamnice same malo sjaje svojom bojom: podzemno svjetlo je toplo i slabo, pa bi led bio smeđ
const povrsina = (T, map) => lam(T.ton || 0xffffff, { map, ...(T.sam ? { emissive: T.sam, emissiveMap: map } : {}) });
const matCache = new Map();
function materijali(tema) {
  if (matCache.has(tema)) return matCache.get(tema);
  const T = IZGLED[tema];
  const M = {
    T, tema,
    zid: povrsina(T, T.zid()),
    pod: povrsina(T, T.pod()),
    rub: lam(T.rub),
    svjetlo: sjaj(T.svjetlo),
    kamen: lam(T.kamen, { flatShading: true }),
    tamno: lam(0x2a2320),
    drvo: lam(0x7a5230),
    zlato: lam(0xf2c14e, { emissive: 0x4a3200 }),
    bijelo: lam(0xffffff, { emissive: 0x333a44 }),
    crveno: lam(0xc8402f),
    zeleno: lam(0x5aa83c),
    tzeleno: lam(0x3f7f2e),
    naranca: lam(0xf08a2c),
    svj1: lam(0xa98bff, { emissive: 0x5a35c8, flatShading: true }),
    svj2: lam(0x6fe3ff, { emissive: 0x1f7fa8, flatShading: true }),
    led: lam(0xd3f2ff, { emissive: 0x27607a, flatShading: true }),
    gljiva: lam(0x9dff8a, { emissive: 0x2f9a3a }),
    stabljika: lam(0xe9dcc0),
    jama: sjaj(T.jama, { transparent: true, opacity: 0.85 }),
    more: T.vani ? lam(0xffffff, { map: tema === 'oblaci' ? oblakTex() : grassTex() }) : null,
  };
  matCache.set(tema, M);
  return M;
}

// ukrasi po temi: svaki stoji uza zid ili rub i dobiva mjesto (x, z) koje ne smeta zagonetki
const UKRASI = {
  opeka: (S, M, x, z, r) => {
    const n = 1 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const px = x + (i === 1 ? 0.95 : i === 2 ? 0.45 : 0);
      const py = i === 2 ? 1.65 : 0.55;
      const pz = z + (i === 1 ? 0.3 : 0.1);
      S.dodaj(G.bacva, M.drvo, px, py, pz, { sx: 0.55, sy: 1.1, sz: 0.55 });
      for (const o of [-0.3, 0.3]) S.dodaj(G.bacva, M.tamno, px, py + o, pz, { sx: 0.58, sy: 0.08, sz: 0.58 });
    }
  },
  kristal: (S, M, x, z, r) => {
    for (let i = 0; i < 6; i++) {
      const v = 0.3 + r() * 0.5;
      S.dodaj(G.kristal, i % 3 ? M.svj1 : M.svj2, x + (r() - 0.5) * 1.6, v * 1.6, z + (r() - 0.5) * 1.6, { sx: v * 0.6, sy: v * 2.6, sz: v * 0.6, rx: (r() - 0.5) * 0.7, rz: (r() - 0.5) * 0.7, ry: r() * 3 });
    }
  },
  led: (S, M, x, z, r) => {
    for (let i = 0; i < 4; i++) {
      const v = 0.7 + r() * 1.5;
      S.dodaj(G.stozac, M.led, x + (r() - 0.5) * 1.5, v / 2, z + (r() - 0.5) * 1.5, { sx: 0.32, sy: v, sz: 0.32, ry: r() * 3 });
    }
    S.dodaj(G.kugla, M.bijelo, x, 0, z, { sx: 1.2, sy: 0.35, sz: 1.1 });
  },
  korijen: (S, M, x, z, r) => {
    for (let i = 0; i < 4; i++) {
      const v = 0.4 + r() * 0.8;
      const px = x + (r() - 0.5) * 1.6;
      const pz = z + (r() - 0.5) * 1.6;
      S.dodaj(G.valjak, M.stabljika, px, v / 2, pz, { sx: 0.12, sy: v, sz: 0.12 });
      S.dodaj(G.klobuk, M.gljiva, px, v - 0.05, pz, { sx: 0.25 + v * 0.35, sy: 0.3, sz: 0.25 + v * 0.35 });
    }
    S.dodaj(G.luk, M.drvo, x, -0.1, z, { s: 1.3, ry: r() * 3 });
  },
  mramor: (S, M, x, z, r) => {
    const slomljen = r() < 0.4;
    const v = slomljen ? 1.3 + r() * 1.2 : 4.6;
    S.dodaj(G.kocka, M.rub, x, 0.2, z, { sx: 1.5, sy: 0.4, sz: 1.5 });
    S.dodaj(G.valjak, M.kamen, x, 0.4 + v / 2, z, { sx: 0.5, sy: v, sz: 0.5 });
    if (!slomljen) S.dodaj(G.kocka, M.rub, x, 0.5 + v, z, { sx: 1.4, sy: 0.35, sz: 1.4 });
    else S.dodaj(G.valjak, M.kamen, x + 1.1, 0.42, z + 0.5, { sx: 0.42, sy: 1.1, sz: 0.42, rz: Math.PI / 2, ry: r() * 3 });
  },
  oblaci: (S, M, x, z, r) => {
    if (r() < 0.5) {
      S.dodaj(G.valjak, M.zlato, x, 1.3, z, { sx: 0.09, sy: 2.6, sz: 0.09 });
      S.dodaj(G.kugla, M.svjetlo, x, 2.85, z, { s: 0.36 });
      S.dodaj(G.prsten, M.zlato, x, 2.85, z, { s: 0.5, rx: Math.PI / 2 });
    } else for (let i = 0; i < 5; i++) S.dodaj(G.kugla, M.bijelo, x + (r() - 0.5) * 1.8, 0.35 + r() * 0.5, z + (r() - 0.5) * 1.8, { s: 0.5 + r() * 0.4 });
  },
  vrt: (S, M, x, z, r) => {
    const v = r();
    if (v < 0.4) {
      // divovska mrkva
      S.dodaj(G.stozac, M.naranca, x, 0.8, z, { sx: 0.75, sy: 2.6, sz: 0.75, rx: Math.PI });
      for (let i = 0; i < 5; i++) S.dodaj(G.stozac, M.zeleno, x + Math.cos(i * 1.26) * 0.3, 3, z + Math.sin(i * 1.26) * 0.3, { sx: 0.14, sy: 2.2, sz: 0.14, rx: Math.sin(i * 1.26) * 0.35, rz: -Math.cos(i * 1.26) * 0.35 });
    } else if (v < 0.75) {
      // tratinčica
      S.dodaj(G.valjak, M.tzeleno, x, 1.7, z, { sx: 0.11, sy: 3.4, sz: 0.11 });
      for (let i = 0; i < 9; i++) S.dodaj(G.latica, M.bijelo, x + Math.cos(i * 0.698) * 0.75, 3.45, z + Math.sin(i * 0.698) * 0.75, { sx: 0.45, sy: 0.08, sz: 0.2, ry: -i * 0.698 });
      S.dodaj(G.kugla, M.zlato, x, 3.5, z, { sx: 0.4, sy: 0.22, sz: 0.4 });
    } else {
      // muhara
      S.dodaj(G.valjak, M.stabljika, x, 0.8, z, { sx: 0.35, sy: 1.6, sz: 0.35 });
      S.dodaj(G.klobuk, M.crveno, x, 1.5, z, { sx: 1.3, sy: 0.95, sz: 1.3 });
      for (let i = 0; i < 6; i++) S.dodaj(G.kugla, M.bijelo, x + Math.cos(i * 1.05) * 0.85, 2.05, z + Math.sin(i * 1.05) * 0.85, { sx: 0.17, sy: 0.08, sz: 0.17 });
    }
  },
};

// ------------------------------------------------------------------ svijet pohoda
export function createPohodWorld(scene) {
  const root = new THREE.Group();
  root.name = 'pohodWorld';
  scene.add(root);
  const colliders = [];
  const bounds = { minX: -30, maxX: 30, minZ: -30, maxZ: 30 };
  const st = { i: 0, s: {} };
  let L = null;
  let M = null;
  let grupe = [];
  let vrata = [];
  let nadvoji = [];
  let prikazi = [];
  let zlatne = [];
  let plamen = [];
  let more = null;
  let cestice = null;

  const world = attachPhysics({
    id: 'pohod', root, colliders, bounds, roads: [], zones: POHOD_ZONES, spawn: POHOD_SPAWN,
    groundHeight: (x, z) => (L ? tlo(L, st, x, z) : 0),
    isWater: () => false,
    zoneAt: () => POHOD_ZONES[0],
    fog: { color: 0x211a42, near: 26, far: 90 },
    moci: false, // moći bi preskočile zagonetke
    mood: 'cave', noAmbient: true, noExplore: true, noNav: true,
    waterY: -60, swimYAt: () => -60, waterSurfaceAt: () => -60,
    map: { water: [], ponds: [], bg: '#2a2440' },
    name: 'Pohod čopora',
    update,
  });

  function rastavi() {
    for (const p of prikazi) p?.ugasi?.();
    const trajni = new Set([...Object.values(G), ...(M ? Object.values(M) : [])]);
    root.traverse((o) => {
      if (o.geometry && !trajni.has(o.geometry) && !o.geometry.userData?.trajna) o.geometry.dispose();
      for (const m of [].concat(o.material || [])) if (!trajni.has(m) && !m.userData?.trajna) m.dispose();
    });
    root.clear();
    colliders.length = 0;
    grupe = [];
    vrata = [];
    nadvoji = [];
    prikazi = [];
    zlatne = [];
    plamen = [];
    more = null;
    cestice = null;
  }

  /** Izgradi pohod iz rasporeda. */
  world.slozi = (novi) => {
    rastavi();
    L = novi;
    world.L = L;
    M = materijali(L.tema);
    Object.assign(bounds, L.bounds);
    const T = M.T;
    const [boja, blizu, daleko] = T.magla;
    world.mood = T.mood;
    world.fog = L.mijene.includes('tama') ? { color: 0x05040a, near: 5, far: 26 }
      : L.mijene.includes('magla') ? { color: new THREE.Color(boja).lerp(new THREE.Color(0xc8ccd8), 0.45).getHex(), near: 4, far: 21 }
        : { color: boja, near: blizu, far: daleko };
    world.map.bg = `#${new THREE.Color(boja).lerp(new THREE.Color(0x000000), 0.35).getHexString()}`;
    world.name = imeTamnice(L);
    st.i = 0;
    st.s = {};
    const r = rnd(L.seed ^ 0x51ed);
    for (const soba of L.sobe) gradiSobu(soba, r);
    for (const h of L.hodnici) gradiHodnik(h, r);
    // karta: sobe i prolazi
    world.roads.length = 0;
    for (const s of L.sobe) world.roads.push({ x: s.cx, z: s.cz, w: s.s * 2, d: s.s * 2, color: s.tip === 'cuvar' ? 'rgba(255,206,122,.55)' : 'rgba(214,200,240,.38)' });
    for (const h of L.hodnici) {
      const uz = h.h % 2 === 0;
      world.roads.push({ x: (h.a.x + h.b.x) / 2, z: (h.a.z + h.b.z) / 2, w: uz ? HODNIK : h.duljina, d: uz ? h.duljina : HODNIK, color: 'rgba(214,200,240,.28)' });
    }
    if (M.more) {
      const g = new THREE.PlaneGeometry(1400, 1400);
      const u = g.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 40, u.getY(i) * 40);
      more = new THREE.Mesh(g, M.more);
      more.rotation.x = -Math.PI / 2;
      more.position.y = L.tema === 'oblaci' ? -20 : -13;
      root.add(more);
      if (L.tema === 'oblaci') for (let i = 0; i < 26; i++) oblak(r);
    }
    zrak(r);
    osvjeziVidljivost();
  };

  function oblak(r) {
    const g = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(G.kugla, M.bijelo);
      m.position.set((r() - 0.5) * 12, (r() - 0.5) * 2, (r() - 0.5) * 7);
      m.scale.set(4 + r() * 4, 2 + r() * 1.6, 3 + r() * 3);
      g.add(m);
    }
    const x = L.bounds.minX - 40 + r() * (L.bounds.maxX - L.bounds.minX + 80);
    const z = L.bounds.minZ - 40 + r() * (L.bounds.maxZ - L.bounds.minZ + 80);
    g.position.set(x, -14 - r() * 5, z);
    g.userData.brzina = 0.3 + r() * 0.7;
    root.add(g);
    plamen.push({ oblak: g });
  }

  // sitne čestice u zraku (prašina, pahulje, iskre, pelud): prate psa
  function zrak(r) {
    const n = 90;
    const poz = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) poz[i] = r();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ color: M.T.svjetlo, size: L.tema === 'led' ? 0.13 : 0.1, map: sjajTex(), transparent: true, opacity: 0.75, depthWrite: false });
    cestice = { o: new THREE.Points(g, m), poz, pad: L.tema === 'led' ? -0.8 : 0.25 };
    cestice.o.frustumCulled = false;
    root.add(cestice.o);
  }

  function gradiSobu(soba, r) {
    const g = new THREE.Group();
    g.position.set(soba.cx, soba.y, soba.cz);
    g.rotation.y = zakret(soba);
    root.add(g);
    const S = new Slagalica();
    const s = soba.s;
    const jama = ZAGONETKE[soba.tip]?.jama;
    const T = M.T;
    const deb = jama ? 8 : T.vani ? 2.4 : 1.2;
    // pod: jedna ploča ili dvije s ponorom između
    const komadi = jama ? [[-s, jama[0]], [jama[1], s]] : [[-s, s]];
    for (const [z1, z2] of komadi) {
      S.dodaj(kutija(s * 2, deb, z2 - z1), M.pod, 0, -deb / 2, (z1 + z2) / 2);
      if (T.vani) {
        // rub otoka ili drvene gredice
        for (const [x, z, w, d] of [[-s, (z1 + z2) / 2, 0.5, z2 - z1], [s, (z1 + z2) / 2, 0.5, z2 - z1], [0, z1, s * 2, 0.5], [0, z2, s * 2, 0.5]]) S.dodaj(kutija(w + 0.02, deb + 0.1, d + 0.02), M.zid, x, -deb / 2 + 0.01, z);
        if (L.tema === 'oblaci') S.dodaj(G.stozac, M.kamen, 0, -deb - 5, (z1 + z2) / 2, { sx: s * 1.15, sy: 10, sz: ((z2 - z1) / 2) * 1.25, rx: Math.PI, ry: 0.4 });
        else for (const sx of [-1, 1]) for (const z of [z1 + 1, z2 - 1]) S.dodaj(G.kocka, M.drvo, sx * (s - 1), -deb - 5, z, { sx: 1, sy: 10.4, sz: 1 });
      }
    }
    if (jama) {
      if (!T.vani) S.dodaj(G.kocka, M.jama, 0, -8, 0, { sx: s * 2, sy: 0.1, sz: jama[1] - jama[0] });
      for (const z of jama) S.dodaj(kutija(s * 2, 0.16, 0.45), M.rub, 0, 0.02, z + (z < 0 ? -0.22 : 0.22));
    }
    // zidovi: strana = [smjer, otvor?]
    const otvori = new Set();
    if (soba.i > 0) otvori.add(2);
    if (soba.i < L.sobe.length - 1) otvori.add(soba.izlaz);
    for (let k = 0; k < 4; k++) {
      const dijelovi = otvori.has(k) ? [[-(s + HODNIK / 2) / 2, s - HODNIK / 2], [(s + HODNIK / 2) / 2, s - HODNIK / 2]] : [[0, s * 2 + 1]];
      for (const [t, dulj] of dijelovi) {
        const [dx, dz] = SMJER[k];
        const x = dx * (s + 0.5) + (dz ? t : 0);
        const z = dz * (s + 0.5) + (dx ? t : 0);
        const w = dx ? 1 : dulj;
        const d = dx ? dulj : 1;
        const p = globalno(soba, x, z);
        colliders.push(boxCollider(p.x, p.z, w, d, zakret(soba), 60, { kind: 'zid' }));
        if (T.vani) ograda(S, x, z, w, d, r, !!jama);
        else {
          const dolje = jama ? 8 : 1.2;
          S.dodaj(kutija(w, ZID_H + dolje, d), M.zid, x, (ZID_H - dolje) / 2, z);
          S.dodaj(kutija(w + 0.3, 0.45, d + 0.3), M.rub, x, ZID_H + 0.1, z);
          if (!jama) S.dodaj(kutija(w + 0.16, 0.35, d + 0.16), M.rub, x, 0.17, z);
        }
      }
      // luk iznad prolaza
      if (otvori.has(k)) {
        const [dx, dz] = SMJER[k];
        const ry = dx ? Math.PI / 2 : 0;
        const lx = dx * (s + 0.5);
        const lz = dz * (s + 0.5);
        for (const q of [-1, 1]) S.dodaj(G.kocka, M.rub, lx + (dz ? q * (HODNIK / 2 + 0.3) : 0), 1.9, lz + (dx ? q * (HODNIK / 2 + 0.3) : 0), { sx: 0.75, sy: 3.9, sz: 0.75, ry });
        // nadvoj je zasebna mreža: sakrije se kad je između kamere i psa
        const N2 = new Slagalica();
        N2.dodaj(G.kocka, M.rub, lx, 4.1, lz, { sx: HODNIK + 2, sy: 0.65, sz: 0.95, ry });
        if (!T.vani) N2.dodaj(kutija(HODNIK, ZID_H - 4.3, 0.9), M.zid, lx, (ZID_H + 4.3) / 2, lz, { ry });
        const ng = new THREE.Group();
        N2.zavrsi(ng);
        g.add(ng);
        const sred = globalno(soba, lx, lz);
        const van = globalno(soba, lx + dx, lz + dz);
        nadvoji.push({ g: ng, x: sred.x, z: sred.z, nx: van.x - sred.x, nz: van.z - sred.z });
      }
    }
    // svjetiljke uza zidove (bez pravih svjetala: plamen + sjaj)
    const lampe = [];
    for (const sx of [-1, 1]) for (const z of soba.s > 11 ? [-7.5, 7.5] : [0]) lampe.push([sx * (s - 0.15), z]);
    for (const [x, z] of lampe) {
      if ((jama && z > jama[0] - 0.5 && z < jama[1] + 0.5) || Math.abs(z) < 3 && otvori.has(x < 0 ? 3 : 1)) continue;
      if (!T.vani) S.dodaj(G.kocka, M.tamno, x, 2.5, z, { sx: 0.16, sy: 0.8, sz: 0.16 });
      const f = new THREE.Mesh(G.kugla, M.svjetlo);
      f.scale.setScalar(0.17);
      f.position.set(x - Math.sign(x) * 0.22, T.vani ? 1.55 : 3, z);
      const h = aureola(T.svjetlo, 3.4, 0.6);
      h.position.copy(f.position);
      g.add(f, h);
      plamen.push({ f, h, ph: r() * 9 });
    }
    // ukrasi u kutovima i uza zidove, dalje od svega važnog
    const vazno = [...tockeSobe(soba), ...L.zlatne.filter((q) => q.soba === soba.i)];
    const mjesta = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mjesta.push([sx * (s - 1.5), sz * (s - 1.5)], [sx * (s - 1.5), sz * (s - 5.2)], [sx * (s - 5.6), sz * (s - 1.5)]);
    let stavljeno = 0;
    for (const [x, z] of mjesta.sort(() => r() - 0.5)) {
      if (stavljeno >= (soba.tip === 'start' ? 3 : 5)) break;
      if (jama && z > jama[0] - 1.6 && z < jama[1] + 1.6) continue;
      if (vazno.some((q) => Math.hypot(q.x - x, q.z - z) < 2.9)) continue;
      if (soba.tip === 'straza' && Math.abs(z) < 8) continue; // staza valjaka mora biti čista
      stavljeno += 1;
      UKRASI[L.tema](S, M, x, z, r);
      const p = globalno(soba, x, z);
      colliders.push(circleCollider(p.x, p.z, 1, soba.y + 4, { kind: 'ukras' }));
    }
    S.zavrsi(g);
    // natpis zagonetke iznad izlaza (ili iznad čuvara)
    const Z = ZAGONETKE[soba.tip];
    let znak = null;
    if (soba.tip !== 'cuvar') {
      const [dx, dz] = SMJER[soba.izlaz];
      znak = spriteOf(glyphTexture(Z ? Z.icon : '🐾', '#ffffff', 'rgba(24,18,40,0.82)'), 1.5);
      znak.position.set(dx * (s + 0.2), 5.4, dz * (s + 0.2));
      znak.userData.razmakIgnore = true;
      g.add(znak);
    }
    grupe[soba.i] = g;
    prikazi[soba.i] = Z ? prikazZagonetke(soba, g, { L, M, G, boja: T.svjetlo, aureola, colliders, lam, sjaj }) : null;
    // zlatne šape
    L.zlatne.forEach((q, k) => {
      if (q.soba !== soba.i) return;
      const o = spriteOf(glyphTexture('🐾', '#ffd23f'), 1.1);
      const h = aureola(0xffd23f, 2.6, 0.6);
      const zg = new THREE.Group();
      zg.add(h, o);
      zg.position.set(q.x, 1.1, q.z);
      g.add(zg);
      zlatne[k] = zg;
    });
  }

  // vani: pahuljasti rub oblaka ili divovska trava; sudar je isti kao zid
  function ograda(S, x, z, w, d, r, tanka) {
    const dulj = Math.max(w, d);
    const n = Math.ceil(dulj / (L.tema === 'oblaci' ? 1.5 : 0.8));
    for (let i = 0; i < n; i++) {
      const t = -dulj / 2 + ((i + 0.5) * dulj) / n;
      const px = x + (w > d ? t : 0) + (r() - 0.5) * 0.3;
      const pz = z + (w > d ? 0 : t) + (r() - 0.5) * 0.3;
      if (tanka && Math.abs(pz) < 6 && w < d) {
        // uz ponor samo zlatno uže / tanka vlat, da se vidi dubina
        if (i % 3 === 0) S.dodaj(G.valjak, M.rub, px, 0.2, pz, { sx: 0.07, sy: 1.6, sz: 0.07 });
        continue;
      }
      if (L.tema === 'oblaci') S.dodaj(G.kugla, M.bijelo, px, 0.15 + r() * 0.3, pz, { sx: 0.85 + r() * 0.35, sy: 0.6 + r() * 0.35, sz: 0.85 + r() * 0.35 });
      else {
        const v = 1.3 + r() * 1.7;
        S.dodaj(G.stozac, r() > 0.5 ? M.zeleno : M.tzeleno, px, v / 2, pz, { sx: 0.17, sy: v, sz: 0.09, ry: r() * 3, rz: (r() - 0.5) * 0.5 });
      }
    }
  }

  function gradiHodnik(h, r) {
    const T = M.T;
    const [dx, dz] = SMJER[h.h];
    const g = new THREE.Group();
    const ry = -h.h * Math.PI / 2;
    g.position.set(h.a.x, 0, h.a.z);
    g.rotation.y = ry;
    root.add(g);
    const S = new Slagalica();
    const D = h.duljina;
    const nagib = Math.atan2(h.y2 - h.y1, D);
    const kosa = Math.hypot(D, h.y2 - h.y1) + 0.1;
    const sred = (h.y1 + h.y2) / 2;
    if (T.vani) {
      // most od dasaka / zlatnih ploča
      const n = Math.round(kosa / 0.95);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        S.dodaj(kutija(HODNIK, 0.3, 0.8), L.tema === 'oblaci' ? M.pod : M.zid, 0, h.y1 + (h.y2 - h.y1) * t - 0.15, -t * D, { rx: nagib });
      }
      for (const sx of [-1, 1]) {
        for (let i = 0; i <= 4; i++) S.dodaj(G.valjak, M.rub, sx * (HODNIK / 2 + 0.05), h.y1 + ((h.y2 - h.y1) * i) / 4 + 0.45, -(i / 4) * D, { sx: 0.09, sy: 1.2, sz: 0.09 });
        S.dodaj(G.kocka, M.rub, sx * (HODNIK / 2 + 0.05), sred + 1, -D / 2, { sx: 0.1, sy: 0.1, sz: kosa, rx: nagib });
      }
    } else {
      S.dodaj(kutija(HODNIK + 0.2, 1, kosa), M.pod, 0, sred - 0.5, -D / 2, { rx: nagib });
      for (const sx of [-1, 1]) {
        S.dodaj(kutija(0.8, ZID_H + 3, D), M.zid, sx * (HODNIK / 2 + 0.4), Math.min(h.y1, h.y2) - 1.2 + (ZID_H + 3) / 2, -D / 2);
        S.dodaj(kutija(1.1, 0.4, D), M.rub, sx * (HODNIK / 2 + 0.4), Math.min(h.y1, h.y2) - 1.2 + ZID_H + 3, -D / 2);
      }
    }
    for (const sx of [-1, 1]) {
      const px = sx * (HODNIK / 2 + 0.4);
      const c = Math.cos(ry);
      const s = Math.sin(ry);
      colliders.push(boxCollider(h.a.x + px * c + (-D / 2) * s, h.a.z - px * s + (-D / 2) * c, 0.8, D, ry, 60, { kind: 'zid' }));
    }
    S.zavrsi(g);
    // čarobna vrata na početku hodnika: nestanu kad je soba riješena
    const vg = new THREE.Group();
    vg.position.set(0, h.y1, -0.6);
    const zastor = new THREE.Mesh(new THREE.PlaneGeometry(HODNIK, 3.8), new THREE.MeshBasicMaterial({ color: T.svjetlo, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    zastor.position.y = 1.9;
    vg.add(zastor);
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Mesh(G.valjak, M.rub);
      s.scale.set(0.09, 3.8, 0.09);
      s.position.set(-HODNIK / 2 + 0.35 + i * ((HODNIK - 0.7) / 6), 1.9, 0);
      vg.add(s);
    }
    const lokot = spriteOf(glyphTexture('🔒', '#ffffff'), 1.1);
    lokot.position.set(0, 2.3, 0.35);
    vg.add(lokot);
    g.add(vg);
    const col = boxCollider(h.a.x + dx * 0.6, h.a.z + dz * 0.6, HODNIK, 0.7, ry, 60, { kind: 'vrata' });
    colliders.push(col);
    vrata[h.i] = { g: vg, col, zastor, otvoreno: 0 };
    grupe[L.sobe.length + h.i] = g;
  }

  /** Novo stanje od domaćina: soba u kojoj je ekipa i njezina zagonetka. */
  world.postaviStanje = (i, s, skupljene = []) => {
    st.i = i;
    st.s = s || {};
    vrata.forEach((v, k) => (v.col.h = k < i ? OFF : 60));
    zlatne.forEach((o, k) => o && (o.visible = !skupljene.includes(k)));
    osvjeziVidljivost();
  };
  world.stanje = st;

  // crta se samo soba gdje je ekipa i po dvije oko nje
  function osvjeziVidljivost() {
    if (!L) return;
    const n = L.sobe.length;
    const dalj = M.T.vani ? 99 : 1;
    for (let k = 0; k < n; k++) grupe[k].visible = Math.abs(k - st.i) <= dalj;
    for (const h of L.hodnici) grupe[n + h.i].visible = h.i >= st.i - 1 - dalj && h.i <= st.i + dalj - 1;
  }

  /** c = { now, ja, mojId, psi:[{id,x,y,z,boja}], kraj } — sve u koordinatama svijeta. */
  world.prikazi = (dt, t, c) => {
    if (!L) return;
    if (c.kam) for (const n of nadvoji) {
      const strana = (p) => (p.x - n.x) * n.nx + (p.z - n.z) * n.nz;
      n.g.visible = strana(c.kam) * strana(c.ja) > 0 || Math.hypot(c.kam.x - n.x, c.kam.z - n.z) > 11;
    }
    prikazi.forEach((p, i) => {
      if (!p || !grupe[i].visible) return;
      p.osvjezi({ ...c, dt, t, s: i === st.i ? st.s : null, trenutna: i === st.i, rijeseno: i < st.i });
    });
  };

  function update(dt, t) {
    if (!L) return;
    vrata.forEach((v, k) => {
      const cilj = k < st.i ? 1 : 0;
      v.otvoreno += (cilj - v.otvoreno) * Math.min(1, dt * 3);
      v.g.position.y = L.hodnici[k].y1 + v.otvoreno * -4.4;
      v.g.visible = v.otvoreno < 0.97;
      v.zastor.material.opacity = (0.26 + Math.sin(t * 2.4 + k) * 0.08) * (1 - v.otvoreno);
    });
    for (const p of plamen) {
      if (p.oblak) {
        p.oblak.position.x += p.oblak.userData.brzina * dt;
        if (p.oblak.position.x > L.bounds.maxX + 60) p.oblak.position.x = L.bounds.minX - 60;
        continue;
      }
      const k = 1 + Math.sin(t * 8 + p.ph) * 0.12 + Math.sin(t * 21 + p.ph) * 0.05;
      p.f.scale.set(0.17 * k, 0.21 * k, 0.17 * k);
      p.h.material.opacity = 0.5 + Math.sin(t * 6 + p.ph) * 0.12;
    }
    for (const z of zlatne) if (z) z.position.y = 1.1 + Math.sin(t * 2.4 + z.position.x) * 0.14;
    if (more && L.tema === 'oblaci') more.position.x = Math.sin(t * 0.03) * 20;
  }

  // čestice prate psa: kocka 26 × 9 × 26 m koja se omata
  world.cestice = (t, p) => {
    if (!cestice) return;
    const a = cestice.o.geometry.attributes.position;
    const vel = [26, 9, 26];
    const c = [p.x, p.y + 3, p.z];
    for (let i = 0; i < a.count; i++) {
      for (let k = 0; k < 3; k++) {
        const pom = k === 1 ? t * cestice.pad : Math.sin(t * 0.3 + i) * 0.6;
        let v = cestice.poz[i * 3 + k] * vel[k] + pom - c[k];
        v = ((v % vel[k]) + vel[k]) % vel[k];
        a.array[i * 3 + k] = c[k] + v - vel[k] / 2;
      }
    }
    a.needsUpdate = true;
  };

  world.rastavi = () => {
    rastavi();
    L = null;
    world.L = null;
  };
  return world;
}

// ------------------------------------------------------------------ portal (isti u Brodu i u predvorju)
export function portal(boja, ikona, natpis, kamen) {
  const g = new THREE.Group();
  const S = new Slagalica();
  const mk = lam(kamen);
  // kameni prsten od blokova
  for (let i = 0; i < 13; i++) {
    const a = -0.35 + (i / 12) * (Math.PI + 0.7);
    S.dodaj(G.kocka, mk, Math.cos(a) * 2.05, 2.1 + Math.sin(a) * 2.05, 0, { sx: 0.72, sy: 0.62, sz: 0.85, rz: a });
  }
  S.dodaj(G.kocka, mk, 0, 0.12, 0, { sx: 5, sy: 0.24, sz: 2 });
  const zl = lam(boja, { emissive: new THREE.Color(boja).multiplyScalar(0.45).getHex() });
  for (const sx of [-1, 1]) S.dodaj(G.kristal, zl, sx * 2.35, 0.75, 0.2, { sx: 0.24, sy: 0.6, sz: 0.24 });
  S.zavrsi(g);
  const vrtlog = new THREE.Mesh(new THREE.CircleGeometry(1.78, 32), new THREE.MeshBasicMaterial({
    map: canvasTex(256, (ctx, s) => {
      const c = `#${new THREE.Color(boja).getHexString()}`;
      const gr = ctx.createRadialGradient(s / 2, s / 2, 6, s / 2, s / 2, s / 2);
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(0.3, c);
      gr.addColorStop(1, '#1a1030');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 5;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        for (let i = 0; i < 60; i++) {
          const a = (k * Math.PI) / 2 + i * 0.085;
          const R = 8 + i * 2;
          ctx.lineTo(s / 2 + Math.cos(a) * R, s / 2 + Math.sin(a) * R);
        }
        ctx.stroke();
      }
    }), side: THREE.DoubleSide,
  }));
  vrtlog.position.set(0, 2.1, 0);
  g.add(vrtlog);
  const h = aureola(boja, 7.5, 0.5);
  h.position.set(0, 2.1, 0.1);
  g.add(h);
  const znak = spriteOf(glyphTexture(ikona, '#ffffff', 'rgba(24,18,40,0.82)'), 1.3);
  znak.position.set(0, 5.4, 0);
  g.add(znak);
  if (natpis) {
    const n = tablica(natpis, 4.6);
    n.position.set(0, 4.75, 0.5);
    g.add(n);
    znak.position.y = 6;
  }
  g.traverse((o) => (o.userData.razmakIgnore = true));
  g.userData.vrti = (dt, t) => {
    vrtlog.rotation.z -= dt * 0.9;
    h.material.opacity = 0.42 + Math.sin(t * 2) * 0.1;
  };
  return g;
}

function tablica(tekst, sirina, visina = sirina * 0.17) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(26,18,44,0.92)';
  ctx.fillRect(0, 0, 768, 128);
  ctx.strokeStyle = '#e3c06a';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 756, 116);
  ctx.fillStyle = '#ffe9b8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let v = 64;
  do {
    v -= 2;
    ctx.font = `bold ${v}px system-ui, sans-serif`;
  } while (v > 20 && ctx.measureText(tekst).width > 700);
  ctx.fillText(tekst, 384, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(sirina, visina), new THREE.MeshBasicMaterial({ map: t }));
}

/** Ulazi u duboke tamnice u tom svijetu (dungeoni.js). */
export function addDubokiUlazi(world, regija) {
  for (const D of Object.values(DUBOKE)) {
    const e = D.ulaz;
    if (e.region !== regija) continue;
    const g = portal(D.boja, D.icon, D.ime.toUpperCase(), D.kamen);
    g.position.set(e.x, world.groundHeight?.(e.x, e.z) || 0, e.z);
    g.rotation.y = e.ry;
    g.name = `duboka:${D.id}`;
    // u velikoj Divljini ulaz se crta samo kad je pas blizu
    if (world.mjesto) world.mjesto(e.x, e.z, g);
    else world.root.add(g);
    world.colliders.push(Object.assign(boxCollider(e.x, e.z, 5, 1, e.ry, g.position.y + 4.6), { base: g.position.y }));
    (world.dubokiUlazi ||= []).push(g); // vrti ih pohod.js dok je pas blizu
  }
}

/** Portal čopora u Brodu. */
export function addPohodPortal(world) {
  const e = POHOD_ULAZ;
  const g = portal(0xb48cff, '🌀', 'PREDVORJE ČOPORA', 0x8a7f96);
  g.position.set(e.x, 0, e.z);
  g.rotation.y = e.ry;
  g.name = 'pohodUlaz';
  world.root.add(g);
  world.colliders.push(boxCollider(e.x, e.z, 5, 1, e.ry, 4.6));
  world.pohodUlaz = g; // vrti ga pohod.js dok je pas u Brodu
  return g;
}

// ------------------------------------------------------------------ predvorje
export function createPredvorjeWorld(scene) {
  const root = new THREE.Group();
  root.name = 'predvorjeWorld';
  scene.add(root);
  const colliders = [];
  const updaters = [];
  const R = 27;
  const kamen = lam(0xffffff, { map: plociceTex('#8d80b8', '#5c4f8a', 95) });
  const rub = lam(0x4a3f78);
  const zlato = lam(0xf2c14e, { emissive: 0x4a3200 });
  const S = new Slagalica();
  const pod = new THREE.CylinderGeometry(R, R - 2, 2, 40);
  const u = pod.attributes.uv;
  const p = pod.attributes.position;
  for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 5, p.getZ(i) / 5);
  S.dodaj(pod, kamen, 0, -1, 0);
  S.dodaj(new THREE.CylinderGeometry(R - 2, 3, 16, 14), lam(0x5a4f80, { flatShading: true }), 0, -10, 0);
  // velika šapa od zlata u podu
  const sapa = [[0, 7.5, 2.6, 2.1], [-3, 4.3, 1.1, 1.35], [-1.15, 3, 1.1, 1.5], [1.15, 3, 1.1, 1.5], [3, 4.3, 1.1, 1.35]];
  for (const [x, z, a, b] of sapa) S.dodaj(new THREE.CylinderGeometry(1, 1, 0.04, 28), zlato, x, 0.03, z + 5, { sx: a, sz: b });
  // ograda od stupića i lanterni po rubu
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const x = Math.sin(a) * (R - 0.7);
    const z = Math.cos(a) * (R - 0.7);
    S.dodaj(G.kocka, rub, x, 0.6, z, { sx: 0.5, sy: 1.2, sz: 0.5, ry: a });
    S.dodaj(G.kocka, rub, Math.sin(a + 0.0785) * (R - 0.7), 0.95, Math.cos(a + 0.0785) * (R - 0.7), { sx: 3.9, sy: 0.22, sz: 0.28, ry: a + 0.0785 });
    const c = boxCollider(Math.sin(a + 0.0785) * (R - 0.7), Math.cos(a + 0.0785) * (R - 0.7), 4.5, 0.7, a + 0.0785, 30, { kind: 'rub' });
    colliders.push(c);
  }
  S.zavrsi(root);
  const lampMat = sjaj(0xffe2a0);
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * Math.PI * 2;
    const x = Math.sin(a) * (R - 0.7);
    const z = Math.cos(a) * (R - 0.7);
    const f = new THREE.Mesh(G.kugla, lampMat);
    f.scale.setScalar(0.26);
    f.position.set(x, 1.5, z);
    f.userData.razmakIgnore = true;
    const h = aureola(0xffc870, 3.6, 0.55);
    h.position.copy(f.position);
    root.add(f, h);
  }
  // tri portala
  for (const P of PORTALI) {
    const g = portal(P.boja, { oblaci: '☁️', tamnica: '🌀', vrt: '🥕' }[P.vrsta], { oblaci: 'OBLAČNI OTOCI', tamnica: 'PROMJENJIVE TAMNICE', vrt: 'DIVOVSKI VRT' }[P.vrsta], 0x6d6296);
    g.position.set(P.x, 0, P.z);
    g.rotation.y = P.ry;
    root.add(g);
    updaters.push(g.userData.vrti);
    colliders.push(boxCollider(P.x, P.z, 5, 1, P.ry, 4.6));
    // staza od ploče do portala
    const n = 7;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1);
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: P.boja, transparent: true, opacity: 0.5, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(PREDVORJE_PLOCA.x + (P.x * 0.86 - PREDVORJE_PLOCA.x) * t, 0.05, PREDVORJE_PLOCA.z - 1.6 + (P.z * 0.86 - PREDVORJE_PLOCA.z + 1.6) * t);
      m.userData.razmakIgnore = true;
      root.add(m);
      updaters.push((dt, tt) => (m.material.opacity = 0.25 + 0.4 * Math.max(0, Math.sin(tt * 2.4 - i * 0.8))));
    }
  }
  // ploča ekipa
  {
    const g = new THREE.Group();
    const B = new Slagalica();
    const drvo = lam(0x6d4a2c);
    for (const x of [-1.8, 1.8]) B.dodaj(G.kocka, drvo, x, 1.5, 0, { sx: 0.24, sy: 3, sz: 0.24 });
    B.dodaj(G.kocka, drvo, 0, 1.75, 0, { sx: 3.8, sy: 1.9, sz: 0.16 });
    B.dodaj(G.kocka, lam(0x4a2f1a), 0, 2.85, 0, { sx: 4.4, sy: 0.2, sz: 0.7 });
    B.zavrsi(g);
    const t = tablica('EKIPE · skupi čopor', 3.4, 0.6);
    t.position.set(0, 2.35, 0.1);
    g.add(t);
    ['🐕', '🐩', '🐕‍🦺', '🦮'].forEach((e, i) => {
      const s = spriteOf(glyphTexture(e, '#ffffff', 'rgba(255,232,190,0.9)'), 0.78);
      s.position.set(-1.25 + i * 0.83, 1.5, 0.2);
      g.add(s);
    });
    const znak = spriteOf(glyphTexture('🐾', '#ffd27a', 'rgba(24,18,40,0.82)'), 1);
    znak.position.set(0, 3.7, 0);
    g.add(znak);
    g.position.set(PREDVORJE_PLOCA.x, 0, PREDVORJE_PLOCA.z);
    root.add(g);
    colliders.push(boxCollider(PREDVORJE_PLOCA.x, PREDVORJE_PLOCA.z, 4, 0.5, 0, 3));
  }
  // izlaz u Brod
  {
    const g = portal(0xffce7a, '🏙️', 'NATRAG U BROD', 0x6d6296);
    g.position.set(PREDVORJE_IZLAZ.x, 0, PREDVORJE_IZLAZ.z);
    g.rotation.y = Math.PI;
    root.add(g);
    updaters.push(g.userData.vrti);
    colliders.push(boxCollider(PREDVORJE_IZLAZ.x, PREDVORJE_IZLAZ.z, 5, 1, 0, 4.6));
  }
  // kristali koji lebde oko otoka i oblaci ispod
  const r = rnd(1201);
  const lebdi = lam(0xb9a4ff, { emissive: 0x4a30a0, flatShading: true });
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(G.kristal, lebdi);
    const a = r() * Math.PI * 2;
    const d = R + 6 + r() * 26;
    const y = -3 + r() * 13;
    const v = 0.5 + r() * 1.5;
    m.scale.set(v * 0.6, v * 1.7, v * 0.6);
    m.position.set(Math.cos(a) * d, y, Math.sin(a) * d);
    m.userData.razmakIgnore = true;
    root.add(m);
    updaters.push((dt, t) => {
      m.rotation.y += dt * 0.3;
      m.position.y = y + Math.sin(t * 0.6 + i) * 0.7;
    });
  }
  const oblaci = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), lam(0xc9b8f2, { map: (() => {
    const t = oblakTex();
    t.repeat.set(24, 24);
    return t;
  })() }));
  oblaci.rotation.x = -Math.PI / 2;
  oblaci.position.y = -22;
  root.add(oblaci);

  return attachPhysics({
    id: 'predvorje', root, colliders, roads: [{ x: 0, z: 0, w: 30, d: 44, color: 'rgba(190,170,240,.4)' }],
    bounds: { minX: -R, maxX: R, minZ: -R, maxZ: R },
    groundHeight: () => 0, isWater: () => false,
    zones: PREDVORJE_ZONES, zoneAt: (x, z) => PREDVORJE_ZONES.find((q) => x >= q.rect[0] && x <= q.rect[2] && z >= q.rect[1] && z <= q.rect[3]) || PREDVORJE_ZONES.at(-1),
    spawn: PREDVORJE_SPAWN, fog: { color: 0xa58fd8, near: 60, far: 240 }, mood: 'day', brda: 0, noAmbient: true, noExplore: true, noNav: true,
    waterY: -60, swimYAt: () => -60, waterSurfaceAt: () => -60,
    map: { water: [], ponds: [], bg: '#4a3f78' }, name: 'Predvorje čopora', updaters,
    update: (dt, t) => {
      for (const f of updaters) f(dt, t);
    },
  });
}
