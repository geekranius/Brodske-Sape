// Košarka: zapis za odabir sporta, mjere igrališta i cijela igra (bez Three.js).
import { PROSTOR, SPORT_Y } from './divljina-krajevi.js';
import { uz } from './sport-logika.js';
import { EkipnaIgra, steg, razmak, kutDo, razlikaKuta } from './sport-ekipna.js';

const P = PROSTOR.kosarka;
export const KOSARKA = {
  id: 'kosarka', name: 'Košarka', icon: '🏀', prostor: 'kosarka',
  opis: 'Koševi za dva i tri poena, zakucavanja, blokade i dodavanja.',
  kako: ['Pucaj: drži i pusti kad je mjera u zelenom polju. Tik do koša pas zakucava.', 'Bez lopte: Uzmi krade loptu, a Blok skače u obranu. Dodaj šalje loptu suigraču.', 'Lažnjak: protivnik ostane iza tebe. Igra traje 3 minute.'],
  prijava: { x: P.x - 14, z: P.z - 23 },
  ekipe: 2, po: { min: 1, max: 3, zadano: 2 }, sam: true,
  statsi: { preciznost: 3, skok: 2, brzina: 2, okretnost: 2, snaga: 1, izdrzljivost: 1 },
  jed: 'poena',
};
export const TEREN = { x: P.x, z: P.z, hx: 17, hz: 10, y: SPORT_Y };
export const KOS = { odRuba: 1.7, h: 2.75, r: 0.42 }; // obruč: od ruba terena, visina i polumjer
export const TRICA = 7; // m od koša
const IZNOSI = 2.5; // s nakon primljenog koša u kojima se lopta ne može oteti
export const ZAKUCAJ = 2.3; // bliže od ovoga pas zakucava
export const TRAJE = 180;
export const TRENING = 60;
/** Mjera šuta: puni se 1 s; zeleno polje je oko ove točke. */
export const MJERA = 0.72;
/** Pola širine zelenog polja: precizan pas i bliži šut imaju šire. */
export const zeleno = (preciznost, d, sire = 1) => steg(0.115 * uz(preciznost, 0.4) - Math.max(0, d - 3) * 0.006, 0.03, 0.14) * sire;
export const BRZI_SUT = 0.2;
/** Vjerojatnost pogotka za puštenu mjeru k s udaljenosti d. U zelenom uvijek pogodi. */
export function sansaSuta(k, d, preciznost, sire = 1) {
  // kratak dodir je brzi šut: bez mjere, pa odlučuju preciznost psa i udaljenost
  const van = k < BRZI_SUT ? 0.08 : Math.abs(k - MJERA) - zeleno(preciznost, d, sire);
  if (van <= 0) return 1;
  return steg(0.62 * uz(preciznost, 0.4) * (0.6 + 0.4 * sire) - van * 1.9 - Math.max(0, d - 4) * 0.035, 0.04, 0.75);
}

export class KosarkaIgra extends EkipnaIgra {
  constructor(o) {
    const sam = !!o.trening;
    super({ teren: TEREN, trajanje: sam ? TRENING : TRAJE, polumjer: 0.24, ...o });
    this.sam = sam;
    this.niz = { e: -1, n: 0 }; // „Vrući niz”: koliko je koševa ista ekipa dala zaredom
    this.postava();
  }
  get bijeg() {
    return 5;
  }
  /** Koliko blizu koša pas zakucava; na Mjesecu doleti izdaleka. */
  get zakucaj() {
    return this.v === 'mjesec' ? 4.6 : ZAKUCAJ;
  }
  get odskok() {
    return 0.72;
  }
  get trenje() {
    return 0.5;
  }
  kos(ekipa) {
    const T = this.teren;
    return { x: T.x + this.smjer(ekipa) * (T.hx - KOS.odRuba), z: T.z, y: T.y + KOS.h };
  }
  mjesta() {
    const T = this.teren;
    const out = new Map();
    for (const e of [0, 1]) {
      const s = this.smjer(e);
      this.ekipa(e).forEach((p, i) => out.set(p.id, { x: T.x - s * (i ? 6 : 2.2), z: T.z + (i ? (i % 2 ? 5 : -5) : 0), ry: (s * Math.PI) / 2 }));
    }
    return out;
  }
  postava() {
    const T = this.teren;
    for (const [id, m] of this.mjesta()) Object.assign(this.poId.get(id), { ...m, vx: 0, vz: 0 });
    // sudačka lopta: visoko u zrak na sredini
    Object.assign(this.lopta, { x: T.x, y: T.y + 1.2, z: T.z, vx: 0, vy: 7.5, vz: (this.r() - 0.5) * 2 });
  }
  mjestoVodenja(p) {
    // tapkanje: lopta skakuće pokraj psa
    // u skoku je lopta u šapama i ide uvis s psom
    if (p.dy > 0.12) return { x: p.x + Math.sin(p.ry) * 0.45, y: this.teren.y + p.dy + 0.95, z: p.z + Math.cos(p.ry) * 0.45 };
    const ry = p.ry - 0.5;
    const h = this.t < (p.drziDo || 0) ? 1.05 : 0.24 + Math.abs(Math.sin(this.t * 7.5)) * 0.62;
    return { x: p.x + Math.sin(ry) * 0.8, y: this.teren.y + h, z: p.z + Math.cos(ry) * 0.8 };
  }
  visinaPrimanja(p) {
    return 1.35 + 0.8 * p.s.skok + Math.max(this.t < (p.blokDo || 0) ? 0.7 : 0, Math.min(1, p.dy) * 0.7);
  }
  smijeUzeti(p) {
    if (this.let) return false; // šut u zraku
    return !(this.samoEkipa != null && this.t < this.samoDo && p.ekipa !== this.samoEkipa);
  }
  uzmi(p) {
    // poslije koša loptu se iznosi u miru, inače bi je onaj tko je zabio odmah oteo i zabio opet
    this.iznosi = this.samoEkipa === p.ekipa && this.t < this.samoDo ? p : null;
    this.iznosiDo = this.t + IZNOSI;
    this.samoEkipa = null;
    super.uzmi(p);
  }
  oduzmi(p) {
    if (this.iznosi && this.iznosi === this.kod && this.t < this.iznosiDo) return false;
    return super.oduzmi(p);
  }

  /** Branič na putu do koša uspori psa s loptom; finta ga na trenutak oslobodi. */
  kontakt(p) {
    if (this.kod !== p || this.t < p.krajFinte + 0.5) return 1;
    const K = this.kos(p.ekipa);
    const o = this.igraci.find((q) => q.ekipa !== p.ekipa && this.t >= q.mirDo && razmak(q, p) < 1.7 && Math.abs(razlikaKuta(kutDo(p, q), kutDo(p, K))) < 1.1);
    return o ? steg(0.42 * uz(p.s.snaga, 0.4) * uz(1 - o.s.snaga, 0.4), 0.3, 0.7) : 1;
  }
  brzinaPsa(p, trci) {
    return super.brzinaPsa(p, trci) * this.kontakt(p);
  }

  // ------------------------------------------------------------ šut
  sut(p, k) {
    const K = this.kos(p.ekipa);
    const d = razmak(p, K);
    p.ry = kutDo(p, K);
    const blizu = this.igraci.filter((o) => o.ekipa !== p.ekipa && razmak(o, p) < 2.3);
    const zak = d < this.zakucaj;
    // blok: branič koji je skočio na vrijeme
    for (const o of blizu) {
      if (this.t >= (o.blokDo || 0) || this.r() > (zak ? 0.5 : 0.8) * uz(o.s.skok, 0.4) * uz(1 - p.s.skok, 0.4)) continue;
      const van = this.r() * 6.28;
      this.pusti(p, Math.sin(van) * 5, 4, Math.cos(van) * 5);
      this.lopta.y = this.teren.y + 1.6;
      p.primaOd = this.t + 0.8;
      this.javi('blok', { id: o.id, od: p.id });
      return true;
    }
    const smeta = blizu.length ? 0.12 * Math.max(...blizu.map((o) => 2.3 - razmak(o, p))) : 0;
    const sansa = zak ? 0.96 - smeta * 1.6 : sansaSuta(k, d, p.s.preciznost, this.sire(p)) - smeta;
    const ide = this.r() < sansa;
    const poena = d > TRICA ? 3 : 2;
    // let do obruča (ili do njegova ruba kad promaši)
    const a = this.r() * 6.28;
    const cilj = ide ? K : { x: K.x + Math.cos(a) * (KOS.r + 0.12), z: K.z + Math.sin(a) * (KOS.r + 0.12), y: K.y };
    const y0 = this.teren.y + (zak ? 2.3 : 1.3 + Math.min(1, p.dy));
    const T = zak ? 0.3 + Math.max(0, d - ZAKUCAJ) * 0.09 : 0.62 + d * 0.052;
    this.pusti(p, 0, 0, 0);
    Object.assign(this.lopta, { x: p.x + Math.sin(p.ry) * 0.5, y: y0, z: p.z + Math.cos(p.ry) * 0.5 });
    Object.assign(this.lopta, { vx: (cilj.x - this.lopta.x) / T, vz: (cilj.z - this.lopta.z) / T, vy: (cilj.y - y0) / T + 7 * T });
    this.let = { do: this.t + T, ide, poena, p, K, zak };
    p.primaOd = this.t + T;
    this.javi(zak ? 'zakucava' : 'sut', { id: p.id, z: !zak && Math.abs(k - MJERA) <= zeleno(p.s.preciznost, d, this.sire(p)) ? 1 : 0, b: k < BRZI_SUT ? 1 : 0, d: Math.round(d * 10) / 10 });
    return true;
  }
  blok(p) {
    if (this.kod === p || this.t < (p.blokOd || 0)) return false;
    p.blokOd = this.t + 1.2;
    p.blokDo = this.t + 0.5;
    this.javi('skok', { id: p.id });
    return true;
  }
  potez(id, vrsta, k, ry) {
    const p = this.poId.get(id);
    if (vrsta === 'blok') return !!p && !this.gotovo && this.t >= this.stankaDo && this.t >= p.mirDo && this.blok(p);
    if (vrsta === 'drzi') {
      if (p) p.drziDo = this.t + 1.5;
      return true;
    }
    return super.potez(id, vrsta, k, ry);
  }
  loptaKorak(dt, stoji) {
    const L = this.let;
    super.loptaKorak(dt, stoji);
    if (!L || this.let !== L || this.t < L.do) return;
    this.let = null;
    const B = this.lopta;
    if (!L.ide) {
      const a = Math.atan2(B.x - L.K.x, B.z - L.K.z) + (this.r() - 0.5);
      const v = 2 + this.r() * 3;
      Object.assign(B, { vx: Math.sin(a) * v - this.smjer(L.p.ekipa) * 1.5, vz: Math.cos(a) * v, vy: 2.5 + this.r() * 2 });
      this.javi('obruc', { id: L.p.id });
      return;
    }
    const e = L.p.ekipa;
    this.niz = { e, n: this.niz.e === e ? this.niz.n + 1 : 1 };
    const vatra = this.v === 'vatra' ? Math.min(2, this.niz.n - 1) : 0;
    const poena = L.poena + vatra;
    this.rez[e] += poena;
    L.p.golovi += poena;
    Object.assign(B, { x: L.K.x, z: L.K.z, y: L.K.y, vx: 0, vz: 0, vy: L.zak ? -6 : -2 });
    this.javi('kos', { e, id: L.p.id, n: poena, tri: L.poena === 3 ? 1 : 0, vatra, zak: L.zak ? 1 : 0 });
    if (this.v === 'prvi11') this.doKraja(e, 11);
    // loptu ima ekipa koja je primila koš
    this.samoEkipa = this.sam ? null : 1 - e;
    this.samoDo = this.t + 4;
    if (this.trajanje > TRAJE && !this.sam) this.trajanje = this.t; // produžetak: prvi koš odlučuje
  }
  // „Vrući niz” mora preživjeti i kad igru počne voditi drugi igrač
  dodatnoStanje() {
    return this.v === 'vatra' ? { n: [this.niz.e, this.niz.n] } : {};
  }
  primiStanje(m) {
    super.primiStanje(m);
    if (Array.isArray(m.n)) this.niz = { e: m.n[0], n: m.n[1] };
  }
  get sansaOduzimanja() {
    return 0.42;
  }
  get dosegOduzimanja() {
    return 1.75;
  }
  brzinaDodavanja(d) {
    return steg(9 + d * 0.5, 10, 17);
  }
  lukDodavanja(d, v) {
    return 7 * (d / v) + 0.4;
  }
  istek() {
    if (this.let) return;
    if (!this.sam && this.rez[0] === this.rez[1] && this.trajanje === TRAJE) {
      this.trajanje = TRAJE + 60;
      this.javi('produzetak');
      return;
    }
    this.gotovo = true;
  }

  // ------------------------------------------------------------ botovi
  bot(p, dt) {
    if (this.kod === p) return this.saLoptom(p, dt);
    const o = this.kod;
    if (!o) {
      const L = this.let ? this.let.K : this.gdjeCeLopta(0.4);
      const smije = this.smijeUzeti(p) || this.let;
      if (smije && (this.let ? this.t % 3 < 2.4 && this.poLoptu(p) : this.poLoptu(p))) return this.idi(p, L.x - (this.let ? this.smjer(this.let.p.ekipa) * 1.4 : 0), L.z, dt);
      return this.zadnji?.ekipa === p.ekipa && this.samoEkipa == null ? this.otvori(p, dt) : this.cuvaj(p, dt);
    }
    return o.ekipa === p.ekipa ? this.otvori(p, dt) : this.cuvaj(p, dt);
  }
  otvori(p, dt) {
    const K = this.kos(p.ekipa);
    const n = this.ekipa(p.ekipa).filter((q) => q !== this.kod).indexOf(p);
    const a = (n % 2 ? 1 : -1) * (0.75 + 0.35 * Math.sin(this.t * 0.6 + p.i * 2.3));
    const R = 4.6 + 3 * (0.5 + 0.5 * Math.sin(this.t * 0.43 + p.i));
    this.idi(p, K.x - this.smjer(p.ekipa) * Math.cos(a) * R, K.z + Math.sin(a) * R, dt, { gledaj: this.kod });
  }
  cuvaj(p, dt) {
    const moji = this.ekipa(p.ekipa);
    const prot = this.ekipa(1 - p.ekipa);
    const c = prot[moji.indexOf(p) % Math.max(1, prot.length)];
    const K = this.kos(1 - p.ekipa);
    if (!c) return this.idi(p, K.x, K.z, dt);
    const ima = this.kod === c;
    const d = razmak(c, K);
    const k = Math.min(0.9, (ima ? 1.15 : 2) / Math.max(1, d));
    this.idi(p, c.x + (K.x - c.x) * k, c.z + (K.z - c.z) * k, dt, { gledaj: c });
    if (!ima || razmak(p, c) > 1.9 || this.t < p.misliAt) return;
    p.misliAt = this.t + 0.5 + (1 - this.um) * 1.4 * this.r();
    if (this.t < (c.drziDo || 0) || d < 3.2) {
      if (this.r() < 0.3 + this.um * 0.45) this.blok(p);
    } else if (this.r() < 0.25 + this.um * 0.35) this.potez(p.id, 'oduzmi');
  }
  saLoptom(p, dt) {
    const K = this.kos(p.ekipa);
    const d = razmak(p, K);
    // započet šut: stoji i pusti kad je mjera puna
    if (p.sutAt) {
      this.idi(p, p.x, p.z, dt, { gledaj: K });
      if (this.t < p.sutAt) return;
      p.sutAt = 0;
      const greska = (this.r() + this.r() - 1) * (0.42 - this.um * 0.27);
      return this.potez(p.id, 'sut', steg(MJERA + greska, 0, 1), kutDo(p, K));
    }
    let bliz = null;
    let bd = 1e9;
    for (const o of this.ekipa(1 - p.ekipa)) if (razmak(o, p) < bd) {
      bd = razmak(o, p);
      bliz = o;
    }
    const uz_ = bliz && bd < 3 && (bliz.x - p.x) * this.smjer(p.ekipa) > -0.3;
    const cz = uz_ ? p.z + (p.z >= bliz.z ? 1 : -1) * 5 : K.z;
    this.idi(p, K.x - this.smjer(p.ekipa) * 0.9, cz, dt);
    if (this.t < p.misliAt) return;
    p.misliAt = this.t + 0.2 + (1 - this.um) * 0.5 * (0.5 + this.r());
    if (d < this.zakucaj) return this.potez(p.id, 'sut', MJERA, kutDo(p, K));
    const dugo = this.t - p.uzeoAt;
    if (d < 8.8 && (bd > 1.9 || dugo > 2.5) && this.r() < 0.42 + (d < 5 ? 0.2 : 0)) {
      p.sutAt = this.t + 0.55;
      p.drziDo = this.t + 0.6;
      return;
    }
    const q = this.primatelj(p);
    if (q && (this.t < q.traziDo || (bd < 2.4 && this.r() < 0.3 + this.um * 0.3)) && !this.presjek(p, q, 0.8)) return this.potez(p.id, 'dodaj', 0, kutDo(p, q));
    if (bd < 1.8 && this.r() < this.um * 0.5) this.potez(p.id, 'finta');
  }
}
