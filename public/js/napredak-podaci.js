// Napredovanje (v1.23): razine 1–50, zvjezdane razine, moći, staza nagrada, majstorstva i slava.
// Samo podaci i čiste funkcije (bez Three.js i DOM-a), da ih koriste igra, server i testovi.
import { ZAREZ } from './jezik.js';

// ---------------------------------------------------------------- razine
// Pragovi 1–20 su isti kao prije v1.23: nitko ne gubi razinu. 21–50 nastavljaju istu krivulju.
const IMENA_21_50 = [
  'Trkač zore', 'Čuvar Korza', 'Vlasnik Rive', 'Njuh nad njuhovima', 'Vitez Tvrđave',
  'Vođa kolone', 'Glas Posavine', 'Lovac na zvijezde', 'Dunavski putnik', 'Srce čopora',
  'Gospodar Dilja', 'Snježni vođa', 'Vuk s Papuka', 'Čuvar tajni', 'Majstor staza',
  'Kapetan Save', 'Vjetar Slavonije', 'Zlatni njuh', 'Čuvar prijatelja', 'Legenda Poloja',
  'Munja Ramarina', 'Kralj divljine', 'Sjaj Slavonije', 'Zvjezdani tragač', 'Vječni prijatelj',
  'Heroj azila', 'Duh Tvrđave', 'Zaštitnik Broda', 'Besmrtna šapa', 'Vrhovni čuvar Broda',
];
export function dodajRazine(prvih20) {
  const out = prvih20.map((r) => ({ ...r }));
  let xp = out[out.length - 1].xp;
  IMENA_21_50.forEach((name, i) => {
    xp += 2400 + i * 60;
    out.push({ xp, name });
  });
  return out;
}

export function razinaIzXp(LEVELS, xp = 0) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  return i + 1;
}

// Bodovi osobina: 2 po razini do 20., poslije 1 (osobine imaju najviše 20 po komadu).
export const bodoviOsobinaZa = (razina) => (razina < 2 ? 0 : razina <= 20 ? 2 : 1);
export function bodoviOsobina(od, doRazine) {
  let n = 0;
  for (let r = od + 1; r <= doRazine; r++) n += bodoviOsobinaZa(r);
  return n;
}

// ---------------------------------------------------------------- odmor (kao u WoW-u)
// Dok pas ne igra, skuplja odmor. Odmoran pas dobiva 50 % više XP-a dok se zaliha ne potroši.
export const ODMOR = { poSatu: 20, bonus: 0.5, min: 5 };
export const odmorNajvise = (razina) => 200 + razina * 25;
export function skupiOdmor(zaliha, sati, razina) {
  if (!(sati > 0)) return Math.max(0, zaliha || 0);
  const naj = odmorNajvise(razina);
  return Math.round(Math.max(zaliha || 0, Math.min(naj, (zaliha || 0) + sati * ODMOR.poSatu)));
}
// n = osnovni XP; vraća { ukupno, odmor, drustvo }
export const DRUSTVO_BONUS = 0.1;
export function xpSBonusima(n, { zaliha = 0, drustvo = false } = {}) {
  if (n < ODMOR.min) return { ukupno: n, odmor: 0, drustvo: 0 };
  const odmor = Math.min(Math.floor(zaliha), Math.round(n * ODMOR.bonus));
  const dr = drustvo ? Math.round(n * DRUSTVO_BONUS) : 0;
  return { ukupno: n + odmor + dr, odmor, drustvo: dr };
}

// ---------------------------------------------------------------- zvjezdane razine (nakon 50.)
export const ZVIJEZDA_XP = 4000;
export const ZVIJEZDE = [
  { id: 'speed', icon: '🏃', name: 'Zvijezda trka', fx: { speed: 0.005 }, max: 20 },
  { id: 'jump', icon: '🦘', name: 'Zvijezda skoka', fx: { jump: 0.005 }, max: 20 },
  { id: 'swim', icon: '🏊', name: 'Zvijezda Save', fx: { swim: 0.01 }, max: 20 },
  { id: 'sniff', icon: '👃', name: 'Zvijezda njuha', fx: { sniff: 0.01 }, max: 20 },
  { id: 'bones', icon: '🦴', name: 'Zvijezda sreće', fx: { bones: 0.01 }, max: 20 },
  { id: 'pow', icon: '💫', name: 'Zvijezda moći', fx: { pow: 0.01 }, max: 20 },
];
export function zvijezdeIzXp(LEVELS, xp = 0) {
  const vrh = LEVELS[LEVELS.length - 1].xp;
  if (xp < vrh) return { n: 0, pct: 0 };
  const v = (xp - vrh) / ZVIJEZDA_XP;
  return { n: Math.floor(v), pct: v - Math.floor(v) };
}
export const zvijezdePotroseno = (z = {}) => ZVIJEZDE.reduce((a, d) => a + (z[d.id] || 0), 0);
export function zvijezdeFx(z = {}) {
  const fx = {};
  for (const d of ZVIJEZDE) {
    const n = Math.min(d.max, z[d.id] || 0);
    if (n) for (const [k, v] of Object.entries(d.fx)) fx[k] = (fx[k] || 0) + v * n;
  }
  return fx;
}

// ---------------------------------------------------------------- moći
// kret: moć mijenja kretanje, pa je isključena u izazovima, igrama i tamnicama sa zagonetkama.
// r: vrijednosti po rangu (1–3); cd = čekanje u sekundama, t = trajanje, m = doseg u metrima.
export const MOCI = [
  { id: 'juris', grana: 'spretnost', icon: '💨', name: 'Juriš', level: 2, kret: true, desc: 'Nagli zalet naprijed.', r: [{ cd: 9, d: 7 }, { cd: 7, d: 9 }, { cd: 5, d: 11 }] },
  { id: 'gromki', grana: 'snaga', icon: '🗯️', name: 'Gromki lavež', level: 3, desc: 'Lavež koji se čuje puno dalje i plaši sve sjene u krugu.', r: [{ cd: 25, x: 1.8 }, { cd: 20, x: 2.3 }, { cd: 15, x: 3 }] },
  { id: 'orlovski', grana: 'njuh', icon: '🦅', name: 'Orlovski njuh', level: 4, desc: 'Stupovi svjetla pokažu škrinje, kosti, poslastice i rupe s blagom.', r: [{ cd: 60, m: 45, t: 15 }, { cd: 50, m: 70, t: 20 }, { cd: 40, m: 100, t: 30 }] },
  { id: 'vjetar', grana: 'izdrzljivost', icon: '🍃', name: 'Vjetar u šapama', level: 5, kret: true, desc: 'Neko vrijeme brže trčiš i plivaš.', r: [{ cd: 50, t: 10, speed: 0.3, swim: 0.5 }, { cd: 45, t: 13, speed: 0.4, swim: 0.7 }, { cd: 40, t: 16, speed: 0.5, swim: 0.9 }] },
  { id: 'magnet', grana: 'sarm', icon: '🧲', name: 'Zlatni magnet', level: 6, desc: 'Kosti i poslastice dolete k tebi, a neko vrijeme dobivaš više kostiju.', r: [{ cd: 90, m: 14, t: 30, bones: 0.2 }, { cd: 75, m: 20, t: 40, bones: 0.3 }, { cd: 60, m: 28, t: 60, bones: 0.4 }] },
  { id: 'fokus', grana: 'pamet', icon: '🎯', name: 'Fokus', level: 7, desc: 'Više XP-a za sve što napraviš dok traje.', r: [{ cd: 240, t: 45, xp: 0.2 }, { cd: 210, t: 60, xp: 0.3 }, { cd: 180, t: 75, xp: 0.4 }] },
  { id: 'superskok', grana: 'spretnost', icon: '🚀', name: 'Superskok', level: 8, kret: true, desc: 'Skok visok kao kuća. Doskok je uvijek mekan.', r: [{ cd: 20, v: 12 }, { cd: 16, v: 14 }, { cd: 12, v: 16 }] },
  { id: 'vodohod', grana: 'izdrzljivost', icon: '🌊', name: 'Hod po vodi', level: 10, kret: true, desc: 'Trčiš po površini vode kao po travi.', r: [{ cd: 60, t: 8 }, { cd: 50, t: 13 }, { cd: 40, t: 20 }] },
  { id: 'krtica', grana: 'snaga', icon: '🕳️', name: 'Krtica', level: 12, desc: 'U trenu iskopaš više rupa s blagom oko sebe.', r: [{ cd: 120, m: 8, n: 2 }, { cd: 100, m: 14, n: 3 }, { cd: 80, m: 20, n: 5 }] },
  { id: 'sidro', grana: 'pamet', icon: '⚓', name: 'Mirisno sidro', level: 14, kret: true, desc: 'Prvi put ostaviš miris, drugi put se u trenu vratiš na to mjesto.', r: [{ cd: 60, t: 120 }, { cd: 40, t: 240 }, { cd: 20, t: 600 }] },
  { id: 'pjesma', grana: 'sarm', icon: '🎶', name: 'Pjesma čopora', level: 16, kret: true, desc: 'Ti i svi psi u blizini dobivate brzinu i više XP-a.', r: [{ cd: 90, t: 20, m: 25, speed: 0.12, xp: 0.1 }, { cd: 80, t: 25, m: 32, speed: 0.16, xp: 0.15 }, { cd: 70, t: 30, m: 40, speed: 0.2, xp: 0.2 }] },
  { id: 'tragac', grana: 'njuh', icon: '🗝️', name: 'Lovac na blago', level: 18, desc: 'Njuška te vodi do najbliže rupe s blagom, a rijetki nalazi su češći.', r: [{ cd: 120, t: 40, luck: 0.3 }, { cd: 100, t: 55, luck: 0.5 }, { cd: 80, t: 75, luck: 0.8 }] },
];
export const MOC_BY_ID = Object.fromEntries(MOCI.map((m) => [m.id, m]));

// Velika moć (5. mjesto): svaki pas ima svoju. Rang raste sam s razinom.
export const VELIKE = {
  roxy: { id: 'v_vihor', icon: '🌪️', name: 'Vihor s Korza', kret: true, desc: 'Roxy trči brže od vjetra i skače više.', r: [{ cd: 180, t: 12, speed: 0.5, jump: 0.15 }, { cd: 160, t: 15, speed: 0.6, jump: 0.2 }, { cd: 140, t: 20, speed: 0.7, jump: 0.25 }] },
  mo: { id: 'v_nos', icon: '👁️', name: 'Nos koji sve zna', desc: 'Mo pokaže svako blago nadaleko, a rijetki nalazi su češći.', r: [{ cd: 180, t: 40, m: 120, luck: 0.6 }, { cd: 160, t: 55, m: 160, luck: 0.8 }, { cd: 140, t: 75, m: 220, luck: 1 }] },
  koda: { id: 'v_raketa', icon: '☄️', name: 'Skok do zvijezda', kret: true, desc: 'Koda poleti u nebo i neko vrijeme skače puno više.', r: [{ cd: 180, t: 12, v: 18, jump: 0.35 }, { cd: 160, t: 15, v: 20, jump: 0.45 }, { cd: 140, t: 20, v: 22, jump: 0.55 }] },
  rexe: { id: 'v_zov', icon: '🐺', name: 'Zov čopora', kret: true, desc: 'Rexe zavija, a cijeli čopor dobije brzinu, XP i kosti.', r: [{ cd: 180, t: 30, m: 60, speed: 0.2, xp: 0.2, bones: 0.2 }, { cd: 160, t: 40, m: 70, speed: 0.25, xp: 0.25, bones: 0.25 }, { cd: 140, t: 50, m: 80, speed: 0.3, xp: 0.3, bones: 0.3 }] },
  balto: { id: 'v_led', icon: '❄️', name: 'Ledena staza', kret: true, desc: 'Voda se ledi pod Baltovim šapama, a on juri dalje.', r: [{ cd: 180, t: 20, speed: 0.3 }, { cd: 160, t: 30, speed: 0.35 }, { cd: 140, t: 45, speed: 0.4 }] },
  moj: { id: 'v_srce', icon: '💖', name: 'Srce heroja', kret: true, desc: 'Tvoj pas neko vrijeme bude bolji u svemu.', r: [{ cd: 180, t: 20, sve: 0.15 }, { cd: 160, t: 28, sve: 0.2 }, { cd: 140, t: 36, sve: 0.25 }] },
};
export const VELIKA_RAZINE = [25, 35, 45];
export const velikaZa = (dogId) => VELIKE[dogId] || VELIKE.moj;
export const velikaRang = (razina) => VELIKA_RAZINE.filter((r) => razina >= r).length;

// Mjesta za moći na traci: 2 od 2. razine, treće na 8., četvrto na 15., veliko na 25.
export const MJESTA = [2, 2, 8, 15];
export const mjesta = (razina) => MJESTA.filter((r) => razina >= r).length;

// Bodovi moći se ne spremaju: računaju se iz razine, pa ih dobije i pas koji je već napredovao.
export const imaBodMoci = (r) => r >= 2 && (r <= 5 || r % 2 === 0);
export function bodoviMoci(razina) {
  let n = 0;
  for (let r = 2; r <= razina; r++) if (imaBodMoci(r)) n++;
  return n;
}
export const mociPotroseno = (n = {}) => MOCI.reduce((a, m) => a + Math.min(3, n[m.id] || 0), 0);
export const MOCI_NANOVO = 100; // kostiju za novu raspodjelu

export function smijeUciti(n, id, razina) {
  const m = MOC_BY_ID[id];
  if (!m) return 'nema';
  if ((n[id] || 0) >= 3) return 'max';
  if (razina < m.level) return 'razina';
  if (bodoviMoci(razina) - mociPotroseno(n) <= 0) return 'bodovi';
  return '';
}

// Stvarne brojke moći uz bonuse: pow produljuje trajanje i doseg, cdr skraćuje čekanje (najviše 40 %).
export const CDR_MAX = 0.4;
export function mocBrojke(def, rang, { pow = 0, cdr = 0 } = {}) {
  const b = { ...def.r[Math.max(0, Math.min(def.r.length, rang) - 1)] };
  b.cd = Math.round(b.cd * (1 - Math.min(CDR_MAX, Math.max(0, cdr))) * 10) / 10;
  if (b.t) b.t = Math.round(b.t * (1 + pow) * 10) / 10;
  if (b.m) b.m = Math.round(b.m * (1 + pow));
  return b;
}
const POST = { speed: 'brzina', swim: 'plivanje', jump: 'skok', xp: 'XP', bones: 'kosti', luck: 'rijetki nalazi', sve: 'svi statsi' };
export function mocRedci(b) {
  const out = [];
  if (b.d) out.push(`zalet ${b.d} m`);
  if (b.x) out.push(`doseg laveža ×${String(b.x).replace('.', ZAREZ)}`);
  if (b.v) out.push(`visina oko ${Math.round((b.v * b.v) / 38)} m`);
  if (b.m) out.push(`krug ${b.m} m`);
  if (b.n) out.push(`do ${b.n} rupa`);
  for (const [k, n] of Object.entries(POST)) if (b[k]) out.push(`${n} +${Math.round(b[k] * 100)} %`);
  if (b.t) out.push(`traje ${Math.round(b.t)} s`);
  out.push(`čekanje ${Math.round(b.cd)} s`);
  return out;
}

// ---------------------------------------------------------------- tragovi šapa (vide ih svi)
export const TRAGOVI = [
  { level: 10, name: 'Zeleni trag', boje: [0x7ac77d] },
  { level: 20, name: 'Plavi trag', boje: [0x6cc0ff] },
  { level: 30, name: 'Ljubičasti trag', boje: [0xb48cff] },
  { level: 40, name: 'Zlatni trag', boje: [0xffce4a] },
  { level: 50, name: 'Dugin trag', boje: [0xff6f61, 0xffce4a, 0x7ac77d, 0x6cc0ff, 0xb48cff] },
];
export function tragZa(razina) {
  let t = null;
  for (const x of TRAGOVI) if (razina >= x.level) t = x;
  return t;
}

// ---------------------------------------------------------------- staza nagrada
// Svaka razina od 2. ima nagradu koju igrač sam preuzme. Oprema je u content.js (ITEMS).
const POSL = ['kolacic', 'riblja', 'medenjak', 'suseno', 'buhtla'];
const MAT = ['vlakna', 'koza', 'drvo', 'zrnje', 'med', 'metal'];
const DRAG = ['smaragd', 'topaz', 'rubin', 'safir', 'ametist', 'dijamant'];
const RUNA = ['A', 'O', 'M', 'D', 'J', 'K', 'S', 'B'];
const OPREMA = { 15: 'charm_putokaz', 25: 'boots_munja', 35: 'vest_zvjezdani', 45: 'hat_kruna', 50: 'collar_cuvar' };
export function nagradaRazine(r) {
  const n = { kosti: 20 + r * 6 };
  if (OPREMA[r]) n.oprema = OPREMA[r];
  if (r % 10 === 0) n.skill = 1;
  if (r % 5 === 0) {
    n.kosti *= 3;
    n.dragulj = [`${DRAG[(r / 5) % DRAG.length]}_${Math.min(4, 1 + Math.floor(r / 15))}`, 1];
  } else if (r % 4 === 0) n.runa = [RUNA[(r / 4) % RUNA.length], 1];
  else if (r % 2 === 0) n.poslastica = [r > 30 ? 'zvjezdica' : POSL[(r / 2) % POSL.length], 2];
  else n.materijal = [r > 30 ? 'kristal' : MAT[((r - 1) / 2) % MAT.length], r > 30 ? 2 : 3];
  return n;
}
// što se samo od sebe otključa na razini (za čestitku i stazu)
export function otkljucano(r, dogId) {
  const out = [];
  if (bodoviOsobinaZa(r)) out.push({ icon: '🎲', text: `+${bodoviOsobinaZa(r)} ${bodoviOsobinaZa(r) === 1 ? 'bod' : 'boda'} osobina` });
  out.push({ icon: '🌟', text: '+1 bod vještina' });
  if (imaBodMoci(r)) out.push({ icon: '⚡', text: '+1 bod moći' });
  for (const m of MOCI) if (m.level === r) out.push({ icon: m.icon, text: `Nova moć: ${m.name}`, veliko: true });
  if (r === 8) out.push({ icon: '3️⃣', text: 'Treće mjesto za moć', veliko: true });
  if (r === 15) out.push({ icon: '4️⃣', text: 'Četvrto mjesto za moć', veliko: true });
  const v = VELIKA_RAZINE.indexOf(r);
  if (v >= 0) out.push({ icon: velikaZa(dogId).icon, text: `${v ? 'Jača velika moć' : 'Velika moć'}: ${velikaZa(dogId).name}`, veliko: true });
  const t = TRAGOVI.find((x) => x.level === r);
  if (t) out.push({ icon: '🐾', text: `${t.name} iza psa`, veliko: true });
  return out;
}

// ---------------------------------------------------------------- majstorstva
// Pet rangova iz onoga što igrač stvarno radi. Računaju se iz napretka, pa vrijede i unatrag.
const zbroj = (o) => Object.values(o || {}).reduce((a, l) => a + (Array.isArray(l) ? l.length : 0), 0);
export const MAJSTORSTVA = [
  { id: 'questovi', icon: '📜', name: 'Pomagač', opis: 'dovršenih questova', p: [5, 15, 30, 50, 75], n: (p) => Object.values(p.quests || {}).filter((q) => q?.status === 'done').length },
  { id: 'putnik', icon: '🧭', name: 'Putnik', opis: 'posjećenih mjesta', p: [10, 25, 50, 80, 110], n: (p) => (p.visited || []).length },
  { id: 'kopac', icon: '⛏️', name: 'Kopač', opis: 'iskopanih rupa', p: [10, 40, 120, 300, 700], n: (p) => p.stats?.digs || 0 },
  { id: 'trkac', icon: '🏃', name: 'Trkač', opis: 'metara u trku', p: [1000, 8000, 30000, 80000, 200000], n: (p) => Math.floor(p.stats?.sprint || 0) },
  { id: 'preskakac', icon: '🦘', name: 'Preskakač', opis: 'preskočenih ograda', p: [10, 40, 120, 300, 700], n: (p) => p.stats?.vaults || 0 },
  { id: 'glas', icon: '📣', name: 'Glas Broda', opis: 'laveža', p: [25, 100, 300, 800, 2000], n: (p) => p.stats?.barks || 0 },
  { id: 'majstor', icon: '🔨', name: 'Majstor', opis: 'izrađenih stvari', p: [1, 10, 30, 80, 200], n: (p) => p.stats?.crafted || 0 },
  { id: 'dobrota', icon: '💝', name: 'Dobro srce', opis: 'poklona i vraćenih stvari', p: [1, 5, 15, 40, 100], n: (p) => (p.stats?.gifts || 0) + (p.stats?.returned || 0) },
  { id: 'zbirke', icon: '🏺', name: 'Sakupljač', opis: 'dijelova zbirki', p: [3, 8, 13, 18, 24], n: (p) => zbroj(p.collections) },
  { id: 'dnevni', icon: '📅', name: 'Vrijedna šapa', opis: 'dnevnih zadataka', p: [3, 15, 50, 120, 300], n: (p) => p.daily?.total || 0 },
  { id: 'moci', icon: '⚡', name: 'Čarobna šapa', opis: 'iskorištenih moći', p: [10, 60, 250, 700, 1500], n: (p) => p.stats?.moci || 0 },
  { id: 'copor', icon: '🐾', name: 'Dio čopora', opis: 'minuta igre s prijateljima', p: [10, 60, 240, 600, 1500], n: (p) => Math.floor((p.stats?.zajedno || 0) / 60) },
];
export const RANGOVI = [
  { name: 'Bronca', icon: '🥉', color: '#cd8b52', slava: 10, xp: 50, kosti: 40 },
  { name: 'Srebro', icon: '🥈', color: '#c9d2dc', slava: 25, xp: 120, kosti: 80 },
  { name: 'Zlato', icon: '🥇', color: '#ffce4a', slava: 50, xp: 300, kosti: 160 },
  { name: 'Kristal', icon: '💎', color: '#7fd8ff', slava: 100, xp: 600, kosti: 300 },
  { name: 'Legenda', icon: '👑', color: '#ff9d5c', slava: 200, xp: 1200, kosti: 600 },
];
export function majstorstvo(m, p) {
  const n = m.n(p);
  const rang = m.p.filter((x) => n >= x).length;
  return { n, rang, cilj: m.p[rang] ?? null };
}

// ---------------------------------------------------------------- slava (ukupni bodovi) i liga
export const LIGE = [
  { od: 0, name: 'Drvena šapa', icon: '🪵' },
  { od: 200, name: 'Brončana šapa', icon: '🥉' },
  { od: 700, name: 'Srebrna šapa', icon: '🥈' },
  { od: 1500, name: 'Zlatna šapa', icon: '🥇' },
  { od: 2700, name: 'Kristalna šapa', icon: '💎' },
  { od: 4200, name: 'Dijamantna šapa', icon: '💠' },
  { od: 6000, name: 'Legenda Broda', icon: '👑' },
];
export function ligaZa(slava) {
  let i = 0;
  while (i + 1 < LIGE.length && slava >= LIGE[i + 1].od) i++;
  return { ...LIGE[i], i, dalje: LIGE[i + 1] || null };
}
export function slavaDijelovi(p, LEVELS) {
  const q = MAJSTORSTVA[0].n(p) * 10;
  const a = (p.achievements || []).length * 15;
  let m = 0;
  for (const x of MAJSTORSTVA) for (let i = 0; i < majstorstvo(x, p).rang; i++) m += RANGOVI[i].slava;
  const r = razinaIzXp(LEVELS, p.xp || 0) * 10 + zvijezdeIzXp(LEVELS, p.xp || 0).n * 5;
  return { questovi: q, postignuca: a, majstorstva: m, razine: r };
}
export const slava = (p, LEVELS) => Object.values(slavaDijelovi(p, LEVELS)).reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------- spremljeno stanje
// progress.put = { uzeto: [razine], maj: { id: preuzetih rangova }, zv: {id: n}, moci: {id: rang}, traka: [id|null ×4] }
export function popraviPut(put) {
  const o = put && typeof put === 'object' ? put : {};
  o.uzeto = Array.isArray(o.uzeto) ? [...new Set(o.uzeto.filter((r) => Number.isInteger(r) && r >= 2))] : [];
  o.maj = o.maj && typeof o.maj === 'object' ? o.maj : {};
  o.zv = o.zv && typeof o.zv === 'object' ? o.zv : {};
  const m = {};
  for (const [id, n] of Object.entries(o.moci || {})) if (MOC_BY_ID[id] && n > 0) m[id] = Math.min(3, Math.floor(n));
  o.moci = m;
  const t = Array.isArray(o.traka) ? o.traka : [];
  o.traka = [0, 1, 2, 3].map((i) => (m[t[i]] && t.indexOf(t[i]) === i ? t[i] : null));
  return o;
}
// što čeka da se preuzme
export function zaPreuzeti(p, LEVELS) {
  const put = p.put || {};
  const raz = [];
  for (let r = 2; r <= razinaIzXp(LEVELS, p.xp || 0); r++) if (!(put.uzeto || []).includes(r)) raz.push(r);
  const maj = [];
  for (const m of MAJSTORSTVA) {
    const { rang } = majstorstvo(m, p);
    for (let i = put.maj?.[m.id] || 0; i < rang; i++) maj.push([m.id, i]);
  }
  return { raz, maj, n: raz.length + maj.length };
}
