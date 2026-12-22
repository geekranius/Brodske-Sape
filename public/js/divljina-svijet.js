// Divljina — otvoreni svijet za grebanje, izradu i gradnju: Livadski dol s Vatrištem tragača,
// Hrastova šuma na sjeveru, Kameni brijeg sa špiljicom na istoku, Jezero Zrcalo s otočićem na
// jugu, Maglene močvare s Ruševnom kulom na zapadu, potok sa Starim mlinom i 24 parcele.
// Teren je mreža od 2 m čije vrhove lopata smije mijenjati (gradnja.js). Izvori (stabla,
// stijene, grmlje…) su InstancedMesh: kad pas sruši stablo, sakrije se samo jedan primjerak.
import * as THREE from 'three';
import { makeWaterMaterial } from './water.js';
import { circleCollider, boxCollider, attachPhysics } from './physics.js';
import {
  DV_BOUNDS, MREZA, N, CELL, VODA_Y, DV_SPAWN, MJESTA, POTOK, PARCELE, PARCELA, PREDJELI,
  osnovnaMreza, visinaIz, predjelAt, uJezeru, uPotoku, izvori, distPolyline, visinaParcele,
} from './divljina-teren.js';
import { DV_ZONES } from './divljina-sadrzaj.js';
import { textBoard } from './papuk.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });

export function createDivljinaWorld(scene) {
  const root = new THREE.Group();
  root.name = 'divljinaWorld';
  scene.add(root);
  const colliders = [];
  const updaters = [];
  // živa visina terena (lopata je mijenja); osnovna ostaje za vodu i parcele
  const H = new Float32Array(osnovnaMreza());
  const gy = (x, z) => visinaIz(H, x, z);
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
  function box(w, h, d, mat, x, y, z, ry = 0, parent = root) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function cyl(rt, rb, h, mat, x, y, z, seg = 10, parent = root) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // ---------------------------------------------------------------- teren
  const tGeo = new THREE.PlaneGeometry(MREZA.size, MREZA.size, MREZA.seg, MREZA.seg);
  tGeo.rotateX(-Math.PI / 2);
  const pos = tGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const C = {
    dol: new THREE.Color(0x7fb04e),
    dol2: new THREE.Color(0x9cc45a),
    suma: new THREE.Color(0x4e7f3a),
    brijeg: new THREE.Color(0x9b9284),
    stijena: new THREE.Color(0x857c70),
    pijesak: new THREE.Color(0xe2cf96),
    mocvara: new THREE.Color(0x6a7a55),
    blato: new THREE.Color(0x6b5a40),
    parcela: new THREE.Color(0x8fbf5c),
    zemlja: new THREE.Color(0x8a6a45),
  };
  const tmp = new THREE.Color();
  function bojaVrha(i) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = H[i];
    const pr = predjelAt(x, z);
    if (y < 0.55 && (uJezeru(x, z) || ((x - MJESTA.jezero.x) / (MJESTA.jezero.rx + 8)) ** 2 + ((z - MJESTA.jezero.z) / (MJESTA.jezero.rz + 8)) ** 2 < 1)) tmp.copy(C.pijesak);
    else if (distPolyline(POTOK, x, z) < 3.2) tmp.copy(C.blato);
    else if (pr === 'brijeg') tmp.copy(y > 12 ? C.stijena : C.brijeg).lerp(C.dol, Math.max(0, 0.5 - y / 20));
    else if (pr === 'suma') tmp.copy(C.suma);
    else if (pr === 'mocvara') tmp.copy(C.mocvara);
    else tmp.copy(C.dol).lerp(C.dol2, 0.5 + 0.5 * Math.sin(x * 0.09) * Math.cos(z * 0.07));
    const v = 0.93 + 0.07 * Math.sin(x * 1.7 + z * 2.3);
    tmp.multiplyScalar(v);
    return tmp;
  }
  function obojiVrh(i, iskopano = 0) {
    const c = bojaVrha(i);
    if (iskopano < 0) c.lerp(C.zemlja, Math.min(1, -iskopano * 0.4));
    else if (iskopano > 0) c.lerp(C.zemlja, Math.min(0.5, iskopano * 0.12));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, H[i]);
    obojiVrh(i);
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tGeo.computeVertexNormals();
  const ground = new THREE.Mesh(tGeo, lam(0xffffff, { vertexColors: true }));
  ground.receiveShadow = true;
  ground.name = 'ground';
  ground.userData.razmakIgnore = true;
  root.add(ground);

  // lopata mijenja vrh: postavi visinu i boju, normale se preračunaju malo kasnije (jednom)
  let normalsDirty = false;
  function postaviVrh(ix, iz, y, iskopano = 0) {
    if (ix < 0 || iz < 0 || ix >= N || iz >= N) return;
    const i = iz * N + ix;
    H[i] = y;
    pos.setY(i, y);
    obojiVrh(i, iskopano);
    pos.needsUpdate = true;
    tGeo.attributes.color.needsUpdate = true;
    normalsDirty = true;
  }
  updaters.push(() => {
    if (!normalsDirty) return;
    normalsDirty = false;
    tGeo.computeVertexNormals();
    tGeo.computeBoundingSphere();
  });

  // ---------------------------------------------------------------- voda: jezero i potok
  const J = MJESTA.jezero;
  const waterMat = makeWaterMaterial({ shore: { kind: 'elipsa', x: J.x, z: J.z, rx: J.rx, rz: J.rz }, shallow: 0x4fa3b0, deep: 0x2a6f8c, flow: [0.08, 0.05], opacity: 0.88 });
  const potokMat = makeWaterMaterial({ shallow: 0x5aa8b0, deep: 0x3a8296, flow: [0.6, 0.35], scale: 1.8, opacity: 0.86, foam: 0 });
  const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 64), waterMat);
  lake.rotation.x = -Math.PI / 2;
  lake.scale.set(J.rx * 1.02, J.rz * 1.02, 1);
  lake.position.set(J.x, VODA_Y, J.z);
  lake.receiveShadow = true;
  lake.name = 'jezero';
  lake.userData.razmakIgnore = true;
  root.add(lake);
  // potok: traka uz izlomljenu crtu
  {
    const pts = [];
    const idx = [];
    for (let i = 0; i < POTOK.length; i++) {
      const [x, z] = POTOK[i];
      const [px, pz] = POTOK[Math.max(0, i - 1)];
      const [nx, nz] = POTOK[Math.min(POTOK.length - 1, i + 1)];
      let dx = nx - px;
      let dz = nz - pz;
      const L = Math.hypot(dx, dz) || 1;
      dx /= L;
      dz /= L;
      const w = 1.7;
      pts.push(x - dz * w, VODA_Y - 0.08, z + dx * w, x + dz * w, VODA_Y - 0.08, z - dx * w);
      if (i > 0) {
        const a = (i - 1) * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const potok = new THREE.Mesh(g, potokMat);
    potok.userData.razmakIgnore = true;
    potok.name = 'potok';
    root.add(potok);
  }

  // ---------------------------------------------------------------- izvori (instancirani)
  const IZ = izvori();
  const dummy = new THREE.Object3D();
  const tipovi = {};
  // dijelovi svakog tipa: [geometrija, materijal, pomak y, skala]
  const trunkMat = lam(0xd9d4c8);
  const DIJ = {
    grm: [
      [new THREE.IcosahedronGeometry(0.85, 0), lam(0x4f8f3a), 0.55, [1.2, 0.8, 1.2]],
      [new THREE.IcosahedronGeometry(0.16, 0), lam(0x5560c8), 0.95, [1, 1, 1], [0.45, 0, 0.3]],
    ],
    pamuk: [
      [new THREE.IcosahedronGeometry(0.7, 0), lam(0x5d8f45), 0.5, [1, 0.9, 1]],
      [new THREE.IcosahedronGeometry(0.22, 1), lam(0xfafafa), 1.0, [1, 1, 1], [0.2, 0, 0.1]],
      [new THREE.IcosahedronGeometry(0.2, 1), lam(0xfafafa), 0.85, [1, 1, 1], [-0.35, 0, -0.2]],
    ],
    breza: [
      [new THREE.CylinderGeometry(0.13, 0.2, 4.4, 7), trunkMat, 2.2],
      [new THREE.IcosahedronGeometry(1.5, 1), lam(0x8cc14f), 4.8, [1, 1.35, 1]],
    ],
    hrast: [
      [new THREE.CylinderGeometry(0.32, 0.48, 3.6, 8), lam(0x6b4a2e), 1.8],
      [new THREE.IcosahedronGeometry(2.6, 1), lam(0x3f7a33), 5.2, [1.15, 0.9, 1.15]],
      [new THREE.IcosahedronGeometry(1.6, 1), lam(0x4d8a3c), 6.6, [1, 0.9, 1], [0.8, 0, -0.5]],
    ],
    stijena: [
      [new THREE.DodecahedronGeometry(1.25, 0), lam(0x8e8a84), 0.7, [1.25, 0.85, 1.05]],
      [new THREE.DodecahedronGeometry(0.6, 0), lam(0x7a766f), 0.5, [1, 0.8, 1], [1.0, 0, 0.4]],
    ],
    ruda: [
      [new THREE.DodecahedronGeometry(1.2, 0), lam(0x4e4a48), 0.75, [1.2, 0.95, 1.1]],
      [new THREE.OctahedronGeometry(0.28, 0), lam(0xd9822b, { emissive: 0x4a2000 }), 1.3, [1, 1.4, 1], [0.3, 0, 0.5]],
      [new THREE.OctahedronGeometry(0.22, 0), lam(0x7fd3ff, { emissive: 0x103040 }), 1.1, [1, 1.5, 1], [-0.5, 0, 0.2]],
    ],
    glina: [
      [new THREE.SphereGeometry(1.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xa0623c), 0.0, [1.3, 0.6, 1.0]],
      [new THREE.SphereGeometry(0.5, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xd8c07a), 0.0, [1, 0.6, 1], [0.9, 0, 0.6]],
    ],
    mahovina: [
      [new THREE.CylinderGeometry(0.45, 0.5, 3.2, 8), lam(0x5a4632), 0.45, [1, 1, 1], [0, 0, 0], [0, 0, Math.PI / 2]],
      [new THREE.CylinderGeometry(0.5, 0.55, 2.4, 8, 1, false, 0, Math.PI), lam(0x5f8f3a), 0.55, [1, 1, 1], [0, 0, 0], [0, 0, Math.PI / 2]],
      [new THREE.SphereGeometry(0.18, 8, 5), lam(0xe8d0b0), 0.95, [1, 0.6, 1], [0.6, 0, 0.3]],
    ],
  };
  const VISINA = { grm: 1.3, pamuk: 1.2, breza: 6, hrast: 7, stijena: 1.8, ruda: 1.9, glina: 0.7, mahovina: 1.0 };
  const RADIUS = { grm: 0.75, pamuk: 0.65, breza: 0.35, hrast: 0.6, stijena: 1.25, ruda: 1.2, glina: 1.0, mahovina: 1.4 };
  const panjMat = lam(0x7a5636);
  const panjGeo = new THREE.CylinderGeometry(0.3, 0.42, 0.5, 8);
  const rezGeo = new THREE.CircleGeometry(0.3, 8);
  const rezMat = lam(0xe8cfa0);
  const nodeInfo = IZ.map((s) => ({ ...s, y: gy(s.x, s.z), col: null, vidljiv: true }));
  function matrica(s, part, out) {
    const [, , y, sc = [1, 1, 1], off = [0, 0, 0], rot = [0, 0, 0]] = part;
    const c = Math.cos(s.ry);
    const sn = Math.sin(s.ry);
    dummy.position.set(s.x + (off[0] * c + off[2] * sn) * s.s, s.y + y * s.s, s.z + (-off[0] * sn + off[2] * c) * s.s);
    dummy.rotation.set(rot[0], s.ry + rot[1], rot[2]);
    dummy.scale.set(sc[0] * s.s, sc[1] * s.s, sc[2] * s.s);
    dummy.updateMatrix();
    out.copy(dummy.matrix);
  }
  const m4 = new THREE.Matrix4();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const tip of Object.keys(DIJ)) {
    const list = nodeInfo.filter((s) => s.tip === tip);
    const meshes = DIJ[tip].map((part) => {
      const im = new THREE.InstancedMesh(part[0], part[1], Math.max(1, list.length));
      im.castShadow = tip !== 'glina';
      im.receiveShadow = true;
      im.name = `izvor_${tip}`;
      list.forEach((s, k) => {
        matrica(s, part, m4);
        im.setMatrixAt(k, m4);
      });
      im.instanceMatrix.needsUpdate = true;
      root.add(im);
      return im;
    });
    tipovi[tip] = { list, meshes };
    list.forEach((s, k) => {
      s.k = k;
      s.col = addCircle(s.x, s.z, RADIUS[tip] * s.s, VISINA[tip] * s.s, { kind: tip === 'breza' || tip === 'hrast' ? 'tree' : 'rock', base: s.y });
    });
  }
  // panjevi srušenih stabala (svako stablo ima svoj primjerak, skriven dok stablo stoji)
  const drveca = nodeInfo.filter((s) => s.tip === 'breza' || s.tip === 'hrast');
  const panjevi = new THREE.InstancedMesh(panjGeo, panjMat, drveca.length);
  const rezovi = new THREE.InstancedMesh(rezGeo, rezMat, drveca.length);
  drveca.forEach((s, k) => {
    s.pk = k;
    panjevi.setMatrixAt(k, zero);
    rezovi.setMatrixAt(k, zero);
  });
  panjevi.castShadow = true;
  panjevi.name = 'panjevi';
  rezovi.name = 'panjevi_rez';
  root.add(panjevi, rezovi);

  /** Sakrij ili vrati izvor (srušeno stablo, izgrebena stijena). */
  function izvorVidljiv(i, on) {
    const s = nodeInfo[i];
    if (!s || s.vidljiv === on) return;
    s.vidljiv = on;
    const T = tipovi[s.tip];
    T.meshes.forEach((im, pi) => {
      if (on) matrica(s, DIJ[s.tip][pi], m4);
      else m4.copy(zero);
      im.setMatrixAt(s.k, m4);
      im.instanceMatrix.needsUpdate = true;
    });
    // sudar: skriveno nema sudara (srušeno stablo ostavi nizak panj)
    const ci = colliders.indexOf(s.col);
    if (on && ci < 0) colliders.push(s.col);
    if (!on && ci >= 0) colliders.splice(ci, 1);
    if (s.pk != null) {
      if (on) {
        panjevi.setMatrixAt(s.pk, zero);
        rezovi.setMatrixAt(s.pk, zero);
      } else {
        dummy.position.set(s.x, s.y + 0.25, s.z);
        dummy.rotation.set(0, s.ry, 0);
        dummy.scale.set(s.s, s.s, s.s);
        dummy.updateMatrix();
        panjevi.setMatrixAt(s.pk, dummy.matrix);
        dummy.position.y = s.y + 0.505 * s.s;
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        rezovi.setMatrixAt(s.pk, dummy.matrix);
      }
      panjevi.instanceMatrix.needsUpdate = true;
      rezovi.instanceMatrix.needsUpdate = true;
    }
  }
  /** Zasebna kopija izvora (za tresenje dok pas grebe i pad stabla). */
  function izvorKopija(i) {
    const s = nodeInfo[i];
    const g = new THREE.Group();
    g.position.set(s.x, s.y, s.z);
    for (const part of DIJ[s.tip]) {
      const m = new THREE.Mesh(part[0], part[1]);
      matrica({ ...s, x: 0, y: 0, z: 0 }, part, m4);
      m.applyMatrix4(m4);
      m.castShadow = true;
      g.add(m);
    }
    g.userData.razmakIgnore = true;
    return g;
  }

  // ---------------------------------------------------------------- Vatrište tragača (sredina)
  const V = MJESTA.vatriste;
  const vy = gy(V.x, V.z);
  {
    // kameni krug i vatra
    for (let a = 0; a < 10; a++) {
      const ang = (a / 10) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), lam(0x8a857c));
      st.position.set(V.x + Math.cos(ang) * 1.3, vy + 0.15, V.z + Math.sin(ang) * 1.3);
      st.castShadow = true;
      root.add(st);
    }
    addCircle(V.x, V.z, 1.5, 0.45, { base: vy, kind: 'vatra' });
    for (let a = 0; a < 4; a++) {
      const log = cyl(0.12, 0.12, 1.6, lam(0x5b3b22), V.x, vy + 0.25, V.z);
      log.rotation.z = Math.PI / 2 - 0.5;
      log.rotation.y = (a / 4) * Math.PI * 2;
    }
    const plamen = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 7), new THREE.MeshBasicMaterial({ color: 0xffa53a, transparent: true, opacity: 0.85 }));
    plamen.position.set(V.x, vy + 0.85, V.z);
    plamen.userData.razmakIgnore = true;
    root.add(plamen);
    const svjetlo = new THREE.PointLight(0xffa050, 0, 16, 1.6);
    svjetlo.position.set(V.x, vy + 1.6, V.z);
    root.add(svjetlo);
    updaters.push((dt, t) => {
      plamen.scale.set(1 + Math.sin(t * 9) * 0.08, 1 + Math.sin(t * 13 + 1) * 0.15, 1 + Math.cos(t * 7) * 0.08);
      svjetlo.intensity = (world.noc || 0) * (2.2 + Math.sin(t * 11) * 0.3);
    });
    // klupe od trupaca
    for (const [ox, oz, ry] of [[-4.2, 0, Math.PI / 2], [4.2, 0, Math.PI / 2], [0, -4.2, 0]]) {
      const b = cyl(0.32, 0.32, 3, lam(0x6e4a2c), V.x + ox, vy + 0.32, V.z + oz);
      b.rotation.z = Math.PI / 2;
      b.rotation.y = ry;
      addBox(V.x + ox, V.z + oz, 3, 0.64, ry, 0.64, { base: vy, top: true, kind: 'klupa' });
    }
    // zajednička radna mjesta: panj (zapad), peć (istok), klupa (sjever-istok)
    const sta = javnaRadnaMjesta();
    // radni panj
    {
      const p = sta.panj;
      cyl(0.75, 0.85, 0.9, lam(0x7a5636), p.x, gy(p.x, p.z) + 0.45, p.z, 12);
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.75, 12), lam(0xe0c290));
      top.rotation.x = -Math.PI / 2;
      top.position.set(p.x, gy(p.x, p.z) + 0.905, p.z);
      root.add(top);
      box(0.08, 0.5, 0.6, lam(0x9a9a9a), p.x + 0.2, gy(p.x, p.z) + 1.1, p.z, 0.4);
      addCircle(p.x, p.z, 0.85, 0.9, { kind: 'stanica' });
    }
    // glinena peć
    {
      const p = sta.pec;
      const y0 = gy(p.x, p.z);
      const kupola = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xa8643e));
      kupola.position.set(p.x, y0, p.z);
      kupola.castShadow = true;
      root.add(kupola);
      const usta = new THREE.Mesh(new THREE.CircleGeometry(0.35, 10), new THREE.MeshBasicMaterial({ color: 0xff8a2a }));
      usta.position.set(p.x, y0 + 0.35, p.z + 1.06);
      root.add(usta);
      cyl(0.15, 0.18, 0.8, lam(0x8a4a2e), p.x - 0.4, y0 + 1.2, p.z - 0.3, 8);
      addCircle(p.x, p.z, 1.15, 1.1, { kind: 'stanica' });
    }
    // kamenorezačka klupa
    {
      const p = sta.klupa;
      const y0 = gy(p.x, p.z);
      box(2.2, 0.9, 1.0, lam(0x9a958c), p.x, y0 + 0.45, p.z, 0.5);
      box(0.5, 0.3, 0.4, lam(0x6f6b64), p.x - 0.4, y0 + 1.05, p.z, 0.5);
      addBox(p.x, p.z, 2.2, 1.0, 0.5, 0.9, { kind: 'stanica' });
    }
    // putokaz na Vatrištu
    const ploca = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.0), textBoard(['VATRIŠTE TRAGAČA', 'radna mjesta za sve'], { w: 2.6, h: 1.0, bg: '#5a3b1e' }));
    ploca.position.set(V.x + 6.2, vy + 1.6, V.z + 4.4);
    ploca.rotation.y = -0.6;
    root.add(ploca);
    cyl(0.07, 0.07, 1.6, lam(0x5b3b22), V.x + 6.2, vy + 0.8, V.z + 4.4, 6);
    addCircle(V.x + 6.2, V.z + 4.4, 0.2, 1.6);
  }

  // ---------------------------------------------------------------- Stari mlin na potoku
  {
    const M = MJESTA.mlin;
    const my = gy(M.x, M.z);
    const kuca = new THREE.Group();
    kuca.position.set(M.x + 3, my, M.z - 2);
    root.add(kuca);
    box(5.5, 3.4, 4.5, lam(0xe6dcc6), 0, 1.7, 0, 0, kuca);
    const krov = new THREE.Mesh(new THREE.ConeGeometry(4.3, 2.2, 4), lam(0x9c5340));
    krov.position.set(0, 4.5, 0);
    krov.rotation.y = Math.PI / 4;
    krov.scale.set(1, 1, 0.85);
    krov.castShadow = true;
    kuca.add(krov);
    box(1.1, 2.0, 0.1, lam(0x6b4a2e), 0, 1.0, 2.28, 0, kuca);
    box(0.8, 0.8, 0.1, lam(0x9fd0ff), -1.7, 2.1, 2.28, 0, kuca);
    addBox(M.x + 3, M.z - 2, 5.7, 4.7, 0, 5.6, { base: my, kind: 'building' });
    // mlinsko kolo
    const kolo = new THREE.Group();
    kolo.position.set(M.x - 0.4, my + 1.6, M.z - 2);
    root.add(kolo);
    const drvo = lam(0x7a5636);
    for (let i = 0; i < 8; i++) {
      const lopatica = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.8, 0.9), drvo);
      lopatica.position.set(0, Math.cos((i / 8) * Math.PI * 2) * 1.1, Math.sin((i / 8) * Math.PI * 2) * 1.1);
      lopatica.rotation.x = -(i / 8) * Math.PI * 2;
      lopatica.castShadow = true;
      kolo.add(lopatica);
    }
    const os = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.6, 8), drvo);
    os.rotation.z = Math.PI / 2;
    kolo.add(os);
    addBox(M.x - 0.4, M.z - 2, 0.8, 4.2, 0, 3.4, { base: my });
    updaters.push((dt) => {
      kolo.rotation.x += dt * 0.7;
    });
    const ploca = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.8), textBoard(['STARI MLIN', 'Mlinar Stipe'], { w: 2.4, h: 0.8, bg: '#5a3b1e' }));
    ploca.position.set(M.x + 3, my + 2.9, M.z + 0.31);
    root.add(ploca);
  }

  // ---------------------------------------------------------------- kamena vrata (povratak u Brod)
  {
    const K = MJESTA.vrata;
    const ky = gy(K.x, K.z);
    const kamenM = lam(0x9a958c);
    box(1.0, 4.2, 1.0, kamenM, K.x - 2.4, ky + 2.1, K.z);
    box(1.0, 4.2, 1.0, kamenM, K.x + 2.4, ky + 2.1, K.z);
    box(6.0, 0.9, 1.2, kamenM, K.x, ky + 4.6, K.z);
    addBox(K.x - 2.4, K.z, 1.0, 1.0, 0, 4.2);
    addBox(K.x + 2.4, K.z, 1.0, 1.0, 0, 4.2);
    const ploca = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7), textBoard(['⬅ BROD · DIVLJINA'], { w: 3.6, h: 0.7, bg: '#3a4a2a' }));
    ploca.position.set(K.x, ky + 4.6, K.z + 0.62);
    root.add(ploca);
    const sjaj = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.6), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
    sjaj.position.set(K.x, ky + 2.0, K.z);
    sjaj.userData.razmakIgnore = true;
    root.add(sjaj);
    updaters.push((dt, t) => {
      sjaj.material.opacity = 0.18 + Math.sin(t * 2) * 0.08;
    });
  }

  // ---------------------------------------------------------------- vidikovac, špiljica i Ruševna kula
  {
    const Vd = MJESTA.vidikovac;
    const y0 = gy(Vd.x, Vd.z);
    const st = cyl(0.12, 0.12, 5, lam(0x6b4a2e), Vd.x, y0 + 2.5, Vd.z, 6);
    st.name = 'jarbol';
    const zast = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), lam(0xd0302a, { side: THREE.DoubleSide }));
    zast.position.set(Vd.x + 0.82, y0 + 4.4, Vd.z);
    root.add(zast);
    addCircle(Vd.x, Vd.z, 0.25, 5);
    updaters.push((dt, t) => {
      zast.rotation.y = Math.sin(t * 2.2) * 0.25;
    });
    // špiljica: tamni ulaz u stijeni
    const S = MJESTA.spilja;
    const sy = gy(S.x, S.z);
    const stijena = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 0), lam(0x7a766f));
    stijena.position.set(S.x + 2.5, sy + 1.6, S.z);
    stijena.scale.set(1, 0.8, 1.3);
    stijena.castShadow = true;
    root.add(stijena);
    const ulaz = new THREE.Mesh(new THREE.CircleGeometry(1.3, 12), new THREE.MeshBasicMaterial({ color: 0x141210 }));
    ulaz.position.set(S.x - 1.2, sy + 1.1, S.z);
    ulaz.rotation.y = -Math.PI / 2;
    root.add(ulaz);
    addCircle(S.x + 2.5, S.z, 3.8, 4);
    // Ruševna kula
    const K = MJESTA.kula;
    const ky = gy(K.x, K.z);
    const kamen = lam(0x6d6a62);
    for (let a = 0; a < 7; a++) {
      const ang = (a / 8) * Math.PI * 2;
      const h = 2 + ((a * 37) % 5);
      box(2.2, h, 1.1, kamen, K.x + Math.cos(ang) * 3.4, ky + h / 2, K.z + Math.sin(ang) * 3.4, -ang + Math.PI / 2);
      addBox(K.x + Math.cos(ang) * 3.4, K.z + Math.sin(ang) * 3.4, 2.2, 1.1, -ang + Math.PI / 2, h);
    }
    const magla = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8), new THREE.MeshBasicMaterial({ color: 0x6a4a8a, transparent: true, opacity: 0.16, depthWrite: false }));
    magla.position.set(K.x, ky + 1.5, K.z);
    magla.userData.razmakIgnore = true;
    root.add(magla);
    updaters.push((dt, t) => {
      magla.scale.setScalar(1 + Math.sin(t * 0.7) * 0.06);
    });
  }

  // ---------------------------------------------------------------- parcele: kočići u kutovima i ploča
  const parcelaPloce = [];
  for (const p of PARCELE) {
    const y0 = visinaParcele(p);
    for (const [ox, oz] of [[0, 0], [PARCELA.size, 0], [0, PARCELA.size], [PARCELA.size, PARCELA.size]]) {
      const x = p.x0 + ox;
      const z = p.z0 + oz;
      const k = cyl(0.08, 0.1, 1.0, lam(0xc9a46a), x, y0 + 0.5, z, 6);
      k.name = 'kocic';
      const vrh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.02), lam(0xe8b83a));
      vrh.position.set(x + 0.15, y0 + 0.9, z);
      root.add(vrh);
    }
    // ploča na južnom rubu (prema sredini svijeta)
    const tx = p.x;
    const tz = p.z0 - 1.2;
    const mat = textBoard([`PARCELA ${p.id + 1}`, 'slobodna'], { w: 1.6, h: 0.7, bg: '#4a6a2a' });
    const ploca = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.7), mat);
    ploca.position.set(tx, y0 + 1.25, tz);
    ploca.rotation.y = Math.PI;
    root.add(ploca);
    cyl(0.05, 0.05, 1.2, lam(0x6b4a2e), tx, y0 + 0.6, tz + 0.02, 6);
    addCircle(tx, tz, 0.15, 1.2, { base: y0 });
    // svijetli rub po tlu (zelen = slobodna, zlatan = tvoja, plav = tuđa) i natpis koji lebdi iznad sredine
    const rub = new THREE.Group();
    rub.userData.razmakIgnore = true;
    const rubMat = new THREE.MeshBasicMaterial({ color: 0x7dff6a, transparent: true, opacity: 0.85 });
    const S = PARCELA.size;
    for (const [w, d, ox, oz] of [[S, 0.22, S / 2, 0], [S, 0.22, S / 2, S], [0.22, S, 0, S / 2], [0.22, S, S, S / 2]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), rubMat);
      m.position.set(p.x0 + ox, y0 + 0.04, p.z0 + oz);
      m.userData.razmakIgnore = true;
      rub.add(m);
    }
    root.add(rub);
    const natpis = new THREE.Sprite(natpisMat(p.id, null, false));
    natpis.scale.set(7, 1.75, 1);
    natpis.position.set(p.x, y0 + 5.5, p.z);
    natpis.userData.razmakIgnore = true;
    root.add(natpis);
    parcelaPloce.push({ p, mesh: ploca, vlasnik: null, ja: false, rubMat, natpis });
  }
  function natpisMat(id, ime, ja) {
    const tekst = ja ? ['🏡 TVOJ DOM', `parcela ${id + 1}`] : ime ? [`🏠 ${ime}`, `parcela ${id + 1}`] : ['🏡 SLOBODNA PARCELA', 'stani unutra i uzmi je'];
    const m = textBoard(tekst, { w: 4, h: 1, bg: ja ? '#8a6414' : ime ? '#2a4a7a' : '#2f6a22', size: 70 });
    const sm = new THREE.SpriteMaterial({ map: m.map, transparent: true, opacity: 0.92, depthWrite: false });
    m.dispose();
    return sm;
  }
  function oznaciParcelu(id, ime, ja = false) {
    const pp = parcelaPloce[id];
    if (!pp || (pp.vlasnik === (ime || null) && pp.ja === !!ja)) return;
    pp.vlasnik = ime || null;
    pp.ja = !!ja;
    pp.mesh.material.map?.dispose();
    pp.mesh.material.dispose();
    pp.mesh.material = textBoard([`PARCELA ${id + 1}`, ime ? ime : 'slobodna'], { w: 1.6, h: 0.7, bg: ime ? '#7a4a1e' : '#4a6a2a' });
    pp.rubMat.color.setHex(ja ? 0xffc83a : ime ? 0x5aa0ff : 0x7dff6a);
    pp.natpis.material.map?.dispose();
    pp.natpis.material.dispose();
    pp.natpis.material = natpisMat(id, ime, ja);
    pp.natpis.visible = !ime; // natpis lebdi samo nad slobodnim parcelama (u kućama bi smetao)
  }

  // ---------------------------------------------------------------- ukrasi: cvijeće po dolu, trska uz jezero, krijesnice u močvari
  {
    const rand = (() => { let a = 4242; return () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; })();
    const cvijece = [];
    const trska = [];
    for (let i = 0; i < 900; i++) {
      const x = -180 + rand() * 360;
      const z = -180 + rand() * 360;
      const pr = predjelAt(x, z);
      if (uJezeru(x, z) || uPotoku(x, z)) continue;
      if (PARCELE.some((p) => x > p.x0 - 1 && x < p.x0 + PARCELA.size + 1 && z > p.z0 - 1 && z < p.z0 + PARCELA.size + 1)) continue;
      if (pr === 'dol' && rand() < 0.5) cvijece.push([x, z]);
      const J2 = ((x - J.x) / J.rx) ** 2 + ((z - J.z) / J.rz) ** 2;
      if (J2 > 0.86 && J2 < 1.15) trska.push([x, z]);
    }
    const boje = [0xf2d04b, 0xff8fb1, 0xffffff, 0xb48cff];
    boje.forEach((b, bi) => {
      const list = cvijece.filter((_, i) => i % boje.length === bi);
      const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshLambertMaterial({ color: b }), Math.max(1, list.length));
      list.forEach(([x, z], k) => {
        dummy.position.set(x, gy(x, z) + 0.28, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 0.7, 1);
        dummy.updateMatrix();
        im.setMatrixAt(k, dummy.matrix);
      });
      im.userData.razmakIgnore = true;
      im.name = 'cvijece';
      root.add(im);
    });
    const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.05, 1.6, 4), lam(0x7a9a4a), Math.max(1, trska.length * 3));
    let k = 0;
    for (const [x, z] of trska) {
      for (let j = 0; j < 3; j++) {
        dummy.position.set(x + (j - 1) * 0.2, gy(x, z) + 0.7, z + ((j * 7) % 3) * 0.1);
        dummy.rotation.set(0.1 * (j - 1), 0, 0.08 * j);
        dummy.scale.set(1, 0.8 + j * 0.15, 1);
        dummy.updateMatrix();
        tr.setMatrixAt(k++, dummy.matrix);
      }
    }
    tr.userData.razmakIgnore = true;
    tr.name = 'trska';
    root.add(tr);
  }

  // ---------------------------------------------------------------- granice i javne funkcije
  const bounds = { ...DV_BOUNDS };
  // gradnja.js dodaje vodu na parcelama (iskopane rupe s vodom)
  let vodaParcela = null;
  function isWater(x, z) {
    if (uJezeru(x, z) && gy(x, z) < VODA_Y - 0.35) return true;
    if (uPotoku(x, z) && gy(x, z) < VODA_Y - 0.3) return true;
    return vodaParcela ? vodaParcela(x, z) : false;
  }
  function waterSurfaceAt(x, z) {
    if (vodaParcela && vodaParcela(x, z)) return vodaParcela.razina(x, z);
    return VODA_Y;
  }
  function zoneAt(x, z) {
    for (const zone of DV_ZONES) {
      const [x1, z1, x2, z2] = zone.rect;
      if (x >= x1 && x <= x2 && z >= z1 && z <= z2) return zone;
    }
    return DV_ZONES[DV_ZONES.length - 1];
  }
  const world = attachPhysics({
    id: 'divljina',
    hilly: true,
    root,
    colliders,
    roads: [],
    noDig: PARCELE.map((p) => ({ x: p.x, z: p.z, w: PARCELA.size + 2, d: PARCELA.size + 2 })),
    groundHeight: gy,
    navCost: (x, z) => (predjelAt(x, z) === 'suma' ? 2 : 1),
    isWater,
    waterSurfaceAt,
    zoneAt,
    zones: DV_ZONES,
    update(dt, t) {
      for (const fn of updaters) fn(dt, t);
    },
    updaters,
    spawn: DV_SPAWN,
    bounds,
    fog: { color: 0xcfe0d8, near: 90, far: 300 },
    map: { ponds: [{ x: J.x, z: J.z, rx: J.rx, rz: J.rz }], bg: '#7fa858' },
    name: 'Divljina',
    noc: 0,
    // za gradnju
    H,
    postaviVrh,
    izvori: nodeInfo,
    izvorVidljiv,
    izvorKopija,
    oznaciParcelu,
    javna: javnaRadnaMjesta(),
    setVodaParcela(fn) {
      vodaParcela = fn;
    },
    predjeli: PREDJELI,
  });
  return world;
}

// zajednička radna mjesta na Vatrištu (svi ih mogu koristiti)
export function javnaRadnaMjesta() {
  const V = MJESTA.vatriste;
  return {
    panj: { x: V.x - 9, z: V.z - 3 },
    pec: { x: V.x + 9, z: V.z - 3 },
    klupa: { x: V.x + 4, z: V.z - 10 },
  };
}
