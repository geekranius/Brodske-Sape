// Pravila novih zimskih igara na Papuku, bez Three.js (dijele ih igra i testovi s botom):
//  • bob: vožnja žlijebom, cijela posada skreće zajedno
//  • snowboard: skokovi, okreti i hvatanje daske za bodove
//  • umjetničko klizanje: program od deset figura i ocjene sudaca
//  • hokej: pak, vratari i bot protivnik
import { LED } from './papuk-teren.js';
import { BOB, bobStaza, bobTocka } from './bob-staza.js';

const steg = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ BOB
export const BOB_FIZ = {
  g: 21, // koliko nagib ubrzava (arkadno)
  trenje: 0.3,
  otpor: 0.0062,
  maks: 21,
  brzinaMax: 1.5,
  volan: 13, // koliko posada gura bob u stranu
  zlijeb: 6.5, // okrugli žlijeb vraća bob u sredinu
  zavoj: 0.42, // koliko zavoj baca bob prema van
  prigusi: 2.6,
  rub: 5.5, // struganje uz rub koči (m/s²)
  guranje: 0.55, // svaki pritisak Skoka na startu
  guranja: 6, // najviše pritisaka koji vrijede po psu
  zalet: 3, // koliko sekundi se gura
  posada: 3,
};
export const noviBob = () => ({ s: 0, v: 3.5, u: 0, w: 0, t: 0, struze: false, udarci: 0 });

/** Zajedničko skretanje: prosjek svih, a kad se svi slože, bob sluša još bolje. */
export function skreciZajedno(ulazi) {
  if (!ulazi.length) return 0;
  const p = ulazi.reduce((a, b) => a + b, 0) / ulazi.length;
  const slozni = ulazi.length > 1 && (ulazi.every((u) => u > 0.3) || ulazi.every((u) => u < -0.3));
  return steg(p * (slozni ? 1.25 : 1), -1.25, 1.25);
}

const T = {};
/** Jedan korak boba. volan: -1 desno … 1 lijevo. Vraća true kad je bob u cilju. */
export function korakBoba(b, volan, dt, brzina = 1) {
  const C = BOB_FIZ;
  const q = Math.min(brzina, C.brzinaMax);
  bobTocka(b.s, 0, T);
  const rub = BOB.pol - 0.5;
  b.w += (volan * C.volan - T.k * b.v * b.v * C.zavoj - b.u * C.zlijeb - b.w * C.prigusi) * dt;
  b.u += b.w * dt;
  const prije = b.struze;
  b.struze = Math.abs(b.u) >= rub;
  if (b.struze) {
    b.u = Math.sign(b.u) * rub;
    b.w *= -0.2;
    if (!prije) b.udarci++;
  }
  // brža oprema pomaže koliko i na sanjkama, ali ne više od granice
  const a = C.g * T.nagib * q - C.trenje - C.otpor * b.v * b.v - (b.struze ? C.rub : 0);
  b.v = steg(b.v + a * dt, 3, C.maks * q);
  b.s += b.v * dt;
  b.t += dt;
  return b.s >= bobStaza().duljina - 1.5;
}

// ------------------------------------------------------------------ SNOWBOARD
export const DASKA = { okret: 8.8, odraz: 0.2, naVrijeme: 1.9, bezveze: 0.7, dobro: 0.75, vrijeme: 22 };
/** Okret u zraku. palica: -1 … 1. Bez palice se daska sama poravna, da doskok uspije i početniku. */
export function okretUZraku(kut, palica, dt) {
  if (Math.abs(palica) > 0.2) return kut + palica * DASKA.okret * dt;
  const cilj = Math.round(kut / Math.PI) * Math.PI;
  return kut + steg(cilj - kut, -4.5 * dt, 4.5 * dt);
}
/** Bodovi za jedan skok: { ime, bodovi, ok }. kut u radijanima, hvat = sekunde s držanjem daske. */
export function ocijeniTrik(kut, hvat, vec = []) {
  const pola = Math.round(Math.abs(kut) / Math.PI);
  const ok = Math.abs(Math.abs(kut) - pola * Math.PI) <= DASKA.dobro;
  const stupnjevi = pola * 180;
  const drzi = hvat > 0.35;
  const ime = `${stupnjevi || 'Ravni let'}${stupnjevi ? '°' : ''}${drzi ? ' s hvatom' : ''}`;
  if (!ok) return { ime, bodovi: 0, ok };
  let bodovi = 4 + pola * 7 + (drzi ? 5 : 0);
  if (vec.includes(ime)) bodovi = Math.round(bodovi * 0.6); // isti trik drugi put vrijedi manje
  return { ime, bodovi, ok };
}
/** Za brzu vožnju do cilja ide još najviše 15 bodova. */
export const bodoviVremena = (t) => Math.round(steg((DASKA.vrijeme - t) * 1.2, 0, 15));

// ------------------------------------------------------------------ UMJETNIČKO KLIZANJE
export const PLES = { n: 10, r: 1.9, mirno: 2.4, vrti: 0.8, rok: 6 };
export const FIGURE = {
  luk: { icon: '⛸️', ime: 'Luk', kako: 'Proklizi kroz krug.' },
  skok: { icon: '⬆', ime: 'Skok', kako: 'Skoči u krugu.' },
  pirueta: { icon: '🌀', ime: 'Pirueta', kako: 'Uspori u krugu i zavrti se.' },
};
/** Program: deset figura na ledu, isti za isti seed. Zadnja je pirueta u sredini. */
export function program(seed) {
  const r = rng(seed);
  const out = [];
  let px = LED.x1 + 4;
  let pz = (LED.z1 + LED.z2) / 2;
  const vrste = ['luk', 'skok', 'luk', 'pirueta', 'luk', 'skok', 'pirueta', 'luk', 'skok'];
  for (let i = vrste.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [vrste[i], vrste[j]] = [vrste[j], vrste[i]];
  }
  vrste.push('pirueta');
  for (let i = 0; i < PLES.n; i++) {
    let x = (LED.x1 + LED.x2) / 2;
    let z = (LED.z1 + LED.z2) / 2;
    let k = 0;
    if (i < PLES.n - 1) do {
      x = LED.x1 + 4 + r() * (LED.x2 - LED.x1 - 8);
      z = LED.z1 + 4 + r() * (LED.z2 - LED.z1 - 8);
    } while ((Math.hypot(x - px, z - pz) < 7 || Math.hypot(x - px, z - pz) > 15 || (i === PLES.n - 2 && Math.hypot(x - (LED.x1 + LED.x2) / 2, z - (LED.z1 + LED.z2) / 2) < 7)) && ++k < 80);
    const d = Math.hypot(x - px, z - pz);
    const v = vrste[i];
    out.push({ x, z, v, idealno: 1.1 + d / 8 + (v === 'pirueta' ? 1.6 : v === 'skok' ? 0.3 : 0) });
    px = x;
    pz = z;
  }
  return out;
}
/** Bodovi za figuru (najviše 10): u ritmu puni bodovi, svaka sekunda kašnjenja odnosi dva. */
export function ocjenaFigure(f, t) {
  if (t > f.idealno + PLES.rok) return 0;
  return Math.max(2, Math.round(10 - Math.max(0, t - f.idealno) * 2));
}
/** Pet sudaca: ocjene od 1 do 10 oko istog zbroja. */
export function suci(zbroj) {
  return [0.3, -0.2, 0, 0.2, -0.3].map((d) => Math.round(steg(zbroj / 10 + d, 1, 10) * 10) / 10);
}

// ------------------------------------------------------------------ HOKEJ
export const HOKEJ = {
  trajanje: 75, x: (LED.x1 + LED.x2) / 2, z: (LED.z1 + LED.z2) / 2,
  gol: [LED.x1 + 2.6, LED.x2 - 2.6], // crte gola: plavi brane lijevi, crveni desni
  pola: 2.6, // pola širine gola
  r: 0.3, pas: 0.85, udarac: 16, doseg: 2.4, najvise: 6,
};
export const TIMOVI = [{ ime: 'Plavi', boja: 0x2f7fc1, css: '#6fb6ee' }, { ime: 'Crveni', boja: 0xd0302a, css: '#ff8a80' }];

export class HokejIgra {
  constructor(seed = 1) {
    this.r = rng(seed);
    this.t = HOKEJ.trajanje;
    this.gol = [0, 0];
    this.vratar = [HOKEJ.z, HOKEJ.z];
    this.botovi = [];
    this.pauza = 0;
    this.sredina();
  }
  sredina() {
    this.pak = { x: HOKEJ.x, z: HOKEJ.z + (this.r() - 0.5) * 3, vx: 0, vz: 0 };
  }
  /** Udarac: pak odleti kamo pas gleda, a kad gleda prema golu, malo pomogne u ciljanju. */
  udari(p, ry) {
    const k = this.pak;
    if (Math.hypot(k.x - p.x, k.z - p.z) > HOKEJ.doseg || this.pauza > 0) return false;
    let dx = Math.sin(ry);
    let dz = Math.cos(ry);
    const gx = HOKEJ.gol[1 - p.tim] - k.x;
    const gz = HOKEJ.z + (this.r() - 0.5) * 4.4 - k.z;
    const L = Math.hypot(gx, gz) || 1;
    if ((dx * gx + dz * gz) / L > 0.7) {
      dx = gx / L;
      dz = gz / L;
    }
    k.vx = dx * HOKEJ.udarac;
    k.vz = dz * HOKEJ.udarac;
    return true;
  }
  /** Momčad bez igrača dobije bota. */
  slozi(psi) {
    for (const tim of [0, 1]) {
      const treba = !psi.some((p) => p.tim === tim);
      const i = this.botovi.findIndex((b) => b.tim === tim);
      if (treba && i < 0) this.botovi.push({ tim, bot: true, x: HOKEJ.x + (tim ? 7 : -7), z: HOKEJ.z, vx: 0, vz: 0, ceka: 0 });
      if (!treba && i >= 0) this.botovi.splice(i, 1);
    }
  }
  bot(b, dt) {
    const k = this.pak;
    const gx = HOKEJ.gol[1 - b.tim];
    // stane iza paka, pa ga gura prema golu
    let ax = k.x - gx;
    let az = k.z - HOKEJ.z;
    const L = Math.hypot(ax, az) || 1;
    ax /= L;
    az /= L;
    const iza = (b.x - k.x) * ax + (b.z - k.z) * az > 0.3;
    const cx = k.x + ax * (iza ? 0 : 2);
    const cz = k.z + az * (iza ? 0 : 2) + (iza ? 0 : (b.z > k.z ? 1 : -1) * 1.2);
    const d = Math.hypot(cx - b.x, cz - b.z) || 1;
    const V = 4.6;
    const q = Math.min(1, dt * 2.2);
    b.vx += (((cx - b.x) / d) * V - b.vx) * q;
    b.vz += (((cz - b.z) / d) * V - b.vz) * q;
    b.x = steg(b.x + b.vx * dt, LED.x1 + 0.6, LED.x2 - 0.6);
    b.z = steg(b.z + b.vz * dt, LED.z1 + 0.6, LED.z2 - 0.6);
    b.ceka -= dt;
    if (iza && b.ceka <= 0 && Math.abs(k.x - gx) < 10 && Math.hypot(k.x - b.x, k.z - b.z) < 1.4) {
      b.ceka = 2.5;
      const kut = Math.atan2(gx - k.x, HOKEJ.z + (this.r() - 0.5) * 6 - k.z);
      k.vx = Math.sin(kut) * 11;
      k.vz = Math.cos(kut) * 11;
    }
  }
  /** psi: [{ tim, x, z, vx, vz }]. Vraća 0 ili 1 kad ta momčad zabije, inače null. */
  korak(dt, psi) {
    if (this.t <= 0) return null;
    this.t = Math.max(0, this.t - dt);
    this.slozi(psi);
    if (this.pauza > 0) {
      this.pauza -= dt;
      return null;
    }
    const k = this.pak;
    for (const b of this.botovi) this.bot(b, dt);
    for (const p of [...psi, ...this.botovi]) {
      const dx = k.x - p.x;
      const dz = k.z - p.z;
      const d = Math.hypot(dx, dz) || 0.01;
      const min = HOKEJ.pas + HOKEJ.r;
      if (d >= min) continue;
      const nx = dx / d;
      const nz = dz / d;
      k.x = p.x + nx * min;
      k.z = p.z + nz * min;
      const prema = (p.vx - k.vx) * nx + (p.vz - k.vz) * nz;
      if (prema > 0) {
        k.vx += nx * prema * 1.35 + p.vx * 0.1;
        k.vz += nz * prema * 1.35 + p.vz * 0.1;
      }
    }
    for (const tim of [0, 1]) {
      // vratar prati pak, ali nije prebrz
      const gx = HOKEJ.gol[tim] + (tim ? -0.8 : 0.8);
      const cilj = steg(k.z, HOKEJ.z - 1.6, HOKEJ.z + 1.6);
      this.vratar[tim] += steg(cilj - this.vratar[tim], -1.5 * dt, 1.5 * dt);
      const dx = k.x - gx;
      const dz = k.z - this.vratar[tim];
      const d = Math.hypot(dx, dz) || 0.01;
      if (d < 0.5 + HOKEJ.r) {
        const van = tim ? -1 : 1;
        k.x = gx + van * (0.52 + HOKEJ.r);
        k.vx = van * (4 + this.r() * 3);
        k.vz = (this.r() - 0.5) * 9;
      }
    }
    const v = Math.hypot(k.vx, k.vz);
    if (v > 17) {
      k.vx *= 17 / v;
      k.vz *= 17 / v;
    }
    const f = Math.exp(-0.4 * dt);
    k.vx *= f;
    k.vz *= f;
    const px = k.x;
    k.x += k.vx * dt;
    k.z += k.vz * dt;
    if (Math.abs(k.z - HOKEJ.z) < HOKEJ.pola) {
      for (const tim of [0, 1]) {
        const g = HOKEJ.gol[tim];
        const usao = tim ? px <= g && k.x > g : px >= g && k.x < g;
        const straga = tim ? px > g && k.x <= g : px < g && k.x >= g;
        if (usao) {
          this.gol[1 - tim]++;
          this.pauza = 1.6;
          this.sredina();
          return 1 - tim;
        }
        if (straga) {
          k.x = px;
          k.vx *= -0.6;
        }
      }
    }
    const m = HOKEJ.r + 0.05;
    if (k.x < LED.x1 + m || k.x > LED.x2 - m) {
      k.x = steg(k.x, LED.x1 + m, LED.x2 - m);
      k.vx *= -0.8;
      // iza gola pak ne ostane zapeti: odbije se natrag prema sredini
      if (Math.abs(k.vx) < 2.5) k.vx = k.x < HOKEJ.x ? 2.5 : -2.5;
    }
    if (k.z < LED.z1 + m || k.z > LED.z2 - m) {
      k.z = steg(k.z, LED.z1 + m, LED.z2 - m);
      k.vz *= -0.8;
      if (Math.abs(k.vz) < 1.5) k.vz = k.z < HOKEJ.z ? 1.5 : -1.5;
    }
    return null;
  }
}
