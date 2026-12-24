// Pas-golf na Ranču Ramarin: pas njuškom gura lopticu prema rupi.
// Četiri staze s rubovima i preprekama; što manje guranja, to bolja nagrada.
import * as THREE from 'three';
import { udioZaDanas, rastSRazinom, napomenaUdjela } from './nagrade.js';

// Staze u lokalnim koordinatama: u = poprijeko (-1.2..1.2), v = uzduž (0..10)
export const GOLF_HOLES = [
  { name: 'Ravna staza', par: 2, tee: [0, 1], hole: [0, 8.8], blocks: [] },
  { name: 'Kamen u sredini', par: 3, tee: [0, 1], hole: [0.3, 8.8], blocks: [[0, 5, 0.8, 0.6]] },
  { name: 'Cik-cak', par: 3, tee: [0.5, 1], hole: [-0.5, 8.8], blocks: [[-0.6, 3.6, 1.2, 0.45], [0.6, 6.4, 1.2, 0.45]] },
  { name: 'Uska vrata', par: 3, tee: [-0.6, 1], hole: [0.6, 8.8], blocks: [[-0.78, 5, 0.85, 0.5], [0.78, 5, 0.85, 0.5]] },
];
const LANE_W = 2.4;
const LANE_L = 10;
const BALL_R = 0.13;
const HOLE_R = 0.22;

/** Gradi stazu u svijetu i vraća podatke o rupama u svjetskim koordinatama. */
export function buildGolfCourse(root, { x0 = 27, z0 = -9.5, spacing = 3.6 } = {}) {
  const green = new THREE.MeshLambertMaterial({ color: 0x4f9a4c });
  const greenDark = new THREE.MeshLambertMaterial({ color: 0x3f8a3f });
  const edge = new THREE.MeshLambertMaterial({ color: 0xe9dfc8 });
  const block = new THREE.MeshLambertMaterial({ color: 0xb4744a });
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x141210 });
  const pole = new THREE.MeshLambertMaterial({ color: 0xf2f2f2 });
  const flagColors = [0xd94f3d, 0xf2b33d, 0x3f8fd9, 0x9b6bd9];
  const holes = [];
  GOLF_HOLES.forEach((h, i) => {
    const cx = x0 + i * spacing;
    // staza ide od z0 prema -z (v raste prema jugu karte)
    const toWorld = (u, v) => ({ x: cx + u, z: z0 - v });
    const g = new THREE.Group();
    const turf = new THREE.Mesh(new THREE.BoxGeometry(LANE_W, 0.06, LANE_L), i % 2 ? greenDark : green);
    turf.position.set(cx, 0.1, z0 - LANE_L / 2);
    turf.receiveShadow = true;
    g.add(turf);
    // rubovi (niski, pas ih prekorači; loptica se odbija)
    for (const [w, d, x, z] of [
      [0.14, LANE_L + 0.28, cx - LANE_W / 2 - 0.07, z0 - LANE_L / 2],
      [0.14, LANE_L + 0.28, cx + LANE_W / 2 + 0.07, z0 - LANE_L / 2],
      [LANE_W, 0.14, cx, z0 + 0.07],
      [LANE_W, 0.14, cx, z0 - LANE_L - 0.07],
    ]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), edge);
      b.position.set(x, 0.17, z);
      b.castShadow = true;
      g.add(b);
    }
    for (const [u, v, bw, bd] of h.blocks) {
      const p = toWorld(u, v);
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.26, bd), block);
      b.position.set(p.x, 0.25, p.z);
      b.castShadow = true;
      g.add(b);
    }
    const hp = toWorld(h.hole[0], h.hole[1]);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(HOLE_R, 18), holeMat);
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(hp.x, 0.135, hp.z);
    g.add(hole);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), pole);
    p.position.set(hp.x, 0.85, hp.z);
    g.add(p);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.34), new THREE.MeshLambertMaterial({ color: flagColors[i], side: THREE.DoubleSide }));
    cloth.position.set(hp.x + 0.29, 1.43, hp.z);
    g.add(cloth);
    // podloga za početak (tee) s brojem rupe
    const tp = toWorld(h.tee[0], h.tee[1]);
    const tee = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16), new THREE.MeshLambertMaterial({ color: 0xf4ecd2 }));
    tee.rotation.x = -Math.PI / 2;
    tee.position.set(tp.x, 0.136, tp.z);
    g.add(tee);
    root.add(g);
    holes.push({ ...h, index: i, cx, z0, toWorld, holeW: hp, teeW: tp, cloth });
  });
  // tabla
  const board = new THREE.Group();
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#2f5d34';
  c.fillRect(0, 0, 256, 128);
  c.fillStyle = '#fff6dc';
  c.font = 'bold 40px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText('PAS-GOLF', 128, 52);
  c.font = '22px system-ui, sans-serif';
  c.fillText('gurni lopticu njuškom', 128, 92, 240);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshLambertMaterial({ map: tex }));
  sign.position.set(0, 1.6, 0);
  board.add(sign);
  for (const sx of [-1.05, 1.05]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.6, 0.1), new THREE.MeshLambertMaterial({ color: 0x5b4430 }));
    leg.position.set(sx, 0.8, -0.03);
    board.add(leg);
  }
  board.position.set(x0 - 2.6, 0, z0 + 0.6);
  board.rotation.y = 0;
  root.add(board);
  return { holes, start: { x: x0 - 1.4, z: z0 + 1.2 }, center: { x: x0 + spacing * 1.5, z: z0 - LANE_L / 2 } };
}

/** Logika igre; game daje poziciju psa, toast, nagrade. */
export class GolfGame {
  constructor(game) {
    this.game = game;
    this.active = null;
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 14, 10), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x222222 }));
    this.ball.castShadow = true;
    this.ball.visible = false;
    game.scene.add(this.ball);
    this.cooldownUntil = 0;
  }

  get course() {
    return this.game.region === 'ramarin' ? this.game.world.golf : null;
  }

  interactions() {
    const course = this.course;
    if (!course) return null;
    const g = this.game;
    const d = Math.hypot(course.start.x - g.pos.x, course.start.z - g.pos.z);
    if (!this.active) {
      if (d > 3.2) return null;
      return { d, prompt: 'igraj pas-golf · 4 rupe', run: () => this.start() };
    }
    // loptica zapela: vrati je na početak staze (+1 udarac)
    const b = this.active.ball;
    const hole = course.holes[this.active.hole];
    const bw = hole.toWorld(b.u, b.v);
    const bd = Math.hypot(bw.x - g.pos.x, bw.z - g.pos.z);
    if (bd < 1.6 && Math.hypot(b.vu, b.vv) < 0.05 && this.active.strokes > 0) {
      return { d: bd + 0.5, prompt: 'vrati lopticu na početak (+1)', run: () => this.resetBall(true) };
    }
    if (d < 3.2) return { d, prompt: 'prekini pas-golf', run: () => this.stop('Pas-golf je prekinut.') };
    return null;
  }

  start() {
    const g = this.game;
    if (Date.now() < this.cooldownUntil) {
      g.ui.toast({ icon: '⛳', title: 'Malo odmora', text: `Staza je spremna za ${Math.ceil((this.cooldownUntil - Date.now()) / 1000)} s.` });
      return;
    }
    if (g.activity || g.igrice?.run || g.zabava?.run) {
      g.ui.toast({ icon: '⛳', title: 'Prvo završi igru', text: 'Već igraš drugu igru.' });
      return;
    }
    this.active = { hole: 0, strokes: 0, card: [], lastHit: -1, ball: null };
    this.resetBall(false);
    g.audio.success();
    g.ui.toast({ icon: '⛳', title: 'Pas-golf počinje!', text: 'Trči u lopticu i gurni je prema rupi. Brži zalet = jači udarac.' });
    g.updateTracker();
  }

  stop(text) {
    this.active = null;
    this.ball.visible = false;
    if (this.beacon) this.beacon.visible = false;
    if (text) this.game.ui.toast({ icon: '⛳', title: 'Pas-golf', text });
    this.game.updateTracker();
  }

  resetBall(penalty) {
    const a = this.active;
    const h = this.course.holes[a.hole];
    a.ball = { u: h.tee[0], v: h.tee[1], vu: 0, vv: 0 };
    if (penalty) a.strokes++;
    this.ball.visible = true;
    this.place();
    this.game.updateTracker();
  }

  place() {
    const a = this.active;
    const h = this.course.holes[a.hole];
    const w = h.toWorld(a.ball.u, a.ball.v);
    this.ball.position.set(w.x, 0.13 + BALL_R, w.z);
  }

  trackerItem() {
    const a = this.active;
    if (!a || !this.course) return null;
    const h = this.course.holes[a.hole];
    return { title: '⛳ Pas-golf', step: `Rupa ${a.hole + 1}/4 · ${h.name} · udarci ${a.strokes} (par ${h.par})`, progress: a.hole / 4 };
  }

  update(dt) {
    const a = this.active;
    if (!a) return;
    const g = this.game;
    const course = this.course;
    if (!course) {
      this.stop('Pas-golf je prekinut jer si {otišao|otišla} s ranča.');
      return;
    }
    if (Math.hypot(course.center.x - g.pos.x, course.center.z - g.pos.z) > 28) {
      this.stop('{Otišao|Otišla} si predaleko od staze.');
      return;
    }
    const h = course.holes[a.hole];
    const b = a.ball;
    // pas u lokalnim koordinatama staze
    const du = g.pos.x - h.cx;
    const dv = h.z0 - g.pos.z;
    const size = g.dogSize ? g.dogSize() : 1;
    const dogR = 0.34 * size;
    // njuška je malo ispred psa
    const nu = du + Math.sin(g.ry) * 0.45 * size;
    const nv = dv - Math.cos(g.ry) * 0.45 * size;
    const vx = g.vel.x;
    const vz = g.vel.z;
    const spd = Math.hypot(vx, vz);
    for (const [pu, pv, r] of [[du, dv, dogR], [nu, nv, 0.16 * size]]) {
      const ou = b.u - pu;
      const ov = b.v - pv;
      const dist = Math.hypot(ou, ov);
      if (dist < r + BALL_R && spd > 0.4) {
        // smjer guranja: od psa prema loptici, malo prema smjeru trčanja
        const mu = vx / spd;
        const mv = -vz / spd;
        let pu2 = ou / (dist || 1) + mu * 0.6;
        let pv2 = ov / (dist || 1) + mv * 0.6;
        const pl = Math.hypot(pu2, pv2) || 1;
        pu2 /= pl;
        pv2 /= pl;
        const power = Math.min(7.5, 1.4 + spd * 0.85);
        if (Math.hypot(b.vu, b.vv) < power * 0.8) {
          b.vu = pu2 * power;
          b.vv = pv2 * power;
          if (g.time - a.lastHit > 0.6) {
            a.strokes++;
            g.audio.ui();
            g.updateTracker();
          }
          a.lastHit = g.time;
        }
        // izgura lopticu iz psa
        b.u = pu + (ou / (dist || 1)) * (r + BALL_R + 0.01);
        b.v = pv + (ov / (dist || 1)) * (r + BALL_R + 0.01);
        break;
      }
    }
    // kretanje loptice uz trenje, odbijanje od rubova i prepreka
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      const sdt = dt / steps;
      b.u += b.vu * sdt;
      b.v += b.vv * sdt;
      const lim = LANE_W / 2 - BALL_R;
      if (b.u < -lim) { b.u = -lim; b.vu = Math.abs(b.vu) * 0.72; }
      if (b.u > lim) { b.u = lim; b.vu = -Math.abs(b.vu) * 0.72; }
      if (b.v < BALL_R) { b.v = BALL_R; b.vv = Math.abs(b.vv) * 0.72; }
      if (b.v > LANE_L - BALL_R) { b.v = LANE_L - BALL_R; b.vv = -Math.abs(b.vv) * 0.72; }
      for (const [bu, bv, bw, bd] of h.blocks) {
        const hw = bw / 2 + BALL_R;
        const hd = bd / 2 + BALL_R;
        const ou = b.u - bu;
        const ov = b.v - bv;
        if (Math.abs(ou) < hw && Math.abs(ov) < hd) {
          const px = hw - Math.abs(ou);
          const pz = hd - Math.abs(ov);
          if (px < pz) { b.u = bu + Math.sign(ou || 1) * hw; b.vu = Math.sign(ou || 1) * Math.abs(b.vu) * 0.7; }
          else { b.v = bv + Math.sign(ov || 1) * hd; b.vv = Math.sign(ov || 1) * Math.abs(b.vv) * 0.7; }
        }
      }
      const f = Math.exp(-1.35 * sdt);
      b.vu *= f;
      b.vv *= f;
      if (Math.hypot(b.vu, b.vv) < 0.04) { b.vu = 0; b.vv = 0; }
      // rupa: spora loptica upada, prebrza preskoči rub
      const hd2 = Math.hypot(b.u - h.hole[0], b.v - h.hole[1]);
      if (hd2 < HOLE_R) {
        if (Math.hypot(b.vu, b.vv) < 4.2) {
          this.sink();
          return;
        }
        b.vu *= 0.8;
        b.vv *= 0.8;
      } else if (hd2 < HOLE_R * 2.2 && Math.hypot(b.vu, b.vv) < 1.2) {
        // blagi nagib prema rupi
        b.vu += ((h.hole[0] - b.u) / hd2) * 0.9 * sdt;
        b.vv += ((h.hole[1] - b.v) / hd2) * 0.9 * sdt;
      }
    }
    this.place();
    this.ball.rotation.x += b.vv * dt * 4;
    this.ball.rotation.z -= b.vu * dt * 4;
    h.cloth.rotation.y = Math.sin(g.time * 3) * 0.3;
  }

  sink() {
    const g = this.game;
    const a = this.active;
    const h = this.course.holes[a.hole];
    const strokes = Math.max(1, a.strokes);
    a.card.push(strokes);
    const diff = strokes - h.par;
    const label = strokes === 1 ? 'Rupa iz prve! 🏆' : diff <= -1 ? 'Birdie! 🐦' : diff === 0 ? 'Par 👍' : `+${diff} preko para`;
    g.effects.confetti(new THREE.Vector3(this.ball.position.x, 0.6, this.ball.position.z));
    g.audio.pickup();
    g.ui.toast({ icon: '⛳', title: `Rupa ${a.hole + 1}: ${strokes} ${strokes === 1 ? 'udarac' : strokes < 5 ? 'udarca' : 'udaraca'}`, text: label });
    a.hole++;
    a.strokes = 0;
    if (a.hole >= this.course.holes.length) {
      this.finish();
      return;
    }
    this.resetBall(false);
  }

  finish() {
    const g = this.game;
    const a = this.active;
    const total = a.card.reduce((s, x) => s + x, 0);
    const par = GOLF_HOLES.reduce((s, h) => s + h.par, 0);
    const good = a.card.filter((x, i) => x <= GOLF_HOLES[i].par).length;
    const udio = udioZaDanas(g.progress, 'golf');
    const bones = Math.round((40 + good * 20 + (total <= par ? 30 : 0)) * udio);
    const xp = Math.round((50 + good * 15) * udio * rastSRazinom(g.levelInfo.level));
    g.oprema?.nagradi('igra');
    g.rewardSimple({ bones, xp, icon: '⛳', title: `Pas-golf: ${total} udaraca (par ${par})`, text: `${good === 4 ? 'Sve rupe u paru ili bolje. Pravi golfer!' : 'Odlična igra. Probaj stići par na svakoj rupi.'}${napomenaUdjela(udio)}` });
    g.progress.stats.golfBest = Math.min(g.progress.stats.golfBest || 99, total);
    g.progress.stats.golfRounds = (g.progress.stats.golfRounds || 0) + 1;
    if (total <= par) g.unlock('golfer');
    g.dailyEvent('sport');
    this.cooldownUntil = Date.now() + 15000;
    this.stop(null);
  }
}
