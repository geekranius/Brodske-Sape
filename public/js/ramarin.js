// Ranč Ramarin — restoran, jezero, staje, arena, sportski tereni i travnata pista 08/26.
import * as THREE from 'three';
import { RAMARIN_ZONES, RAMARIN_SPAWN } from './content.js';
import { createPlane } from './models.js';
import { boxCollider, circleCollider, segmentCollider, attachPhysics } from './physics.js';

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

function waterTexture() {
  return canvasTex(128, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, '#3f7d80');
    g.addColorStop(1, '#5a9a94');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) {
      ctx.strokeStyle = 'rgba(210,240,230,0.12)';
      const y = Math.random() * s;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x < s; x += 6) ctx.lineTo(x, y + Math.sin(x / 8 + i) * 2);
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
    for (let i = 0; i < cols; i++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.08), new THREE.MeshLambertMaterial({ color: 0x4a6d7a }));
      win.position.set(-w / 2 + (i + 0.5) * (w / cols), h * 0.62, d / 2 + 0.04);
      g.add(win);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 0.12), new THREE.MeshLambertMaterial({ color: 0x3a2a1c }));
    door.position.set(0, 1.15, d / 2 + 0.05);
    g.add(door);
    root.add(g);
    addCollider(x, z, w, d, rot);
    return g;
  }

  function fence(x1, z1, x2, z2, colorMat = whiteFence, height = 1.1, gap = null) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const segments = Math.max(1, Math.round(len / 2.4));
    const angle = Math.atan2(dx, dz);
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      if (gap && t > gap[0] && t < gap[1]) continue;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.13, height, 0.13), colorMat);
      post.position.set(x1 + dx * t, height / 2, z1 + dz * t);
      post.castShadow = true;
      root.add(post);
    }
    for (const h of [height * 0.4, height * 0.85]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, len), colorMat);
      rail.position.set(x1 + dx / 2, h, z1 + dz / 2);
      rail.rotation.y = angle;
      root.add(rail);
    }
    // tanka ograda točno po liniji; može se preskočiti
    const seg = (a, b) => addSegment(x1 + dx * a, z1 + dz * a, x1 + dx * b, z1 + dz * b, 0.26, height, { kind: 'fence' });
    if (!gap) seg(0, 1);
    else {
      if (gap[0] > 0.02) seg(0, gap[0]);
      if (gap[1] < 0.98) seg(gap[1], 1);
    }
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
    ctx.fillText(text, 256, 68);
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
  const lakeTex = waterTexture();
  lakeTex.repeat.set(6, 6);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(15, 32), new THREE.MeshLambertMaterial({ map: lakeTex, color: 0xcdeee6, transparent: true, opacity: 0.95 }));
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
  // mini golf: zelene staze s rubom, rupom i zastavicom s brojem
  const golfGreen = new THREE.MeshLambertMaterial({ color: 0x5c9a52 });
  const golfEdge = new THREE.MeshLambertMaterial({ color: 0xd9cdb4 });
  const golfHole = new THREE.MeshBasicMaterial({ color: 0x1d1a16 });
  const golfPole = new THREE.MeshLambertMaterial({ color: 0xf2f2f2 });
  const golfFlags = [0xd94f3d, 0xf2b33d, 0x3f8fd9, 0x7ac77d];
  for (let i = 0; i < 4; i++) {
    const gx = 28 + i * 6;
    const gz = -16;
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.12, 24), golfEdge);
    edge.position.set(gx, 0.06, gz);
    edge.receiveShadow = true;
    root.add(edge);
    const green = new THREE.Mesh(new THREE.CircleGeometry(2, 24), golfGreen);
    green.rotation.x = -Math.PI / 2;
    green.position.set(gx, 0.125, gz);
    green.receiveShadow = true;
    root.add(green);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), golfHole);
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(gx + 0.8, 0.13, gz - 0.4);
    root.add(hole);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), golfPole);
    pole.position.set(gx + 0.8, 0.85, gz - 0.4);
    pole.castShadow = true;
    root.add(pole);
    const cloth = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.36, 0), new THREE.Vector3(0.55, -0.18, 0),
    ]), new THREE.MeshLambertMaterial({ color: golfFlags[i], side: THREE.DoubleSide }));
    cloth.geometry.computeVertexNormals();
    cloth.position.set(gx + 0.83, 1.58, gz - 0.4);
    root.add(cloth);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), golfPole);
    ball.position.set(gx - 1.1, 0.2, gz + 0.6);
    root.add(ball);
  }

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
  fence(28, -28, 42, -28, whiteFence, 0.9, [0.3, 0.55]);
  const goatShelter = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 3), new THREE.MeshLambertMaterial({ color: 0x8a6b45 }));
  goatShelter.position.set(38, 1.2, -37);
  root.add(goatShelter);
  sign('KOZE', 26, -26, 0.5, '#d9b04a');

  // ---------------- pista 08/26
  const runwayAngle = 0.17;
  const runwayGroup = new THREE.Group();
  runwayGroup.position.set(155, 0, 36);
  runwayGroup.rotation.y = runwayAngle;
  root.add(runwayGroup);
  const runwayMat = new THREE.MeshLambertMaterial({ color: 0x9aa85e });
  const runway = new THREE.Mesh(new THREE.BoxGeometry(233, 0.08, 12), runwayMat);
  runway.position.y = 0.03;
  runway.receiveShadow = true;
  runwayGroup.add(runway);
  // pokošene trake
  for (let i = -5; i <= 5; i++) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(233, 0.7), new THREE.MeshLambertMaterial({ color: i % 2 ? 0x8fa052 : 0xa8b46a }));
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(0, 0.075, i * 1.05);
    runwayGroup.add(stripe);
  }
  // središnja linija
  for (let x = -108; x <= 108; x += 16) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.45), new THREE.MeshBasicMaterial({ color: 0xf7f2e6 }));
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.09, 0);
    runwayGroup.add(dash);
  }
  // rubni markeri
  for (let x = -110; x <= 110; x += 14) {
    for (const z of [-5.8, 5.8]) {
      const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 6), new THREE.MeshLambertMaterial({ color: 0xf7f2e6 }));
      marker.position.set(x, 0.22, z);
      runwayGroup.add(marker);
    }
  }
  // threshold stripes
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 8), new THREE.MeshBasicMaterial({ color: 0xf7f2e6 }));
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(side * 112, 0.09, -4 + i * 2.6);
      runwayGroup.add(stripe);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const marker = new THREE.Mesh(new THREE.CircleGeometry(0.5, 8), new THREE.MeshBasicMaterial({ color: 0xf7f2e6 }));
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(0, 0.08, i * 1.6);
    runwayGroup.add(marker);
  }
  // vjetrokaz
  const sockPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5, 6), new THREE.MeshLambertMaterial({ color: 0x8a8a8a }));
  sockPole.position.set(44, 2.5, 52);
  root.add(sockPole);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3, 8, 1, true), new THREE.MeshLambertMaterial({ color: 0xff7a3d, side: THREE.DoubleSide }));
  sock.rotation.z = -Math.PI / 2;
  sock.position.set(46.3, 4.6, 52);
  root.add(sock);
  updaters.push((dt, t) => {
    sock.rotation.y = Math.sin(t * 1.5) * 0.2;
  });
  sign('PISTA 08/26 · 685 m', 42, 48, 0.3, '#8fbf5a');

  // hangar i avioni
  building(56, 62, 24, 14, 7, 0xb8b0a0, 0x5a6068, 0, 4);
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(26, 18), new THREE.MeshLambertMaterial({ map: gravel.clone() }));
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(62, 0.04, 49);
  root.add(apron);
  const plane1 = createPlane(0xf2f2f2);
  plane1.position.set(58, 0, 47);
  plane1.rotation.y = -0.2;
  root.add(plane1);
  const plane2 = createPlane(0xd94b4b);
  plane2.position.set(68, 0, 49);
  plane2.rotation.y = 0.4;
  plane2.scale.setScalar(0.92);
  root.add(plane2);
  addCollider(58, 47, 8, 8);
  addCollider(68, 49, 8, 8);
  updaters.push((dt, t) => {
    plane1.userData.update?.(dt, t);
    plane2.userData.update?.(dt, t);
  });
  sign('HANGAR', 56, 54, 0, '#8fb6cf');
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
    tree(x, z, 0.8 + Math.random() * 0.5, Math.random() > 0.7 ? 'willow' : 'poplar');
  }
  for (let i = 0; i < 10; i++) {
    tree(-80 + i * 14, 76 + Math.random() * 6, 1 + Math.random() * 0.4, 'poplar');
  }
  for (let i = 0; i < 12; i++) {
    tree(210 + Math.random() * 60, -40 + Math.random() * 60, 0.8 + Math.random() * 0.4, Math.random() > 0.6 ? 'willow' : 'poplar');
  }
  // daleka brda (Dilj)
  for (let i = 0; i < 9; i++) {
    const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x4a6b3a, flatShading: true }));
    hill.scale.set(30 + Math.random() * 30, 10 + Math.random() * 12, 25 + Math.random() * 20);
    hill.position.set(-80 + i * 45, 1, -90 - Math.random() * 20);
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
    lakeTex.offset.x = (lakeTex.offset.x + dt * 0.004) % 1;
    for (const fn of updaters) fn(dt, t);
    for (const w of windTrees) {
      w.g.rotation.z = Math.sin(t * 0.7 + w.phase) * 0.012;
    }
  }

  return attachPhysics({
    id: 'ramarin',
    root,
    colliders,
    roads: [
      { x: -52, z: 55, w: 8, d: 30, kind: 'road' },
      { x: -20, z: 14, w: 45, d: 7, kind: 'road' },
      { x: 155, z: 36, w: 233, d: 12, kind: 'runway' },
    ],
    groundHeight,
    isWater,
    zoneAt,
    zones: RAMARIN_ZONES,
    update,
    spawn: RAMARIN_SPAWN,
    bounds,
    fog: { color: 0xf0d2ad, near: 150, far: 430 },
    waterY: -0.35,
    swimYAt: (x, z) => (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r ? 0.16 : -0.45),
    map: {
      water: [],
      ponds: [{ x: LAKE.x, z: LAKE.z, r: LAKE.r }],
    },
    isMud: () => false,
    name: 'Ramarin',
  });
}
