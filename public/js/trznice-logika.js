// Pravila tržnica: dnevna ponuda, cijene robe, narudžbe, ugled i cjenkanje. Čiste funkcije bez
// DOM-a i bez THREE-a (tests/trznice.test.mjs). Isti dan i isti kraj = ista ponuda za sve igrače.
import { ITEMS, TREATS, REGION_INFO } from './content.js';
import { MATERIALS, GEMS, RUNES, gemKey, gemName, itemValue } from './zanat.js';
import { RESURSI } from './gradnja-podaci.js';
import { TRZNICE, TRZNICE_IDS, ROBA, ROBA_IDS, DOMA, KOLICA, UGLED, POSEBNO_OD, TRZ_ITEMS } from './trznice-sadrzaj.js';

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  return (h ^ (h >>> 13)) >>> 0;
}
export function sjeme(...dijelovi) {
  let a = hash(dijelovi.join('|'));
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const biraj = (r, l) => l[Math.floor(r() * l.length)];
const izvuci = (r, l) => l.splice(Math.floor(r() * l.length), 1)[0];

export function danas(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ------------------------------------------------------------------ STANJE
/** Dopuni stanje tržnica u napretku i počisti dnevne brojače kad počne novi dan. */
export function stanjeTrznica(progress, dan = danas()) {
  const s = (progress.trznica = progress.trznica && typeof progress.trznica === 'object' ? progress.trznica : {});
  for (const k of ['ugled', 'roba', 'st', 'bio']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
  s.kolica = Math.max(0, Math.min(KOLICA.cijene.length, s.kolica | 0));
  for (const id of Object.keys(s.roba)) if (!ROBA[id] || !(s.roba[id] > 0)) delete s.roba[id];
  if (s.dan !== dan) Object.assign(s, { dan, kup: {}, prod: {}, nar: {}, cjen: {} });
  for (const k of ['kup', 'prod', 'nar', 'cjen']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
  return s;
}
export const uKolicima = (s) => Object.values(s.roba).reduce((a, b) => a + b, 0);
export const kapacitet = (s) => KOLICA.mjesta[s.kolica];

export function razinaUgleda(n = 0) {
  let i = 0;
  UGLED.forEach((u, k) => { if (n >= u.od) i = k; });
  const sad = UGLED[i];
  const dalje = UGLED[i + 1] || null;
  return { i, ...sad, dalje, pct: dalje ? (n - sad.od) / (dalje.od - sad.od) : 1 };
}

// ------------------------------------------------------------------ POPUST
// Najviše 40% ukupno (šarm + ugled + cjenkanje): jeftinije od toga bi se isplatilo preprodavati.
export const NAJNIZE = 0.6;
export function cijenaZa(osnova, { shop = 1, ugled = 0, cjenkanje = 0, akcija = 0 } = {}) {
  const f = Math.max(NAJNIZE, shop * (1 - razinaUgleda(ugled).popust) * (1 - cjenkanje) * (1 - akcija));
  return Math.max(1, Math.ceil(osnova * f - 1e-9));
}

// ------------------------------------------------------------------ ROBA
export const ZALIHA = 5; // komada svoje robe na dan
export const POTRAZNJA = 4; // komada tuđe robe koju tržnica otkupi na dan

/** Roba za kojom danas u ovom kraju svi traže (plaća se najviše). */
export function trazenaRoba(region, dan) {
  return biraj(sjeme('trazi', region, dan), ROBA_IDS.filter((id) => DOMA[id] !== region));
}
/** Osnovna kupovna cijena domaće robe danas. */
export function nabavna(id, dan) {
  return Math.round(ROBA[id].cijena * (0.62 + sjeme('nab', id, dan)() * 0.18));
}
/** Koliko tržnica plaća komad; svaki već prodani komad danas spušta cijenu 7%. */
export function otkupna(region, id, dan, prodano = 0) {
  if (DOMA[id] === region) return Math.max(1, Math.floor(ROBA[id].cijena * 0.35));
  const f = trazenaRoba(region, dan) === id ? 1.75 : 1 + sjeme('otk', region, id, dan)() * 0.35;
  return Math.max(1, Math.round(ROBA[id].cijena * f * Math.pow(0.93, prodano)));
}
/** Gdje se roba danas najbolje prodaje: [{region, cijena, trazi}] od najbolje. */
export function najboljaProdaja(id, dan, regije = TRZNICE_IDS) {
  return regije.filter((r) => DOMA[id] !== r)
    .map((region) => ({ region, cijena: otkupna(region, id, dan), trazi: trazenaRoba(region, dan) === id }))
    .sort((a, b) => b.cijena - a.cijena);
}

// ------------------------------------------------------------------ ZANATLIJA: dnevna ponuda
const CIJENA_MAT = { common: 9, rare: 26, epic: 75, legendary: 260 };
const CIJENA_POSLASTICE = { kolacic: 35, riblja: 40, medenjak: 40, suseno: 48, buhtla: 70, zvjezdica: 95 };
const obicnaOprema = () => Object.values(ITEMS).filter((it) => it.price && !it.crafted && !TRZ_ITEMS[it.id]).map((it) => it.id).sort();

export function ponuda(region, dan) {
  const t = TRZNICE[region];
  const r = sjeme('ponuda', region, dan);
  const out = [];
  const add = (kind, id, cijena, kom, n = 1) => out.push({ key: `${kind}:${id}`, kind, id, n, cijena, kom });
  const mats = [...t.mats];
  for (let i = 0; i < 2; i++) {
    const slucajno = izvuci(r, mats);
    // ono što traži quest u tom kraju uvijek je u ponudi
    const id = i === 0 && t.stalno ? t.stalno : slucajno;
    if (id !== slucajno) mats.push(slucajno);
    if (i === 0 && t.stalno) mats.splice(0, mats.length, ...mats.filter((m) => m !== t.stalno));
    add('mat', id, CIJENA_MAT[MATERIALS[id].rarity] * 3, 4, 3);
  }
  if (r() < 0.65) add('mat', 'kristal', CIJENA_MAT.rare, 3);
  else add('mat', 'zvjezdana', CIJENA_MAT.epic, 1);
  add('gem', gemKey(biraj(r, Object.keys(GEMS)), 1), 48, 2);
  if (r() < 0.45) add('rune', biraj(r, Object.keys(RUNES)), 175, 1);
  const p = Object.keys(CIJENA_POSLASTICE);
  for (let i = 0; i < 2; i++) {
    const id = izvuci(r, p);
    add('treat', id, CIJENA_POSLASTICE[id], 3);
  }
  const op = obicnaOprema();
  for (let i = 0; i < 2; i++) {
    const id = izvuci(r, op);
    add('item', id, itemValue(id), 1);
  }
  out[Math.floor(r() * out.length)].akcija = 0.25;
  out.push({ key: `item:${t.predmet}`, kind: 'item', id: t.predmet, n: 1, cijena: ITEMS[t.predmet].price, kom: 1, posebno: true, ugled: POSEBNO_OD });
  return out;
}

export function opisStvari(kind, id) {
  if (kind === 'mat') return { name: MATERIALS[id].name, icon: MATERIALS[id].icon, desc: MATERIALS[id].desc, rarity: MATERIALS[id].rarity };
  if (kind === 'gem') return { name: gemName(id), icon: '💎', desc: 'Ukrasi opremu u radionici (J).', rarity: 'rare' };
  if (kind === 'rune') return { name: `Runa ${id} (${RUNES[id].name})`, icon: '🔣', desc: 'Za runske riječi u radionici (J).', rarity: 'epic' };
  if (kind === 'treat') return { name: TREATS[id].name, icon: TREATS[id].icon, desc: TREATS[id].desc, rarity: 'common' };
  if (kind === 'dv') return { name: RESURSI[id].name, icon: RESURSI[id].icon, desc: `Nađeš: ${RESURSI[id].g}.`, rarity: 'common' };
  if (kind === 'roba') return { name: ROBA[id].name, icon: ROBA[id].icon, desc: ROBA[id].desc, rarity: 'common' };
  return { name: ITEMS[id].name, icon: ITEMS[id].icon, desc: ITEMS[id].desc, rarity: ITEMS[id].rarity || 'common' };
}

// ------------------------------------------------------------------ NARUDŽBE
const NARUCITELJI = {
  brod: ['Učiteljica Jasna', 'Vatrogasac Dino', 'Knjižničarka Mira', 'Krojač Vinko', 'Baka Kata'],
  poloj: ['Skelar Tonči', 'Teta Slavica', 'Mali Fran', 'Pčelar Drago', 'Čamdžija Pero'],
  ramarin: ['Kuhar Renato', 'Konjušarka Lucija', 'Mehaničar Goran', 'Gošća iz Zagreba', 'Potkivač Šimun'],
  vinogorje: ['Berač Niko', 'Baka Terezija', 'Vozač Zlatko', 'Kuharica Ruža', 'Svirač Tomo'],
  dilj: ['Planinar Igor', 'Izviđačica Tea', 'Kuhar iz doma', 'Biologinja Sara', 'Djed Pavle'],
  papuk: ['Skijaš Luka', 'Liječnica Ema', 'Vozač ralice', 'Mali Jakov', 'Domaćica Zdenka'],
  divljina: ['Tragačica Una', 'Kamenar Boro', 'Čuvar vatre', 'Crtačica Lea', 'Stari Vuk'],
};
const RAZLOZI = {
  roba: ['Za rođendanski poklon.', 'Obećali smo gostima.', 'Kod nas se to ne može naći!', 'Za izložbu u školi.'],
  mat: ['Popravljam ogradu za pse.', 'Gradimo kućicu za ježa.', 'Šijemo deke za azil.', 'Treba mi za radionicu.'],
  treat: ['Moj pas danas slavi rođendan.', 'Za hrabrog psa kod veterinara.', 'Za pse iz azila.'],
};
/** Tri narudžbe na dan. `otkljucane` = krajevi u koje pas može, da se traži samo nabavljiva roba. */
export function narudzbe(region, dan, otkljucane = [region]) {
  const r = sjeme('nar', region, dan);
  const tudje = ROBA_IDS.filter((id) => DOMA[id] !== region && otkljucane.includes(DOMA[id]) && TRZNICE[DOMA[id]]);
  const ljudi = [...NARUCITELJI[region]];
  const vrste = [tudje.length ? 'roba' : 'mat', 'mat', r() < 0.5 || !tudje.length ? 'treat' : 'roba'];
  const zauzeto = new Set();
  return vrste.map((kind, i) => {
    const izvor = kind === 'roba' ? tudje : kind === 'mat' ? ['vlakna', 'koza', 'drvo', 'zrnje', 'med', 'metal'] : ['kolacic', 'riblja', 'medenjak', 'suseno'];
    const slobodno = izvor.filter((x) => !zauzeto.has(x));
    const id = biraj(r, slobodno.length ? slobodno : izvor);
    zauzeto.add(id);
    const n = kind === 'roba' ? 1 + Math.floor(r() * 3) : kind === 'mat' ? 3 + Math.floor(r() * 4) : 1 + Math.floor(r() * 2);
    const vrijednost = kind === 'roba' ? ROBA[id].cijena : kind === 'mat' ? CIJENA_MAT[MATERIALS[id].rarity] : CIJENA_POSLASTICE[id];
    return { id: `${region}:${i}`, tko: izvuci(r, ljudi), zasto: biraj(r, RAZLOZI[kind]), kind, sto: id, n,
      nagrada: { bones: Math.round((vrijednost * n * 1.5 + 25) / 5) * 5, xp: 25 + Math.round(Math.min(35, (vrijednost * n) / 5)), ugled: 8 }, gotovo: false };
  });
}
export const gdjeNabaviti = (kind, id) => kind === 'roba' ? `${ROBA[id].name} kupuješ na: ${TRZNICE[DOMA[id]].name} (${REGION_INFO[DOMA[id]].short}).`
  : kind === 'dv' ? `${RESURSI[id].name[0].toUpperCase()}${RESURSI[id].name.slice(1)}: ${RESURSI[id].g}.`
  : kind === 'mat' ? 'Materijal nađeš kopanjem (F pa E), rastavljanjem u radionici (J) ili kod zanatlija.'
    : 'Poslastice kupiš na tržnici, iskopaš ili napraviš u radionici (J).';

// ------------------------------------------------------------------ CJENKANJE
/** Kazaljka ide lijevo-desno; pas je zaustavi. Šarm širi zeleno polje. */
export function poljeCjenkanja(sarm = 0, rnd = Math.random) {
  const sirina = Math.min(0.4, 0.2 + sarm * 0.01);
  return { sredina: 0.2 + rnd() * 0.6, sirina, zlato: sirina * 0.3 };
}
export function ishodCjenkanja(poz, polje) {
  const d = Math.abs(poz - polje.sredina);
  if (d <= polje.zlato / 2) return { popust: 0.18, vrsta: 'zlato' };
  if (d <= polje.sirina / 2) return { popust: 0.1, vrsta: 'dobro' };
  return { popust: 0, vrsta: 'nista' };
}
/** Položaj kazaljke 0–1 nakon t sekundi (trokutasti val). */
export const kazaljka = (t, brzina = 0.75) => { const f = (t * brzina) % 2; return f < 1 ? f : 2 - f; };
