// Vožnja na dasci bez Three.js: tlo je visina(x, z), pa isto rade i snježna staza i skatepark.
// Smjer h kao u ostatku igre: (sin h, cos h). ix > 0 je desno, iz > 0 naprijed.
// Voznja vodi i trikove (trikovi.js); igra (daskanje.js) samo crta ono što se ovdje dogodi.
import { Bodovi, TRIKOVI, BALANS, smjer, statiDaske, imeVrtnje, SLOVA, BONUS_SLOVO, BONUS_RIJEC } from './trikovi.js';

const steg = (v, a, b) => Math.max(a, Math.min(b, v));
export const kut = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const PI = Math.PI;

export const FIZ = {
  g: 17, // pad u zraku
  nagib: 9, // koliko nagib ubrzava i koči
  skok: 5.8, // odraz s ravnog
  rub: 2.6, // dodatak za Skok točno na rubu rampe
  najviseVy: 11.5, // ni najbrži pas ne odleti iznad ovoga
  odvoji: 2.2, // nagla promjena nagiba baci dasku u zrak
  vrti: 5.4, // rad/s u zraku
  poravnaj: 4.6, // bez palice se daska sama poravna
  krivo: 0.8, // toliko radijana smije faliti do ravnog doskoka
  pad: 1.15, // s ležanja nakon pada
  milost: 0.45, // s nakon doskoka u kojima Balans još spaja kombinaciju
  korak: 1 / 120,
};
export const VRSTE = {
  // staza vuče niz brijeg: pas sam vozi, a palica skreće
  snijeg: { brzina: 12.5, brzo: 16, koci: 5, vuce: 0.55, skreci: 2.1, vrati: 1.7, najviseH: 1.15, najvise: 21 },
  // park: slobodna vožnja u svim smjerovima
  beton: { brzina: 7.2, brzo: 9.6, koci: 1.2, vuce: 0.8, skreci: 2.9, vrati: 0, najviseH: 0, najvise: 13 },
};

export class Voznja {
  /** teren: { vrsta, visina(x,z), sine, rubovi?(x,z), granice, slova, prijelazi, snjegovici } */
  constructor(teren, { x, z, h = 0, v = 0, atributi, stati } = {}) {
    this.T = teren;
    this.V = VRSTE[teren.vrsta];
    this.st = stati || statiDaske(atributi);
    this.b = new Bodovi(this.st);
    Object.assign(this, { x, z, h, v, y: teren.visina(x, z), vy: 0, vyTla: 0, vx: 0, vz: 0, t: 0 });
    this.na = 'tlo'; // tlo | zrak | sina | pad
    this.rot = 0; // vrtnja u zraku (ide u trik)
    this.vid = 0; // kut koji se samo vidi i sam se vrati na nulu
    this.zrakT = 0;
    this.skokT = -9;
    this.trik = null; // { t, def, tipka, od }
    this.uZraku = []; // trikovi od zadnjeg odraza (vrtnja im diže bodove)
    this.sina = null;
    this.balans = null; // { b, w, t } na tlu
    this.milost = 0;
    this.slova = new Set();
    this.srusio = new Set();
    this.dogadaji = [];
    this.sum = 1;
  }
  javi(tip, o = {}) {
    this.dogadaji.push({ tip, ...o });
  }
  get grupa() {
    return TRIKOVI[this.T.vrsta];
  }
  /** Kut psa kako se vidi. */
  get ry() {
    return this.h + this.rot + this.vid + (this.sina?.okret || 0);
  }
  /** Kretnja psa za pokreti.js. */
  get poza() {
    if (this.na === 'pad') return 'dpad';
    if (this.trik) return this.trik.def.poza;
    if (this.na === 'zrak') return 'dlet';
    if (this.na === 'sina') return this.sina.def.poza;
    if (this.balans) return BALANS.poza;
    return this.brzo ? 'dcuci' : 'dvozi';
  }

  // ---------------------------------------------------------------- tipke
  skoci() {
    this.skokT = this.t;
  }
  /** Potez 1–5. Vraća true kad je nešto napravio (gumb zasvijetli). */
  potez(n, ix = 0, iz = 0) {
    if (this.na === 'pad') return false;
    const s = smjer(ix, iz);
    if (n === 4) {
      this.zeliBalans = this.t;
      if (this.balans) {
        this.krajBalansa(true);
        return true;
      }
      if (this.na === 'tlo') this.pocniBalans();
      return true;
    }
    if (n === 3) {
      this.zeliSinu = { t: this.t, s };
      // već kliže: nova inačica je novi trik
      if (this.na === 'sina') {
        const def = this.grupa[3][s];
        if (def.id === this.sina.def.id || this.t - this.sina.od < 0.3) return false;
        this.sina.def = def;
        this.sina.okret = def.okret;
        this.sina.od = this.t;
        this.novi(def);
      }
      return true;
    }
    if (this.na !== 'zrak' || this.trik) return false;
    if (n === 5) {
      if (!this.b.spreman) return false;
      this.b.potrosi();
    }
    const def = this.grupa[n][s];
    this.trik = { def, tipka: n, od: this.t };
    if (n !== 2) this.novi(def, true);
    return true;
  }
  /** Pusti držani hvat. */
  pusti(n) {
    if (n !== 2 || this.trik?.tipka !== 2) return;
    this.krajHvata();
  }
  krajHvata() {
    const tr = this.trik;
    this.trik = null;
    const d = this.t - tr.od;
    if (d < 0.18) return; // samo dodirnuta daska nije hvat
    this.novi({ ...tr.def, baza: tr.def.baza + Math.round(Math.min(d, 1.6) * 260) }, true);
  }
  novi(def, zrak = false) {
    const s = this.b.dodaj(def);
    if (zrak) this.uZraku.push(s);
    this.javi('trik', { ime: def.ime, b: s.b, poseban: def.baza >= 1600 });
  }

  // ---------------------------------------------------------------- korak
  /** u = { ix, iz }: palica. Dugi dt dijeli na male korake, da sporiji uređaj vozi isto. */
  korak(dt, u) {
    const n = Math.max(1, Math.ceil(dt / FIZ.korak));
    for (let i = 0; i < n; i++) this.mali(dt / n, u);
  }
  mali(dt, u) {
    this.t += dt;
    const sad = this.x;
    const sadZ = this.z;
    this.vid -= steg(this.vid, -5 * dt, 5 * dt);
    if (this.na === 'tlo') this.poTlu(dt, u);
    else if (this.na === 'zrak') this.poZraku(dt, u);
    else if (this.na === 'sina') this.poSini(dt, u);
    else this.lezi(dt);
    this.pokupi(sad, sadZ);
    this.b.mjerac = Math.max(0, this.b.spreman ? 1 : this.b.mjerac - 0.008 * dt);
  }
  nagib(x, z, dx, dz) {
    const e = 0.12;
    const h = this.T.visina(x, z);
    const iza = (h - this.T.visina(x - dx * e, z - dz * e)) / e;
    const ispred = (this.T.visina(x + dx * e, z + dz * e) - h) / e;
    // rub rampe i zid nisu nagib: vrijedi strana na kojoj daska stoji
    if (Math.abs(ispred) > 3.4) return Math.abs(iza) > 3.4 ? 0 : iza;
    return Math.abs(iza) > 3.4 ? ispred : (iza + ispred) / 2;
  }
  poTlu(dt, u) {
    const { V, T } = this;
    const ix = u.ix || 0;
    const iz = u.iz || 0;
    this.brzo = iz > 0.4;
    // skretanje: brža vožnja skreće malo šire
    this.h -= ix * V.skreci * (this.balans ? 0.35 : 1) * (1 - 0.25 * Math.min(1, this.v / V.najvise)) * dt;
    if (V.vrati && Math.abs(ix) < 0.15) this.h -= steg(this.h, -V.vrati * dt, V.vrati * dt);
    if (V.najviseH) this.h = steg(this.h, -V.najviseH, V.najviseH);
    const dx = Math.sin(this.h);
    const dz = Math.cos(this.h);
    const sl = this.nagib(this.x, this.z, dx, dz);
    // bočni nagib okreće dasku nizbrdo (rub staze i cijev je vrate u sredinu)
    this.h -= (FIZ.nagib * this.nagib(this.x, this.z, dz, -dx) * 0.55 * dt) / Math.max(4, this.v);
    const cilj = (iz > 0.4 ? V.brzo : iz < -0.4 ? V.koci : V.brzina) * this.st.brzina;
    const kos = Math.sqrt(1 + sl * sl);
    this.v += (-FIZ.nagib * (sl / kos) + (cilj - this.v) * V.vuce * (iz < -0.4 ? 3 : 1)) * dt;
    this.v = steg(this.v, sl > 0.5 ? -4 : 0.5, V.najvise);
    if (this.v < 0) { // uzbrdo je ponestalo zaleta: daska krene natrag dolje
      this.v = 0.6;
      this.h = kut(this.h + PI);
      this.vid = kut(this.vid - PI);
      if (V.najviseH) this.h = steg(this.h, -V.najviseH, V.najviseH);
    }
    const vh = this.v / kos;
    let nx = this.x + dx * vh * dt;
    let nz = this.z + dz * vh * dt;
    let ny = T.visina(nx, nz);
    // zid ili stepenica: klizi uz nju, a ravno u zid se okrene
    const zid = (y) => y - this.y > 0.14 && y - this.y > 4 * vh * dt;
    if (zid(ny)) {
      if (!zid(T.visina(nx, this.z))) nz = this.z;
      else if (!zid(T.visina(this.x, nz))) nx = this.x;
      else {
        nx = this.x;
        nz = this.z;
        this.h = kut(this.h + PI);
        this.vid = kut(this.vid - PI);
        this.v = Math.min(this.v, 3);
        this.javi('zid');
      }
      ny = T.visina(nx, nz);
      this.v *= 1 - 2 * dt;
      this.vyTla = 0;
    }
    const [gx, gz] = this.uGranice(nx, nz);
    if (this.V.najviseH === 0 && (gx !== nx || gz !== nz)) { // ograda parka: odbij se natrag
      const novi = gx !== nx ? -this.h : PI - this.h;
      this.vid = kut(this.vid + this.h - novi);
      this.h = kut(novi);
      this.v *= 0.75;
      this.javi('zid');
    }
    nx = gx;
    nz = gz;
    const vyTla = (ny - this.y) / dt;
    const skok = this.t - this.skokT < 0.22;
    // na rampi Skok čeka rub, da odraz ispadne točno na vrhu
    const uzRampu = this.vyTla > 1.4;
    if (this.vyTla - vyTla > FIZ.odvoji) {
      this.odraz(this.vyTla + (this.t - this.skokT < 0.42 ? FIZ.rub * this.st.skok : 0), dx * vh, dz * vh, this.t - this.skokT < 0.42);
      return;
    }
    if (skok && !uzRampu) {
      this.odraz(Math.max(0, this.vyTla * 0.5) + FIZ.skok * this.st.skok, dx * vh, dz * vh, false);
      return;
    }
    this.x = nx;
    this.z = nz;
    this.y = ny;
    this.vyTla = vyTla;
    if (this.balans) this.njisi(this.balans, dt, ix, () => this.krajBalansa(false));
    if (this.balans) this.b.kapaj(110 * dt);
    else if (this.milost > 0) {
      this.milost -= dt;
      if (this.milost <= 0) this.spremi();
    }
  }
  uGranice(x, z) {
    const G = this.T.granice;
    return [steg(x, G.x1, G.x2), steg(z, G.z1, G.z2)];
  }
  odraz(vy, vx, vz, naRubu) {
    this.na = 'zrak';
    this.zrakT = 0;
    this.odZ = this.z;
    this.odX = this.x;
    this.rot = 0;
    this.uZraku = [];
    this.trik = null;
    this.skokT = -9;
    this.vy = Math.min(FIZ.najviseVy * this.st.skok, vy);
    this.vx = vx;
    this.vz = vz;
    this.vyTla = 0;
    if (this.balans) this.balans = null;
    // strma rampa (cijev, rub parka): pas odleti ravno gore i vrati se na istu rampu
    const n = this.T.rubovi?.(this.x, this.z);
    if (n) {
      const van = vx * n[0] + vz * n[1];
      if (van > 0.8) {
        this.vx -= n[0] * (van + 0.9);
        this.vz -= n[1] * (van + 0.9);
        const novi = Math.atan2(this.vx, this.vz);
        this.vid = kut(this.h + this.vid - novi);
        this.h = novi;
      }
    }
    this.y += Math.max(0, this.vy) * 0.008;
    this.javi('odraz', { naRubu, vy: this.vy });
  }
  poZraku(dt, u) {
    const { T } = this;
    const ix = u.ix || 0;
    this.zrakT += dt;
    this.vy -= FIZ.g * dt;
    let nx = this.x + this.vx * dt;
    let nz = this.z + this.vz * dt;
    const ny = this.y + this.vy * dt;
    [nx, nz] = this.uGranice(nx, nz);
    // vrtnja: palica vrti, bez nje se daska sama poravna
    if (Math.abs(ix) > 0.25 && !(this.trik && this.trik.tipka === 5)) this.rot -= ix * FIZ.vrti * this.st.okret * dt;
    else this.rot += steg(Math.round(this.rot / PI) * PI - this.rot, -FIZ.poravnaj * dt, FIZ.poravnaj * dt);
    if (this.trik && this.trik.def.traje && this.t - this.trik.od >= this.trik.def.traje) this.trik = null;
    if (this.trik?.tipka === 2) this.b.kapaj(0);
    if (this.uhvatiSinu(nx, nz, ny)) return;
    const tlo = T.visina(nx, nz);
    if (ny > tlo) {
      this.x = nx;
      this.z = nz;
      this.y = ny;
      return;
    }
    if (tlo - this.y > 0.45) { // sa strane u visoku prepreku
      this.vx *= -0.25;
      this.vz *= -0.25;
      this.y = Math.max(ny, T.visina(this.x, this.z));
      return;
    }
    this.x = nx;
    this.z = nz;
    this.y = tlo;
    this.doskok();
  }
  doskok() {
    const vh = Math.hypot(this.vx, this.vz);
    const smj = vh > 0.3 ? Math.atan2(this.vx, this.vz) : this.h;
    const dx = Math.sin(smj);
    const dz = Math.cos(smj);
    const sl = this.nagib(this.x, this.z, dx, dz);
    this.h = smj;
    this.v = steg((vh + this.vy * sl) / Math.sqrt(1 + sl * sl), vh * 0.6, this.V.najvise);
    this.vyTla = this.v * sl / Math.sqrt(1 + sl * sl);
    const pola = Math.round(Math.abs(this.rot) / PI);
    const krivo = Math.abs(Math.abs(this.rot) - pola * PI);
    // hvat koji pas još drži računa se kao gotov, ali zakašnjeli salto ili okret daske je pad
    if (this.trik?.tipka === 2) this.krajHvata();
    const nedovrsen = this.trik && (this.t - this.trik.od) / this.trik.def.traje < 0.82;
    this.trik = null;
    if (krivo > FIZ.krivo || nedovrsen) return this.padni(nedovrsen ? 'trik' : 'krivo');
    const y = this.zrakT;
    this.prijelaz();
    if (pola) {
      if (this.uZraku.length) {
        // vrtnja uz trik: svi trikovi iz tog skoka vrijede više
        for (const s of this.uZraku) {
          const jos = Math.round(s.b * 0.35 * pola);
          s.b += jos;
          this.b.zbroj += jos;
        }
        this.javi('vrtnja', { ime: imeVrtnje(pola) });
      } else this.novi({ id: `v${pola}`, ime: imeVrtnje(pola), baza: 90 + 150 * pola });
    } else if (!this.uZraku.length && y > 0.75) this.novi({ id: 'let', ime: 'Visoki let', baza: 80 });
    this.vid = kut(this.rot + this.vid);
    this.rot = 0;
    this.na = 'tlo';
    this.milost = this.b.niz.length ? FIZ.milost : 0;
    this.javi('doskok', { zrak: y, cist: krivo < 0.2 });
    if (this.t - (this.zeliBalans ?? -9) < 0.4) this.pocniBalans();
  }
  spremi() {
    this.milost = 0;
    const r = this.b.spremi();
    if (r) this.javi('kombo', r);
  }
  padni(zasto) {
    this.na = 'pad';
    this.padT = FIZ.pad;
    this.rot = 0;
    this.vid = 0;
    this.trik = null;
    this.balans = null;
    this.sina = null;
    this.vy = 0;
    this.vyTla = 0;
    this.javi('pad', { zasto, izgubio: this.b.izgubi() });
  }
  lezi(dt) {
    this.padT -= dt;
    this.v *= Math.exp(-2.6 * dt);
    const [x, z] = this.uGranice(this.x + Math.sin(this.h) * this.v * dt, this.z + Math.cos(this.h) * this.v * dt);
    if (this.T.visina(x, z) - this.y < 0.3) {
      this.x = x;
      this.z = z;
    }
    this.y = this.T.visina(this.x, this.z);
    if (this.padT <= 0) {
      this.na = 'tlo';
      this.v = 3;
      this.skokT = -9;
    }
  }

  // ---------------------------------------------------------------- balans i ograda
  pocniBalans() {
    if (this.balans || this.v < 1.5) return;
    this.zeliBalans = -9;
    this.milost = 0;
    this.balans = { b: 0, w: 0, t: 0.7 * this.b.niz.filter((s) => s.id === BALANS.id).length }; // svaki idući u nizu je teži
    this.novi(BALANS);
  }
  krajBalansa(cisto) {
    this.balans = null;
    if (cisto) return this.spremi();
    this.javi('ravnoteza', { izgubio: this.b.izgubi() });
    this.v *= 0.6;
  }
  /** Njihanje: što dulje traje, to je teže. Palica vraća psa u sredinu. */
  njisi(o, dt, ix, pao) {
    o.t += dt;
    const k = this.st.balans;
    // šum je zadan vremenom, da ista vožnja uvijek ispadne ista
    const sum = Math.sin(o.t * 2.3 + this.odZbroj()) * 0.9 + Math.sin(o.t * 5.1) * 0.35;
    o.w += ((o.b * (1.3 + o.t * 0.45) + sum * (0.5 + o.t * 0.12)) * k + ix * 3.6 - o.w * 1.1) * dt;
    o.b += o.w * dt;
    if (Math.abs(o.b) > 1) pao();
  }
  odZbroj() {
    return this.b.trikova * 1.7;
  }
  uhvatiSinu(nx, nz, ny) {
    if (this.vy > 2.2) return false;
    const zeli = this.t - (this.zeliSinu?.t ?? -9) < 0.55;
    const v = Math.hypot(this.vx, this.vz);
    if (v < 1.5) return false;
    for (const s of this.T.sine) {
      if (this.zadnjaSina === s && this.t - this.zadnjaT < 0.35) continue;
      const lx = s.b[0] - s.a[0];
      const lz = s.b[1] - s.a[1];
      const L = Math.hypot(lx, lz);
      const t = ((nx - s.a[0]) * lx + (nz - s.a[1]) * lz) / (L * L);
      if (t < -0.02 || t > 0.97) continue;
      const bok = Math.abs(((nx - s.a[0]) * lz - (nz - s.a[1]) * lx) / L);
      if (bok > (zeli ? 1.15 : 0.4)) continue;
      const y = s.a[2] + (s.b[2] - s.a[2]) * t;
      if (ny > y + (zeli ? 0.5 : 0.12) || this.y < y - (zeli ? 0.45 : 0.2)) continue;
      const uz = (this.vx * lx + this.vz * lz) / (L * v);
      if (Math.abs(uz) < 0.45) continue;
      const nedovrsen = this.trik && this.trik.tipka !== 2 && (this.t - this.trik.od) / this.trik.def.traje < 0.82;
      if (nedovrsen) continue;
      if (this.trik?.tipka === 2) this.krajHvata();
      this.trik = null;
      const def = this.grupa[3][zeli ? this.zeliSinu.s : 'o'];
      this.zeliSinu = null;
      this.prijelaz();
      this.vid = kut(this.rot + this.vid);
      this.rot = 0;
      const smj = uz > 0 ? 1 : -1;
      this.sina = { s, t, L, smj, v: Math.max(5, v), def, okret: def.okret, b: 0, w: 0, od: this.t };
      const h = Math.atan2(lx * smj, lz * smj);
      this.vid = kut(this.vid + this.h - h);
      this.h = h;
      this.na = 'sina';
      this.milost = 0;
      this.novi(def);
      this.javi('sina', { vrsta: s.vrsta });
      return true;
    }
    return false;
  }
  poSini(dt, u) {
    const o = this.sina;
    const { s } = o;
    o.t2 = (o.t2 || 0) + dt;
    o.t += (o.smj * o.v * dt) / o.L;
    const t = steg(o.t, 0, 1);
    this.x = s.a[0] + (s.b[0] - s.a[0]) * t;
    this.z = s.a[1] + (s.b[1] - s.a[1]) * t;
    this.y = s.a[2] + (s.b[2] - s.a[2]) * t;
    this.b.kapaj(260 * dt);
    const skok = this.t - this.skokT < 0.15;
    const kraj = o.t <= 0 || o.t >= 1;
    let pao = false;
    const r = { b: o.b, w: o.w, t: o.t2 - dt };
    this.njisi(r, dt, u.ix || 0, () => { pao = true; });
    o.b = r.b;
    o.w = r.w;
    if (!skok && !kraj && !pao) return;
    this.zadnjaSina = s;
    this.zadnjaT = this.t;
    this.vid = kut(this.vid + o.okret);
    this.sina = null;
    const vx = Math.sin(this.h) * o.v;
    const vz = Math.cos(this.h) * o.v;
    if (pao && !skok && !kraj) this.javi('ravnoteza', { izgubio: this.b.izgubi() });
    this.odraz(skok ? FIZ.skok * 0.92 * this.st.skok : kraj ? 2.4 : 1, vx, vz, false);
  }

  // ---------------------------------------------------------------- skupljanje i prijelazi
  /** Imenovani let (preko potoka, preko kolibe…). */
  prijelaz() {
    for (const p of this.T.prijelazi || []) {
      if (p.preko ? !p.preko(this.odX, this.odZ, this.x, this.z) : !(this.odZ <= p.z1 + 0.6 && this.z >= p.z2)) continue;
      this.novi({ id: `p_${p.id}`, ime: p.ime, baza: p.b });
      this.javi('prijelaz', { ime: p.ime });
    }
  }
  pokupi(px, pz) {
    void px;
    void pz;
    (this.T.slova || []).forEach((s, i) => {
      if (this.slova.has(i) || Math.abs(this.z - s.z) > 1.3 || Math.abs(this.x - s.x) > 1.5) return;
      if (Math.abs(this.y + 0.6 - s.y) > 1.7) return;
      this.slova.add(i);
      const sve = this.slova.size === SLOVA.length;
      this.b.bonus(BONUS_SLOVO + (sve ? BONUS_RIJEC : 0));
      this.javi('slovo', { i, sve });
    });
    (this.T.snjegovici || []).forEach((s, i) => {
      if (this.srusio.has(i) || Math.abs(this.z - s.z) > 1 || Math.abs(this.x - s.x) > 1.1 || this.y > this.T.visina(s.x, s.z) + 1.6) return;
      this.srusio.add(i);
      this.novi({ id: 'snjegovic', ime: 'Snjegović!', baza: 150 });
      if (this.na === 'tlo') this.milost = Math.max(this.milost, FIZ.milost);
      this.javi('snjegovic', { i });
    });
  }
  /** Kraj vožnje: ono što je pas već doskočio se broji, a nedovršeni let ne. */
  zavrsi() {
    if (this.na === 'tlo' || this.na === 'sina') this.spremi();
    return this.b.ukupno;
  }
}
