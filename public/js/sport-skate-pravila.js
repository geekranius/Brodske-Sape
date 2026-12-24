// Skateboarding: zapis za odabir sporta, oblik parka i pametni botovi (bez Three.js).
// Park je u lokalnim koordinatama oko sredine svojeg prostora: x lijevo-desno, z naprijed-natrag, y od betona.
import { PROSTOR, SPORT_Y } from './divljina-krajevi.js';
import { umBota } from './sport-logika.js';
import { statiSporta } from './trikovi.js';
import { Voznja, kut } from './daska-fizika.js';

const P = PROSTOR.skate;
export const TRAJANJE = 120; // sekundi
export const ZVJEZDICE = [3000, 15000, 40000]; // sam: toliko bodova za 1, 2 i 3 zvjezdice
export const SKATE = {
  id: 'skate', name: 'Skateboarding', icon: '🛹', prostor: 'skate',
  opis: 'Rampe, ograde i trikovi! Spajaj poteze u kombinacije i skupi najviše bodova.',
  kako: ['Okret daske i Hvat: pritisni dok voziš, pas sam skoči. Na rampi leti više, pa stane više trikova.', 'Klizanje: vozi prema ogradi i pritisni. Balans odmah nakon doskoka spaja trikove u kombinaciju.', 'Kad se napuni ⭐, pritisni Posebni! Lijevo i desno u zraku vrte psa.'],
  prijava: { x: P.x, z: P.z - 41.5 },
  ekipe: 0, po: { min: 2, max: 4, zadano: 4 }, sam: true,
  statsi: { okretnost: 3, skok: 3, brzina: 2, izdrzljivost: 1, taktika: 1 },
  jed: 'bodova',
};

// ------------------------------------------------------------------ oblik parka
// Svaka rampa je jedan zapis: pravokutnik, visina h(x, z) unutar njega i podjela mreže (nx × nz).
// Isti zapis čitaju vožnja, hodanje i crtanje, pa se ono što se vidi i ono po čemu pas ide ne mogu razići.
export const RUB = { x: 48, z: 38, polaX: 28, polaZ: 22, r: 3.4, sir: 3.2, pod: 1.6 };
export const VIS_RUBA = RUB.r - Math.sqrt(RUB.r ** 2 - RUB.sir ** 2);
export const KUTIJA = { x: 5, z: 3, vis: 1.5, rampa: 4.2 }; // ravno ispred starta, vozi se naprijed-natrag
export const STOL = { x: -16, z: 20, polaX: 2.6, polaZ: 5, vis: 2, rampa: 5 }; // veliki skok, lijevo-desno
export const HRBAT = { x: 21, z1: -21, z2: -9, pol: 3.6, vis: 1.8 };
export const BINA = { x0: -38, x1: -33, x2: -25, z1: -23, z2: -12, vis: 1.4, stube: 2.8 };
export const VALOVI = { x1: 12, x2: 36, z1: 15, z2: 21, vis: 0.8, n: 4 };
export const VULKAN = { x: 33, z: 3, r: 5, vrh: 1.1, vis: 1.8 };
const luk = (d) => { const u = Math.max(0, Math.min(RUB.sir, d)); return RUB.r - Math.sqrt(RUB.r * RUB.r - u * u); };
/** Rampa od 0 do 1: dolje blago, gore strmije. */
const uspon = (t, e = 1.6) => Math.max(0, Math.min(1, t)) ** e;
const SLOJ = [0x9fb4c8, 0x8fa8c0];
const VRH_RUBA = 0x6f7f90;
const rubna = (id, x1, x2, z1, z2, h, pod, uz) => ({
  id, x1, x2, z1, z2, h, bok: 0x4f6b8a, ...(uz === 'x' ? { nx: 15, nz: 14 } : { nx: 11, nz: 15 }), boja: (i, j) => (pod(i, j) ? VRH_RUBA : SLOJ[(uz === 'x' ? i : j) % 2]),
});
const vanX = RUB.x + RUB.pod;
const vanZ = RUB.z + RUB.pod;
export const OBLICI = [
  rubna('lijevo', -vanX, -RUB.x + RUB.sir, -RUB.polaX, RUB.polaX, (x) => luk(-x - RUB.x + RUB.sir), (i) => i < 5, 'x'),
  rubna('desno', RUB.x - RUB.sir, vanX, -RUB.polaX, RUB.polaX, (x) => luk(x - RUB.x + RUB.sir), (i) => i >= 10, 'x'),
  rubna('kraj', -RUB.polaZ, RUB.polaZ, RUB.z - RUB.sir, vanZ, (x, z) => luk(z - RUB.z + RUB.sir), (i, j) => j >= 10, 'z'),
  {
    id: 'kutija', x1: -KUTIJA.x, x2: KUTIJA.x, z1: -KUTIJA.z - KUTIJA.rampa, z2: KUTIJA.z + KUTIJA.rampa, nx: 2, nz: 24, bok: 0xc46a2a,
    h: (x, z) => KUTIJA.vis * uspon((KUTIJA.z + KUTIJA.rampa - Math.abs(z)) / KUTIJA.rampa), boja: (i, j) => (j > 6 && j < 17 ? 0xffd08a : j % 2 ? 0xf0a35a : 0xf5b876),
  },
  {
    id: 'stol', x1: STOL.x - STOL.polaX - STOL.rampa, x2: STOL.x + STOL.polaX + STOL.rampa, z1: STOL.z - STOL.polaZ, z2: STOL.z + STOL.polaZ, nx: 28, nz: 2, bok: 0x8a3a52,
    h: (x) => STOL.vis * uspon((STOL.polaX + STOL.rampa - Math.abs(x - STOL.x)) / STOL.rampa), boja: (i) => (i > 8 && i < 19 ? 0xf7b3c2 : i % 2 ? 0xe0788f : 0xe98ca0),
  },
  {
    id: 'hrbat', x1: HRBAT.x - HRBAT.pol, x2: HRBAT.x + HRBAT.pol, z1: HRBAT.z1, z2: HRBAT.z2, nx: 20, nz: 2, bok: 0x3f7f4a,
    h: (x) => HRBAT.vis * uspon((HRBAT.pol - Math.abs(x - HRBAT.x)) / HRBAT.pol), boja: (i) => (i % 2 ? 0x8ccf8a : 0x79bd78),
  },
  {
    id: 'bina', x1: BINA.x0, x2: BINA.x2, z1: BINA.z1, z2: BINA.z2, nx: 13, nz: 3, bok: 0x7a5a94,
    h: (x) => BINA.vis * Math.min(1, (x - BINA.x0) / (BINA.x1 - BINA.x0)), boja: (i, j) => (i < 5 ? (i % 2 ? 0xb79ad0 : 0xa988c6) : (i + j) % 2 ? 0xcdb8e0 : 0xbfa6d6),
  },
  {
    id: 'valovi', x1: VALOVI.x1, x2: VALOVI.x2, z1: VALOVI.z1, z2: VALOVI.z2, nx: 64, nz: 1, bok: 0x2f7f8a,
    h: (x) => (VALOVI.vis / 2) * (1 - Math.cos((2 * Math.PI * VALOVI.n * (x - VALOVI.x1)) / (VALOVI.x2 - VALOVI.x1))), boja: (i) => ((i >> 2) % 2 ? 0x6cc6cf : 0x82d6dc),
  },
  {
    id: 'vulkan', krug: true, x1: VULKAN.x - VULKAN.r, x2: VULKAN.x + VULKAN.r, z1: VULKAN.z - VULKAN.r, z2: VULKAN.z + VULKAN.r, nx: 12, nz: 24, bok: 0,
    h: (x, z) => VULKAN.vis * uspon((VULKAN.r - Math.hypot(x - VULKAN.x, z - VULKAN.z)) / (VULKAN.r - VULKAN.vrh)), boja: (i, j) => (i < 3 ? 0xffe27a : (i + j) % 2 ? 0xf2a03c : 0xf7b45a),
  },
];

/** Visina parka iznad ravnog betona. */
export function visinaParka(x, z) {
  let h = 0;
  for (const o of OBLICI) if (x >= o.x1 && x <= o.x2 && z >= o.z1 && z <= o.z2) h = Math.max(h, o.h(x, z));
  return h;
}
const vr = VIS_RUBA + 0.06;
export const SINE = [
  // prve dvije ograde su odmah kraj starta
  { a: [-10, -26, 0.6], b: [-10, -14, 0.6], vrsta: 'cijev' },
  { a: [10, -26, 0.55], b: [10, -14, 0.55], vrsta: 'kutija' },
  { a: [3.6, -3, KUTIJA.vis + 0.5], b: [3.6, 3, KUTIJA.vis + 0.5], vrsta: 'cijev' }, // na kutiji
  { a: [-38, 4, 0.6], b: [-22, 4, 0.6], vrsta: 'cijev' },
  { a: [10, 9.5, 0.6], b: [24, 9.5, 0.6], vrsta: 'trupac' },
  { a: [6, 28, 0.55], b: [24, 28, 0.55], vrsta: 'kutija' },
  { a: [BINA.x2 - 1, -13.6, BINA.vis + 0.6], b: [BINA.x2 + 5, -13.6, 0.6], vrsta: 'cijev' }, // rukohvat niz stube
  // rub svake velike rampe
  { a: [-RUB.x, -RUB.polaX + 0.5, vr], b: [-RUB.x, RUB.polaX - 0.5, vr], vrsta: 'rub' },
  { a: [RUB.x, -RUB.polaX + 0.5, vr], b: [RUB.x, RUB.polaX - 0.5, vr], vrsta: 'rub' },
  { a: [-RUB.polaZ + 0.5, RUB.z, vr], b: [RUB.polaZ - 0.5, RUB.z, vr], vrsta: 'rub' },
];
export const SLOVA_PARKA = [{ x: -RUB.x + 1.2, z: 6, y: VIS_RUBA + 1.5 }, { x: 0, z: 0, y: KUTIJA.vis + 1.9 }, { x: BINA.x2 + 2, z: -17.5, y: 2.2 }, { x: 5, z: RUB.z - 1.2, y: VIS_RUBA + 1.5 }];
const uz = (o, x, z) => x > o.x1 && x < o.x2 && z > o.z1 && z < o.z2;
const OBLIK = Object.fromEntries(OBLICI.map((o) => [o.id, o]));
export const PRED = -36; // ulaz i niska ograda
export const SKATE_PARK = {
  vrsta: 'beton', visina: visinaParka, sine: SINE, slova: SLOVA_PARKA,
  granice: { x1: -RUB.x - 1.3, x2: RUB.x + 1.3, z1: PRED + 0.6, z2: RUB.z + 1.3 },
  rubovi(x, z) {
    if (Math.abs(x) > RUB.x - 0.9 && Math.abs(z) < RUB.polaX) return [Math.sign(x), 0];
    return z > RUB.z - 0.9 && Math.abs(x) < RUB.polaZ ? [0, 1] : null;
  },
  prijelazi: [
    { id: 'kutija', ime: 'Preko kutije', b: 400, preko: (ox, oz, x, z) => oz * z < 0 && Math.min(Math.abs(oz), Math.abs(z)) > KUTIJA.z - 0.6 && Math.abs(ox) < KUTIJA.x + 0.5 && Math.abs(x) < KUTIJA.x + 1.5 },
    { id: 'stol', ime: 'Preko velikog stola', b: 700, preko: (ox, oz, x, z) => (ox - STOL.x) * (x - STOL.x) < 0 && Math.min(Math.abs(ox - STOL.x), Math.abs(x - STOL.x)) > STOL.polaX - 0.6 && Math.abs(oz - STOL.z) < STOL.polaZ + 0.5 && Math.abs(z - STOL.z) < STOL.polaZ + 1.5 },
    { id: 'hrbat', ime: 'Preko hrpta', b: 300, preko: (ox, oz, x) => (ox - HRBAT.x) * (x - HRBAT.x) < 0 && Math.abs(ox - HRBAT.x) < 1.2 && Math.abs(x - HRBAT.x) > 1.6 && oz > HRBAT.z1 && oz < HRBAT.z2 },
    { id: 'stube', ime: 'Preko stuba', b: 500, preko: (ox, oz, x) => ox < BINA.x2 + 0.6 && ox > BINA.x1 && x > BINA.x2 + BINA.stube && oz > BINA.z1 && oz < BINA.z2 },
    { id: 'vulkan', ime: 'Preko vulkana', b: 500, preko: (ox, oz, x, z) => uz(OBLIK.vulkan, ox, oz) && (ox - VULKAN.x) * (x - VULKAN.x) + (oz - VULKAN.z) * (z - VULKAN.z) < 0 && Math.hypot(x - ox, z - oz) > 3 },
  ],
  start: { x: 0, z: -33, h: 0 },
};
/** Tlo parka u svijetu, za psa koji hoda (0 izvan parka). */
export function skateTlo(wx, wz) {
  const x = wx - P.x;
  const z = wz - P.z;
  return Math.abs(x) > vanX || Math.abs(z) > vanZ ? 0 : visinaParka(x, z);
}
export const uSvijetParka = (x, z, y, van = {}) => {
  van.x = P.x + x;
  van.z = P.z + z;
  van.y = SPORT_Y + y;
  van.h = 0;
  return van;
};

// ------------------------------------------------------------------ mjesta na startu i kraj
export const startNa = (i, n) => ({ x: (i - (n - 1) / 2) * 4, z: -33, h: 0 });
export const zvjezdiceZa = (b) => ZVJEZDICE.filter((q) => b >= q).length;
/** [[id, bodovi], …] → isti popis od najboljeg. */
export const poredaj = (l) => [...l].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));

// ------------------------------------------------------------------ bot
// kuda bot vozi: točke redom, od rampe do rampe
const LINIJE = [[-3, -12], [0, 0], [0, 12], [2, 37], [8, 28], [26, 28], [47, 20], [36, 18], [12, 18], [-4, 20], [-28, 20], [-47, 14], [-38, 4], [-20, 4], [-10, -8], [-10, -28], [-30, -30], [-42, -17], [-28, -17], [-14, -17], [10, -28], [10, -10], [21, -15], [47, -15], [33, 3], [22, 9.5], [8, 9.5], [-8, 30], [-6, 37], [-2, 12], [-2, -12], [12, -15], [30, -15], [47, -4]];
const SMJEROVI = [[0, 0], [-1, 0], [1, 0], [0, 1], [0, -1]];

/** Zabavna pravila (sport-varijante.js) kao promjena parka. */
export const pravilaParka = (varijanta) => (varijanta === 'mjesec' ? { teza: 0.55 } : varijanta === 'zvijezde' ? { zvijezda: 4 } : {});

/** Bot vozi istu dasku i istu fiziku kao igrač; težina mu mijenja točnost i hrabrost. */
export class BotSkate {
  constructor({ s, tezina = 1, r = Math.random, start, varijanta = '' }) {
    this.v = new Voznja({ ...SKATE_PARK, ...pravilaParka(varijanta) }, { ...start, stati: statiSporta(s) });
    this.um = [0.14, 0.38, 0.88][tezina] ?? umBota(tezina);
    this.r = r;
    this.i = Math.floor(r() * LINIJE.length);
    this.cekaj = 0;
    this.odT = 0;
  }
  /** Drugi igrač preuzima bota (ili bot igrača) usred vožnje: nastavi ondje gdje je bio, a ne sa starta. */
  nastavi({ x, z, y, h = 0, v = 6 }) {
    const q = this.v;
    [q.x, q.z] = q.uGranice(x, z);
    const tlo = q.T.visina(q.x, q.z);
    Object.assign(q, { h, v, y: Math.max(tlo, y) });
    if (q.y - tlo > 0.3) Object.assign(q, { na: 'zrak', vx: Math.sin(h) * v, vz: Math.cos(h) * v }); // u skoku: doleti do tla
    const daleko = ([a, b]) => Math.hypot(a - q.x, b - q.z);
    this.i = LINIJE.reduce((naj, t, i) => (daleko(t) < daleko(LINIJE[naj]) ? i : naj), 0);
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
    const ostalo = (v.vy + Math.sqrt(Math.max(0, v.vy * v.vy + 2 * v.teza * y))) / v.teza;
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
