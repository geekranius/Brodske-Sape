// „Izgubljene stranice”: povezana priča u 12 dijelova. Vjetar je iz stare knjige u Kući Brlić
// raznio stranice po Brodu, Vinogorju, Dilju, Gajni i Ramarinu. Kad se skupe, knjiga se otvori i
// pas ulazi u Šumu Striborovu. Svaki dio otključava sljedeći (polje `lanac`: redni broj).
// Kuća Brlić, Brlićevac i Gajna su stvarna mjesta; događaji i likovi u zadacima su izmišljeni.

export const KN_UKUPNO = 12;
export const KN_KNJIGA = { x: -77, z: 9.8 }; // ispred postolja s knjigom u Ivaninu vrtu (Brod)
export const KN_POVRATAK = { x: -73, z: 13, ry: Math.PI };
export const KN_SVJETILJKE = [{ x: -84, z: 9 }, { x: -59.5, z: 9 }, { x: -83, z: 22.8 }, { x: -61, z: 22.8 }];
export const KN_KIPOVI = [
  { x: 54, z: 70.4, id: 'proljece', natpis: 'PROLJEĆE', boja: 0xf0a8c0 },
  { x: 40, z: 70.4, id: 'ljeto', natpis: 'LJETO', boja: 0xf0c83a },
  { x: 60, z: 70.4, id: 'jesen', natpis: 'JESEN', boja: 0xd87a2a },
  { x: 46, z: 70.4, id: 'zima', natpis: 'ZIMA', boja: 0xcfe6f4 },
];

export const KN_NPCS = [
  {
    id: 'kn_zlata', name: 'Knjižničarka Zlata', role: 'čuva knjige u Kući Brlić', kind: 'human', emoji: '📖',
    x: -68, z: 7.5, ry: 0.2, region: 'brod', quest: 'kn_vjetar',
    look: { shirt: 0x7a4a6a, pants: 0x3a3440, skin: 0xe6bd98, hair: 0x5a3a28, scarf: 0xe0b84a },
    idle: ['U ovoj je kući živjela Ivana Brlić-Mažuranić. Ponekad mi se čini da još čujem pero.', 'Knjiga je kao pas: vjerna je onome tko je često otvara.'],
    busy: ['Svaka stranica ima svoj miris. Papir, tinta i malo čarolije.'],
    thanks: ['Knjiga je cijela, a vrt pun djece. Ne znam što me više veseli.'],
    lockedLines: ['Dobar dan, šapice! Baš slažem jednu jako staru knjigu.', 'Vrati se kad malo upoznaš Brod (razina 3). Trebat će mi netko s dobrim nosom.'],
  },
  {
    id: 'kn_slavko', name: 'Vrtlar Slavko', role: 'uređuje vrt Brlićevca', kind: 'human', emoji: '🌹',
    x: 44, z: 64.5, ry: 0.5, region: 'vinogorje', quest: 'kn_brlicevac',
    look: { shirt: 0x5a7a4a, pants: 0x4a4030, skin: 0xc99064, hair: 0x9a948a, hat: 0xd9b36a, apron: 0x7a6a4a },
    idle: ['Ovaj vrt je stariji od mene, a ja sam star kao ona lipa.', 'Ruže se režu ujutro, a hvale cijeli dan.'],
    busy: ['Godišnja doba imaju svoj red. I u vrtu i u zagonetki.'],
    thanks: ['Otkad si {bio|bila} ovdje, ruže mirišu glasnije.'],
    lockedLines: ['Brlićevac je ljetna kuća obitelji Brlić. Lijepo, zar ne?', 'Čuo sam da u Brodu, u Kući Brlić, knjižničarka Zlata treba pomoć.'],
  },
];

export const KN_QUESTS = [
  {
    id: 'kn_vjetar', lanac: 1, region: 'brod', title: 'Vjetar u Ivaninu vrtu', giver: 'kn_zlata', require: { level: 3 },
    intro: ['Katastrofa! Otvorila sam prozor, puhnuo je vjetar i stara knjiga je ostala bez stranica!', 'To su „Priče iz davnine”, šest priča, a napisala ih je naša Ivana Brlić-Mažuranić.', 'Nešto je sigurno ostalo u vrtu. Možeš li ponjušiti oko kuće?'],
    text: 'Vjetar je raznio stranice stare knjige. Pretraži Ivanin vrt i raspitaj se kamo su odletjele ostale.',
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši tragove u vrtu', count: 3, how: 'Hodaj po vrtu ispred Kuće Brlić i pritisni [F]. Na plavim krugovima pritisni [E].',
        spots: [{ x: -63, z: 13, label: 'komadić papira' }, { x: -81, z: 15.5, label: 'pero' }, { x: -70, z: 19.5, label: 'korice knjige' }] },
      { type: 'talk', title: 'Pitaj djeda Luku je li vidio stranice', npc: 'luka', how: 'Djed Luka je u parku, južno od centra Broda. Priđi mu i pritisni [E].',
        lines: { luka: ['Stranice? Vidio sam jato bijelih papira! Jedna je odletjela sjeverno, prema vinogradima i Brlićevcu.', 'Druge su otišle preko Dilja, a neke niz Savu. Javi to Zlati, pas brži od vjetra!'] } },
      { type: 'talk', title: 'Javi Zlati što si doznao', npc: 'kn_zlata', how: 'Vrati se u Ivanin vrt ispred Kuće Brlić, zapadno od centra. Pritisni [E].',
        lines: { kn_zlata: ['Brlićevac! To je stara ljetna kuća iste obitelji, u Vinogorju. Naravno da je vjetar puhnuo baš tamo.', 'Potraži vrtlara Slavka. I hvala ti, ovo je početak jedne velike potrage!'] } },
    ],
    reward: { bones: 160, xp: 200, treat: 'kolacic', qty: 2 },
    done: 'Potraga za izgubljenim stranicama je počela. Prvi trag vodi na Brlićevac u Vinogorju.',
  },
  {
    id: 'kn_brlicevac', lanac: 2, region: 'vinogorje', title: 'Vrt četiriju godišnjih doba', giver: 'kn_slavko', require: { quest: 'kn_vjetar' },
    intro: ['Stranica? Je, je! Doletjela je i pala među kipove, a onda ju je krtica povukla pod zemlju.', 'Ovaj vrt ima staru igru: ako dodirneš kipove redom kao što idu godišnja doba, tlo se samo pomakne.', 'Počni s proljećem. Dalje znaš, zar ne?'],
    text: 'U vrtu Brlićevca dodirni kipove godišnjih doba pravim redom i iskopaj stranicu.',
    steps: [
      { type: 'spots', ordered: true, title: 'Dodirni kipove: proljeće, ljeto, jesen, zima', count: 4, how: 'Četiri kipa stoje u redu na južnom kraju vrta. Pročitaj natpise i kod kipova pritisni [E] točnim redom, počni s proljećem.',
        spots: KN_KIPOVI.map((k) => ({ x: k.x, z: k.z, label: `kip: ${k.natpis.toLowerCase()}` })) },
      { type: 'dig', title: 'Iskopaj stranicu', count: 1, how: 'Zemlja se pomaknula usred vrta. Stani na smeđi krug i pritisni [E].', spots: [{ x: 50, z: 66.5, label: 'stranica' }] },
      { type: 'talk', title: 'Pokaži stranicu Slavku', npc: 'kn_slavko', how: 'Slavko je u vrtu, ispred vile. Pritisni [E].',
        lines: { kn_slavko: ['„Sunce djever i Neva Nevičica”… Priča o djevojci koja je bila bolja od svake kraljice.', 'Jedna je preletjela preko Dilja. Pitaj ćuka na velikoj bukvi, on noću ne spava i vidi sve.'] } },
    ],
    reward: { bones: 220, xp: 260, treat: 'suseno', qty: 2 },
    done: 'Prva stranica je pronađena: „Sunce djever i Neva Nevičica”. Sljedeći trag vodi na Dilj.',
  },
  {
    id: 'kn_dilj', lanac: 3, region: 'dilj', title: 'Stranica na krilima', giver: 'dilj_cuk', require: { quest: 'kn_brlicevac' },
    intro: ['Huuu. Vidio sam bijelu pticu bez kljuna. Mudra ptica zna: to je bio papir.', 'Svraka ju je zgrabila i odnijela na čistinu. Ostavljala je perje cijelim putem.', 'Slijedi perje. I ne reci svraki da sam ja rekao.'],
    text: 'Prati svrakino perje od velike bukve do čistine i vrati stranicu.',
    steps: [
      { type: 'trail', title: 'Prati perje svrake', label: 'perje', count: 5, how: 'Perje kreće od velike bukve, ide istočno od jezera i dalje stazom na čistinu. Hodaj po svjetlećim tragovima.',
        points: [{ x: 77, z: -17 }, { x: 70, z: -9 }, { x: 66, z: 19 }, { x: 74, z: 31 }, { x: 84, z: 45 }] },
      { type: 'bark', visual: 'birds', label: 'svrake', title: 'Otjeraj svrake s čistine', count: 1, targets: [{ x: 88, z: 58 }], how: 'Svrake sjede na čistini i sjaje im se oči. Priđi im i zalaj ([B]).' },
      { type: 'hiddenSpots', title: 'Nanjuši stranicu u travi', count: 1, how: 'Svrake su je ispustile u travu na čistini. Pritisni [F], pa [E] na plavom krugu.', spots: [{ x: 97, z: 66, label: 'stranica' }] },
      { type: 'talk', title: 'Reci ćuku da je stranica na sigurnom', npc: 'dilj_cuk', how: 'Ćuk Mudrić sjedi na velikoj bukvi, na istoku Dilja. Pritisni [E].',
        lines: { dilj_cuk: ['„Bratac Jaglenac i sestrica Rutvica.” Huuu. Priča o malima koji se ne boje velikih.', 'Jedna je pala u Savu i otplovila prema Gajni. Skelar Blaž na Poloju zna put.'] } },
    ],
    reward: { bones: 240, xp: 280, treat: 'zvjezdica', qty: 1 },
    done: 'Druga stranica je tvoja: „Bratac Jaglenac i sestrica Rutvica”. Trag dalje vodi na Savu, do skelara Blaža na Poloju.',
  },
  {
    id: 'kn_skela', lanac: 4, region: 'poloj', title: 'Skela za Gajnu', giver: 'gj_blaz_poloj', require: { quest: 'kn_dilj' },
    lockedLines: ['Skela mi stoji. Daske su otplovile, a ja ovdje brojim valove.', 'Kad ti zatreba put na Gajnu, vrati se. Čujem da ćuk na Dilju i Zlata u Brodu nešto traže.'],
    intro: ['Papir na vodi? Jesam, vidio sam ga! Otplovio je na Gajnu, a jedan se zalijepio ovdje za skelu.', 'Rado bih te odvezao, ali visoka voda mi je odnijela tri daske.', 'Nađi ih po obali, donesi vruću smolu i vozimo se!'],
    text: 'Pomozi skelaru Blažu popraviti skelu, riješi njegovu zagonetku i preplovi na Gajnu.',
    steps: [
      { type: 'spots', title: 'Pronađi tri daske', count: 3, how: 'Daske je voda izbacila istočno i sjeverno od skele. Priđi žutim krugovima i pritisni [E].',
        spots: [{ x: 70, z: 69, label: 'daska' }, { x: 80, z: 50, label: 'daska' }, { x: 82, z: 38, label: 'daska' }] },
      { type: 'dostava', title: 'Donesi vruću smolu dok se ne stvrdne', label: 'vruća smola', icon: '🪣', od: { x: 18, z: 69.6 }, do: { x: 75, z: 65.5 }, r: 3, vrijeme: 15,
        propalo: 'Smola se stvrdnula!', how: 'Lonac smole grije se na obali istočno od pristaništa. Uzmi ga ([E]) i trči ([Shift]) uz Savu natrag do skele.' },
      { type: 'izbor', title: 'Riješi Blaževu zagonetku', npc: 'gj_blaz_poloj', how: 'Razgovaraj s Blažom kod skele ([E]). Razmisli što se ne smije ostaviti samo.',
        setFlag: 'gajna_otvorena',
        lines: ['Skela drži! Ali svaki putnik mora riješiti moju zagonetku.', 'Moram prevesti vuka, kozu i kupus, a stane samo jedno. Vuk bi pojeo kozu, a koza kupus. Koga vozim prvog?'],
        opcije: [
          { label: 'Vuka', krivo: 'Vozim vuka… a na obali koza jede kupus! Mljac. Pokušaj opet.' },
          { label: 'Kozu', tocno: true, odgovor: ['Tako je! Vuk ne jede kupus, pa njih dvoje mogu ostati sami.', 'Usput, ova stranica se zalijepila za skelu. Uzmi je i skači na palubu!'] },
          { label: 'Kupus', krivo: 'Vozim kupus… a na obali vuk gleda kozu. Joj, ne! Pokušaj opet.' },
        ] },
      { type: 'flag', title: 'Preplovi na Gajnu', flag: 'visitedGajna', region: 'poloj', x: 78, z: 64, how: 'Razgovaraj s Blažom ([E]) i odaberi „Plovimo na Gajnu ⛴️”.' },
    ],
    reward: { bones: 260, xp: 320 },
    done: 'Treća stranica, „Ribar Palunko i njegova žena”, bila je zalijepljena za skelu. Čuvarica Jagoda na Gajni možda zna za sljedeću.',
  },
  {
    id: 'kn_gajna', lanac: 5, region: 'gajna', title: 'Voda za Gajnu', giver: 'gj_jagoda', require: { quest: 'kn_skela' },
    intro: ['Stranicu sam vidjela, stara roda ju je ugradila u gnijezdo! Ali rode su otišle jer nam bare presušuju.', 'Bez vode nema žaba, bez žaba nema roda, a bez roda nitko neće ispustiti tvoju stranicu.', 'Pitaj pastira Matu i svinjara Ljubu jesu li što primijetili. Voda dolazi kanalom sa sjevera.'],
    text: 'Bare na Gajni presušuju. Doznaj zašto, otvori ustavu i vrati vodu, žabe i rode.',
    steps: [
      { type: 'talkMany', title: 'Pitaj Matu i Ljubu o vodi', targets: ['gj_mato', 'gj_ljubo'], count: 2, how: 'Mato je na pašnjaku podolaca u sredini Gajne, a Ljubo u hrastiku na zapadu. Kod svakog pritisni [E].',
        lines: { gj_mato: ['Krave piju iz lokve, a nekad su pile iz bare! Kanal je suh od ustave naovamo.'], gj_ljubo: ['Ustavu je netko zatvorio za vrijeme poplave i zaboravio otvoriti. Ima tri kotača: crveni, pa bijeli, pa plavi. Kao zastava!'] } },
      { type: 'spots', ordered: true, title: 'Okreni kotače: crveni, bijeli, plavi', count: 3, setFlag: 'gj_ustava', how: 'Ustava je na kanalu na sjeverozapadu, ispod nasipa. Kod kotača pritisni [E] redom kao boje na zastavi.',
        spots: [{ x: -64.2, z: -62.4, label: 'crveni kotač' }, { x: -60, z: -62.4, label: 'bijeli kotač' }, { x: -55.8, z: -62.4, label: 'plavi kotač' }] },
      { type: 'trail', title: 'Prati vodu niz kanal', label: 'voda', count: 4, how: 'Trči uz kanal za vodom, od ustave prema Velikoj bari. Hodaj po svjetlećim tragovima.',
        points: [{ x: -60, z: -57 }, { x: -52, z: -46 }, { x: -41, z: -36.5 }, { x: 12, z: -22 }] },
      { type: 'spots', title: 'Uzmi stranicu ispod rodina gnijezda', count: 1, how: 'Rode su se vratile! Gnijezdo je na visokom stupu kraj pastirskog stana. Na žutom krugu pritisni [E].', spots: [{ x: -42, z: 36, label: 'stranica' }] },
      { type: 'talk', title: 'Javi Jagodi da ima vode', npc: 'gj_jagoda', how: 'Jagoda je kraj pastirskog stana, blizu gnijezda. Pritisni [E].',
        lines: { gj_jagoda: ['Slušaj! Žabe! Rode su na gnijezdu, a stranica je pala ravno tebi pred šape.', '„Regoč”, priča o divu koji je pomogao obraniti polja od vode. Kako prikladno! Sljedeću je vjetar odnio na Ramarin, pitaj domaćicu Anju.'] } },
    ],
    reward: { bones: 340, xp: 400, treat: 'riblja', qty: 2 },
    done: 'Bare su pune, žabe pjevaju, a četvrta stranica je tvoja: „Regoč”. Na Ramarinu te čeka peta.',
  },
  {
    id: 'kn_ramarin', lanac: 6, region: 'ramarin', title: 'Papirnati avion', giver: 'anja', require: { quest: 'kn_gajna' },
    intro: ['Stara stranica? Ležala je na stolu, a onda je prošla koza. Pa pilot. Pa opet koza.', 'Pitaj pastira Ivu i pilota Luku. Jedan od njih sigurno zna, a drugi se sigurno crveni.'],
    text: 'Stranica je nestala sa stola restorana. Pitaj Ivu i pilota Luku, nađi je i odluči što ćeš reći.',
    steps: [
      { type: 'talkMany', title: 'Pitaj Ivu i pilota Luku', targets: ['ivo', 'luka_pilot'], count: 2, how: 'Ivo je kod kozjeg tora na sjeveru, a pilot Luka uz hangar na istoku. Kod svakog pritisni [E].',
        lines: { ivo: ['Koza ju je samo liznula, časna riječ! Onda ju je Luka uzeo i nešto savijao.'], luka_pilot: ['Ovaj… mislio sam da je stari jelovnik. Složio sam avion. Letio je prekrasno, prema jezeru!', 'Nisam znao da je iz knjige. Oprosti!'] } },
      { type: 'hiddenSpots', title: 'Nanjuši papirnati avion', count: 1, how: 'Avion je odletio od hangara prema jezeru. Pritisni [F] na istočnoj strani jezera, pa [E] na plavom krugu.', spots: [{ x: 32, z: 38, label: 'papirnati avion' }] },
      { type: 'izbor', title: 'Reci Anji što se dogodilo', npc: 'anja', how: 'Anja je ispred restorana. Razgovaraj ([E]) i odluči.',
        lines: ['Našla se! „Kako je Potjeh tražio istinu”. Ali gle, kut je otkinut.', 'To se dogodilo dok si je {vadio|vadila} iz grma, zar ne? Što ćeš reći Zlati?'],
        opcije: [
          { label: 'Reći ću joj istinu', setFlag: 'izb_kut_istina', odgovor: ['Tako i treba. Kut se zalijepi, a povjerenje teže.', 'Evo ti ljepljive trake. I jedan kolačić za hrabrost.'], nagrada: { xp: 80 } },
          { label: 'Možda neće primijetiti…', setFlag: 'izb_kut_sutnja', odgovor: ['Hm. Knjižničarka da ne primijeti? Ona vidi mrvicu na trećoj polici.', 'Razmisli putem. U toj priči ima nešto baš o tome.'] },
        ] },
    ],
    reward: { bones: 280, xp: 340, treat: 'kolacic', qty: 2 },
    done: 'Peta stranica: „Kako je Potjeh tražio istinu”. Vrijeme je za povratak Zlati u Brod.',
  },
  {
    id: 'kn_knjiga', lanac: 7, region: 'brod', title: 'Knjiga se otvara', giver: 'kn_zlata', require: { quest: 'kn_ramarin' },
    intro: ['Pet stranica! Ali knjiga ima šest priča… Posljednja, „Šuma Striborova”, je tu, samo je potpuno prazna!', 'Slova nisu odletjela. Slova su pobjegla unutra.', 'Stara legenda kaže da se knjiga otvori onome tko priče zaista poznaje. Da vidimo!'],
    text: 'Odgovori na pitanja o pričama i uđi kroz knjigu u Šumu Striborovu.',
    steps: [
      { type: 'riddle', title: 'Odgovori na pitanja iz knjige', count: 4, setFlag: 'st_otvoren', how: 'Odgovaraj Zlati ispred Kuće Brlić ([E]). Sjeti se što su ti govorili na putu.',
        riddles: [
          { q: 'Tko je napisao „Priče iz davnine”?', options: ['Ivana Brlić-Mažuranić', 'Barun Trenk', 'Ćuk Mudrić'], answer: 0, hint: 'U ovoj je kući živjela.' },
          { q: 'Tko je Regoč?', options: ['Div', 'Riba', 'Vjetar'], answer: 0, hint: 'Jako je velik i pomogao je obraniti polja.' },
          { q: 'Što je tražio Potjeh?', options: ['Istinu', 'Čarapu', 'Zlatnu ribicu'], answer: 0, hint: 'Piše u naslovu stranice s Ramarina.' },
          { q: 'Kako se zove Jaglenčeva sestrica?', options: ['Rutvica', 'Kosjenka', 'Mica'], answer: 0, hint: 'Ćuk na Dilju rekao je naslov.' },
        ] },
      { type: 'flag', title: 'Uđi u knjigu', flag: 'visitedStribor', region: 'brod', x: KN_KNJIGA.x, z: KN_KNJIGA.z, how: 'Knjiga na postolju u vrtu svijetli! Priđi joj i pritisni [E].' },
    ],
    reward: { bones: 200, xp: 300 },
    done: '{Prošao|Prošla} si kroz stranicu i {stigao|stigla} u Šumu Striborovu. Pomozi baki, dječaku Lilju i djedu Vjestu.',
  },
  {
    id: 'st_malik', lanac: 8, region: 'stribor', title: 'Domaći na ognjištu', giver: 'st_baka', require: { quest: 'kn_knjiga' },
    intro: ['Dobro mi došao gost s četiri šape! Vatra mi se smanjila, jer su se Domaći razbježali.', 'To su mali duhovi ognjišta. Preplašili su se kad su slova stala bježati iz priče.', 'Nađi ih pet oko kolibe. Hihoću se, pa ih je lako čuti, ali teško vidjeti.'],
    text: 'Nanjuši pet Domaćih oko bakine kolibe i nagovori Malika Tintilinića da se vrati na ognjište.',
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši pet Domaćih', count: 5, how: 'Obiđi kolibu sa svih strana i pritisni [F]. Na plavim krugovima pritisni [E].',
        spots: [{ x: -58, z: 57 }, { x: -37, z: 49 }, { x: -52, z: 46 }, { x: -33, z: 66 }, { x: -60, z: 66 }].map((p) => ({ ...p, label: 'Domaći' })) },
      { type: 'izbor', title: 'Nagovori Malika Tintilinića', npc: 'st_malik', how: 'Malik, sićušan i u crvenoj kapi, stoji zapadno od bake. Razgovaraj s njim ([E]).',
        lines: ['Hop! Mene nisi {našao|našla}, ja sam sâm izišao! Zašto bih se vratio na ognjište?', 'Tamo je toplo, ali ovdje se može skakati do mjeseca!'],
        opcije: [
          { label: 'Jer baki treba vaš smijeh', setFlag: 'izb_malik_smijeh', odgovor: ['Naš smijeh? Ooo. Nismo znali da baka to sluša.', 'Braćo! Na ognjište! Tko zadnji, taj čisti pepeo!'], nagrada: { xp: 50 } },
          { label: 'Tko prvi do vatre?', setFlag: 'izb_malik_utrka', odgovor: ['Utrka?! Tri, četiri, SAD! …Pobijedio sam! A ti nisi ni {krenuo|krenula}!', 'Hihi, ostajem ovdje, ovo je cilj.'], nagrada: { bones: 50 } },
        ] },
      { type: 'talk', title: 'Vrati se baki', npc: 'st_baka', how: 'Baka stoji ispred kolibe. Pritisni [E].',
        lines: { st_baka: ['Čuješ li ih? Pucketaju i smiju se. Sad je opet dom.', 'Uzmi žara s ognjišta kad ti zatreba. Djed Vjest na krčevini već dugo sjedi u mraku.'] } },
    ],
    reward: { bones: 300, xp: 360, treat: 'medenjak', qty: 1 },
    done: 'Domaći su opet na ognjištu, a prvi redak prazne stranice se vratio.',
  },
  {
    id: 'st_regoc_q', lanac: 9, region: 'stribor', title: 'Div koji je brojio kamenje', giver: 'st_liljo', require: { quest: 'kn_knjiga' },
    intro: ['Zlovoda je probila nasip i voda ide na polja! Odrasli se svađaju tko je kriv.', 'Meni se čini da bi bilo pametnije zatvoriti rupu. Ali kamenje je preteško za sve nas.', 'U Legen-gradu živi div Regoč. Idi preko mosta i na sjeveroistok. On je velik, a ti imaš dobru riječ.'],
    text: 'Nađi diva Regoča u Legen-gradu, pomozi mu izbrojiti kamenje i zamoli ga da zatvori nasip.',
    steps: [
      { type: 'izbor', title: 'Pomozi Regoču brojiti', npc: 'st_regoc', how: 'Regoč je u ruševinama Legen-grada na sjeveroistoku. Vidi se izdaleka! Razgovaraj s njim ([E]).',
        lines: ['Devetsto… tisuću… Ah, opet sam zaboravio. Svaki put kad kihnem.', 'Imam deset hrpa, a u svakoj je deset kamenova. Koliko je to? Znaš li ti brže?'],
        opcije: [
          { label: 'Dvadeset', krivo: 'Dvadeset? To je samo deset i još deset. A hrpa je deset! Probaj opet.' },
          { label: 'Sto', tocno: true, odgovor: ['Sto! Deset po deset! A ja sam brojio jedan po jedan, tisuću godina.', 'Sad imam puno slobodnog vremena. Što se radi kad se ne broji?'] },
          { label: 'Tisuću', krivo: 'Tisuću? Toliko bi bilo da imam sto hrpa. Probaj opet.' },
        ] },
      { type: 'spots', title: 'Odaberi četiri najravnija kamena', count: 4, how: 'Za nasip trebaju ravni kamenovi. Pretraži žute krugove po Legen-gradu i kod svakog pritisni [E].',
        spots: [{ x: 50, z: -70 }, { x: 66, z: -56 }, { x: 71, z: -70 }, { x: 47, z: -60 }].map((p) => ({ ...p, label: 'ravni kamen' })) },
      { type: 'talk', title: 'Zamoli Regoča da ponese kamenje', npc: 'st_regoc', setFlag: 'st_brana', option: 'Hvala, Regoču!', how: 'Vrati se Regoču usred Legen-grada i pritisni [E].',
        lines: { st_regoc: ['Voda ide na polja, a tamo su djeca? Zašto to nitko nije rekao prije!', 'Držim sva četiri u jednoj ruci. Vidimo se kod nasipa, šapico. Ja imam duge noge.'] } },
      { type: 'talk', title: 'Pogledaj novi nasip s Regočem', npc: 'st_regoc_brana', how: 'Regoč sad stoji uz rijeku, između velikog mosta i Zlatnih polja. Pritisni [E].',
        lines: { st_regoc_brana: ['Gotovo. Sto kamenova, izbrojio sam za čas.', 'Djeca su mi mahala! Meni! Ostajem ovdje, ako smijem.'] } },
      { type: 'talk', title: 'Javi Lilju da su polja sigurna', npc: 'st_liljo', how: 'Liljo je na rubu Zlatnih polja, blizu Regoča. Pritisni [E].' },
    ],
    reward: { bones: 340, xp: 400, treat: 'suseno', qty: 3 },
    done: 'Polja su suha, a Regoč je našao prijatelje. Još jedan redak se vratio na stranicu.',
  },
  {
    id: 'st_istina', lanac: 10, region: 'stribor', title: 'Oganj na krčevini', giver: 'st_vjest', require: { quest: 'kn_knjiga' },
    intro: ['Sveti oganj se ugasio. Bjesovi su se spustili s drveća i šapću mojim unucima same laži.', 'Oganj ne može gorjeti dok oni šapću. Otjeraj ih glasno, ti to znaš!', 'Onda porazgovaraj s Potjehom i donesi žar s bakina ognjišta.'],
    text: 'Otjeraj tri bijesa, pomozi Potjehu i donesi živi žar s bakina ognjišta na krčevinu.',
    steps: [
      { type: 'bark', title: 'Zalaj na tri bijesa', label: 'bijes', count: 3, how: 'Bjesovi se skrivaju oko krčevine. Priđi svakom i zalaj ([B]). Neće ti ništa, samo šapću.',
        targets: [{ x: -52, z: -29 }, { x: -35, z: -29 }, { x: -55, z: -11 }] },
      { type: 'izbor', title: 'Pomozi Potjehu', npc: 'st_potjeh', how: 'Potjeh stoji na zapadnoj strani krčevine. Razgovaraj s njim ([E]).',
        lines: ['Bijes mi je šapnuo da kažem djedu kako sam ja čuvao oganj, a zapravo sam zaspao.', 'Djed bi me pohvalio. Ali nekako me boli trbuh. Što da mu kažem?'],
        opcije: [
          { label: 'Reci da nisi spavao', krivo: 'Rekao sam… i trbuh boli još jače. A oganj se nije ni zadimio. Nije to.' },
          { label: 'Reci mu istinu', tocno: true, odgovor: ['Djede, zaspao sam. Žao mi je. …Zagrlio me! Rekao je da i on nekad zaspe.', 'Trbuh više ne boli. Sad oganj može gorjeti.'] },
          { label: 'Reci da je kriv pas', krivo: 'Ti? Pa ti si mi jedini pomogao! Ne, to ne mogu reći.' },
        ] },
      { type: 'dostava', title: 'Donesi žar s bakina ognjišta', label: 'živi žar', icon: '🔥', od: { x: -36.5, z: 62.6 }, do: { x: -41.5, z: -20 }, r: 3, vrijeme: 35, setFlag: 'st_oganj',
        propalo: 'Žar se ugasio!', how: 'Ognjište je kraj bakine kolibe na jugozapadu. Uzmi žar ([E]) i trči ([Shift]) preko velikog mosta do krčevine.' },
      { type: 'talk', title: 'Pogledaj oganj s djedom Vjestom', npc: 'st_vjest', how: 'Oganj gori usred krčevine. Djed Vjest stoji do njega. Pritisni [E].' },
    ],
    reward: { bones: 340, xp: 400, treat: 'zvjezdica', qty: 1 },
    done: 'Oganj gori, a bjesovi su otišli gunđati u drugu šumu. Još jedan redak se vratio.',
  },
  {
    id: 'st_stribor', lanac: 11, region: 'stribor', title: 'Kraj koji nedostaje', giver: 'st_stribor', require: { allQuests: ['st_malik', 'st_regoc_q', 'st_istina'] },
    intro: ['Čuo sam smijeh s ognjišta, div broji prijatelje, a s krčevine dolazi svjetlost. Sve si to {učinio|učinila} ti.', 'Slova se vraćaju. Nedostaje samo kraj, a njega može napisati samo onaj tko je kroz priču prošao.', 'Prvo mi reci što si {naučio|naučila}.'],
    text: 'Odgovori Striboru, odluči kako priča završava i vrati se u Brod.',
    steps: [
      { type: 'riddle', title: 'Odgovori Striboru', count: 3, how: 'Stribor stoji pred svojim hrastom usred šume. Odgovaraj na pitanja ([E]).',
        riddles: [
          { q: 'Što je upalilo oganj na krčevini?', options: ['Žar i istina', 'Lijepa laž', 'Grom'], answer: 0, hint: 'Sjeti se što je Potjeh rekao djedu.' },
          { q: 'Zašto je Regoč prestao brojiti kamenje?', options: ['Našao je prijatelje', 'Ponestalo je kamenja', 'Zaboravio je brojeve'], answer: 0, hint: 'Djeca su mu mahala.' },
          { q: 'Tko živi na bakinu ognjištu?', options: ['Domaći', 'Bjesovi', 'Tvor'], answer: 0, hint: 'Mali su, hihoću se i nose crvene kape.' },
        ] },
      { type: 'izbor', title: 'Odluči kako priča završava', npc: 'st_stribor', how: 'Razgovaraj sa Striborom ([E]) i dobro razmisli.',
        lines: ['Sad biraj. Možeš ostati ovdje, zauvijek mladi pas iz priče. Ali zaboravit ćeš Brod i sve prijatelje.', 'Ili se vrati kući sa svime što pamtiš. I baki sam jednom ponudio isti izbor.'],
        opcije: [
          { label: 'Ostajem u priči', krivo: 'Pogledaj me u oči. {Zaboravio|Zaboravila} bi miris buhtli, djeda Luku, Zlatu koja te čeka… Je li to dobar kraj?' },
          { label: 'Vraćam se kući', tocno: true, odgovor: ['Isto je rekla i baka. Tko ima koga voljeti, taj ne treba čaroliju.', 'Kraj je napisan. Kreni, knjiga te čeka otvorena!'] },
        ],
        travel: { region: 'brod', x: KN_POVRATAK.x, z: KN_POVRATAK.z, ry: KN_POVRATAK.ry, text: 'Stranice šušte, slova se slažu na svoja mjesta…', icon: '📖' } },
    ],
    reward: { bones: 400, xp: 500, skillPoint: 1 },
    done: 'Šesta priča opet ima svoj kraj. Zlata u Brodu jedva čeka da je pročita!',
  },
  {
    id: 'kn_vecer', lanac: 12, region: 'brod', title: 'Večer pričanja', giver: 'kn_zlata', require: { quest: 'st_stribor' },
    intro: ['Slova su se vratila! A na zadnjoj stranici piše i nešto novo: „…i jedan pas iz Broda.”', 'Ovo moramo proslaviti. Večer pričanja u Ivaninu vrtu, sa svjetiljkama i svim prijateljima!', 'Upali četiri svjetiljke, pozovi goste i vrati se. Ti biraš prvu priču.'],
    text: 'Pripremi večer pričanja: upali svjetiljke u vrtu, pozovi goste i odaberi priču.',
    steps: [
      { type: 'spots', title: 'Upali četiri svjetiljke u vrtu', count: 4, setFlag: 'kn_svjetla', how: 'Svjetiljke stoje na uglovima Ivanina vrta. Kod svakog žutog kruga pritisni [E].',
        spots: KN_SVJETILJKE.map((s) => ({ x: s.x, z: s.z, label: 'svjetiljka' })) },
      { type: 'talkMany', title: 'Pozovi goste na večer pričanja', targets: ['ruza', 'luka', 'ivan'], count: 3, how: 'Baka Ruža je na Trgu, djed Luka u parku, a čuvar Ivan u Tvrđavi. Kod svakog pritisni [E].',
        lines: { ruza: ['Priče? Donosim kolače. Priča bez kolača je samo pola priče!'], luka: ['Dolazim! Sjest ću u prvi red da sve čujem. Ili u zadnji, da mogu zadrijemati.'], ivan: ['Večer pričanja? Znam ih ja nekoliko o Tvrđavi. Zaključavam i stižem!'] } },
      { type: 'izbor', title: 'Odaberi priču za čitanje', npc: 'kn_zlata', how: 'Vrati se Zlati u Ivanin vrt i razgovaraj ([E]).', setFlag: 'kn_cijela',
        lines: ['Svi su tu, svjetiljke gore, kolači nestaju. Koju priču da čitam prvu?'],
        opcije: [
          { label: '„Šuma Striborova”', setFlag: 'izb_prica_stribor', odgovor: ['Naravno, tvoju! „Zašao neki momak u šumu Striborovu…” Vidi, Luka već ne trepće.', 'A ovo je za tebe: mala srebrna knjiga za ogrlicu. Da nikad ne zaboraviš put.'], nagrada: { xp: 80 } },
          { label: '„Regoč”', setFlag: 'izb_prica_regoc', odgovor: ['O divu velikog srca! Ruža je već posudila maramicu, a još nisam ni počela.', 'A ovo je za tebe: mala srebrna knjiga za ogrlicu. Da nikad ne zaboraviš put.'], nagrada: { xp: 80 } },
          { label: '„Potjeh”', setFlag: 'izb_prica_potjeh', odgovor: ['Priča o istini. Ivan se nakašljao. Čini se da mora priznati nešto o ključevima.', 'A ovo je za tebe: mala srebrna knjiga za ogrlicu. Da nikad ne zaboraviš put.'], nagrada: { xp: 80 } },
        ] },
    ],
    reward: { bones: 500, xp: 600, item: 'charm_knjiga', treat: 'buhtla', qty: 3 },
    done: 'Knjiga je cijela, a Brod ima novu večer pričanja. Šuma Striborova ostaje ti otvorena kroz knjigu u vrtu.',
  },
];

export const KN_ITEMS = {
  charm_knjiga: { id: 'charm_knjiga', slot: 'charm', rarity: 'epic', name: 'Srebrna knjižica', icon: '📖', desc: 'Pamet +2. Više XP-a (+8%). Dar knjižničarke Zlate za dovršene „Izgubljene stranice”.', attrs: { pamet: 2 }, stats: { xp: 1.08 } },
};

export const KN_ACHIEVEMENTS = [
  { id: 'gajna_gost', icon: '🌾', name: 'Gost na Gajni', desc: 'Doplovi skelom na poplavni pašnjak Gajnu.' },
  { id: 'gajna_sve', icon: '🦢', name: 'Čuvar pašnjaka', desc: 'Otkrij sva mjesta na Gajni.' },
  { id: 'stribor_gost', icon: '📖', name: 'Kroz stranicu', desc: 'Uđi u knjigu i stigni u Šumu Striborovu.' },
  { id: 'stribor_sve', icon: '🌳', name: 'Prijatelj Striborov', desc: 'Otkrij sva mjesta u Šumi Striborovoj.' },
  { id: 'knjiga_cijela', icon: '✒️', name: 'Knjiga je cijela', desc: 'Dovrši svih 12 dijelova priče „Izgubljene stranice”.' },
];

// likovi se sjete odluka iz ovih questova
export const KN_PAMTI = {
  kn_zlata: [['izb_kut_istina', 'Zalijepila sam onaj kut. Vidi se šav i baš mi je drag: podsjeća me na tvoju iskrenost.'], ['izb_kut_sutnja', 'Primijetila sam onaj otkinuti kut, znaš? Nisam ljuta. Samo sljedeći put reci.']],
  gj_blaz: [['izb_zvono_skela', 'Čuješ li zvono na skeli? Dva udarca i krećemo!'], ['izb_zvono_muzej', 'Bio sam u muzeju. Zvono ima svoju lampu. Ja nemam.']],
  gj_blaz_poloj: [['izb_zvono_skela', 'Zvono s lađe opet pozdravlja obje obale.'], ['izb_zvono_muzej', 'Djeca me sad zovu „onaj sa zvonom”. Lijepo, zar ne?']],
  st_malik: [['izb_malik_smijeh', 'Smijemo se glasnije otkad znamo da baka sluša. Hihi!'], ['izb_malik_utrka', 'Još uvijek vodim 1:0! Hoćeš li revanš?']],
  st_palunko: [['izb_palunko_dom', 'Barka ne pušta ni kap, a na večeru stižem svaki dan.'], ['izb_palunko_sloboda', 'Ribica svako jutro skoči tri puta. Mislim da me pozdravlja.']],
  st_potjeh: [['izb_kut_istina', 'Čuo sam da si {rekao|rekla} istinu o otkinutom kutu. Trbuh te nije bolio, zar ne?'], ['izb_kut_sutnja', 'I ti nešto prešućuješ, zar ne? Nešto o kutu stranice. Nije kasno.']],
};
