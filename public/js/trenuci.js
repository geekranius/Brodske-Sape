// Posebni trenuci: kako izgledaju nova razina, quest, škrinja, plijen, moći, lavež, koraci i doskok.
// Ovdje je samo izgled. Pravila i nagrade ostaju tamo gdje su bili (game.js, moci.js, oprema.js).
import * as THREE from 'three';
import { podloga, cestaNa } from './zvuk-podaci.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const slucajno = (a, b) => a + Math.random() * (b - a);
const PI2 = Math.PI * 2;

// Boja prašine i otiska po podlozi. otisak: koliko sekundi ostane trag šape.
const TLO = {
  trava: { boja: 0x86a553, vlati: 0x5f9a3a, a: 0.32 },
  lisce: { boja: 0x9a7a4a, vlati: 0xc08a3a, a: 0.38 },
  kukuruz: { boja: 0xc9b06a, vlati: 0x9fae4a, a: 0.4 },
  kamen: { boja: 0xcbbda6, a: 0.36 },
  staza: { boja: 0xbfa27c, a: 0.5, otisak: 7, trag: 0x6b5238 },
  drvo: { boja: 0xb99a70, a: 0.3 },
  blato: { boja: 0x5a4128, a: 0.4, otisak: 14, trag: 0x2e2013 },
  spilja: { boja: 0x9a93a0, a: 0.36 },
  voda: { boja: 0xe6f6ff, a: 0.4 },
  snijeg: { boja: 0xffffff, a: 0.6, otisak: 18, trag: 0x5f7aa8 },
};

// Aure dok moć traje. svaki(E, mesh, razmak-ov redni broj) dodaje čestice uz psa.
const oko = (r = 0.7) => {
  const a = Math.random() * PI2;
  return [Math.cos(a) * r, Math.sin(a) * r];
};
const AURE = {
  vjetar: { boja: 0x9fe8c0, vrpca: [0xb8f5d0, 0x7fd8ff], radi: (E, m) => { const [x, z] = oko(0.8); E.cestica({ veza: m, x, y: slucajno(0.1, 1.1), z, vx: -z * 3, vz: x * 3, vy: 0.4, boja: 0x9fe0a0, oblik: 'list', size: 0.13, life: 0.8, a: 0.8, sjaj: 0.2, rot: Math.random() * 6, vr: 5 }); } },
  v_vihor: { boja: 0x9fdcff, vrpca: [0xffffff, 0x8fd8ff, 0x6aa8ff], radi: (E, m, n) => { for (let i = 0; i < 3; i++) { const a = n * 0.55 + (i * PI2) / 3; const y = (n * 0.06 + i * 0.4) % 1.5; const r = 0.45 + y * 0.35; E.cestica({ veza: m, x: Math.cos(a) * r, y: y + 0.05, z: Math.sin(a) * r, vx: -Math.sin(a) * 2.4, vz: Math.cos(a) * 2.4, vy: 0.8, boja: 0xcfeeff, size: 0.26, life: 0.45, a: 0.55, sjaj: 0.8, oblik: 'crta', rot: Math.PI / 2 }); } } },
  magnet: { boja: 0xffce4a, radi: (E, m) => { const [x, z] = oko(1.8); E.cestica({ veza: m, x, y: slucajno(0.2, 1.4), z, vx: -x * 1.6, vz: -z * 1.6, boja: 0xffd65a, oblik: Math.random() < 0.3 ? 'kost' : 'iskra', size: 0.17, life: 0.6, sjaj: 0.7 }); } },
  fokus: { boja: 0xb48cff, radi: (E, m, n) => { const a = n * 0.42; for (const k of [0, Math.PI]) E.cestica({ veza: m, x: Math.cos(a + k) * 0.75, y: 0.75 + Math.sin(a * 2 + k) * 0.2, z: Math.sin(a + k) * 0.75, boja: 0xc9a6ff, size: 0.2, life: 0.5, sjaj: 0.9, rast: -0.7 }); } },
  vodohod: { boja: 0x7fd8ff, radi: (E, m) => { const [x, z] = oko(0.4); E.cestica({ veza: m, x, y: 0.05, z, vy: 1.1, boja: 0xbfeaff, oblik: 'kap', size: 0.11, life: 0.6, sjaj: 0.4, a: 0.8 }); } },
  pjesma: { boja: 0xff8fb1, radi: (E, m, n) => { if (n % 3) return; const [x, z] = oko(0.8); E.cestica({ veza: m, x, y: 0.4, z, vy: 0.8, njise: 0.7, boja: [0xff8fb1, 0xffce4a, 0x8fd0ff][(n / 3) % 3], oblik: 'nota', size: 0.24, life: 1.4, sjaj: 0.4 }); } },
  tragac: { boja: 0xd2a93f, radi: (E, m) => { const [x, z] = oko(0.5); E.cestica({ veza: m, x, y: slucajno(0.4, 1.2), z, vy: 0.3, boja: 0xffd76a, oblik: 'iskra', size: 0.14, life: 0.7, treperi: 0.8 }); } },
  v_nos: { boja: 0xffce4a, radi: (E, m, n) => { const a = n * 0.3; for (let i = 0; i < 2; i++) E.cestica({ veza: m, x: Math.cos(a + i * Math.PI), y: 1.1, z: Math.sin(a + i * Math.PI), vy: -0.35, boja: 0xffe08a, size: 0.2, life: 0.8, sjaj: 0.9, oblik: 'iskra' }); } },
  v_raketa: { boja: 0xff9d5c, vrpca: [0xffce4a, 0xff7a3a, 0xff5fa0], radi: (E, m) => { const [x, z] = oko(0.25); E.cestica({ x: m.position.x + x, y: m.position.y + 0.15, z: m.position.z + z, vy: -1.4, boja: Math.random() < 0.5 ? 0xffce4a : 0xff7a3a, size: 0.34, life: 0.45, rast: -0.7, sjaj: 0.85 }); } },
  v_zov: { boja: 0x8fb6ff, radi: (E, m, n) => { const [x, z] = oko(0.7); E.cestica({ veza: m, x, y: 0.1, z, vy: 1, boja: n % 2 ? 0x9fc0ff : 0xffffff, oblik: n % 5 ? 'tocka' : 'sapa', size: 0.2, life: 1, sjaj: 0.7 }); } },
  v_led: { boja: 0xa8e4ff, vrpca: [0xe8fbff, 0x9fdcff], radi: (E, m) => { const [x, z] = oko(0.6); E.cestica({ x: m.position.x + x, y: m.position.y + slucajno(0, 1), z: m.position.z + z, vy: 0.15, njise: 0.5, boja: 0xe6f8ff, oblik: 'pahulja', size: 0.17, life: 1.2, sjaj: 0.5, vr: 1.5 }); } },
  v_srce: { boja: 0xff6f9c, radi: (E, m, n) => { const a = n * 0.5; E.cestica({ veza: m, x: Math.cos(a) * 0.7, y: 0.2, z: Math.sin(a) * 0.7, vy: 1, boja: n % 2 ? 0xff7fa8 : 0xffd0de, oblik: 'srce', size: 0.2, life: 1, sjaj: 0.5 }); } },
};

export class Trenuci {
  constructor(game) {
    this.g = game;
    this.aure = new Map(); // `${pas}|${moć}` → { mesh, def, do, n, sat }
    this.trza = 0; // podrhtavanje kamere
    this.faza = 0;
    this.sirina = 0; // koliko je vidno polje šire (zalet, trk)
    this.mokar = -99;
    this.spavaT = 0;
    this.dahT = 0;
    this.zanimaT = 0;
    this.zanima = null;
    this.niz = { n: 0, t: -9 };
    this.osnovniKut = game.camera.fov;
    this.poveziPsa(game.dog, true);
  }

  get E() {
    return this.g.effects;
  }

  tocka(m = this.g.dog, dy = 0.1) {
    return V(m.position.x, m.position.y + dy, m.position.z);
  }

  // korak šape javlja sam pas (pas-zivot.js), za mene i za prijatelje
  poveziPsa(mesh, moj = false) {
    mesh.userData.naKorak = (key, trk) => this.korak(mesh, key, trk, moj);
  }

  trzni(jako) {
    if (!this.E.manjePokreta) this.trza = Math.min(1, this.trza + jako);
  }

  // ---------------------------------------------------------------- koraci, doskok, lavež
  tloPod(x, z) {
    const g = this.g;
    const w = g.world;
    const t = podloga({
      region: g.region,
      zoneId: g.zvuk?.zoneId,
      cesta: cestaNa(w.roads, x, z),
      blato: !!w.isMud?.(x, z),
      daske: !!(w.supportAt && w.supportAt(x, z, g.pos.y, 0.4) > -Infinity && g.region !== 'brod'),
    });
    return TLO[t === 'staza' && g.region === 'papuk' ? 'snijeg' : t] || TLO.trava;
  }

  korak(mesh, key, trk, moj) {
    const g = this.g;
    if (!mesh.visible || (moj && (g.mounted || !g.grounded))) return;
    if (!moj && mesh.position.distanceToSquared(g.pos) > 900) return;
    const s = mesh.userData.size || 1;
    const ry = mesh.rotation.y;
    const naprijed = (key[0] === 'f' ? 0.42 : -0.26) * s;
    const bok = (key[1] === 'l' ? -0.14 : 0.14) * s;
    const x = mesh.position.x + Math.sin(ry) * naprijed + Math.cos(ry) * bok;
    const z = mesh.position.z + Math.cos(ry) * naprijed - Math.sin(ry) * bok;
    const y = mesh.position.y;
    if (moj && g.moci?.poVodi && g.world.isWater(x, z)) {
      const led = g.moci.efekti.some((e) => e.led);
      this.E.ring(V(x, y, z), led ? 0xdff6ff : 0xbfeaff, led ? 0.5 : 0.35, led ? 1.6 : 0.8, { puni: led ? 0.9 : 0.1, rast: led ? 1.5 : 3.4, sjaj: 0.4 });
      if (led) this.E.burst(V(x, y + 0.1, z), 0xe6f8ff, 3, 1, { oblik: 'pahulja', gravity: 2, life: 0.7, size: 0.13 });
      return;
    }
    const T = this.tloPod(x, z);
    const mokar = moj && g.time - this.mokar < 9;
    if (T.otisak || mokar) this.E.otisak(x, y, z, ry, T.otisak ? T.trag : 0x3f3a36, 0.5, T.otisak || 5, 0.11 * s);
    if (!trk) return;
    this.E.dim(V(x, y + 0.04, z), T.boja, 1, { v: 0.7, size: 0.26, life: 0.55, a: T.a, up: 0.5, r: 0.03 });
    if (T.vlati && Math.random() < 0.4) this.E.burst(V(x, y + 0.05, z), T.vlati, 1, 1.4, { up: 1.2, gravity: 7, life: 0.5, size: 0.09, oblik: 'list', sjaj: 0, vr: 8, floor: y });
  }

  doskok(brzina, y) {
    const g = this.g;
    const p = V(g.pos.x, y + 0.06, g.pos.z);
    const T = this.tloPod(p.x, p.z);
    const j = Math.min(1, (brzina - 4) / 12);
    this.E.dim(p, T.boja, 6 + Math.round(j * 10), { v: 2 + j * 3, size: 0.32 + j * 0.25, life: 0.7, a: T.a + 0.15, up: 0.4, r: 0.25 });
    if (T.vlati) this.E.burst(p, T.vlati, 4 + Math.round(j * 10), 2.4, { up: 1.6, gravity: 8, life: 0.7, size: 0.1, oblik: 'list', sjaj: 0, vr: 8, floor: p.y - 0.06 });
    if (j > 0.35) {
      this.E.ring(p, T.boja, 0.7, 0.5, { rast: 3.4, sjaj: 0.2, jako: 0.7 });
      this.trzni(j * 0.35);
    }
  }

  skok() {
    this.E.dim(this.tocka(this.g.dog, 0.05), this.tloPod(this.g.pos.x, this.g.pos.z).boja, 4, { v: 1.5, size: 0.28, life: 0.5, a: 0.4, up: 0.3 });
  }

  laj(mesh, jako = 1, boja = 0xffe0a0) {
    mesh.userData.reagiraj?.('laj');
    const s = mesh.userData.size || 1;
    const ry = mesh.rotation.y;
    const p = V(mesh.position.x + Math.sin(ry) * 0.75 * s, mesh.position.y + 0.85 * s, mesh.position.z + Math.cos(ry) * 0.75 * s);
    for (let i = 0; i < 3; i++) this.E.luk(p, ry, boja, 1.6 * jako + i * 0.5, 0.42, i * 0.07);
  }

  // ---------------------------------------------------------------- skupljanje i nagrade
  // Kost ili poslastica odleti psu u luku; brzo skupljanje zaredom zvuči sve više.
  pokupi(pos, oblik = 'kost', boja = 0xffe2a0) {
    const g = this.g;
    this.niz.n = g.time - this.niz.t < 2.2 ? Math.min(9, this.niz.n + 1) : 0;
    this.niz.t = g.time;
    this.E.burst(pos, boja, 14, 2.6, { up: 1.6, gravity: 4, life: 0.7, size: 0.14 });
    this.E.ring(V(pos.x, pos.y - 0.35, pos.z), boja, 0.35, 0.45);
    this.E.leti(pos, g.dog, { boja, oblik, gotovo: () => {
      this.E.burst(this.tocka(g.dog, 0.75), boja, 8, 1.8, { up: 0.8, gravity: 1, life: 0.5, size: 0.12 });
    } });
    g.dog.userData.reagiraj?.('uho');
    const n = this.niz.n;
    if (n > 0) g.audio.tone(660 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][n] / 12), 0.12, 'triangle', 0.1, 0.12);
  }

  skrinja(pos) {
    const E = this.E;
    E.stup(pos, 0xffce5a, { r: 0.7, h: 7, life: 2.4 });
    E.bljesak(V(pos.x, pos.y + 0.7, pos.z), 0xffe08a, 4, 0.5);
    E.ring(pos, 0xffce5a, 0.8, 0.8);
    E.izvor(1.1, 0.04, () => E.cestica({ x: pos.x + slucajno(-0.25, 0.25), y: pos.y + 0.6, z: pos.z + slucajno(-0.2, 0.2), vx: slucajno(-1.6, 1.6), vy: slucajno(3, 5.5), vz: slucajno(-1.6, 1.6), gravity: 8, life: 1.2, boja: Math.random() < 0.7 ? 0xffd34f : 0xfff3cf, jako: 1.3, oblik: Math.random() < 0.4 ? 'zvijezda' : 'iskra', size: 0.22, sjaj: 0.6, vr: 6, floor: pos.y + 0.05 }));
    this.veseliSe();
  }

  // stup u boji rijetkosti; red 0–7 (oprema-podaci.js)
  plijen(red, boja) {
    const E = this.E;
    const p = this.tocka(this.g.dog, 0);
    if (red < 2) return;
    E.stup(p, boja, { r: 0.45 + red * 0.09, h: 5 + red * 1.6, life: 1.2 + red * 0.28, jako: 0.6 + red * 0.06, veza: this.g.dog });
    E.ring(p, boja, 0.7 + red * 0.12, 0.7);
    if (red >= 3) E.burst(V(p.x, p.y + 1.1, p.z), boja, 10 + red * 6, 2.5 + red * 0.4, { up: 2, gravity: 3, life: 1.2, oblik: red >= 4 ? 'zvijezda' : null, size: 0.18 });
    if (red >= 4) {
      this.spirala(this.g.dog, [boja, 0xffffff], 1.4);
      this.veseliSe();
      this.trzni(0.2);
    }
  }

  veseliSe() {
    this.g.dog.userData.reagiraj?.('veselje');
  }

  // dvije niti šapica i iskri koje se penju oko psa
  spirala(mesh, boje, traje = 1.6, oblik = 'sapa', visina = 2.8) {
    const E = this.E;
    let n = 0;
    E.izvor(traje, 0.022, (e, u) => {
      n++;
      for (const k of [0, Math.PI]) {
        const a = u * 15 + k;
        const r = 1.05 - u * 0.45;
        E.cestica({ veza: mesh, x: Math.cos(a) * r, y: 0.1 + u * visina, z: Math.sin(a) * r, vy: 0.25, boja: boje[n % boje.length], jako: 1.4, oblik: n % 5 === 0 ? oblik : 'tocka', size: n % 5 === 0 ? 0.3 : 0.24, life: 0.75, sjaj: n % 5 === 0 ? 0.4 : 0.85, rast: -0.5 });
      }
    });
  }

  novaRazina(r) {
    const g = this.g;
    const E = this.E;
    const p = this.tocka(g.dog, 0.05);
    const okrugla = r % 10 === 0;
    const boje = okrugla ? [0xff6f61, 0xffce4a, 0x7ac77d, 0x6cc0ff, 0xb48cff] : [0xffce4a, 0xfff0c0, 0xffa94a];
    E.stup(p, 0xffce4a, { r: 1.1, h: 14, life: 2.6, veza: g.dog });
    E.stup(p, 0xfff4d8, { r: 0.45, h: 18, life: 2, veza: g.dog, jako: 0.7 });
    E.bljesak(V(p.x, p.y + 0.8, p.z), 0xffe6a0, 6, 0.6, 0.6);
    E.kupola(p, 0xffce4a, 7, 1.1, 0.6);
    for (let i = 0; i < 3; i++) E.poslije(i * 0.16, () => E.ring(this.tocka(g.dog, 0.05), boje[i % boje.length], 1.2, 0.95, { rast: 4.2 }));
    this.spirala(g.dog, boje, 1.7);
    E.poslije(0.45, () => E.confetti(this.tocka(g.dog, 1.4)));
    if (okrugla) E.fireworks(p);
    this.trzni(0.4);
    this.sirina = Math.max(this.sirina, 5);
    this.veseliSe();
  }

  quest() {
    const g = this.g;
    const E = this.E;
    const p = this.tocka(g.dog, 0.05);
    E.confetti(V(p.x, p.y + 1.2, p.z));
    E.ring(p, 0x8fe0a0, 1.1, 0.9, { rast: 4 });
    E.stup(p, 0x9ff0b0, { r: 0.8, h: 8, life: 1.6, veza: g.dog, jako: 0.6 });
    for (let i = 0; i < 7; i++) E.poslije(0.1 + i * 0.07, () => {
      const [x, z] = oko(1.1);
      E.cestica({ veza: g.dog, x, y: 0.2, z, vy: 1.7, boja: 0xffd76a, oblik: 'zvijezda', size: 0.36, life: 1.3, sjaj: 0.3, vr: 3 });
    });
    this.veseliSe();
  }

  // ---------------------------------------------------------------- moći
  // boja je boja grane; mesh je moj pas ili pas prijatelja
  moc(id, boja, mesh = this.g.dog, { traje = 0, R = 0 } = {}) {
    const E = this.E;
    const moj = mesh === this.g.dog;
    const p = this.tocka(mesh, 0.06);
    const velika = id.startsWith('v_');
    if (velika && AURE[id]) boja = AURE[id].boja;
    E.ring(p, boja, velika ? 1.6 : 1, 0.7, { rast: velika ? 4.4 : 3 });
    E.burst(V(p.x, p.y + 0.6, p.z), boja, velika ? 34 : 18, velika ? 5 : 3.6, { up: 1.8, gravity: 2, life: 0.9 });
    E.bljesak(V(p.x, p.y + 0.7, p.z), boja, velika ? 5 : 2.8, 0.4, 0.55);
    if (velika) {
      E.kupola(p, boja, 9, 1.2, 0.8);
      E.stup(p, boja, { r: 1.2, h: 13, life: 2, veza: mesh });
      this.spirala(mesh, [boja, 0xffffff], 1.3, id === 'v_srce' ? 'srce' : id === 'v_led' ? 'pahulja' : 'sapa');
      if (moj) {
        this.trzni(0.5);
        this.sirina = Math.max(this.sirina, 6);
      }
    }
    const f = this[`fx_${id}`];
    if (f) f.call(this, p, boja, mesh, R, moj);
    const A = AURE[id];
    if (A && traje > 0) {
      this.aure.set(`${mesh.uuid}|${id}`, { mesh, A, do: this.g.time + traje, n: 0, sat: 0 });
      if (A.vrpca) E.vrpca(mesh, A.boja, { traje, boje: A.vrpca, visina: 0.62, sirina: 0.5, rep: 0.5 });
    }
  }

  fx_juris(p, boja, mesh, R, moj) {
    const E = this.E;
    for (const v of [0.3, 0.6, 0.9]) E.vrpca(mesh, boja, { traje: 0.42, visina: v, sirina: 0.16, rep: 0.3, boje: [0xffffff, boja] });
    const a = mesh.rotation.y;
    E.izvor(0.4, 0.015, () => {
      const m = mesh.position;
      const b = slucajno(-0.8, 0.8);
      E.cestica({ x: m.x + Math.cos(a) * b, y: m.y + slucajno(0.1, 1.2), z: m.z - Math.sin(a) * b, vx: -Math.sin(a) * 6, vz: -Math.cos(a) * 6, boja: 0xe6f4ff, size: 0.18, life: 0.3, a: 0.7, sjaj: 0.8 });
    });
    E.dim(p, 0xffffff, 10, { v: 2.5, size: 0.5, life: 0.6, a: 0.5 });
    if (moj) this.sirina = 12;
  }

  fx_gromki(p, boja, mesh, R, moj) {
    const E = this.E;
    const ry = mesh.rotation.y;
    const usta = V(p.x + Math.sin(ry) * 0.8, p.y + 0.8, p.z + Math.cos(ry) * 0.8);
    for (let i = 0; i < 6; i++) E.luk(usta, ry, i % 2 ? 0xffe0a0 : boja, 4 + i * 0.9, 0.7, i * 0.07);
    E.kupola(p, boja, 11, 0.9, 0.7);
    E.ring(p, 0xffe0a0, 2, 0.8, { rast: 5 });
    E.dim(p, 0xd8c7a8, 16, { v: 5, size: 0.6, life: 0.9, a: 0.45, r: 0.6 });
    if (moj) this.trzni(0.6);
  }

  // njuh: zlatni val prijeđe tlom, a iznad njega ostanu iskrice
  fx_orlovski(p, boja, mesh, R) {
    const E = this.E;
    const d = Math.min(38, R || 30);
    E.kupola(p, boja, d, 1.8, 0.9);
    for (let i = 0; i < 3; i++) E.poslije(i * 0.18, () => E.ring(p, boja, 2, 1.6, { rast: d / 2, debljina: 0.06 }));
    E.izvor(1.2, 0.02, (e, u) => {
      const a = Math.random() * PI2;
      const r = u * d * 0.7;
      const x = p.x + Math.cos(a) * r;
      const z = p.z + Math.sin(a) * r;
      E.cestica({ x, y: this.g.world.groundHeight(x, z) + 0.2, z, vy: 0.9, boja: 0xffe08a, oblik: 'iskra', size: 0.26, life: 1.1, treperi: 0.6 });
    });
  }

  fx_v_nos(p, boja, mesh, R) {
    this.fx_orlovski(p, 0xffce4a, mesh, R);
  }

  fx_magnet(p, boja, mesh, R) {
    const E = this.E;
    E.kupola(p, 0xffce4a, Math.min(16, R || 14), 0.9, 0.6);
    E.izvor(1.6, 0.012, () => {
      const [x, z] = oko(slucajno(2.5, 6));
      E.cestica({ veza: mesh, x, y: slucajno(0.1, 2), z, vx: -x * 1.7 - z, vz: -z * 1.7 + x, vy: -0.2, boja: 0xffd65a, size: 0.2, life: 0.6, sjaj: 0.8, oblik: 'iskra' });
    });
  }

  fx_superskok(p, boja, mesh, R, moj) {
    const E = this.E;
    E.ring(p, 0xffffff, 1, 0.6, { rast: 5 });
    E.dim(p, 0xffffff, 18, { v: 4.5, size: 0.6, life: 0.8, a: 0.5, r: 0.4 });
    E.stup(p, boja, { r: 0.7, h: 11, life: 0.9 });
    E.vrpca(mesh, boja, { traje: 1.4, visina: 0.5, sirina: 0.6, rep: 0.6, boje: [0xffffff, boja, 0xffce4a] });
    E.izvor(0.8, 0.015, () => E.cestica({ x: mesh.position.x + slucajno(-0.2, 0.2), y: mesh.position.y, z: mesh.position.z + slucajno(-0.2, 0.2), vy: -2, boja: Math.random() < 0.5 ? 0xffce4a : 0xff8a4a, size: 0.4, life: 0.5, rast: -0.7, sjaj: 0.9 }));
    if (moj) {
      this.trzni(0.4);
      this.sirina = 9;
    }
  }

  fx_v_raketa(p, boja, mesh, R, moj) {
    this.fx_superskok(p, 0xff9d5c, mesh, R, moj);
    this.E.confetti(V(p.x, p.y + 1, p.z));
  }

  fx_vodohod(p, boja, mesh) {
    this.E.splash(p);
    this.spirala(mesh, [0xbfeaff, 0x7fc8ff], 0.9, 'kap', 1.4);
  }

  fx_v_led(p) {
    this.E.burst(V(p.x, p.y + 0.6, p.z), 0xe6f8ff, 40, 5, { oblik: 'pahulja', up: 1.6, gravity: 1.4, life: 1.8, size: 0.24 });
  }

  fx_krtica(p, boja, mesh, R, moj) {
    this.E.dim(p, 0x7a5634, 14, { v: 3, size: 0.6, life: 0.9, a: 0.6, r: 0.5 });
    this.E.burst(p, 0x6b4a2c, 20, 3.4, { up: 3, size: 0.13, sjaj: 0 });
    if (moj) this.trzni(0.5);
  }

  fx_sidro(p, boja, mesh) {
    const E = this.E;
    E.stup(p, boja, { r: 0.7, h: 5, life: 1.2 });
    this.spirala(mesh, [boja, 0xffffff], 0.7, 'sapa', 1.8);
    E.ring(p, boja, 1.6, 0.8, { rast: 0.2, debljina: 0.35 }); // val se skuplja prema psu
  }

  fx_pjesma(p, boja, mesh, R) {
    const E = this.E;
    E.kupola(p, boja, Math.min(20, R || 14), 1.5, 0.6);
    let n = 0;
    E.izvor(1.5, 0.05, () => {
      const [x, z] = oko(slucajno(0.4, 1.4));
      E.cestica({ veza: mesh, x, y: 0.5, z, vx: x, vz: z, vy: 1.6, njise: 1, boja: [0xff8fb1, 0xffce4a, 0x8fd0ff, 0xb48cff][n++ % 4], oblik: 'nota', size: 0.34, life: 1.7, sjaj: 0.35 });
    });
  }

  fx_v_zov(p, boja, mesh, R) {
    this.fx_pjesma(p, 0x8fb6ff, mesh, R);
    for (let i = 0; i < 4; i++) this.E.poslije(i * 0.22, () => this.E.ring(this.tocka(mesh, 0.05), 0x9fc0ff, 1.5, 1.2, { rast: 7 }));
  }

  fx_fokus(p, boja, mesh) {
    for (let i = 0; i < 3; i++) this.E.poslije(i * 0.13, () => this.E.ring(this.tocka(mesh, 0.1 + i * 0.4), boja, 2.2, 0.5, { rast: 0.25, debljina: 0.2 }));
  }

  fx_tragac(p, boja) {
    this.E.kupola(p, boja, 12, 1, 0.7);
  }

  // njuškanje (F): val mirisa po tlu
  njuh() {
    const p = this.tocka(this.g.dog, 0.06);
    this.E.ring(p, 0x7fd8e0, 1.2, 1.1, { rast: 9, debljina: 0.12, jako: 0.7 });
    this.E.kupola(p, 0x7fd8e0, 10, 1.1, 0.35);
    const ry = this.g.ry;
    for (let i = 0; i < 6; i++) this.E.cestica({ x: p.x + Math.sin(ry) * slucajno(0.8, 1.8) + slucajno(-0.4, 0.4), y: p.y + 0.1, z: p.z + Math.cos(ry) * slucajno(0.8, 1.8) + slucajno(-0.4, 0.4), vx: -Math.sin(ry) * 0.6, vz: -Math.cos(ry) * 0.6, vy: 0.5, boja: 0xaef0f0, size: 0.3, life: 1, a: 0.6, oblik: 'dim', rast: 0.8, sjaj: 0.4 });
  }

  // ---------------------------------------------------------------- pas: pogled, san, dah
  stoZanima() {
    const g = this.g;
    if (g.sugovornik && g.ui.dialogueOpen) return this.visoko(g.sugovornik, 1.5);
    let naj = null;
    let d = 5.5;
    const probaj = (m, dy, doMetara = 5.5) => {
      const u = Math.hypot(m.position.x - g.pos.x, m.position.z - g.pos.z);
      if (u < Math.min(d, doMetara) && u > 0.7) {
        d = u;
        naj = this.visoko(m, dy);
      }
    };
    for (const r of g.remotes.values()) if (r.mesh.visible) probaj(r.mesh, 0.9);
    for (const n of g.npcs) if (n.mesh.visible && n.region === g.region) probaj(n.mesh, 1.5);
    for (const l of [g.bones, g.treatPicks]) for (const b of l) if (b.mesh && !b.taken && b.region === g.region) probaj(b.mesh, 0, 4);
    if (g.pet?.mesh.visible && !naj) probaj(g.pet.mesh, 0.4, 3);
    return naj;
  }

  visoko(m, dy) {
    return V(m.position.x, m.position.y + dy, m.position.z);
  }

  /** Dodatno stanje za model psa: kamo gleda i kako se osjeća. */
  stanjePsa(dt) {
    this.zanimaT -= dt;
    if (this.zanimaT <= 0) {
      this.zanimaT = 0.25;
      const prije = this.zanima;
      this.zanima = this.stoZanima();
      if (this.zanima && !prije) this.cudiDo = this.g.time + 2.5;
    }
    return { zivo: !this.g.mounted, umoran: !!this.g.izdrzljivost?.umoran, gledaj: this.zanima, izraz: this.g.time < (this.cudiDo || 0) ? 'cudi' : undefined };
  }

  usputno(mesh, dt, ledeno) {
    const g = this.g;
    const s = mesh.userData.size || 1;
    const ry = mesh.rotation.y;
    const usta = () => V(mesh.position.x + Math.sin(ry) * 0.95 * s, mesh.position.y + 0.85 * s, mesh.position.z + Math.cos(ry) * 0.95 * s);
    if (mesh.userData.spava && this.spavaT <= 0) {
      const p = usta();
      this.E.cestica({ x: p.x, y: p.y - 0.3 * s, z: p.z, vy: 0.42, vx: 0.12, njise: 0.4, boja: 0xffffff, oblik: 'zzz', size: 0.24, rast: 0.8, life: 2.4, a: 0.9, sjaj: 0 });
    }
    // dah se vidi na hladnoći
    if (ledeno && this.dahT <= 0) {
      const p = usta();
      for (let i = 0; i < 3; i++) this.E.cestica({ x: p.x, y: p.y, z: p.z, vx: Math.sin(ry) * slucajno(0.4, 0.9), vy: slucajno(0.1, 0.35), vz: Math.cos(ry) * slucajno(0.4, 0.9), otpor: 1.5, boja: 0xffffff, oblik: 'dim', size: 0.14, rast: 2, life: 0.9, a: 0.4, sjaj: 0 });
    }
    if (mesh === g.dog && g.time - this.mokar < 7 && !g.swimming && Math.random() < dt * 9) {
      const [x, z] = oko(0.25);
      this.E.cestica({ x: mesh.position.x + x, y: mesh.position.y + 0.45, z: mesh.position.z + z, gravity: 9, boja: 0xcfeeff, oblik: 'kap', size: 0.08, life: 0.35, sjaj: 0.3 });
    }
  }

  update(dt) {
    const g = this.g;
    const t = g.time;
    this.E.postaviKvalitetu(g.platform?.gfx);
    if (g.swimming) this.mokar = t;
    // izašao iz vode i stao: otrese se sam
    if (t - this.mokar > 0.9 && t - this.mokar < 5 && this.tresao !== this.mokar && !g.emote && g.anim === 'idle' && !g.ui.dialogueOpen && !g.mounted) {
      this.tresao = this.mokar;
      g.emote = { kind: 'otresi', until: t + 1.6 };
    }
    const ledeno = g.region === 'papuk' || (g.region === 'divljina' && this.tloPod(g.pos.x, g.pos.z) === TLO.snijeg);
    this.spavaT -= dt;
    this.dahT -= dt;
    this.usputno(g.dog, dt, ledeno);
    for (const r of g.remotes.values()) if (r.mesh.visible && r.mesh.position.distanceToSquared(g.pos) < 600) this.usputno(r.mesh, dt, ledeno);
    if (this.spavaT <= 0) this.spavaT = 1.1;
    if (this.dahT <= 0) this.dahT = g.anim === 'run' ? 0.5 : 1.7;

    for (const [k, a] of this.aure) {
      const traje = a.mesh === g.dog ? g.moci?.efekti.some((e) => `${g.dog.uuid}|${e.id}` === k) : true;
      if (t > a.do || !a.mesh.parent || !traje) {
        this.aure.delete(k);
        continue;
      }
      a.sat -= dt;
      if (a.sat > 0 || !a.mesh.visible) continue;
      a.sat = 0.07 / this.E.mnozi;
      a.A.radi(this.E, a.mesh, a.n++);
    }
  }

  // kamera: širi pogled u trku i zaletu, kratko podrhtavanje
  kamera(dt) {
    const g = this.g;
    const c = g.camera;
    const v = Math.hypot(g.vel.x, g.vel.z);
    const cilj = this.E.manjePokreta || g.ui.dialogueOpen ? 0 : g.anim === 'run' || g.anim === 'jump' || g.anim === 'ride' ? Math.min(9, Math.max(0, v - 5.5) * 1.1) : 0;
    this.sirina += (cilj - this.sirina) * (1 - Math.exp(-dt * (cilj > this.sirina ? 4 : 3)));
    const kut = this.osnovniKut + this.sirina;
    if (Math.abs(c.fov - kut) > 0.02) {
      c.fov = kut;
      c.updateProjectionMatrix();
    }
    if (this.trza > 0.002) {
      this.faza += dt;
      const j = this.trza * this.trza;
      const f = this.faza;
      c.rotateX((Math.sin(f * 47) + Math.sin(f * 31 + 2)) * 0.008 * j);
      c.rotateY((Math.sin(f * 41 + 1) + Math.sin(f * 29)) * 0.008 * j);
      c.rotateZ(Math.sin(f * 37 + 3) * 0.012 * j);
      this.trza = Math.max(0, this.trza - dt * 1.7);
    }
  }

  // novi kraj: stare aure i čestice ostaju iza nas
  naKraj() {
    this.E.ocisti();
    this.zanima = null;
    this.mokar = -99;
    for (const [k, a] of this.aure) if (a.mesh !== this.g.dog) this.aure.delete(k);
  }

  dispose() {
    this.g.camera.fov = this.osnovniKut;
    this.g.camera.updateProjectionMatrix();
    this.aure.clear();
    this.E.dispose();
  }
}
