// Sakupljanje u Divljini: vidljive sitnice na tlu (grančice, travke…) koje dolete psu kad im
// priđe, brojač dobitka na ekranu, komadi koji lete iz izgrebenog izvora, traka „pravi trenutak”
// i potraga za sirovinom koja fali (stup svjetla i strelica do najbližeg mjesta).
import * as THREE from 'three';
import { RESURSI, IZVORI, SAPICE, RECEPTI, DIJELOVI, STANICE } from './gradnja-podaci.js';
import { sitniceKomada, komadiOko, SITNICE_SLOT, SITNICE_SLOTOVA, MJESTA } from './divljina-teren.js';
import { dodaj, ostaviSitnicu, vjestina, VJ, sapiceZa, UZETE_MAX } from './gradnja-logika.js';
import { izvoriZa, kodStipe, ZAMAH, uZlatnom, bonusZamaha } from './izrada.js';

const VIDIK = 70; // m: toliko daleko se crtaju sitnice
const DOSEG = 2.6; // m: s te udaljenosti sitnica doleti psu
const MAX_KOM = 160; // najviše primjeraka jedne vrste
const LET = 0.38; // s

// ---------------------------------------------------------------- modeli
// Svaki model je jedna mreža s bojama po vrhovima, pa cijela vrsta ide jednim crtanjem.
function spoji(dijelovi) {
  const poz = [];
  const nor = [];
  const boje = [];
  const c = new THREE.Color();
  for (const [geo, boja, m = {}] of dijelovi) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const o = new THREE.Object3D();
    o.position.set(...(m.p || [0, 0, 0]));
    o.rotation.set(...(m.r || [0, 0, 0]));
    o.scale.set(...(m.s || [1, 1, 1]));
    o.updateMatrix();
    g.applyMatrix4(o.matrix);
    poz.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    c.setHex(boja);
    for (let i = 0; i < g.attributes.position.count; i++) boje.push(c.r, c.g, c.b);
    g.dispose();
    if (g !== geo) geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(boje, 3));
  return out;
}
const valjak = (r1, r2, h, n = 6) => new THREE.CylinderGeometry(r1, r2, h, n);
const kugla = (r) => new THREE.SphereGeometry(r, 8, 6);
const L = Math.PI / 2;

// grana: kora, svijetli prerezi na krajevima i ogranak
function grana(dug, deb, kut, y, boja, pomak = [0, 0]) {
  const cx = Math.cos(kut);
  const cz = -Math.sin(kut);
  const kraj = (k) => [pomak[0] + cx * dug * k, y, pomak[1] + cz * dug * k];
  return [
    [valjak(deb * 0.8, deb, dug), boja, { p: [pomak[0], y, pomak[1]], r: [0, kut, L] }],
    [valjak(deb * 1.02, deb * 1.02, 0.03), 0xf3d9a4, { p: kraj(0.5), r: [0, kut, L] }],
    [valjak(deb * 1.02, deb * 1.02, 0.03), 0xf3d9a4, { p: kraj(-0.5), r: [0, kut, L] }],
  ];
}
export const SITNICA_MODELI = {
  grancica: () => spoji([
    ...grana(1.15, 0.065, 0.25, 0.08, 0x9a6233),
    ...grana(1.0, 0.06, -0.55, 0.1, 0xb57a42, [0.05, 0.12]),
    ...grana(0.9, 0.055, 1.25, 0.2, 0x86532a),
    [valjak(0.025, 0.035, 0.4, 5), 0x9a6233, { p: [0.3, 0.24, 0.05], r: [0.5, 0, -0.7] }],
    [kugla(0.12), 0x7fd04a, { p: [0.44, 0.38, 0.13], r: [0.4, 0.3, 0.5], s: [1.3, 0.3, 0.8] }],
    [kugla(0.1), 0x9be35c, { p: [0.28, 0.4, 0.2], r: [-0.3, 1, 0.4], s: [1.3, 0.3, 0.8] }],
  ]),
  travka: () => spoji([
    ...[...Array(9)].map((_, i) => {
      const a = (i / 9) * Math.PI * 2;
      const k = i % 3 === 0 ? 0.12 : 0.4;
      return [new THREE.ConeGeometry(0.055, 0.62 + (i % 4) * 0.09, 4), i % 2 ? 0x8fdc4c : 0x5fae34, { p: [Math.cos(a) * 0.14, 0.32, Math.sin(a) * 0.14], r: [Math.sin(a) * k, 0, -Math.cos(a) * k] }];
    }),
    [new THREE.TorusGeometry(0.17, 0.035, 5, 12), 0xf0d060, { p: [0, 0.2, 0], r: [L, 0, 0] }],
  ]),
  kamencic: () => spoji([
    [new THREE.DodecahedronGeometry(0.2, 0), 0xc3c0ba, { p: [0, 0.14, 0], s: [1.2, 0.8, 1] }],
    [new THREE.DodecahedronGeometry(0.15, 0), 0x9fa6b0, { p: [0.28, 0.1, 0.1], r: [0.4, 1, 0] }],
    [new THREE.DodecahedronGeometry(0.12, 0), 0xe2ded4, { p: [-0.1, 0.09, 0.27], r: [1, 0.3, 0] }],
  ]),
  perce: () => spoji([
    [kugla(0.2), 0xffffff, { p: [0, 0.14, 0], r: [0.25, 0.3, 0.1], s: [0.55, 0.08, 1.9] }],
    [kugla(0.13), 0x6fb7e8, { p: [0.02, 0.21, 0.27], r: [0.25, 0.3, 0.1], s: [0.55, 0.1, 1.1] }],
    [valjak(0.012, 0.018, 0.9, 4), 0xe8d9a8, { p: [-0.02, 0.14, -0.06], r: [L + 0.25, 0, -0.3] }],
  ]),
  zir: () => spoji([[0, 0, 0], [0.26, 0, 0.1], [0.06, 0, 0.27]].flatMap(([x, , z], i) => [
    [kugla(0.12), 0xc98a3e, { p: [x, 0.12, z], r: [0, 0, 0.5 + i], s: [1, 1.35, 1] }],
    [new THREE.SphereGeometry(0.135, 8, 5, 0, Math.PI * 2, 0, L), 0x6e4a22, { p: [x - Math.sin(0.5 + i) * 0.05, 0.12 + Math.cos(0.5 + i) * 0.05, z], r: [0, 0, 0.5 + i] }],
  ])),
  skoljka: () => spoji([
    [new THREE.SphereGeometry(0.24, 10, 6, 0, Math.PI * 2, 0, L), 0xffb3bf, { p: [0, 0.03, 0], s: [1.1, 0.75, 1] }],
    ...[-0.6, -0.2, 0.2, 0.6].map((a) => [valjak(0.018, 0.03, 0.42, 4), 0xfff0ea, { p: [Math.sin(a) * 0.12, 0.17, 0.02], r: [L - 0.2, 0, -a] }]),
    [kugla(0.07), 0xffffff, { p: [0, 0.07, 0.25] }],
  ]),
};
// boja sjaja na tlu po vrsti
const SJAJ = { grancica: 0xffc45a, travka: 0xb8ff6a, kamencic: 0xbfe0ff, perce: 0xffffff, zir: 0xffb060, skoljka: 0xffb8d0 };
// boja komada koji lete iz izvora za resurse bez modela
const KOMAD = { breza: 0xe8d4a8, hrast: 0x9a6a3c, slama: 0xe8c860, bobice: 0x5a66d8, smola: 0xffb030, kamen: 0xa8a49c, kremen: 0x6f93c8, glina: 0xb56a42, pijesak: 0xe8d59a, ruda: 0xd9822b, kristal: 0x8fe4ff, pamuk: 0xffffff, mahovina: 0x7fae4a, treset: 0x5a4030, gljiva: 0xf0d8c0 };

function zvijezdaTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 22);
  g.addColorStop(0, 'rgba(255,255,255,.95)');
  g.addColorStop(0.25, 'rgba(255,255,255,.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#fff';
  x.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 ? 5 : 30;
    x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  x.fill();
  return new THREE.CanvasTexture(c);
}

export class Sakupljanje {
  constructor(gradnja) {
    this.d = gradnja;
    this.g = gradnja.g;
    this.w = gradnja.w;
    this.uzete = new Set(gradnja.st.uzete); // sprema se s napretkom: ponovni ulazak ih ne vraća
    this.komadi = new Map(); // "slot:kx,kz" → sitnice s visinom
    this.zive = [];
    this.lete = [];
    this.t = 0;
    this.toastT = -99;
    this.dobici = new Map(); // resurs → { n, el, do }
    this.dobitEl = document.createElement('div');
    this.dobitEl.id = 'dvDobit';
    (document.getElementById('hud') || document.body).appendChild(this.dobitEl);
    this.zamahEl = document.createElement('button');
    this.zamahEl.type = 'button';
    this.zamahEl.id = 'dvZamah';
    this.zamahEl.className = 'hidden';
    this.zamahEl.innerHTML = `<b></b><span class="zTraka"><i class="zZlato" style="left:${ZAMAH.od * 100}%;width:${(ZAMAH.do - ZAMAH.od) * 100}%"></i><i class="zBiljeg"></i></span><small></small>`;
    document.body.appendChild(this.zamahEl);
    for (const ev of ['touchstart', 'mousedown']) this.zamahEl.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    this.zamahEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      this.d.zamahni();
    });
    if (this.w) this.scena();
  }
  scena() {
    this.root = new THREE.Group();
    this.root.name = 'sitnice';
    this.root.visible = false;
    this.root.userData.razmakIgnore = true;
    this.w.root.add(this.root);
    this.boje = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0.12 });
    this.mreze = {};
    for (const [id, f] of Object.entries(SITNICA_MODELI)) {
      const im = new THREE.InstancedMesh(f(), this.boje, MAX_KOM);
      im.count = 0;
      im.castShadow = true;
      im.frustumCulled = false;
      this.mreze[id] = im;
      this.root.add(im);
    }
    // svijetli krug na tlu i zvjezdica iznad svake sitnice
    const prsten = new THREE.RingGeometry(0.42, 0.6, 20);
    prsten.rotateX(-L);
    this.prstenMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
    this.prsteni = new THREE.InstancedMesh(prsten, this.prstenMat, MAX_KOM * 3);
    this.prsteni.count = 0;
    this.prsteni.frustumCulled = false;
    this.root.add(this.prsteni);
    const zg = new THREE.BufferGeometry();
    zg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_KOM * 9), 3));
    zg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAX_KOM * 9), 3));
    zg.setDrawRange(0, 0);
    this.zvMat = new THREE.PointsMaterial({ size: 0.7, map: zvijezdaTex(), vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true });
    this.zvijezde = new THREE.Points(zg, this.zvMat);
    this.zvijezde.frustumCulled = false;
    this.root.add(this.zvijezde);
    // stup svjetla nad onim što pas traži
    this.stup = new THREE.Group();
    const cg = valjak(0.2, 0.3, 12, 12);
    cg.translate(0, 6, 0);
    this.stupMat = new THREE.MeshBasicMaterial({ color: 0x7fe0ff, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
    this.stup.add(new THREE.Mesh(cg, this.stupMat));
    const sg = new THREE.ConeGeometry(0.32, 0.7, 4);
    sg.rotateX(Math.PI);
    this.strelica = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0x9ff0ff }));
    this.stup.add(this.strelica);
    this.stup.visible = false;
    this.stup.userData.razmakIgnore = true;
    this.w.root.add(this.stup);
    this.komadGeo = new THREE.DodecahedronGeometry(0.16, 0);
  }
  onRegion(uDivljini) {
    if (this.root) this.root.visible = uDivljini;
    this.t = 0;
    if (!uDivljini) {
      for (const l of this.lete) l.m.removeFromParent();
      this.lete.length = 0;
      if (this.stup) this.stup.visible = false;
      this.prikaziZamah(null);
      this.dobitEl.replaceChildren();
      this.dobici.clear();
    }
  }
  dispose() {
    this.onRegion(false);
    this.dobitEl.remove();
    this.zamahEl.remove();
    if (!this.root) return;
    this.root.removeFromParent();
    this.stup.removeFromParent();
    for (const o of [...Object.values(this.mreze), this.prsteni]) {
      o.geometry.dispose();
      o.dispose();
    }
    this.zvijezde.geometry.dispose();
    for (const o of this.stup.children) {
      o.geometry.dispose();
      o.material.dispose();
    }
    this.komadGeo.dispose();
    this.boje.dispose();
    this.prstenMat.dispose();
    this.zvMat.map.dispose();
    this.zvMat.dispose();
  }

  // ------------------------------------------------------------ sitnice
  osvjezi() {
    const { pos } = this.g;
    const slot = Math.floor(Date.now() / 1000 / SITNICE_SLOT);
    const treba = new Set();
    this.zive = [];
    for (const [kx, kz] of komadiOko(pos.x, pos.z, VIDIK)) {
      for (let k = 0; k < SITNICE_SLOTOVA; k++) {
        const key = `${slot - k}:${kx},${kz}`;
        treba.add(key);
        let list = this.komadi.get(key);
        if (!list) {
          list = sitniceKomada(slot - k, kx, kz).map((it) => ({ ...it, y: this.w.groundHeight(it.x, it.z), ry: (it.x * 7.3 + it.z * 3.1) % (Math.PI * 2) }));
          this.komadi.set(key, list);
        }
        for (const it of list) if (!this.uzete.has(it.key)) this.zive.push(it);
      }
    }
    for (const key of [...this.komadi.keys()]) if (!treba.has(key)) this.komadi.delete(key);
    for (const key of [...this.uzete]) if (Number(key.split(':')[0]) <= slot - SITNICE_SLOTOVA) this.uzete.delete(key);
    this.d.st.uzete = [...this.uzete].slice(-UZETE_MAX);
    this.nacrtaj();
  }
  nacrtaj() {
    const o = (this.o3 = this.o3 || new THREE.Object3D());
    const c = (this.c3 = this.c3 || new THREE.Color());
    const br = {};
    const zp = this.zvijezde.geometry.attributes.position;
    const zc = this.zvijezde.geometry.attributes.color;
    let n = 0;
    const trazi = this.trazim();
    for (const it of this.zive) {
      const id = this.mreze[it.id] ? it.id : 'kamencic';
      const im = this.mreze[id];
      const i = br[id] || 0;
      if (i >= MAX_KOM || n >= MAX_KOM * 3) continue;
      br[id] = i + 1;
      const vel = it.n > 1 ? 1.75 : 1.15;
      o.position.set(it.x, it.y + 0.02, it.z);
      o.rotation.set(0, it.ry, 0);
      o.scale.setScalar(vel);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      o.position.y = it.y + 0.07;
      o.updateMatrix();
      this.prsteni.setMatrixAt(n, o.matrix);
      c.setHex(trazi?.has(it.id) ? 0x5fe8ff : it.n > 1 ? 0xffe14a : SJAJ[id]);
      this.prsteni.setColorAt(n, c);
      zp.setXYZ(n, it.x, it.y + (it.n > 1 ? 1.15 : 0.8), it.z);
      zc.setXYZ(n, c.r, c.g, c.b);
      n++;
    }
    for (const [id, im] of Object.entries(this.mreze)) {
      im.count = br[id] || 0;
      im.instanceMatrix.needsUpdate = true;
    }
    this.prsteni.count = n;
    this.prsteni.instanceMatrix.needsUpdate = true;
    if (this.prsteni.instanceColor) this.prsteni.instanceColor.needsUpdate = true;
    zp.needsUpdate = zc.needsUpdate = true;
    this.zvijezde.geometry.setDrawRange(0, n);
  }
  pokupi() {
    const { pos, time } = this.g;
    const doseg = DOSEG + vjestina(this.d.st, 'ostar_nos') * VJ.ostar_nos.po;
    let uzeto = 0;
    const trazi = this.trazim();
    for (const it of this.zive) {
      if (Math.abs(it.x - pos.x) > doseg || Math.abs(it.z - pos.z) > doseg) continue;
      if (Math.hypot(it.x - pos.x, it.z - pos.z) > doseg || Math.abs(it.y - pos.y) > 1.8) continue;
      if (!trazi?.has(it.id) && ostaviSitnicu(this.d.st, it.id)) continue; // mjesto za drvo i kamen
      const n = dodaj(this.d.st, it.id, it.n);
      if (!n) {
        if (time - this.toastT > 120) { // puna torba je dugo puna: podsjeti, ne zatrpavaj
          this.toastT = time;
          this.g.ui.toast({ icon: '🎒', title: 'Torba je puna', text: 'Na svojoj parceli otvori 🎒 → Torba → Spremi sve u sanduke, ili nešto izradi.' });
        }
        break;
      }
      this.uzete.add(it.key);
      this.poleti(it.id, it.x, it.y + 0.3, it.z);
      this.dobit(it.id, n);
      this.d.st.gotovo.skupljeno = (this.d.st.gotovo.skupljeno || 0) + 1;
      uzeto++;
    }
    if (!uzeto) return;
    this.zive = this.zive.filter((it) => !this.uzete.has(it.key));
    this.nacrtaj();
    this.d.st.uzete = [...this.uzete].slice(-UZETE_MAX);
    this.g.audio.pickup?.();
    this.d.provjeri();
    this.d.spremi();
  }

  // ------------------------------------------------------------ let prema psu i brojač
  poleti(id, x, y, z, kasni = 0) {
    if (!this.root || this.lete.length > 40) return;
    const im = this.mreze[id];
    let mat = this.boje;
    if (!im) {
      this.komadMat = this.komadMat || {};
      mat = this.komadMat[id] = this.komadMat[id] || new THREE.MeshLambertMaterial({ color: KOMAD[id] || 0xd8c090, emissive: KOMAD[id] || 0xd8c090, emissiveIntensity: 0.2 });
    }
    const m = new THREE.Mesh(im ? im.geometry : this.komadGeo, mat);
    m.position.set(x, y, z);
    m.visible = kasni <= 0;
    this.root.add(m);
    this.lete.push({ m, x, y, z, t: -kasni });
  }
  poletiIz(izvor, dobit) {
    let i = 0;
    for (const [id, n] of Object.entries(dobit)) {
      for (let k = 0; k < Math.min(n, 5); k++, i++) {
        const a = i * 2.4;
        this.poleti(id, izvor.x + Math.cos(a) * 0.9, izvor.y + 0.7 + (i % 3) * 0.35, izvor.z + Math.sin(a) * 0.9, 0.15 + i * 0.06);
      }
      this.dobit(id, n);
    }
  }
  updateLet(dt) {
    const p = this.g.pos;
    for (let i = this.lete.length - 1; i >= 0; i--) {
      const l = this.lete[i];
      l.t += dt;
      if (l.t < 0) continue;
      l.m.visible = true;
      const k = Math.min(1, l.t / LET);
      const e = k * k;
      l.m.position.set(l.x + (p.x - l.x) * e, l.y + (p.y + 0.6 - l.y) * e + Math.sin(k * Math.PI) * 0.8, l.z + (p.z - l.z) * e);
      l.m.rotation.y += dt * 9;
      l.m.scale.setScalar(1.15 - 0.75 * e);
      if (k >= 1) {
        l.m.removeFromParent();
        this.lete.splice(i, 1);
      }
    }
  }
  /** „+3 🪵 grančica (12)”: isti resurs se zbraja dok je natpis na ekranu. */
  dobit(id, n) {
    let d = this.dobici.get(id);
    if (!d) {
      const el = document.createElement('span');
      this.dobitEl.appendChild(el);
      d = { n: 0, el };
      this.dobici.set(id, d);
      while (this.dobici.size > 5) {
        const [stari, x] = this.dobici.entries().next().value;
        x.el.remove();
        this.dobici.delete(stari);
      }
    }
    d.n += n;
    d.do = this.g.time + 3;
    d.el.innerHTML = `<b>+${d.n}</b> ${RESURSI[id]?.icon || ''} ${RESURSI[id]?.name || id} <small>${this.d.st.res[id] || 0}</small>`;
    d.el.classList.remove('skok');
    void d.el.offsetWidth;
    d.el.classList.add('skok');
  }

  // ------------------------------------------------------------ pravi trenutak
  prikaziZamah(gr) {
    this.zamahEl.classList.toggle('hidden', !gr);
    document.body.classList.toggle('grebem', !!gr); // traka zamijeni natpis radnje
    if (!gr) return;
    const k = (gr.faza % ZAMAH.krug) / ZAMAH.krug;
    this.zamahEl.querySelector('.zBiljeg').style.left = `${k * 100}%`;
    this.zamahEl.classList.toggle('sad', uZlatnom(gr.faza) && gr.krug !== Math.floor(gr.faza / ZAMAH.krug));
    const tekst = gr.dobrih ? `Odlično ×${gr.dobrih}! +${Math.round(bonusZamaha(gr.dobrih) * 100)} %` : 'Pritisni u zlatnom!';
    const b = this.zamahEl.querySelector('b');
    if (b.textContent !== tekst) b.textContent = tekst;
    const m = document.body.classList.contains('touchMode') ? 'dodirni ovdje za jači zamah' : 'E za jači zamah';
    const s = this.zamahEl.querySelector('small');
    if (s.textContent !== m) s.textContent = m;
  }

  // ------------------------------------------------------------ potraga
  /** Skup sirovina koje pas trenutačno traži (njihovi krugovi su plavi). */
  trazim() {
    const p = this.potraga;
    return p?.fali ? new Set(Object.keys(p.fali)) : null;
  }
  /** cilj = { r: id recepta } | { d: id dijela, m } | { st: id radnog mjesta } | null */
  trazi(cilj) {
    this.potraga = cilj ? { ...cilj, fali: {}, meta: null } : null;
    this.potragaT = 0;
    if (!cilj && this.stup) this.stup.visible = false;
    this.updatePotraga(1);
    if (this.root?.visible) this.nacrtaj();
  }
  imePotrage() {
    const p = this.potraga;
    if (!p) return '';
    if (p.st) return `${STANICE[p.st].icon} ${STANICE[p.st].name}`;
    if (p.d) return `${DIJELOVI[p.d].icon} ${DIJELOVI[p.d].name}`;
    const r = RECEPTI.find((x) => x.id === p.r);
    if (r.sapice) return `${SAPICE[r.sapice].icon} ${SAPICE[r.sapice].name}`;
    const id = Object.keys(r.daje)[0];
    return `${RESURSI[id].icon} ${RESURSI[id].name}`;
  }
  izvoriBlizu(r) {
    const { pos } = this.g;
    if (this.g.letenje?.vozi) return []; // iz zraka se ne grebe
    if (this.w.izvoriBlizu) return this.w.izvoriBlizu(pos.x, pos.z, r);
    return this.w.izvori.filter((s) => Math.hypot(s.x - pos.x, s.z - pos.z) < r);
  }
  /** Najbliže mjesto za sirovinu: { x, z, tekst } (bez x, z kad se ne nalazi na karti). */
  nadji(id) {
    const { pos } = this.g;
    const dalj = (o) => Math.hypot(o.x - pos.x, o.z - pos.z);
    const ime = RESURSI[id]?.name || id;
    let best = null;
    for (const it of this.zive) if (it.id === id && (!best || dalj(it) < dalj(best))) best = it;
    if (best) return { x: best.x, z: best.z, y: best.y, tekst: `${ime} leži na tlu` };
    const tipovi = izvoriZa(id);
    let slabe = null;
    for (const { tip, sansa } of tipovi) {
      if (!sapiceZa(this.d.st, tip)) {
        slabe = slabe || IZVORI[tip];
        continue;
      }
      // u velikom svijetu se traži u sve širem krugu
      for (const r of [60, 150, 320, 640]) {
        for (const s of this.izvoriBlizu(r)) if (s.tip === tip && s.vidljiv && (!best || dalj(s) < dalj(best))) best = s;
        if (best) return { x: best.x, z: best.z, y: best.y, tekst: `${IZVORI[tip].name}${sansa < 1 ? ' (ponekad daje)' : ''}: ${ime}` };
      }
    }
    if (kodStipe(id)) return { x: MJESTA.mlin.x + 1, z: MJESTA.mlin.z + 3.5, tekst: `kupi kod Mlinara Stipe: ${ime}` };
    if (slabe) return { tekst: `${ime}: za ${slabe.name} trebaš jače šapice (🎒 → Šapice)` };
    return { tekst: `${ime}: ${RESURSI[id]?.g || ''}` };
  }
  updatePotraga(dt) {
    const p = this.potraga;
    if (!p) return;
    this.potragaT = (this.potragaT || 0) - dt;
    if (this.potragaT <= 0) {
      this.potragaT = 0.7;
      if (p.st) {
        p.meta = this.d.najblizaStanica(p.st);
        if (this.d.staniceBlizu().has(p.st)) {
          this.trazi(null);
          this.g.ui.toast({ icon: STANICE[p.st].icon, title: STANICE[p.st].name, text: 'Tu si! Pritisni [E] ili otvori 🎒 i izradi.' });
          return;
        }
      } else {
        const s = this.d.stanjePotrage(p);
        const prije = Object.keys(p.fali).join();
        p.fali = s?.fali || {};
        if (!s || !Object.keys(p.fali).length) {
          const ime = this.imePotrage();
          this.trazi(null);
          if (s?.stanice?.length) {
            this.g.ui.toast({ icon: '✅', title: `Imaš sve: ${ime}`, text: `Još samo do mjesta: ${STANICE[s.stanice[0]].name}.`, kind: 'quest' });
            this.trazi({ st: s.stanice[0] });
          } else if (s) {
            this.g.audio.success?.();
            this.g.ui.toast({ icon: '✅', title: `Imaš sve: ${ime}`, text: p.d ? 'Sada to možeš sagraditi na svojoj parceli.' : 'Otvori 🎒 na traci i dodirni Izradi.', kind: 'quest' });
          }
          return;
        }
        if (prije !== Object.keys(p.fali).join()) this.nacrtaj();
        // prvo ono što je najbliže, pa pas ne trči gore-dolje
        const mete = Object.keys(p.fali).map((id) => this.nadji(id));
        const d = (m) => (m.x == null ? 1e9 : Math.hypot(m.x - this.g.pos.x, m.z - this.g.pos.z));
        p.meta = mete.sort((a, b) => d(a) - d(b))[0];
      }
    }
    if (!this.stup) return;
    const m = p.meta;
    this.stup.visible = !!m && m.x != null && this.d.uDivljini;
    if (!this.stup.visible) return;
    this.stup.position.set(m.x, this.w.groundHeight(m.x, m.z), m.z);
    this.stupMat.opacity = 0.22 + Math.sin(this.g.time * 3) * 0.07;
    this.strelica.position.y = 3.2 + Math.sin(this.g.time * 4) * 0.35;
    this.strelica.rotation.y = this.g.time * 2;
  }
  trackerItem() {
    const p = this.potraga;
    if (!p) return null;
    const m = p.meta;
    const popis = Object.entries(p.fali).map(([k, v]) => `${RESURSI[k]?.icon || ''} još ${v} ${RESURSI[k]?.name || k}`).join(', ');
    const out = { title: `🔍 Tražiš: ${this.imePotrage()}`, step: [popis, m?.tekst].filter(Boolean).join(' · '), progress: 0, tid: '_dvTrazi' };
    if (m?.x != null) {
      this.g._trkPts?.set('_dvTrazi', { x: m.x, z: m.z });
      Object.assign(out, this.g.whereTo(m.x, m.z));
    }
    return out;
  }

  // ------------------------------------------------------------ svaki kadar
  update(dt) {
    if (!this.root) return;
    this.t -= dt;
    if (this.t <= 0) {
      this.t = 1;
      this.osvjezi();
    }
    if (!this.g.mounted) this.pokupi();
    this.updateLet(dt);
    this.updatePotraga(dt);
    const t = this.g.time;
    const njuh = t < (this.d.sjajDo || 0) ? 1 : 0;
    this.prstenMat.opacity = 0.42 + 0.16 * Math.sin(t * 3) + njuh * 0.35;
    this.zvijezde.position.y = Math.sin(t * 2.2) * 0.12;
    this.zvMat.size = (njuh ? (vjestina(this.d.st, 'ostar_nos') ? 2.2 : 1.5) : 0.7) + Math.sin(t * 5) * 0.08;
    for (const [id, d] of this.dobici) {
      if (t < d.do) continue;
      d.el.remove();
      this.dobici.delete(id);
    }
  }
}
