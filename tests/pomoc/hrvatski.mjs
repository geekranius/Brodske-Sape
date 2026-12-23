// Je li u tekstu s ekrana engleske igre ostalo hrvatskih riječi: gleda se rječnik u prijevod/.
import { RJECNIK, RIJECI } from '../../prijevod/rjecnik.mjs';
import { POSLUZITELJ } from '../../prijevod/posluzitelj.js';

const rijeci = (s) => String(s).toLowerCase().match(/\p{L}{3,}/gu) || [];
const parovi = [...RJECNIK, ...Object.entries(POSLUZITELJ), ...Object.values(RIJECI).flatMap((o) => Object.entries(o))];
const engleske = new Set(parovi.flatMap(([, en]) => rijeci(en)));
// riječ koja postoji i u engleskom tekstu (ime mjesta, lika…) nije trag
const hrvatske = new Set(parovi.flatMap(([hr]) => rijeci(hr)).filter((r) => !engleske.has(r)));

/** Hrvatske riječi u tekstu. */
export const ostaciHrvatskog = (tekst) => rijeci(tekst).filter((r) => hrvatske.has(r));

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
