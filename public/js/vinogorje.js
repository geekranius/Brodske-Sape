// Brodsko vinogorje — nova regija sjeverno od Broda: vinograd, stara klijet,
// kokošinjac s ograđenim dvorištem, hrastova šuma s tartufima, ribnjak i vidikovac.
import * as THREE from 'three';
import { VINOGORJE_ZONES, VINOGORJE_SPAWN, VINOGORJE_PEN } from './content.js';
import { boxCollider, circleCollider, segmentCollider, attachPhysics } from './physics.js';
import { buildFence } from './fences.js';
import { createTractor } from './models.js';
import { makeWaterMaterial } from './water.js';
import { cvijetGeo, raslinjeMat } from './prizori.js';
import { uzIgraliste } from './krajska-podaci.js';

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

function grassTexture() {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#7d9a4a';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 3200; i++) {
      const v = Math.random();
      ctx.fillStyle = v > 0.6 ? 'rgba(160,180,90,0.35)' : v > 0.3 ? 'rgba(95,120,55,0.35)' : 'rgba(200,190,110,0.18)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2 + Math.random() * 4);
    }
  });
}

function dirtTexture() {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#a3845c';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(130,100,66,0.45)' : 'rgba(196,170,126,0.4)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 3, 2 + Math.random() * 2);
    }
  });
}

function plasterTexture() {
  return makeCanvas(128, (ctx, s) => {
    ctx.fillStyle = '#efe6d4';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = 'rgba(180,165,140,0.18)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 3, 3);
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

// vidikovac: kameno podnožje i rampa
const TOWER = { x: 0, z: -62, hw: 4, hd: 4, h: 3.2 };
const RAMP = { x: 0, hw: 1.3, z1: -58, z2: -48 }; // z1 = gore (uz podnožje), z2 = dolje
const POND = { x: 48, z: -62, r: 10 };

export function createVinogorjeWorld(scene) {
  const root = new THREE.Group();
  root.name = 'vinogorjeWorld';
  scene.add(root);
  const colliders = [];
  const updaters = [];
  const addCollider = (cx, cz, w, d, rotY = 0, h = 6, opts = {}) => colliders.push(boxCollider(cx, cz, w, d, rotY, h, opts));
  const addCircle = (cx, cz, r, h = 6, opts = {}) => colliders.push(circleCollider(cx, cz, r, h, opts));
  const addSegment = (x1, z1, x2, z2, thick, h, opts = {}) => colliders.push(segmentCollider(x1, z1, x2, z2, thick, h, opts));
  const lam = (color) => new THREE.MeshLambertMaterial({ color });

  // ---------------- tlo, putevi i brda u daljini
  const grass = grassTexture();
  grass.repeat.set(40, 40);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), new THREE.MeshLambertMaterial({ map: grass }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);
  const dirt = dirtTexture();
  const roads = [
    { x: 0, z: 14, w: 6, d: 128, kind: 'road' },
    { x: 44, z: 0, w: 88, d: 5, kind: 'road' },
    { x: -46, z: 10, w: 92, d: 5, kind: 'road' },
  ];
  for (const r of roads) {
    const t = dirt.clone();
    t.needsUpdate = true;
    t.repeat.set(r.w / 6, r.d / 6);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), new THREE.MeshLambertMaterial({ map: t }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(r.x, 0.03, r.z);
    m.receiveShadow = true;
    root.add(m);
  }
  const hillMat = lam(0x6f8f45);
  const hillMat2 = lam(0x5f7f3c);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const r = 175 + (i % 3) * 30;
    const h = new THREE.Mesh(new THREE.SphereGeometry(40 + (i % 4) * 12, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? hillMat : hillMat2);
    h.scale.y = 0.35 + (i % 3) * 0.08;
    h.position.set(Math.cos(a) * r, -2, Math.sin(a) * r);
    root.add(h);
  }

  // ---------------- natpisi
  function sign(text, x, z, ry = 0, color = '#a8d06a') {
    const g = new THREE.Group();
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 128;
    const c = cv.getContext('2d');
    c.fillStyle = '#3b2d1f';
    c.fillRect(0, 0, 512, 128);
    c.strokeStyle = '#6b5236';
    c.lineWidth = 8;
    c.strokeRect(4, 4, 504, 120);
    c.fillStyle = color;
    // natpis se smanji da stane na dasku
    let fs = 60;
    c.font = `bold ${fs}px system-ui, sans-serif`;
    while (c.measureText(text).width > 470 && fs > 24) {
      fs -= 2;
      c.font = `bold ${fs}px system-ui, sans-serif`;
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 256, 68);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    // dvije strane daske: natpis se čita s obje strane, nikad zrcalno
    const boardMat = new THREE.MeshLambertMaterial({ map: tex });
    for (const back of [false, true]) {
      const board = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), boardMat);
      board.position.set(0, 1.7, back ? -0.012 : 0.012);
      if (back) board.rotation.y = Math.PI;
      g.add(board);
    }
    for (const sx of [-1.1, 1.1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.7, 0.1), lam(0x5b4430));
      leg.position.set(sx, 0.85, -0.02);
      g.add(leg);
    }
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    root.add(g);
    addCollider(x, z, 2.4, 0.3, ry, 2.2);
  }

  // ---------------- vinograd: redovi loze (niski, mogu se preskočiti), s prolazom u sredini
  const postMat = lam(0x6b5236);
  const leafMat = lam(0x4f7f34);
  const leafMat2 = lam(0x5d8f3c);
  const grapeMat = new THREE.MeshLambertMaterial({ color: 0x5b2f73, emissive: 0x1a0a22 });
  const postGeo = new THREE.BoxGeometry(0.1, 1.5, 0.1);
  const leafGeo = new THREE.SphereGeometry(0.62, 7, 5);
  const grapeGeo = new THREE.SphereGeometry(0.14, 6, 5);
  const rowZs = [-40, -33, -26, -19, -12, -5, 5, 12, 19, 26, 33];
  const ALLEY_X = 50;
  const vineParts = [];
  for (const z of rowZs) {
    for (const [xa, xb] of [[16, ALLEY_X - 2.2], [ALLEY_X + 2.2, 84]]) {
      for (let x = xa; x <= xb + 0.01; x += 4) vineParts.push({ type: 'post', x, z });
      for (let x = xa + 0.6; x < xb; x += 1.1) vineParts.push({ type: 'leaf', x, z, s: 0.85 + Math.random() * 0.35, alt: Math.random() > 0.5 });
      for (let x = xa + 1; x < xb; x += 1.6 + Math.random()) vineParts.push({ type: 'grape', x, z: z + (Math.random() > 0.5 ? 0.42 : -0.42) });
      addSegment(xa, z, xb, z, 0.75, 1.25, { kind: 'hedge' });
      const wire = new THREE.Mesh(new THREE.BoxGeometry(xb - xa, 0.02, 0.02), lam(0x8a8a8a));
      wire.position.set((xa + xb) / 2, 1.25, z);
      root.add(wire);
    }
  }
  const dummy = new THREE.Object3D();
  function instanced(geo, material, list, fn) {
    const im = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((p, i) => {
      fn(p, dummy);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.castShadow = true;
    im.receiveShadow = true;
    root.add(im);
    return im;
  }
  const posts = vineParts.filter((p) => p.type === 'post');
  instanced(postGeo, postMat, posts, (p, d) => { d.position.set(p.x, 0.75, p.z); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); });
  const leaves = vineParts.filter((p) => p.type === 'leaf');
  instanced(leafGeo, leafMat, leaves.filter((p) => !p.alt), (p, d) => { d.position.set(p.x, 0.95, p.z); d.rotation.set(0, p.x, 0); d.scale.set(p.s, 0.75 * p.s, 0.62); });
  instanced(leafGeo, leafMat2, leaves.filter((p) => p.alt), (p, d) => { d.position.set(p.x, 1.0, p.z); d.rotation.set(0, p.x, 0); d.scale.set(p.s, 0.72 * p.s, 0.6); });
  instanced(grapeGeo, grapeMat, vineParts.filter((p) => p.type === 'grape'), (p, d) => { d.position.set(p.x, 0.68, p.z); d.rotation.set(0, 0, 0); d.scale.set(1, 1.35, 1); });
  sign('VINOGRAD', 12, -2, Math.PI / 2, '#d9a3ff');

  // ---------------- stara klijet
  const klijet = new THREE.Group();
  klijet.position.set(-18, 0, 20);
  const plaster = plasterTexture();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(9, 3.4, 6.5), new THREE.MeshLambertMaterial({ map: plaster }));
  walls.position.y = 1.7;
  walls.castShadow = true;
  walls.receiveShadow = true;
  klijet.add(walls);
  const base = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.7, 6.7), lam(0x8a7a66));
  base.position.y = 0.35;
  klijet.add(base);
  const roof = gableRoof(10, 7.6, 2.6, 0xa4472f);
  roof.position.y = 3.4;
  klijet.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.1), lam(0x5b3a22));
  door.position.set(0, 1.1, 3.28);
  klijet.add(door);
  const skrij = [base, door];
  for (const x of [-2.8, 2.8]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.1), lam(0x3b5566));
    win.position.set(x, 2.0, 3.28);
    klijet.add(win);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 0.06), lam(0x3f6b3a));
    sh.position.set(x, 2.0, 3.32);
    sh.scale.x = 0.18;
    sh.position.x = x - 0.68;
    klijet.add(sh);
    skrij.push(win, sh);
  }
  root.userData.kuce = [{ x: -18, z: 20, w: 9, d: 6.5, h: 3.4, cols: 3, door: true, roofH: 2.6, krov: 0xa4472f, zid: 0xeee2cc, zidovi: walls, prep: 1, stil: 'zbuka', skrij }];
  root.add(klijet);
  addCollider(-18, 20, 9.2, 6.7);
  // bačve, stol i klupe pred klijeti
  const barrelGeo = new THREE.CylinderGeometry(0.55, 0.55, 1.1, 14);
  const barrelMat = lam(0x7a5232);
  const hoopMat = lam(0x3a3a3a);
  for (const [x, z] of [[-24.4, 24.6], [-23.1, 25.2], [-11.8, 24.4]]) {
    const b = new THREE.Mesh(barrelGeo, barrelMat);
    b.position.set(x, 0.55, z);
    b.castShadow = true;
    root.add(b);
    for (const y of [0.2, 0.9]) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.03, 4, 16), hoopMat);
      h.rotation.x = Math.PI / 2;
      h.position.set(x, y, z);
      root.add(h);
    }
    addCircle(x, z, 0.6, 1.1, { top: true });
  }
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 1.1), lam(0x8a6440));
  table.position.set(-18, 0.85, 29);
  table.castShadow = true;
  root.add(table);
  for (const [x, z] of [[-19, 28.6], [-17, 28.6], [-19, 29.4], [-17, 29.4]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), lam(0x6b4a30));
    leg.position.set(x, 0.42, z);
    root.add(leg);
  }
  addCollider(-18, 29, 2.4, 1.1, 0, 0.9, { top: true });
  // košnice
  const hiveColors = [0xe2b33d, 0x5fa0c8, 0xd9733d, 0x8fbf5a];
  for (let i = 0; i < 4; i++) {
    const hx = -8 + i * 1.7;
    const hz = 12;
    const hive = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 0.8), lam(hiveColors[i]));
    hive.position.set(hx, 0.65, hz);
    hive.castShadow = true;
    root.add(hive);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.95), lam(0x6b5236));
    lid.position.set(hx, 1.15, hz);
    root.add(lid);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.7), lam(0x5b4430));
    stand.position.set(hx, 0.1, hz);
    root.add(stand);
    addCollider(hx, hz, 1.0, 0.8, 0, 1.2, { top: true });
  }
  // pčele: male točke koje kruže iznad košnica
  const bees = [];
  const beeMat = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  for (let i = 0; i < 14; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 4, 3), beeMat);
    b.userData = { a: Math.random() * 6, r: 0.6 + Math.random() * 2.2, y: 1.4 + Math.random() * 1.2, sp: 1.5 + Math.random() * 2, cx: -8 + Math.random() * 5 };
    root.add(b);
    bees.push(b);
  }
  updaters.push((dt, t) => {
    for (const b of bees) {
      const d = b.userData;
      d.a += dt * d.sp;
      b.position.set(d.cx + Math.cos(d.a) * d.r, d.y + Math.sin(t * 5 + d.r) * 0.15, 12 + Math.sin(d.a * 1.3) * d.r * 0.6);
    }
  });
  sign('STARA KLIJET', -6, 34, 0, '#ffce7a');

  // ---------------- kokošinjac s ograđenim dvorištem (vrata na istoku)
  const pen = VINOGORJE_PEN;
  const coop = new THREE.Group();
  coop.position.set(-54, 0, 34);
  const coopBody = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 3.2), lam(0xc49a64));
  coopBody.position.y = 1.4;
  coopBody.castShadow = true;
  coop.add(coopBody);
  for (const sx of [-1.7, 1.7]) {
    for (const sz of [-1.3, 1.3]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.15), lam(0x5b4430));
      leg.position.set(sx, 0.2, sz);
      coop.add(leg);
    }
  }
  const coopRoof = gableRoof(4.6, 3.8, 1.2, 0x8a4a33);
  coopRoof.position.y = 2.5;
  coop.add(coopRoof);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 1.6), lam(0x8a6440));
  ramp.position.set(1.0, 0.3, 2.2);
  ramp.rotation.x = 0.35;
  coop.add(ramp);
  root.add(coop);
  addCollider(-54, 34, 4.2, 3.4, 0, 3.5);
  const fenceColor = 0xd9cdb4;
  buildFence(root, addSegment, { x1: pen.x1, z1: pen.z1, x2: pen.x2, z2: pen.z1, color: fenceColor, height: 1.0 });
  buildFence(root, addSegment, { x1: pen.x1, z1: pen.z2, x2: pen.x2, z2: pen.z2, color: fenceColor, height: 1.0 });
  buildFence(root, addSegment, { x1: pen.x1, z1: pen.z1, x2: pen.x1, z2: pen.z2, color: fenceColor, height: 1.0 });
  const coopGate = buildFence(root, addSegment, { x1: pen.x2, z1: pen.z1, x2: pen.x2, z2: pen.z2, color: fenceColor, height: 1.0, gap: [0.4, 0.6] }).gate;
  // zrno i pojilica u dvorištu
  const trough = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 0.5), lam(0x6b5236));
  trough.position.set(-47, 0.15, 40);
  root.add(trough);
  const seeds = new THREE.Mesh(new THREE.CircleGeometry(1.4, 16), lam(0xd9b866));
  seeds.rotation.x = -Math.PI / 2;
  seeds.position.set(-48, 0.04, 35);
  root.add(seeds);
  sign('KOKOŠINJAC', -36, 46, 0, '#ffd36b');

  // ---------------- hrastova šuma (zapad), s proplankom kod Mare
  const trunkMat = lam(0x5b4430);
  const oakMats = [lam(0x3f6b34), lam(0x4a7a3a), lam(0x355f2e)];
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.45, 3.2, 7);
  const crownGeo = new THREE.IcosahedronGeometry(1.9, 1);
  const oaks = [];
  const rand = (() => { let a = 1234567; return () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; })();
  for (let i = 0; i < 520 && oaks.length < 95; i++) {
    const x = -90 + rand() * 54;
    const z = -78 + rand() * 80;
    if (Math.abs(z - 10) < 5) continue; // put
    if (Math.hypot(x + 36, z + 8) < 7) continue; // Mara
    if (Math.hypot(x + 44, z + 16) < 5) continue; // koliba
    if (oaks.some((o) => Math.hypot(o.x - x, o.z - z) < 4.6)) continue;
    // ne na tragu ni na rupama za quest tartufa
    if ([[-38, -12], [-44, -18], [-50, -22], [-56, -26], [-60, -32], [-63, -38], [-66, -44], [-74, -56], [-54, -60]].some(([px, pz]) => Math.hypot(px - x, pz - z) < 3.2)) continue;
    oaks.push({ x, z, s: 0.85 + rand() * 0.5, m: Math.floor(rand() * 3), r: rand() * 6 });
  }
  // nekoliko stabala i drugdje (hlad uz putove)
  for (const [x, z] of [[-10, 50], [14, 44], [-22, 46], [22, 52], [-8, -20], [10, -36], [-24, -30], [28, -60], [70, -64], [86, 52], [60, 52], [-70, 66], [-84, 40]]) oaks.push({ x, z, s: 1.0, m: 1, r: x });
  instanced(trunkGeo, trunkMat, oaks, (p, d) => { d.position.set(p.x, 1.6 * p.s, p.z); d.rotation.set(0, p.r, 0); d.scale.set(p.s, p.s, p.s); });
  for (let m = 0; m < 3; m++) {
    const list = oaks.filter((o) => o.m === m);
    instanced(crownGeo, oakMats[m], list, (p, d) => { d.position.set(p.x, 3.9 * p.s, p.z); d.rotation.set(p.r, p.r * 2, 0); d.scale.set(1.25 * p.s, 1.0 * p.s, 1.25 * p.s); });
    instanced(crownGeo, oakMats[(m + 1) % 3], list, (p, d) => { d.position.set(p.x + 0.9 * p.s, 3.3 * p.s, p.z - 0.6 * p.s); d.rotation.set(p.r * 0.5, p.r, 0); d.scale.set(0.8 * p.s, 0.7 * p.s, 0.8 * p.s); });
  }
  for (const o of oaks) addCircle(o.x, o.z, 0.55 * o.s, 6);
  // gljive i paprat po šumi (ukras)
  const shroomCap = new THREE.MeshLambertMaterial({ color: 0xc4553f });
  const shroomStem = new THREE.MeshLambertMaterial({ color: 0xf2ead8 });
  const shrooms = [];
  for (let i = 0; i < 60; i++) shrooms.push({ x: -88 + rand() * 50, z: -76 + rand() * 76, s: 0.6 + rand() * 0.7 });
  instanced(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 6), shroomStem, shrooms, (p, d) => { d.position.set(p.x, 0.11 * p.s, p.z); d.rotation.set(0, 0, 0); d.scale.setScalar(p.s); });
  instanced(new THREE.SphereGeometry(0.16, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), shroomCap, shrooms, (p, d) => { d.position.set(p.x, 0.2 * p.s, p.z); d.rotation.set(0, 0, 0); d.scale.setScalar(p.s); });
  // Marina koliba
  const hut = new THREE.Group();
  hut.position.set(-44, 0, -16);
  const hutBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 3), lam(0x7a5c3d));
  hutBody.position.y = 1.2;
  hutBody.castShadow = true;
  hut.add(hutBody);
  const hutRoof = gableRoof(4, 3.6, 1.3, 0x4a3a2a);
  hutRoof.position.y = 2.4;
  hut.add(hutRoof);
  root.add(hut);
  addCollider(-44, -16, 3.5, 3.1);
  sign('HRASTOVA ŠUMA', -32, 4, 0, '#9fd37a');

  // ---------------- vidikovac: kameno podnožje, rampa s ogradom i zastava
  const stoneMat = lam(0x9a8f7e);
  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(TOWER.hw * 2, TOWER.h, TOWER.hd * 2), stoneMat);
  towerBase.position.set(TOWER.x, TOWER.h / 2, TOWER.z);
  towerBase.castShadow = true;
  towerBase.receiveShadow = true;
  root.add(towerBase);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(TOWER.hw * 2 + 0.3, 0.2, TOWER.hd * 2 + 0.3), lam(0x8a6440));
  deck.position.set(TOWER.x, TOWER.h + 0.05, TOWER.z);
  deck.receiveShadow = true;
  root.add(deck);
  addCollider(TOWER.x, TOWER.z, TOWER.hw * 2, TOWER.hd * 2, 0, TOWER.h);
  // ograda na vrhu (s otvorom prema rampi)
  const railMat = lam(0x6b5236);
  const topY = TOWER.h;
  const railSegs = [
    [TOWER.x - TOWER.hw, TOWER.z - TOWER.hd, TOWER.x + TOWER.hw, TOWER.z - TOWER.hd],
    [TOWER.x - TOWER.hw, TOWER.z - TOWER.hd, TOWER.x - TOWER.hw, TOWER.z + TOWER.hd],
    [TOWER.x + TOWER.hw, TOWER.z - TOWER.hd, TOWER.x + TOWER.hw, TOWER.z + TOWER.hd],
    [TOWER.x - TOWER.hw, TOWER.z + TOWER.hd, RAMP.x - RAMP.hw - 0.1, TOWER.z + TOWER.hd],
    [RAMP.x + RAMP.hw + 0.1, TOWER.z + TOWER.hd, TOWER.x + TOWER.hw, TOWER.z + TOWER.hd],
  ];
  for (const [x1, z1, x2, z2] of railSegs) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), railMat);
    rail.position.set((x1 + x2) / 2, topY + 1.0, (z1 + z2) / 2);
    rail.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    root.add(rail);
    const n = Math.max(1, Math.round(len / 1.6));
    for (let i = 0; i <= n; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), railMat);
      p.position.set(x1 + ((x2 - x1) * i) / n, topY + 0.5, z1 + ((z2 - z1) * i) / n);
      root.add(p);
    }
    addSegment(x1, z1, x2, z2, 0.2, topY + 1.1);
  }
  // rampa
  const rampLen = RAMP.z2 - RAMP.z1;
  const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(RAMP.hw * 2, 0.2, Math.hypot(rampLen, TOWER.h)), lam(0x8a6440));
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
    for (let i = 0; i <= 5; i++) {
      const z = RAMP.z1 + (rampLen * i) / 5;
      const y = TOWER.h * (1 - i / 5);
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), railMat);
      p.position.set(x, y + 0.5, z);
      root.add(p);
    }
    // ograda rampe je zid: na rampu se ulazi samo odozdo
    addSegment(x, RAMP.z1, x, RAMP.z2, 0.2, TOWER.h + 1.2);
  }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 8), lam(0xf2efe8));
  pole.position.set(TOWER.x + 3, TOWER.h + 2, TOWER.z - 3);
  root.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), new THREE.MeshLambertMaterial({ color: 0xd94f3d, side: THREE.DoubleSide }));
  flag.position.set(TOWER.x + 3.72, TOWER.h + 3.6, TOWER.z - 3);
  root.add(flag);
  updaters.push((dt, t) => { flag.rotation.y = Math.sin(t * 2.2) * 0.25; });
  sign('VIDIKOVAC', 4, -44, 0, '#ffce7a');

  // ---------------- ribnjak s trskom
  const water = new THREE.Mesh(new THREE.CircleGeometry(POND.r, 32), makeWaterMaterial({ shore: { kind: 'circle', x: POND.x, z: POND.z, r: POND.r - 0.3 }, shallow: 0x4f8f7e, deep: 0x2c5f62, flow: [0.04, 0.03], scale: 1.5, opacity: 0.9 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(POND.x, 0.05, POND.z);
  root.add(water);
  const shore = new THREE.Mesh(new THREE.RingGeometry(POND.r, POND.r + 1.4, 32), lam(0x9a8a62));
  shore.rotation.x = -Math.PI / 2;
  shore.position.set(POND.x, 0.04, POND.z);
  root.add(shore);
  const reedMat = lam(0x6b7f3a);
  const reeds = [];
  for (let i = 0; i < 46; i++) {
    const a = rand() * Math.PI * 2;
    const r = POND.r - 0.4 + rand() * 1.6;
    reeds.push({ x: POND.x + Math.cos(a) * r, z: POND.z + Math.sin(a) * r, s: 0.7 + rand() * 0.6 });
  }
  instanced(new THREE.CylinderGeometry(0.03, 0.04, 1.6, 4), reedMat, reeds, (p, d) => { d.position.set(p.x, 0.8 * p.s, p.z); d.rotation.set((p.x % 1) * 0.2, 0, (p.z % 1) * 0.2); d.scale.setScalar(p.s); });

  // ---------------- traktor kod ulaza i Đurina prikolica
  const tractor = createTractor(0xc4402f);
  tractor.position.set(8, 0, 62);
  tractor.rotation.y = Math.PI;
  root.add(tractor);
  addCollider(8, 62.4, 1.9, 3.6, 0, 2.6);
  sign('BRODSKO VINOGORJE', -5, 68, 0, '#ffe08a');

  // ---------------- cvijeće i grmlje uz putove (ukras)
  const flowerCols = [0xf2d04b, 0xe86a8a, 0xffffff, 0xb07ad9];
  for (let c = 0; c < 4; c++) {
    const list = [];
    for (let i = 0; i < 70; i++) {
      const x = -88 + rand() * 176;
      const z = -76 + rand() * 150;
      if ((x > -36 && x < -8 && z > 8 && z < 34) || uzIgraliste('vinogorje', x, z)) continue;
      list.push({ x, z });
    }
    instanced(cvijetGeo(flowerCols[c], c === 0 ? 0xd98a1e : 0xf6d24e, 0.24), raslinjeMat(), list, (p, d) => { d.position.set(p.x, 0, p.z); d.rotation.set(0, p.x * 7, 0); d.scale.setScalar(1); });
  }

  // ---------------- granice svijeta
  const bounds = { minX: -90, maxX: 90, minZ: -78, maxZ: 76 };
  function groundHeight(x, z) {
    // vrh vidikovca
    if (Math.abs(x - TOWER.x) <= TOWER.hw && Math.abs(z - TOWER.z) <= TOWER.hd) return TOWER.h;
    // rampa
    if (Math.abs(x - RAMP.x) <= RAMP.hw && z > RAMP.z1 && z < RAMP.z2) return TOWER.h * (RAMP.z2 - z) / (RAMP.z2 - RAMP.z1);
    return 0;
  }
  function isWater(x, z) {
    return Math.hypot(x - POND.x, z - POND.z) < POND.r - 0.6;
  }
  function zoneAt(x, z) {
    for (const zone of VINOGORJE_ZONES) {
      const [x1, z1, x2, z2] = zone.rect;
      if (x >= x1 && x <= x2 && z >= z1 && z <= z2) return zone;
    }
    return VINOGORJE_ZONES[VINOGORJE_ZONES.length - 1];
  }
  function update(dt, t) {
    for (const fn of updaters) fn(dt, t);
  }

  return attachPhysics({
    id: 'vinogorje',
    root,
    colliders,
    roads,
    // kokošinjac: vrata i točka unutra prema kojoj kokoši skreću
    coopGate: coopGate && { x: coopGate.x, z: coopGate.z, inX: coopGate.x - 5, inZ: coopGate.z, width: coopGate.width },
    groundHeight,
    // njuška vodi uz rampu na vrh vidikovca (ograde sa strane ostaju prepreka)
    navOtvori: [
      { minX: TOWER.x - TOWER.hw + 1, maxX: TOWER.x + TOWER.hw - 1.1, minZ: TOWER.z - TOWER.hd + 1, maxZ: TOWER.z + TOWER.hd - 1.1 },
      { minX: RAMP.x - 0.9, maxX: RAMP.x + 0.9, minZ: RAMP.z1 - 1.5, maxZ: RAMP.z2 + 0.5 },
    ],
    // cilj na vrhu vidikovca: njuška i strelica vode do dna rampe, a ne uz kameni zid
    routeVia(from, t) {
      const onTop = (x, z) => Math.abs(x - TOWER.x) <= TOWER.hw && Math.abs(z - TOWER.z) <= TOWER.hd;
      const onRamp = Math.abs(from.x - RAMP.x) <= RAMP.hw + 0.6 && from.z > RAMP.z1 - 0.5 && from.z < RAMP.z2 + 1.5;
      if (!onTop(t.x, t.z) || onTop(from.x, from.z) || onRamp) return null;
      return { x: RAMP.x, z: RAMP.z2 + 1, label: `rampa vidikovca → ${t.label || 'vrh'}` };
    },
    isWater,
    zoneAt,
    zones: VINOGORJE_ZONES,
    update,
    spawn: VINOGORJE_SPAWN,
    bounds,
    fog: { color: 0xe4e6d0, near: 110, far: 380 },
    waterY: -0.4,
    swimYAt: (x, z) => (isWater(x, z) ? 0.12 : -0.45),
    waterSurfaceAt: () => 0.05,
    map: {
      water: [],
      ponds: [{ x: POND.x, z: POND.z, r: POND.r }],
    },
    name: 'Vinogorje',
  });
}
