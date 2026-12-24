// Vožnja na dasci u igri: snowboard na Papuku i skateboard u parku. Pravila i fizika su u
// daska-fizika.js i trikovi.js, a ovdje su tipke, pas i daska na ekranu, zvuk i natpisi.
// Tko vodi vožnju (zima-nove-igre.js, sport) zove kreni({ teren, uSvijet, kraj }) i ugasi().
//   uSvijet(x, z, y, van) → van = { x, y, z, h }: gdje je točka staze u svijetu i koliko je zakrenuta
import * as THREE from 'three';
import { Voznja, kut } from './daska-fizika.js';
import { POTEZI, SLOVA } from './trikovi.js';
import { POKRET_BY_ID, PIVOT } from './pokreti.js';
import { keyText } from './ui.js';
import { brojPoteza } from './igra-tipke.js';
import { daskaMesh, skateMesh } from './daska-svijet.js';
import { ZAREZ } from './jezik.js';

const steg = (v, a, b) => Math.max(a, Math.min(b, v));
const VIS_DASKE = { snijeg: 0.09, beton: 0.2 };
// desna ruka na tipkovnici: J K L I O isto što i 1–5 (lijeva drži WASD)
const DESNA = { KeyJ: 1, KeyK: 2, KeyL: 3, KeyI: 4, KeyO: 5 };
const PAD = { 2: 1, 1: 2, 3: 3, 4: 4, 5: 5 }; // X okret, B hvat, Y klizanje, LB balans, RB posebni
const ravno = (x, z, y, van) => { van.x = x; van.y = y; van.z = z; van.h = 0; return van; };
export const tisuce = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ZAREZ === ',' ? '.' : ',');
const P = {};
const V = new THREE.Vector3();
const E = new THREE.Euler();

/** Postavi dasku ispod psa prema kretnji koju pas izvodi. */
function smjestiDasku(m, pas, id, t, vis) {
  const def = POKRET_BY_ID[id];
  const d = def?.daska;
  const vel = 1; // daska je dijete psa, pa se povećava s njim
  if (typeof d === 'function') {
    const q = d(t);
    m.position.set(q.px || 0, (q.vis || 0) - vis, 0);
    m.rotation.set(q.x || 0, q.y || 0, q.z || 0, 'YXZ');
    return;
  }
  // ista vrtnja oko iste točke kao tijelo, da šape ostanu na dasci
  const b = pas.userData.parts?.body;
  if (!b) return;
  const piv = PIVOT[def?.f(t).piv || 'bok'];
  E.set(b.rotation.x, b.rotation.y, b.rotation.z, 'YXZ');
  V.set(piv[0], piv[1] + vis, piv[2]).applyEuler(E);
  m.position.set((piv[0] - V.x) * vel, (piv[1] - V.y) * vel, (piv[2] - V.z) * vel);
  m.rotation.copy(E);
}

export class Daskanje {
  constructor(game) {
    this.g = game;
    this.v = null;
    this.tudje = new Map(); // drugi igrači na dasci: id → { m, anim, od }
    this.el = null;
  }
  get aktivna() {
    return !!this.v;
  }
  get vozi() {
    return !!this.v;
  }

  // ---------------------------------------------------------------- početak i kraj
  kreni({ teren, uSvijet = ravno, naDogadaj = null, stati = null }) {
    this.ugasi();
    const g = this.g;
    const at = (id) => (g.attrTotal ? g.attrTotal(id) : 4);
    this.o = { teren, uSvijet, naDogadaj };
    this.v = new Voznja(teren, { ...teren.start, stati, atributi: { snaga: at('snaga'), spretnost: at('spretnost'), izdrzljivost: at('izdrzljivost'), pamet: at('pamet'), sarm: at('sarm') } });
    this.stoji = true;
    this.skokBio = false;
    this.nag = { x: 0, z: 0 };
    this.m = (teren.vrsta === 'beton' ? skateMesh : daskaMesh)();
    this.m.scale.setScalar(1 / Math.max(0.6, g.dog.scale?.x || 1));
    g.dog.add(this.m);
    this.redPrije = g.dog.rotation.order;
    g.dog.rotation.order = 'YXZ';
    this.pozaId = '';
    this.zvukAt = 0;
    this.napraviHud();
    this.postavi(0, true);
    g.moci?.crtajTraku?.();
    return this.v;
  }
  ugasi() {
    if (!this.v) return;
    const g = this.g;
    this.v = null;
    this.m.removeFromParent();
    this.m.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    g.dog.rotation.x = 0;
    g.dog.rotation.z = 0;
    g.dog.rotation.order = this.redPrije || 'XYZ';
    this.el?.remove();
    this.el = null;
    document.body.classList.remove('naDasci', 'voziDasku');
    g.moci?.crtajTraku?.();
  }
  dispose() {
    this.ugasi();
    for (const t of this.tudje.values()) t.m.removeFromParent();
    this.tudje.clear();
  }

  // ---------------------------------------------------------------- tipke
  smjer() {
    const g = this.g;
    const k = g.keys;
    let ix = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let iz = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    if (!ix && !iz && g.analog) {
      ix = g.analog.x;
      iz = g.analog.z;
    }
    return [ix, iz];
  }
  get slobodan() {
    const u = this.g.ui;
    return !!this.v && !this.stoji && !u.dialogueOpen && !u.modalOpen && !u.chatOpen;
  }
  /** Potez i = 0–4 (traka moći, dodir). */
  tipka(i) {
    if (!this.v) return false;
    if (this.slobodan && !this.v.potez(i + 1, ...this.smjer())) this.g.moci?.zatresi?.(i);
    return true;
  }
  tipkaGore(i) {
    this.v?.pusti(i + 1);
  }
  naTipku(code, ponovljena) {
    const n = DESNA[code] || brojPoteza(code, 'skate');
    if (!n || !this.slobodan) return false;
    if (!ponovljena) this.tipka(n - 1);
    return true;
  }
  /** Brojeve pušta moci.js. */
  tipkuPusti(code) {
    const n = /^(Digit|Numpad)/.test(code) ? 0 : DESNA[code] || brojPoteza(code, 'skate');
    if (n) this.tipkaGore(n - 1);
  }
  /** Gumb kontrolera; true = potrošen. */
  gumb(i, dolje) {
    const n = PAD[i];
    if (!n || !this.slobodan) return false;
    if (dolje) this.tipka(n - 1);
    else this.tipkaGore(n - 1);
    return true;
  }
  /** Pet gumba za traku (moci.js). */
  get tipke() {
    const v = this.v;
    if (!v) return null;
    const zrak = v.na === 'zrak';
    const nadOgradom = zrak && v.vy < 3 && this.blizuSine();
    return POTEZI[v.T.vrsta].map((p) => ({
      icon: p.icon, ime: p.ime, sek: 0, udio: 0,
      sad: p.n === 3 ? nadOgradom : p.n === 5 ? zrak && v.b.spreman && !v.trik : p.n === 4 ? v.na === 'tlo' && v.milost > 0 : zrak && !v.trik && !nadOgradom && v.zrakT < 0.5,
      ne: p.n === 5 ? !v.b.spreman : false,
      puni: p.n === 5 ? v.b.mjerac : 0,
    }));
  }
  get potez() {
    return this.v ? this.v.poza : null;
  }
  blizuSine() {
    const v = this.v;
    return v.T.sine.some((s) => {
      const lx = s.b[0] - s.a[0];
      const lz = s.b[1] - s.a[1];
      const L = Math.hypot(lx, lz);
      const t = ((v.x + v.vx * 0.25 - s.a[0]) * lx + (v.z + v.vz * 0.25 - s.a[1]) * lz) / (L * L);
      return t > -0.05 && t < 0.95 && Math.abs(((v.x - s.a[0]) * lz - (v.z - s.a[1]) * lx) / L) < 1.15;
    });
  }

  // ---------------------------------------------------------------- vožnja (zove game.js umjesto hoda)
  vodi(dt, ix, iz) {
    const g = this.g;
    const v = this.v;
    if (g.jumpQueued != null) {
      if (!this.stoji && g.time - g.jumpQueued < 0.2) v.skoci();
      g.jumpQueued = null;
    }
    if (!this.stoji) v.korak(Math.min(dt, 0.1), { ix: ix || 0, iz: iz || 0 });
    this.postavi(dt);
    g.vel.set(0, 0, 0);
    g.vy = 0;
    g.grounded = true;
    for (const d of v.dogadaji.splice(0)) this.dogadaj(d);
  }
  postavi(dt, odmah = false) {
    const g = this.g;
    const v = this.v;
    this.o.uSvijet(v.x, v.z, v.y + VIS_DASKE[v.T.vrsta], P);
    g.pos.set(P.x, P.y, P.z);
    g.ry = P.h + v.ry;
    // kamera prati smjer vožnje, a u zraku miruje dok se pas vrti
    const smjer = P.h + (v.T.vrsta === 'snijeg' ? v.h * 0.45 : v.h) + Math.PI;
    const k = odmah ? 1 : 1 - Math.exp(-dt * (v.T.vrsta === 'snijeg' ? 5 : v.na === 'zrak' ? 0.8 : 3.2));
    if (odmah || g.time - (g.gledaoAt ?? -9) > 1.1) g.yaw += kut(smjer - g.yaw) * k;
    if (odmah) {
      g.pitch = 0.3;
      g.snapCamera = true;
    }
  }
  /** Zove se svaku sliku nakon što je pas postavljen: nagib, daska, natpisi. */
  update(dt) {
    this.ostali();
    const v = this.v;
    if (!v) return;
    const g = this.g;
    if (v.poza !== this.pozaId) {
      this.pozaId = v.poza;
      this.pozaT = 0;
    } else this.pozaT += dt;
    // nagib prema podlozi, a u zraku prema putanji
    let nx = 0;
    let nz = 0;
    if (v.na === 'tlo') {
      const f = v.ry;
      nx = -Math.atan(steg(v.nagib(v.x, v.z, Math.sin(f), Math.cos(f)), -2.6, 2.6));
      nz = Math.atan(steg(v.nagib(v.x, v.z, Math.cos(f), -Math.sin(f)), -2.6, 2.6)) + this.smjer()[0] * 0.16;
      if (v.balans) nz += v.balans.b * 0.4;
    } else if (v.na === 'zrak') nx = -steg(v.vy * 0.045, -0.35, 0.45) * Math.cos(v.rot);
    else if (v.na === 'sina') nz = v.sina.b * 0.45;
    const q = 1 - Math.exp(-dt * (v.na === 'zrak' ? 4 : 13));
    this.nag.x += (nx - this.nag.x) * q;
    this.nag.z += (nz - this.nag.z) * q;
    g.dog.rotation.x = this.nag.x;
    g.dog.rotation.z = this.nag.z;
    smjestiDasku(this.m, g.dog, v.poza, this.pozaT, VIS_DASKE[v.T.vrsta]);
    this.zvukVoznje();
    this.crtajHud(dt);
  }
  zvukVoznje() {
    const g = this.g;
    const v = this.v;
    if (this.stoji || g.time < this.zvukAt || v.na === 'zrak') return;
    const beton = v.T.vrsta === 'beton';
    this.zvukAt = g.time + 0.14;
    if (v.na === 'sina') {
      g.audio?.noise?.(0.2, 0.09, v.sina.s.vrsta === 'trupac' ? 700 : 3400, 'bandpass');
      g.effects?.burst?.(new THREE.Vector3(g.pos.x, g.pos.y - 0.05, g.pos.z), v.sina.s.vrsta === 'trupac' ? 0xc98f4e : 0xffd84a, 3, 2.4);
    } else if (v.na === 'tlo') {
      g.audio?.noise?.(0.2, Math.min(0.07, v.v * 0.004), beton ? 420 : 1500, beton ? 'lowpass' : 'bandpass');
      if (!beton && (Math.abs(this.smjer()[0]) > 0.4 || v.v > 14)) g.effects?.burst?.(new THREE.Vector3(g.pos.x, g.pos.y, g.pos.z), 0xffffff, 3, 2);
    }
  }
  dogadaj(d) {
    const g = this.g;
    const v = this.v;
    const a = g.audio;
    const T = new THREE.Vector3(g.pos.x, g.pos.y + 0.2, g.pos.z);
    if (d.tip === 'odraz') {
      a?.noise?.(0.08, 0.1, 900);
      if (d.naRubu) {
        this.iskoci('Savršen odraz!', 'rub');
        a?.tone?.(520, 0.12, 'triangle', 0.1, 0, 260);
      }
    } else if (d.tip === 'trik') {
      a?.tone?.(480 + Math.min(12, v.b.x) * 45, 0.09, 'triangle', 0.1);
      if (d.poseban) {
        [523, 659, 784, 1047].forEach((n, i) => a?.tone?.(n, 0.2, 'triangle', 0.12, i * 0.06));
        g.effects?.ring?.(T, 0xffd84a, 2.6, 0.6);
        this.iskoci(d.ime, 'poseban');
      }
    } else if (d.tip === 'vrtnja' || d.tip === 'prijelaz') this.iskoci(d.ime, d.tip);
    else if (d.tip === 'doskok') {
      a?.noise?.(0.1, 0.14, v.T.vrsta === 'beton' ? 500 : 300, 'lowpass');
      g.effects?.burst?.(T, v.T.vrsta === 'beton' ? 0xc9c3b8 : 0xffffff, d.zrak > 0.9 ? 18 : 8, 3);
    } else if (d.tip === 'kombo') {
      if (d.b >= 300) this.iskoci(`+${tisuce(d.b)}`, d.b >= 5000 ? 'velika' : 'bodovi');
      if (d.b >= 5000) {
        a?.success?.();
        g.effects?.confetti?.(new THREE.Vector3(g.pos.x, g.pos.y + 1.4, g.pos.z));
      } else a?.tone?.(720, 0.14, 'triangle', 0.1, 0, 200);
    } else if (d.tip === 'pad') {
      a?.error?.();
      g.effects?.burst?.(T, v.T.vrsta === 'beton' ? 0xc9c3b8 : 0xffffff, 30, 4);
      this.iskoci('Pad!', 'pad');
      this.savjet(d.zasto === 'trik' ? 'Trik treba završiti prije doskoka. Kreni ranije!' : 'Prije doskoka pusti lijevo i desno, pa se daska sama poravna.');
    } else if (d.tip === 'ravnoteza') {
      a?.tone?.(240, 0.2, 'triangle', 0.1, 0, -80);
      if (d.izgubio) this.iskoci('Ispao iz ravnoteže', 'pad');
      this.savjet('Kad se strelica nagne, gurni palicu na drugu stranu.');
    } else if (d.tip === 'slovo') {
      a?.pickup?.();
      g.effects?.burst?.(T, 0xffd84a, 20, 4);
      if (d.sve) {
        a?.success?.();
        this.iskoci('ŠAPA! +3000', 'velika');
      }
    } else if (d.tip === 'snjegovic') {
      a?.noise?.(0.2, 0.18, 260, 'lowpass');
      g.effects?.burst?.(T, 0xffffff, 34, 5);
    }
    this.o.naDogadaj?.(d);
  }
  savjet(t) {
    this.savjetT = t;
    this.savjetDo = this.g.time + 3.2;
  }

  // ---------------------------------------------------------------- natpisi
  napraviHud() {
    document.getElementById('daskaHud')?.remove();
    const el = document.createElement('div');
    el.id = 'daskaHud';
    el.innerHTML = `<div class="dsSlova">${SLOVA.map((s) => `<i>${s}</i>`).join('')}</div><div class="dsVaga hidden"><i></i></div><div class="dsPop"></div><div class="dsKombo hidden"><span></span><b></b></div><div class="dsSavjet"></div>`;
    (document.getElementById('hud') || document.body).appendChild(el);
    document.body.classList.add('naDasci');
    this.el = el;
    const q = (s) => el.querySelector(s);
    this.h = { slova: [...el.querySelectorAll('.dsSlova i')], vaga: q('.dsVaga'), igla: q('.dsVaga i'), pop: q('.dsPop'), kombo: q('.dsKombo'), niz: q('.dsKombo span'), broj: q('.dsKombo b'), savjet: q('.dsSavjet') };
    this.sig = '';
    if (!this.o.teren.slova?.length) q('.dsSlova').classList.add('hidden');
  }
  iskoci(t, vrsta) {
    if (!this.h) return;
    const d = document.createElement('div');
    d.className = `ds-${vrsta}`;
    d.textContent = t;
    this.h.pop.appendChild(d);
    while (this.h.pop.children.length > 3) this.h.pop.firstChild.remove();
    setTimeout(() => d.remove(), 1300);
  }
  crtajHud() {
    const v = this.v;
    const h = this.h;
    document.body.classList.toggle('voziDasku', !this.stoji);
    const nj = !this.stoji && (v.sina || v.balans);
    h.vaga.classList.toggle('hidden', !nj);
    if (nj) {
      h.igla.style.transform = `translateX(${steg(nj.b, -1, 1) * 84}px)`;
      h.vaga.classList.toggle('opasno', Math.abs(nj.b) > 0.6);
    }
    const niz = v.b.niz;
    const savjet = this.g.time < (this.savjetDo || 0) ? this.savjetT : this.uputa();
    const sig = `${niz.length}|${Math.round(v.b.vrijedi / 10)}|${v.slova.size}|${savjet}`;
    if (sig === this.sig) return;
    this.sig = sig;
    h.slova.forEach((s, i) => s.classList.toggle('ima', v.slova.has(i)));
    h.kombo.classList.toggle('hidden', !niz.length);
    if (niz.length) {
      h.niz.textContent = `${niz.length > 4 ? '… ' : ''}${niz.slice(-4).map((s) => s.ime).join(' + ')}`;
      h.broj.textContent = `${tisuce(v.b.zbroj)} × ${v.b.x}`;
    }
    h.savjet.textContent = savjet;
  }
  /** Kratka uputa dok pas uči: što se sada može pritisnuti. */
  uputa() {
    const v = this.v;
    if (this.stoji || v.b.trikova > 7) return '';
    const dodir = document.body.classList.contains('touchMode');
    if (v.na === 'zrak') return v.trik ? '' : dodir ? 'Dodirni potez! Lijevo i desno vrte psa.' : 'Pritisni 1 ili 2 (J, K). Lijevo i desno vrte psa.';
    if (v.na === 'sina' || v.balans) return 'Drži strelicu u sredini!';
    if (v.na === 'tlo') return keyText('Na rubu rampe pritisni [Skok]!');
    return '';
  }

  // ---------------------------------------------------------------- daske drugih igrača i botova
  ostali() {
    const g = this.g;
    for (const t of this.tudje.values()) t.ima = false;
    for (const [id, r] of g.remotes || []) this.tudja(id, r.mesh, r.target?.anim, r.region !== 'papuk');
    for (const [id, b] of g.sportovi?.run?.psi || []) this.tudja(id, b.mesh, b.poza, true);
    for (const [id, t] of this.tudje) if (!t.ima) {
      t.m.removeFromParent();
      this.tudje.delete(id);
    }
  }
  tudja(id, mesh, anim, beton) {
    const g = this.g;
    let t = this.tudje.get(id);
    const na = !!POKRET_BY_ID[anim]?.daska && mesh?.visible;
    if (!na && !t) return;
    if (na && (!t || t.m.parent !== mesh || t.beton !== beton)) {
      t?.m.removeFromParent();
      t = { m: (beton ? skateMesh : daskaMesh)(), anim, od: g.time, beton };
      mesh.add(t.m);
      this.tudje.set(id, t);
    }
    t.ima = true;
    t.m.visible = na;
    if (!na) return;
    if (t.anim !== anim) {
      t.anim = anim;
      t.od = g.time;
    }
    smjestiDasku(t.m, mesh, anim, g.time - t.od, VIS_DASKE[beton ? 'beton' : 'snijeg']);
  }
}
