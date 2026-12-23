// Tržnice po svjetovima: gdje stoje, tko prodaje, regionalna roba, posebni predmeti, questovi i
// postignuća. Ne uvozi content.js (content.js uvozi ovo), pa nema kružnog uvoza.
// Pravila cijena i narudžbi su u trznice-logika.js, a štandovi i prozor u trznice.js.

// ------------------------------------------------------------------ MJESTA
// x, z = sredina tržnice, ry = kamo gleda (0 = prema +z). Lokalne mjere su u RASPORED.
export const TRZNICE = {
  brod: { id: 'brod', region: 'brod', name: 'Tržnica na Trgu', gdje: 'na Trgu pobjede', icon: '⛲', x: -2, z: 27, ry: Math.PI, boje: [0xc4553f, 0x3f8f8b, 0xe0a83a], roba: ['licitar', 'vez'], predmet: 'collar_licitar', mats: ['vlakna', 'koza', 'metal'] },
  poloj: { id: 'poloj', region: 'poloj', name: 'Polojska tržnica', gdje: 'zapadno od sela, iza bikera', icon: '⛵', x: -32, z: 51, ry: Math.PI, boje: [0x3f7fb0, 0xe8dcc0, 0x5fa06a], roba: ['saran', 'kosara'], predmet: 'vest_splavar', mats: ['drvo', 'zrnje', 'vlakna'] },
  ramarin: { id: 'ramarin', region: 'ramarin', name: 'Rančerska tržnica', gdje: 'iza restorana', icon: '🐴', x: -23, z: 26, ry: 0, boje: [0xa85a32, 0xe3c77a, 0x6b8a4a], roba: ['sir', 'sedlo'], predmet: 'boots_kasac', mats: ['koza', 'zrnje', 'metal'] },
  vinogorje: { id: 'vinogorje', region: 'vinogorje', name: 'Voćna tržnica', gdje: 'istočno od kokošinjca', icon: '🍇', x: -20, z: 39, ry: 0, boje: [0x7a4a9a, 0x7ab04a, 0xe08a3a], roba: ['sok', 'orasi'], predmet: 'hat_berac', mats: ['med', 'drvo', 'zrnje'] },
  dilj: { id: 'dilj', region: 'dilj', name: 'Šumska tržnica', gdje: 'kod planinarskog doma', icon: '🥾', x: -4, z: 22, ry: -Math.PI / 4, boje: [0x4f7a3a, 0xb08a5a, 0xc4553f], roba: ['gljive', 'caj'], predmet: 'glasses_sokol', mats: ['drvo', 'vlakna', 'med'] },
  papuk: { id: 'papuk', region: 'papuk', name: 'Zimska tržnica', gdje: 'uz dolinu, kod dolaska', icon: '❄️', x: -25, z: 107, ry: 0, boje: [0xc0392b, 0xf2f6fa, 0x2f6f9a], roba: ['sal', 'sirup'], predmet: 'vest_pahulja', mats: ['vlakna', 'metal', 'drvo'], stalno: 'vlakna' }, // vlakna trebaju za Nevenkin quest
  divljina: { id: 'divljina', region: 'divljina', name: 'Karavana tragača', gdje: 'pokraj Vatrišta', icon: '🌲', x: -14, z: -2, ry: Math.PI / 2, boje: [0x8a6a3a, 0x5f7a4a, 0xb0502f], roba: ['cup', 'perje'], predmet: 'charm_karavana', mats: ['drvo', 'metal', 'koza'] },
};
export const TRZNICE_IDS = Object.keys(TRZNICE);

// lokalni raspored (x = lijevo-desno, z = naprijed): trgovci stoje između štandova, da se vide
export const RASPORED = {
  standovi: [-5.2, 0, 5.2],
  standZ: -1.6,
  roba: { x: -2.6, z: -0.5 },
  zanat: { x: 2.6, z: -0.5 },
  ploca: { x: 7.4, z: 1.3 },
  dolazak: { x: 0, z: 3.3 },
};

/** Lokalna točka tržnice → svijet (isto okretanje kao THREE rotation.y). */
export function uSvijet(t, p) {
  const c = Math.cos(t.ry);
  const s = Math.sin(t.ry);
  return { x: Math.round((t.x + p.x * c + p.z * s) * 100) / 100, z: Math.round((t.z - p.x * s + p.z * c) * 100) / 100 };
}

// ------------------------------------------------------------------ ROBA
// Svaki kraj ima dvije svoje robe: tamo su jeftine, a u drugim krajevima vrijede više.
export const ROBA = {
  licitar: { id: 'licitar', name: 'Licitarsko srce', icon: '❤️', cijena: 30, desc: 'Crveno srce od medenog tijesta. Poklon koji se čuva godinama.' },
  vez: { id: 'vez', name: 'Zlatovez', icon: '🧵', cijena: 52, desc: 'Slavonski vez zlatnom niti. Radi se danima.' },
  saran: { id: 'saran', name: 'Dimljeni šaran', icon: '🐟', cijena: 34, desc: 'Sa Save, dimljen na vrbi.' },
  kosara: { id: 'kosara', name: 'Pletena košara', icon: '🧺', cijena: 40, desc: 'Od savskog pruća. Drži i jaja i kamenje.' },
  sir: { id: 'sir', name: 'Kozji sir', icon: '🧀', cijena: 38, desc: 'Od Ivinih koza. Miriše jače nego što izgleda.' },
  sedlo: { id: 'sedlo', name: 'Kožna uzda', icon: '🐎', cijena: 58, desc: 'Ručno šivana, za mirne konje i strpljive jahače.' },
  sok: { id: 'sok', name: 'Sok od grožđa', icon: '🧃', cijena: 28, desc: 'Sladak, taman i bez kapi alkohola.' },
  orasi: { id: 'orasi', name: 'Vreća oraha', icon: '🌰', cijena: 36, desc: 'Za orahnjaču. Ljudima, ne psima!' },
  gljive: { id: 'gljive', name: 'Suhe gljive', icon: '🍄', cijena: 44, desc: 'Ubrala ih je teta Bara, koja ih sigurno poznaje.' },
  caj: { id: 'caj', name: 'Šumski čaj', icon: '🍵', cijena: 32, desc: 'Šipak, lipa i metvica s Dilja.' },
  sal: { id: 'sal', name: 'Vuneni šal', icon: '🧣', cijena: 50, desc: 'Toliko topao da se snijeg uvrijedi.' },
  sirup: { id: 'sirup', name: 'Smrekin sirup', icon: '🫙', cijena: 42, desc: 'Od mladih vrhova smreke. Kašalj ga se boji.' },
  cup: { id: 'cup', name: 'Glineni ćup', icon: '🏺', cijena: 46, desc: 'Pečen na Vatrištu tragača.' },
  perje: { id: 'perje', name: 'Ukrasno perje', icon: '🪶', cijena: 34, desc: 'Ptice su ga same odbacile. Za šešire i pisanje.' },
};
export const ROBA_IDS = Object.keys(ROBA);
export const DOMA = Object.fromEntries(TRZNICE_IDS.flatMap((r) => TRZNICE[r].roba.map((id) => [id, r])));

export const KOLICA = { mjesta: [8, 12, 18, 26], cijene: [200, 450, 900] };

// Ugled na tržnici: trguj, cjenkaj se i nosi narudžbe
export const UGLED = [
  { od: 0, name: 'Prolaznik', popust: 0 },
  { od: 30, name: 'Poznanik', popust: 0.03 },
  { od: 80, name: 'Stalni kupac', popust: 0.06 },
  { od: 160, name: 'Prijatelj tržnice', popust: 0.09 },
  { od: 300, name: 'Počasni trgovac', popust: 0.12 },
];
export const POSEBNO_OD = 2; // indeks razine ugleda od koje se prodaje posebni predmet kraja

// ------------------------------------------------------------------ POSEBNI PREDMETI
export const TRZ_ITEMS = {
  collar_licitar: { id: 'collar_licitar', slot: 'collar', rarity: 'rare', name: 'Licitarska ogrlica', icon: '❤️', desc: 'Šarm +1. Kosti +8%, XP +5%. S Tržnice na Trgu.', attrs: { sarm: 1 }, stats: { bones: 1.08, xp: 1.05 }, price: 420 },
  vest_splavar: { id: 'vest_splavar', slot: 'vest', rarity: 'rare', name: 'Splavarski prsluk', icon: '🦺', desc: 'Izdržljivost +1. Plivanje +25%, +1 mjesto u torbi. S Polojske tržnice.', attrs: { izdrzljivost: 1 }, stats: { swim: 1.25, bag: 1 }, price: 440 },
  boots_kasac: { id: 'boots_kasac', slot: 'boots', rarity: 'rare', name: 'Kasačke čizmice', icon: '🐎', desc: 'Spretnost +1. Brzina +9%. S Rančerske tržnice.', attrs: { spretnost: 1 }, stats: { speed: 1.09 }, price: 480 },
  hat_berac: { id: 'hat_berac', slot: 'hat', rarity: 'rare', name: 'Beračeva kapa', icon: '🍇', desc: 'Njuh +1. Njuh +8%, kosti +6%. S Voćne tržnice.', attrs: { njuh: 1 }, stats: { sniff: 1.08, bones: 1.06 }, price: 440 },
  glasses_sokol: { id: 'glasses_sokol', slot: 'glasses', rarity: 'epic', name: 'Sokolove naočale', icon: '🦅', desc: 'Pamet +1. XP +8%, rupe s blagom vidiš izdaleka. Sa Šumske tržnice.', attrs: { pamet: 1 }, stats: { xp: 1.08 }, flags: ['dowsing'], price: 680 },
  vest_pahulja: { id: 'vest_pahulja', slot: 'vest', rarity: 'epic', name: 'Vuneni prsluk Pahulja', icon: '❄️', desc: 'Snaga +1, Izdržljivost +1. Skok +8%. Sa Zimske tržnice.', attrs: { snaga: 1, izdrzljivost: 1 }, stats: { jump: 1.08 }, price: 700 },
  charm_karavana: { id: 'charm_karavana', slot: 'charm', rarity: 'epic', name: 'Zvono karavane', icon: '🔔', desc: 'Snaga +1. Lavež +20%, kopanje brže. Od tragača iz Divljine.', attrs: { snaga: 1 }, stats: { bark: 1.2 }, flags: ['fastdig'], price: 680 },
  hat_sajam: { id: 'hat_sajam', slot: 'hat', rarity: 'epic', name: 'Sajamski šešir', icon: '🎪', desc: 'Šarm +2. Kosti +10%, XP +5%. Za psa koji je okupio Veliki sajam. Ne prodaje se u trgovini.', attrs: { sarm: 2 }, stats: { bones: 1.1, xp: 1.05 } },
};

// ------------------------------------------------------------------ TRGOVCI
const look = (shirt, pants, skin, hair, extra = {}) => ({ shirt, pants, skin, hair, ...extra });
const trgovac = (region, uloga, o) => {
  const t = TRZNICE[region];
  return { kind: 'human', region, ry: t.ry, ...uSvijet(t, RASPORED[uloga]), trznica: uloga, ...o };
};
export const TRZ_NPCS = [
  trgovac('brod', 'roba', {
    id: 'trz_manda', name: 'Kumica Manda', role: 'srce Tržnice na Trgu', emoji: '👩‍🌾', quest: 'trz_prvi',
    look: look(0xf2ede0, 0x7a2f3a, 0xe0b494, 0xd9d4cc, { scarf: 0xc4553f, apron: 0xf7f0e0 }),
    idle: ['Tko rano rani, taj bira najbolje srce.', 'Na placu se ne kupuje samo roba. Kupuje se i razgovor.', 'Prije nego kupiš, pomiriši. Ti to znaš bolje od svih!'],
    busy: ['Samo polako, tržnica nikamo ne bježi.'],
  }),
  trgovac('brod', 'zanat', {
    id: 'trz_franjo', name: 'Zlatar Franjo', role: 'dragulji i sitni alat', emoji: '💍',
    look: look(0x3a4f7a, 0x2f2f38, 0xd8a179, 0x3a2a1e, { apron: 0x6b5236 }),
    idle: ['Svaki dragulj je običan kamen koji je imao strpljenja.', 'Zlato se ne poznaje po sjaju, nego po zvuku.'],
  }),
  trgovac('poloj', 'roba', {
    id: 'trz_evica', name: 'Košaračica Evica', role: 'riba i košare', emoji: '🧺', quest: 'trz_kosare',
    look: look(0x3f7fb0, 0x5a4a32, 0xe7bb91, 0x8a5a2a, { hat: 0xe3c77a }),
    idle: ['Pruće se plete dok je mokro. Kao i prijateljstva.', 'Sava donese, Evica proda.'],
    busy: ['Košare nisu mogle same otići. Košare nemaju noge!'],
  }),
  trgovac('poloj', 'zanat', {
    id: 'trz_blaz', name: 'Stolar Blaž', role: 'drvo i alat', emoji: '🪚',
    look: look(0x8a6a3a, 0x3f4a3a, 0xd9a97e, 0x4a3424, { apron: 0x9a7248 }),
    idle: ['Dvaput mjeri, jednom reži. A štap baci samo jednom, jer će se pas vratiti.', 'Vrba je mekana, hrast je tvrdoglav.'],
  }),
  trgovac('ramarin', 'roba', {
    id: 'trz_pavo', name: 'Sirar Pavo', role: 'sir i uzde', emoji: '🧀', quest: 'trz_sir',
    look: look(0xf0e6d2, 0x5a3f2a, 0xd8a179, 0xc98a4a, { hat: 0xf2f2f2, apron: 0xe3c77a }),
    idle: ['Sir mora odležati. I ja isto, poslije ručka.', 'Koze daju mlijeko, ja dajem strpljenje.'],
    busy: ['Sir na suncu nije sir, nego juha!'],
  }),
  trgovac('ramarin', 'zanat', {
    id: 'trz_kaja', name: 'Sedlarica Kaja', role: 'koža i oprema', emoji: '🐎',
    look: look(0xa85a32, 0x3a3028, 0xe0b48c, 0x2a1e18, { scarf: 0xe3c77a }),
    idle: ['Dobra uzda se ne osjeti. Kao ni dobar savjet.', 'Koža pamti svaku kišu.'],
  }),
  trgovac('vinogorje', 'roba', {
    id: 'trz_ljubica', name: 'Voćarka Ljubica', role: 'sok i orasi', emoji: '🍇', quest: 'trz_srca',
    look: look(0x7a4a9a, 0x4a5a3a, 0xe7bb91, 0x6b3f22, { hat: 0xe3c77a }),
    idle: ['Grožđe voli sunce, a ja volim hlad.', 'Najslađi grozd je uvijek onaj najviši.'],
    busy: ['Berači čekaju, ali berači znaju čekati.'],
  }),
  trgovac('vinogorje', 'zanat', {
    id: 'trz_adam', name: 'Bačvar Adam', role: 'bačve i okovi', emoji: '🛢️', quest: 'trz_bacve',
    look: look(0x6b5236, 0x3a3428, 0xc99064, 0x9c9c9c, { apron: 0x4a3a2a }),
    idle: ['Bačva bez obruča je samo hrpa dasaka.', 'Kucni po bačvi i reći će ti je li puna.'],
    busy: ['Jesi li {izračunao|izračunala}? Ja bez prstiju ne znam ni do deset.'],
  }),
  trgovac('dilj', 'roba', {
    id: 'trz_dunja', name: 'Travarka Dunja', role: 'čajevi i gljive', emoji: '🌿', quest: 'trz_caj',
    look: look(0x5f8f3c, 0x5a4a32, 0xe0b48c, 0x8a3f22, { scarf: 0xe8d9a0 }),
    idle: ['Za svaku boljku raste neka travka. Treba je samo znati nanjušiti.', 'U šumi se šapće. Biljke dobro čuju.'],
    busy: ['Čaj bez pravih trava samo je topla voda.'],
  }),
  trgovac('dilj', 'zanat', {
    id: 'trz_matko', name: 'Rezbar Matko', role: 'drvene figurice i alat', emoji: '🪵',
    look: look(0xb08a5a, 0x3f4a3a, 0xd8a179, 0x3a2a1e, { hat: 0x4f7a3a }),
    idle: ['Pas je već u drvu. Ja samo maknem ono što nije pas.', 'Suha grana, oštar nož, puno vremena.'],
  }),
  trgovac('papuk', 'roba', {
    id: 'trz_nevenka', name: 'Pletilja Nevenka', role: 'šalovi i sirup', emoji: '🧶', quest: 'trz_klupko',
    look: look(0xc0392b, 0x2f4f6a, 0xf0c8a0, 0xd9d4cc, { hat: 0xf2f6fa, scarf: 0x2f6f9a }),
    idle: ['Jedno lijevo, jedno desno, jedno preko. I čaj.', 'Snijeg je samo vuna koju je nebo zaboravilo isplesti.'],
    busy: ['Klupko se kotrlja nizbrdo. Klupka uvijek idu nizbrdo.'],
  }),
  trgovac('papuk', 'zanat', {
    id: 'trz_vjeko', name: 'Kovač Vjeko', role: 'okovi i kristali', emoji: '⚒️',
    look: look(0x3a3f4a, 0x26262c, 0xd9a98a, 0x2a1e18, { apron: 0x5a3a22, hat: 0x2f2f38 }),
    idle: ['Vatra na snijegu. Najljepši posao na svijetu.', 'Hladno željezo ne sluša. Vruće sluša.'],
  }),
  trgovac('divljina', 'roba', {
    id: 'trz_iskra', name: 'Trgovka Iskra', role: 'vodi karavanu', emoji: '🐫', quest: 'trz_karavana',
    look: look(0xb0502f, 0x5a4a32, 0xc68a5a, 0x1e1612, { scarf: 0xe3b84a, hat: 0x8a6a3a }),
    idle: ['Karavana spava pod drugim zvijezdama svake noći.', 'Najteži teret je prazna kola.'],
    busy: ['Sjene vole sve što se sjaji. I sve što ne čuvaš.'],
  }),
  trgovac('divljina', 'zanat', {
    id: 'trz_gaspar', name: 'Lončar Gašpar', role: 'glina i alat tragača', emoji: '🏺',
    look: look(0x5f7a4a, 0x4a3a2a, 0xd9a97e, 0x8a8580, { apron: 0x9a6b4a }),
    idle: ['Glina pamti prste. Pogledaj, ovdje je i jedna šapa.', 'Ćup koji zvoni je dobar ćup.'],
  }),
];

// ------------------------------------------------------------------ QUESTOVI
// Novi tipovi koraka (koraci.js):
//  izbor   — odluka u razgovoru: opcije s posljedicama (setFlag, nagrada) ili jedna točna (tocno)
//  donesi  — lik traži robu, materijal ili poslastice koje pas stvarno ima (treba)
//  dostava — uzmi paket (od) i stigni do cilja (do) prije isteka vremena
export const TRZ_QUESTS = [
  {
    id: 'trz_prvi', region: 'brod', title: 'Prvi dan na tržnici', giver: 'trz_manda',
    text: 'Kumica Manda te uči trgovati: upoznaj zlatara, nešto kupi i pročitaj ploču s narudžbama.',
    intro: [
      'Gle ti te njuške! {Došao|Došla} si pogledati Tržnicu na Trgu? Ja sam Manda, ovdje prodajem otkad je Trg bio blato.',
      'Svaki kraj ima svoju tržnicu i svoju robu. Kod nas su srca i zlatovez jeftini, a drugdje ih plaćaju puno više.',
      'Naučit ću te trgovati. Prvo pozdravi zlatara Franju, dva koraka od mene.',
    ],
    steps: [
      { type: 'talk', title: 'Pozdravi zlatara Franju', npc: 'trz_franjo', option: 'Hvala, Franjo', daj: { bones: 40 },
        how: 'Franjo stoji kod istog reda štandova, pokraj Mande. Priđi mu i pritisni [E].',
        lines: ['Manda te šalje? Onda si u dobrim rukama. Ja prodajem materijal, dragulje i opremu, i svaki dan imam nešto drugo.', 'Evo ti 40 kostiju za prvu kupnju. I zapamti: kod svakog trgovca smiješ se jednom na dan cjenkati!'] },
      { type: 'flag', title: 'Kupi bilo što na tržnici', flag: 'trz_kupnja', region: 'brod', ...uSvijet(TRZNICE.brod, RASPORED.roba),
        how: 'Razgovaraj s Mandom ili Franjom ([E]), i kupi nešto što ti se sviđa. Najjeftinije je licitarsko srce: piše pod „Roba”.' },
      { type: 'flag', title: 'Pročitaj ploču s narudžbama', flag: 'trz_ploca', region: 'brod', ...uSvijet(TRZNICE.brod, { x: RASPORED.ploca.x, z: RASPORED.ploca.z + 1.2 }),
        how: 'Drvena ploča s papirićima stoji na kraju reda štandova. Priđi i pritisni [E]. Tamo piše tko danas što treba.' },
      { type: 'talk', title: 'Javi se kumici Mandi', npc: 'trz_manda' },
    ],
    thanks: ['Kupuješ kao da si se na placu {rodio|rodila}!', 'Sad znaš sve: kupi gdje je jeftino, prodaj gdje traže, a narudžbe nosi redom. Što te više trgovaca poznaje, to su ti cijene bolje.'],
    reward: { bones: 90, xp: 80, roba: { licitar: 2 } },
    done: 'Tvoja kolica su spremna. Tržnice ima u sedam krajeva!',
  },
  {
    id: 'trz_srca', region: 'vinogorje', title: 'Srce putuje', giver: 'trz_ljubica',
    require: { quest: 'trz_prvi' },
    lockedLines: ['Još ne znaš trgovati? Kumica Manda na Trgu u Brodu nauči svakoga. Reci joj da te Ljubica pozdravlja.'],
    text: 'Ljubica za berače treba dva licitarska srca iz Broda. Kupi ih kod kumice Mande i donesi.',
    intro: [
      'Berba je gotova i želim beračima dati nešto lijepo. Ne kosti, ne sok, nego srce. Pravo licitarsko!',
      'Peku se samo u Brodu, a prodaje ih kumica Manda na Trgu. Ako već imaš dva u kolicima, još bolje.',
    ],
    steps: [
      { type: 'donesi', title: 'Donesi Ljubici 2 licitarska srca', npc: 'trz_ljubica', izvor: 'trz_manda', treba: [{ kind: 'roba', id: 'licitar', n: 2 }],
        how: 'Srca kupuješ kod kumice Mande na Trgu u Brodu (karta te odveze za tren). Kad ih imaš u kolicima, vrati se Ljubici i pritisni [E].',
        lines: ['Dva srca, i ni jedno napuklo! Mirišu na med i papar.'] },
      { type: 'izbor', title: 'Pomozi Ljubici odlučiti', npc: 'trz_ljubica',
        how: 'Razgovaraj s Ljubicom ([E]) i odaberi kome ide drugo srce. Nema krivog odgovora, ali Ljubica će zapamtiti.',
        lines: ['Jedno srce ide najboljoj beračici. A drugo? Mogu ga dati Dragici, kojoj su kokoši pojele cvijeće. Ili traktoristu Đuri, koji sve nas vozi.', 'Što bi {napravio|napravila} ti?'],
        opcije: [
          { label: 'Daj ga Dragici', setFlag: 'izb_srce_dragica', odgovor: ['Tako je. Tko tuguje, tome srce prvo treba.'], nagrada: { ugled: { vinogorje: 15 }, treat: 'medenjak', qty: 1 } },
          { label: 'Daj ga Đuri', setFlag: 'izb_srce_duro', odgovor: ['Đuro nikad ništa ne traži, pa svi zaborave pitati. Dobro si se {sjetio|sjetila}!'], nagrada: { ugled: { vinogorje: 15 }, bones: 40 } },
        ] },
    ],
    reward: { bones: 180, xp: 150, ugled: { vinogorje: 20, brod: 10 } },
    done: 'Srce iz Broda stiglo je u vinograd. Tako trguju pravi trgovci: donesu ono što fali.',
  },
  {
    id: 'trz_kosare', region: 'poloj', title: 'Tko je odnio košare?', giver: 'trz_evica',
    text: 'Evici su preko noći nestale tri košare. Nađi tragove, ispitaj susjede i zaključi tko ih je odnio.',
    intro: [
      'Jutros dođem na štand, a triju košara nema! Nove novcate, od najboljeg pruća.',
      'Ne želim nikoga optužiti bez dokaza. Trebam detektiva s nosom, a ti ga imaš na pravom mjestu.',
      'Prvo pronjuši oko štandova. Lopov uvijek nešto ostavi.',
    ],
    steps: [
      { type: 'hiddenSpots', title: 'Nađi tragove oko tržnice', count: 3,
        how: 'Tragovi se ne vide okom. Pritisni [F] da njuškaš, pa kod svakog plavog kruga pritisni [E].',
        spots: [{ x: -40, z: 57, label: 'bijelo perce' }, { x: -24, z: 58.5, label: 'mokar trag s plivaćom kožicom' }, { x: -44, z: 48, label: 'mrvice kukuruza' }] },
      { type: 'talkMany', title: 'Ispitaj susjede', targets: ['roko', 'petar', 'baka_jelka'], count: 3, option: 'Zapiši u bilježnicu',
        how: 'Pitaj ribara Roku na molu, Petra kod igrališta i baku Jelku u selu. Pažljivo slušaj: jedan od njih zna više nego što misli.',
        lines: {
          roko: ['Košare? Ja sam cijelu noć bio na splavu. Čuo sam samo „kva-kva” i pljuskanje, i to s kopna!', 'Moje čizme ostavljaju veliki trag, s petom. Pogledaj sam.'],
          petar: ['Nisam ja! Ja sam jučer tražio zmaja, i imam blato do koljena. Moje tenisice imaju zvjezdice na potplatu.', 'Ali vidio sam da netko mali vuče nešto po travi. Gegalo se lijevo, desno, lijevo, desno.'],
          baka_jelka: ['Košare? Ne, dušo... A čuj, moje patkice su jučer cijeli dan skupljale slamu. Kao da nešto spremaju.', 'Dala sam im kukuruza i nisam ih vidjela od večeri.'],
        } },
      { type: 'izbor', title: 'Reci Evici tko je odnio košare', npc: 'trz_evica',
        how: 'Sjeti se tragova: bijelo perce, mokar trag s plivaćom kožicom i mrvice kukuruza. Tko ima sve to? Razgovaraj s Evicom ([E]).',
        lines: ['Dakle, detektive? Perce, mokri tragovi i kukuruz. Tko mi je odnio košare?'],
        opcije: [
          { label: 'Ribar Roko', krivo: 'Roko nosi velike čizme s petom, a ti si {našao|našla} trag s plivaćom kožicom. Razmisli još jednom.' },
          { label: 'Patkice bake Jelke', tocno: true, odgovor: ['Patkice! Perje, plivaća kožica, kukuruz... pa naravno!', 'Sigurno im trebaju za gnijezda. Hajde, pogledaj uz vodu, tamo se gnijezde. Košare s jajima ostavi, a prazne mi donesi.'] },
          { label: 'Petar', krivo: 'Petar ima tenisice sa zvjezdicama, i ne ostavlja perje za sobom. Razmisli još jednom.' },
        ] },
      { type: 'spots', title: 'Nađi košare kod patkica', count: 3,
        how: 'Patkice se gnijezde uz obalu, južno od tržnice. Idi do žutih krugova i pritisni [E].',
        spots: [{ x: -46, z: 66, label: 'prazna košara' }, { x: -34, z: 67, label: 'prazna košara' }, { x: -22, z: 67, label: 'košara s tri jaja' }] },
      { type: 'izbor', title: 'Odlučite što s košarom s jajima', npc: 'trz_evica',
        how: 'Vrati se Evici i pritisni [E]. Jedna košara je već gnijezdo. Odluči što će biti s njom.',
        lines: ['Dvije prazne su tu. A treća... u njoj su tri jaja? Joj. To je sad gnijezdo.', 'Ta košara mi je bila najljepša. Što da radimo?'],
        opcije: [
          { label: 'Neka ostane patkicama', setFlag: 'izb_gnijezdo', odgovor: ['Imaš pravo. Isplest ću drugu, a one neka imaju najljepše gnijezdo na Savi.', 'Kad se izlegu, prvo ću pače nazvati po tebi.'], nagrada: { ugled: { poloj: 25 } } },
          { label: 'Zamijeni je starom košarom', setFlag: 'izb_zamjena', odgovor: ['Pametno! Stara je mekša, a patkama je svejedno. Ti bi {bio dobar trgovac|bila dobra trgovkinja}.', 'Pažljivo ćemo prebaciti jaja, sa slamom. Evo, i tebi nešto za ideju.'], nagrada: { bones: 60, ugled: { poloj: 10 } } },
        ] },
    ],
    reward: { bones: 280, xp: 240, roba: { kosara: 1 }, ugled: { poloj: 20 } },
    done: 'Slučaj riješen: krive su patkice, ali s dobrim razlogom.',
  },
  {
    id: 'trz_sir', region: 'ramarin', title: 'Sir na suncu', giver: 'trz_pavo',
    text: 'Pavi se pokvario hladnjak. Dostavi sir prije nego što se otopi, prvo staji, pa pilotu.',
    intro: [
      'Katastrofa! Hladnjak mi je stao, a sunce peče. Kozji sir na suncu ne izdrži ni pola minute!',
      'Rea u staji i pilot Luka kod hangara već su platili. Ako im ga odneseš dovoljno brzo, spasit ćeš i mene i sir!',
      'Uzmi paket kraj štanda i trči. Sat kreće čim ga uzmeš u zube.',
    ],
    steps: [
      { type: 'dostava', title: 'Odnesi sir Rei u staju', label: 'hladan sir', icon: '🧀', od: { x: -14, z: 29.5 }, do: { x: -20.5, z: -38.5 }, r: 3, vrijeme: 25,
        propalo: 'Sir se otopio!', how: 'Uzmi paket kraj Pavina štanda ([E]) i trči ([Shift]) do zelenog svjetla kod Ree prije nego vrijeme istekne. Ako ne stigneš, uzmi novi.' },
      { type: 'dostava', title: 'Odnesi sir pilotu Luki', label: 'hladan sir', icon: '🧀', od: { x: -11.8, z: 29.5 }, do: { x: 59, z: 54.5 }, r: 3, vrijeme: 21,
        propalo: 'Sir se otopio!', how: 'Vrati se po drugi paket ([E]), pa trči na istok prema hangaru. Prečac uz jezero je kraći od ceste.' },
      { type: 'izbor', title: 'Podijeli zadnji sir', npc: 'trz_pavo',
        how: 'Vrati se Pavi ([E]) i odluči tko dobiva zadnji komad.',
        lines: ['Oboje su javili: sir hladan, dostava odlična! Ostao mi je jedan komad koji neću stići prodati.', 'Tko da ga dobije?'],
        opcije: [
          { label: 'Pošaljimo ga azilu u Brod', setFlag: 'izb_sir_azil', odgovor: ['Azilu? Lijepo. Luka leti u Brod popodne, ide s njim. Vesna će se razveseliti.'], nagrada: { ugled: { ramarin: 15, brod: 15 } } },
          { label: 'Podijelimo ga nas dvoje', setFlag: 'izb_sir_piknik', odgovor: ['Ha! Znao sam da si moj tip. Sjedi, ti koricu, ja sredinu.'], nagrada: { ugled: { ramarin: 15 }, treat: 'suseno', qty: 2 } },
        ] },
    ],
    reward: { bones: 280, xp: 240, roba: { sir: 1 }, ugled: { ramarin: 20 } },
    done: 'Ni jedan sir nije stigao topao. Najbrža dostava na Ramarinu ima četiri noge.',
  },
  {
    id: 'trz_bacve', region: 'vinogorje', title: 'Vaga ne laže', giver: 'trz_adam',
    require: { quest: 'trz_srca' },
    lockedLines: ['Ljubica kaže da joj trebaš prije mene. Dame imaju prednost, i bačve to znaju.'],
    text: 'Bačvaru Adamu su se pomiješale bačve. Riješi tri računa i složi bačve od najmanje do najveće.',
    intro: [
      'Vaga mi radi, ali glava ne! Netko mi je pomiješao bačve i cedulje.',
      'Pomozi mi s tri računa, a onda dotakni bačve redom, od najmanje do najveće. Pameti imaš, vidim po ušima.',
    ],
    steps: [
      { type: 'riddle', title: 'Riješi Adamove račune', count: 3, riddles: [
        { q: 'Velika bačva ima 12 litara, mala 4. Koliko malih stane u veliku?', options: ['3', '4', '8'], answer: 0, hint: 'Zbrajaj četvorke dok ne dođeš do 12: 4, pa 8, pa…' },
        { q: 'Prodajem sok po 5 kostiju. Kupac mi da 20 kostiju za 3 soka. Koliko mu vraćam?', options: ['5', '10', '15'], answer: 0, hint: 'Tri soka koštaju 5 + 5 + 5.' },
        { q: 'Na vagi su dva jednaka grozda i uteg od 1 kg, a s druge strane 5 kg. Koliko teži jedan grozd?', options: ['2 kg', '3 kg', '4 kg'], answer: 0, hint: 'Prvo makni uteg s obje strane, pa podijeli na dva grozda.' },
      ] },
      { type: 'spots', title: 'Dotakni bačve od najmanje do najveće', count: 4, ordered: true,
        how: 'Na oznakama piše koliko litara ima koja bačva. Kreni od najmanje: 5, pa 10, pa 25, pa 50 litara ([E]). Krivi red vraća na početak.',
        spots: [{ x: -11.5, z: 45, label: 'bačva 5 litara' }, { x: -26, z: 48, label: 'bačva 10 litara' }, { x: -14.5, z: 48.5, label: 'bačva 25 litara' }, { x: -20, z: 46.5, label: 'bačva 50 litara' }] },
      { type: 'izbor', title: 'Savjetuj Adama', npc: 'trz_adam',
        how: 'Razgovaraj s Adamom ([E]) i reci mu što misliš.',
        lines: ['Sve se slaže! Ali gledaj: ova vaga pokazuje malo previše. Kupci mi već mjesecima plaćaju kost više nego što trebaju.', 'Nitko nije primijetio. Što da radim?'],
        opcije: [
          { label: 'Popravi vagu i reci svima', setFlag: 'izb_vaga_postena', odgovor: ['Imaš pravo. Poštenje je teško kao puna bačva, ali se poslije lakše spava.', 'Napisat ću cedulju: „Vaga popravljena, tko je preplatio dobiva sok!”'], nagrada: { xp: 60, ugled: { vinogorje: 25 } } },
          { label: 'Popravi vagu, ali šuti', setFlag: 'izb_vaga_tiho', odgovor: ['Hm. Popravit ću je, to svakako. A ostalo... još ću razmisliti.', 'Znaš što? Ti si pas, a gledaš me kao moja baka.'], nagrada: { bones: 30, ugled: { vinogorje: 5 } } },
        ] },
    ],
    reward: { bones: 240, xp: 260, ugled: { vinogorje: 20 } },
    done: 'Bačve stoje u redu, a vaga opet govori istinu.',
  },
  {
    id: 'trz_caj', region: 'dilj', title: 'Čaj za lugara', giver: 'trz_dunja',
    text: 'Lugar Stanko kašlje. Nanjuši trave, složi pravi čaj i odnesi ga dok je vruć.',
    intro: [
      'Psst, čuješ li? To lugar Stanko kašlje, čak iz lugarnice. Cijela šuma ga čuje, a on neće reći da je bolestan.',
      'Nanjuši mi četiri trave oko doma. Onda ćemo zajedno skuhati čaj.',
    ],
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši četiri trave', count: 4,
        how: 'Trave rastu oko planinarskog doma. Pritisni [F] pa kod plavih krugova pritisni [E]. Zapamti što za koju piše!',
        spots: [{ x: -24, z: 36, label: 'lipov cvijet (za kašalj)' }, { x: 6, z: 38, label: 'metvica (za trbuh)' }, { x: 9, z: 12, label: 'kamilica (za san)' }, { x: -30, z: 12, label: 'šipak (za snagu)' }] },
      { type: 'izbor', title: 'Odaberi travu za Stankov kašalj', npc: 'trz_dunja',
        how: 'Na svakoj travi je pisalo čemu služi. Razgovaraj s Dunjom ([E]) i odaberi onu za kašalj.',
        lines: ['Lipa, metvica, kamilica i šipak. Sve si {našao|našla}! Voda već ključa.', 'Stanko kašlje. Koju travu stavljamo u čaj?'],
        opcije: [
          { label: 'Kamilicu', krivo: 'Od kamilice bi zaspao nasred šume! Ona je za san. Sjeti se koja je bila za kašalj.' },
          { label: 'Lipov cvijet', tocno: true, odgovor: ['Lipa! Točno. I žlica meda, da ne gunđa.', 'Čaj pomaže samo dok je vruć. Lonac je kraj štanda, a Stanko je u lugarnici na zapadu. Trči!'] },
          { label: 'Metvicu', krivo: 'Metvica je dobra za trbuh, a Stanka boli grlo. Sjeti se koja je bila za kašalj.' },
        ] },
      { type: 'dostava', title: 'Odnesi vrući čaj lugaru Stanku', label: 'lonac vrućeg čaja', icon: '🍵', od: { x: -9.5, z: 17 }, do: { x: -90, z: -1 }, r: 3.2, vrijeme: 24,
        propalo: 'Čaj se ohladio!', how: 'Uzmi lonac kraj Dunjina štanda ([E]) i trči ([Shift]) stazom na zapad do lugarnice. Putokaz pokazuje smjer, a [F] vodi najkraćim putem.' },
      { type: 'talk', title: 'Daj Stanku čaj', npc: 'dilj_stanko', option: 'Ozdravi, Stanko',
        how: 'Stanko stoji pred lugarnicom. Pritisni [E].',
        lines: ['Ja ne kašljem. To je bio... jelen. *kašlj* Dobro, možda nije bio jelen.', 'Mmm, lipa. Reci Dunji hvala. I nemoj reći nikome da sam popio sve do dna.'] },
      { type: 'talk', title: 'Javi se Dunji', npc: 'trz_dunja' },
    ],
    thanks: ['Šuma je tiha. Ni jednog kašlja! Čula sam čak i djetlića.', 'Imaš nos travara i noge srne. Uzmi čaj za put.'],
    reward: { bones: 300, xp: 260, roba: { caj: 2 }, ugled: { dilj: 25 } },
    done: 'Lugar Stanko više ne kašlje. Službeno, nikad nije ni kašljao.',
  },
  {
    id: 'trz_klupko', region: 'papuk', title: 'Odbjeglo klupko', giver: 'trz_nevenka',
    text: 'Nevenki je klupko odletjelo niz dolinu. Prati nit, donesi joj još vlakana i odaberi uzorak za šal.',
    intro: [
      'Moje klupko! Vjetar mi ga je istrgnuo iz ruku i otkotrljalo se niz dolinu.',
      'Nit se odmotala putem, crvena po bijelom snijegu. Prati je i naći ćeš ga!',
    ],
    steps: [
      { type: 'trail', title: 'Prati crvenu nit po snijegu', label: 'crvena nit', count: 6,
        how: 'Svjetleći tragovi pokazuju kuda je prošlo klupko. Hodaj od jednog do drugog.',
        points: [{ x: -17, z: 110 }, { x: -9, z: 109 }, { x: -1, z: 108 }, { x: 7, z: 107.5 }, { x: 13, z: 106 }, { x: 18, z: 103 }] },
      { type: 'spots', title: 'Uzmi klupko', count: 1, spots: [{ x: 20.5, z: 101.5, label: 'crveno klupko' }],
        how: 'Klupko se zaustavilo na kraju niti. Pritisni [E] kod žutog kruga.' },
      { type: 'donesi', title: 'Donesi Nevenki klupko i 3 vlakna', npc: 'trz_nevenka', izvor: 'trz_vjeko', treba: [{ kind: 'mat', id: 'vlakna', n: 3 }],
        how: 'Vlakna 🧶 dobiješ kopanjem i rastavljanjem opreme u radionici (J), a prodaju ih i na tržnicama. Kad ih imaš, razgovaraj s Nevenkom ([E]).',
        lines: ['Klupko i još vlakana! Sad imam dovoljno za najdulji šal na Papuku.'] },
      { type: 'izbor', title: 'Odaberi uzorak za šal', npc: 'trz_nevenka',
        how: 'Razgovaraj s Nevenkom ([E]) i odaberi uzorak. Svaki je dobar.',
        lines: ['Šal ide spasiteljima na stazi. Koji uzorak da ispletem?'],
        opcije: [
          { label: 'Pahulje', setFlag: 'izb_sal_pahulje', odgovor: ['Pahulje, dakle. Svaka je drugačija, kao i svaki pas.'], nagrada: { ugled: { papuk: 20 }, roba: { sal: 1 } } },
          { label: 'Šapice', setFlag: 'izb_sal_sapice', odgovor: ['Šapice! Stavi svoju ovdje na papir, da uzmem mjeru. Tako, savršeno.'], nagrada: { ugled: { papuk: 20 }, roba: { sal: 1 } } },
        ] },
    ],
    reward: { bones: 300, xp: 270, ugled: { papuk: 20 } },
    done: 'Spasitelji na Papuku nose novi šal. Vidi se sa žičare!',
  },
  {
    id: 'trz_karavana', region: 'divljina', title: 'Karavana i sjene', giver: 'trz_iskra',
    text: 'Sjene su rastjerale Iskrinu karavanu. Otjeraj ih lavežom i skupi razbacani teret.',
    intro: [
      '{Došao|Došla} si u pravi čas! Noćas su nam sjene prevrnule kola. Teret je razbacan po cijelom dolu.',
      'Tri sjene još vrebaju oko ceste. Zalaj na njih, a onda mi pomozi skupiti ćupove. Pazi, krhki su!',
    ],
    steps: [
      { type: 'bark', title: 'Otjeraj tri sjene', count: 3, how: 'Sjene su tamni likovi s ljubičastim sjajem oko Vatrišta. Priđi im i zalaj ([B]).',
        targets: [{ x: 18, z: -6 }, { x: 4, z: -14 }, { x: -11, z: 17 }] },
      { type: 'spots', title: 'Skupi razbacani teret', count: 4, how: 'Ćupovi leže u travi sjeverno od Vatrišta. Idi do žutih krugova i pritisni [E].',
        spots: [{ x: 5, z: -26, label: 'glineni ćup' }, { x: -18, z: -18, label: 'svežanj perja' }, { x: 14, z: -22, label: 'glineni ćup' }, { x: 26, z: -12, label: 'vreća gline' }] },
      { type: 'izbor', title: 'Odlučite kuda karavana ide dalje', npc: 'trz_iskra',
        how: 'Razgovaraj s Iskrom ([E]) i odaberi put.',
        lines: ['Sve je na broju! Ali sjene će se vratiti. Kamo da krenemo kad svane?'],
        opcije: [
          { label: 'Kroz šumu, tiho', setFlag: 'izb_put_suma', odgovor: ['Tiho i u hladu. Omotat ćemo zvona krpom, pa nas sjene neće ni čuti.'], nagrada: { ugled: { divljina: 20 }, roba: { perje: 1 } } },
          { label: 'Otvorenom livadom, sa zvonima', setFlag: 'izb_put_livada', odgovor: ['Neka nas svi čuju! Tko pjeva, taj se ne boji. Sviđa mi se kako razmišljaš.'], nagrada: { ugled: { divljina: 20 }, roba: { cup: 1 } } },
        ] },
    ],
    reward: { bones: 240, xp: 220, ugled: { divljina: 20 } },
    done: 'Karavana je opet na kotačima, a sjene su otišle bez plijena.',
  },
  {
    id: 'trz_sajam', region: 'brod', title: 'Veliki sajam na Savi', giver: 'trz_manda',
    require: { allQuests: ['trz_prvi', 'trz_srca', 'trz_kosare', 'trz_sir'], level: 6 },
    lockedLines: ['Sanjam ja o Velikom sajmu, sa svim trgovcima na jednom mjestu! Ali za to te moraju poznavati i drugi.', 'Pomozi Ljubici u Vinogorju, Evici na Poloju i Pavi na Ramarinu, i budi barem razina 6. Onda pričamo.'],
    text: 'Pozovi trgovce iz drugih krajeva, ukrasi Trg i otvori najveći sajam koji je Brod vidio.',
    intro: [
      'Zadnji Veliki sajam bio je kad sam ja bila djevojčica. Trgovci iz svih krajeva, svjetla do Save...',
      'Tebe sad svi poznaju. Kad ih ti pozoveš, doći će! Pozovi Evicu s Poloja, Pavu s Ramarina i Ljubicu iz Vinogorja.',
    ],
    steps: [
      { type: 'talk', title: 'Pozovi Evicu s Poloja', npc: 'trz_evica', option: 'Vidimo se na sajmu', lines: ['Sajam? U Brodu? Kapetan Šime mi duguje jednu vožnju. Pakiram košare!'] },
      { type: 'talk', title: 'Pozovi Pavu s Ramarina', npc: 'trz_pavo', option: 'Vidimo se na sajmu', lines: ['Dolazim! I ovaj put nosim hladnjak koji radi. Dva, za svaki slučaj.'] },
      { type: 'talk', title: 'Pozovi Ljubicu iz Vinogorja', npc: 'trz_ljubica', option: 'Vidimo se na sajmu', lines: ['Đuro već pali traktor! Nosimo sok za cijeli Brod.'] },
      { type: 'spots', title: 'Objesi lampione oko Trga', count: 5, how: 'Vrati se u Brod. Idi do žutih krugova oko Trga i kod svakoga pritisni [E] da objesiš lampion.',
        spots: [{ x: -18.7, z: 30.2, label: 'lampion' }, { x: -21, z: 9, label: 'lampion' }, { x: 21, z: 8, label: 'lampion' }, { x: 20.5, z: 31.2, label: 'lampion' }, { x: 2, z: 36, label: 'lampion' }], ostaje: 'upaljen lampion' },
      { type: 'izbor', title: 'Odaberi čime sajam počinje', npc: 'trz_manda', how: 'Razgovaraj s Mandom ([E]) i odaberi kako će sajam početi. Tvoj izbor ostaje!',
        lines: ['Trg izgleda kao u snu! Još samo jedno: čime otvaramo sajam?'],
        opcije: [
          { label: 'Glazbom i kolom', setFlag: 'izb_sajam_glazba', odgovor: ['Tambure! Djed Luka će zaplesati, a svi će se praviti da to nije prvi put.'], nagrada: { xp: 80 } },
          { label: 'Igrama za djecu i pse', setFlag: 'izb_sajam_igre', odgovor: ['Utrke, štapići i smijeh! Ivo će to voditi, on ionako ne zna stajati na mjestu.'], nagrada: { treat: 'zvjezdica', qty: 2 } },
          { label: 'Velikom tortom', setFlag: 'izb_sajam_torta', odgovor: ['Kad Stjepan čuje za tortu od tri kata, neće spavati tri dana. Savršeno.'], nagrada: { treat: 'buhtla', qty: 3 } },
        ] },
      { type: 'dostava', title: 'Dovezi Stjepanovu tortu na Trg', label: 'sajamska torta', icon: '🎂', od: { x: 30, z: -7 }, do: { x: -2, z: 22.5 }, r: 2.8, vrijeme: 12,
        propalo: 'Krema se otopila!', how: 'Bez torte nema sajma. Uzmi je kod Stjepanove pekare na Korzu ([E]) i dotrči ([Shift]) na tržnicu prije nego se krema otopi.' },
      { type: 'talk', title: 'Otvori sajam s Mandom', npc: 'trz_manda', option: 'Neka sajam počne!', setFlag: 'trz_sajam_otvoren' },
    ],
    thanks: ['Pogledaj ovo... Evica, Pavo, Ljubica, cijeli Brod! Nisam mislila da ću ovo opet vidjeti.', 'Uzmi sajamski šešir. Nosio ga je moj djed kad je otvarao zadnji sajam. Od danas je tvoj.', 'I zapamti: sajam nisu štandovi. Sajam su ljudi koji dođu kad ih pozoveš.'],
    reward: { bones: 600, xp: 520, skillPoint: 1, item: 'hat_sajam', ugled: { brod: 40, poloj: 20, ramarin: 20, vinogorje: 20 } },
    done: 'Veliki sajam na Savi je otvoren! Trg svijetli svake večeri, a sve tržnice znaju tvoje ime.',
  },
];

export const TRZ_ACHIEVEMENTS = [
  { id: 'trz_trgovac', icon: '⚖️', name: 'Šapa trgovac', desc: 'Prodaj 20 komada robe na tržnicama.' },
  { id: 'trz_cjenkar', icon: '🤝', name: 'Majstor cjenkanja', desc: 'Pogodi zlatno polje u cjenkanju.' },
  { id: 'trz_dostavljac', icon: '📋', name: 'Uvijek na vrijeme', desc: 'Ispuni 15 narudžbi s ploča.' },
  { id: 'trz_svi', icon: '🧭', name: 'Putujući trgovac', desc: 'Trguj na svih sedam tržnica.' },
  { id: 'trz_pocasni', icon: '🎖️', name: 'Počasni trgovac', desc: 'Dođi do najvišeg ugleda na jednoj tržnici.' },
  { id: 'trz_sajam', icon: '🎪', name: 'Otvaratelj sajma', desc: 'Otvori Veliki sajam na Savi.' },
];

export const TRZ_FAST_TRAVEL = TRZNICE_IDS.map((r) => ({
  id: `trz_${r}`, region: r, name: TRZNICE[r].name, icon: '🧺', ...uSvijet(TRZNICE[r], RASPORED.dolazak), ry: TRZNICE[r].ry + Math.PI,
  zone: { brod: 'trg', poloj: 'poloj_selo', ramarin: 'ramarin_restoran', vinogorje: 'vino_ulaz', dilj: 'dilj_dom', papuk: 'papuk_dolazak', divljina: 'dv_vatriste' }[r],
}));
