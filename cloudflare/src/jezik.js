// Jezik mailova i stranica koje šalje Worker. Sve je napisano na hrvatskom, a za igrača engleske igre
// prevede se na izlazu. Greške API-ja ostaju hrvatske: njih prevodi sama igra (public/js/poruke.js).
import { POSLUZITELJ } from '../../prijevod/posluzitelj.js';
import { odsjecci, primijeni } from '../../prijevod/alat.mjs';
import { prevoditelj } from '../../public/js/poruke.js';

/** 'hr', 'en' ili '' ako se ne zna. Igra jezik drži u kolačiću, a linkovi iz engleskih mailova imaju ?j=en. */
export function jezikZahtjeva(req, url) {
  const j = url.searchParams.get('j') || /(?:^|;\s*)bs_jezik=(\w\w)/.exec(req.headers.get('cookie') || '')?.[1];
  return j === 'en' || j === 'hr' ? j : '';
}

let prevedi = null;
const en = (tekst) => (prevedi ||= prevoditelj(POSLUZITELJ))(tekst);

export function engleskiHtml(html) {
  const izmjene = odsjecci(html).map(([a, b]) => [a, b, en(html.slice(a, b).replace(/\s+/g, ' '))]);
  return primijeni(html, izmjene).replace('<html lang="hr">', '<html lang="en">').replace('action="/nova-lozinka"', 'action="/nova-lozinka?j=en"');
}

/** Linkovi na igru i stranice vode na engleske; linkovi s potpisom dobiju &j=en. */
const linkovi = (t, base) => {
  if (!base) return t;
  const b = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return t
    .replace(new RegExp(b + '/((?:potvrda|odjava|makni-mail|nova-lozinka|zajednica-potvrda|zajednica-odjava|bez-tjednog)\\?[^\\s"<]+)', 'g'), `${base}/$1&j=en`)
    .replace(new RegExp(b + '/((?:privatnost|skloniste)\\.html)', 'g'), `${base}/en/$1`)
    .replace(new RegExp(b + '(?=["\\s]|$)', 'g'), `${base}/en/`);
};
export const engleskiMail = (m, base) => ({
  ...m,
  subject: en(m.subject),
  html: linkovi(engleskiHtml(m.html), base),
  text: linkovi(en(m.text), base),
});

/** Stranica iz Workera na jeziku igrača. */
export async function stranicaNaEngleskom(res, base) {
  if (!(res.headers.get('content-type') || '').startsWith('text/html')) return res;
  return new Response(linkovi(engleskiHtml(await res.text()), base), { status: res.status, headers: res.headers });
}
