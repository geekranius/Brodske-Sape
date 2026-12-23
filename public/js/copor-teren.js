// Veće gradilište čopora: pojas od 8 m uz jednu stranu gradilišta, ili tlo u razmaku između dva
// susjedna gradilišta istog čopora. Čista geometrija, bez Three.js: ista je u igri i kod domaćina.
//
// Pojas je „komad” s vlastitom oznakom 100 + 4 × gradilište + strana i mrežom polja kao i svako
// gradilište (cz * 16 + cx), samo što se gradi na dijelu polja (vidi uKomadu).
import { PARCELE, PARCELA, CELL, visinaParcele, osnovaVrha, putUdaljenost, MREZA } from './divljina-teren.js';
import { prugaUdaljenost } from './vlak-pruga.js';
import { otvoriTlo } from './tlo-parcele.js';

export const STRANE = [
  { id: 0, ime: 'sjever', dx: 0, dz: -1 },
  { id: 1, ime: 'istok', dx: 1, dz: 0 },
  { id: 2, ime: 'jug', dx: 0, dz: 1 },
  { id: 3, ime: 'zapad', dx: -1, dz: 0 },
];
export const POJAS = 4; // polja u dubinu (8 m)
export const STRMO = 1.6; // m: na veću razliku visine pojas ne ide
export const NAJVECI_RAZMAK = 8; // m između gradilišta koja su „jedno do drugog”
const NAJMANJE_ZAJEDNO = 8; // m zajedničke stranice
const KOMAD_OD = 100;

export const oznakaKomada = (plot, strana) => KOMAD_OD + plot * 4 + strana;
export function izKomada(id) {
  const n = id - KOMAD_OD;
  return Number.isInteger(n) && n >= 0 && n < PARCELE.length * 4 ? { plot: Math.floor(n / 4), strana: n % 4 } : null;
}

const cache = new Map();
/** Opis komada: { id, plot, strana, dub, od, do, x0, z0, x, z, w, d, susjed }. dub i od–do su u poljima. */
export function komad(id, susjed = null) {
  const k = izKomada(id);
  if (!k) return null;
  const kljuc = `${id}:${susjed ?? ''}`;
  if (cache.has(kljuc)) return cache.get(kljuc);
  const p = PARCELE[k.plot];
  const s = STRANE[k.strana];
  let dub = POJAS;
  let od = 0;
  let doo = PARCELA.cells;
  if (susjed != null) {
    const v = razmak(k.plot, susjed);
    if (!v || v.strana !== k.strana) return null;
    ({ dub, od, do: doo } = v);
  }
  const duz = PARCELA.size;
  const x0 = s.dx > 0 ? p.x0 + duz : s.dx < 0 ? p.x0 - dub * CELL : p.x0;
  const z0 = s.dz > 0 ? p.z0 + duz : s.dz < 0 ? p.z0 - dub * CELL : p.z0;
  const w = s.dx ? dub * CELL : (doo - od) * CELL;
  const d = s.dz ? dub * CELL : (doo - od) * CELL;
  const kx = s.dx ? x0 : x0 + od * CELL;
  const kz = s.dz ? z0 : z0 + od * CELL;
  const out = { id, ...k, susjed, dub, od, do: doo, x0, z0, kx, kz, w, d, x: kx + w / 2, z: kz + d / 2 };
  cache.set(kljuc, out);
  return out;
}
/** Pripada li polje c tom komadu? */
export function uKomadu(k, c) {
  if (!k || !Number.isInteger(c) || c < 0 || c >= PARCELA.cells ** 2) return false;
  const cx = c % PARCELA.cells;
  const cz = Math.floor(c / PARCELA.cells);
  const [dub, duz] = STRANE[k.strana].dx ? [cx, cz] : [cz, cx];
  return dub < k.dub && duz >= k.od && duz < k.do;
}

/** Kako su dva gradilišta susjedna: { strana (od a prema b), dub, od, do } ili null. */
export function razmak(a, b) {
  const A = PARCELE[a];
  const B = PARCELE[b];
  if (!A || !B || a === b) return null;
  const gx = Math.abs(A.x - B.x) - PARCELA.size;
  const gz = Math.abs(A.z - B.z) - PARCELA.size;
  const uz = (g, drugo) => g > 0 && g <= NAJVECI_RAZMAK && -drugo >= NAJMANJE_ZAJEDNO;
  if (uz(gx, gz)) {
    const od = Math.max(0, (B.z0 - A.z0) / CELL);
    return { strana: B.x > A.x ? 1 : 3, dub: gx / CELL, od, do: Math.min(PARCELA.cells, (B.z0 - A.z0) / CELL + PARCELA.cells) };
  }
  if (uz(gz, gx)) {
    const od = Math.max(0, (B.x0 - A.x0) / CELL);
    return { strana: B.z > A.z ? 2 : 0, dub: gz / CELL, od, do: Math.min(PARCELA.cells, (B.x0 - A.x0) / CELL + PARCELA.cells) };
  }
  return null;
}

const sijeku = (a, b) => a.kx < b.kx + b.w && a.kx + a.w > b.kx && a.kz < b.kz + b.d && a.kz + a.d > b.kz;
const kaoKutija = (p) => ({ kx: p.x0, kz: p.z0, w: PARCELA.size, d: PARCELA.size });
export const vrh = (v) => Math.round((v + MREZA.size / 2) / CELL);

const zemljiste = new Map();
/** Zašto se tu ne može graditi bez obzira na čopore: 'put' | 'pruga' | 'voda' | 'strmo' | 'susjed' | null. */
export function zaprekaZemlje(id, susjed = null) {
  const k = komad(id, susjed);
  if (!k) return 'susjed';
  const kljuc = `${id}:${susjed ?? ''}`;
  if (zemljiste.has(kljuc)) return zemljiste.get(kljuc);
  const h = visinaParcele(PARCELE[k.plot]);
  const h2 = susjed == null ? h : visinaParcele(PARCELE[susjed]);
  let r = PARCELE.some((p) => sijeku(k, kaoKutija(p))) ? 'susjed' : null;
  for (let x = k.kx; !r && x <= k.kx + k.w; x += CELL) {
    for (let z = k.kz; !r && z <= k.kz + k.d; z += CELL) {
      const y = osnovaVrha(vrh(x), vrh(z));
      if (putUdaljenost(x, z) < 1.8) r = 'put';
      else if (prugaUdaljenost(x, z) < 4) r = 'pruga';
      else if (y < 0.4) r = 'voda';
      else if (Math.min(Math.abs(y - h), Math.abs(y - h2)) > STRMO || Math.abs(h - h2) > 2 * STRMO) r = 'strmo';
    }
  }
  zemljiste.set(kljuc, r);
  return r;
}
/** Sijeku li se dva komada (npr. pojasevi dva čopora u kutu). */
export const komadiSeSijeku = (a, b) => !!a && !!b && sijeku(a, b);

/** Visina vrha (ix, iz) mreže u komadu: ravno kao gradilište, a između dva gradilišta blagi prijelaz. */
export function visinaKomada(k, x, z) {
  const h = visinaParcele(PARCELE[k.plot]);
  if (k.susjed == null) return h;
  const s = STRANE[k.strana];
  const p = PARCELE[k.plot];
  const rub = s.dx > 0 ? x - (p.x0 + PARCELA.size) : s.dx < 0 ? p.x0 - x : s.dz > 0 ? z - (p.z0 + PARCELA.size) : p.z0 - z;
  return h + (visinaParcele(PARCELE[k.susjed]) - h) * Math.max(0, Math.min(1, rub / (k.dub * CELL)));
}
/** Najviše tlo u polju sa središtem (x, z) na komadu k. */
export const visinaPolja = (k, x, z) => Math.max(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => visinaKomada(k, x + a, z + b)));

/**
 * Gradilište (k = null) ili komad za provjeru oslonca (oslonac.js), na zajedničkoj mreži polja: zid
 * na rubu jednoga nosi krov koji se nastavlja na drugome. st = { dijelovi, tlo, baze, voda }, a t je
 * već otvoreno tlo ako ga pozivatelj ima.
 */
export function mjestoOslonca(id, k, st, t = undefined) {
  const p = k || PARCELE[id];
  const m = { dijelovi: st.dijelovi, ox: Math.round(p.x0 / CELL), oz: Math.round(p.z0 / CELL) };
  if (!k) return { ...m, oy: visinaParcele(p), t: t !== undefined ? t : st.tlo ? otvoriTlo(st) : null };
  return { ...m, visina: (c) => visinaPolja(k, k.x0 + (c % PARCELA.cells) * CELL + CELL / 2, k.z0 + Math.floor(c / PARCELA.cells) * CELL + CELL / 2) };
}
