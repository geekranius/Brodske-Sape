// Proceduralni 3D modeli: psi, likovi, sjene, predmeti, imenske pločice.
import * as THREE from 'three';
import { DOG_BY_ID } from './content.js';

const GEO = {
  torso: new THREE.BoxGeometry(0.46, 0.4, 0.72),
  chest: new THREE.BoxGeometry(0.5, 0.46, 0.32),
  hip: new THREE.BoxGeometry(0.48, 0.44, 0.32),
  head: new THREE.BoxGeometry(0.34, 0.3, 0.34),
  snout: new THREE.BoxGeometry(0.2, 0.17, 0.26),
  nose: new THREE.BoxGeometry(0.1, 0.07, 0.06),
  ear: new THREE.ConeGeometry(0.1, 0.26, 4),
  tail: new THREE.BoxGeometry(0.11, 0.11, 0.4),
  tailTip: new THREE.BoxGeometry(0.1, 0.1, 0.26),
  leg: new THREE.BoxGeometry(0.13, 0.34, 0.15),
  paw: new THREE.BoxGeometry(0.15, 0.1, 0.2),
  eye: new THREE.SphereGeometry(0.037, 8, 8),
  collar: new THREE.BoxGeometry(0.37, 0.1, 0.36),
  tag: new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8),
  sphere: new THREE.SphereGeometry(1, 12, 10),
  box: new THREE.BoxGeometry(1, 1, 1),
};

const matCache = new Map();
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshLambertMaterial({ color, ...opts });
  matCache.set(key, m);
  return m;
}
function basicMat(color, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, ...opts });
}
function box(w, h, d, m, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(GEO.box, m);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

// ------------------------------------------------------------------ PAS
export function createDog(dogId, { name = null, accent = '#f2a541' } = {}) {
  const dog = DOG_BY_ID[dogId] || DOG_BY_ID.roxy;
  const c = dog.colors;
  const isHusky = dogId === 'roxy';
  const isMal = dogId === 'mo';
  const isMix = dogId === 'koda';
  const isGsd = dogId === 'rexe';

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const mCoat = mat(c.coat);
  const mLight = mat(c.light);
  const mDark = mat(c.dark);
  const mEar = mat(c.ear);
  const mEye = basicMat(c.eye);

  const torso = new THREE.Mesh(GEO.torso, mCoat);
  torso.position.set(0, 0.62, 0);
  torso.castShadow = true;
  body.add(torso);

  const chest = new THREE.Mesh(GEO.chest, isHusky ? mLight : mCoat);
  chest.position.set(0, 0.64, 0.34);
  chest.castShadow = true;
  body.add(chest);

  const hip = new THREE.Mesh(GEO.hip, mCoat);
  hip.position.set(0, 0.65, -0.33);
  hip.castShadow = true;
  body.add(hip);

  if (isGsd) {
    const saddle = box(0.5, 0.13, 0.62, mDark, 0, 0.78, -0.08);
    body.add(saddle);
  }
  if (isMix) {
    const patch = box(0.3, 0.28, 0.3, mat(c.light), 0.13, 0.62, 0.28);
    body.add(patch);
  }
  if (isHusky) {
    const ruff = new THREE.Mesh(GEO.sphere, mLight);
    ruff.scale.set(0.3, 0.26, 0.24);
    ruff.position.set(0, 0.72, 0.36);
    body.add(ruff);
  }
  if (isMal) {
    const lean = box(0.4, 0.12, 0.5, mDark, 0, 0.8, 0.04);
    body.add(lean);
  }

  // vrat + glava
  const neck = box(0.24, 0.26, 0.24, isHusky ? mLight : mCoat, 0, 0.79, 0.42);
  neck.rotation.x = -0.34;
  body.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.94, 0.53);
  body.add(headGroup);

  const head = new THREE.Mesh(GEO.head, isMal ? mat(c.dark) : mCoat);
  head.castShadow = true;
  headGroup.add(head);

  const snout = new THREE.Mesh(GEO.snout, isMal || isGsd ? mat(c.dark) : mCoat);
  snout.position.set(0, -0.045, 0.24);
  snout.castShadow = true;
  headGroup.add(snout);

  // maska / svjetlija njuška
  if (isHusky) {
    const maskL = box(0.2, 0.18, 0.02, mDark, -0.09, 0.09, 0.171);
    const maskR = box(0.2, 0.18, 0.02, mDark, 0.09, 0.09, 0.171);
    headGroup.add(maskL, maskR);
    const blaze = box(0.07, 0.2, 0.02, mLight, 0, 0.08, 0.173);
    headGroup.add(blaze);
  } else {
    const muzzleLight = box(0.19, 0.12, 0.16, mLight, 0, -0.06, 0.25);
    headGroup.add(muzzleLight);
  }

  const nose = new THREE.Mesh(GEO.nose, mat(c.nose));
  nose.position.set(0, 0.015, 0.375);
  headGroup.add(nose);

  const eyeL = new THREE.Mesh(GEO.eye, mEye);
  eyeL.position.set(-0.095, 0.07, 0.17);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.095;
  headGroup.add(eyeL, eyeR);

  // uši
  const earL = new THREE.Mesh(GEO.ear, mEar);
  earL.position.set(-0.115, 0.24, -0.02);
  earL.rotation.z = isHusky ? 0.12 : 0.2;
  earL.rotation.x = isMix ? 0.25 : 0.05;
  if (isMix) earL.rotation.z = 0.5;
  earL.scale.setScalar(isGsd ? 1.25 : 1);
  const earR = earL.clone();
  earR.position.x = 0.115;
  earR.rotation.z = -earL.rotation.z;
  earR.rotation.x = earL.rotation.x;
  earR.scale.setScalar(isGsd ? 1.25 : 1);
  headGroup.add(earL, earR);

  // ogrlica s imenom
  const collar = new THREE.Mesh(GEO.collar, mat(new THREE.Color(accent).getHex()));
  collar.position.set(0, 0.78, 0.36);
  collar.rotation.x = -0.3;
  body.add(collar);
  const tag = new THREE.Mesh(GEO.tag, mat(0xffd166, { emissive: 0x6b4a00, emissiveIntensity: 0.5 }));
  tag.rotation.x = Math.PI / 2;
  tag.position.set(0, 0.68, 0.52);
  body.add(tag);

  // rep
  const tail = new THREE.Group();
  tail.position.set(0, 0.74, -0.5);
  const tailBase = new THREE.Mesh(GEO.tail, isHusky ? mLight : mCoat);
  tailBase.position.z = -0.18;
  tailBase.rotation.x = isHusky ? -0.9 : -0.5;
  tail.add(tailBase);
  const tailTip = new THREE.Mesh(GEO.tailTip, isHusky ? mLight : mCoat);
  tailTip.position.set(0, isHusky ? 0.12 : -0.02, -0.44);
  tailTip.rotation.x = isHusky ? -1.35 : -0.7;
  tail.add(tailTip);
  body.add(tail);

  // noge
  const legs = [];
  const legPos = [
    [-0.18, 0.46, 0.29, 'fl'],
    [0.18, 0.46, 0.29, 'fr'],
    [-0.18, 0.46, -0.31, 'bl'],
    [0.18, 0.46, -0.31, 'br'],
  ];
  for (const [x, y, z, key] of legPos) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const upper = new THREE.Mesh(GEO.leg, isGsd || isMal ? mCoat : mCoat);
    upper.position.y = -0.17;
    upper.castShadow = true;
    const paw = new THREE.Mesh(GEO.paw, isHusky || isMix ? mLight : mCoat);
    paw.position.set(0, -0.41, 0.03);
    paw.castShadow = true;
    pivot.add(upper, paw);
    body.add(pivot);
    legs.push({ pivot, key, paw });
  }

  if (name) {
    const tagSprite = makeNameTag(name, accent);
    tagSprite.position.set(0, 1.5, 0);
    root.add(tagSprite);
    root.userData.tag = tagSprite;
  }

  let phase = 0;
  let tailWag = 0;
  const equipBody = new THREE.Group();
  const equipHead = new THREE.Group();
  body.add(equipBody);
  headGroup.add(equipHead);
  const parts = { body, head: headGroup, tail, legs, earL, earR, collar, tag, equipBody, equipHead, tagSprite: root.userData.tag || null };

  root.userData.parts = parts;
  root.userData.type = 'dog';
  root.userData.dogId = dogId;

  function update(dt, state = {}) {
    const { moving = false, running = false, airborne = false, speed = 0, wag = 1 } = state;
    const targetAmp = airborne ? 0 : moving ? (running ? 0.85 : 0.55) : 0.06;
    const speedFactor = running ? 13 : 8;
    if (moving && !airborne) phase += dt * speedFactor;
    else phase += dt * 2;
    for (const { pivot, key } of legs) {
      const offset = key === 'fl' || key === 'br' ? 0 : Math.PI;
      let v = Math.sin(phase + offset) * targetAmp;
      if (airborne) v = key[0] === 'f' ? 0.7 : -0.55;
      pivot.rotation.x += (v - pivot.rotation.x) * Math.min(1, dt * 14);
    }
    const bob = moving && !airborne ? Math.abs(Math.sin(phase)) * (running ? 0.055 : 0.03) : Math.sin(phase * 0.5) * 0.012;
    body.position.y = bob;
    body.rotation.x += ((moving ? (running ? -0.06 : -0.03) : 0) - body.rotation.x) * Math.min(1, dt * 8);
    headGroup.rotation.x = Math.sin(phase * 0.5) * 0.03 + (moving ? 0.04 : 0);
    tailWag += ((moving ? wag * 6 : wag * 3) - tailWag) * Math.min(1, dt * 3);
    tail.rotation.y = Math.sin(performance.now() / 1000 * tailWag) * 0.42;
    tail.rotation.x = Math.sin(performance.now() / 1000 * tailWag * 0.8) * 0.12;
  }

  root.userData.update = update;
  return root;
}

// ------------------------------------------------------------------ IMENSKA PLOČICA
export function makeNameTag(text, color = '#ffce7a') {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const dpr = 2;
  const font = '700 34px "Segoe UI", system-ui, sans-serif';
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 40;
  canvas.width = w * dpr;
  canvas.height = 60 * dpr;
  const c = canvas.getContext('2d');
  c.scale(dpr, dpr);
  c.font = font;
  c.textBaseline = 'middle';
  const r = 16;
  c.fillStyle = 'rgba(12,10,8,0.72)';
  roundRect(c, 1, 1, w - 2, 58, r);
  c.fill();
  c.strokeStyle = color;
  c.lineWidth = 2;
  roundRect(c, 1, 1, w - 2, 58, r);
  c.stroke();
  c.fillStyle = '#f7efe2';
  c.textAlign = 'center';
  c.fillText(text, w / 2, 31);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set((w / 60) * 0.46, 0.46, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ------------------------------------------------------------------ MARKER (quest)
export function makeMarker(kind = '!', color = '#f2a541') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, 128, 160);
  c.beginPath();
  c.arc(64, 62, 46, 0, Math.PI * 2);
  c.fillStyle = 'rgba(14,12,10,0.82)';
  c.fill();
  c.lineWidth = 7;
  c.strokeStyle = color;
  c.stroke();
  c.beginPath();
  c.moveTo(64, 100);
  c.lineTo(78, 100);
  c.lineTo(64, 126);
  c.lineTo(50, 100);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.fillStyle = color;
  c.font = '900 58px "Segoe UI", system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(kind, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
  sprite.scale.set(1.05, 1.3, 1);
  sprite.renderOrder = 21;
  sprite.userData.baseY = 0;
  return sprite;
}

// ------------------------------------------------------------------ LJUDI
export function createHuman(npc) {
  const l = npc.look || {};
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const skin = mat(l.skin || 0xd8a179);
  const shirt = mat(l.shirt || 0x5a7d9a);
  const pants = mat(l.pants || 0x3a3833);
  const hair = mat(l.hair || 0x3a2a1e);

  const height = 0.95 + (npc.id.length % 4) * 0.03;
  body.scale.setScalar(height);

  // noge
  for (const x of [-0.13, 0.13]) {
    const leg = box(0.17, 0.78, 0.19, pants, x, 0.39, 0);
    body.add(leg);
    body.add(box(0.19, 0.11, 0.3, mat(0x2a241f), x, 0.055, 0.05));
  }
  // trup
  body.add(box(0.5, 0.66, 0.3, shirt, 0, 1.06, 0));
  if (l.apron) body.add(box(0.42, 0.62, 0.05, mat(l.apron), 0, 0.96, 0.17));
  if (l.scarf) body.add(box(0.34, 0.12, 0.32, mat(l.scarf), 0, 1.36, 0.02));
  if (l.bag) body.add(box(0.26, 0.3, 0.16, mat(l.bag), 0.3, 1.0, 0.02));

  // ruke
  const armL = new THREE.Group();
  armL.position.set(-0.32, 1.32, 0);
  const aL = box(0.13, 0.62, 0.16, shirt, 0, -0.29, 0);
  armL.add(aL);
  armL.add(box(0.14, 0.13, 0.15, skin, 0, -0.62, 0));
  const armR = armL.clone();
  armR.position.x = 0.32;
  body.add(armL, armR);

  // glava
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0);
  body.add(head);
  const headMesh = new THREE.Mesh(GEO.sphere, skin);
  headMesh.scale.set(0.19, 0.22, 0.19);
  headMesh.castShadow = true;
  head.add(headMesh);
  const hairMesh = new THREE.Mesh(GEO.sphere, hair);
  hairMesh.scale.set(0.2, 0.15, 0.2);
  hairMesh.position.y = 0.09;
  head.add(hairMesh);
  if (l.hat) {
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.29, 0.05, 12), mat(l.hat));
    hat.position.y = 0.22;
    head.add(hat);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.16, 12), mat(l.hat));
    top.position.y = 0.32;
    head.add(top);
  }
  // oči
  for (const x of [-0.075, 0.075]) {
    const eye = new THREE.Mesh(GEO.eye, basicMat(0x211a15));
    eye.position.set(x, 0.02, 0.172);
    eye.scale.setScalar(0.9);
    head.add(eye);
  }
  // nos
  const nose = new THREE.Mesh(GEO.sphere, mat(0xc98f6f));
  nose.scale.set(0.035, 0.04, 0.05);
  nose.position.set(0, -0.04, 0.19);
  head.add(nose);

  root.userData.parts = { body, head, armL, armR };
  root.userData.update = (dt, t) => {
    body.position.y = Math.sin(t * 1.4 + npc.id.length) * 0.012;
    armL.rotation.x = Math.sin(t * 1.1) * 0.06;
    armR.rotation.x = Math.sin(t * 1.1 + 1) * 0.05;
    head.rotation.y = Math.sin(t * 0.6 + npc.id.length) * 0.12;
  };
  return root;
}

// ------------------------------------------------------------------ MAČKA
export function createCat(npc) {
  const l = npc.look || {};
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const fur = mat(l.fur || 0x9a9a9a);
  const light = mat(l.light || 0xe8e4dc);
  const eyeM = basicMat(l.eye || 0x86d06a);

  const torso = new THREE.Mesh(GEO.sphere, fur);
  torso.scale.set(0.2, 0.24, 0.3);
  torso.position.set(0, 0.34, 0);
  torso.castShadow = true;
  body.add(torso);
  body.add(box(0.18, 0.16, 0.22, light, 0, 0.3, 0.16));

  const headG = new THREE.Group();
  headG.position.set(0, 0.6, 0.12);
  body.add(headG);
  const head = new THREE.Mesh(GEO.sphere, fur);
  head.scale.setScalar(0.17);
  headG.add(head);
  for (const x of [-0.1, 0.1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), fur);
    ear.position.set(x, 0.15, 0);
    ear.rotation.z = x > 0 ? -0.2 : 0.2;
    headG.add(ear);
    const eye = new THREE.Mesh(GEO.eye, eyeM);
    eye.scale.set(1.15, 1.3, 0.8);
    eye.position.set(x * 0.55, 0.015, 0.155);
    headG.add(eye);
  }
  const noseCat = new THREE.Mesh(GEO.sphere, mat(0xe59aa0));
  noseCat.scale.set(0.025, 0.02, 0.02);
  noseCat.position.set(0, -0.04, 0.17);
  headG.add(noseCat);

  const tail = new THREE.Group();
  tail.position.set(0, 0.3, -0.24);
  let prev = tail;
  for (let i = 0; i < 3; i++) {
    const seg = box(0.055, 0.055, 0.18, fur, 0, 0, -0.09);
    if (i > 0) {
      const g = new THREE.Group();
      g.position.z = -0.17;
      g.add(seg);
      prev.add(g);
      prev = g;
    } else {
      tail.add(seg);
      const g = new THREE.Group();
      g.position.z = -0.17;
      tail.add(g);
      prev = g;
    }
    prev.rotation.x = 0.4;
  }
  body.add(tail);

  for (const [x, z] of [[-0.1, 0.18], [0.1, 0.18], [-0.1, -0.16], [0.1, -0.16]]) {
    body.add(box(0.07, 0.24, 0.08, fur, x, 0.12, z));
  }

  root.userData.update = (dt, t) => {
    body.position.y = Math.sin(t * 1.6) * 0.008;
    headG.rotation.y = Math.sin(t * 0.5) * 0.2;
    tail.rotation.y = Math.sin(t * 1.2) * 0.25;
  };
  return root;
}

// ------------------------------------------------------------------ PAPIGA
export function createParrot(npc) {
  const l = npc.look || {};
  const root = new THREE.Group();
  // stalak
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.15, 8), mat(0x6b5236));
  pole.position.y = 0.58;
  pole.castShadow = true;
  root.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.09, 12), mat(0x5c4830));
  base.position.y = 0.05;
  root.add(base);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 8), mat(0x7a6040));
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 1.13;
  root.add(bar);

  const bird = new THREE.Group();
  bird.position.y = 1.18;
  root.add(bird);
  const green = mat(l.body || 0x4caf50);
  const wing = mat(l.wing || 0x2d7d46);
  const yellow = mat(l.head || 0xf2d04b);

  const b = new THREE.Mesh(GEO.sphere, green);
  b.scale.set(0.13, 0.17, 0.14);
  b.position.y = 0.14;
  bird.add(b);
  const head = new THREE.Mesh(GEO.sphere, yellow);
  head.scale.set(0.1, 0.11, 0.1);
  head.position.set(0, 0.3, 0.06);
  bird.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 6), mat(l.beak || 0xe08a2e));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.28, 0.17);
  bird.add(beak);
  for (const x of [-0.052, 0.052]) {
    const eye = new THREE.Mesh(GEO.eye, basicMat(0x1a1a1a));
    eye.scale.setScalar(0.55);
    eye.position.set(x, 0.32, 0.135);
    bird.add(eye);
  }
  for (const x of [-0.115, 0.115]) {
    const w = new THREE.Mesh(GEO.sphere, wing);
    w.scale.set(0.05, 0.13, 0.09);
    w.position.set(x, 0.16, 0);
    bird.add(w);
  }
  const tailF = box(0.05, 0.03, 0.28, mat(l.beak || 0xe08a2e), 0, 0.07, -0.16);
  tailF.rotation.x = 0.3;
  bird.add(tailF);

  root.userData.update = (dt, t) => {
    bird.position.y = 1.18 + Math.sin(t * 2.2) * 0.02;
    bird.rotation.y = Math.sin(t * 0.7) * 0.5;
    bird.rotation.z = Math.sin(t * 1.7) * 0.04;
  };
  return root;
}

// ------------------------------------------------------------------ ZEC
export function createRabbit(npc) {
  const l = npc.look || {};
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const fur = mat(l.fur || 0xb08a63);
  const light = mat(l.light || 0xefe3d2);

  const torso = new THREE.Mesh(GEO.sphere, fur);
  torso.scale.set(0.21, 0.23, 0.24);
  torso.position.y = 0.28;
  torso.castShadow = true;
  body.add(torso);
  body.add(box(0.2, 0.2, 0.14, light, 0, 0.26, 0.13));

  const headG = new THREE.Group();
  headG.position.set(0, 0.5, 0.1);
  body.add(headG);
  const head = new THREE.Mesh(GEO.sphere, fur);
  head.scale.set(0.15, 0.15, 0.16);
  headG.add(head);
  const nose = new THREE.Mesh(GEO.sphere, mat(0xe0a0a0));
  nose.scale.set(0.03, 0.025, 0.025);
  nose.position.set(0, -0.03, 0.155);
  headG.add(nose);
  for (const x of [-0.07, 0.07]) {
    const eye = new THREE.Mesh(GEO.eye, basicMat(0x2a1f18));
    eye.scale.setScalar(0.9);
    eye.position.set(x, 0.03, 0.14);
    headG.add(eye);
    const ear = box(0.07, 0.34, 0.05, fur, x * 1.1, 0.3, -0.02);
    ear.rotation.x = -0.1;
    ear.rotation.z = x > 0 ? -0.12 : 0.12;
    headG.add(ear);
    const inner = box(0.04, 0.26, 0.02, mat(0xe8b7b7), x * 1.1, 0.3, 0.012);
    inner.rotation.copy(ear.rotation);
    headG.add(inner);
  }
  const tail = new THREE.Mesh(GEO.sphere, light);
  tail.scale.setScalar(0.08);
  tail.position.set(0, 0.26, -0.22);
  body.add(tail);

  root.userData.update = (dt, t) => {
    body.position.y = Math.sin(t * 2.4) * 0.012;
    headG.rotation.y = Math.sin(t * 0.9) * 0.35;
    headG.rotation.z = Math.sin(t * 1.6) * 0.05;
  };
  return root;
}

// ------------------------------------------------------------------ KONJ
export function createHorse(npc) {
  const l = npc.look || {};
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const coat = mat(l.body || 0x6b4b33);
  const mane = mat(l.mane || 0x2b211a);
  const muzzle = mat(l.muzzle || 0xc9a583);

  const torso = box(0.72, 0.72, 1.5, coat, 0, 1.28, 0);
  body.add(torso);
  const chest = box(0.66, 0.7, 0.4, coat, 0, 1.3, 0.72);
  body.add(chest);
  const rump = box(0.68, 0.7, 0.4, coat, 0, 1.3, -0.72);
  body.add(rump);

  const neck = box(0.36, 0.72, 0.4, coat, 0, 1.72, 0.86);
  neck.rotation.x = -0.5;
  body.add(neck);

  const headG = new THREE.Group();
  headG.position.set(0, 2.06, 1.18);
  body.add(headG);
  const head = box(0.3, 0.3, 0.58, coat, 0, 0, 0.1);
  head.rotation.x = 0.18;
  headG.add(head);
  const snout = box(0.26, 0.24, 0.26, muzzle, 0, -0.06, 0.44);
  headG.add(snout);
  for (const x of [-0.19, 0.19]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 4), coat);
    ear.position.set(x, 0.22, -0.02);
    headG.add(ear);
    const eye = new THREE.Mesh(GEO.eye, basicMat(0x1a1410));
    eye.scale.setScalar(1.1);
    eye.position.set(x * 0.72, 0.06, 0.28);
    headG.add(eye);
  }
  // griva
  for (let i = 0; i < 5; i++) {
    const m = box(0.16, 0.2, 0.12, mane, 0, 1.9 - i * 0.14, 0.72 + i * 0.05);
    m.rotation.x = -0.5;
    body.add(m);
  }
  const tail = new THREE.Group();
  tail.position.set(0, 1.62, -0.9);
  const t1 = box(0.16, 0.5, 0.16, mane, 0, -0.24, 0);
  t1.rotation.x = 0.35;
  tail.add(t1);
  const t2 = box(0.13, 0.42, 0.13, mane, 0, -0.62, -0.12);
  tail.add(t2);
  body.add(tail);

  const legs = [];
  for (const [x, z] of [[-0.26, 0.62], [0.26, 0.62], [-0.26, -0.6], [0.26, -0.6]]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.02, z);
    const upper = box(0.2, 0.56, 0.24, coat, 0, -0.28, 0);
    const lower = box(0.15, 0.48, 0.17, coat, 0, -0.72, 0);
    const hoof = box(0.17, 0.12, 0.2, mane, 0, -0.97, 0);
    pivot.add(upper, lower, hoof);
    body.add(pivot);
    legs.push(pivot);
  }

  root.userData.update = (dt, t) => {
    body.position.y = Math.sin(t * 1.2) * 0.012;
    headG.rotation.x = Math.sin(t * 0.9) * 0.06;
    headG.rotation.y = Math.sin(t * 0.4) * 0.1;
    tail.rotation.x = Math.sin(t * 1.1) * 0.1;
    legs[0].rotation.x = Math.sin(t * 0.9) * 0.03;
    legs[3].rotation.x = Math.sin(t * 0.9 + 1) * 0.03;
  };
  return root;
}

// ------------------------------------------------------------------ NPC factory
export function createNPC(npc) {
  let model;
  switch (npc.kind) {
    case 'cat':
      model = createCat(npc);
      break;
    case 'parrot':
      model = createParrot(npc);
      break;
    case 'rabbit':
      model = createRabbit(npc);
      break;
    case 'horse':
      model = createHorse(npc);
      break;
    case 'owl':
      model = createOwl(npc);
      break;
    case 'dog':
      model = createDog(npc.dogId || 'koda');
      break;
    case 'biker':
      model = createBiker(npc);
      break;
    default:
      model = createHuman(npc);
  }
  model.position.set(npc.x, npc.y || 0, npc.z);
  model.rotation.y = npc.ry ?? 0;
  return model;
}

// ------------------------------------------------------------------ SJENA
export function createShadow() {
  const root = new THREE.Group();
  const dark = new THREE.MeshBasicMaterial({ color: 0x14101a, transparent: true, opacity: 0.88 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x8a4bff, transparent: true, opacity: 0.35 });
  const body = new THREE.Mesh(GEO.sphere, dark);
  body.scale.set(0.55, 0.8, 0.55);
  body.position.y = 0.6;
  root.add(body);
  const wisp1 = new THREE.Mesh(GEO.sphere, glow);
  wisp1.scale.set(0.3, 0.5, 0.3);
  wisp1.position.set(0.3, 0.4, 0);
  root.add(wisp1);
  const wisp2 = wisp1.clone();
  wisp2.position.set(-0.3, 0.55, 0.1);
  root.add(wisp2);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xff5d4a });
  for (const x of [-0.15, 0.15]) {
    const eye = new THREE.Mesh(GEO.sphere, eyeM);
    eye.scale.setScalar(0.075);
    eye.position.set(x, 0.78, 0.44);
    root.add(eye);
  }
  const aura = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.7, 20), new THREE.MeshBasicMaterial({ color: 0x7a4bff, transparent: true, opacity: 0.22, side: THREE.DoubleSide }));
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.04;
  root.add(aura);
  root.userData.update = (dt, t) => {
    body.position.y = 0.6 + Math.sin(t * 2) * 0.08;
    wisp1.position.y = 0.4 + Math.cos(t * 2.3) * 0.1;
    wisp2.position.y = 0.55 + Math.sin(t * 1.7) * 0.12;
    root.rotation.y += dt * 0.4;
    aura.scale.setScalar(1 + Math.sin(t * 3) * 0.08);
  };
  return root;
}

// ------------------------------------------------------------------ PREDMETI
export function createBone() {
  const g = new THREE.Group();
  const m = mat(0xf0e3c2, { emissive: 0x3a2c10, emissiveIntensity: 0.35 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.25, 8), m);
  shaft.rotation.z = Math.PI / 2;
  g.add(shaft);
  for (const [x, y] of [[-0.13, 0.05], [-0.13, -0.05], [0.13, 0.05], [0.13, -0.05]]) {
    const knob = new THREE.Mesh(GEO.sphere, m);
    knob.scale.setScalar(0.05);
    knob.position.set(x, y, 0);
    g.add(knob);
  }
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 16), new THREE.MeshBasicMaterial({ color: 0xffce7a, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.02;
  g.add(halo);
  g.userData.type = 'bone';
  return g;
}

export function createItem(kind) {
  const g = new THREE.Group();
  const gold = mat(0xffd166, { emissive: 0x4a3200, emissiveIntensity: 0.5 });
  switch (kind) {
    case 'naočale': {
      for (const x of [-0.09, 0.09]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 6, 14), gold);
        ring.position.x = x;
        g.add(ring);
      }
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 6), gold);
      bridge.rotation.z = Math.PI / 2;
      g.add(bridge);
      break;
    }
    case 'zvonce': {
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 10), gold);
      bell.position.y = -0.02;
      g.add(bell);
      const ball = new THREE.Mesh(GEO.sphere, mat(0xfff3cf));
      ball.scale.setScalar(0.035);
      ball.position.y = -0.09;
      g.add(ball);
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 5, 10), gold);
      loop.position.y = 0.08;
      g.add(loop);
      break;
    }
    case 'čvor': {
      const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.09, 0.026, 40, 6), mat(0xcf9d63));
      knot.rotation.x = 0.8;
      g.add(knot);
      break;
    }
    case 'ključ': {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 12), gold);
      g.add(ring);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 6), gold);
      shaft.position.y = -0.15;
      g.add(shaft);
      const tooth = box(0.06, 0.03, 0.02, gold, 0.035, -0.23, 0);
      g.add(tooth);
      break;
    }
    case 'jabuka': {
      const apple = new THREE.Mesh(GEO.sphere, mat(0xd93a3a, { emissive: 0x330808, emissiveIntensity: 0.3 }));
      apple.scale.setScalar(0.11);
      g.add(apple);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 5), mat(0x4a3a24));
      stem.position.y = 0.12;
      g.add(stem);
      const leaf = box(0.07, 0.01, 0.04, mat(0x4f8a3f), 0.05, 0.13, 0);
      g.add(leaf);
      break;
    }
    case 'mrkva': {
      const root = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 8), mat(0xe8822f));
      root.rotation.x = Math.PI;
      root.position.y = 0.05;
      g.add(root);
      for (let i = 0; i < 3; i++) {
        const leaf = box(0.02, 0.16, 0.02, mat(0x4f8a3f), (i - 1) * 0.03, 0.24, 0);
        leaf.rotation.z = (i - 1) * 0.3;
        g.add(leaf);
      }
      break;
    }
    default: {
      const orb = new THREE.Mesh(GEO.sphere, gold);
      orb.scale.setScalar(0.09);
      g.add(orb);
    }
  }
  return g;
}

export function createSpotMarker(kind, radiusColor = 0xffce7a) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.62, 24),
    new THREE.MeshBasicMaterial({ color: radiusColor, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  g.add(ring);
  const itemWrap = new THREE.Group();
  const item = createItem(kind);
  itemWrap.add(item);
  itemWrap.position.y = 0.55;
  g.add(itemWrap);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfff2c0 }));
  spark.position.y = 0.9;
  g.add(spark);
  g.userData.spin = itemWrap;
  g.userData.ring = ring;
  g.userData.spark = spark;
  return g;
}

export function createBeacon(color = 0xffce7a) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.6, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.2, 8, 20, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.y = 4;
  g.add(beam);
  g.userData.update = (dt, t) => {
    ring.scale.setScalar(1 + Math.sin(t * 2.5) * 0.06);
    beam.material.opacity = 0.08 + Math.sin(t * 2) * 0.04;
  };
  return g;
}

// ------------------------------------------------------------------ SOVA
export function createOwl(npc) {
  const l = npc.look || {};
  const root = new THREE.Group();
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.5, 10), mat(0x6b5236));
  stump.position.y = 0.25;
  stump.castShadow = true;
  root.add(stump);
  const body = new THREE.Group();
  body.position.y = 0.5;
  root.add(body);
  const feathers = mat(l.feathers || 0x8a7a5e);
  const light = mat(l.light || 0xe8ddc0);
  const eyeM = basicMat(l.eye || 0xffce56);

  const torso = new THREE.Mesh(GEO.sphere, feathers);
  torso.scale.set(0.46, 0.56, 0.42);
  torso.position.y = 0.45;
  torso.castShadow = true;
  body.add(torso);
  const belly = new THREE.Mesh(GEO.sphere, light);
  belly.scale.set(0.32, 0.4, 0.12);
  belly.position.set(0, 0.4, 0.34);
  body.add(belly);

  const headG = new THREE.Group();
  headG.position.set(0, 1.02, 0);
  body.add(headG);
  const head = new THREE.Mesh(GEO.sphere, feathers);
  head.scale.set(0.42, 0.38, 0.4);
  head.castShadow = true;
  headG.add(head);
  for (const x of [-0.18, 0.18]) {
    const eye = new THREE.Mesh(GEO.sphere, eyeM);
    eye.scale.set(0.16, 0.17, 0.1);
    eye.position.set(x, 0.02, 0.34);
    headG.add(eye);
    const pupil = new THREE.Mesh(GEO.sphere, basicMat(0x1a1410));
    pupil.scale.set(0.07, 0.08, 0.06);
    pupil.position.set(x, 0.02, 0.42);
    headG.add(pupil);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), light);
    disc.position.set(x, 0.02, 0.33);
    headG.add(disc);
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), feathers);
    tuft.position.set(x * 0.9, 0.34, 0);
    tuft.rotation.z = x > 0 ? -0.3 : 0.3;
    headG.add(tuft);
  }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), mat(0xd9a441));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.1, 0.42);
  headG.add(beak);
  const wingL = new THREE.Mesh(GEO.sphere, mat(0x6b5c44));
  wingL.scale.set(0.08, 0.34, 0.2);
  wingL.position.set(-0.44, 0.48, 0);
  wingL.rotation.z = 0.2;
  body.add(wingL);
  const wingR = wingL.clone();
  wingR.position.x = 0.44;
  wingR.rotation.z = -0.2;
  body.add(wingR);
  const tail = box(0.3, 0.08, 0.36, feathers, 0, 0.22, -0.4);
  tail.rotation.x = -0.4;
  body.add(tail);

  root.userData.update = (dt, t) => {
    headG.rotation.y = Math.sin(t * 0.6) * 0.28;
    headG.rotation.z = Math.sin(t * 0.9) * 0.04;
    body.position.y = 0.5 + Math.sin(t * 1.2) * 0.01;
  };
  return root;
}

// ------------------------------------------------------------------ OPREMA NA PSU
const EQUIP_COLORS = {
  collar_rope: 0x9c7a4a, collar_silver: 0xd9dde3, collar_bells: 0xb03a3a,
  vest_rain: 0x3f7fb0, vest_pockets: 0x8a6b45, vest_reflect: 0xf2d04b,
  hat_fisher: 0x5c6f4a, hat_helmet: 0xd9a441, hat_cap: 0xc4553f,
  glasses_read: 0x2b2b2b, glasses_sun: 0x2a2a2a, glasses_magnify: 0x9bd6e8,
  boots_rubber: 0x2f6f4a, boots_sneakers: 0xf2f2f2, boots_hiking: 0x6b4a2f,
};

export function updateDogEquipment(root, equipped = {}) {
  const p = root.userData.parts;
  if (!p || !p.equipBody) return;
  p.equipBody.clear();
  p.equipHead.clear();
  for (const leg of p.legs) {
    if (leg.boot) {
      leg.pivot.remove(leg.boot);
      leg.boot = null;
    }
  }

  if (equipped.collar) {
    const color = EQUIP_COLORS[equipped.collar] || 0xc4553f;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.045, 6, 16), mat(color));
    ring.position.set(0, 0.77, 0.355);
    ring.rotation.x = -0.3;
    p.equipBody.add(ring);
    if (equipped.collar === 'collar_bells') {
      for (const x of [-0.14, 0.14]) {
        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mat(0xf2c14e, { emissive: 0x4a3200, emissiveIntensity: 0.4 }));
        bell.position.set(x, 0.63, 0.5);
        p.equipBody.add(bell);
      }
    } else {
      const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10), mat(0xf2c14e));
      tag.rotation.x = Math.PI / 2;
      tag.position.set(0, 0.63, 0.5);
      p.equipBody.add(tag);
    }
  }

  if (equipped.vest) {
    const color = EQUIP_COLORS[equipped.vest] || 0x8a6b45;
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.62), mat(color));
    vest.position.set(0, 0.63, 0.02);
    vest.castShadow = true;
    p.equipBody.add(vest);
    const stripe = box(0.55, 0.07, 0.63, mat(0xf7f0e0), 0, 0.7, 0.02);
    p.equipBody.add(stripe);
    if (equipped.vest === 'vest_pockets') {
      for (const x of [-0.16, 0.16]) {
        const pocket = box(0.16, 0.12, 0.04, mat(0x6b5238), x, 0.55, 0.34);
        p.equipBody.add(pocket);
      }
    }
    if (equipped.vest === 'vest_reflect') {
      const band = box(0.56, 0.06, 0.64, mat(0xf2f2f2, { emissive: 0x666666, emissiveIntensity: 0.5 }), 0, 0.58, 0.02);
      p.equipBody.add(band);
    }
  }

  if (equipped.hat) {
    const color = EQUIP_COLORS[equipped.hat] || 0x5c6f4a;
    if (equipped.hat === 'hat_fisher') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 12), mat(color));
      brim.position.set(0, 0.26, 0.0);
      p.equipHead.add(brim);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.22, 12), mat(color));
      crown.position.set(0, 0.36, 0);
      p.equipHead.add(crown);
    } else if (equipped.hat === 'hat_helmet') {
      const helm = new THREE.Mesh(GEO.sphere, mat(color));
      helm.scale.set(0.26, 0.18, 0.26);
      helm.position.set(0, 0.24, 0);
      p.equipHead.add(helm);
      const strap = box(0.02, 0.16, 0.02, mat(0x3a3028), -0.22, 0.1, 0.12);
      p.equipHead.add(strap);
    } else {
      const visor = box(0.38, 0.03, 0.24, mat(color), 0, 0.19, 0.12);
      p.equipHead.add(visor);
      const crown = new THREE.Mesh(GEO.sphere, mat(color));
      crown.scale.set(0.21, 0.14, 0.21);
      crown.position.set(0, 0.25, 0);
      p.equipHead.add(crown);
    }
  }

  if (equipped.glasses) {
    const lensColor = equipped.glasses === 'glasses_magnify' ? 0xbfeaf5 : 0x26323a;
    for (const x of [-0.09, 0.09]) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 6, 14), mat(0x24201b));
      frame.position.set(x, 0.065, 0.195);
      p.equipHead.add(frame);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.066, 14), new THREE.MeshLambertMaterial({ color: lensColor, transparent: true, opacity: 0.55 }));
      lens.position.set(x, 0.065, 0.196);
      p.equipHead.add(lens);
    }
    const bridge = box(0.06, 0.012, 0.012, mat(0x24201b), 0, 0.065, 0.2);
    p.equipHead.add(bridge);
  }

  if (equipped.boots) {
    const color = EQUIP_COLORS[equipped.boots] || 0x2f6f4a;
    for (const leg of p.legs) {
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.23), mat(color));
      boot.position.set(0, -0.4, 0.03);
      boot.castShadow = true;
      leg.pivot.add(boot);
      leg.boot = boot;
    }
  }
}

// ------------------------------------------------------------------ ŠKRINJA / POSLASTICA / OBRUČ
export function createChest() {
  const g = new THREE.Group();
  const wood = mat(0x7a5636);
  const gold = mat(0xd9b04a, { emissive: 0x3a2a00, emissiveIntensity: 0.3 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.68), wood);
  base.position.y = 0.28;
  base.castShadow = true;
  g.add(base);
  for (const x of [-0.32, 0.32]) {
    const band = box(0.06, 0.54, 0.72, gold, x, 0.28, 0);
    g.add(band);
  }
  const lid = new THREE.Group();
  lid.position.set(0, 0.53, -0.34);
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.16, 0.7), wood);
  lidMesh.position.set(0, 0.08, 0.34);
  lidMesh.castShadow = true;
  lid.add(lidMesh);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.08), gold);
  lock.position.set(0, 0.0, 0.69);
  g.add(lock);
  g.add(lid);
  g.userData.lid = lid;
  const glow = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.85, 24), new THREE.MeshBasicMaterial({ color: 0xffce7a, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.03;
  g.add(glow);
  g.userData.glow = glow;
  return g;
}

const TREAT_COLORS = {
  kolacic: 0xd9a441, riblja: 0x7fc5d0, buhtla: 0xe8c99b, medenjak: 0xc98b3f, suseno: 0xb05a3a, zvjezdica: 0xffe066,
};
export function createTreat(treatId) {
  const g = new THREE.Group();
  const color = TREAT_COLORS[treatId] || 0xffce7a;
  const m = mat(color, { emissive: color, emissiveIntensity: 0.18 });
  if (treatId === 'riblja') {
    const body = new THREE.Mesh(GEO.sphere, m);
    body.scale.set(0.16, 0.09, 0.3);
    g.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 4), m);
    tail.rotation.x = -Math.PI / 2;
    tail.position.z = -0.28;
    g.add(tail);
  } else if (treatId === 'zvjezdica') {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), m);
    star.position.y = 0.18;
    g.add(star);
  } else if (treatId === 'kolacic') {
    const cookie = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), m);
    cookie.rotation.x = Math.PI / 2;
    cookie.position.y = 0.2;
    g.add(cookie);
    for (const [x, y] of [[-0.06, 0.04], [0.06, -0.03], [0.02, 0.08]]) {
      const chip = new THREE.Mesh(GEO.sphere, mat(0x4a3020));
      chip.scale.setScalar(0.025);
      chip.position.set(x, 0.2 + y, 0.04);
      g.add(chip);
    }
  } else if (treatId === 'buhtla') {
    const bun = new THREE.Mesh(GEO.sphere, m);
    bun.scale.set(0.15, 0.13, 0.15);
    bun.position.y = 0.2;
    g.add(bun);
    const jam = new THREE.Mesh(GEO.sphere, mat(0xc4553f));
    jam.scale.set(0.06, 0.03, 0.06);
    jam.position.y = 0.32;
    g.add(jam);
  } else if (treatId === 'medenjak') {
    const cake = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.18), m);
    cake.position.y = 0.2;
    g.add(cake);
  } else {
    const meat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.18), m);
    meat.position.y = 0.2;
    g.add(meat);
  }
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 18), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.03;
  g.add(halo);
  g.userData.halo = halo;
  return g;
}

export function createHoop(index = 0) {
  const colors = [0xffce7a, 0x7ac77d, 0x6fc3ff, 0xff8a65, 0xd28dff];
  const color = colors[index % colors.length];
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.11, 8, 22), new THREE.MeshBasicMaterial({ color }));
  ring.position.y = 1.8;
  g.add(ring);
  const glow = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.24, 8, 22), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18 }));
  glow.position.y = 1.8;
  g.add(glow);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.7, 6), mat(0x5a432c));
  post.position.set(1.2, 0.35, 0);
  g.add(post);
  g.userData.ring = ring;
  g.userData.index = index;
  return g;
}

// ------------------------------------------------------------------ KOZA / BIKER / AVION / PATKA
export function createGoat(look = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const fur = mat(look.fur || 0xd7cbb8);
  const horn = mat(look.horn || 0x8a7a5e);
  const dark = mat(0x4a3a2a);

  const torso = new THREE.Mesh(GEO.sphere, fur);
  torso.scale.set(0.24, 0.24, 0.42);
  torso.position.y = 0.55;
  torso.castShadow = true;
  body.add(torso);

  const neck = new THREE.Mesh(GEO.sphere, fur);
  neck.scale.set(0.16, 0.24, 0.18);
  neck.position.set(0, 0.72, 0.32);
  body.add(neck);
  const headG = new THREE.Group();
  headG.position.set(0, 0.86, 0.42);
  body.add(headG);
  const head = new THREE.Mesh(GEO.sphere, fur);
  head.scale.set(0.17, 0.16, 0.22);
  headG.add(head);
  const snout = new THREE.Mesh(GEO.sphere, fur);
  snout.scale.set(0.1, 0.09, 0.12);
  snout.position.set(0, -0.04, 0.19);
  headG.add(snout);
  for (const x of [-0.1, 0.1]) {
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.26, 5), horn);
    h.position.set(x, 0.2, -0.02);
    h.rotation.z = x > 0 ? -0.35 : 0.35;
    headG.add(h);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), fur);
    ear.position.set(x * 1.35, 0.08, -0.02);
    ear.rotation.z = x > 0 ? -0.9 : 0.9;
    headG.add(ear);
    const eye = new THREE.Mesh(GEO.eye, basicMat(0x2a2118));
    eye.scale.setScalar(0.6);
    eye.position.set(x * 0.65, 0.02, 0.16);
    headG.add(eye);
  }
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 4), dark);
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.18, 0.18);
  headG.add(beard);

  for (const [x, z] of [[-0.15, 0.28], [0.15, 0.28], [-0.15, -0.28], [0.15, -0.28]]) {
    body.add(box(0.07, 0.42, 0.08, fur, x, 0.22, z));
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 5), fur);
  tail.position.set(0, 0.72, -0.42);
  tail.rotation.x = -0.8;
  body.add(tail);

  root.userData.update = (dt, t) => {
    headG.rotation.y = Math.sin(t * 0.9 + look.fur) * 0.3;
    body.position.y = Math.sin(t * 2.2 + (look.fur || 0)) * 0.015;
  };
  return root;
}

export function createBiker(npc) {
  const l = npc.look || {};
  const root = new THREE.Group();
  const bike = new THREE.Group();
  root.add(bike);
  const metal = mat(0x2b2b2b);
  const chrome = mat(0xb8bcc0, { emissive: 0x222222, emissiveIntensity: 0.2 });
  const paint = mat(l.bike || 0x1f1f1f);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 1.9), paint);
  frame.position.y = 0.62;
  bike.add(frame);
  const tank = new THREE.Mesh(GEO.sphere, paint);
  tank.scale.set(0.28, 0.22, 0.5);
  tank.position.set(0, 0.82, 0.35);
  bike.add(tank);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.7), mat(0x3a2a20));
  seat.position.set(0, 0.84, -0.35);
  bike.add(seat);
  const wheels = [];
  for (const z of [0.85, -0.85]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.12, 8, 16), metal);
    w.rotation.y = Math.PI / 2;
    w.position.set(0, 0.42, z);
    bike.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 8), chrome);
    hub.rotation.z = Math.PI / 2;
    hub.position.copy(w.position);
    bike.add(hub);
    wheels.push(w);
  }
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), chrome);
  fork.position.set(0, 0.95, 0.85);
  fork.rotation.x = 0.35;
  bike.add(fork);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), chrome);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.25, 0.8);
  bike.add(bar);
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }));
  light.position.set(0, 1.1, 1.0);
  bike.add(light);

  const rider = new THREE.Group();
  rider.position.set(0, 0.9, -0.2);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.55, 0.26), mat(l.shirt || 0x2b2b2b));
  torso.position.y = 0.32;
  rider.add(torso);
  const head = new THREE.Mesh(GEO.sphere, mat(l.skin || 0xd8a179));
  head.scale.setScalar(0.15);
  head.position.set(0, 0.72, 0.02);
  rider.add(head);
  const helmet = new THREE.Mesh(GEO.sphere, mat(l.helmet || 0xc4553f));
  helmet.scale.set(0.19, 0.16, 0.19);
  helmet.position.set(0, 0.76, 0);
  rider.add(helmet);
  for (const x of [-0.18, 0.18]) {
    const arm = box(0.09, 0.09, 0.55, mat(l.shirt || 0x2b2b2b), x, 0.4, 0.25);
    arm.rotation.x = 0.4;
    rider.add(arm);
    const leg = box(0.12, 0.4, 0.14, mat(l.pants || 0x242424), x * 1.1, 0.0, 0.05);
    rider.add(leg);
  }
  bike.add(rider);

  root.userData.update = (dt, t) => {
    root.position.y = Math.sin(t * 8) * 0.012;
    for (const w of wheels) w.rotation.x -= dt * 8;
    rider.rotation.z = Math.sin(t * 2) * 0.02;
  };
  return root;
}

export function createPlane(color = 0xf2f2f2) {
  const g = new THREE.Group();
  const white = mat(color);
  const dark = mat(0x2f3a46);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.32, 5.2, 10), white);
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 1.2, 0);
  body.castShadow = true;
  g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 10), white);
  nose.rotation.z = -Math.PI / 2;
  nose.position.set(2.95, 1.2, 0);
  g.add(nose);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 1.5), white);
  wing.position.set(0, 1.45, 0);
  wing.castShadow = true;
  g.add(wing);
  const tailWing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 2.2), white);
  tailWing.position.set(-2.2, 1.5, 0);
  g.add(tailWing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 1.4), white);
  tail.position.set(-2.6, 1.2, 0);
  g.add(tail);
  const prop = new THREE.Group();
  prop.position.set(3.4, 1.2, 0);
  for (const a of [0, Math.PI / 2]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 0.1), dark);
    blade.rotation.x = a;
    prop.add(blade);
  }
  g.add(prop);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshLambertMaterial({ color: 0x4a6d7a, transparent: true, opacity: 0.65 }));
  cockpit.scale.set(0.7, 0.7, 0.9);
  cockpit.position.set(0.8, 1.42, 0);
  g.add(cockpit);
  for (const [x, z] of [[1.6, 1.0], [-1.6, 1.0], [-1.6, -1.0], [1.6, -1.0]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 8), dark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.42, z);
    g.add(wheel);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.7, 0.07), dark);
    strut.position.set(x, 0.8, z);
    g.add(strut);
  }
  g.userData.prop = prop;
  g.userData.update = (dt, t) => {
    prop.rotation.x += dt * 2;
  };
  return g;
}

export function createDuck() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(GEO.sphere, mat(0xe8e4dc));
  body.scale.set(0.28, 0.22, 0.42);
  body.position.y = 0.25;
  g.add(body);
  const head = new THREE.Mesh(GEO.sphere, mat(0x3f6b3a));
  head.scale.setScalar(0.16);
  head.position.set(0, 0.48, 0.3);
  g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 5), mat(0xe8a33d));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.46, 0.47);
  g.add(beak);
  for (const x of [-0.07, 0.07]) {
    const eye = new THREE.Mesh(GEO.eye, basicMat(0x1a1410));
    eye.scale.setScalar(0.5);
    eye.position.set(x, 0.52, 0.42);
    g.add(eye);
  }
  g.userData.update = (dt, t) => {
    g.position.y = Math.sin(t * 3) * 0.03;
    g.rotation.z = Math.sin(t * 1.5) * 0.05;
  };
  return g;
}

export { box, mat };


