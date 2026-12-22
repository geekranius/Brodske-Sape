// Divljina: raspored velikog svijeta (1600 × 1600 m). Samo podaci, bez Three.js i bez uvoza,
// pa ga smiju koristiti teren, svijet, sadržaj, tamnice, napadači, izrada i testovi.
// Stara Divljina (kvadrat od -200 do 200) ostaje točno gdje je bila: parcele 1–24, Vatrište, mlin…
// Oko nje je osam novih krajeva. -z je sjever, +x istok.

export const SVIJET = 1600; // stranica svijeta u metrima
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
  { id: 'medvjed', kraj: 'suma', x: 130, z: -214, r: 10, ry: 0 },
  { id: 'hrast', kraj: 'prasuma', x: -650, z: -430, r: 10, ry: Math.PI / 2 },
  { id: 'zrcala', kraj: 'kristal', x: 670, z: -440, r: 10, ry: -Math.PI / 2 },
  { id: 'rudnik', kraj: 'kanjon', x: 500, z: 80, r: 10, ry: -Math.PI / 2 },
  { id: 'hram', kraj: 'more', x: 105, z: 620, r: 10, ry: Math.PI },
  { id: 'kula', kraj: 'cvijet', x: -420, z: 640, r: 10, ry: Math.PI },
  { id: 'vilinske', kraj: 'gljive', x: -460, z: 110, r: 10, ry: Math.PI / 2 },
  { id: 'ledenica', kraj: 'snijeg', x: 140, z: -500, r: 10, ry: 0 },
  { id: 'srce', kraj: 'dine', x: 716, z: 500, r: 10, ry: -Math.PI / 2 },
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
];
