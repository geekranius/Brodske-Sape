// „Zvijezde Velikog Psa”: pet zadataka koje pas može riješiti sam ili s prijateljima.
//  iskra   — zvjezdana iskra bježi po krugu, a kad se umori, pas je dodirne
//  ples    — kamenje zasvijetli nekim redom, pa pas stane na njega istim redom
//  straza  — sjene dolaze ugasiti kristal, lavež ih tjera; treba izdržati sve valove
//  pratnja — zvijezda ide putem samo dok je pas blizu, a sjene na putu treba otjerati
//  crta    — pas nosi svjetlo od zvijezde do zvijezde i tako na tlu nacrta sliku
// Čista logika bez Three.js. Računa je pas koji je zadatak počeo, a drugima šalje slika().

export const DOHVAT = { iskra: 1.9, ples: 1.35, sjena: 5.5, pratnja: 6.5, crta: 2 };
export const IGRE = {
  iskra: { ime: 'Uhvati iskru', icon: '✨', kratko: 'Trči za iskrom. Brzo se umori: tada je dodirni.' },
  ples: { ime: 'Ples zvijezda', icon: '💫', kratko: 'Gledaj kojim redom kamenje zasvijetli, pa stani na njega istim redom.' },
  straza: { ime: 'Čuvaj svjetlo', icon: '🔮', kratko: 'Priđi sjenama i zalaj ([B]) prije nego popiju svjetlo.' },
  pratnja: { ime: 'Otprati zvijezdu', icon: '🌠', kratko: 'Ostani blizu zvijezde. Kad je sjene zaustave, zalaj ([B]).' },
  crta: { ime: 'Nacrtaj zvijezdama', icon: '✏️', kratko: 'Dotakni svjetlo i odnesi ga do sljedeće zvijezde prije nego izblijedi.' },
};
export const SVJETALA = 5; // koliko svjetla ima kristal
const GLEDA = 0.75; // koliko dugo svijetli jedan kamen
const STOJI = 0.3; // koliko pas mora stati na kamen (tko samo pretrči, ne griješi)
const PIJE = 5; // sekundi da sjena popije jedno svjetlo
const RUB_SJENE = 6; // sjena stane ovoliko od kristala

const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const r1 = (v) => Math.round(v * 10) / 10;

/** Kamenje za ples: krug oko središta, malo nepravilan, kao zviježđe. */
export function kamenje(s) {
  const n = s.kamenja || 6;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + 0.4;
    const r = (s.r || 12) * (i % 2 ? 0.5 : 0.62);
    return { x: s.x + Math.cos(a) * r, z: s.z + Math.sin(a) * r };
  });
}

export class ZvjezdaniZadatak {
  constructor(korak, rnd = Math.random) {
    this.k = korak;
    this.rnd = rnd;
    this.t = 0;
    this.gotovo = false;
    this.dogadaji = []; // što se dogodilo od zadnjeg čitanja: ['ulov', x, z]…
    this.sjene = [];
    this.idS = 0;
    this[`novi_${korak.igra}`]();
  }

  javi(...d) { this.dogadaji.push(d); }
  uzmiDogadaje() { return this.dogadaji.splice(0); }

  korak(dt, psi) {
    if (this.gotovo || !psi.length) return;
    this.t += dt;
    this[this.k.igra](dt, psi);
  }

  zavrsi() {
    this.gotovo = true;
    this.javi('kraj', this.k.x, this.k.z);
  }

  // ------------------------------------------------------------ iskra
  novi_iskra() {
    this.n = 0;
    this.i = { x: this.k.x, z: this.k.z, vx: 0, vz: 0 };
    this.odmor = false;
    this.faza = 2.4;
    this.odUlova = 0;
  }

  iskra(dt, psi) {
    const { i, k } = this;
    this.odUlova += dt;
    const blizi = psi.reduce((a, p) => (d2(p, i) < d2(a, i) ? p : a));
    const d = d2(blizi, i);
    if (d < DOHVAT.iskra && this.odUlova > 0.8) {
      this.n++;
      this.javi('ulov', i.x, i.z);
      if (this.n >= k.count) return this.zavrsi();
      // iskra odskoči na drugu stranu kruga
      const a = Math.atan2(blizi.z - k.z, blizi.x - k.x) + Math.PI + (this.rnd() - 0.5);
      i.x = k.x + Math.cos(a) * k.r * 0.7;
      i.z = k.z + Math.sin(a) * k.r * 0.7;
      i.vx = i.vz = 0;
      this.odmor = false;
      this.faza = 2.2;
      this.odUlova = 0;
      return;
    }
    this.faza -= dt;
    if (this.faza <= 0) {
      this.odmor = !this.odmor;
      this.faza = this.odmor ? 1.7 : 1.8 + this.rnd();
    }
    // što dulje traje, to je iskra sporija: nitko ne ostane bez nje
    const brz = (this.odmor ? 0.7 : d < 10 ? 7 : 2.2) * Math.max(0.35, 1 - this.odUlova / 45);
    let dx = 0;
    let dz = 0;
    for (const p of psi) {
      const q = Math.max(0.5, d2(p, i));
      if (q < 12) { dx += (i.x - p.x) / (q * q); dz += (i.z - p.z) / (q * q); }
    }
    let l = Math.hypot(dx, dz);
    if (l < 1e-3) { dx = Math.cos(this.t * 0.9); dz = Math.sin(this.t * 0.9); l = 1; }
    dx /= l; dz /= l;
    const ox = i.x - k.x;
    const oz = i.z - k.z;
    const o = Math.hypot(ox, oz);
    if (o > k.r * 0.75 && dx * ox + dz * oz > 0) {
      // uz rub klizi u stranu u koju već ide
      const s = Math.sign(ox * dz - oz * dx) || 1;
      dx = (-oz / o) * s - (ox / o) * 0.35;
      dz = (ox / o) * s - (oz / o) * 0.35;
    }
    const u = 1 - Math.exp(-dt * 6);
    i.vx += (dx * brz - i.vx) * u;
    i.vz += (dz * brz - i.vz) * u;
    i.x += i.vx * dt;
    i.z += i.vz * dt;
    const n = Math.hypot(i.x - k.x, i.z - k.z);
    if (n > k.r) { i.x = k.x + ((i.x - k.x) / n) * k.r; i.z = k.z + ((i.z - k.z) / n) * k.r; }
  }

  // ------------------------------------------------------------ ples
  novi_ples() {
    this.kam = kamenje(this.k);
    this.kolo = 0;
    this.novoKolo();
  }

  novoKolo(isti = false) {
    if (!isti) {
      this.red = [];
      while (this.red.length < this.k.kola[this.kolo]) {
        const i = Math.floor(this.rnd() * this.kam.length);
        if (i !== this.red.at(-1)) this.red.push(i);
      }
    }
    this.gleda = true;
    this.ft = -1.2;
    this.dalje = 0;
    this.stoji = null;
    this.stojiOd = 0;
    this.zadnji = null; // zadnji pogođeni kamen (svijetli dok je pas na njemu)
    this.stari = null; // kamenje na kojem je netko već stajao: to nije pogreška
  }

  /** Koji kamen sada svijetli (dok pokazuje red), ili −1. */
  svijetli() {
    if (!this.gleda || this.ft < 0) return -1;
    const i = Math.floor(this.ft / GLEDA);
    return this.ft % GLEDA < GLEDA * 0.72 ? this.red[i] ?? -1 : -1;
  }

  ples(dt, psi) {
    if (this.gleda) {
      const prije = Math.floor(this.ft / GLEDA);
      this.ft += dt;
      const sad = Math.floor(this.ft / GLEDA);
      if (this.ft >= 0 && sad !== prije && sad < this.red.length) this.javi('ton', this.red[sad]);
      if (sad >= this.red.length) { this.gleda = false; this.javi('tvoj red'); }
      return;
    }
    // prednost ima točan kamen: prijatelj koji stoji na krivom ne smije zakloniti točan korak
    const na = this.kam.map((q, i) => i).filter((i) => psi.some((p) => d2(p, this.kam[i]) < DOHVAT.ples));
    const cilj = this.red[this.dalje];
    this.stari = new Set((this.stari ? [...this.stari] : na).filter((i) => na.includes(i)));
    if (this.zadnji != null && !na.includes(this.zadnji)) this.zadnji = null;
    const sad = na.includes(cilj) ? cilj : na.find((i) => !this.stari.has(i)) ?? null;
    if (sad !== this.stoji) { this.stoji = sad; this.stojiOd = 0; }
    if (sad == null) return;
    this.stojiOd += dt;
    if (this.stojiOd < STOJI) return;
    if (sad === cilj) {
      this.dalje++;
      this.zadnji = sad;
      this.stari.add(sad);
      this.stoji = null;
      this.stojiOd = 0;
      this.javi('tocno', sad);
      if (this.dalje < this.red.length) return;
      this.kolo++;
      if (this.kolo >= this.k.kola.length) return this.zavrsi();
      this.javi('kolo', this.kolo);
      this.novoKolo();
    } else if (this.stojiOd > STOJI * 2) {
      this.javi('krivo', sad);
      this.novoKolo(true);
    }
  }

  // ------------------------------------------------------------ sjene (straža i pratnja)
  dodajSjenu(x, z) {
    this.sjene.push({ id: ++this.idS, x, z, pije: 0 });
  }

  /** Lavež na mjestu: otjera sjene koje su blizu. */
  lavez(x, z) {
    if (this.gotovo) return 0;
    const ostaju = this.sjene.filter((s) => d2(s, { x, z }) > DOHVAT.sjena);
    const n = this.sjene.length - ostaju.length;
    for (const s of this.sjene) if (!ostaju.includes(s)) this.javi('sjena', s.x, s.z);
    this.sjene = ostaju;
    return n;
  }

  novi_straza() {
    this.val = 0;
    this.svj = SVJETALA;
    this.ceka = 2.5;
    this.zaDoci = 0;
  }

  straza(dt, psi) {
    const { k } = this;
    if (this.ceka > 0) {
      this.ceka -= dt;
      if (this.ceka > 0) return;
      this.zaDoci = Math.round(k.valovi[this.val] * (1 + 0.5 * (Math.min(4, psi.length) - 1)));
      this.sljedeca = 0;
      this.kut = this.rnd() * 6.28;
      this.javi('val', this.val + 1);
    }
    this.sljedeca -= dt;
    if (this.zaDoci > 0 && this.sljedeca <= 0) {
      // svaka sljedeća dođe s druge strane, ali ne točno iza leđa
      this.kut += 1.3 + this.rnd() * 1.1;
      this.dodajSjenu(k.x + Math.cos(this.kut) * (k.r + 1), k.z + Math.sin(this.kut) * (k.r + 1));
      this.zaDoci--;
      this.sljedeca = 2.6 / (1 + 0.35 * (Math.min(4, psi.length) - 1));
    }
    for (const s of this.sjene) {
      const o = d2(s, k);
      if (o > RUB_SJENE) {
        s.x -= ((s.x - k.x) / o) * 1.7 * dt;
        s.z -= ((s.z - k.z) / o) * 1.7 * dt;
      } else if ((s.pije += dt) > PIJE) {
        s.pije = 0;
        this.svj--;
        this.javi('popila', this.svj);
        if (this.svj <= 0) {
          // isti val ispočetka, s punim svjetlom
          this.sjene = [];
          this.svj = SVJETALA;
          this.zaDoci = 0;
          this.ceka = 3.5;
          this.javi('ugaslo');
          return;
        }
      }
    }
    if (this.zaDoci <= 0 && !this.sjene.length) {
      this.val++;
      if (this.val >= k.valovi.length) return this.zavrsi();
      this.svj = Math.min(SVJETALA, this.svj + 1);
      this.ceka = 2.5;
      this.javi('obranjeno', this.val);
    }
  }

  novi_pratnja() {
    this.i = { x: this.k.put[0].x, z: this.k.put[0].z };
    this.tocka = 1;
    this.ide = false;
  }

  pratnja(dt, psi) {
    const { i, k } = this;
    const uz = psi.some((p) => d2(p, i) < DOHVAT.pratnja);
    if (uz !== this.ide) { this.ide = uz; this.javi(uz ? 'ide' : 'ceka', i.x, i.z); }
    if (this.sjene.length || !uz) return;
    const c = k.put[this.tocka];
    const d = d2(c, i);
    const s = 3.6 * dt;
    if (d > s) {
      i.x += ((c.x - i.x) / d) * s;
      i.z += ((c.z - i.z) / d) * s;
      return;
    }
    i.x = c.x;
    i.z = c.z;
    this.javi('tocka', this.tocka);
    if (this.tocka >= k.put.length - 1) return this.zavrsi();
    if (c.sjene) {
      const a0 = this.rnd() * 6.28;
      for (let n = 0; n < c.sjene; n++) this.dodajSjenu(i.x + Math.cos(a0 + (n / c.sjene) * 6.28) * 3.4, i.z + Math.sin(a0 + (n / c.sjene) * 6.28) * 3.4);
      this.javi('zasjeda', i.x, i.z);
    }
    this.tocka++;
  }

  // ------------------------------------------------------------ crta
  novi_crta() {
    this.n = 0;
    this.pokusaj = 0;
    this.naPocetak();
  }

  /** Svjetlo čeka na zvijezdi od koje kreće sljedeća crta. */
  naPocetak() {
    const [a] = this.k.crte[this.n];
    this.i = { x: this.k.tocke[a].x, z: this.k.tocke[a].z };
    this.nosi = false;
    this.ostalo = 1;
  }

  crta(dt, psi) {
    const { i, k } = this;
    const [a, b] = k.crte[this.n];
    const p = psi.reduce((x, y) => (d2(y, i) < d2(x, i) ? y : x));
    if (!this.nosi) {
      if (d2(p, i) > DOHVAT.crta) return;
      this.nosi = true;
      this.javi('nosi', i.x, i.z);
    }
    // svjetlo ide za najbližim psom, pa ga prijatelji mogu predati jedan drugome
    const u = 1 - Math.exp(-dt * 9);
    i.x += (p.x - i.x) * u;
    i.z += (p.z - i.z) * u;
    const cilj = k.tocke[b];
    if (d2(p, cilj) < DOHVAT.crta) {
      this.n++;
      this.pokusaj = 0;
      this.javi('crta', cilj.x, cilj.z, this.n);
      if (this.n >= k.crte.length) { i.x = cilj.x; i.z = cilj.z; return this.zavrsi(); }
      return this.naPocetak();
    }
    // svaki novi pokušaj ima više vremena
    this.ostalo -= dt / ((d2(k.tocke[a], cilj) / 3.6 + 2.5) * (1 + 0.4 * this.pokusaj));
    if (this.ostalo > 0) return;
    this.pokusaj++;
    this.javi('blijedi', i.x, i.z);
    this.naPocetak();
  }

  // ------------------------------------------------------------ za druge pse i za ekran
  /** Gdje se zadatak sada odvija (strelica, udaljenost). */
  gdje() {
    return this.i ? { x: this.i.x, z: this.i.z } : { x: this.k.x, z: this.k.z };
  }

  dio() {
    const { k } = this;
    if (this.gotovo) return 1;
    if (k.igra === 'iskra') return this.n / k.count;
    if (k.igra === 'ples') return (this.kolo + (this.gleda ? 0 : this.dalje / this.red.length)) / k.kola.length;
    if (k.igra === 'crta') return this.n / k.crte.length;
    if (k.igra === 'straza') return this.val / k.valovi.length;
    return (this.tocka - 1) / (k.put.length - 1);
  }

  slika() {
    const o = { p: Math.round(this.dio() * 100) };
    if (this.gotovo) o.g = 1;
    if (this.i) o.i = [r1(this.i.x), r1(this.i.z)];
    if (this.k.igra === 'iskra') { o.n = this.n; o.o = this.odmor ? 1 : 0; }
    if (this.k.igra === 'crta') { o.n = this.n; o.c = this.nosi ? 1 : 0; o.f = r1(this.ostalo); }
    if (this.k.igra === 'ples') { o.l = this.svijetli(); o.d = this.gleda ? -1 : this.dalje; o.m = this.red.length; o.zd = this.zadnji ?? -1; o.n = this.kolo; }
    if (this.k.igra === 'straza') { o.v = this.svj; o.n = this.val; }
    if (this.k.igra === 'straza' || this.k.igra === 'pratnja') o.s = this.sjene.slice(0, 24).map((s) => [s.id, r1(s.x), r1(s.z)]);
    return o;
  }
}
