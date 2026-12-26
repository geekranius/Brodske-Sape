// Razmak: likovi, škrinje, kosti, poslastice, životinje i ciljevi questova ne smiju stajati
// u zgradama i ogradama, ispod krošnji ni jedni na drugima. Sve takve stvari s fiksnim mjestom
// popisane su ovdje, na jednom mjestu. Isti popis koristi:
//   - test `tests/preklapanja.test.mjs` (gradi sve svjetove i pada na svako preklapanje),
//   - igra na ulasku (`razmakni`): ako nešto ipak završi u prepreci, pomakne ga na najbliže
//     slobodno mjesto i javi u konzoli,
//   - kopanje i izgubljene stvari (`zauzetaMjesta`), da se ne stvore na nečemu od ovoga.
import { blockedAt } from './physics.js';
import {
  ALL_NPCS, ALL_QUESTS, BONES, POLOJ_BONES, RAMARIN_BONES, VINOGORJE_BONES, CHESTS, RAMARIN_CHESTS,
  TREAT_SPAWNS, RAMARIN_TREAT_SPAWNS, RAMARIN_HORSES, RAMARIN_GOATS, VINOGORJE_CHICKENS, TRAINING, SPORTS_FIELD,
  FAST_TRAVEL, SPAWN, POLOJ_SPAWN, RAMARIN_SPAWN, VINOGORJE_SPAWN, KATAKOMBE_SPAWN, LABIRINT_SPAWN, TRAVEL,
  LOZNICA_SPAWN, MARSONIJA_SPAWN, JELAS_SPAWN, LOZNICA_ENTRANCE, MARSONIJA_ENTRANCE, JELAS_ENTRANCE,
  DILJ_BONES, DILJ_SPAWN, PAPUK_BONES, PAPUK_SPAWN, LEDENA_SPAWN, LEDENA_ENTRANCE, DVT_SPAWNS, DV_SPAWN, SK_SPAWN,
  PREDVORJE_SPAWN, POHOD_ULAZ, GJ_SPAWN, GJ_BONES, ST_SPAWN, ST_BONES, BS_SPAWN, BS_BONES, ZG_SPAWN,
} from './content.js';
import { DUBOKE } from './dungeoni.js';
import { TAJNE } from './tajne-sadrzaj.js';
import { PLOCA_BROD, PLOCA_ZAHVALA } from './gradska-podaci.js';
import { IGRE } from './igrice-sadrzaj.js';
import { ZABAVA } from './zabava-sadrzaj.js';
import { rupe, hrpe } from './zabava-logika.js';

// polumjer lika u tlocrtu (koliko mjesta zauzima) i visina oznake !/?/★ iznad njega
export const NPC_R = { human: 0.45, cat: 0.3, parrot: 0.3, rabbit: 0.3, horse: 1.1, owl: 0.3, dog: 0.4, biker: 0.6, basna: 0.6 };
export const MARKER_Y = { human: 2.55, cat: 1.55, parrot: 2.5, rabbit: 1.65, horse: 3.3, owl: 2.2, dog: 1.5, biker: 2.5, basna: 2.4 };
export const markerYOf = (npc) => npc.markerY || MARKER_Y[npc.kind] || 2.3;

// najmanji slobodan prostor između dviju stvari (rub do ruba)
export const RAZMAK = 0.3;

const stepRegion = (q, s) => s.region || q.region || 'brod';

/**
 * Sve stvari s fiksnim mjestom u svijetu.
 * soft = točka kroz koju se prolazi (cilj „dođi do”, trag šapica) — ne smije biti u zidu,
 * ali smije biti blizu drugih stvari.
 */
export function staticEntities() {
  const out = [];
  const add = (region, kind, id, ref, r, extra = {}) => {
    const e = { region, kind, id, r, y: 0, soft: false, ...extra, ref };
    Object.defineProperty(e, 'x', { get: () => (Array.isArray(ref) ? ref[0] : ref.x), set: (v) => { if (Array.isArray(ref)) ref[0] = v; else ref.x = v; }, enumerable: true });
    Object.defineProperty(e, 'z', { get: () => (Array.isArray(ref) ? ref[1] : ref.z), set: (v) => { if (Array.isArray(ref)) ref[1] = v; else ref.z = v; }, enumerable: true });
    out.push(e);
  };
  for (const n of ALL_NPCS) add(n.region || 'brod', 'lik', n.id, n, NPC_R[n.kind] || 0.45, { y: n.y || 0, npc: n });
  for (const [region, list] of [['brod', BONES], ['poloj', POLOJ_BONES], ['ramarin', RAMARIN_BONES], ['vinogorje', VINOGORJE_BONES], ['dilj', DILJ_BONES], ['papuk', PAPUK_BONES], ['gajna', GJ_BONES], ['stribor', ST_BONES], ['basne', BS_BONES]]) {
    list.forEach((p, i) => add(region, 'kost', `${region}:${i}`, p, 0.3));
  }
  for (const c of [...CHESTS, ...RAMARIN_CHESTS]) add(c.region, 'škrinja', c.id, c, 0.55);
  [...TREAT_SPAWNS, ...RAMARIN_TREAT_SPAWNS].forEach((t, i) => add(t.region, 'poslastica', `${t.region}:${i}`, t, 0.25));
  for (const h of RAMARIN_HORSES) add('ramarin', 'konj', h.id, h, 1.1);
  for (const g of RAMARIN_GOATS) add('ramarin', 'koza', g.id, g, 0.45);
  for (const k of VINOGORJE_CHICKENS) add('vinogorje', 'kokoš', k.id, k, 0.25);
  TRAINING.hoops.forEach((h, i) => add(TRAINING.region, 'obruč', `trening:${i}`, h, 0.8));
  SPORTS_FIELD.hoops.forEach((h, i) => add('poloj', 'obruč', `arena:${i}`, h, 0.8));
  // mjesta dolaska (početak, brzo putovanje, brod): pas se ne smije pojaviti na liku ili škrinji
  const spawns = { brod: SPAWN, poloj: POLOJ_SPAWN, ramarin: RAMARIN_SPAWN, vinogorje: VINOGORJE_SPAWN, katakombe: KATAKOMBE_SPAWN, labirint: LABIRINT_SPAWN, loznica: LOZNICA_SPAWN, marsonija: MARSONIJA_SPAWN, jelas: JELAS_SPAWN, ledena: LEDENA_SPAWN, ...DVT_SPAWNS, dilj: DILJ_SPAWN, papuk: PAPUK_SPAWN, divljina: DV_SPAWN, sklonista: SK_SPAWN, predvorje: PREDVORJE_SPAWN, gajna: GJ_SPAWN, stribor: ST_SPAWN, basne: BS_SPAWN, zagreb: ZG_SPAWN };
  for (const [region, sp] of Object.entries(spawns)) add(region, 'dolazak', `početak:${region}`, sp, 0.42);
  // izlaz iz tamnice: pas se pojavi ispred ulaza
  for (const [id, e] of Object.entries({ loznica: LOZNICA_ENTRANCE, marsonija: MARSONIJA_ENTRANCE, jelas: JELAS_ENTRANCE, ledena: LEDENA_ENTRANCE, predvorja: POHOD_ULAZ, ...Object.fromEntries(Object.values(DUBOKE).map((D) => [D.id, D.ulaz])) })) add(e.region, 'dolazak', `izlaz iz ${id}`, e.out, 0.42);
  // skrivene tajne (glasine): mjesto kopanja ne smije biti pod likom, stablom ili u zidu
  for (const t of TAJNE) add(t.region, 'tajna', t.id, t, 0.6);
  // mini-igre: startne zastavice, skrivena djeca, kovanice, obruči, lopoči i panjevi
  for (const [id, g] of Object.entries(IGRE)) {
    add(g.region, 'igra', `${id}:start`, g.start, id === 'kovanice' ? 1.45 : 0.4);
    (g.djeca || []).forEach((p, i) => add(g.region, 'lik', `${id}:dijete${i}`, p, 0.35));
    (g.skrovista || []).forEach((p, i) => add(g.region, 'lik', `${id}:skroviste${i}`, p, 0.35));
    (g.rasporedi || []).forEach((l, k) => l.t.forEach(([x, z], i) => add(g.region, 'igra', `${id}:raspored${k}.${i}`, { x, z }, 0.4, { soft: true })));
    (g.kovanice || []).forEach((p, i) => add(g.region, 'igra', `${id}:kovanica${i}`, p, 0.4, { soft: true }));
    (g.staze || []).forEach((l, k) => l.t.forEach(([x, z], i) => add(g.region, 'igra', `${id}:staza${k}.${i}`, { x, z }, 1.5, { soft: true })));
    (g.obruci || []).forEach((p, i) => add(g.region, 'igra', `${id}:obruc${i}`, p, 1.5, { soft: true }));
    (g.lopoci || []).forEach((p, i) => add(g.region, 'igra', `${id}:lopoc${i}`, p, 0.9));
    (g.panjevi || []).forEach((p, i) => add(g.region, 'igra', `${id}:panj${i}`, p, p.r, { soft: true }));
  }
  // mini igre na otvorenom: početne ploče, kaca, krtičnjaci i hrpe; igralište kao mekana točka u sredini
  for (const [id, g] of Object.entries(ZABAVA)) {
    add(g.region, 'igra', `${id}:start`, g.start, 0.9);
    // cijelo igralište mora biti bez prepreka (nogomet je pravokutan: dva kruga)
    const polja = g.l ? [-1, 1].map((s) => ({ x: g.c.x, z: g.c.z + s * (g.l - g.w) / 2 })) : id === 'pecanje' ? [] : [g.c];
    polja.forEach((p, i) => add(g.region, 'igra', `${id}:polje${i}`, p, g.w ? g.w / 2 : g.r, { soft: true }));
    if (g.kaca) add(g.region, 'igra', `${id}:kaca`, { x: g.kaca.x, z: g.kaca.z - 1.5 }, 0.4);
    if (id === 'krtice') rupe(g).forEach((p, i) => add(g.region, 'igra', `${id}:rupa${i}`, p, 0.9));
    if (id === 'rukavice') hrpe(g).forEach((p, i) => add(g.region, 'igra', `${id}:hrpa${i}`, p, 0.7));
  }
  add('brod', 'dolazak', 'ploca_dogadanja', { x: PLOCA_BROD.x - 1.6, z: PLOCA_BROD.z + 1.6 }, 0.42); // mjesto s kojeg se čita ploča
  add('brod', 'ploca', 'ploca_zahvala', PLOCA_ZAHVALA, 1.4); // mjesto ostaje slobodno i dok ploče nema
  for (const f of FAST_TRAVEL) add(f.region, 'dolazak', `putovanje:${f.id}`, f, 0.42);
  for (const [from, t] of Object.entries(TRAVEL)) add(from, 'dolazak', `brod za ${t.region}`, t, 0.42); // mjesto ukrcaja u regiji `from`
  for (const q of ALL_QUESTS) {
    q.steps.forEach((s, si) => {
      const region = stepRegion(q, s);
      const id = `${q.id}#${si}`;
      for (const key of ['spots', 'targets', 'plates', 'bells']) {
        (s[key] || []).forEach((p, i) => add(region, `cilj (${s.type})`, `${id}.${i}`, p, key === 'targets' ? 0.8 : 0.6));
      }
      if (s.type === 'reach' || s.type === 'coopCenter' || s.type === 'zvijezda') add(region, `cilj (${s.type})`, id, s, 0.5, { soft: true });
      if (s.type === 'dostava') {
        add(region, 'paket', `${id}:od`, s.od, 0.6);
        add(region, 'cilj (dostava)', `${id}:do`, s.do, 0.5, { soft: true });
      }
      (s.points || []).forEach((p, i) => add(region, 'trag', `${id}.${i}`, p, 0.4, { soft: true }));
    });
  }
  return out;
}

/** Stoji li stvar u prepreci (zgrada, ograda, stablo)? Na prepreku s ravnim vrhom smije stati (y). */
export function uPrepreci(world, e) {
  // visina stopala: tlo (rampa, vrh vidikovca) + vlastiti y (mačka na klupi)
  const footY = Math.max(0, world.groundHeight?.(e.x, e.z) || 0) + (e.y || 0);
  const c = blockedAt(world.kolideriOko?.(e.x, e.z) || world.colliders || [], e.x, e.z, e.r, footY);
  if (!c) return null;
  // cilj „dođi do” smije biti na vrhu nečega na što se pas može popeti (vidikovac)
  if (e.soft && c.top) return null;
  return c;
}

/** Parovi stvari u istoj regiji koje su jedna na drugoj. */
export function preblizu(entities) {
  const out = [];
  const hard = entities.filter((e) => !e.soft);
  for (let i = 0; i < hard.length; i++) {
    for (let j = i + 1; j < hard.length; j++) {
      const a = hard[i];
      const b = hard[j];
      if (a.region !== b.region) continue;
      if (a.kind === 'dolazak' && b.kind === 'dolazak') continue; // dva načina dolaska na isto mjesto su u redu
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      if (d < a.r + b.r + RAZMAK) out.push({ a, b, d });
    }
  }
  return out;
}

/** Najbliže slobodno mjesto (spirala oko x, z) za stvar polumjera r. */
export function slobodnoMjesto(world, x, z, r, zauzeto = [], footY = 0) {
  const b = world.bounds;
  const ok = (px, pz) => {
    if (b && !(px > b.minX + 1 && px < b.maxX - 1 && pz > b.minZ + 1 && pz < b.maxZ - 1)) return false;
    if (blockedAt(world.kolideriOko?.(px, pz) || world.colliders || [], px, pz, r + RAZMAK, footY)) return false;
    if (world.isWater?.(px, pz)) return false;
    for (const o of zauzeto) if (Math.hypot(o.x - px, o.z - pz) < o.r + r + RAZMAK) return false;
    return true;
  };
  if (ok(x, z)) return { x, z };
  for (let d = 0.5; d <= 12; d += 0.5) {
    const n = Math.max(8, Math.round(d * 8));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const px = Math.round((x + Math.cos(a) * d) * 10) / 10;
      const pz = Math.round((z + Math.sin(a) * d) * 10) / 10;
      if (ok(px, pz)) return { x: px, z: pz };
    }
  }
  return null;
}

/**
 * Sigurnosna mreža na ulasku u igru: što god stoji u prepreci (npr. zgrada dodana kasnije
 * preko starog lika) pomakne se na najbliže slobodno mjesto. Podaci se mijenjaju na mjestu,
 * pa quest, karta, njuška i oznake vide isto novo mjesto. Vraća popis pomaka.
 */
let razmaknuto = null;
export function razmakni(worlds) {
  if (razmaknuto) return razmaknuto;
  razmaknuto = [];
  const all = staticEntities();
  for (const e of all) {
    const w = worlds[e.region];
    if (!w || !uPrepreci(w, e)) continue;
    const ostali = all.filter((o) => o !== e && o.region === e.region && !o.soft);
    const p = slobodnoMjesto(w, e.x, e.z, e.r, ostali, e.y || 0);
    if (!p) continue;
    razmaknuto.push({ kind: e.kind, id: e.id, region: e.region, from: { x: e.x, z: e.z }, to: p });
    e.x = p.x;
    e.z = p.z;
  }
  if (razmaknuto.length && typeof console !== 'undefined') {
    console.warn('[razmak] pomaknuto iz prepreka (popravi u content.js):', razmaknuto);
  }
  return razmaknuto;
}

/**
 * Za nasumično raslinje (stabla, vrbe): je li (x, z) preblizu nečemu s popisa?
 * Krošnja ne smije prekriti lik, škrinju, kost ni cilj questa.
 */
const poRegiji = new Map();
export function blizuStvari(region, x, z, r = 3.5) {
  if (!poRegiji.has(region)) poRegiji.set(region, staticEntities().filter((e) => e.region === region));
  for (const e of poRegiji.get(region)) if (Math.hypot(e.x - x, e.z - z) < r + e.r) return true;
  return false;
}

/** Mjesta koja kopanje i izgubljene stvari moraju izbjeći u regiji: [{x, z, r}]. */
export function zauzetaMjesta(region, extra = 1.2) {
  return staticEntities()
    .filter((e) => e.region === region)
    .map((e) => ({ x: e.x, z: e.z, r: e.r + extra }));
}
