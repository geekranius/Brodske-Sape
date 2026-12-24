// Zajednička pravila svih sportova: kako statsi psa djeluju, kakvi su botovi, tko je u kojoj ekipi i kolika
// je nagrada. Jedino mjesto za te odluke; nijedan sport ih ne računa po svome. Bez Three.js, za igru, domaćina i testove.
import { cistoVozilo, voziloBota } from './vozila-podaci.js';
import { POMOCNICI, POMOCNICI_IDS } from './pomocnici.js';
import { varijanta } from './sport-varijante.js';

const steg = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------------ statsi psa → sport
// Svaki je od 0 do 1. Novi pas ima oko 0,2–0,4, dobro razvijen oko 0,7, a 1 se nikad ne dosegne sasvim.
export const SPORT_STATSI = {
  brzina: { name: 'Brzina', icon: '💨', opis: 'najveća brzina' },
  ubrzanje: { name: 'Ubrzanje', icon: '🚀', opis: 'start i zalet' },
  okretnost: { name: 'Okretnost', icon: '🤸', opis: 'skretanje, okreti i ravnoteža' },
  snaga: { name: 'Snaga', icon: '💪', opis: 'udarac, bacanje i borba za loptu' },
  skok: { name: 'Skok', icon: '🦘', opis: 'visina i daljina skoka' },
  izdrzljivost: { name: 'Izdržljivost', icon: '🫁', opis: 'koliko dugo pas drži tempo' },
  preciznost: { name: 'Preciznost', icon: '🎯', opis: 'koliko točno pogađa' },
  taktika: { name: 'Taktika', icon: '🧠', opis: 'suigrači i suci: kako razumiju psa' },
};
export const SPORT_STATSI_IDS = Object.keys(SPORT_STATSI);

/** Osobina (3 = početnik, 20 = najviše bez opreme) u broj od 0 do 1: prvi bodovi vrijede najviše. */
export const izOsobine = (n) => 1 - Math.exp(-Math.max(0, (Number(n) || 0) - 1.5) / 11);

/**
 * Statsi psa u sportu.
 * @param {object} o  ukupne osobine psa: { snaga, spretnost, izdrzljivost, njuh, pamet, sarm }
 * @param {object} st game.getStats(): { speed, jump, swim … } (oprema, vještine i poslastice)
 */
export function sportStatsi(o = {}, st = {}) {
  const a = (id) => izOsobine(o[id] ?? 3);
  const dodatak = (v, k = 0.35) => steg((Number(v) || 1) - 1, 0, 1) * k;
  const s = {
    brzina: 0.75 * a('spretnost') + 0.25 * a('izdrzljivost') + dodatak(st.speed),
    ubrzanje: 0.55 * a('spretnost') + 0.45 * a('snaga') + dodatak(st.speed, 0.2),
    okretnost: 0.8 * a('spretnost') + 0.2 * a('pamet'),
    snaga: a('snaga'),
    skok: 0.65 * a('spretnost') + 0.35 * a('snaga') + dodatak(st.jump),
    izdrzljivost: a('izdrzljivost'),
    preciznost: 0.5 * a('pamet') + 0.3 * a('njuh') + 0.2 * a('spretnost'),
    taktika: 0.6 * a('pamet') + 0.4 * a('sarm'),
  };
  for (const k of SPORT_STATSI_IDS) s[k] = Math.round(steg(s[k]) * 1000) / 1000;
  return s;
}

/** Statsi koji su došli preko mreže: uvijek svi, uvijek od 0 do 1. */
export function cistiStatse(s) {
  return Object.fromEntries(SPORT_STATSI_IDS.map((k) => [k, Math.round(steg(Number(s?.[k]) || 0) * 1000) / 1000]));
}

/**
 * Množitelj iz stata: 1 je pas s 0,5. Zadani raspon 0,3 daje od 0,85 do 1,15, pa jak pas ima prednost,
 * ali dobar igrač sa slabijim psom i dalje može pobijediti. Preko 0,4 ne ići.
 */
export const uz = (v, raspon = 0.3) => 1 + (steg(Number(v) || 0) - 0.5) * Math.min(0.4, raspon);

/** Koliko je pas dobar baš u ovom sportu (0 do 1): prosjek važnih statsa. */
export function ocjenaPsa(def, s) {
  let zbroj = 0;
  let tezina = 0;
  for (const [k, w] of Object.entries(def?.statsi || {})) {
    zbroj += (s?.[k] || 0) * w;
    tezina += w;
  }
  return tezina ? zbroj / tezina : 0.5;
}

// ------------------------------------------------------------------ botovi
export const TEZINE = [
  { id: 'lako', name: 'Lako', icon: '🐣', stat: 0.18, um: 0.35 },
  { id: 'srednje', name: 'Srednje', icon: '🐕', stat: 0.42, um: 0.65 },
  { id: 'tesko', name: 'Teško', icon: '🐺', stat: 0.72, um: 0.92 },
];
/** Koliko bot dobro misli (0 do 1): brzina odluke i točnost, isto u svim sportovima. */
export const umBota = (tezina) => (TEZINE[tezina] || TEZINE[1]).um;

export function rng(sjeme) {
  let s = sjeme >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Statsi bota. Botovi se malo prilagode igračima (najviše 40 %), pa „srednje” ima smisla i početniku i jakom psu,
 * a razvijen pas i dalje osjeti da je jači.
 */
export function statsiBota(tezina, r, prosjek = 0.4) {
  const T = TEZINE[tezina] || TEZINE[1];
  const cilj = T.stat * 0.6 + steg(prosjek + (T.stat - 0.42) * 0.7) * 0.4;
  return Object.fromEntries(SPORT_STATSI_IDS.map((k) => [k, Math.round(steg(cilj + (r() - 0.5) * 0.16, 0.05, 0.95) * 1000) / 1000]));
}

// ------------------------------------------------------------------ tko igra
export const NACINI = {
  botovi: { name: 'Protiv botova', icon: '🤖', opis: 'Svi igrači su zajedno, a protivnici su botovi.' },
  igraci: { name: 'Igrači protiv igrača', icon: '🐕', opis: 'Biraj ekipu. Prazna mjesta mogu popuniti botovi.' },
  sam: { name: 'Trening', icon: '⏱️', opis: 'Bez protivnika. Vježbaj i ruši svoj rekord.' },
};
export function naciniZa(def) {
  return ['botovi', 'igraci', ...(def.sam ? ['sam'] : [])];
}
/** Najviše igrača (ljudi) u sobi s ovim postavkama. */
export function mjestaZaIgrace(def, p) {
  if (def.ekipe === 2) return p.nacin === 'igraci' ? p.po * 2 : p.po;
  return p.po;
}
/** Postavke uvijek u dopuštenim granicama. */
export function cistiPostavke(def, p = {}) {
  const n = Math.round(Number(p.po));
  const staze = def.staze || [];
  const staza = staze.some((s) => s.id === p.staza) ? p.staza : staze[0]?.id || '';
  return {
    nacin: naciniZa(def).includes(p.nacin) ? p.nacin : 'botovi',
    po: steg(Number.isFinite(n) ? n : def.po.zadano, def.po.min, def.po.max),
    popuni: p.popuni !== false,
    tezina: [0, 1, 2].includes(p.tezina) ? p.tezina : 1,
    staza,
    varijanta: varijanta(def.id, p.varijanta, staza)?.id || '',
  };
}

/** Zašto se ne može krenuti, ili '' ako može. igraci = [{ ekipa }] */
export function zapreka(def, p, igraci) {
  if (!igraci.length) return 'Nema igrača.';
  if (def.ekipe === 2 && p.nacin === 'igraci' && !p.popuni) {
    for (const e of [0, 1]) if (!igraci.some((i) => i.ekipa === e)) return 'Svaka ekipa treba barem jednog psa. Uključi botove ili pričekaj igrača.';
  }
  if (def.ekipe !== 2 && p.nacin === 'igraci' && igraci.length < 2 && !p.popuni) return 'Čeka se još barem jedan igrač. Možeš uključiti i botove.';
  return '';
}

/**
 * Konačni sastav: ljudi i botovi. Isti ulaz daje isti izlaz (sjeme).
 * igraci: [{ id, ime, dogId, ekipa, s, vozilo }] → [{ id, ime, dogId, ekipa, s, bot, vozilo }]; bez ekipa je ekipa redni broj natjecatelja.
 */
export function sloziSastav(def, p, igraci, sjeme = 1) {
  const r = rng(sjeme);
  const psi = [...POMOCNICI_IDS].sort(() => 0);
  for (let i = psi.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [psi[i], psi[j]] = [psi[j], psi[i]];
  }
  const prosjek = igraci.reduce((n, i) => n + ocjenaPsa(def, i.s), 0) / (igraci.length || 1);
  const out = igraci.map((i) => ({ id: i.id, ime: i.ime, dogId: i.dogId, ekipa: i.ekipa, s: cistiStatse(i.s), bot: false, ...(def.vozila ? { vozilo: cistoVozilo(def.vozila, i.vozilo) } : {}) }));
  let n = 0;
  const bot = (ekipa) => {
    const pas = psi[n % psi.length];
    const krug = Math.floor(n / psi.length); // više od osam botova: isto ime dobije broj
    n++;
    out.push({ id: `bot${n}`, ime: `${POMOCNICI[pas].ime}${krug ? ` ${krug + 1}` : ''}`, dogId: pas, ekipa, s: statsiBota(p.tezina, r, prosjek), bot: true, ...(def.vozila ? { vozilo: voziloBota(def.vozila, sjeme, n) } : {}) });
  };
  if (p.nacin === 'sam') return out.map((o, i) => ({ ...o, ekipa: def.ekipe === 2 ? 0 : i }));
  if (def.ekipe === 2) {
    if (p.nacin === 'botovi') for (const o of out) o.ekipa = 0;
    for (const e of [0, 1]) {
      const ljudi = out.filter((o) => !o.bot && o.ekipa === e).length;
      if (p.nacin === 'botovi' || p.popuni) for (let i = ljudi; i < p.po; i++) bot(e);
    }
    return out;
  }
  if (p.nacin === 'botovi' || p.popuni) while (out.length < p.po) bot(0);
  return out.map((o, i) => ({ ...o, ekipa: i }));
}

// ------------------------------------------------------------------ rezultat i nagrada
/**
 * Uspjeh od 0 do 3 zvjezdice iz ishoda. ishod: { mjesto, od } za utrke i natjecanja (1 = prvi),
 * ili { pobjeda: true|false|null } za ekipe (null = neriješeno), ili { zvjezdice } kad sport sam ocjenjuje (trening).
 */
export function zvjezdice(ishod = {}) {
  if (Number.isFinite(ishod.zvjezdice)) return steg(Math.round(ishod.zvjezdice), 0, 3);
  if ('pobjeda' in ishod) return ishod.pobjeda === true ? 3 : ishod.pobjeda === null ? 2 : 1;
  if (ishod.mjesto) return ishod.mjesto === 1 ? 3 : ishod.mjesto === 2 ? 2 : ishod.mjesto <= Math.max(3, Math.ceil((ishod.od || 0) / 2)) ? 1 : 0;
  return 0;
}
const NAGRADA = [{ bones: 6, xp: 10 }, { bones: 22, xp: 28 }, { bones: 38, xp: 44 }, { bones: 60, xp: 66 }];
/** Koliko puta više vrijedi odabrana staza jer traje dulje. */
export const duljinaStaze = (def, id) => def?.staze?.find((s) => s.id === id)?.duljina || 1;
/** Teži botovi, pravi protivnici i dulja igra vrijede više. */
export function nagradaSporta(zv, p = {}, def = null) {
  const N = NAGRADA[steg(zv, 0, 3)];
  const k = p.nacin === 'sam' ? 0.7 : p.nacin === 'igraci' ? 1.25 : [0.8, 1, 1.3][p.tezina] || 1;
  const d = k * duljinaStaze(def, p.staza);
  return { bones: Math.round(N.bones * d), xp: Math.round(N.xp * d) };
}
