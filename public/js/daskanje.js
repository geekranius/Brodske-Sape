// Vožnja na dasci u igri: snowboard na Papuku i skateboard u parku. Pravila i fizika su u
// daska-fizika.js i trikovi.js, a ovdje su tipke, pas i daska na ekranu, zvuk i natpisi.
// Tko vodi vožnju (zima-nove-igre.js, sport) zove kreni({ teren, uSvijet, kraj }) i ugasi().
//   uSvijet(x, z, y, van) → van = { x, y, z, h }: gdje je točka staze u svijetu i koliko je zakrenuta
import * as THREE from 'three';
import { Voznja, kut } from './daska-fizika.js';
import { POTEZI, SLOVA } from './trikovi.js';
import { POKRET_BY_ID, PIVOT } from './pokreti.js';
import { brojPoteza, znakPoteza } from './igra-tipke.js';
import { PAD_BROJEVI, nacinIgre } from './upute.js';
import { daskaMesh, skateMesh } from './daska-svijet.js';
import { ZAREZ } from './jezik.js';

const steg = (v, a, b) => Math.max(a, Math.min(b, v));
const VIS_DASKE = { snijeg: 0.09, beton: 0.2 };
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

const POLA_DASKE = 0.75; // m od sredine do kraja daske
const BOK_DASKE = 0.24;
const KORAK_DASKE = 0.15;
/** Točke podloge od sredine prema kraju daske: [udaljenost, visina]. Staje pred okomitom stijenom ili rubom. */
function podDaskom(tlo, x, z, f, s, L) {
  const t = [];
  let h = tlo(x, z);
  for (let d = KORAK_DASKE; d < L + 0.01; d += KORAK_DASKE) {
    const v = tlo(x + Math.sin(f) * d * s, z + Math.cos(f) * d * s);
    if (Math.abs(v - h) > KORAK_DASKE * 3.2) break; // najstrmija rampa je blaža od toga
    h = v;
    t.push([d, v]);
  }
  return t;
}
/** Nagib podloge ispod cijele daske u smjeru f, ne samo ispod sredine. Zid pokraj daske nije podloga. */
function nagibDaske(tlo, x, z, f, L) {
  const h = tlo(x, z);
  let a = 0;
  let n = 0;
  for (const s of [-1, 1]) {
    const kraj = podDaskom(tlo, x, z, f, s, L).pop();
    if (!kraj) continue;
    a += ((kraj[1] - h) / kraj[0]) * s;
    n++;
  }
  return n ? steg(a / n, -2.8, 2.8) : 0;
}
/** Koliko treba dići dasku nagiba nx (rotation.x) da joj nijedan kraj nije ispod podloge. y = visina kotača. */
export function digniDasku(tlo, x, z, y, f, nx) {
  let dig = Math.max(0, tlo(x, z) - y);
  const k = Math.tan(nx);
  for (const s of [-1, 1]) for (const [d, h] of podDaskom(tlo, x, z, f, s, POLA_DASKE * Math.cos(nx))) dig = Math.max(dig, h - (y - k * d * s));
  return Math.min(dig, 1.1);
}
// u balansu je prednji kraj daske u zraku, pa stražnji kotači, a ne sredina, stoje na tlu
const DIGNI_BALANS = 0.14;

// Škola trikova: jedan po jedan, dok ih pas sve ne izvede. {t} = tipka ili gumb tog poteza.
const SKOLA = {
  1: 'Dok voziš, pritisni {t}. Pas sam skoči i napravi trik.',
  2: 'Drži {t}, pa pusti prije doskoka. Što duže držiš, to više bodova.',
  3: 'Vozi prema ogradi i pritisni {t}. Pas sam skoči na nju.',
  4: 'Čim doskočiš, pritisni {t}. Balans spaja trikove u veću kombinaciju.',
  5: 'Zvijezda je puna! Pritisni {t} za posebni trik.',
};
const LS_SKOLA = 'bs_daska_skola';
const ucitajSkolu = () => {
  try {
    return new Set((localStorage.getItem(LS_SKOLA) || '').split('').map(Number).filter(Boolean));
  } catch {
    return new Set();
  }
};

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
    this.zna = ucitajSkolu();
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
    const ima = (slovo, strelica) => g.keys.has(slovo) || (!g.streliceGledaju && g.keys.has(strelica)); // uz WASD strelice okreću kameru
    let ix = (ima('KeyD', 'ArrowRight') ? 1 : 0) - (ima('KeyA', 'ArrowLeft') ? 1 : 0);
    let iz = (ima('KeyW', 'ArrowUp') ? 1 : 0) - (ima('KeyS', 'ArrowDown') ? 1 : 0);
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
    const n = brojPoteza(code, 'skate');
    if (!n || !this.slobodan) return false;
    if (!ponovljena) this.tipka(n - 1);
    return true;
  }
  /** Brojeve pušta moci.js. */
  tipkuPusti(code) {
    const n = /^(Digit|Numpad)/.test(code) ? 0 : brojPoteza(code, 'skate');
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
    const uci = this.lekcija;
    const nadOgradom = zrak && v.vy < 3 && this.blizuSine();
    return POTEZI[v.T.vrsta].map((p) => ({
      icon: p.icon, ime: p.ime, sek: 0, udio: 0,
      sad: p.n === uci ? v.na !== 'sina' && !v.balans && !v.trik : p.n === 3 ? nadOgradom : p.n === 5 ? zrak && v.b.spreman && !v.trik : p.n === 4 ? v.na === 'tlo' && v.milost > 0 : zrak && !v.trik && !nadOgradom && v.zrakT < 0.5,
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
    this.ostali(dt);
    const v = this.v;
    if (!v) return;
    const g = this.g;
    if (v.poza !== this.pozaId) {
      this.pozaId = v.poza;
      this.pozaT = 0;
    } else this.pozaT += dt;
    // nagib prema podlozi, a u zraku prema putanji; tik iznad rampe pas se već namješta na nju
    let nx = 0;
    let nz = 0;
    const tlo = v.T.visina;
    const dolje = () => [-Math.atan(nagibDaske(tlo, v.x, v.z, v.ry, POLA_DASKE)), Math.atan(nagibDaske(tlo, v.x, v.z, v.ry + Math.PI / 2, BOK_DASKE))];
    if (v.na === 'tlo' || v.na === 'pad') {
      [nx, nz] = dolje();
      nz += this.smjer()[0] * 0.16;
      if (v.balans) nz += v.balans.b * 0.4;
    } else if (v.na === 'zrak') {
      nx = -steg(v.vy * 0.045, -0.35, 0.45) * Math.cos(v.rot);
      const blizu = v.vy < 0 ? steg(1 - (v.y - tlo(v.x, v.z)) / 1.6, 0, 1) : 0;
      if (blizu) {
        const [px, pz] = dolje();
        nx += (px - nx) * blizu;
        nz = pz * blizu;
      }
    } else if (v.na === 'sina') nz = v.sina.b * 0.45;
    const q = 1 - Math.exp(-dt * (v.na === 'zrak' ? (v.vy < 0 ? 11 : 4) : 20));
    this.nag.x += (nx - this.nag.x) * q;
    this.nag.z += (nz - this.nag.z) * q;
    g.dog.rotation.x = this.nag.x;
    g.dog.rotation.z = this.nag.z;
    if (v.na !== 'sina') g.dog.position.y += digniDasku(tlo, v.x, v.z, v.y, v.ry, this.nag.x) + (v.balans ? DIGNI_BALANS * Math.min(1, this.pozaT * 6) : 0);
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
    if (d.tip === 'sina') this.nauci(3);
    if (d.tip === 'odraz') {
      a?.noise?.(0.08, 0.1, 900);
      if (d.naRubu) {
        this.iskoci('Savršen odraz!', 'rub');
        a?.tone?.(520, 0.12, 'triangle', 0.1, 0, 260);
      }
    } else if (d.tip === 'trik') {
      this.nauci(d.tipka);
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
      this.savjet(d.zasto === 'trik' ? 'Trik treba završiti prije doskoka. Kreni malo ranije!' : 'Prije doskoka pusti lijevo i desno, pa se daska sama poravna.');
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
    if (v.balans?.t > 0.5) this.nauci(4);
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
    h.savjet.innerHTML = savjet; // samo naši tekstovi
    h.savjet.classList.toggle('skola', !!savjet);
  }
  /** Koji potez pas sada uči: 1–4 redom, a 5 čim se napuni zvijezda. 0 = zna sve. */
  get lekcija() {
    const v = this.v;
    if (!v || this.stoji) return 0;
    if (!this.zna.has(5) && v.b.spreman && v.na !== 'sina') return 5;
    return [1, 2, 3, 4].find((n) => !this.zna.has(n)) || 0;
  }
  nauci(n) {
    if (!n || this.zna.has(n)) return;
    this.zna.add(n);
    try {
      localStorage.setItem(LS_SKOLA, [...this.zna].join(''));
    } catch { /* privatni prozor: uči ponovno idući put */ }
    this.iskoci('✓ Naučeno!', 'prijelaz');
  }
  /** Ime tipke, gumba na zaslonu ili gumba kontrolera za potez n. */
  znak(n) {
    const nacin = nacinIgre(this.g.platform);
    const p = POTEZI[this.v.T.vrsta][n - 1];
    if (nacin === 'dodir') return `<kbd>${p.icon} ${p.ime}</kbd>`;
    return `<kbd>${nacin === 'pad' ? PAD_BROJEVI.daska[n - 1] : znakPoteza(this.v.T.vrsta === 'beton' ? 'skate' : 'z_daska', n, { rijeci: true })}</kbd>`;
  }
  /** Strelica prema najbližoj ogradi, gledano u smjeru vožnje. */
  premaOgradi() {
    const v = this.v;
    let naj = null;
    for (const s of v.T.sine) for (const k of [s.a, s.b]) {
      const d = Math.hypot(k[0] - v.x, k[1] - v.z);
      if (d > 3 && (!naj || d < naj.d)) naj = { d, k };
    }
    if (!naj) return '';
    const a = kut(Math.atan2(naj.k[0] - v.x, naj.k[1] - v.z) - v.h);
    return Math.abs(a) < 0.4 ? '⬆️' : Math.abs(a) > 2.4 ? '⬇️' : a > 0 ? '⬅️' : '➡️';
  }
  /** Što sada pritisnuti (HTML). Prazno kad pas zna sve poteze. */
  uputa() {
    const v = this.v;
    if (this.stoji) return '';
    if (v.sina || v.balans) return this.zna.has(4) && v.b.trikova > 7 ? '' : 'Lijevo i desno: drži strelicu u sredini!';
    const n = this.lekcija;
    if (!n) return '';
    const kamo = n === 3 && v.T.vrsta === 'beton' ? `${this.premaOgradi()} ` : '';
    return `${kamo}${SKOLA[n].replace('{t}', this.znak(n))}`;
  }

  // ---------------------------------------------------------------- daske drugih igrača i botova
  ostali(dt) {
    const g = this.g;
    for (const t of this.tudje.values()) t.ima = false;
    for (const [id, r] of g.remotes || []) this.tudja(id, r.mesh, r.target?.anim, r.region !== 'papuk');
    for (const r of g.remotes?.values() || []) if (r.mesh?.visible && r.region !== 'papuk') this.osloni(r.mesh, r.target?.anim, dt);
    for (const [id, b] of g.sportovi?.run?.psi || []) this.tudja(id, b.mesh, b.poza, true);
    for (const [id, t] of this.tudje) if (!t.ima) {
      t.m.removeFromParent();
      this.tudje.delete(id);
    }
  }
  /** Pas drugog igrača ili bot na dasci: nagni ga niz rampu i digni ako bi mu daska ušla u nju. */
  osloni(mesh, anim, dt) {
    const o = mesh.userData;
    if (!POKRET_BY_ID[anim]?.daska) {
      if (!o.nagDaske) return;
      mesh.rotation.set(0, mesh.rotation.y, 0, o.nagDaske.red);
      delete o.nagDaske;
      return;
    }
    const n = (o.nagDaske ||= { x: 0, z: 0, red: mesh.rotation.order });
    const W = this.g.world;
    const { x, y, z } = mesh.position;
    const f = mesh.rotation.y;
    const tlo = (a, b) => W.groundHeight(a, b);
    const kotaci = y - VIS_DASKE.beton;
    const blizu = steg(1 - (kotaci - tlo(x, z)) / 1.2, 0, 1);
    const k = 1 - Math.exp(-dt * 14);
    n.x += (-Math.atan(nagibDaske(tlo, x, z, f, POLA_DASKE)) * blizu - n.x) * k;
    n.z += (Math.atan(nagibDaske(tlo, x, z, f + Math.PI / 2, BOK_DASKE)) * blizu - n.z) * k;
    mesh.rotation.set(n.x, f, n.z, 'YXZ');
    mesh.position.y += digniDasku(tlo, x, z, kotaci, f, n.x) + (anim === 'dbalans' ? DIGNI_BALANS * blizu : 0);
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
