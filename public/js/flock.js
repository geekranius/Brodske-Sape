// Jato životinja koje pas tjera u ograđeni prostor kroz vrata (kokoši u Vinogorju).
// Životinje se sudaraju s ogradom, bježe od psa i blizu otvorenih vrata same skrenu unutra.
import * as THREE from 'three';

export class Flock {
  /**
   * @param {object} game
   * @param {object} o  { id, region, questId, animals:[{id,x,z,...}], pen:{x1,z1,x2,z2}, gateKey, create:(a)=>Mesh, scare, speed }
   */
  constructor(game, o) {
    this.game = game;
    this.o = o;
    this.animals = o.animals.map((a) => {
      const mesh = o.create(a);
      mesh.visible = false;
      game.scene.add(mesh);
      return { ...a, mesh, x: a.x, z: a.z, vx: 0, vz: 0, pen: false, tx: a.x, tz: a.z, wait: Math.random() * 3 };
    });
    // nakon riješenog questa životinje su u ogradi
    if (this.questDone()) this.placeInside();
  }

  questDone() {
    return this.game.progress.quests?.[this.o.questId]?.status === 'done';
  }

  placeInside() {
    const p = this.o.pen;
    this.animals.forEach((a, i) => {
      a.x = p.x1 + 2 + ((i * 3.1) % (p.x2 - p.x1 - 4));
      a.z = p.z1 + 2 + ((i * 2.3) % (p.z2 - p.z1 - 4));
      a.tx = a.x;
      a.tz = a.z;
    });
  }

  herdingStep() {
    const st = this.game.progress.quests?.[this.o.questId];
    if (!st || st.status !== 'active') return null;
    const q = this.game.questById(this.o.questId);
    const step = q?.steps[st.step];
    return step && step.type === 'flock' && step.flock === this.o.id ? step : null;
  }

  inPen(a) {
    const p = this.o.pen;
    return a.x > p.x1 && a.x < p.x2 && a.z > p.z1 && a.z < p.z2;
  }

  count() {
    return this.animals.filter((a) => a.pen).length;
  }

  update(dt) {
    const g = this.game;
    const here = g.region === this.o.region;
    for (const a of this.animals) a.mesh.visible = here;
    if (!here) return;
    const w = g.world;
    const step = this.herdingStep();
    const gate = w[this.o.gateKey];
    const p = this.o.pen;
    const speed = this.o.speed || 3.2;
    for (const a of this.animals) {
      a.pen = this.inPen(a);
      const dx = a.x - g.pos.x;
      const dz = a.z - g.pos.z;
      const dist = Math.hypot(dx, dz);
      let moving = false;
      // bijeg od psa (jači dok traje zadatak; u ogradi se smire)
      const scare = (step ? 6.5 : 3.2) * Math.sqrt(g.herdPower || 1);
      if (dist < scare && !(a.pen && step)) {
        const push = (scare - dist) * (step ? 3.0 : 1.6) * dt;
        a.vx += (dx / (dist || 1)) * push;
        a.vz += (dz / (dist || 1)) * push;
      }
      // lutanje: kratki koraci do nasumične točke (u ogradi ostaju unutra)
      a.wait -= dt;
      if (a.wait <= 0) {
        a.wait = 2 + Math.random() * 4;
        const r = 3 + Math.random() * 4;
        const ang = Math.random() * Math.PI * 2;
        a.tx = a.x + Math.cos(ang) * r;
        a.tz = a.z + Math.sin(ang) * r;
        if (a.pen) {
          a.tx = THREE.MathUtils.clamp(a.tx, p.x1 + 1.5, p.x2 - 1.5);
          a.tz = THREE.MathUtils.clamp(a.tz, p.z1 + 1.5, p.z2 - 1.5);
        }
      }
      const tdx = a.tx - a.x;
      const tdz = a.tz - a.z;
      const td = Math.hypot(tdx, tdz);
      if (td > 0.3) {
        a.vx += (tdx / td) * 1.2 * dt;
        a.vz += (tdz / td) * 1.2 * dt;
      }
      // vrata: izvana skreću unutra dok traje zadatak, unutra se odmaknu od vrata
      if (gate) {
        const gd = Math.hypot(gate.x - a.x, gate.z - a.z);
        if ((step && !a.pen && gd < 7) || (a.pen && gd < 3.5)) {
          const ix = gate.inX - a.x;
          const iz = gate.inZ - a.z;
          const il = Math.hypot(ix, iz) || 1;
          a.vx += (ix / il) * 2.2 * dt;
          a.vz += (iz / il) * 2.2 * dt;
        }
      }
      const sp = Math.hypot(a.vx, a.vz);
      if (sp > speed) {
        a.vx *= speed / sp;
        a.vz *= speed / sp;
      }
      const nx = a.x + a.vx * dt;
      const nz = a.z + a.vz * dt;
      if (!w.isBlocked(nx, a.z, 0.3, 0) && !w.isWater(nx, a.z)) a.x = nx;
      else a.vx *= -0.5;
      if (!w.isBlocked(a.x, nz, 0.3, 0) && !w.isWater(a.x, nz)) a.z = nz;
      else a.vz *= -0.5;
      a.vx *= Math.exp(-dt * 3);
      a.vz *= Math.exp(-dt * 3);
      a.x = THREE.MathUtils.clamp(a.x, w.bounds.minX + 2, w.bounds.maxX - 2);
      a.z = THREE.MathUtils.clamp(a.z, w.bounds.minZ + 2, w.bounds.maxZ - 2);
      moving = Math.hypot(a.vx, a.vz) > 0.35;
      a.mesh.position.set(a.x, w.groundHeight(a.x, a.z), a.z);
      if (moving) a.mesh.rotation.y = Math.atan2(a.vx, a.vz);
      a.mesh.userData.update?.(dt, g.time, moving);
    }
    if (step && this.count() >= step.count) {
      g.ui.toast({ icon: this.o.icon || '🐔', title: this.o.doneTitle || 'Sve su unutra!', text: this.o.doneText || '' });
      if (this.o.achievement) g.unlock(this.o.achievement);
      g.finishStep(this.o.questId);
    }
  }

  targets() {
    const out = this.animals.filter((a) => !a.pen).map((a) => ({ x: a.x, z: a.z, label: this.o.outsideLabel || 'izvan ograde' }));
    return out;
  }

  penCenter() {
    const p = this.o.pen;
    return { x: (p.x1 + p.x2) / 2, z: (p.z1 + p.z2) / 2 };
  }
}
