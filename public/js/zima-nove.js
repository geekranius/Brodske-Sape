// Pravila novih zimskih igara na Papuku, bez Three.js (dijele ih igra i testovi s botom):
//  • bob: vožnja žlijebom, cijela posada skreće zajedno
//  • snowboard: skokovi, okreti i hvatanje daske za bodove
//  • umjetničko klizanje: pet poteza na tipkama, deset nizova i ocjene sudaca
//  • hokej: pas nosi pak, oduzima, dodaje i puca, vratari brane, botovi popune momčadi
import { LED } from './papuk-teren.js';
import { BOB, bobStaza, bobTocka } from './bob-staza.js';

const steg = (v, a, b) => Math.max(a, Math.min(b, v));
export function rng(seed) {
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
// Pas kliže od kruga do kruga. U krugu se pokaže niz poteza, a igrač ih redom odsvira na tipkama 1–5.
export const PLES = {
  n: 10, r: 2.6, rok: 6, // rok: sekundi nakon idealnog vremena, poslije toga figura propada
  greska: 2, // toliko bodova odnosi krivi potez
  niz: 3, // od treće čiste figure zaredom publika daje bod više
};
/** Potezi na tipkama 1–5; pokret = kretnja psa u pokreti.js. */
export const POTEZI = [
  { id: 'lasta', icon: '🕊️', ime: 'Lasta', pokret: 'ledlasta' },
  { id: 'pirueta', icon: '🌀', ime: 'Pirueta', pokret: 'ledpirueta' },
  { id: 'aksel', icon: '💫', ime: 'Aksel', pokret: 'ledaksel' },
  { id: 'salto', icon: '🤸', ime: 'Salto', pokret: 'ledsalto' },
  { id: 'pahulja', icon: '❄️', ime: 'Pahulja', pokret: 'ledpahulja' },
];
export const NIZOVI = [
  { ime: 'Labuđi okret', niz: [0, 1] },
  { ime: 'Leteći start', niz: [0, 2] },
  { ime: 'Snježni vrtlog', niz: [1, 4] },
  { ime: 'Kometa', niz: [0, 2, 1] },
  { ime: 'Zimska zvijezda', niz: [2, 4, 1] },
  { ime: 'Vatromet', niz: [3, 1, 2] },
  { ime: 'Dvostruki aksel', niz: [0, 2, 2] },
  { ime: 'Sjeverno svjetlo', niz: [0, 1, 2, 4] },
  { ime: 'Vihor', niz: [1, 2, 3, 1] },
  { ime: 'Veliko finale', niz: [0, 2, 1, 3, 4] },
];
/** Program: deset figura na ledu, isti za isti seed. Zadnja je veliko finale u sredini. */
export function program(seed) {
  const r = rng(seed);
  const out = [];
  const cx = (LED.x1 + LED.x2) / 2;
  const cz = (LED.z1 + LED.z2) / 2;
  let px = LED.x1 + 12;
  let pz = LED.z1 + 3;
  const vrste = NIZOVI.slice(0, -1);
  for (let i = vrste.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [vrste[i], vrste[j]] = [vrste[j], vrste[i]];
  }
  // počinje kratkim nizom, da igrač stigne naučiti gumbe
  const k = vrste.findIndex((v) => v.niz.length === 2);
  [vrste[0], vrste[k]] = [vrste[k], vrste[0]];
  vrste.push(NIZOVI.at(-1));
  for (let i = 0; i < PLES.n; i++) {
    let x = cx;
    let z = cz;
    let n = 0;
    if (i < PLES.n - 1) do {
      x = LED.x1 + 4 + r() * (LED.x2 - LED.x1 - 8);
      z = LED.z1 + 4 + r() * (LED.z2 - LED.z1 - 8);
    } while ((Math.hypot(x - px, z - pz) < 8 || Math.hypot(x - px, z - pz) > 17 || (i === PLES.n - 2 && Math.hypot(x - cx, z - cz) < 8)) && ++n < 80);
    const v = vrste[i];
    out.push({ x, z, ime: v.ime, niz: v.niz, idealno: 1.4 + Math.hypot(x - px, z - pz) / 7 + v.niz.length * 0.6 });
    px = x;
    pz = z;
  }
  return out;
}
/** Bodovi za figuru (najviše 10): svaka sekunda kašnjenja i svaki krivi potez odnose dva. */
export function ocjenaFigure(f, t, greske = 0) {
  if (t > f.idealno + PLES.rok) return 0;
  return Math.max(2, Math.round(10 - Math.max(0, t - f.idealno) * 2 - greske * PLES.greska));
}
/** Nastup jednog psa: gdje je u programu, koji potez slijedi i koliko ima bodova. */
export class Nastup {
  constructor(figure) {
    Object.assign(this, { figure, fi: 0, ft: 0, ki: 0, greske: 0, u: false, uT: 0, bodovi: 0, cisto: 0, stil: null, zadnji: -1 });
  }
  get f() {
    return this.figure[this.fi] || null;
  }
  /** Potez koji sada treba stisnuti, ili −1 dok pas nije u krugu. */
  get treba() {
    return this.u && this.f ? this.f.niz[this.ki] : -1;
  }
  /** Vraća što se dogodilo: tocno, krivo, gotovo (cijeli niz), stil (slobodan potez za bod) ili slobodno. */
  pritisni(i) {
    const f = this.f;
    if (!f) return { vrsta: 'slobodno' };
    if (!this.u) {
      // na putu do kruga: jedan slobodan potez po figuri, svaki put drugi, nosi bod za stil
      const novo = this.stil !== this.fi && i !== this.zadnji;
      if (!novo) return { vrsta: 'slobodno' };
      this.stil = this.fi;
      this.zadnji = i;
      this.bodovi++;
      return { vrsta: 'stil' };
    }
    if (f.niz[this.ki] !== i) {
      // pritisak u trenutku ulaska u krug još pripada putu
      if (this.uT < 0.35 && !this.ki) return { vrsta: 'slobodno' };
      this.greske++;
      return { vrsta: 'krivo' };
    }
    this.ki++;
    if (this.ki < f.niz.length) return { vrsta: 'tocno' };
    const b = ocjenaFigure(f, this.ft, this.greske);
    this.cisto = this.greske ? 0 : this.cisto + 1;
    const publika = this.cisto >= PLES.niz ? 1 : 0;
    this.bodovi += b + publika;
    this.dalje();
    return { vrsta: 'gotovo', f, b, publika };
  }
  dalje() {
    Object.assign(this, { fi: this.fi + 1, ft: 0, ki: 0, greske: 0, u: false, uT: 0 });
  }
  /** Vraća figuru koja je propala jer je isteklo vrijeme, inače null. */
  korak(dt, x, z) {
    const f = this.f;
    if (!f) return null;
    this.ft += dt;
    if (this.u) this.uT += dt;
    else if (Math.hypot(x - f.x, z - f.z) < PLES.r) this.u = true;
    if (this.ft <= f.idealno + PLES.rok) return null;
    this.bodovi += this.ki; // započet niz ipak nešto vrijedi
    this.cisto = 0;
    this.dalje();
    return f;
  }
}
/** Pet sudaca: ocjene od 1 do 10 oko istog zbroja. */
export function suci(zbroj) {
  return [0.3, -0.2, 0, 0.2, -0.3].map((d) => Math.round(steg(zbroj / 11 + d, 1, 10) * 10) / 10);
}

// ------------------------------------------------------------------ HOKEJ
export const HOKEJ = {
  trajanje: 100, x: (LED.x1 + LED.x2) / 2, z: (LED.z1 + LED.z2) / 2,
  gol: [LED.x1 + 3.4, LED.x2 - 3.4], // crte gola: plavi brane lijevi, crveni desni
  pola: 2.6, // pola širine gola
  r: 0.3, pas: 0.85,
  najvise: 8, momcad: 4, // igrača ukupno i u jednoj momčadi
  bota: 2, najviseBota: 3, // botovi momčad popune do dva psa, ili do broja protivnika (najviše tri)
  ispred: 1.1, // koliko ispred psa je pak dok ga nosi
  uzmi: 2.7, oduzmi: 2.5, // doseg tipke 1
  dodir: 1.2, // slobodan spor pak pas uzme i samim dodirom
  brzPak: 13, // brži pak ne ostane na psu nego se odbije
  snaga: [13, 24], // brzina pucanja od najslabijeg do najjačeg
  presnazno: 0.9, // puni udarac je najbrži, ali manje precizan
  stit: 0.7, // koliko sekundi finta čuva pak
  nosi: 0.92, brzina: 1.15, juris: 1.35, // pak malo uspori, a jako brz pas nema prednost
};
export const TIMOVI = [{ ime: 'Plavi', boja: 0x2f7fc1, css: '#6fb6ee' }, { ime: 'Crveni', boja: 0xd0302a, css: '#ff8a80' }];
const razmak = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const prema = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const okreni = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export class HokejIgra {
  constructor(seed = 1) {
    this.r = rng(seed);
    this.t = HOKEJ.trajanje;
    this.s = 0; // sat utakmice (teče i u pauzi)
    this.gol = [0, 0];
    this.vratar = [HOKEJ.z, HOKEJ.z];
    this.vr = [{ reag: 0, drzi: 0 }, { reag: 0, drzi: 0 }];
    this.psi = [];
    this.botovi = [];
    this.pauza = 0;
    this.stit = new Map(); // tko je u finti i do kada
    this.zabrana = new Map(); // tko još ne smije opet uzeti pak
    this.zadnji = null; // zadnji događaj { n, k, id }
    this.sredina();
  }
  sredina() {
    this.pak = { x: HOKEJ.x, z: HOKEJ.z + (this.r() - 0.5) * 3, vx: 0, vz: 0 };
    this.ima = null; // tko nosi pak: id psa ili bota, 'v0' i 'v1' su vratari
    this.cilj = null; // kome je pak upućen
  }
  tko(id) {
    return id == null ? null : this.psi.find((p) => p.id === id) || this.botovi.find((b) => b.id === id) || null;
  }
  get svi() {
    return [...this.psi, ...this.botovi];
  }
  javi(k, id) {
    this.zadnji = { n: (this.zadnji?.n || 0) + 1, k, id };
  }
  daj(p, k = 'uzeo') {
    this.ima = p.id;
    this.cilj = null;
    p.dobio = this.s;
    this.javi(k, p.id);
  }
  pusti(p, sek) {
    this.ima = null;
    this.zabrana.set(p.id, this.s + sek);
  }
  smije(p) {
    return !(this.zabrana.get(p.id) > this.s);
  }

  // ------------------------------------------------------------ radnje na tipkama
  /** Tipka 1: uzmi slobodan pak ili ga oduzmi protivniku. */
  uzmi(p) {
    if (this.pauza > 0 || this.ima === p.id || !this.smije(p)) return false;
    if (this.ima == null) {
      if (razmak(p, this.pak) > HOKEJ.uzmi) return false;
      this.daj(p);
      return true;
    }
    const n = this.tko(this.ima);
    if (!n || n.tim === p.tim || Math.min(razmak(p, n), razmak(p, this.pak)) > HOKEJ.oduzmi) return false;
    if (this.stit.get(n.id) > this.s) return false;
    // sprijeda i sa strane uspije uvijek, a s leđa svaki drugi put
    const kut = Math.cos(prema(n, p) - n.ry);
    if (kut < -0.5 && this.r() < 0.5) return false;
    this.zabrana.set(n.id, this.s + 0.9);
    this.daj(p, 'oduzeo');
    return true;
  }
  /** Tipka 2: dodaj suigraču koji je najbliže smjeru u kojem pas gleda. */
  dodaj(p, ry = p.ry) {
    if (this.pauza > 0 || this.ima !== p.id) return false;
    let naj = null;
    let best = -Infinity;
    for (const q of this.svi) {
      if (q === p || q.id === p.id || q.tim !== p.tim) continue;
      const o = Math.cos(prema(p, q) - ry) * 10 - Math.abs(razmak(p, q) - 9) * 0.35;
      if (o > best) [best, naj] = [o, q];
    }
    const v = naj ? steg(13 + razmak(p, naj) * 0.3, 13, 20) : 14;
    let kut = ry;
    if (naj) {
      // malo ispred suigrača koji kliže
      const t = razmak(this.pak, naj) / v;
      kut = prema(this.pak, { x: naj.x + (naj.vx || 0) * t * 0.8, z: naj.z + (naj.vz || 0) * t * 0.8 });
    }
    this.posalji(kut, v);
    this.pusti(p, 0.45);
    this.cilj = naj?.id ?? null;
    this.javi('dodao', p.id);
    return true;
  }
  /** Tipka 3: puc. Snaga 0 do 1. Pas cilja onaj dio gola prema kojem gleda. */
  puc(p, ry = p.ry, snaga = 0.5) {
    if (this.pauza > 0) return false;
    const nosi = this.ima === p.id;
    if (!nosi && (this.ima != null || !this.smije(p) || razmak(p, this.pak) > HOKEJ.uzmi)) return false;
    const q = steg(snaga, 0, 1);
    const gx = HOKEJ.gol[1 - p.tim];
    const dx = gx - this.pak.x;
    const sx = Math.sin(ry);
    let kut = ry;
    if (dx * sx > 0 && Math.abs(sx) > 0.25) {
      const z = this.pak.z + (Math.cos(ry) / sx) * dx;
      if (Math.abs(z - HOKEJ.z) < HOKEJ.pola + 7) {
        const sirom = 0.25 + (q > HOKEJ.presnazno ? 1.3 : 0);
        const cilj = steg(z, HOKEJ.z - HOKEJ.pola + 0.45, HOKEJ.z + HOKEJ.pola - 0.45) + (this.r() - 0.5) * 2 * sirom;
        kut = Math.atan2(dx, cilj - this.pak.z);
      }
    }
    this.posalji(kut, HOKEJ.snaga[0] + (HOKEJ.snaga[1] - HOKEJ.snaga[0]) * q);
    this.pusti(p, 0.6);
    this.cilj = null;
    this.javi('puc', p.id);
    return true;
  }
  /** Tipka 4: finta. Dok traje, pak se ne može oduzeti. */
  finta(p) {
    this.stit.set(p.id, this.s + HOKEJ.stit);
    return true;
  }
  posalji(kut, v) {
    this.pak.vx = Math.sin(kut) * v;
    this.pak.vz = Math.cos(kut) * v;
  }

  // ------------------------------------------------------------ botovi
  /** Botovi popune momčadi, da i jedan pas ima suigrača i protivnike. */
  slozi() {
    const n = [0, 1].map((tim) => this.psi.filter((p) => p.tim === tim).length);
    const treba = steg(Math.max(...n), HOKEJ.bota, HOKEJ.najviseBota);
    for (const tim of [0, 1]) {
      const moji = this.botovi.filter((b) => b.tim === tim);
      for (let i = moji.length; i < treba - n[tim]; i++) {
        const id = `b${[0, 1, 2, 3, 4, 5].find((k) => !this.botovi.some((b) => b.id === `b${k}`))}`;
        this.botovi.push({ id, tim, bot: true, x: HOKEJ.x + (tim ? 6 + i * 4 : -6 - i * 4), z: HOKEJ.z + (i % 2 ? 5 : -5), vx: 0, vz: 0, ry: tim ? -Math.PI / 2 : Math.PI / 2, ceka: 1 });
      }
      for (const b of moji.slice(Math.max(0, treba - n[tim]))) {
        if (this.ima === b.id) this.ima = null;
        this.botovi.splice(this.botovi.indexOf(b), 1);
      }
    }
  }
  bot(b, dt) {
    const k = this.pak;
    const smjer = b.tim ? -1 : 1;
    const gx = HOKEJ.gol[1 - b.tim];
    const doma = HOKEJ.gol[b.tim];
    const nosac = this.tko(this.ima);
    const moji = this.svi.filter((p) => p.tim === b.tim);
    const protivnici = this.svi.filter((p) => p.tim !== b.tim);
    // tko vodi, protiv njega se bolje brani, a slabiji protivnik dobije malo zraka
    const vodstvo = this.gol[1 - b.tim] - this.gol[b.tim];
    const V = steg(5.7 + vodstvo * 0.3, 5, 6.9);
    b.ceka -= dt;
    let cx;
    let cz;
    if (this.pauza > 0) {
      cx = HOKEJ.x - smjer * 6;
      cz = HOKEJ.z + (b.id.charCodeAt(1) % 2 ? 4 : -4);
    } else if (this.ima === b.id) {
      const d = Math.abs(gx - b.x);
      const blizu = Math.min(99, ...protivnici.map((p) => razmak(p, b)));
      const covjek = moji.find((p) => !p.bot && (p.x - b.x) * smjer > -7);
      cx = gx - smjer * 3;
      cz = HOKEJ.z + (b.z > HOKEJ.z ? 2 : -2);
      if (b.ceka <= 0) {
        // suigrač koji je pravi pas brzo dobije pak natrag
        if (covjek && d > 9 && this.s - b.dobio > 0.7) this.dodaj(b, prema(b, covjek));
        else if (d < 10.5 && this.s - b.dobio > 0.5) {
          const kut = Math.atan2(gx - k.x, HOKEJ.z + (this.r() - 0.5) * 5 - k.z);
          this.puc(b, kut, 0.25 + this.r() * 0.4);
        } else if (blizu < 2.2 && moji.length > 1 && this.r() < 0.5) this.dodaj(b);
        b.ceka = 0.6;
      }
    } else if (nosac && nosac.tim === b.tim) {
      // napad: trči ispred i otvori se na drugoj strani
      cx = steg(nosac.x + smjer * 6, LED.x1 + 6, LED.x2 - 6);
      cz = HOKEJ.z + (nosac.z > HOKEJ.z ? -6 : 6);
    } else {
      const lovi = this.cilj === b.id || !moji.some((p) => p !== b && this.cilj !== b.id && razmak(p, k) < razmak(b, k) - 0.3);
      if (lovi) {
        const t = Math.min(0.8, razmak(b, k) / 9);
        cx = k.x + k.vx * t;
        cz = k.z + k.vz * t;
      } else {
        // obrana: između paka i svog gola
        cx = (k.x + doma) / 2;
        cz = (k.z + HOKEJ.z) / 2;
      }
      if (nosac && b.ceka <= 0 && razmak(b, nosac) < 1.9) {
        b.ceka = 1.9 + this.r() * 0.8;
        if (this.s - (nosac.dobio || 0) > 0.8 && this.r() < 0.5) this.uzmi(b);
      }
    }
    // ne gomilaju se jedan na drugom
    for (const p of moji) if (p !== b && razmak(p, b) < 1.6) cz += b.z >= p.z ? 1.5 : -1.5;
    const d = Math.hypot(cx - b.x, cz - b.z) || 1;
    const v = V * Math.min(1, d / 1.2) * (this.ima === b.id ? HOKEJ.nosi : 1);
    const q = Math.min(1, dt * 2.6);
    b.vx += (((cx - b.x) / d) * v - b.vx) * q;
    b.vz += (((cz - b.z) / d) * v - b.vz) * q;
    b.x = steg(b.x + b.vx * dt, LED.x1 + 0.7, LED.x2 - 0.7);
    b.z = steg(b.z + b.vz * dt, LED.z1 + 0.7, LED.z2 - 0.7);
    if (Math.hypot(b.vx, b.vz) > 0.4) b.ry = okreni(b.ry, Math.atan2(b.vx, b.vz), Math.min(1, dt * 8));
  }

  // ------------------------------------------------------------ vratari
  /** Vratar zatvara kut, a na puc se baci. Zato treba ciljati ugao, izbliza ili nakon dodavanja. */
  brani(tim, dt, px) {
    const k = this.pak;
    const V = this.vr[tim];
    const van = tim ? -1 : 1;
    const gx = HOKEJ.gol[tim] + van * 0.8;
    if (this.ima === `v${tim}`) {
      V.drzi -= dt;
      Object.assign(k, { x: gx + van * 0.7, z: this.vratar[tim], vx: 0, vz: 0 });
      if (V.drzi > 0) return;
      // izbaci pak najslobodnijem suigraču
      let naj = null;
      let best = -1;
      for (const q of this.svi) {
        if (q.tim !== tim || (q.x - gx) * van < 2) continue;
        const slobodan = Math.min(8, ...this.svi.filter((p) => p.tim !== tim).map((p) => razmak(p, q))) + (q.bot ? 0 : 3);
        if (slobodan > best) [best, naj] = [slobodan, q];
      }
      this.posalji(naj ? prema(k, naj) : Math.atan2(van, this.r() - 0.5), 15);
      this.ima = null;
      this.cilj = naj?.id ?? null;
      return;
    }
    const puca = this.ima == null && k.vx * van < -6;
    let cilj = steg((k.z - HOKEJ.z) * 0.32, -1.5, 1.5) + HOKEJ.z;
    let brz = 2.4;
    const zc = puca ? k.z + (k.vz / k.vx) * (gx - k.x) : 0;
    if (puca && Math.abs(zc - HOKEJ.z) < HOKEJ.pola + 1.2) {
      V.reag += dt;
      if (V.reag > 0.26) {
        cilj = steg(zc, HOKEJ.z - HOKEJ.pola, HOKEJ.z + HOKEJ.pola);
        brz = 4;
      }
    } else V.reag = 0;
    this.vratar[tim] += steg(cilj - this.vratar[tim], -brz * dt, brz * dt);
    const presao = (px - gx) * van >= 0 && (k.x - gx) * van < 0;
    const zp = presao ? k.z - (k.vz * dt * Math.abs(k.x - gx)) / Math.max(0.001, Math.abs(k.x - px)) : k.z;
    const d = presao ? Math.abs(zp - this.vratar[tim]) : Math.hypot(k.x - gx, k.z - this.vratar[tim]);
    if (d > 0.72 || this.pauza > 0) return;
    const nosac = this.tko(this.ima);
    if (nosac) {
      if (nosac.tim === tim) return;
      this.pusti(nosac, 1);
    }
    k.x = gx + van * 0.85;
    k.z = zp;
    this.cilj = null;
    if (nosac || this.r() < 0.6) {
      this.ima = `v${tim}`;
      V.drzi = 0.9;
      k.vx = k.vz = 0;
    } else {
      k.vx = van * (5 + this.r() * 4);
      k.vz = (this.r() - 0.5) * 12;
    }
    this.javi('obrana', `v${tim}`);
  }

  // ------------------------------------------------------------ korak
  /** psi: [{ id, tim, x, z, vx, vz, ry }]. Vraća 0 ili 1 kad ta momčad zabije, inače null. */
  korak(dt, psi) {
    if (this.t <= 0) return null;
    this.t = Math.max(0, this.t - dt);
    this.s += dt;
    for (const p of psi) p.dobio = this.tko(p.id)?.dobio || 0;
    this.psi = psi;
    this.slozi();
    if (this.ima != null && this.ima[0] !== 'v' && !this.tko(this.ima)) this.ima = null; // nosač je izašao
    for (const b of this.botovi) this.bot(b, dt);
    if (this.pauza > 0) {
      this.pauza -= dt;
      for (const tim of [0, 1]) this.vratar[tim] += steg(HOKEJ.z - this.vratar[tim], -2 * dt, 2 * dt);
      return null;
    }
    const k = this.pak;
    const px = k.x;
    const nosac = this.tko(this.ima);
    const m = HOKEJ.r + 0.05;
    if (nosac) {
      const q = Math.min(1, dt * 20);
      const x = steg(nosac.x + Math.sin(nosac.ry) * HOKEJ.ispred, LED.x1 + m, LED.x2 - m);
      const z = steg(nosac.z + Math.cos(nosac.ry) * HOKEJ.ispred, LED.z1 + m, LED.z2 - m);
      k.x += (x - k.x) * q;
      k.z += (z - k.z) * q;
      k.vx = nosac.vx || 0;
      k.vz = nosac.vz || 0;
    } else if (this.ima == null) {
      const f = Math.exp(-0.45 * dt);
      k.vx *= f;
      k.vz *= f;
      k.x += k.vx * dt;
      k.z += k.vz * dt;
      this.dodiri();
    }
    for (const tim of [0, 1]) this.brani(tim, dt, px);
    if (Math.abs(k.z - HOKEJ.z) < HOKEJ.pola) {
      for (const tim of [0, 1]) {
        const g = HOKEJ.gol[tim];
        const usao = tim ? px <= g && k.x > g : px >= g && k.x < g;
        const straga = tim ? px > g && k.x <= g : px < g && k.x >= g;
        if (usao) {
          this.gol[1 - tim]++;
          this.pauza = 1.8;
          this.sredina();
          return 1 - tim;
        }
        if (straga && this.ima == null) {
          k.x = px;
          k.vx *= -0.6;
        }
      }
    }
    if (k.x < LED.x1 + m || k.x > LED.x2 - m) {
      k.x = steg(k.x, LED.x1 + m, LED.x2 - m);
      k.vx *= -0.75;
      // iza gola pak ne ostane zapeti: odbije se natrag prema sredini
      if (Math.abs(k.vx) < 2.5) k.vx = k.x < HOKEJ.x ? 2.5 : -2.5;
    }
    if (k.z < LED.z1 + m || k.z > LED.z2 - m) {
      k.z = steg(k.z, LED.z1 + m, LED.z2 - m);
      k.vz *= -0.75;
      if (Math.abs(k.vz) < 1.5) k.vz = k.z < HOKEJ.z ? 1.5 : -1.5;
    }
    return null;
  }
  /** Slobodan pak: spor ostane na psu koji ga dotakne, a brz se odbije od njega. */
  dodiri() {
    const k = this.pak;
    const v = Math.hypot(k.vx, k.vz);
    for (const p of this.svi) {
      if (!this.smije(p)) continue;
      const moj = this.cilj === p.id;
      const d = razmak(p, k);
      if (d < (moj ? 1.9 : HOKEJ.dodir) && (moj || v < HOKEJ.brzPak)) return this.daj(p);
      if (d < HOKEJ.pas + HOKEJ.r) {
        const nx = (k.x - p.x) / (d || 0.01);
        const nz = (k.z - p.z) / (d || 0.01);
        const u = k.vx * nx + k.vz * nz;
        if (u < 0) {
          k.vx = (k.vx - 1.6 * u * nx) * 0.6;
          k.vz = (k.vz - 1.6 * u * nz) * 0.6;
        }
        this.cilj = null;
      }
    }
  }
}
