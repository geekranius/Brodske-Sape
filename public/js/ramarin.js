// Ranč Ramarin — restoran, jezero, staje, arena, sportski tereni i travnata pista 08/26.
import * as THREE from 'three';
import { RAMARIN_ZONES, RAMARIN_SPAWN } from './content.js';
import { createPlane, PLANE_SIZE } from './models.js';
import { boxCollider, circleCollider, segmentCollider, attachPhysics } from './physics.js';
import { buildFence } from './fences.js';
import { buildGolfCourse } from './golf.js';
import { makeWaterMaterial } from './water.js';
import { blizuStvari } from './razmak.js';

function canvasTex(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function fieldTexture() {
  return canvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#79924b';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 22) {
      ctx.fillStyle = `rgba(${90 + Math.random() * 30},${115 + Math.random() * 30},${60 + Math.random() * 20},0.35)`;
      ctx.fillRect(0, y, s, 11);
    }
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(120,150,80,0.25)' : 'rgba(60,82,40,0.25)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 3);
    }
  });
}

function gravelTexture() {
  return canvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#a9987a';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1400; i++) {
      const v = 90 + Math.random() * 90;
      ctx.fillStyle = `rgba(${v},${v - 8},${v - 22},0.6)`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  });
}

function woodTexture() {
  return canvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#8a6a45';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      ctx.fillStyle = `rgba(${95 + Math.random() * 30},${70 + Math.random() * 20},${45 + Math.random() * 15},0.7)`;
      ctx.fillRect(0, y + 1, s, 14);
      ctx.strokeStyle = 'rgba(50,34,20,0.5)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
    }
  });
}

function gableRoof(w, d, rh, color) {
  const hw = w / 2;
  const hd = d / 2;
  const verts = [
    -hw, 0, hd, hw, 0, hd, hw, rh, 0, -hw, 0, hd, hw, rh, 0, -hw, rh, 0,
    hw, 0, -hd, -hw, 0, -hd, -hw, rh, 0, hw, 0, -hd, -hw, rh, 0, hw, rh, 0,
    -hw, 0, -hd, -hw, 0, hd, -hw, rh, 0,
    hw, 0, hd, hw, 0, -hd, hw, rh, 0,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function createRamarinWorld(scene) {
  const root = new THREE.Group();
  root.name = 'ramarinWorld';
  scene.add(root);
  const colliders = [];
  const updaters = [];
  const windTrees = [];

  const addCollider = (cx, cz, w, d, rot = 0, h = 6, opts = {}) => colliders.push(boxCollider(cx, cz, w, d, rot, h, opts));
  const addCircle = (cx, cz, r, h = 6, opts = {}) => colliders.push(circleCollider(cx, cz, r, h, opts));
  const addSegment = (x1, z1, x2, z2, thick, h, opts = {}) => colliders.push(segmentCollider(x1, z1, x2, z2, thick, h, opts));

  const grass = fieldTexture();
  grass.repeat.set(40, 22);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(470, 230), new THREE.MeshLambertMaterial({ map: grass }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(95, 0, 0);
  ground.receiveShadow = true;
  root.add(ground);

  const gravel = gravelTexture();
  function path(x, z, w, d, rot = 0) {
    const t = gravel.clone();
    t.repeat.set(Math.max(1, w / 4), Math.max(1, d / 4));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: t }));
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = rot;
    m.position.set(x, 0.02, z);
    m.receiveShadow = true;
    root.add(m);
  }

  const wood = woodTexture();
  const woodMat = new THREE.MeshLambertMaterial({ map: wood });
  const darkWood = new THREE.MeshLambertMaterial({ color: 0x5a432c });
  const stone = new THREE.MeshLambertMaterial({ color: 0xb8ab93 });
  const whiteFence = new THREE.MeshLambertMaterial({ color: 0xe9e4d8 });

  function box(w, h, d, mat, x, y, z, rot = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rot;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }

  // popis za prava pročelja na visokoj i ultra grafici (procelja.js)
  const kuce = (root.userData.kuce = []);
  function building(x, z, w, d, h, wallColor, roofColor, rot = 0, cols = 3) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: wallColor }));
    walls.position.y = h / 2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);
    const roof = gableRoof(w + 1, d + 1, Math.min(3.2, d * 0.28), roofColor);
    roof.position.y = h;
    g.add(roof);
    const skrij = [];
    for (let i = 0; i < cols; i++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.08), new THREE.MeshLambertMaterial({ color: 0x4a6d7a }));
      win.position.set(-w / 2 + (i + 0.5) * (w / cols), h * 0.62, d / 2 + 0.04);
      g.add(win);
      skrij.push(win);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 0.12), new THREE.MeshLambertMaterial({ color: 0x3a2a1c }));
    door.position.set(0, 1.15, d / 2 + 0.05);
    g.add(door);
    skrij.push(door);
    kuce.push({ x, z, w, d, h, rotY: rot, floors: h > 5.4 ? 2 : 1, cols: Math.max(2, Math.floor(w / 3.4)), door: true, roofH: Math.min(3.2, d * 0.28), krov: roofColor, zid: wallColor, zidovi: walls, prep: 1, stil: 'zbuka', skrij });
    root.add(g);
    addCollider(x, z, w, d, rot);
    return g;
  }

  function fence(x1, z1, x2, z2, colorMat = whiteFence, height = 1.1, gap = null) {
    return buildFence(root, addSegment, { x1, z1, x2, z2, color: colorMat, height, gap });
  }

  function tree(x, z, scale = 1, kind = 'poplar') {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.34 * scale, 3.2 * scale, 7), new THREE.MeshLambertMaterial({ color: 0x6b4f34 }));
    trunk.position.y = 1.6 * scale;
    trunk.castShadow = true;
    g.add(trunk);
    if (kind === 'willow') {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const droop = new THREE.Mesh(new THREE.ConeGeometry((1.3 - i * 0.1) * scale, 4 * scale, 6), new THREE.MeshLambertMaterial({ color: [0x4f7436, 0x5d8540, 0x456b31][i % 3] }));
        droop.position.set(Math.cos(a) * 0.8 * scale, 3.4 * scale, Math.sin(a) * 0.8 * scale);
        droop.rotation.z = Math.cos(a) * 0.35;
        droop.rotation.x = Math.sin(a) * 0.35;
        droop.name = 'vrba';
        droop.castShadow = true;
        g.add(droop);
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const foliage = new THREE.Mesh(new THREE.SphereGeometry((1.2 - i * 0.16) * scale, 7, 6), new THREE.MeshLambertMaterial({ color: [0x4d7434, 0x5b8340, 0x6a9248][i % 3], flatShading: true }));
        foliage.position.set((Math.random() - 0.5) * 0.5, (3.2 + i * 0.85) * scale, (Math.random() - 0.5) * 0.5);
        foliage.castShadow = true;
        g.add(foliage);
      }
    }
    root.add(g);
    windTrees.push({ g, phase: Math.random() * 6 });
    if (scale > 0.9) addCircle(x, z, 0.38 * scale, 6);
  }

  function bench(x, z, rot = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    for (let i = 0; i < 3; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.16), darkWood);
      slat.position.set(0, 0.52, -0.22 + i * 0.18);
      g.add(slat);
    }
    for (const sx of [-0.85, 0.85]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.5), new THREE.MeshLambertMaterial({ color: 0x3a3a3a }));
      leg.position.set(sx, 0.26, 0);
      g.add(leg);
    }
    root.add(g);
  }

  function sign(text, x, z, rot = 0, color = '#ffce7a') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = '#f7efe2';
    ctx.font = '900 44px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 68, 476);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshLambertMaterial({ map: t }));
    board.position.y = 2.3;
    g.add(board);
    for (const dx of [-1.3, 1.3]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 0.12), darkWood);
      post.position.set(dx, 1.15, 0);
      g.add(post);
    }
    root.add(g);
  }

  // ---------------- prilaz i restoran
  path(-52, 55, 8, 30, 0);
  path(-38, 35, 8, 32, 0.3);
  path(-20, 14, 45, 7, 0);
  path(-26, -8, 7, 40, 0);
  path(20, 30, 40, 7, 0);
  path(16, 44, 30, 8, 0);
  path(40, 52, 25, 8, 0.16);

  building(-20, 4, 38, 16, 8, 0xe8d3ae, 0x7d4538, 0, 7);
  building(-48, 12, 18, 12, 7, 0xdfc8a6, 0x8f4d3b, 0, 4);
  sign('RANČ RAMARIN', -52, 68, 0, '#ffce7a');
  sign('RESTORAN', -20, 13, 0, '#ffce7a');
  // terasa
  for (let i = 0; i < 4; i++) {
    const px = -32 + i * 8;
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.1, 10), darkWood);
    table.position.set(px, 0.8, 12.5);
    root.add(table);
    const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.5, 8), new THREE.MeshLambertMaterial({ color: 0xe8e0cc }));
    umbrella.position.set(px, 2.6, 12.5);
    root.add(umbrella);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 5), darkWood);
    pole.position.set(px, 1.5, 12.5);
    root.add(pole);
    bench(px, 10.8, 0);
  }
  // bungalovi
  for (let i = 0; i < 3; i++) {
    building(-64, 20 + i * 15, 9, 7, 4.2, 0xe6d2b0, 0x6b3f2c, 0, 2);
  }
  // parking
  for (let i = 0; i < 3; i++) {
    const car = new THREE.Group();
    car.position.set(-46 + i * 4, 0, 32);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 3.8), new THREE.MeshLambertMaterial({ color: [0x7a3f3a, 0x3f5a7a, 0x6a6a5a][i] }));
    body.position.y = 0.6;
    car.add(body);
    for (const [dx, dz] of [[-0.85, 1.2], [0.85, 1.2], [-0.85, -1.2], [0.85, -1.2]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 8), new THREE.MeshLambertMaterial({ color: 0x1d1d1f }));
      w.rotation.z = Math.PI / 2;
      w.position.set(dx, 0.3, dz);
      car.add(w);
    }
    root.add(car);
  }
  // dječje igralište
  const swing = new THREE.Group();
  swing.position.set(-32, 0, -6);
  for (const x of [-2, 2]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), new THREE.MeshLambertMaterial({ color: 0xc4553f }));
    bar.position.set(x, 1.6, 0);
    bar.rotation.z = x > 0 ? 0.2 : -0.2;
    swing.add(bar);
  }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.2, 6), new THREE.MeshLambertMaterial({ color: 0xc4553f }));
  top.rotation.z = Math.PI / 2;
  top.position.y = 3.1;
  swing.add(top);
  for (const x of [-0.7, 0.7]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.3), darkWood);
    seat.position.set(x, 1.2, 0);
    swing.add(seat);
  }
  root.add(swing);

  // ---------------- jezero i vinarija
  const lake = new THREE.Mesh(new THREE.CircleGeometry(15, 40), makeWaterMaterial({ shore: { kind: 'circle', x: 8, z: 42, r: 14.7 }, shallow: 0x4c9a96, deep: 0x22606e, flow: [0.06, 0.04], scale: 1.3, opacity: 0.95 }));
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(8, 0.06, 42);
  root.add(lake);
  const lakeRim = new THREE.Mesh(new THREE.RingGeometry(15, 16.2, 32), new THREE.MeshLambertMaterial({ color: 0xb0a184 }));
  lakeRim.rotation.x = -Math.PI / 2;
  lakeRim.position.set(8, 0.085, 42);
  root.add(lakeRim);
  // vinarija u brežuljku
  const mound = new THREE.Mesh(new THREE.SphereGeometry(7, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6b7a45 }));
  mound.scale.set(1.4, 0.55, 1);
  mound.position.set(-4, 0, 24);
  root.add(mound);
  building(-4, 24, 8, 6, 3, 0xb8ab93, 0x5a4a36, 0, 1);
  sign('VINARIJA', 2, 20, -0.8, '#c9b28c');
  // pristanište
  const pier = new THREE.Mesh(new THREE.BoxGeometry(3, 0.2, 8), woodMat);
  pier.position.set(10, 0.2, 58);
  root.add(pier);
  for (let i = 0; i < 4; i++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.2, 6), darkWood);
    post.position.set(8.8 + (i % 2) * 2.4, 0.1, 55 + Math.floor(i / 2) * 6);
    root.add(post);
  }
  // patke
  for (let i = 0; i < 3; i++) {
    const duck = new THREE.Group();
    duck.position.set(4 + i * 2, 0.1, 48 - i * 1.5);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshLambertMaterial({ color: 0xe8e4dc }));
    b.scale.set(1, 0.8, 1.4);
    duck.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshLambertMaterial({ color: 0x3f6b3a }));
    h.position.set(0, 0.3, 0.25);
    duck.add(h);
    root.add(duck);
    updaters.push((dt, t) => {
      duck.position.x += Math.sin(t * 0.3 + i) * 0.002;
      duck.rotation.y = Math.sin(t * 0.5 + i) * 0.6;
    });
  }
  bench(24, 52, -0.6);

  // ---------------- sportski tereni
  function court(x, z, w, d, color, lineColor = 0xf7f2e6) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color }));
    c.rotation.x = -Math.PI / 2;
    c.position.set(x, 0.05, z);
    root.add(c);
    const lines = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.12), new THREE.MeshBasicMaterial({ color: lineColor }));
    lines.rotation.x = -Math.PI / 2;
    lines.position.set(x, 0.07, z);
    root.add(lines);
    const net = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, d), new THREE.MeshLambertMaterial({ color: 0x2a2a2a, transparent: true, opacity: 0.6 }));
    net.position.set(x, 0.45, z);
    root.add(net);
  }
  court(30, -2, 22, 11, 0x3f7d6e);
  court(52, -2, 16, 9, 0x3f5f8a);
  sign('SPORTSKI TERENI', 32, 8, 0, '#7ac77d');
  // pas-golf: četiri staze s rubovima i preprekama (igra je u golf.js)
  const golf = buildGolfCourse(root, { x0: 27, z0: -9.5, spacing: 3.6 });

  // ---------------- staje i paddock
  const stable = new THREE.Group();
  stable.position.set(-22, 0, -14);
  const stableBody = new THREE.Mesh(new THREE.BoxGeometry(30, 6, 10), new THREE.MeshLambertMaterial({ map: wood }));
  stableBody.position.y = 3;
  stableBody.castShadow = true;
  stable.add(stableBody);
  const stableRoof = gableRoof(31, 11, 3, 0x6b3f2c);
  stableRoof.position.y = 6;
  stable.add(stableRoof);
  for (let i = 0; i < 5; i++) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 0.12), new THREE.MeshLambertMaterial({ color: 0x4a3424 }));
    door.position.set(-12 + i * 6, 1.3, 5.05);
    stable.add(door);
  }
  root.add(stable);
  kuce.push({ x: -22, z: -14, w: 30, d: 10, h: 6, cols: 0, roofH: 3, krov: 0x6b3f2c, prep: 1, stil: 'drvo' });
  addCollider(-22, -14, 30, 10);
  sign('STAJE', -22, -8, Math.PI, '#d9b04a');

  fence(-38, -38, -6, -38, whiteFence, 1.1, [0.42, 0.58]);
  fence(-38, -20, -38, -38, whiteFence, 1.1);
  fence(-38, -20, -6, -20, whiteFence, 1.1);
  fence(-6, -20, -6, -38, whiteFence, 1.1);
  // hay
  for (let i = 0; i < 7; i++) {
    const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1, 10), new THREE.MeshLambertMaterial({ color: 0xd9b45a }));
    hay.rotation.z = Math.PI / 2;
    hay.position.set(-34 + i * 4.4, 0.6, -33);
    root.add(hay);
  }
  // arena
  const arenaCenter = { x: -58, z: -46 };
  const arenaGround = new THREE.Mesh(new THREE.CircleGeometry(12, 28), new THREE.MeshLambertMaterial({ color: 0xa98d62 }));
  arenaGround.rotation.x = -Math.PI / 2;
  arenaGround.scale.set(1.35, 1, 1);
  arenaGround.position.set(arenaCenter.x, 0.03, arenaCenter.z);
  root.add(arenaGround);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    if (Math.abs(a - Math.PI / 2) < 0.2) continue;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 0.12), whiteFence);
    post.position.set(arenaCenter.x + Math.cos(a) * 15, 0.6, arenaCenter.z + Math.sin(a) * 11);
    root.add(post);
  }
  for (let i = 0; i < 2; i++) {
    const jump = new THREE.Group();
    jump.position.set(arenaCenter.x - 5 + i * 10, 0, arenaCenter.z + 2);
    for (const x of [-1.5, 1.5]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 6), whiteFence);
      pole.position.set(x, 0.8, 0);
      jump.add(pole);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.12), new THREE.MeshLambertMaterial({ color: 0xc4553f }));
    rail.position.y = 1.2;
    jump.add(rail);
    root.add(jump);
  }
  sign('ARENA', -58, -32, Math.PI, '#c9b28c');

  // ---------------- koze
  fence(28, -40, 42, -40, whiteFence, 0.9);
  fence(28, -40, 28, -28, whiteFence, 0.9);
  fence(42, -40, 42, -28, whiteFence, 0.9);
  const torGate = fence(28, -28, 42, -28, whiteFence, 0.9, [0.3, 0.55]).gate;
  const goatShelter = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 3), new THREE.MeshLambertMaterial({ color: 0x8a6b45 }));
  goatShelter.position.set(38, 1.2, -37);
  root.add(goatShelter);
  addCollider(38, -37, 4.2, 3.2, 0);
  sign('KOZE', 26, -26, 0.5, '#d9b04a');

  // ---------------- pista 08/26
  // Pista počinje istočno od hangara (prag 26 na x≈80) da ne ulazi u hangar i parkiralište aviona.
  const runwayAngle = 0.17;
  const RWY = { x: 155, z: 36, from: -76, to: 116, half: 6 }; // lokalno po osi piste
  const rwyLen = RWY.to - RWY.from;
  const rwyMid = (RWY.from + RWY.to) / 2;
  const runwayGroup = new THREE.Group();
  runwayGroup.position.set(RWY.x, 0, RWY.z);
  runwayGroup.rotation.y = runwayAngle;
  root.add(runwayGroup);
  const runwayMat = new THREE.MeshLambertMaterial({ color: 0x9aa85e });
  const runway = new THREE.Mesh(new THREE.BoxGeometry(rwyLen, 0.08, RWY.half * 2), runwayMat);
  runway.position.set(rwyMid, 0.03, 0);
  runway.receiveShadow = true;
  runwayGroup.add(runway);
  // pokošene trake
  for (let i = -5; i <= 5; i++) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(rwyLen, 0.7), new THREE.MeshLambertMaterial({ color: i % 2 ? 0x8fa052 : 0xa8b46a }));
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(rwyMid, 0.075, i * 1.05);
    runwayGroup.add(stripe);
  }
  // središnja linija
  for (let x = RWY.from + 14; x <= RWY.to - 10; x += 16) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.45), new THREE.MeshBasicMaterial({ color: 0xf7f2e6 }));
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.09, 0);
    runwayGroup.add(dash);
  }
  // rubni markeri
  for (let x = RWY.from + 2; x <= RWY.to - 2; x += 14) {
    for (const z of [-5.8, 5.8]) {
      const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 6), new THREE.MeshLambertMaterial({ color: 0xf7f2e6 }));
      marker.position.set(x, 0.22, z);
      runwayGroup.add(marker);
    }
  }
  // pragovi
  for (const end of [RWY.from + 4, RWY.to - 4]) {
    for (let i = 0; i < 4; i++) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 8), new THREE.MeshBasicMaterial({ color: 0xf7f2e6 }));
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(end, 0.09, -4 + i * 2.6);
      runwayGroup.add(stripe);
    }
  }
  // vjetrokaz (uz parkiralište aviona)
  const sockPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5, 6), new THREE.MeshLambertMaterial({ color: 0x8a8a8a }));
  sockPole.position.set(42, 2.5, 53);
  root.add(sockPole);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3, 8, 1, true), new THREE.MeshLambertMaterial({ color: 0xff7a3d, side: THREE.DoubleSide }));
  sock.rotation.z = -Math.PI / 2;
  sock.position.set(44.3, 4.6, 53);
  root.add(sock);
  addCircle(42, 53, 0.25, 5);
  updaters.push((dt, t) => {
    sock.rotation.y = Math.sin(t * 1.5) * 0.2;
  });
  sign('PISTA 08/26 · 685 m', 86, 58, 0.17, '#8fbf5a');

  // ---------------- hangar (otvorena vrata prema pisti) i avioni
  const HANGAR = { x: 57, z: 66, w: 24, d: 14, h: 6, door: 14 };
  {
    const hx = HANGAR.x;
    const hz = HANGAR.z;
    const hw = HANGAR.w / 2;
    const hd = HANGAR.d / 2;
    const hh = HANGAR.h;
    const dw = HANGAR.door / 2;
    const wallMat = new THREE.MeshLambertMaterial({ color: 0xc9c4b8 });
    const trimMat = new THREE.MeshLambertMaterial({ color: 0x3f6f8f });
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x6d7780, side: THREE.DoubleSide });
    const g = new THREE.Group();
    g.position.set(hx, 0, hz);
    root.add(g);
    const box = (w, h, d, x, y, z, m = wallMat) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);
      return mesh;
    };
    const t = 0.4;
    box(t, hh, HANGAR.d, -hw, hh / 2, 0); // lijevi zid
    box(t, hh, HANGAR.d, hw, hh / 2, 0); // desni zid
    box(HANGAR.w, hh, t, 0, hh / 2, hd); // stražnji zid
    const stub = hw - dw;
    box(stub, hh, t, -hw + stub / 2, hh / 2, -hd); // prednji zid lijevo od vrata
    box(stub, hh, t, hw - stub / 2, hh / 2, -hd); // prednji zid desno od vrata
    box(HANGAR.door, 1.3, t, 0, hh - 0.65, -hd, trimMat); // greda iznad vrata
    // klizna vrata, razmaknuta ispred zidova
    for (const s of [-1, 1]) {
      const panel = box(stub - 0.4, hh - 1.4, 0.16, s * (hw - stub / 2), (hh - 1.4) / 2, -hd - 0.3, trimMat);
      for (let i = 0; i < 6; i++) box(0.06, hh - 1.5, 0.05, panel.position.x - stub / 2 + 0.6 + i * (stub - 1.2) / 5, (hh - 1.4) / 2, -hd - 0.4, wallMat);
    }
    // bačvasti krov
    const arch = new THREE.CylinderGeometry(hw + 0.4, hw + 0.4, HANGAR.d + 1, 28, 1, true, -Math.PI / 2, Math.PI);
    const roof = new THREE.Mesh(arch, roofMat);
    roof.rotation.x = -Math.PI / 2;
    roof.scale.set(1, 1, 0.3);
    roof.position.y = hh;
    roof.castShadow = true;
    g.add(roof);
    for (const s of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.CircleGeometry(hw + 0.4, 28, 0, Math.PI), wallMat);
      cap.scale.set(1, 0.3, 1);
      cap.position.set(0, hh, s * (hd + 0.02));
      if (s < 0) cap.rotation.y = Math.PI;
      g.add(cap);
    }
    // natpis HANGAR na pročelju
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3f6f8f';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#f7efe2';
    ctx.font = '900 70px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✈ HANGAR', 256, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3), new THREE.MeshBasicMaterial({ map: tex }));
    label.rotation.y = Math.PI;
    label.position.set(0, hh - 0.65, -hd - 0.22);
    g.add(label);
    // pod i radni stol unutra
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(HANGAR.w - 0.6, HANGAR.d - 0.6), new THREE.MeshLambertMaterial({ color: 0x8c8a84 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.05;
    floor.receiveShadow = true;
    g.add(floor);
    box(3.2, 0.9, 1.1, hw - 2.2, 0.45, hd - 1.0, darkWood);
    box(0.6, 0.5, 0.4, hw - 2.8, 1.15, hd - 1.0, new THREE.MeshLambertMaterial({ color: 0xc4553f }));
    // sudari: zidovi, a kroz vrata se ulazi
    addSegment(hx - hw, hz - hd, hx - hw, hz + hd, t + 0.1, hh);
    addSegment(hx + hw, hz - hd, hx + hw, hz + hd, t + 0.1, hh);
    addSegment(hx - hw, hz + hd, hx + hw, hz + hd, t + 0.1, hh);
    addSegment(hx - hw, hz - hd, hx - dw, hz - hd, 0.9, hh);
    addSegment(hx + dw, hz - hd, hx + hw, hz - hd, 0.9, hh);
    addCollider(hx + hw - 2.2, hz + hd - 1.0, 3.2, 1.1, 0, 1.0);
  }
  // šljunčano parkiralište ispred hangara i rulna staza do praga piste
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(30, 17), new THREE.MeshLambertMaterial({ map: gravel.clone() }));
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(58, 0.04, 50.5);
  apron.receiveShadow = true;
  root.add(apron);
  const taxi = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), new THREE.MeshLambertMaterial({ map: gravel.clone() }));
  taxi.rotation.x = -Math.PI / 2;
  taxi.position.set(78, 0.035, 49.5);
  root.add(taxi);

  // Avioni: sudar je samo trup (uska kutija uz os aviona), ispod krila i oko repa pas prolazi.
  const planes = [];
  function parkPlane(x, z, ry, color, accent, opts = {}) {
    const p = createPlane(color, accent, opts);
    p.position.set(x, 0, z);
    p.rotation.y = ry;
    root.add(p);
    const mid = (PLANE_SIZE.nose + PLANE_SIZE.tail) / 2;
    const len = PLANE_SIZE.nose - PLANE_SIZE.tail;
    const cx = x + Math.cos(ry) * mid;
    const cz = z - Math.sin(ry) * mid;
    addCollider(cx, cz, len, PLANE_SIZE.body, ry, 2.2);
    planes.push(p);
    return p;
  }
  parkPlane(51, 50, Math.PI / 2 + 0.15, 0xf4f4f2, 0xc4553f); // bijeli, nosom prema pisti
  parkPlane(71, 50, Math.PI / 2 - 0.35, 0xd94b4b, 0xf4f4f2, { spin: 1.5 }); // crveni, Luka ga zagrijava
  parkPlane(HANGAR.x, HANGAR.z + 1, Math.PI / 2, 0xf2c14e, 0x2f5d8a); // žuti u hangaru
  updaters.push((dt, t) => {
    for (const p of planes) p.userData.update?.(dt, t);
  });
  const fuel = new THREE.Group();
  fuel.position.set(74, 0, 58);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.2, 10), new THREE.MeshLambertMaterial({ color: 0xd9b04a }));
  tank.position.y = 1.1;
  fuel.add(tank);
  const pump = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 0.4), new THREE.MeshLambertMaterial({ color: 0x3a3a3a }));
  pump.position.set(1.6, 0.6, 0);
  fuel.add(pump);
  root.add(fuel);
  addCollider(74, 58, 3.4, 2.2, 0, 2.3);

  // ---------------- drveće i polja
  for (let i = 0; i < 26; i++) {
    const x = -90 + Math.random() * 140;
    const z = -85 + Math.random() * 40;
    if (Math.abs(x + 20) < 25 && Math.abs(z) < 25) continue;
    if (blizuStvari('ramarin', x, z)) continue;
    tree(x, z, 0.8 + Math.random() * 0.5, Math.random() > 0.7 ? 'willow' : 'poplar');
  }
  for (let i = 0; i < 10; i++) {
    const z = 76 + Math.random() * 6;
    if (!blizuStvari('ramarin', -80 + i * 14, z)) tree(-80 + i * 14, z, 1 + Math.random() * 0.4, 'poplar');
  }
  for (let i = 0; i < 12; i++) {
    const x = 210 + Math.random() * 60;
    const z = -40 + Math.random() * 60;
    if (!blizuStvari('ramarin', x, z)) tree(x, z, 0.8 + Math.random() * 0.4, Math.random() > 0.6 ? 'willow' : 'poplar');
  }
  // daleka brda (Dilj)
  // iza sjeverne granice (z = -90): prije su sezala i do 45 m u kraj, pa su Mato i pas stajali u brdu
  const brdoGeo = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const brdoMat = [new THREE.MeshLambertMaterial({ color: 0x5f8a3c }), new THREE.MeshLambertMaterial({ color: 0x4f7a38 })];
  for (let i = 0; i < 9; i++) {
    const hill = new THREE.Mesh(brdoGeo, brdoMat[i % 2]);
    hill.scale.set(30 + Math.random() * 30, 10 + Math.random() * 12, 25 + Math.random() * 20);
    hill.position.set(-80 + i * 45, -0.5, -94 - hill.scale.z - Math.random() * 10);
    hill.name = 'brdo';
    root.add(hill);
  }
  // poljske ograde
  fence(-90, 40, -40, 40, new THREE.MeshLambertMaterial({ color: 0x8a6b45 }), 0.9, [0.5, 0.6]);

  // ---------------- pomoćne
  const bounds = { minX: -100, maxX: 290, minZ: -90, maxZ: 92 };
  const LAKE = { x: 8, z: 42, r: 14.2 };

  function groundHeight() {
    return 0;
  }
  function isWater(x, z) {
    return Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r;
  }
  function zoneAt(x, z) {
    for (const zone of RAMARIN_ZONES) {
      const [x1, z1, x2, z2] = zone.rect;
      if (x >= x1 && x <= x2 && z >= z1 && z <= z2) return zone;
    }
    return RAMARIN_ZONES[RAMARIN_ZONES.length - 1];
  }
  function update(dt, t) {
    for (const fn of updaters) fn(dt, t);
    for (const w of windTrees) {
      w.g.rotation.z = Math.sin(t * 0.7 + w.phase) * 0.012;
    }
  }

  return attachPhysics({
    id: 'ramarin',
    root,
    colliders,
    golf,
    // vrata tora i točka unutra prema kojoj koze skreću
    goatGate: torGate && { x: torGate.x, z: torGate.z, inX: torGate.x, inZ: torGate.z - 5, width: torGate.width },
    roads: [
      { x: -52, z: 55, w: 8, d: 30, kind: 'road' },
      { x: -20, z: 14, w: 45, d: 7, kind: 'road' },
      { x: 155 + Math.cos(0.17) * 20, z: 36 - Math.sin(0.17) * 20, w: 192, d: 12, rot: 0.17, kind: 'runway' },
    ],
    // bez trave, kopanja i izgubljenih stvari: parkiralište aviona, rulna staza i hangar
    noDig: [{ x: 58, z: 50.5, w: 30, d: 17 }, { x: 78, z: 49.5, w: 12, d: 8 }, { x: 57, z: 66, w: 24, d: 14 }],
    groundHeight,
    isWater,
    zoneAt,
    zones: RAMARIN_ZONES,
    update,
    spawn: RAMARIN_SPAWN,
    bounds,
    fog: { color: 0xe4e4d4, near: 150, far: 430 },
    waterY: -0.35,
    swimYAt: (x, z) => (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r ? 0.16 : -0.45),
    waterSurfaceAt: (x, z) => (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r ? 0.06 : -0.35),
    map: {
      water: [],
      ponds: [{ x: LAKE.x, z: LAKE.z, r: LAKE.r }],
    },
    isMud: () => false,
    name: 'Ramarin',
  });
}
