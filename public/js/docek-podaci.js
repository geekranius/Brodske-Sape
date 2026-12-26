// Doček Nove godine: raspored predstava dronova, scenarij i paket za slavlje. Čiste funkcije, bez
// Three.js. Sve ide po pravom satu, pa je u Zagrebu i Brodu isto za sve igrače, na svim serverima.
import { jeBozic } from './bozic-podaci.js';

const SAT = 3600000;
const uZagrebu = (ms) => new Date(ms + SAT); // u to doba godine uvijek UTC+1

/** Ponoć u Hrvatskoj na koju se čeka (ili je upravo prošla) ovih blagdana, u ms. */
export function ponoc(ms = Date.now()) {
  const d = uZagrebu(ms);
  const g = d.getUTCFullYear() + (d.getUTCMonth() >= 6 ? 1 : 0);
  return Date.UTC(g, 0, 1) - SAT;
}
export const novaGodina = (ms = Date.now()) => new Date(ponoc(ms) + SAT).getUTCFullYear();

export const PRIJE = 10 * 60000; // velika predstava počinje deset minuta prije ponoći
export const POSLIJE = 15 * 60000;
export const PROBA_MS = 4.5 * 60000;
const PROBE_SATI = [17, 18, 19, 20, 21, 22]; // svaki dan u puni sat

/** Predstava koja traje u trenutku ms: { vrsta: 'velika' | 'proba', od, do, t (s od početka) } ili null. */
export function predstava(ms = Date.now()) {
  if (!jeBozic(ms)) return null;
  const p = ponoc(ms);
  if (ms >= p - PRIJE && ms < p + POSLIJE) return { vrsta: 'velika', od: p - PRIJE, do: p + POSLIJE, t: (ms - p + PRIJE) / 1000 };
  const sat = Math.floor(ms / SAT) * SAT;
  if (ms - sat < PROBA_MS && PROBE_SATI.includes(uZagrebu(ms).getUTCHours())) return { vrsta: 'proba', od: sat, do: sat + PROBA_MS, t: (ms - sat) / 1000 };
  return null;
}
/** Početak sljedeće predstave: { vrsta, od } ili null (blagdani su prošli). */
export function sljedeca(ms = Date.now()) {
  const p = ponoc(ms);
  let naj = ms < p - PRIJE ? { vrsta: 'velika', od: p - PRIJE } : null;
  for (let s = Math.floor(ms / SAT) * SAT + SAT, i = 0; i < 26; i++, s += SAT) {
    if (jeBozic(s) && PROBE_SATI.includes(uZagrebu(s).getUTCHours())) {
      if (!naj || s < naj.od) naj = { vrsta: 'proba', od: s };
      break;
    }
  }
  return naj && jeBozic(naj.od) ? naj : null;
}

// ------------------------------------------------------------------ scenarij
// [slika, trajanje u sekundama]. Slike crta dronovi.js: riječ iza „t:” je natpis, ostalo su likovi.
const proba = (g) => [
  ['spirala', 14], ['pahulja', 14], ['t:SRETNI|BLAGDANI', 16], ['pas', 26], ['sapa', 14], ['bor', 16], ['zvono', 14], ['katedrala', 18], ['tramvaj', 18], ['srce', 16], ['dvapsa', 20],
  [`t:SRETNA|${g}.`, 18], [`t:HAPPY NEW YEAR|${g}`, 18], ['zvijezda', 14], ['spirala', 14],
];
const UVOD = [
  ['spirala', 16], ['pahulja', 14], ['t:DOBRA|VEČER', 13], ['zvijezda', 13], ['pas', 26], ['kost', 13], ['katedrala', 18], ['t:ZAGREB', 12], ['tramvaj', 18], ['tvrdava', 18], ['t:SLAVONSKI|BROD', 14],
  ['bor', 16], ['snjegovic', 16], ['zvono', 14], ['dvapsa', 20], ['srce', 15], ['sat', 24],
];
const SLAVLJE = (g) => [
  [`t:SRETNA|NOVA`, 9], [`t:${g}.`, 11], ['t:HAPPY|NEW YEAR', 11], [`t:${g}`, 9], ['pas', 26], ['srce', 15], ['djetelina', 14], ['dvapsa', 22], ['sapa', 14], ['t:MIR|I RADOST', 14], ['zvijezda', 13], ['kocke', 16],
  [`t:SRETNA|${g}.`, 14], ['spirala', 14],
];
const duljina = (l) => l.reduce((s, x) => s + x[1], 0);
const uNizu = (l, t) => {
  let s = t % duljina(l);
  for (const [slika, d] of l) {
    if (s < d) return { slika, t: s, traje: d };
    s -= d;
  }
  return { slika: l[0][0], t: 0, traje: l[0][1] };
};

/** Što dronovi crtaju u trenutku ms: { slika, t, traje, odbrojavanje? } ili null. */
export function slikaNeba(ms = Date.now()) {
  const p = predstava(ms);
  if (!p) return null;
  const g = novaGodina(ms);
  if (p.vrsta === 'proba') return { ...uNizu(proba(g), p.t), vrsta: 'proba' };
  const do0 = (ponoc(ms) - ms) / 1000;
  if (do0 > 60) return { ...uNizu(UVOD, p.t), vrsta: 'velika' };
  if (do0 > 0) {
    // zadnja minuta: veliki brojevi, a od deset svake sekunde novi
    const n = Math.ceil(do0);
    const korak = n > 30 ? 10 : n > 10 ? 5 : 1;
    const broj = Math.ceil(n / korak) * korak;
    return { slika: `t:${broj}`, t: broj - do0, traje: korak, odbrojavanje: broj, vrsta: 'velika' };
  }
  return { ...uNizu(SLAVLJE(g), -do0), vrsta: 'velika' };
}

/** Paket dobiva svaki pas koji uđe u igru prije ponoći. */
export const dijeliPaket = (ms = Date.now()) => jeBozic(ms) && ms < ponoc(ms);
export function popraviDocek(s, ms = Date.now()) {
  const o = s && typeof s === 'object' ? s : {};
  const g = novaGodina(ms);
  return {
    g, paket: !!o.paket, // ukras jednom dobiven ostaje zauvijek
    dobio: o.g === g && !!o.dobio, docekao: o.g === g && !!o.docekao, javljeno: o.g === g && typeof o.javljeno === 'string' ? o.javljeno : '',
    rekviziti: Array.isArray(o.rekviziti) ? o.rekviziti.filter((x) => typeof x === 'string').slice(0, 12) : [],
    jela: Array.isArray(o.jela) ? o.jela.filter((x) => typeof x === 'string').slice(0, 40) : [],
  };
}
/** Tekst odbrojavanja: „4 d 6 h”, „3 h 12 min”, „8 min 05 s”. */
export function jos(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d) return `${d} d ${h} h`;
  if (h) return `${h} h ${m} min`;
  return `${m} min ${String(s % 60).padStart(2, '0')} s`;
}
