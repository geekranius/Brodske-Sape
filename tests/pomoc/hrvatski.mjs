// Je li u tekstu s ekrana engleske igre ostalo hrvatskih riječi: gleda se rječnik u prijevod/.
import { RJECNIK, RIJECI } from '../../prijevod/rjecnik.mjs';
import { POSLUZITELJ } from '../../prijevod/posluzitelj.js';

const rijeci = (s) => String(s).toLowerCase().match(/\p{L}{3,}/gu) || [];
const parovi = [...RJECNIK, ...Object.entries(POSLUZITELJ), ...Object.values(RIJECI).flatMap((o) => Object.entries(o))];
const engleske = new Set(parovi.flatMap(([, en]) => rijeci(en)));
// riječ koja postoji i u engleskom tekstu (ime mjesta, lika…) nije trag
const hrvatske = new Set(parovi.flatMap(([hr]) => rijeci(hr)).filter((r) => !engleske.has(r)));

const NAMJERNO = new Set(['Hrvatski', 'Jezik / Language', '🌐 Jezik · Language', 'Otključaj'/* developerska ploča */]);
/** Hrvatske riječi u tekstu. */
export const ostaciHrvatskog = (tekst) => (NAMJERNO.has(tekst) ? [] : rijeci(tekst)).filter((r) => hrvatske.has(r));

/** U stranici: skuplja sve što igrač vidi (i nacrtano na natpisima) u window.__tekstovi. */
export function skupljajTekstove() {
  const svi = (window.__tekstovi = new Set());
  const crtaj = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, ...ostalo) {
    svi.add(String(t));
    return crtaj.call(this, t, ...ostalo);
  };
  const uzmi = (n) => {
    if (n.nodeType === 3) {
      const t = n.data.trim();
      if (t && !/^(SCRIPT|STYLE)$/.test(n.parentElement?.tagName)) svi.add(t);
      return;
    }
    if (n.nodeType !== 1) return;
    for (const a of ['title', 'placeholder', 'aria-label', 'alt']) if (n.getAttribute(a)) svi.add(n.getAttribute(a));
    for (const d of n.childNodes) uzmi(d);
  };
  new MutationObserver((l) => {
    for (const m of l) if (m.type === 'childList') m.addedNodes.forEach(uzmi); else uzmi(m.target);
  }).observe(document, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label', 'alt'] });
}

/** Kratki tekstovi [engleski, hrvatski]: bot u /en/ po njima prepozna natpis koji traži na hrvatskom. */
export const natrag = () => {
  const po = {};
  for (const [hr, en] of parovi) if (en && en !== hr && hr.length <= 90 && /\p{L}{2}/u.test(en.replace(/\$\{\d+\}/g, ''))) (po[en] ??= []).push(hr.replace(/^\w+:(?=\S)/, ''));
  return Object.entries(po);
};
/** Skripta bota (tests/igranje/*.js) za engleski /en/: traži natpise s hrTest i uvozi engleske module. */
export const zaEngleski = (skripta) => skripta.replaceAll("import('/js/", "import('/en/js/").replaceAll('.test(', '.hrTest(');
/** U stranici: /pretraži/.hrTest('search · poster') prođe i kad se tekst prije vrati na hrvatski. */
export function hrvatskiIzrazi(popis) {
  // igra dio natpisa ispisuje malim slovima (naziv.toLowerCase())
  const tocno = new Map([...popis.map(([en, hr]) => [en.toLowerCase(), hr.map((h) => h.toLowerCase())]), ...popis]);
  const obrasci = popis.filter(([en]) => en.includes('${')).map(([en, hr]) => {
    const d = en.split(/\$\{(\d+)\}/);
    return { re: new RegExp('^' + d.map((x, i) => (i % 2 ? '([^]+?)' : x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('') + '$'), redom: d.filter((_, i) => i % 2), hr };
  });
  const znam = new Map();
  const naHrvatski = (t) => {
    if (!znam.has(t)) {
      znam.set(t, [...(tocno.get(t) || []), ...obrasci.flatMap((o) => {
        const m = o.re.exec(t);
        return m ? o.hr.map((h) => h.replace(/\$\{(\d+)\}/g, (_, n) => { const dio = m[o.redom.indexOf(n) + 1] ?? ''; return tocno.get(dio)?.[0] ?? dio; })) : [];
      }), ...(t.includes(' · ') ? [t.split(' · ').map((d) => naHrvatski(d)[0] ?? d).join(' · '), t.split(' · ').map((d) => naHrvatski(d).join(' | ') || d).join(' · ')] : [])]);
    }
    return znam.get(t);
  };
  RegExp.prototype.hrTest = function (t) {
    return this.test(t) || naHrvatski(String(t)).some((h) => this.test(h));
  };
}
