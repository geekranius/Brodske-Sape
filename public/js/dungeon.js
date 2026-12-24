// Katakombe Tvrđave: co-op tamnica BEZ borbe (zagonetke, guranje sanduka, ploče, njuh, plivanje).
//  • createKatakombeWorld(scene)  — svijet (zidovi, podovi, kanal) kao i ostale regije
//  • Dungeon(game)                — mehanizmi, sinkronizacija s drugim igračima, nagrade
// Svaka prepreka ima rješenje za jednog psa (sanduk ili jača osobina) i lakše rješenje u paru.
// Škrinju na kraju svaki pas otvara za sebe. Stanje (sanduci, vrata, urne, most) dijele svi psi u katakombama preko servera
// (poruke "obj"); server ga zaboravi kad zadnji pas izađe, pa svaki ulazak počinje ispočetka.
import * as THREE from 'three';
import { boxCollider, circleCollider, attachPhysics } from './physics.js';
import { KATAKOMBE_ZONES, KATAKOMBE_SPAWN, DUNGEON_RULES, ITEMS } from './content.js';
import { rastSRazinom } from './nagrade.js';
import { odjeniTamnicu } from './ruho-tamnice.js';

export const KAT_F = 1.95; // visina gornje razine: sa sanduka (1,0 m) je doskoči i pas s najslabijim skokom
const WATER_Y = KAT_F - 0.35;
const CH = { z1: -70, z2: -60 }; // podzemni kanal
const BRIDGE_HW = 1.6;
const OFF = -50; // visina "isključenog" sudara (otvorena vrata, podignut most)

const ROOMS = {
  ploce: { z1: -10, z2: 10 },
  izbocina: { z1: -32, z2: -10 },
  mirisi: { z1: -52, z2: -32 },
  kanal: { z1: -80, z2: -52 },
  riznica: { z1: -94, z2: -80 },
};

// mehanizmi (pozicije su iste za sve igrače)
const PLATES = {
  p1: { x: -6, z: -3, y: 0 },
  p2: { x: 6, z: -3, y: 0 },
  p4: { x: -7, z: -56, y: KAT_F },
};
const CRATES = {
  L1: { x: -2.5, z: 4, y: 0, size: 1.2, h: 0.9, heavy: false, room: 'ploce' },
  H1: { x: 5, z: -16, y: 0, size: 1.5, h: 1.0, heavy: true, room: 'izbocina' },
  L4: { x: 4, z: -56, y: KAT_F, size: 1.2, h: 0.9, heavy: false, room: 'kanal' },
};
export const TEZAK_SANDUK = CRATES.H1;
const URNS = [
  { x: -7, z: -38, icon: '🦴', name: 'urna s kosti', riddle: 'ono što pas zakopa' },
  { x: 7, z: -38, icon: '🌸', name: 'urna s cvijećem', riddle: 'ono što pčela voli' },
  { x: -7, z: -47, icon: '🐟', name: 'urna s ribom', riddle: 'ono što pliva u Savi' },
  { x: 7, z: -47, icon: '🍞', name: 'urna s kruhom', riddle: 'ono što miriše iz pekare' },
];
const RESET_STONES = [
  { x: 9.2, z: 8, room: 'ploce', crates: ['L1'] },
  { x: 9.2, z: -12, room: 'izbocina', crates: ['H1'] },
  { x: 9.2, z: -54, room: 'kanal', crates: ['L4'] },
];
const LEVER = { x: 7.5, z: -74 };
const CHEST = { x: 0, z: -88.5 };
const INSCRIPTION = { x: 0, z: -34.6 };
const EXIT_STAIRS = { x: -8.5, z: -91.5 };
const FORT_ENTRANCE = { x: -92.2, z: -49 }; // stube u dvorištu Tvrđave (svijet Broda)

// ------------------------------------------------------------------ teksture
function canvasTex(size, draw, repeat = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(repeat, repeat);
  return t;
}
function rnd(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function wallTexture() {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(7);
    ctx.fillStyle = '#7d6c56';
    ctx.fillRect(0, 0, s, s);
    const rowH = 32;
    for (let row = 0; row < s / rowH; row++) {
      const off = row % 2 ? 40 : 0;
      for (let x = -off; x < s; x += 80) {
        const v = 0.82 + r() * 0.3;
        ctx.fillStyle = `rgb(${Math.round(125 * v)},${Math.round(108 * v)},${Math.round(86 * v)})`;
        ctx.fillRect(x + 2, row * rowH + 2, 76, rowH - 4);
        ctx.fillStyle = 'rgba(255,240,210,0.08)';
        ctx.fillRect(x + 2, row * rowH + 2, 76, 3);
      }
    }
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(40,30,20,0.12)' : 'rgba(120,150,90,0.07)';
      ctx.fillRect(r() * s, r() * s, 2 + r() * 8, 2 + r() * 5);
    }
  });
}
function floorTexture() {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(11);
    ctx.fillStyle = '#5b4e3f';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const v = 0.85 + r() * 0.3;
        ctx.fillStyle = `rgb(${Math.round(112 * v)},${Math.round(98 * v)},${Math.round(80 * v)})`;
        ctx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
      }
    }
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(30,22,14,0.12)' : 'rgba(255,240,200,0.05)';
      ctx.fillRect(r() * s, r() * s, 2 + r() * 5, 2 + r() * 5);
    }
  });
}
function woodTexture(dark) {
  return canvasTex(128, (ctx, s) => {
    const r = rnd(dark ? 5 : 3);
    ctx.fillStyle = dark ? '#5a3c22' : '#9a6a3c';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = dark ? 'rgba(20,12,6,0.5)' : 'rgba(60,36,16,0.45)';
      ctx.fillRect(0, i * 32, s, 2);
    }
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(40,24,10,0.18)';
      ctx.fillRect(r() * s, r() * s, 10 + r() * 30, 1);
    }
  });
}
function glyphTexture(text, color = '#ffe8b0', bg = null) {
  return canvasTex(128, (ctx, s) => {
    if (bg) {
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, s / 2 - 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = color;
    ctx.font = `bold ${s * 0.62}px system-ui, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, s / 2, s / 2 + 4);
  });
}
function spriteOf(tex, scale) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(scale, scale, 1);
  return sp;
}

// ------------------------------------------------------------------ svijet
export function createKatakombeWorld(scene) {
  const root = new THREE.Group();
  root.name = 'katakombeWorld';
  scene.add(root);
  const colliders = [];
  const updaters = [];
  const wallTex = wallTexture();
  wallTex.userData.razred = 'beton'; // ultra: fuge su već naslikane
  const wallMat = new THREE.MeshLambertMaterial({ map: wallTex });
  const floorTex = floorTexture();
  floorTex.userData.razred = 'beton';
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const WALL_H = 8;

  const box = (w, h, d, mat, x, y, z, { shadow = true, receive = true } = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = receive;
    root.add(m);
    return m;
  };
  const wall = (x1, z1, x2, z2, base = 0) => {
    const w = Math.abs(x2 - x1) || 1;
    const d = Math.abs(z2 - z1) || 1;
    const tex = wallTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(w, d) / 4, WALL_H / 4);
    box(w, WALL_H, d, new THREE.MeshLambertMaterial({ map: tex }), (x1 + x2) / 2, base + WALL_H / 2, (z1 + z2) / 2, { shadow: false });
    colliders.push(boxCollider((x1 + x2) / 2, (z1 + z2) / 2, w, d, 0, 30));
  };

  // ---------------- podovi
  const lowTex = floorTex.clone();
  lowTex.needsUpdate = true;
  lowTex.repeat.set(24 / 4, 50 / 4);
  const low = new THREE.Mesh(new THREE.PlaneGeometry(24, 50), new THREE.MeshLambertMaterial({ map: lowTex }));
  low.rotation.x = -Math.PI / 2;
  low.position.set(0, 0, -1);
  low.receiveShadow = true;
  root.add(low);
  // gornja razina: dva bloka kamena (prije i poslije kanala)
  for (const [z1, z2] of [[-60, -26], [-95, -70]]) {
    const len = z2 - z1;
    const topTex = floorTex.clone();
    topTex.needsUpdate = true;
    topTex.repeat.set(24 / 4, len / 4);
    const sideTex = wallTex.clone();
    sideTex.needsUpdate = true;
    sideTex.repeat.set(len / 4, KAT_F / 4);
    const mats = [
      new THREE.MeshLambertMaterial({ map: sideTex }),
      new THREE.MeshLambertMaterial({ map: sideTex }),
      new THREE.MeshLambertMaterial({ map: topTex }),
      new THREE.MeshLambertMaterial({ map: sideTex }),
      new THREE.MeshLambertMaterial({ map: sideTex }),
      new THREE.MeshLambertMaterial({ map: sideTex }),
    ];
    const blk = new THREE.Mesh(new THREE.BoxGeometry(24, KAT_F, len), mats);
    blk.position.set(0, KAT_F / 2, (z1 + z2) / 2);
    blk.receiveShadow = true;
    root.add(blk);
  }
  // rub izbočine (samo prema donjoj dvorani blokira; dalje je visina iz groundHeight)
  colliders.push(boxCollider(0, -28, 24, 4, 0, KAT_F, { top: true, kind: 'ledge' }));
  // mahovina i kamenje na licu izbočine
  const moss = lam(0x4f6b3a);
  for (let i = 0; i < 14; i++) box(0.9 + (i % 3) * 0.4, 0.25, 0.3, moss, -10 + i * 1.5, KAT_F - 0.1 - (i % 2) * 0.4, -25.9, { shadow: false });

  // ---------------- kanal i voda
  const chBottom = new THREE.Mesh(new THREE.PlaneGeometry(24, CH.z2 - CH.z1), new THREE.MeshLambertMaterial({ color: 0x2a3a3c }));
  chBottom.rotation.x = -Math.PI / 2;
  chBottom.position.set(0, KAT_F - 1.8, (CH.z1 + CH.z2) / 2);
  root.add(chBottom);
  const waterMat = new THREE.MeshLambertMaterial({ color: 0x2f7f93, transparent: true, opacity: 0.82, emissive: 0x0b2a33 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(22, CH.z2 - CH.z1, 1, 1), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, WATER_Y, (CH.z1 + CH.z2) / 2);
  root.add(water);
  // pruge struje koje teku prema jugu
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xbfe9f2, transparent: true, opacity: 0.35, depthWrite: false });
  const streaks = [];
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.9 + (i % 3) * 0.4), streakMat);
    s.rotation.x = -Math.PI / 2;
    s.position.set(-10 + ((i * 7.3) % 20), WATER_Y + 0.02, CH.z1 + ((i * 3.7) % 10));
    root.add(s);
    streaks.push(s);
  }
  updaters.push((dt) => {
    for (const s of streaks) {
      s.position.z += dt * 2.6;
      if (s.position.z > CH.z2 - 0.4) s.position.z = CH.z1 + 0.4;
    }
    waterMat.opacity = 0.8 + Math.sin(performance.now() / 700) * 0.04;
  });

  // ---------------- zidovi (vanjski + poprečni s prolazima)
  wall(-11.6, 24, -11.6, -95.5);
  wall(11.6, 24, 11.6, -95.5);
  wall(-12, 23.6, 12, 23.6);
  wall(-12, -94.6, 12, -94.6, KAT_F);
  // ulaz → ploče (otvoren prolaz 6 m)
  wall(-11, 10, -3, 10);
  wall(3, 10, 11, 10);
  // ploče → izbočina (vrata D1, 4 m)
  wall(-11, -10, -2, -10);
  wall(2, -10, 11, -10);
  // izbočina → mirisi (tunel na gornjoj razini)
  wall(-11, -32, -2, -32, KAT_F);
  wall(2, -32, 11, -32, KAT_F);
  // mirisi → kanal (vrata D3)
  wall(-11, -52, -2, -52, KAT_F);
  wall(2, -52, 11, -52, KAT_F);
  // kanal → riznica (otvoren prolaz)
  wall(-11, -80, -3, -80, KAT_F);
  wall(3, -80, 11, -80, KAT_F);
  // nadvratnici
  const lintelMat = lam(0x6b5a46);
  for (const [z, base, w] of [[10, 0, 6], [-10, 0, 4], [-32, KAT_F, 4], [-52, KAT_F, 4], [-80, KAT_F, 6]]) box(w + 0.4, 0.8, 1.2, lintelMat, 0, base + 4.6, z, { shadow: false });

  // stupovi i lukovi u ulaznoj dvorani i riznici (ukras, blokiraju)
  const pillarMat = new THREE.MeshLambertMaterial({ map: wallTex.clone() });
  pillarMat.map.needsUpdate = true;
  pillarMat.map.repeat.set(1, 2);
  for (const [px, pz, base] of [[-7, 14, 0], [7, 14, 0], [-7, -84, KAT_F], [7, -84, KAT_F]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 5.6, 10), pillarMat);
    p.position.set(px, base + 2.8, pz);
    p.castShadow = true;
    root.add(p);
    colliders.push(circleCollider(px, pz, 0.65, 30));
  }
  // stube prema Tvrđavi (iza ulaza)
  const stairMat = lam(0x857358);
  for (let i = 0; i < 6; i++) box(5, 0.35, 0.7, stairMat, 0, 0.17 + i * 0.35, 22.6 - i * 0.05 - 0.05, { shadow: false });
  // izlazne stube iz riznice
  for (let i = 0; i < 5; i++) box(2.6, 0.3, 0.6, stairMat, EXIT_STAIRS.x, KAT_F + 0.15 + i * 0.3, EXIT_STAIRS.z - 0.6 - i * 0.55, { shadow: false });

  // ---------------- baklje (bez pravih svjetala: plamen + sjaj)
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
  const haloTex = canvasTex(64, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,200,120,0.9)');
    g.addColorStop(0.4, 'rgba(255,150,60,0.35)');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
  const torchPos = [];
  for (const z of [20, 5, -5, -15, -22]) torchPos.push([-11, z, 0], [11, z, 0]);
  for (const z of [-36, -46, -56, -76, -84, -90]) torchPos.push([-11, z, KAT_F], [11, z, KAT_F]);
  const flames = [];
  torchPos.forEach(([x, z, base], i) => {
    const side = Math.sign(x);
    box(0.12, 0.7, 0.12, lam(0x3a2a1a), x - side * 0.25, base + 2.6, z, { shadow: false, receive: false });
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), flameMat);
    f.position.set(x - side * 0.25, base + 3.08, z);
    root.add(f);
    const h = spriteOf(haloTex, 2.6);
    h.position.copy(f.position);
    root.add(h);
    flames.push({ f, h, ph: i * 1.7 });
  });
  updaters.push((dt, t) => {
    for (const fl of flames) {
      const k = 1 + Math.sin(t * 9 + fl.ph) * 0.12 + Math.sin(t * 23 + fl.ph) * 0.05;
      fl.f.scale.set(k, k * 1.25, k);
      fl.h.material.opacity = 0.75 + Math.sin(t * 7 + fl.ph) * 0.15;
    }
  });

  odjeniTamnicu({
    root, updaters, W: 11.1, H: WALL_H - 1, baklje: torchPos.map(([x, z, base]) => [x, base, z]),
    dionice: [{ z1: -26, z2: 23, y: 0 }, { z1: -60, z2: -26, y: KAT_F }, { z1: -94, z2: -70, y: KAT_F }],
    poprecni: [[10, 0, 3], [-10, 0, 2], [-32, KAT_F, 2], [-52, KAT_F, 2], [-80, KAT_F, 3]].map(([z, y, hw]) => ({ z, y, hw })),
    stil: { rub: 0xa08c6e, stup: 'kamen', visi: 'lijana', visiBoja: 0x5f8a42, sjaj: 0xff9a3c, prasina: 0xffdca0 },
  });

  // ---------------- natpisi na zidovima (upute za klince)
  const plaque = (text, x, y, z, ry) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3b3125';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 148);
    ctx.fillStyle = '#f3dfb4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = text.split('\n');
    let size = 40;
    ctx.font = `bold ${size}px system-ui, sans-serif`;
    while (size > 18 && lines.some((l) => ctx.measureText(l).width > 470)) {
      size -= 2;
      ctx.font = `bold ${size}px system-ui, sans-serif`;
    }
    lines.forEach((l, i) => ctx.fillText(l, 256, 80 + (i - (lines.length - 1) / 2) * (size + 8)));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1), new THREE.MeshBasicMaterial({ map: t }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    root.add(m);
  };
  // svaka ploča stoji na zidu prema kojem pas gleda dok je u toj dvorani
  plaque('KATAKOMBE TVRĐAVE\nbez borbe: njuh, šape i prijatelji', 0, 5.8, 10.62, 0);
  plaque('DVORANA PLOČA\nobje ploče odjednom otvaraju vrata', 0, 5.8, -9.38, 0);
  plaque('DVORANA IZBOČINE\nsanduk do zida, pa skoči na njega', 0, KAT_F + 5.6, -31.38, 0);
  plaque('DVORANA MIRISA\nnjuškaj (F) i pročitaj natpis', 0, KAT_F + 5.6, -51.38, 0);
  plaque('PODZEMNI KANAL\nploča spušta most · poluga ga zaključa', 0, KAT_F + 5.6, -79.38, 0);
  plaque('RIZNICA TVRĐAVE\nškrinja i tajne stube gore', 0, KAT_F + 5.6, -93.98, 0);

  // ---------------- tlo, voda, zone
  const bounds = { minX: -11, maxX: 11, minZ: -94, maxZ: 23 };
  let bridgeDown = false;
  function groundHeight(x, z) {
    if (z > -26) return 0;
    if (z > CH.z1 && z < CH.z2) return KAT_F - 1.8;
    return KAT_F;
  }
  function isWater(x, z) {
    return z > CH.z1 + 0.05 && z < CH.z2 - 0.05 && Math.abs(x) < 11.2 && !(bridgeDown && Math.abs(x) < BRIDGE_HW);
  }
  function zoneAt(x, z) {
    for (const zone of KATAKOMBE_ZONES) {
      const [x1, z1, x2, z2] = zone.rect;
      if (x >= x1 && x <= x2 && z >= z1 && z <= z2) return zone;
    }
    return KATAKOMBE_ZONES[KATAKOMBE_ZONES.length - 1];
  }
  function update(dt, t) {
    for (const fn of updaters) fn(dt, t);
  }

  return attachPhysics({
    id: 'katakombe',
    root,
    colliders,
    roads: [],
    groundHeight,
    isWater,
    zoneAt,
    zones: KATAKOMBE_ZONES,
    update,
    updaters,
    spawn: KATAKOMBE_SPAWN,
    bounds,
    fog: { color: 0x15110d, near: 16, far: 52 },
    mood: 'cave',
    svjetlo: { sunce: 0xffe0bc, nebo: 0xe0dcd0, tlo: 0x5c5040 },
    noAmbient: true,
    noExplore: true,
    waterY: WATER_Y,
    swimYAt: () => WATER_Y - 0.5,
    waterSurfaceAt: () => WATER_Y,
    map: { water: [{ x1: -11, z1: CH.z1, x2: 11, z2: CH.z2 }], ponds: [], bg: '#2b241c' },
    name: 'Katakombe',
    setBridgeDown: (v) => (bridgeDown = v),
  });
}

// ------------------------------------------------------------------ mehanizmi i co-op
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
// redoslijed urni je isti za sve igrače, a mijenja se svaki dan
export function urnOrder(day = today()) {
  const r = rnd(hashStr(`katakombe:${day}`));
  const a = [0, 1, 2, 3];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function setBox(c, x, z) {
  const dx = x - c.cx;
  const dz = z - c.cz;
  c.cx = x;
  c.cz = z;
  c.minX += dx;
  c.maxX += dx;
  c.minZ += dz;
  c.maxZ += dz;
}

export class Dungeon {
  constructor(game) {
    this.game = game;
    this.world = game.worlds.katakombe;
    this.order = urnOrder();
    this.orderDay = today();
    // mehanizmi idu u vlastitu grupu i vlastite sudare, da se mogu ukloniti kad igra završi
    this.group = new THREE.Group();
    this.group.name = 'katakombeMehanizmi';
    this.world.root.add(this.group);
    this.colStart = this.world.colliders.length;
    this.build();
    this.reset();
    this.lastSend = {};
    this.sentFlags = {};
    this.hintCd = {};
    const on = (type, fn) => {
      game.net.on(type, fn);
      game.netHandlers?.push([type, fn]);
    };
    on('obj', (m) => m.region === 'katakombe' && this.applyRemote(m.id, m.s, true));
    on('objs', (m) => {
      if (m.region !== 'katakombe' || !Array.isArray(m.list)) return;
      for (const [id, s] of m.list) this.applyRemote(id, s, false);
    });
  }

  // ---------------------------------------------------------------- 3D mehanizmi
  build() {
    const root = this.group;
    const W = this.world;
    const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
    // ploče
    this.plates = {};
    for (const [id, p] of Object.entries(PLATES)) {
      const g = new THREE.Group();
      g.position.set(p.x, p.y, p.z);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 2.1), lam(0x6f6252));
      base.position.y = 0.05;
      base.receiveShadow = true;
      g.add(base);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 1.7), lam(0x9b8a6c, 0x000000));
      top.position.y = 0.12;
      top.receiveShadow = true;
      g.add(top);
      const paw = spriteOf(glyphTexture('🐾', '#ffd27a'), 0.9);
      paw.position.y = 0.6;
      g.add(paw);
      root.add(g);
      this.plates[id] = { ...p, id, g, top, paw, pressed: false };
    }
    // vrata (rešetke) D1 i D3
    const ironMat = lam(0x3a3632);
    this.doors = {};
    for (const [id, z, base] of [['d1', -10, 0], ['d3', -52, KAT_F]]) {
      const g = new THREE.Group();
      g.position.set(0, base, z);
      for (let i = 0; i < 7; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.4, 0.12), ironMat);
        bar.position.set(-1.8 + i * 0.6, 2.2, 0);
        bar.castShadow = true;
        g.add(bar);
      }
      for (const y of [0.6, 2.2, 3.8]) {
        const cross = new THREE.Mesh(new THREE.BoxGeometry(4, 0.12, 0.14), ironMat);
        cross.position.y = y;
        g.add(cross);
      }
      root.add(g);
      const col = boxCollider(0, z, 4, 0.5, 0, base + 6);
      W.colliders.push(col);
      this.doors[id] = { g, col, base, open: 0, latched: false };
    }
    // sanduci
    const lightTex = woodTexture(false);
    const heavyTex = woodTexture(true);
    this.crates = {};
    for (const [id, c] of Object.entries(CRATES)) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(c.size, c.h, c.size), new THREE.MeshLambertMaterial({ map: c.heavy ? heavyTex : lightTex }));
      body.position.y = c.h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);
      const band = lam(c.heavy ? 0x2c2a28 : 0x6b4a2a);
      for (const y of [0.12, c.h - 0.12]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(c.size + 0.04, 0.08, c.size + 0.04), band);
        b.position.y = y;
        g.add(b);
      }
      if (c.heavy) {
        const lbl = spriteOf(glyphTexture('💪', '#ffffff'), 0.7);
        lbl.position.y = c.h + 0.55;
        g.add(lbl);
      }
      root.add(g);
      const col = boxCollider(c.x, c.z, c.size, c.size, 0, c.y + c.h, { top: true, kind: 'crate' });
      W.colliders.push(col);
      this.crates[id] = { ...c, id, g, col, home: { x: c.x, z: c.z }, target: null };
    }
    // urne
    this.urns = URNS.map((u, i) => {
      const g = new THREE.Group();
      g.position.set(u.x, KAT_F, u.z);
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        pts.push(new THREE.Vector2(0.25 + Math.sin(t * Math.PI) * 0.38 + (t > 0.9 ? 0.06 : 0), t * 1.25));
      }
      const mat = lam(0xa4643c, 0x000000);
      const urn = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), mat);
      urn.castShadow = true;
      g.add(urn);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.3, 12), lam(0x6f6252));
      ped.position.y = -0.05;
      g.add(ped);
      const iconSprite = spriteOf(glyphTexture(u.icon, '#ffffff', 'rgba(40,30,20,0.75)'), 0.8);
      iconSprite.position.y = 1.85;
      g.add(iconSprite);
      const num = spriteOf(glyphTexture(String(i + 1), '#7fe0ff'), 0.9);
      num.position.y = 2.75;
      num.visible = false;
      g.add(num);
      root.add(g);
      W.colliders.push(circleCollider(u.x, u.z, 0.62, KAT_F + 1.3));
      return { ...u, i, g, mat, num, iconSprite };
    });
    // natpis
    const stone = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 0.4), lam(0x8a7a62));
    stone.position.set(INSCRIPTION.x, KAT_F + 0.65, INSCRIPTION.z);
    stone.castShadow = true;
    root.add(stone);
    const insc = spriteOf(glyphTexture('📜', '#ffffff'), 0.7);
    insc.position.set(INSCRIPTION.x, KAT_F + 1.8, INSCRIPTION.z);
    root.add(insc);
    W.colliders.push(boxCollider(INSCRIPTION.x, INSCRIPTION.z, 1.8, 0.4, 0, KAT_F + 1.3));
    // kamenje povratka
    for (const r of RESET_STONES) {
      const base = CRATES[r.crates[0]].y;
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.9, 8), lam(0x5d6b7a, 0x0a1420));
      s.position.set(r.x, base + 0.45, r.z);
      root.add(s);
      const ic = spriteOf(glyphTexture('↺', '#bfe3ff'), 0.6);
      ic.position.set(r.x, base + 1.3, r.z);
      root.add(ic);
      W.colliders.push(circleCollider(r.x, r.z, 0.5, base + 0.9));
    }
    // most (podizni, zglob na sjevernoj obali)
    const bridge = new THREE.Group();
    bridge.position.set(0, KAT_F - 0.05, CH.z1);
    const plankTex = woodTexture(false);
    plankTex.repeat.set(1, 4);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE_HW * 2, 0.14, CH.z2 - CH.z1 + 0.6), new THREE.MeshLambertMaterial({ map: plankTex }));
    deck.position.z = (CH.z2 - CH.z1) / 2;
    deck.castShadow = true;
    deck.receiveShadow = true;
    bridge.add(deck);
    for (const sx of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, CH.z2 - CH.z1), lam(0x5a3c22));
      rail.position.set(sx * (BRIDGE_HW - 0.05), 0.5, (CH.z2 - CH.z1) / 2);
      bridge.add(rail);
    }
    root.add(bridge);
    this.bridge = { g: bridge, col: boxCollider(0, (CH.z1 + CH.z2) / 2, BRIDGE_HW * 2, CH.z2 - CH.z1 + 0.6, 0, OFF, { top: true, kind: 'bridge' }), down: 0, latched: false };
    W.colliders.push(this.bridge.col);
    // poluga
    const lever = new THREE.Group();
    lever.position.set(LEVER.x, KAT_F, LEVER.z);
    const lb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.5), lam(0x4a4440));
    lb.position.y = 0.25;
    lever.add(lb);
    const arm = new THREE.Group();
    arm.position.y = 0.45;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), lam(0x6b4a2a));
    stick.position.y = 0.55;
    arm.add(stick);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), lam(0xc4402f));
    knob.position.y = 1.1;
    arm.add(knob);
    arm.rotation.x = -0.7;
    lever.add(arm);
    root.add(lever);
    this.leverArm = arm;
    W.colliders.push(circleCollider(LEVER.x, LEVER.z, 0.4, KAT_F + 0.5));
    // škrinja
    const chest = new THREE.Group();
    chest.position.set(CHEST.x, KAT_F, CHEST.z);
    const goldMat = lam(0xd9a441, 0x2a1a00);
    const cbody = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.1), new THREE.MeshLambertMaterial({ map: heavyTex }));
    cbody.position.y = 0.45;
    cbody.castShadow = true;
    chest.add(cbody);
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.9, -0.55);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.8, 12, 1, false, 0, Math.PI), new THREE.MeshLambertMaterial({ map: heavyTex }));
    lid.rotation.z = Math.PI / 2;
    lid.position.z = 0.55;
    lidPivot.add(lid);
    chest.add(lidPivot);
    for (const x of [-0.7, 0, 0.7]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 1.14), goldMat);
      s.position.set(x, 0.47, 0);
      chest.add(s);
    }
    const glow = spriteOf(canvasTex(64, (ctx, s) => {
      const gr = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      gr.addColorStop(0, 'rgba(255,230,140,0.95)');
      gr.addColorStop(1, 'rgba(255,200,80,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, s, s);
    }), 3.2);
    glow.position.y = 1.2;
    glow.visible = false;
    chest.add(glow);
    root.add(chest);
    this.chestLid = lidPivot;
    this.chestGlow = glow;
    W.colliders.push(boxCollider(CHEST.x, CHEST.z, 1.8, 1.1, 0, KAT_F + 1.2));
    // svjetlo uz psa (toplo, kao da nosi lampu) — samo u katakombama
    this.lamp = new THREE.PointLight(0xffc27a, 9, 13, 1.2);
    this.lamp.castShadow = false;
    root.add(this.lamp);
  }

  dispose() {
    this.world.root.remove(this.group);
    this.world.colliders.length = this.colStart;
    this.world.setBridgeDown(false);
  }

  // ---------------------------------------------------------------- stanje
  reset() {
    this.st = { d1: false, d3: false, br: false, u: 0, ch: false };
    this.reached = { izb: false, kanal: false };
    for (const c of Object.values(this.crates)) {
      setBox(c.col, c.home.x, c.home.z);
      c.target = null;
      c.g.position.set(c.home.x, c.y, c.home.z);
    }
    for (const d of Object.values(this.doors)) {
      d.latched = false;
      d.open = 0;
    }
    this.bridge.latched = false;
    this.bothTimer = 0;
    this.chestOpenAnim = 0;
    this.runRewarded = false;
    this.zajednoN = 1;
    this.runSawOthers = false;
    this.revealUntil = 0;
    this.revealCount = 0;
  }

  inRegion() {
    return this.game.region === 'katakombe';
  }

  onEnter() {
    // svaki dan novi redoslijed urni
    if (this.orderDay !== today()) {
      this.orderDay = today();
      this.order = urnOrder(this.orderDay);
    }
    // uvijek kreni od čistog stanja; ako su drugi psi već unutra, server odmah pošalje njihovo stanje
    this.reset();
    this.game.setFlag?.('kat_usao');
  }

  onLeave() {
    // kad nikog drugog nema, idući ulazak počinje ispočetka (isto radi i server)
    if (!this.othersInside()) this.reset();
  }

  othersInside() {
    for (const r of this.game.remotes.values()) if (r.region === 'katakombe') return true;
    return false;
  }

  send(id, s) {
    try {
      this.game.net.send({ t: 'obj', region: 'katakombe', id, s });
    } catch {
      /* offline */
    }
  }

  applyRemote(id, s, live) {
    if (id.startsWith('c:')) {
      const c = this.crates[id.slice(2)];
      if (!c) return;
      const x = s ? Number(s.x) : c.home.x;
      const z = s ? Number(s.z) : c.home.z;
      if (!Number.isFinite(x) || !Number.isFinite(z)) return;
      if (live && this.inRegion()) c.target = { x, z };
      else {
        setBox(c.col, x, z);
        c.g.position.set(x, c.y, z);
        c.target = null;
      }
      return;
    }
    if (id === 'd1' || id === 'd3') {
      if (s?.o && !this.st[id]) this.latchDoor(id, false);
      return;
    }
    if (id === 'br') {
      if (s?.o && !this.st.br) this.latchBridge(false);
      return;
    }
    if (id === 'u') {
      const n = Math.max(0, Math.min(4, Number(s?.n) || 0));
      if (live && n === 0 && this.st.u > 0 && this.inRegion()) this.game.ui.toast({ icon: '🏺', title: 'Urne su se ugasile', text: 'Netko je dirnuo krivu urnu. Kreni od prve.' });
      this.st.u = n;
      if (n >= 4 && !this.st.d3) this.latchDoor('d3', false);
      return;
    }
    if (id === 'ch') {
      if (s?.o && live) this.drugiOtvorio(String(s.by || '').slice(0, 16));
    }
  }

  // ---------------------------------------------------------------- pomoćno
  dogsOn(x, z, y, r, hw) {
    // lokalni pas, drugi psi i sanduci na kvadratu (x, z) polovice hw
    const g = this.game;
    const inSq = (px, pz) => Math.abs(px - x) < hw && Math.abs(pz - z) < hw;
    let n = 0;
    if (inSq(g.pos.x, g.pos.z) && Math.abs(g.pos.y - y) < 0.7) n++;
    for (const rm of g.remotes.values()) {
      if (rm.region !== 'katakombe') continue;
      const t = rm.target || rm.mesh.position;
      if (inSq(t.x, t.z) && Math.abs((t.y ?? y) - y) < 0.8) n++;
    }
    return n;
  }

  platePressed(p) {
    const hw = 0.95;
    if (this.dogsOn(p.x, p.z, p.y, 0, hw)) return true;
    for (const c of Object.values(this.crates)) if (c.y === p.y && Math.abs(c.col.cx - p.x) < hw && Math.abs(c.col.cz - p.z) < hw) return true;
    return false;
  }

  attr(id) {
    return this.game.attrTotal ? this.game.attrTotal(id) : 0;
  }

  hint(key, toast, cd = 6) {
    if ((this.hintCd[key] || 0) > this.game.time) return;
    this.hintCd[key] = this.game.time + cd;
    this.game.ui.toast(toast);
  }

  latchDoor(id, local) {
    this.st[id] = true;
    this.doors[id].latched = true;
    if (local) this.send(id, { o: 1 });
    if (this.inRegion()) {
      const d = this.doors[id];
      this.game.audio?.pickup?.();
      this.game.effects.burst(new THREE.Vector3(0, d.base + 1.5, d.g.position.z), 0xffd27a, 22, 3);
      this.game.ui.toast(id === 'd1'
        ? { icon: '🚪', title: 'Škljoc! Vrata su otvorena', text: 'Mehanizam se zaglavio otvoren. Idemo dalje, u Dvoranu izbočine.' }
        : { icon: '🏺', title: 'Urne svijetle!', text: 'Redoslijed je točan i rešetka se diže. Iza nje je podzemni kanal.' });
    }
  }

  latchBridge(local) {
    this.st.br = true;
    this.bridge.latched = true;
    if (local) this.send('br', { o: 1 });
    if (this.inRegion()) this.game.ui.toast({ icon: '🌉', title: 'Most je zaključan', text: 'Poluga drži most dolje. Sad mogu proći svi psi.' });
  }

  // ---------------------------------------------------------------- radnje (E)
  interactions() {
    const g = this.game;
    if (g.region === 'brod') {
      const d = Math.hypot(FORT_ENTRANCE.x - g.pos.x, FORT_ENTRANCE.z - g.pos.z);
      if (d < 3.4) return { d: d - 0.5, prompt: 'siđi u katakombe', run: () => this.enterFromFort() };
      return null;
    }
    if (!this.inRegion()) return null;
    const out = [];
    const near = (x, z, r) => {
      const d = Math.hypot(x - g.pos.x, z - g.pos.z);
      return d < r ? d : null;
    };
    // kamenje povratka
    for (const r of RESET_STONES) {
      const d = near(r.x, r.z, 1.9);
      if (d != null && Math.abs(g.pos.y - CRATES[r.crates[0]].y) < 0.8) out.push({ d, prompt: 'kamen povratka · vrati sanduk', run: () => this.resetCrates(r) });
    }
    // urne
    if (g.pos.y > KAT_F - 0.4) {
      for (const u of this.urns) {
        const d = near(u.x, u.z, 1.7);
        if (d != null) out.push({ d, prompt: `dotakni ${u.icon} ${u.name}`, run: () => this.touchUrn(u) });
      }
      let d = near(INSCRIPTION.x, INSCRIPTION.z, 2);
      if (d != null) out.push({ d, prompt: 'pročitaj natpis na kamenu', run: () => this.readInscription() });
      d = near(LEVER.x, LEVER.z, 1.8);
      if (d != null) out.push({ d, prompt: this.st.br ? 'poluga je povučena' : 'povuci polugu', run: () => this.pullLever() });
      d = near(CHEST.x, CHEST.z, 2.2);
      if (d != null) out.push({ d, prompt: this.st.ch ? 'tvoja škrinja je otvorena' : 'otvori škrinju Tvrđave', run: () => this.openChest() });
      d = near(EXIT_STAIRS.x, EXIT_STAIRS.z, 2.4);
      if (d != null) out.push({ d, prompt: 'tajne stube · natrag u Tvrđavu', run: () => this.exitToFort() });
    }
    return out;
  }

  enterFromFort() {
    const g = this.game;
    const q = g.progress.quests.katakombe;
    if (!q) {
      g.ui.toast({ icon: '🏺', title: 'Stube su zatvorene', text: 'Arheologinja Iva pazi na ulaz. Razgovaraj s njom (razina 4 i dovršeni „Ključevi Tvrđave”).' });
      return;
    }
    g.travelTo('katakombe', { x: KATAKOMBE_SPAWN.x, z: KATAKOMBE_SPAWN.z, ry: KATAKOMBE_SPAWN.ry, text: 'Silaziš strmim stubama u katakombe ispod Tvrđave…', icon: '🕯️' });
  }

  exitToFort() {
    this.game.travelTo('brod', { x: FORT_ENTRANCE.x + 3.2, z: FORT_ENTRANCE.z + 1.5, ry: Math.PI / 2, text: 'Penješ se tajnim stubama natrag u Tvrđavu…', icon: '🏰' });
  }

  resetCrates(stone) {
    for (const id of stone.crates) {
      const c = this.crates[id];
      setBox(c.col, c.home.x, c.home.z);
      c.g.position.set(c.home.x, c.y, c.home.z);
      c.target = null;
      this.send(`c:${id}`, { x: c.home.x, z: c.home.z });
      this.game.effects.burst(new THREE.Vector3(c.home.x, c.y + 0.8, c.home.z), 0xbfe3ff, 14, 2);
    }
    this.game.audio?.ui?.();
    this.game.ui.toast({ icon: '↺', title: 'Sanduk je na početku', text: 'Kamen povratka vratio je sanduk na mjesto.' });
  }

  touchUrn(u) {
    const g = this.game;
    if (this.st.u >= 4) {
      g.ui.toast({ icon: '🏺', title: 'Urne već svijetle', text: 'Rešetka je otvorena. Kanal je iza nje.' });
      return;
    }
    if (this.order[this.st.u] === u.i) {
      this.st.u += 1;
      this.send('u', { n: this.st.u });
      g.audio?.pickup?.();
      g.effects.burst(new THREE.Vector3(u.x, KAT_F + 1.4, u.z), 0x7fe0ff, 16, 2.5);
      if (this.st.u >= 4) this.latchDoor('d3', true);
      else g.ui.toast({ icon: u.icon, title: `${this.st.u}/4 · točno!`, text: 'Urna je zasvijetlila. Koja je sljedeća?' });
    } else {
      const had = this.st.u;
      this.st.u = 0;
      this.send('u', { n: 0 });
      g.audio?.ui?.();
      g.ui.toast({ icon: '💨', title: 'Krivi redoslijed', text: had ? 'Urne su se ugasile. Kreni ispočetka.' : 'Ova urna nije prva. Njuškaj (F) ili pročitaj natpis na kamenu.' });
    }
  }

  readInscription() {
    const g = this.game;
    const need = DUNGEON_RULES.riddlePamet;
    const p = this.attr('pamet');
    const parts = this.order.map((i) => URNS[i].riddle);
    const lines = p >= need
      ? [`„Prvo ${parts[0]}, zatim ${parts[1]}, pa ${parts[2]}, a na kraju ${parts[3]}.”`, 'Tvoj pas je pametan: pročitao je cijeli natpis.']
      : [`„…a na kraju ${parts[3]}.”`, `Ostatak je izblijedio. Pas s Pameti ${need} (tvoj ima ${p}) pročitao bi sve. Ili njuškaj (F), ili pitaj prijatelja.`];
    g.ui.openDialogue({ npc: { name: 'Stari natpis', emoji: '📜', role: 'Dvorana mirisa' }, questTag: `PAMET ${p}/${need}`, lines });
  }

  pullLever() {
    if (this.st.br) return;
    this.leverPull = 1;
    this.latchBridge(true);
    this.game.audio?.pickup?.();
  }

  onSniff() {
    if (!this.inRegion()) return;
    const g = this.game;
    const z = g.pos.z;
    if (z < ROOMS.mirisi.z2 && z > ROOMS.mirisi.z1 && this.st.u < 4) {
      const need = DUNGEON_RULES.scentNjuh;
      const nj = this.attr('njuh');
      this.revealCount = nj >= need ? 4 : 2;
      this.revealUntil = g.time + 9;
      g.ui.toast(nj >= need
        ? { icon: '👃', title: '{Nanjušio|Nanjušila} si cijeli redoslijed!', text: 'Brojevi iznad urni pokazuju kojim redom ih dotaknuti (E).' }
        : { icon: '👃', title: '{Nanjušio|Nanjušila} si prve dvije urne', text: `Za cijeli redoslijed treba Njuh ${need} (tvoj: ${nj}). Ostatak piše na kamenu.` });
    }
  }

  // ---------------------------------------------------------------- škrinja i nagrade
  // Svaki pas ima svoju škrinju: kad je jedan otvori, ostalima ostaje zatvorena i puna.
  openChest() {
    const g = this.game;
    if (this.st.ch) {
      g.ui.toast({ icon: '🗝️', title: 'Svoju škrinju već imaš otvorenu', text: 'Prijatelji otvaraju svaki svoju. Sutra je opet puna!' });
      return;
    }
    this.st.ch = true;
    this.chestOpenAnim = 0.001;
    this.chestGlow.visible = true;
    this.send('ch', { o: 1, by: g.playerName });
    if (!this.runRewarded) this.reward();
  }

  // prijatelj je otvorio svoju škrinju: ako smo je dočekali zajedno, bonus ostaje i kad on ode
  drugiOtvorio(by) {
    const g = this.game;
    if (this.st.ch || !this.inRegion()) return;
    if (g.pos.z < ROOMS.riznica.z2 + 0.5) this.zajednoN = Math.max(this.zajednoN, this.dogsInTreasury());
    g.ui.toast({ icon: '🗝️', title: `${by || 'Prijatelj'} ima svoje blago`, text: 'Tvoja škrinja je i dalje puna i čeka te. Otvori je kad stigneš!' });
  }

  dogsInTreasury() {
    const g = this.game;
    let n = this.inRegion() && g.pos.z < ROOMS.riznica.z2 + 0.5 ? 1 : 0;
    for (const r of g.remotes.values()) {
      if (r.region !== 'katakombe') continue;
      const t = r.target || r.mesh.position;
      if (t.z < ROOMS.riznica.z2 + 0.5) n++;
    }
    return Math.max(1, n);
  }

  reward() {
    const g = this.game;
    this.runRewarded = true;
    const p = g.progress;
    p.dungeon = p.dungeon || { firstDone: false, lastDay: null, clears: 0 };
    const day = today();
    const n = Math.max(this.dogsInTreasury(), this.zajednoN);
    const mult = 1 + Math.min(3, n - 1) * DUNGEON_RULES.coopBonus;
    g.effects.confetti(new THREE.Vector3(CHEST.x, KAT_F + 1.6, CHEST.z));
    g.setFlag('kat_skrinja');
    if (!p.dungeon.firstDone || p.dungeon.lastDay !== day) {
      const first = !p.dungeon.firstDone;
      const r = first ? DUNGEON_RULES.firstReward : DUNGEON_RULES.dailyReward;
      const rast = first ? 1 : rastSRazinom(g.levelInfo.level); // ponovljena tamnica prati razinu psa
      const stats = g.getStats();
      const bones = Math.round(r.bones * mult * rast * stats.bones);
      const xp = Math.round(r.xp * mult * rast * stats.xp);
      p.bones = (p.bones || 0) + bones;
      g.addXp(xp);
      g.dailyEvent?.('quest');
      let itemText = '';
      g.oprema?.nagradi(first ? 'tamnica_prva' : 'tamnica', { sreca: 0.2 * Math.min(3, n - 1) });
      if (first && r.item && ITEMS[r.item]) {
        const got = g.addEquipment(r.item, { force: true });
        if (got !== false) itemText = ` · ${ITEMS[r.item].icon} ${ITEMS[r.item].name}`;
      }
      p.dungeon.firstDone = true;
      p.dungeon.lastDay = day;
      p.dungeon.clears = (p.dungeon.clears || 0) + 1;
      g.unlock('katakombe');
      if (n >= 2) g.unlock('katakombe_coop');
      if (!this.runSawOthers) g.unlock('katakombe_sam');
      g.audio?.success?.();
      g.ui.toast({
        icon: '🗝️',
        title: first ? 'Blago Tvrđave je tvoje!' : 'Dnevno blago katakombi',
        text: `+${bones} 🦴 · +${xp} XP${itemText}${n >= 2 ? ` · bonus za ${n} psa: +${Math.round((mult - 1) * 100)} %` : ''}`,
        kind: 'quest',
      });
      g.ui.addChat({ sys: true, text: `🗝️ Škrinja katakombi je otvorena! ${n >= 2 ? `Bonus za zajednički rad: +${Math.round((mult - 1) * 100)} %. Svaki pas otvara svoju škrinju.` : ''}` });
    } else {
      g.ui.toast({ icon: '🗝️', title: 'Škrinja je otvorena', text: 'Danas si već {dobio|dobila} blago katakombi. Sutra je opet puna, a urne će tražiti novi redoslijed.' });
    }
    g.updateHud(true);
    g.checkAchievements?.();
    g.saveSoon();
  }

  // ---------------------------------------------------------------- guranje sanduka
  pushCrates(dt) {
    const g = this.game;
    if (!g.grounded || g.swimming || g.mounted) return;
    const dir = g.moveDir;
    if (!dir) return;
    for (const c of Object.values(this.crates)) {
      if (Math.abs(g.pos.y - c.y) > 0.3) continue; // pas stoji na sanduku ili na drugoj razini
      const hs = c.size / 2;
      const rx = g.pos.x - c.col.cx;
      const rz = g.pos.z - c.col.cz;
      const reach = hs + 0.42 + 0.14;
      if (Math.abs(rx) > reach || Math.abs(rz) > reach) continue;
      // s koje strane je pas: guraj po toj osi
      let ax;
      let sgn;
      if (Math.abs(rx) > Math.abs(rz)) {
        ax = 'x';
        sgn = -Math.sign(rx);
        if (Math.abs(rz) > hs * 0.85) continue;
      } else {
        ax = 'z';
        sgn = -Math.sign(rz);
        if (Math.abs(rx) > hs * 0.85) continue;
      }
      const into = ax === 'x' ? dir.x * sgn : dir.z * sgn;
      if (into < 0.55) continue;
      let speed = c.heavy ? 1.7 : 2.6;
      // težak sanduk: Snaga 8 ili dva psa uz istu stranu guraju brže, slabiji pas sporije (nikad ne zapne)
      if (c.heavy) {
        const strong = this.attr('snaga') >= DUNGEON_RULES.heavySnaga;
        let helper = false;
        for (const r of g.remotes.values()) {
          if (r.region !== 'katakombe') continue;
          const t = r.target || r.mesh.position;
          const orx = t.x - c.col.cx;
          const orz = t.z - c.col.cz;
          const side = ax === 'x' ? -Math.sign(orx) === sgn && Math.abs(orx) < reach + 0.4 && Math.abs(orz) < hs + 0.6 : -Math.sign(orz) === sgn && Math.abs(orz) < reach + 0.4 && Math.abs(orx) < hs + 0.6;
          if (side) helper = true;
        }
        if (!strong && !helper) {
          speed = 0.75;
          this.hint('heavy', { icon: '💪', title: 'Težak sanduk', text: `Ide polako. Snaga ${DUNGEON_RULES.heavySnaga} (tvoja: ${this.attr('snaga')}) ili još jedan pas s iste strane guraju brže.` }, 40);
        }
      }
      const step = speed * dt * sgn;
      const nx = c.col.cx + (ax === 'x' ? step : 0);
      const nz = c.col.cz + (ax === 'z' ? step : 0);
      if (!this.crateFree(c, nx, nz)) continue;
      setBox(c.col, nx, nz);
      c.g.position.set(nx, c.y, nz);
      c.target = null;
      c.moved = true;
      if ((this.lastSend[c.id] || 0) + 0.1 < g.time) {
        this.lastSend[c.id] = g.time;
        this.send(`c:${c.id}`, { x: Math.round(nx * 100) / 100, z: Math.round(nz * 100) / 100 });
      }
      if (Math.random() < dt * 6) g.effects.dust?.(new THREE.Vector3(nx - sgn * (ax === 'x' ? hs : 0), c.y + 0.05, nz - sgn * (ax === 'z' ? hs : 0)));
    }
  }

  crateFree(c, x, z) {
    const W = this.world;
    const hs = c.size / 2;
    // sanduk ostaje na svojoj razini (ne pada u kanal, ne penje se na izbočinu)
    for (const [px, pz] of [[x - hs, z - hs], [x + hs, z - hs], [x - hs, z + hs], [x + hs, z + hs], [x, z]]) {
      if (Math.abs(W.groundHeight(px, pz) - c.y) > 0.05) return false;
      if (W.isWater(px, pz)) return false;
    }
    const probe = boxCollider(x, z, c.size - 0.02, c.size - 0.02, 0, 1);
    for (const o of W.colliders) {
      if (o === c.col) continue;
      if ((o.h ?? 6) <= c.y + 0.05) continue; // ugašeno ili ispod (most dolje, otvorena vrata)
      if (o.kind === 'bridge') continue;
      if (probe.maxX <= o.minX || probe.minX >= o.maxX || probe.maxZ <= o.minZ || probe.minZ >= o.maxZ) continue;
      return false;
    }
    return true;
  }

  // ---------------------------------------------------------------- petlja
  update(dt) {
    const g = this.game;
    if (!this.inRegion()) return;
    // ulazak drugih pasa (za postignuće "sam kroz tamu")
    if (!this.runSawOthers && this.othersInside()) this.runSawOthers = true;
    this.lamp.position.set(g.pos.x, g.pos.y + 2.4, g.pos.z);

    // sanduci koje guraju drugi psi: glatko do zadnje poznate pozicije
    for (const c of Object.values(this.crates)) {
      if (!c.target) continue;
      const k = 1 - Math.exp(-dt * 12);
      const nx = c.col.cx + (c.target.x - c.col.cx) * k;
      const nz = c.col.cz + (c.target.z - c.col.cz) * k;
      setBox(c.col, nx, nz);
      c.g.position.set(nx, c.y, nz);
      if (Math.hypot(c.target.x - nx, c.target.z - nz) < 0.01) c.target = null;
    }
    this.pushCrates(dt);
    // zadnja pozicija sanduka kad pas stane
    for (const c of Object.values(this.crates)) {
      if (c.moved && (this.lastSend[c.id] || 0) + 0.25 < g.time) {
        c.moved = false;
        this.lastSend[c.id] = g.time;
        this.send(`c:${c.id}`, { x: Math.round(c.col.cx * 100) / 100, z: Math.round(c.col.cz * 100) / 100 });
      }
    }

    // ploče
    for (const p of Object.values(this.plates)) {
      const was = p.pressed;
      p.pressed = this.platePressed(p);
      p.top.position.y = THREE.MathUtils.lerp(p.top.position.y, p.pressed ? 0.06 : 0.12, 1 - Math.exp(-dt * 10));
      p.top.material.emissive.setHex(p.pressed ? 0x6a4a10 : 0x000000);
      p.paw.visible = !p.pressed;
      if (p.pressed && !was) g.audio?.ui?.();
    }
    // D1: obje ploče odjednom 1 s → zaključano otvoreno
    const both = this.plates.p1.pressed && this.plates.p2.pressed;
    if (!this.st.d1) {
      this.bothTimer = both ? this.bothTimer + dt : 0;
      if (this.bothTimer > 1) this.latchDoor('d1', true);
      else if (this.plates.p1.pressed !== this.plates.p2.pressed && g.pos.z < ROOMS.ploce.z2 && g.pos.z > ROOMS.ploce.z1) {
        this.hint('plates', { icon: '🐾', title: 'Jedna ploča nije dovoljna', text: 'Treba pritisnuti obje odjednom. Nemaš društva? Gurni sanduk na drugu ploču.' }, 12);
      }
    }
    for (const [id, d] of Object.entries(this.doors)) {
      const want = d.latched || (id === 'd1' && both) ? 1 : 0;
      d.open = THREE.MathUtils.lerp(d.open, want, 1 - Math.exp(-dt * (want ? 3 : 5)));
      d.g.position.y = d.base + d.open * 4.3;
      d.col.h = d.open > 0.6 ? OFF : d.base + 6;
    }
    // most: dolje dok je ploča pritisnuta, ili zauvijek kad se povuče poluga
    const bridgeWant = this.bridge.latched || this.plates.p4.pressed ? 1 : 0;
    this.bridge.down = THREE.MathUtils.lerp(this.bridge.down, bridgeWant, 1 - Math.exp(-dt * 3.5));
    this.bridge.g.rotation.x = -(1 - this.bridge.down) * (Math.PI / 2 - 0.08);
    const isDown = this.bridge.down > 0.85;
    this.bridge.col.h = isDown ? KAT_F : OFF;
    this.bridge.col.top = isDown; // podignut most nije pod (inače bi pas hodao po dnu kanala)
    this.world.setBridgeDown(isDown);
    this.leverArm.rotation.x = THREE.MathUtils.lerp(this.leverArm.rotation.x, this.st.br ? 0.7 : -0.7, 1 - Math.exp(-dt * 6));

    // urne: svijetle redom; njuh pokazuje brojeve
    const revealing = this.revealUntil > g.time && this.st.u < 4;
    for (const u of this.urns) {
      const rank = this.order.indexOf(u.i);
      const lit = rank < this.st.u;
      u.mat.emissive.setHex(lit ? 0x2a7f99 : 0x000000);
      u.num.visible = revealing && rank < this.revealCount;
      if (u.num.visible && u.num.userData.rank !== rank) {
        u.num.material.map = glyphTexture(String(rank + 1), '#7fe0ff');
        u.num.material.needsUpdate = true;
        u.num.userData.rank = rank;
      }
    }

    // struja u kanalu nosi psa natrag (jug), osim jakih plivača
    if (g.swimming && g.pos.z > CH.z1 && g.pos.z < CH.z2) {
      const strong = this.attr('izdrzljivost') >= DUNGEON_RULES.currentIzd || (g.statsNow?.swim || 1) >= DUNGEON_RULES.currentSwim;
      const cur = strong ? 0.9 : 3.3;
      g.pos.z = Math.min(CH.z2 + 0.2, g.pos.z + cur * dt);
      if (!strong) this.hint('current', { icon: '🌊', title: 'Struja te nosi natrag!', text: `Plivanje uz struju traži Izdržljivost ${DUNGEON_RULES.currentIzd} (tvoja: ${this.attr('izdrzljivost')}). Ili netko stane na ploču da se spusti most.` }, 9);
    }

    // škrinja
    if (this.chestOpenAnim > 0 && this.chestOpenAnim < 1) {
      this.chestOpenAnim = Math.min(1, this.chestOpenAnim + dt * 1.5);
    }
    this.chestLid.rotation.x = -(this.st.ch ? Math.min(1, this.chestOpenAnim || 1) : 0) * 1.9;
    this.chestGlow.visible = this.st.ch;

    // napredak u questu po tome gdje je pas (radi i za one koji stignu kasnije)
    const up = g.pos.y > KAT_F - 0.35;
    if (g.pos.z < -10.6) g.setFlag('kat_d1');
    if (up && g.pos.z < -26.2) { g.setFlag('kat_izbocina'); this.reached.izb = true; }
    if (up && g.pos.z < -52.6) g.setFlag('kat_d3');
    if (up && g.pos.z < CH.z1 - 0.4) { g.setFlag('kat_kanal'); this.reached.kanal = true; }

    // savjeti po dvoranama (jednom po ulasku u dvoranu)
    const zone = this.world.zoneAt(g.pos.x, g.pos.z).id;
    if (zone !== this.lastZone) {
      this.lastZone = zone;
      if (zone === 'kat_izbocina' && !up) this.hint('z_izb', { icon: '🧗', title: 'Dvorana izbočine', text: `Izbočina je previsoka za običan skok. Doguraj težak sanduk do zida, pa skoči na njega. Snažan pas ili dva psa guraju ga brže.` }, 30);
      if (zone === 'kat_mirisi') this.hint('z_mir', { icon: '🏺', title: 'Dvorana mirisa', text: 'Četiri urne treba dotaknuti (E) točnim redom. Njuškaj (F) i pročitaj natpis na kamenu.' }, 30);
      if (zone === 'kat_kanal') this.hint('z_kan', { icon: '🌉', title: 'Podzemni kanal', text: 'Most se spušta dok netko stoji na ploči. Poluga s druge strane ga zaključa za sve.' }, 30);
    }
  }

  // za tracker (koliko je otvoreno)
  trackerItem() {
    if (!this.inRegion()) return null;
    // napredak ovog prolaska (ne trajne zastavice questa)
    const izb = this.reached.izb || this.st.d3 || this.st.u > 0 || this.st.br || this.st.ch;
    const kanal = this.st.br || this.reached.kanal || this.st.ch;
    const parts = [this.st.d1 ? '✔ ploče' : '○ ploče', izb ? '✔ izbočina' : '○ izbočina', this.st.d3 ? '✔ urne' : `○ urne ${this.st.u}/4`, kanal ? '✔ kanal' : '○ kanal', this.st.ch ? '✔ škrinja' : '○ škrinja'];
    const done = [this.st.d1, izb, this.st.d3, kanal, this.st.ch].filter(Boolean).length;
    return { title: '🏺 Katakombe Tvrđave', step: parts.join(' · '), progress: done / 5 };
  }
}

// ulaz u katakombe u dvorištu Tvrđave (dodaje se svijetu Broda)
export function addFortEntrance(world) {
  const root = world.root;
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const g = new THREE.Group();
  g.position.set(FORT_ENTRANCE.x, 0, FORT_ENTRANCE.z);
  const stone = lam(0x8a7a62);
  // luk
  for (const sz of [-1.5, 1.5]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3, 0.8), stone);
    p.position.set(0, 1.5, sz);
    p.castShadow = true;
    g.add(p);
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 3.8), stone);
  top.position.set(0, 3.25, 0);
  top.castShadow = true;
  g.add(top);
  // tamni otvor sa stubama koje vode dolje
  const hole = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 2.2), new THREE.MeshBasicMaterial({ color: 0x0d0a07 }));
  hole.position.set(-0.2, 0.03, 0);
  g.add(hole);
  for (let i = 0; i < 4; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 2), lam(0x6f6252));
    st.position.set(0.8 - i * 0.45, 0.05 - i * 0.001, 0);
    g.add(st);
  }
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
  flame.position.set(0.5, 2.6, -1.95);
  g.add(flame);
  const sign = spriteOf(glyphTexture('🏺', '#ffffff', 'rgba(40,30,20,0.8)'), 1);
  sign.position.set(0, 4.3, 0);
  g.add(sign);
  root.add(g);
  world.colliders.push(boxCollider(FORT_ENTRANCE.x, FORT_ENTRANCE.z - 1.5, 0.8, 0.8, 0, 3));
  world.colliders.push(boxCollider(FORT_ENTRANCE.x, FORT_ENTRANCE.z + 1.5, 0.8, 0.8, 0, 3));
}
