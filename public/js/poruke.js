// Domaćin sobe i poslužitelj šalju poruke na hrvatskom, jer u istoj sobi mogu biti igrači na oba jezika.
// Na engleskoj igri ih ovdje prevodi primatelj. Radi i u Workeru (cloudflare/src/jezik.js).
import { ENGLESKI } from './jezik.js';

const DIO = /\$\{(\d+)\}/;
/**
 * rjecnik: { 'Dobar dan, ${0}!': 'Good day, ${0}!' }. Umetnuti dijelovi se također prevode, a tekst od
 * više redaka ili stavki koji nije u rječniku prevodi se dio po dio.
 */
export function prevoditelj(rjecnik) {
  const tocno = new Map();
  const obrasci = [];
  for (const [hr, en] of Object.entries(rjecnik)) {
    if (!DIO.test(hr)) {
      tocno.set(hr, en);
      continue;
    }
    const d = hr.split(/\$\{(\d+)\}/);
    obrasci.push({
      re: new RegExp('^' + d.map((x, i) => (i % 2 ? '([^]+?)' : x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('') + '$'),
      redom: d.filter((_, i) => i % 2),
      stalno: d.filter((_, i) => i % 2 === 0).join('').length,
      zarez: hr.includes(', '),
      en,
    });
  }
  // što više stalnog teksta, to je obrazac određeniji
  obrasci.sort((a, b) => b.stalno - a.stalno);
  const prevedi = (tekst, dubina = 0) => {
    const t = String(tekst ?? '');
    if (!t || dubina > 3) return t;
    const e = tocno.get(t);
    if (e !== undefined) return e;
    const popis = t.includes(', ');
    for (const o of obrasci) {
      // „+2 razina, +30 kostiju” nije „${0} kostiju”, nego popis koji se prevodi dio po dio
      if (popis && o.stalno < 12 && !o.zarez) continue;
      const m = o.re.exec(t);
      if (!m) continue;
      const dio = Object.fromEntries(o.redom.map((n, i) => [n, prevedi(m[i + 1], dubina + 1)]));
      return o.en.replace(/\$\{(\d+)\}/g, (_, n) => dio[n]);
    }
    for (const s of ['\n', ', ']) if (t.includes(s)) return t.split(s).map((x) => prevedi(x, dubina + 1)).join(s);
    return t;
  };
  return (tekst) => prevedi(tekst);
}

const RJECNIK = {}; // u engleskoj inačici ga puni prijevod/rjecnik.mjs
export const naMomJeziku = ENGLESKI ? prevoditelj(RJECNIK) : (tekst) => tekst;
