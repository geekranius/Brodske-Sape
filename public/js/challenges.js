// Izazovi s medaljama u Brodu: trčanje (Sprint po Rivi), skok (Toranj spretnosti) i plivanje (Savski maraton).
// Bez borbe: pas se natječe sa sobom. Bronca je za quest, srebro i zlato traže unaprijeđenog psa
// (osobine, oprema, vještine, poslastice), pa statsi stvarno odlučuju.
//  • addChallengeProps(world) — toranj, startni krugovi, bove (statično, dio svijeta Broda)
//  • Challenges              — mjerenje vremena, zvona, medalje, nagrade, savjeti
import * as THREE from 'three';
import { boxCollider } from './physics.js';
import { createHoop, makeNameTag, createBeacon } from './models.js';
import { CHALLENGES, MEDALS, graniceMedalja } from './content.js';
import { ZAREZ } from './jezik.js';

const MEDAL_COLORS = [0xcd7f32, 0xd7dde3, 0xffc83d];
const PAD_R = 2.2;
const GATE_R = { run: 2.7, swim: 3.4 };

function lam(color, opts = {}) {
  return new THREE.MeshLambertMaterial({ color, ...opts });
}

// drvene daske za stupove tornja (vesele boje, da djeca odmah vide "penji se")
function plankTexture(color) {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = color;
  c.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 16) {
    c.fillStyle = 'rgba(0,0,0,0.16)';
    c.fillRect(0, y, 64, 2);
    c.fillStyle = 'rgba(255,255,255,0.10)';
    c.fillRect(0, y + 2, 64, 2);
  }
  for (let i = 0; i < 14; i++) {
    c.fillStyle = 'rgba(60,35,15,0.12)';
    c.fillRect(Math.random() * 60, Math.random() * 128, 3, 6 + Math.random() * 8);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function makePad(color, label) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(PAD_R, 36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.04;
  g.add(disc);
  const ring = new THREE.Mesh(new THREE.RingGeometry(PAD_R - 0.18, PAD_R, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);
  const tag = makeNameTag(label, '#ffce7a');
  tag.position.y = 2.3;
  g.add(tag);
  g.userData = { disc, ring, tag };
  return g;
}

// Slavoluk na startu i cilju: dva stupa i natpis, vidi se izdaleka (START zeleno, CILJ šahovnica)
function bannerTexture(text, finish) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 128;
  const c = cv.getContext('2d');
  if (finish) {
    const sq = 32;
    for (let y = 0; y < 128; y += sq) for (let x = 0; x < 512; x += sq) {
      c.fillStyle = ((x + y) / sq) % 2 ? '#1d1d1d' : '#f4f4f4';
      c.fillRect(x, y, sq, sq);
    }
    c.fillStyle = 'rgba(20,20,20,0.78)';
    c.fillRect(96, 22, 320, 84);
  } else {
    c.fillStyle = '#2f9e57';
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = 'rgba(255,255,255,0.18)';
    c.fillRect(0, 0, 512, 10);
    c.fillRect(0, 118, 512, 10);
  }
  c.fillStyle = '#ffffff';
  c.font = '900 72px "Segoe UI", system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeArch(finish, width = 5.2) {
  const g = new THREE.Group();
  const postMat = lam(finish ? 0xf4f4f4 : 0x2f9e57);
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.6, 8), postMat);
    post.position.set((sx * width) / 2, 1.8, 0);
    post.castShadow = true;
    g.add(post);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: finish ? 0xffce3d : 0x8dff9a }));
    knob.position.set((sx * width) / 2, 3.7, 0);
    g.add(knob);
  }
  // natpis s obje strane (DoubleSide bi s leđa pisao zrcalno)
  const mat = new THREE.MeshBasicMaterial({ map: bannerTexture(finish ? '🏁 CILJ' : '▶ START', finish) });
  const geo = new THREE.PlaneGeometry(width, width / 4);
  for (const ry of [0, Math.PI]) {
    const banner = new THREE.Mesh(geo, mat);
    banner.position.set(0, 3.1, ry ? -0.01 : 0.01);
    banner.rotation.y = ry;
    g.add(banner);
  }
  return g;
}

// Strelice po stazi (na tlu ili na vodi): pokazuju kuda se ide od starta preko obruča/bova do cilja
function makeCourseArrows(world, pts, color) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.55);
  shape.lineTo(0.5, -0.1);
  shape.lineTo(0.22, -0.1);
  shape.lineTo(0, 0.18);
  shape.lineTo(-0.22, -0.1);
  shape.lineTo(-0.5, -0.1);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const arrows = [];
  let along = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    // vrh strelice je nakon rotateX na −Z, a rotation.y okreće +Z prema (sin, cos): zato + π
    const ang = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI;
    for (let d = 3; d < len - 2; d += 3.2) {
      const x = a.x + ((b.x - a.x) * d) / len;
      const z = a.z + ((b.z - a.z) * d) / len;
      const m = new THREE.Mesh(geo, mat.clone());
      const gy = world.groundHeight ? world.groundHeight(x, z) : 0;
      const wy = world.isWater?.(x, z) ? (world.waterSurfaceAt ? world.waterSurfaceAt(x, z) : 0) : -Infinity;
      m.position.set(x, Math.max(gy, wy) + 0.12, z);
      m.rotation.y = ang;
      m.scale.setScalar(1.3);
      m.renderOrder = 2;
      g.add(m);
      arrows.push({ m, along: along + d, seg: i });
    }
    along += len;
  }
  g.userData = { arrows, total: along };
  return g;
}

function makeBuoy(i) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.9, 12), lam(i % 2 ? 0xffffff : 0xe2482f));
  body.position.y = 0.2;
  g.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.47, 0.22, 12), lam(i % 2 ? 0xe2482f : 0xffffff));
  band.position.y = 0.38;
  g.add(band);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe38a }));
  top.position.y = 0.8;
  g.add(top);
  const tag = makeNameTag(`bova ${i + 1}`, '#6fc3ff');
  tag.position.y = 1.7;
  tag.scale.multiplyScalar(0.8);
  g.add(tag);
  g.userData = { top, tag };
  return g;
}

function makeBell(medal) {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.5, 8), lam(0x5a432c));
  post.position.y = 0.75;
  g.add(post);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.07), lam(0x5a432c));
  arm.position.set(0.3, 1.5, 0);
  g.add(arm);
  const pivot = new THREE.Group();
  pivot.position.set(0.55, 1.47, 0);
  g.add(pivot);
  const metal = new THREE.MeshStandardMaterial({ color: MEDAL_COLORS[medal], metalness: 0.75, roughness: 0.28, emissive: MEDAL_COLORS[medal], emissiveIntensity: 0.12 });
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.27, 0.36, 14, 1, true), metal);
  bell.position.y = -0.2;
  bell.material.side = THREE.DoubleSide;
  pivot.add(bell);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), metal);
  crown.position.y = -0.02;
  pivot.add(crown);
  const tag = makeNameTag(`${MEDALS[medal].icon} ${MEDALS[medal].name}`, '#ffce7a');
  tag.position.set(0.5, 2.25, 0);
  tag.scale.multiplyScalar(0.85);
  g.add(tag);
  g.userData = { pivot, tag, swing: 0 };
  return g;
}

// Statični dio: toranj, startni krugovi, bove. Dodaje se svijetu Broda (kao ulaz u katakombe).
export function addChallengeProps(world) {
  const root = new THREE.Group();
  root.name = 'izazovi';
  world.root.add(root);
  const props = { root, pads: {}, bells: [], buoys: [], hoops: [] };

  // ---- Toranj spretnosti
  const tw = CHALLENGES.skok;
  const colors = ['#f6c453', '#7cc47f', '#5fb2e8', '#f08a5d', '#b48be8'];
  tw.platforms.forEach((p, i) => {
    const tex = plankTexture(colors[i % colors.length]);
    tex.repeat.set(1, Math.max(1, p.h / 1.2));
    const col = new THREE.Mesh(new THREE.BoxGeometry(tw.size, p.h, tw.size), lam(0xffffff, { map: tex }));
    col.position.set(p.x, p.h / 2, p.z);
    col.castShadow = true;
    col.receiveShadow = true;
    root.add(col);
    const top = new THREE.Mesh(new THREE.BoxGeometry(tw.size + 0.16, 0.16, tw.size + 0.16), lam(0xfff3dc));
    top.position.set(p.x, p.h - 0.06, p.z);
    top.receiveShadow = true;
    root.add(top);
    world.colliders.push(boxCollider(p.x, p.z, tw.size, tw.size, 0, p.h, { top: true, kind: 'tower' }));
    if (p.medal != null) {
      const b = makeBell(p.medal);
      b.position.set(p.x - tw.size / 2 + 0.35, p.h, p.z - tw.size / 2 + 0.35);
      root.add(b);
      props.bells[p.medal] = b;
    }
  });
  const sign = makeNameTag('🤸 Toranj spretnosti', '#ffce7a');
  sign.position.set(tw.platforms[0].x - 0.3, 2.6, tw.platforms[0].z + 2.1);
  root.add(sign);

  // ---- startni i ciljni krugovi sa slavolukom i strelicama po stazi
  const gyAt = (x, z) => (world.groundHeight ? world.groundHeight(x, z) : 0);
  props.arches = {};
  props.routes = {};
  for (const ch of Object.values(CHALLENGES)) {
    if (!ch.start) continue;
    const route = [ch.start, ...ch.gates, ch.finish || ch.start];
    const pad = makePad(ch.kind === 'swim' ? 0x6fc3ff : 0x7ac77d, `${ch.icon} ${ch.name} · START`);
    pad.position.set(ch.start.x, gyAt(ch.start.x, ch.start.z), ch.start.z);
    root.add(pad);
    props.pads[ch.id] = pad;
    // slavoluk stoji na rubu kruga i gleda prema prvom obruču/bovi
    const first = ch.gates[0];
    const a1 = makeArch(false);
    a1.position.set(ch.start.x, gyAt(ch.start.x, ch.start.z), ch.start.z);
    a1.rotation.y = Math.atan2(first.x - ch.start.x, first.z - ch.start.z) + Math.PI / 2;
    root.add(a1);
    props.arches[ch.id] = a1;
    if (ch.finish) {
      const fin = makePad(0xffce3d, `🏁 ${ch.name} · CILJ`);
      fin.position.set(ch.finish.x, gyAt(ch.finish.x, ch.finish.z), ch.finish.z);
      root.add(fin);
      props.pads[`${ch.id}_cilj`] = fin;
      const last = ch.gates[ch.gates.length - 1];
      const a2 = makeArch(true);
      a2.position.set(ch.finish.x, gyAt(ch.finish.x, ch.finish.z), ch.finish.z);
      a2.rotation.y = Math.atan2(ch.finish.x - last.x, ch.finish.z - last.z) + Math.PI / 2;
      root.add(a2);
      props.arches[`${ch.id}_cilj`] = a2;
    }
    const arrows = makeCourseArrows(world, route, ch.kind === 'swim' ? 0x8fd8ff : 0xffe08a);
    arrows.visible = false;
    root.add(arrows);
    props.routes[ch.id] = arrows;
  }

  // ---- bove u Savi (uvijek su tu, ukras i putokaz)
  const sw = CHALLENGES.plivanje;
  const wy = world.waterSurfaceAt ? world.waterSurfaceAt(0, 0) : world.waterY || 0;
  sw.gates.forEach((p, i) => {
    const b = makeBuoy(i);
    b.position.set(p.x, wy - 0.15, p.z);
    b.userData.baseY = wy - 0.15;
    root.add(b);
    props.buoys.push(b);
  });

  // ---- obruči Brodske milje (vidljivi samo za vrijeme utrke)
  const rn = CHALLENGES.trk;
  rn.gates.forEach((p, i) => {
    const h = createHoop(i);
    h.position.set(p.x, 0, p.z);
    const nx = rn.gates[i + 1] || rn.finish || rn.start;
    h.rotation.y = Math.atan2(nx.x - p.x, nx.z - p.z);
    h.visible = false;
    root.add(h);
    props.hoops.push(h);
  });

  // ne kopaj rupe po startnim krugovima i ispod tornja
  world.noDig = world.noDig || [];
  const xs = tw.platforms.map((p) => p.x);
  const zs = tw.platforms.map((p) => p.z);
  world.noDig.push({ x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2, w: Math.max(...xs) - Math.min(...xs) + tw.size + 2, d: Math.max(...zs) - Math.min(...zs) + tw.size + 2 });
  for (const ch of Object.values(CHALLENGES)) {
    if (ch.start) world.noDig.push({ x: ch.start.x, z: ch.start.z, w: 5, d: 5 });
    if (ch.finish) world.noDig.push({ x: ch.finish.x, z: ch.finish.z, w: 5, d: 5 });
  }
  world.challengeProps = props;
  return props;
}

// brojevi na hrvatski način (decimalni zarez)
export function num(n, d = 1) {
  return Number(n).toFixed(d).replace('.', ZAREZ);
}

export function medalFor(ch, t, dogId) {
  let m = -1;
  graniceMedalja(ch, dogId).forEach((g, i) => {
    if (t <= g + 1e-6) m = i;
  });
  return m;
}

// koliko visok je zadnji skok do svakog zvona (razlika visina platformi)
export function towerRises() {
  const pl = CHALLENGES.skok.platforms;
  const out = [];
  pl.forEach((p, i) => {
    if (p.medal != null) out[p.medal] = p.h - (pl[i - 1]?.h || 0);
  });
  return out;
}

// najviši stepenik koji pas može dohvatiti (skok + korak), za savjete
export function jumpReach(jump, doubleJump = false) {
  const first = (6.6 * jump) ** 2 / 38;
  const second = doubleJump ? (6.0 * jump) ** 2 / 38 : 0;
  return first + second + 0.2; // korak je 0,32 m, ali pas na vrhu skoka stigne iskoristiti samo dio
}

export class Challenges {
  constructor(game) {
    this.game = game;
    this.props = game.worlds?.brod?.challengeProps || null;
    this.run = null; // { id, phase: 'armed' | 'running', t0, next }
    this.bellCd = [0, 0, 0];
    this.el = document.createElement('div');
    this.el.id = 'chTimer';
    this.el.className = 'hidden';
    (document.getElementById('hud') || document.body).appendChild(this.el);
    this.lastText = '';
    // svjetlosni stup na sljedećem cilju (obruč, bova ili ciljni krug)
    this.beacon = createBeacon(0x8dff9a);
    this.beacon.visible = false;
    this.props?.root.add(this.beacon);
  }

  dispose() {
    this.cancel(false);
    this.el.remove();
    this.beacon?.removeFromParent();
    for (const r of Object.values(this.props?.routes || {})) r.visible = false;
  }

  // sljedeća točka staze dok izazov traje (za njušku, minimapu i svjetlosni stup)
  nextPoint() {
    const run = this.run;
    if (!run) return null;
    const ch = CHALLENGES[run.id];
    if (run.phase === 'armed') return { ...ch.gates[0], label: ch.kind === 'swim' ? 'bova 1' : 'obruč 1' };
    if (run.next < ch.gates.length) return { ...ch.gates[run.next], label: `${ch.kind === 'swim' ? 'bova' : 'obruč'} ${run.next + 1}` };
    return { ...(ch.finish || ch.start), label: 'cilj', finish: true };
  }

  runTarget() {
    const p = this.nextPoint();
    return p && this.inBrod() ? { x: p.x, z: p.z, region: 'brod', label: p.label } : null;
  }

  // izazov koji treba nacrtati (staza): onaj koji traje ili onaj čiji je start blizu psa
  shownCourse() {
    if (this.run) return this.run.id;
    const g = this.game;
    if (!this.inBrod()) return null;
    let best = null;
    let bd = 30;
    for (const ch of Object.values(CHALLENGES)) {
      if (!ch.start) continue;
      const d = Math.hypot(ch.start.x - g.pos.x, ch.start.z - g.pos.z);
      if (d < bd) {
        bd = d;
        best = ch.id;
      }
    }
    // i kad igrač prati quest tog izazova
    if (!best) {
      const q = g.progress?.selectedQuest || '';
      const m = /^izazov_(trk|plivanje)$/.exec(q);
      if (m && g.progress.quests?.[q]?.status === 'active') best = m[1] === 'trk' ? 'trk' : 'plivanje';
    }
    return best;
  }

  // točke staze za minimapu: S, 1, 2, 3, 🏁
  minimapCourse() {
    const id = this.shownCourse();
    if (!id) return null;
    const ch = CHALLENGES[id];
    const run = this.run && this.run.id === id ? this.run : null;
    const next = run ? (run.phase === 'armed' ? 0 : run.next) : -1;
    const pts = [{ x: ch.start.x, z: ch.start.z, label: '▶', kind: 'start' }];
    ch.gates.forEach((p, i) => pts.push({ x: p.x, z: p.z, label: String(i + 1), kind: 'gate', done: run && i < next, next: i === next }));
    const fin = ch.finish || ch.start;
    pts.push({ x: fin.x, z: fin.z, label: '🏁', kind: 'finish', next: run && next >= ch.gates.length });
    return { swim: ch.kind === 'swim', pts };
  }

  rec(id) {
    const p = this.game.progress;
    p.challenges = p.challenges || {};
    return (p.challenges[id] = p.challenges[id] || { best: null, medal: -1, tries: 0 });
  }

  granice(ch) {
    return graniceMedalja(ch, this.game.dogId);
  }

  /** Najbolje vrijeme od prije vrijedi i kad se granice promijene: medalja koju pas po njima ima stigne sama. */
  uskladi() {
    this.uskladeno = true;
    for (const ch of Object.values(CHALLENGES)) {
      const best = ch.times && this.game.progress.challenges?.[ch.id]?.best;
      if (!best) continue;
      const m = medalFor(ch, best, this.game.dogId);
      if (m > (this.rec(ch.id).medal ?? -1)) this.award(ch.id, m, best);
    }
  }

  inBrod() {
    return this.game.region === 'brod';
  }

  // ---------------------------------------------------------------- radnje (E)
  interactions() {
    const g = this.game;
    if (!this.inBrod() || !this.props || g.traveling) return null;
    const out = [];
    for (const ch of Object.values(CHALLENGES)) {
      if (!ch.start) continue;
      const d = Math.hypot(ch.start.x - g.pos.x, ch.start.z - g.pos.z);
      if (d > PAD_R) continue;
      if (this.run && this.run.id === ch.id && this.run.phase === 'armed') continue;
      out.push({ d: d - 0.6, prompt: `kreni · ${ch.icon} ${ch.name}`, run: () => this.arm(ch.id) });
    }
    return out;
  }

  arm(id) {
    const g = this.game;
    const ch = CHALLENGES[id];
    if (g.mounted) {
      g.ui.toast({ icon: '🐴', title: 'Bez jahanja', text: 'Ovo je izazov za šape. Siđi s konja.' });
      return;
    }
    if (g.zabava?.run || g.igrice?.run || g.training || g.activity) {
      g.ui.toast({ icon: ch.icon, title: ch.name, text: 'Prvo završi igru koju već igraš.' });
      return;
    }
    this.cancel(false);
    this.run = { id, phase: 'armed', t0: 0, next: 0 };
    this.showGates(id);
    g.audio?.ui?.();
    const best = this.rec(id).best;
    g.ui.toast({
      icon: ch.icon,
      title: `${ch.name}: {spreman|spremna} si!`,
      text: `Vrijeme kreće čim izađeš iz kruga. Prati strelice i svjetlosni stup${ch.finish ? ', a završavaš u krugu 🏁 CILJ' : ', pa natrag u startni krug'}. ${MEDALS.map((m, i) => `${m.icon} ${num(this.granice(ch)[i], this.granice(ch)[i] % 1 ? 1 : 0)} s`).join(' · ')}${best ? ` · tvoje najbolje ${num(best, 1)} s` : ''}`,
    });
  }

  // za quest korak „iz_<izazov>_<medalja>”: kratko objašnjenje kako se izazov pokreće
  startHint(flag) {
    const m = /^iz_([a-z]+)_([a-z]+)$/.exec(flag || '');
    const ch = m && CHALLENGES[m[1]];
    if (!ch || !ch.start || !ch.gates) return '';
    const mi = MEDALS.findIndex((x) => x.id === m[2]);
    const need = mi >= 0 && ch.times ? ` Za ${MEDALS[mi].icon} treba ti ispod ${num(this.granice(ch)[mi], this.granice(ch)[mi] % 1 ? 1 : 0)} s.` : '';
    const what = ch.kind === 'swim' ? 'bove' : 'obruča';
    const armed = this.run?.id === ch.id;
    return `${armed ? 'Izazov je spreman: izađi iz kruga i trči.' : `Stani u krug i pritisni ${this.game.isTouch?.() ? 'gumb 🐾' : 'E'} (kreni).`} Vrijeme kreće kad izađeš iz kruga, prođi kroz ${ch.gates.length} ${what} do 🏁 CILJA.${need}`;
  }

  // pas trči stazu, a izazov nije pokrenut: podsjeti ga na E na startu
  checkUnarmed() {
    const g = this.game;
    if (this.run || !this.inBrod() || g.traveling || g.mounted || (this.unarmedAt || 0) > g.time) return;
    for (const ch of Object.values(CHALLENGES)) {
      if (!ch.start || !ch.gates?.length) continue;
      const gt = ch.gates[0];
      if (Math.hypot(gt.x - g.pos.x, gt.z - g.pos.z) > GATE_R[ch.kind]) continue;
      this.unarmedAt = g.time + 40;
      g.ui.toast({ icon: '⏱️', title: `${ch.name}: vrijeme ne teče`, text: `Izazov nije pokrenut. Vrati se u krug ▶ START i pritisni ${g.isTouch?.() ? 'gumb 🐾' : 'E'} (kreni), pa tek onda trči.`, ms: 6500 });
      return;
    }
  }

  cancel(msg = true, text = 'Vrati se u startni krug kad budeš {spreman|spremna}.') {
    if (!this.run) return;
    const ch = CHALLENGES[this.run.id];
    this.run = null;
    this.showGates(null);
    this.el.classList.add('hidden');
    this.lastText = '';
    if (msg) this.game.ui.toast({ icon: '⏱️', title: `${ch.name}: prekinuto`, text });
  }

  showGates(id) {
    if (!this.props) return;
    for (const h of this.props.hoops) h.visible = id === 'trk';
  }

  // ---------------------------------------------------------------- petlja
  update(dt) {
    const g = this.game;
    if (!this.props) return;
    if (!this.uskladeno && this.inBrod() && g.started && !g.traveling) this.uskladi();
    const t = g.time;
    // animacija (samo kad je pas u Brodu)
    if (this.inBrod()) {
      for (const [id, pad] of Object.entries(this.props.pads)) {
        const active = this.run && (id === this.run.id || id === `${this.run.id}_cilj`);
        pad.userData.disc.material.opacity = (active ? 0.34 : 0.18) + Math.sin(t * 2.4) * 0.06;
        pad.userData.ring.scale.setScalar(1 + Math.sin(t * 2.4) * 0.03);
      }
      this.props.buoys.forEach((b, i) => {
        b.rotation.z = Math.sin(t * 1.3 + i) * 0.08;
        b.position.y = b.userData.baseY + Math.sin(t * 1.7 + i * 1.3) * 0.06;
        const next = this.run?.id === 'plivanje' && this.run.phase === 'running' && this.run.next === i;
        b.userData.top.scale.setScalar(next ? 1.6 + Math.sin(t * 6) * 0.3 : 1);
      });
      this.props.hoops.forEach((h, i) => {
        const r = h.userData.ring;
        const next = this.run?.id === 'trk' && this.run.next === i;
        h.visible = this.run?.id === 'trk' && i >= this.run.next;
        r.rotation.z += dt * (next ? 2.4 : 0.4);
        r.material.transparent = !next;
        r.material.opacity = next ? 1 : 0.35;
      });
      this.props.bells.forEach((b) => {
        if (!b) return;
        const u = b.userData;
        u.swing = Math.max(0, u.swing - dt * 0.8);
        u.pivot.rotation.z = Math.sin(t * 14) * 0.5 * u.swing;
      });
      this.checkBells();
      this.trackTowerJump();
    }
    this.updateCourse(dt, t);
    if (this.run && g.stanka) this.run.t0 += dt; // otvoren je prozor ili razgovor: vrijeme čeka
    else this.updateRun();
    this.checkUnarmed();
  }

  updateCourse(dt, t) {
    const shown = this.inBrod() ? this.shownCourse() : null;
    for (const [id, grp] of Object.entries(this.props.routes || {})) {
      grp.visible = id === shown;
      if (!grp.visible) continue;
      // val svjetla putuje po strelicama od starta prema cilju
      const { arrows, total } = grp.userData;
      const wave = (t * 14) % (total + 10);
      const run = this.run?.id === id ? this.run : null;
      const doneSeg = run ? (run.phase === 'armed' ? 0 : run.next) : 0;
      for (const a of arrows) {
        const k = Math.max(0, 1 - Math.abs(a.along - wave) / 6);
        a.m.material.opacity = (run && a.seg < doneSeg ? 0.18 : 0.5) + k * 0.5;
        a.m.scale.setScalar(1.3 + k * 0.35);
      }
    }
    for (const [id, arch] of Object.entries(this.props.arches || {})) {
      const base = id.replace(/_cilj$/, '');
      arch.children.forEach((c) => {
        if (c.geometry?.type === 'SphereGeometry') c.scale.setScalar(base === shown ? 1 + Math.sin(t * 5) * 0.25 : 1);
      });
    }
    const p = this.nextPoint();
    this.beacon.visible = !!p && this.inBrod();
    if (this.beacon.visible) {
      const ch = CHALLENGES[this.run.id];
      const w = this.game.world;
      const water = ch.kind === 'swim' && !p.finish;
      const y = water ? (w.waterSurfaceAt ? w.waterSurfaceAt(p.x, p.z) : 0) : w.groundHeight(p.x, p.z);
      this.beacon.position.set(p.x, y, p.z);
      this.beacon.userData.update?.(dt, t);
    }
  }

  checkBells() {
    const g = this.game;
    if (!g.grounded || g.swimming) return;
    const tw = CHALLENGES.skok;
    const half = tw.size / 2 + 0.25;
    for (const p of tw.platforms) {
      if (p.medal == null) continue;
      if (Math.abs(g.pos.y - p.h) > 0.2) continue;
      if (Math.abs(g.pos.x - p.x) > half || Math.abs(g.pos.z - p.z) > half) continue;
      if (this.bellCd[p.medal] > g.time) continue;
      this.bellCd[p.medal] = g.time + 4;
      this.ringBell(p.medal);
    }
  }

  // pas je skočio prema višoj platformi i nije stigao: reci mu koliko fali i što pomaže
  trackTowerJump() {
    const g = this.game;
    if (!g.grounded) {
      if (!this.air) this.air = { max: g.pos.y };
      this.air.max = Math.max(this.air.max, g.pos.y);
      return;
    }
    const a = this.air;
    this.air = null;
    if (!a || a.max < g.pos.y + 0.6) return;
    const tw = CHALLENGES.skok;
    const pl = tw.platforms;
    const half = tw.size / 2;
    const i = pl.findIndex((p) => Math.abs(g.pos.y - p.h) < 0.15 && Math.abs(g.pos.x - p.x) < half + 0.3 && Math.abs(g.pos.z - p.z) < half + 0.3);
    const next = pl[i + 1];
    if (i < 0 || !next || next.medal == null) return;
    if (Math.max(Math.abs(g.pos.x - next.x), Math.abs(g.pos.z - next.z)) > half + 1.3) return;
    if ((this.rec('skok').medal ?? -1) >= next.medal) return;
    if ((this.towerHintAt || 0) > g.time) return;
    this.towerHintAt = g.time + 12;
    const need = next.h - pl[i].h;
    const st = g.getStats();
    g.ui.toast({
      icon: '🤸',
      title: `Previsoko za sada (${num(need, 2)} m)`,
      text: `Skočiš oko ${num(jumpReach(st.jump, st.flags.has('doublejump')), 2)} m uvis. ${CHALLENGES.skok.help}`,
    });
  }

  ringBell(medal) {
    const g = this.game;
    const b = this.props.bells[medal];
    if (b) b.userData.swing = 1;
    const base = [660, 880, 1046][medal];
    g.audio?.tone?.(base, 1.1, 'sine', 0.22);
    g.audio?.tone?.(base * 1.5, 0.9, 'sine', 0.1, 0.02);
    if (b) {
      const wp = new THREE.Vector3();
      b.userData.pivot.getWorldPosition(wp);
      g.effects.burst(wp, MEDAL_COLORS[medal], 20, 3);
    }
    const r = this.rec('skok');
    r.tries = (r.tries || 0) + 1;
    this.award('skok', medal, null);
  }

  updateRun() {
    const g = this.game;
    const run = this.run;
    if (!run) return;
    const ch = CHALLENGES[run.id];
    if (!this.inBrod() || g.traveling) {
      this.cancel(false);
      return;
    }
    if (g.mounted) {
      this.cancel(true, 'Na konju ne vrijedi. Ovo je izazov za šape.');
      return;
    }
    const dStart = Math.hypot(ch.start.x - g.pos.x, ch.start.z - g.pos.z);
    if (run.phase === 'armed') {
      if (dStart > PAD_R) {
        run.phase = 'running';
        run.t0 = g.time;
        run.next = 0;
        g.audio?.tone?.(988, 0.25, 'square', 0.12);
      }
      this.drawTimer(ch, 0, run);
      return;
    }
    const el = g.time - run.t0;
    if (el > ch.maxTime) {
      this.rec(run.id).tries++;
      this.cancel(true, `Prošlo je ${ch.maxTime} s. ${ch.help}`);
      return;
    }
    if (run.next < ch.gates.length) {
      const gt = ch.gates[run.next];
      if (Math.hypot(gt.x - g.pos.x, gt.z - g.pos.z) < GATE_R[ch.kind]) {
        run.next++;
        g.audio?.pickup?.();
        g.effects.burst(new THREE.Vector3(gt.x, ch.kind === 'swim' ? 0.4 : 1.8, gt.z), 0x7ac77d, 16, 3.5);
      }
    } else {
      const fin = ch.finish || ch.start;
      if (Math.hypot(fin.x - g.pos.x, fin.z - g.pos.z) < PAD_R && !g.swimming) {
        this.finish(ch, el);
        return;
      }
    }
    this.drawTimer(ch, el, run);
  }

  drawTimer(ch, el, run) {
    const n = ch.gates.length;
    const what = ch.kind === 'swim' ? 'bova' : 'obruč';
    const stage = run.phase === 'armed'
      ? 'izađi iz kruga za start'
      : run.next < n ? `${what} ${run.next + 1}/${n}` : ch.finish ? '🏁 u ciljni krug' : '🏁 natrag u krug';
    let cls = 'gold';
    if (el > this.granice(ch)[2]) cls = 'silver';
    if (el > this.granice(ch)[1]) cls = 'bronze';
    if (el > this.granice(ch)[0]) cls = 'late';
    const html = `<b>${ch.icon} ${ch.name}</b><span class="chTime ${cls}">${num(el, 1)} s</span><span>${stage}</span><small>${MEDALS.map((m, i) => `${m.icon} ${num(this.granice(ch)[i], this.granice(ch)[i] % 1 ? 1 : 0)}`).join('  ')}</small>`;
    if (html !== this.lastText) {
      this.el.innerHTML = html;
      this.lastText = html;
    }
    this.el.classList.remove('hidden');
  }

  finish(ch, t) {
    const g = this.game;
    this.run = null;
    this.unarmedAt = g.time + 40; // natrag na start se ide istom stazom, tada ne podsjećaj
    this.showGates(null);
    this.lastText = '';
    setTimeout(() => !this.run && this.el.classList.add('hidden'), 2500);
    const r = this.rec(ch.id);
    r.tries = (r.tries || 0) + 1;
    const newBest = r.best == null || t < r.best;
    if (newBest) r.best = Math.round(t * 100) / 100;
    const medal = medalFor(ch, t, g.dogId);
    g.effects.confetti?.(new THREE.Vector3(g.pos.x, 1.4, g.pos.z));
    if (medal < 0) {
      const miss = t - this.granice(ch)[0];
      g.audio?.error?.();
      g.ui.toast({ icon: '⏱️', title: `${ch.name}: ${num(t, 1)} s`, text: `Do bronce fali ${num(miss, 1)} s. ${this.statLine(ch)} ${ch.help}` });
      g.saveSoon();
      return;
    }
    this.award(ch.id, medal, t, newBest);
  }

  statLine(ch) {
    const s = this.game.getStats();
    if (ch.stat === 'jump') return `Sada imaš: skok ${num(s.jump, 2)}× (skočiš oko ${num(jumpReach(s.jump, s.flags.has('doublejump')), 2)} m uvis).`;
    return `Sada imaš: ${ch.statName} ${num(s[ch.stat], 2)}×.`;
  }

  // medalja (i sve niže): zastavice za questove, nagrade samo za nove razine
  award(id, medal, t, newBest = false) {
    const g = this.game;
    const ch = CHALLENGES[id];
    const r = this.rec(id);
    const prev = r.medal ?? -1;
    for (let m = 0; m <= medal; m++) g.setFlag(`iz_${id}_${MEDALS[m].id}`);
    let bones = 0;
    let xp = 0;
    let sp = 0;
    for (let m = prev + 1; m <= medal; m++) {
      const rw = ch.rewards[m];
      bones += rw.bones || 0;
      xp += rw.xp || 0;
      sp += rw.skillPoint || 0;
    }
    const st = g.getStats();
    bones = Math.round(bones * st.bones);
    xp = Math.round(xp * st.xp);
    if (medal > prev) r.medal = medal;
    if (bones) g.progress.bones = (g.progress.bones || 0) + bones;
    if (xp) g.addXp(xp);
    if (sp) g.progress.skillPoints = (g.progress.skillPoints || 0) + sp;
    const M = MEDALS[medal];
    const timeText = t != null ? `${num(t, 1)} s · ` : '';
    if (medal > prev) {
      g.oprema?.nagradi('medalja', { min: medal === 2 ? 'rare' : null });
      g.audio?.success?.();
      g.ui.toast({
        icon: M.icon,
        title: `${ch.name}: ${M.name}!`,
        text: `${timeText}+${bones} 🦴 · +${xp} XP${sp ? ` · +${sp} bod vještine` : ''}${medal < 2 ? ` · Sljedeće: ${MEDALS[medal + 1].icon} ${ch.times ? `${num(this.granice(ch)[medal + 1], this.granice(ch)[medal + 1] % 1 ? 1 : 0)} s` : 'više zvono'}` : ''}`,
        kind: 'quest',
      });
      g.ui.addChat({ sys: true, text: `${M.icon} ${g.playerName}: ${ch.name} · ${M.name}${t != null ? ` (${num(t, 1)} s)` : ''}` });
    } else if (t != null) {
      g.ui.toast({ icon: M.icon, title: `${ch.name}: ${num(t, 1)} s`, text: newBest ? `Novi osobni rekord! Medalja: ${M.name}.` : `Medalja: ${M.name}. Najbolje: ${num(r.best, 1)} s.` });
    } else {
      g.ui.toast({ icon: '🔔', title: `Zvono: ${M.name}`, text: medal < 2 ? 'Ima još više zvono…' : 'Vrh tornja! Bolje od ovoga ne ide.' });
    }
    if (medal === 2) g.unlock(`izazov_${id}`);
    const all = Object.keys(CHALLENGES).every((k) => (this.rec(k).medal ?? -1) >= 1);
    if (all) g.unlock('trojac');
    g.updateHud(true);
    g.saveSoon();
  }

  // ---------------------------------------------------------------- Ana: pregled izazova
  boardLines() {
    const s = this.game.getStats();
    const lines = ['Evo tvojih rezultata. Bronca je za svakog upornog psa, zlato samo za pravog sportaša.'];
    for (const ch of Object.values(CHALLENGES)) {
      const r = this.rec(ch.id);
      const got = r.medal >= 0 ? `${MEDALS[r.medal].icon} ${MEDALS[r.medal].name}` : 'još bez medalje';
      const best = r.best != null ? `, najbolje ${num(r.best, 1)} s` : '';
      const goal = ch.times ? MEDALS.map((m, i) => `${m.icon} ${num(this.granice(ch)[i], this.granice(ch)[i] % 1 ? 1 : 0)} s`).join(' · ') : `zadnji skok do zvona ${towerRises().map((r, i) => `${MEDALS[i].icon} ${num(r, 2)} m`).join(' · ')}`;
      const stat = ch.stat === 'jump' ? `skok ${num(s.jump, 2)}×, skočiš oko ${num(jumpReach(s.jump, s.flags.has('doublejump')), 2)} m uvis` : `${ch.statName} ${num(s[ch.stat], 2)}×`;
      lines.push(`${ch.icon} ${ch.name}: ${got}${best}. Cilj: ${goal}. Sada imaš: ${stat}.`);
    }
    const weakest = Object.values(CHALLENGES).find((ch) => this.rec(ch.id).medal < 0) || Object.values(CHALLENGES).find((ch) => this.rec(ch.id).medal < 2);
    if (weakest) lines.push(`Savjet za ${weakest.name}: ${weakest.help}`);
    return lines;
  }

  trackerItem() {
    const run = this.run;
    if (!run) return null;
    const ch = CHALLENGES[run.id];
    const n = ch.gates.length;
    const el = run.phase === 'running' ? this.game.time - run.t0 : 0;
    return { title: `${ch.icon} ${ch.name}`, step: run.phase === 'armed' ? 'izađi iz kruga za start' : `${Math.min(run.next, n)}/${n} · ${num(el, 0)} s`, progress: run.next / (n + 1) };
  }
}
