// Tipke za poteze u igrama: raspored kakav imaju poznate igre za lijevu ruku na WASD i desnu na mišu
// (EA FC s mišem, Rematch): lijevi klik glavna radnja, desni druga, E uzmi, Q finta. Brojevi 1–5 i dalje rade.
// Ovdje je jedino mjesto s rasporedom: iz njega čitaju sport.js, zima.js, daskanje.js, moci.js i upute.js.
// Mjesto u popisu je redni broj poteza (gumb na traci). Ključ je isti kao u upute-podaci.js.
import { tipke } from './tipke.js';

const OSNOVNO = ['Mouse0', 'Mouse2', 'KeyE', 'KeyQ', 'KeyF'];
const LOPTA = ['KeyE', 'Mouse2', 'Mouse0', 'KeyQ', 'KeyF']; // uzmi, dodaj, pucaj, finta, juriš
const S_IZLAZOM_NA_E = ['Mouse0', 'Mouse2', 'KeyQ', 'KeyF', 'KeyR']; // ondje je [E] silazak ili odustajanje
const MOCI = ['KeyE', 'KeyQ', 'KeyF']; // u utrkama: baci naprijed, baci iza sebe, zamijeni moć
const RASPORED = {
  nogomet: LOPTA, kosarka: LOPTA, z_hokej: LOPTA,
  skate: S_IZLAZOM_NA_E, z_daska: S_IZLAZOM_NA_E, z_ples: S_IZLAZOM_NA_E,
  curling: ['Mouse2'], curling_papuk: ['Mouse2'], auti: MOCI, buggy: MOCI,
};
/** Igre u kojima je glavna radnja razmaknica, pa je radi i lijevi klik. */
const KLIK_JE_SKOK = new Set(['curling', 'curling_papuk', 'auti', 'motori', 'bicikli', 'buggy', 'zmajevi']);

export const klikJeSkok = (id) => KLIK_JE_SKOK.has(id);

/** Redni broj poteza (1–5) za tipku ili gumb miša, 0 ako ta tipka ovdje nije potez. */
export function brojPoteza(code, id) {
  const m = /^(?:Digit|Numpad)([1-5])$/.exec(code);
  return m ? Number(m[1]) : (RASPORED[id] || OSNOVNO).indexOf(code) + 1;
}

const MIS = { Mouse0: ['l', 'lijevi klik'], Mouse2: ['d', 'desni klik'] };
/** Tipka poteza n kao HTML: sličica miša ili slovo. S `rijeci` uz sličicu piše i koji je klik. */
export function znakPoteza(id, n, { rijeci = false, naziv = (k) => tipke.naziv(k) } = {}) {
  const code = (RASPORED[id] || OSNOVNO)[n - 1];
  if (!code) return String(n);
  return MIS[code] ? znakKlika(code, rijeci) : naziv(code);
}
export function znakKlika(code, rijeci = false) {
  const [strana, ime] = MIS[code];
  return `<i class="misZnak ${strana}" title="${ime}"></i>${rijeci ? ` ${ime}` : ''}`;
}
/** Pločica glavne radnje na razmaknici, s klikom gdje i on to radi. */
export const znakSkoka = (id) => `${tipke.naziv('Space')}${klikJeSkok(id) ? ` / ${znakKlika('Mouse0')}` : ''}`;
