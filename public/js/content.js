// Svi podaci o svijetu: psi, likovi, questovi, postignuća, zone.
// Koordinate: +x = istok, +z = jug (prema Savi), y = gore.

import { dodajRazine } from './napredak-podaci.js';
import { RIJETKOSTI, sNadenim } from './oprema-podaci.js';
import { mojPasDef, ZADANI_IZGLED } from './mojpas.js';
import { DILJ_NPCS, DILJ_QUESTS, DILJ_ACHIEVEMENTS, DILJ_ITEMS } from './dilj-sadrzaj.js';
import { TAJNE_ACHIEVEMENTS } from './tajne-sadrzaj.js';
import { IGRE_NPCS, IGRE_QUESTS, IGRE_ACHIEVEMENTS } from './igrice-sadrzaj.js';
import { ZABAVA_NPCS, ZABAVA_QUESTS, ZABAVA_ACHIEVEMENTS } from './zabava-sadrzaj.js';
// Dilj gora (regija za istraživanje): sadržaj je u dilj-sadrzaj.js
export { DILJ_ZONES, DILJ_SPAWN, DILJ_BONES, DILJ_NPCS, DILJ_QUESTS } from './dilj-sadrzaj.js';
import { DUB_NPCS, DUB_QUESTS, DUB_ACHIEVEMENTS, DUB_FAST_TRAVEL } from './dungeoni-sadrzaj.js';
import { POHOD_NPCS, POHOD_QUESTS, POHOD_ACHIEVEMENTS, POHOD_ITEMS, POHOD_REGION_INFO, POHOD_FAST_TRAVEL } from './pohod-sadrzaj.js';
// Pohodi čopora (predvorje, nasumične tamnice i co-op svjetovi): sadržaj je u pohod-sadrzaj.js
export { PREDVORJE_ZONES, PREDVORJE_SPAWN, POHOD_ZONES, POHOD_SPAWN, POHOD_ULAZ } from './pohod-sadrzaj.js';
import { PAPUK_NPCS, PAPUK_QUESTS, PAPUK_ACHIEVEMENTS, PAPUK_ITEMS } from './papuk-sadrzaj.js';
// Papuk (zimska regija, snježni sportovi, Zimske igre): sadržaj je u papuk-sadrzaj.js
export { PAPUK_ZONES, PAPUK_SPAWN, PAPUK_BONES, PAPUK_NPCS, PAPUK_QUESTS } from './papuk-sadrzaj.js';
import { DV_NPCS, DV_QUESTS, DV_ACHIEVEMENTS, DV_FAST_TRAVEL, DV_REGION_INFO } from './divljina-sadrzaj.js';
// Divljina (otvoreni svijet s gradnjom, grebanjem i izradom): sadržaj je u divljina-sadrzaj.js
export { DV_ZONES, DV_SPAWN, DV_NPCS, DV_QUESTS } from './divljina-sadrzaj.js';
// Deset tamnica u Divljini: podaci su u tamnice-divljine-podaci.js, zagonetke u tamnice-divljine.js
import { DVT_NPCS, DVT_QUESTS, DVT_ACHIEVEMENTS, DVT_ITEMS, DVT_REGION_INFO, DVT_FAST_TRAVEL, DVT_IDS, DVT_LIMITS, DVT_FLAGS } from './tamnice-divljine-podaci.js';
export { DVT_ZONES, DVT_SPAWNS } from './tamnice-divljine-podaci.js';
import { SK_NPCS, SK_QUESTS, SK_ACHIEVEMENTS, SK_ITEMS, SK_FAST_TRAVEL, SK_REGION_INFO } from './sklonista-sadrzaj.js';
// Dolina skloništa (stvarna skloništa i njihovi psi): sadržaj je u sklonista-sadrzaj.js
export { SK_ZONES, SK_SPAWN, SK_NPCS, SK_QUESTS } from './sklonista-sadrzaj.js';
// Tržnice u sedam krajeva (trznice-sadrzaj.js) i dodatni koraci starijih questova (questovi-dodatak.js)
import { TRZ_NPCS, TRZ_QUESTS, TRZ_ACHIEVEMENTS, TRZ_ITEMS, TRZ_FAST_TRAVEL } from './trznice-sadrzaj.js';
import { DOG_ITEMS } from './trgovci-podaci.js';
import { razradiQuestove, dodajPamti } from './questovi-dodatak.js';
// Gajna (poplavni pašnjak uz Savu), Šuma Striborova (svijet iz knjige) i priča „Izgubljene stranice”
import { GJ_NPCS, GJ_QUESTS } from './gajna-sadrzaj.js';
import { ST_NPCS, ST_QUESTS } from './stribor-sadrzaj.js';
import { KRAJSKI_LIKOVI } from './krajska-podaci.js';
import { ZV_QUESTS, ZV_ITEMS, ZV_ACHIEVEMENTS, ZV_PAMTI } from './zvijezde-sadrzaj.js';
import { KN_NPCS, KN_QUESTS, KN_ITEMS, KN_ACHIEVEMENTS, KN_PAMTI, KN_KNJIGA } from './knjiga-sadrzaj.js';
export { GJ_ZONES, GJ_SPAWN, GJ_BONES } from './gajna-sadrzaj.js';
export { ST_ZONES, ST_SPAWN, ST_BONES } from './stribor-sadrzaj.js';
// Dolina basni: Relkovićeve basne i priče nadahnute Vitezovim zavičajem
import { BS_NPCS, BS_QUESTS, BS_ITEMS, BS_ACHIEVEMENTS, BS_REGION_INFO, BS_FAST_TRAVEL, BS_PAMTI } from './basne-sadrzaj.js';
export { BS_ZONES, BS_SPAWN, BS_BONES } from './basne-sadrzaj.js';
// Zagreb: glavni trg otvorenog svijeta
import { ZG_NPCS, ZG_QUESTS, ZG_ACHIEVEMENTS, ZG_REGION_INFO, ZG_FAST_TRAVEL } from './zagreb-sadrzaj.js';
import { ADVENT_TREATS } from './advent-podaci.js';
export { ZG_ZONES, ZG_SPAWN } from './zagreb-sadrzaj.js';

export const SPAWN = { x: 0, z: 20, ry: Math.PI };

export const DOGS = [
  {
    id: 'roxy',
    name: 'Roxy',
    breed: 'Sibirski husky',
    sex: 'ženka',
    age: '9 mjeseci',
    emoji: '🐺',
    perk: 'Brza kao vjetar, znatiželjna do kraja Korza.',
    bio: 'Mlada, brza i puna energije. Ništa je ne umara — osim kad treba sjediti mirno.',
    stats: { speed: 1.14, jump: 1.0, sniff: 0.95 },
    attrs: { snaga: 4, spretnost: 6, izdrzljivost: 5, njuh: 3, pamet: 3, sarm: 4 },
    accent: '#7fb5d8',
    colors: { coat: 0x94a3b3, light: 0xf2f4f5, dark: 0x414d5c, ear: 0x5b6675, eye: 0x6ec6ff, nose: 0x22262b },
    look: { pattern: 'husky', ears: 'erect', tail: 'curl', fluff: 1.05, size: 0.95 },
  },
  {
    id: 'mo',
    name: 'Mo',
    breed: 'Belgijski ovčar',
    sex: 'ženka',
    age: '12 godina',
    emoji: '🐕‍🦺',
    perk: 'Nos kao detektor i mudrost dvanaest godina.',
    bio: 'Iskusna dama. Ne trči bez razloga, ali kad treba naći trag — nema joj ravne.',
    stats: { speed: 0.9, jump: 0.95, sniff: 1.45 },
    attrs: { snaga: 3, spretnost: 3, izdrzljivost: 4, njuh: 7, pamet: 5, sarm: 3 },
    accent: '#d9a15b',
    colors: { coat: 0xa97844, light: 0xd9b98a, dark: 0x2c231d, ear: 0x3a2c22, eye: 0x6b4b2a, nose: 0x1e1915 },
    look: { pattern: 'malinois', ears: 'erect', tail: 'saber', fluff: 0.95, size: 0.98 },
  },
  {
    id: 'koda',
    name: 'Koda',
    breed: 'Belgijaner / mješanac',
    sex: 'muško',
    age: '2 godine',
    emoji: '🐶',
    perk: 'Snaga i skok — nigdje mu nije previsoko.',
    bio: 'Veliko srce u velikom tijelu. Ako negdje treba preskočiti ogradu, Koda je već s druge strane.',
    stats: { speed: 1.02, jump: 1.18, sniff: 1.0 },
    attrs: { snaga: 3, spretnost: 6, izdrzljivost: 4, njuh: 4, pamet: 4, sarm: 4 },
    accent: '#c98d63',
    colors: { coat: 0x8a6242, light: 0xe9ddc9, dark: 0x3b2b20, ear: 0x4a3527, eye: 0x3c2a1e, nose: 0x1d1712 },
    look: { pattern: 'patch', ears: 'semi', tail: 'saber', fluff: 1, size: 1.08 },
  },
  {
    id: 'rexe',
    name: 'Rexe',
    breed: 'Njemački ovčar',
    sex: 'ženka',
    age: '3 godine',
    emoji: '🐕',
    perk: 'Izdržljiva i pažljiva — pravi čuvar čopora.',
    bio: 'Mirna, jaka i uvijek na oprezu. Voli ljude, ne voli buku, a obožava Savu u sumrak.',
    stats: { speed: 1.06, jump: 1.02, sniff: 1.2 },
    attrs: { snaga: 6, spretnost: 4, izdrzljivost: 4, njuh: 5, pamet: 4, sarm: 2 },
    accent: '#a8834f',
    colors: { coat: 0xa5713f, light: 0xd8b184, dark: 0x2b2320, ear: 0x33261f, eye: 0x5a3a1f, nose: 0x1b1613 },
    look: { pattern: 'saddle', ears: 'big', tail: 'bushy', fluff: 1.05, size: 1.03 },
  },
  {
    id: 'balto',
    name: 'Balto',
    breed: 'Haski mješanac',
    sex: 'muško',
    age: '1 godina i 8 mjeseci',
    emoji: '🐾',
    perk: 'Izdržljiv kao saonice na snijegu — najbolji plivač u čoporu.',
    bio: 'Mladi haski mješanac koji je u Brod stigao iz azila. Bijela njuška, tamno sedlo na leđima i rep s crnim vrhom. Na kauču je prvak u spavanju, a vani ga nitko ne može zaustaviti.',
    stats: { speed: 1.08, jump: 1.06, sniff: 1.12, swim: 1.3 },
    attrs: { snaga: 5, spretnost: 4, izdrzljivost: 6, njuh: 4, pamet: 2, sarm: 4 },
    accent: '#5fb3a5',
    // prema Vedranovim fotografijama: krem-bijela njuška, prsa i noge, tamno sedlo sa sivim prijelazom,
    // polupreklopljene uši sa svjetlosmeđim vrhovima, gusti sivi rep s crnim vrhom, smeđe oči
    colors: { coat: 0xeee6d8, light: 0xfaf6ee, dark: 0x34363b, ear: 0xe2cba6, eye: 0x5a3a22, nose: 0x1a1a1c },
    look: { pattern: 'saddle', face: 'light', ears: 'fold', tail: 'bushy', tailColor: 0x8e8c87, saddleEdge: 0x8e8c87, fluff: 1.02, size: 1.05 },
  },
  // „Moj pas”: igrač ga napravi iz fotografija svog psa (mojpas.js, mojpaspanel.js). Izgled, ime i spol
  // dolaze od igrača; osobine su uravnotežene i iste za svakoga.
  {
    ...mojPasDef(ZADANI_IZGLED),
    name: 'Moj pas',
    breed: 'Tvoj pas iz fotografija',
    age: 'tvoj pas',
    perk: 'Pošalji fotografije svog psa i igraj s njim u Brodu.',
    bio: 'Igra iz tvojih fotografija napravi lika s bojama, ušima, repom i šarama tvog psa.',
    stats: { speed: 1.04, jump: 1.04, sniff: 1.1, swim: 1.05 },
    attrs: { snaga: 4, spretnost: 4, izdrzljivost: 5, njuh: 4, pamet: 4, sarm: 4 },
  },
];

export const ZONES = [
  { id: 'ivanin_vrt', name: 'Kuća Brlić i Ivanin vrt', rect: [-90, -6, -54, 25], color: '#b06a7a' },
  { id: 'most', name: 'Brodski most', rect: [62, 72, 80, 158], color: '#8c7a63' },
  { id: 'sava', name: 'Rijeka Sava', rect: [-130, 82, 130, 165], color: '#2f6f80' },
  { id: 'tvrdjava', name: 'Tvrđava Brod', rect: [-102, -86, -42, -28], color: '#7d6a55' },
  { id: 'samostan', name: 'Franjevački samostan', rect: [-48, -54, -20, -14], color: '#9c8a72' },
  { id: 'vrt', name: 'Vrt', rect: [-4, -80, 26, -52], color: '#5d7c3f' },
  { id: 'livada', name: 'Livada', rect: [54, 8, 100, 56], color: '#6d8a3c' },
  { id: 'riva', name: 'Riva uz Savu', rect: [-102, 56, 102, 82], color: '#b09a6f' },
  { id: 'trg', name: 'Trg pobjede', rect: [-26, -8, 26, 32], color: '#c8b58c' },
  { id: 'korzo', name: 'Korzo', rect: [-46, -13, 88, 7], color: '#cbb894' },
  { id: 'stari_grad', name: 'Stari grad', rect: [-130, -130, 130, 165], color: '#8f7f66' },
];

export const NPCS = [
  {
    id: 'ruza', name: 'Baka Ruža', role: 'susjeda s klupe', kind: 'human', emoji: '👵',
    x: 8, z: 17.5, ry: Math.PI, quest: 'naocale',
    look: { shirt: 0x7d5a8c, pants: 0x40384a, skin: 0xe0b494, hair: 0xd9d4cc, scarf: 0xc4553f },
    idle: [
      'Ej, dušo... jesi ti Buco? Ne, ne... Buco je bio veći.',
      'Korzo je bio puniji kad sam bila mlada. Sad su tu samo golubovi i ti.',
      'Ako nešto izgubim, znaš gdje sam — na klupi, s rukama u krilu.',
    ],
    intro: [
      'Joj, dušo draga, dobro da si {došao|došla}. Spotaknula sam se kod fontane i sve mi se rasulo: naočale, kutija i lančić. Sad ne vidim ni svoj nos.',
      'Bez njih ne mogu ni na placu, a kamoli doma. Bila bih ti zahvalna cijelu večer... i sutra.',
      'Pogledaj okolo: kod klupe, kod fontane, možda kod placa. Vi psi imate nos za to.',
    ],
    thanks: [
      'Vidiš, vidiš! Sad te opet vidim — i {ljepši|ljepša} si nego što sam mislila.',
      'Uzmi ovo za sladoled. Dobar pas zaslužuje sladoled.',
    ],
    deliver: ['Buhtle od Stjepana? Joj, pa to je moj doručak. Stjepan zna da mi trebaju.'],
    story: ['Moja riječ je "dom". Cijeli život sam je tražila. Našla sam je na ovoj klupi.'],
    busy: ['Naočale, dušo, naočale! Bez njih sam kao bez očiju. Što i jesam, zapravo.'],
  },
  {
    id: 'stjepan', name: 'Pekar Stjepan', role: 'pekar na Korzu', kind: 'human', emoji: '🧑‍🍳',
    x: 26, z: -9.5, ry: 0, quest: 'buhtle',
    look: { shirt: 0xf0e6d2, pants: 0x3b3a38, skin: 0xd8a179, hair: 0x3a2a1e, apron: 0xd8cfbc },
    idle: [
      'Buhtle izlaze iz peći u pet. Ako dođeš u pet, dođi s njuškom.',
      'Korzo bez mirisa svježeg kruha nije Korzo.',
      'Znaš onaj osjećaj kad kruh još gori pod prstima? To je sreća.',
    ],
    intro: [
      'Dobro jutro, šape! Slušaj, imam tri vrećice buhtli, a dostavljač je dobio gripu.',
      'Odneseš ih baki Ruži na trgu, ribaru Jozi na rivi i djedu Luki u park. Sve po redu, i ne otvaraj vrećice! Znam ja kad se otvori.',
      'Kad vratiš prazne vrećice, čeka te nešto toplo.',
    ],
    thanks: [
      'Vidiš, zato te zovem kad treba nešto dostaviti. Njuška, noge i malo srca — to je recept.',
      'Evo, ovo je za tebe. I nemoj mi reći da psi ne jedu buhtle. Svi jedu buhtle.',
    ],
    deliver: ['Miris! To su Stjepanove buhtle, zar ne? Znao sam.'],
    busy: ['Tri vrećice, tri kuće: baka, ribar, djed. Samo hrabro.'],
  },
  {
    id: 'mica', name: 'Mačka Mica', role: 'kraljica Korza', kind: 'cat', emoji: '🐈',
    x: 54, z: -9.6, y: 0.52, ry: 0, quest: 'zvonce',
    look: { fur: 0x9a9a9a, light: 0xe8e4dc, eye: 0x86d06a },
    idle: [
      'Mrrr. Ne gledaj me. Nisam raspoložena.',
      'Ova klupa je moja. Sjedni na drugu.',
      'Psi. Uvijek u žurbi. Ja čekam da svijet dođe k meni.',
    ],
    intro: [
      'Ti... pas. Ne, ne bježi, trebam te.',
      'Ogrlica sa zvoncem mi je pukla. Bez zvonca ne mogu mirno spavati — ne čujem sebe kad hodam.',
      'Remen, kopča i zvonce su se razletjeli po Korzu. Ti imaš nos, ja imam dostojanstvo. Nađi sve tri stvari i zvat ću te prijateljem. Samo nemoj nikome reći.',
    ],
    thanks: [
      'Zvonce! Čuješ? Mrrr. To je moj zvuk.',
      'Dobro. Od sada smiješ proći pored moje klupe bez lajanja. Dogovoreno.',
    ],
    deliver: ['...Zvonce? Daj ovamo. Polako. Ne diši mi u lice.'],
    busy: ['Zvonce. Okruglo, zlatno, zvuči. Kako to ne razumiješ?'],
  },
  {
    id: 'lora', name: 'Papiga Lora', role: 'kroničarka Korza', kind: 'parrot', emoji: '🦜',
    x: 47, z: 1.4, ry: Math.PI, quest: 'rijeci',
    look: { body: 0x4caf50, wing: 0x2d7d46, head: 0xf2d04b, beak: 0xe08a2e, eye: 0x222222 },
    idle: [
      'Lora! Lora! ...Dobar dan, dobar dan!',
      'Čula sam sve. SVE. Samo se pravim da ne slušam.',
      'Papiga ponavlja. Papiga pamti. To je razlika.',
    ],
    intro: [
      'Krrra! Novi pas! Ti si novi pas!',
      'Ja skupljam riječi. Sve što ljudi kažu — ja zapamtim. Ali nedostaju mi dobre riječi.',
      'Popričaj s četiri Brođanina i donesi mi njihove riječi: poštara Marka, baku Ružu, djeda Luku i ribara Jozu. Onda ću znati cijeli grad.',
    ],
    thanks: [
      'Krrra! Sad znam: "dom", "more", "strpljenje" i "dobro jutro". To je cijeli Brod u četiri riječi.',
      'Zapamtit ću i tebe, pas. Ti si riječ "prijatelj".',
    ],
    busy: ['Četiri riječi! Marko, Ruža, Luka, Jozo! Krrra!'],
  },
  {
    id: 'jozo', name: 'Ribar Jozo', role: 'ribar sa Save', kind: 'human', emoji: '🎣',
    x: 30, z: 73.5, ry: Math.PI, quest: 'mreza',
    look: { shirt: 0x3f6f80, pants: 0x35404a, skin: 0xc99064, hair: 0x9c9c9c, hat: 0x5c6f4a },
    idle: [
      'Sava je jutros bila mirna kao staklo. Zato nitko ništa nije upecao.',
      'Kad sam bio mlad, ovdje je bilo soma kao blata. Sad ja pričam, soma nema.',
      'Riba ne pita koliko je sati. Zato je ribolov dobar za živce.',
    ],
    intro: [
      'Aaaa, pas! Baš mi trebaš. Mreža mi se zamrsila — tri čvora, ne mogu sam.',
      'Prođi po rivi, nađi tri zamršena mjesta i razveži ih. Ja ću držati drugi kraj, ne brini.',
      'Ako upadneš u Savu, ne brini — Brod te uvijek izbaci na obalu.',
    ],
    thanks: [
      'Evo ti riba! ...Šala, evo ti kosti. Riba je za mene, kosti za tebe. Pravedno.',
      'Ovaj grad zna cijeniti dobar rad. I dobre šape.',
    ],
    deliver: ['Buhtle! Stjepan se sjetio starog Joze. Neka ga Sava čuva.'],
    story: ['Moja riječ je "more". Mi Brođani nemamo more, imamo Savu. Ali riječ je ista.'],
    busy: ['Tri čvora, tri. Riva je dugačka, ali ti imaš četiri noge.'],
  },
  {
    id: 'ivan', name: 'Čuvar Ivan', role: 'čuvar Tvrđave Brod', kind: 'human', emoji: '🛡️',
    x: -45.5, z: -58, ry: -Math.PI / 2, quest: 'kljucevi',
    look: { shirt: 0x5a5140, pants: 0x3a3833, skin: 0xd7a97f, hair: 0x574a3a, hat: 0x2f3a44 },
    idle: [
      'Tvrđava stoji 300 godina. Ti ćeš izdržati jedan obilazak.',
      'Ne diraj topove. Znam da izgledaju pozivno.',
      'Zidine pamte više od ljudi. Samo treba slušati.',
    ],
    intro: [
      'Stani! ...Dobro, pas. Slušaj. Tri ključa tvrđave su se izgubila kad je zadnji put padala kiša.',
      'Jedan je kod bastiona, jedan u dvorištu, jedan... negdje gdje bi ga pas našao, a čovjek ne.',
      'Nađi ih i otvorit ću ti staru blagovaonicu. Unutra je nešto što Brod čuva od 18. stoljeća.',
    ],
    thanks: [
      'Vidiš? Tvrđava pamti one koji je čuvaju. Od danas si i ti jedan od njih.',
      'Stari kapetan bi ti dao medalju. Ja ti dajem kosti iz tvrđavske kuhinje, to psu više vrijedi.',
    ],
    busy: ['Ključevi: bastion, dvorište i jedno mjesto koje samo nos može naći.'],
  },
  {
    id: 'zeko', name: 'Zec Zeko', role: 'vrtlar amater', kind: 'rabbit', emoji: '🐇',
    x: 10, z: -60, ry: +Math.PI, quest: 'mrkve',
    look: { fur: 0xb08a63, light: 0xefe3d2, eye: 0x3b2b1d },
    idle: [
      'Pssst! Ne diži glas. Tikvan spava.',
      'Ja sam zec. Zeko. Originalno ime, znam.',
      'Mrkva je najpoštenije povrće. Raste pod zemljom, ne hvali se.',
    ],
    intro: [
      'Hej! Hej, pas! Ne, ne bojim se. Malo se bojim.',
      'Mrkve su mi zrele, a ja imam male šapice. Iskopaj pet mrkvi — duboko, ne površno! — i podijelit ćemo.',
      'Ali pazi: samo pet. Ne šest. Šest je pohlepa.',
    ],
    thanks: [
      'Vidiš? Suradnja. Ti kopaš, ja jedem. Mislim, mi jedemo.',
      'Uzmi četiri. Ne, uzmi pet. Danas si {dobar|dobra}.',
    ],
    busy: ['Pet mrkvi. Ne šest. Ali ni četiri. Pet je savršen broj.'],
  },
  {
    id: 'sarac', name: 'Konj Šarac', role: 'konj s livade', kind: 'horse', emoji: '🐴',
    x: 70, z: 26, ry: Math.PI, quest: 'jabuke',
    look: { body: 0x6b4b33, mane: 0x2b211a, muzzle: 0xc9a583 },
    idle: [
      'Hmph.',
      'Ja sam Šarac. Ne trebam ništa. Samo stojim i izgledam dobro.',
      '...Dobro, trebam jabuke.',
    ],
    intro: [
      'Ti si {mali|mala}. Ja sam velik. Ali glad je ista.',
      'Jabuke su pale s drveća po livadi. Donesi mi četiri i pustit ću te da mi priđeš bez straha.',
      'Pazi na stršljenove. Ja sam već naučio.',
    ],
    thanks: [
      'Hmph. Dobre jabuke. Ti si... u redu, pas.',
      'Ako ikad trebaš nekoga da te nosi, ne mogu. Ali mogu te gledati s visine. To je nešto.',
    ],
    busy: ['Četiri jabuke. Ne tri. Četiri. Konji ne pregovaraju.'],
  },
  {
    id: 'luka', name: 'Djed Luka', role: 'čuvar parka', kind: 'human', emoji: '👴',
    x: -30, z: 52, ry: Math.PI, quest: 'sjenke', quest2: 'brodska_noc',
    look: { shirt: 0x6e6a52, pants: 0x46443c, skin: 0xd9ac86, hair: 0xdadada, hat: 0x8a7a5e },
    idle: [
      'Park je moj dnevni boravak. Samo bez televizora.',
      'Sjedni, odmori. Pas koji ne odmara, ne uživa.',
      'Sava miriše najbolje pred kišu. Ne propusti to.',
    ],
    intro: [
      'Ej, {mladi|mlada}! Noću se po parku šuljaju tri sjene. Mačke nisu, psi nisu... nešto između.',
      'Zalaj na njih — glasno, iz trbuha! Sjene ne podnose lavež dobrog psa.',
      'Kad ih otjeraš, park će opet biti naš.',
    ],
    thanks: [
      'Vidiš kako park diše kad se nitko ne boji? To je mir. Zapamti ga.',
      'Sjedni sa mnom. Ne moraš ništa. Samo budi tu.',
    ],
    deliver: ['Buhtle! Stjepan zna da djed u parku zaboravi doručkovati. Hvala ti, mladi.'],
    story: ['Moja riječ je "strpljenje". Park te nauči. Sava te nauči još više.'],
    busy: ['Tri sjene u parku. Laj, i ne štedi glas.'],
  },
  {
    id: 'marko', name: 'Poštar Marko', role: 'poštar', kind: 'human', emoji: '📮',
    x: -12, z: 34, ry: Math.PI / 2,
    look: { shirt: 0xd6b23f, pants: 0x3f4d63, skin: 0xdcae85, hair: 0x3b2a1f, bag: 0x8a5b3a },
    idle: [
      'Nosim pisma po cijelom Brodu. Ponekad i sebi, da se ne osjećam zaboravljeno.',
      'Ako tražiš nekoga, pitaj mene. Ja znam sva vrata.',
      'Korzo, tvrđava, riva, livada... sve je blizu kad imaš dobre noge.',
    ],
    story: ['Moja riječ je "dobro jutro". Najljepša riječ koju poštar može čuti.'],
  },
  {
    id: 'trener', name: 'Trener Boris', role: 'trener na livadi', kind: 'human', emoji: '🏃',
    x: 57, z: 33, ry: 0.6, region: 'brod', training: true,
    look: { shirt: 0xd45a3a, pants: 0x2f3a46, skin: 0xd8a179, hair: 0x2b211a, hat: 0x3f7d6e },
    idle: [
      'Trening je kao buhtla: teško počinje, a poslije je slađe.',
      'Pet obruča. Jedan nos. Nema izgovora.',
      'Pas koji vježba, pas je koji zna kamo ide.',
    ],
    trainingLines: [
      'Hoćeš trening? Pet obruča, 60 sekundi. Prođi kroz sve po redu! Prvih pet treninga daje i bod za stablo vještina.',
      'Možeš vježbati svaku minutu. Pamet u šape!',
    ],
  },
  {
    id: 'kapetan', name: 'Kapetan Šime', role: 'kapetan broda', kind: 'human', emoji: '⚓',
    x: 87, z: 79, ry: Math.PI, region: 'brod', requiresFlag: 'ship', travel: 'poloj',
    look: { shirt: 0x2f5d7a, pants: 0x26313a, skin: 0xd9a97e, hair: 0xe0e0e0, hat: 0x1f3a52, scarf: 0xf2f2f2 },
    idle: [
      'Brod je stigao. Sava je noćas bila dobra prema nama.',
      'Poloj? Ma tamo su komarci veći od pasa. Ali lijepo je.',
    ],
  },
];

// ------------------------------------------------------------------ QUESTI
// tipovi koraka:
//  spots  — pokupi/skopaj označena mjesta (spots, count)
//  talk   — razgovaraj s NPC-om (npc)
//  talkMany — razgovaraj s više različitih NPC-a (targets, count)
//  bark   — otjeraj sjene lavežom (targets, count)
//  reach  — dođi na mjesto (x, z, r)
export const QUESTS = [
  {
    id: 'naocale', title: 'Naočale bake Ruže', giver: 'ruza',
    text: 'Ruža ne vidi ni svoj nos. Nađi njezine naočale, kutiju i lančić oko Trga pobjede i vrati ih.',
    steps: [
      { type: 'spots', title: 'Pronađi naočale, kutiju i lančić', spots: [
        { x: 13, z: 5, label: 'naočale' }, { x: -14, z: 21, label: 'kutija za naočale' }, { x: 19, z: 23, label: 'lančić za naočale' },
      ], count: 3 },
      { type: 'talk', title: 'Vrati naočale Ruži', npc: 'ruza' },
    ],
    reward: { bones: 80, xp: 70 },
    done: 'Baka Ruža opet vidi. I svi u Brodu to sad znaju.',
  },
  {
    id: 'buhtle', title: 'Buhtle za cijeli Brod', giver: 'stjepan',
    text: 'Stjepan ima tri vrećice toplih buhtli, a dostavljač je dobio gripu. Raznesi ih po gradu.',
    steps: [
      { type: 'talkMany', title: 'Odnesi buhtle susjedima', targets: ['ruza', 'jozo', 'luka'], count: 3 },
      { type: 'talk', title: 'Vrati se Stjepanu', npc: 'stjepan' },
    ],
    reward: { bones: 100, xp: 90 },
    done: 'Cijeli Brod je jutros mirisao na buhtle. Zasluga je tvoja.',
  },
  {
    id: 'zvonce', title: 'Zvonce mačke Mice', giver: 'mica',
    text: 'Micina ogrlica sa zvoncem je pukla na Korzu. Nađi zvonce, remen i kopču.',
    steps: [
      { type: 'spots', title: 'Pronađi dijelove Micine ogrlice', spots: [
        { x: 40, z: 4, label: 'zvonce' }, { x: 59, z: -2.5, label: 'remen ogrlice' }, { x: 36, z: -5, label: 'kopča ogrlice' },
      ], count: 3 },
      { type: 'talk', title: 'Vrati zvonce Mici', npc: 'mica' },
    ],
    reward: { bones: 85, xp: 80 },
    done: 'Mica te od sada pušta pored svoje klupe. To je, vjeruj, velika čast.',
  },
  {
    id: 'rijeci', title: 'Lorine riječi', giver: 'lora',
    text: 'Papiga Lora skuplja riječi Brođana. Popričaj s četvero ljudi i donesi joj njihove riječi.',
    steps: [
      { type: 'talkMany', title: 'Pitaj ljude za njihovu riječ', targets: ['marko', 'ruza', 'luka', 'jozo'], count: 4 },
      { type: 'talk', title: 'Donesi riječi Lori', npc: 'lora' },
    ],
    reward: { bones: 90, xp: 85 },
    done: 'Lora sad zna četiri riječi koje opisuju Brod. I tvoje ime.',
  },
  {
    id: 'mreza', title: 'Jožina mreža', giver: 'jozo',
    text: 'Ribaru Jozi se mreža zamrsila na tri mjesta duž rive. Razveži čvorove.',
    steps: [
      { type: 'spots', title: 'Razveži čvorove na mreži uz rivu', spots: [
        { x: 18, z: 78.5, label: 'čvor' }, { x: 45, z: 79, label: 'čvor' }, { x: 5, z: 72, label: 'čvor' },
      ], count: 3 },
      { type: 'talk', title: 'Javi Jozi', npc: 'jozo' },
    ],
    reward: { bones: 95, xp: 85 },
    done: 'Mreža je suha i složena. Jozo će sutra opet pričati o somovima.',
  },
  {
    id: 'kljucevi', title: 'Tri ključa Tvrđave', giver: 'ivan',
    text: 'Čuvar Ivan traži tri izgubljena ključa tvrđave. Jedan je "tamo gdje samo nos može naći".',
    steps: [
      { type: 'spots', title: 'Nađi ključeve', spots: [
        { x: -57, z: -50, label: 'ključ' }, { x: -85, z: -46, label: 'ključ' }, { x: -79, z: -71, label: 'ključ' },
      ], count: 3 },
      { type: 'talk', title: 'Vrati ključeve Ivanu', npc: 'ivan' },
    ],
    reward: { bones: 120, xp: 110 },
    done: 'Vrata stare blagovaonice su otvorena. Tvrđava te pamti.',
  },
  {
    id: 'mrkve', title: 'Zekine mrkve', giver: 'zeko',
    text: 'Zeko ne može iskopati pet zrelih mrkvi svojim malim šapicama. Pomozi mu u vrtu.',
    steps: [
      { type: 'dig', title: 'Iskopaj mrkve', spots: [
        { x: 6, z: -64, label: 'mrkva' }, { x: 12.5, z: -66, label: 'mrkva' }, { x: 8, z: -70, label: 'mrkva' },
        { x: 15, z: -61, label: 'mrkva' }, { x: 4, z: -58.5, label: 'mrkva' },
      ], count: 5 },
      { type: 'talk', title: 'Donesi mrkve Zeki', npc: 'zeko' },
    ],
    reward: { bones: 90, xp: 80 },
    done: 'Mrkve su iskopane, podijeljene i pojedene u rekordnom roku.',
  },
  {
    id: 'jabuke', title: 'Jabuke za Šarca', giver: 'sarac',
    text: 'Konj Šarac ne želi jesti s poda. Donesi mu četiri jabuke s livade.',
    steps: [
      { type: 'spots', title: 'Pokupi jabuke', spots: [
        { x: 62, z: 16, label: 'jabuka' }, { x: 78, z: 12, label: 'jabuka' },
        { x: 86, z: 34, label: 'jabuka' }, { x: 66, z: 42, label: 'jabuka' },
      ], count: 4 },
      { type: 'talk', title: 'Donesi jabuke Šarcu', npc: 'sarac' },
    ],
    reward: { bones: 100, xp: 85 },
    done: 'Šarac te gleda s visine. To je, kod konja, jednako zagrljaju.',
  },
  {
    id: 'sjenke', title: 'Sjene u parku', giver: 'luka',
    text: 'Djed Luka tvrdi da se po parku noću šuljaju tri sjene. Zalaj na njih i otjeraj ih.',
    steps: [
      { type: 'bark', title: 'Otjeraj sjene lavežom', how: 'Sjene su tamni likovi s ljubičastim sjajem u parku. Priđi im blizu i zalaj ([B]).', targets: [
        { x: -38, z: 44 }, { x: -22, z: 58 }, { x: -34, z: 62 },
      ], count: 3 },
      { type: 'talk', title: 'Javi djedu Luki', npc: 'luka' },
    ],
    reward: { bones: 130, xp: 120 },
    done: 'Park je tih. Samo lišće i Sava. Sjena se više nitko ne boji.',
  },
  {
    id: 'brodska_noc', title: 'Brod dolazi', giver: 'luka',
    text: 'Djed Luka zna staru brodsku priču: brod pristaje samo kad ga dva psa zajedno pozovu s mosta. Trebaju ti prijatelj (ili djedov pas Bundaš) i tri zajednička izazova.',
    require: { quests: 9 }, requirePlayers: 2, finale: true, coop: true, soloOk: true,
    steps: [
      { type: 'coopPlates', title: 'Stanite na dvije daske mosta (3 s)', how: 'Ti stani na jednu dasku, a prijatelj (ili djedov pas Bundaš) na drugu. Ostanite stajati 3 sekunde.', plates: [{ x: 66, z: 96 }, { x: 74, z: 96 }], hold: 3 },
      { type: 'coopBark', title: 'Zalajte zajedno kod dva zvona', how: 'Stani kod jednog zvona i zalaj ([B]). Prijatelj (ili Bundaš) mora zalajati kod drugog zvona u isto vrijeme.', bells: [{ x: 66, z: 104 }, { x: 74, z: 104 }], window: 5 },
      { type: 'coopCenter', title: 'Stanite zajedno na sredinu mosta (4 s)', how: 'Oba psa stanu u svjetleći krug na sredini mosta i ostanu u njemu 4 sekunde.', x: 70, z: 110, r: 5.5, hold: 4 },
    ],
    reward: { bones: 600, xp: 500, skillPoint: 1 },
    done: 'Brod je pristao uz most. Put do Poloja je otvoren!',
    intro: [
      'Ej, {mladi|mlada}! Osjetio sam te — cijeli Brod je tvoj prijatelj. Ali ovo zadnje ne ide sam.',
      'Stara priča kaže: kad dva psa stanu na dvije daske mosta, zalaju na dva zvona i sretnu se na sredini — brod dolazi.',
      'Pozovi prijatelja. Ako nikoga nema, moj stari Bundaš će stati uz tebe — on zna svaku dasku tog mosta.',
    ],
    thanks: ['Vidiš? Dva srca, jedan most. Brod je tu.', 'Ukrcaj se kad si {spreman|spremna}. Poloj čeka.'],
  },
];

export const ACHIEVEMENTS = [
  { id: 'prvi_korak', icon: '🐾', name: 'Prvi njuškic', desc: 'Dovrši svoj prvi quest.' },
  { id: 'majstor', icon: '🔨', name: 'Mali majstor', desc: 'Izradi nešto u radionici (J).' },
  { id: 'darezljiv', icon: '🎁', name: 'Darežljiva šapa', desc: 'Pokloni nešto drugom igraču.' },
  { id: 'trgovac', icon: '🤝', name: 'Pošten trgovac', desc: 'Razmijeni stvari s drugim igračem.' },
  { id: 'katakombe', icon: '🏺', name: 'Čuvar katakombi', desc: 'Otvori škrinju u Katakombama Tvrđave.' },
  { id: 'katakombe_coop', icon: '🤝', name: 'Zajedno do blaga', desc: 'Otvori škrinju katakombi s barem još jednim psom.' },
  { id: 'katakombe_sam', icon: '💪', name: 'Sam kroz tamu', desc: 'Prođi katakombe bez ikoga, samo svojom snagom i pameću.' },
  { id: 'izazov_trk', icon: '⚡', name: 'Munja s Rive', desc: 'Osvoji zlato u Sprintu po Rivi.' },
  { id: 'izazov_skok', icon: '🔔', name: 'Do samog neba', desc: 'Zazvoni zlatnim zvonom na vrhu Tornja spretnosti.' },
  { id: 'izazov_plivanje', icon: '🐬', name: 'Savska strijela', desc: 'Osvoji zlato u Savskom maratonu.' },
  { id: 'labirint', icon: '🌽', name: 'Zlatni klip', desc: 'Pronađi zlatni klip u srcu kukuruznog labirinta.' },
  { id: 'labirint_coop', icon: '🤝', name: 'Kukuruzna ekipa', desc: 'Prođi kukuruzni labirint s barem još jednim psom.' },
  { id: 'labirint_brzo', icon: '⏱️', name: 'Brži od vjetra', desc: 'Prođi cijeli kukuruzni labirint za manje od 5 minuta.' },
  { id: 'trojac', icon: '🏅', name: 'Brodski trojac', desc: 'Osvoji barem srebro u trčanju, skoku i plivanju.' },
  { id: 'copor', icon: '🐕‍🦺', name: 'Čopor', desc: 'Igraj u isto vrijeme s barem još jednim psom.' },
  { id: 'istrazivac', icon: '🗺️', name: 'Istraživač Broda', desc: 'Posjeti svih 10 zona grada.' },
  { id: 'plivac', icon: '🌊', name: 'Savski plivač', desc: 'Uđi u Savu i zaplivaj.' },
  { id: 'lajavac', icon: '🔊', name: 'Lavežljivac', desc: 'Zalaj 25 puta. Glasno.' },
  { id: 'trkac', icon: '🏃', name: 'Brze šape', desc: 'Pređi 1000 metara u sprintu.' },
  { id: 'prijatelj_macaka', icon: '🐈', name: 'Mačji prijatelj', desc: 'Dovrši quest mačke Mice.' },
  { id: 'skupljac', icon: '🦴', name: 'Skupljač kostiju', desc: 'Pokupi 20 kostiju razbacanih po svijetu.' },
  { id: 'sveznalica', icon: '⭐', name: 'Srce Broda', desc: 'Dovrši sve questove u gradu.' },
  { id: 'posada', icon: '🚢', name: 'Posada', desc: 'Zajedno s prijateljem prizovi brod na most.' },
  { id: 'putnik', icon: '⛵', name: 'Putnik', desc: 'Prvi put preplovi Savu do Poloja.' },
  { id: 'polojar', icon: '🧭', name: 'Polojar', desc: 'Posjeti sve zone Poloja.' },
  { id: 'opremljen', icon: '🎒', name: 'Opremljen', desc: 'Skupi 5 različitih komada opreme.' },
  { id: 'modna_ikona', icon: '🎩', name: 'Modna ikona', desc: 'Nosi opremu u svih pet slotova.' },
  { id: 'sladokusac', icon: '🍬', name: 'Sladokusac', desc: 'Pojedi 5 poslastica.' },
  { id: 'trener', icon: '🏅', name: 'Trener', desc: 'Završi trening na livadi.' },
  { id: 'mudrac', icon: '🦉', name: 'Mudrac s Poloja', desc: 'Riješi sve Sovine zagonetke.' },
  { id: 'biker', icon: '🏍️', name: 'Biker', desc: 'Prođi u koloni do Ranča Ramarin.' },
  { id: 'rancer', icon: '🌾', name: 'Rancer', desc: 'Prvi put dođi na Ranč Ramarin.' },
  { id: 'povezan', icon: '📱', name: 'Pravi pas', desc: 'Poveži igru s aplikacijom Šapa po šapa (tipka P).' },
  { id: 'setac', icon: '🥾', name: 'Stvarni šetač', desc: 'Skupi 10 km stvarnih šetnji preko Šapa po šapa.' },
  { id: 'jahac', icon: '🐎', name: 'Jahač', desc: 'Dovrši jahanje kroz Ramarin.' },
  { id: 'pilot', icon: '✈️', name: 'Pilot', desc: 'Položi letački ispit kod Luke.' },
  { id: 'sportas', icon: '🏟️', name: 'Sportaš', desc: 'Pobijedi u polojskoj igri.' },
  { id: 'kozar', icon: '🐐', name: 'Kozar', desc: 'Vrati sve koze u tor.' },
  { id: 'heroj_azila', icon: '🧡', name: 'Heroj azila', desc: 'Dovrši glavnu priču „Put kući”.' },
  { id: 'glumac', icon: '🎭', name: 'Glumac', desc: 'Izvedi pet različitih pokreta psa (drži B, tipke 6–0 ili 🎭).' },
  { id: 'vrijedan', icon: '📅', name: 'Vrijedne šape', desc: 'Dovrši 10 dnevnih zadataka.' },
  { id: 'golfer', icon: '⛳', name: 'Pas-golfer', desc: 'Odigraj pas-golf na Ramarinu u paru ili bolje.' },
  { id: 'preskakac', icon: '🦘', name: 'Preskakač', desc: 'Preskoči 10 ograda ili živica.' },
  { id: 'kopac', icon: '⛏️', name: 'Kopač', desc: 'Iskopaj 25 rupa s blagom.' },
  { id: 'zbirka', icon: '🏺', name: 'Sakupljač', desc: 'Dovrši prvu zbirku.' },
  { id: 'sve_zbirke', icon: '🌟', name: 'Čuvar blaga', desc: 'Dovrši sve četiri zbirke.' },
  { id: 'dobri_pas', icon: '💝', name: 'Dobri pas', desc: 'Vrati vlasnicima 5 izgubljenih stvari.' },
  { id: 'rijetko', icon: '💎', name: 'Sretna šapa', desc: 'Iskopaj rijedak ili epski predmet.' },
  { id: 'vinogradar', icon: '🍇', name: 'Vinogradar', desc: 'Dođi u Brodsko vinogorje.' },
  { id: 'kokosar', icon: '🐔', name: 'Kokošar', desc: 'Vrati svih pet kokoši u kokošinjac.' },
  { id: 'kosara', icon: '🧺', name: 'Košara za azil', desc: 'Odnesi Stipinu košaru Vesni.' },
];
ACHIEVEMENTS.push(...DILJ_ACHIEVEMENTS, ...PAPUK_ACHIEVEMENTS, ...DV_ACHIEVEMENTS, ...DVT_ACHIEVEMENTS, ...SK_ACHIEVEMENTS);
ACHIEVEMENTS.push(...TAJNE_ACHIEVEMENTS);
ACHIEVEMENTS.push(...POHOD_ACHIEVEMENTS, ...DUB_ACHIEVEMENTS);
ACHIEVEMENTS.push(...IGRE_ACHIEVEMENTS);
ACHIEVEMENTS.push(...ZABAVA_ACHIEVEMENTS);
ACHIEVEMENTS.push(...TRZ_ACHIEVEMENTS);
ACHIEVEMENTS.push(...KN_ACHIEVEMENTS, ...ZV_ACHIEVEMENTS, ...BS_ACHIEVEMENTS, ...ZG_ACHIEVEMENTS);

export const BONES = [
  [-12, 8], [16, -3], [35, -2], [58, 4], [75, -7], [30, 40], [-6, 59], [-22, 62],
  [-40, 42], [-58, 10], [-84, -8], [-52, -70], [-84, -58], [-20, -62], [14, -72],
  [8, -45], [-30, -8], [46, 30], [66, 60], [88, 20], [20, 72], [70, 96], [-77, 66],
  [66, -36], [-95, 30], [-46, 74], [10, 34], [90, 44],
];

export const LEVELS = dodajRazine([
  { xp: 0, name: 'Štene' },
  { xp: 120, name: 'Mladi pas' },
  { xp: 300, name: 'Istraživač' },
  { xp: 550, name: 'Brodska šapa' },
  { xp: 850, name: 'Stari znalac' },
  { xp: 1200, name: 'Junak Korza' },
  { xp: 1600, name: 'Putnik' },
  { xp: 2100, name: 'Polojski mudrac' },
  { xp: 2700, name: 'Čuvar Save' },
  { xp: 3400, name: 'Brodska legenda' },
  // v1.11: više razina za veliko stablo vještina
  { xp: 4200, name: 'Kapetan čopora' },
  { xp: 5100, name: 'Majstor njuha' },
  { xp: 6100, name: 'Savski vuk' },
  { xp: 7200, name: 'Čuvar Tvrđave' },
  { xp: 8400, name: 'Gospodar šapa' },
  { xp: 9800, name: 'Zvijezda Posavine' },
  { xp: 11400, name: 'Heroj Broda' },
  { xp: 13200, name: 'Brodski mit' },
  { xp: 15200, name: 'Vječna legenda' },
  { xp: 17500, name: 'Pas od zlata' },
  // v1.23: razine 21–50 su u napredak-podaci.js
]);

// ==================================================================
//  PROŠIRENJE: oprema, poslastice, skillovi, treninzi, Poloj
// ==================================================================

export const POLOJ_ZONES = [
  { id: 'poloj_voda', name: 'Polojska voda', rect: [-130, 72, 130, 160], color: '#2f6f80' },
  { id: 'poloj_mlin', name: 'Stari mlin', rect: [-40, -62, -4, -34], color: '#7d6a55' },
  { id: 'poloj_blato', name: 'Blatna ravnica', rect: [26, -40, 62, 4], color: '#6b5a3f' },
  { id: 'poloj_suma', name: 'Vrbova šuma', rect: [-82, -40, -32, 8], color: '#3f6b3a' },
  { id: 'poloj_toranj', name: 'Toranj na obali', rect: [40, 16, 66, 48], color: '#8a7a5c' },
  { id: 'poloj_trgovina', name: 'Pet shop', rect: [4, 16, 22, 32], color: '#b08a5a' },
  { id: 'poloj_dock', name: 'Pristanište Poloj', rect: [-10, 50, 14, 72], color: '#b09a6f' },
  { id: 'poloj_selo', name: 'Selo Poloj', rect: [-34, 4, 34, 50], color: '#8f7f66' },
  { id: 'poloj', name: 'Poloj', rect: [-130, -90, 130, 160], color: '#6d8a3c' },
];

export const POLOJ_SPAWN = { x: 0, z: 56, ry: Math.PI };

export const POLOJ_BONES = [
  [-6, 48], [16, 40], [-26, 34], [30, 30], [10, 16], [-30, 8], [-58, -8], [-48, -24],
  [36, -8], [50, -22], [-18, -39], [53, 38], [62, 20], [-70, 20], [24, 54], [-42, 48],
  [6, 66], [-64, -32], [42, 44], [20, -34],
];

// škrinje: predmeti opreme i poslastice
export const CHESTS = [
  // Brod
  { id: 'b1', region: 'brod', x: -70, z: -72, item: 'hat_fisher' },
  { id: 'b2', region: 'brod', x: -37, z: 56, item: 'collar_rope' },
  { id: 'b3', region: 'brod', x: 92, z: 22, item: 'boots_sneakers' },
  { id: 'b4', region: 'brod', x: 10, z: 76, treat: 'riblja', qty: 2 },
  { id: 'b5', region: 'brod', x: 20, z: -78, treat: 'medenjak', qty: 2 },
  { id: 'b6', region: 'brod', x: 39, z: -58, item: 'glasses_sun' },
  { id: 'b7', region: 'brod', x: 86, z: 58, item: 'vest_rain' },
  { id: 'b8', region: 'brod', x: 70, z: 140, treat: 'zvjezdica', qty: 1 },
  { id: 'b9', region: 'brod', x: -84, z: 20, treat: 'kolacic', qty: 3 },
  // Poloj
  { id: 'p1', region: 'poloj', x: 6, z: 58, item: 'boots_rubber' },
  { id: 'p2', region: 'poloj', x: -58, z: -22, item: 'collar_bells' },
  { id: 'p3', region: 'poloj', x: 57, z: 36, item: 'hat_helmet' },
  { id: 'p4', region: 'poloj', x: 44, z: -26, item: 'glasses_read' },
  { id: 'p5', region: 'poloj', x: -30, z: -50, item: 'vest_pockets' },
  { id: 'p6', region: 'poloj', x: -66, z: 40, treat: 'suseno', qty: 3 },
  { id: 'p7', region: 'poloj', x: 28, z: 46, treat: 'buhtla', qty: 2 },
];

export const TREAT_SPAWNS = [
  // Brod
  { region: 'brod', x: 14, z: 20, treat: 'kolacic' },
  { region: 'brod', x: 53, z: 10, treat: 'riblja' },
  { region: 'brod', x: -20, z: 50, treat: 'medenjak' },
  { region: 'brod', x: 30, z: -37, treat: 'suseno' },
  { region: 'brod', x: 68, z: 46, treat: 'buhtla' },
  { region: 'brod', x: -60, z: 20, treat: 'kolacic' },
  { region: 'brod', x: 78, z: 78, treat: 'zvjezdica' },
  // Poloj
  { region: 'poloj', x: -11, z: 27, treat: 'riblja' },
  { region: 'poloj', x: 30, z: 10, treat: 'medenjak' },
  { region: 'poloj', x: 58, z: -10, treat: 'suseno' },
  { region: 'poloj', x: -41, z: -32, treat: 'kolacic' },
  { region: 'poloj', x: 0, z: 66, treat: 'buhtla' },
  { region: 'poloj', x: 18, z: 52, treat: 'zvjezdica' },
];

// ------------------------------------------------------------------ OPREMA
// Uz ovaj popis ITEMS[id] zna i nađene predmete s razinom i rijetkošću (oprema-podaci.js).
export const ITEMS = sNadenim({
  collar_rope: { id: 'collar_rope', slot: 'collar', name: 'Ogrlica od konopa', icon: '🪢', desc: 'Njuh +15%. Miris mora i trave.', stats: { sniff: 1.15 }, price: 120 },
  collar_silver: { id: 'collar_silver', slot: 'collar', name: 'Srebrna ogrlica', icon: '🔗', desc: 'XP +20%. Blista kao Sava u sumrak.', stats: { xp: 1.2 }, price: 260 },
  collar_bells: { id: 'collar_bells', slot: 'collar', name: 'Ogrlica sa zvečkama', icon: '🔔', desc: 'Lavež +30% dometa. Čuje se do Tvrđave.', stats: { bark: 1.3 }, price: 220 },
  vest_rain: { id: 'vest_rain', slot: 'vest', name: 'Kišni prsluk', icon: '🧥', desc: 'Plivanje +50% i plivanje te više ne umara.', stats: { swim: 1.5 }, flags: ['waterproof'], price: 240 },
  vest_pockets: { id: 'vest_pockets', slot: 'vest', name: 'Prsluk s džepovima', icon: '🎽', desc: '+4 mjesta u torbici.', stats: { bag: 4 }, price: 260 },
  vest_reflect: { id: 'vest_reflect', slot: 'vest', name: 'Reflektirajući prsluk', icon: '🦺', desc: 'Put koji nanjušiš ostane nacrtan na minimapi.', stats: {}, flags: ['reflect'], price: 180 },
  hat_fisher: { id: 'hat_fisher', slot: 'hat', name: 'Ribarska kapa', icon: '🧢', desc: 'Njuh +10%. Miriše na Jozu.', stats: { sniff: 1.1 }, price: 140 },
  hat_helmet: { id: 'hat_helmet', slot: 'hat', name: 'Kaciga', icon: '⛑️', desc: 'Snaga +1. Skok +15%. Za hrabre skakače.', attrs: { snaga: 1 }, stats: { jump: 1.15 }, price: 200 },
  hat_cap: { id: 'hat_cap', slot: 'hat', name: 'Šilterica', icon: '🧢', desc: 'Brzina +8%. Lagana kao pero.', stats: { speed: 1.08 }, price: 160 },
  glasses_read: { id: 'glasses_read', slot: 'glasses', name: 'Naočale za čitanje', icon: '👓', desc: 'Pamet +1. Otkivaju rune i skrivene tragove.', attrs: { pamet: 1 }, stats: {}, flags: ['read'], price: 300 },
  glasses_sun: { id: 'glasses_sun', slot: 'glasses', name: 'Sunčane naočale', icon: '🕶️', desc: 'XP +10%. Izgledaš kao zvijezda.', stats: { xp: 1.1 }, price: 220 },
  glasses_magnify: { id: 'glasses_magnify', slot: 'glasses', name: 'Lupa', icon: '🔍', desc: 'Kosti +20%. Sitno postaje veliko.', stats: { bones: 1.2 }, price: 240 },
  boots_rubber: { id: 'boots_rubber', slot: 'boots', name: 'Gumene čizme', icon: '🥾', desc: 'Blato te ne usporava.', stats: {}, flags: ['mud'], price: 200 },
  boots_sneakers: { id: 'boots_sneakers', slot: 'boots', name: 'Teniserke', icon: '👟', desc: 'Brzina +10%. Za brze šape.', stats: { speed: 1.1 }, price: 180 },
  vest_azil: { id: 'vest_azil', slot: 'vest', name: 'Prsluk volontera', icon: '🧡', desc: 'Šarm +1. Lavež +15%, brzina +5%. Nagrada iz azila — ne prodaje se.', attrs: { sarm: 1 }, stats: { bark: 1.15, speed: 1.05 } },
  collar_heart: { id: 'collar_heart', slot: 'collar', name: 'Ogrlica sa srcem', icon: '💛', desc: 'Šarm i Pamet +1. Njuh +20%, XP +10%. Mrvičin dar heroju azila.', attrs: { sarm: 1, pamet: 1 }, stats: { sniff: 1.2, xp: 1.1 } },
  boots_hiking: { id: 'boots_hiking', slot: 'boots', name: 'Planinarske čizme', icon: '🥾', desc: 'Snaga +1. Skok +20%. Drže te na zemlji.', attrs: { snaga: 1 }, stats: { jump: 1.2 }, price: 220 },
  boots_vine: { id: 'boots_vine', slot: 'boots', rarity: 'epic', name: 'Čizmice vinogradara', icon: '🥾', desc: 'Izdržljivost +1. Brzina +8%, njuh +8%, blato te ne usporava. Stipin dar.', attrs: { izdrzljivost: 1 }, stats: { speed: 1.08, sniff: 1.08 }, flags: ['mud'] },
  // nalazi iz svijeta (kopanje, zbirke) — ne prodaju se
  hat_straw: { id: 'hat_straw', slot: 'hat', rarity: 'rare', name: 'Slamnati šešir', icon: '👒', desc: 'XP +10%, brzina +4%. Iskopan na ranču.', stats: { xp: 1.1, speed: 1.04 } },
  charm_acorn: { id: 'charm_acorn', slot: 'charm', rarity: 'rare', name: 'Zlatni žir', icon: '🌰', desc: 'Njuh +1. Njuh +12%, kopanje 25% brže.', attrs: { njuh: 1 }, stats: { sniff: 1.12 }, flags: ['fastdig'] },
  charm_clover: { id: 'charm_clover', slot: 'charm', rarity: 'epic', name: 'Djetelina s četiri lista', icon: '🍀', desc: 'Šarm +1. Dvostruka šansa za rijetke nalaze i dijelove zbirki.', attrs: { sarm: 1 }, stats: {}, flags: ['lucky'] },
  charm_compass: { id: 'charm_compass', slot: 'charm', rarity: 'epic', name: 'Stari kompas', icon: '🧭', desc: 'Pamet +1. Rupe s blagom vidiš izdaleka i na minimapi.', attrs: { pamet: 1 }, stats: {}, flags: ['dowsing'] },
  charm_coin: { id: 'charm_coin', slot: 'charm', rarity: 'rare', name: 'Kovanica s Tvrđave', icon: '🪙', desc: 'Šarm +1. Kosti +15%, XP +5%. Nagrada zbirke „Stari Brod”.', attrs: { sarm: 1 }, stats: { bones: 1.15, xp: 1.05 } },
  charm_shell: { id: 'charm_shell', slot: 'charm', rarity: 'rare', name: 'Savska školjka', icon: '🐚', desc: 'Izdržljivost +1. Plivanje +30%, njuh +8%. Nagrada zbirke „Savsko blago”.', attrs: { izdrzljivost: 1 }, stats: { swim: 1.3, sniff: 1.08 } },
  charm_horseshoe: { id: 'charm_horseshoe', slot: 'charm', rarity: 'rare', name: 'Potkova sreće', icon: '🧲', desc: 'Spretnost +1. Skok +10%, brzina +5%. Nagrada zbirke „Ranč i nebo”.', attrs: { spretnost: 1 }, stats: { jump: 1.1, speed: 1.05 } },
  charm_truffle: { id: 'charm_truffle', slot: 'charm', rarity: 'epic', name: 'Tartufarski privjesak', icon: '🟤', desc: 'Njuh (osobina) +2. Njuh +25%, kopanje brže. Nagrada zbirke „Blago Vinogorja”.', attrs: { njuh: 2 }, stats: { sniff: 1.25 }, flags: ['fastdig'] },
  charm_katakombe: { id: 'charm_katakombe', slot: 'charm', rarity: 'epic', name: 'Ključ katakombi', icon: '🗝️', desc: 'Snaga +1, Pamet +1. Njuh +10%. Iz škrinje ispod Tvrđave.', attrs: { snaga: 1, pamet: 1 }, stats: { sniff: 1.1 } },
  hat_kukuruz: { id: 'hat_kukuruz', slot: 'hat', rarity: 'epic', name: 'Kukuruzni šešir', icon: '🌽', desc: 'Njuh +1, Pamet +1. Njuh +10%, XP +5%. Iz srca kukuruznog labirinta.', attrs: { njuh: 1, pamet: 1 }, stats: { sniff: 1.1, xp: 1.05 } },
  collar_trojac: { id: 'collar_trojac', slot: 'collar', rarity: 'epic', name: 'Ogrlica trojca', icon: '🏅', desc: 'Spretnost +1, Izdržljivost +1. Brzina +6%, skok +8%, plivanje +12%. Za srebro u sve tri discipline.', attrs: { spretnost: 1, izdrzljivost: 1 }, stats: { speed: 1.06, jump: 1.08, swim: 1.12 } },
  charm_star: { id: 'charm_star', slot: 'charm', rarity: 'legendary', name: 'Zvijezda Broda', icon: '🌟', desc: 'Sve osobine +1. Sve +8%. Za psa koji je skupio sve četiri zbirke.', attrs: { snaga: 1, spretnost: 1, izdrzljivost: 1, njuh: 1, pamet: 1, sarm: 1 }, stats: { speed: 1.08, jump: 1.08, sniff: 1.08, bark: 1.08, xp: 1.08, bones: 1.08, swim: 1.08 }, flags: ['lucky', 'dowsing'] },
  // izrađeno u radionici (zanat.js, J)
  collar_pletena: { id: 'collar_pletena', slot: 'collar', crafted: true, name: 'Pletena ogrlica', icon: '🧶', desc: 'Njuh +10%, XP +5%. Isplela ju je tvoja šapa u radionici.', stats: { sniff: 1.1, xp: 1.05 }, price: 140 },
  boots_cavlici: { id: 'boots_cavlici', slot: 'boots', rarity: 'rare', crafted: true, name: 'Čizmice s čavlićima', icon: '🥾', desc: 'Skok +12%, blato te ne usporava. Izrađene u radionici.', stats: { jump: 1.12 }, flags: ['mud'] },
  vest_kozni: { id: 'vest_kozni', slot: 'vest', rarity: 'rare', crafted: true, name: 'Kožni prsluk', icon: '🦺', desc: 'Izdržljivost +1. +2 mjesta u torbi, plivanje +10%.', attrs: { izdrzljivost: 1 }, stats: { bag: 2, swim: 1.1 } },
  hat_vjetar: { id: 'hat_vjetar', slot: 'hat', rarity: 'rare', crafted: true, name: 'Kapa vjetrenjača', icon: '🎩', desc: 'Brzina +6%, skok +6%. Na vrhu se vrti mala elisa.', stats: { speed: 1.06, jump: 1.06 } },
  glasses_kristal: { id: 'glasses_kristal', slot: 'glasses', rarity: 'epic', crafted: true, name: 'Kristalne naočale', icon: '🥽', desc: 'Pamet +1. Njuh +10%, čitaš rune i skrivene tragove.', attrs: { pamet: 1 }, stats: { sniff: 1.1 }, flags: ['read'] },
  charm_zvoncic: { id: 'charm_zvoncic', slot: 'charm', rarity: 'epic', crafted: true, name: 'Zvjezdani zvončić', icon: '🔔', desc: 'Šarm +1. Kosti +10%, dvostruka šansa za rijetke nalaze.', attrs: { sarm: 1 }, stats: { bones: 1.1 }, flags: ['lucky'] },
  collar_majstor: { id: 'collar_majstor', slot: 'collar', rarity: 'legendary', crafted: true, name: 'Ogrlica majstora', icon: '📿', desc: 'Sve osobine +1. XP +10%, brzina +5%. Tri utora za dragulje i rune.', attrs: { snaga: 1, spretnost: 1, izdrzljivost: 1, njuh: 1, pamet: 1, sarm: 1 }, stats: { xp: 1.1, speed: 1.05 } },
});
// nagrade sa staze razina (napredak-podaci.js) — ne prodaju se
Object.assign(ITEMS, {
  charm_putokaz: { id: 'charm_putokaz', slot: 'charm', rarity: 'rare', lvl: 15, name: 'Svjetleći putokaz', icon: '🔆', desc: 'Pamet +1. XP +8%, njuh +8%. Nagrada za 15. razinu.', attrs: { pamet: 1 }, stats: { xp: 1.08, sniff: 1.08 } },
  boots_munja: { id: 'boots_munja', slot: 'boots', rarity: 'epic', lvl: 25, name: 'Čizmice munje', icon: '⚡', desc: 'Spretnost +2. Brzina +10%, skok +8%, blato te ne usporava. Nagrada za 25. razinu.', attrs: { spretnost: 2 }, stats: { speed: 1.1, jump: 1.08 }, flags: ['mud'] },
  vest_zvjezdani: { id: 'vest_zvjezdani', slot: 'vest', rarity: 'epic', lvl: 35, name: 'Zvjezdani prsluk', icon: '🌌', desc: 'Izdržljivost +2. +4 mjesta u torbi, plivanje +25% i ne umara, kosti +8%. Nagrada za 35. razinu.', attrs: { izdrzljivost: 2 }, stats: { bag: 4, swim: 1.25, bones: 1.08 }, flags: ['waterproof'] },
  hat_kruna: { id: 'hat_kruna', slot: 'hat', rarity: 'legendary', lvl: 45, name: 'Kruna Posavine', icon: '👑', desc: 'Šarm +2, Pamet +1. XP +10%, kosti +12%. Nagrada za 45. razinu.', attrs: { sarm: 2, pamet: 1 }, stats: { xp: 1.1, bones: 1.12 } },
  collar_cuvar: { id: 'collar_cuvar', slot: 'collar', rarity: 'legendary', lvl: 50, name: 'Ogrlica čuvara Broda', icon: '🔱', desc: 'Sve osobine +2. Brzina, skok i njuh +8%, XP +12%. Nagrada za 50. razinu.', attrs: { snaga: 2, spretnost: 2, izdrzljivost: 2, njuh: 2, pamet: 2, sarm: 2 }, stats: { speed: 1.08, jump: 1.08, sniff: 1.08, xp: 1.12 } },
});
Object.assign(ITEMS, DILJ_ITEMS, PAPUK_ITEMS, SK_ITEMS, TRZ_ITEMS, DOG_ITEMS, POHOD_ITEMS, KN_ITEMS, DVT_ITEMS, ZV_ITEMS, BS_ITEMS);

// Osobine psa (kao u DnD-u): svaka razina daje bodove koje igrač sam raspoređuje.
// Bonus vrijedi za svaki bod iznad osnove pasmine (raspoređeni bodovi + oprema),
// a ukupna vrijednost (osnova + bodovi + oprema) otključava teže izazove.
export const ATTRS = [
  { id: 'snaga', icon: '💪', name: 'Snaga', short: 'SNA', desc: 'Guraš teške sanduke i kamenje, brže kopaš i manje se pritom umaraš, lavež je jači.', per: { dig: 0.05, bark: 0.03, push: 1 } },
  { id: 'spretnost', icon: '🤸', name: 'Spretnost', short: 'SPR', desc: 'Brže trčiš, više skačeš i skok te manje umara. Treba za grede, visoke skokove i utrke.', per: { speed: 0.02, jump: 0.03 } },
  { id: 'izdrzljivost', icon: '🫁', name: 'Izdržljivost', short: 'IZD', desc: 'Više energije za trk i skok, brže se odmoriš, brže plivaš i poslastice traju dulje.', per: { swim: 0.06, buff: 0.06 } },
  { id: 'njuh', icon: '👃', name: 'Njuh', short: 'NJU', desc: 'Dalje njušiš, rupe s blagom vidiš izdaleka, češće nađeš rijetke stvari.', per: { sniff: 0.05, see: 0.05, luck: 0.012 } },
  { id: 'pamet', icon: '🧠', name: 'Pamet', short: 'PAM', desc: 'Više XP-a, savjeti u zagonetkama i pametni odgovori u razgovorima.', per: { xp: 0.04 } },
  { id: 'sarm', icon: '💖', name: 'Šarm', short: 'ŠAR', desc: 'Više kostiju, jeftinija trgovina, životinje i ljudi te radije slušaju.', per: { bones: 0.04, shop: 0.025, herd: 0.06 } },
];
export const ATTR_BY_ID = Object.fromEntries(ATTRS.map((a) => [a.id, a]));
export const ATTR_RULES = { perLevel: 2, max: 20, respecCost: 150 };

export const RARITY = RIJETKOSTI; // osam rijetkosti, od otrcanog do pradavnog (oprema-podaci.js)

export const EQUIP_SLOTS = [
  { id: 'collar', name: 'Ogrlica', icon: '🔗' },
  { id: 'vest', name: 'Prsluk', icon: '🎽' },
  { id: 'hat', name: 'Kapa', icon: '🧢' },
  { id: 'glasses', name: 'Naočale', icon: '👓' },
  { id: 'boots', name: 'Cipelice', icon: '👟' },
  { id: 'charm', name: 'Privjesak', icon: '🧿' },
];

// ------------------------------------------------------------------ POSLASTICE
export const TREATS = {
  kolacic: { id: 'kolacic', name: 'Kolačić', icon: '🍪', desc: 'Brzina +10% (5 min)', duration: 300, stats: { speed: 1.1 } },
  riblja: { id: 'riblja', name: 'Riblja poslastica', icon: '🐟', desc: 'Njuh +25% (10 min)', duration: 600, stats: { sniff: 1.25 } },
  buhtla: { id: 'buhtla', name: 'Buhtla', icon: '🍩', desc: 'XP +20% (30 min)', duration: 1800, stats: { xp: 1.2 } },
  medenjak: { id: 'medenjak', name: 'Medenjak', icon: '🍯', desc: 'Skok +15% (10 min)', duration: 600, stats: { jump: 1.15 } },
  suseno: { id: 'suseno', name: 'Sušeno meso', icon: '🥩', desc: 'Lavež +30% (10 min)', duration: 600, stats: { bark: 1.3 } },
  zvjezdica: { id: 'zvjezdica', name: 'Zvjezdana kuglica', icon: '🌟', desc: 'Sve +10% (5 min)', duration: 300, stats: { speed: 1.1, jump: 1.1, sniff: 1.1, bark: 1.1, xp: 1.1 } },
  sapica: { id: 'sapica', name: 'Šapica energije', icon: '🐾', desc: 'Sve +15% (10 min). Samo iz radionice.', duration: 600, stats: { speed: 1.15, jump: 1.15, sniff: 1.15, bark: 1.15, xp: 1.15, bones: 1.15 } },
  ...ADVENT_TREATS,
};

// ------------------------------------------------------------------ SKILLOVI
export const SKILLS = [
  { id: 'nos', name: 'Nos', icon: '👃', max: 3, req: [], desc: '+15% njuh po razini.', tier: 1 },
  { id: 'brzina', name: 'Brze šape', icon: '💨', max: 3, req: [], desc: '+5% brzina po razini.', tier: 1 },
  { id: 'skok', name: 'Skakač', icon: '🦘', max: 3, req: [], desc: '+7% skok po razini.', tier: 1 },
  { id: 'glas', name: 'Glas', icon: '🔊', max: 3, req: ['nos'], desc: '+15% domet laveža po razini.', tier: 2 },
  { id: 'plivac', name: 'Plivač', icon: '🌊', max: 2, req: ['brzina'], desc: '+20% brzina plivanja.', tier: 2 },
  { id: 'kopac', name: 'Kopač', icon: '⛏️', max: 1, req: ['nos'], desc: 'Kopanje daje dodatnu kost.', tier: 2 },
  { id: 'sreca', name: 'Sreća', icon: '🍀', max: 2, req: ['kopac'], desc: '+10% kostiju po razini.', tier: 3 },
  { id: 'dresura', name: 'Dresura', icon: '🎓', max: 2, req: ['glas'], desc: '+10% XP po razini.', tier: 3 },
  { id: 'nocni', name: 'Noćni vid', icon: '🌙', max: 1, req: ['nos'], desc: 'Otkiva skrivene tragove u blizini.', tier: 3 },
  { id: 'miran', name: 'Miran hod', icon: '🍃', max: 1, req: ['brzina'], desc: 'Blato te ne usporava.', tier: 3 },
  { id: 'torba', name: 'Veća torba', icon: '🎒', max: 2, req: ['dresura'], desc: '+2 mjesta u torbici po razini.', tier: 4 },
  { id: 'akrobat', name: 'Akrobat', icon: '🤸', max: 1, req: ['skok'], desc: 'Dvostruki skok: pritisni razmak još jednom u zraku.', tier: 2 },
  { id: 'tragac', name: 'Tragač', icon: '🐾', max: 2, req: ['kopac'], desc: 'Kopanje 25% brže, rupe se vide 25% dalje (po razini).', tier: 3 },
  { id: 'arheolog', name: 'Arheolog', icon: '🏺', max: 2, req: ['sreca', 'tragac'], desc: '+8% šanse za dio zbirke ili rijedak nalaz po razini.', tier: 4 },
  { id: 'supernjuh', name: 'Supernjuh', icon: '👃', max: 1, req: ['nocni'], desc: 'Njuškanje (F) otkriva u dvostruko većem krugu.', tier: 4 },
  { id: 'jahac', name: 'Jahač', icon: '🐎', max: 1, req: ['miran'], desc: 'Na konju si 15% brži.', tier: 4 },
  { id: 'legenda', name: 'Legenda Broda', icon: '👑', max: 1, req: ['arheolog', 'torba'], desc: '+5% na sve: brzina, skok, njuh, lavež, XP i kosti.', tier: 5 },
];

export const BAG = { base: 12, max: 32, upgrade: 4, prices: [150, 250, 400, 600, 900] };

export const TRAINING = {
  region: 'brod',
  npc: 'trener',
  duration: 60,
  cooldown: 60000,
  hoops: [
    { x: 58, z: 40 }, { x: 68, z: 44 }, { x: 80, z: 48 }, { x: 88, z: 34 }, { x: 82, z: 24 },
  ],
  reward: { xp: 70, bones: 40, skillPoint: 1 },
  bodova: 5, // bod za stablo daje samo prvih pet treninga; poslije trening nosi XP i kosti
};

export const SHOP = {
  npc: 'cico',
  items: ['collar_silver', 'vest_reflect', 'hat_cap', 'boots_hiking', 'glasses_sun', 'glasses_magnify'],
  treats: [
    { id: 'kolacic', price: 40, qty: 2 },
    { id: 'riblja', price: 60, qty: 2 },
    { id: 'medenjak', price: 60, qty: 2 },
    { id: 'suseno', price: 80, qty: 2 },
    { id: 'buhtla', price: 120, qty: 2 },
  ],
};

// ------------------------------------------------------------------ POLOJ LIKOVI
export const POLOJ_NPCS = [
  {
    id: 'kapetan_poloj', name: 'Kapetan Šime', role: 'kapetan broda', kind: 'human', emoji: '⚓',
    x: 2, z: 58, ry: Math.PI, region: 'poloj', travel: 'brod',
    look: { shirt: 0x2f5d7a, pants: 0x26313a, skin: 0xd9a97e, hair: 0xe0e0e0, hat: 0x1f3a52, scarf: 0xf2f2f2 },
    idle: ['Poloj. Blato, komarci i najbolje ribe na svijetu.', 'Kad se vratiš u Brod, samo reci — vesla su tu.'],
  },
  {
    id: 'baka_jelka', name: 'Baka Jelka', role: 'čuvarica patkica', kind: 'human', emoji: '👵',
    x: -14, z: 20, ry: 0, region: 'poloj', quest: 'blatna_staza',
    look: { shirt: 0x8a6b9a, pants: 0x3f3a44, skin: 0xe0b494, hair: 0xd8d4cc, scarf: 0xc4553f },
    idle: ['Patkice! Uvijek pobjegnu kad se okrenem.', 'Blato je duboko. Gumene čizme su zlato.'],
    intro: [
      'Joj, pas! Tri patkice su mi pobjegle u blatnu ravnicu.',
      'Ne mogu ja tamo — upala bih do koljena. A ti, ako imaš gumene čizme, možeš.',
      'U škrinji kod pristana čeka te moj poklon: gumene čizme. Uzmi ih, pa po patkice.',
    ],
    thanks: ['Vidiš, vidiš! Sve tri. Ti si {pravi pastir|prava pastirica}. Uzmi poslasticu, {zaslužio|zaslužila} si.'],
    busy: ['Tri patkice u blatu. Gumene čizme!'],
  },
  {
    id: 'sova', name: 'Sova Sova', role: 'mudra sova', kind: 'owl', emoji: '🦉',
    x: -54, z: -16, ry: 0.4, region: 'poloj', quest: 'sovine_zagonetke',
    look: { feathers: 0x8a7a5e, light: 0xe8ddc0, eye: 0xffce56 },
    idle: ['Huuu. Ti si pas. Ja sam sova. Zagonetke su moje.', 'Huuu. Mudrost je kao blato — duboka i ljepljiva.'],
    intro: [
      'Huuu. {Došao|Došla} si po mudrost? Mudrost se ne daje. Mudrost se rješava.',
      'Tri zagonetke. Za svaku imaš tri odgovora. Razmisli prije nego lajneš.',
      '{Spreman|Spremna}? Huuu.',
    ],
    thanks: ['Huuu. {Odgovorio|Odgovorila} si. Sad znaš da znaš.', 'Uzmi ovu mudrost i nosi je kao ogrlicu.'],
    busy: ['Zagonetke čekaju. Huuu.'],
  },
  {
    id: 'petar', name: 'Dječak Petar', role: 'lovac na zmajeve', kind: 'human', emoji: '🧒',
    x: 20, z: 36, ry: 0, region: 'poloj', quest: 'kitica',
    look: { shirt: 0x3f8f8b, pants: 0x3a4a5a, skin: 0xe6b78f, hair: 0x6b4a2f },
    idle: ['Zmaj mi se raspao. Doslovno. Po trstici.', 'Nos! Ti imaš nos! Ja imam samo ruke.'],
    intro: [
      'Hej, pas! Moj zmaj je pukao na vjetru i dijelovi su po trstici.',
      'Ne vidim ih od trave. Ali ti imaš nos — pritisni [F] i njuškaj!',
      'Četiri dijela i zmaj će opet letjeti. Molim te!',
    ],
    thanks: ['Zmaj leti! Vidiš? Malo ljepila i puno njuškanja.', 'Uzmi ovo, za sljedeći let.'],
    busy: ['Četiri dijela zmaja u trstici. Njuškaj (F)!'],
  },
  {
    id: 'roko', name: 'Ribar Roko', role: 'majstor za splavove', kind: 'human', emoji: '🎣',
    x: -6, z: 62, ry: Math.PI, region: 'poloj', quest: 'splav',
    look: { shirt: 0x3f6f80, pants: 0x35404a, skin: 0xc99064, hair: 0x6b5a3f, hat: 0x5c6f4a },
    idle: ['Splav bez dasaka je samo san. Lijep san, ali san.', 'Redoslijed svjetiljki? To je moja tajna.'],
    intro: [
      'Splav mi se raspao. Trebam tri daske i dva užeta — sve je po obali.',
      'Kad doneseš, pokazat ću ti kako palim svjetiljke. Zapamti redoslijed, pa ponovi.',
      'Ako pogriješiš, ništa strašno. Moreš opet. More je strpljivo.',
    ],
    thanks: ['Splav plovi! Vesla su suha, a ja sretan.', 'Evo ti riblja poslastica. Za pamet i nos.'],
    busy: ['Tri daske, dva užeta. Onda svjetiljke.'],
  },
  {
    id: 'zoran', name: 'Čuvar Zoran', role: 'čuvar obalnog tornja', kind: 'human', emoji: '🗼',
    x: 50, z: 36, ry: -1.2, region: 'poloj', quest: 'mocvarne_sjenke',
    look: { shirt: 0x5a5140, pants: 0x3a3833, skin: 0xd7a97f, hair: 0x574a3a, hat: 0x2f3a44 },
    idle: ['Toranj stoji, sjene se šuljaju. Klasičan utorak.', 'Lavež mora biti jak. Slab lavež ih samo nasmije.'],
    intro: [
      'Četiri močvarne sjene kruže oko tornja. Ne mogu ih otjerati sam.',
      'Tvoj lavež se mora čuti barem 14 metara daleko. Nauči vještinu Glas (K) ili nađi Ogrlicu sa zvečkama, kažu da je u škrinji u Vrbovoj šumi.',
      'Kad ih otjeraš, toranj će opet gledati preko cijelog Poloja.',
    ],
    thanks: ['Vidiš? Snaga nije u zubima, nego u glasu.', 'Toranj je tvoj prijatelj. I ja.'],
    busy: ['Sjene! Laj, ali glasno: lavež se mora čuti barem 14 metara.'],
  },
  {
    id: 'cico', name: 'Trgovac Cico', role: 'pet shop', kind: 'human', emoji: '🛒',
    x: 12, z: 27, ry: 0, region: 'poloj', shop: true,
    look: { shirt: 0xb4553b, pants: 0x3a3028, skin: 0xd8a179, hair: 0x2f2118, apron: 0xe8ddc0 },
    idle: ['{Dobrodošao|Dobrodošla} u Pet shop Cico! Sve za psa, ništa za mačke.', 'Torba ti je puna? Proširi je! Kod mene!'],
  },
];

export const POLOJ_QUESTS = [
  {
    id: 'blatna_staza', region: 'poloj', title: 'Patkice u blatu', giver: 'baka_jelka',
    text: 'Tri patkice su pobjegle u blatnu ravnicu. Bez gumenih čizama blato će te usporiti do šapice.',
    steps: [
      { type: 'spots', title: 'Nađi tri patkice', spots: [
        { x: 36, z: -6, label: 'patkica' }, { x: 48, z: -18, label: 'patkica' }, { x: 40, z: -28, label: 'patkica' },
      ], count: 3 },
      { type: 'talk', title: 'Vrati patkice baki Jelki', npc: 'baka_jelka' },
    ],
    reward: { bones: 180, xp: 160, treat: 'riblja', qty: 2 },
    done: 'Tri patkice su doma. Baka Jelka će ti peći kolače do kraja života.',
  },
  {
    id: 'sovine_zagonetke', region: 'poloj', title: 'Sovine zagonetke', giver: 'sova',
    text: 'Sova Sova ne daje mudrost bez pitanja. Odgovori na tri zagonetke.',
    steps: [
      { type: 'riddle', title: 'Odgovori na zagonetke', riddles: [
        { q: 'Ima zube, ali ne grize. Što je?', options: ['Češalj', 'Vuk', 'Kolač'], answer: 0, hint: 'Koristi se u kosi.' },
        { q: 'Što ide u vodu, a ne smoči se?', options: ['Sjena', 'Kamen', 'Brod'], answer: 0, hint: 'Prati te, ali je nema kad je mrak.' },
        { q: 'Što raste kad ga dijeliš?', options: ['Prijateljstvo', 'Kruh', 'Blato'], answer: 0, hint: 'To je najbolje što pas može imati.' },
      ], count: 3 },
      { type: 'talk', title: 'Zahvali Sovi', npc: 'sova' },
    ],
    reward: { bones: 220, xp: 220, skillPoint: 1 },
    done: 'Sova je kimnula. To je, kod sova, ekvivalent pljeska.',
  },
  {
    id: 'kitica', region: 'poloj', title: 'Petrov zmaj', giver: 'petar',
    text: 'Petrov zmaj se raspao po trstici. Dijelovi se vide samo kad njuškaš ([F]).',
    steps: [
      { type: 'hiddenSpots', title: 'Nađi dijelove zmaja', spots: [
        { x: -60, z: 4, label: 'dio zmaja' }, { x: -46, z: -2, label: 'dio zmaja' },
        { x: -68, z: -24, label: 'dio zmaja' }, { x: -40, z: -30, label: 'dio zmaja' },
      ], count: 4 },
      { type: 'talk', title: 'Vrati zmaja Petru', npc: 'petar' },
    ],
    reward: { bones: 200, xp: 190, treat: 'medenjak', qty: 2 },
    done: 'Zmaj opet leti iznad Poloja. Petar viče od sreće.',
  },
  {
    id: 'splav', region: 'poloj', title: 'Rokin splav', giver: 'roko',
    text: 'Ribar Roko treba tri daske i dva užeta, a zatim pamćenje za svjetiljke.',
    steps: [
      { type: 'spots', title: 'Skupi 3 daske i 2 užeta', spots: [
        { x: 10, z: 50, label: 'daska' }, { x: 24, z: 44, label: 'daska' }, { x: -14, z: 49, label: 'daska' },
        { x: 6, z: 64, label: 'uže' }, { x: -16, z: 54, label: 'uže' },
      ], count: 5 },
      { type: 'memory', title: 'Ponovi Rokin redoslijed svjetiljki', length: 4 },
      { type: 'talk', title: 'Javi Roki', npc: 'roko' },
    ],
    reward: { bones: 260, xp: 240, treat: 'riblja', qty: 3 },
    done: 'Splav je spreman, a ime mu piše velikim slovima na boku.',
  },
  {
    id: 'mocvarne_sjenke', region: 'poloj', title: 'Sjene oko tornja', giver: 'zoran',
    text: 'Četiri močvarne sjene skrivaju se oko tornja. Boje se samo jako glasnog laveža: nauči vještinu Glas (K) ili nosi Ogrlicu sa zvečkama.',
    steps: [
      { type: 'bark', title: 'Otjeraj četiri sjene', how: 'Priđi sjeni i zalaj ([B]). Ako ne bježi, lavež ti je pretih: nauči vještinu Glas (K) ili stavi Ogrlicu sa zvečkama.', minBark: 14, targets: [
        { x: 44, z: 20 }, { x: 58, z: 24 }, { x: 52, z: 40 }, { x: 40, z: 34 },
      ], count: 4 },
      { type: 'talk', title: 'Javi čuvaru Zoranu', npc: 'zoran' },
    ],
    reward: { bones: 320, xp: 280, skillPoint: 1 },
    done: 'Toranj je čist. Sjene su otišle u noć, tamo gdje i pripadaju.',
  },
];

// ------------------------------------------------------------------ POLOJ: SPORT I GRIND
export const SPORTS = {
  fetch: { id: 'fetch', name: 'Loptica', icon: '🎾', desc: 'Rudi baca lopticu — donesi je natrag 5 puta.', duration: 80, reward: { bones: 70, xp: 55 } },
  race: { id: 'race', name: 'Utrka s kozom', icon: '🐐', desc: 'Prevari kozu na stazi i prođi sve zastavice.', duration: 90, reward: { bones: 90, xp: 70 } },
  swim: { id: 'swim', name: 'Plivanje', icon: '🌊', desc: 'Kod Starog mlina zaplivaj redom do tri bove.', duration: 90, reward: { bones: 90, xp: 70 } },
  arena: { id: 'arena', name: 'Arena', icon: '🏟️', desc: 'Prođi agility stazu od pet obruča prije vremena.', duration: 60, reward: { bones: 80, xp: 65 } },
};

export const SPORTS_FIELD = {
  npc: 'rudi',
  center: { x: 16, z: 42 },
  hoops: [
    { x: 8, z: 46 }, { x: 16, z: 50 }, { x: 25, z: 46 }, { x: 27, z: 38 }, { x: 18, z: 35 },
  ],
  raceTrack: [
    { x: 20, z: 48 }, { x: 32, z: 42 }, { x: 44, z: 34 }, { x: 36, z: 24 }, { x: 24, z: 30 },
  ],
  swimStart: { x: -14, z: -56 },
  swimBuoys: [
    { x: -24, z: -56 }, { x: -20, z: -60 }, { x: -28, z: -61 },
  ],
};

// ------------------------------------------------------------------ RAMARIN
export const RAMARIN_SPAWN = { x: -52, z: 66, ry: Math.PI };

export const RAMARIN_ZONES = [
  { id: 'ramarin_tor', name: 'Kozji tor', rect: [26, -42, 44, -26], color: '#c9b98a' },
  { id: 'ramarin_hangar', name: 'Hangar i pista', rect: [30, 44, 92, 84], color: '#8a7a5c' },
  { id: 'ramarin_pista', name: 'Pista 08/26', rect: [76, 8, 276, 56], color: '#6d8a3c' },
  { id: 'ramarin_arena', name: 'Jahačka arena', rect: [-74, -70, -40, -32], color: '#b09a6f' },
  { id: 'ramarin_staje', name: 'Staje i paddock', rect: [-48, -52, 8, -12], color: '#8a6b45' },
  { id: 'ramarin_jezero', name: 'Jezero i vinarija', rect: [-12, 22, 28, 60], color: '#2f6f80' },
  { id: 'ramarin_sport', name: 'Sportski tereni', rect: [18, -24, 62, 16], color: '#3f7d6e' },
  { id: 'ramarin_restoran', name: 'Restoran i hotel', rect: [-48, -12, 4, 26], color: '#b08a5a' },
  { id: 'ramarin_ulaz', name: 'Ulaz u Ramarin', rect: [-74, 48, -30, 88], color: '#c8b58c' },
  { id: 'ramarin_kukuruz', name: 'Kukuruzište', rect: [-100, -28, -66, 10], color: '#b5a54a' },
  { id: 'ramarin', name: 'Ranč Ramarin', rect: [-110, -100, 310, 120], color: '#6d8a3c' },
];

export const RAMARIN_BONES = [
  [-52, 60], [-36, 44], [-22, 18], [-4, 32], [26, 56], [26, 18], [40, 4], [53, 51],
  [82, 34], [120, 28], [160, 22], [210, 18], [-30, -21.5], [-12, -36.5], [-46, -44], [-58, 24],
  [4, -6], [34, -14], [24, -34], [-66, 62], [70, 62], [104, 50], [140, 44], [250, 16],
];

export const RAMARIN_CHESTS = [
  { id: 'r1', region: 'ramarin', x: -58, z: 58, item: 'vest_reflect' },
  { id: 'r2', region: 'ramarin', x: -34, z: -22, item: 'hat_helmet' },
  { id: 'r3', region: 'ramarin', x: 12, z: -22, treat: 'medenjak', qty: 3 },
  { id: 'r4', region: 'ramarin', x: 72, z: 68, item: 'glasses_magnify' },
  { id: 'r5', region: 'ramarin', x: -14, z: 18, item: 'boots_hiking' },
  { id: 'r6', region: 'ramarin', x: 84, z: 20, treat: 'zvjezdica', qty: 2 },
  { id: 'r7', region: 'ramarin', x: -47, z: -41.5, treat: 'kolacic', qty: 3 },
];

export const RAMARIN_TREAT_SPAWNS = [
  { region: 'ramarin', x: -44, z: 32, treat: 'riblja' },
  { region: 'ramarin', x: 24, z: 26, treat: 'buhtla' },
  { region: 'ramarin', x: 40, z: 0, treat: 'kolacic' },
  { region: 'ramarin', x: -20, z: -27.5, treat: 'medenjak' },
  { region: 'ramarin', x: 96, z: 44, treat: 'suseno' },
  { region: 'ramarin', x: -64, z: 70, treat: 'zvjezdica' },
];

export const RAMARIN_HORSES = [
  { id: 'vihor', name: 'Vihor', gen: 'Vihora', x: -26, z: -26, ry: 0.4, look: { body: 0x6b4b33, mane: 0x241a12, muzzle: 0xc9a583 } },
  { id: 'luna', name: 'Luna', gen: 'Lune', x: -16, z: -30, ry: -0.4, look: { body: 0xd9d4cc, mane: 0xb8b0a4, muzzle: 0xe8ddc9 } },
  { id: 'bagrem', name: 'Bagrem', gen: 'Bagrema', x: -34, z: -29.5, ry: 1.1, look: { body: 0x8a5a34, mane: 0x2b211a, muzzle: 0xd0b088 } },
];

export const RAMARIN_GOATS = [
  { id: 'g1', name: 'Bela', x: 22, z: -10, look: { fur: 0xe6e0d2, horn: 0x8a7a5e } },
  { id: 'g2', name: 'Sivko', x: 44, z: -16, look: { fur: 0x9a968c, horn: 0x6b5a44 } },
  { id: 'g3', name: 'Roga', x: 32, z: 0, look: { fur: 0xb08a63, horn: 0x5a4a36 } },
  { id: 'g4', name: 'Maza', x: 16, z: -28, look: { fur: 0xd7cbb8, horn: 0x8a7a5e } },
];

export const RAMARIN_GOAT_PEN = { x1: 28, z1: -40, x2: 42, z2: -28 };

export const RAMARIN_NPCS = [
  {
    id: 'rea', name: 'Rea', role: 'trenerica jahanja', kind: 'human', emoji: '🐎',
    x: -22, z: -42, ry: 0.4, region: 'ramarin', quest: 'konji', quest2: 'jahanje',
    look: { shirt: 0x8a5a3a, pants: 0x3a3228, skin: 0xdcae85, hair: 0x5a3a22, hat: 0x6b4a2f },
    idle: ['Konji te čekaju. Samo polako, bez naglih pokreta.', 'Jahanje je razgovor bez riječi.', 'Ako skupiš sijeno, staje će ti biti zahvalne.'],
    intro: [
      '{Dobrodošao|Dobrodošla} na Ramarin! Ja sam Rea. Konji su mi najbolji prijatelji.',
      'Trebam sijeno za staje. Šest bala je razbacano po paddocku i oko staje.',
      'Kad doneseš, pokazat ću ti kako se jaše. Prava slavonska šetnja!',
    ],
    thanks: ['Vidiš? Konji već mirnije dišu. Hvala ti.', 'Sad je vrijeme za jahanje. Popni se na Vihora i slijedi stazu.'],
    busy: ['Šest bala sijena. Oko staje i u paddocku.'],
  },
  {
    id: 'ivo', name: 'Pastir Ivo', role: 'čuvar koza', kind: 'human', emoji: '🐐',
    x: 23, z: -22.5, ry: 0.5, region: 'ramarin', quest: 'koze',
    look: { shirt: 0x5d7a4a, pants: 0x3a3428, skin: 0xc99064, hair: 0x6b5a3f, hat: 0x8a7a5e },
    idle: ['Koze su pametnije od mene. Zato me i slušaju.', 'Ako laješ, bježe. Ako šutiš, kradu ti kapu.'],
    intro: [
      'Ej, pas! Moje četiri koze, Bela, Sivko, Roga i Maza, pobjegle su iz tora i sad lutaju po sportskim terenima.',
      'Tor je ovaj bijeli ograđeni prostor odmah iza mene, s drvenom kućicom. Ulaz su otvorena vrata na strani prema terenima. Tamo gori zeleno svjetlo.',
      'Koze bježe od psa. Zato obiđi kozu, stani IZA nje i hodaj prema njoj: ona će ići ispred tebe, ravno prema toru. Ako zalaješ, jače odskoči.',
      'Koza koja uđe u tor tamo i ostaje, ne boj se. Kad sve četiri budu unutra, javi mi se. Ivo ne zaboravlja.',
    ],
    thanks: ['Vidiš? Četiri koze, jedan tor, nula štete.', 'Uzmi ovu poslasticu. Koze su ti zahvalne, vjeruj mi.'],
    busy: ['Obiđi kozu pa hodaj prema njoj tako da je guraš prema zelenom svjetlu na ulazu u tor.', 'Koza koja uđe, ostaje unutra. Javi mi kad su sve četiri tu.'],
  },
  {
    id: 'luka_pilot', name: 'Pilot Luka', role: 'pilot na pisti', kind: 'human', emoji: '✈️',
    x: 62, z: 52.5, ry: -0.5, region: 'ramarin', quest: 'pista', quest2: 'letacki_ispit',
    look: { shirt: 0x3f6f80, pants: 0x2f3a46, skin: 0xd8a179, hair: 0x3a2a1e, hat: 0x1f3a52 },
    idle: ['Pista 08/26. Trava, 685 metara, dovoljno za ultralake.', 'Vjetar je danas 08. Ili 26. Nikad ne pitaj pilota dvaput.'],
    intro: [
      'Hej, {mali|mala}! Ti si prvi pas koji je došao do piste.',
      'Prije leta moram očistiti tri prepreke s travnate piste i provjeriti vjetrokaz.',
      'Očisti pistu, provjeri vjetrokaz i vrati se. Onda možemo pričati o letu.',
    ],
    thanks: ['Pista je čista. Vjetrokaz pokazuje 08. Danas se leti!', 'Ti bi {bio dobar kopilot|bila dobra kopilotkinja}. Samo bez repa na komandama.'],
    intro2: [
      'Letimo? Prvo ispit. Tri pitanja o pisti i zraku.',
      'Odgovori točno i upisujem te u pilotsku knjigu. Bez brige, padneš li — samo na ispitu.',
      '{Spreman|Spremna}?',
    ],
    busy: ['Tri prepreke i vjetrokaz. Pista se ne čisti sama.'],
  },
  {
    id: 'dado_ramarin', name: 'Biker Dado', role: 'vođa kolone', kind: 'biker', emoji: '🏍️',
    x: -52, z: 64, ry: 0.2, region: 'ramarin', travel: 'poloj',
    look: { shirt: 0x2b2b2b, pants: 0x242424, skin: 0xd8a179, hair: 0x3a2a1e, helmet: 0xc4553f, bike: 0x1f1f1f },
    idle: ['Kolona je stigla. Harley je dobro podnio put.', 'Ako hoćeš natrag na Poloj, samo reci.'],
  },
  {
    id: 'anja', name: 'Anja', role: 'domaćica Ramarina', kind: 'human', emoji: '🍲',
    x: -14, z: 15, ry: 0, region: 'ramarin', quest: 'ramarin_tur',
    look: { shirt: 0xb4553b, pants: 0x3f3a44, skin: 0xdcae85, hair: 0x6b4a2f, apron: 0xf0e6d2 },
    idle: ['Restoran miriše na roštilj. Pas bi to znao cijeniti.', 'Ramarin nije samo hrana — pogledaj jezero i pistu.'],
    intro: [
      '{Dobrodošao|Dobrodošla} na Ramarin! Ja sam Anja. Prije ručka, pokaži mi da si {obišao|obišla} ranč.',
      'Prođi kroz restoran, jezero, arenu i pistu. Kad vidiš sve, kuham ti nešto posebno.',
      'To je najljepši način da upoznaš Ramarin.',
    ],
    thanks: ['Cijeli ranč si {obišao|obišla}. Sad znaš gdje je sve.', 'Sjedni, donosim ti nešto toplo.'],
  },
];

export const RAMARIN_QUESTS = [
  {
    id: 'konji', region: 'ramarin', title: 'Sijeno za staje', giver: 'rea',
    text: 'Šest bala sijena razbacano je po paddocku i oko staje. Skupi ih za Reu.',
    steps: [
      { type: 'spots', title: 'Skupi sijeno', spots: [
        { x: -36, z: -34.5, label: 'sijeno' }, { x: -28, z: -31, label: 'sijeno' }, { x: -20, z: -34, label: 'sijeno' },
        { x: -11, z: -30.5, label: 'sijeno' }, { x: -30, z: -25, label: 'sijeno' }, { x: -10, z: -25, label: 'sijeno' },
      ], count: 6 },
      { type: 'talk', title: 'Donesi sijeno Rei', npc: 'rea' },
    ],
    reward: { bones: 220, xp: 180, treat: 'medenjak', qty: 2 },
    done: 'Staje su pune, konji mirni. Rea te gleda s ponosom.',
  },
  {
    id: 'koze', region: 'ramarin', title: 'Koze u toru', giver: 'ivo',
    text: 'Ivine četiri koze lutaju po sportskim terenima Ramarina. Natjeraj ih kroz vrata u bijeli kozji tor iza Ive. Na ulazu gori zeleno svjetlo.',
    steps: [
      { type: 'herd', title: 'Natjeraj koze u tor', count: 4, pen: [28, -40, 42, -28],
        how: 'Koze bježe od psa. Obiđi kozu, stani iza nje (koza je između tebe i zelenog svjetla) i hodaj prema njoj. Lavež je jače gurne. Koza koja uđe ostaje unutra.' },
      { type: 'talk', title: 'Javi se Ivi', npc: 'ivo' },
    ],
    reward: { bones: 240, xp: 200, treat: 'suseno', qty: 2 },
    done: 'Koze su u toru. Ivo tvrdi da su mu zahvalne — koze, naravno, ne potvrđuju.',
  },
  {
    id: 'jahanje', region: 'ramarin', title: 'Jahanje u prirodi', giver: 'rea',
    text: 'Popni se na konja (E kod konja) i prođi pet jahačkih kontrolnih točaka.',
    intro: [
      'Obećala sam ti jahanje! Vihor je najmirniji, čeka kraj staje.',
      'Priđi konju i pritisni [E] da ga uzjašeš. Zatim projaši kroz pet svjetlećih točaka po ranču.',
      'Kad prođeš sve, sjaši ([E]) i javi mi se. Polako, konj osjeti kad žuriš.',
    ],
    thanks: ['Pa ti jašeš kao pravi slavonski jahač! Vihor te sluša.', 'Od danas smiješ jahati kad god hoćeš. Konji te znaju.'],
    steps: [
      { type: 'ride', title: 'Projaši kroz kontrolne točke', spots: [
        { x: -44, z: 30 }, { x: -4, z: 28 }, { x: 30, z: 12 }, { x: -20, z: -30 }, { x: -52, z: -4 },
      ], count: 5 },
      { type: 'talk', title: 'Vrati se Rei', npc: 'rea' },
    ],
    reward: { bones: 300, xp: 260, skillPoint: 1 },
    done: 'Jahanje je završeno. Vihor te pamti kao prijatelja.',
  },
  {
    id: 'pista', region: 'ramarin', title: 'Pista 08/26', giver: 'luka_pilot',
    text: 'Očisti tri prepreke s travnate piste i provjeri vjetrokaz prije leta.',
    steps: [
      { type: 'spots', title: 'Makni prepreke s piste', spots: [
        { x: 100, z: 45.4, label: 'prepreka' }, { x: 120, z: 46, label: 'prepreka' }, { x: 190, z: 32, label: 'prepreka' },
      ], count: 3 },
      { type: 'reach', title: 'Provjeri vjetrokaz', how: 'Vjetrokaz je vreća na stupu uz pistu koja pokazuje vjetar. Samo dođi do njega.', x: 44, z: 52, r: 6 },
      { type: 'talk', title: 'Javi pilotu Luki', npc: 'luka_pilot' },
    ],
    reward: { bones: 320, xp: 280, treat: 'riblja', qty: 2 },
    done: 'Pista je čista. Luka već planira let iznad Dilja.',
  },
  {
    id: 'letacki_ispit', region: 'ramarin', title: 'Letački ispit', giver: 'luka_pilot',
    text: 'Tri pitanja o pisti, vjetru i ultralakim avionima. Odgovori točno.',
    steps: [
      { type: 'riddle', title: 'Odgovori pilotu', riddles: [
        { q: 'Što znači oznaka piste 08/26?', options: ['Smjer piste u stupnjevima', 'Dužinu piste u metrima', 'Broj aviona na pisti'], answer: 0, hint: 'Kompas ima 360 stupnjeva. 08 znači 80°, a 26 znači 260°.' },
        { q: 'Što pokazuje vjetrokaz?', options: ['Smjer i jačinu vjetra', 'Temperaturu zraka', 'Dubinu jezera'], answer: 0, hint: 'Piloti ga gledaju prije polijetanja.' },
        { q: 'Koliko je duga pista Ramarin?', options: ['685 metara', '100 metara', '5 kilometara'], answer: 0, hint: 'Piše na ploči na početku piste.' },
      ], count: 3 },
      { type: 'talk', title: 'Položi ispit kod Luke', npc: 'luka_pilot' },
    ],
    thanks: ['Tri od tri! Upisujem te u pilotsku knjigu.', 'Od danas si službeno {moj kopilot|moja kopilotkinja}. Rep ostaje izvan komandi.'],
    reward: { bones: 360, xp: 340, skillPoint: 1 },
    done: 'Letački ispit položen. Luka te službeno zove {kopilotom|kopiloticom}.',
  },
  {
    id: 'ramarin_tur', region: 'ramarin', title: 'Upoznaj Ramarin', giver: 'anja',
    text: 'Anja želi da obiđeš restoran, jezero, arenu i pistu prije ručka.',
    steps: [
      { type: 'reach', title: 'Dođi do restorana', x: -20, z: 20, r: 9 },
      { type: 'reach', title: 'Dođi do jezera', x: 8, z: 60, r: 10 },
      { type: 'reach', title: 'Dođi do arene', x: -58, z: -46, r: 14 },
      { type: 'reach', title: 'Dođi do piste', x: 86, z: 47, r: 10 },
      { type: 'talk', title: 'Vrati se Anji', npc: 'anja' },
    ],
    reward: { bones: 260, xp: 240, treat: 'buhtla', qty: 2 },
    done: 'Ručak je poslužen. Ramarin je službeno tvoj drugi dom.',
  },
];

// ------------------------------------------------------------------ POLOJ: dodatni likovi i questovi
export const POLOJ_EXTRA_NPCS = [
  {
    id: 'rudi', name: 'Rudi', role: 'trener polojskih igara', kind: 'dog', emoji: '🦮',
    x: 16, z: 44, ry: Math.PI, region: 'poloj', sports: true, quest: 'olimpijada',
    dogId: 'koda',
    idle: ['Loptica! Loptica! ...Oprosti. Profesionalna deformacija.', 'Trči, skači, plivaj. Pas je stvoren za sve tri.', 'Arena je spremna. Samo se zagrij.'],
    intro: [
      'Hej, {kolega|kolegice}! Ja sam Rudi, trener Polojskih igara.',
      'Imamo lopticu, utrku s kozom, plivanje i arenu. Pobijedi u loptici, utrci i plivanju i postaješ Polojska zvijezda. Arena je za vježbu.',
      'Ako želiš samo vježbati — samo reci. Igra se ne plaća kostima, ali se plaća znojem.',
    ],
    thanks: ['Svaka čast! Tri igre, jedan pas. Ti si Polojska zvijezda.', 'Evo nagrada. I zapamti: loptica je uvijek važnija od ponosa.'],
    busy: ['Igraj! Loptica, utrka, plivanje. Arena te čeka.'],
  },
  {
    id: 'dado', name: 'Biker Dado', role: 'vođa kolone', kind: 'biker', emoji: '🏍️',
    x: -26, z: 44, ry: -0.4, region: 'poloj', quest: 'bikerska_kolona', travel: 'ramarin', travelFlag: 'ramarinUnlocked',
    look: { shirt: 0x2b2b2b, pants: 0x242424, skin: 0xd8a179, hair: 0x3a2a1e, helmet: 0xc4553f, bike: 0x1f1f1f },
    idle: ['Harley je spreman. Kolona čeka.', 'Ramarin? Cesta je dobra, samo prati nas.', 'Bikeri ne ostavljaju pse za sobom.'],
    intro: [
      'Ej, pas! Ideš do Ramarina? Mi idemo u koloni.',
      'Drži se uz nas. Ako zaostaneš, čekamo. Ako skreneš, tražimo te.',
      'Ramarin ima konje, koze i pistu. Drži se ceste i gledaj nas.',
    ],
    thanks: ['{Dobrodošao|Dobrodošla} u kolonu. Ramarin je odmah iza brda.', 'Drž\' se, krećemo!'],
    busy: ['Kolona čeka. Samo nas prati.'],
  },
];

export const POLOJ_EXTRA_QUESTS = [
  {
    id: 'olimpijada', region: 'poloj', title: 'Polojska olimpijada', giver: 'rudi',
    text: 'Pobijedi u tri polojske igre: loptici, utrci s kozom i plivanju.',
    require: { polojQuests: 1 },
    steps: [
      { type: 'sports', title: 'Pobijedi u tri igre', targets: ['fetch', 'race', 'swim'], count: 3 },
      { type: 'talk', title: 'Javi Rudiju', npc: 'rudi' },
    ],
    reward: { bones: 400, xp: 360, skillPoint: 1 },
    done: 'Polojska olimpijada je tvoja. Rudi je ponosan, a to je rijetko.',
  },
  {
    id: 'kamen_mudraca', region: 'poloj', title: 'Kamen mudraca', giver: 'sova',
    text: 'Tri kamena s runama skrivena su u vrbovoj šumi. Njuškaj ([F]) i pronađi ih.',
    require: { quest: 'sovine_zagonetke' },
    intro: [
      'Huuu. Zagonetke si {riješio|riješila}. Sad nešto teže: kamen mudraca.',
      'Netko ga je razbio na tri dijela i sakrio u vrbovu šumu. Okom ih nećeš vidjeti.',
      'Njuškaj ([F]) između vrba. Kamen s runama miriše na mahovinu i staru kišu. Donesi mi sva tri.',
    ],
    thanks: ['Huuu. Sva tri dijela. Kamen je opet cijeli.', 'Sad znaš i gledati i njušiti. To je pola mudrosti. Druga polovica je strpljenje.'],
    steps: [
      { type: 'hiddenSpots', title: 'Nađi tri kamena', spots: [
        { x: -58, z: 18, label: 'kamen' }, { x: -72, z: -8, label: 'kamen' }, { x: -38, z: -30, label: 'kamen' },
      ], count: 3 },
      { type: 'talk', title: 'Donesi kamene Sovi', npc: 'sova' },
    ],
    reward: { bones: 300, xp: 300, skillPoint: 1 },
    done: 'Kamen mudraca je složen. Sova kaže da sada znaš gdje gledati.',
  },
  {
    id: 'stara_mreza', region: 'poloj', title: 'Stara mreža', giver: 'roko',
    text: 'Roko je izgubio tri stare mreže u trstici uz vodu. Nađi ih.',
    require: { quest: 'splav' },
    intro: [
      'Splav plovi, ali bez mreža nema ribe. Tri stare mreže su mi otplovile u trsticu uz vodu.',
      'Mokre su i teške, ali tvoj nos ih nađe po mirisu ribe. Pogledaj uz obalu kod mola.',
    ],
    thanks: ['Sve tri mreže! Malo su zamršene, ali to je moj posao.', 'Evo ti riblja poslastica. Sutra opet lovimo.'],
    steps: [
      { type: 'spots', title: 'Nađi mreže', spots: [
        { x: 10, z: 66, label: 'mreža' }, { x: 24, z: 58, label: 'mreža' }, { x: -18, z: 60, label: 'mreža' },
      ], count: 3 },
      { type: 'talk', title: 'Vrati mreže Roki', npc: 'roko' },
    ],
    reward: { bones: 280, xp: 240, treat: 'riblja', qty: 3 },
    done: 'Mreže su suhe i složene. Roko opet ima posla — i ribu na meniju.',
  },
  {
    id: 'bikerska_kolona', region: 'poloj', title: 'Bikeri do Ramarina', giver: 'dado',
    text: 'Biker Dado vodi kolonu do Ranča Ramarin. Slijedi motore i ne zaostaj.',
    require: { polojQuests: 2 },
    steps: [
      { type: 'convoy', title: 'Slijedi kolonu do Ramarina', speed: 5.5, waypoints: [
        { x: -18, z: 50 }, { x: 2, z: 58 }, { x: 26, z: 64 }, { x: 52, z: 62 }, { x: 74, z: 50 }, { x: 86, z: 38 },
      ] },
    ],
    reward: { bones: 350, xp: 320, skillPoint: 1 },
    done: 'Kolona je stigla pred Ranč Ramarin. Bikeri su te odveli do novog svijeta.',
  },
];

// ------------------------------------------------------------------ DNEVNI ZADACI
// Tri zadatka dnevno, isti za sve igrače istog dana (pa ih prijatelji rade zajedno).
// Tko dovrši sva tri više dana zaredom, dobiva bonus niza (+10% po danu, najviše +50%).
export const DAILY_TASKS = [
  { id: 'kosti', icon: '🦴', title: 'Skupi 5 kostiju', type: 'bone', goal: 5, reward: { bones: 60, xp: 50 } },
  { id: 'lavez', icon: '🔊', title: 'Zalaj 15 puta', type: 'bark', goal: 15, reward: { bones: 40, xp: 40 } },
  { id: 'sprint', icon: '💨', title: 'Pretrči 400 m sprintom (Shift)', type: 'sprint', goal: 400, reward: { bones: 50, xp: 50 } },
  { id: 'quest', icon: '📜', title: 'Dovrši quest, tamnicu, pohod ili događanje', type: 'quest', goal: 1, reward: { bones: 90, xp: 80 } },
  { id: 'njuh', icon: '👃', title: 'Njuškaj 5 puta (F)', type: 'sniff', goal: 5, reward: { bones: 40, xp: 40 } },
  { id: 'poslastica', icon: '🍪', title: 'Pojedi 2 poslastice', type: 'treat', goal: 2, reward: { bones: 50, xp: 40 } },
  { id: 'emocije', icon: '🎭', title: 'Izvedi 3 pokreta (drži B, 6–0 ili 🎭)', type: 'emote', goal: 3, reward: { bones: 35, xp: 35 } },
  { id: 'igra', icon: '🏅', title: 'Završi trening ili pobijedi u igri', type: 'sport', goal: 1, reward: { bones: 80, xp: 70 } },
  { id: 'prijatelj', icon: '🐕‍🦺', title: 'Igraj 5 minuta uz prijatelja', type: 'together', goal: 300, reward: { bones: 80, xp: 70 } },
  { id: 'plijen', icon: '🧰', title: 'Otvori škrinju ili nađi poslasticu', type: 'loot', goal: 1, reward: { bones: 45, xp: 40 } },
  { id: 'plivanje', icon: '🌊', title: 'Plivaj 45 sekundi', type: 'swim', goal: 45, reward: { bones: 45, xp: 45 } },
  { id: 'setnja', icon: '🐾', title: 'Prošetaj 800 m', type: 'walk', goal: 800, reward: { bones: 45, xp: 45 } },
  { id: 'kopanje', icon: '⛏️', title: 'Iskopaj 4 rupe s blagom (F pa E)', type: 'dig', goal: 4, reward: { bones: 60, xp: 55 } },
  { id: 'izgubljeno', icon: '💝', title: 'Vrati vlasniku izgubljenu stvar', type: 'lost', goal: 1, reward: { bones: 70, xp: 60 } },
  { id: 'dogadaj', icon: '🌟', title: 'Riješi događaj u svijetu (svjetlosni stup)', type: 'dogadaj', goal: 1, reward: { bones: 80, xp: 70 } },
  { id: 'mini', icon: '🎮', title: 'Osvoji zvjezdicu u mini igri ili pobijedi na revanšu', type: 'mini', goal: 1, reward: { bones: 80, xp: 70 } },
  { id: 'razgovor', icon: '💬', title: 'Popričaj s 4 različita lika', type: 'razgovor', goal: 4, reward: { bones: 45, xp: 50 } },
  { id: 'mjesta', icon: '🧭', title: 'Obiđi 5 različitih mjesta s karte', type: 'mjesto', goal: 5, reward: { bones: 50, xp: 55 } },
  { id: 'krajevi', icon: '🗺️', title: 'Budi danas u 2 različita kraja', type: 'kraj', goal: 2, reward: { bones: 50, xp: 50 } },
  { id: 'ograde', icon: '🐕', title: 'Preskoči 6 ograda ili živica (trči i skoči)', type: 'ograda', goal: 6, reward: { bones: 50, xp: 50 } },
  { id: 'skloniste', icon: '🧡', title: 'Pomozi psu u Dolini skloništa', type: 'skloniste', goal: 1, reward: { bones: 60, xp: 60 } },
];
export const DAILY = { count: 3, streakBonus: 0.1, maxStreakBonus: 0.5 };

export const TRAVEL = {
  brod: { x: 86, z: 80, ry: Math.PI, region: 'poloj' },
  poloj: { x: 2, z: 60, ry: Math.PI, region: 'brod' },
};

// Brzo putovanje: točke postaju dostupne kad je regija otključana i zona posjećena.
// Koordinate su provjerene da nisu u zgradi; igra ionako traži najbliže slobodno mjesto.
export const FAST_TRAVEL = [
  { id: 'brod_trg', region: 'brod', zone: 'trg', name: 'Trg pobjede', icon: '⛲', x: 0, z: 20, ry: Math.PI },
  { id: 'brod_korzo', region: 'brod', zone: 'korzo', name: 'Korzo', icon: '🛍️', x: 40, z: -3, ry: -Math.PI / 2 },
  { id: 'brod_tvrdjava', region: 'brod', zone: 'tvrdjava', name: 'Tvrđava Brod', icon: '🏰', x: -72, z: -57, ry: 0 },
  { id: 'brod_vrt', region: 'brod', zone: 'vrt', name: 'Vrt', icon: '🥕', x: 11, z: -66, ry: 0 },
  { id: 'brod_livada', region: 'brod', zone: 'livada', name: 'Livada', icon: '🌼', x: 70, z: 30, ry: Math.PI },
  { id: 'brod_riva', region: 'brod', zone: 'riva', name: 'Riva uz Savu', icon: '⚓', x: -1, z: 69, ry: Math.PI },
  { id: 'poloj_dock', region: 'poloj', zone: 'poloj_dock', name: 'Pristanište Poloj', icon: '⛵', x: 0, z: 56, ry: Math.PI },
  { id: 'poloj_selo', region: 'poloj', zone: 'poloj_selo', name: 'Selo Poloj', icon: '🏡', x: 0, z: 42, ry: Math.PI },
  { id: 'poloj_toranj', region: 'poloj', zone: 'poloj_toranj', name: 'Toranj na obali', icon: '🗼', x: 46, z: 30, ry: Math.PI },
  { id: 'poloj_mlin', region: 'poloj', zone: 'poloj_mlin', name: 'Stari mlin', icon: '🌾', x: -17, z: -54, ry: 0 },
  { id: 'ramarin_ulaz', region: 'ramarin', zone: 'ramarin_ulaz', name: 'Ulaz u Ramarin', icon: '🌾', x: -52, z: 66, ry: Math.PI },
  { id: 'ramarin_restoran', region: 'ramarin', zone: 'ramarin_restoran', name: 'Restoran i hotel', icon: '🍽️', x: -22, z: 15, ry: Math.PI },
  { id: 'vino_ulaz', region: 'vinogorje', zone: 'vino_ulaz', name: 'Ulaz u Vinogorje', icon: '🚜', x: 0, z: 60, ry: Math.PI },
  { id: 'kat_ulaz', region: 'katakombe', zone: 'kat_ulaz', name: 'Ulaz u katakombe', icon: '🏺', x: 0, z: 17, ry: Math.PI },
  { id: 'lab_ulaz', region: 'labirint', zone: 'lab_ulaz', name: 'Ulaz u labirint', icon: '🌽', x: 0, z: 42, ry: Math.PI },
  { id: 'vino_klijet', region: 'vinogorje', zone: 'vino_klijet', name: 'Stara klijet', icon: '🍇', x: -10, z: 32, ry: Math.PI },
  { id: 'vino_suma', region: 'vinogorje', zone: 'vino_suma', name: 'Hrastova šuma', icon: '🌳', x: -36, z: -4, ry: 0 },
  { id: 'ramarin_staje', region: 'ramarin', zone: 'ramarin_staje', name: 'Staje i paddock', icon: '🐴', x: -20, z: -32, ry: Math.PI },
  { id: 'ramarin_hangar', region: 'ramarin', zone: 'ramarin_hangar', name: 'Hangar i pista', icon: '🛩️', x: 40, z: 52, ry: Math.PI / 2 },
];
FAST_TRAVEL.push(
  { id: 'dilj_podnozje', region: 'dilj', zone: 'dilj_podnozje', name: 'Podnožje Dilja', icon: '🥾', x: -2, z: 121, ry: Math.PI },
  { id: 'dilj_dom', region: 'dilj', zone: 'dilj_dom', name: 'Planinarski dom', icon: '🏠', x: -6, z: 30, ry: Math.PI },
  { id: 'dilj_jezero', region: 'dilj', zone: 'dilj_jezero', name: 'Ljeskove vode', icon: '🎣', x: 26, z: 18, ry: Math.PI / 2 },
  { id: 'papuk_dolazak', region: 'papuk', zone: 'papuk_dolazak', name: 'Dolina pod Papukom', icon: '❄️', x: -30, z: 113, ry: Math.PI },
  { id: 'papuk_zicara', region: 'papuk', zone: 'papuk_zicara', name: 'Donja stanica žičare', icon: '🚡', x: 0, z: 88, ry: Math.PI },
  { id: 'papuk_gore', region: 'papuk', zone: 'papuk_gore', name: 'Vrh staza (gornja stanica)', icon: '🛷', x: -1, z: -91, ry: 0 },
  { id: 'papuk_arena', region: 'papuk', zone: 'papuk_arena', name: 'Ledena arena', icon: '🏟️', x: 32, z: 104, ry: -Math.PI / 2 },
  { id: 'gj_skela', region: 'gajna', zone: 'gj_skela', name: 'Skela na Gajni', icon: '⛴️', x: -84, z: 66, ry: Math.PI },
  { id: 'gj_cardak', region: 'gajna', zone: 'gj_cardak', name: 'Promatračnica Čardak', icon: '🔭', x: 21.5, z: 12, ry: -Math.PI / 2 },
  { id: 'gj_sjenica', region: 'gajna', zone: 'gj_sjenica', name: 'Ptičja sjenica', icon: '🦢', x: 66, z: -47, ry: Math.PI / 2 },
  { id: 'st_rub', region: 'stribor', zone: 'st_rub', name: 'Rub Šume Striborove', icon: '📖', x: 3, z: 78, ry: Math.PI },
  { id: 'st_hrast', region: 'stribor', zone: 'st_hrast', name: 'Striborov hrast', icon: '🌳', x: 3.5, z: 1, ry: Math.PI },
  { id: 'st_legen', region: 'stribor', zone: 'st_legen', name: 'Legen-grad', icon: '🏯', x: 49, z: -54, ry: Math.PI },
  { id: 'st_mlin', region: 'stribor', zone: 'st_mlin', name: 'Nevin mlin', icon: '❄️', x: -82, z: 45.4, ry: -2.4 },
  { id: 'kn_vrt', region: 'brod', zone: 'ivanin_vrt', name: 'Kuća Brlić i Ivanin vrt', icon: '📖', x: KN_KNJIGA.x + 9, z: 23, ry: Math.PI },
  { id: 'kn_brlicevac', region: 'vinogorje', zone: 'vino_brlicevac', name: 'Brlićevac', icon: '🌹', x: 50, z: 69.6, ry: Math.PI },
  ...BS_FAST_TRAVEL,
  ...ZG_FAST_TRAVEL,
  ...DV_FAST_TRAVEL,
  ...DVT_FAST_TRAVEL,
  ...DUB_FAST_TRAVEL,
  ...SK_FAST_TRAVEL,
  ...TRZ_FAST_TRAVEL,
  ...POHOD_FAST_TRAVEL,
);

export const REGION_INFO = {
  brod: { name: 'Slavonski Brod', short: 'Brod', loc: 'Brodu', icon: '🏙️', lockHint: '' },
  poloj: { name: 'Poloj', short: 'Poloj', loc: 'Poloju', icon: '⛵', lockHint: 'Dovrši „Brod dolazi” kod djeda Luke i ukrcaj se kod kapetana Šime.' },
  ramarin: { name: 'Ranč Ramarin', short: 'Ramarin', loc: 'Ramarinu', icon: '🐴', lockHint: 'Dođi s bikerskom kolonom s Poloja.' },
  vinogorje: { name: 'Brodsko vinogorje', short: 'Vinogorje', loc: 'Vinogorju', icon: '🍇', lockHint: 'Traktorist Đuro na sjevernoj ulici u Brodu vozi gore.' },
  katakombe: { name: 'Katakombe Tvrđave', short: 'Katakombe', loc: 'Katakombama', icon: '🏺', lockHint: 'Arheologinja Iva u dvorištu Tvrđave vodi dolje (razina 4).' },
  labirint: { name: 'Kukuruzni labirint', short: 'Labirint', loc: 'Labirintu', icon: '🌽', lockHint: 'Ratarica Kata na zapadu Ramarina vodi u labirint (razina 6).' },
};
REGION_INFO.gajna = { name: 'Gajna', short: 'Gajna', loc: 'Gajni', icon: '🌾', lockHint: 'Skelar Blaž na jugoistoku Poloja vozi na Gajnu. Prije toga prati priču „Izgubljene stranice” (knjižničarka Zlata u Brodu).' };
REGION_INFO.stribor = { name: 'Šuma Striborova', short: 'Striborova šuma', loc: 'Šumi Striborovoj', icon: '📖', lockHint: 'Skupi stranice stare knjige za knjižničarku Zlatu u Brodu, pa uđi u knjigu.' };
REGION_INFO.papuk = { name: 'Papuk', short: 'Papuk', loc: 'Papuku', icon: '❄️', lockHint: 'Spašavateljica Lana kod planinarskog doma na Dilju vodi na Papuk (razina 6).' };
REGION_INFO.basne = BS_REGION_INFO;
REGION_INFO.zagreb = ZG_REGION_INFO;
REGION_INFO.divljina = DV_REGION_INFO;
Object.assign(REGION_INFO, DVT_REGION_INFO);
REGION_INFO.sklonista = SK_REGION_INFO;
Object.assign(REGION_INFO, POHOD_REGION_INFO);
REGION_INFO.dilj = { name: 'Dilj gora', short: 'Dilj', loc: 'Dilju', icon: '🥾', lockHint: 'Planinarka Sanja na sjeveru Vinogorja vodi na Dilj.' };

// ------------------------------------------------------------------ GLAVNA PRIČA: „Put kući”
// Pet poglavlja kroz sve tri regije. Svaki korak može imati vlastitu regiju (step.region),
// vlastite rečenice (step.lines, za talkMany po liku) i učinak (setFlag, travel).
// Novi tip koraka:
//  trail — prati trag šapica od točke do točke (points, count); F (njuh) ih jače osvijetli
export const MRVICA_DOG = {
  id: 'mrvica', name: 'Mrvica',
  colors: { coat: 0xd9a86b, light: 0xf6ead6, dark: 0x8a5a34, ear: 0x9a6236, eye: 0x4a2f1c, nose: 0x2a1d18 },
  look: { pattern: 'patch', ears: 'floppy', tail: 'curl', fluff: 1.1, size: 0.55 },
};

// Djedov stari pas: pomaže u co-op izazovima kad igraš sam.
export const BUNDAS_DOG = {
  id: 'bundas', name: 'Bundaš',
  colors: { coat: 0x7a5a3c, light: 0xe0cca8, dark: 0x4a3424, ear: 0x5a3e28, eye: 0x3a2616, nose: 0x1e1612 },
  look: { pattern: 'patch', ears: 'floppy', tail: 'saber', fluff: 1.25, size: 0.92 },
};

export const STORY_NPCS = [
  {
    id: 'vesna', name: 'Vesna', role: 'volonterka azila na Livadi', kind: 'human', emoji: '🧡',
    x: 90, z: 49.5, ry: -2.4, region: 'brod',
    look: { shirt: 0xe07a3f, pants: 0x3d4a5c, skin: 0xe2b48f, hair: 0x7a4a2a, scarf: 0x5fb3a5 },
    idle: [
      'Svaki pas u azilu ima ime, priču i jedno uho koje uvijek sluša vrata.',
      'Nekad mislim da psi udome nas, a ne mi njih.',
      'Kad netko dođe udomiti psa, cijeli azil zna. Repovi ne lažu.',
    ],
  },
  {
    id: 'mrvica', name: 'Mrvica', role: 'izgubljeno štene', kind: 'dog', emoji: '🐶',
    x: -23, z: -34.6, ry: 2.6, region: 'ramarin', markerY: 1.05,
    showIf: { quest: 'prica_4', fromStep: 2 }, hideIfFlag: 'mrvicaFound',
    dogDef: MRVICA_DOG,
    idle: ['Vau? ...vau.'],
  },
  {
    id: 'mrvica_azil', name: 'Mrvica', role: 'štene iz azila', kind: 'dog', emoji: '🐶',
    x: 86.5, z: 47.5, ry: -0.6, region: 'brod', markerY: 1.05,
    showIf: { flag: 'mrvicaHome' }, hideIfFlag: 'mrvicaPet',
    dogDef: MRVICA_DOG,
    idle: ['Vau! Vau-vau! (Mrvica ti donosi štapić. Opet.)', 'Mrvica ti liže njušku i odmah bježi. Ponosna je na sebe.'],
  },
];

export const STORY_CHAPTERS = [
  { id: 'prica_1', n: 1, name: 'Prazna kućica' },
  { id: 'prica_2', n: 2, name: 'Cijeli Brod traži' },
  { id: 'prica_3', n: 3, name: 'Tragovi u blatu' },
  { id: 'prica_4', n: 4, name: 'Šapice u sijenu' },
  { id: 'prica_5', n: 5, name: 'Put kući' },
];

export const STORY_QUESTS = [
  {
    id: 'prica_1', story: 1, region: 'brod', title: 'Prazna kućica', giver: 'vesna',
    text: 'Noćas je u oluji iz azila na Livadi pobjegla Mrvica, najmlađe štene. Njezina kućica je prazna, a trag je još svjež.',
    intro: [
      'Hej, ti! Ti si pas s dobrim nosom, vidi se po tome kako stojiš. Ja sam Vesna, volonterka ovdje u azilu.',
      'Noćas je grmjelo i Mrvica se uplašila. Provukla se ispod ograde i nestala. Ima tek četiri mjeseca.',
      'Njezina kućica još miriše na nju. Možeš li uhvatiti trag? Pritisni [F] i nos će ti pokazati šapice.',
    ],
    steps: [
      { type: 'trail', title: 'Prati Mrvičine šapice na tlu', label: 'trag šapica', count: 17, points: [
        { x: 88, z: 46 }, { x: 82, z: 40 }, { x: 78, z: 32 }, { x: 75, z: 22 }, { x: 74, z: 12 }, { x: 73, z: 5 },
        { x: 66, z: 1 }, { x: 56, z: 2 }, { x: 46, z: 3 }, { x: 36, z: 4 }, { x: 27, z: 8 }, { x: 22, z: 18 },
        { x: 22, z: 28 }, { x: 25, z: 38 }, { x: 26.5, z: 47 }, { x: 26.5, z: 56 }, { x: 27, z: 62 },
      ] },
      { type: 'talk', npc: 'jozo', title: 'Trag nestaje kod vode. Pitaj ribara Jozu', option: 'Hvala, Jozo', lines: [
        'Malo štene, svijetlo, s jednim smeđim uhom? Vidio sam ga u zoru!',
        'Skočilo je na teretnu skelu „Zora” koja vozi drva niz Savu. Mislio sam da je brodarovo...',
        'Skela ide do Poloja, s one strane rijeke. Tamo pristaje svako jutro.',
      ] },
      { type: 'talk', npc: 'vesna', title: 'Javi Vesni što znaš', option: 'Pronaći ćemo je', lines: [
        'Na skeli? Za Poloj? Joj, Mrvice moja... Ona ne zna ni plivati kako treba.',
        'Hvala ti. Sad barem znamo kamo je krenula. Bez tebe bih je tražila po krivim ulicama.',
        'Odmori malo. Imam ideju kako da nam cijeli Brod pomogne.',
      ] },
    ],
    reward: { bones: 140, xp: 140 },
    done: 'Mrvičin trag vodi preko Save. Vesna sada zna kamo je štene otišlo.',
  },
  {
    id: 'prica_2', story: 2, region: 'brod', title: 'Cijeli Brod traži', giver: 'vesna',
    require: { quest: 'prica_1' },
    text: 'Vesna je otisnula plakate „Traži se Mrvica”. Zalijepi ih po gradu i raspitaj se kod susjeda.',
    intro: [
      'Otisnula sam plakate: „TRAŽI SE MRVICA — svijetla, jedno smeđe uho, jako voli buhtle.”',
      'Zalijepi ih na Trgu, na Korzu, kod Tvrđave i na rivi kod mosta. Brođani čitaju plakate, vjeruj mi.',
      'I pitaj susjede. Baka Ruža sve vidi s klupe, poštar Marko sve zna, a Mica i Lora... pa, one sve čuju.',
    ],
    steps: [
      { type: 'spots', title: 'Zalijepi plakate po Brodu', how: 'Idi do žutih krugova po gradu i kod svakoga pritisni [E] da zalijepiš plakat.', count: 4, spots: [
        { x: -14, z: 3, label: 'plakat — Trg' }, { x: 36, z: 5, label: 'plakat — Korzo' },
        { x: -40, z: -24, label: 'plakat — Tvrđava' }, { x: 60, z: 70, label: 'plakat — most' },
      ], ostaje: 'zalijepljen plakat' },
      { type: 'talkMany', title: 'Raspitaj se kod susjeda', targets: ['ruza', 'marko', 'mica', 'lora'], count: 4, option: 'Zapamti', lines: {
        ruza: ['Mrvica? Ona mala svijetla? Jutros u zoru mi je pojela pola buhtle iz krila i pobjegla prema rivi! Nisam se ni naljutila.', 'Imala je ono jedno smeđe uho. Kao da ga je posudila od drugog psa.'],
        marko: ['Svako jutro nosim poštu na skelu „Zora”. Jutros je kapetan skele vikao da mu netko jede sendvič.', 'Skela pristaje na Poloju, kod Rokinog mola. Roko sve vidi s vode.'],
        mica: ['Štene? Glasno, nespretno, miriše na mlijeko i ribu. Prošlo je pored moje klupe bez pozdrava.', 'Ako ga nađeš, nauči ga manirima. Mrrr.'],
        lora: ['MRVICA! POLOJ! MRVICA! POLOJ!', 'Lora je to čula od ribara. Lora sve čuje. Lora je pametna papiga.'],
      } },
      { type: 'talk', npc: 'luka', title: 'Pitaj djeda Luku kako stići do Poloja', option: 'Pozvat ću prijatelja', lines: [
        'Do Poloja, kažeš? Skela vozi samo drva. Ali ima jedan brod...',
        'Stara brodska priča: kad dva psa zajedno pozovu brod s mosta, on pristane. Trebat će ti prijatelj.',
        'Pomozi gradu, nađi druga (ili posudi mog starog Bundaša) i brod će doći. A kad dođe, Mrvica je samo jedan dan daleko.',
      ] },
      { type: 'talk', npc: 'vesna', title: 'Vrati se Vesni', option: 'Idemo na Poloj', lines: [
        'Plakati su posvuda! Dvoje ljudi je već zvalo da žele udomiti psa iz azila. Vidiš što si {napravio|napravila}?',
        'Uzmi ovaj prsluk volontera. Neka svi znaju da radiš za azil.',
        'Kad stigneš na Poloj, pitaj ribara Roku na molu. Skela pristaje baš kod njega.',
      ] },
    ],
    reward: { bones: 240, xp: 220, item: 'vest_azil' },
    done: 'Cijeli Brod zna za Mrvicu. Sljedeća stanica: Poloj, s one strane Save.',
  },
  {
    id: 'prica_3', story: 3, region: 'poloj', title: 'Tragovi u blatu', giver: 'roko',
    require: { quest: 'prica_2', anyFlag: ['ship', 'visitedPoloj'] },
    lockedLines: ['Štene sa skele? Pričaj s Vesnom u Brodu pa dođi. Ja ne idem nigdje, ja sam ribar.'],
    text: 'Ribar Roko je vidio štene sa skele. Prati trag preko Poloja do Starog mlina.',
    intro: [
      'Ti tražiš ono štene sa skele „Zora”? Iskočilo je čim je skela dotaknula mol. Brzo je, malo.',
      'Otrčalo je prema selu, ravno baki Jelki. Kod Jelke svi gladni završe.',
      'Pitaj nju. I pazi na blato, ovdje šape ostaju bez čarapa.',
    ],
    steps: [
      { type: 'talk', npc: 'baka_jelka', title: 'Pitaj baku Jelku', option: 'Hvala, bako', lines: [
        'Mala svijetla? Dala sam joj zdjelicu mlijeka i komad kruha. Jela je kao da nije jela tjedan dana.',
        'Onda su prošle moje patkice, a ona za njima! Prema mlinu, preko polja.',
        'Patkice su se vratile, sve osim tri lutalice u blatu. Ona nije. Požuri, srce.',
      ] },
      { type: 'trail', title: 'Prati trag do Starog mlina', label: 'trag šapica', count: 6, points: [
        { x: -16, z: 10 }, { x: -18, z: 0 }, { x: -20, z: -10 }, { x: -20, z: -20 }, { x: -20, z: -29 }, { x: -20, z: -36 },
      ] },
      { type: 'hiddenSpots', title: 'Pronjuškaj oko Starog mlina', count: 3, spots: [
        { x: -32, z: -46, label: 'crvena vrpca' }, { x: -8, z: -42, label: 'prazna zdjelica' }, { x: -30, z: -40, label: 'otisak šape' },
      ] },
      { type: 'talk', npc: 'sova', title: 'Pitaj Sovu što je vidjela noću', option: 'Ramarin? Idem!', lines: [
        'Huu. Vidjela sam sve. Sove vide sve, zato rijetko pričamo.',
        'Štene je spavalo u mlinu dok nisu prošli bikeri. Motor je stao, štene je skočilo u bočnu prikolicu.',
        'Kolona je otišla prema Ranču Ramarin. Pitaj Anju tamo. I nauči se strpljenju, mladi pse. Huu.',
      ] },
    ],
    reward: { bones: 320, xp: 300, skillPoint: 1 },
    done: 'Mrvica se odvezla u bikerskoj prikolici prema Ranču Ramarin.',
  },
  {
    id: 'prica_4', story: 4, region: 'ramarin', title: 'Šapice u sijenu', giver: 'anja',
    require: { quest: 'prica_3', anyFlag: ['ramarinUnlocked', 'visitedRamarin'] },
    lockedLines: ['Štene iz Broda? Prvo dođi do nas, pse. Bikeri s Poloja znaju put.'],
    text: 'Netko na ranču krade kobasice iz kuhinje, a konji su noću nemirni. Raspitaj se i pronađi Mrvicu.',
    intro: [
      '{Dobrodošao|Dobrodošla}! Čekaj... ti tražiš štene? Onda znam zašto mi iz kuhinje nestaju kobasice!',
      'Bikeri su jučer stali na ručak. Kad su otišli, nešto malo je ostalo. Nitko ga ne može uhvatiti.',
      'Pitaj Ivu, Reu i pilota Luku. Oni su stalno vani, nešto su sigurno vidjeli.',
    ],
    steps: [
      { type: 'talkMany', title: 'Raspitaj se po ranču', targets: ['ivo', 'rea', 'luka_pilot'], count: 3, region: 'ramarin', option: 'Zapamti', lines: {
        ivo: ['Koze su noćas blejale kao da je vuk došao. Al\' vuk ne laje tako tanko.', 'Nešto je prošlo kroz tor i otišlo prema stajama.'],
        rea: ['Konji noćas nisu htjeli leći. Stajali su mirno i gledali prema balama sijena.', 'Konji znaju kad je netko malen i uplašen. Čuvali su ga.'],
        luka_pilot: ['Jutros sam letio nisko iznad paddocka. Između bala sijena vidio sam nešto svijetlo kako se miče.', 'Iz zraka izgleda kao zečić. Ali zečići ne mašu repom.'],
      } },
      { type: 'trail', title: 'Prati sitne šapice do paddocka', label: 'sitne šapice', count: 8, region: 'ramarin', points: [
        { x: -6, z: 16 }, { x: 2, z: 10 }, { x: 4, z: 0 }, { x: 3, z: -10 }, { x: -1, z: -19 }, { x: -4, z: -26 }, { x: -11, z: -29 }, { x: -18, z: -31 },
      ] },
      { type: 'talk', npc: 'mrvica', title: 'Pronađi Mrvicu', option: 'Hajde, mala. Idemo kući.', setFlag: 'mrvicaFound', lines: [
        '(Između dvije bale sijena drhti malo svijetlo štene s jednim smeđim uhom.)',
        '(Mrvica te pomiriše. Rep joj krene polako, pa sve brže. Prepoznala je miris azila na tvom krznu.)',
        '(Skoči ti pod noge i ne miče se. Od sada ide kamo ti ideš.)',
      ] },
      { type: 'talk', npc: 'anja', title: 'Dovedi Mrvicu Anji', option: 'Kako da je vratim kući?', lines: [
        'To je, dakle, moj kradljivac kobasica! Pa ona je manja od kobasice!',
        'Vesna iz Broda zvala je jutros cijeli kraj. Svi traže ovo štene.',
        'Do Broda je daleko za tako male šape. Ali imam ideju... pričaj s pilotom Lukom.',
      ] },
    ],
    reward: { bones: 380, xp: 340, skillPoint: 1 },
    done: 'Mrvica je pronađena! Sad ide uz tebe, korak po korak.',
  },
  {
    id: 'prica_5', story: 5, region: 'ramarin', title: 'Put kući', giver: 'anja',
    require: { quest: 'prica_4' },
    text: 'Vrati Mrvicu u azil na Livadi i pomozi Vesni da tri šteneta dobiju novi dom.',
    intro: [
      'Luka kaže da ide u Brod po rezervne dijelove. Ima mjesta za jednog psa i jedno štene.',
      'Avion je mali i bučan, ali let preko Dilja i Save je najljepši put kući koji znam.',
      'Idi do piste. I pozdravi mi Vesnu!',
    ],
    steps: [
      { type: 'talk', npc: 'luka_pilot', title: 'Zamoli pilota Luku za let do Broda', option: 'Poletimo!', travel: { region: 'brod', x: 84, z: 44 }, lines: [
        'Pas i štene, putnici za Brod? Kopilote, vežite se!',
        'Polijećemo s piste 08... vjetar je dobar... evo Dilja, evo Save... evo Broda!',
        'Spustit ću vas na livadu kod azila. Tamo je dovoljno trave i za mene.',
      ] },
      { type: 'talk', npc: 'vesna', title: 'Vrati Mrvicu Vesni', option: 'Mrvica je doma', setFlag: 'mrvicaHome', lines: [
        'MRVICE! (Vesna kleči u travi, a Mrvica joj skače u krilo i liže je po licu.)',
        'Ti si je {pronašao|pronašla}. Preko Save, preko Poloja, sve do Ramarina. Ne znam kako da ti zahvalim.',
        'Imam još jednu molbu. U azilu su još tri šteneta, Mrvičina braća. Pomozi mi da im nađemo dom.',
      ] },
      { type: 'talkMany', title: 'Nađi dom za tri šteneta', targets: ['ruza', 'stjepan', 'luka'], count: 3, option: 'Dogovoreno', lines: {
        ruza: ['Štene? Za mene? Dušo, ja sam sama na klupi već deset godina.', '...Dobro. Uzet ću ono najmirnije. Bit će nam lijepo na klupi.'],
        stjepan: ['Pekari ustaju u četiri. Pas bi mi pravio društvo dok tijesto raste.', 'Dovedi mi onog s najvećim apetitom. Imam buhtli i za njega.'],
        luka: ['Moj Bundaš je star i najradije spava pod klupom. Ali park je velik, a njemu treba mlađi drug.', 'Uzimam ono najživahnije. Neka tjera i mene i Bundaša da hodamo.'],
      } },
      { type: 'talk', npc: 'vesna', title: 'Javi Vesni dobre vijesti', option: 'Mrvica, idemo!', setFlag: 'mrvicaPet', lines: [
        'Sva tri šteneta imaju dom! Ruža, Stjepan i djed Luka... ne mogu vjerovati.',
        'A Mrvica... gledaj je. Ne miče se od tebe. Mislim da je ona već izabrala svoj dom.',
        'Neka ide s tobom. Samo mi je dovodi u posjet. I hvala ti, od svih pasa iz azila.',
      ] },
    ],
    reward: { bones: 600, xp: 520, skillPoint: 1, item: 'collar_heart' },
    done: 'Mrvica je doma — uz tebe. Tri šteneta imaju nove obitelji, a Brod ima novog heroja.',
  },
];

// questovi i likovi svih regija
// ------------------------------------------------------------------ VINOGORJE (nova regija sjeverno od Broda)
export const VINOGORJE_SPAWN = { x: 0, z: 60, ry: Math.PI };

export const VINOGORJE_ZONES = [
  { id: 'vino_brlicevac', name: 'Brlićevac', rect: [34, 52, 68, 76], color: '#c07a6a' },
  { id: 'vino_ulaz', name: 'Ulaz u Vinogorje', rect: [-16, 46, 16, 80], color: '#c8b58c' },
  { id: 'vino_klijet', name: 'Stara klijet', rect: [-30, 8, -4, 34], color: '#b08a5a' },
  { id: 'vino_kokosinjac', name: 'Kokošinjac', rect: [-62, 26, -34, 50], color: '#c9a061' },
  { id: 'vino_vinograd', name: 'Vinograd', rect: [12, -44, 88, 38], color: '#6b8a3c' },
  { id: 'vino_suma', name: 'Hrastova šuma', rect: [-92, -80, -34, 4], color: '#3f5f34' },
  { id: 'vino_vidikovac', name: 'Vidikovac', rect: [-12, -76, 12, -46], color: '#8a7a5c' },
  { id: 'vino_ribnjak', name: 'Ribnjak', rect: [32, -78, 66, -48], color: '#2f6f80' },
  { id: 'vinogorje', name: 'Brodsko vinogorje', rect: [-120, -120, 120, 120], color: '#6d8a3c' },
];

export const VINOGORJE_BONES = [
  [6, 50], [-10, 40], [-24, 2], [-46, 18], [-62, -20], [-80, -44], [-56, -70], [-20, -40],
  [10, -30], [30, -8], [48, 22], [70, -14], [84, 30], [60, -48], [24, -70], [-6, -72],
  [36, 40], [-70, 56], [-84, 10], [16, 20],
];

export const VINOGORJE_PEN = { x1: -58, z1: 30, x2: -40, z2: 44 };
export const VINOGORJE_CHICKENS = [
  { id: 'k1', name: 'Pepa', x: -28, z: 50, color: 0xf4efe6 },
  { id: 'k2', name: 'Kokica', x: -22, z: 34, color: 0xb8743c },
  { id: 'k3', name: 'Crna Mara', x: -46, z: 56, color: 0x2e2a28 },
  { id: 'k4', name: 'Zlatka', x: -16, z: 46, color: 0xd9a441 },
  { id: 'k5', name: 'Pjegica', x: -32, z: 22, color: 0xe6ddd0 },
];

export const VINOGORJE_NPCS = [
  {
    id: 'duro', name: 'Traktorist Đuro', role: 'vozi u Vinogorje', kind: 'human', emoji: '🚜',
    x: 66, z: -31.5, ry: Math.PI, region: 'brod', travel: 'vinogorje',
    look: { shirt: 0x3f6f9a, pants: 0x3a3428, skin: 0xd8a179, hair: 0x6b5a3f, hat: 0x2f5a3a },
    idle: ['Traktor je star, ali vuče kao mlad.', 'Gore u Vinogorju zrak je drukčiji. Pas to odmah nanjuši.'],
  },
  {
    id: 'duro_vino', name: 'Traktorist Đuro', role: 'vozi natrag u Brod', kind: 'human', emoji: '🚜',
    x: 4.5, z: 55, ry: Math.PI, region: 'vinogorje', travel: 'brod', quest: 'vino_dobrodoslica',
    look: { shirt: 0x3f6f9a, pants: 0x3a3428, skin: 0xd8a179, hair: 0x6b5a3f, hat: 0x2f5a3a },
    idle: ['Kad budeš {htio|htjela} dolje u Brod, samo reci.', 'Tartufi, grožđe i kokoši — Vinogorje ima sve.'],
    intro: [
      '{Dobrodošao|Dobrodošla} u Brodsko vinogorje! Odavde se vidi cijeli Brod i Sava.',
      'Gore žive tri dobra čovjeka koja trebaju pametnog psa: vinar Stipo, tartufarka Mara i teta Dragica s kokošima.',
      'Upoznaj ih sve troje, pa se javi meni.',
    ],
    thanks: ['Vidiš da si im se {svidio|svidjela}. Sad si {naš|naša}, vinogorski pas.'],
    busy: ['Stipo je kod klijeti, Mara na rubu šume, Dragica kod kokošinjca.'],
  },
  {
    id: 'stipo', name: 'Vinar Stipo', role: 'čuva vinograd', kind: 'human', emoji: '🍇',
    x: -12, z: 26, ry: 0.6, region: 'vinogorje',
    look: { shirt: 0x8a3f4a, pants: 0x3a3428, skin: 0xc99064, hair: 0xd8d0c4, hat: 0x6b5a3f },
    idle: ['Loza voli sunce, a čvorci vole moju lozu. Ne ide to zajedno.', 'Ova klijet je starija od mene. I od moga djeda.'],
    thanks: ['Bravo! Takvog psa nije bilo u Vinogorju otkad pamtim.'],
    busy: ['Ajde, ajde, posao čeka.'],
  },
  {
    id: 'mara', name: 'Tartufarka Mara', role: 'traži tartufe', kind: 'human', emoji: '🍄',
    x: -34, z: -8, ry: -0.6, region: 'vinogorje', quest: 'tartufi',
    look: { shirt: 0x4f6b3a, pants: 0x3f3a44, skin: 0xdcae85, hair: 0x3a2a1e, apron: 0x8a6b45 },
    idle: ['Najbolji tartufi rastu pod starim hrastovima.', 'Psi nanjuše tartuf na dva metra ispod zemlje. Ljudi ni na dva centimetra.'],
    intro: [
      'Pas! Baš te trebam. Moj stari Žućo više ne njuši kao nekad, a tartufi se ne traže sami.',
      'Prati Žućin trag u hrastovu šumu, pa njuši. Gdje zemlja zamiriše na češnjak i med, tamo kopaj.',
      'Donesi mi tri tartufa i naučit ću te tajni tartufara.',
    ],
    thanks: ['Tri tartufa! Ti imaš nos za ovo.', 'Evo, uzmi. I zapamti: najbolje rupe se opet napune nakon par minuta.'],
    busy: ['Šuma je zapadno. Prati trag, pa njuši (F) i kopaj.'],
  },
  {
    id: 'dragica', name: 'Teta Dragica', role: 'kokoši i jaja', kind: 'human', emoji: '🐔',
    x: -35, z: 40, ry: -1.2, region: 'vinogorje', quest: 'kokosi',
    look: { shirt: 0xc4553f, pants: 0x3f3a44, skin: 0xe0b48c, hair: 0x8a8580, apron: 0xf0e6d2 },
    idle: ['Kokoši znaju kad je sedam sati. Bolje od budilice.', 'Ne laj previše, pa da ne prestanu nesti.'],
    intro: [
      'Joj, dobro da si {došao|došla}! Vjetar je otvorio vrata i kokoši su se razbježale.',
      'Pet ih je. Potjeraj ih natrag u kokošinjac — kroz vrata, s istočne strane ograde.',
      'A usput su mi negdje u travi ostala tri jaja. Nanjuši ih (F), molim te.',
    ],
    thanks: ['Sve na broju! I jaja cijela!', 'Evo ti nešto za trud, zlato moje.'],
    busy: ['Kokoši! Pa jaja! Pa k meni!'],
  },
];

export const VINOGORJE_QUESTS = [
  {
    id: 'vino_dobrodoslica', region: 'vinogorje', title: 'Dobrodošlica u Vinogorju', giver: 'duro_vino',
    text: 'Đuro te dovezao u Brodsko vinogorje. Upoznaj Stipu, Maru i Dragicu.',
    steps: [
      { type: 'talkMany', title: 'Upoznaj ljude Vinogorja', targets: ['stipo', 'mara', 'dragica'], count: 3, option: 'Drago mi je',
        lines: {
          stipo: ['Stipo, drago mi je. Ovo je moja klijet, a ono dolje moj vinograd.', 'Ako budeš {imao|imala} vremena, imam ja posla za jednog lajavca.'],
          mara: ['Mara. Tražim tartufe po šumi već trideset godina.', 'Vidim po nosu da si ti tragač. Javi se kad budeš {spreman|spremna}.'],
          dragica: ['Dragica, a ovo su moje kokoši. Barem kad su na broju...', 'Vrati se do mene, trebat ću te.'],
        } },
      { type: 'talk', title: 'Javi se Đuri', npc: 'duro_vino' },
    ],
    reward: { bones: 120, xp: 110 },
    done: 'Vinogorje te prihvatilo. Sad te čekaju tri posla: kokoši, tartufi i čvorci.',
  },
  {
    id: 'kokosi', region: 'vinogorje', title: 'Kokoši u kokošinjac', giver: 'dragica',
    require: { quest: 'vino_dobrodoslica' },
    text: 'Pet kokoši se razbježalo. Potjeraj ih kroz vrata u ograđeni kokošinjac, pa nanjuši tri jaja u travi.',
    steps: [
      { type: 'flock', title: 'Potjeraj kokoši u kokošinjac', flock: 'kokosi', count: 5 },
      { type: 'hiddenSpots', title: 'Nanjuši jaja u travi', spots: [
        { x: -20, z: 56, label: 'jaje' }, { x: -62, z: 54, label: 'jaje' }, { x: -28, z: 8, label: 'jaje' },
      ], count: 3 },
      { type: 'talk', title: 'Donesi jaja Dragici', npc: 'dragica' },
    ],
    reward: { bones: 220, xp: 200, treat: 'kolacic', qty: 3 },
    done: 'Kokoši su na broju, jaja u košari. Dragica ti je ispekla kolačiće.',
  },
  {
    id: 'tartufi', region: 'vinogorje', title: 'Tajna tartufara', giver: 'mara',
    require: { quest: 'vino_dobrodoslica' },
    text: 'Mara traži tri tartufa. Prati trag starog Žuće u hrastovu šumu i kopaj gdje zamiriše.',
    steps: [
      { type: 'trail', title: 'Prati Žućin trag u šumu', label: 'Žućin trag', points: [
        { x: -38, z: -12 }, { x: -44, z: -18 }, { x: -50, z: -22 }, { x: -56, z: -26 }, { x: -60, z: -32 }, { x: -63, z: -38 },
      ], count: 6 },
      { type: 'dig', title: 'Iskopaj tartufe', spots: [
        { x: -66, z: -44, label: 'tartuf' }, { x: -74, z: -56, label: 'tartuf' }, { x: -54, z: -60, label: 'tartuf' },
      ], count: 3 },
      { type: 'talk', title: 'Donesi tartufe Mari', npc: 'mara' },
    ],
    reward: { bones: 260, xp: 240, skillPoint: 1 },
    done: 'Mara ti je otkrila tajnu: rupe s blagom se pune same. Njuši (F) i kopaj (E) gdje god ideš.',
  },
  {
    id: 'cvorci', region: 'vinogorje', title: 'Čvorci u vinogradu', giver: 'stipo',
    require: { quest: 'vino_dobrodoslica' },
    intro: [
      'Vidiš ona crna jata nad lozom? Čvorci! Pojedu mi pola berbe.',
      'Ne treba ih ozlijediti — samo zalaj (B) da odlete. Četiri jata su.',
      'A ako nađeš grozdove koje su otkinuli, donesi mi ih.',
    ],
    text: 'Čvorci jedu Stipino grožđe. Lavežom ([B]) otjeraj četiri jata i pokupi otkinute grozdove.',
    steps: [
      { type: 'bark', title: 'Otjeraj čvorke lavežom', how: 'Čvorci su jata ptica u vinogradu. Priđi im blizu i zalaj ([B]).', visual: 'birds', label: 'jato čvoraka', targets: [
        { x: 30, z: -22 }, { x: 62, z: -36 }, { x: 40, z: 16 }, { x: 72, z: 22 },
      ], count: 4 },
      { type: 'spots', title: 'Pokupi otkinute grozdove', spots: [
        { x: 34, z: -16 }, { x: 58, z: -9 }, { x: 46, z: 23 },
      ].map((p) => ({ ...p, label: 'grozd' })), count: 3 },
      { type: 'talk', title: 'Javi Stipi', npc: 'stipo' },
    ],
    thanks: ['Čvorci su otišli, a grozdovi su na sigurnom. Takvog psa nije bilo u Vinogorju otkad pamtim!', 'Evo ti medenjaka. Ako se čvorci vrate, znam koga zovem.'],
    reward: { bones: 240, xp: 220, treat: 'medenjak', qty: 2 },
    done: 'Vinograd je miran, a Stipo kaže da je ovo najbolja berba u deset godina.',
  },
  {
    id: 'vidikovac', region: 'vinogorje', title: 'Košara za azil', giver: 'stipo',
    require: { allQuests: ['kokosi', 'tartufi', 'cvorci'] },
    intro: [
      '{Pomogao|Pomogla} si cijelom Vinogorju. Sad ti ja nešto pokažem.',
      'Popni se na vidikovac na sjeveru (kamena kula, rampa je s južne strane), pa pogledaj prema Brodu. Vidi se i azil na Livadi.',
      'Onda ti dam košaru — grožđe, jaja i tartufi za Vesnu i pse u azilu.',
    ],
    text: 'Popni se na vidikovac, pa odnesi Stipinu košaru Vesni u azil u Brodu.',
    steps: [
      { type: 'reach', title: 'Popni se na vidikovac', how: 'Vidikovac je kamena kula na sjeveru Vinogorja. Popni se drvenom rampom s južne strane do vrha.', x: 0, z: -62, r: 3.6 },
      { type: 'talk', title: 'Uzmi košaru od Stipe', npc: 'stipo',
        lines: { stipo: ['Lijepo, a? Cijeli Brod na dlanu.', 'Evo košare. Grožđe, jaja i Marin tartuf. Neka Vesna proda tartuf i kupi hranu psima.'] } },
      { type: 'talk', title: 'Odnesi košaru Vesni u azil', npc: 'vesna', region: 'brod',
        lines: { vesna: ['Košara iz Vinogorja? Tartuf?! Ovo je pola mjeseca hrane za azil!', 'Ti stvarno povezuješ cijeli kraj. Hvala ti, od svih nas.'] } },
    ],
    reward: { bones: 420, xp: 380, skillPoint: 1, item: 'boots_vine' },
    done: 'Azil ima hranu za pola mjeseca, a Vinogorje novog prijatelja. Stipo ti šalje čizmice vinogradara.',
  },
];

// ------------------------------------------------------------------ KATAKOMBE TVRĐAVE (co-op tamnica, bez borbe)
// Pet dvorana ispod Tvrđave Brod: ploče, sanduci, izbočina, zagonetka mirisa i kanal sa strujom.
// Svaka prepreka ima rješenje za jednog psa (sanduk, jača osobina) i lakše rješenje u paru.
export const KATAKOMBE_SPAWN = { x: 0, z: 17, ry: Math.PI };
export const KATAKOMBE_ZONES = [
  { id: 'kat_ulaz', name: 'Ulaz u katakombe', rect: [-12, 10, 12, 24], color: '#6d5f4c' },
  { id: 'kat_ploce', name: 'Dvorana ploča', rect: [-12, -10, 12, 10], color: '#7a6a52' },
  { id: 'kat_izbocina', name: 'Dvorana izbočine', rect: [-12, -32, 12, -10], color: '#6e604c' },
  { id: 'kat_mirisi', name: 'Dvorana mirisa', rect: [-12, -52, 12, -32], color: '#7c6a4f' },
  { id: 'kat_kanal', name: 'Podzemni kanal', rect: [-12, -80, 12, -52], color: '#3f6470' },
  { id: 'kat_riznica', name: 'Riznica Tvrđave', rect: [-12, -96, 12, -80], color: '#8a7240' },
  { id: 'katakombe', name: 'Katakombe Tvrđave', rect: [-120, -120, 120, 120], color: '#5e5242' },
];
// Pragovi osobina za rješenja bez pomoći (ukupno: pasmina + bodovi + oprema)
export const DUNGEON_RULES = {
  heavySnaga: 8, // težak sanduk sam
  currentIzd: 8, // plivanje uz struju u kanalu
  currentSwim: 1.6, // ili stat plivanja (Plivač, oprema)
  scentNjuh: 8, // njuh otkriva cijeli redoslijed urni
  riddlePamet: 7, // natpis se može pročitati do kraja
  firstReward: { bones: 400, xp: 450, item: 'charm_katakombe' },
  dailyReward: { bones: 150, xp: 180 },
  coopBonus: 0.25, // +25 % nagrade za svakog drugog psa u riznici (najviše +75 %)
};
export const KATAKOMBE_NPCS = [
  {
    id: 'iva', name: 'Arheologinja Iva', role: 'istražuje katakombe', kind: 'human', emoji: '🏺',
    x: -88.5, z: -45.5, ry: Math.PI / 2 + 0.4, region: 'brod', travel: 'katakombe', quest: 'katakombe',
    look: { shirt: 0xb8864a, pants: 0x4a4436, skin: 0xe0b28a, hair: 0x7a4a2a, hat: 0xd9c08a },
    idle: ['Ispod Tvrđave je cijeli grad hodnika. Ljudi su tu skrivali hranu, vino i… pse?', 'Bez pasjeg nosa ovdje bih se izgubila u minuti.'],
    intro: [
      'Pas! Našla sam ulaz u stare katakombe ispod Tvrđave. Pet dvorana, svaka s mehanizmom.',
      'Nema tu čudovišta, samo ploče, sanduci, urne koje mirišu i kanal s jakom strujom. I na kraju škrinja.',
      'Možeš proći i bez društva ako je tvoj pas jak, spretan i pametan. S prijateljem je lakše: dva psa vide više od jednog.',
    ],
    thanks: ['{Otvorio|Otvorila} si škrinju Tvrđave! Ovo ću upisati u knjigu Broda.', 'Ključ je tvoj. Katakombe se svaki dan malo promijene, pa navrati opet.'],
    busy: ['Stube dolje su iza mene. Pazi na ploče, sanduke i struju.'],
    lockedLines: ['Stube dolje su strme, a mehanizmi stari. Prvo pomogni čuvaru Ivanu s ključevima Tvrđave i dođi kad budeš razina 4.'],
  },
  {
    id: 'iva_kat', name: 'Arheologinja Iva', role: 'čeka na ulazu', kind: 'human', emoji: '🏺',
    x: -5.2, z: 19.5, ry: Math.PI / 2, region: 'katakombe', travel: 'brod',
    look: { shirt: 0xb8864a, pants: 0x4a4436, skin: 0xe0b28a, hair: 0x7a4a2a, hat: 0xd9c08a },
    idle: [
      'Dvorana ploča: obje ploče moraju biti pritisnute. Nemaš društva? Gurni sanduk na jednu.',
      'Težak sanduk ide polako. Pas sa Snagom 8 ili dva psa zajedno guraju ga brže.',
      'Urne: njuškaj (F) da vidiš redoslijed. Natpis na kamenu čita pas s Pameti 7.',
      'Kanal: struja je jaka. Spusti most pločom ili plivaj ako imaš Izdržljivost 8.',
      'Zapelo ti je nešto? Kamen povratka u svakoj dvorani vraća sanduke na mjesto.',
    ],
    busy: ['Hodnik vodi ravno na sjever. Ja ću čekati ovdje.'],
  },
];
export const KATAKOMBE_QUESTS = [
  {
    id: 'katakombe', region: 'brod', title: 'Katakombe Tvrđave', giver: 'iva', coop: true, soloOk: true,
    require: { quest: 'kljucevi', level: 4 },
    text: 'Siđi u katakombe ispod Tvrđave i otvori staru škrinju. Bez borbe: ploče, sanduci, njuh i plivanje. Lakše u paru.',
    steps: [
      { type: 'flag', title: 'Siđi u katakombe', how: 'Stube su iza arheologinje Ive kod Tvrđave. Stani kraj njih i pritisni [E].', flag: 'kat_usao', region: 'brod', x: -91.5, z: -49 },
      { type: 'flag', title: 'Otvori vrata Dvorane ploča', how: 'Na podu su dvije ploče i obje moraju biti pritisnute. Stani na jednu, a na drugu gurni drveni sanduk (ili neka stane prijatelj).', flag: 'kat_d1', region: 'katakombe', x: 0, z: -3 },
      { type: 'flag', title: 'Popni se na izbočinu', how: 'Izbočina je previsoka za običan skok. Doguraj veliki sanduk do zida (Snaga 8 ili dva psa guraju brže), pa skoči ([Skok]) na sanduk i gore.', flag: 'kat_izbocina', region: 'katakombe', x: 0, z: -24 },
      { type: 'flag', title: 'Dotakni urne pravim redom', how: 'U dvorani pritisni [F]: iznad urni se pojave brojevi. Dotakni urne tim redom ([E]). Pomaže i natpis na kamenu.', flag: 'kat_d3', region: 'katakombe', x: 0, z: -42 },
      { type: 'flag', title: 'Prijeđi podzemni kanal', how: 'Most se spusti dok nešto stoji na ploči. Gurni mali sanduk na ploču i pređi most. Na drugoj strani povuci polugu ([E]) da most ostane dolje.', flag: 'kat_kanal', region: 'katakombe', x: 0, z: -65 },
      { type: 'flag', title: 'Otvori škrinju Tvrđave', how: 'Škrinja je u zadnjoj dvorani. Priđi joj i pritisni [E].', flag: 'kat_skrinja', region: 'katakombe', x: 0, z: -88 },
      { type: 'talk', title: 'Javi se Ivi u Tvrđavi', how: 'Tajne stube iza škrinje vode ravno gore u Tvrđavu, do Ive. Ili se vrati do nje na ulaz u katakombe.', npc: 'iva', alt: ['iva_kat'], region: 'brod' },
    ],
    thanks: ['{Otvorio|Otvorila} si škrinju Tvrđave! Ovo ću upisati u knjigu Broda.', 'Katakombe se svaki dan malo promijene, pa navrati opet po blago.'],
    reward: { bones: 350, xp: 420, skillPoint: 1 },
    done: 'Katakombe su otvorene. Iva ih upisuje u knjigu Broda, a ti se možeš vratiti po blago svaki dan.',
  },
];

// ------------------------------------------------------------------ IZAZOVI S MEDALJAMA
// Tri discipline na livadi i u Savi. Bronca je za quest, srebro i zlato traže jačeg psa
// (osobine, oprema, vještine, poslastice). Broncu stigne i sporija pasmina uz malo osobina ili teniserke; srebro samo izgrađen pas.
export const MEDALS = [
  { id: 'bronca', icon: '🥉', name: 'bronca' },
  { id: 'srebro', icon: '🥈', name: 'srebro' },
  { id: 'zlato', icon: '🥇', name: 'zlato' },
];
export const CHALLENGES = {
  trk: {
    id: 'trk', kind: 'run', region: 'brod', icon: '🏃', name: 'Sprint po Rivi',
    what: 'Ravno po šetnici uz Savu, kroz tri obruča do cilja.',
    stat: 'speed', statName: 'brzina',
    help: 'Brzinu dižu Spretnost (C), teniserke, šilterica, vještina Brzina i kolačić iz dućana. Drži Shift za sprint.',
    start: { x: -78, z: 74 },
    finish: { x: 5, z: 74 },
    gates: [{ x: -55, z: 74 }, { x: -32, z: 74 }, { x: -9, z: 74 }],
    times: [10.5, 7.1, 6.5], maxTime: 30,
    rewards: [{ bones: 60, xp: 80 }, { bones: 90, xp: 120 }, { bones: 140, xp: 180, skillPoint: 1 }],
  },
  skok: {
    id: 'skok', kind: 'jump', region: 'brod', icon: '🤸', name: 'Toranj spretnosti',
    what: 'Penji se po platformama i zazvoni zvonima. Svako je više od prethodnog.',
    stat: 'jump', statName: 'skok',
    help: 'Skok dižu Spretnost (C), planinarske čizme, kaciga, potkova i medenjak. Vještina Akrobat daje dvostruki skok (Space u zraku).',
    // platforme: x, z, visina vrha; zvono na trećoj (bronca), četvrtoj (srebro) i petoj (zlato)
    platforms: [
      { x: 65, z: 19.6, h: 1 },
      { x: 65, z: 17.0, h: 2 },
      { x: 65, z: 14.4, h: 3, medal: 0 }, // stepenice do bronce najviše 1 m: dosegne ih svaka pasmina bez bodova (najslabiji skok ima Mo, oko 1,03 m)
      { x: 67.6, z: 14.4, h: 5.15, medal: 1 },
      { x: 70.2, z: 14.4, h: 7.85, medal: 2 },
    ],
    size: 2.6,
    rewards: [{ bones: 60, xp: 80 }, { bones: 90, xp: 120 }, { bones: 140, xp: 180, skillPoint: 1 }],
  },
  plivanje: {
    id: 'plivanje', kind: 'swim', region: 'brod', icon: '🏊', name: 'Savski maraton',
    what: 'Sa šetnice u Savu, oko tri bove i natrag na šetnicu do cilja.',
    stat: 'swim', statName: 'plivanje',
    help: 'Plivanje dižu Izdržljivost (C), savska školjka, vještina Plivač i Ogrlica trojca.',
    start: { x: 38, z: 79.3 },
    finish: { x: 17, z: 79.3 },
    gates: [{ x: 38, z: 100 }, { x: 18, z: 111 }, { x: 12, z: 95 }],
    times: [29, 20, 17], maxTime: 70,
    rewards: [{ bones: 60, xp: 80 }, { bones: 90, xp: 120 }, { bones: 140, xp: 180, skillPoint: 1 }],
  },
};

/**
 * Granice medalja za ovog psa. Vrijeme je obrnuto razmjerno brzini, pa pas koji je po prirodi sporiji od
 * najbržeg dobije razmjerno više vremena za srebro i zlato: svaki pas treba jednako vježbe. Bronca je ista za sve.
 */
const NAJBRZI = Math.max(...DOGS.map((d) => d.stats.speed));
export function graniceMedalja(ch, dogId) {
  if (ch.stat !== 'speed') return ch.times;
  const k = NAJBRZI / (DOGS.find((d) => d.id === dogId)?.stats.speed || NAJBRZI);
  return ch.times.map((t, i) => (i ? Math.round(t * k * 10) / 10 : t));
}

export const CHALLENGE_NPCS = [
  {
    id: 'ana', name: 'Trenerica Ana', role: 'izazovi s medaljama', kind: 'human', emoji: '🏅',
    x: 61.6, z: 22.6, ry: 0.5, region: 'brod', challenges: true,
    look: { shirt: 0x2f7fc1, pants: 0x232b36, skin: 0xe6b48f, hair: 0xb5652a, hat: 0xf2f2f2 },
    idle: [
      'Boris trenira, a ja mjerim. Tri discipline, tri medalje.',
      'Bronca je za svakog upornog psa. Zlato traži psa koji je stvarno vježbao.',
      'Ne ide? Pogledaj lik psa (C). Bodovi osobina i oprema rade čuda.',
    ],
    intro: [
      'Bok! Ja sam Ana i mjerim vrijeme. Ovdje se ne pobjeđuje druge pse, nego sebe od jučer.',
      'Tri discipline: Sprint po Rivi uz Savu, Toranj spretnosti iza mene i Savski maraton u Savi.',
      'Običan pas neće odmah stići. Skupi bodove osobina, opremu i vještine, pa se vrati.',
    ],
    thanks: ['Medalja je tvoja! Vidiš kako se trud isplati?'],
    busy: ['Startni krugovi svijetle na tlu. Uđi u krug i pritisni [E]. Vrijeme teče čim izađeš.'],
  },
];
export const CHALLENGE_QUESTS = [
  {
    id: 'izazov_trk', region: 'brod', title: 'Sprint po Rivi', giver: 'ana',
    require: { level: 3 },
    text: 'Istrči Rivu uz Savu kroz tri obruča brže od 10,5 sekundi.',
    intro: ['Sprint po Rivi: ▶ START je na zapadnom kraju šetnice uz Savu, 🏁 CILJ kod klupa u sredini. Strelice na tlu pokazuju put. Za broncu treba ispod 10,5 sekundi.', 'Sprint (Shift) je obavezan. Ako ne stigneš, digni Spretnost ili nabavi teniserke.'],
    steps: [
      { type: 'flag', title: 'Istrči Rivu od ▶ START do 🏁 CILJ za manje od 10,5 s', how: 'Stani u zeleni krug ispod slavoluka ▶ START i pritisni [E]. Vrijeme kreće kad izađeš iz kruga. Trči ([Shift]) kroz 3 obruča do slavoluka 🏁 CILJ.', flag: 'iz_trk_bronca', region: 'brod', x: -78, z: 74 },
      { type: 'talk', title: 'Javi se Ani', npc: 'ana' },
    ],
    reward: { bones: 120, xp: 160 },
    done: 'Riva je istrčana. Srebro čeka psa koji još malo potrenira, a zlato pravog šampiona.',
  },
  {
    id: 'izazov_skok', region: 'brod', title: 'Toranj spretnosti', giver: 'ana',
    require: { level: 3 },
    text: 'Popni se na Toranj spretnosti i zazvoni brončanim zvonom.',
    intro: ['Toranj iza mene ima pet platformi. Na trećoj je brončano zvono.', 'Zadnji skok do njega je visok. Treba ti jači skok: Spretnost, čizme ili medenjak.'],
    steps: [
      { type: 'flag', title: 'Popni se na toranj do brončanog zvona', how: 'Toranj ima 5 platformi. Skači ([Skok]) s jedne na drugu. Kad staneš na treću, zazvoni brončano zvono.', flag: 'iz_skok_bronca', region: 'brod', x: 65, z: 19.6 },
      { type: 'talk', title: 'Javi se Ani', npc: 'ana' },
    ],
    reward: { bones: 120, xp: 160 },
    done: 'Brončano zvono je tvoje. Srebrno i zlatno su još više.',
  },
  {
    id: 'izazov_plivanje', region: 'brod', title: 'Savski maraton', giver: 'ana',
    require: { level: 3 },
    text: 'Oplivaj tri bove u Savi i vrati se na šetnicu brže od 29 sekundi.',
    intro: ['Savski maraton kreće iz zelenog kruga ▶ START na šetnici. Plivaš do tri bove redom, pa natrag na obalu u krug 🏁 CILJ. Strelice na vodi i svjetlosni stup pokazuju kamo.', 'Za broncu treba ispod 29 sekundi. Stigne je svaki pas ako pliva ravno od bove do bove. S više Izdržljivosti ili savskom školjkom ide lakše.'],
    steps: [
      { type: 'flag', title: 'Otplivaj Savski maraton za manje od 29 s', how: 'Stani u zeleni krug ▶ START na šetnici i pritisni [E]. Plivaj do 3 bove redom (prate te strelice na vodi), pa se vrati na obalu u krug 🏁 CILJ. Presporo? Potroši bodove na Izdržljivost (C).', flag: 'iz_plivanje_bronca', region: 'brod', x: 38, z: 79.3 },
      { type: 'talk', title: 'Javi se Ani', npc: 'ana' },
    ],
    reward: { bones: 120, xp: 160 },
    done: 'Sava te poštuje. Srebro je ispod 20 s, a zlato ispod 17 s.',
  },
  {
    id: 'trojac', region: 'brod', title: 'Brodski trojac', giver: 'ana', finale: true,
    require: { allQuests: ['izazov_trk', 'izazov_skok', 'izazov_plivanje'], level: 5 },
    text: 'Osvoji srebrnu medalju 🥈 u sve tri utrke: Sprint po Rivi, Toranj spretnosti i Savski maraton. Za to pas mora biti jači: rasporedi bodove osobina (C) i nosi dobru opremu.',
    intro: ['Tri bronce? Sad pravi izazov: srebro u trčanju, skoku i plivanju.', 'To ne ide bez treninga. Rasporedi bodove osobina, nosi pravu opremu i uzmi poslasticu prije starta.'],
    steps: [
      { type: 'flag', title: 'Sprint po Rivi: osvoji srebro 🥈', how: 'Stani u zeleni krug ▶ START na Rivi i pritisni [E]. Trči ([Shift]) kroz 3 obruča do 🏁 CILJ-a. Vrijeme za srebro ovisi o tvom psu i piše uz štopericu. Presporo? Digni Spretnost (C), obuj teniserke ili pojedi kolačić prije starta.', flag: 'iz_trk_srebro', region: 'brod', x: -78, z: 74 },
      { type: 'flag', title: 'Toranj spretnosti: zazvoni srebrnim zvonom 🥈', how: 'Srebrno zvono je na četvrtoj platformi, iznad brončanog. Skači ([Skok]) gore. Ne dobaciš? Digni Spretnost (C), obuj planinarske čizme ili pojedi medenjak.', flag: 'iz_skok_srebro', region: 'brod', x: 65, z: 19.6 },
      { type: 'flag', title: 'Savski maraton: osvoji srebro 🥈', how: 'Stani u zeleni krug ▶ START na šetnici i pritisni [E]. Oplivaj 3 bove pa natrag u 🏁 CILJ za manje od 20 s. Presporo? Digni Izdržljivost (C) ili nađi savsku školjku.', flag: 'iz_plivanje_srebro', region: 'brod', x: 38, z: 79.3 },
      { type: 'talk', title: 'Javi se Ani', npc: 'ana' },
    ],
    reward: { bones: 400, xp: 500, skillPoint: 1, item: 'collar_trojac' },
    done: 'Brodski trojac! Ogrlica trojca je tvoja, a tvoj pas je pravi sportaš.',
  },
];

// ------------------------------------------------------------------ KUKURUZNI LABIRINT (Ramarin, co-op, bez borbe)
// Labirint se mijenja svaki dan (isti za sve igrače). Kroz kukuruz vodi njuh (F) ili pas na
// vidikovcu, na Gumnu trebaju dvije ploče (dva psa ili bala sijena), a strašila pjevaju
// melodiju koju psi ponove lavežom. U srcu je zlatni klip.
export const LABIRINT_SPAWN = { x: 0, z: 42, ry: Math.PI };
export const LABIRINT_ZONES = [
  { id: 'lab_ulaz', name: 'Ulaz u labirint', rect: [-26, 29, 26, 54], color: '#b9a46a' },
  { id: 'lab_kukuruz', name: 'Kukuruz', rect: [-22, -3.5, 22, 29], color: '#8aa04a' },
  { id: 'lab_gumno', name: 'Gumno', rect: [-22, -18, 22, -3.5], color: '#c8a45c' },
  { id: 'lab_strasila', name: 'Pjevajuća strašila', rect: [-22, -34, 22, -18], color: '#a89a5a' },
  { id: 'lab_klip', name: 'Zlatni klip', rect: [-22, -56, 22, -34], color: '#d9b84a' },
  { id: 'labirint', name: 'Kukuruzni labirint', rect: [-120, -120, 120, 120], color: '#8aa04a' },
];
export const LABIRINT_RULES = {
  sniffCells: 3, // koliko polja naprijed pokaže njuh; +1 za svaka 2 boda Njuha iznad 4
  pametHint: 7, // od ove Pameti strašila pokažu i brojeve
  baleSnaga: 7, // od ove Snage bala ide punom brzinom (slabiji pas gura sporije, nikad ne zapne)
  coopBonus: 0.25,
  fastSeconds: 300,
  firstReward: { bones: 380, xp: 420, item: 'hat_kukuruz' },
  dailyReward: { bones: 140, xp: 160 },
};
export const LABIRINT_NPCS = [
  {
    id: 'kata', name: 'Ratarica Kata', role: 'čuva kukuruzni labirint', kind: 'human', emoji: '🌽',
    x: -75.5, z: -2.5, ry: -Math.PI / 2, region: 'ramarin', travel: 'labirint', quest: 'labirint',
    look: { shirt: 0xd9a03f, pants: 0x4a5a3a, skin: 0xe2b48f, hair: 0x5a3a22, hat: 0xe8d08a },
    idle: ['Kukuruz je ove godine viši od konja. Savršen za labirint!', 'Svako jutro premjestim bale i otvorim druge prolaze. Nitko ne zna put napamet.'],
    intro: [
      'Pas! Posadila sam labirint od kukuruza, a u sredini sam sakrila zlatni klip.',
      'Nema tu ničeg strašnog: njuh te vodi kroz kukuruz, s vidikovca se vidi pravi put, a strašila samo pjevaju.',
      'Na Gumnu trebaš pritisnuti dvije ploče odjednom. Dva psa to lako, a sam možeš gurnuti balu sijena.',
      'Labirint je svaki dan drukčiji. Dovedi prijatelja, zajedno je zabavnije!',
    ],
    thanks: ['Zlatni klip! {Našao|Našla} si ga! Upisujem te na ploču pobjednika.', 'Šešir je tvoj. Sutra će kukuruz pokazati neke nove putove.'],
    busy: ['Vrata labirinta su iza mene. Sretno u kukuruzu!'],
    lockedLines: ['Labirint je velik i lako se izgubiti. Dođi kad budeš razina 6, pa ćemo zajedno pronaći zlatni klip.'],
  },
  {
    id: 'kata_lab', name: 'Ratarica Kata', role: 'čeka na ulazu', kind: 'human', emoji: '🌽',
    x: -5.5, z: 44.5, ry: Math.PI / 2, region: 'labirint', travel: 'ramarin',
    look: { shirt: 0xd9a03f, pants: 0x4a5a3a, skin: 0xe2b48f, hair: 0x5a3a22, hat: 0xe8d08a },
    idle: [
      '{Izgubio|Izgubila} si se? Pritisni [F]: njuh pokaže nekoliko polja pravog puta. Što bolji Njuh, to dalje vidiš.',
      'Pas na vidikovcu vidi cijeli labirint. Dok stoji gore, suncokreti svijetle na pravom putu za sve pse.',
      'Gumno: obje ploče moraju biti pritisnute. Nemaš društva? Gurni balu sijena na jednu. Jači pas je gura brže.',
      'Strašila pjevaju kad pozvoniš zvonom. Zalaj (B) kod svakog strašila istim redom. Pametan pas vidi i brojeve.',
      'Sa zlatnog klipa vodi prečac natrag do mene.',
    ],
    busy: ['Kukuruz je visok, ali put uvijek postoji.'],
  },
];
export const LABIRINT_QUESTS = [
  {
    id: 'labirint', region: 'ramarin', title: 'Kukuruzni labirint', giver: 'kata', coop: true, soloOk: true,
    require: { level: 6, anyFlag: ['visitedRamarin'] },
    text: 'Ratarica Kata je posadila labirint od kukuruza koji se mijenja svaki dan. U sredini je zlatni klip. Bez borbe: njuh, vidikovac, bala sijena i strašila koja pjevaju.',
    steps: [
      { type: 'flag', title: 'Uđi u kukuruzni labirint', how: 'Vrata su kod ratarice Kate na zapadu ranča. Stani ispred njih i pritisni [E].', flag: 'lab_usao', region: 'ramarin', x: -78.5, z: -6 },
      { type: 'flag', title: 'Pronađi put kroz kukuruz', how: 'Pritisni [F]: zlatne iskrice pokažu dio puta. Ili se popni na vidikovac (rampa desno od ulaza) i pogledaj labirint odozgo.', flag: 'lab_kroz', region: 'labirint', x: 0, z: -5 },
      { type: 'flag', title: 'Otvori vrata Gumna', how: 'Dvije drvene ploče moraju biti pritisnute u isto vrijeme. Stani na jednu, a na drugu gurni balu sijena (ili neka stane prijatelj).', flag: 'lab_g1', region: 'labirint', x: 0, z: -11 },
      { type: 'flag', title: 'Ponovi pjesmu strašila', how: 'Pozvoni zvonom ([E]) i zapamti kojim redom strašila zasvijetle. Zatim istim redom stani kod svakog strašila i zalaj ([B]).', flag: 'lab_g2', region: 'labirint', x: 0, z: -26 },
      { type: 'flag', title: 'Uzmi zlatni klip', how: 'Klip je na postolju ispred vjetrenjače. Priđi i pritisni [E].', flag: 'lab_klip', region: 'labirint', x: 0, z: -46 },
      { type: 'talk', title: 'Javi se Kati na ulazu', npc: 'kata_lab' },
    ],
    thanks: ['Zlatni klip! {Našao|Našla} si ga! Upisujem te na ploču pobjednika.', 'Sutra će kukuruz pokazati neke nove putove. Dođi opet!'],
    reward: { bones: 300, xp: 380, skillPoint: 1 },
    done: 'Kata je upisala tvoje ime na ploču pobjednika labirinta. Sutra je labirint opet drukčiji!',
  },
];

// ------------------------------------------------------------------ NOVE RAZINE I QUESTOVI (v1.12)
// Tri nove tamnice bez borbe (pogon: tamnica.js, opisi: loznica.js, marsonija.js, jelas.js)
// i novi questovi na Poloju i Ramarinu. Sve vezano za Slavonski Brod i okolicu:
// tvornica Đuro Đaković (vagoni od 1922.), rimska Marsonija uz Savu, ornitološki
// rezervat Ribnjaci Jelas, rode, dabrovi, posavski gonič i posavski konj.
export const LOZNICA_SPAWN = { x: 0, z: 17, ry: Math.PI };
export const MARSONIJA_SPAWN = { x: 0, z: 17, ry: Math.PI };
export const JELAS_SPAWN = { x: 0, z: 17, ry: Math.PI };
// ulazi u svijetu iznad: ry = kamo gleda kapija; out = gdje se pas pojavi kad izađe
export const LOZNICA_ENTRANCE = { region: 'brod', x: 80, z: -84, ry: 0, r: 3.6, out: { x: 80, z: -80.4, ry: 0 } };
export const MARSONIJA_ENTRANCE = { region: 'poloj', x: 12, z: -62, ry: 0, r: 3.6, out: { x: 12, z: -58.4, ry: 0 } };
export const LEDENA_SPAWN = { x: 0, z: 17, ry: Math.PI };
export const LEDENA_ENTRANCE = { region: 'papuk', x: -104, z: 80, ry: 0, r: 3.6, out: { x: -104, z: 84, ry: 0 } };
export const JELAS_ENTRANCE = { region: 'ramarin', x: -30, z: 84, ry: Math.PI, r: 3.6, out: { x: -30, z: 80.4, ry: Math.PI } };

const zoneRows = (prefix, rows, all) => [
  ...rows.map(([id, name, z1, z2, color]) => ({ id: `${prefix}_${id}`, name, rect: [-12.5, z1, 12.5, z2], color })),
  { id: all[0], name: all[1], rect: [-120, -120, 120, 120], color: all[2] },
];
export const LOZNICA_ZONES = zoneRows('loz', [
  ['ulaz', 'Ulaz u ložionicu', 10, 25, '#6a4a3a'],
  ['vagonet', 'Dvorana vagoneta', -14, 10, '#7a5a44'],
  ['okretnica', 'Okretnica', -40, -14, '#6e5442'],
  ['ventili', 'Parni ventili', -62, -40, '#5f5a55'],
  ['lokomotiva', 'Lokomotiva 1922.', -84, -62, '#4a3a30'],
  ['spremiste', 'Spremište strojovođe', -99, -84, '#8a7240'],
], ['loznica', 'Stara ložionica', '#5a4236']);
export const MARSONIJA_ZONES = zoneRows('mar', [
  ['ulaz', 'Ulaz u Marsoniju', 10, 25, '#c8bba0'],
  ['mozaik', 'Mozaik CAVE CANEM', -14, 10, '#d8c9a8'],
  ['terme', 'Rimske terme', -40, -14, '#a9c4c9'],
  ['miljokaz', 'Miljokaz', -64, -40, '#cbbd9c'],
  ['kipovi', 'Fontana i kipovi', -86, -64, '#bfb39a'],
  ['riznica', 'Rimska riznica', -101, -86, '#d9b84a'],
], ['marsonija', 'Rimska Marsonija', '#bfb39a']);
export const JELAS_ZONES = zoneRows('jel', [
  ['ulaz', 'Ulaz u rezervat', 10, 25, '#7f9a52'],
  ['ustave', 'Ustave i nasip', -16, 10, '#4d8a9a'],
  ['kolonija', 'Kolonija čaplji', -44, -16, '#6f8f45'],
  ['brojanje', 'Brojanje ptica', -66, -44, '#8aa05a'],
  ['promatracnica', 'Promatračnica', -93, -66, '#9a7a4e'],
], ['jelas', 'Ribnjaci Jelas', '#5d7a3c']);
export const LEDENA_ZONES = zoneRows('led', [
  ['ulaz', 'Ulaz u špilju', 10, 25, '#bfe3f2'],
  ['blokovi', 'Ledeni blokovi', -14, 10, '#a9d6ea'],
  ['svirale', 'Ledene svirale', -40, -14, '#9fc4d8'],
  ['izvori', 'Topli izvori', -64, -40, '#c9e8f0'],
  ['slap', 'Smrznuti slap', -97, -64, '#bfe9f7'],
], ['ledena', 'Ledena špilja', '#9fc4d8']);
// granice za server (malo šire od svijeta)
export const TAMNICE_LIMITS = {
  loznica: { minX: -15, maxX: 15, minZ: -101, maxZ: 28 },
  marsonija: { minX: -15, maxX: 15, minZ: -103, maxZ: 28 },
  jelas: { minX: -15, maxX: 15, minZ: -95, maxZ: 28 },
  ledena: { minX: -15, maxX: 15, minZ: -99, maxZ: 28 },
  ...DVT_LIMITS,
};
export const TAMNICE_IDS = ['loznica', 'marsonija', 'jelas', 'ledena', ...DVT_IDS];
/** Krajevi koji na karti stoje pod „Tamnice”: i pohodi, jer se i oni prelaze sobu po sobu. */
export const TAMNICE_NA_KARTI = ['katakombe', 'labirint', ...TAMNICE_IDS, 'predvorje', 'pohod'];
export const TAMNICE_FLAGS = { loznica: 'loz_usao', marsonija: 'mar_usao', jelas: 'jel_usao', ledena: 'led_usao', ...DVT_FLAGS };

Object.assign(REGION_INFO, {
  loznica: { name: 'Stara ložionica', short: 'Ložionica', loc: 'Ložionici', kamo: 'Staru ložionicu', icon: '🚂', lockHint: 'Strojovođa Tomo na istoku Broda, iza Vrta, vodi u ložionicu (razina 5).' },
  marsonija: { name: 'Rimska Marsonija', short: 'Marsonija', loc: 'Marsoniji', kamo: 'Rimsku Marsoniju', icon: '🏛️', lockHint: 'Arheolog Marin kod iskopa na sjeveru Poloja (razina 7).' },
  jelas: { name: 'Ribnjaci Jelas', short: 'Jelas', loc: 'Jelasu', kamo: 'Ribnjake Jelas', icon: '🐦', lockHint: 'Ornitologinja Nada na sjeveru Ramarina vozi na ribnjake (razina 8).' },
  ledena: { name: 'Ledena špilja', short: 'Ledena špilja', loc: 'Ledenoj špilji', kamo: 'Ledenu špilju', icon: '🧊', lockHint: 'Speleologinja Nina na zapadu doline Papuka vodi u špilju (razina 8).' },
});
FAST_TRAVEL.push(
  { id: 'loz_ulaz', region: 'loznica', zone: 'loz_ulaz', name: 'Ulaz u ložionicu', icon: '🚂', x: 0, z: 17, ry: Math.PI },
  { id: 'mar_ulaz', region: 'marsonija', zone: 'mar_ulaz', name: 'Ulaz u Marsoniju', icon: '🏛️', x: 0, z: 17, ry: Math.PI },
  { id: 'jel_ulaz', region: 'jelas', zone: 'jel_ulaz', name: 'Ulaz u rezervat Jelas', icon: '🐦', x: 0, z: 17, ry: Math.PI },
  { id: 'led_ulaz', region: 'ledena', zone: 'led_ulaz', name: 'Ulaz u Ledenu špilju', icon: '🧊', x: 0, z: 17, ry: Math.PI },
);
ACHIEVEMENTS.push(
  { id: 'loznica', icon: '🚂', name: 'Strojovođa', desc: 'Probudi staru lokomotivu u ložionici i otvori škrinju.' },
  { id: 'marsonija', icon: '🏛️', name: 'Mali Rimljanin', desc: 'Otvori rimsku riznicu u Marsoniji.' },
  { id: 'jelas', icon: '🐦', name: 'Ornitolog', desc: 'Prebroji čaplje i popni se na promatračnicu na Jelasu.' },
  { id: 'tamnica_coop', icon: '🤝', name: 'Složna ekipa', desc: 'Otvori škrinju nove tamnice s barem još jednim psom.' },
  { id: 'tri_tamnice', icon: '🗺️', name: 'Čuvar zavičaja', desc: 'Prođi Ložionicu, Marsoniju i Jelas.' },
  { id: 'rodin_prijatelj', icon: '🪺', name: 'Rodin prijatelj', desc: 'Pomozi rodama na Poloju složiti gnijezdo.' },
  { id: 'tragac', icon: '🐾', name: 'Tragač', desc: 'Pronađi izgubljeno štene posavskog goniča.' },
);
Object.assign(ITEMS, {
  hat_strojovoda: { id: 'hat_strojovoda', slot: 'hat', rarity: 'epic', name: 'Kapa strojovođe', icon: '🧢', desc: 'Snaga +1, Pamet +1. Brzina +6%, XP +5%. Iz spremišta stare ložionice.', attrs: { snaga: 1, pamet: 1 }, stats: { speed: 1.06, xp: 1.05 } },
  charm_marsonija: { id: 'charm_marsonija', slot: 'charm', rarity: 'epic', name: 'Rimski novčić Marsonije', icon: '🪙', desc: 'Pamet +1, Šarm +1. Kosti +12%, XP +8%. Iz rimske riznice ispod Poloja.', attrs: { pamet: 1, sarm: 1 }, stats: { bones: 1.12, xp: 1.08 } },
  glasses_dalekozor: { id: 'glasses_dalekozor', slot: 'glasses', rarity: 'epic', name: 'Dalekozor ornitologa', icon: '🔭', desc: 'Njuh +1, Pamet +1. Njuh +15%, čitaš skrivene tragove. Nadin dar s Jelasa.', attrs: { njuh: 1, pamet: 1 }, stats: { sniff: 1.15 }, flags: ['read'] },
});

export const TAMNICE_NPCS = [
  {
    id: 'tomo', name: 'Strojovođa Tomo', role: 'čuva staru ložionicu', kind: 'human', emoji: '🚂',
    x: 76.5, z: -80.6, ry: 0.3, region: 'brod', travel: 'loznica', tamnica: 'loznica', quest: 'loznica',
    look: { shirt: 0x2f4a6a, pants: 0x26313a, skin: 0xd9a97e, hair: 0x6b6b6b, hat: 0x1f2a3a, scarf: 0xc4553f },
    idle: ['Ovdje su nekad spavale lokomotive. Danas spava samo jedna: moja stara iz 1922.', 'Brod je grad vlakova! Tvornica je radila vagone, lokomotive i mostove.'],
    intro: [
      'Ej, {mali|mala}! Ja sam Tomo, strojovođa u mirovini. Iza mene je stara ložionica tvornice Đuro Đaković.',
      'Tvornica je otvorena 1921., a prvi vagoni su iz nje izašli 1922. Unutra je još jedna stara lokomotiva.',
      'Mehanizmi su zapeli: vagoneti na tračnicama, okretnica, parni ventili. Nema tu ničeg opasnog, samo zagonetke za pametan nos.',
      'Probudi lokomotivu i spremište je tvoje. S prijateljem je lakše, ali i {sam|sama} to možeš.',
    ],
    thanks: ['Čuo sam zviždaljku sve do Korza! {Probudio|Probudila} si moju staru.', 'Kapa strojovođe je tvoja. Nosi je s ponosom.'],
    busy: ['Vrata ložionice su iza mene. Pazi na tračnice!'],
    lockedLines: ['Ložionica je puna starih strojeva. Dođi kad budeš razina 5, pa ću te pustiti unutra.'],
  },
  {
    id: 'tomo_loz', name: 'Strojovođa Tomo', role: 'čeka na ulazu', kind: 'human', emoji: '🚂',
    x: -5.2, z: 19.5, ry: Math.PI / 2, region: 'loznica', travel: 'brod', tamnica: 'loznica',
    look: { shirt: 0x2f4a6a, pants: 0x26313a, skin: 0xd9a97e, hair: 0x6b6b6b, hat: 0x1f2a3a, scarf: 0xc4553f },
    idle: [
      'Vagonet ide samo po tračnicama. Stani iza njega i guraj uzduž tračnica.',
      'Okretnica: kad je vagonet na krugu, povuci polugu i krug ga okrene.',
      'Ventili su tvrdoglavi: svaki okrene i susjede. Manometar na zidu pomaže, a i nos (F).',
      'Ugljen je težak. Jak pas ga gura brže, a dva psa još brže.',
      'Zapelo nešto? Kamen povratka (↺) u dvorani vraća vagonete na mjesto.',
    ],
    busy: ['Tračnice vode ravno prema lokomotivi. Ja čekam ovdje.'],
  },
  {
    id: 'marin', name: 'Arheolog Marin', role: 'kopa rimsku Marsoniju', kind: 'human', emoji: '🏛️',
    x: 8.2, z: -59.2, ry: 0.4, region: 'poloj', travel: 'marsonija', tamnica: 'marsonija', quest: 'rimski_novcici', quest2: 'marsonija',
    look: { shirt: 0xc9a46a, pants: 0x5a4a36, skin: 0xd8a179, hair: 0x2f2118, hat: 0xd9c08a },
    idle: ['Prije skoro dvije tisuće godina ovdje je stajala Marsonija, rimska postaja uz Savu.', 'Rimska cesta je išla od Siscije do Sirmija. I prolazila baš kraj Broda!'],
    intro2: [
      'Novčići su nas doveli do ulaza! Ispod blata je stara Marsonija: mozaici, terme, kipovi i fontana.',
      'Rimljani su voljeli pse. Na ulaz kuće stavljali su mozaik s natpisom CAVE CANEM, čuvaj se psa!',
      'Silazi dolje i riješi njihove zagonetke. Riznica je na kraju.',
    ],
    thanks: ['Rimsko blago! Ovo ide ravno u muzej. A novčić je tvoj, da ga nosiš za sreću.'],
    busy: ['Ulaz u iskop je iza mene, između dva stupa.'],
    lockedLines: ['Iskop je dubok i blatan. Dođi kad budeš malo {iskusniji|iskusnija} (razina 7).'],
  },
  {
    id: 'marin_mar', name: 'Arheolog Marin', role: 'čeka na ulazu', kind: 'human', emoji: '🏛️',
    x: -5.2, z: 19.5, ry: Math.PI / 2, region: 'marsonija', travel: 'poloj', tamnica: 'marsonija',
    look: { shirt: 0xc9a46a, pants: 0x5a4a36, skin: 0xd8a179, hair: 0x2f2118, hat: 0xd9c08a },
    idle: [
      'Mozaik: stani na pločicu i okreni je ([E]). Pas mora biti cijeli, a natpis CAVE CANEM dolje.',
      'Mramorni blokovi su teški, ali klize. Pazi da ih ne zaglaviš u kut!',
      'Rimski brojevi: I, II, III, IV, V. Četiri je „jedan prije pet”.',
      'Kipovi moraju gledati u fontanu. Zlatna strelica pokazuje kamo gledaju.',
    ],
    busy: ['Ja ću čekati ovdje i crtati karte.'],
  },
  {
    id: 'nada', name: 'Ornitologinja Nada', role: 'broji ptice na Jelasu', kind: 'human', emoji: '🐦',
    x: -25.6, z: 82.4, ry: Math.PI - 0.3, region: 'ramarin', travel: 'jelas', tamnica: 'jelas', quest: 'ptice_ramarina', quest2: 'jelas',
    look: { shirt: 0x5d7a4a, pants: 0x4a4436, skin: 0xe0b28a, hair: 0x8a5a32, hat: 0x7a8a5a, scarf: 0xd9a441 },
    idle: ['Pssst… čuješ? To je žličarka. Ima kljun kao žličicu!', 'Na Jelasu su ribnjaci, a u njima kolonije čaplji i žličarki.'],
    intro2: [
      'Bravo, ti stvarno razumiješ ptice! Sad te vodim na pravo mjesto: Ribnjaci Jelas, posebni ornitološki rezervat.',
      'Nasip je poplavljen, kroz koloniju čaplji se ide samo tiho, a ja trebam nekoga da prebroji ptice.',
      'Na kraju je promatračnica. Ljestve su pale, ali ti ćeš se snaći.',
    ],
    thanks: ['Prebrojano i upisano! Ovaj dalekozor je za tebe, zaslužio ga je svaki pravi ornitolog.'],
    busy: ['Kombi za Jelas je odmah iza kapije.'],
    lockedLines: ['Jelas je rezervat i tamo se ide s iskustvom. Dođi kad budeš razina 8.'],
  },
  {
    id: 'nada_jel', name: 'Ornitologinja Nada', role: 'čeka na ulazu', kind: 'human', emoji: '🐦',
    x: -5.2, z: 19.5, ry: Math.PI / 2, region: 'jelas', travel: 'ramarin', tamnica: 'jelas',
    look: { shirt: 0x5d7a4a, pants: 0x4a4436, skin: 0xe0b28a, hair: 0x8a5a32, hat: 0x7a8a5a, scarf: 0xd9a441 },
    idle: [
      'Ustave: zelena lampica znači da voda teče. Da nasip izroni, voda mora otići.',
      'Kroz koloniju polako! Bez trčanja i laveža, inače čaplje polete.',
      'Broje se samo čaplje na gnijezdima. Prazna gnijezda su smicalica!',
      'Na promatračnicu se dođe kao po stepenicama: niža bala, pa viši sanduk.',
    ],
    busy: ['Ja ću ostati ovdje s dalekozorom.'],
  },
  {
    id: 'mato', name: 'Lovočuvar Mato', role: 'čuvar šume s goničem', kind: 'human', emoji: '🌲',
    x: 64.5, z: -66, ry: -0.5, region: 'ramarin', quest: 'izgubljeni_gonic',
    look: { shirt: 0x4a5a3a, pants: 0x3a3428, skin: 0xc99064, hair: 0x5a4a3a, hat: 0x3f4a2f },
    idle: ['Žuja je posavski gonič, naša stara pasmina iz Posavine. Nos joj je bolji od svake karte.', 'Gonič ne lovi da bi ozlijedio: on prati trag i glasom javlja gdje je.'],
    thanks: ['Štene je doma! Žuja ti maše repom, a to kod goniča znači sve.'],
    busy: ['Trag je svjež. Prati šapice, a F ti pomaže!'],
  },
  {
    id: 'zuja', name: 'Žuja', role: 'posavski gonič', kind: 'dog', emoji: '🐕', dogId: 'koda',
    x: 66.5, z: -64.4, ry: -0.9, region: 'ramarin',
    idle: ['Vau! (Žuja ti njuši uši i maše repom.)', 'Auuuu! (Posavski gonič ima glas koji se čuje kroz cijelu šumu.)'],
  },
];

export const TAMNICE_QUESTS = [
  {
    id: 'loznica', region: 'brod', title: 'Stara ložionica', giver: 'tomo', coop: true, soloOk: true,
    require: { level: 5 },
    text: 'Strojovođa Tomo traži psa koji će probuditi staru lokomotivu iz 1922. u ložionici tvornice Đuro Đaković. Bez borbe: vagoneti, okretnica, ventili i para.',
    steps: [
      { type: 'flag', title: 'Uđi u ložionicu', how: 'Kapija s natpisom LOŽIONICA je iza strojovođe Tome, istočno od Vrta. Stani pred nju i pritisni [E].', flag: 'loz_usao', region: 'brod', x: 80, z: -81.5 },
      { type: 'flag', title: 'Doguraj vagonet na vagu', how: 'Na podu su dvije vage. Stani iza vagoneta i guraj ga po tračnicama na desnu vagu, a ti stani na lijevu (ili neka stane prijatelj).', flag: 'loz_g1', region: 'loznica', x: 0, z: -8 },
      { type: 'flag', title: 'Okreni vagonet na okretnici', how: 'Guraj vagonet na okrugli krug, povuci polugu ([E]) da se krug okrene, pa ga s lijeve strane guraj na vagu desno.', flag: 'loz_g2', region: 'loznica', x: 0, z: -28 },
      { type: 'flag', title: 'Pusti paru kroz sva četiri ventila', how: 'Okreni ventile ([E]) dok sva četiri ne svijetle zeleno. Svaki ventil okrene i susjede! Manometar na zidu i njuh ([F]) pomažu.', flag: 'loz_g3', region: 'loznica', x: 0, z: -50 },
      { type: 'flag', title: 'Probudi lokomotivu', how: 'Doguraj sanduk ugljena na ploču s vatrom kod tendera. Kad iz dimnjaka krene dim, stani kod zlatne zviždaljke i zalaj ([B]).', flag: 'loz_g4', region: 'loznica', x: 0, z: -74 },
      { type: 'flag', title: 'Otvori škrinju strojovođe', how: 'Škrinja je u spremištu iza drvenih vrata. Priđi joj i pritisni [E].', flag: 'loz_skrinja', region: 'loznica', x: 0, z: -90 },
      { type: 'talk', title: 'Javi se Tomi', npc: 'tomo_loz' },
    ],
    reward: { bones: 360, xp: 430, skillPoint: 1 },
    done: 'Lokomotiva je opet zazviždala. Tomo kaže da si {pravi strojovođa|prava strojovotkinja}!',
  },
  {
    id: 'rimski_novcici', region: 'poloj', title: 'Rimski novčići', giver: 'marin',
    require: { polojQuests: 1 },
    intro: [
      'Pas! Baš tebe trebam. Ja sam Marin, arheolog. Mislim da je ispod Poloja rimska Marsonija.',
      'Rimljani su uz Savu imali postaju na cesti od Siscije do Sirmija. Ponekad voda izbaci njihove novčiće.',
      'Novčići su zakopani plitko, ali se ne vide. Njuškaj ([F]) oko iskopa i Starog mlina i nađi četiri.',
    ],
    text: 'Arheolog Marin traži četiri rimska novčića oko iskopa na sjeveru Poloja. Vide se samo kad njuškaš ([F]). Onda slijedi mali ispit iz rimskih brojeva.',
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši četiri rimska novčića', how: 'Novčići su skriveni oko iskopa i Starog mlina na sjeveru Poloja. Pritisni [F]: plave iskrice pokažu novčić, pa priđi i pritisni [E].', spots: [
        { x: 22, z: -66, label: 'rimski novčić' }, { x: 30, z: -56, label: 'rimski novčić' }, { x: -4, z: -68, label: 'rimski novčić' }, { x: -36, z: -64, label: 'rimski novčić' },
      ], count: 4 },
      { type: 'riddle', title: 'Pročitaj rimske brojeve s novčića', how: 'Razgovaraj s Marinom ([E]) i odgovori na tri pitanja. I = 1, V = 5, X = 10.', riddles: [
        { q: 'Na novčiću piše III. Koji je to broj?', options: ['Tri', 'Trideset', 'Jedan'], answer: 0, hint: 'I je jedan. Tri crtice su…' },
        { q: 'Kako Rimljani pišu broj četiri?', options: ['IV', 'IIII', 'VI'], answer: 0, hint: 'Jedan PRIJE pet.' },
        { q: 'Što znači natpis CAVE CANEM na rimskim kućama?', options: ['Čuvaj se psa', 'Dobro došli', 'Zatvoreno'], answer: 0, hint: 'Ima veze s tobom, pas!' },
      ], count: 3 },
      { type: 'talk', title: 'Predaj novčiće Marinu', npc: 'marin' },
    ],
    reward: { bones: 260, xp: 260, treat: 'medenjak', qty: 2 },
    done: 'Novčići su iz doba Rimljana! Marin sad zna gdje je ulaz u Marsoniju.',
    thanks: ['Pravi rimski novčići! Ovaj ima i natpis… MARS… Marsonija! Znao sam!', 'Sad znam gdje je ulaz. Kad budeš razina 7, siđi sa mnom dolje.'],
  },
  {
    id: 'marsonija', region: 'poloj', title: 'Rimska Marsonija', giver: 'marin', coop: true, soloOk: true,
    require: { quest: 'rimski_novcici', level: 7 },
    text: 'Siđi u rimsku Marsoniju ispod Poloja i otvori riznicu. Bez borbe: mozaik CAVE CANEM, klizni blokovi u termama, rimski brojevi i kipovi oko fontane.',
    steps: [
      { type: 'flag', title: 'Siđi u Marsoniju', how: 'Iskop je između dva rimska stupa iza arheologa Marina, na sjeveru Poloja. Stani ispred i pritisni [E].', flag: 'mar_usao', region: 'poloj', x: 12, z: -59.5 },
      { type: 'flag', title: 'Složi psa na mozaiku', how: 'Stani na svaku od četiri pločice i pritisni [E] da se okrene. Pas mora biti cijeli, a natpis CAVE CANEM dolje, bliže tebi.', flag: 'mar_g1', region: 'marsonija', x: 0, z: -2 },
      { type: 'flag', title: 'Doguraj blokove na ploče u termama', how: 'Dva mramorna bloka moraju stati na dvije ploče u kutovima. Guraj blok tako da staneš iza njega. Zapne li, kamen povratka (↺) ih vrati.', flag: 'mar_g2', region: 'marsonija', x: 0, z: -27 },
      { type: 'flag', title: 'Stani na rimske brojeve redom', how: 'Stani na ploče redom I, II, III, IV, V (1, 2, 3, 4, 5). Miljokaz u sredini objašnjava brojeve, a [F] pokaže redoslijed.', flag: 'mar_g3', region: 'marsonija', x: 0, z: -52 },
      { type: 'flag', title: 'Okreni kipove prema fontani', how: 'Priđi svakom kipu i pritisni [E] dok zlatna strelica na postolju ne pokazuje u fontanu.', flag: 'mar_g4', region: 'marsonija', x: 0, z: -75 },
      { type: 'flag', title: 'Otvori rimsku riznicu', how: 'Škrinja je u zadnjoj dvorani. Priđi joj i pritisni [E].', flag: 'mar_skrinja', region: 'marsonija', x: 0, z: -92 },
      { type: 'talk', title: 'Javi se Marinu', npc: 'marin_mar' },
    ],
    reward: { bones: 380, xp: 460, skillPoint: 1 },
    done: 'Marsonija je otkrivena! Marin piše knjigu o njoj, a ti si u prvom poglavlju.',
  },
  {
    id: 'rodino_gnijezdo', region: 'poloj', title: 'Rodino gnijezdo', giver: 'baka_jelka',
    require: { quest: 'blatna_staza' },
    intro: [
      'Pas, vidiš onaj stup kraj sela? Rode su se vratile iz Afrike, a gnijezdo im je vjetar raznio.',
      'Rode se svake godine vraćaju u isto gnijezdo. Ako ga ne nađu, odu dalje. To ne smijemo dopustiti!',
      'Gnijezdo se slaže kao kuća: prvo debele grane, onda tanke grančice, a na vrh meka trava za jaja.',
    ],
    text: 'Rodama na Poloju je vjetar raznio gnijezdo. Skupi materijal pravim redom: prvo debele grane, zatim tanke grančice, na kraju meku travu.',
    steps: [
      { type: 'spots', ordered: true, title: 'Skupi gnijezdo pravim redom', how: 'Prvo pokupi DEBELE GRANE (obje), zatim TANKE GRANČICE (obje), a na kraju MEKU TRAVU. Kriv redoslijed? Sve se rasipa i kreneš ispočetka.', spots: [
        { x: -52, z: 52, label: 'debela grana' }, { x: -40, z: 22, label: 'debela grana' },
        { x: -20, z: 56, label: 'tanka grančica' }, { x: -52, z: 30, label: 'tanka grančica' },
        { x: -24, z: 40, label: 'meka trava' },
      ], count: 5, orderGroups: [[0, 1], [2, 3], [4]] },
      { type: 'reach', title: 'Odnesi sve do rodinog stupa', how: 'Visoki drveni stup s gnijezdom je zapadno od sela. Samo dođi do njega.', x: -32, z: 31.2, r: 3.5 },
      { type: 'talk', title: 'Javi baki Jelki', npc: 'baka_jelka' },
    ],
    reward: { bones: 220, xp: 220, treat: 'suseno', qty: 2 },
    done: 'Rode kloparaju kljunovima na novom gnijezdu. Baka Jelka kaže da to znači „hvala”.',
    thanks: ['Čuješ ono klop-klop-klop? To rode kloparaju kljunovima. Tako se pozdravljaju!', 'Svake godine kad se vrate, sjetit ću se tebe.'],
  },
  {
    id: 'dabrova_brana', region: 'poloj', title: 'Dabar se vratio', giver: 'roko',
    require: { quest: 'splav' },
    intro: [
      'Pas, nećeš vjerovati! Uz Savu sam vidio tragove dabra. Dabrovi su davno nestali, a sad su se vratili!',
      'Prati njegove tragove uz obalu i pogledaj gdje gradi kućicu. Samo gledaj, nemoj ga plašiti.',
      'Kad se vratiš, reci mi što znaš o dabrovima. Ja ne znam baš ništa!',
    ],
    text: 'Ribar Roko je vidio tragove dabra uz Savu. Prati trag do dabrove kućice i nauči nešto o dabrovima.',
    steps: [
      { type: 'trail', title: 'Prati dabrove tragove uz obalu', how: 'Tragovi su na tlu uz vodu, istočno od pristaništa. Idi od otiska do otiska, [F] ih jače osvijetli.', label: 'trag dabra', count: 8, points: [
        { x: 14, z: 66 }, { x: 20, z: 64 }, { x: 26, z: 66 }, { x: 32, z: 64 }, { x: 38, z: 62 }, { x: 44, z: 64 }, { x: 50, z: 62 }, { x: 55, z: 64 },
      ] },
      { type: 'reach', title: 'Pogledaj dabrovu kućicu', how: 'Kućica od granja i blata je na kraju traga, uz samu vodu. Priđi polako.', x: 60, z: 64, r: 4 },
      { type: 'riddle', title: 'Ispričaj Roki o dabrovima', how: 'Vrati se ribaru Roki kod pristaništa i odgovori na tri pitanja.', riddles: [
        { q: 'Što dabar najradije jede?', options: ['Koru i grančice drveća', 'Ribu', 'Kukuruz'], answer: 0, hint: 'Ima jake zube i obara drveće.' },
        { q: 'Od čega dabar gradi kućicu?', options: ['Od granja i blata', 'Od kamenja', 'Od slame'], answer: 0, hint: '{Vidio|Vidjela} si je na kraju traga.' },
        { q: 'Čime dabar kormilari kad pliva?', options: ['Ravnim širokim repom', 'Ušima', 'Brkovima'], answer: 0, hint: 'Rep mu izgleda kao veslo.' },
      ], count: 3 },
    ],
    reward: { bones: 240, xp: 240, treat: 'riblja', qty: 2 },
    done: 'Roko je obećao da neće postavljati mreže kraj dabrove kućice. Sava ima novog susjeda.',
  },
  {
    id: 'ptice_ramarina', region: 'ramarin', title: 'Pera uz jezero', giver: 'nada',
    require: { anyFlag: ['visitedRamarin'], level: 6 },
    intro: [
      'Bok! Ja sam Nada, ornitologinja. To je netko tko proučava ptice.',
      'Oko Ramarina su ptice ostavile pera. Svako pero govori koja je ptica tu bila. Nađi ih nosom ([F]).',
      'Onda te ispitam. Ako znaš ptice, vodim te na Ribnjake Jelas, pravi rezervat ptica kraj Broda!',
    ],
    text: 'Ornitologinja Nada traži četiri ptičja pera oko Ramarina. Vide se samo kad njuškaš ([F]). Zatim odgovori na tri pitanja o pticama.',
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši četiri ptičja pera', how: 'Pera su oko jezera i na rubu južne livade. Pritisni [F]: plave iskrice pokažu pero, priđi i pritisni [E].', spots: [
        { x: -12, z: 66, label: 'pero čaplje' }, { x: 26, z: 64, label: 'pero rode' }, { x: -42, z: 78, label: 'pero žličarke' }, { x: 6, z: 82, label: 'pero ždrala' },
      ], count: 4 },
      { type: 'riddle', title: 'Odgovori Nadi o pticama', how: 'Razgovaraj s Nadom ([E]) i odgovori na tri pitanja.', riddles: [
        { q: 'Koja ptica ima kljun kao žličicu?', options: ['Žličarka', 'Vrana', 'Sova'], answer: 0, hint: 'Ime ti sve kaže.' },
        { q: 'Kamo rode odlete na zimu?', options: ['U Afriku', 'Na Sljeme', 'Nikamo, spavaju'], answer: 0, hint: 'Daleko na jug, gdje je toplo.' },
        { q: 'Kako se ponašaš kraj ptica koje sjede na gnijezdima?', options: ['Hodam polako i tiho', 'Trčim i lajem', 'Bacam kamenčiće'], answer: 0, hint: 'Ne želiš ih uplašiti.' },
      ], count: 3 },
      { type: 'talk', title: 'Javi se Nadi', npc: 'nada' },
    ],
    reward: { bones: 260, xp: 260, treat: 'kolacic', qty: 2 },
    done: 'Nada te upisala u svoju knjigu kao mladog ornitologa.',
    thanks: ['Svaka čast! Pero čaplje, rode, žličarke i ždrala. Ti stvarno znaš ptice.', 'Kad budeš razina 8, vodim te na Ribnjake Jelas!'],
  },
  {
    id: 'jelas', region: 'ramarin', title: 'Ribnjaci Jelas', giver: 'nada', coop: true, soloOk: true,
    require: { quest: 'ptice_ramarina', level: 8 },
    text: 'Pomozi ornitologinji Nadi na Ribnjacima Jelas: ispusti vodu s nasipa, tiho prođi kolonijom čaplji, prebroji ptice i popni se na promatračnicu.',
    steps: [
      { type: 'flag', title: 'Kreni na Jelas', how: 'Drvena kapija s natpisom RIBNJACI JELAS je na jugu Ramarina, iza Nade. Stani pred nju i pritisni [E].', flag: 'jel_usao', region: 'ramarin', x: -30, z: 81.5 },
      { type: 'flag', title: 'Ispusti vodu s nasipa', how: 'Okreni kotače ustava ([E]): ZATVORI one koje pune ribnjak, a OTVORI onu koja ga prazni u kanal. Zelena lampica = otvoreno.', flag: 'jel_g1', region: 'jelas', x: 0, z: -4 },
      { type: 'flag', title: 'Prođi tiho kroz koloniju čaplji', how: 'Hodaj po drvenoj stazi POLAKO: ne trči i ne laj. Usput prebroji čaplje koje sjede na gnijezdima.', flag: 'jel_tiho', region: 'jelas', x: 0, z: -30 },
      { type: 'flag', title: 'Javi broj čaplji', how: 'Na brojilu ([E]) namjesti broj čaplji koje si {vidio|vidjela} na gnijezdima, pa povuci polugu. Prazna gnijezda se ne broje!', flag: 'jel_g3', region: 'jelas', x: 0, z: -52 },
      { type: 'flag', title: 'Popni se na promatračnicu', how: 'Doguraj nisku balu i visoki sanduk uz promatračnicu kao stepenice. Skoči ([Skok]) na balu, pa na sanduk, pa gore, i otvori kutiju ([E]).', flag: 'jel_skrinja', region: 'jelas', x: 0, z: -80 },
      { type: 'talk', title: 'Javi se Nadi', npc: 'nada_jel' },
    ],
    reward: { bones: 400, xp: 480, skillPoint: 1 },
    done: 'Ptice na Jelasu su prebrojane. Nada kaže da je ovo bio najtiši pas kojeg je ikad upoznala.',
  },
  {
    id: 'izgubljeni_gonic', region: 'ramarin', title: 'Izgubljeno štene goniča', giver: 'mato',
    require: { anyFlag: ['visitedRamarin'] },
    intro: [
      'Pas, pomoć! Ja sam Mato, lovočuvar. Ovo je Žuja, posavski gonič. To je stara pasmina iz naše Posavine.',
      'Žujino štene je otrčalo za leptirom i izgubilo se negdje po ranču.',
      'Gonič prati trag nosom, kao i ti. Prati male šapice po tlu, a F ti ih jače osvijetli.',
    ],
    text: 'Štene posavskog goniča Žuje se izgubilo na Ramarinu. Prati trag malih šapica i dovedi ga natrag.',
    steps: [
      { type: 'trail', title: 'Prati male šapice', how: 'Trag kreće kod Mate na sjeveru ranča. Idi od otiska do otiska, [F] ih jače osvijetli.', label: 'male šapice', count: 10, points: [
        { x: 60, z: -62 }, { x: 54, z: -58 }, { x: 46, z: -60 }, { x: 38, z: -64 }, { x: 30, z: -68 },
        { x: 22, z: -72 }, { x: 14, z: -70 }, { x: 6, z: -66 }, { x: -2, z: -70 }, { x: -10, z: -74 },
      ] },
      { type: 'spots', title: 'Pronađi štene', how: 'Štene se skriva u visokoj travi na kraju traga. Priđi i pritisni [E].', spots: [{ x: -16, z: -77, label: 'štene goniča' }], count: 1 },
      { type: 'talk', title: 'Vrati štene Mati', npc: 'mato' },
    ],
    reward: { bones: 240, xp: 230, treat: 'buhtla', qty: 2 },
    done: 'Štene je opet uz Žuju. Mato kaže da bi od tebe bio odličan gonič.',
  },
  {
    id: 'posavac', region: 'ramarin', title: 'Posavski konj', giver: 'rea',
    require: { quest: 'konji' },
    intro: [
      'Znaš li da i Posavina ima svog konja? Zove se posavac ili posavski konj.',
      'Malen je, jak i miran, i stoljećima je pomagao ljudima na poljima uz Savu.',
      'Pitaj Ivu, Anju i pilota Luku što znaju o posavcu. Onda te ja ispitam!',
    ],
    text: 'Rea želi da naučiš nešto o posavcu, konju iz Posavine. Raspitaj se kod Ive, Anje i pilota Luke, pa odgovori Rei na pitanja.',
    steps: [
      { type: 'talkMany', title: 'Pitaj za posavca', how: 'Razgovaraj ([E]) s pastirom Ivom (kozji tor), Anjom (restoran) i pilotom Lukom (hangar).', targets: ['ivo', 'anja', 'luka_pilot'], count: 3, option: 'Zapamti', lines: {
        ivo: ['Posavac? Moj djed je s njim orao njive. Mali konj, ali vuče kao traktor!'],
        anja: ['Posavci su mirni i dobri. Djeca su ih jahala bez straha, a zimi su bili vani na pašnjacima uz Savu.'],
        luka_pilot: ['Iz zraka sam vidio krda posavaca na poplavnim livadama Lonjskog polja. Vole vodu i blato!'],
      } },
      { type: 'riddle', title: 'Odgovori Rei o posavcu', how: 'Vrati se Rei kod staja i odgovori na tri pitanja.', riddles: [
        { q: 'Kako se zove konj iz Posavine?', options: ['Posavac', 'Lipicanac', 'Mustang'], answer: 0, hint: 'Ime je po rijeci Savi.' },
        { q: 'Kakav je posavac?', options: ['Malen, jak i miran', 'Ogroman i brz kao trkaći konj', 'Divlji i opasan'], answer: 0, hint: 'Ivo kaže da vuče kao traktor, a Anja da je miran.' },
        { q: 'Gdje posavci najradije pasu?', options: ['Na poplavnim livadama uz rijeku', 'U pustinji', 'Na vrhu planine'], answer: 0, hint: 'Luka ih je vidio iz zraka.' },
      ], count: 3 },
    ],
    reward: { bones: 230, xp: 230, treat: 'medenjak', qty: 2 },
    done: 'Rea kaže da sad znaš više o konjima od pola ranča.',
  },
];

export const ALL_NPCS = [...NPCS, ...POLOJ_NPCS, ...POLOJ_EXTRA_NPCS, ...RAMARIN_NPCS, ...STORY_NPCS, ...VINOGORJE_NPCS, ...KATAKOMBE_NPCS, ...CHALLENGE_NPCS, ...LABIRINT_NPCS, ...TAMNICE_NPCS];
export const ALL_QUESTS = [...STORY_QUESTS, ...QUESTS, ...POLOJ_QUESTS, ...POLOJ_EXTRA_QUESTS, ...RAMARIN_QUESTS, ...VINOGORJE_QUESTS, ...KATAKOMBE_QUESTS, ...CHALLENGE_QUESTS, ...LABIRINT_QUESTS, ...TAMNICE_QUESTS];

ALL_NPCS.push(...DILJ_NPCS, ...PAPUK_NPCS, ...DV_NPCS, ...DVT_NPCS, ...SK_NPCS);
ALL_QUESTS.push(...DILJ_QUESTS, ...PAPUK_QUESTS, ...DV_QUESTS, ...DVT_QUESTS, ...SK_QUESTS);
// mini-igre u stilu Nintenda (skrivača, kovanice, utrka, žabe, panjevi)
ALL_NPCS.push(...IGRE_NPCS);
ALL_NPCS.push(...POHOD_NPCS, ...DUB_NPCS);
ALL_QUESTS.push(...IGRE_QUESTS);
// mini igre na otvorenom sa zvjezdicama (disk, ploče, nogomet, berba, krtice, rukavice, pecanje)
ALL_NPCS.push(...ZABAVA_NPCS);
ALL_QUESTS.push(...ZABAVA_QUESTS);
// tržnice: trgovci i njihovi questovi
ALL_NPCS.push(...TRZ_NPCS);
ALL_QUESTS.push(...TRZ_QUESTS);
ALL_QUESTS.push(...POHOD_QUESTS, ...DUB_QUESTS);
ALL_NPCS.push(...KN_NPCS, ...GJ_NPCS, ...ST_NPCS, ...KRAJSKI_LIKOVI, ...BS_NPCS, ...ZG_NPCS);
ALL_QUESTS.push(...KN_QUESTS, ...GJ_QUESTS, ...ST_QUESTS, ...BS_QUESTS, ...ZG_QUESTS);
ALL_QUESTS.push(...ZV_QUESTS);
dodajPamti(KN_PAMTI);
dodajPamti(ZV_PAMTI);
dodajPamti(BS_PAMTI);
export const QUEST_BY_ID = Object.fromEntries(ALL_QUESTS.map((q) => [q.id, q]));
razradiQuestove(QUEST_BY_ID);
export const NPC_BY_ID = Object.fromEntries(ALL_NPCS.map((n) => [n.id, n]));
export const DOG_BY_ID = Object.fromEntries(DOGS.map((d) => [d.id, d]));
export const ZONE_BY_ID = Object.fromEntries([...ZONES, ...POLOJ_ZONES, ...RAMARIN_ZONES].map((z) => [z.id, z]));

// ------------------------------------------------------------------ ISTRAŽIVANJE: KOPANJE, ZBIRKE, IZGUBLJENO-NAĐENO
// Umjesto borbe: pas njuši, kopa i nalazi. Rupe se pune ponovno nakon nekoliko minuta.
export const DIG = {
  respawnMs: 6 * 60 * 1000,
  digTime: 1.3,
  seeDist: 10,
  sniffDist: 34,
  sniffShow: 45,
  perRegion: { brod: 22, poloj: 20, ramarin: 22, vinogorje: 26, dilj: 30, papuk: 18, gajna: 22, stribor: 22, basne: 24, divljina: 90 },
  // poslastice koje se mogu iskopati, po regiji
  treats: {
    brod: ['kolacic', 'buhtla', 'medenjak'],
    poloj: ['riblja', 'kolacic', 'suseno'],
    ramarin: ['suseno', 'medenjak', 'buhtla'],
    vinogorje: ['medenjak', 'zvjezdica', 'kolacic'],
    dilj: ['medenjak', 'suseno', 'sapica'],
    papuk: ['medenjak', 'kolacic', 'zvjezdica'],
    gajna: ['riblja', 'suseno', 'kolacic'],
    stribor: ['zvjezdica', 'medenjak', 'sapica'],
    basne: ['kolacic', 'suseno', 'medenjak'],
  },
  // rijetki nalazi (oprema i privjesci) po regiji
  rare: {
    brod: ['charm_clover'],
    poloj: ['charm_acorn'],
    ramarin: ['hat_straw'],
    vinogorje: ['charm_compass'],
    dilj: ['boots_hiking'],
    papuk: ['hat_vunena'],
    gajna: ['charm_acorn'],
    stribor: ['charm_clover'],
    basne: ['charm_acorn'],
  },
};

export const COLLECTIONS = [
  {
    id: 'stari_brod', region: 'brod', name: 'Stari Brod', icon: '🏰', desc: 'Komadići prošlosti ispod gradskih ulica.',
    items: [
      { id: 'kovanica', name: 'Stara kovanica', icon: '🪙' },
      { id: 'gumb', name: 'Gumb s uniforme', icon: '🔘' },
      { id: 'kljuc', name: 'Ključ od Tvrđave', icon: '🗝️' },
      { id: 'razglednica', name: 'Stara razglednica', icon: '🖼️' },
      { id: 'salica', name: 'Porculanska šalica', icon: '☕' },
      { id: 'vojnicic', name: 'Limeni vojničić', icon: '💂' },
    ],
    reward: { item: 'charm_coin', bones: 300, xp: 260 },
  },
  {
    id: 'savsko_blago', region: 'poloj', name: 'Savsko blago', icon: '🌊', desc: 'Što je Sava donijela i zaboravila.',
    items: [
      { id: 'kamencic', name: 'Šareni kamenčić', icon: '🪨' },
      { id: 'skoljka', name: 'Riječna školjka', icon: '🐚' },
      { id: 'udica', name: 'Stara udica', icon: '🪝' },
      { id: 'plovak', name: 'Crveni plovak', icon: '🎣' },
      { id: 'boca', name: 'Boca s porukom', icon: '🍾' },
      { id: 'fosil', name: 'Fosil puža', icon: '🐌' },
    ],
    reward: { item: 'charm_shell', bones: 300, xp: 260 },
  },
  {
    id: 'ranc', region: 'ramarin', name: 'Ranč i nebo', icon: '🌾', desc: 'Sitnice konja, ljudi i aviona.',
    items: [
      { id: 'potkova', name: 'Stara potkova', icon: '🐴' },
      { id: 'zvonce', name: 'Kravlje zvonce', icon: '🔔' },
      { id: 'pero', name: 'Jastrebovo pero', icon: '🪶' },
      { id: 'vijak', name: 'Vijak s aviona', icon: '🔩' },
      { id: 'klip', name: 'Zlatni klip', icon: '🌽' },
      { id: 'znacka', name: 'Šerifova značka', icon: '⭐' },
    ],
    reward: { item: 'charm_horseshoe', bones: 320, xp: 280 },
  },
  {
    id: 'vinogorje', region: 'vinogorje', name: 'Blago Vinogorja', icon: '🍇', desc: 'Tartufi, žirovi i tajne starih klijeti.',
    items: [
      { id: 'crni_tartuf', name: 'Crni tartuf', icon: '🟤' },
      { id: 'bijeli_tartuf', name: 'Bijeli tartuf', icon: '⚪' },
      { id: 'zir', name: 'Hrastov žir', icon: '🌰' },
      { id: 'grozd', name: 'Zlatni grozd', icon: '🍇' },
      { id: 'kljuc_klijeti', name: 'Ključ stare klijeti', icon: '🔑' },
      { id: 'pecat', name: 'Voštani pečat', icon: '🔴' },
    ],
    reward: { item: 'charm_truffle', bones: 340, xp: 300 },
  },
];
export const COLLECTIONS_ALL_REWARD = { item: 'charm_star', bones: 800, xp: 600 };

// Izgubljeno-nađeno: svaki dan su negdje izgubljene tri stvari. Nanjuši ih (F) i vrati vlasniku.
export const LOST_ITEMS = [
  { id: 'sal_ruza', owner: 'ruza', region: 'brod', name: 'Ružin šal', icon: '🧣', thanks: 'Moj šal! Vjetar mi ga je otpuhao s klupe. Hvala ti, dušo.' },
  { id: 'naocale_stjepan', owner: 'stjepan', region: 'brod', name: 'Stjepanove naočale', icon: '👓', thanks: 'E, sad opet vidim novine. Bravo, njuško!' },
  { id: 'udica_jozo', owner: 'jozo', region: 'brod', name: 'Jozina udica', icon: '🪝', thanks: 'Moja sretna udica! S njom sam ulovio soma od dvadeset kila. Ili petnaest.' },
  { id: 'lopta_marko', owner: 'marko', region: 'brod', name: 'Markova lopta', icon: '⚽', thanks: 'Lopta! Idemo se igrati čim završim domaću zadaću!' },
  { id: 'kapa_luka', owner: 'luka', region: 'brod', name: 'Lukina kapa', icon: '🧢', thanks: 'Kapa je bila u grmu? Svaka čast na njuhu.' },
  { id: 'zvonce_vesna', owner: 'vesna', region: 'brod', name: 'Zvonce iz azila', icon: '🔔', thanks: 'Zvonce za hranjenje! Psi u azilu ti zahvaljuju.' },
  { id: 'pletivo_jelka', owner: 'baka_jelka', region: 'poloj', name: 'Bakino klupko', icon: '🧶', thanks: 'Moje klupko! Mačka mi ga je odnijela, sigurna sam.' },
  { id: 'kljuc_petar', owner: 'petar', region: 'poloj', name: 'Petrov ključ', icon: '🔑', thanks: 'Ključ od šupe! Već sam mislio razvaliti vrata.' },
  { id: 'veslo_roko', owner: 'roko', region: 'poloj', name: 'Rokovo malo veslo', icon: '🛶', thanks: 'Bez vesla nema plovidbe. Hvala, mornaru!' },
  { id: 'kompas_zoran', owner: 'zoran', region: 'poloj', name: 'Zoranov kompas', icon: '🧭', thanks: 'Sad opet znam gdje je sjever. I gdje je ručak.' },
  { id: 'rukavica_rea', owner: 'rea', region: 'ramarin', name: 'Reina jahaća rukavica', icon: '🧤', thanks: 'Rukavica! Bez nje me uzde žuljaju. Hvala!' },
  { id: 'frula_ivo', owner: 'ivo', region: 'ramarin', name: 'Ivina frula', icon: '🪈', thanks: 'Moja frula! Koze sad opet imaju glazbu.' },
  { id: 'karta_luka', owner: 'luka_pilot', region: 'ramarin', name: 'Lukina zrakoplovna karta', icon: '🗺️', thanks: 'Karta za let! Pas navigator, to mi treba.' },
  { id: 'kuhaca_anja', owner: 'anja', region: 'ramarin', name: 'Anjina kuhača', icon: '🥄', thanks: 'Kuhača! Večeras ti kuham nešto posebno.' },
];
export const LOST = { perDay: 3, reward: { bones: 70, xp: 70 } };

// Izgled „Mog psa” ovog igrača (s računa ili iz preglednika) → DOG_BY_ID.moj, pa ga lobby, HUD
// i igra prikazuju kao i ostale pse. Drugi igrači s „Mojim psom” crtaju se iz vlastitog opisa (p.moj).
const MOJ_OSNOVA = { ...DOG_BY_ID.moj };
export function postaviMojPas(izgled) {
  const d = DOG_BY_ID.moj;
  if (!d) return;
  if (!izgled) {
    Object.assign(d, MOJ_OSNOVA);
    delete d.izgled;
    return;
  }
  const t = mojPasDef(izgled, MOJ_OSNOVA);
  for (const k of ['name', 'breed', 'sex', 'emoji', 'perk', 'bio', 'accent', 'colors', 'look', 'izgled']) d[k] = t[k];
}
