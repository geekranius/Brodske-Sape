// Engleska igra: svaki tekst ima prijevod, a podaci igre su na oba jezika isti osim tekstova.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tekstoviSkripte, rasponiHtml, primijeni } from '../prijevod/alat.mjs';
import { DOMACIN, RIJECI, RJECNIK, SAMO_HRVATSKI, engleski, izmjene, zaDatoteku, zbijeno } from '../prijevod/rjecnik.mjs';
import { POSLUZITELJ } from '../prijevod/posluzitelj.js';
import { prevoditelj } from '../public/js/poruke.js';

const javno = fileURLToPath(new URL('../public/', import.meta.url));
const skripte = () => readdirSync(javno + 'js').filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(javno + 'js/' + f, 'utf8')]);
/** Tekst koji bi igrač mogao vidjeti; sjenčanja, fontovi, CSS i zapisi za konzolu („[igra] …”) to nisu. */
const izgleda = (t) => {
  if (/\b(vec[234]|uniform|varying|attribute|gl_\w+|sans-serif|float|void main)\b|reflectedLight|#include|#if|#else/.test(t) || /^\.\w+[ ,]/.test(t) || /^\[[\p{L} ]+\]/u.test(t)) return false;
  const c = t.replace(/\$\{\d+\}/g, '').replace(/<[^>]*>/g, '');
  return /[čćžšđ]/i.test(c) || /\p{L}{2,} \p{L}{2,}/u.test(c) || /\p{L}{3,}[?!:.,] /u.test(t);
};
// oznake spola u podacima; ispis ide kroz spolPsa()
const NIJE_ZA_IGRACA = ['mojpas.js: ženka', 'mojpas.js: muško', 'sklonista-podaci.js: ženka', 'sklonista-podaci.js: muško', 'govor.js: jakša'];

// polja koja se ispisuju i kad su jedna riječ
const ISPIS = /^(name|label|ime|title|text|hint|opis|short|questTag|outsideLabel|prompt|naslov|tekst|naziv|skupina)$/;
const ISTO = new Set(['Maza', 'III', 'Chat']);
const ispisuje = (ime, niz) => niz.prije === ':' && ISPIS.test(niz.kljuc) && ime !== 'snimke.js';
function bezPrijevoda() {
  const fali = [];
  for (const [ime, src] of skripte()) {
    if (SAMO_HRVATSKI.test(ime)) continue;
    const nadji = zaDatoteku(ime);
    for (const { tekst, niz } of tekstoviSkripte(src)) if (nadji(tekst, niz) === undefined && (izgleda(tekst) || (ispisuje(ime, niz) && /\p{L}{3}/u.test(tekst) && !ISTO.has(tekst)))) fali.push(`${ime}: ${tekst}`);
  }
  for (const ime of ['index.html', 'privatnost.html', 'skloniste.html']) {
    const html = readFileSync(javno + ime, 'utf8');
    const nadji = zaDatoteku(ime);
    for (const [a, b] of rasponiHtml(html)) {
      const t = html.slice(a, b).replace(/\s+/g, ' ');
      if (nadji(t) === undefined && izgleda(t)) fali.push(`${ime}: ${t}`);
    }
  }
  return fali;
}

test('svaki tekst igre ima engleski prijevod', () => {
  const fali = bezPrijevoda().filter((x) => !NIJE_ZA_IGRACA.includes(x));
  assert.deepEqual(fali, [], 'Dodaj prijevod u prijevod/en/dodano.json. Ako tekst igrač ne vidi, dodaj ga ovdje u NIJE_ZA_IGRACA.');
});

test('prijevod čuva umetnute dijelove i oznake tipki', () => {
  const umetci = (t) => new Set(t.match(/\$\{\d+\}/g) || []);
  const tipke = (t) => (t.match(/\[(?:E|F|B|Skok|Shift|Sulj)\]/g) || []).sort().join();
  const lose = [];
  for (const [hr, en] of [...RJECNIK, ...Object.entries(POSLUZITELJ), ...Object.values(RIJECI).flatMap((o) => Object.entries(o))]) {
    const ima = umetci(hr);
    if ([...umetci(en)].some((u) => !ima.has(u))) lose.push(`umetak: ${en}`);
    if (tipke(hr) !== tipke(en)) lose.push(`tipka: ${hr} → ${en}`);
    if (!en.trim() && hr.trim()) lose.push(`prazno: ${hr}`);
  }
  assert.deepEqual(lose, []);
});

test('engleske skripte su ispravne, a kod domaćina ostaje hrvatski', () => {
  const sve = skripte();
  for (const [ime, src] of sve) {
    const putanja = '/js/' + ime;
    const l = izmjene(putanja, src, () => sve);
    if (DOMACIN.test(ime)) assert.equal(l, null, ime);
    if (!l) continue;
    const en = primijeni(src, l);
    // zapis za objavu daje istu datoteku
    let van = '';
    let a = 0;
    const z = zbijeno(src, l);
    for (let i = 0; i < z.length; i += 3) {
      van += src.slice(a, a + z[i]) + z[i + 2];
      a += z[i] + z[i + 1];
    }
    assert.ok(van + src.slice(a) === en, ime);
  }
  assert.match(engleski('/index.html', readFileSync(javno + 'index.html', 'utf8'), () => sve), /<html lang="en">/);
});

test('poruke domaćina i poslužitelja stignu na engleskom', () => {
  const p = prevoditelj({ 'Bok, ${0}!': 'Hi, ${0}!', 'Imaš ${0} od ${1}.': 'Of ${1} you have ${0}.', kost: 'bone' });
  assert.equal(p('Bok, Mo!'), 'Hi, Mo!');
  assert.equal(p('Imaš kost od 5.'), 'Of 5 you have bone.');
  assert.equal(p('Nešto nepoznato'), 'Nešto nepoznato');
});

test('tko koristi T(…) ili ZAREZ, uvozi ih iz jezik.js', () => {
  const bez = [];
  for (const [ime, src] of skripte()) {
    if (ime === 'jezik.js') continue;
    const uvoz = /import \{([^}]*)\} from '\.\/jezik\.js'/.exec(src)?.[1] || '';
    if (/(?<![\w.$])T\('/.test(src) && !/\bT\b/.test(uvoz) && !/(?:const|function) T\b/.test(src)) bez.push(`${ime}: T`);
    if (/(?<![\w.$'])ZAREZ\b/.test(src) && !/\bZAREZ\b/.test(uvoz)) bez.push(`${ime}: ZAREZ`);
  }
  assert.deepEqual(bez, []);
});

test('i jedna riječ koju kod umetne između oznaka ima prijevod', () => {
  // <small>${p.here ? 'tu si' : 'putuj'}</small>: takva riječ inače prođe kao oznaka u kodu
  const fali = [];
  for (const [ime, src] of skripte()) {
    if (SAMO_HRVATSKI.test(ime) || DOMACIN.test(ime)) continue;
    const nadji = zaDatoteku(ime);
    const umetnute = new Set([...src.matchAll(/>\s*\$\{([^{}`]*)\}/g)].flatMap((m) => [...m[1].matchAll(/[?:] '(\p{L}{3,})'/gu)].map((x) => x[1])));
    for (const { tekst, niz } of tekstoviSkripte(src)) if (umetnute.has(tekst) && !ISTO.has(tekst) && nadji(tekst, niz) === undefined) fali.push(`${ime}: ${tekst}`);
  }
  assert.deepEqual([...new Set(fali)], [], 'Dodaj riječ u prijevod/rijeci.json pod ime datoteke.');
});

test('oznake u kodu ostaju iste na engleskom', () => {
  // takva riječ nije tekst: šalje se funkciji koja je uspoređuje, poslužitelju ili u CSS
  const OZNAKE = [
    ['letenje.js', 'zavrsi', 'meta'], ['letenje-podaci.js', '', 'meta'], ['tamnica-mehanike.js', 'vrsta', 'meta'],
    ['gradnja.js', 'umjesto', 'postavi'], ['gradnja.js', 'toggle', 'odozgo'], ['gradnja.js', '', 'prazno'],
    ['racunpanel.js', 'setMode', 'prijava'], ['browserhost.js', 'onStatus', 'prijava'],
    ['sklonista.js', 'otvoriInfo', 'prijava'], ['skloniste-portal.js', 'api', 'prijava'],
  ];
  for (const [ime, polje, rijec] of OZNAKE) {
    const p = zaDatoteku(ime)(rijec, { kljuc: polje });
    assert.ok(p === undefined || p === rijec, `${ime}: ${rijec} → ${p}`);
  }
  const krivo = [];
  for (const [ime, src] of skripte()) {
    if (SAMO_HRVATSKI.test(ime) || DOMACIN.test(ime)) continue;
    const nadji = zaDatoteku(ime);
    for (const { tekst, niz } of tekstoviSkripte(src)) {
      const klasa = /\bclassList\.(add|remove|toggle|contains)\($/.test(src.slice(Math.max(0, niz.od - 40), niz.od));
      const p = klasa ? nadji(tekst, niz) : undefined;
      if (p !== undefined && p !== tekst) krivo.push(`${ime}: ${tekst} → ${p}`);
    }
  }
  assert.deepEqual(krivo, [], 'Ime CSS klase upiši u prijevod/rijeci.json kao samo sebe.');
});
