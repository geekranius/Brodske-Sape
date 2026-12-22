// Dolina skloništa: ravna zelena dolina s alejom i dvanaest dvorišta. Svako dvorište ima dva
// izgleda: sklonište (kuća, ograda, kućice, zdjele) ili slobodno mjesto s pozivom na prijavu.
// world.postavi(i, skloniste) mijenja izgled, natpis i sudare kad stigne popis skloništa.
import * as THREE from 'three';
import { circleCollider, boxCollider, segmentCollider, attachPhysics } from './physics.js';
import { textBoard } from './papuk.js';
import { makeWaterMaterial } from './water.js';
import { SK_BOUNDS, SK_SPAWN, SK_JEZERCE, SK_INFO, SK_ZONES, SK_ULAZ_BROD, PARC, PARCELE, KUCA, PLOCA, POMOC, naParceli, parcelaAt } from './sklonista-sadrzaj.js';
import { OGLEDNO } from './sklonista-podaci.js';
import { spojiNepomicno } from './spoji.js';
import { createDuck } from './models.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });

function rng(seed) {
  let a = seed;
  return () => {
    a = (a * 1103515245 + 12345) & 0x7fffffff;
    return a / 0x7fffffff;
  };
}

function krov(w, d, h, mat) {
  // sljeme ide uzduž lokalne osi z
  const a = w / 2;
  const b = d / 2;
  const v = [
    -a, 0, b, a, 0, b, 0, h, b, a, 0, -b, -a, 0, -b, 0, h, -b,
    a, 0, b, a, 0, -b, 0, h, -b, a, 0, b, 0, h, -b, 0, h, b,
    -a, 0, -b, -a, 0, b, 0, h, b, -a, 0, -b, 0, h, b, 0, h, -b,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  return m;
}

export function createSklonistaWorld(scene) {
  const root = new THREE.Group();
  root.name = 'sklonistaWorld';
  scene.add(root);
  const colliders = [];
  const updaters = [];
  const GEO = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
    krosnja: new THREE.IcosahedronGeometry(1, 1),
    krug: new THREE.CircleGeometry(1, 24),
    tunel: new THREE.TorusGeometry(0.85, 0.2, 7, 14, Math.PI),
  };
  const M = {
    drvo: lam(0x8a6b45), drvo2: lam(0xc98a4a), tamno: lam(0x5a4632), bijelo: lam(0xf5efe2), kamen: lam(0xb9b0a2),
    staklo: lam(0x9fd8ff, { emissive: 0x16323c }), rupa: new THREE.MeshBasicMaterial({ color: 0x2a1d14 }), metal: lam(0x7d8790),
    zuto: lam(0xffd25a), voda: lam(0x5fc8ec), hrana: lam(0x9a5f35), lisce: [lam(0x5f9a45), lam(0x74ac4e), lam(0x4f8a42)],
  };
  const put = (parent, geo, mat, x, y, z, sx, sy, sz, ry = 0, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.y = ry;
    m.castShadow = shadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const box = (parent, mat, x, y, z, w, h, d, ry = 0) => put(parent, GEO.box, mat, x, y, z, w, h, d, ry);
  const natpis = (parent, lines, x, y, z, w, h, ry, opts = {}) => {
    const mat = textBoard(lines, { w, h, ...opts });
    mat.userData.unique = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    parent.add(m);
    return m;
  };

  // ---------------------------------------------------------------- tlo, aleja i trg
  const tlo = new THREE.Mesh(new THREE.PlaneGeometry(520, 620), lam(0x86b558));
  tlo.rotation.x = -Math.PI / 2;
  tlo.receiveShadow = true;
  tlo.name = 'ground';
  root.add(tlo);
  const staza = (x, z, w, d, color, y = 0.02) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lam(color));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.userData.razmakIgnore = true;
    root.add(m);
  };
  const roads = [{ x: 0, z: -3, w: 10, d: 252, kind: 'korzo' }];
  staza(0, -3, 10, 252, 0xd9c9a6);
  const trg = new THREE.Mesh(new THREE.CircleGeometry(20, 48), lam(0xe0d0ae));
  trg.rotation.x = -Math.PI / 2;
  trg.position.set(0, 0.03, 142);
  trg.receiveShadow = true;
  trg.userData.razmakIgnore = true;
  root.add(trg);
  roads.push({ x: 0, z: 142, w: 28, d: 28, kind: 'korzo' });
  // velika šapa na trgu
  for (const [x, z, r] of [[0, 147, 2.2], [-2.7, 143.8, 0.95], [-0.95, 142.6, 1], [0.95, 142.6, 1], [2.7, 143.8, 0.95]]) {
    const m = new THREE.Mesh(GEO.krug, lam(0xe07a3f));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.045, z);
    m.scale.setScalar(r);
    m.userData.razmakIgnore = true;
    root.add(m);
  }

  // ---------------------------------------------------------------- brda na obzoru
  const brda = lam(0x6f9f52);
  const R = rng(77);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), brda);
    m.position.set(Math.cos(a) * (118 + R() * 24), -1, 3 + Math.sin(a) * (222 + R() * 26));
    m.scale.set(38 + R() * 22, 12 + R() * 16, 34 + R() * 20);
    root.add(m);
  }

  // ---------------------------------------------------------------- cvjetne livade, girlande, duga
  const CV = [0xffd84a, 0xff8fb1, 0xffffff, 0xb48cff, 0xff7a5c, 0x7cc4ff].map((c) => lam(c));
  {
    const D = new THREE.Object3D();
    const F = rng(4242);
    CV.forEach((m, k) => {
      const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), m, 260);
      for (let i = 0; i < 260; i++) {
        // rubovi aleje, razmaci između dvorišta i padine iza kuća
        const s = F() < 0.5 ? -1 : 1;
        const u = F();
        const x = u < 0.45 ? 5.6 + F() * 2.4 : u < 0.7 ? 9 + F() * 44 : 50.5 + F() * 34;
        const z = u >= 0.45 && u < 0.7 ? PARC.z0 - 21 - Math.floor(F() * 5) * PARC.razmak + (F() - 0.5) * 6 : -160 + F() * 325;
        const v = 0.09 + F() * 0.08;
        const tu = u < 0.45 && (z > 121 || z < -128);
        D.position.set(s * (tu ? 60 + k * 3 : x), 0.16 + v, z);
        D.scale.set(v, v * 0.7, v);
        D.updateMatrix();
        im.setMatrixAt(i, D.matrix);
      }
      im.userData.razmakIgnore = true;
      im.frustumCulled = false;
      root.add(im);
    });
    // girlande sa zastavicama preko aleje
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.22, 0, 0, 0, -0.5, 0, 0.22, 0, 0, -0.22, 0, 0, 0.22, 0, 0, 0, -0.5, 0], 3));
    tri.computeVertexNormals();
    for (let r = 0; r < 5; r++) {
      const z = PARC.z0 - 18 - r * PARC.razmak;
      for (let i = 0; i <= 20; i++) {
        const k = i / 20;
        const m = new THREE.Mesh(tri, CV[(i + r) % CV.length]);
        m.position.set(-6.6 + 13.2 * k, 3.75 - Math.sin(k * Math.PI) * 0.75 + 0.3, z);
        root.add(m);
      }
    }
    // duga nad jezercem
    [0xff6b5a, 0xffa53a, 0xffe25a, 0x7fd46a, 0x5ab8f0, 0x9a7be0].forEach((c, i) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(46 - i * 1.7, 0.85, 6, 60, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.42, depthWrite: false, fog: false }));
      m.position.set(0, -4, -196);
      m.userData.razmakIgnore = true;
      root.add(m);
    });
  }

  // ---------------------------------------------------------------- jezerce
  const J = SK_JEZERCE;
  const voda = new THREE.Mesh(new THREE.CircleGeometry(J.r, 48), makeWaterMaterial({ shore: { kind: 'circle', x: J.x, z: J.z, r: J.r } }));
  voda.rotation.x = -Math.PI / 2;
  voda.position.set(J.x, 0.05, J.z);
  voda.userData.razmakIgnore = true;
  root.add(voda);
  const obala = new THREE.Mesh(new THREE.RingGeometry(J.r - 0.3, J.r + 1.3, 48), lam(0xd9c58f));
  obala.rotation.x = -Math.PI / 2;
  obala.position.set(J.x, 0.035, J.z);
  obala.userData.razmakIgnore = true;
  root.add(obala);

  for (let i = 0; i < 5; i++) {
    const d = createDuck();
    d.userData.giba = true;
    root.add(d);
    updaters.push((dt, t) => {
      const a = t * 0.12 * (i % 2 ? 1 : -1) + i * 1.3;
      const r = 3 + (i % 3) * 1.6;
      d.position.set(J.x + Math.cos(a) * r, 0.02 + Math.sin(t * 1.7 + i) * 0.02, J.z + Math.sin(a) * r);
      d.rotation.y = i % 2 ? -a : Math.PI - a;
    });
  }

  // ---------------------------------------------------------------- drveće, klupe, lampe
  const stablo = (x, z, s = 1, k = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    put(g, GEO.cyl, M.tamno, 0, 1.3 * s, 0, 0.24 * s, 2.6 * s, 0.24 * s);
    put(g, GEO.krosnja, M.lisce[k % 3], 0, 3.7 * s, 0, 1.75 * s, 1.6 * s, 1.75 * s);
    put(g, GEO.krosnja, M.lisce[(k + 1) % 3], 0.7 * s, 4.7 * s, 0.3 * s, 1.1 * s, 1.0 * s, 1.1 * s);
    root.add(g);
    colliders.push(circleCollider(x, z, 0.35 * s, 5 * s, { kind: 'tree' }));
  };
  const klupa = (x, z, ry) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    box(g, M.drvo2, 0, 0.45, 0, 1.8, 0.09, 0.5);
    box(g, M.drvo2, 0, 0.8, -0.24, 1.8, 0.4, 0.07);
    for (const s of [-0.7, 0.7]) box(g, M.tamno, s, 0.22, 0, 0.1, 0.44, 0.45);
    root.add(g);
    colliders.push(boxCollider(x, z, 1.8, 0.55, ry, 0.5, { top: true }));
  };
  const lampa = (x, z) => {
    put(root, GEO.cyl, M.tamno, x, 1.7, z, 0.07, 3.4, 0.07);
    put(root, GEO.krosnja, lam(0xfff0c0, { emissive: 0x8a6a20 }), x, 3.5, z, 0.24, 0.24, 0.24, 0, false);
    colliders.push(circleCollider(x, z, 0.14, 3.4));
  };
  // u razmacima između dvorišta
  for (let r = 0; r < 5; r++) {
    const z = PARC.z0 - 21 - r * PARC.razmak;
    for (const s of [-1, 1]) {
      stablo(s * 16.5, z, 1.05, r + (s > 0 ? 1 : 0));
      stablo(s * 34, z + 0.6, 1.2, r + 2);
      stablo(s * 50, z - 0.5, 1.1, r);
      lampa(s * 6.6, z + 3);
      klupa(s * 7.4, z, (-s * Math.PI) / 2);
    }
  }
  for (const [x, z, s] of [[-22, 158, 1.2], [22, 158, 1.2], [-30, 142, 1.1], [30, 140, 1.15], [-16, 163, 1], [16, 164, 1.05], [-17, -138, 1.1], [17, -140, 1.2], [-15, -157, 1.15], [15, -158, 1], [-32, -146, 1.2], [33, -150, 1.1], [-46, -140, 1], [47, -138, 1.1], [44, 148, 1.2], [-45, 150, 1.2]]) stablo(x, z, s, Math.round(x + z) & 3);
  klupa(-11.5, -143, Math.PI / 2);
  klupa(11.5, -150, -Math.PI / 2);
  lampa(-8, 124);
  lampa(8, 124);

  // ---------------------------------------------------------------- info točka na trgu
  {
    const { x, z } = SK_INFO;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = -0.7;
    for (const sx of [-1.7, 1.7]) box(g, M.drvo, sx, 1.4, 0, 0.18, 2.8, 0.18);
    box(g, M.drvo2, 0, 1.55, -0.05, 3.3, 1.8, 0.1);
    const k = krov(1.3, 4.2, 0.5, lam(0xc4553f));
    k.rotation.y = Math.PI / 2;
    k.position.y = 2.8;
    g.add(k);
    natpis(g, ['🏠 INFO TOČKA', 'popis skloništa', 'partneri · upiši kod'], 0, 1.55, 0.02, 3.1, 1.6, 0, { bg: '#1f5f5b', size: 58 });
    root.add(g);
    colliders.push(boxCollider(x, z, 3.7, 0.5, -0.7, 3.2));
  }
  natpis(root, ['DOLINA SKLONIŠTA'], 0, 5.05, 126.2, 11, 1.1, 0, { bg: '#1f5f5b', size: 80 });
  {
    const n = natpis(root, ['HVALA NA POSJETU ♥'], 0, 5.05, 125.8, 11, 1.1, Math.PI, { bg: '#1f5f5b', size: 80 });
    n.userData.razmakIgnore = true;
    for (const s of [-1, 1]) {
      box(root, M.drvo, s * 5.6, 2.8, 126, 0.3, 5.6, 0.3);
      colliders.push(boxCollider(s * 5.6, 126, 0.3, 0.3, 0, 5.6));
    }
    box(root, M.drvo, 0, 5.7, 126, 11.6, 0.2, 0.4);
  }
  kombi(root, colliders, -14, 147, 0.5);

  // ---------------------------------------------------------------- dvorišta
  const slotovi = PARCELE.map((p) => {
    const puno = new THREE.Group();
    const prazno = new THREE.Group();
    root.add(puno, prazno);
    const cPuno = [];
    const cPrazno = [];
    const at = (u, v) => naParceli(p, u, v);
    const front = p.s > 0 ? -Math.PI / 2 : Math.PI / 2; // lice prema aleji

    // --- ograda s vratima prema aleji
    const og = 1.05;
    const letva = (x1, z1, x2, z2) => {
      const L = Math.hypot(x2 - x1, z2 - z1);
      const ry = Math.atan2(x2 - x1, z2 - z1);
      for (const y of [0.42, 0.86]) box(puno, M.drvo, (x1 + x2) / 2, y, (z1 + z2) / 2, 0.07, 0.13, L, ry);
      const n = Math.max(1, Math.round(L / 2.6));
      for (let i = 0; i <= n; i++) box(puno, M.drvo, x1 + ((x2 - x1) * i) / n, og / 2, z1 + ((z2 - z1) * i) / n, 0.14, og, 0.14);
      cPuno.push(segmentCollider(x1, z1, x2, z2, 0.16, og, { kind: 'fence' }));
    };
    const S = PARC.sir / 2;
    const uglovi = [at(0, -S), at(0, -PARC.vrata), at(0, PARC.vrata), at(0, S), at(PARC.dub, S), at(PARC.dub, -S)];
    for (const [a, b] of [[0, 1], [2, 3], [3, 4], [4, 5], [5, 0]]) letva(uglovi[a].x, uglovi[a].z, uglovi[b].x, uglovi[b].z);
    for (const v of [-PARC.vrata, PARC.vrata]) {
      const q = at(0, v);
      box(puno, M.bijelo, q.x, 0.8, q.z, 0.28, 1.6, 0.28);
      cPuno.push(boxCollider(q.x, q.z, 0.28, 0.28, 0, 1.6));
    }
    const ulaz = at(4, 0);
    const pod = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.4), lam(0xd9c9a6));
    pod.rotation.x = -Math.PI / 2;
    pod.position.set(ulaz.x, 0.025, ulaz.z);
    pod.receiveShadow = true;
    pod.userData.razmakIgnore = true;
    puno.add(pod);

    // --- pseći hotel: dva kata, balkoni, tende, cvijeće
    const h = at(KUCA.u, KUCA.v);
    const zid = new THREE.MeshLambertMaterial({ color: [0xffe3cf, 0xdff0ea, 0xfff0c4, 0xe9e0f7, 0xffd9de, 0xdcebfb][p.i % 6] });
    const krovMat = new THREE.MeshLambertMaterial({ color: 0x5f8f5a });
    krovMat.userData.unique = true;
    box(puno, zid, h.x, KUCA.h / 2, h.z, KUCA.du, KUCA.h, KUCA.dv);
    const kr = krov(KUCA.du + 1.2, KUCA.dv + 1.2, 2, krovMat);
    kr.position.set(h.x, KUCA.h, h.z);
    puno.add(kr);
    const lice = KUCA.u - KUCA.du / 2 - 0.04;
    const vr = at(lice, 0);
    box(puno, M.drvo2, vr.x, 1.15, vr.z, 0.1, 2.3, 1.5);
    const tenda = [lam(0xff8a6a), lam(0xffffff)];
    for (const v of [-6.4, -3.8, 3.8, 6.4]) {
      const q = at(lice, v);
      // prizemlje: vrata apartmana u visini psa, s malom tendom
      box(puno, M.bijelo, q.x, 0.95, q.z, 0.06, 1.9, 1.5);
      box(puno, M.staklo, q.x - p.s * 0.03, 0.9, q.z, 0.06, 1.65, 1.2);
      for (let k = 0; k < 4; k++) box(puno, tenda[k % 2], q.x - p.s * 0.4, 2.12, q.z - 0.6 + k * 0.4, 0.85, 0.08, 0.4);
      // kat: prozor i balkon s cvijećem
      box(puno, M.bijelo, q.x, 4.55, q.z, 0.06, 1.5, 1.4);
      box(puno, M.staklo, q.x - p.s * 0.03, 4.55, q.z, 0.06, 1.25, 1.15);
      box(puno, M.bijelo, q.x - p.s * 0.42, 3.72, q.z, 0.85, 0.1, 2);
      for (const y of [4.0, 4.3]) box(puno, M.drvo2, q.x - p.s * 0.82, y, q.z, 0.06, 0.07, 2);
      box(puno, M.drvo, q.x - p.s * 0.82, 3.95, q.z, 0.2, 0.22, 1.7);
      for (let k = 0; k < 4; k++) put(puno, GEO.krosnja, CV[(k + p.i) % CV.length], q.x - p.s * 0.82, 4.15, q.z - 0.65 + k * 0.43, 0.17, 0.15, 0.17, 0, false);
      // gredica uz zid
      const gr = at(KUCA.u - KUCA.du / 2 - 0.45, v);
      for (let k = 0; k < 6; k++) put(puno, GEO.krosnja, CV[(k * 2 + p.i) % CV.length], gr.x, 0.2, gr.z - 1.15 + k * 0.46, 0.16, 0.2, 0.16, 0, false);
    }
    // zvjezdice nad ulazom i zastavica na krovu
    for (let k = -2; k <= 2; k++) {
      const q = at(lice - 0.08, k * 0.55);
      put(puno, GEO.krosnja, M.zuto, q.x, 4.45, q.z, 0.09, 0.2, 0.2, 0, false);
    }
    put(puno, GEO.cyl, M.bijelo, h.x, KUCA.h + 3, h.z, 0.06, 2.4, 0.06);
    const zast = box(puno, lam(0xff7a5c), h.x, KUCA.h + 3.8, h.z + 0.6, 0.05, 0.7, 1.2);
    zast.userData.giba = true;
    updaters.push((dt, t) => (zast.rotation.y = Math.sin(t * 2 + p.i) * 0.25));
    cPuno.push(boxCollider(h.x, h.z, KUCA.du, KUCA.dv, 0, KUCA.h + 2));
    const imePoz = at(lice - 0.06, 0);
    const ime = natpis(puno, [''], imePoz.x, 2.98, imePoz.z, 5.6, 0.9, front);

    // --- pseće kućice uz ogradu
    for (let i = 0; i < 5; i++) {
      const q = at(5.5 + i * 4, -14.6);
      const g = new THREE.Group();
      g.position.set(q.x, 0, q.z);
      box(g, i % 2 ? M.bijelo : M.drvo2, 0, 0.5, 0, 1.4, 1, 1.6);
      put(g, GEO.cyl, lam([0xffd2c8, 0xbfe6ee, 0xffe6a8, 0xdccff5, 0xc9ecc9][i]), 0, 0.06, 1.35, 0.55, 0.12, 0.55, 0, false); // jastuk pred vratima
      const r = krov(1.7, 1.9, 0.55, lam([0xff7a6a, 0x4aa3b8, 0xf2b53a, 0x8a6bd0, 0x5fae6a][i]));
      r.position.y = 1;
      g.add(r);
      const o = put(g, GEO.krug, M.rupa, 0, 0.42, 0.81, 0.33, 0.4, 1, 0, false);
      o.receiveShadow = false;
      puno.add(g);
      cPuno.push(boxCollider(q.x, q.z, 1.4, 1.6, 0, 1.4, { top: true }));
    }
    // --- zdjele: voda i hrana
    for (const [u, mat] of [[17, M.voda], [18.6, M.hrana]]) {
      const q = at(u, 14.6);
      put(puno, GEO.cyl, M.metal, q.x, 0.12, q.z, 0.55, 0.24, 0.55);
      put(puno, GEO.cyl, mat, q.x, 0.23, q.z, 0.46, 0.05, 0.46, 0, false);
      cPuno.push(circleCollider(q.x, q.z, 0.55, 0.25, { top: true }));
    }
    // --- igralište: bazenčić, kućica s lopticama, tunel, podij i suncobran
    {
      const b = at(21.8, -9.9);
      put(puno, GEO.cyl, lam(0xff9fb0), b.x, 0.12, b.z, 2.15, 0.24, 2.15).userData.razmakIgnore = true;
      const v = put(puno, GEO.cyl, M.voda, b.x, 0.14, b.z, 1.95, 0.24, 1.95, 0, false);
      v.userData.razmakIgnore = true;
      const l = at(8.2, -9.8);
      for (const [dx, dz, w, d] of [[0, 1.6, 3.4, 0.18], [0, -1.6, 3.4, 0.18], [1.6, 0, 0.18, 3.4], [-1.6, 0, 0.18, 3.4]]) box(puno, lam(0x6fc0e8), l.x + dx, 0.16, l.z + dz, w, 0.32, d);
      const kg = rng(900 + p.i);
      for (let i = 0; i < 46; i++) put(puno, GEO.krosnja, CV[i % CV.length], l.x - 1.4 + kg() * 2.8, 0.14 + kg() * 0.12, l.z - 1.4 + kg() * 2.8, 0.17, 0.17, 0.17, 0, false);
      const t = at(11.4, 11.4);
      const T = [lam(0xff7a5c), lam(0xffd25a), lam(0x5fc0b0), lam(0x8a7be0)];
      for (let i = 0; i < 8; i++) {
        const m = put(puno, GEO.tunel, T[i % 4], t.x - 1.54 + i * 0.44, 0, t.z, 1, 1, 1, Math.PI / 2);
        m.rotation.y = Math.PI / 2;
      }
      cPuno.push(boxCollider(t.x, t.z, 3.6, 1.7, 0, 1.05, { top: true }));
      const pd = at(14.6, -9.9);
      box(puno, M.drvo2, pd.x, 0.3, pd.z, 1.9, 0.6, 1.9);
      put(puno, GEO.cyl, lam(0xffe08a), pd.x, 0.64, pd.z, 0.8, 0.1, 0.8, 0, false);
      cPuno.push(boxCollider(pd.x, pd.z, 1.9, 1.9, 0, 0.62, { top: true }));
      const su = at(24.6, -7.4);
      put(puno, GEO.cyl, M.bijelo, su.x, 1.2, su.z, 0.05, 2.4, 0.05);
      const kis = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.6, 10), lam(0xff9a5a));
      kis.position.set(su.x, 2.5, su.z);
      kis.castShadow = true;
      puno.add(kis);
      cPuno.push(circleCollider(su.x, su.z, 0.12, 2.4));
    }
    // --- stablo i klupa u dvorištu
    {
      const q = at(4.5, 13.4);
      const g = new THREE.Group();
      g.position.set(q.x, 0, q.z);
      put(g, GEO.cyl, M.tamno, 0, 1.2, 0, 0.22, 2.4, 0.22);
      put(g, GEO.krosnja, M.lisce[p.i % 3], 0, 3.3, 0, 1.6, 1.45, 1.6);
      puno.add(g);
      cPuno.push(circleCollider(q.x, q.z, 0.32, 4.6, { kind: 'tree' }));
      const k = at(24.8, 13.8);
      box(puno, M.drvo2, k.x, 0.45, k.z, 1.8, 0.09, 0.5);
      for (const s of [-0.7, 0.7]) box(puno, M.tamno, k.x + s, 0.22, k.z, 0.1, 0.44, 0.45);
      cPuno.push(boxCollider(k.x, k.z, 1.8, 0.55, 0, 0.5, { top: true }));
    }
    // --- oglasna ploča i kutija za pomoć uz aleju
    {
      const q = at(PLOCA[0], PLOCA[1]);
      box(puno, M.drvo, q.x, 0.9, q.z - 1.15, 0.14, 1.8, 0.14);
      box(puno, M.drvo, q.x, 0.9, q.z + 1.15, 0.14, 1.8, 0.14);
      box(puno, M.drvo2, q.x, 1.3, q.z, 0.1, 1.2, 2.4);
      cPuno.push(boxCollider(q.x, q.z, 0.3, 2.5, 0, 1.9));
      const k = at(POMOC[0], POMOC[1]);
      box(puno, lam(0xc4553f), k.x, 0.55, k.z, 0.9, 1.1, 0.9);
      box(puno, M.bijelo, k.x, 1.14, k.z, 1.02, 0.1, 1.02);
      natpis(puno, ['♥', 'POMOZI'], k.x - p.s * 0.47, 0.6, k.z, 0.8, 0.8, front, { bg: '#c4553f', size: 130 });
      cPuno.push(boxCollider(k.x, k.z, 0.95, 0.95, 0, 1.2));
    }
    const pq = at(PLOCA[0] - 0.07, PLOCA[1]);
    const ploca = natpis(puno, [''], pq.x, 1.3, pq.z, 2.2, 1.05, front);

    // --- slobodno mjesto: natpis i cvijeće
    {
      const q = at(PLOCA[0], 0);
      for (const v of [-1.9, 1.9]) box(prazno, M.drvo, q.x, 1.1, q.z + v, 0.16, 2.2, 0.16);
      box(prazno, M.drvo2, q.x, 1.6, q.z, 0.1, 1.5, 3.8);
      natpis(prazno, ['SLOBODNO MJESTO', 'za tvoje sklonište', 'priđi i prijavi ga'], q.x - p.s * 0.07, 1.6, q.z, 3.6, 1.35, front, { bg: '#4a7a2e', size: 62 });
      cPrazno.push(boxCollider(q.x, q.z, 0.3, 4, 0, 2.4));
      const cv = rng(500 + p.i * 17);
      const boje = [0xf2d04b, 0xff8fb1, 0xffffff, 0xb48cff];
      const D = new THREE.Object3D();
      boje.forEach((b) => {
        const im = new THREE.InstancedMesh(GEO.krosnja, lam(b), 26);
        for (let i = 0; i < 26; i++) {
          const f = at(2 + cv() * 32, -15 + cv() * 30);
          D.position.set(f.x, 0.24, f.z);
          D.scale.set(0.12, 0.09, 0.12);
          D.updateMatrix();
          im.setMatrixAt(i, D.matrix);
        }
        im.userData.razmakIgnore = true;
        prazno.add(im);
      });
    }
    return { p, puno, prazno, cPuno, cPrazno, ime, ploca, krovMat, kljuc: null, s: null };
  });

  const zoneP = PARCELE.map((p) => ({ id: `sk_p${p.i}`, name: 'Slobodno mjesto', color: '#8fbf5c' }));
  const novaPloca = (mesh, lines, w, h, opts) => {
    mesh.material.map?.dispose();
    mesh.material.dispose();
    mesh.material = textBoard(lines, { w, h, ...opts });
    mesh.material.userData.unique = true;
  };
  /** Postavi sklonište na parcelu i (null = slobodno mjesto). Vraća je li se izgled promijenio. */
  function postavi(i, s) {
    const t = slotovi[i];
    if (!t) return false;
    const br = s ? s.psi.filter((x) => x.status !== 'udomljen').length : 0;
    const kljuc = s ? `${s.id}|${s.ime}|${s.boja}|${br}|${s.dio}/${s.dijelova}` : '';
    t.s = s || null;
    if (t.kljuc === kljuc) return false;
    t.kljuc = kljuc;
    t.puno.visible = !!s;
    t.prazno.visible = !s;
    for (const c of s ? t.cPrazno : t.cPuno) {
      const k = colliders.indexOf(c);
      if (k >= 0) colliders.splice(k, 1);
    }
    for (const c of s ? t.cPuno : t.cPrazno) if (!colliders.includes(c)) colliders.push(c);
    zoneP[i].name = s ? s.ime + (s.dijelova > 1 ? ` (${s.dio}/${s.dijelova})` : '') : 'Slobodno mjesto';
    if (s) {
      t.krovMat.color.set(s.boja);
      novaPloca(t.ime, s.ogledno ? ['PSEĆI HOTEL', s.ime, 'OGLEDNO · izmišljeni psi'] : ['PSEĆI HOTEL', s.ime + (s.dijelova > 1 ? ` · ${s.dio}/${s.dijelova}` : '')], 5.6, 0.9, { bg: s.ogledno ? '#6a4a2a' : '#1f4f4b', size: 60 });
      novaPloca(t.ploca, ['PSI KOJI TRAŽE DOM', String(br), s.ogledno ? '(izmišljeni)' : s.mjesto], 2.2, 1.05, { bg: '#fff4dc', color: '#4a2f1c', size: 74 });
    }
    world._nav = null; // njuška ponovno izračuna putove (nove ograde i kuće)
    return true;
  }

  function isWater(x, z) {
    return (x - J.x) ** 2 + (z - J.z) ** 2 < (J.r - 0.6) ** 2;
  }
  // dno jezerca je plitko: pas gazi i pliva kao u drugim barama
  const groundHeight = (x, z) => {
    const d = Math.hypot(x - J.x, z - J.z);
    return d < J.r - 0.6 ? -Math.min(1.1, (J.r - 0.6 - d) * 0.6) : 0;
  };
  function zoneAt(x, z) {
    const p = parcelaAt(x, z);
    if (p) return zoneP[p.i];
    return SK_ZONES.find(({ rect: [x1, z1, x2, z2] }) => x >= x1 && x <= x2 && z >= z1 && z <= z2) || SK_ZONES[SK_ZONES.length - 1];
  }
  const world = attachPhysics({
    id: 'sklonista',
    root,
    colliders,
    roads,
    // u dvorištima nema rupa s blagom: tipka E tamo pripada psima
    noDig: PARCELE.map((p) => ({ x: p.x, z: p.z, w: PARC.dub + 4, d: PARC.sir + 4 })),
    groundHeight,
    isWater,
    waterSurfaceAt: () => 0.02,
    zoneAt,
    zones: SK_ZONES,
    update(dt, t) {
      for (const fn of updaters) fn(dt, t);
    },
    updaters,
    spawn: SK_SPAWN,
    bounds: { ...SK_BOUNDS },
    fog: { color: 0xdbe8d2, near: 90, far: 260 },
    map: { ponds: [{ x: J.x, z: J.z, r: J.r }], bg: '#86b558' },
    name: 'Dolina skloništa',
    slotovi,
    postavi,
    /** Nakon gradnje svih dijelova: nepomične mreže u nekoliko velikih (manje poziva crtanja). */
    spoji() {
      for (const t of slotovi) {
        t.puno.userData.odvojeno = t.prazno.userData.odvojeno = true;
        for (const m of [t.puno, t.prazno]) spojiNepomicno(m);
      }
      spojiNepomicno(root);
    },
  });
  for (let i = 0; i < PARCELE.length; i++) postavi(i, i === 0 ? OGLEDNO : null);
  return world;
}

// Bijelo-tirkizni kombi za prijevoz pasa (u Brodu i na trgu u Dolini)
function kombi(root, colliders, x, z, ry) {
  const g = new THREE.Group();
  const b = (mat, px, py, pz, w, h, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(px, py, pz);
    m.castShadow = true;
    g.add(m);
  };
  b(lam(0xf7f4ec), 0, 1.15, 0, 2, 1.7, 4.2);
  b(lam(0x3f8f8b), 0, 0.85, 0, 2.04, 0.4, 4.24);
  b(lam(0x9fd8ff, { emissive: 0x10303a }), 0, 1.6, 2.1, 1.8, 0.6, 0.08);
  for (const sx of [-1, 1]) for (const sz of [-1.35, 1.35]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.28, 14), lam(0x1d1d1d));
    w.rotation.z = Math.PI / 2;
    w.position.set(sx * 0.95, 0.37, sz);
    g.add(w);
  }
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.75), textBoard(['PSI U PRIJEVOZU ♥'], { w: 2.6, h: 0.75, bg: '#3f8f8b', size: 60 }));
    m.position.set(s * 1.03, 1.6, -0.4);
    m.rotation.y = (s * Math.PI) / 2;
    g.add(m);
  }
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  root.add(g);
  colliders.push(boxCollider(x, z, 2, 4.2, ry, 2.1));
}

export function addSklonistaEntrance(world) {
  if (!world?.root) return;
  kombi(world.root, world.colliders, SK_ULAZ_BROD.x + 5, SK_ULAZ_BROD.z - 0.2, Math.PI / 2);
}
