// Dilj gora — regija za istraživanje sjeverno od Vinogorja: brda pod šumom, planinarski puteljci
// s markacijama, planinarski dom, jezero Ljeskove vode, Djevojački most, izvor Bazovac,
// vrh Čardak (421 m), lugarnica, hajdučka pećina i zaboravljeno Torbarevo sklonište.
// Teren i mjesta su u dilj-teren.js (dijele ih sadržaj i testovi).
import * as THREE from 'three';
import { boxCollider, circleCollider, attachPhysics } from './physics.js';
import { makeWaterMaterial } from './water.js';
import { papratGeo, papratMat, cvijetGeo, raslinjeMat, litica, slap, stijenaGeo } from './prizori.js';
import { povrsina } from './povrsine.js';
import {
  DILJ_BOUNDS, MJESTA, POTOK, STAZE, MOST, MOL, MOL_Y, JEZERO_Y,
  teren, diljTlo, tloMreze, uJezeru, distPolyline, naStazi, MREZA,
} from './dilj-teren.js';
import { naIgralistu } from './zabava-logika.js';
import { uzIgraliste } from './krajska-podaci.js';
import { DILJ_ZONES, DILJ_SPAWN, DILJ_KAMENJE, DILJ_SKRINJA, DILJ_PLOCE, DILJ_BONES, DILJ_NPCS, DILJ_QUESTS } from './dilj-sadrzaj.js';

// sve stvari s fiksnim mjestom na Dilju: šuma i kamenje ne rastu na njima (pravilo razmaka)
function zauzeto() {
  const out = [];
  for (const [x, z] of DILJ_BONES) out.push({ x, z });
  for (const n of DILJ_NPCS) if (n.region === 'dilj') out.push({ x: n.x, z: n.z });
  for (const q of DILJ_QUESTS) {
    for (const s of q.steps) {
      if ((s.region || q.region) !== 'dilj') continue;
      for (const k of ['spots', 'targets', 'points']) for (const p of s[k] || []) out.push(p);
      if (s.x != null) out.push({ x: s.x, z: s.z });
    }
  }
  for (const k of DILJ_KAMENJE) out.push(k);
  for (const p of DILJ_PLOCE) out.push(p);
  out.push(DILJ_SKRINJA, DILJ_SPAWN, { x: -2, z: 121 }, { x: -6, z: 30 }, { x: 26, z: 18 });
  return out;
}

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

function groundTexture() {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#b8b8b8';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 3600; i++) {
      const v = Math.random();
      ctx.fillStyle = v > 0.6 ? 'rgba(255,255,255,0.22)' : v > 0.3 ? 'rgba(60,60,60,0.22)' : 'rgba(150,140,110,0.2)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2 + Math.random() * 4);
    }
  });
}

function dirtTexture() {
  return makeCanvas(128, (ctx, s) => {
    ctx.fillStyle = '#9c7d55';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(120,92,60,0.5)' : 'rgba(190,165,120,0.45)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 3, 2 + Math.random() * 2);
    }
    // sitno kamenje i lišće na stazi
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(160,150,135,0.8)' : 'rgba(150,110,50,0.6)';
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function plankTexture() {
  return makeCanvas(128, (ctx, s) => {
    ctx.fillStyle = '#8a6440';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      ctx.fillStyle = 'rgba(50,30,15,0.55)';
      ctx.fillRect(0, y, s, 2);
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = 'rgba(70,45,25,0.25)';
        ctx.fillRect(Math.random() * s, y + 3 + Math.random() * 10, 10 + Math.random() * 30, 1);
      }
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

// ploča s tekstom (natpis, putokaz, poučna ploča)
function textBoard(lines, { w = 2.6, h = 0.7, bg = '#3b2d1f', color = '#ffe08a', size = 60 } = {}) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = Math.round((512 * h) / w);
  const c = cv.getContext('2d');
  c.fillStyle = bg;
  c.fillRect(0, 0, cv.width, cv.height);
  c.strokeStyle = 'rgba(255,255,255,0.25)';
  c.lineWidth = 6;
  c.strokeRect(4, 4, cv.width - 8, cv.height - 8);
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const list = [].concat(lines);
  let fs = Math.min(size, (cv.height - 16) / list.length / 1.15);
  c.font = `bold ${fs}px system-ui, sans-serif`;
  while (list.some((l) => c.measureText(l).width > cv.width - 36) && fs > 14) {
    fs -= 2;
    c.font = `bold ${fs}px system-ui, sans-serif`;
  }
  list.forEach((l, i) => c.fillText(l, cv.width / 2, cv.height / 2 + (i - (list.length - 1) / 2) * fs * 1.15));
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return new THREE.MeshLambertMaterial({ map: tex });
}

export function createDiljWorld(scene) {
  const root = new THREE.Group();
  root.name = 'diljWorld';
  scene.add(root);
  const colliders = [];
  const updaters = [];
  const lam = (color) => new THREE.MeshLambertMaterial({ color });
  const gy = (x, z) => diljTlo(x, z);
  // visina prepreke je apsolutna (fizika uspoređuje sa stopalima psa), pa se dodaje tlo
  const addBox = (cx, cz, w, d, rotY = 0, h = 6, opts = {}) => {
    const base = opts.base ?? gy(cx, cz);
    colliders.push(Object.assign(boxCollider(cx, cz, w, d, rotY, base + h, opts), { base }));
  };
  const addCircle = (cx, cz, r, h = 6, opts = {}) => {
    const base = opts.base ?? gy(cx, cz);
    colliders.push(Object.assign(circleCollider(cx, cz, r, base + h, opts), { base }));
  };
  const rand = (() => { let a = 4242421; return () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; })();
  const dummy = new THREE.Object3D();
  function instanced(geo, material, list, fn, shadow = true) {
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((p, i) => {
      fn(p, dummy);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.castShadow = shadow;
    im.receiveShadow = true;
    root.add(im);
    return im;
  }
  const B = DILJ_BOUNDS;

  // ---------------- teren: brda, dolina, korito potoka (boja po visini, strmini i stazama)
  const SIZE = MREZA.size;
  const SEG = MREZA.seg;
  const tGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  tGeo.rotateX(-Math.PI / 2);
  const pos = tGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color(0x6f9a45);
  const cMeadow = new THREE.Color(0x8fb257);
  const cForest = new THREE.Color(0x4d6e33);
  const cHigh = new THREE.Color(0x6b7f46);
  const cRock = new THREE.Color(0x8d8572);
  const cMud = new THREE.Color(0x7a6a48);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = teren(x, z);
    pos.setY(i, h);
    const sl = Math.hypot(teren(x + 1, z) - teren(x - 1, z), teren(x, z + 1) - teren(x, z - 1)) / 2;
    tmp.copy(cGrass);
    const forest = 0.5 + 0.5 * Math.sin(x * 0.05 + 0.7) * Math.cos(z * 0.045);
    tmp.lerp(cForest, Math.min(1, forest * 0.8));
    tmp.lerp(cHigh, Math.min(1, Math.max(0, (h - 18) / 30)));
    if (Math.hypot(x - MJESTA.cistina.x, z - MJESTA.cistina.z) < 24 || Math.hypot(x - MJESTA.podnozje.x, z - MJESTA.podnozje.z) < 22) tmp.lerp(cMeadow, 0.7);
    // strmi rub svijeta je pod šumom: gola stijena ondje izgleda kao smeđi zid iza drveća
    const vani = x < B.minX - 2 || x > B.maxX + 2 || z < B.minZ - 2 || z > B.maxZ + 2;
    tmp.lerp(vani ? cForest : cRock, Math.min(vani ? 0.8 : 1, Math.max(0, (sl - 0.55) * 1.6)));
    if (distPolyline(POTOK, x, z) < 1.6) tmp.lerp(cMud, 0.6);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tGeo.computeVertexNormals();
  const gtex = groundTexture();
  gtex.repeat.set(70, 70);
  const ground = new THREE.Mesh(tGeo, new THREE.MeshLambertMaterial({ map: gtex, vertexColors: true }));
  ground.receiveShadow = true;
  ground.name = 'diljTeren';
  root.add(ground);

  // ---------------- puteljci: zemljana traka koja prati teren
  const dirt = dirtTexture();
  const pathMat = new THREE.MeshLambertMaterial({ map: dirt, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const roads = [];
  for (const s of STAZE) {
    const verts = [];
    const uvs = [];
    const idx = [];
    let along = 0;
    const samples = [];
    for (let i = 0; i < s.pts.length - 1; i++) {
      const [ax, az] = s.pts[i];
      const [bx, bz] = s.pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az);
      const n = Math.max(1, Math.ceil(L / 1.2));
      for (let k = 0; k < n; k++) samples.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
      // za kartu i kopanje: svaki odsječak je zakrenuti pravokutnik
      roads.push({ x: (ax + bx) / 2, z: (az + bz) / 2, w: s.w, d: L + s.w * 0.6, rot: Math.atan2(bx - ax, bz - az), kind: 'trail' });
    }
    samples.push(s.pts[s.pts.length - 1]);
    samples.forEach(([x, z], k) => {
      const [nx, nz] = samples[Math.min(samples.length - 1, k + 1)];
      const [px, pz] = samples[Math.max(0, k - 1)];
      let dx = nx - px;
      let dz = nz - pz;
      const L = Math.hypot(dx, dz) || 1;
      dx /= L;
      dz /= L;
      // lagano vijuganje ruba staze
      const wob = 1 + 0.12 * Math.sin(k * 0.9 + s.w * 3);
      const hw = (s.w / 2) * wob;
      if (k > 0) along += Math.hypot(x - samples[k - 1][0], z - samples[k - 1][1]);
      for (const side of [-1, 1]) {
        const vx = x + -dz * hw * side;
        const vz = z + dx * hw * side;
        verts.push(vx, gy(vx, vz) + 0.1, vz);
        uvs.push(side < 0 ? 0 : s.w / 2.5, along / 2.5);
      }
      if (k > 0) {
        const a = (k - 1) * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, pathMat);
    m.receiveShadow = true;
    root.add(m);
  }

  // ---------------- natpisi i putokazi (dvije strane, čitljivo s obje)
  function sign(text, x, z, ry = 0, color = '#ffe08a', opts = {}) {
    const g = new THREE.Group();
    const mat = textBoard(text, { color, ...opts });
    const w = opts.w || 2.6;
    const h = opts.h || 0.7;
    for (const back of [false, true]) {
      const board = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      board.position.set(0, 1.3 + h / 2, back ? -0.012 : 0.012);
      if (back) board.rotation.y = Math.PI;
      g.add(board);
    }
    for (const sx of [-w / 2 + 0.15, w / 2 - 0.15]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.3 + h, 0.1), lam(0x5b4430));
      leg.position.set(sx, (1.3 + h) / 2, -0.02);
      g.add(leg);
    }
    g.position.set(x, gy(x, z), z);
    g.rotation.y = ry;
    root.add(g);
    addBox(x, z, w, 0.3, ry, 1.3 + h);
    return g;
  }
  // putokaz sa strelicama (planinarski, žuti)
  function putokaz(x, z, arrows) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.8, 8), lam(0x6b5236));
    pole.position.y = 1.4;
    g.add(pole);
    arrows.forEach(([text, dir], i) => {
      const mat = textBoard(text, { w: 1.7, h: 0.34, bg: '#f2d04b', color: '#3a2408', size: 40 });
      const a = new THREE.Group();
      for (const back of [false, true]) {
        const b = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.34), mat);
        b.position.set(0.85, 0, back ? -0.012 : 0.012);
        if (back) {
          b.rotation.y = Math.PI;
        }
        a.add(b);
      }
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.3, 3), lam(0xf2d04b));
      tip.rotation.z = -Math.PI / 2;
      tip.position.set(1.85, 0, 0);
      a.add(tip);
      a.position.y = 2.5 - i * 0.42;
      // dir = kut u ravnini (smjer u kojem strelica pokazuje: x = sin, z = cos)
      a.rotation.y = dir - Math.PI / 2;
      g.add(a);
    });
    g.position.set(x, gy(x, z), z);
    root.add(g);
    addCircle(x, z, 0.2, 2.8);
  }
  const prema = (fx, fz, tx, tz) => Math.atan2(tx - fx, tz - fz);

  // ---------------- šuma: hrast, bukva, smreka (ne na stazama, livadama ni kod kuća)
  const CIST = [
    { ...MJESTA.podnozje, r: 18 }, { ...MJESTA.dom, r: 15 }, { ...MJESTA.lugarnica, r: 9 }, { ...MJESTA.cardak, r: 11 },
    { ...MJESTA.skloniste, r: 8 }, { ...MJESTA.cistina, r: 21 }, { ...MJESTA.paprat, r: 9 }, { ...MJESTA.bukva, r: 7 },
    { ...MJESTA.pecina, r: 7 }, { ...MJESTA.izvor, r: 6 }, { ...MJESTA.slap, r: 7 }, { ...MJESTA.klupa, r: 6 },
    { ...MJESTA.meda, r: 4 }, { x: 32, z: 20, r: 7 }, { ...MJESTA.most, r: 6 },
  ];
  const fiksno = zauzeto();
  const slobodno = (x, z, r) => !fiksno.some((p) => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && Math.hypot(p.x - x, p.z - z) < r);
  const trees = [];
  const markTrees = [];
  // markacije: crveno-bijeli krug na stablu uz stazu, svakih ~14 m
  for (const s of STAZE) {
    if (s.id === 'greben') continue; // zarasla staza nema markacija (to je dio tajne)
    let acc = 7;
    for (let i = 0; i < s.pts.length - 1; i++) {
      const [ax, az] = s.pts[i];
      const [bx, bz] = s.pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az);
      for (let t = acc; t < L; t += 14) {
        const side = (markTrees.length % 2) * 2 - 1;
        const dx = (bx - ax) / L;
        const dz = (bz - az) / L;
        const off = s.w / 2 + 1.5;
        const x = ax + dx * t + -dz * off * side;
        const z = az + dz * t + dx * off * side;
        if (CIST.some((c) => Math.hypot(c.x - x, c.z - z) < c.r * 0.7)) continue;
        if (uJezeru(x, z) || distPolyline(POTOK, x, z) < 2.2 || !slobodno(x, z, 3)) continue;
        const face = Math.atan2(-(-dz * side), -(dx * side)); // prema stazi
        markTrees.push({ x, z, face });
        trees.push({ x, z, s: 0.95, type: 0, m: 1, r: x, mark: true });
      }
      acc = (acc + L) % 14;
    }
  }
  const okTree = (x, z, inside) => {
    if (naStazi(x, z, 1.8)) return false;
    if (!slobodno(x, z, 3)) return false;
    if (uJezeru(x, z) || Math.hypot(x - MJESTA.jezero.x, z - MJESTA.jezero.z) < MJESTA.jezero.r + 3.5) return false;
    if (distPolyline(POTOK, x, z) < 2.6) return false;
    if (CIST.some((c) => Math.hypot(c.x - x, c.z - z) < c.r)) return false;
    if (inside && (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2)) return false;
    return true;
  };
  // gusta šuma unutra (stabla imaju sudar), rjeđa izvan granica (samo ukras do obzora)
  const grid = new Map();
  const key = (x, z) => `${Math.floor(x / 5)},${Math.floor(z / 5)}`;
  const near = (x, z, d) => {
    const cx = Math.floor(x / 5);
    const cz = Math.floor(z / 5);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of grid.get(`${cx + i},${cz + j}`) || []) if (Math.hypot(t.x - x, t.z - z) < d) return true;
    return false;
  };
  for (const t of trees) {
    const k = key(t.x, t.z);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(t);
  }
  for (let i = 0; i < 26000 && trees.length < 1350; i++) {
    const x = B.minX + rand() * (B.maxX - B.minX);
    const z = B.minZ + rand() * (B.maxZ - B.minZ);
    if (!okTree(x, z, true)) continue;
    // na podnožju i čistinama rjeđe
    const dens = 0.55 + 0.45 * Math.sin(x * 0.05 + 0.7) * Math.cos(z * 0.045);
    if (rand() > 0.35 + dens * 0.65) continue;
    if (near(x, z, 4.4)) continue;
    const h = tloMreze(x, z);
    const type = h > 26 ? (rand() < 0.5 ? 2 : 1) : rand() < 0.5 ? 0 : rand() < 0.75 ? 1 : 2;
    const t = { x, z, s: 0.85 + rand() * 0.5, type, m: Math.floor(rand() * 3), r: rand() * 6 };
    trees.push(t);
    const k = key(x, z);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(t);
  }
  const outer = [];
  for (let i = 0; i < 9000 && outer.length < 900; i++) {
    const x = -205 + rand() * 410;
    const z = -205 + rand() * 410;
    if (x > B.minX - 1 && x < B.maxX + 1 && z > B.minZ - 1 && z < B.maxZ + 1) continue;
    if (z > 150 && Math.abs(x) < 40) continue; // pogled prema jugu ostaje otvoren
    outer.push({ x, z, s: 1 + rand() * 0.6, type: rand() < 0.6 ? 0 : rand() < 0.5 ? 1 : 2, m: Math.floor(rand() * 3), r: rand() * 6 });
  }
  // igralište s krticama i Ježev proplanak ostaju čisti (miče se tek ovdje, da raspored ostale šume ostane isti)
  const zaMaknuti = trees.filter((t) => naIgralistu('dilj', t.x, t.z, 3) || uzIgraliste('dilj', t.x, t.z, 4.5));
  for (const t of zaMaknuti) trees.splice(trees.indexOf(t), 1);
  const allTrees = [...trees, ...outer];
  const trunkMat = lam(0x5b4430);
  const beechTrunkMat = lam(0x9a968a);
  const oakMats = [lam(0x3f6b34), lam(0x4a7a3a), lam(0x355f2e)];
  const beechMats = [lam(0x5f8f3c), lam(0x6d9a45), lam(0x557f36)];
  const spruceMat = lam(0x2c4f34);
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.45, 3.2, 7);
  const crownGeo = new THREE.IcosahedronGeometry(1.9, 1);
  const coneGeo = new THREE.ConeGeometry(1.7, 3.2, 8);
  const ty = (p) => tloMreze(p.x, p.z);
  // hrast (0)
  const oaks = allTrees.filter((t) => t.type === 0);
  instanced(trunkGeo, trunkMat, oaks, (p, d) => { d.position.set(p.x, ty(p) + 1.6 * p.s, p.z); d.rotation.set(0, p.r, 0); d.scale.set(p.s, p.s, p.s); });
  for (let m = 0; m < 3; m++) {
    const list = oaks.filter((o) => o.m === m);
    instanced(crownGeo, oakMats[m], list, (p, d) => { d.position.set(p.x, ty(p) + 3.9 * p.s, p.z); d.rotation.set(p.r, p.r * 2, 0); d.scale.set(1.25 * p.s, 1.0 * p.s, 1.25 * p.s); });
    instanced(crownGeo, oakMats[(m + 1) % 3], list, (p, d) => { d.position.set(p.x + 0.9 * p.s, ty(p) + 3.3 * p.s, p.z - 0.6 * p.s); d.rotation.set(p.r * 0.5, p.r, 0); d.scale.set(0.8 * p.s, 0.7 * p.s, 0.8 * p.s); });
  }
  // bukva (1): svijetla kora, viša i uža krošnja
  const beeches = allTrees.filter((t) => t.type === 1);
  instanced(trunkGeo, beechTrunkMat, beeches, (p, d) => { d.position.set(p.x, ty(p) + 2.2 * p.s, p.z); d.rotation.set(0, p.r, 0); d.scale.set(0.75 * p.s, 1.4 * p.s, 0.75 * p.s); });
  for (let m = 0; m < 3; m++) {
    const list = beeches.filter((o) => o.m === m);
    instanced(crownGeo, beechMats[m], list, (p, d) => { d.position.set(p.x, ty(p) + 5.4 * p.s, p.z); d.rotation.set(p.r, p.r * 2, 0); d.scale.set(1.0 * p.s, 1.35 * p.s, 1.0 * p.s); });
  }
  // smreka (2)
  const spruces = allTrees.filter((t) => t.type === 2);
  instanced(new THREE.CylinderGeometry(0.18, 0.26, 2, 6), trunkMat, spruces, (p, d) => { d.position.set(p.x, ty(p) + 1 * p.s, p.z); d.rotation.set(0, 0, 0); d.scale.setScalar(p.s); });
  for (const [yy, sc] of [[2.4, 1], [3.9, 0.78], [5.2, 0.55]]) {
    instanced(coneGeo, spruceMat, spruces, (p, d) => { d.position.set(p.x, ty(p) + yy * p.s, p.z); d.rotation.set(0, p.r, 0); d.scale.set(sc * p.s, sc * p.s, sc * p.s); });
  }
  for (const t of trees) addCircle(t.x, t.z, (t.type === 2 ? 0.4 : 0.55) * t.s, 6, { kind: 'tree' });
  // markacije: bijeli krug s crvenim prstenom na kori, okrenut prema stazi
  const markGeoW = new THREE.CircleGeometry(0.16, 16);
  const markGeoR = new THREE.RingGeometry(0.16, 0.27, 20);
  const markWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const markRed = new THREE.MeshBasicMaterial({ color: 0xd0302a, side: THREE.DoubleSide });
  const markPose = (p, d, out) => {
    const r = 0.36;
    d.position.set(p.x + Math.sin(p.face) * (r + out), tloMreze(p.x, p.z) + 1.7, p.z + Math.cos(p.face) * (r + out));
    d.rotation.set(0, p.face, 0);
    d.scale.setScalar(1);
  };
  instanced(markGeoR, markRed, markTrees, (p, d) => markPose(p, d, 0.035), false);
  instanced(markGeoW, markWhite, markTrees, (p, d) => markPose(p, d, 0.04), false);

  // ---------------- grmlje, paprat, kamenje, gljive i cvijeće
  const bushes = [];
  for (let i = 0; i < 4000 && bushes.length < 420; i++) {
    const x = B.minX + rand() * (B.maxX - B.minX);
    const z = B.minZ + rand() * (B.maxZ - B.minZ);
    if (!okTree(x, z, true) || near(x, z, 1.6)) continue;
    bushes.push({ x, z, s: 0.6 + rand() * 0.7, r: rand() * 6 });
  }
  const naProplanku = (p) => uzIgraliste('dilj', p.x, p.z, 3.5);
  instanced(new THREE.IcosahedronGeometry(0.8, 0), lam(0x4f7a35), bushes.filter((p) => !naProplanku(p)), (p, d) => { d.position.set(p.x, tloMreze(p.x, p.z) + 0.35 * p.s, p.z); d.rotation.set(p.r, p.r * 1.3, 0); d.scale.set(p.s * 1.2, p.s * 0.75, p.s); });
  // paprat: puno je u paprat dolini, malo po šumi
  const ferns = [];
  for (let i = 0; i < 6000 && ferns.length < 700; i++) {
    const inValley = i % 3 !== 0;
    const x = inValley ? MJESTA.paprat.x + (rand() - 0.5) * 60 : B.minX + rand() * (B.maxX - B.minX);
    const z = inValley ? MJESTA.paprat.z + (rand() - 0.5) * 50 : B.minZ + rand() * (B.maxZ - B.minZ);
    if (naStazi(x, z, 0.6) || uJezeru(x, z) || Math.hypot(x - MJESTA.paprat.x, z - MJESTA.paprat.z) < 3.5) continue;
    if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1) continue;
    ferns.push({ x, z, s: 0.7 + rand() * 0.7, r: rand() * 6 });
  }
  instanced(papratGeo(), papratMat(), ferns.filter((p) => !naProplanku(p)), (p, d) => { d.position.set(p.x, tloMreze(p.x, p.z) - 0.02, p.z); d.rotation.set(0, p.r, 0); d.scale.setScalar(p.s); }, false);
  // kamenje (sitno je ukras, veliko ima sudar)
  const rocks = [];
  for (let i = 0; i < 3000 && rocks.length < 260; i++) {
    const x = B.minX + rand() * (B.maxX - B.minX);
    const z = B.minZ + rand() * (B.maxZ - B.minZ);
    if (naStazi(x, z, 0.8) || uJezeru(x, z) || !slobodno(x, z, 2.5) || naIgralistu('dilj', x, z, 1.5) || CIST.some((c) => Math.hypot(c.x - x, c.z - z) < c.r * 0.8) || near(x, z, 1.8)) continue;
    const big = rand() < 0.18;
    rocks.push({ x, z, s: big ? 1.1 + rand() * 0.9 : 0.25 + rand() * 0.4, r: rand() * 6, big });
  }
  for (const p of rocks.filter(naProplanku)) rocks.splice(rocks.indexOf(p), 1);
  instanced(new THREE.DodecahedronGeometry(0.8, 0), lam(0x8e877a), rocks, (p, d) => { d.position.set(p.x, tloMreze(p.x, p.z) + 0.2 * p.s, p.z); d.rotation.set(p.r, p.r * 2, p.r * 0.5); d.scale.set(p.s * 1.2, p.s * 0.7, p.s); });
  for (const r of rocks) if (r.big) addCircle(r.x, r.z, 0.8 * r.s, 0.75 * r.s, { top: true });
  const shrooms = [];
  for (let i = 0; i < 400 && shrooms.length < 120; i++) {
    const x = B.minX + rand() * (B.maxX - B.minX);
    const z = B.minZ + rand() * (B.maxZ - B.minZ);
    if (naStazi(x, z, 0.3) || uJezeru(x, z)) continue;
    shrooms.push({ x, z, s: 0.6 + rand() * 0.7, red: rand() < 0.35 });
  }
  const capGeo = new THREE.SphereGeometry(0.16, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  instanced(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 6), lam(0xf2ead8), shrooms, (p, d) => { d.position.set(p.x, tloMreze(p.x, p.z) + 0.11 * p.s, p.z); d.rotation.set(0, 0, 0); d.scale.setScalar(p.s); }, false);
  instanced(capGeo, lam(0xc4553f), shrooms.filter((s) => s.red), (p, d) => { d.position.set(p.x, tloMreze(p.x, p.z) + 0.2 * p.s, p.z); d.rotation.set(0, 0, 0); d.scale.setScalar(p.s); }, false);
  instanced(capGeo, lam(0x8a5a32), shrooms.filter((s) => !s.red), (p, d) => { d.position.set(p.x, tloMreze(p.x, p.z) + 0.2 * p.s, p.z); d.rotation.set(0, 0, 0); d.scale.setScalar(p.s); }, false);
  const flowerCols = [0xf2d04b, 0xe86a8a, 0xffffff, 0xb07ad9];
  for (let c = 0; c < 4; c++) {
    const list = [];
    for (let i = 0; i < 260; i++) {
      const meadow = i % 2 ? MJESTA.cistina : MJESTA.podnozje;
      const x = meadow.x + (rand() - 0.5) * 44;
      const z = meadow.z + (rand() - 0.5) * 40;
      if (naStazi(x, z, 0.2) || z > B.maxZ) continue;
      list.push({ x, z });
    }
    instanced(cvijetGeo(flowerCols[c], c === 0 ? 0xd98a1e : 0xf6d24e, 0.24), raslinjeMat(), list, (p, d) => { d.position.set(p.x, tloMreze(p.x, p.z), p.z); d.rotation.set(0, p.x * 7, 0); d.scale.setScalar(1); }, false);
  }

  // ---------------- jezero Ljeskove vode, Mijin mol, stolovi za izletnike
  const J = MJESTA.jezero;
  const lake = new THREE.Mesh(new THREE.CircleGeometry(J.r, 40), makeWaterMaterial({ shore: { kind: 'circle', x: J.x, z: J.z, r: J.r - 0.3 }, shallow: 0x4f8f7e, deep: 0x2c5f62, flow: [0.03, 0.02], scale: 1.6, opacity: 0.92 }));
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(J.x, JEZERO_Y, J.z);
  root.add(lake);
  const reeds = [];
  for (let i = 0; i < 70; i++) {
    const a = rand() * Math.PI * 2;
    const r = J.r - 0.8 + rand() * 2.2;
    const x = J.x + Math.cos(a) * r;
    const z = J.z + Math.sin(a) * r;
    if (Math.abs(x - 37) < 4 && Math.abs(z - 17) < 4) continue;
    reeds.push({ x, z, s: 0.7 + rand() * 0.6 });
  }
  instanced(new THREE.CylinderGeometry(0.03, 0.04, 1.6, 4), lam(0x6b7f3a), reeds, (p, d) => { d.position.set(p.x, Math.max(JEZERO_Y, tloMreze(p.x, p.z)) + 0.8 * p.s - 0.2, p.z); d.rotation.set((p.x % 1) * 0.2, 0, (p.z % 1) * 0.2); d.scale.setScalar(p.s); }, false);
  const planks = plankTexture();
  const molMesh = new THREE.Mesh(new THREE.BoxGeometry(MOL.x2 - MOL.x1, 0.15, MOL.z2 - MOL.z1), new THREE.MeshLambertMaterial({ map: planks }));
  molMesh.position.set((MOL.x1 + MOL.x2) / 2, MOL_Y - 0.07, (MOL.z1 + MOL.z2) / 2);
  molMesh.receiveShadow = true;
  root.add(molMesh);
  for (const [px, pz] of [[MOL.x1 + 1.5, MOL.z1], [MOL.x2, MOL.z1], [MOL.x1 + 1.5, MOL.z2], [MOL.x2, MOL.z2]]) {
    const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2, 6), lam(0x5b4430));
    pile.position.set(px, MOL_Y - 0.9, pz);
    root.add(pile);
  }
  // čamac uz mol
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3, 0.5, 1.1), lam(0x3f6f9a));
  hull.position.y = 0.1;
  boat.add(hull);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 1.0), lam(0x8a6440));
  seat.position.y = 0.36;
  boat.add(seat);
  boat.position.set(38, JEZERO_Y, 13.2);
  root.add(boat);
  updaters.push((dt, t) => { boat.position.y = JEZERO_Y + Math.sin(t * 1.3) * 0.04; boat.rotation.z = Math.sin(t * 0.9) * 0.03; });
  function stol(x, z, ry = 0) {
    const g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.9), lam(0x8a6440));
    top.position.y = 0.8;
    top.castShadow = true;
    g.add(top);
    for (const sz of [-0.85, 0.85]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.35), lam(0x7a5636));
      bench.position.set(0, 0.45, sz);
      g.add(bench);
    }
    for (const sx of [-0.9, 0.9]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 1.9), lam(0x5b4430));
      leg.position.set(sx, 0.4, 0);
      g.add(leg);
    }
    g.position.set(x, gy(x, z), z);
    g.rotation.y = ry;
    root.add(g);
    addBox(x, z, 2.2, 2.0, ry, 0.85, { top: true });
  }
  stol(28, 23, 0.2);
  stol(31.5, 25.5, -0.3);
  sign('LJESKOVE VODE', 22, 23.5, Math.PI / 2 + 0.2, '#bfe8ff');

  // ---------------- planinarski dom „Đuro Pilar”
  const D = MJESTA.dom;
  const dom = new THREE.Group();
  const dy = gy(D.x, D.z);
  dom.position.set(D.x - 6, dy, D.z - 4);
  const stone = new THREE.Mesh(new THREE.BoxGeometry(10, 1.2, 7), lam(0x9a8f7e));
  stone.position.y = 0.6;
  stone.castShadow = true;
  stone.receiveShadow = true;
  dom.add(stone);
  const wood = new THREE.Mesh(new THREE.BoxGeometry(10, 2.6, 7), new THREE.MeshLambertMaterial({ map: plankTexture() }));
  wood.position.y = 2.5;
  wood.castShadow = true;
  dom.add(wood);
  const roof = gableRoof(11.4, 8.6, 3, 0x7a3b2a);
  roof.position.y = 3.8;
  dom.add(roof);
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.2, 0.8), lam(0x8a7a66));
  chim.position.set(3, 5.6, -1.5);
  dom.add(chim);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.1, 0.1), lam(0x4a2f1a));
  door.position.set(0, 2.25, 3.52);
  dom.add(door);
  for (const x of [-3.2, 3.2]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 0.1), new THREE.MeshLambertMaterial({ color: 0xffd98a, emissive: 0x6a4a10 }));
    win.position.set(x, 2.6, 3.52);
    dom.add(win);
  }
  // trijem s klupama
  const porch = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 2.2), new THREE.MeshLambertMaterial({ map: plankTexture() }));
  porch.position.set(0, 1.1, 4.6);
  dom.add(porch);
  root.add(dom);
  addBox(D.x - 6, D.z - 4, 10.2, 7.2, 0, 6, { base: dy });
  addBox(D.x - 6, D.z + 0.6, 10, 2.2, 0, 1.2, { base: dy, top: true });
  const domSign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.7), textBoard(['PLANINARSKI DOM „ĐURO PILAR”'], { w: 4.2, h: 0.7, color: '#ffe08a', size: 46 }));
  domSign.position.set(D.x - 6, dy + 3.45, D.z - 0.38);
  root.add(domSign);
  // dimnjak se puši
  const smoke = [];
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0xeeeeee, transparent: true, opacity: 0.35, depthWrite: false });
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 5), smokeMat);
    p.userData.o = i / 6;
    root.add(p);
    smoke.push(p);
  }
  updaters.push((dt, t) => {
    for (const p of smoke) {
      const k = (t * 0.25 + p.userData.o) % 1;
      p.position.set(D.x - 3 + k * 1.5, dy + 6.8 + k * 4, D.z - 5.5 - k * 0.8);
      p.scale.setScalar(0.6 + k * 1.6);
    }
  });
  // zastava na jarbolu
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6, 8), lam(0xf2efe8));
  pole.position.set(D.x + 2, dy + 3, D.z + 3);
  root.add(pole);
  addCircle(D.x + 2, D.z + 3, 0.15, 6);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), new THREE.MeshLambertMaterial({ color: 0xd94f3d, side: THREE.DoubleSide }));
  flag.position.set(D.x + 2.72, dy + 5.5, D.z + 3);
  root.add(flag);
  updaters.push((dt, t) => { flag.rotation.y = Math.sin(t * 2.2) * 0.25; });
  stol(D.x + 3, D.z + 8, 0.1);
  putokaz(D.x + 3.5, D.z + 1.5, [
    ['Ljeskove vode', prema(D.x, D.z, 32, 20)],
    ['Lugarnica', prema(D.x, D.z, -52, 12)],
    ['Izvor Bazovac', prema(D.x, D.z, 0, -20)],
    ['Podnožje', prema(D.x, D.z, -8, 54)],
  ]);

  // ---------------- podnožje: ulaz s ploče, putokaz, karta staza
  const P = MJESTA.podnozje;
  sign('DILJ GORA', P.x - 4.5, P.z + 6, 0, '#ffe08a');
  putokaz(P.x + 3.2, P.z - 4, [
    ['Planinarski dom', prema(P.x, P.z, -4, 88)],
    ['Paprat dolina', prema(P.x, P.z, -20, 100)],
    ['Klupa s pogledom', prema(P.x, P.z, 12, 100)],
  ]);

  // ---------------- lugarnica (šumareva kuća)
  const L = MJESTA.lugarnica;
  const ly = gy(L.x, L.z);
  const lug = new THREE.Group();
  lug.position.set(L.x - 3, ly, L.z - 4);
  const lb = new THREE.Mesh(new THREE.BoxGeometry(5, 2.6, 4), lam(0x7a5c3d));
  lb.position.y = 1.3;
  lb.castShadow = true;
  lug.add(lb);
  const lr = gableRoof(5.8, 4.8, 1.6, 0x3f5a35);
  lr.position.y = 2.6;
  lug.add(lr);
  const ld = new THREE.Mesh(new THREE.BoxGeometry(1, 1.9, 0.08), lam(0x4a2f1a));
  ld.position.set(0, 0.95, 2.02);
  lug.add(ld);
  root.add(lug);
  addBox(L.x - 3, L.z - 4, 5.2, 4.2, 0, 4.2, { base: ly });
  // drva za ogrjev
  const logs = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1, 0.9), lam(0x8a6440));
  logs.position.set(L.x + 1.5, ly + 0.5, L.z - 5.5);
  root.add(logs);
  addBox(L.x + 1.5, L.z - 5.5, 2.4, 0.9, 0, 1, { base: ly, top: true });
  sign('LUGARNICA', L.x + 3.5, L.z + 3, -0.4, '#9fd37a');

  // ---------------- Djevojački most (pleteni, s ogradom) i potok
  const mostG = new THREE.Group();
  mostG.position.set(MOST.x, MOST.y, MOST.z);
  mostG.rotation.y = MOST.ry;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(MOST.w, 0.14, MOST.len), new THREE.MeshLambertMaterial({ map: plankTexture() }));
  deck.position.y = -0.07;
  deck.receiveShadow = true;
  deck.castShadow = true;
  mostG.add(deck);
  const wicker = lam(0xb08a52);
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, MOST.len), wicker);
    rail.position.set(sx * (MOST.w / 2), 0.95, 0);
    mostG.add(rail);
    // pletena ograda: kosi prutovi
    for (let k = 0; k < 14; k++) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 4), wicker);
      rod.position.set(sx * (MOST.w / 2), 0.47, -MOST.len / 2 + 0.3 + k * (MOST.len - 0.6) / 13);
      rod.rotation.x = k % 2 ? 0.35 : -0.35;
      mostG.add(rod);
    }
  }
  root.add(mostG);
  // ograda mosta je zid (ulazi se samo s krajeva)
  for (const sx of [-1, 1]) {
    const ox = Math.cos(MOST.ry) * sx * (MOST.w / 2 + 0.08);
    const oz = -Math.sin(MOST.ry) * sx * (MOST.w / 2 + 0.08);
    addBox(MOST.x + ox, MOST.z + oz, 0.16, MOST.len - 0.4, MOST.ry, 1.05, { base: MOST.y });
  }
  sign('DJEVOJAČKI MOST', MOST.x - 4.2, MOST.z + 3.5, 0.4, '#ffce7a');
  // voda u potoku: vidi se tek kad je izvor očišćen (quest)
  const streamVerts = [];
  const streamIdx = [];
  const sSamples = [];
  for (let i = 0; i < POTOK.length - 1; i++) {
    const [ax, az] = POTOK[i];
    const [bx, bz] = POTOK[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1));
    for (let k = 0; k < n; k++) sSamples.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  sSamples.push(POTOK[POTOK.length - 1]);
  sSamples.forEach(([x, z], k) => {
    const [nx, nz] = sSamples[Math.min(sSamples.length - 1, k + 1)];
    const [px, pz] = sSamples[Math.max(0, k - 1)];
    let dx = nx - px;
    let dz = nz - pz;
    const l = Math.hypot(dx, dz) || 1;
    dx /= l;
    dz /= l;
    for (const side of [-1, 1]) {
      const vx = x - dz * 0.75 * side;
      const vz = z + dx * 0.75 * side;
      streamVerts.push(vx, tloMreze(x, z) + 0.12, vz);
    }
    if (k > 0) {
      const a = (k - 1) * 2;
      streamIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(streamVerts, 3));
  sg.setIndex(streamIdx);
  sg.computeVertexNormals();
  const streamMat = new THREE.MeshLambertMaterial({ color: 0x6fb6c8, emissive: 0x16323a, transparent: true, opacity: 0.8, depthWrite: false });
  const stream = new THREE.Mesh(sg, streamMat);
  stream.visible = false;
  root.add(stream);
  updaters.push((dt, t) => { if (stream.visible) streamMat.opacity = 0.72 + Math.sin(t * 3) * 0.08; });

  // ---------------- izvor Bazovac: kameni zid s cijevi, granje ga zatrpa (quest ga očisti)
  const I = MJESTA.izvor;
  const iy = gy(I.x, I.z);
  const izvorG = new THREE.Group();
  izvorG.position.set(I.x - 1.2, iy, I.z - 1.6);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 0.8), lam(0x8e877a));
  wall.position.y = 0.8;
  wall.castShadow = true;
  izvorG.add(wall);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 8), lam(0x6b6b6b));
  pipe.rotation.x = Math.PI / 2;
  pipe.position.set(0, 0.9, 0.6);
  izvorG.add(pipe);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.35, 16), lam(0x8e877a));
  basin.position.set(0, 0.17, 1.4);
  izvorG.add(basin);
  const basinWater = new THREE.Mesh(new THREE.CircleGeometry(0.8, 16), new THREE.MeshLambertMaterial({ color: 0x6fb6c8, emissive: 0x16323a }));
  basinWater.rotation.x = -Math.PI / 2;
  basinWater.position.set(0, 0.33, 1.4);
  basinWater.visible = false;
  izvorG.add(basinWater);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.6, 6), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.8 }));
  jet.position.set(0, 0.6, 0.95);
  jet.rotation.x = 0.5;
  jet.visible = false;
  izvorG.add(jet);
  root.add(izvorG);
  addBox(I.x - 1.2, I.z - 1.6, 3.2, 0.8, 0, 1.6, { base: iy });
  addCircle(I.x - 1.2, I.z - 0.2, 1.0, 0.35, { base: iy, top: true });
  sign('IZVOR BAZOVAC', I.x + 3.2, I.z + 1.5, -0.5, '#bfe8ff');

  // ---------------- vrh Čardak 421 m: kameni stup, klupe od cijepanih debala, pogled na Brod
  const C = MJESTA.cardak;
  const cy = gy(C.x, C.z);
  const obelisk = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.9), lam(0xb8b0a0));
  obelisk.position.set(C.x, cy + 1.1, C.z - 2);
  obelisk.castShadow = true;
  root.add(obelisk);
  addBox(C.x, C.z - 2, 0.9, 0.9, 0, 2.2, { base: cy });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), textBoard(['ČARDAK', '421 m'], { w: 0.8, h: 0.5, bg: '#4a4438', color: '#fff6d8', size: 60 }));
  plate.position.set(C.x, cy + 1.5, C.z - 1.54);
  root.add(plate);
  for (const [x, z, ry] of [[C.x - 3, C.z + 1, 0.3], [C.x + 3, C.z + 1.2, -0.3], [C.x, C.z + 3.6, 0]]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 2.2, 10, 1, false, 0, Math.PI), lam(0x8a6440));
    log.rotation.set(0, ry, Math.PI / 2);
    log.position.set(x, gy(x, z), z);
    root.add(log);
    addBox(x, z, 2.2, 0.6, ry, 0.32, { top: true });
  }

  // ---------------- Torbarevo sklonište (1935.): ruševina s krovom napola, škrinja unutra
  const S = MJESTA.skloniste;
  const sy = gy(S.x, S.z);
  const ruin = new THREE.Group();
  ruin.position.set(S.x, sy, S.z - 2);
  const stoneMat = lam(0x857c6c);
  for (const [x, z, w, d, h] of [[-2.6, 0, 0.5, 5, 2.2], [2.6, 0, 0.5, 5, 1.6], [0, -2.5, 5.7, 0.5, 2.4], [-2.2, 2.5, 1.3, 0.5, 1.4], [2.2, 2.5, 1.3, 0.5, 1.0]]) {
    const wl = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
    wl.position.set(x, h / 2, z);
    wl.castShadow = true;
    ruin.add(wl);
    addBox(S.x + x, S.z - 2 + z, w, d, 0, h, { base: sy });
  }
  const half = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 5.6), lam(0x5b4430));
  half.position.set(-1.2, 2.5, 0);
  half.rotation.z = 0.35;
  ruin.add(half);
  root.add(ruin);
  const torbSign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.5), textBoard(['TORBAREVO SKLONIŠTE', '1935.'], { w: 1.8, h: 0.5, bg: '#4a4438', color: '#fff6d8', size: 44 }));
  torbSign.position.set(S.x, sy + 1.9, S.z - 4.24);
  root.add(torbSign);
  // škrinja (otvara je modul divljine)
  const chest = new THREE.Group();
  const cb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 0.7), lam(0x7a5232));
  cb.position.y = 0.3;
  chest.add(cb);
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.6, -0.35);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.16, 0.72), lam(0x8a6440));
  lid.position.set(0, 0.08, 0.35);
  lidPivot.add(lid);
  chest.add(lidPivot);
  for (const sx of [-0.4, 0.4]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, 0.74), lam(0xc9a43b));
    band.position.set(sx, 0.32, 0);
    chest.add(band);
  }
  chest.position.set(DILJ_SKRINJA.x, gy(DILJ_SKRINJA.x, DILJ_SKRINJA.z), DILJ_SKRINJA.z);
  root.add(chest);
  addBox(DILJ_SKRINJA.x, DILJ_SKRINJA.z, 1.1, 0.7, 0, 0.6, { top: true });

  // ---------------- hajdučka pećina: kameni luk i tamni ulaz
  const H = MJESTA.pecina;
  const hy = gy(H.x, H.z);
  const caveG = new THREE.Group();
  caveG.position.set(H.x - 2, hy, H.z - 2);
  caveG.rotation.y = 0.6;
  const rockMat = lam(0x7d766a);
  for (const [x, y, z, s] of [[-2.2, 1.4, 0, 2.2], [2.2, 1.4, 0, 2.2], [0, 3.2, 0, 2.4], [-3.6, 0.8, -1.2, 1.8], [3.4, 0.9, -1, 1.7], [0, 2, -2.4, 3]]) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
    r.position.set(x, y, z);
    r.castShadow = true;
    caveG.add(r);
  }
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ color: 0x120d08 }));
  dark.position.set(0, 1.2, 0.2);
  caveG.add(dark);
  root.add(caveG);
  {
    const c = Math.cos(0.6);
    const s = Math.sin(0.6);
    const at = (lx, lz) => [H.x - 2 + lx * c + lz * s, H.z - 2 - lx * s + lz * c];
    for (const [lx, lz, r] of [[-2.3, 0, 1.7], [2.3, 0, 1.7], [0, -1.6, 2.4], [-3.6, -1.2, 1.4], [3.4, -1, 1.3]]) {
      const [x, z] = at(lx, lz);
      addCircle(x, z, r, 5, { base: hy });
    }
  }
  sign('HAJDUČKA PEĆINA', H.x + 4, H.z + 3, -0.8, '#d9c39a');

  // ---------------- slapić na grebenu: stijena, voda koja pada i mali vir
  const SL = MJESTA.slap;
  const sly = gy(SL.x, SL.z);
  const cliff = litica({ w: 5.4, h: 4.2, d: 2, sjeme: 3, prolaz: 1.4 });
  cliff.position.set(SL.x + 3, sly - 0.2, SL.z - 3);
  cliff.rotation.y = 0.3;
  root.add(cliff);
  addBox(SL.x + 3, SL.z - 3, 5, 1.6, 0.3, 4, { base: sly });
  // vir leži na najvišoj točki tla ispod sebe, a kamenje oko njega skriva nagib
  let vir = sly;
  for (let a = 0; a < 6.3; a += 0.3) for (const r of [0, 0.9, 1.5]) vir = Math.max(vir, gy(SL.x + 3.2 + Math.cos(a) * r, SL.z - 1 + Math.sin(a) * r) + 0.05);
  const voda = slap({ w: 1.3, h: 4 });
  voda.grupa.position.set(SL.x + 3 + Math.sin(0.3) * 0.7, vir, SL.z - 3 + Math.cos(0.3) * 0.7);
  voda.grupa.rotation.y = 0.3;
  root.add(voda.grupa);
  updaters.push(voda.update);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.8, 28), makeWaterMaterial({ shallow: 0x6fb6bd, deep: 0x2f7583, flow: [0, 0.4], shore: { kind: 'circle', x: SL.x + 3.2, z: SL.z - 1, r: 1.8 } }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(SL.x + 3.2, vir, SL.z - 1);
  root.add(pool);
  // kamenje oko vira; sprijeda je nisko, da pas može prići vodi
  const rubMat = povrsina(lam(0x8a8376), 'beton');
  for (let i = 0; i < 16; i++) {
    const a = 0.7 + (i / 16) * Math.PI * 2;
    const nisko = i < 5;
    const k = new THREE.Mesh(stijenaGeo(1 + (i % 4)), rubMat);
    const x = SL.x + 3.2 + Math.cos(a) * 1.9;
    const z = SL.z - 1 + Math.sin(a) * 1.9;
    const dno = gy(x, z);
    k.position.set(x, (dno + vir) / 2 - (nisko ? 0.03 : 0), z);
    k.rotation.y = i * 1.7;
    k.scale.set(0.42 + (i % 3) * 0.08, (nisko ? 0.12 : 0.26 + (i % 2) * 0.1) + Math.max(0, vir - dno) / 2, 0.4);
    k.userData.razmakIgnore = true;
    root.add(k);
  }

  // ---------------- stara bukva: div među stablima, s dupljom
  const BK = MJESTA.bukva;
  const by = gy(BK.x, BK.z);
  const bigTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 9, 10), beechTrunkMat);
  bigTrunk.position.set(BK.x, by + 4.5, BK.z - 2.5);
  bigTrunk.castShadow = true;
  root.add(bigTrunk);
  for (const [x, y, z, s] of [[0, 10, 0, 2.6], [2, 9, 1, 2], [-2, 9.4, -1, 2.1], [0.5, 12, -0.5, 1.8]]) {
    const cr = new THREE.Mesh(crownGeo, beechMats[1]);
    cr.position.set(BK.x + x, by + y, BK.z - 2.5 + z);
    cr.scale.setScalar(s);
    cr.castShadow = true;
    root.add(cr);
  }
  const hollow = new THREE.Mesh(new THREE.CircleGeometry(0.35, 12), new THREE.MeshBasicMaterial({ color: 0x1a120a }));
  hollow.position.set(BK.x, by + 3.4, BK.z - 2.5 + 1.12);
  root.add(hollow);
  addCircle(BK.x, BK.z - 2.5, 1.3, 9);

  // ---------------- klupa s pogledom (prema Vinogorju i Brodu)
  const KL = MJESTA.klupa;
  {
    const g = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 0.5), lam(0x8a6440));
    s1.position.y = 0.48;
    g.add(s1);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 0.08), lam(0x8a6440));
    back.position.set(0, 0.85, -0.24);
    g.add(back);
    g.position.set(KL.x, gy(KL.x, KL.z), KL.z - 1);
    g.rotation.y = Math.PI;
    root.add(g);
    addBox(KL.x, KL.z - 1, 2, 0.5, 0, 0.5, { top: true });
  }

  // ---------------- medvjeđa stopa? Ne: kameni međaš s rimskim brojevima (zanimljivost)
  const MD = MJESTA.meda;
  const medas = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.35), lam(0xb8b0a0));
  medas.position.set(MD.x, gy(MD.x, MD.z) + 0.6, MD.z - 1.2);
  root.add(medas);
  addBox(MD.x, MD.z - 1.2, 0.5, 0.35, 0, 1.2);

  // ---------------- kamenje sa zagonetkama (rješava ih modul divljine)
  const kamenMat = lam(0x9a9284);
  const kamenje = {};
  for (const k of DILJ_KAMENJE) {
    const g = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 0.35), kamenMat);
    slab.position.y = 0.75;
    slab.castShadow = true;
    g.add(slab);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.8), textBoard([k.znak, 'zagonetka'], { w: 1.0, h: 0.8, bg: '#6b6457', color: '#fff2c0', size: 56 }));
    face.position.set(0, 0.95, 0.18);
    g.add(face);
    const back = face.clone();
    back.rotation.y = Math.PI;
    back.position.z = -0.18;
    g.add(back);
    const glow = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 24), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.06;
    g.add(glow);
    g.position.set(k.x, gy(k.x, k.z), k.z);
    g.rotation.y = k.ry || 0;
    root.add(g);
    addBox(k.x, k.z, 1.2, 0.35, k.ry || 0, 1.5);
    kamenje[k.id] = { group: g, glow };
  }
  updaters.push((dt, t) => { for (const k of Object.values(kamenje)) if (k.glow.visible) k.glow.material.opacity = 0.4 + Math.sin(t * 3) * 0.25; });

  // ---------------- poučne ploče (zanimljivosti o Dilju)
  for (const p of DILJ_PLOCE) sign(p.natpis, p.x, p.z, p.ry || 0, '#c8f0a0', { w: 1.8, h: 0.9, bg: '#2f4a2a', size: 44 });

  // ---------------- životinje (fotosafari): srna, lisica, jež, djetlić
  const zivotinje = {};
  function srna(x, z, ry) {
    const g = new THREE.Group();
    const fur = lam(0xa86a3a);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), fur);
    body.scale.set(0.8, 0.8, 1.5);
    body.position.y = 1.0;
    g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.6, 6), fur);
    neck.position.set(0, 1.4, 0.55);
    neck.rotation.x = -0.5;
    g.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), fur);
    head.scale.set(0.9, 0.9, 1.4);
    head.position.set(0, 1.72, 0.72);
    g.add(head);
    for (const sx of [-0.12, 0.12]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 4), fur);
      ear.position.set(sx, 1.9, 0.65);
      g.add(ear);
    }
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), lam(0xf4efe6));
    tail.position.set(0, 1.1, -0.65);
    g.add(tail);
    for (const [sx, sz] of [[-0.18, 0.4], [0.18, 0.4], [-0.18, -0.4], [0.18, -0.4]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 5), fur);
      leg.position.set(sx, 0.4, sz);
      g.add(leg);
    }
    g.position.set(x, gy(x, z), z);
    g.rotation.y = ry;
    root.add(g);
    updaters.push((dt, t) => { head.rotation.x = Math.sin(t * 0.7) * 0.25; neck.rotation.x = -0.5 + Math.sin(t * 0.7) * 0.15; });
    return g;
  }
  function lisica(x, z, ry) {
    const g = new THREE.Group();
    const fur = lam(0xd06a2a);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), fur);
    body.scale.set(0.8, 0.75, 1.5);
    body.position.y = 0.4;
    g.add(body);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 8), fur);
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0.55, 0.52);
    g.add(head);
    for (const sx of [-0.1, 0.1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), lam(0x3a2418));
      ear.position.set(sx, 0.75, 0.42);
      g.add(ear);
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.7, 8), fur);
    tail.rotation.x = -Math.PI / 2 - 0.4;
    tail.position.set(0, 0.45, -0.7);
    g.add(tail);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), lam(0xf4efe6));
    tip.position.set(0, 0.3, -1.02);
    g.add(tip);
    g.position.set(x, gy(x, z), z);
    g.rotation.y = ry;
    root.add(g);
    updaters.push((dt, t) => { tail.rotation.z = Math.sin(t * 2.2) * 0.3; });
    return g;
  }
  function jez(x, z) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lam(0x5a4632));
    body.scale.set(1, 0.7, 1.3);
    body.position.y = 0.16;
    g.add(body);
    const spikes = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 0), lam(0x3a2c1e));
    spikes.scale.set(1, 0.65, 1.25);
    spikes.position.set(0, 0.2, -0.04);
    g.add(spikes);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 6), lam(0xc8a27a));
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.14, 0.3);
    g.add(nose);
    g.position.set(x, gy(x, z), z);
    root.add(g);
    updaters.push((dt, t) => { g.rotation.y = Math.sin(t * 0.4) * 0.8; });
    return g;
  }
  function djetlic(x, z) {
    // djetlić na suhom deblu
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 4, 7), lam(0x6b5a48));
    trunk.position.y = 2;
    g.add(trunk);
    const bird = new THREE.Group();
    const bb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), lam(0x1d1d1d));
    bb.scale.set(0.8, 1.4, 0.8);
    bird.add(bb);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), lam(0xd0302a));
    cap.position.set(0, 0.17, 0.02);
    bird.add(cap);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 4), lam(0x8a8a8a));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.12, 0.12);
    bird.add(beak);
    bird.position.set(0, 2.6, 0.38);
    g.add(bird);
    g.position.set(x, gy(x, z), z);
    root.add(g);
    updaters.push((dt, t) => { bird.position.z = 0.38 + Math.max(0, Math.sin(t * 18)) * 0.05 * (Math.sin(t * 0.8) > 0.3 ? 1 : 0); });
    addCircle(x, z, 0.35, 4);
    return g;
  }
  zivotinje.srna = srna(MJESTA.cistina.x + 7, MJESTA.cistina.z - 6, -2.2);
  zivotinje.lisica = lisica(-60, 30, 0.8);
  zivotinje.jez = jez(-82, 46);
  zivotinje.djetlic = djetlic(58, -60);

  // ---------------- granice i javne funkcije svijeta
  const bounds = { minX: B.minX, maxX: B.maxX, minZ: B.minZ, maxZ: B.maxZ };
  function zoneAt(x, z) {
    for (const zone of DILJ_ZONES) {
      const [x1, z1, x2, z2] = zone.rect;
      if (x >= x1 && x <= x2 && z >= z1 && z <= z2) return zone;
    }
    return DILJ_ZONES[DILJ_ZONES.length - 1];
  }
  function update(dt, t) {
    for (const fn of updaters) fn(dt, t);
  }

  return attachPhysics({
    id: 'dilj',
    hilly: true,
    root,
    colliders,
    roads,
    groundHeight: gy,
    // njuška radije ide puteljcima nego kroz šumu
    navCost: (x, z) => (naStazi(x, z, 0.6) ? 1 : 3),
    isWater: uJezeru,
    zoneAt,
    zones: DILJ_ZONES,
    update,
    spawn: DILJ_SPAWN,
    bounds,
    fog: { color: 0xd3e2d2, near: 70, far: 260 },
    waterY: JEZERO_Y - 0.4,
    swimYAt: () => JEZERO_Y - 0.45,
    waterSurfaceAt: () => JEZERO_Y,
    map: { ponds: [{ x: J.x, z: J.z, r: J.r }], bg: '#2b4a2c' },
    name: 'Dilj gora',
    // stanje svijeta koje mijenjaju questovi
    setIzvor(on) {
      stream.visible = !!on;
      basinWater.visible = !!on;
      jet.visible = !!on;
    },
    kamenje,
    chestLid: lidPivot,
    zivotinje,
  });
}
