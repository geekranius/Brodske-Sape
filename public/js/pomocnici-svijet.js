// Psi pomoćnici u Predvorju čopora: sjede uz rub trga i čekaju da ih netko povede.
// Naprave se tek kad igrač prvi put dođe u predvorje.
import { createDog } from './models.js';
import { obuciPsa } from './ukrasi-modeli.js';
import { nosiIzTeksta } from './ukrasi-podaci.js';
import { oslobodi } from './spoji.js';
import { KLASE } from './klase.js';
import { POMOCNICI, MJESTA, pasPomocnik } from './pomocnici.js';

export class PomocniciUPredvorju {
  constructor(game) {
    this.g = game;
    this.psi = null;
  }

  napravi() {
    this.psi = MJESTA.map((m) => {
      const P = POMOCNICI[m.id];
      const mesh = createDog(pasPomocnik(m.id), { name: `${P.kl.map((k) => KLASE[k].icon).join('')} ${P.ime}`, accent: P.accent });
      if (P.eq) obuciPsa(mesh, Object.fromEntries([P.eq.split(':')]), nosiIzTeksta(''));
      mesh.position.set(m.x, 0, m.z);
      mesh.rotation.y = m.ry;
      this.g.scene.add(mesh);
      return { ...m, mesh };
    });
  }

  // pas koji već ide s mojom ekipom ne sjedi istodobno u predvorju
  mjesta() {
    const e = this.g.pohod?.moja;
    return MJESTA.filter((m) => !e?.clanovi.some((c) => c.bot === m.id));
  }

  update(dt) {
    const tu = this.g.region === 'predvorje';
    if (!tu && !this.psi) return;
    if (!this.psi) this.napravi();
    const slobodni = tu ? this.mjesta() : [];
    for (const p of this.psi) {
      p.mesh.visible = slobodni.some((m) => m.id === p.id);
      if (!p.mesh.visible) continue;
      const blizu = Math.hypot(p.x - this.g.pos.x, p.z - this.g.pos.z) < 6;
      p.mesh.userData.update(dt, { moving: false, running: false, swimming: false, pose: blizu ? null : 'sit', wag: blizu ? 1.8 : 0.7, zivo: true });
    }
  }

  dispose() {
    for (const p of this.psi || []) {
      oslobodi(p.mesh);
      this.g.scene.remove(p.mesh);
    }
    this.psi = null;
  }
}
