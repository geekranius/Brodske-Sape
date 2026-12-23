// Kukuruzni labirint (Ramarin): co-op tamnica BEZ borbe, pod vedrim nebom.
//  • createLabirintWorld(scene) — svijet: ulazno dvorište s vidikovcem, labirint od kukuruza,
//    Gumno (dvije ploče i bala sijena), Pjevajuća strašila i Zlatni klip
//  • addMazeEntrance(world)     — kukuruzište i vrata labirinta na zapadu Ramarina
//  • Maze(game)                 — mehanizmi, sinkronizacija s drugim psima, nagrade
// Labirint se mijenja svaki dan (isti za sve igrače). Svaka prepreka ima rješenje za jednog
// psa (njuh, bala, pamćenje) i lakše, zabavnije rješenje u paru (vidikovac, dvije ploče).
import * as THREE from 'three';
import { boxCollider, circleCollider, attachPhysics } from './physics.js';
import { LABIRINT_ZONES, LABIRINT_SPAWN, LABIRINT_RULES, ITEMS } from './content.js';
import { rastSRazinom } from './nagrade.js';

// ------------------------------------------------------------------ raspored
export const MAZE = { cols: 8, rows: 7, cell: 4.5, x0: -18, z0: 28 };
const ENTRY_C = 3; // otvor na sjevernom rubu (prema dvorištu)
const EXIT_C = 4; // otvor na južnom rubu (prema Gumnu)
const WALL_H = 2.9; // previsoko za skok (pas preskoči do ~1,8 m)
const WALL_T = 0.9;
const X_HALF = 18;
const MAZE_ZB = MAZE.z0 - MAZE.rows * MAZE.cell; // -3.5
const ROOMS = {
  dvoriste: { z1: 54, z2: MAZE.z0 },
  gumno: { z1: MAZE_ZB, z2: -18 },
  strasila: { z1: -18, z2: -34 },
  klip: { z1: -34, z2: -55 },
};
const GATE_HW = 2.5;
const GATES = { g1: { z: -18 }, g2: { z: -34 } };
const PLATES = { a: { x: -9, z: -10 }, b: { x: 9, z: -10 } };
const PLATE_HW = 0.95;
const BALE = { x: -3.5, z: -7, size: 1.4, h: 1.05 };
const BALE_RESET = { x: -16.2, z: -5.6 };
const BELL = { x: 0, z: -20.8 };
const SCARECROWS = [
  { x: -9, z: -23.5, color: 0xd94f3d, name: 'crveno', f: 392 },
  { x: 9, z: -23.5, color: 0xf2c14e, name: 'žuto', f: 494 },
  { x: -9, z: -30, color: 0x3f7fd0, name: 'plavo', f: 587 },
  { x: 9, z: -30, color: 0x5fb35a, name: 'zeleno', f: 659 },
];
const CHEST = { x: 0, z: -46 };
const SHORTCUT = { x: 11, z: -51 };
const TOWER = { x: 11, z: 35.6, hw: 2.2, hd: 2.2, h: 4.4 };
const RAMP = { x: 11, hw: 1.1, z1: 37.8, z2: 47 }; // z1 = gore (uz toranj), z2 = dolje
const OFF = -50; // visina „isključenog” sudara (otvorena vrata)
export const LAB_ENTRANCE = { x: -79, z: -6 }; // vrata labirinta u svijetu Ramarina

// ------------------------------------------------------------------ pomoćno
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
function rnd(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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
const cellX = (c) => MAZE.x0 + (c + 0.5) * MAZE.cell;
const cellZ = (r) => MAZE.z0 - (r + 0.5) * MAZE.cell;

/**
 * Labirint za dan: zidovi (h[r][c] = zid iznad reda r, v[r][c] = zid lijevo od stupca c),
 * udaljenost svakog polja do izlaza i pravi put od ulaza do izlaza.
 */
export function mazeForDay(day = today()) {
  const { cols, rows } = MAZE;
  const r = rnd(hashStr(`labirint:${day}`));
  const h = Array.from({ length: rows + 1 }, () => Array(cols).fill(true));
  const v = Array.from({ length: rows }, () => Array(cols + 1).fill(true));
  const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
  const stack = [[0, ENTRY_C]];
  seen[0][ENTRY_C] = true;
  while (stack.length) {
    const [cr, cc] = stack[stack.length - 1];
    const opts = [];
    if (cr > 0 && !seen[cr - 1][cc]) opts.push([cr - 1, cc, 'n']);
    if (cr < rows - 1 && !seen[cr + 1][cc]) opts.push([cr + 1, cc, 's']);
    if (cc > 0 && !seen[cr][cc - 1]) opts.push([cr, cc - 1, 'w']);
    if (cc < cols - 1 && !seen[cr][cc + 1]) opts.push([cr, cc + 1, 'e']);
    if (!opts.length) {
      stack.pop();
      continue;
    }
    const [nr, nc, d] = opts[Math.floor(r() * opts.length)];
    if (d === 'n') h[cr][cc] = false;
    if (d === 's') h[cr + 1][cc] = false;
    if (d === 'w') v[cr][cc] = false;
    if (d === 'e') v[cr][cc + 1] = false;
    seen[nr][nc] = true;
    stack.push([nr, nc]);
  }
  // nekoliko dodatnih prolaza: više putova, manje slijepih ulica za najmlađe
  for (let k = 0; k < 6; k++) {
    if (r() < 0.5) {
      const rr = 1 + Math.floor(r() * (rows - 1));
      h[rr][Math.floor(r() * cols)] = false;
    } else {
      const cc = 1 + Math.floor(r() * (cols - 1));
      v[Math.floor(r() * rows)][cc] = false;
    }
  }
  h[0][ENTRY_C] = false;
  h[rows][EXIT_C] = false;
  // udaljenost do izlaza (BFS)
  const dist = Array.from({ length: rows }, () => Array(cols).fill(Infinity));
  const q = [[rows - 1, EXIT_C]];
  dist[rows - 1][EXIT_C] = 0;
  while (q.length) {
    const [cr, cc] = q.shift();
    const d = dist[cr][cc] + 1;
    const nb = [];
    if (cr > 0 && !h[cr][cc]) nb.push([cr - 1, cc]);
    if (cr < rows - 1 && !h[cr + 1][cc]) nb.push([cr + 1, cc]);
    if (cc > 0 && !v[cr][cc]) nb.push([cr, cc - 1]);
    if (cc < cols - 1 && !v[cr][cc + 1]) nb.push([cr, cc + 1]);
    for (const [nr, nc] of nb) {
      if (dist[nr][nc] <= d) continue;
      dist[nr][nc] = d;
      q.push([nr, nc]);
    }
  }
  const next = (cr, cc) => {
    let best = null;
    const d0 = dist[cr][cc];
    const tryN = (nr, nc, open) => {
      if (open && dist[nr][nc] < d0 && (!best || dist[nr][nc] < dist[best[0]][best[1]])) best = [nr, nc];
    };
    if (cr > 0) tryN(cr - 1, cc, !h[cr][cc]);
    if (cr < rows - 1) tryN(cr + 1, cc, !h[cr + 1][cc]);
    if (cc > 0) tryN(cr, cc - 1, !v[cr][cc]);
    if (cc < cols - 1) tryN(cr, cc + 1, !v[cr][cc + 1]);
    return best;
  };
  const path = [[0, ENTRY_C]];
  for (let guard = 0; guard < cols * rows; guard++) {
    const [cr, cc] = path[path.length - 1];
    if (cr === rows - 1 && cc === EXIT_C) break;
    const n = next(cr, cc);
    if (!n) break;
    path.push(n);
  }
  // melodija strašila za dan (sva četiri, svako jednom)
  const song = [0, 1, 2, 3];
  for (let i = song.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [song[i], song[j]] = [song[j], song[i]];
  }
  return { day, h, v, dist, path, next, song };
}

// ------------------------------------------------------------------ teksture
function canvasTex(w, hgt, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = hgt;
  draw(c.getContext('2d'), w, hgt);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function cornTexture() {
  return canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#9fb04a');
    g.addColorStop(0.55, '#6f8a35');
    g.addColorStop(1, '#4d6626');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const r = rnd(77);
    // stabljike
    for (let i = 0; i < 26; i++) {
      const x = r() * w;
      ctx.fillStyle = r() > 0.5 ? 'rgba(186,196,96,0.55)' : 'rgba(70,96,34,0.6)';
      ctx.fillRect(x, 0, 3 + r() * 3, h);
    }
    // listovi
    for (let i = 0; i < 90; i++) {
      const x = r() * w;
      const y = r() * h;
      const len = 18 + r() * 30;
      const dir = r() > 0.5 ? 1 : -1;
      ctx.strokeStyle = r() > 0.4 ? 'rgba(150,176,70,0.85)' : 'rgba(96,128,48,0.85)';
      ctx.lineWidth = 3 + r() * 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + dir * len * 0.6, y - len * 0.2, x + dir * len, y + len * 0.35);
      ctx.stroke();
    }
    // klipovi
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = 'rgba(240,206,96,0.9)';
      ctx.beginPath();
      ctx.ellipse(r() * w, 60 + r() * 120, 5, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
function strawTexture() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c9a75e';
    ctx.fillRect(0, 0, w, h);
    const r = rnd(5);
    for (let i = 0; i < 900; i++) {
      ctx.strokeStyle = r() > 0.5 ? 'rgba(236,206,128,0.7)' : 'rgba(150,118,60,0.55)';
      ctx.lineWidth = 1 + r() * 1.5;
      const x = r() * w;
      const y = r() * h;
      const a = r() * Math.PI;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14);
      ctx.stroke();
    }
  });
}
function dirtTexture() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9a7c55';
    ctx.fillRect(0, 0, w, h);
    const r = rnd(9);
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(122,96,62,0.5)' : 'rgba(186,160,118,0.4)';
      ctx.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 2);
    }
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = 'rgba(120,150,60,0.45)';
      ctx.fillRect(r() * w, r() * h, 2, 5);
    }
  });
}
function glyphTexture(text, color = '#ffffff', bg = null, size = 128) {
  return canvasTex(size, size, (ctx, w) => {
    if (bg) {
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(w / 2, w / 2, w / 2 - 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = color;
    ctx.font = `bold ${Math.round(w * 0.6)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, w / 2 + 4);
  });
}
function spriteOf(tex, scale) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.setScalar(scale);
  return s;
}
function signBoard(text, color = '#ffe08a') {
  const tex = canvasTex(512, 128, (c) => {
    c.fillStyle = '#3b2d1f';
    c.fillRect(0, 0, 512, 128);
    c.strokeStyle = '#6b5236';
    c.lineWidth = 8;
    c.strokeRect(4, 4, 504, 120);
    c.fillStyle = color;
    let fs = 58;
    c.font = `bold ${fs}px system-ui, sans-serif`;
    while (c.measureText(text).width > 470 && fs > 22) {
      fs -= 2;
      c.font = `bold ${fs}px system-ui, sans-serif`;
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 256, 68);
  });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.8, 0.12), [
    new THREE.MeshLambertMaterial({ color: 0x3b2d1f }),
    new THREE.MeshLambertMaterial({ color: 0x3b2d1f }),
    new THREE.MeshLambertMaterial({ color: 0x3b2d1f }),
    new THREE.MeshLambertMaterial({ color: 0x3b2d1f }),
    new THREE.MeshLambertMaterial({ map: tex }),
    new THREE.MeshLambertMaterial({ map: tex }),
  ]);
  board.position.y = 2.1;
  g.add(board);
  for (const sx of [-1.3, 1.3]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 0.14), new THREE.MeshLambertMaterial({ color: 0x5a4330 }));
    post.position.set(sx, 1.2, 0);
    g.add(post);
  }
  return g;
}

// zid od kukuruza duljine len (po osi x); UV prati duljinu da tekstura ne bude razvučena
let CORN_MAT = null;
function cornMaterial() {
  if (!CORN_MAT) CORN_MAT = new THREE.MeshLambertMaterial({ map: cornTexture() });
  return CORN_MAT;
}
function cornWall(len) {
  const geo = new THREE.BoxGeometry(len, WALL_H, WALL_T);
  const uv = geo.attributes.uv;
  const nrm = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(nrm.getX(i));
    const ny = Math.abs(nrm.getY(i));
    const sx = ny > 0.5 ? len / 3 : nx > 0.5 ? WALL_T / 3 : len / 3;
    const sy = ny > 0.5 ? WALL_T / 3 : 1;
    uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
  }
  const m = new THREE.Mesh(geo, cornMaterial());
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// ------------------------------------------------------------------ svijet labirinta
export function createLabirintWorld(scene) {
  const root = new THREE.Group();
  root.name = 'labirint';
  scene.add(root);
  const colliders = [];
  const updaters = [];
  const addCollider = (cx, cz, w, d, rotY = 0, h = 6, opts = {}) => colliders.push(boxCollider(cx, cz, w, d, rotY, h, opts));
  const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
  const r = rnd(4242);
  const tassels = [];

  // tlo: dvorište i sobe (slama/zemlja), polje kukuruza okolo
  const dirt = dirtTexture();
  dirt.repeat.set(14, 28);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(130, 170), new THREE.MeshLambertMaterial({ map: dirt }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);
  const straw = strawTexture();
  straw.repeat.set(6, 3);
  for (const room of [ROOMS.gumno, ROOMS.klip]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(X_HALF * 2, room.z1 - room.z2), new THREE.MeshLambertMaterial({ map: straw }));
    p.rotation.x = -Math.PI / 2;
    p.position.set(0, 0.02, (room.z1 + room.z2) / 2);
    p.receiveShadow = true;
    root.add(p);
  }

  // zid od kukuruza od (x1,z1) do (x2,z2), samo vodoravno ili okomito
  function wall(x1, z1, x2, z2, parent = root) {
    const len = Math.hypot(x2 - x1, z2 - z1) + WALL_T;
    const m = cornWall(len);
    const along = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
    m.position.set((x1 + x2) / 2, WALL_H / 2, (z1 + z2) / 2);
    if (!along) m.rotation.y = Math.PI / 2;
    parent.add(m);
    addCollider((x1 + x2) / 2, (z1 + z2) / 2, along ? len : WALL_T, along ? WALL_T : len, 0, WALL_H, { kind: 'corn' });
    const n = Math.floor(len / 0.55);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const jx = (r() - 0.5) * 0.5;
      tassels.push({ x: x1 + (x2 - x1) * t + (along ? 0 : jx), z: z1 + (z2 - z1) * t + (along ? jx : 0), s: 0.7 + r() * 0.6 });
    }
  }

  // ---- labirint (zidovi se pišu kad je dan poznat; vidi buildMaze)
  const mazeGroup = new THREE.Group();
  root.add(mazeGroup);
  let mazeCols = [];

  // ---- vanjski rub i zidovi soba (stalni)
  const Y1 = ROOMS.dvoriste.z1;
  // dvorište: kukuruz okolo, otvoren prema labirintu
  wall(-24, Y1, 24, Y1);
  wall(-24, Y1, -24, MAZE.z0);
  wall(24, Y1, 24, MAZE.z0);
  wall(-24, MAZE.z0, -X_HALF, MAZE.z0);
  wall(X_HALF, MAZE.z0, 24, MAZE.z0);
  // sobe ispod labirinta
  wall(-X_HALF, MAZE_ZB, -X_HALF, ROOMS.klip.z2);
  wall(X_HALF, MAZE_ZB, X_HALF, ROOMS.klip.z2);
  wall(-X_HALF, ROOMS.klip.z2, X_HALF, ROOMS.klip.z2);
  for (const g of Object.values(GATES)) {
    wall(-X_HALF, g.z, -GATE_HW, g.z);
    wall(GATE_HW, g.z, X_HALF, g.z);
  }

  // ---- „more” kukuruza iza zidova (samo izgled, bez sudara)
  const far = [];
  for (let i = 0; i < 900; i++) {
    const x = -62 + r() * 124;
    const z = -80 + r() * 160;
    const inside = Math.abs(x) < 24.6 && z < Y1 + 0.6 && z > ROOMS.klip.z2 - 0.6;
    if (inside) continue;
    far.push({ x, z, s: 0.9 + r() * 0.5 });
  }
  const dummy = new THREE.Object3D();
  const farMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, WALL_H + 0.4, 5), lam(0x6f8a35), far.length);
  far.forEach((p, i) => {
    dummy.position.set(p.x, (WALL_H + 0.4) / 2 * p.s, p.z);
    dummy.scale.set(p.s, p.s, p.s);
    dummy.rotation.set(0, p.x, 0);
    dummy.updateMatrix();
    farMesh.setMatrixAt(i, dummy.matrix);
  });
  root.add(farMesh);

  // ---- vidikovac s rampom
  const wood = lam(0x8a6440);
  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(TOWER.hw * 2, TOWER.h, TOWER.hd * 2), lam(0x7a5a3a));
  towerBase.position.set(TOWER.x, TOWER.h / 2, TOWER.z);
  towerBase.castShadow = true;
  root.add(towerBase);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(TOWER.hw * 2 + 0.3, 0.2, TOWER.hd * 2 + 0.3), wood);
  deck.position.set(TOWER.x, TOWER.h + 0.05, TOWER.z);
  deck.receiveShadow = true;
  root.add(deck);
  addCollider(TOWER.x, TOWER.z, TOWER.hw * 2, TOWER.hd * 2, 0, TOWER.h);
  const railMat = lam(0x6b5236);
  const railSegs = [
    [TOWER.x - TOWER.hw, TOWER.z - TOWER.hd, TOWER.x + TOWER.hw, TOWER.z - TOWER.hd],
    [TOWER.x - TOWER.hw, TOWER.z - TOWER.hd, TOWER.x - TOWER.hw, TOWER.z + TOWER.hd],
    [TOWER.x + TOWER.hw, TOWER.z - TOWER.hd, TOWER.x + TOWER.hw, TOWER.z + TOWER.hd],
    [TOWER.x - TOWER.hw, TOWER.z + TOWER.hd, RAMP.x - RAMP.hw - 0.1, TOWER.z + TOWER.hd],
    [RAMP.x + RAMP.hw + 0.1, TOWER.z + TOWER.hd, TOWER.x + TOWER.hw, TOWER.z + TOWER.hd],
  ];
  for (const [x1, z1, x2, z2] of railSegs) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 0.2) continue;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), railMat);
    rail.position.set((x1 + x2) / 2, TOWER.h + 1.0, (z1 + z2) / 2);
    rail.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    root.add(rail);
    const n = Math.max(1, Math.round(len / 1.4));
    for (let i = 0; i <= n; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), railMat);
      p.position.set(x1 + ((x2 - x1) * i) / n, TOWER.h + 0.5, z1 + ((z2 - z1) * i) / n);
      root.add(p);
    }
    colliders.push(boxCollider((x1 + x2) / 2, (z1 + z2) / 2, Math.abs(x2 - x1) + 0.2, Math.abs(z2 - z1) + 0.2, 0, TOWER.h + 1.1));
  }
  const rampLen = RAMP.z2 - RAMP.z1;
  const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(RAMP.hw * 2, 0.2, Math.hypot(rampLen, TOWER.h)), wood);
  rampMesh.position.set(RAMP.x, TOWER.h / 2 - 0.05, (RAMP.z1 + RAMP.z2) / 2);
  rampMesh.rotation.x = Math.atan2(TOWER.h, rampLen);
  rampMesh.receiveShadow = true;
  rampMesh.castShadow = true;
  root.add(rampMesh);
  for (const sx of [-1, 1]) {
    const x = RAMP.x + sx * (RAMP.hw + 0.05);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, Math.hypot(rampLen, TOWER.h)), railMat);
    rail.position.set(x, TOWER.h / 2 + 0.95, (RAMP.z1 + RAMP.z2) / 2);
    rail.rotation.x = Math.atan2(TOWER.h, rampLen);
    root.add(rail);
    // ograda rampe je zid: na rampu se ulazi odozdo; pri dnu (niže od ~0,9 m) se može sići i sa strane
    const segs = 4;
    const zLow = RAMP.z2 - (0.9 / TOWER.h) * rampLen;
    for (let i = 0; i < segs; i++) {
      const za = RAMP.z1 + ((zLow - RAMP.z1) * i) / segs;
      const zb = RAMP.z1 + ((zLow - RAMP.z1) * (i + 1)) / segs;
      const hTop = (TOWER.h * (RAMP.z2 - za)) / rampLen;
      colliders.push(boxCollider(x, (za + zb) / 2, 0.2, zb - za, 0, hTop + 1.2));
    }
  }
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 8), lam(0xf2efe8));
  flagPole.position.set(TOWER.x + TOWER.hw - 0.2, TOWER.h + 1.7, TOWER.z - TOWER.hd + 0.2);
  root.add(flagPole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), new THREE.MeshLambertMaterial({ color: 0xf2c14e, side: THREE.DoubleSide }));
  flag.position.set(TOWER.x + TOWER.hw + 0.4, TOWER.h + 3.0, TOWER.z - TOWER.hd + 0.2);
  root.add(flag);
  updaters.push((dt, t) => { flag.rotation.y = Math.sin(t * 2.4) * 0.3; });
  const towerSign = signBoard('VIDIKOVAC', '#ffce7a');
  towerSign.position.set(RAMP.x - 2.4, 0, RAMP.z2 + 0.6);
  root.add(towerSign);

  // ---- ulazni znak i ukrasi u dvorištu
  const s1 = signBoard('KUKURUZNI LABIRINT');
  s1.position.set(-6, 0, MAZE.z0 + 2.4);
  root.add(s1);
  addCollider(-6, MAZE.z0 + 2.4, 2.9, 0.3, 0, 1.2);
  const baleMat = new THREE.MeshLambertMaterial({ map: straw });
  for (const [bx, bz, ry] of [[-14, 48, 0.2], [-16, 46.5, -0.1], [16.5, 50, 0.4], [-19.5, 34, 0], [19.5, 31.6, 0.3]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.3, 14), baleMat);
    b.rotation.set(Math.PI / 2, 0, ry);
    b.position.set(bx, 0.75, bz);
    b.castShadow = true;
    root.add(b);
    colliders.push(circleCollider(bx, bz, 0.8, 1.5));
  }
  // pumpe i kolica s bundevama (ukras)
  const pumpkinMat = lam(0xe0782f);
  for (let i = 0; i < 9; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.32 + r() * 0.12, 10, 8), pumpkinMat);
    p.scale.y = 0.75;
    p.position.set(-20 + r() * 3, 0.24, 40 + r() * 8);
    root.add(p);
  }

  // ---- metlice na vrhu kukuruza (instance)
  function placeTassels() {
    const old = root.getObjectByName('metlice');
    if (old) {
      root.remove(old);
      old.geometry.dispose();
    }
    const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.12, 0.55, 4), lam(0xe8c86a), tassels.length);
    im.name = 'metlice';
    tassels.forEach((p, i) => {
      dummy.position.set(p.x, WALL_H + 0.22 * p.s, p.z);
      dummy.scale.setScalar(p.s);
      dummy.rotation.set(0, p.x * 3.1, 0);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    root.add(im);
  }
  const fixedTassels = tassels.length;

  // ---- unutarnji zidovi labirinta za dan (poziva Maze kad zna datum)
  function buildMaze(m) {
    for (const ch of [...mazeGroup.children]) {
      mazeGroup.remove(ch);
      ch.geometry?.dispose();
    }
    if (mazeCols.length) {
      const old = new Set(mazeCols);
      for (let i = colliders.length - 1; i >= 0; i--) if (old.has(colliders[i])) colliders.splice(i, 1);
    }
    tassels.length = fixedTassels;
    const before = colliders.length;
    const add = (x1, z1, x2, z2) => wall(x1, z1, x2, z2, mazeGroup);
    const { cols, rows, cell, x0, z0 } = MAZE;
    // vodoravni zidovi (susjedni se spajaju u jedan)
    for (let rr = 0; rr <= rows; rr++) {
      let run = -1;
      for (let c = 0; c <= cols; c++) {
        const on = c < cols && m.h[rr][c];
        if (on && run < 0) run = c;
        if (!on && run >= 0) {
          add(x0 + run * cell, z0 - rr * cell, x0 + c * cell, z0 - rr * cell);
          run = -1;
        }
      }
    }
    // okomiti zidovi
    for (let c = 0; c <= cols; c++) {
      let run = -1;
      for (let rr = 0; rr <= rows; rr++) {
        const on = rr < rows && m.v[rr][c];
        if (on && run < 0) run = rr;
        if (!on && run >= 0) {
          add(x0 + c * cell, z0 - run * cell, x0 + c * cell, z0 - rr * cell);
          run = -1;
        }
      }
    }
    mazeCols = colliders.slice(before);
    placeTassels();
  }

  // ---- granice
  const bounds = { minX: -24, maxX: 24, minZ: ROOMS.klip.z2, maxZ: Y1 };
  function groundHeight(x, z) {
    if (Math.abs(x - TOWER.x) <= TOWER.hw && Math.abs(z - TOWER.z) <= TOWER.hd) return TOWER.h;
    if (Math.abs(x - RAMP.x) <= RAMP.hw && z > RAMP.z1 && z < RAMP.z2) return (TOWER.h * (RAMP.z2 - z)) / (RAMP.z2 - RAMP.z1);
    return 0;
  }
  function zoneAt(x, z) {
    for (const zone of LABIRINT_ZONES) {
      const [x1, z1, x2, z2] = zone.rect;
      if (x >= x1 && x <= x2 && z >= z1 && z <= z2) return zone;
    }
    return LABIRINT_ZONES[LABIRINT_ZONES.length - 1];
  }
  function update(dt, t) {
    for (const fn of updaters) fn(dt, t);
  }

  return attachPhysics({
    id: 'labirint',
    root,
    colliders,
    roads: [],
    groundHeight,
    isWater: () => false,
    zoneAt,
    zones: LABIRINT_ZONES,
    update,
    updaters,
    spawn: LABIRINT_SPAWN,
    bounds,
    fog: { color: 0xe6d6a8, near: 60, far: 190 },
    noExplore: true,
    // natrag do Kate ne kroz kukuruz, nego prečacem (strelica vodi do njega)
    routeVia: (from, t) => (from.z < MAZE_ZB && t.z > MAZE.z0 ? { x: SHORTCUT.x, z: SHORTCUT.z, label: 'prečac do ulaza · [E]' } : null),
    noNav: true, // njuška u labirintu ne smije otkriti put (vidi Maze.onSniff)
    waterY: -5,
    swimYAt: () => -5,
    waterSurfaceAt: () => -5,
    map: { water: [], ponds: [], bg: '#7f8f45' },
    name: 'Kukuruzni labirint',
    buildMaze,
  });
}

// ------------------------------------------------------------------ vrata u Ramarinu
export function addMazeEntrance(world) {
  const root = world.root;
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const r = rnd(99);
  // kukuruzište (iza ograde od kukuruza)
  const field = { x1: -99, x2: -81, z1: -24, z2: 8 };
  const corn = [];
  for (let x = field.x1 + 0.6; x < field.x2; x += 0.9) {
    for (let z = field.z1 + 0.6; z < field.z2; z += 0.9) corn.push({ x: x + (r() - 0.5) * 0.4, z: z + (r() - 0.5) * 0.4, s: 0.85 + r() * 0.35 });
  }
  const dummy = new THREE.Object3D();
  const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.42, 2.7, 5), lam(0x7a9638), corn.length);
  corn.forEach((p, i) => {
    dummy.position.set(p.x, 1.35 * p.s, p.z);
    dummy.scale.setScalar(p.s);
    dummy.rotation.set(0, p.x * 2.3 + p.z, 0);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  });
  im.castShadow = true;
  root.add(im);
  const tas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.1, 0.5, 4), lam(0xe8c86a), corn.length);
  corn.forEach((p, i) => {
    dummy.position.set(p.x, 2.75 * p.s, p.z);
    dummy.scale.setScalar(p.s);
    dummy.updateMatrix();
    tas.setMatrixAt(i, dummy.matrix);
  });
  root.add(tas);
  const cx = (field.x1 + field.x2) / 2;
  const cz = (field.z1 + field.z2) / 2;
  world.colliders.push(boxCollider(cx, cz, field.x2 - field.x1, field.z2 - field.z1, 0, 2.8, { kind: 'corn' }));
  // drvena vrata s natpisom
  const g = new THREE.Group();
  g.position.set(LAB_ENTRANCE.x, 0, LAB_ENTRANCE.z);
  const wood = lam(0x8a6440);
  for (const sz of [-1.7, 1.7]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 0.35), wood);
    p.position.set(0, 1.7, sz);
    p.castShadow = true;
    g.add(p);
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 4.2), wood);
  top.position.set(0, 3.45, 0);
  g.add(top);
  const sign = signBoard('KUKURUZNI LABIRINT 🌽');
  sign.rotation.y = Math.PI / 2;
  sign.position.set(0.3, 1.9, 0);
  sign.scale.setScalar(0.85);
  g.add(sign);
  const icon = spriteOf(glyphTexture('🌽', '#ffffff', 'rgba(60,50,20,0.75)'), 1.1);
  icon.position.set(0, 4.6, 0);
  g.add(icon);
  root.add(g);
  world.colliders.push(boxCollider(LAB_ENTRANCE.x, LAB_ENTRANCE.z - 1.7, 0.4, 0.4, 0, 3.4));
  world.colliders.push(boxCollider(LAB_ENTRANCE.x, LAB_ENTRANCE.z + 1.7, 0.4, 0.4, 0, 3.4));
}

// ------------------------------------------------------------------ mehanizmi
export class Maze {
  constructor(game) {
    this.game = game;
    this.world = game.worlds.labirint;
    this.group = new THREE.Group();
    this.group.name = 'labirintMehanizmi';
    this.world.root.add(this.group);
    this.ownCols = [];
    this.setDay(today());
    this.build();
    this.reset();
    this.lastSend = 0;
    this.hintCd = {};
    const on = (type, fn) => {
      game.net.on(type, fn);
      game.netHandlers?.push([type, fn]);
    };
    on('obj', (m) => m.region === 'labirint' && this.applyRemote(m.id, m.s, true));
    on('objs', (m) => {
      if (m.region !== 'labirint' || !Array.isArray(m.list)) return;
      for (const [id, s] of m.list) this.applyRemote(id, s, false);
    });
  }

  setDay(day) {
    this.day = day;
    this.m = mazeForDay(day);
    this.world.buildMaze(this.m);
    this.placeSunflowers?.();
  }

  // ---------------------------------------------------------------- 3D mehanizmi
  build() {
    const root = this.group;
    const W = this.world;
    const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });

    // suncokreti na pravom putu (svijetle dok je neki pas na vidikovcu)
    this.sunGroup = new THREE.Group();
    root.add(this.sunGroup);
    this.sunPetal = new THREE.MeshLambertMaterial({ color: 0xb8a65a, emissive: 0x000000 });
    this.sunGlowMat = new THREE.SpriteMaterial({ map: glyphTexture('🌻', '#ffffff', null, 128), transparent: true, depthWrite: false, depthTest: false });
    this.placeSunflowers = () => {
      for (const ch of [...this.sunGroup.children]) this.sunGroup.remove(ch);
      this.sunGlows = [];
      const stemMat = lam(0x4f7a2a);
      const discMat = lam(0x5a3a1a);
      for (const [rr, cc] of this.m.path) {
        const x = cellX(cc) + 1.25;
        const z = cellZ(rr) + 1.25;
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.5, 5), stemMat);
        stem.position.y = 0.75;
        g.add(stem);
        const petals = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 12), this.sunPetal);
        petals.position.y = 1.55;
        petals.rotation.x = Math.PI / 2 - 0.5;
        g.add(petals);
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10), discMat);
        disc.position.set(0, 1.57, 0.03);
        disc.rotation.x = Math.PI / 2 - 0.5;
        g.add(disc);
        const glow = new THREE.Sprite(this.sunGlowMat);
        glow.scale.setScalar(1.3);
        glow.position.y = 3.6;
        glow.visible = false;
        g.add(glow);
        this.sunGlows.push(glow);
        this.sunGroup.add(g);
      }
    };
    this.placeSunflowers();

    // mirisni oblačići (njuh)
    this.puffTex = glyphTexture('✨', '#ffe27a', null, 128);
    this.puffs = [];
    for (let i = 0; i < 24; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.puffTex, color: 0xffe27a, transparent: true, depthWrite: false }));
      s.scale.setScalar(0.9);
      s.visible = false;
      root.add(s);
      this.puffs.push(s);
    }
    this.puffUntil = 0;

    // ploče na Gumnu
    this.plates = {};
    for (const [id, p] of Object.entries(PLATES)) {
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 2.1), lam(0x5a4330));
      frame.position.y = 0.04;
      g.add(frame);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 1.8), lam(0xb08a52));
      top.position.y = 0.1;
      g.add(top);
      const paw = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTexture('🐾', '#ffffff', 'rgba(60,40,20,0.7)'), transparent: true }));
      paw.scale.setScalar(0.9);
      paw.position.y = 1.4;
      g.add(paw);
      root.add(g);
      this.plates[id] = { ...p, g, top, paw, pressed: false };
    }
    // bala sijena (gura se)
    const straw = strawTexture();
    straw.repeat.set(1.5, 1);
    const baleMesh = new THREE.Mesh(new THREE.BoxGeometry(BALE.size, BALE.h, BALE.size), new THREE.MeshLambertMaterial({ map: straw }));
    baleMesh.castShadow = true;
    baleMesh.receiveShadow = true;
    const twine = lam(0x8a5a2a);
    for (const off of [-0.35, 0.35]) {
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(BALE.size + 0.02, BALE.h + 0.02, 0.05), twine);
      t1.position.z = off;
      baleMesh.add(t1);
    }
    baleMesh.position.set(BALE.x, BALE.h / 2, BALE.z);
    root.add(baleMesh);
    const baleCol = boxCollider(BALE.x, BALE.z, BALE.size, BALE.size, 0, BALE.h, { top: true });
    this.addCol(baleCol);
    this.bale = { mesh: baleMesh, col: baleCol, home: { x: BALE.x, z: BALE.z }, target: null };
    // kamen povratka za balu
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5), lam(0x8d8a7e));
    stone.position.set(BALE_RESET.x, 0.4, BALE_RESET.z);
    root.add(stone);
    this.addCol(circleCollider(BALE_RESET.x, BALE_RESET.z, 0.5, 0.8));

    // vrata (dvokrilna, drvena)
    this.gates = {};
    for (const [id, gd] of Object.entries(GATES)) {
      const leaves = [];
      for (const side of [-1, 1]) {
        const pivot = new THREE.Group();
        pivot.position.set(side * GATE_HW, 0, gd.z);
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(GATE_HW, 2.4, 0.16), lam(0x9a6b3c));
        leaf.position.set(-side * GATE_HW / 2, 1.2, 0);
        leaf.castShadow = true;
        pivot.add(leaf);
        for (const y of [0.5, 1.9]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(GATE_HW, 0.14, 0.2), lam(0x6b4a2a));
          bar.position.set(-side * GATE_HW / 2, y, 0);
          pivot.add(bar);
        }
        root.add(pivot);
        leaves.push({ pivot, side });
      }
      const col = boxCollider(0, gd.z, GATE_HW * 2, 0.5, 0, 3);
      this.addCol(col);
      this.gates[id] = { ...gd, leaves, col, open: 0, latched: false };
    }

    // zvono i strašila
    const bellG = new THREE.Group();
    bellG.position.set(BELL.x, 0, BELL.z);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 0.18), lam(0x6b4a2a));
    post.position.y = 1.2;
    bellG.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.12), lam(0x6b4a2a));
    arm.position.set(0.35, 2.35, 0);
    bellG.add(arm);
    this.bellMesh = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.45, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0xd9a63a, emissive: 0x2a1a00, side: THREE.DoubleSide }));
    this.bellMesh.position.set(0.7, 2.05, 0);
    bellG.add(this.bellMesh);
    root.add(bellG);
    this.addCol(circleCollider(BELL.x, BELL.z, 0.25, 2.4));

    this.scarecrows = SCARECROWS.map((s, i) => {
      const g = new THREE.Group();
      g.position.set(s.x, 0, s.z);
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 0.14), lam(0x6b4a2a));
      pole.position.y = 1.1;
      g.add(pole);
      const armB = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.1), lam(0x6b4a2a));
      armB.position.y = 1.65;
      g.add(armB);
      const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.35), lam(0x8a7a5a));
      shirt.position.y = 1.5;
      g.add(shirt);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), lam(0xd9c08a));
      head.position.y = 2.2;
      g.add(head);
      const hatMat = new THREE.MeshLambertMaterial({ color: s.color, emissive: 0x000000 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 14), hatMat);
      brim.position.y = 2.42;
      g.add(brim);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.34, 12), hatMat);
      crown.position.y = 2.6;
      g.add(crown);
      const num = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTexture(String(i + 1)), transparent: true, depthWrite: false }));
      num.scale.setScalar(0.8);
      num.position.y = 3.5;
      num.visible = false;
      g.add(num);
      g.rotation.y = Math.atan2(-s.x, -26.8 - s.z);
      root.add(g);
      this.addCol(circleCollider(s.x, s.z, 0.35, 2.4));
      return { ...s, g, hatMat, num, glowUntil: 0 };
    });

    // zlatni klip na postolju
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.9, 16), lam(0x8a7a62));
    ped.position.set(CHEST.x, 0.45, CHEST.z);
    ped.castShadow = true;
    root.add(ped);
    this.addCol(circleCollider(CHEST.x, CHEST.z, 1.0, 0.9, { top: true }));
    // Klip leži ukoso u otvorenom „gnijezdu” od lišća komušine, a po njemu su zrna u redovima.
    // (Prije je bio uspravna glatka kapsula s dva lista pri dnu, što nije izgledalo kao kukuruz.)
    this.cobMat = new THREE.MeshLambertMaterial({ color: 0xf2c14e, emissive: 0x6a4a00 });
    const cob = new THREE.Group();
    cob.position.set(CHEST.x, 1.42, CHEST.z);
    cob.scale.setScalar(1.35);
    const tilt = new THREE.Group();
    tilt.rotation.z = 1.15; // gotovo vodoravno, kao kukuruz na tanjuru
    cob.add(tilt);
    const LEN = 0.95;
    const radAt = (v) => 0.2 * (1 - 0.35 * v) * Math.sqrt(Math.max(0.05, Math.sin(Math.PI * (0.08 + 0.92 * v)))) + 0.02; // v: 0 dno, 1 vrh
    const core = new THREE.Mesh(new THREE.CylinderGeometry(radAt(0.95) - 0.03, radAt(0.08) - 0.03, LEN * 0.92, 14), new THREE.MeshLambertMaterial({ color: 0xd9a23a }));
    tilt.add(core);
    const ROWS = 12;
    const RINGS = 11;
    const kernels = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 7, 5), this.cobMat, ROWS * RINGS);
    const dummy = new THREE.Object3D();
    let k = 0;
    for (let ri = 0; ri < RINGS; ri++) {
      const v = (ri + 0.5) / RINGS;
      const y = (v - 0.5) * LEN;
      const rr = radAt(v);
      for (let ci = 0; ci < ROWS; ci++) {
        const a = ((ci + (ri % 2) * 0.5) / ROWS) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * (rr - 0.03), y, Math.sin(a) * (rr - 0.03));
        dummy.rotation.set(0, -a, 0);
        dummy.scale.set(0.9, 1.15, 1.15);
        dummy.updateMatrix();
        kernels.setMatrixAt(k++, dummy.matrix);
      }
    }
    tilt.add(kernels);
    // komušina: široki listovi koji se od dna klipa otvaraju prema van
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.quadraticCurveTo(0.26, 0.3, 0.12, 0.78);
    leafShape.quadraticCurveTo(0.04, 0.95, 0, 1.02);
    leafShape.quadraticCurveTo(-0.04, 0.95, -0.12, 0.78);
    leafShape.quadraticCurveTo(-0.26, 0.3, 0, 0);
    const leafGeo = new THREE.ShapeGeometry(leafShape, 6);
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x8fb04a, side: THREE.DoubleSide });
    const leafMat2 = new THREE.MeshLambertMaterial({ color: 0xb9c76a, side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) {
      const piv = new THREE.Group();
      piv.position.y = -LEN * 0.46;
      piv.rotation.y = (i / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(leafGeo, i % 2 ? leafMat2 : leafMat);
      leaf.position.z = 0.12;
      leaf.rotation.x = 0.55 + (i % 2) * 0.2; // otvoren prema van
      leaf.scale.setScalar(0.85 + (i % 3) * 0.08);
      piv.add(leaf);
      tilt.add(piv);
    }
    // mala peteljka na dnu
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 8), leafMat);
    stem.position.y = -LEN * 0.55;
    tilt.add(stem);
    // jastučić na postolju da klip izgleda kao nagrada
    const pillow = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.16, 18), lam(0xb8423a));
    pillow.position.set(CHEST.x, 0.98, CHEST.z);
    root.add(pillow);
    root.add(cob);
    this.cob = cob;
    // vjetrenjača iza klipa (ukras)
    const mill = new THREE.Group();
    mill.position.set(-11, 0, -50);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 6, 10), lam(0xe8dcc2));
    tower.position.y = 3;
    tower.castShadow = true;
    mill.add(tower);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.4, 10), lam(0xa8452f));
    cap.position.y = 6.7;
    mill.add(cap);
    this.blades = new THREE.Group();
    this.blades.position.set(0, 5.4, 1.5);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.2, 0.06), lam(0xf2efe8));
      b.position.y = 1.6;
      const arm2 = new THREE.Group();
      arm2.rotation.z = (i * Math.PI) / 2;
      arm2.add(b);
      this.blades.add(arm2);
    }
    mill.add(this.blades);
    root.add(mill);
    this.addCol(circleCollider(-11, -50, 1.6, 6));
    // prečac do ulaza
    const sc = signBoard('PREČAC DO ULAZA ➜', '#bfe3a0');
    sc.position.set(SHORTCUT.x, 0, SHORTCUT.z - 1.2);
    sc.scale.setScalar(0.7);
    root.add(sc);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 24), new THREE.MeshBasicMaterial({ color: 0xbfe3a0, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(SHORTCUT.x, 0.05, SHORTCUT.z);
    root.add(ring);
  }

  addCol(c) {
    this.world.colliders.push(c);
    this.ownCols.push(c);
    return c;
  }

  dispose() {
    this.world.root.remove(this.group);
    const own = new Set(this.ownCols);
    const cols = this.world.colliders;
    for (let i = cols.length - 1; i >= 0; i--) if (own.has(cols[i])) cols.splice(i, 1);
  }

  // ---------------------------------------------------------------- stanje
  reset() {
    this.st = { g1: false, g2: false, n: 0, ch: false, bellK: 0 };
    setBox(this.bale.col, this.bale.home.x, this.bale.home.z);
    this.bale.mesh.position.set(this.bale.home.x, BALE.h / 2, this.bale.home.z);
    this.bale.target = null;
    for (const gt of Object.values(this.gates)) {
      gt.latched = false;
      gt.open = 0;
      gt.col.h = 3;
    }
    this.bothTimer = 0;
    this.melody = null;
    this.runRewarded = false;
    this.zajednoN = 1;
    this.runSawOthers = false;
    this.enterTime = this.game.time;
    this.cobMat.emissive.setHex(0x6a4a00);
  }

  inRegion() {
    return this.game.region === 'labirint';
  }

  onEnter() {
    if (this.day !== today()) this.setDay(today());
    this.reset();
    this.game.setFlag?.('lab_usao');
    this.game.ui.toast({ icon: '🌽', title: 'Labirint dana', text: 'Kukuruz je viši od tebe. F = njuh pokaže nekoliko polja puta, a s vidikovca se vidi sve.', ms: 8000 });
  }

  onLeave() {
    if (!this.othersInside()) this.reset();
  }

  othersInside() {
    for (const r of this.game.remotes.values()) if (r.region === 'labirint') return true;
    return false;
  }

  send(id, s) {
    try {
      this.game.net.send({ t: 'obj', region: 'labirint', id, s });
    } catch {
      /* offline */
    }
  }

  applyRemote(id, s, live) {
    if (id === 'b:B') {
      const x = s ? Number(s.x) : this.bale.home.x;
      const z = s ? Number(s.z) : this.bale.home.z;
      if (!Number.isFinite(x) || !Number.isFinite(z)) return;
      if (live && this.inRegion()) this.bale.target = { x, z };
      else {
        setBox(this.bale.col, x, z);
        this.bale.mesh.position.set(x, BALE.h / 2, z);
      }
      return;
    }
    if (id === 'g1' || id === 'g2') {
      if (s?.o && !this.st[id]) this.latchGate(id, false);
      return;
    }
    if (id === 'bell') {
      const k = Number(s?.k) || 0;
      if (live && k > this.st.bellK && this.inRegion()) this.playSong(false);
      this.st.bellK = Math.max(this.st.bellK, k);
      return;
    }
    if (id === 'song') {
      const n = Math.max(0, Math.min(4, Number(s?.n) || 0));
      if (live && this.inRegion()) {
        if (n > this.st.n) this.glow(this.m.song[n - 1]);
        else if (n === 0 && this.st.n > 0) this.game.ui.toast({ icon: '🎶', title: 'Pjesma se prekinula', text: 'Netko je zalajao krivom strašilu. Pozvoni ponovno i krenite od početka.' });
      }
      this.st.n = n;
      if (n >= 4 && !this.st.g2) this.latchGate('g2', false);
      return;
    }
    if (id === 'ch') {
      if (s?.o && live) this.drugiOtvorio(String(s.by || '').slice(0, 16));
    }
  }

  // ---------------------------------------------------------------- pomoćno
  attr(id) {
    return this.game.attrTotal ? this.game.attrTotal(id) : 0;
  }

  hint(key, toast, cd = 6) {
    if ((this.hintCd[key] || 0) > this.game.time) return;
    this.hintCd[key] = this.game.time + cd;
    this.game.ui.toast(toast);
  }

  dogsAt(x, z, hw, maxY = 0.8) {
    const g = this.game;
    let n = 0;
    if (Math.abs(g.pos.x - x) < hw && Math.abs(g.pos.z - z) < hw && g.pos.y < maxY) n++;
    for (const rm of g.remotes.values()) {
      if (rm.region !== 'labirint') continue;
      const t = rm.target || rm.mesh.position;
      if (Math.abs(t.x - x) < hw && Math.abs(t.z - z) < hw && (t.y ?? 0) < maxY) n++;
    }
    return n;
  }

  platePressed(p) {
    if (this.dogsAt(p.x, p.z, PLATE_HW, 1.4)) return true;
    const c = this.bale.col;
    return Math.abs(c.cx - p.x) < PLATE_HW && Math.abs(c.cz - p.z) < PLATE_HW;
  }

  // pas (bilo koji u labirintu) stoji na vidikovcu
  towerManned() {
    const on = (t) => Math.abs(t.x - TOWER.x) <= TOWER.hw + 0.1 && Math.abs(t.z - TOWER.z) <= TOWER.hd + 0.1 && (t.y ?? 0) > TOWER.h - 0.6;
    const g = this.game;
    if (this.inRegion() && on(g.pos)) return 'self';
    for (const rm of g.remotes.values()) {
      if (rm.region !== 'labirint') continue;
      if (on(rm.target || rm.mesh.position)) return rm.name || 'prijatelj';
    }
    return null;
  }

  // kamera s vidikovca: dok pas stoji na tornju, pogled se podigne iznad cijelog labirinta
  vistaCam() {
    if (!this.inRegion() || this.towerManned() !== 'self') return null;
    return { pos: [TOWER.x - 3, TOWER.h + 19.6, TOWER.z + 14.4], look: [1, 0, 14] };
  }

  cellAt(x, z) {
    const c = Math.floor((x - MAZE.x0) / MAZE.cell);
    const r = Math.floor((MAZE.z0 - z) / MAZE.cell);
    if (c < 0 || r < 0 || c >= MAZE.cols || r >= MAZE.rows) return null;
    return [r, c];
  }

  latchGate(id, local) {
    this.st[id] = true;
    const gt = this.gates[id];
    gt.latched = true;
    gt.col.h = OFF;
    if (local) this.send(id, { o: 1 });
    if (this.inRegion()) {
      this.game.audio?.pickup?.();
      this.game.effects.burst(new THREE.Vector3(0, 2, gt.z), 0xffd27a, 22, 3);
      this.game.ui.toast(id === 'g1'
        ? { icon: '🚪', title: 'Vrata Gumna su otvorena!', text: 'Iza njih stoje strašila. Pozvoni zvonom i poslušaj njihovu pjesmu.' }
        : { icon: '🎶', title: 'Strašila su otpjevala!', text: 'Posljednja vrata su otvorena. Zlatni klip je odmah iza.' });
    }
  }

  // ---------------------------------------------------------------- radnje (E)
  interactions() {
    const g = this.game;
    const out = [];
    if (g.region === 'ramarin') {
      const d = Math.hypot(g.pos.x - LAB_ENTRANCE.x, g.pos.z - LAB_ENTRANCE.z);
      if (d < 4.5) out.push({ d, prompt: 'uđi u kukuruzni labirint', run: () => this.enterFromRamarin() });
      return out;
    }
    if (!this.inRegion()) return out;
    const near = (x, z, r) => {
      const d = Math.hypot(g.pos.x - x, g.pos.z - z);
      return d < r ? d : null;
    };
    let d = near(BELL.x, BELL.z, 2.4);
    if (d != null && this.st.g1) out.push({ d, prompt: this.st.g2 ? 'pozvoni (pjesma je otpjevana)' : 'pozvoni · strašila pjevaju', run: () => this.ringBell() });
    d = near(CHEST.x, CHEST.z, 2.6);
    if (d != null) out.push({ d, prompt: this.st.ch ? 'tvoj zlatni klip je uzet' : 'uzmi zlatni klip', run: () => this.openChest() });
    d = near(SHORTCUT.x, SHORTCUT.z, 2);
    if (d != null) out.push({ d, prompt: 'prečac do ulaza', run: () => this.shortcut() });
    d = near(BALE_RESET.x, BALE_RESET.z, 2.2);
    if (d != null) out.push({ d, prompt: 'vrati balu na mjesto', run: () => this.resetBale() });
    return out;
  }

  enterFromRamarin() {
    const g = this.game;
    if (!g.progress.quests.labirint) {
      g.ui.toast({ icon: '🌽', title: 'Labirint je zatvoren', text: 'Ratarica Kata pazi na vrata. Razgovaraj s njom (razina 6).' });
      return;
    }
    g.travelTo('labirint', { x: LABIRINT_SPAWN.x, z: LABIRINT_SPAWN.z, ry: LABIRINT_SPAWN.ry, text: 'Ulaziš u šumu kukuruza viši od konja…', icon: '🌽' });
  }

  exitToRamarin() {
    this.enterCd = this.game.time + 6;
    this.game.travelTo('ramarin', { x: LAB_ENTRANCE.x + 3, z: LAB_ENTRANCE.z + 1, ry: Math.PI / 2, text: 'Izlaziš iz kukuruza natrag na ranč…', icon: '🐴' });
  }

  shortcut() {
    const g = this.game;
    g.effects.ring(new THREE.Vector3(g.pos.x, 0.1, g.pos.z), 0xbfe3a0, 2, 0.6);
    g.pos.set(LABIRINT_SPAWN.x + 2, 0, LABIRINT_SPAWN.z - 1);
    g.vel?.set?.(0, 0, 0);
    g.ui.toast({ icon: '🌽', title: 'Prečac', text: 'Uskim putićem uz rub polja natrag do Kate.' });
  }

  resetBale() {
    const b = this.bale;
    setBox(b.col, b.home.x, b.home.z);
    b.mesh.position.set(b.home.x, BALE.h / 2, b.home.z);
    b.target = null;
    this.send('b:B', null);
    this.game.ui.toast({ icon: '🌾', title: 'Bala je natrag', text: 'Kamen povratka vratio je balu na početak.' });
  }

  // ---------------------------------------------------------------- njuh (F)
  // Vraća true ako je njuškanje riješeno ovdje (u labirintu nema običnog traga).
  onSniff() {
    if (!this.inRegion()) return false;
    const g = this.game;
    const cell = this.cellAt(g.pos.x, g.pos.z);
    const njuh = this.attr('njuh');
    const n = LABIRINT_RULES.sniffCells + Math.max(0, Math.floor((njuh - 4) / 2));
    const pts = [];
    if (cell) {
      let cur = cell;
      for (let i = 0; i < n && cur; i++) {
        const nx = this.m.next(cur[0], cur[1]);
        if (!nx) {
          // izlaz iz labirinta (prema Gumnu)
          pts.push([cellX(EXIT_C), MAZE_ZB - 1.5]);
          break;
        }
        // točka na prolazu i u sredini sljedećeg polja
        pts.push([(cellX(cur[1]) + cellX(nx[1])) / 2, (cellZ(cur[0]) + cellZ(nx[0])) / 2]);
        pts.push([cellX(nx[1]), cellZ(nx[0])]);
        cur = nx;
      }
      this.showPuffs(pts, 10 + njuh * 0.5);
      g.ui.toast({ icon: '👃', title: 'Miris vodi dalje', text: `Zlatne iskrice pokazuju ${n} ${n < 5 ? 'polja' : 'polja'} pravog puta (Njuh ${njuh}). Što bolji njuh, to dalje vidiš.` });
      return true;
    }
    if (g.pos.z > MAZE.z0) {
      this.showPuffs([[cellX(ENTRY_C), MAZE.z0 + 1.5], [cellX(ENTRY_C), MAZE.z0 - 1]], 10);
      g.ui.toast({ icon: '👃', title: 'Ulaz u kukuruz', text: 'Miris kukuruza vodi kroz otvor. S vidikovca (rampa desno) vidi se cijeli labirint.' });
      return true;
    }
    // sobe ispod labirinta: savjet za mehanizam
    if (!this.st.g1) g.ui.toast({ icon: '👃', title: 'Gumno', text: 'Dvije drvene ploče. Treba ih pritisnuti obje odjednom: dva psa ili pas i bala sijena.' });
    else if (!this.st.g2) g.ui.toast({ icon: '👃', title: 'Strašila', text: this.attr('pamet') >= LABIRINT_RULES.pametHint ? 'Pozvoni, pa zalaj (B) kod strašila redom kojim su zasvijetlila. Brojevi ti pomažu.' : 'Pozvoni, zapamti redoslijed boja i zalaj (B) kod strašila istim redom.' });
    else if (this.st.ch) {
      const dx = SHORTCUT.x - g.pos.x;
      const dz = SHORTCUT.z - g.pos.z;
      this.showPuffs([0.25, 0.5, 0.75, 1].map((k) => [g.pos.x + dx * k, g.pos.z + dz * k]), 10);
      g.ui.toast({ icon: '👃', title: 'Prečac', text: 'Iskrice vode do prečaca u desnom kutu, iza klipa. Pritisni [E] i odmah si kod Kate.' });
    }
    else g.ui.toast({ icon: '👃', title: 'Zlatni klip', text: 'Miris kukuruza i meda. Klip je na postolju ispred vjetrenjače.' });
    return true;
  }

  showPuffs(pts, secs) {
    this.puffUntil = this.game.time + secs;
    this.puffs.forEach((s, i) => {
      const p = pts[i];
      s.visible = !!p;
      if (p) s.position.set(p[0], 1.0, p[1]);
    });
  }

  // ---------------------------------------------------------------- strašila
  ringBell() {
    if (this.st.g2) {
      this.game.audio?.tone?.(660, 0.3, 'triangle', 0.15);
      return;
    }
    if (this.melody && this.game.time < this.melody.end) return;
    this.st.bellK += 1;
    this.send('bell', { k: this.st.bellK });
    if (this.st.n) {
      this.st.n = 0;
      this.send('song', { n: 0 });
    }
    this.playSong(true);
  }

  playSong(local) {
    const g = this.game;
    const start = g.time + 0.6;
    const notes = this.m.song.map((idx, i) => ({ idx, at: start + i * 0.9, played: false }));
    this.melody = { notes, end: start + notes.length * 0.9 + 0.2 };
    this.bellMesh.rotation.z = 0.5;
    g.audio?.tone?.(880, 0.4, 'triangle', 0.16);
    const pametno = this.attr('pamet') >= LABIRINT_RULES.pametHint;
    if (local || this.inRegion()) g.ui.toast({ icon: '🔔', title: 'Strašila pjevaju', text: pametno ? 'Gledaj šešire i brojeve. Zatim zalaj (B) kod strašila istim redom.' : 'Zapamti redoslijed šešira. Zatim zalaj (B) kod strašila istim redom.' });
  }

  glow(idx, secs = 0.7) {
    const s = this.scarecrows[idx];
    if (!s) return;
    s.glowUntil = this.game.time + secs;
    this.game.audio?.tone?.(s.f, 0.35, 'sine', 0.18);
  }

  onBark() {
    if (!this.inRegion() || !this.st.g1 || this.st.g2) return;
    const g = this.game;
    if (this.melody && g.time < this.melody.end) return;
    let best = null;
    let bd = 3.6;
    this.scarecrows.forEach((s, i) => {
      const d = Math.hypot(g.pos.x - s.x, g.pos.z - s.z);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    if (best == null) return;
    const want = this.m.song[this.st.n];
    if (best === want) {
      this.st.n += 1;
      this.glow(best);
      this.send('song', { n: this.st.n });
      if (this.st.n >= 4) this.latchGate('g2', true);
      else this.hint('songok', { icon: '🎵', title: `Točno! ${this.st.n}/4`, text: 'Sljedeće strašilo…' }, 0.5);
    } else {
      this.st.n = 0;
      this.send('song', { n: 0 });
      g.audio?.tone?.(180, 0.4, 'sawtooth', 0.08);
      this.hint('songbad', { icon: '🙉', title: 'Krivo strašilo', text: 'Ništa zato! Pozvoni ponovno i slušaj pjesmu od početka.' }, 1);
    }
  }

  // ---------------------------------------------------------------- zlatni klip
  dogsInKlip() {
    const g = this.game;
    let n = this.inRegion() && g.pos.z < ROOMS.klip.z1 ? 1 : 0;
    for (const rm of g.remotes.values()) {
      if (rm.region !== 'labirint') continue;
      const t = rm.target || rm.mesh.position;
      if (t.z < ROOMS.klip.z1) n++;
    }
    return Math.max(1, n);
  }

  // Svaki pas ima svoj zlatni klip: kad ga jedan uzme, ostalima i dalje stoji na postolju.
  openChest() {
    const g = this.game;
    if (this.st.ch) {
      g.ui.toast({ icon: '🌽', title: 'Svoj klip već imaš', text: 'Prijatelji uzimaju svaki svoj. Sutra raste novi labirint.' });
      return;
    }
    this.st.ch = true;
    this.cobMat.emissive.setHex(0xffc23a);
    this.send('ch', { o: 1, by: g.playerName });
    g.effects.confetti(new THREE.Vector3(CHEST.x, 2, CHEST.z));
    if (!this.runRewarded) this.reward();
  }

  // prijatelj je uzeo svoj klip: ako smo do njega stigli zajedno, bonus ostaje i kad on ode
  drugiOtvorio(by) {
    const g = this.game;
    if (this.st.ch || !this.inRegion()) return;
    if (g.pos.z < ROOMS.klip.z1) this.zajednoN = Math.max(this.zajednoN, this.dogsInKlip());
    g.ui.toast({ icon: '🌽', title: `${by || 'Prijatelj'} ima svoj zlatni klip`, text: 'I tvoj te čeka na postolju kod vjetrenjače!' });
  }

  reward() {
    const g = this.game;
    this.runRewarded = true;
    const p = g.progress;
    p.labirint = p.labirint || { firstDone: false, lastDay: null, clears: 0, best: null };
    const day = today();
    const n = Math.max(this.dogsInKlip(), this.zajednoN);
    const mult = 1 + Math.min(3, n - 1) * LABIRINT_RULES.coopBonus;
    g.setFlag('lab_klip');
    const secs = Math.round(g.time - this.enterTime);
    if (!p.labirint.best || secs < p.labirint.best) p.labirint.best = secs;
    if (!p.labirint.firstDone || p.labirint.lastDay !== day) {
      const first = !p.labirint.firstDone;
      const r = first ? LABIRINT_RULES.firstReward : LABIRINT_RULES.dailyReward;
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
      p.labirint.firstDone = true;
      p.labirint.lastDay = day;
      p.labirint.clears = (p.labirint.clears || 0) + 1;
      g.unlock('labirint');
      if (n >= 2 || this.runSawOthers) g.unlock('labirint_coop');
      if (secs <= LABIRINT_RULES.fastSeconds) g.unlock('labirint_brzo');
      g.audio?.success?.();
      g.ui.toast({
        icon: '🌽',
        title: first ? 'Zlatni klip je tvoj!' : 'Dnevni zlatni klip',
        text: `+${bones} 🦴 · +${xp} XP${itemText} · vrijeme ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}${n >= 2 ? ` · bonus za ${n} psa: +${Math.round((mult - 1) * 100)} %` : ''}`,
        kind: 'quest',
        ms: 8000,
      });
      g.ui.addChat({ sys: true, text: `🌽 Zlatni klip je pronađen! ${n >= 2 ? `Bonus za zajednički rad: +${Math.round((mult - 1) * 100)} %. Svaki pas uzima svoj klip.` : ''}` });
    } else {
      g.ui.toast({ icon: '🌽', title: 'Zlatni klip', text: 'Danas si već {dobio|dobila} nagradu labirinta. Sutra raste novi labirint s novim putovima.' });
    }
    g.updateHud(true);
    g.checkAchievements?.();
    g.saveSoon();
  }

  // ---------------------------------------------------------------- guranje bale
  pushBale(dt) {
    const g = this.game;
    if (!g.grounded || g.swimming || g.mounted || g.pos.y > 0.3) return;
    const dir = g.moveDir;
    if (!dir) return;
    const b = this.bale;
    const hs = BALE.size / 2;
    const rx = g.pos.x - b.col.cx;
    const rz = g.pos.z - b.col.cz;
    const reach = hs + 0.42 + 0.14;
    if (Math.abs(rx) > reach || Math.abs(rz) > reach) return;
    let ax;
    let sgn;
    if (Math.abs(rx) > Math.abs(rz)) {
      ax = 'x';
      sgn = -Math.sign(rx);
      if (Math.abs(rz) > hs * 0.85) return;
    } else {
      ax = 'z';
      sgn = -Math.sign(rz);
      if (Math.abs(rx) > hs * 0.85) return;
    }
    const into = ax === 'x' ? dir.x * sgn : dir.z * sgn;
    if (into < 0.55) return;
    // jači pas gura brže; drugi pas uz istu stranu pomaže
    const snaga = this.attr('snaga');
    let speed = Math.max(0.9, Math.min(2.6, 0.9 + (snaga - 4) * (1.7 / (LABIRINT_RULES.baleSnaga - 4))));
    for (const r of g.remotes.values()) {
      if (r.region !== 'labirint') continue;
      const t = r.target || r.mesh.position;
      const orx = t.x - b.col.cx;
      const orz = t.z - b.col.cz;
      const side = ax === 'x' ? -Math.sign(orx) === sgn && Math.abs(orx) < reach + 0.4 && Math.abs(orz) < hs + 0.6 : -Math.sign(orz) === sgn && Math.abs(orz) < reach + 0.4 && Math.abs(orx) < hs + 0.6;
      if (side) speed += 1.2;
    }
    if (snaga < LABIRINT_RULES.baleSnaga) this.hint('bale', { icon: '💪', title: 'Bala je teška', text: `Guraš polako (Snaga ${snaga}). Uz Snagu ${LABIRINT_RULES.baleSnaga} ili prijatelja ide puno brže.` }, 20);
    const step = Math.min(2.6, speed) * dt * sgn;
    const nx = b.col.cx + (ax === 'x' ? step : 0);
    const nz = b.col.cz + (ax === 'z' ? step : 0);
    if (!this.baleFree(nx, nz)) return;
    setBox(b.col, nx, nz);
    b.mesh.position.set(nx, BALE.h / 2, nz);
    b.target = null;
    if ((this.lastSend || 0) + 0.1 < g.time) {
      this.lastSend = g.time;
      this.send('b:B', { x: Math.round(nx * 100) / 100, z: Math.round(nz * 100) / 100 });
    }
    if (Math.random() < dt * 6) g.effects.dust?.(new THREE.Vector3(nx, 0.05, nz));
  }

  baleFree(x, z) {
    const hs = BALE.size / 2;
    // bala ostaje na Gumnu
    if (x - hs < -X_HALF + 0.5 || x + hs > X_HALF - 0.5 || z + hs > MAZE_ZB - 0.5 || z - hs < ROOMS.gumno.z2 + 0.4) return false;
    const probe = boxCollider(x, z, BALE.size - 0.02, BALE.size - 0.02, 0, 1);
    for (const o of this.world.colliders) {
      if (o === this.bale.col) continue;
      if ((o.h ?? 6) <= 0.05) continue;
      if (probe.maxX <= o.minX || probe.minX >= o.maxX || probe.maxZ <= o.minZ || probe.minZ >= o.maxZ) continue;
      return false;
    }
    return true;
  }

  // ---------------------------------------------------------------- petlja
  // Vrata na ranču: prolazak kroz vrata (hod prema kukuruzu) uvodi u labirint, a kad je pas
  // blizu, kratka uputa kaže što napraviti. Bez toga se nije znalo kako se ulazi.
  updateEntrance() {
    const g = this.game;
    if (g.region !== 'ramarin' || g.traveling || g.ui.dialogueOpen) return;
    const dx = g.pos.x - LAB_ENTRANCE.x;
    const dz = g.pos.z - LAB_ENTRANCE.z;
    const d = Math.hypot(dx, dz);
    const open = !!g.progress.quests.labirint;
    // pas je ušao među stupove vrata (prema kukuruzu, zapadno od vrata)
    if (dx < -0.4 && Math.abs(dz) < 1.5 && g.pos.y < 1.2 && g.time > (this.enterCd || 0)) {
      this.enterCd = g.time + 4;
      this.enterFromRamarin();
      return;
    }
    if (d < 9 && d > 0.5) {
      const tipka = g.isTouch?.() ? 'E (radnja)' : 'E';
      this.hint('vrata', open
        ? { icon: '🌽', title: 'Vrata kukuruznog labirinta', text: `Prođi kroz drvena vrata ili stani ispred njih i pritisni ${tipka}. Kukuruz oko vrata je zid, kroz njega se ne može.`, ms: 7000 }
        : { icon: '🌽', title: 'Labirint je još zatvoren', text: 'Prvo razgovaraj s Katom (ima oznaku ! pokraj vrata). Ona otvara labirint od razine 6.', ms: 7000 }, 40);
    }
  }

  update(dt) {
    const g = this.game;
    this.updateEntrance();
    if (!this.inRegion()) return;
    const t = g.time;
    if (!this.runSawOthers && this.othersInside()) this.runSawOthers = true;
    // bala: glatko prema poziciji koju je poslao drugi pas
    const b = this.bale;
    if (b.target) {
      const k = Math.min(1, dt * 10);
      const nx = b.col.cx + (b.target.x - b.col.cx) * k;
      const nz = b.col.cz + (b.target.z - b.col.cz) * k;
      setBox(b.col, nx, nz);
      b.mesh.position.set(nx, BALE.h / 2, nz);
      if (Math.hypot(b.target.x - nx, b.target.z - nz) < 0.01) b.target = null;
    }
    this.pushBale(dt);
    // ploče
    let both = true;
    for (const p of Object.values(this.plates)) {
      p.pressed = this.platePressed(p);
      p.top.position.y = p.pressed ? 0.05 : 0.1;
      p.top.material.color.setHex(p.pressed ? 0x9ad16a : 0xb08a52);
      p.paw.visible = !p.pressed && !this.st.g1;
      if (!p.pressed) both = false;
    }
    if (!this.st.g1) {
      this.bothTimer = both ? this.bothTimer + dt : 0;
      if (both && this.bothTimer > 1.2) this.latchGate('g1', true);
      else if (both) this.hint('both', { icon: '⏳', title: 'Obje ploče!', text: 'Držite… vrata se otvaraju.' }, 3);
      // samo jedna ploča: savjet
      const one = Object.values(this.plates).filter((p) => p.pressed).length === 1;
      if (one && !this.othersInside()) this.hint('onePlate', { icon: '🌾', title: 'Treba i druga ploča', text: 'Gurni balu sijena na drugu ploču (hodaj u nju), pa stani na ovu. Kamen povratka vraća balu.' }, 12);
    }
    // vrata
    for (const gt of Object.values(this.gates)) {
      const want = gt.latched ? 1 : 0;
      gt.open += (want - gt.open) * Math.min(1, dt * 2.5);
      for (const l of gt.leaves) l.pivot.rotation.y = l.side * gt.open * 1.7;
    }
    // melodija
    if (this.melody) {
      for (const nt of this.melody.notes) {
        if (!nt.played && t >= nt.at) {
          nt.played = true;
          this.glow(nt.idx);
        }
      }
      this.bellMesh.rotation.z = Math.sin(t * 18) * 0.4 * Math.max(0, Math.min(1, this.melody.end - t));
      if (t > this.melody.end + 4) this.melody = null;
    }
    const showNums = this.attr('pamet') >= LABIRINT_RULES.pametHint && this.melody && t < this.melody.end + 3;
    this.scarecrows.forEach((s, i) => {
      const lit = t < s.glowUntil;
      s.hatMat.emissive.setHex(lit ? s.color : 0x000000);
      s.g.scale.setScalar(lit ? 1.08 : 1);
      const order = this.m.song.indexOf(i);
      s.num.visible = !!showNums;
      if (showNums && s.num.userData.order !== order) {
        s.num.material.map = glyphTexture(String(order + 1), '#ffffff', 'rgba(40,30,20,0.75)');
        s.num.userData.order = order;
      }
    });
    // vidikovac: suncokreti svijetle za sve pse
    const manned = this.towerManned();
    if (manned !== this.lastManned) {
      this.lastManned = manned;
      this.sunPetal.color.setHex(manned ? 0xffd23a : 0xb8a65a);
      this.sunPetal.emissive.setHex(manned ? 0x7a5a00 : 0x000000);
      for (const s of this.sunGlows) s.visible = !!manned;
      if (manned === 'self') this.hint('tower', { icon: '🌻', title: 'Pogled s vidikovca', text: 'Suncokreti na pravom putu sad svijetle, i to za sve pse u labirintu. Zapamti put ili vodi prijatelja.' }, 20);
      else if (manned) this.hint('towerO', { icon: '🌻', title: `${manned} je na vidikovcu`, text: 'Suncokreti na pravom putu svijetle! Prati ih kroz kukuruz.' }, 20);
    }
    for (const s of this.sunGlows || []) if (s.visible) s.position.y = 3.6 + Math.sin(t * 3 + s.parent.position.x) * 0.12;
    // mirisne iskrice
    if (this.puffUntil && t > this.puffUntil) {
      this.puffUntil = 0;
      for (const s of this.puffs) s.visible = false;
    } else if (this.puffUntil) {
      this.puffs.forEach((s, i) => {
        if (!s.visible) return;
        s.material.opacity = 0.6 + Math.sin(t * 5 + i) * 0.3;
        s.position.y = 1.0 + Math.sin(t * 2 + i * 0.7) * 0.15;
      });
    }
    // klip i vjetrenjača
    this.cob.rotation.y += dt * 0.8;
    this.cob.position.y = 1.42 + Math.sin(t * 2) * 0.06;
    this.blades.rotation.z += dt * 0.6;
    // napredak (zastavice za quest)
    if (g.pos.z < MAZE_ZB - 1) g.setFlag('lab_kroz');
    if (g.pos.z < GATES.g1.z - 0.8) g.setFlag('lab_g1');
    if (g.pos.z < GATES.g2.z - 0.8) g.setFlag('lab_g2');
  }

  trackerItem() {
    if (!this.inRegion()) return null;
    const g = this.game;
    const z = g.pos.z;
    let text;
    if (z > MAZE.z0) text = 'Uđi u kukuruz · F = njuh · vidikovac desno';
    else if (z > MAZE_ZB) text = 'Pronađi izlaz prema Gumnu · F = njuh';
    else if (!this.st.g1) text = 'Pritisnite obje ploče (ili bala + pas)';
    else if (!this.st.g2) text = `Zvono, pa lavež kod strašila (${this.st.n}/4)`;
    else if (!this.st.ch) text = 'Uzmi zlatni klip';
    else text = 'Prečac do ulaza ili razgovor s Katom';
    return { title: '🌽 Labirint dana', step: text, progress: [z < MAZE_ZB, this.st.g1, this.st.g2, this.st.ch].filter(Boolean).length / 4 };
  }
}
