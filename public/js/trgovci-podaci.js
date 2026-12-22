// Trgovci Divljine: po jedan štand u svakom taboru i putujući trgovac koji mijenja mjesto.
// Kupuje se kostima, zamjenom resursa ili žetonima sa zajedničkih događanja. Sve što se nudi piše na
// kartici (nema kutija iznenađenja). Samo podaci i čiste funkcije.
import { TABORI, KRAJ } from './divljina-krajevi.js';
import { RESURSI } from './gradnja-podaci.js';

const TAB = Object.fromEntries(TABORI.map((t) => [t.kraj, t]));

// koliko otprilike vrijedi jedan komad (u kostima). Test čuva da se zamjenama u krug ne može zaraditi.
export const VRIJEDNOST = {
  grancica: 1, travka: 1, kamencic: 1, perce: 2, zir: 1.5, skoljka: 2, slama: 1, bobice: 1.5,
  sjeme: 1.5, sjeme_kukuruz: 4, sjeme_pamuk: 3, sjeme_bundeva: 8, breza: 2, hrast: 3, smola: 3, kamen: 3, kremen: 4,
  glina: 2, pijesak: 2, ruda: 8, kristal: 30, pamuk: 4, mahovina: 3, treset: 2, gljiva: 4,
  mrkva: 5, klip: 4, bundeva: 9, jaje: 6, kolac: 14, daska: 5, uze: 5, platno: 12, cigla: 5, staklo: 6, sipka: 20, zemlja: 1,
};

// Oprema za žetone: nosi je pas koji pomaže drugima. Ne prodaje se za kosti.
export const DOG_ITEMS = {
  hat_slavlje: { id: 'hat_slavlje', slot: 'hat', rarity: 'rare', name: 'Slavljenička kapa', icon: '🎉', desc: 'Šarm +1. XP +6%. Za žetone sa zajedničkih događanja.', attrs: { sarm: 1 }, stats: { xp: 1.06 } },
  vest_vatrogasac: { id: 'vest_vatrogasac', slot: 'vest', rarity: 'rare', name: 'Vatrogasni prsluk', icon: '🧯', desc: 'Izdržljivost +1. Brzina +4%, lavež +10%. Za žetone sa zajedničkih događanja.', attrs: { izdrzljivost: 1 }, stats: { speed: 1.04, bark: 1.1 } },
  boots_ples: { id: 'boots_ples', slot: 'boots', rarity: 'rare', name: 'Plesne čizmice', icon: '💃', desc: 'Spretnost +1. Skok +8%. Za žetone sa zajedničkih događanja.', attrs: { spretnost: 1 }, stats: { jump: 1.08 } },
  collar_druzina: { id: 'collar_druzina', slot: 'collar', rarity: 'epic', name: 'Ogrlica družine', icon: '🤝', desc: 'Šarm +1, Njuh +1. Kosti +8%. Za žetone sa zajedničkih događanja.', attrs: { sarm: 1, njuh: 1 }, stats: { bones: 1.08 } },
  charm_kisa: { id: 'charm_kisa', slot: 'charm', rarity: 'epic', name: 'Privjesak zvjezdane kiše', icon: '🌠', desc: 'Pamet +1. XP +8%, njuh +8%. Za žetone sa zajedničkih događanja.', attrs: { pamet: 1 }, stats: { xp: 1.08, sniff: 1.08 } },
};

// ponuda: v = vrsta (res, treat, item), c = cijena { bones } | { zetoni } | { res: { id: n } }, dan = koliko puta na dan
const kup = (id, n, bones, dan) => ({ v: 'res', id, n, c: { bones }, dan });
const zam = (id, n, res, dan) => ({ v: 'res', id, n, c: { res }, dan });
const jelo = (id, bones) => ({ v: 'treat', id, n: 1, c: { bones }, dan: 3 });
const jeloZa = (id, res) => ({ v: 'treat', id, n: 1, c: { res }, dan: 1 });
const zeton = (id, zetoni) => ({ v: 'item', id, n: 1, c: { zetoni } });
const resZeton = (id, n, zetoni, dan = 3) => ({ v: 'res', id, n, c: { zetoni }, dan });

export const TRGOVCI = {
  snijeg: { name: 'Topli štand', icon: '🧶', boja: 0x5aa0d0, roba: [jelo('medenjak', 38), kup('smola', 2, 18, 5), kup('platno', 1, 36, 3), zam('kamen', 4, { grancica: 20 }, 5), jeloZa('buhtla', { smola: 6, bobice: 8 }), resZeton('platno', 2, 3)] },
  prasuma: { name: 'Travarski štand', icon: '🌿', boja: 0x4f9a4a, roba: [kup('mahovina', 3, 26, 5), kup('hrast', 3, 27, 5), zam('gljiva', 2, { travka: 16 }, 5), zam('smola', 2, { hrast: 4 }, 5), jeloZa('suseno', { mahovina: 6, zir: 8 }), zeton('vest_vatrogasac', 32)] },
  kristal: { name: 'Staklarski štand', icon: '🔮', boja: 0x9a7ae0, roba: [kup('staklo', 2, 36, 4), kup('kristal', 1, 95, 2), zam('staklo', 2, { pijesak: 11 }, 5), zam('kremen', 3, { kamen: 7 }, 5), jelo('zvjezdica', 60), zeton('charm_kisa', 55)] },
  kanjon: { name: 'Kovački štand', icon: '⚒️', boja: 0xd0703a, roba: [kup('kremen', 3, 34, 5), kup('ruda', 2, 46, 4), kup('sipka', 1, 58, 2), zam('ruda', 1, { kremen: 4 }, 4), jelo('suseno', 42), resZeton('sipka', 1, 3)] },
  dine: { name: 'Začinski štand', icon: '🫖', boja: 0xe0a83a, roba: [jelo('buhtla', 42), kup('pijesak', 4, 22, 5), kup('glina', 4, 22, 5), zam('cigla', 2, { glina: 8 }, 5), jeloZa('medenjak', { bobice: 10, slama: 10 }), resZeton('kristal', 1, 9, 1)] },
  more: { name: 'Riblji štand', icon: '🐟', boja: 0x3a8fb8, roba: [jelo('riblja', 38), kup('skoljka', 4, 24, 4), kup('uze', 2, 28, 5), zam('uze', 2, { skoljka: 8 }, 5), jeloZa('riblja', { perce: 6, skoljka: 8 }), zeton('collar_druzina', 48)] },
  cvijet: { name: 'Medeni štand', icon: '🍯', boja: 0xf0b83a, roba: [kup('sjeme', 3, 14, 6), kup('sjeme_kukuruz', 2, 22, 5), kup('sjeme_bundeva', 1, 28, 4), kup('kolac', 1, 40, 3), zam('sjeme_pamuk', 2, { perce: 5 }, 5), zeton('hat_slavlje', 25)] },
  gljive: { name: 'Gljivarski štand', icon: '🍄', boja: 0xd0506a, roba: [kup('gljiva', 2, 24, 5), kup('treset', 4, 22, 5), zam('gljiva', 2, { zir: 10 }, 5), zam('mahovina', 2, { treset: 5 }, 5), jelo('kolacic', 34), zeton('boots_ples', 30)] },
  putujuci: { name: 'Putujuća kola', icon: '🛒', boja: 0xb0508a, roba: [jelo('zvjezdica', 55), kup('jaje', 2, 34, 4), kup('kristal', 1, 90, 1), kup('platno', 1, 34, 3), zam('kremen', 2, { perce: 6 }, 5), resZeton('kolac', 2, 2), resZeton('kristal', 1, 8, 1)] },
};
export const TRG_IDS = Object.keys(TRGOVCI);
export const STANDOVI = TRG_IDS.filter((id) => id !== 'putujuci');

// štand stoji na jugozapadnom rubu tabora i gleda prema vatri; trgovac je iza tezge
const POMAK = { x: -8.5, z: 8 };
export const STAND_RY = Math.atan2(8.5, -8);
export const standNa = (kraj) => ({ x: TAB[kraj].x + POMAK.x, z: TAB[kraj].z + POMAK.z, ry: STAND_RY });
export const izaTezge = (s) => ({ x: s.x - Math.sin(s.ry) * 1.5, z: s.z - Math.cos(s.ry) * 1.5 });

// putujući trgovac: svakih deset minuta je na drugom mjestu, isto za sve igrače
export const STANKE = [
  { x: 3, z: -29, ry: -Math.PI / 2, gdje: 'sjeverno od Vatrišta, uz put' },
  { x: 78, z: -2, ry: Math.PI, gdje: 'na putu prema Kamenom brijegu' },
  { x: -69, z: 8, ry: Math.PI, gdje: 'na putu prema močvarama' },
  { x: -14, z: -86, ry: Math.PI / 2, gdje: 'na rubu Hrastove šume' },
  { x: -8, z: 98, ry: Math.PI, gdje: 'južno od Vatrišta, prema Jezeru Zrcalo' },
];
export const STANKA_MS = 10 * 60 * 1000;
export const stankaNa = (ms) => STANKE[Math.floor(ms / STANKA_MS) % STANKE.length];

// ------------------------------------------------------------------ pravila kupnje
/** Zašto se ne može kupiti ('' ako može). ima = { bones, zetoni, res, danas, imaItem }. */
export function zastoNe(p, ima) {
  if (p.v === 'item' && ima.imaItem) return 'Već imaš';
  if (p.dan && (ima.danas || 0) >= p.dan) return 'Danas rasprodano';
  if (p.c.bones && ima.bones < p.c.bones) return 'Nemaš dovoljno kostiju';
  if (p.c.zetoni && ima.zetoni < p.c.zetoni) return 'Nemaš dovoljno žetona';
  for (const [id, n] of Object.entries(p.c.res || {})) if ((ima.res[id] || 0) < n) return `Fali: ${RESURSI[id].name}`;
  return '';
}
export const kljucPonude = (tko, i) => `${tko}:${i}`;

export function popraviTrgovce(s) {
  const o = s && typeof s === 'object' ? s : {};
  return {
    posjeceno: Array.isArray(o.posjeceno) ? [...new Set(o.posjeceno)].filter((id) => STANDOVI.includes(id)) : [],
    dan: typeof o.dan === 'string' ? o.dan : '',
    kupljeno: o.kupljeno && typeof o.kupljeno === 'object' ? o.kupljeno : {},
  };
}
/** Brojač kupnji za danas; novi dan počinje ispočetka. */
export function danasKupljeno(s, dan) {
  if (s.dan !== dan) {
    s.dan = dan;
    s.kupljeno = {};
  }
  return s.kupljeno;
}

// ------------------------------------------------------------------ trgovci
const izgled = (shirt, pants, skin, hair, extra = {}) => ({ shirt, pants, skin, hair, ...extra });
const LJUDI = {
  snijeg: ['Vunarka Hela', 'plete za ledene šape', '🧶', izgled(0x5aa0d0, 0x3a4a6a, 0xf0c8a8, 0xe8d8a0, { scarf: 0xf2f2f2, hat: 0xd0402a }), ['Smola grije, vuna čuva, a medenjak vraća skok u šape!', 'Danju pletem, a navečer slušam kako Jeti Jura hrče.']],
  prasuma: ['Biljar Lovro', 'zna svaku travku', '🌿', izgled(0x4f7a3a, 0x5a4632, 0xd8a179, 0x4a3420, { hat: 0x6a8a3a }), ['Travke koje ti gaziš, ja mijenjam za gljive. Pametno, zar ne?', 'U prašumi se ne viče. Osim kad gori, tada laj što glasnije!']],
  kristal: ['Staklar Orlando', 'puše staklo od pijeska', '🔮', izgled(0x7a5ac0, 0x2a2a4a, 0xe0b48c, 0x222222, { hat: 0x3a2a6a }), ['Staklo je samo pijesak koji se jako, jako ugrijao.', 'Nakon zvjezdane kiše uvijek imam bolju robu.']],
  kanjon: ['Kovačica Gita', 'kuje usred kanjona', '⚒️', izgled(0x8a4a2a, 0x3a3230, 0xc68a5a, 0x3a1a10, { apron: 0x5a4030 }), ['Kremen iskri, ruda šuti, a ja kucam cijeli dan.', '{Trčao|Trčala} si utrku? Rekord još nitko nije {ukovao|ukovala} u željezo.']],
  dine: ['Začinar Selim', 'mirisi iz dalekih dina', '🫖', izgled(0xe0a83a, 0x7a4a2a, 0xb87a4a, 0x1a1410, { hat: 0xf2ede0 }), ['Pomiriši! Cimet, vanilija i malo pustinjskog vjetra.', 'Glina iz mojih dina pravi najbolju ciglu.']],
  more: ['Ribarica Tonka', 'jutrošnji ulov', '🐟', izgled(0x3a8fb8, 0xf2ede0, 0xe0b494, 0xb0402a, { apron: 0xf7f0e0 }), ['Svježe, svježe! Još malo pa zapliva s tezge.', 'Kad je jezero čisto, i ribe se smiju. Pomozi kad pozovu!']],
  cvijet: ['Vrtlarica Višnja', 'sjeme i med', '🍯', izgled(0xf0b83a, 0x5a8a4a, 0xf0c8a0, 0x8a4a24, { hat: 0xe3c77a }), ['Posadi danas, a jedi za dvadeset minuta. Čarolija? Ne, vrt!', 'Pero za sjeme, sjeme za cvijet. Pošteno.']],
  gljive: ['Gljivar Bartol', 'razlikuje sve klobuke', '🍄', izgled(0xa03a4a, 0x4a3a2a, 0xe8c0a0, 0xc8c4bc, { hat: 0xc8402f }), ['Žir za gljivu! Vjeverice mi zavide na zalihama.', 'Čuješ glazbu s podija? Šape same krenu.']],
};
export const TRGOVAC_NPC = (kraj) => `dv_trg_${kraj}`;
export const TRGOVCI_NPCS = [
  ...STANDOVI.map((kraj) => {
    const [name, role, emoji, look, idle] = LJUDI[kraj];
    const s = standNa(kraj);
    return { id: TRGOVAC_NPC(kraj), name, role, kind: 'human', emoji, ...izaTezge(s), ry: s.ry, region: 'divljina', trgovina: kraj, look, idle };
  }),
  {
    id: 'dv_trg_putujuci', name: 'Putujući trgovac Zvonko', role: 'svakih deset minuta drugdje', kind: 'human', emoji: '🛒',
    ...izaTezge(STANKE[0]), ry: STANKE[0].ry, region: 'divljina', trgovina: 'putujuci', look: izgled(0xb0508a, 0x3a3a5a, 0xe0b48c, 0x6b5a3f, { hat: 0x5a2a4a, scarf: 0xffd23f }),
    idle: ['Danas ovdje, za deset minuta tamo. Kotači me svrbe!', 'Kolač za dva žetona? Samo kod mene, i samo dok ne krenem.'],
  },
];
export const krajStanda = (kraj) => KRAJ[kraj];
