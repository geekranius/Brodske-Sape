// Skate park u Sportskom svijetu: izgled i igra. Oblik parka, pravila i botovi su u sport-skate-pravila.js,
// a vožnja, trikovi i natpisi u daskanje.js (isto kao snowboard na Papuku).
import * as THREE from 'three';
import { alat } from './divljina-mjesta.js';
import { Skup, ogradeU, slovaMesh } from './daska-svijet.js';
import { tisuce } from './daskanje.js';
import { statiSporta } from './trikovi.js';
import { rng } from './sport-logika.js';
import { pomocZa } from './sport-lakse.js';
import { POKRET_IDS } from './pokreti.js';
import {
  SKATE_PARK, OBLICI, SINE, SLOVA_PARKA, HRBAT, BINA, PRED, TRAJANJE, visinaParka, uSvijetParka, startNa, zvjezdiceZa, poredaj, pravilaParka, BotSkate,
} from './sport-skate-pravila.js';

const BETON = [0xc3c8cd, 0xb7bdc4];
const RUBNA = 0xff7a2f;

/** Sve što se u parku vidi, a ne miče: beton, rampe, ograde. U lokalnim koordinatama parka. */
export function skateMreza() {
  const S = new Skup();
  // Beton je svuda ravan, a rampe stoje na njemu. (Prije je pratio visinu rampi u poljima od 4 m
  // pa ih je prekrio ravnom kosinom: pas je vozio po rampi, a vidjelo se kao da propada.)
  const K = 4;
  for (let i = 0; i < 26; i++) for (let j = 0; j < 20; j++) {
    const x = -52 + i * K;
    const z = PRED - 2 + j * K;
    const boja = (i * 7 + j * 3) % 23 === 0 ? 0xf2c14e : (i * 5 + j * 11) % 29 === 0 ? 0x5fb0d8 : BETON[(i + j) % 2];
    S.cetiri([x, 0.02, z], [x, 0.02, z + K], [x + K, 0.02, z + K], [x + K, 0.02, z], boja);
  }
  for (const o of OBLICI) {
    const tocka = (i, j) => {
      const u = i / o.nx;
      const v = j / o.nz;
      if (o.krug) {
        const r = (o.x2 - o.x1) / 2;
        const x = (o.x1 + o.x2) / 2 + Math.sin(v * Math.PI * 2) * r * u;
        const z = (o.z1 + o.z2) / 2 + Math.cos(v * Math.PI * 2) * r * u;
        return [x, o.h(x, z) + 0.035, z];
      }
      const x = o.x1 + (o.x2 - o.x1) * u;
      const z = o.z1 + (o.z2 - o.z1) * v;
      return [x, o.h(x, z) + 0.035, z];
    };
    for (let i = 0; i < o.nx; i++) for (let j = 0; j < o.nz; j++) {
      // u krugu i ide od sredine prema van, pa je redoslijed točaka isti
      S.cetiri(tocka(i, j), tocka(i, j + 1), tocka(i + 1, j + 1), tocka(i + 1, j), o.boja(i, j));
    }
    if (o.krug) continue;
    // bočne stijene ispod sva četiri ruba
    const stijena = (p, q) => {
      if (p[1] < 0.05 && q[1] < 0.05) return;
      S.cetiri(p, q, [q[0], 0, q[2]], [p[0], 0, p[2]], o.bok);
    };
    for (let i = 0; i < o.nx; i++) for (const j of [0, o.nz]) stijena(tocka(i, j), tocka(i + 1, j));
    for (let j = 0; j < o.nz; j++) for (const i of [0, o.nx]) stijena(tocka(i, j), tocka(i, j + 1));
  }
  // stube niz binu (samo za oko: daska leti preko njih)
  for (let i = 0; i < 5; i++) {
    const h = BINA.vis * (1 - (i + 1) / 6);
    S.na(new THREE.BoxGeometry(BINA.stube / 5, h, BINA.z2 - BINA.z1), i % 2 ? 0xd9d3e2 : 0xc6bdd4, BINA.x2 + (BINA.stube / 5) * (i + 0.5), h / 2, (BINA.z1 + BINA.z2) / 2);
  }
  S.izmedu([HRBAT.x, HRBAT.vis, HRBAT.z1], [HRBAT.x, HRBAT.vis, HRBAT.z2], 0.06, 0xf4f4f4);
  ogradeU(S, SINE.filter((s) => s.vrsta !== 'rub'), (x, z, y) => [x, y, z], visinaParka);
  for (const s of SINE) if (s.vrsta === 'rub') S.izmedu([s.a[0], s.a[2] - 0.05, s.a[1]], [s.b[0], s.b[2] - 0.05, s.b[1]], 0.07, RUBNA);
  // niska ograda s prednje strane, ulaz i reflektori
  for (const s of [-1, 1]) {
    for (let x = 11; x <= 50; x += 3) S.na(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), 0x5a6470, s * x, 0.45, PRED);
    S.izmedu([s * 9, 0.9, PRED], [s * 50, 0.9, PRED], 0.05, RUBNA);
    S.na(new THREE.BoxGeometry(0.5, 10.4, 0.5), 0x23272e, s * 9, 5.2, PRED);
    for (const z of [PRED + 1, 0, 40]) {
      S.na(new THREE.CylinderGeometry(0.12, 0.18, 9, 8), 0x5a6470, s * 51, 4.5, z);
      S.na(new THREE.BoxGeometry(1.8, 0.7, 0.4), 0xfff2c0, s * 51, 9.1, z, 0, s * 0.8);
    }
  }
  return S.mreza();
}

export function skateSvijet(W, prostor) {
  const A = alat({ id: 'skate', x: prostor.x, z: prostor.z }, W);
  // sudari za psa koji hoda: svaki rub rampe viši od koraka je stijena
  const VISOKO = 0.4;
  for (const o of OBLICI) {
    if (o.krug) continue;
    const rub = (n, tocka, zid) => {
      let od = -1;
      for (let i = 0; i <= n; i++) {
        const visok = i < n && o.h(...tocka((i + 0.5) / n)) > VISOKO;
        if (visok && od < 0) od = i;
        if (!visok && od >= 0) {
          let h = 0;
          for (let k = od; k < i; k++) h = Math.max(h, o.h(...tocka((k + 0.5) / n)));
          zid((od + i) / 2 / n, (i - od) / n, h);
          od = -1;
        }
      }
    };
    const w = o.x2 - o.x1;
    const d = o.z2 - o.z1;
    for (const [z, s] of [[o.z1, -1], [o.z2, 1]]) rub(40, (t) => [o.x1 + w * t, z], (t, dio, h) => A.zid(o.x1 + w * t, z + s * 0.1, w * dio, 0.2, h));
    for (const [x, s] of [[o.x1, -1], [o.x2, 1]]) rub(40, (t) => [x, o.z1 + d * t], (t, dio, h) => A.zid(x + s * 0.1, o.z1 + d * t, 0.2, d * dio, h));
  }
  for (const s of [-1, 1]) {
    A.zid(s * 29.5, PRED, 41, 0.2, 0.9);
    A.krug(s * 9, PRED, 0.35, 5);
  }

  W.mjesto(prostor.x, prostor.z, () => {
    A.g.add(skateMreza());
    A.ploca(['SKATE PARK'], 0, 9.6, PRED - 0.28, Math.PI, 17.6, 1.6, '#d0302a');
    A.ploca(['SKATE PARK'], 0, 9.6, PRED + 0.28, 0, 17.6, 1.6, '#d0302a');
    A.g.traverse((o) => { o.userData.razmakIgnore = true; });
    return A.g;
  }, { doseg: 280, r: 66 });
}

export class Skate {
  constructor(u) {
    this.u = u;
    this.g = u.g;
    this.bodovi = new Map(u.sastav.map((i) => [i.id, 0]));
    this.gotovi = new Set();
    this.botovi = new Map();
    this.zadnje = new Map(); // gdje je tko zadnji put viđen: { x, z, y, h, v, t }, za onoga tko preuzme vožnju
    this.slao = 0;
    const i = u.sastav.indexOf(u.ja);
    this.start = (k) => startNa(k, u.sastav.length);
    this.grupa = new THREE.Group();
    this.g.scene.add(this.grupa);
    this.slova = slovaMesh(this.grupa, SLOVA_PARKA, uSvijetParka);
    this.v = this.g.daska.kreni({
      teren: { ...SKATE_PARK, ...pravilaParka(u.p.varijanta), oprost: 0.6 + 0.4 * pomocZa(u.p).sire, start: this.start(i) },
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
      const b = new BotSkate({ s: n.s, tezina: u.p.tezina, r: rng(u.sjeme + i * 7919), start: this.start(i), varijanta: u.p.varijanta });
      b.v.b.ukupno = this.bodovi.get(n.id) || 0; // tko je zamijenio igrača nastavlja s njegovim bodovima
      const gdje = this.zadnje.get(n.id);
      if (gdje) b.nastavi(gdje);
      this.botovi.set(n.id, b);
    });
    this.crtajBotove();
  }
  /** Zapamti mjesto u parku; smjer i brzina su iz pomaka, jer se pas u triku vrti. */
  vidjen(id, x, z, y, ry) {
    const t = this.g.time;
    const p = this.zadnje.get(id);
    const dt = p ? t - p.t : 0;
    if (p && dt < 0.05) return;
    const d = p ? Math.hypot(x - p.x, z - p.z) : 0;
    const isto = d > 0.1 && dt < 1;
    this.zadnje.set(id, { x, z, y, t, h: isto ? Math.atan2(x - p.x, z - p.z) : p?.h ?? ry, v: isto ? Math.min(10, d / dt) : p?.v ?? 6 });
  }
  crtajBotove(glatko = false) {
    for (const [id, b] of this.botovi) {
      const p = uSvijetParka(b.v.x, b.v.z, b.v.y + 0.2);
      this.u.bot(id, p.x, p.z, b.v.ry, { y: p.y, poza: b.v.poza, glatko, glatkoY: true });
    }
  }
  kreni() {
    this.g.daska.stoji = false;
  }
  update(dt) {
    const { u, v, g } = this;
    if (u.faza !== 'igra') return;
    const O = uSvijetParka(0, 0, 0);
    for (const n of u.sastav) {
      const P = !n.bot && n.id !== u.jaId && u.gdje(n.id);
      if (P) this.vidjen(n.id, P.x - O.x, P.z - O.z, P.y - O.y, P.ry);
    }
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
      this.vidjen(id, x, z, y, ry);
      const p = uSvijetParka(x, z, y + 0.2);
      u.bot(id, p.x, p.z, ry, { y: p.y, poza: POKRET_IDS[poza] || 'dvozi', glatkoY: true });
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
    const p = uSvijetParka(this.u.uRedu, PRED - 3, 0);
    this.g.pos.set(p.x, this.g.world.groundHeight?.(p.x, p.z) ?? p.y, p.z);
    this.g.snapCamera = true;
  }
}
