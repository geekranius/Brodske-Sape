// Stado životinja koje pas tjera u ograđeni prostor kroz vrata (kokoši u Vinogorju, Ivine koze na Ramarinu).
// Životinje bježe od psa, sudaraju se s ogradom i blizu vrata same skrenu unutra.
// Da tjeranje bude pošteno i za djecu: kad pas gura životinju otprilike prema ulazu, ona sama
// "pronađe" vrata (lijevak), a životinja koja je jednom ušla ostaje unutra.
import * as THREE from 'three';

export class Flock {
  /**
   * @param {object} game
   * @param {object} o  { id, region, questId, animals:[{id,name,x,z,...}], pen:{x1,z1,x2,z2}, gateKey,
   *   create:(a)=>Mesh, speed, icon, outsideLabel, doneTitle, doneText, achievement,
   *   stepType ('flock' = korak {type:'flock', flock:id}; 'herd' = svaki korak tipa herd u questu),
   *   inText:(a,n,total)=>string  toast kad pojedina životinja uđe, faceOffset (okret modela) }
   */
  constructor(game, o) {
    this.game = game;
    this.o = o;
    this.animals = o.animals.map((a) => {
      const mesh = o.create(a);
      mesh.visible = false;
      game.scene.add(mesh);
      return { ...a, mesh, x: a.x, z: a.z, vx: 0, vz: 0, pen: false, tx: a.x, tz: a.z, wait: Math.random() * 3, ry: 0, tag: null };
    });
    this.tagsOn = false;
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
      a.vx = 0;
      a.vz = 0;
      a.pen = true;
    });
  }

  herdingStep() {
    const st = this.game.progress.quests?.[this.o.questId];
    if (!st || st.status !== 'active') return null;
    const q = this.game.questById(this.o.questId);
    const step = q?.steps[st.step];
    if (!step) return null;
    if ((this.o.stepType || 'flock') === 'herd') return step.type === 'herd' ? step : null;
    return step.type === 'flock' && step.flock === this.o.id ? step : null;
  }

  inPen(a) {
    const p = this.o.pen;
    return a.x > p.x1 && a.x < p.x2 && a.z > p.z1 && a.z < p.z2;
  }

  count() {
    return this.animals.filter((a) => this.inPen(a)).length;
  }

  /** Vrata s izračunatim smjerom "van" (od unutarnje točke prema vratima) i tangentom. */
  gateInfo() {
    const gate = this.game.world?.[this.o.gateKey];
    if (!gate) return null;
    let ox = gate.x - gate.inX;
    let oz = gate.z - gate.inZ;
    const ol = Math.hypot(ox, oz) || 1;
    ox /= ol;
    oz /= ol;
    return { ...gate, ox, oz, tx: -oz, tz: ox, width: gate.width || 3 };
  }

  /** Kamo životinja izvan ograde treba ići da uđe: prvo ispred vrata, pa kroz njih unutra. */
  entryTarget(a, gi) {
    const rx = a.x - gi.x;
    const rz = a.z - gi.z;
    const front = rx * gi.ox + rz * gi.oz; // >0 = s vanjske strane ograde s vratima
    const side = rx * gi.tx + rz * gi.tz; // bočni pomak od sredine vrata
    if (front > -0.2 && Math.abs(side) < gi.width * 0.32) return { x: gi.inX, z: gi.inZ };
    // ispred vrata (malo van), da se ne zaleti u stup
    return { x: gi.x + gi.ox * 2.2, z: gi.z + gi.oz * 2.2 };
  }

  /** Smjer bijega od psa, blago skrenut prema ulazu kad pas gura otprilike u dobrom smjeru. */
  funnel(a, fx, fz, gi) {
    if (!gi || a.pen) return [fx, fz];
    const t = this.entryTarget(a, gi);
    let dx = t.x - a.x;
    let dz = t.z - a.z;
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl;
    dz /= dl;
    const dot = fx * dx + fz * dz; // 1 = pas gura točno prema ulazu
    if (dot < 0.15) return [fx, fz];
    // što bolje gura i što je bliže ulazu, to više životinja sama skrene u vrata
    const k = Math.min(0.85, 0.35 + dot * 0.35 + (dl < 10 ? 0.25 : 0));
    const mx = fx * (1 - k) + dx * k;
    const mz = fz * (1 - k) + dz * k;
    const ml = Math.hypot(mx, mz) || 1;
    return [mx / ml, mz / ml];
  }

  /** Lavež: životinje u blizini (izvan ograde) odskoče od psa, malo prema ulazu. */
  bark(x, z, radius = 10, power = 4) {
    if (this.game.region !== this.o.region || !this.herdingStep()) return 0;
    const gi = this.gateInfo();
    let n = 0;
    for (const a of this.animals) {
      if (a.pen) continue;
      const dx = a.x - x;
      const dz = a.z - z;
      const d = Math.hypot(dx, dz);
      if (d > radius || d < 0.01) continue;
      const [fx, fz] = this.funnel(a, dx / d, dz / d, gi);
      const p = power * (1 - (d / radius) * 0.6);
      a.vx += fx * p;
      a.vz += fz * p;
      a.wait = 3;
      n++;
      this.game.effects?.burst(new THREE.Vector3(a.x, 0.6, a.z), 0xe8e0cc, 5, 1.2, { up: 1.1 });
    }
    return n;
  }

  setTags(on) {
    if (on === this.tagsOn) {
      if (on) for (const a of this.animals) if (a.tag) a.tag.visible = !a.pen;
      return;
    }
    this.tagsOn = on;
    for (const a of this.animals) {
      if (on && !a.tag && this.o.makeTag) {
        a.tag = this.o.makeTag(a);
        a.tag.position.y = this.o.tagY || 1.5;
        a.mesh.add(a.tag);
      }
      if (a.tag) a.tag.visible = on && !a.pen;
    }
  }

  update(dt) {
    const g = this.game;
    const here = g.region === this.o.region;
    for (const a of this.animals) a.mesh.visible = here;
    if (!here) return;
    const w = g.world;
    const step = this.herdingStep();
    // od prihvaćanja questa životinja koja je ušla ostaje u ogradi (i nakon koraka tjeranja)
    const qs = g.progress.quests?.[this.o.questId]?.status;
    const held = qs === 'active' || qs === 'done';
    const gi = this.gateInfo();
    const p = this.o.pen;
    const speed = this.o.speed || 3.2;
    const total = step?.count || this.animals.length;
    this.setTags(!!step);
    for (const a of this.animals) {
      const wasIn = a.pen;
      const dx = a.x - g.pos.x;
      const dz = a.z - g.pos.z;
      const dist = Math.hypot(dx, dz);
      // bijeg od psa (jači dok traje zadatak; u ogradi se smire)
      const scare = (step ? 6.5 : 3.2) * Math.sqrt(g.herdPower || 1);
      if (dist < scare && !(a.pen && held)) {
        const push = (scare - dist) * (step ? 3.0 : 1.6) * dt;
        const [fx, fz] = step ? this.funnel(a, dx / (dist || 1), dz / (dist || 1), gi) : [dx / (dist || 1), dz / (dist || 1)];
        a.vx += fx * push;
        a.vz += fz * push;
        a.wait = Math.max(a.wait, 1.5);
      }
      // lutanje: kratki koraci do nasumične točke (u ogradi ostaju unutra)
      a.wait -= dt;
      if (a.wait <= 0) {
        a.wait = 2 + Math.random() * 4;
        // dok traje zadatak životinje izvan ograde lutaju manje, da ne pobjegnu daleko
        const r = (step && !a.pen ? 1.5 : 3) + Math.random() * (step && !a.pen ? 2 : 4);
        const ang = Math.random() * Math.PI * 2;
        a.tx = a.x + Math.cos(ang) * r;
        a.tz = a.z + Math.sin(ang) * r;
        // daleko odlutala životinja se sama polako vraća prema ograđenom dijelu,
        // da je dijete ne mora loviti preko cijelog svijeta
        const leash = this.o.leash || 26;
        const far = step && !a.pen && gi ? Math.hypot(gi.x - a.x, gi.z - a.z) : 0;
        if (far > leash) {
          a.tx = a.x + ((gi.x - a.x) / far) * r * 1.6;
          a.tz = a.z + ((gi.z - a.z) / far) * r * 1.6;
          a.wait = Math.min(a.wait, 1.5);
        }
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
      // vrata: izvana blizu ulaza skreću unutra dok traje zadatak, unutra se odmaknu od vrata
      if (gi) {
        const gd = Math.hypot(gi.x - a.x, gi.z - a.z);
        if (step && !a.pen && gd < 8) {
          const t = this.entryTarget(a, gi);
          const ix = t.x - a.x;
          const iz = t.z - a.z;
          const il = Math.hypot(ix, iz) || 1;
          const pull = gd < 4 ? 3.2 : 1.8;
          a.vx += (ix / il) * pull * dt;
          a.vz += (iz / il) * pull * dt;
        } else if (a.pen && gd < 4) {
          const ix = gi.inX - a.x;
          const iz = gi.inZ - a.z;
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
      // životinja koja je ušla (ili je quest gotov) ostaje unutra: ne izlazi kroz vrata
      const keep = a.pen && held;
      const ok = (x, z) => !w.isBlocked(x, z, 0.3, 0) && !w.isWater?.(x, z) && (!keep || (x > p.x1 + 0.05 && x < p.x2 - 0.05 && z > p.z1 + 0.05 && z < p.z2 - 0.05));
      if (ok(nx, a.z)) a.x = nx;
      else a.vx *= -0.3;
      if (ok(a.x, nz)) a.z = nz;
      else a.vz *= -0.3;
      a.vx *= Math.exp(-dt * 3);
      a.vz *= Math.exp(-dt * 3);
      a.x = THREE.MathUtils.clamp(a.x, w.bounds.minX + 2, w.bounds.maxX - 2);
      a.z = THREE.MathUtils.clamp(a.z, w.bounds.minZ + 2, w.bounds.maxZ - 2);
      const moving = Math.hypot(a.vx, a.vz) > 0.35;
      a.mesh.position.set(a.x, w.groundHeight(a.x, a.z), a.z);
      if (moving) {
        // glatko okretanje prema smjeru hoda (model gleda prema +z)
        const want = Math.atan2(a.vx, a.vz);
        let diff = want - a.ry;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        a.ry += diff * Math.min(1, dt * 8);
        a.mesh.rotation.y = a.ry;
      }
      a.mesh.userData.update?.(dt, g.time, moving);
      a.pen = this.inPen(a);
      if (a.pen && !wasIn && gi) {
        // tek ušla: odšeta dublje u tor da ne zakrči vrata ostalima
        a.tx = gi.inX + (Math.random() - 0.5) * 4;
        a.tz = gi.inZ + (Math.random() - 0.5) * 4;
        a.tx = THREE.MathUtils.clamp(a.tx, p.x1 + 1.5, p.x2 - 1.5);
        a.tz = THREE.MathUtils.clamp(a.tz, p.z1 + 1.5, p.z2 - 1.5);
        a.wait = 4;
      }
      if (step && a.pen && !wasIn) {
        const n = this.count();
        if (n < total) {
          g.audio?.pickup?.();
          g.ui.toast({ icon: this.o.icon || '🐾', title: `${a.name || 'Još jedna'} je unutra!`, text: this.o.inText ? this.o.inText(a, n, total) : `${n}/${total}` });
        }
        g.updateTracker?.();
      }
    }
    if (step && this.count() >= step.count) {
      g.ui.toast({ icon: this.o.icon || '🐔', title: this.o.doneTitle || 'Sve su unutra!', text: this.o.doneText || '' });
      if (this.o.achievement) g.unlock(this.o.achievement);
      this.setTags(false);
      g.finishStep(this.o.questId);
    }
  }

  targets() {
    const out = this.animals.filter((a) => !a.pen).map((a) => ({ x: a.x, z: a.z, label: this.o.outsideLabel ? `${this.o.outsideLabel}${a.name && this.o.nameInLabel ? ` (${a.name})` : ''}` : 'izvan ograde' }));
    return out;
  }

  penCenter() {
    const p = this.o.pen;
    return { x: (p.x1 + p.x2) / 2, z: (p.z1 + p.z2) / 2 };
  }

  gateFront() {
    const gi = this.gateInfo();
    return gi ? { x: gi.x + gi.ox * 1.5, z: gi.z + gi.oz * 1.5 } : this.penCenter();
  }
}
