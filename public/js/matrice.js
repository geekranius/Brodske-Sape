// Three.js u svakoj slici iznova računa položaj baš svakog predmeta, i onih koji se ne miču i
// onih u krajevima koji se ne vide (oko 10 000 predmeta). Na mobitelu je to bila najveća kočnica.
// Ovdje se računa samo ono što se pomaknulo, a skriveni krajevi i likovi se preskaču.
import * as THREE from 'three';

let ukljuceno = false;

export function stedljiveMatrice() {
  if (ukljuceno) return;
  ukljuceno = true;
  const O = THREE.Object3D.prototype;
  const izvorno = O.updateMatrix;
  O.updateMatrix = function () {
    if (!this.matrixAutoUpdate) return izvorno.call(this);
    const p = this.position;
    const q = this.quaternion;
    const s = this.scale;
    let z = this._zadnje;
    if (!z) z = this._zadnje = { r: undefined, px: NaN, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 0, sx: 0, sy: 0, sz: 0 };
    else if (z.px === p.x && z.py === p.y && z.pz === p.z && z.qx === q._x && z.qy === q._y && z.qz === q._z && z.qw === q._w && z.sx === s.x && z.sy === s.y && z.sz === s.z && z.r === this.parent) return;
    // novi roditelj mijenja položaj u svijetu i kad se sam predmet nije pomaknuo
    z.r = this.parent;
    z.px = p.x; z.py = p.y; z.pz = p.z;
    z.qx = q._x; z.qy = q._y; z.qz = q._z; z.qw = q._w;
    z.sx = s.x; z.sy = s.y; z.sz = s.z;
    izvorno.call(this);
  };
}

/** Scena preskače skrivenu djecu (ostale krajeve, daleke likove). Roditelj im je sama scena, koja
 *  stoji na mjestu, pa se sve pomaknuto izračuna čim opet postanu vidljivi. */
export function preskociSkriveno(scene) {
  const poznati = new WeakSet();
  scene.updateMatrixWorld = function (force) {
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldNeedsUpdate || force) {
      this.matrixWorld.copy(this.matrix);
      this.matrixWorldNeedsUpdate = false;
      force = true;
    }
    for (const c of this.children) {
      if (!force && !c.visible && poznati.has(c)) continue;
      poznati.add(c); // prvi put se izračuna i skriveno, jer ga netko može mjeriti prije prikaza
      if (c.matrixWorldAutoUpdate || force) c.updateMatrixWorld(force);
    }
  };
}
