// Pravila utrka, bez Three.js: vožnja auta, motora i bicikla, iznenađenja iz kutija, botovi i poredak.
// Dijele ih igra i testovi. Sve je lokalno oko sredine trkališta (utrke-staze.js).
//  • auto     drži skok u zavoju za klizanje, pusti ga za turbo; kutije nose iznenađenja
//  • motor    drži skok za turbo dok se motor ne zagrije; u zraku namjesti nagib za dobar doskok
//  • bicikl   drži skok za sprint dok ima snage; iza drugoga je zavjetrina i snaga se vraća brže
// Svatko računa samo svoje vozilo (domaćin i botove). O drugima zna mjesto i što su izveli.
import { staza, tockaStaze, nadjiNaStazi, naKrug, razlika, mjestoNaStartu, kut } from './utrke-staze.js';

const steg = (v, a, b) => Math.max(a, Math.min(b, v));

export const VOZILA = {
  auto: { ime: 'Auto', icon: '🏎️', maks: 20.5, ubrz: 11, skret: 1.75, trava: 0.52, r: 1.15, g: 26 },
  motor: { ime: 'Motor', icon: '🏍️', maks: 17.5, ubrz: 12, skret: 2.1, trava: 0.6, r: 0.85, g: 22 },
  bicikl: { ime: 'Bicikl', icon: '🚲', maks: 11.8, ubrz: 6, skret: 1.9, trava: 0.65, r: 0.7, g: 22 },
};
export const PR = {
  najvise: 8, // vozača u utrci
  odbroj: 3.6, // od rasporeda na startu do kreni
  turbo: 1.32, turboS: 1.1,
  klizanje: [0.7, 1.5, 2.5], // sekundi klizanja za mali, srednji i veliki turbo
  nagrada: [0.6, 1.1, 1.8], // koliko taj turbo traje
  zagrij: 3.2, hladi: 4.2, pregrijan: 2.4, gas2: 1.22, // motor
  sprint: 8, odmor: 13, umor: 0.25, sprintMul: 1.3, zavjetrina: 1.07, // bicikl
  vrti: 0.95, imun: 1.6, // zavrtio se, pa ga neko vrijeme ništa ne dira
  stit: 9, kutijaS: 4, sapunicaS: 40, lopta: 34, lavez: 17,
  poslijeCilja: 35, // koliko se najviše čeka na ostale nakon prvog
};
export const TEZINE = {
  lako: { ime: 'Lako', brzina: 0.84, vjestina: 0.2 },
  srednje: { ime: 'Srednje', brzina: 0.93, vjestina: 0.6 },
  tesko: { ime: 'Teško', brzina: 1, vjestina: 1 },
};
export const STVARI = {
  kost: { icon: '🍖', ime: 'Turbo kost', opis: 'Kratak turbo.' },
  trokost: { icon: '🍖🍖🍖', ime: 'Tri turbo kosti', opis: 'Tri turba, jedan po jedan.' },
  stit: { icon: '🫧', ime: 'Mjehurić', opis: 'Čuva te od jednog iznenađenja.' },
  sapunica: { icon: '🧼', ime: 'Sapunica', opis: 'Ostaje iza tebe. Tko naiđe, zavrti se.' },
  loptica: { icon: '🎾', ime: 'Loptica', opis: 'Kotrlja se do vozača ispred tebe.' },
  lavez: { icon: '📣', ime: 'Veliki lavež', opis: 'Svi blizu tebe se zavrte.' },
};
export const STVARI_IDS = Object.keys(STVARI);

/** Što daje kutija: prvi dobiva obranu, zadnji brzinu. mjesto 0 = prvi … 1 = zadnji. */
export function izKutije(mjesto, r) {
  const t = {
    kost: 3, trokost: Math.max(0, mjesto - 0.45) * 7, stit: 2.2 - mjesto, sapunica: 3 * (1 - mjesto) + 0.3, loptica: 0.2 + mjesto * 3, lavez: Math.max(0, mjesto - 0.25) * 2,
  };
  let k = r * Object.values(t).reduce((a, b) => a + b, 0);
  for (const id of STVARI_IDS) if ((k -= t[id]) < 0) return id;
  return 'kost';
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NISTA = { volan: 0, koci: 0, skok: false, stisak: false, nagni: 0 };
const T = {};
const Q = {};

export function novoVozilo(vrsta, S, red) {
  const m = mjestoNaStartu(S, red);
  tockaStaze(S, m.s, m.u, T);
  return {
    vrsta, x: T.x, y: T.y, z: T.z, h: T.h, s: m.s, u: m.u, put: m.s - S.L, v: 0, vy: 0, zrak: false, zrakS: 0,
    klizi: 0, naboj: 0, turbo: 0, vrti: 0, imun: 0, stit: 0, trava: false, krivo: 0,
    snaga: 1, umoran: false, vruc: 0, pregrijan: 0, nagib: 0, zavjetrina: false, stvar: '', komada: 0, sudar: 0, volan: 0,
  };
}

/** Turbo koji je klizanje do sada nabilo: 0, 1, 2 ili 3. */
export const razinaNaboja = (naboj) => PR.klizanje.filter((t) => naboj >= t).length;

/**
 * Jedan korak vožnje. ulaz: volan -1 desno … 1 lijevo, koci 0…1, skok (drži), stisak (upravo stisnut),
 * nagni -1 nos gore … 1 nos dolje. stat: brojke psa od 0 do 1. Vraća popis onoga što se dogodilo.
 */
export function korakVozila(b, ulaz, dt, S, stat = {}, brzina = 1) {
  const V = VOZILA[b.vrsta];
  const ev = [];
  const { brzina: sB = 0, ubrzanje: sU = 0, skretanje: sS = 0, izdrzljivost: sI = 0 } = stat;
  const u = b.vrti > 0 ? NISTA : ulaz;
  for (const k of ['turbo', 'vrti', 'imun', 'stit', 'sudar', 'pregrijan']) b[k] = Math.max(0, b[k] - dt);
  let maks = V.maks * brzina * (1 + 0.08 * sB);
  let gas = V.ubrz * (1 + 0.3 * sU);
  let skret = V.skret * (1 + 0.15 * sS);

  if (b.vrsta === 'auto') {
    if (u.stisak && !b.zrak && Math.abs(u.volan) > 0.25 && b.v > maks * 0.5) {
      b.klizi = Math.sign(u.volan);
      b.naboj = 0;
      ev.push('klizi');
    }
    if (b.klizi) {
      if (u.skok && b.v > maks * 0.4 && !b.trava && b.vrti <= 0) {
        if (!b.zrak) b.naboj += dt * (u.volan * b.klizi > 0.3 ? 1.15 : 0.8);
      } else {
        const n = b.vrti > 0 || b.trava ? 0 : razinaNaboja(b.naboj);
        if (n) {
          b.turbo = Math.max(b.turbo, PR.nagrada[n - 1]);
          ev.push('turbo');
        }
        b.klizi = 0;
        b.naboj = 0;
      }
    }
  } else if (b.vrsta === 'motor') {
    if (u.skok && !b.pregrijan) {
      b.vruc += dt / (PR.zagrij * (1 + 0.5 * sI));
      maks *= PR.gas2;
      gas *= 1.3;
      if (b.vruc >= 1) {
        b.pregrijan = PR.pregrijan;
        ev.push('pregrijan');
      }
    } else b.vruc = Math.max(0, b.vruc - dt / PR.hladi);
    if (b.pregrijan) maks *= 0.72;
  } else {
    if (b.zavjetrina) maks *= PR.zavjetrina;
    if (u.skok && !b.umoran) {
      b.snaga -= dt / (PR.sprint * (1 + 0.5 * sI));
      maks *= PR.sprintMul;
      gas *= 1.4;
      if (b.snaga <= 0) {
        b.snaga = 0;
        b.umoran = true;
        ev.push('umoran');
      }
    } else {
      b.snaga = Math.min(1, b.snaga + (dt / PR.odmor) * (1 + 0.4 * sI) * (b.zavjetrina ? 2 : 1));
      if (b.snaga > PR.umor) b.umoran = false;
    }
    // uzbrdo se teže penje, nizbrdo ide samo
    tockaStaze(S, b.s, 0, T);
    maks *= steg(1 - T.nagib * Math.cos(b.h - T.h) * 2.6, 0.72, 1.3);
  }
  if (b.turbo > 0) {
    maks *= PR.turbo;
    gas *= 2.6;
  }
  if (b.trava && b.turbo <= 0 && !b.zrak) maks *= V.trava + 0.12 * sI;

  // ---- brzina i smjer
  if (b.vrti > 0) b.v = Math.max(3, b.v - 14 * dt);
  else if (u.koci > 0.3) b.v = b.v > 0.5 ? b.v - 22 * u.koci * dt : Math.max(-4, b.v - 6 * dt);
  else if (b.v < maks) b.v = Math.min(maks, b.v + gas * (1 - 0.6 * steg(b.v / maks, 0, 1)) * dt);
  else b.v = Math.max(maks, b.v - 9 * dt);
  const vol = steg(u.volan, -1, 1);
  b.volan += (vol - b.volan) * Math.min(1, dt * 12);
  const okret = b.klizi ? b.klizi * (0.66 + 0.56 * b.volan * b.klizi) : b.volan;
  b.h = kut(b.h + okret * skret * steg(b.v / 7, -1, 1) * (b.zrak ? 0.35 : 1) * dt);

  // ---- mjesto na stazi i ograda
  const s0 = b.s;
  nadjiNaStazi(S, b.x + Math.sin(b.h) * b.v * dt, b.z + Math.cos(b.h) * b.v * dt, b.s, Q);
  tockaStaze(S, Q.s, 0, T);
  const rub = S.w / 2 + T.rame - V.r * 0.6;
  if (Math.abs(Q.u) > rub) {
    const str = Math.sign(Q.u);
    Q.u = str * rub;
    const uZid = Math.sin(kut(b.h - T.h)) * str; // koliko ide ravno u ogradu
    if (uZid > 0) {
      if (uZid > 0.25 && b.v > 6 && !b.sudar) {
        ev.push('ograda');
        b.sudar = 0.5;
      }
      b.v *= 1 - Math.min(0.9, uZid * 6 * dt);
      const uz = Math.cos(b.h - T.h) >= 0 ? T.h : T.h + Math.PI;
      b.h = kut(b.h + kut(uz - b.h) * Math.min(1, dt * 7));
    }
  }
  b.s = Q.s;
  b.u = Q.u;
  tockaStaze(S, b.s, b.u, T);
  b.x = T.x;
  b.z = T.z;
  b.put += razlika(S, s0, b.s);
  b.trava = Math.abs(b.u) > S.w / 2 + 0.3;
  const uzStazu = Math.cos(b.h - T.h);
  b.krivo = uzStazu < -0.3 && b.v > 2 ? b.krivo + dt : 0;

  // ---- visina: brijeg podigne vozilo, a s vrha odleti
  const penje = T.nagib * uzStazu;
  if (b.zrak) {
    b.zrakS += dt;
    b.vy -= V.g * dt;
    b.y += b.vy * dt;
    if (b.vrsta === 'motor') b.nagib = Math.abs(u.nagni) > 0.2 ? steg(b.nagib - u.nagni * 2.4 * dt, -1, 1) : b.nagib + (Math.atan(penje) - b.nagib) * Math.min(1, dt * 1.6);
    if (b.y <= T.y) {
      b.y = T.y;
      b.zrak = false;
      if (b.zrakS > 0.35) {
        const greska = Math.abs(b.nagib - Math.atan(penje));
        if (b.vrsta === 'motor' && b.zrakS > 0.45 && greska < 0.22) {
          b.turbo = Math.max(b.turbo, 0.7);
          b.vruc = Math.max(0, b.vruc - 0.3);
          ev.push('doskok');
        } else if (b.vrsta === 'motor' && greska > 0.8) {
          b.v *= 0.6;
          ev.push('tezak');
        } else ev.push('tlo');
      }
      b.vy = 0;
    }
  } else {
    const vy = penje * b.v;
    // brzina prema gore iz prošlog koraka: ako tlo pada brže nego teža, vozilo je u zraku
    const slobodno = b.y + (b.vy - V.g * dt) * dt;
    if (b.vy > 1.2 && slobodno > T.y + 0.004 && b.v > 6) {
      b.zrak = true;
      b.zrakS = 0;
      b.y = slobodno;
      b.vy -= V.g * dt;
      ev.push('skok');
    } else {
      b.y = T.y;
      b.vy = vy;
      b.nagib = Math.atan(penje);
    }
  }
  // ploče za turbo
  if (!b.zrak) for (const [ps, pu] of S.turbo) if (Math.abs(razlika(S, ps, b.s)) < 1.8 && Math.abs(b.u - pu) < 1.9 && b.turbo < PR.turboS - 0.3) {
    b.turbo = PR.turboS;
    ev.push('ploca');
  }
  return ev;
}

/** Vozilo se zavrti, osim ako ga čuva mjehurić. Vraća 'vrti', 'stit' ili ''. */
export function zavrti(b) {
  if (b.imun > 0 || b.vrti > 0) return '';
  if (b.stit > 0) {
    b.stit = 0;
    b.imun = 0.8;
    return 'stit';
  }
  b.vrti = PR.vrti;
  b.imun = PR.vrti + PR.imun;
  b.turbo = 0;
  b.klizi = 0;
  b.naboj = 0;
  b.v *= 0.55;
  return 'vrti';
}

// ------------------------------------------------------------------ bot
const A = {};
/** Što bot stišće. um: { r: slučaj, linija, vjestina }. drugi: ostala vozila, zamke: [{ s, u }]. */
export function ulazBota(b, um, S, drugi = [], zamke = [], dt = 1 / 60) {
  const V = VOZILA[b.vrsta];
  const o = { volan: 0, koci: 0, skok: false, stisak: false, nagni: 0, baci: false };
  const naprijed = 5 + b.v * 0.42;
  tockaStaze(S, b.s + naprijed, 0, A);
  // zavoj siječe iznutra, a svaki bot ima i svoju liniju
  let u = steg(A.k * 60, -1, 1) * S.w * 0.06 + um.linija * S.w * 0.2;
  const kutija = S.kutije.find(([ks]) => {
    const d = razlika(S, b.s, ks);
    return d > 2 && d < 26;
  });
  if (kutija && !b.stvar) u = kutija[1].reduce((a, c) => (Math.abs(c - b.u) < Math.abs(a - b.u) ? c : a));
  for (const z of zamke) {
    const d = razlika(S, b.s, z.s);
    if (d > 0 && d < 9 + um.vjestina * 10 && Math.abs(z.u - u) < 1.9) u = z.u + (z.u > 0 ? -2.3 : 2.3);
  }
  for (const d of drugi) {
    const r = razlika(S, b.s, d.s);
    if (r > 0.5 && r < 7 && Math.abs(d.u - b.u) < V.r * 2 && d.v < b.v) u = d.u + (b.u >= d.u ? 1 : -1) * V.r * 2.6;
  }
  u = steg(u, -S.w / 2 + 1, S.w / 2 - 1);
  tockaStaze(S, b.s + naprijed, u, A);
  const greska = kut(Math.atan2(A.x - b.x, A.z - b.z) - b.h);
  o.volan = steg(greska * 3.2, -1, 1);
  // koliko oštar zavoj dolazi: uspori ako ga ne može izvesti
  let kMax = 0;
  let kZbroj = 0;
  for (let d = 2; d < 20; d += 3) {
    const k = tockaStaze(S, b.s + d, 0, A).k;
    kMax = Math.max(kMax, Math.abs(k));
    kZbroj += k;
  }
  if (kMax * b.v > V.skret * (b.klizi ? 1.6 : 1.12)) o.koci = 0.45;
  um.rok = (um.rok ?? 1 + um.r() * 2) - dt;
  if (b.vrsta === 'auto') {
    if (b.klizi) o.skok = Math.sign(kZbroj || 0) === b.klizi && (Math.abs(kZbroj / 6) > 0.012 || (b.naboj > 0.45 && b.naboj < 0.7)) && Math.abs(greska) < 0.7;
    else if (Math.abs(kZbroj / 6) > 0.034 && um.vjestina > 0.35 && Math.sign(kZbroj) === Math.sign(o.volan) && Math.abs(o.volan) > 0.3 && um.rok < 0) {
      o.skok = o.stisak = true;
      um.rok = 0.6 + (1 - um.vjestina) * 3 * um.r();
    }
    um.ceka = b.stvar ? (um.ceka ?? 0.8 + um.r() * 4) - dt : undefined;
    if (b.stvar && um.ceka < 0) {
      const blizu = drugi.some((d) => Math.abs(razlika(S, b.s, d.s)) < 12);
      o.baci = b.stvar === 'lavez' || b.stvar === 'sapunica' ? blizu || um.ceka < -6 : kMax < 0.05;
    }
  } else if (b.vrsta === 'motor') {
    o.skok = kMax < 0.045 && b.vruc < 0.55 + um.vjestina * 0.35 && (um.gura || b.vruc < 0.3) && um.vjestina > 0.1;
    um.gura = o.skok;
    if (b.zrak && um.vjestina > 0.5) o.nagni = steg((b.nagib - Math.atan(tockaStaze(S, b.s + b.v * 0.25, 0, A).nagib)) * 4, -1, 1);
  } else {
    const kraj = b.put > S.L * S.krugova - 130;
    o.skok = kMax < 0.07 && !b.umoran && (um.gura ? b.snaga > (kraj ? 0.02 : 0.45 - um.vjestina * 0.2) : b.snaga > (kraj ? 0.1 : 0.85));
    um.gura = o.skok;
  }
  return o;
}

// ------------------------------------------------------------------ utrka
export class Utrka {
  /**
   * vrsta: 'auto' | 'motor' | 'bicikl'. vozaci: [{ id, ime, bot, moj, stat }] redom na startu.
   * moj = ovo vozilo računa ovaj uređaj. Ostalima mjesto postavlja mreža.
   */
  constructor(vrsta, vozaci, { seme = 1, tezina = 'srednje' } = {}) {
    this.vrsta = vrsta;
    this.S = staza(vrsta);
    this.r = rng(seme);
    this.t = -PR.odbroj;
    this.tezina = TEZINE[tezina] ? tezina : 'srednje';
    this.zamke = []; // sapunice: { id, s, u, do }
    this.lopte = []; // { id, od, meta, s, u, t }
    this.kutije = this.S.kutije.flatMap(([s, us]) => us.map((u) => ({ s, u, od: -99 })));
    this.broj = 0;
    this.vozaci = vozaci.map((v, i) => {
      const w = rng(seme * 31 + i * 977);
      const t = TEZINE[this.tezina];
      return {
        ...v, b: novoVozilo(vrsta, this.S, i), cilj: 0,
        um: v.bot ? { r: w, linija: w() * 2 - 1, vjestina: steg(t.vjestina + (w() - 0.5) * 0.3, 0, 1), brzina: t.brzina * (0.985 + w() * 0.04) } : null,
      };
    });
  }
  vozac(id) {
    return this.vozaci.find((v) => v.id === id);
  }
  get duljina() {
    return this.S.L * this.S.krugova;
  }
  /** Poredak: tko je u cilju po vremenu, ostali po prijeđenom putu. */
  poredak() {
    return [...this.vozaci].sort((a, b) => (a.cilj && b.cilj ? a.cilj - b.cilj : a.cilj ? -1 : b.cilj ? 1 : b.b.put - a.b.put));
  }
  krug(v) {
    return steg(Math.floor(v.b.put / this.S.L) + 1, 1, this.S.krugova);
  }
  get gotova() {
    const ljudi = this.vozaci.filter((v) => !v.bot && !v.otisao);
    const prvi = Math.min(...this.vozaci.map((v) => v.cilj || Infinity));
    return this.vozaci.every((v) => v.cilj || v.otisao) || ljudi.every((v) => v.cilj) || this.t > prvi + PR.poslijeCilja;
  }

  /**
   * Jedan korak. ulazi: Map id → ulaz za žive igrače na ovom uređaju.
   * Vraća događaje: [vrsta, vozač, podatak]. One s 'mreza' treba javiti drugima.
   */
  korak(dt, ulazi) {
    const ev = [];
    const prije = this.t;
    this.t += dt;
    if (this.t < 0) {
      // tko stisne skok tik prije kreni, krene s turbom
      for (const v of this.vozaci) if (v.moj && ulazi.get(v.id)?.stisak) v.raketa = this.t;
      return ev;
    }
    if (prije < 0) {
      ev.push(['kreni', null]);
      for (const v of this.vozaci) {
        if (v.bot && v.um.r() < v.um.vjestina * 0.5) v.raketa = -0.2;
        if (v.moj && v.raketa > -0.55) {
          v.b.turbo = 0.9;
          ev.push(['raketa', v]);
        }
      }
    }
    const red = this.poredak();
    const vodeci = red.find((v) => !v.bot) || red[0];
    for (const v of this.vozaci) {
      const b = v.b;
      if (!v.moj || v.otisao) continue;
      let ulaz = ulazi.get(v.id) || NISTA;
      let brzina = 1;
      if (v.cilj || v.bot) {
        v.um ||= { r: rng(7), linija: 0, vjestina: 0.3, brzina: 0.7 };
        ulaz = ulazBota(b, v.um, this.S, this.vozaci.filter((q) => q !== v && !q.otisao).map((q) => q.b), this.zamke, dt);
        // botovi malo pričekaju zaostalog igrača i malo potrče za onim koji bježi
        brzina = v.um.brzina * (v.bot && !v.cilj ? 1 + steg((vodeci.b.put - b.put) / 900, -0.07, 0.05) : 0.8);
      }
      if (this.vrsta === 'bicikl') b.zavjetrina = this.vozaci.some((q) => q !== v && !q.otisao && razlika(this.S, b.s, q.b.s) > 1.2 && razlika(this.S, b.s, q.b.s) < 6.5 && Math.abs(q.b.u - b.u) < 1.3);
      for (const e of korakVozila(b, ulaz, dt, this.S, v.stat, brzina)) ev.push([e, v]);
      if (v.cilj) continue;
      if (ulaz.baci && b.stvar) this.baci(v, red, ev);
      this.pokupi(v, red, ev);
      if (b.put >= this.duljina) {
        // točno vrijeme prolaska, da isto vrijeme ne ovisi o broju slika u sekundi
        v.cilj = Math.max(0.01, this.t - (b.put - this.duljina) / Math.max(1, b.v));
        ev.push(['cilj', v]);
      }
    }
    this.guraj();
    this.tickLopte(dt, ev);
    this.zamke = this.zamke.filter((z) => z.do > this.t);
    return ev;
  }
  pokupi(v, red, ev) {
    const b = v.b;
    if (b.zrak && b.zrakS > 0.5) return;
    for (const k of this.kutije) {
      if (this.t - k.od < PR.kutijaS || Math.abs(razlika(this.S, k.s, b.s)) > 1.5 || Math.abs(k.u - b.u) > 1.6) continue;
      k.od = this.t;
      if (!b.stvar) {
        b.stvar = izKutije(red.length > 1 ? red.indexOf(v) / (red.length - 1) : 0.5, this.r());
        b.komada = b.stvar === 'trokost' ? 3 : 1;
        ev.push(['kutija', v, b.stvar]);
      }
      break;
    }
    for (const z of this.zamke) {
      if (z.tko === v.id && z.do - PR.sapunicaS + 0.8 > this.t) continue; // svoju tek spušta
      if (Math.abs(razlika(this.S, z.s, b.s)) > 1.2 || Math.abs(z.u - b.u) > 1.25 || b.zrak) continue;
      const q = zavrti(b);
      if (!q) continue;
      z.do = 0;
      ev.push([q, v], ['mreza', v, { k: 'x', z: z.id }]);
    }
  }
  /** Vozač v koristi ono što nosi. */
  baci(v, red = this.poredak(), ev = []) {
    const b = v.b;
    const id = b.stvar;
    if (!id) return ev;
    if (--b.komada <= 0) b.stvar = '';
    const n = ++this.broj;
    const p = { k: id === 'trokost' ? 'kost' : id, n: `${v.id}.${n}`, s: Math.round(b.s * 10) / 10, u: Math.round(b.u * 10) / 10 };
    if (id === 'loptica') {
      const i = red.indexOf(v);
      p.m = red.slice(0, i).reverse().find((q) => !q.cilj && !q.otisao)?.id || '';
    }
    if (id === 'sapunica') p.s = Math.round(naKrug(this.S, b.s - 2.6) * 10) / 10;
    this.izvedi(v, p, ev);
    ev.push(['mreza', v, p]);
    return ev;
  }
  /** Isto se izvede kod svih, a posljedicu svatko računa samo za svoja vozila. */
  izvedi(v, p, ev = []) {
    ev.push(['stvar', v, p.k]);
    if (p.k === 'kost' && v.moj) v.b.turbo = 1.5;
    else if (p.k === 'stit') v.b.stit = PR.stit;
    else if (p.k === 'sapunica') this.zamke.push({ id: p.n, tko: v.id, s: p.s, u: p.u, do: this.t + PR.sapunicaS });
    else if (p.k === 'loptica') this.lopte.push({ id: p.n, tko: v.id, meta: p.m, s: p.s, u: p.u, t: 0 });
    else if (p.k === 'x') this.zamke = this.zamke.filter((z) => z.id !== p.z);
    else if (p.k === 'lavez') {
      for (const q of this.vozaci) {
        if (q === v || !q.moj || q.cilj || Math.abs(razlika(this.S, p.s, q.b.s)) > PR.lavez) continue;
        const r = zavrti(q.b);
        if (r) ev.push([r, q]);
      }
    }
    return ev;
  }
  tickLopte(dt, ev) {
    for (const l of this.lopte) {
      l.t += dt;
      l.s = naKrug(this.S, l.s + PR.lopta * dt);
      const m = this.vozac(l.meta);
      const d = m ? razlika(this.S, l.s, m.b.s) : 99;
      l.u += ((m && Math.abs(d) < 25 ? m.b.u : 0) - l.u) * Math.min(1, dt * 5);
      if (m && Math.abs(d) < 1.6 && Math.abs(l.u - m.b.u) < 1.7) {
        l.gotova = true;
        if (m.moj && !m.cilj) {
          const q = zavrti(m.b);
          if (q) ev.push([q, m]);
        }
      }
      if (l.t > (m ? 14 : 2.5)) l.gotova = true;
    }
    this.lopte = this.lopte.filter((l) => !l.gotova);
  }
  /** Vozila se mekano odguruju, nitko ne stane. */
  guraj() {
    const V = VOZILA[this.vrsta];
    for (const v of this.vozaci) {
      if (!v.moj || v.otisao) continue;
      for (const q of this.vozaci) {
        if (q === v || q.otisao || Math.abs(v.b.y - q.b.y) > 1.2) continue;
        const ds = razlika(this.S, q.b.s, v.b.s);
        const du = v.b.u - q.b.u;
        const d = Math.hypot(ds * 0.75, du);
        if (d >= V.r * 1.7) continue;
        const str = du || (this.vozaci.indexOf(v) > this.vozaci.indexOf(q) ? 0.1 : -0.1);
        const rub = this.S.w / 2 + tockaStaze(this.S, v.b.s, 0, T).rame - V.r * 0.6;
        v.b.u = steg(v.b.u + Math.sign(str) * (V.r * 1.7 - d) * 0.3, -rub, rub);
        tockaStaze(this.S, v.b.s, v.b.u, T);
        v.b.x = T.x;
        v.b.z = T.z;
      }
    }
  }
}
