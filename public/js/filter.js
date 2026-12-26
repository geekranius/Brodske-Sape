// Filter za tekst koji igrači pišu drugima: chat, imena igrača i pasa. Bez psovki, uvreda i linkova.
// Koriste ga igra, domaćin sobe, Node server i Worker, pa ovdje nema ničega iz preglednika.
// Domaćin provjerava prije slanja, a igra još jednom pri primanju, jer sobu može držati i stariji ili tuđi server.

export const ZABRANA_PSOVKA = 'Poruka nije poslana. Bez psovki i uvreda, molim! 🐾';
export const ZABRANA_LINK = 'Poruka nije poslana. Linkovi i mail adrese u chatu nisu dopušteni.';
export const ZABRANA_IME = 'Odaberi drugo ime, bez ružnih riječi i linkova.';

// Ruski i srpski na ćirilici čita se kao latinica
const CIRILICA = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'd', е: 'e', ё: 'e', ж: 'z', з: 'z', и: 'i', й: 'j', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's', ы: 'i', э: 'e', ю: 'ju', я: 'ja' };
// slovo iz drugog pisma usred latinične riječi stoji zbog izgleda: „kurаc”
const SLICNA = { ...CIRILICA, в: 'b', н: 'h', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ѕ: 's' };
const BROJKE = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '€': 'e' };

// Početak riječi (uz prefikse). Obične riječi koje slično počinju izuzete su odmah uz korijen.
const PREFIKS = '(?:naj)?(?:ne)?(?:za|iz|na|po|pod|od|ob|o|raz|ras|pre|pri|pro|do|is|uz|u|s|mamo|majko)?';
const POCETAK = new RegExp(`^(?:${[
  `${PREFIKS}[jy]eb(?!el|sen|oj)`, 'jbg', 'jbt', 'jbm', 'jbte',
  `${PREFIKS}kur(?:ac(?!ij)|c(?!at|ub))`, `${PREFIKS}pizd`, `${PREFIKS}pick(?:a|e|u|o|om|i|ama|ic[aeu]|in[aeou]?|etin\\w*)$`, 'pickopev',
  `${PREFIKS}govn`, 'govan(?:ce|ca)', `${PREFIKS}sra(?:nj\\w*|ti|t|la|li|lo|o|l)$`, '(?:za|po|u)sran', 'seronj', 'ser(?:em|es|emo|ete)$', '(?:po|u|na|za)ser(?:e|em|es|emo|ete|i)$',
  `${PREFIKS}drk(?:a|n[ie]|os)`, '(?:o|pro|iz|na|s|za)?kurv', 'kurb(?:a|e|u|o|in)$', 'peder(?!sen|in$)', 'supak$', 'supc(?:i|e|ima|in\\w*)$', 'supk(?:u|om)$', 'drolj', 'fuks[aeou]$',
  '(?:na|po|iz|od)?fuka', 'popusi$', 'pusion', 'guzic', 'dupeta[rs]', 'picajzl', 'pedofil', 'silova', 'siluj',
  'kreten', 'debil(?!nost|it)', 'idiot', 'imbecil', 'mongoloid', 'retard(?!ac|an|at|er)', 'moron(?!i|sk)', 'glup(?:an|ac|son|ero)', 'budal', 'gnjid[aeou]$', 'crkni$',
  'siptar', 'ustas[aeiu]', 'cetni[ck]', 'hitler', 'nazi(?:st|zam)?$', 'crncug', 'nigg(?:er|a(?!r)|uh)', 'niger$',
  'seks(?:i|a|om|u|ual\\w*|as)?$', 'sex(?:i|y|a|u|om|ual\\w*|ting)?$', 'porn(?:o\\w*|i\\w*|hub|stars?)?$', 'penis', 'vagin', 'dildo', 'orgaz', 'erekcij', 'sperma?$', 'masturb',
  'f+u+c+k', 'fck', 'fuk(?:u|n|in|ing|er)?$', 'fuq', 'phuck', 'wtf$', 'stfu$', 'kys$', '(?:bull|horse|dip|bat)?shit(?!z|ake|su)', 'bitch', 'biatch', 'cunt', 'ass(?:es|hat|wipe)?$', '(?:jack|dumb)?ass(?:hole)?s?$', 'asshol',
  'dick(?:s|head\\w*)?$', 'cock(?:suck|head)', 'puss(?:y|ies)$', 'whore', 'slut(?:s|ty)?$', 'bastard', 'fag(?:s|got\\w*|ot)?$', 'wank(?!el)', 'twats?$', 'pricks?$', 'tits$', 'boob', 'blowjob', 'cum$', 'jizz', 'horny$', 'nudes$', 'rap(?:e|ed|ist)$', 'motherf',
  'scheis', 'arschl', 'fotze', 'hurens', 'fick(?:en|t|er)?$', 'wichser',
].join('|')})`);
// Prepoznaju se i usred spojenog teksta: „idiujebenupicku”, „VelikiKurac12”
const BILO_GDJE = /(?<![li])(?:jebem|jeben|jebac|jebote|jebiga)|kurac(?!ij)|kurcin|kurva|kurvin|pizd|picku(?!p)|govnar|drkadz|pederu|pedercin|siptar|(?<!w)hitler|fuck|nigger|asshole|bullshit|motherf|pornhub/;
// Slova zamijenjena zvjezdicom: „j*bem”, „k***c”, „f**k”
const ZVJEZDICE = /(?:^|[^\p{L}*#])(?:j[*#]+b|k[*#]+r?[*#]*a?c(?!\p{L}{4})|kur[*#]|p[*#]+[czk]|f[*#]+c?k|fu[*#]+|sh[*#]+t|b[*#]+tch|s[*#]+anj)/u;
const FRAZE = /\bubi(?:j|t|te|jte)? se\b|\bkill (?:your|ur)self\b|\bpas (?:ti |mu |joj |vam |im )?mater|\b(?:mater|majku) (?:ti|vam)\b|\bpusi (?:mi|ga|kitu)\b|\bkujin sin|\bsrbe na vrbe|\bson of a b/;
// ovdje kvačice mijenjaju značenje: „kucka na vrata” i „načisto” su u redu
const S_KVACICOM = /(?:^|[^\p{L}])(?:kučk(?:a|e|u|o|i|om|etin\p{L}*)|nacist(?:[aeiu]|\p{L}{3,})?)(?!\p{L})/u;

// Domene koje nisu ujedno i hrvatske riječi, pa vrijede i bez puta iza kose crte
const DOMENE = 'com|net|org|hr|info|biz|ru|xyz|io|gg|tv|app|dev|site|online|shop|store|click|club|icu|cc|ly|uk|de|rs|ba|eu|at|it|fr|pl|cz|hu|mk|bg|ro|us|ca|cn|tk|ml|cf|pw|ws|edu|gov|mobi|vip|win|bet|casino|porn|xxx|link|page|games|art|cloud|space|website|web|zip|mov';
const LINK = new RegExp([
  '\\b[a-z][a-z0-9+.-]{1,12}:\\s?//', '\\bh(?:tt|xx)ps?\\b', '\\bwww\\d?\\b\\s?\\.', '\\b(?:javascript|mailto):\\S',
  `[a-z0-9-]{2,}\\.(?:${DOMENE})(?![a-z0-9-]|\\.[a-z]{3})`,
  '\\b[a-z0-9-]+(?:\\.[a-z0-9-]+)*\\.[a-z]{2,6}/[a-z0-9?#@_-]', // t.me/nesto
  '[a-z0-9-]{2,}\\s?\\.\\s?com\\b', '[a-z0-9-]{2,}\\s?[([{]?\\s?(?:dot|tocka)\\s?[)\\]}]?\\s?(?:com|net|hr|org|gg|io)\\b', '[([{]\\s?\\.\\s?[)\\]}]\\s?[a-z]{2,}',
  '\\b\\d{1,3}(?:\\.\\d{1,3}){3}\\b', '[a-z0-9._%+-]+@[a-z0-9-]+\\.[a-z]{2,}',
].join('|'));

const cist = (t) => String(t ?? '').normalize('NFKC').replace(/[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff]/g, '').toLowerCase();
// „fućkati” i „Gospićku” bez kvačica ne smiju postati psovka
const bezKvacica = (t) => t.replace(/ćk/g, 'chk').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/ł/g, 'l').replace(/ı/g, 'i');
const latinica = (t) => t.replace(/\S+/g, (r) => {
  if (!/[\u0400-\u04ff]/.test(r)) return r;
  const karta = /[a-z]/.test(r) ? SLICNA : CIRILICA;
  return r.replace(/[\u0400-\u04ff]/g, (c) => karta[c] ?? c);
});

/** I bez razvučenih slova: „kuuurac”, „jebbbem”. */
function losaRijec(r) {
  if (r.length < 3) return false;
  const lose = (x) => x.length > 2 && (POCETAK.test(x) || BILO_GDJE.test(x));
  if (lose(r)) return true;
  const jedno = r.replace(/(.)\1+/g, '$1');
  // dvostruko slovo je i u pristojnim riječima („seeks”, „rapped”), pa se tada traže samo jasne psovke
  return /(.)\1\1/.test(r) ? lose(r.replace(/(.)\1{2,}/g, '$1$1')) || lose(jedno) : jedno !== r && BILO_GDJE.test(jedno);
}

export function imaLink(tekst) {
  return LINK.test(bezKvacica(latinica(cist(tekst))).replace(/[。．｡․]/g, '.'));
}

export function imaPsovku(tekst) {
  const izvorno = latinica(cist(tekst));
  if (S_KVACICOM.test(izvorno) || ZVJEZDICE.test(izvorno)) return true;
  const t = bezKvacica(izvorno);
  const rijeci = t.split(/[^a-z]+/).filter(Boolean);
  if (rijeci.some(losaRijec) || FRAZE.test(rijeci.join(' '))) return true;
  // brojke umjesto slova i znakovi između slova: „j3b3m”, „k.u.r.a.c”
  for (const dio of t.split(/\s+/)) {
    if (!/[a-z]/.test(dio) || /^[a-z]+$/.test(dio)) continue;
    const jezgra = dio.replace(/^[^a-z0-9@$€]+|[^a-z0-9@$€]+$/g, '');
    if (/^[a-z]{2,}(?:[.,;:/!?]+[a-z]{2,})+$/.test(jezgra)) continue; // samo fali razmak: „da li je.bi li”
    const slova = jezgra.replace(/[013457@$!€]/g, (c) => BROJKE[c]).replace(/[^a-z]/g, '');
    if (losaRijec(slova)) return true;
  }
  // razmaknuta slova: „k u r a c”
  let niz = '';
  for (const r of [...t.split(/[^a-z0-9@$]+/), '--']) {
    if (r.length === 1) niz += BROJKE[r] || r;
    else {
      if (niz.length > 2 && losaRijec(niz)) return true;
      niz = '';
    }
  }
  return false;
}

/** '' ako je tekst u redu, inače 'link' ili 'psovka'. */
export const zabranjeno = (tekst) => (imaLink(tekst) ? 'link' : imaPsovku(tekst) ? 'psovka' : '');

const provjereno = new Map(); // ista imena stižu više puta u sekundi
/** Ime igrača ili psa. Kratko je, pa se riječi čitaju i spojene: „Ku rac”. */
export function imeUredu(ime) {
  const s = String(ime ?? '');
  if (!s) return true;
  let ok = provjereno.get(s);
  if (ok === undefined) {
    ok = !zabranjeno(s) && !imaPsovku(s.replace(/([\p{Ll}\d])(?=\p{Lu})/gu, '$1 ')) && !imaPsovku(s.replace(/[\s_.-]+/g, ''));
    if (provjereno.size > 500) provjereno.clear();
    provjereno.set(s, ok);
  }
  return ok;
}

const POLJA = new Set(['name', 'ime', 'n', 'by', 'od']);
/** Ružna imena u primljenoj poruci zamijeni običnima (mijenja predani objekt). */
export function ocistiImena(o, dubina = 0, zamjena = 'Igrač') {
  if (!o || typeof o !== 'object' || dubina > 4) return o;
  for (const k in o) {
    const v = o[k];
    if (typeof v === 'string') {
      if (POLJA.has(k) && !imeUredu(v)) o[k] = zamjena;
      else if (k === 'pasmina' && !imeUredu(v)) o[k] = 'mješanac';
    } else if (v && typeof v === 'object') ocistiImena(v, dubina + 1, k === 'moj' ? 'Pas' : zamjena);
  }
  return o;
}
