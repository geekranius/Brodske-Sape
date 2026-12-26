// Energija psa (⚡): troši se trkom, skokom, plivanjem i kopanjem, a puni hodom, odmorom i hranom.
// Koliko je pas ima i koliko se brzo odmara ovisi o osobini Izdržljivost; Spretnost pojeftinjuje
// skok, a Snaga kopanje i grebanje. Umoran pas ne može trčati ni visoko skočiti, ali uvijek može
// hodati, plivati i raditi, pa se nigdje ne može zaglaviti: dovoljno je kratko stati.
//
// Pravila koja ne smiju puknuti (čuva ih tests/energija.test.mjs):
//  • sve što se mjeri na vrijeme (izazovi, dostave, igre, sportovi) nikad ne umori psa,
//    pa vremena i medalje vrijede kao i prije;
//  • u tamnicama i pohodima, dok pas bježi od otimača i dok gradi prvu kućicu, trošak je upola manji;
//  • energija se nikad ne puni dok pas trči: ni najjači pas ne trči beskonačno.

export const EN = {
  trk: 3, // u sekundi trka
  plivanje: 1.2, // u sekundi plivanja
  skok: 5,
  zalet: 8, // moć Juriš
  rupa: 4, // iskopana rupa
  udarac: 1.2, // jedan udarac šapom pri grebanju
  // punjenje u sekundi, za psa sa 100 energije
  hod: 5,
  suljanje: 6,
  stoji: 10,
  odmor: 15, // sjedi, leži, spava ili se vozi
  voda: 2,
  cekaj: 1, // s nakon napora prije nego se počne puniti
  umor: 0.2, // ispod ovog dijela trk i skok polako slabe
  oporavak: 0.25, // iscrpljen pas opet trči kad napuni ovoliko
  mjereno: 0.25, // u natjecanju nikad ne padne ispod ovoga (mora biti veće od `umor`)
  lagano: 0.5, // tamnice, pohodi i bijeg od otimača
  skokUmoran: 0.72, // jačina odraza iscrpljenog psa (oko pola visine)
  trkUmoran: 0.8,
  plivanjeUmoran: 0.75,
  tempoUmoran: 1.6, // iscrpljen pas grebe sporije
  najvise: 400,
};

// koliki dio pune energije vrati hrana: t: poslastice iz torbe, r: hrana iz Divljine
export const HRANA = {
  't:kolacic': 0.4, 't:riblja': 0.5, 't:medenjak': 0.5, 't:buhtla': 0.6, 't:suseno': 0.7, 't:zvjezdica': 1, 't:sapica': 1,
  't:fritule': 0.35, 't:germknedla': 0.55, 't:cokolada': 0.4, 't:medenjacic': 0.3, 't:kesteni': 0.35, 't:jabuka': 0.35, 't:strukli': 0.55, 't:orahnjaca': 0.45, 't:purica': 0.7, 't:kiflice': 0.35, 't:kobasica': 0.55, 't:psecikolac': 0.5,
  'r:bobice': 0.1, 'r:mrkva': 0.2, 'r:klip': 0.25, 'r:jaje': 0.3, 'r:bundeva': 0.35, 'r:kolac': 0.8,
};

/** „ · ⚡ +40 % energije” za opis poslastice u torbi i trgovinama. */
export function energijaPoslastice(id) {
  const d = HRANA[`t:${id}`];
  return d ? ` · ⚡ ${d >= 1 ? 'puna energija' : `+${Math.round(d * 100)} % energije`}` : '';
}

const stegni = (v, a, b) => Math.max(a, Math.min(b, v));

/** Najveća energija: 10 po bodu Izdržljivosti do 20, poslije 4 (oprema i stablo mogu preko 20). */
export function najvisaEnergija(izdrzljivost, mnozi = 1) {
  const iz = Math.max(0, izdrzljivost);
  return Math.round(Math.min(EN.najvise, (60 + 10 * Math.min(iz, 20) + 4 * Math.max(0, iz - 20)) * mnozi));
}
/** Pas s više energije brže se i odmara, ali sporije nego što mu raste energija. */
export const brzinaOdmora = (najvise) => Math.sqrt(najvise / 100);
/** Popust po bodu osobine iznad 4: 2 %, najviše 40 %. */
export const popust = (osobina) => stegni(1 - 0.02 * (osobina - 4), 0.6, 1);

/**
 * Jedan korak energije. s = { e, iscrpljen, mir }, mijenja ga na mjestu.
 * u = { max, trci, pliva, giba, sulja, odmara, mjereno, lagano }
 */
export function korakEnergije(s, dt, u) {
  const mnozi = u.lagano ? EN.lagano : 1;
  let trosak = 0;
  if (u.odmara) trosak = 0;
  else if (u.pliva) trosak = u.giba && !s.iscrpljen && !u.vodootporan ? EN.plivanje : 0;
  else if (u.trci && !s.iscrpljen) trosak = EN.trk;
  if (trosak) {
    s.e -= trosak * mnozi * dt;
    s.mir = 0;
  } else {
    s.mir += dt;
    if (s.mir >= EN.cekaj) {
      const puni = u.odmara ? EN.odmor : u.pliva ? EN.voda : u.sulja ? EN.suljanje : u.giba ? EN.hod : EN.stoji;
      s.e += puni * brzinaOdmora(u.max) * dt;
    }
  }
  return sredi(s, u);
}

/** Jednokratan trošak (skok, udarac, rupa). */
export function potrosi(s, koliko, u) {
  s.e -= koliko * (u.lagano ? EN.lagano : 1);
  s.mir = 0;
  return sredi(s, u);
}

function sredi(s, u) {
  s.e = stegni(s.e, u.mjereno ? u.max * EN.mjereno : 0, u.max);
  if (s.e <= 0) s.iscrpljen = true;
  else if (s.iscrpljen && s.e >= u.max * EN.oporavak) s.iscrpljen = false;
  return s;
}

const snagaUmora = (s, max, najmanje) => (s.iscrpljen ? najmanje : najmanje + (1 - najmanje) * stegni(s.e / (max * EN.umor), 0, 1));
export const mnoziSkok = (s, max) => snagaUmora(s, max, EN.skokUmoran);
export const mnoziTrk = (s, max) => snagaUmora(s, max, EN.trkUmoran);

/** Dok mladi pas u Divljini skuplja za prvu kućicu, trči amo-tamo po materijal: trošak je upola manji. */
export const gradiPrviDom = (g) => g.region === 'divljina' && (g.levelInfo?.level ?? 99) < 10 && g.progress?.quests?.dv_dom?.status !== 'done';

const ODMOR_POZE = new Set(['sit', 'lie']);

export class Energija {
  constructor(game) {
    this.g = game;
    this.s = { e: 0, iscrpljen: false, mir: 9 };
    this.max = 100;
    this.savjetAt = -999;
    this.punaOd = 0;
    this.izracunaj();
    this.s.e = this.max;
    const hud = document.getElementById('hud');
    document.getElementById('enWrap')?.remove();
    document.getElementById('enPas')?.remove();
    this.znacka = document.createElement('div');
    this.znacka.id = 'enWrap';
    this.znacka.innerHTML = '<i></i>';
    document.getElementById('dogBadge')?.appendChild(this.znacka);
    this.uzPsa = document.createElement('div');
    this.uzPsa.id = 'enPas';
    this.uzPsa.innerHTML = '<span>⚡</span><b><i></i></b>';
    hud?.appendChild(this.uzPsa);
    this.tocka = game.pos.clone();
  }

  dispose() {
    this.znacka.remove();
    this.uzPsa.remove();
  }

  // ---------------------------------------------------------------- što drugi dijelovi igre pitaju
  get puna() {
    return this.s.e >= this.max - 0.5;
  }
  get dio() {
    return this.s.e / this.max;
  }
  get smijeTrcati() {
    return !this.s.iscrpljen;
  }
  get umoran() {
    return this.s.iscrpljen || this.dio < EN.umor;
  }
  get skokMul() {
    return mnoziSkok(this.s, this.max);
  }
  get trkMul() {
    return mnoziTrk(this.s, this.max);
  }
  // u tamnicama nosi struja, pa tamo umor ne usporava plivanje
  get plivanjeMul() {
    return this.s.iscrpljen && !this.okolnosti().lagano ? EN.plivanjeUmoran : 1;
  }
  /** Množi trajanje grebanja: iscrpljen pas grebe sporije, ali uvijek može. */
  get tempo() {
    return this.s.iscrpljen ? EN.tempoUmoran : 1;
  }

  opisHrane(kljuc) {
    const d = HRANA[kljuc];
    return !d ? '' : d >= 1 ? 'puna energija' : `+${Math.round(d * 100)} % energije`;
  }
  pojedi(kljuc) {
    const d = HRANA[kljuc];
    if (!d) return '';
    this.napuni(d);
    return this.opisHrane(kljuc);
  }
  napuni(dio = 1) {
    this.s.e = Math.min(this.max, this.s.e + this.max * dio);
    if (this.dio >= EN.oporavak) this.s.iscrpljen = false;
  }

  trosi(sto) {
    const g = this.g;
    let k = EN[sto] || 0;
    if (sto === 'skok') k *= popust(g.attrTotal('spretnost'));
    else if (sto === 'rupa' || sto === 'udarac') k *= popust(g.attrTotal('snaga'));
    const prije = this.s.iscrpljen;
    potrosi(this.s, k, this.okolnosti());
    if (!prije && this.s.iscrpljen) this.umorioSe();
  }

  // ---------------------------------------------------------------- svaka slika
  izracunaj(stats) {
    this.max = najvisaEnergija(this.g.attrTotal('izdrzljivost'), stats?.energija ?? this.g.getStats().energija);
  }

  okolnosti() {
    const g = this.g;
    return {
      max: this.max,
      mjereno: !!(g.moci?.natjecanje() || g.koraci?.nosi || g.dogadanja?.radi || g.zvijezde?.radim),
      lagano: !!(g.moci?.zagonetke() || g.pohod?.L || g.gradnja?.nap?.susret || gradiPrviDom(g)),
    };
  }

  update(dt, { trci, giba, stats }) {
    const g = this.g;
    this.izracunaj(stats);
    const u = this.okolnosti();
    u.trci = trci;
    u.giba = giba;
    u.pliva = g.swimming;
    u.vodootporan = !!stats?.flags?.has('waterproof'); // plivanje ga ne umara
    u.sulja = !!g.suljanje;
    u.odmara = !!(g.mounted || g.vlak?.sjedim || g.cuda?.vozi || g.letenje?.vozi || (!giba && g.emote && ODMOR_POZE.has(g.emote.kind)));
    const prije = this.s.iscrpljen;
    korakEnergije(this.s, dt, u);
    if (!prije && this.s.iscrpljen) this.umorioSe();
    this.crtaj();
  }

  umorioSe() {
    const g = this.g;
    if (g.time - this.savjetAt < 240) return;
    this.savjetAt = g.time;
    g.ui.toast({ icon: '😮‍💨', title: 'Pas se umorio', text: 'Ne može trčati ni visoko skočiti dok se malo ne odmori. Stani ili hodaj polako, a poslastica ga odmah okrijepi. Više Izdržljivosti znači više energije.', ms: 7000 });
  }

  // ---------------------------------------------------------------- traka na ekranu
  crtaj() {
    const g = this.g;
    const p = Math.round(this.dio * 100);
    const boja = this.s.iscrpljen ? 'prazno' : this.umoran ? 'malo' : '';
    if (p !== this._p || boja !== this._b) {
      this._p = p;
      this._b = boja;
      for (const el of [this.znacka, this.uzPsa]) {
        el.querySelector('i').style.width = `${p}%`;
        el.className = boja;
      }
      this.znacka.title = `Energija ${Math.round(this.s.e)} / ${this.max}`;
      // gumb za trk na dodiru pokazuje da pas trenutno ne može trčati
      document.body.classList.toggle('pasUmoran', this.s.iscrpljen);
    }
    if (!this.puna) this.punaOd = g.time;
    const vidi = g.time - this.punaOd < 0.8 && !g.ui.dialogueOpen && !g.ui.modalOpen && !g.traveling && g.time > 1 && this.punaOd > 0;
    if (vidi !== this._v) {
      this._v = vidi;
      this.uzPsa.style.opacity = vidi ? '1' : '0';
    }
    if (!vidi) return;
    // desno od psa, u visini leđa
    const s = g.dogSize?.() || 1;
    const t = this.tocka.copy(g.pos);
    t.x += Math.cos(g.yaw) * 1.15 * s;
    t.z -= Math.sin(g.yaw) * 1.15 * s;
    t.y += 0.9 * s;
    t.project(g.camera);
    const x = (t.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-t.y * 0.5 + 0.5) * window.innerHeight;
    this.uzPsa.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
}
