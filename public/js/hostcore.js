// Jezgra servera igre, ista za Node server (WebSocket) i server u pregledniku (WebRTC).
// Ne zna ništa o mreži ni o disku: dobiva "veze" (send/close) i spremište napretka.
import { zaGosta } from './verzija.js';
import { LEVELS, ALL_QUESTS, DOGS, TAMNICE_IDS, TAMNICE_LIMITS, TAMNICE_FLAGS } from './content.js';
import { Ekipe } from './pohod-ekipe.js';
import { RazmjenaHost } from './razmjena-host.js';
import { Copori } from './copor-host.js';
import { VlakHost } from './vlak-host.js';
import { DogadanjaHost } from './dogadanja-host.js';
import { SportHost } from './sport-host.js';
import { GradilistaHost } from './gradilista-host.js';
import { KRAJ_REGIJE } from './dogadanja-podaci.js';
import { cistiStavku } from './razmjena-podaci.js';
import { otkucaj } from './otkucaj.js';
import { POKRET_IDS } from './pokreti.js';
import { MOJ_ID, cistiMojPas, ZADANI_IZGLED } from './mojpas.js';
import { FRAZE, pristojno } from './javno.js';
import { imeUredu, ocistiImena, zabranjeno, ZABRANA_IME, ZABRANA_LINK, ZABRANA_PSOVKA } from './filter.js';
import { VRSTE } from './pohod-logika.js';
import { izvorno } from './jezik.js';
import { ISTOK } from './divljina-teren.js';

export const DOG_IDS = DOGS.map((d) => d.id);
export const REGIONS = ['brod', 'poloj', 'ramarin', 'vinogorje', 'katakombe', 'labirint', ...TAMNICE_IDS, 'dilj', 'papuk', 'divljina', 'sklonista', 'predvorje', 'pohod', 'gajna', 'stribor', 'basne', 'zagreb'];
const SPAWN = { x: 0, y: 0, z: 20, ry: Math.PI };
// granice po regiji (malo šire od granica svijeta u klijentu)
export const LIMITS = {
  brod: { minX: -125, maxX: 125, minZ: -125, maxZ: 160 },
  poloj: { minX: -95, maxX: 95, minZ: -75, maxZ: 80 },
  ramarin: { minX: -105, maxX: 295, minZ: -95, maxZ: 97 },
  vinogorje: { minX: -95, maxX: 95, minZ: -83, maxZ: 81 },
  katakombe: { minX: -15, maxX: 15, minZ: -100, maxZ: 28 },
  labirint: { minX: -30, maxX: 30, minZ: -62, maxZ: 60 },
  ...TAMNICE_LIMITS,
  dilj: { minX: -142, maxX: 142, minZ: -142, maxZ: 140 },
  papuk: { minX: -525, maxX: 120, minZ: -330, maxZ: 365, maxY: 150 }, // na zapadu je velika staza za snowboard
  divljina: { minX: -800, maxX: ISTOK, minZ: -800, maxZ: 800, maxY: 160 }, // planine (do 85 m) + 16 katova
  sklonista: { minX: -66, maxX: 66, minZ: -168, maxZ: 174 },
  gajna: { minX: -121, maxX: 121, minZ: -103, maxZ: 101 },
  stribor: { minX: -109, maxX: 109, minZ: -105, maxZ: 103 },
  basne: { minX: -103, maxX: 103, minZ: -101, maxZ: 95 },
  zagreb: { minX: -241, maxX: 193, minZ: -267, maxZ: 481 },
  predvorje: { minX: -45, maxX: 45, minZ: -45, maxZ: 45 },
  pohod: { minX: -420, maxX: 420, minZ: -420, maxZ: 420 }, // raspored se svaki put mijenja
};
// zajednički objekti po regiji (sanduci za guranje, vrata, urne u katakombama): ograničenja
// Škrinje i izvori resursa NISU zajednički: svaki igrač ima svoje (stanje je u njegovom napretku).
const OBJ_MAX = 64;
const OBJ_MAX_REGIJA = { divljina: 300 };
const OBJ_OSOBNO = /^dv\d+$/; // izgrebeni izvori koje još šalju stare verzije igre
// Divljina: sjene koje vidi cijela regija (gradilišta su u gradilista-host.js)
const SJENE_MAX = 1600;
const OBJ_ID_RE = /^[A-Za-z0-9:_-]{1,40}$/;
// objekti koji pripadaju jednom igraču (njegov bob, avion, prijava): odlaze zajedno s njim
const OBJ_IGRACA = /^(?:(?:zp|oi|bobu?|hok[lp]?):|(?:cu|do|le|utv|sks)_)([A-Za-z0-9_-]{20,})$/;
const ANIMS = ['idle', 'walk', 'run', 'jump', 'swim', 'ride', 'dig', ...POKRET_IDS];
const PETS = ['mrvica'];
const EMOTES = ['bark', 'jump', 'howl', 'wag'];
// Igrač čija je veza pukla (mobitel je otišao u drugu aplikaciju, slab signal) ostaje u svijetu
// još dvije minute. Ako se u tom roku vrati s istim ključem nastavka, nastavlja kao da nije ni otišao.
export const AWAY_MS = 120000;

// "Vedran", "vedran", "Ve dran" i "Védran" su isto ime (kao na Workeru)
export function kljucImena(ime) {
  return String(ime || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[\s_.-]+/g, '');
}

/**
 * Stalni ključ igrača za ono što ostaje u svijetu (gradilišta, čopori): račun, a bez računa pas i ime.
 * Zapisan je pri ulasku, jer se ime na javnom serveru može zamijeniti.
 */
export function kljucIgraca(p) {
  if (!p) return '';
  return p.kljuc || (p.racun ? `r:${p.racun}` : `p:${p.dogId}:${kljucImena(p.name)}`);
}

// Ulaznicu je potpisao Cloudflare; server je ne može provjeriti sam pa pita Worker.
export async function provjeriUlaznicu(base, ulaznica, soba) {
  let r;
  try {
    r = await fetch(base.replace(/\/$/, '') + '/api/racun/provjeri', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ulaznica }) });
  } catch {
    throw new Error('Server ne može provjeriti prijavu (nema interneta). Pokušaj ponovno.');
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.racun) throw new Error(j.error || 'Prijava nije valjana. Prijavi se ponovno.');
  // ulaznica izdana za drugu sobu ne vrijedi ovdje
  if (j.soba && soba && j.soba !== soba) throw new Error('Prijava je za drugu sobu. Spoji se ponovno.');
  return j;
}

function uid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// Sažetak napretka psa (bez internih detalja). Koriste ga most za Šapa po šapa i zajednica.
const QUEST_TOTAL = ALL_QUESTS.length;
export function progressSummary(dogId, row) {
  const d = row?.data || null;
  if (!d) return { dogId, player: null, updated: 0, started: false };
  const quests = Object.values(d.quests || {});
  let level = 1;
  for (let i = 0; i < LEVELS.length; i++) if ((d.xp || 0) >= LEVELS[i].xp) level = i + 1;
  return {
    dogId,
    player: row.name,
    updated: row.updated,
    started: true,
    level,
    xp: d.xp || 0,
    bones: d.bones || 0,
    questsDone: quests.filter((q) => q.status === 'done').length,
    questsTotal: QUEST_TOTAL,
    levelName: LEVELS[level - 1]?.name || '',
    questsActive: Object.entries(d.quests || {}).filter(([, q]) => q.status === 'active').map(([id]) => id),
    achievements: d.achievements || [],
    skills: d.skills || {},
    equipped: d.equipped || {},
    regions: REGIONS.filter((r) => r === 'brod' || (r === 'poloj' && d.flags?.visitedPoloj) || (r === 'ramarin' && d.flags?.visitedRamarin) || (r === 'vinogorje' && d.flags?.visitedVinogorje) || (r === 'katakombe' && d.flags?.kat_usao) || (r === 'labirint' && d.flags?.lab_usao) || (TAMNICE_FLAGS[r] && d.flags?.[TAMNICE_FLAGS[r]]) || (r === 'dilj' && d.flags?.visitedDilj) || (r === 'papuk' && d.flags?.visitedPapuk) || (r === 'gajna' && d.flags?.visitedGajna) || (r === 'stribor' && d.flags?.visitedStribor) || (r === 'basne' && d.flags?.visitedBasne) || (r === 'divljina' && d.flags?.visitedDivljina) || (r === 'zagreb' && d.flags?.visitedZagreb) || (r === 'sklonista' && d.flags?.visitedSklonista)),
    lastRegion: d.lastPos?.region || 'brod',
    stats: { barks: d.stats?.barks || 0, sprintMeters: Math.round(d.stats?.sprint || 0), sportWins: d.stats?.sportWins || 0, realWalkKm: d.stats?.realWalkKm || 0, igraSec: Math.round(d.stats?.igraSec || 0), igraOd: d.stats?.igraOd || 0 },
    // medalje izazova: -1 nema, 0 bronca, 1 srebro, 2 zlato
    medals: Object.fromEntries(Object.entries(d.challenges || {}).map(([k, v]) => [k, { medal: v?.medal ?? -1, best: v?.best ?? null }])),
  };
}

/**
 * @param {object} opts
 * @param {object} opts.store            { [dogId]: { name, data, updated } } — mijenja se na mjestu
 * @param {() => void} opts.onSave       pozove se kad se napredak promijeni
 * @param {object} [opts.svijet]        { gradilista, copori, t }: što trajno stoji u svijetu; mijenja se na mjestu
 * @param {() => void} [opts.onSvijet]   pozove se kad se svijet promijeni (spremanje odgađa onaj tko ga prima)
 * @param {() => object} [opts.lobbyExtra]  dodatna polja za lobby poruku (lan adrese, ime servera…)
 * @param {(password:string, client) => string|null} [opts.checkPassword]  vrati poruku greške ili null
 * @param {(client, msg) => boolean} [opts.onExtra]  poruke koje jezgra ne zna (most za Šapa po šapa)
 * @param {(dogId) => object} [opts.joinExtra]  dodatna polja u 'joined' poruci
 * @param {() => ({racun:string, ime:string}|null)} [opts.lokalniRacun] račun igrača koji sjedi za ovim računalom
 * @param {(ulaznica:string, client) => Promise<{racun:string, ime:string}>} [opts.verifyTicket]
 *        korisnički računi: provjeri ulaznicu igrača (baci grešku ako ne valja). Kad je postavljeno,
 *        napredak se ne čuva na serveru nego na računu igrača, a ime iznad psa je ime računa.
 * @param {(text) => void} [opts.log]
 *
 * najvise: koliko igrača smije biti na serveru (0 = bez granice); pauza: privremeno ne prima nove.
 * javno: server je na javnom popisu, pa se piše samo gotovim porukama i ružna imena se ne pokazuju.
 */
export class GameHost {
  constructor(opts) {
    this.opts = opts;
    this.store = opts.store;
    this.svijet = opts.svijet || {};
    for (const k of ['gradilista', 'copori']) if (!this.svijet[k] || typeof this.svijet[k] !== 'object') this.svijet[k] = {};
    this.version = opts.version || '';
    this.clients = new Set();
    this.players = new Map();
    this.objs = new Map(); // regija → Map(id → stanje)
    this.log = opts.log || (() => {});
    this.najvise = opts.najvise || 0;
    this.pauza = false;
    this.javno = false;
    this.izbaceni = new Set(); // računi (ili imena) koje je domaćin izbacio, dok server radi
    this.takt = 0;
    this.ekipe = new Ekipe(this); // predvorje, ekipe i pohodi (co-op tamnice)
    this.razmjena = new RazmjenaHost(this); // razmjena stvari između dva igrača
    this.copori = new Copori(this); // stalne ekipe: članovi, zajednička gradilišta, štandovi
    this.vlak = new VlakHost(this); // vlakići Divljine
    this.dogadanja = new DogadanjaHost(this); // zajednička događanja u Divljini
    this.gradska = new DogadanjaHost(this, undefined, 'brod'); // i u Brodu
    this.krajska = KRAJ_REGIJE.map((r) => new DogadanjaHost(this, undefined, r)); // Gajna i Šuma Striborova
    this.sport = new SportHost(this); // Sportski svijet: utakmice, ekipe i botovi
    this.gradilista = new GradilistaHost(this, kljucIgraca); // čije je koje gradilište u Divljini
    this.staniOtkucaj = otkucaj(() => this.tick(), 66); // 15 Hz
  }

  /** Gradilišta ili čopori su se promijenili: spremi svijet. */
  svijetPromijenjen() {
    this.svijet.t = Date.now();
    this.opts.onSvijet?.();
  }

  get accounts() {
    return !!this.opts.verifyTicket;
  }

  stop() {
    this.staniOtkucaj();
    for (const c of [...this.clients]) this.disconnect(c, true);
  }

  // Nova veza. link = { send(obj), close() }. Vraća klijenta za receive/disconnect.
  connect(link, info = {}) {
    const client = { id: uid(), ip: info.ip || 'x', local: !!info.local, link, closed: false, player: null, msgCount: 0, msgWindow: 0 };
    this.clients.add(client);
    return client;
  }

  send(client, obj) {
    if (!client || client.closed) return;
    try {
      client.link.send(obj);
    } catch {
      /* veza se zatvara */
    }
  }

  broadcast(obj, excludeId = null) {
    for (const c of this.clients) {
      if (c.closed || !c.player || c.id === excludeId) continue;
      this.send(c, obj);
    }
  }

  // full: i opis „Mog psa” (šalje se kod ulaska, ne u svakom stanju igre)
  publicPlayer(p, full = false) {
    const o = { id: p.id, name: p.name, dogId: p.dogId, x: p.x, y: p.y, z: p.z, ry: p.ry, anim: p.anim, region: p.region || 'brod', eq: p.eq || '', pet: p.pet || '', lv: p.lv || 0, sl: p.sl || 0 };
    if (p.uk) o.uk = p.uk; // ukrasi na psu (samo izgled)
    if (p.region === 'pohod' && p.inst) o.inst = p.inst; // svaka ekipa ima svoj primjerak tamnice
    if (p.away) o.away = 1; // veza je pukla, čeka se povratak
    if (p.bot) o.bot = p.bot; // unajmljeni pas pomoćnik (pomocnici.js), nije igrač
    if (full && p.moj) o.moj = p.moj;
    return o;
  }

  // samo ono što se mijenja dok pas hoda; ostalo stigne s punim popisom dvaput u sekundi
  pokretPsa(p) {
    const o = { id: p.id, x: p.x, y: p.y, z: p.z, ry: p.ry, anim: p.anim, region: p.region || 'brod' };
    if (p.region === 'pohod' && p.inst) o.inst = p.inst;
    return o;
  }

  // igrači i njihovi pomoćnici u pohodima: sve što se crta u svijetu
  sviPsi(full = false) {
    return [...this.joinedPlayers(full), ...this.ekipe.uSvijetu().map((p) => this.publicPlayer(p, full))];
  }

  joinedPlayers(full = false) {
    return [...this.players.values()].map((p) => this.publicPlayer(p, full));
  }

  lobbyPayload() {
    return {
      t: 'lobby',
      dogs: DOG_IDS,
      players: this.joinedPlayers(),
      password: !!this.opts.passwordRequired,
      racuni: this.accounts,
      version: this.version,
      najvise: this.najvise,
      javno: this.javno,
      ...(this.opts.lobbyExtra ? this.opts.lobbyExtra() : {}),
    };
  }

  broadcastLobby() {
    const payload = this.lobbyPayload();
    for (const c of this.clients) if (!c.closed) this.send(c, payload);
  }

  sys(text) {
    this.broadcast({ t: 'sys', text });
  }

  // immediate: igrač je sam izašao (ili ga je zamijenila nova veza istog računa).
  // Inače mu pas ostaje u svijetu AWAY_MS, da se može tiho vratiti (vidi onJoin, „nastavak”).
  disconnect(client, immediate = false) {
    if (client.closed) return;
    client.closed = true;
    this.clients.delete(client);
    const p = this.players.get(client.id);
    if (p) {
      if (immediate || client.local || !p.nastavak) this.dropPlayer(client.id, p);
      else {
        p.away = Date.now() + AWAY_MS;
        p.awayFrom = Date.now();
        p.anim = 'sit';
        this.razmjena.otisao(p.id, p.name);
        this.log(`[igra] veza pukla, čekam povratak: ${p.name} [${p.dogId}]`);
      }
    }
    try {
      client.link.close();
    } catch {
      /* ignore */
    }
  }

  /** Obriši što je igrač ostavio u regiji, inače se popis puni dok netko u njoj stoji. */
  makniObjekte(p, region) {
    const objs = this.objs.get(region);
    if (!objs) return;
    const moj = String(p.id).replace(/[^A-Za-z0-9_-]/g, '');
    for (const id of [...objs.keys()]) {
      const tko = OBJ_IGRACA.exec(id)?.[1];
      if (!tko || !moj.startsWith(tko)) continue;
      objs.delete(id);
      if (id.startsWith('oi:')) continue; // rezultat Zimskih igara vrijedi i kad igrač ode
      for (const c of this.clients) if (!c.closed && c.player && c.player !== p && c.player.region === region) this.send(c, { t: 'obj', region, id, s: null, from: p.id });
    }
  }

  dropPlayer(key, p, quiet = false) {
    if (this.players.get(key) !== p) return;
    this.makniObjekte(p, p.region);
    this.ekipe.izadi(p.id);
    this.vlak.sidji(p.id);
    this.sport.izasao(p.id);
    this.players.delete(key);
    this.gradilista.otisao(p);
    this.razmjena.otisao(p.id, p.name);
    this.forgetEmptyRegion(p.region);
    this.broadcast({ t: 'peer_leave', id: p.id, name: p.name, dogId: p.dogId });
    if (!quiet) this.broadcast({ t: 'sys', text: `${p.name} (${p.moj?.ime || p.dogId}) je napustio/la igru.` });
    this.broadcastLobby();
    this.log(`[igra] odspojen: ${p.name} [${p.dogId}]`);
  }

  // igrači koji se nisu vratili na vrijeme
  dropAway(now = Date.now()) {
    for (const [key, p] of [...this.players]) if (p.away && p.away < now) this.dropPlayer(key, p);
  }

  // Neispravna poruka jednog igrača ne smije srušiti server ostalima.
  receive(client, msg) {
    try {
      this.obradi(client, msg);
    } catch (err) {
      console.error('[igra] greška u poruci', String(msg?.t).slice(0, 20), err);
    }
  }

  obradi(client, msg) {
    if (!msg || typeof msg !== 'object' || client.closed) return;
    // osnovna zaštita od poplave poruka
    const now = Date.now();
    client.msgCount += 1;
    if (now - client.msgWindow > 1000) {
      client.msgWindow = now;
      client.msgCount = 1;
    } else if (client.msgCount > 90) {
      return;
    }

    switch (msg.t) {
      case 'hello':
        this.send(client, this.lobbyPayload());
        break;
      case 'join':
        this.onJoin(client, msg, now);
        break;
      case 'state': {
        const p = client.player;
        if (!p) return;
        const x = Number(msg.x);
        const y = Number(msg.y);
        const z = Number(msg.z);
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
        const prevRegion = p.region || 'brod';
        p.vidjen = now;
        p.region = REGIONS.includes(msg.region) ? msg.region : 'brod';
        if (p.region !== prevRegion) {
          this.makniObjekte(p, prevRegion);
          this.forgetEmptyRegion(prevRegion);
          const objs = this.objs.get(p.region);
          if (objs?.size) this.send(client, { t: 'objs', region: p.region, list: [...objs.entries()] });
        }
        const L = LIMITS[p.region];
        p.x = Math.max(L.minX, Math.min(L.maxX, x));
        p.y = Math.max(-2, Math.min(L.maxY || 40, y));
        p.z = Math.max(L.minZ, Math.min(L.maxZ, z));
        p.ry = Number.isFinite(Number(msg.ry)) ? Number(msg.ry) : p.ry;
        p.anim = ANIMS.includes(msg.anim) ? msg.anim : 'idle';
        if (typeof msg.eq === 'string') p.eq = msg.eq.slice(0, 160);
        if (typeof msg.uk === 'string') p.uk = /^[a-z_,]{0,200}$/.test(msg.uk) ? msg.uk : '';
        p.pet = PETS.includes(msg.pet) ? msg.pet : '';
        if (Number.isInteger(msg.lv)) p.lv = Math.max(0, Math.min(999, msg.lv));
        if (Number.isInteger(msg.sl)) p.sl = Math.max(0, Math.min(99999, msg.sl));
        break;
      }
      case 'chat': {
        const p = client.player;
        if (!p) return;
        if (this.javno || msg.fraza || msg.poziv) {
          const fraza = String(msg.fraza || '');
          const text = Object.hasOwn(FRAZE, fraza) ? FRAZE[fraza] : msg.poziv ? this.pozivEkipe(p) : '';
          if (!text) this.send(client, { t: 'sys', text: 'Na javnom serveru šalju se samo gotove poruke. Otvori chat i odaberi jednu.' });
          else if (now - (p.pisao || 0) >= 1000) {
            p.pisao = now;
            this.broadcast({ t: 'chat', id: p.id, name: p.name, dogId: p.dogId, text, ...(msg.poziv ? { poziv: 1 } : { fraza }) });
          }
          return;
        }
        const txt = String(msg.text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 180);
        if (!txt) return;
        const lose = zabranjeno(txt);
        if (lose) return this.send(client, { t: 'sys', text: lose === 'link' ? ZABRANA_LINK : ZABRANA_PSOVKA });
        this.broadcast({ t: 'chat', id: p.id, name: p.name, dogId: p.dogId, text: txt });
        break;
      }
      case 'emote': {
        const p = client.player;
        if (!p) return;
        const kind = EMOTES.includes(msg.kind) ? msg.kind : 'bark';
        this.broadcast({ t: 'emote', id: p.id, name: p.name, kind }, client.id);
        if (kind === 'bark') this.ekipe.laj(p.id);
        break;
      }
      case 'zauzet':
        // usred igre je: server ne prelazi na novu verziju dok ne završi (nadogradnja-host.js)
        if (client.player) client.player.zauzet = msg.z === true;
        break;
      case 'moc': {
        // moć psa: samo psima u istoj regiji, najviše jednom u pola sekunde
        const p = client.player;
        const k = String(msg.k || '');
        if (!p || !/^[a-z_]{2,16}$/.test(k) || now - (client.mocU || 0) < 500) return;
        client.mocU = now;
        const broj = (v, naj) => Math.max(0, Math.min(naj, Math.round(Number(v) || 0)));
        const out = { t: 'moc', id: p.id, name: p.name, k, m: broj(msg.m, 150), sec: broj(msg.sec, 120), r: broj(msg.r, 3) };
        for (const c of this.clients) {
          if (c.closed || !c.player || c.id === client.id || c.player.region !== p.region) continue;
          this.send(c, out);
        }
        break;
      }
      case 'stari_preuzet': {
        // igrač je stari napredak psa s ovog svijeta prenio na svoj račun: više se nikome ne nudi
        const p = client.player;
        const row = p && this.store[p.dogId];
        if (!p?.racun || !row || row.preuzeo || !this.canClaim(client, row)) return;
        row.preuzeo = p.racun;
        row.preuzeoIme = p.name;
        this.opts.onSave?.(p.dogId);
        break;
      }
      case 'progress': {
        const p = client.player;
        if (!p || this.accounts) return; // s računima napredak ide na račun igrača
        const data = msg.data;
        if (!data || typeof data !== 'object' || Array.isArray(data)) return;
        if (JSON.stringify(data).length > 200000) return;
        this.store[p.dogId] = { name: p.name, data, updated: now };
        this.opts.onSave?.(p.dogId);
        break;
      }
      case 'obj': {
        // zajednički objekt u regiji (sanduk, vrata, urna…): spremi i proslijedi psima u istoj regiji
        const p = client.player;
        if (!p || msg.region !== p.region || !OBJ_ID_RE.test(String(msg.id || ''))) return;
        const s = msg.s == null ? null : msg.s;
        if (s !== null && (typeof s !== 'object' || Array.isArray(s) || JSON.stringify(s).length > 300)) return;
        ocistiImena(s);
        if (p.region === 'divljina' && OBJ_OSOBNO.test(msg.id)) return;
        let objs = this.objs.get(p.region);
        if (!objs) this.objs.set(p.region, (objs = new Map()));
        if (s === null) objs.delete(msg.id);
        else if (msg.id !== 'ch') {
          // 'ch' = netko je otvorio svoju škrinju: to je samo vijest, onima koji dođu kasnije nije otvorena
          if (!objs.has(msg.id) && objs.size >= (OBJ_MAX_REGIJA[p.region] || OBJ_MAX)) return;
          objs.set(msg.id, s);
        }
        const out = { t: 'obj', region: p.region, id: msg.id, s, from: p.id };
        for (const c of this.clients) {
          if (c.closed || !c.player || c.id === client.id || c.player.region !== p.region) continue;
          this.send(c, out);
        }
        break;
      }
      case 'ekipa':
      case 'pohod':
        this.ekipe.receive(client, msg);
        break;
      case 'gradnja':
        this.gradilista.primi(client, msg);
        break;
      case 'sjene': {
        // sjene u Divljini računa vlasnik parcele; host ih samo prosljeđuje psima u Divljini
        const p = client.player;
        if (!p || p.region !== 'divljina' || !Array.isArray(msg.l)) return;
        if (JSON.stringify(msg.l).length > SJENE_MAX) return;
        const out = { t: 'sjene', from: p.id, l: msg.l };
        for (const c of this.clients) {
          if (c.closed || !c.player || c.id === client.id || c.player.region !== 'divljina') continue;
          this.send(c, out);
        }
        break;
      }
      case 'zvj': {
        // zvjezdani zadatak računa pas koji ga je počeo; ostali u istoj regiji dobiju sliku stanja
        const p = client.player;
        if (!p || !/^zv_[a-z]{2,16}\.\d$/.test(String(msg.k || ''))) return;
        const s = msg.s == null ? null : msg.s;
        if (s !== null && (typeof s !== 'object' || Array.isArray(s) || JSON.stringify(s).length > 900)) return;
        const out = { t: 'zvj', id: p.id, k: msg.k, s };
        for (const c of this.clients) {
          if (c.closed || !c.player || c.id === client.id || c.player.region !== p.region) continue;
          this.send(c, out);
        }
        break;
      }
      case 'copor':
        this.copori.receive(client, msg);
        break;
      case 'vlak':
        this.vlak.receive(client, msg);
        break;
      case 'dog':
        this.dogadanja.receive(client, msg);
        this.gradska.receive(client, msg);
        for (const k of this.krajska) k.receive(client, msg);
        break;
      case 'sport':
        this.sport.receive(client, msg);
        break;
      case 'razmjena':
        this.razmjena.receive(client, msg);
        break;
      case 'gift': {
        // poklon drugom igraču (višak opreme, materijal, dragulj…): host samo prenosi,
        // a pošiljatelj dobije potvrdu ili povrat ako primatelja više nema
        const p = client.player;
        if (!p) return;
        const nonce = String(msg.nonce || '').slice(0, 24);
        // neispravno ili vezano za igrača (npr. ukras iz „Podrži igru”) → pošiljatelju se vraća
        const st = cistiStavku({ k: msg.kind, id: msg.id, n: msg.n ?? 1, m: msg.m, v: msg.v });
        if (!st || st.k === 'kosti' || st.k === 'res') {
          this.send(client, { t: 'gift_fail', nonce, zabranjeno: true });
          return;
        }
        const { k: kind, id, n, m } = st;
        const target = [...this.clients].find((c) => !c.closed && c.player && c.player.id === msg.to && c.id !== client.id);
        if (!target || target.player.away) {
          this.send(client, { t: 'gift_fail', nonce, kind, id, n });
          return;
        }
        const dar = { t: 'gift', from: p.id, name: p.name, kind, id, n, ...(m ? { m } : {}) };
        const tp = target.player;
        // veza primatelja može biti pukla, a da se to još ne zna: dar se čuva dok ga ne potvrdi
        if (tp.potvrde && tp.darovi.size < 50) {
          dar.gid = uid();
          tp.darovi.set(dar.gid, dar);
        }
        this.send(target, dar);
        this.send(client, { t: 'gift_ok', nonce, to: target.player.id, name: target.player.name, kind, id, n });
        break;
      }
      case 'gift_imam':
        client.player?.darovi.delete(String(msg.gid || ''));
        break;
      case 'leave':
        this.disconnect(client, true);
        break;
      case 'izbaci':
        if (client.local) this.izbaci(String(msg.id || ''));
        break;
      default:
        this.opts.onExtra?.(client, msg);
        break;
    }
  }

  // poziv u ekipu složi domaćin iz svojih podataka, pa u njemu ne može pisati ništa drugo
  pozivEkipe(p) {
    const e = this.ekipe.ekipaOd(p.id);
    return e ? `🐾 Tražim ekipu: ${izvorno(VRSTE[e.vrsta].ime)}, izazov ${e.izazov} (${e.clanovi.size}/${e.zeli}). Pritisni Z za pridruživanje!` : '';
  }

  // ------------------------------------------------------------ javni server i granica igrača
  postaviJavno(v) {
    v = !!v;
    if (v === this.javno) return;
    this.javno = v;
    if (v) for (const p of this.players.values()) this.urediImena(p);
    this.broadcast({ t: 'javno', v });
    this.broadcastLobby();
  }

  postaviGranicu(n) {
    if (n === this.najvise) return;
    this.najvise = n;
    this.broadcastLobby();
  }

  // ružno ime se ne pokazuje nigdje, a na javnom serveru ni ono s podacima za kontakt
  urediImena(p) {
    const smije = this.javno ? pristojno : imeUredu;
    if (!smije(p.name)) p.name = `Igrač ${100 + Math.floor(Math.random() * 900)}`;
    if (p.moj && !smije(p.moj.ime)) p.moj = { ...p.moj, ime: 'Pas' };
  }

  // domaćin za ovim računalom izbacuje igrača; ne može se vratiti dok se server ne pokrene ponovno
  izbaci(id) {
    for (const [key, p] of [...this.players]) {
      if (p.id !== id) continue;
      const c = [...this.clients].find((x) => x.player === p);
      if (c?.local) return;
      this.izbaceni.add(p.racun || kljucImena(p.name));
      if (!c) return this.dropPlayer(key, p);
      this.send(c, { t: 'odjavljen', reason: 'Domaćin te je izbacio s ovog servera.' });
      p.nastavak = '';
      setTimeout(() => this.disconnect(c, true), 300); // neka poruka stigne prije zatvaranja
    }
  }

  // razlog zašto novi igrač sada ne može ući ('' = može). Tko se vraća, svoje mjesto već ima.
  zapreka(client, racun, name) {
    if (client.local) return '';
    if (this.izbaceni.has(racun || kljucImena(name))) return 'Domaćin te je izbacio s ovog servera.';
    const drugi = [...this.players.values()].filter((o) => (racun ? o.racun !== racun : !(o.away && kljucImena(o.name) === kljucImena(name)))).length;
    if (this.najvise && drugi >= this.najvise) return `Server je pun (${drugi}/${this.najvise}). Pokušaj malo kasnije ili odaberi drugi server.`;
    if (this.pauza) return 'Server je trenutno pun, jer računalo domaćina jedva stiže. Pokušaj za koju minutu.';
    return '';
  }

  // kad u regiji više nema nikoga, njezini objekti se vraćaju na početak
  forgetEmptyRegion(region) {
    if (!region || !this.objs.has(region)) return;
    for (const p of this.players.values()) if (p.region === region) return;
    this.objs.delete(region);
  }

  // stari napredak psa (spremljen na ovom svijetu prije računa) smije preuzeti onaj tko sjedi
  // za računalom servera ili igrač čije se ime računa podudara s imenom iz starog napretka
  canClaim(client, row) {
    return !!(row?.data && !row.preuzeo && (client.local || (row.name && kljucImena(row.name) === kljucImena(client.player?.name))));
  }

  async onJoin(client, msg, now) {
    if (client.player || client.joining) return;
    let name = String(msg.name || '').replace(/[<>&\n\r\t]/g, '').trim().slice(0, 16);
    const dogId = String(msg.dogId || '');
    let racun = null;
    if (this.opts.checkPassword) {
      const err = this.opts.checkPassword(String(msg.password || ''), client);
      if (err) return this.send(client, { t: 'join_error', reason: err, password: true });
    }
    if (!DOG_IDS.includes(dogId)) return this.send(client, { t: 'join_error', reason: 'Nepoznat pas.' });
    if (this.accounts) {
      // ime dolazi s računa (potpisana ulaznica), ne iz onoga što je igrač upisao
      // Igrač za ovim računalom je prijavljen u istoj kartici: njega ne treba pitati poslužitelj.
      const svoj = client.local ? this.opts.lokalniRacun?.() : null;
      if (!svoj && !msg.ulaznica) return this.send(client, { t: 'join_error', reason: 'Prijavi se svojim računom pa uđi u igru.', racun: true });
      client.joining = true;
      try {
        const v = svoj || await this.opts.verifyTicket(String(msg.ulaznica), client);
        racun = String(v.racun);
        name = String(v.ime || '').replace(/[<>&\n\r\t]/g, '').trim().slice(0, 16);
      } catch (err) {
        client.joining = false;
        return this.send(client, { t: 'join_error', reason: err?.message || 'Prijava nije valjana. Prijavi se ponovno.', racun: true });
      }
      client.joining = false;
      if (client.closed || client.player) return;
    }
    // Povratak s ključem nastavka: isti pas i isti račun nastavljaju istog psa u svijetu. Vrijedi i kad
    // server još nije primijetio da je stara veza pukla (mobitel je prešao s Wi-Fija na mobilni internet):
    // nova veza tada zamijeni staru, a igrač ostaje u svojoj ekipi i na svojoj parceli.
    const nast = typeof msg.nastavak === 'string' ? msg.nastavak : '';
    if (nast) {
      for (const [key, o] of this.players) {
        if (o.nastavak !== nast || o.dogId !== dogId || (this.accounts && o.racun !== racun)) continue;
        this.otpustiVezu(o);
        return this.resume(client, key, o, now, msg);
      }
    }
    const zapreka = this.zapreka(client, racun, name);
    if (zapreka) return this.send(client, { t: 'join_error', reason: zapreka });
    if (this.accounts) {
      // isti račun može biti u igri samo jednom: stara veza (npr. zaboravljena kartica) izlazi
      for (const c of [...this.clients]) {
        if (c !== client && c.player?.racun === racun) {
          this.send(c, { t: 'odjavljen', reason: 'Ušao/la si u igru sa svojim računom na drugom mjestu.' });
          c.player.racun = null; // ne izbaciti ga dvaput
          setTimeout(() => this.disconnect(c, true), 300); // neka poruka stigne prije zatvaranja

        }
      }
    }
    for (const [key, o] of [...this.players]) {
      if (!o.away) continue;
      // isti račun ili isto ime s istim psom bez ključa (npr. osvježena stranica): stari pas odlazi odmah
      if ((racun && o.racun === racun) || (!this.accounts && o.dogId === dogId && kljucImena(o.name) === kljucImena(name))) this.dropPlayer(key, o, true);
    }
    if (!this.accounts && dogId !== MOJ_ID) {
      // svatko ima svog „Mog psa”, pa on nikad nije zauzet
      const taken = [...this.players.values()].find((p) => p.dogId === dogId);
      if (taken) return this.send(client, { t: 'join_error', reason: `${taken.name} već igra s tim psom. Odaberi drugog psa.` });
    }
    if (!name) return this.send(client, { t: 'join_error', reason: 'Upiši svoje ime.' });
    // bez računa se ime samo promijeni; s računom igrač uđe, a ostali umjesto ružnog vide „Igrač 123”
    if (!this.accounts && !imeUredu(name)) return this.send(client, { t: 'join_error', reason: ZABRANA_IME });
    const p = {
      id: client.id,
      name,
      dogId,
      x: SPAWN.x + (Math.random() - 0.5) * 1.8,
      y: SPAWN.y,
      z: SPAWN.z + (Math.random() - 0.5) * 1.8,
      ry: SPAWN.ry,
      anim: 'idle',
      region: 'brod',
      joined: now,
      racun,
      moj: dogId === MOJ_ID ? cistiMojPas(msg.moj) || cistiMojPas(ZADANI_IZGLED) : null,
      nastavak: uid(),
      away: 0,
      potvrde: msg.potvrde === 1, // igra zna potvrditi primljeni dar
      dio: msg.dio === 1, // igra zna primiti samo promjene (vidi tick)
      darovi: new Map(),
    };
    p.kljuc = kljucIgraca(p);
    this.urediImena(p);
    name = p.name;
    this.players.set(client.id, p);
    client.player = p;
    const stored = this.store[dogId] || null;
    this.send(client, {
      t: 'joined',
      you: this.publicPlayer(p, true),
      nastavak: p.nastavak,
      players: this.sviPsi(true).filter((o) => o.id !== p.id),
      // s računima igrač donosi svoj napredak; server nikome ne daje tuđi
      progress: !this.accounts && stored && stored.data ? stored.data : null,
      stari: this.accounts && this.canClaim(client, stored) ? { name: stored.name, updated: stored.updated, data: stored.data } : null,
      racuni: this.accounts,
      javno: this.javno,
      rewards: [],
      linked: false,
      ...(!this.accounts && this.opts.joinExtra ? this.opts.joinExtra(dogId) : {}),
    });
    const stara = client.local ? '' : zaGosta(this.version, String(msg.v || ''));
    if (stara) this.send(client, { t: 'sys', text: stara });
    this.gradilista.posaljiSve(client);
    this.ekipe.objavi(client);
    this.broadcast({ t: 'peer_join', player: this.publicPlayer(p, true) }, client.id);
    this.broadcast({ t: 'sys', text: `${name} dolazi u igru s psom ${p.moj?.ime || DOGS.find((d) => d.id === dogId)?.name || dogId}.` }, client.id);
    this.broadcastLobby();
    this.log(`[igra] pridružen: ${name} [${dogId}] (${this.players.size} ukupno)`);
  }

  // Stara veza igrača koji se upravo vraća na novoj: zatvori je, a pas ostaje u svijetu.
  otpustiVezu(p) {
    for (const c of [...this.clients]) {
      if (c.player !== p) continue;
      c.closed = true;
      this.clients.delete(c);
      this.razmjena.otisao(p.id, p.name); // otvorena ponuda se zatvara, predaja koja traje ne
      try {
        c.link.close();
      } catch {
        /* već zatvorena */
      }
    }
  }

  // Tihi povratak: ista oznaka igrača, bez poruka „dolazi/odlazi” drugima.
  resume(client, key, p, now, msg = {}) {
    this.players.delete(key);
    client.id = p.id;
    p.away = 0;
    p.anim = 'idle';
    p.potvrde = msg.potvrde === 1;
    p.dio = msg.dio === 1;
    this.players.set(client.id, p);
    client.player = p;
    this.send(client, {
      t: 'joined',
      resumed: true,
      you: this.publicPlayer(p, true),
      nastavak: p.nastavak,
      players: this.sviPsi(true).filter((o) => o.id !== p.id),
      progress: null,
      stari: null,
      racuni: this.accounts,
      javno: this.javno,
      rewards: [],
      linked: false,
      ...(!this.accounts && this.opts.joinExtra ? this.opts.joinExtra(p.dogId) : {}),
    });
    const objs = this.objs.get(p.region);
    if (objs?.size) this.send(client, { t: 'objs', region: p.region, list: [...objs.entries()] });
    this.gradilista.posaljiSve(client);
    this.ekipe.nastavi(client);
    if (p.potvrde) for (const dar of p.darovi.values()) this.send(client, dar);
    this.log(`[igra] vratio/la se: ${p.name} [${p.dogId}] nakon ${Math.round((now - (p.awayFrom || now)) / 1000)} s`);
  }

  tick() {
    if (this.players.size === 0) return;
    this.copori.tik();
    this.dropAway();
    this.ekipe.tik();
    this.razmjena.tik();
    this.vlak.tik();
    this.dogadanja.tik();
    this.gradska.tik();
    this.sport.tik();
    for (const k of this.krajska) k.tik();
    this.saljiStanje();
  }

  // Puni popis ide svima dvaput u sekundi. Između toga pas dobije samo pse iz svog kraja koji su se
  // pomaknuli: promet inače raste s kvadratom broja igrača i zaguši internet domaćina.
  saljiStanje() {
    const ts = Date.now();
    const sve = { t: 'state', players: this.sviPsi(), ts };
    const puno = this.takt++ % 8 === 0;
    const kraj = new Map();
    for (const p of [...this.players.values(), ...this.ekipe.uSvijetu()]) {
      const o = this.pokretPsa(p);
      const potpis = JSON.stringify(o);
      const isto = potpis === p.poslano;
      p.poslano = potpis;
      if (isto) continue;
      if (!kraj.has(o.region)) kraj.set(o.region, []);
      kraj.get(o.region).push(o);
    }
    for (const c of this.clients) {
      if (c.closed || !c.player) continue;
      if (puno || !c.player.dio) this.send(c, sve);
      else {
        const psi = (kraj.get(c.player.region || 'brod') || []).filter((o) => o.id !== c.player.id);
        if (psi.length) this.send(c, { t: 'state', dio: 1, players: psi, ts });
      }
    }
  }
}
