// Sudari za sve svjetove: okrenute kutije i krugovi s visinom.
// Pas može preskočiti nisku prepreku (ograda, živica, klupa) ako je dovoljno visoko,
// stati na nešto s ravnim vrhom (klupa, sanduk, auto) i nikad ne ostati zaglavljen u zidu.

export const STEP_UP = 0.32; // koliko visoko pas "zakorači" bez skoka (rubnik, niska stepenica)
const DEFAULT_H = 6;
// pas je visok oko 0,9 m: prepreka koja počinje iznad njegove glave (kat, strop, greda) ga ne zaustavlja
export const DOG_HEAD = 0.9;
const ispod = (c, footY) => c.under != null && footY + DOG_HEAD <= c.under;

/**
 * Kutija širine w (lokalna os x) i dubine d (lokalna os z), okrenuta kao mesh s rotation.y = rotY.
 * h = visina vrha od y=0. opts.top = na vrh se može stati.
 */
export function boxCollider(cx, cz, w, d, rotY = 0, h = DEFAULT_H, opts = {}) {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const hw = w / 2;
  const hd = d / 2;
  const ex = Math.abs(cos) * hw + Math.abs(sin) * hd;
  const ez = Math.abs(sin) * hw + Math.abs(cos) * hd;
  return {
    type: 'box',
    cx,
    cz,
    hw,
    hd,
    cos,
    sin,
    h,
    top: !!opts.top,
    kind: opts.kind || '',
    // AABB za brzu provjeru i za kartu
    minX: cx - ex,
    maxX: cx + ex,
    minZ: cz - ez,
    maxZ: cz + ez,
  };
}

export function circleCollider(cx, cz, r, h = DEFAULT_H, opts = {}) {
  return { type: 'circle', cx, cz, r, h, top: !!opts.top, kind: opts.kind || '', minX: cx - r, maxX: cx + r, minZ: cz - r, maxZ: cz + r };
}

// Tanka prepreka duž dužine (ograda, živica, zid). Radi i za kose linije.
export function segmentCollider(x1, z1, x2, z2, thick, h, opts = {}) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  return boxCollider(x1 + dx / 2, z1 + dz / 2, thick, len + thick, Math.atan2(dx, dz), h, opts);
}

function toLocal(c, x, z) {
  const dx = x - c.cx;
  const dz = z - c.cz;
  return [dx * c.cos - dz * c.sin, dx * c.sin + dz * c.cos];
}

function fromLocal(c, lx, lz) {
  return [c.cx + lx * c.cos + lz * c.sin, c.cz - lx * c.sin + lz * c.cos];
}

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

// Dodiruje li krug (x, z, r) prepreku u tlocrtu?
export function hits(c, x, z, r) {
  if (x + r <= c.minX || x - r >= c.maxX || z + r <= c.minZ || z - r >= c.maxZ) return false;
  if (c.type === 'circle') return (x - c.cx) ** 2 + (z - c.cz) ** 2 < (c.r + r) ** 2;
  if (c.type !== 'box') return true; // stari format {minX..maxZ}: AABB je dovoljan
  const [lx, lz] = toLocal(c, x, z);
  const qx = clamp(lx, -c.hw, c.hw);
  const qz = clamp(lz, -c.hd, c.hd);
  return (lx - qx) ** 2 + (lz - qz) ** 2 < r * r;
}

function topOf(c) {
  return c.h == null ? DEFAULT_H : c.h;
}

/** Prepreka na (x, z) za psa čija su stopala na visini footY, ili null. */
/** Kao `ignore`: prođi kroz ukrase doma (sjene ih ne vide, pa ukras ne štiti dom). */
export const BEZ_UKRASA = Symbol('bez ukrasa');
/** Kao `ignore`: prođi kroz iskopanu i nasutu zemlju (kamera se digne iznad nje umjesto da stane). */
export const BEZ_ZEMLJE = Symbol('zemlja');

export function blockedAt(colliders, x, z, r = 0.42, footY = 0, ignore = null) {
  for (const c of colliders) {
    if (c === ignore || (c.ukras && ignore === BEZ_UKRASA)) continue;
    if (footY >= topOf(c) - STEP_UP) continue; // iznad je ili je dovoljno niska za zakoračiti
    if (ispod(c, footY)) continue; // pas prolazi ispod (pod na katu, krov)
    if (hits(c, x, z, r)) return c;
  }
  return null;
}

/** Najviša površina ispod psa na koju može stati (klupa, sanduk…), ili -Infinity. */
export function supportAt(colliders, x, z, footY, r = 0.42) {
  let best = -Infinity;
  for (const c of colliders) {
    if (!c.top) continue;
    const h = topOf(c);
    if (h > footY + STEP_UP || h <= best) continue;
    // središte psa (malo suženo) mora biti iznad površine
    if (hits(c, x, z, r * 0.45)) best = h;
  }
  return best;
}

/**
 * Izgura krug iz prepreka u koje je upao (npr. doskok na ogradu, mrežna korekcija, spawn).
 * Vraća [x, z] nove pozicije.
 */
export function depenetrate(colliders, x, z, r = 0.42, footY = 0, ignore = null) {
  for (let iter = 0; iter < 4; iter++) {
    let moved = false;
    for (const c of colliders) {
      if (c === ignore) continue;
      if (footY >= topOf(c) - STEP_UP) continue;
      if (ispod(c, footY)) continue;
      if (!hits(c, x, z, r)) continue;
      if (c.type === 'circle') {
        const dx = x - c.cx;
        const dz = z - c.cz;
        const d = Math.hypot(dx, dz) || 1e-4;
        const push = c.r + r + 0.01;
        x = c.cx + (dx / d) * push;
        z = c.cz + (dz / d) * push;
      } else if (c.type === 'box') {
        let [lx, lz] = toLocal(c, x, z);
        const inside = Math.abs(lx) <= c.hw && Math.abs(lz) <= c.hd;
        if (inside) {
          // najkraći put van
          const px = c.hw - Math.abs(lx) + r + 0.01;
          const pz = c.hd - Math.abs(lz) + r + 0.01;
          if (px < pz) lx += Math.sign(lx || 1) * px;
          else lz += Math.sign(lz || 1) * pz;
        } else {
          const qx = clamp(lx, -c.hw, c.hw);
          const qz = clamp(lz, -c.hd, c.hd);
          const ex = lx - qx;
          const ez = lz - qz;
          const d = Math.hypot(ex, ez) || 1e-4;
          lx = qx + (ex / d) * (r + 0.01);
          lz = qz + (ez / d) * (r + 0.01);
        }
        [x, z] = fromLocal(c, lx, lz);
      } else {
        // stari AABB format
        const cx = (c.minX + c.maxX) / 2;
        const cz = (c.minZ + c.maxZ) / 2;
        const px = (c.maxX - c.minX) / 2 + r - Math.abs(x - cx);
        const pz = (c.maxZ - c.minZ) / 2 + r - Math.abs(z - cz);
        if (px < pz) x += Math.sign(x - cx || 1) * (px + 0.01);
        else z += Math.sign(z - cz || 1) * (pz + 0.01);
      }
      moved = true;
    }
    if (!moved) break;
  }
  return [x, z];
}

/**
 * Traži nisku prepreku točno ispred psa (do ~1.6 m) koju može preskočiti i slobodno mjesto iza nje.
 * Vraća { c, x, z } (prepreka i točka doskoka) ili null.
 */
export function vaultTarget(colliders, x, z, dirX, dirZ, r = 0.42, footY = 0, maxRise = 1.75) {
  let hit = null;
  let hitDist = 0;
  for (let d = 0.15; d <= 1.35; d += 0.12) {
    const c = blockedAt(colliders, x + dirX * d, z + dirZ * d, r, footY);
    if (c) {
      hit = c;
      hitDist = d;
      break;
    }
  }
  if (!hit || hit.top) return null;
  if (topOf(hit) - footY > maxRise) return null; // zid, kuća, visoka ograda
  // doskok: prvo mjesto iza prepreke koje je slobodno (i od nje i od svega ostalog)
  for (let d = hitDist + 0.3; d <= hitDist + 3.2; d += 0.15) {
    const lx = x + dirX * d;
    const lz = z + dirZ * d;
    if (hits(hit, lx, lz, r)) continue;
    if (blockedAt(colliders, lx, lz, r, footY)) return null; // iza je nešto drugo (zid) — bez preskoka
    return { c: hit, x: lx, z: lz, dist: d };
  }
  return null;
}

/** Dodaje svijetu funkcije isBlocked/supportAt/depenetrate nad njegovim popisom prepreka. */
export function attachPhysics(world) {
  const list = world.colliders;
  world.isBlocked = (x, z, r = 0.42, footY = 0, ignore = null) => blockedAt(list, x, z, r, footY, ignore);
  world.supportAt = (x, z, footY, r = 0.42) => supportAt(list, x, z, footY, r);
  world.depenetrate = (x, z, r = 0.42, footY = 0, ignore = null) => depenetrate(list, x, z, r, footY, ignore);
  // niska prepreka ispred (ograda, živica) koju pas može preskočiti zaletom
  world.vaultTarget = (x, z, dirX, dirZ, r, footY, maxRise) => vaultTarget(list, x, z, dirX, dirZ, r, footY, maxRise);
  return world;
}
