// Tamnice bez borbe: zajednički pogon za nove razine (Stara ložionica, Marsonija, Ribnjaci Jelas).
// Svaka razina je opis (spec) u svojoj datoteci: dvorane, vrata s uvjetom, ploče, sanduci
// (i vagoneti na tračnicama), sklopke (poluge, ventili, pločice mozaika, kipovi, ustave),
// redoslijedi (stani, dotakni ili zalaj pravim redom), natpisi, kamen povratka i škrinja.
//  • createTamnicaWorld(scene, spec) — svijet (pod, zidovi, vrata, ukrasi) kao i ostale regije
//  • Tamnica(game, spec)             — mehanizmi, dijeljenje s drugim psima, nagrade
//  • Tamnice(game, specs)            — sve tamnice zajedno (jedna kukica u game.js)
//  • addTamnicaEntrance(world, spec) — ulaz u svijetu iznad (Brod, Poloj, Ramarin)
// Stanje mehanizama dijele svi psi u istoj tamnici preko servera (poruke "obj", kao katakombe);
// server ga zaboravi kad zadnji pas izađe, pa svaki ulazak počinje ispočetka.
import * as THREE from 'three';
import { boxCollider, circleCollider, attachPhysics } from './physics.js';
import { ITEMS, QUEST_BY_ID } from './content.js';
import { rastSRazinom } from './nagrade.js';
import { odjeniTamnicu } from './ruho-tamnice.js';

const OFF = -50; // visina "isključenog" sudara (otvorena vrata)

// ------------------------------------------------------------------ pomoćno
export function canvasTex(size, draw, repeat = 1, h = size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = h;
  draw(c.getContext('2d'), size, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(repeat, repeat);
  return t;
}
const REKORD_BONUS = 1.25; // škrinja kad pas u ponovnom prolazu obori svoje najbolje vrijeme
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function rnd(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function shuffle(a, r) {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const glyphCache = new Map();
export function glyphTexture(text, color = '#ffe8b0', bg = null) {
  const key = `${text}|${color}|${bg}`;
  if (glyphCache.has(key)) return glyphCache.get(key);
  const t = canvasTex(128, (ctx, s) => {
    if (bg) {
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, s / 2 - 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = color;
    const len = [...text].length;
    ctx.font = `bold ${s * (len > 2 ? 0.4 : 0.62)}px system-ui, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, s / 2, s / 2 + 4);
  });
  glyphCache.set(key, t);
  return t;
}
export function spriteOf(tex, scale) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(scale, scale, 1);
  return s;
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
const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });

// ------------------------------------------------------------------ teme (zidovi i pod)
function brickTex() {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(21);
    ctx.fillStyle = '#5a3a2c';
    ctx.fillRect(0, 0, s, s);
    const rowH = 21;
    for (let row = 0; row < Math.ceil(s / rowH); row++) {
      const off = row % 2 ? 28 : 0;
      for (let x = -off; x < s; x += 56) {
        const v = 0.8 + r() * 0.35;
        ctx.fillStyle = `rgb(${Math.round(150 * v)},${Math.round(72 * v)},${Math.round(52 * v)})`;
        ctx.fillRect(x + 2, row * rowH + 2, 52, rowH - 4);
      }
    }
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(20,14,10,0.14)' : 'rgba(255,230,200,0.05)';
      ctx.fillRect(r() * s, r() * s, 2 + r() * 7, 2 + r() * 4);
    }
  });
}
function marbleTex(seed = 31) {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(seed);
    ctx.fillStyle = '#d8cdb8';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 2; x++) {
        const v = 0.9 + r() * 0.12;
        ctx.fillStyle = `rgb(${Math.round(226 * v)},${Math.round(214 * v)},${Math.round(192 * v)})`;
        ctx.fillRect(x * 128 + (y % 2) * 64 - 64 + 2, y * 64 + 2, 124, 60);
        ctx.fillRect(x * 128 + (y % 2) * 64 + 192 + 2 - 256, y * 64 + 2, 124, 60);
      }
    }
    ctx.strokeStyle = 'rgba(120,110,95,0.25)';
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      let x = r() * s;
      let y = r() * s;
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (r() - 0.5) * 40;
        y += (r() - 0.5) * 40;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}
function plankFloorTex() {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(41);
    ctx.fillStyle = '#4a4440';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 4; x++) {
        const v = 0.8 + r() * 0.3;
        ctx.fillStyle = `rgb(${Math.round(98 * v)},${Math.round(90 * v)},${Math.round(84 * v)})`;
        ctx.fillRect(x * 64 + 2, y * 32 + 2, 60, 28);
      }
    }
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = r() > 0.6 ? 'rgba(10,10,10,0.25)' : 'rgba(255,220,160,0.05)';
      ctx.fillRect(r() * s, r() * s, 2 + r() * 9, 2 + r() * 3);
    }
  });
}
function grassTex() {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(51);
    ctx.fillStyle = '#6f8f45';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1600; i++) {
      const v = r();
      ctx.fillStyle = v > 0.66 ? 'rgba(150,190,90,0.35)' : v > 0.33 ? 'rgba(60,90,40,0.3)' : 'rgba(170,150,90,0.18)';
      ctx.fillRect(r() * s, r() * s, 1 + r() * 2, 3 + r() * 6);
    }
  });
}
function reedTex() {
  return canvasTex(128, (ctx, s) => {
    const r = rnd(61);
    ctx.fillStyle = '#6f7d3a';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 120; i++) {
      const x = r() * s;
      const v = 0.7 + r() * 0.5;
      ctx.fillStyle = `rgb(${Math.round(120 * v)},${Math.round(140 * v)},${Math.round(70 * v)})`;
      ctx.fillRect(x, r() * s * 0.3, 2 + r() * 2, s);
      if (r() > 0.75) {
        ctx.fillStyle = '#6b4a2a';
        ctx.fillRect(x - 1, r() * s * 0.25, 5, 14);
      }
    }
  }, 1);
}
// Ledena špilja (Papuk): plavkasti led na zidovima, utabani snijeg na podu
function iceTex() {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(61);
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, '#cfeefa');
    g.addColorStop(1, '#8fc4dc');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 26; i++) {
      ctx.lineWidth = 1 + r() * 2;
      ctx.beginPath();
      let x = r() * s;
      let y = r() * s;
      ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (r() - 0.5) * 50;
        y += r() * 40;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(60,120,150,0.12)';
      ctx.fillRect(r() * s, r() * s, 2 + r() * 6, 2 + r() * 6);
    }
  });
}
function snowFloorTex() {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(67);
    ctx.fillStyle = '#e6eef5';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.8)' : 'rgba(150,175,200,0.25)';
      ctx.fillRect(r() * s, r() * s, 1 + r() * 3, 1 + r() * 3);
    }
  }, 1);
}
export { brickTex, marbleTex, plankFloorTex, grassTex, iceTex, snowFloorTex }; // teme dijele i pohodi (pohod-svijet.js)
const THEMES = {
  brick: { wall: brickTex, floor: plankFloorTex, wallH: 7, fog: { color: 0x1d1714, near: 18, far: 60 }, bg: '#2a2420', lintel: 0x5a4434, torch: true, outdoor: false, svjetlo: { sunce: 0xffe2c4, nebo: 0xdcd6d0, tlo: 0x54483e },
    ruho: { rub: 0x8a7a6a, stup: 'drvo', drvo: 0x6e4c2e, visi: 'lanac', visiBoja: 0xffc870, visiSjaj: 0x3a2408, sjaj: 0xff9a3c, prasina: 0xffd9a0 } },
  marble: { wall: () => marbleTex(33), floor: () => marbleTex(37), wallH: 7, fog: { color: 0x2a2620, near: 18, far: 62 }, bg: '#4a4438', lintel: 0xb8ab90, torch: true, outdoor: false, svjetlo: { sunce: 0xffe8cc, nebo: 0xe6e0d8, tlo: 0x6a5c4a },
    ruho: { rub: 0xd8ccb2, zlato: 0xb5533c, stup: 'okrugli', stupBoja: 0xe6dcc6, visi: 'lijana', visiBoja: 0x6f9a48, sjaj: 0xffa850, prasina: 0xffe8c0 } },
  ice: { wall: iceTex, floor: snowFloorTex, wallH: 7, fog: { color: 0xa9cfe2, near: 20, far: 75 }, bg: '#9fc4d8', lintel: 0xbfe3f2, torch: true, outdoor: false, svjetlo: { sunce: 0xf2f8ff, nebo: 0xd4e6f4, tlo: 0x6a8296 },
    ruho: { rub: 0xbfe6f6, stup: 'siga', visi: 'led', visiBoja: 0xe2f6ff, zar: 0x0c2430, sjaj: 0xffb070, prasina: 0xffffff } },
  reeds: { wall: reedTex, floor: grassTex, wallH: 2.6, fog: { color: 0xcfe0e0, near: 50, far: 170 }, bg: '#5d7a3c', lintel: null, torch: false, outdoor: true },
};

// Tema je ime iz THEMES ili cijeli opis teme (tamnice u Divljini imaju svoje, tamnice-divljine.js).
const temaZa = (spec) => (spec.theme && typeof spec.theme === 'object' ? spec.theme : THEMES[spec.theme]) || THEMES.brick;

// natpis na zidu (upute za klince)
function plaqueMesh(text, w = 3.4, h = 1.05, colors = ['#3b3125', '#c9a86a', '#f3dfb4']) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = colors[1];
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 148);
  ctx.fillStyle = colors[2];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = text.split('\n');
  let size = 40;
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  while (size > 16 && lines.some((l) => ctx.measureText(l).width > 470)) {
    size -= 2;
    ctx.font = `bold ${size}px system-ui, sans-serif`;
  }
  lines.forEach((l, i) => ctx.fillText(l, 256, 80 + (i - (lines.length - 1) / 2) * (size + 8)));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}

// ------------------------------------------------------------------ svijet
export function createTamnicaWorld(scene, spec) {
  const theme = temaZa(spec);
  const root = new THREE.Group();
  root.name = `${spec.id}World`;
  scene.add(root);
  const colliders = [];
  const updaters = [];
  const W = spec.halfWidth || 12;
  const zMax = spec.zMax;
  const zMin = spec.zMin;
  const wallTex = theme.wall();
  const floorTex = theme.floor();
  // ultra: fuge su već naslikane, pa se dodaje samo hrapavost
  wallTex.userData.razred = floorTex.userData.razred = 'beton';
  const WALL_H = theme.wallH;

  const box = (w, h, d, mat, x, y, z, { shadow = true, receive = true } = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = receive;
    root.add(m);
    return m;
  };
  const wall = (x1, z1, x2, z2) => {
    const w = Math.abs(x2 - x1) || 1;
    const d = Math.abs(z2 - z1) || 1;
    if (w < 0.05 || d < 0.05) return;
    const tex = wallTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(w, d) / 4, WALL_H / 4);
    const m = box(w, WALL_H, d, new THREE.MeshLambertMaterial({ map: tex }), (x1 + x2) / 2, WALL_H / 2, (z1 + z2) / 2, { shadow: false });
    m.userData.razmakIgnore = true;
    colliders.push(boxCollider((x1 + x2) / 2, (z1 + z2) / 2, w, d, 0, 30));
  };

  // pod
  const fTex = floorTex.clone();
  fTex.needsUpdate = true;
  fTex.repeat.set((2 * W + 8) / 4, (zMax - zMin + 8) / 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * W + 8, zMax - zMin + 8), new THREE.MeshLambertMaterial({ map: fTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (zMax + zMin) / 2);
  floor.receiveShadow = true;
  root.add(floor);

  // vanjski zidovi
  wall(-W - 0.4, zMax + 0.4, -W - 0.4, zMin - 0.4);
  wall(W + 0.4, zMax + 0.4, W + 0.4, zMin - 0.4);
  wall(-W - 0.8, zMax + 0.4, W + 0.8, zMax + 0.4);
  wall(-W - 0.8, zMin - 0.4, W + 0.8, zMin - 0.4);
  // poprečni zidovi s prolazom (vrata dodaje Tamnica)
  for (const g of spec.gates || []) {
    if (g.kind === 'none') continue;
    const gx = g.x || 0;
    const hw = (g.w || 4) / 2;
    wall(-W, g.z, gx - hw, g.z);
    wall(gx + hw, g.z, W, g.z);
    if (theme.lintel != null) box(hw * 2 + 0.6, 0.8, 1.2, lam(theme.lintel), gx, 4.6, g.z, { shadow: false }).userData.razmakIgnore = true;
  }
  // izdignute platforme (na njih se skače preko sanduka)
  for (const l of spec.ledges || []) {
    const w = l.x2 - l.x1;
    const d = l.z2 - l.z1;
    const top = floorTex.clone();
    top.needsUpdate = true;
    top.repeat.set(w / 4, d / 4);
    const side = wallTex.clone();
    side.needsUpdate = true;
    side.repeat.set(Math.max(w, d) / 4, l.h / 4);
    const sm = spec.theme === 'reeds' ? new THREE.MeshLambertMaterial({ color: 0x8a6440 }) : new THREE.MeshLambertMaterial({ map: side });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, l.h, d), [sm, sm, new THREE.MeshLambertMaterial({ map: top }), sm, sm, sm]);
    m.position.set((l.x1 + l.x2) / 2, l.h / 2, (l.z1 + l.z2) / 2);
    m.receiveShadow = true;
    m.castShadow = true;
    m.userData.razmakIgnore = true;
    root.add(m);
    colliders.push(boxCollider((l.x1 + l.x2) / 2, (l.z1 + l.z2) / 2, w, d, 0, l.h, { top: true, kind: 'ledge' }));
  }
  // bazeni (ukras s rubom: pas ih obiđe)
  const waterMats = [];
  for (const p of spec.pools || []) {
    const w = p.x2 - p.x1;
    const d = p.z2 - p.z1;
    const rimH = p.rim ?? 0.7;
    const rimMat = lam(p.rimColor ?? 0xcfc3a8);
    for (const [x, z, ww, dd] of [[(p.x1 + p.x2) / 2, p.z1, w + 0.5, 0.5], [(p.x1 + p.x2) / 2, p.z2, w + 0.5, 0.5], [p.x1, (p.z1 + p.z2) / 2, 0.5, d], [p.x2, (p.z1 + p.z2) / 2, 0.5, d]]) {
      box(ww, rimH, dd, rimMat, x, rimH / 2, z, { shadow: false }).userData.razmakIgnore = true;
    }
    const wm = new THREE.MeshLambertMaterial({ color: p.color ?? 0x3f8ea3, transparent: true, opacity: 0.85, emissive: 0x0b2a33 });
    waterMats.push(wm);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, d - 0.4), wm);
    water.rotation.x = -Math.PI / 2;
    water.position.set((p.x1 + p.x2) / 2, rimH - 0.15, (p.z1 + p.z2) / 2);
    water.userData.razmakIgnore = true;
    root.add(water);
    colliders.push(boxCollider((p.x1 + p.x2) / 2, (p.z1 + p.z2) / 2, w + 0.5, d + 0.5, 0, p.blockH ?? 1.6));
  }
  if (waterMats.length) updaters.push((dt, t) => { for (const m of waterMats) m.opacity = 0.82 + Math.sin(t * 1.4) * 0.04; });

  // ulazne stube
  const stairMat = lam(theme.stairs ?? (spec.theme === 'reeds' ? 0x8a6b45 : spec.theme === 'marble' ? 0xbcae92 : spec.theme === 'ice' ? 0xbfd8e6 : 0x6a5a4c));
  for (let i = 0; i < 6; i++) box(5, 0.35, 0.7, stairMat, 0, 0.17 + i * 0.35, zMax - 0.45 - i * 0.05, { shadow: false }).userData.razmakIgnore = true;

  // baklje (bez pravih svjetala: plamen + sjaj)
  if (theme.torch) {
    const flameMat = new THREE.MeshBasicMaterial({ color: theme.flame ?? 0xffb347 });
    const haloTex = canvasTex(64, (ctx, s) => {
      const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      // sjaj je u boji plamena (zelen u Krijesničkoj špilji, ružičast kod vila)
      const [cr, cg, cb] = [16, 8, 0].map((q) => ((theme.flame ?? 0xffa040) >> q) & 255);
      g.addColorStop(0, `rgba(${cr},${cg},${cb},0.9)`);
      g.addColorStop(0.4, `rgba(${cr},${cg},${cb},0.3)`);
      g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    });
    const flames = [];
    let i = 0;
    for (let z = zMax - 4; z > zMin + 2; z -= 9) {
      for (const x of [-W, W]) {
        const side = Math.sign(x);
        const st = box(0.12, 0.7, 0.12, lam(0x3a2a1a), x - side * 0.25, 2.6, z, { shadow: false, receive: false });
        st.userData.razmakIgnore = true;
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), flameMat);
        f.position.set(x - side * 0.25, 3.08, z);
        f.userData.razmakIgnore = true;
        root.add(f);
        const h = spriteOf(haloTex, 2.6);
        h.position.copy(f.position);
        root.add(h);
        flames.push({ f, h, ph: i++ * 1.7 });
      }
    }
    updaters.push((dt, t) => {
      for (const fl of flames) {
        const k = 1 + Math.sin(t * 9 + fl.ph) * 0.12 + Math.sin(t * 23 + fl.ph) * 0.05;
        fl.f.scale.set(k, k * 1.25, k);
        fl.h.material.opacity = 0.75 + Math.sin(t * 7 + fl.ph) * 0.15;
      }
    });
  }

  if (theme.ruho) {
    const baklje = [];
    if (theme.torch) for (let z = zMax - 4; z > zMin + 2; z -= 9) baklje.push([-W, 0, z], [W, 0, z]);
    odjeniTamnicu({
      root, updaters, W: W - 0.1, H: WALL_H, baklje, stil: theme.ruho,
      dionice: [{ z1: zMin, z2: zMax, y: 0 }],
      poprecni: (spec.gates || []).filter((g) => g.kind !== 'none').map((g) => ({ z: g.z, y: 0, gx: g.x || 0, hw: (g.w || 4) / 2 })),
    });
  }

  // natpisi dvorana: na zidu prema kojem pas gleda (sjever, -z)
  for (const room of spec.rooms || []) {
    if (!room.plaque) continue;
    const m = plaqueMesh(room.plaque, 3.4, 1.05, spec.plaqueColors);
    const y = theme.outdoor ? 1.6 : 5.8;
    if (theme.outdoor) {
      // na otvorenom: ploča na dva stupića
      const px = room.plaqueX ?? -6;
      m.position.set(px, y, room.z1 + 0.65);
      for (const sx of [-1.4, 1.4]) box(0.14, 1.6, 0.14, lam(0x6b4a2a), px + sx, 0.8, room.z1 + 0.55, { shadow: false }).userData.razmakIgnore = true;
    } else {
      m.position.set(0, y, room.z1 + 0.62);
    }
    m.userData.razmakIgnore = true;
    root.add(m);
  }

  const ctx = { root, colliders, updaters, box, lam, wall, spec, W, theme, canvasTex, spriteOf, glyphTexture, rnd };
  spec.decor?.(ctx);

  const bounds = { minX: -W + 0.5, maxX: W - 0.5, minZ: zMin + 0.5, maxZ: zMax - 0.5 };
  function groundHeight(x, z) {
    for (const l of spec.ledges || []) if (x > l.x1 && x < l.x2 && z > l.z1 && z < l.z2) return l.h;
    return 0;
  }
  const zones = spec.zones;
  function zoneAt(x, z) {
    for (const zone of zones) {
      const [x1, z1, x2, z2] = zone.rect;
      if (x >= x1 && x <= x2 && z >= z1 && z <= z2) return zone;
    }
    return zones[zones.length - 1];
  }
  function update(dt, t) {
    for (const fn of updaters) fn(dt, t);
  }
  return attachPhysics({
    id: spec.id,
    root,
    colliders,
    roads: [],
    groundHeight,
    isWater: () => false,
    zoneAt,
    zones,
    update,
    updaters,
    spawn: spec.spawn,
    bounds,
    fog: spec.fog || theme.fog,
    mood: theme.outdoor ? 'day' : 'cave',
    noAmbient: !theme.outdoor,
    svjetlo: spec.svjetlo || theme.svjetlo || null,
    noExplore: true,
    noNav: true,
    waterY: -5,
    swimYAt: () => -5,
    waterSurfaceAt: () => -5,
    map: { water: (spec.pools || []).map((p) => ({ x1: p.x1, z1: p.z1, x2: p.x2, z2: p.z2 })), ponds: [], bg: spec.mapBg || theme.bg },
    name: spec.name,
  });
}

// ------------------------------------------------------------------ ulaz u svijetu iznad
export function addTamnicaEntrance(world, spec) {
  const e = spec.entrance;
  const g = new THREE.Group();
  // na brdovitom terenu (Papuk) ulaz stoji na tlu
  const y0 = world.hilly && world.groundHeight ? world.groundHeight(e.x, e.z) : 0;
  g.position.set(e.x, y0, e.z);
  g.rotation.y = e.ry || 0;
  g.name = `${spec.id}Ulaz`;
  const cols = [];
  if (spec.entranceProp) spec.entranceProp(g, cols, { lam, spriteOf, glyphTexture, canvasTex });
  else {
    // jednostavan kameni luk s tamnim otvorom
    const stone = lam(0x8a7a62);
    for (const sx of [-1.5, 1.5]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3, 0.8), stone);
      p.position.set(sx, 1.5, 0);
      p.castShadow = true;
      g.add(p);
      cols.push([sx, 0, 0.8, 0.8, 3]);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.7, 0.9), stone);
    top.position.set(0, 3.25, 0);
    g.add(top);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 2.4), new THREE.MeshBasicMaterial({ color: 0x0d0a07 }));
    hole.position.set(0, 0.03, -0.2);
    g.add(hole);
  }
  const sign = spriteOf(glyphTexture(spec.icon, '#ffffff', 'rgba(40,30,20,0.8)'), 1.1);
  sign.position.set(0, spec.entranceSignY || 4.4, 0);
  g.add(sign);
  // u velikoj Divljini ulaz se crta samo kad je pas blizu
  if (world.mjesto) world.mjesto(e.x, e.z, g);
  else world.root.add(g);
  // sudari (lokalne koordinate ulaza → svijet)
  const cos = Math.cos(e.ry || 0);
  const sin = Math.sin(e.ry || 0);
  for (const [lx, lz, w, d, h] of cols) {
    const x = e.x + lx * cos + lz * sin;
    const z = e.z - lx * sin + lz * cos;
    world.colliders.push(y0 ? Object.assign(boxCollider(x, z, w, d, e.ry || 0, y0 + h), { base: y0 }) : boxCollider(x, z, w, d, e.ry || 0, h));
  }
  return g;
}

// ------------------------------------------------------------------ mehanizmi i co-op
export class Tamnica {
  constructor(game, spec) {
    this.game = game;
    this.spec = spec;
    this.id = spec.id;
    this.world = game.worlds[spec.id];
    this.rules = { heavySnaga: 8, seqNjuh: 7, pamet: 7, coopBonus: 0.25, ...(spec.rules || {}) };
    this.group = new THREE.Group();
    this.group.name = `${spec.id}Mehanizmi`;
    this.world.root.add(this.group);
    this.colStart = this.world.colliders.length;
    this.day = today();
    this.lastSend = {};
    this.hintCd = {};
    this.build();
    this.reset();
    const on = (type, fn) => {
      game.net.on(type, fn);
      game.netHandlers?.push([type, fn]);
    };
    on('obj', (m) => m.region === this.id && this.applyRemote(m.id, m.s, true));
    on('objs', (m) => {
      if (m.region !== this.id || !Array.isArray(m.list)) return;
      for (const [id, s] of m.list) this.applyRemote(id, s, false);
    });
  }

  // nasumično, ali isto za sve pse istog dana
  rand(key) {
    return rnd(hashStr(`${this.id}:${key}:${this.day}`));
  }

  // ---------------------------------------------------------------- 3D mehanizmi
  build() {
    const root = this.group;
    const W = this.world;
    const S = this.spec;
    // ploče
    this.plates = {};
    for (const p of S.plates || []) {
      const g = new THREE.Group();
      g.position.set(p.x, p.y || 0, p.z);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 2.1), lam(0x6f6252));
      base.position.y = 0.05;
      base.receiveShadow = true;
      g.add(base);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 1.7), lam(p.color ?? 0x9b8a6c));
      top.position.y = 0.12;
      top.receiveShadow = true;
      g.add(top);
      const paw = spriteOf(glyphTexture(p.icon || '🐾', '#ffd27a'), 0.9);
      paw.position.y = 0.7;
      g.add(paw);
      root.add(g);
      this.plates[p.id] = { ...p, y: p.y || 0, g, top, paw, pressed: false };
    }
    // vrata
    this.gates = {};
    for (const gt of S.gates || []) {
      const gate = { ...gt, x: gt.x || 0, w: gt.w || 4, open: 0, latched: false, condT: 0, g: null, col: null };
      if (gt.kind !== 'none' && gt.kind !== 'open') {
        const g = new THREE.Group();
        g.position.set(gate.x, 0, gt.z);
        const hw = gate.w / 2;
        if (gt.kind === 'water') {
          const wm = new THREE.MeshLambertMaterial({ color: 0x3f8ea3, transparent: true, opacity: 0.8, emissive: 0x0b2a33 });
          const slab = new THREE.Mesh(new THREE.BoxGeometry(gate.w, 1.2, 5), wm);
          slab.position.y = 0.6;
          g.add(slab);
          for (let i = 0; i < 6; i++) {
            const s = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.8), new THREE.MeshBasicMaterial({ color: 0xbfe9f2, transparent: true, opacity: 0.5, depthWrite: false }));
            s.rotation.x = -Math.PI / 2;
            s.position.set(-hw + 0.4 + (i * (gate.w - 0.8)) / 5, 1.22, -1 + (i % 3) * 0.9);
            g.add(s);
          }
          gate.slab = slab;
        } else if (gt.kind === 'ice') {
          const slab = new THREE.Mesh(new THREE.BoxGeometry(gate.w, 4.4, 0.9), new THREE.MeshLambertMaterial({ color: 0xbfe9f7, emissive: 0x1d4a5a, transparent: true, opacity: 0.82 }));
          slab.position.y = 2.2;
          g.add(slab);
          for (let i = 0; i < 5; i++) {
            const ic = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.8, 6), new THREE.MeshLambertMaterial({ color: 0xe6f8ff, transparent: true, opacity: 0.9 }));
            ic.rotation.x = Math.PI;
            ic.position.set(-gate.w / 2 + 0.5 + (i * (gate.w - 1)) / 4, 4.0, 0.5);
            g.add(ic);
          }
        } else if (gt.kind === 'stone') {
          const slab = new THREE.Mesh(new THREE.BoxGeometry(gate.w, 4.4, 0.5), new THREE.MeshLambertMaterial({ map: canvasTex(128, (ctx, s) => {
            ctx.fillStyle = '#cdbf9f';
            ctx.fillRect(0, 0, s, s);
            ctx.strokeStyle = '#8f8064';
            ctx.lineWidth = 6;
            ctx.strokeRect(10, 10, s - 20, s - 20);
            ctx.fillStyle = '#7a6a50';
            ctx.font = 'bold 44px serif';
            ctx.textAlign = 'center';
            ctx.fillText(gt.glyph || 'SPQB', s / 2, s / 2 + 14);
          }) }));
          slab.position.y = 2.2;
          slab.castShadow = true;
          g.add(slab);
        } else {
          // rešetka (bars) ili drvena vrata (gate)
          const mat = gt.kind === 'gate' ? lam(0x6b4a2a) : lam(0x3a3632);
          const n = Math.max(3, Math.round(gate.w / 0.6));
          for (let i = 0; i <= n; i++) {
            const bar = new THREE.Mesh(new THREE.BoxGeometry(gt.kind === 'gate' ? gate.w / n - 0.04 : 0.12, 4.4, gt.kind === 'gate' ? 0.16 : 0.12), mat);
            bar.position.set(-hw + (i * gate.w) / n, 2.2, 0);
            if (gt.kind === 'gate' && i === n) continue;
            if (gt.kind === 'gate') bar.position.x += gate.w / n / 2;
            bar.castShadow = true;
            g.add(bar);
          }
          for (const y of [0.6, 2.2, 3.8]) {
            const cross = new THREE.Mesh(new THREE.BoxGeometry(gate.w, 0.12, 0.18), gt.kind === 'gate' ? lam(0x3a2a1a) : mat);
            cross.position.y = y;
            g.add(cross);
          }
        }
        root.add(g);
        gate.g = g;
        gate.col = boxCollider(gate.x, gt.z, gate.w, gt.kind === 'water' ? 5 : 0.5, 0, 30);
        W.colliders.push(gate.col);
      }
      this.gates[gt.id] = gate;
    }
    // tračnice (ukras na podu; vagoneti se drže njih)
    this.rails = S.rails || [];
    const railMat = lam(0x5a5a5e);
    const tieMat = lam(0x4a3524);
    for (const r of this.rails) {
      const len = r.axis === 'z' ? Math.abs(r.z2 - r.z1) : Math.abs(r.x2 - r.x1);
      const cx = r.axis === 'z' ? r.x : (r.x1 + r.x2) / 2;
      const cz = r.axis === 'z' ? (r.z1 + r.z2) / 2 : r.z;
      for (const o of [-0.45, 0.45]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(r.axis === 'z' ? 0.08 : len + 1.2, 0.08, r.axis === 'z' ? len + 1.2 : 0.08), railMat);
        rail.position.set(cx + (r.axis === 'z' ? o : 0), 0.06, cz + (r.axis === 'z' ? 0 : o));
        root.add(rail);
      }
      for (let k = -len / 2 - 0.5; k <= len / 2 + 0.5; k += 0.7) {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(r.axis === 'z' ? 1.3 : 0.22, 0.05, r.axis === 'z' ? 0.22 : 1.3), tieMat);
        tie.position.set(cx + (r.axis === 'x' ? k : 0), 0.03, cz + (r.axis === 'z' ? k : 0));
        root.add(tie);
      }
    }
    // sanduci, vagoneti, blokovi, bale
    this.crates = {};
    for (const c of S.crates || []) {
      const g = this.crateMesh(c);
      root.add(g);
      const y = c.y || 0;
      const col = boxCollider(c.x, c.z, c.size, c.size, 0, y + c.h, { top: true, kind: 'crate' });
      W.colliders.push(col);
      this.crates[c.id] = { ...c, y, g, col, home: { x: c.x, z: c.z, axis: c.axis }, axis: c.axis, target: null };
      g.position.set(c.x, y, c.z);
    }
    // sklopke: poluge, ventili, pločice, kipovi, okretnice, kotači ustava
    this.switches = {};
    for (const s of S.switches || []) {
      const sw = { ...s, states: s.states || 2, g: null };
      const g = new THREE.Group();
      g.position.set(s.x, 0, s.z);
      this.switchMesh(sw, g);
      root.add(g);
      sw.g = g;
      if (s.solid !== false && !['tile', 'turntable'].includes(s.kind)) W.colliders.push(circleCollider(s.x, s.z, s.r || 0.45, s.solidH || 1.1));
      this.switches[s.id] = sw;
    }
    // redoslijedi (stani na ploču, dotakni ili zalaj pravim redom)
    this.seqs = {};
    for (const q of S.seqs || []) {
      const items = q.items.map((it, i) => {
        const g = new THREE.Group();
        g.position.set(it.x, 0, it.z);
        let mat;
        if (q.by === 'step') {
          const base = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 2), lam(0x8f8064));
          base.position.y = 0.05;
          g.add(base);
          mat = lam(it.color ?? 0xd6c9a8);
          const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 1.7), mat);
          top.position.y = 0.12;
          g.add(top);
          const lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: glyphTexture(it.label, it.labelColor || '#5a4a32'), transparent: true }));
          lbl.rotation.x = -Math.PI / 2;
          lbl.position.y = 0.18;
          g.add(lbl);
        } else {
          const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, it.h || 1, 10), mat = lam(it.color ?? 0x8a7a62));
          ped.position.y = (it.h || 1) / 2;
          ped.castShadow = true;
          g.add(ped);
          if (it.mesh) it.mesh(g);
          W.colliders.push(circleCollider(it.x, it.z, 0.55, it.h || 1));
        }
        const icon = spriteOf(glyphTexture(it.icon || it.label, '#ffffff', 'rgba(40,30,20,0.75)'), 0.85);
        icon.position.y = q.by === 'step' ? 1.3 : (it.h || 1) + 0.8;
        g.add(icon);
        const num = spriteOf(glyphTexture('1', '#7fe0ff'), 0.9);
        num.position.y = icon.position.y + 0.9;
        num.visible = false;
        g.add(num);
        root.add(g);
        return { ...it, i, g, mat, num, icon };
      });
      this.seqs[q.id] = { ...q, items, onItem: -1 };
    }
    // natpisi koji se čitaju (E)
    this.readables = (S.readables || []).map((r) => {
      const stone = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.4), lam(r.color ?? 0x8a7a62));
      stone.position.set(r.x, 0.6, r.z);
      stone.rotation.y = r.ry || 0;
      stone.castShadow = true;
      root.add(stone);
      const ic = spriteOf(glyphTexture(r.icon || '📜', '#ffffff'), 0.7);
      ic.position.set(r.x, 1.7, r.z);
      root.add(ic);
      W.colliders.push(boxCollider(r.x, r.z, 1.6, 0.4, r.ry || 0, 1.2));
      return r;
    });
    // kamenje povratka
    for (const r of S.resets || []) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.9, 8), lam(0x5d6b7a, 0x0a1420));
      s.position.set(r.x, 0.45, r.z);
      root.add(s);
      const ic = spriteOf(glyphTexture('↺', '#bfe3ff'), 0.6);
      ic.position.set(r.x, 1.3, r.z);
      root.add(ic);
      W.colliders.push(circleCollider(r.x, r.z, 0.5, 0.9));
    }
    // škrinja
    const C = S.chest;
    const chest = new THREE.Group();
    const cy = this.world.groundHeight(C.x, C.z);
    chest.position.set(C.x, cy, C.z);
    chest.rotation.y = C.ry || 0;
    const wood = lam(0x5a3c22);
    const goldMat = lam(0xd9a441, 0x2a1a00);
    const cbody = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.1), wood);
    cbody.position.y = 0.45;
    cbody.castShadow = true;
    chest.add(cbody);
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.9, -0.55);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.8, 12, 1, false, 0, Math.PI), wood);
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
    W.colliders.push(boxCollider(C.x, C.z, 1.8, 1.1, C.ry || 0, cy + 1.2));
    // izlaz (stube ili stazica natrag)
    const X = S.exit;
    const ex = new THREE.Group();
    ex.position.set(X.x, this.world.groundHeight(X.x, X.z), X.z);
    const exMat = lam(0x857358);
    for (let i = 0; i < 4; i++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.5), exMat);
      st.position.set(0, 0.04 + i * 0.002, -0.9 + i * 0.6);
      ex.add(st);
    }
    const exIc = spriteOf(glyphTexture('⬆', '#ffffff', 'rgba(40,60,40,0.8)'), 0.8);
    exIc.position.y = 1.6;
    ex.add(exIc);
    root.add(ex);
    // svjetlo uz psa (samo u zatvorenim tamnicama)
    const tema = temaZa(S);
    if (!tema.outdoor) {
      this.lamp = new THREE.PointLight(S.lampa ?? tema.lamp ?? 0xffc27a, tema.lampI ?? 9, tema.lampR ?? 13, 1.2);
      this.lamp.castShadow = false;
      root.add(this.lamp);
    }
    S.build?.(this);
  }

  crateMesh(c) {
    const g = new THREE.Group();
    const look = c.look || 'crate';
    if (look === 'cart') {
      // vagonet: željezni sanduk na četiri kotača
      const body = new THREE.Mesh(new THREE.BoxGeometry(c.size, c.h - 0.25, c.size * 0.92), lam(0x6d4a36));
      body.position.y = 0.25 + (c.h - 0.25) / 2;
      body.castShadow = true;
      g.add(body);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(c.size + 0.06, 0.1, c.size * 0.92 + 0.06), lam(0x2e2b2a));
      rim.position.y = c.h;
      g.add(rim);
      const wheelMat = lam(0x2b2b2e);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 12), wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(sx * (c.size / 2 - 0.08), 0.2, sz * (c.size / 2 - 0.22));
        g.add(w);
      }
      if (c.load) {
        const coal = new THREE.Mesh(new THREE.BoxGeometry(c.size - 0.15, 0.2, c.size * 0.92 - 0.15), lam(c.load));
        coal.position.y = c.h - 0.05;
        g.add(coal);
      }
    } else if (look === 'block') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(c.size, c.h, c.size), new THREE.MeshLambertMaterial({ map: marbleTex(43) }));
      body.position.y = c.h / 2;
      body.castShadow = true;
      g.add(body);
    } else if (look === 'ice' || look === 'snow') {
      // blok leda (proziran, plav) ili velika gruda snijega
      const body = new THREE.Mesh(
        look === 'ice' ? new THREE.BoxGeometry(c.size, c.h, c.size) : new THREE.BoxGeometry(c.size, c.h, c.size, 2, 2, 2),
        look === 'ice' ? new THREE.MeshLambertMaterial({ color: 0xbfe9f7, emissive: 0x15394a, transparent: true, opacity: 0.88 }) : lam(0xf6f9fc),
      );
      body.position.y = c.h / 2;
      body.castShadow = true;
      g.add(body);
      if (look === 'snow') {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(c.size * 0.55, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xffffff));
        cap.scale.y = 0.35;
        cap.position.y = c.h;
        g.add(cap);
      }
    } else if (look === 'bale') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(c.size, c.h, c.size), lam(0xd9b45a));
      body.position.y = c.h / 2;
      body.castShadow = true;
      g.add(body);
      for (const o of [-0.25, 0.25]) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(c.size + 0.04, c.h + 0.04, 0.06), lam(0x8a6a2a));
        band.position.set(0, c.h / 2, o * c.size);
        g.add(band);
      }
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(c.size, c.h, c.size), lam(c.heavy ? 0x4a3020 : 0x9a6a3c));
      body.position.y = c.h / 2;
      body.castShadow = true;
      g.add(body);
      for (const y of [0.12, c.h - 0.12]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(c.size + 0.04, 0.08, c.size + 0.04), lam(c.heavy ? 0x2c2a28 : 0x6b4a2a));
        b.position.y = y;
        g.add(b);
      }
      if (c.load) {
        const coal = new THREE.Mesh(new THREE.BoxGeometry(c.size - 0.2, 0.18, c.size - 0.2), lam(c.load));
        coal.position.y = c.h + 0.05;
        g.add(coal);
      }
    }
    if (c.heavy) {
      const lbl = spriteOf(glyphTexture('💪', '#ffffff'), 0.7);
      lbl.position.y = c.h + 0.6;
      g.add(lbl);
    }
    if (c.icon) {
      const lbl = spriteOf(glyphTexture(c.icon, '#ffffff'), 0.7);
      lbl.position.y = c.h + (c.heavy ? 1.3 : 0.6);
      g.add(lbl);
    }
    return g;
  }

  switchMesh(sw, g) {
    const k = sw.kind;
    if (sw.mesh) sw.mesh(g, sw); // vlastiti izgled (zrcala, zvona, gljive)
    if (k === 'lever') {
      const lb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.5), lam(0x4a4440));
      lb.position.y = 0.25;
      g.add(lb);
      const arm = new THREE.Group();
      arm.position.y = 0.45;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), lam(0x6b4a2a));
      stick.position.y = 0.55;
      arm.add(stick);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), lam(0xc4402f));
      knob.position.y = 1.1;
      arm.add(knob);
      arm.rotation.x = -0.7;
      g.add(arm);
      sw.arm = arm;
    } else if (k === 'valve' || k === 'wheel') {
      // stup s cijevi i kotačem; lampica: crveno = zatvoreno, zeleno = otvoreno
      const big = k === 'wheel';
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, big ? 1.2 : 1, 8), lam(big ? 0x6b4a2a : 0x5d5a55));
      post.position.y = big ? 0.6 : 0.5;
      g.add(post);
      const wheel = new THREE.Group();
      wheel.position.y = big ? 1.3 : 1.05;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(big ? 0.55 : 0.36, 0.05, 6, 16), lam(big ? 0x8a6a42 : 0xb8332a));
      wheel.add(ring);
      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(big ? 1.05 : 0.68, 0.05, 0.05), ring.material);
        sp.rotation.z = (i * Math.PI) / 4;
        wheel.add(sp);
      }
      wheel.rotation.x = -Math.PI / 2;
      g.add(wheel);
      sw.wheel = wheel;
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: 0xd03a2a }));
      light.position.set(0, big ? 1.75 : 1.5, 0);
      g.add(light);
      sw.light = light;
      if (k === 'valve') {
        const puff = spriteOf(canvasTex(64, (ctx, s) => {
          const gr = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
          gr.addColorStop(0, 'rgba(255,255,255,0.85)');
          gr.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = gr;
          ctx.fillRect(0, 0, s, s);
        }), 1.4);
        puff.position.y = 2.1;
        puff.visible = false;
        g.add(puff);
        sw.puff = puff;
      }
    } else if (k === 'tile') {
      const size = sw.size || 2.4;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(size + 0.1, 0.06, size + 0.1), lam(0x7a6a50));
      frame.position.y = 0.03;
      g.add(frame);
      const pivot = new THREE.Group();
      pivot.position.y = 0.07;
      const tile = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshLambertMaterial({ map: sw.tex ? sw.tex() : glyphTexture('?') }));
      tile.rotation.x = -Math.PI / 2;
      pivot.add(tile);
      g.add(pivot);
      sw.pivot = pivot;
      sw.tileMat = tile.material;
    } else if (k === 'statue') {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), lam(0xcfc3a8));
      ped.position.y = 0.5;
      ped.castShadow = true;
      g.add(ped);
      const pivot = new THREE.Group();
      pivot.position.y = 1;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.1, 10), lam(0xe8dfcc));
      body.position.y = 0.55;
      body.castShadow = true;
      pivot.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), lam(0xe8dfcc));
      head.position.y = 1.3;
      pivot.add(head);
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 8), lam(0xd8cdb4));
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, 1.28, 0.42);
      pivot.add(snout);
      // strelica na postolju pokazuje kamo kip gleda
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 3), lam(0xd9a441, 0x2a1a00));
      arrow.rotation.x = Math.PI / 2;
      arrow.position.set(0, -0.4, 0.75);
      pivot.add(arrow);
      g.add(pivot);
      const ic = spriteOf(glyphTexture(sw.icon || '🗿', '#ffffff', 'rgba(40,30,20,0.6)'), 0.8);
      ic.position.y = 3.2;
      g.add(ic);
      sw.pivot = pivot;
    } else if (k === 'turntable') {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(sw.r || 1.5, sw.r || 1.5, 0.08, 24), lam(0x56524c));
      disc.position.y = 0.04;
      g.add(disc);
      const pivot = new THREE.Group();
      pivot.position.y = 0.1;
      for (const o of [-0.45, 0.45]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, (sw.r || 1.5) * 2 - 0.1), lam(0x8a8a8e));
        rail.position.x = o;
        pivot.add(rail);
      }
      g.add(pivot);
      sw.pivot = pivot;
    } else if (k === 'counter') {
      // brojilo s pločom: E povećava broj
      const post = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 0.3), lam(0x6b4a2a));
      post.position.y = 0.75;
      g.add(post);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: glyphTexture('0', '#1d2a1d', '#f3ead2'), transparent: true }));
      face.position.set(0, 1.05, 0.16);
      g.add(face);
      sw.face = face;
      const ic = spriteOf(glyphTexture(sw.icon || '🔢', '#ffffff', 'rgba(40,30,20,0.6)'), 0.8);
      ic.position.y = 2.2;
      g.add(ic);
    }
    if (sw.ry) g.rotation.y = sw.ry;
  }

  dispose() {
    this.world.root.remove(this.group);
    this.world.colliders.length = this.colStart;
    this.spec.dispose?.(this);
  }

  // ---------------------------------------------------------------- stanje
  reset() {
    this.day = today();
    this.st = { g: {}, sw: {}, seq: {}, ch: false, x: {} };
    const init = this.spec.initSwitches ? this.spec.initSwitches((k) => this.rand(k), this) : {};
    for (const sw of Object.values(this.switches)) this.st.sw[sw.id] = init[sw.id] ?? sw.start ?? 0;
    for (const q of Object.values(this.seqs)) {
      this.st.seq[q.id] = 0;
      q.order = q.orderFn ? q.orderFn((k) => this.rand(k)) : q.items.map((_, i) => i);
      q.onItem = -1;
    }
    for (const c of Object.values(this.crates)) {
      c.axis = c.home.axis;
      setBox(c.col, c.home.x, c.home.z);
      c.target = null;
      c.g.position.set(c.home.x, c.y, c.home.z);
    }
    for (const gt of Object.values(this.gates)) {
      gt.latched = false;
      gt.condT = 0;
      gt.open = 0;
    }
    this.chestOpenAnim = 0;
    this.runRewarded = false;
    this.zajednoN = 1;
    this.runSawOthers = false;
    this.runT = 0; // trajanje ovog prolaza, za rekord
    this.revealUntil = 0;
    this.revealCount = 0;
    this.lastZone = null;
    this.spec.onReset?.(this);
  }

  inRegion() {
    return this.game.region === this.id;
  }

  onEnter() {
    this.reset();
    if (this.spec.flags?.enter) this.game.setFlag?.(this.spec.flags.enter);
    this.spec.onEnter?.(this);
    // ponovni prolaz: pas se utrkuje sa svojim najboljim vremenom
    const best = this.rekordZaObaranje();
    if (best) this.game.ui.toast({ icon: '⏱️', title: `Tvoj rekord: ${mmss(best)}`, text: `Stigni do škrinje brže i dobivaš ${Math.round((REKORD_BONUS - 1) * 100)} % više. Zagonetke su danas malo drukčije.`, ms: 7000, kind: 'quest' });
  }

  /** Najbolje vrijeme koje danas vrijedi oboriti (sam pas, škrinja je još puna), inače null. */
  rekordZaObaranje() {
    const rec = this.game.progress.tamnice?.[this.id];
    return rec?.best && rec.lastDay !== today() && !this.runSawOthers && !this.othersInside() ? rec.best : null;
  }

  onLeave() {
    if (!this.othersInside()) this.reset();
  }

  othersInside() {
    for (const r of this.game.remotes.values()) if (r.region === this.id) return true;
    return false;
  }

  remotesInside() {
    const out = [];
    for (const r of this.game.remotes.values()) if (r.region === this.id) out.push(r.target || r.mesh.position);
    return out;
  }

  send(id, s) {
    try {
      this.game.net.send({ t: 'obj', region: this.id, id, s });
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
      if (s?.a === 'x' || s?.a === 'z') c.axis = s.a;
      if (live && this.inRegion()) c.target = { x, z };
      else {
        setBox(c.col, x, z);
        c.g.position.set(x, c.y, z);
        c.target = null;
      }
      return;
    }
    if (id.startsWith('t:')) {
      const sw = this.switches[id.slice(2)];
      if (!sw) return;
      const v = Math.max(0, Math.min(sw.states - 1, Math.round(Number(s?.v) || 0)));
      this.st.sw[sw.id] = v;
      this.spec.onSwitch?.(sw, this, false);
      return;
    }
    if (id.startsWith('g:')) {
      const gt = this.gates[id.slice(2)];
      if (gt && s?.o && !gt.latched) this.latchGate(gt, false);
      return;
    }
    if (id.startsWith('s:')) {
      const q = this.seqs[id.slice(2)];
      if (!q) return;
      const n = Math.max(0, Math.min(q.items.length, Math.round(Number(s?.n) || 0)));
      if (live && n === 0 && this.st.seq[q.id] > 0 && this.inRegion()) this.game.ui.toast({ icon: '💨', title: 'Redoslijed je pao', text: 'Netko je pogriješio. Kreni ispočetka.' });
      this.st.seq[q.id] = n;
      return;
    }
    if (id.startsWith('x:')) {
      this.st.x[id.slice(2)] = s?.v;
      return;
    }
    if (id === 'ch' && s?.o && live) this.drugiOtvorio(String(s.by || '').slice(0, 16));
  }

  // ---------------------------------------------------------------- upiti za uvjete vrata
  plate(id) {
    return !!this.plates[id]?.pressed;
  }
  sw(id) {
    return this.st.sw[id] ?? 0;
  }
  seqDone(id) {
    const q = this.seqs[id];
    return !!q && this.st.seq[id] >= q.items.length;
  }
  /** Ima li tamnica vrata s ovom zastavicom koja u ovom prolazu još nitko nije otvorio. */
  vrataZatvorena(flag) {
    return Object.values(this.gates).some((gt) => gt.flag === flag && gt.kind !== 'open' && !gt.latched); // 'open' je prolaz bez vrata
  }
  gateOpen(id) {
    return !!this.gates[id]?.latched;
  }
  setX(key, v, local = true) {
    this.st.x[key] = v;
    if (local) this.send(`x:${key}`, { v });
  }

  dogsOn(x, z, y, hw) {
    const g = this.game;
    const inSq = (px, pz) => Math.abs(px - x) < hw && Math.abs(pz - z) < hw;
    let n = 0;
    if (inSq(g.pos.x, g.pos.z) && Math.abs(g.pos.y - y) < 0.7) n++;
    for (const t of this.remotesInside()) if (inSq(t.x, t.z) && Math.abs((t.y ?? y) - y) < 0.8) n++;
    return n;
  }

  platePressed(p) {
    const hw = 0.95;
    if (this.dogsOn(p.x, p.z, p.y, hw)) return true;
    for (const c of Object.values(this.crates)) if (Math.abs(c.y - p.y) < 0.05 && Math.abs(c.col.cx - p.x) < hw && Math.abs(c.col.cz - p.z) < hw) return true;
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

  latchGate(gt, local) {
    gt.latched = true;
    if (local) this.send(`g:${gt.id}`, { o: 1 });
    if (gt.kind === 'none' && gt.flag) this.game.setFlag?.(gt.flag);
    if (this.inRegion()) {
      this.game.audio?.pickup?.();
      this.game.effects.burst(new THREE.Vector3(gt.x, 1.5, gt.z), gt.kind === 'water' ? 0x9fdcff : 0xffd27a, 22, 3);
      if (gt.toast) this.game.ui.toast(gt.toast);
    }
    this.spec.onGate?.(gt, this, local);
  }

  // ---------------------------------------------------------------- radnje (E)
  interactions() {
    const g = this.game;
    const E = this.spec.entrance;
    if (g.region === E.region) {
      const d = Math.hypot(E.x - g.pos.x, E.z - g.pos.z);
      if (d < (E.r || 3.6)) return { d: d - 0.5, prompt: E.prompt || `uđi: ${this.spec.name}`, run: () => this.enter() };
      return null;
    }
    if (!this.inRegion()) return null;
    const out = [];
    const near = (x, z, r) => {
      const d = Math.hypot(x - g.pos.x, z - g.pos.z);
      return d < r ? d : null;
    };
    const lvl = (x, z) => Math.abs(g.pos.y - this.world.groundHeight(x, z)) < 0.9;
    for (const r of this.spec.resets || []) {
      const d = near(r.x, r.z, 1.9);
      if (d != null) out.push({ d, prompt: 'kamen povratka · vrati sanduke u ovoj dvorani', run: () => this.resetCrates(r) });
    }
    for (const sw of Object.values(this.switches)) {
      if (sw.passive) continue;
      const d = near(sw.x, sw.z, sw.reach || (sw.kind === 'tile' ? 1.7 : 1.9));
      if (d != null && lvl(sw.x, sw.z)) out.push({ d, prompt: typeof sw.prompt === 'function' ? sw.prompt(this.sw(sw.id), this) : sw.prompt || 'okreni', run: () => this.pressSwitch(sw) });
    }
    for (const q of Object.values(this.seqs)) {
      if (q.by !== 'touch') continue;
      for (const it of q.items) {
        const d = near(it.x, it.z, 1.8);
        if (d != null) out.push({ d, prompt: `dotakni ${it.icon || ''} ${it.name || it.label}`, run: () => this.seqHit(q, it.i) });
      }
    }
    for (const r of this.readables) {
      const d = near(r.x, r.z, 2.1);
      if (d != null) out.push({ d, prompt: r.prompt || 'pročitaj natpis', run: () => this.read(r) });
    }
    const C = this.spec.chest;
    let d = near(C.x, C.z, 2.2);
    if (d != null && lvl(C.x, C.z)) out.push({ d, prompt: this.st.ch ? 'tvoja škrinja je otvorena' : `otvori škrinju · ${this.spec.chestName || 'blago'}`, run: () => this.openChest() });
    const X = this.spec.exit;
    d = near(X.x, X.z, 2.4);
    if (d != null) out.push({ d, prompt: X.prompt || 'izlaz · natrag gore', run: () => this.exit() });
    return out;
  }

  enter() {
    const g = this.game;
    const q = g.progress.quests[this.spec.quest];
    const brava = this.spec.locked?.(g);
    if (brava || (!q && !this.spec.open)) {
      g.ui.toast({ icon: this.spec.icon, title: `${this.spec.name}: zatvoreno`, text: brava || this.spec.lockedText });
      return;
    }
    // tamnice u Divljini su otvorene svima: ulazak sam pokrene njezin quest
    if (!q) g.startQuest(QUEST_BY_ID[this.spec.quest]);
    const sp = this.spec.spawn;
    g.travelTo(this.id, { x: sp.x, z: sp.z, ry: sp.ry, text: this.spec.enterText, icon: this.spec.icon });
  }

  exit() {
    const E = this.spec.entrance;
    const o = E.out || { x: E.x, z: E.z + 3, ry: 0 };
    this.game.travelTo(E.region, { x: o.x, z: o.z, ry: o.ry, text: this.spec.exitText, icon: this.spec.exitIcon || '🐾' });
  }

  resetCrates(stone) {
    for (const id of stone.crates) {
      const c = this.crates[id];
      if (!c) continue;
      c.axis = c.home.axis;
      setBox(c.col, c.home.x, c.home.z);
      c.g.position.set(c.home.x, c.y, c.home.z);
      c.target = null;
      this.send(`c:${id}`, { x: c.home.x, z: c.home.z, a: c.axis });
      this.game.effects.burst(new THREE.Vector3(c.home.x, c.y + 0.8, c.home.z), 0xbfe3ff, 14, 2);
    }
    for (const id of stone.switches || []) {
      const sw = this.switches[id];
      if (!sw) continue;
      this.st.sw[id] = sw.start ?? 0;
      this.send(`t:${id}`, { v: this.st.sw[id] });
      this.spec.onSwitch?.(sw, this, true);
    }
    this.game.audio?.ui?.();
    this.game.ui.toast({ icon: '↺', title: 'Sve je na početku', text: 'Kamen povratka vratio je stvari u ovoj dvorani na mjesto.' });
  }

  pressSwitch(sw) {
    const g = this.game;
    if (sw.lockedBy && this.gateOpen(sw.lockedBy)) {
      g.ui.toast({ icon: '✔', title: 'Već je riješeno', text: sw.doneText || 'Ovaj mehanizam je obavio svoje. Idemo dalje!' });
      return;
    }
    if (sw.requires && !sw.requires(this)) {
      if (sw.requiresText) g.ui.toast(sw.requiresText);
      return;
    }
    const ids = [sw.id, ...(sw.links || [])];
    for (const id of ids) {
      const s = this.switches[id];
      if (!s) continue;
      this.st.sw[id] = (this.sw(id) + 1) % s.states;
      this.send(`t:${id}`, { v: this.st.sw[id] });
      this.spec.onSwitch?.(s, this, true);
    }
    g.audio?.ui?.();
    g.effects.burst(new THREE.Vector3(sw.x, 1.4, sw.z), 0xbfe3ff, 8, 1.6);
  }

  seqHit(q, i) {
    const g = this.game;
    const n = this.st.seq[q.id];
    if (n >= q.items.length) return;
    if (q.requires && !q.requires(this)) {
      if (q.requiresText) this.hint(`req:${q.id}`, q.requiresText, 5);
      return;
    }
    const it = q.items[i];
    if (q.order[n] === i) {
      this.st.seq[q.id] = n + 1;
      this.send(`s:${q.id}`, { n: n + 1 });
      g.audio?.tone?.(520 + n * 90, 0.12, 'triangle', 0.1);
      g.effects.burst(new THREE.Vector3(it.x, 1.4, it.z), 0x7fe0ff, 16, 2.5);
      if (n + 1 >= q.items.length) g.ui.toast(q.doneToast || { icon: '✨', title: 'Točno!', text: 'Redoslijed je pravi.' });
      else g.ui.toast({ icon: it.icon || '✔', title: `${n + 1}/${q.items.length} · točno!`, text: q.nextText || 'Koje je sljedeće?' });
    } else {
      this.st.seq[q.id] = 0;
      this.send(`s:${q.id}`, { n: 0 });
      g.audio?.ui?.();
      g.ui.toast({ icon: '💨', title: 'Krivi redoslijed', text: n ? `Sve se ugasilo. Kreni ispočetka. ${q.wrongText || ''}` : q.wrongText || 'Ovo nije prvo. Njuškaj (F) ili pročitaj natpis.' });
    }
  }

  read(r) {
    const lines = typeof r.lines === 'function' ? r.lines(this) : r.lines;
    this.game.ui.openDialogue({ npc: { name: r.title || 'Natpis', emoji: r.icon || '📜', role: this.spec.name }, questTag: r.tag ? r.tag(this) : 'NATPIS', lines });
  }

  onSniff() {
    if (!this.inRegion()) return;
    const g = this.game;
    // redoslijedi u blizini: njuh pokaže brojeve (jak njuh sve, slabiji samo sljedeći)
    for (const q of Object.values(this.seqs)) {
      if (this.seqDone(q.id)) continue;
      const near = q.items.some((it) => Math.hypot(it.x - g.pos.x, it.z - g.pos.z) < 16);
      if (!near) continue;
      const need = q.njuh ?? this.rules.seqNjuh;
      const nj = this.attr('njuh');
      this.revealSeq = q.id;
      this.revealCount = nj >= need ? q.items.length : this.st.seq[q.id] + 1;
      this.revealUntil = g.time + 9;
      g.ui.toast(nj >= need
        ? { icon: '👃', title: '{Nanjušio|Nanjušila} si cijeli redoslijed!', text: 'Brojevi iznad pokazuju kojim redom.' }
        : { icon: '👃', title: '{Nanjušio|Nanjušila} si sljedeći korak', text: `Za cijeli redoslijed treba Njuh ${need} (tvoj: ${nj}). Pomoći će i natpis.` });
      return;
    }
    this.spec.onSniff?.(this);
  }

  onBark() {
    if (!this.inRegion()) return;
    const g = this.game;
    for (const q of Object.values(this.seqs)) {
      if (q.by !== 'bark' || this.seqDone(q.id)) continue;
      for (const it of q.items) if (Math.hypot(it.x - g.pos.x, it.z - g.pos.z) < (q.r || 3.4)) return this.seqHit(q, it.i);
    }
    this.spec.onBark?.(this);
  }

  // ---------------------------------------------------------------- škrinja i nagrade
  // Svaki pas ima svoju škrinju: kad je jedan otvori, ostalima ostaje zatvorena i puna.
  openChest() {
    const g = this.game;
    if (this.st.ch) {
      g.ui.toast({ icon: '🗝️', title: 'Svoju škrinju već imaš otvorenu', text: 'Prijatelji otvaraju svaki svoju. Sutra je opet puna!' });
      return;
    }
    if (this.spec.chestRequires && !this.spec.chestRequires(this)) {
      g.ui.toast(this.spec.chestLocked || { icon: '🔒', title: 'Zaključano', text: 'Prvo riješi zagonetke.' });
      return;
    }
    this.st.ch = true;
    this.chestOpenAnim = 0.001;
    this.send('ch', { o: 1, by: g.playerName });
    if (!this.runRewarded) this.reward();
  }

  // prijatelj je otvorio svoju škrinju: ako smo je dočekali zajedno, bonus ostaje i kad on ode
  drugiOtvorio(by) {
    const g = this.game;
    const C = this.spec.chest;
    if (this.st.ch || !this.inRegion()) return;
    if (Math.hypot(g.pos.x - C.x, g.pos.z - C.z) < 14) this.zajednoN = Math.max(this.zajednoN, this.dogsNearChest());
    g.ui.toast({ icon: '🗝️', title: `${by || 'Prijatelj'} ima svoje blago`, text: 'Tvoja škrinja je i dalje puna i čeka te. Otvori je kad stigneš!' });
  }

  dogsNearChest() {
    const g = this.game;
    const C = this.spec.chest;
    let n = this.inRegion() && Math.hypot(g.pos.x - C.x, g.pos.z - C.z) < 14 ? 1 : 0;
    for (const t of this.remotesInside()) if (Math.hypot(t.x - C.x, t.z - C.z) < 14) n++;
    return Math.max(1, n);
  }

  reward() {
    const g = this.game;
    const S = this.spec;
    this.runRewarded = true;
    const p = g.progress;
    p.tamnice = p.tamnice || {};
    const rec = (p.tamnice[this.id] = p.tamnice[this.id] || { firstDone: false, lastDay: null, clears: 0 });
    const day = today();
    const n = Math.max(this.dogsNearChest(), this.zajednoN);
    // rekord vrijedi samo kad je pas sve prošao sam: s ekipom su dio zagonetki riješili drugi
    const vrijeme = !this.runSawOthers && this.runT > 5 ? Math.round(this.runT * 10) / 10 : null;
    const oboren = vrijeme != null && rec.best && vrijeme < rec.best && rec.lastDay !== day;
    const mult = (1 + Math.min(3, n - 1) * this.rules.coopBonus) * (oboren ? REKORD_BONUS : 1);
    if (vrijeme != null && (!rec.best || vrijeme < rec.best)) rec.best = vrijeme;
    const C = S.chest;
    g.effects.confetti(new THREE.Vector3(C.x, this.world.groundHeight(C.x, C.z) + 1.6, C.z));
    if (S.flags?.chest) g.setFlag(S.flags.chest);
    if (!rec.firstDone || rec.lastDay !== day) {
      const first = !rec.firstDone;
      const r = first ? S.rewards.first : S.rewards.daily;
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
      rec.firstDone = true;
      rec.lastDay = day;
      rec.clears = (rec.clears || 0) + 1;
      if (S.ach?.done) g.unlock(S.ach.done);
      if (n >= 2 && S.ach?.coop) g.unlock(S.ach.coop);
      if (S.ach?.all && S.ach.all.every((id) => p.tamnice[id]?.firstDone)) g.unlock(S.ach.allId);
      S.onReward?.(this, first);
      g.audio?.success?.();
      g.ui.toast({
        icon: '🗝️',
        title: first ? `${S.chestName || 'Blago'} je tvoje!` : `Dnevno blago: ${S.name}`,
        text: `+${bones} 🦴 · +${xp} XP${itemText}${n >= 2 ? ` · bonus za ${n} psa: +${Math.round((mult - 1) * 100)} %` : ''}${oboren ? ` · ⏱️ novi rekord ${mmss(vrijeme)}!` : ''}`,
        kind: 'quest',
      });
      g.ui.addChat({ sys: true, text: `🗝️ ${S.name}: škrinja je otvorena!${n >= 2 ? ` Bonus za zajednički rad: +${Math.round((mult - 1) * 100)} %. Svaki pas otvara svoju škrinju.` : ''}` });
    } else {
      g.ui.toast({ icon: '🗝️', title: 'Škrinja je otvorena', text: `Danas si već {dobio|dobila} ovo blago. Sutra je opet puna, a zagonetke će biti malo drukčije.` });
    }
    g.updateHud(true);
    g.checkAchievements?.();
    g.saveSoon();
  }

  // ---------------------------------------------------------------- guranje sanduka i vagoneta
  pushCrates(dt) {
    const g = this.game;
    if (!g.grounded || g.swimming || g.mounted) return;
    const dir = g.moveDir;
    if (!dir) return;
    for (const c of Object.values(this.crates)) {
      if (Math.abs(g.pos.y - c.y) > 0.3) continue;
      const hs = c.size / 2;
      const rx = g.pos.x - c.col.cx;
      const rz = g.pos.z - c.col.cz;
      const reach = hs + 0.42 + 0.14;
      if (Math.abs(rx) > reach || Math.abs(rz) > reach) continue;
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
      if (c.rail && c.axis !== ax) {
        this.hint(`rail:${c.id}`, { icon: '🛤️', title: 'Vagonet ide samo po tračnicama', text: c.railHint || 'Guraj ga uzduž tračnica, s kraja vagoneta.' }, 9);
        continue;
      }
      const into = ax === 'x' ? dir.x * sgn : dir.z * sgn;
      if (into < 0.55) continue;
      let speed = c.heavy ? 1.7 : 2.6;
      if (c.heavy) {
        const strong = this.attr('snaga') >= this.rules.heavySnaga;
        let helper = false;
        for (const t of this.remotesInside()) {
          const orx = t.x - c.col.cx;
          const orz = t.z - c.col.cz;
          const side = ax === 'x' ? -Math.sign(orx) === sgn && Math.abs(orx) < reach + 0.4 && Math.abs(orz) < hs + 0.6 : -Math.sign(orz) === sgn && Math.abs(orz) < reach + 0.4 && Math.abs(orx) < hs + 0.6;
          if (side) helper = true;
        }
        if (!strong && !helper) {
          // nikad ne zapne: slabiji pas gura sporije
          speed = 0.75;
          this.hint('heavy', { icon: '💪', title: 'Težak teret', text: `Ide polako. Snaga ${this.rules.heavySnaga} (tvoja: ${this.attr('snaga')}) ili još jedan pas s iste strane guraju brže.` }, 40);
        }
      }
      const step = speed * dt * sgn;
      let nx = c.col.cx + (ax === 'x' ? step : 0);
      let nz = c.col.cz + (ax === 'z' ? step : 0);
      // vagonet stane točno na kraju tračnica (ne malo prije)
      if (c.rail) [nx, nz] = this.clampRail(c, nx, nz);
      if (Math.abs(nx - c.col.cx) + Math.abs(nz - c.col.cz) < 1e-4) continue;
      if (!this.crateFree(c, nx, nz)) continue;
      setBox(c.col, nx, nz);
      c.g.position.set(nx, c.y, nz);
      c.target = null;
      c.moved = true;
      if ((this.lastSend[c.id] || 0) + 0.1 < g.time) {
        this.lastSend[c.id] = g.time;
        this.send(`c:${c.id}`, { x: Math.round(nx * 100) / 100, z: Math.round(nz * 100) / 100, a: c.axis });
      }
      if (Math.random() < dt * 6) g.effects.dust?.(new THREE.Vector3(nx - sgn * (ax === 'x' ? hs : 0), c.y + 0.05, nz - sgn * (ax === 'z' ? hs : 0)));
    }
  }

  clampRail(c, x, z) {
    for (const r of this.rails) {
      if (r.axis !== c.axis) continue;
      if (r.axis === 'z' && Math.abs(c.col.cx - r.x) < 0.06 && c.col.cz >= Math.min(r.z1, r.z2) - 0.01 && c.col.cz <= Math.max(r.z1, r.z2) + 0.01) return [r.x, Math.min(Math.max(z, Math.min(r.z1, r.z2)), Math.max(r.z1, r.z2))];
      if (r.axis === 'x' && Math.abs(c.col.cz - r.z) < 0.06 && c.col.cx >= Math.min(r.x1, r.x2) - 0.01 && c.col.cx <= Math.max(r.x1, r.x2) + 0.01) return [Math.min(Math.max(x, Math.min(r.x1, r.x2)), Math.max(r.x1, r.x2)), r.z];
    }
    return [x, z];
  }

  onRail(c, x, z) {
    for (const r of this.rails) {
      if (r.axis !== c.axis) continue;
      if (r.axis === 'z' && Math.abs(x - r.x) < 0.06 && z >= Math.min(r.z1, r.z2) - 0.01 && z <= Math.max(r.z1, r.z2) + 0.01) return true;
      if (r.axis === 'x' && Math.abs(z - r.z) < 0.06 && x >= Math.min(r.x1, r.x2) - 0.01 && x <= Math.max(r.x1, r.x2) + 0.01) return true;
    }
    return false;
  }

  crateFree(c, x, z) {
    const W = this.world;
    const hs = c.size / 2;
    if (c.rail && !this.onRail(c, x, z)) return false;
    for (const [px, pz] of [[x - hs, z - hs], [x + hs, z - hs], [x - hs, z + hs], [x + hs, z + hs], [x, z]]) {
      if (Math.abs(W.groundHeight(px, pz) - c.y) > 0.05) return false;
    }
    const probe = boxCollider(x, z, c.size - 0.02, c.size - 0.02, 0, 1);
    for (const o of W.colliders) {
      if (o === c.col) continue;
      if ((o.h ?? 6) <= c.y + 0.05) continue;
      if (o.type === 'circle') {
        const dx = Math.max(probe.minX - o.cx, 0, o.cx - probe.maxX);
        const dz = Math.max(probe.minZ - o.cz, 0, o.cz - probe.maxZ);
        if (Math.hypot(dx, dz) < o.r) return false;
        continue;
      }
      if (probe.maxX <= o.minX || probe.minX >= o.maxX || probe.maxZ <= o.minZ || probe.minZ >= o.maxZ) continue;
      return false;
    }
    // ne gurni teret na drugog psa
    for (const t of this.remotesInside()) if (Math.abs(t.x - x) < hs + 0.35 && Math.abs(t.z - z) < hs + 0.35) return false;
    return true;
  }

  // ---------------------------------------------------------------- petlja
  update(dt) {
    const g = this.game;
    if (!this.inRegion()) return;
    if (!this.runSawOthers && this.othersInside()) this.runSawOthers = true;
    if (!this.st.ch) this.runT += dt;
    if (this.lamp) this.lamp.position.set(g.pos.x, g.pos.y + 2.4, g.pos.z);
    const ease = (k) => 1 - Math.exp(-dt * k);

    // sanduci koje guraju drugi psi
    for (const c of Object.values(this.crates)) {
      if (!c.target) continue;
      const k = ease(12);
      const nx = c.col.cx + (c.target.x - c.col.cx) * k;
      const nz = c.col.cz + (c.target.z - c.col.cz) * k;
      setBox(c.col, nx, nz);
      c.g.position.set(nx, c.y, nz);
      if (Math.hypot(c.target.x - nx, c.target.z - nz) < 0.01) c.target = null;
    }
    this.pushCrates(dt);
    for (const c of Object.values(this.crates)) {
      if (c.moved && (this.lastSend[c.id] || 0) + 0.25 < g.time) {
        c.moved = false;
        this.lastSend[c.id] = g.time;
        this.send(`c:${c.id}`, { x: Math.round(c.col.cx * 100) / 100, z: Math.round(c.col.cz * 100) / 100, a: c.axis });
      }
    }
    // ploče
    for (const p of Object.values(this.plates)) {
      const was = p.pressed;
      p.pressed = this.platePressed(p);
      p.top.position.y = THREE.MathUtils.lerp(p.top.position.y, p.pressed ? 0.06 : 0.12, ease(10));
      p.top.material.emissive.setHex(p.pressed ? 0x6a4a10 : 0x000000);
      p.paw.visible = !p.pressed;
      if (p.pressed && !was) g.audio?.ui?.();
    }
    // sklopke (prikaz)
    for (const sw of Object.values(this.switches)) {
      const v = this.sw(sw.id);
      if (sw.arm) sw.arm.rotation.x = THREE.MathUtils.lerp(sw.arm.rotation.x, v ? 0.7 : -0.7, ease(6));
      if (sw.wheel) sw.wheel.rotation.z = THREE.MathUtils.lerp(sw.wheel.rotation.z, v * Math.PI, ease(5));
      if (sw.light) sw.light.material.color.setHex(v ? 0x3fd06a : 0xd03a2a);
      if (sw.puff) {
        sw.puff.visible = !!v;
        if (v) {
          const t = (g.time * 0.8 + sw.x * 0.1) % 1;
          sw.puff.position.y = 2 + t * 1.2;
          sw.puff.material.opacity = 0.8 * (1 - t);
        }
      }
      if (sw.pivot && sw.kind !== 'turntable') {
        // uvijek se okreće u istom smjeru (s 270° na 0° ide naprijed, ne unatrag)
        const TAU = Math.PI * 2;
        const want = -(v * Math.PI) / 2;
        const cur = sw.pivot.rotation.y;
        let diff = (((want - cur) % TAU) + TAU) % TAU; // 0..2π
        if (diff > 0.001) diff -= TAU; // negativan smjer
        if (Math.abs(diff) < 0.003) sw.pivot.rotation.y = want;
        else sw.pivot.rotation.y = cur + diff * ease(8);
      } else if (sw.pivot) {
        sw.pivot.rotation.y = THREE.MathUtils.lerp(sw.pivot.rotation.y, (v * Math.PI) / 2, ease(4));
      }
      if (sw.face && sw.faceV !== v) {
        sw.faceV = v;
        sw.face.material.map = glyphTexture(String(sw.values ? sw.values[v] : v), '#1d2a1d', '#f3ead2');
        sw.face.material.needsUpdate = true;
      }
      if (sw.tileMat) sw.tileMat.emissive?.setHex(sw.correct?.(v, this) ? 0x1a2a10 : 0x000000);
    }
    // redoslijedi: stani na ploču
    for (const q of Object.values(this.seqs)) {
      const n = this.st.seq[q.id];
      if (q.by === 'step' && n < q.items.length) {
        let on = -1;
        for (const it of q.items) if (Math.abs(g.pos.x - it.x) < 0.9 && Math.abs(g.pos.z - it.z) < 0.9 && g.pos.y < 0.6) on = it.i;
        if (on !== q.onItem) {
          q.onItem = on;
          if (on >= 0) this.seqHit(q, on);
        }
      }
      const revealing = this.revealSeq === q.id && this.revealUntil > g.time && n < q.items.length;
      for (const it of q.items) {
        const rank = q.order.indexOf(it.i);
        const lit = rank < this.st.seq[q.id];
        it.mat.emissive?.setHex(lit ? 0x2a7f99 : 0x000000);
        it.num.visible = revealing && rank < this.revealCount;
        if (it.num.visible && it.num.userData.rank !== rank) {
          it.num.material.map = glyphTexture(String(rank + 1), '#7fe0ff');
          it.num.material.needsUpdate = true;
          it.num.userData.rank = rank;
        }
      }
    }
    // vrata: uvjet → otvori (i zaključaj otvorena za sve)
    for (const gt of Object.values(this.gates)) {
      if (!gt.latched && gt.cond) {
        const ok = !!gt.cond(this);
        gt.condT = ok ? gt.condT + dt : 0;
        if (gt.condT > (gt.hold ?? 0.6)) this.latchGate(gt, true);
      }
      if (gt.g || gt.slab) {
        const want = gt.latched || (gt.live && gt.condT > 0) ? 1 : 0;
        gt.open = THREE.MathUtils.lerp(gt.open, want, ease(want ? 2.5 : 5));
        if (gt.kind === 'water') {
          gt.slab.position.y = 0.6 - gt.open * 1.35;
          gt.g.children.forEach((ch, i) => { if (i > 0) ch.visible = gt.open < 0.5; });
        } else if (gt.kind === 'stone' || gt.kind === 'ice') gt.g.position.y = -gt.open * 4.5;
        else gt.g.position.y = gt.open * 4.3;
        if (gt.col) gt.col.h = gt.open > 0.6 ? OFF : 30;
      }
      // napredak u questu po tome gdje je pas (radi i za one koji stignu kasnije)
      if (gt.flag && gt.kind !== 'none' && g.pos.z < gt.z - 0.8) g.setFlag(gt.flag);
    }
    // škrinja
    if (this.chestOpenAnim > 0 && this.chestOpenAnim < 1) this.chestOpenAnim = Math.min(1, this.chestOpenAnim + dt * 1.5);
    this.chestLid.rotation.x = -(this.st.ch ? Math.min(1, this.chestOpenAnim || 1) : 0) * 1.9;
    this.chestGlow.visible = this.st.ch;

    this.spec.update?.(dt, this);

    // savjet pri ulasku u dvoranu (jednom po ulasku)
    const zone = this.world.zoneAt(g.pos.x, g.pos.z);
    if (zone.id !== this.lastZone) {
      this.lastZone = zone.id;
      const room = (this.spec.rooms || []).find((r) => r.zone === zone.id);
      if (room?.hint) this.hint(`z:${zone.id}`, typeof room.hint === 'function' ? room.hint(this) : room.hint, 30);
    }
  }

  trackerItem() {
    if (!this.inRegion()) return null;
    const steps = this.spec.tracker || [];
    const parts = steps.map((s) => `${s.done(this) ? '✔' : '○'} ${typeof s.label === 'function' ? s.label(this) : s.label}`);
    const done = steps.filter((s) => s.done(this)).length;
    return { title: `${this.spec.icon} ${this.spec.name}${!this.st.ch && this.rekordZaObaranje() ? ` · ${mmss(this.runT)} / ${mmss(this.rekordZaObaranje())}` : ''}`, step: parts.join(' · '), progress: steps.length ? done / steps.length : 0 };
  }

  travelDialogue(npc) {
    const g = this.game;
    const into = npc.region !== this.id;
    g.ui.openDialogue({
      npc,
      questTag: into ? this.spec.short.toUpperCase() : 'IZLAZ',
      lines: into ? this.spec.travelLines : [npc.idle[Math.floor(Math.random() * npc.idle.length)], this.spec.exitQuestion || 'Želiš li natrag?'],
      options: [
        { label: into ? `Uđi ${this.spec.icon}` : `Natrag ${this.spec.exitIcon || '🐾'}`, primary: true, action: () => { g.ui.closeDialogue(); into ? this.enter() : this.exit(); } },
        { label: into ? 'Kasnije' : 'Ostajem ovdje', action: () => g.ui.closeDialogue() },
      ],
    });
  }
}

// ------------------------------------------------------------------ sve tamnice zajedno
export class Tamnice {
  constructor(game, specs) {
    this.list = specs.filter((s) => game.worlds[s.id]).map((s) => new Tamnica(game, s));
    this.byId = Object.fromEntries(this.list.map((t) => [t.id, t]));
    this.game = game;
  }
  interactions() {
    const out = [];
    for (const t of this.list) {
      const r = t.interactions();
      if (Array.isArray(r)) out.push(...r);
      else if (r) out.push(r);
    }
    return out;
  }
  trackerItem() {
    return this.byId[this.game.region]?.trackerItem() || null;
  }
  onRegion(from, to) {
    if (from !== to) this.byId[from]?.onLeave();
    this.byId[to]?.onEnter();
  }
  update(dt) {
    this.byId[this.game.region]?.update(dt);
  }
  // vjetar i slično: dodatni guraj psa (zove ga game.js nakon brzine)
  guraj(vel, dt) {
    this.byId[this.game.region]?.spec.guraj?.(vel, dt, this.byId[this.game.region]);
  }
  onSniff() {
    this.byId[this.game.region]?.onSniff();
  }
  onBark() {
    this.byId[this.game.region]?.onBark();
  }
  travelDialogue(npc) {
    const t = this.byId[npc.tamnica];
    if (!t) return false;
    t.travelDialogue(npc);
    return true;
  }
  spawnFor(region) {
    return this.byId[region]?.spec.spawn || null;
  }
  dispose() {
    for (const t of this.list) t.dispose();
  }
}
