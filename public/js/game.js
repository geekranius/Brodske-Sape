// Glavna logika igre.
import * as THREE from 'three';
import {
  DOG_BY_ID, NPC_BY_ID, ALL_NPCS, ALL_QUESTS, QUEST_BY_ID, ACHIEVEMENTS, ZONES, POLOJ_ZONES, RAMARIN_ZONES,
  BONES, POLOJ_BONES, RAMARIN_BONES, LEVELS, SPAWN, POLOJ_SPAWN, RAMARIN_SPAWN,
  ITEMS, EQUIP_SLOTS, TREATS, SKILLS, BAG, TRAINING, SHOP, ATTRS, ATTR_BY_ID, ATTR_RULES, CHESTS, RAMARIN_CHESTS, TREAT_SPAWNS, RAMARIN_TREAT_SPAWNS,
  RAMARIN_HORSES, RAMARIN_GOATS, RAMARIN_GOAT_PEN, SPORTS, SPORTS_FIELD, TRAVEL,
  FAST_TRAVEL, REGION_INFO, DAILY_TASKS, DAILY, MRVICA_DOG, BUNDAS_DOG,
  VINOGORJE_ZONES, VINOGORJE_BONES, VINOGORJE_SPAWN, VINOGORJE_CHICKENS, VINOGORJE_PEN,
  KATAKOMBE_ZONES, KATAKOMBE_SPAWN, LABIRINT_ZONES, LABIRINT_SPAWN,
  LOZNICA_ZONES, LOZNICA_SPAWN, MARSONIJA_ZONES, MARSONIJA_SPAWN, JELAS_ZONES, JELAS_SPAWN, TAMNICE_FLAGS,
  DILJ_ZONES, DILJ_SPAWN, DILJ_BONES,
  PAPUK_ZONES, PAPUK_SPAWN, PAPUK_BONES, LEDENA_ZONES, LEDENA_SPAWN, DVT_ZONES, DVT_SPAWNS, TAMNICE_IDS,
  DV_ZONES, DV_SPAWN, SK_ZONES, SK_SPAWN, GJ_ZONES, GJ_SPAWN, GJ_BONES, BS_ZONES, BS_SPAWN, BS_BONES, ZG_ZONES, ZG_SPAWN, ST_ZONES, ST_SPAWN, ST_BONES,
  PREDVORJE_ZONES, PREDVORJE_SPAWN, POHOD_ZONES, POHOD_SPAWN,
} from './content.js';
import {
  createDog, createNPC, makeMarker, createBone,
  createSpotMarker, createBeacon, createShadow, makeNameTag,
  createChest, createTreat, createHoop,
  createGoat, createBiker, createDuck, createHorse, createPawTrail, createRaceFlag, createChicken, createBirdFlock,
} from './models.js';
import { FRAZE } from './javno.js';
import { zabranjeno, ZABRANA_LINK, ZABRANA_PSOVKA } from './filter.js';
import { Effects } from './effects.js';
import { STEP_UP, DOG_HEAD, BEZ_ZEMLJE } from './physics.js';
import { shareMaterials } from './optimize.js';
import { MOJ_ID, mojPasDef, ZADANI_IZGLED } from './mojpas.js';
import { GolfGame } from './golf.js';
import { Exploration } from './explore.js';
import { Flock } from './flock.js';
import { Ambient } from './ambient.js';
import { Oborine } from './oborine.js';
import { ZvukSvijeta } from './zvuk-svijeta.js';
import { Dungeon } from './dungeon.js';
import { Challenges } from './challenges.js';
import { NavGrid, samplePath } from './pathfind.js';
import { stvoriPredmet } from './predmeti.js';
import { Maze } from './maze.js';
import { Tamnice } from './tamnica.js';
import { TAMNICE_SPECS } from './razine.js';
import { Divljina } from './divljina.js';
import { zadaciZaDan } from './dnevni.js';
import { Tajne } from './tajne.js';
import { Igrice } from './igrice.js';
import { Zabava } from './zabava.js';
import { Zima } from './zima.js';
import { Daskanje } from './daskanje.js';
import { Radionica } from './radionica.js';
import { Koraci } from './koraci.js';
import { Zvijezde } from './zvijezde.js';
import { Trznice } from './trznice.js';
import { Gradnja } from './gradnja.js';
import { Hrana } from './hrana.js';
import { Cuda } from './cuda.js';
import { DOGADANJA } from './dogadanja-podaci.js';
import { Dogadanja } from './dogadanja.js';
import { Trgovci } from './trgovci.js';
import { Bozic, bozicnoRuho } from './bozic.js';
import { jeBozic } from './bozic-podaci.js';
import { Zagreb } from './zagreb-igra.js';
import { Docek } from './docek.js';
import { Novosti } from './novosti.js';
import { Vlak } from './vlak.js';
import { Letenje } from './letenje.js';
import { Istrazivanje } from './divljina-istrazivanje.js';
import { sljedeciTabor } from './divljina-krajevi.js';
import { sljedecaIgra } from './zabava-logika.js';
import { Sklonista } from './sklonista.js';
import { Krajevi } from './krajevi.js';
import { KN_UKUPNO } from './knjiga-sadrzaj.js';
import { Igraci, mjestoDolaska } from './igraci.js';
import { Razmjena } from './razmjena.js';
import { CoporIgraca } from './copor.js';
import { Pohod } from './pohod.js';
import { POMOCNICI, pasPomocnik } from './pomocnici.js';
import { Sportovi } from './sport.js';
import { UputeIgre } from './upute.js';
import { IzlazIgre } from './izlaz-igre.js';
import { klikJeSkok } from './igra-tipke.js';
import { Moci } from './moci.js';
import { Energija, najvisaEnergija } from './energija.js';
import { Napredak } from './napredak.js';
import { Ukrasi } from './ukrasi.js';
import { obuciPsa } from './ukrasi-modeli.js';
import { Guzva } from './guzva.js';
import { izgledPsa, nosiIzTeksta, popraviUkrase } from './ukrasi-podaci.js';
import { bodoviOsobina, bodoviOsobinaZa, popraviPut, xpSBonusima, zvijezdeFx, zvijezdeIzXp, ZVIJEZDA_XP } from './napredak-podaci.js';
import { BrojacVremena } from './vrijeme.js';
import { PCT_STATS } from './fx.js';
import { WATER_TIME } from './water.js';
import { POKRET_BY_ID, TIPKE_POKRETA } from './pokreti.js';
import { Pokreti } from './pokretiui.js';
import { stepText, stepHow, keyText, meetsRequire, stoFali } from './ui.js';
import { cuvar } from './sigurno.js';
import { spojiCovjeka, oslobodi } from './spoji.js';
import { oslobodiKraj } from './memorija.js';
import { Trenuci } from './trenuci.js';
import { udioZaDanas, napomenaUdjela, rastSRazinom, kostiZaKost, nagradaTreninga, POPUST_NAJVISE } from './nagrade.js';
import { sljedecaTamnica, daljeUTamnici } from './tamnice-divljine-podaci.js';
import { ucinakRazine } from './oprema-logika.js';
import { sljedecaDuboka } from './dungeoni-sadrzaj.js';
import { prijedlozi } from './vodic.js';
import { ciljevi, sljedeceVeliko, CILJEVI_OD } from './ciljevi.js';
import { Oprema } from './oprema.js';
import { OSNOVE, jeNaden, izgledOpreme, citajIzgled } from './oprema-podaci.js';
import { hodPoPalici, pratiKamera } from './kretanje.js';
import { razmakni, markerYOf } from './razmak.js';
import { izvorno } from './jezik.js';
import { UVIJEK_DOSTUPNI } from './karta-raspored.js';
import { naMomJeziku } from './poruke.js';

const INTERACT_NPC = 3.8;
const INTERACT_SPOT = 2.7;
const INTERACT_CHEST = 2.9;
const PICKUP_BONE = 1.9;
const PICKUP_TREAT = 1.8;
const BASE_BARK = 11;
const REGIONS = ['brod', 'poloj', 'ramarin', 'vinogorje', 'katakombe', 'labirint', 'loznica', 'marsonija', 'jelas', 'ledena', ...Object.keys(DVT_ZONES), 'dilj', 'papuk', 'divljina', 'sklonista', 'predvorje', 'pohod', 'gajna', 'stribor', 'basne', 'zagreb'];
// tipke koje se drže; sve ostale rade jednom po pritisku
const KRETANJE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);
const SPAWNS = { brod: SPAWN, poloj: POLOJ_SPAWN, ramarin: RAMARIN_SPAWN, vinogorje: VINOGORJE_SPAWN, katakombe: KATAKOMBE_SPAWN, labirint: LABIRINT_SPAWN, loznica: LOZNICA_SPAWN, marsonija: MARSONIJA_SPAWN, jelas: JELAS_SPAWN, ledena: LEDENA_SPAWN, ...DVT_SPAWNS, dilj: DILJ_SPAWN, papuk: PAPUK_SPAWN, divljina: DV_SPAWN, sklonista: SK_SPAWN, predvorje: PREDVORJE_SPAWN, pohod: POHOD_SPAWN, gajna: GJ_SPAWN, stribor: ST_SPAWN, basne: BS_SPAWN, zagreb: ZG_SPAWN };
const ZONES_BY_REGION = { brod: ZONES, poloj: POLOJ_ZONES, ramarin: RAMARIN_ZONES, vinogorje: VINOGORJE_ZONES, katakombe: KATAKOMBE_ZONES, labirint: LABIRINT_ZONES, loznica: LOZNICA_ZONES, marsonija: MARSONIJA_ZONES, jelas: JELAS_ZONES, ledena: LEDENA_ZONES, ...DVT_ZONES, dilj: DILJ_ZONES, papuk: PAPUK_ZONES, divljina: DV_ZONES, sklonista: SK_ZONES, predvorje: PREDVORJE_ZONES, pohod: POHOD_ZONES, gajna: GJ_ZONES, stribor: ST_ZONES, basne: BS_ZONES, zagreb: ZG_ZONES };
const REGION_NAMES = { brod: 'Brod', poloj: 'Poloj', ramarin: 'Ramarin', vinogorje: 'Vinogorje', katakombe: 'Katakombe', labirint: 'Kukuruzni labirint', loznica: 'Stara ložionica', marsonija: 'Rimska Marsonija', jelas: 'Ribnjaci Jelas', ledena: 'Ledena špilja', ...Object.fromEntries(Object.keys(DVT_ZONES).map((id) => [id, REGION_INFO[id].name])), dilj: 'Dilj gora', papuk: 'Papuk', divljina: 'Divljina', sklonista: 'Dolina skloništa', predvorje: 'Predvorje čopora', pohod: 'Pohod čopora', gajna: 'Gajna', stribor: 'Šuma Striborova', basne: 'Dolina basni', zagreb: 'Zagreb' };
const FAST_TRAVEL_COOLDOWN = 4;
const SULJANJE_BRZINA = 1.6; // m/s

function defaultProgress() {
  return {
    bones: 0,
    xp: 0,
    quests: {},
    achievements: [],
    pickedBones: [],
    visited: [],
    stats: { barks: 0, sprint: 0, metPlayers: [], treats: 0, trainingRuns: 0, sportWins: 0 },
    inventory: { equipment: [], treats: {}, spare: {}, pieces: {}, mats: {}, gems: {}, runes: {} },
    equipped: {},
    itemMods: {},
    tree: { n: [] },
    zanat: { xp: 0, n: [] },
    bagUpgrades: 0,
    buffs: [],
    skills: {},
    skillPoints: 0,
    attrPoints: 0,
    attrs: {},
    flags: {},
    chests: [],
    pickedTreats: [],
    lastTraining: 0,
    sports: {},
    sportCooldowns: {},
    lastPos: null,
    selectedQuest: null,
    daily: null,
    petOff: false,
    digs: {},
    collections: {},
    collectionsDone: [],
    lost: null,
  };
}

// Questovi po liku koji ih daje: glavna priča prva (ALL_QUESTS počinje pričom), zatim redom.
const QUESTS_BY_GIVER = {};
for (const q of ALL_QUESTS) (QUESTS_BY_GIVER[q.giver] = QUESTS_BY_GIVER[q.giver] || []).push(q);

// Lik s kojim se razgovara u koraku (ili null).
function stepNpcId(q, step) {
  if (!step) return null;
  if (step.type === 'talk' || step.type === 'izbor' || step.type === 'donesi') return step.npc || q.giver;
  if (step.type === 'riddle' || step.type === 'memory' || step.type === 'sports') return q.giver;
  return null;
}

// Regija u kojoj se odvija korak — priča prelazi iz Broda na Poloj i Ramarin i natrag.
// smjer svijeta riječima (−z je sjever, +x istok)
const COMPASS = ['sjeverno', 'sjeveroistočno', 'istočno', 'jugoistočno', 'južno', 'jugozapadno', 'zapadno', 'sjeverozapadno'];
export function compassWord(dx, dz) {
  const a = Math.atan2(dx, -dz); // 0 = sjever, π/2 = istok
  return COMPASS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
}

export function stepRegion(q, step) {
  if (!step) return q.region || 'brod';
  if (step.region) return step.region;
  // „raspitaj se kod više likova”: regija tih likova (priča se vraća u Brod)
  if (step.type === 'talkMany' && Array.isArray(step.targets) && typeof step.targets[0] === 'string') {
    const t = NPC_BY_ID[step.targets[0]];
    if (t) return t.region || 'brod';
  }
  const n = NPC_BY_ID[stepNpcId(q, step)];
  if (n) return n.region || 'brod';
  return q.region || 'brod';
}

const DAILY_BY_ID = Object.fromEntries(DAILY_TASKS.map((d) => [d.id, d]));

function localDay(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const pickDaily = (day) => zadaciZaDan(day, DAILY_TASKS.map((d) => d.id), DAILY.count);

// Pas koji prati igrača (štene Mrvica): lokalno ili kod drugih igrača.
class Follower {
  constructor(scene, def, opts = {}) {
    this.mesh = createDog(def, opts);
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.ry = 0;
    this.moving = false;
    this.running = false;
  }
  place(x, z, y = 0) {
    this.mesh.position.set(x, y, z);
  }
  // ide točno na zadano mjesto (pomoćni pas u co-op izazovima)
  moveTo(dt, tx, tz, world, faceRy = null) {
    const m = this.mesh.position;
    const d = Math.hypot(tx - m.x, tz - m.z);
    if (d > 45) m.set(tx, world.groundHeight(tx, tz), tz);
    // vlasnik je zamišljen točno na cilju, bez pomaka u stranu
    const ry = faceRy ?? this.ry;
    this.update(dt, { x: tx + Math.sin(ry + 0.55) * 1.5, y: m.y, z: tz + Math.cos(ry + 0.55) * 1.5 }, world, ry);
  }
  update(dt, owner, world, ownerRy, pose = null) {
    const m = this.mesh.position;
    // cilj: malo iza i sa strane vlasnika
    const tx = owner.x - Math.sin(ownerRy + 0.55) * 1.5;
    const tz = owner.z - Math.cos(ownerRy + 0.55) * 1.5;
    const dx = tx - m.x;
    const dz = tz - m.z;
    const d = Math.hypot(dx, dz);
    if (d > 22) {
      m.set(tx, owner.y, tz);
      return;
    }
    this.moving = d > 0.35;
    this.running = d > 3;
    if (this.moving) {
      const sp = Math.min(d * 3.2, this.running ? 9.5 : 4.2) * dt;
      const nx = m.x + (dx / d) * sp;
      const nz = m.z + (dz / d) * sp;
      if (!world.isBlocked(nx, nz, 0.25, m.y)) {
        m.x = nx;
        m.z = nz;
      } else if (!world.isBlocked(nx, m.z, 0.25, m.y)) m.x = nx;
      else if (!world.isBlocked(m.x, nz, 0.25, m.y)) m.z = nz;
      this.ry = lerpAngle(this.ry, Math.atan2(dx, dz), dt * 10);
    } else {
      this.ry = lerpAngle(this.ry, ownerRy, dt * 3);
    }
    const ground = Math.max(world.groundHeight(m.x, m.z), world.supportAt ? world.supportAt(m.x, m.z, 0.25, m.y + 0.35) : -Infinity);
    const swim = world.isWater(m.x, m.z) && ground <= 0.2;
    const size = (this.mesh.userData.size || 1) * this.mesh.scale.x;
    const surf = swim ? (world.waterSurfaceAt ? world.waterSurfaceAt(m.x, m.z) : -0.5) : 0;
    m.y += ((swim ? surf - 0.5 * size : ground) - m.y) * Math.min(1, dt * (swim ? 5 : 12));
    this.mesh.rotation.y = this.ry;
    this.mesh.userData.update(dt, { moving: this.moving, running: this.running && !swim, swimming: swim, pose: this.moving ? null : pose, wag: 1.4, zivo: true });
  }
}

// lik psa drugog igrača; „Moj pas” je svakome drukčiji
function remoteDef(p, moj) {
  if (p.bot && POMOCNICI[p.bot]) return pasPomocnik(p.bot);
  if (p.dogId !== MOJ_ID) return DOG_BY_ID[p.dogId] || DOG_BY_ID.roxy;
  return mojPasDef(moj || ZADANI_IZGLED, { stats: DOG_BY_ID.moj.stats, attrs: DOG_BY_ID.moj.attrs });
}

// „spreman” / „spremna” prema spolu psa
function spreman(dogId) {
  return DOG_BY_ID[dogId]?.sex === 'ženka' ? 'spremna' : 'spreman';
}

function lerpAngle(a, b, t) {
  let d = (b - a + Math.PI) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  d -= Math.PI;
  return a + d * Math.min(1, t);
}

// rub iskopane rupe je oštar: pogled do kamere provjeri se na svakih 4 % puta
const GUSTO = Array.from({ length: 24 }, (_, k) => (k + 1) / 25);

// krug uz natpis već piše „E”; ime tipke u zagradi treba samo na dodir, kontroleru i kad je tipka promijenjena
const tipkaUZagradi = () => (keyText('[E]') === 'E' ? '' : ` <span style="opacity:.55">(${keyText('[E]')})</span>`);

/** Dijelovi koji se gase kad igrač izlazi iz igre. */
const DIJELOVI_IGRE = [
  'dungeon', 'maze', 'tamnice', 'divljina', 'tajne', 'igrice', 'zabava', 'zima', 'daska', 'gradnja', 'cuda',
  'dogadanja', 'sportovi', 'upute', 'izlazIgre', 'trgovci', 'bozic', 'zagreb', 'docek', 'novosti', 'vlak', 'letenje', 'sklonista',
  'krajevi', 'trznice', 'igraci', 'razmjena', 'copori', 'pokreti', 'pohod', 'moci', 'izdrzljivost', 'trenuci',
  'put', 'ukrasi', 'challenges',
];

export class Game {
  constructor({ scene, camera, canvas, world, worlds, ui, audio, net, dogId, playerName, progress, spawnPoint, selfId, players, rewards = [], linked = false, cloudBase = '', javno = false }) {
    this.scene = scene;
    // sve što igra doda u scenu ili u grupe svjetova (pas, likovi, kosti, poslastice…) mora otići
    // s njom, inače nakon ponovnog ulaska u igru ostane stara kopija: pas „duh”, dvostruki zec,
    // poslastice koje se ne mogu pokupiti
    this.sceneBase = new Set();
    scene.traverse((o) => this.sceneBase.add(o));
    this.camera = camera;
    this.canvas = canvas;
    this.world = world;
    this.ui = ui;
    ui.dogFem = DOG_BY_ID[dogId]?.sex === 'ženka'; // „{došao|došla}” u tekstovima
    this.audio = audio;
    this.net = net;
    this.cloudBase = cloudBase; // adresa Workera (popis skloništa) kad igrač nema račun
    this.dogId = dogId;
    this.playerName = playerName;
    this.mojiPsi = new Map(); // id igrača → opis njegovog „Mog psa”
    this.selfId = selfId;
    this.effects = new Effects(scene);
    this.time = 0;
    this.spawnedAt = 0;
    this.lastFastTravel = -99;
    this.linked = !!linked;
    this.started = true;
    this.disposed = false;

    this.worlds = worlds || { brod: world };
    this.region = 'brod';
    this.world = this.worlds.brod || world;

    const def = defaultProgress();
    const hadSkillPoints = !!(progress && Object.prototype.hasOwnProperty.call(progress, 'skillPoints'));
    this.progress = { ...def, ...(progress || {}) };
    this.progress.stats = { ...def.stats, ...((progress && progress.stats) || {}) };
    // „Moj pas”: izgled s kojim je igrač ušao čuva se i u napretku (na računu)
    if (dogId === MOJ_ID && DOG_BY_ID.moj.izgled) this.progress.mojPas = DOG_BY_ID.moj.izgled;
    this.progress.visited = this.progress.visited || [];
    this.progress.achievements = this.progress.achievements || [];
    this.progress.quests = this.progress.quests || {};
    this.progress.inventory = { equipment: [], treats: {}, ...(this.progress.inventory || {}) };
    this.progress.inventory.equipment = this.progress.inventory.equipment || [];
    this.progress.inventory.treats = this.progress.inventory.treats || {};
    this.progress.equipped = this.progress.equipped || {};
    this.progress.buffs = (this.progress.buffs || []).filter((b) => b && b.until > Date.now());
    this.progress.skills = this.progress.skills || {};
    this.progress.flags = this.progress.flags || {};
    this.progress.chests = this.progress.chests || [];
    this.progress.pickedTreats = this.progress.pickedTreats || [];
    this.progress.bagUpgrades = this.progress.bagUpgrades || 0;
    this.progress.skillPoints = this.progress.skillPoints || 0;
    this.progress.pickedBones = (this.progress.pickedBones || []).map((v) => (typeof v === 'number' ? `brod:${v}` : v));
    this.progress.sports = this.progress.sports || {};
    this.progress.sportCooldowns = this.progress.sportCooldowns || {};
    this.progress.digs = this.progress.digs || {};
    this.progress.collections = this.progress.collections || {};
    this.progress.collectionsDone = this.progress.collectionsDone || [];
    for (const id of Object.keys(this.progress.quests)) {
      const st = this.progress.quests[id];
      st.collected = st.collected || {};
      st.talked = st.talked || [];
    }
    if (this.progress.quests.brodska_noc?.status === 'done') this.progress.flags.ship = true;

    if (!hadSkillPoints) {
      // stariji spremljeni napredak: dodijeli bodove za već dosegnute razine
      this.progress.skillPoints = Math.max(0, this.levelInfo.level - 1);
    }
    // osobine (v1.5): stari pas dobije bodove za sve razine koje je već prošao
    if (!progress || !Object.prototype.hasOwnProperty.call(progress, 'attrPoints')) {
      this.progress.attrPoints = bodoviOsobina(1, this.levelInfo.level);
    }
    this.progress.attrs = this.progress.attrs || {};
    // v1.11: više razina → bodovi za razine iznad stare najviše (10) koje pas već ima
    if (!progress || !Object.prototype.hasOwnProperty.call(progress, 'levelsSeen')) this.progress.levelsSeen = Math.min(this.levelInfo.level, 10);
    // v1.23: razina 1–50, moći, staza nagrada i majstorstva
    this.progress.put = popraviPut(this.progress.put);
    if (this.levelInfo.level > this.progress.levelsSeen) {
      const gained = this.levelInfo.level - this.progress.levelsSeen;
      this.progress.skillPoints = (this.progress.skillPoints || 0) + gained;
      this.progress.attrPoints = (this.progress.attrPoints || 0) + bodoviOsobina(this.progress.levelsSeen, this.levelInfo.level);
      this.progress.levelsSeen = this.levelInfo.level;
    }
    // radionica, ukrasi opreme, stablo vještina i stablo zanata (v1.11)
    this.zanat = new Radionica(this);
    // razine i rijetkosti opreme, plijen i kovačnica
    this.oprema = new Oprema(this);

    for (const [rid, w] of Object.entries(this.worlds)) {
      if (w?.root) w.root.visible = rid === 'brod';
    }
    this.worlds.brod?.setShipVisible?.(!!this.progress.flags.ship);
    this.skyRig = this.worlds.brod?.skyRig || null;
    this._kamCilj = new THREE.Vector3();
    this.applyFog();
    this.ambient = new Ambient(this);
    this.oborine = new Oborine(this);
    // zvukovi svijeta, govor likova i glazba po regiji i trenutku
    this.zvuk = new ZvukSvijeta(this);
    this.ui.onDialogueLine = (npc, text, o) => this.zvuk.govori(npc, text, o);
    this.ui.onDialogueClose = () => {
      this.zvuk.utisajGovor();
      this.sugovornik = null;
    };
    const badge = document.getElementById('dogBadge');
    if (badge) {
      badge.style.cursor = 'pointer';
      badge.title = 'Lik psa: osobine i statsi (C)';
      badge.onclick = () => this.openCharacter();
    }

    // ---- lokalni igrač
    const sp = spawnPoint || SPAWN;
    this.pos = new THREE.Vector3(sp.x, world.groundHeight(sp.x, sp.z), sp.z);
    this.vel = new THREE.Vector3();
    this.vy = 0;
    this.ry = sp.ry ?? Math.PI;
    this.grounded = true;
    this.swimming = false;
    this.yaw = 0;
    this.pitch = 0.26;
    this.dist = 7.4;
    this.keys = new Set();
    this.suljanje = false; // vrlo spori hod za precizno kretanje (labirinti, tamnice, zagonetke)
    this.mouseDown = false;
    this.lastMouse = null;
    this.sniff = null;
    this.sprintDist = this.progress.stats.sprint || 0;
    this.barkTimer = 0;
    this.dustTimer = 0;
    this.anim = 'idle';
    this.everLocked = false;

    this.dog = createDog(dogId, { name: (dogId === MOJ_ID && DOG_BY_ID.moj.izgled?.udomljen ? '❤️ ' : '') + playerName, accent: DOG_BY_ID[dogId].accent });
    if (this.dog.userData.tag) this.dog.userData.tag.visible = false;
    this.obuci();
    this.dog.position.copy(this.pos);
    this.dog.rotation.y = this.ry;
    scene.add(this.dog);
    this.trenuci = new Trenuci(this); // izgled moći, nagrada, koraka i doskoka

    // ---- ostali igrači
    this.remotes = new Map();
    this.guzva = new Guzva();
    this.serverPlayers = [];
    for (const p of players || []) this.addRemote(p);

    // ---- razmak: ništa ne smije stajati u zgradi, ogradi ili stablu (test to provjerava;
    // ovo je sigurnosna mreža ako se svijet promijeni, a podaci ne)
    if (worlds) razmakni(this.worlds);

    // ---- NPC-ovi (sve regije, vidljiva samo aktivna)
    if (jeBozic()) ALL_NPCS.forEach(bozicnoRuho);
    this.npcs = ALL_NPCS.map((npc) => {
      const region = npc.region || 'brod';
      const mesh = createNPC(npc);
      scene.add(mesh);
      // brdovita regija (Dilj): lik stoji na tlu, a ne na visini 0
      const hw = this.worlds?.[region];
      const groundY = hw?.hilly ? hw.groundHeight(npc.x, npc.z) : 0;
      mesh.position.y += groundY;
      const markerY = markerYOf(npc) + (npc.y || 0) + groundY;
      const sprites = {};
      const wrap = new THREE.Group();
      wrap.position.set(npc.x, markerY, npc.z);
      for (const kind of ['!', '?', '★', '!s']) {
        const s = makeMarker(kind === '!s' ? '!' : kind, kind === '★' ? '#7ac77d' : kind === '!s' ? '#5fb8ff' : '#f2a541');
        s.visible = false;
        wrap.add(s);
        sprites[kind] = s;
      }
      scene.add(wrap);
      const visible = region === this.region && this.npcVisible(npc);
      mesh.visible = visible;
      wrap.visible = visible;
      return { npc, mesh, wrap, sprites, markerKind: null, baseY: markerY, region };
    });

    // ---- kosti u obje regije
    this.bones = [];
    for (const [region, list] of [['brod', BONES], ['poloj', POLOJ_BONES], ['ramarin', RAMARIN_BONES], ['vinogorje', VINOGORJE_BONES], ['dilj', DILJ_BONES], ['papuk', PAPUK_BONES], ['gajna', GJ_BONES], ['stribor', ST_BONES], ['basne', BS_BONES]]) {
      const w = this.worlds[region] || this.world;
      list.forEach(([x, z], i) => {
        const key = `${region}:${i}`;
        const taken = this.progress.pickedBones.includes(key);
        let mesh = null;
        if (!taken) {
          mesh = createBone();
          mesh.position.set(x, w.groundHeight(x, z) + 0.42, z);
          mesh.visible = region === this.region;
          scene.add(mesh);
        }
        this.bones.push({ x, z, i, key, region, taken, mesh });
      });
    }

    // ---- škrinje
    this.chests = [...CHESTS, ...RAMARIN_CHESTS].map((c) => {
      const w = this.worlds[c.region] || this.world;
      const mesh = createChest();
      mesh.position.set(c.x, w.groundHeight(c.x, c.z) + 0.02, c.z);
      scene.add(mesh);
      const opened = this.progress.chests.includes(c.id);
      mesh.visible = !opened && c.region === this.region;
      return { ...c, mesh, opened };
    });

    // ---- poslastice u svijetu
    this.treatPicks = [...TREAT_SPAWNS, ...RAMARIN_TREAT_SPAWNS].map((t, i) => {
      const key = `${t.region}:${i}`;
      const taken = this.progress.pickedTreats.includes(key);
      const w = this.worlds[t.region] || this.world;
      let mesh = null;
      if (!taken) {
        mesh = createTreat(t.treat);
        mesh.position.set(t.x, w.groundHeight(t.x, t.z) + 0.25, t.z);
        mesh.visible = t.region === this.region;
        scene.add(mesh);
      }
      return { ...t, i, key, taken, mesh };
    });

    // ---- trening obruči
    this.hoopGroup = new THREE.Group();
    this.hoopGroup.visible = false;
    scene.add(this.hoopGroup);
    this.hoopMeshes = TRAINING.hoops.map((h, i) => {
      const m = createHoop(i);
      m.position.set(h.x, 0, h.z);
      this.hoopGroup.add(m);
      return m;
    });
    this.training = null;
    this.lastTrainingMsg = 0;

    // ---- konji i koze na Ramarinu
    this.horses = RAMARIN_HORSES.map((h) => {
      const mesh = createHorse({ ...h, kind: 'horse' });
      mesh.position.set(h.x, 0, h.z);
      mesh.rotation.y = h.ry || 0;
      mesh.visible = false;
      scene.add(mesh);
      return { ...h, mesh, mounted: false };
    });
    // Ivine koze na Ramarinu: isto stado kao kokoši, korak questa je tipa 'herd'
    this.goatFlock = new Flock(this, {
      id: 'koze', region: 'ramarin', questId: 'koze', stepType: 'herd', animals: RAMARIN_GOATS, pen: RAMARIN_GOAT_PEN, gateKey: 'goatGate',
      create: (a) => createGoat(a.look), speed: 3.6, icon: '🐐', outsideLabel: 'koza', nameInLabel: true,
      makeTag: (a) => makeNameTag(`🐐 ${a.name}`, '#ffce7a'), tagY: 1.45,
      inText: (a, n, total) => `${n}/${total} koze u toru. ${total - n === 1 ? 'Još jedna!' : `Još ${total - n}.`}`,
      doneTitle: 'Sve koze su u toru!', doneText: 'Vrati se Ivi po nagradu.', achievement: 'kozar',
    });
    this.goats = this.goatFlock.animals;
    this.mounted = null;
    this.activity = null;
    this.convoy = null;
    // dodatni sustavi: svaki daje svoje radnje na E i retke u trackeru
    this.interactionProviders = [];
    this.trackerProviders = [];
    this.golf = new GolfGame(this);
    this.interactionProviders.push(() => this.golf.interactions());
    this.trackerProviders.push(() => this.golf.trackerItem());
    // kokoši u Vinogorju: tjeraju se u kokošinjac kroz vrata
    this.chickens = new Flock(this, {
      id: 'kokosi', region: 'vinogorje', questId: 'kokosi', animals: VINOGORJE_CHICKENS, pen: VINOGORJE_PEN, gateKey: 'coopGate',
      create: (a) => createChicken({ color: a.color }), speed: 3.4, icon: '🐔', outsideLabel: 'kokoš izvan dvorišta',
      doneTitle: 'Sve kokoši su u kokošinjcu!', doneText: 'Dragica će biti presretna. Sad nanjuši jaja.', achievement: 'kokosar',
    });
    // kopanje, njuškanje i izgubljene stvari
    this.digging = null;
    this.explore = new Exploration(this);
    this.interactionProviders.push(() => this.explore.interactions());
    this.trackerProviders.push(() => this.explore.trackerItem());
    this.sportGroup = new THREE.Group();
    this.sportGroup.visible = false;
    scene.add(this.sportGroup);
    this.convoyGroup = new THREE.Group();
    this.convoyGroup.visible = false;
    scene.add(this.convoyGroup);

    // ---- isti materijali se dijele (manje posla za grafičku)
    shareMaterials([
      ...this.npcs.map((e) => e.mesh),
      ...this.bones.filter((b) => b.mesh).map((b) => b.mesh),
      ...this.chests.map((c) => c.mesh).filter(Boolean),
      ...this.treatPicks.filter((t) => t.mesh).map((t) => t.mesh),
    ]);

    // ---- ostalo
    this.lastLocalBark = null;
    this.lastRemoteBark = null;
    this.coopTimer = 0;
    this.coopMsgTimer = 0;
    this.revealUntil = 0;
    this.lastBuffHud = 0;
    this.ui.setBuffs([]);

    // ---- quest vizuali
    this.objectiveGroups = [];
    this.objectives = [];
    this.koraci = new Koraci(this); // koraci izbor, donesi i dostava
    this.interactionProviders.push(() => this.koraci.interactions());
    this.trackerProviders.push(() => this.koraci.trackerItem());
    this.refreshQuestVisuals();

    // ---- HUD
    this.updateHud(true);
    this.updateOnline();
    this.updateTracker();
    this.refreshNpcMarkers();
    this.ui.setZone(world.zoneAt(this.pos.x, this.pos.z).name);
    this.checkZone(true);
    this.bindEvents();
    this.ui.onTrackerSelect = (id) => this.selectQuest(id);
    this.ui.onQuestDetail = (id) => this.openQuestDetail(id);
    this.ui.onPrijedlozi = () => this.prijedlozi();
    this.ui.onCiljevi = () => (this.levelInfo.level < CILJEVI_OD ? null : { popis: this.ciljevi(), veliko: sljedeceVeliko(this.progress.xp || 0, this.dogId) });
    this.ui.onVodi = (id) => this.vodiMe(id);
    this.ui.onTrackerSort = () => this.updateTracker();
    this.ui.onQuestDetailAction = (id, act) => {
      if (act === 'follow') {
        this.selectQuest(id);
        this.refreshQuestDetail();
      } else if (act === 'map') {
        this.selectQuest(id, true);
        this.ui.closeModal('questDetailModal');
        this.openMap(true);
      } else if (act === 'sniff') {
        this.selectQuest(id, true);
        this.ui.closeModal('questDetailModal');
        this.doSniff?.();
      }
    };
    this.ui.onQuestSelect = (id) => {
      this.selectQuest(id);
      this.ui.renderQuests(this.progress);
    };
    this.ui.onMapClick = () => this.openMap();

    // nastavi tamo gdje je igrač stao
    const zadnjiPut = this.progress.lastPos?.at || 0;
    const restored = this.restoreLastPosition();
    this.ensureSelectedQuest();
    const isNew = !progress || !progress.xp;
    if (restored) {
      const zone = this.world.zoneAt(this.pos.x, this.pos.z).name;
      this.ui.toast({ icon: '🐾', title: `Bok opet, ${playerName}!`, text: `${DOG_BY_ID[dogId].name} nastavlja gdje ste stali: ${zone} (${REGION_INFO[this.region]?.short}).` });
    } else {
      const sn = this.storyNextGiver();
      const kamo = sn && sn.giver ? `${sn.giver.name} te čeka${sn.zone ? ` (${sn.zone})` : ''}.` : 'Priđi liku s oznakom ! i pritisni E.';
      this.ui.toast({ icon: '🐾', title: `Bok, ${playerName}!`, text: `${DOG_BY_ID[dogId].name} je ${spreman(dogId)}. ${kamo} ${this.isTouch() ? 'Dodirni 👃' : 'Pritisni F'} i njuška će te odvesti.`, ms: 11000 });
    }
    // na mobitelu je chat uzak i reže tekst, a isto već piše u pozdravu
    if (!this.isTouch()) this.ui.addChat({ sys: true, text: `Dobrodošli u Brodske šape. Ti si ${playerName}, a s tobom je ${DOG_BY_ID[dogId].name}.` });
    if (isNew) {
      // na mobitelu je chat uzak i reže upute, pa novi igrač kretanje dobije kao obavijest
      if (this.isTouch()) this.ui.toast({ icon: '🕹️', title: 'Kako se krećeš', text: 'Lijevim palcem vodiš psa, prstom po ekranu okrećeš kameru.', ms: 9000 });
      else this.ui.addChat({ sys: true, text: 'Kamera: miš ili strelice. Esc oslobađa miš. F = trag do cilja. H = pomoć.' });
    } else if (!this.isTouch()) {
      this.ui.addChat({ sys: true, text: 'T = karta i brzo putovanje · R = odaberi quest · F = trag do odabranog questa.' });
    }
    this.updateTracker();
    this.netHandlers = [];
    const on = (type, fn) => {
      this.net.on(type, fn);
      this.netHandlers.push([type, fn]);
    };
    on('state', (m) => this.onServerState(m));
    on('peer_join', (m) => this.onPeerJoin(m));
    on('peer_leave', (m) => this.onPeerLeave(m));
    on('chat', (m) => this.ui.addChat(m.fraza && FRAZE[m.fraza] ? { ...m, text: FRAZE[m.fraza] } : m));
    on('javno', (m) => this.postaviJavno(m.v));
    this.postaviJavno(javno);
    on('sys', (m) => this.ui.addChat({ sys: true, text: m.text }));
    on('emote', (m) => this.onRemoteEmote(m));
    on('gift', (m) => this.zanat.onGift(m));
    on('gift_ok', (m) => this.zanat.onGiftOk(m));
    on('gift_fail', (m) => this.zanat.onGiftFail(m));
    on('rewards', (m) => this.applyRewards(m.list));
    on('link_code', (m) => this.ui.showLinkCode(m));
    on('linked', () => {
      this.linked = true;
      this.ui.showLinkCode({ linked: true, done: true });
      this.ui.toast({ icon: '🐾', title: 'Povezano sa Šapa po šapa', text: 'Stvarne šetnje i treninzi sada donose kosti i XP u igri.' });
      this.unlock('povezan');
    });
    on('unlinked', () => {
      this.linked = false;
      this.ui.showLinkCode({ linked: false, unlinked: true });
    });
    if (rewards?.length) setTimeout(() => !this.disposed && this.applyRewards(rewards), 1500);
    setTimeout(() => !this.disposed && this.checkFlagSteps(), 1500); // korak čija je zastavica već upisana ne smije ostati otvoren
    // co-op tamnica ispod Tvrđave (mehanizmi dijele svi psi u katakombama)
    if (this.worlds.katakombe) {
      this.dungeon = new Dungeon(this);
      this.interactionProviders.push(() => this.dungeon.interactions());
      this.trackerProviders.push(() => this.dungeon.trackerItem());
      if (this.region === 'katakombe') this.dungeon.onEnter();
    }
    // kukuruzni labirint na Ramarinu (novi svaki dan, co-op bez borbe)
    if (this.worlds.labirint) {
      this.maze = new Maze(this);
      this.interactionProviders.push(() => this.maze.interactions());
      this.trackerProviders.push(() => this.maze.trackerItem());
      if (this.region === 'labirint') this.maze.onEnter();
    }
    // nove tamnice bez borbe (Stara ložionica, Marsonija, Ribnjaci Jelas)
    this.tamnice = new Tamnice(this, TAMNICE_SPECS);
    this.interactionProviders.push(() => this.tamnice.interactions());
    this.trackerProviders.push(() => this.tamnice.trackerItem());
    if (this.tamnice.byId[this.region]) this.tamnice.onRegion(null, this.region);
    // divljina (Dilj gora: zagonetke, škrinja, ploče) i povremeni događaji u svijetu
    this.divljina = new Divljina(this);
    this.interactionProviders.push(() => this.divljina.interactions());
    this.trackerProviders.push(() => this.divljina.trackerItem());
    if (this.region === 'dilj') this.divljina.onRegion(null, 'dilj');
    // glasine i skrivene tajne u svim regijama
    this.tajne = new Tajne(this);
    this.interactionProviders.push(() => this.tajne.interactions());
    this.trackerProviders.push(() => this.tajne.trackerItem());
    this.tajne.onRegion(null, this.region);
    // mini-igre u stilu Nintenda
    this.igrice = new Igrice(this);
    this.interactionProviders.push(() => this.igrice.interactions());
    this.trackerProviders.push(() => this.igrice.trackerItem());
    // mini igre na otvorenom (disk, ploče, nogomet, berba, krtice, rukavice, pecanje)
    this.zabava = new Zabava(this);
    this.interactionProviders.push(() => this.zabava.interactions());
    this.trackerProviders.push(() => this.zabava.trackerItem());
    // Papuk: zimski sportovi, žičara, Ledena arena i Zimske igre
    this.daska = new Daskanje(this);
    this.zima = new Zima(this);
    this.interactionProviders.push(() => this.zima.interactions());
    this.trackerProviders.push(() => this.zima.trackerItem());
    if (this.region === 'papuk') this.zima.onRegion(null, 'papuk');
    // Divljina: otvoreni svijet s grebanjem, izradom, gradnjom, farmom i noćnim sjenama
    this.hrana = new Hrana(this);
    this.gradnja = new Gradnja(this);
    this.interactionProviders.push(() => this.gradnja.interactions());
    this.trackerProviders.push(() => this.gradnja.trackerItem());
    this.trackerProviders.push(() => (this.gradnja.uDivljini ? this.gradnja.nap.trackerItem() : null));
    if (this.region === 'divljina') this.gradnja.onRegion(null, 'divljina');
    // Divljina: kameni psi, tragačke škrinje i tabori u novim krajevima
    this.istraga = new Istrazivanje(this);
    this.interactionProviders.push(() => this.istraga.interactions());
    this.trackerProviders.push(() => this.istraga.trackerItem());
    // Divljina: osam čuda (klavir, gljive, dinosaur, tobogan, top, tanjur, kotlić, snjegović)
    this.cuda = new Cuda(this);
    this.interactionProviders.push(() => this.cuda.interactions());
    this.trackerProviders.push(() => this.cuda.trackerItem());
    // Divljina: zajednička događanja, štandovi u taborima i putujući trgovac
    this.dogadanja = new Dogadanja(this);
    this.interactionProviders.push(() => this.dogadanja.interactions());
    this.trackerProviders.push(() => this.dogadanja.trackerItem());
    this.trgovci = new Trgovci(this);
    // Sportski svijet: odabir sporta, ekipe, botovi i utakmica koja traje
    this.sportovi = new Sportovi(this);
    this.upute = new UputeIgre(this); // ploča „Kako se igra” uz sport, zimske i mini igre
    this.izlazIgre = new IzlazIgre(this);
    this.interactionProviders.push(() => this.sportovi.interactions());
    this.trackerProviders.push(() => this.sportovi.trackerItem());
    // Božić (24. 12. – 6. 1.): okićen grad, darovi, izgubljeni pokloni i bor na Vatrištu
    this.bozic = new Bozic(this);
    this.interactionProviders.push(() => this.bozic.interactions());
    this.trackerProviders.push(() => this.bozic.trackerItem());
    // Zagreb: teleporteri, adventski štandovi, tramvaj i uspinjača; doček Nove godine u Zagrebu i Brodu
    this.zagreb = new Zagreb(this);
    this.interactionProviders.push(() => this.zagreb.interactions());
    this.docek = new Docek(this);
    this.interactionProviders.push(() => this.docek.interactions());
    this.trackerProviders.push(() => this.docek.trackerItem());
    on('obj', (m) => this.docek.naMrezu(m));
    // „Što je novo” za psa koji se vratio nakon stanke
    this.novosti = new Novosti(this, { zadnjiPut, ulazi: TAMNICE_SPECS.filter((s) => s.entrance.region === 'divljina').map((s) => ({ id: s.id, ime: s.name, ...(s.entrance.out || s.entrance) })) });
    // Divljina: vlakići koji povezuju sve krajeve
    this.vlak = new Vlak(this);
    this.interactionProviders.push(() => this.vlak.interactions());
    // letenje avionom i zmajem iznad Divljine
    this.letenje = new Letenje(this);
    this.interactionProviders.push(() => this.letenje.interactions());
    // Dolina skloništa: psi iz stvarnih skloništa, briga, udomljavanje i donacije
    this.sklonista = new Sklonista(this);
    this.interactionProviders.push(() => this.sklonista.interactions());
    this.trackerProviders.push(() => this.sklonista.trackerItem());
    if (this.region === 'sklonista') this.sklonista.onRegion(null, 'sklonista');
    // „Zvijezde Velikog Psa”: zvjezdani zadaci i zviježđe na nebu
    this.zvijezde = new Zvijezde(this);
    this.trackerProviders.push(() => this.zvijezde.trackerItem());
    on('zvj', (m) => this.zvijezde.naMrezu(m));
    this.krajevi = new Krajevi(this);
    this.interactionProviders.push(() => this.krajevi.interactions());
    if (['gajna', 'stribor', 'basne'].includes(this.region)) this.krajevi.onRegion(null, this.region);
    // tržnice u sedam krajeva: roba, oprema, narudžbe i cjenkanje
    this.trznice = new Trznice(this);
    this.interactionProviders.push(() => this.trznice.interactions());
    // izazovi s medaljama (trk, toranj, Sava)
    if (this.worlds.brod?.challengeProps) {
      this.challenges = new Challenges(this);
      this.interactionProviders.push(() => this.challenges.interactions());
      this.trackerProviders.push(() => this.challenges.trackerItem());
    }

    // moći (1–5) i napredak: staza nagrada, majstorstva, slava (X)
    this.moci = new Moci(this);
    this.izdrzljivost = new Energija(this);
    this.put = new Napredak(this);
    this.ukrasi = new Ukrasi(this);
    this.oprema.pozdrav();
    on('moc', (m) => this.moci.naMoc(m));

    // popis igrača na serveru i teleport do njih
    this.igraci = new Igraci(this);
    // razmjena stvari s drugim igračem
    this.razmjena = new Razmjena(this);
    // čopori: stalne ekipe sa zajedničkim gradilištem i štandom
    this.copori = new CoporIgraca(this);
    this.pokreti = new Pokreti(this);
    // Pohodi čopora: ekipe u predvorju, nasumične tamnice i co-op svjetovi
    this.pohod = new Pohod(this);
    this.interactionProviders.push(() => this.pohod.interactions());

    this.lastStateSend = 0;
    this.lastHud = 0;
    this.lastMap = 0;
    this.saveTimer = null;
    this.lastZoneCheck = 0;
  }

  // ------------------------------------------------------------ događaji
  /** Otvori prozor iz izbornika. Vraća false ako za taj kod nema prozora. */
  otvori(kod) {
    const radnja = {
      KeyI: () => this.openInventory(),
      KeyQ: () => {
        this.ensureDaily();
        this.ui.toggleQuests(this.progress);
      },
      KeyM: () => this.openMap(),
      KeyC: () => this.openCharacter(),
      KeyK: () => this.openSkills(),
      KeyX: () => this.put?.toggle(),
      KeyJ: () => this.openWorkshop(),
      Comma: () => this.ukrasi?.otvori(),
      KeyG: () => this.gradnja?.tipkaG(),
      Period: () => this.copori?.toggle(),
      Tab: () => this.ui.toggleAchievements(this.progress),
      KeyY: () => this.igraci?.toggle(),
      KeyZ: () => this.pohod?.toggle(),
      Enter: () => (this.ui.chatOpen ? this.submitChat() : this.ui.openChat()),
      KeyL: () => this.togglePet(),
      KeyP: () => this.openPawLink(),
      KeyH: () => this.ui.toggleHelp(),
      KeyV: () => this.platform?.hud?.toggleAll(),
    }[kod];
    if (!radnja) return false;
    if (this.ui.dialogueOpen) return true;
    if (this.pokreti?.otvoren) this.pokreti.zatvori();
    if (this.ui.chatOpen && kod !== 'Enter') this.ui.closeChat();
    radnja();
    return true;
  }

  bindEvents() {
    this.onKeyDown = (e) => {
      if (e.target && (['INPUT', 'TEXTAREA'].includes(e.target.tagName) || (e.target.tagName === 'SELECT' && e.code !== 'Escape'))) return;
      // prijava buga je iznad svega: tipke ne idu igri ispod nje
      if (this.ui.prijavaOtvorena) {
        if (e.code === 'Escape') this.ui.closeModal('reportModal');
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        this.ui.toggleAchievements(this.progress);
        return;
      }
      if (e.code === 'Space') e.preventDefault();
      // prečaci preglednika (Ctrl+C, Ctrl+R, Alt+…) nisu naredbe psu
      if ((e.ctrlKey && !e.code?.startsWith('Control')) || e.metaKey || e.altKey) return;
      // držana tipka se ponavlja: ne smije preletjeti razgovor ni otvarati i zatvarati prozore
      if (e.repeat) {
        if (this.ui.dialogueOpen || this.ui.chatOpen || this.ui.modalOpen) return;
        if (KRETANJE.has(e.code)) this.keys.add(e.code);
        else if (this.gradnja?.build && this.gradnja.uDivljini && this.gradnja.onKey(e.code)) e.preventDefault();
        return;
      }

      if (this.ui.dialogueOpen) {
        const num = /^Digit([1-9])$/.exec(e.code);
        if (num) {
          e.preventDefault();
          this.ui.chooseOption(Number(num[1]) - 1);
        } else if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.ui.advanceDialogue();
        } else if (e.code === 'KeyC') {
          this.ui.prebaciCitanje();
        } else if (e.code === 'Escape') {
          this.ui.closeDialogue();
        }
        return;
      }

      if (this.ui.chatOpen) {
        // Esc ili ponovno 💬 / Enter (gumb na mobitelu) zatvara chat; poruka iz polja se pošalje
        if (e.code === 'Escape') this.ui.closeChat();
        else if (e.code === 'Enter') this.submitChat();
        else if (this.javno && /^Digit[1-9]$/.test(e.code)) this.ui.odaberiFrazu(Number(e.code[5]) - 1);
        return;
      }

      if (this.pokreti?.otvoren && this.pokreti.onKey(e.code)) {
        e.preventDefault();
        return;
      }

      // izlaz iz sporta i hokeja radi uvijek, prije svega drugoga
      if (!this.ui.modalOpen && this.izlazIgre?.naTipku(e.code)) {
        e.preventDefault();
        return;
      }

      // na dasci su potezi i na J K L I O
      if (!this.ui.modalOpen && this.daska?.naTipku(e.code, e.repeat)) {
        e.preventDefault();
        return;
      }

      // klizanje i hokej: potezi na mišu i oko WASD
      if (!this.ui.modalOpen && this.zima?.naTipku(e.code, e.isTrusted)) {
        e.preventDefault();
        return;
      }

      // u vlakiću tipke voze vlakić
      if (!this.ui.modalOpen && this.vlak?.onKey(e.code)) {
        e.preventDefault();
        return;
      }

      // J umjesto lijevog klika ondje gdje je klik isto što i razmaknica
      if (e.code === 'KeyJ' && !this.ui.modalOpen && this.sportovi?.run && klikJeSkok(this.sportovi.run.def.id)) {
        e.preventDefault();
        this.misPotez(0, true);
        return;
      }

      // dok traje sport, sve su tipke njegove: prije trake u Divljini, koja bi 1–9 potrošila na moći i pustila miš
      if (!this.ui.modalOpen && this.sportovi?.naTipku(e.code)) {
        e.preventDefault();
        return;
      }

      // način gradnje u Divljini preuzima svoje tipke (E postavi, X sruši, R okreni…)
      if (!this.ui.modalOpen && this.gradnja?.uDivljini && this.gradnja.onKey(e.code)) {
        e.preventDefault();
        return;
      }

      if (this.ui.modalOpen) {
        if (e.code === 'KeyG' && this.gradnja?.otvoren) {
          this.gradnja.zatvoriProzor();
          return;
        }
        // otvorena usporedba opreme: Esc je zatvori, Enter potvrdi
        if (this.ui.compareOpen) {
          if (e.code === 'Escape') this.ui.closeCompare();
          else if (e.code === 'Enter') {
            e.preventDefault();
            this.ui.confirmCompare();
          }
          return;
        }
        if (e.code === 'Escape') this.ui.closeAllModals();
        if (e.code === 'KeyQ') this.ui.toggleQuests(this.progress);
        if (e.code === 'KeyI') this.ui.closeAllModals();
        if (e.code === 'KeyK' || e.code === 'KeyJ') this.ui.closeAllModals();
        if (e.code === 'KeyC' || e.code === 'KeyX') this.ui.closeAllModals();
        if (e.code === 'KeyT' || e.code === 'KeyN' || e.code === 'KeyM' || e.code === 'KeyO') this.ui.closeAllModals();
        if (e.code === 'KeyH' || e.code === 'Comma' || e.code === 'Period') this.ui.closeAllModals();
        if (e.key?.toLowerCase() === 'y' || e.key?.toLowerCase() === 'z') this.ui.closeAllModals();
        return;
      }

      switch (e.code) {
        case 'KeyE':
          e.preventDefault();
          this.interact();
          break;
        case 'KeyF':
          this.doSniff();
          break;
        case 'KeyB':
          // kratko: lavež · držano: kotačić pokreta
          if (!this.keys.has('KeyB')) {
            this.bark();
            this.pokreti?.pritisni();
          }
          break;
        case 'KeyG':
          this.gradnja?.tipkaG();
          break;
        case 'KeyI':
          this.openInventory();
          break;
        case 'KeyK':
          this.openSkills();
          break;
        case 'KeyJ':
          this.openWorkshop();
          break;
        case 'KeyC':
          this.openCharacter();
          break;
        case 'KeyQ':
          this.ensureDaily();
          this.ui.toggleQuests(this.progress);
          break;
        case 'KeyH':
          if (!this.upute?.prebaci()) this.ui.toggleHelp();
          break;
        case 'KeyT':
        case 'KeyN':
          if (e.code === 'KeyN' && this.dogadanja?.tipka()) break;
          this.openMap();
          break;
        case 'KeyR':
          this.cycleQuest();
          break;
        case 'KeyP':
          this.openPawLink();
          break;
        case 'CapsLock':
          if (!e.repeat) this.toggleSuljanje();
          break;
        case 'Digit1':
        case 'Digit2':
        case 'Digit3':
        case 'Digit4':
        case 'Digit5':
        case 'Numpad1':
        case 'Numpad2':
        case 'Numpad3':
        case 'Numpad4':
        case 'Numpad5':
          if (!e.repeat) this.moci?.koristi(Number(e.code.slice(-1)) - 1);
          break;
        case 'Digit6':
        case 'Digit7':
        case 'Digit8':
        case 'Digit9':
        case 'Digit0':
          this.doEmote(this.pokreti.lista[TIPKE_POKRETA.indexOf(e.code.slice(5))]);
          break;
        case 'KeyX':
          this.put?.toggle();
          break;
        case 'Comma':
          this.ukrasi?.otvori();
          break;
        case 'Period':
          this.copori?.toggle();
          break;
        case 'KeyL':
          this.togglePet();
          break;
        case 'KeyM':
          this.openMap();
          break;
        case 'KeyU':
          this.ui.toast({ icon: '🔊', title: this.audio.toggleMute() ? 'Zvuk isključen' : 'Zvuk uključen' });
          break;
        case 'KeyO':
          this.platform?.openSettings();
          break;
        case 'KeyV':
          this.platform?.hud?.toggleAll();
          break;
        case 'Enter':
          e.preventDefault();
          this.ui.openChat();
          break;
        case 'Escape':
          this.ui.setCamHint(false);
          if (!e.repeat) this.platform?.izbornik?.otvori();
          break;
        case 'Space':
          e.preventDefault();
          // skok se pamti kratko (jump buffer), pa radi i ako je tipka pritisnuta tik prije doskoka
          if (!e.repeat && !this.sportovi?.skok()) this.jumpQueued = this.time;
          break;
        default:
          // po slovu, ne po mjestu: na hrvatskoj tipkovnici su Y i Z zamijenjeni
          if (e.key?.toLowerCase() === 'y') this.igraci?.toggle();
          else if (e.key?.toLowerCase() === 'z') this.pohod?.toggle();
          break;
      }
      if (/^Key[WASD]$/.test(e.code)) this.hodaWasd = true;
      this.keys.add(e.code);
    };

    this.onKeyUp = (e) => {
      this.keys.delete(e.code);
      if (e.code === 'KeyJ') this.misPotez(0, false);
      if (this.sportovi?.run) this.sportovi.tipka(e.code, false);
      if (e.code === 'KeyB') this.pokreti?.pusti();
      this.daska?.tipkuPusti(e.code);
      if (!/^(Digit|Numpad)/.test(e.code)) this.zima?.tipkuPusti(e.code);
      if (/^(Digit|Numpad)[1-5]$/.test(e.code)) this.moci?.pusti(Number(e.code.slice(-1)) - 1);
    };
    // Alt+Tab, druga aplikacija ili prozor preglednika: keyup tada ne stigne, pa bi pas trčao sam
    this.onBlur = () => this.pustiSve();
    this.onVidljivost = () => {
      if (!document.hidden) return;
      this.pustiSve();
      // mobitel zna ugasiti karticu u pozadini bez ikakve najave: spremi odmah
      this.spremiNaOdlasku();
    };

    this.onMouseMove = (e) => {
      if (document.pointerLockElement === this.canvas) {
        const sens = this.platform?.settings.sens || 1;
        const inv = this.platform?.settings.invertY ? -1 : 1;
        this.yaw -= e.movementX * 0.0026 * sens;
        this.pitch = THREE.MathUtils.clamp(this.pitch + e.movementY * 0.0022 * sens * inv, -0.06, this.maxPitch());
      } else if (this.mouseDown && this.lastMouse) {
        const sens = this.platform?.settings.sens || 1;
        const inv = this.platform?.settings.invertY ? -1 : 1;
        this.yaw -= (e.clientX - this.lastMouse.x) * 0.005 * sens;
        this.pitch = THREE.MathUtils.clamp(this.pitch + (e.clientY - this.lastMouse.y) * 0.004 * sens * inv, -0.06, this.maxPitch());
        this.lastMouse = { x: e.clientX, y: e.clientY };
      }
    };
    this.onMouseDown = (e) => {
      if (e.target !== this.canvas) return;
      // Divljina kao Minecraft: dok gradiš s uhvaćenim mišem, lijevi klik postavi, desni sruši
      if (document.pointerLockElement === this.canvas && this.gradnja?.build && !this.ui.modalOpen) {
        if (this.gradnja.kopanje.radi) this.gradnja.kopanje.mis(e.button);
        else if (e.button === 0) this.gradnja.postavi();
        else if (e.button === 2) this.gradnja.srusi();
        return;
      }
      if (this.izlazIgre?.otvoreno) this.izlazIgre.postavi(false); // klik natrag u igru
      else this.misPotez(e.button, true);
      this.mouseDown = true;
      this.lastMouse = { x: e.clientX, y: e.clientY };
      if (document.pointerLockElement !== this.canvas) {
        this.canvas.requestPointerLock?.();
      }
      this.audio.init();
    };
    this.onMouseUp = (e) => {
      this.misPotez(e.button, false);
      this.gradnja?.kopanje.pustiMis();
      this.mouseDown = false;
    };
    this.onWheel = (e) => {
      if (e.target !== this.canvas) return;
      this.dist = THREE.MathUtils.clamp(this.dist + e.deltaY * (this.dist > 13 ? 0.02 : 0.006), 4.2, this.maxDist());
    };
    this.onPointerLockChange = () => {
      const locked = document.pointerLockElement === this.canvas;
      if (locked) {
        this.everLocked = true;
        this.ui.setCamHint(false);
        if (this.camHintTimer) clearTimeout(this.camHintTimer);
      } else if (this.izlazIgre?.prekid) this.izlazIgre.misPusten();
      else if (this.everLocked) {
        this.ui.setCamHint(true);
        if (this.camHintTimer) clearTimeout(this.camHintTimer);
        this.camHintTimer = setTimeout(() => this.ui.setCamHint(false), 3500);
      }
    };
    this.onChatKey = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        this.submitChat();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.ui.closeChat();
      }
      e.stopPropagation();
    };
    // dodir izvan polja ili sklapanje tipkovnice: chat se zatvori da igra ne ostane zaključana
    this.onChatBlur = () => {
      setTimeout(() => {
        if (this.ui.chatOpen && document.activeElement !== this.ui.el.chatInput) this.ui.closeChat();
      }, 150);
    };
    // dodir bilo gdje izvan chata (osim gumba 💬, koji sam zatvara) zatvori chat; nedovršena poruka ostaje
    this.onChatOutside = (e) => {
      if (!this.ui.chatOpen) return;
      const t = e.target;
      if (t?.closest?.('#chatWrap') || t?.closest?.('[data-code="Enter"]')) return;
      this.ui.closeChat();
    };
    // gumbi ne smiju maknuti fokus s polja prije klika
    this.onChatBtnDown = (e) => e.preventDefault();
    this.onChatSendClick = () => this.submitChat();
    this.onChatCloseClick = () => this.ui.closeChat();
    this.onPagehide = () => this.spremiNaOdlasku();
    this.onBeforeunload = () => this.spremiNaUredaj();

    this.vrijeme = new BrojacVremena({ stats: () => this.progress?.stats, spremi: () => this.saveSoon(), izvor: window });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    this.onContextMenu = (e) => e.target === this.canvas && (this.gradnja?.uDivljini || this.zima?.run) && e.preventDefault();
    window.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('pagehide', this.onPagehide);
    window.addEventListener('beforeunload', this.onBeforeunload);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVidljivost);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.ui.el.chatInput.addEventListener('keydown', this.onChatKey);
    this.ui.el.chatInput.addEventListener('blur', this.onChatBlur);
    document.addEventListener('pointerdown', this.onChatOutside, true);
    for (const b of [this.ui.el.chatSend, this.ui.el.chatClose]) b?.addEventListener('pointerdown', this.onChatBtnDown);
    this.ui.el.chatSend?.addEventListener('click', this.onChatSendClick);
    this.ui.el.chatClose?.addEventListener('click', this.onChatCloseClick);
  }

  /** Klik kao potez u sportu, na dasci i na ledu (igra-tipke.js). */
  misPotez(gumb, dolje) {
    const code = `Mouse${gumb}`;
    if (!dolje) {
      if (!this.misDrzi?.delete(code)) return;
    } else {
      if (this.ui.modalOpen || this.ui.dialogueOpen || this.ui.chatOpen || document.body.classList.contains('touchMode')) return;
      (this.misDrzi ||= new Set()).add(code);
    }
    const sport = this.sportovi?.run;
    if (this.daska?.vozi) {
      if (dolje) this.daska.naTipku(code);
      else this.daska.tipkuPusti(code);
    } else if (sport) {
      if (gumb === 0 && klikJeSkok(sport.def.id)) window.dispatchEvent(new KeyboardEvent(dolje ? 'keydown' : 'keyup', { code: 'Space', key: ' ' }));
      else this.sportovi.tipka(code, dolje);
    } else if (dolje) this.zima?.naTipku(code);
    else this.zima?.tipkuPusti(code);
  }

  // pusti sve tipke, kao da ih je igrač digao (šalje keyup, da to vide i drugi dijelovi igre)
  pustiSve() {
    this.pokreti?.prekini(); // otvoren kotačić se zatvori, a pas ne izvede nedovršen odabir
    for (const code of [...this.keys]) {
      // gumb 🏃 na mobitelu je prekidač, ne držana tipka
      if (code === 'ShiftLeft' && this.platform?.touch.active) continue;
      window.dispatchEvent(new KeyboardEvent('keyup', { code, key: code }));
      this.keys.delete(code);
    }
    for (const code of [...(this.misDrzi || [])]) this.misPotez(Number(code.slice(5)), false);
    this.mouseDown = false;
    this.platform?.pustiPalicu();
  }

  // Kartica ide u pozadinu ili se zatvara: slanje mora preživjeti i gašenje stranice.
  spremiNaOdlasku() {
    if (!this.progress || this.disposed) return;
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = null;
    this.rememberPosition(true);
    this.net.saveProgress(this.progress);
    if (this.net.viaRacun) this.net.racun.flush(true);
  }

  // Preglednik na zauzetom uređaju zna ugasiti stranicu bez pagehide, pa bi ostala kopija stara nekoliko
  // sekundi. beforeunload uvijek stigne prije toga. Igrač smije i ostati: na račun se zato ništa ne šalje.
  spremiNaUredaj() {
    if (!this.progress || this.disposed) return;
    this.rememberPosition(true);
    this.net.saveProgress(this.progress);
    if (this.net.viaRacun) this.net.racun.kopijaSada();
  }

  // Zaglavljen pas: natrag na ulaz kraja u kojem je. Vraća razlog ako sada ne može.
  izvuci() {
    if (this.traveling || this.ui.dialogueOpen) return 'Prvo završi razgovor ili putovanje.';
    if (this.region === 'pohod') return 'U pohodu ne ide. Izađi iz pohoda pa uđi ponovno.';
    if (this.moci?.natjecanje()) return 'Prvo završi igru ili izazov.';
    if (this.mounted) this.dismountHorse(true);
    if (this.vlak?.sjedim) this.vlak.sidji(true);
    const sp = this.tamnice?.spawnFor(this.region) || SPAWNS[this.region] || SPAWN;
    this.pos.set(sp.x, this.world.groundHeight(sp.x, sp.z), sp.z);
    this.vel.set(0, 0, 0);
    this.vy = 0;
    this.vault = null;
    this.swimming = false;
    this.grounded = true;
    this.ry = sp.ry ?? Math.PI;
    this.yaw = this.ry + Math.PI;
    this.snapCamera = true;
    return '';
  }

  // na javnom serveru chat nudi samo gotove poruke
  postaviJavno(v) {
    v = !!v;
    if (v && this.javno === false) this.ui.addChat({ sys: true, text: 'Server je sada javan: na njega mogu ući svi, a u chatu su samo gotove poruke.' });
    this.javno = v;
    this.ui.postaviFraze(v ? (id) => this.net.fraza(id) : null);
  }

  submitChat() {
    if (this.javno) return this.ui.closeChat();
    const text = this.ui.getChatText();
    if (text) {
      const lose = zabranjeno(text);
      if (lose) {
        // tekst ostaje u polju da ga igrač može popraviti
        this.ui.addChat({ sys: true, text: naMomJeziku(lose === 'link' ? ZABRANA_LINK : ZABRANA_PSOVKA) });
        return;
      }
      this.net.chat(text);
      this.ui.clearChat();
    }
    this.ui.closeChat();
  }

  dispose() {
    this.disposed = true;
    this.zvijezde?.dispose();
    this.vrijeme.dispose();
    this.ambient?.dispose();
    this.oborine?.dispose();
    this.zvuk?.dispose();
    this.ui.onDialogueLine = null;
    this.ui.onDialogueClose = null;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('pagehide', this.onPagehide);
    window.removeEventListener('beforeunload', this.onBeforeunload);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVidljivost);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.ui.el.chatInput.removeEventListener('keydown', this.onChatKey);
    this.ui.el.chatInput.removeEventListener('blur', this.onChatBlur);
    document.removeEventListener('pointerdown', this.onChatOutside, true);
    for (const b of [this.ui.el.chatSend, this.ui.el.chatClose]) b?.removeEventListener('pointerdown', this.onChatBtnDown);
    this.ui.el.chatSend?.removeEventListener('click', this.onChatSendClick);
    this.ui.el.chatClose?.removeEventListener('click', this.onChatCloseClick);
    if (this.ui.chatOpen) this.ui.closeChat();
    if (this.camHintTimer) clearTimeout(this.camHintTimer);
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.rememberPosition(true);
    this.net.saveProgress(this.progress);
    for (const e of this.npcs) oslobodi(e.mesh); // spojeni likovi imaju vlastitu geometriju
    if (this.sniffArrow) this.scene.remove(this.sniffArrow);
    if (this.sniffTrail) this.scene.remove(this.sniffTrail);
    if (this.pet) this.scene.remove(this.pet.mesh);
    for (const ime of DIJELOVI_IGRE) {
      try {
        this[ime]?.dispose();
      } catch (err) {
        // greška u jednom dijelu ne smije zaustaviti izlazak: igrač bi ostao između igre i početnog ekrana
        globalThis.reportError?.(err);
      }
    }
    for (const [type, fn] of this.netHandlers || []) this.net.off?.(type, fn);
    const own = [];
    this.scene.traverse((o) => {
      if (!this.sceneBase.has(o) && o.parent && this.sceneBase.has(o.parent)) own.push(o);
    });
    for (const o of own) o.parent?.remove(o);
  }

  // ------------------------------------------------------------ mreža
  onServerState(m) {
    let psi = m.players || [];
    if (m.dio) {
      // samo psi koji su se pomaknuli: dopuni ih onime što se zna iz zadnjeg punog popisa
      const novo = new Map(psi.map((p) => [p.id, p]));
      psi = [];
      this.serverPlayers = this.serverPlayers.map((p) => {
        const n = novo.get(p.id);
        if (!n) return p;
        const q = { ...p, ...n };
        psi.push(q);
        return q;
      });
    } else this.serverPlayers = psi;
    for (const p of psi) {
      if (p.id === this.selfId) continue;
      let r = this.remotes.get(p.id);
      if (!r) r = this.addRemote(p);
      const reg = this.regijaIgraca(p);
      if (r.region !== reg) {
        r.region = reg;
        r.mesh.position.set(p.x, p.y, p.z);
        r.mesh.visible = reg === this.region;
      }
      if ((p.eq || '') !== r.eq || (p.uk || '') !== r.uk) {
        r.eq = p.eq || '';
        r.uk = p.uk || '';
        obuciPsa(r.mesh, parseEq(r.eq), nosiIzTeksta(r.uk));
      }
      r.target = { x: p.x, y: p.y, z: p.z, ry: p.ry, anim: p.anim };
      r.lv = p.lv || 0;
      r.sl = p.sl || 0;
      r.away = !!p.away;
      r.mesh.visible = r.region === this.region;
      // ljubimac drugog igrača
      if (p.pet === 'mrvica' && !r.pet) {
        r.pet = new Follower(this.scene, MRVICA_DOG);
        r.pet.place(p.x - 1.2, p.z - 1.2, p.y);
      } else if (p.pet !== 'mrvica' && r.pet) {
        this.scene.remove(r.pet.mesh);
        r.pet = null;
      }
      if (r.pet) r.pet.mesh.visible = r.mesh.visible;
    }
    if (m.dio) return;
    // ukloni one kojih više nema
    for (const id of [...this.remotes.keys()]) {
      if (!this.serverPlayers.find((p) => p.id === id)) {
        this.removeRemote(id);
      }
    }
    if (this.drugiIgraci().length) {
      this.progress.stats.metPlayers = this.progress.stats.metPlayers || [];
      if (!this.progress.stats.metPlayers.includes('anyone')) {
        this.progress.stats.metPlayers.push('anyone');
      }
      this.unlock('copor');
    }
    this.updateOnline();
  }

  // Veza je vraćena bez izlaska iz igre: uskladi se s onim što se na serveru u međuvremenu promijenilo.
  povratakVeze(m) {
    this.selfId = m.you.id;
    const tu = new Set(m.players.map((p) => p.id));
    for (const id of [...this.remotes.keys()]) if (!tu.has(id)) this.removeRemote(id);
    for (const p of m.players) if (!this.remotes.has(p.id)) this.addRemote(p);
    this.gradnja?.povratak(m);
    this.dogadanja?.povratak();
    this.sportovi?.povratak();
    this.sklonista?.povratak();
    this.serverPlayers = m.players;
    this.updateOnline();
    // napredak koji je nastao dok veze nije bilo
    this.net.saveProgress(this.progress);
  }

  // svaka ekipa ima svoj primjerak pohoda: pas iz tuđeg pohoda se ovdje ne vidi
  regijaIgraca(p) {
    if (p.region === 'pohod' && p.inst !== this.pohod?.inst) return 'pohod_drugi';
    return REGIONS.includes(p.region) ? p.region : 'brod';
  }

  onPeerJoin(m) {
    const p = m.player;
    if (p && p.id !== this.selfId) {
      this.addRemote(p);
      const d = remoteDef(p, p.moj);
      this.ui.toast({ icon: '🐕', title: `${p.name} dolazi u igru`, text: `${d.name || 'Pas'} je ${d.sex === 'ženka' ? 'spremna' : 'spreman'} za avanturu.` });
      this.audio.ui();
      this.unlock('copor');
    }
    this.updateOnline();
  }

  onPeerLeave(m) {
    this.removeRemote(m.id);
    this.ui.addChat({ sys: true, text: `${m.name} je napustio/la igru.` });
    this.updateOnline();
  }

  onRemoteEmote(m) {
    const r = this.remotes.get(m.id);
    if (!r || r.region !== this.region) return;
    if (m.kind === 'howl') {
      const d = r.mesh.position.distanceTo(this.pos);
      if (d < 40) this.audio.howl();
    }
    if (m.kind === 'bark') {
      this.lastRemoteBark = { time: this.time, x: r.mesh.position.x, z: r.mesh.position.z };
      const d = r.mesh.position.distanceTo(this.pos);
      this.trenuci.laj(r.mesh);
      if (d < 30) this.audio.bark(Math.max(0.05, 0.3 - d / 130), (r.mesh.userData.size || 1) * r.mesh.scale.x);
      this.gradnja?.onBark(r.mesh.position.x, r.mesh.position.z, BASE_BARK, false);
      this.zvijezde?.onBark(r.target.x, r.target.z);
    }
  }

  addRemote(p) {
    // „Moj pas” drugog igrača crta se iz njegovog opisa (stiže kod ulaska, ne u svakom stanju)
    if (p.moj) this.mojiPsi.set(p.id, p.moj);
    const def = remoteDef(p, this.mojiPsi.get(p.id));
    const dog = createDog(def, { name: (def.izgled?.udomljen ? '❤️ ' : '') + (p.bot ? def.name : p.name), accent: def.accent || '#ffce7a' });
    const region = this.regijaIgraca(p);
    const gy = (this.worlds[region] || this.world).groundHeight(p.x, p.z);
    dog.position.set(p.x, gy, p.z);
    dog.visible = region === this.region;
    this.scene.add(dog);
    const r = {
      id: p.id,
      name: p.name,
      dogId: p.dogId,
      region,
      mesh: dog,
      target: { x: p.x, y: gy, z: p.z, ry: p.ry || 0, anim: p.anim || 'idle' },
      ry: p.ry || 0,
      bot: p.bot || '', // unajmljeni pas pomoćnik, nije igrač
      eq: p.eq || '',
      uk: p.uk || '',
      lv: p.lv || 0,
      sl: p.sl || 0,
      away: !!p.away,
    };
    if (r.eq || r.uk) obuciPsa(dog, parseEq(r.eq), nosiIzTeksta(r.uk));
    this.trenuci.poveziPsa(dog);
    this.remotes.set(p.id, r);
    return r;
  }

  removeRemote(id) {
    const r = this.remotes.get(id);
    if (!r) return;
    this.guzva.makni(r);
    obuciPsa(r.mesh); // odjeća je krojena po psu, pa ide s njim iz memorije
    oslobodi(r.mesh);
    this.scene.remove(r.mesh);
    if (r.pet) this.scene.remove(r.pet.mesh);
    if (r.horse) this.scene.remove(r.horse);
    this.remotes.delete(id);
  }

  /** Pravi igrači na serveru osim mene (bez pasa pomoćnika). */
  drugiIgraci() {
    return [...this.remotes.values()].filter((r) => !r.bot);
  }

  updateOnline() {
    const gdje = (region) => REGION_INFO[region]?.short || '';
    const list = [{ id: this.selfId, name: this.playerName, dogId: this.dogId, gdje: gdje(this.region) }];
    for (const p of this.serverPlayers) {
      if (p.id === this.selfId || p.bot) continue;
      if (!list.find((x) => x.id === p.id)) list.push({ id: p.id, name: p.name, dogId: p.dogId, dogName: this.mojiPsi.get(p.id)?.ime, gdje: gdje(p.region || 'brod') });
    }
    for (const r of this.drugiIgraci()) {
      if (!list.find((x) => x.id === r.id)) list.push({ id: r.id, name: r.name, dogId: r.dogId, dogName: this.mojiPsi.get(r.id)?.ime, gdje: gdje(r.region) });
    }
    this.ui.setOnline(list, this.selfId);
  }

  saveSoon() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.net.saveProgress(this.progress);
      this.saveTimer = null;
    }, 500);
  }

  // Spremi odmah i javi je li uspjelo. Treba kad nešto odlazi drugom igraču: tek kad je spremljeno
  // da stvari više nemam, smije ih dobiti on.
  async spremiOdmah() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = null;
    this.net.saveProgress(this.progress);
    if (!this.net.viaRacun || this.progress.dev) return true;
    return this.net.racun.spremiSada(8000);
  }

  // ------------------------------------------------------------ regije / pomoćno
  applyFog() {
    const f = this.world.fog || { color: 0xdfe6e4, near: 110, far: 380 };
    this.scene.fog = new THREE.Fog(f.color, f.near, f.far);
    const cave = this.world.mood === 'cave';
    this.scene.background = new THREE.Color(f.color);
    // nebo je zajedničko svim regijama; horizont poprimi boju magle regije
    if (this.skyRig) {
      this.skyRig.zadanaTama = null;
      this.skyRig.setMood(cave ? 'cave' : 'day', this.world.svjetlo);
      this.skyRig.setHorizon(f.color);
    }
  }

  /** Svi vidljivi likovi u kraju (za dalje.js, koji ih gasi u daljini). */
  likovi() {
    const van = [];
    for (const e of this.npcs) if (e.mesh.visible) van.push(e.mesh);
    for (const r of this.remotes.values()) if (r.mesh.visible) van.push(r.mesh);
    return van;
  }

  npcVisible(npc) {
    const f = this.progress.flags || {};
    if (npc.requiresFlag && !f[npc.requiresFlag]) return false;
    if (npc.hideIfFlag && f[npc.hideIfFlag]) return false;
    if (npc.samoBlagdan && !jeBozic()) return false; // prodavači na Adventu
    const c = npc.showIf;
    if (c) {
      if (c.flag && !f[c.flag]) return false;
      if (c.quest) {
        const st = this.progress.quests[c.quest];
        if (!st) return false;
        if (st.status !== 'done' && (st.step || 0) < (c.fromStep || 0)) return false;
      }
    }
    return true;
  }

  // Ukupni statsi psa. Svaki faktor pamti izvor (pasmina, oprema, vještine,
  // osobine, poslastice) da ih lik psa (C) može pokazati.
  // `equipped` služi za usporedbu opreme: isti izračun s opremom koju igrač tek razmatra.
  getStats(equipped = this.progress.equipped || {}) {
    const base = DOG_BY_ID[this.dogId].stats;
    const s = {
      speed: base.speed || 1,
      jump: base.jump || 1,
      sniff: base.sniff || 1,
      bark: BASE_BARK,
      swim: base.swim || 1,
      xp: 1,
      bones: 1,
      bag: 0,
      dig: 1,
      see: 1,
      luck: 0,
      shop: 1,
      herd: 1,
      buff: 1,
      energija: 1,
      flags: new Set(),
      src: {},
    };
    const note = (key, source, v, add = false) => {
      const r = (s.src[key] = s.src[key] || {});
      if (add) r[source] = (r[source] || 0) + v;
      else r[source] = (r[source] || 1) * v;
    };
    for (const k of ['speed', 'jump', 'sniff', 'swim']) if ((base[k] || 1) !== 1) note(k, 'pasmina', base[k]);
    const mul = (key, v, source) => {
      s[key] *= v;
      note(key, source, v);
    };
    const add = (key, v, source) => {
      s[key] += v;
      note(key, source, v, true);
    };
    for (const id of Object.values(equipped)) {
      const it = ITEMS[id];
      if (!it) continue;
      const f = this.ucinakOpreme(id);
      for (const [k, v] of Object.entries(it.stats || {})) {
        if (k === 'bag') add('bag', v, 'oprema');
        else if (s[k] != null) mul(k, 1 + (v - 1) * f, 'oprema');
      }
      for (const f of it.flags || []) s.flags.add(f);
    }
    // stablo vještina, ukrasi na opremi (dragulji, rune, ojačanje, začaravanje) i stablo zanata
    s.reveal = 0;
    s.pack = 0;
    s.pow = 0; // jače moći
    s.cdr = 0; // kraće čekanje na moći
    for (const { src, fx } of [...(this.zanat?.statSources(equipped) || []), ...(this.moci?.statSources() || []), { src: 'zvijezde', fx: zvijezdeFx(this.progress.put?.zv) }]) {
      for (const [k, v] of Object.entries(fx)) {
        if (k === 'flags') for (const f of v) s.flags.add(f);
        else if (k === 'luck' || k === 'bag' || k === 'reveal' || k === 'pack' || k === 'pow' || k === 'cdr') add(k, v, src);
        else if (PCT_STATS.includes(k) && typeof v === 'number' && v) mul(k, Math.max(0.2, 1 + v), src);
      }
    }
    // čopor: drugi pas u blizini (30 m) daje više XP-a i kostiju
    if (s.pack > 0 && this.packNearby()) {
      mul('xp', 1 + s.pack, 'copor');
      mul('bones', 1 + s.pack, 'copor');
    }
    if (s.flags.has('fastdig')) mul('dig', 1.25, 'oprema');
    // osobine: bonus za svaki bod iznad osnove pasmine
    for (const a of ATTRS) {
      const extra = this.attrExtra(a.id, equipped);
      if (!extra) continue;
      for (const [k, v] of Object.entries(a.per)) {
        if (k === 'luck') add('luck', v * extra, 'osobine');
        else if (k === 'shop') mul('shop', Math.max(0.6, 1 - v * extra), 'osobine');
        else if (s[k] != null) mul(k, 1 + v * extra, 'osobine');
      }
    }
    for (const b of this.activeBuffs()) {
      const tr = TREATS[b.id];
      if (!tr) continue;
      for (const [k, v] of Object.entries(tr.stats || {})) {
        if (s[k] != null) mul(k, v, 'poslastice');
      }
    }
    s.energijaMax = najvisaEnergija(this.attrTotal('izdrzljivost', equipped), s.energija);
    return s;
  }

  // osobine (DnD): osnova pasmine + raspoređeni bodovi + oprema
  attrBase(id) {
    return DOG_BY_ID[this.dogId].attrs?.[id] || 3;
  }

  /** Koliki dio snage daje predmet psu ove razine (oprema-logika.js: STARENJE). */
  ucinakOpreme(id) {
    return ucinakRazine(id, this.progress.itemMods?.[id], this.levelInfo.level);
  }

  attrItems(id, equipped = this.progress.equipped || {}) {
    let n = 0;
    for (const iid of Object.values(equipped)) n += Math.round((ITEMS[iid]?.attrs?.[id] || 0) * this.ucinakOpreme(iid));
    return n + (this.zanat?.attrBonus(id, equipped) || 0);
  }

  packNearby() {
    for (const r of this.drugiIgraci()) {
      if ((r.region || 'brod') !== this.region || !r.mesh) continue;
      if (r.mesh.position.distanceTo(this.pos) < 30) return true;
    }
    return false;
  }

  attrExtra(id, equipped) {
    return (this.progress.attrs?.[id] || 0) + this.attrItems(id, equipped);
  }

  attrTotal(id, equipped) {
    return this.attrBase(id) + this.attrExtra(id, equipped);
  }

  // Usporedba opreme kao u RPG-ovima: statsi psa sada i kad bi nosio `id`
  // umjesto onoga što je sada u istom slotu.
  compareEquip(id) {
    const it = ITEMS[id];
    if (!it) return null;
    const cur = this.progress.equipped || {};
    const curId = cur[it.slot] || null;
    const next = { ...cur, [it.slot]: id };
    return {
      id,
      slot: it.slot,
      curId,
      wearing: curId === id,
      ucinak: { [id]: this.ucinakOpreme(id), ...(curId ? { [curId]: this.ucinakOpreme(curId) } : {}) },
      now: this.getStats(cur),
      after: this.getStats(next),
      attrs: ATTRS.map((a) => ({ id: a.id, icon: a.icon, short: a.short, name: a.name, now: this.attrTotal(a.id, cur), after: this.attrTotal(a.id, next) })),
    };
  }

  spendAttr(id) {
    const a = ATTR_BY_ID[id];
    if (!a) return;
    if ((this.progress.attrPoints || 0) <= 0) {
      this.ui.toast({ icon: '🎲', title: 'Nemaš slobodnih bodova', text: this.levelInfo.level >= LEVELS.length ? 'Tvoj pas je na najvišoj razini i dobio je sve bodove osobina.' : bodoviOsobinaZa(this.levelInfo.level + 1) === 1 ? 'Sljedeća razina daje 1 bod osobina.' : 'Sljedeća razina daje 2 boda osobina.' });
      return;
    }
    if (this.attrBase(id) + (this.progress.attrs[id] || 0) >= ATTR_RULES.max) return;
    this.progress.attrs[id] = (this.progress.attrs[id] || 0) + 1;
    this.progress.attrPoints -= 1;
    this.audio.pickup();
    this.effects.burst(new THREE.Vector3(this.pos.x, this.pos.y + 1, this.pos.z), 0xffce7a, 14, 2.5, { up: 1.5 });
    this.updateHud(true);
    this.saveSoon();
    this.openCharacter(true);
  }

  respecAttrs() {
    const spent = Object.values(this.progress.attrs || {}).reduce((a, b) => a + b, 0);
    if (!spent) return;
    const free = !this.progress.flags.attrRespecUsed;
    const cost = free ? 0 : ATTR_RULES.respecCost;
    if ((this.progress.bones || 0) < cost) {
      this.audio.error();
      this.ui.toast({ icon: '🦴', title: 'Nemaš dovoljno kostiju', text: `Preraspodjela košta ${cost} 🦴.` });
      return;
    }
    this.progress.bones -= cost;
    this.progress.flags.attrRespecUsed = true;
    this.progress.attrPoints = (this.progress.attrPoints || 0) + spent;
    this.progress.attrs = {};
    this.ui.toast({ icon: '🎲', title: 'Bodovi su vraćeni', text: free ? 'Prva preraspodjela je besplatna. Rasporedi ih ponovno.' : `Preraspodjela je koštala ${cost} 🦴.` });
    this.updateHud(true);
    this.saveSoon();
    this.openCharacter(true);
  }

  openReport(kind) {
    this.platform?.report?.open(kind);
  }

  openCharacter(force = false) {
    const dog = DOG_BY_ID[this.dogId];
    const data = {
      dog,
      name: this.playerName,
      level: this.levelInfo,
      points: this.progress.attrPoints || 0,
      skillPoints: this.progress.skillPoints || 0,
      attrs: ATTRS.map((a) => ({
        ...a,
        base: this.attrBase(a.id),
        spent: this.progress.attrs?.[a.id] || 0,
        items: this.attrItems(a.id),
        total: this.attrTotal(a.id),
        capped: this.attrBase(a.id) + (this.progress.attrs?.[a.id] || 0) >= ATTR_RULES.max,
      })),
      stats: this.getStats(),
      klasa: this.pohod?.klasaOpis() || null,
      respecCost: this.progress.flags.attrRespecUsed ? ATTR_RULES.respecCost : 0,
      onSpend: (id) => this.spendAttr(id),
      onRespec: () => this.respecAttrs(),
    };
    this.ui.toggleCharacter(data, force);
  }

  activeBuffs() {
    const now = Date.now();
    this.progress.buffs = (this.progress.buffs || []).filter((b) => b && b.until > now);
    return this.progress.buffs;
  }

  bagUsed() {
    // nađena oprema ima svoj spremnik i ne zauzima torbu
    return (this.progress.inventory.equipment || []).filter((id) => !jeNaden(id)).length + Object.keys(this.progress.inventory.treats || {}).length;
  }

  bagCapacity() {
    const st = this.getStats();
    return Math.min(BAG.max, BAG.base + (this.progress.bagUpgrades || 0) * BAG.upgrade + st.bag);
  }

  addEquipment(id, { force = false } = {}) {
    const it = ITEMS[id];
    if (!it) return false;
    const inv = this.progress.inventory;
    if (inv.equipment.includes(id)) {
      // duplikat ide u radionicu kao višak: prodaj, pokloni ili rastavi
      this.zanat.addSpare(id);
      this.updateHud(true);
      return false;
    }
    if (!force && this.bagUsed() >= this.bagCapacity()) {
      this.ui.toast({ icon: '🎒', title: 'Torba je puna!', text: 'Proširi je kod Cice na Poloju ili potroši nešto.' });
      return false;
    }
    inv.equipment.push(id);
    this.oprema.zasluzi(id);
    this.ui.toast({ icon: it.icon, title: `Nova oprema: ${it.name}`, text: it.desc, kind: 'quest' });
    this.audio.success();
    this.checkAchievements();
    this.updateHud(true);
    this.saveSoon();
    return true;
  }

  addTreat(id, qty = 1) {
    const tr = TREATS[id];
    if (!tr) return false;
    const inv = this.progress.inventory;
    const isNew = !inv.treats[id];
    if (isNew && this.bagUsed() >= this.bagCapacity()) {
      this.ui.toast({ icon: '🎒', title: 'Torba je puna!', text: 'Proširi je kod Cice na Poloju ili pojedi nešto.' });
      return false;
    }
    inv.treats[id] = (inv.treats[id] || 0) + qty;
    this.ui.toast({ icon: tr.icon, title: `Poslastica: ${tr.name}`, text: `${tr.desc} — spremljeno u torbu (I).` });
    this.audio.pickup();
    this.updateHud(true);
    this.saveSoon();
    return true;
  }

  // oprema i ukrasi na vlastitom psu (ukras je samo izgled)
  obuci() {
    obuciPsa(this.dog, this.progress.equipped, izgledPsa(this.ukrasi ? this.ukrasi.st : popraviUkrase(this.progress.ukrasi)));
  }

  equipItem(id) {
    const it = ITEMS[id];
    if (!it) return;
    if (!this.progress.inventory.equipment.includes(id)) return;
    if (!this.oprema.provjeriNosenje(id)) return;
    this.progress.equipped[it.slot] = id;
    this.obuci();
    this.audio.success();
    this.ui.toast({ icon: it.icon, title: `Nosiš: ${it.name}`, text: it.desc });
    this.checkAchievements();
    this.updateHud(true);
    this.saveSoon();
    // torba ostaje otvorena da igrač odmah vidi nove statse i može dalje slagati opremu
    if (this.ui.el.invModal && !this.ui.el.invModal.classList.contains('hidden')) this.openInventory(true);
  }

  /** Više stvari odjednom (gumb „Obuci najjače” u torbi). */
  equipItems(ids) {
    const nove = ids.filter((id) => ITEMS[id] && this.progress.inventory.equipment.includes(id) && this.oprema.provjeriNosenje(id));
    if (!nove.length) return;
    for (const id of nove) this.progress.equipped[ITEMS[id].slot] = id;
    this.obuci();
    this.audio.success();
    this.ui.toast({ icon: '⚡', title: 'Pas nosi najjaču opremu', text: nove.map((id) => ITEMS[id].name).join(', ') });
    this.checkAchievements();
    this.updateHud(true);
    this.saveSoon();
    this.openInventory(true);
  }

  unequipSlot(slot) {
    if (!this.progress.equipped[slot]) return;
    delete this.progress.equipped[slot];
    this.obuci();
    this.audio.ui();
    this.updateHud(true);
    this.saveSoon();
    this.openInventory(true);
  }

  consumeTreat(id, torba = true) {
    const inv = this.progress.inventory;
    if (!inv.treats[id]) return;
    const tr = TREATS[id];
    const saved = Math.random() < (this.zanat?.craft.treatSave || 0);
    if (!saved) inv.treats[id] -= 1;
    if (inv.treats[id] <= 0) delete inv.treats[id];
    // getStats() zamijeni progress.buffs novim nizom, pa se trajanje računa prije upisa
    const until = Date.now() + tr.duration * 1000 * this.getStats().buff;
    this.progress.buffs = [...(this.progress.buffs || []).filter((b) => b.id !== id), { id, until }];
    this.progress.stats.treats = (this.progress.stats.treats || 0) + 1;
    this.dailyEvent('treat');
    const energija = this.izdrzljivost?.pojedi?.(`t:${id}`) || '';
    this.audio.success();
    this.ui.toast({ icon: tr.icon, title: `${tr.name} pojedena`, text: `${tr.desc}${energija ? ` · ${energija}` : ''}${saved ? ' Kuhar Broda: ova ti je ostala u torbi!' : ''}` });
    this.checkAchievements();
    this.updateHud(true);
    this.saveSoon();
    if (torba) this.openInventory(true);
  }

  openInventory(force = false) {
    const data = {
      equipment: this.progress.inventory.equipment,
      treats: this.progress.inventory.treats,
      equipped: this.progress.equipped,
      bagUsed: this.bagUsed(),
      bagCap: this.bagCapacity(),
      oprema: this.oprema,
      collections: this.explore ? this.explore.collectionsView() : [],
      stats: this.getStats(),
      attrs: ATTRS.map((a) => ({ icon: a.icon, short: a.short, name: a.name, total: this.attrTotal(a.id) })),
      attrPoints: this.progress.attrPoints || 0,
      onOpenChar: () => this.openCharacter(true),
      compare: (id) => this.compareEquip(id),
      onAction: (type, id) => {
        if (type === 'equip') this.equipItem(id);
        else if (type === 'unequip') this.unequipSlot(id);
        else if (type === 'consume') this.consumeTreat(id);
      },
    };
    this.ui.toggleInventory(data, force);
  }

  openSkills(force = false) {
    this.zanat.openSkillTree(force);
  }

  openWorkshop(tab) {
    this.zanat.toggle(tab);
  }

  openShop(force = false) {
    const data = {
      bones: this.progress.bones || 0,
      equipment: this.progress.inventory.equipment,
      bagUpgrades: this.progress.bagUpgrades || 0,
      bagCap: this.bagCapacity(),
      bagPrice: BAG.prices[Math.min(this.progress.bagUpgrades || 0, BAG.prices.length - 1)],
      items: SHOP.items,
      treats: SHOP.treats,
      priceOf: (base) => this.shopPrice(base),
      compare: (id) => this.compareEquip(id),
      bagFull: this.bagUsed() >= this.bagCapacity(),
      oprema: this.oprema,
      onBuy: (kind, id, opts) => this.buy(kind, id, opts),
    };
    this.ui.toggleShop(data, force);
  }

  // šarm snižava cijene u trgovini
  shopPrice(base) {
    return Math.max(1, Math.round(base * Math.max(1 - POPUST_NAJVISE, this.getStats().shop)));
  }

  buy(kind, id, { equip = false } = {}) {
    if (kind === 'item' && jeNaden(id)) {
      this.oprema.kupi(id, equip);
    } else if (kind === 'item') {
      const it0 = ITEMS[id];
      if (!it0) return;
      const it = { ...it0, price: this.shopPrice(it0.price) };
      if (this.progress.inventory.equipment.includes(id)) return;
      if ((this.progress.bones || 0) < it.price) {
        this.audio.error();
        this.ui.toast({ icon: '🦴', title: 'Nemaš dovoljno kostiju', text: `Treba ${it.price}.` });
        return;
      }
      if (this.bagUsed() >= this.bagCapacity()) {
        this.ui.toast({ icon: '🎒', title: 'Torba je puna!', text: 'Prvo proširi torbu.' });
        return;
      }
      this.progress.bones -= it.price;
      if (!this.addEquipment(id)) {
        this.progress.bones += it.price;
        return;
      }
      if (equip && this.oprema.provjeriNosenje(id)) {
        this.progress.equipped[it0.slot] = id;
        this.obuci();
        this.ui.toast({ icon: it0.icon, title: `Nosiš: ${it0.name}`, text: it0.desc });
        this.checkAchievements();
      }
      this.audio.success();
    } else if (kind === 'treat') {
      const t0 = SHOP.treats.find((x) => x.id === id);
      if (!t0) return;
      const t = { ...t0, price: this.shopPrice(t0.price) };
      if ((this.progress.bones || 0) < t.price) {
        this.audio.error();
        this.ui.toast({ icon: '🦴', title: 'Nemaš dovoljno kostiju', text: `Treba ${t.price}.` });
        return;
      }
      if (!this.addTreat(id, t.qty)) return;
      this.progress.bones -= t.price;
    } else if (kind === 'bag') {
      if ((this.progress.bagUpgrades || 0) >= BAG.prices.length) return;
      const price = BAG.prices[this.progress.bagUpgrades];
      if ((this.progress.bones || 0) < price) {
        this.audio.error();
        this.ui.toast({ icon: '🦴', title: 'Nemaš dovoljno kostiju', text: `Treba ${price}.` });
        return;
      }
      this.progress.bones -= price;
      this.progress.bagUpgrades += 1;
      this.audio.success();
      this.ui.toast({ icon: '🎒', title: 'Torba proširena!', text: `Sada imaš ${this.bagCapacity()} mjesta.` });
    }
    this.updateHud(true);
    this.saveSoon();
    this.openShop(true);
  }
  // razina 1–50; nakon toga XP puni zvjezdane razine
  get levelInfo() {
    const xp = this.progress.xp || 0;
    let idx = 0;
    while (idx + 1 < LEVELS.length && xp >= LEVELS[idx + 1].xp) idx++;
    const cur = LEVELS[idx];
    const next = LEVELS[idx + 1];
    const z = next ? { n: 0, pct: 0 } : zvijezdeIzXp(LEVELS, xp);
    const pct = next ? (xp - cur.xp) / (next.xp - cur.xp) : z.pct;
    return { level: idx + 1, name: cur.name, pct: Math.max(0, Math.min(1, pct)), zvijezde: z.n, ima: Math.floor(next ? xp - cur.xp : z.pct * ZVIJEZDA_XP), treba: next ? next.xp - cur.xp : ZVIJEZDA_XP };
  }

  // Jedino mjesto gdje pas dobiva XP. Na osnovni XP idu bonus odmora i društva;
  // { bonus: false } za XP koji već ima svoj dnevni limit (Šapa po šapa).
  addXp(n, { bonus = true } = {}) {
    if (!(n > 0)) return;
    const before = this.levelInfo.level;
    const put = this.progress.put;
    const x = bonus ? xpSBonusima(n, { zaliha: put.odmor || 0, drustvo: this.packNearby() }) : { ukupno: n, odmor: 0, drustvo: 0 };
    if (x.odmor) put.odmor = Math.max(0, put.odmor - x.odmor);
    this.progress.xp = (this.progress.xp || 0) + x.ukupno;
    const after = this.levelInfo.level;
    if (after > before) {
      this.progress.skillPoints = (this.progress.skillPoints || 0) + after - before;
      this.progress.attrPoints = (this.progress.attrPoints || 0) + bodoviOsobina(before, after);
      this.progress.levelsSeen = after;
      this.audio.levelUp();
      this.izdrzljivost?.napuni(); // nova razina: pas je opet svjež
      this.moci?.crtajTraku();
    }
    if (after > before) this.oprema?.naRazinu(before, after);
    this.put?.naXp(x, before, after);
    this.updateHud(true);
  }

  unlock(id) {
    if (!id || this.progress.achievements.includes(id)) return;
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a) return;
    this.progress.achievements.push(id);
    this.audio.achievement();
    this.ui.toast({ icon: a.icon, title: `Postignuće: ${a.name}`, text: a.desc, kind: 'ach', usput: true });
    this.updateHud(true);
    this.saveSoon();
  }

  checkAchievements() {
    const cityQuests = ALL_QUESTS.filter((q) => (q.region || 'brod') === 'brod');
    const doneCity = cityQuests.filter((q) => this.progress.quests[q.id]?.status === 'done').length;
    if (doneCity >= 1) this.unlock('prvi_korak');
    if (doneCity >= cityQuests.length) this.unlock('sveznalica');
    if (this.progress.pickedBones.length >= 20) this.unlock('skupljac');
    if ((this.progress.stats.barks || 0) >= 25) this.unlock('lajavac');
    if ((this.progress.stats.sprint || 0) >= 1000) this.unlock('trkac');
    if (this.remotes.size > 0) this.unlock('copor');
    if (ZONES.every((z) => this.progress.visited.includes(z.id))) this.unlock('istrazivac');
    if (POLOJ_ZONES.every((z) => this.progress.visited.includes(z.id))) this.unlock('polojar');
    if (this.progress.inventory.equipment.length >= 5) this.unlock('opremljen');
    if (EQUIP_SLOTS.every((s) => this.progress.equipped[s.id])) this.unlock('modna_ikona');
    if ((this.progress.stats.treats || 0) >= 5) this.unlock('sladokusac');
    if (this.progress.flags.trainingDone) this.unlock('trener');
    if (this.progress.quests.sovine_zagonetke?.status === 'done') this.unlock('mudrac');
    if (this.progress.quests.brodska_noc?.status === 'done') this.unlock('posada');
    if (this.progress.flags.visitedPoloj) this.unlock('putnik');
    if (this.progress.flags.visitedRamarin) this.unlock('rancer');
    if (this.progress.quests.bikerska_kolona?.status === 'done') this.unlock('biker');
    if (this.progress.quests.jahanje?.status === 'done') this.unlock('jahac');
    if (this.progress.quests.letacki_ispit?.status === 'done') this.unlock('pilot');
    if (this.progress.quests.koze?.status === 'done') this.unlock('kozar');
    if ((this.progress.stats.sportWins || 0) > 0) this.unlock('sportas');
    if (this.linked) this.unlock('povezan');
    if ((this.progress.stats.realWalkKm || 0) >= 10) this.unlock('setac');
    if ((this.progress.stats.crafted || 0) >= 1) this.unlock('majstor');
    if ((this.progress.stats.gifts || 0) >= 1) this.unlock('darezljiv');
  }

  updateHud(force = false) {
    if (!force && this.time - this.lastHud < 0.25) return;
    this.lastHud = this.time;
    const lv = this.levelInfo;
    const got = this.progress.achievements.length;
    const done = Object.values(this.progress.quests).filter((q) => q.status === 'done').length;
    this.ui.setHud({
      dogId: this.dogId,
      name: this.playerName,
      level: lv.level,
      levelName: lv.name,
      attrPoints: this.progress.attrPoints || 0,
      skillPoints: this.progress.skillPoints || 0,
      xpPercent: lv.pct,
      zvijezde: lv.zvijezde,
      pocetnik: this.pocetnik,
      region: this.region,
      ceka: this.put?.ceka || 0,
      bones: this.progress.bones || 0,
      achGot: got,
      achTotal: ACHIEVEMENTS.length,
      questDone: done,
      questTotal: ALL_QUESTS.length,
      bagUsed: this.bagUsed(),
      bagCap: this.bagCapacity(),
    });
  }

  isRevealed() {
    if (this.time < this.revealUntil) return true;
    const st = this.getStats();
    return st.flags.has('read') || st.flags.has('night');
  }

  createPlate(x, z, color = 0xffce7a) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.16, 20), new THREE.MeshLambertMaterial({ color: 0x6b5a44 }));
    base.position.y = 0.08;
    base.receiveShadow = true;
    g.add(base);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.06, 20), new THREE.MeshBasicMaterial({ color }));
    top.position.y = 0.18;
    g.add(top);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.8, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    g.add(ring);
    g.position.set(x, this.world.groundHeight(x, z), z);
    this.scene.add(g);
    return g;
  }

  createBell(x, z, color = 0xffce7a) {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.6, 7), new THREE.MeshLambertMaterial({ color: 0x5a432c }));
    post.position.y = 1.3;
    post.castShadow = true;
    g.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), new THREE.MeshLambertMaterial({ color: 0x5a432c }));
    arm.position.set(0.45, 2.55, 0);
    g.add(arm);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 10), new THREE.MeshLambertMaterial({ color, emissive: 0x4a3200, emissiveIntensity: 0.4 }));
    bell.position.set(0.9, 2.3, 0);
    g.add(bell);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.6, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    g.add(ring);
    g.position.set(x, this.world.groundHeight(x, z), z);
    this.scene.add(g);
    return g;
  }

  // ------------------------------------------------------------ quest vizuali
  refreshQuestVisuals() {
    for (const g of this.objectiveGroups) this.scene.remove(g);
    this.objectiveGroups = [];
    this.objectives = [];

    for (const q of ALL_QUESTS) {
      const st = this.progress.quests[q.id];
      if (!st) continue;
      // što je pas objesio ili zalijepio, ostaje na svom mjestu i kad je quest gotov
      q.steps.forEach((s, k) => {
        if (!s.ostaje || stepRegion(q, s) !== this.region) return;
        s.spots.forEach((p, i) => {
          if (st.status !== 'done' && st.step <= k && !st.collected?.[k]?.[i]) return;
          const g = stvoriPredmet(s.ostaje).grupa;
          g.position.set(p.x, this.world.groundHeight(p.x, p.z), p.z);
          this.scene.add(g);
          this.objectiveGroups.push(g);
        });
      });
      if (st.status !== 'active') continue;
      const stepIndex = st.step;
      const step = q.steps[stepIndex];
      if (!step || stepRegion(q, step) !== this.region) continue;
      const collected = st.collected[stepIndex] || [];

      if (step.type === 'spots' || step.type === 'dig' || step.type === 'hiddenSpots') {
        const hidden = step.type === 'hiddenSpots';
        step.spots.forEach((spot, i) => {
          if (collected[i]) return;
          const g = createSpotMarker(spot.label, hidden ? 0x7fc5d0 : step.type === 'dig' ? 0xc9a061 : 0xffce7a, { kopa: step.type === 'dig' });
          const gy = this.world.groundHeight(spot.x, spot.z);
          g.position.set(spot.x, gy, spot.z);
          g.visible = !hidden || this.isRevealed();
          this.scene.add(g);
          this.objectiveGroups.push(g);
          this.objectives.push({ kind: step.type, questId: q.id, index: i, x: spot.x, z: spot.z, label: spot.label, group: g, stepIndex, hidden });
        });
      } else if (step.type === 'dostava') {
        this.koraci.vizuali(q, step, stepIndex);
      } else if (step.type === 'bark') {
        step.targets.forEach((t, i) => {
          if (collected[i]) return;
          const g = step.visual === 'birds' ? createBirdFlock() : createShadow();
          const gy = this.world.groundHeight(t.x, t.z);
          g.position.set(t.x, gy, t.z);
          this.scene.add(g);
          this.objectiveGroups.push(g);
          this.objectives.push({ kind: 'bark', questId: q.id, index: i, x: t.x, z: t.z, label: step.label || 'sjena', group: g, stepIndex, minBark: step.minBark });
        });
      } else if (step.type === 'reach') {
        const g = createBeacon(0x7ac77d);
        g.position.set(step.x, this.world.groundHeight(step.x, step.z), step.z);
        this.scene.add(g);
        this.objectiveGroups.push(g);
        this.objectives.push({ kind: 'reach', questId: q.id, index: 0, x: step.x, z: step.z, label: step.title, group: g, stepIndex, radius: step.r });
      } else if (step.type === 'ride') {
        step.spots.forEach((spot, i) => {
          if (collected[i]) return;
          const g = createSpotMarker('kontrolna točka', 0xffce7a);
          const gy = this.world.groundHeight(spot.x, spot.z);
          g.position.set(spot.x, gy, spot.z);
          this.scene.add(g);
          this.objectiveGroups.push(g);
          this.objectives.push({ kind: 'ride', questId: q.id, index: i, x: spot.x, z: spot.z, label: 'kontrolna točka', group: g, stepIndex });
        });
      } else if (step.type === 'trail') {
        // trag šapica: vidi se sljedeća točka i dvije iza nje; F ih jače osvijetli
        const done = collected.filter(Boolean).length;
        for (let k = 0; k < 3; k++) {
          const i = done + k;
          const pt = step.points[i];
          if (!pt) break;
          const prev = step.points[i - 1] || { x: pt.x - 1, z: pt.z };
          const g = createPawTrail(Math.atan2(pt.x - prev.x, pt.z - prev.z), k === 0);
          g.position.set(pt.x, this.world.groundHeight(pt.x, pt.z) + 0.12, pt.z);
          g.userData.trailRank = k;
          this.scene.add(g);
          this.objectiveGroups.push(g);
          if (k === 0) this.objectives.push({ kind: 'trail', questId: q.id, index: i, x: pt.x, z: pt.z, label: step.label || 'trag', group: g, stepIndex, radius: 2.8 });
        }
      } else if (step.type === 'coopPlates') {        step.plates.forEach((p, i) => {
          const g = this.createPlate(p.x, p.z, i === 0 ? 0xffce7a : 0x7ac77d);
          this.objectiveGroups.push(g);
          this.objectives.push({ kind: 'coopPlate', questId: q.id, index: i, x: p.x, z: p.z, label: 'daska', group: g, stepIndex });
        });
      } else if (step.type === 'coopBark') {
        step.bells.forEach((b, i) => {
          const g = this.createBell(b.x, b.z, i === 0 ? 0xffce7a : 0x7ac77d);
          this.objectiveGroups.push(g);
          this.objectives.push({ kind: 'coopBell', questId: q.id, index: i, x: b.x, z: b.z, label: 'zvono', group: g, stepIndex });
        });
      } else if (step.type === 'herd' || step.type === 'flock') {
        // svjetlo i natpis na ulazu u tor/dvorište, da se odmah vidi kamo tjerati životinje
        const flock = step.type === 'herd' ? this.goatFlock : this.chickens;
        const at = flock.gateFront();
        const g = createBeacon(0x7ac77d);
        g.scale.setScalar(0.75);
        g.position.set(at.x, this.world.groundHeight(at.x, at.z), at.z);
        const tag = makeNameTag(step.type === 'herd' ? '⬇ ULAZ U TOR ⬇' : '⬇ ULAZ U DVORIŠTE ⬇', '#7ac77d');
        tag.position.y = 3.6 / 0.75;
        tag.scale.multiplyScalar(1.6 / 0.75);
        g.add(tag);
        this.scene.add(g);
        this.objectiveGroups.push(g);
      } else if (step.type === 'coopCenter') {
        const g = createBeacon(0x7ac77d);
        g.position.set(step.x, this.world.groundHeight(step.x, step.z), step.z);
        this.scene.add(g);
        this.objectiveGroups.push(g);
        this.objectives.push({ kind: 'coopCenter', questId: q.id, index: 0, x: step.x, z: step.z, label: 'sredina mosta', group: g, stepIndex, radius: step.r });
      }
    }
  }

  getQuestTargets() {
    const out = [];
    for (const o of this.objectives) {
      if (o.hidden && !this.isRevealed()) continue;
      out.push({ x: o.x, z: o.z });
    }
    for (const q of ALL_QUESTS) {
      const st = this.progress.quests[q.id];
      if (!st || st.status !== 'active') continue;
      const step = q.steps[st.step];
      if (!step || stepRegion(q, step) !== this.region) continue;
      if (step.type === 'talk') {
        const n = NPC_BY_ID[step.npc || q.giver];
        if (n) out.push({ x: n.x, z: n.z });
      } else if (step.type === 'talkMany') {
        for (const id of step.targets) {
          if (st.talked?.includes(id)) continue;
          const n = NPC_BY_ID[id];
          if (n) out.push({ x: n.x, z: n.z });
        }
      } else if (step.type === 'zvijezda') {
        out.push(this.zvijezde?.cilj(step) || { x: step.x, z: step.z });
      } else if (step.type === 'dostava') {
        out.push(this.koraci.cilj(q, step));
      } else if (step.type === 'izbor' || step.type === 'donesi') {
        const n = NPC_BY_ID[step.npc || q.giver];
        if (n) out.push({ x: n.x, z: n.z });
      } else if (step.type === 'riddle' || step.type === 'memory' || step.type === 'sports') {
        const n = NPC_BY_ID[q.giver];
        if (n) out.push({ x: n.x, z: n.z });
      } else if (step.type === 'herd') {
        out.push(this.goatFlock.gateFront());
      } else if (step.type === 'flock') {
        out.push(this.chickens.penCenter());
      } else if (step.type === 'convoy' && this.convoy) {
        const wp = this.convoy.waypoints[this.convoy.index];
        if (wp) out.push({ x: wp.x, z: wp.z });
      }
    }
    return out;
  }

  // ------------------------------------------------------------ NPC markeri
  /** Oznaka iznad lika i na kartama: { kind: '?' | '!' | '★' | '!s' | null, quest }. Vrijedi i za likove u drugim krajevima. */
  oznakaLika(npc) {
    // aktivni korak bilo kojeg questa koji traži ovog lika
    for (const q of this.activeQuests()) {
      const st = this.progress.quests[q.id];
      const step = q.steps[st.step];
      if (!step) continue;
      if (['talk', 'riddle', 'memory', 'izbor', 'donesi'].includes(step.type) && (stepNpcId(q, step) === npc.id || (step.type === 'talk' && step.alt?.includes(npc.id)))) return { kind: '?', quest: q.id };
      if (step.type === 'talkMany' && step.targets.includes(npc.id) && !(st.talked || []).includes(npc.id)) return { kind: '?', quest: q.id };
    }
    // vlasnik izgubljene stvari koju pas nosi
    if (this.explore?.carrying()?.owner === npc.id) return { kind: '?', quest: null };
    // novi quest: glavna priča (plavi !) > finale (★) > obični (!)
    let naj = { kind: null, quest: null };
    let rank = 0;
    for (const q of QUESTS_BY_GIVER[npc.id] || []) {
      if (this.progress.quests[q.id] || !meetsRequire(q, this.progress)) continue;
      const r = q.story ? 3 : q.finale ? 2 : 1;
      if (r <= rank) continue;
      rank = r;
      naj = { kind: q.story ? '!s' : q.finale ? '★' : '!', quest: q.id };
    }
    return naj;
  }

  refreshNpcMarkers() {
    for (const entry of this.npcs) {
      const npc = entry.npc;
      const active = entry.region === this.region && this.npcVisible(npc);
      entry.mesh.visible = active;
      entry.wrap.visible = entry.imaOznaku = active;
      if (!active) {
        entry.markerKind = null;
        for (const s of Object.values(entry.sprites)) s.visible = false;
        continue;
      }
      const { kind } = this.oznakaLika(npc);
      if (kind !== entry.markerKind) {
        entry.markerKind = kind;
        for (const [k, s] of Object.entries(entry.sprites)) s.visible = k === kind;
      }
    }
  }

  updateTracker() {
    const items = [];
    const usput = []; // događaji sa strane stoje iza zadatka koji pas radi
    if (this.activity) {
      const a = this.activity;
      const left = Math.max(0, Math.ceil(a.endsAt - this.time));
      let text = '';
      let prog = 0;
      if (a.type === 'fetch') { text = `Loptica: ${a.round}/5 · ${left}s`; prog = a.round / 5; }
      else if (a.type === 'race') { text = `Utrka: ti ${a.cp}/5 · koza ${a.goatCp}/5 · ${left}s`; prog = a.cp / 5; }
      else if (a.type === 'swim') { text = `Plivanje: bova ${a.cp}/3 · ${left}s`; prog = a.cp / 3; }
      else if (a.type === 'arena') { text = `Arena: obruč ${a.cp}/5 · ${left}s`; prog = a.cp / 5; }
      items.push({ title: `${SPORTS[a.type]?.icon || '🏟️'} ${SPORTS[a.type]?.name || 'Igra'}`, step: text, progress: prog });
    }
    for (const [i, fn] of (this.trackerProviders || []).entries()) {
      const it = cuvar.korak(`tvoj put ${i}`, fn);
      if (it) (it.usput ? usput : items).push(it);
    }
    if (this.training) {
      const left = Math.max(0, Math.ceil(this.training.endsAt - this.time));
      items.push({ title: '🏃 Trening', step: `Obruč ${this.training.index + 1}/${TRAINING.hoops.length} · ${left}s`, progress: this.training.index / TRAINING.hoops.length });
    }
    this.ensureSelectedQuest();
    const sel = this.progress.selectedQuest;
    const questItems = [];
    this._trkPts = new Map();
    for (const q of ALL_QUESTS) {
      const st = this.progress.quests[q.id];
      if (!st || st.status !== 'active') continue;
      const step = q.steps[st.step];
      if (!step) continue;
      if (stepRegion(q, step) !== this.region && q.id !== sel) continue;
      let progress = 0;
      const sad = this.korakSad(q, st);
      let text = stepText(q, sad, st);
      if (sad !== st.step) text += ' · vrata su se opet zatvorila';
      if (step.type === 'riddle') {
        const n = st.riddleIndex || 0;
        text = `${step.title} (${n}/${step.count})`;
        progress = n / step.count;
      } else if (step.type === 'memory') {
        text = step.title;
      } else if (step.type === 'talkMany') {
        progress = (st.talked?.length || 0) / step.count;
      } else if (step.type === 'sports') {
        const n = (st.sportsDone || []).length;
        text = `${step.title} (${n}/${step.count})`;
        progress = n / step.count;
      } else if (step.type === 'herd') {
        const n = this.goatFlock.count();
        text = `${step.title} (${n}/${step.count})`;
        progress = n / step.count;
      } else if (step.type === 'flock') {
        const n = this.chickens.count();
        text = `${step.title} (${n}/${step.count})`;
        progress = n / step.count;
      } else if (step.type === 'ride') {
        const arr = st.collected[st.step] || [];
        const n = arr.filter(Boolean).length;
        text = `${step.title} (${n}/${step.count})`;
        progress = n / step.count;
        if (!this.mounted) text += ' · uzjaši konja';
      } else if (step.type === 'convoy') {
        const c = this.convoy;
        text = c ? `${step.title} · ${c.index + 1}/${c.waypoints.length}` : step.title;
        progress = c ? c.index / Math.max(1, c.waypoints.length) : 0;
      } else if (['spots', 'dig', 'bark', 'hiddenSpots', 'trail'].includes(step.type)) {
        const arr = st.collected[st.step] || [];
        progress = arr.filter(Boolean).length / step.count;
      } else if (step.type === 'coopPlates' || step.type === 'coopCenter') {
        const players = this.playersInRegion();
        progress = Math.min(1, this.coopTimer / (step.hold || 3));
        text = `${step.title} · ${this.coopTimer.toFixed(1)}/${step.hold || 3}s`;
        if (players < 2) text += ' · Bundaš pomaže';
      } else if (step.type === 'coopBark') {
        text = `${step.title}${this.playersInRegion() < 2 ? ' · zalaj kod svog zvona, Bundaš kod drugog' : ''}`;
      }
      const selected = q.id === sel;
      const igra = selected && this.igrice?.zaKorak(step) ? this.igrice.redak() : null;
      if (igra) ({ step: text, progress } = igra);
      // udaljenost i smjer za svaki quest (ravna crta do cilja; praćenom smjer popravi updateTrackerArrows)
      const where = this.questWhere(q);
      questItems.push({ id: q.id, title: q.story ? `📖 ${q.title}` : q.title, step: text, how: selected && !igra ? stepHow(q, sad) : '', progress, selected, story: !!q.story, ...where });
    }
    // glavna priča još nije počela: pokaži kamo ići
    const sn = this.storyNextGiver();
    const sl = sn ? null : this.storyNextLocked();
    if (sl) {
      questItems.push({ id: null, title: `📖 Glavna priča · ${sl.quest.story}/5`, step: this.storyBlockHint(sl.quest), progress: 0, selected: false, story: true });
    }
    if (sn) {
      const gReg = sn.region;
      const where = gReg !== this.region ? { far: REGION_INFO[gReg]?.short || gReg } : sn.giver ? this.whereTo(sn.giver.x, sn.giver.z) : {};
      if (gReg === this.region && sn.giver) this._trkPts.set('_story', { x: sn.giver.x, z: sn.giver.z });
      questItems.push({ id: null, title: `📖 Glavna priča · ${sn.quest.story}/5`, step: `${sn.quest.story === 1 ? `Nađi: ${sn.giver?.name || ''}. Treba tvoj njuh` : `${sn.giver?.name || ''} ima novo poglavlje`}: „${sn.quest.title}”`, how: gReg === this.region ? keyText('Slijedi strelicu ili pritisni [F] za trag, a kod lika pritisni [E].') : this.kakoDo(gReg), progress: 0, selected: !questItems.some((qi) => qi.selected), story: true, ...where });
    }
    // „Što sada?”: odabrani prijedlog, ili sam predloži kad pas nema nijedan zadatak
    const vod = this.vodicCilj();
    if (vod) {
      const here = vod.kraj === this.region;
      if (here) this._trkPts.set('_vodic', { x: vod.x, z: vod.z });
      questItems.push({ id: null, vodic: true, odabran: !!this.putokaz, title: `💡 Što sada: ${vod.naslov}`, step: vod.korak, tid: '_vodic', how: here ? keyText(`Slijedi strelicu ili pritisni [F] za trag, a ${vod.cilj ? 'na mjestu' : 'kod lika'} pritisni [E].`) : this.kakoDo(vod.kraj), progress: 0, selected: !questItems.some((qi) => qi.selected), ...(here ? this.whereTo(vod.x, vod.z) : { far: REGION_INFO[vod.kraj]?.short || vod.kraj }) });
    }
    const glavni = questItems.find((it) => it.selected);
    this._trkSel = glavni ? glavni.tid || glavni.id || '_story' : null;
    // kao u velikim RPG-ovima: najbliži quest gore, questovi u drugim krajevima na dnu
    const sortMode = this.ui.trackerSort?.() || 'dist';
    // ono što je igrač upravo odabrao s „Vodi me” stoji prvo
    const key = (it) => (it.odabran ? -1 : it.dist != null ? it.dist : it.far ? 1e7 : 1e6);
    questItems.sort((a, b) => (sortMode === 'sel' ? (b.selected ? 1 : 0) - (a.selected ? 1 : 0) : 0) || key(a) - key(b));
    const MAX = 6;
    const shown = [...items, ...questItems.slice(0, 1), ...usput, ...questItems.slice(1)].slice(0, Math.max(MAX, items.length + usput.length + 1));
    // praćeni quest se uvijek vidi, i kad je daleko ili u drugom kraju
    const selIt = questItems.find((it) => it.selected);
    if (selIt && !shown.includes(selIt)) shown[shown.length - 1] = selIt;
    const shownIds = new Set(shown.map((it) => it.id).filter(Boolean));
    const hiddenHere = questItems.filter((it) => it.id && !shownIds.has(it.id)).length;
    const others = this.activeQuests().filter((q) => !questItems.some((it) => it.id === q.id)).length;
    const foot = [hiddenHere > 0 ? `+${hiddenHere} dalje` : '', others > 0 ? `+${others} u drugim krajevima` : ''].filter(Boolean).join(' · ');
    this.ui.setTracker(shown, foot ? `${foot} · Q` : '');
    if (this.ui.questDetailId) this.refreshQuestDetail();
  }

  // strelice u trackeru prate okretanje kamere (cilj se računa svakih 0,6 s, smjer češće)
  updateTrackerArrows() {
    const pts = this._trkPts;
    if (!pts?.size) return;
    const fresh = new Map();
    for (const [id, p] of pts) fresh.set(id, this.whereTo(p.x, p.z));
    const glavni = fresh.get(this._trkSel);
    if (glavni && glavni.dist >= 6) {
      const n = this.skretanje(pts.get(this._trkSel));
      if (n) glavni.ang = this.whereTo(n.x, n.z).ang;
    }
    this.ui.setTrackerArrows(fresh);
  }

  // Strelica praćenog zadatka vodi do prvog skretanja na putu, kao i njuška: ravna crta bi psa
  // vodila u ogradu ili kuću. Na sporom uređaju put se traži rjeđe (razmak raste s cijenom).
  skretanje(cilj) {
    const s = this._skret;
    const isti = s && s.x === cilj.x && s.z === cilj.z && s.region === this.region;
    if (isti && this.time < s.opet) return s.n;
    const t = performance.now();
    const st = this.navStep(cilj.x, cilj.z);
    this._skret = { x: cilj.x, z: cilj.z, region: this.region, n: { x: st.x, z: st.z }, opet: this.time + Math.max(0.6, (performance.now() - t) * 0.06) };
    return this._skret.n;
  }

  // udaljenost (m) i smjer strelice u odnosu na kameru (stupnjevi, 0 = ravno naprijed, + = desno)
  whereTo(x, z) {
    const dx = x - this.pos.x;
    const dz = z - this.pos.z;
    const sy = Math.sin(this.yaw);
    const cy = Math.cos(this.yaw);
    const fwd = -dx * sy - dz * cy;
    const right = dx * cy - dz * sy;
    return { dist: Math.round(Math.hypot(dx, dz)), ang: Math.round((Math.atan2(right, fwd) * 180) / Math.PI) };
  }

  questWhere(q) {
    const t = this.questTarget(q, false);
    if (!t) return {};
    if (t.region !== this.region) return { far: REGION_INFO[t.region]?.short || t.region };
    this._trkPts?.set(q.id, { x: t.x, z: t.z });
    return this.whereTo(t.x, t.z);
  }

  // ------------------------------------------------------------ detalji questa (klik u trackeru)
  questDetailInfo(id) {
    const q = QUEST_BY_ID[id];
    if (!q) return null;
    const st = this.progress.quests[id];
    const active = st?.status === 'active';
    const step = active ? q.steps[st.step] : null;
    const giver = NPC_BY_ID[q.giver];
    const giverRegion = giver?.region || q.region || 'brod';
    const zoneIn = (region, x, z) => {
      const w = region === this.region ? this.world : this.worlds?.[region];
      try { return w?.zoneAt?.(x, z)?.name || ''; } catch { return ''; }
    };
    const t = active ? this.questTarget(q, false) : null;
    let loc = null;
    if (t) {
      const here = t.region === this.region;
      const w = here ? this.whereTo(t.x, t.z) : null;
      loc = {
        label: t.label,
        region: REGION_INFO[t.region]?.name || t.region,
        regionIcon: REGION_INFO[t.region]?.icon || '',
        zone: zoneIn(t.region, t.x, t.z),
        here,
        dist: w?.dist,
        ang: w?.ang,
        compass: here ? compassWord(t.x - this.pos.x, t.z - this.pos.z) : '',
      };
    }
    const steps = q.steps.map((s, i) => ({
      text: stepText(q, i, st),
      done: !!st && (st.status === 'done' || i < st.step),
      current: active && i === st.step,
    }));
    let progress = 0;
    if (active && step) {
      const arr = st.collected?.[st.step];
      if (Array.isArray(arr) && step.count) progress = arr.filter(Boolean).length / step.count;
      else if (step.type === 'talkMany') progress = (st.talked?.length || 0) / step.count;
      else if (step.type === 'sports') progress = (st.sportsDone || []).length / step.count;
      else if (step.type === 'riddle') progress = (st.riddleIndex || 0) / step.count;
      else if (step.type === 'herd') progress = this.goatsInPen() / step.count;
      else if (step.type === 'flock') progress = this.chickens.count() / step.count;
    }
    return {
      id,
      title: q.title,
      story: q.story || 0,
      status: st?.status || 'new',
      text: this.ui.rod(st?.status === 'done' ? q.done : q.text),
      giver: giver ? { name: giver.name, region: REGION_INFO[giverRegion]?.short || giverRegion, zone: zoneIn(giverRegion, giver.x, giver.z) } : null,
      steps,
      how: active ? stepHow(q, st.step) : '',
      progress: Math.min(1, progress),
      loc,
      reward: q.reward,
      selected: this.progress.selectedQuest === id,
    };
  }

  openQuestDetail(id) {
    const info = this.questDetailInfo(id);
    if (!info) return;
    this.audio.ui();
    this.ui.showQuestDetail(info);
  }

  refreshQuestDetail() {
    const info = this.questDetailInfo(this.ui.questDetailId);
    if (info) this.ui.showQuestDetail(info, true);
  }

  // ------------------------------------------------------------ interakcija
  nearestNpc() {
    let best = null;
    let bestD = INTERACT_NPC;
    for (const entry of this.npcs) {
      if (entry.region !== this.region || !entry.mesh.visible) continue;
      const d = Math.hypot(entry.mesh.position.x - this.pos.x, entry.mesh.position.z - this.pos.z);
      if (d < bestD) {
        bestD = d;
        best = entry;
      }
    }
    return best;
  }

  nearestObjective(maxDist = INTERACT_SPOT) {
    let best = null;
    let bestD = maxDist;
    for (const o of this.objectives) {
      if (o.hidden && !this.isRevealed()) continue;
      if (o.kind === 'coopPlate' || o.kind === 'coopBell' || o.kind === 'coopCenter' || o.kind === 'ride') continue;
      const d = Math.hypot(o.x - this.pos.x, o.z - this.pos.z);
      if (d < bestD) {
        bestD = d;
        best = o;
      }
    }
    return best;
  }

  nearestChest() {
    let best = null;
    let bestD = INTERACT_CHEST;
    for (const c of this.chests) {
      if (c.opened || c.region !== this.region || !c.mesh.visible) continue;
      const d = Math.hypot(c.x - this.pos.x, c.z - this.pos.z);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }

  // Sve s čime pas može nešto napraviti tipkom E, od najbližeg prema dalje.
  // Isti popis koriste i natpis na ekranu i sama radnja, pa E uvijek radi ono što piše.
  interactionCandidates() {
    if (this.letenje?.vozi) return this.letenje.interactions(); // iz zraka se ne dohvaća ništa na tlu
    const out = [];
    const near = (x, z) => Math.hypot(x - this.pos.x, z - this.pos.z);
    const horse = this.nearestHorse();
    if (horse) out.push({ d: near(horse.mesh.position.x, horse.mesh.position.z), prompt: `jahanje · ${horse.name}`, run: () => this.mountHorse(horse) });
    const chest = this.nearestChest();
    if (chest) out.push({ d: near(chest.x, chest.z), prompt: 'otvori škrinju', run: () => this.openChest(chest) });
    const obj = this.nearestObjective();
    if (obj) {
      const verb = obj.kind === 'dig' ? 'iskopaj' : obj.kind === 'bark' ? 'laj na' : 'pretraži';
      out.push({ d: near(obj.x, obj.z) - 0.01, prompt: `${verb} · ${obj.label}`, run: () => this.collectObjective(obj) });
    }
    const npcEntry = this.nearestNpc();
    // lik koji baš sada čeka psa (upitnik) ide prije ploče mini igre ili bunara pokraj njega,
    // a lik s novim questom (uskličnik) kad pas stoji bliže njemu nego sredini ploče
    // (osim kad je pas stigao na mjesto koje traži odabrani quest: tada ga novi quest ne prekida)
    // Lik koji sada ništa ne treba ustupa mjesto zastavici ili ploči pokraj sebe kad quest traži baš nju.
    const naMjestu = npcEntry && npcEntry.markerKind !== '?' && !this.igrice?.run && this.naMjestuQuesta();
    const prednost = naMjestu ? (npcEntry.markerKind === '!' ? 0 : -4) : { '?': 2.5, '!': 1.2 }[npcEntry?.markerKind] || 0;
    if (npcEntry) out.push({ d: near(npcEntry.npc.x, npcEntry.npc.z) - prednost, prompt: `razgovor · ${npcEntry.npc.name}`, run: () => this.talk(npcEntry) });
    for (const it of this.extraInteractions()) out.push(it);
    out.sort((a, b) => a.d - b.d);
    return out;
  }

  /** Stoji li pas na mjestu koje traži korak odabranog questa (ploča, stroj, start igre), a ne kod lika. */
  naMjestuQuesta() {
    const q = QUEST_BY_ID[this.progress.selectedQuest];
    const st = q && this.progress.quests[q.id];
    const s = st?.status === 'active' ? q.steps[st.step] : null;
    return s?.type === 'flag' && s.x != null && (s.region || 'brod') === this.region && Math.hypot(s.x - this.pos.x, s.z - this.pos.z) < 4;
  }

  // Dodatne radnje (kopanje, mini golf, izgubljene stvari…). Svaki sustav dodaje svoje.
  extraInteractions() {
    const out = [];
    for (const [i, fn] of (this.interactionProviders || []).entries()) {
      const r = cuvar.korak(`radnje ${i}`, fn);
      if (Array.isArray(r)) out.push(...r);
      else if (r) out.push(r);
    }
    return out;
  }

  updatePrompt() {
    if (!this.started || this.ui.dialogueOpen || this.traveling) {
      this.ui.prompt(null);
      return;
    }
    if (this.vlak?.sjedim) {
      this.ui.prompt(null);
      return;
    }
    if (this.mounted) {
      this.ui.prompt(`sjaši s ${this.mounted.gen || this.mounted.name}${tipkaUZagradi()}`);
      return;
    }
    if (this.digging) {
      this.ui.prompt('kopaš… <span style="opacity:.55">(pomakni se za prekid)</span>');
      return;
    }
    const best = this.interactionCandidates()[0];
    if (best) {
      this.ui.prompt(best.prompt + tipkaUZagradi());
      return;
    }
    const shadowNear = this.objectives.find((o) => o.kind === 'bark' && Math.hypot(o.x - this.pos.x, o.z - this.pos.z) < 9);
    if (shadowNear) {
      this.ui.prompt(`<b>${keyText('[B]')}</b> laj na: ${shadowNear.label || 'sjenu'}`);
      return;
    }
    this.ui.prompt(null);
  }

  interact() {
    if (this.ui.dialogueOpen || this.traveling) return;
    if (this.vlak?.sjedim) {
      this.vlak.sidji();
      return;
    }
    if (this.mounted) {
      this.dismountHorse(false);
      return;
    }
    const best = this.interactionCandidates()[0];
    if (best) {
      best.run();
      return;
    }
    const near = this.objectives.find((o) => o.kind === 'bark' && Math.hypot(o.x - this.pos.x, o.z - this.pos.z) < 9);
    if (near) {
      this.ui.toast({ icon: '👻', title: `${near.label[0].toUpperCase()}${near.label.slice(1)}: tu ${izvorno(near.label) === 'svrake' ? 'su' : 'je'}!`, text: 'Pritisni B i zalaj iz sve snage.' });
    }
  }

  /** Rečenica za obični razgovor: lik ne ponovi ništa dok ne izgovori sve što zna. */
  novaRecenica(id, sve) {
    const receno = ((this._receno ||= {})[id] ||= []);
    let ostalo = sve.filter((r) => !receno.includes(r));
    if (!ostalo.length) {
      const zadnja = receno.at(-1);
      receno.length = 0;
      ostalo = sve.length > 1 ? sve.filter((r) => r !== zadnja) : sve;
    }
    const r = ostalo[Math.floor(Math.random() * ostalo.length)];
    receno.push(r);
    return r;
  }

  talk(entry) {
    const npc = entry.npc;
    // okreni lika prema psu
    entry.mesh.rotation.y = Math.atan2(this.pos.x - npc.x, this.pos.z - npc.z);
    this.sugovornik = entry.mesh;
    this.zadnjiSugovornik = entry;
    this.dailyEvent('razgovor', 1, npc.id);
    const self = this;
    // pas nosi stvar koju je ovaj lik izgubio
    if (this.explore?.handleTalk(npc)) return;

    if (npc.training) {
      this.openTrainingDialogue(npc);
      return;
    }
    if (npc.shop) {
      this.openShop();
      return;
    }
    // prijevoznik koji ima i quest (Đuro u Vinogorju): kad ima posla za psa, prvo quest
    if (npc.travel && !entry.markerKind && (!npc.travelFlag || this.progress.flags[npc.travelFlag])) {
      this.openTravelDialogue(npc);
      return;
    }

    // 1) aktivni korak koji traži baš ovog lika (praćeni quest ima prednost)
    const sel = this.progress.selectedQuest;
    const actives = this.activeQuests().sort((a, b) => (b.id === sel ? 1 : 0) - (a.id === sel ? 1 : 0));
    for (const q of actives) {
      const st = this.progress.quests[q.id];
      const step = q.steps[st.step];
      if (!step) continue;
      if (step.type === 'riddle' && q.giver === npc.id) {
        this.startRiddle(q, st);
        return;
      }
      if (step.type === 'memory' && q.giver === npc.id) {
        this.startMemoryPuzzle(q);
        return;
      }
      if (this.koraci.razgovor(npc, q, st, step)) return;
      // alt: isti lik stoji i na drugom mjestu (Iva gore u Tvrđavi i dolje na ulazu u katakombe)
      if (step.type === 'talk' && ((step.npc || q.giver) === npc.id || step.alt?.includes(npc.id))) {
        const last = st.step >= q.steps.length - 1;
        const lines = (Array.isArray(step.lines) ? step.lines : step.lines?.[npc.id])
          || (q.thanks && last ? q.thanks : null)
          || (npc.thanks && npc.thanks.length ? npc.thanks : ['Hvala ti, pas. Brod pamti dobre šape.']);
        this.ui.openDialogue({
          npc,
          questTag: q.story ? `POGLAVLJE ${q.story}` : 'CILJ',
          lines,
          options: [{
            label: step.option || (last ? 'Završi quest' : 'Nastavi'),
            primary: true,
            action: () => {
              self.ui.closeDialogue();
              self.finishStep(q.id);
            },
          }],
        });
        return;
      }
      if (step.type === 'talkMany' && step.targets.includes(npc.id) && !(st.talked || []).includes(npc.id)) {
        this.deliver(npc, q, st);
        return;
      }
    }

    if (npc.sports) {
      this.openSportsMenu(npc);
      return;
    }

    // 2) novi quest (glavna priča prva)
    const candidates = QUESTS_BY_GIVER[npc.id] || [];
    const moze = candidates.filter((q) => !this.progress.quests[q.id] && meetsRequire(q, this.progress));
    const predlozen = this.putokaz || this.vodicAuto?.id; // „Što sada?” je psa poslao baš po ovaj quest
    const available = moze.find((q) => q.id === predlozen) || moze.find((q) => q.lanac) || moze.find((q) => q.zv) || moze[0]; // započeta priča ima prednost pred sporednim questom
    if (available) {
      let lines = (available.id === npc.quest2 && npc.intro2) || (available.id === npc.quest && npc.intro) || available.intro || [available.text];
      if (available.coop && !available.soloOk && this.playersInRegion() < 2) {
        lines = [...lines, 'Sada si {sam|sama}. Ništa zato: povedi psa pomoćnika ili pričekaj prijatelja.'];
      }
      this.ui.openDialogue({
        npc,
        questTag: available.story ? `GLAVNA PRIČA · ${available.story}/5` : available.lanac ? `IZGUBLJENE STRANICE · ${available.lanac}/${KN_UKUPNO}` : available.zv ? this.zvijezde.oznaka(available) : 'QUEST',
        lines,
        options: [
          { label: available.story ? 'Pomoći ću' : 'Prihvati quest', primary: true, action: () => { self.ui.closeDialogue(); self.startQuest(available); } },
          ...(npc.trznica ? [{ label: '🧺 Otvori tržnicu', action: () => { self.ui.closeDialogue(); self.trznice.razgovor(npc); } }] : []),
          ...(npc.zove && self.dogadanja ? [{ label: `${DOGADANJA[npc.zove].icon} ${npc.pocni}`, action: () => { self.ui.closeDialogue(); self.dogadanja.razgovor(npc); } }] : []),
          { label: 'Kasnije', action: () => self.ui.closeDialogue() },
        ],
      });
      return;
    }

    // trgovac na tržnici: prozor s robom (uz podsjetnik na njegov quest)
    if (npc.trznica) {
      const own = actives.find((q) => q.giver === npc.id);
      const locked = candidates.find((q) => !this.progress.quests[q.id]);
      this.trznice.razgovor(npc, own ? `Sljedeće: ${stepText(own, this.progress.quests[own.id].step, this.progress.quests[own.id])}.` : locked?.lockedLines?.[0]);
      return;
    }

    // Divljina: štandovi u taborima, glasnica s pločom događanja i psi skitnice
    if (npc.trgovina && this.trgovci?.otvori(npc)) return;
    if (this.zagreb?.razgovor(npc)) return;
    if (npc.skitnica != null && this.dogadanja?.skitnica(npc)) return;
    if (npc.zove && this.dogadanja) return this.dogadanja.razgovor(npc);
    if (npc.dogadanja && !actives.some((q) => q.giver === npc.id)) {
      this.ui.openDialogue({
        npc,
        lines: [this.novaRecenica(npc.id, npc.idle)],
        options: [
          { label: '📯 Što se događa?', primary: true, action: () => { self.ui.closeDialogue(); self.dogadanja.otvoriPlocu(); } },
          { label: 'Bok!', action: () => self.ui.closeDialogue() },
        ],
      });
      return;
    }

    // Mlinar Stipe u Divljini: trgovina sjemenom, zemljom i nacrtima
    if (npc.gradnjaMeni && this.gradnja?.npcDialogue(npc, actives)) return;

    // likovi zimskih sportova na Papuku: medalje, vremena i Zimske igre
    if ((npc.zimaSport || npc.zimaSkok || npc.zimaIgre || npc.zimaIgra) && !actives.some((q) => q.giver === npc.id) && this.zima?.sportDialogue(npc)) return;

    // trenerica izazova: pregled medalja, vremena i savjeti
    if (npc.challenges && this.challenges) {
      const own = actives.find((q) => q.giver === npc.id);
      const lines = this.challenges.boardLines();
      if (own) lines.splice(1, 0, `Tvoj zadatak: ${stepText(own, this.progress.quests[own.id].step, this.progress.quests[own.id])}. ${stepHow(own, this.progress.quests[own.id].step)}`.trim());
      const locked = candidates.find((q) => !this.progress.quests[q.id] && !meetsRequire(q, this.progress));
      if (locked && !own) lines.push(locked.id === 'trojac' ? 'Kad osvojiš sve tri bronce i budeš razina 5, imam za tebe pravi izazov: Brodski trojac.' : 'Questove ti dajem od razine 3, ali izazove možeš probati već sada.');
      this.ui.openDialogue({ npc, questTag: 'IZAZOVI', lines });
      return;
    }

    // 3) vlastiti quest u tijeku, ali cilj je drugdje: podsjetnik
    const own = actives.find((q) => q.giver === npc.id);
    if (own) {
      const st = this.progress.quests[own.id];
      const busy = npc.busy && npc.busy.length ? npc.busy[Math.floor(Math.random() * npc.busy.length)] : 'Kako ide? Računam na tebe.';
      this.ui.openDialogue({ npc, questTag: own.story ? `POGLAVLJE ${own.story}` : 'U TIJEKU', lines: [busy, `Sljedeće: ${stepText(own, st.step, st)}. ${stepHow(own, st.step)}`.trim()] });
      return;
    }

    // 4) zaključano
    const locked = candidates.find((q) => !this.progress.quests[q.id] && !meetsRequire(q, this.progress));
    if (locked && locked.id === 'brodska_noc') {
      const cityDone = ALL_QUESTS.filter((qq) => (qq.region || 'brod') === 'brod' && this.progress.quests[qq.id]?.status === 'done').length;
      const need = locked.require?.quests || 9;
      this.ui.openDialogue({
        npc,
        questTag: 'QUEST',
        lines: [
          'Brod još spava. Prvo pomogni cijelom gradu.',
          `Dovršeno je ${cityDone} od ${need} gradskih priča. Vrati se kad Brod bude spreman.`,
        ],
        options: [{ label: 'Razumijem', primary: true, action: () => self.ui.closeDialogue() }],
      });
      return;
    }
    if (locked && locked.lockedLines) {
      this.ui.openDialogue({ npc, lines: locked.lockedLines });
      return;
    }

    // običan razgovor
    const idle = npc.idle || ['...'];
    const lines = [this.koraci.sjecanje(npc), this.novaRecenica(npc.id, idle)].filter(Boolean);
    if (npc.story) lines.push(npc.story);
    // quest koji je tek na korak daleko: reci što još treba, da lik ne ostane nijem (daleke razine ne spominje)
    const zasto = locked && (locked.require.level || 0) <= this.levelInfo.level + 3 ? stoFali(locked, this.progress) : '';
    if (zasto) lines.push(`Imam i posao za tebe, ali ne još. ${zasto}`);
    if (this.tajne?.idleTalk(npc, lines)) return; // lik zna glasinu o skrivenoj tajni
    this.ui.openDialogue({ npc, lines });
  }

  deliver(npc, q, st) {
    const self = this;
    const step0 = q.steps[st.step];
    const lines = step0?.lines?.[npc.id]
      || (q.id === 'rijeci' && npc.story ? [].concat(npc.story) : (npc.deliver && npc.deliver.length ? npc.deliver : ['Hvala ti, pas!']));
    this.ui.openDialogue({
      npc,
      questTag: q.story ? `POGLAVLJE ${q.story}` : 'DOSTAVA',
      lines,
      options: [{
        label: step0?.option || (q.id === 'buhtle' ? 'Predaj buhtle' : q.id === 'rijeci' ? 'Zapamti riječ' : 'Nastavi'),
        primary: true,
        action: () => {
          self.ui.closeDialogue();
          st.talked = st.talked || [];
          st.talked.push(npc.id);
          const step = q.steps[st.step];
          self.audio.pickup();
          self.effects.burst(new THREE.Vector3(npc.x, 1.4, npc.z), 0xffce7a, 12, 2);
          const n = st.talked.length;
          if (n >= step.count) {
            self.ui.toast({ icon: '✅', title: q.id === 'buhtle' ? 'Sve dostavljeno!' : 'Svi su pitani!', text: stepText(q, st.step, st) });
            self.finishStep(q.id);
          } else {
            self.ui.toast({ tema: 'brojac', icon: q.id === 'buhtle' ? '📦' : '💬', title: `${q.id === 'buhtle' ? 'Dostavljeno' : 'Razgovor'} (${n}/${step.count})`, text: '' });
            self.updateTracker();
            self.refreshNpcMarkers();
            self.saveSoon();
          }
        },
      }],
    });
  }

  // ------------------------------------------------------------ škrinje / zagonetke / trening / putovanje
  openChest(c) {
    if (c.opened) return;
    if (c.item) {
      if (!this.addEquipment(c.item)) return;
    } else if (c.treat) {
      if (!this.addTreat(c.treat, c.qty || 1)) return;
    }
    c.opened = true;
    this.progress.chests.push(c.id);
    this.dailyEvent('loot');
    this.oprema.nagradi('skrinja');
    if (c.mesh) {
      if (c.mesh.userData.lid) c.mesh.userData.lid.rotation.x = -1.1;
      if (c.mesh.userData.glow) c.mesh.userData.glow.visible = false;
      this.trenuci.skrinja(c.mesh.position.clone());
    }
    this.audio.success();
    this.checkAchievements();
    this.updateHud(true);
    this.saveSoon();
  }

  startRiddle(q, st) {
    const step = q.steps[st.step];
    if (!step || !step.riddles) return;
    const idx = st.riddleIndex || 0;
    if (idx >= step.riddles.length) {
      this.finishStep(q.id);
      return;
    }
    const r = step.riddles[idx];
    const npc = NPC_BY_ID[q.giver];
    const self = this;
    const owl = npc?.kind === 'owl';
    // točan odgovor nije uvijek prvi: redoslijed se promiješa svaki put
    const order = r.options.map((_, i) => i);
    for (let k = order.length - 1; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [order[k], order[j]] = [order[j], order[k]];
    }
    const options = order.map((i) => ({
      label: r.options[i],
      action: () => {
        self.ui.closeDialogue();
        if (i === r.answer) {
          st.riddleIndex = idx + 1;
          self.audio.success();
          self.effects.confetti(new THREE.Vector3(self.pos.x, 1.2, self.pos.z));
          if (st.riddleIndex >= step.riddles.length) {
            self.ui.toast(owl
              ? { icon: '🦉', title: 'Sve zagonetke riješene!', text: 'Sova je zadovoljna. Huuu.' }
              : { icon: '✅', title: 'Svi odgovori su točni!', text: `${npc?.name || 'Ispitivač'} kima glavom: „Tako je, sve si {pogodio|pogodila}!”` });
            self.finishStep(q.id);
          } else {
            self.ui.openDialogue({
              npc,
              questTag: `TOČNO ${st.riddleIndex}/${step.riddles.length}`,
              lines: owl ? ['Huuu. Točno. Nisi samo pas — ti misliš.', 'Sljedeća zagonetka.'] : ['Točno! Vidi se da pamtiš.', 'Sljedeće pitanje.'],
              options: [{ label: 'Dalje', primary: true, action: () => self.startRiddle(q, st) }],
            });
          }
        } else {
          self.audio.error();
          self.ui.openDialogue({
            npc,
            questTag: 'POKUŠAJ PONOVNO',
            lines: [owl ? 'Huuu. Nije to. Ne boj se, mudrost voli strpljive.' : 'Hm, nije to. Ništa strašno, probaj opet.', r.hint || 'Razmisli još jednom.'],
            options: [{ label: 'Pokušaj ponovno', primary: true, action: () => self.startRiddle(q, st) }],
          });
        }
      },
    }));
    this.ui.openDialogue({
      npc,
      questTag: `${owl ? 'ZAGONETKA' : 'PITANJE'} ${idx + 1}/${step.riddles.length}`,
      lines: [r.q],
      options,
    });
  }

  startMemoryPuzzle(q) {
    const step = q.steps[this.progress.quests[q.id].step];
    const len = step.length || 4;
    const sequence = Array.from({ length: len }, () => Math.floor(Math.random() * 4));
    const self = this;
    this.ui.openMemory({
      sequence,
      onResult: (ok) => {
        if (ok) {
          self.audio.success();
          self.ui.toast({ icon: '🔔', title: 'Točan redoslijed!', text: 'Roko bi bio ponosan.' });
          self.finishStep(q.id);
        } else {
          self.audio.error();
        }
      },
    });
  }

  openTrainingDialogue(npc) {
    const self = this;
    if (this.training) {
      this.ui.openDialogue({
        npc,
        questTag: 'TRENING',
        lines: ['Trening je u tijeku. Obruči ne čekaju!', `Ostalo je ${Math.max(0, Math.ceil(this.training.endsAt - this.time))} sekundi.`],
        options: [
          { label: 'Nastavi trening', primary: true, action: () => self.ui.closeDialogue() },
          { label: 'Prekini trening', action: () => { self.ui.closeDialogue(); self.cancelTraining(true); } },
        ],
      });
      return;
    }
    const cd = Math.max(0, Math.ceil(((this.progress.lastTraining || 0) + TRAINING.cooldown - Date.now()) / 1000));
    const lines = [...(npc.trainingLines || [])];
    if (cd > 0) lines.push(`Odmori još ${cd} s pa se vrati.`);
    this.ui.openDialogue({
      npc,
      questTag: 'TRENING',
      lines,
      options: cd > 0
        ? [{ label: 'U redu', primary: true, action: () => self.ui.closeDialogue() }]
        : [
          { label: 'Započni trening', primary: true, action: () => { self.ui.closeDialogue(); self.startTraining(); } },
          { label: 'Kasnije', action: () => self.ui.closeDialogue() },
        ],
    });
  }

  startTraining() {
    if (this.training) return;
    if (this.challenges?.run || this.zabava?.run || this.igrice?.run) {
      this.ui.toast({ icon: '🏃', title: 'Trening', text: 'Prvo završi igru koju već igraš.' });
      return;
    }
    const cd = Math.max(0, ((this.progress.lastTraining || 0) + TRAINING.cooldown - Date.now()));
    if (cd > 0) {
      this.ui.toast({ icon: '🏃', title: 'Odmori malo', text: `Trener Boris te čeka za ${Math.ceil(cd / 1000)} s.` });
      return;
    }
    if (this.region !== 'brod') {
      this.ui.toast({ icon: '🏃', title: 'Trening je u Brodu', text: 'Vrati se na livadu kod trenera Borisa.' });
      return;
    }
    this.training = { index: 0, endsAt: this.time + TRAINING.duration, start: this.time };
    this.hoopGroup.visible = true;
    this.audio.success();
    this.ui.toast({ icon: '🏃', title: 'Trening počinje!', text: `Prođi kroz ${TRAINING.hoops.length} obruča u ${TRAINING.duration} s.` });
    this.updateTracker();
  }

  cancelTraining(msg = false) {
    if (!this.training) return;
    this.training = null;
    this.hoopGroup.visible = false;
    if (msg) this.ui.toast({ icon: '🏃', title: 'Trening prekinut', text: 'Ništa zato. Vrati se kad si {spreman|spremna}.' });
    this.updateTracker();
  }

  /** Pas stoji jer je otvoren prozor, razgovor, chat ili pitanje „Izaći iz igre?”. Igre za jednog psa tada čekaju. */
  get stanka() {
    return this.ui.dialogueOpen || this.ui.chatOpen || this.ui.modalOpen || !!(this.izlazIgre?.otvoreno && this.izlazIgre.mala);
  }

  updateTraining(dt) {
    if (!this.training) {
      this.hoopGroup.visible = false;
      return;
    }
    if (this.region !== 'brod') {
      this.cancelTraining(false);
      return;
    }
    if (this.stanka) {
      this.training.endsAt += dt;
      this.training.start += dt;
      return;
    }
    if (this.time > this.training.endsAt) {
      this.ui.toast({ icon: '⏱️', title: 'Vrijeme je isteklo', text: 'Pokušaj ponovno — Boris vjeruje u tebe.' });
      this.cancelTraining(false);
      return;
    }
    const idx = this.training.index;
    const h = TRAINING.hoops[idx];
    if (!h) return;
    const d = Math.hypot(h.x - this.pos.x, h.z - this.pos.z);
    if (d < 2.4 && Math.abs(this.pos.y - this.world.groundHeight(h.x, h.z)) < 3) {
      this.training.index += 1;
      this.audio.pickup();
      this.effects.burst(new THREE.Vector3(h.x, 1.6, h.z), 0x7ac77d, 18, 4);
      if (this.training.index >= TRAINING.hoops.length) {
        this.finishTraining();
        return;
      }
      this.ui.toast({ icon: '🎯', title: `Obruč ${this.training.index}/${TRAINING.hoops.length}`, text: 'Samo nastavi!' });
      this.updateTracker();
    }
    // animacija obruča
    const activeIndex = this.training ? this.training.index : TRAINING.hoops.length;
    this.hoopMeshes.forEach((m, i) => {
      const active = i === activeIndex;
      m.visible = i >= activeIndex;
      m.userData.ring.rotation.z += dt * (active ? 2.2 : 0.5);
      m.userData.ring.material.opacity = active ? 1 : 0.35;
      m.userData.ring.material.transparent = !active;
    });
  }

  finishTraining() {
    this.dailyEvent('sport');
    const runs = (this.progress.stats.trainingRuns || 0) + 1; // nagradaTreninga broji i ovaj
    this.progress.stats.trainingRuns = runs;
    this.progress.lastTraining = Date.now();
    this.progress.flags.trainingDone = true;
    this.cancelTraining(false);
    const { bones, xp, bod, udio } = nagradaTreninga(this.progress, this.levelInfo.level, this.getStats());
    this.progress.bones = (this.progress.bones || 0) + bones;
    this.progress.skillPoints = (this.progress.skillPoints || 0) + bod;
    this.addXp(xp);
    this.audio.levelUp();
    this.effects.confetti(new THREE.Vector3(this.pos.x, 1.3, this.pos.z));
    this.ui.toast({
      icon: '🏅',
      title: 'Trening završen!',
      text: `+${xp} XP, +${bones} 🦴${bod ? `, +${bod} bod vještina` : ''}.${napomenaUdjela(udio)}`,
      kind: 'quest',
    });
    this.checkAchievements();
    this.updateHud(true);
    this.updateTracker();
    this.saveSoon();
  }

  // Vozač stoji ondje gdje pas stigne. Tko odmah po dolasku lupka [E], ne smije nehotice otići natrag,
  // pa je tada istaknut zadnji odgovor („Kasnije”, „Ostajem ovdje”).
  openTravelDialogue(npc) {
    const prije = this.ui.dlg;
    this.razgovorOPutu(npc);
    const d = this.ui.dlg;
    if (!d || d === prije || d.options.length < 2 || this.time - (this.spawnedAt ?? -99) > 25) return;
    d.options = d.options.map((o, i) => ({ ...o, primary: i === d.options.length - 1 }));
  }

  razgovorOPutu(npc) {
    if (npc.tamnica && this.tamnice?.travelDialogue(npc)) return;
    if (npc.divljina && this.divljina?.travelDialogue(npc)) return;
    if (npc.zima && this.zima?.travelDialogue(npc)) return;
    if (npc.gradnja && this.gradnja?.travelDialogue(npc)) return;
    if (npc.sklonista && this.sklonista?.travelDialogue(npc)) return;
    if (npc.krajevi && this.krajevi?.travelDialogue(npc)) return;
    const target = npc.travel || (npc.id === 'kapetan' ? 'poloj' : 'brod');
    const self = this;
    if (npc.id === 'kata' || npc.id === 'kata_lab') {
      const into = npc.id === 'kata';
      this.ui.openDialogue({
        npc,
        questTag: into ? 'LABIRINT' : 'IZLAZ',
        lines: into
          ? ['Kukuruz je visok, ali put uvijek postoji. Njuh (F) pokaže nekoliko polja, a s vidikovca se vidi sve.', 'Labirint je danas drukčiji nego jučer. Sretno!']
          : [this.novaRecenica(npc.id, npc.idle), 'Želiš li natrag na ranč?'],
        options: [
          { label: into ? 'Uđi u labirint 🌽' : 'Natrag na ranč 🐴', primary: true, action: () => { self.ui.closeDialogue(); into ? self.maze?.enterFromRamarin() : self.maze?.exitToRamarin(); } },
          { label: into ? 'Kasnije' : 'Ostajem ovdje', action: () => self.ui.closeDialogue() },
        ],
      });
      return;
    }
    if (npc.id === 'iva' || npc.id === 'iva_kat') {
      const down = npc.id === 'iva';
      this.ui.openDialogue({
        npc,
        questTag: down ? 'KATAKOMBE' : 'IZLAZ',
        lines: down
          ? ['Stube su strme, ali sigurne. Dolje nema čudovišta, samo stari mehanizmi.', 'Ako zapneš, kamen povratka vrati sanduke. A prijatelj uvijek pomaže.']
          : [this.novaRecenica(npc.id, npc.idle), 'Želiš li gore u Tvrđavu?'],
        options: [
          { label: down ? 'Siđi u katakombe 🕯️' : 'Natrag u Tvrđavu 🏰', primary: true, action: () => { self.ui.closeDialogue(); down ? self.dungeon?.enterFromFort() : self.dungeon?.exitToFort(); } },
          { label: down ? 'Kasnije' : 'Ostajem dolje', action: () => self.ui.closeDialogue() },
        ],
      });
      return;
    }
    const toPoloj = target === 'poloj';
    const fromRamarin = npc.id === 'dado_ramarin';
    const toRamarin = target === 'ramarin';
    // dolazak tamo gdje vozilo stvarno stane: brod uz pristanište, traktor kod Đure, kolona kod Dade
    const arrive = { kapetan: TRAVEL.poloj, kapetan_poloj: TRAVEL.brod, duro_vino: { x: 62, z: -29, ry: 0 }, dado_ramarin: { x: -22, z: 46, ry: Math.PI } }[npc.id] || null;
    if (npc.id === 'duro' || npc.id === 'duro_vino') {
      const up = target === 'vinogorje';
      this.ui.openDialogue({
        npc,
        questTag: 'PUTOVANJE',
        lines: up
          ? ['Ideš gore u Vinogorje? Sjedni na prikolicu, pas!', 'Gore su vinogradi, stara klijet, kokoši i šuma puna tartufa.']
          : ['Natrag u Brod? Traktor je spreman.', 'Pozdravi mi Savu.'],
        options: [
          { label: up ? 'Vozi me u Vinogorje 🚜' : 'Vrati se u Brod 🚜', primary: true, action: () => { self.ui.closeDialogue(); self.travelTo(target, arrive); } },
          { label: 'Kasnije', action: () => self.ui.closeDialogue() },
        ],
      });
      return;
    }
    this.ui.openDialogue({
      npc,
      questTag: 'PUTOVANJE',
      lines: fromRamarin
        ? ['Cesta do Poloja je dobra. Kolona ide za čas.', 'Drži se uz motore i ne zaostaj. Ramarin će te čekati.']
        : toRamarin
          ? ['Opet na Ramarin? Kolona uvijek ima mjesta za jednog psa.', 'Sjedni u prikolicu i drži se.']
          : toPoloj
          ? ['Brod je spreman. Sava je mirna, put je kratak.', 'Poloj je s one strane — blato, vrbe i stara priča. Ukrcaj se!']
          : ['Vesla su na mjestu. Brod čeka.', 'Brod je uvijek lijep kad se vraćaš kući.'],
      options: [
        { label: fromRamarin ? 'Vrati se na Poloj 🏍️' : toRamarin ? 'Vozi me na Ramarin 🏍️' : toPoloj ? 'Ukrcaj se za Poloj ⛵' : 'Vrati se u Brod ⛵', primary: true, action: () => { self.ui.closeDialogue(); self.travelTo(target, arrive); } },
        { label: 'Kasnije', action: () => self.ui.closeDialogue() },
      ],
    });
  }

  travelTo(region, point = null) {
    if (this.traveling || !this.worlds[region]) return;
    if (region === this.region && !point) return;
    this.traveling = true;
    this.ui.closeAllModals();
    this.sniff = null;
    let text;
    if (point?.text) text = point.text;
    else if (point && region === this.region) text = `Trčim do: ${point.name}…`;
    else if (region === 'poloj') text = this.region === 'ramarin' ? 'Kolona se vraća na Poloj…' : 'Preplovljavamo Savu prema Poloju…';
    else if (region === 'ramarin') text = 'Motori brunde — put za Ramarin…';
    else if (region === 'vinogorje') text = 'Traktor brunda uzbrdo prema Vinogorju…';
    else if (point?.name && region !== 'brod') text = `Putujemo: ${point.name}…`;
    else if (this.region === 'vinogorje') text = 'Traktor se polako spušta u Brod…';
    else text = 'Vraćamo se u Brod…';
    if (region !== this.region) this.platform?.pripremiKraj(this.worlds[region]);
    const tractor = region === 'vinogorje' || this.region === 'vinogorje';
    this.ui.showTravel(text, point?.icon ? point.icon : tractor && !point ? '🚜' : region === 'ramarin' ? '🏍️' : region === 'poloj' && this.region !== 'ramarin' ? '⛴️' : point && region === this.region ? '🐾' : '⛴️');
    setTimeout(() => {
      if (this.disposed) return;
      let pos = null;
      if (point?.naDolasku) pos = point.naDolasku();
      else if (point) {
        const spot = this.findFreeSpot(this.worlds[region], point.x, point.z, 0.5);
        if (spot) pos = { x: spot.x, z: spot.z, ry: point.ry };
      }
      if (region === this.region) {
        this.switchRegion(region, { pos, silent: true });
        if (!point?.text) this.ui.toast({ icon: '🐾', title: point?.name || '{Stigao|Stigla} si', text: 'Brzo putovanje završeno.' });
      } else {
        this.switchRegion(region, { pos });
      }
      this.traveling = false;
      // prva slika novog kraja zna trajati pola sekunde: zastor se makne tek kad je nacrtana
      requestAnimationFrame(() => requestAnimationFrame(() => !this.traveling && this.ui.hideTravel()));
    }, 1100);
  }

  switchRegion(region, opts = {}) {
    if (!this.worlds[region]) return;
    if (this.region === 'katakombe' && region !== 'katakombe') this.dungeon?.onLeave();
    if (this.region === 'labirint' && region !== 'labirint') this.maze?.onLeave();
    const prevRegion = this.region;
    this.vault = null;
    this.cuda?.prekini();
    this.letenje?.prekini();
    this.region = region;
    this.world = this.worlds[region];
    for (const [rid, w] of Object.entries(this.worlds)) {
      if (w?.root) w.root.visible = rid === region;
    }
    this.world.root?.updateMatrixWorld(); // skriveni krajevi se inače ne preračunavaju (matrice.js)
    if (prevRegion !== region) {
      oslobodiKraj(this.scene, this.worlds[prevRegion]?.root);
      this.worlds[prevRegion]?.napusti?.();
    }
    this.applyFog();
    let sp = opts.pos || SPAWNS[region] || SPAWN;
    // prijatelji koji putuju zajedno ne stoje jedan u drugome (u pohodu mjesta dijeli on sam)
    if (region !== 'pohod' && !sp.y) {
      const drugi = [...this.remotes].map(([id, r]) => ({ id, region: r.region, x: r.target.x, z: r.target.z })); // gdje doista jest, a ne dokle je stigla slika
      const skupa = drugi.filter((r) => r.region === prevRegion && prevRegion !== region && r.id < this.selfId && Math.hypot(r.x - this.pos.x, r.z - this.pos.z) < 12);
      sp = mjestoDolaska(this.world, sp, drugi.filter((r) => r.region === region), skupa.length);
    }
    // y ima samo teleport do igrača (kat kuće, krov, most); inače pas stoji na tlu
    this.pos.set(sp.x, Math.max(this.world.groundHeight(sp.x, sp.z), opts.pos?.y ?? -Infinity), sp.z);
    this.vel.set(0, 0, 0);
    this.vy = 0;
    this.ry = sp.ry ?? Math.PI;
    // kamera iza psa (pas gleda u smjeru ry, kamera gleda u -yaw)
    this.yaw = this.ry + Math.PI;
    this.pitch = 0.26;
    this.swimming = false;
    this.grounded = true;
    if (this.mounted) this.dismountHorse(true);
    this.dog.position.copy(this.pos);
    this.dog.rotation.y = this.ry;
    this.snapCamera = true;
    this.cancelTraining(false);
    this.cancelActivity(false);
    this.cancelConvoy(false);
    this.revealUntil = 0;
    this.coopTimer = 0;
    this.lastLocalBark = null;
    this.lastRemoteBark = null;
    for (const b of this.bones) if (b.mesh) b.mesh.visible = b.region === region && !b.taken;
    for (const c of this.chests) c.mesh.visible = !c.opened && c.region === region;
    for (const t of this.treatPicks) if (t.mesh) t.mesh.visible = t.region === region && !t.taken;
    for (const n of this.npcs) {
      const active = n.region === region && this.npcVisible(n.npc);
      n.mesh.visible = active;
      n.wrap.visible = active;
    }
    for (const h of this.horses) h.mesh.visible = region === 'ramarin' && !h.mounted;
    for (const g of this.goats) g.mesh.visible = region === 'ramarin';
    for (const r of this.remotes.values()) {
      r.mesh.visible = r.region === region;
      if (r.pet) r.pet.mesh.visible = r.mesh.visible;
    }
    this.emote = null;
    this.updatePet(0, true);
    this.worlds.brod?.setShipVisible?.(!!this.progress.flags.ship);
    this.ui.setZone(this.world.zoneAt(this.pos.x, this.pos.z).name);
    this.checkZone(true);
    this.refreshQuestVisuals();
    this.refreshNpcMarkers();
    this.updateTracker();
    this.updateHud(true);
    this.updateOnline();
    if (region === 'poloj') {
      const cq = this.progress.quests.bikerska_kolona;
      if (cq && cq.status === 'active' && QUEST_BY_ID.bikerska_kolona.steps[cq.step]?.type === 'convoy' && !this.convoy) {
        this.startConvoy(QUEST_BY_ID.bikerska_kolona.steps[cq.step]);
      }
    }
    if (region === 'poloj') {
      this.progress.flags.visitedPoloj = true;
      this.unlock('putnik');
    }
    if (region === 'ramarin') {
      this.progress.flags.visitedRamarin = true;
      this.progress.flags.ramarinUnlocked = true;
      this.unlock('rancer');
    }
    if (region === 'vinogorje') {
      this.progress.flags.visitedVinogorje = true;
      this.unlock('vinogradar');
    }
    if (region === 'katakombe') this.dungeon?.onEnter();
    if (region === 'labirint') this.maze?.onEnter();
    this.tamnice?.onRegion(prevRegion, region);
    this.divljina?.onRegion(prevRegion, region);
    this.tajne?.onRegion(prevRegion, region);
    this.igrice?.onRegion(prevRegion, region);
    this.zabava?.onRegion();
    this.zima?.onRegion(prevRegion, region);
    this.gradnja?.onRegion(prevRegion, region);
    this.vlak?.onRegion(prevRegion, region);
    this.istraga?.onRegion(prevRegion, region);
    this.cuda?.onRegion(prevRegion, region);
    this.letenje?.onRegion();
    this.dogadanja?.onRegion(prevRegion, region);
    this.sportovi?.onRegion();
    this.bozic?.onRegion();
    this.zagreb?.onRegion(prevRegion, region);
    this.docek?.onRegion(prevRegion, region);
    this.sklonista?.onRegion(prevRegion, region);
    this.krajevi?.onRegion(prevRegion, region);
    this.zvijezde?.onRegion();
    this.trenuci.naKraj();
    this.koraci?.onRegion();
    this.pohod?.onRegion(prevRegion, region);
    this.net.state(this.pos.x, this.pos.y, this.pos.z, this.ry, 'idle', this.region, eqString(this.progress.equipped), this.petWanted() && this.pet?.mesh.visible ? 'mrvica' : '', this.levelInfo.level, this.put?.slava || 0, this.ukrasi?.tekst || '');
    this.spawnedAt = this.time;
    this.rememberPosition(true);
    if (opts.silent) {
      this.saveSoon();
      return;
    }
    const names = { ...REGION_NAMES, vinogorje: 'Vinogorje' };
    const tips = {
      brod: 'Korzo i Trg pobjede čekaju.',
      poloj: 'Pet shop je u selu, sportske igre kod Rudija, blato na istoku.',
      ramarin: 'Konji su u paddocku, koze u toru, pista 08/26 na istoku, pas-golf kod terena.',
      vinogorje: 'Klijet je lijevo od puta, kokošinjac iza nje, šuma s tartufima na zapadu, vidikovac na sjeveru.',
      katakombe: 'Pet dvorana bez borbe: ploče, sanduci, izbočina, urne mirisa i kanal. Lakše je u paru!',
      labirint: 'Kukuruz viši od psa. Njuh (F) i vidikovac pokazuju put, a u srcu je zlatni klip.',
      loznica: 'Vagoneti, okretnica, parni ventili i stara lokomotiva. Bez borbe, samo pamet i šape!',
      marsonija: 'Mozaik, terme, rimski brojevi i kipovi oko fontane. Rimljani su voljeli zagonetke.',
      jelas: 'Ustave, kolonija čaplji (tiho!), brojanje ptica i promatračnica.',
      dilj: 'Brda, šume i puteljci s markacijama. Istraži sve: svako novo mjesto krije zanimljivost.',
      papuk: 'Snijeg, žičara, staze od zelene do crne, skakaonica, Ledena arena i Zimske igre s prijateljima!',
      divljina: 'Skupljaj grančice i travke, izradi šapice (G), grebi drvo i kamen, nađi svoju parcelu i gradi. Noću pazi na sjene!',
      sklonista: 'Uđi u dvorište, priđi psu i pritisni [E]: nahrani ga, ohrabri, prošeći ili se poigraj s njim.',
      gajna: 'Poplavni pašnjak uz Savu: podolci, posavci, crne svinje i bare. Popni se na Čardak i razgledaj!',
      stribor: 'Svijet iz knjige. Baka, Regoč, Kosjenka i Stribor su stvarni, a natrag vodi knjiga na rubu šume.',
      basne: 'Davor, Satir i životinje koje govore. Obiđi ih kojim redom želiš: svaka ima svoju priču.',
      zagreb: 'Glavni trg otvorenog svijeta. Teleporteri u sve krajeve Divljine su na Europskom trgu, a grad istraži kako želiš.',
      predvorje: 'Tri portala vode u pohode. Nasred trga je ploča: napravi ekipu ili se pridruži nečijoj.',
    };
    this.ui.toast({
      icon: region === 'zagreb' ? '🏰' : region === 'basne' ? '🦊' : region === 'gajna' ? '🌾' : region === 'stribor' ? '📖' : region === 'sklonista' ? '🏠' : region === 'predvorje' ? '🌀' : region === 'divljina' ? '🌲' : region === 'papuk' ? '❄️' : region === 'dilj' ? '🥾' : REGION_INFO[region] && this.tamnice?.byId[region] ? REGION_INFO[region].icon : region === 'labirint' ? '🌽' : region === 'katakombe' ? '🏺' : region === 'vinogorje' ? '🍇' : region === 'ramarin' ? '🌾' : region === 'poloj' ? '⛵' : '🏙️',
      title: REGION_INFO[region]?.kamo ? `{Dobrodošao|Dobrodošla} u ${REGION_INFO[region].kamo}` : `{Dobrodošao|Dobrodošla} ${['poloj', 'ramarin', 'dilj', 'gajna'].includes(region) ? 'na' : 'u'} ${region === 'gajna' ? 'Gajnu' : region === 'stribor' ? 'Šumu Striborovu' : region === 'dilj' ? 'Dilj goru' : region === 'divljina' ? 'Divljinu' : region === 'sklonista' ? 'Dolinu skloništa' : names[region] || region}`,
      text: tips[region] || (DVT_ZONES[region] ? 'Tri dvorane sa zagonetkama i škrinja na kraju. Zapneš li, njuškaj ([F]).' : ''),
    });
    this.ui.addChat({ sys: true, text: `{Stigao|Stigla} si: ${names[region] || region}.` });
    this.saveSoon();
  }

  playersInRegion() {
    let n = 1;
    for (const r of this.remotes.values()) {
      if (r.region === this.region && r.mesh.visible) n += 1;
    }
    return n;
  }

  hideCoopHelper() {
    if (this.coopHelper) this.coopHelper.mesh.visible = false;
  }

  // Bundaš: stane na drugu dasku, zalaje kod drugog zvona, dođe na sredinu mosta.
  coopHelperUpdate(dt, step, d2) {
    if (!this.coopHelper) {
      this.coopHelper = new Follower(this.scene, BUNDAS_DOG, { name: 'Bundaš', accent: '#c99a62' });
      const sp = this.findFreeSpot(this.world, this.pos.x + 1.5, this.pos.z + 1.5, 0.4) || { x: this.pos.x, z: this.pos.z };
      this.coopHelper.place(sp.x, sp.z, this.world.groundHeight(sp.x, sp.z));
    }
    const h = this.coopHelper;
    if (!h.mesh.visible) {
      h.mesh.visible = true;
      this.ui.toast({ icon: '🐕', title: 'Djedov Bundaš ti pomaže', text: this.coopPrijatelj ? 'Prijatelj je zauzet? Stari Bundaš uskače na drugu dasku i drugo zvono.' : 'Nema drugog psa kod mosta? Stari Bundaš preuzima drugu dasku i drugo zvono. S prijateljem je, naravno, zabavnije!' });
    }
    const hp = h.mesh.position;
    let tx = this.pos.x;
    let tz = this.pos.z + 2;
    if (step.type === 'coopPlates') {
      const [p0, p1] = step.plates;
      const on0 = d2(this.pos.x, this.pos.z, p0.x, p0.z) < 2.5;
      const on1 = d2(this.pos.x, this.pos.z, p1.x, p1.z) < 2.5;
      const far = d2(this.pos.x, this.pos.z, p0.x, p0.z) > d2(this.pos.x, this.pos.z, p1.x, p1.z) ? p0 : p1;
      const t = on0 ? p1 : on1 ? p0 : far;
      tx = t.x;
      tz = t.z;
    } else if (step.type === 'coopBark') {
      const [b0, b1] = step.bells;
      const mine = d2(this.pos.x, this.pos.z, b0.x, b0.z) < d2(this.pos.x, this.pos.z, b1.x, b1.z) ? 0 : 1;
      const t = mine === 0 ? b1 : b0;
      tx = t.x;
      tz = t.z - 1.2;
      // kad ti zalaješ kod svog zvona, Bundaš odgovori kod drugog
      const lb = this.lastLocalBark;
      if (lb && this.time - lb.time < 0.2 && d2(lb.x, lb.z, step.bells[mine].x, step.bells[mine].z) < 6 && !this.helperBarkAt) this.helperBarkAt = this.time + 0.7;
      if (this.helperBarkAt && this.time >= this.helperBarkAt) {
        this.helperBarkAt = 0;
        if (d2(hp.x, hp.z, t.x, t.z) < 4) {
          this.lastRemoteBark = { time: this.time, x: hp.x, z: hp.z };
          this.effects.ring(new THREE.Vector3(hp.x, hp.y + 0.1, hp.z), 0xc99a62, 1.4, 0.55);
          this.audio.bark?.();
        }
      }
    } else if (step.type === 'coopCenter') {
      tx = step.x + 1.4;
      tz = step.z;
    }
    // ako zapne (ograda mosta, voda), Bundaš jednostavno dotrči na mjesto
    const dT = d2(hp.x, hp.z, tx, tz);
    if (dT < (h.bestD ?? Infinity) - 0.4 || dT < 1) {
      h.bestD = dT;
      h.stuckT = this.time;
    } else if (this.time - (h.stuckT ?? this.time) > 2) {
      h.place(tx, tz, this.world.groundHeight(tx, tz));
      h.bestD = 0;
      h.stuckT = this.time;
    }
    h.moveTo(dt, tx, tz, this.world);
    return { mesh: h.mesh, region: 'brod', helper: true };
  }

  updateCoop(dt) {
    const st = this.progress.quests.brodska_noc;
    if (!st || st.status !== 'active' || this.region !== 'brod') {
      this.coopTimer = 0;
      this.hideCoopHelper();
      return;
    }
    const q = QUEST_BY_ID.brodska_noc;
    const step = q.steps[st.step];
    if (!step || !step.type?.startsWith('coop')) {
      this.coopTimer = 0;
      this.hideCoopHelper();
      return;
    }
    const d2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
    // pomaže samo prijatelj koji je kod mosta: tko je u gradu ili je ostavio igru, ne smije zaustaviti priču
    const m = step.plates?.[0] || step.bells?.[0] || step;
    const blizu = this.coopPrijatelj ? 45 : 32;
    let others = [...this.remotes.values()].filter((r) => r.region === 'brod' && r.mesh.visible && d2(r.mesh.position.x, r.mesh.position.z, m.x, m.z) < blizu);
    this.coopPrijatelj = others.length > 0;
    const jaTu = d2(this.pos.x, this.pos.z, m.x, m.z) < 16;
    this.coopCeka = others.length && jaTu ? (this.coopCeka || 0) + dt : 0;
    if (!others.length || this.coopCeka > 40) {
      // nema nikoga (ili prijatelj samo stoji): djedov Bundaš preuzima ulogu drugog psa
      others.push(this.coopHelperUpdate(dt, step, d2));
    } else {
      this.hideCoopHelper();
    }

    if (step.type === 'coopPlates') {
      const [p0, p1] = step.plates;
      const on0 = d2(this.pos.x, this.pos.z, p0.x, p0.z) < 2.5;
      const on1 = d2(this.pos.x, this.pos.z, p1.x, p1.z) < 2.5;
      let otherOn = false;
      let platesUsed = new Set();
      for (const r of others) {
        const r0 = d2(r.mesh.position.x, r.mesh.position.z, p0.x, p0.z) < 2.8;
        const r1 = d2(r.mesh.position.x, r.mesh.position.z, p1.x, p1.z) < 2.8;
        if (r0) platesUsed.add(0);
        if (r1) platesUsed.add(1);
        if ((on0 && r1) || (on1 && r0) || (r0 && r1)) otherOn = true;
      }
      if ((on0 || on1) && otherOn) {
        this.coopTimer += dt;
        if (this.coopTimer >= (step.hold || 3)) {
          this.coopTimer = 0;
          this.ui.toast({ icon: '✅', title: 'Daske su aktivne!', text: 'Prvi izazov riješen.' });
          this.finishStep('brodska_noc');
        }
      } else {
        this.coopTimer = 0;
      }
    } else if (step.type === 'coopCenter') {
      const local = d2(this.pos.x, this.pos.z, step.x, step.z) < (step.r || 5.5);
      const other = others.some((r) => d2(r.mesh.position.x, r.mesh.position.z, step.x, step.z) < (step.r || 5.5));
      if (local && other) {
        this.coopTimer += dt;
        if (this.coopTimer >= (step.hold || 4)) {
          this.coopTimer = 0;
          this.ui.toast({ icon: '✅', title: 'Zajedno na sredini!', text: 'Most je spreman.' });
          this.finishStep('brodska_noc');
        }
      } else {
        this.coopTimer = 0;
      }
    } else if (step.type === 'coopBark') {
      const lb = this.lastLocalBark;
      const rb = this.lastRemoteBark;
      if (!lb || !rb) return;
      const win = step.window || 5;
      if (this.time - lb.time > win || this.time - rb.time > win) return;
      const [b0, b1] = step.bells;
      const l0 = d2(lb.x, lb.z, b0.x, b0.z) < 6;
      const l1 = d2(lb.x, lb.z, b1.x, b1.z) < 6;
      const r0 = d2(rb.x, rb.z, b0.x, b0.z) < 6;
      const r1 = d2(rb.x, rb.z, b1.x, b1.z) < 6;
      if ((l0 && r1) || (l1 && r0)) {
        this.lastLocalBark = null;
        this.lastRemoteBark = null;
        this.ui.toast({ icon: '✅', title: 'Zvona su zazvonila!', text: 'Lavež dvaju pasa odjekuje Savom.' });
        this.finishStep('brodska_noc');
      }
    }
  }

  // ------------------------------------------------------------ konji, koze, igre, kolona
  clearGroup(group) {
    while (group.children.length) group.remove(group.children[0]);
    group.visible = false;
  }

  nearestHorse(max = 3.6) {
    if (this.region !== 'ramarin' || this.mounted) return null;
    let best = null;
    let bd = max;
    for (const h of this.horses) {
      if (h.mounted || !h.mesh.visible) continue;
      const d = Math.hypot(h.mesh.position.x - this.pos.x, h.mesh.position.z - this.pos.z);
      if (d < bd) {
        bd = d;
        best = h;
      }
    }
    return best;
  }

  mountHorse(h) {
    if (this.mounted) return;
    this.mounted = h;
    h.mounted = true;
    h.mesh.visible = true;
    this.pos.set(h.mesh.position.x, this.world.groundHeight(h.mesh.position.x, h.mesh.position.z), h.mesh.position.z);
    this.dog.scale.setScalar(0.8);
    this.audio.success();
    this.ui.toast({ icon: '🐎', title: `Jašeš ${h.gen || h.name}`, text: 'E za sjahati. Prođi kontrolne točke za jahački quest.' });
    this.updateTracker();
  }

  dismountHorse(silent = false) {
    const h = this.mounted;
    if (!h) return;
    h.mounted = false;
    // konj ostaje gdje je stao, a pas skoči na slobodno mjesto uz njega (ne u ogradu ni zid)
    h.mesh.position.set(this.pos.x, this.world.groundHeight(this.pos.x, this.pos.z), this.pos.z);
    h.mesh.rotation.y = this.ry;
    h.mesh.visible = true;
    this.mounted = null;
    const sideX = Math.cos(this.ry);
    const sideZ = -Math.sin(this.ry);
    let spot = null;
    for (const k of [1.5, -1.5, 2.2, -2.2]) {
      const x = this.pos.x + sideX * k;
      const z = this.pos.z + sideZ * k;
      if (!this.world.isBlocked(x, z, 0.45, 0) && !this.world.isWater(x, z)) {
        spot = { x, z };
        break;
      }
    }
    spot = spot || this.findFreeSpot(this.world, this.pos.x + sideX * 1.5, this.pos.z + sideZ * 1.5, 0.45);
    if (spot) {
      this.pos.x = spot.x;
      this.pos.z = spot.z;
      this.pos.y = this.world.groundHeight(spot.x, spot.z);
    }
    this.vel.set(0, 0, 0);
    this.vault = null;
    this.dog.scale.setScalar(1);
    this.dog.position.copy(this.pos);
    if (!silent) {
      this.audio.ui();
      this.ui.toast({ icon: '🐾', title: `{Sjahao|Sjahala} si s ${h.gen || h.name}`, text: 'Konj te čeka ovdje.' });
    }
    this.updateTracker();
  }

  updateHorses(dt) {
    for (const h of this.horses) {
      if (h === this.mounted) {
        h.mesh.position.set(this.pos.x, this.world.groundHeight(this.pos.x, this.pos.z), this.pos.z);
        h.mesh.rotation.y = this.ry;
        h.mesh.userData.update?.(dt, this.time);
        this.dog.position.set(this.pos.x, this.pos.y + 1.4, this.pos.z);
        this.dog.rotation.y = this.ry;
        this.dog.scale.setScalar(0.8);
      } else if (h.mesh.visible) {
        h.mesh.userData.update?.(dt, this.time);
      }
    }
  }

  startConvoy(step) {
    this.cancelConvoy(false);
    if (!step || !step.waypoints) return;
    const bikers = [];
    const baseX = this.pos.x;
    const baseZ = this.pos.z;
    for (let i = 0; i < 3; i++) {
      const m = createBiker({ look: { shirt: 0x2b2b2b, helmet: [0xc4553f, 0x3f6f80, 0xd9b04a][i], bike: 0x1f1f1f, skin: 0xd8a179 }, id: `convoy${i}` });
      m.position.set(baseX - i * 2.2, 0, baseZ + 1.5);
      m.rotation.y = this.ry;
      this.convoyGroup.add(m);
      bikers.push({ mesh: m });
    }
    this.convoyGroup.visible = true;
    this.convoy = { bikers, waypoints: step.waypoints.map((p) => ({ ...p })), index: 0, speed: step.speed || 5.5, msgAt: 0 };
    this.ui.toast({ icon: '🏍️', title: 'Kolona kreće!', text: 'Drži se uz motore. Ako zaostaneš, čekaju te.' });
  }

  cancelConvoy(msg = false) {
    if (!this.convoy) {
      this.convoyGroup.visible = false;
      return;
    }
    this.clearGroup(this.convoyGroup);
    this.convoy = null;
    if (msg) this.ui.toast({ icon: '🏍️', title: 'Kolona je stala', text: 'Kolona opet kreće kad odeš s Poloja i vratiš se.' });
    this.updateTracker();
  }

  updateConvoy(dt) {
    const c = this.convoy;
    if (!c) {
      this.convoyGroup.visible = false;
      return;
    }
    const lead = c.bikers[0]?.mesh;
    if (!lead) return;
    const pDist = Math.hypot(lead.position.x - this.pos.x, lead.position.z - this.pos.z);
    if (pDist > 18) {
      if (this.time - c.msgAt > 9) {
        c.msgAt = this.time;
        this.ui.toast({ icon: '🏍️', title: 'Bikeri te čekaju', text: 'Priđi koloni — ne smiju te izgubiti.' });
      }
      return;
    }
    const wp = c.waypoints[c.index];
    if (!wp) {
      if (pDist < 14) {
        this.finishStep('bikerska_kolona');
        this.cancelConvoy(false);
      }
      return;
    }
    const dx = wp.x - lead.position.x;
    const dz = wp.z - lead.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 2.5) {
      c.index++;
      return;
    }
    const stepMove = Math.min(d, c.speed * dt);
    lead.position.x += (dx / d) * stepMove;
    lead.position.z += (dz / d) * stepMove;
    lead.rotation.y = Math.atan2(dx, dz);
    for (let i = 1; i < c.bikers.length; i++) {
      const b = c.bikers[i].mesh;
      const l = c.bikers[i - 1].mesh;
      const bx = l.position.x - Math.sin(l.rotation.y) * 2.2;
      const bz = l.position.z - Math.cos(l.rotation.y) * 2.2;
      b.position.x += (bx - b.position.x) * Math.min(1, dt * 4);
      b.position.z += (bz - b.position.z) * Math.min(1, dt * 4);
      b.rotation.y = l.rotation.y;
      b.userData.update?.(dt, this.time);
    }
    lead.userData.update?.(dt, this.time);
  }

  // ------------------------------------------------------------ polojske igre
  openSportsMenu(npc) {
    const q = QUEST_BY_ID.olimpijada;
    const st = this.progress.quests.olimpijada;
    const available = !st && meetsRequire(q, this.progress);
    const self = this;
    const options = [];
    if (available) {
      options.push({
        label: '📜 Prihvati Polojsku olimpijadu',
        primary: true,
        action: () => {
          self.ui.closeDialogue();
          self.startQuest(q);
        },
      });
    }
    for (const s of Object.values(SPORTS)) {
      options.push({
        label: `${s.icon} ${s.name}`,
        action: () => {
          self.ui.closeDialogue();
          self.startSport(s.id);
        },
      });
    }
    const lines = [
      'Odaberi igru. Pobjeda donosi kosti, XP i slavu među psima Poloja.',
      st?.status === 'active' ? 'Olimpijada je u tijeku — odigraj lopticu, utrku i plivanje.' : 'Ako pobijediš u sve tri, čeka te posebna nagrada.',
    ];
    options.push({ label: 'Kasnije', action: () => self.ui.closeDialogue() });
    this.ui.openDialogue({ npc, questTag: 'POLOJSKE IGRE', lines, options });
  }

  startSport(type) {
    if (this.region !== 'poloj') {
      this.ui.toast({ icon: '🏟️', title: 'Igre su na Poloju', text: 'Vrati se kod Rudija na polojsko igralište.' });
      return;
    }
    if (this.activity) {
      this.ui.toast({ icon: '🏟️', title: 'Igra je u tijeku', text: 'Prvo završi trenutnu igru.' });
      return;
    }
    if (this.igrice?.run || this.zabava?.run) {
      this.ui.toast({ icon: '🏟️', title: 'Igra je u tijeku', text: 'Prvo završi trenutnu igru.' });
      return;
    }
    const cd = (this.progress.sportCooldowns[type] || 0) - Date.now();
    if (cd > 0) {
      this.ui.toast({ icon: '⏱️', title: 'Odmori malo', text: `Rudi te čeka za ${Math.ceil(cd / 1000)} s.` });
      return;
    }
    this.clearGroup(this.sportGroup);
    const s = SPORTS[type];
    const act = { type, endsAt: this.time + s.duration, start: this.time, round: 0, cp: 0, carrying: false };
    const gy = (x, z) => this.world.groundHeight(x, z);
    // svjetlosni stup pokazuje kamo dalje (loptica, zastavica, bova, obruč ili Rudi)
    act.beacon = createBeacon(0x7fd4ff);
    act.beacon.scale.setScalar(0.6);
    this.sportGroup.add(act.beacon);
    if (type === 'fetch') {
      act.ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), new THREE.MeshLambertMaterial({ color: 0xd8e84a, emissive: 0x3a4410 }));
      act.ball.castShadow = true;
      this.sportGroup.add(act.ball);
      act.ballGoal = { x: SPORTS_FIELD.center.x, z: SPORTS_FIELD.center.z };
      this.throwBall(act);
    } else if (type === 'race') {
      this.pos.set(SPORTS_FIELD.raceTrack[0].x, gy(SPORTS_FIELD.raceTrack[0].x, SPORTS_FIELD.raceTrack[0].z), SPORTS_FIELD.raceTrack[0].z);
      this.dog.position.copy(this.pos);
      const goat = createGoat({ fur: 0x9a968c, horn: 0x6b5a44 });
      goat.position.set(SPORTS_FIELD.raceTrack[0].x + 1.8, 0, SPORTS_FIELD.raceTrack[0].z + 1.8);
      this.sportGroup.add(goat);
      act.goat = goat;
      act.goatCp = 0;
      act.goatPos = { x: SPORTS_FIELD.raceTrack[0].x + 1.8, z: SPORTS_FIELD.raceTrack[0].z + 1.8 };
      // zastavice s brojevima duž staze
      act.flags = SPORTS_FIELD.raceTrack.map((cp, i) => {
        const f = createRaceFlag(i + 1, i === SPORTS_FIELD.raceTrack.length - 1);
        f.position.set(cp.x, gy(cp.x, cp.z), cp.z);
        this.sportGroup.add(f);
        return f;
      });
    } else if (type === 'swim') {
      this.pos.set(SPORTS_FIELD.swimStart.x, gy(SPORTS_FIELD.swimStart.x, SPORTS_FIELD.swimStart.z), SPORTS_FIELD.swimStart.z);
      this.dog.position.copy(this.pos);
      this.swimming = false;
      act.buoys = [];
      for (const b of SPORTS_FIELD.swimBuoys) {
        const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), new THREE.MeshLambertMaterial({ color: 0xff7a3d, emissive: 0x401a08 }));
        buoy.position.set(b.x, 0.05, b.z);
        const last = act.buoys.length === SPORTS_FIELD.swimBuoys.length - 1;
        const tag = makeNameTag(last ? `🏁 bova ${act.buoys.length + 1} · cilj` : `bova ${act.buoys.length + 1}`, '#6fc3ff');
        tag.position.y = 1.4;
        tag.scale.multiplyScalar(0.75);
        buoy.add(tag);
        this.sportGroup.add(buoy);
        act.buoys.push(buoy);
      }
      const duck = createDuck();
      duck.position.set(SPORTS_FIELD.swimBuoys[0].x + 1.5, 0, SPORTS_FIELD.swimBuoys[0].z - 1.5);
      this.sportGroup.add(duck);
      act.duck = duck;
    } else if (type === 'arena') {
      this.pos.set(SPORTS_FIELD.center.x, gy(SPORTS_FIELD.center.x, SPORTS_FIELD.center.z + 6), SPORTS_FIELD.center.z + 6);
      this.dog.position.copy(this.pos);
      act.hoops = SPORTS_FIELD.hoops.map((h, i) => {
        const hoop = createHoop(i);
        hoop.position.set(h.x, gy(h.x, h.z), h.z);
        // obruč je okrenut prema sljedećem, da se kroz njega trči prirodno
        const nx = SPORTS_FIELD.hoops[i + 1] || SPORTS_FIELD.center;
        hoop.rotation.y = Math.atan2(nx.x - h.x, nx.z - h.z);
        this.sportGroup.add(hoop);
        return hoop;
      });
    }
    this.sportGroup.visible = true;
    this.activity = act;
    this.audio.success();
    this.ui.toast({ icon: s.icon, title: `${s.name} počinje!`, text: s.desc });
    this.updateTracker();
  }

  updateSport(dt) {
    const a = this.activity;
    if (!a) {
      this.sportGroup.visible = false;
      return;
    }
    if (this.region !== 'poloj') {
      this.cancelActivity(false);
      return;
    }
    if (this.stanka) {
      a.endsAt += dt;
      a.start += dt;
      return;
    }
    if (this.time > a.endsAt) {
      this.finishSport(false, 'Vrijeme je isteklo. Rudi kaže: pokušaj ponovno.');
      return;
    }
    // svjetlosni stup na sljedećem cilju
    const tgt = this.sportTarget(a);
    if (a.beacon) {
      a.beacon.visible = !!tgt;
      if (tgt) a.beacon.position.set(tgt.x, this.world.groundHeight(tgt.x, tgt.z) + (a.type === 'swim' ? 0.4 : 0), tgt.z);
      a.beacon.userData.update?.(dt, this.time);
    }
    if (a.flags) a.flags.forEach((f, i) => f.userData.setActive?.(i === a.cp, i < a.cp, this.time));
    if (a.hoops) a.hoops.forEach((h, i) => { h.visible = i >= a.cp; h.scale.setScalar(i === a.cp ? 1.12 + Math.sin(this.time * 4) * 0.04 : 1); });
    if (a.buoys) a.buoys.forEach((b, i) => { b.visible = i >= a.cp; b.position.y = 0.05 + Math.sin(this.time * 2 + i) * 0.06; });
    if (a.type === 'fetch') {
      if (a.throwing) {
        // loptica leti u luku od Rudija do mjesta pada
        const th = a.throwing;
        th.t = Math.min(1, th.t + dt / th.dur);
        const k = th.t;
        a.ball.position.set(
          th.from.x + (th.to.x - th.from.x) * k,
          th.from.y + (th.to.y - th.from.y) * k + Math.sin(Math.PI * k) * th.h,
          th.from.z + (th.to.z - th.from.z) * k,
        );
        if (k >= 1) {
          a.throwing = null;
          this.effects.dust(new THREE.Vector3(th.to.x, th.to.y + 0.05, th.to.z));
        }
      } else if (!a.carrying) {
        const d = Math.hypot(a.ball.position.x - this.pos.x, a.ball.position.z - this.pos.z);
        if (d < 1.6) {
          a.carrying = true;
          this.audio.pickup();
          this.ui.toast({ icon: '🎾', title: 'Loptica uzeta!', text: 'Vrati je Rudiju.' });
        }
      } else {
        // loptica je u ustima, ispred njuške
        const sc = this.dog.scale.x * (DOG_BY_ID[this.dogId].look?.size || 1);
        a.ball.position.set(this.pos.x + Math.sin(this.ry) * 0.72 * sc, this.pos.y + 0.6 * sc, this.pos.z + Math.cos(this.ry) * 0.72 * sc);
        const d = Math.hypot(SPORTS_FIELD.center.x - this.pos.x, SPORTS_FIELD.center.z - this.pos.z);
        if (d < 3.4) {
          a.round++;
          a.carrying = false;
          this.audio.pickup();
          if (a.round >= 5) {
            this.finishSport(true, 'Svih 5 lopti vraćeno! Rudi je ponosan.');
            return;
          }
          this.throwBall(a);
          this.ui.toast({ icon: '🎾', title: `Loptica ${a.round + 1}/5`, text: 'Rudi baca — trči!' });
          this.updateTracker();
        }
      }
      a.ball.rotation.y += dt * 2;
    } else if (a.type === 'race') {
      const track = SPORTS_FIELD.raceTrack;
      // koza ide prema sljedećoj zastavici
      if (a.goatCp < track.length) {
        const next = track[a.goatCp];
        const dx = next.x - a.goatPos.x;
        const dz = next.z - a.goatPos.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.4) a.goatCp++;
        else {
          const step = Math.min(d, 3.4 * dt);
          a.goatPos.x += (dx / d) * step;
          a.goatPos.z += (dz / d) * step;
          a.goat.position.set(a.goatPos.x, this.world.groundHeight(a.goatPos.x, a.goatPos.z), a.goatPos.z);
          a.goat.rotation.y = Math.atan2(dx, dz);
          a.goat.userData.update?.(dt, this.time);
        }
      }
      const cp = track[a.cp];
      if (cp && Math.hypot(cp.x - this.pos.x, cp.z - this.pos.z) < 3) {
        a.cp++;
        this.audio.pickup();
        if (a.cp >= track.length) {
          this.finishSport(true, '{Pobijedio|Pobijedila} si kozu! Rudi ne vjeruje svojim očima.');
          return;
        }
        this.ui.toast({ icon: '🚩', title: `Zastavica ${a.cp}/${track.length}`, text: 'Koza zaostaje!' });
        this.updateTracker();
      }
      if (a.goatCp >= track.length && a.cp < track.length) {
        this.finishSport(false, 'Koza je pobijedila. Koze su brže nego što izgledaju.');
      }
    } else if (a.type === 'swim') {
      const buoy = SPORTS_FIELD.swimBuoys[a.cp];
      if (buoy && Math.hypot(buoy.x - this.pos.x, buoy.z - this.pos.z) < 3.2) {
        a.cp++;
        this.audio.splash();
        this.effects.splash(new THREE.Vector3(this.pos.x, 0, this.pos.z));
        if (a.cp >= SPORTS_FIELD.swimBuoys.length) {
          this.finishSport(true, 'Sve tri bove! Rudi kaže da si {pravi savski pas|prava savska šapa}.');
          return;
        }
        this.ui.toast({ icon: '🌊', title: `Bova ${a.cp}/3`, text: 'Plivaj do sljedeće!' });
        this.updateTracker();
      }
      if (a.duck) {
        a.duck.position.x += Math.sin(this.time * 0.7) * dt * 0.6;
        a.duck.rotation.y += dt * 0.2;
      }
    } else if (a.type === 'arena') {
      const h = SPORTS_FIELD.hoops[a.cp];
      if (h && Math.hypot(h.x - this.pos.x, h.z - this.pos.z) < 2.4) {
        a.cp++;
        this.audio.pickup();
        this.effects.burst(new THREE.Vector3(h.x, 1.5, h.z), 0x7ac77d, 14, 3);
        if (a.cp >= SPORTS_FIELD.hoops.length) {
          this.finishSport(true, 'Arena je tvoja! Pet obruča bez greške.');
          return;
        }
        this.ui.toast({ icon: '🏟️', title: `Obruč ${a.cp}/5`, text: 'Nastavi!' });
        this.updateTracker();
      }
      for (const hoop of this.sportGroup.children) {
        if (hoop.userData.ring) hoop.userData.ring.rotation.z += dt * 1.2;
      }
    }
  }

  questById(id) {
    return QUEST_BY_ID[id];
  }

  dogSize() {
    return this.dog.scale.x * (DOG_BY_ID[this.dogId].look?.size || 1);
  }

  // Jednostavna nagrada za mini-igre i nalaze: kosti i XP s bonusima opreme i vještina
  rewardSimple({ bones = 0, xp = 0, icon = '🎉', title = 'Nagrada', text = '' }) {
    const stats = this.getStats();
    const b = Math.round(bones * stats.bones);
    const x = Math.round(xp * stats.xp);
    this.progress.bones = (this.progress.bones || 0) + b;
    if (x) this.addXp(x);
    this.audio.achievement();
    this.effects.confetti(new THREE.Vector3(this.pos.x, 1.2, this.pos.z));
    const parts = [];
    if (b) parts.push(`+${b} 🦴`);
    if (x) parts.push(`+${x} XP`);
    this.ui.toast({ icon, title, text: `${text}${parts.length ? ` (${parts.join(', ')})` : ''}`, kind: 'quest' });
    this.checkAchievements();
    this.updateHud(true);
    this.saveSoon();
  }

  sportTarget(a) {
    if (a.type === 'fetch') {
      if (a.throwing) return null;
      return a.carrying ? SPORTS_FIELD.center : { x: a.ball.position.x, z: a.ball.position.z };
    }
    if (a.type === 'race') return SPORTS_FIELD.raceTrack[a.cp] || null;
    if (a.type === 'swim') return SPORTS_FIELD.swimBuoys[a.cp] || null;
    if (a.type === 'arena') return SPORTS_FIELD.hoops[a.cp] || null;
    return null;
  }

  // Rudi baca lopticu u luku na slobodno mjesto na travi (ne u vodu ni u kuću)
  throwBall(a) {
    const w = this.world;
    const c = SPORTS_FIELD.center;
    let to = null;
    for (let i = 0; i < 40 && !to; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = 7 + Math.random() * 9;
      const x = c.x + Math.cos(ang) * r;
      const z = c.z + Math.sin(ang) * r;
      if (!w.isBlocked(x, z, 0.7, 0) && !w.isWater(x, z) && !w.isBlocked(x, z, 0.7, 0.5)) to = { x, z };
    }
    to = to || { x: c.x + 8, z: c.z + 2 };
    to.y = w.groundHeight(to.x, to.z) + 0.24;
    const from = { x: c.x, y: w.groundHeight(c.x, c.z) + 1.6, z: c.z };
    a.ball.position.set(from.x, from.y, from.z);
    a.throwing = { from, to, t: 0, dur: 0.95, h: 3.2 };
    a.carrying = false;
    this.audio.ui();
  }

  finishSport(win, text) {
    const a = this.activity;
    if (!a) return;
    const s = SPORTS[a.type];
    this.progress.sportCooldowns[a.type] = Date.now() + (win ? 30000 : 12000);
    if (win) {
      const stats = this.getStats();
      const udio = udioZaDanas(this.progress, `sport_${a.type}`);
      const bones = Math.round(s.reward.bones * stats.bones * udio);
      const xp = Math.round(s.reward.xp * stats.xp * udio * rastSRazinom(this.levelInfo.level));
      this.progress.bones = (this.progress.bones || 0) + bones;
      this.addXp(xp);
      this.progress.sports[a.type] = (this.progress.sports[a.type] || 0) + 1;
      this.progress.stats.sportWins = (this.progress.stats.sportWins || 0) + 1;
      this.dailyEvent('sport');
      if (Math.random() < 0.35) {
        const treats = ['kolacic', 'riblja', 'medenjak'];
        this.addTreat(treats[Math.floor(Math.random() * treats.length)], 1);
      }
      this.audio.achievement();
      this.effects.confetti(new THREE.Vector3(this.pos.x, 1.2, this.pos.z));
      this.ui.toast({ icon: s.icon, title: `${s.name}: pobjeda!`, text: `${text} (+${bones} 🦴, +${xp} XP)${napomenaUdjela(udio)}`, kind: 'quest' });
      this.oprema.nagradi('igra');
      this.checkSportsQuest(a.type);
    } else {
      this.audio.error();
      this.ui.toast({ icon: '⏱️', title: `${s.name}: pokušaj ponovno`, text });
    }
    this.sportGroup.visible = false;
    this.clearGroup(this.sportGroup);
    this.activity = null;
    this.checkAchievements();
    this.updateTracker();
    this.updateHud(true);
    this.saveSoon();
  }

  cancelActivity(msg = false) {
    if (!this.activity) {
      this.sportGroup.visible = false;
      return;
    }
    this.activity = null;
    this.clearGroup(this.sportGroup);
    if (msg) this.ui.toast({ icon: '🏟️', title: 'Igra prekinuta', text: 'Dođi opet kod Rudija.' });
    this.updateTracker();
  }

  checkSportsQuest(type) {
    const q = QUEST_BY_ID.olimpijada;
    const st = this.progress.quests.olimpijada;
    if (!q || !st || st.status !== 'active') return;
    const step = q.steps[st.step];
    if (!step || step.type !== 'sports') return;
    if (!step.targets.includes(type)) return;
    st.sportsDone = st.sportsDone || [];
    if (!st.sportsDone.includes(type)) st.sportsDone.push(type);
    const n = st.sportsDone.length;
    if (n >= step.count) {
      this.ui.toast({ icon: '🏅', title: 'Sve tri igre odigrane!', text: 'Vrati se Rudiju po nagradu.' });
      this.finishStep('olimpijada');
    } else {
      this.ui.toast({ icon: '🎯', title: `Olimpijada: ${n}/${step.count}`, text: `${SPORTS[type].name} je odigrana.` });
      this.updateTracker();
      this.saveSoon();
    }
  }

  // ------------------------------------------------------------ helperi za nove questove

  updateRideQuest() {
    const q = QUEST_BY_ID.jahanje;
    const st = this.progress.quests.jahanje;
    if (!q || !st || st.status !== 'active' || !this.mounted) return;
    const step = q.steps[st.step];
    if (!step || step.type !== 'ride') return;
    st.collected = st.collected || {};
    const arr = (st.collected[st.step] = st.collected[st.step] || []);
    let changed = false;
    this.objectives.forEach((o) => {
      if (o.questId !== 'jahanje' || o.kind !== 'ride' || arr[o.index]) return;
      if (Math.hypot(o.x - this.pos.x, o.z - this.pos.z) < 3.4) {
        arr[o.index] = true;
        changed = true;
        this.audio.pickup();
        this.effects.burst(new THREE.Vector3(o.x, 1.2, o.z), 0xffce7a, 16, 3);
        const n = arr.filter(Boolean).length;
        this.ui.toast({ icon: '🐎', title: `Kontrolna točka ${n}/${step.count}`, text: n >= step.count ? 'Sve točke su prijeđene! Sjaši (E) i javi se Rei.' : 'Nastavi jahati!' });
      }
    });
    if (changed) {
      if (arr.filter(Boolean).length >= step.count) {
        this.finishStep('jahanje');
      } else {
        this.refreshQuestVisuals();
        this.updateTracker();
        this.saveSoon();
      }
    }
  }

  startQuest(q) {
    this.progress.quests[q.id] = { status: 'active', step: 0, collected: {}, talked: [] };
    const st = this.progress.quests[q.id];
    // mlađi pas i onaj kojeg je vodič poslao po ovaj quest očekuju da strelica krene za njim, a iskusan pas zadržava praćeni
    if (q.id === (this.putokaz || this.vodicAuto?.id) || this.levelInfo.level < 10) this.progress.selectedQuest = q.id;
    if (q.id === 'olimpijada') {
      const step = q.steps[0];
      st.sportsDone = Object.keys(this.progress.sports || {}).filter((t) => step.targets.includes(t) && (this.progress.sports[t] || 0) > 0);
    }
    this.audio.success();
    const how = stepHow(q, 0);
    const nastavlja = this.nastaviRazgovor(q);
    if (!nastavlja) this.zvuk?.zahvali(NPC_BY_ID[q.giver]);
    if (nastavlja) this.ui.toast({ icon: '📜', title: 'Quest prihvaćen', tema: 'cilj', text: q.title, kind: 'quest' });
    else this.ui.toast({ icon: '📜', title: 'Quest prihvaćen', tema: 'cilj', text: `${q.title}: ${stepText(q, 0, st)}.${how ? ` ${how}` : ''}`, kind: 'quest', ms: 9000 });
    if (q.id === 'bikerska_kolona') this.startConvoy(q.steps[0]);
    if (q.id === 'olimpijada' && st.sportsDone.length >= q.steps[0].count) {
      setTimeout(() => this.finishStep('olimpijada'), 300);
    }
    if (q.steps[0]?.type === 'flag') setTimeout(() => !this.disposed && this.checkFlagSteps(), 300);
    this.refreshQuestVisuals();
    this.refreshNpcMarkers();
    this.updateTracker();
    this.saveSoon();
  }

  // Sljedeći korak je razgovor s likom koji upravo stoji pred psom: nastavi sam, bez novog [E].
  // Vraća true ako će se razgovor nastaviti (tada ne treba uputa „razgovaraj s…”).
  nastaviRazgovor(q) {
    const st = this.progress.quests[q.id];
    const korak = st.step;
    const step = q.steps[korak];
    const e = this.zadnjiSugovornik;
    if (!step || !e || e.region !== this.region || stepRegion(q, step) !== this.region) return false;
    const lik = step.type === 'riddle' || step.type === 'memory' ? q.giver : ['talk', 'izbor', 'donesi'].includes(step.type) ? step.npc || q.giver : null;
    if (lik !== e.npc.id && !(step.type === 'talk' && step.alt?.includes(e.npc.id))) return false;
    if (step.type === 'donesi' && this.koraci.fali(step).length) return false;
    const blizu = () => Math.hypot(e.npc.x - this.pos.x, e.npc.z - this.pos.z) < 6;
    if (!blizu()) return false;
    setTimeout(() => {
      if (this.disposed || st.status !== 'active' || st.step !== korak || this.ui.dialogueOpen || this.ui.modalOpen || this.traveling || !blizu()) return;
      // praćeni quest ima prednost, inače bi se lik mogao javiti zbog drugog posla
      this.progress.selectedQuest = q.id;
      this.talk(e);
    }, 450);
    return true;
  }

  finishStep(questId) {
    const q = QUEST_BY_ID[questId];
    const st = this.progress.quests[questId];
    if (!q || !st) return;
    const doneStep = q.steps[st.step];
    st.step += 1;
    if (doneStep?.setFlag) this.setFlag(doneStep.setFlag);
    if (doneStep?.daj) this.koraci.daj(doneStep.daj);
    if (doneStep?.travel) {
      const tr = doneStep.travel;
      setTimeout(() => this.travelTo(tr.region, { x: tr.x, z: tr.z, ry: tr.ry ?? Math.PI, text: tr.text || 'Letimo preko Dilja i Save prema Brodu…', icon: tr.icon || '✈️' }), 500);
    }
    this.coopTimer = 0;
    this.lastLocalBark = null;
    this.lastRemoteBark = null;
    if (st.step >= q.steps.length) {
      this.completeQuest(q);
    } else {
      this.audio.pickup();
      const next = q.steps[st.step];
      // „kako” stalno piše na „Tvoj put”; u poruci treba samo onome tko to još uči, ili kad korak ima svoju uputu
      const how = this.pocetnik || next.how ? stepHow(q, st.step) : '';
      if (!this.nastaviRazgovor(q)) this.ui.toast({ icon: '➡️', title: 'Novi cilj', tema: 'cilj', text: `${stepText(q, st.step, st) || next.title}${how ? `. ${how}` : ''}`, ms: how ? 9000 : undefined });
      this.refreshQuestVisuals();
      this.refreshNpcMarkers();
      this.updateTracker();
      this.saveSoon();
      // zastavica je možda postavljena i prije ovog koraka (npr. već je nešto kupljeno na tržnici)
      if (next.type === 'flag') setTimeout(() => !this.disposed && this.checkFlagSteps(), 300);
    }
  }

  completeQuest(q) {
    const st = this.progress.quests[q.id];
    st.status = 'done';
    st.step = q.steps.length;
    const stats = this.getStats();
    const bones = Math.round((q.reward.bones || 0) * stats.bones);
    const xp = Math.round((q.reward.xp || 0) * stats.xp);
    this.progress.bones = (this.progress.bones || 0) + bones;
    this.addXp(xp);
    if (q.reward.skillPoint) this.progress.skillPoints = (this.progress.skillPoints || 0) + q.reward.skillPoint;
    this.audio.success();
    this.ui.toast({
      icon: '🏆',
      title: `Quest dovršen: ${q.title}`,
      text: `${q.done} (+${bones} 🦴, +${xp} XP${q.reward.skillPoint ? `, +${q.reward.skillPoint} bod vještina` : ''})`,
      kind: 'quest',
    });
    // nagrade se javljaju poslije: prvo se vidi da je quest gotov
    if (q.reward.treat) this.addTreat(q.reward.treat, q.reward.qty || 1);
    if (q.reward.item) this.addEquipment(q.reward.item, { force: true });
    this.oprema.nagradi('quest', { min: (q.reward.xp || 0) >= 400 ? 'rare' : (q.reward.xp || 0) >= 150 ? 'uncommon' : null });
    if (q.reward.roba || q.reward.ugled) this.koraci.daj({ roba: q.reward.roba, ugled: q.reward.ugled });
    this.trenuci.quest();
    if (q.id === 'zvonce') this.unlock('prijatelj_macaka');
    this.krajevi?.onQuest(q);
    this.zvijezde?.onQuest(q);
    if (q.story) {
      const next = ALL_QUESTS.find((qq) => qq.story === q.story + 1);
      if (q.story === 5) {
        this.unlock('heroj_azila');
        this.ui.addChat({ sys: true, text: '🧡 Mrvica je doma! Glavna priča „Put kući” je dovršena.' });
      } else if (next) {
        const giver = NPC_BY_ID[next.giver];
        // tko je novo poglavlje već uzeo ne treba poziv
        setTimeout(() => !this.disposed && !this.progress.quests[next.id] && this.ui.toast({ icon: '📖', title: `Glavna priča: ${q.story + 1}. poglavlje`, text: `„${next.title}” — ${giver ? giver.name : ''}${meetsRequire(next, this.progress) ? ' te čeka.' : `. ${this.storyBlockHint(next)}`}`, kind: 'quest', ms: 9000 }), 2600);
      }
    }
    if (q.id === 'brodska_noc') {
      this.progress.flags.ship = true;
      this.worlds.brod?.setShipVisible?.(true);
      this.audio.boom();
      this.effects.fireworks(new THREE.Vector3(88, 4, 93));
      this.ui.toast({ icon: '🚢', title: 'Brod je stigao!', text: 'Kapetan Šime čeka na pristaništu kod mosta. Ukrcaj se za Poloj.' });
      this.ui.addChat({ sys: true, text: '🚢 Brod je pristao uz most! Kapetan Šime te čeka.' });
    }
    if (q.id === 'bikerska_kolona') {
      this.progress.flags.ramarinUnlocked = true;
      this.ui.toast({ icon: '🏍️', title: '{Dobrodošao|Dobrodošla} na Ramarin!', text: 'Konji, koze i pista 08/26 su pred tobom.' });
      setTimeout(() => this.travelTo('ramarin'), 900);
    }
    this.dailyEvent('quest');
    this.checkAchievements();
    this.refreshQuestVisuals();
    this.refreshNpcMarkers();
    this.updateTracker();
    this.updateHud(true);
    this.saveSoon();
  }

  // ------------------------------------------------------------ šuljanje (vrlo spori hod)
  toggleSuljanje(on = !this.suljanje) {
    if (on === this.suljanje) return;
    this.suljanje = on;
    this.suljanjeOd = this.time;
    if (on) {
      // šuljanje isključi trk (gumb 🏃 na mobitelu i trk na gamepadu)
      this.keys.delete('ShiftLeft');
      this.keys.delete('ShiftRight');
      if (this.platform?.pad) this.platform.pad.sprint = false;
    }
    this.ui.toast({
      icon: '🐢',
      title: on ? 'Šuljanje' : 'Normalan hod',
      text: on ? `Pas hoda vrlo polako, za uske prolaze i precizne skokove. ${keyText('[Sulj]')} ili trk vraća normalan hod.` : 'Pas opet hoda normalno.',
      ms: 3200,
    });
  }

  // ------------------------------------------------------------ pokreti psa (popis je u pokreti.js)
  doEmote(id) {
    if (!this.started || this.ui.dialogueOpen || this.ui.chatOpen || this.traveling || this.mounted || this.swimming) return;
    const em = POKRET_BY_ID[id];
    if (!em || this.zima?.ridePose() || this.vlak?.sjedim) return;
    if (this.emote && this.emote.kind === id) {
      this.emote = null; // ista tipka opet = ustani
      return;
    }
    this.emote = { kind: id, since: this.time, until: em.traje ? this.time + em.traje : Infinity };
    this.audio.ensure();
    if (id === 'howl') this.audio.howl();
    else if (!em.zvuk && !em.ritam) this.audio.ui();
    this.net.emote(id === 'howl' ? 'howl' : 'wag');
    const used = (this.progress.stats.emotes = this.progress.stats.emotes || []);
    if (!used.includes(id)) {
      used.push(id);
      this.ui.toast({ icon: em.icon, title: em.name, text: `${em.traje ? '' : 'Kreni bilo kamo i pas prestaje. '}Vide te i drugi igrači.` });
    }
    if (used.length >= 5) this.unlock('glumac');
    this.dailyEvent('emote');
  }

  // ------------------------------------------------------------ ljubimica Mrvica
  petWanted() {
    const f = this.progress.flags || {};
    if (f.mrvicaFound && !f.mrvicaHome) return true; // prati te od Ramarina do azila
    return !!f.mrvicaPet && !this.progress.petOff;
  }

  togglePet() {
    if (!this.progress.flags?.mrvicaPet) {
      this.ui.toast({ icon: '🐶', title: 'Još nemaš ljubimca', text: 'Prati glavnu priču „Put kući” — Vesna u azilu na Livadi treba pomoć.' });
      return;
    }
    this.progress.petOff = !this.progress.petOff;
    this.ui.toast({ icon: '🐶', title: this.progress.petOff ? 'Mrvica se odmara u azilu' : 'Mrvica opet ide s tobom', text: 'Tipka L je zove ili šalje na odmor.' });
    this.updatePet(0, true);
    this.saveSoon();
  }

  updatePet(dt, force = false) {
    const want = this.petWanted();
    if (!want) {
      if (this.pet) this.pet.mesh.visible = false;
      return;
    }
    if (!this.pet) {
      this.pet = new Follower(this.scene, MRVICA_DOG);
      force = true;
    }
    // dok pas leti, Mrvica ga čeka i dotrči kad sleti
    if (this.letenje?.vozi) {
      this.pet.mesh.visible = false;
      this.petCeka = true;
      return;
    }
    if (this.petCeka) {
      this.petCeka = false;
      force = true;
    }
    this.pet.mesh.visible = true;
    if (force) {
      const x = this.pos.x - Math.sin(this.ry) * 1.6;
      const z = this.pos.z - Math.cos(this.ry) * 1.6;
      this.pet.place(x, z, this.world.groundHeight(x, z));
    }
    if (dt > 0) this.pet.update(dt, this.pos, this.world, this.ry, this.emote?.kind || 'sit');
  }

  // ------------------------------------------------------------ dnevni zadaci
  ensureDaily() {
    const day = localDay();
    const d = this.progress.daily;
    if (d && d.day === day) return d;
    this.progress.daily = { day, tasks: pickDaily(day).map((id) => ({ id, n: 0, done: false })), streak: d?.streak || 0, lastFull: d?.lastFull || null, total: d?.total || 0 };
    return this.progress.daily;
  }

  /** `sto`: kad se broje različite stvari (lik, mjesto, kraj), ista se istog dana ne broji dvaput. */
  dailyEvent(type, amount = 1, sto = null) {
    const d = this.ensureDaily();
    let changed = false;
    for (const t of d.tasks) {
      const def = DAILY_BY_ID[t.id];
      if (!def || def.type !== type || t.done) continue;
      if (sto != null) {
        if (t.sto?.includes(sto)) continue;
        t.sto = [...(t.sto || []), sto];
      }
      t.n = Math.min(def.goal, (t.n || 0) + amount);
      changed = true;
      if (t.n >= def.goal) {
        t.done = true;
        d.total = (d.total || 0) + 1;
        const bonus = 1 + Math.min(DAILY.maxStreakBonus, (d.streak || 0) * DAILY.streakBonus);
        const rast = rastSRazinom(this.levelInfo.level);
        const st = this.getStats();
        const bones = Math.round(def.reward.bones * bonus * rast * st.bones);
        const xp = Math.round(def.reward.xp * bonus * rast * st.xp);
        this.progress.bones = (this.progress.bones || 0) + bones;
        this.addXp(xp);
        this.audio.success();
        this.ui.toast({ icon: def.icon, title: `Dnevni zadatak: ${def.title}`, text: `+${bones} 🦴, +${xp} XP${bonus > 1 ? ` (niz ×${bonus.toFixed(1)})` : ''}`, usput: true });
        if (d.total >= 10) this.unlock('vrijedan');
        if (d.tasks.every((x) => x.done)) {
          const y = new Date();
          y.setDate(y.getDate() - 1);
          d.streak = d.lastFull === localDay(y) ? (d.streak || 0) + 1 : 1;
          d.lastFull = d.day;
          this.progress.treatsBonus = true;
          this.addTreat('zvjezdica', 1);
          this.oprema.nagradi('dnevni');
          this.ui.toast({ icon: '🌟', title: 'Svi dnevni zadaci gotovi!', text: `Niz: ${d.streak} ${d.streak === 1 ? 'dan' : 'dana'}. Sutra te čekaju novi — i veći bonus.`, kind: 'quest' });
        }
        this.updateHud(true);
      }
    }
    if (changed) this.saveSoon();
  }

  setFlag(flag) {
    this.progress.flags = this.progress.flags || {};
    if (this.progress.flags[flag]) return;
    this.progress.flags[flag] = true;
    this.checkFlagSteps();
    this.krajevi?.onFlag();
    if (flag === 'mrvicaFound') this.ui.toast({ icon: '🐶', title: 'Mrvica ide s tobom!', text: 'Štene te prati u stopu. Pazi da ne zaostane.' });
    if (flag === 'mrvicaPet') this.ui.toast({ icon: '🧡', title: 'Mrvica je tvoja ljubimica', text: 'Prati te kroz cijeli svijet. Tipka L je šalje na odmor i zove natrag.', kind: 'quest' });
    this.refreshNpcMarkers();
    this.updatePet(0, true);
  }

  // koraci tipa "flag": gotovi čim pas ima zastavicu (npr. prošao je dvoranu u katakombama)
  checkFlagSteps() {
    const f = this.progress.flags || {};
    for (const q of ALL_QUESTS) {
      const st = this.progress.quests[q.id];
      if (!st || st.status !== 'active') continue;
      const step = q.steps[st.step];
      if (step?.type === 'flag' && f[step.flag]) {
        this.finishStep(q.id);
        return this.checkFlagSteps();
      }
    }
    return null;
  }

  followTrail(o) {
    const q = QUEST_BY_ID[o.questId];
    const st = this.progress.quests[o.questId];
    if (!q || !st || st.status !== 'active' || st.step !== o.stepIndex) return;
    const step = q.steps[o.stepIndex];
    st.collected = st.collected || {};
    const arr = (st.collected[o.stepIndex] = st.collected[o.stepIndex] || []);
    arr[o.index] = true;
    const n = arr.filter(Boolean).length;
    this.audio.tone(660 + n * 30, 0.07, 'sine', 0.08);
    this.effects.ring(new THREE.Vector3(o.x, this.world.groundHeight(o.x, o.z) + 0.1, o.z), 0x7fc5d0, 1.4, 0.5);
    if (n >= step.count) {
      this.ui.toast({ icon: '🐾', title: 'Trag je gotov!', text: `${step.title} — nos te nije prevario.` });
      this.finishStep(q.id);
    } else {
      if (n === 1 || n === Math.ceil(step.count / 2)) this.ui.toast({ icon: '🐾', tema: 'brojac', title: `Trag (${n}/${step.count})`, text: 'Miris je sve jači. Samo naprijed!' });
      this.refreshQuestVisuals();
      this.updateTrackerThrottled();
      this.saveSoon();
    }
  }

  collectObjective(obj) {
    const q = QUEST_BY_ID[obj.questId];
    const st = this.progress.quests[obj.questId];
    if (!q || !st) return;
    if (obj.hidden && !this.isRevealed()) {
      this.ui.toast({ icon: '👃', title: 'Ne vidiš to', text: 'Pritisni F i njuškaj — skriveno se otkriva nosom.' });
      return;
    }
    const step = q.steps[obj.stepIndex];
    st.collected = st.collected || {};
    const arr = (st.collected[obj.stepIndex] = st.collected[obj.stepIndex] || []);
    // korak „pravim redom”: stvari se skupljaju po skupinama (npr. prvo grane, pa grančice, pa trava)
    if (step.ordered) {
      const groups = step.orderGroups || step.spots.map((_, i) => [i]);
      const cur = groups.find((gr) => gr.some((i) => !arr[i])) || [];
      if (!cur.includes(obj.index)) {
        st.collected[obj.stepIndex] = [];
        this.audio.ui();
        this.effects.ring(new THREE.Vector3(obj.x, this.world.groundHeight(obj.x, obj.z) + 0.1, obj.z), 0xd05a4a, 1.6, 0.5);
        this.ui.toast({ icon: '💨', title: 'Krivi redoslijed!', text: `Sve se rasulo, kreni ispočetka. ${keyText(step.how || '')}` });
        this.refreshQuestVisuals();
        this.updateTracker();
        this.saveSoon();
        return;
      }
    }
    arr[obj.index] = true;
    const pos = new THREE.Vector3(obj.x, this.world.groundHeight(obj.x, obj.z) + 0.8, obj.z);
    if (obj.kind === 'dig') {
      this.audio.dig();
      this.effects.dust(pos);
      if (this.getStats().flags.has('kopac')) {
        this.progress.bones = (this.progress.bones || 0) + 1;
        this.ui.toast({ icon: '🦴', title: 'Kopački bonus', text: '+1 kost iz dubine.' });
      }
    } else {
      this.audio.pickup();
      this.effects.burst(pos, 0xffce7a, 14, 3);
    }
    const n = arr.filter(Boolean).length;
    if (obj.kind === 'dig') {
      const [icon, text] = /tartuf/.test(izvorno(obj.label)) ? ['🍄', 'Miris zemlje i šume — pravi tartuf!']
        : /stranica/.test(izvorno(obj.label)) ? ['📄', 'Malo zemljana, ali svako se slovo vidi.']
          : /zvon/.test(izvorno(obj.label)) ? ['🔔', 'Klinc! Ispod blata se sjaji mjed.'] : ['🥕', 'Zeko bi bio ponosan.'];
      this.ui.toast({ icon, title: `Iskopano (${n}/${step.count})`, text });
    }
    else this.ui.toast({ icon: '🔎', tema: 'brojac', title: `Nađeno (${n}/${step.count})`, text: obj.label });

    if (n >= step.count) {
      this.finishStep(q.id);
    } else {
      this.refreshQuestVisuals();
      this.updateTracker();
      this.updateHud(true);
      this.saveSoon();
    }
  }

  // ------------------------------------------------------------ pozicija / brzo putovanje
  regionUnlocked(region) {
    const f = this.progress.flags || {};
    if (region === 'brod') return true;
    if (region === 'poloj') return !!(f.ship || f.visitedPoloj);
    if (region === 'ramarin') return !!(f.ramarinUnlocked || f.visitedRamarin);
    if (region === 'vinogorje') return !!f.visitedVinogorje;
    if (region === 'katakombe') return !!f.kat_usao;
    if (region === 'labirint') return !!f.lab_usao;
    if (TAMNICE_FLAGS[region]) return !!f[TAMNICE_FLAGS[region]];
    if (region === 'dilj') return !!f.visitedDilj;
    if (region === 'papuk') return !!f.visitedPapuk;
    if (region === 'gajna') return !!f.visitedGajna;
    if (region === 'stribor') return !!f.visitedStribor;
    if (region === 'basne') return !!f.visitedBasne;
    if (region === 'sklonista') return true; // psima u posjet smije svatko, od prve razine
    if (region === 'predvorje') return !!f.poh_predvorje;
    if (region === 'zagreb') return true; // glavni trg otvorenog svijeta
    if (region === 'divljina') return true; // otvorena svakom psu, od prve razine
    return false;
  }

  // Najbliže slobodno mjesto (spirala) da pas ne završi u zidu.
  findFreeSpot(world, x, z, radius = 0.5) {
    const b = world.bounds;
    const ok = (px, pz) => px > b.minX + 1 && px < b.maxX - 1 && pz > b.minZ + 1 && pz < b.maxZ - 1 && !world.isBlocked(px, pz, radius);
    if (ok(x, z)) return { x, z };
    for (let r = 1; r <= 14; r += 1) {
      for (let a = 0; a < 16; a++) {
        const px = x + Math.cos((a / 16) * Math.PI * 2) * r;
        const pz = z + Math.sin((a / 16) * Math.PI * 2) * r;
        if (ok(px, pz)) return { x: px, z: pz };
      }
    }
    return null;
  }

  // Na ulasku: nastavi gdje je igrač stao (ako je mjesto valjano i regija otključana).
  restoreLastPosition() {
    const lp = this.progress.lastPos;
    if (!lp || !REGIONS.includes(lp.region) || !this.regionUnlocked(lp.region)) return false;
    const w = this.worlds[lp.region];
    if (!w || !Number.isFinite(lp.x) || !Number.isFinite(lp.z)) return false;
    const spot = this.findFreeSpot(w, lp.x, lp.z, 0.45);
    if (!spot) return false;
    const ry = Number.isFinite(lp.ry) ? lp.ry : Math.PI;
    this.switchRegion(lp.region, { pos: { x: spot.x, z: spot.z, ry }, silent: true });
    if (Number.isFinite(lp.yaw)) this.yaw = lp.yaw;
    if (Number.isFinite(lp.pitch)) this.pitch = THREE.MathUtils.clamp(lp.pitch, -0.06, 0.95);
    this.snapCamera = true;
    return true;
  }

  rememberPosition(force = false) {
    if (this.traveling || !this.world) return;
    if (this.region === 'papuk' && this.world.noNav) return; // s velike staze se vraća u dolinu
    if (!force && this.time - this.spawnedAt < 0.5) return;
    if (this.swimming && !force) return; // u vodi ne pamtimo (pas bi se pojavio usred Save)
    const lp = this.progress.lastPos;
    const moved = !lp || lp.region !== this.region || Math.hypot(lp.x - this.pos.x, lp.z - this.pos.z) > 0.6 || Math.abs((lp.ry || 0) - this.ry) > 0.3;
    if (!moved && !force) return;
    if (this.region === 'pohod') {
      const u = this.pohod?.ulazDuboke();
      if (u) {
        this.progress.lastPos = { region: u.region, x: u.out.x, y: 0, z: u.out.z, ry: u.out.ry, yaw: u.out.ry + Math.PI, pitch: 0.26 };
        return;
      }
      // pohod postoji samo dok ga ekipa igra: povratak je u predvorje (ili ravno u pohod ako još traje)
      this.progress.lastPos = { region: 'predvorje', x: PREDVORJE_SPAWN.x, y: 0, z: PREDVORJE_SPAWN.z, ry: PREDVORJE_SPAWN.ry, yaw: PREDVORJE_SPAWN.ry + Math.PI, pitch: 0.26 };
      return;
    }
    if (this.region === 'katakombe') {
      this.progress.lastPos = { region: 'katakombe', x: KATAKOMBE_SPAWN.x, y: 0, z: KATAKOMBE_SPAWN.z, ry: KATAKOMBE_SPAWN.ry, yaw: KATAKOMBE_SPAWN.ry + Math.PI, pitch: 0.26 };
      return;
    }
    const tsp = this.tamnice?.spawnFor(this.region);
    if (tsp) {
      // tamnica se svaki put rješava ispočetka: povratak uvijek kreće s ulaza
      this.progress.lastPos = { region: this.region, x: tsp.x, y: 0, z: tsp.z, ry: tsp.ry, yaw: tsp.ry + Math.PI, pitch: 0.26 };
      return;
    }
    if (this.region === 'labirint') {
      // labirint se mijenja svaki dan: povratak uvijek kreće s ulaza
      this.progress.lastPos = { region: 'labirint', x: LABIRINT_SPAWN.x, y: 0, z: LABIRINT_SPAWN.z, ry: LABIRINT_SPAWN.ry, yaw: LABIRINT_SPAWN.ry + Math.PI, pitch: 0.26 };
      return;
    }
    this.progress.lastPos = {
      region: this.region,
      x: Math.round(this.pos.x * 100) / 100,
      y: Math.round(this.pos.y * 100) / 100,
      z: Math.round(this.pos.z * 100) / 100,
      ry: Math.round(this.ry * 1000) / 1000,
      yaw: Math.round(this.yaw * 1000) / 1000,
      pitch: Math.round(this.pitch * 1000) / 1000,
      at: Date.now(),
    };
    if (!force) this.saveSoon();
  }

  fastTravelPoints() {
    const visited = new Set(this.progress.visited || []);
    return [...(this.gradnja?.zaKartu() || []), ...FAST_TRAVEL.map((p) => {
      const regionOpen = this.regionUnlocked(p.region);
      const known = regionOpen && (visited.has(p.zone) || p.id === 'brod_trg' || (p.id === 'poloj_dock' && regionOpen) || (p.id === 'ramarin_ulaz' && regionOpen) || (p.id === 'vino_ulaz' && regionOpen) || (p.id === 'dilj_podnozje' && regionOpen) || (p.id === 'papuk_dolazak' && regionOpen) || ((p.id === 'gj_skela' || p.id === 'st_rub') && regionOpen) || p.id === 'sk_dolazak' || (p.id === 'pred_trg' && regionOpen) || p.id === 'dv_vatriste' || p.id === 'zg_trg' || p.id === 'zg_portali' || p.id === 'dv_sport');
      return { ...p, unlocked: known, here: p.region === this.region && Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < 6 };
    })];
  }

  canFastTravel() {
    if (this.traveling) return 'Već putuješ.';
    if (this.ui.dialogueOpen) return 'Prvo završi razgovor.';
    if (this.activity) return 'Prvo završi igru koju igraš.';
    if (this.training) return 'Prvo završi trening.';
    if (this.convoy) return 'Ne ostavljaj kolonu! Prati bikere do kraja.';
    if (this.mounted) return 'Prvo sjaši s konja (E).';
    if (this.vlak?.sjedim) return 'Prvo siđi s vlakića (E).';
    if (this.time - this.lastFastTravel < FAST_TRAVEL_COOLDOWN) return 'Šape se još odmaraju. Pričekaj tren.';
    return null;
  }

  fastTravel(id) {
    if (id.startsWith('dom:')) return void this.gradnja.teleport(Number(id.slice(4)));
    const p = this.fastTravelPoints().find((x) => x.id === id);
    if (!p) return;
    if (!p.unlocked) {
      this.ui.toast({ icon: '🔒', title: 'Još nije otkriveno', text: this.regionUnlocked(p.region) ? `Prvo prošeci do mjesta „${p.name}”.` : REGION_INFO[p.region]?.lockHint || '' });
      return;
    }
    const why = this.canFastTravel();
    if (why) {
      this.ui.toast({ icon: '⏳', title: 'Ne može sada', text: why });
      return;
    }
    this.lastFastTravel = this.time;
    this.ui.closeAllModals();
    this.travelTo(p.region, { x: p.x, z: p.z, ry: p.ry, name: p.name, ...(UVIJEK_DOSTUPNI.includes(p.region) && { icon: p.icon }) });
  }

  /** Zvijezda na karti: isto mjesto kamo vodi „Tvoj put”, i kad pas još nema quest. */
  ciljNaKarti() {
    const t = this.selectedTarget();
    if (t) return t;
    const sn = this.putokaz ? null : this.storyNextGiver();
    if (sn?.giver) return { x: sn.giver.x, z: sn.giver.z, region: sn.region, label: sn.giver.name };
    const v = this.vodicCilj();
    return v && Number.isFinite(v.x) ? { x: v.x, z: v.z, region: v.kraj, label: v.tko || v.naslov } : null;
  }

  /**
   * Zadaci na velikoj karti, u svim otključanim krajevima: ciljevi aktivnih questova, likovi s novim zadatkom
   * i ostali likovi kao točkice. `quest` je zadatak do kojeg vodi dodir.
   */
  zadaciNaKarti() {
    const out = [];
    for (const q of this.activeQuests()) {
      const t = this.questTarget(q, false);
      if (t && Number.isFinite(t.x) && Number.isFinite(t.z)) out.push({ vrsta: 'quest', quest: q.id, x: t.x, z: t.z, region: t.region, naziv: q.title, pracen: q.id === this.progress.selectedQuest });
    }
    const ciljevi = [...out];
    for (const { npc, region } of this.npcs) {
      if (!this.regionUnlocked(region) || !this.npcVisible(npc)) continue;
      const { kind, quest } = this.oznakaLika(npc);
      if (ciljevi.some((c) => c.region === region && Math.hypot(c.x - npc.x, c.z - npc.z) < 1.5)) continue; // tu već stoji cilj questa
      out.push({ vrsta: 'lik', oznaka: kind, quest, x: npc.x, z: npc.z, region, naziv: npc.name });
    }
    return out;
  }

  /** Dodir zadatka na karti: prati ga i odmah pokaži trag šapa koji ostaje do dolaska. */
  vodiDoZadatka(id) {
    if (this.progress.quests[id]?.status === 'active') this.selectQuest(id, true);
    else this.putokaz = id;
    this.vodiDoCilja({ quest: id });
  }

  // Trag do cilja. S `quest` prati i pomicanje cilja, a ako je cilj u drugom kraju, trag krene kad pas onamo stigne.
  vodiDoCilja(vodi = null) {
    const t = vodi ? this.ciljVodenja(vodi) : this.ciljNaKarti();
    if (!t) return;
    this.vodi = vodi || { quest: t.questId, mjesto: t };
    this.audio.ui();
    this.updateTracker();
    if (t.region !== this.region) {
      this.ui.toast({ icon: '🧭', title: `${t.label}: ${REGION_INFO[t.region]?.short || t.region}`, text: `Otputuj tamo, a šapice će te voditi dalje. ${REGION_INFO[t.region]?.lockHint || ''}`, ms: 9000 });
      return;
    }
    this.ui.closeModal('mapModal');
    this.sniff = null;
    this.vodiAt = 0;
    this.ui.toast({ icon: '🐾', tema: 'njuh', title: `Trag: ${t.label}`, text: `${t.questTitle ? `${t.questTitle} · ` : ''}${Math.round(Math.hypot((t.finalX ?? t.x) - this.pos.x, (t.finalZ ?? t.z) - this.pos.z))} m. Slijedi šapice, ostaju dok ne stigneš.` });
  }

  ciljVodenja(vodi) {
    const q = QUEST_BY_ID[vodi.quest];
    const st = q && this.progress.quests[q.id];
    if (st) return st.status === 'active' ? this.questTarget(q) : null;
    if (vodi.mjesto) return vodi.mjesto;
    const lik = q && NPC_BY_ID[q.giver];
    return lik ? { x: lik.x, z: lik.z, region: lik.region || 'brod', label: lik.name, questTitle: q.title } : null;
  }

  // Dok pas ne stigne, trag se obnavlja. Kratki njuh za nešto drugo ima prednost i trag se poslije vrati.
  odrziVodenje() {
    if (!this.vodi || this.time < (this.vodiAt || 0) || (this.sniff && !this.sniff.vodi)) return;
    this.vodiAt = this.time + 0.4;
    const t = this.ciljVodenja(this.vodi);
    const fx = t?.finalX ?? t?.x;
    const fz = t?.finalZ ?? t?.z;
    const ovdje = t?.region === this.region;
    if (!t || (ovdje && Math.hypot(fx - this.pos.x, fz - this.pos.z) < 3.5)) this.vodi = null;
    if (!this.vodi || !ovdje) {
      this.sniff = null;
      return;
    }
    this.sniff = { ...(this.sniff || { x: t.x, z: t.z }), fx, fz, until: Infinity, label: t.label, quest: t.questTitle, vodi: true };
  }

  openMap(force = false) {
    const cilj = this.ciljNaKarti();
    const target = cilj && { ...cilj, x: cilj.finalX ?? cilj.x, z: cilj.finalZ ?? cilj.z };
    this.ui.toggleMap({
      region: this.region,
      world: this.world,
      worlds: this.worlds,
      player: { x: this.pos.x, z: this.pos.z, ry: this.ry },
      points: this.fastTravelPoints(),
      regions: REGIONS.map((r) => ({ id: r, ...REGION_INFO[r], unlocked: this.regionUnlocked(r) })),
      target,
      // put od psa do cilja, isti kojim vodi njuh
      put: target?.region === this.region ? this.navStep(target.x, target.z, target.label).pts : null,
      zadaci: this.zadaciNaKarti(),
      stvari: this.stvariNaKarti(),
      skrinje: this.chests.filter((c) => c.region === this.region && !c.opened).map((c) => ({ x: c.x, z: c.z })),
      staza: this.minimapCourse(),
      visited: this.progress.visited,
      players: this.igraci?.zaKartu() || [],
      onTravel: (id) => this.fastTravel(id),
      onPlayer: (id) => this.igraci?.teleport(id),
      onZadatak: (id) => this.vodiDoZadatka(id),
      onVodi: () => this.vodiDoCilja(),
    }, force);
  }

  // ------------------------------------------------------------ odabrani quest i trag
  activeQuests() {
    return ALL_QUESTS.filter((q) => this.progress.quests[q.id]?.status === 'active');
  }

  selectQuest(id, silent = false) {
    const q = QUEST_BY_ID[id];
    if (!q || this.progress.quests[id]?.status !== 'active') return;
    this.progress.selectedQuest = id;
    if (!silent) {
      this.audio.ui();
      const t = this.selectedTarget();
      const st = this.progress.quests[id];
      const how = stepHow(q, st.step);
      const gdje = t && t.region !== this.region ? ` (${REGION_INFO[t.region]?.short})` : '';
      this.ui.toast({ icon: '🧭', title: `Pratiš: ${q.title}`, text: `Sad: ${stepText(q, st.step, st)}${gdje}.${how ? ` ${how}` : ''}`, ms: 9000 });
    }
    this.updateTracker();
    this.saveSoon();
  }

  cycleQuest() {
    const list = this.activeQuests();
    if (!list.length) {
      this.ui.toast({ icon: '📜', title: 'Nema aktivnih questova', text: 'Priđi liku s ! i pritisni E.' });
      return;
    }
    const i = list.findIndex((q) => q.id === this.progress.selectedQuest);
    this.selectQuest(list[(i + 1) % list.length].id);
  }

  // Ako odabrani quest nije više aktivan, prebaci na prvi aktivni (prvo u ovoj regiji).
  ensureSelectedQuest() {
    const cur = this.progress.selectedQuest;
    if (cur && this.progress.quests[cur]?.status === 'active') return;
    const list = this.activeQuests();
    const here = list.find((q) => q.story && stepRegion(q, q.steps[this.progress.quests[q.id].step]) === this.region)
      || list.find((q) => stepRegion(q, q.steps[this.progress.quests[q.id].step]) === this.region);
    this.progress.selectedQuest = (here || list[0])?.id || null;
  }

  // Sljedeći cilj odabranog questa: { x, z, label, region }.
  /**
   * Redni broj koraka na koji treba pokazati. Tamnica se nakon izlaska ili osvježavanja složi ispočetka, a quest
   * ostane gdje je bio: dok su vrata ranije dvorane zatvorena, vodi se do nje, a ne u zid.
   */
  korakSad(q, st) {
    const step = q.steps[st.step];
    const T = step?.type === 'flag' && stepRegion(q, step) === this.region && this.tamnice?.byId[this.region];
    if (!T) return st.step;
    const i = q.steps.findIndex((s, k) => k < st.step && s.type === 'flag' && T.vrataZatvorena(s.flag));
    return i < 0 ? st.step : i;
  }

  questTarget(q, route = true) {
    const st = this.progress.quests[q.id];
    if (!st || st.status !== 'active') return null;
    const step = q.steps[this.korakSad(q, st)];
    if (!step) return null;
    const region = stepRegion(q, step);
    // mini igra za ovaj korak već traje: strelica vodi do njezina cilja, a ne natrag na start
    const uIgri = this.igrice?.zaKorak(step) && this.igrice.cilj();
    if (uIgri) return { x: uIgri.x, z: uIgri.z, label: uIgri.label || step.title, region };
    const near = (list) => {
      let best = null;
      let bestD = Infinity;
      for (const t of list) {
        const d = region === this.region ? Math.hypot(t.x - this.pos.x, t.z - this.pos.z) : 0;
        if (d < bestD) {
          bestD = d;
          best = t;
        }
      }
      return best;
    };
    const npcT = (id, label) => {
      const n = NPC_BY_ID[id];
      return n ? { x: n.x, z: n.z, label: label || n.name, region: n.region || 'brod' } : null;
    };
    const collected = st.collected?.[st.step] || [];
    let t = null;
    switch (step.type) {
      case 'spots':
      case 'dig':
      case 'hiddenSpots':
        t = near(step.spots.map((s, i) => ({ ...s, i })).filter((s) => !collected[s.i]).map((s) => ({ x: s.x, z: s.z, label: s.label || step.title })));
        break;
      case 'ride':
        t = near(step.spots.map((s, i) => ({ ...s, i })).filter((s) => !collected[s.i]).map((s) => ({ x: s.x, z: s.z, label: this.mounted ? 'kontrolna točka' : 'kontrolna točka (uzjaši konja)' })));
        if (!this.mounted && region === this.region) {
          const h = this.nearestHorse(9999);
          if (h) t = { x: h.mesh.position.x, z: h.mesh.position.z, label: `konj ${h.name}` };
        }
        break;
      case 'bark':
        t = near(step.targets.filter((_, i) => !collected[i]).map((s) => ({ x: s.x, z: s.z, label: 'sjena' })));
        break;
      case 'reach':
      case 'coopCenter':
        t = { x: step.x, z: step.z, label: step.title };
        break;
      case 'flag':
        t = step.x != null ? { x: step.x, z: step.z, label: step.title, flag: step.flag } : null;
        if (step.cilj === 'tamnica') {
          const d = sljedecaTamnica(this.progress, region === this.region ? this.pos : null);
          const tu = daljeUTamnici(this.progress, this.region, (f) => this.tamnice?.byId[this.region]?.vrataZatvorena(f));
          if (tu) t = { ...tu, flag: step.flag };
          else if (d) t = { x: d.entrance.out.x, z: d.entrance.out.z, label: d.name, flag: step.flag };
        } else if (step.cilj === 'duboka') t = { ...t, ...sljedecaDuboka(this.progress, this.levelInfo.level, this.region, this.pos) };
        else if (step.cilj === 'tabor') t = { ...t, ...sljedeciTabor(this.progress, region === this.region ? this.pos : null) };
        else if (step.cilj === 'igra') t = { ...t, ...sljedecaIgra(this.progress.zabava, this.region, this.pos, (r) => this.regionUnlocked(r)) };
        else if (step.cilj === 'stand') t = { ...t, ...this.trgovci?.sljedeciStand(region === this.region ? this.pos : null) };
        break;
      case 'coopPlates':
        t = near(step.plates.map((p) => ({ x: p.x, z: p.z, label: 'daska' })));
        break;
      case 'coopBark':
        t = near(step.bells.map((p) => ({ x: p.x, z: p.z, label: 'zvono' })));
        break;
      case 'talk':
        t = npcT(step.npc || q.giver);
        break;
      case 'zvijezda':
        t = this.zvijezde?.cilj(step) || { x: step.x, z: step.z, label: step.title };
        break;
      case 'dostava':
        t = this.koraci.cilj(q, step);
        break;
      case 'donesi': // dok nešto fali, vodi do onoga tko to prodaje
        t = (region === this.region && this.koraci.gdjeSkupiti(step)) || npcT(step.izvor && this.koraci.fali(step).length ? step.izvor : step.npc || q.giver);
        break;
      case 'talkMany':
        t = near(step.targets.filter((id) => !(st.talked || []).includes(id)).map((id) => npcT(id)).filter(Boolean));
        break;
      case 'herd':
        if (this.goatFlock.count() >= step.count) t = npcT(q.giver);
        else {
          const out = this.goatFlock.targets();
          t = out.length ? near(out) : { ...this.goatFlock.gateFront(), label: 'ulaz u kozji tor' };
        }
        break;
      case 'flock': {
        const out = this.chickens.targets();
        t = out.length ? near(out) : { ...this.chickens.penCenter(), label: 'kokošinjac' };
        break;
      }
      case 'convoy': {
        // prati kolonu: cilj je prvi motor (kolona čeka dok joj ne priđeš)
        const lead = this.convoy?.bikers?.[0]?.mesh;
        t = lead ? { x: lead.position.x, z: lead.position.z, label: 'bikerska kolona' } : npcT(q.giver);
        break;
      }
      case 'deliver':
        t = npcT(step.npc || step.to || q.giver);
        break;
      case 'trail': {
        const pt = step.points[collected.filter(Boolean).length] || step.points[step.points.length - 1];
        t = { x: pt.x, z: pt.z, label: step.label || 'trag' };
        break;
      }
      default:
        t = npcT(step.npc || q.giver);
        break;
    }
    if (!t) return null;
    if (route && (t.region || region) === this.region && this.world.routeVia) {
      const via = this.world.routeVia(this.pos, t);
      if (via) t = { ...t, ...via, finalX: t.x, finalZ: t.z };
    }
    return { region, ...t, questId: q.id, questTitle: q.title };
  }

  selectedTarget() {
    // dok traje izazov ili mini-igra, cilj je sljedeća točka staze (bova, obruč, cilj)
    const run = this.challenges?.runTarget?.();
    if (run) return { ...run, questTitle: 'Izazov' };
    if (this.region === 'pohod') return this.pohod?.cilj() || null;
    const uLetu = this.letenje?.cilj();
    if (uLetu) return uLetu;
    const cudo = this.cuda?.odabraniCilj();
    if (cudo) return cudo;
    const sport = this.sportovi?.cilj();
    if (sport) return sport;
    const dog = this.dogadanja?.cilj();
    if (dog) return dog;
    const poklon = this.bozic?.cilj();
    if (poklon) return poklon;
    if (this.activity && this.region === 'poloj') {
      const st = this.sportTarget(this.activity);
      if (st) return { x: st.x, z: st.z, region: 'poloj', label: 'sljedeći cilj', questTitle: 'Mini-igra' };
    }
    this.ensureSelectedQuest();
    const q = QUEST_BY_ID[this.progress.selectedQuest];
    return q ? this.questTarget(q) : null;
  }

  // ------------------------------------------------------------ Šapa po šapa
  applyRewards(list) {
    if (!Array.isArray(list) || !list.length) return;
    const ids = [];
    this.progress.bridgeRewards = this.progress.bridgeRewards || [];
    for (const r of list) {
      if (!r || !r.id) continue;
      ids.push(r.id);
      if (this.progress.bridgeRewards.includes(r.id)) continue; // već primljeno
      this.progress.bridgeRewards.push(r.id);
      // jednokratni uvoz XP-a iz aplikacije i niz dana zaredom smiju biti veći (granice računa server)
      const cap = r.kind === 'uvoz' ? { bones: 1500, xp: 3000 } : r.kind === 'niz' ? { bones: 300, xp: 300 } : r.kind === 'xp' ? { bones: 200, xp: 250 } : { bones: 100, xp: 100 };
      const bones = Math.max(0, Math.min(cap.bones, Number(r.bones) || 0));
      const xp = Math.max(0, Math.min(cap.xp, Number(r.xp) || 0));
      this.progress.bones = (this.progress.bones || 0) + bones;
      if (xp) this.addXp(xp, { bonus: false });
      if (r.kind === 'walk' && r.km) this.progress.stats.realWalkKm = Math.round(((this.progress.stats.realWalkKm || 0) + Number(r.km)) * 10) / 10;
      this.ui.toast({ icon: '🐾', title: 'Nagrada iz Šapa po šapa', text: `${String(naMomJeziku(r.text) || 'Stvarna aktivnost')} · +${bones} 🦴 +${xp} XP`, kind: 'quest' });
      this.ui.addChat({ sys: true, text: `🐾 ${String(naMomJeziku(r.text) || 'Stvarna aktivnost')}: +${bones} kostiju, +${xp} XP.` });
    }
    if (this.progress.bridgeRewards.length > 300) this.progress.bridgeRewards = this.progress.bridgeRewards.slice(-300);
    this.audio.success();
    this.checkAchievements();
    this.updateHud(true);
    this.saveSoon();
    this.net.rewardAck(ids);
  }

  openPawLink() {
    this.ui.openPawLink({
      linked: this.linked,
      onCode: () => this.net.linkCode(),
      onUnlink: () => this.net.unlink(),
      realWalkKm: this.progress.stats.realWalkKm || 0,
    });
  }

  // ------------------------------------------------------------ lavež i njuškanje
  bark() {
    if (!this.started || this.ui.dialogueOpen || this.ui.chatOpen || this.traveling) return;
    if (this.time - this.barkTimer < 0.35) return;
    this.barkTimer = this.time;
    this.audio.ensure();
    this.audio.bark(0.35, this.dogSize());
    this.net.emote('bark');
    const stats = this.getStats();
    const radius = stats.bark * (this.moci?.barkMul || 1);
    this.lastLocalBark = { time: this.time, x: this.pos.x, z: this.pos.z };
    this.trenuci.laj(this.dog);
    this.progress.stats.barks = (this.progress.stats.barks || 0) + 1;
    this.dailyEvent('bark');
    this.maze?.onBark();
    this.tamnice?.onBark();
    this.divljina?.onBark();
    this.zabava?.onBark();
    this.dogadanja?.onBark();
    this.zvijezde?.onBark(this.pos.x, this.pos.z);
    this.gradnja?.onBark(this.pos.x, this.pos.z, radius);
    this.sklonista?.onBark(this.pos.x, this.pos.z);
    this.checkAchievements();

    // otjeraj sjene
    let scared = 0;
    let tooWeak = false;
    let weakNeed = 0;
    for (const o of [...this.objectives]) {
      if (o.kind !== 'bark') continue;
      const d = Math.hypot(o.x - this.pos.x, o.z - this.pos.z);
      if (d >= radius) continue;
      if (o.minBark && radius < o.minBark) {
        tooWeak = true;
        weakNeed = Math.max(weakNeed, o.minBark);
        continue;
      }
      const q = QUEST_BY_ID[o.questId];
      const st = this.progress.quests[o.questId];
      st.collected = st.collected || {};
      const arr = (st.collected[o.stepIndex] = st.collected[o.stepIndex] || []);
      arr[o.index] = true;
      const pos = new THREE.Vector3(o.x, 1.0, o.z);
      this.effects.burst(pos, 0x8a4bff, 30, 5, { up: 2, gravity: 2 });
      this.effects.burst(pos, 0x14101a, 20, 3, { up: 1.5, gravity: 1 });
      scared++;
      const step = q.steps[o.stepIndex];
      const n = arr.filter(Boolean).length;
      if (step.visual === 'birds') this.ui.toast({ icon: '🐦', title: /svrak/.test(izvorno(step.label || '')) ? 'Svrake su odletjele!' : 'Čvorci su odletjeli!', text: `${n}/${step.count} jata otjerano.` });
      else this.ui.toast({ icon: '👻', title: izvorno(step.label) === 'bijes' ? 'Bijes je pobjegao!' : 'Sjena je pobjegla!', text: `${n}/${step.count} otjerano.` });
      if (n >= step.count) {
        this.finishStep(o.questId);
      }
    }
    if (tooWeak && this.time - this.lastTrainingMsg > 8) {
      this.lastTrainingMsg = this.time;
      this.ui.toast({ icon: '🔊', title: 'Lavež je preslab', text: `Tvoj lavež doseže ${Math.floor(radius)} m, a ova sjena se boji tek laveža od ${weakNeed} m. Nauči vještinu Glas (K) ili nosi Ogrlicu sa zvečkama (škrinja u Vrbovoj šumi).` });
    }
    // lavež gurne obližnje koze/kokoši od psa (malo prema ulazu), one u ogradi ostaju mirne
    this.goatFlock.bark(this.pos.x, this.pos.z, Math.min(12, 6 + radius * 0.4), 4.5);
    this.chickens.bark(this.pos.x, this.pos.z, Math.min(12, 6 + radius * 0.4), 4);
    if (scared) {
      this.audio.howl();
      this.refreshQuestVisuals();
      this.updateTracker();
      this.saveSoon();
    } else {
      this.saveSoon();
    }
    this.updatePrompt();
  }

  isTouch() {
    return !!(this.platform?.touchEnabled?.() || document.body.classList.contains('touchMode'));
  }

  // Navigacijska mreža regije (gradi se jednom, kad zatreba). U katakombama nema prečaca.
  navFor(world) {
    if (!world || world.mood === 'cave' || world.noNav || !world.colliders || !world.bounds) return null;
    if (world.navProzor) return world.navProzor(this.pos.x, this.pos.z);
    if (!world._nav) {
      try {
        world._nav = new NavGrid(world);
      } catch (err) {
        console.warn('nav', err);
        world._nav = null;
        world.mood = world.mood || 'nonav';
      }
    }
    return world._nav;
  }

  // Sljedeća točka puta do cilja (x, z) i put za otiske. Bez mreže: vrata/most iz routeVia.
  navStep(tx, tz, label = '') {
    const nav = this.navFor(this.world);
    const pts = nav ? nav.findPath(this.pos.x, this.pos.z, tx, tz, this.vlak?.naPutu()) : null;
    if (pts && pts.length) {
      const next = pts.find(([x, z]) => Math.hypot(x - this.pos.x, z - this.pos.z) > 1.2) || pts[pts.length - 1];
      return { x: next[0], z: next[1], pts };
    }
    const via = this.world.routeVia ? this.world.routeVia(this.pos, { x: tx, z: tz, label }) : null;
    return { x: via ? via.x : tx, z: via ? via.z : tz, pts: null };
  }

  updateSniffPath() {
    const s = this.sniff;
    if (!s) return;
    const st = this.navStep(s.fx, s.fz, s.label);
    if (this.statsNow?.flags.has('reflect')) this.nanjuseno = { x: s.fx, z: s.fz, label: s.label, region: this.region, pts: st.pts, at: this.time + 1.5 };
    s.x = st.x;
    s.z = st.z;
    this.showSniffTrail(st.pts ? samplePath(st.pts, this.pos.x, this.pos.z, 1.5, 24) : []);
  }

  // otisci šapa na tlu uzduž puta njuške
  showSniffTrail(points) {
    const MAX = 18;
    if (!this.sniffTrail) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d');
      x.fillStyle = '#fff';
      x.beginPath();
      x.ellipse(32, 40, 14, 12, 0, 0, Math.PI * 2);
      x.fill();
      for (const [tx, ty, r] of [[14, 22, 6.5], [25, 13, 7], [39, 13, 7], [50, 22, 6.5]]) {
        x.beginPath();
        x.arc(tx, ty, r, 0, Math.PI * 2);
        x.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0x0fb5a8, transparent: true, opacity: 0.85, depthWrite: false });
      const geo = new THREE.PlaneGeometry(0.58, 0.58);
      geo.rotateX(-Math.PI / 2);
      this.sniffTrail = new THREE.InstancedMesh(geo, mat, MAX);
      this.sniffTrail.frustumCulled = false;
      this.sniffTrail.renderOrder = 2;
      this.scene.add(this.sniffTrail);
      this._trailM = new THREE.Matrix4();
      this._trailQ = new THREE.Quaternion();
      this._trailE = new THREE.Euler();
      this._trailV = new THREE.Vector3();
      this._trailS = new THREE.Vector3(1, 1, 1);
    }
    const w = this.world;
    const n = Math.min(MAX, points.length);
    for (let i = 0; i < n; i++) {
      const [px, pz, ang] = points[i];
      const side = i % 2 ? 0.16 : -0.16; // lijeva-desna šapa
      const x = px + Math.cos(ang) * side;
      const z = pz - Math.sin(ang) * side;
      const water = w.isWater?.(x, z);
      const y = water ? (w.waterSurfaceAt ? w.waterSurfaceAt(x, z) : w.waterY ?? 0) + 0.06 : w.groundHeight(x, z) + 0.13;
      this._trailE.set(0, ang + Math.PI, 0); // prsti gledaju prema cilju
      this._trailQ.setFromEuler(this._trailE);
      this._trailV.set(x, y, z);
      const sc = 1 - (i / MAX) * 0.35;
      this._trailS.set(sc, 1, sc);
      this._trailM.compose(this._trailV, this._trailQ, this._trailS);
      this.sniffTrail.setMatrixAt(i, this._trailM);
    }
    this.sniffTrail.count = n;
    this.sniffTrail.instanceMatrix.needsUpdate = true;
    this.sniffTrail.visible = n > 0;
  }

  // sljedeće poglavlje priče koje još nije otključano
  storyNextLocked() {
    if (ALL_QUESTS.some((qq) => qq.story && this.progress.quests[qq.id]?.status === 'active')) return null;
    const quest = ALL_QUESTS.find((qq) => qq.story && !this.progress.quests[qq.id]);
    if (!quest || meetsRequire(quest, this.progress)) return null;
    return { quest };
  }

  // ------------------------------------------------------------ „Što sada?” (vodic.js)
  // prije prvog dovršenog questa događaji u svijetu se ne najavljuju: prvo jedan jasan zadatak
  get novak() {
    return !Object.values(this.progress.quests).some((q) => q.status === 'done');
  }

  // tko još uči osnove: manje poziva sa strane i kraće poruke o razini
  get pocetnik() {
    return Object.values(this.progress.quests).filter((q) => q.status === 'done').length < 3;
  }

  prijedlozi() {
    return prijedlozi(ALL_QUESTS, this.progress, {
      razina: this.levelInfo.level, region: this.region, pos: this.pos, sam: !this.remotes.size,
      npc: (id) => NPC_BY_ID[id],
      smije: (q) => meetsRequire(q, this.progress) && this.regionUnlocked(NPC_BY_ID[q.giver]?.region || 'brod') && (!NPC_BY_ID[q.giver] || this.npcVisible(NPC_BY_ID[q.giver])),
    });
  }

  // tamnice, događanja i mini igre za psa kojem ponestaje questova (ciljevi.js)
  ciljevi() {
    return ciljevi(this.progress, { razina: this.levelInfo.level, region: this.region, pos: this.pos, tamnice: TAMNICE_SPECS, otkriven: (r) => this.regionUnlocked(r) })
      .map((c) => ({ ...c, opis: this.ui.rod(c.opis) }));
  }

  // kamo vodič sada vodi: ono što je igrač odabrao, inače prvi prijedlog kad nema nijednog zadatka
  vodicCilj() {
    const st = this.progress.quests;
    if (this.putokaz && st[this.putokaz]) this.putokaz = null;
    if (!this.putokaz && (this.activity || this.activeQuests().length || this.storyNextGiver())) return null;
    // vlastiti prijedlog ostaje isti dok ga pas ne uzme ili ne promijeni kraj (da strelica ne skače)
    if (!this.putokaz && (!this.vodicAuto || st[this.vodicAuto.id] || this.vodicAuto.region !== this.region)) {
      const id = this.prijedlozi()[0]?.q.id || (this.levelInfo.level >= CILJEVI_OD && this.ciljevi()[0]?.id);
      this.vodicAuto = id ? { id, region: this.region } : null;
    }
    const id = this.putokaz || this.vodicAuto?.id;
    if (id?.startsWith('novo:')) {
      const c = this.novosti?.vodic();
      if (!c) this.putokaz = null;
      return c || null;
    }
    if (id?.includes(':')) return this.vodicDoCilja(id);
    const q = QUEST_BY_ID[id];
    const npc = q && NPC_BY_ID[q.giver];
    return npc ? { naslov: q.title, korak: `${npc.name} ima zadatak za tebe`, tko: npc.name, x: npc.x, z: npc.z, kraj: npc.region || 'brod' } : null;
  }

  // cilj koji nije quest vrijedi dok ga pas ne odradi (tada nestane s današnjeg popisa)
  vodicDoCilja(id) {
    if (this.vodicMeta?.id !== id || this.time - this.vodicMeta.t > 3) {
      const o = { razina: this.levelInfo.level, region: this.region, pos: this.pos, otkriven: () => true };
      const [vrsta, sto] = id.split(':');
      // samo taj cilj: inače bi se zbog druge, bliže tamnice činilo da je gotov
      const c = ciljevi(this.progress, { ...o, tamnice: vrsta === 'tamnica' ? TAMNICE_SPECS.filter((s) => s.id === sto) : [], samo: id }).find((x) => x.id === id);
      this.vodicMeta = { id, t: this.time, c };
    }
    const { c } = this.vodicMeta;
    if (!c) {
      this.putokaz = null;
      this.vodicAuto = null;
      return null;
    }
    if (c.unutra === this.region) return null;
    return { cilj: true, naslov: c.title, korak: c.korak, tko: c.title, x: c.x, z: c.z, kraj: c.kraj };
  }

  // gumb „Vodi me” u popisu questova
  vodiMe(id) {
    this.putokaz = id;
    this.ui.closeModal('questModal');
    this.updateTracker();
    this.njusiVodica();
  }

  njusiVodica(extra = '') {
    const v = this.vodicCilj();
    if (!v) return false;
    if (v.kraj !== this.region) {
      this.sniff = null;
      this.ui.toast({ icon: '🧭', title: `${v.tko}: ${REGION_INFO[v.kraj]?.short || v.kraj}`, text: `Otvori kartu (${this.isTouch() ? '🗺️' : 'T'}) i otputuj tamo. ${REGION_INFO[v.kraj]?.lockHint || ''}`, ms: 9000 });
      return true;
    }
    const d = Math.hypot(v.x - this.pos.x, v.z - this.pos.z);
    if (d <= 4) return false;
    this.sniff = { x: v.x, z: v.z, fx: v.x, fz: v.z, until: this.time + 12 + (this.getStats().reveal || 0), label: v.tko, quest: v.naslov };
    this.sniffRouteAt = 0;
    this.audio.tone(880, 0.1, 'sine', 0.1);
    this.ui.toast({ icon: '🐽', tema: 'njuh', title: `Trag: ${v.tko}`, text: `${v.cilj ? v.korak : v.naslov} · ${Math.round(d)} m${extra}` });
    return true;
  }

  // Kako do drugog kraja: kartom ako je otkriven, inače što ga otključava.
  kakoDo(region, tipka = this.isTouch() ? '🗺️' : 'T') {
    if (this.regionUnlocked(region)) return `Otvori kartu (${tipka}) i otputuj tamo.`;
    const zastavica = { poloj: 'ship', ramarin: 'ramarinUnlocked' }[region];
    return zastavica ? this.storyBlockHint({ require: { anyFlag: [zastavica] } }) : REGION_INFO[region]?.lockHint || '';
  }

  // Jasno reci što treba da se otvori sljedeće poglavlje (umjesto „kasnije”).
  storyBlockHint(quest) {
    const req = quest.require || {};
    const f = this.progress.flags || {};
    const has = (list) => (list || []).some((x) => f[x]);
    if (req.quest && this.progress.quests[req.quest]?.status !== 'done') return `Prvo dovrši „${QUEST_BY_ID[req.quest]?.title || req.quest}”.`;
    if (req.anyFlag?.includes('ship') && !has(req.anyFlag)) {
      const done = Object.values(this.progress.quests).filter((st) => st.status === 'done').length;
      const need = QUEST_BY_ID.brodska_noc?.require?.quests || 9;
      if (done < need) return `Do Poloja vozi brod. Pomozi ljudima i životinjama u Brodu (questovi ${done}/${need}), pa ga kod djeda Luke u parku pozovi s mosta.`;
      if (this.progress.quests.brodska_noc?.status === 'active') return 'Pozovi brod s mosta: zadatak „Brod dolazi”.';
      return 'Vrijeme je za brod do Poloja! Djed Luka u parku zna kako ga pozvati, a pomoći će i pas Bundaš.';
    }
    if (req.anyFlag?.includes('ramarinUnlocked') && !has(req.anyFlag)) return `Do Ramarina: ${REGION_INFO.ramarin?.lockHint || 'otključava se na Poloju.'}`;
    if (req.level) return `Treba razina ${req.level}.`;
    return 'Otključava se uskoro. Istražuj i pomaži drugima.';
  }

  // sljedeće poglavlje glavne priče koje igrač može uzeti (ako nijedno nije aktivno)
  storyNextGiver() {
    const storyActive = ALL_QUESTS.some((qq) => qq.story && this.progress.quests[qq.id]?.status === 'active');
    if (storyActive) return null;
    const quest = ALL_QUESTS.find((qq) => qq.story && !this.progress.quests[qq.id]);
    if (!quest || !meetsRequire(quest, this.progress)) return null;
    const giver = NPC_BY_ID[quest.giver] || null;
    const region = giver?.region || 'brod';
    let zone = '';
    if (giver && region === this.region) zone = this.world.zoneAt(giver.x, giver.z)?.name || '';
    return { quest, giver, region, zone };
  }

  // najbliži korak aktivnog questa u regiji u kojoj je pas (za njuh kad je praćeni quest drugdje)
  localQuestTarget() {
    let best = null;
    let bestD = Infinity;
    for (const q of ALL_QUESTS) {
      if (this.progress.quests[q.id]?.status !== 'active') continue;
      const t = this.questTarget(q);
      if (!t || t.region !== this.region) continue;
      const d = Math.hypot(t.x - this.pos.x, t.z - this.pos.z);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  }

  doSniff() {
    if (!this.started || this.ui.dialogueOpen || this.ui.chatOpen) return;
    this.audio.ensure();
    this.audio.ui();
    const sniffTime = 12 + (this.getStats().reveal || 0);
    this.revealUntil = this.time + sniffTime;
    this.dailyEvent('sniff');
    this.trenuci.njuh();
    this.refreshQuestVisuals();
    // rupe s blagom i izgubljene stvari u krugu
    const found = this.explore ? this.explore.onSniff() : { text: '' };
    this.dungeon?.onSniff();
    this.tamnice?.onSniff();
    if (this.igrice?.onSniff()) return; // mini-igra u tijeku (skrivača, kovanice, utrka)
    if (this.zabava?.onSniff()) return;
    if (this.tajne?.onSniff()) return; // zakopana tajna u blizini
    this.gradnja?.onSniff();
    this.istraga?.onSniff();
    if (this.divljina?.onSniff()) return; // događaj u blizini (pala zvijezda, duga…)
    if (this.maze?.onSniff()) return; // u labirintu njuh pokazuje samo nekoliko polja
    const extra = found.text ? ` · ${found.text}` : '';
    // Njuška vodi onamo kamo i „Tvoj put”. Izgubljena stvar ima prednost samo kad je pred nosom,
    // a početniku nikad: tek mu je rečeno da ga [F] vodi do prvog zadatka.
    const usputna = found.lost && !this.pocetnik && found.lost.d < 15 ? found.lost : null;

    // 0) igrač je u popisu questova odabrao „Vodi me”
    if (this.putokaz && this.njusiVodica(extra)) return;
    // 1) odabrani quest ima prednost, ali samo ako je u ovoj regiji. Ako je drugdje, njuška
    //    vodi do questa koji se može riješiti ovdje, pa tek onda kaže kamo otputovati.
    const tKey = this.isTouch() ? '🗺️' : 'T';
    let qt = this.selectedTarget();
    let away = null;
    if (qt && qt.region !== this.region) {
      away = qt;
      qt = this.localQuestTarget();
    }
    const awayNote = away ? ` Praćeni quest „${away.questTitle}” je u ${REGION_INFO[away.region]?.loc || away.region}.` : '';
    if (qt) {
      const d = Math.hypot(qt.x - this.pos.x, qt.z - this.pos.z);
      this.sniff = { x: qt.x, z: qt.z, fx: qt.finalX ?? qt.x, fz: qt.finalZ ?? qt.z, until: this.time + sniffTime, label: qt.label, quest: qt.questTitle };
      this.audio.tone(880, 0.1, 'sine', 0.1);
      // pas već stoji na startu izazova: reci što treba napraviti, ne samo „1 m”
      const hint = d < 6 ? this.challenges?.startHint?.(qt.flag) : '';
      if (hint) {
        this.ui.toast({ icon: '🏁', title: `Ovdje je START · ${qt.questTitle}`, text: `${hint}${extra}`, ms: 7000 });
        return;
      }
      this.ui.toast({ icon: '🐽', tema: 'njuh', title: `Trag: ${qt.label}`, text: `${qt.questTitle} · ${Math.round(d)} m.${awayNote}${extra}`, ms: away ? 7000 : 4800 });
      return;
    }
    // ovdje nema ništa za odabrani quest: prvo lik koji ovdje ima novi zadatak, inače kamo otputovati
    if (away) {
      let giver = null;
      let gd = Infinity;
      for (const e of this.npcs) {
        if (e.region !== this.region || !e.mesh.visible || !['!', '★', '!s'].includes(e.markerKind)) continue;
        const d = Math.hypot(e.npc.x - this.pos.x, e.npc.z - this.pos.z);
        if (d < gd) {
          gd = d;
          giver = e.npc;
        }
      }
      if (giver) {
        this.sniff = { x: giver.x, z: giver.z, fx: giver.x, fz: giver.z, until: this.time + sniffTime, label: giver.name };
        this.sniffRouteAt = 0;
        this.audio.tone(880, 0.1, 'sine', 0.1);
        this.ui.toast({ icon: '🐽', tema: 'njuh', title: `Trag: ${giver.name} ima zadatak`, text: `${Math.round(gd)} m odavde.${awayNote}${extra}`, ms: 7000 });
        return;
      }
      this.sniff = null;
      this.ui.toast({ icon: '🧭', title: `Trag vodi u ${REGION_INFO[away.region]?.short || away.region}`, text: `${away.questTitle}: ${away.label}. Ovdje nemaš drugih zadataka. ${this.kakoDo(away.region, tKey)}${extra}`, ms: 7000 });
      return;
    }

    // 2) glavna priča čeka: njuška vodi do lika koji ima sljedeće poglavlje
    const sn = this.storyNextGiver();
    if (sn && sn.giver && !usputna) {
      if (sn.region !== this.region) {
        this.sniff = null;
        this.ui.toast({ icon: '🧭', title: `Trag vodi u ${REGION_INFO[sn.region]?.short || sn.region}`, text: `${sn.giver.name} ima novo poglavlje priče. ${this.kakoDo(sn.region, tKey)}` });
        return;
      }
      const d = Math.hypot(sn.giver.x - this.pos.x, sn.giver.z - this.pos.z);
      if (d > 4) {
        this.sniff = { x: sn.giver.x, z: sn.giver.z, fx: sn.giver.x, fz: sn.giver.z, until: this.time + sniffTime, label: sn.giver.name, quest: sn.quest.title };
        this.sniffRouteAt = 0;
        this.audio.tone(880, 0.1, 'sine', 0.1);
        this.ui.toast({ icon: '🐽', tema: 'njuh', title: `Trag: ${sn.giver.name}`, text: `📖 ${sn.quest.title} · ${Math.round(d)} m${extra}` });
        return;
      }
    }

    // 3) bez questa: lik kojeg predlaže vodič, inače najbliža korisna stvar
    if (!usputna && this.njusiVodica(extra)) return;
    const targets = [];
    for (const b of this.bones) {
      if (!b.taken && b.region === this.region) targets.push({ x: b.x, z: b.z, label: 'kost' });
    }
    for (const c of this.chests) {
      if (!c.opened && c.region === this.region) targets.push({ x: c.x, z: c.z, label: 'škrinja' });
    }
    for (const t of this.treatPicks) {
      if (!t.taken && t.region === this.region) targets.push({ x: t.x, z: t.z, label: 'poslastica' });
    }
    for (const e of this.npcs) {
      if (e.region === this.region && e.mesh.visible && (e.markerKind === '!' || e.markerKind === '★' || e.markerKind === '!s')) targets.push({ x: e.npc.x, z: e.npc.z, label: `${e.npc.name} ima zadatak` });
    }
    let best = null;
    let bestD = Infinity;
    for (const t of targets) {
      const d = Math.hypot(t.x - this.pos.x, t.z - this.pos.z);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    if (found.lost) {
      const l = found.lost;
      this.sniff = { x: l.item.x, z: l.item.z, fx: l.item.x, fz: l.item.z, until: this.time + sniffTime, label: l.item.name };
      this.audio.tone(880, 0.1, 'sine', 0.1);
      this.ui.toast({ icon: l.item.icon, title: `Izgubljena stvar: ${l.item.name}`, text: `${Math.round(l.d)} m odavde. ${found.spots ? `I ${found.spots} rupa s blagom u blizini.` : ''}` });
      return;
    }
    if (!best) {
      // ovdje nema ničega: reci gdje drugdje čekaju novi questovi
      const elsewhere = {};
      for (const e of this.npcs) {
        if (e.region === this.region || !this.regionUnlocked(e.region) || !this.npcVisible(e.npc)) continue;
        const n = (QUESTS_BY_GIVER[e.npc.id] || []).filter((q) => !this.progress.quests[q.id] && meetsRequire(q, this.progress)).length;
        if (n) elsewhere[e.region] = (elsewhere[e.region] || 0) + n;
      }
      const tips = Object.entries(elsewhere).sort((a, b) => b[1] - a[1]).map(([r, n]) => `${REGION_INFO[r]?.short || r} (${n})`);
      let text = 'Njuška radi, ali u blizini nema ničega. Istraži svijet!';
      if (found.spots) text = `${found.text}. Rupe su označene stupom mirisa — kopaj s E.`;
      else if (tips.length) text = `Ovdje je sve riješeno. Novi zadaci čekaju: ${tips.join(', ')}. ${this.isTouch() ? '🗺️' : 'T'} = brzo putovanje.`;
      this.ui.toast({ icon: '🐽', title: found.spots ? 'Miris blaga!' : tips.length ? 'Ovdje nema traga' : 'Nema traga', text, ms: tips.length ? 7000 : 4800 });
      return;
    }
    this.sniff = { x: best.x, z: best.z, fx: best.x, fz: best.z, until: this.time + sniffTime, label: best.label };
    this.audio.tone(880, 0.1, 'sine', 0.1);
    this.ui.toast({ icon: '🐽', tema: 'njuh', title: `Trag: ${best.label}`, text: `Udaljeno ${Math.round(bestD)} m.${extra}` });
  }

  // ------------------------------------------------------------ voda / zone / kosti
  checkZone(force = false) {
    if (this.region === 'pohod') return this.ui.setZone(this.world.name);
    const zone = this.world.zoneAt(this.pos.x, this.pos.z);
    this.ui.setZone(zone.name);
    if (!force && this.letenje?.visoko) return; // mjesto se otkrije kad mu se priđe, a ne iz oblaka
    if (zone !== (ZONES_BY_REGION[this.region] || ZONES).at(-1)) this.dailyEvent('mjesto', 1, zone.id); // širi kraj oko mjesta ne vrijedi kao mjesto
    this.dailyEvent('kraj', 1, this.region);
    if (!this.progress.visited.includes(zone.id)) {
      this.progress.visited.push(zone.id);
      if (this.region === 'divljina') this.istraga?.provjeri();
      if (!force) {
        const pool = ZONES_BY_REGION[this.region] || ZONES;
        if (zone.fact) {
          // otkriće s zanimljivošću (Dilj gora): nagrada za istraživanje
          const places = pool.filter((z) => z.fact);
          const got = places.filter((z) => this.progress.visited.includes(z.id)).length;
          this.rewardSimple({ bones: 15, xp: 35, icon: '📍', title: `Otkriveno: ${zone.name} (${got}/${places.length})`, text: `Znaš li? ${zone.fact}` });
          const sve = { papuk: 'papuk_sve', dilj: 'dilj_sve', gajna: 'gajna_sve', stribor: 'stribor_sve', basne: 'basne_sve' }[this.region];
          if (sve && got >= places.length) this.unlock(sve);
        } else {
          const total = pool.length;
          const got = pool.filter((z) => this.progress.visited.includes(z.id)).length;
          this.ui.toast({ icon: '📍', title: zone.name, text: `Nova zona otkrivena (${got}/${total}).`, usput: true });
        }
      }
      this.checkAchievements();
      this.saveSoon();
    }
    if (this.region === 'poloj' && !this.progress.flags.visitedPoloj) {
      this.progress.flags.visitedPoloj = true;
      this.unlock('putnik');
      this.saveSoon();
    }
  }

  updateBones() {
    for (const b of this.bones) {
      if (b.taken || b.region !== this.region) continue;
      const d = Math.hypot(b.x - this.pos.x, b.z - this.pos.z);
      if (d < PICKUP_BONE && Math.abs(this.pos.y - this.world.groundHeight(b.x, b.z)) < 2.5) {
        b.taken = true;
        if (b.mesh) {
          this.trenuci.pokupi(b.mesh.position.clone());
          this.scene.remove(b.mesh);
          b.mesh = null;
        }
        if (!this.progress.pickedBones.includes(b.key)) this.progress.pickedBones.push(b.key);
        this.dailyEvent('bone');
        const bonus = kostiZaKost(this.getStats().bones);
        this.progress.bones = (this.progress.bones || 0) + bonus;
        this.audio.pickup();
        this.ui.toast({ icon: '🦴', title: `+${bonus} kost${bonus > 1 ? 'i' : ''}`, text: `Ukupno kostiju: ${this.progress.bones}` });
        this.checkAchievements();
        this.updateHud(true);
        this.saveSoon();
        break;
      }
    }
  }

  updateTreats() {
    for (const t of this.treatPicks) {
      if (t.taken || t.region !== this.region) continue;
      const d = Math.hypot(t.x - this.pos.x, t.z - this.pos.z);
      if (d < PICKUP_TREAT && !this.letenje?.vozi) {
        if (!this.addTreat(t.treat, 1)) break;
        t.taken = true;
        if (!this.progress.pickedTreats.includes(t.key)) this.progress.pickedTreats.push(t.key);
        this.dailyEvent('loot');
        if (t.mesh) {
          this.trenuci.pokupi(t.mesh.position.clone(), 'zvijezda', 0xffb347);
          this.scene.remove(t.mesh);
          t.mesh = null;
        }
        this.saveSoon();
        break;
      }
    }
  }

  /**
   * Tko hoda s WASD, strelicama okreće kameru (bez miša i klika). Tko hoda strelicama, i dalje hoda.
   * U vožnji i u sportu koji sam vodi kameru strelice uvijek skreću.
   */
  get streliceGledaju() {
    const s = this.sportovi;
    return !!this.hodaWasd && !s?.vozi && !s?.kadar && !this.cuda?.vozi && !this.daska?.vozi && !this.zima?.vozi && !this.letenje?.vozi;
  }
  /** Drži li igrač tipku za hodanje; strelica koja okreće kameru ne prekida kopanje ni pecanje. */
  get hodaTipkama() {
    return [...this.keys].some((k) => (/^Arrow/.test(k) ? !this.streliceGledaju : KRETANJE.has(k) && !k.startsWith('Shift')));
  }
  gledajStrelicama(dt) {
    const k = this.keys;
    const x = (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0);
    const y = (k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0);
    if (!x && !y) return;
    const sens = this.platform?.settings.sens || 1;
    this.gledaoAt = this.time;
    this.yaw -= x * dt * 2.4 * sens;
    this.pitch = THREE.MathUtils.clamp(this.pitch - y * dt * 1.2 * sens * (this.platform?.settings.invertY ? -1 : 1), -0.06, this.maxPitch());
  }

  // ------------------------------------------------------------ update
  update(dt, t) {
    WATER_TIME.value = this.time % 3600;
    if (this.disposed) return;
    this.time += dt;
    this.platform?.update(dt);
    this.vrijeme.update(!!this.analog && (this.analog.x !== 0 || this.analog.z !== 0));
    cuvar.korak('vlakVoznja', () => this.vlak?.vozi(dt));
    const uVlaku = !!this.vlak?.sjedim;
    const blocked = this.stanka || this.traveling || !!this.zabava?.drzi || uVlaku;
    const stats = this.getStats();
    this.herdPower = stats.herd;
    this.statsNow = stats;

    // ---- kretanje
    let ix = 0;
    let iz = 0;
    let poPalici = false;
    if (!blocked) {
      const k = this.keys;
      const gledaj = this.streliceGledaju;
      if (k.has('KeyW') || (!gledaj && k.has('ArrowUp'))) iz += 1;
      if (k.has('KeyS') || (!gledaj && k.has('ArrowDown'))) iz -= 1;
      if (k.has('KeyD') || (!gledaj && k.has('ArrowRight'))) ix += 1;
      if (k.has('KeyA') || (!gledaj && k.has('ArrowLeft'))) ix -= 1;
      if (gledaj) this.gledajStrelicama(dt);
      // palica (gamepad ili dodir)
      if (this.analog && ix === 0 && iz === 0) {
        ix = this.analog.x;
        iz = this.analog.z;
        poPalici = true;
      }
    }
    const runKey = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || !!this.analog?.run;
    // trk isključi šuljanje (zadnje što je igrač pritisnuo vrijedi)
    if (runKey && this.suljanje && this.suljanjeOd < this.time - 0.25) this.toggleSuljanje(false);
    // umoran pas ne trči dok se ne odmori (konj se ne umara)
    const en = this.izdrzljivost;
    const running = !blocked && runKey && !this.suljanje && (ix !== 0 || iz !== 0) && (this.mounted || en.smijeTrcati);
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);
    let dx = fx * iz + rx * ix;
    let dz = fz * iz + rz * ix;
    const len = Math.hypot(dx, dz);
    const moving = len > 0.01;
    if (moving) {
      dx /= len;
      dz /= len;
    }
    this.moveDir = moving ? { x: dx, z: dz } : null;
    let speed = (running ? 8.4 * en.trkMul : 4.3) * stats.speed;
    // palica: malo nagnuta = polako, do ruba = puni hod (trk je i dalje samo na gumb)
    const hodMul = poPalici && !running ? hodPoPalici(this.analog.x, this.analog.z) : 1;
    if (this.mounted) speed = (running ? 11.5 : 7.6) * stats.speed * (stats.flags.has('rider') ? 1.15 : 1);
    if (this.swimming) speed = 2.4 * stats.swim * en.plivanjeMul;
    if (this.world.isMud && this.world.isMud(this.pos.x, this.pos.z) && !stats.flags.has('mud')) speed *= 0.38;
    if (this.zima) speed *= this.zima.speedMul(running);
    if (this.gradnja) speed *= this.gradnja.brzinaMul();
    if (this.sportovi) speed *= this.sportovi.speedMul(running);
    if (this.pohod) speed *= this.pohod.speedMul();
    speed *= hodMul;
    // šuljanje: uvijek vrlo sporo, koliko god je pas brz (oprema, stablo, dev lik)
    if (this.suljanje) speed = Math.min(speed, this.mounted ? SULJANJE_BRZINA * 2 : SULJANJE_BRZINA);
    // Papuk: sanjke, skakaonica i led preuzimaju vodoravno kretanje
    // čuda Divljine (top, tobogan, tanjur, dinosaur) sama postavljaju psa, vidi cuda.vodi niže
    const vozi = !!this.cuda?.vozi || !!this.daska?.vozi || !!this.zima?.vozi || !!this.letenje?.vozi || !!this.sportovi?.vozi;
    const ride = vozi ? { vx: 0, vz: 0 } : this.zima?.ride(dt, moving ? { x: dx, z: dz } : null, stats) || this.sportovi?.ride(dt, moving ? { x: dx, z: dz } : null, stats) || this.pohod?.ride();
    if (ride) {
      this.vel.x = ride.vx;
      this.vel.z = ride.vz;
    } else {
      this.vel.x = THREE.MathUtils.lerp(this.vel.x, dx * speed, 1 - Math.exp(-dt * 12));
      this.vel.z = THREE.MathUtils.lerp(this.vel.z, dz * speed, 1 - Math.exp(-dt * 12));
    }
    // preskok ograde: let je zadan od odraza do doskoka, pas uvijek prijeđe na drugu stranu
    const vault = this.vault;
    if (vault) {
      this.vel.x = vault.dirX * vault.speed;
      this.vel.z = vault.dirZ * vault.speed;
    }
    // iskok iz rupe: do doskoka prema rubu
    if (this.naRub) {
      if ((this.grounded && this.time > this.naRub.od) || this.swimming || vozi || this.time - this.naRub.od > 3) this.naRub = null;
      else {
        this.vel.x = this.naRub.x * 3.5;
        this.vel.z = this.naRub.z * 3.5;
      }
    }
    // moć Juriš: kratak zalet, uz iste sudare kao i trk
    this.moci?.vodi(this.vel);
    // vjetar u tamnicama
    if (!vault) this.tamnice?.guraj(this.vel, dt);

    // ---- vodoravno kretanje uz sudare (preskakanje niskih prepreka, klizanje uz zid)
    const colRadius = this.mounted ? 0.62 : 0.42;
    const footY = this.pos.y;
    const w = this.world;
    const ign = vault ? vault.c : null;
    // u malim koracima, da ni brz konj pri niskom FPS-u ne "proleti" kroz tanku ogradu
    const subs = Math.max(1, Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.25));
    let hitX = false;
    let hitZ = false;
    for (let i = 0; i < subs; i++) {
      const stepX = (this.vel.x * dt) / subs;
      const stepZ = (this.vel.z * dt) / subs;
      if (!w.isBlocked(this.pos.x + stepX, this.pos.z + stepZ, colRadius, footY, ign)) {
        this.pos.x += stepX;
        this.pos.z += stepZ;
      } else {
        // klizi uz prepreku umjesto da stane
        if (!w.isBlocked(this.pos.x + stepX, this.pos.z, colRadius, footY, ign)) this.pos.x += stepX;
        else hitX = true;
        if (!w.isBlocked(this.pos.x, this.pos.z + stepZ, colRadius, footY, ign)) this.pos.z += stepZ;
        else hitZ = true;
      }
    }
    if (hitX) this.vel.x *= 0.25;
    if (hitZ) this.vel.z *= 0.25;
    this.uzZemlju(dt, moving && (hitX || hitZ) && !vault && !vozi && !uVlaku, dx, dz, colRadius);
    if (!uVlaku && !vozi) this.gradnja?.kopanje.izlazIzRupe(dt);
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, w.bounds.minX, w.bounds.maxX);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, w.bounds.minZ, w.bounds.maxZ);

    // ---- visina / plivanje
    const support = w.supportAt ? w.supportAt(this.pos.x, this.pos.z, this.pos.y, colRadius) : -Infinity;
    let gh = Math.max(w.tloIspod ? w.tloIspod(this.pos.x, this.pos.z, this.pos.y) : w.groundHeight(this.pos.x, this.pos.z), support);
    let swimming = !uVlaku && !vozi && support === -Infinity && w.isWater(this.pos.x, this.pos.z);
    // moć Hod po vodi: površina je tlo
    if (swimming && this.moci?.poVodi) {
      gh = Math.max(gh, (w.waterSurfaceAt ? w.waterSurfaceAt(this.pos.x, this.pos.z) : (w.waterY ?? -0.6)) + 0.04);
      swimming = false;
    }
    if (swimming) {
      const surf = w.waterSurfaceAt ? w.waterSurfaceAt(this.pos.x, this.pos.z) : (w.waterY ?? -0.6);
      if (!this.swimming) {
        // skok u vodu: pljusak na površini
        this.audio.splash();
        this.effects.splash(new THREE.Vector3(this.pos.x, surf, this.pos.z));
      }
      this.swimming = true;
      this.swimSurf = surf;
      this.grounded = false;
      this.vy = 0;
      // leđa i glava iznad vode, trbuh i noge ispod
      const depth = 0.5 * this.dogSize();
      this.pos.y = THREE.MathUtils.lerp(this.pos.y, surf - depth + Math.sin(this.time * 2.6) * 0.035, 1 - Math.exp(-dt * 5));
      this.paddleTimer = (this.paddleTimer || 0) - dt;
      if (this.paddleTimer <= 0) {
        const mv = Math.hypot(this.vel.x, this.vel.z) > 0.5;
        this.paddleTimer = mv ? 0.16 : 0.42;
        const fx = Math.sin(this.ry);
        const fz = Math.cos(this.ry);
        this.effects.paddle(new THREE.Vector3(this.pos.x + fx * 0.45 * this.dogSize(), surf + 0.02, this.pos.z + fz * 0.45 * this.dogSize()), fx, fz, mv);
        this.ringTimer = (this.ringTimer || 0) - this.paddleTimer;
        if (this.ringTimer <= 0) {
          this.ringTimer = mv ? 0.5 : 1.1;
          this.effects.ring(new THREE.Vector3(this.pos.x, surf + 0.01, this.pos.z), 0xeaf8ff, mv ? 0.55 : 0.75, mv ? 0.8 : 1.4);
        }
      }
      if (!this.progress.achievements.includes('plivac')) this.unlock('plivac');
    } else {
      if (this.swimming) {
        this.swimming = false;
        const surf = this.swimSurf ?? 0;
        this.effects.splash(new THREE.Vector3(this.pos.x, surf, this.pos.z));
        this.audio.splash();
      }
      if (this.grounded) this.lastGrounded = this.time;
      // skok: pamti pritisak 0.15 s i dopusti skok 0.12 s nakon silaska s ruba
      const wantJump = !vozi && this.jumpQueued != null && this.time - this.jumpQueued < 0.15;
      const canJump = !blocked && (this.grounded || this.time - (this.lastGrounded || -1) < 0.12);
      // dvostruki skok (vještina Akrobat): drugi odraz u zraku
      if (wantJump && !canJump && !this.grounded && !this.doubleJumped && !this.vault && !this.mounted && stats.flags.has('doublejump') && !this.zima?.naLeduSada && !this.sportovi?.run) {
        this.vy = Math.max(this.vy, 6.0 * (stats.jump || 1) * en.skokMul);
        en.trosi('skok');
        this.doubleJumped = true;
        this.jumpQueued = null;
        this.effects.ring(new THREE.Vector3(this.pos.x, this.pos.y + 0.1, this.pos.z), 0xffffff, 1.2, 0.35);
        this.audio.ui();
      }
      if (this.grounded) this.doubleJumped = false;
      if (wantJump && canJump && this.vy <= 0.01) {
        let vy = 6.6 * (stats.jump || 1) * (this.mounted ? 1 : en.skokMul);
        // ograda, živica ili niski zid ispred: skok je uvijek dovoljno visok i dug da se prijeđe
        const fdx = moving ? dx : Math.sin(this.ry);
        const fdz = moving ? dz : Math.cos(this.ry);
        const v = w.vaultTarget && !this.zima?.imaPoteze && !this.sportovi?.run && (this.mounted || en.smijeTrcati) ? w.vaultTarget(this.pos.x, this.pos.z, fdx, fdz, colRadius, this.pos.y, this.mounted ? 2.1 : 1.8) : null;
        if (v) {
          const rise = (v.c.h ?? 1) - this.pos.y + 0.22;
          vy = Math.max(vy, Math.sqrt(2 * 19 * Math.max(0.3, rise)));
          const flight = (2 * vy) / 19;
          const cur = Math.hypot(this.vel.x, this.vel.z);
          this.vault = { c: v.c, dirX: fdx, dirZ: fdz, speed: Math.max((v.dist / flight) * 1.08, Math.min(cur, 9)), start: this.time, until: this.time + flight + 0.3 };
          this.progress.stats.vaults = (this.progress.stats.vaults || 0) + 1;
          this.dailyEvent('ograda');
          if (this.progress.stats.vaults >= 10) this.unlock('preskakac');
        }
        this.vy = this.zima ? this.zima.skokNaLedu(vy, !!v) : vy;
        if (this.sportovi) this.vy = this.sportovi.skokUIgri(this.vy);
        if (!this.mounted) en.trosi('skok');
        this.grounded = false;
        this.lastGrounded = -1;
        this.jumpQueued = null;
        this.trenuci.skok();
        this.audio.ui();
      }
      // kraći skok ako se tipka pusti rano (bolja kontrola)
      const gravity = (this.vy > 0 && !this.keys.has('Space') && !this.vault && !this.moci?.mekano && !this.cuda?.meko && !this.letenje?.meko ? 30 : 19) * (this.cuda?.tezina ?? 1) * (this.zima?.tezina ?? 1);
      this.vy -= gravity * dt;
      this.pos.y += this.vy * dt;
      // u tunelu se glavom ne prolazi kroz strop
      if (this.vy > 0 && w.stropNad) {
        const strop = w.stropNad(this.pos.x, this.pos.z, footY, colRadius) - DOG_HEAD - 0.01;
        if (this.pos.y > strop) {
          this.pos.y = Math.max(gh, strop);
          this.vy = 0;
        }
      }
      if (this.pos.y <= gh) {
        if (!this.grounded && this.vy < -5) this.trenuci.doskok(-this.vy, gh);
        this.pos.y = gh;
        this.vy = 0;
        this.grounded = true;
      } else if (this.grounded && this.pos.y - gh < STEP_UP + 0.05 && this.vy <= 0) {
        // niz stepenicu ili s klupe: prati tlo bez "lebdenja"
        this.pos.y = gh;
        this.vy = 0;
      } else if (this.pos.y - gh > 0.05) {
        this.grounded = false;
      }
    }

    if (this.vault && ((this.grounded && this.time - this.vault.start > 0.15) || this.time > this.vault.until || this.swimming)) this.vault = null;

    // ---- nikad zaglavljen u zidu (doskok na ogradu, mrežna korekcija, novi spawn)
    if (uVlaku) this.vlak.posadi();
    else if (w.depenetrate) {
      const [nx, nz] = w.depenetrate(this.pos.x, this.pos.z, colRadius, this.pos.y, this.vault ? this.vault.c : null);
      this.pos.x = nx;
      this.pos.z = nz;
    }

    if (this.cuda?.vozi) this.cuda.vodi(dt, ix, iz, dx, dz);
    else if (this.letenje?.vozi) this.letenje.vodi(dt, blocked);
    else if (this.daska?.vozi) this.daska.vodi(dt, ix, iz);
    else if (this.sportovi?.vozi) this.sportovi.vodi(dt, ix, iz);
    else if (vozi) this.zima.vodi(dt, ix);
    en.update(dt, { trci: running && !this.letenje?.vozi, giba: moving, stats });

    // pokvaren položaj (NaN) ostao bi zauvijek i u spremljenom napretku: vrati zadnji dobar
    if (Number.isFinite(this.pos.x + this.pos.y + this.pos.z + this.vel.x + this.vel.z + this.vy)) {
      (this.dobraPoz ||= new THREE.Vector3()).copy(this.pos);
    } else {
      const sp = SPAWNS[this.region] || SPAWN;
      if (this.dobraPoz) this.pos.copy(this.dobraPoz);
      else this.pos.set(sp.x, 0, sp.z);
      this.vel.set(0, 0, 0);
      this.vy = 0;
      this.vault = null;
    }

    // ---- rotacija psa
    if (moving && !vozi) {
      const targetRy = Math.atan2(this.vel.x, this.vel.z);
      this.ry = lerpAngle(this.ry, targetRy, dt * 10);
    } else if (this.sugovornik && this.ui.dialogueOpen && !this.mounted && !this.swimming && !vozi) {
      // pas gleda onoga s kim razgovara
      const dx = this.sugovornik.position.x - this.pos.x;
      const dz = this.sugovornik.position.z - this.pos.z;
      const r = Math.hypot(dx, dz);
      if (r > 0.3 && r < 7) this.ry = lerpAngle(this.ry, Math.atan2(dx, dz), Math.min(1, dt * 6));
    }
    // kamera sama dođe iza psa dok se hoda palicom (nakon ručnog okretanja malo pričeka)
    if (poPalici && !ride && !vozi && !this.suljanje && !this.gradnja?.build && this.pitch < 1 && this.platform?.kameraPrati() && this.time - (this.gledaoAt ?? -9) > 1.1) {
      this.yaw += pratiKamera(this.yaw, this.ry, dt, hodMul);
    }
    this.dog.position.copy(this.pos);
    this.dog.rotation.y = this.ry;
    this.letenje?.nagniPsa(this.dog);
    const airborne = !this.grounded && !this.swimming;
    if (this.emote && (moving || airborne || this.swimming || this.mounted || this.time > this.emote.until)) this.emote = null;
    const zPose = uVlaku ? 'sit' : this.cuda?.poza || this.letenje?.poza || this.sportovi?.poza || this.zima?.ridePose();
    const potez = airborne ? null : this.daska?.potez || this.zima?.potez; // klizanje i hokej: potez ide i dok pas kliže
    const pose = potez || (this.mounted || zPose === 'sit' ? 'sit' : this.digging || this.dogadanja?.kopa || (this.gradnja?.kopanje.kopaSad && !moving) ? 'dig' : this.emote ? this.emote.kind : null);
    this.anim = potez || (zPose === 'sit' ? 'sit' : this.mounted ? 'ride' : this.swimming ? 'swim' : this.digging || this.gradnja?.zauzet || (this.gradnja?.kopanje.kopaSad && !moving) || this.dogadanja?.kopa ? 'dig' : airborne ? 'jump' : moving ? (running ? 'run' : 'walk') : pose || 'idle');
    this.dog.userData.update(dt, { moving: moving && !this.mounted && !zPose && !potez, running: running && !this.mounted && !zPose, airborne, speed: Math.hypot(this.vel.x, this.vel.z), pose, swimming: this.swimming, ...this.trenuci.stanjePsa(dt), ...this.sportovi?.kret });
    if (this.sportovi?.kret?.anim) this.anim = this.sportovi.kret.anim;
    this.updatePet(dt);
    this.updateHorses(dt);
    this.goatFlock.update(dt);
    this.updateSport(dt);
    this.golf.update(dt);
    this.explore.update(dt);
    this.chickens.update(dt);
    this.updateConvoy(dt);
    if (this.mounted) this.updateRideQuest();

    // ---- prašina konja; psu je diže svaka šapa zasebno (trenuci.js)
    if (running && this.grounded && this.mounted) {
      this.dustTimer -= dt;
      if (this.dustTimer <= 0) {
        this.dustTimer = 0.28;
        // na visini tla: na brdima je prašina prije ostajala ispod zemlje
        this.effects.dust(new THREE.Vector3(this.pos.x, this.pos.y + 0.1, this.pos.z), this.region === 'papuk' ? 0xf4f8ff : 0xc7b299);
      }
    }
    const stepDist = blocked ? 0 : Math.hypot(this.vel.x, this.vel.z) * dt;
    if (running && !blocked) {
      this.progress.stats.sprint = (this.progress.stats.sprint || 0) + stepDist;
      if (this.progress.stats.sprint > 1000) this.unlock('trkac');
    }
    // dnevni zadaci: skupljamo pa javljamo jednom u sekundi
    const acc = (this._dailyAcc = this._dailyAcc || { walk: 0, sprint: 0, swim: 0, together: 0, t: 0 });
    if (moving && !this.mounted && !this.swimming) acc.walk += stepDist;
    if (running && !this.swimming) acc.sprint += stepDist;
    if (this.swimming) acc.swim += dt;
    if (this.playersInRegion() > 1) {
      acc.together += dt;
      this.progress.stats.zajedno = (this.progress.stats.zajedno || 0) + dt;
    }
    acc.t += dt;
    if (acc.t > 1) {
      for (const k of ['walk', 'sprint', 'swim', 'together']) {
        if (acc[k] >= 1) {
          const whole = Math.floor(acc[k]);
          acc[k] -= whole;
          this.dailyEvent(k, whole);
        }
      }
      acc.t = 0;
    }

    // ---- pamćenje pozicije (svake 2 s)
    if (!this._lastPosSave || this.time - this._lastPosSave > 2) {
      this._lastPosSave = this.time;
      this.rememberPosition();
    }

    // ---- mreža
    if (this.time - this.lastStateSend > 0.07) {
      this.lastStateSend = this.time;
      this.net.state(this.pos.x, this.pos.y, this.pos.z, this.ry, this.anim, this.region, eqString(this.progress.equipped), this.petWanted() && this.pet?.mesh.visible ? 'mrvica' : '', this.levelInfo.level, this.put?.slava || 0, this.ukrasi?.tekst || '');
    }

    // ---- remote igrači
    this.guzva.update(dt, this.remotes, this.pos, this.platform?.gfx, (r) => ({ kljuc: `${r.eq}|${r.uk}`, def: remoteDef(r, this.mojiPsi.get(r.id)), eq: parseEq(r.eq), nosi: nosiIzTeksta(r.uk) }));
    for (const r of this.remotes.values()) {
      const tr = r.target;
      const k = 1 - Math.exp(-dt * 10);
      const riding = tr.anim === 'ride';
      r.mesh.position.x += (tr.x - r.mesh.position.x) * k;
      r.mesh.position.y += (tr.y + (riding ? 1.4 : 0) - r.mesh.position.y) * k;
      r.mesh.position.z += (tr.z - r.mesh.position.z) * k;
      r.ry = lerpAngle(r.ry, tr.ry, dt * 10);
      r.mesh.rotation.y = r.ry;
      this.vlak?.postaviPutnika(r);
      // prijatelj na konju: i mi vidimo konja ispod njega
      if (riding && r.mesh.visible && !r.horse) {
        r.horse = createHorse({ id: 'remote_horse', kind: 'horse', look: { body: 0x7a5236, mane: 0x2a1f16, muzzle: 0xcaa682 } });
        this.scene.add(r.horse);
      }
      if (r.horse && (!riding || !r.mesh.visible)) {
        this.scene.remove(r.horse);
        r.horse = null;
      }
      if (r.horse) {
        r.horse.position.set(r.mesh.position.x, r.mesh.position.y - 1.4, r.mesh.position.z);
        r.horse.rotation.y = r.ry;
        r.horse.userData.update?.(dt, this.time);
      }
      if (!r.mesh.visible) continue;
      const spd = Math.hypot(r.mesh.position.x - tr.x, r.mesh.position.z - tr.z);
      (r.skriven ? r.dvojnik.mesh : r.mesh).userData.update(dt, {
        moving: !riding && (tr.anim === 'walk' || tr.anim === 'run' || (tr.anim === 'swim' && spd > 0.05)),
        swimming: tr.anim === 'swim',
        running: tr.anim === 'run',
        airborne: tr.anim === 'jump',
        speed: spd > 0.4 ? 5 : 0,
        pose: riding ? 'sit' : tr.anim === 'dig' || POKRET_BY_ID[tr.anim] ? tr.anim : null,
        zivo: !riding,
        gledaj: r.mesh.position.distanceToSquared(this.pos) < 30 ? this.dog.position : null,
      });
      if (r.pet) r.pet.update(dt, r.mesh.position, this.world, r.ry, POKRET_BY_ID[tr.anim] ? tr.anim : 'sit');
    }

    // ---- NPC animacije i markeri
    let spoji = 1; // jedan lik po slici: četiri puta manje crtanja, a bez zastoja pri ulasku u kraj
    for (const entry of this.npcs) {
      if (!entry.mesh.visible) continue;
      if (spoji && spojiCovjeka(entry.mesh)) spoji--;
      // lik pogleda psa koji mu priđe
      if (entry.mesh.userData.gledaj !== undefined) {
        const gx = this.pos.x - entry.mesh.position.x;
        const gz = this.pos.z - entry.mesh.position.z;
        const kut = Math.atan2(gx, gz) - entry.mesh.rotation.y;
        const rel = Math.atan2(Math.sin(kut), Math.cos(kut));
        entry.mesh.userData.gledaj = gx * gx + gz * gz < 42 && Math.abs(rel) < 2 ? rel : null;
      }
      // lik ugašen u daljini (dalje.js) ne treba ni disati
      if (entry.mesh.userData.dalje?.n !== 2) entry.mesh.userData.update?.(dt, this.time);
      const bob = Math.sin(this.time * 2 + entry.npc.x) * 0.09;
      entry.wrap.position.y = entry.baseY + bob;
      const sp = entry.markerKind ? entry.sprites[entry.markerKind] : null;
      if (sp) sp.rotation.z = Math.sin(this.time * 2) * 0.08;
      // dok pas razgovara s likom, njegov uskličnik ne smeta u kadru
      // oznaka tik pred kamerom prekrila bi psa i pola zaslona (najviše na mobitelu)
      const kp = this.camera.position;
      const mp = entry.mesh.position;
      const predKamerom = entry.imaOznaku !== false && (kp.x - mp.x) ** 2 + (kp.z - mp.z) ** 2 + (kp.y - mp.y - entry.baseY) ** 2 < 16;
      entry.wrap.visible = entry.imaOznaku !== false && !predKamerom && !(this.sugovornik === entry.mesh && this.ui.dialogueOpen);
    }

    // ---- animacije ciljeva
    for (const o of this.objectives) {
      if (o.hidden) o.group.visible = this.isRevealed();
      if (o.group.userData.spin) {
        o.group.userData.spin.rotation.y += dt * 1.6;
        o.group.userData.spin.position.y = 1.15 + Math.sin(this.time * 2 + o.x) * 0.08;
      }
      if (o.group.userData.ring) o.group.userData.ring.scale.setScalar(1 + Math.sin(this.time * 3 + o.z) * 0.07);
      o.group.userData.update?.(dt, this.time);
    }

    // ---- kosti / poslastice / škrinje
    for (const b of this.bones) {
      if (b.mesh && b.region === this.region) {
        b.mesh.rotation.y += dt * 1.2;
        b.mesh.position.y = this.world.groundHeight(b.x, b.z) + 0.42 + Math.sin(this.time * 2 + b.i) * 0.06;
      }
    }
    for (const tp of this.treatPicks) {
      if (tp.mesh && tp.region === this.region) {
        tp.mesh.rotation.y += dt * 1.5;
        tp.mesh.position.y = this.world.groundHeight(tp.x, tp.z) + 0.25 + Math.sin(this.time * 2 + tp.i) * 0.05;
        if (tp.mesh.userData.halo) tp.mesh.userData.halo.material.opacity = 0.25 + Math.sin(this.time * 3) * 0.12;
      }
    }
    for (const c of this.chests) {
      if (c.mesh.visible && c.mesh.userData.glow) c.mesh.userData.glow.material.opacity = 0.3 + Math.sin(this.time * 2.5 + c.x) * 0.12;
    }
    this.updateBones();
    this.updateTreats();
    this.updateTraining(dt);
    this.updateCoop(dt);
    cuvar.korak('dungeon', () => this.dungeon?.update(dt));
    cuvar.korak('maze', () => this.maze?.update(dt));
    cuvar.korak('tamnice', () => this.tamnice?.update(dt));
    cuvar.korak('divljina', () => this.divljina?.update(dt));
    cuvar.korak('tajne', () => this.tajne?.update(dt));
    cuvar.korak('igrice', () => this.igrice?.update(dt));
    cuvar.korak('zabava', () => this.zabava?.update(dt));
    cuvar.korak('daska', () => this.daska?.update(dt));
    cuvar.korak('zima', () => this.zima?.update(dt));
    cuvar.korak('gradnja', () => this.gradnja?.update(dt));
    cuvar.korak('cuda', () => this.cuda?.update(dt));
    cuvar.korak('dogadanja', () => this.dogadanja?.update(dt));
    cuvar.korak('sportovi', () => this.sportovi?.update(dt));
    cuvar.korak('upute', () => { this.upute?.update(); this.izlazIgre?.update(); });
    cuvar.korak('trgovci', () => this.trgovci?.update());
    cuvar.korak('bozic', () => this.bozic?.update(dt));
    cuvar.korak('zagreb', () => this.zagreb?.update(dt));
    cuvar.korak('docek', () => this.docek?.update(dt));
    cuvar.korak('novosti', () => this.novosti?.update(dt));
    cuvar.korak('vlak', () => this.vlak?.update(dt));
    cuvar.korak('letenje', () => this.letenje?.update(dt));
    cuvar.korak('sklonista', () => this.sklonista?.update(dt));
    cuvar.korak('krajevi', () => this.krajevi?.update(dt));
    cuvar.korak('zvijezde', () => this.zvijezde?.update(dt));
    cuvar.korak('koraci', () => this.koraci?.update(dt));
    cuvar.korak('trznice', () => this.trznice?.update());
    cuvar.korak('igraci', () => this.igraci?.update(dt));
    cuvar.korak('razmjena', () => this.razmjena?.update());
    cuvar.korak('copori', () => this.copori?.update());
    cuvar.korak('pokreti', () => this.pokreti?.update(dt));
    cuvar.korak('pohod', () => this.pohod?.update(dt));
    cuvar.korak('moci', () => this.moci?.update(dt));
    cuvar.korak('trenuci', () => this.trenuci.update(dt));
    cuvar.korak('put', () => this.put?.update(dt));
    cuvar.korak('ukrasi', () => this.ukrasi?.update(dt));
    cuvar.korak('challenges', () => this.challenges?.update(dt));

    // ---- reach ciljevi i trag šapica
    for (const o of [...this.objectives]) {
      if (o.kind === 'trail') {
        if (Math.hypot(o.x - this.pos.x, o.z - this.pos.z) < o.radius) this.followTrail(o);
        continue;
      }
      if (o.kind === 'reach') {
        const d = Math.hypot(o.x - this.pos.x, o.z - this.pos.z);
        if (d < (o.radius || 8)) {
          this.finishStep(o.questId);
          this.effects.confetti(new THREE.Vector3(this.pos.x, 1.4, this.pos.z));
        }
      }
    }

    // ---- trag šapica: aktivni otisak pulsira, njuh (F) ih pojača
    if (this.objectiveGroups.length) {
      const revealed = this.isRevealed();
      const ph = (this.time * 0.8) % 1;
      for (const g of this.objectiveGroups) {
        const u = g.userData;
        if (u.trailRank === undefined || !u.mat) continue;
        const base = u.active ? 0.72 : 0.42 - u.trailRank * 0.1;
        u.mat.opacity = Math.min(1, base + (revealed ? 0.28 : 0) + (u.active ? Math.sin(this.time * 4) * 0.14 : 0));
        if (u.ring) {
          u.ring.scale.setScalar(1 + ph * (revealed ? 1.4 : 0.7));
          u.ring.material.opacity = 0.6 * (1 - ph);
        }
      }
    }

    // ---- njuškanje strelica
    this.odrziVodenje();
    if (this.sniff) {
      if (this.time > this.sniff.until) {
        this.sniff = null;
      } else {
        if (!this.sniffArrow) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 4), new THREE.MeshBasicMaterial({ color: 0x7ac77d }));
          cone.rotation.x = Math.PI / 2;
          const group = new THREE.Group();
          group.add(cone);
          this.sniffArrow = group;
          this.scene.add(group);
        }
        // trag zaobilazi kuće i ograde (kroz vrata), a otisci šapa na tlu pokazuju put
        if (this.sniff.fx != null && this.time >= (this.sniffRouteAt || 0)) {
          this.sniffRouteAt = this.time + 0.4;
          this.updateSniffPath();
        }
        this.sniffArrow.visible = true;
        this.sniffArrow.position.set(this.pos.x, this.pos.y + 2.1 + Math.sin(this.time * 4) * 0.08, this.pos.z);
        this.sniffArrow.rotation.y = Math.atan2(this.sniff.x - this.pos.x, this.sniff.z - this.pos.z);
      }
    }
    if (this.sniffArrow && !this.sniff) this.sniffArrow.visible = false;
    if (this.sniffTrail) {
      if (!this.sniff) this.sniffTrail.visible = false;
      else this.sniffTrail.material.opacity = 0.78 + Math.sin(this.time * 5) * 0.17;
    }

    // ---- zone / kamera / UI
    this.checkZone();
    this.updateCamera(dt);
    this.updatePrompt();
    this.updateHud();
    this.updateTrackerThrottled();
    this.effects.update(dt);
    this.world.update(dt, t);
    this.oborine?.update(dt);
    if (this.skyRig) {
      const fx = this.pos.x - Math.sin(this.yaw) * 28;
      const fz = this.pos.z - Math.cos(this.yaw) * 28;
      this.skyRig.update(dt, this.camera.position, { x: fx, y: this.pos.y, z: fz });
    }
    this.ambient?.update(dt);
    this.zvuk?.update(dt);

    if (this.time - this.lastBuffHud > 1) {
      this.lastBuffHud = this.time;
      const list = this.activeBuffs().map((b) => {
        const tr = TREATS[b.id];
        const remaining = Math.max(0, b.until - Date.now());
        const min = Math.floor(remaining / 60000);
        const sec = Math.floor((remaining % 60000) / 1000);
        return { icon: tr?.icon || '✨', name: tr?.name || b.id, remaining, timeText: `${min}:${String(sec).padStart(2, '0')}` };
      });
      this.ui.setBuffs([...(this.moci?.buffovi() || []), ...list]);
    }

    if (this.time - this.lastMap > 0.12) {
      this.lastMap = this.time;
      this.drawMinimap();
      this.updateTrackerArrows();
    }
  }

  updateTrackerThrottled() {
    if (!this._lastTracker || this.time - this._lastTracker > 0.6) {
      this._lastTracker = this.time;
      this.updateTracker();
      this.refreshNpcMarkers();
    }
  }

  // granice kamere (u gradnji u Divljini smije dalje i strmije)
  maxDist() {
    return this.gradnja?.uDivljini ? this.gradnja.maxDist() : 13;
  }
  maxPitch() {
    return this.gradnja?.uDivljini ? this.gradnja.maxPitch() : 0.95;
  }
  // Kadar razgovora (null = nitko ne priča ili nema mjesta za kameru).
  kadarRazgovora() {
    const lik = this.sugovornik;
    if (!lik || !this.ui.dialogueOpen || this.mounted) return null;
    const dx = lik.position.x - this.pos.x;
    const dz = lik.position.z - this.pos.z;
    const r = Math.hypot(dx, dz);
    if (r < 0.6 || r > 7) return null;
    const nx = dx / r;
    const nz = dz / r;
    const py = this.pos.y;
    // div (Regoč) ne stane u običan kadar: kamera se odmakne i pogleda gore prema licu
    if (lik.userData.visina == null) lik.userData.visina = new THREE.Box3().setFromObject(lik).getSize(new THREE.Vector3()).y;
    const v = lik.userData.visina;
    if (v > 3.2) {
      for (const k of [1.15, 0.9, 0.65]) {
        const x = lik.position.x - nx * v * k - nz * v * 0.3;
        const z = lik.position.z - nz * v * k + nx * v * 0.3;
        if (this.world.isBlocked(x, z, 0.35, py + 1.6)) continue;
        return { x, y: Math.max(py + 1.5, this.world.groundHeight(x, z) + 1.1), z, lx: lik.position.x, ly: lik.position.y + v * 0.4, lz: lik.position.z };
      }
    }
    // strana bliža sadašnjoj kameri ima prednost
    const strana = (this.camera.position.x - this.pos.x) * -nz + (this.camera.position.z - this.pos.z) * nx >= 0 ? 1 : -1;
    for (const s of [this.stranaKadra || strana, -(this.stranaKadra || strana)]) {
      const x = this.pos.x - nx * 2.5 - nz * 1.9 * s;
      const z = this.pos.z - nz * 2.5 + nx * 1.9 * s;
      if (this.world.isBlocked(x, z, 0.35, py + 1.6)) continue;
      this.stranaKadra = s;
      const y = Math.max(py + 1.95, this.world.groundHeight(x, z) + 1.1);
      // pogled je spušten jer donji dio zaslona zauzima tekst razgovora
      return { x, y, z, lx: this.pos.x + dx * 0.75, ly: (py + lik.position.y) / 2 + 0.75, lz: this.pos.z + dz * 0.75 };
    }
    return null;
  }

  // točka na psu prema kojoj gleda kamera (null = pogled s vidikovca ili odozgo)
  kameraCilj() {
    if (this.vlak?.sjedim || this.sportovi?.kadar || this.vistaT > 0.02 || this.pitch > 1) return null;
    return this._kamCilj.set(this.pos.x, (this.swimming ? this.swimSurf ?? this.pos.y : this.pos.y) + 1.15 + (this.mounted ? 1.35 : 0) + (this.cuda?.kamera || this.letenje?.kamera || 0), this.pos.z);
  }
  updateCamera(dt) {
    if (this.vlak?.kamera(this.camera, dt) || this.sportovi?.kamera(this.camera, dt) || this.docek?.kamera(this.camera, dt)) return;
    // glatki prijelaz na zadani nagib (🔭 pogled odozgo) i povratak u granice nakon gradnje
    if (this.pitchCilj != null) {
      this.pitch = THREE.MathUtils.lerp(this.pitch, this.pitchCilj, 1 - Math.exp(-dt * 5));
      if (Math.abs(this.pitch - this.pitchCilj) < 0.005) this.pitchCilj = null;
    }
    const mp = this.maxPitch();
    if (this.pitch > mp && this.pitchCilj == null) this.pitch = THREE.MathUtils.lerp(this.pitch, mp, 1 - Math.exp(-dt * 5));
    const md = this.maxDist();
    if (this.dist > md) this.dist = THREE.MathUtils.lerp(this.dist, md, 1 - Math.exp(-dt * 5));
    const vise = this.cuda?.kamera || this.letenje?.kamera || 0; // divovski pas, dinosaur, leteći tanjur, avion
    const ride = (this.mounted ? 1.35 : 0) + vise;
    const py = this.swimming ? (this.swimSurf ?? this.pos.y) + 0.05 : this.pos.y;
    const targetY = py + 1.15 + ride;
    const yaw = this.yaw;
    const pitch = this.pitch;
    const ox = Math.sin(yaw) * Math.cos(pitch);
    const oz = Math.cos(yaw) * Math.cos(pitch);
    // kolizija kamere: idi od psa prema kameri i stani prije prvog zida
    // na konju je kamera malo dalje, da se vidi i konj i put ispred
    const want = this.dist + (this.mounted ? 1.6 : 0) + vise * 2;
    let d = want;
    const step = 0.35;
    for (let k = 0.8; k <= want; k += step) {
      if (this.world.isBlocked(this.pos.x + ox * k, this.pos.z + oz * k, 0.35, py + 0.9 + Math.sin(pitch) * k, BEZ_ZEMLJE)) {
        d = Math.max(1.6, k - step);
        break;
      }
    }
    // glatko primicanje, brzo odmicanje od zida (bez trzanja)
    this.camDist = this.camDist == null ? d : d < this.camDist ? d : THREE.MathUtils.lerp(this.camDist, d, 1 - Math.exp(-dt * 4));
    d = this.camDist;
    let cx = this.pos.x + ox * d;
    let cz = this.pos.z + oz * d;
    let cy = py + 1.9 + Math.sin(pitch) * d + ride;
    const camGround = this.world.groundHeight(cx, cz);
    cy = Math.max(cy, camGround + 0.7);
    // pod zemljom kamera ostaje u tunelu: ide unatrag dokle ima mjesta i ne diže se kroz strop
    const strop = this.world.stropNad ? this.world.stropNad(this.pos.x, this.pos.z, py, 0.1) : Infinity;
    const uTunelu = strop < py + 6;
    let gledaj = targetY;
    if (uTunelu) {
      const najvise = strop - 0.22;
      gledaj = Math.min(targetY, najvise);
      let k = 0.3;
      cy = Math.min(py + 0.75, najvise);
      for (let q = 0.45; q <= Math.min(want, 5); q += 0.15) {
        const y = Math.max(py + 0.35, Math.min(py + 0.75 + Math.sin(pitch) * q, this.world.stropNad(this.pos.x + ox * q, this.pos.z + oz * q, py, 0.1) - 0.22));
        if ([-0.15, 0.15].some((u) => this.world.uZemlji(this.pos.x + ox * (q + 0.15) + oz * u, y, this.pos.z + oz * (q + 0.15) - ox * u)) || this.world.isBlocked(this.pos.x + ox * q, this.pos.z + oz * q, 0.1, y - 0.3, BEZ_ZEMLJE)) break;
        k = q;
        cy = y;
      }
      cx = this.pos.x + ox * k;
      cz = this.pos.z + oz * k;
    } else if (this.world.strmo) {
      const kopano = !!this.world.naKopanom?.(this.pos.x, this.pos.z);
      const uzorci = kopano ? GUSTO : [0.3, 0.55, 0.8];
      const meta = kopano ? py + 0.6 + ride : targetY; // u rupi se mora vidjeti cijeli pas, ne samo glava
      // na strmini se kamera digne toliko da brijeg ne stane između nje i psa
      const koliko = (r) => {
        let v = cy;
        for (const u of uzorci) v = Math.max(v, meta + (this.world.groundHeight(this.pos.x + ox * r * u, this.pos.z + oz * r * u) + 0.45 - meta) / u);
        return v;
      };
      let treba = koliko(d);
      const najvise = Math.max(cy, targetY + d * 1.5);
      if (treba > najvise && kopano) {
        // pas je u iskopanoj rupi: kamera mu dođe skoro iznad glave, inače bi se vidjela samo zemlja
        for (const k of [0.6, 0.35, 0.22, 0.12, 0.04]) {
          cy = Math.max(py + 1.9 + Math.sin(pitch) * d + ride, this.world.groundHeight(this.pos.x + ox * d * k, this.pos.z + oz * d * k) + 0.7);
          treba = koliko(d * k);
          if (treba > najvise && k > 0.04) continue;
          cx = this.pos.x + ox * d * k;
          cz = this.pos.z + oz * d * k;
          break;
        }
      }
      cy = Math.min(treba, najvise);
    }
    // pogled s vidikovca (labirint): kamera se glatko podigne iznad cijelog polja
    const vista = this.maze?.vistaCam?.();
    if (vista) this.vistaLast = vista;
    this.vistaT = THREE.MathUtils.lerp(this.vistaT || 0, vista ? 1 : 0, 1 - Math.exp(-dt * 2.5));
    if (this.vistaT < 0.01) this.vistaT = 0;
    let lx = this.pos.x;
    let ly = gledaj;
    let lz = this.pos.z;
    let fx = cx;
    let fy = cy;
    let fz = cz;
    if (this.vistaT > 0 && this.vistaLast) {
      const v = this.vistaT;
      const [vx, vy, vz] = this.vistaLast.pos;
      const [tx, ty, tz] = this.vistaLast.look;
      fx += (vx - fx) * v;
      fy += (vy - fy) * v;
      fz += (vz - fz) * v;
      lx += (tx - lx) * v;
      ly += (ty - ly) * v;
      lz += (tz - lz) * v;
    }
    // razgovor: kamera stane psu iza ramena pa se u kadru vide i pas i lik
    const kadar = this.kadarRazgovora();
    this.razgovorT = THREE.MathUtils.lerp(this.razgovorT || 0, kadar ? 1 : 0, 1 - Math.exp(-dt * 4));
    if (this.razgovorT < 0.01) this.razgovorT = 0;
    if (kadar) this.zadnjiKadar = kadar;
    if (this.razgovorT > 0 && this.zadnjiKadar) {
      const v = this.razgovorT;
      const k = this.zadnjiKadar;
      fx += (k.x - fx) * v;
      fy += (k.y - fy) * v;
      fz += (k.z - fz) * v;
      lx += (k.lx - lx) * v;
      ly += (k.ly - ly) * v;
      lz += (k.lz - lz) * v;
    }
    if (this.snapCamera) {
      this.snapCamera = false;
      this.camera.position.set(fx, fy, fz);
    } else {
      this.camera.position.lerp(new THREE.Vector3(fx, fy, fz), 1 - Math.exp(-dt * 12));
    }
    this.camera.lookAt(lx, ly, lz);
    this.trenuci.kamera(dt);
  }

  /**
   * Zemljana stijenka (iskopana rupa, nasuto brdo): kocku od 1 m pas preskoči sam čim hoda prema
   * njoj, a višu ako je malo gura. Zato nitko ne ostane zarobljen u rupi, ni na tuđoj parceli.
   */
  uzZemlju(dt, gura, dx, dz, r) {
    const w = this.world;
    if (!w.stijenka) return;
    // skok uz stijenku izbaci psa odmah, i kad samo stoji okrenut prema njoj
    const skok = !this.swimming && this.grounded && this.jumpQueued != null && this.time - this.jumpQueued < 0.15;
    if (skok && !dx && !dz) {
      dx = Math.sin(this.ry);
      dz = Math.cos(this.ry);
    }
    const s = gura || skok ? w.stijenka(this.pos.x, this.pos.z, dx, dz, this.pos.y, r, skok ? 0.7 : 0.2) : null;
    if (!s) {
      // kratak prekid (klizanje uz kut, trzaj palice) ne poništi guranje
      this.guraT = Math.max(0, (this.guraT || 0) - dt * 2);
      return;
    }
    this.guraT = (this.guraT || 0) + dt;
    if (!(this.grounded || this.swimming) || (!skok && this.guraT < (s.rise <= 1.3 ? 0.1 : 0.4))) return;
    // gore mora biti slobodno (pod kuće iznad podruma zaustavi psa)
    if (w.stropNad(this.pos.x, this.pos.z, this.pos.y, r * 0.8) < s.c.h + DOG_HEAD || w.isBlocked(this.pos.x + dx * 0.5, this.pos.z + dz * 0.5, r * 0.8, s.c.h + 0.01, BEZ_ZEMLJE) || w.isBlocked(this.pos.x, this.pos.z, r * 0.8, s.c.h + 0.01, BEZ_ZEMLJE)) {
      if (this.guraT > 0.8) this.gradnja?.kopanje.zapeo(); // ponudi gumb za izlaz
      return;
    }
    this.guraT = 0;
    if (this.swimming) {
      // iz bazena van: šape na rub
      this.pos.x += dx * 0.6;
      this.pos.z += dz * 0.6;
      this.pos.y = s.c.h + 0.02;
      return;
    }
    this.vy = Math.sqrt(2 * 30 * (s.rise + 0.12));
    this.grounded = false;
    this.lastGrounded = -1;
    if (skok) this.jumpQueued = null;
    // do doskoka ide prema rubu i ako igrač pusti palicu, da ne padne natrag
    this.naRub = { x: dx, z: dz, od: this.time };
    this.trenuci.skok();
  }

  drawMinimap() {
    const players = [];
    for (const r of this.remotes.values()) {
      if (r.region !== this.region) continue;
      players.push({ id: r.id, name: r.name, x: r.mesh.position.x, z: r.mesh.position.z, color: DOG_BY_ID[r.dogId]?.accent });
    }
    const sel = this.selectedTarget();
    this.ui.drawMinimap({
      world: this.world,
      player: { x: this.pos.x, z: this.pos.z, ry: this.ry },
      yaw: this.yaw,
      players,
      npcs: this.npcs.filter((n) => n.region === this.region && n.mesh.visible).map((n) => ({ x: n.npc.x, z: n.npc.z, marker: n.markerKind })).concat(this.sklonista?.minimapPsi() || []),
      targets: this.getQuestTargets(),
      selected: sel ? { ...sel, sameRegion: sel.region === this.region } : null,
      bones: this.bones.filter((b) => b.region === this.region).map((b) => ({ x: b.x, z: b.z, taken: b.taken })),
      chests: this.chests.filter((c) => c.region === this.region).map((c) => ({ x: c.x, z: c.z, opened: c.opened })),
      digs: this.stvariNaKarti(),
      course: this.minimapCourse(),
      put: this.putNaKarti(),
    });
  }

  /** Oprema s „tragovi na minimapi”: put koji je pas zadnji nanjušio, do cilja (null = nema ga). */
  putNaKarti() {
    const n = this.nanjuseno;
    if (!n) return null;
    if (n.region !== this.region || !this.statsNow?.flags.has('reflect') || Math.hypot(n.x - this.pos.x, n.z - this.pos.z) < 4) {
      this.nanjuseno = null;
      return null;
    }
    if (!n.pts || this.time > n.at) {
      n.at = this.time + 1.5; // novi put kako pas ide dalje
      const k = this.navStep(n.x, n.z, n.label);
      n.pts = k.pts || [[this.pos.x, this.pos.z], [k.x, k.z]];
    }
    return n.pts;
  }

  /** Sitna mjesta na objema kartama: rupe, izgubljene stvari, sajam, vlak, događanja, štandovi… */
  stvariNaKarti() {
    return [...(this.zagreb?.minimapDots() || []), ...(this.explore ? this.explore.minimapDots() : []), ...(this.divljina ? this.divljina.minimapDots() : []), ...(this.tajne ? this.tajne.minimapDots() : []), ...(this.igrice ? this.igrice.minimapDots() : []), ...(this.zabava ? this.zabava.minimapDots() : []), ...(this.trznice ? this.trznice.minimapDots() : []), ...(this.istraga ? this.istraga.minimapDots() : []), ...(this.vlak ? this.vlak.minimapDots() : []), ...(this.dogadanja ? this.dogadanja.minimapDots() : []), ...(this.trgovci ? this.trgovci.minimapDots() : []), ...(this.bozic ? this.bozic.minimapDots() : []), ...(this.gradnja?.uDivljini ? [...this.gradnja.nap.tockeNaKarti(), ...this.gradnja.sjeneNaKarti()] : [])];
  }

  // staza izazova ili mini-igre na minimapi: start, brojevi i cilj, spojeni crtkano
  minimapCourse() {
    const ch = this.challenges?.minimapCourse?.();
    if (ch) return ch;
    const zc = this.zima?.minimapCourse();
    if (zc) return zc;
    const a = this.activity;
    if (!a || this.region !== 'poloj') return null;
    if (a.type === 'swim') {
      const b = SPORTS_FIELD.swimBuoys;
      return { swim: true, pts: [{ ...SPORTS_FIELD.swimStart, label: '▶', kind: 'start' }, ...b.map((p, i) => ({ x: p.x, z: p.z, label: i === b.length - 1 ? '🏁' : String(i + 1), kind: i === b.length - 1 ? 'finish' : 'gate', done: i < a.cp, next: i === a.cp }))] };
    }
    if (a.type === 'race' || a.type === 'arena') {
      const list = a.type === 'race' ? SPORTS_FIELD.raceTrack : SPORTS_FIELD.hoops;
      return { pts: list.map((p, i) => ({ x: p.x, z: p.z, label: i === list.length - 1 ? '🏁' : String(i + 1), kind: i === list.length - 1 ? 'finish' : 'gate', done: i < a.cp, next: i === a.cp })) };
    }
    return null;
  }
}

// "collar:collar_bells,hat:hat_cap" -> { collar: 'collar_bells', hat: 'hat_cap' }
function parseEq(s) {
  const out = {};
  for (const part of String(s || '').split(',')) {
    const [slot, id] = part.split(':');
    const osnova = citajIzgled(id).id;
    if (slot && id && (Object.hasOwn(ITEMS, osnova) || Object.hasOwn(OSNOVE, osnova)) && EQUIP_SLOTS.some((e) => e.id === slot)) out[slot] = id;
  }
  return out;
}

function eqString(equipped) {
  return Object.entries(equipped || {}).filter(([, id]) => id).map(([slot, id]) => `${slot}:${izgledOpreme(id)}`).join(',');
}
