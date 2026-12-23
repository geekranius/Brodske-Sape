// Navigacijska mreža za njušku: put do cilja koji zaobilazi kuće, zidove i drveće,
// ide kroz vrata ograda (ograde se mogu preskočiti, ali to je skuplje) i izbjegava
// plivanje kad postoji most. Mreža se gradi jednom po svijetu, iz istih prepreka
// koje koristi fizika psa.
import { hits } from './physics.js';

const BLOCKED = 255;
const DOG_R = 0.45;
const CLEAR = 0.75; // razmak od zidova i stupova vrata (pas ima ~0.42 m + mjesto za skretanje)
const MAX_EXPANDED = 45000;
const MAX_EXPANDED_BIG = 90000; // velike regije (Dilj) trebaju više koraka

export class NavGrid {
  constructor(world, cell = 1) {
    const b = world.bounds;
    this.world = world;
    this.cell = cell;
    this.minX = b.minX;
    this.minZ = b.minZ;
    this.w = Math.ceil((b.maxX - b.minX) / cell);
    this.h = Math.ceil((b.maxZ - b.minZ) / cell);
    const n = this.w * this.h;
    this.cost = new Uint8Array(n).fill(1);
    this.build();
    // radni nizovi za A* (dijele se među pozivima)
    this.g = new Float32Array(n);
    this.parent = new Int32Array(n);
    this.seen = new Uint32Array(n);
    this.closed = new Uint32Array(n);
    this.stamp = 0;
    this.heap = new Int32Array(n);
    this.heapF = new Float32Array(n);
  }

  idx(ix, iz) {
    return iz * this.w + ix;
  }

  cellOf(x, z) {
    const ix = Math.max(0, Math.min(this.w - 1, Math.floor((x - this.minX) / this.cell)));
    const iz = Math.max(0, Math.min(this.h - 1, Math.floor((z - this.minZ) / this.cell)));
    return [ix, iz];
  }

  center(i) {
    const ix = i % this.w;
    const iz = (i - ix) / this.w;
    return [this.minX + (ix + 0.5) * this.cell, this.minZ + (iz + 0.5) * this.cell];
  }

  // cijena prepreke: ograda i živica se preskaču (skupo), niska klupa se popne, ostalo je zid
  obstacleCost(c) {
    const h = (c.h ?? 6) - (c.base || 0); // na brdu je visina prepreke iznad tla
    if (c.kind === 'fence' || c.kind === 'hedge') return h <= 1.4 ? 30 : BLOCKED;
    if (c.top && h <= 0.75) return 6;
    return BLOCKED;
  }

  build() {
    const { world, cell } = this;
    const water = world.isWater;
    if (water) {
      for (let iz = 0; iz < this.h; iz++) {
        for (let ix = 0; ix < this.w; ix++) {
          const x = this.minX + (ix + 0.5) * cell;
          const z = this.minZ + (iz + 0.5) * cell;
          if (water(x, z)) this.cost[this.idx(ix, iz)] = 4;
        }
      }
    }
    // svijet može reći da su neka mjesta skuplja (Dilj: šuma je skuplja od puteljka)
    if (world.navCost) {
      for (let iz = 0; iz < this.h; iz++) {
        for (let ix = 0; ix < this.w; ix++) {
          const i = this.idx(ix, iz);
          if (this.cost[i] !== 1) continue;
          this.cost[i] = world.navCost(this.minX + (ix + 0.5) * cell, this.minZ + (iz + 0.5) * cell);
        }
      }
    }
    for (const c of world.colliders || []) {
      if (c.dynamic || c.moving) continue;
      const v = this.obstacleCost(c);
      const r = v >= 30 ? CLEAR : DOG_R;
      const [x0, z0] = this.cellOf(c.minX - r, c.minZ - r);
      const [x1, z1] = this.cellOf(c.maxX + r, c.maxZ + r);
      for (let iz = z0; iz <= z1; iz++) {
        for (let ix = x0; ix <= x1; ix++) {
          const x = this.minX + (ix + 0.5) * cell;
          const z = this.minZ + (iz + 0.5) * cell;
          if (!hits(c, x, z, r)) continue;
          const i = this.idx(ix, iz);
          if (v > this.cost[i]) this.cost[i] = v;
        }
      }
    }
    // mjesta na koja se pas penje (rampa i vrh vidikovca): prepreka su samo odozdo
    for (const p of world.navOtvori || []) {
      const [x0, z0] = this.cellOf(p.minX, p.minZ);
      const [x1, z1] = this.cellOf(p.maxX, p.maxZ);
      for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) this.cost[this.idx(ix, iz)] = 2;
    }
  }

  // najbliža prohodna ćelija (pas zna stajati uz zid, gdje je ćelija „zauzeta”)
  nearestOpen(ix, iz, maxR = 4) {
    if (this.cost[this.idx(ix, iz)] !== BLOCKED) return this.idx(ix, iz);
    for (let r = 1; r <= maxR; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const x = ix + dx;
          const z = iz + dz;
          if (x < 0 || z < 0 || x >= this.w || z >= this.h) continue;
          const i = this.idx(x, z);
          if (this.cost[i] !== BLOCKED) return i;
        }
      }
    }
    return -1;
  }

  /**
   * Put od (fx,fz) do (tx,tz): niz točaka [x,z] ili null. `zapreke` su stvari koje sada stoje na putu,
   * a sutra možda ne (vlakić u postaji): { x, z, sx, sz, uz, bok } = sredina, smjer i pola mjera.
   */
  findPath(fx, fz, tx, tz, zapreke = null) {
    if (!zapreke?.length) return this.trazi(fx, fz, tx, tz);
    const prije = [];
    for (const k of zapreke) {
      const r = Math.hypot(k.uz, k.bok);
      if (k.x + r < this.minX || k.z + r < this.minZ || k.x - r > this.minX + this.w * this.cell || k.z - r > this.minZ + this.h * this.cell) continue;
      const [x0, z0] = this.cellOf(k.x - r, k.z - r);
      const [x1, z1] = this.cellOf(k.x + r, k.z + r);
      for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
        const i = this.idx(ix, iz);
        const [cx, cz] = this.center(i);
        const dx = cx - k.x;
        const dz = cz - k.z;
        if (this.cost[i] === BLOCKED || Math.abs(dx * k.sx + dz * k.sz) > k.uz || Math.abs(dx * k.sz - dz * k.sx) > k.bok) continue;
        prije.push([i, this.cost[i]]);
        this.cost[i] = BLOCKED;
      }
    }
    try {
      return this.trazi(fx, fz, tx, tz);
    } finally {
      for (const [i, c] of prije) this.cost[i] = c;
    }
  }

  // A* po mreži
  trazi(fx, fz, tx, tz) {
    const [sx, sz] = this.cellOf(fx, fz);
    const [gx, gz] = this.cellOf(tx, tz);
    const start = this.nearestOpen(sx, sz, 8); // i s vrha vidikovca ili tornja
    const goal = this.nearestOpen(gx, gz, 6);
    if (start < 0 || goal < 0) return null;
    if (start === goal) return [[tx, tz]];
    const W = this.w;
    const goalX = goal % W;
    const goalZ = (goal - goalX) / W;
    this.stamp++;
    if (this.stamp > 4e9) {
      this.seen.fill(0);
      this.closed.fill(0);
      this.stamp = 1;
    }
    const stamp = this.stamp;
    const { cost, g, parent, seen, closed, heap, heapF } = this;
    let size = 0;
    const push = (i, f) => {
      let k = size++;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (heapF[p] <= f) break;
        heap[k] = heap[p];
        heapF[k] = heapF[p];
        k = p;
      }
      heap[k] = i;
      heapF[k] = f;
    };
    const pop = () => {
      const top = heap[0];
      const lastI = heap[--size];
      const lastF = heapF[size];
      let k = 0;
      while (true) {
        let c = 2 * k + 1;
        if (c >= size) break;
        if (c + 1 < size && heapF[c + 1] < heapF[c]) c++;
        if (heapF[c] >= lastF) break;
        heap[k] = heap[c];
        heapF[k] = heapF[c];
        k = c;
      }
      heap[k] = lastI;
      heapF[k] = lastF;
      return top;
    };
    const hfn = (ix, iz) => {
      const dx = Math.abs(ix - goalX);
      const dz = Math.abs(iz - goalZ);
      return dx + dz + (Math.SQRT2 - 2) * Math.min(dx, dz);
    };
    g[start] = 0;
    parent[start] = -1;
    seen[start] = stamp;
    const s0x = start % W;
    push(start, hfn(s0x, (start - s0x) / W));
    let expanded = 0;
    let found = false;
    while (size > 0) {
      const cur = pop();
      if (closed[cur] === stamp) continue;
      closed[cur] = stamp;
      if (cur === goal) {
        found = true;
        break;
      }
      if (++expanded > (this.w * this.h > 60000 ? MAX_EXPANDED_BIG : MAX_EXPANDED)) break;
      const cx = cur % W;
      const cz = (cur - cx) / W;
      const cc = cost[cur];
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const nx = cx + dx;
          const nz = cz + dz;
          if (nx < 0 || nz < 0 || nx >= W || nz >= this.h) continue;
          const ni = nz * W + nx;
          const nc = cost[ni];
          if (nc === BLOCKED || closed[ni] === stamp) continue;
          if (dx && dz && (cost[cz * W + nx] === BLOCKED || cost[nz * W + cx] === BLOCKED)) continue; // bez rezanja kutova
          const step = (dx && dz ? Math.SQRT2 : 1) * (cc + nc) * 0.5;
          const ng = g[cur] + step;
          if (seen[ni] === stamp && ng >= g[ni]) continue;
          seen[ni] = stamp;
          g[ni] = ng;
          parent[ni] = cur;
          push(ni, ng + hfn(nx, nz));
        }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let i = goal; i !== -1; i = parent[i]) cells.push(i);
    cells.reverse();
    const pts = cells.map((i) => this.center(i));
    pts[pts.length - 1] = [tx, tz];
    return this.smooth(pts);
  }

  // je li ravna crta između dvije točke prohodna bez skupih ćelija
  clearLine(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az);
    const n = Math.ceil(d / (this.cell * 0.5));
    for (let k = 1; k < n; k++) {
      const t = k / n;
      const [ix, iz] = this.cellOf(ax + (bx - ax) * t, az + (bz - az) * t);
      if (this.cost[this.idx(ix, iz)] > 4) return false;
    }
    return true;
  }

  // izbaci nepotrebne točke (put ide ravno dok god može)
  smooth(pts) {
    if (pts.length <= 2) return pts;
    const out = [pts[0]];
    let anchor = 0;
    for (let i = 2; i < pts.length; i++) {
      if (!this.clearLine(pts[anchor][0], pts[anchor][1], pts[i][0], pts[i][1])) {
        out.push(pts[i - 1]);
        anchor = i - 1;
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
}

export function pathLength(pts, fx, fz) {
  let len = 0;
  let px = fx;
  let pz = fz;
  for (const [x, z] of pts) {
    len += Math.hypot(x - px, z - pz);
    px = x;
    pz = z;
  }
  return len;
}

/** Točke uzduž puta svakih `every` metara, najviše `maxLen` metara od psa. */
export function samplePath(pts, fx, fz, every = 1.6, maxLen = 30) {
  const out = [];
  let px = fx;
  let pz = fz;
  let carry = every * 0.8;
  let total = 0;
  for (const [x, z] of pts) {
    const seg = Math.hypot(x - px, z - pz);
    let t = carry;
    while (t <= seg && total + t <= maxLen) {
      const k = t / seg;
      out.push([px + (x - px) * k, pz + (z - pz) * k, Math.atan2(x - px, z - pz)]);
      t += every;
    }
    total += seg;
    if (total >= maxLen) break;
    carry = t - seg;
    px = x;
    pz = z;
  }
  return out;
}
