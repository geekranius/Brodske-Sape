// Zagreb: glavni trg otvorenog svijeta. Središte grada po stvarnoj karti (zagreb-karta.js), od Glavnog
// kolodvora do Markova trga i Kaptola. Oblik i visine: zagreb-teren.js, zgrade: zagreb-zgrade.js,
// poznata mjesta: zagreb-mjesta.js, ljudi, psi i tramvaji: zagreb-zivot.js, blagdansko ruho: zagreb-advent.js.
//
// Grad se slaže po komadima od 48 m oko kamere i nikad nije cijeli u memoriji.
import * as THREE from 'three';
import { boxCollider, circleCollider, blockedAt, supportAt, depenetrate, vaultTarget } from './physics.js';
import { NavGrid } from './pathfind.js';
import { ZG_BOUNDS, ZG_MREZA, zgTlo, zgRub, kvartAt, PRUGE, odCrte } from './zagreb-teren.js';
import { KOMAD, ZG_UNI, zgradeKomada, geoZgrada, materijalZgrada, geoTla, materijalTla } from './zagreb-zgrade.js';
import { ZG_ZONES, ZG_SPAWN, STANDOVI_ZG } from './zagreb-sadrzaj.js';
import { dodajMjesta } from './zagreb-mjesta.js';
import { dodajAdvent } from './zagreb-advent.js';
import { dodajZivot } from './zagreb-zivot.js';
import { spojiNepomicno, spojiPoMaterijalu } from './spoji.js';

const CELIJA = 16;
const KVALITETA = {
  ultra: { vidik: 330, magla: [120, 330] },
  high: { vidik: 270, magla: [90, 270] },
  medium: { vidik: 190, magla: [60, 190] },
  low: { vidik: 135, magla: [38, 135] },
};
const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });

export function createZagrebWorld(scene) {
  const root = new THREE.Group();
  root.name = 'zagrebWorld';
  scene.add(root);
  const colliders = []; // samo ono što se mijenja; stalni sudari su u mreži celija
  const updaters = [];
  const gy = zgTlo;

  // ---------------------------------------------------------------- sudari u mreži od 16 m
  const mreza = new Map();
  const kljuc = (i, j) => i * 4096 + j;
  function stalniSudar(c) {
    for (let j = Math.floor(c.minZ / CELIJA); j <= Math.floor(c.maxZ / CELIJA); j++) for (let i = Math.floor(c.minX / CELIJA); i <= Math.floor(c.maxX / CELIJA); i++) {
      const k = kljuc(i, j);
      if (!mreza.has(k)) mreza.set(k, []);
      mreza.get(k).push(c);
    }
    return c;
  }
  const skup = new Set();
  function kolideriOko(x, z, r = 6) {
    skup.clear();
    for (let j = Math.floor((z - r) / CELIJA); j <= Math.floor((z + r) / CELIJA); j++) for (let i = Math.floor((x - r) / CELIJA); i <= Math.floor((x + r) / CELIJA); i++) {
      const l = mreza.get(kljuc(i, j));
      if (l) for (const c of l) skup.add(c);
    }
    return [...colliders, ...skup];
  }
  const oko = (x, z, r, fn) => {
    for (let j = Math.floor((z - r) / CELIJA); j <= Math.floor((z + r) / CELIJA); j++) for (let i = Math.floor((x - r) / CELIJA); i <= Math.floor((x + r) / CELIJA); i++) {
      const l = mreza.get(kljuc(i, j));
      if (l && fn(l)) return true;
    }
    return false;
  };
  const zidovi = [];
  const ograde = [];
  for (const [ax, az, bx, bz, v] of zgRub()) {
    const L = Math.hypot(bx - ax, bz - az);
    const nx = (bz - az) / L;
    const nz = -(bx - ax) / L;
    const D = 1.2;
    const mx = (ax + bx) / 2 + (nx * D) / 2;
    const mz = (az + bz) / 2 + (nz * D) / 2;
    const y = Math.max(gy(ax, az), gy(bx, bz), gy(mx, mz));
    stalniSudar(Object.assign(boxCollider(mx, mz, L + 0.1, D, Math.atan2(-(bz - az), bx - ax), y + (v ? 3 : 7), { kind: v === 2 ? 'rub' : '' }), { base: y - 3 }));
    if (v === 1) zidovi.push([ax, az, bx, bz]);
    if (v === 2) ograde.push([ax, az, bx, bz]);
  }

  // ---------------------------------------------------------------- alat za gradnju mjesta
  const boje = new Map();
  const boja = (h) => boje.get(h) || boje.set(h, lam(h)).get(h);
  const G = {
    root, updaters, gy, lam, colliders,
    oko: (x, z, r) => kolideriOko(x, z, r),
    box(x, z, w, d, ry = 0, h = 4, opts = {}) {
      const base = opts.base ?? gy(x, z);
      return stalniSudar(Object.assign(boxCollider(x, z, w, d, ry, base + h, opts), { base: base - 1 }));
    },
    krug(x, z, r, h = 4, opts = {}) {
      const base = opts.base ?? gy(x, z);
      return stalniSudar(Object.assign(circleCollider(x, z, r, base + h, opts), { base: base - 1 }));
    },
    dio(g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      const o = new THREE.Mesh(geo, m.isMaterial ? m : boja(m));
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz);
      o.castShadow = true;
      o.receiveShadow = true;
      g.add(o);
      return o;
    },
    /** Mjesto koje se sagradi tek kad mu se kamera približi. gradi(g) puni grupu u lokalnim koordinatama. */
    mjesto(x, z, r, gradi, { ry = 0, y = gy(x, z), doseg = 400, spoji = true, update = null, blagdan = false } = {}) {
      const m = { x, z, y, r, ry, gradi, doseg, spoji, update, blagdan, g: null };
      mjesta.push(m);
      return m;
    },
  };
  const mjesta = [];
  function sagradi(m) {
    const g = new THREE.Group();
    g.position.set(m.x, m.y, m.z);
    g.rotation.y = m.ry;
    g.userData.razmakIgnore = true;
    m.g = g;
    m.gradi(g);
    if (m.spoji) {
      spojiNepomicno(g);
      spojiPoMaterijalu(g);
    }
    root.add(g);
    g.updateMatrixWorld(true);
  }
  const poznata = dodajMjesta(G);
  const advent = dodajAdvent(G);
  advent.okitiStabla(poznata.stabla);
  const zivot = dodajZivot(G);
  for (const [x, z] of advent.stolici) zivot.skupina(x, z, x, z, 3, 1.05);
  for (const s of Object.values(STANDOVI_ZG)) zivot.skupina(s.x + Math.sin(s.ry) * 4.4, s.z + Math.cos(s.ry) * 4.4, s.x, s.z, 4, 1.35);
  zivot.skupina(42, 141, 38.2, 147.5, 9, 2.6);
  zivot.skupina(31.6, 150, 38.2, 147.5, 7, 2);
  zivot.skupina(-22, -1.5, -27, -9, 6, 1.8);

  // zidovi gdje prolaz između kuća nije otvoren
  G.mjesto(0, 0, 500, (g) => {
    g.position.y = 0;
    const kamen = lam(0xa79c8a);
    for (const [ax, az, bx, bz] of zidovi) {
      const L = Math.hypot(bx - ax, bz - az);
      const y = Math.min(gy(ax, az), gy(bx, bz));
      G.dio(g, new THREE.BoxGeometry(L + 0.2, 3.4, 0.35), kamen, (ax + bx) / 2, y + 1.2, (az + bz) / 2, 0, Math.atan2(-(bz - az), bx - ax));
    }
    // kraj karte: niska drvena ograda i jelke, a iza njih se grad gubi u snježnoj magli
    const drvo = lam(0x8a5f3a);
    const jela = lam(0x2f6a42);
    for (const [ax, az, bx, bz] of ograde) {
      const L = Math.hypot(bx - ax, bz - az);
      const n = Math.max(1, Math.round(L / 3));
      const ry = Math.atan2(-(bz - az), bx - ax);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        const x = ax + (bx - ax) * u;
        const z = az + (bz - az) * u;
        const y = gy(x, z);
        for (const h of [0.45, 0.85]) G.dio(g, new THREE.BoxGeometry(L / n, 0.13, 0.07), drvo, x, y + h, z, 0, ry);
        G.dio(g, new THREE.BoxGeometry(0.14, 1.1, 0.14), drvo, x, y + 0.5, z, 0, ry);
        if (i % 2 === 0) for (const [r, h, o] of [[1.1, 1.7, 1.2], [0.75, 1.5, 2.2]]) G.dio(g, new THREE.ConeGeometry(r, h, 6, 1, true), jela, x + ((bz - az) / L) * 1.6, y + o, z - ((bx - ax) / L) * 1.6);
      }
    }
  });

  // ---------------------------------------------------------------- komadi zgrada i tla
  const IX0 = Math.floor((ZG_BOUNDS.minX - 24) / KOMAD);
  const IX1 = Math.floor((ZG_BOUNDS.maxX + 24) / KOMAD);
  const IZ0 = Math.floor((ZG_BOUNDS.minZ - 24) / KOMAD);
  const IZ1 = Math.floor((ZG_BOUNDS.maxZ + 24) / KOMAD);
  const komadi = new Map();
  const matZ = materijalZgrada();
  const matT = materijalTla();
  const POLJA = KOMAD / ZG_MREZA.korak;
  function ucitaj(kx, kz) {
    const K = { x: (kx + 0.5) * KOMAD, z: (kz + 0.5) * KOMAD, m: [] };
    const i0 = Math.round((kx * KOMAD - ZG_MREZA.x0) / ZG_MREZA.korak);
    const j0 = Math.round((kz * KOMAD - ZG_MREZA.z0) / ZG_MREZA.korak);
    const tlo = new THREE.Mesh(geoTla(i0, j0, POLJA, POLJA), matT);
    tlo.name = 'ground';
    tlo.receiveShadow = true;
    K.m.push(tlo);
    const g = geoZgrada(zgradeKomada(kx, kz));
    if (g) {
      const z = new THREE.Mesh(g, matZ);
      z.name = 'zgrade';
      z.castShadow = z.receiveShadow = true;
      K.m.push(z);
    }
    for (const m of K.m) {
      m.userData.razmakIgnore = true;
      m.matrixAutoUpdate = false;
      root.add(m);
    }
    komadi.set(kljuc(kx, kz), K);
  }
  function makniKomad(k, K) {
    for (const m of K.m) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    komadi.delete(k);
  }

  let kvaliteta = '';
  let zadnje = null;
  const red = [];
  function prijeCrtanja(camera, gfx = 'high') {
    const Q = KVALITETA[gfx] || KVALITETA.high;
    const cx = camera.position.x;
    const cz = camera.position.z;
    if (gfx !== kvaliteta) {
      kvaliteta = gfx;
      zadnje = null;
      [world.fog.near, world.fog.far] = Q.magla;
      const f = scene.fog;
      if (f) [f.near, f.far] = Q.magla;
    }
    const skok = !zadnje || Math.hypot(cx - zadnje[0], cz - zadnje[1]) > 60;
    if (skok || Math.hypot(cx - zadnje[0], cz - zadnje[1]) > 10) {
      zadnje = [cx, cz];
      red.length = 0;
      const P = KOMAD * 0.72;
      for (let kz = IZ0; kz <= IZ1; kz++) for (let kx = IX0; kx <= IX1; kx++) {
        const d = Math.hypot((kx + 0.5) * KOMAD - cx, (kz + 0.5) * KOMAD - cz) - P;
        const ima = komadi.has(kljuc(kx, kz));
        if (!ima && d < Q.vidik) red.push([kx, kz, d]);
        else if (ima && d > Q.vidik + 40) makniKomad(kljuc(kx, kz), komadi.get(kljuc(kx, kz)));
      }
      red.sort((a, b) => b[2] - a[2]);
    }
    if (red.length) {
      const t0 = performance.now();
      do ucitaj(...red.pop());
      while (red.length && (skok || performance.now() - t0 < 3.5));
    }
    let gradim = skok ? 1e4 : 1; // najviše jedno novo mjesto po slici
    for (const m of mjesta) {
      const d = Math.hypot(m.x - cx, m.z - cz) - m.r;
      const vidi = d < Math.min(m.doseg, Q.vidik) && (!m.blagdan || world.blagdan);
      if (vidi && !m.g && gradim) {
        gradim--;
        sagradi(m);
      }
      if (m.g) m.g.visible = vidi;
    }
    zivot.prijeCrtanja(camera, gfx);
  }

  // ---------------------------------------------------------------- put za njušku
  let nav = null;
  function navProzor(x, z) {
    if (nav && nav.n === colliders.length && Math.abs(x - nav.cx) < 45 && Math.abs(z - nav.cz) < 45) return nav.g;
    const R = 130;
    const b = { minX: Math.max(ZG_BOUNDS.minX, x - R), maxX: Math.min(ZG_BOUNDS.maxX, x + R), minZ: Math.max(ZG_BOUNDS.minZ, z - R), maxZ: Math.min(ZG_BOUNDS.maxZ, z + R) };
    nav = { cx: x, cz: z, n: colliders.length, g: new NavGrid({ bounds: b, isWater: () => false, colliders: kolideriOko(x, z, R) }) };
    return nav.g;
  }

  // ---------------------------------------------------------------- karta za prozor
  const map = { bg: '#c6beb0', rub: { ...ZG_BOUNDS } };
  function docrtaj() {
    if (map.slika || map.trazi || typeof Image === 'undefined') return false;
    map.trazi = true;
    const im = new Image();
    im.onload = () => {
      map.slika = im;
    };
    im.src = '/slike/zagreb-karta.png';
    return true;
  }
  map.docrtaj = () => {
    docrtaj();
    return !map.slika;
  };

  const zonaPoId = Object.fromEntries(ZG_ZONES.map((z) => [z.id, z]));
  const DOSEG = 4;
  const world = {
    id: 'zagreb',
    hilly: true,
    strmo: true,
    root,
    colliders,
    kolideriOko,
    stalniSudar,
    isBlocked(x, z, r = 0.42, footY = 0, ignore = null) {
      let c = blockedAt(colliders, x, z, r, footY, ignore);
      if (!c) oko(x, z, r, (l) => (c = blockedAt(l, x, z, r, footY, ignore)));
      return c;
    },
    supportAt(x, z, footY, r = 0.42) {
      let h = supportAt(colliders, x, z, footY, r);
      oko(x, z, r, (l) => {
        h = Math.max(h, supportAt(l, x, z, footY, r));
      });
      return h;
    },
    depenetrate: (x, z, r = 0.42, footY = 0, ignore = null) => depenetrate(kolideriOko(x, z, DOSEG), x, z, r, footY, ignore),
    vaultTarget: (x, z, dx, dz, r, footY, maxRise) => vaultTarget(kolideriOko(x, z, DOSEG), x, z, dx, dz, r, footY, maxRise),
    navProzor,
    roads: [],
    groundHeight: gy,
    isWater: () => false,
    zoneAt: (x, z) => zonaPoId[`zg_${kvartAt(x, z)}`] || zonaPoId.zg_donji,
    predjelAt: kvartAt, // kvart za glazbu i zvukove
    naPruzi: (x, z) => odCrte(PRUGE.ilica, x, z) < 2 || odCrte(PRUGE.zrinjevac, x, z) < 2,
    zones: ZG_ZONES,
    update(dt, t) {
      docrtaj();
      root.userData.blagdan = world.blagdan;
      ZG_UNI.uZgVrijeme.value = t % 600;
      ZG_UNI.uZgNoc.value = world.noc;
      ZG_UNI.uZgBlagdan.value = world.blagdan ? 1 : 0;
      for (const m of mjesta) if (m.update && m.g?.visible) m.update(dt, t, m.g);
      for (const fn of updaters) fn(dt, t);
    },
    updaters,
    prijeCrtanja,
    napusti() {
      for (const [k, K] of komadi) makniKomad(k, K);
      zadnje = null;
    },
    mjesto: G.mjesto,
    poznata,
    advent,
    zivot,
    spawn: ZG_SPAWN,
    bounds: { ...ZG_BOUNDS },
    fog: { color: 0xd3dde6, near: 90, far: 270 },
    map,
    name: 'Zagreb',
    noc: 0,
    blagdan: true,
    stanje: () => ({ komada: komadi.size, mjesta: mjesta.filter((m) => m.g).length }),
    /** Za testove: sagradi sva mjesta. */
    izgradiSve() {
      for (const m of mjesta) if (!m.g) sagradi(m);
    },
  };
  poznata.noc = () => world.noc;
  world.lampe = poznata.lampe;
  return world;
}
