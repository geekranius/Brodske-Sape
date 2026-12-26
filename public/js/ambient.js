// Ambijent oko psa: busenje trave koje se njiše na vjetru, leptiri i
// sitni zlatni pelud u zraku. Sve se crta samo oko igrača (nekoliko tisuća
// trokuta), pa radi i na slabijim računalima.
import * as THREE from 'three';
import { dodajKameru } from './izgled.js';
import { kartaTla } from './tlo.js';
import { VJETAR } from './priroda.js';

const CELL = 2.2;
// gustoća po kvaliteti: visoka (računalo) i srednja (mobitel)
const GUSTOCA = { ultra: { r: 46, n: 16 }, high: { r: 34, n: 10 }, medium: { r: 24, n: 5 } };
const PER_CELL = GUSTOCA.ultra.n;
const MAX_TUFTS = Math.ceil(Math.PI * (GUSTOCA.ultra.r / CELL + 1) ** 2) * PER_CELL;

const KRIJES = new THREE.Color(0xc8ff6a);
const ZELENA = [109, 139, 72];

function hash(a, b, s) {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Bus trave: savijene vlati od dva dijela. Boja je omjer prema boji tla ispod
// (dno tamnije, vrh svjetliji), pa se trava stopi s livadom na kojoj raste.
function tuftGeometry() {
  const pos = [];
  const col = [];
  const blades = 7;
  const dno = [0.62, 0.66, 0.6];
  const sred = [1.0, 1.05, 0.9];
  const vrh = [1.62, 1.55, 1.08];
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + (i % 2) * 0.5;
    const cx = Math.cos(a);
    const sz = Math.sin(a);
    const h = 0.2 + ((i * 5) % 4) * 0.045;
    const w = 0.026 + (i % 3) * 0.005;
    const off = 0.05 + (i % 3) * 0.07;
    const lean = 0.05 + (i % 3) * 0.045;
    // vlat je okrenuta malo ukoso, da se širina vidi sa svih strana
    const px = -Math.sin(a + 0.6) * w;
    const pz = Math.cos(a + 0.6) * w;
    const bx = cx * off;
    const bz = sz * off;
    const mx = bx + cx * lean * 0.35;
    const mz = bz + sz * lean * 0.35;
    const my = h * 0.55;
    const tx = bx + cx * lean * 1.5;
    const tz = bz + sz * lean * 1.5;
    const q = 0.75;
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, mx + px * q, my, mz + pz * q);
    pos.push(bx - px, 0, bz - pz, mx + px * q, my, mz + pz * q, mx - px * q, my, mz - pz * q);
    pos.push(mx - px * q, my, mz - pz * q, mx + px * q, my, mz + pz * q, tx, h, tz);
    col.push(...dno, ...dno, ...sred, ...dno, ...sred, ...sred, ...sred, ...sred, ...vrh);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // normale prema gore: trava je osvijetljena kao tlo ispod nje
  const n = new Float32Array(pos.length);
  for (let i = 1; i < n.length; i += 3) n[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
}

function softDot(size, inner, outer) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  x.fillStyle = gr;
  x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createButterfly(color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
  const wingGeo = new THREE.CircleGeometry(0.11, 6);
  wingGeo.rotateX(-Math.PI / 2);
  const l = new THREE.Group();
  const lw = new THREE.Mesh(wingGeo, mat);
  lw.position.x = -0.1;
  l.add(lw);
  const r = new THREE.Group();
  const rw = new THREE.Mesh(wingGeo, mat);
  rw.position.x = 0.1;
  r.add(rw);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 4), new THREE.MeshLambertMaterial({ color: 0x2a2220 }));
  body.rotation.x = Math.PI / 2;
  g.add(l, r, body);
  g.userData = { l, r };
  return g;
}

export class Ambient {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.cache = new Map();
    this.lastKey = '';
    this.uTime = { value: 0 };

    // ---- trava
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.uPas = { value: new THREE.Vector4(0, -99, 0, 0) };
    mat.onBeforeCompile = (sh) => {
    dodajKameru(sh, mat);
      sh.uniforms.uTime = this.uTime;
      sh.uniforms.uPas = this.uPas;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec4 uPas;')
        .replace(
          '#include <project_vertex>',
          `vec4 bsW = instanceMatrix * vec4( transformed, 1.0 );
          float bsV = clamp( position.y / 0.33, 0.0, 1.0 );
          bsV *= bsV;
          // nalet vjetra putuje preko livade
          float nalet = 0.5 + 0.5 * sin( uTime * 0.9 + bsW.x * 0.11 + bsW.z * 0.07 );
          float sw = ( sin( uTime * 1.9 + bsW.x * 0.5 + bsW.z * 0.4 ) * 0.5 + sin( uTime * 4.1 + bsW.x * 1.7 ) * 0.2 + nalet ) * 0.075 * bsV;
          bsW.x += sw;
          bsW.z += sw * 0.6;
          // trava se razmakne pred psom
          vec2 odPsa = bsW.xz - uPas.xz;
          float blizu = ( 1.0 - smoothstep( 0.15, 0.85, length( odPsa ) ) ) * step( abs( bsW.y - uPas.y ), 0.8 );
          bsW.xz += normalize( odPsa + 0.001 ) * blizu * 0.22 * bsV;
          bsW.y -= blizu * 0.14 * bsV;
          vec4 mvPosition = modelViewMatrix * bsW;
          gl_Position = projectionMatrix * mvPosition;`,
        );
      // bez okretanja normale: inače je stražnja strana svake vlati crna
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        'float faceDirection = 1.0;\nvec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;',
      );
    };
    mat.customProgramCacheKey = () => 'bsTrava';
    this.gust = GUSTOCA.high;
    this.grass = new THREE.InstancedMesh(tuftGeometry(), mat, MAX_TUFTS);
    this.grass.frustumCulled = false;
    this.grass.count = 0;
    this.grass.castShadow = false;
    this.grass.receiveShadow = true;
    this.grass.setColorAt(0, new THREE.Color(1, 1, 1));
    this.scene.add(this.grass);
    this.tmpM = new THREE.Matrix4();
    this.tmpQ = new THREE.Quaternion();
    this.tmpS = new THREE.Vector3();
    this.tmpP = new THREE.Vector3();
    this.tmpC = new THREE.Color();
    this.up = new THREE.Vector3(0, 1, 0);

    // ---- pelud: sitne svjetlucave točkice u zraku oko psa
    const N = 90;
    const pp = new Float32Array(N * 3);
    this.motes = [];
    for (let i = 0; i < N; i++) {
      this.motes.push({ x: (Math.random() - 0.5) * 30, y: 0.4 + Math.random() * 3.2, z: (Math.random() - 0.5) * 30, ph: Math.random() * 6.28, sp: 0.2 + Math.random() * 0.4 });
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    this.moteMat = new THREE.PointsMaterial({
      size: 0.12,
      map: softDot(32, 'rgba(255,246,200,1)', 'rgba(255,230,150,0)'),
      transparent: true,
      depthWrite: false,
      opacity: 0.8,
      color: 0xfff1c0,
    });
    this.points = new THREE.Points(pg, this.moteMat);
    this.points.frustumCulled = false;
    this.scene.add(this.points);

    // ---- leptiri
    const cols = [0xffffff, 0xffd84a, 0xff9ec4, 0x9fd3ff, 0xffb35c, 0xc7a6ff];
    this.butterflies = [];
    for (let i = 0; i < 9; i++) {
      const m = createButterfly(cols[i % cols.length]);
      this.scene.add(m);
      this.butterflies.push({ mesh: m, x: 0, z: 0, y: 1, tx: 0, tz: 0, ty: 1, ph: Math.random() * 6.28, t: 0, init: false });
    }
  }

  setEnabled(on) {
    this.enabled = on;
    this.shown = undefined;
    this.grass.visible = on;
    this.points.visible = on;
    for (const b of this.butterflies) b.mesh.visible = on;
  }

  setQuality(q) {
    const g = GUSTOCA[q] || GUSTOCA.medium;
    if (g !== this.gust) this.cache.clear();
    this.gust = g;
    this.lastKey = '';
  }

  dispose() {
    this.scene.remove(this.grass, this.points);
    for (const b of this.butterflies) this.scene.remove(b.mesh);
    this.grass.geometry.dispose();
    this.points.geometry.dispose();
  }

  tuftsFor(region, cx, cz) {
    const key = `${region}|${cx}|${cz}`;
    let list = this.cache.get(key);
    if (list) return list;
    if (this.cache.size > 9000) this.cache.clear(); // velik svijet: ne pamti svu travu kojom je pas prošao
    list = [];
    const w = this.game.worlds[region];
    // bez karte tla (npr. slab grafički upravljač) vrijedi samo popis cesta
    const tlo = w ? kartaTla(w) : null;
    if (w) {
      const roads = [...(w.roads || []), ...(w.noDig || [])];
      const salt = region.length * 131 + region.charCodeAt(0);
      // slabija grafika računa samo busenje koje i crta
      const nc = this.gust.n;
      for (let k = 0; k < nc; k++) {
        const x = (cx + hash(cx, cz, salt + k * 2)) * CELL;
        const z = (cz + hash(cz, cx, salt + k * 2 + 1)) * CELL;
        if (w.bounds && (x < w.bounds.minX || x > w.bounds.maxX || z < w.bounds.minZ || z > w.bounds.maxZ)) continue;
        const gy = w.groundHeight(x, z);
        if (!w.hilly && Math.abs(gy) > 0.04) continue;
        if (w.isWater(x, z) || w.isWater(x + 0.8, z) || w.isWater(x, z + 0.8)) continue;
        if (w.isMud?.(x, z)) continue;
        const boja = tlo ? tlo.trava(x, z) : ZELENA;
        if (!boja) continue;
        let onRoad = false;
        for (const r of roads) if (naCesti(r, x, z, 0.3)) { onRoad = true; break; }
        if (onRoad) continue;
        if (w.isBlocked(x, z, 0.35, (w.hilly ? gy : 0) + 0.05)) continue;
        const v = hash(cx * 3 + k, cz * 5, salt);
        list.push({ k, x, z, y: w.hilly ? gy : 0, rot: v * 6.28, s: 0.62 + hash(cx, cz * 7 + k, salt) * 0.75, h: 0.8 + hash(cz * 3, cx + k, salt) * 0.6, boja, shade: 0.88 + v * 0.26 });
      }
    }
    this.cache.set(key, list);
    return list;
  }

  rebuild() {
    const g = this.game;
    const region = g.region;
    const pcx = Math.floor(g.pos.x / CELL);
    const pcz = Math.floor(g.pos.z / CELL);
    const { r: RADIUS, n: NC } = this.gust;
    const rc = Math.ceil(RADIUS / CELL);
    let n = 0;
    for (let dz = -rc; dz <= rc; dz++) {
      for (let dx = -rc; dx <= rc; dx++) {
        if (dx * dx + dz * dz > rc * rc) continue;
        for (const t of this.tuftsFor(region, pcx + dx, pcz + dz)) {
          if (t.k >= NC) break;
          if (n >= MAX_TUFTS) break;
          const d = Math.hypot(t.x - g.pos.x, t.z - g.pos.z);
          // rub kruga: busenje se smanjuje da nema naglog ruba
          const edge = Math.min(1, Math.max(0, (RADIUS - d) / 5));
          if (edge <= 0.02) continue;
          this.tmpQ.setFromAxisAngle(this.up, t.rot);
          this.tmpS.set(t.s * (0.6 + edge * 0.4), t.s * t.h * edge, t.s * (0.6 + edge * 0.4));
          this.tmpP.set(t.x, t.y || 0, t.z);
          this.tmpM.compose(this.tmpP, this.tmpQ, this.tmpS);
          this.grass.setMatrixAt(n, this.tmpM);
          this.tmpC.setRGB(t.boja[0] / 255, t.boja[1] / 255, t.boja[2] / 255, THREE.SRGBColorSpace).multiplyScalar(t.shade);
          this.grass.setColorAt(n, this.tmpC);
          n++;
        }
      }
    }
    this.grass.count = n;
    this.grass.instanceMatrix.needsUpdate = true;
    if (this.grass.instanceColor) this.grass.instanceColor.needsUpdate = true;
  }

  update(dt) {
    const g = this.game;
    // trava, pelud i leptiri samo vani (ne u katakombama) i kad su uključeni u postavkama
    const show = this.enabled !== false && !g.world?.noAmbient;
    if (show !== this.shown) {
      this.shown = show;
      this.grass.visible = show;
      this.points.visible = show;
      for (const b of this.butterflies) b.mesh.visible = show;
    }
    // dok sniježi (Božić u Brodu i Zagrebu) nema leptira ni krijesnica
    const toplo = show && !g.bozic?.snijezi;
    if (toplo !== this.toplo) {
      this.toplo = toplo;
      this.points.visible = toplo;
      for (const b of this.butterflies) b.mesh.visible = toplo;
    }
    VJETAR.value += dt;
    if (!show) return;
    this.uTime.value += dt;
    this.uPas.value.set(g.pos.x, g.pos.y, g.pos.z, 0);
    const key = `${g.region}|${Math.floor(g.pos.x / CELL)}|${Math.floor(g.pos.z / CELL)}`;
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.rebuild();
    }
    // pelud
    const arr = this.points.geometry.attributes.position.array;
    const t = this.uTime.value;
    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      m.y += Math.sin(t * m.sp + m.ph) * dt * 0.15;
      m.x += Math.cos(t * 0.3 + m.ph) * dt * 0.25;
      // drži ih u kutiji oko psa
      let rx = m.x - g.pos.x;
      let rz = m.z - g.pos.z;
      if (rx > 16) m.x -= 32; else if (rx < -16) m.x += 32;
      if (rz > 16) m.z -= 32; else if (rz < -16) m.z += 32;
      rx = m.x; rz = m.z;
      const cam = g.camera.position;
      const preblizu = Math.hypot(rx - cam.x, rz - cam.z) < 3;
      arr[i * 3] = rx;
      // pred samom kamerom bi točkica bila velika kao lopta
      arr[i * 3 + 1] = preblizu ? -999 : g.world.groundHeight(rx, rz) + m.y + Math.sin(t * 0.7 + m.ph) * 0.2;
      arr[i * 3 + 2] = rz;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    // noću su to krijesnice: zelenkaste, veće i trepere
    const noc = Math.min(1, (g.skyRig?.tama || 0) * 1.6);
    this.moteMat.color.setHex(0xfff1c0).lerp(KRIJES, noc).multiplyScalar(1 + noc * 1.6);
    this.moteMat.size = 0.12 + noc * 0.06;
    this.moteMat.opacity = (0.55 + Math.sin(t * 1.3) * 0.15) * (1 - noc) + noc * (0.55 + 0.45 * Math.sin(t * 2.1));

    // leptiri: lete od cvijeta do cvijeta oko psa, bježe kad pas protrči
    for (const b of this.butterflies) {
      const far = Math.hypot(b.x - g.pos.x, b.z - g.pos.z);
      if (!b.init || far > 30) {
        const a = Math.random() * 6.28;
        const r = 8 + Math.random() * 14;
        b.x = g.pos.x + Math.cos(a) * r;
        b.z = g.pos.z + Math.sin(a) * r;
        b.y = 0.8 + Math.random();
        b.t = 0;
        b.init = true;
      }
      b.t -= dt;
      const scared = far < 2.2;
      if (b.t <= 0 || scared) {
        const a = Math.random() * 6.28;
        const r = 2 + Math.random() * 5;
        b.tx = (scared ? b.x + (b.x - g.pos.x) * 2 : b.x) + Math.cos(a) * r;
        b.tz = (scared ? b.z + (b.z - g.pos.z) * 2 : b.z) + Math.sin(a) * r;
        b.ty = 0.5 + Math.random() * (scared ? 2.5 : 1.4);
        b.t = 1.5 + Math.random() * 2.5;
      }
      const sp = scared ? 4.5 : 1.3;
      const dx = b.tx - b.x;
      const dz = b.tz - b.z;
      const dl = Math.hypot(dx, dz);
      if (dl > 0.05) {
        b.x += (dx / dl) * Math.min(dl, sp * dt);
        b.z += (dz / dl) * Math.min(dl, sp * dt);
        b.mesh.rotation.y = Math.atan2(dx, dz);
      }
      b.y += (b.ty - b.y) * Math.min(1, dt * 1.5);
      b.ph += dt * (scared ? 30 : 17);
      const gy = g.world.groundHeight(b.x, b.z);
      b.mesh.position.set(b.x, gy + b.y + Math.sin(b.ph * 0.35) * 0.12, b.z);
      const flap = Math.sin(b.ph) * 1.1;
      b.mesh.userData.l.rotation.z = flap;
      b.mesh.userData.r.rotation.z = -flap;
      // preblizu kameri leptir bi prekrio pogled
      const cp = g.camera.position;
      b.mesh.visible = Math.hypot(b.x - cp.x, b.z - cp.z) > 2.4 && (!g.world.isWater(b.x, b.z) || b.y > 0.6);
    }
  }
}

// je li (x, z) na cesti/pisti; r.rot = zakret oko Y kao u Three.js
function naCesti(r, x, z, pad) {
  const c = Math.cos(r.rot || 0);
  const s = Math.sin(r.rot || 0);
  const dx = x - r.x;
  const dz = z - r.z;
  return Math.abs(dx * c - dz * s) < r.w / 2 + pad && Math.abs(dx * s + dz * c) < r.d / 2 + pad;
}
