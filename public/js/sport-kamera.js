// Mirna kamera za sportove koji je sami vode. Klasa sporta u kamera(cam, dt) vrati this.kam.vodi(cam, dt, kadar).
import * as THREE from 'three';

export class SportKamera {
  /** k = { x, y, z, lx, ly, lz, rez, brzo }: gdje je i kamo gleda. Nova oznaka `rez` premjesti je odmah. */
  vodi(cam, dt, k) {
    const p = new THREE.Vector3(k.x, k.y, k.z);
    const l = new THREE.Vector3(k.lx, k.ly, k.lz);
    if (!this.p || this.rez !== k.rez) Object.assign(this, { p, l, rez: k.rez });
    const q = 1 - Math.exp(-dt * (k.brzo || 5));
    this.p.lerp(p, q);
    this.l.lerp(l, q);
    cam.position.copy(this.p);
    cam.lookAt(this.l);
    return true;
  }
}
