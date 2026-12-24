// Olimpijske discipline: trčanje, skok u dalj, koplje, plivanje, skokovi u vodu i veslanje.
// Čista pravila i fizika bez Three.js. Svaki nastup je jedan pas: isto ga računa igra, bot i test.
//   n = new Nastup(statsi, staza)   n.korak(dt)   radnje su metode (noga, skok, zaveslaj…)
//   n.gotov, n.rezultat             s = sekunde ili metri ili bodovi
// Bot je „ruka” koja zove iste radnje, pa ne može ništa što ne može i igrač.
import { uz, rng } from './sport-logika.js';
import { BEZ_POMOCI } from './sport-lakse.js';

const steg = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const G = 9.81;
export const s2 = (n) => Math.round(n * 100) / 100;

// ------------------------------------------------------------------ trk: lijeva i desna šapa
export const TRK = {
  tempo: 5, // koraka u sekundi za punu brzinu
  v: 11.2, // najveća brzina psa s prosječnim statom (m/s)
  a: 1.15, // koliko brzo sustiže svoj tempo
  posrtaj: 0.72, // ista šapa dvaput zaredom
};
/** Trčanje naizmjeničnim koracima. Na dugoj stazi prebrz tempo troši dah. */
export class Trk {
  constructor(s, { umor = 0 } = {}) {
    this.s = s;
    this.pomoc = BEZ_POMOCI; // igraču je upiše sport-olimp.js, bot je nema
    this.umor = umor; // koliko dah pada u sekundi pri punom tempu
    this.x = 0;
    this.v = 0;
    this.t = 0;
    this.dah = 1;
    this.tempo = 0;
    this.zadnja = 0;
    this.kad = -9;
  }
  /** noga: -1 lijeva, 1 desna. Vraća false kad pas posrne. */
  noga(noga) {
    const dt = this.t - this.kad;
    if (noga === this.zadnja && !this.pomoc.ista) {
      this.tempo *= TRK.posrtaj;
      this.v *= 0.94;
      this.kad = this.t;
      return false;
    }
    const novi = Math.min(1 / Math.max(dt, 0.08), this.pomoc.tempo * 1.25);
    this.tempo = this.zadnja ? this.tempo + (novi - this.tempo) * 0.38 : 2.2;
    this.zadnja = noga;
    this.kad = this.t;
    return true;
  }
  get cilj() {
    const f = steg(this.tempo / this.pomoc.tempo) ** 0.75;
    const umoran = this.dah < 0.2 ? 0.72 + this.dah * 1.4 : 1;
    return TRK.v * uz(this.s.brzina) * f * umoran;
  }
  korak(dt) {
    this.t += dt;
    const ceka = this.t - this.kad;
    if (ceka > 1.5 / this.pomoc.tempo) this.tempo *= Math.exp(-dt * 3);
    const c = this.cilj;
    this.v += (c - this.v) * (1 - Math.exp(-dt * (c > this.v ? TRK.a * uz(this.s.ubrzanje, 0.4) : 1.6)));
    if (this.umor) this.dah = steg(this.dah - dt * this.umor * (steg(this.tempo / this.pomoc.tempo) ** 3 * 1.5 - 0.35) / uz(this.s.izdrzljivost, 0.4));
    this.x += this.v * dt;
  }
}

// ------------------------------------------------------------------ utrke na stazi
export const PREPONA = { prva: 13.72, razmak: 9.14, broj: 10, visina: 0.6 };
/** „Turbo kosti”: iznad staze visi kost na svakih 16 m; tko je u skoku ispod nje, na tren ubrza. */
export const KOST = { prva: 18, razmak: 16, visina: 0.45, traje: 1.3, mul: 1.28 };
export const kostiStaze = (m) => Array.from({ length: Math.floor((m - KOST.prva - 4) / KOST.razmak) + 1 }, (_, i) => KOST.prva + i * KOST.razmak);
export const PREPONE = Array.from({ length: PREPONA.broj }, (_, i) => PREPONA.prva + i * PREPONA.razmak);
export const TRCANJE_STAZE = {
  m100: { m: 100 },
  prepone: { m: 110, prepone: true },
  m200: { m: 200, umor: 0.075 },
};
const LET = 0.52; // trajanje skoka preko prepone
export class Trcanje extends Trk {
  constructor(s, staza = 'm100', varijanta = '') {
    const S = TRCANJE_STAZE[staza] || TRCANJE_STAZE.m100;
    super(s, S);
    this.S = S;
    this.kosti = varijanta === 'kosti' && !S.prepone ? kostiStaze(S.m) : [];
    this.uzete = []; // redni brojevi uhvaćenih kostiju
    this.turbo = 0;
    this.cilj_m = S.m;
    this.let = 0; // koliko još leti
    this.iduca = 0;
    this.srusene = [];
    this.kazna = 0;
  }
  get visina() {
    const k = 1 - this.let / LET;
    return this.let > 0 ? 4 * k * (1 - k) * 0.95 : 0;
  }
  /** Krenuo prije znaka: gubi vrijeme na startu. */
  prerano() {
    this.kazna = 0.6;
  }
  noga(n) {
    if (this.kazna > 0 || this.let > 0) return true; // u zraku se ne trči
    return super.noga(n);
  }
  skok() {
    if (this.let > 0 || this.gotov) return false;
    this.let = LET;
    return true;
  }
  korak(dt) {
    if (this.gotov) return;
    if (this.kazna > 0) {
      this.kazna -= dt;
      this.t += dt;
      return;
    }
    const prije = this.x;
    if (this.let > 0) {
      this.let = Math.max(0, this.let - dt);
      this.kad = this.t; // tempo se u zraku ne gubi
    }
    super.korak(dt);
    if (this.turbo > 0) {
      this.turbo -= dt;
      this.x += this.v * (KOST.mul - 1) * dt;
    }
    for (const [i, k] of this.kosti.entries()) if (Math.abs(this.x - k) < 0.7 * this.pomoc.sire && !this.uzete.includes(i) && this.visina > KOST.visina) {
      this.uzete.push(i);
      this.turbo = KOST.traje;
      this.uzeo = this.t;
    }
    if (this.S.prepone) while (this.iduca < PREPONA.broj && this.x >= PREPONE[this.iduca]) {
      if (this.visina < (PREPONA.visina * 0.85) / this.pomoc.sire ** 2) {
        this.srusene.push(this.iduca);
        this.v *= 0.55 * uz(this.s.okretnost);
        this.srusio = this.t;
      }
      this.iduca++;
    }
    if (this.x >= this.S.m) {
      this.gotov = true;
      this.rezultat = s2(this.t - dt * (1 - (this.S.m - prije) / Math.max(1e-6, this.x - prije)));
    }
  }
}

// ------------------------------------------------------------------ skok u dalj i koplje: zalet, kut, crta
export const DALJ = { zalet: 34, pokusaja: 3, kutBrzina: 62, najKut: 45, dobar: [17, 26] };
export const KOPLJE = { zalet: 28, pokusaja: 3, kutBrzina: 85, najKut: 60, dobar: [32, 42] };
/** Duljina skoka: brzina zaleta, kut odraza i skočnost psa. Kosi hitac s dodatkom za ispružene šape. */
export const duljinaSkoka = (v, kut, s) => {
  const a = (kut * Math.PI) / 180;
  const u = v * (1 - 1.12 * a * a); // strm odraz pojede zalet, pa je najbolje oko 22 stupnja
  return Math.max(0.3, ((u * u * Math.sin(2 * a)) / G) * uz(s.skok, 0.4) * 1.5 + 0.35);
};
export const duljinaBacanja = (v, kut, s) => {
  const a = (kut * Math.PI) / 180;
  const u = (15.5 * uz(s.snaga, 0.4) + v * 1.05) * (1 - 0.235 * a * a); // najdalje leti oko 36 stupnjeva
  return Math.max(2, ((u * u * Math.sin(2 * a)) / G) * 1.16 * uz(s.preciznost, 0.12) + 1.4 * Math.cos(a));
};
/** „U metu”: sredina nosi 100 bodova, a svaki metar promašaja odnese 7. */
export const bodoviMete = (promasaj) => Math.max(0, Math.round(100 - Math.max(0, Math.abs(promasaj) - 0.5) * 7));
export class Zalet extends Trk {
  constructor(s, vrsta = 'dalj', varijanta = '', meta = 0) {
    super(s);
    this.vrsta = vrsta;
    this.mjesec = varijanta === 'mjesec' ? 1.8 : 1; // slaba teža: dulji skok i dulji let
    this.meta = varijanta === 'meta' ? meta || 30 : 0; // koliko je metara od crte do mete
    this.Z = vrsta === 'koplje' ? KOPLJE : DALJ;
    this.kut = 0;
    this.faza = 'zalet'; // zalet → kut (gumb se drži) → let → gotov
  }
  /** Dobar kut: za najdulji let, a kad se gađa meta onaj koji pri ovoj brzini doleti do nje. */
  get dobar() {
    if (!this.meta) return this.Z.dobar;
    const treba = this.meta + this.Z.zalet - (this.faza === 'let' ? this.odraz : this.x);
    let naj = 5;
    let nd = 1e9;
    for (let k = 5; k <= 38; k++) {
      const d = Math.abs(duljinaBacanja(this.v, k, this.s) - treba);
      if (d < nd) [naj, nd] = [k, d];
    }
    return [naj - 3, naj + 3];
  }
  /** Zeleno polje kuta: uz pomoć šire na obje strane. */
  get zeleno() {
    const [a, b] = this.dobar;
    const d = ((b - a) / 2) * (this.pomoc.sire - 1) * 0.6;
    return [a - d, b + d];
  }
  get doCrte() {
    return this.Z.zalet - this.x;
  }
  drzi() {
    if (this.faza !== 'zalet' || this.x < 4) return false;
    this.faza = 'kut';
    return true;
  }
  pusti() {
    if (this.faza !== 'kut') return false;
    this.odraz = this.x;
    this.faza = 'let';
    this.tLet = 0;
    this.prijestup = this.x > this.Z.zalet;
    const f = this.vrsta === 'koplje' ? duljinaBacanja : duljinaSkoka;
    // tko pusti u zelenom, dobije najbolji kut
    const [a, b] = this.zeleno;
    const sredina = (this.dobar[0] + this.dobar[1]) / 2;
    // kod mete se gleda svaki stupanj, a pomoć ga samo povuče prema sredini
    const kut = this.kut < a || this.kut > b ? this.kut : this.meta ? this.kut + (sredina - this.kut) * this.pomoc.ravna * 0.7 : sredina;
    this.duljina = f(this.v, kut, this.s) * this.mjesec;
    // mjeri se od crte, pa se prerani odraz ne isplati
    this.mjera = this.prijestup ? 0 : s2(Math.max(0, this.duljina - (this.Z.zalet - this.x)));
    if (this.meta) this.mjera = this.prijestup ? 0 : bodoviMete(this.mjera - this.meta);
    this.trajeLet = this.vrsta === 'koplje' ? 0.9 + this.duljina / 38 : 0.55 + this.duljina * 0.055 * this.mjesec;
    return true;
  }
  /** Visina psa (dalj) ili koplja u letu, k = 0–1. */
  visinaU(k) {
    const h = (this.duljina * Math.tan((this.kut * Math.PI) / 180)) / 4;
    return 4 * h * k * (1 - k) + (this.vrsta === 'koplje' ? 1.2 * (1 - k) : 0);
  }
  korak(dt) {
    if (this.gotov) return;
    if (this.faza === 'let') {
      this.tLet += dt;
      if (this.tLet >= this.trajeLet) {
        this.gotov = true;
        this.rezultat = this.mjera;
      }
      return;
    }
    super.korak(dt);
    if (this.faza === 'kut') {
      this.kad = this.t;
      this.kut = Math.min(this.Z.najKut, this.kut + this.Z.kutBrzina * this.pomoc.kut * dt);
      // uz pomoć se pas na crti odrazi sam, pa nitko ne ostane bez skoka
      if (this.pomoc.crta && this.x + this.v * dt >= this.Z.zalet) this.pusti();
    }
    if (this.pomoc.crta && this.faza === 'zalet' && this.x + this.v * dt >= this.Z.zalet) {
      this.zaboravio = true;
      this.faza = 'kut';
      this.kut = this.dobar[0] * 0.5;
      this.pusti();
      return;
    }
    // protrčao crtu bez odraza, ili uopće ne kreće
    if (this.x > this.Z.zalet + 1.2 || this.t > 25) {
      this.prijestup = true;
      this.mjera = 0;
      this.duljina = 0;
      this.gotov = true;
      this.rezultat = 0;
    }
  }
}

// ------------------------------------------------------------------ plivanje: zaveslaj u ritmu, zrak, okret
export const PLIV = { bazen: 50, period: 0.86, od: 0.7, do: 0.95, v: 1.02, otpor: 0.62, zrak: 13, okret: 3 };
/** „Čisti ritam”: svaki savršen zaveslaj zaredom gura jače, najviše za trećinu. Broji i niz. */
function nizRitma(n, q) {
  const k = n.ritam ? 1 + Math.min(6, n.zaredom) * 0.055 : 1;
  n.zaredom = q === 1 ? n.zaredom + 1 : 0;
  return n.zaredom ? k : 1;
}
export const PLIVANJE_STAZE = { m50: { m: 50 }, m100: { m: 100 } };
export class Plivanje {
  constructor(s, staza = 'm50', varijanta = '') {
    this.s = s;
    this.ritam = varijanta === 'ritam';
    this.zaredom = 0;
    this.pomoc = BEZ_POMOCI;
    this.S = PLIVANJE_STAZE[staza] || PLIVANJE_STAZE.m50;
    this.x = 0;
    this.v = 0;
    this.t = 0;
    this.fi = 0; // faza zaveslaja 0–1
    this.zrak = 1;
    this.faza = 'blok'; // blok → let → voda
    this.dobrih = 0;
    this.zaveslaja = 0;
    this.kazna = 0;
  }
  prerano() {
    this.kazna = 0.6;
  }
  /** Širina zelenog polja raste s okretnošću. */
  get zeleno() {
    const sire = (uz(this.s.okretnost, 0.4) - 1) * 0.25;
    const vise = (PLIV.do - PLIV.od) * (this.pomoc.sire - 1);
    return [PLIV.od - sire - vise * 0.5, PLIV.do + sire * 0.2 + vise * 0.35];
  }
  get duzina() {
    return Math.floor(Math.min(this.x, this.S.m - 0.01) / PLIV.bazen);
  }
  get doZida() {
    return (this.duzina + 1) * PLIV.bazen - this.x;
  }
  get trebaOkret() {
    return this.duzina + 1 < this.S.m / PLIV.bazen && this.doZida < PLIV.okret;
  }
  /** Jedan gumb: skok s bloka, zaveslaj, a pred zidom okret. Vraća ocjenu 0–1. */
  zaveslaj() {
    if (this.gotov || this.kazna > 0) return 0;
    if (this.faza === 'blok') {
      this.faza = 'let';
      this.tLet = 0;
      this.reakcija = s2(this.t);
      return 1;
    }
    if (this.faza !== 'voda') return 0;
    if (this.trebaOkret && !this.okrenuo) {
      this.okrenuo = this.duzina + 1;
      this.okretQ = steg(1 - Math.abs(this.doZida - 1.1) / 2.2);
      return this.okretQ;
    }
    const [a, b] = this.zeleno;
    const q = this.fi >= a && this.fi <= b ? 1 : this.fi < a ? steg(this.fi / a) * 0.55 : 0.6;
    this.v += PLIV.v * uz(this.s.brzina) * q * (this.zrak < 0.12 ? 0.5 : 1) * (0.25 + 0.75 * Math.min(1, this.fi / a)) * nizRitma(this, q);
    this.fi = 0;
    this.zaveslaja++;
    if (q === 1) this.dobrih++;
    this.zadnji = q;
    return q;
  }
  udah() {
    if (this.faza !== 'voda' || this.zrak > 0.85) return false;
    this.zrak = 1;
    this.v *= 0.86;
    return true;
  }
  korak(dt) {
    if (this.gotov) return;
    this.t += dt;
    if (this.kazna > 0) {
      this.kazna -= dt;
      return;
    }
    if (this.faza === 'blok') return;
    if (this.faza === 'let') {
      this.tLet += dt;
      this.v = 4.6 * uz(this.s.skok);
      this.x += this.v * dt;
      if (this.tLet > 0.75) this.faza = 'voda';
      return;
    }
    this.fi = Math.min(1.35, this.fi + (dt / PLIV.period) * uz(this.s.snaga, 0.16));
    this.zrak = steg(this.zrak - dt / (PLIV.zrak * uz(this.s.izdrzljivost, 0.4)));
    this.v *= Math.exp(-dt * PLIV.otpor);
    const d = this.duzina;
    this.x += this.v * dt;
    if (this.duzina !== d && this.x < this.S.m) {
      // zid: s dobrim okretom jak odgurivač, bez njega pas stane
      this.x = (d + 1) * PLIV.bazen + 0.01;
      this.v = this.okrenuo ? 1.6 + 1.7 * this.okretQ : 0.5;
      this.fi = 0;
      this.okrenuo = 0;
    }
    if (this.x >= this.S.m) {
      this.gotov = true;
      this.rezultat = s2(this.t);
    }
  }
}

// ------------------------------------------------------------------ veslanje: povuci, pusti u zelenom, vrati vesla
export const VES = { puni: 0.95, od: 0.74, do: 0.92, vrati: 0.55, snaga: 1.85, otpor: 0.28, pola: 3.1, odboj: 0.1 };
export const VESLANJE_STAZE = { m120: { m: 120 }, m240: { m: 240 } };
export class Veslanje {
  constructor(s, staza = 'm120', sjeme = 1, varijanta = '') {
    this.s = s;
    this.ritam = varijanta === 'ritam';
    this.zaredom = 0;
    this.pomoc = BEZ_POMOCI;
    this.S = VESLANJE_STAZE[staza] || VESLANJE_STAZE.m120;
    this.r = rng(sjeme);
    this.x = 0;
    this.v = 0;
    this.t = 0;
    this.y = 0; // odmak od sredine svoje staze
    this.kurs = 0;
    this.k = 0; // koliko je zaveslaj povučen 0–1
    this.vuce = false;
    this.odmor = 0;
    this.dah = 1;
    this.vjetar = (this.r() - 0.5) * 0.09;
    this.kazna = 0;
    this.zaveslaja = 0;
    this.dobrih = 0;
  }
  prerano() {
    this.kazna = 0.6;
  }
  get zeleno() {
    const sire = (uz(this.s.preciznost, 0.4) - 1) * 0.2;
    const vise = (VES.do - VES.od) * (this.pomoc.sire - 1);
    return [VES.od - sire - vise * 0.7, VES.do + sire * 0.3 + vise * 0.6];
  }
  /** Gumb je pritisnut. Tko ga stisne dok se vesla još vraćaju, povuče čim se vrate. */
  povuci() {
    this.drzi = true;
    if (this.gotov || this.vuce || this.odmor > 0 || this.kazna > 0) return false;
    this.vuce = true;
    this.k = 0;
    return true;
  }
  pusti() {
    this.drzi = false;
    return this.zavrsi();
  }
  zavrsi() {
    if (!this.vuce) return 0;
    this.vuce = false;
    const [a, b] = this.zeleno;
    const q = this.k >= a && this.k <= b ? 1 : this.k < a ? steg(this.k / a) ** 1.5 * 0.7 : 0.45;
    this.kasno = this.k > b;
    this.v += VES.snaga * uz(this.s.snaga, 0.4) * q * (this.dah < 0.15 ? 0.6 : 1) * nizRitma(this, q);
    this.dah = steg(this.dah - 0.05 / uz(this.s.izdrzljivost, 0.4));
    this.odmor = VES.vrati;
    this.zaveslaja++;
    if (q === 1) this.dobrih++;
    this.zadnji = q;
    this.k = 0;
    return q;
  }
  /** smjer −1 do 1: kormilo. */
  korak(dt, smjer = 0) {
    if (this.gotov) return;
    this.t += dt;
    if (this.kazna > 0) {
      this.kazna -= dt;
      return;
    }
    if (this.vuce) {
      this.k += (dt / VES.puni) * uz(this.s.ubrzanje, 0.16);
      if (this.k > 1.15) this.zavrsi();
    } else {
      this.odmor = Math.max(0, this.odmor - dt);
      this.dah = steg(this.dah + dt * 0.035);
      if (this.drzi && !this.odmor) this.povuci();
    }
    // vjetar polako okreće čamac, kormilo ga vraća
    this.vjetar += (this.r() - 0.5) * 0.12 * dt;
    this.kurs = steg(this.kurs + (this.vjetar * 0.55 + smjer * 0.42 * uz(this.s.okretnost)) * dt, -0.4, 0.4);
    this.kurs *= Math.exp(-dt * 0.35);
    this.v *= Math.exp(-dt * (VES.otpor + Math.abs(smjer) * 0.05));
    this.y += Math.sin(this.kurs) * this.v * dt;
    if (Math.abs(this.y) > VES.pola) {
      // Bove uz rub staze: čamac se odbije natrag prema sredini i pritom malo uspori. Udarac košta najviše
      // jednom u sekundi, inače bi čamac uz bove stao na mjestu.
      const rub = Math.sign(this.y);
      this.y = rub * VES.pola;
      if (Math.sign(this.kurs) === rub) {
        this.kurs = -rub * VES.odboj;
        if (this.udario == null || this.t - this.udario > 1) {
          this.v *= 0.85;
          this.udario = this.t;
        }
      }
    }
    const prije = this.x;
    this.x += Math.cos(this.kurs) * this.v * dt;
    if (this.x >= this.S.m) {
      this.gotov = true;
      this.rezultat = s2(this.t - dt * (1 - (this.S.m - prije) / Math.max(1e-6, this.x - prije)));
    }
  }
}

// ------------------------------------------------------------------ skokovi u vodu: odraz, salta, vijci, ulaz
export const TORANJ = { daska: { h: 3, vy: 6.4 }, toranj: { h: 10, vy: 3.6 } };
export const SKOKOVA = 3;
export const SPORO = 0.62; // let je malo usporen, da se stigne odigrati
const PUNI = Math.PI * 2;
/** Težina skoka kao na natjecanju: više okreta i vijaka nosi veći faktor (najmanje 1,2). */
export const faktor = (polaSalta, polaVijaka) => Math.round((1.2 + polaSalta * 0.32 + polaVijaka * 0.18 + Math.max(0, polaSalta - 3) * 0.08) * 10) / 10;
export class SkokUVodu {
  constructor(s, staza = 'daska', varijanta = '') {
    this.s = s;
    this.bomba = varijanta === 'bomba';
    this.pomoc = BEZ_POMOCI;
    this.T = TORANJ[staza] || TORANJ.daska;
    this.faza = 'daska'; // daska → let → gotov
    this.t = 0;
    this.y = this.T.h;
    this.x = 0;
    this.salto = 0; // kut okreta naprijed (rad)
    this.vijak = 0;
    this.drziSalto = false;
    this.drziVijak = false;
  }
  /** Mjera odraza se njiše; zeleno je oko 0,8. */
  get mjera() {
    return 0.5 - 0.5 * Math.cos(this.t * 2.6);
  }
  get zeleno() {
    const p = 0.09 * uz(this.s.preciznost, 0.4) * this.pomoc.sire;
    return [0.82 - p, Math.min(1, 0.82 + p)];
  }
  odraz() {
    if (this.faza !== 'daska') return false;
    const [a, b] = this.zeleno;
    const m = this.mjera;
    this.odrazQ = m >= a && m <= b ? 1 : steg(1 - Math.min(Math.abs(m - a), Math.abs(m - b)) * 1.6, 0.25);
    this.vy = this.T.vy * (0.65 + 0.35 * this.odrazQ) * uz(this.s.skok);
    this.faza = 'let';
    this.tLet = 0;
    return true;
  }
  /** Koliko još ima do vode (u usporenom vremenu skoka). */
  get doVode() {
    return (this.vy + Math.sqrt(Math.max(0, this.vy * this.vy + 2 * G * this.y))) / G;
  }
  /** Kut u trenutku ulaska ako igrač sada pusti salto. */
  get ulazAko() {
    const t = this.doVode;
    const w0 = 0.16 * PUNI;
    return this.salto + w0 * t + (((this.wS || 0) - w0) * (1 - Math.exp(-t * 14))) / 14;
  }
  korak(dt) {
    if (this.gotov) return;
    this.t += dt;
    if (this.faza === 'daska') {
      if (this.t > 15) this.odraz();
      return;
    }
    const d = dt * SPORO;
    this.tLet += d;
    this.vy -= G * d;
    this.y += this.vy * d;
    this.x += 1.35 * d;
    const w = uz(this.s.okretnost, 0.4);
    let mirno = 0.16 * PUNI;
    if (this.pomoc.ravna && !this.bomba && !this.drziSalto && this.salto > 0.9) {
      // pas se do vode sam ispravi prema najbližem ravnom položaju
      const k = this.ulazAko;
      const fali = Math.max(Math.PI, Math.round(k / Math.PI) * Math.PI) - k;
      mirno += (this.pomoc.ravna * fali) / Math.max(0.12, this.doVode);
    }
    this.wS = (this.wS || 0) + ((this.drziSalto ? 1.55 * PUNI * w : mirno) - (this.wS || 0)) * (1 - Math.exp(-d * 14));
    this.wV = (this.wV || 0) + ((this.drziVijak ? 1.7 * PUNI * w : 0) - (this.wV || 0)) * (1 - Math.exp(-d * 14));
    this.salto += this.wS * d;
    this.vijak += this.wV * d;
    if (this.y <= 0) this.ulaz();
  }
  ulaz() {
    this.y = 0;
    // tijelo mora biti uspravno: na glavu (neparan broj pola salta) ili na šape
    this.polaSalta = Math.max(0, Math.round(this.salto / Math.PI));
    this.polaVijaka = Math.max(0, Math.round(this.vijak / Math.PI));
    this.nagib = Math.abs(this.salto - this.polaSalta * Math.PI); // 0 = savršeno ravno, π/2 = trbuh
    this.krivi = Math.abs(this.vijak - this.polaVijaka * Math.PI);
    const prsak = this.nagib / (Math.PI / 2);
    this.prskanje = steg(prsak * 1.2 + 0.08);
    const tocno = 10 - prsak * 11 * (2 - uz(this.s.preciznost)) - (this.krivi / (Math.PI / 2)) * 2.5 - (1 - this.odrazQ) * 2.2;
    this.osnova = this.polaSalta + this.polaVijaka ? tocno : Math.min(tocno, 6);
    if (this.bomba) {
      // naopako: najviše vrijedi najveći pljusak, a okreti i odraz ga još pojačaju
      this.osnova = 2 + 8 * steg(prsak * 1.15) - (1 - this.odrazQ) * 1.5;
      this.prskanje = steg(0.25 + prsak);
    }
    this.dd = faktor(this.polaSalta, this.polaVijaka);
    this.gotov = true;
  }
  /** Sedam sudaca: dvije najviše i dvije najniže ocjene ne vrijede, zbroj ostale tri puta faktor. */
  ocijeni(r) {
    this.ocjene = Array.from({ length: 7 }, () => steg(Math.round((this.osnova + (r() - 0.5) * 1.3) * 2) / 2, 0, 10));
    const l = [...this.ocjene].sort((a, b) => a - b).slice(2, 5);
    this.rezultat = s2((l[0] + l[1] + l[2]) * this.dd);
    return this.rezultat;
  }
}

// ------------------------------------------------------------------ botovi
/** Bot igra istim radnjama. Vraća funkciju koju se zove prije svakog koraka. */
const RUKE = {
  trk(n, um, r) {
    let iduci = 0.12 + (1 - um) * 0.25 * r();
    let noga = -1;
    const hvata = Array.from({ length: 14 }, () => r() < 0.3 + um * 0.6);
    const propusta = (k) => !hvata[k];
    const promasaj = new Set(PREPONE.map((_, i) => i).filter(() => r() > 0.62 + um * 0.36));
    return () => {
      const daleko = n.umor && n.dah < 0.35 && (n.cilj_m || 0) - n.x > 50;
      if (n.t >= iduci) {
        n.noga(noga);
        noga = -noga;
        const tempo = TRK.tempo * (0.66 + 0.32 * um) * (daleko ? 0.78 : 1);
        iduci = n.t + (1 / tempo) * (0.9 + 0.2 * r());
      }
      if (n.S?.prepone && n.let <= 0 && n.iduca < PREPONA.broj) {
        const doNje = PREPONE[n.iduca] - n.x;
        if (doNje < n.v * LET * (promasaj.has(n.iduca) ? 0.05 : 0.5)) n.skok();
      }
      const k = n.kosti?.findIndex((x) => x > n.x) ?? -1;
      if (k >= 0 && n.let <= 0 && n.kosti[k] - n.x < n.v * LET * 0.5 && !propusta(k)) n.skok();
    };
  },
  zalet(n, um, r) {
    const trci = RUKE.trk(n, um, r);
    const Z = n.Z;
    const greska = (r() - 0.5) * (1 - um) * (n.meta ? 30 : 34);
    let zeljeni = (Z.dobar[0] + Z.dobar[1]) / 2 + greska;
    const prestup = r() > 0.84 + um * 0.12;
    const rezerva = 0.1 + (1 - um) * 1.3 * r();
    return () => {
      if (n.faza === 'zalet') {
        trci();
        if (n.meta && n.doCrte < 12) zeljeni = Math.max(4, (n.dobar[0] + n.dobar[1]) / 2 + greska);
        if (n.doCrte < n.v * (zeljeni / Z.kutBrzina) + rezerva) n.drzi();
      } else if (n.faza === 'kut' && (n.kut >= zeljeni || n.doCrte < n.v * DT + 0.03) && !(prestup && n.doCrte > 0)) n.pusti();
    };
  },
  pliv(n, um, r) {
    const start = 0.16 + (1 - um) * 0.5 * r();
    let kad = 0.8;
    const novi = () => (kad = (PLIV.od + PLIV.do) / 2 + (r() - 0.5) * (0.12 + (1 - um) * 0.75));
    novi();
    const okret = 1.1 + (r() - 0.5) * (1 - um) * 3;
    return () => {
      if (n.faza === 'blok') return n.t > start && n.zaveslaj();
      if (n.zrak < 0.16 + um * 0.05) n.udah();
      if (n.trebaOkret && !n.okrenuo) return n.doZida < okret + 0.1 && n.zaveslaj();
      if (n.fi >= kad) {
        n.zaveslaj();
        novi();
      }
      return 0;
    };
  },
  ves(n, um, r) {
    let kad = 0.83;
    const novi = () => (kad = (VES.od + VES.do) / 2 + (r() - 0.5) * (0.1 + (1 - um) * 0.5));
    novi();
    return () => {
      if (!n.vuce) n.povuci();
      else if (n.k >= kad) {
        n.pusti();
        novi();
      }
      return steg(-n.y * 0.5 - n.kurs * 5, -1, 1) * (0.5 + um * 0.5);
    };
  },
  skok(n, um, r) {
    let zeljeno = Math.round(1 + um * 3 + r() * 1.6 + (n.T.h > 5 ? 1 : 0)); // pola salta
    const vijak = r() < um * 0.6 ? 1 + Math.round(r() * um) : 0;
    const greska = (r() - 0.5) * (1 - um) * 1.5;
    let gleda = false;
    const mj = 0.82 + (r() - 0.5) * (1 - um) * 0.5;
    return () => {
      if (n.faza === 'daska') return n.t > 1.3 && Math.abs(n.mjera - mj) < 0.05 && n.odraz();
      const ost = (n.vy + Math.sqrt(Math.max(0, n.vy * n.vy + 2 * G * n.y))) / G; // vrijeme do vode
      // što se ne stigne do kraja, ne pokušava se
      if (!gleda) zeljeno = Math.min(zeljeno, Math.floor((1.55 * PUNI * uz(n.s.okretnost, 0.4) * (ost - 0.22)) / Math.PI));
      gleda = true;
      const kraj = (n.salto + 0.16 * PUNI * ost + (n.wS || 0) / 14);
      n.drziSalto = kraj < (zeljeno - (n.bomba ? 0.5 : 0)) * Math.PI + greska;
      n.drziVijak = n.vijak + (n.wV || 0) / 14 < vijak * Math.PI;
      return 0;
    };
  },
};
export const ruka = (vrsta, n, um, r) => RUKE[vrsta](n, um, r);

export const DT = 1 / 30;
/** Koliko bot misli po disciplini i težini. Bot ne griješi kao dijete, pa je slabiji nego u igrama s loptom. */
export const UM = { trk: [0.32, 0.42, 0.64], umor: [0.25, 0.3, 0.58], dalj: [0.16, 0.44, 0.62], koplje: [0.06, 0.33, 0.55], pliv: [0.32, 0.6, 0.74], ves: [0.36, 0.44, 0.62], skok: [0.04, 0.1, 0.38] };
const umOvdje = (vrsta, n, tezina) => UM[vrsta === 'zalet' ? n.vrsta : vrsta === 'trk' && n.umor ? 'umor' : vrsta][tezina] ?? 0.5;
/** Cijeli nastup bota unaprijed. Svi igrači iz istog sjemena dobiju isti nastup, pa ga nitko ne mora slati. */
export function odigraj(vrsta, n, tezina, r, { sve = true } = {}) {
  const um = steg(umOvdje(vrsta, n, tezina) + (r() - 0.5) * 0.24, 0.02, 1);
  const f = ruka(vrsta, n, um, r);
  const put = [];
  for (let i = 0; i < 30 * 150 && !n.gotov; i++) {
    const smjer = f();
    n.korak(DT, typeof smjer === 'number' ? smjer : 0);
    if (sve) put.push([n.x, n.y ?? n.visina ?? 0]);
  }
  return { put, n, rezultat: n.rezultat, traje: put.length * DT };
}
