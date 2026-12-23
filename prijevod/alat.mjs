// Prijevod igre: hrvatski tekst ostaje u kodu, a ovaj alat ga pri posluživanju pod /en/ zamijeni
// engleskim iz prijevod/en/*.json. Bez ovisnosti, jer ga koristi i server.mjs.
//
// Tekst se traži u nizovima znakova ('…', "…", `…`) i u HTML-u. Niz s oznakama dijeli se na odsječke
// (tekst između oznaka i natpisi kao title="…"), a umetnuti izrazi postaju ${0}, ${1}… pa ih prijevod
// smije premjestiti ili ponoviti.

const RIJEC_PRIJE_IZRAZA = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);
const IME = /[\p{L}\p{N}_$]/u;

/**
 * Svi nizovi znakova u skripti, bez komentara i regularnih izraza.
 * { od, do, navodnik, dijelovi: [tekst…], izrazi: [{ od, do, nizovi }], prije, kljuc }
 * prije = zadnji znak ili riječ ispred niza, kljuc = ime polja (`name: '…'`) ako postoji.
 */
export function nizovi(src, od = 0, doKraja = false) {
  const van = [];
  const zagrade = []; // za svaku otvorenu ( pamti je li iza if/while/for
  let i = od;
  let prije = ''; // zadnji leksem
  let prije2 = '';
  let prije3 = '';
  let dubina = 0;
  const lex = (t) => {
    prije3 = prije2;
    prije2 = prije;
    prije = t;
  };
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\n' || c === '\t' || c === '\r') {
      i++;
      continue;
    }
    if (c === '/' && src[i + 1] === '/') {
      i = src.indexOf('\n', i);
      if (i < 0) break;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      i = src.indexOf('*/', i) + 2;
      continue;
    }
    if (c === "'" || c === '"') {
      const p = i++;
      while (src[i] !== c) i += src[i] === '\\' ? 2 : 1;
      i++;
      van.push({ od: p, do: i, navodnik: c, dijelovi: [dekodiraj(src.slice(p + 1, i - 1))], izrazi: [], prije, prije2, kljuc: prije === ':' && prije3 !== '?' ? prije2 : '', polje: (prije === '{' || prije === ',') && /^\s*:/.test(src.slice(i, i + 20)), usporedba: /^\s*(in\b|[=!]==?)/.test(src.slice(i, i + 20)) });
      lex('niz');
      continue;
    }
    if (c === '`') {
      const p = i++;
      const dijelovi = [];
      const izrazi = [];
      let poc = i;
      for (;;) {
        if (src[i] === '\\') i += 2;
        else if (src[i] === '`') break;
        else if (src[i] === '$' && src[i + 1] === '{') {
          dijelovi.push(dekodiraj(src.slice(poc, i)));
          const r = nizovi(src, i + 2, true);
          izrazi.push({ od: i + 2, do: r.kraj, nizovi: r.nizovi });
          i = r.kraj + 1;
          poc = i;
        } else i++;
      }
      dijelovi.push(dekodiraj(src.slice(poc, i)));
      i++;
      van.push({ od: p, do: i, navodnik: '`', dijelovi, izrazi, prije, prije2, kljuc: prije === ':' ? prije2 : '' });
      lex('niz');
      continue;
    }
    if (c === '/') {
      const jeRegex = !prije || (prije.length === 1 && !IME.test(prije) && prije !== ')' && prije !== ']' && prije !== '}') || RIJEC_PRIJE_IZRAZA.has(prije) || prije === 'kraj-uvjeta' || prije === '=>';
      if (jeRegex) {
        i++;
        let razred = false;
        while (src[i] !== '/' || razred) {
          if (src[i] === '\\') i++;
          else if (src[i] === '[') razred = true;
          else if (src[i] === ']') razred = false;
          i++;
        }
        i++;
        while (/[a-z]/.test(src[i] || '')) i++;
        lex('regex');
        continue;
      }
    }
    if (IME.test(c)) {
      const p = i;
      while (i < n && IME.test(src[i])) i++;
      lex(src.slice(p, i));
      continue;
    }
    if (c === '{') dubina++;
    if (c === '}') {
      if (doKraja && dubina === 0) return { nizovi: van, kraj: i };
      dubina--;
    }
    if (c === '(') zagrade.push(/^(if|while|for)$/.test(prije));
    if (c === '=' && src[i + 1] === '=') {
      const p = i;
      while (src[i] === '=') i++;
      lex(src.slice(p, i));
      continue;
    }
    if (c === '!' && src[i + 1] === '=') {
      const p = i++;
      while (src[i] === '=') i++;
      lex(src.slice(p, i));
      continue;
    }
    if (c === '=' && src[i + 1] === '>') {
      i += 2;
      lex('=>');
      continue;
    }
    i++;
    lex(c === ')' && zagrade.pop() ? 'kraj-uvjeta' : c);
  }
  return doKraja ? { nizovi: van, kraj: i } : van;
}

function dekodiraj(s) {
  if (!s.includes('\\')) return s;
  return s.replace(/\\(?:u\{([\da-f]+)\}|u([\da-f]{4})|x([\da-f]{2})|(\r?\n)|([^]))/gi, (_, a, b, x, red, z) => {
    if (a || b || x) return String.fromCodePoint(parseInt(a || b || x, 16));
    if (red) return '';
    return { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' }[z] ?? z;
  });
}
function kodiraj(s, navodnik) {
  let r = s.replace(/\\/g, '\\\\').replace(/\0/g, '\\0').replace(/\r/g, '\\r');
  if (navodnik === '`') return r.replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
  r = r.replace(/\n/g, '\\n').replace(/\t/g, '\\t');
  return navodnik === '"' ? r.replace(/"/g, '\\"') : r.replace(/'/g, "\\'");
}

// ---------------------------------------------------------------- odsječci
const IMA_OZNAKA = /<\/?[a-z][^<>]*>|<!--/i;
const U_RECENICI = /^<\/?(b|i|em|u|strong|kbd)>$/i; // ove oznake ostaju u rečenici
const NATPISI = /\s(title|placeholder|aria-label|alt|label|data-tip|content)="([^"]*)"/g;
const SLOVO = /\p{L}/u;
const bezUmetka = (s) => s.replace(/\$\{\d+\}/g, ' ').replace(/<[^>]*>/g, ' ').replace(/&\w+;/g, ' ');

/** Rasponi [od, do] teksta koji se prevodi. Prazan rub i oznake na rubu ostaju izvan. */
export function odsjecci(tekst) {
  const van = [];
  const dodaj = (a, b) => {
    // rubovi: razmaci, sličice, oznake u rečenici koje obuhvaćaju cijeli odsječak ostaju u njemu
    while (a < b && /\s/.test(tekst[a])) a++;
    while (b > a && /\s/.test(tekst[b - 1])) b--;
    if (a < b && SLOVO.test(bezUmetka(tekst.slice(a, b)))) van.push([a, b]);
  };
  if (!IMA_OZNAKA.test(tekst)) {
    // niz može početi ili završiti usred oznake (dijelovi spojeni s +)
    dodaj(0, tekst.length);
    return van;
  }
  let a = 0;
  // oznaka: navodnici i umetci smiju sadržavati < i >
  for (const m of tekst.matchAll(/<!--[^]*?-->|<\/?[a-z](?:\$\{\d+\}|"[^"]*"|[^<>"])*>/gi)) {
    if (U_RECENICI.test(m[0])) continue;
    dodaj(a, m.index);
    if (!m[0].startsWith('<!')) {
      for (const n of m[0].matchAll(NATPISI)) {
        const p = m.index + n.index + n[0].length - 1 - n[2].length;
        dodaj(p, p + n[2].length);
      }
    }
    a = m.index + m[0].length;
  }
  dodaj(a, tekst.length);
  return van;
}

// Umetnuti izraz u atributu (class="kart ${x ? 'sel' : ''}") nije tekst, osim u natpisima.
const U_ATRIBUTU = /\s([\w-]+)="[^"]*$/;
const NATPIS = /^(title|placeholder|aria-label|alt|label|data-tip|content)$/;
/** Izrazi niza u kojima se smije prevoditi. */
function prohodni(n) {
  let prije = '';
  return n.izrazi.filter((_, i) => {
    prije += (i ? 'x' : '') + n.dijelovi[i];
    const m = U_ATRIBUTU.exec(prije);
    return !m || NATPIS.test(m[1]);
  });
}

const spoji = (n) => n.dijelovi.map((d, i) => (i ? `\${${i - 1}}` : '') + d).join('');

// Nizovi koji nikad nisu tekst: imena polja, usporedbe, putanje do modula.
const NIJE_TEKST = new Set(['===', '!==', '==', '!=', 'case', 'from', 'import', 'in']);
const OZNAKA_POLJA = new Set(['id', 'kind', 'type', 't', 'v', 'k', 'kljuc', 'region', 'flag', 'setFlag', 'npc', 'giver', 'quest', 'mode', 'cls', 'className', 'class', 'method', 'sex', 'spol', 'font', 'color', 'zone']);

/** Smije li se niz uopće prevoditi (po mjestu u kodu). */
export const smijeSe = (n) => !n.polje && !n.usporedba && !NIJE_TEKST.has(n.prije) && !OZNAKA_POLJA.has(n.kljuc);

/** Svi odsječci teksta u skripti: [{ tekst, niz }], za izvoz i provjeru. */
export function tekstoviSkripte(src) {
  const van = [];
  const obidi = (l) => {
    for (const n of l) {
      if (smijeSe(n)) {
        const t = spoji(n);
        for (const [a, b] of odsjecci(t)) van.push({ tekst: t.slice(a, b), niz: n });
      }
      for (const e of prohodni(n)) obidi(e.nizovi);
    }
  };
  obidi(nizovi(src));
  return van;
}

/** Izmjene za englesku inačicu skripte. nadji(tekst, niz) vraća prijevod ili undefined. */
export function izmjeneSkripte(src, nadji) {
  const izmjene = [];
  const izraz = (e, prolaz) => {
    const m = [];
    if (prolaz) for (const n of e.nizovi) niz(n, m);
    return primijeni(src, m, e.od, e.do);
  };
  const niz = (n, u) => {
    const t = spoji(n);
    const smiju = prohodni(n);
    let novi = '';
    let kraj = 0;
    let ista = true;
    if (smijeSe(n)) {
      for (const [a, b] of odsjecci(t)) {
        const p = nadji(t.slice(a, b), n);
        if (p === undefined || p === t.slice(a, b)) continue;
        ista = false;
        novi += t.slice(kraj, a) + p;
        kraj = b;
      }
    }
    if (ista) {
      for (const e of smiju) for (const x of e.nizovi) niz(x, u);
      return;
    }
    novi += t.slice(kraj);
    let kod = '';
    let q = n.navodnik;
    if (n.izrazi.length) {
      kod = novi.split(/(\$\{\d+\})/).map((d) => {
        const m = /^\$\{(\d+)\}$/.exec(d);
        return m && n.izrazi[+m[1]] ? '${' + izraz(n.izrazi[+m[1]], smiju.includes(n.izrazi[+m[1]])) + '}' : kodiraj(d, '`');
      }).join('');
    } else kod = kodiraj(novi, q);
    u.push([n.od, n.do, q + kod + q]);
  };
  for (const n of nizovi(src)) niz(n, izmjene);
  return izmjene;
}
export const prevediSkriptu = (src, nadji) => primijeni(src, izmjeneSkripte(src, nadji));

/** Izmjene [od, do, novo] (redom, bez preklapanja) → novi tekst. */
export function primijeni(src, izmjene, od = 0, kraj = src.length) {
  const van = [];
  let a = od;
  for (const [p, k, t] of izmjene) {
    van.push(src.slice(a, p), t);
    a = k;
  }
  van.push(src.slice(a, kraj));
  return van.join('');
}

/** Tekstovi HTML stranice, bez skripti i stilova. */
export function rasponiHtml(html) {
  const cisto = html.replace(/<(script|style)\b[^]*?<\/\1>|<!--[^]*?-->/gi, (m) => ' '.repeat(m.length));
  return odsjecci(cisto);
}
const ADRESA = 'https://brodske-sape.paw-to-paw.com/';
/** Umetnute skripte se prevode kao skripte; `lang` i jezik stranice postaju engleski. */
export function izmjeneHtml(html, nadji) {
  const izmjene = [];
  for (const [a, b] of rasponiHtml(html)) {
    const t = html.slice(a, b);
    const p = nadji(t.replace(/\s+/g, ' '));
    if (p !== undefined && p !== t) izmjene.push([a, b, p]);
  }
  for (const m of html.matchAll(/<script>([^]*?)<\/script>/g)) {
    const od = m.index + 8;
    for (const [a, b, t] of izmjeneSkripte(m[1], nadji)) izmjene.push([od + a, od + b, t]);
  }
  for (const [hr, en] of [['rel="canonical" href="' + ADRESA, 'rel="canonical" href="' + ADRESA + 'en/'], ['og:url" content="' + ADRESA, 'og:url" content="' + ADRESA + 'en/'], ['hr_HR', 'en_GB']]) {
    const i = html.indexOf(hr);
    if (i > 0) izmjene.push([i, i + hr.length, en]);
  }
  const lang = /<html[^>]*?lang="hr"/.exec(html);
  if (lang) izmjene.push([lang.index + lang[0].length - 3, lang.index + lang[0].length - 1, 'en']);
  return izmjene.sort((x, y) => x[0] - y[0]);
}
