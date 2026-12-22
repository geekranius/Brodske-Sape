// Poloj — drugi svijet: močvarno pristanište, selo, mlin, toranj i vrbova šuma.
import * as THREE from 'three';
import { POLOJ_ZONES, POLOJ_SPAWN } from './content.js';
import { boxCollider, circleCollider, segmentCollider, attachPhysics } from './physics.js';
import { makeWaterMaterial } from './water.js';
import { blizuStvari } from './razmak.js';

function makeCanvas(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function marshTexture() {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#617a45';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const v = Math.random();
      ctx.fillStyle = v > 0.55 ? 'rgba(120,140,80,0.35)' : 'rgba(70,88,50,0.4)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2 + Math.random() * 3);
    }
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = 'rgba(150,160,100,0.12)';
      ctx.beginPath();
      ctx.moveTo(Math.random() * s, Math.random() * s);
      ctx.lineTo(Math.random() * s, Math.random() * s);
      ctx.stroke();
    }
  });
}

function mudTexture() {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#5a4a35';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i++) {
      const v = Math.random();
      ctx.fillStyle = v > 0.5 ? 'rgba(110,92,62,0.45)' : 'rgba(60,48,34,0.5)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 3 + Math.random() * 4, 2 + Math.random() * 3);
    }
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = 'rgba(40,34,24,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 8 + Math.random() * 20, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
}

function woodTexture() {
  return makeCanvas(128, (ctx, s) => {
    ctx.fillStyle = '#7a5c3d';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      ctx.fillStyle = `rgba(${90 + Math.random() * 30},${65 + Math.random() * 20},${40 + Math.random() * 15},0.6)`;
      ctx.fillRect(0, y + 1, s, 14);
      ctx.strokeStyle = 'rgba(45,32,20,0.6)';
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
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createPolojWorld(scene) {
  const root = new THREE.Group();
  root.name = 'polojWorld';
  scene.add(root);
  const colliders = [];
  const slowZones = [{ x1: 26, z1: -40, x2: 62, z2: 4 }];
  const updaters = [];
  const windTrees = [];

  const addCollider = (cx, cz, w, d, rotY = 0, h = 6, opts = {}) => colliders.push(boxCollider(cx, cz, w, d, rotY, h, opts));
  const addCircle = (cx, cz, r, h = 6, opts = {}) => colliders.push(circleCollider(cx, cz, r, h, opts));

  const grassTex = marshTexture();
  grassTex.repeat.set(36, 34.5);
  // tlo završava na obali (z = 72): dalje je Sava, u kojoj pas pliva
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(230, 182), new THREE.MeshLambertMaterial({ map: grassTex }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -19);
  ground.receiveShadow = true;
  ground.name = 'polojGround';
  root.add(ground);

  const mudTex = mudTexture();
  const mud = new THREE.Mesh(new THREE.PlaneGeometry(38, 46), new THREE.MeshLambertMaterial({ map: (() => { const t = mudTex.clone(); t.repeat.set(7, 8); return t; })() }));
  mud.rotation.x = -Math.PI / 2;
  mud.position.set(44, 0.03, -18);
  mud.receiveShadow = true;
  root.add(mud);

  const woodTex = woodTexture();
  const woodMat = new THREE.MeshLambertMaterial({ map: woodTex });
  const darkWood = new THREE.MeshLambertMaterial({ color: 0x5a432c });

  function box(w, h, d, color, x, y, z, opts = {}) {
    const m = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.rotation.y = opts.rotY || 0;
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }

  // ---------------- voda
  const obala = box(230, 1.2, 0.3, 0x6b5a3c, 0, -0.62, 71.86, { castShadow: false });
  obala.userData.razmakIgnore = true;
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 120),
    makeWaterMaterial({ shore: { kind: 'band', axis: 'z', lines: [71.5] }, shallow: 0x4a9088, deep: 0x2a6068, flow: [0.4, 0.05], opacity: 0.95 })
  );
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, -0.7, 132);
  river.receiveShadow = true;
  root.add(river);

  function pond(x, z, r) {
    const water = new THREE.Mesh(new THREE.CircleGeometry(r, 26), makeWaterMaterial({ shore: { kind: 'circle', x, z, r: r - 0.4 }, shallow: 0x55968a, deep: 0x2f6a6a, flow: [0.05, 0.03], scale: 1.6, opacity: 0.94 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(x, 0.055, z);
    root.add(water);
    const rim = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.8, 26), new THREE.MeshLambertMaterial({ color: 0x6b5a3f }));
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(x, 0.08, z);
    root.add(rim);
  }
  pond(-24, -56, 7);
  pond(-74, 32, 9);

  // ---------------- pristanište
  const dockPlanks = new THREE.Mesh(new THREE.BoxGeometry(9, 0.35, 21), woodMat);
  dockPlanks.position.set(0, 0.18, 60.5);
  dockPlanks.receiveShadow = true;
  dockPlanks.castShadow = true;
  root.add(dockPlanks);
  for (let z = 52; z <= 70; z += 3) {
    for (const x of [-4.2, 4.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.8, 7), darkWood);
      post.position.set(x, -0.4, z);
      root.add(post);
    }
  }
  const boat = new THREE.Group();
  boat.position.set(0, -0.15, 75);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.7, 7), new THREE.MeshLambertMaterial({ color: 0x6b4a30 }));
  hull.position.y = 0.2;
  boat.add(hull);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 6.2), new THREE.MeshLambertMaterial({ color: 0x8a6b45 }));
  inner.position.y = 0.55;
  boat.add(inner);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5, 7), darkWood);
  mast.position.set(0, 2.8, -0.6);
  boat.add(mast);
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.6), new THREE.MeshLambertMaterial({ color: 0xf0e6d2, side: THREE.DoubleSide }));
  sail.position.set(0, 3.2, 0.4);
  boat.add(sail);
  root.add(boat);
  updaters.push((dt, t) => {
    boat.position.y = -0.15 + Math.sin(t * 0.8) * 0.06;
    boat.rotation.z = Math.sin(t * 0.6) * 0.015;
  });

  // ---------------- kuće
  // popis za prava pročelja na visokoj i ultra grafici (procelja.js)
  const kuce = (root.userData.kuce = []);
  function cabin(x, z, w, d, h, rotY = 0, wall = 0x8a6b48, roof = 0x6b3f2c) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ map: woodTex }));
    walls.position.y = h / 2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);
    const rf = gableRoof(w + 1, d + 1, Math.min(2.6, d * 0.3), roof);
    rf.position.y = h;
    g.add(rf);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2, 0.12), new THREE.MeshLambertMaterial({ color: 0x3a2a1c }));
    door.position.set(0, 1, d / 2 + 0.03);
    g.add(door);
    const skrij = [door];
    for (const dx of [-w * 0.3, w * 0.3]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1, 0.9, 0.08), new THREE.MeshLambertMaterial({ color: 0x455f5c, emissive: 0x2a1a08, emissiveIntensity: 0.2 }));
      win.position.set(dx, h * 0.62, d / 2 + 0.03);
      g.add(win);
      skrij.push(win);
    }
    kuce.push({ x, z, w, d, h, rotY, cols: Math.floor(w / 3.2), door: true, roofH: Math.min(2.6, d * 0.3), krov: roof, prep: 1, stil: 'drvo', skrij });
    root.add(g);
    addCollider(x, z, w, d, rotY);
    return g;
  }

  cabin(-24, 14, 12, 10, 4.6, 0, 0x8a6b48, 0x6b3f2c);
  cabin(8, 10, 14, 10, 5, 0.05, 0x936f4a, 0x5c3526);
  cabin(26, 24, 12, 10, 4.4, -0.1, 0x7d5c3d, 0x70402c);
  cabin(-8, 34, 10, 8, 4, 0.15, 0x8f6b46, 0x623a29);
  cabin(-12, 44, 8, 6, 3.4, 0, 0x7d5c3d, 0x6b3f2c);

  // pet shop
  const shop = cabin(12, 22, 11, 8, 4.6, 0, 0x9a7a52, 0x8a4a30);
  const shopCanvas = document.createElement('canvas');
  shopCanvas.width = 512;
  shopCanvas.height = 128;
  const sctx = shopCanvas.getContext('2d');
  sctx.fillStyle = '#2a2118';
  sctx.fillRect(0, 0, 512, 128);
  sctx.strokeStyle = '#ffce7a';
  sctx.lineWidth = 5;
  sctx.strokeRect(4, 4, 504, 120);
  sctx.fillStyle = '#ffce7a';
  sctx.font = '900 46px "Segoe UI", system-ui, sans-serif';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.fillText('PET SHOP CICO', 256, 68);
  const shopTex = new THREE.CanvasTexture(shopCanvas);
  shopTex.colorSpace = THREE.SRGBColorSpace;
  const shopSign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshLambertMaterial({ map: shopTex }));
  shopSign.position.set(12, 4.9, 26.1);
  root.add(shopSign);
  // ograda i dvorište trgovine
  for (let i = 0; i < 5; i++) {
    box(0.12, 0.9, 0.12, 0x6b5236, 18 + i * 1.4, 0.45, 28);
  }

  // ---------------- mlin
  const mill = new THREE.Group();
  mill.position.set(-22, 0, -46);
  const millBody = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 9), new THREE.MeshLambertMaterial({ map: woodTex }));
  millBody.position.y = 3.5;
  millBody.castShadow = true;
  mill.add(millBody);
  const millRoof = gableRoof(13, 10, 3, 0x5c3526);
  millRoof.position.y = 7;
  mill.add(millRoof);
  const wheel = new THREE.Group();
  wheel.position.set(-7.2, 2.6, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 1.2), new THREE.MeshLambertMaterial({ color: 0x6b4a30 }));
    paddle.position.set(0, Math.cos(a) * 1.5, Math.sin(a) * 1.5);
    paddle.rotation.x = a;
    wheel.add(paddle);
  }
  const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.16, 6, 16), darkWood);
  wheelRing.rotation.y = Math.PI / 2;
  wheel.add(wheelRing);
  mill.add(wheel);
  root.add(mill);
  addCollider(-22, -46, 12, 9);
  updaters.push((dt) => { wheel.rotation.x += dt * 0.45; });

  // ---------------- toranj
  const tower = new THREE.Group();
  tower.position.set(52, 0, 30);
  const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4, 3, 10), new THREE.MeshLambertMaterial({ color: 0x7a6a52 }));
  towerBase.position.y = 1.5;
  towerBase.castShadow = true;
  tower.add(towerBase);
  const towerWood = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.1, 7, 8), new THREE.MeshLambertMaterial({ map: woodTex }));
  towerWood.position.y = 6.5;
  towerWood.castShadow = true;
  tower.add(towerWood);
  const towerTop = new THREE.Mesh(new THREE.ConeGeometry(4.2, 3, 8), new THREE.MeshLambertMaterial({ color: 0x5c4030 }));
  towerTop.position.y = 11.5;
  tower.add(towerTop);
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 6), darkWood);
  flagPole.position.y = 14.5;
  tower.add(flagPole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.2), new THREE.MeshLambertMaterial({ color: 0xc4553f, side: THREE.DoubleSide }));
  flag.position.set(1.1, 15.5, 0);
  tower.add(flag);
  root.add(tower);
  addCollider(52, 30, 7, 7);
  updaters.push((dt, t) => { flag.rotation.y = Math.sin(t * 1.3) * 0.3; });

  // ---------------- drveće (vrbe)
  function willow(x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.42 * scale, 3.4 * scale, 7), new THREE.MeshLambertMaterial({ color: 0x5a4630 }));
    trunk.position.y = 1.7 * scale;
    trunk.castShadow = true;
    g.add(trunk);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const droop = new THREE.Mesh(new THREE.ConeGeometry((1.4 - i * 0.1) * scale, 4.2 * scale, 6), new THREE.MeshLambertMaterial({ color: [0x4f7436, 0x5d8540, 0x456b31][i % 3] }));
      droop.position.set(Math.cos(a) * 0.9 * scale, (3.4 + (i % 2) * 0.5) * scale, Math.sin(a) * 0.9 * scale);
      droop.rotation.z = Math.cos(a) * 0.35;
      droop.rotation.x = Math.sin(a) * 0.35;
      droop.name = 'vrba';
      droop.castShadow = true;
      g.add(droop);
    }
    root.add(g);
    windTrees.push({ g, phase: Math.random() * 6 });
    if (scale > 0.9) addCircle(x, z, 0.42 * scale, 6);
  }
  for (let i = 0; i < 12; i++) {
    const x = -76 + Math.random() * 34;
    const z = -34 + Math.random() * 34;
    if (!blizuStvari('poloj', x, z, 4)) willow(x, z, 0.9 + Math.random() * 0.4); // ne preko Sove, škrinje ni dijela zmaja
  }
  for (const [x, z] of [[-36, 30], [-46, 44], [32, -4], [20, -26], [62, 44], [70, 8], [-52, -42]]) willow(x, z, 0.85 + Math.random() * 0.3);
  willow(4, -18, 1.1);
  willow(-66, -2, 1.2);

  // ---------------- trstika
  function reeds(x, z, n = 8) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    for (let i = 0; i < n; i++) {
      const h = 0.7 + Math.random() * 0.9;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, h, 4), new THREE.MeshLambertMaterial({ color: 0x5d7a3a }));
      stem.position.set((Math.random() - 0.5) * 1.8, h / 2, (Math.random() - 0.5) * 1.8);
      stem.userData.razmakIgnore = true; // tanka stabljika ništa ne skriva
      g.add(stem);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 5), new THREE.MeshLambertMaterial({ color: 0x6b4a2f }));
      head.position.set(stem.position.x, h + 0.08, stem.position.z);
      g.add(head);
    }
    root.add(g);
  }
  for (const [x, z] of [[-60, 4], [-46, -2], [-68, -24], [-40, -30], [30, -38], [58, -34], [36, 2], [-80, 20], [-72, 44], [26, 50], [-28, -58], [-18, -52]]) {
    reeds(x, z, 12);
  }

  // ---------------- staze
  const pathTex = new THREE.MeshLambertMaterial({ color: 0x8a7655 });
  function path(w, d, x, z, rot = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pathTex);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = rot;
    m.position.set(x, 0.02, z);
    m.receiveShadow = true;
    root.add(m);
  }
  path(6, 46, 0, 38);
  path(6, 30, 12, 34);
  path(20, 5, 22, 30);
  path(5, 30, -14, 24);
  path(5, 20, 50, 34);
  path(26, 5, 38, 8);
  path(5, 30, -22, -22);

  // ---------------- sitnice
  function barrel(x, z) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 1.1, 10), new THREE.MeshLambertMaterial({ color: 0x6b4a30 }));
    b.position.set(x, 0.55, z);
    b.castShadow = true;
    root.add(b);
    addCircle(x, z, 0.5, 1.1, { top: true });
  }
  barrel(6, 55);
  barrel(-8, 52);
  barrel(18, 24);
  barrel(-30, 18);

  function crate(x, z, s = 1) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshLambertMaterial({ color: 0x8a6b45 }));
    c.position.set(x, s / 2, z);
    c.rotation.y = Math.random();
    c.castShadow = true;
    root.add(c);
    addCollider(x, z, s, s, c.rotation.y, s, { top: true });
  }
  crate(21, 18, 1.2);
  crate(22.4, 19, 0.9);
  crate(-4, 48, 1.1);

  function lantern(x, z, y = 2.4) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, y, 6), darkWood);
    pole.position.set(x, y / 2, z);
    root.add(pole);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }));
    light.position.set(x, y, z);
    root.add(light);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffce7a, transparent: true, opacity: 0.18, depthWrite: false }));
    halo.position.copy(light.position);
    root.add(halo);
  }
  lantern(-5, 58);
  lantern(5, 58);
  lantern(8, 28);
  lantern(-18, 24);
  lantern(24, 32);
  lantern(48, 26);

  function sign(text, x, z, rotY = 0) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#8fbf5a';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = '#f7efe2';
    ctx.font = '900 46px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 66);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshLambertMaterial({ map: tex }));
    board.position.y = 2.1;
    g.add(board);
    for (const dx of [-1.3, 1.3]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.12), darkWood);
      post.position.set(dx, 1.05, 0);
      g.add(post);
    }
    root.add(g);
  }
  sign('POLOJ', 0, 48);
  sign('PET SHOP', 12, 30);
  sign('MLIN', -22, -38, 0);
  sign('TORANJ', 46, 24, 0.4);
  sign('BLATO', 28, 2, 0.6);

  // ---------------- rasvjeta (koristi zajedničku iz Broda)
  // ---------------- pomoćne funkcije
  const bounds = { minX: -88, maxX: 88, minZ: -68, maxZ: 74 };
  const PONDS = [{ x: -24, z: -56, r: 6.6 }, { x: -74, z: 32, r: 8.6 }];

  function inPond(x, z, p) {
    return Math.hypot(x - p.x, z - p.z) < p.r;
  }

  function groundHeight(x, z) {
    if (x > -4.6 && x < 4.6 && z > 49 && z < 71.5) return 0.36;
    return 0;
  }

  function isWater(x, z) {
    if (z > 71.5) return true;
    for (const p of PONDS) if (inPond(x, z, p)) return true;
    return false;
  }

  function isMud(x, z) {
    return x > 26 && x < 62 && z > -40 && z < 4;
  }

  function isBlocked(x, z) {
    return false;
  }


  function zoneAt(x, z) {
    for (const zone of POLOJ_ZONES) {
      const [x1, z1, x2, z2] = zone.rect;
      if (x >= x1 && x <= x2 && z >= z1 && z <= z2) return zone;
    }
    return POLOJ_ZONES[POLOJ_ZONES.length - 1];
  }

  function update(dt, t) {
    for (const fn of updaters) fn(dt, t);
    for (const w of windTrees) {
      w.g.rotation.z = Math.sin(t * 0.7 + w.phase) * 0.014;
      w.g.rotation.x = Math.cos(t * 0.5 + w.phase) * 0.008;
    }
  }

  return attachPhysics({
    id: 'poloj',
    root,
    colliders,
    roads: [
      { x: 0, z: 38, w: 6, d: 46, kind: 'road' },
      { x: 22, z: 30, w: 20, d: 5, kind: 'road' },
      { x: 12, z: 34, w: 6, d: 30, kind: 'road' },
      { x: -22, z: -22, w: 5, d: 30, kind: 'road' },
    ],
    slowZones,
    groundHeight,
    isWater,
    isMud,
    zoneAt,
    zones: POLOJ_ZONES,
    update,
    spawn: POLOJ_SPAWN,
    bounds,
    fog: { color: 0xbcd3c2, near: 55, far: 240 },
    waterY: -0.7,
    waterSurfaceAt: (x, z) => {
      for (const p of PONDS) if (inPond(x, z, p)) return 0.055;
      return -0.7;
    },
    swimYAt: (x, z) => {
      for (const p of PONDS) if (inPond(x, z, p)) return 0.12;
      return -0.45;
    },
    map: {
      water: [{ x1: -120, z1: 72, x2: 120, z2: 160 }],
      ponds: PONDS.map((p) => ({ x: p.x, z: p.z, r: p.r })),
    },
    isBlockedLoose: isBlocked,
    name: 'Poloj',
  });
}
