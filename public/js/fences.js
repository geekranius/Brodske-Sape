// Ograde s pravim vratima. Svaki ograđeni prostor ima vidljiv prolaz:
// letve se prekidaju na vratima, a vratnice stoje otvorene uz ogradu.
// Ograda je niska i tanka, pa je pas može preskočiti (vidi skok u game.js).
import * as THREE from 'three';

const GEO = new Map();
function box(w, h, d) {
  const key = `${w}|${h}|${d}`;
  if (!GEO.has(key)) GEO.set(key, new THREE.BoxGeometry(w, h, d));
  return GEO.get(key);
}
const MATS = new Map();
function lambert(color) {
  if (color && color.isMaterial) return color;
  if (!MATS.has(color)) MATS.set(color, new THREE.MeshLambertMaterial({ color }));
  return MATS.get(color);
}

export const GATE_MIN_WIDTH = 2.8; // pas (0.42) i konj (0.62) prolaze bez zapinjanja

/**
 * @param {THREE.Object3D} root
 * @param {(x1,z1,x2,z2,thick,h,opts)=>void} addSegment
 * @param {object} o
 *   x1,z1,x2,z2  linija ograde
 *   color        boja ili materijal
 *   height       visina (do ~1.1 se može preskočiti)
 *   gap          [t0, t1] dio linije gdje su vrata (0..1), ili null
 *   postEvery    razmak stupova
 * @returns {{gate: {x:number, z:number, angle:number}|null}}
 */
export function buildFence(root, addSegment, o) {
  const { x1, z1, x2, z2 } = o;
  const height = o.height ?? 1.1;
  const mat = lambert(o.color ?? 0x8a6b45);
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const ux = dx / len;
  const uz = dz / len;
  const angle = Math.atan2(dx, dz);
  let gap = o.gap ? [...o.gap] : null;
  if (gap) {
    // vrata uvijek dovoljno široka
    const want = Math.min(len * 0.8, GATE_MIN_WIDTH) / len;
    if (gap[1] - gap[0] < want) {
      const mid = (gap[0] + gap[1]) / 2;
      gap = [Math.max(0, mid - want / 2), Math.min(1, mid + want / 2)];
    }
  }
  const g = new THREE.Group();
  g.userData.nepomicno = true; // vratnice su uvijek otvorene, pa se cijela ograda spaja u par mreža
  const at = (t) => [x1 + dx * t, z1 + dz * t];
  // dijelovi bez vrata
  const parts = gap ? [[0, gap[0]], [gap[1], 1]].filter(([a, b]) => (b - a) * len > 0.2) : [[0, 1]];
  const postGeo = box(0.13, height, 0.13);
  const railGeoCache = new Map();
  for (const [a, b] of parts) {
    const plen = (b - a) * len;
    const n = Math.max(1, Math.round(plen / (o.postEvery || 2.3)));
    for (let i = 0; i <= n; i++) {
      const [px, pz] = at(a + ((b - a) * i) / n);
      const post = new THREE.Mesh(postGeo, mat);
      post.position.set(px, height / 2, pz);
      post.castShadow = true;
      g.add(post);
    }
    const key = plen.toFixed(2);
    if (!railGeoCache.has(key)) railGeoCache.set(key, new THREE.BoxGeometry(0.07, 0.1, plen));
    const [mx, mz] = at((a + b) / 2);
    for (const h of [height * 0.42, height * 0.85]) {
      const rail = new THREE.Mesh(railGeoCache.get(key), mat);
      rail.position.set(mx, h, mz);
      rail.rotation.y = angle;
      rail.castShadow = true;
      g.add(rail);
    }
    addSegment(...at(a), ...at(b), 0.26, height, { kind: 'fence' });
  }

  let gate = null;
  if (gap) {
    const [ax, az] = at(gap[0]);
    const [bx, bz] = at(gap[1]);
    const gw = (gap[1] - gap[0]) * len;
    // jači stupovi vrata s kapicom
    const gpGeo = box(0.2, height + 0.35, 0.2);
    const capGeo = box(0.28, 0.08, 0.28);
    for (const [px, pz] of [[ax, az], [bx, bz]]) {
      const p = new THREE.Mesh(gpGeo, mat);
      p.position.set(px, (height + 0.35) / 2, pz);
      p.castShadow = true;
      g.add(p);
      const cap = new THREE.Mesh(capGeo, lambert(0x5b4430));
      cap.position.set(px, height + 0.39, pz);
      g.add(cap);
    }
    // dvije vratnice otvorene prema van (leže uz ogradu, ne smetaju prolazu)
    const leafW = gw / 2 - 0.08;
    const nx = -uz;
    const nz = ux;
    const side = o.openSide ?? 1;
    for (const [hx, hz, dir] of [[ax, az, -1], [bx, bz, 1]]) {
      const leaf = new THREE.Group();
      const lh = height * 0.92;
      const frameH = box(0.06, 0.09, leafW);
      const frameV = box(0.07, lh, 0.07);
      for (const y of [lh * 0.2, lh * 0.55, lh * 0.9]) {
        const r = new THREE.Mesh(frameH, mat);
        r.position.set(0, y, leafW / 2);
        leaf.add(r);
      }
      const v = new THREE.Mesh(frameV, mat);
      v.position.set(0, lh / 2, leafW - 0.04);
      leaf.add(v);
      const brace = new THREE.Mesh(box(0.05, 0.07, Math.hypot(leafW, lh * 0.7)), mat);
      brace.position.set(0, lh * 0.55, leafW / 2);
      brace.rotation.x = Math.atan2(lh * 0.7, leafW) * (dir > 0 ? 1 : -1);
      leaf.add(brace);
      // šarka na stupu; vratnica je otvorena do kraja i leži uz ogradu, malo odmaknuta
      leaf.position.set(hx + nx * 0.16 * side, 0.06, hz + nz * 0.16 * side);
      leaf.rotation.y = Math.atan2(ux * dir, uz * dir);
      g.add(leaf);
    }
    gate = { x: (ax + bx) / 2, z: (az + bz) / 2, angle, width: gw };
  }
  root.add(g);
  return { gate, group: g };
}
