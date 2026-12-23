// Zemlja u kockama na jednoj parceli: mreža za crtanje, voda u rupama i sudari sa stranicama.
// Pravila kopanja su u tlo-parcele.js, a svijet (divljina-svijet.js) ovo stavlja umjesto ravnog tla.
import * as THREE from 'three';
import { DNO, S, STUPACA, VODA_ISPOD, podStupca, puna, stropStupca, stupac, suplje } from './tlo-parcele.js';

const TRAVA_RUB = 0.16; // travnati rub na vrhu nasute kocke
const zemlja = new THREE.Color(0x8a6a45);
const zemlja2 = new THREE.Color(0x7a5a39);
const kamen = new THREE.Color(0x857c70);
const kamen2 = new THREE.Color(0x746c62);
const c = new THREE.Color();

/** Boja slojeva: do 4 m dubine je zemlja, ispod kamen; susjedne kocke se malo razlikuju. */
function sloj(y, par) {
  if (y < -4) return par ? kamen : kamen2;
  return par ? zemlja : zemlja2;
}

/**
 * Mreža parcele p (ravno tlo na visini y0) sa stupcima h. trava(x, z, out) = boja netaknutog tla.
 * Vidljive su samo gornje plohe i stranice između stupaca različite visine, a u udubinama i tunelima
 * i njihovo dno i strop.
 */
export function zemljaGeo(p, y0, h, trava) {
  const pos = [];
  const nor = [];
  const col = [];
  const idx = [];
  const cetiri = (a, n, boje) => {
    const k = pos.length / 3;
    for (let q = 0; q < 4; q++) {
      pos.push(a[q][0], a[q][1], a[q][2]);
      nor.push(n[0], n[1], n[2]);
      col.push(boje[q][0], boje[q][1], boje[q][2]);
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  // boje travnjaka u kutovima stupaca
  const W = S + 1;
  const boje = new Array(W * W);
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) boje[z * W + x] = trava(p.x0 + x, p.z0 + z, c).toArray();
  const visina = (x, z) => (x < 0 || z < 0 || x >= S || z >= S ? 0 : h[z * S + x]);
  // sjena u kutu: dno rupe uz stijenku je tamnije, pa se dubina vidi i bez pravih sjena
  const mrak = (n, a, b, d) => 1 - 0.13 * ((a > n) + (b > n) + (d > n));
  const puta = (b, k) => [b[0] * k, b[1] * k, b[2] * k];
  for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
    const n = h[z * S + x];
    const X = p.x0 + x;
    const Z = p.z0 + z;
    const y = y0 + n;
    const kut = [
      mrak(n, visina(x - 1, z), visina(x, z - 1), visina(x - 1, z - 1)),
      mrak(n, visina(x - 1, z), visina(x, z + 1), visina(x - 1, z + 1)),
      mrak(n, visina(x + 1, z), visina(x, z + 1), visina(x + 1, z + 1)),
      mrak(n, visina(x + 1, z), visina(x, z - 1), visina(x + 1, z - 1)),
    ];
    let b;
    if (n >= 0) {
      const sv = n === 0 ? 1 : (x + z + n) % 2 ? 1.03 : 0.96; // nasute kocke se jedva razlikuju, da se broje
      b = [boje[z * W + x], boje[(z + 1) * W + x], boje[(z + 1) * W + x + 1], boje[z * W + x + 1]].map((q, i) => puta(q, kut[i] * sv));
    } else {
      const s = sloj(n, (x + z) % 2).toArray();
      b = kut.map((k) => puta(s, k));
    }
    cetiri([[X, y, Z], [X, y, Z + 1], [X + 1, y, Z + 1], [X + 1, y, Z]], [0, 1, 0], b);
    // stranice prema nižim susjedima; uz rub parcele i one prema višem tlu izvana
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const m = visina(x + dx, z + dz);
      const j = stupac(x + dx, z + dz);
      if (suplje(h, z * S + x) || (j >= 0 && suplje(h, j))) {
        nizovi(n, (q) => puna(h, z * S + x, q) && !puna(h, j, q), (od, doo) => stranica(X, Z, dx, dz, od, doo, n > 0 && doo === n, x + z));
        if (j < 0) nizovi(0, (q) => !puna(h, z * S + x, q), (od, doo) => stranica(X + dx, Z + dz, -dx, -dz, od, doo, false, x + z));
      } else if (m < n) stranica(X, Z, dx, dz, m, n, n > 0, x + z);
      else if (j < 0 && m > n) stranica(X + dx, Z + dz, -dx, -dz, n, m, false, x + z);
    }
    if (suplje(h, z * S + x)) unutra(x, z, X, Z, n);
  }
  /** Uzastopne kocke od dna do `vrh` za koje vrijedi uvjet, kao rasponi [od, do). */
  function nizovi(vrh, uvjet, crtaj) {
    let od = null;
    for (let q = DNO; q <= vrh; q++) {
      const da = q < vrh && uvjet(q);
      if (da && od == null) od = q;
      else if (!da && od != null) {
        crtaj(od, q);
        od = null;
      }
    }
  }
  /** Dno i strop šupljina u stupcu: tamniji su, jer do njih ne dolazi nebo. */
  function unutra(x, z, X, Z, n) {
    const i = z * S + x;
    for (let q = DNO; q < n; q++) {
      if (puna(h, i, q)) continue;
      if (puna(h, i, q - 1)) {
        const b = puta(sloj(q - 1, (x + z) % 2).toArray(), 0.72);
        const y = y0 + q;
        cetiri([[X, y, Z], [X, y, Z + 1], [X + 1, y, Z + 1], [X + 1, y, Z]], [0, 1, 0], [b, b, b, b]);
      }
      if (puna(h, i, q + 1)) {
        const b = puta(sloj(q + 1, (x + z) % 2).toArray(), 0.55);
        const y = y0 + q + 1;
        cetiri([[X, y, Z], [X + 1, y, Z], [X + 1, y, Z + 1], [X, y, Z + 1]], [0, -1, 0], [b, b, b, b]);
      }
    }
  }
  function stranica(X, Z, dx, dz, od, doo, travnata, par) {
    // dva donja kuta u smjeru kazaljke gledano izvana
    const a = dx ? [X + (dx > 0 ? 1 : 0), Z + (dx > 0 ? 1 : 0)] : [X + (dz > 0 ? 0 : 1), Z + (dz > 0 ? 1 : 0)];
    const b = dx ? [a[0], Z + (dx > 0 ? 0 : 1)] : [X + (dz > 0 ? 1 : 0), a[1]];
    const sv = dx ? 0.9 : 0.8; // istok i zapad malo svjetliji od sjevera i juga
    const traka = (y1, y2, boja, k1, k2) => cetiri(
      [[a[0], y0 + y1, a[1]], [b[0], y0 + y1, b[1]], [b[0], y0 + y2, b[1]], [a[0], y0 + y2, a[1]]],
      [dx, 0, dz], [puta(boja, k1), puta(boja, k1), puta(boja, k2), puta(boja, k2)],
    );
    for (let y = od; y < doo; y++) {
      const boja = sloj(y, (par + y) & 1).toArray();
      const dolje = sv * (y === od ? 0.72 : 0.9); // uz dno i na spoju kocaka je tamnije
      if (travnata && y === doo - 1) {
        traka(y, y + 1 - TRAVA_RUB, boja, dolje, sv);
        traka(y + 1 - TRAVA_RUB, y + 1, trava(X + 0.5, Z + 0.5, c).toArray(), sv * 0.95, sv);
      } else traka(y, y + 1, boja, dolje, sv);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

/** Površina vode u iskopanim rupama (mokro = razlijVodu), ili null. */
export function vodaGeo(p, y0, mokro) {
  const pos = [];
  const idx = [];
  const y = y0 - VODA_ISPOD;
  for (let i = 0; i < STUPACA; i++) {
    if (!mokro[i]) continue;
    const X = p.x0 + (i % S);
    const Z = p.z0 + Math.floor(i / S);
    const k = pos.length / 3;
    pos.push(X, y, Z, X, y, Z + 1, X + 1, y, Z + 1, X + 1, y, Z);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Sudari stupaca: pas ne prolazi kroz zemlju, a na vrh stane kao na kocku. Isti predmet ostaje
 * za isti stupac i kad mu se visina promijeni.
 */
export class ZemljaSudari {
  constructor(p, y0) {
    this.p = p;
    this.y0 = y0;
    this.kol = new Map();
    this.h = null;
    this.mokro = null;
  }
  /** Kutija za stupac ili za njegov dio iznad šupljine (dio = 1, 2 …; tada ima i donju plohu). */
  kutija(x, z, dio) {
    const k = ((z + 1) * (S + 2) + x + 1) * 16 + dio;
    let q = this.kol.get(k);
    if (!q) {
      const cx = this.p.x0 + x + 0.5;
      const cz = this.p.z0 + z + 0.5;
      // izd: koliko sekundi sjena treba da se probije
      q = { type: 'box', cx, cz, hw: 0.5, hd: 0.5, cos: 1, sin: 0, h: 0, top: true, kind: 'zemlja', izd: 8, minX: cx - 0.5, maxX: cx + 0.5, minZ: cz - 0.5, maxZ: cz + 0.5 };
      this.kol.set(k, q);
    }
    return q;
  }
  stupac(x, z, out) {
    const { h, y0 } = this;
    const i = stupac(x, z);
    const dodaj = (dio, od, doo) => {
      const q = this.kutija(x, z, dio);
      q.h = y0 + doo;
      q.top = i < 0 || !this.mokro[i]; // u vodi pas pliva, ne stoji na dnu
      q.base = dio ? y0 + od : q.h - 1;
      q.under = dio ? y0 + od : undefined; // pas prolazi ispod kad mu glava stane
      out.push(q);
    };
    if (i < 0 || !suplje(h, i)) {
      dodaj(0, 0, i < 0 ? 0 : h[i]);
      return;
    }
    let y = DNO;
    while (puna(h, i, y)) y++;
    dodaj(0, 0, y);
    for (let dio = 1; y < h[i]; dio++) {
      while (!puna(h, i, y)) y++;
      const od = y;
      while (puna(h, i, y)) y++;
      dodaj(dio, od, y);
    }
  }
  /** Tlo pod šapama i strop nad glavom na (x, z), u svjetskim visinama; izvan parcele null. */
  pod(x, z, footY) {
    const i = stupac(Math.floor(x - this.p.x0), Math.floor(z - this.p.z0));
    return i < 0 ? null : this.y0 + podStupca(this.h, i, footY - this.y0);
  }
  strop(x, z, footY, r) {
    const [lx, lz, y] = [x - this.p.x0, z - this.p.z0, footY - this.y0];
    let s = Infinity;
    for (let b = Math.floor(lz - r); b <= Math.floor(lz + r); b++) {
      for (let a = Math.floor(lx - r); a <= Math.floor(lx + r); a++) {
        const i = stupac(a, b);
        // stupac koji je stijenka uz psa nije strop
        if (i >= 0 && podStupca(this.h, i, y) <= y + 0.35) s = Math.min(s, stropStupca(this.h, i, y));
      }
    }
    return this.y0 + s;
  }
  /** Je li točka u zemlji (kamera)? */
  uZemlji(x, y, z) {
    return puna(this.h, stupac(Math.floor(x - this.p.x0), Math.floor(z - this.p.z0)), Math.floor(y - this.y0));
  }
  /** Stupci koje dodiruje krug oko (x, z). */
  oko(x, z, r, out = []) {
    const { p } = this;
    const lx = x - p.x0;
    const lz = z - p.z0;
    if (lx < -r || lz < -r || lx > S + r || lz > S + r) return out;
    // rub parcele je zid samo za onoga tko je u rupi
    const m = lx >= 0 && lz >= 0 && lx < S && lz < S ? 1 : 0;
    for (let b = Math.max(-m, Math.floor(lz - r)); b <= Math.min(S - 1 + m, Math.floor(lz + r)); b++) {
      for (let a = Math.max(-m, Math.floor(lx - r)); a <= Math.min(S - 1 + m, Math.floor(lx + r)); a++) this.stupac(a, b, out);
    }
    return out;
  }
}
