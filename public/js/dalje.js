// Sitnice u daljini: predmet koji bi na zaslonu bio velik tek nekoliko piksela ne crta se.
// Radi preko slojeva (layers), pa se ne miješa s `visible` koji pali i gasi igra.
import * as THREE from 'three';

const PO_SLICI = 500; // koliko predmeta provjeri u jednoj slici
const OSVJEZI = 4; // svakih koliko sekundi ponovno popiše svijet (novi likovi, gradnja)

const sitan = (o) => {
  const g = o.geometry;
  if (!g.boundingSphere) g.computeBoundingSphere();
  return g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < 0.075;
};

export class Daljina {
  constructor() {
    this.lista = [];
    this.sume = [];
    this.sitno = [];
    this.korijen = null;
    this.i = 0;
    this.sat = 0;
    this.omjer = 130; // vidi se do udaljenosti polumjer × omjer
    this.sumaDo = 55; // metara do ruba komada šume
    this.sitnoDo = 55; // metara do ruba komada trave, cvijeća i paprati
    this.likDo = 160; // metara do lika (čovjek, pas, životinja)
    this.likSat = 0;
    this.p = new THREE.Vector3();
  }

  setKvaliteta(gfx) {
    this.omjer = gfx === 'ultra' ? 190 : gfx === 'high' ? 130 : gfx === 'medium' ? 85 : 60;
    this.sitnoDo = gfx === 'ultra' ? 90 : gfx === 'high' ? 65 : gfx === 'medium' ? 42 : 28;
    this.likDo = gfx === 'ultra' ? 220 : gfx === 'high' ? 160 : gfx === 'medium' ? 120 : 90;
    this.sumaDo = gfx === 'ultra' ? 90 : gfx === 'high' ? 55 : gfx === 'medium' ? 28 : 10;
  }

  popisi(korijen) {
    this.korijen = korijen;
    this.sat = 0;
    this.lista.length = 0;
    this.sume.length = 0;
    this.sitno.length = 0;
    korijen.traverse((o) => {
      if (o.isInstancedMesh && o.geometry.userData.sitno) this.sitno.push(o);
      if (o.isInstancedMesh && (o.geometry.userData.daleko || o.geometry.userData.blizu)) this.sume.push(o);
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.frustumCulled) return;
      const g = o.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (g.boundingSphere.radius > 0) this.lista.push(o);
    });
  }

  /**
   * Likovi nisu dio svijeta nego scene, pa se gase cijeli. Obučeni pas (krzno.js) još je bliže bez
   * očiju i pandža: od njih se u daljini ionako ništa ne vidi, a svaki dio je poziv crtanja.
   */
  gasiLikove(dt, likovi, kamera) {
    this.likSat += dt;
    if (this.likSat < 0.3) return;
    this.likSat = 0;
    for (const lik of likovi) {
      if (!lik.visible) continue;
      const d = lik.position.distanceTo(kamera.position);
      const prije = lik.userData.dalje;
      const n = d > this.likDo * (prije?.n === 2 ? 1 : 1.05) ? 2 : lik.userData.krzno && d > (prije?.n ? 24 : 26) ? 1 : 0;
      if (!n && !prije) continue;
      const ugaseno = new Set(prije?.ugaseno.filter((o) => o.layers.mask === 0));
      lik.traverse((o) => {
        if (!o.isMesh) return;
        const gasi = n === 2 || (n === 1 && !o.isSkinnedMesh && sitan(o));
        if (gasi && o.layers.mask) {
          o.userData.sloj = o.layers.mask;
          o.layers.mask = 0;
          ugaseno.add(o);
        } else if (!gasi && ugaseno.has(o)) {
          o.layers.mask = o.userData.sloj ?? 1;
          ugaseno.delete(o);
        }
      });
      // dio skinut dok je lik bio daleko (oprema) mora se vidjeti kad se opet stavi
      for (const o of ugaseno) {
        let r = o;
        while (r && r !== lik) r = r.parent;
        if (r) continue;
        o.layers.mask = o.userData.sloj ?? 1;
        ugaseno.delete(o);
      }
      if (n) lik.userData.dalje = { n, ugaseno: [...ugaseno] };
      else delete lik.userData.dalje;
    }
  }

  update(dt, korijen, kamera) {
    if (!korijen) return;
    this.sat += dt;
    if (korijen !== this.korijen || this.sat > OSVJEZI) this.popisi(korijen);
    // komadi šume: izbliza bujne krošnje, izdaleka isti oblik s trećinom trokuta
    for (const o of this.sume) {
      if (!o.boundingSphere) o.computeBoundingSphere();
      const s = o.boundingSphere;
      const d = this.p.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(kamera.position) - s.radius;
      const u = o.geometry.userData;
      if (u.daleko && d > this.sumaDo * 1.08) o.geometry = u.daleko;
      else if (u.blizu && d < this.sumaDo) o.geometry = u.blizu;
    }
    for (const o of this.sitno) {
      if (!o.boundingSphere) o.computeBoundingSphere();
      const s = o.boundingSphere;
      const d = this.p.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(kamera.position) - s.radius;
      if (o.layers.mask === 0 ? d < this.sitnoDo : d > this.sitnoDo * 1.06) o.layers.mask = o.layers.mask ? 0 : 1;
    }
    const n = Math.min(PO_SLICI, this.lista.length);
    for (let k = 0; k < n; k++) {
      if (this.i >= this.lista.length) this.i = 0;
      const o = this.lista[this.i++];
      const s = o.geometry.boundingSphere;
      const d = this.p.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(kamera.position);
      const doseg = s.radius * o.matrixWorld.getMaxScaleOnAxis() * this.omjer;
      // mali razmak između paljenja i gašenja, da predmet na granici ne treperi
      if (o.layers.mask === 0) {
        if (d < doseg) o.layers.mask = o.userData.sloj ?? 1;
      } else if (d > doseg * 1.06 && d > 14) {
        // tek stvoren ili upravo premješten predmet još ima stari položaj: provjeri pravi prije gašenja
        o.updateWorldMatrix(true, false);
        if (this.p.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(kamera.position) <= doseg) continue;
        o.userData.sloj = o.layers.mask;
        o.layers.mask = 0;
      }
    }
  }
}
