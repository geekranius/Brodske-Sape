// 3D svijet: Slavonski Brod (pojednostavljen, ali prepoznatljiv).
import * as THREE from 'three';
import { ZONES, SPAWN } from './content.js';
import { boxCollider, circleCollider, segmentCollider, attachPhysics } from './physics.js';
import { buildFence } from './fences.js';
import { createTractor } from './models.js';
import { makeWaterMaterial } from './water.js';
import { blizuStvari } from './razmak.js';

const COL = {
  grass: 0x6d8b48,
  paving: 0xcdbb9b,
  asphalt: 0x4b4a49,
  dirt: 0x7c6142,
};

// ---------------------------------------------------------------- teksture
function makeCanvas(size, draw) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  draw(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function grassTexture() {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#6d8b48';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      const l = Math.random();
      ctx.fillStyle = l > 0.6 ? 'rgba(140,165,90,0.5)' : l > 0.3 ? 'rgba(85,110,55,0.55)' : 'rgba(160,180,110,0.28)';
      ctx.fillRect(x, y, 2 + Math.random() * 2, 1 + Math.random() * 3);
    }
  });
}

function pavingTexture() {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#cdbb9b';
    ctx.fillRect(0, 0, s, s);
    const tile = 64;
    for (let y = 0; y < s; y += tile) {
      for (let x = 0; x < s; x += tile) {
        const shade = 198 + Math.floor(Math.random() * 22);
        ctx.fillStyle = `rgb(${shade},${shade - 18},${shade - 44})`;
        ctx.fillRect(x + 1.5, y + 1.5, tile - 3, tile - 3);
      }
    }
    ctx.strokeStyle = 'rgba(130,115,88,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= s; i += tile) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(s, i);
      ctx.stroke();
    }
  });
}

function asphaltTexture() {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#4b4a49';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2200; i++) {
      const v = 60 + Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgba(${v},${v},${v},0.5)`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  });
}

function dirtTexture() {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#7c6142';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i++) {
      const v = Math.random();
      ctx.fillStyle = v > 0.5 ? 'rgba(110,84,56,0.6)' : 'rgba(150,120,84,0.45)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 3, 2);
    }
  });
}

function plankTexture() {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#8a6a45';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 32) {
      const shade = 100 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${shade + 30},${shade},${shade - 26})`;
      ctx.fillRect(0, y + 2, s, 28);
      ctx.strokeStyle = 'rgba(60,44,28,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
      for (let i = 0; i < 22; i++) {
        ctx.strokeStyle = `rgba(70,50,30,${0.08 + Math.random() * 0.1})`;
        ctx.beginPath();
        const yy = y + 4 + Math.random() * 22;
        ctx.moveTo(Math.random() * s, yy);
        ctx.lineTo(Math.random() * s, yy + 1);
        ctx.stroke();
      }
      for (const x of [20, 130, 230]) {
        ctx.fillStyle = 'rgba(40,40,44,0.55)';
        ctx.beginPath();
        ctx.arc((x + y * 3) % s, y + 16, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

function facadeTexture(baseHex, floors, cols, opts = {}) {
  return makeCanvas(256, (ctx, s) => {
    const base = new THREE.Color(baseHex);
    ctx.fillStyle = `#${base.getHexString()}`;
    ctx.fillRect(0, 0, s, s);
    // mrlje i tekstura žbuke
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = `rgba(${Math.random() > 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.035})`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 6, 6);
    }
    const marginX = 22;
    const usableW = s - marginX * 2;
    const cw = usableW / cols;
    const topPad = 22;
    const usableH = s - topPad * 2;
    const fh = usableH / floors;
    for (let f = 0; f < floors; f++) {
      for (let c = 0; c < cols; c++) {
        const w = Math.min(cw * 0.52, 28);
        const h = Math.min(fh * 0.52, 34);
        const x = marginX + c * cw + (cw - w) / 2;
        const y = topPad + f * fh + (fh - h) / 2;
        // okvir
        ctx.fillStyle = 'rgba(250,246,236,0.75)';
        ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
        // staklo: većina tamna, neki prozori topli (svjetlo iza zavjese)
        const warm = Math.random() < 0.22;
        const g = ctx.createLinearGradient(x, y, x + w, y + h);
        g.addColorStop(0, warm ? '#f3d58e' : '#46616c');
        g.addColorStop(1, warm ? '#c98f4e' : '#22343d');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);
        if (warm || Math.random() < 0.35) {
          const cur = ['rgba(255,250,240,0.55)', 'rgba(214,96,86,0.55)', 'rgba(120,160,190,0.5)', 'rgba(240,200,120,0.55)'][Math.floor(Math.random() * 4)];
          ctx.fillStyle = cur;
          ctx.fillRect(x, y, w * 0.28, h);
          ctx.fillRect(x + w * 0.72, y, w * 0.28, h);
        } else {
          // odsjaj neba
          ctx.fillStyle = 'rgba(200,230,240,0.18)';
          ctx.beginPath();
          ctx.moveTo(x, y + h * 0.7);
          ctx.lineTo(x + w * 0.6, y);
          ctx.lineTo(x + w * 0.85, y);
          ctx.lineTo(x, y + h);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(30,30,30,0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y);
        ctx.lineTo(x + w / 2, y + h);
        ctx.moveTo(x, y + h / 2);
        ctx.lineTo(x + w, y + h / 2);
        ctx.stroke();
      }
    }
    // prizemlje / vrata
    if (opts.door !== false) {
      const dw = 34;
      const dh = 54;
      ctx.fillStyle = '#4a3423';
      ctx.fillRect(s / 2 - dw / 2, s - dh - 10, dw, dh);
      ctx.fillStyle = 'rgba(255,220,160,0.25)';
      ctx.fillRect(s / 2 - dw / 2 + 5, s - dh - 5, dw - 10, 12);
    }
    // sokl
    ctx.fillStyle = 'rgba(80,70,55,0.25)';
    ctx.fillRect(0, s - 8, s, 8);
  });
}

// ---------------------------------------------------------------- pomoćne
function stoneTexture() {
  return makeCanvas(256, (ctx, s) => {
    ctx.fillStyle = '#a2947c';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const v = Math.random();
      ctx.fillStyle = v > 0.5 ? 'rgba(255,240,210,0.06)' : 'rgba(40,32,22,0.06)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 4 + Math.random() * 6, 3 + Math.random() * 5);
    }
    const rowH = 32;
    for (let row = 0; row < s / rowH; row++) {
      const offset = row % 2 ? 32 : 0;
      const y = row * rowH;
      ctx.strokeStyle = 'rgba(70,58,42,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
      for (let x = offset; x <= s; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
      }
      // istaknuti gornji rub bloka
      ctx.strokeStyle = 'rgba(255,246,225,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y + 2);
      ctx.lineTo(s, y + 2);
      ctx.stroke();
    }
  });
}

function gableRoof(w, d, rh, color) {
  const hw = w / 2;
  const hd = d / 2;
  const verts = [
    // prednja kosina
    -hw, 0, hd, hw, 0, hd, hw, rh, 0, -hw, 0, hd, hw, rh, 0, -hw, rh, 0,
    // stražnja kosina
    hw, 0, -hd, -hw, 0, -hd, -hw, rh, 0, hw, 0, -hd, -hw, rh, 0, hw, rh, 0,
    // lijevi zabat
    -hw, 0, -hd, -hw, 0, hd, -hw, rh, 0,
    // desni zabat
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


// Ako su pas i cilj s različitih strana ograde, vodi kroz najbliža vrata.
// Točka je malo ispred vrata, na strani na kojoj je pas; kad je pas tamo, vodi ravno na cilj.
export function routeThroughGates(enclosures, from, t) {
  for (const e of enclosures) {
    const inside = (x, z) => x > e.x1 && x < e.x2 && z > e.z1 && z < e.z2;
    if (inside(from.x, from.z) === inside(t.x, t.z)) continue;
    let best = null;
    let bestD = Infinity;
    for (const g of e.gates) {
      if (!g) continue;
      const d = Math.hypot(g.x - from.x, g.z - from.z) + Math.hypot(t.x - g.x, t.z - g.z);
      if (d < bestD) {
        bestD = d;
        best = g;
      }
    }
    if (!best) continue;
    // normala ograde, okrenuta prema psu
    let nx = Math.cos(best.angle);
    let nz = -Math.sin(best.angle);
    if ((from.x - best.x) * nx + (from.z - best.z) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    const px = best.x + nx * 1.6;
    const pz = best.z + nz * 1.6;
    const label = `vrata → ${t.label || 'cilj'}`;
    // pred vratima ili u njima: vodi kroz vrata na drugu stranu
    if (Math.hypot(px - from.x, pz - from.z) < 1.4 || Math.hypot(best.x - from.x, best.z - from.z) < 1.8) return { x: best.x - nx * 1.6, z: best.z - nz * 1.6, label };
    return { x: px, z: pz, label };
  }
  return null;
}

export function createWorld(scene) {
  const colliders = [];
  const roads = [];
  const updaters = [];
  const windTrees = [];
  const root = new THREE.Group();
  scene.add(root);

  // h = visina vrha prepreke; top = na nju se može stati (vidi physics.js)
  const addCollider = (cx, cz, w, d, rotY = 0, h = 6, opts = {}) => {
    colliders.push(boxCollider(cx, cz, w, d, rotY, h, opts));
  };
  const addCircle = (cx, cz, r, h = 6, opts = {}) => colliders.push(circleCollider(cx, cz, r, h, opts));
  const addSegment = (x1, z1, x2, z2, thick, h, opts = {}) => colliders.push(segmentCollider(x1, z1, x2, z2, thick, h, opts));

  const boxMesh = (w, h, d, color, x, y, z, opts = {}) => {
    const m = new THREE.MeshLambertMaterial({ color, ...(opts.matOpts || {}) });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.rotation.y = opts.rotY || 0;
    mesh.castShadow = opts.castShadow !== false;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };

  // ------------------------------------------------ tlo
  const grassTex = grassTexture();
  grassTex.repeat.set(52, 56);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(330, 228),
    new THREE.MeshLambertMaterial({ map: grassTex })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -31.2);
  ground.receiveShadow = true;
  ground.name = 'ground';
  root.add(ground);

  const pavingTex = pavingTexture();
  function paved(x, z, w, d, tex = pavingTex, y = 0.02) {
    const t = tex.clone();
    t.needsUpdate = true;
    t.repeat.set(w / 8, d / 8);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: t }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }

  const asphaltTex = asphaltTexture();
  const dirtTex = dirtTexture();

  paved(0, 11, 50, 38, pavingTex, 0.075); // Trg pobjede
  paved(20, -5, 132, 11, pavingTex, 0.05); // Korzo
  paved(0, 40, 200, 20, asphaltTex, 0.03); // južna ulica
  paved(41, -28, 118, 9, asphaltTex, 0.035); // sjeverna ulica (istočni dio)
  paved(0, 20, 9, 90, asphaltTex, 0.025); // glavna ulica (do rive)
  paved(0, 72, 200, 20, pavingTex, 0.055); // riva
  roads.push(
    { x: 20, z: -5, w: 132, d: 11, kind: 'korzo' },
    { x: 0, z: 40, w: 200, d: 20, kind: 'road' },
    { x: 41, z: -28, w: 118, d: 9, kind: 'road' },
    { x: 0, z: 20, w: 9, d: 90, kind: 'road' },
    { x: 0, z: 72, w: 200, d: 20, kind: 'riva' }
  );

  // ------------------------------------------------ nebo (na razini scene: vidi se u svim regijama i prati kameru)
  const skyGroup = new THREE.Group();
  skyGroup.name = 'skyRig';
  scene.add(skyGroup);
  const skyUpdaters = [];
  const skyGeo = new THREE.SphereGeometry(420, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(0x437cb8) },
      midColor: { value: new THREE.Color(0x9dc0d8) },
      bottomColor: { value: new THREE.Color(0xffc78f) },
    },
    vertexShader: `varying vec3 vWorld; void main(){ vWorld = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 topColor; uniform vec3 midColor; uniform vec3 bottomColor; varying vec3 vWorld;
      void main(){
        float h = normalize(vWorld).y;
        vec3 col = mix(bottomColor, midColor, smoothstep(-0.02, 0.28, h));
        col = mix(col, topColor, smoothstep(0.22, 0.85, h));
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  skyGroup.add(sky);

  // sunce
  const sunCanvas = document.createElement('canvas');
  sunCanvas.width = sunCanvas.height = 128;
  const sctx = sunCanvas.getContext('2d');
  const sg = sctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  sg.addColorStop(0, 'rgba(255,248,225,1)');
  sg.addColorStop(0.25, 'rgba(255,225,160,0.85)');
  sg.addColorStop(1, 'rgba(255,200,120,0)');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 128, 128);
  const sunTex = new THREE.CanvasTexture(sunCanvas);
  sunTex.colorSpace = THREE.SRGBColorSpace;
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, fog: false }));
  sun.scale.set(110, 110, 1);
  sun.position.set(180, 120, 240);
  skyGroup.add(sun);

  // oblaci
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xfff1e0, transparent: true, opacity: 0.55, fog: false, depthWrite: false });
  const cloudGeo = new THREE.SphereGeometry(1, 8, 6);
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    const n = 3 + Math.floor(Math.random() * 3);
    for (let j = 0; j < n; j++) {
      const p = new THREE.Mesh(cloudGeo, cloudMat);
      p.scale.set(18 + Math.random() * 16, 6 + Math.random() * 5, 12 + Math.random() * 10);
      p.position.set((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 20);
      g.add(p);
    }
    const a = Math.random() * Math.PI * 2;
    const r = 180 + Math.random() * 160;
    g.position.set(Math.cos(a) * r, 75 + Math.random() * 50, Math.sin(a) * r + 40);
    skyGroup.add(g);
    skyUpdaters.push((dt) => {
      g.position.x += dt * 1.2;
      if (g.position.x > 380) g.position.x = -380;
    });
  }

  // ------------------------------------------------ rasvjeta
  const hemi = new THREE.HemisphereLight(0xcfe0f5, 0x4d402c, 0.85);
  scene.add(hemi);
  const amb = new THREE.AmbientLight(0xffe2c0, 0.22);
  scene.add(amb);
  const dir = new THREE.DirectionalLight(0xffd9a8, 1.75);
  dir.position.set(70, 95, 60);
  dir.castShadow = true;
  dir.shadow.mapSize.set(2048, 2048);
  const cam = dir.shadow.camera;
  cam.left = -110;
  cam.right = 110;
  cam.top = 110;
  cam.bottom = -110;
  cam.near = 10;
  cam.far = 320;
  dir.shadow.bias = -0.0004;
  dir.shadow.normalBias = 0.08;
  scene.add(dir);
  scene.add(dir.target);
  dir.target.position.set(0, 0, 20);

  // Sjene prate igrača: manji okvir sjene = oštrije sjene, i to u svakoj regiji.
  // Središte se poravnava na teksele mape sjena da sjene ne trepere dok pas hoda.
  const SUN_OFF = new THREE.Vector3(70, 95, 60);
  const SHADOW_HALF = 60;
  cam.left = -SHADOW_HALF;
  cam.right = SHADOW_HALF;
  cam.top = SHADOW_HALF;
  cam.bottom = -SHADOW_HALF;
  cam.near = 20;
  cam.far = 300;
  cam.updateProjectionMatrix();
  const lightFwd = SUN_OFF.clone().normalize().negate();
  const lightRight = new THREE.Vector3().crossVectors(lightFwd, new THREE.Vector3(0, 1, 0)).normalize();
  const lightUp = new THREE.Vector3().crossVectors(lightRight, lightFwd).normalize();
  const tmpC = new THREE.Vector3();
  const skyRig = {
    group: skyGroup,
    sun: dir,
    hemi,
    setHorizon(color) {
      skyMat.uniforms.bottomColor.value.set(color).lerp(new THREE.Color(0xffc78f), 0.35);
    },
    // 'cave' = katakombe: bez neba, prigušeno toplo svjetlo; 'day' = vani
    mood: 'day',
    setMood(mood) {
      if (mood === this.mood) return;
      this.mood = mood;
      const cave = mood === 'cave';
      skyGroup.visible = !cave;
      dir.intensity = cave ? 0.55 : 1.75;
      dir.color.setHex(cave ? 0xffc48a : 0xffd9a8);
      hemi.intensity = cave ? 0.75 : 0.85;
      hemi.color.setHex(cave ? 0xd8c2a0 : 0xcfe0f5);
      hemi.groundColor.setHex(cave ? 0x3a2c1c : 0x4d402c);
      amb.intensity = cave ? 0.38 : 0.22;
    },
    update(dt, camPos, focus) {
      for (const u of skyUpdaters) u(dt);
      skyGroup.position.set(camPos.x, 0, camPos.z);
      // središte okvira sjene: malo ispred psa, u smjeru pogleda
      tmpC.set(focus.x, focus.y || 0, focus.z);
      const texel = (SHADOW_HALF * 2) / dir.shadow.mapSize.x;
      const r = tmpC.dot(lightRight);
      const u = tmpC.dot(lightUp);
      const f = tmpC.dot(lightFwd);
      const rs = Math.round(r / texel) * texel;
      const us = Math.round(u / texel) * texel;
      tmpC.copy(lightRight).multiplyScalar(rs).addScaledVector(lightUp, us).addScaledVector(lightFwd, f);
      dir.target.position.copy(tmpC);
      dir.position.copy(tmpC).add(SUN_OFF);
      dir.target.updateMatrixWorld();
    },
  };

  scene.fog = new THREE.Fog(0xf0c79c, 120, 360);
  scene.background = new THREE.Color(0x9fc0d6);

  // ------------------------------------------------ zgrada
  function building(o) {
    const {
      x, z, w, d, h, rotY = 0,
      wall = 0xdcc7a4, roof = 0x9c5340,
      floors = Math.max(1, Math.round(h / 3.1)),
      cols = Math.max(1, Math.round(w / 3.4)),
      door = true,
      roofH = Math.min(3.4, d * 0.32),
    } = o;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const tex = facadeTexture(wall, floors, cols, { door });
    const side = new THREE.MeshLambertMaterial({ map: tex });
    const plain = new THREE.MeshLambertMaterial({ color: wall });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, plain, plain, side, side]);
    walls.position.y = h / 2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);

    const rf = gableRoof(w + 0.9, d + 0.9, roofH, roof);
    rf.position.y = h;
    g.add(rf);

    // dimnjak
    if (Math.random() > 0.45) {
      const ch = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 1.4, 0.7),
        new THREE.MeshLambertMaterial({ color: 0x8d6f57 })
      );
      ch.position.set(w * 0.25, h + roofH * 0.55, d * 0.12);
      ch.castShadow = true;
      g.add(ch);
    }
    // ulazna vrata
    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 2.2, 0.14),
      new THREE.MeshLambertMaterial({ color: 0x4a3423 })
    );
    doorMesh.position.set(0, 1.1, d / 2 + 0.02);
    g.add(doorMesh);
    root.add(g);
    addCollider(x, z, w, d, rotY);
    addFacadeDecor({ x, z, w, d, h, rotY, floors, cols, door });
    return g;
  }

  // ------------------------------------------------ cvijeće na prozorima i tende (instancirano)
  const decor = { boxes: [], flowers: [], awnings: [] };
  const FLOWER_COLORS = [0xe0465a, 0xf28bb4, 0xf5c542, 0xa86fd6, 0xfff4ec, 0xf07a3a];
  const AWNING_COLORS = [0xc9453b, 0x2f7d6a, 0x3c6fa3, 0xe0a630, 0x8a4f9e];
  function addFacadeDecor({ x, z, w, d, h, rotY, floors, cols, door }) {
    const S = 256;
    const cw = (S - 44) / cols;
    const fh = (S - 44) / floors;
    const winW = Math.min(cw * 0.52, 28);
    const winH = Math.min(fh * 0.52, 34);
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    const toWorld = (lx, lz) => [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
    for (let f = 0; f < floors; f++) {
      const ground = f === floors - 1;
      for (let c = 0; c < cols; c++) {
        if (Math.random() > (ground ? 0.0 : 0.5)) continue;
        const u = (22 + c * cw + cw / 2) / S;
        const v = (22 + f * fh + fh / 2) / S;
        const lx = -w / 2 + u * w;
        const yBottom = h * (1 - v) - ((winH / S) * h) / 2;
        const bw = (winW / S) * w + 0.25;
        const [wx, wz] = toWorld(lx, d / 2 + 0.2);
        decor.boxes.push({ x: wx, y: yBottom - 0.1, z: wz, ry: rotY, w: bw });
        const n = Math.max(2, Math.round(bw / 0.32));
        for (let i = 0; i < n; i++) {
          const fl = -bw / 2 + ((i + 0.5) * bw) / n;
          const [fx, fz] = toWorld(lx + fl, d / 2 + 0.2 + (Math.random() - 0.5) * 0.12);
          decor.flowers.push({ x: fx, y: yBottom + 0.12 + Math.random() * 0.08, z: fz, s: 0.15 + Math.random() * 0.07, c: FLOWER_COLORS[Math.floor(Math.random() * FLOWER_COLORS.length)] });
        }
      }
    }
    if (door && Math.random() < 0.7) {
      const [ax, az] = toWorld(0, d / 2 + 0.62);
      decor.awnings.push({ x: ax, y: 2.75, z: az, ry: rotY, c: AWNING_COLORS[Math.floor(Math.random() * AWNING_COLORS.length)] });
    }
  }
  function flushFacadeDecor() {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const pos = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const col = new THREE.Color();
    if (decor.boxes.length) {
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.26, 0.34), new THREE.MeshLambertMaterial({ color: 0x7a4f2e }), decor.boxes.length);
      decor.boxes.forEach((b, i) => {
        e.set(0, b.ry, 0);
        q.setFromEuler(e);
        m4.compose(pos.set(b.x, b.y, b.z), q, sc.set(b.w, 1, 1));
        mesh.setMatrixAt(i, m4);
      });
      mesh.userData.uniqueMaterial = true;
      root.add(mesh);
    }
    if (decor.flowers.length) {
      const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), decor.flowers.length);
      decor.flowers.forEach((f, i) => {
        q.identity();
        m4.compose(pos.set(f.x, f.y, f.z), q, sc.set(f.s, f.s * 0.85, f.s));
        mesh.setMatrixAt(i, m4);
        mesh.setColorAt(i, col.setHex(f.c));
      });
      mesh.userData.uniqueMaterial = true;
      root.add(mesh);
    }
    if (decor.awnings.length) {
      const stripes = makeCanvas(64, (ctx, s) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#f3ece0';
        for (let i = 0; i < 8; i += 2) ctx.fillRect((i * s) / 8, 0, s / 8, s);
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(0, s - 6, s, 6);
      });
      stripes.repeat.set(1, 1);
      const mat = new THREE.MeshLambertMaterial({ map: stripes });
      const geo = new THREE.BoxGeometry(2.5, 0.08, 1.25);
      const mesh = new THREE.InstancedMesh(geo, mat, decor.awnings.length);
      const valance = new THREE.InstancedMesh(new THREE.BoxGeometry(2.5, 0.32, 0.05), mat, decor.awnings.length);
      decor.awnings.forEach((a, i) => {
        e.set(0.38, a.ry, 0, 'YXZ');
        q.setFromEuler(e);
        m4.compose(pos.set(a.x, a.y, a.z), q, sc.set(1, 1, 1));
        mesh.setMatrixAt(i, m4);
        mesh.setColorAt(i, col.setHex(a.c));
        const fx = a.x + Math.sin(a.ry) * 0.58;
        const fz = a.z + Math.cos(a.ry) * 0.58;
        e.set(0, a.ry, 0);
        q.setFromEuler(e);
        m4.compose(pos.set(fx, a.y - 0.38, fz), q, sc.set(1, 1, 1));
        valance.setMatrixAt(i, m4);
        valance.setColorAt(i, col.setHex(a.c));
      });
      for (const m of [mesh, valance]) {
        m.castShadow = true;
        m.userData.uniqueMaterial = true;
        root.add(m);
      }
    }
  }

  // ------------------------------------------------ crkva / samostan
  function church() {
    const g = new THREE.Group();
    g.position.set(-34, 0, -38);
    const wall = 0xe4d3b6;
    const tex = facadeTexture(wall, 3, 3, { door: false });
    const mat = new THREE.MeshLambertMaterial({ map: tex });
    const nave = new THREE.Mesh(new THREE.BoxGeometry(17, 13, 24), [mat, mat, new THREE.MeshLambertMaterial({ color: wall }), new THREE.MeshLambertMaterial({ color: wall }), mat, mat]);
    nave.position.y = 6.5;
    nave.castShadow = true;
    nave.receiveShadow = true;
    g.add(nave);
    const rf = gableRoof(18, 25.5, 5, 0x8c4a3a);
    rf.position.y = 13;
    g.add(rf);
    // toranj
    const tower = new THREE.Mesh(new THREE.BoxGeometry(7, 22, 7), new THREE.MeshLambertMaterial({ color: 0xe8d9bd }));
    tower.position.set(0, 11, 14);
    tower.castShadow = true;
    g.add(tower);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.6, 7, 4), new THREE.MeshLambertMaterial({ color: 0x5f6f5c }));
    spire.position.set(0, 25.5, 14);
    spire.rotation.y = Math.PI / 4;
    g.add(spire);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 0.22), new THREE.MeshLambertMaterial({ color: 0xd9c07a }));
    crossV.position.set(0, 30.6, 14);
    g.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 0.22), new THREE.MeshLambertMaterial({ color: 0xd9c07a }));
    crossH.position.set(0, 30.9, 14);
    g.add(crossH);
    // luk vrata + rozeta
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.2, 0.3), new THREE.MeshLambertMaterial({ color: 0x3b2a1c }));
    door.position.set(0, 2.1, 12.15);
    g.add(door);
    const rose = new THREE.Mesh(new THREE.CircleGeometry(1.5, 16), new THREE.MeshLambertMaterial({ color: 0x37525c }));
    rose.position.set(0, 9, 12.06);
    g.add(rose);
    root.add(g);
    addCollider(-34, -38, 17, 24);
    addCollider(-34, -24, 7, 7);
  }

  // ---------------------------------------------------------------- Tvrđava
  function fortress() {
    const stoneTex = stoneTexture();
    stoneTex.repeat.set(3, 1.5);
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: stoneTex });
    const stoneDarkMat = new THREE.MeshLambertMaterial({ color: 0xd8cbb4, map: stoneTex });
    const H = 7.5;
    const T = 2.6;
    // zidine
    const walls = [
      { x: -72, z: -82, w: 48, d: T },
      { x: -72, z: -34, w: 48, d: T },
      { x: -96, z: -58, w: T, d: 48 },
    ];
    for (const w of walls) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w.w, H, w.d), stoneMat);
      mesh.position.set(w.x, H / 2, w.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      root.add(mesh);
      addCollider(w.x, w.z, w.w, w.d);
    }
    // istočna zidina s vratima
    for (const [wz, len] of [[-70, 16], [-46, 16]]) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(T, H, len), stoneMat);
      seg.position.set(-48, H / 2, wz);
      seg.castShadow = true;
      root.add(seg);
      addCollider(-48, wz, T, len);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(T, 2.4, 8), stoneMat);
    lintel.position.set(-48, H - 1.2, -58);
    root.add(lintel);
    // bastioni
    for (const [bx, bz] of [[-96, -82], [-48, -82], [-96, -34], [-48, -34]]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.8, 8.6, 8), stoneDarkMat);
      b.position.set(bx, 4.3, bz);
      b.castShadow = true;
      b.receiveShadow = true;
      root.add(b);
      addCollider(bx, bz, 13, 13);
      // krunište
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.1), stoneMat);
        tooth.position.set(bx + Math.cos(a) * 6.4, 9.1, bz + Math.sin(a) * 6.4);
        tooth.rotation.y = -a;
        tooth.castShadow = true;
        root.add(tooth);
      }
    }
    // vrata - stupovi
    for (const zz of [-62.4, -53.6]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2, 10, 10), stoneDarkMat);
      t.position.set(-48, 5, zz);
      t.castShadow = true;
      root.add(t);
      addCollider(-48, zz, 3.4, 3.4);
    }
    // baklje kod ulaza
    for (const zz of [-62.4, -53.6]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.7, 6), new THREE.MeshLambertMaterial({ color: 0x4a3a28 }));
      pole.position.set(-45.6, 0.85, zz);
      root.add(pole);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
      flame.position.set(-45.6, 1.9, zz);
      root.add(flame);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.22, depthWrite: false }));
      halo.position.copy(flame.position);
      root.add(halo);
      updaters.push((dt, t) => {
        flame.scale.setScalar(1 + Math.sin(t * 9 + zz) * 0.12);
        halo.material.opacity = 0.16 + Math.sin(t * 7 + zz) * 0.06;
      });
    }
    // dvorište
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), new THREE.MeshLambertMaterial({ map: dirtTex.clone() }));
    yard.material.map.repeat.set(8, 8);
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(-72, 0.03, -58);
    yard.receiveShadow = true;
    yard.name = 'fortYard';
    root.add(yard);
    // blagovaonica / riznica
    building({ x: -79, z: -64, w: 9, d: 7, h: 5.5, wall: 0xb3a48c, roof: 0x6b5a49, floors: 1, cols: 2, door: true, roofH: 1.8 });
    // topovi
    for (const [cx, cz] of [[-60, -70], [-60, -45]]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 3.2, 10), new THREE.MeshLambertMaterial({ color: 0x3a3a3c }));
      barrel.rotation.x = Math.PI / 2.6;
      barrel.position.set(cx, 0.85, cz);
      barrel.castShadow = true;
      root.add(barrel);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 2.6), new THREE.MeshLambertMaterial({ color: 0x5a4a36 }));
      base.position.set(cx, 0.4, cz);
      root.add(base);
      addCollider(cx, cz, 2, 2.6, 0, 1.25, { top: true });
    }
    // zastava
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 13, 8), new THREE.MeshLambertMaterial({ color: 0x8a8a8a }));
    pole.position.set(-72, 10, -58);
    root.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.4), new THREE.MeshLambertMaterial({ color: 0xc0392b, side: THREE.DoubleSide }));
    flag.position.set(-70, 14.6, -58);
    root.add(flag);
    updaters.push((dt, t) => {
      flag.rotation.y = Math.sin(t * 1.6) * 0.25;
    });
    // sanduci
    for (let i = 0; i < 4; i++) {
      boxMesh(1.3, 1.1, 1.3, 0x8a6b45, -66 + i * 1.6, 0.55, -74, { rotY: i * 0.4 });
      addCollider(-66 + i * 1.6, -74, 1.3, 1.3, i * 0.4, 1.1, { top: true });
    }
  }

  // ------------------------------------------------ most
  function bridge() {
    const plankTex = plankTexture();
    const deckTex = plankTex.clone();
    deckTex.repeat.set(2, 18);
    deckTex.needsUpdate = true;
    const deckMat = new THREE.MeshLambertMaterial({ map: deckTex });
    const rampTex = plankTex.clone();
    rampTex.repeat.set(2, 3);
    rampTex.needsUpdate = true;
    const rampMat = new THREE.MeshLambertMaterial({ map: rampTex });
    const railMat = new THREE.MeshLambertMaterial({ color: 0x6b6255 });
    const x = 70;
    // prilaz
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.4, 11.6), rampMat);
    ramp.position.set(x, 0.58, 79.2);
    ramp.rotation.x = -Math.atan2(1.2, 11);
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    root.add(ramp);
    // glavna paluba
    const deck = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.4, 68), deckMat);
    deck.position.set(x, 1.2, 118);
    deck.castShadow = true;
    deck.receiveShadow = true;
    root.add(deck);
    // ograde
    for (const sx of [-6.1, 6.1]) {
      for (let z = 84; z <= 152; z += 3.2) {
        boxMesh(0.22, 1.1, 0.22, 0x6b6255, x + sx, 1.75, z);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 68), railMat);
      rail.position.set(x + sx, 2.25, 118);
      root.add(rail);
      const rail2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 68), railMat);
      rail2.position.set(x + sx, 1.72, 118);
      root.add(rail2);
      addCollider(x + sx, 118, 0.35, 68, 0, 3.2);
    }
    // lukovi / stupovi
    const pierMat = new THREE.MeshLambertMaterial({ color: 0x7d7466 });
    for (const pz of [92, 112, 132, 150]) {
      for (const px of [x - 4.2, x + 4.2]) {
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 5, 10), pierMat);
        pier.position.set(px, -1, pz);
        pier.castShadow = true;
        root.add(pier);
      }
      const arch = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.5, 6, 14, Math.PI), pierMat);
      arch.rotation.z = Math.PI;
      arch.position.set(x, 0.1, pz);
      root.add(arch);
    }
    // svjetiljke na mostu
    for (const lz of [90, 112, 134]) {
      for (const lx of [64.6, 75.4]) {
        lamp(lx, lz, 1.4);
      }
    }
  }

  // ------------------------------------------------ elementi
  function lamp(x, z, baseY = 0) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 4.2, 8), new THREE.MeshLambertMaterial({ color: 0x3f4144 }));
    pole.position.set(x, baseY + 2.1, z);
    pole.castShadow = true;
    root.add(pole);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe8b0 }));
    head.position.set(x, baseY + 4.3, z);
    root.add(head);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd07a, transparent: true, opacity: 0.18, depthWrite: false }));
    halo.position.copy(head.position);
    root.add(halo);
    addCircle(x, z, 0.2, 5);
    lampPools.push([x, baseY, z]);
  }
  const lampPools = [];
  // topli krug svjetla na tlu ispod svake lampe (jedan instancirani crtež)
  function flushLampPools() {
    if (!lampPools.length) return;
    const tex = makeCanvas(128, (ctx, s) => {
      const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(255,214,140,0.85)');
      g.addColorStop(0.45, 'rgba(255,196,110,0.35)');
      g.addColorStop(1, 'rgba(255,190,100,0)');
      ctx.clearRect(0, 0, s, s);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    });
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
    const geo = new THREE.PlaneGeometry(6.4, 6.4);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.InstancedMesh(geo, mat, lampPools.length);
    const m4 = new THREE.Matrix4();
    lampPools.forEach(([x, y, z], i) => mesh.setMatrixAt(i, m4.makeTranslation(x, y + 0.075, z)));
    mesh.renderOrder = 1;
    mesh.userData.uniqueMaterial = true;
    root.add(mesh);
  }

  function tree(x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22 * scale, 0.34 * scale, 2.6 * scale, 7),
      new THREE.MeshLambertMaterial({ color: 0x6b4f34 })
    );
    trunk.position.y = 1.3 * scale;
    trunk.castShadow = true;
    g.add(trunk);
    const greens = [0x4d7434, 0x5b8340, 0x6a9248];
    for (let i = 0; i < 3; i++) {
      const foliage = new THREE.Mesh(
        new THREE.IcosahedronGeometry((1.5 - i * 0.22) * scale, 0),
        new THREE.MeshLambertMaterial({ color: greens[i], flatShading: true })
      );
      foliage.position.set((Math.random() - 0.5) * 0.7 * scale, (2.9 + i * 0.75) * scale, (Math.random() - 0.5) * 0.7 * scale);
      foliage.rotation.set(Math.random(), Math.random(), Math.random());
      foliage.castShadow = true;
      g.add(foliage);
    }
    root.add(g);
    windTrees.push({ g, phase: Math.random() * 6.28 });
    if (scale > 0.85) addCircle(x, z, 0.38 * scale, 6);
    return g;
  }

  function bench(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const wood = new THREE.MeshLambertMaterial({ color: 0x8b5e3c });
    const iron = new THREE.MeshLambertMaterial({ color: 0x3a3a3a });
    for (let i = 0; i < 3; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.16), wood);
      slat.position.set(0, 0.52, -0.22 + i * 0.18);
      slat.castShadow = true;
      g.add(slat);
    }
    for (let i = 0; i < 2; i++) {
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.07), wood);
      back.position.set(0, 0.85 + i * 0.2, -0.34);
      g.add(back);
    }
    for (const sx of [-0.85, 0.85]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.55), iron);
      leg.position.set(sx, 0.26, 0);
      g.add(leg);
      const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), iron);
      backLeg.position.set(sx, 0.45, -0.34);
      g.add(backLeg);
    }
    root.add(g);
    addCollider(x, z, 2.2, 0.85, rotY, 0.58, { top: true, kind: 'bench' });
    return g;
  }

  function planter(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const pot = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 1.0), new THREE.MeshLambertMaterial({ color: 0xb7a98f }));
    pot.position.y = 0.3;
    pot.castShadow = true;
    pot.receiveShadow = true;
    g.add(pot);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.85), new THREE.MeshLambertMaterial({ color: 0x4a3729 }));
    soil.position.y = 0.61;
    g.add(soil);
    const colors = [0xe35d6f, 0xf2c14e, 0xd97fb0, 0xf7f0e0];
    for (let i = 0; i < 9; i++) {
      const px = -0.72 + Math.random() * 1.44;
      const pz = -0.3 + Math.random() * 0.6;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 4), new THREE.MeshLambertMaterial({ color: 0x4f7a37 }));
      stem.position.set(px, 0.76, pz);
      g.add(stem);
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), new THREE.MeshLambertMaterial({ color: colors[i % colors.length] }));
      flower.position.set(px, 0.9, pz);
      g.add(flower);
    }
    root.add(g);
    addCollider(x, z, 2.0, 1.1, 0, 0.75, { top: true });
  }

  function kiosk(x, z, w = 5, d = 4, color = 0x3f7d6e, label = 'TISAK') {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, d), new THREE.MeshLambertMaterial({ color: 0xe5dcc9 }));
    base.position.y = 1.2;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 1.1, 0.08), new THREE.MeshLambertMaterial({ color: 0x4a6d7a }));
    glass.position.set(0, 1.55, d / 2 + 0.02);
    g.add(glass);
    for (let i = 0; i < 5; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.1), new THREE.MeshLambertMaterial({ color: [0xd94b4b, 0xf0b84a, 0x5e9bd6, 0x7fb05a, 0xd97fb0][i] }));
      p.position.set(-w * 0.28 + i * (w * 0.14), 1.22, d / 2 + 0.03);
      g.add(p);
    }
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.12, 0.55), new THREE.MeshLambertMaterial({ color: 0x8a6b45 }));
    counter.position.set(0, 1.02, d / 2 + 0.28);
    counter.castShadow = true;
    g.add(counter);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.07, 1.5), new THREE.MeshLambertMaterial({ color }));
    awning.position.set(0, 2.34, d / 2 + 0.55);
    awning.rotation.x = -0.16;
    awning.castShadow = true;
    g.add(awning);
    for (let i = 0; i < 6; i++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry((w + 0.7) / 6, 0.02, 1.5), new THREE.MeshLambertMaterial({ color: 0xf7f0e0 }));
      stripe.position.set(-(w + 0.7) / 2 + (i + 0.5) * ((w + 0.7) / 6), 2.39, d / 2 + 0.55);
      stripe.rotation.x = -0.16;
      g.add(stripe);
    }
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#231c14';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#ffce7a';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = '#ffce7a';
    ctx.font = '900 54px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 256, 68);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.7, w * 0.175), new THREE.MeshLambertMaterial({ map: tex }));
    board.position.set(0, 2.16, d / 2 + 0.04);
    g.add(board);
    const roofFish = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.18, d + 1.1), new THREE.MeshLambertMaterial({ color }));
    roofFish.position.y = 2.5;
    roofFish.castShadow = true;
    g.add(roofFish);
    root.add(g);
    addCollider(x, z, w, d);
  }

  function stall(x, z, color) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.6), new THREE.MeshLambertMaterial({ color: 0x9a7248 }));
    table.position.y = 0.9;
    table.castShadow = true;
    g.add(table);
    for (const [dx, dz] of [[-1.15, -0.65], [1.15, -0.65], [-1.15, 0.65], [1.15, 0.65]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), new THREE.MeshLambertMaterial({ color: 0x6b5236 }));
      leg.position.set(dx, 0.45, dz);
      g.add(leg);
    }
    // tenda
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.1, 2.4), new THREE.MeshLambertMaterial({ color }));
    canopy.position.set(0, 2.35, -0.2);
    canopy.rotation.x = -0.12;
    canopy.castShadow = true;
    g.add(canopy);
    for (let i = 0; i < 7; i++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(2.9 / 7, 0.02, 2.4), new THREE.MeshLambertMaterial({ color: 0xf4ecdc }));
      st.position.set(-1.45 + (i + 0.5) * (2.9 / 7), 2.41, -0.2);
      st.rotation.x = -0.12;
      g.add(st);
    }
    for (const [dx, dz] of [[-1.35, 0.9], [1.35, 0.9]]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 0.12), new THREE.MeshLambertMaterial({ color: 0x6b5236 }));
      p.position.set(dx, 1.15, dz);
      g.add(p);
    }
    // voće
    for (let i = 0; i < 6; i++) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshLambertMaterial({ color: [0xd94141, 0xe8a33d, 0x7fb14a][i % 3] }));
      fruit.position.set(-0.9 + (i % 3) * 0.55, 1.02, -0.15 + Math.floor(i / 3) * 0.35);
      g.add(fruit);
    }
    root.add(g);
    addCollider(x, z, 2.9, 2.2, 0, 2.6);
  }

  // ograđena područja s vratima: njuška i praćenje questa vode kroz vrata
  const enclosures = [];
  function fence(x1, z1, x2, z2, color = 0x8a6b45, height = 1.1, gap = null) {
    return buildFence(root, addSegment, { x1, z1, x2, z2, color, height, gap });
  }

  function hedge(x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const g = new THREE.Group();
    const n = Math.round(len / 1.4);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const h = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 0.9), new THREE.MeshLambertMaterial({ color: i % 2 ? 0x486b35 : 0x527a3c }));
      h.position.set(x1 + dx * t, 0.4, z1 + dz * t);
      h.rotation.y = Math.atan2(dx, dz);
      h.castShadow = true;
      g.add(h);
    }
    root.add(g);
    addSegment(x1, z1, x2, z2, 0.95, 0.82, { kind: 'hedge' });
  }

  function car(x, z, rotY, color) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const bodyMat = new THREE.MeshLambertMaterial({ color });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 4.1), bodyMat);
    body.position.y = 0.65;
    body.castShadow = true;
    g.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 2), new THREE.MeshLambertMaterial({ color: 0x2c3a42 }));
    cabin.position.set(0, 1.2, -0.2);
    g.add(cabin);
    for (const [dx, dz] of [[-0.95, 1.25], [0.95, 1.25], [-0.95, -1.3], [0.95, -1.3]]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 10), new THREE.MeshLambertMaterial({ color: 0x1d1d1f }));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(dx, 0.36, dz);
      g.add(wheel);
    }
    root.add(g);
    addCollider(x, z, 2.1, 4.3, rotY, 1.5, { top: true, kind: 'car' });
  }

  function sign(text, x, z, rotY = 0, color = '#f2a541') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = '#f7efe2';
    ctx.font = '900 46px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 68);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshLambertMaterial({ map: tex }));
    board.position.y = 2.3;
    board.castShadow = true;
    g.add(board);
    for (const dx of [-1.35, 1.35]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 0.12), new THREE.MeshLambertMaterial({ color: 0x5a432c }));
      post.position.set(dx, 1.15, 0);
      g.add(post);
    }
    root.add(g);
  }

  // ------------------------------------------------ fontana
  function fountain() {
    const stone = new THREE.MeshLambertMaterial({ color: 0xc3b6a0 });
    const stoneDark = new THREE.MeshLambertMaterial({ color: 0xa89b84 });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 4.0, 0.72, 28), stone);
    basin.position.set(0, 0.36, 11);
    basin.castShadow = true;
    basin.receiveShadow = true;
    root.add(basin);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.72, 0.17, 8, 28), stoneDark);
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(0, 0.73, 11);
    root.add(rim);
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(3.55, 28),
      new THREE.MeshLambertMaterial({ color: 0x4e8e9c, transparent: true, opacity: 0.92 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0.74, 11);
    root.add(water);
    addCircle(0, 11, 4.0, 2.5);

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.85, 1.0, 14), stoneDark);
    pedestal.position.set(0, 1.22, 11);
    pedestal.castShadow = true;
    root.add(pedestal);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.85, 0.28, 16), stone);
    bowl.position.set(0, 1.8, 11);
    bowl.castShadow = true;
    root.add(bowl);
    const bowlWater = new THREE.Mesh(new THREE.CircleGeometry(1.05, 18), new THREE.MeshLambertMaterial({ color: 0x5b9dab }));
    bowlWater.rotation.x = -Math.PI / 2;
    bowlWater.position.set(0, 1.945, 11);
    root.add(bowlWater);

    // kip psa na fontani
    const statue = new THREE.Group();
    statue.position.set(0, 1.94, 11);
    statue.rotation.y = -0.5;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.44, 0.36), stone);
    body.position.y = 0.34;
    body.castShadow = true;
    statue.add(body);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.38), stone);
    chest.position.set(0, 0.42, 0.3);
    statue.add(chest);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), stone);
    head.position.set(0, 0.76, 0.48);
    head.castShadow = true;
    statue.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.22), stone);
    snout.position.set(0, 0.7, 0.72);
    statue.add(snout);
    for (const [x, z] of [[-0.3, 0.26], [0.3, 0.26], [-0.3, -0.24], [0.3, -0.24]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.16), stone);
      leg.position.set(x, 0.08, z);
      statue.add(leg);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.4, 0.12), stone);
    tail.position.set(0, 0.42, -0.36);
    tail.rotation.x = -0.5;
    statue.add(tail);
    root.add(statue);

    // mala vodena mlaznica
    const jet = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 1.0, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xd8f3f7, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })
    );
    jet.position.set(0, 2.4, 11);
    root.add(jet);
    updaters.push((dt, t) => {
      jet.scale.y = 1 + Math.sin(t * 3) * 0.07;
      jet.material.opacity = 0.24 + Math.sin(t * 4) * 0.05;
    });
  }

  // ------------------------------------------------ voda
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 230),
    makeWaterMaterial({ shore: { kind: 'band', axis: 'z', lines: [82.4, 295] }, flow: [0.45, 0.04], opacity: 0.94 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.85, 195);
  water.receiveShadow = true;
  water.name = 'sava';
  root.add(water);

  // daleka obala (bosanska strana) — brdašca i šuma
  const farBank = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 150),
    new THREE.MeshLambertMaterial({ map: (() => { const t = grassTex.clone(); t.repeat.set(22, 8); return t; })() })
  );
  farBank.rotation.x = -Math.PI / 2;
  farBank.position.set(0, 0.02, 370);
  farBank.receiveShadow = true;
  root.add(farBank);
  const hillMat = new THREE.MeshLambertMaterial({ color: 0x4a6b3a, flatShading: true });
  for (let i = 0; i < 9; i++) {
    const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), hillMat);
    hill.scale.set(40 + Math.random() * 40, 10 + Math.random() * 14, 26 + Math.random() * 20);
    hill.position.set(-240 + i * 58 + Math.random() * 20, 2, 330 + Math.random() * 40);
    root.add(hill);
  }

  // obala / kej
  for (let i = 0; i < 12; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(28, 1.3, 2), new THREE.MeshLambertMaterial({ color: 0xa79a80 }));
    seg.position.set(-110 + i * 20, -0.35, 82.6);
    seg.receiveShadow = true;
    seg.castShadow = true;
    root.add(seg);
  }
  // stubovi i lanci na rivi
  for (let x = -96; x <= 96; x += 8) {
    if (x > 58 && x < 84) continue;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.9, 8), new THREE.MeshLambertMaterial({ color: 0x42474a }));
    post.position.set(x, 0.45, 81.4);
    root.add(post);
  }

  // ------------------------------------------------ izgradnja grada
  // trg: klupe, drveće, placa
  bench(-8, 21, 0.2);
  bench(9, 24, -0.3);
  bench(-16, 8, 1.4);
  bench(16, 6, -1.4);
  tree(-20, 26, 1.1);
  tree(21, 27, 1.0);
  tree(-22, 2, 0.95);
  tree(20, 1, 0.9);
  stall(14, 15, 0x3f8f8b);
  stall(19, 20, 0xb4553b);
  stall(13, 22, 0x7a5aa0);
  planter(-19, 12);
  planter(19, 12);
  planter(-19, 26);
  planter(19, 26);
  lamp(-12, 2);
  lamp(12, 2);
  lamp(-12, 27);
  lamp(12, 27);
  sign('TRG POBJEDE', 0, 32.5, 0);
  fountain();

  // Korzo: kuće, kiosci, klupe, drveće
  building({ x: 26, z: -17.5, w: 14, d: 10, h: 7, wall: 0xe8d3ae, roof: 0x9c4f3c });
  building({ x: 10, z: -18, w: 10, d: 10, h: 6.5, wall: 0xd9c3a2, roof: 0x8a4a3c });
  building({ x: -16, z: -18, w: 13, d: 10, h: 6.8, wall: 0xe3c9a1, roof: 0x94513f });
  building({ x: -33, z: -17.5, w: 14, d: 10, h: 7.4, wall: 0xd7bf9c, roof: 0x7d4538 });
  building({ x: 52, z: -18, w: 18, d: 10, h: 8.2, wall: 0xdfc8a6, roof: 0x8f4d3b, cols: 5 });
  building({ x: 73, z: -18, w: 14, d: 10, h: 7, wall: 0xd3bc9c, roof: 0x9a5642 });
  building({ x: 86, z: -30, w: 14, d: 12, h: 8, wall: 0xe6cfa9, roof: 0x874838 });
  building({ x: -52, z: -18, w: 12, d: 10, h: 6.4, wall: 0xe2cba7, roof: 0x95513d });
  kiosk(46, -6.2, 5, 4, 0x3f7d6e, 'TISAK');
  kiosk(62, -6.2, 4.5, 3.6, 0xb4553b, 'SLADOLED');
  bench(54, -9.6, 0);
  bench(40, 2.2, Math.PI);
  bench(66, 2.2, Math.PI);
  for (const x of [-38, -25, 0, 14, 32, 47, 58, 70, 82]) lamp(x, 2.4);
  for (const x of [-30, -8, 6, 20, 36, 60, 70, 80]) tree(x, -11.5, 0.85); // ne iznad klupe s Micom (54)
  sign('KORZO', 30, 5.5, 0, '#ffce7a');

  // južni blok
  building({ x: -84, z: 50, w: 20, d: 13, h: 8.4, wall: 0xe0c8a5, roof: 0x8e4c3a, cols: 5 });
  building({ x: 14, z: 51, w: 18, d: 12, h: 7.8, wall: 0xd9c2a0, roof: 0x96513d, cols: 5 });
  building({ x: 38, z: 51, w: 16, d: 12, h: 7.2, wall: 0xe6d0ac, roof: 0x844737 });
  building({ x: -3.5, z: 50, w: 12, d: 11, h: 6.6, wall: 0xdcc5a3, roof: 0x8d4b3a }); // prolaz od 2,5 m do susjedne kuće
  car(-70, 39.5, 0, 0xb84a3f);
  car(-58, 41, 0, 0x4a6f8a);
  car(64, -28.5, Math.PI, 0xd8c04a);
  car(30, -28.5, 0, 0x6f7a6a);
  for (const x of [-90, -60, -20, 22, 56, 78]) tree(x, 43.5, 0.85);
  bench(-4, 57, Math.PI);
  lamp(-20, 58);
  lamp(26.5, 58.5); // ne u kutu kuće, da pas ne zapne između kuće i stupa

  // park (djed Luka)
  const park = new THREE.Mesh(new THREE.PlaneGeometry(36, 24), new THREE.MeshLambertMaterial({ map: (() => { const t = grassTex.clone(); t.repeat.set(6, 4); return t; })() }));
  park.rotation.x = -Math.PI / 2;
  park.position.set(-32, 0.08, 50);
  park.receiveShadow = true;
  root.add(park);
  for (const [px, pz] of [[-44, 43], [-22, 44], [-40, 56], [-26, 58], [-16, 50]]) tree(px, pz, 0.95);
  bench(-32, 48, 0.4);
  bench(-24, 53, -2.6);
  lamp(-40, 51);
  // živica parka s ulazom na sredini (prema djedu Luki)
  hedge(-50, 39.6, -34, 39.6);
  hedge(-28.5, 39.6, -14, 39.6);

  // sjeverni blok
  building({ x: 40, z: -47, w: 26, d: 18, h: 12, wall: 0xd8c3a3, roof: 0x7c4335, cols: 7, floors: 3 }); // kazalište
  building({ x: 70, z: -44, w: 20, d: 14, h: 8.6, wall: 0xe6d2b1, roof: 0x8f4e3d, cols: 5 });
  building({ x: 92, z: -16, w: 16, d: 14, h: 8, wall: 0xdcc5a4, roof: 0x914d3a });
  building({ x: -70, z: -18, w: 18, d: 9, h: 6.6, wall: 0xe3cba7, roof: 0x95513d, cols: 5 });
  building({ x: 20, z: -91, w: 16, d: 12, h: 7, wall: 0xd9c29f, roof: 0x8b4a39 });
  building({ x: -16, z: -93, w: 14, d: 12, h: 6.6, wall: 0xe4cfae, roof: 0x924e3b });
  sign('KAZALIŠTE', 40, -36.2, 0, '#9f86c9');

  // vrt
  const vrt = new THREE.Mesh(new THREE.PlaneGeometry(28, 28), new THREE.MeshLambertMaterial({ map: (() => { const t = dirtTex.clone(); t.repeat.set(7, 7); return t; })() }));
  vrt.rotation.x = -Math.PI / 2;
  vrt.position.set(13, 0.085, -67);
  vrt.receiveShadow = true;
  root.add(vrt);
  enclosures.push({ x1: 0, z1: -81, x2: 26, z2: -53, gates: [fence(0, -53, 26, -53, 0x8a6b45, 1.0, [0.28, 0.42]).gate] });
  fence(0, -53, 0, -81, 0x8a6b45, 1.0);
  fence(26, -53, 26, -81, 0x8a6b45, 1.0);
  fence(0, -81, 26, -81, 0x8a6b45, 1.0);
  sign('VRT', 13, -51, 0, '#8fbf5a');
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 3), new THREE.MeshLambertMaterial({ color: 0x6b5238 }));
      bed.position.set(5 + i * 7, 0.1, -58 - j * 10);
      root.add(bed);
    }
  }
  const zekoTree = tree(23, -75, 1.05);

  // livada
  const meadow = new THREE.Mesh(new THREE.PlaneGeometry(50, 52), new THREE.MeshLambertMaterial({ map: (() => { const t = grassTex.clone(); t.repeat.set(9, 9); return t; })() }));
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.set(76, 0.08, 31);
  meadow.receiveShadow = true;
  root.add(meadow);
  const livadaN = fence(52, 6, 102, 6, 0x8a6b45, 1.05, [0.36, 0.5]).gate;
  fence(52, 56, 102, 56, 0x8a6b45, 1.05);
  fence(102, 6, 102, 56, 0x8a6b45, 1.05);
  const livadaW = fence(52, 6, 52, 56, 0x8a6b45, 1.05, [0.42, 0.56]).gate;
  enclosures.push({ x1: 52, z1: 6, x2: 102, z2: 56, gates: [livadaN, livadaW] });
  sign('LIVADA', 60, 4.5, 0, '#a8d06a');
  tree(60, 12, 1.0);
  tree(84, 18, 1.1);
  tree(92, 40, 0.95);
  tree(64, 46, 1.05);
  // jabuke na tlu
  const appleGeo = new THREE.SphereGeometry(0.16, 8, 6);
  for (const [ax, az] of [[62, 16], [78, 12], [86, 34], [66, 42]]) {
    const a = new THREE.Mesh(appleGeo, new THREE.MeshLambertMaterial({ color: 0xcf3636 }));
    a.position.set(ax, 0.18, az);
    root.add(a);
  }

  // azil na Livadi (glavna priča „Put kući”)
  building({ x: 97, z: 50, w: 8, d: 6, h: 3.6, rotY: -Math.PI / 2, wall: 0xf0d9b5, roof: 0x5f8f5a, floors: 1, cols: 2, roofH: 1.6 });
  sign('AZIL NA LIVADI', 90.5, 44.5, -Math.PI / 2 + 0.5, '#e07a3f');
  {
    const kennelWood = new THREE.MeshLambertMaterial({ color: 0xc98a4a });
    const kennelRoof = 0xa8452f;
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x2a1d14 });
    const bowlMat = new THREE.MeshLambertMaterial({ color: 0x3f8f8b });
    const holeGeo = new THREE.CircleGeometry(0.34, 16);
    const kennel = (kx, kz, ry, roofColor) => {
      const g = new THREE.Group();
      g.position.set(kx, 0, kz);
      g.rotation.y = ry;
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.6), kennelWood);
      box.position.y = 0.5;
      box.castShadow = true;
      g.add(box);
      const rf = gableRoof(1.7, 1.9, 0.55, roofColor);
      rf.position.y = 1.0;
      g.add(rf);
      const hole = new THREE.Mesh(holeGeo, holeMat);
      hole.position.set(0, 0.42, 0.81);
      hole.scale.y = 1.2;
      g.add(hole);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.1, 12), bowlMat);
      bowl.position.set(0.5, 0.05, 1.25);
      g.add(bowl);
      root.add(g);
      addCollider(kx, kz, 1.4, 1.6, ry, 1.3, { top: true });
    };
    kennel(84.5, 54, Math.PI, kennelRoof);
    kennel(87.5, 54, Math.PI, 0x5f8f5a);
    kennel(90.5, 54, Math.PI, 0x3f6f80);
    bench(92, 45.5, -Math.PI / 2);
  }

  // riva: drveće, klupe, koliba
  for (let x = -92; x <= 96; x += 12) {
    if (x > 56 && x < 84) continue;
    tree(x, 64 + (Math.abs(x) % 3) * 1.4, 0.9 + (Math.abs(x) % 4) * 0.04);
  }
  for (let x = -88; x <= 88; x += 22) {
    if (x > 56 && x < 84) continue;
    bench(x, 77.5, Math.PI);
    lamp(x, 70.5);
  }
  building({ x: 30, z: 66.5, w: 8, d: 6, h: 3.4, wall: 0x8a7357, roof: 0x6b4a35, floors: 1, cols: 2, roofH: 1.5 });
  sign('RIJEKA SAVA', 12, 68.5, 0, '#7fc5d0');
  sign('BRODSKI MOST →', 58, 76, -0.4, '#c9b28c');

  church();
  fortress();
  bridge();

  // sjeverna livada / šumarak
  for (let i = 0; i < 16; i++) {
    const x = -100 + Math.random() * 200;
    const z = -110 + Math.random() * 22;
    if (x > -50 && x < 20) continue;
    if (blizuStvari('brod', x, z)) continue; // krošnja ne smije prekriti lik, škrinju ni cilj
    tree(x, z, 0.8 + Math.random() * 0.5);
  }
  // istočni šumarak
  for (let i = 0; i < 10; i++) {
    const x = 104 + Math.random() * 10;
    const z = -60 + Math.random() * 100;
    if (!blizuStvari('brod', x, z)) tree(x, z, 0.8 + Math.random() * 0.4);
  }
  // zapadni pojas
  for (let i = 0; i < 8; i++) {
    const x = -108 + Math.random() * 8;
    const z = -20 + Math.random() * 60;
    if (!blizuStvari('brod', x, z)) tree(x, z, 0.85 + Math.random() * 0.3);
  }

  // ------------------------------------------------ brod za Poloj
  const shipGroup = new THREE.Group();
  shipGroup.position.set(88, 0, 93);
  const hullMat = new THREE.MeshLambertMaterial({ color: 0x5c3f28 });
  const deckMatShip = new THREE.MeshLambertMaterial({ color: 0x9a7a52 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.8, 14), hullMat);
  hull.position.y = 0.7;
  hull.castShadow = true;
  shipGroup.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(2.5, 3.4, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.75, 7.4);
  shipGroup.add(bow);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5, 0.25, 13.4), deckMatShip);
  deck.position.y = 1.68;
  shipGroup.add(deck);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 3.6), new THREE.MeshLambertMaterial({ color: 0xb08a5a }));
  cabin.position.set(0, 2.8, -4.2);
  cabin.castShadow = true;
  shipGroup.add(cabin);
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, 4), new THREE.MeshLambertMaterial({ color: 0x6b3f2c }));
  cabinRoof.position.set(0, 3.95, -4.2);
  shipGroup.add(cabinRoof);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 11, 8), new THREE.MeshLambertMaterial({ color: 0x6b4a30 }));
  mast.position.set(0, 7.2, 0.4);
  shipGroup.add(mast);
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 5.4), new THREE.MeshLambertMaterial({ color: 0xf0e6d2, side: THREE.DoubleSide }));
  sail.position.set(0, 7.6, 0.4);
  sail.rotation.y = Math.PI / 2;
  shipGroup.add(sail);
  const sail2 = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.2), new THREE.MeshLambertMaterial({ color: 0xe6d8bb, side: THREE.DoubleSide }));
  sail2.position.set(0, 4.4, 5.2);
  sail2.rotation.y = Math.PI / 2;
  shipGroup.add(sail2);
  const shipFlag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.3), new THREE.MeshLambertMaterial({ color: 0xc4553f, side: THREE.DoubleSide }));
  shipFlag.position.set(0, 12.2, 0.4);
  shipGroup.add(shipFlag);
  for (const [lx, lz] of [[-2, 5.6], [2, 5.6], [-2, -6.2]]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }));
    lamp.position.set(lx, 2.2, lz);
    shipGroup.add(lamp);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffce7a, transparent: true, opacity: 0.2, depthWrite: false }));
    halo.position.copy(lamp.position);
    shipGroup.add(halo);
  }
  // pristanište i gangway
  const pier = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.3, 7), new THREE.MeshLambertMaterial({ map: plankTexture() }));
  pier.position.set(88, 0.1, 84.5);
  pier.receiveShadow = true;
  shipGroup.add(pier);
  for (const [px, pz] of [[85.8, 81.5], [90.2, 81.5], [85.8, 87.4], [90.2, 87.4]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.4, 6), new THREE.MeshLambertMaterial({ color: 0x5a432c }));
    post.position.set(px, -0.9, pz);
    shipGroup.add(post);
  }
  const gangway = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 5.6), new THREE.MeshLambertMaterial({ map: plankTexture() }));
  gangway.position.set(0, 1.2, 8);
  gangway.rotation.x = -0.12;
  shipGroup.add(gangway);
  shipGroup.visible = false;
  root.add(shipGroup);
  updaters.push((dt, t) => {
    shipGroup.position.y = Math.sin(t * 0.7) * 0.05;
    shipGroup.rotation.z = Math.sin(t * 0.55) * 0.008;
    shipFlag.rotation.y = Math.sin(t * 1.4) * 0.25;
  });

  function setShipVisible(v) {
    shipGroup.visible = v;
  }

  // ------------------------------------------------ pomoćne funkcije za igru
  const waterY = -0.85;
  const BRIDGE = { x1: 63.3, x2: 76.7, z1: 73.2, z2: 152, deckY: 1.2, rampEnd: 84 };

  function groundHeight(x, z) {
    if (x > BRIDGE.x1 && x < BRIDGE.x2 && z > BRIDGE.z1 && z < BRIDGE.z2) {
      if (z < BRIDGE.rampEnd) {
        const t = Math.max(0, Math.min(1, (z - BRIDGE.z1) / (BRIDGE.rampEnd - BRIDGE.z1)));
        return BRIDGE.deckY * t * t * (3 - 2 * t);
      }
      return BRIDGE.deckY;
    }
    if (z > 82.4) return -0.62;
    return 0;
  }

  function isWater(x, z) {
    return z > 82.4 && !(x > BRIDGE.x1 && x < BRIDGE.x2 && z > BRIDGE.z1);
  }

  function zoneAt(x, z) {
    for (const zone of ZONES) {
      const [x1, z1, x2, z2] = zone.rect;
      if (x >= x1 && x <= x2 && z >= z1 && z <= z2) return zone;
    }
    return ZONES[ZONES.length - 1];
  }

  function update(dt, t) {
    for (const fn of updaters) fn(dt, t);
    for (let i = 0; i < windTrees.length; i++) {
      const w = windTrees[i];
      w.g.rotation.z = Math.sin(t * 0.8 + w.phase) * 0.012;
      w.g.rotation.x = Math.cos(t * 0.6 + w.phase) * 0.008;
    }
  }

  // Đurin traktor na sjevernoj ulici: vožnja u Vinogorje
  const tractor = createTractor(0xc4402f);
  tractor.position.set(70.5, 0, -30.2);
  tractor.rotation.y = -Math.PI / 2;
  root.add(tractor);
  addCollider(70.5, -30.2, 3.6, 1.9, 0, 2.6);

  flushFacadeDecor();
  flushLampPools();

  return attachPhysics({
    root,
    colliders,
    roads,
    // popločano i ulaz u katakombe (Tvrđava)
    noDig: [{ x: 0, z: 11, w: 50, d: 38 }, { x: -92.4, z: -49, w: 3.4, d: 4.4 }],
    waterY,
    // razina vodene površine (pas pliva s leđima i glavom iznad nje)
    waterSurfaceAt: () => waterY,
    // ako je cilj na mostu, a pas nije na mostu: vodi ga do ulaza na most
    routeVia(from, t) {
      const onBridgeRect = (x, z) => x > BRIDGE.x1 && x < BRIDGE.x2 && z > BRIDGE.z1 && z < BRIDGE.z2;
      if (onBridgeRect(t.x, t.z) && t.z > BRIDGE.rampEnd - 2 && !onBridgeRect(from.x, from.z)) {
        const mx = (BRIDGE.x1 + BRIDGE.x2) / 2;
        const label = `ulaz na most → ${t.label || 'cilj'}`;
        // pred ulazom: vodi gore na rampu (inače bi strelica stajala na mjestu)
        if (Math.hypot(from.x - mx, from.z - (BRIDGE.z1 - 2.5)) < 3) return { x: mx, z: BRIDGE.z1 + 3, label };
        return { x: mx, z: BRIDGE.z1 - 2.5, label };
      }
      return routeThroughGates(enclosures, from, t);
    },
    bridge: BRIDGE,
    groundHeight,
    isWater,
    zoneAt,
    zones: ZONES,
    update,
    spawn: SPAWN,
    bounds: { minX: -118, maxX: 118, minZ: -116, maxZ: 150 },
    isMud: () => false,
    map: {
      water: [{ x1: -130, z1: 83, x2: 130, z2: 165 }],
      ponds: [],
    },
    setShipVisible,
    ship: shipGroup,
    fog: { color: 0xf0c79c, near: 120, far: 360 },
    skyRig,
    name: 'Brod',
  });
}
