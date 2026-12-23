// Zadnji serveri (sobe) na koje se igrač spajao, pamte se u ovom pregledniku.
import { ispravanKod } from './rtc.js';
import { LOKALNO } from './jezik.js';

const KEY = 'bs_zadnje_sobe';
const MAX = 8;

export function zadnjeSobe() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(list)) return [];
    return list.filter((s) => s && ispravanKod(s.kod)).sort((a, b) => (b.zadnje || 0) - (a.zadnje || 0)).slice(0, MAX);
  } catch {
    return [];
  }
}

function spremi(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* privatni način rada */
  }
}

// Zapamti sobu (ili osvježi ime svijeta i vrijeme zadnjeg spajanja).
export function zapamtiSobu(kod, extra = {}) {
  if (!ispravanKod(kod)) return;
  const list = zadnjeSobe();
  const stara = list.find((s) => s.kod === kod) || {};
  const nova = { ...stara, kod, zadnje: Date.now() };
  if (extra.ime) nova.ime = String(extra.ime).slice(0, 60);
  if (extra.pas) nova.pas = String(extra.pas).slice(0, 30);
  spremi([nova, ...list.filter((s) => s.kod !== kod)]);
}

export function zaboraviSobu(kod) {
  spremi(zadnjeSobe().filter((s) => s.kod !== kod));
}

export function prijeKoliko(ts) {
  if (!ts) return '';
  const s = Math.max(0, (Date.now() - ts) / 1000);
  if (s < 90) return 'upravo';
  if (s < 3600) return `prije ${Math.round(s / 60)} min`;
  if (s < 86400) return `prije ${Math.round(s / 3600)} h`;
  const dana = Math.floor(s / 86400);
  if (dana === 1) return 'jučer';
  if (dana < 7) return `prije ${dana} dana`;
  return new Date(ts).toLocaleDateString(LOKALNO, { day: 'numeric', month: 'numeric', year: 'numeric' });
}
