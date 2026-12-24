// Stolni tenis: put loptice, udarci, pogreške, servis i bodovanje. Čista pravila bez Three.js.
// Stol je po dužini na osi z (ekipa 0 je na −z, ekipa 1 na +z), x je poprijeko. Mjere su 1,5 puta veće od pravih.
// Udarac izračuna onaj tko udara (igrač kod sebe, botove voditelj) i svima pošalje gotovu lopticu, pa svi vide isto.
import { uz, umBota, rng } from './sport-logika.js';
import { pomocZa, popusti } from './sport-lakse.js';

const steg = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const r3 = (n) => Math.round(n * 1000) / 1000;
export const STOL = { d: 4.1, w: 2.3, h: 0.66, mreza: 0.2 };
export const CRTA = STOL.d / 2 + 0.55; // tu pas dočeka lopticu
export const RUB_X = 1.9; // koliko se pas smije pomaknuti od sredine
export const DOSEG = 0.75;
export const FORMATI = { set: { do: 11, setova: 1 }, tri: { do: 11, setova: 2 }, brzo: { do: 7, setova: 1 } };
export const UDARCI = {
  dr: { T: 1.08, risk: 0.05, k: 0.42 },
  rez: { T: 1.45, risk: 0.035, k: 0.3 },
  smec: { T: 0.74, risk: 0.34, k: 0.5 },
  lob: { T: 1.8, risk: 0.02, k: 0.24 },
};
const G = 9.81;

/** Gdje je loptica t sekundi nakon udarca. Između točaka leti po paraboli. */
export function gdjeLopta(l, t) {
  const p = l.p;
  let i = 1;
  while (i < p.length - 1 && t > p[i][0]) i++;
  const [t0, x0, y0, z0] = p[i - 1];
  const [t1, x1, y1, z1] = p[i];
  const T = t1 - t0;
  const k = (t - t0) / T; // iza kraja leti dalje
  return { x: x0 + (x1 - x0) * k, y: Math.max(0.03, y0 + (y1 - y0) * k + (G * T * T * k * (1 - k)) / 2), z: z0 + (z1 - z0) * k };
}

export class StolniIgra {
  constructor({ sastav, format = 'brzo', sjeme = 1, p = null }) {
    this.f = FORMATI[format] || FORMATI.brzo;
    this.ekipe = [0, 1].map((e) => sastav.filter((n) => n.ekipa === e).map((n) => n.id));
    this.s = Object.fromEntries(sastav.map((n) => [n.id, n.s]));
    this.v = p?.varijanta || '';
    this.p = p;
    this.ljudi = new Set(p ? sastav.filter((n) => !n.bot).map((n) => n.id) : []);
    this.bod = [0, 0];
    this.set = [0, 0];
    this.prviServis = rng(sjeme)() < 0.5 ? 0 : 1;
    this.red = [0, 0]; // tko je u paru na redu za udarac
    this.t = 0;
    this.faza = 'servis'; // servis → let → poslije → … → kraj
    this.lopta = null;
    this.izmjena = 0;
  }
  /** Servis se mijenja svaka dva boda, a od 10 : 10 nakon svakog. */
  get servira() {
    const n = this.bod[0] + this.bod[1];
    const kraj = this.f.do - 1;
    const promjena = this.bod[0] >= kraj && this.bod[1] >= kraj ? n : Math.floor(n / 2);
    return (this.prviServis + promjena + this.set[0] + this.set[1]) % 2;
  }
  igrac(tim) {
    const l = this.ekipe[tim];
    return l[this.red[tim] % l.length];
  }
  /** Tko je sada na potezu: server, ili onaj tko dočekuje. */
  get naPotezu() {
    if (this.faza === 'servis') return this.igrac(this.servira);
    if (this.faza === 'let') return this.igrac(1 - this.lopta.tim);
    return null;
  }
  timOd(id) {
    return this.ekipe[0].includes(id) ? 0 : 1;
  }
  prozor(id) {
    return 0.24 * uz(this.s[id].okretnost, 0.4) * this.sire(id);
  }
  /** Koliko je igraču sve šire i sigurnije; bot nema pomoći. */
  sire(id) {
    return this.ljudi.has(id) ? pomocZa(this.p).sire : 1;
  }
  doseg(id) {
    return DOSEG * (0.4 + 0.6 * this.sire(id));
  }
  /** Koliko misli bot: tko vodi, popusti. */
  umZa(id, um, tezina) {
    const tim = this.timOd(id);
    return this.p?.nacin === 'botovi' ? popusti(um, tezina, this.bod[tim] - this.bod[1 - tim]) : um;
  }
  /** Koliko sekundi do trenutka za udarac (negativno: kasni). */
  get doUdarca() {
    return this.lopta ? this.lopta.T - (this.t - this.lopta.t0) : 9;
  }
  /** Je li dolazna loptica visoka, pa se isplati smeč. */
  get visoka() {
    return !!this.lopta && (this.lopta.v === 'lob' || (this.lopta.v === 'rez' && this.lopta.q < 0.75) || this.lopta.q < 0.35);
  }
  /**
   * Udarac psa. x = gdje pas stoji, cilj = −1 do 1 (kamo gađa, gledano u svijetu), r = slučajni broj.
   * Vraća novu lopticu, ili null ako je pas predaleko ili je prerano.
   */
  udarac(id, v, x, cilj, r = Math.random) {
    if (this.naPotezu !== id) return null;
    const tim = this.timOd(id);
    const s = this.s[id];
    const smjer = tim ? -1 : 1; // kamo loptica ide po z
    let q = 1;
    let risk = 0.01;
    const L = this.lopta;
    const servis = this.faza === 'servis';
    if (servis) v = v === 'smec' || v === 'lob' ? 'dr' : v;
    else {
      const dt = Math.abs(this.doUdarca);
      const dx = Math.abs(x - L.x);
      const w = this.prozor(id);
      const D = this.doseg(id);
      if (dt > w || dx > D) return null;
      q = steg(1 - (dt / w) ** 1.6 * 0.6 - (dx / D) ** 2 * 0.4);
      const U = UDARCI[v];
      risk = v === 'smec' && this.visoka ? 0.05 : U.risk;
      risk += (1 - q) * U.k;
      if (L.v === 'smec' && v !== 'lob') risk += 0.12;
      if (L.v === 'rez' && v === 'dr') risk += (1 - q) * 0.2; // rezana loptica vuče u mrežu
      risk = (risk + this.izmjena * 0.009) / uz(s.preciznost, 0.4) ** 1.4 / this.sire(id) ** 1.5; // što je izmjena duža, to je teže
    }
    const U = UDARCI[v];
    const brzina = uz(s.snaga, 0.24) * (1 + Math.min(0.18, this.izmjena * 0.012));
    const T = ((servis ? 1.45 : U.T) / brzina) * (this.v === 'balon' ? 1.45 : 1);
    const bx = steg(cilj * 0.86 + (r() - 0.5) * (1 - q) * 0.9, -1.05, 1.05);
    const z0 = -smjer * CRTA;
    const zk = smjer * CRTA;
    const bz = smjer * STOL.d * (v === 'dr' || v === 'smec' ? 0.36 : 0.28);
    const kb = Math.abs(bz - z0) / Math.abs(zk - z0);
    const tb = T * (kb - 0.04);
    const h0 = STOL.h + (v === 'smec' ? 0.75 : 0.3);
    const xk = steg(x + (bx - x) / kb, -RUB_X + 0.1, RUB_X - 0.1);
    let greska = null;
    let p;
    if (r() < risk) {
      greska = r() < (L?.v === 'rez' ? 0.75 : 0.45) ? 'mreza' : 'van';
      p = greska === 'mreza'
        ? [[0, x, h0, z0], [T * 0.42, x * 0.5 + bx * 0.5, STOL.h + 0.1, -smjer * 0.04], [T * 0.42 + 0.35, x * 0.5 + bx * 0.5, STOL.h, -smjer * 0.3]]
        : [[0, x, h0, z0], [T * 0.95, xk * 1.25, 0.05, smjer * (CRTA + 0.5)]];
    } else if (servis) {
      // servis prvo odskoči na svojoj strani
      const s1 = -smjer * STOL.d * 0.3;
      const x1 = x + (bx - x) * 0.25;
      p = [[0, x, h0, z0], [T * 0.2, x1, STOL.h, s1], [T * 0.66, bx, STOL.h, bz], [T, xk, STOL.h + 0.3, zk]];
    } else p = [[0, x, h0, z0], [tb, bx, STOL.h, bz], [T, xk, STOL.h + (v === 'lob' ? 0.75 : 0.32), zk]];
    return { tim, id, v, T: r3(T), x: r3(xk), q: r3(q), g: greska, p: p.map((a) => a.map(r3)) };
  }
  /** Prihvati lopticu (moju ili s mreže). */
  primi(l) {
    if (this.faza === 'kraj') return;
    this.lopta = { ...l, t0: this.t };
    this.faza = 'let';
    this.izmjena++;
    this.red[l.tim]++; // u paru se udara naizmjence
  }
  /** Primatelj nije stigao: bod protivniku. */
  promasaj() {
    if (this.faza === 'let' && !this.lopta.g) return this.dajBod(this.lopta.tim, 'as');
    return null;
  }
  dajBod(tim, zasto) {
    const zlatna = this.v === 'duga' && this.izmjena >= 6; // duga izmjena vrijedi dvostruko
    this.bod[tim] += zlatna ? 2 : 1;
    this.faza = 'poslije';
    this.doT = this.t + 1.7;
    this.duga = this.izmjena;
    this.izmjena = 0;
    const [a, b] = this.bod;
    this.novi = null;
    if (Math.max(a, b) >= this.f.do && Math.abs(a - b) >= 2) {
      this.set[tim]++;
      this.novi = [0, 0];
      this.zadnjiSet = [a, b];
    }
    return { t: 'bod', tim, zasto, set: !!this.novi, duga: this.duga, zlatna };
  }
  korak(dt) {
    this.t += dt;
    const out = [];
    if (this.faza === 'let' && this.lopta.g && this.t - this.lopta.t0 > this.lopta.p.at(-1)[0]) out.push(this.dajBod(1 - this.lopta.tim, this.lopta.g));
    else if (this.faza === 'poslije' && this.t > this.doT) {
      if (Math.max(...this.set) >= this.f.setova) {
        this.faza = 'kraj';
        out.push({ t: 'kraj', tim: this.set[0] > this.set[1] ? 0 : 1 });
      } else {
        if (this.novi) this.bod = this.novi;
        this.novi = null;
        this.faza = 'servis';
        this.lopta = null;
        this.servisOd = this.t;
      }
    }
    return out;
  }
  // za igrača koji je preuzeo vođenje ili mu je poruka kasnila
  stanje() {
    return { b: this.bod, s: this.set, r: this.red };
  }
  uskladi(o) {
    const par = (a) => (Array.isArray(a) && a.length === 2 ? a.map((n) => Math.max(0, Math.floor(Number(n) || 0))) : null);
    this.bod = par(o?.b) || this.bod;
    this.set = par(o?.s) || this.set;
    this.red = par(o?.r) || this.red;
  }
}

/** Bot: kreće se prema loptici i udara kad je vrijeme. Zove ga voditelj za svakog bota. */
export class StolniBot {
  constructor(id, tezina, sjeme = 1) {
    this.id = id;
    this.tezina = tezina;
    this.umOsnovni = [0.12, 0.6, 0.9][tezina] ?? umBota(tezina);
    this.um = this.umOsnovni;
    this.r = rng(sjeme);
    this.x = 0;
    this.plan = null;
  }
  /** Vraća lopticu kad udari, 'm' kad je sigurno promašio, inače null. */
  korak(I, dt) {
    const s = I.s[this.id];
    this.um = I.umZa(this.id, this.umOsnovni, this.tezina);
    const moj = I.naPotezu === this.id;
    const v = 3.1 * uz(s.brzina, 0.4);
    let kamo = 0;
    if (I.faza === 'servis' && moj) {
      if (I.t - (I.servisOd || 0) > 1.1) return I.udarac(this.id, this.r() < 0.5 ? 'dr' : 'rez', this.x, (this.r() - 0.5) * 1.6, this.r);
    } else if (I.faza === 'let' && moj && !I.lopta.g) {
      if (this.plan?.l !== I.lopta) {
        const g = () => this.r() + this.r() + this.r() - 1.5; // oko nule
        this.plan = { l: I.lopta, vidi: 0.1 + (1 - this.um) * 0.3, dt: g() * (1 - this.um) * 0.36, dx: g() * (1 - this.um) * 0.7 };
      }
      const P = this.plan;
      if (I.t - I.lopta.t0 > P.vidi) kamo = steg(I.lopta.x + P.dx, -RUB_X, RUB_X);
      else kamo = this.x;
      if (I.doUdarca <= P.dt) {
        const razina = this.r();
        const vrsta = I.visoka && razina < 0.35 + this.um * 0.55 ? 'smec' : I.lopta.v === 'smec' && razina < 0.6 ? 'lob' : razina < 0.62 ? 'dr' : razina < 0.9 ? 'rez' : 'dr';
        const l = I.udarac(this.id, vrsta, this.x, (this.r() < 0.5 ? -1 : 1) * (0.25 + this.um * 0.7 * this.r()), this.r);
        if (l) return l;
      }
      if (I.doUdarca < -I.prozor(this.id)) return 'm';
    }
    const d = kamo - this.x;
    this.x += Math.sign(d) * Math.min(Math.abs(d), v * dt);
    return null;
  }
}
