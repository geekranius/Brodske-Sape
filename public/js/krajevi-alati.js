// Zajednički alati za svjetove na valovitom tlu (Gajna, Šuma Striborova): teren s bojama,
// staze koje prate tlo, natpisi, kuće, šuma i sudari čija je visina računata od tla.
import * as THREE from 'three';
import { boxCollider, circleCollider } from './physics.js';
import { textBoard } from './papuk.js';

export const lam = (color, e = 0) => new THREE.MeshLambertMaterial({ color, emissive: e });

/** Ponovljivi slučajni brojevi: svijet je svaki put isti (testovi razmaka, isti raspored za sve igrače). */
export function slucajni(sjeme) {
  let a = sjeme;
  return () => {
    a = (a * 1103515245 + 12345) & 0x7fffffff;
    return a / 0x7fffffff;
  };
}

function sumTekstura(osnova, tocke) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = osnova;
  x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1500; i++) {
    x.fillStyle = tocke[i % tocke.length];
    x.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2, 1 + Math.random() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class Graditelj {
  constructor(scene, ime, tlo) {
    this.root = new THREE.Group();
    this.root.name = ime;
    scene.add(this.root);
    this.colliders = [];
    this.roads = [];
    this.updaters = [];
    this.gy = tlo;
    this.dummy = new THREE.Object3D();
  }

  box(x, z, w, d, ry = 0, h = 6, opts = {}) {
    const base = opts.base ?? this.gy(x, z);
    const c = Object.assign(boxCollider(x, z, w, d, ry, base + h, opts), { base });
    this.colliders.push(c);
    return c;
  }

  krug(x, z, r, h = 6, opts = {}) {
    const base = opts.base ?? this.gy(x, z);
    const c = Object.assign(circleCollider(x, z, r, base + h, opts), { base });
    this.colliders.push(c);
    return c;
  }

  /** Skupina na tlu, s okretom oko osi Y. */
  skupina(x, z, ry = 0, dy = 0) {
    const g = new THREE.Group();
    g.position.set(x, this.gy(x, z) + dy, z);
    g.rotation.y = ry;
    this.root.add(g);
    return g;
  }

  /** Mreža u skupini: geometrija, boja ili materijal, mjesto i (po želji) okret. */
  dio(g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const o = new THREE.Mesh(geo, m.isMaterial ? m : lam(m));
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.castShadow = true;
    o.receiveShadow = true;
    g.add(o);
    return o;
  }

  mnogo(geo, m, lista, fn, sjena = true) {
    if (!lista.length) return null;
    const im = new THREE.InstancedMesh(geo, m.isMaterial ? m : lam(m), lista.length);
    lista.forEach((p, i) => {
      this.dummy.position.set(p.x, 0, p.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.setScalar(1);
      fn(p, this.dummy);
      this.dummy.updateMatrix();
      im.setMatrixAt(i, this.dummy.matrix);
    });
    im.castShadow = sjena;
    im.receiveShadow = true;
    this.root.add(im);
    return im;
  }

  /** Tlo: boja(x, z, visina) → THREE.Color. */
  teren(mreza, boja, ime) {
    const geo = new THREE.PlaneGeometry(mreza.size, mreza.size, mreza.seg, mreza.seg);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const h = mreza.tlo(x, z);
      p.setY(i, h);
      boja(x, z, h).toArray(col, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const tex = sumTekstura('#c4c4c4', ['rgba(255,255,255,0.25)', 'rgba(70,70,70,0.2)', 'rgba(150,140,110,0.2)']);
    tex.repeat.set(60, 60);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, vertexColors: true }));
    m.name = ime;
    m.receiveShadow = true;
    this.root.add(m);
    return m;
  }

  /** Staze: traka koja prati tlo i odsječci za kartu, korake i kopanje. */
  staze(popis, { osnova = '#9c7d55', tocke = ['rgba(120,92,60,0.5)', 'rgba(190,165,120,0.45)'], preskoci = null } = {}) {
    const mat = new THREE.MeshLambertMaterial({ map: sumTekstura(osnova, tocke), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const s of popis) {
      const uz = [];
      for (let i = 0; i < s.pts.length - 1; i++) {
        const [ax, az] = s.pts[i];
        const [bx, bz] = s.pts[i + 1];
        const L = Math.hypot(bx - ax, bz - az);
        const n = Math.max(1, Math.ceil(L / 1.2));
        for (let k = 0; k < n; k++) uz.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
        this.roads.push({ x: (ax + bx) / 2, z: (az + bz) / 2, w: s.w, d: L + s.w * 0.6, rot: Math.atan2(bx - ax, bz - az), kind: 'trail' });
      }
      uz.push(s.pts[s.pts.length - 1]);
      const v = [];
      const uv = [];
      const idx = [];
      let put = 0;
      uz.forEach(([x, z], k) => {
        const [nx, nz] = uz[Math.min(uz.length - 1, k + 1)];
        const [px, pz] = uz[Math.max(0, k - 1)];
        const L = Math.hypot(nx - px, nz - pz) || 1;
        const dx = (nx - px) / L;
        const dz = (nz - pz) / L;
        const hw = (s.w / 2) * (1 + 0.12 * Math.sin(k * 0.9 + s.w * 3));
        if (k) put += Math.hypot(x - uz[k - 1][0], z - uz[k - 1][1]);
        for (const st of [-1, 1]) {
          const vx = x - dz * hw * st;
          const vz = z + dx * hw * st;
          v.push(vx, this.gy(vx, vz) + 0.08, vz);
          uv.push(st < 0 ? 0 : s.w / 2.5, put / 2.5);
        }
        if (k && !preskoci?.(x, z)) {
          const a = (k - 1) * 2;
          idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true;
      m.userData.razmakIgnore = true;
      this.root.add(m);
    }
  }

  /** Natpis na dvije noge, čitljiv s obje strane. */
  natpis(tekst, x, z, ry = 0, { w = 2.6, h = 0.7, bg = '#3b2d1f', color = '#ffe08a', size = 58 } = {}) {
    const g = this.skupina(x, z, ry);
    const m = textBoard([].concat(tekst), { w, h, bg, color, size });
    for (const s of [1, -1]) this.dio(g, new THREE.PlaneGeometry(w, h), m, 0, 1.2 + h / 2, s * 0.05, 0, s > 0 ? 0 : Math.PI);
    for (const sx of [-w / 2 + 0.15, w / 2 - 0.15]) this.dio(g, new THREE.BoxGeometry(0.09, 1.2 + h, 0.07), 0x5b4430, sx, (1.2 + h) / 2, 0);
    this.box(x, z, w, 0.25, ry, 1.2 + h);
    return g;
  }

  /** Drvena seoska kuća s dvostrešnim krovom; vraća skupinu (vrata gledaju prema +z). */
  kuca(x, z, ry, { w = 9, d = 6, h = 3, zid = 0xe9dfc8, krov = 0x8a4a32, greda = 0x5b4430, dimnjak = true } = {}) {
    const g = this.skupina(x, z, ry);
    const B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
    this.dio(g, B(w, h, d), zid, 0, h / 2, 0);
    for (const sx of [-w / 2, w / 2]) for (const sz of [-d / 2, d / 2]) this.dio(g, B(0.22, h, 0.22), greda, sx, h / 2, sz);
    this.dio(g, B(w + 0.1, 0.35, d + 0.1), greda, 0, 0.17, 0);
    const kosina = Math.hypot(d / 2 + 0.6, 2.2);
    const kut = Math.atan2(2.2, d / 2 + 0.6);
    for (const s of [1, -1]) this.dio(g, B(w + 1.2, 0.16, kosina), krov, 0, h + 1.1, (s * (d / 2 + 0.6)) / 2, s * kut, 0, 0);
    const zabat = new THREE.BufferGeometry();
    const hx = w / 2;
    const hz = d / 2;
    zabat.setAttribute('position', new THREE.Float32BufferAttribute([hx, h, hz, hx, h, -hz, hx, h + 1.9, 0, -hx, h, -hz, -hx, h, hz, -hx, h + 1.9, 0], 3));
    zabat.computeVertexNormals();
    this.dio(g, zabat, new THREE.MeshLambertMaterial({ color: greda, side: THREE.DoubleSide }));
    this.dio(g, B(1.2, 2.1, 0.12), 0x4a2f1a, 0, 1.05, d / 2 + 0.03);
    const okno = new THREE.MeshLambertMaterial({ color: 0xffd98a, emissive: 0x6a4a10 });
    for (const sx of [-w * 0.32, w * 0.32]) {
      this.dio(g, B(1.1, 1, 0.1), okno, sx, 1.7, d / 2 + 0.03);
      this.dio(g, B(1.3, 0.12, 0.16), greda, sx, 1.15, d / 2 + 0.05);
    }
    if (dimnjak) this.dio(g, B(0.7, 1.6, 0.7), 0x8a7a66, w * 0.25, h + 2, -0.6);
    this.box(x, z, w + 0.2, d + 0.2, ry, h + 2.2);
    return g;
  }

  /** Šuma: lista {x, z, s, m, r}; oblik krošnje kasnije uljepša priroda.js. */
  suma(stabla, boje, { deblo = 0x5b4430, visina = 3.9, sirina = 1.25, sudar = 0.55 } = {}) {
    this.mnogo(new THREE.CylinderGeometry(0.32, 0.45, 3.2, 7), deblo, stabla, (p, d) => {
      d.position.y = this.gy(p.x, p.z) + 1.6 * p.s;
      d.rotation.y = p.r;
      d.scale.setScalar(p.s);
    });
    const kr = new THREE.IcosahedronGeometry(1.9, 1);
    boje.forEach((b, m) => {
      const l = stabla.filter((t) => t.m === m);
      this.mnogo(kr, b, l, (p, d) => {
        d.position.y = this.gy(p.x, p.z) + visina * p.s;
        d.rotation.set(p.r, p.r * 2, 0);
        d.scale.set(sirina * p.s, p.s, sirina * p.s);
      });
      this.mnogo(kr, boje[(m + 1) % boje.length], l, (p, d) => {
        d.position.set(p.x + 0.9 * p.s, this.gy(p.x, p.z) + (visina - 0.6) * p.s, p.z - 0.6 * p.s);
        d.rotation.set(p.r * 0.5, p.r, 0);
        d.scale.set(0.8 * p.s, 0.7 * p.s, 0.8 * p.s);
      });
    });
    for (const t of stabla) if (!t.vani) this.krug(t.x, t.z, sudar * t.s, 6, { kind: 'tree' });
  }
}

/** Mjesta na kojima ne smije rasti šuma: sve s fiksnim mjestom u regiji. */
export function zauzetaMjestaIz(region, likovi, questovi, dodatno = []) {
  const out = [];
  for (const n of likovi) if ((n.region || 'brod') === region) out.push(n);
  for (const q of questovi) {
    for (const s of q.steps) {
      if ((s.region || q.region) !== region) continue;
      for (const k of ['spots', 'targets', 'points']) out.push(...(s[k] || []));
      if (s.x != null) out.push(s);
      if (s.od) out.push(s.od, s.do);
    }
  }
  for (const p of dodatno) out.push(Array.isArray(p) ? { x: p[0], z: p[1] } : p);
  return (x, z, r) => !out.some((p) => Math.hypot(p.x - x, p.z - z) < r);
}
export { textBoard };
