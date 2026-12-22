// Mehanike za tamnice Divljine: zrake i zrcala, krijesnice, vjetar, plima, usnuli medvjed,
// melodije, nevidljivi put, šetači (ježevi, balvani), skupljanje i klizni led. Sve bez borbe:
// tko pogriješi samo se vrati na početak dvorane.
//
// Svaka mehanika je funkcija koja iz opisa napravi komad spec-a (sklopke, sudari) i kukice
// (build, onReset, update, onSwitch, onBark, onSniff, guraj). slozi(spec, ...mehanike) ih spoji
// u spec koji razumije pogon tamnica (tamnica.js). Zajedničko stanje ide kroz m.setX (vide ga svi
// psi u tamnici), a sve što se tiče samo mog psa ostaje u m.mh[id].
import * as THREE from 'three';
import { boxCollider, circleCollider } from './physics.js';
import { glyphTexture, spriteOf, canvasTex } from './tamnica.js';

const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
const unutar = (p, z) => p.x > z.x1 && p.x < z.x2 && p.z > z.z1 && p.z < z.z2;
const NIZOVI = ['switches', 'crates', 'ledges', 'plates', 'seqs', 'pools', 'readables', 'resets'];
const KUKICE = ['build', 'onReset', 'onSwitch', 'onGate', 'onBark', 'onSniff', 'onEnter', 'guraj', 'dispose'];
const VRATI_ZA = 0.65; // s: toliko igrač vidi što se dogodilo prije povratka

/** Spoji opis tamnice i mehanike u jedan spec. */
export function slozi(spec, ...mehanike) {
  const out = { ...spec, mehanike };
  for (const k of NIZOVI) out[k] = [...(spec[k] || []), ...mehanike.flatMap((x) => x[k] || [])];
  for (const k of KUKICE) {
    const fns = [spec[k], ...mehanike.map((x) => x[k])].filter(Boolean);
    if (fns.length) out[k] = (...a) => { for (const f of fns) f(...a); };
  }
  const pocetak = mehanike.filter((x) => x.initSwitches);
  out.initSwitches = (rand, m) => Object.assign({}, spec.initSwitches?.(rand, m), ...pocetak.map((x) => x.initSwitches(rand, m)));
  const dekor = [spec.decor, ...mehanike.map((x) => x.decor)].filter(Boolean);
  out.decor = (ctx) => { for (const f of dekor) f(ctx); };
  const koraci = [...mehanike.map((x) => x.update), spec.update].filter(Boolean);
  const resetiraj = out.onReset;
  out.onReset = (m) => {
    m.povratak = null;
    resetiraj?.(m);
  };
  out.update = (dt, m) => {
    if (m.povratak) {
      if (m.game.time < m.povratak.kad) return;
      const p = m.povratak;
      m.povratak = null;
      staviPsa(m, p.x, p.z);
    }
    for (const f of koraci) f(dt, m);
  };
  return out;
}

function staviPsa(m, x, z) {
  const g = m.game;
  g.pos.set(x, m.world.groundHeight(x, z), z);
  g.vel?.set?.(0, 0, 0);
  g.vy = 0;
  g.ry = Math.PI;
  g.yaw = g.ry + Math.PI;
  g.snapCamera = true;
}

/** Pogreška: poruka, pa povratak na početak dvorane. */
export function vrati(m, start, toast) {
  if (m.povratak) return;
  m.povratak = { ...start, kad: m.game.time + VRATI_ZA };
  m.game.audio?.error?.();
  m.game.ui.toast(toast);
}

const moj = (m, id) => ((m.mh = m.mh || {})[id] = m.mh[id] || {});
const iskre = (m, x, y, z, boja, n = 14) => m.game.effects.burst(new THREE.Vector3(x, y, z), boja, n, 2.4);
const ton = (m, f, d = 0.18, v = 0.12) => m.game.audio?.tone?.(f, d, 'triangle', v);

// ------------------------------------------------------------------ zrake svjetla i zrcala
// Zrcalo ima dva položaja: 0 zamjenjuje (dx,dz) → (dz,dx), a 1 → (-dz,-dx).
export function trasa(cfg, stanje) {
  const segmenti = [];
  const pogodeno = new Set();
  const tijela = [
    ...cfg.zrcala.map((z) => ({ ...z, vrsta: 'zrcalo' })),
    ...cfg.mete.map((t, i) => ({ ...t, i, vrsta: 'meta' })),
    ...(cfg.stupovi || []).map((s) => ({ ...s, vrsta: 'stup' })),
  ];
  const B = cfg.zona;
  for (const izvor of cfg.izvori) {
    let { x, z, dx, dz } = izvor;
    for (let k = 0; k < 24; k++) {
      let naj = null;
      let dist = dx ? (dx > 0 ? B.x2 - x : x - B.x1) : dz > 0 ? B.z2 - z : z - B.z1;
      for (const t of tijela) {
        const uz = (t.x - x) * dx + (t.z - z) * dz;
        const bok = Math.abs((t.x - x) * dz) + Math.abs((t.z - z) * dx);
        if (uz > 0.05 && uz < dist && bok < 0.1) {
          naj = t;
          dist = uz;
        }
      }
      const nx = x + dx * dist;
      const nz = z + dz * dist;
      segmenti.push({ x1: x, z1: z, x2: nx, z2: nz });
      if (!naj) break;
      if (naj.vrsta === 'meta') pogodeno.add(naj.i);
      if (naj.vrsta !== 'zrcalo') break;
      [dx, dz] = stanje(naj.id) ? [-dz, -dx] : [dz, dx];
      x = nx;
      z = nz;
    }
  }
  return { segmenti, pogodeno, gotovo: pogodeno.size === cfg.mete.length };
}

/** Najmanje okreta koji pogode sve mete (za test i za njuh). null ako nema rješenja. */
export function rjesenjeZraka(cfg, stanje) {
  const ids = cfg.zrcala.map((z) => z.id);
  let naj = null;
  for (let mask = 0; mask < 1 << ids.length; mask++) {
    const okret = ids.filter((_, i) => mask & (1 << i));
    if (naj && okret.length >= naj.length) continue;
    const v = (id) => (okret.includes(id) ? 1 - stanje(id) : stanje(id));
    if (trasa(cfg, v).gotovo) naj = okret;
  }
  return naj;
}

export function zrake(cfg) {
  const id = cfg.id;
  const boja = cfg.boja ?? 0xffe27a;
  const spreman = (m) => trasa(cfg, (s) => m.sw(s));
  return {
    vrsta: 'zrake',
    cfg,
    gotovo: (m) => spreman(m).gotovo,
    switches: cfg.zrcala.map((z) => ({
      id: z.id, kind: 'zrcalo', x: z.x, z: z.z, r: 0.55, solidH: 1.7, lockedBy: cfg.vrata,
      prompt: 'okreni zrcalo',
      doneText: 'Svjetlo je stiglo kamo treba. Idemo dalje!',
      mesh: (g, sw) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.45, 10), lam(0x6a6478));
        post.position.y = 0.22;
        g.add(post);
        const okretno = new THREE.Group();
        const ploha = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 0.08), lam(0xcfe8ff, 0x2a4a66));
        ploha.position.y = 1.1;
        ploha.rotation.y = -Math.PI / 4;
        ploha.castShadow = true;
        okretno.add(ploha);
        const okvir = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.16), lam(0xc9a046));
        okvir.position.y = 1.76;
        okvir.rotation.y = -Math.PI / 4;
        okretno.add(okvir);
        g.add(okretno);
        sw.pivot = okretno;
      },
    })),
    initSwitches: (rand) => {
      const r = rand(`${id}:zrcala`);
      const s = {};
      for (let k = 0; k < 40; k++) {
        for (const z of cfg.zrcala) s[z.id] = r() > 0.5 ? 1 : 0;
        const rj = rjesenjeZraka(cfg, (i) => s[i]);
        if (rj && rj.length >= Math.min(2, cfg.zrcala.length)) break;
      }
      return s;
    },
    build: (m) => {
      const M = moj(m, id);
      const mat = new THREE.MeshBasicMaterial({ color: boja, transparent: true, opacity: 0.75, depthWrite: false });
      M.zrake = Array.from({ length: 16 * cfg.izvori.length }, () => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 1), mat);
        b.visible = false;
        m.group.add(b);
        return b;
      });
      for (const s of cfg.izvori) {
        const k = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshBasicMaterial({ color: boja }));
        k.position.set(s.x, 1.15, s.z);
        m.group.add(k);
        m.world.colliders.push(circleCollider(s.x, s.z, 0.5, 1.7));
      }
      M.mete = cfg.mete.map((t) => {
        const g = new THREE.Group();
        g.position.set(t.x, 0, t.z);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.7, 8), lam(0x5a5468));
        post.position.y = 0.35;
        g.add(post);
        const kr = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45), lam(0x6b5a9a, 0x150f2a));
        kr.position.y = 1.15;
        g.add(kr);
        m.group.add(g);
        m.world.colliders.push(circleCollider(t.x, t.z, 0.5, 1.6));
        return kr;
      });
      for (const s of cfg.stupovi || []) {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 3, 8), lam(0x5a5468));
        st.position.set(s.x, 1.5, s.z);
        st.castShadow = true;
        m.group.add(st);
        m.world.colliders.push(circleCollider(s.x, s.z, 0.65, 3));
      }
    },
    onReset: (m) => { moj(m, id).kljuc = null; },
    update: (dt, m) => {
      const M = moj(m, id);
      M.mete.forEach((k, i) => { k.rotation.y += dt * (M.pogodeno?.has(i) ? 2.4 : 0.4); });
      const kljuc = cfg.zrcala.map((z) => m.sw(z.id)).join('');
      if (kljuc === M.kljuc) return;
      const prvi = M.kljuc == null;
      M.kljuc = kljuc;
      const { segmenti, pogodeno } = spreman(m);
      M.zrake.forEach((b, i) => {
        const s = segmenti[i];
        b.visible = !!s;
        if (!s) return;
        b.position.set((s.x1 + s.x2) / 2, 1.15, (s.z1 + s.z2) / 2);
        b.rotation.y = Math.atan2(s.x2 - s.x1, s.z2 - s.z1);
        b.scale.z = Math.hypot(s.x2 - s.x1, s.z2 - s.z1);
      });
      for (const i of pogodeno) {
        if (prvi || M.pogodeno?.has(i)) continue;
        ton(m, 880 + i * 120, 0.3);
        iskre(m, cfg.mete[i].x, 1.2, cfg.mete[i].z, boja, 20);
      }
      M.mete.forEach((k, i) => k.material.emissive.setHex(pogodeno.has(i) ? boja : 0x150f2a));
      M.pogodeno = pogodeno;
    },
    onSniff: (m) => {
      if (!unutar(m.game.pos, cfg.zona) || spreman(m).gotovo) return;
      const rj = rjesenjeZraka(cfg, (s) => m.sw(s));
      const z = rj && cfg.zrcala.find((q) => q.id === rj[0]);
      if (!z) return;
      iskre(m, z.x, 1.8, z.z, 0x7fe0ff, 26);
      m.game.ui.toast({ icon: '👃', title: 'Topao miris svjetla', text: `Zrcalo koje se iskri treba okrenuti. Do cilja ${rj.length === 1 ? 'je još 1 okret' : `su još ${rj.length} okreta`}.` });
    },
  };
}

// ------------------------------------------------------------------ krijesnice i lampioni
export const BOJE = {
  zuta: { hex: 0xffd84a, icon: '🟡', ime: 'žuta', lampion: 'žuti' },
  plava: { hex: 0x5ab8ff, icon: '🔵', ime: 'plava', lampion: 'plavi' },
  zelena: { hex: 0x6fe07a, icon: '🟢', ime: 'zelena', lampion: 'zeleni' },
  crvena: { hex: 0xff6a5a, icon: '🔴', ime: 'crvena', lampion: 'crveni' },
  bijela: { hex: 0xf4f4ff, icon: '⚪', ime: 'bijela', lampion: 'bijeli' },
};

export function krijesnice(cfg) {
  const id = cfg.id;
  const upaljen = (m, i) => !!m.st.x[`${id}${i}`];
  const broj = (m) => cfg.parovi.filter((_, i) => upaljen(m, i)).length;
  return {
    vrsta: 'krijesnice',
    cfg,
    broj,
    gotovo: (m) => broj(m) === cfg.parovi.length,
    build: (m) => {
      const M = moj(m, id);
      const halo = canvasTex(64, (ctx, s) => {
        const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.35, 'rgba(255,255,255,0.4)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
      });
      M.muhe = cfg.parovi.map((p) => {
        const s = spriteOf(halo, 1.3);
        s.material.color.setHex(BOJE[p.boja].hex);
        m.group.add(s);
        return s;
      });
      M.lampioni = cfg.parovi.map((p) => {
        const g = new THREE.Group();
        g.position.set(p.lampion.x, 0, p.lampion.z);
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 1.5, 8), lam(0x4a3a2a));
        st.position.y = 0.75;
        g.add(st);
        const st2 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.6), lam(BOJE[p.boja].hex));
        st2.position.y = 1.8;
        g.add(st2);
        const kapa = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.35, 4), lam(0x3a2c1c));
        kapa.position.y = 2.32;
        kapa.rotation.y = Math.PI / 4;
        g.add(kapa);
        const ic = spriteOf(glyphTexture(BOJE[p.boja].icon, '#ffffff'), 0.7);
        ic.position.y = 2.95;
        g.add(ic);
        m.group.add(g);
        m.world.colliders.push(circleCollider(p.lampion.x, p.lampion.z, 0.4, 2.2));
        return { st: st2, ic };
      });
    },
    onReset: (m) => {
      const M = moj(m, id);
      M.nosi = -1;
      M.kriviDo = 0;
    },
    update: (dt, m) => {
      const M = moj(m, id);
      const g = m.game;
      const t = g.time;
      if (M.nosi >= 0 && upaljen(m, M.nosi)) M.nosi = -1;
      cfg.parovi.forEach((p, i) => {
        const s = M.muhe[i];
        const L = M.lampioni[i];
        const da = upaljen(m, i);
        L.st.material.emissive.setHex(da ? BOJE[p.boja].hex : 0x000000);
        L.ic.visible = !da;
        if (da) s.position.set(p.lampion.x, 1.8, p.lampion.z);
        else if (M.nosi === i) s.position.set(g.pos.x + Math.cos(t * 3) * 0.5, g.pos.y + 1.5 + Math.sin(t * 4) * 0.12, g.pos.z + Math.sin(t * 3) * 0.5);
        else s.position.set(p.x + Math.cos(t * 0.9 + i) * 0.7, 1 + Math.sin(t * 1.7 + i * 2) * 0.3, p.z + Math.sin(t * 1.1 + i) * 0.7);
        const k = 1.2 + Math.sin(t * 5 + i) * 0.2;
        s.scale.set(k, k, 1);
      });
      if (M.nosi < 0) {
        const i = cfg.parovi.findIndex((p, k) => !upaljen(m, k) && Math.hypot(p.x - g.pos.x, p.z - g.pos.z) < 1.5);
        if (i < 0) return;
        if (g.anim === 'run') {
          m.hint(`${id}:trk`, { icon: '🤫', title: 'Krijesnica se odmaknula', text: 'Trk je plaši. Priđi joj hodom.' }, 5);
          return;
        }
        M.nosi = i;
        ton(m, 990);
        const B = BOJE[cfg.parovi[i].boja];
        g.ui.toast({ icon: B.icon, title: `Prati te ${B.ime} krijesnica!`, text: `Odvedi je hodom do lampiona iste boje (${B.lampion}). Ako potrčiš, pobjeći će.` });
        return;
      }
      const p = cfg.parovi[M.nosi];
      if (g.anim === 'run') {
        M.nosi = -1;
        g.audio?.error?.();
        g.ui.toast({ icon: '💨', title: 'Krijesnica je odletjela', text: 'Vratila se na svoje mjesto. Vodi je hodom, bez trka.' });
        return;
      }
      if (Math.hypot(p.lampion.x - g.pos.x, p.lampion.z - g.pos.z) < 1.9) {
        const i = M.nosi;
        M.nosi = -1;
        m.setX(`${id}${i}`, 1);
        ton(m, 1180, 0.35);
        iskre(m, p.lampion.x, 1.9, p.lampion.z, BOJE[p.boja].hex, 26);
        g.ui.toast({ icon: '🏮', title: `Lampion svijetli · ${broj(m)}/${cfg.parovi.length}`, text: broj(m) === cfg.parovi.length ? 'Svi lampioni su upaljeni!' : 'Potraži sljedeću krijesnicu.' });
        return;
      }
      const krivi = cfg.parovi.find((q, k) => k !== M.nosi && !upaljen(m, k) && Math.hypot(q.lampion.x - g.pos.x, q.lampion.z - g.pos.z) < 1.6);
      if (krivi) m.hint(`${id}:krivi`, { icon: BOJE[p.boja].icon, title: 'Drugi lampion', text: `Ova krijesnica traži ${BOJE[p.boja].lampion} lampion.` }, 4);
    },
  };
}

// ------------------------------------------------------------------ vjetar i zakloni
/** Koliko jako puše: 0 zatišje, 0..1 zalet, 1 punom snagom. */
export function jacinaVjetra(cfg, t) {
  const krug = cfg.mir + cfg.puse;
  const s = ((t % krug) + krug) % krug;
  if (s < cfg.mir) return 0;
  return Math.min(1, (s - cfg.mir) / 0.35);
}
export function uZaklonu(cfg, x, z) {
  return cfg.zakloni.some((k) => {
    const rx = k.x - x;
    const rz = k.z - z;
    const uz = -(rx * cfg.dx + rz * cfg.dz); // zaklon je uz vjetar
    const bok = Math.abs(rx * cfg.dz) + Math.abs(rz * cfg.dx);
    return uz > 0 && uz < 3.2 && bok < 1.1;
  });
}

export function vjetar(cfg) {
  const id = cfg.id;
  const Z = cfg.zona;
  return {
    vrsta: 'vjetar',
    cfg,
    build: (m) => {
      const M = moj(m, id);
      const mat = new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0, depthWrite: false });
      M.mat = mat;
      M.crte = Array.from({ length: 34 }, (_, i) => {
        const c = new THREE.Mesh(new THREE.BoxGeometry(cfg.dx ? 1.8 : 0.05, 0.04, cfg.dz ? 1.8 : 0.05), mat);
        c.position.set(Z.x1 + (((i * 7.3) % 1000) / 1000 + i * 0.137) % 1 * (Z.x2 - Z.x1), 0.4 + (i % 7) * 0.35, Z.z1 + ((i * 0.377) % 1) * (Z.z2 - Z.z1));
        m.group.add(c);
        return c;
      });
      for (const k of cfg.zakloni) {
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1, 2.6, 9), lam(cfg.bojaZaklona ?? 0xb7a88c));
        s.position.set(k.x, 1.3, k.z);
        s.castShadow = true;
        m.group.add(s);
        m.world.colliders.push(circleCollider(k.x, k.z, 0.95, 2.6));
      }
    },
    update: (dt, m) => {
      const M = moj(m, id);
      const j = jacinaVjetra(cfg, m.game.time);
      M.mat.opacity = 0.1 + j * 0.5;
      const v = (2 + j * 22) * dt;
      const sirina = Z.x2 - Z.x1;
      const duzina = Z.z2 - Z.z1;
      for (const c of M.crte) {
        c.position.x += cfg.dx * v;
        c.position.z += cfg.dz * v;
        if (c.position.x > Z.x2) c.position.x -= sirina;
        if (c.position.x < Z.x1) c.position.x += sirina;
        if (c.position.z > Z.z2) c.position.z -= duzina;
        if (c.position.z < Z.z1) c.position.z += duzina;
      }
      if (j > 0 && !M.puhao && unutar(m.game.pos, Z)) m.game.audio?.noise?.(1.4, 0.12, 500);
      M.puhao = j > 0;
    },
    guraj: (vel, dt, m) => {
      const p = m.game.pos;
      if (!unutar(p, Z)) return;
      const j = jacinaVjetra(cfg, m.game.time);
      if (!j || uZaklonu(cfg, p.x, p.z)) return;
      const k = (1 - Math.exp(-dt * 12)) * cfg.jako * j;
      vel.x += cfg.dx * k;
      vel.z += cfg.dz * k;
      m.hint(`${id}:puh`, { icon: '🌬️', title: 'Vjetar te gura natrag!', text: 'Stani iza stupa dok puše. Kad crte u zraku uspore, trči do sljedećeg stupa.' }, 25);
    },
  };
}

// ------------------------------------------------------------------ plima
/** Razina vode: -0.25 (oseka) .. 0.75 (plima). */
export function razinaPlime(cfg, t) {
  const krug = cfg.nisko + cfg.raste + cfg.visoko + cfg.raste;
  const s = ((t % krug) + krug) % krug;
  let k;
  if (s < cfg.nisko) k = 0;
  else if (s < cfg.nisko + cfg.raste) k = (s - cfg.nisko) / cfg.raste;
  else if (s < cfg.nisko + cfg.raste + cfg.visoko) k = 1;
  else k = 1 - (s - cfg.nisko - cfg.raste - cfg.visoko) / cfg.raste;
  return -0.25 + k;
}
export function plima(cfg) {
  const id = cfg.id;
  const Z = cfg.zona;
  return {
    vrsta: 'plima',
    cfg,
    ledges: cfg.otoci,
    build: (m) => {
      const M = moj(m, id);
      M.voda = new THREE.Mesh(new THREE.PlaneGeometry(Z.x2 - Z.x1, Z.z2 - Z.z1), new THREE.MeshLambertMaterial({ color: 0x3f9ab3, emissive: 0x0b2a33, transparent: true, opacity: 0.78 }));
      M.voda.rotation.x = -Math.PI / 2;
      M.voda.position.set((Z.x1 + Z.x2) / 2, -0.25, (Z.z1 + Z.z2) / 2);
      m.group.add(M.voda);
    },
    update: (dt, m) => {
      const M = moj(m, id);
      const g = m.game;
      const h = razinaPlime(cfg, g.time);
      M.voda.position.y = h;
      M.voda.visible = h > -0.2;
      if (!unutar(g.pos, Z)) return;
      if (h > -0.2 && !M.raste) {
        g.audio?.splash?.();
        m.hint(`${id}:raste`, { icon: '🌊', title: 'Voda raste!', text: 'Skoči ([Skok]) na najbliži kameni otok i pričekaj da se povuče.' }, 20);
      }
      M.raste = h > -0.2;
      if (h > 0.4 && g.pos.y < 0.5) {
        g.audio?.splash?.();
        vrati(m, cfg.start, { icon: '🌊', title: 'Val te odnio natrag', text: 'Kreni čim se voda povuče, a dok raste stoj na otoku.' });
      }
    },
  };
}

// ------------------------------------------------------------------ usnuli medvjed
export function medvjedSlusa(cfg, t) {
  const krug = cfg.spava + cfg.slusa;
  return ((t % krug) + krug) % krug >= cfg.spava;
}
export function medvjed(cfg) {
  const id = cfg.id;
  return {
    vrsta: 'medvjed',
    cfg,
    build: (m) => {
      const M = moj(m, id);
      const g = new THREE.Group();
      g.position.set(cfg.x, 0, cfg.z);
      const krzno = lam(0x6b4630);
      const svj = lam(0xb58a62);
      const tijelo = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12), krzno);
      tijelo.scale.set(1.35, 0.8, 1);
      tijelo.position.y = 1;
      tijelo.castShadow = true;
      g.add(tijelo);
      const glava = new THREE.Group();
      glava.position.set(1.9, 0.75, 0.5);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 12), krzno);
      glava.add(gl);
      const nj = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), svj);
      nj.position.set(0.35, -0.1, 0.6);
      glava.add(nj);
      const nos = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), lam(0x1c1412));
      nos.position.set(0.42, 0.02, 0.92);
      glava.add(nos);
      const uha = [-1, 1].map((s) => {
        const u = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), krzno);
        u.position.set(s * 0.5, 0.62, -0.05);
        glava.add(u);
        return u;
      });
      g.add(glava);
      for (const [x, z] of [[1.1, 1.1], [-1.2, 1.1]]) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), krzno);
        s.scale.set(1.3, 0.7, 1);
        s.position.set(x, 0.3, z);
        g.add(s);
      }
      M.san = spriteOf(glyphTexture('💤', '#ffffff'), 1.5);
      M.san.position.set(1.6, 2.7, 0.4);
      g.add(M.san);
      M.uho = spriteOf(glyphTexture('👂', '#ffffff', 'rgba(170,60,40,0.85)'), 1.5);
      M.uho.position.copy(M.san.position);
      g.add(M.uho);
      m.group.add(g);
      Object.assign(M, { tijelo, uha });
      m.world.colliders.push(boxCollider(cfg.x + 0.4, cfg.z + 0.1, 4.6, 2.9, 0, 2));
    },
    onReset: (m) => { moj(m, id).budan = 0; },
    update: (dt, m) => {
      const M = moj(m, id);
      const g = m.game;
      const slusa = medvjedSlusa(cfg, g.time);
      const dah = Math.sin(g.time * (slusa ? 1 : 2.2)) * (slusa ? 0.01 : 0.04);
      M.tijelo.scale.y = 0.8 + dah;
      M.uha.forEach((u) => (u.scale.y = slusa ? 1.5 : 1));
      M.san.visible = !slusa;
      M.uho.visible = slusa;
      M.san.position.y = 2.7 + Math.sin(g.time * 2) * 0.12;
      if (!unutar(g.pos, cfg.zona)) {
        M.budan = 0;
        return;
      }
      if (slusa !== M.slusao && slusa) ton(m, 220, 0.25, 0.08);
      M.slusao = slusa;
      const trci = g.anim === 'run';
      const mice = !!g.moveDir && !g.suljanje;
      if (trci) M.budan += dt / 0.6;
      else if (slusa && mice) M.budan += dt / 0.75;
      else M.budan = Math.max(0, M.budan - dt * 0.6);
      if (M.budan > 0.4) m.hint(`${id}:tiho`, { icon: '👂', title: 'Pssst! Medvjed sluša', text: 'Kad se pojavi 👂, stani. Kad opet hrče (💤), hodaj dalje. Nikad ne trči.' }, 8);
      if (M.budan >= 1) {
        M.budan = 0;
        vrati(m, cfg.start, { icon: '🐻', title: 'Medvjeđi zagrljaj!', text: 'Medvjed te u polusnu zagrlio i odnio natrag na ulaz. Hodaj samo dok hrče.' });
      }
    },
    onBark: (m) => {
      if (unutar(m.game.pos, cfg.zona)) vrati(m, cfg.start, { icon: '🐻', title: 'Medvjed se promeškoljio', text: 'Lavež ga budi! Odnio te natrag na ulaz. Ovdje se ne laje.' });
    },
  };
}

// ------------------------------------------------------------------ skupljanje
export function skupi(cfg) {
  const id = cfg.id;
  const ima = (m, i) => !!m.st.x[`${id}${i}`];
  const broj = (m) => cfg.stvari.filter((_, i) => ima(m, i)).length;
  return {
    vrsta: 'skupi',
    cfg,
    broj,
    gotovo: (m) => broj(m) === cfg.stvari.length,
    build: (m) => {
      moj(m, id).sl = cfg.stvari.map((s) => {
        const ic = spriteOf(glyphTexture(cfg.icon, '#ffffff', 'rgba(255,220,120,0.35)'), 1.1);
        ic.position.set(s.x, 1, s.z);
        m.group.add(ic);
        return ic;
      });
    },
    update: (dt, m) => {
      const g = m.game;
      moj(m, id).sl.forEach((ic, i) => {
        const s = cfg.stvari[i];
        const y0 = m.world.groundHeight(s.x, s.z);
        ic.visible = !ima(m, i);
        ic.position.y = y0 + 0.95 + Math.sin(g.time * 2.4 + i) * 0.15;
        if (ima(m, i) || Math.hypot(s.x - g.pos.x, s.z - g.pos.z) > 1.25 || Math.abs(g.pos.y - y0) > 1.2) return;
        m.setX(`${id}${i}`, 1);
        g.audio?.pickup?.();
        iskre(m, s.x, y0 + 1, s.z, 0xffd27a);
        const n = broj(m);
        g.ui.toast({ icon: cfg.icon, title: `${cfg.ime} · ${n}/${cfg.stvari.length}`, text: n === cfg.stvari.length ? cfg.sve || 'Imaš sve!' : cfg.jos || 'Potraži ostale.' });
      });
    },
    onSniff: (m) => {
      const g = m.game;
      if (!unutar(g.pos, cfg.zona) || broj(m) === cfg.stvari.length) return;
      cfg.stvari.forEach((s, i) => { if (!ima(m, i)) iskre(m, s.x, 1.4, s.z, 0x7fe0ff, 24); });
      g.ui.toast({ icon: '👃', title: `Još ${cfg.stvari.length - broj(m)}`, text: 'Mjesta koja se iskre kriju ono što tražiš.' });
    },
  };
}

// ------------------------------------------------------------------ melodija: slušaj pa ponovi
export function redMelodije(cfg, m) {
  const r = m.rand(`${cfg.id}:melodija`);
  const out = [];
  while (out.length < Math.max(...cfg.runde)) {
    const i = Math.floor(r() * cfg.zvona.length);
    if (i !== out[out.length - 1]) out.push(i);
  }
  return out;
}
const NOTE = [392, 440, 523, 587, 659, 784];
const TAKT = 0.62;

export function melodija(cfg) {
  const id = cfg.id;
  const runda = (m) => Math.min(cfg.runde.length, Number(m.st.x[`${id}R`]) || 0);
  const gotovo = (m) => runda(m) >= cfg.runde.length;
  const sviraj = (m, za = 0.3) => {
    const M = moj(m, id);
    M.svira = { od: m.game.time + za, red: redMelodije(cfg, m).slice(0, cfg.runde[runda(m)]), i: -1 };
    M.korak = 0;
  };
  const upali = (m, i) => {
    const M = moj(m, id);
    M.sjaj[i] = 1;
    m.game.audio?.tone?.(NOTE[i % NOTE.length], 0.4, 'sine', 0.2);
  };
  return {
    vrsta: 'melodija',
    cfg,
    runda,
    gotovo,
    switches: [
      ...cfg.zvona.map((z, i) => ({
        id: `${id}_${i}`, kind: 'zvono', states: 1, x: z.x, z: z.z, r: 0.6, solidH: 1.3, prompt: `zasviraj · ${z.ime}`, lockedBy: cfg.vrata, doneText: 'Melodija je već zasvirana.', nota: i,
        mesh: (g, sw) => {
          const mat = lam(z.boja);
          mat.userData.unique = true;
          sw.tijelo = new THREE.Group();
          if (cfg.look === 'gljiva') {
            const noga = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1, 10), lam(0xf0e6d2));
            noga.position.y = 0.5;
            sw.tijelo.add(noga);
            const klobuk = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat);
            klobuk.scale.y = 0.75;
            klobuk.position.y = 0.95;
            klobuk.castShadow = true;
            sw.tijelo.add(klobuk);
          } else if (cfg.look === 'panj') {
            const panj = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.6 + i * 0.16, 12), lam(0x7a5636));
            panj.position.y = (0.6 + i * 0.16) / 2;
            panj.castShadow = true;
            sw.tijelo.add(panj);
            const koza = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.1, 12), mat);
            koza.position.y = 0.65 + i * 0.16;
            sw.tijelo.add(koza);
          } else {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.4, 10), lam(0x6f6a62));
            post.position.y = 0.2;
            sw.tijelo.add(post);
            const zv = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.6, 0.9, 12), mat);
            zv.position.y = 0.95;
            zv.castShadow = true;
            sw.tijelo.add(zv);
          }
          g.add(sw.tijelo);
          sw.mat = mat;
        },
      })),
      { id: `${id}_k`, kind: 'kamen', states: 1, x: cfg.kamen.x, z: cfg.kamen.z, r: 0.55, solidH: 1, prompt: 'poslušaj melodiju ponovno', lockedBy: cfg.vrata, doneText: 'Melodija je već zasvirana.',
        mesh: (g) => {
          const k = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6), lam(0x7a86a0, 0x0a1424));
          k.position.y = 0.55;
          g.add(k);
          const ic = spriteOf(glyphTexture('🎶', '#ffffff', 'rgba(40,40,70,0.7)'), 0.9);
          ic.position.y = 1.7;
          g.add(ic);
        } },
    ],
    onReset: (m) => Object.assign(moj(m, id), { svira: null, korak: 0, sjaj: cfg.zvona.map(() => 0), cuo: -1 }),
    onSwitch: (sw, m, local) => {
      if (!sw.id.startsWith(`${id}_`)) return;
      const M = moj(m, id);
      if (sw.kind === 'kamen') {
        if (local && !gotovo(m)) sviraj(m);
        return;
      }
      if (M.svira || gotovo(m)) return;
      upali(m, sw.nota);
      if (!local) return;
      const r = runda(m);
      const red = redMelodije(cfg, m).slice(0, cfg.runde[r]);
      if (red[M.korak] !== sw.nota) {
        m.game.ui.toast({ icon: '🎶', title: 'Skoro!', text: 'To nije taj ton. Poslušaj još jednom pa ponovi istim redom.' });
        sviraj(m, 1);
        return;
      }
      M.korak += 1;
      if (M.korak < red.length) return;
      M.korak = 0;
      m.setX(`${id}R`, r + 1);
      iskre(m, sw.x, 1.6, sw.z, 0xffd27a, 26);
      if (r + 1 < cfg.runde.length) {
        M.cuo = r + 1;
        m.game.ui.toast({ icon: '🎵', title: `Točno! ${r + 1}/${cfg.runde.length}`, text: 'Melodija se produljila. Slušaj!' });
        sviraj(m, 1.4);
      }
    },
    update: (dt, m) => {
      const M = moj(m, id);
      const g = m.game;
      cfg.zvona.forEach((z, i) => {
        M.sjaj[i] = Math.max(0, M.sjaj[i] - dt * 2);
        const sw = m.switches[`${id}_${i}`];
        const k = 1 + M.sjaj[i] * 0.22;
        sw.tijelo.scale.set(k, k, k);
        sw.mat.emissive.setHex(z.boja).multiplyScalar(gotovo(m) ? 0.45 : M.sjaj[i] * 0.9);
      });
      if (gotovo(m)) return;
      // prvi put u blizini: melodija zasvira sama
      if (!M.svira && M.cuo < runda(m) && Math.hypot(cfg.kamen.x - g.pos.x, cfg.kamen.z - g.pos.z) < 8) {
        M.cuo = runda(m);
        sviraj(m, 0.8);
      }
      if (!M.svira) return;
      const i = Math.floor((g.time - M.svira.od) / TAKT);
      if (i > M.svira.i && i >= 0) {
        M.svira.i = i;
        if (i < M.svira.red.length) upali(m, M.svira.red[i]);
        else M.svira = null;
      }
    },
    onSniff: (m) => {
      const M = moj(m, id);
      if (gotovo(m) || Math.hypot(cfg.kamen.x - m.game.pos.x, cfg.kamen.z - m.game.pos.z) > 14) return;
      const z = cfg.zvona[redMelodije(cfg, m)[M.korak]];
      iskre(m, z.x, 1.8, z.z, 0x7fe0ff, 26);
      m.game.ui.toast({ icon: '👃', title: 'Sljedeći ton', text: `Nos kaže: ${z.ime}.` });
    },
  };
}

// ------------------------------------------------------------------ nevidljivi put
/** Put po poljima [stupac, red], od reda 0 (jug) do zadnjeg. Isti za sve pse istog dana. */
export function putPolja(cfg, r) {
  let c = Math.floor(r() * cfg.stupaca);
  const out = [[c, 0]];
  for (let red = 1; red < cfg.redova; red++) {
    out.push([c, red]);
    if (red % 2 === 1 && red < cfg.redova - 1) {
      const lijevo = c > 0 && (c === cfg.stupaca - 1 || r() < 0.5);
      const n = 1 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) {
        const d = c + (lijevo ? -1 : 1);
        if (d < 0 || d >= cfg.stupaca) break;
        c = d;
        out.push([c, red]);
      }
    }
  }
  return out;
}
export function nevidljiviPut(cfg) {
  const id = cfg.id;
  const V = cfg.polje ?? 2.2;
  const x0 = -(cfg.stupaca * V) / 2;
  const zona = { x1: -12, x2: 12, z1: cfg.z - cfg.redova * V, z2: cfg.z };
  const sredina = ([c, red]) => ({ x: x0 + (c + 0.5) * V, z: cfg.z - (red + 0.5) * V });
  const put = (m) => {
    const M = moj(m, id);
    if (M.dan !== m.day) {
      M.dan = m.day;
      M.put = putPolja(cfg, m.rand(`${id}:put`));
      M.skup = new Set(M.put.map(([c, r]) => c + r * cfg.stupaca));
    }
    return M;
  };
  return {
    vrsta: 'put',
    cfg,
    zona,
    tocke: (m) => put(m).put.map(sredina),
    switches: [{
      id: `${id}_k`, kind: 'kamen', states: 1, x: cfg.kamen.x, z: cfg.kamen.z, r: 0.55, solidH: 1, prompt: 'dodirni kamen · pokaži put',
      mesh: (g) => {
        const k = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6), lam(0x7fd0c0, 0x0f3a34));
        k.position.y = 0.55;
        g.add(k);
        const ic = spriteOf(glyphTexture('👁️', '#ffffff', 'rgba(20,60,55,0.7)'), 0.9);
        ic.position.y = 1.7;
        g.add(ic);
      },
    }],
    build: (m) => {
      const M = moj(m, id);
      const blato = new THREE.Mesh(new THREE.PlaneGeometry(23.4, cfg.redova * V), lam(cfg.bojaBlata ?? 0x3a3226));
      blato.rotation.x = -Math.PI / 2;
      blato.position.set(0, 0.015, (zona.z1 + zona.z2) / 2);
      m.group.add(blato);
      M.polja = [];
      for (let r = 0; r < cfg.redova; r++) {
        for (let c = 0; c < cfg.stupaca; c++) {
          const mat = lam(cfg.boja ?? 0x8a7a5a);
          mat.userData.unique = true;
          const p = new THREE.Mesh(new THREE.BoxGeometry(V - 0.16, 0.1, V - 0.16), mat);
          const s = sredina([c, r]);
          p.position.set(s.x, 0.05, s.z);
          p.receiveShadow = true;
          m.group.add(p);
          M.polja.push(p);
        }
      }
    },
    onReset: (m) => Object.assign(moj(m, id), { pokaziDo: 0, njuhDo: 0, bio: new Set() }),
    onSwitch: (sw, m, local) => {
      if (sw.id !== `${id}_k` || !local) return;
      const M = put(m);
      M.pokaziDo = m.game.time + 4 + Math.min(4, m.attr('pamet') * 0.3);
      m.game.ui.toast({ icon: '👁️', title: 'Zapamti put!', text: 'Svijetla polja su čvrsta. Kad se ugase, prođi istim putem. Kamen možeš dodirnuti opet.' });
    },
    update: (dt, m) => {
      const M = put(m);
      const g = m.game;
      M.polja.forEach((p, i) => {
        const cvrsto = M.skup.has(i);
        const svijetli = cvrsto && (M.bio.has(i) || g.time < M.pokaziDo || (g.time < M.njuhDo && M.njuh?.has(i)));
        p.material.emissive.setHex(svijetli ? 0x2f9a86 : 0x000000);
        p.position.y = THREE.MathUtils.lerp(p.position.y, M.tone === i ? -0.6 : 0.05, 1 - Math.exp(-dt * 7));
      });
      if (!m.povratak) M.tone = -1;
      if (!unutar(g.pos, zona) || g.pos.y > 0.45) return;
      const c = Math.floor((g.pos.x - x0) / V);
      const r = Math.floor((cfg.z - g.pos.z) / V);
      const i = c >= 0 && c < cfg.stupaca ? c + r * cfg.stupaca : -1;
      if (i >= 0 && M.skup.has(i)) {
        if (!M.bio.has(i)) ton(m, 500 + r * 45, 0.1, 0.08);
        M.bio.add(i);
        return;
      }
      M.tone = i;
      g.effects.dust?.(new THREE.Vector3(g.pos.x, 0.1, g.pos.z));
      vrati(m, cfg.start, cfg.toast || { icon: '🫧', title: 'Bljuc! Meko polje', text: 'Potonuo si do trbuha, pa natrag na suho. Polja koja si već {prošao|prošla} ostaju svijetla.' });
    },
    onSniff: (m) => {
      const g = m.game;
      const M = put(m);
      if (g.pos.z > zona.z2 + 4 || g.pos.z < zona.z1) return;
      const red = Math.max(-1, Math.floor((cfg.z - g.pos.z) / V));
      M.njuh = new Set(M.put.filter(([, r]) => r >= red && r <= red + 2).map(([c, r]) => c + r * cfg.stupaca));
      M.njuhDo = g.time + 3;
      g.ui.toast({ icon: '👃', title: 'Čvrsto tlo miriše na kamen', text: 'Nakratko svijetle sigurna polja ispred tebe.' });
    },
  };
}

// ------------------------------------------------------------------ šetači: ježevi, balvani, kolica
export function mjestoSetaca(s, t) {
  const L = Math.hypot(s.x2 - s.x1, s.z2 - s.z1);
  const d = (((t * s.brzina + (s.pomak || 0)) % (2 * L)) + 2 * L) % (2 * L);
  const k = d < L ? d / L : 2 - d / L;
  return { x: s.x1 + (s.x2 - s.x1) * k, z: s.z1 + (s.z2 - s.z1) * k, naprijed: d < L };
}
const SETACI = {
  jez: { r: 0.5, h: 0.7, toast: { icon: '🦔', title: 'Au, bodljice!', text: 'Jež se sklupčao. Pričekaj da prođe ili ga preskoči ([Skok]).' } },
  balvan: { r: 0.55, h: 0.95, toast: { icon: '🪵', title: 'Balvan te otkotrljao natrag', text: 'Prati kako se kotrlja i prođi iza njega.' } },
  kolica: { r: 0.75, h: 1.1, toast: { icon: '🛒', title: 'Kolica su te povezla natrag', text: 'Pričekaj da prođu, pa brzo prijeđi tračnice.' } },
};
export function setaci(cfg) {
  const id = cfg.id;
  return {
    vrsta: 'setaci',
    cfg,
    build: (m) => {
      moj(m, id).tijela = cfg.setaci.map((s) => {
        const g = new THREE.Group();
        const okret = new THREE.Group();
        g.add(okret);
        if (s.look === 'jez') {
          const t = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 9), lam(0x5a4636));
          t.scale.set(0.9, 0.8, 1.15);
          t.position.y = 0.4;
          okret.add(t);
          for (let i = 0; i < 26; i++) {
            const a = i * 2.4;
            const v = 0.25 + (i / 26) * 1.1;
            const b = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 4), lam(0xcdb89a));
            b.position.set(Math.cos(a) * Math.sin(v) * 0.46, 0.42 + Math.cos(v) * 0.42, Math.sin(a) * Math.sin(v) * 0.5 - 0.1);
            b.lookAt(b.position.x * 3, b.position.y * 3 - 0.8, b.position.z * 3);
            b.rotateX(Math.PI / 2);
            okret.add(b);
          }
          const nj = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 8), lam(0xd9b48a));
          nj.rotation.x = Math.PI / 2;
          nj.position.set(0, 0.32, 0.68);
          okret.add(nj);
          const nos = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), lam(0x1a1412));
          nos.position.set(0, 0.32, 0.9);
          okret.add(nos);
        } else if (s.look === 'balvan') {
          const uzX = Math.abs(s.x2 - s.x1) > Math.abs(s.z2 - s.z1);
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.7, 12), lam(0x7a5636));
          if (uzX) b.rotation.x = Math.PI / 2;
          else b.rotation.z = Math.PI / 2;
          b.position.y = 0.5;
          b.castShadow = true;
          g.add(b);
          g.userData.valja = b;
        } else {
          const k = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 1.4), lam(0x6d4a36));
          k.position.y = 0.6;
          k.castShadow = true;
          okret.add(k);
          const ruda = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5), lam(0x8fb8d8, 0x12283a));
          ruda.position.y = 1;
          okret.add(ruda);
        }
        m.group.add(g);
        return { g, okret };
      });
    },
    update: (dt, m) => {
      const M = moj(m, id);
      const g = m.game;
      cfg.setaci.forEach((s, i) => {
        const p = mjestoSetaca(s, g.time);
        const { g: tijelo, okret } = M.tijela[i];
        tijelo.position.set(p.x, 0, p.z);
        const sgn = p.naprijed ? 1 : -1;
        okret.rotation.y = Math.atan2((s.x2 - s.x1) * sgn, (s.z2 - s.z1) * sgn);
        if (tijelo.userData.valja) tijelo.userData.valja.rotateY(sgn * dt * s.brzina * 2);
        const V = SETACI[s.look];
        if (g.pos.y < V.h && Math.hypot(p.x - g.pos.x, p.z - g.pos.z) < V.r + 0.42) vrati(m, cfg.start, V.toast);
      });
    },
  };
}

// ------------------------------------------------------------------ klizni led
// Gurnut blok klizi po mreži od 2 m dok ne udari u prepreku. Isti račun koristi i test (BFS).
export function kliznoOdrediste(slobodno, x, z, dx, dz, C = 2) {
  let n = 0;
  while (n < 20 && slobodno(x + dx * C, z + dz * C)) {
    x += dx * C;
    z += dz * C;
    n++;
  }
  return { x, z, n };
}
export function klizniLed(cfg) {
  const id = cfg.id;
  const stavi = (c, x, z) => {
    c.col.minX += x - c.col.cx;
    c.col.maxX += x - c.col.cx;
    c.col.minZ += z - c.col.cz;
    c.col.maxZ += z - c.col.cz;
    c.col.cx = x;
    c.col.cz = z;
    c.g.position.set(x, c.y, z);
  };
  return {
    vrsta: 'led',
    cfg,
    build: (m) => {
      const led = new THREE.Mesh(new THREE.PlaneGeometry(cfg.zona.x2 - cfg.zona.x1, cfg.zona.z2 - cfg.zona.z1), new THREE.MeshLambertMaterial({ color: 0xaee4f7, emissive: 0x123344, transparent: true, opacity: 0.75 }));
      led.rotation.x = -Math.PI / 2;
      led.position.set((cfg.zona.x1 + cfg.zona.x2) / 2, 0.02, (cfg.zona.z1 + cfg.zona.z2) / 2);
      m.group.add(led);
      for (const s of cfg.stijene) {
        const k = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, 1.9), new THREE.MeshLambertMaterial({ color: 0x8fb4c8, emissive: 0x0c2230 }));
        k.position.set(s.x, 0.75, s.z);
        k.castShadow = true;
        m.group.add(k);
        m.world.colliders.push(boxCollider(s.x, s.z, 1.9, 1.9, 0, 1.9));
      }
    },
    onReset: (m) => {
      const M = moj(m, id);
      M.klizi = {};
      for (const b of cfg.blokovi) M[b] = { ...m.crates[b].home };
    },
    update: (dt, m) => {
      const M = moj(m, id);
      const g = m.game;
      for (const b of cfg.blokovi) {
        const c = m.crates[b];
        const k = M.klizi[b];
        if (k) {
          const ost = Math.hypot(k.x - c.col.cx, k.z - c.col.cz);
          const step = Math.min(ost, dt * 8);
          stavi(c, c.col.cx + k.dx * step, c.col.cz + k.dz * step);
          if (ost - step < 0.01) {
            stavi(c, k.x, k.z);
            M.klizi[b] = null;
            c.target = null;
            m.send(`c:${b}`, { x: k.x, z: k.z });
            ton(m, 180, 0.12);
          }
          M[b] = { x: c.col.cx, z: c.col.cz };
          continue;
        }
        const p = M[b];
        M[b] = { x: c.col.cx, z: c.col.cz };
        if (!p || c.target || !c.moved) continue;
        const px = c.col.cx - p.x;
        const pz = c.col.cz - p.z;
        if (Math.abs(px) + Math.abs(pz) < 1e-4) continue;
        const dx = Math.abs(px) > Math.abs(pz) ? Math.sign(px) : 0;
        const dz = dx ? 0 : Math.sign(pz);
        // blok uvijek kreće iz sredine polja (mreža je vezana uz početno mjesto)
        for (const k of ['x', 'z']) p[k] = c.home[k] + Math.round((p[k] - c.home[k]) / 2) * 2;
        const o = kliznoOdrediste((x, z) => unutar({ x, z }, cfg.zona) && m.crateFree(c, x, z), p.x, p.z, dx, dz);
        c.moved = false;
        stavi(c, p.x, p.z);
        if (!o.n) {
          m.send(`c:${b}`, { x: p.x, z: p.z });
          continue;
        }
        M.klizi[b] = { x: o.x, z: o.z, dx, dz };
        g.audio?.noise?.(0.4, 0.08, 2400);
      }
    },
  };
}
