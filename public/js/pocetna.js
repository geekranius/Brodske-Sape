// Početni ekran: psi čekaju kraj fontane na Trgu, odabrani istupi pred kameru.
// Sve je u pravom svijetu Broda, pa igrač prije ulaska vidi igru, a ne sliku igre.
import * as THREE from 'three';
import { DOGS, DOG_BY_ID } from './content.js';
import { createDog } from './models.js';
import { DAN } from './divljina-teren.js';
import { spolPsa } from './jezik.js';

const NAPRIJED = { x: 0, z: 18.8 }; // mjesto odabranog psa
const RED_Z = 15.95; // ostali stoje tik ispred ruba fontane
const RAZMAK = 1.42;
const BRZINA = 2.6;
const JUTRO_MS = DAN.dan * 0.045 * 1000; // nisko jutarnje sunce sa strane
const UVOD_S = 3.4;
const KUT_IGRE = 58;
const POZE_REDA = ['sit', '', 'sit', 'lie', '', 'sit'];
const POZDRAVI = ['pozdrav', 'laj', 'paw', 'poklon'];
const mirno = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const meko = (u) => 1 - (1 - u) ** 4;

export class Pocetna {
  constructor({ scene, camera, world, onOdabir }) {
    this.scene = scene;
    this.camera = camera;
    this.world = world;
    this.onOdabir = onOdabir;
    this.lobby = document.getElementById('lobby');
    this.prozor = document.getElementById('pozornica');
    this.grupa = new THREE.Group();
    this.grupa.name = 'pocetna';
    this.psi = new Map();
    this.odabran = null;
    this.radi = false;
    this.t = 0;
    this.zum = 1;
    this.ulazi = false;
    this.mis = { x: 0, y: 0, sx: 0, sy: 0 };
    this.mjera = { cx: 0.5, cy: 0.5, h: 1, w: 1 };
    this.mjeriZa = 0;
    this.ray = new THREE.Raycaster();
    this.v = new THREE.Vector3();
    this.gdje = new THREE.Vector3();
    this.sjaj = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.74, 48),
      new THREE.MeshBasicMaterial({ color: 0xffce7a, transparent: true, opacity: 0.7, depthWrite: false }),
    );
    this.sjaj.rotation.x = -Math.PI / 2;
    this.sjaj.position.set(NAPRIJED.x, this.tlo(NAPRIJED.x, NAPRIJED.z) + 0.025, NAPRIJED.z);
    this.grupa.add(this.sjaj);
    this.lobby.addEventListener('pointermove', (e) => {
      this.mis.x = (e.clientX / innerWidth) * 2 - 1;
      this.mis.y = (e.clientY / innerHeight) * 2 - 1;
      if (e.pointerType === 'mouse' && this.prazno(e)) this.lobby.style.cursor = this.pogodi(e) ? 'pointer' : '';
    });
    this.lobby.addEventListener('click', (e) => {
      if (!this.prazno(e)) return;
      const id = this.pogodi(e);
      if (id) this.onOdabir?.(id);
    });
  }

  // klik mimo ploča i gumba: pogađa svijet iza sučelja
  prazno(e) {
    return e.target === this.lobby || e.target === this.prozor || e.target.classList.contains('lobbyInner');
  }

  tlo(x, z) {
    return this.world.groundHeight?.(x, z) ?? 0;
  }

  pogodi(e) {
    this.ray.setFromCamera(this.v.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, 0), this.camera);
    let naj = null;
    let najD = Infinity;
    const kutija = new THREE.Box3();
    for (const [id, p] of this.psi) {
      const g = p.model.position;
      kutija.min.set(g.x - 0.42, g.y, g.z - 0.42);
      kutija.max.set(g.x + 0.42, g.y + 1.25, g.z + 0.42);
      const t = this.ray.ray.intersectBox(kutija, this.v);
      const d = t ? t.distanceTo(this.ray.ray.origin) : Infinity;
      if (d < najD) [naj, najD] = [id, d];
    }
    return naj;
  }

  // „Moj pas” stoji u redu tek kad ga igrač napravi
  slozi() {
    const popis = DOGS.filter((d) => d.id !== 'moj' || d.izgled);
    for (const [id, p] of this.psi) {
      if (popis.some((d) => d.id === id)) continue;
      this.grupa.remove(p.model);
      this.psi.delete(id);
    }
    popis.forEach((d, i) => {
      // sredina reda ostaje prazna: tamo gdje stoji odabrani nitko ne viri iza njega
      const lijevo = Math.floor(popis.length / 2);
      const x = i < lijevo ? -(1.15 + (lijevo - 1 - i) * RAZMAK) : 1.15 + (i - lijevo) * RAZMAK;
      const red = { x, z: RED_Z + Math.abs(x) * 0.1 };
      const izgled = JSON.stringify([d.colors, d.look]);
      let p = this.psi.get(d.id);
      if (p && p.izgled !== izgled) {
        this.grupa.remove(p.model);
        p = null;
      }
      if (!p) {
        const model = createDog(d.id);
        model.position.set(red.x, this.tlo(red.x, red.z), red.z);
        model.rotation.y = -x * 0.09;
        this.grupa.add(model);
        p = { model, izgled, poza: '', pozaDo: 0, faza: i };
        this.psi.set(d.id, p);
      }
      p.red = red;
      p.mirna = POZE_REDA[i % POZE_REDA.length];
    });
  }

  odaberi(id) {
    if (id === this.odabran) return;
    this.odabran = id;
    const p = this.psi.get(id);
    if (p) p.pozdravi = true;
    this.sjaj.material.color.set(DOG_BY_ID[id]?.accent || '#ffce7a');
  }

  upali() {
    if (this.radi) return;
    this.radi = true;
    this.slozi();
    this.scene.add(this.grupa);
    this.t = this.vidjeno || mirno() ? UVOD_S : 0;
    this.vidjeno = true;
    this.zum = 1;
    this.ulazi = false;
    const rig = this.world.skyRig;
    rig.sat = JUTRO_MS;
    rig.oblaci = 0.15; // na početnom ekranu je uvijek vedro
    rig.osvjezi(true);
    this.camera.near = 0.1;
    this.mjeriZa = 0;
  }

  // prije ulaska u igru: kamera, sat i scena vraćaju se kako ih igra očekuje
  ugasi() {
    if (!this.radi) return;
    this.radi = false;
    this.scene.remove(this.grupa);
    const rig = this.world.skyRig;
    rig.sat = null;
    rig.oblaci = 0.5;
    rig.osvjezi(true);
    this.camera.clearViewOffset();
    this.camera.fov = KUT_IGRE;
    this.camera.near = 0.3;
    this.camera.updateProjectionMatrix();
  }

  // slobodan dio ekrana između ploča: tu mora stajati odabrani pas
  izmjeri() {
    const r = this.prozor.getBoundingClientRect();
    if (r.width < 20 || r.height < 20) return;
    this.mjera = { cx: r.left + r.width / 2, cy: r.top + this.lobby.scrollTop + r.height / 2, w: r.width, h: r.height };
  }

  update(dt) {
    if (!this.radi) return;
    this.t += dt;
    this.mjeriZa -= dt;
    if (this.mjeriZa <= 0) {
      this.mjeriZa = 0.25;
      this.izmjeri();
    }
    for (const [id, p] of this.psi) this.pomakni(p, id === this.odabran, dt);
    const ima = this.psi.has(this.odabran);
    this.sjaj.visible = ima;
    this.sjaj.material.opacity = 0.5 + Math.sin(this.t * 2.4) * 0.18;
    this.kadar(dt);
    this.world.skyRig.update(dt, this.camera.position, { x: 0, y: 0, z: 16 });
  }

  pomakni(p, naprijed, dt) {
    const m = p.model;
    const cilj = naprijed ? NAPRIJED : p.red;
    const dx = cilj.x - m.position.x;
    const dz = cilj.z - m.position.z;
    const d = Math.hypot(dx, dz);
    const hoda = d > 0.03;
    if (hoda) {
      const k = Math.min(1, (BRZINA * dt) / d);
      m.position.x += dx * k;
      m.position.z += dz * k;
      m.position.y = this.tlo(m.position.x, m.position.z);
      p.poza = '';
    }
    // u mirovanju gledaju prema kameri, odabrani malo ukoso da se vidi cijeli
    const kut = hoda ? Math.atan2(dx, dz) : naprijed ? 0.5 : -m.position.x * 0.09;
    const razlika = Math.atan2(Math.sin(kut - m.rotation.y), Math.cos(kut - m.rotation.y));
    m.rotation.y += razlika * Math.min(1, dt * 9);
    if (!hoda) {
      if (naprijed && p.pozdravi) {
        p.pozdravi = false;
        p.poza = POZDRAVI[p.faza % POZDRAVI.length];
        p.pozaDo = this.t + 2.4;
      } else if (this.t > p.pozaDo) {
        // s vremena na vrijeme promijeni pozu, da red živi
        const nova = naprijed ? ['', '', 'sit', 'pozdrav'] : [p.mirna, p.mirna, 'sit', ''];
        p.poza = p.pozaDo ? nova[Math.floor(Math.random() * nova.length)] : naprijed ? '' : p.mirna;
        p.pozaDo = this.t + (p.poza === 'pozdrav' ? 2.6 : 5 + Math.random() * 6);
      }
    }
    m.userData.update(dt, { moving: hoda, running: false, pose: p.poza, wag: naprijed ? 2 : 1 });
  }

  kadar(dt) {
    const c = this.camera;
    const W = innerWidth;
    const H = innerHeight;
    const s = this.mis;
    const k = Math.min(1, dt * 3);
    s.sx += (s.x - s.sx) * k;
    s.sy += (s.y - s.sy) * k;
    this.zum += ((this.ulazi ? 0.66 : 1) - this.zum) * Math.min(1, dt * 1.6);
    const miran = mirno();
    c.fov = W > H ? 36 : 48;
    const u = meko(Math.min(1, this.t / UVOD_S));
    // koliko metara mora stati u visinu i širinu slobodnog dijela
    const visina = Math.max(2.15 * (H / this.mjera.h), 1.9 * (W / this.mjera.w) * (H / W));
    const daljina = (visina / (2 * Math.tan(THREE.MathUtils.degToRad(c.fov) / 2))) * this.zum;
    const kut = (miran ? 0 : Math.sin(this.t * 0.21) * 0.07 + s.sx * 0.06) + (1 - u) * 0.9;
    const nizi = 0.72 + (miran ? 0 : -s.sy * 0.06);
    this.gdje.set(NAPRIJED.x, this.tlo(NAPRIJED.x, NAPRIJED.z) + 0.68, NAPRIJED.z);
    const dalje = daljina + (1 - u) * 26;
    c.position.set(this.gdje.x + Math.sin(kut) * dalje, this.gdje.y + (nizi - 0.62) + daljina * 0.07 + (1 - u) * 15, this.gdje.z + Math.cos(kut) * dalje);
    c.lookAt(this.gdje);
    const pomak = Math.min(1, u);
    c.setViewOffset(W, H, (W / 2 - this.mjera.cx) * pomak, (H / 2 - this.mjera.cy) * pomak, W, H);
  }
}

const POSTOTAK = (v) => Math.round(Math.max(0.08, Math.min(1, (v - 0.7) / 0.8)) * 100);

/** Ime, narav i jake strane odabranog psa (ploča kraj njega). */
export function opisPsa(el, dog, { napredak = null, uIgri = '' } = {}) {
  if (!el) return;
  el.classList.toggle('hidden', !dog);
  if (!dog) return;
  const s = dog.stats || {};
  const red = [['Brzina', s.speed], ['Skok', s.jump], ['Njuh', s.sniff], ['Plivanje', s.swim]];
  el.style.setProperty('--pas', dog.accent || '#ffce7a');
  el.innerHTML = `<h2></h2><p class="poTko"></p><p class="poPerk"></p>
    <dl class="poStat">${red.map(([ime, v]) => `<div><dt>${ime}</dt><dd><i style="width:${POSTOTAK(v ?? 1)}%"></i></dd></div>`).join('')}</dl>
    <p class="poNapredak"></p>`;
  el.querySelector('h2').textContent = dog.name;
  el.querySelector('.poTko').textContent = dog.id === 'moj' ? dog.breed : `${dog.breed}, ${spolPsa(dog.sex)}, ${dog.age}`;
  el.querySelector('.poPerk').textContent = dog.perk;
  const dno = [napredak?.started ? `Razina ${napredak.level}, ${napredak.questsDone} od ${napredak.questsTotal} questova` : '', uIgri ? `U igri: ${uIgri}` : ''].filter(Boolean).join(' · ');
  el.querySelector('.poNapredak').textContent = dno;
}

/** Prijelaz u igru: ekran je pokriven dok se svijet slaže, pa se otvori krug oko psa. */
export function otvoriSvijet() {
  const el = document.getElementById('prijelaz');
  if (!el) return;
  el.className = 'pokriven';
  document.body.classList.add('ulazakHud');
  // dvije slike: igra se prvo mora nacrtati iza zavjese
  requestAnimationFrame(() => requestAnimationFrame(() => {
    el.className = 'otvara';
    setTimeout(() => {
      el.className = '';
      document.body.classList.remove('ulazakHud');
    }, 1100);
  }));
}
