// Zagreb: zone sa zanimljivostima, likovi, questovi, teleporteri, štandovi i brzo putovanje.
// Samo podaci. Mjesta i kvartovi su stvarni (zagreb-teren.js), a likovi su izmišljeni.
import { KVART_RECT, ZG_BOUNDS } from './zagreb-teren.js';
import { KRAJEVI, TABORI } from './divljina-krajevi.js';

export const ZG_SPAWN = { x: -13, z: 0.5, ry: 2.2 };

const zona = (id, name, color, fact) => ({ id: `zg_${id}`, name, rect: KVART_RECT[id], color, ...(fact ? { fact } : {}) });
export const ZG_ZONES = [
  zona('trg', 'Trg bana Jelačića', '#d8b04a', 'Ispod Trga izvire Manduševac. Priča kaže da je žedni ban zamolio djevojku: „Mando, dušo, zagrabi!” Po tome su nazvani i zdenac i Zagreb.'),
  zona('europski', 'Europski trg', '#5a8ad8', 'Europski trg otvoren je 2013., godine kad je Hrvatska ušla u Europsku uniju.'),
  zona('kaptol', 'Kaptol i katedrala', '#c8b48a', 'Zvonici zagrebačke katedrale visoki su oko 108 metara. Poslije potresa 1880. obnovio ju je arhitekt Herman Bollé.'),
  zona('dolac', 'Tržnica Dolac', '#d2402f', 'Dolac je otvoren 1930. Zovu ga trbuh Zagreba, a crveni suncobrani nose uzorak šestinske nošnje.'),
  zona('strossmayerovo', 'Strossmayerovo šetalište', '#8aa86a', 'Uspinjača vozi od 1890. Pruga je duga samo 66 metara i jedna je od najkraćih na svijetu.'),
  zona('markov', 'Markov trg', '#c0503a', 'Na krovu crkve sv. Marka od obojenog su crijepa složena dva grba: lijevo Trojedne Kraljevine, a desno grada Zagreba.'),
  zona('gornji', 'Gornji grad', '#b08a5a', 'Na Gornjem gradu svake večeri nažigači pale plinske svjetiljke, kao prije više od 150 godina.'),
  zona('radiceva', 'Radićeva i Kamenita vrata', '#a8845a', 'Kamenita vrata jedina su sačuvana srednjovjekovna gradska vrata. Slika Majke Božje u njima preživjela je veliki požar 1731.'),
  zona('tkalca', 'Tkalčićeva ulica', '#e0a04a', 'Tkalčićevom je nekad tekao potok Medveščak i okretao mlinove. Danas je potok pod zemljom, a ulica puna kafića.'),
  zona('ribnjak', 'Pseći gradić Ribnjak', '#e07ab0', 'Na mjestu parka Ribnjak nekad su bili biskupski ribnjaci. Danas je ovdje najveseliji pseći gradić u Hrvatskoj.'),
  zona('cvjetni', 'Cvjetni trg', '#e07a9a', 'Trg se službeno zove po pjesniku Petru Preradoviću, ali svi ga zovu Cvjetni, jer se na njemu od davnine prodaje cvijeće.'),
  zona('ilica', 'Ilica', '#9a8ab0', 'Ilica je najduža ulica u središtu grada, gotovo šest kilometara. Neboder na njezinu početku ima vidikovac na šesnaestom katu.'),
  zona('zrinjevac', 'Zrinjevac', '#6fa85a', 'Platane na Zrinjevcu dopremljene su iz Trsta 1872. godine. Glazbeni paviljon u sredini postoji od 1891.'),
  zona('strossmayerov', 'Strossmayerov trg', '#7aa870', 'Zrinjevac, ovaj trg i Tomislavac dio su Lenucijeve potkove, niza parkova u obliku slova U.'),
  zona('tomislavac', 'Trg kralja Tomislava', '#6a9ab8', 'Umjetnički paviljon stigao je vlakom: kostur je izrađen za izložbu u Budimpešti 1896., a zatim preseljen u Zagreb.'),
  { id: 'zg_donji', name: 'Donji grad', rect: [ZG_BOUNDS.minX, -91, ZG_BOUNDS.maxX, ZG_BOUNDS.maxZ], color: '#b8a080', fact: 'Ulice Donjega grada ravne su i pravilne jer su nacrtane po planu, na poljima gdje su prije pasle krave.' },
];

export const ZG_REGION_INFO = { name: 'Zagreb', short: 'Zagreb', loc: 'Zagrebu', kamo: 'Zagreb', icon: '🏰', lockHint: 'Zagreb je otvoren za svakog psa. Vodi te vodič Tin s Livade u Brodu ili karta.' };

const ft = (id, zone, name, icon, x, z, ry = Math.PI) => ({ id: `zg_${id}`, region: 'zagreb', zone: `zg_${zone}`, name, icon, x, z, ry });
export const ZG_FAST_TRAVEL = [
  ft('trg', 'trg', 'Trg bana Jelačića', '🎄', ZG_SPAWN.x, ZG_SPAWN.z, ZG_SPAWN.ry),
  ft('portali', 'europski', 'Teleporteri na Europskom trgu', '🌀', 84, -8.6, Math.PI),
  ft('kaptol', 'kaptol', 'Katedrala na Kaptolu', '⛪', 62, -80, Math.PI / 2),
  ft('dolac', 'dolac', 'Tržnica Dolac', '🧺', -8, -43, Math.PI),
  ft('markov', 'markov', 'Markov trg', '🏛️', -136, -164, Math.PI),
  ft('strossmayerovo', 'strossmayerovo', 'Strossmayerovo šetalište', '🌆', -146, -75.2, -Math.PI / 2),
  ft('tkalca', 'tkalca', 'Tkalčićeva', '☕', -32, -126, Math.PI),
  ft('cvjetni', 'cvjetni', 'Cvjetni trg', '🌷', -118, 56, -2.4),
  ft('zrinjevac', 'zrinjevac', 'Zrinjevac', '🎻', 33, 136, 0.4),
  ft('strossmayerov', 'strossmayerov', 'Strossmayerov trg', '🌭', 48, 242, 0),
  ft('tomislavac', 'tomislavac', 'Ledeni park na Tomislavcu', '⛸️', 28, 362, Math.PI / 2),
  ft('ribnjak', 'ribnjak', 'Pseći gradić Ribnjak', '🐶', 111, -147, Math.PI),
];

// ------------------------------------------------------------------ teleporteri
// Vrata stoje u nizu na Europskom trgu. Svaka vode u jedan kraj otvorenog svijeta.
const u = (region, x, z, ry) => ({ region, x, z, ry });
export const PORTALI = [
  { id: 'vatriste', ime: 'Vatrište', icon: '🔥', boja: 0xff8a3a, kamo: u('divljina', 0, 16, Math.PI) },
  ...KRAJEVI.map((k) => {
    const t = TABORI.find((q) => q.kraj === k.id);
    return { id: k.id, ime: k.name, icon: t.icon, boja: parseInt(k.color.slice(1), 16), kamo: u('divljina', t.x, t.z + 11, Math.PI) };
  }),
  { id: 'sport', ime: 'Sportski svijet', icon: '🏅', boja: 0x5ad06a, kamo: u('divljina', 888, 8, Math.PI / 2) },
  { id: 'brod', ime: 'Slavonski Brod', icon: '⛲', boja: 0xf2c84a, kamo: u('brod', 0, 20, Math.PI) },
];
/** Mjesto i-tih vrata: dva reda okrenuta jedan drugome. */
export function portalNa(i) {
  const x = 62 + i * 4.9;
  return { x, z: -12.8, ry: 0 };
}

// ------------------------------------------------------------------ adventski štandovi
// roba: [vrsta, id, cijena u kostima, koliko puta na dan]; vrsta: t = poslastica, u = ukras, r = rekvizit
export const STANDOVI_ZG = {
  fritule: { ime: 'Štefičine fritule', icon: '🍩', x: -15, z: -18.6, ry: -0.2, krov: 0xc8282c, roba: [['t', 'fritule', 14, 5], ['t', 'germknedla', 22, 3], ['t', 'cokolada', 16, 5]] },
  licitar: { ime: 'Licitar Drago', icon: '❤️', x: -7.6, z: -17.1, ry: -0.2, krov: 0xb8262c, roba: [['t', 'medenjacic', 10, 5], ['u', 'v_medeno', 45], ['u', 'g_vilenjak', 40], ['r', 'srce', 25]] },
  kesten: { ime: 'Pečeni kesteni', icon: '🌰', x: 13.4, z: -13, ry: -0.2, krov: 0x7a4a2a, roba: [['t', 'kesteni', 10, 5], ['t', 'jabuka', 12, 5]] },
  slavlje: { ime: 'Sve za doček', icon: '🎉', x: 20.8, z: -11.5, ry: -0.2, krov: 0x3a5ab8, roba: [['r', 'stapic', 15], ['r', 'mjehurici', 15], ['r', 'trake', 18], ['r', 'truba', 12], ['u', 'g_brojke', 60], ['u', 'o_godina', 50]] },
  struklji: { ime: 'Štrukli bake Marice', icon: '🥟', x: 1, z: -49, ry: -0.16, krov: 0xd2261f, roba: [['t', 'strukli', 20, 4], ['t', 'orahnjaca', 15, 4], ['t', 'purica', 26, 2]] },
  caj: { ime: 'Topli napitci', icon: '☕', x: 24, z: 142, ry: 1.4, krov: 0x2f7a46, roba: [['t', 'cokolada', 16, 5], ['t', 'jabuka', 12, 5], ['t', 'kiflice', 12, 5]] },
  ukrasi: { ime: 'Zrinjevački ukrasi', icon: '🎁', x: 25.6, z: 152, ry: 1.4, krov: 0xc8282c, roba: [['u', 'v_zvonca', 45], ['u', 'g_borak', 60], ['u', 'l_saonice', 90], ['u', 'r_kuglica', 35], ['u', 't_kuglice', 80]] },
  fuliranje: { ime: 'Fuliranje', icon: '🌭', x: 41, z: 247, ry: 1.5, krov: 0x2c2c34, roba: [['t', 'kobasica', 18, 4], ['t', 'purica', 26, 2], ['t', 'cokolada', 16, 5]] },
  led: { ime: 'Čajana Ledenog parka', icon: '⛸️', x: 32.6, z: 352, ry: 1.55, krov: 0x3a8ab8, roba: [['t', 'germknedla', 22, 3], ['t', 'cokolada', 16, 5], ['u', 'v_zimski', 45]] },
  vidik: { ime: 'Advent iznad grada', icon: '🌆', x: -185, z: -75.6, ry: 0.2, krov: 0x8a3a5a, roba: [['t', 'kiflice', 12, 5], ['t', 'fritule', 14, 5], ['u', 'g_nazigac', 70]] },
  psici: { ime: 'Pseća slastičarnica', icon: '🦴', x: 99, z: -180, ry: 0.9, krov: 0xe07ab0, roba: [['t', 'psecikolac', 12, 5], ['t', 'medenjacic', 10, 5], ['u', 't_licitari', 70]] },
};
// Ista ponuda na Trgu pobjede u Slavonskom Brodu (gradi ih bozic.js)
export const STANDOVI_BROD = {
  brod_slatko: { ime: 'Slavonske slastice', icon: '🍩', x: -9.5, z: -7.6, ry: 0.35, krov: 0xc8282c, roba: [['t', 'fritule', 14, 5], ['t', 'cokolada', 16, 5], ['t', 'orahnjaca', 15, 4], ['t', 'medenjacic', 10, 5]] },
  brod_slavlje: { ime: 'Sve za doček', icon: '🎉', x: 10.5, z: -7.6, ry: -0.35, krov: 0x3a5ab8, roba: [['r', 'stapic', 15], ['r', 'mjehurici', 15], ['r', 'trake', 18], ['r', 'truba', 12], ['r', 'srce', 25], ['u', 'g_vilenjak', 40], ['u', 'g_brojke', 60], ['u', 'o_godina', 50], ['u', 'v_medeno', 45]] },
};
/** Prodavač stoji iza pulta svoje kućice. */
export const prodavacNa = (s) => ({ x: Math.round((s.x + Math.sin(s.ry) * 2.4) * 100) / 100, z: Math.round((s.z + Math.cos(s.ry) * 2.4) * 100) / 100 });

const L = (shirt, pants, skin, hair, scarf = 0xf4f0e6, extra = {}) => ({ shirt, pants, skin, hair, scarf, ...extra });
const lik = (id, name, role, emoji, x, z, ry, look, idle, extra = {}) => ({ id: `zg_${id}`, name, role, kind: 'human', emoji, x, z, ry, region: 'zagreb', bozicnaKapa: true, look, idle, ...extra });
const prodavac = (stand, id, name, emoji, look, idle, extra) => {
  const s = STANDOVI_ZG[stand] || STANDOVI_BROD[stand];
  const p = prodavacNa(s);
  return lik(id, name, s.ime, emoji, p.x, p.z, s.ry, look, idle, { advent: stand, samoBlagdan: true, ...extra });
};

export const ZG_NPCS = [
  lik('dora', 'Vodičica Dora', 'zna svaki kamen u Zagrebu', '🧣', -17.5, 3.4, 2, L(0xc8282c, 0x2c3440, 0xf0c8a4, 0x8a4a2a), [
    'Dobro {došao|došla} u Zagreb, na glavni trg otvorenog svijeta! Odavde teleporteri vode u sve krajeve Divljine.',
    'Teleporteri su na Europskom trgu, odmah iza Manduševca. Prati svjetlost!',
    'Umorne šape? Stani uz tramvajsku stanicu i vozi se plavim tramvajem do Zrinjevca ili Ilice.',
  ], { quest: 'zg_setnja', intro: ['Prvi put u Zagrebu? Onda moraš vidjeti najljepše: Zrinjevac, Kamenita vrata, Markov trg i pogled sa Strossmayerova šetališta.', 'Obiđi ih redom. Kad se vratiš, čeka te nešto toplo i mirisno.'], thanks: ['Sad si pravi zagrebački purger na četiri šape!'], busy: ['Strelica te vodi do sljedećeg mjesta. Ne žuri, grad je najljepši kad se šeće.'], vodicZg: true }),
  prodavac('fritule', 'stefica', 'Teta Štefica', '👩‍🍳', L(0xe8d8c0, 0x4a3a40, 0xf0c8a4, 0xb8b0a8, 0xc8282c, { apron: 0xffffff }), ['Fritule vruće, šećer pada kao snijeg! Pas smije onu bez grožđica.', 'Tajna dobrih fritula? Malo naranče i puno strpljenja.']),
  prodavac('licitar', 'drago', 'Licitar Drago', '❤️', L(0xb8262c, 0x3a3030, 0xe0b090, 0x6a5040, 0xffffff, { apron: 0xc8282c }), ['Licitarsko srce se ne jede, ono se poklanja. A medenjačići se jedu!', 'Umijeće licitara je na UNESCO-ovu popisu svjetske baštine. I moja je peć malo ponosna.']),
  prodavac('kesten', 'pero', 'Kestenjar Pero', '🌰', L(0x5a4030, 0x3a3430, 0xd8a582, 0x3a2a20, 0x8a5a2a, { hat: 0x4a3a30 }), ['Vrući kesteni! Oguli, puhni, pa polako.', 'Pas ne jede koru, zapamti. Ja ti ogulim svaki.']),
  prodavac('slavlje', 'filip', 'Meštar dronova Filip', '🚁', L(0x3a5ab8, 0x2c3040, 0xe8bc98, 0x3a2a1a, 0xf0c23a), ['Ovdje nema petardi. Na nebu će crtati tisuću malih dronova: tiho, da se nijedan pas ne prestraši.', 'Svaki puni sat navečer imamo probu, a velika predstava je u novogodišnjoj noći.'], { docek: true }),
  prodavac('struklji', 'marica', 'Baka Marica', '🥟', L(0xf0e8d8, 0x5a3a4a, 0xf0c8a4, 0xd8d4cc, 0xd2261f, { apron: 0xd2261f }), ['Štrukli su kao zagrljaj, samo sa sirom.', 'Dolac je najljepši ujutro, a miriše cijeli dan.'], { quest: 'zg_strukli', intro: ['Zlato moje, moj unuk Luka svira trubu na Zrinjevcu, a zaboravio je ručak!', 'Odnesi mu ove štrukle dok su vrući. Nemoj stati putem, brzo se ohlade!'], thanks: ['Bog te blagoslovio, srce! Evo i tebi nešto iz pećnice.'], busy: ['Zrinjevac je južno od Trga, niz Prašku. Luka je kod Glazbenog paviljona.'] }),
  prodavac('caj', 'maja', 'Maja iz čajane', '☕', L(0x2f7a46, 0x3a3440, 0xf0c8a4, 0x4a2a1a, 0xf0e0c0, { apron: 0x2f7a46 }), ['Vruća čokolada za ljude, a za tebe pileća juhica u istoj šalici. Nitko neće znati.', 'Na Zrinjevcu se najljepše sluša glazba.']),
  prodavac('ukrasi', 'ljubica', 'Pletilja Ljubica', '🧶', L(0xc8282c, 0x4a3a50, 0xf0c8a4, 0xc0b8b0, 0x2f8a46), ['Sve sam ovo sama isplela, okitila i dvaput prebrojila.', 'Pas s kuglicom na repu nikad se ne izgubi u gužvi.']),
  prodavac('fuliranje', 'joza_zg', 'Majstor Žac', '🌭', L(0x2c2c34, 0x3a3a40, 0xd8a582, 0x2a201a, 0xd8302c, { apron: 0x8a2a24 }), ['Kobasica s roštilja, senf po želji. Psima bez senfa!', 'Kod mene je uvijek red, ali brzo ide.']),
  prodavac('led', 'nika', 'Klizačica Nika', '⛸️', L(0x7ab8e0, 0x3a4a6a, 0xf0c8a4, 0xc89a5a, 0xffffff), ['Led je gladak kao ogledalo. Zatrči se i pusti da te nosi!', 'Klizalište okružuje pravi park, baš kao svake zime na Tomislavcu.']),
  prodavac('vidik', 'vjeko', 'Nažigač Vjeko', '🕯️', L(0x3a3440, 0x2c2c34, 0xe0b090, 0x8a8078, 0xc8a24a, { hat: 0x2c2c34 }), ['Na Gornjem gradu svjetiljke su plinske. Svaku večer palim više od dvjesto njih.', 'Odavde se vidi cijeli Donji grad. A na doček i cijelo nebo.']),
  prodavac('psici', 'mila', 'Slastičarka Mila', '🦴', L(0xe07ab0, 0x4a3a50, 0xf0c8a4, 0x6a3a2a, 0xffffff, { apron: 0xffffff }), ['Ovo je jedina slastičarnica u kojoj mušterije smiju lizati izlog.', 'Kolačići su bez šećera i čokolade, baš za pseći želudac.'], { quest: 'zg_psici', intro: ['Joj, šest mojih malih štenaca igra se skrivača po gradiću, a uskoro je večera!', 'Nađi ih, molim te. Zviždim, ali oni se samo smiju.'], thanks: ['Svih šest na broju, a jedan i s tuđom kapom! Hvala ti.'], busy: ['Zavuku se iza kućica i iza stabala u Ribnjaku. Njuškaj ([F])!'] }),
  prodavac('brod_slatko', 'brod_kata', 'Teta Janja', '👩‍🍳', L(0xb8262c, 0x4a3a40, 0xf0c8a4, 0x8a6a4a, 0xf4f0e6, { apron: 0xffffff }), ['Slavonska kuhinja i zagrebački Advent u jednoj kućici. Izvoli, zlato!', 'Fritule sam naučila peći u Zagrebu, a pitu od svoje bake.'], { region: 'brod' }),
  prodavac('brod_slavlje', 'brod_ivo', 'Meštar Zvonimir', '🎉', L(0x2f7a46, 0x3a3430, 0xe0b090, 0x3a2a20, 0xf0c23a), ['Štapići koji svijetle, trake koje šušte i trubica za najglasnije. Ništa što puca!', 'Na doček se skupljamo baš ovdje, na Trgu. Dronovi dolaze iz Zagreba posuditi naše nebo.'], { region: 'brod', docek: true }),
  lik('luka_zg', 'Trubač Luka', 'svira na Zrinjevcu', '🎺', 34.4, 140.6, 2.7, L(0x2f4a8a, 0x2c3040, 0xe8bc98, 0x3a2a1a, 0xf0c23a), ['Sviramo svaki dan dok traje Advent. Zatvori oči i slušaj.', 'Kad pas zalaje u ritmu, publika plješće najjače.']),
  lik('profesor', 'Profesor Krešimir', 'povjesničar s Gornjega grada', '👓', -129.5, -170.5, -2.4, L(0x6a5a4a, 0x3a3a40, 0xe8c0a0, 0xc8c4bc, 0x8a2a2a, { hat: 0x5a4a3a }), ['Vidiš grbove na krovu? Složeni su od glaziranog crijepa, a svaki je djelić na svojem mjestu.', 'Zagreb su nekad bila dva grada: Gradec i Kaptol. Svađali su se stoljećima, a onda se spojili 1850.', 'Pokraj crkve je kip, a na uglu kamena glava. Kažu da je to Matija Gubec.']),
  lik('gospoda', 'Gospođa Višnja', 'šeće pudlicu Fifi', '👒', -72, 50.8, 0.4, L(0x8a5a9a, 0x3a3040, 0xf0c8a4, 0xd8c8a0, 0xf4e0ea, { hat: 0x6a3a7a, bag: 0xc8a24a }), ['Subotom se na Cvjetnom pije kava. To se zove špica, dušo.', 'Fifi i ja dolazimo svake godine. Ona zbog ljudi, ja zbog fritula.']),
  lik('kondukter', 'Vozač Stjepan', 'vozi plavi tramvaj', '🚋', -8.6, 13.4, 3.4, L(0x1f5fb8, 0x2c3040, 0xd8a582, 0x6a5a4a, 0xffffff, { hat: 0x1f3f78 }), ['Tramvaj u Zagrebu vozi od 1891. Prvo su ga vukli konji, a sad ga vuče struja.', 'Ne boj se, ako staneš na tračnice, ja stanem. I malo pozvonim.'], { tramvaj: true }),
  lik('tin_zg', 'Vodič Tin', 'vodi u Divljinu', '🧭', 57.4, -10.6, 1.2, { shirt: 0x4f7a3a, pants: 0x5a4a32, skin: 0xe0b494, hair: 0x6b4a2e, scarf: 0xd0302a }, ['Svaka vrata vode u jedan kraj Divljine. Prođi kroz njih kad god želiš, a natrag te vodi karta ([M]).', 'Najdraže su mi Vatrište i ljudi oko njega. Tamo svaki pas može početi graditi svoj dom.']),
];

// ------------------------------------------------------------------ questovi
export const ZG_QUESTS = [
  {
    id: 'zg_setnja', region: 'zagreb', title: 'Šetnja Zagrebom', giver: 'zg_dora',
    text: 'Dora te vodi na najljepša mjesta u gradu.',
    steps: [
      { type: 'reach', title: 'Dođi do Glazbenog paviljona na Zrinjevcu', x: 34, z: 138.4, radius: 7, how: 'Zrinjevac je južno od Trga, niz Prašku ulicu uz tramvajsku prugu.' },
      { type: 'reach', title: 'Prođi kroz Kamenita vrata', x: -79.4, z: -148.8, radius: 5, how: 'Iza Trga uđi u Radićevu, pa uzbrdo do svetog Jurja. Ondje skreni lijevo.' },
      { type: 'reach', title: 'Pogledaj krov crkve sv. Marka', x: -139, z: -166, radius: 8, how: 'Iza Kamenitih vrata idi ravno Kamenitom ulicom.' },
      { type: 'reach', title: 'Uživaj u pogledu kod kule Lotrščak', x: -149, z: -77, radius: 7, how: 'S Markova trga kreni ulicom prema jugu, sve do kule i uspinjače.' },
      { type: 'talk', title: 'Vrati se Dori na Trg', npc: 'zg_dora', how: 'Najbrže je uspinjačom do Ilice, pa lijevo do Trga.' },
    ],
    reward: { bones: 160, xp: 220, treat: 'fritule', qty: 2 },
    done: '{Vidio|Vidjela} si pola tisućljeća Zagreba u jednoj šetnji.',
  },
  {
    id: 'zg_strukli', region: 'zagreb', title: 'Štrukli za trubača', giver: 'zg_marica',
    text: 'Luka je zaboravio ručak, a baka Marica je već izvadila štrukle iz pećnice.',
    steps: [
      { type: 'dostava', title: 'Odnesi vruće štrukle na Zrinjevac', label: 'vrući štrukli', icon: '🥟', od: { x: -3.4, z: -44.6 }, do: { x: 33, z: 136 }, r: 3.5, vrijeme: 62, propalo: 'Štrukli su se ohladili! Baka Marica ima još jednu porciju.', how: 'Uzmi štrukle na Dolcu, spusti se na Trg i trči niz Prašku do paviljona.' },
      { type: 'talk', title: 'Reci Luki da ga je baka nahranila', npc: 'zg_luka_zg', lines: ['Bakini štrukli! Još se puše. {Spasio|Spasila} si mi nastup, a i želudac.', 'Ova sljedeća pjesma je za tebe.'], how: 'Luka stoji uz Glazbeni paviljon.' },
    ],
    reward: { bones: 120, xp: 180, treat: 'strukli', qty: 2 },
    done: 'Trubač je sit, a baka mirna.',
  },
  {
    id: 'zg_psici', region: 'zagreb', title: 'Šest malih skrivača', giver: 'zg_mila',
    text: 'Milini štenci igraju se skrivača po psećem gradiću na Ribnjaku.',
    steps: [
      { type: 'spots', title: 'Nađi štence u Ribnjaku', count: 6, how: 'Pogledaj iza kućica i uz stabla. Njuh ([F]) ti pokaže smjer.', spots: [
        { x: 92, z: -196, label: 'štene Bundica' }, { x: 121, z: -201, label: 'štene Žuja' }, { x: 118, z: -172, label: 'štene Kapica' },
        { x: 84, z: -214, label: 'štene Grudica' }, { x: 110, z: -138, label: 'štene Medo' }, { x: 132, z: -146, label: 'štene Zvončica' },
      ] },
      { type: 'talk', title: 'Javi se Mili', npc: 'zg_mila', how: 'Mila je u svojoj slastičarnici u sredini gradića.' },
    ],
    reward: { bones: 130, xp: 180, treat: 'psecikolac', qty: 3 },
    done: 'Svi štenci su na večeri.',
  },
];
export const ZG_ACHIEVEMENTS = [
  { id: 'zg_gost', icon: '🏰', name: 'Purger na četiri šape', desc: 'Dođi u Zagreb.' },
  { id: 'zg_uspinjaca', icon: '🚡', name: 'Šezdeset i šest metara', desc: 'Vozi se zagrebačkom uspinjačom.' },
  { id: 'zg_docek', icon: '🎆', name: 'Pod svjetlima dronova', desc: 'Dočekaj novu 2027. godinu na Trgu u Zagrebu ili Brodu.' },
  { id: 'zg_sladokusac', icon: '🍩', name: 'Adventski sladokusac', desc: 'Probaj deset različitih adventskih poslastica.' },
];

// Pseći gradić: kućice u parku Ribnjak [x, z, okret, boja zida, boja krova]
export const KUCICE = [
  [88, -186, 0.7, 0xf4d8a0, 0xc8282c], [98, -200, 0.2, 0xbfe0ea, 0x3a6ab0], [111, -204, -0.2, 0xf4c0cc, 0xb03a6a], [126, -192, -0.9, 0xd0e8b8, 0x3f8a46],
  [128, -176, -1.4, 0xf6e6b0, 0xd87a2a], [122, -160, -2.1, 0xd8c8ee, 0x6a4a9a], [91, -155, 2.3, 0xf2d0b0, 0xa84a2a], [93.5, -172, 1.7, 0xc8ecd8, 0x2f7a6a],
  [104, -222, 0.1, 0xf4e0c0, 0x8a3a3a], [90, -210, 0.6, 0xc0d4f0, 0x2f4a8a], [122, -216, -0.5, 0xf6cfa0, 0xc05a2a], [112, -128, 3, 0xf0c8d8, 0xc0305a],
].map(([x, z, ry, zid, krov]) => ({ x, z, ry, zid, krov }));
export const GRADIC = { x: 108, z: -182 };
