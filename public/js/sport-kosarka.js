// Košarka u Sportskom svijetu: ulično igralište i utakmica. Pravila su u sport-kosarka-pravila.js.
import * as THREE from 'three';
import { KosarkaIgra, TEREN, KOS, TRICA, MJERA, zeleno } from './sport-kosarka-pravila.js';
import { EkipniPrikaz } from './sport-ekipna-prikaz.js';
import { BOJE, igraliste, podloga, tribina, reflektor } from './sport-modeli.js';
import { razmak, kutDo, razlikaKuta } from './sport-ekipna.js';
import { rng } from './sport-logika.js';

export function kosarkaSvijet(W) {
  const { hx, hz } = TEREN;
  igraliste(W, { id: 'sp_kosarka_teren', x: TEREN.x, z: TEREN.z }, (A) => {
    podloga(A, hx * 2 + 3, hz * 2 + 3, (c) => {
      c.fillStyle = '#2f6f8f';
      c.fillRect(-hx - 1.5, -hz - 1.5, hx * 2 + 3, hz * 2 + 3);
      c.fillStyle = '#d9803f';
      c.fillRect(-hx, -hz, hx * 2, hz * 2);
      c.strokeStyle = '#ffffff';
      c.strokeRect(-hx, -hz, hx * 2, hz * 2);
      c.beginPath();
      c.moveTo(0, -hz);
      c.lineTo(0, hz);
      c.moveTo(2.2, 0);
      c.arc(0, 0, 2.2, 0, 7);
      c.stroke();
      for (const s of [-1, 1]) {
        const k = s * (hx - KOS.odRuba);
        c.fillStyle = s < 0 ? '#3f8cff' : '#ff5648';
        c.fillRect(s > 0 ? hx - 6 : -hx, -2.6, 6, 5.2);
        c.strokeRect(s > 0 ? hx - 6 : -hx, -2.6, 6, 5.2);
        c.beginPath();
        c.arc(k, 0, TRICA, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? (3 * Math.PI) / 2 : Math.PI / 2);
        c.lineTo(s * hx, s > 0 ? -TRICA : TRICA);
        c.moveTo(k, s > 0 ? TRICA : -TRICA);
        c.lineTo(s * hx, s > 0 ? TRICA : -TRICA);
        c.stroke();
      }
    }, { m: 24 });
    for (const s of [-1, 1]) {
      const k = s * (hx - KOS.odRuba);
      A.valjak(0.13, 0.17, 3.6, BOJE.siva, s * (hx + 0.7), 1.8, 0, 8);
      A.krug(s * (hx + 0.7), 0, 0.3, 3.6);
      A.kutija(1.9, 0.14, 0.14, BOJE.siva, s * (hx - 0.2), 3.3, 0);
      A.kutija(0.08, 1.2, 1.9, BOJE.bijela, k + s * 0.62, KOS.h + 0.55, 0);
      A.kutija(0.1, 0.5, 0.65, BOJE.crvena, k + s * 0.6, KOS.h + 0.35, 0);
      A.mesh(new THREE.TorusGeometry(KOS.r, 0.035, 8, 22), 0xff6a2a, k, KOS.h, 0, [Math.PI / 2, 0, 0]);
      const mreza = new THREE.Mesh(new THREE.CylinderGeometry(KOS.r, KOS.r * 0.6, 0.6, 12, 3, true), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.6 }));
      mreza.position.set(k, KOS.h - 0.32, 0);
      mreza.userData.giba = true;
      A.g.add(mreza);
      // ograda iza koša
      A.kutija(0.1, 1.1, hz * 2 + 3, BOJE.tamna, s * (hx + 1.45), 0.55, 0);
      A.zid(s * (hx + 1.45), 0, 0.14, hz * 2 + 3, 1.1);
      reflektor(A, s * (hx - 1), hz + 6.4, { x: 0, z: 0 }, 8);
      reflektor(A, s * (hx - 1), -hz - 3, { x: 0, z: 0 }, 8);
    }
    A.kutija(hx * 2 + 3, 1.1, 0.1, BOJE.tamna, 0, 0.55, hz + 1.45);
    A.zid(0, hz + 1.45, hx * 2 + 3, 0.14, 1.1);
    // prema trgu je ulaz
    for (const [a, b] of [[-hx - 1.5, -16], [-12, hx + 1.5]]) {
      A.kutija(b - a, 1.1, 0.1, BOJE.tamna, (a + b) / 2, 0.55, -hz - 1.45);
      A.zid((a + b) / 2, -hz - 1.45, b - a, 0.14, 1.1);
    }
    tribina(A, 0, hz + 2.6, 28, 0, { redova: 3, boja: 0xff8a3a });
    A.kutija(7, 1.7, 0.25, BOJE.tamna, 4, 5, -hz - 4);
    for (const ry of [0, Math.PI]) A.ploca(['🏀 KOŠARKA 🏀'], 4, 5, -hz - 4 + Math.cos(ry) * 0.14, ry, 6.6, 1.4, '#8a3d14');
    for (const x of [1.4, 6.6]) A.valjak(0.12, 0.15, 4.2, BOJE.siva, x, 2.1, -hz - 4, 8);
  }, { doseg: 330, r: 32 });
}

export class Kosarka extends EkipniPrikaz {
  constructor(u) {
    super(u, new KosarkaIgra({ sastav: u.sastav, tezina: u.p.tezina, sjeme: rng(u.sjeme)() * 1e9, trening: u.p.nacin === 'sam', p: u.p }), { polumjer: 0.24, boja: 0xe0762c, puni: 1 });
    this.tekstProduzetka = 'Neriješeno! Prvi koš odlučuje.';
  }
  get daljina() {
    return razmak(this.ja, this.sim.kos(this.ja.ekipa));
  }
  get skokNajvise() {
    return super.skokNajvise * (this.sim.v === 'mjesec' ? 1.45 : 1);
  }
  /** Dok cilja i kad pusti loptu, pas se sam okrene prema košu. */
  premaKosu(k = 1) {
    this.g.ry += razlikaKuta(kutDo(this.g.pos, this.sim.kos(this.ja.ekipa)), this.g.ry) * k;
  }
  update(dt) {
    super.update(dt);
    if (this.drzim && this.imam) this.premaKosu(1 - Math.exp(-dt * 14));
  }
  potez(vrsta, k) {
    if (vrsta === 'sut' && this.imam) this.premaKosu();
    super.potez(vrsta, k);
  }
  /** Bez lopte je [Skok] isto što i Blok; s loptom pas skoči i loptu nosi sa sobom. */
  skok() {
    if (this.imam || this.sim.sam || this.u.faza !== 'igra') return false;
    this.bezLopteSut();
    return true;
  }
  radnja(id, dolje) {
    // tik do koša nema mjere: pas odmah zakucava
    if (id === 'sut' && dolje && this.imam && this.daljina < this.sim.zakucaj && this.u.faza === 'igra') return this.potez('sut', MJERA);
    super.radnja(id, dolje);
  }
  bezLopteSut() {
    this.potez('blok');
    if (this.g.grounded) this.g.jumpQueued = this.g.time;
  }
  odskoci(id, h) {
    if (id === this.u.jaId) {
      this.g.vy = h * 5.2;
      this.g.grounded = false;
    } else this.skoci(id, h);
  }
  svoje(d) {
    const S = this.sim;
    const a = this.g.audio;
    if (d.v === 'kos') {
      const moji = d.e === this.ja?.ekipa;
      this.pisi(S.sam ? `+${d.n}` : `${this.ime(d.id)} +${d.n}${d.zak ? ' ZAKUCAVANJE!' : d.tri ? ' TRICA!' : ''}${d.vatra ? ' 🔥' : ''}`, 2.2);
      const K = S.kos(d.e);
      if (d.id === this.u.jaId && d.zak) this.g.setFlag('sp_zakucao');
      if (d.tri || d.zak) this.slavi(K.x, K.y, K.z, moji);
      else a.tone?.(moji ? 784 : 392, 0.18, 'triangle', 0.16);
      a.noise?.(0.16, 0.12, 2600);
    } else if (d.v === 'sut' || d.v === 'zakucava') {
      this.odskoci(d.id, d.v === 'sut' ? 0.8 : 1.5);
      if (d.id === this.u.jaId && d.v === 'sut') this.pisi(d.z ? 'Savršeno!' : d.b ? 'Brzi šut! Drži za sigurniji.' : 'Malo prerano ili prekasno', 1);
    } else if (d.v === 'skok') {
      if (d.id !== this.u.jaId) this.skoci(d.id, 1.3);
    } else if (d.v === 'obruc') a.tone?.(330, 0.12, 'square', 0.07, 0, -60);
    else if (d.v === 'blok') {
      a.noise?.(0.12, 0.2, 500);
      this.pisi(`${this.ime(d.id)}: BLOK!`, 1.6);
    }
  }
  hud() {
    const h = super.hud();
    if (this.sim.sam) h.b = `🏀 ${this.sim.rez[0]}`;
    if (h.mjera) {
      const z = zeleno(this.ja.s.preciznost, this.daljina, this.sim.sire(this.ja));
      Object.assign(h.mjera, { od: Math.round((MJERA - z) * 100) / 100, do: Math.round((MJERA + z) * 100) / 100 });
    }
    return h;
  }
  gumbi() {
    const l = this.imam;
    const [uzmi, dodaj, sut, finta] = super.gumbi();
    Object.assign(sut, l ? {} : { icon: '✋', name: 'Blok', ugasen: false });
    finta.name = 'Lažnjak';
    return this.sim.sam ? [{ ...sut, n: 3, ugasen: !l, icon: '🏀', name: 'Pucaj' }] : [uzmi, dodaj, sut, finta];
  }
  cilj() {
    if (!this.imam) return super.cilj();
    const K = this.sim.kos(this.ja.ekipa);
    return { x: K.x, z: K.z, label: 'koš' };
  }
  ishod(rez) {
    const e = this.ja?.ekipa || 0;
    const [m, p] = [rez.r?.[e] || 0, rez.r?.[1 - e] || 0];
    if (this.sim.sam) return { zvjezdice: m >= 24 ? 3 : m >= 14 ? 2 : m >= 6 ? 1 : 0, rezultat: m, opis: `Poena u minuti: ${m}.` };
    const moji = rez.s?.[this.ja?.i] || 0;
    return { pobjeda: m === p ? null : m > p, opis: `Rezultat ${m} : ${p}.${moji ? ` Tvojih poena: ${moji}.` : ''}` };
  }
}
