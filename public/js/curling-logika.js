// Curling po pravim pravilima (World Curling, izdanje 2026.), bez Three.js i DOM-a: fizika kamena, metenje,
// zaštićena zona, bodovanje, čekić i bot. Dijele ga dvorana na Papuku, Sportski svijet i testovi.
//
// Mjere su prave, u metrima. Koordinate jedne staze u smjeru igre: tee (sredina kuće) u koju se baca je (0, 0),
// kamen putuje prema +y, a +x je desno gledano od bacača.

export const STAZA = {
  duljina: 45.72, // od odbojnika do odbojnika
  pola: 2.375, // pola širine
  hack: -38.405, // stopa s koje se pas odgurne
  teeBlizu: -34.747,
  hogBlizu: -28.346, // do ove crte kamen mora biti pušten
  hog: -6.401, // tko ne prijeđe ovu crtu, ispada
  straznja: 1.829, // tko cijeli prijeđe ovu crtu, ispada
  sredina: -17.3735, // sredina staze (oko nje se okreće smjer igre)
  krugovi: [1.829, 1.219, 0.61, 0.152],
};
export const KAMEN = { r: 0.145, m: 19.1 };

export const FIZ = {
  a: 0.094, // usporavanje na poprskanom ledu (m/s²): kamen do kuće putuje oko 24 s
  krivi: 0.0132, // koliko vrtnja skreće kamen, najviše pri kraju
  meteA: 0.15, // metenje: kamen toliko sporije koči…
  meteK: 0.5, // …i toliko manje skreće
  odbij: 0.9,
  stane: 0.012,
  tempo: 1.9, // toliko je igra brža od stvarnosti, da se ne čeka
};

// Dva trajanja utakmice. zona: prije kojeg kamena u endu još vrijedi zaštićena zona (u pravoj igri prije šestog).
export const FORMATI = {
  brza: { id: 'brza', endova: 2, kamena: 4, zona: 4 },
  srednja: { id: 'srednja', endova: 4, kamena: 5, zona: 5 },
  prava: { id: 'prava', endova: 8, kamena: 8, zona: 6 },
};
export const BOTOVI = {
  lagan: { id: 'lagan', greska: 2.1, izbor: 0.8 },
  srednji: { id: 'srednji', greska: 0.75, izbor: 0.2 },
  jak: { id: 'jak', greska: 0.32, izbor: 0.04 },
};
export const DODATNIH = 2; // dodatnih endova kad je neriješeno
export const CILJANJE = 45; // sekundi za bacanje, poslije baca bot umjesto igrača
export const ZALET = 2.6; // sekundi od stope do crte puštanja

const steg = (v, a, b) => Math.max(a, Math.min(b, v));
export function slucajno(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ fizika
/** Jedan korak svih kamenja. mete: 0…1 za kamen koji se mete. Vraća true dok se nešto miče. */
export function korakKamenja(kamenje, dt, mete = 0, metem = null) {
  let giba = false;
  for (const k of kamenje) {
    if (k.van) continue;
    const v = Math.hypot(k.vx, k.vy);
    if (v < FIZ.stane) {
      k.vx = k.vy = 0;
      continue;
    }
    giba = true;
    const s = k === metem ? mete : 0;
    const novi = Math.max(0, v - FIZ.a * (1 - FIZ.meteA * s) * dt);
    const nx = k.vx / v;
    const ny = k.vy / v;
    // vrtnja u smjeru kazaljke (rot = 1) nosi kamen udesno, sve jače što je sporiji
    const bok = ((k.rot || 0) * FIZ.krivi * (1 - FIZ.meteK * s) * dt) / (0.45 + v);
    k.vx = nx * novi + ny * bok;
    k.vy = ny * novi - nx * bok;
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    k.kut = (k.kut || 0) - (k.rot || 0) * (0.35 + v * 0.35) * dt;
  }
  if (!giba) return false;
  for (let i = 0; i < kamenje.length; i++) {
    const a = kamenje[i];
    if (a.van) continue;
    for (let j = i + 1; j < kamenje.length; j++) {
      const b = kamenje[j];
      if (b.van) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3) continue;
      const d = Math.hypot(dx, dy) || 1e-6;
      const m = d - KAMEN.r * 2;
      if (m >= 0) continue;
      const nx = dx / d;
      const ny = dy / d;
      a.x += (nx * m) / 2;
      a.y += (ny * m) / 2;
      b.x -= (nx * m) / 2;
      b.y -= (ny * m) / 2;
      const prema = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (prema <= 0) continue;
      const j2 = (prema * (1 + FIZ.odbij)) / 2; // jednake mase
      a.vx -= j2 * nx;
      a.vy -= j2 * ny;
      b.vx += j2 * nx;
      b.vy += j2 * ny;
      a.dirnut = b.dirnut = true;
      a.udar = b.udar = Math.max(a.udar || 0, prema);
    }
  }
  for (const k of kamenje) if (!k.van && (Math.abs(k.x) + KAMEN.r > STAZA.pola || k.y - KAMEN.r > STAZA.straznja)) k.van = true;
  return true;
}

export const uKuci = (k) => Math.hypot(k.x, k.y) - KAMEN.r <= STAZA.krugovi[0];
/** Zaštićena zona: između crte hog i tee, izvan kuće. */
export const uZoni = (k) => !uKuci(k) && k.y < 0 && k.y - KAMEN.r > STAZA.hog;
const naSredini = (k) => Math.abs(k.x) <= KAMEN.r;

/** Bodovi enda: ekipa s najbližim kamenom dobiva bod za svaki kamen bliži od najboljeg protivničkog. */
/** Pravilo „Svaki kamen vrijedi”: svaki kamen u kući boduje svojoj ekipi, bliže sredini više. */
export const vrijediKamen = (k) => (k.van ? 0 : [STAZA.krugovi[2], STAZA.krugovi[1], STAZA.krugovi[0]].filter((r) => Math.hypot(k.x, k.y) - KAMEN.r <= r).length);
export const bodoviKrugova = (kamenje) => kamenje.reduce((b, k) => ((b[k.tim] += vrijediKamen(k)), b), [0, 0]);
export function bodoviEnda(kamenje) {
  const u = kamenje.filter((k) => !k.van && uKuci(k)).map((k) => ({ tim: k.tim, d: Math.hypot(k.x, k.y), k })).sort((a, b) => a.d - b.d);
  if (!u.length) return { tim: null, bodova: 0, broje: [] };
  const tim = u[0].tim;
  const do_ = u.findIndex((k) => k.tim !== tim);
  const broje = (do_ < 0 ? u : u.slice(0, do_)).map((k) => k.k);
  return { tim, bodova: broje.length, broje };
}

// ------------------------------------------------------------------ bacanje
/** Kamen pušten na crti: gađa metlu na x = cilj (na tee crti) brzinom v. */
export function pusti(tim, { cilj, v, rot }, id = 0) {
  const y = STAZA.hogBlizu - 0.4;
  const L = Math.hypot(cilj, y);
  return { id, tim, x: 0, y, vx: (cilj / L) * v, vy: (-y / L) * v, rot, kut: 0, van: false };
}

// Tablica: za svaku brzinu dokle kamen dođe i koliko ga vrtnja skrene. Računa se jednom, iz iste fizike.
let TABLICA = null;
function tablica() {
  if (TABLICA) return TABLICA;
  TABLICA = [];
  for (let v = 1.9; v <= 4.01; v += 0.02) {
    const k = pusti(0, { cilj: 0, v, rot: 1 });
    const put = [];
    while (Math.hypot(k.vx, k.vy) > 0 && k.y < 8) {
      korakBez(k, 0.05);
      put.push([k.y, k.x]);
    }
    TABLICA.push({ v, y: k.y, x: k.x, put });
  }
  return TABLICA;
}
function korakBez(k, dt) {
  k.van = false;
  korakKamenja([k], dt);
  k.van = false;
}
/** Koliko kamen brzine v skrene do visine y (za rot = 1). */
export function skretanje(v, y) {
  const T = tablica();
  const t = T[steg(Math.round((v - 1.9) / 0.02), 0, T.length - 1)];
  const p = t.put.find((q) => q[0] >= y) || t.put.at(-1);
  return p[1];
}
/** Brzina kojom kamen stane na visini y. */
export function brzinaDo(y) {
  const T = tablica();
  for (let i = 1; i < T.length; i++) if (T[i].y >= y) {
    const u = (y - T[i - 1].y) / (T[i].y - T[i - 1].y || 1);
    return T[i - 1].v + steg(u, 0, 1) * 0.02;
  }
  return T.at(-1).v;
}
/** Put slobodnog kamena, točka na svakih pola metra; zadnja je mjesto gdje stane. */
export function putKamena(b) {
  const k = pusti(0, b);
  const out = [{ x: k.x, y: k.y }];
  let n = 0;
  while (Math.hypot(k.vx, k.vy) >= FIZ.stane && k.y < 3.5 && ++n < 900) {
    korakBez(k, 0.05);
    if (Math.hypot(k.x - out.at(-1).x, k.y - out.at(-1).y) >= 0.65) out.push({ x: k.x, y: k.y });
  }
  out.push({ x: k.x, y: k.y });
  return out;
}
/** Metla i brzina za kamen koji stane na (x, y), odnosno prođe kroz tu točku brzinom v. */
export function rjesenje(x, y, rot, v = null) {
  const brzina = v ?? brzinaDo(y);
  const put = -(STAZA.hogBlizu - 0.4);
  // pravac prema metli je na visini y pomaknut za cilj * (put + y) / put
  return { cilj: ((x - rot * skretanje(brzina, y)) * put) / (put + y), v: brzina, rot };
}

// Težina bacanja na ljestvici igrača: 0 = jedva preko crte hog, 1 = najjače izbijanje.
export const tezinaUBrzinu = (t) => (t <= 0.7 ? brzinaDo(STAZA.hog + 0.4 + (t / 0.7) * (STAZA.straznja + 6.2)) : brzinaDo(STAZA.straznja + 0.2) + ((t - 0.7) / 0.3) * 1.2);
export function imeTezine(t) {
  if (t > 0.72) return 'izbijanje';
  const y = STAZA.hog + 0.4 + (t / 0.7) * (STAZA.straznja + 6.2);
  if (y < -STAZA.krugovi[0] - KAMEN.r) return 'čuvar ispred kuće';
  if (y < -0.7) return 'prednji dio kuće';
  if (y < 0.7) return 'sredina kuće';
  return 'stražnji dio kuće';
}

/** Ruka i statsi: g je pogreška igle (-1 rano … 1 kasno), preciznost 0…1 je smanjuje. */
export function primijeniGresku(b, g, preciznost = 0, cisto = 0.08) {
  const k = 1 - 0.65 * steg(preciznost, 0, 1);
  // mala pogreška se ne kažnjava: sredina igle (cisto) je čisto bacanje
  const e = Math.sign(g) * Math.max(0, Math.abs(g) - cisto);
  return { ...b, v: b.v * (1 + e * 0.05 * k), cilj: b.cilj + e * 0.5 * k };
}
/** Koliko ekipa mete: jedan ili dva psa, jači i izdržljiviji bolje. */
export const snagaMetenja = (psi) => steg(psi.reduce((n, p) => n + 0.45 + 0.35 * steg(p, 0, 1), 0), 0, 1);

// ------------------------------------------------------------------ BOT
function odigrajDoKraja(kamenje, dt = 0.05) {
  let n = 0;
  while (korakKamenja(kamenje, dt) && ++n < 900);
  for (const k of kamenje) if (!k.van && k.y - KAMEN.r <= STAZA.hog) k.van = true;
  return kamenje;
}
function vrijednost(kamenje, tim, ostalo, cekic) {
  const b = bodoviEnda(kamenje);
  let v = b.tim == null ? 0 : (b.tim === tim ? 1 : -1) * b.bodova * 10;
  // zadnji kamen enda: jedan bod je manje od praznog enda s čekićem
  if (!ostalo) return cekic === tim && b.tim === tim && b.bodova === 1 ? 4 : v;
  for (const k of kamenje) {
    if (k.van) continue;
    const s = k.tim === tim ? 1 : -1;
    const d = Math.hypot(k.x, k.y);
    if (uKuci(k)) v += s * (3 - d);
    else if (uZoni(k) && Math.abs(k.x) < 0.9) v += s * 1.4;
  }
  // čuvar ispred najboljeg kamena
  const prvi = b.broje?.[0];
  if (prvi) for (const k of kamenje) if (!k.van && k !== prvi && k.y < prvi.y - 0.5 && Math.abs(k.x - prvi.x) < 0.3) {
    v += prvi.tim === tim ? 2.5 : -2.5;
    break;
  }
  return v;
}
/** Sva bacanja koja bot razmatra. */
function prijedlozi(kamenje, tim) {
  const out = [];
  for (const rot of [1, -1]) {
    for (const [x, y] of [[0, -0.1], [0.5, 0.1], [-0.5, 0.1], [0, -1.1], [0, -3.4], [0.5, -3], [-0.5, -3]]) out.push(rjesenje(x, y, rot));
    for (const k of kamenje) {
      if (k.van) continue;
      if (k.tim !== tim) {
        for (const v of [2.75, 3.3]) for (const d of [0, 0.09, -0.09]) out.push(rjesenje(k.x + d, k.y - 0.28, rot, v));
      } else if (!uKuci(k)) out.push(rjesenje(k.x, k.y - 0.25, rot, brzinaDo(k.y) + 0.22)); // gurni svoj kamen u kuću
    }
  }
  return out.filter((b) => Math.abs(b.cilj) < STAZA.pola + 0.4);
}

/** Bot razmišlja po komadićima, da igra ne zastane: next() dok ne vrati done. */
export function* razmisli(igra, bot = BOTOVI.srednji, rnd = Math.random) {
  const tim = igra.naRedu;
  let best = null;
  const ostalo = igra.ukupno - igra.bacenih - 1;
  for (const b of prijedlozi(igra.kamenje, tim)) {
    const prije = igra.kamenje.map((k) => ({ ...k, vx: 0, vy: 0, dirnut: false }));
    const kop = prije.map((k) => ({ ...k }));
    const moj = pusti(tim, b);
    kop.push(moj);
    odigrajDoKraja(kop);
    const prekrsaj = provjeriZonu(prije, kop, tim, igra.bacenih + 1 < igra.f.zona);
    const v = (prekrsaj ? -8 : 0) + vrijednost(prekrsaj ? prije : kop, tim, ostalo, igra.cekic) + (rnd() - 0.5) * bot.izbor * 20;
    if (!best || v > best.v) best = { v, b };
    yield;
  }
  return best.b;
}
/** Pogreška bota pri puštanju, zvono oko nule. */
export const greskaBota = (bot, rnd = Math.random) => steg((rnd() + rnd() + rnd() - 1.5) * 0.9 * bot.greska, -1, 1);

/** Prekršaj zaštićene zone ili dodirnut čuvar na sredini (no-tick). prije i poslije imaju isti redoslijed. */
export function provjeriZonu(prije, poslije, tim, vrijedi) {
  if (!vrijedi) return null;
  for (let i = 0; i < prije.length; i++) {
    const a = prije[i];
    const b = poslije[i];
    if (a.van || a.tim === tim || !uZoni(a)) continue;
    if (b.van) return 'zona';
    if (naSredini(a) && b.dirnut && !naSredini(b)) return 'sredina';
  }
  return null;
}

// ------------------------------------------------------------------ UTAKMICA
/**
 * Vodi je jedan pas (domaćin), ostali dobivaju stanje. Faze:
 *  cilj → zalet → klizi → pauza → cilj … → end → … → kraj
 * korak() vraća popis događaja: { t: 'pusten'|'udar'|'van'|'zona'|'sredina'|'hog'|'stao'|'end'|'kraj', … }
 */
export class CurlingIgra {
  constructor({ format = 'brza', seed = 1, varijanta = '' } = {}) {
    this.krugovi = varijanta === 'krugovi';
    this.f = FORMATI[format] || FORMATI.brza;
    this.r = slucajno(seed);
    this.bod = [0, 0];
    this.endovi = []; // [bodovi plavih, bodovi crvenih] po endu
    this.end = 1;
    this.cekic = this.r() < 0.5 ? 0 : 1; // novčić: tko prvi ima zadnji kamen
    this.mete = [0, 0]; // koliko koja ekipa sada mete
    this.noviEnd();
  }
  get ukupno() {
    return this.f.kamena * 2;
  }
  /** Ekipa bez čekića počinje, pa ekipa s čekićem ima zadnji kamen. */
  get naRedu() {
    return this.timKamena(this.bacenih);
  }
  /** Koji po redu kamen svoje ekipe se sada baca (0…). */
  get redni() {
    return Math.floor(this.bacenih / 2);
  }
  /** Svaki drugi end se igra u suprotnom smjeru, kao na pravoj stazi. */
  get okrenuto() {
    return this.end % 2 === 0;
  }
  noviEnd() {
    this.kamenje = [];
    this.zadnjiBaca = this.cekic; // čekić u ovom endu (cekic se poslije bodovanja mijenja za idući)
    this.bacenih = 0;
    this.moj = null;
    this.uFazu('cilj');
  }
  uFazu(f) {
    this.faza = f;
    this.t = 0;
  }
  kreni(b) {
    if (this.faza !== 'cilj') return false;
    this.namjera = { cilj: steg(Number(b.cilj) || 0, -STAZA.pola - 0.4, STAZA.pola + 0.4), v: steg(Number(b.v) || 2.3, 1.9, 4), rot: b.rot < 0 ? -1 : 1 };
    this.uFazu('zalet');
    return true;
  }
  /** g = pogreška igle, null = kamen nije pušten prije crte. */
  pusti(g, preciznost = 0, cisto = 0.08) {
    if (this.faza !== 'zalet') return null;
    this.prije = this.kamenje.map((k) => ({ ...k }));
    for (const k of this.kamenje) k.dirnut = false;
    const id = this.bacenih++;
    if (g == null) {
      this.uFazu('pauza');
      this.moj = null;
      return { t: 'hog', tim: this.timKamena(id) };
    }
    this.moj = pusti(this.timKamena(id), primijeniGresku(this.namjera, g, preciznost, cisto), id);
    this.kamenje.push(this.moj);
    this.uFazu('klizi');
    return { t: 'pusten', tim: this.moj.tim };
  }
  timKamena(id) {
    return (id % 2 === 0) === (this.zadnjiBaca === 1) ? 0 : 1;
  }
  /** Smije li ekipa mesti: svoj kamen uvijek, protivnički tek iza tee crte. */
  smijeMesti(tim) {
    const k = this.moj;
    return this.faza === 'klizi' && !!k && !k.van && Math.hypot(k.vx, k.vy) > 0 && (k.tim === tim ? true : k.y > 0);
  }
  /** Gdje će kamen koji klizi stati ako ga nitko više ne mete. */
  predvidi() {
    if (this.faza !== 'klizi' || !this.moj || this.moj.van) return null;
    const k = { ...this.moj };
    let n = 0;
    while (Math.hypot(k.vx, k.vy) >= FIZ.stane && ++n < 700) korakBez(k, 0.05);
    return { x: k.x, y: k.y };
  }
  /** Novi domaćin nastavlja kamen koji klizi: zna samo gdje je i gdje bi trebao stati. */
  nastavi(k, stane) {
    const dx = stane.x - k.x;
    const dy = stane.y - k.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.05) return;
    const v = Math.sqrt(2 * FIZ.a * d);
    Object.assign(k, { vx: (dx / d) * v, vy: (dy / d) * v, rot: 0 });
  }
  korak(dt) {
    const out = [];
    this.t += dt;
    if (this.faza === 'klizi') {
      const n = Math.max(1, Math.ceil((dt * FIZ.tempo) / 0.02));
      const h = (dt * FIZ.tempo) / n;
      let giba = true;
      const van = this.kamenje.filter((k) => k.van).length;
      for (let i = 0; i < n && giba; i++) {
        const k = this.moj;
        let m = 0;
        for (const tim of [0, 1]) if (this.smijeMesti(tim)) m = Math.max(m, this.mete[tim]);
        giba = korakKamenja(this.kamenje, h, m, k);
      }
      let udar = 0;
      for (const k of this.kamenje) {
        udar = Math.max(udar, k.udar || 0);
        k.udar = 0;
      }
      if (udar > 0.02) out.push({ t: 'udar', v: udar });
      if (this.kamenje.filter((k) => k.van).length > van) out.push({ t: 'van' });
      if (!giba) {
        const k = this.moj;
        // kamen mora cijeli prijeći crtu hog, osim ako je dodirnuo drugi kamen
        if (!k.van && !k.dirnut && k.y - KAMEN.r <= STAZA.hog) {
          k.van = true;
          out.push({ t: 'kratak', tim: k.tim });
        }
        const p = provjeriZonu(this.prije, this.kamenje, k.tim, this.bacenih < this.f.zona);
        if (p) {
          this.kamenje = [...this.prije, { ...k, van: true, vx: 0, vy: 0 }];
          out.push({ t: p, tim: k.tim });
        }
        out.push({ t: 'stao' });
        this.moj = null;
        this.uFazu('pauza');
      }
    } else if (this.faza === 'pauza' && this.t > 1.4) {
      if (this.bacenih >= this.ukupno) out.push(this.zavrsiEnd());
      else this.uFazu('cilj');
    } else if (this.faza === 'end' && this.t > 5) {
      if (this.gotovo) {
        this.uFazu('kraj');
        out.push({ t: 'kraj', tim: this.bod[0] === this.bod[1] ? null : this.bod[0] > this.bod[1] ? 0 : 1 });
      } else {
        this.end++;
        this.noviEnd();
      }
    }
    return out;
  }
  zavrsiEnd() {
    const b = this.bodovi();
    const red = b.red;
    this.bod = [this.bod[0] + red[0], this.bod[1] + red[1]];
    if (b.tim != null) {
      this.cekic = 1 - b.tim; // tko je bodovao, u idućem endu počinje
    }
    this.endovi.push(red);
    // poslije zadnjeg enda neriješeno: igraju se najviše dva dodatna enda, pa ostaje neriješeno
    const n = this.endovi.length;
    this.gotovo = n >= this.f.endova && (this.bod[0] !== this.bod[1] || n >= this.f.endova + DODATNIH);
    this.uFazu('end');
    return { t: 'end', tim: b.tim, bodova: b.bodova };
  }
  /** Bodovi kamenja koje sada leži: red = po ekipama, tim i bodova = tko je bolji i s koliko. */
  bodovi() {
    if (this.krugovi) {
      const red = bodoviKrugova(this.kamenje);
      const tim = red[0] === red[1] ? null : red[0] > red[1] ? 0 : 1;
      return { red, tim, bodova: tim == null ? 0 : red[tim] };
    }
    const b = bodoviEnda(this.kamenje);
    return { ...b, red: [0, 1].map((t) => (t === b.tim ? b.bodova : 0)) };
  }

  // ---------------------------------------------------------------- stanje za druge pse (kratke poruke)
  /** Sve što se rijetko mijenja. */
  stanje() {
    return { f: this.f.id, e: this.end, c: this.cekic, h: this.zadnjiBaca, b: this.bacenih, z: this.faza, o: this.endovi.map((x) => (x[0] && x[1] ? x : x[0] ? x[0] : -x[1])), k: this.zapisKamenja() };
  }
  zapisKamenja() {
    return this.kamenje.map((k) => (k.van ? '' : `${Math.round(k.x * 100)},${Math.round(k.y * 100)}`)).join(';');
  }
  primi(s) {
    this.f = FORMATI[s.f] || this.f;
    const noviE = s.e !== this.end;
    this.end = s.e;
    this.cekic = s.c ? 1 : 0;
    this.zadnjiBaca = s.h ? 1 : 0;
    this.bacenih = s.b;
    this.endovi = (s.o || []).map((x) => (Array.isArray(x) ? [Number(x[0]) || 0, Number(x[1]) || 0] : x > 0 ? [x, 0] : [0, -x]));
    this.bod = this.endovi.reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]);
    if (noviE) this.kamenje = [];
    if (s.z !== this.faza) this.uFazu(s.z);
    const red = s.k ? s.k.split(';') : [];
    this.kamenje.length = Math.min(this.kamenje.length, red.length);
    red.forEach((q, i) => {
      const k = (this.kamenje[i] ||= { id: i, tim: this.timKamena(i), x: 0, y: STAZA.hogBlizu, vx: 0, vy: 0, kut: 0, rot: 0, van: false, nov: true });
      k.van = !q;
      if (!q) return;
      const [x, y] = q.split(',').map((n) => Number(n) / 100 || 0);
      k.cx = x;
      k.cy = y;
      if (k.nov) {
        k.x = x;
        k.y = y;
        k.nov = false;
      }
    });
  }
}

/** Čiji je red u ekipi od n pasa: svatko baca svoje kamenje zaredom, kao lead, second, third i skip. */
export const bacac = (clanovi, redni, kamena) => (clanovi.length ? clanovi[Math.min(clanovi.length - 1, Math.floor((redni * clanovi.length) / kamena))] : null);
