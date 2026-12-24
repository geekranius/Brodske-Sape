// Skate park u Sportskom svijetu: izgled i igra. Oblik parka, pravila i botovi su u sport-skate-pravila.js,
// a vožnja, trikovi i natpisi u daskanje.js (isto kao snowboard na Papuku).
import * as THREE from 'three';
import { alat } from './divljina-mjesta.js';
import { Skup, ogradeU, slovaMesh } from './daska-svijet.js';
import { tisuce } from './daskanje.js';
import { statiSporta } from './trikovi.js';
import { rng } from './sport-logika.js';
import { POKRET_IDS } from './pokreti.js';
import {
  SKATE_PARK, SINE, SLOVA_PARKA, RUB, VIS_RUBA, KUTIJA, HRBAT, BINA, TRAJANJE, visinaParka, uSvijetParka, startNa, zvjezdiceZa, poredaj, BotSkate,
} from './sport-skate-pravila.js';

const BETON = [0xc3c8cd, 0xb7bdc4];
const RUBNA = 0xff7a2f;

/** Ploha po visini parka: mreža nx × nz polja, s bojom po poljima. */
function ploha(S, x1, x2, z1, z2, nx, nz, boja) {
  const X = (i) => x1 + ((x2 - x1) * i) / nx;
  const Z = (j) => z1 + ((z2 - z1) * j) / nz;
  const e = 1e-3; // rub polja pripada plohi, a ne onome iza ruba
  const y = (i, j) => visinaParka(Math.max(x1 + e, Math.min(x2 - e, X(i))), Math.max(z1 + e, Math.min(z2 - e, Z(j)))) + 0.02;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    S.cetiri([X(i), y(i, j), Z(j)], [X(i), y(i, j + 1), Z(j + 1)], [X(i + 1), y(i + 1, j + 1), Z(j + 1)], [X(i + 1), y(i + 1, j), Z(j)], typeof boja === 'function' ? boja(i, j) : boja);
  }
}
/** Bočna stijena ispod ruba plohe, od točke do točke. */
function bok(S, ax, az, bx, bz, n, boja, ux = 0, uz = 0) {
  for (let i = 0; i < n; i++) {
    const p = (k) => [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
    const [x0, z0] = p(i);
    const [x1, z1] = p(i + 1);
    const h = (x, z) => visinaParka(x + ux, z + uz) + 0.02;
    S.cetiri([x0, h(x0, z0), z0], [x1, h(x1, z1), z1], [x1, 0, z1], [x0, 0, z0], boja);
  }
}

export function skateSvijet(W, prostor) {
  const A = alat({ id: 'skate', x: prostor.x, z: prostor.z }, W);
  const e = 0.01;
  // sudari za psa koji hoda: stijene rampi, bine i kutije
  for (const s of [-1, 1]) {
    A.zid(s * (RUB.x + RUB.pod + 0.1), 0, 0.2, RUB.polaX * 2, VIS_RUBA);
    for (const k of [-1, 1]) A.zid(s * (RUB.x - 0.1), k * (RUB.polaX + 0.1), RUB.pod * 2 + 0.2, 0.2, VIS_RUBA);
    A.zid(s * (RUB.polaZ + 0.1), RUB.z - 0.1, 0.2, RUB.pod * 2 + 0.2, VIS_RUBA);
    A.zid(0, s * (KUTIJA.z + 0.1), KUTIJA.x * 2 + 2, 0.2, KUTIJA.vis);
    A.zid(HRBAT.x, s > 0 ? HRBAT.z2 + 0.1 : HRBAT.z1 - 0.1, 2, 0.2, HRBAT.vis * 0.7);
    A.zid((BINA.x0 + BINA.x2) / 2 + 1.5, s > 0 ? BINA.z2 + 0.1 : BINA.z1 - 0.1, BINA.x2 - BINA.x0 - 3, 0.2, BINA.vis);
  }
  A.zid(0, RUB.z + RUB.pod + 0.1, RUB.polaZ * 2, 0.2, VIS_RUBA);
  A.zid(BINA.x2 + 0.1, (BINA.z1 + BINA.z2) / 2, 0.2, BINA.z2 - BINA.z1, BINA.vis);
  for (const s of [-1, 1]) {
    A.zid(s * 20.5, -20.6, 23, 0.2, 0.9);
    A.krug(s * 9, -20.6, 0.35, 5);
  }

  W.mjesto(prostor.x, prostor.z, () => {
    const S = new Skup();
    // betonska ploča u velikim poljima, sa šarama u boji
    ploha(S, -34, 34, -22, 26, 17, 12, (i, j) => ((i * 7 + j * 3) % 23 === 0 ? 0xf2c14e : (i * 5 + j * 11) % 29 === 0 ? 0x5fb0d8 : BETON[(i + j) % 2]));
    const sloj = (i, n) => (i >= n - 1 ? 0xe9edf0 : i % 2 ? 0x9fb4c8 : 0x8fa8c0);
    for (const s of [-1, 1]) {
      const a = s * (RUB.x - RUB.sir);
      const b = s * RUB.x;
      const [x1, x2] = s < 0 ? [b, a] : [a, b];
      ploha(S, x1, x2, -RUB.polaX + e, RUB.polaX - e, 9, 12, (i) => sloj(s < 0 ? 8 - i : i, 9));
      ploha(S, Math.min(b, s * (RUB.x + RUB.pod)), Math.max(b, s * (RUB.x + RUB.pod)), -RUB.polaX + e, RUB.polaX - e, 1, 6, 0x6f7f90);
      for (const k of [-1, 1]) bok(S, a, k * RUB.polaX, s * (RUB.x + RUB.pod - e), k * RUB.polaX, 12, 0x4f6b8a, 0, -k * 0.02);
      bok(S, s * (RUB.x + RUB.pod), -RUB.polaX, s * (RUB.x + RUB.pod), RUB.polaX, 1, 0x4f6b8a, -s * 0.02, 0);
      bok(S, s * RUB.polaZ, RUB.z - RUB.sir, s * RUB.polaZ, RUB.z + RUB.pod - e, 12, 0x4f6b8a, -s * 0.02, 0);
      // kutija u sredini i hrbat
      ploha(S, Math.min(s * KUTIJA.x, s * (KUTIJA.x + KUTIJA.rampa)), Math.max(s * KUTIJA.x, s * (KUTIJA.x + KUTIJA.rampa)), -KUTIJA.z + e, KUTIJA.z - e, 6, 1, (i) => (i % 2 ? 0xf0a35a : 0xf5b876));
      bok(S, -KUTIJA.x - KUTIJA.rampa + e, s * KUTIJA.z, KUTIJA.x + KUTIJA.rampa - e, s * KUTIJA.z, 24, 0xc46a2a, 0, -s * 0.02);
      const [h1, h2] = s < 0 ? [HRBAT.x - HRBAT.pol, HRBAT.x] : [HRBAT.x, HRBAT.x + HRBAT.pol];
      ploha(S, h1, h2, HRBAT.z1 + e, HRBAT.z2 - e, 7, 1, (i) => (i % 2 ? 0x8ccf8a : 0x79bd78));
      bok(S, HRBAT.x - HRBAT.pol, s < 0 ? HRBAT.z1 : HRBAT.z2, HRBAT.x + HRBAT.pol, s < 0 ? HRBAT.z1 : HRBAT.z2, 16, 0x3f7f4a, 0, -s * 0.02);
      bok(S, BINA.x0 + e, s < 0 ? BINA.z1 : BINA.z2, BINA.x2 - e, s < 0 ? BINA.z1 : BINA.z2, 10, 0x7a5a94, 0, -s * 0.02);
    }
    ploha(S, -RUB.polaZ + e, RUB.polaZ - e, RUB.z - RUB.sir, RUB.z, 10, 9, (i, j) => sloj(j, 9));
    ploha(S, -RUB.polaZ + e, RUB.polaZ - e, RUB.z, RUB.z + RUB.pod, 6, 1, 0x6f7f90);
    bok(S, -RUB.polaZ, RUB.z + RUB.pod, RUB.polaZ, RUB.z + RUB.pod, 1, 0x4f6b8a, 0, -0.02);
    ploha(S, -KUTIJA.x, KUTIJA.x, -KUTIJA.z + e, KUTIJA.z - e, 1, 1, 0xffd08a);
    ploha(S, BINA.x0, BINA.x1, BINA.z1 + e, BINA.z2 - e, 4, 1, (i) => (i % 2 ? 0xb79ad0 : 0xa988c6));
    ploha(S, BINA.x1, BINA.x2, BINA.z1 + e, BINA.z2 - e, 2, 2, (i, j) => ((i + j) % 2 ? 0xcdb8e0 : 0xbfa6d6));
    // stube niz binu (samo za oko: daska leti preko njih)
    for (let i = 0; i < 5; i++) {
      const h = BINA.vis * (1 - (i + 1) / 6);
      S.na(new THREE.BoxGeometry(BINA.stube / 5, h, BINA.z2 - BINA.z1), i % 2 ? 0xd9d3e2 : 0xc6bdd4, BINA.x2 + (BINA.stube / 5) * (i + 0.5), h / 2, (BINA.z1 + BINA.z2) / 2);
    }
    // obojeni rub hrpta i ograde
    S.izmedu([HRBAT.x, HRBAT.vis, HRBAT.z1], [HRBAT.x, HRBAT.vis, HRBAT.z2], 0.06, 0xf4f4f4);
    ogradeU(S, SINE.filter((s) => s.vrsta !== 'rub'), (x, z, y) => [x, y, z], visinaParka);
    for (const s of SINE) if (s.vrsta === 'rub') S.izmedu([s.a[0], s.a[2] - 0.05, s.a[1]], [s.b[0], s.b[2] - 0.05, s.b[1]], 0.07, RUBNA);
    // niska ograda s prednje strane i ulaz
    for (const s of [-1, 1]) {
      for (let x = 11; x <= 32; x += 3) S.na(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), 0x5a6470, s * x, 0.45, -20.6);
      S.izmedu([s * 9, 0.9, -20.6], [s * 32, 0.9, -20.6], 0.05, RUBNA);
      S.na(new THREE.BoxGeometry(0.5, 6.6, 0.5), 0x23272e, s * 9, 3.3, -20.6);
      // reflektori
      for (const z of [-20, 24]) {
        S.na(new THREE.CylinderGeometry(0.12, 0.18, 8, 8), 0x5a6470, s * 33, 4, z);
        S.na(new THREE.BoxGeometry(1.8, 0.7, 0.4), 0xfff2c0, s * 33, 8.1, z, 0, s * 0.8);
      }
    }
    A.g.add(S.mreza());
    A.ploca(['SKATE PARK'], 0, 5.8, -20.88, Math.PI, 17.6, 1.6, '#d0302a');
    A.ploca(['SKATE PARK'], 0, 5.8, -20.32, 0, 17.6, 1.6, '#d0302a');
    A.g.traverse((o) => { o.userData.razmakIgnore = true; });
    return A.g;
  }, { doseg: 260, r: 42 });
}

export class Skate {
  constructor(u) {
    this.u = u;
    this.g = u.g;
    this.bodovi = new Map(u.sastav.map((i) => [i.id, 0]));
    this.gotovi = new Set();
    this.botovi = new Map();
    this.slao = 0;
    const i = u.sastav.indexOf(u.ja);
    this.start = (k) => startNa(k, u.sastav.length);
    this.grupa = new THREE.Group();
    this.g.scene.add(this.grupa);
    this.slova = slovaMesh(this.grupa, SLOVA_PARKA, uSvijetParka);
    this.v = this.g.daska.kreni({
      teren: { ...SKATE_PARK, start: this.start(i) },
      uSvijet: uSvijetParka,
      stati: statiSporta(u.ja.s),
      naDogadaj: (d) => {
        if (d.tip === 'slovo') this.slova[d.i].visible = false;
      },
    });
    this.dodajBotove();
  }
  dodajBotove() {
    const u = this.u;
    if (!u.voditelj) return;
    u.sastav.forEach((n, i) => {
      if (!n.bot || this.botovi.has(n.id)) return;
      const b = new BotSkate({ s: n.s, tezina: u.p.tezina, r: rng(u.sjeme + i * 7919), start: this.start(i) });
      b.v.b.ukupno = this.bodovi.get(n.id) || 0; // tko je zamijenio igrača nastavlja s njegovim bodovima
      this.botovi.set(n.id, b);
    });
    this.crtajBotove();
  }
  crtajBotove(glatko = false) {
    for (const [id, b] of this.botovi) {
      const p = uSvijetParka(b.v.x, b.v.z, b.v.y + 0.2);
      this.u.bot(id, p.x, p.z, b.v.ry, { y: p.y, poza: b.v.poza, glatko });
    }
  }
  kreni() {
    this.g.daska.stoji = false;
  }
  update(dt) {
    const { u, v, g } = this;
    if (u.faza !== 'igra') return;
    for (const b of this.botovi.values()) if (u.t < TRAJANJE) b.korak(Math.min(dt, 0.1));
    this.crtajBotove(true);
    if (u.t >= TRAJANJE && !this.kraj) {
      this.kraj = true;
      this.bodovi.set(u.jaId, v.zavrsi());
      g.daska.stoji = true;
      this.gotovi.add(u.jaId);
      u.posalji({ f: v.b.ukupno });
    }
    if (!this.kraj) this.bodovi.set(u.jaId, v.b.ukupno);
    for (const [id, b] of this.botovi) this.bodovi.set(id, this.kraj ? b.v.zavrsi() : b.v.b.ukupno);
    if (g.time - this.slao > 0.12 && !this.kraj) {
      this.slao = g.time;
      const r = (n) => Math.round(n * 100) / 100;
      const d = { b: v.b.ukupno };
      if (this.botovi.size) d.v = [...this.botovi].map(([id, { v: q }]) => [id, r(q.x), r(q.z), r(q.y), r(q.ry), POKRET_IDS.indexOf(q.poza), q.b.ukupno]);
      u.posalji(d);
    }
    // voditelj čeka zadnju kombinaciju ostalih, ali ne dulje od dvije sekunde
    if (this.kraj && u.voditelj && (u.sastav.every((n) => n.bot || this.gotovi.has(n.id)) || u.t > TRAJANJE + 2)) {
      u.zavrsi({ l: poredaj(u.sastav.map((n) => [n.id, this.bodovi.get(n.id) || 0])) });
    }
  }
  ponovi(kome) {
    if (this.gotovi.has(this.u.jaId)) this.u.posalji({ f: this.bodovi.get(this.u.jaId) }, kome);
  }
  primi(od, d) {
    const u = this.u;
    if (!u.voditelj && this.botovi.size) this.botovi.clear(); // vođenje je preuzeo netko drugi, pa i botove
    if (Number.isFinite(d?.f)) {
      this.bodovi.set(od, d.f);
      this.gotovi.add(od);
    } else if (Number.isFinite(d?.b) && !this.gotovi.has(od)) this.bodovi.set(od, d.b);
    if (Array.isArray(d?.v) && od === u.voditeljId) for (const [id, x, z, y, ry, poza, b] of d.v) {
      if (!u.natjecatelj(id)?.bot) continue;
      const p = uSvijetParka(x, z, y + 0.2);
      u.bot(id, p.x, p.z, ry, { y: p.y, poza: POKRET_IDS[poza] || 'dvozi' });
      this.bodovi.set(id, b);
    }
  }
  otisao(id) {
    this.u.uBota(id);
    this.dodajBotove();
  }
  postaoVoditelj() {
    this.dodajBotove();
  }
  hud() {
    const { u } = this;
    const l = poredaj([...this.bodovi]);
    const ja = l.findIndex(([id]) => id === u.jaId);
    const jos = Math.max(0, Math.ceil(TRAJANJE - u.t));
    const vrijeme = `${Math.floor(jos / 60)}:${String(jos % 60).padStart(2, '0')}`;
    if (l.length < 2) return { b: tisuce(this.bodovi.get(u.jaId)), m: `još ${vrijeme}` };
    const drugi = l[ja ? 0 : 1];
    return { b: tisuce(this.bodovi.get(u.jaId)), m: `${ja + 1}. mjesto · ${u.natjecatelj(drugi[0]).ime} ${tisuce(drugi[1])} · još ${vrijeme}` };
  }
  ishod(rez) {
    const { u } = this;
    const l = Array.isArray(rez.l) ? rez.l : [];
    const i = l.findIndex(([id]) => id === u.jaId);
    const rezultat = l[i]?.[1] || 0;
    if (l.length < 2) {
      const n = zvjezdiceZa(rezultat);
      return { zvjezdice: n, rezultat, opis: `${tisuce(rezultat)} bodova.` };
    }
    return { mjesto: i + 1, od: l.length, rezultat, opis: `${l.map(([id, b], k) => `${k + 1}. ${u.natjecatelj(id)?.ime || '?'} ${tisuce(b)}`).join(' · ')}.` };
  }
  ugasi() {
    this.g.daska.ugasi();
    this.grupa.removeFromParent();
    // pas ostane ispred ulaza, a ne usred rampe
    const p = uSvijetParka(this.u.uRedu, -24, 0);
    this.g.pos.set(p.x, this.g.world.groundHeight?.(p.x, p.z) ?? p.y, p.z);
    this.g.snapCamera = true;
  }
}
