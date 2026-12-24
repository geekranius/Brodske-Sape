// Duboke tamnice: lik, questovi, postignuća, zone i brzo putovanje. Pravila su u dungeoni.js.
// Ne uvozi content.js (content.js uvozi ovo).
import { DUBOKE, DUBOKE_IDS } from './dungeoni.js';

const PRVA = DUBOKE.led.ulaz;
/** Kamo vodi strelica: u domet [E]. Mjesto dolaska (out) je dalje od ulaza. */
const predUlazom = (u) => ({ x: u.x + (u.out.x - u.x) * 0.6, z: u.z + (u.out.z - u.z) * 0.6 });
const DV = Object.values(DUBOKE).filter((D) => D.ulaz.region === 'divljina');

const ZANIMLJIVO = {
  led: 'Ledenjak je rijeka od leda: teče, ali tako sporo da to okom ne možeš vidjeti.',
  gljive: 'Gljive i korijenje drveća povezani su tankim nitima. Kroz njih stabla dijele hranu i poruke.',
  vrt: 'Mrkva je korijen, a krumpir je zadebljala stabljika koja raste pod zemljom.',
  kristal: 'Kristali rastu sloj po sloj, a neki su stariji od dinosaura.',
  palaca: 'Pijesak čuva stare gradove jer u suhom tlu stvari propadaju jako sporo.',
};
export const DUB_ZONE = DV.map((D) => ({
  id: `dub_${D.id}`, ulaz: true, name: `Ulaz: ${D.ime}`, color: `#${D.boja.toString(16).padStart(6, '0')}`, fact: ZANIMLJIVO[D.id],
  rect: [D.ulaz.x - 9, D.ulaz.z - 9, D.ulaz.x + 9, D.ulaz.z + 9],
}));
export const DUB_FAST_TRAVEL = DV.map((D) => ({ skupina: 'Ulazi u tamnice', id: `dub_${D.id}`, region: 'divljina', zone: `dub_${D.id}`, name: D.ime, icon: D.icon, ...D.ulaz.out }));

/** Najbliža duboka tamnica koju pas još nije prošao, a dorastao joj je; one za barem dva psa dolaze zadnje (za strelicu questa). */
export function sljedecaDuboka(progress, razina = 1, region = '', pos = null) {
  const gotove = progress.pohodi?.dub || {};
  const d = (D) => (D.ulaz.region === region && pos ? Math.hypot(D.ulaz.x - pos.x, D.ulaz.z - pos.z) : 5000 + D.od);
  const D = DUBOKE_IDS.map((id) => DUBOKE[id]).filter((x) => !gotove[x.id]).sort((a, b) => (a.od > razina) - (b.od > razina) || a.min - b.min || d(a) - d(b))[0];
  return D ? { region: D.ulaz.region, ...predUlazom(D.ulaz) } : null;
}

export const DUB_NPCS = [
  {
    id: 'dv_nera', name: 'Špiljarka Nera', role: 'istražuje duboke tamnice', kind: 'human', emoji: '🪢',
    x: 45.6, z: -241.6, ry: -0.3, region: 'divljina', quest: 'dub_prvi',
    look: { shirt: 0xc8553a, pants: 0x2f3b4a, skin: 0xe2b48c, hair: 0x5a2f1c, hat: 0xffc23a, scarf: 0x2f8f8a },
    idle: [
      'Na odmorištu se put spremi. Možeš izaći i nastaviti u iduća 24 sata.',
      'Kad naiđeš na prepreku, baci kocku. Pas prave klase ima mnogo veće izglede.',
      'Relikvije su samo u škrinjama bosova. Nigdje drugdje ih nećeš naći.',
      'Otimači se boje laveža. Priđi blizu i zalaj!',
      'U Zatrpanu palaču i Dvorac oluje pušta se samo ekipa. Nemaš s kim? Unajmi psa pomoćnika.',
    ],
    intro: [
      'Pst! Čuješ li? Ispod nas je cijeli dvorac od leda. Ja sam Nera i istražujem duboke tamnice.',
      'Duge su, imaju tri dijela i svaki put izgledaju drukčije. Između dijelova je odmorište s vatrom i škrinjom.',
      'Na kraju čeka bos. Nije zao, samo predugo nema s kim igrati. Tko ga razveseli, dobije relikviju!',
      'Možeš ući {sam|sama}, s prijateljima ili s unajmljenim psom. Ideš li?',
    ],
    thanks: ['Vidimo se dolje! Ponesi svjetiljku i dobru volju.'],
    busy: ['Ulaz je odmah pokraj mene. Zapneš li, odmori se uz vatru i nastavi poslije.'],
    lockedLines: ['Ovdje je duboko i mračno. Vrati se na razini 6, pa idemo dolje.'],
  },
];

const korak = (o) => ({ type: 'flag', cilj: 'duboka', region: 'divljina', ...predUlazom(PRVA), ...o });
export const DUB_QUESTS = [
  {
    id: 'dub_prvi', region: 'divljina', title: 'Duboko ispod Divljine', giver: 'dv_nera', coop: true, soloOk: true, require: { level: 6 },
    text: 'Nera je našla ulaz u dugu tamnicu koja se svaki put složi drukčije. Prođi sva tri dijela i razveseli bosa na kraju.',
    steps: [
      korak({ title: 'Uđi u duboku tamnicu', flag: 'dub_usao', how: 'Jedan ulaz je pokraj Nere, a strelica vodi do najbližeg. Pritisni [E], pa odaberi „Uđi sam” ili povedi psa pomoćnika.' }),
      korak({ title: 'Razveseli bosa na kraju', flag: 'dub_prvi', how: 'Tri dijela, dva odmorišta i bos. Na odmorištu se put spremi, pa možeš nastaviti poslije.' }),
      { type: 'talk', title: 'Javi se Neri', npc: 'dv_nera' },
    ],
    reward: { bones: 260, xp: 360, skillPoint: 1 },
    thanks: ['{Izašao|Izašla} si, i to s relikvijom! Moja karta napokon ima prvu kvačicu.'],
    done: 'Prva duboka tamnica je na Nerinoj karti, a relikvija je tvoja!',
  },
  {
    id: 'dub_kocka', region: 'divljina', title: 'Pravi pas za posao', giver: 'dv_nera', coop: true, soloOk: true, require: { quest: 'dub_prvi' },
    intro: ['Jesi li na odmorištu {vidio|vidjela} zatvorenu škrinju? Do nje se dolazi samo vještinom.', 'Baci se kocka, a tvoje osobine, klasa i prijatelji joj dodaju bodove. Probaj!'],
    text: 'Na svakom odmorištu je jedna prepreka. Netko mora gurati, netko njuškati, a netko lijepo pitati. Svladaj jednu.',
    steps: [
      korak({ title: 'Uspij u provjeri vještine', flag: 'dub_provjera', how: 'Na odmorištu stani na ljubičastu ploču i pritisni [E]. Ne uspije li, probaj na sljedećem. Pomaže prava klasa, a i svaki pas uz tebe.' }),
      { type: 'talk', title: 'Javi se Neri', npc: 'dv_nera' },
    ],
    reward: { bones: 200, xp: 300 },
    thanks: ['Čujem da si {otvorio|otvorila} škrinju do koje ja nisam mogla. Svaka čast!'],
    done: 'Kocka te voli! Ili je to ipak bila vještina.',
  },
  {
    id: 'dub_tri', region: 'divljina', title: 'Tri različita bosa', giver: 'dv_nera', coop: true, soloOk: true, require: { quest: 'dub_kocka' },
    intro: ['Ima ih sedam, a svaki bos čuva svoje relikvije.', 'Pet ulaza je u Divljini, jedan je u Tvrđavi, a jedan na Dilju. Nađi barem tri.'],
    text: 'Prođi tri različite duboke tamnice. Svaka ima svog bosa i svoje relikvije.',
    steps: [
      korak({ title: 'Prođi tri različite duboke tamnice', flag: 'dub_tri', how: 'Strelica vodi do najbliže tamnice koju još nisi {prošao|prošla}. Ulazi su i na karti (T).' }),
      { type: 'talk', title: 'Javi se Neri', npc: 'dv_nera' },
    ],
    reward: { bones: 600, xp: 800, skillPoint: 1 },
    thanks: ['Tri bosa! Kažu da se u tamnicama sada čuje smijeh.'],
    done: 'Tri bosa se opet smiju. Nera već crta put do ostalih.',
  },
  {
    id: 'dub_svi', region: 'divljina', title: 'Sedam nasmijanih bosova', giver: 'dv_nera', coop: true, soloOk: true, require: { quest: 'dub_tri', level: 24 },
    intro: ['Ostali su najdublji ulazi. Zatrpana palača i Dvorac oluje puštaju samo ekipu.', 'Povedi prijatelja ili psa pomoćnika koji zna ono što ti ne znaš.'],
    text: 'Razveseli svih sedam bosova dubokih tamnica. Za dvije trebaju barem dva psa.',
    steps: [
      korak({ title: 'Prođi svih sedam dubokih tamnica', flag: 'dub_svi', how: 'Strelica vodi do sljedeće. U Zatrpanu palaču i Dvorac oluje ne može se {sam|sama}: pozovi prijatelja ili unajmi psa. Dvorac oluje pušta pse od 30. razine.' }),
      { type: 'talk', title: 'Javi se Neri', npc: 'dv_nera' },
    ],
    reward: { bones: 1500, xp: 2000, skillPoint: 2 },
    thanks: ['Sedam tamnica, sedam nasmijanih bosova! O tebi ću napisati knjigu.'],
    done: 'Svih sedam bosova maše repom. Dublje od toga ne ide nitko!',
  },
];

export const DUB_ACHIEVEMENTS = [
  { id: 'dub_prvi', icon: '🕯️', name: 'Do samog dna', desc: 'Prođi jednu duboku tamnicu.' },
  { id: 'dub_sam', icon: '🐕', name: 'Vuk samotnjak', desc: 'Prođi duboku tamnicu bez ikoga uz sebe.' },
  { id: 'dub_kocka', icon: '🎲', name: 'Dvadesetica!', desc: 'Baci 20 na provjeri vještine.' },
  { id: 'dub_relikvija', icon: '🏺', name: 'Čuvar relikvija', desc: 'Nađi relikviju u škrinji bosa.' },
  { id: 'dub_svi', icon: '👑', name: 'Sedam bosova', desc: 'Razveseli svih sedam bosova dubokih tamnica.' },
];
