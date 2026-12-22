// Izgled tamnica Divljine: teksture i boje (teme), ukrasi uz zidove i ulazi na karti.
import * as THREE from 'three';
import { boxCollider, circleCollider } from './physics.js';
import { canvasTex, rnd } from './tamnica.js';

const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
const nijansa = (c, k) => `rgb(${[16, 8, 0].map((s) => Math.min(255, Math.round(((c >> s) & 255) * k))).join(',')})`;

// zid ili pod: kamen (nepravilni blokovi), cigla (redovi), zemlja (mrlje i pruge)
function tekstura(vrsta, boja, fuga, seed) {
  return canvasTex(256, (ctx, s) => {
    const r = rnd(seed);
    ctx.fillStyle = hex(fuga);
    ctx.fillRect(0, 0, s, s);
    if (vrsta === 'zemlja') {
      ctx.fillStyle = hex(boja);
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = nijansa(boja, 0.7 + r() * 0.6);
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.ellipse(r() * s, r() * s, 3 + r() * 16, 2 + r() * 8, r() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return;
    }
    const redova = vrsta === 'cigla' ? 8 : 4;
    const h = s / redova;
    for (let y = 0; y < redova; y++) {
      const n = vrsta === 'cigla' ? 4 : 2;
      const w = s / n;
      const pomak = y % 2 ? w / 2 : 0;
      for (let x = -1; x <= n; x++) {
        const k = 0.82 + r() * 0.34;
        ctx.fillStyle = nijansa(boja, k);
        const d = vrsta === 'cigla' ? 2 : 3 + r() * 3;
        // prvi i zadnji komad u pomaknutom redu su isti blok (tekstura se ponavlja)
        ctx.fillRect(x * w + pomak + d, y * h + d, w - 2 * d, h - 2 * d);
      }
    }
    for (let i = 0; i < 220; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(r() * s, r() * s, 1 + r() * 7, 1 + r() * 4);
    }
  });
}

// svjetlo pećine je inače narančasto, a ovo ostavlja plave, ljubičaste i zelene boje čistima
const HLADNO = { sunce: 0xf4ecff, nebo: 0xd8dcf0, tlo: 0x4a4a62 };
const tema = ({ zid, pod, fuga, magla, blizu = 16, daleko = 58, bg, lintel, plamen, lampa, lampI = 10, lampR = 15, seed, vrstaZida = 'kamen', vrstaPoda = 'zemlja', svjetlo = null }) => ({
  svjetlo,
  wall: () => tekstura(vrstaZida, zid, fuga, seed),
  floor: () => tekstura(vrstaPoda, pod, fuga, seed + 1),
  wallH: 7, fog: { color: magla, near: blizu, far: daleko }, bg, lintel, stairs: lintel, torch: true, outdoor: false, flame: plamen, lamp: lampa, lampI, lampR,
});

export const TEME_DV = {
  krijesnice: tema({ svjetlo: HLADNO, zid: 0x36456e, pod: 0x2c3a52, fuga: 0x1a2440, magla: 0x111a30, blizu: 10, daleko: 46, bg: '#1a2440', lintel: 0x2a3658, plamen: 0xaef07a, lampa: 0xbfd8ff, seed: 101 }),
  medvjed: tema({ zid: 0x8a684a, pod: 0x6e5238, fuga: 0x3c2a1c, magla: 0x2a1e14, bg: '#4a3524', lintel: 0x5a3f28, plamen: 0xffb347, lampa: 0xffcf96, seed: 111, vrstaZida: 'zemlja' }),
  hrast: tema({ zid: 0x6e5a36, pod: 0x5a6a34, fuga: 0x33301a, magla: 0x232414, bg: '#3c3c20', lintel: 0x6a4a2a, plamen: 0xd8f07a, lampa: 0xf4ffb0, seed: 121, vrstaZida: 'zemlja' }),
  zrcala: tema({ svjetlo: HLADNO, zid: 0x7a6cb8, pod: 0x5c5290, fuga: 0x352c60, magla: 0x241d44, bg: '#3a3168', lintel: 0x8f82c8, plamen: 0xc9a8ff, lampa: 0xe0d4ff, seed: 131, vrstaPoda: 'kamen' }),
  rudnik: tema({ zid: 0xa0603e, pod: 0x7a4a32, fuga: 0x46281a, magla: 0x2c1810, bg: '#4e2c1c', lintel: 0x6b4a2a, plamen: 0xffc04a, lampa: 0xffd9a0, seed: 141 }),
  hram: tema({ svjetlo: HLADNO, zid: 0x5fa0a0, pod: 0x7fb0a4, fuga: 0x2c5a5e, magla: 0x163a40, bg: '#1f4a50', lintel: 0xcdbf8f, plamen: 0x7fe8e0, lampa: 0xd0fff8, seed: 151, vrstaPoda: 'kamen' }),
  kula: tema({ zid: 0xc8bc98, pod: 0xb0a582, fuga: 0x847a5c, magla: 0x9a9880, blizu: 22, daleko: 80, bg: '#8a8468', lintel: 0x9a8a62, plamen: 0xffe08a, lampa: 0xfff4d0, seed: 161, vrstaZida: 'cigla', vrstaPoda: 'kamen' }),
  vilinske: tema({ svjetlo: HLADNO, zid: 0x6e4a80, pod: 0x54406a, fuga: 0x33224a, magla: 0x22142f, bg: '#3a2450', lintel: 0x7a5090, plamen: 0xff9ae0, lampa: 0xffd0f4, seed: 171, vrstaZida: 'zemlja' }),
  srce: tema({ svjetlo: HLADNO, zid: 0x5a3f88, pod: 0x4a3470, fuga: 0x241640, magla: 0x180f2c, bg: '#2e1c4e', lintel: 0xd9b45a, plamen: 0xffd23f, lampa: 0xf0d8ff, seed: 181, vrstaPoda: 'kamen' }),
};

// ------------------------------------------------------------------ ukrasi u dvoranama
const bez = (o) => {
  o.traverse((q) => { q.userData.razmakIgnore = true; });
  return o;
};

/** Niski unutarnji zid (korijen, stijena, živica): pas ga obilazi, kamera vidi preko njega. */
export function zid(ctx, x1, z1, x2, z2, boja, h = 1.9) {
  const w = Math.max(0.8, Math.abs(x2 - x1));
  const d = Math.max(0.8, Math.abs(z2 - z1));
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  bez(ctx.box(w, h, d, lam(boja), cx, h / 2, cz));
  // valovit vrh da ne izgleda kao kutija
  const n = Math.max(2, Math.round(Math.max(w, d) / 1.1));
  const im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.55, 0), lam(boja), n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n - 0.5;
    o.position.set(cx + (w > d ? k * w : 0), h - 0.1, cz + (w > d ? 0 : k * d));
    o.rotation.set(i, i * 2, 0);
    o.scale.setScalar(0.85 + ((i * 37) % 10) * 0.03);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  }
  ctx.root.add(bez(im));
  ctx.colliders.push(boxCollider(cx, cz, w, d, 0, 6));
}

// ukrasi uz oba bočna zida: jedna geometrija, jedan crtež (InstancedMesh)
function uzZidove(ctx, geo, mat, { korak = 4, y = 0, x = 11.3, skala = [0.7, 1.3], nagni = 0, seed = 1 }) {
  const r = rnd(seed);
  const mjesta = [];
  for (let z = ctx.spec.zMax - 2; z > ctx.spec.zMin + 2; z -= korak) for (const s of [-1, 1]) if (r() > 0.2) mjesta.push([s * (x + r() * 0.4), z + (r() - 0.5) * korak * 0.6, s]);
  const im = new THREE.InstancedMesh(geo, mat, mjesta.length);
  const o = new THREE.Object3D();
  mjesta.forEach(([px, pz, s], i) => {
    o.position.set(px, y, pz);
    o.rotation.set((r() - 0.5) * 0.5, r() * 6, s * nagni);
    o.scale.setScalar(skala[0] + r() * (skala[1] - skala[0]));
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  });
  ctx.root.add(bez(im));
}

export const UKRASI = {
  krijesnice(ctx) {
    uzZidove(ctx, new THREE.ConeGeometry(0.35, 1.7, 7), lam(0x3d4f7c), { y: 0.8, seed: 3 });
    // sitna svjetla po stropu kao zvijezde
    uzZidove(ctx, new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshBasicMaterial({ color: 0xd8f59a }), { korak: 1.1, y: 5.2, x: 10.6, seed: 4 });
    uzZidove(ctx, new THREE.SphereGeometry(0.05, 6, 5), new THREE.MeshBasicMaterial({ color: 0x9ad0ff }), { korak: 1.4, y: 3.9, x: 11, seed: 5 });
  },
  medvjed(ctx) {
    uzZidove(ctx, new THREE.DodecahedronGeometry(0.8, 0), lam(0x7a5c42), { y: 0.3, seed: 6 });
    uzZidove(ctx, new THREE.CylinderGeometry(0.05, 0.14, 3, 6), lam(0x5c4228), { korak: 5, y: 5.4, x: 10.8, nagni: 0.6, seed: 7 });
  },
  hrast(ctx) {
    uzZidove(ctx, new THREE.CylinderGeometry(0.16, 0.4, 7.2, 7), lam(0x5e4426), { korak: 3, y: 3.4, x: 11.4, nagni: 0.12, seed: 8 });
    uzZidove(ctx, new THREE.SphereGeometry(0.35, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xd9603c), { korak: 6, y: 0.1, x: 11, seed: 9 });
  },
  zrcala(ctx) {
    uzZidove(ctx, new THREE.OctahedronGeometry(0.6), lam(0xb59cff, 0x2f1f66), { korak: 3, y: 0.7, nagni: 0.35, seed: 10 });
    uzZidove(ctx, new THREE.OctahedronGeometry(0.4), lam(0x8fe0ff, 0x14405a), { korak: 4.4, y: 4.6, x: 11.5, nagni: 0.8, seed: 11 });
  },
  rudnik(ctx) {
    // potporne grede preko dvorane
    for (let z = 19; z > ctx.spec.zMin + 3; z -= 13) {
      for (const s of [-1, 1]) bez(ctx.box(0.4, 6, 0.4, lam(0x6b4a2a), s * 11.6, 3, z, { shadow: false }));
      bez(ctx.box(23.4, 0.45, 0.45, lam(0x5c3f24), 0, 6.1, z, { shadow: false }));
    }
    uzZidove(ctx, new THREE.DodecahedronGeometry(0.6, 0), lam(0x8a5238), { y: 0.3, seed: 12 });
    uzZidove(ctx, new THREE.OctahedronGeometry(0.28), lam(0x7fd0ff, 0x1a4a6a), { korak: 5, y: 2.4, x: 11.7, seed: 13 });
  },
  hram(ctx) {
    for (let z = 20; z > ctx.spec.zMin + 3; z -= 9) for (const s of [-1, 1]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 6.4, 10), lam(0xd8ceaa));
      st.position.set(s * 11.5, 3.2, z);
      ctx.root.add(bez(st));
    }
    uzZidove(ctx, new THREE.ConeGeometry(0.14, 1.5, 5), lam(0x3f9a6a), { korak: 2.6, y: 0.7, x: 11.2, seed: 14 });
  },
  kula(ctx) {
    uzZidove(ctx, new THREE.BoxGeometry(0.1, 1.9, 1), new THREE.MeshLambertMaterial({ color: 0x5fb3c8, side: THREE.DoubleSide }), { korak: 7, y: 4.4, x: 11.4, skala: [0.9, 1.1], seed: 15 });
    uzZidove(ctx, new THREE.SphereGeometry(0.3, 8, 6), lam(0xe0a0c8), { korak: 5, y: 0.2, x: 11.2, seed: 16 });
  },
  vilinske(ctx) {
    uzZidove(ctx, new THREE.CylinderGeometry(0.14, 0.2, 1.2, 8), lam(0xf0e6d2), { korak: 3.4, y: 0.5, x: 11.2, skala: [1, 1], seed: 17 });
    uzZidove(ctx, new THREE.SphereGeometry(0.6, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xe05ab0, 0x4a1038), { korak: 3.4, y: 1, x: 11.2, seed: 17 });
    uzZidove(ctx, new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffb0f0 }), { korak: 1.5, y: 4, x: 10.8, seed: 18 });
  },
  ledenica(ctx) {
    const led = new THREE.MeshLambertMaterial({ color: 0xdff6ff, emissive: 0x15394a, transparent: true, opacity: 0.85 });
    uzZidove(ctx, new THREE.ConeGeometry(0.35, 1.6, 6), led, { korak: 3.4, y: 0.7, seed: 19 });
    uzZidove(ctx, new THREE.ConeGeometry(0.2, 1.8, 6).rotateX(Math.PI), led, { korak: 2.4, y: 5.6, x: 10.4, seed: 20 });
  },
  srce(ctx) {
    uzZidove(ctx, new THREE.OctahedronGeometry(0.7), lam(0xffc94a, 0x5a3a00), { korak: 6, y: 0.8, nagni: 0.3, seed: 21 });
    uzZidove(ctx, new THREE.OctahedronGeometry(0.5), lam(0xa060ff, 0x30106a), { korak: 3.6, y: 4.4, x: 11.4, nagni: 0.8, seed: 22 });
  },
};

// ------------------------------------------------------------------ ulazi na karti
// Kameni ulaz u boji tamnice s natpisom i jednim prepoznatljivim ukrasom.
export function ulazProp(t, boje) {
  return (g, cols) => {
    const kamen = lam(boje.kamen);
    const tamno = new THREE.MeshBasicMaterial({ color: 0x0c0a10 });
    // humak iza otvora
    for (const [x, y, z, r] of [[0, 1.4, -2.9, 3.2], [-2.9, 0.8, -1.8, 1.9], [2.9, 0.8, -1.8, 1.9]]) {
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), kamen);
      s.position.set(x, y, z);
      s.scale.y = 0.9;
      s.castShadow = true;
      s.receiveShadow = true;
      g.add(s);
    }
    cols.push([0, -2.9, 5.4, 4.2, 4.2], [-3.1, -1.7, 2.6, 2.6, 2.4], [3.1, -1.7, 2.6, 2.6, 2.4]);
    for (const sx of [-1.75, 1.75]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.1, 0.9), lam(boje.okvir));
      p.position.set(sx, 1.55, 0.3);
      p.castShadow = true;
      g.add(p);
      cols.push([sx, 0.3, 0.8, 0.9, 3.1]);
    }
    const greda = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.75, 1.05), lam(boje.okvir));
    greda.position.set(0, 3.4, 0.3);
    greda.castShadow = true;
    g.add(greda);
    const otvor = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.1), tamno);
    otvor.position.set(0, 1.55, 0.36);
    g.add(otvor);
    const sjaj = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.8), new THREE.MeshBasicMaterial({ color: boje.sjaj, transparent: true, opacity: 0.28, depthWrite: false }));
    sjaj.position.set(0, 1.45, 0.4);
    g.add(sjaj);
    const natpis = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.62), new THREE.MeshBasicMaterial({ map: canvasTex(512, (c, s, h) => {
      c.fillStyle = '#2a2018';
      c.fillRect(0, 0, s, h);
      c.fillStyle = '#ffe9b8';
      let vel = 44;
      const tekst = t.name.toUpperCase();
      do {
        c.font = `bold ${vel}px system-ui, sans-serif`;
        vel -= 2;
      } while (vel > 18 && c.measureText(tekst).width > s - 40);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(tekst, s / 2, h / 2 + 2);
    }, 1, 72) }));
    natpis.position.set(0, 3.42, 0.84);
    g.add(natpis);
    boje.ukras?.(g, cols, lam);
  };
}
export { circleCollider, lam };
