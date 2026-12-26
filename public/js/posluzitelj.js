// Kad poslužitelj ne odgovara (nema interneta, kvar, potrošena dnevna kvota): igra ide dalje na uređaju.
import { DOG_BY_ID, LEVELS } from './content.js';
import { uskladi } from './tocan-sat.js';

export const PORUKE_BEZ = {
  ceka: 'Igraj dalje. Napredak čuvamo na ovom uređaju i sam će otići na račun kad se poslužitelj vrati.',
  opet: 'Poslužitelj se vratio i sve je spremljeno.',
  bezRacuna: 'Poslužitelj se odmara, pa prijava sada ne radi. Možeš igrati i bez računa: upiši ime i uđi. Napredak ostaje na ovom uređaju, a kasnije ga možeš prenijeti na račun.',
  igrajBez: 'Igraš bez računa: upiši ime i uđi. Napredak ostaje na ovom uređaju, a kasnije ga možeš prenijeti na račun.',
  lobi: (ima) => (ima ? '💤 Poslužitelj se odmara. Možeš igrati sa psima koji su na ovom uređaju, a napredak će kasnije sam otići na račun.' : '💤 Poslužitelj se odmara. Tvoj napredak je siguran na računu. Pokušaj malo kasnije.'),
};

const ZADNJI = 'bs_status';
const ROK_MS = 6000;

/**
 * Tko poslužuje igru. Kad poslužitelj odbija ili šuti, vrijedi zadnji odgovor s ove adrese.
 * @returns {Promise<{status: object|null, odmaraSe: boolean}>} status null = obični statični hosting
 */
export async function stanjePosluzitelja({ cekajMs = 900, dohvati = (o) => fetch('/api/status', { cache: 'no-store', ...o }), spremnik = globalThis.localStorage } = {}) {
  const prekid = new AbortController();
  const rok = setTimeout(() => prekid.abort(), ROK_MS);
  let odbija = false;
  let poslano = Date.now();
  try {
    // Veza zna puknuti baš na prvom upitu. Bez odgovora početni ekran ne bi imao „Isprobaj odmah”, zato još jednom.
    const r = await dohvati({ signal: prekid.signal }).catch(async (err) => {
      if (prekid.signal.aborted) throw err;
      await new Promise((ok) => setTimeout(ok, cekajMs));
      poslano = Date.now();
      return dohvati({ signal: prekid.signal });
    });
    const primljeno = Date.now();
    if (r.ok) {
      const status = await r.json();
      uskladi(status?.sada, poslano, primljeno);
      try {
        if (status?.mode === 'cloud') spremnik?.setItem(ZADNJI, JSON.stringify(status));
        else spremnik?.removeItem(ZADNJI);
      } catch {
        /* privatni način rada */
      }
      return { status, odmaraSe: false };
    }
    odbija = r.status === 429 || r.status >= 500;
    if (!odbija) return { status: null, odmaraSe: false };
  } catch {
    /* bez odgovora */
  } finally {
    clearTimeout(rok);
  }
  let status = null;
  try {
    status = JSON.parse(spremnik?.getItem(ZADNJI) || 'null');
  } catch {
    /* bez zapisa */
  }
  // obični hosting nikad ne odgovara s 429 na api/status, pa je i bez zapisa jasno da je ovo Cloudflare
  if (!status && odbija) status = { game: 'brodske-sape', mode: 'cloud', version: '' };
  return { status, odmaraSe: !!status };
}

const opis = (d) => {
  const xp = d?.xp || 0;
  return `razina ${Math.max(1, LEVELS.filter((l) => xp >= l.xp).length)}, ${xp} XP`;
};
/** Dva uređaja su igrala odvojeno: igrač bira što ostaje. */
export function pitajKojiNapredak({ dogId, ovdje, racun }) {
  return window.confirm(`${DOG_BY_ID[dogId]?.name || 'Pas'} ima dva različita napretka, jer se igralo na dva uređaja dok je jedan bio bez poslužitelja.\n\nNa ovom uređaju: ${opis(ovdje)}\nNa računu: ${opis(racun)}\n\nU redu = zadrži napredak s ovog uređaja\nOdustani = zadrži napredak s računa\n\nDrugi će se izbrisati.`);
}
