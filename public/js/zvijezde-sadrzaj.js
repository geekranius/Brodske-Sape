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

const M = ZV_MJESTA;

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
    intro: ['Huuu. Dvjesto godina spavam danju. A sad mi nešto svijetli u šumi i ne mogu oka sklopiti.', 'Drhti kad joj priđem. Zvijezda koja se boji mraka, jesi li ikad čuo takvo što?', 'Pitaj Leu i lugara Stanka jesu li je vidjeli. Ali tiho. Huuu.'],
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
];

export const ZV_ITEMS = {
  charm_furud: { id: 'charm_furud', slot: 'charm', rarity: 'legendary', name: 'Mrvica zvijezde', icon: '🌠', desc: 'Pamet +2, Njuh +2. XP +10%, njuh +10%. Dar samotnjaka Furuda iz priče „Zvijezde Velikog Psa”.', attrs: { pamet: 2, njuh: 2 }, stats: { xp: 1.1, sniff: 1.1 } },
};

export const ZV_ACHIEVEMENTS = [
  { id: 'zv_prva', icon: '⭐', name: 'Glasnik neba', desc: 'Vrati prvu zvijezdu Velikog Psa na nebo.' },
  { id: 'zv_cetiri', icon: '🌠', name: 'Veliki Pas ima šape', desc: 'Vrati četiri zvijezde Velikog Psa na nebo.' },
  { id: 'zv_zajedno', icon: '🤝', name: 'Zajedno sjajimo', desc: 'Riješi zvjezdani zadatak s barem još jednim psom.' },
];

export const ZV_PAMTI = {
  dilj_cuk: [['izb_adhara_strah', 'Zagrmjelo je sinoć. Sjetio sam se što si {rekao|rekla} Adhari i nisam se bojao. Skoro.'], ['izb_adhara_mrak', '„Mrak je zato da se ti vidiš.” Huuu. To sad govorim kao da je moje.']],
};
