// Doček Nove godine u Zagrebu i Brodu: predstava dronova na nebu (dronovi.js), pogled u nebo, zadnja
// minuta s odbrojavanjem, paket za slavlje i rekviziti. Raspored i scenarij: docek-podaci.js.
import * as THREE from 'three';
import { jeBozic } from './bozic-podaci.js';
import { predstava, sljedeca, slikaNeba, ponoc, novaGodina, dijeliPaket, popraviDocek, jos } from './docek-podaci.js';
import { REKVIZITI, POKLON_DOCEKA, cistiRekviziti } from './advent-podaci.js';
import { Dronovi, KOLIKO, SIRINA } from './dronovi.js';
import { osvjeziSat, tocnoSada } from './tocan-sat.js';
import { vidljivoTijelo } from './guzva.js';
import { rastSRazinom } from './nagrade.js';
import { keyText } from './ui.js';

// gdje na nebu lete: iznad Trga u Zagrebu i iznad Trga pobjede u Brodu
const NEBO = { zagreb: { x: -5, y: 76, z: -74 }, brod: { x: 0, y: 70, z: -56 } };
const SIRE = 1.45; // slike su na nebu toliko veće nego u dronovi.js
const SARENO = [0xff5a4a, 0xffd23f, 0x5fd86a, 0x4fb0ff, 0xff8ad0, 0xb48cff];
const V = new THREE.Vector3();
const L = new THREE.Vector3();
const mrtvo = (o) => {
  o?.removeFromParent();
  o?.traverse((x) => {
    x.geometry?.dispose();
    x.material?.dispose?.();
  });
};

export class Docek {
  constructor(game) {
    this.g = game;
    this.st = game.progress.docek = popraviDocek(game.progress.docek);
    this.st.rekviziti = cistiRekviziti(this.st.rekviziti);
    this.sat = 0;
    this.gleda = false; // pas gleda u nebo
    this.kadarT = 0;
    this.u = []; // rekviziti u upotrebi: { v, mesh, do, t, stvar }
    this.traka = null;
    this.zadnjiBroj = null;
  }

  dispose() {
    document.body.classList.remove('gledaNebo');
    this.ugasi();
    for (const r of this.u) mrtvo(r.stvar);
    this.u = [];
    this.traka?.remove();
  }

  get mjesto() {
    return NEBO[this.g.region] || null;
  }
  /** Predstava koja se upravo vidi (samo u Zagrebu i Brodu). */
  get sada() {
    return this.mjesto ? this.pr : null;
  }
  /** Glazba za vrijeme predstave (zvuk-svijeta.js). */
  get tema() {
    return this.sada ? (this.pr.vrsta === 'velika' ? 'bz_docek' : 'bz_nebo') : null;
  }
  onRegion() {
    this.pogledaj(false);
    this.ugasi();
  }

  // ------------------------------------------------------------ paket za slavlje
  podijeli() {
    const g = this.g;
    if (this.st.dobio || !dijeliPaket(tocnoSada()) || !g.started || g.traveling || g.ui.dialogueOpen || g.ui.modalOpen) return;
    // novom igraču prvo mala stanka, da pročita dobrodošlicu
    if (g.novak && g.time < 25) return;
    this.st.dobio = true;
    this.st.paket = true;
    this.st.rekviziti = cistiRekviziti([...this.st.rekviziti, ...POKLON_DOCEKA]);
    g.saveSoon();
    g.audio.achievement?.();
    this.trake(g.dog, 1);
    if (this.sada) {
      // predstava već traje: paket stiže bez razgovora, da ne prekrije nebo
      g.ui.toast({ icon: '🎁', kind: 'quest', ms: 9000, title: `Paket za doček ${novaGodina(tocnoSada())}.`, text: 'Šeširić i svjetleća ogrlica su pod Ukrasi, a štapić, mjehurići, trake i trubica pod Pokreti (🎭).' });
      return;
    }
    g.ui.openDialogue({
      npc: { name: `Paket za doček ${novaGodina(tocnoSada())}.`, emoji: '🎁' }, questTag: 'POKLON ZA TEBE',
      lines: [
        `Sretna Nova godina uskoro stiže! U paketu su novogodišnji šeširić i svjetleća ogrlica. Obuci ih pod Ukrasi.`,
        `Tu su i rekviziti za slavlje: ${POKLON_DOCEKA.map((id) => `${REKVIZITI[id].icon} ${REKVIZITI[id].ime}`).join(', ')}. Nađeš ih pod Pokreti (🎭) i koristiš koliko god puta želiš.`,
        `Veliki doček s dronovima počinje 31. 12. u 23:50 na Trgu u Zagrebu i na Trgu u Brodu. Ništa ne puca, pa se nijedan pas ne prestraši!`,
      ],
      options: [
        { label: 'Obuci šeširić 🎉', primary: true, action: () => { g.ui.closeDialogue(); this.obuci(); } },
        { label: 'Hvala!', action: () => g.ui.closeDialogue() },
      ],
    });
  }
  obuci() {
    const s = this.g.ukrasi?.st;
    if (!s) return;
    s.nosi = { ...s.nosi, glava: 'g_docek', vrat: 'v_sjaj' };
    this.g.ukrasi.spremi?.();
    this.g.obuci();
    this.g.saveSoon();
  }

  // ------------------------------------------------------------ rekviziti
  /** Gumbi u prozoru s pokretima (pokretiui.js). */
  html() {
    if (!this.st.rekviziti.length) return '';
    return `<h3 class="pkNaslov">🎉 Za slavlje</h3><div class="pkSvi pkSlavlje">${this.st.rekviziti.map((id) => `<button type="button" data-rek="${id}" title="${REKVIZITI[id].opis}"><i>${REKVIZITI[id].icon}</i><span>${REKVIZITI[id].ime}</span></button>`).join('')}</div>`;
  }
  dodajRekvizit(id) {
    this.st.rekviziti = cistiRekviziti([...this.st.rekviziti, id]);
  }
  upotrijebi(id) {
    const g = this.g;
    if (!this.st.rekviziti.includes(id) || g.traveling) return;
    if (g.time < (this.smijeOd || 0)) return;
    this.smijeOd = g.time + 1.2;
    this.pokreni(id, g.dog, 1);
    g.net?.send?.({ t: 'obj', region: g.region, id: `do_${g.selfId}`.slice(0, 40), s: { v: id, n: Math.floor(Math.random() * 1e6) } });
  }
  /** Prijatelj je upotrijebio rekvizit. */
  naMrezu(m) {
    if (!String(m.id || '').startsWith('do_') || !m.s || m.region !== this.g.region || !Object.hasOwn(REKVIZITI, m.s.v)) return;
    const r = this.g.remotes.get(m.from);
    if (r?.mesh.visible) this.pokreni(m.s.v, r.mesh, Math.max(0, 1 - r.mesh.position.distanceTo(this.g.pos) / 30));
  }
  pokreni(id, mesh, glas) {
    const g = this.g;
    // isti rekvizit na istom psu počinje ispočetka
    this.u = this.u.filter((r) => {
      if (r.v !== id || r.mesh !== mesh) return true;
      mrtvo(r.stvar);
      return false;
    });
    if (id === 'trake') return this.trake(mesh, glas);
    if (id === 'truba') {
      [[523, 0], [523, 0.16], [659, 0.32], [784, 0.48], [659, 0.72], [784, 0.88]].forEach(([f, d]) => {
        if (glas <= 0) return;
        g.audio.tone?.(f, 0.2, 'triangle', 0.12 * glas, d);
        g.audio.tone?.(f * 2, 0.14, 'sine', 0.04 * glas, d);
      });
      for (let i = 0; i < 6; i++) g.effects.poslije(i * 0.16, () => this.cestice(mesh, 3, { oblik: 'zvijezda', vy: 2.2, boja: SARENO[i] }));
      return;
    }
    const r = { v: id, mesh, t: 0, traje: REKVIZITI[id].traje, razmak: 0, stvar: null };
    if (id === 'stapic') {
      const s = new THREE.Group();
      const m = new THREE.MeshBasicMaterial({ color: 0x7af0ff });
      const o = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), m);
      o.rotation.z = Math.PI / 2;
      s.add(o);
      s.position.set(0, -0.055, 0.29);
      s.userData.boja = m;
      const tijelo = vidljivoTijelo([...g.remotes.values()].find((q) => q.mesh === mesh)) || mesh;
      (tijelo.userData.parts?.head || tijelo).add(s);
      r.stvar = s;
      if (glas > 0) g.audio.tone?.(1200, 0.12, 'sine', 0.05 * glas, 0, 600);
    }
    this.u.push(r);
  }
  cestice(mesh, n, o) {
    const p = mesh.position;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28;
      this.g.effects.cestica({ x: p.x + Math.cos(a) * 0.5, y: p.y + 0.9, z: p.z + Math.sin(a) * 0.5, vx: Math.cos(a) * 0.8, vz: Math.sin(a) * 0.8, life: 1.8, size: 0.2, sjaj: 0.7, otpor: 1, ...o });
    }
  }
  /** Papirnate trake i konfeti padaju odozgo, bez ikakvog praska. */
  trake(mesh, glas = 1) {
    const g = this.g;
    const { x, y, z } = mesh.position;
    const n = Math.round(90 * g.effects.mnozi);
    for (let i = 0; i < n; i++) {
      g.effects.cestica({
        x: x + (Math.random() - 0.5) * 7, y: y + 4 + Math.random() * 3.5, z: z + (Math.random() - 0.5) * 7, vy: -0.4 - Math.random() * 0.7, otpor: 0.4, gravity: 0.35, njise: 2.2,
        life: 4 + Math.random() * 2.5, boja: SARENO[i % 6], size: 0.1 + Math.random() * 0.12, oblik: i % 8 === 0 ? 'zvijezda' : 'papir', sjaj: 0.2, rot: i, vr: (Math.random() - 0.5) * 8, floor: y + 0.03,
      });
    }
    if (glas > 0) [784, 988, 1175].forEach((f, i) => g.audio.tone?.(f, 0.3, 'triangle', 0.05 * glas, i * 0.09));
  }
  vodiRekvizite(dt) {
    const g = this.g;
    for (let i = this.u.length - 1; i >= 0; i--) {
      const r = this.u[i];
      r.t += dt;
      if (r.t > r.traje || !r.mesh.parent) {
        mrtvo(r.stvar);
        this.u.splice(i, 1);
        continue;
      }
      r.razmak -= dt;
      const p = r.mesh.position;
      if (r.v === 'stapic') {
        const c = r.stvar.userData.boja.color.setHSL((r.t * 0.12) % 1, 0.95, 0.66);
        if (r.razmak <= 0) {
          r.razmak = 0.05;
          r.stvar.getWorldPosition(V);
          g.effects.cestica({ x: V.x, y: V.y, z: V.z, life: 1.1, boja: c.getHex(), size: 0.17, sjaj: 1, vy: 0.12, a: 0.8 });
        }
      } else if (r.v === 'mjehurici' && r.razmak <= 0) {
        r.razmak = 0.09;
        const a = Math.random() * 6.28;
        g.effects.cestica({ x: p.x + Math.cos(a) * 0.6, y: p.y + 0.4 + Math.random() * 0.5, z: p.z + Math.sin(a) * 0.6, vx: Math.cos(a) * 0.5, vy: 0.7 + Math.random() * 0.7, vz: Math.sin(a) * 0.5, otpor: 0.3, njise: 1.4, life: 2.6, boja: [0xbfeaff, 0xffd8f0, 0xd8ffe4][Math.floor(Math.random() * 3)], size: 0.14 + Math.random() * 0.2, oblik: 'prsten', sjaj: 0.5, a: 0.65 });
      } else if (r.v === 'srce' && r.razmak <= 0) {
        r.razmak = 0.12;
        const a = r.t * 3.2;
        g.effects.cestica({ x: p.x + Math.cos(a) * 1.05, y: p.y + 0.7 + Math.sin(r.t * 2) * 0.3, z: p.z + Math.sin(a) * 1.05, vy: 0.35, life: 1.5, boja: 0xff3a4a, size: 0.24, oblik: 'srce', sjaj: 0.5 });
      }
    }
  }

  // ------------------------------------------------------------ predstava
  upali() {
    const g = this.g;
    const n = KOLIKO[g.platform?.gfx] || KOLIKO.high;
    this.dron = new Dronovi(n);
    const { x, y, z } = this.mjesto;
    this.dron.grupa.position.set(x, y, z);
    g.scene.add(this.dron.grupa);
  }
  ugasi() {
    this.dron?.dispose();
    this.dron = null;
    if (this.mrak) {
      this.mrak = 0;
      if (this.g.region !== 'zagreb' && this.g.region !== 'divljina' && this.g.region !== 'stribor') this.g.skyRig?.setTama(null);
    }
  }

  // ------------------------------------------------------------ pogled u nebo
  interactions() {
    if (!this.sada || this.g.mounted || this.g.activity) return [];
    return [{ d: 3.4, prompt: this.gleda ? 'spusti pogled' : 'gledaj u nebo', run: () => this.pogledaj(!this.gleda) }];
  }
  pogledaj(da) {
    this.gleda = da;
    document.body.classList.toggle('gledaNebo', da);
    this.stajao = this.g.pos.clone();
  }
  /** Kamera iza psa, nisko, s pogledom prema dronovima. */
  kamera(cam, dt) {
    if (this.gleda && (!this.sada || this.g.ui.dialogueOpen || Math.hypot(this.g.pos.x - this.stajao.x, this.g.pos.z - this.stajao.z) > 0.5)) this.pogledaj(false);
    this.kadarT = Math.max(0, Math.min(1, this.kadarT + (this.gleda ? dt : -dt) * 1.1));
    if (!this.gleda || !this.mjesto) {
      if (this.kadarT > 0) {
        this.kadarT = 0;
        this.g.snapCamera = false;
      }
      return false;
    }
    const p = this.g.pos;
    const m = this.mjesto;
    const dx = m.x - p.x;
    const dz = m.z - p.z;
    const d = Math.hypot(dx, dz) || 1;
    let nazad = 4.6;
    while (nazad > 1.4 && this.g.world.isBlocked(p.x - (dx / d) * nazad, p.z - (dz / d) * nazad, 0.3, p.y + 1)) nazad -= 0.4;
    V.set(p.x - (dx / d) * nazad, 0, p.z - (dz / d) * nazad);
    V.y = Math.max(p.y + 0.75, this.g.world.groundHeight(V.x, V.z) + 0.55);
    // u kadru su i pas i nebo: gleda malo ispod sredine slike
    const kut = Math.atan2(m.y - V.y, d + nazad) - 0.2;
    L.set(V.x + (dx / d) * 10, V.y + Math.tan(kut) * 10, V.z + (dz / d) * 10);
    const k = 1 - Math.exp(-dt * 3.2);
    cam.position.lerp(V, k);
    this.smjer ||= new THREE.Vector3();
    if (this.kadarT < 0.05) this.smjer.copy(cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(10).add(cam.position));
    this.smjer.lerp(L, k);
    cam.lookAt(this.smjer);
    return true;
  }

  // ------------------------------------------------------------ popis i traka
  trackerItem() {
    if (!this.mjesto || !this.sl || this.pr) return null;
    const do0 = this.sl.od - tocnoSada();
    if (this.sl.vrsta === 'velika' ? do0 > 6 * 3600000 : do0 > 15 * 60000) return null;
    return { usput: true, title: this.sl.vrsta === 'velika' ? '🎆 Veliki doček na Trgu' : '✨ Dronovi nad Trgom', step: `Počinje za ${jos(do0)}`, progress: 0 };
  }
  prikaziTraku(tekst) {
    if (!tekst) {
      this.traka?.classList.add('hidden');
      return;
    }
    if (!this.traka) {
      this.traka = document.createElement('div');
      this.traka.id = 'docekTraka';
      document.body.appendChild(this.traka);
    }
    this.traka.classList.remove('hidden');
    if (this.traka.textContent !== tekst) this.traka.textContent = tekst;
  }

  // ------------------------------------------------------------ svaka slika
  update(dt) {
    const g = this.g;
    this.vodiRekvizite(dt);
    this.sat -= dt;
    const ms = tocnoSada();
    if (this.sat <= 0) {
      this.sat = 0.5;
      this.blagdan = jeBozic(ms);
      this.pr = this.blagdan ? predstava(ms) : null;
      this.sl = this.blagdan ? sljedeca(ms) : null;
      if (this.blagdan) osvjeziSat();
      if (this.blagdan) this.podijeli();
      this.najavi(ms);
      const kraj = ponoc(ms);
      this.prikaziTraku(this.sada?.vrsta === 'velika' && ms < kraj && kraj - ms > 60500 ? `${novaGodina(ms)}. stiže za ${jos(kraj - ms)}` : '');
    }
    const S = this.sada;
    // nebo se za predstavu polako zamrači, a poslije opet razvedri
    const zeli = S ? 1 : 0;
    if (this.mrak !== zeli && (this.mrak || zeli)) {
      this.mrak = Math.max(0, Math.min(1, (this.mrak || 0) + (zeli ? dt : -dt) * 0.4));
      if (g.region === 'brod') g.skyRig?.setTama(this.mrak > 0 ? Math.max(this.mrak, g.zvijezde?.tama || 0) : null);
    }
    if (!S) {
      if (this.dron) {
        this.dron.update('', 0, 3, g.time);
        this.gasi = (this.gasi || 0) + dt;
        if (this.gasi > 4) {
          this.dron.dispose();
          this.dron = null;
          this.gasi = 0;
        }
      }
      return;
    }
    this.gasi = 0;
    if (!this.dron) this.upali();
    const s = slikaNeba(ms);
    if (!s) return;
    this.dron.update(s.slika, s.t, s.traje, g.time);
    // slika je uvijek okrenuta gledatelju, ma gdje stajao u gradu
    const c = g.camera.position;
    const o = this.dron.grupa;
    o.rotation.y = Math.atan2(c.x - o.position.x, c.z - o.position.z);
    // na uspravnom mobitelu nebo je usko, pa se natpis stisne da stane
    const cam = g.camera;
    const pola = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * c.distanceTo(o.position);
    o.scale.setScalar(Math.min(SIRE, (pola * 0.92) / (SIRINA / 2)));
    if (s.odbrojavanje && s.odbrojavanje <= 10 && s.odbrojavanje !== this.zadnjiBroj) {
      this.zadnjiBroj = s.odbrojavanje;
      g.audio.tone?.(s.odbrojavanje > 3 ? 660 : 880, 0.18, 'triangle', 0.1);
      g.ui.toast?.({ icon: '⏳', tema: 'brojac', title: `${s.odbrojavanje}…`, text: '', ms: 900 });
    }
    if (S.vrsta === 'velika' && ms >= ponoc(ms)) this.novaJe(ms);
  }

  najavi(ms) {
    const g = this.g;
    if (!this.mjesto || !g.started || g.traveling || g.ui.dialogueOpen) return;
    const pr = this.pr;
    if (!pr) return;
    const kljuc = `${pr.vrsta}:${pr.od}`;
    if (this.st.javljeno === kljuc) return;
    this.st.javljeno = kljuc;
    g.audio.achievement?.();
    if (ms >= ponoc(ms) && pr.vrsta === 'velika') return;
    g.ui.toast({
      icon: '✨', kind: 'quest', ms: 9000, title: pr.vrsta === 'velika' ? 'Veliki doček počinje!' : 'Dronovi crtaju po nebu!',
      text: this.g.ui.rod ? this.g.ui.rod(keyText('Pritisni [E] za pogled u nebo.')) : keyText('Pritisni [E] za pogled u nebo.'),
    });
  }

  /** Otkucala je ponoć. */
  novaJe(ms) {
    const g = this.g;
    if (this.st.docekao || !g.started || g.traveling) return;
    this.st.docekao = true;
    const god = novaGodina(ms);
    g.saveSoon();
    for (let i = 0; i < 6; i++) g.effects.poslije(i * 2.6, () => !g.disposed && this.trake(g.dog, i ? 0 : 1));
    for (let i = 0; i < 4; i++) g.effects.poslije(0.5 + i * 3.2, () => !g.disposed && g.zvuk?.zvuk('zvono', (i % 2) - 0.5, 0.9));
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => g.audio.tone?.(f, 0.4, 'triangle', 0.1, i * 0.18));
    g.rewardSimple({ bones: 100, xp: Math.round(150 * rastSRazinom(g.levelInfo.level)), icon: '🎆', title: `Sretna nova ${god}. godina!`, text: 'Puno sreće, zdravlja i dugih šetnji tebi i svima tvojima!' });
    g.unlock('zg_docek');
  }
}
