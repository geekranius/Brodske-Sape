// Zabavna pravila po sportu, sport dana i značke: da ista igra svaki put bude malo drukčija.
// Samo podaci i čiste funkcije (bez Three.js); čitaju ih igra, domaćin i testovi. Pravilo je u postavkama
// utakmice (p.varijanta), pa ga svi igrači i botovi dobiju isto. '' je obična igra.
//
// NOVO PRAVILO: redak ovdje, učinak u pravilima tog sporta (traži `varijanta`) i prijevod u prijevod/en/dodano.json.
//   cilj   pobjeđuje se drukčije, pa u uputama zamijeni obični cilj
//   staze  samo na tim stazama (bez toga na svima)
//   jed   jedinica rezultata kad nije ista kao u običnoj igri
const TURBO = { id: 'turbo_v', name: 'Turbo', icon: '⚡', opis: 'Svi voze petinu brže. Drži se ceste!' };
const RITAM = { id: 'ritam', name: 'Čisti ritam', icon: '🥁', opis: 'Svaki savršen zaveslaj zaredom gura sve jače. Jedna greška i niz kreće ispočetka.' };
const CURLING = [{ id: 'krugovi', cilj: true, name: 'Svaki kamen vrijedi', icon: '🎯', opis: 'Boduje svaki kamen u kući, i tvoj i njihov: sredina 3, srednji krug 2, vanjski krug 1.' }];
export const VARIJANTE = {
  nogomet: [
    { id: 'prvi3', cilj: true, name: 'Prvi do tri', icon: '🥉', opis: 'Kratka i napeta igra: pobjeđuje tko prvi zabije tri gola.' },
    { id: 'mjesec', name: 'Lopta s Mjeseca', icon: '🌙', opis: 'Lopta leti visoko i polako pada.' },
    { id: 'super', name: 'Super udarci', icon: '🚀', opis: 'Svaki udarac je raketa. Golmanima neće biti lako!' },
  ],
  kosarka: [
    { id: 'prvi11', cilj: true, name: 'Prvi do 11', icon: '🏁', opis: 'Kratka igra: pobjeđuje tko prvi skupi 11 poena.' },
    { id: 'mjesec', name: 'Skok s Mjeseca', icon: '🌙', opis: 'Psi skaču dvaput više i zakucavaju izdaleka.' },
    { id: 'vatra', name: 'Vrući niz', icon: '🔥', opis: 'Drugi koš zaredom nosi poen više, a svaki idući dva.' },
  ],
  curling: CURLING,
  curling_papuk: CURLING,
  trcanje: [{ id: 'kosti', name: 'Turbo kosti', icon: '🍖', staze: ['m100', 'm200'], opis: 'Kosti vise iznad staze. Skoči točno ispod njih i ubrzaj!' }],
  dalj: [{ id: 'mjesec', name: 'Skok na Mjesecu', icon: '🌙', opis: 'Slaba teža: pas leti gotovo dvaput dalje.' }],
  koplje: [{ id: 'meta', cilj: true, name: 'U metu', icon: '🎯', opis: 'Ne baca se najdalje, nego najbliže meti. Meta je svaki put drugdje.', jed: 'bodova' }],
  plivanje: [RITAM],
  skokovi: [{ id: 'bomba', cilj: true, name: 'Bomba!', icon: '💣', opis: 'Naopako: suci daju najviše za najveći pljusak. Padni na trbuh!' }],
  veslanje: [RITAM],
  stolni: [
    { id: 'balon', name: 'Spora loptica', icon: '🎈', opis: 'Loptica leti sporo kao balon. Dobro za prvu igru.' },
    { id: 'duga', name: 'Zlatna izmjena', icon: '💎', opis: 'Poslije šest udaraca zaredom bod vrijedi dvostruko.' },
  ],
  tenis: [
    { id: 'balon', name: 'Spora loptica', icon: '🎈', opis: 'Loptica leti sporo kao balon. Dobro za prvu igru.' },
    { id: 'duga', name: 'Zlatna izmjena', icon: '💎', opis: 'Poslije šest udaraca zaredom bod vrijedi dvostruko.' },
  ],
  skate: [
    { id: 'mjesec', name: 'Park na Mjesecu', icon: '🌙', opis: 'Slaba teža: u zraku stigneš više trikova.' },
    { id: 'zvijezde', name: 'Kiša zvijezda', icon: '⭐', opis: 'Zvijezda se puni četiri puta brže, pa stalno izvodiš posebne trikove.' },
  ],
  avioni: [{ id: 'golemi', name: 'Golemi kolutovi', icon: '⭕', opis: 'Kolutovi su gotovo dvostruko veći. Juri punim gasom!' }],
  zmajevi: [{ id: 'zadnji', name: 'Zadnji let', icon: '🎯', opis: 'Treći let vrijedi dvostruko, pa se sve može preokrenuti.' }],
  auti: [TURBO, { id: 'kutije', name: 'Kiša kutija', icon: '🎁', opis: 'Kutije se odmah vrate, a u svakoj su dvije moći.' }],
  motori: [TURBO, { id: 'mjesec', name: 'Skokovi na Mjesecu', icon: '🌙', opis: 'Slaba teža: s brijega se leti dugo i daleko.' }],
  bicikli: [TURBO],
  buggy: [TURBO, { id: 'kutije', name: 'Kiša kutija', icon: '🎁', opis: 'Kutije se odmah vrate, a u svakoj su dvije moći.' }],
};
/** Pravila sporta, uz stazu samo ona koja na njoj vrijede. */
export const varijanteZa = (id, staza = '') => (VARIJANTE[id] || []).filter((v) => !staza || !v.staze || v.staze.includes(staza));
export const varijanta = (id, v, staza = '') => varijanteZa(id, staza).find((x) => x.id === v) || null;
/** Ključ rekorda: svako pravilo ima svoj, da se ne miješa s običnom igrom. */
export const kljucRekorda = (p) => `${p.staza || '_'}${p.varijanta ? `+${p.varijanta}` : ''}`;
/** Jedinica rezultata uz odabrano pravilo. */
export const jedinicaSporta = (def, p) => varijanta(def.id, p?.varijanta)?.jed || def.jed;

// ------------------------------------------------------------------ sport dana
const broj = (dan) => Math.floor(Date.parse(`${dan}T00:00:00Z`) / 86400000);
/** Svaki dan drugi sport s drugim pravilom, isti za sve igrače. dan = 'YYYY-MM-DD'. */
export function sportDana(dan, ids = Object.keys(VARIJANTE).filter((id) => id !== 'curling_papuk')) {
  const n = broj(dan);
  // korak 7 (ne dijeli broj sportova) da susjedni dani ne budu slični sportovi
  let korak = 7;
  while (nzd(korak, ids.length) > 1) korak++;
  const id = ids[(((n * korak) % ids.length) + ids.length) % ids.length];
  const v = varijanteZa(id);
  return { id, varijanta: v.length ? v[Math.floor(n / ids.length) % v.length].id : '' };
}
/** Prva igra sporta dana s njegovim pravilom nosi dvostruku nagradu, jednom dnevno. */
export const jeSportDana = (progress, id, p, dan) => {
  const D = sportDana(dan);
  return D.id === id && D.varijanta === (p.varijanta || '') && progress.sportDana !== dan;
};
const nzd = (a, b) => (b ? nzd(b, a % b) : a);

/** Slučajan sport i pravilo za gumb „Iznenadi me”; prednost imaju oni koje igrač još nije probao. */
export function iznenadi(sportovi, stanja = {}, zadnji = '', r = Math.random) {
  const l = sportovi.filter((s) => s.id !== zadnji);
  const novi = l.filter((s) => !stanja[s.id]?.i);
  const izbor = novi.length && r() < 0.7 ? novi : l;
  const s = izbor[Math.floor(r() * izbor.length)] || sportovi[0];
  // prvi put uvijek obična igra
  const v = stanja[s.id]?.i ? ['', ...varijanteZa(s.id).map((x) => x.id)] : [''];
  return { id: s.id, varijanta: v[Math.floor(r() * v.length)] };
}

// ------------------------------------------------------------------ značke
/** Četiri mala cilja u svakom sportu. Zapisuju se u stanje sporta (`zn`), svaki donosi nagradu samo jednom. */
export const ZNACKE = [
  { id: 'l', icon: '🐣', name: 'Pobijedi lake botove', bones: 40, xp: 40 },
  { id: 's', icon: '🐕', name: 'Pobijedi srednje botove', bones: 80, xp: 80 },
  { id: 't', icon: '🐺', name: 'Pobijedi teške botove', bones: 160, xp: 160 },
  { id: 'v', icon: '🎲', name: 'Probaj zabavno pravilo', bones: 40, xp: 40 },
];
/** Koje značke ovaj sport ima (bez zabavnog pravila nema ni značke za njega). */
export const znackeZa = (id) => ZNACKE.filter((z) => z.id !== 'v' || varijanteZa(id).length);
/** Nove značke nakon igre. zv = zvjezdice ove igre, p = postavke. */
export function noveZnacke(id, st, p, zv) {
  const ima = new Set(st.zn || '');
  const out = [];
  if (p.nacin === 'botovi' && zv === 3) for (const [i, z] of ['l', 's', 't'].entries()) if (i <= p.tezina) out.push(z); // teža pobjeda nosi i lakše
  if (varijanta(id, p.varijanta)) out.push('v');
  return ZNACKE.filter((z) => out.includes(z.id) && !ima.has(z.id));
}
