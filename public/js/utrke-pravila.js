// Pravila utrka, bez Three.js: vožnja auta, motora i bicikla, iznenađenja iz kutija, botovi i poredak.
// Dijele ih igra i testovi. Sve je lokalno oko sredine trkališta (utrke-staze.js).
//  • auto     drži skok u zavoju za klizanje, pusti ga za turbo; kutije nose iznenađenja
//  • motor    drži skok za turbo dok se motor ne zagrije; u zraku namjesti nagib za dobar doskok
//  • buggy    leti s dina; let i dobar doskok pune nitro, a skok ga troši (utrke-buggy.js)
//  • bicikl   drži skok za sprint dok ima snage; iza drugoga je zavjetrina i snaga se vraća brže
// `nacin` kaže što radi [Skok] ('klizanje', 'turbo', 'sprint', 'nitro'), a `stvari` ima li vrsta moći iz kutija.
// skok je ono što o toj radnji piše na ekranu, a kam udaljenost i visina kamere.
// Vozila iste vrste razlikuju se po množiteljima iz vozila-podaci.js: brojke uvijek čitaj iz brojke(b).
// Svatko računa samo svoje vozilo (domaćin i botove). O drugima zna mjesto i što su izveli.
import { uz, umBota, rng } from './sport-logika.js';
import { GARAZA, brojkeVozila, cistoVozilo } from './vozila-podaci.js';
import { staza, tockaStaze, nadjiNaStazi, naKrug, razlika, mjestoNaStartu, kut, vratiNaSmjer } from './utrke-staze.js';
import { korakBuggyja, botBuggyja } from './utrke-buggy.js';

const steg = (v, a, b) => Math.max(a, Math.min(b, v));

export const VOZILA = {
  auto: { nacin: 'klizanje', stvari: true, skok: { icon: '💨', ime: 'Klizi, pa pusti' }, kam: [6, 2.7], icon: '🏎️', maks: 20.5, ubrz: 11, skret: 1.75, trava: 0.52, r: 1.15, g: 26 },
  motor: { nacin: 'turbo', skok: { icon: '🔥', ime: 'Drži za turbo' }, kam: [5.2, 2.9], icon: '🏍️', maks: 17.5, ubrz: 12, skret: 2.1, trava: 0.6, r: 0.85, g: 22 },
  bicikl: { nacin: 'sprint', skok: { icon: '💨', ime: 'Drži za sprint' }, kam: [5.2, 2.9], icon: '🚲', maks: 11.8, ubrz: 6, skret: 1.9, trava: 0.65, r: 0.7, g: 22 },
  buggy: { nacin: 'nitro', stvari: true, skok: { icon: '🔥', ime: 'Drži za nitro' }, kam: [7.4, 3.4], icon: '🏜️', maks: 21.5, ubrz: 11, skret: 1.75, trava: 0.62, r: 1.2, g: 16.5, ovjes: 1 },
};
/** Brojke baš ovog vozila: osnova vrste puta množitelji odabranog vozila. */
export const brojke = (b) => brojkeVozila(b.vrsta, b.vozilo, VOZILA[b.vrsta]);
export const PR = {
  najvise: 8, // vozača u utrci
  turbo: 1.32, turboS: 1.1,
  klizanje: [0.7, 1.5, 2.5], // sekundi klizanja za mali, srednji i veliki turbo
  nagrada: [0.6, 1.1, 1.8], // koliko taj turbo traje
  zagrij: 3.2, hladi: 4.2, pregrijan: 2.4, gas2: 1.22, // motor
  sprint: 8, odmor: 13, umor: 0.25, sprintMul: 1.3, zavjetrina: 1.07, // bicikl
  vrti: 0.95, imun: 1.6, // zavrtio se, pa ga neko vrijeme ništa ne dira
  stit: 9, kutijaS: 4, sapunicaS: 40, lopta: 34, loptaNatrag: 16, lavez: 17, lavezDaleko: 27,
  stvari: 2, // toliko moći stane u vozilo
  baci: 26, letS: 0.55, // sapunica bačena naprijed: koliko daleko i koliko leti
  poslijeCilja: 35, // koliko se najviše čeka na ostale nakon prvog
};
// Botovi po težini (0 lako, 1 srednje, 2 teško); koliko misle kaže umBota.
//   tempo    brzina srednjeg bota prema istom takvom vozilu igrača (bot ne griješi, pa mora biti sporiji)
//   razmak   najbrži i najsporiji bot su toliko iznad i ispod tempa: uvijek netko bježi i nekoga se stiže
//   ceka     koliko najviše uspori bot koji je pobjegao prvom igraču, stize koliko ubrza onaj koji zaostaje
//   oko      oko igrača se botovi rasporede: najbrži drži toliko metara prednosti, najsporiji toliko zaostaje, pa ga
//            stignu i spori i brzi igrači; pomak pomiče cijelu skupinu (minus = iza igrača)
// Provjerava ih tests/vozila.test.mjs s igračem koji kasni i griješi.
export const BOTOVI = [
  { tempo: 0.8, razmak: 0.06, ceka: 0.34, stize: 0, oko: 40, pomak: -34 },
  { tempo: 0.86, razmak: 0.06, ceka: 0.24, stize: 0.01, oko: 45, pomak: -12 },
  { tempo: 0.93, razmak: 0.05, ceka: 0.12, stize: 0.02, oko: 45, pomak: 5 },
];
/** Koliko bot uspori ili ubrza kad je `ispred` metara ispred prvog igrača (negativno: iza njega). mjesto: -1 najsporiji bot … 1 najbrži. */
export const gumica = (B, ispred, mjesto = 0) => {
  const d = ispred - B.pomak - B.oko * mjesto;
  return d > 0 ? -steg(d / 300, 0, B.ceka) : steg((-d - 20) / 900, 0, B.stize);
};
// trening bez protivnika: sekunde za tri, dvije i jednu zvjezdicu
export const MEDALJE = { auto: [118, 132, 160], motor: [90, 102, 125], bicikl: [101, 113, 138], buggy: [130, 145, 175] }; // buggy: za jedan krug
export const STVARI = {
  kost: { icon: '🍖', ime: 'Turbo kost', opis: 'kratko ubrzanje' },
  trokost: { icon: '🍖', ime: 'Tri turbo kosti', opis: 'tri kratka ubrzanja' },
  stit: { icon: '🫧', ime: 'Mjehurić', opis: 'čuva te od jednog pogotka' },
  // smjer: može naprijed i iza sebe
  sapunica: { icon: '🧼', ime: 'Sapunica', opis: 'tko naleti, zavrti se', smjer: true },
  loptica: { icon: '🎾', ime: 'Loptica', opis: 'naprijed sama traži protivnika', smjer: true },
  lavez: { icon: '📣', ime: 'Veliki lavež', opis: 'zavrti sve na toj strani', smjer: true },
};
export const STVARI_IDS = Object.keys(STVARI);

/** Što daje kutija: prvi dobiva obranu, zadnji brzinu. mjesto 0 = prvi … 1 = zadnji. */
export function izKutije(mjesto, r) {
  const t = {
    kost: 3, trokost: Math.max(0, mjesto - 0.45) * 7, stit: 2.2 - mjesto, sapunica: 3 * (1 - mjesto) + 0.3, loptica: 0.7 + mjesto * 2.5, lavez: Math.max(0, mjesto - 0.25) * 2,
  };
  let k = r * Object.values(t).reduce((a, b) => a + b, 0);
  for (const id of STVARI_IDS) if ((k -= t[id]) < 0) return id;
  return 'kost';
}

const NISTA = { volan: 0, koci: 0, skok: false, stisak: false, nagni: 0, baci: 0, zamijeni: false };
const T = {};
const Q = {};

export function novoVozilo(vrsta, S, red, vozilo = '') {
  const m = mjestoNaStartu(S, red);
  tockaStaze(S, m.s, m.u, T);
  return {
    vrsta, vozilo: GARAZA[vrsta] ? cistoVozilo(vrsta, vozilo) : '', x: T.x, y: T.y, z: T.z, h: T.h, s: m.s, u: m.u, put: m.s - S.L, v: 0, vy: 0, zrak: false, zrakS: 0,
    klizi: 0, naboj: 0, turbo: 0, vrti: 0, imun: 0, stit: 0, trava: false, krivo: 0,
    snaga: 1, umoran: false, vruc: 0, pregrijan: 0, nagib: 0, zavjetrina: false, stvari: [], sudar: 0, volan: 0,
  };
}

/** Turbo koji je klizanje do sada nabilo: 0, 1, 2 ili 3. */
export const razinaNaboja = (naboj) => PR.klizanje.filter((t) => naboj >= t).length;

/**
 * Jedan korak vožnje. ulaz: volan -1 desno … 1 lijevo, koci 0…1, skok (drži), stisak (upravo stisnut),
 * nagni -1 nos gore … 1 nos dolje. stat: statsi psa od 0 do 1. Vraća popis onoga što se dogodilo.
 */
export function korakVozila(b, ulaz, dt, S, stat = {}, brzina = 1) {
  const V = brojke(b);
  if (V.nacin === 'nitro') return korakBuggyja(b, ulaz, dt, S, stat, brzina, V, PR.turbo);
  const ev = [];
  const { brzina: sB = 0.5, ubrzanje: sU = 0.5, okretnost: sO = 0.5, izdrzljivost: sI = 0.5 } = stat;
  const izdrzi = uz(sI, 0.4);
  const u = b.vrti > 0 ? NISTA : ulaz;
  for (const k of ['turbo', 'vrti', 'imun', 'stit', 'sudar', 'pregrijan']) b[k] = Math.max(0, b[k] - dt);
  let maks = V.maks * brzina * uz(sB, 0.14);
  let gas = V.ubrz * uz(sU);
  let skret = V.skret * uz(sO, 0.2);

  if (V.nacin === 'klizanje') {
    // tko skok već drži pa tek onda skrene, isto počne klizati
    const hoce = u.stisak || (u.skok && !b.klizi && !b.trava);
    if (hoce && !b.zrak && Math.abs(u.volan) > 0.25 && b.v > maks * 0.5) {
      b.klizi = Math.sign(u.volan);
      b.naboj = 0;
      ev.push('klizi');
    }
    if (b.klizi) {
      if (u.skok && b.v > maks * 0.4 && !b.trava && b.vrti <= 0) {
        if (!b.zrak) b.naboj += dt * (u.volan * b.klizi > 0.3 ? 1.15 : 0.8) * (V.naboj ?? 1);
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
  } else if (V.nacin === 'turbo') {
    if (u.skok && !b.pregrijan) {
      b.vruc += dt / (PR.zagrij * izdrzi * (V.zagrij ?? 1));
      maks *= PR.gas2 * (V.gas2 ?? 1);
      gas *= 1.3;
      if (b.vruc >= 1) {
        b.pregrijan = PR.pregrijan;
        ev.push('pregrijan');
      }
    } else b.vruc = Math.max(0, b.vruc - dt / PR.hladi);
    if (b.pregrijan) maks *= 0.72;
  } else if (V.nacin === 'sprint') {
    if (b.zavjetrina) maks *= PR.zavjetrina;
    if (u.skok && !b.umoran) {
      b.snaga -= dt / (PR.sprint * izdrzi * (V.sprint ?? 1));
      maks *= PR.sprintMul;
      gas *= 1.4;
      if (b.snaga <= 0) {
        b.snaga = 0;
        b.umoran = true;
        ev.push('umoran');
      }
    } else {
      b.snaga = Math.min(1, b.snaga + (dt / (PR.odmor * (V.odmor ?? 1))) * izdrzi * (b.zavjetrina ? 2 : 1));
      if (b.snaga > PR.umor) b.umoran = false;
    }
    // uzbrdo se teže penje, nizbrdo ide samo
    tockaStaze(S, b.s, 0, T);
    const uzbrdo = T.nagib * Math.cos(b.h - T.h) * 2.6;
    maks *= steg(1 - uzbrdo * (uzbrdo > 0 ? V.brdo ?? 1 : 1), 0.62, 1.3);
  }
  if (b.turbo > 0) {
    maks *= PR.turbo;
    gas *= 2.6;
  }
  if (b.trava && b.turbo <= 0 && !b.zrak) maks *= Math.min(1, V.trava);

  // ---- brzina i smjer
  if (b.vrti > 0) b.v = Math.max(3, b.v - 14 * dt);
  else if (u.koci > 0.3 && !b.zrak) b.v = b.v > 0.5 ? b.v - 22 * u.koci * dt : Math.max(-4, b.v - 6 * dt);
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
      const uz = b.vraca || Math.cos(b.h - T.h) >= 0 ? T.h : T.h + Math.PI;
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
  b.h = kut(b.h + vratiNaSmjer(b, uzStazu, T.h, dt));

  // ---- visina: brijeg podigne vozilo, a s vrha odleti
  const penje = T.nagib * uzStazu;
  if (b.zrak) {
    b.zrakS += dt;
    b.vy -= V.g * (b.teza ?? 1) * dt;
    b.y += b.vy * dt;
    if (V.nacin === 'turbo') b.nagib = Math.abs(u.nagni) > 0.2 ? steg(b.nagib - u.nagni * 2.4 * dt, -1, 1) : b.nagib + (Math.atan(penje) - b.nagib) * Math.min(1, dt * 1.6);
    if (b.y <= T.y) {
      b.y = T.y;
      b.zrak = false;
      if (b.zrakS > 0.35) {
        const greska = Math.abs(b.nagib - Math.atan(penje));
        if (V.nacin === 'turbo' && b.zrakS > 0.45 && greska < 0.22) {
          b.turbo = Math.max(b.turbo, 0.7 * (V.doskok ?? 1));
          b.vruc = Math.max(0, b.vruc - 0.3);
          ev.push('doskok');
        } else if (V.nacin === 'turbo' && greska > 0.8) {
          b.v *= 0.6;
          ev.push('tezak');
        } else ev.push('tlo');
      }
      b.vy = 0;
    }
  } else {
    const vy = penje * b.v;
    // brzina prema gore iz prošlog koraka: ako tlo pada brže nego teža, vozilo je u zraku
    const slobodno = b.y + (b.vy - V.g * (b.teza ?? 1) * dt) * dt;
    if (b.vy > 1.2 && slobodno > T.y + 0.004 && b.v > 6) {
      b.zrak = true;
      b.zrakS = 0;
      b.y = slobodno;
      b.vy -= V.g * (b.teza ?? 1) * dt;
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
  b.vrti = PR.vrti * (brojke(b).vrti ?? 1);
  b.imun = PR.vrti + PR.imun;
  b.turbo = 0;
  b.klizi = 0;
  b.naboj = 0;
  b.v *= 0.55;
  return 'vrti';
}

// ------------------------------------------------------------------ bot
const A = {};
/**
 * Koju moć i kamo bi bot sada: [redni broj, smjer] ili null. Naprijed cilja onoga tko bježi, iza sebe onoga tko ga lovi.
 */
function moc(b, S, drugi, ravno, ceka) {
  const d = drugi.map((q) => razlika(S, b.s, q.s));
  const ispred = (n) => d.some((x) => x > 1 && x < n);
  const iza = (n) => d.some((x) => x < -1 && x > -n);
  for (let i = 0; i < b.stvari.length; i++) {
    const { id } = b.stvari[i];
    if (id === 'kost' || id === 'trokost' ? ravno : id === 'stit' && !b.stit) return [i, 1];
    if (id === 'lavez' && (ispred(22) || iza(16))) return [i, ispred(22) ? 1 : -1];
    if (id === 'loptica' && (ispred(90) || iza(18))) return [i, ispred(90) ? 1 : -1];
    if (id === 'sapunica' && (iza(14) || ceka < -5)) return [i, iza(14) || !ispred(45) ? -1 : 1];
  }
  return ceka < -12 ? [0, -1] : null;
}
/** Što bot stišće. um: { r: slučaj, linija, vjestina }. drugi: ostala vozila, zamke: [{ s, u }]. */
export function ulazBota(b, um, S, drugi = [], zamke = [], dt = 1 / 60) {
  const V = brojke(b);
  const o = { volan: 0, koci: 0, skok: false, stisak: false, nagni: 0, baci: 0, zamijeni: false };
  const naprijed = 5 + b.v * 0.42;
  tockaStaze(S, b.s + naprijed, 0, A);
  // zavoj siječe iznutra, a svaki bot ima i svoju liniju
  let u = steg(A.k * 60, -1, 1) * S.w * 0.06 + um.linija * S.w * 0.2;
  const kutija = S.kutije.find(([ks]) => {
    const d = razlika(S, b.s, ks);
    return d > 2 && d < 26;
  });
  if (kutija && b.stvari.length < PR.stvari) u = kutija[1].reduce((a, c) => (Math.abs(c - b.u) < Math.abs(a - b.u) ? c : a));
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
  if (V.nacin === 'klizanje') {
    if (b.klizi) o.skok = Math.sign(kZbroj || 0) === b.klizi && (Math.abs(kZbroj / 6) > 0.012 || (b.naboj > 0.45 && b.naboj < 0.7)) && Math.abs(greska) < 0.7;
    else if (Math.abs(kZbroj / 6) > 0.034 && um.vjestina > 0.35 && Math.sign(kZbroj) === Math.sign(o.volan) && Math.abs(o.volan) > 0.3 && um.rok < 0) {
      o.skok = o.stisak = true;
      um.rok = 0.6 + (1 - um.vjestina) * 3 * um.r();
    }
  } else if (V.nacin === 'turbo') {
    o.skok = kMax < 0.045 && b.vruc < 0.55 + um.vjestina * 0.35 && (um.gura || b.vruc < 0.3) && um.vjestina > 0.1;
    um.gura = o.skok;
    if (b.zrak && um.vjestina > 0.5) o.nagni = steg((b.nagib - Math.atan(tockaStaze(S, b.s + b.v * 0.25, 0, A).nagib)) * 4, -1, 1);
  } else if (V.nacin === 'sprint') {
    const kraj = b.put > S.L * S.krugova - 130;
    o.skok = kMax < 0.07 && !b.umoran && (um.gura ? b.snaga > (kraj ? 0.02 : 0.45 - um.vjestina * 0.2) : b.snaga > (kraj ? 0.1 : 0.85));
    um.gura = o.skok;
  } else if (V.nacin === 'nitro') botBuggyja(b, um, S, o, kMax, dt);
  um.ceka = b.stvari.length ? (um.ceka ?? 0.8 + um.r() * 4) - dt : undefined;
  if (um.ceka < 0) {
    const m = moc(b, S, drugi, kMax < 0.05, um.ceka);
    if (m) {
      [o.zamijeni, o.baci] = [m[0] === 1, m[1]];
      um.ceka = undefined; // druga moć čeka svoj trenutak
    }
  }
  return o;
}

// ------------------------------------------------------------------ utrka
export class Utrka {
  /**
   * vrsta: 'auto' | 'motor' | 'bicikl' | 'buggy'. vozaci: [{ id, ime, bot, moj, s, vozilo }] redom na startu, s = statsi psa.
   * moj = ovo vozilo računa ovaj uređaj. Ostalima mjesto postavlja mreža.
   */
  constructor(vrsta, vozaci, { seme = 1, tezina = 1, t = -4, krugova = 0, varijanta = '' } = {}) {
    this.brze = varijanta === 'turbo_v' ? 1.2 : 1; // zabavna pravila: sport-varijante.js
    this.kisa = varijanta === 'kutije';
    this.vrsta = vrsta;
    this.S = staza(vrsta);
    if (krugova) this.S = { ...this.S, krugova };
    this.r = rng(seme);
    this.B = BOTOVI[tezina] || BOTOVI[1];
    this.t = t; // sekunde od starta, prije njega negativno
    this.zamke = []; // sapunice: { id, tko, s, u, od, do, iz }; iz = odakle leti kad je bačena naprijed
    this.lopte = []; // { id, tko, meta, sm, s, u, t }
    this.kutije = this.S.kutije.flatMap(([s, us]) => us.map((u) => ({ s, u, od: -99 })));
    this.broj = 0;
    // svaki bot dobije svoje mjesto u razmaku, promiješano iz sjemena (isto kod svih igrača)
    const red = vozaci.filter((v) => v.bot).map((v, i) => [rng(seme * 17 + i * 389)(), v.id]).sort((a, b) => a[0] - b[0]).map(([, id]) => id);
    const mjesto = (id) => (red.length > 1 ? (red.indexOf(id) / (red.length - 1)) * 2 - 1 : 0);
    this.vozaci = vozaci.map((v, i) => {
      const w = rng(seme * 31 + i * 977);
      return {
        ...v, b: Object.assign(novoVozilo(vrsta, this.S, i, v.vozilo), varijanta === 'mjesec' ? { teza: 0.45 } : null), cilj: 0,
        um: v.bot ? { r: w, linija: w() * 2 - 1, vjestina: steg(umBota(tezina) * 1.25 - 0.2 + (w() - 0.5) * 0.25, 0, 1), mjesto: mjesto(v.id), brzina: this.B.tempo * (1 + this.B.razmak * mjesto(v.id)) } : null,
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
  /** Svi ljudi su u cilju, ili je prošlo dovoljno vremena otkad je stigao prvi čovjek ili zadnji bot. */
  get gotova() {
    const ljudi = this.vozaci.filter((v) => !v.bot && !v.otisao);
    const prvi = Math.min(...ljudi.map((v) => v.cilj || Infinity));
    const botovi = this.vozaci.filter((v) => v.bot && !v.otisao).map((v) => v.cilj || Infinity);
    const zadnjiBot = botovi.length ? Math.max(...botovi) : Infinity;
    return ljudi.every((v) => v.cilj) || this.t > prvi + PR.poslijeCilja || this.t > zadnjiBot * 2.5 + 30;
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
    const red = this.poredak().filter((v) => !v.otisao); // tko je izašao, stoji na stazi: botovi ga ne čekaju
    const vodeci = red.find((v) => !v.bot) || red[0];
    for (const v of this.vozaci) {
      const b = v.b;
      if (!v.moj || v.otisao) continue;
      let ulaz = ulazi.get(v.id) || NISTA;
      let brzina = 1;
      if (v.cilj || v.bot) {
        v.um ||= { r: rng(7), linija: 0, vjestina: 0.3, brzina: 0.7 };
        ulaz = ulazBota(b, v.um, this.S, this.vozaci.filter((q) => q !== v && !q.otisao).map((q) => q.b), this.zamke, dt);
        // bot koji pobjegne pričeka igrača, a potrčati za njim smije samo malo
        brzina = v.um.brzina * (v.bot && !v.cilj ? (vodeci.bot ? 1 : 1 + gumica(this.B, b.put - vodeci.b.put, v.um.mjesto)) : 0.8);
      }
      if (VOZILA[this.vrsta].nacin === 'sprint') b.zavjetrina = this.vozaci.some((q) => q !== v && !q.otisao && razlika(this.S, b.s, q.b.s) > 1.2 && razlika(this.S, b.s, q.b.s) < 6.5 && Math.abs(q.b.u - b.u) < 1.3);
      for (const e of korakVozila(b, ulaz, dt, this.S, v.s, brzina * this.brze)) ev.push([e, v]);
      if (v.cilj) continue;
      if (ulaz.zamijeni) this.zamijeni(v, ev);
      if (ulaz.baci && b.stvari.length) this.baci(v, Math.sign(ulaz.baci), red, ev);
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
      if (this.t - k.od < (this.kisa ? 1.2 : PR.kutijaS) || Math.abs(razlika(this.S, k.s, b.s)) > 1.5 || Math.abs(k.u - b.u) > 1.6) continue;
      k.od = this.t;
      for (let i = this.kisa ? 2 : 1; i > 0 && b.stvari.length < PR.stvari; i--) {
        const id = red.length > 1 ? izKutije(red.indexOf(v) / (red.length - 1), this.r()) : 'kost'; // sam na stazi: samo turbo
        b.stvari.push({ id, n: id === 'trokost' ? 3 : 1 });
        ev.push(['kutija', v, id]);
      }
      break;
    }
    for (const z of this.zamke) {
      if (this.t - z.od < (z.iz != null ? PR.letS : z.tko === v.id ? 0.8 : 0)) continue; // još leti, ili je svoju tek spustio
      if (Math.abs(razlika(this.S, z.s, b.s)) > 1.2 || Math.abs(z.u - b.u) > 1.25 || b.zrak) continue;
      const q = zavrti(b);
      if (!q) continue;
      z.do = 0;
      ev.push([q, v], ['mreza', v, { k: 'x', z: z.id }]);
    }
  }
  /** Druga moć postaje odabrana. */
  zamijeni(v, ev = []) {
    if (v.b.stvari.length < 2) return ev;
    v.b.stvari.push(v.b.stvari.shift());
    ev.push(['zamjena', v]);
    return ev;
  }
  /** Vozač v koristi odabranu moć: smjer 1 naprijed, -1 iza sebe (turbu i mjehuriću je svejedno). */
  baci(v, smjer = 1, red = this.poredak(), ev = []) {
    const b = v.b;
    const m = b.stvari[0];
    if (!m) return ev;
    const { id } = m;
    if (--m.n <= 0) b.stvari.shift();
    const n = ++this.broj;
    const sm = smjer < 0 ? -1 : 1;
    const p = { k: id === 'trokost' ? 'kost' : id, n: `${v.id}.${n}`, s: Math.round(b.s * 10) / 10, u: Math.round(b.u * 10) / 10 };
    if (STVARI[id].smjer) p.sm = sm;
    if (id === 'loptica') {
      const i = red.indexOf(v);
      p.m = (sm > 0 && red.slice(0, i).reverse().find((q) => !q.cilj && !q.otisao)?.id) || '';
    }
    if (id === 'sapunica') p.s = Math.round(naKrug(this.S, b.s + (sm > 0 ? PR.baci : -2.6)) * 10) / 10;
    this.izvedi(v, p, ev);
    ev.push(['mreza', v, p]);
    return ev;
  }
  /** Isto se izvede kod svih, a posljedicu svatko računa samo za svoja vozila. */
  izvedi(v, p, ev = []) {
    ev.push(['stvar', v, p.k]);
    if (p.k === 'kost' && v.moj) v.b.turbo = 1.5;
    else if (p.k === 'stit') v.b.stit = PR.stit;
    else if (p.k === 'sapunica') this.zamke.push({ id: p.n, tko: v.id, s: p.s, u: p.u, od: this.t, do: this.t + PR.sapunicaS, ...(p.sm === 1 ? { iz: naKrug(this.S, p.s - PR.baci) } : {}) });
    else if (p.k === 'loptica') this.lopte.push({ id: p.n, tko: v.id, meta: p.m, sm: p.sm === -1 ? -1 : 1, s: p.s, u: p.u, t: 0 });
    else if (p.k === 'x') {
      this.zamke = this.zamke.filter((z) => z.id !== p.z);
      this.lopte = this.lopte.filter((l) => l.id !== p.z);
    }
    else if (p.k === 'lavez') {
      for (const q of this.vozaci) {
        if (q === v || !q.moj || q.cilj) continue;
        const d = razlika(this.S, p.s, q.b.s);
        // bez smjera (starija verzija igre) lavež ide na sve strane
        if (p.sm ? d * p.sm < -2 || d * p.sm > PR.lavezDaleko : Math.abs(d) > PR.lavez) continue;
        const r = zavrti(q.b);
        if (r) ev.push([r, q]);
      }
    }
    return ev;
  }
  tickLopte(dt, ev) {
    for (const l of this.lopte) {
      l.t += dt;
      l.s = naKrug(this.S, l.s + (l.sm < 0 ? -PR.loptaNatrag : PR.lopta) * dt);
      const m = this.vozac(l.meta);
      const d = m ? razlika(this.S, l.s, m.b.s) : 99;
      if (m) l.u += ((Math.abs(d) < 25 ? m.b.u : 0) - l.u) * Math.min(1, dt * 5);
      // bez mete se kotrlja ravno i dira prvoga na kojeg naiđe
      for (const q of m ? [m] : this.vozaci) {
        if (q.otisao || (!m && q.id === l.tko && l.t < 1.5)) continue;
        if (Math.abs(razlika(this.S, l.s, q.b.s)) > 1.6 || Math.abs(l.u - q.b.u) > 1.7) continue;
        l.gotova = true;
        if (q.moj && !q.cilj) {
          const z = zavrti(q.b);
          if (z) ev.push([z, q]);
          ev.push(['mreza', q, { k: 'x', z: l.id }]);
        }
        break;
      }
      if (l.t > (m ? 14 : 2.8)) l.gotova = true;
    }
    this.lopte = this.lopte.filter((l) => !l.gotova);
  }
  /** Vozila se mekano odguruju, nitko ne stane. Teže se manje pomakne. */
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
        const [mv, mq] = [brojke(v.b).masa ?? 1, brojke(q.b).masa ?? 1];
        const udio = mq / (mv + mq);
        const str = du || (this.vozaci.indexOf(v) > this.vozaci.indexOf(q) ? 0.1 : -0.1);
        const rub = this.S.w / 2 + tockaStaze(this.S, v.b.s, 0, T).rame - V.r * 0.6;
        v.b.u = steg(v.b.u + Math.sign(str) * (V.r * 1.7 - d) * 0.6 * udio, -rub, rub);
        tockaStaze(this.S, v.b.s, v.b.u, T);
        v.b.x = T.x;
        v.b.z = T.z;
      }
    }
  }
}
