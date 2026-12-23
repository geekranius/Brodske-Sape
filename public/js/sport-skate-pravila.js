// Skateboarding: zapis za odabir sporta, oblik parka i pametni botovi (bez Three.js).
// Park je u lokalnim koordinatama oko sredine svojeg prostora: x lijevo-desno, z naprijed-natrag, y od betona.
import { PROSTOR, SPORT_Y } from './divljina-krajevi.js';
import { umBota } from './sport-logika.js';
import { statiSporta } from './trikovi.js';
import { FIZ, Voznja, kut } from './daska-fizika.js';

const P = PROSTOR.skate;
export const TRAJANJE = 120; // sekundi
export const ZVJEZDICE = [3000, 15000, 40000]; // sam: toliko bodova za 1, 2 i 3 zvjezdice
export const SKATE = {
  id: 'skate', name: 'Skateboarding', icon: '🛹', prostor: 'skate',
  opis: 'Rampe, ograde i trikovi! Spajaj poteze u kombinacije i skupi najviše bodova.',
  kako: ['[Skok] na rubu rampe diže najviše. U zraku [1] okreće dasku, a držanje [2] je hvat.', '[3] uz ogradu kliže po njoj. [4] nakon doskoka drži ravnotežu i spaja kombinaciju.', 'Lijevo i desno vrte psa. Kad se napuni ⭐, u zraku pritisni [5]!'],
  prijava: { x: P.x, z: P.z - 27 },
  ekipe: 0, po: { min: 2, max: 4, zadano: 4 }, sam: true,
  statsi: { okretnost: 3, skok: 3, brzina: 2, izdrzljivost: 1, taktika: 1 },
  jed: 'bodova',
};

// ------------------------------------------------------------------ oblik parka
export const RUB = { x: 30, z: 22, polaX: 18, polaZ: 14, r: 3, sir: 2.82, pod: 1.4 };
export const VIS_RUBA = RUB.r - Math.sqrt(RUB.r ** 2 - RUB.sir ** 2);
export const KUTIJA = { x: 2.5, z: 3, vis: 1.1, rampa: 3.5 };
export const HRBAT = { x: 14, z1: -14, z2: -5, pol: 3, vis: 1.5 };
export const BINA = { x0: -24, x1: -20, x2: -14, z1: -16, z2: -8, vis: 1.2, stube: 2.4 };
const luk = (d) => { const u = Math.min(RUB.sir, d); return RUB.r - Math.sqrt(RUB.r * RUB.r - u * u); };

/** Visina parka iznad ravnog betona. */
export function visinaParka(x, z) {
  const ax = Math.abs(x);
  let h = 0;
  const dx = ax - (RUB.x - RUB.sir);
  if (dx > 0 && Math.abs(z) < RUB.polaX && ax < RUB.x + RUB.pod) h = luk(dx);
  const dz = z - (RUB.z - RUB.sir);
  if (dz > 0 && ax < RUB.polaZ && z < RUB.z + RUB.pod) h = Math.max(h, luk(dz));
  if (Math.abs(z) < KUTIJA.z) {
    const t = (KUTIJA.x + KUTIJA.rampa - ax) / KUTIJA.rampa;
    if (t > 0) h = Math.max(h, KUTIJA.vis * Math.min(1, t) ** 1.3);
  }
  if (z > HRBAT.z1 && z < HRBAT.z2) {
    const t = (HRBAT.pol - Math.abs(x - HRBAT.x)) / HRBAT.pol;
    if (t > 0) h = Math.max(h, HRBAT.vis * t ** 1.6);
  }
  if (z > BINA.z1 && z < BINA.z2 && x > BINA.x0 && x < BINA.x2) h = Math.max(h, BINA.vis * Math.min(1, (x - BINA.x0) / (BINA.x1 - BINA.x0)));
  return h;
}
const vr = VIS_RUBA + 0.06;
export const SINE = [
  { a: [-14, 8, 0.6], b: [-4, 8, 0.6], vrsta: 'cijev' },
  { a: [4, 12, 0.55], b: [14, 12, 0.55], vrsta: 'kutija' },
  { a: [-7, -14, 0.6], b: [5, -14, 0.6], vrsta: 'trupac' },
  { a: [-15, -9.4, BINA.vis + 0.6], b: [-9.6, -9.4, 0.6], vrsta: 'cijev' }, // rukohvat niz stube
  // rub svake velike rampe
  { a: [-RUB.x, -17.5, vr], b: [-RUB.x, 17.5, vr], vrsta: 'rub' },
  { a: [RUB.x, -17.5, vr], b: [RUB.x, 17.5, vr], vrsta: 'rub' },
  { a: [-13.5, RUB.z, vr], b: [13.5, RUB.z, vr], vrsta: 'rub' },
];
export const SLOVA_PARKA = [{ x: -28.8, z: 5, y: 3.7 }, { x: 0, z: 0, y: 3 }, { x: -11.8, z: -11.5, y: 2 }, { x: 5, z: 20.8, y: 3.7 }];
export const SKATE_PARK = {
  vrsta: 'beton', visina: visinaParka, sine: SINE, slova: SLOVA_PARKA,
  granice: { x1: -31.2, x2: 31.2, z1: -20, z2: 23.2 },
  rubovi(x, z) {
    if (Math.abs(x) > RUB.x - 0.9 && Math.abs(z) < RUB.polaX) return [Math.sign(x), 0];
    return z > RUB.z - 0.9 && Math.abs(x) < RUB.polaZ ? [0, 1] : null;
  },
  prijelazi: [
    { id: 'kutija', ime: 'Preko kutije', b: 400, preko: (ox, oz, x, z) => Math.min(ox, x) < -KUTIJA.x + 0.4 && Math.max(ox, x) > KUTIJA.x - 0.4 && Math.abs(oz) < KUTIJA.z && Math.abs(z) < KUTIJA.z + 1.5 },
    { id: 'hrbat', ime: 'Preko hrpta', b: 300, preko: (ox, oz, x) => (ox - HRBAT.x) * (x - HRBAT.x) < 0 && Math.abs(ox - HRBAT.x) < 1.2 && Math.abs(x - HRBAT.x) > 1.6 && oz > HRBAT.z1 && oz < HRBAT.z2 },
    { id: 'stube', ime: 'Preko stuba', b: 500, preko: (ox, oz, x) => ox < BINA.x2 + 0.6 && ox > BINA.x1 && x > BINA.x2 + BINA.stube && oz > BINA.z1 && oz < BINA.z2 },
  ],
  start: { x: 0, z: -17.5, h: 0 },
};
/** Tlo parka u svijetu, za psa koji hoda (0 izvan parka). */
export function skateTlo(wx, wz) {
  const x = wx - P.x;
  const z = wz - P.z;
  return Math.abs(x) > 32 || Math.abs(z) > 24 ? 0 : visinaParka(x, z);
}
export const uSvijetParka = (x, z, y, van = {}) => {
  van.x = P.x + x;
  van.z = P.z + z;
  van.y = SPORT_Y + y;
  van.h = 0;
  return van;
};

// ------------------------------------------------------------------ mjesta na startu i kraj
export const startNa = (i, n) => ({ x: (i - (n - 1) / 2) * 4, z: -17.5, h: 0 });
export const zvjezdiceZa = (b) => ZVJEZDICE.filter((q) => b >= q).length;
/** [[id, bodovi], …] → isti popis od najboljeg. */
export const poredaj = (l) => [...l].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));

// ------------------------------------------------------------------ bot
// kuda bot vozi: točke redom, od rampe do rampe
const LINIJE = [[-29, 4], [-9, 3], [0, 0], [29, 0], [24, -9.5], [14, -9.5], [5, -10], [-9, 6], [0, 21.5], [12, 11], [29, 6], [6, 1], [0, 1], [-29, -3], [-27, -12], [-17, -12], [-8, -12], [8, 4], [3, 21.5]];
const SMJEROVI = [[0, 0], [-1, 0], [1, 0], [0, 1], [0, -1]];

/** Bot vozi istu dasku i istu fiziku kao igrač; težina mu mijenja točnost i hrabrost. */
export class BotSkate {
  constructor({ s, tezina = 1, r = Math.random, start }) {
    this.v = new Voznja(SKATE_PARK, { ...start, stati: statiSporta(s) });
    this.um = umBota(tezina);
    this.r = r;
    this.i = Math.floor(r() * LINIJE.length);
    this.cekaj = 0;
    this.odT = 0;
  }
  korak(dt) {
    const { v, um, r } = this;
    let ix = 0;
    const nj = v.sina || v.balans;
    if (nj) {
      ix = Math.max(-1, Math.min(1, -(nj.b + nj.w * 0.4) * 3 * (0.35 + um * 0.65)));
      // slabiji bot prije siđe jer ga dulji balans sruši
      if (v.balans && v.balans.t > 0.2 + um * 2.4) v.potez(4);
    } else if (v.na === 'tlo') {
      const [cx, cz] = LINIJE[this.i];
      const d = Math.hypot(cx - v.x, cz - v.z);
      this.odT += dt;
      if (d < 3 || this.odT > 7) {
        this.i = (this.i + 1) % LINIJE.length;
        this.odT = 0;
      }
      ix = Math.max(-1, Math.min(1, -kut(Math.atan2(cx - v.x, cz - v.z) - v.h) * 2.2));
      this.skociAt = (this.skociAt ?? 0) - dt;
      if (v.vyTla > 1.4 || (this.skociAt <= 0 && this.prilika())) {
        if (r() < um * 14 * dt || v.vyTla <= 1.4) v.skoci();
        this.skociAt = 0.7;
      }
      this.odluka = null;
    } else if (v.na === 'zrak') this.uZraku(dt);
    v.korak(dt, { ix: v.na === 'zrak' ? this.vrti || 0 : ix, iz: 0.8 });
    v.dogadaji.length = 0;
  }
  /** Ograda je blizu i pas vozi uz nju. */
  prilika() {
    const { v } = this;
    return SINE.some((s) => {
      const lx = s.b[0] - s.a[0];
      const lz = s.b[1] - s.a[1];
      const L = Math.hypot(lx, lz);
      const px = v.x + Math.sin(v.h) * v.v * 0.35;
      const pz = v.z + Math.cos(v.h) * v.v * 0.35;
      const t = ((px - s.a[0]) * lx + (pz - s.a[1]) * lz) / (L * L);
      return s.vrsta !== 'rub' && t > 0 && t < 0.7 && Math.abs(((px - s.a[0]) * lz - (pz - s.a[1]) * lx) / L) < 0.9 && Math.abs(Math.sin(v.h) * lx + Math.cos(v.h) * lz) / L > 0.7;
    });
  }
  uZraku() {
    const { v, um, r } = this;
    const y = v.y - v.T.visina(v.x, v.z);
    const ostalo = (v.vy + Math.sqrt(Math.max(0, v.vy * v.vy + 2 * FIZ.g * y))) / FIZ.g;
    if (!this.odluka) {
      this.odluka = { n: 0, bez: r() > um * 1.25, vrti: ostalo > 0.95 && r() < um * 0.6 ? (r() < 0.5 ? -1 : 1) : 0 };
      if (r() < um && (v.vy < 3.5 || this.prilika())) v.potez(3, ...SMJEROVI[Math.floor(r() * 5)]);
    }
    const o = this.odluka;
    const cilj = o.vrti * Math.PI;
    this.vrti = o.vrti && Math.abs(v.rot) < Math.abs(cilj) - 0.35 ? o.vrti : 0;
    if (!v.trik && !o.bez && o.n < Math.round(um * 3) && ostalo > 0.62 && r() < 0.05 + um * 0.2) {
      o.n++;
      const m = v.b.spreman && ostalo > 1.1 ? 5 : ostalo > 0.7 && r() < 0.4 ? 2 : 1;
      const s = SMJEROVI[Math.floor(r() * 5)];
      v.potez(m, ...s);
    }
    if (v.trik?.tipka === 2 && ostalo < 0.2) v.pusti(2);
    if (ostalo < 0.2 && !o.bez && r() < (um - 0.3) * 0.4) v.potez(4);
  }
}
