// Zima na Papuku: sve što se na snijegu i ledu radi.
//  • ulaz s Dilja (kombi Gorske službe spašavanja) i putovanje s Lanom
//  • žičara (peron dolje i gore), poučne ploče, snjegović, snijeg koji pada
//  • ZIMSKI SPORTOVI s medaljama: sanjkanje na četiri staze (zelena, plava, crvena, crna),
//    snowboard, bob za 1–3 psa, umjetničko klizanje, hokej (zima-nove-igre.js),
//    skijaški skok, utrka zaprega (pas vuče saonice s malim Leom) i klizanje (lov na zvjezdice)
//  • fizika: na sanjkama brzinu daje brijeg, na ledu se kliže (zima-fizika.js)
//  • ZIMSKE IGRE: svake 4 minute nova disciplina, isti raspored za sve pse. Prijavljeni psi
//    startaju istovremeno, rezultate dijele preko servera (poruke "obj", kao tamnice), a
//    poredak svatko računa isto. Prva tri mjesta dobiju medalje igara.
import { nacinIgre } from './upute.js';
import { brojPoteza } from './igra-tipke.js';
import * as THREE from 'three';
import { PISTA_BY_ID, vratasca, ciljPiste, SKOK, ZICARA, ZAPREGA, LED, naLedu, distPolyline } from './papuk-teren.js';
import { uzBobStazu } from './bob-staza.js';
import {
  ZIMSKI_SPORTOVI, startSporta, medalZaRezultat, IGRE, igreKrug, poredak, PAPUK_PLOCE,
  PAPUK_ULAZ_DILJ, PAPUK_POVRATAK_DILJ, PAPUK_SPAWN, ZVJEZDICE,
} from './papuk-sadrzaj.js';
import { korakSanjki, korakLeda, odskok, zvjezdice } from './zima-fizika.js';
import { NoveIgre, NOVE_VRSTE } from './zima-nove-igre.js';
import { keyText } from './ui.js';
import { MEDALS } from './content.js';
import { createBeacon } from './models.js';
import { udioZaDanas, rastSRazinom, napomenaUdjela } from './nagrade.js';
import { tisuce } from './daskanje.js';
import { ZAREZ } from './jezik.js';

const PAD_R = 2.2;
const SKOK_NA_LEDU = 6.6; // odraz psa bez ikakvih pojačanja
const NA_LEDU = new Set(['led', 'ples', 'hokej']);
const S_POTEZIMA = new Set(['ples', 'hokej']); // igre u kojima su na tipkama 1–5 potezi, a ne moći
const num = (n, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toFixed(d).replace('.', ZAREZ);
const fmt = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
// rezultat s jedinicom: metri i sekunde na desetinku, bodovi i golovi cijeli
export const rezultat = (d, v) => (d.jed ? `${tisuce(v)} ${d.jed}` : d.more ? `${num(v, 1)} m` : `${num(v, 1)} s`);

// ------------------------------------------------------------------ ulaz na Papuk s Dilja
export function addPapukEntrance(world) {
  if (!world?.root) return;
  const gy = (x, z) => world.groundHeight(x, z);
  const g = new THREE.Group();
  const x = PAPUK_ULAZ_DILJ.x + 5;
  const z = PAPUK_ULAZ_DILJ.z + 2.5;
  // kombi Gorske službe spašavanja (crveno-bijeli)
  const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.7, 4.4), lam(0xf4f4f4));
  body.position.y = 1.15;
  body.castShadow = true;
  g.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.35, 4.44), lam(0xd0302a));
  stripe.position.y = 1.1;
  g.add(stripe);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 0.1), lam(0x9fd8ff, 0x10303a));
  glass.position.set(0, 1.6, 2.2);
  g.add(glass);
  const light = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.15, 0.3), lam(0x3d8bfd, 0x1a3a7a));
  light.position.set(0, 2.08, 1.2);
  g.add(light);
  for (const sx of [-1, 1]) for (const sz of [-1.4, 1.4]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 14), lam(0x1d1d1d));
    w.rotation.z = Math.PI / 2;
    w.position.set(sx * 1.0, 0.38, sz);
    g.add(w);
  }
  // natpis na boku
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 160;
  const c = cv.getContext('2d');
  c.fillStyle = '#1f4f7a';
  c.fillRect(0, 0, 512, 160);
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 54px system-ui, sans-serif';
  c.fillText('PAPUK ❄', 256, 58);
  c.font = 'bold 30px system-ui, sans-serif';
  c.fillText('zimski kombi', 256, 116);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshLambertMaterial({ map: tex });
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), mat);
    b.position.set(s * 1.08, 1.55, -0.3);
    b.rotation.y = (s * Math.PI) / 2;
    g.add(b);
  }
  g.position.set(x, gy(x, z), z);
  g.rotation.y = 0.3;
  world.root.add(g);
  const base = gy(x, z);
  const cos = Math.cos(0.3);
  const sin = Math.sin(0.3);
  // sudar kao zakrenuti pravokutnik (2.1 × 4.4)
  const hw = 1.05;
  const hd = 2.2;
  const xs = [];
  const zs = [];
  for (const [lx, lz] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]) {
    xs.push(x + lx * cos + lz * sin);
    zs.push(z - lx * sin + lz * cos);
  }
  world.colliders.push({ type: 'box', cx: x, cz: z, hw, hd, rot: 0.3, cos, sin, h: base + 2.1, base, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) });
}

// ------------------------------------------------------------------ pomoćni modeli
function lam(c, e = 0) {
  return new THREE.MeshLambertMaterial({ color: c, emissive: e });
}
function sanjkeMesh(zaprega = false) {
  const g = new THREE.Group();
  const wood = lam(0xb0703a);
  const red = lam(0xd0302a);
  const metal = lam(0x5a6470);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 1.4), zaprega ? wood : red);
  board.position.y = 0.22;
  g.add(board);
  for (const sx of [-0.32, 0.32]) {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.7), metal);
    runner.position.set(sx, 0.05, 0.05);
    g.add(runner);
    const tip = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 5, 10, Math.PI / 2), metal);
    tip.rotation.y = Math.PI / 2;
    tip.position.set(sx, 0.2, 0.9);
    g.add(tip);
    for (const z of [-0.45, 0.45]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.17, 0.04), metal);
      leg.position.set(sx, 0.12, z);
      g.add(leg);
    }
  }
  if (zaprega) {
    // mali Leo sjedi na saonicama, u plavoj jakni i crvenoj kapi
    const kid = new THREE.Group();
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.55, 8), lam(0x2f7fc1));
    coat.position.y = 0.55;
    kid.add(coat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), lam(0xf0c8a0));
    head.position.y = 0.95;
    kid.add(head);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.25, 8), lam(0xd0302a));
    hat.position.y = 1.12;
    kid.add(hat);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), lam(0xffffff));
    pom.position.y = 1.25;
    kid.add(pom);
    kid.position.z = -0.25;
    g.add(kid);
    g.userData.kid = kid;
    // užad do psa
    for (const sx of [-0.2, 0.2]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 4), lam(0x3a2a1a));
      rope.rotation.x = Math.PI / 2 - 0.25;
      rope.position.set(sx * 0.6, 0.35, 1.25);
      g.add(rope);
    }
  }
  return g;
}
function padMesh(color, label) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(PAD_R, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.07;
  g.add(disc);
  const ring = new THREE.Mesh(new THREE.RingGeometry(PAD_R - 0.18, PAD_R, 36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  g.add(ring);
  if (label) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 64;
    const c = cv.getContext('2d');
    c.fillStyle = 'rgba(20,24,30,0.8)';
    c.fillRect(0, 0, 256, 64);
    c.fillStyle = '#ffffff';
    c.font = 'bold 30px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, 128, 34);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
    s.scale.set(2.6, 0.65, 1);
    s.position.y = 2.2;
    g.add(s);
  }
  g.userData.razmakIgnore = true;
  return g;
}
function zvjezdicaMesh() {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.22 : 0.55;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: 0xffd84a }));
  m.position.y = 1.0;
  g.add(m);
  const glow = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 24), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.08;
  g.add(glow);
  g.userData.star = m;
  return g;
}

// ------------------------------------------------------------------ Zima
export class Zima {
  constructor(game) {
    this.game = game;
    this.run = null; // aktivna disciplina: { id, phase: 'count'|'go'|'done', ... }
    this.olimp = { n: -1, ja: null, drugi: new Map(), objavio: null, najava: -1, gotov: -1 };
    this.trackerAt = 0;
    this.tablaAt = 0;
    this.ledS = { vx: 0, vz: 0 };
    this.sled = null;
    this.remoteSleds = new Map();
    this.el = document.createElement('div');
    this.el.id = 'zimaTimer';
    this.el.className = 'hidden';
    (document.getElementById('hud') || document.body).appendChild(this.el);
    this.lastHtml = '';
    this.beacon = createBeacon(0x8dff9a);
    this.beacon.visible = false;
    this.world?.root.add(this.beacon);
    // startni krugovi svih disciplina i oznake
    this.pads = {};
    for (const d of Object.values(ZIMSKI_SPORTOVI)) {
      const s = startSporta(d);
      const col = d.boja ? d.boja : d.kind === 'pista' ? PISTA_BY_ID[d.pista].boja : d.kind === 'skok' ? 0xc0392b : d.kind === 'zaprega' ? 0xf2a541 : 0x7ad0ff;
      const p = padMesh(col, `${d.icon} ${d.short}`);
      p.position.set(s.x, this.gy(s.x, s.z), s.z);
      // krug legne na padinu, inače mu pola nestane u snijegu
      p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(this.gy(s.x - 2, s.z) - this.gy(s.x + 2, s.z), 4, this.gy(s.x, s.z - 2) - this.gy(s.x, s.z + 2)).normalize());
      this.world?.root.add(p);
      this.pads[d.id] = p;
    }
    this.nove = new NoveIgre(this);
    this.starMesh = zvjezdicaMesh();
    this.starMesh.visible = false;
    this.world?.root.add(this.starMesh);
    const on = (type, fn) => {
      game.net.on?.(type, fn);
      game.netHandlers?.push([type, fn]);
    };
    on('obj', (m) => m.region === 'papuk' && this.primiObj(m.id, m.s, m));
    on('objs', (m) => {
      if (m.region !== 'papuk' || !Array.isArray(m.list)) return;
      this.olimp.drugi.clear();
      for (const [id, s] of m.list) this.primiObj(id, s, { staro: true });
    });
    this.applyWorld();
  }

  get progress() {
    return this.game.progress;
  }
  get world() {
    return this.game.worlds?.papuk;
  }
  gy(x, z) {
    return this.world ? this.world.groundHeight(x, z) : 0;
  }
  rec() {
    const p = this.progress;
    p.zima = p.zima || {};
    p.zima.best = p.zima.best || {};
    p.zima.medals = p.zima.medals || {};
    p.zima.igre = p.zima.igre || { n: 0, pobjede: 0, medalje: {}, krugovi: [] };
    return p.zima;
  }

  applyWorld() {
    const f = this.progress.flags || {};
    this.world?.setSnjegovic?.(!!f.papuk_snjegovic);
  }

  dispose() {
    this.stopRun(false);
    this.nove.dispose();
    this.el.remove();
    this.beacon?.removeFromParent();
    this.starMesh?.removeFromParent();
    for (const p of Object.values(this.pads)) p.removeFromParent();
    for (const s of this.remoteSleds.values()) s.removeFromParent();
    this.remoteSleds.clear();
  }

  onRegion(prev, region) {
    if (prev === 'papuk' && region !== 'papuk') {
      this.stopRun(false);
      this.nove.napustiKraj();
    }
    if (region === 'papuk') {
      const g = this.game;
      if (!this.progress.flags?.visitedPapuk) g.setFlag('visitedPapuk');
      g.unlock('papucar');
      this.applyWorld();
    }
  }

  // ------------------------------------------------------------ putovanje s Lanom
  travelDialogue(npc) {
    const g = this.game;
    const up = npc.id === 'papuk_lana_dilj';
    g.ui.openDialogue({
      npc,
      questTag: 'ZIMSKI KOMBI',
      lines: up
        ? ['Idemo na Papuk? Gore je snijeg, staze, žičara, skakaonica i Ledena arena.', 'Obuci se toplo. Ako se izgubiš na snijegu, pritisni [F].']
        : ['Natrag na Dilj? Kombi polako silazi, ceste su zaleđene.', 'Papuk te čeka kad god se poželiš vratiti.'],
      options: [
        { label: up ? 'Kreni na Papuk ❄️' : 'Natrag na Dilj 🥾', primary: true, action: () => {
          g.ui.closeDialogue();
          if (up) g.travelTo('papuk', { x: PAPUK_SPAWN.x, z: PAPUK_SPAWN.z, ry: PAPUK_SPAWN.ry, text: 'Kombi vozi kroz zasniježenu šumu prema Papuku…', icon: '🚐' });
          else g.travelTo('dilj', { ...PAPUK_POVRATAK_DILJ, text: 'Kombi se spušta prema Dilju…', icon: '🚐' });
        } },
        { label: 'Kasnije', action: () => g.ui.closeDialogue() },
      ],
    });
    return true;
  }

  // dijalog s likovima zimskih sportova (kad nemaju quest za ponuditi): pregled medalja
  sportDialogue(npc) {
    const g = this.game;
    if (npc.zimaIgre) return this.igreDialogue(npc);
    const ids = npc.zimaSport ? ['zelena', 'plava', 'crvena', 'crna'] : npc.zimaSkok ? ['skok'] : npc.zimaIgra ? [].concat(npc.zimaIgra) : null;
    if (!ids) return false;
    const r = this.rec();
    const lines = ids.map((id) => {
      const d = ZIMSKI_SPORTOVI[id];
      const m = r.medals[id] ?? -1;
      const got = m >= 0 ? `${MEDALS[m].icon} ${MEDALS[m].name}` : 'još bez medalje';
      const best = r.best[id] != null ? `, najbolje ${rezultat(d, r.best[id])}` : '';
      const lock = this.zakljucano(d);
      return `${d.icon} ${d.name}: ${got}${best}. Cilj: ${MEDALS.map((M, i) => `${M.icon} ${rezultat(d, d.times[i])}`).join(' · ')}${lock ? ` (${lock})` : ''}.`;
    });
    const opts = [];
    if (npc.zimaSkok) {
      opts.push({ label: 'Odvezi me na vrh zaletišta 🛷', primary: true, action: () => {
        g.ui.closeDialogue();
        const s = startSporta(ZIMSKI_SPORTOVI.skok);
        g.travelTo('papuk', { x: s.x, z: s.z + 1, ry: 0, text: 'Motorne sanjke brundaju uzbrdo do vrha zaletišta…', icon: '🛷' });
      } });
    }
    for (const [i, id] of [].concat(npc.zimaIgra || []).entries()) {
      opts.push({ label: i ? `${ZIMSKI_SPORTOVI[id].short} 🛷` : 'Odvezi me na start 🛷', primary: !i, action: () => {
        g.ui.closeDialogue();
        const s = startSporta(ZIMSKI_SPORTOVI[id]);
        g.travelTo('papuk', { x: s.x, z: s.z, ry: 0, text: 'Motorne sanjke brundaju uzbrdo do starta…', icon: '🛷' });
      } });
    }
    opts.push({ label: 'Hvala!', action: () => g.ui.closeDialogue() });
    g.ui.openDialogue({ npc, questTag: 'MEDALJE', lines: [`Brzina tvojih sanjki je ${num(g.getStats().speed, 2)}× (Spretnost, oprema, vještine i poslastice).`, ...lines], options: opts });
    return true;
  }

  zakljucano(d) {
    const g = this.game;
    if (this.razina() < d.level) return `treba razina ${d.level}`;
    if (d.needs && (this.rec().medals[d.needs] ?? -1) < 0) return `prvo medalja: ${ZIMSKI_SPORTOVI[d.needs].short}`;
    return '';
  }
  razina() {
    return this.game.levelInfo?.level || 1;
  }

  // ------------------------------------------------------------ interakcije [E]
  interactions() {
    const g = this.game;
    if (g.region !== 'papuk') return [];
    const out = [];
    const near = (x, z, r) => {
      const d = Math.hypot(g.pos.x - x, g.pos.z - z);
      return d < r ? d : null;
    };
    if (!this.run) {
      for (const d of Object.values(ZIMSKI_SPORTOVI)) {
        const s = startSporta(d);
        const dd = near(s.x, s.z, PAD_R + 0.3);
        if (dd != null) out.push({ d: dd - 0.3, prompt: `start: ${d.name}`, run: () => (!this.zakljucano(d) && this.nove.pitaj(d)) || this.arm(d.id) });
      }
      this.nove.interactions(out, near);
      const W = this.world;
      if (W?.peroni) {
        const dd = near(W.peroni.dolje.x, W.peroni.dolje.z, 2.4);
        if (dd != null) out.push({ d: dd, prompt: 'sjedni na žičaru ⬆ (vrh staza)', run: () => this.zicara(true) });
        const du = near(W.peroni.gore.x, W.peroni.gore.z, 2.4);
        if (du != null) out.push({ d: du, prompt: 'sjedni na žičaru ⬇ (dolina)', run: () => this.zicara(false) });
      }
    } else if (this.run.phase !== 'done') {
      // usred poteza se [E] lako stisne slučajno, pa ovdje treba dvaput
      const r = this.run;
      const siguran = !this.imaPoteze || r.odustaje > g.time;
      // u hokeju je E na tipkovnici „uzmi pak”, a izlaz je Esc
      if (r.d.kind !== 'hokej' || nacinIgre(g.platform) !== 'tipke') out.push({ d: 0.1, prompt: !this.imaPoteze ? 'odustani od utrke' : siguran ? 'još jednom za izlaz' : 'prekini igru', run: siguran ? () => this.odustani() : () => { r.odustaje = g.time + 3; } });
    }
    const dp = near(IGRE.ploca.x, IGRE.ploca.z, 2.8);
    if (dp != null) out.push({ d: dp, prompt: 'ploča Zimskih igara', run: () => this.igreDialogue(null) });
    for (const p of PAPUK_PLOCE) {
      const dd = near(p.x, p.z, 2.6);
      if (dd != null) out.push({ d: dd, prompt: 'pročitaj ploču', run: () => g.ui.openDialogue({ npc: { name: 'Poučna ploča', emoji: '📜' }, questTag: 'ZANIMLJIVOST', lines: p.tekst }) });
    }
    return out;
  }

  zicara(gore) {
    const g = this.game;
    if (gore) g.setFlag('papuk_zicara');
    const W = this.world;
    const cilj = gore ? { x: W.peroni.gore.x + 2.5, z: W.peroni.gore.z + 2.5, ry: 0 } : { x: W.peroni.dolje.x + 3, z: W.peroni.dolje.z + 3, ry: 0 };
    g.travelTo('papuk', { ...cilj, text: gore ? 'Sjedalica se njiše i vozi te iznad staza prema vrhu…' : 'Sjedalica se spušta prema dolini…', icon: '🚡' });
  }

  // ------------------------------------------------------------ discipline
  arm(id, olimp = null, nova = null) {
    const g = this.game;
    const d = ZIMSKI_SPORTOVI[id];
    if (!d) return;
    const lock = olimp ? '' : this.zakljucano(d);
    if (lock) {
      g.ui.toast({ icon: '🔒', title: d.name, text: `Još ne možeš: ${lock}.` });
      return;
    }
    if (g.mounted) g.dismountHorse?.(true);
    if (this.run) this.stopRun(false);
    const s = startSporta(d);
    this.teleport(s.x, s.z, s.ry);
    const run = { id, d, phase: 'count', count: olimp ? Math.max(0.5, olimp.countdown) : 3, t: 0, pen: 0, gi: 0, miss: 0, olimp: !!olimp, n: olimp?.n };
    if (d.kind === 'pista') {
      run.gates = vratasca(PISTA_BY_ID[d.pista]);
      run.cilj = ciljPiste(PISTA_BY_ID[d.pista]);
      run.s = { v: 0, h: 0 };
      for (const v of this.world?.vrata?.[d.pista] || []) v.mat.color.setHex(PISTA_BY_ID[d.pista].boja);
    }
    if (d.kind === 'skok') run.s = { v: 0, h: 0 };
    if (d.kind === 'zaprega') {
      run.cp = 0;
      run.snaga = this.zapregaSnaga();
      run.snagaMax = run.snaga;
    }
    if (d.kind === 'led') {
      run.zv = zvjezdice(olimp ? 7919 * (olimp.n + 1) : Math.floor(Math.random() * 1e9), ZVJEZDICE);
      run.zi = 0;
      this.ledS.vx = 0;
      this.ledS.vz = 0;
    }
    this.run = run;
    if (NOVE_VRSTE.has(d.kind)) {
      run.brzina = g.getStats().speed;
      this.nove.arm(run, nova);
    }
    this.attachSled(d.kind === 'pista' || d.kind === 'skok' ? 'sanjke' : d.kind === 'zaprega' ? 'zaprega' : null);
    g.audio?.ui?.();
    if (!olimp) g.ui.toast({ icon: d.icon, title: d.name, text: `${d.what} Start za 3 sekunde!` });
    g.updateTracker?.();
  }

  zapregaSnaga() {
    const iz = this.game.attrTotal ? this.game.attrTotal('izdrzljivost') : 5;
    return 5 + iz * 1.0;
  }

  teleport(x, z, ry) {
    const g = this.game;
    const w = g.world;
    g.pos.set(x, w.groundHeight(x, z), z);
    g.vel.set(0, 0, 0);
    g.vy = 0;
    g.ry = ry;
    g.yaw = ry + Math.PI;
    g.pitch = 0.32;
    g.grounded = true;
    g.vault = null;
    g.dog.position.copy(g.pos);
    g.dog.rotation.y = ry;
    g.snapCamera = true;
  }

  attachSled(kind) {
    this.detachSled();
    if (!kind) return;
    const g = this.game;
    const m = sanjkeMesh(kind === 'zaprega');
    const s = 1 / Math.max(0.6, g.dog.scale?.x || 1);
    m.scale.setScalar(s);
    if (kind === 'zaprega') m.position.set(0, 0, -1.9 * s);
    g.dog.add(m);
    this.sled = m;
  }
  detachSled() {
    if (this.sled) {
      this.sled.removeFromParent();
      this.sled = null;
    }
  }

  stopRun(msg = true, text = '') {
    const g = this.game;
    const run = this.run;
    if (!run) return;
    this.run = null;
    if (NOVE_VRSTE.has(run.d.kind)) this.nove.ocisti(run, false);
    this.detachSled();
    this.starMesh.visible = false;
    this.beacon.visible = false;
    this.el.classList.add('hidden');
    if (run.olimp && this.olimp.ja?.n === run.n && this.olimp.ja.st === 'p') this.objavi('x');
    if (msg) g.ui.toast({ icon: '🛑', title: `${run.d.name}: prekinuto`, text: text || 'Vrati se u startni krug kad budeš {spreman|spremna}.' });
    g.updateTracker?.();
  }

  // pas na sanjkama sjedi (i drugi psi to vide kao „sjedi”)
  ridePose() {
    const r = this.run;
    if (!r || this.game.region !== 'papuk') return null;
    if (r.d.kind === 'pista' || r.d.kind === 'skok' || r.d.kind === 'bob') return 'sit';
    return null;
  }

  // ------------------------------------------------------------ potezi na ledu (tipke moći 1–5)
  /** Traje li igra s potezima: tada su na tipkama 1–5 potezi, a ne moći. */
  get imaPoteze() {
    const r = this.run;
    return !!r && S_POTEZIMA.has(r.d.kind) && r.phase !== 'done' && this.game.region === 'papuk';
  }
  get naLeduSada() {
    return this.game.region === 'papuk' && naLedu(this.game.pos.x, this.game.pos.z);
  }
  /** Pet gumba za traku, ili null kad vrijede obične moći. */
  get tipke() {
    return this.imaPoteze ? this.nove.tipke(this.run) : null;
  }
  tipka(i) {
    if (!this.imaPoteze) return false;
    if (this.run.phase === 'go') this.nove.tipka(this.run, i);
    return true;
  }
  odustani() {
    this.stopRun(true, '{Odustao|Odustala} si. Vrati se u startni krug kad budeš {spreman|spremna}.');
  }
  /** Tipka ili gumb miša za potez. `prava`: s tipkovnice, a ne s gumba na zaslonu ili kontrolera. */
  naTipku(code, prava = true) {
    const n = this.imaPoteze ? brojPoteza(code, `z_${this.run.d.kind}`) : 0;
    if (!n || (code === 'KeyE' && !prava)) return false;
    this.game.moci?.koristi(n - 1);
    return true;
  }
  tipkuPusti(code) {
    const n = this.imaPoteze ? brojPoteza(code, `z_${this.run.d.kind}`) : 0;
    if (n) this.game.moci?.pusti(n - 1);
  }
  tipkaGore(i) {
    if (this.imaPoteze && this.run.phase === 'go') this.nove.tipkaGore(this.run, i);
  }
  get potez() {
    return this.imaPoteze ? this.nove.potez(this.run) : null;
  }
  /** Na ledu je skok svakom psu jednak: visok level i oprema ga ne dižu. Preko ograde se i dalje može. */
  skokNaLedu(vy, prekoOgrade = false) {
    return this.naLeduSada && !prekoOgrade ? Math.min(vy, SKOK_NA_LEDU) : vy;
  }

  /** Bob sam postavlja psa (kao čuda Divljine). */
  get vozi() {
    return this.nove.vozi;
  }
  vodi(dt, ix) {
    this.nove.vodi(dt, ix);
  }

  /** Kuka iz game.update: preuzima vodoravno kretanje na sanjkama, skakaonici i ledu. */
  ride(dt, ulaz, stats) {
    const g = this.game;
    if (g.region !== 'papuk' || g.mounted || g.swimming) return null;
    const r = this.run;
    const brzina = stats?.speed || 1;
    if (r && r.phase === 'count') {
      g.jumpQueued = null;
      return { vx: 0, vz: 0 };
    }
    if (r && r.phase === 'go' && (r.d.kind === 'pista' || r.d.kind === 'skok')) {
      if (r.d.kind === 'skok') {
        if (r.leti) return { vx: 0, vz: r.s.v }; // u zraku pas leti ravno
        // na zaletištu se ne skreće: palica samo malo pomiče lijevo-desno
        const u = ulaz ? { x: ulaz.x * 0.25, z: 1 } : { x: 0, z: 1 };
        r.s.h = 0;
        const v = korakSanjki(r.s, g.pos.x, g.pos.z, u, dt, (x, z) => this.gy(x, z), brzina);
        // prag: odskok (Skok pritisnut malo prije praga = puni odraz)
        const zNext = g.pos.z + v.vz * dt;
        if (g.jumpQueued != null && g.time - g.jumpQueued < 0.5) r.skokT = g.jumpQueued;
        g.jumpQueued = null;
        if (g.pos.z < SKOK.zPrag && zNext >= SKOK.zPrag) {
          const naVrijeme = r.skokT != null && g.time - r.skokT < 0.45;
          g.vy = odskok(r.s.v, naVrijeme, stats?.jump || 1);
          g.grounded = false;
          g.lastGrounded = -1;
          r.leti = true;
          r.letT = 0;
          r.naVrijeme = naVrijeme;
          g.audio?.ui?.();
          g.ui.toast({ icon: '🎿', title: naVrijeme ? 'Savršen odskok!' : 'Odskok!', text: naVrijeme ? 'Drži Skok da letiš što dalje!' : 'Skok na samom pragu daje dulji let.' });
        }
        // zaletište ima rubove: pas ne može sletjeti sa strane
        const vx = Math.abs(g.pos.x - SKOK.x) > SKOK.w / 2 - 0.6 ? (SKOK.x - g.pos.x) * 2 : v.vx;
        return { vx, vz: v.vz };
      }
      g.jumpQueued = null;
      // kočnica: drži Skok (razmaknica, gumb ⤒, A na gamepadu); šuljanje drži sanjke sporima
      const v = korakSanjki(r.s, g.pos.x, g.pos.z, ulaz, dt, (x, z) => this.gy(x, z), brzina, { koci: g.keys.has('Space'), polako: !!g.suljanje });
      if (!ulaz && r.s.v > 0.5) g.ry = r.s.h;
      return v;
    }
    if (r?.phase === 'go') this.nove.prijeLeda(r, dt);
    // na ledu se uvijek kliže (i kad nije utrka)
    if (naLedu(g.pos.x, g.pos.z) && (!r || NA_LEDU.has(r.d.kind))) {
      if (!this.naLeduBio) {
        this.ledS.vx = g.vel.x;
        this.ledS.vz = g.vel.z;
      }
      this.naLeduBio = true;
      if (r && r.phase !== 'go') return { vx: 0, vz: 0 };
      return korakLeda(this.ledS, ulaz, dt, this.nove.brzinaLeda(r, brzina), { polako: !!g.suljanje });
    }
    this.naLeduBio = false;
    return null;
  }

  /** Zaprega: saonice su teške (sporije), a trk troši snagu. */
  speedMul(running) {
    const r = this.run;
    if (!r || r.d.kind !== 'zaprega' || this.game.region !== 'papuk') return 1;
    if (r.phase !== 'go') return 0;
    const snaga = this.game.attrTotal ? this.game.attrTotal('snaga') : 4;
    const teret = 0.86 + Math.min(0.1, snaga * 0.006);
    if (running && r.snaga <= 0) return teret * (4.3 / 8.4); // nema snage: samo hod
    return teret;
  }

  update(dt) {
    const g = this.game;
    const W = this.world;
    if (g.region === 'papuk' && W) {
      W.snijeg?.update(dt, g.time, g.pos.x, g.pos.y, g.pos.z);
      this.updateRemoteSleds();
    }
    this.updateIgre();
    this.nove.update(dt);
    // dok se igra na ledu, startni krugovi ne smetaju
    const naLeduIgra = !!this.run && NA_LEDU.has(this.run.d.kind);
    for (const id of ['klizanje', 'ples', 'hokej']) this.pads[id].visible = !naLeduIgra;
    const r = this.run;
    if (!r) return;
    if (g.region !== 'papuk') return this.stopRun(false);
    const d = r.d;
    if (r.phase === 'count') {
      const prije = Math.ceil(r.count);
      r.count -= dt;
      const sad = Math.ceil(r.count);
      if (sad !== prije && sad > 0) g.audio?.tone?.(440, 0.12, 'triangle', 0.12);
      if (r.count <= 0) {
        r.phase = 'go';
        r.t = 0;
        g.audio?.tone?.(880, 0.25, 'triangle', 0.14);
        g.ui.toast({ icon: '🏁', title: 'KRENI!', text: d.kind === 'pista' ? keyText('Usmjeri sanjke kroz vratašca! Koči: drži [Skok]. Za sporu vožnju: [Sulj].') : d.kind === 'skok' ? 'Na pragu pritisni Skok!' : d.kind === 'zaprega' ? 'Prati zastavice 1, 2, 3…' : NOVE_VRSTE.has(d.kind) ? this.nove.poruka(d) : 'Skupi zvjezdice!' });
        if (d.kind === 'pista' || d.kind === 'skok') r.s.v = 2;
      }
      this.drawTimer();
      return;
    }
    if (r.phase !== 'go') return;
    r.t += dt;
    if (r.t > d.maxTime) return this.stopRun(true, 'Vrijeme je isteklo. Probaj opet!');
    if (d.kind === 'pista') this.tickPista(r);
    else if (d.kind === 'skok') this.tickSkok(r, dt);
    else if (d.kind === 'zaprega') this.tickZaprega(r, dt);
    else if (d.kind === 'led') this.tickLed(r);
    else this.nove.tick(r, dt);
    if (this.run !== r) return;
    this.drawTimer();
    if (g.time - this.trackerAt > 0.5) {
      this.trackerAt = g.time;
      g.updateTracker?.();
    }
  }

  tickPista(r) {
    const g = this.game;
    const z = g.pos.z;
    const pz = r.pz ?? z;
    r.pz = z;
    const p = PISTA_BY_ID[r.d.pista];
    const vrata = this.world?.vrata?.[r.d.pista] || [];
    // vratašca: pas mora proći između dva štapa kad prijeđe njihovu crtu
    while (r.gi < r.gates.length && pz < r.gates[r.gi].z && z >= r.gates[r.gi].z) {
      const gt = r.gates[r.gi];
      const ok = Math.abs(g.pos.x - gt.x) <= gt.w / 2 + 0.3;
      if (vrata[r.gi]) vrata[r.gi].mat.color.setHex(ok ? 0x8dff9a : 0x7a7a7a);
      if (!ok) {
        r.pen += 3;
        r.miss += 1;
        g.audio?.ui?.();
        g.ui.toast({ icon: '🚩', title: 'Promašena vratašca', text: '+3 s. Sljedeća vratašca su ispred tebe, prati strelicu.' });
      } else g.audio?.tone?.(660 + r.gi * 40, 0.08, 'triangle', 0.08);
      r.gi += 1;
    }
    const c = r.cilj;
    if (pz < c.z && z >= c.z && Math.abs(g.pos.x - c.x) <= c.w / 2 + 2) {
      // propuštena vratašca (ako je pas zaobišao crtu) se računaju kao promašena
      const left = r.gates.length - r.gi;
      r.pen += left * 3;
      r.miss += left;
      return this.finish(r, r.t + r.pen);
    }
    if (distPolyline(p.pts, g.pos.x, g.pos.z) > p.sirina / 2 + 22) this.stopRun(true, '{Izletio|Izletjela} si sa staze. Vrati se žičarom na start.');
  }

  tickSkok(r, dt) {
    const g = this.game;
    if (!r.leti) {
      if (g.pos.z > SKOK.zPrag + 2) r.leti = true; // (sigurnost)
      return;
    }
    r.letT += dt;
    if (r.letT > 0.15 && g.grounded) {
      const dist = Math.max(0, g.pos.z - SKOK.zPrag);
      r.leti = false;
      this.detachSled();
      g.effects?.burst?.(new THREE.Vector3(g.pos.x, g.pos.y + 0.2, g.pos.z), 0xffffff, 24, 4);
      return this.finish(r, Math.round(dist * 2) / 2);
    }
  }

  tickZaprega(r, dt) {
    const g = this.game;
    const running = g.anim === 'run';
    if (running) r.snaga = Math.max(0, r.snaga - dt);
    else r.snaga = Math.min(r.snagaMax, r.snaga + dt * 0.6);
    const pts = ZAPREGA.pts;
    const t = r.cp < pts.length ? pts[r.cp] : ZAPREGA.cilj;
    if (Math.hypot(g.pos.x - t.x, g.pos.z - t.z) < ZAPREGA.r) {
      if (r.cp >= pts.length) return this.finish(r, r.t);
      r.cp += 1;
      g.audio?.tone?.(620 + r.cp * 50, 0.1, 'triangle', 0.1);
      g.ui.toast({ icon: '🚩', title: `Zastavica ${r.cp}/${pts.length}`, text: r.cp < pts.length ? `Sljedeća: ${r.cp + 1}.` : 'Sad brzo na cilj, kod starta!' });
    }
    // saonice se lagano njišu
    if (this.sled) this.sled.rotation.z = Math.sin(g.time * 6) * 0.03;
  }

  tickLed(r) {
    const g = this.game;
    const z = r.zv[r.zi];
    if (!z) return;
    this.starMesh.visible = true;
    this.starMesh.position.set(z.x, 0.05, z.z);
    this.starMesh.userData.star.rotation.y = g.time * 3;
    if (Math.hypot(g.pos.x - z.x, g.pos.z - z.z) < 1.6) {
      r.zi += 1;
      g.audio?.tone?.(700 + r.zi * 40, 0.1, 'triangle', 0.1);
      g.effects?.burst?.(new THREE.Vector3(z.x, 1, z.z), 0xffd84a, 14, 3);
      if (r.zi >= r.zv.length) {
        this.starMesh.visible = false;
        return this.finish(r, r.t);
      }
    }
  }

  // sljedeća točka (strelice, minimapa, svjetlosni stup)
  nextPoint() {
    const r = this.run;
    if (!r) return null;
    const d = r.d;
    if (d.kind === 'pista') return r.gi < r.gates.length ? r.gates[r.gi] : r.cilj;
    if (d.kind === 'skok') return { x: SKOK.x, z: SKOK.zPrag + 20 };
    if (d.kind === 'zaprega') return r.cp < ZAPREGA.pts.length ? ZAPREGA.pts[r.cp] : ZAPREGA.cilj;
    if (NOVE_VRSTE.has(d.kind)) return this.nove.tocka(r);
    return r.zv?.[r.zi] || null;
  }

  drawTimer() {
    const r = this.run;
    if (!r) return;
    const d = r.d;
    let main;
    let cls = 'gold';
    let stage = '';
    if (r.phase === 'count') {
      main = `${Math.max(1, Math.ceil(r.count))}`;
      stage = r.olimp ? 'Zimske igre · start za' : 'start za';
    } else if (d.jed) {
      main = this.nove.brojka(r);
      stage = this.nove.stanje(r);
    } else if (d.more) {
      main = r.leti ? 'let!' : `${num(r.s?.v || 0, 0)} m/s`;
      stage = r.leti ? 'drži Skok' : 'na pragu pritisni Skok';
    } else {
      const el = r.t + r.pen;
      main = `${num(el, 1)} s`;
      if (el > d.times[2]) cls = 'silver';
      if (el > d.times[1]) cls = 'bronze';
      if (el > d.times[0]) cls = 'late';
      if (d.kind === 'pista') stage = r.gi < r.gates.length ? `vratašca ${r.gi + 1}/${r.gates.length}${r.miss ? ` · promašeno ${r.miss}` : ''}` : '🏁 cilj';
      if (d.kind === 'zaprega') stage = `${r.cp < ZAPREGA.pts.length ? `zastavica ${r.cp + 1}/${ZAPREGA.pts.length}` : '🏁 cilj'} · snaga ${'▮'.repeat(Math.ceil((r.snaga / r.snagaMax) * 5))}${'▯'.repeat(5 - Math.ceil((r.snaga / r.snagaMax) * 5))}`;
      if (d.kind === 'led') stage = `zvjezdice ${r.zi}/${r.zv.length}`;
      if (d.kind === 'bob') stage = this.nove.stanje(r);
    }
    const goals = MEDALS.map((m, i) => `${m.icon} ${d.more ? rezultat(d, d.times[i]) : num(d.times[i], d.times[i] % 1 ? 1 : 0)}`).join('  ');
    const html = `<b>${d.icon} ${r.olimp ? 'Zimske igre · ' : ''}${d.short}</b><span class="chTime ${r.phase === 'count' ? 'gold' : cls}">${main}</span><span>${stage}</span><small>${goals}</small>${r.phase === 'go' && NOVE_VRSTE.has(d.kind) ? this.nove.dodatak(r) : ''}`;
    if (html !== this.lastHtml) {
      this.el.innerHTML = html;
      this.lastHtml = html;
    }
    this.el.classList.remove('hidden');
    // svjetlosni stup na sljedećoj točki
    const np = this.nextPoint();
    if (np && !['skok', 'bob', 'hokej', 'ples', 'daska'].includes(d.kind)) {
      this.beacon.visible = true;
      this.beacon.position.set(np.x, this.gy(np.x, np.z), np.z);
    } else this.beacon.visible = false;
  }

  finish(r, v) {
    const g = this.game;
    const d = r.d;
    r.phase = 'done';
    this.run = null;
    if (NOVE_VRSTE.has(d.kind)) this.nove.ocisti(r, true);
    this.beacon.visible = false;
    this.starMesh.visible = false;
    this.detachSled();
    setTimeout(() => !this.run && this.el.classList.add('hidden'), 2500);
    const rec = this.rec();
    if (S_POTEZIMA.has(d.kind)) rec.led = 1; // za „Što je novo”: probao je novi hokej ili klizanje
    const prevBest = rec.best[d.id];
    const newBest = prevBest == null || (d.more ? v > prevBest : v < prevBest);
    if (newBest) rec.best[d.id] = Math.round(v * 100) / 100;
    g.effects?.confetti?.(new THREE.Vector3(g.pos.x, g.pos.y + 1.4, g.pos.z));
    const medal = medalZaRezultat(d, v);
    const vt = rezultat(d, v);
    if (r.olimp) this.objavi('f', v);
    if (medal < 0) {
      g.audio?.error?.();
      const fali = `Do bronce fali ${rezultat(d, Math.abs(d.times[0] - v))}.`;
      const savjet = NOVE_VRSTE.has(d.kind) ? this.nove.savjet(d) : d.kind === 'pista' ? (r.miss ? keyText('Promašena vratašca koštaju 3 s: prije zavoja drži [Skok] da zakočiš.') : 'Kreni odmah i ne koči bez potrebe.') : d.kind === 'skok' ? 'Pritisni Skok točno na pragu i drži ga u zraku.' : d.kind === 'zaprega' ? 'Trči kad imaš snage, a hodaj dok se snaga puni.' : 'Na ledu skreći ranije, led te nosi dalje.';
      g.ui.toast({ icon: '⏱️', title: `${d.name}: ${vt}`, text: `${fali} ${savjet}` });
      g.saveSoon();
      return;
    }
    this.award(d.id, medal, v, newBest);
  }

  award(id, medal, v, newBest) {
    const g = this.game;
    const d = ZIMSKI_SPORTOVI[id];
    const rec = this.rec();
    const prev = rec.medals[id] ?? -1;
    for (let m = 0; m <= medal; m++) g.setFlag(`zs_${id}_${m}`);
    let bones = 0;
    let xp = 0;
    let sp = 0;
    for (let m = prev + 1; m <= medal; m++) {
      const rw = d.rewards[m];
      bones += rw.bones || 0;
      xp += rw.xp || 0;
      sp += rw.skillPoint || 0;
    }
    const st = g.getStats();
    bones = Math.round(bones * st.bones);
    xp = Math.round(xp * st.xp);
    if (medal > prev) rec.medals[id] = medal;
    if (bones) g.progress.bones = (g.progress.bones || 0) + bones;
    if (xp) g.addXp(xp);
    if (sp) g.progress.skillPoints = (g.progress.skillPoints || 0) + sp;
    const M = MEDALS[medal];
    const vt = rezultat(d, v);
    if (medal > prev) {
      g.oprema?.nagradi('medalja', { min: medal === 2 ? 'rare' : null });
      g.audio?.success?.();
      g.ui.toast({
        icon: M.icon,
        title: `${d.name}: ${M.name}!`,
        text: `${vt} · +${bones} 🦴 · +${xp} XP${sp ? ' · +1 bod vještine' : ''}${medal < 2 ? ` · Sljedeće: ${MEDALS[medal + 1].icon} ${rezultat(d, d.times[medal + 1])}` : ''}`,
        kind: 'quest',
      });
      g.ui.addChat({ sys: true, text: `${M.icon} ${g.playerName}: ${d.name} · ${M.name} (${vt})` });
    } else {
      g.ui.toast({ icon: M.icon, title: `${d.name}: ${vt}`, text: newBest ? `Novi osobni rekord! Medalja: ${M.name}.` : `Medalja: ${M.name}. Najbolje: ${rezultat(d, rec.best[id])}.` });
    }
    if (['zelena', 'plava', 'crvena', 'crna'].every((k) => (rec.medals[k] ?? -1) >= 0)) g.unlock('sanjkas');
    if (id === 'crna' && medal === 2) g.unlock('zlatne_staze');
    if (id === 'skok' && medal === 2) g.unlock('skakac');
    g.updateHud?.(true);
    g.saveSoon();
  }

  // ------------------------------------------------------------ ZIMSKE IGRE
  mojId() {
    return `oi:${String(this.game.selfId ?? 'ja').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 30) || 'ja'}`;
  }
  primiObj(id, s, m = {}) {
    if (!String(id).startsWith('oi:')) return this.nove.primi(id, s, m);
    if (id === this.mojId()) return;
    if (!s) this.olimp.drugi.delete(id);
    else this.olimp.drugi.set(id, { id, ...s });
  }
  objavi(st, v = null) {
    const g = this.game;
    const K = igreKrug();
    const ja = this.olimp.ja && this.olimp.ja.n === K.n ? this.olimp.ja : { n: K.n, e: K.e };
    ja.st = st;
    if (v != null) ja.v = v;
    this.olimp.ja = ja;
    const s = { r: K.n, e: K.e, st, n: String(g.playerName || 'pas').slice(0, 24) };
    if (v != null) s.v = Math.round(v * 100) / 100;
    g.net?.send?.({ t: 'obj', region: 'papuk', id: this.mojId(), s });
  }
  prijavljen(K = igreKrug()) {
    return this.olimp.ja?.n === K.n;
  }
  sudionici(K = igreKrug()) {
    const out = [];
    for (const s of this.olimp.drugi.values()) if (s.r === K.n && s.e === K.e) out.push({ id: s.id, name: s.n, st: s.st, v: s.v });
    if (this.prijavljen(K)) out.push({ id: this.mojId(), name: this.game.playerName, st: this.olimp.ja.st, v: this.olimp.ja.v, ja: true });
    return out;
  }
  prijavi() {
    const g = this.game;
    const K = igreKrug();
    const d = ZIMSKI_SPORTOVI[K.e];
    if (g.region !== 'papuk') return;
    if (K.faza !== 'prijave') {
      g.ui.toast({ icon: '⏳', title: 'Prijave su zatvorene', text: `Sljedeća disciplina kreće za ${fmt(K.pocetak + IGRE.krug - Date.now())}. Prijave traju prvu minutu svakog kruga.` });
      return;
    }
    if (this.prijavljen(K)) {
      g.ui.toast({ icon: '✅', title: 'Već si {prijavljen|prijavljena}', text: `${d.name} · start za ${fmt(K.pocetak + IGRE.start - Date.now())}. Igre će te same odvesti na start.` });
      return;
    }
    this.olimp.ja = { n: K.n, e: K.e, st: 'p' };
    this.objavi('p');
    g.setFlag('zi_sudjelovao');
    g.unlock('zimske_igre');
    g.audio?.success?.();
    g.ui.toast({ icon: '🏟️', title: `Prijava: ${d.name}`, text: `Start za ${fmt(K.pocetak + IGRE.start - Date.now())}. Kad dođe vrijeme, igre će te same odvesti na start. Ostani na Papuku!` });
    g.ui.addChat({ sys: true, text: `🏟️ ${g.playerName} se {prijavio|prijavila} na Zimske igre: ${d.name}.` });
    this.saveRound(K.n);
  }
  saveRound(n) {
    const ig = this.rec().igre;
    if (!ig.krugovi.includes(n)) ig.krugovi = [...ig.krugovi, n].slice(-20);
    this.game.saveSoon?.();
  }

  igreDialogue(npc) {
    const g = this.game;
    const K = igreKrug();
    const d = ZIMSKI_SPORTOVI[K.e];
    const sljedeca = ZIMSKI_SPORTOVI[IGRE.discipline[(K.n + 1) % IGRE.discipline.length]];
    const lines = [];
    const lista = this.sudionici(K);
    if (K.faza === 'prijave') lines.push(`Sada: ${d.icon} ${d.name}. Prijave traju još ${fmt(K.pocetak + IGRE.prijaveDo - Date.now())}. Prijavljeno pasa: ${lista.length}.`);
    else if (K.faza === 'priprema' || K.faza === 'utrka') lines.push(`${d.icon} ${d.name} je u tijeku (${lista.length} ${lista.length === 1 ? 'pas' : 'psa'}). Završava za ${fmt(K.pocetak + IGRE.kraj - Date.now())}.`);
    else lines.push(`${d.icon} ${d.name} je gotova. Proglašenje pobjednika!`);
    const por = poredak(d, lista);
    if (por.length) lines.push(`Poredak: ${por.slice(0, 5).map((s, i) => `${i + 1}. ${s.name} (${rezultat(d, s.v)})`).join(' · ')}`);
    lines.push(`Sljedeća disciplina: ${sljedeca.icon} ${sljedeca.name}, za ${fmt(K.pocetak + IGRE.krug - Date.now())}.`);
    const ig = this.rec().igre;
    lines.push(`Tvoje igre: natjecanja ${ig.n || 0}, pobjede ${ig.pobjede || 0}, medalje ${Object.values(ig.medalje || {}).reduce((a, b) => a + b, 0)}.`);
    const options = [];
    if (K.faza === 'prijave' && !this.prijavljen(K)) options.push({ label: `Prijavi me: ${d.short} ${d.icon}`, primary: true, action: () => { g.ui.closeDialogue(); this.prijavi(); } });
    options.push({ label: 'U redu', action: () => g.ui.closeDialogue() });
    g.ui.openDialogue({ npc: npc || { name: 'Zimske igre Papuka', emoji: '🏟️' }, questTag: 'ZIMSKE IGRE', lines, options });
    return true;
  }

  updateIgre() {
    const g = this.game;
    const K = igreKrug();
    const O = this.olimp;
    const uPapuku = g.region === 'papuk';
    // najava novog kruga psima na Papuku
    if (uPapuku && O.najava !== K.n && K.faza === 'prijave' && (this.progress.flags?.visitedPapuk)) {
      O.najava = K.n;
      const d = ZIMSKI_SPORTOVI[K.e];
      g.ui.toast({ icon: '🏟️', title: `Zimske igre: ${d.name}`, text: `Prijave su otvorene! Ploča je u Ledenoj areni ([E]). Start za ${fmt(K.pocetak + IGRE.start - Date.now())}.` });
    }
    // start: prijavljeni pas ide na startni krug discipline
    if (this.prijavljen(K) && O.ja.st === 'p' && K.t >= IGRE.start - 4000 && K.t < IGRE.kraj && !(this.run?.olimp && this.run.n === K.n)) {
      if (uPapuku && !g.traveling && !g.ui.dialogueOpen) {
        if (this.run) this.stopRun(false);
        const ostatak = (K.pocetak + IGRE.start - Date.now()) / 1000;
        this.arm(K.e, { n: K.n, countdown: ostatak });
        g.ui.toast({ icon: '🏟️', title: `Zimske igre: ${ZIMSKI_SPORTOVI[K.e].name}`, text: 'Na startu si. Svi prijavljeni psi kreću u isto vrijeme!' });
      } else if (!uPapuku) {
        this.objavi('x');
      }
    }
    // kraj utrke: tko nije stigao, nije stigao
    if (this.run?.olimp && this.run.n === K.n && K.t >= IGRE.kraj) this.stopRun(true, 'Vrijeme za ovu disciplinu je isteklo.');
    if (this.run?.olimp && this.run.n !== K.n) this.stopRun(false);
    // proglašenje (jednom po krugu)
    if (K.faza === 'rezultati' && O.gotov !== K.n && this.prijavljen(K)) {
      O.gotov = K.n;
      this.proglasi(K);
    }
    if (uPapuku && g.time - this.tablaAt > 1) {
      this.tablaAt = g.time;
      this.crtajTablu(K);
    }
  }

  proglasi(K) {
    const g = this.game;
    const d = ZIMSKI_SPORTOVI[K.e];
    const lista = this.sudionici(K);
    const por = poredak(d, lista);
    const ig = this.rec().igre;
    ig.n = (ig.n || 0) + 1;
    const mjesto = por.findIndex((s) => s.ja);
    const sam = lista.length <= 1;
    // kad se pas natječe sam, mjesto ovisi o vremenu (medalja discipline), da pobjeda nešto znači
    let medalja = mjesto >= 0 && mjesto < 3 ? mjesto : -1;
    if (sam && mjesto === 0) {
      const m = medalZaRezultat(d, this.olimp.ja.v);
      medalja = m < 0 ? -1 : 2 - m;
    }
    const st = g.getStats();
    let rw = IGRE.sudjelovanje;
    if (medalja >= 0) rw = IGRE.nagrade[medalja];
    const udio = udioZaDanas(g.progress, `zi_${K.e}`);
    const bones = Math.round(rw.bones * st.bones * udio);
    const xp = Math.round(rw.xp * st.xp * udio * rastSRazinom(g.levelInfo.level));
    g.progress.bones = (g.progress.bones || 0) + bones;
    g.addXp(xp);
    const podij = por.slice(0, 3).map((s, i) => `${['🥇', '🥈', '🥉'][i]} ${s.name}`).join('  ');
    if (medalja >= 0) {
      const M = ['🥇 zlato', '🥈 srebro', '🥉 bronca'][medalja];
      g.setFlag('zi_medalja');
      ig.medalje = ig.medalje || {};
      ig.medalje[K.e] = (ig.medalje[K.e] || 0) + 1;
      if (medalja === 0) {
        ig.pobjede = (ig.pobjede || 0) + 1;
        g.unlock('igre_zlato');
      }
      if (Object.keys(ig.medalje).length >= 3) g.unlock('igre_trojac');
      g.audio?.success?.();
      g.effects?.confetti?.(new THREE.Vector3(g.pos.x, g.pos.y + 1.6, g.pos.z));
      g.ui.toast({ icon: '🏅', title: `Zimske igre: ${M}!`, text: `${d.name}${sam ? '' : ` · ${mjesto + 1}. mjesto od ${lista.length}`} · +${bones} 🦴 · +${xp} XP${podij && !sam ? ` · ${podij}` : ''}${napomenaUdjela(udio)}`, kind: 'quest' });
    } else {
      g.ui.toast({ icon: '🏟️', title: `Zimske igre: ${d.name}`, text: `${mjesto >= 0 ? `${mjesto + 1}. mjesto. ` : 'Nisi {stigao|stigla} do cilja. '}Hvala na sudjelovanju! +${bones} 🦴 · +${xp} XP${podij ? ` · ${podij}` : ''}${napomenaUdjela(udio)}` });
    }
    if (podij) g.ui.addChat({ sys: true, text: `🏟️ Zimske igre · ${d.name}: ${podij}` });
    g.updateHud?.(true);
    g.saveSoon();
  }

  crtajTablu(K) {
    const T = this.world?.tabla;
    if (!T) return;
    const d = ZIMSKI_SPORTOVI[K.e];
    const c = T.canvas.getContext('2d');
    c.fillStyle = '#10161d';
    c.fillRect(0, 0, 512, 256);
    c.strokeStyle = '#3d8bfd';
    c.lineWidth = 6;
    c.strokeRect(3, 3, 506, 250);
    c.fillStyle = '#7ad0ff';
    c.font = 'bold 30px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('❄ ZIMSKE IGRE PAPUKA ❄', 256, 38);
    c.fillStyle = '#ffffff';
    c.font = 'bold 26px system-ui, sans-serif';
    c.fillText(`${d.icon} ${d.name}`, 256, 76);
    const faza = { prijave: `PRIJAVE ${fmt(K.pocetak + IGRE.prijaveDo - Date.now())}`, priprema: 'START!', utrka: `U TIJEKU ${fmt(K.pocetak + IGRE.kraj - Date.now())}`, rezultati: 'POBJEDNICI' }[K.faza];
    c.fillStyle = '#ffc83d';
    c.font = 'bold 24px system-ui, sans-serif';
    c.fillText(faza, 256, 110);
    const lista = this.sudionici(K);
    const por = poredak(d, lista);
    c.textAlign = 'left';
    c.font = 'bold 22px system-ui, sans-serif';
    const rows = por.length ? por.slice(0, 4) : lista.slice(0, 4);
    rows.forEach((s, i) => {
      c.fillStyle = por.length ? ['#ffc83d', '#e3e8ee', '#e09a5a', '#ffffff'][i] : '#cfe0ee';
      const v = s.st === 'f' ? (rezultat(d, s.v)) : s.st === 'x' ? '—' : 'prijavljen';
      c.fillText(`${por.length ? `${i + 1}.` : '•'} ${String(s.name).slice(0, 16)}`, 40, 146 + i * 27);
      c.textAlign = 'right';
      c.fillText(v, 472, 146 + i * 27);
      c.textAlign = 'left';
    });
    if (!rows.length) {
      c.fillStyle = '#cfe0ee';
      c.textAlign = 'center';
      c.fillText('Prijavi se na ploči kod ulaza!', 256, 170);
    }
    T.tex.needsUpdate = true;
  }

  // sanjke ispod drugih pasa koji se spuštaju (vide se kao pas koji sjedi i klizi)
  updateRemoteSleds() {
    const g = this.game;
    const seen = new Set();
    for (const r of g.remotes?.values?.() || []) {
      if (r.region !== 'papuk' || !r.mesh) continue;
      const on = r.target?.anim === 'sit' && !naLedu(r.mesh.position.x, r.mesh.position.z) && r.mesh.position.z < 80 && !uzBobStazu(r.mesh.position.x, r.mesh.position.z);
      let s = this.remoteSleds.get(r);
      if (on && !s) {
        s = sanjkeMesh(false);
        r.mesh.add(s);
        this.remoteSleds.set(r, s);
      }
      if (s) s.visible = on;
      seen.add(r);
    }
    for (const [r, s] of this.remoteSleds) {
      if (!seen.has(r)) {
        s.removeFromParent();
        this.remoteSleds.delete(r);
      }
    }
  }

  // ------------------------------------------------------------ tracker i minimapa
  trackerItem() {
    const r = this.run;
    const g = this.game;
    if (r) {
      const d = r.d;
      const np = this.nextPoint();
      const dist = np ? Math.round(Math.hypot(np.x - g.pos.x, np.z - g.pos.z)) : 0;
      let step = r.phase === 'count' ? `Start za ${Math.ceil(r.count)}…` : '';
      if (r.phase === 'go') {
        if (d.kind === 'pista') step = `Vratašca ${Math.min(r.gi + 1, r.gates.length)}/${r.gates.length} · ${dist} m · usmjeri sanjke palicom/strelicama`;
        if (d.kind === 'skok') step = r.leti ? 'Drži Skok u zraku!' : 'Na crvenom pragu pritisni Skok';
        if (d.kind === 'zaprega') step = `Zastavica ${Math.min(r.cp + 1, ZAPREGA.pts.length)}/${ZAPREGA.pts.length} · ${dist} m`;
        if (NOVE_VRSTE.has(d.kind)) step = this.nove.korakZaPratnju(r);
        if (d.kind === 'led') step = `Zvjezdica ${r.zi + 1}/${r.zv.length} · ${dist} m`;
      }
      return { title: `${d.icon} ${r.olimp ? 'Zimske igre: ' : ''}${d.name}`, step, progress: d.kind === 'pista' ? r.gi / (r.gates.length + 1) : d.kind === 'zaprega' ? r.cp / (ZAPREGA.pts.length + 1) : d.kind === 'led' ? r.zi / r.zv.length : NOVE_VRSTE.has(d.kind) ? this.nove.napredak(r) : 0.5 };
    }
    if (g.region !== 'papuk') return null;
    const K = igreKrug();
    if (!this.prijavljen(K) && K.faza !== 'prijave') return null;
    const d = ZIMSKI_SPORTOVI[K.e];
    if (this.prijavljen(K)) {
      const st = this.olimp.ja.st;
      const step = K.faza === 'prijave' || K.faza === 'priprema' ? `{Prijavljen|Prijavljena} si · start za ${fmt(K.pocetak + IGRE.start - Date.now())}` : st === 'f' ? '{Stigao|Stigla} si! Čekaj proglašenje pobjednika.' : K.faza === 'rezultati' ? 'Proglašenje pobjednika' : 'Natjecanje je u tijeku';
      return { title: `🏟️ Zimske igre: ${d.name}`, step, progress: Math.min(1, K.t / IGRE.krug) };
    }
    const dist = Math.round(Math.hypot(IGRE.ploca.x - g.pos.x, IGRE.ploca.z - g.pos.z));
    return { title: `🏟️ Zimske igre: ${d.name}`, step: `Prijave još ${fmt(K.pocetak + IGRE.prijaveDo - Date.now())} · ploča u Ledenoj areni · ${dist} m · [E]`, progress: K.t / IGRE.prijaveDo };
  }

  minimapCourse() {
    const r = this.run;
    if (!r || this.game.region !== 'papuk') return null;
    const d = r.d;
    if (d.kind === 'pista') {
      const gs = r.gates;
      return { pts: [...gs.map((p, i) => ({ x: p.x, z: p.z, label: String(i + 1), kind: 'gate', done: i < r.gi, next: i === r.gi })), { x: r.cilj.x, z: r.cilj.z, label: '🏁', kind: 'finish', next: r.gi >= gs.length }] };
    }
    if (d.kind === 'zaprega') {
      const pts = ZAPREGA.pts;
      return { pts: [...pts.map((p, i) => ({ x: p.x, z: p.z, label: String(i + 1), kind: 'gate', done: i < r.cp, next: i === r.cp })), { x: ZAPREGA.cilj.x, z: ZAPREGA.cilj.z, label: '🏁', kind: 'finish', next: r.cp >= pts.length }] };
    }
    if (d.kind === 'daska') return { pts: [{ ...this.nove.tocka(r), label: '🏁', kind: 'finish', next: true }] };
    if (d.kind === 'ples' && r.nastup.f) return { pts: [{ x: r.nastup.f.x, z: r.nastup.f.z, label: '⭐', kind: 'gate', next: true }] };
    if (d.kind === 'hokej') return { pts: [{ x: r.igra.pak.x, z: r.igra.pak.z, label: '🏒', kind: 'gate', next: true }] };
    if (d.kind === 'led' && r.zv?.[r.zi]) return { pts: [{ x: r.zv[r.zi].x, z: r.zv[r.zi].z, label: '⭐', kind: 'gate', next: true }] };
    return null;
  }

  // točka za njušku (F) dok traje utrka
  sniffTarget() {
    return this.run ? this.nextPoint() : null;
  }
}

// za testove
export { ZICARA };
