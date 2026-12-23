// Šapski: izmišljeni jezik likova. Likovi govore tečne izmišljene rečenice prirodnim glasom:
// svaki dio teksta dobije rečenicu slične duljine i iste melodije (zarez, točka, pitanje,
// uskličnik), a isti tekst uvijek zvuči isto.
//
// Ovdje su glas lika (glasGovora), izbor rečenica (izgovorPlan) i karta snimki zvuk/glas-*.mp3
// (izvor je u public/zvuk/IZVORI.md). Pušta ih zvuk-svijeta.js.
import { slucajno } from './zvuk-sinteza.js';
import { izvorno } from './jezik.js';

/** Snimke po glasu (~200–280 KB svaka) i znaku na kraju: [slogova, početak s, trajanje s]. */
export const RECENICE = {
  niski: {
    '.': [[2, 0.1, 0.337], [2, 0.537, 0.425], [4, 1.062, 0.941], [4, 2.103, 0.815], [6, 3.018, 1.619], [6, 4.737, 1.322], [9, 6.159, 1.714], [9, 7.973, 1.938]],
    '!': [[2, 10.011, 0.322], [2, 10.433, 0.533], [4, 11.066, 0.808], [4, 11.974, 0.814], [6, 12.888, 1.495], [6, 14.483, 1.244], [9, 15.827, 1.63], [9, 17.557, 1.745]],
    '?': [[2, 19.402, 0.316], [2, 19.818, 0.334], [4, 20.252, 0.774], [4, 21.126, 0.769], [6, 21.995, 1.496], [6, 23.591, 1.475], [9, 25.166, 1.642], [9, 26.908, 1.948]],
    ',': [[2, 28.956, 0.463], [2, 29.519, 0.51], [4, 30.129, 0.918], [4, 31.147, 0.861], [6, 32.108, 1.521], [6, 33.729, 1.294], [9, 35.123, 2.002], [9, 37.225, 2.195]],
  },
  zenski: {
    '.': [[2, 0.1, 0.687], [2, 0.887, 0.468], [4, 1.455, 1.089], [4, 2.644, 1.131], [6, 3.875, 1.965], [6, 5.94, 1.534], [9, 7.574, 2.59], [9, 10.264, 2.328]],
    '!': [[2, 12.692, 0.628], [2, 13.42, 0.555], [4, 14.075, 0.867], [4, 15.042, 1.262], [6, 16.404, 1.539], [6, 18.043, 1.752], [9, 19.895, 2.653], [9, 22.648, 2.652]],
    '?': [[2, 25.4, 0.55], [2, 26.05, 0.626], [4, 26.776, 1.041], [4, 27.917, 0.948], [6, 28.965, 1.522], [6, 30.587, 1.563], [9, 32.25, 2.409], [9, 34.759, 2.47]],
    ',': [[2, 37.329, 0.751], [2, 38.18, 0.572], [4, 38.852, 1.052], [4, 40.004, 1.029], [6, 41.133, 1.516], [6, 42.749, 1.735], [9, 44.584, 2.389], [9, 47.073, 2.052]],
  },
  djecji: {
    '.': [[2, 0.1, 0.639], [2, 0.839, 0.57], [4, 1.509, 1.255], [4, 2.864, 1.203], [6, 4.167, 1.939], [6, 6.206, 1.799], [9, 8.105, 2.551], [9, 10.756, 2.209]],
    '!': [[2, 13.065, 0.697], [2, 13.862, 0.814], [4, 14.776, 0.906], [4, 15.782, 1.181], [6, 17.063, 2.064], [6, 19.227, 1.569], [9, 20.896, 3.669], [9, 24.665, 2.799]],
    '?': [[2, 27.564, 0.494], [2, 28.158, 0.711], [4, 28.969, 1.167], [4, 30.236, 1.168], [6, 31.504, 1.997], [6, 33.601, 2.29], [9, 35.991, 3.124], [9, 39.215, 2.852]],
    ',': [[2, 42.167, 0.524], [2, 42.791, 0.747], [4, 43.638, 1.103], [4, 44.841, 1.213], [6, 46.154, 1.778], [6, 48.032, 2.031], [9, 50.163, 2.779], [9, 53.042, 2.76]],
  },
};

/** Brzina puštanja na kojoj snimke tog glasa teku prirodnim tempom. */
export const SREDINA_GLASA = { niski: 0.95, zenski: 1.35, djecji: 1.72 };

function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ------------------------------------------------------------------ jezik
const NAJVISE_SLOGOVA = 22; // oko pet sekundi: dok pročitaš rečenicu
const NAJDULJI_DIO = 10;

/** Tekst → dijelovi rečenica: [{ slogova, znak: ',', '.', '?' ili '!', tekst }] */
export function naDijelove(text, najvise = NAJVISE_SLOGOVA) {
  const t = String(text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/(\d+)/g, ' tri ');
  const out = [];
  let ukupno = 0;
  let dio = { slogova: 0, znak: '', tekst: '' };
  const zavrsi = (znak) => {
    if (dio.slogova) out.push({ ...dio, znak });
    dio = { slogova: 0, znak: '', tekst: '' };
  };
  for (const [, rijec, iza] of t.matchAll(/([\p{L}]+)([^\p{L}]*)/gu)) {
    if (ukupno >= najvise) break;
    const w = rijec.toLowerCase();
    const n = Math.max(1, Math.min(3, (w.match(/[aeiou]|(?<![aeiou])r(?![aeiou])/g) || []).length));
    if (dio.slogova + n > NAJDULJI_DIO) zavrsi(',');
    dio.slogova += n;
    dio.tekst += ` ${w}`;
    ukupno += n;
    const znak = /\?/.test(iza) ? '?' : /!/.test(iza) ? '!' : /[.…:]/.test(iza) ? '.' : /[,;–—(]/.test(iza) ? ',' : '';
    if (znak) zavrsi(znak);
  }
  zavrsi(/\?\s*$/.test(t) ? '?' : /!\s*$/.test(t) ? '!' : '.');
  // tekst prekinut zbog duljine ipak završi mirno
  if (out.at(-1)?.znak === ',') out.at(-1).znak = '.';
  return out;
}

// ------------------------------------------------------------------ glas lika
const MUSKA_NA_A = new Set(['luka', 'joza', 'jura', 'borna', 'nikola', 'matija', 'ilija', 'toma', 'andrija', 'ivica', 'braca', 'stipa', 'mata', 'grga', 'jakša', 'jurina']);
const DIJETE = /dijete|dječa|djevojčic|\bmali\b|\bmala\b|brat\b|najmlađi|klinac|štene|snjegovića|crvene kovanice/;
const ZIVOTINJE = { cat: 1.75, parrot: 1.85, owl: 1.02, horse: 0.8, rabbit: 1.8, dog: 1.2 };
// likovi iz basni (basne-likovi.js), prema vrsti
const IZ_BASNI = { satir: 0.92, kopun: 1.35, zdral: 1.3, kurjak: 0.82, ptica: 1.85, stablo: 0.78, koza: 1.5, krava: 0.86, bagan: 1.9 };

/** Spol iz imena: hrvatska ženska imena završavaju na -a, muške iznimke su popisane. */
export function jeZenski(npc) {
  const puno = izvorno(npc?.name || '');
  const ime = String(puno).trim().toLowerCase().split(/\s+/).at(-1) || '';
  if (/^(baka|teta|kumica)\b/i.test(puno)) return true;
  if (/^(djed|kapetan|div|dječak)\b/i.test(puno)) return false;
  return ime.endsWith('a') && !MUSKA_NA_A.has(ime);
}

/**
 * skup: koje snimke lik koristi; visina: brzina puštanja (1 = glas sa snimke, više = tanji i
 * mlađi glas). Isti lik na dva mjesta (isto ime) ima isti glas.
 */
export function glasGovora(npc) {
  const glas = (visina) => ({ skup: visina < 1.12 ? 'niski' : visina < 1.55 ? 'zenski' : 'djecji', visina });
  if (!npc) return glas(1.35);
  const r = slucajno(hash(izvorno(npc.name) || npc.id || ''));
  r();
  const opis = `${izvorno(npc.name) || ''} ${izvorno(npc.role) || ''}`.toLowerCase();
  const ziv = ZIVOTINJE[npc.kind] || IZ_BASNI[npc.vrsta];
  const malo = 0.93 + r() * 0.14;
  if (ziv) return glas(ziv * malo);
  if (/^div\b/.test(opis)) return glas(0.7);
  if (/^vila\b/.test(opis)) return glas(1.6);
  if (DIJETE.test(opis)) return glas(1.72 * malo);
  const star = /^(baka|djed)\b/.test(opis);
  if (jeZenski(npc)) return glas((star ? 1.28 : 1.4) * malo);
  const dubok = npc.kind === 'biker' || /kovač|rudar|bačvar|kapetan/.test(opis);
  return glas((dubok ? 0.91 : 1) * malo);
}

// ------------------------------------------------------------------ izgovor
/** Koja se snimka kada pušta: [{ skup, znak, n, t, traj, brzina }], t i traj u sekundama. */
export function izgovorPlan(dijelovi, glas) {
  const plan = [];
  let t = 0;
  for (const { slogova, znak, tekst } of dijelovi) {
    const h = hash(tekst);
    const sve = RECENICE[glas.skup][znak];
    const razlika = Math.min(...sve.map(([d]) => Math.abs(d - slogova)));
    let moguce = sve.map((_, n) => n).filter((n) => Math.abs(sve[n][0] - slogova) === razlika);
    // ista snimka se u jednom tekstu ne ponavlja dok ima druge
    const nove = moguce.filter((n) => !plan.some((p) => p.znak === znak && p.n === n));
    if (nove.length) moguce = nove;
    const n = moguce[h % moguce.length];
    const brzina = glas.visina * (0.98 + ((h >>> 8) % 100) * 0.0004);
    const traj = sve[n][2] / brzina;
    plan.push({ skup: glas.skup, znak, n, t, traj, brzina });
    t += traj + (znak === ',' ? 0.06 : 0.14);
  }
  return plan;
}
