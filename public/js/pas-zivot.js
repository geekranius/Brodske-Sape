// Kretanje i izraz psa: hod, kas i galop s koljenima, skok, plivanje, pokreti iz pokreti.js,
// čeljust, kapci, pogled, uši i rep koji kasne za tijelom, i ono što pas radi kad nitko ne dira tipke.
// Model (models.js) daje zglobove, a ovdje se samo računaju njihovi kutovi. Bez mreže i bez igre.
import * as THREE from 'three';
import { POKRET_BY_ID, PIVOT } from './pokreti.js';

const S = Math.sin;
const PI2 = Math.PI * 2;
const stegni = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const glatko = (t, a, b) => {
  const u = stegni((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
const svedi = (a) => Math.atan2(S(a), Math.cos(a));
const REDOM = ['fl', 'fr', 'bl', 'br'];

// Noga ima tri dijela. Prednja: rame, lakat, zapešće. Stražnja: kuk, koljeno, skočni zglob.
// Položaji zglobova u stajanju (metri, u odnosu na zglob iznad); kut 0 je mirno stajanje.
export const NOGA = {
  f: { gore: [0, 0.53, 0.28], kolj: [0, -0.2, -0.02], saka: [0, -0.215, 0.02], dno: [0, -0.115, 0.0] },
  b: { gore: [0, 0.53, -0.32], kolj: [0, -0.17, 0.05], saka: [0, -0.2, -0.105], dno: [0, -0.16, 0.055] },
};

// Mirne poze. Kutovi nogu su u prostoru tijela: [rame ili kuk, lakat ili koljeno, zapešće ili skočni].
const SJEDI = { bl: [-0.35, 1.7, -2.1], br: [-0.35, 1.7, -2.1] };
const POZE = {
  sit: { rx: -0.6, n: { fl: [0.6, 0, 0], fr: [0.6, 0, 0], ...SJEDI }, h: 0.2 },
  paw: { rx: -0.6, n: { fl: [0.6, 0, 0], fr: [-0.55, -0.7, 0.5], ...SJEDI }, h: 0.05 },
  howl: { rx: -0.72, n: { fl: [0.7, -0.35, 0.37], fr: [0.7, -0.35, 0.37], ...SJEDI }, h: -0.8, usta: 0.45 },
  lie: { rx: 0, lezi: 0.055, n: { fl: [0.45, -2.0, 0.05], fr: [0.45, -2.0, 0.05], bl: [-0.95, 1.42, -1.97], br: [-0.95, 1.42, -1.97] }, h: 0.12 },
  spava: { rx: 0, lezi: 0.065, rz: 0.1, n: { fl: [0.45, -2.0, 0.05], fr: [0.3, -1.85, 0.05], bl: [-0.95, 1.42, -1.97], br: [-0.8, 1.38, -2.05] }, h: 0.72 },
  roll: { rx: 0, y: -0.2, n: { fl: [-1.1, -0.5, 1], fr: [-1.1, -0.5, 1], bl: [-1.0, 0.9, -0.6], br: [-1.0, 0.9, -0.6] }, h: 0.1, roll: true },
  poklon: { rx: 0.42, n: { fl: [-1.4, -0.3, 1.28], fr: [-1.4, -0.3, 1.28], bl: [-0.35, 0, 0], br: [-0.35, 0, 0] }, h: -0.45 },
  jede: { rx: 0.14, n: { fl: [-0.35, -0.65, 0.86], fr: [-0.35, -0.65, 0.86], bl: [-0.12, 0, 0], br: [-0.12, 0, 0] }, h: 0.75 },
  dig: { rx: 0.3, n: { fl: [-0.8, -0.7, 1.2], fr: [-0.8, -0.7, 1.2], bl: [-0.3, 0, 0], br: [-0.3, 0, 0] }, h: 0.55, dig: true },
};
export const DOG_POSES = Object.keys(POZE);

// ------------------------------------------------------------------ hod
// Pomak faze svake noge (dio koraka), koliko je koraka šapa na tlu i zamah kuka.
export const HODOVI = {
  hod: { faza: { bl: 0, fl: 0.25, br: 0.5, fr: 0.75 }, tlo: 0.6, A: 0.4, dig: 0.65, min: 0.7, max: 2.4 },
  kas: { faza: { bl: 0, fr: 0.02, br: 0.5, fl: 0.52 }, tlo: 0.4, A: 0.56, dig: 1, min: 1.4, max: 3 },
  galop: { faza: { bl: 0, br: 0.1, fr: 0.48, fl: 0.6 }, tlo: 0.25, A: 0.92, dig: 1.25, min: 1.8, max: 3.5 },
};
const NOGA_M = 0.53;
/** Koraka u sekundi da šapa na tlu ne kliže pri brzini v (m/s za psa veličine 1). */
export const taktHoda = (h, v) => stegni((v * h.tlo) / (2 * NOGA_M * S(h.A)), h.min, h.max);

/** Kutovi jedne noge u fazi f (0–1): dok je šapa na tlu ide ravno natrag, u zraku se skupi i pruži naprijed. */
export function nogaUHodu(h, f, prednja, out = [0, 0, 0]) {
  f -= Math.floor(f);
  let s; // 1 = šapa sprijeda, −1 = straga
  let u = 0; // koliko je noga skupljena
  if (f < h.tlo) s = 1 - (2 * f) / h.tlo;
  else {
    const t = (f - h.tlo) / (1 - h.tlo);
    s = -Math.cos(Math.PI * glatko(t, 0, 0.92));
    u = S(Math.PI * Math.min(1, t * 1.08)) ** 1.2;
    if (t > 0.93) u = 0;
  }
  const d = h.dig * u;
  if (prednja) {
    out[0] = -h.A * s + d * 0.12;
    out[1] = -d * 1.15;
    out[2] = d * 1.45 + Math.max(0, -s) * (f < h.tlo ? 0.25 : 0.25 * (1 - u));
  } else {
    out[0] = -h.A * s - d * 0.35;
    out[1] = d * 1.25;
    out[2] = -d * 1.05 + Math.max(0, -s) * 0.2 * (1 - u);
  }
  return out;
}

// točka (y, z) okrenuta oko osi x
const vrti = (o, a) => {
  const y = o[0];
  const c = Math.cos(a);
  const s = S(a);
  o[0] = y * c - o[1] * s;
  o[1] = y * s + o[1] * c;
};
const T = [0, 0];
/** Dno šape u prostoru tijela: [y, z]. */
export function dnoSape(key, a, b, c) {
  const N = NOGA[key[0]];
  T[0] = N.dno[1];
  T[1] = N.dno[2];
  vrti(T, c);
  T[0] += N.saka[1];
  T[1] += N.saka[2];
  vrti(T, b);
  T[0] += N.kolj[1];
  T[1] += N.kolj[2];
  vrti(T, a);
  T[0] += N.gore[1];
  T[1] += N.gore[2];
  return T;
}

// opruga: vrijednost koja kasni i malo premaši cilj (uši, rep, doskok)
class Opruga {
  constructor(k, c) {
    this.k = k;
    this.c = c;
    this.x = 0;
    this.v = 0;
  }
  korak(dt, cilj = 0) {
    for (let t = dt; t > 0; t -= 0.012) {
      const h = Math.min(0.012, t);
      this.v += (-(this.x - cilj) * this.k - this.v * this.c) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

// Izrazi lica: obrve (visina, nagib), kapak (0 otvoren, 1 zatvoren), uši (+ prema naprijed), usta.
const IZRAZI = {
  miran: { ob: 0, on: 0, ka: 0.1, us: 0, u: 0 },
  sretan: { ob: 0.35, on: -0.1, ka: 0.14, us: 0.2, u: -0.12 },
  cudi: { ob: 1, on: -0.35, ka: 0, us: 0, u: 0.3 },
  tuzan: { ob: 0.5, on: -0.75, ka: 0.28, us: 0, u: -0.5 },
  odlucan: { ob: -0.6, on: 0.5, ka: 0.22, us: 0, u: 0.22 },
  pospan: { ob: -0.2, on: -0.2, ka: 0.62, us: 0, u: -0.3 },
  spava: { ob: -0.3, on: -0.2, ka: 1, us: 0, u: -0.4 },
};

// Što pas radi dok stoji: [trajanje, najmanje sekundi mirovanja]
const SITNICE = { gleda: [3, 2], njusi: [2.6, 3], slusa: [2.4, 3], zijev: [2.2, 8], protegni: [2.8, 6] };

/** Vrati update(dt, state) i reagiraj(vrsta) za psa čiji su zglobovi u P. */
export function ozivi(root, P, look) {
  const { body, head, legs, tail, tailSegs, earL, earR, jezik, celjust, kapci, zjenice, sjajOka = [], obrve, torso } = P;
  const vel = look.size;
  const zavijen = look.tail === 'curl';
  let faza = Math.random();
  let hodW = 0; // koliko je pas u hodu (0 stoji, 1 hoda)
  let hod = HODOVI.hod;
  const pomak = { ...hod.faza }; // faze nogu prelaze meko iz hoda u kas i galop
  let repF = Math.random() * 6;
  let repBrz = 4;
  let trep = 2 + Math.random() * 3;
  let dah = Math.random() * 6;
  let vrijeme = Math.random() * 100;
  let kotrlja = 0;
  let pokret = null;
  let pokretT = 0;
  let izlaz = 0;
  let zrak = 0;
  let bioUZraku = false;
  let zadnjiVy = 0;
  let mir = 0; // sekundi bez pokreta
  let sitnica = null;
  let sitnicaT = 0;
  let doSitnice = 4 + Math.random() * 4;
  let laj = 9;
  let veselje = 9;
  let trzaj = 9;
  const uhoO = new Opruga(120, 9);
  const uhoZ = new Opruga(90, 8);
  const repO = new Opruga(60, 7);
  const stisak = new Opruga(210, 17);
  const nagib = new Opruga(80, 13);
  const pogled = { y: 0, x: 0, oy: 0, ox: 0, sak: 0, ty: 0, tx: 0 };
  const lice = { ...IZRAZI.miran };
  const kut = Object.fromEntries(REDOM.map((k) => [k, [0, 0, 0]]));
  const proslo = { x: 0, y: 0, z: 0, ry: 0, ima: false, v: 0, vy: 0 };
  const brz = { v: 0, vy: 0, w: 0 };
  const cilj = [0, 0, 0];
  const V = new THREE.Vector3();
  const nogaPo = Object.fromEntries(legs.map((l) => [l.key, l]));
  // spojeni psi (skloništa) nemaju odvojena koljena
  const kruto = () => P.kruto;

  function postaviNogu(key, a, b, c, k) {
    const o = kut[key];
    o[0] += (a - o[0]) * k;
    o[1] += (b - o[1]) * k;
    o[2] += (c - o[2]) * k;
    const l = nogaPo[key];
    if (kruto()) {
      // jedna kruta noga: smjer od kuka do šape ostaje isti
      const d = dnoSape(key, o[0], o[1], o[2]);
      l.pivot.rotation.x = Math.atan2(NOGA[key[0]].gore[2] - d[1], NOGA[key[0]].gore[1] - d[0]);
      return;
    }
    l.pivot.rotation.x = o[0];
    l.kolj.rotation.x = o[1];
    l.saka.rotation.x = o[2];
  }

  // visina najniže šape u odnosu na tlo uz sadašnji nagib tijela (bez pomaka tijela)
  function najniza() {
    let dno = Infinity;
    for (const { pivot, key } of legs) {
      const d = dnoSape(key, ...kut[key]);
      V.set(pivot.position.x, d[0], d[1]).multiply(body.scale).applyEuler(body.rotation);
      dno = Math.min(dno, V.y);
    }
    return dno;
  }

  function izmjeri(dt) {
    const p = root.position;
    const q = proslo;
    if (q.ima && dt > 1e-4) {
      const v = Math.hypot(p.x - q.x, p.z - q.z) / dt / vel;
      const vy = (p.y - q.y) / dt;
      const w = svedi(root.rotation.y - q.ry) / dt;
      // skok na drugo mjesto (teleport, ulazak u svijet) nije kretanje
      if (v < 45 && Math.abs(vy) < 40) {
        const k = 1 - Math.exp(-dt * 14);
        brz.v += (v - brz.v) * k;
        brz.vy += (vy - brz.vy) * Math.min(1, k * 1.6);
        brz.w += (stegni(w, -7, 7) - brz.w) * k;
      } else brz.vy = 0;
    }
    q.x = p.x;
    q.y = p.y;
    q.z = p.z;
    q.ry = root.rotation.y;
    q.ima = true;
  }

  function trepni(dt, zatvori) {
    trep -= dt;
    if (trep < 0) trep = Math.random() < 0.2 ? 0.28 : 2.2 + Math.random() * 3.6;
    const b = trep < 0.13 ? S((trep / 0.13) * Math.PI) : 0;
    const k = stegni(Math.max(zatvori, b));
    for (const o of kapci) o.rotation.x = -0.75 + k * 2.4;
    for (const o of sjajOka) o.visible = k < 0.55;
  }

  function licem(dt, izraz, usta, jezikVan) {
    const I = IZRAZI[izraz] || IZRAZI.miran;
    const k = 1 - Math.exp(-dt * 9);
    for (const x in lice) lice[x] += (I[x] - lice[x]) * k;
    const zij = Math.max(usta, lice.us);
    celjust.rotation.x += (zij - celjust.rotation.x) * (1 - Math.exp(-dt * 22));
    const van = jezikVan ? 1 : 0;
    jezik.scale.z += (0.35 + van * 0.75 - jezik.scale.z) * k;
    jezik.rotation.x += (van * 0.35 - jezik.rotation.x) * k;
    jezik.visible = celjust.rotation.x > 0.05;
    obrve.forEach((o, i) => {
      o.position.y = o.userData.y + lice.ob * 0.014;
      o.rotation.z = (i ? -1 : 1) * lice.on * 0.6;
    });
    trepni(dt, lice.ka);
  }

  // glava prema točki koja psa zanima; oči stignu prve, a glava za njima
  function gledaj(dt, tocka, dodatnoY = 0) {
    let ty = 0;
    let tx = 0;
    if (tocka) {
      const dx = tocka.x - root.position.x;
      const dz = tocka.z - root.position.z;
      const d = Math.hypot(dx, dz);
      const a = svedi(Math.atan2(dx, dz) - root.rotation.y - body.rotation.y);
      if (d > 0.3 && Math.abs(a) < 2.1) {
        ty = stegni(a, -1.15, 1.15);
        tx = stegni(-Math.atan2((tocka.y ?? root.position.y + 0.9) - root.position.y - 0.95 * vel, d), -0.7, 0.75);
      }
    }
    pogled.sak -= dt;
    if (pogled.sak < 0) {
      pogled.sak = 0.7 + Math.random() * 1.8;
      pogled.ty = (Math.random() - 0.5) * (tocka ? 0.12 : 0.55);
      pogled.tx = (Math.random() - 0.5) * 0.25;
    }
    const k = 1 - Math.exp(-dt * 6);
    pogled.y += (ty + dodatnoY - pogled.y) * k;
    pogled.x += (tx - pogled.x) * k;
    const oy = stegni((ty + dodatnoY - pogled.y) * 1.2 + pogled.ty, -0.5, 0.5);
    const ox = stegni((tx - pogled.x) * 1.2 + pogled.tx, -0.4, 0.4);
    const ko = 1 - Math.exp(-dt * 26);
    pogled.oy += (oy - pogled.oy) * ko;
    pogled.ox += (ox - pogled.ox) * ko;
    for (const z of zjenice) z.rotation.set(pogled.ox, pogled.oy, 0);
  }

  function usi(dt, natrag) {
    const x = uhoO.korak(dt, stegni(natrag - lice.u, -0.5, 0.95));
    const z = uhoZ.korak(dt, stegni(-brz.w * 0.05, -0.3, 0.3));
    trzaj += dt;
    if (trzaj > 4 + ((faza * 97) % 5)) trzaj = 0;
    const t = trzaj < 0.2 ? S((trzaj / 0.2) * Math.PI) * 0.4 : 0;
    for (const [u, s] of [[earL, -1], [earR, 1]]) {
      u.userData.baseZ ??= u.rotation.z;
      u.rotation.x = u.userData.baseX - x - (s < 0 ? t : 0);
      // ukrasi (šešir) sami postave uho u stranu: tada njih slijedimo
      if (u.userData.vanZ === undefined) u.rotation.z = u.userData.baseZ + z * 0.5;
      else u.rotation.z = u.userData.vanZ;
    }
  }

  function mahni(dt, brzina, sirina, dizi) {
    repBrz += (brzina - repBrz) * Math.min(1, dt * 4);
    repF += dt * repBrz;
    const bok = repO.korak(dt, stegni(-brz.w * 0.16, -0.7, 0.7));
    const a = sirina * (zavijen ? 0.55 : 1);
    tail.rotation.y = S(repF) * a + bok * 0.6;
    tailSegs[1].rotation.y = S(repF - 0.7) * a * 0.75 + bok * 0.5;
    if (tailSegs[2]) tailSegs[2].rotation.y = S(repF - 1.4) * a * 0.75 + bok * 0.5;
    const t = dizi + stegni(-brz.vy * 0.05, -0.5, 0.6) * (zavijen ? 0.4 : 1);
    tail.rotation.x += (t - tail.rotation.x) * Math.min(1, dt * 9);
  }

  // ---------------------------------------------------------------- pokreti iz pokreti.js
  function krajPokreta() {
    pokret = null;
    izlaz = 0.4;
    // nakon salta ili vrtnje kut može biti pun krug: svedi ga da se pas ne odmotava natrag
    const r = body.rotation;
    r.set(svedi(r.x), svedi(r.y), svedi(r.z), 'YXZ');
  }
  let podigni = 0;
  function pokretUpdate(dt, def) {
    if (pokret !== def) {
      if (pokret) krajPokreta();
      pokret = def;
      pokretT = 0;
      podigni = 0;
    }
    pokretT += dt;
    mir = 0;
    const p = def.f(pokretT);
    const k = 1 - Math.exp(-dt * (pokretT < 0.2 ? 14 : 26));
    const prema = (o, kljuc, v) => (o[kljuc] += ((v || 0) - o[kljuc]) * k);
    body.scale.setScalar(vel);
    for (const key of REDOM) {
      const kk = p[`k${key}`] ?? p[key[0] === 'f' ? 'kf' : 'kb'] ?? 0;
      const ss = p[`s${key}`] ?? p[key[0] === 'f' ? 'sf' : 'sb'] ?? 0;
      postaviNogu(key, p[key] || 0, kk, ss, k);
    }
    prema(body.rotation, 'x', p.rx);
    prema(body.rotation, 'y', p.ry);
    prema(body.rotation, 'z', p.rz);
    // tijelo se okreće oko zadane točke (kukovi, sredina ili prednje šape), pa ona ostaje na mjestu
    const c = PIVOT[p.piv || 'bok'];
    V.set(c[0], c[1], c[2]).applyEuler(body.rotation);
    prema(body.position, 'x', (c[0] - V.x + (p.x || 0)) * vel);
    const cy = (c[1] - V.y + (p.y || 0)) * vel;
    const cz = (c[2] - V.z + (p.z || 0)) * vel;
    body.position.y -= podigni;
    prema(body.position, 'y', cy);
    prema(body.position, 'z', cz);
    // najniža šapa smije najniže do tla
    podigni = -(najniza() + body.position.y);
    if (!p.tlo) podigni = Math.max(0, podigni);
    body.position.y += podigni;
    prema(head.rotation, 'x', p.h);
    prema(head.rotation, 'y', p.hy);
    prema(head.rotation, 'z', p.hz);
    licem(dt, p.izraz || (p.jezik ? 'sretan' : 'miran'), p.usta ?? (p.jezik ? 0.32 : 0), !!p.jezik);
    gledaj(dt, null);
    usi(dt, 0);
    earL.rotation.x -= (p.hz || 0) * 0.4;
    earR.rotation.x += (p.hz || 0) * 0.4;
    mahni(dt, p.rep ?? 4.5, 0.45, (p.repx || 0) * (zavijen ? 1 : -1));
  }

  // ---------------------------------------------------------------- pseće plivanje
  function plivaj(dt, moving) {
    faza += (dt * (moving ? 9.5 : 5.5)) / PI2;
    const f = faza * PI2;
    const k = Math.min(1, dt * 10);
    for (const key of REDOM) {
      const s = f + (key[1] === 'r' ? Math.PI : 0);
      if (key[0] === 'f') postaviNogu(key, -0.65 + S(s) * 0.62, -0.5 - Math.cos(s) * 0.5, 0.4 + Math.cos(s) * 0.4, Math.min(1, dt * 18));
      else postaviNogu(key, 0.3 + Math.cos(s) * (moving ? 0.5 : 0.28), 0.5 - S(s) * 0.4, -0.3, Math.min(1, dt * 18));
    }
    body.scale.setScalar(vel);
    body.rotation.x += (-0.3 - body.rotation.x) * k;
    body.rotation.z += (S(f) * 0.06 - brz.w * 0.03 - body.rotation.z) * k;
    body.position.y += (S(f * 2) * 0.015 - body.position.y) * k;
    body.position.z += (0 - body.position.z) * k;
    head.rotation.x += (-0.28 + S(f * 2) * 0.03 - head.rotation.x) * k;
    head.rotation.y += (stegni(brz.w * 0.15, -0.5, 0.5) - head.rotation.y) * k;
    licem(dt, 'cudi', 0, false);
    gledaj(dt, null);
    usi(dt, 0.3);
    mahni(dt, 3, 0.18, -0.25);
  }

  // ---------------------------------------------------------------- mirovanje
  // Vraća pozu u koju pas sam sjedne ili legne, ili null dok stoji.
  function samOdSebe(dt, zivo) {
    mir += dt;
    if (!zivo) {
      sitnica = null;
      return null;
    }
    if (sitnica) {
      sitnicaT += dt;
      if (sitnicaT > SITNICE[sitnica][0]) sitnica = null;
    } else if ((doSitnice -= dt) < 0) {
      doSitnice = 4 + Math.random() * 6;
      const moze = Object.keys(SITNICE).filter((s) => mir > SITNICE[s][1] && (mir < 16 || s !== 'protegni') && mir < 70);
      sitnica = moze[Math.floor(Math.random() * moze.length)] || null;
      sitnicaT = 0;
    }
    return mir > 80 ? 'spava' : mir > 45 ? 'lie' : mir > 16 ? 'sit' : null;
  }

  // ---------------------------------------------------------------- glavno
  function update(dt, state = {}) {
    const { moving = false, running = false, airborne = false, wag = 1, swimming = false, zivo = false } = state;
    izmjeri(dt);
    vrijeme += dt;
    laj += dt;
    veselje += dt;
    const def = !moving && !airborne && !swimming ? POKRET_BY_ID[state.pose] : null;
    const plocica = root.userData.tag;
    if (plocica) plocica.position.y += (1.5 + (def?.visina || 0) * vel - plocica.position.y) * Math.min(1, dt * 8);
    root.userData.spava = false;
    if (def?.f) {
      pokretUpdate(dt, def);
      return;
    }
    if (pokret) krajPokreta();
    izlaz = Math.max(0, izlaz - dt);
    const kv = Math.min(1, dt * 10);
    body.rotation.y -= body.rotation.y * kv;
    body.position.x -= body.position.x * kv;
    if (swimming) {
      mir = 0;
      head.rotation.z -= head.rotation.z * kv;
      plivaj(dt, moving);
      return;
    }
    if (moving || airborne) {
      mir = 0;
      sitnica = null;
    }
    const sam = !moving && !airborne && !state.pose ? samOdSebe(dt, zivo) : null;
    const poza = !moving && !airborne ? state.pose || sam : null;
    const PZ = POZE[poza] || null;
    if (poza === 'spava') root.userData.spava = true;
    const sit = PZ && !sam ? null : sitnica;
    const st = sitnicaT;

    // doskok: tijelo se spusti i vrati, jače što je pad brži
    if (airborne) zadnjiVy = Math.min(zadnjiVy, brz.vy);
    else {
      if (bioUZraku) stisak.v += stegni(-zadnjiVy, 2, 14) * 0.42;
      zadnjiVy = 0;
    }
    if (airborne && !bioUZraku) stisak.v -= 1.6;
    bioUZraku = airborne;
    const sti = stisak.korak(dt);
    zrak += ((airborne ? 1 : 0) - zrak) * Math.min(1, dt * 14);
    hodW += ((moving && !airborne ? 1 : 0) - hodW) * Math.min(1, dt * 11);

    // ---- hod: vrsta i takt prema stvarnoj brzini, da šape ne klize
    const v = brz.v > 0.35 ? brz.v : running ? 7.5 : 2.4;
    hod = running ? HODOVI.galop : v > 2.7 ? HODOVI.kas : HODOVI.hod;
    if (moving || hodW > 0.02) {
      const prije = faza;
      faza += dt * taktHoda(hod, v);
      for (const key of REDOM) {
        const d = hod.faza[key] - pomak[key];
        pomak[key] += (d - Math.round(d)) * Math.min(1, dt * 7);
        // šapa je upravo stala na tlo: igra tu ostavi otisak, prašinu ili zvuk
        if (moving && !airborne && Math.floor(faza - pomak[key]) !== Math.floor(prije - pomak[key])) root.userData.naKorak?.(key, running);
      }
    }
    const f = faza * PI2;
    const gal = running ? hodW : 0;

    // ---- noge
    const cu = Math.max(0, sti) + (sit === 'njusi' ? 0.1 : 0);
    const lajV = laj < 0.45 ? Math.exp(-laj * 8) * stegni(laj * 30) : 0;
    for (const key of REDOM) {
      const pr = key[0] === 'f';
      let brzo = 1 - Math.exp(-dt * 24);
      if (PZ) {
        const n = PZ.n[key];
        cilj[0] = n[0];
        cilj[1] = n[1];
        cilj[2] = n[2];
        if (poza === 'paw' && key === 'fr') cilj[0] += S(vrijeme * 6) * 0.25;
        if (PZ.dig && pr) {
          const g = vrijeme * 20 + (key === 'fl' ? 0 : Math.PI);
          cilj[0] += S(g) * 0.7;
          cilj[1] -= Math.max(0, Math.cos(g)) * 0.8;
          cilj[2] += Math.max(0, Math.cos(g)) * 0.8;
        }
        brzo = Math.min(1, dt * (PZ.dig ? 24 : 9));
      } else {
        nogaUHodu(hod, faza - pomak[key], pr, cilj);
        for (let i = 0; i < 3; i++) cilj[i] *= hodW;
        // čučanj: zglobovi se skupe, a šapa ostane ispod tijela
        const c = cu * 1.5 * (1 - hodW * 0.6);
        if (pr) {
          cilj[0] += c * 0.9;
          cilj[1] -= c * 1.75;
          cilj[2] += c * 0.85;
        } else {
          cilj[0] -= c * 0.8;
          cilj[1] += c * 1.7;
          cilj[2] -= c * 0.95;
        }
        if (zrak > 0.01) {
          // gore: odraz straga i skupljene prednje; dolje: prednje se pruže prema tlu
          const g = stegni(brz.vy / 6, -1, 1);
          const u = g * 0.5 + 0.5;
          const z = pr ? [-0.55 - 0.35 * (1 - u), -1.25 * u - 0.1, 1.1 * u] : [0.75 * u - 0.55 * (1 - u), 0.25 + 0.9 * (1 - u), -0.2 - 0.6 * (1 - u)];
          for (let i = 0; i < 3; i++) cilj[i] += (z[i] - cilj[i]) * zrak;
        }
        if (sit === 'protegni') {
          const w = glatko(st, 0, 0.5) * (1 - glatko(st, 2.2, 2.8));
          cilj[0] += (pr ? -1.15 : -0.35) * w;
        }
        if (lajV && pr) cilj[0] -= lajV * 0.35;
      }
      postaviNogu(key, cilj[0], cilj[1], cilj[2], brzo);
    }

    // ---- tijelo
    dah += dt * (running ? 9 : state.umoran ? 7 : poza === 'spava' ? 1.1 : 2.2);
    if (torso) torso.scale.x = 1.02 * look.fluff * (1 + S(dah) * (poza === 'spava' ? 0.035 : 0.018));
    const protez = sit === 'protegni' ? glatko(st, 0, 0.5) * (1 - glatko(st, 2.2, 2.8)) : 0;
    let rx = PZ ? PZ.rx : 0;
    // galop: tijelo se njiše naprijed-natrag, a leđa se skupljaju i pružaju
    rx += gal * S(f - 0.5) * 0.11 - lajV * 0.2 + protez * 0.42;
    if (zrak > 0.01) rx += stegni(-brz.vy * 0.055, -0.42, 0.42) * zrak;
    body.rotation.x += (rx - body.rotation.x) * Math.min(1, dt * (PZ ? 8 : 16));
    if (PZ?.roll) {
      kotrlja += dt;
      body.rotation.z = ((kotrlja % 1.3) / 1.3) * PI2;
    } else {
      if (kotrlja) body.rotation.z = svedi(body.rotation.z);
      kotrlja = 0;
      // u zavoju se pas nagne prema unutra kao motor
      const nz = nagib.korak(dt, stegni(-brz.w * Math.min(brz.v, 9) * 0.0085, -0.3, 0.3) * hodW);
      const rz = nz + (PZ?.rz || 0) + S(f) * 0.025 * hodW * (1 - gal) + (PZ || moving ? 0 : S(vrijeme * 0.7) * 0.012);
      body.rotation.z += (rz - body.rotation.z) * Math.min(1, dt * 12);
    }
    const pruzi = gal * S(f + 0.9) * 0.055 + zrak * stegni(brz.vy * 0.012, -0.05, 0.07);
    const spljosti = stegni(sti, -0.25, 0.5) * 0.3;
    body.scale.set(vel * (1 + spljosti * 0.5 - pruzi * 0.4), vel * (1 - spljosti), vel * (1 + pruzi + spljosti * 0.35));

    // visina: kukovi ostaju na mjestu kad pas sjedne, a inače najniža šapa dira tlo
    const a = body.rotation.x;
    const hy = 0.5 * vel;
    const hz = -0.3 * vel;
    const k = Math.min(1, dt * 10);
    let hop = 0;
    if (veselje < 0.95 && !PZ && !airborne) {
      const u = (veselje / 0.475) % 1;
      hop = 4 * u * (1 - u) * 0.34 * (veselje < 0.475 ? 1 : 0.6);
      body.rotation.z += S(veselje * 20) * 0.05;
    }
    const dno = najniza();
    if (PZ) {
      // valjanje ide oko kukova, sve ostalo stoji na najnižoj šapi (lezi: šape su položene, pa su deblje)
      const yT = PZ.roll ? hy - (hy * Math.cos(a) - hz * S(a)) + PZ.y * vel : (PZ.lezi || 0) * vel - dno;
      body.position.y += (yT - body.position.y) * k;
    } else {
      const let_ = gal * Math.max(0, S(f * 2 + 1.1)) * 0.05 + hodW * (1 - gal) * Math.abs(S(f)) * 0.018 + hop + lajV * 0.05;
      const yT = -dno * (1 - zrak) + (let_) * vel;
      body.position.y += (yT - body.position.y) * (izlaz ? k : Math.min(1, dt * 30));
    }
    const zT = PZ ? hz - (hy * S(a) + hz * Math.cos(a)) : 0;
    body.position.z += (zT - body.position.z) * k;

    // ---- glava: gleda što je zanima, drži se mirno dok se tijelo njiše
    const zanima = poza === 'spava' ? null : state.gledaj;
    const uvrti = moving ? stegni(brz.w * 0.13, -0.6, 0.6) : sit === 'gleda' ? S(glatko(st, 0, 3) * PI2) * 0.75 : zanima || !zivo ? (zivo ? 0 : S(dah * 0.21) * 0.25 * (PZ ? 0 : 1)) : S(vrijeme * 0.33) * 0.22;
    gledaj(dt, moving && running ? null : zanima, uvrti);
    let hx = PZ ? PZ.h : gal * 0.1 + S(f * 2) * 0.03 * hodW - (moving ? 0 : S(dah) * 0.012);
    hx += -(a - (PZ ? PZ.rx : 0)) * 0.6 + pogled.x * (PZ && !sam ? 0.4 : 1) - lajV * 0.45 - protez * 0.5;
    let hzT = 0;
    let usta = PZ?.usta || 0;
    let izraz = state.izraz || 'miran';
    let van = false;
    if (sit === 'njusi') {
      const w = glatko(st, 0, 0.4) * (1 - glatko(st, 2.1, 2.6));
      hx += w * (0.62 + S(st * 22) * 0.035);
    } else if (sit === 'slusa') {
      const w = glatko(st, 0, 0.25) * (1 - glatko(st, 2, 2.4));
      hzT = 0.38 * w * (faza * 7 % 2 < 1 ? 1 : -1);
      izraz = 'cudi';
    } else if (sit === 'zijev') {
      const w = glatko(st, 0.1, 0.8) * (1 - glatko(st, 1.5, 2.1));
      usta = 0.75 * w;
      hx -= 0.35 * w;
      van = w > 0.4;
      izraz = 'pospan';
    }
    if (poza === 'spava') izraz = 'spava';
    else if (poza === 'lie' && sam) izraz = mir > 62 ? 'pospan' : izraz;
    if (running) {
      izraz = state.izraz || 'sretan';
      usta = 0.3 + S(dah * 1.4) * 0.07;
      van = true;
    } else if (!moving && (poza === 'sit' || poza === 'paw')) {
      izraz = state.izraz || 'sretan';
      usta = Math.max(usta, 0.2 + S(dah * 3) * 0.05);
      van = true;
    }
    if (state.umoran && !running) {
      // zadihan: otvorena usta i isplažen jezik dok se ne odmori
      usta = Math.max(usta, 0.34 + S(dah * 1.4) * 0.08);
      van = true;
    }
    if (veselje < 1.4) {
      izraz = 'sretan';
      usta = Math.max(usta, 0.38);
      van = true;
    }
    usta = Math.max(usta, lajV * 0.8);
    head.rotation.x += (hx - head.rotation.x) * Math.min(1, dt * (PZ || izlaz ? 9 : 14));
    head.rotation.y += (pogled.y - head.rotation.y) * Math.min(1, dt * 12);
    head.rotation.z += (hzT - head.rotation.z - body.rotation.z * 0.6 * hodW) * Math.min(1, dt * 9);
    licem(dt, izraz, usta, van);
    usi(dt, stegni(brz.v * 0.055 * hodW + brz.vy * 0.07 * zrak, -0.6, 0.85));

    const veseo = moving || veselje < 1.6 || poza === 'paw' || poza === 'roll' ? wag * 9 : wag * 4.5;
    mahni(dt, poza === 'spava' ? 0.6 : veselje < 1.6 ? 17 : zanima && !moving ? veseo * 1.6 : veseo, poza === 'spava' ? 0.08 : gal ? 0.2 : 0.45, airborne ? 0.3 : gal * 0.25);
  }

  /** Trenutna reakcija: 'laj' (glava i čeljust), 'veselje' (dva poskoka), 'uho', 'budi' (prekini mirovanje). */
  function reagiraj(vrsta) {
    if (vrsta === 'laj') laj = 0;
    else if (vrsta === 'veselje') veselje = 0;
    else if (vrsta === 'uho') trzaj = 0;
    mir = Math.min(mir, vrsta === 'uho' ? 60 : 0);
    if (vrsta !== 'uho') sitnica = null;
  }

  root.userData.reagiraj = reagiraj;
  return update;
}
