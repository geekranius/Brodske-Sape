// Igra s loptom u pregledniku (nogomet, košarka…): lopta, botovi, potezi igrača, zvuk i mreža.
// Pravila su u klasi izvedenoj iz EkipnaIgra (sport-ekipna.js). Voditelj računa, ostali crtaju što im javi.
import * as THREE from 'three';
import { loptaMesh, oslobodi } from './zabava-modeli.js';

const SALJI = 0.1; // s između dvije poruke o stanju
const vrijeme = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.ceil(Math.max(0, s)) % 60).padStart(2, '0')}`;

export class EkipniPrikaz {
  constructor(u, sim, { polumjer, boja = null, puni = 0.9 }) {
    this.u = u;
    this.g = u.g;
    this.sim = sim;
    this.polumjer = polumjer;
    this.puni = puni; // s držanja do pune jačine
    this.lopta = loptaMesh(polumjer);
    if (boja) this.lopta.traverse((o) => o.isMesh && (o.material = new THREE.MeshLambertMaterial({ color: boja })));
    this.sjena = new THREE.Mesh(new THREE.CircleGeometry(polumjer * 1.3, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
    this.sjena.rotation.x = -Math.PI / 2;
    this.g.scene.add(this.lopta, this.sjena);
    this.saljiZa = 0;
    this.drzim = 0; // kad je počelo držanje šuta
    this.mirDo = 0;
    this.skokovi = new Map(); // id → { od, h }
    this.natpis = '';
    this.natpisDo = 0;
    this.namjesti(sim.mjesta(0));
    this.mjestaBotova(0, true);
  }
  get ja() {
    return this.sim.poId.get(this.u.jaId);
  }
  get imam() {
    return !!this.ja && this.sim.kod === this.ja;
  }
  ime(id) {
    return this.u.natjecatelj(id)?.ime || '';
  }
  pisi(t, s = 2) {
    this.natpis = t;
    this.natpisDo = this.g.time + s;
  }
  /** Moj pas na svoje mjesto (početak, nakon gola). */
  namjesti(mjesta) {
    const m = mjesta.get(this.u.jaId);
    if (m) this.u.postavi(m.x, m.z, m.ry);
  }

  // ------------------------------------------------------------ svaki kadar
  update(dt) {
    const S = this.sim;
    const g = this.g;
    const u = this.u;
    for (const p of S.igraci) {
      if (p.bot && u.voditelj) continue;
      const q = u.gdje(p.id);
      if (q && !p.bot) Object.assign(p, { x: q.x, z: q.z, ry: q.ry, vx: q.vx, vz: q.vz, dy: Math.max(0, q.y - S.teren.y) });
    }
    if (u.faza === 'igra') {
      if (u.voditelj) {
        // sporo računalo: više malih koraka umjesto jednog velikog
        for (let t = Math.min(dt, 0.25); t > 1e-4; t -= 1 / 30) S.korak(Math.min(t, 1 / 30));
        const e = S.uzmiDogadaje();
        for (const d of e) this.dogadaj(d);
        this.zaPoslati = (this.zaPoslati || []).concat(e.filter((d) => d.v !== 'promasio'));
        this.saljiZa -= dt;
        if (this.saljiZa <= 0 || S.gotovo) {
          this.saljiZa = SALJI;
          u.posalji({ m: S.stanje(), e: this.zaPoslati.splice(0, 12) });
        }
        if (S.gotovo) u.zavrsi({ r: S.rez, s: S.igraci.map((p) => p.golovi) });
      } else {
        S.t += dt;
        S.loptaKorak(dt, true);
      }
      this.uGranicama();
    }
    this.mjestaBotova(dt);
    this.crtajLoptu(dt);
    // predugo držanje: lopta ode sama
    if (this.drzim && g.time - this.drzim > this.puni + 0.35) this.pustiSut();
    if (this.drzim && !this.imam) this.drzim = 0;
  }
  /** Odraz u igri s loptom: od 0,8 do 1,2 m, ovisno o statu skok, a ne o svim pojačanjima psa. */
  get skokNajvise() {
    return 5.6 + 1.2 * (this.ja?.s.skok ?? 0.5);
  }
  uGranicama() {
    const T = this.sim.teren;
    const P = this.g.pos;
    P.x = THREE.MathUtils.clamp(P.x, T.x - T.hx + 0.3, T.x + T.hx - 0.3);
    P.z = THREE.MathUtils.clamp(P.z, T.z - T.hz + 0.3, T.z + T.hz - 0.3);
  }
  skoci(id, h) {
    this.skokovi.set(id, { od: this.g.time, h });
  }
  mjestaBotova(dt, odmah = false) {
    for (const p of this.sim.igraci) {
      if (!p.bot) continue;
      const s = this.skokovi.get(p.id);
      const t = s ? (this.g.time - s.od) / 0.6 : 1;
      this.u.bot(p.id, p.x, p.z, p.ry, { trci: p.trci, y: t < 1 ? this.sim.teren.y + s.h * 4 * t * (1 - t) : null, glatko: !odmah });
    }
  }
  crtajLoptu(dt) {
    const L = this.sim.lopta;
    const M = this.lopta.position;
    const d = Math.hypot(L.x - M.x, L.y - M.y, L.z - M.z);
    const k = d > 6 ? 1 : 1 - Math.exp(-dt * 30);
    const px = M.x;
    const pz = M.z;
    M.x += (L.x - M.x) * k;
    M.y += (L.y - M.y) * k;
    M.z += (L.z - M.z) * k;
    if (d < 6) {
      this.lopta.rotateOnWorldAxis(OX, (M.z - pz) / this.polumjer);
      this.lopta.rotateOnWorldAxis(OZ, -(M.x - px) / this.polumjer);
    }
    this.sjena.position.set(M.x, this.sim.teren.y + 0.07, M.z);
  }

  // ------------------------------------------------------------ potezi
  potez(vrsta, k = 0) {
    const u = this.u;
    if (u.faza !== 'igra') return;
    const g = this.g;
    if (u.voditelj) this.sim.potez(u.jaId, vrsta, k, g.ry);
    else u.posalji({ r: [vrsta, Math.round(k * 100) / 100, Math.round(g.ry * 100) / 100] }, u.voditeljId);
  }
  radnja(id, dolje) {
    if (this.u.faza !== 'igra') return;
    if (id === 'sut') {
      if (dolje && this.imam) {
        this.drzim = this.g.time;
        this.potez('drzi');
      } else if (!dolje && this.drzim) this.pustiSut();
      else if (dolje) this.bezLopteSut?.();
      return;
    }
    if (!dolje) return;
    if (id === 'uzmi') this.potez('oduzmi');
    else if (id === 'dodaj') {
      this.potez(this.imam ? 'dodaj' : 'trazi');
      if (!this.imam) this.g.audio.bark?.(0.25);
    } else if (id === 'finta') this.potez('finta');
  }
  get jacina() {
    return this.drzim ? Math.min(1, (this.g.time - this.drzim) / this.puni) : 0;
  }
  pustiSut() {
    const k = this.jacina;
    this.drzim = 0;
    this.potez('sut', k);
  }
  brzina() {
    const me = this.ja;
    let m = this.u.brzinaMul() * (this.g.time < this.mirDo ? 0.25 : 1);
    if (this.imam) m *= 0.93 * (this.sim.kontakt?.(me) ?? 1);
    if (this.drzim) m *= 0.6;
    return m;
  }

  // ------------------------------------------------------------ mreža
  primi(od, d) {
    if (this.u.voditelj) {
      if (Array.isArray(d.r) && this.u.natjecatelj(od)) this.sim.potez(od, String(d.r[0]), Number(d.r[1]) || 0, Number(d.r[2]));
      return;
    }
    if (od !== this.u.voditeljId) return;
    if (d.m) this.sim.primiStanje(d.m);
    for (const e of d.e || []) this.dogadaj(e);
  }
  /** Stari voditelj je otišao, možda baš nakon pogotka: igra se nastavlja od centra. */
  postaoVoditelj() {
    this.sim.preuzmi?.();
  }
  otisao(id) {
    this.u.uBota(id);
    const p = this.sim.poId.get(id);
    if (p) Object.assign(p, { bot: true, s: this.u.natjecatelj(id).s });
  }

  // ------------------------------------------------------------ što se dogodilo (kod svih igrača isto)
  dogadaj(d) {
    const a = this.g.audio;
    const ja = this.u.jaId;
    const L = this.sim.lopta;
    if (d.v === 'sut' || d.v === 'dodaj') a.tone?.(d.v === 'sut' ? 150 : 210, 0.09, 'sine', 0.22, 0, -70);
    else if (d.v === 'oduzeo') {
      a.noise?.(0.1, 0.18, 700);
      if (d.od === ja) {
        this.mirDo = this.g.time + 0.5;
        this.pisi('Lopta je izgubljena!', 1.2);
      } else if (d.id === ja) this.pisi('Oduzeta lopta!', 1.2);
    } else if (d.v === 'prosao') {
      if (d.od === ja) {
        this.mirDo = this.g.time + 0.9;
        this.pisi('Nasjelo na fintu!', 1.2);
      } else if (d.id === ja) this.pisi('Kakva finta!', 1.2);
    } else if (d.v === 'finta') {
      const p = this.sim.poId.get(d.id);
      if (p && !this.u.voditelj) p.krajFinte = this.sim.t + 0.55;
      if (d.id === ja) a.tone?.(520, 0.12, 'triangle', 0.12, 0, 260);
    } else if (d.v === 'obrana') {
      a.tone?.(180, 0.14, 'square', 0.1);
      this.pisi('Kakva obrana!', 1.5);
    } else if (d.v === 'produzetak') {
      a.tone?.(880, 0.5, 'square', 0.08);
      this.pisi(this.tekstProduzetka, 3.5);
    }
    this.svoje?.(d, L);
  }
  slavi(x, y, z, moji) {
    this.g.effects?.confetti(new THREE.Vector3(x, y, z));
    if (moji) this.g.audio.success?.();
    else this.g.audio.tone?.(196, 0.4, 'triangle', 0.14, 0, -50);
  }

  // ------------------------------------------------------------ prikaz
  hud() {
    const S = this.sim;
    const [a, b] = S.rez;
    return {
      b: `🔵 ${a} : ${b} 🔴`,
      m: this.g.time < this.natpisDo ? this.natpis : `${vrijeme(S.trajanje - S.t)} · ${this.ja?.ekipa ? 'igraš za crvene' : 'igraš za plave'}`,
      mjera: this.drzim ? { k: this.jacina } : null,
    };
  }
  gumbi() {
    const l = this.imam;
    return [
      { id: 'uzmi', icon: '🐾', name: 'Uzmi', ugasen: l },
      { id: 'dodaj', icon: '🤝', name: l ? 'Dodaj' : 'Traži' },
      { id: 'sut', icon: this.u.def.icon, name: 'Pucaj', ugasen: !l },
      { id: 'finta', icon: '🌀', name: 'Finta', ugasen: !l },
    ];
  }
  cilj() {
    const L = this.sim.lopta;
    return this.imam ? null : { x: L.x, z: L.z, label: 'lopta' };
  }
  ugasi() {
    oslobodi(this.lopta);
    oslobodi(this.sjena);
  }
}
const OX = new THREE.Vector3(1, 0, 0);
const OZ = new THREE.Vector3(0, 0, 1);
