// „Zvijezde Velikog Psa”: priča za iskusne pse, od 28. do 50. razine, kroz krajeve koji već postoje.
// Zviježđe Veliki Pas (Canis Major) je pravo i vidi se zimi, a Sirius je najsjajnija zvijezda noćnog
// neba. Zašto se ugasilo i tko pomaže, izmišljeno je. `zv` = redni broj poglavlja; svako vraća
// jednu zvijezdu na nebo iznad igre (zastavica zv_<id zvijezde>, vidi zvijezde.js).
import { ZV_MJESTA } from './zvijezde-mjesta.js';

export const ZV_NASLOV = 'Zvijezde Velikog Psa';
export const ZV_RAZINE = [28, 31, 34, 37, 40, 43, 46, 49];
export const ZV_UKUPNO = ZV_RAZINE.length;

// zvijezde zviježđa: položaj na nebu (x desno, y gore) i veličina; redom kako ih pas nalazi
export const ZVIJEZDE_PSA = [
  { id: 'mirzam', ime: 'Mirzam', x: 5.4, y: 3.4, v: 1.1 },
  { id: 'adhara', ime: 'Adhara', x: -0.6, y: -8.2, v: 1.25 },
  { id: 'wezen', ime: 'Wezen', x: -3.2, y: -5.6, v: 1.15 },
  { id: 'furud', ime: 'Furud', x: 4.6, y: -9.6, v: 0.85 },
  { id: 'aludra', ime: 'Aludra', x: -6.6, y: -8.4, v: 1 },
  { id: 'muliphein', ime: 'Muliphein', x: -4.4, y: 5.2, v: 0.85 },
  { id: 'sirius', ime: 'Sirius', x: 0, y: 4, v: 2.1 },
];
export const CRTE_PSA = [['mirzam', 'sirius'], ['sirius', 'muliphein'], ['sirius', 'wezen'], ['wezen', 'adhara'], ['adhara', 'furud'], ['wezen', 'aludra']];

// obris psa oko zvijezda, zasvijetli na kraju priče
export const OBRIS_PSA = [[1.9, 8.1], [1.7, 9.1], [-0.6, 9.7], [-1.7, 10.9], [-3, 12.4], [-4.3, 10.6], [-4.9, 8], [-6, 5], [-5.7, 1], [-4.9, -3], [-5.2, -5.6], [-7, -7.2], [-9, -6.4], [-9.6, -7], [-8, -9], [-5.6, -8.8], [-3.6, -8], [-2, -9.8], [0.6, -9.8], [0.9, -8.8], [-0.6, -7.8], [0.6, -7], [3.6, -10.8], [6, -10.8], [6.2, -9.9], [4.2, -8.8], [2, -5], [0.4, -2.4], [1, 1], [2.4, 2.6], [5.8, 2.2], [6.8, 2.9], [6.4, 4], [2.6, 4.8], [0.6, 6.2], [0.2, 7.4]];

const M = ZV_MJESTA;
// Veliki Pas na tlu, okrenut kao na nebu kad pas gleda prema jugu
const PAS_NA_TLU = {
  tocke: ZVIJEZDE_PSA.map((z) => ({ x: M.crta8.x - z.x * 1.35, z: M.crta8.z + (z.y + 2.2) * 1.35 })),
  crte: [['mirzam', 'sirius'], ['muliphein', 'sirius'], ['sirius', 'wezen'], ['wezen', 'aludra'], ['wezen', 'adhara'], ['adhara', 'furud']].map((p) => p.map((id) => ZVIJEZDE_PSA.findIndex((z) => z.id === id))),
};

export const ZV_QUESTS = [
  {
    id: 'zv_mirzam', zv: 1, region: 'divljina', title: 'Noć kad se ugasio Veliki Pas', giver: 'dv_zvjezdana', require: { level: 28 },
    intro: ['Dobro da si tu! Sinoć sam gledala Velikog Psa, zviježđe koje čuva sve pse na svijetu. I onda… puf. Mrak.', 'Sedam zvijezda sišlo je s neba kao iskre. Negdje su pale, a nebo je ostalo prazno.', 'Treba mi iskusan pas. Jedna je pala baš ovdje, čujem je kako zvecka među kristalima!'],
    text: 'Zviježđe Veliki Pas se ugasilo. Pomozi astronomki Zvjezdani pronaći prvu od sedam zvijezda.',
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši zvjezdanu prašinu', count: 3, how: 'Prašina je oko zvjezdarnice na Kristalnoj visoravni. Pritisni [F], pa na plavim krugovima [E].',
        spots: M.prasina.map((p) => ({ ...p, label: 'zvjezdana prašina' })) },
      { type: 'zvijezda', igra: 'iskra', title: 'Uhvati iskru Mirzam tri puta', zvijezda: 'mirzam', count: 3, ...M.iskra1, how: 'Uđi u svijetli krug. Iskra bježi, ali se svakih par sekundi umori: tada dotrči do nje. S prijateljem je možete okružiti.' },
      { type: 'zvijezda', igra: 'ples', title: 'Ponovi ples zvijezda', zvijezda: 'mirzam', kola: [3, 4, 5], kamenja: 6, ...M.ples1, setFlag: 'zv_mirzam', how: 'Stani u krug i gledaj kojim redom kamenje zasvijetli. Onda stani na svaki kamen istim redom. Prijatelji smiju pomagati.' },
      { type: 'talk', title: 'Javi Zvjezdani da se Mirzam vratio', npc: 'dv_zvjezdana', how: 'Zvjezdana je kod zvjezdarnice na Kristalnoj visoravni. Pritisni [E].',
        lines: { dv_zvjezdana: ['Mirzam! Ime znači „glasnik”, jer izlazi prije Siriusa i najavljuje ga. Naravno da se baš on prvi javio.', 'Pogledaj noću prema jugu: jedna točkica već svijetli. Nedostaje ih još šest.', 'Ćuk Mudrić s Dilja piše da mu po šumi noću nešto sja. Kad malo ojačaš, posjeti ga.'] } },
    ],
    reward: { bones: 900, xp: 4600, treat: 'zvjezdica', qty: 2 },
    done: 'Mirzam opet svijetli na nebu. Do Velikog Psa nedostaje još šest zvijezda.',
  },
  {
    id: 'zv_adhara', zv: 2, region: 'dilj', title: 'Zvijezda koja se bojala mraka', giver: 'dilj_cuk', require: { level: 31, quest: 'zv_mirzam' },
    intro: ['Huuu. Dvjesto godina spavam danju. A sad mi nešto svijetli u šumi i ne mogu oka sklopiti.', 'Drhti kad joj priđem. Zvijezda koja se boji mraka, jesi li ikad {čuo|čula} takvo što?', 'Pitaj Leu i lugara Stanka jesu li je vidjeli. Ali tiho. Huuu.'],
    text: 'Po Dilju luta preplašena zvijezda. Pronađi je i obrani od sjena.',
    steps: [
      { type: 'talkMany', title: 'Pitaj Leu i Stanka za svjetlo', targets: ['dilj_lea', 'dilj_stanko'], count: 2, how: 'Lea je na čistini na jugoistoku Dilja, a lugar Stanko na zapadu. Kod svakog pritisni [E].',
        lines: { dilj_lea: ['Imam je na fotografiji! Mutna je, jer je drhtala. Otišla je ovuda, preko čistine.'], dilj_stanko: ['Vidio sam je noćas. A iza nje sjene, cijelo jato. Sjene vole piti svjetlo, znaš?', 'Ako je nađeš, ne puštaj ih blizu.'] } },
      { type: 'trail', title: 'Prati srebrni sjaj', label: 'srebrni sjaj', count: M.trag2.length, points: M.trag2, how: 'Trag kreće od velike bukve i vodi prema čistini. Hodaj po svjetlećim šapicama.' },
      { type: 'zvijezda', igra: 'straza', title: 'Obrani Adharu od sjena', zvijezda: 'adhara', valovi: [4, 5, 7], ...M.straza2, setFlag: 'zv_adhara', how: 'Stani uz zvijezdu. Sjene dolaze sa svih strana: potrči prema svakoj i zalaj ([B]) kad si blizu. S prijateljem podijelite strane.' },
      { type: 'izbor', title: 'Reci nešto preplašenoj zvijezdi', npc: 'dilj_cuk', how: 'Vrati se ćuku na veliku bukvu. Zvijezda je već ondje i sluša. Pritisni [E].',
        lines: ['Huuu. Adhara još malo drhti. Prije nego poleti, želi čuti jednu dobru riječ.', 'Ti si {hrabar|hrabra}. Što joj kažeš?'],
        opcije: [
          { label: 'I ja se ponekad bojim', setFlag: 'izb_adhara_strah', odgovor: ['Vidi, prestala je drhtati. Lakše je kad znaš da nisi jedini.', 'Huuu, i ja se bojim. Grmljavine. Ali nikome ni riječi!'] },
          { label: 'Mrak je zato da se ti vidiš', setFlag: 'izb_adhara_mrak', odgovor: ['Huuu! To je mudrije od mene, a ja sam po zanimanju mudar.', 'Gle kako se napuhnula od ponosa. Poletjela je!'] },
        ] },
    ],
    reward: { bones: 1000, xp: 4900, treat: 'zvjezdica', qty: 2 },
    done: 'Adhara je na nebu i više se ne boji. Geologinja Petra na Papuku javlja da joj je nešto teško palo u snijeg.',
  },
  {
    id: 'zv_wezen', zv: 3, region: 'papuk', title: 'Najteža zvijezda na svijetu', giver: 'papuk_petra', require: { level: 34, quest: 'zv_adhara' },
    intro: ['Dvadeset godina proučavam kamenje. Ovo nije kamen. Kamen ne kiše!', 'Palo je u snijeg i zaledilo se. Pokušala sam ga podići i slomila dvije lopate.', 'Ti imaš šape i dobar nos. Otkopaj led, a ja ću u knjigama potražiti što je to.'],
    text: 'U snijeg na Papuku pala je teška zvijezda. Oslobodi je i otprati je do doline.',
    steps: [
      { type: 'dig', title: 'Otkopaj zaleđenu zvijezdu', count: 3, how: 'Led je oko geologinje Petre, u šumi na zapadu Papuka. Na smeđim krugovima pritisni [E].', spots: M.led3.map((p) => ({ ...p, label: 'zvjezdani led' })) },
      { type: 'riddle', title: 'Pomozi Petri pročitati knjigu o zvijezdama', count: 3, how: 'Vrati se Petri ([E]). Odgovori na pitanja; ako pogriješiš, smiješ probati opet.',
        riddles: [
          { q: 'Koja je zvijezda nama najbliža?', options: ['Sunce', 'Sjevernjača', 'Sirius'], answer: 0, hint: 'Grije te svaki dan.' },
          { q: 'Zašto zvijezde ne vidimo danju?', options: ['Sunčevo svjetlo je prejako', 'Danju spavaju', 'Odlete na more'], answer: 0, hint: 'I svjetiljka se slabo vidi na suncu.' },
          { q: 'Wezen znači „težina”. Zašto baš ta zvijezda tone u snijeg?', options: ['Puno je teža od Sunca', 'Pojela je previše kolača', 'Snijeg je premekan'], answer: 0, hint: 'Sjeti se njezina imena.' },
        ] },
      { type: 'zvijezda', igra: 'pratnja', title: 'Otprati Wezen u dolinu', zvijezda: 'wezen', ...M.pratnja3, setFlag: 'zv_wezen', how: 'Hodaj uz zvijezdu, jer bez tebe stane. Kad je sjene opkole, priđi i zalaj ([B]).' },
      { type: 'talk', title: 'Javi se špiljarki Nini', npc: 'papuk_nina', how: 'Nina je na zapadu doline, kod ulaza u Ledenu špilju. Pritisni [E].',
        lines: { papuk_nina: ['To si ti {vodio|vodila} ono svjetlo niz planinu? Mislila sam da netko nosi mjesec!', 'Poletjela je iznad špilje i cijeli je led zapjevao. Nikad to neću zaboraviti.', 'Petri javljam da je sve u redu. I da joj dugujemo dvije lopate.'] } },
    ],
    reward: { bones: 1100, xp: 5200, treat: 'medenjak', qty: 3 },
    done: 'Najteža zvijezda lakša je od pera kad je nebo zove. Sljedeći trag vodi na Gajnu, među rode.',
  },
  {
    id: 'zv_furud', zv: 4, region: 'gajna', title: 'Samotnjak iz močvare', giver: 'gj_nera', require: { level: 37, allQuests: ['zv_wezen', 'kn_gajna'] },
    intro: ['Tiho, sagni se! Vidiš li ono svjetlo u trsci? Svaku večer pjeva, a čim priđem, pobjegne.', 'Žabe kažu da je to Furud, zvijezda koja živi malo podalje od ostalih. Samotnjak.', 'Možda se samo ne zna pridružiti društvu. Hoćemo li mu pokazati kako?'],
    text: 'Zvijezda samotnjak skriva se na Gajni. Nauči njegovu pjesmu i pokaži mu da nije sam.',
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši gdje je Furud spavao', count: 3, how: 'Tragovi su oko sjenice ornitologinje Nere. Pritisni [F], pa na plavim krugovima [E].', spots: M.gnijezda4.map((p) => ({ ...p, label: 'toplo gnijezdo' })) },
      { type: 'zvijezda', igra: 'ples', title: 'Nauči Furudovu pjesmu', zvijezda: 'furud', kola: [4, 5, 6], kamenja: 7, ...M.ples4, how: 'Svaki kamen ima svoj ton. Zapamti red, pa ga ponovi šapama. Prijatelji mogu zapamtiti svaki svoj dio.' },
      { type: 'zvijezda', igra: 'iskra', title: 'Igraj se lovice s Furudom', zvijezda: 'furud', count: 4, ...M.iskra4, how: 'Furud se sad želi igrati! Uhvati ga četiri puta. Kad se umori i uspori, dotrči do njega.' },
      { type: 'zvijezda', igra: 'straza', title: 'Čuvaj Furuda dok skuplja snagu', zvijezda: 'furud', valovi: [5, 6, 8], ...M.iskra4, setFlag: 'zv_furud', how: 'Prije leta Furud mora zasjati. Tjeraj sjene lavežom ([B]) dok ne prođu tri vala.' },
      { type: 'talk', title: 'Reci Neri kako je završilo', npc: 'gj_nera', how: 'Nera je kod sjenice na sjeveroistoku Gajne. Pritisni [E].',
        lines: { gj_nera: ['Vidjela sam! Prvo je letio sam, a onda je usporio i pričekao Adharu. Sad sjede jedan blizu drugog.', 'U moju bilježnicu: jedan samotnjak manje, jedan prijatelj više.', 'Ovo je ostalo u trsci. Mislim da je za tebe: mrvica zvijezde na vrpci.'] } },
    ],
    reward: { bones: 1300, xp: 5600, item: 'charm_furud', skillPoint: 1 },
    done: 'Četiri zvijezde su opet na nebu, a Veliki Pas već ima šape. Priča se nastavlja kad budeš 40. razina!',
  },
  {
    id: 'zv_aludra', zv: 5, region: 'ramarin', title: 'Zvijezda koja je htjela biti konj', giver: 'rea', require: { level: 40, quest: 'zv_furud' },
    intro: ['Ne smij se, ali u staji mi spava zvijezda. Legla je u sijeno, između Vihora i Lune.', 'Ujutro je galopirala s konjima oko ograde! Misli da je konj. I to vrlo dobar.', 'Lijepo nam je s njom, ali nebo je čeka. Idi za njom, polako, kao sa svakim plašljivim konjem.'],
    text: 'Aludra galopira po Ramarinu i misli da je konj. Osvoji njezino povjerenje i pokaži joj put kući.',
    steps: [
      { type: 'trail', title: 'Prati svijetle otiske kopita', label: 'svijetli otisak', count: M.trag5.length, points: M.trag5, how: 'Trag kreće od staja i vodi na istok, preko livade. Hodaj po svjetlećim šapicama.' },
      { type: 'zvijezda', igra: 'iskra', title: 'Galopiraj s Aludrom', zvijezda: 'aludra', count: 5, ...M.iskra5, how: 'Aludra trči kao konj, ali se svakih par sekundi umori. Tada dotrči do nje, pet puta.' },
      { type: 'zvijezda', igra: 'crta', title: 'Nacrtaj joj potkovu za sreću', zvijezda: 'aludra', ...M.crta5, how: 'Dotakni svjetlo i odnesi ga do zvijezde koja bljeska, prije nego izblijedi. Crtu po crtu nastane potkova. Prijatelj može preuzeti svjetlo.' },
      { type: 'zvijezda', igra: 'pratnja', title: 'Prošetaj Aludru kroz ranč', zvijezda: 'aludra', ...M.pratnja5, setFlag: 'zv_aludra', how: 'Aludra te čeka na livadi istočno od staja. Hodaj uz nju, a sjene otjeraj lavežom ([B]).' },
      { type: 'izbor', title: 'Reci Rei što je Aludra ponijela na nebo', npc: 'rea', how: 'Rea je kod staja na Ramarinu. Pritisni [E].',
        lines: ['Vidjela sam je kako skače preko ograde i samo nastavlja, sve više i više!', 'Reci, što joj je bilo najdraže kod nas?'],
        opcije: [
          { label: 'Galop s Vihorom', setFlag: 'izb_aludra_galop', odgovor: ['Znala sam! Vihor od jutra gleda u nebo i rže. Sigurno se dogovaraju za utrku.'] },
          { label: 'Mirisno sijeno', setFlag: 'izb_aludra_sijeno', odgovor: ['Onda ću svake večeri ostaviti malo sijena na krovu staje. Za svaki slučaj.'] },
        ] },
    ],
    reward: { bones: 1400, xp: 6000, treat: 'zvjezdica', qty: 3 },
    done: 'Aludra je rep Velikog Psa, pa opet smije mahati po cijelom nebu. Iz Šume Striborove čuje se nečiji smijeh.',
  },
  {
    id: 'zv_muliphein', zv: 6, region: 'stribor', title: 'Zvijezda u ognjištu', giver: 'st_malik', require: { level: 43, allQuests: ['zv_aludra', 'kn_knjiga'] },
    intro: ['Psst! Ako ti nešto priznam, nećeš reći Striboru?', 'Našli smo zvijezdu. Baki je bilo hladno, a ona tako lijepo grije… pa smo je stavili u ognjište. Samo malo!', 'Sad je pobjegla i ljuta je na nas. Molim te, pomozi mi da se ispričam!'],
    text: 'Domaći su posudili zvijezdu da griju Bakino ognjište. Pomozi Maliku ispraviti pogrešku.',
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši kuda je zvijezda pobjegla', count: 3, how: 'Trag prašine kreće od Bakine kuće prema istoku. Pritisni [F], pa na plavim krugovima [E].', spots: M.prasina6.map((p) => ({ ...p, label: 'zvjezdana prašina' })) },
      { type: 'zvijezda', igra: 'ples', title: 'Zapleši s ljutom zvijezdom', zvijezda: 'muliphein', kola: [5, 6, 7], kamenja: 8, ...M.ples6, how: 'Muliphein oprašta samo onome tko pamti njezin ples. Gledaj red, pa ga ponovi šapama. Pogreška nije strašna: vidjet ćeš isti red opet.' },
      { type: 'zvijezda', igra: 'pratnja', title: 'Otprati Muliphein na zlatna polja', zvijezda: 'muliphein', ...M.pratnja6, how: 'Hodaj uz zvijezdu do polja vile Kosjenke. Kad je sjene opkole, zalaj ([B]).' },
      { type: 'zvijezda', igra: 'straza', title: 'Čuvaj Muliphein na poljima', zvijezda: 'muliphein', valovi: [5, 7, 8], ...M.straza6, setFlag: 'zv_muliphein', how: 'Zvijezda skuplja snagu za let. Priđi svakoj sjeni i zalaj ([B]) prije nego popije svjetlo.' },
      { type: 'talk', title: 'Reci Maliku da je oprošteno', npc: 'st_malik', how: 'Malik je kod Bakine kuće na zapadu Šume Striborove. Pritisni [E].',
        lines: { st_malik: ['Oprostila nam je? Hop! Hop! Hop! Najviši skok ikad!', 'Baki smo donijeli dvije deke i pravo drvo. I obećali smo: što je s neba, ne stavlja se u peć.', 'A znaš što je šapnula prije leta? Da se Sirius skriva. Najsjajniji od svih, a skriva se!'] } },
    ],
    reward: { bones: 1500, xp: 6200, treat: 'medenjak', qty: 4 },
    done: 'Šest zvijezda je na nebu. Nedostaje samo najsjajnija: Sirius. Sova na Poloju zna nešto o tome.',
  },
  {
    id: 'zv_sirius', zv: 7, region: 'poloj', title: 'Najsjajniji se skriva', giver: 'sova', require: { level: 46, quest: 'zv_muliphein' },
    intro: ['Huuu. Dakle, došao je red na Siriusa. Pseću zvijezdu. Najsjajniju na cijelom noćnom nebu.', 'Zagonetka glasi: zašto se skriva onaj koga svi vide? Huuu. Jer misli da ga gledaju, a da ga nitko ne zove da se igra.', 'Bio je u ovoj šumi. Potrči za njim. Ako pobjegne, ne odustaj.'],
    text: 'Sirius, najsjajnija zvijezda, misli da ga nitko ne treba. Dokaži mu suprotno.',
    steps: [
      { type: 'zvijezda', igra: 'iskra', title: 'Potrči za Siriusom', zvijezda: 'sirius', count: 5, ...M.iskra7, how: 'Sirius je u šumi istočno od Sove. Kad se umori i uspori, dotrči do njega. S prijateljima ga možete okružiti.' },
      { type: 'riddle', title: 'Pitaj Sovu kamo je Sirius pobjegao', count: 3, how: 'Vrati se Sovi ([E]). Odgovori na zagonetke; ako pogriješiš, smiješ probati opet.',
        riddles: [
          { q: 'Huuu. Zašto Siriusa zovu pseća zvijezda?', options: ['Dio je zviježđa Veliki Pas', 'Noću laje', 'Voli kobasice'], answer: 0, hint: 'Pogledaj ime zviježđa koje slažeš.' },
          { q: 'Raste u redovima, a jesen ga nosi u košarama. Što je to?', options: ['Grožđe', 'Snijeg', 'Riba'], answer: 0, hint: 'Ondje se Sirius skriva: u Vinogorju.' },
          { q: 'Čemu nijedan pas ne može odoljeti, pa ni nebeski?', options: ['Kosti', 'Kišobranu', 'Domaćoj zadaći'], answer: 0, hint: 'I ti je možda imaš zakopanu.' },
        ] },
      { type: 'zvijezda', igra: 'crta', region: 'vinogorje', title: 'Nacrtaj Siriusu veliku kost', zvijezda: 'sirius', ...M.crta7, how: 'Otputuj u Vinogorje. Sjeverno od tartufarke Mare nosi svjetlo od zvijezde do zvijezde dok ne nastane kost.' },
      { type: 'zvijezda', igra: 'pratnja', region: 'vinogorje', title: 'Vodi Siriusa kroz vinograde', zvijezda: 'sirius', ...M.pratnja7, setFlag: 'zv_sirius', how: 'Došao je na kost! Hodaj uz njega kroz vinograde, a sjene otjeraj lavežom ([B]).' },
      { type: 'talk', region: 'vinogorje', title: 'Reci Mari što je zasvijetlilo', npc: 'mara', how: 'Tartufarka Mara je u zapadnom dijelu Vinogorja. Pritisni [E].',
        lines: { mara: ['Tražila sam tartufe bez svjetiljke, toliko je sjalo! To je bio Sirius?', 'Znaš, i moj stari pas bio je takav. Najbolji nos u kraju, a uvijek je čekao da ga netko pozove.', 'Dobro da si ga {pozvao|pozvala}.'] } },
    ],
    reward: { bones: 1700, xp: 6400, treat: 'zvjezdica', qty: 4 },
    done: 'Svih sedam zvijezda je na nebu! Ali Veliki Pas još spava. U Brodu te čeka djed Luka.',
  },
  {
    id: 'zv_finale', zv: 8, region: 'brod', title: 'Veliki Pas se budi', giver: 'luka', require: { level: 49, quest: 'zv_sirius' },
    intro: ['Sjedni malo. Vidiš, svake večeri gledam nebo, jer televizora nemam. Svih sedam je gore, ali ne miču se.', 'Moj djed je govorio: Velikog Psa može probuditi samo pas. Zapleše, zalaje i nacrta ga na tlu, usred grada.', '{Prešao|Prešla} si pola svijeta za te zvijezde. Tko će ako ne ti? Zovi i društvo, neka svi vide!'],
    text: 'Sve su zvijezde na nebu, ali Veliki Pas spava. Probudi ga usred Broda.',
    steps: [
      { type: 'talkMany', title: 'Pozovi Brod na veliku noć', targets: ['ruza', 'marko', 'ivan'], count: 3, how: 'Ruža je na klupi na Trgu pobjede, Marko u starom gradu, a Ivan u Tvrđavi. Kod svakog pritisni [E].',
        lines: { ruza: ['Zvijezde, dušo? Dolazim! Samo da nađem naočale.'], marko: ['Ovo je najvažnija poruka koju sam ikad nosio. Za deset minuta zna cijeli grad!'], ivan: ['Gasim svjetla na Tvrđavi, da se nebo bolje vidi. To nisam učinio trideset godina.'] } },
      { type: 'zvijezda', igra: 'ples', title: 'Otpleši pjesmu svih zvijezda', zvijezda: 'sirius', kola: [5, 6, 7], kamenja: 7, ...M.ples8, how: 'Sedam kamenova, sedam zvijezda. Zapamti red i ponovi ga šapama. U društvu svatko može pamtiti svoj dio.' },
      { type: 'zvijezda', igra: 'straza', title: 'Obrani svjetlo Broda', zvijezda: 'sirius', valovi: [5, 7, 8, 10], ...M.straza8, how: 'Sve preostale sjene dolaze odjednom, u četiri vala. Priđi im i zalaj ([B]). Ako se svjetlo ugasi, isti val kreće ispočetka.' },
      { type: 'zvijezda', igra: 'crta', title: 'Nacrtaj Velikog Psa', zvijezda: 'sirius', ...M.crta8, ...PAS_NA_TLU, setFlag: 'zv_cijeli', how: 'Kod djeda Luke nosi svjetlo od zvijezde do zvijezde, šest crta. Kad nastane cijeli pas, pogledaj u nebo!' },
      { type: 'talk', title: 'Sjedni uz djeda Luku', npc: 'luka', how: 'Djed Luka je u parku u starom gradu. Pritisni [E].',
        lines: { luka: ['Jesi li {vidio|vidjela}? Mahnuo je repom! Kunem se, mahnuo je!', 'Od noćas svaki pas na svijetu opet ima nekoga tko pazi na njega. A taj netko ima tebe.', 'Ovo je palo s neba baš na moju klupu. Na njoj piše tvoje ime. Dobro, ne piše, ali ja znam.'] } },
    ],
    reward: { bones: 3000, xp: 4300, item: 'charm_veliki_pas', skillPoint: 2 },
    done: 'Veliki Pas je budan i svijetli nad svim krajevima. Ti si {njegov čuvar|njegova čuvarica}, a priča o tebi pričat će se još dugo.',
  },
];

export const ZV_ITEMS = {
  charm_furud: { id: 'charm_furud', slot: 'charm', rarity: 'legendary', lvl: 37, name: 'Mrvica zvijezde', icon: '🌠', desc: 'Pamet +2, Njuh +2. XP +10%, njuh +10%. Dar samotnjaka Furuda iz priče „Zvijezde Velikog Psa”.', attrs: { pamet: 2, njuh: 2 }, stats: { xp: 1.1, sniff: 1.1 } },
  charm_veliki_pas: { id: 'charm_veliki_pas', slot: 'charm', rarity: 'legendary', lvl: 49, name: 'Srce Velikog Psa', icon: '🌌', desc: 'Pamet +3, Njuh +3. XP +12%, njuh +12%. Palo je s neba čuvaru Velikog Psa, na kraju priče „Zvijezde Velikog Psa”.', attrs: { pamet: 3, njuh: 3 }, stats: { xp: 1.12, sniff: 1.12 } },
};

export const ZV_ACHIEVEMENTS = [
  { id: 'zv_prva', icon: '⭐', name: 'Glasnik neba', desc: 'Vrati prvu zvijezdu Velikog Psa na nebo.' },
  { id: 'zv_cetiri', icon: '🌠', name: 'Veliki Pas ima šape', desc: 'Vrati četiri zvijezde Velikog Psa na nebo.' },
  { id: 'zv_cijeli', icon: '🌌', name: 'Čuvar Velikog Psa', desc: 'Probudi Velikog Psa i dovrši cijelu priču.' },
  { id: 'zv_zajedno', icon: '🤝', name: 'Zajedno sjajimo', desc: 'Riješi zvjezdani zadatak s barem još jednim psom.' },
];

export const ZV_PAMTI = {
  dilj_cuk: [['izb_adhara_strah', 'Zagrmjelo je sinoć. Sjetio sam se što si {rekao|rekla} Adhari i nisam se bojao. Skoro.'], ['izb_adhara_mrak', '„Mrak je zato da se ti vidiš.” Huuu. To sad govorim kao da je moje.']],
  rea: [['izb_aludra_galop', 'Vihor i dalje rže prema nebu. Mislim da vodi u utrci.'], ['izb_aludra_sijeno', 'Sijeno s krova staje opet je nestalo. Ptice, kažu. Ja znam svoje.']],
  luka: [['zv_cijeli', 'Svake večeri mahnem Velikom Psu. Sinoć mi je namignuo.']],
};
