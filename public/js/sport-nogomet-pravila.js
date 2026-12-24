// Nogomet: zapis za odabir sporta, mjere igrališta i cijela igra (bez Three.js).
import { PROSTOR, SPORT_Y } from './divljina-krajevi.js';
import { uz, statsiBota, rng } from './sport-logika.js';
import { POMOCNICI, POMOCNICI_IDS } from './pomocnici.js';
import { EkipnaIgra, steg, razmak, kutDo, razlikaKuta } from './sport-ekipna.js';

const P = PROSTOR.nogomet;
export const NOGOMET = {
  id: 'nogomet', name: 'Nogomet', icon: '⚽', prostor: 'nogomet',
  opis: 'Dvije ekipe, golmani i jedna lopta. Oduzmi loptu, dodaj suigraču i zabij!',
  kako: ['Priđi lopti i pas je vodi. Pucaj: drži za jači udarac.', 'Uzmi oduzima loptu protivniku. Dodaj šalje loptu suigraču, a bez lopte je traži.', 'Finta: protivnik koji te napadne ostane iza tebe. Igra traje 3 minute.'],
  prijava: { x: P.x - 14, z: P.z + 32 },
  ekipe: 2, po: { min: 1, max: 5, zadano: 3 }, sam: false,
  statsi: { brzina: 3, snaga: 2, preciznost: 2, okretnost: 2, izdrzljivost: 1, taktika: 1 },
  jed: 'golova',
};
export const TEREN = { x: P.x, z: P.z, hx: 33, hz: 20, y: SPORT_Y };
export const GOL = { w: 7, h: 2.6, d: 2 };
export const TRAJE = 180;
const PRODUZETAK = 60;

/** Golmani su uvijek psi iz igre: po jedan u svakom golu, isti kod svih igrača. */
export function golmani(tezina, sjeme) {
  const r = rng(sjeme + 77);
  return [0, 1].map((e) => {
    const dogId = POMOCNICI_IDS[(sjeme + e * 3) % POMOCNICI_IDS.length];
    return { id: `gol${e}`, ime: `🧤 ${POMOCNICI[dogId].ime}`, dogId, ekipa: e, s: statsiBota(tezina, r), bot: true, golman: true };
  });
}

export class NogometIgra extends EkipnaIgra {
  constructor(o) {
    super({ teren: TEREN, trajanje: TRAJE, polumjer: 0.26, ...o });
    this.postava(0);
  }
  get teza() {
    return this.v === 'mjesec' ? 5 : 14;
  }
  gol(ekipa) {
    return { x: this.teren.x + this.smjer(ekipa) * this.teren.hx, z: this.teren.z }; // gol koji ekipa napada
  }
  /** Raspored na početku i nakon gola; prvi do lopte je ekipa koja je primila gol. */
  mjesta(prva) {
    const T = this.teren;
    const out = new Map();
    for (const e of [0, 1]) {
      const s = this.smjer(e);
      const l = this.ekipa(e).filter((p) => !p.golman);
      l.forEach((p, i) => {
        const x = i === 0 ? (e === prva ? 1.6 : 6) : 9 + (i % 2) * 7;
        const z = i === 0 ? 0 : ((i % 2 ? 1 : -1) * (6 + Math.floor((i - 1) / 2) * 5));
        out.set(p.id, { x: T.x - s * x, z: T.z + z, ry: s > 0 ? Math.PI / 2 : -Math.PI / 2 });
      });
      const g = this.ekipa(e).find((p) => p.golman);
      if (g) out.set(g.id, { x: T.x - s * (T.hx - 0.9), z: T.z, ry: s > 0 ? Math.PI / 2 : -Math.PI / 2 });
    }
    return out;
  }
  postava(prva) {
    const T = this.teren;
    this.kod = null;
    this.zaKoga = null;
    Object.assign(this.lopta, { x: T.x, y: T.y + this.polumjer, z: T.z, vx: 0, vy: 0, vz: 0 });
    for (const [id, m] of this.mjesta(prva)) {
      const p = this.poId.get(id);
      Object.assign(p, { ...m, vx: 0, vz: 0, mirDo: 0, primaOd: 0 });
    }
  }

  // ------------------------------------------------------------ lopta i gol
  rupa(L) {
    return Math.abs(L.z - this.teren.z) < GOL.w / 2 - 0.1 && L.y < this.teren.y + GOL.h;
  }
  prolaz(L, stoji) {
    const T = this.teren;
    const dx = Math.abs(L.x - T.x);
    if (dx < T.hx) return false;
    if (stoji) {
      // lopta je već u mreži: mreža je zaustavi
      if (dx > T.hx + GOL.d - 0.3) {
        L.x = T.x + Math.sign(L.x - T.x) * (T.hx + GOL.d - 0.3);
        L.vx *= -0.1;
        L.vz *= 0.3;
      }
      return false;
    }
    if (dx < T.hx + this.polumjer || !this.rupa(L)) return false;
    const e = L.x > T.x ? 0 : 1;
    this.rez[e] += 1;
    const tko = this.zadnji?.golman ? null : this.zadnji;
    if (tko && tko.ekipa === e) tko.golovi += 1;
    this.javi('gol', { e, id: tko?.id || '', auto: !!tko && tko.ekipa !== e });
    this.stankaDo = this.t + 3.2;
    this.kod = null;
    if (this.v === 'prvi3' && this.doKraja(e, 3)) return true;
    if (this.t > TRAJE) {
      this.trajanje = Math.min(this.trajanje, this.t); // zlatni gol
      return true;
    }
    this.nakonGola(1 - e);
    return true;
  }
  nakonGola(prva) {
    this.ceka = () => {
      this.postava(prva);
      this.javi('centar', { prva });
      this.stankaDo = this.t + 0.8;
    };
  }
  /** Vođenje je preuzeto usred slavlja: lopta je u golu, a gol je već upisan. */
  preuzmi() {
    const dx = this.lopta.x - this.teren.x;
    if (this.kod || Math.abs(dx) < this.teren.hx || this.t > TRAJE) return;
    this.stankaDo = Math.max(this.stankaDo, this.t + 0.5);
    this.nakonGola(dx > 0 ? 1 : 0);
  }
  istek() {
    if (this.t < this.stankaDo && this.trajanje === TRAJE) return;
    if (this.rez[0] === this.rez[1] && this.trajanje === TRAJE) {
      this.trajanje = TRAJE + PRODUZETAK;
      this.javi('produzetak');
      return;
    }
    this.gotovo = true;
  }

  /** Brzu loptu pas ne može samo „pokupiti”: golman je mora obraniti, a ostali je propuste. */
  smijeUzeti(p) {
    const v = Math.hypot(this.lopta.vx, this.lopta.vz);
    return p === this.zaKoga || v < (p.golman ? 8 : p.ekipa === this.zadnji?.ekipa ? 17 : 12.5);
  }

  // ------------------------------------------------------------ šut
  /** Kamo ide udarac: kamo pas gleda, a ako gleda prema golu, lopta ide unutar stativa. */
  sut(p, k) {
    const G = this.gol(p.ekipa);
    let ry = p.ry;
    const nadGolom = Math.abs(razlikaKuta(kutDo(p, G), p.ry));
    if (nadGolom < 0.75) {
      // gdje bi pravac pogleda prešao gol-liniju, zadržano unutar stativa
      const d = Math.abs(G.x - p.x);
      const zz = steg(p.z + Math.tan(steg(razlikaKuta(p.ry, G.x > p.x ? Math.PI / 2 : -Math.PI / 2), -1.2, 1.2)) * d * (G.x > p.x ? -1 : 1), G.z - GOL.w / 2 + 0.55, G.z + GOL.w / 2 - 0.55);
      ry = kutDo(p, { x: G.x, z: zz });
    }
    const greska = ((1 - p.s.preciznost) * (0.09 + Math.max(0, k - 0.8) * 0.45)) / this.sire(p);
    ry += (this.r() - 0.5) * 2 * greska;
    const v = (13 + 13 * k) * uz(p.s.snaga) * (this.v === 'super' ? 1.35 : 1);
    this.pusti(p, Math.sin(ry) * v, (1.2 + 3.6 * k) * (this.v === 'mjesec' ? 0.8 : 1), Math.cos(ry) * v);
    this.zaKoga = null;
    this.obranjen = null;
    this.sutAt = this.t;
    this.javi('sut', { id: p.id, k: Math.round(k * 10) / 10 });
    return true;
  }

  // ------------------------------------------------------------ botovi
  bot(p, dt) {
    if (p.golman) return this.golman(p, dt);
    if (this.kod === p) return this.saLoptom(p, dt);
    const o = this.kod;
    if (!o) {
      if (this.poLoptu(p)) {
        const c = this.gdjeCeLopta(steg(razmak(p, this.lopta) / 9, 0, 0.7));
        return this.idi(p, c.x, c.z, dt);
      }
      return this.naMjesto(p, dt, this.zadnji?.ekipa === p.ekipa);
    }
    if (o.ekipa === p.ekipa) return this.naMjesto(p, dt, true);
    if (o.golman) return this.naMjesto(p, dt, false);
    if (this.poLoptu(p)) {
      // stani između psa s loptom i svog gola, pa pokušaj oduzeti
      const moj = this.gol(1 - p.ekipa);
      const d = razmak(p, o);
      const c = { x: o.x + o.vx * 0.25 + Math.sign(moj.x - o.x) * 0.9, z: o.z + o.vz * 0.25 };
      this.idi(p, c.x, c.z, dt);
      if (d < 1.7 && this.t > p.misliAt) {
        p.misliAt = this.t + 0.35 + (1 - this.um) * 1.1 * this.r();
        this.potez(p.id, 'oduzmi');
      }
      return;
    }
    this.naMjesto(p, dt, false);
  }
  /** Mjesto bez lopte: u napadu se otvori, u obrani čuva protivnika. */
  naMjesto(p, dt, napad) {
    const T = this.teren;
    const s = this.smjer(p.ekipa);
    const l = this.ekipa(p.ekipa).filter((q) => !q.golman && q !== this.kod);
    const n = l.indexOf(p);
    const L = this.lopta;
    if (napad) {
      const strana = n % 2 ? 1 : -1;
      const dub = n >= 3 ? -9 : 7 + (n % 3) * 3.5;
      const x = steg(L.x + s * dub, T.x - T.hx + 5, T.x + T.hx - 5);
      const z = steg(L.z * 0.25 + T.z * 0.75 + strana * (7 + (n > 1 ? 5 : 0)) + Math.sin(this.t * 0.7 + p.i * 2) * 2.5, T.z - T.hz + 2, T.z + T.hz - 2);
      return this.idi(p, x, z, dt, { trci: Math.hypot(x - p.x, z - p.z) > 4 });
    }
    const prot = this.igraci.filter((q) => q.ekipa !== p.ekipa && !q.golman && q !== this.kod);
    const c = prot[n % Math.max(1, prot.length)];
    const moj = this.gol(1 - p.ekipa);
    const cilj = c ? { x: c.x * 0.72 + moj.x * 0.28, z: c.z * 0.8 + moj.z * 0.2 } : { x: (L.x + moj.x) / 2, z: (L.z + moj.z) / 2 };
    this.idi(p, cilj.x, cilj.z, dt, { trci: razmak(p, cilj) > 3 });
  }
  saLoptom(p, dt) {
    const G = this.gol(p.ekipa);
    const d = razmak(p, G);
    const s = this.smjer(p.ekipa);
    let bliz = null;
    let bd = 1e9;
    for (const o of this.igraci) {
      if (o.ekipa === p.ekipa || o.golman) continue;
      const q = razmak(o, p);
      if (q < bd && (o.x - p.x) * s > -1) {
        bd = q;
        bliz = o;
      }
    }
    // prema golu, a oko protivnika koji stoji na putu
    let cz = steg(p.z, G.z - 9, G.z + 9) * 0.6 + G.z * 0.4;
    if (bliz && bd < 5) cz = p.z + (p.z >= bliz.z ? 1 : -1) * 6;
    this.idi(p, p.x + s * 8, cz, dt);
    if (this.t < p.misliAt) return;
    p.misliAt = this.t + 0.18 + (1 - this.um) * 0.55 * (0.5 + this.r());
    const g = this.ekipa(1 - p.ekipa).find((q) => q.golman);
    const domet = 11 + this.um * 7;
    if (d < domet && Math.abs(p.z - G.z) < 13 && (!this.presjek(p, G, 0.8) || d < 7 || this.r() < 0.2)) {
      const kut = g && g.z > G.z ? -1 : 1;
      const zz = G.z + kut * (GOL.w / 2 - 0.7 - (1 - this.um) * this.r() * 2.2);
      return this.potez(p.id, 'sut', steg(0.35 + d / 28 + (this.r() - 0.5) * (1 - this.um), 0.25, 0.95), kutDo(p, { x: G.x, z: zz }));
    }
    if (bd < 3.2) {
      const q = this.primatelj(p);
      const trazi = q && this.t < q.traziDo;
      if (q && (trazi || this.r() < 0.35 + this.um * 0.4) && this.sloboda(q) > 2.5 && !this.presjek(p, q)) return this.potez(p.id, 'dodaj', 0, kutDo(p, q));
      if (bd < 2 && this.r() < this.um * 0.5) this.potez(p.id, 'finta');
    } else {
      const q = this.ekipa(p.ekipa).find((x) => x !== p && this.t < x.traziDo);
      if (q && !this.presjek(p, q)) return this.potez(p.id, 'dodaj', 0, kutDo(p, q));
    }
  }

  // ------------------------------------------------------------ golman
  golman(p, dt) {
    const T = this.teren;
    const L = this.lopta;
    const moj = this.gol(1 - p.ekipa);
    const van = Math.sign(T.x - moj.x);
    if (this.kod === p) {
      this.idi(p, moj.x + van * 2.6, moj.z, dt, { trci: false });
      if (this.t > p.uzeoAt + 1.1) {
        let naj = null;
        for (const q of this.ekipa(p.ekipa)) if (q !== p && (!naj || this.sloboda(q) + (this.t < q.traziDo ? 5 : 0) > this.sloboda(naj))) naj = q;
        const cilj = naj || { x: T.x, z: T.z };
        p.ry = kutDo(p, cilj);
        const d = razmak(p, cilj);
        const v = steg(8 + d * 0.55, 10, 19);
        this.pusti(p, Math.sin(p.ry) * v, 1.5 + d * 0.09, Math.cos(p.ry) * v);
        this.zaKoga = naj;
        this.zaDo = this.t + 2.5;
        p.primaOd = this.t + 1.5;
        this.javi('dodaj', { id: p.id });
      }
      return;
    }
    // izađi po loptu koja miruje pred golom
    const doGola = Math.hypot(L.x - moj.x, L.z - moj.z);
    if (!this.kod && doGola < 7 && Math.hypot(L.vx, L.vz) < 6) return this.idi(p, L.x, L.z, dt);
    // lopta leti prema golu, a golman je nakon kratke reakcije već prati
    const ide = !this.kod && L.vx * -van > 6;
    const reagira = ide && this.t > (this.sutAt ?? -9) + 0.42 - this.um * 0.2;
    let cz = moj.z + (L.z - moj.z) * steg(2.2 / Math.max(2.2, doGola * 0.35), 0.15, 0.6);
    if (ide && !reagira) cz = p.z;
    else if (ide) cz = L.z + L.vz * steg((Math.abs(L.x - moj.x) - 1) / Math.max(1, Math.abs(L.vx)), 0, 1.5);
    cz = steg(cz, moj.z - GOL.w / 2 + 0.3, moj.z + GOL.w / 2 - 0.3);
    const v = (ide ? 4.6 + this.um * 2.4 : 3.2) * uz(p.s.okretnost);
    const cx = moj.x + van * 0.9;
    p.vx = steg((cx - p.x) * 5, -v, v);
    p.vz = steg((cz - p.z) * 8, -v, v);
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.trci = Math.abs(p.vz) > 4;
    p.ry += razlikaKuta(kutDo(p, L), p.ry) * (1 - Math.exp(-dt * 8));
    // obrana: jednom po udarcu
    if (!ide || this.obranjen === p || Math.abs(L.x - p.x) > 0.9) return;
    this.obranjen = p;
    const dz = Math.abs(L.z - p.z);
    const doseg = 1.15 + 0.55 * p.s.okretnost;
    const brz = Math.hypot(L.vx, L.vz);
    const sansa = dz > doseg || L.y - T.y > 2.3 ? 0 : steg(1.25 - brz / 48 - (dz / doseg) * 0.35 + (this.um - 0.65) * 0.35 - (this.v === 'super' ? 0.15 : 0), 0.1, 0.96);
    if (this.r() > sansa) return;
    this.javi('obrana', { id: p.id });
    if (brz < 19 || this.r() < 0.4) this.uzmi(p);
    else {
      L.vx = van * (4 + this.r() * 5);
      L.vz = (L.z >= moj.z ? 1 : -1) * (3 + this.r() * 5);
      L.vy = 2.5;
      L.x = p.x + van * 0.6;
      this.zadnji = p;
      p.primaOd = this.t + 0.5;
    }
  }
}
