// Divljina: sve što Dilj goru čini svijetom za istraživanje, i povremeni događaji u svijetu.
//  - ulaz iz Vinogorja (planinarska staza) i putovanje sa Sanjom,
//  - kamenje sa zagonetkama starog Torbara, Torbarova škrinja, poučne ploče,
//  - izvor koji proradi kad ga pas očisti (svijet se mijenja nakon questa),
//  - DOGAĐAJI U SVIJETU: svakih nekoliko minuta u svakoj regiji se nešto dogodi (duga, leptiri,
//    pala zvijezda, putujući torbar, odbjeglo janje, srna, baloni). Raspored je isti za sve
//    igrače (izračuna se iz sata), pa nema potrebe za mrežom: tko je u regiji, vidi isto.
import * as THREE from 'three';
import { DILJ_KAMENJE, DILJ_SKRINJA, DILJ_PLOCE, DILJ_ZONES, DILJ_ULAZ_VINOGORJE, DILJ_POVRATAK_VINOGORJE, DILJ_SPAWN } from './dilj-sadrzaj.js';
import { STAZE } from './dilj-teren.js';
import { ALL_NPCS, TREATS, REGION_INFO, GJ_ZONES, ST_ZONES, PAPUK_ZONES, BS_ZONES } from './content.js';
import { createNPC } from './models.js';
import { keyText } from './ui.js';
import { zauzetaMjesta } from './razmak.js';
import { NOVI, NOVI_OPISI, rng } from './dogadaji-novi.js';
import { rastSRazinom } from './nagrade.js';

// ------------------------------------------------------------------ ulaz u Dilj iz Vinogorja
export function addDiljEntrance(world) {
  if (!world?.root) return;
  const g = new THREE.Group();
  const { x, z } = DILJ_ULAZ_VINOGORJE;
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 160;
  const c = cv.getContext('2d');
  c.fillStyle = '#f2d04b';
  c.fillRect(0, 0, 512, 160);
  c.strokeStyle = '#3a2408';
  c.lineWidth = 8;
  c.strokeRect(4, 4, 504, 152);
  c.fillStyle = '#3a2408';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 50px system-ui, sans-serif';
  c.fillText('DILJ GORA ➜', 256, 58);
  c.font = 'bold 30px system-ui, sans-serif';
  c.fillText('planinarska staza', 256, 116);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshLambertMaterial({ map: tex });
  for (const back of [false, true]) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.75), mat);
    b.position.set(0, 1.9, back ? -0.012 : 0.012);
    if (back) b.rotation.y = Math.PI;
    g.add(b);
  }
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 0.12), new THREE.MeshLambertMaterial({ color: 0x5b4430 }));
  pole.position.y = 1.15;
  g.add(pole);
  // markacija na stupu
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.17, 18), new THREE.MeshBasicMaterial({ color: 0xd0302a, side: THREE.DoubleSide }));
  ring.position.set(0, 1.0, 0.07);
  g.add(ring);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  dot.position.set(0, 1.0, 0.075);
  g.add(dot);
  g.position.set(x - 3.5, 0, z - 3);
  g.rotation.y = 0.5;
  world.root.add(g);
  world.colliders.push({ type: 'circle', cx: x - 3.5, cz: z - 3, r: 0.15, h: 2.3, minX: x - 3.65, maxX: x - 3.35, minZ: z - 3.15, maxZ: z - 2.85 });
  // utabani puteljak prema sjeveru
  const path = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 12), new THREE.MeshLambertMaterial({ color: 0x9c7d55 }));
  path.rotation.x = -Math.PI / 2;
  path.position.set(x - 1, 0.035, z - 6);
  world.root.add(path);
}

// ------------------------------------------------------------------ događaji u svijetu
const SLOT_MS = 5 * 60 * 1000; // u svakoj regiji najviše jedan događaj u 5 minuta
const PRVI = ['brod', 'poloj', 'ramarin', 'vinogorje', 'dilj']; // krajevi s događajima od početka
export const EVENT_REGIONS = [...PRVI, 'gajna', 'stribor', 'papuk', 'basne'];
// u ovim krajevima događaj dolazi blizu poznatih mjesta, da se do njega stigne na vrijeme (na Papuku samo u dolini)
const DOLINA = ['papuk_dolazak', 'papuk_dom', 'papuk_djeca', 'papuk_stenara', 'papuk_suma'];
const SIDRA = Object.fromEntries(Object.entries({ gajna: GJ_ZONES, stribor: ST_ZONES, papuk: PAPUK_ZONES.filter((z) => DOLINA.includes(z.id)), basne: BS_ZONES })
  .map(([id, zone]) => [id, zone.filter((z) => z.rect[2] - z.rect[0] < 60).map((z) => z.rect)]));
SIDRA.papuk[0] = [-46, 108, -18, 126]; // istočni rub doline je iza prepreke
export const EVENTS = {
  leptiri: { icon: '🦋', name: 'Ples zlatnih leptira', color: 0xffd84a, regions: [...PRVI, 'gajna', 'stribor', 'basne'],
    text: 'Roj zlatnih leptira pleše iznad trave.', how: 'Uđi u roj leptira i stoj mirno 3 sekunde.', reward: { bones: 40, xp: 60 } },
  duga: { icon: '🌈', name: 'Kraj duge', color: 0xffe08a, regions: [...PRVI, 'gajna', 'basne'],
    text: 'Pojavila se duga! Tamo gdje dodiruje tlo nešto svjetluca.', how: 'Prati dugu do mjesta gdje dodiruje tlo i pritisni [E] kod lonca.', reward: { bones: 90, xp: 70, treat: true } },
  torbar: { icon: '🎒', name: 'Putujući torbar', color: 0xd9a441, regions: EVENT_REGIONS,
    text: 'Putujući torbar prodaje poslastice upola cijene, a svakom psu daje mali poklon.', how: 'Nađi torbara (svjetlosni stup) i pritisni [E] kod njega.', reward: { bones: 0, xp: 40 } },
  janje: { icon: '🐑', name: 'Odbjeglo janje', color: 0xf4efe6, regions: ['poloj', 'ramarin', 'vinogorje', 'dilj'],
    text: 'Janje je pobjeglo od stada i zalutalo.', how: 'Priđi janjetu i zalaj ([B]) da otrči natrag stadu.', reward: { bones: 60, xp: 70 } },
  zvijezda: { icon: '🌠', name: 'Pala zvijezda', color: 0x9fd8ff, regions: EVENT_REGIONS,
    text: 'Nešto je palo s neba i svijetli negdje u travi!', how: 'Idi do označenog područja i njuši ([F]). Zvjezdani kamen zasvijetli, priđi i pritisni [E].', reward: { bones: 70, xp: 90, treat: 'zvjezdica' } },
  srna: { icon: '🦌', name: 'Srna u posjetu', color: 0xc98a4a, regions: ['vinogorje', 'dilj', 'ramarin', 'stribor'],
    text: 'Srna je izašla iz šume. Plaha je!', how: 'Hodaj do srne polako (bez trčanja) i pritisni [E] kad si blizu.', reward: { bones: 60, xp: 100 } },
  baloni: { icon: '🎈', name: 'Odbjegli baloni', color: 0xff7a8a, regions: ['brod', 'poloj', 'ramarin'],
    text: 'Baloni s dječjeg rođendana zapeli su nisko iznad trave.', how: 'Stani ispod balona i skoči ([Skok]) da ga uhvatiš. Ima ih tri.', reward: { bones: 60, xp: 60 } },
  pljusak: { icon: '🌧️', name: 'Ljetni pljusak', color: 0x7fb6e8, regions: PRVI,
    text: 'Pada topla ljetna kiša i stvorile su se lokve. Psi obožavaju lokve!', how: 'Idi do plavog stupa i ugazi u sve tri lokve.', reward: { bones: 50, xp: 60 } },
  krijesnice: { icon: '✨', name: 'Ples krijesnica', color: 0xd8ff7a, regions: ['poloj', 'ramarin', 'vinogorje', 'dilj', 'gajna', 'stribor'],
    text: 'Krijesnice su izašle ranije nego inače i svijetle iznad trave.', how: 'Idi do zelenkastog stupa i protrči kroz svih pet krijesnica.', reward: { bones: 60, xp: 70 } },
  ...NOVI_OPISI,
};
const RARE = new Set(['duga', 'zvijezda', 'torbar']);

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Vrsta za odsječak n: sve vrste kraja dođu jednom, promiješane, pa ispočetka. Nikad ista dvaput zaredom. */
function vrstaZa(region, n) {
  const kinds = Object.keys(EVENTS).filter((k) => EVENTS[k].regions.includes(region));
  const krug = (b) => {
    const r = rng(hashStr(`redoslijed:${region}:${b}`));
    const k = [...kinds];
    for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; }
    return k;
  };
  const b = Math.floor(n / kinds.length);
  const red = krug(b);
  // zadnja vrsta prošlog kruga ne smije otvoriti novi (zamjena dira samo prva dva mjesta, pa zadnje ostaje)
  if (red[0] === krug(b - 1).at(-1)) [red[0], red[1]] = [red[1], red[0]];
  return red[n - b * kinds.length];
}

/** Događaj u regiji za vremenski odsječak n (isti za sve igrače), ili null. */
export function eventFor(region, n) {
  const r = rng(hashStr(`dogadaj:${region}:${n}`));
  if (r() > 0.8) return null; // ponekad je mirno
  const kind = vrstaZa(region, n);
  const start = n * SLOT_MS + Math.floor(r() * 60) * 1000;
  const dur = (150 + Math.floor(r() * 60)) * 1000;
  return { key: `${region}:${n}`, region, kind, start, end: start + dur, seed: Math.floor(r() * 1e9) };
}

/** Trenutni događaj u regiji (ili null). */
export function currentEvent(region, now = Date.now()) {
  const n = Math.floor(now / SLOT_MS);
  const e = eventFor(region, n);
  return e && now >= e.start && now < e.end ? e : null;
}

// slobodno, ravno mjesto za događaj (isti izračun za sve igrače)
function eventSpot(world, region, seed, npcs, avoid = [], prostor = 2.2) {
  const r = rng(seed);
  const b = world.bounds;
  const ok = (x, z) => {
    if (x < b.minX + 6 || x > b.maxX - 6 || z < b.minZ + 6 || z > b.maxZ - 6) return false;
    const gy = world.groundHeight(x, z);
    if (world.isWater(x, z) || world.isWater(x + 2, z) || world.isWater(x, z + 2) || world.isWater(x - 2, z) || world.isWater(x, z - 2)) return false;
    for (let k = 0; prostor > 2.2 && k < 8; k++) if (world.isWater(x + Math.cos(k * 0.785) * prostor, z + Math.sin(k * 0.785) * prostor)) return false;
    if (world.isBlocked(x, z, prostor, gy) || world.isBlocked(x, z, prostor, gy + 0.4)) return false;
    if (Math.abs(world.groundHeight(x + 1.5, z) - gy) > 0.6 || Math.abs(world.groundHeight(x, z + 1.5) - gy) > 0.6) return false;
    if (!world.hilly && Math.abs(gy) > 0.3) return false;
    if (world.isMud?.(x, z)) return false;
    for (const n of npcs) if (Math.hypot(n.x - x, n.z - z) < 5) return false;
    for (const o of avoid) if (Math.hypot(o.x - x, o.z - z) < o.r + 2.8) return false;
    return true;
  };
  for (let i = 0; i < 160; i++) {
    let x;
    let z;
    if (region === 'dilj') {
      // na Dilju uz puteljke, da se može doći
      const s = STAZE[Math.floor(r() * STAZE.length)];
      const k = Math.floor(r() * (s.pts.length - 1));
      const t = r();
      const [ax, az] = s.pts[k];
      const [bx, bz] = s.pts[k + 1];
      const L = Math.hypot(bx - ax, bz - az) || 1;
      const side = r() < 0.5 ? -1 : 1;
      const off = s.w / 2 + 3 + r() * 4;
      x = ax + (bx - ax) * t + (-(bz - az) / L) * off * side;
      z = az + (bz - az) * t + ((bx - ax) / L) * off * side;
    } else if (SIDRA[region]) {
      const [x1, z1, x2, z2] = SIDRA[region][Math.floor(r() * SIDRA[region].length)];
      x = x1 + r() * (x2 - x1);
      z = z1 + r() * (z2 - z1);
    } else {
      x = b.minX + (0.1 + r() * 0.8) * (b.maxX - b.minX);
      z = b.minZ + (0.1 + r() * 0.8) * (b.maxZ - b.minZ);
    }
    if (ok(x, z)) return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 };
  }
  return null;
}

const fmtTime = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export class Divljina {
  constructor(game) {
    this.game = game;
    this.ev = null; // aktivni događaj u regiji igrača (s vizualima)
    this.lastKeys = {};
    this.trackerAt = 0;
    this.otherAt = 0;
    this.applyWorld();
  }

  get progress() {
    return this.game.progress;
  }

  get world() {
    return this.game.worlds.dilj;
  }

  // stanje svijeta prema napretku (izvor teče, kamenje riješeno, škrinja otvorena)
  applyWorld() {
    const w = this.world;
    if (!w) return;
    const f = this.progress.flags || {};
    w.setIzvor?.(!!f.dilj_izvor_ociscen);
    for (const k of DILJ_KAMENJE) {
      const s = w.kamenje?.[k.id];
      if (s) s.glow.visible = !f[k.flag];
    }
    if (w.chestLid) w.chestLid.rotation.x = f.dilj_skrinja ? -1.1 : 0;
  }

  onRegion(prev, region) {
    if (region === 'dilj') {
      const f = this.progress.flags;
      if (!f.visitedDilj) {
        this.game.setFlag('visitedDilj');
      }
      this.game.unlock('gorstak');
      this.applyWorld();
    }
    this.clearEvent();
    this.lastKeys[region] = null;
  }

  // ------------------------------------------------------------ putovanje sa Sanjom
  travelDialogue(npc) {
    const g = this.game;
    const up = npc.id === 'dilj_sanja_vino';
    g.ui.openDialogue({
      npc,
      questTag: 'PLANINARSKA STAZA',
      lines: up
        ? ['Idemo na Dilj? Uzmi vodu i dobro raspoloženje.', 'Gore su brda, šume, puteljci s markacijama, jezero i puno tajni. Ako se izgubiš, pritisni [F].']
        : ['Natrag u Vinogorje? Staza ide nizbrdo, brzo ćemo.', 'Dilj te čeka kad god se poželiš vratiti.'],
      options: [
        { label: up ? 'Kreni na Dilj 🥾' : 'Natrag u Vinogorje 🍇', primary: true, action: () => {
          g.ui.closeDialogue();
          if (up) g.travelTo('dilj', { x: DILJ_SPAWN.x, z: DILJ_SPAWN.z, ry: DILJ_SPAWN.ry, text: 'Penjete se planinarskom stazom kroz šumu…', icon: '🥾' });
          else g.travelTo('vinogorje', { ...DILJ_POVRATAK_VINOGORJE, text: 'Silazite stazom prema vinogradima…', icon: '🥾' });
        } },
        { label: 'Kasnije', action: () => g.ui.closeDialogue() },
      ],
    });
    return true;
  }

  // ------------------------------------------------------------ interakcije [E]
  interactions() {
    const g = this.game;
    const out = [];
    const near = (x, z, r) => {
      const d = Math.hypot(g.pos.x - x, g.pos.z - z);
      return d < r ? d : null;
    };
    if (g.region === 'dilj') {
      const f = this.progress.flags || {};
      for (const k of DILJ_KAMENJE) {
        const d = near(k.x, k.z, 2.6);
        if (d != null) out.push({ d, prompt: f[k.flag] ? `pročitaj kamen ${k.znak}` : `riješi zagonetku kamena ${k.znak}`, run: () => this.kamen(k) });
      }
      const d = near(DILJ_SKRINJA.x, DILJ_SKRINJA.z, 2.4);
      if (d != null) out.push({ d, prompt: f.dilj_skrinja ? 'škrinja je prazna' : 'otvori Torbarovu škrinju', run: () => this.skrinja() });
      for (const p of DILJ_PLOCE) {
        const dp = near(p.x, p.z, 2.6);
        if (dp != null) out.push({ d: dp, prompt: 'pročitaj ploču', run: () => g.ui.openDialogue({ npc: { name: 'Poučna ploča', emoji: '📜' }, questTag: 'ZANIMLJIVOST', lines: p.tekst }) });
      }
    }
    const e = this.ev;
    if (e && !this.isDone(e) && e.spot) {
      out.push(...(NOVI[e.kind]?.akcije?.(e, this) || []));
      const d = near(e.spot.x, e.spot.z, e.kind === 'torbar' ? 3 : 2.6);
      if (d != null) {
        if (e.kind === 'duga') out.push({ d, prompt: 'otvori lonac na kraju duge', run: () => this.complete(e, 'Lonac je pun kostiju i slatkiša!') });
        if (e.kind === 'torbar') out.push({ d, prompt: 'razgovaraj s torbarom', run: () => this.torbar(e) });
        if (e.kind === 'zvijezda' && e.revealed) out.push({ d, prompt: 'uzmi zvjezdani kamen', run: () => this.complete(e, 'Zvjezdani kamen je topao i svjetluca.') });
        if (e.kind === 'srna' && !e.fled) out.push({ d: d - 0.5, prompt: 'pozdravi srnu', run: () => this.complete(e, 'Srna te pomirisala i mirno se vratila u šumu. Sad ste prijatelji.') });
      }
      if (e.kind === 'srna' && !e.fled) {
        const ds = near(e.spot.x, e.spot.z, 4);
        if (ds != null && ds >= 2.6) out.push({ d: ds, prompt: 'pozdravi srnu', run: () => this.complete(e, 'Srna te pomirisala i mirno se vratila u šumu. Sad ste prijatelji.') });
      }
    }
    return out;
  }

  kamen(k) {
    const g = this.game;
    const f = this.progress.flags || {};
    const npc = { name: `Kamen ${k.znak}`, emoji: '🪨' };
    const idx = DILJ_KAMENJE.indexOf(k);
    if (f[k.flag]) {
      g.ui.openDialogue({ npc, questTag: 'RIJEŠENO', lines: [k.clue] });
      return;
    }
    const prev = DILJ_KAMENJE[idx - 1];
    if (prev && !f[prev.flag]) {
      g.ui.openDialogue({ npc, questTag: 'ZAGONETKA', lines: [`Kamen šuti. Na njemu piše: „Tko nije riješio kamen ${prev.znak}, neka se vrati.”`, `Kamen ${prev.znak} ${idx === 1 ? 'je uz stazu od izvora Bazovac prema vrhu Čardak' : 'je na vrhu Čardak'}.`] });
      return;
    }
    if (!this.progress.quests.dilj_torbar) {
      g.ui.openDialogue({ npc, questTag: 'STARI KAMEN', lines: ['Na kamenu su urezane riječi i rimski broj. Natpis je star i izblijedio.', 'Domar Joza u planinarskom domu zna priču o ovom kamenju.'] });
      return;
    }
    // promiješani odgovori, kao kod drugih zagonetki
    const order = k.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    g.ui.openDialogue({
      npc,
      questTag: `ZAGONETKA ${k.znak}`,
      lines: [k.q],
      options: order.map((i) => ({
        label: k.options[i],
        action: () => {
          g.ui.closeDialogue();
          if (i === k.answer) {
            g.audio.success();
            g.effects.confetti(new THREE.Vector3(k.x, g.world.groundHeight(k.x, k.z) + 1.5, k.z));
            g.setFlag(k.flag);
            g.addXp(40);
            this.applyWorld();
            g.ui.openDialogue({ npc, questTag: 'TOČNO!', lines: [k.clue] });
            g.updateTracker();
            g.saveSoon();
          } else {
            g.audio.error();
            g.ui.openDialogue({ npc, questTag: 'POKUŠAJ PONOVNO', lines: ['Kamen ostaje hladan. Nije to.', k.hint], options: [{ label: 'Pokušaj ponovno', primary: true, action: () => { g.ui.closeDialogue(); this.kamen(k); } }] });
          }
        },
      })),
    });
  }

  skrinja() {
    const g = this.game;
    const f = this.progress.flags || {};
    if (f.dilj_skrinja) {
      g.ui.toast({ icon: '🧰', title: 'Škrinja je prazna', text: 'Planinarsku knjigu i kompas već si {uzeo|uzela}.' });
      return;
    }
    if (!f.dilj_kamen3) {
      g.ui.openDialogue({ npc: { name: 'Torbarova škrinja', emoji: '🧰' }, questTag: 'ZAKLJUČANO', lines: ['Na škrinji je stari lokot s tri rimska broja: I, II i III.', 'Riješi sve zagonetke Torbarova kamenja i lokot će se otvoriti.'] });
      return;
    }
    g.setFlag('dilj_skrinja');
    this.applyWorld();
    g.effects.burst(new THREE.Vector3(DILJ_SKRINJA.x, g.world.groundHeight(DILJ_SKRINJA.x, DILJ_SKRINJA.z) + 0.9, DILJ_SKRINJA.z), 0xffce7a, 30, 3);
    g.rewardSimple({ bones: 200, xp: 120, icon: '🧰', title: 'Torbarova škrinja!', text: 'Planinarska knjiga iz 1935., stara značka i hrpa kostiju' });
    g.unlock('torbar');
  }

  // ------------------------------------------------------------ događaji
  isDone(e) {
    return (this.progress.events?.done || []).includes(e.key);
  }

  clearEvent() {
    if (this.ev?.group) {
      this.ev.group.parent?.remove(this.ev.group);
      this.ev.group.traverse((o) => {
        o.geometry?.dispose?.();
        if (o.material && !o.material.userData?.shared) o.material.dispose?.();
      });
    }
    this.ev = null;
  }

  dispose() {
    this.clearEvent();
  }

  update(dt) {
    const g = this.game;
    if (!g.started && g.started !== undefined) return;
    const region = g.region;
    const now = Date.now();
    if (EVENT_REGIONS.includes(region)) {
      const e = currentEvent(region, now);
      if ((e?.key || null) !== (this.ev?.key || null)) {
        this.clearEvent();
        if (e) this.startEvent(e);
      }
    } else if (this.ev) this.clearEvent();
    if (this.ev) {
      try {
        this.tickEvent(dt, now);
      } catch (err) {
        // događaj nikad ne smije srušiti igru: makni ga i nastavi
        console.warn('[događaj]', err);
        this.clearEvent();
      }
    }
    // vijesti iz drugih regija (samo rijetki događaji, samo kad je regija otključana)
    if (now - this.otherAt > 4000) {
      this.otherAt = now;
      for (const r of EVENT_REGIONS) {
        if (r === region || !g.regionUnlocked?.(r)) continue;
        const e = currentEvent(r, now);
        if (!e || !RARE.has(e.kind) || this.lastKeys[r] === e.key || this.isDone(e)) continue;
        this.lastKeys[r] = e.key;
        const def = EVENTS[e.kind];
        g.ui.addChat({ sys: true, text: `${def.icon} ${REGION_INFO[r]?.loc ? `${['poloj', 'ramarin', 'dilj', 'gajna', 'papuk'].includes(r) ? 'Na' : 'U'} ${REGION_INFO[r].loc}` : r}: ${def.name}! Još ${fmtTime(e.end - now)}.` });
      }
    }
  }

  startEvent(e) {
    const g = this.game;
    const world = g.worlds[e.region];
    if (!world) return;
    const npcs = ALL_NPCS.filter((n) => (n.region || 'brod') === e.region);
    // ne na škrinji, kosti, cilju questa ni rupi s blagom (sve je isto za sve igrače)
    const avoid = [...zauzetaMjesta(e.region, 0.3), ...(g.explore?.spots?.[e.region] || []).map((d) => ({ x: d.x, z: d.z, r: 1 }))];
    const spot = eventSpot(world, e.region, e.seed, npcs, avoid, NOVI[e.kind]?.r);
    if (!spot) return;
    const def = EVENTS[e.kind];
    const ev = { ...e, def, spot, group: new THREE.Group(), t: 0, revealed: false, fled: false, hold: 0, balloons: [] };
    ev.group.name = `dogadaj:${e.kind}`;
    world.root.add(ev.group);
    this.ev = ev;
    this.buildVisual(ev, world);
    // događaj koji samo što nije gotov ne najavljuje se: pas ga ne bi stigao riješiti
    if (!g.pocetnik && !this.isDone(ev) && this.lastKeys[e.region] !== e.key && e.end - Date.now() > 40000) {
      this.lastKeys[e.region] = e.key;
      g.audio.tone?.(988, 0.12, 'sine', 0.1);
      // psu koji pomaže na zajedničkom događanju obavijest ne zaklanja igru: piše u razgovoru i na „Tvoj put”
      if (!g.dogadanja?.pomaze) g.ui.toast({ icon: def.icon, title: `Događaj: ${def.name}`, text: `${def.text} ${keyText(def.how)} Još ${fmtTime(e.end - Date.now())}.`, ms: 9000, kind: 'quest' });
      g.ui.addChat({ sys: true, text: `${def.icon} ${def.name}! ${def.text}` });
    }
    g.updateTracker();
  }

  // izgled događaja
  buildVisual(ev, world) {
    const { spot, group } = ev;
    const gy = world.groundHeight(spot.x, spot.z);
    group.position.set(spot.x, gy, spot.z);
    const done = this.isDone(ev);
    // svjetlosni stup vidi se izdaleka (osim skrivene zvijezde)
    if (ev.kind !== 'zvijezda' && !done) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 40, 12, 1, true), new THREE.MeshBasicMaterial({ color: ev.def.color, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      pillar.position.y = 20;
      group.add(pillar);
      ev.pillar = pillar;
    }
    const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
    NOVI[ev.kind]?.gradi(ev, world);
    if (ev.kind === 'leptiri') {
      const ring = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.6, 32), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      group.add(ring);
      ev.ring = ring;
      ev.flies = [];
      const wingGeo = new THREE.PlaneGeometry(0.22, 0.16);
      for (let i = 0; i < 16; i++) {
        const b = new THREE.Group();
        for (const s of [-1, 1]) {
          const w = new THREE.Mesh(wingGeo, new THREE.MeshBasicMaterial({ color: i % 3 ? 0xffd84a : 0xffa63a, side: THREE.DoubleSide }));
          w.position.x = s * 0.1;
          b.add(w);
          b.userData[s < 0 ? 'wl' : 'wr'] = w;
        }
        b.userData.a = (i / 16) * Math.PI * 2;
        b.userData.r = 0.6 + (i % 4) * 0.5;
        b.userData.y = 0.7 + (i % 5) * 0.4;
        group.add(b);
        ev.flies.push(b);
      }
    } else if (ev.kind === 'duga') {
      // duga: lûk od sedam boja, jedan kraj na mjestu događaja
      const cols = [0xe23b3b, 0xf28a2e, 0xf2d04b, 0x5ec45e, 0x4f9fe0, 0x4a5fc8, 0x9b5ad0];
      const arc = new THREE.Group();
      cols.forEach((c, i) => {
        const t = new THREE.Mesh(new THREE.TorusGeometry(24 - i * 0.7, 0.36, 6, 48, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
        arc.add(t);
      });
      arc.position.set(-24 + 1, 0, 0);
      arc.rotation.y = (ev.seed % 628) / 100;
      const holder = new THREE.Group();
      holder.add(arc);
      holder.rotation.y = (ev.seed % 628) / 100;
      arc.rotation.y = 0;
      group.add(holder);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.55, 14), lam(0x2a2a2a));
      pot.position.y = 0.28;
      group.add(pot);
      const gold = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xffd84a, { emissive: 0x8a6a10 }));
      gold.position.y = 0.52;
      group.add(gold);
      ev.gold = gold;
    } else if (ev.kind === 'torbar') {
      const npc = createNPC({ id: 'torbar_dogadaj', kind: 'human', name: 'Putujući torbar', x: 0, z: 0, ry: (ev.seed % 628) / 100, look: { shirt: 0x8a5a32, pants: 0x3a3428, skin: 0xd8a179, hair: 0x6b5a3f, hat: 0x4a3a2a } });
      npc.position.set(0, 0, 0);
      group.add(npc);
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.45), lam(0x7a5232));
      pack.position.set(0, 1.3, -0.35);
      pack.rotation.y = 0;
      npc.add(pack);
      const blanket = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.4), lam(0xc4553f, { side: THREE.DoubleSide }));
      blanket.rotation.x = -Math.PI / 2;
      blanket.position.set(1.4, 0.05, 0.6);
      group.add(blanket);
      for (let i = 0; i < 5; i++) {
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 8), lam([0xf2d04b, 0xe86a8a, 0x9fd8ff, 0xc98a4a, 0xffffff][i], { emissive: 0x222222 }));
        jar.position.set(0.8 + (i % 3) * 0.45, 0.16, 0.3 + Math.floor(i / 3) * 0.5);
        group.add(jar);
      }
    } else if (ev.kind === 'janje') {
      const lamb = new THREE.Group();
      const wool = lam(0xf4efe6);
      const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), wool);
      body.scale.set(0.9, 0.8, 1.2);
      body.position.y = 0.6;
      lamb.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), lam(0x3a302a));
      head.position.set(0, 0.8, 0.48);
      lamb.add(head);
      for (const [sx, sz] of [[-0.15, 0.25], [0.15, 0.25], [-0.15, -0.25], [0.15, -0.25]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 5), lam(0x3a302a));
        leg.position.set(sx, 0.2, sz);
        lamb.add(leg);
      }
      group.add(lamb);
      ev.lamb = lamb;
    } else if (ev.kind === 'zvijezda') {
      const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshLambertMaterial({ color: 0xbfe8ff, emissive: 0x3a7aa8 }));
      stone.position.y = 0.3;
      stone.visible = false;
      group.add(stone);
      ev.stone = stone;
      // padanje zvijezde kroz nebo (prvih nekoliko sekundi)
      const streak = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.35, 14, 6), new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.9, fog: false, depthWrite: false }));
      streak.rotation.z = 0.7;
      group.add(streak);
      ev.streak = streak;
      // područje traženja je malo pomaknuto od pravog mjesta
      const r = rng(ev.seed + 7);
      ev.area = { x: ev.spot.x + (r() - 0.5) * 14, z: ev.spot.z + (r() - 0.5) * 14, r: 12 };
    } else if (ev.kind === 'srna') {
      const deer = new THREE.Group();
      const fur = lam(0xa86a3a);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), fur);
      body.scale.set(0.8, 0.8, 1.5);
      body.position.y = 1.0;
      deer.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), fur);
      head.scale.set(0.9, 0.9, 1.4);
      head.position.set(0, 1.72, 0.72);
      deer.add(head);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.6, 6), fur);
      neck.position.set(0, 1.4, 0.55);
      neck.rotation.x = -0.5;
      deer.add(neck);
      for (const [sx, sz] of [[-0.18, 0.4], [0.18, 0.4], [-0.18, -0.4], [0.18, -0.4]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 5), fur);
        leg.position.set(sx, 0.4, sz);
        deer.add(leg);
      }
      deer.rotation.y = (ev.seed % 628) / 100;
      group.add(deer);
      ev.deer = deer;
    } else if (ev.kind === 'baloni') {
      const cols = [0xff5a6a, 0x5fb8ff, 0xffd84a];
      for (let i = 0; i < 3; i++) {
        const b = new THREE.Group();
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), lam(cols[i], { emissive: 0x220808 }));
        ball.scale.y = 1.2;
        b.add(ball);
        const str = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.9, 4), lam(0xffffff));
        str.position.y = -0.85;
        b.add(str);
        const a = (i / 3) * Math.PI * 2 + ev.seed;
        b.userData = { x: Math.cos(a) * 3, z: Math.sin(a) * 3, ph: i * 2 };
        b.position.set(b.userData.x, 2.0, b.userData.z);
        group.add(b);
        ev.balloons.push(b);
      }
    } else if (ev.kind === 'pljusak') {
      // tri lokve oko mjesta i kiša koja pada u krugu
      ev.puddles = [];
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + (ev.seed % 100) / 16;
        const px = Math.cos(a) * 1.9;
        const pz = Math.sin(a) * 1.9;
        const m = new THREE.Mesh(new THREE.CircleGeometry(0.75, 20), new THREE.MeshLambertMaterial({ color: 0x5b8fc4, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
        m.rotation.x = -Math.PI / 2;
        m.position.set(px, world.groundHeight(spot.x + px, spot.z + pz) - gy + 0.05, pz);
        m.userData = { x: px, z: pz };
        group.add(m);
        ev.puddles.push(m);
      }
      const N = 500;
      const pos = new Float32Array(N * 3);
      const r = rng(ev.seed + 11);
      for (let i = 0; i < N; i++) {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * 16;
        pos[i * 3] = Math.cos(a) * d;
        pos[i * 3 + 1] = r() * 14;
        pos[i * 3 + 2] = Math.sin(a) * d;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      ev.rain = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbfd9f2, size: 0.09, transparent: true, opacity: 0.75, depthWrite: false }));
      group.add(ev.rain);
    } else if (ev.kind === 'krijesnice') {
      ev.flies = [];
      const geo = new THREE.SphereGeometry(0.11, 8, 6);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + (ev.seed % 50) / 9;
        const fx = Math.cos(a) * (1.3 + (i % 2) * 0.6);
        const fz = Math.sin(a) * (1.3 + (i % 2) * 0.6);
        const f = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xe4ff8a }));
        const halo = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8ff7a, transparent: true, opacity: 0.3, depthWrite: false }));
        f.add(halo);
        f.userData = { x: fx, z: fz, ph: i * 1.3, wl: null, wr: null };
        f.position.set(fx, world.groundHeight(spot.x + fx, spot.z + fz) - gy + 0.8, fz);
        group.add(f);
        ev.flies.push(f);
      }
    }
    if (done) group.visible = ev.kind === 'torbar';
  }

  tickEvent(dt, now) {
    const g = this.game;
    const ev = this.ev;
    ev.t += dt;
    const t = ev.t;
    const done = this.isDone(ev);
    const gy = (x, z) => g.world.groundHeight(x, z);
    if (ev.pillar) {
      ev.pillar.material.opacity = done ? 0 : 0.16 + Math.sin(t * 2) * 0.06;
      ev.pillar.visible = !done;
    }
    const dx = g.pos.x - ev.spot.x;
    const dz = g.pos.z - ev.spot.z;
    const d = Math.hypot(dx, dz);
    if (ev.pillar && NOVI[ev.kind]) ev.pillar.material.opacity *= Math.min(1, Math.max(0, (d - 6) / 8)); // izbliza stup ne smije zaklanjati igru
    if (NOVI[ev.kind]) {
      if (!done) NOVI[ev.kind].kadar(ev, this, dt, t, d);
    } else if (ev.kind === 'leptiri' && ev.flies) {
      for (const b of ev.flies) {
        const u = b.userData;
        u.a += dt * (0.8 + u.r * 0.2);
        b.position.set(Math.cos(u.a) * u.r * 1.4, u.y + Math.sin(t * 2 + u.a) * 0.3, Math.sin(u.a) * u.r * 1.4);
        b.rotation.y = -u.a;
        const flap = Math.sin(t * 18 + u.a * 3) * 0.9;
        u.wl.rotation.y = flap;
        u.wr.rotation.y = -flap;
      }
      if (!done) {
        const still = Math.hypot(g.vel.x, g.vel.z) < 0.6;
        if (d < 2.6 && still) {
          ev.hold += dt;
          ev.ring.material.color.setHex(0x8dff9a);
          if (ev.hold >= 3) this.complete(ev, 'Leptiri su ti sletjeli na njušku. Kažu da to donosi sreću!');
        } else {
          ev.hold = Math.max(0, ev.hold - dt);
          ev.ring.material.color.setHex(0xffe08a);
        }
      }
    } else if (ev.kind === 'duga' && ev.gold) {
      ev.gold.material.emissiveIntensity = 0.8 + Math.sin(t * 4) * 0.4;
    } else if (ev.kind === 'janje' && ev.lamb && !done) {
      // janje pase i polako luta oko mjesta
      const a = t * 0.25;
      const lx = Math.cos(a) * 2.5;
      const lz = Math.sin(a * 1.3) * 2;
      ev.lamb.position.set(lx, gy(ev.spot.x + lx, ev.spot.z + lz) - gy(ev.spot.x, ev.spot.z), lz);
      ev.lamb.rotation.y = Math.atan2(-Math.sin(a) * 2.5, Math.cos(a * 1.3) * 2.6);
    } else if (ev.kind === 'janje' && ev.lamb && done && ev.lamb.visible) {
      ev.run = (ev.run || 0) + dt;
      ev.lamb.position.x += dt * 6;
      ev.lamb.position.y = Math.abs(Math.sin(ev.run * 10)) * 0.3;
      if (ev.run > 2.5) ev.lamb.visible = false;
    } else if (ev.kind === 'zvijezda') {
      if (ev.streak) {
        const k = Math.min(1, t / 2.2);
        ev.streak.visible = k < 1;
        ev.streak.position.set(-30 * (1 - k), 60 * (1 - k) + 2, 0);
        if (k >= 1 && !ev.landed) {
          ev.landed = true;
          if (g.region === ev.region) g.effects.ring(new THREE.Vector3(ev.spot.x, gy(ev.spot.x, ev.spot.z) + 0.1, ev.spot.z), 0x9fd8ff, 3, 1);
        }
      }
      if (ev.stone) {
        ev.stone.visible = ev.revealed && !done;
        ev.stone.rotation.y += dt * 2;
        ev.stone.position.y = 0.4 + Math.sin(t * 3) * 0.08;
      }
    } else if (ev.kind === 'srna' && ev.deer && !done) {
      if (!ev.fled) {
        ev.deer.children[1].rotation.x = Math.sin(t * 0.7) * 0.2;
        const running = Math.hypot(g.vel.x, g.vel.z) > 6;
        if (d < 12 && running) {
          ev.fled = true;
          g.ui.toast({ icon: '🦌', title: 'Srna se preplašila!', text: '{Trčao|Trčala} si prebrzo pa je odskakutala u šumu. Sljedeći put hodaj polako.' });
        }
      } else if (ev.deer.visible) {
        ev.flee = (ev.flee || 0) + dt;
        const r = ev.deer.rotation.y;
        ev.deer.position.x -= Math.sin(r) * dt * 9;
        ev.deer.position.z -= Math.cos(r) * dt * 9;
        ev.deer.position.y = Math.abs(Math.sin(ev.flee * 7)) * 0.5;
        if (ev.flee > 2) ev.deer.visible = false;
      }
    } else if (ev.kind === 'baloni' && !done) {
      const air = g.pos.y - gy(g.pos.x, g.pos.z) > 0.45;
      let left = 0;
      for (const b of ev.balloons) {
        if (!b.visible) continue;
        left++;
        const u = b.userData;
        b.position.y = 2.0 + Math.sin(t * 1.5 + u.ph) * 0.2;
        b.position.x = u.x + Math.sin(t * 0.6 + u.ph) * 0.4;
        const bx = ev.spot.x + b.position.x;
        const bz = ev.spot.z + b.position.z;
        if (air && Math.hypot(g.pos.x - bx, g.pos.z - bz) < 1.3) {
          b.visible = false;
          left--;
          g.audio.pickup();
          g.effects.burst(new THREE.Vector3(bx, gy(bx, bz) + 2, bz), 0xff7a8a, 14, 2);
          if (left > 0) g.ui.toast({ icon: '🎈', title: `Balon uhvaćen (${3 - left}/3)`, text: 'Još ih je u zraku!' });
        }
      }
      if (left === 0) this.complete(ev, 'Svi baloni su vraćeni na rođendan. Djeca ti pjevaju!');
    } else if (ev.kind === 'pljusak' && ev.rain) {
      const a = ev.rain.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) {
        let y = a.getY(i) - dt * 12;
        if (y < 0) y += 14;
        a.setY(i, y);
      }
      a.needsUpdate = true;
      if (!done) {
        let left = 0;
        for (const p of ev.puddles) {
          if (p.userData.got) continue;
          if (Math.hypot(g.pos.x - (ev.spot.x + p.userData.x), g.pos.z - (ev.spot.z + p.userData.z)) < 0.9) {
            p.userData.got = true;
            p.material.color.setHex(0x9fd0ff);
            g.audio.tone?.(660, 0.08, 'sine', 0.1);
            g.effects.burst(new THREE.Vector3(g.pos.x, g.pos.y + 0.2, g.pos.z), 0x9fd0ff, 14, 2);
          } else left++;
        }
        if (left === 0) this.complete(ev, 'Pljus, pljus, pljus! {Sav si mokar i presretan|Sva si mokra i presretna}.');
      }
    } else if (ev.kind === 'krijesnice' && ev.flies && !done) {
      let left = 0;
      for (const f of ev.flies) {
        if (!f.visible) continue;
        const u = f.userData;
        const fy = gy(ev.spot.x + u.x, ev.spot.z + u.z) - gy(ev.spot.x, ev.spot.z);
        f.position.y = fy + 0.7 + Math.sin(t * 2 + u.ph) * 0.25;
        f.children[0].material.opacity = 0.2 + Math.abs(Math.sin(t * 3 + u.ph)) * 0.3;
        if (Math.hypot(g.pos.x - (ev.spot.x + u.x), g.pos.z - (ev.spot.z + u.z)) < 0.8) {
          f.visible = false;
          g.audio.pickup();
          g.effects.burst(new THREE.Vector3(ev.spot.x + u.x, g.pos.y + 0.8, ev.spot.z + u.z), 0xd8ff7a, 10, 1.5);
        } else left++;
      }
      if (left === 0) this.complete(ev, 'Krijesnice su ti zaplesale oko repa. Kakav prizor!');
    }
    // traka napretka i odbrojavanje osvježi svake sekunde
    if (now - this.trackerAt > 1000) {
      this.trackerAt = now;
      g.updateTracker();
    }
  }

  complete(ev, text) {
    const g = this.game;
    if (this.isDone(ev)) return;
    const p = this.progress;
    p.events = p.events || { n: 0, done: [] };
    p.events.done = [...(p.events.done || []), ev.key].slice(-40);
    p.events.n = (p.events.n || 0) + 1;
    p.events.v = { ...p.events.v, [ev.kind]: (p.events.v?.[ev.kind] || 0) + 1 };
    if (Object.keys(p.events.v).length >= 12) g.unlock('svi_dogadaji');
    const r = ev.def.reward || {};
    g.dailyEvent?.('dogadaj');
    g.rewardSimple({ bones: r.bones || 0, xp: Math.round((r.xp || 0) * rastSRazinom(g.levelInfo?.level || 1)), icon: ev.def.icon, title: ev.def.name, text });
    if (r.treat) {
      const ids = Object.keys(TREATS).filter((id) => id !== 'sapica' && !TREATS[id].advent);
      const id = typeof r.treat === 'string' ? r.treat : ids[Math.floor(Math.random() * ids.length)];
      g.addTreat(id, 1);
    }
    g.effects.confetti(new THREE.Vector3(g.pos.x, g.pos.y + 1.2, g.pos.z));
    g.unlock('svjedok');
    if (p.events.n >= 10) g.unlock('lovac_dogadaja');
    if (ev.kind !== 'torbar' && ev.kind !== 'janje' && ev.kind !== 'srna') {
      if (ev.group) ev.group.visible = false;
    }
    g.updateTracker();
    g.saveSoon();
  }

  torbar(ev) {
    const g = this.game;
    const r = rng(ev.seed + 3);
    const ids = Object.keys(TREATS).filter((id) => id !== 'sapica' && !TREATS[id].advent);
    const offer = [ids[Math.floor(r() * ids.length)], ids[Math.floor(r() * ids.length)]].filter((v, i, a) => a.indexOf(v) === i);
    const price = 30;
    const npc = { name: 'Putujući torbar', emoji: '🎒' };
    const gift = !this.isDone(ev);
    const lines = gift
      ? ['Dobar dan, njuškice! Ja sam torbar, nosim robu od sela do sela, kao torbari nekad po Slavoniji.', 'Za tebe imam mali poklon, a poslastice danas prodajem upola cijene.']
      : ['Opet ti! Poslastice su još uvijek upola cijene.'];
    const options = [];
    if (gift) options.push({ label: 'Uzmi poklon 🎁', primary: true, action: () => { g.ui.closeDialogue(); this.complete(ev, 'Torbar ti je dao poklon iz torbe.'); g.addTreat(offer[0], 1); } });
    for (const id of offer) {
      const tr = TREATS[id];
      options.push({ label: `${tr.icon} ${tr.name} · ${price} 🦴`, action: () => {
        if ((g.progress.bones || 0) < price) {
          g.audio.error();
          g.ui.toast({ icon: '🦴', title: 'Premalo kostiju', text: `Treba ti ${price} 🦴.` });
          return;
        }
        if (g.addTreat(id, 1)) {
          g.progress.bones -= price;
          g.updateHud(true);
          g.saveSoon();
        }
      } });
    }
    options.push({ label: 'Doviđenja', action: () => g.ui.closeDialogue() });
    g.ui.openDialogue({ npc, questTag: 'DOGAĐAJ', lines, options });
  }

  onBark() {
    const g = this.game;
    const ev = this.ev;
    if (ev && !this.isDone(ev)) NOVI[ev.kind]?.lavez?.(ev, this);
    if (!ev || ev.kind !== 'janje' || this.isDone(ev)) return;
    const lp = ev.lamb ? { x: ev.spot.x + ev.lamb.position.x, z: ev.spot.z + ev.lamb.position.z } : ev.spot;
    if (Math.hypot(g.pos.x - lp.x, g.pos.z - lp.z) < 7) this.complete(ev, 'Janje je veselo otrčalo natrag stadu. Pastir ti maše!');
  }

  /** Njuh: pala zvijezda se otkrije, a događaj u blizini dobije trag. Vraća true ako je njuh iskorišten. */
  onSniff() {
    const g = this.game;
    const ev = this.ev;
    // novi igrač i onaj koga vodi „Vodi me” trebaju trag do svog lika, ne do događaja
    if (!ev || this.isDone(ev) || g.pocetnik || g.putokaz) return false;
    const d = Math.hypot(g.pos.x - ev.spot.x, g.pos.z - ev.spot.z);
    if (ev.kind === 'zvijezda') {
      if (d < 30) {
        ev.revealed = true;
        g.sniff = { x: ev.spot.x, z: ev.spot.z, fx: ev.spot.x, fz: ev.spot.z, until: g.time + 12, label: 'zvjezdani kamen' };
        g.sniffRouteAt = 0;
        g.audio.tone?.(1175, 0.12, 'sine', 0.1);
        g.ui.toast({ icon: '🌠', title: 'Miris zvjezdane prašine!', text: `Zvjezdani kamen svijetli ${Math.round(d)} m odavde.` });
        return true;
      }
      return false;
    }
    const m = this.meta(ev);
    if (d < 70 && (d > 3 || m !== ev.spot)) {
      g.sniff = { x: m.x, z: m.z, fx: m.x, fz: m.z, until: g.time + 12, label: ev.def.name };
      g.sniffRouteAt = 0;
      g.audio.tone?.(880, 0.1, 'sine', 0.1);
      g.ui.toast({ icon: ev.def.icon, title: `Trag: ${ev.def.name}`, text: `${Math.round(d)} m odavde. ${keyText(ev.def.how)}` });
      return true;
    }
    return false;
  }

  trackerItem() {
    const ev = this.ev;
    if (!ev || this.isDone(ev) || this.game.pocetnik) return null;
    const g = this.game;
    const target = ev.kind === 'zvijezda' && !ev.revealed ? ev.area : ev.spot;
    const d = Math.round(Math.hypot(g.pos.x - target.x, g.pos.z - target.z));
    const left = fmtTime(ev.end - Date.now());
    let step = `${keyText(ev.def.how)} · ${d} m · još ${left}`;
    if (ev.kind === 'leptiri' && ev.hold > 0) step = `Stoj mirno… ${Math.min(3, ev.hold).toFixed(1)}/3 s`;
    if (ev.kind === 'pljusak') step = `Lokve ${ev.puddles.filter((p) => p.userData.got).length}/3 · ${d} m · još ${left}`;
    if (ev.kind === 'krijesnice') step = `Krijesnice ${ev.flies.filter((f) => !f.visible).length}/5 · ${d} m · još ${left}`;
    if (ev.kind === 'baloni') step = `Uhvaćeno ${ev.balloons.filter((b) => !b.visible).length}/3 · ${d} m · još ${left}`;
    if (NOVI[ev.kind] && d < 30) step = `${NOVI[ev.kind].korak(ev)} · još ${left}`;
    if (ev.kind === 'srna' && ev.fled) step = 'Srna je pobjegla. Sljedeći put hodaj polako!';
    return { usput: true, title: `🌟 ${ev.def.icon} ${ev.def.name}`, step, progress: Math.max(0, Math.min(1, (Date.now() - ev.start) / (ev.end - ev.start))) };
  }

  /** Kamo sada: kad je pas blizu, sljedeći dio igre (pačić, broj…), inače mjesto događaja. */
  meta(ev) {
    const g = this.game;
    return (Math.hypot(g.pos.x - ev.spot.x, g.pos.z - ev.spot.z) < 30 && NOVI[ev.kind]?.cilj?.(ev, g)) || ev.spot;
  }

  // točke za minimapu (zlatne): događaj ili područje traženja zvijezde
  minimapDots() {
    const ev = this.ev;
    if (!ev || this.isDone(ev) || ev.region !== this.game.region) return [];
    const p = ev.kind === 'zvijezda' && !ev.revealed ? ev.area : this.meta(ev);
    return [{ x: p.x, z: p.z, kind: 'lost' }];
  }
}

// za testove: sva otkrića Dilja
export const DILJ_OTKRICA = DILJ_ZONES.filter((z) => z.fact);
