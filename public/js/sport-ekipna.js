// Zajednička osnova igara s loptom (nogomet, košarka…): tko vodi loptu, oduzimanje, dodavanje, kretanje
// botova i zapis stanja za mrežu. Čista logika bez Three.js; računa je samo voditelj utakmice.
// Pojedini sport nasljeđuje EkipnaIgra i doda svoje: pogodak, golmana, šut na koš…
import { uz, umBota, rng } from './sport-logika.js';
import { pomocZa, popusti } from './sport-lakse.js';

export const steg = (v, a, b) => Math.max(a, Math.min(b, v));
export const razmak = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const kutDo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export const razlikaKuta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
// koliko misle protivnici kad se igra protiv botova: bot vidi cijeli teren i ne okreće se krivo, pa mora misliti sporije
const UM_PROTIVNIKA = [0.18, 0.44, 0.84];
const z2 = (n) => Math.round(n * 100) / 100;

export class EkipnaIgra {
  /**
   * teren: { x, z, hx, hz, y } sredina, pola duljine (po x), pola širine i visina tla
   * sastav: [{ id, ekipa, s, bot, golman }], tezina 0–2, sjeme, trajanje u sekundama
   * p: postavke utakmice; po njima se zna koliko igra pomaže igraču i vrijedi li zabavno pravilo (sport-varijante.js)
   */
  constructor({ teren, sastav, tezina = 1, sjeme = 1, trajanje = 180, polumjer = 0.24, p = null }) {
    this.teren = teren;
    this.tezina = tezina;
    this.protivBotova = p?.nacin === 'botovi';
    this.pomoc = pomocZa(p || { tezina });
    this.v = p?.varijanta || '';
    this.umOsnovni = umBota(tezina);
    this.um = this.umOsnovni;
    this.r = rng(sjeme);
    this.trajanje = trajanje;
    this.t = 0;
    this.rez = [0, 0];
    this.polumjer = polumjer;
    this.igraci = sastav.map((n, i) => ({
      id: n.id, i, ekipa: n.ekipa, bot: n.bot, golman: !!n.golman, s: n.s,
      x: teren.x, z: teren.z, vx: 0, vz: 0, ry: 0, trci: false,
      dy: 0, mirDo: 0, krajFinte: 0, oduzimaOd: 0, primaOd: 0, misliAt: 0, traziDo: 0, golovi: 0,
    }));
    this.poId = new Map(this.igraci.map((p) => [p.id, p]));
    this.lopta = { x: teren.x, y: teren.y + polumjer, z: teren.z, vx: 0, vy: 0, vz: 0 };
    this.kod = null; // igrač koji vodi loptu
    this.zadnji = null; // tko ju je zadnji dirao
    this.zaKoga = null; // kome je dodana (bot je tada čeka)
    this.dogadaji = []; // što se dogodilo od zadnje poruke, za zvuk i natpise
    this.stankaDo = 0;
    this.gotovo = false;
  }
  javi(v, d = {}) {
    this.dogadaji.push({ v, ...d });
  }
  uzmiDogadaje() {
    const d = this.dogadaji;
    this.dogadaji = [];
    return d;
  }
  smjer(ekipa) {
    return ekipa === 0 ? 1 : -1; // plavi napadaju prema +x
  }
  ekipa(e) {
    return this.igraci.filter((p) => p.ekipa === e);
  }
  uTerenu(p, rub = 0.4) {
    const T = this.teren;
    p.x = steg(p.x, T.x - T.hx + rub, T.x + T.hx - rub);
    p.z = steg(p.z, T.z - T.hz + rub, T.z + T.hz - rub);
  }

  // ------------------------------------------------------------ jedan korak (dt u sekundama)
  korak(dt) {
    if (this.gotovo) return;
    this.t += dt;
    const stoji = this.t < this.stankaDo;
    if (!stoji && this.ceka) {
      const f = this.ceka;
      this.ceka = null;
      f();
    }
    for (const p of this.igraci) {
      if (!p.bot) continue;
      this.um = this.umPsa(p);
      stoji ? this.stani(p, dt) : this.bot(p, dt);
    }
    this.um = this.umOsnovni;
    this.razmakni();
    this.loptaKorak(dt, stoji);
    if (!stoji) {
      this.primanje();
      this.pravila(dt);
    }
    if (this.t >= this.trajanje && !this.ceka) this.istek();
  }
  pravila() {}
  /** Koliko pogodaka prednosti znači da ekipa botova bježi. */
  get bijeg() {
    return 2;
  }
  /** Botovi koji vode popuste, a suigrači igrača uvijek igraju pristojno. */
  umPsa(p) {
    if (!this.protivBotova) return this.umOsnovni;
    if (p.ekipa === 0) return Math.max(0.6, this.umOsnovni);
    const jedan = this.igraci.filter((q) => q.ekipa === 1 && !q.golman).length === 1 ? 0.72 : 1; // jedan na jedan nema tko pomoći
    return popusti((UM_PROTIVNIKA[this.tezina] ?? this.umOsnovni) * jedan, this.tezina, this.rez[1] - this.rez[0], this.bijeg);
  }
  /** Koliko je igraču sve malo šire i sigurnije; bot nema pomoći. */
  sire(p) {
    return p.bot ? 1 : this.pomoc.sire;
  }
  /** Igra do određenog rezultata: pogodak koji ga dosegne završava utakmicu. */
  doKraja(e, koliko) {
    if (this.rez[e] < koliko) return false;
    this.trajanje = Math.min(this.trajanje, this.t);
    return true;
  }
  istek() {
    this.gotovo = true;
  }

  // ------------------------------------------------------------ kretanje botova
  brzinaPsa(p, trci = true) {
    return (trci ? 8 : 4.3) * uz(p.s.brzina) * (this.kod === p ? 0.93 : 1) * (this.t < p.mirDo ? 0.25 : 1);
  }
  stani(p, dt) {
    const k = Math.exp(-dt * 8);
    p.vx *= k;
    p.vz *= k;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
  }
  idi(p, x, z, dt, { trci = true, gledaj = null } = {}) {
    const dx = x - p.x;
    const dz = z - p.z;
    const d = Math.hypot(dx, dz);
    const v = Math.min(this.brzinaPsa(p, trci), d * 5);
    const k = 1 - Math.exp(-dt * 7 * uz(p.s.ubrzanje));
    p.vx += ((d > 0.05 ? (dx / d) * v : 0) - p.vx) * k;
    p.vz += ((d > 0.05 ? (dz / d) * v : 0) - p.vz) * k;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.trci = Math.hypot(p.vx, p.vz) > 4.6;
    this.uTerenu(p);
    const cilj = gledaj ? kutDo(p, gledaj) : Math.hypot(p.vx, p.vz) > 0.5 ? Math.atan2(p.vx, p.vz) : p.ry;
    p.ry += razlikaKuta(cilj, p.ry) * (1 - Math.exp(-dt * 10));
  }
  razmakni() {
    for (const a of this.igraci) {
      if (!a.bot) continue;
      for (const b of this.igraci) {
        if (a === b) continue;
        const d = razmak(a, b);
        if (d > 0.95 || d < 1e-4) continue;
        const k = ((0.95 - d) / d) * (b.bot ? 0.5 : 1);
        a.x += (a.x - b.x) * k;
        a.z += (a.z - b.z) * k;
      }
    }
  }

  // ------------------------------------------------------------ lopta
  /** Gdje je lopta dok je pas vodi: tik ispred njuške. */
  mjestoVodenja(p) {
    return { x: p.x + Math.sin(p.ry) * 0.85, y: this.teren.y + this.polumjer, z: p.z + Math.cos(p.ry) * 0.85 };
  }
  loptaKorak(dt, stoji) {
    const L = this.lopta;
    const T = this.teren;
    if (this.kod) {
      const m = this.mjestoVodenja(this.kod);
      const k = 1 - Math.exp(-dt * 18);
      const px = L.x;
      const pz = L.z;
      L.x += (m.x - L.x) * k;
      L.z += (m.z - L.z) * k;
      L.y = m.y;
      L.vx = (L.x - px) / Math.max(dt, 1e-3);
      L.vz = (L.z - pz) / Math.max(dt, 1e-3);
      L.vy = 0;
      return;
    }
    // u malim koracima, da brz udarac ne proleti kroz ogradu ili koš
    const n = Math.max(1, Math.ceil((Math.hypot(L.vx, L.vy, L.vz) * dt) / 0.2));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      L.vy -= this.teza * h;
      L.x += L.vx * h;
      L.y += L.vy * h;
      L.z += L.vz * h;
      const dno = T.y + this.polumjer;
      if (L.y < dno) {
        L.y = dno;
        L.vy = L.vy < -1.2 ? -L.vy * this.odskok : 0;
      }
      if (L.y <= dno + 0.02) {
        const k = Math.exp(-h * this.trenje);
        L.vx *= k;
        L.vz *= k;
      }
      if (this.prolaz(L, stoji)) return;
      const rx = T.hx - this.polumjer;
      const rz = T.hz - this.polumjer;
      if (Math.abs(L.x - T.x) > rx && !this.rupa(L)) {
        L.x = T.x + Math.sign(L.x - T.x) * rx;
        L.vx *= -0.62;
      }
      if (Math.abs(L.z - T.z) > rz) {
        L.z = T.z + Math.sign(L.z - T.z) * rz;
        L.vz *= -0.62;
      }
    }
  }
  /** Koliko brzo lopta pada. */
  get teza() {
    return 14;
  }
  get odskok() {
    return 0.55;
  }
  get trenje() {
    return 0.75;
  }
  /** Sport: je li lopta prošla kroz gol ili koš (true prekida let). */
  prolaz() {
    return false;
  }
  /** Sport: na tom mjestu ograde nema (gol). */
  rupa() {
    return false;
  }
  visinaPrimanja() {
    return 1.1;
  }
  primanje() {
    if (this.kod) return;
    const L = this.lopta;
    let naj = null;
    let nd = 1e9;
    for (const p of this.igraci) {
      if (this.t < p.primaOd || this.t < p.mirDo || !this.smijeUzeti(p)) continue;
      const d = razmak(p, L);
      const doseg = (p.golman ? 1.1 : 0.95) + (this.zaKoga === p ? 0.35 : 0);
      if (d < doseg && L.y - this.teren.y < this.visinaPrimanja(p) && d < nd) {
        naj = p;
        nd = d;
      }
    }
    if (naj) this.uzmi(naj);
  }
  smijeUzeti() {
    return true;
  }
  uzmi(p) {
    this.kod = p;
    this.zadnji = p;
    this.zaKoga = null;
    p.uzeoAt = this.t;
    p.misliAt = this.t + 0.25 + (1 - this.um) * 0.5;
    this.javi('ima', { id: p.id });
  }
  /** Lopta kreće s njuške zadanom brzinom. */
  pusti(p, vx, vy, vz) {
    const m = this.mjestoVodenja(p);
    Object.assign(this.lopta, { x: m.x, y: Math.max(m.y, this.lopta.y), z: m.z, vx, vy, vz });
    this.kod = null;
    this.zadnji = p;
    p.primaOd = this.t + 0.45;
  }

  // ------------------------------------------------------------ potezi
  /** Potez igrača ili bota. vrsta: 'sut' (k = jačina 0–1), 'dodaj', 'oduzmi', 'finta', 'trazi'. */
  potez(id, vrsta, k = 0, ry = null) {
    const p = this.poId.get(id);
    if (!p || this.gotovo || this.t < this.stankaDo || this.t < p.mirDo) return false;
    if (Number.isFinite(ry)) p.ry = ry;
    if (vrsta === 'sut') return this.kod === p && this.sut(p, steg(Number(k) || 0, 0, 1));
    if (vrsta === 'dodaj') return this.kod === p && this.dodaj(p);
    if (vrsta === 'oduzmi') return this.kod !== p && this.oduzmi(p);
    if (vrsta === 'finta') return this.finta(p);
    if (vrsta === 'trazi') {
      p.traziDo = this.t + 1.5;
      return true;
    }
    return false;
  }
  sut() {
    return false;
  }
  finta(p) {
    if (this.kod !== p || this.t < p.krajFinte + 2.2) return false;
    p.krajFinte = this.t + 0.55 * uz(p.s.okretnost, 0.4);
    this.javi('finta', { id: p.id });
    return true;
  }
  get dosegOduzimanja() {
    return 1.9;
  }
  get sansaOduzimanja() {
    return 0.62;
  }
  oduzmi(p) {
    if (this.t < p.oduzimaOd) return false;
    p.oduzimaOd = this.t + 1.1;
    const o = this.kod;
    if (!o || o.ekipa === p.ekipa || o.golman || razmak(p, o) > this.dosegOduzimanja * (0.6 + 0.4 * this.sire(p))) return false;
    // finta: protivnik proleti pokraj psa i na trenutak stane
    if (this.t < o.krajFinte) {
      p.mirDo = this.t + 0.9;
      this.javi('prosao', { id: o.id, od: p.id });
      return false;
    }
    const snaga = this.sansaOduzimanja * uz(p.s.snaga, 0.4) * uz(1 - o.s.okretnost, 0.4) * (p.bot ? 0.55 + this.um * 0.45 : this.sire(p));
    if (this.r() > snaga) {
      p.mirDo = this.t + 0.3;
      this.javi('promasio', { id: p.id });
      return false;
    }
    o.mirDo = this.t + 0.5;
    o.primaOd = this.t + 0.9;
    this.uzmi(p);
    this.javi('oduzeo', { id: p.id, od: o.id });
    return true;
  }
  /** Kome dodati: suigrač prema kojem pas gleda, slobodan i ne predaleko. */
  primatelj(p) {
    let naj = null;
    let nb = -1e9;
    for (const q of this.ekipa(p.ekipa)) {
      if (q === p || q.golman) continue;
      const d = razmak(p, q);
      if (d < 1.5) continue;
      const kut = Math.abs(razlikaKuta(kutDo(p, q), p.ry));
      let b = -kut * 9 - Math.abs(d - 11) * 0.25 + this.sloboda(q) * 0.8 + (this.t < q.traziDo ? 9 : 0);
      if (this.presjek(p, q)) b -= 6;
      if (b > nb) {
        nb = b;
        naj = q;
      }
    }
    return naj;
  }
  /** Koliko je najbliži protivnik daleko (najviše 6 m). */
  sloboda(p) {
    let d = 6;
    for (const o of this.igraci) if (o.ekipa !== p.ekipa) d = Math.min(d, razmak(o, p));
    return d;
  }
  /** Stoji li protivnik na putu između dvije točke. */
  presjek(a, b, sirina = 1.1) {
    const ex = a.ekipa;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const l2 = dx * dx + dz * dz || 1;
    return this.igraci.some((o) => {
      if (o.ekipa === ex || o.golman) return false;
      const t = ((o.x - a.x) * dx + (o.z - a.z) * dz) / l2;
      return t > 0.08 && t < 0.95 && Math.hypot(a.x + dx * t - o.x, a.z + dz * t - o.z) < sirina;
    });
  }
  dodaj(p) {
    const q = this.primatelj(p);
    if (!q) {
      // nema kome: lopta naprijed, pa trk za njom
      this.pusti(p, Math.sin(p.ry) * 11, 1, Math.cos(p.ry) * 11);
      p.primaOd = this.t + 0.3;
      this.javi('dodaj', { id: p.id });
      return true;
    }
    const d0 = razmak(p, q);
    const v = this.brzinaDodavanja(d0);
    const tt = d0 / v;
    const greska = (1 - p.s.preciznost) * 0.09 * (this.r() - 0.5) * 2 * (p.bot ? 1.6 - this.um * 0.6 : 1 / this.sire(p));
    const ry = kutDo(p, { x: q.x + q.vx * tt * 0.8, z: q.z + q.vz * tt * 0.8 }) + greska;
    this.pusti(p, Math.sin(ry) * v, this.lukDodavanja(d0, v), Math.cos(ry) * v);
    this.zaKoga = q;
    this.zaDo = this.t + tt + 1.2;
    this.javi('dodaj', { id: p.id, za: q.id });
    return true;
  }
  brzinaDodavanja(d) {
    return steg(8 + d * 0.65, 9, 20);
  }
  lukDodavanja() {
    return 0.6;
  }

  // ------------------------------------------------------------ botovi
  /** Zajedničko za botove bez lopte: najbliži ide po loptu, ostali na svoja mjesta. */
  poLoptu(p) {
    if (this.zaKoga && this.t > this.zaDo) this.zaKoga = null;
    if (this.zaKoga?.ekipa === p.ekipa) return this.zaKoga === p;
    const L = this.gdjeCeLopta();
    let naj = null;
    let nd = 1e9;
    for (const q of this.ekipa(p.ekipa)) {
      if (q.golman) continue;
      const d = razmak(q, L) * (q.bot ? 1 : 1.15);
      if (d < nd) {
        nd = d;
        naj = q;
      }
    }
    return naj === p || (!naj?.bot && razmak(p, L) < nd + 3 && this.drugi(p, naj));
  }
  // kad je igraču najbliže, prvi bot svejedno krene s njim
  drugi(p, prvi) {
    let nd = 1e9;
    let naj = null;
    for (const q of this.ekipa(p.ekipa)) {
      if (q === prvi || q.golman || !q.bot) continue;
      const d = razmak(q, this.lopta);
      if (d < nd) {
        nd = d;
        naj = q;
      }
    }
    return naj === p;
  }
  gdjeCeLopta(t = 0.45) {
    const L = this.lopta;
    const c = { x: L.x + L.vx * t, z: L.z + L.vz * t };
    this.uTerenu(c);
    return c;
  }
  bot() {}

  // ------------------------------------------------------------ mreža
  stanje() {
    const L = this.lopta;
    return {
      l: [L.x, L.y, L.z, L.vx, L.vy, L.vz].map(z2),
      k: this.kod ? this.kod.i : -1,
      z: this.zadnji ? this.zadnji.i : -1,
      b: this.igraci.filter((p) => p.bot).map((p) => [p.i, z2(p.x), z2(p.z), z2(p.ry), p.trci ? 1 : 0]),
      r: this.rez, t: z2(this.t), s: z2(this.stankaDo), j: this.trajanje, ...this.dodatnoStanje(),
    };
  }
  dodatnoStanje() {
    return {};
  }
  primiStanje(m) {
    const L = this.lopta;
    [L.x, L.y, L.z, L.vx, L.vy, L.vz] = m.l;
    this.kod = this.igraci[m.k] || null;
    this.zadnji = this.igraci[m.z] || null;
    for (const [i, x, z, ry, trci] of m.b) if (this.igraci[i]) Object.assign(this.igraci[i], { x, z, ry, trci: !!trci });
    this.rez = m.r;
    this.t = m.t;
    this.stankaDo = m.s;
    this.trajanje = m.j;
  }
}
