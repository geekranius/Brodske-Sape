// Greške iz igre: čišćenje, prepoznavanje iste greške i tekst za GitHub issue.
// Bez baze i mreže, da se može testirati (tests/greske.test.mjs).
export const VRSTE_GRESAKA = { js: 'greška u kodu', konzola: 'zapis u konzoli', poruka: 'igrač je vidio poruku', server: 'server' };

const red = (s) => String(s ?? '').replace(/[`<>]/g, '');

// ocisti = funkcija Workera koja skriva mailove, brojeve i @spominjanja
export function procitajGresku(g, ocisti) {
  if (!g || typeof g !== 'object') return null;
  const jedan = (s, max) => ocisti(red(s), max).replace(/\s+/g, ' ');
  const poruka = jedan(g.poruka, 240);
  if (poruka.length < 3) return null;
  return {
    vrsta: Object.hasOwn(VRSTE_GRESAKA, g.vrsta) && g.vrsta !== 'server' ? g.vrsta : 'js',
    mjesto: jedan(g.mjesto, 60),
    poruka,
    detalji: jedan(g.detalji, 240),
    stog: ocisti(red(g.stog), 900),
    n: Math.min(1000, Math.max(1, Math.floor(Number(g.n)) || 1)),
  };
}

// Ista greška = isto mjesto i ista poruka, bez brojeva (redak koda, postotak, id…).
export const potpis = (g) => `${g.mjesto}|${g.poruka}`.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();

export const naslovGreske = (g) => `Greška${g.mjesto ? ` (${g.mjesto})` : ''}: ${g.poruka}`.slice(0, 90);

export function opisGreske(g, igrac = '') {
  const r = [];
  if (igrac) r.push(igrac, '');
  r.push(`**Greška:** ${g.poruka}`);
  if (g.mjesto) r.push(`**Gdje:** ${g.mjesto}`);
  if (g.detalji) r.push(`**Detalji:** ${g.detalji}`);
  r.push(`**Zapis:** ${VRSTE_GRESAKA[g.vrsta] || g.vrsta}`);
  if (g.stog) r.push('', '```', g.stog, '```');
  return r.join('\n');
}
