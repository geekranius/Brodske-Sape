// Ultra grafika: pali i gasi sve što imaju samo jača računala. Ništa se ne stvara dok
// igrač ne odabere tu razinu, pa mobiteli za nju ne plaćaju ni memorijom ni vremenom.
import * as THREE from 'three';
import { nacrtajTeksture, oslobodiTeksture, razvrstaj, POV } from './povrsine.js';
import { obuciPsa, skiniKrzno, podesiKrzno, pomakniKrzno, oslobodiKrzno } from './krzno.js';
import { obuciCovjeka, pripremiCovjeka, skiniCovjeka, podesiCovjeka, oslobodiLjude, LJUDI_BLIZU } from './ljudi.js';
import { izgradiProcelja } from './procelja.js';

const LAMPI = 6; // koliko najbližih uličnih lampi zaista svijetli

export class Ultra {
  constructor({ renderer, scene, skyRig, gradovi = [] }) {
    this.r = renderer;
    this.scene = scene;
    this.rig = skyRig;
    this.gradovi = gradovi; // svjetovi s popisom kuća i lampi
    this.radi = false;
    this.kvaliteta = 'high';
    this.procelja = new Map();
    this.lampe = [];
    this.psi = new Set();
    this.ljudi = new Set();
    this.v = new THREE.Vector3();
    this.sat = 0;
    this.korijen = null;
    this.noc = 0;
    skyRig.slusaci.push((noc) => {
      this.noc = noc;
      if (this.radi) for (const p of this.procelja.values()) p.noc(noc);
    });
  }

  postavi(da) {
    if (da === this.radi) return;
    this.radi = da;
    this.skiniPse(); // ultra i ostale razine imaju različito gusto tijelo
    // vrsta sjena ujedno bira ultra dijelove shadera (povrsine.js)
    this.r.shadowMap.type = da ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    if (da) {
      nacrtajTeksture(this.r);
      for (const g of this.gradovi) {
        if (g.kuce?.length && !this.procelja.has(g)) this.procelja.set(g, izgradiProcelja(g.root, g.kuce));
      }
      if (!this.lampe.length) {
        for (let i = 0; i < LAMPI; i++) this.lampe.push(new THREE.PointLight(0xffb469, 0, 15, 1.5));
      }
      this.scene.add(...this.lampe);
    } else {
      this.scene.remove(...this.lampe);
      for (const c of this.ljudi) skiniCovjeka(c);
      this.ljudi.clear();
      oslobodiLjude();
      oslobodiTeksture();
    }
    for (const p of this.procelja.values()) {
      p.prikazi(da);
      p.noc(this.noc);
    }
    this.rig.kontrast = da ? { sunce: 1.3, nebo: 0.62 } : { sunce: 1, nebo: 1 };
    this.rig.osvjezi(true);
    this.korijen = null;
    // materijali se prevode iznova za novu razinu
    this.scene.traverse((o) => {
      if (!o.material) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.needsUpdate = true;
    });
  }

  skiniPse() {
    for (const p of this.psi) skiniKrzno(p);
    this.psi.clear();
    oslobodiKrzno();
    this.sat = 0;
  }

  // Glatko tijelo imaju psi na svakoj kvaliteti; slojeve prave dlake samo Visoka i Ultra.
  obuciPse(camera) {
    let obuci = 1; // najviše jedan novi pas po slici, da igra ne zastane
    const doma = this.radi ? 45 : this.kvaliteta === 'low' ? 14 : 28;
    for (const p of this.psi) {
      const d = p.getWorldPosition(this.v).distanceTo(camera.position);
      if (p.userData.krzno === undefined) {
        if (!obuci || d > doma) continue;
        obuci--;
        obuciPsa(p, this.radi ? 0.0165 : this.kvaliteta === 'low' ? 0.027 : 0.022);
      }
      podesiKrzno(p, d, this.radi ? 'ultra' : this.kvaliteta);
    }
  }

  update(dt, svijet, camera) {
    this.sat -= dt;
    if (!this.radi) {
      if (this.sat < 0) {
        this.sat = 1;
        this.popisiZive();
      }
      pomakniKrzno(dt);
      this.obuciPse(camera);
      return;
    }
    if (svijet && (svijet !== this.korijen || this.sat < 0)) {
      this.sat = 3;
      this.korijen = svijet;
      razvrstaj(this.scene);
      this.popisiZive();
      this.birajLampe(svijet, camera);
    }
    pomakniKrzno(dt);
    this.obuciPse(camera);
    let blizak = null;
    let najblize = LJUDI_BLIZU;
    for (const c of this.ljudi) {
      const d = c.getWorldPosition(this.v).distanceTo(camera.position);
      if (c.userData.ljudski === undefined && d < najblize) {
        najblize = d;
        blizak = c;
      } else podesiCovjeka(c, d);
    }
    if (blizak && pripremiCovjeka(blizak)) {
      obuciCovjeka(blizak);
      podesiCovjeka(blizak, najblize);
    }
    const spilja = this.rig.mood === 'cave';
    // noću je tlo mokrije, pa se svjetla lijepo zrcale
    POV.mokro.value = spilja ? 0.2 : 0.36 + this.noc * 0.49;
    const j = spilja ? 0 : Math.max(0, this.noc - 0.15) * 1.18;
    for (const l of this.lampe) l.intensity = (l.userData.ima ? 15 : 0) * j;
  }

  // svi psi i ljudi u sceni: igrač, prijatelji, ljubimci i likovi; otišli oslobode memoriju
  popisiZive() {
    const psi = new Set();
    const ljudi = new Set();
    this.scene.traverseVisible((o) => {
      if (o.userData.type === 'dog') psi.add(o);
      else if (this.radi && o.userData.covjek) ljudi.add(o);
    });
    for (const p of this.psi) if (!psi.has(p)) skiniKrzno(p);
    for (const c of this.ljudi) if (!ljudi.has(c)) skiniCovjeka(c);
    this.psi = psi;
    this.ljudi = ljudi;
  }

  birajLampe(svijet, camera) {
    const lista = svijet.lampe || [];
    const c = camera.position;
    const naj = [...lista].sort((a, b) => Math.hypot(a[0] - c.x, a[2] - c.z) - Math.hypot(b[0] - c.x, b[2] - c.z)).slice(0, LAMPI);
    this.lampe.forEach((l, i) => {
      const t = naj[i];
      l.userData.ima = !!t;
      if (t) l.position.set(t[0], t[1] + 4.0, t[2]);
    });
  }
}
