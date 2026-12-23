// Šuma Striborova, tri novija mjesta iz „Priča iz davnine”: mlin iz priče „Sunce djever i Neva
// Nevičica”, vrt župana Jurine iz „Lutonjica Toporko i devet župančića” i Jagorova štalica iz priče
// „Jagor”. Likovi su iz priča (djelo je slobodno, autorica je umrla 1938.), a zadaci i razgovori
// napisani su za igru: bez kletvi, smrti i strašnih dijelova.
import { ST } from './krajevi-teren.js';

export const NOVE_ZONE = [
  { id: 'st_mlin', name: 'Nevin mlin', rect: [-104, 16, -76, 52], color: '#8ab0c8',
    fact: 'Neva Nevičica je mlinareva kći iz priče „Sunce djever i Neva Nevičica”. Na svadbi joj je djever bilo samo Sunce.' },
  { id: 'st_vrt', name: 'Vrt župana Jurine', rect: [-24, -80, 8, -46], color: '#b0885a',
    fact: 'Toporko Lutonjica je dječak od grabova drveta. U svojoj priči traži devet župančića iza visokog zida.' },
  { id: 'st_stala', name: 'Jagorova štalica', rect: [78, 46, 104, 80], color: '#c89a5a',
    fact: 'Bagan je u starim pričama maleni duh koji čuva stoku. Voli mir, čisto sijeno i dobru riječ.' },
];

export const NOVE_BONES = [[-100, 40], [-80, 30], [-86, 58], [-54, 78], [-20, -52], [4, -56], [-18, -72], [84, 74], [100, 52]];

// sedam kamenova u zidu: samo zadnji nosi cijeli zid
export const ST_VRT = { ...ST.vrt, r: 6.5 };
export const ST_SEDMI = { x: -13.8, z: -56 };

const L = (o) => ({ region: 'stribor', kind: 'human', ...o });
const Z = (o) => ({ region: 'stribor', kind: 'basna', ...o });
export const NOVI_LIKOVI = [
  L({ id: 'st_neva', name: 'Neva Nevičica', role: 'mlinareva kći', emoji: '❄️', x: -86, z: 38.5, ry: 0.3, quest: 'st_neva_q',
    look: { shirt: 0xdceaf6, pants: 0x7a9ac0, skin: 0xf4d8c0, hair: 0xe8c878, apron: 0xffffff, scarf: 0x6a9ad0 },
    idle: ['Mlin kaže klopoće-klopoće, a ja mu odgovaram pjesmom.', 'Sunce mi svako jutro prvo dotakne prozor. Kažem mu dobro jutro, pristojno je.'],
    busy: ['Mlin melje, a dobar glas putuje brže od brašna.'],
    thanks: ['Zlatni ključ! Prepelica ga je čuvala za nekoga dobrog srca, a našla je tebe.', 'Oleh ban i ja imat ćemo svadbu, a djever će nam biti samo Sunce. Dođi, bit će pogače!'] }),
  L({ id: 'st_mokos', name: 'Baka Mokoš', role: 'zna sve staze', emoji: '🧺', x: -58, z: 85, ry: 2.6,
    look: { shirt: 0x6a4a7a, pants: 0x3a3040, skin: 0xd8a880, hair: 0xf0ece4, scarf: 0xc8503a, apron: 0x8a7a5a },
    idle: ['Vuna se prede polako, a dobrota brzo. Vrti se i vrati.', 'Mnogi me pitaju kamo da idu. Malo tko pita kako sam.'],
    busy: ['Nosim vreću pšenice u mlin. Ako me ne odbiju kao jučer.'] }),
  L({ id: 'st_jurina', name: 'Župan Jurina', role: 'brižan otac', emoji: '🏰', x: -2, z: -52, ry: -0.9,
    look: { shirt: 0x8a2f3a, pants: 0x3a3040, skin: 0xd8a880, hair: 0x6a6460, hat: 0x5a2a30, scarf: 0xd9b84a },
    idle: ['Devet sinova! Kad kihnu, šuma misli da je oluja.', 'Prije sam brojio kamenje u zidu. Sad brojim koliko ih puta dnevno zagrlim.'],
    busy: ['Zid je visok i čvrst. Zašto me onda nešto stišće oko srca?'] }),
  Z({ id: 'st_zupancic', vrsta: 'stablo', name: 'Župančić Javorko', role: 'najmlađi od devetorice', emoji: '🍁', x: -8, z: -58.9, ry: 0, scale: 0.42, markerY: 2.9,
    look: { deblo: 0x9a7048, krosnja: 0xe08a34, vrsta: 'jasen' },
    idle: ['Nas je devetero! Osmero broji, a ja uvijek zaboravim sebe.', 'Imam lišće umjesto kose. Mama kaže da se barem ne moram češljati.'],
    busy: ['Psst! Preko zida vidim samo oblake. Jedan sliči na psa.'] }),
  L({ id: 'st_jagor', name: 'Jagor', role: 'dječak iz štalice', emoji: '🐄', x: 84.5, z: 57, ry: -0.9, scale: 0.76, markerY: 2.1, quest: 'st_bagan_q',
    look: { shirt: 0xb88a4a, pants: 0x5a4a3a, skin: 0xf0c8a4, hair: 0x8a5a2e },
    idle: ['Kravi pričam o svemu. Ona žvače i misli. To je najbolje slušanje.', 'Bagan mi je pokazao kako zviždati na slamku. Fiii!'],
    busy: ['Bagan je sićušan, pa gledaj dolje. Još malo dolje.'] }),
  Z({ id: 'st_bagan', vrsta: 'bagan', name: 'Bagan', role: 'sićušni čuvar štalice', emoji: '🌾', x: 92.6, z: 59, ry: -1.2, markerY: 1.9, requiresFlag: 'st_jaslice',
    idle: ['Ja sam mali kao palac, ali viknem kao cijela šaka!', 'Po danu spavam u snopu, a po noći češljam kozi bradu.'],
    busy: ['Kozica, kozica! Ode za zvončićem i ne gleda kuda.'] }),
  Z({ id: 'st_kozica', vrsta: 'koza', name: 'Kozica Rogulja', role: 'zalutala', emoji: '🐐', x: 97, z: 31, ry: 2.4, scale: 0.9, markerY: 1.9, hideIfFlag: 'st_koza_doma',
    look: { fur: 0xb8623a, light: 0xf0e0c8 }, idle: ['Meee! Trava je s druge strane uvijek zelenija. Provjerila sam, nije.'],
    busy: ['Meee!'] }),
  Z({ id: 'st_kozica_doma', vrsta: 'koza', name: 'Kozica Rogulja', role: 'čuva Jagora', emoji: '🐐', x: 89.5, z: 67, ry: -1.8, scale: 0.9, markerY: 1.9, requiresFlag: 'st_koza_doma',
    look: { fur: 0xb8623a, light: 0xf0e0c8 }, idle: ['Meee! Samo sam išla u šetnju. Svi se odmah uzbude.', 'Tko dira Jagora, dira i moje rogove. Ali ti možeš ući.'] }),
];

export const NOVI_QUESTOVI = [
  {
    id: 'st_neva_q', region: 'stribor', title: 'Neva i zlatni ključ', giver: 'st_neva',
    intro: ['Dobar dan, šapico! Ja sam Neva. Mlin nam se smrznuo i kotač stoji.', 'A baka Mokoš čeka brašno od jučer. Drugi su je odbili jer nema čime platiti.', 'Zagazila bih sama, ali voda je ledena. Tvoje krzno je toplije od moje suknje!'],
    text: 'Pokreni Nevin mlin, odluči kako će baka Mokoš platiti brašno i slijedi prepelicu do zlatnog ključa.',
    steps: [
      { type: 'spots', title: 'Skini led s mlinskog kotača', count: 3, setFlag: 'st_mlin', how: 'Led je u rijeci sjeverno od mlina, oko velikog kotača. Zagazi u vodu do žutih krugova i pritisni [E].',
        spots: [{ x: -99, z: 24.4, label: 'komad leda' }, { x: -94.5, z: 23.4, label: 'komad leda' }, { x: -89, z: 24.4, label: 'komad leda' }] },
      { type: 'izbor', title: 'Reci Nevi koliko košta brašno', npc: 'st_neva', how: 'Neva stoji pred vratima mlina, južno od rijeke. Razgovaraj s njom ([E]).',
        lines: ['Čuješ? Klopoće! Brašno je mekano kao snijeg, a ja sam odmah ispekla i pogaču.', 'Mlinar uvijek uzme svoj dio. Koliko da uzmemo baki Mokoš, koja nema ništa?'],
        opcije: [
          { label: 'Pola vreće', krivo: 'Onda će joj ostati za pola kruha. A pola kruha je pola večere.' },
          { label: 'Ništa, neka joj bude na zdravlje', tocno: true, odgovor: ['I ja tako mislim! Mlin je dobio vodu na dar, pa i on može nešto darovati.', 'Odnesi joj i pogaču, dok je topla. Eno je na stolu.'] },
          { label: 'Neka plati drugi put, dvostruko', krivo: 'Tko nema danas, dvostruko mu je teže sutra. Smislimo nešto ljepše.' },
        ] },
      { type: 'dostava', title: 'Odnesi baki Mokoš pogaču dok je topla', label: 'topla pogača', icon: '🫓', od: { x: -82.6, z: 42.4 }, do: { x: -60.4, z: 82.4 }, r: 3, vrijeme: 11,
        propalo: 'Pogača se ohladila! Neva već peče novu.', how: 'Pogača je na stolu kraj mlina. Uzmi je ([E]) i trči ([Shift]) stazom na jugoistok, do bake Mokoš na rubu šume.' },
      { type: 'talk', title: 'Razgovaraj s bakom Mokoš', npc: 'st_mokos', option: 'Pratim prepelicu!', how: 'Baka Mokoš stoji na rubu šume, jugoistočno od mlina. Pritisni [E].',
        lines: { st_mokos: ['Topla pogača, a nitko nije pitao što imam u džepu. Dobro ste me ugostili, ti i Neva.', 'Znaš, prerušila sam se da vidim tko me voli i praznih ruku. Sad znam.', 'Vidiš prepelicu? Ona čuva zlatni ključ carevih dvora. Pođi za njom i odnesi ga Nevi.'] } },
      { type: 'trail', title: 'Slijedi prepelicu kroz travu', label: 'prepeličji trag', count: 4, how: 'Trag kreće od bake Mokoš i ide na zapad, uz južni rub šume. Hodaj po svjetlećim tragovima.',
        points: [{ x: -65, z: 82 }, { x: -76, z: 77 }, { x: -87, z: 71 }, { x: -95, z: 63 }] },
      { type: 'hiddenSpots', title: 'Nanjuši zlatni ključ u prepeličjem gnijezdu', count: 1, how: 'Gnijezdo je skriveno u travi ondje gdje trag završava, jugozapadno od mlina. Pritisni [F], a na plavom krugu [E].', spots: [{ x: -98, z: 56, label: 'zlatni ključ' }] },
      { type: 'talk', title: 'Odnesi zlatni ključ Nevi', npc: 'st_neva', how: 'Neva je pred mlinom, sjeverno od gnijezda. Pritisni [E].' },
    ],
    reward: { bones: 340, xp: 400, treat: 'medenjak', qty: 2 },
    done: 'Mlin opet klopoće, a na svadbi je djever bilo Sunce. Zato tog dana nitko nije trebao fenjer.',
  },
  {
    id: 'st_zid_q', region: 'stribor', title: 'Devet župančića iza zida', giver: 'st_toporko',
    intro: ['Znaš što? Nisam jedini od drveta! Na sjeveru, iza Striborova hrasta, živi devet župančića. Oni su od javora.', 'Ali njihov otac, župan Jurina, sagradio je oko njih zid. Da im se ništa ne dogodi.', 'I ne događa im se ništa. Baš ništa! Ni igra, ni prijatelji. Hoćeš li im reći da postojim?'],
    text: 'Pozdravi župančiće preko zida, nagovori župana Jurinu i nađi kamen koji drži cijeli zid.',
    steps: [
      { type: 'talk', title: 'Pozdravi župančića preko zida', npc: 'st_zupancic', option: 'Pitat ću tatu!', how: 'Zid je u vrtu župana Jurine, stazom na sjever od Striborova hrasta. Stani uz južnu stranu zida i pritisni [E].',
        lines: { st_zupancic: ['Hej! Tko to maše repom? Ovdje smo, iza zida! Nas devetero!', 'Toporko je isto od drveta? I smije trčati?! …A može li i nas netko naučiti trčati?', 'Tata nije zao. On se samo boji. Pitaj ga lijepo, molim te.'] } },
      { type: 'izbor', title: 'Nagovori župana Jurinu', npc: 'st_jurina', how: 'Župan Jurina stoji ispred zida, istočno od župančića. Razgovaraj s njim ([E]).',
        lines: ['Zid ostaje! Vani su vjetar, blato i ogrebena koljena.', 'Najviše na svijetu volim svoje sinove. Zašto bih ga onda srušio?'],
        opcije: [
          { label: 'Jer zid ne pušta ni prijatelje', tocno: true, odgovor: ['Ni prijatelje… Nisam to vidio. Vidio sam samo kamen, jer sam stajao preblizu.', 'Dobro. Zid ima jednu tajnu: sedmi kamen od ugla drži sve ostale. Izvadi ga ti, meni drhte ruke.'] },
          { label: 'Jer je zid ružan', krivo: 'Ružan? Slagao sam ga cijelu godinu! …Ali o tome se ne radi, zar ne?' },
          { label: 'Jer će ih boljeti ako ga ne srušiš', krivo: 'Prijetnjom me nitko nije uvjerio. Reci mi što njima treba.' },
        ] },
      { type: 'spots', title: 'Izvadi sedmi kamen', count: 1, setFlag: 'st_zid', how: 'Kamen je uz jugozapadni ugao zida, lijevo od župančića. Na žutom krugu pritisni [E].', spots: [{ ...ST_SEDMI, label: 'sedmi kamen' }] },
      { type: 'talk', title: 'Javi Toporku da zida više nema', npc: 'st_toporko', how: 'Toporko je na proplanku kraj ruba šume, na jugu. Pritisni [E].' },
    ],
    reward: { bones: 320, xp: 370, treat: 'zvjezdica', qty: 1 },
    done: 'Od kamenja iz zida složili su klupe. Na njima sad sjedi devet župančića i jedan sretan tata.',
  },
  {
    id: 'st_bagan_q', region: 'stribor', title: 'Najmanji čuvar u štalici', giver: 'st_jagor',
    intro: ['Psst. U ovoj štalici netko živi. Noću netko pomete, a kravi splete rep u pletenicu!', 'Moja baka je pričala o Baganu. Velik je kao palac i jako stidljiv. Dođe samo ako mu daruješ tri male stvari.', 'Zrno, slamku i dlaku. Male su, a ja imam samo oči. Ti imaš nos!'],
    text: 'Skupi tri sitna dara za Bagana, upoznaj ga i pomozi mu vratiti zalutalu kozicu.',
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši tri sitna dara', count: 3, setFlag: 'st_jaslice', how: 'Darovi su u travi oko Jagorove štalice. Pritisni [F], pa na plavom krugu [E].',
        spots: [{ x: 80, z: 68, label: 'zrno pšenice' }, { x: 98, z: 72, label: 'slamka' }, { x: 97, z: 49, label: 'vunena dlaka' }] },
      { type: 'talk', title: 'Upoznaj Bagana', npc: 'st_bagan', option: 'Naći ću kozicu!', how: 'Bagan sjedi na snopu žita unutar štalice. Pritisni [E].',
        lines: { st_bagan: ['Zrno, slamka i dlaka! Netko je mislio na mene. Zadnji put je to bilo prije sto zima.', 'Ja čuvam ovu štalicu, i kravu, i Jagora. Ali kozica Rogulja mi je pobjegla, a moj korak je dug kao zrno graha.', 'Pođi za njezinim zvončićem, prema rijeci. I reci joj da nisam ljut. Samo malo.'] } },
      { type: 'trail', title: 'Prati zvončić kozice', label: 'zvuk zvončića', count: 4, how: 'Trag kreće od štalice i ide na sjever, prema rijeci. Hodaj po svjetlećim tragovima.',
        points: [{ x: 89, z: 52 }, { x: 88, z: 45 }, { x: 92, z: 39 }, { x: 95, z: 34 }] },
      { type: 'talk', title: 'Pozovi kozicu doma', npc: 'st_kozica', setFlag: 'st_koza_doma', option: 'Idemo doma!', how: 'Kozica je uz južnu obalu rijeke, sjeverno od štalice. Pritisni [E].',
        lines: { st_kozica: ['Meee! Došla sam po najbolju travu, a onda sam zaboravila put. Ne govori nikome.', 'Bagan nije ljut? Samo malo? Meee, onda idem. Trčim prva!'] } },
      { type: 'izbor', title: 'Odgovori Jagoru na pitanje', npc: 'st_jagor', how: 'Jagor čeka pred štalicom. Razgovaraj s njim ([E]).',
        lines: ['Vratila se! I Bagan mi je mahnuo! Znaš, često nema nikoga oko mene, pa sam dugo mislio da tako mora biti.', 'A sad tu imam kravu, kozu, Bagana i tebe. Je li to obitelj?'],
        opcije: [
          { label: 'Nije, premali su', krivo: 'Bagan je premalen? On je cijelu noć pazio na mene. Mislim da je najveći u štalici.' },
          { label: 'Jest. Obitelj su oni koji te čuvaju', tocno: true, odgovor: ['Onda je moja najveća na svijetu! Stane u jednu štalicu, ali jedva.', 'Bagan kaže: kad ti je teško, reci nekome. Makar kravi. Ali meni je lakše reći tebi.'] },
          { label: 'Samo ako svi imaju rep', krivo: 'Ha! Bagan nema rep. Ja isto. Onda bismo nas dvojica ispali! Pokušaj opet.' },
        ] },
    ],
    reward: { bones: 320, xp: 370, treat: 'buhtla', qty: 2 },
    done: 'U Jagorovoj štalici svaku večer svijetli jedno sićušno svjetlo. To Bagan broji svoje.',
  },
];
