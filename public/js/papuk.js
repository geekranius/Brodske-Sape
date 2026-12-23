// Papuk — zimska regija sjeverno od Dilja: snježna padina sa četiri skijaške staze (zelena, plava,
// crvena, crna), žičara, skakaonica, Ledena arena s klizalištem i tribinama, štenara zaprege,
// skijaški dom, planinarska kuća na vrhu, vrh Papuk (953 m), Rupnica, smrznuti slap na Jankovcu
// i ulaz u Ledenu špilju. Snijeg pada oko psa. Teren i staze su u papuk-teren.js.
import * as THREE from 'three';
import { litica, ledeniSlap } from './prizori.js';
import { povrsina } from './povrsine.js';
import { naIgralistu } from './zabava-logika.js';
import { boxCollider, circleCollider, attachPhysics } from './physics.js';
import {
  PAPUK_BOUNDS, MJESTA, PISTE, vratasca, startPiste, ciljPiste, SKOK, ZICARA, ZAPREGA, LED, ARENA_VAN, CURLING_PAPUK,
  STAZE, teren, papukTlo, distPolyline, naStazi, naLedu, MREZA, uParku, PARK,
} from './papuk-teren.js';
import { bobStaza, uzBobStazu } from './bob-staza.js';
import { dodajBobStazu, dodajPark } from './zima-nove-svijet.js';
import { dodajCurling, sudariCurlinga } from './curling-svijet.js';
import { stupPrijave } from './sport-modeli.js';
import { alat } from './divljina-mjesta.js';
import { CURLING_P } from './sport-curling-pravila.js';
import { velikaStaza } from './daska-svijet.js';
import { STAZA, STAZA_GRANICE, uSvijet as tockaStaze } from './staza-daske.js';
import { PAPUK_ZONES, PAPUK_SPAWN, PAPUK_PLOCE, PAPUK_BONES, PAPUK_NPCS, PAPUK_QUESTS, SNJEGOVIC, IGRE, ZIMSKI_SPORTOVI, startSporta } from './papuk-sadrzaj.js';
import { ZAREZ } from './jezik.js';

function makeCanvas(size, draw, h = size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = h;
  draw(c.getContext('2d'), size, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ploča s tekstom (natpis, putokaz)
export function textBoard(lines, { w = 2.6, h = 0.7, bg = '#2a3a4a', color = '#ffffff', size = 60 } = {}) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = Math.round((512 * h) / w);
  const c = cv.getContext('2d');
  c.fillStyle = bg;
  c.fillRect(0, 0, cv.width, cv.height);
  c.strokeStyle = 'rgba(255,255,255,0.3)';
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

function gableRoof(w, d, rh, mat) {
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
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// sve stvari s fiksnim mjestom: šuma i kamenje ne rastu na njima (pravilo razmaka)
function zauzeto() {
  const out = [];
  for (const [x, z] of PAPUK_BONES) out.push({ x, z });
  for (const n of PAPUK_NPCS) if (n.region === 'papuk') out.push({ x: n.x, z: n.z });
  for (const q of PAPUK_QUESTS) {
    for (const s of q.steps) {
      if ((s.region || q.region) !== 'papuk') continue;
      for (const k of ['spots', 'targets', 'points']) for (const p of s[k] || []) if (p && p.x != null) out.push(p);
      if (s.x != null) out.push({ x: s.x, z: s.z });
    }
  }
  for (const p of PAPUK_PLOCE) out.push(p);
  for (const d of Object.values(ZIMSKI_SPORTOVI)) out.push(startSporta(d));
  out.push(PAPUK_SPAWN, SNJEGOVIC, IGRE.ploca, ...ZAPREGA.pts, ZAPREGA.start, ZAPREGA.cilj);
  for (const k of Object.values(MJESTA)) out.push(k);
  return out;
}

export function createPapukWorld(scene) {
  const root = new THREE.Group();
  root.name = 'papukWorld';
  scene.add(root);
  const colliders = [];
  const updaters = [];
  const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
  const gy = (x, z) => papukTlo(x, z);
  const addBox = (cx, cz, w, d, rotY = 0, h = 6, opts = {}) => {
    const base = opts.base ?? gy(cx, cz);
    const c = Object.assign(boxCollider(cx, cz, w, d, rotY, base + h, opts), { base });
    colliders.push(c);
    return c;
  };
  const addCircle = (cx, cz, r, h = 6, opts = {}) => {
    const base = opts.base ?? gy(cx, cz);
    const c = Object.assign(circleCollider(cx, cz, r, base + h, opts), { base });
    colliders.push(c);
    return c;
  };
  const rand = (() => { let a = 9539021; return () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; })();
  const dummy = new THREE.Object3D();
  function instanced(geo, material, list, fn, shadow = true) {
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((p, i) => {
      fn(p, dummy, i);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.castShadow = shadow;
    im.receiveShadow = true;
    root.add(im);
    return im;
  }
  function box(w, h, d, mat, x, y, z, ry = 0, parent = root) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // ---------------- teren: snijeg, utabane staze, kamen na strminama
  const tGeo = new THREE.PlaneGeometry(MREZA.size, MREZA.size, MREZA.seg, MREZA.seg);
  tGeo.rotateX(-Math.PI / 2);
  tGeo.translate(0, 0, MREZA.cz);
  const pos = tGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSnow = new THREE.Color(0xf4f7fb);
  const cShade = new THREE.Color(0xd6e2ef);
  const cPiste = new THREE.Color(0xffffff);
  const cRock = new THREE.Color(0x8d8f94);
  const cPath = new THREE.Color(0xdfe5ec);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = teren(x, z);
    pos.setY(i, h);
    const sl = Math.hypot(teren(x + 1, z) - teren(x - 1, z), teren(x, z + 1) - teren(x, z - 1)) / 2;
    tmp.copy(cSnow);
    // sjena na sjevernim i strmim padinama (plavkasti snijeg)
    tmp.lerp(cShade, Math.min(0.8, Math.max(0, 0.25 + 0.35 * Math.sin(x * 0.04 + z * 0.03) + sl * 0.4)));
    for (const p of PISTE) {
      const d = distPolyline(p.pts, x, z);
      if (d < p.sirina / 2) tmp.lerp(cPiste, 0.85);
    }
    if (naStazi(x, z, 0.4)) tmp.lerp(cPath, 0.7);
    tmp.lerp(cRock, Math.min(1, Math.max(0, (sl - 1.1) * 1.4)));
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tGeo.computeVertexNormals();
  const snowTex = makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#e9eef4';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const v = Math.random();
      ctx.fillStyle = v > 0.55 ? 'rgba(255,255,255,0.7)' : 'rgba(170,190,215,0.22)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
  });
  snowTex.repeat.set(60, 60);
  const ground = new THREE.Mesh(tGeo, povrsina(new THREE.MeshLambertMaterial({ map: snowTex, vertexColors: true }), 'snijeg'));
  ground.receiveShadow = true;
  ground.name = 'papukTeren';
  root.add(ground);

  // ---------------- utabane staze za hodanje (za kartu i kopanje: pravokutnici)
  const roads = [];
  const pathMat = povrsina(lam(0xd0dae8, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'snijeg');
  function trakaPo(pts, w, mat, lift = 0.08) {
    const verts = [];
    const idx = [];
    const samples = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az);
      const n = Math.max(1, Math.ceil(L / 1.5));
      for (let k = 0; k < n; k++) samples.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
    }
    samples.push(pts[pts.length - 1]);
    samples.forEach(([x, z], k) => {
      const [nx, nz] = samples[Math.min(samples.length - 1, k + 1)];
      const [px, pz] = samples[Math.max(0, k - 1)];
      let dx = nx - px;
      let dz = nz - pz;
      const L = Math.hypot(dx, dz) || 1;
      dx /= L;
      dz /= L;
      for (const side of [-1, 1]) {
        const vx = x + -dz * (w / 2) * side;
        const vz = z + dx * (w / 2) * side;
        verts.push(vx, gy(vx, vz) + lift, vz);
      }
      if (k > 0) {
        const a = (k - 1) * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    m.userData.razmakIgnore = true;
    root.add(m);
    return m;
  }
  for (const s of STAZE) {
    trakaPo(s.pts, s.w, pathMat);
    for (let i = 0; i < s.pts.length - 1; i++) {
      const [ax, az] = s.pts[i];
      const [bx, bz] = s.pts[i + 1];
      roads.push({ x: (ax + bx) / 2, z: (az + bz) / 2, w: s.w, d: Math.hypot(bx - ax, bz - az) + s.w * 0.6, rot: Math.atan2(bx - ax, bz - az), kind: 'trail' });
    }
  }
  // skijaške staze na karti (u boji staze)
  for (const p of PISTE) {
    for (let i = 0; i < p.pts.length - 1; i++) {
      const [ax, az] = p.pts[i];
      const [bx, bz] = p.pts[i + 1];
      roads.push({ x: (ax + bx) / 2, z: (az + bz) / 2, w: p.sirina * 0.7, d: Math.hypot(bx - ax, bz - az) + 2, rot: Math.atan2(bx - ax, bz - az), kind: 'piste', color: p.css });
    }
  }

  // snowpark i bob staza na karti
  roads.push({ x: PARK.x, z: (PARK.zStart + PARK.zCilj) / 2, w: PARK.w * 0.7, d: PARK.zCilj - PARK.zStart, rot: 0, kind: 'piste', color: '#7a4ab0' });
  {
    const b = bobStaza().pts;
    for (let i = 0; i + 4 < b.length; i += 4) roads.push({ x: (b[i].x + b[i + 4].x) / 2, z: (b[i].z + b[i + 4].z) / 2, w: 2.6, d: Math.hypot(b[i + 4].x - b[i].x, b[i + 4].z - b[i].z) + 1, rot: Math.atan2(b[i + 4].x - b[i].x, b[i + 4].z - b[i].z), kind: 'piste', color: '#6cc3ea' });
  }
  for (let z = 0; z < STAZA.cilj; z += 15) {
    const p = tockaStaze(0, z + 7.5, 0);
    roads.push({ x: p.x, z: p.z, w: 12, d: 17, rot: p.h, kind: 'piste', color: '#7a4ab0' });
  }
  dodajBobStazu(root, textBoard);
  dodajPark(root, textBoard);

  // ---------------- skijaške staze: rubni štapovi, vratašca, start i cilj
  const vrata = {};
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.4, 5);
  for (const p of PISTE) {
    const mat = lam(p.boja);
    // rubni štapovi svakih 9 m s obje strane
    const poles = [];
    for (let i = 0; i < p.pts.length - 1; i++) {
      const [ax, az] = p.pts[i];
      const [bx, bz] = p.pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az);
      const nx = -(bz - az) / L;
      const nz = (bx - ax) / L;
      for (let k = 0; k < L; k += 9) {
        const x = ax + ((bx - ax) * k) / L;
        const z = az + ((bz - az) * k) / L;
        for (const s of [-1, 1]) {
          const px = x + nx * (p.sirina / 2 + 0.6) * s;
          const pz = z + nz * (p.sirina / 2 + 0.6) * s;
          if (distPolyline(p.pts, px, pz) < p.sirina / 2 + 0.3) continue;
          poles.push([px, pz]);
        }
      }
    }
    instanced(poleGeo, mat, poles, ([x, z], o) => o.position.set(x, gy(x, z) + 0.7, z), false);
    // vratašca: dva štapa sa zastavicom (boja se mijenja kad pas prođe ili promaši)
    vrata[p.id] = vratasca(p).map((g) => {
      const fm = lam(p.boja, { side: THREE.DoubleSide });
      const grp = new THREE.Group();
      for (const s of [-1, 1]) {
        const x = g.x + (s * g.w) / 2;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 6), lam(0x333a44));
        pole.position.set(x, gy(x, g.z) + 1.05, g.z);
        grp.add(pole);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), fm);
        flag.position.set(x - s * 0.47, gy(x, g.z) + 1.75, g.z);
        grp.add(flag);
      }
      grp.userData.razmakIgnore = true;
      root.add(grp);
      return { ...g, mat: fm, grp };
    });
    // start: drveni portal s natpisom
    const st = startPiste(p);
    const portal = new THREE.Group();
    const wood = lam(0x6b4a2a);
    for (const s of [-1, 1]) {
      box(0.25, 3, 0.25, wood, s * 2.6, 1.5, 0, 0, portal);
    }
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.0), textBoard([`START · ${p.name.toUpperCase()}`], { w: 5.4, h: 1.0, bg: p.css, size: 56 }));
    ban.position.set(0, 2.8, 0.14);
    portal.add(ban);
    const ban2 = ban.clone();
    ban2.rotation.y = Math.PI;
    ban2.position.z = -0.14;
    portal.add(ban2);
    portal.position.set(st.x, gy(st.x, st.z + 1.5), st.z + 1.5);
    root.add(portal);
    for (const s of [-1, 1]) addCircle(st.x + s * 2.6, st.z + 1.5, 0.2, 3);
    // cilj: šahovnica preko cijele širine
    const c = ciljPiste(p);
    const goal = new THREE.Group();
    for (const s of [-1, 1]) box(0.3, 3.4, 0.3, lam(0xf4f4f4), (s * c.w) / 2, 1.7, 0, 0, goal);
    const cTex = makeCanvas(256, (ctx, s, h) => {
      const sq = 32;
      for (let y = 0; y < h; y += sq) for (let x = 0; x < s; x += sq) {
        ctx.fillStyle = ((x + y) / sq) % 2 ? '#1d1d1d' : '#f4f4f4';
        ctx.fillRect(x, y, sq, sq);
      }
      ctx.fillStyle = p.css;
      ctx.fillRect(60, 14, 136, 36);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CILJ', 128, 33);
    }, 64);
    cTex.wrapS = cTex.wrapT = THREE.ClampToEdgeWrapping;
    const cBan = new THREE.Mesh(new THREE.PlaneGeometry(c.w, c.w / 4), new THREE.MeshLambertMaterial({ map: cTex, side: THREE.DoubleSide }));
    cBan.position.set(0, 3.1, 0);
    goal.add(cBan);
    goal.position.set(c.x, gy(c.x, c.z), c.z);
    goal.userData.razmakIgnore = true;
    root.add(goal);
    for (const s of [-1, 1]) addCircle(c.x + (s * c.w) / 2, c.z, 0.25, 3.4);
  }

  // ---------------- žičara (sjedežnica): stupovi, uže, sjedalice, stanice
  const steel = lam(0x7a8592);
  const roofMat = lam(0x8a2f2a);
  const cableY = (z) => gy(ZICARA.x, z) + 7.2;
  for (const z of ZICARA.stupovi) {
    const base = gy(ZICARA.x, z);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 7.4, 8), steel);
    t.position.set(ZICARA.x, base + 3.7, z);
    t.castShadow = true;
    root.add(t);
    box(3.4, 0.25, 0.4, steel, ZICARA.x, base + 7.3, z);
    addCircle(ZICARA.x, z, 0.4, 7.4);
  }
  const cableMat = lam(0x2a2f36);
  const nodes = [ZICARA.z1, ...ZICARA.stupovi, ZICARA.z2];
  for (const side of [-1.5, 1.5]) {
    for (let i = 0; i < nodes.length - 1; i++) {
      const z1 = nodes[i];
      const z2 = nodes[i + 1];
      const y1 = cableY(z1);
      const y2 = cableY(z2);
      const L = Math.hypot(z2 - z1, y2 - y1);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, L, 4), cableMat);
      c.position.set(ZICARA.x + side, (y1 + y2) / 2, (z1 + z2) / 2);
      c.rotation.x = Math.atan2(z2 - z1, y2 - y1);
      c.userData.razmakIgnore = true;
      root.add(c);
    }
  }
  // sjedalice kruže: gore po lijevoj strani, dolje po desnoj
  const chairs = [];
  const chairMat = lam(0x2f7fc1);
  const len = Math.abs(ZICARA.z1 - ZICARA.z2);
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 4), steel);
    rod.position.y = -0.7;
    g.add(rod);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.6), chairMat);
    seat.position.y = -1.45;
    g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.1), chairMat);
    back.position.set(0, -1.15, -0.3);
    g.add(back);
    g.userData.razmakIgnore = true;
    root.add(g);
    chairs.push({ g, ph: i / 16 });
  }
  updaters.push((dt, t) => {
    for (const c of chairs) {
      const u = (c.ph + t * 0.012) % 1;
      const up = u < 0.5;
      const k = up ? u * 2 : (u - 0.5) * 2;
      const z = up ? ZICARA.z1 - k * len : ZICARA.z2 + k * len;
      c.g.position.set(ZICARA.x + (up ? -1.5 : 1.5), cableY(z), z);
      c.g.rotation.y = up ? Math.PI : 0;
    }
  });
  // stanice: krov na stupovima i peron (plavi krug)
  function stanica(z, natpis) {
    const base = gy(ZICARA.x, z);
    const g = new THREE.Group();
    g.position.set(ZICARA.x, base, z);
    for (const [sx, sz] of [[-3, -2.5], [3, -2.5], [-3, 2.5], [3, 2.5]]) {
      box(0.3, 4.2, 0.3, steel, sx, 2.1, sz, 0, g);
      addCircle(ZICARA.x + sx, z + sz, 0.2, 4.2);
    }
    const roof = gableRoof(7.4, 6.4, 1.4, roofMat);
    roof.position.y = 4.2;
    g.add(roof);
    const snowRoof = gableRoof(7.6, 6.6, 1.42, povrsina(lam(0xf6f9fc), 'snijeg'));
    snowRoof.position.y = 4.32;
    snowRoof.scale.set(1, 0.6, 1);
    g.add(snowRoof);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.12, 6, 24), steel);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.y = 3.6;
    g.add(wheel);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.8), textBoard(natpis, { w: 4, h: 0.8, bg: '#1f4f7a', size: 46 }));
    sign.position.set(0, 4.0, 3.25);
    g.add(sign);
    g.traverse((o) => { o.userData.razmakIgnore = true; });
    root.add(g);
  }
  stanica(ZICARA.z1, ['ŽIČARA ⬆ VRH STAZA']);
  stanica(ZICARA.z2, ['ŽIČARA ⬇ DOLINA']);
  const peroni = { dolje: { x: ZICARA.x, z: ZICARA.z1 + 5 }, gore: { x: ZICARA.x, z: ZICARA.z2 + 5.5 } };
  for (const p of Object.values(peroni)) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.0, 36), new THREE.MeshBasicMaterial({ color: 0x3d8bfd, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(p.x, gy(p.x, p.z) + 0.08, p.z);
    root.add(ring);
  }

  // ---------------- skakaonica: rubovi zaletišta, prag, oznake daljine, sudački toranj
  const railMat = lam(0xc0392b);
  for (let z = SKOK.zVrh; z < SKOK.zPrag; z += 1.5) {
    for (const s of [-1, 1]) {
      const x = SKOK.x + s * (SKOK.w / 2 + 0.15);
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 1.55), railMat);
      r.position.set(x, papukTlo(SKOK.x, z + 0.75) + 0.25, z + 0.75);
      r.rotation.x = Math.atan2(papukTlo(SKOK.x, z + 1.5) - papukTlo(SKOK.x, z), 1.5) * -1;
      r.userData.razmakIgnore = true;
      root.add(r);
    }
  }
  const lip = new THREE.Mesh(new THREE.BoxGeometry(SKOK.w, 0.06, 0.35), lam(0xc0392b));
  lip.position.set(SKOK.x, papukTlo(SKOK.x, SKOK.zPrag - 0.2) + 0.04, SKOK.zPrag - 0.2);
  root.add(lip);
  for (const d of [10, 16, 21.5, 24.5, 30]) {
    const z = SKOK.zPrag + d;
    const col = d === 16 ? '#cd7f32' : d === 21.5 ? '#c0c7cf' : d === 24.5 ? '#ffc83d' : '#3d8bfd';
    const line = new THREE.Mesh(new THREE.BoxGeometry(SKOK.w + 1.6, 0.04, 0.25), new THREE.MeshBasicMaterial({ color: new THREE.Color(col) }));
    line.position.set(SKOK.x, papukTlo(SKOK.x, z) + 0.06, z);
    line.userData.razmakIgnore = true;
    root.add(line);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), textBoard([`${String(d).replace('.', ZAREZ)} m`], { w: 1.4, h: 0.7, bg: col, color: '#1d1d1d', size: 60 }));
    tag.position.set(SKOK.x - SKOK.w / 2 - 1.6, papukTlo(SKOK.x - SKOK.w / 2 - 1.6, z) + 0.8, z);
    tag.rotation.y = -Math.PI / 2;
    root.add(tag);
  }
  {
    // sudački toranj uz doskočište
    const tx = SKOK.x + 8.5;
    const tz = SKOK.zPrag + 12;
    const base = gy(tx, tz);
    const g = new THREE.Group();
    g.position.set(tx, base, tz);
    for (const [sx, sz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) box(0.25, 5, 0.25, lam(0x6b4a2a), sx, 2.5, sz, 0, g);
    box(3.2, 2, 3.2, lam(0xb08a5a), 0, 5.8, 0, 0, g);
    box(3.0, 0.7, 0.1, lam(0x9fd8ff), 0, 6.1, -1.62, 0, g);
    const r = gableRoof(3.6, 3.6, 1, roofMat);
    r.position.y = 6.8;
    g.add(r);
    root.add(g);
    addBox(tx, tz, 3.2, 3.2, 0, 7.4);
  }
  // startna kućica na vrhu zaletišta
  {
    const sx = SKOK.x;
    const sz = SKOK.zVrh - 7.5;
    const g = new THREE.Group();
    g.position.set(sx, gy(sx, sz), sz);
    box(4, 2.6, 2.4, lam(0xb08a5a), 0, 1.3, 0, 0, g);
    const r = gableRoof(4.4, 2.8, 1, roofMat);
    r.position.y = 2.6;
    g.add(r);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.7), textBoard(['SKAKAONICA ⬇'], { w: 3.4, h: 0.7, bg: '#c0392b', size: 52 }));
    s.position.set(0, 2.0, 1.22);
    g.add(s);
    root.add(g);
    addBox(sx, sz, 4, 2.4, 0, 2.6);
  }

  // ---------------- skijaški dom (velika drvena kuća sa snijegom na krovu)
  // popis za prava pročelja na visokoj i ultra grafici (procelja.js)
  const kuce = (root.userData.kuce = []);
  function kuca(x, z, w, d, h, ry, natpis, boja = 0x8a5a32) {
    const skrij = [];
    const base = gy(x, z);
    const g = new THREE.Group();
    g.position.set(x, base, z);
    g.rotation.y = ry;
    box(w, h, d, lam(boja), 0, h / 2, 0, 0, g);
    // grede i prozori
    for (const sx of [-w / 2 + 0.1, w / 2 - 0.1]) box(0.2, h, 0.2, lam(0x4a2e18), sx, h / 2, d / 2 + 0.02, 0, g);
    for (let i = 0; i < Math.floor(w / 3); i++) {
      const wx = -w / 2 + 1.6 + i * 3;
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0), new THREE.MeshLambertMaterial({ color: 0xffe9a0, emissive: 0x7a5a10 }));
      win.position.set(wx, h * 0.6, d / 2 + 0.03);
      g.add(win);
      skrij.push(win);
    }
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.0), lam(0x4a2e18));
    door.position.set(0, 1.0, d / 2 + 0.04);
    g.add(door);
    skrij.push(door);
    kuce.push({ x, z, y: base, w, d, h, rotY: ry, cols: Math.floor(w / 2.9), door: true, roofH: 2.4, krov: 0x6b3a22, prep: 1.1, stil: 'drvo', snijeg: true, skrij });
    const roof = gableRoof(w + 1, d + 1.2, 2.4, lam(0x6b3a22));
    roof.position.y = h;
    g.add(roof);
    const snow = gableRoof(w + 1.1, d + 1.3, 2.45, povrsina(lam(0xf6f9fc), 'snijeg'));
    snow.position.y = h + 0.12;
    snow.scale.set(1, 0.85, 1);
    g.add(snow);
    const chim = box(0.7, 1.6, 0.7, lam(0x7a6a5a), w / 4, h + 2.0, -d / 6, 0, g);
    if (natpis) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w - 1, 6), 0.8), textBoard(natpis, { w: Math.min(w - 1, 6), h: 0.8, bg: '#3b2d1f', color: '#ffe08a', size: 50 }));
      s.position.set(0, h - 0.6, d / 2 + 0.05);
      g.add(s);
    }
    root.add(g);
    addBox(x, z, w, d, ry, h + 2);
    // dim iz dimnjaka
    const smoke = [];
    const smMat = new THREE.MeshBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.45, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 5), smMat);
      g.add(p);
      smoke.push(p);
    }
    updaters.push((dt, t) => smoke.forEach((p, i) => {
      const k = (t * 0.35 + i / 4) % 1;
      p.position.set(w / 4 + Math.sin(t + i) * 0.3 * k, h + 2.8 + k * 3, -d / 6 - k * 0.6);
      p.scale.setScalar(0.6 + k * 1.6);
    }));
    void chim;
    return g;
  }
  kuca(-12, 98, 12, 8, 4.2, 0, ['SKIJAŠKI DOM PAPUK']);
  kuca(26, -107, 8, 6, 3.4, 0, ['PLANINARSKA KUĆA']);
  // štenara zaprege
  kuca(-82, 110, 6, 4, 2.6, 0, ['ŠTENARA'], 0x9a6a3c);

  sudariCurlinga(CURLING_PAPUK, addBox);
  root.add(dodajCurling(CURLING_PAPUK, { textBoard, gy }));
  // isti stup za prijavu kao u Sportskom svijetu, okrenut da ne stoji između kruga i leda
  const prijava = alat({ id: 'curling_papuk', ...CURLING_P.prijava }, { gy, stalniSudar: (c) => colliders.push(c) });
  stupPrijave(prijava, { ...CURLING_P, name: 'Curling' });
  root.add(prijava.g);
  updaters.push((dt, t) => prijava.giba.forEach(([o, fn]) => fn(o, dt, t)));

  // ---------------- Ledena arena: klizalište, ograda, tribine, semafor, zastave
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(LED.x2 - LED.x1, LED.z2 - LED.z1), new THREE.MeshLambertMaterial({ color: 0xcfeefa, emissive: 0x16323d, transparent: true, opacity: 0.95 }));
  ice.rotation.x = -Math.PI / 2;
  ice.position.set((LED.x1 + LED.x2) / 2, 0.05, (LED.z1 + LED.z2) / 2);
  ice.userData.razmakIgnore = true;
  root.add(ice);
  // crte na ledu
  for (const x of [(LED.x1 + LED.x2) / 2]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.3, LED.z2 - LED.z1), new THREE.MeshBasicMaterial({ color: 0xd0302a }));
    l.rotation.x = -Math.PI / 2;
    l.position.set(x, 0.06, (LED.z1 + LED.z2) / 2);
    root.add(l);
  }
  const circ = new THREE.Mesh(new THREE.RingGeometry(3.8, 4.1, 40), new THREE.MeshBasicMaterial({ color: 0x2f7fc1, side: THREE.DoubleSide }));
  circ.rotation.x = -Math.PI / 2;
  circ.position.set((LED.x1 + LED.x2) / 2, 0.065, (LED.z1 + LED.z2) / 2);
  root.add(circ);
  // ograda oko leda (niska, s otvorom na zapadu za ulaz)
  const board = lam(0xf4f4f4);
  const GAP = { z1: 102, z2: 108 };
  const ogradi = (x1, z1, x2, z2) => {
    const w = Math.max(0.2, x2 - x1);
    const d = Math.max(0.2, z2 - z1);
    box(w, 1.0, d, board, (x1 + x2) / 2, 0.5, (z1 + z2) / 2);
    addBox((x1 + x2) / 2, (z1 + z2) / 2, w, d, 0, 1.0);
  };
  ogradi(LED.x1, LED.z1 - 0.2, LED.x2, LED.z1);
  ogradi(LED.x1, LED.z2, LED.x2, LED.z2 + 0.2);
  ogradi(LED.x2, LED.z1, LED.x2 + 0.2, LED.z2);
  ogradi(LED.x1 - 0.2, LED.z1, LED.x1, GAP.z1);
  ogradi(LED.x1 - 0.2, GAP.z2, LED.x1, LED.z2);
  // tribine (stepenaste) i gledatelji
  const seatMat = lam(0x5a6a7a);
  const stand = (x1, z1, x2, z2, face) => {
    for (let k = 0; k < 3; k++) {
      // stepenice idu po dubini tribine; po duljini bi se kutija izvrnula i zacrnila snijeg iza nje
      const inset = k * ((face.endsWith('z') ? z2 - z1 : x2 - x1) / 3);
      let bx1 = x1;
      let bx2 = x2;
      let bz1 = z1;
      let bz2 = z2;
      if (face === 'z') bz1 = z1 + inset; // raste prema sjeveru (z manji = bliže ledu)
      if (face === '-z') bz2 = z2 - inset;
      if (face === 'x') bx1 = x1 + inset;
      if (face === '-x') bx2 = x2 - inset;
      box(bx2 - bx1, 1 + k * 0.9, bz2 - bz1, seatMat, (bx1 + bx2) / 2, (1 + k * 0.9) / 2, (bz1 + bz2) / 2);
    }
    addBox((x1 + x2) / 2, (z1 + z2) / 2, x2 - x1, z2 - z1, 0, 3);
  };
  stand(42, ARENA_VAN.z2 - 5, ARENA_VAN.x2 - 2, ARENA_VAN.z2, 'z');
  stand(42, ARENA_VAN.z1, ARENA_VAN.x2 - 2, ARENA_VAN.z1 + 5, '-z');
  stand(LED.x2 + 2, ARENA_VAN.z1 + 6, ARENA_VAN.x2, ARENA_VAN.z2 - 6, 'x');
  const fans = [];
  for (let x = 44; x < ARENA_VAN.x2 - 3; x += 2.2) {
    fans.push([x, ARENA_VAN.z2 - 1.2, 2.8], [x, ARENA_VAN.z1 + 1.2, 2.8]);
  }
  const fanCols = [0xd0302a, 0x2f7fc1, 0xf2a541, 0x3fb950, 0xff7ab3, 0xf4f4f4];
  const fanMesh = instanced(new THREE.CapsuleGeometry(0.28, 0.5, 3, 6), lam(0xffffff), fans, ([x, z, y], o) => o.position.set(x, y + 0.5, z), false);
  if (fanMesh) {
    fans.forEach((_, i) => fanMesh.setColorAt(i, new THREE.Color(fanCols[i % fanCols.length])));
    fanMesh.instanceColor.needsUpdate = true;
    updaters.push((dt, t) => {
      fans.forEach(([x, z, y], i) => {
        dummy.position.set(x, y + 0.5 + Math.max(0, Math.sin(t * 3 + i)) * 0.15, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        fanMesh.setMatrixAt(i, dummy.matrix);
      });
      fanMesh.instanceMatrix.needsUpdate = true;
    });
  }
  // semafor na sjevernoj tribini (zima.js crta rezultate)
  const tablaCv = document.createElement('canvas');
  tablaCv.width = 512;
  tablaCv.height = 256;
  const tablaTex = new THREE.CanvasTexture(tablaCv);
  tablaTex.colorSpace = THREE.SRGBColorSpace;
  const tabla = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshBasicMaterial({ map: tablaTex }));
  tabla.position.set((LED.x1 + LED.x2) / 2, 8.5, ARENA_VAN.z2 - 0.5);
  tabla.rotation.y = Math.PI;
  root.add(tabla);
  box(12.6, 6.6, 0.4, lam(0x23272e), tabla.position.x, 8.5, ARENA_VAN.z2 - 0.1);
  for (const s of [-1, 1]) box(0.4, 6, 0.4, lam(0x23272e), tabla.position.x + s * 5.6, 3, ARENA_VAN.z2 - 0.1);
  // natpis iznad ulaza
  {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.1), textBoard(['❄ LEDENA ARENA ❄'], { w: 7, h: 1.1, bg: '#1f4f7a', size: 60 }));
    s.position.set(ARENA_VAN.x1 + 1, 4.2, (LED.z1 + LED.z2) / 2);
    s.rotation.y = -Math.PI / 2;
    root.add(s);
    for (const z of [100.5, 109.5]) {
      box(0.35, 4.6, 0.35, steel, ARENA_VAN.x1 + 1, 2.3, z);
      addCircle(ARENA_VAN.x1 + 1, z, 0.25, 4.6);
    }
  }
  // zastave Zimskih igara (svaka u drugoj boji) i plamen igara
  const flagCols = [0x2f7fc1, 0xf2a541, 0x1d1d1d, 0x3fb950, 0xd0302a];
  flagCols.forEach((c, i) => {
    const x = 45 + i * 12;
    const z = ARENA_VAN.z1 - 1.5;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 6, 6), steel);
    p.position.set(x, 3, z);
    root.add(p);
    addCircle(x, z, 0.12, 6);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), lam(c, { side: THREE.DoubleSide }));
    f.position.set(x + 0.85, 5.4, z);
    root.add(f);
    updaters.push((dt, t) => { f.rotation.y = Math.sin(t * 2 + i) * 0.25; });
  });
  {
    const bx = 30;
    const bz = 120;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.5, 0.8, 12), lam(0xc9a046));
    bowl.position.set(bx, 3.4, bz);
    root.add(bowl);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 3, 10), lam(0xe8eef5));
    col.position.set(bx, 1.5, bz);
    root.add(col);
    addCircle(bx, bz, 0.6, 3.8);
    const flames = [];
    for (let i = 0; i < 3; i++) {
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.45 - i * 0.1, 1.3 - i * 0.2, 8), new THREE.MeshBasicMaterial({ color: [0xff9a2a, 0xffc83d, 0xfff2a0][i], transparent: true, opacity: 0.9 }));
      fl.position.set(bx, 4.3, bz);
      root.add(fl);
      flames.push(fl);
    }
    updaters.push((dt, t) => flames.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.18; f.rotation.y = t * (1 + i); }));
  }
  // postolje za pobjednike (1, 2, 3)
  const podij = { x: 24, z: 113 };
  for (const [dx, h, c, n] of [[0, 1.2, 0xffc83d, '1'], [-1.9, 0.8, 0xc0c7cf, '2'], [1.9, 0.55, 0xcd7f32, '3']]) {
    box(1.8, h, 1.6, lam(c), podij.x + dx, h / 2, podij.z);
    addBox(podij.x + dx, podij.z, 1.8, 1.6, 0, h, { top: true });
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), textBoard([n], { w: 0.8, h: 0.8, bg: '#ffffff', color: '#1d1d1d', size: 70 }));
    lbl.position.set(podij.x + dx, h / 2, podij.z + 0.81);
    root.add(lbl);
  }
  // ploča za prijave na Zimske igre
  {
    const P = IGRE.ploca;
    const g = new THREE.Group();
    g.position.set(P.x, 0, P.z);
    for (const s of [-1, 1]) box(0.18, 2.6, 0.18, lam(0x23272e), s * 1.3, 1.3, 0, 0, g);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.5), textBoard(['ZIMSKE IGRE', 'prijave [E]'], { w: 2.8, h: 1.5, bg: '#1d6f5a', size: 64 }));
    face.position.set(0, 1.9, 0.1);
    face.rotation.y = 0;
    g.add(face);
    const back = face.clone();
    back.rotation.y = Math.PI;
    back.position.z = -0.1;
    g.add(back);
    g.rotation.y = -Math.PI / 2;
    root.add(g);
    addBox(P.x, P.z, 0.4, 2.8, 0, 2.6);
  }

  // ---------------- staza zaprege: zastavice s brojevima
  ZAPREGA.pts.forEach((p, i) => {
    const g = new THREE.Group();
    g.position.set(p.x, gy(p.x, p.z), p.z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), lam(0x333a44));
    pole.position.y = 1.3;
    g.add(pole);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7), textBoard([String(i + 1)], { w: 1.0, h: 0.7, bg: '#f2a541', color: '#1d1d1d', size: 70 }));
    f.position.set(0.52, 2.2, 0);
    g.add(f);
    const f2 = f.clone();
    f2.rotation.y = Math.PI;
    g.add(f2);
    g.position.x += 3.6; // zastavica stoji uz krug kroz koji se prolazi
    g.userData.razmakIgnore = true;
    root.add(g);
  });
  // saonice i kućice za pse kod štenare
  for (const [x, z] of [[-88, 106], [-88, 114], [-76, 114]]) {
    const g = new THREE.Group();
    g.position.set(x, gy(x, z), z);
    box(1.4, 1.0, 1.6, lam(0xb0703a), 0, 0.5, 0, 0, g);
    const r = gableRoof(1.6, 1.8, 0.6, lam(0x6b3a22));
    r.position.y = 1.0;
    g.add(r);
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), lam(0x1d1d1d));
    hole.position.set(0, 0.4, 0.81);
    g.add(hole);
    root.add(g);
    addBox(x, z, 1.4, 1.6, 0, 1.4);
  }

  // ---------------- dječje sanjkalište: mali brežuljak, sanjke, snjegović (kad ga Mia složi)
  const snjegovic = new THREE.Group();
  {
    const white = lam(0xffffff);
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 12), white);
    b1.position.y = 0.7;
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), white);
    b2.position.y = 1.75;
    const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), white);
    b3.position.y = 2.5;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 8), lam(0xf08a2a));
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 2.5, 0.48);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 6, 16), lam(0xd0302a));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 2.18;
    snjegovic.add(b1, b2, b3, nose, scarf);
    for (const sx of [-0.13, 0.13]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), lam(0x1d1d1d));
      eye.position.set(sx, 2.62, 0.33);
      snjegovic.add(eye);
    }
    for (const y of [1.6, 1.85, 2.0]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), lam(0x5a3a1a));
      b.position.set(0, y, 0.52);
      snjegovic.add(b);
    }
    snjegovic.position.set(SNJEGOVIC.x, gy(SNJEGOVIC.x, SNJEGOVIC.z), SNJEGOVIC.z);
    snjegovic.rotation.y = -0.4;
    snjegovic.visible = false;
    root.add(snjegovic);
  }
  for (const [x, z, ry, c] of [[20, 86, 0.4, 0xd0302a], [31, 88, -0.8, 0x2f7fc1]]) {
    const g = new THREE.Group();
    g.position.set(x, gy(x, z), z);
    g.rotation.y = ry;
    box(0.7, 0.12, 1.4, lam(c), 0, 0.3, 0, 0, g);
    for (const s of [-1, 1]) box(0.06, 0.06, 1.6, lam(0x333a44), s * 0.3, 0.12, 0.05, 0, g);
    g.userData.razmakIgnore = true;
    root.add(g);
  }

  // ---------------- vrh Papuk: kamena piramida, natpis, zastava
  {
    const { x, z } = MJESTA.vrh;
    const base = gy(x, z);
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.2, 4), lam(0x8d8f94));
    pyr.position.set(x + 2.5, base + 1.1, z - 2);
    pyr.castShadow = true;
    root.add(pyr);
    addCircle(x + 2.5, z - 2, 1.0, 2.2);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.5, 6), steel);
    pole.position.set(x + 2.5, base + 2.2 + 2.25, z - 2);
    root.add(pole);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), lam(0xd0302a, { side: THREE.DoubleSide }));
    fl.position.set(x + 3.25, base + 6.2, z - 2);
    root.add(fl);
    updaters.push((dt, t) => { fl.rotation.y = Math.sin(t * 2.6) * 0.35; });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), textBoard(['PAPUK', '953 m'], { w: 2.6, h: 0.9, bg: '#3b2d1f', color: '#ffe08a', size: 56 }));
    s.position.set(x - 2.2, base + 1.4, z - 1.4);
    s.rotation.y = 0.3;
    root.add(s);
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 0.12), lam(0x5b4430));
    sp.position.set(x - 2.2, base + 0.6, z - 1.5);
    root.add(sp);
    addCircle(x - 2.2, z - 1.5, 0.15, 1.6);
  }

  // ---------------- Rupnica: šesterokutni kameni stupovi od lave
  {
    const { x: rx, z: rz } = { x: -101, z: -40 };
    const stoneMat = lam(0x6f6a62);
    const capMat = lam(0xf6f9fc);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + rand() * 0.3;
      const r = 1 + rand() * 3.2;
      const x = rx + Math.cos(a) * r;
      const z = rz + Math.sin(a) * r * 0.8;
      const h = 1.6 + rand() * 3.6;
      const base = gy(x, z) - 0.2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, h, 6), stoneMat);
      col.position.set(x, base + h / 2, z);
      col.castShadow = true;
      root.add(col);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.12, 6), capMat);
      cap.position.set(x, base + h + 0.05, z);
      root.add(cap);
      addCircle(x, z, 0.55, h, { base });
    }
  }

  // ---------------- Jankovac: stijena sa smrznutim slapom Skakavac i zaleđeno jezerce
  {
    const { x: jx, z: jz } = MJESTA.jankovac;
    const base = gy(jx, jz - 10);
    const cliff = litica({ w: 16.4, h: 9.2, d: 4.6, boja: 0x8d8f94, sjeme: 2, snijeg: true, prolaz: 3 });
    cliff.position.set(jx, base - 0.4, jz - 11.2);
    root.add(cliff);
    addBox(jx, jz - 11, 16, 4, 0, 9, { base });
    const fall = ledeniSlap({ w: 3.4, h: 9 });
    fall.position.set(jx, base, jz - 9);
    root.add(fall);
    for (let i = 0; i < 9; i++) {
      const ic = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1 + rand() * 1.2, 6), new THREE.MeshLambertMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.9 }));
      ic.rotation.x = Math.PI;
      ic.position.set(jx - 7 + i * 1.7, base + 8.4, jz - 8.9);
      root.add(ic);
    }
    const pond = new THREE.Mesh(new THREE.CircleGeometry(6.5, 64), new THREE.MeshLambertMaterial({ color: 0xcfeefa, emissive: 0x16323d }));
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(jx, gy(jx, jz) + 0.06, jz - 1);
    pond.userData.razmakIgnore = true;
    root.add(pond);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), textBoard(['SLAP SKAKAVAC', 'Jankovac'], { w: 2.6, h: 0.8, bg: '#3b2d1f', color: '#ffe08a', size: 50 }));
    s.position.set(jx - 7.5, gy(jx - 7.5, jz + 4) + 1.4, jz + 4);
    s.rotation.y = 0.5;
    root.add(s);
    addCircle(jx - 7.5, jz + 4, 0.2, 1.8);
  }

  // ---------------- stijene oko ulaza u Ledenu špilju
  {
    const { x, z } = MJESTA.spilja;
    const rock = lam(0x7d7f86);
    for (const [dx, dz, w, h, d] of [[-7, -4, 6, 7, 6], [7, -4, 6, 6, 6], [0, -7, 18, 9, 5], [-11, 2, 4, 4, 5]]) {
      const b = box(w, h, d, rock, x + dx, gy(x + dx, z + dz) + h / 2 - 0.3, z + dz, 0.1 * dx);
      b.userData.razmakIgnore = true;
      addBox(x + dx, z + dz, w, d, 0.1 * dx, h);
      const cap = box(w + 0.2, 0.3, d + 0.2, lam(0xf6f9fc), x + dx, gy(x + dx, z + dz) + h - 0.15, z + dz, 0.1 * dx);
      cap.userData.razmakIgnore = true;
    }
  }

  // ---------------- putokazi
  function putokaz(x, z, ry, lines) {
    const g = new THREE.Group();
    g.position.set(x, gy(x, z), z);
    g.rotation.y = ry;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 0.14), lam(0x5b4430));
    post.position.y = 1.2;
    g.add(post);
    lines.forEach((l, i) => {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.42), textBoard([l], { w: 2.6, h: 0.42, bg: '#f2d04b', color: '#3a2408', size: 44 }));
      b.position.set(0, 2.1 - i * 0.5, 0.08);
      g.add(b);
      const bb = b.clone();
      bb.rotation.y = Math.PI;
      bb.position.z = -0.08;
      g.add(bb);
    });
    root.add(g);
    addCircle(x, z, 0.15, 2.4);
  }
  putokaz(-34, 112, 0.5, ['⬆ Žičara i staze', '➡ Ledena arena', '⬅ Štenara · Špilja']);
  putokaz(2, -94, 0, ['⬅ Vrh Papuk', '➡ Planinarska kuća', '⬇ Starti staza']);
  putokaz(46, 98, -0.6, ['⬆ Skakaonica', '➡ Bob staza']);
  putokaz(-90, 92, 0.9, ['⬅ Ledena špilja']);
  putokaz(-14, -100, 0, ['⬅ Vrh Papuk 953 m']);

  // ---------------- poučne ploče
  for (const p of PAPUK_PLOCE) {
    const g = new THREE.Group();
    g.position.set(p.x, gy(p.x, p.z), p.z);
    g.rotation.y = p.ry || 0;
    for (const s of [-0.8, 0.8]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), lam(0x5b4430));
      leg.position.set(s, 0.7, 0);
      g.add(leg);
    }
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.9), textBoard(p.natpis, { w: 1.8, h: 0.9, bg: '#1f4f7a', size: 44 }));
    face.position.set(0, 1.35, 0.06);
    g.add(face);
    const back = face.clone();
    back.rotation.y = Math.PI;
    back.position.z = -0.06;
    g.add(back);
    root.add(g);
    addBox(p.x, p.z, 1.8, 0.2, p.ry || 0, 1.8);
  }

  // ---------------- jele pod snijegom i kamenje (ne na stazama, pistama i mjestima)
  const zauz = zauzeto();
  const trees = [];
  const B = PAPUK_BOUNDS;
  for (let i = 0; i < 1400 && trees.length < 380; i++) {
    const x = B.minX + 4 + rand() * (B.maxX - B.minX - 8);
    const z = B.minZ + 4 + rand() * (B.maxZ - B.minZ - 8);
    if (naPisti(x, z)) continue;
    if (naStazi(x, z, 2.5)) continue;
    if (Math.abs(x - ZICARA.x) < 6 && z > ZICARA.z2 - 6 && z < ZICARA.z1 + 8) continue;
    if (Math.abs(x - SKOK.x) < 16 && z > SKOK.zVrh - 16 && z < SKOK.zKraj + 10) continue;
    if (x > ARENA_VAN.x1 - 14 && x < ARENA_VAN.x2 + 4 && z > ARENA_VAN.z1 - 6 && z < ARENA_VAN.z2 + 6) continue;
    if (x > -40 && x < 40 && z > 70) continue; // selo i dolina
    if (distPolyline([[ZAPREGA.start.x, ZAPREGA.start.z], ...ZAPREGA.pts.map((p) => [p.x, p.z]), [ZAPREGA.cilj.x, ZAPREGA.cilj.z]], x, z) < 6) continue;
    let ok = true;
    for (const p of zauz) if (Math.hypot(p.x - x, p.z - z) < 5) { ok = false; break; }
    if (!ok) continue;
    for (const t of trees) if (Math.hypot(t.x - x, t.z - z) < 3.2) { ok = false; break; }
    if (!ok) continue;
    const sl = Math.hypot(teren(x + 1, z) - teren(x - 1, z), teren(x, z + 1) - teren(x, z - 1)) / 2;
    if (sl > 1.2) continue;
    trees.push({ x, z, s: 0.8 + rand() * 0.7, ry: rand() * 6.28 });
  }
  // igralište s rukavicama ostaje čisto (miče se tek ovdje, da raspored ostale šume ostane isti)
  for (const t of trees.filter((q) => naIgralistu('papuk', q.x, q.z, 2.5))) trees.splice(trees.indexOf(t), 1);
  // ni u snowparku ni uz bob stazu
  for (const t of trees.filter((q) => uParku(q.x, q.z, 3) || uzBobStazu(q.x, q.z, 4))) trees.splice(trees.indexOf(t), 1);
  // ni na zaleđenom jezercu i pred slapom na Jankovcu
  const JV = MJESTA.jankovac;
  for (const t of trees.filter((q) => Math.hypot(q.x - JV.x, q.z - JV.z) < 9.5 || (Math.abs(q.x - JV.x) < 9 && q.z < JV.z && q.z > JV.z - 15))) trees.splice(trees.indexOf(t), 1);
  function naPisti(x, z) {
    for (const p of PISTE) if (distPolyline(p.pts, x, z) < p.sirina / 2 + 4) return true;
    return false;
  }
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.25, 1.4, 6);
  instanced(trunkGeo, lam(0x5a3e28), trees, (t, o) => { o.position.set(t.x, gy(t.x, t.z) + 0.7 * t.s, t.z); o.scale.setScalar(t.s); o.rotation.y = t.ry; });
  for (const [y, r, h, c] of [[1.6, 1.6, 2.2, 0x2c5a3a], [2.8, 1.25, 1.9, 0x2f6240], [3.8, 0.85, 1.6, 0x356a46]]) {
    instanced(new THREE.ConeGeometry(r, h, 8), lam(c), trees, (t, o) => { o.position.set(t.x, gy(t.x, t.z) + y * t.s, t.z); o.scale.setScalar(t.s); o.rotation.y = t.ry; });
    instanced(new THREE.ConeGeometry(r * 0.82, h * 0.42, 8), lam(0xf6f9fc), trees, (t, o) => { o.position.set(t.x, gy(t.x, t.z) + (y + h * 0.32) * t.s, t.z); o.scale.setScalar(t.s); o.rotation.y = t.ry; }, false);
  }
  for (const t of trees) colliders.push(Object.assign(circleCollider(t.x, t.z, 0.35 * t.s, gy(t.x, t.z) + 4.5 * t.s, { kind: 'tree' }), { base: gy(t.x, t.z), kind: 'tree' }));
  const rocks = [];
  for (let i = 0; i < 300 && rocks.length < 40; i++) {
    const x = B.minX + 6 + rand() * (B.maxX - B.minX - 12);
    const z = B.minZ + 6 + rand() * 120;
    if (naPisti(x, z) || naStazi(x, z, 2) || naIgralistu('papuk', x, z) || (Math.abs(x - SKOK.x) < 14 && z > SKOK.zVrh - 14) || Math.abs(x - ZICARA.x) < 6) continue;
    let ok = true;
    for (const p of [...zauz, ...trees, ...rocks]) if (Math.hypot(p.x - x, p.z - z) < 4) { ok = false; break; }
    if (ok && !uParku(x, z, 2) && !uzBobStazu(x, z, 3.5)) rocks.push({ x, z, s: 0.5 + rand() * 0.9 });
  }
  instanced(new THREE.DodecahedronGeometry(1, 0), lam(0x8d8f94), rocks, (r, o) => { o.position.set(r.x, gy(r.x, r.z) + 0.2, r.z); o.scale.set(r.s * 1.2, r.s * 0.7, r.s); });
  instanced(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xf6f9fc), rocks, (r, o) => { o.position.set(r.x, gy(r.x, r.z) + 0.2 + r.s * 0.45, r.z); o.scale.set(r.s * 1.05, r.s * 0.35, r.s * 0.9); }, false);
  for (const r of rocks) colliders.push(Object.assign(circleCollider(r.x, r.z, r.s * 0.95, gy(r.x, r.z) + r.s * 0.9), { base: gy(r.x, r.z) }));

  // ---------------- snijeg koji pada oko psa
  const FLAKES = 900;
  const flakePos = new Float32Array(FLAKES * 3);
  const flakeSeed = new Float32Array(FLAKES);
  for (let i = 0; i < FLAKES; i++) {
    flakePos[i * 3] = (rand() - 0.5) * 60;
    flakePos[i * 3 + 1] = rand() * 24;
    flakePos[i * 3 + 2] = (rand() - 0.5) * 60;
    flakeSeed[i] = rand() * 10;
  }
  const flakeGeo = new THREE.BufferGeometry();
  flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3));
  const flakeTex = makeCanvas(32, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
  const flakes = new THREE.Points(flakeGeo, new THREE.PointsMaterial({ size: 0.28, map: flakeTex, transparent: true, depthWrite: false, color: 0xffffff }));
  flakes.frustumCulled = false;
  flakes.userData.razmakIgnore = true;
  root.add(flakes);
  const snijeg = {
    update(dt, t, cx, cy, cz) {
      flakes.position.set(cx, cy - 6, cz);
      for (let i = 0; i < FLAKES; i++) {
        let y = flakePos[i * 3 + 1] - dt * (1.1 + (flakeSeed[i] % 1) * 0.8);
        if (y < 0) y += 24;
        flakePos[i * 3 + 1] = y;
        flakePos[i * 3] += Math.sin(t * 0.8 + flakeSeed[i]) * dt * 0.4;
      }
      flakeGeo.attributes.position.needsUpdate = true;
    },
  };

  // ---------------- granice i javne funkcije svijeta
  const bounds = { minX: B.minX, maxX: B.maxX, minZ: B.minZ, maxZ: B.maxZ };
  // velika staza za snowboard: zaseban brijeg na zapadu, složi se tek kad pas prvi put dođe na nju
  let staza = null;
  function naVelikojStazi(da) {
    if (da && !staza) {
      staza = velikaStaza(textBoard, snowTex);
      root.add(staza.g);
    }
    if (staza) staza.g.visible = da;
    Object.assign(bounds, da ? STAZA_GRANICE : { minX: B.minX, maxX: B.maxX, minZ: B.minZ, maxZ: B.maxZ });
    svijet.noNav = da; // njuška ondje ne traži put
    svijet.fog.far = da ? 330 : 230;
    return staza;
  }
  function zoneAt(x, z) {
    for (const zone of PAPUK_ZONES) {
      const [x1, z1, x2, z2] = zone.rect;
      if (x >= x1 && x <= x2 && z >= z1 && z <= z2) return zone;
    }
    return PAPUK_ZONES[PAPUK_ZONES.length - 1];
  }
  function update(dt, t) {
    for (const fn of updaters) fn(dt, t);
  }

  const svijet = attachPhysics({
    id: 'papuk',
    hilly: true,
    root,
    colliders,
    roads,
    groundHeight: gy,
    navCost: (x, z) => (naStazi(x, z, 0.6) ? 1 : 2),
    isWater: () => false,
    isIce: naLedu,
    zoneAt,
    zones: PAPUK_ZONES,
    update,
    updaters,
    spawn: PAPUK_SPAWN,
    bounds,
    fog: { color: 0xdfe8f2, near: 60, far: 230 },
    noAmbient: true,
    map: { ponds: [], bg: '#dfe8f0' },
    name: 'Papuk',
    vrata,
    peroni,
    snijeg,
    tabla: { canvas: tablaCv, tex: tablaTex },
    podij,
    setSnjegovic(on) {
      snjegovic.visible = !!on;
    },
    naVelikojStazi,
  });
  return svijet;
}
