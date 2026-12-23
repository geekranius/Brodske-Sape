// „Zvijezde Velikog Psa” u igri: korak questa tipa `zvijezda` (iskra, ples, straža, pratnja, crta) i
// zviježđe na nebu koje raste s pričom. Zadatak računa pas koji ga je počeo; psi u blizini dobivaju
// sliku stanja, vide isto i pomažu (položaj i lavež ionako stižu preko mreže). Tko ima isti korak,
// završi ga zajedno s njim, a tko nema, dobije malu nagradu za pomoć.
import * as THREE from 'three';
import { QUEST_BY_ID, NPC_BY_ID, REGION_INFO } from './content.js';
import { createShadow } from './models.js';
import { keyText, meetsRequire } from './ui.js';
import { udioZaDanas, napomenaUdjela, rastSRazinom } from './nagrade.js';
import { ZvjezdaniZadatak, IGRE, SVJETALA, DOHVAT, kamenje } from './zvijezde-logika.js';
import { ZV_QUESTS, ZV_NASLOV, ZV_UKUPNO, ZVIJEZDE_PSA, CRTE_PSA, OBRIS_PSA } from './zvijezde-sadrzaj.js';

const SUMRAK = 0.5; // koliko se smrači dok traje zadatak
const BOJE = [0x9fd8ff, 0xffd36b, 0xff9ec4, 0xa8f0b0, 0xc9a8ff, 0xffb27a, 0x8ff0e8, 0xfff2a0];
const TONOVI = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

let sjaj = null;
/** Mekani krug svjetla sa šest zraka, jednom nacrtan za sve zvijezde. */
function slikaSjaja() {
  if (sjaj) return sjaj;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.12, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    x.save();
    x.translate(64, 64);
    x.rotate((i * Math.PI) / 4);
    const d = i % 2 ? 30 : 62;
    const z = x.createLinearGradient(-d, 0, d, 0);
    z.addColorStop(0, 'rgba(255,255,255,0)');
    z.addColorStop(0.5, 'rgba(255,255,255,0.75)');
    z.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = z;
    x.fillRect(-d, -1.4, d * 2, 2.8);
    x.restore();
  }
  sjaj = new THREE.CanvasTexture(c);
  return sjaj;
}
function odsjaj(boja, vel, { magla = true, a = 1 } = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: slikaSjaja(), color: boja, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: a, fog: magla }));
  s.scale.setScalar(vel);
  return s;
}

function oblikZvijezde(r1 = 0.42, r2 = 0.19, d = 0.16) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? r2 : r1;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  g.translate(0, 0, -d / 2);
  return g;
}

/** Svijetla crta između dvije zvijezde na tlu; prati brijeg. */
function stvoriCrtu(a, b, tlo, boja) {
  const t = Array.from({ length: 7 }, (_, i) => { const x = a.x + ((b.x - a.x) * i) / 6; const z = a.z + ((b.z - a.z) * i) / 6; return V(x, tlo(x, z) + 0.3, z); });
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t), 12, 0.09, 5), new THREE.MeshBasicMaterial({ color: boja, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending }));
}

/** Živa zvijezda s očima: glavni lik svih zadataka. */
function stvoriZvijezdu() {
  const g = new THREE.Group();
  const tijelo = new THREE.Group();
  tijelo.position.y = 1;
  g.add(tijelo);
  tijelo.add(new THREE.Mesh(oblikZvijezde(), new THREE.MeshLambertMaterial({ color: 0xffe28a, emissive: 0xffc24a, emissiveIntensity: 0.9 })));
  const oko = new THREE.MeshBasicMaterial({ color: 0x2a2036 });
  for (const s of [-1, 1]) for (const x of [-0.09, 0.09]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), oko);
    o.scale.y = 1.5;
    o.position.set(x, 0.05, s * 0.15);
    tijelo.add(o);
  }
  const halo = odsjaj(0xffd98a, 3.4, { a: 0.8 });
  halo.position.y = 1;
  g.add(halo);
  g.userData = { tijelo, halo };
  return g;
}

function stvoriKristal() {
  const g = new THREE.Group();
  const kamen = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.95, 0.4, 9), new THREE.MeshLambertMaterial({ color: 0x6a7088 }));
  kamen.position.y = 0.2;
  g.add(kamen);
  const z = stvoriZvijezdu();
  z.position.y = 0.35;
  g.add(z);
  const svjetla = Array.from({ length: SVJETALA }, (_, i) => {
    const a = (i / SVJETALA) * Math.PI * 2;
    const s = odsjaj(0x9fd8ff, 0.9);
    s.position.set(Math.cos(a) * 1.2, 0.7, Math.sin(a) * 1.2);
    g.add(s);
    return s;
  });
  g.userData = { zvijezda: z, svjetla };
  return g;
}

export class Zvijezde {
  constructor(game) {
    this.g = game;
    this.moj = null; // { kljuc, q, korak, z: ZvjezdaniZadatak }
    this.tudi = new Map(); // id psa → { k, s, at }
    this.prizor = null;
    this.tama = 0;
    this.pokaz = 0; // koliko još sekundi pokazuje nebo nakon nove zvijezde
    this.t = 0;
    this.slanje = 0;
    this.provjera = 3;
    this.napraviNebo();
    this.osvjeziNebo();
  }

  // ------------------------------------------------------------ zviježđe na nebu
  napraviNebo() {
    const rig = this.g.skyRig;
    if (!rig?.group) return;
    const g = (this.nebo = new THREE.Group());
    g.name = 'veliki-pas';
    // južno nebo, iznad krovova, a dovoljno nisko da stane u kadar i kad kamera gleda ravno
    const smjer = V(0.12, 0.33, 1).normalize();
    g.position.copy(smjer).multiplyScalar(385);
    g.lookAt(0, 0, 0);
    g.scale.setScalar(5);
    this.zvj = {};
    for (const [i, z] of ZVIJEZDE_PSA.entries()) {
      const s = odsjaj(z.id === 'sirius' ? 0xcfe8ff : BOJE[i % BOJE.length], z.v * 2.6, { magla: false, a: 0 });
      s.position.set(z.x, z.y, 0);
      s.renderOrder = -8;
      g.add(s);
      this.zvj[z.id] = s;
    }
    const nadi = (id) => ZVIJEZDE_PSA.find((z) => z.id === id);
    this.crte = CRTE_PSA.map(([a, b]) => {
      const A = nadi(a);
      const B = nadi(b);
      const l = new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(B.x - A.x, B.y - A.y) - 1, 0.07), new THREE.MeshBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      l.position.set((A.x + B.x) / 2, (A.y + B.y) / 2, 0);
      l.rotation.z = Math.atan2(B.y - A.y, B.x - A.x);
      l.renderOrder = -8;
      g.add(l);
      return { a, b, l };
    });
    // obris psa oko zvijezda: vidi se kad je priča ispričana
    const o = new THREE.CatmullRomCurve3(OBRIS_PSA.map(([x, y]) => V(x, y, 0)), true, 'catmullrom', 0.35);
    this.obris = new THREE.Mesh(new THREE.TubeGeometry(o, 160, 0.055, 4, true), new THREE.MeshBasicMaterial({ color: 0xbcd8ff, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    this.obris.renderOrder = -8;
    g.add(this.obris);
    rig.group.add(g);
  }

  osvjeziNebo() {
    const f = this.g.progress.flags || {};
    this.ima = new Set(ZVIJEZDE_PSA.filter((z) => f[`zv_${z.id}`]).map((z) => z.id));
    this.cijeli = !!f.zv_cijeli;
  }

  crtajNebo() {
    if (!this.nebo) return;
    const jako = Math.min(1, (this.g.skyRig.tama || 0) * 2.4);
    this.nebo.visible = jako > 0.03 && this.ima.size > 0;
    if (!this.nebo.visible) return;
    for (const z of ZVIJEZDE_PSA) {
      const s = this.zvj[z.id];
      s.visible = this.ima.has(z.id);
      const nova = this.pokaz > 0 && (this.nova === z.id || this.nova === 'sve') ? 1 + Math.abs(Math.sin(this.t * 2.2)) * 1.4 : 1;
      s.material.opacity = jako * (0.82 + 0.18 * Math.sin(this.t * 2 + z.x * 3));
      s.scale.setScalar(z.v * 2.6 * nova);
    }
    for (const c of this.crte) c.l.material.opacity = this.ima.has(c.a) && this.ima.has(c.b) ? jako * 0.4 : 0;
    this.obris.visible = this.cijeli;
    this.obris.material.opacity = jako * (this.pokaz > 0 ? 0.75 : 0.4);
  }

  /** Nova zvijezda poleti s tla na nebo, a sumrak je pokaže. */
  poleti(id, od) {
    const g = this.g;
    const z = ZVIJEZDE_PSA.find((x) => x.id === id);
    this.nova = id;
    this.pokaz = 12;
    const y = g.world.groundHeight(od.x, od.z) + 1;
    g.effects.stup(V(od.x, y - 1, od.z), 0xffe28a, { r: 1.1, h: 40, life: 3 });
    g.effects.raketa?.(V(od.x, y, od.z), V(od.x + 6, y + 26, od.z + 24), 0xffe9a8);
    g.audio.achievement();
    setTimeout(() => {
      if (g.disposed) return;
      this.osvjeziNebo();
      g.ui.toast({ icon: '🌠', title: `${z.ime} je opet na nebu!`, text: `Pogledaj visoko prema jugu. Zviježđe Veliki Pas ima ${this.ima.size} od ${ZVIJEZDE_PSA.length} zvijezda, a vidiš ga svake noći.`, kind: 'quest', ms: 10000 });
    }, 1600);
  }

  /** Kraj priče: cijeli Veliki Pas zasvijetli i ostane s obrisom na nebu. */
  ozivi(od) {
    const g = this.g;
    const y = g.world.groundHeight(od.x, od.z);
    this.nova = 'sve';
    this.pokaz = 24;
    this.osvjeziNebo();
    g.audio.achievement();
    for (let i = 0; i < ZVIJEZDE_PSA.length; i++) {
      setTimeout(() => {
        if (g.disposed) return;
        const a = (i / ZVIJEZDE_PSA.length) * Math.PI * 2;
        const p = V(od.x + Math.cos(a) * 7, y, od.z + Math.sin(a) * 7);
        g.effects.stup(p, BOJE[i], { r: 0.8, h: 40, life: 3 });
        g.effects.fireworks(V(p.x, y + 7, p.z));
        g.audio.tone(TONOVI[i], 0.7, 'triangle', 0.16);
      }, 350 * i);
    }
    setTimeout(() => {
      if (!g.disposed) g.ui.toast({ icon: '🌌', title: 'Veliki Pas je opet cijeli!', text: 'Pogledaj visoko prema jugu: sada se vidi cijeli pas. Čuvat će te svake noći.', kind: 'quest', ms: 14000 });
    }, 3000);
  }

  // ------------------------------------------------------------ priča
  onQuest(q) {
    if (!q.zv) return;
    const g = this.g;
    g.unlock('zv_prva');
    if (q.zv >= 4) g.unlock('zv_cetiri');
    if (q.zv >= ZV_UKUPNO) g.unlock('zv_cijeli');
    this.najavi(3200);
  }

  /** Javi kad pas smije početi sljedeće poglavlje (jednom po poglavlju). */
  najavi(za = 0) {
    const g = this.g;
    const p = g.progress;
    const dalje = ZV_QUESTS.find((q) => !p.quests[q.id]);
    if (!dalje || p.flags[`zvn_${dalje.zv}`] || !meetsRequire(dalje, p)) return;
    p.flags[`zvn_${dalje.zv}`] = true;
    const lik = NPC_BY_ID[dalje.giver];
    const kraj = REGION_INFO[dalje.region];
    setTimeout(() => {
      if (!g.disposed) g.ui.toast({ icon: '🌠', title: `${ZV_NASLOV}: ${dalje.zv}. poglavlje`, text: `„${dalje.title}”. ${lik.name} te čeka (${kraj.icon} ${kraj.short}).`, kind: 'quest', ms: 11000 });
    }, za);
    g.saveSoon();
  }

  oznaka(q) {
    return `${ZV_NASLOV.toUpperCase()} · ${q.zv}/${ZV_UKUPNO}`;
  }

  // ------------------------------------------------------------ zadatak
  korakOd(kljuc) {
    const [id, i] = String(kljuc).split('.');
    const q = QUEST_BY_ID[id];
    const korak = q?.steps[+i];
    return korak?.type === 'zvijezda' ? { q, korak, kraj: korak.region || q.region } : null;
  }

  /** Koraci koje pas sada ima u ovom kraju: [{ kljuc, q, korak }]. */
  moji() {
    const g = this.g;
    const out = [];
    for (const q of ZV_QUESTS) {
      const st = g.progress.quests[q.id];
      if (st?.status !== 'active') continue;
      const korak = q.steps[st.step];
      if (korak?.type === 'zvijezda' && (korak.region || q.region) === g.region) out.push({ kljuc: `${q.id}.${st.step}`, q, korak });
    }
    return out;
  }

  udaljen(k, s = null) {
    const { x, z } = this.g.pos;
    const od = [k, ...(s?.i ? [{ x: s.i[0], z: s.i[1] }] : [])];
    return Math.min(...od.map((p) => Math.hypot(x - p.x, z - p.z)));
  }

  /** Zadatak drugog psa kojem je ovaj pas dovoljno blizu da ga vidi. */
  tudiBlizu() {
    let best = null;
    for (const [id, o] of this.tudi) {
      if (this.t - o.at > 3) { this.tudi.delete(id); continue; }
      const k = this.korakOd(o.k);
      if (!k || k.kraj !== this.g.region) continue;
      const d = this.udaljen(k.korak, o.s);
      if (d < 70 && (!best || d < best.d)) best = { id, d, kljuc: o.k, ...k, s: o.s };
    }
    return best;
  }

  naMrezu(m) {
    const r = this.g.remotes.get(m.id);
    if (!m.s) { this.tudi.delete(m.id); return; }
    const k = this.korakOd(m.k);
    if (!k) return;
    this.tudi.set(m.id, { k: m.k, s: m.s, at: this.t });
    // dva psa počela su isti zadatak: ostaje onaj s manjim brojem
    if (this.moj?.kljuc === m.k && !this.moj.z.gotovo && String(m.id) < String(this.g.selfId)) this.moj = null;
    if (!m.s.g) return;
    this.tudi.delete(m.id);
    if (k.kraj !== this.g.region || this.udaljen(k.korak, m.s) > k.korak.r + 12) return;
    const od = m.s.i ? { x: m.s.i[0], z: m.s.i[1] } : k.korak;
    this.slavi(k.korak, od);
    const imam = this.moji().find((x) => x.kljuc === m.k);
    if (imam) this.zavrsi(imam.q, imam.korak, od, true);
    else this.pomogao(r?.name || 'prijatelju');
  }

  pomogao(ime) {
    const g = this.g;
    const u = udioZaDanas(g.progress, 'zvijezde');
    const xp = Math.round(60 * rastSRazinom(g.levelInfo.level) * u);
    g.addXp(xp);
    g.unlock('zv_zajedno');
    g.ui.toast({ icon: '🤝', title: 'Zajedno ste uspjeli!', text: `Hvala na pomoći! +${xp} XP.${napomenaUdjela(u)}` });
  }

  slavi(korak, od) {
    const g = this.g;
    const y = g.world.groundHeight(od.x, od.z);
    g.effects.fireworks(V(od.x, y + 4, od.z));
    g.effects.ring(V(od.x, y, od.z), 0xffe28a, 3, 1.2);
    g.audio.success();
  }

  zavrsi(q, korak, od, zajedno) {
    const g = this.g;
    if (zajedno) g.unlock('zv_zajedno');
    g.finishStep(q.id);
    if (korak.setFlag === `zv_${korak.zvijezda}`) this.poleti(korak.zvijezda, od);
    if (korak.setFlag === 'zv_cijeli') this.ozivi(od);
  }

  /** Radi li pas upravo zvjezdani zadatak: tada ga umor ne zaustavlja i otimači ga puste na miru. */
  get radim() {
    const s = this.stanje;
    return !!s && this.udaljen(s.korak, s.s) < s.korak.r + 6;
  }

  /** Lavež (svoj ili prijateljev) koji tjera sjene. */
  onBark(x, z) {
    this.moj?.z.lavez(x, z);
  }

  psi() {
    const g = this.g;
    const k = this.moj.korak;
    const s = this.moj.z.gdje();
    const uz = (p) => Math.min(Math.hypot(p.x - k.x, p.z - k.z), Math.hypot(p.x - s.x, p.z - s.z)) < k.r + 6;
    const out = [];
    if (uz(g.pos)) out.push({ x: g.pos.x, z: g.pos.z });
    for (const r of g.remotes.values()) if (r.region === g.region && uz(r.target)) out.push({ x: r.target.x, z: r.target.z });
    return out;
  }

  stani() {
    if (!this.moj) return;
    this.g.net.zvijezde(this.moj.kljuc, null);
    this.moj = null;
  }

  onRegion() {
    this.stani();
    this.tudi.clear();
    this.stanje = null;
    this.makni();
    this.tama = 0;
    this.pokaz = 0;
  }

  zapocni(c) {
    const g = this.g;
    this.moj = { ...c, z: new ZvjezdaniZadatak(c.korak) };
    const i = IGRE[c.korak.igra];
    g.selectQuest?.(c.q.id, true);
    g.ui.toast({ icon: i.icon, title: i.ime, text: keyText(i.kratko), ms: 7000 });
    g.audio.tone(523, 0.3, 'sine', 0.12);
    g.audio.tone(784, 0.5, 'sine', 0.1, 0.15);
  }

  update(dt) {
    const g = this.g;
    this.t += dt;
    if ((this.provjera -= dt) < 0) { this.provjera = 5; this.najavi(); }
    const tudi = this.tudiBlizu();
    if (!this.moj && !g.traveling) {
      const c = this.moji().find((x) => this.udaljen(x.korak) < (x.korak.igra === 'pratnja' ? DOHVAT.pratnja : x.korak.r - 1));
      if (c && tudi?.kljuc !== c.kljuc) this.zapocni(c);
    }
    const m = this.moj;
    if (m) {
      const st = g.progress.quests[m.q.id];
      const psi = this.psi();
      const zadnji = `${m.q.id}.${st?.step}` !== m.kljuc || st.status !== 'active';
      this.sam = psi.length ? 0 : (this.sam || 0) + dt;
      if (zadnji) this.stani();
      else if (this.sam > 4 && m.korak.igra !== 'pratnja') {
        this.stani();
        g.ui.toast({ icon: '💤', title: 'Zadatak čeka', text: 'Vrati se u svijetli krug kad budeš {spreman|spremna}.' });
      } else if (this.udaljen(m.korak, m.z.slika()) > 90) this.stani();
      else {
        if (!g.ui.modalOpen || psi.length > 1) m.z.korak(Math.min(dt, 0.1), psi);
        for (const d of m.z.uzmiDogadaje()) this.dogadaj(d, m);
        this.slanje -= dt;
        if (this.moj && g.remotes.size && (this.slanje <= 0 || m.z.gotovo)) {
          this.slanje = 0.14;
          g.net.zvijezde(m.kljuc, m.z.slika());
        }
        if (m.z.gotovo) {
          const od = m.z.gdje();
          const s = psi.length > 1;
          this.moj = null;
          this.slavi(m.korak, od);
          this.zavrsi(m.q, m.korak, od, s);
        }
      }
    }
    // što se crta: moj zadatak, tuđi u blizini, ili mirno mjesto koje čeka
    const ceka = this.moj ? null : this.moji().find((x) => this.udaljen(x.korak) < 120);
    const s = this.moj ? { ...this.moj, s: this.moj.z.slika(), radi: true } : tudi ? { ...tudi, radi: true } : ceka ? { ...ceka, s: {}, radi: false } : null;
    this.crtaj(s, dt);
    this.stanje = s?.radi ? s : null;
    this.sumrak(dt, s);
    this.pokaz = Math.max(0, this.pokaz - dt);
    this.crtajNebo();
  }

  sumrak(dt, s) {
    const g = this.g;
    const cilj = (s?.radi && this.udaljen(s.korak, s.s) < s.korak.r + 14) || this.pokaz > 0 ? SUMRAK : 0;
    if (!cilj && !this.tama) return;
    const prije = this.tama;
    this.tama = cilj > this.tama ? Math.min(cilj, this.tama + dt * 0.35) : Math.max(cilj, this.tama - dt * 0.25);
    // u Divljini nebo vodi gradnja.js i sama uzme veću tamu (vidi nebo())
    if (g.region === 'divljina' || this.tama === prije) return;
    const rig = g.skyRig;
    if (!rig || rig.mood === 'cave') return;
    const osnovno = g.region === 'stribor' ? 0.32 : null;
    if (!this.tama) { rig.zadanaTama = osnovno; rig.osvjezi(true); return; }
    // prava noć ostaje noć: sumrak samo potamni dan
    if (rig.zadanaTama == null || osnovno != null) this.podloga = prije ? this.podloga : rig.tama;
    rig.setTama(Math.max(this.podloga || 0, osnovno || 0, this.tama));
  }

  // ------------------------------------------------------------ zvuk i poruke
  dogadaj([sto, a, b], m) {
    const g = this.g;
    const tlo = (x, z, dy = 0) => V(x, g.world.groundHeight(x, z) + dy, z);
    const ui = (icon, title, text) => g.ui.toast({ icon, title, text, ms: 3600 });
    switch (sto) {
      case 'ulov':
        g.effects.burst(tlo(a, b, 1), 0xffe28a, 40, 6, { up: 3, oblik: 'zvijezda', size: 0.3 });
        g.audio.pickup();
        if (m.z.n < m.korak.count) ui('✨', `Ulov ${m.z.n}/${m.korak.count}`, 'Iskra je odskočila na drugu stranu kruga!');
        break;
      case 'tvoj red': ui('🐾', 'Sad ti!', 'Stani na kamenje istim redom.'); break;
      case 'krivo':
        g.audio.error();
        ui('💫', 'Skoro!', 'Pogledaj isti red još jednom.');
        break;
      case 'kolo': ui('💫', `${a}. krug je gotov!`, 'Sljedeći red je malo dulji. Gledaj!'); break;
      case 'val': ui('👻', `${a}. val sjena`, keyText('Priđi svakoj i zalaj ([B]).')); break;
      case 'obranjeno': ui('🔮', `Val ${a} je obranjen!`, 'Kristal je dobio malo svjetla. Udahni.'); break;
      case 'popila': g.audio.tone(220, 0.3, 'sine', 0.14, 0, -80); break;
      case 'ugaslo': ui('🌑', 'Svjetlo se ugasilo', 'Nema veze! Zvijezda se odmorila, isti val kreće ponovno.'); break;
      case 'sjena':
        g.effects.burst(tlo(a, b, 1), 0x8a4bff, 24, 5, { up: 2, gravity: 2 });
        break;
      case 'zasjeda': ui('👻', 'Sjene su opkolile zvijezdu!', keyText('Priđi i zalaj ([B]).')); break;
      case 'nosi': g.audio.tone(660, 0.25, 'sine', 0.12); break;
      case 'crta':
        g.effects.burst(tlo(a, b, 1), 0xffe28a, 26, 5, { up: 3, oblik: 'zvijezda', size: 0.28 });
        g.audio.tone(TONOVI[(m.z.n - 1) % TONOVI.length], 0.5, 'triangle', 0.18);
        break;
      case 'blijedi': ui('✏️', 'Svjetlo je izblijedjelo', 'Vratilo se na zvijezdu. Sad imaš malo više vremena!'); break;
      case 'ceka': ui('🌠', 'Zvijezda te čeka', 'Bez tebe ne ide dalje. Vrati se do nje.'); break;
      default:
    }
  }

  trackerItem() {
    const s = this.stanje;
    if (!s) return null;
    const i = IGRE[s.korak.igra];
    const x = s.s;
    const korak = {
      iskra: () => `Ulov ${x.n || 0}/${s.korak.count}${x.o ? ' · umorila se, sad!' : ''}`,
      ples: () => (x.d < 0 ? 'Gledaj red…' : `Ponovi red: ${x.d}/${x.m}`),
      straza: () => `Val ${Math.min(s.korak.valovi?.length || 1, (x.n || 0) + 1)}/${s.korak.valovi?.length} · svjetla ${x.v}/${SVJETALA}`,
      crta: () => (x.c ? `Nosi svjetlo! ${'●'.repeat(Math.max(1, Math.ceil((x.f || 0) * 5)))}` : `Dotakni svjetlo · crta ${(x.n || 0) + 1}/${s.korak.crte?.length}`),
      pratnja: () => (x.s?.length ? keyText('Otjeraj sjene lavežom ([B])') : 'Ostani blizu zvijezde'),
    }[s.korak.igra]();
    return { title: `${i.icon} ${i.ime}`, step: korak, progress: (x.p || 0) / 100 };
  }

  cilj(korak) {
    const s = this.stanje;
    if (s?.korak === korak && s.s.c) {
      const p = korak.tocke[korak.crte[s.s.n]?.[1]];
      if (p) return { x: p.x, z: p.z, label: 'sljedeća zvijezda' };
    }
    const i = s?.korak === korak && s.s.i;
    return i ? { x: i[0], z: i[1], label: 'zvijezda' } : { x: korak.x, z: korak.z, label: IGRE[korak.igra].ime };
  }

  // ------------------------------------------------------------ prizor
  makni() {
    if (!this.prizor) return;
    const p = this.prizor;
    this.g.scene.remove(p.grupa);
    p.trag?.stop();
    p.grupa.traverse((o) => { if (!o.isSprite) o.geometry?.dispose?.(); if (o.material && !Array.isArray(o.material)) o.material.dispose(); });
    this.prizor = null;
  }

  napravi(kljuc, korak) {
    const g = this.g;
    const y = (x, z) => g.world.groundHeight(x, z);
    const grupa = new THREE.Group();
    const p = (this.prizor = { kljuc, grupa, sjene: new Map(), kam: [], tocke: [], crte: [], ton: -1 });
    // rub kruga: male iskre na tlu, prate brijeg
    const rub = [];
    const n = korak.igra === 'pratnja' ? 14 : 36;
    const r = korak.igra === 'pratnja' ? 3 : korak.r;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = korak.x + Math.cos(a) * r;
      const z = korak.z + Math.sin(a) * r;
      rub.push(x, y(x, z) + 0.25, z);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(rub, 3));
    p.rub = new THREE.Points(rg, new THREE.PointsMaterial({ map: slikaSjaja(), color: 0xbfe0ff, size: 1.1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    grupa.add(p.rub);
    if (korak.igra === 'ples') {
      for (const [i, q] of kamenje(korak).entries()) {
        const k = new THREE.Group();
        k.position.set(q.x, y(q.x, q.z), q.z);
        const ploca = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.16, 24), new THREE.MeshLambertMaterial({ color: 0x59607c, emissive: BOJE[i], emissiveIntensity: 0.12 }));
        ploca.position.y = 0.06;
        const znak = new THREE.Mesh(oblikZvijezde(0.75, 0.33, 0.03), new THREE.MeshBasicMaterial({ color: BOJE[i], transparent: true, opacity: 0.55 }));
        znak.rotation.x = -Math.PI / 2;
        znak.position.y = 0.17;
        const h = odsjaj(BOJE[i], 4, { a: 0 });
        h.position.y = 0.8;
        k.add(ploca, znak, h);
        grupa.add(k);
        p.kam.push({ k, ploca, znak, h, a: 0 });
      }
    }
    if (korak.igra === 'crta') {
      korak.tocke.forEach((q, i) => {
        const m = new THREE.Mesh(oblikZvijezde(0.7, 0.32, 0.06), new THREE.MeshLambertMaterial({ color: BOJE[i % BOJE.length], emissive: BOJE[i % BOJE.length], emissiveIntensity: 0.2 }));
        m.rotation.x = -Math.PI / 2;
        m.position.set(q.x, y(q.x, q.z) + 0.14, q.z);
        const h = odsjaj(BOJE[i % BOJE.length], 3, { a: 0.15 });
        h.position.set(q.x, y(q.x, q.z) + 0.8, q.z);
        grupa.add(m, h);
        p.tocke.push({ m, h });
      });
      for (const [a, b] of korak.crte) {
        const l = stvoriCrtu(korak.tocke[a], korak.tocke[b], y, 0xffe28a);
        grupa.add(l);
        p.crte.push(l);
      }
    }
    if (korak.igra === 'straza') {
      p.kristal = stvoriKristal();
      p.kristal.position.set(korak.x, y(korak.x, korak.z), korak.z);
      grupa.add(p.kristal);
    } else {
      p.zv = stvoriZvijezdu();
      p.zv.position.set(korak.x, y(korak.x, korak.z), korak.z);
      grupa.add(p.zv);
    }
    if (korak.put) {
      // put zvijezde: niz sitnih svjetala do kraja
      const t = [];
      for (let i = 1; i < korak.put.length; i++) {
        const a = korak.put[i - 1];
        const b = korak.put[i];
        const d = Math.hypot(b.x - a.x, b.z - a.z);
        for (let s = 0; s < d; s += 2.5) { const x = a.x + ((b.x - a.x) * s) / d; const z = a.z + ((b.z - a.z) * s) / d; t.push(x, y(x, z) + 0.15, z); }
      }
      const tg = new THREE.BufferGeometry();
      tg.setAttribute('position', new THREE.Float32BufferAttribute(t, 3));
      grupa.add(new THREE.Points(tg, new THREE.PointsMaterial({ map: slikaSjaja(), color: 0xffe6a8, size: 0.6, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })));
    }
    g.scene.add(grupa);
    return p;
  }

  crtaj(s, dt) {
    if (!s) { this.makni(); return; }
    if (this.prizor?.kljuc !== s.kljuc) { this.makni(); this.napravi(s.kljuc, s.korak); }
    const g = this.g;
    const p = this.prizor;
    const x = s.s;
    const tlo = (a, b) => g.world.groundHeight(a, b);
    p.rub.material.opacity = 0.55 + Math.sin(this.t * 2.4) * 0.25;
    const u = 1 - Math.exp(-dt * 12);
    if (p.zv) {
      const [cx, cz] = x.i || [s.korak.x, s.korak.z];
      const o = p.zv.position;
      if (Math.hypot(cx - o.x, cz - o.z) > 7) o.set(cx, tlo(cx, cz), cz);
      const bx = o.x;
      const bz = o.z;
      o.x += (cx - o.x) * u;
      o.z += (cz - o.z) * u;
      o.y = tlo(o.x, o.z);
      const brz = Math.hypot(o.x - bx, o.z - bz) / Math.max(dt, 1e-3);
      const { tijelo, halo } = p.zv.userData;
      tijelo.position.y = 1 + Math.sin(this.t * (brz > 3 ? 9 : 2.4)) * 0.14;
      tijelo.rotation.y += dt * (brz > 3 ? 7 : 0.9);
      tijelo.rotation.z = x.o ? Math.sin(this.t * 5) * 0.25 : 0; // umorna se ljulja
      halo.position.y = tijelo.position.y;
      halo.material.opacity = (x.o ? 0.45 : 0.8) + Math.sin(this.t * 3) * 0.12;
      if (s.radi && s.korak.igra !== 'ples' && (p.isk = (p.isk || 0) - dt) < 0) {
        p.isk = 0.07;
        g.effects.cestica({ x: o.x, y: o.y + 0.9, z: o.z, vx: (Math.random() - 0.5) * 0.8, vy: -0.3, vz: (Math.random() - 0.5) * 0.8, life: 0.9, boja: 0xffe28a, size: 0.22, oblik: 'iskra', sjaj: 0.9, jako: 1.3, treperi: 0.5 });
      }
    }
    if (p.kristal) {
      const { zvijezda, svjetla } = p.kristal.userData;
      const v = x.v ?? SVJETALA;
      zvijezda.userData.tijelo.rotation.y += dt * 0.8;
      zvijezda.userData.halo.scale.setScalar(2 + v * 0.55 + Math.sin(this.t * 3) * 0.2);
      svjetla.forEach((l, i) => { l.visible = i < v; });
    }
    if (p.kam.length) {
      if (x.l !== p.ton && x.l >= 0 && s.radi) g.audio.tone(TONOVI[x.l], 0.5, 'triangle', 0.16);
      p.ton = x.l ?? -1;
      if (x.zd !== p.zd && x.zd >= 0) {
        const k = p.kam[x.zd];
        g.audio.tone(TONOVI[x.zd], 0.4, 'triangle', 0.18);
        g.effects.ring(k.k.position.clone(), BOJE[x.zd], 1.2, 0.6);
      }
      p.zd = x.zd;
      p.kam.forEach((k, i) => {
        const cilj = i === x.l || i === x.zd ? 1 : 0;
        k.a += (cilj - k.a) * (1 - Math.exp(-dt * (cilj ? 20 : 6)));
        k.ploca.material.emissiveIntensity = 0.12 + k.a * 1.1;
        k.znak.material.opacity = 0.55 + k.a * 0.45;
        k.h.material.opacity = k.a * 0.95;
      });
    }
    if (p.crte.length) {
      const n = x.g ? p.crte.length : x.n || 0;
      const [, cilj] = s.korak.crte[n] || [];
      const gotove = new Set(s.korak.crte.slice(0, n).flat());
      p.crte.forEach((l, i) => { l.material.opacity = i < n ? 0.9 : i === n ? 0.28 + Math.sin(this.t * 5) * 0.14 : 0.05; });
      p.tocke.forEach(({ m, h }, i) => {
        const zove = i === cilj && x.c;
        m.material.emissiveIntensity = gotove.has(i) || zove ? 1 : 0.2;
        h.material.opacity = zove ? 0.75 + Math.sin(this.t * 8) * 0.25 : gotove.has(i) ? 0.5 : 0.12;
        h.scale.setScalar(zove ? 5 : 3);
      });
      p.zv.scale.setScalar(x.c ? 0.55 + 0.45 * (x.f || 0) : 1);
    }
    const zive = new Set();
    for (const [id, sx, sz] of x.s || []) {
      zive.add(id);
      let o = p.sjene.get(id);
      if (!o) {
        o = createShadow();
        o.position.set(sx, tlo(sx, sz), sz);
        p.grupa.add(o);
        p.sjene.set(id, o);
        g.effects.dim(o.position, 0x3a2a5a, 5, { size: 0.6 });
      }
      o.position.x += (sx - o.position.x) * u;
      o.position.z += (sz - o.position.z) * u;
      o.position.y = tlo(o.position.x, o.position.z);
      o.userData.update(dt, this.t + id);
    }
    for (const [id, o] of p.sjene) {
      if (zive.has(id)) continue;
      if (!this.moj) g.effects.burst(o.position.clone().setY(o.position.y + 1), 0x8a4bff, 18, 4, { up: 2, gravity: 2 });
      p.grupa.remove(o);
      p.sjene.delete(id);
    }
  }

  dispose() {
    this.stani();
    this.makni();
    if (this.nebo) this.nebo.parent?.remove(this.nebo);
  }
}
