// Tenis: put loptice, udarci, servis, bodovanje i botovi. Čista pravila bez Three.js.
// Teren je po dužini na osi z (ekipa 0 je na −z, ekipa 1 na +z), x je poprijeko, a mjere su prave (u metrima).
// Udarac izračuna onaj tko udara (igrač kod sebe, botove voditelj) i svima pošalje gotovu lopticu, pa svi vide isto.
// Loptica: { tim, id, za, v, a, u, g, s, q, p: [[t, x, y, z] × 3] }: za = tko je dočekuje, a = sila teža s vrtnjom,
// u = pada li unutra, g = 'mreza' kad ne prijeđe, s = servis. Točke u p su udarac, prvi i drugi odskok.
import { uz, umBota, rng } from './sport-logika.js';
import { pomocZa, popusti } from './sport-lakse.js';

const steg = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const r3 = (n) => Math.round(n * 1000) / 1000;
export const TEREN = { pol: 11.885, sir1: 4.115, sir2: 5.485, servis: 6.4, mreza: 0.95 };
export const RUB = { x: 8.6, z: 17.2, mreza: 1.1 }; // dokle pas smije
export const TLO = 0.1; // sredina loptice kad dodirne tlo
export const DOHVAT_Y = 2.7;
export const FORMATI = {
  brzo: { gem: 2, razlika: 1, zlatni: true }, // kod 40 : 40 odlučuje jedan bod
  mec: { gem: 4, razlika: 1, tb: 3 },
  set: { gem: 6, razlika: 2, tb: 6 },
};
// v = brzina (m/s), a = sila teža zbog vrtnje, dub = koliko duboko pada, dalje = brzina nakon odskoka, od = odskok
export const UDARCI = {
  dr: { v: 21.5, a: 14, dub: 9, dalje: 0.5, od: 0.76, mreza: 0.012 },
  rez: { v: 14.5, a: 8.5, dub: 9, dalje: 0.46, od: 0.55, mreza: 0.008 },
  lob: { v: 9, a: 9.8, dub: 9.8, dalje: 0.42, od: 0.68, mreza: 0, T: 2 },
  skr: { v: 11, a: 10, dub: 2.9, dalje: 0.3, od: 0.5, mreza: 0.04 },
  smec: { v: 27, a: 12, dub: 8, dalje: 0.6, od: 0.8, mreza: 0.015 },
};

/** Gdje je loptica t sekundi nakon udarca. Između točaka leti po paraboli. */
export function gdjeLopta(l, t) {
  const p = l.p;
  let i = 1;
  while (i < p.length - 1 && t > p[i][0]) i++;
  const [t0, x0, y0, z0] = p[i - 1];
  const [t1, x1, y1, z1] = p[i];
  const T = t1 - t0;
  const k = steg((t - t0) / T);
  return { x: x0 + (x1 - x0) * k, y: Math.max(TLO, y0 + (y1 - y0) * k + (l.a * T * T * k * (1 - k)) / 2), z: z0 + (z1 - z0) * k };
}
export const krajLopte = (l) => l.p.at(-1)[0];
/** Smije li se loptica u trenutku t udariti: prešla je mrežu, a servis mora i odskočiti. */
const igriva = (l, t, P) => !l.g && t < krajLopte(l) - 0.02 && (l.s ? t > l.p[1][0] : P.z * (l.tim ? -1 : 1) > 0.4) && (l.u || t < l.p[1][0]) && P.y < DOHVAT_Y;
export const dohvat = (s) => 1.4 * uz(s.okretnost, 0.4);
export const brzinaPsa = (s, umor = 0) => 4.3 * uz(s.brzina, 0.4) * (1 - umor * 0.6);

/** Kad između tOd i tDo pas na (x, z) najbolje dohvaća lopticu (najbliža mu je), ili null. */
export function trenutak(l, x, z, tOd, tDo, R) {
  const D = 1 / 90;
  const d = (P) => Math.hypot(P.x - x, P.z - z);
  for (let t = tOd; t <= tDo; t += D) {
    const P = gdjeLopta(l, t);
    if (d(P) > R || !igriva(l, t, P)) continue;
    const Q = gdjeLopta(l, t + D);
    if (d(Q) >= d(P) || !igriva(l, t + D, Q)) return t;
  }
  return null;
}
/** Najbolje mjesto za doček: gdje je loptica nedugo nakon odskoka, u visini psa. */
export function najboljeMjesto(l) {
  const [, B, K] = l.p;
  const t = B[0] + (K[0] - B[0]) * 0.45;
  return { t, ...gdjeLopta(l, t) };
}
/** Mjesto za doček na koje pas stiže na vrijeme: najbolje, ili ono najbliže najboljem (i volej). */
export function gdjeDocekati(l, x, z, brzina, od = 0) {
  const N = najboljeMjesto(l);
  let naj = null;
  for (let t = Math.max(od, 0.1); t < krajLopte(l) - 0.05; t += 0.06) {
    const P = gdjeLopta(l, t);
    if (!igriva(l, t, P) || P.y > 2.3 || Math.abs(P.z) > RUB.z || Math.abs(P.x) > RUB.x) continue;
    const fali = Math.max(0, Math.hypot(P.x - x, P.z - z) - 0.7 - brzina * (t - od));
    const c = fali * 5 + Math.abs(t - N.t) + (t < l.p[1][0] ? 0.25 : 0);
    if (!naj || c < naj.c) naj = { c, t, x: P.x, z: P.z };
  }
  return naj || { t: N.t, x: steg(N.x, -RUB.x, RUB.x), z: steg(N.z, -RUB.z, RUB.z) };
}

export class TenisIgra {
  /** p: postavke utakmice; po njima se zna koliko igra pomaže igraču i vrijedi li zabavno pravilo. */
  constructor({ sastav, format = 'brzo', sjeme = 1, p = null }) {
    this.p = p;
    this.v = p?.varijanta || '';
    this.ljudi = new Set(p ? sastav.filter((n) => !n.bot).map((n) => n.id) : []);
    this.f = FORMATI[format] || FORMATI.brzo;
    this.ekipe = [0, 1].map((e) => sastav.filter((n) => n.ekipa === e).map((n) => n.id));
    this.s = Object.fromEntries(sastav.map((n) => [n.id, n.s]));
    this.par = Math.max(...this.ekipe.map((e) => e.length)) > 1;
    this.sir = this.par ? TEREN.sir2 : TEREN.sir1;
    this.bod = [0, 0];
    this.gem = [0, 0];
    this.drugi = false; // drugi servis
    this.prvi = rng(sjeme)() < 0.5 ? 0 : 1;
    this.t = 0;
    this.faza = 'servis'; // servis → let → poslije → … → kraj
    this.lopta = null;
    this.izmjena = 0;
    this.servisOd = 0;
  }
  /** Koliko je igraču sve šire i sigurnije; bot nema pomoći. */
  sire(id) {
    return this.ljudi.has(id) ? pomocZa(this.p).sire : 1;
  }
  dohvat(id) {
    return dohvat(this.s[id]) * (0.5 + 0.5 * this.sire(id));
  }
  brzina(id) {
    return brzinaPsa(this.s[id], this.umor(id)) * (0.75 + 0.25 * this.sire(id)) * (this.v === 'balon' ? 0.9 : 1);
  }
  /** Koliko misli bot: tko vodi, popusti. */
  umZa(id, um, tezina) {
    const tim = this.timOd(id);
    return this.p?.nacin === 'botovi' ? popusti(um, tezina, (this.gem[tim] - this.gem[1 - tim]) * 3 + this.bod[tim] - this.bod[1 - tim]) : um;
  }
  timOd(id) {
    return this.ekipe[0].includes(id) ? 0 : 1;
  }
  get gemova() {
    return this.gem[0] + this.gem[1];
  }
  get bodova() {
    return this.bod[0] + this.bod[1];
  }
  get tiebreak() {
    return this.f.tb != null && this.gem[0] === this.f.tb && this.gem[1] === this.f.tb;
  }
  /** Ekipa koja servira: mijenja se svaki gem, a u tie-breaku nakon prvog pa svaka dva boda. */
  get servira() {
    return (this.prvi + this.gemova + (this.tiebreak ? Math.floor((this.bodova + 1) / 2) : 0)) % 2;
  }
  get server() {
    const l = this.ekipe[this.servira];
    const krug = Math.floor(this.gemova / 2) + (this.tiebreak ? Math.floor((this.bodova + 1) / 4) : 0);
    return l[krug % l.length];
  }
  /** Tko dočekuje servis: u paru svaki svoju stranu. */
  get prima() {
    const l = this.ekipe[1 - this.servira];
    return l[(this.bodova % 2) % l.length];
  }
  /** Strana terena (predznak x) s koje se servira: prvi bod u gemu zdesna. Loptica ide ukriž. */
  get stranaServisa() {
    return (this.servira ? 1 : -1) * (this.bodova % 2 ? -1 : 1);
  }
  /** Tko je sada na potezu: server ili onaj kome loptica ide. */
  get naPotezu() {
    if (this.faza === 'servis') return this.server;
    return this.faza === 'let' && !this.lopta.g ? this.lopta.za : null;
  }
  /** Mjesto psa prije servisa. */
  pocetno(id) {
    const tim = this.timOd(id);
    const zs = tim ? 1 : -1;
    const x = this.stranaServisa;
    if (tim === this.servira) return id === this.server ? { x: x * 1.1, z: zs * (TEREN.pol + 0.45) } : { x: -x * 2.4, z: zs * 4 };
    return id === this.prima ? { x: -x * 2.9, z: zs * (TEREN.pol + 0.3) } : { x: x * 2.6, z: zs * 7 };
  }
  /** Mjesto na koje se pas vraća između udaraca. */
  doma(id) {
    const tim = this.timOd(id);
    const l = this.ekipe[tim];
    const zs = tim ? 1 : -1;
    return l.length > 1 ? { x: l.indexOf(id) ? 2.7 : -2.7, z: zs * 9.5 } : { x: 0, z: zs * (TEREN.pol + 0.4) };
  }
  /** Od 0 (svjež) do 0,5: duga izmjena umara, a izdržljiv pas to manje osjeti. */
  umor(id) {
    return steg((this.izmjena - 3) * 0.045 * (1.4 - (this.s[id].izdrzljivost || 0)), 0, 0.5);
  }
  get odUdarca() {
    return this.lopta ? this.t - this.lopta.t0 : 0;
  }
  /** Kome loptica ide: onome u ekipi tko je bliži mjestu dočeka. Igrač ima malu prednost pred botom. */
  zaKoga(l, gdje, jeBot = () => false) {
    const e = this.ekipe[1 - l.tim];
    if (e.length < 2) return e[0];
    const N = najboljeMjesto(l);
    const c = (id) => {
      const P = gdje(id) || this.doma(id);
      return Math.hypot(P.x - N.x, P.z - N.z) + (jeBot(id) ? 1.2 : 0);
    };
    return c(e[0]) <= c(e[1]) ? e[0] : e[1];
  }
  /**
   * Udarac u igri. o = { x, z: pas, t: trenutak na putu loptice, naboj: koliko je sekundi pas spremao udarac,
   * trk: 0 = pas stoji, 1 = u punom trku, cx, cz: kamo gađa (−1 do 1, cz = 1 je duboko) }. Vraća novu lopticu (bez `za`).
   */
  udarac(id, v, o, r = Math.random) {
    if (this.faza !== 'let' || this.lopta.g || this.lopta.za !== id) return null;
    const L = this.lopta;
    const s = this.s[id];
    const P = gdjeLopta(L, o.t);
    if (v === 'smec' || (v === 'dr' && P.y > 1.6)) v = P.y > 1.6 ? 'smec' : 'dr';
    const d = Math.hypot(P.x - o.x, P.z - o.z) / this.dohvat(id);
    const q = steg(1 - 0.36 * d * d - 0.3 * (1 - steg(o.naboj / 0.5)) - (P.y < 0.35 ? 0.1 : 0) - 0.3 * steg(o.trk || 0) - (L.v === 'smec' ? 0.14 : 0), 0.05);
    return this.let(id, v, { x: P.x, y: steg(P.y, 0.3, 2.4), z: P.z }, q, o.cx, o.cz || 0, r);
  }
  let(id, v, P, q, cx, cz, r) {
    const tim = this.timOd(id);
    const s = this.s[id];
    const U = UDARCI[v];
    const smjer = tim ? -1 : 1;
    const g = () => r() + r() + r() - 1.5; // oko nule, najviše ±1,5
    const promasuje = ((0.6 + 3.1 * (1 - q)) * (1 + this.umor(id) * 2.5)) / uz(s.preciznost, 0.4) ** 1.4 / this.sire(id) ** 1.3;
    const bx = steg(cx, -1, 1) * (this.sir - 0.75) + g() * promasuje;
    const bz = smjer * Math.max(1.2, U.dub + (v === 'skr' ? 0 : steg(cz, -1, 1) * 1.5) + g() * promasuje * (v === 'skr' ? 0.5 : 1.15));
    const unutra = Math.abs(bx) <= this.sir + 0.06 && Math.abs(bz) <= TEREN.pol + 0.06;
    const mreza = r() < (U.mreza + (1 - q) * 0.1) / uz(s.preciznost, 0.4) / this.sire(id) && v !== 'lob';
    const brzina = U.v * uz(s.snaga, 0.3) * (0.78 + 0.22 * q) * (1 + Math.min(0.35, this.izmjena * 0.03));
    return this.put({ tim, id, v, q }, P, bx, bz, brzina, U, unutra, mreza);
  }
  /** Servis. q = koliko je dobro pogođena mjera (0 do 1), cx = −1 do 1. */
  servis(id, v, q, cx, r = Math.random) {
    if (this.faza !== 'servis' || this.server !== id) return null;
    const tim = this.servira;
    const s = this.s[id];
    const smjer = tim ? -1 : 1;
    const M = this.pocetno(id);
    const strana = -this.stranaServisa;
    const rez = v === 'rez' || this.drugi;
    const U = { ...UDARCI[rez ? 'rez' : 'dr'], a: 10.5, dalje: rez ? 0.55 : 0.6, od: 0.7 };
    const g = () => r() + r() + r() - 1.5;
    const promasuje = ((0.22 + 1.9 * (1 - q)) * (rez ? 0.65 : 1)) / uz(s.preciznost, 0.4) ** 1.4 / this.sire(id) ** 1.3;
    const bx = strana * 2.06 + steg(cx, -1, 1) * 1.45 + g() * promasuje;
    const bz = smjer * (5.1 + g() * promasuje);
    const unutra = bx * strana >= -0.06 && Math.abs(bx) <= TEREN.sir1 + 0.06 && Math.abs(bz) <= TEREN.servis + 0.06;
    const mreza = r() < ((1 - q) * (rez ? 0.12 : 0.3)) / this.sire(id) ** 2;
    const l = this.put({ tim, id, v: rez ? 'rez' : 'dr', q }, { x: M.x, y: 2.3, z: M.z }, bx, bz, (rez ? 17 : 23) * uz(s.snaga, 0.3), U, unutra, mreza);
    return { ...l, s: 1, za: this.prima };
  }
  /** Složi put: do odskoka preko mreže, pa do drugog odskoka. */
  put(o, P, bx, bz, brzina, U, unutra, mreza) {
    if (this.v === 'balon') brzina *= 0.68;
    const smjer = o.tim ? -1 : 1;
    const dx = bx - P.x;
    const dz = bz - P.z;
    const k = steg(-P.z / dz, 0.02, 0.98); // gdje na putu je mreža
    // toliko dugo mora letjeti da prijeđe mrežu
    const treba = TEREN.mreza + TLO + 0.18 - (P.y * (1 - k) + TLO * k);
    const T = Math.max(U.T || 0, Math.hypot(dx, dz) / brzina, treba > 0 ? Math.sqrt((2 * treba) / (U.a * k * (1 - k))) : 0, 0.3);
    let p;
    if (mreza) {
      const xm = P.x + dx * k;
      p = [[0, P.x, P.y, P.z], [T * k, xm, 0.62, -smjer * 0.12], [T * k + 0.55, xm, TLO, -smjer * 0.9]];
    } else {
      const vy = ((P.y - TLO) / T + (U.a * T) / 2) * U.od;
      const T2 = (2 * vy) / U.a;
      p = [[0, P.x, P.y, P.z], [T, bx, TLO, bz], [T + T2, bx + (dx / T) * U.dalje * T2, TLO, bz + (dz / T) * U.dalje * T2]];
    }
    return { ...o, q: r3(o.q), a: U.a, u: unutra && !mreza, g: mreza ? 'mreza' : null, s: 0, p: p.map((a) => a.map(r3)) };
  }
  /** Prihvati lopticu (moju ili s mreže). */
  primi(l) {
    if (this.faza === 'kraj') return;
    this.lopta = { ...l, t0: this.t };
    this.faza = 'let';
    this.izmjena = l.s ? 1 : this.izmjena + 1;
  }
  /** Je li loptica za onoga tko je dočekuje gotova: pala je van, ili je odskočila dvaput. */
  get istekla() {
    const l = this.lopta;
    return this.faza === 'let' && !l.g && this.odUdarca > (l.u ? krajLopte(l) : l.p[1][0]) && !(l.s && !l.u);
  }
  /** Onaj tko dočekuje nije vratio lopticu: bod protivniku, ili njemu ako je pala van. */
  promasaj() {
    if (this.faza !== 'let' || this.lopta.g) return null;
    const l = this.lopta;
    return l.u ? this.dajBod(l.tim, l.s ? 'as' : 'bod') : this.dajBod(1 - l.tim, 'van');
  }
  poslije(sek) {
    this.faza = 'poslije';
    this.doT = this.t + sek;
  }
  dajBod(tim, zasto) {
    const duga = this.izmjena;
    const b = this.bod;
    const tb = this.tiebreak;
    const zlatna = this.v === 'duga' && duga >= 6; // duga izmjena vrijedi dvostruko
    b[tim] += zlatna ? 2 : 1;
    this.izmjena = 0;
    this.drugi = false;
    this.poslije(2.2);
    const treba = tb ? 7 : 4;
    const gem = b[tim] >= treba && (b[tim] - b[1 - tim] >= 2 || (!tb && !!this.f.zlatni));
    if (gem) {
      this.gem[tim]++;
      this.bod = [0, 0];
      this.gotovo = tb || (this.gem[tim] >= this.f.gem && this.gem[tim] - this.gem[1 - tim] >= this.f.razlika);
    }
    return { t: 'bod', tim, zasto, gem, duga, zlatna };
  }
  korak(dt) {
    this.t += dt;
    const l = this.lopta;
    if (this.faza === 'let' && (l.g ? this.odUdarca > krajLopte(l) : l.s && !l.u && this.odUdarca > l.p[1][0])) {
      if (!l.s) return [this.dajBod(1 - l.tim, 'mreza')];
      if (this.drugi) return [this.dajBod(1 - l.tim, 'dvostruka')];
      this.drugi = true;
      this.izmjena = 0;
      this.poslije(1.2);
      return [{ t: 'servis', zasto: l.g || 'van' }];
    }
    if (this.faza === 'poslije' && this.t > this.doT) {
      if (this.gotovo) {
        this.faza = 'kraj';
        return [{ t: 'kraj', tim: this.gem[0] > this.gem[1] ? 0 : 1 }];
      }
      this.faza = 'servis';
      this.lopta = null;
      this.servisOd = this.t;
    }
    return [];
  }
  /** Rezultat gema za ispis, gledano iz ekipe tim: '30 : 15', '40 : P' (prednost). */
  ispis(tim) {
    const a = this.bod[tim];
    const b = this.bod[1 - tim];
    if (this.tiebreak) return `${a} : ${b}`;
    const n = (x, y) => (x >= 3 && y >= 3 ? (x > y ? 'P' : '40') : ['0', '15', '30', '40'][Math.min(x, 3)]);
    return `${n(a, b)} : ${n(b, a)}`;
  }
  // za igrača koji je preuzeo vođenje ili mu je poruka kasnila
  stanje() {
    return { b: this.bod, g: this.gem, d: this.drugi ? 1 : 0 };
  }
  uskladi(o) {
    const par = (a) => (Array.isArray(a) && a.length === 2 ? a.map((n) => Math.max(0, Math.floor(Number(n) || 0))) : null);
    this.bod = par(o?.b) || this.bod;
    this.gem = par(o?.g) || this.gem;
    if (o) this.drugi = !!o.d;
  }
}

/** Bot: trči na mjesto dočeka i udara. Zove ga voditelj za svakog bota. */
export class TenisBot {
  constructor(id, tezina, sjeme = 1) {
    this.id = id;
    this.tezina = tezina;
    this.umOsnovni = [0.12, 0.5, 0.9][tezina] ?? umBota(tezina);
    this.um = this.umOsnovni;
    this.r = rng(sjeme);
    this.x = null;
    this.plan = null;
  }
  oko(k) {
    return (this.r() + this.r() + this.r() - 1.5) * k;
  }
  /** gdje(id) → mjesto drugog psa. Vraća lopticu kad udari, 'm' kad je promašio, inače null. */
  korak(I, dt, gdje = () => null) {
    this.um = I.umZa(this.id, this.umOsnovni, this.tezina);
    const { id, um } = this;
    if (this.x == null) Object.assign(this, I.pocetno(id));
    let kamo = null;
    let v = I.brzina(id) * (0.84 + 0.12 * um);
    if (I.faza === 'let') {
      const l = I.lopta;
      const t = I.odUdarca;
      if (I.naPotezu === id) {
        if (this.plan?.l !== l) {
          this.plan = {
            l, vidi: 0.12 + (1 - um) * 0.34, dx: this.oko((1 - um) * 1.25), dz: this.oko((1 - um) * 1.1),
            pusti: !l.u && this.r() < um + 0.1, mimo: this.r() < (1 - um) * 0.09, naboj: 0.12 + um * 0.35 + this.r() * 0.2,
          };
        }
        const Q = this.plan;
        if (I.istekla) return 'm';
        if (t > Q.vidi) {
          Q.c ||= gdjeDocekati(l, this.x, this.z, v, t);
          kamo = { x: Q.c.x + Q.dx, z: Q.c.z + Q.dz };
        } else v = 0;
        const kad = Q.pusti || Q.mimo ? null : trenutak(l, this.x, this.z, Math.max(0, t - dt), t, I.dohvat(id));
        if (kad != null) return this.udari(I, kad, Q.naboj, gdje);
        this.trk = 0;
      } else kamo = I.doma(id);
    } else {
      kamo = I.pocetno(id);
      v *= 0.8;
      if (I.faza === 'servis' && I.server === id && I.t - I.servisOd > 1.3 && Math.hypot(kamo.x - this.x, kamo.z - this.z) < 0.3) {
        const q = steg(1 - Math.abs(this.oko(0.85 - um * 0.6)), 0.1);
        return I.servis(id, this.r() < 0.75 ? 'dr' : 'rez', q, this.oko(1.1), this.r);
      }
    }
    if (kamo) {
      const dx = kamo.x - this.x;
      const dz = kamo.z - this.z;
      const k = Math.min(1, (v * dt) / (Math.hypot(dx, dz) || 1));
      this.trk = k < 1 ? 1 : 0;
      this.x = steg(this.x + dx * k, -RUB.x, RUB.x);
      this.z = (I.timOd(id) ? 1 : -1) * steg(Math.abs(this.z + dz * k), RUB.mreza, RUB.z);
    }
    return null;
  }
  udari(I, t, naboj, gdje) {
    const { id, um } = this;
    const L = I.lopta;
    const P = gdjeLopta(L, t);
    const drugi = I.ekipe[1 - I.timOd(id)].map((e) => gdje(e) || I.doma(e));
    const px = drugi.reduce((n, p) => n + p.x, 0) / drugi.length;
    const pz = drugi.reduce((n, p) => n + Math.abs(p.z), 0) / drugi.length;
    const n = this.r();
    const kasni = Math.hypot(P.x - this.x, P.z - this.z) > I.dohvat(id) * 0.8;
    const v = (kasni && n < 0.5) || (pz < 6 && n < 0.45) ? 'lob' : pz > 11 && Math.abs(P.z) < 9 && n < 0.05 + um * 0.13 ? 'skr' : n > 0.8 ? 'rez' : 'dr';
    // pametniji bot gađa praznu stranu, slabiji uglavnom sredinu
    const strana = this.r() < um ? -Math.sign(px || this.r() - 0.5) : Math.sign(this.r() - 0.5);
    return I.udarac(id, v, { x: this.x, z: this.z, t, naboj, trk: this.trk, cx: strana * (0.12 + this.r() * 0.78 * um), cz: this.oko(0.5) }, this.r);
  }
}
