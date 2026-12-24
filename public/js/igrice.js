// Mini-igre u stilu Nintenda: skrivača (Brod), crvene kovanice (Poloj), utrka sa zecom
// (Ramarin), žablji zbor (Vinogorje) i panjevi do zvijezde (Dilj). Bez borbe.
// Svaka igra ima lika, quest (korak `flag`) i može se igrati ponovno za mali poklon.
import * as THREE from 'three';
import { IGRE } from './igrice-sadrzaj.js';
import { QUEST_BY_ID } from './content.js';
import { circleCollider } from './physics.js';
import { createHuman, createRabbit, createHoop, createRaceFlag } from './models.js';
import { keyText } from './ui.js';
import { udioZaDanas, rastSRazinom, napomenaUdjela } from './nagrade.js';

export { IGRE };

const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const fmt = (s) => `${Math.max(0, s).toFixed(1)} s`;

/** Vrh panja (apsolutna visina) za panj i. */
export function vrhPanja(p) {
  return IGRE.panjevi.baza + p.h;
}

function star() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? 0.22 : 0.5;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false });
  geo.center();
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xffd84a, emissive: 0x7a5a00 }));
}

/**
 * Stalni dijelovi mini-igara u svjetovima (zastavice, lopoči, panjevi, crveni krug).
 * Poziva se jednom, kao i ostali ulazi (main.js), pa ih Game.dispose ne dira.
 */
export function addIgriceProps(worlds) {
  for (const [id, g] of Object.entries(IGRE)) {
    const w = worlds[g.region];
    if (!w) continue;
    w.igrice = w.igrice || {};
    const ref = (w.igrice[id] = {});
    const gy = (x, z) => w.groundHeight(x, z);
    if (id !== 'kovanice') {
      const flag = createRaceFlag(1, id === 'utrka');
      flag.position.set(g.start.x, gy(g.start.x, g.start.z), g.start.z);
      flag.traverse((o) => { o.userData.razmakIgnore = true; }); // zastavica je sama ta točka
      w.root.add(flag);
    }
    if (id === 'kovanice') {
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.45, 32), new THREE.MeshBasicMaterial({ color: 0xff4a4a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(g.start.x, gy(g.start.x, g.start.z) + 0.05, g.start.z);
      w.root.add(ring);
      ref.ring = ring;
    }
    if (id === 'zabe') {
      ref.pads = g.lopoci.map((p) => {
        const grp = new THREE.Group();
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 20), lam(0x3f8a3a));
        pad.position.y = 0.04;
        grp.add(pad);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.86, 24), new THREE.MeshBasicMaterial({ color: p.boja, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.09;
        grp.add(ring);
        // žaba
        const frog = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lam(0x5fae4a));
        body.scale.set(1, 0.7, 1.1);
        frog.add(body);
        for (const s of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), lam(0xffffff));
          eye.position.set(s * 0.1, 0.14, 0.12);
          frog.add(eye);
          const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), lam(0x111111));
          pupil.position.set(s * 0.1, 0.15, 0.18);
          frog.add(pupil);
        }
        frog.position.set(0, 0.25, -0.5);
        grp.add(frog);
        grp.position.set(p.x, gy(p.x, p.z), p.z);
        grp.userData = { ring, frog, color: p.boja };
        grp.traverse((o) => { if (o !== grp) o.userData.razmakIgnore = true; });
        w.root.add(grp);
        return grp;
      });
    }
    if (id === 'panjevi') {
      ref.stumps = g.panjevi.map((p) => {
        const ground = gy(p.x, p.z);
        const top = vrhPanja(p);
        const hgt = top - ground + 0.2;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(p.r * 0.92, p.r, hgt, 14), lam(0x8a6038));
        m.position.set(p.x, ground - 0.2 + hgt / 2, p.z);
        m.castShadow = true;
        w.root.add(m);
        const rings = new THREE.Mesh(new THREE.CircleGeometry(p.r * 0.92, 14), lam(0xd9b27a));
        rings.rotation.x = -Math.PI / 2;
        rings.position.set(p.x, top + 0.005, p.z);
        w.root.add(rings);
        w.colliders.push(Object.assign(circleCollider(p.x, p.z, p.r, top, { top: true, kind: 'panj' }), { base: ground }));
        return m;
      });
      const last = g.panjevi[g.panjevi.length - 1];
      const s = star();
      s.position.set(last.x, vrhPanja(last) + 0.9, last.z);
      w.root.add(s);
      ref.star = s;
    }
  }
}

export const KRIVI_LOPOC = 0.6; // s, toliko pas smije prelaziti preko krivog lopoča (hodom treba 0,45 s)

export class Igrice {
  constructor(game) {
    this.game = game;
    this.run = null; // igra u tijeku
    this.objs = []; // privremeni meshevi igre u tijeku
    this.armed = true; // crveni krug: treba izaći iz kruga prije novog starta
    this.trackerAt = 0;
    this.fallWarned = false;
    this.maxStump = -1;
  }

  get world() {
    return this.game.world;
  }

  stanje(id) {
    const p = this.game.progress;
    p.igrice = p.igrice || {};
    p.igrice[id] = p.igrice[id] || { wins: 0, best: null };
    return p.igrice[id];
  }

  /** Smije li pas igrati: quest je prihvaćen (ili gotov, pa je ovo revanš). */
  moze(id) {
    const q = this.game.progress.quests?.[`ig_q_${id}`];
    return !!q;
  }

  // ------------------------------------------------------------ [E]
  interactions() {
    const g = this.game;
    const out = [];
    for (const [id, def] of Object.entries(IGRE)) {
      if (def.region !== g.region || id === 'kovanice' || id === 'panjevi') continue;
      const d = Math.hypot(g.pos.x - def.start.x, g.pos.z - def.start.z);
      if (d > (this.run ? 2.4 : 3.6)) continue; // dohvat s mjesta na kojem pas razgovara s likom pokraj zastavice
      if (this.run?.id === id && this.run.t > 6) out.push({ d, prompt: `prekini: ${def.name}`, run: () => this.stop('Igra je prekinuta. Pritisni [E] kod zastavice za novi pokušaj.') });
      else if (!this.run) {
        out.push({ d, prompt: this.moze(id) ? `kreni: ${def.name}` : `${def.name}: prvo razgovaraj s likom`, run: () => (this.moze(id) ? this.start(id) : g.ui.toast({ icon: def.icon, title: def.name, text: 'Pravila ti objasni lik pored zastavice. Pritisni [E] kod njega.' })) });
      }
    }
    const r = this.run;
    if (r?.id === 'skrivaca') {
      for (const k of r.kids) {
        if (k.found) continue;
        const d = Math.hypot(g.pos.x - k.x, g.pos.z - k.z);
        if (d < 2.6) out.push({ d, prompt: `pronađi: ${k.ime}`, run: () => this.nadjiDijete(k) });
      }
    }
    return out;
  }

  /** Koji je ovo revanš: -1 = prva pobjeda još nije osvojena (igra iz questa), poslije 0, 1, 2… Poraz ga ne mijenja. */
  revans(id) {
    return this.game.progress.flags?.[IGRE[id].flag] ? Math.max(0, this.stanje(id).wins - 1) : -1;
  }

  /** Zašto se sada ne može početi ('' = može): dvije igre odjednom ne idu. */
  smeta() {
    const g = this.game;
    if (g.challenges?.run || g.zabava?.run || g.activity || g.training || g.golf?.active || g.convoy || g.zima?.run || g.sportovi?.run) return 'Prvo završi igru koju već igraš.';
    return '';
  }

  // ------------------------------------------------------------ start i kraj
  start(id) {
    const g = this.game;
    const def = IGRE[id];
    if (this.smeta()) {
      g.ui.toast({ icon: def.icon, title: def.name, text: this.smeta() });
      return;
    }
    this.clearRun();
    const run = { id, def, t: 0 };
    this.run = run;
    const w = g.worlds[def.region];
    const gy = (x, z) => w.groundHeight(x, z);
    if (id === 'skrivaca') {
      const rv = this.revans(id);
      if (rv >= 0) {
        // revanš: pet novih skrovišta, a svaki drugi put netko usput promijeni mjesto
        const mjesta = [...def.skrovista, ...def.djeca].map(({ x, z }) => ({ x, z })).sort(() => Math.random() - 0.5);
        const imena = [...def.imena].sort(() => Math.random() - 0.5);
        run.djeca = mjesta.slice(0, 5).map((m, i) => ({ ...m, ime: imena[i] }));
        run.bjezi = rv % 2 === 1 ? mjesta[5] : null;
      }
      run.kids = (run.djeca || def.djeca).map((k, i) => {
        const mesh = createHuman({ id: `ig_dijete_${i}`, look: { shirt: [0xff8a65, 0x6fc3ff, 0xffd84a, 0x9be36a, 0xd28dff][i], pants: 0x3a4f7a, skin: [0xe7bb91, 0xd8a179, 0xf0c8a0, 0xc68a5a, 0xe0b48c][i], hair: [0x7a4a24, 0x2a1e18, 0xc98a4a, 0x111111, 0x8a5a2a][i] } });
        mesh.scale.setScalar(0.62);
        mesh.position.set(k.x, gy(k.x, k.z), k.z);
        mesh.rotation.y = i * 1.3;
        w.root.add(mesh);
        this.objs.push(mesh);
        return { ...k, mesh, found: false };
      });
      g.ui.toast({ icon: '🙈', title: 'Skrivača!', text: keyText('Ivo broji do deset… Djeca su se skrila! Njuši [F] da vidiš smjer, a kod djeteta pritisni [E].') + (rv >= 0 ? ' Ovaj put su na novim mjestima.' : ''), kind: 'quest' });
    }
    if (id === 'kovanice') {
      const rv = this.revans(id);
      const lik = rv >= 0 ? def.rasporedi[rv % def.rasporedi.length] : null;
      const vrijeme = lik?.vrijeme || def.vrijeme;
      run.left = vrijeme;
      run.lik = lik;
      run.coins = (lik ? lik.t.map(([x, z]) => ({ x, z })) : def.kovanice).map((c) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 18), lam(0xff3b3b, { emissive: 0x551010 }));
        m.rotation.x = Math.PI / 2;
        m.position.set(c.x, gy(c.x, c.z) + 0.8, c.z);
        w.root.add(m);
        this.objs.push(m);
        return { ...c, mesh: m, got: false };
      });
      g.audio.tone?.(784, 0.1, 'square', 0.08);
      g.ui.toast({ icon: '🔴', title: 'Crvene kovanice!', text: `Skupi svih 8 za ${vrijeme} sekundi. Strelica pokazuje najbližu.${lik ? ` Danas su poslagane drukčije, ${lik.ime}.` : ''}`, kind: 'quest' });
    }
    if (id === 'utrka') {
      run.countdown = 3;
      run.next = 0;
      const rv = this.revans(id);
      const staza = rv >= 0 ? [...def.staze, null][rv % (def.staze.length + 1)] : null; // četvrti revanš opet ide prvom stazom
      const obruci = (run.obruci = staza ? staza.t.map(([x, z]) => ({ x, z })) : def.obruci);
      run.brzina = rv >= 0 ? Math.min(def.zecNajbrzi, def.zecBrzina + 0.1 * (rv + 1)) : def.zecBrzina;
      run.hoops = obruci.map((o, i) => {
        const h = createHoop(i);
        const last = i === obruci.length - 1;
        const prev = i ? obruci[i - 1] : def.start;
        h.rotation.y = Math.atan2(o.x - prev.x, o.z - prev.z) + Math.PI / 2;
        h.position.set(o.x, gy(o.x, o.z), o.z);
        if (last) h.userData.ring.material = new THREE.MeshBasicMaterial({ color: 0xffffff });
        w.root.add(h);
        this.objs.push(h);
        return h;
      });
      // zec trči po putu bez prepreka (mreža puteva), od starta kroz sve obruče
      const pts = [[def.start.x, def.start.z]];
      let prev = def.start;
      const nav = g.navFor?.(w);
      for (const o of obruci) {
        const seg = nav?.findPath(prev.x, prev.z, o.x, o.z);
        if (seg && seg.length > 1) for (const p of seg.slice(1)) pts.push([p[0], p[1]]);
        else pts.push([o.x, o.z]);
        prev = o;
      }
      run.path = pts;
      run.len = pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
      run.rabbitD = 0;
      const rab = createRabbit({ id: 'brzic_trka' });
      rab.scale.setScalar(1.4);
      rab.position.set(def.start.x + 1.2, gy(def.start.x, def.start.z), def.start.z);
      w.root.add(rab);
      this.objs.push(rab);
      run.rabbit = rab;
      g.ui.toast({ icon: '🐇', title: 'Na mjesta…', text: `Prođi kroz obruče redom i stigni na cilj prije Brzića!${staza ? ` Današnja staza: ${staza.ime}.` : ''}`, kind: 'quest' });
    }
    if (id === 'zabe') {
      run.round = 0;
      const rv = this.revans(id);
      run.pjesma = rv >= 0 ? [...def.pjesme, null][rv % (def.pjesme.length + 1)] : null;
      run.runde = run.pjesma?.runde || def.runde;
      if (run.pjesma) g.ui.toast({ icon: '🐸', title: run.pjesma.ime, text: run.pjesma.text, kind: 'quest' });
      this.novaRunda();
    }
    g.updateTracker();
  }

  stop(text) {
    if (text) this.game.ui.toast({ icon: this.run?.def.icon || '🎮', title: this.run?.def.name || 'Igra', text: keyText(text) });
    this.clearRun();
    this.game.updateTracker();
  }

  clearRun() {
    for (const o of this.objs) {
      o.parent?.remove(o);
      o.traverse?.((m) => {
        m.geometry?.dispose?.();
      });
    }
    this.objs = [];
    // lopoči natrag u mirovanje
    const pads = this.game.worlds?.vinogorje?.igrice?.zabe?.pads;
    if (pads) for (const p of pads) p.userData.ring.material.opacity = 0.55;
    this.run = null;
  }

  pobjeda(id, text, time = null) {
    const g = this.game;
    const def = IGRE[id];
    const st = this.stanje(id);
    const first = !g.progress.flags?.[def.flag];
    st.wins += 1;
    const rekord = time != null && (st.best == null || time < st.best);
    if (rekord) st.best = Math.round(time * 10) / 10;
    g.audio.success?.();
    g.effects?.confetti?.(new THREE.Vector3(g.pos.x, g.pos.y + 1.2, g.pos.z));
    if (first) {
      g.ui.toast({ icon: def.icon, title: `Pobjeda: ${def.name}!`, text: `${text} Vrati se liku po nagradu.`, kind: 'quest' });
      g.setFlag(def.flag);
    } else {
      g.oprema?.nagradi('igra');
      g.dailyEvent?.('mini');
      const udio = udioZaDanas(g.progress, `ig_${id}`);
      g.rewardSimple({ bones: Math.round(45 * udio), xp: Math.round(50 * udio * rastSRazinom(g.levelInfo.level)), icon: def.icon, title: `Revanš: ${def.name}`, text: `${text}${rekord ? ` Novi rekord: ${fmt(st.best)}!` : ''}${napomenaUdjela(udio)}` });
    }
    g.unlock('igrac');
    if (Object.values(IGRE).every((d) => g.progress.flags?.[d.flag])) g.unlock('sve_igrice');
    this.clearRun();
    g.updateTracker();
    g.saveSoon();
  }

  // ------------------------------------------------------------ skrivača
  nadjiDijete(k) {
    const g = this.game;
    const r = this.run;
    k.found = true;
    k.mesh.rotation.y = Math.atan2(g.pos.x - k.x, g.pos.z - k.z);
    g.audio.pickup?.();
    g.effects?.burst?.(new THREE.Vector3(k.x, g.pos.y + 1, k.z), 0xffce7a, 14, 2);
    const n = r.kids.filter((x) => x.found).length;
    if (n >= r.kids.length) {
      this.pobjeda('skrivaca', 'Sve si ih {našao|našla}!', r.t);
      return;
    }
    if (n === 2 && r.bjezi) {
      // najdalje skriveno dijete pretrči u drugo skrovište
      const daleko = r.kids.filter((x) => !x.found).sort((a, b) => Math.hypot(b.x - g.pos.x, b.z - g.pos.z) - Math.hypot(a.x - g.pos.x, a.z - g.pos.z))[0];
      Object.assign(daleko, r.bjezi);
      daleko.mesh.position.set(daleko.x, g.world.groundHeight(daleko.x, daleko.z), daleko.z);
      r.bjezi = null;
      g.ui.toast({ icon: '🏃', title: `${daleko.ime} mijenja skrovište!`, text: keyText('Čulo se hihotanje i brzi koraci. Njuši [F] da nađeš novi trag.') });
      g.updateTracker();
      return;
    }
    g.ui.toast({ icon: '🙈', title: `${k.ime}: „{Našao|Našla} si me!” (${n}/${r.kids.length})`, text: keyText('Njuši [F] za sljedeće dijete.') });
    g.updateTracker();
  }

  /** Njuh: u skrivači pokaže najbliže skriveno dijete. */
  onSniff() {
    const g = this.game;
    const r = this.run;
    const t = this.cilj();
    if (!r || !t) return false;
    g.sniff = { x: t.x, z: t.z, fx: t.x, fz: t.z, until: g.time + 10, label: t.label };
    g.sniffRouteAt = 0;
    if (r.id === 'skrivaca') g.ui.toast({ icon: '👃', title: 'Miris djeteta!', text: `${t.label} je ${Math.round(Math.hypot(g.pos.x - t.x, g.pos.z - t.z))} m odavde.` });
    return true;
  }

  /** Sljedeći cilj igre u tijeku (za njuh, strelicu i kartu). */
  cilj() {
    const g = this.game;
    const r = this.run;
    if (!r) return null;
    const near = (list) => {
      let best = null;
      let bd = Infinity;
      for (const p of list) {
        const d = Math.hypot(g.pos.x - p.x, g.pos.z - p.z);
        if (d < bd) { best = p; bd = d; }
      }
      return best;
    };
    if (r.id === 'skrivaca') {
      const k = near(r.kids.filter((x) => !x.found));
      return k && { x: k.x, z: k.z, label: 'skriveno dijete' };
    }
    if (r.id === 'kovanice') {
      const c = near(r.coins.filter((x) => !x.got));
      return c && { x: c.x, z: c.z, label: 'crvena kovanica' };
    }
    if (r.id === 'utrka') {
      const o = r.obruci[r.next];
      return o && { x: o.x, z: o.z, label: `obruč ${r.next + 1}` };
    }
    return null;
  }

  // ------------------------------------------------------------ žablji zbor
  novaRunda() {
    const r = this.run;
    const n = r.runde[r.round];
    r.seq = [];
    for (let i = 0; i < n; i++) {
      let k;
      do k = Math.floor(Math.random() * 4); while (i && k === r.seq[i - 1]);
      r.seq.push(k);
    }
    r.red = r.pjesma?.unatrag ? [...r.seq].reverse() : r.seq; // kojim redom pas staje
    this.pokaziPjesmu();
  }

  pokaziPjesmu() {
    const r = this.run;
    r.phase = 'show';
    r.showT = -1.0;
    r.input = [];
    r.onPad = -1;
    this.game.ui.toast({ icon: '🐸', title: `Runda ${r.round + 1}/${r.runde.length}`, text: `Gledaj i slušaj: ${r.seq.length} kreketa.${r.pjesma?.unatrag ? ' Ponovi ih unatrag!' : ''}` });
  }

  krek(i) {
    const pads = this.game.worlds.vinogorje.igrice.zabe.pads;
    const p = pads[i];
    p.userData.ring.material.opacity = 1;
    p.userData.jump = 0.35;
    this.game.audio.tone?.([262, 330, 392, 523][i], 0.22, 'square', 0.07);
  }

  tickZabe(dt) {
    const g = this.game;
    const r = this.run;
    const pads = g.worlds.vinogorje.igrice.zabe.pads;
    for (const p of pads) {
      const u = p.userData;
      if (u.jump > 0) {
        u.jump -= dt;
        u.frog.position.y = 0.25 + Math.sin(Math.max(0, u.jump) / 0.35 * Math.PI) * 0.4;
      } else {
        u.frog.position.y = 0.25;
        u.ring.material.opacity = 0.55;
      }
    }
    if (r.phase === 'show') {
      const prev = r.showT;
      r.showT += dt;
      const step = r.pjesma?.korak || 0.75;
      const a = Math.floor(prev / step);
      const b = Math.floor(r.showT / step);
      if (b > a && b >= 0 && b < r.seq.length) this.krek(r.seq[b]);
      if (r.showT > r.seq.length * step + 0.3) {
        r.phase = 'input';
        g.ui.toast({ icon: '🐸', title: 'Tvoj red!', text: r.pjesma?.unatrag ? 'Stani na lopoče unatrag, od zadnjeg prema prvom.' : 'Stani na lopoče istim redom.' });
      }
      return;
    }
    // unos: korak na lopoč
    let on = -1;
    r.def.lopoci.forEach((p, i) => {
      if (Math.hypot(g.pos.x - p.x, g.pos.z - p.z) < 0.95) on = i;
    });
    if (on !== r.onPad) {
      r.onPad = on;
      r.padT = 0;
      r.krivi = on >= 0 && on !== r.red[r.input.length];
      if (on < 0) return;
      // lopoči su u redu, pa se do daljeg trči preko bližeg: krivi broji tek kad pas na njemu ostane
      if (r.krivi) return;
      this.krek(on);
      r.input.push(on);
      if (r.input.length >= r.seq.length) {
        r.round += 1;
        if (r.round >= r.runde.length) this.pobjeda('zabe', 'Žabe su otpjevale cijelu pjesmu s tobom!');
        else {
          g.audio.pickup?.();
          this.novaRunda();
        }
      }
    } else if (r.krivi) {
      r.padT += dt;
      if (r.padT > KRIVI_LOPOC) {
        this.krek(on);
        g.audio.error?.();
        g.ui.toast({ icon: '🐸', title: 'Kre? Krivi lopoč!', text: 'Ništa strašno. Žabe će otpjevati još jednom.' });
        this.pokaziPjesmu();
      }
    }
  }

  // ------------------------------------------------------------ svaki kadar
  update(dt) {
    const g = this.game;
    const now = Date.now();
    // stalni dijelovi: zvijezda se vrti, crveni krug pulsira
    const wd = g.worlds.dilj?.igrice?.panjevi;
    if (wd?.star) wd.star.rotation.y += dt * 2;
    const wk = g.worlds.poloj?.igrice?.kovanice;
    if (wk?.ring) wk.ring.material.opacity = 0.55 + Math.sin(now / 250) * 0.25;

    // crveni krug na Poloju pokreće kovanice
    if (g.region === 'poloj' && !this.run && this.moze('kovanice')) {
      const s = IGRE.kovanice.start;
      const inside = Math.hypot(g.pos.x - s.x, g.pos.z - s.z) < 1.3;
      if (inside && this.armed && !this.smeta()) {
        this.armed = false;
        this.start('kovanice');
      } else if (!inside) this.armed = true;
    }
    // panjevi: dodir zvijezde i savjet nakon pada
    if (g.region === 'dilj' && this.moze('panjevi') && !this.run) this.tickPanjevi();

    const r = this.run;
    if (!r) return;
    if (r.def.region !== g.region) {
      this.stop('{Otišao|Otišla} si iz regije, pa je igra prekinuta.');
      return;
    }
    if (g.stanka) return; // otvoren je prozor ili razgovor: vrijeme čeka
    r.t += dt;
    const gy = (x, z) => g.world.groundHeight(x, z);
    if (r.id === 'kovanice') {
      r.left -= dt;
      for (const c of r.coins) {
        if (c.got) continue;
        c.mesh.rotation.z += dt * 4;
        if (Math.hypot(g.pos.x - c.x, g.pos.z - c.z) < 1.3) {
          c.got = true;
          c.mesh.visible = false;
          const n = r.coins.filter((x) => x.got).length;
          g.audio.tone?.(523 + n * 60, 0.1, 'square', 0.08);
          g.effects?.burst?.(new THREE.Vector3(c.x, gy(c.x, c.z) + 0.8, c.z), 0xff4a4a, 10, 2);
          if (n >= r.coins.length) {
            this.pobjeda('kovanice', `Svih osam za ${fmt(r.t)}!`, r.t);
            return;
          }
        }
      }
      if (r.left <= 0) {
        this.stop(`Vrijeme je isteklo! {Skupio|Skupila} si ${r.coins.filter((x) => x.got).length}/8. Izađi iz crvenog kruga i uđi ponovno.`);
        return;
      }
    }
    if (r.id === 'utrka') this.tickUtrka(dt);
    if (r.id === 'zabe') this.tickZabe(dt);
    if (this.run && now - this.trackerAt > 250) {
      this.trackerAt = now;
      g.updateTracker();
    }
  }

  tickUtrka(dt) {
    const g = this.game;
    const r = this.run;
    const gy = (x, z) => g.world.groundHeight(x, z);
    if (r.countdown > 0) {
      const before = Math.ceil(r.countdown);
      r.countdown -= dt;
      const after = Math.ceil(r.countdown);
      if (after !== before) {
        if (after > 0) {
          g.audio.tone?.(440, 0.12, 'square', 0.08);
          g.ui.toast({ icon: '🐇', title: `${after}…`, text: 'Pripremi se!' });
        } else {
          g.audio.tone?.(880, 0.25, 'square', 0.1);
          g.ui.toast({ icon: '🏁', title: 'KRENI!', text: 'Trči kroz obruče redom!' });
        }
      }
      r.t = 0;
      return;
    }
    // zec
    r.rabbitD = Math.min(r.len, r.rabbitD + r.brzina * dt);
    let d = r.rabbitD;
    const P = r.path;
    for (let i = 1; i < P.length; i++) {
      const L = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      if (d <= L || i === P.length - 1) {
        const k = L ? Math.min(1, d / L) : 1;
        const x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k;
        const z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k;
        r.rabbit.position.set(x, gy(x, z) + Math.abs(Math.sin(r.t * 12)) * 0.25, z);
        r.rabbit.rotation.y = Math.atan2(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        break;
      }
      d -= L;
    }
    // obruči redom
    const o = r.obruci[r.next];
    if (o && Math.hypot(g.pos.x - o.x, g.pos.z - o.z) < 1.9) {
      r.hoops[r.next].visible = false;
      r.next += 1;
      g.audio.pickup?.();
      if (r.next >= r.obruci.length) {
        this.pobjeda('utrka', `{Stigao|Stigla} si na cilj za ${fmt(r.t)}, prije Brzića!`, r.t);
        return;
      }
    }
    if (r.rabbitD >= r.len) this.stop('Brzić je stigao prvi! Hop-hop. Pritisni [E] kod zastavice za revanš.');
  }

  tickPanjevi() {
    const g = this.game;
    const def = IGRE.panjevi;
    let on = -1;
    def.panjevi.forEach((p, i) => {
      if (Math.hypot(g.pos.x - p.x, g.pos.z - p.z) < p.r && g.pos.y > vrhPanja(p) - 0.15) on = i;
    });
    if (on > this.maxStump) this.maxStump = on;
    const near = Math.hypot(g.pos.x - def.start.x, g.pos.z - def.start.z) < 20;
    if (!near) {
      this.maxStump = -1;
      return;
    }
    // pad s visokog panja
    if (on < 0 && g.grounded && this.maxStump >= 2) {
      if (!this.fallWarned) g.ui.toast({ icon: '⭐', title: 'Ups, pad!', text: 'Ništa strašno. Kreni opet od prvog panja.' });
      this.fallWarned = true;
      this.maxStump = -1;
    }
    // štoperica kreće odrazom s prvog panja (rekord ima smisla tek uz isti početak)
    if (on === 0) this.panjOd = g.time;
    if (on < 0 && g.grounded) this.panjOd = null;
    if (on >= 0) this.fallWarned = false;
    const last = def.panjevi[def.panjevi.length - 1];
    const sy = vrhPanja(last);
    if (Math.hypot(g.pos.x - last.x, g.pos.z - last.z) < 1.2 && g.pos.y > sy - 0.2) {
      if (!this.starAt || g.time - this.starAt > 5) {
        this.starAt = g.time;
        const vrijeme = this.panjOd != null ? g.time - this.panjOd : null;
        this.panjOd = null;
        this.pobjeda('panjevi', vrijeme != null ? `Zvijezda je tvoja za ${fmt(vrijeme)}!` : 'Zvijezda je tvoja!', vrijeme);
      }
    }
  }

  // ------------------------------------------------------------ traka zadataka i karta
  /** Traje li igra koju traži ovaj korak questa. */
  zaKorak(step) {
    return step?.type === 'flag' && this.run?.def.flag === step.flag;
  }

  /** Redak u „Tvoj put”. Kad igru traži odabrani quest, isti tekst stoji u retku questa. */
  trackerItem() {
    const p = this.game.progress;
    const st = p.quests[p.selectedQuest];
    if (st?.status === 'active' && this.zaKorak(QUEST_BY_ID[p.selectedQuest]?.steps[st.step])) return null;
    return this.redak();
  }

  redak() {
    const r = this.run;
    if (!r) return null;
    const g = this.game;
    const t = this.cilj();
    const d = t ? ` · ${Math.round(Math.hypot(g.pos.x - t.x, g.pos.z - t.z))} m` : '';
    let step = '';
    let progress = 0;
    if (r.id === 'skrivaca') {
      const n = r.kids.filter((x) => x.found).length;
      step = keyText(`Nađeno ${n}/${r.kids.length}${d}. Njuši [F] za smjer.`);
      progress = n / r.kids.length;
    } else if (r.id === 'kovanice') {
      const n = r.coins.filter((x) => x.got).length;
      step = `Kovanice ${n}/8 · još ${fmt(r.left)}${d}`;
      progress = n / 8;
    } else if (r.id === 'utrka') {
      step = r.countdown > 0 ? 'Na mjesta, pozor…' : `Obruč ${r.next + 1}/${r.obruci.length}${d} · Brzić: ${Math.round((r.rabbitD / r.len) * 100)} %`;
      progress = r.next / r.obruci.length;
    } else if (r.id === 'zabe') {
      step = r.phase === 'show' ? `Runda ${r.round + 1}/3: gledaj žabe…` : r.pjesma?.unatrag ? `Runda ${r.round + 1}/3: lopoči unatrag (${r.input.length}/${r.seq.length})` : `Runda ${r.round + 1}/3: stani na lopoče (${r.input.length}/${r.seq.length})`;
      progress = r.round / r.runde.length;
    }
    return { title: `🎮 ${r.def.icon} ${r.def.name}`, step, progress };
  }

  minimapDots() {
    const t = this.cilj();
    return t ? [{ x: t.x, z: t.z, kind: 'lost' }] : [];
  }

  onRegion() {
    if (this.run && this.run.def.region !== this.game.region) this.stop(null);
    this.maxStump = -1;
  }

  dispose() {
    this.clearRun();
  }
}
