// Divljina: podaci o resursima, šapicama, izvorima, receptima, dijelovima za gradnju, farmi,
// sjenama i stablu vještina Divljine. Samo podaci, bez Three.js i bez DOM-a (koriste ih i testovi).

import { dijeloviUkrasa } from './ukrasi-podaci.js';

// ---------------------------------------------------------------- resursi
// g = gdje se nalazi (pokazuje se u receptu kad nečega fali)
export const RESURSI = {
  grancica: { name: 'grančica', icon: '🪵', g: 'leži po tlu svuda, a grebe se i s breze' },
  travka: { name: 'travka', icon: '🌾', g: 'leži po livadi, a grm i visoka trava daju je kad ih grebeš' },
  kamencic: { name: 'kamenčić', icon: '🪨', g: 'leži po tlu, najviše na Kamenom brijegu' },
  perce: { name: 'perce', icon: '🪶', g: 'leži po livadi i močvari, a daju ga i kokoši' },
  zir: { name: 'žir', icon: '🌰', g: 'leži u Hrastovoj šumi i pada s hrasta' },
  skoljka: { name: 'školjka', icon: '🐚', g: 'leži na obali Jezera Zrcalo' },
  slama: { name: 'slama', icon: '🟨', g: 'grebi grmlje i visoku travu' },
  bobice: { name: 'bobice', icon: '🫐', g: 'grebi grmlje' },
  sjeme: { name: 'sjeme mrkve', icon: '🌱', g: 'grebi grmlje ili kupi kod Mlinara Stipe' },
  sjeme_kukuruz: { name: 'sjeme kukuruza', icon: '🌱', g: 'kupi kod Mlinara Stipe' },
  sjeme_pamuk: { name: 'sjeme pamuka', icon: '🌱', g: 'grebi pamučni grm' },
  sjeme_bundeva: { name: 'sjeme bundeve', icon: '🌱', g: 'kupi kod Mlinara Stipe' },
  breza: { name: 'brezovo drvo', icon: '🪵', g: 'grebi breze u Livadskom dolu (šapice od pruća)' },
  hrast: { name: 'hrastovo drvo', icon: '🪵', g: 'grebi hrastove u Hrastovoj šumi (kožnate šapice)' },
  smola: { name: 'smola', icon: '🍯', g: 'ponekad iz hrasta i breze' },
  kamen: { name: 'kamen', icon: '🪨', g: 'grebi stijene na Kamenom brijegu (kremene šapice)' },
  kremen: { name: 'kremen', icon: '🔷', g: 'ponekad u glinenoj obali uz potok (prve komade), a puno ga je u stijenama Kamenog brijega' },
  glina: { name: 'glina', icon: '🟫', g: 'grebi glinenu obalu uz potok i jezero' },
  pijesak: { name: 'pijesak', icon: '⏳', g: 'grebi glinenu obalu uz jezero' },
  ruda: { name: 'željezna ruda', icon: '⛏️', g: 'grebi žile rude kod špiljice na Kamenom brijegu (željezne kandže)' },
  kristal: { name: 'kristal', icon: '💎', g: 'rijetko iz žila rude' },
  pamuk: { name: 'pamuk', icon: '☁️', g: 'grebi pamučni grm ili ga posadi u gredicu' },
  mahovina: { name: 'mahovina', icon: '🌿', g: 'grebi mahovinasta debla u Maglenim močvarama' },
  treset: { name: 'treset', icon: '🟤', g: 'grebi mahovinasta debla u Maglenim močvarama' },
  gljiva: { name: 'gljiva', icon: '🍄', g: 'iz mahovinastih debala i hrasta' },
  krhotina: { name: 'krhotina sjene', icon: '🌑', g: 'ostane kad otjeraš sjenu lavežom' },
  // materijali (izrađuju se)
  daska: { name: 'daska', icon: '🟫', g: 'izradi na radnom panju od drva', mat: true },
  uze: { name: 'uže', icon: '🪢', g: 'izradi u torbi od travki', mat: true },
  slamnati: { name: 'slamnati blok', icon: '🟨', g: 'izradi na radnom panju od slame', mat: true },
  cigla: { name: 'cigla', icon: '🧱', g: 'peci glinu u glinenoj peći', mat: true },
  kameni: { name: 'kameni blok', icon: '⬜', g: 'isklesaj na kamenorezačkoj klupi', mat: true },
  staklo: { name: 'staklo', icon: '🔲', g: 'peci pijesak u glinenoj peći', mat: true },
  sipka: { name: 'željezna šipka', icon: '🔩', g: 'peci rudu u glinenoj peći', mat: true },
  platno: { name: 'platno', icon: '🧵', g: 'izradi od pamuka na radnom panju', mat: true },
  zemlja: { name: 'vreća zemlje', icon: '🟤', g: 'dobiješ kad kopaš (⛏️) na svojoj parceli', mat: true },
  // farma i hrana
  mrkva: { name: 'mrkva', icon: '🥕', g: 'uzgoji u gredici', hrana: true },
  klip: { name: 'klip kukuruza', icon: '🌽', g: 'uzgoji u gredici', hrana: true },
  bundeva: { name: 'bundeva', icon: '🎃', g: 'uzgoji u gredici', hrana: true },
  jaje: { name: 'jaje', icon: '🥚', g: 'kokoši u kokošinjcu (nahrani ih kukuruzom)', hrana: true },
  kolac: { name: 'šapin kolač', icon: '🥧', g: 'ispeci u glinenoj peći', hrana: true },
};
export const RES_IDS = Object.keys(RESURSI);

// ---------------------------------------------------------------- šapice (alat za grebanje)
// razina = koliko jaki izvori se mogu grebati; brzina = množitelj; trajanje = koliko habanja izdrže
// (npr. pruće 100 : breza 8 = 13 breza). Bose šape se nikad ne troše.
export const SAPICE = {
  bose: { name: 'Bose šape', icon: '🐾', razina: 0, brzina: 1.0, trajanje: Infinity, level: 1, opis: 'grmlje i visoka trava' },
  pruce: { name: 'Šapice od pruća', icon: '🧺', razina: 1, brzina: 1.2, trajanje: 100, level: 1, opis: 'breze i glinena obala' },
  koza: { name: 'Kožnate šapice', icon: '🥾', razina: 2, brzina: 1.4, trajanje: 150, level: 4, opis: 'hrastovi i mahovinasta debla' },
  kremen: { name: 'Kremene šapice', icon: '🔷', razina: 3, brzina: 1.6, trajanje: 220, level: 7, opis: 'stijene na Kamenom brijegu' },
  kandze: { name: 'Željezne kandže', icon: '⚙️', razina: 4, brzina: 2.0, trajanje: 360, level: 12, opis: 'žile rude i kristali', nacrt: 'kandze' },
  kristal: { name: 'Kristalne šapice', icon: '💎', razina: 4, brzina: 2.5, trajanje: 600, level: 16, opis: 'sve, uz 25 % više resursa', bonus: 0.25, nacrt: 'kristal' },
};
export const SAPICE_IDS = Object.keys(SAPICE);

// ---------------------------------------------------------------- izvori (grebe se)
// udarci = koliko udaraca bosim šapama; habanje = koliko potroši šapice svoje razine (jače šapice manje); daje = [resurs, min, max, šansa]
export const IZVORI = {
  grm: { name: 'grm', razina: 0, udarci: 3, habanje: 2, xp: 2, raste: 120, daje: [['travka', 2, 3], ['slama', 1, 2], ['bobice', 0, 1, 0.5], ['sjeme', 1, 1, 0.25]] },
  pamuk: { name: 'pamučni grm', razina: 0, udarci: 3, habanje: 2, xp: 3, raste: 180, daje: [['pamuk', 1, 3], ['sjeme_pamuk', 1, 1, 0.3]] },
  breza: { name: 'breza', razina: 1, udarci: 6, habanje: 8, xp: 5, raste: 240, pada: true, daje: [['breza', 3, 4], ['grancica', 2, 3], ['smola', 1, 1, 0.3]] },
  glina: { name: 'glinena obala', razina: 1, udarci: 5, habanje: 6, xp: 4, raste: 180, daje: [['glina', 2, 4], ['pijesak', 1, 2, 0.6], ['kremen', 1, 1, 0.35]] },
  hrast: { name: 'hrast', razina: 2, udarci: 10, habanje: 12, xp: 9, raste: 300, pada: true, daje: [['hrast', 4, 6], ['smola', 1, 2, 0.5], ['zir', 1, 2, 0.6], ['gljiva', 1, 1, 0.15]] },
  mahovina: { name: 'mahovinasto deblo', razina: 2, udarci: 8, habanje: 9, xp: 7, raste: 240, daje: [['mahovina', 2, 3], ['treset', 1, 2], ['gljiva', 1, 1, 0.4]] },
  stijena: { name: 'stijena', razina: 3, udarci: 10, habanje: 15, xp: 10, raste: 300, daje: [['kamen', 4, 6], ['kremen', 1, 3], ['kamencic', 1, 2, 0.5]] },
  ruda: { name: 'žila rude', razina: 4, udarci: 14, habanje: 20, xp: 16, raste: 420, daje: [['ruda', 2, 4], ['kristal', 1, 1, 0.2], ['kamen', 1, 2]] },
};
export const SAPICE_ZA_RAZINU = ['bose', 'pruce', 'koza', 'kremen', 'kandze'];

// ---------------------------------------------------------------- radna mjesta
// Torba je uvijek uz psa. Ostala se grade kao dijelovi (vidi DIJELOVI s kind 'stanica').
export const STANICE = {
  torba: { name: 'Šapna torba', icon: '🎒' },
  panj: { name: 'Radni panj', icon: '🪚' },
  pec: { name: 'Glinena peć', icon: '🔥' },
  klupa: { name: 'Kamenorezačka klupa', icon: '🪨' },
};
export const STANICA_DOSEG = 5; // metara od radnog mjesta

// ---------------------------------------------------------------- recepti
// iz = resursi, daje = { resurs ili šapice: n }, st = radno mjesto, level = razina psa, nacrt = treba nacrt
export const RECEPTI = [
  // šapice
  { id: 'sap_pruce', tab: 'sapice', st: 'torba', level: 1, iz: { grancica: 6, travka: 4 }, sapice: 'pruce', t: 1.5 },
  { id: 'sap_koza', tab: 'sapice', st: 'panj', level: 4, iz: { breza: 4, slama: 6, smola: 2 }, sapice: 'koza', t: 2.5 },
  { id: 'sap_kremen', tab: 'sapice', st: 'panj', level: 7, iz: { hrast: 4, kremen: 3, smola: 2 }, sapice: 'kremen', t: 3 },
  { id: 'sap_kandze', tab: 'sapice', st: 'pec', level: 12, iz: { sipka: 4, uze: 2, hrast: 2 }, sapice: 'kandze', nacrt: 'kandze', t: 4 },
  { id: 'sap_kristal', tab: 'sapice', st: 'pec', level: 16, iz: { kristal: 2, sipka: 2, platno: 1 }, sapice: 'kristal', nacrt: 'kristal', t: 5 },
  // materijali
  { id: 'uze', tab: 'materijali', st: 'torba', level: 1, iz: { travka: 3 }, daje: { uze: 1 }, t: 0.8 },
  { id: 'slamnati', tab: 'materijali', st: 'panj', level: 1, iz: { slama: 4 }, daje: { slamnati: 1 }, t: 1 },
  { id: 'daska_b', tab: 'materijali', st: 'panj', level: 1, iz: { breza: 1 }, daje: { daska: 2 }, t: 0.8 },
  { id: 'daska_h', tab: 'materijali', st: 'panj', level: 4, iz: { hrast: 1 }, daje: { daska: 3 }, t: 0.8 },
  { id: 'platno', tab: 'materijali', st: 'panj', level: 6, iz: { pamuk: 3 }, daje: { platno: 1 }, t: 1.5 },
  { id: 'cigla', tab: 'materijali', st: 'pec', level: 6, iz: { glina: 2, grancica: 1 }, daje: { cigla: 2 }, t: 1.5 },
  { id: 'staklo', tab: 'materijali', st: 'pec', level: 9, iz: { pijesak: 2, grancica: 1 }, daje: { staklo: 1 }, t: 1.5 },
  { id: 'sipka', tab: 'materijali', st: 'pec', level: 12, iz: { ruda: 2, hrast: 1 }, daje: { sipka: 1 }, t: 2 },
  { id: 'kameni', tab: 'materijali', st: 'klupa', level: 8, iz: { kamen: 2 }, daje: { kameni: 1 }, t: 1 },
  // hrana
  { id: 'kolac', tab: 'hrana', st: 'pec', level: 5, iz: { mrkva: 2, jaje: 1, zir: 2 }, daje: { kolac: 1 }, t: 2 },
];

// ---------------------------------------------------------------- materijali za gradnju (razine)
// izd = koliko sekundi sjena treba da se provuče kroz to (Infinity = nikad)
export const MATERIJALI = {
  slama: { name: 'slama i pruće', level: 1, boja: 0xd9b45a, boja2: 0xb08a3a, izd: 4 },
  drvo: { name: 'drvo', level: 3, boja: 0xa8743f, boja2: 0x7a5230, izd: 10 },
  kamen: { name: 'kamen', level: 8, boja: 0x9a958c, boja2: 0x6f6b64, izd: 25 },
  cigla: { name: 'cigla i staklo', level: 11, boja: 0xb5553b, boja2: 0xe8d9c0, izd: Infinity },
  zeljezo: { name: 'željezo i kamen', level: 15, boja: 0x6d7682, boja2: 0x3c434c, izd: Infinity },
};
export const MAT_IDS = Object.keys(MATERIJALI);
// cijena jednog dijela po materijalu (množi se s velicina dijela)
const CIJENA_MAT = {
  slama: { slamnati: 1, grancica: 2 },
  drvo: { daska: 2 },
  kamen: { kameni: 2 },
  cigla: { cigla: 3 },
  zeljezo: { kameni: 2, sipka: 1 },
};

// ---------------------------------------------------------------- dijelovi za gradnju
// visina = koliko kat zauzima (2 m je cijeli kat); top = na to se može stati
// mat = gradi se u svim materijalima; cijena = za dijelove bez materijala
export const KAT = 2;
export const DIJELOVI = {
  pod: { name: 'Pod', icon: '⬛', grupa: 'kuca', mat: true, vel: 1, level: 1, opis: 'ravna ploča na koju se staje; pod u kući ili strop kata ispod' },
  zid: { name: 'Zid', icon: '🧱', grupa: 'kuca', mat: true, vel: 1, level: 1, opis: 'zid uz prednji rub polja' },
  prozor: { name: 'Zid s prozorom', icon: '🪟', grupa: 'kuca', mat: true, vel: 1, level: 2, opis: 'zid s prozorom (od cigle sa staklom)' },
  vrata: { name: 'Vrata', icon: '🚪', grupa: 'kuca', mat: true, vel: 1, level: 1, opis: 'zid s otvorom kroz koji pas prolazi' },
  blok: { name: 'Blok', icon: '🟫', grupa: 'kuca', mat: true, vel: 2, level: 1, opis: 'puna kocka 2 × 2 × 2 m, kao u Minecraftu' },
  stepenice: { name: 'Stepenice', icon: '🪜', grupa: 'stepenice', stube: true, mat: true, vel: 2, level: 2, opis: 'penju se jedan kat u smjeru u kojem gledaš' },
  krov: { name: 'Kosi krov', icon: '🔺', grupa: 'krovovi', krov: true, mat: true, vel: 1, level: 1, opis: 'kosi krov: niski rub ide prema rubu polja koji dodirneš' },
  stup: { name: 'Stup', icon: '🏛️', grupa: 'kuca', mat: true, vel: 0.5, level: 1, opis: 'stup u sredini polja' },
  ograda: { name: 'Ograda', icon: '🚧', grupa: 'kuca', mat: true, vel: 0.5, level: 1, opis: 'niska ograda uz prednji rub, pas je može preskočiti' },
  // zidovi po uzoru na Fortnite i Valheim
  pola_zida: { name: 'Pola zida', icon: '▬', grupa: 'kuca', rub: true, mat: true, vel: 0.5, level: 1, opis: 'zid visok 1 m: ograda terase, šank, niska pregrada' },
  zabat: { name: 'Zabat', icon: '📐', grupa: 'kuca', rub: true, mat: true, vel: 0.6, level: 3, opis: 'trokutasti zid koji zatvara kraj sljemena (dvostrešnog krova)' },
  luk: { name: 'Luk', icon: '🌉', grupa: 'kuca', rub: true, mat: true, vel: 1, level: 4, vj: ['arhitekt', 1], opis: 'zid s velikim zaobljenim prolazom, bez vrata' },
  // krovovi: kutovi se okreću prema četvrtini polja koju dodirneš
  krov_strmi: { name: 'Strmi krov', icon: '⛰️', grupa: 'krovovi', krov: true, mat: true, vel: 1.2, level: 2, opis: 'kosi krov visok cijeli kat, za visoke kuće i tornjeve' },
  krov_vanjski: { name: 'Vanjski kut krova', icon: '◤', grupa: 'krovovi', krov: true, kut: true, mat: true, vel: 1, level: 3, opis: 'kut na kojem se sastaju dva kosa krova (spušta se na dva ruba)' },
  krov_unutarnji: { name: 'Unutarnji kut krova', icon: '◢', grupa: 'krovovi', krov: true, kut: true, mat: true, vel: 1, level: 3, opis: 'žlijeb za kuću u obliku slova L' },
  krov_sljeme: { name: 'Sljeme', icon: '🏠', grupa: 'krovovi', krov: true, mat: true, vel: 1.2, level: 4, opis: 'dvostrešni krov sa sljemenom u sredini polja' },
  krov_ravni: { name: 'Ravni krov', icon: '🟩', grupa: 'krovovi', krov: true, mat: true, vel: 1, level: 3, top: true, opis: 'terasa s rubom; na nju se može stati' },
  krov_piramida: { name: 'Krov kule', icon: '🔼', grupa: 'krovovi', krov: true, mat: true, vel: 1.4, level: 5, nacrt: 'kula', opis: 'šiljasti krov na četiri vode, za kule' },
  // stepenice
  stepenice_pola: { name: 'Niske stepenice', icon: '🪜', grupa: 'stepenice', stube: true, mat: true, vel: 1, level: 1, opis: 'četiri stube do pola kata (1 m), npr. na terasu' },
  rampa: { name: 'Rampa', icon: '📈', grupa: 'stepenice', stube: true, mat: true, vel: 2, level: 2, opis: 'glatka kosina za jedan kat, kao u Fortniteu' },
  stepenice_zavojite: { name: 'Zavojite stepenice', icon: '🌀', grupa: 'stepenice', stube: true, mat: true, vel: 2.5, level: 5, nacrt: 'kula', opis: 'stube oko stupa: jedan kat u jednom polju, za kule' },
  // sitni dijelovi: četvrtina polja (1 × 1 m), slažu se po pola metra u visinu
  kocka: { name: 'Kocka', icon: '🧊', grupa: 'kocke', mat: true, mini: 2, vel: 0.25, level: 1, opis: 'mala kocka 1 × 1 × 1 m za fino slaganje: zidići, stepenice, kipovi' },
  ploca: { name: 'Ploča', icon: '▫️', grupa: 'kocke', mat: true, mini: 1, vel: 0.15, level: 1, opis: 'pola kocke (1 × 1 m, visoka pola metra): stepenica na koju pas skoči' },
  // radna mjesta
  panj: { name: 'Radni panj', icon: '🪚', grupa: 'korisno', level: 1, cijena: { grancica: 8, breza: 4 }, stanica: 'panj', opis: 'izrada dasaka, slamnatih blokova, šapica' },
  pec: { name: 'Glinena peć', icon: '🔥', grupa: 'korisno', level: 5, cijena: { glina: 10, kamencic: 6 }, stanica: 'pec', svjetlo: 4, opis: 'cigle, staklo, šipke, kolači' },
  klupa: { name: 'Kamenorezačka klupa', icon: '🪨', grupa: 'korisno', level: 8, cijena: { kamen: 10, daska: 6 }, stanica: 'klupa', opis: 'kameni blokovi' },
  // spremišta
  sanduk: { name: 'Sanduk', icon: '📦', grupa: 'korisno', level: 1, cijena: { daska: 4 }, spremiste: 200, opis: 'spremi 200 stvari; sjene ga mogu opljačkati' },
  skrinja: { name: 'Željezna škrinja', icon: '🧰', grupa: 'korisno', level: 12, cijena: { sipka: 3, daska: 4 }, spremiste: 300, zakljucano: true, opis: 'zaključana: sjene je ne mogu otvoriti' },
  jazbina: { name: 'Jazbina', icon: '🕳️', grupa: 'korisno', level: 3, cijena: { daska: 2, slama: 4 }, spremiste: 120, skriveno: true, rupa: true, opis: 'skrovište u rupi od 2 × 2 kocke (⛏️): sjene ga ne vide' },
  // svjetlo i obrana
  baklja: { name: 'Baklja', icon: '🔥', grupa: 'obrana', level: 1, cijena: { grancica: 2, smola: 1 }, svjetlo: 4, opis: 'krug svjetla od 4 m koji sjenice ne prelaze' },
  lanterna: { name: 'Lanterna', icon: '🏮', grupa: 'obrana', level: 9, cijena: { staklo: 1, sipka: 1, smola: 1 }, svjetlo: 7, opis: 'krug svjetla od 7 m' },
  zvono: { name: 'Zvono s užetom', icon: '🔔', grupa: 'obrana', level: 4, cijena: { uze: 2, daska: 2, kamencic: 4 }, zvono: 10, opis: 'zazvoni kad sjena priđe; sve sjene u 10 m pobjegnu' },
  strasilo: { name: 'Strašilo', icon: '🎃', grupa: 'obrana', level: 3, cijena: { slama: 6, grancica: 4 }, odbija: 3.5, opis: 'sjene ga zaobilaze; njime se slažu putevi' },
  // farma
  gredica: { name: 'Gredica', icon: '🌱', grupa: 'farma', level: 1, cijena: { daska: 2, zemlja: 2 }, gredica: true, opis: 'posadi sjeme (E); uz vodu raste dvostruko brže' },
  kokosinjac: { name: 'Kokošinjac', icon: '🐔', grupa: 'farma', level: 1, cijena: { daska: 8, slama: 6 }, zivotinja: 'kokos', opis: 'dvije kokoši; nahrani ih kukuruzom pa nesu jaja' },
  // dom i ukrasi
  kamen_doma: { name: 'Kamen doma', icon: '🗿', grupa: 'korisno', level: 1, cijena: {}, dom: true, opis: 'uzima parcelu za tebe (jedan po psu)' },
  krevet: { name: 'Krevet od slame', icon: '🛏️', grupa: 'korisno', level: 1, cijena: { slama: 8, grancica: 4 }, krevet: true, opis: 'tu se budiš kad dođeš u Divljinu' },
  kucica: { name: 'Kućica za psa', icon: '🏠', grupa: 'ukrasi', level: 1, cijena: { daska: 6, slama: 2 }, opis: 'mala kućica, ista kao tvoja prva' },
  cvijece: { name: 'Cvijeće u tegli', icon: '🌷', grupa: 'ukrasi', level: 1, cijena: { glina: 1, travka: 2 }, opis: 'ukras' },
  zastava: { name: 'Zastava', icon: '🚩', grupa: 'ukrasi', level: 6, cijena: { platno: 1, grancica: 2 }, opis: 'zastava tvoje parcele' },
  stol: { name: 'Stol', icon: '🪑', grupa: 'ukrasi', level: 2, cijena: { daska: 3 }, opis: 'drveni stol s dvije klupice' },
  kamin: { name: 'Kamin', icon: '🧱', grupa: 'ukrasi', level: 8, cijena: { cigla: 6, kamen: 4 }, svjetlo: 5, opis: 'topli kamin: krug svjetla od 5 m, sjene ga se boje' },
  // teren i voda
  lopata_gore: { name: 'Dodaj zemlju', icon: '⛰️', grupa: 'teren', level: 1, teren: 1, opis: 'kocka zemlje od 1 m: složi brdo, zid ili stube (do 15 m)' },
  lopata_dolje: { name: 'Kopaj', icon: '⛏️', grupa: 'teren', level: 1, teren: -1, opis: 'iskopa kocku zemlje od 1 m: rupa, bazen ili podrum (do 10 m)' },
  voda: { name: 'Kanta vode', icon: '💧', grupa: 'teren', level: 2, voda: true, opis: 'napuni cijelu iskopanu rupu vodom: bazen! (kantu napuni na jezeru ili potoku)' },
  // slike, namještaj i drugi ukrasi doma (ukrasi-podaci.js). Uvijek na kraju: mreža šalje redni broj dijela.
  ...dijeloviUkrasa(),
  // samo na gradilištu čopora (copor.js). Novi dio ide iza ovih.
  cp_stand: { name: 'Štand', icon: '🏪', grupa: 'copor', copor: true, level: 1, cijena: { daska: 6, uze: 2 }, opis: 'prodavaonica čopora: članovi izlažu, a kupuje tko god dođe' },
  cp_klupa: { name: 'Zanatska klupa', icon: '⚒️', grupa: 'copor', copor: true, level: 1, cijena: { daska: 8, kamencic: 4 }, opis: 'otvara radionicu: izrada opreme, kovačnica, dragulji i rune' },
  cp_vatra: { name: 'Vatra okupljanja', icon: '🏕️', grupa: 'copor', copor: true, level: 1, cijena: { kamencic: 8, grancica: 6 }, svjetlo: 6, opis: 'ovdje se cijeli čopor okupi (jedna po čoporu)' },
  cp_stijeg: { name: 'Stijeg čopora', icon: '🚩', grupa: 'copor', copor: true, level: 1, cijena: { grancica: 3, travka: 4 }, opis: 'stijeg u boji čopora s vašim znakom' },
};
export const DIO_IDS = Object.keys(DIJELOVI);
export const GRUPE = [
  { id: 'kuca', name: 'Zidovi i podovi', icon: '🧱' },
  { id: 'krovovi', name: 'Krovovi', icon: '🔺' },
  { id: 'stepenice', name: 'Stepenice', icon: '🪜' },
  { id: 'kocke', name: 'Kocke', icon: '🧊' },
  { id: 'korisno', name: 'Korisno', icon: '📦' },
  { id: 'obrana', name: 'Obrana', icon: '🔔' },
  { id: 'farma', name: 'Farma', icon: '🌱' },
  { id: 'ukrasi', name: 'Ukrasi', icon: '🌷' },
  { id: 'teren', name: 'Teren', icon: '⛰️' },
  { id: 'uredenje', name: 'Slike i namještaj', icon: '🖼️' },
  { id: 'copor', name: 'Čopor', icon: '🐾' },
];

export function cijenaDijela(id, mat) {
  const d = DIJELOVI[id];
  if (!d) return null;
  if (!d.mat) return { ...(d.cijena || {}) };
  const base = CIJENA_MAT[mat] || CIJENA_MAT.slama;
  const out = {};
  for (const [k, v] of Object.entries(base)) out[k] = Math.max(1, Math.round(v * d.vel));
  if (id === 'prozor' && (mat === 'cigla' || mat === 'zeljezo')) out.staklo = 1;
  if (id === 'vrata') out.uze = 1;
  return out;
}

// ---------------------------------------------------------------- farma
export const USJEVI = {
  sjeme: { name: 'mrkva', daje: 'mrkva', n: [2, 3], raste: 360, level: 1 },
  sjeme_kukuruz: { name: 'kukuruz', daje: 'klip', n: [2, 3], raste: 600, level: 3 },
  sjeme_bundeva: { name: 'bundeva', daje: 'bundeva', n: [1, 2], raste: 900, level: 5 },
  sjeme_pamuk: { name: 'pamuk', daje: 'pamuk', n: [2, 4], raste: 720, level: 6 },
};
export const VODA_UBRZANJE = 2; // gredica uz vodu raste dvostruko brže
export const KOKOS = { hrana: 'klip', ciklus: 480, daje: [['jaje', 1, 2], ['perce', 0, 1]], max: 3 };

// trgovina Mlinara Stipe (kosti)
export const STIPE_TRGOVINA = [
  { id: 'sjeme', n: 3, cijena: 10 },
  { id: 'sjeme_kukuruz', n: 2, cijena: 18 },
  { id: 'sjeme_bundeva', n: 1, cijena: 30 },
  { id: 'zemlja', n: 4, cijena: 8 },
  { id: 'smola', n: 2, cijena: 20 },
];
export const NACRTI = {
  kandze: { name: 'Nacrt: Željezne kandže', icon: '📜', cijena: 400, level: 11 },
  kristal: { name: 'Nacrt: Kristalne šapice', icon: '📜', cijena: 900, level: 15 },
  kula: { name: 'Nacrt: Kula (krov kule i zavojite stepenice)', icon: '📜', cijena: 150, level: 5, gradnja: true },
};

// ---------------------------------------------------------------- sjene
export const SJENE = {
  sjenica: { name: 'sjenica', brzina: 3.2, nosi: 3, svjetloStop: true, boja: 0x2a1840, vel: 0.8 },
  kradja: { name: 'kradljiva sjena', brzina: 2.4, nosi: 6, svjetloStop: false, svjetloSporo: 0.5, boja: 0x3a1050, vel: 1.05 },
  rovas: { name: 'rovaš', brzina: 2.0, nosi: 4, svjetloStop: true, kopa: true, boja: 0x1a2030, vel: 0.95 },
};
// koliko sjena dolazi po noći (ovisno o broju dijelova i razini psa)
export function valSjena(brojDijelova, level, sjeme = 0) {
  const n = Math.min(10, 2 + Math.floor(brojDijelova / 40) + Math.floor(level / 5));
  const out = [];
  for (let i = 0; i < n; i++) {
    const k = (sjeme * 31 + i * 7) % 10;
    out.push(level >= 6 && k < 3 ? 'kradja' : level >= 9 && k > 7 ? 'rovas' : 'sjenica');
  }
  return out;
}

// ---------------------------------------------------------------- Graditelj (XP Divljine) i stablo
export const GRADITELJ_XP = [0, 40, 110, 220, 380, 600, 900, 1300, 1800, 2400, 3100, 3900, 4800, 5800, 7000, 8400, 10000, 12000, 14500, 17500];
export function graditeljRazina(xp = 0) {
  let r = 1;
  for (let i = 0; i < GRADITELJ_XP.length; i++) if (xp >= GRADITELJ_XP[i]) r = i + 1;
  return r;
}

// stablo Divljine: tri grane; svaka vještina ima razine (max) i učinak po razini
export const VJESTINE = [
  { id: 'brze_sape', grana: 'grebac', name: 'Brze šape', icon: '⚡', max: 5, po: 0.08, opis: '+8 % brzine grebanja po razini' },
  { id: 'pun_zalogaj', grana: 'grebac', name: 'Pun zalogaj', icon: '🧺', max: 5, po: 0.1, opis: '+10 % resursa iz izvora po razini' },
  { id: 'ostar_nos', grana: 'grebac', name: 'Oštar nos', icon: '👃', max: 1, po: 1.5, opis: 'sitnice dolete psu s 1,5 m veće daljine, a njuh ih jače obasja' },
  { id: 'cuvar_sapica', grana: 'grebac', name: 'Čuvar šapica', icon: '🛡️', max: 3, po: 0.15, opis: 'šapice se troše 15 % sporije po razini' },
  { id: 'sretna_kandza', grana: 'grebac', name: 'Sretna kandža', icon: '🍀', max: 5, po: 0.04, opis: '+4 % šanse za rijetke resurse po razini' },
  { id: 'laka_sapa', grana: 'graditelj', name: 'Laka šapa', icon: '🪶', max: 3, po: 0.1, opis: 'gradnja troši 10 % manje materijala po razini' },
  { id: 'dobar_majstor', grana: 'graditelj', name: 'Dobar majstor', icon: '🔨', max: 3, po: 0.2, opis: '20 % šanse po razini za komad više pri izradi materijala' },
  { id: 'zeleni_palac', grana: 'graditelj', name: 'Zeleni palac', icon: '🌱', max: 5, po: 0.1, opis: 'usjevi rastu 10 % brže po razini' },
  { id: 'arhitekt', grana: 'graditelj', name: 'Arhitekt', icon: '📐', max: 1, po: 1, opis: 'otključava luk (zid s prolazom)' },
  { id: 'velika_torba', grana: 'graditelj', name: 'Velika torba', icon: '🎒', max: 4, po: 50, opis: '+50 mjesta u torbi Divljine po razini' },
  { id: 'snazan_lavez', grana: 'cuvar', name: 'Snažan lavež', icon: '📣', max: 4, po: 1, opis: 'lavež tjera sjene 1 m dalje po razini' },
  { id: 'nocne_oci', grana: 'cuvar', name: 'Noćne oči', icon: '🌙', max: 2, po: 20, opis: 'sjene se vide na karti 20 m dalje po razini' },
  { id: 'cvrsti_zidovi', grana: 'cuvar', name: 'Čvrsti zidovi', icon: '🧱', max: 4, po: 0.15, opis: 'sjene se 15 % sporije provlače kroz zidove po razini' },
  { id: 'brze_noge', grana: 'cuvar', name: 'Brze noge', icon: '🏃', max: 3, po: 0.1, opis: '+10 % brzine noću u Divljini po razini' },
];
export const GRANE = [
  { id: 'grebac', name: 'Grebač', icon: '🐾' },
  { id: 'graditelj', name: 'Graditelj', icon: '🔨' },
  { id: 'cuvar', name: 'Čuvar', icon: '🔔' },
];

export const TORBA_DIVLJINE = 250; // mjesta u torbi (svaki komad resursa je jedno mjesto)
export const GRANICA_UKUPNO = 3000; // na svim gradilištima jednog psa
export const GRANICA_DIJELOVA = 1000; // po parceli (cijeli napredak psa mora stati u 200 kB)
export const MAX_KAT = 16;
