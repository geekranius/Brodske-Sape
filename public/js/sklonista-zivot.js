// Život u dvorištima Doline skloništa: psi se međusobno love, skaču, njuškaju i drijemaju zajedno,
// a njegovatelji ih hrane, četkaju, bacaju im lopticu, vode u šetnju i zalijevaju cvijeće.
import * as THREE from 'three';
import { createHuman, makeNameTag } from './models.js';
import { spojiLik, oslobodi } from './spoji.js';
import { naParceli } from './sklonista-sadrzaj.js';

const slucajno = (a, b) => a + Math.random() * (b - a);
const od = (l) => l[Math.floor(Math.random() * l.length)];
const LJUDI = [
  ['Luka', { shirt: 0x3f8f8b, pants: 0x3d4a5c, skin: 0xe2b48f, hair: 0x3a2a1e, apron: 0xf2c14e }],
  ['Maja', { shirt: 0xe07a5f, pants: 0x4a5a78, skin: 0xd8a179, hair: 0x7a3b1c, apron: 0xf5efe2 }],
  ['Ivan', { shirt: 0x5a7dbf, pants: 0x4d4036, skin: 0xc98f6a, hair: 0x1e1a18, hat: 0xe0c070, apron: 0x7fae5a }],
  ['Petra', { shirt: 0x9a6bbf, pants: 0x3a4f5a, skin: 0xf0c8a4, hair: 0xd8a850, apron: 0xf5efe2 }],
  ['Josip', { shirt: 0x6a9a4a, pants: 0x5a4a3a, skin: 0xd9a98a, hair: 0x8a8a8a, hat: 0x7a8f5a, apron: 0xe07a3f }],
  ['Lana', { shirt: 0xf2a541, pants: 0x40566a, skin: 0xb9805a, hair: 0x2a1c16, apron: 0x6fc0b8 }],
];
const RADI = { hrani: 'dijeli obrok', cetka: 'četka dlaku', lopta: 'baca lopticu', cvijece: 'zalijeva cvijeće', mazi: 'mazi i tješi', setnja: 'vodi pse u šetnju' };

/** Slobodno mjesto u dvorištu, barem `min` metara od točke. */
export function slobodno(world, p, bliz = null, min = 0) {
  for (let i = 0; i < 25; i++) {
    const q = naParceli(p, slucajno(5.5, 25), slucajno(-8.5, 9));
    if (bliz && Math.hypot(q.x - bliz.x, q.z - bliz.z) < min) continue;
    if (!world.isBlocked(q.x, q.z, 0.7, 0)) return q;
  }
  return naParceli(p, 12, 0);
}

// ------------------------------------------------------------------ igra dvaju pasa
export class Druzenje {
  constructor(sk, a, b, vrsta) {
    Object.assign(this, { sk, a, b, vrsta, t: 0, faza: 0, kraj: { juri: slucajno(9, 16), skaci: 7, njuskaj: 5, drijem: 22 }[vrsta] });
    a.zadatak = { x: a.x, z: a.z, v: 2 };
    b.zadatak = { x: b.x, z: b.z, v: 2 };
    this.za = a.zadatak;
    this.zb = b.zadatak;
  }
  update(dt) {
    const { a, b, za, zb } = this;
    this.t += dt;
    if (a.zadatak !== za || b.zadatak !== zb || this.t > this.kraj) return this.gotovo();
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    if (this.vrsta === 'juri') {
      if (!this.cilj || Math.hypot(this.cilj.x - a.x, this.cilj.z - a.z) < 0.7 || a.zapeo) this.cilj = slobodno(this.sk.world, a.parcela, a, 7);
      Object.assign(za, { x: this.cilj.x, z: this.cilj.z, v: 5.6, stani: 0.3 });
      Object.assign(zb, { x: a.x, z: a.z, v: 5.9, stani: 1.1 });
      if (d < 1.4 && this.t - this.faza > 3) {
        // uhvaćen! sada drugi bježi
        this.faza = this.t;
        a.skok = 1;
        this.cilj = null;
        [this.a, this.b, this.za, this.zb] = [b, a, zb, za];
      }
      return true;
    }
    const sx = (a.x + b.x) / 2;
    const sz = (a.z + b.z) / 2;
    const r = { skaci: 0.95, njuskaj: 0.75, drijem: 0.55 }[this.vrsta];
    const n = d || 1;
    for (const [p, z, q] of [[a, za, b], [b, zb, a]]) {
      const k = p === a ? 1 : -1;
      z.x = sx + (((a.x - b.x) / n) * r * k);
      z.z = sz + (((a.z - b.z) / n) * r * k);
      z.v = 2.4;
      z.stani = 0.35;
      z.gledaj = q;
    }
    if (this.vrsta === 'skaci') {
      const red = Math.floor(this.t * 1.1) % 2 === 0;
      za.poza = red ? 'poklon' : null;
      zb.poza = red ? null : 'poklon';
      if (d < 2.4) for (const p of red ? [b] : [a]) if (p.skok <= 0) p.skok = 0.5;
    } else if (this.vrsta === 'drijem') za.poza = zb.poza = 'lie';
    return true;
  }
  gotovo() {
    for (const [p, z] of [[this.a, this.za], [this.b, this.zb]]) if (p.zadatak === z) p.zadatak = null;
    return false;
  }
}

// ------------------------------------------------------------------ njegovatelj
export class Njegovatelj {
  constructor(sk, parcela, skloniste) {
    this.sk = sk;
    this.parcela = parcela;
    this.skloniste = skloniste;
    const [ime, look] = LJUDI[parcela.i % LJUDI.length];
    this.ime = ime;
    this.mesh = createHuman({ id: 'njega' + parcela.i, look });
    const P = this.mesh.userData.parts;
    spojiLik(this.mesh, [P.body, P.head, P.armL, P.armR]);
    const tag = makeNameTag(ime, '#bff0c8');
    tag.position.y = 2.35;
    this.mesh.add(tag);
    this.kanta = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshLambertMaterial({ color: 0xff6b5a }));
    this.kanta.visible = false;
    const q = naParceli(parcela, 25.4, 1.8);
    this.mesh.position.set(q.x, 0, q.z);
    sk.g.scene.add(this.mesh, this.kanta);
    this.ry = Math.atan2(-parcela.s, 0);
    this.red = [];
    this.posao = null;
    this.t = 0;
    this.sat = Math.random() * 9;
  }
  get x() {
    return this.mesh.position.x;
  }
  get z() {
    return this.mesh.position.z;
  }
  get radi() {
    return RADI[this.posao] || 'pazi na pse';
  }
  makni() {
    this.pustiPse();
    oslobodi(this.mesh);
    this.mesh.removeFromParent();
    this.kanta.removeFromParent();
  }
  pustiPse() {
    for (const [a, z] of this.psi || []) if (a.zadatak === z) {
      a.zadatak = null;
      a.kuci(); // ako je šetnja prekinuta na aleji
    }
    this.psi = [];
    this.kanta.visible = false;
  }
  uzmi(n, blizu = this) {
    const slob = this.sk.slobodniPsi(this.parcela).sort((a, b) => Math.hypot(a.x - blizu.x, a.z - blizu.z) - Math.hypot(b.x - blizu.x, b.z - blizu.z)).slice(0, n);
    this.psi = slob.map((a) => [a, (a.zadatak = { x: a.x, z: a.z, v: 3 })]);
    return this.psi;
  }
  novi() {
    this.pustiPse();
    if (!this.red.length) this.red = ['hrani', 'lopta', 'cetka', 'cvijece', 'lopta', 'mazi', 'setnja'].sort(() => Math.random() - 0.5);
    this.posao = this.red.pop();
    this.t = 0;
    this.faza = 0;
    this.zapeo = 0;
    const p = this.parcela;
    if (this.posao === 'hrani') this.cilj = naParceli(p, 17.8, 13);
    else if (this.posao === 'cvijece') this.cilj = naParceli(p, 25.3, od([-6.2, -4, 4, 6.2]));
    else if (this.posao === 'lopta') this.cilj = naParceli(p, 13, od([-1, 2]));
    else if (this.posao === 'setnja') {
      this.uzmi(2);
      if (!this.psi.length) this.posao = 'cvijece';
      this.put = this.posao === 'setnja' ? [[4, 0], [-3.4, 0], [-3.4, 13], [-3.4, -13], [-3.4, 0], [5, 0]].map(([u, v]) => naParceli(p, u, v)) : null;
      this.cilj = this.put ? this.put.shift() : naParceli(p, 25.3, 4);
    } else {
      const [w] = this.uzmi(1);
      if (!w) this.posao = 'cvijece';
      this.cilj = w ? { x: w[0].x, z: w[0].z } : naParceli(p, 25.3, -4);
    }
  }
  hodaj(dt, stani = 0.25) {
    const m = this.mesh.position;
    const dx = this.cilj.x - m.x;
    const dz = this.cilj.z - m.z;
    const d = Math.hypot(dx, dz);
    if (d <= stani) return true;
    const s = Math.min(d, 1.9 * dt);
    let nx = m.x + (dx / d) * s;
    let nz = m.z + (dz / d) * s;
    const W = this.sk.world;
    if (W.isBlocked(nx, nz, 0.3, 0)) {
      // zaobiđi prepreku bočno
      nx = m.x - (dz / d) * s;
      nz = m.z + (dx / d) * s;
      this.zapeo += dt;
      if (W.isBlocked(nx, nz, 0.3, 0) || this.zapeo > 5) {
        this.zapeo = 9;
        return false;
      }
    }
    this.hoda = true;
    m.x = nx;
    m.z = nz;
    this.okreni(dx, dz, dt);
    return false;
  }
  okreni(dx, dz, dt) {
    let d = (Math.atan2(dx, dz) - this.ry + Math.PI) % (Math.PI * 2);
    if (d < 0) d += Math.PI * 2;
    this.ry += (d - Math.PI) * Math.min(1, dt * 7);
  }
  update(dt) {
    const g = this.sk.g;
    this.sat += dt;
    this.hoda = false;
    let ruka = 0; // 0 miruje, 1 radi rukama
    const igrac = Math.hypot(g.pos.x - this.x, g.pos.z - this.z);
    if (igrac < 2.6 && this.posao !== 'setnja') this.okreni(g.pos.x - this.x, g.pos.z - this.z, dt);
    else if (!this.posao || this.zapeo > 8) this.novi();
    else if (this.posao === 'setnja') {
      for (const [k, [, z]] of this.psi.entries()) {
        const bok = k ? 1 : -1;
        Object.assign(z, { x: this.x - Math.sin(this.ry) * 0.9 + Math.cos(this.ry) * bok * 0.8, z: this.z - Math.cos(this.ry) * 0.9 - Math.sin(this.ry) * bok * 0.8, v: 3.8, stani: 0.3, slobodno: true });
      }
      if (this.hodaj(dt)) {
        if (this.put.length) this.cilj = this.put.shift();
        else this.novi();
      }
    } else if (this.posao === 'lopta') ruka = this.lopta(dt);
    else {
      const stigao = this.hodaj(dt, this.posao === 'cetka' || this.posao === 'mazi' ? 0.95 : 0.3);
      const w = this.psi[0];
      if (w && (this.posao === 'cetka' || this.posao === 'mazi')) {
        if (w[0].zadatak !== w[1]) this.novi();
        else Object.assign(w[1], { x: w[0].x, z: w[0].z, poza: this.posao === 'mazi' ? 'lie' : 'sit', stani: 0.5 });
      }
      if (stigao) {
        this.t += dt;
        ruka = 1;
        if (w && this.posao !== 'hrani') this.okreni(w[0].x - this.x, w[0].z - this.z, dt);
        if (this.posao === 'hrani') {
          this.okreni(0, 1, dt);
          if (!this.faza) {
            this.faza = 1;
            this.uzmi(5).forEach(([, z], i) => {
              const q = naParceli(this.parcela, 14.9 + i * 1.45, i === 2 ? 11.4 : 13.4);
              Object.assign(z, { x: q.x, z: q.z, v: 4.6, stani: 0.35, poza: 'jede', gledaj: naParceli(this.parcela, 17.8, 14.6) });
            });
          }
        } else if (w && Math.random() < dt * 1.2) this.sk.srce(w[0]);
        if (this.t > (this.posao === 'hrani' ? 10 : 6.5)) this.novi();
      }
    }
    const P = this.mesh.userData.parts;
    const h = this.sat * 7.5;
    const cilj = ruka ? -1.05 + Math.sin(this.sat * 6) * 0.3 : this.hoda ? Math.sin(h) * 0.5 : Math.sin(this.sat) * 0.05;
    P.armR.rotation.x += (cilj - P.armR.rotation.x) * Math.min(1, dt * 9);
    P.armL.rotation.x += ((this.hoda ? -Math.sin(h) * 0.5 : ruka ? -0.5 : 0) - P.armL.rotation.x) * Math.min(1, dt * 9);
    P.body.position.y = this.hoda ? Math.abs(Math.sin(h)) * 0.05 : 0;
    P.body.rotation.x = ruka && this.posao !== 'lopta' ? 0.22 : 0;
    this.mesh.rotation.y = this.ry;
  }
  // baci lopticu, psi potrče, najbrži je donese
  lopta(dt) {
    const L = this.kanta;
    if (this.faza === 0) {
      if (!this.hodaj(dt)) return 0;
      this.uzmi(3);
      if (!this.psi.length) {
        this.novi();
        return 0;
      }
      this.bacanja = (this.bacanja || 0) + 1;
      this.meta = slobodno(this.sk.world, this.parcela, this, 8);
      this.faza = 1;
      this.t = 0;
      L.visible = true;
    }
    this.t += dt;
    if (this.t > 16) {
      this.novi();
      return 0;
    }
    const M = this.meta;
    if (this.faza === 1) {
      const k = Math.min(1, this.t / 0.9);
      L.position.set(this.x + (M.x - this.x) * k, 0.15 + 1.4 * (1 - k) + Math.sin(k * Math.PI) * 2.6, this.z + (M.z - this.z) * k);
      this.okreni(M.x - this.x, M.z - this.z, dt);
      this.psi = this.psi.filter(([a, z]) => a.zadatak === z);
      this.psi.forEach(([, z], i) => Object.assign(z, { x: M.x + i * 0.7, z: M.z + i * 0.5, v: 6.2 - i * 0.7, stani: 0.4 }));
      const prvi = this.psi.find(([a]) => Math.hypot(a.x - M.x, a.z - M.z) < 1.1);
      if (prvi && k >= 1) {
        this.donosi = prvi;
        this.faza = 2;
      }
      return this.t < 0.6 ? 1 : 0;
    }
    const [a, z] = this.donosi;
    if (a.zadatak !== z) {
      this.novi();
      return 0;
    }
    Object.assign(z, { x: this.x, z: this.z, v: 5.2, stani: 1.1 });
    for (const [b, y] of this.psi) if (b !== a) Object.assign(y, { x: a.x, z: a.z, v: 4.6, stani: 1.4 });
    L.position.set(a.x + Math.sin(a.ry) * 0.62, 0.62 * (a.mesh.userData.size || 1), a.z + Math.cos(a.ry) * 0.62);
    if (Math.hypot(a.x - this.x, a.z - this.z) < 1.5) {
      a.skok = 1;
      this.sk.srce(a);
      if (Math.random() < 0.6) this.faza = 0;
      else this.novi();
      this.kanta.visible = false;
    }
    return 0;
  }
}
