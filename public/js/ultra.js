// Ultra grafika: pali i gasi sve što imaju samo jača računala. Ništa se ne stvara dok
// igrač ne odabere tu razinu, pa mobiteli za nju ne plaćaju ni memorijom ni vremenom.
import * as THREE from 'three';
import { nacrtajTeksture, oslobodiTeksture, razvrstaj, POV } from './povrsine.js';
import { obuciPsa, skiniKrzno, podesiKrzno, pomakniKrzno, oslobodiKrzno } from './krzno.js';
import { izgradiProcelja } from './procelja.js';

const LAMPI = 6; // koliko najbližih uličnih lampi zaista svijetli

export class Ultra {
  constructor({ renderer, scene, skyRig, gradovi = [] }) {
    this.r = renderer;
    this.scene = scene;
    this.rig = skyRig;
    this.gradovi = gradovi; // svjetovi s popisom kuća i lampi
    this.radi = false;
    this.procelja = new Map();
    this.lampe = [];
    this.psi = new Set();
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
      for (const p of this.psi) skiniKrzno(p);
      this.psi.clear();
      oslobodiKrzno();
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

  update(dt, svijet, camera) {
    if (!this.radi) return;
    this.sat -= dt;
    if (svijet && (svijet !== this.korijen || this.sat < 0)) {
      this.sat = 3;
      this.korijen = svijet;
      razvrstaj(this.scene);
      this.popisiPse();
      this.birajLampe(svijet, camera);
    }
    pomakniKrzno(dt);
    let obuci = 1; // najviše jedan novi pas po slici, da igra ne zastane
    for (const p of this.psi) {
      const d = p.getWorldPosition(this.v).distanceTo(camera.position);
      if (p.userData.krzno === undefined) {
        if (!obuci || d > 45) continue;
        obuci--;
        obuciPsa(p);
      }
      podesiKrzno(p, d);
    }
    const spilja = this.rig.mood === 'cave';
    // noću je tlo mokrije, pa se svjetla lijepo zrcale
    POV.mokro.value = spilja ? 0.2 : 0.36 + this.noc * 0.49;
    const j = spilja ? 0 : Math.max(0, this.noc - 0.15) * 1.18;
    for (const l of this.lampe) l.intensity = (l.userData.ima ? 15 : 0) * j;
  }

  // svi psi u sceni: igrač, prijatelji, ljubimci i likovi; otišli oslobode memoriju
  popisiPse() {
    const sad = new Set();
    this.scene.traverseVisible((o) => { if (o.userData.type === 'dog') sad.add(o); });
    for (const p of this.psi) if (!sad.has(p)) skiniKrzno(p);
    this.psi = sad;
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
