// Divljina: raspored velikog svijeta (1600 × 1600 m). Samo podaci, bez Three.js i bez uvoza,
// pa ga smiju koristiti teren, svijet, sadržaj, tamnice, napadači, izrada i testovi.
// Stara Divljina (kvadrat od -200 do 200) ostaje točno gdje je bila: parcele 1–24, Vatrište, mlin…
// Oko nje je osam novih krajeva, a istočno od njih Sportski svijet. -z je sjever, +x istok.

export const SVIJET = 1600; // stranica prvotnog kvadrata u metrima (i visina cijelog svijeta, sjever–jug)
// Svijet se širi samo prema istoku, u stupcima od 64 m (komad u divljina-teren.js). Tako stara mjesta,
// parcele, izvori i visine ostaju isti. Za još prostora dovoljno je povećati ovaj broj.
export const ISTOK_KOMADA = 16; // 16 × 64 = 1024 m
export const STARI_RUB = 200; // dokle seže prvotna Divljina

// Krajevi: središte (za podjelu zemlje), boja na karti i koliko je kraj opasan (0 mirno, 3 najopasnije).
export const KRAJEVI = [
  { id: 'snijeg', name: 'Snježni vrhovi', icon: '🏔️', x: 0, z: -560, color: '#dfe8ee', opasnost: 2 },
  { id: 'prasuma', name: 'Stara prašuma', icon: '🌳', x: -520, z: -520, color: '#2f5a30', opasnost: 2 },
  { id: 'kristal', name: 'Kristalna visoravan', icon: '💎', x: 540, z: -540, color: '#8f86b8', opasnost: 3 },
  { id: 'kanjon', name: 'Crveni kanjon', icon: '🏜️', x: 560, z: -20, color: '#b9623c', opasnost: 2 },
  { id: 'dine', name: 'Zlatne dine', icon: '🐪', x: 540, z: 520, color: '#e3c67c', opasnost: 2 },
  { id: 'more', name: 'Veliko jezero', icon: '⛵', x: 0, z: 560, color: '#4f9cc4', opasnost: 1 },
  { id: 'cvijet', name: 'Cvjetna polja', icon: '🌷', x: -520, z: 520, color: '#b58fd0', opasnost: 0 },
  { id: 'gljive', name: 'Gljivlja šuma', icon: '🍄', x: -560, z: -20, color: '#7a5a78', opasnost: 3 },
];
export const KRAJ = Object.fromEntries(KRAJEVI.map((k) => [k.id, k]));

// Veliko jezero (elipsa) i otoci u njemu
export const JEZERO2 = { x: 0, z: 580, rx: 225, rz: 165 };
export const OTOCI = [
  { id: 'svjetionik', x: -70, z: 530, r: 20 },
  { id: 'galebovi', x: 105, z: 620, r: 24 },
  { id: 'lada', x: 0, z: 676, r: 16 },
];
// Oaza u dinama i zaleđeno jezerce u planini
export const OAZA = { x: 560, z: 430, rx: 17, rz: 12 };
export const LEDENO = { x: -130, z: -560, r: 26 };

// Tabori: u svakom kraju jedan, na rubu prema staroj Divljini. Ravno tlo, vatra, putokaz i
// brzo putovanje kad ga pas jednom posjeti. Oko tabora nema napadača (r = siguran krug).
export const TABORI = [
  { id: 'tab_snijeg', kraj: 'snijeg', name: 'Planinarski dom', icon: '🏔️', x: -20, z: -330, r: 26 },
  { id: 'tab_prasuma', kraj: 'prasuma', name: 'Izviđački tabor', icon: '🌳', x: -330, z: -340, r: 26 },
  { id: 'tab_kristal', kraj: 'kristal', name: 'Zvjezdarnica', icon: '💎', x: 340, z: -340, r: 26 },
  { id: 'tab_kanjon', kraj: 'kanjon', name: 'Rudarski tabor', icon: '🏜️', x: 330, z: -10, r: 26 },
  { id: 'tab_dine', kraj: 'dine', name: 'Karavana', icon: '🐪', x: 340, z: 340, r: 26 },
  { id: 'tab_more', kraj: 'more', name: 'Ribarsko selo', icon: '⛵', x: 20, z: 350, r: 26 },
  { id: 'tab_cvijet', kraj: 'cvijet', name: 'Pčelinjak', icon: '🌷', x: -330, z: 340, r: 26 },
  { id: 'tab_gljive', kraj: 'gljive', name: 'Kućica na panju', icon: '🍄', x: -330, z: 10, r: 26 },
];

/** Najbliži tabor koji pas još nije našao: strelica „Karte osam krajeva” vodi od jednog do drugog. */
export function sljedeciTabor(progress, pos = null) {
  const bio = new Set(progress.visited || []);
  const d = (t) => (pos ? Math.hypot(t.x - pos.x, t.z - pos.z) : 0);
  const t = TABORI.filter((x) => !bio.has(`dv_${x.id}`)).sort((a, b) => d(a) - d(b))[0];
  return t ? { x: t.x, z: t.z, label: t.name } : null;
}

// Znamenitosti: velika mjesta koja se vide izdaleka i nagrađuju otkriće. r = ravni krug.
export const ZNAMENITOSTI = [
  { id: 'vrh', kraj: 'snijeg', name: 'Bijeli vrh', x: 40, z: -650, r: 9 },
  { id: 'led', kraj: 'snijeg', name: 'Zaleđeno jezerce', x: LEDENO.x, z: LEDENO.z, r: LEDENO.r + 4 },
  { id: 'divhrast', kraj: 'prasuma', name: 'Div-hrast', x: -560, z: -570, r: 16 },
  { id: 'krug', kraj: 'prasuma', name: 'Kameni krug', x: -420, z: -650, r: 13 },
  { id: 'siljci', kraj: 'kristal', name: 'Kristalni šiljci', x: 610, z: -610, r: 14 },
  { id: 'krater', kraj: 'kristal', name: 'Zvjezdani krater', x: 450, z: -660, r: 0 },
  { id: 'luk', kraj: 'kanjon', name: 'Kameni luk', x: 560, z: -150, r: 14 },
  { id: 'gnijezdo', kraj: 'kanjon', name: 'Orlovo gnijezdo', x: 670, z: 60, r: 9 },
  { id: 'oaza', kraj: 'dine', name: 'Oaza', x: OAZA.x, z: OAZA.z, r: 0 },
  { id: 'hram', kraj: 'dine', name: 'Zatrpani hram', x: 660, z: 620, r: 17 },
  { id: 'svjetionik', kraj: 'more', name: 'Svjetionik', x: -70, z: 530, r: 11 },
  { id: 'lada', kraj: 'more', name: 'Nasukana lađa', x: 0, z: 676, r: 9 },
  { id: 'vjetrenjaca', kraj: 'cvijet', name: 'Stara vjetrenjača', x: -540, z: 440, r: 13 },
  { id: 'kosnica', kraj: 'cvijet', name: 'Div-košnica', x: -650, z: 610, r: 12 },
  { id: 'kralj', kraj: 'gljive', name: 'Kralj gljiva', x: -570, z: -90, r: 15 },
  { id: 'bara', kraj: 'gljive', name: 'Crna bara', x: -660, z: 90, r: 0 },
];

// Ulazi u tamnice: ravan krug polumjera r, prazan (ovaj modul ništa tamo ne crta).
// ry = kamo gleda otvor ulaza. Prva dva su u staroj Divljini ili tik uz nju.
export const ULAZI = [
  { id: 'krijesnice', kraj: 'suma', x: -44, z: -160, r: 10, ry: 0 },
  { id: 'medvjed', kraj: 'snijeg', x: 130, z: -214, r: 10, ry: 0 },
  { id: 'hrast', kraj: 'prasuma', x: -650, z: -430, r: 10, ry: Math.PI / 2 },
  { id: 'zrcala', kraj: 'kristal', x: 670, z: -440, r: 10, ry: -Math.PI / 2 },
  { id: 'rudnik', kraj: 'kanjon', x: 500, z: 80, r: 10, ry: -Math.PI / 2 },
  { id: 'hram', kraj: 'more', x: 105, z: 620, r: 10, ry: Math.PI },
  { id: 'kula', kraj: 'cvijet', x: -420, z: 640, r: 10, ry: Math.PI },
  { id: 'vilinske', kraj: 'gljive', x: -460, z: 110, r: 10, ry: Math.PI / 2 },
  { id: 'ledenica', kraj: 'snijeg', x: 140, z: -500, r: 10, ry: 0 },
  { id: 'srce', kraj: 'dine', x: 716, z: 500, r: 10, ry: -Math.PI / 2 },
  // duboke tamnice (dungeoni.js)
  { id: 'd_led', kraj: 'snijeg', x: 40, z: -242, r: 10, ry: 0 },
  { id: 'd_gljive', kraj: 'gljive', x: -314, z: 106, r: 10, ry: 0 },
  { id: 'd_vrt', kraj: 'cvijet', x: -338, z: 290, r: 10, ry: 0 },
  { id: 'd_kristal', kraj: 'kristal', x: 466, z: -458, r: 10, ry: 0 },
  { id: 'd_palaca', kraj: 'dine', x: 374, z: 368, r: 10, ry: 0 },
];

// Nove parcele (25–48): tri u svakom kraju, blizu tabora. Stare parcele ostaju u divljina-teren.js.
export const NOVE_PARCELE = [
  { x: -80, z: -350 }, { x: 40, z: -350 }, { x: 90, z: -400 },
  { x: -390, z: -350 }, { x: -330, z: -400 }, { x: -280, z: -300 },
  { x: 400, z: -350 }, { x: 340, z: -400 }, { x: 290, z: -300 },
  { x: 396, z: 14 }, { x: 340, z: 50 }, { x: 330, z: -70 },
  { x: 400, z: 330 }, { x: 340, z: 400 }, { x: 290, z: 300 },
  { x: -50, z: 350 }, { x: 80, z: 340 }, { x: 130, z: 370 },
  { x: -396, z: 326 }, { x: -330, z: 400 }, { x: -280, z: 300 },
  { x: -396, z: 30 }, { x: -330, z: 70 }, { x: -330, z: -50 },
];

// Putevi iz stare Divljine do tabora i dalje do znamenitosti (utabana zemlja, 3 m široko)
export const PUTEVI = [
  [[0, -14], [0, -76], [-10, -84], [-10, -130], [-4, -200], [-14, -270], [-20, -312]],
  [[-4, -200], [-90, -240], [-190, -270], [-280, -340], [-312, -340]],
  [[-4, -200], [90, -235], [200, -265], [270, -330], [322, -340]],
  [[14, -1], [68, -1], [100, -28], [180, -40], [240, -20], [312, -10]],
  [[312, -10], [290, 90], [280, 200], [310, 280], [334, 322]],
  [[-14, 1], [-80, 1], [-138, -8], [-138, 18], [-160, 22], [-220, 14], [-312, 10]],
  [[-312, 10], [-290, 110], [-280, 200], [-310, 280], [-330, 322]],
  [[-280, 200], [-200, 230], [-110, 260], [-40, 310], [4, 344]],
  [[280, 200], [200, 230], [120, 270], [60, 310], [38, 344]],
  // od tabora prema dubini kraja
  [[-20, -348], [-10, -430], [20, -520], [34, -600], [40, -640]],
  [[-330, -358], [-420, -440], [-500, -520], [-548, -558]],
  [[340, -358], [430, -450], [520, -530], [598, -600]],
  [[348, -10], [430, -60], [500, -110], [548, -140]],
  [[340, 358], [420, 440], [540, 530], [650, 606]],
  [[-348, 340], [-430, 380], [-500, 420], [-530, 434]],
  [[-348, 10], [-430, -20], [-500, -60], [-558, -84]],
  // u Sportski svijet i kroz njega (rub prostora nijednog sporta ne prelaze)
  [[548, -140], [620, -130], [720, -60], [800, -12], [868, 0]],
  [[868, 0], [1200, 0], [1400, 0], [1600, 0]],
  [[980, 0], [980, 96], [1000, 110], [1000, 250]],
  [[1000, 110], [1200, 115], [1350, 130]],
  [[980, 0], [980, -130], [1200, -130]],
  [[1000, 250], [1085, 262], [1110, 406], [1340, 406]], // do buggy staze po dinama
  [[1200, 115], [1200, 0], [1200, -130], [1212, -290], [1230, -386]],
];

// Kameni psi: stari čuvari, po tri u svakom kraju. Dalje od puteva, pa ih treba potražiti.
export const KIPOVI = [
  { id: 'kip_snijeg_1', kraj: 'snijeg', x: 61, z: -614, r: 2.5 },
  { id: 'kip_snijeg_2', kraj: 'snijeg', x: -114, z: -448, r: 2.5 },
  { id: 'kip_snijeg_3', kraj: 'snijeg', x: 55, z: -434, r: 2.5 },
  { id: 'kip_prasuma_1', kraj: 'prasuma', x: -442, z: -540, r: 2.5 },
  { id: 'kip_prasuma_2', kraj: 'prasuma', x: -712, z: -721, r: 2.5 },
  { id: 'kip_prasuma_3', kraj: 'prasuma', x: -559, z: -316, r: 2.5 },
  { id: 'kip_kristal_1', kraj: 'kristal', x: 709, z: -331, r: 2.5 },
  { id: 'kip_kristal_2', kraj: 'kristal', x: 592, z: -664, r: 2.5 },
  { id: 'kip_kristal_3', kraj: 'kristal', x: 701, z: -628, r: 2.5 },
  { id: 'kip_kanjon_1', kraj: 'kanjon', x: 436, z: 25, r: 2.5 },
  { id: 'kip_kanjon_2', kraj: 'kanjon', x: 646, z: -80, r: 2.5 },
  { id: 'kip_kanjon_3', kraj: 'kanjon', x: 620, z: 95, r: 2.5 },
  { id: 'kip_dine_1', kraj: 'dine', x: 331, z: 626, r: 2.5 },
  { id: 'kip_dine_2', kraj: 'dine', x: 519, z: 628, r: 2.5 },
  { id: 'kip_dine_3', kraj: 'dine', x: 566, z: 331, r: 2.5 },
  { id: 'kip_more_1', kraj: 'more', x: 214, z: 371, r: 2.5 },
  { id: 'kip_more_2', kraj: 'more', x: -198, z: 401, r: 2.5 },
  { id: 'kip_more_3', kraj: 'more', x: -76, z: 353, r: 2.5 },
  { id: 'kip_cvijet_1', kraj: 'cvijet', x: -443, z: 537, r: 2.5 },
  { id: 'kip_cvijet_2', kraj: 'cvijet', x: -357, z: 435, r: 2.5 },
  { id: 'kip_cvijet_3', kraj: 'cvijet', x: -663, z: 442, r: 2.5 },
  { id: 'kip_gljive_1', kraj: 'gljive', x: -422, z: -83, r: 2.5 },
  { id: 'kip_gljive_2', kraj: 'gljive', x: -512, z: -7, r: 2.5 },
  { id: 'kip_gljive_3', kraj: 'gljive', x: -632, z: -222, r: 2.5 },
];

// Škrinje tragača: po dvije u svakom kraju, svaki pas ih otvori jednom.
export const SKRINJE = [
  { id: 'skr_snijeg_1', kraj: 'snijeg', x: 194, z: -453, r: 2.5 },
  { id: 'skr_snijeg_2', kraj: 'snijeg', x: -220, z: -540, r: 2.5 },
  { id: 'skr_prasuma_1', kraj: 'prasuma', x: -457, z: -686, r: 2.5 },
  { id: 'skr_prasuma_2', kraj: 'prasuma', x: -397, z: -302, r: 2.5 },
  { id: 'skr_kristal_1', kraj: 'kristal', x: 629, z: -381, r: 2.5 },
  { id: 'skr_kristal_2', kraj: 'kristal', x: 544, z: -369, r: 2.5 },
  { id: 'skr_kanjon_1', kraj: 'kanjon', x: 703, z: 5, r: 2.5 },
  { id: 'skr_kanjon_2', kraj: 'kanjon', x: 407, z: -112, r: 2.5 },
  { id: 'skr_dine_1', kraj: 'dine', x: 697, z: 691, r: 2.5 },
  { id: 'skr_dine_2', kraj: 'dine', x: 679, z: 332, r: 2.5 },
  { id: 'skr_more_1', kraj: 'more', x: 228, z: 631, r: 2.5 },
  { id: 'skr_more_2', kraj: 'more', x: 195, z: 480, r: 2.5 },
  { id: 'skr_cvijet_1', kraj: 'cvijet', x: -665, z: 698, r: 2.5 },
  { id: 'skr_cvijet_2', kraj: 'cvijet', x: -337, z: 574, r: 2.5 },
  { id: 'skr_gljive_1', kraj: 'gljive', x: -554, z: 96, r: 2.5 },
  { id: 'skr_gljive_2', kraj: 'gljive', x: -413, z: -206, r: 2.5 },
];

// Čuda: po jedna velika igračka u svakom kraju (cuda.js). r = ravan i prazan krug.
export const CUDA = [
  { id: 'cudo_klavir', kraj: 'cvijet', name: 'Divovski klavir', icon: '🎹', x: -272, z: 350, r: 15 },
  { id: 'cudo_gljive', kraj: 'gljive', name: 'Skakutave gljive', icon: '🍄', x: -380, z: 86, r: 20 },
  { id: 'cudo_dino', kraj: 'kanjon', name: 'Dinkova dolina', icon: '🦕', x: 418, z: 78, r: 30 },
  { id: 'cudo_tobogan', kraj: 'more', name: 'Vodeni tobogan', icon: '🛝', x: 60, z: 408, r: 10 },
  { id: 'cudo_top', kraj: 'dine', name: 'Cirkuski top', icon: '🎪', x: 440, z: 356, r: 12 },
  { id: 'cudo_tanjur', kraj: 'kristal', name: 'Leteći tanjur', icon: '🛸', x: 386, z: -306, r: 14 },
  { id: 'cudo_kotlic', kraj: 'prasuma', name: 'Čarobni kotlić', icon: '🧪', x: -398, z: -396, r: 12 },
  { id: 'cudo_snjegovic', kraj: 'snijeg', name: 'Divovski snjegović', icon: '⛄', x: -40, z: -434, r: 20 },
];
// Jastuci na koje se gađa iz cirkuskog topa (oko 40, 60 i 82 m od njega).
export const METE = [
  { id: 'meta_1', kraj: 'dine', x: 463, z: 389, r: 5 },
  { id: 'meta_2', kraj: 'dine', x: 448, z: 297, r: 4.5 },
  { id: 'meta_3', kraj: 'dine', x: 404, z: 282, r: 4 },
];
// Mjesta na kojima ništa ne raste, a tlo ostaje kakvo jest (izlaz tobogana prema jezeru).
// Mete na koje se slijeće zmajem (letenje-podaci.js): obojeni krug na travi, tlo ostaje kakvo jest.
export const METE_ZMAJA = [
  { id: 'm_aero', x: 92, z: 238, r: 9 },
  { id: 'm_vid', x: 157, z: 103, r: 9 },
  { id: 'm_vrh', x: 93, z: -327, r: 9 },
  { id: 'm_gnijezdo', x: 480, z: 143, r: 9 },
  { id: 'm_sport', x: 1340, z: -468, r: 9 },
];
export const CISTO = [{ x: 66, z: 420, r: 6 }, { x: 66, z: 430, r: 6 }, ...METE_ZMAJA];

// Aerodromi (letenje.js): ravan i prazan pravokutnik w × d, dulja strana je pista.
export const AERODROMI = [{ id: 'aerodrom', kraj: 'more', name: 'Livadski aerodrom', icon: '✈️', x: 185, z: 310, w: 124, d: 36, r: 40 }];

// Igrališta zajedničkih događanja (dogadanja.js): ravan i prazan krug polumjera r. `v` je vrsta događanja.
export const IGRALISTA = [
  { id: 'igr_snijeg', v: 'snijeg', kraj: 'snijeg', name: 'Jetijeva čistina', icon: '❄️', x: -62, z: -288, r: 20 },
  { id: 'igr_prasuma', v: 'prasuma', kraj: 'prasuma', name: 'Vatrogasna čistina', icon: '🧯', x: -450, z: -388, r: 22 },
  { id: 'igr_kristal', v: 'kristal', kraj: 'kristal', name: 'Zvjezdana livada', icon: '🌠', x: 286, z: -430, r: 24 },
  { id: 'igr_kanjon', v: 'kanjon', kraj: 'kanjon', name: 'Start kanjonske utrke', icon: '🏁', x: 258, z: 56, r: 12 },
  { id: 'igr_dine', v: 'dine', kraj: 'dine', name: 'Zatrpani grad', icon: '🏺', x: 286, z: 364, r: 22 },
  { id: 'igr_jezero', v: 'jezero', kraj: 'more', name: 'Čista obala', icon: '♻️', x: -12, z: 407, r: 6 },
  { id: 'igr_krijes', v: 'krijes', kraj: 'more', name: 'Mjesto velikog krijesa', icon: '🔥', x: 8, z: 296, r: 16 },
  { id: 'igr_cvijet', v: 'cvijet', kraj: 'cvijet', name: 'Ovčji pašnjak', icon: '🐑', x: -390, z: 394, r: 26 },
  { id: 'igr_gljive', v: 'gljive', kraj: 'gljive', name: 'Plesni podij', icon: '💃', x: -282, z: 34, r: 16 },
];

// ------------------------------------------------------------------ SPORTSKI SVIJET (istočno od x = 800)
// Ravnica na kojoj svaki sport ima svoj pravokutnik: ravan (visina SPORT_Y), prazan i bez puteva, pruge,
// izvora, parcela i napadača. x, z = sredina, w = širina po x, d = širina po z.
// Novi sport: uzmi slobodan prostor (id „slobodno…”), preimenuj ga i smanji. Kad ih ponestane, povećaj ISTOK_KOMADA.
export const SPORT_Y = 1.6;
export const SPORT_KRAJ = { id: 'sport', name: 'Sportski svijet', icon: '🏅', x: 1200, z: 0, color: '#6fbf5a', opasnost: 0 };
export const PROSTORI = [
  { id: 'trg', name: 'Trg sporta', icon: '🏅', x: 920, z: 0, w: 90, d: 80 },
  { id: 'nogomet', name: 'Nogometni stadion', icon: '⚽', x: 1040, z: -75, w: 100, d: 70 },
  { id: 'kosarka', name: 'Košarkaško igralište', icon: '🏀', x: 1030, z: 62, w: 70, d: 52 },
  { id: 'stolni', name: 'Stolni tenis', icon: '🏓', x: 1120, z: 62, w: 44, d: 44 },
  { id: 'tenis', name: 'Teniski tereni', icon: '🎾', x: 1060, z: 160, w: 80, d: 64 },
  { id: 'atletika', name: 'Atletski stadion', icon: '🏃', x: 1070, z: -215, w: 200, d: 130 },
  { id: 'bazeni', name: 'Bazeni', icon: '🏊', x: 1290, z: -80, w: 100, d: 80 },
  { id: 'curling', name: 'Curling dvorana', icon: '🥌', x: 1290, z: 62, w: 80, d: 44 },
  { id: 'veslanje', name: 'Veslačko jezero', icon: '🚣', x: 1420, z: -225, w: 330, d: 90 },
  { id: 'skate', name: 'Skate park', icon: '🛹', x: 930, z: 160, w: 110, d: 88 },
  { id: 'utrke', name: 'Trkalište', icon: '🏎️', x: 1350, z: 270, w: 380, d: 260 },
  { id: 'aerodrom', name: 'Sportski aerodrom', icon: '🛩️', x: 1250, z: -440, w: 300, d: 88 },
  { id: 'dine_staza', name: 'Zlatne dine reli', icon: '🏜️', x: 1325, z: 578, w: 890, d: 332, dine: true }, // jedini nije ravan
  // slobodno za iduće sportove
  { id: 'slobodno1', x: 980, z: 330, w: 160, d: 140 },
  { id: 'slobodno4', x: 1680, z: 0, w: 120, d: 200 },
  { id: 'slobodno5', x: 1690, z: 310, w: 120, d: 180 },
  { id: 'slobodno6', x: 950, z: -470, w: 160, d: 160 },
];
export const PROSTOR = Object.fromEntries(PROSTORI.map((p) => [p.id, p]));
// Voda u Sportskom svijetu: pravokutnik (rubovi na parnim metrima, jer je mreža tla 2 m). dno = visina
// dna, razina = površina vode, obala = koliko metara se tlo spušta do dna (0 = okomita stijenka bazena).
export const SPORT_VODE = [
  { id: 'veslanje', x: 1420, z: -224, w: 292, d: 56, dno: -2.2, razina: 0, obala: 6 },
  { id: 'plivanje', x: 1271, z: -80, w: 50, d: 20, dno: -0.8, razina: 1.3, obala: 0 },
  { id: 'skokovi', x: 1318, z: -80, w: 20, d: 20, dno: -1.9, razina: 1.3, obala: 0 },
];
