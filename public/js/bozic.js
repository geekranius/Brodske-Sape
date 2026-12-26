// Božić u igri (podaci i datumi: bozic-podaci.js, izgled: bozic-modeli.js). Traje od 24. 12. do 6. 1.
// Tada je Brod okićen, pod borom svaki dan čeka dar, po gradu su izgubljeni pokloni, a na Vatrištu
// svi zajedno kite bor (događanje „bor” u dogadanja.js). Izvan tog vremena ova datoteka ne radi ništa,
// a ako blagdan prođe dok netko igra, ukrasi se maknu bez ponovnog ulaska.
import * as THREE from 'three';
import { createHuman } from './likovi.js';
import { spojiCovjeka } from './spoji.js';
import { boxCollider, circleCollider } from './physics.js';
import { rastSRazinom } from './nagrade.js';
import { UKRASI } from './ukrasi-podaci.js';
import { keyText } from './ui.js';
import {
  jeBozic, danBozica, popraviBozic, pokloniZa, sljedeciUkras, BOR_BROD, BOR_DIVLJINA, KUGLICE, VILKO, POKLONA, POKLON_R, DAR, LOV,
} from './bozic-podaci.js';
import { napraviBor, napraviLampice, napraviSanduk, napraviIzgubljeni, Snijeg } from './bozic-modeli.js';
import { jednina } from './jezik.js';
import { STANDOVI_BROD } from './zagreb-sadrzaj.js';
import { kucica } from './zagreb-advent.js';
import { spojiNepomicno, spojiPoMaterijalu } from './spoji.js';

const PAHULJA = { low: 160, medium: 280, high: 420, ultra: 520 };
const zvjezdica = (n) => (jednina(n) ? 'zvjezdicu' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'zvjezdice' : 'zvjezdica');
const V = new THREE.Vector3();
const RUHO = [0xb8262c, 0x2f7a46, 0xf0ece0, 0x8a1f2a, 0x2f5a8a];
/** Lik u božićnom ruhu: kapa s cofom, šal i svečane boje. Izvorni opis ostaje netaknut. */
export function bozicnoRuho(npc) {
  if (!npc.look || (npc.kind || 'human') !== 'human' || npc.id === VILKO.id || !(npc.bozicnaKapa || (npc.region || 'brod') === 'brod')) return npc;
  let h = 7;
  for (const c of npc.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const { hat, ...look } = npc.look;
  const svoje = npc.region === 'zagreb';
  npc.look = { ...look, bozicna: h % 5 === 2 ? 0x2f8a46 : 0xc8282c, shirt: svoje ? look.shirt : RUHO[h % 5], scarf: look.scarf || (h % 5 === 2 || RUHO[h % 5] === 0xb8262c ? 0xf4f0e6 : 0xc8282c) };
  if (hat && svoje) npc.look.hatPrije = hat;
  return npc;
}

export class Bozic {
  constructor(game) {
    this.g = game;
    this.st = game.progress.bozic = popraviBozic(game.progress.bozic);
    this.sat = 0;
    this.vodi = false; // strelica vodi do poklona tek kad pas to zatraži kod Vilka
    this.kol = [];
    this.pokloni = [];
    this.traje = false;
    this.provjeri();
  }

  // ------------------------------------------------------------ početak i kraj
  /** Jednom u sekundi: je li Božić i je li počeo novi dan. */
  provjeri() {
    const je = jeBozic();
    if (je && !this.traje) this.postavi();
    else if (!je && this.traje) this.makni();
    if (!this.traje) return;
    const dan = danBozica();
    if (this.st.dan !== dan) {
      Object.assign(this.st, popraviBozic(this.st, dan));
      this.vodi = false;
      this.staviPoklone();
    }
  }

  postavi() {
    this.traje = true;
    const { brod, divljina } = this.g.worlds;
    if (brod?.root) this.okitiBrod(brod);
    if (divljina?.root) this.okitiVatriste(divljina);
    this.snijeg = new Snijeg();
    this.g.scene.add(this.snijeg.mesh);
    this.staviPoklone();
  }

  sudar(w, x, z, r, h, kind) {
    const c = Object.assign(circleCollider(x, z, r, w.groundHeight(x, z) + h), { base: w.groundHeight(x, z), kind });
    w.colliders.push(c);
    w._nav = null; // njuška ponovno izračuna putove
    this.kol.push([w, c]);
  }

  okitiBrod(w) {
    const g = (this.brod = new THREE.Group());
    g.name = 'bozicBrod';
    g.userData.razmakIgnore = true;
    this.bor = napraviBor({ h: BOR_BROD.h, pokloni: 7 });
    this.bor.root.position.set(BOR_BROD.x, w.groundHeight(BOR_BROD.x, BOR_BROD.z), BOR_BROD.z);
    this.bor.kiti(1);
    g.add(this.bor.root);
    this.sudar(w, BOR_BROD.x, BOR_BROD.z, BOR_BROD.r, 7, 'tree');

    // lampice: oko trga, uz Korzo i pod krovovima kuća koje gledaju na njega
    const y = 4.35;
    const trg = [[-12, 2], [12, 2], [12, 27], [-12, 27]];
    // južna strana ostaje bez niza: ondje je kamera kad pas prvi put stane na trg, pa bi mu žaruljice bile preko cijelog zaslona
    const nizovi = [0, 1, 3].map((i) => [trg[i][0], y, trg[i][1], trg[(i + 1) % 4][0], y, trg[(i + 1) % 4][1], 0.95]);
    const korzo = [[-38, 2.4], [-25, 2.4], [-12, 2]];
    const istok = [[12, 2], [14, 2.4], [32, 2.4], [47, 2.4], [58, 2.4]];
    for (const l of [korzo, istok]) for (let i = 1; i < l.length; i++) nizovi.push([l[i - 1][0], y, l[i - 1][1], l[i][0], y, l[i][1], 0.8]);
    for (const k of w.kuce || []) {
      if (k.rotY || Math.abs(k.z + 18) > 1.5 || Math.abs(k.x) > 60) continue;
      const z = k.z + k.d / 2 + 0.25;
      for (let i = 0; i < 3; i++) nizovi.push([k.x - k.w / 2 + (k.w * i) / 3, k.h - 0.15, z, k.x - k.w / 2 + (k.w * (i + 1)) / 3, k.h - 0.15, z, 0.45]);
    }
    this.lampice = napraviLampice(nizovi);
    g.add(this.lampice.root);

    this.vilko = createHuman(VILKO);
    spojiCovjeka(this.vilko);
    const glava = this.vilko.userData.parts?.head;
    if (glava) this.kapa(glava);
    this.vilko.position.set(VILKO.x, w.groundHeight(VILKO.x, VILKO.z), VILKO.z);
    this.vilko.rotation.y = VILKO.ry;
    this.vilko.scale.setScalar(VILKO.scale);
    g.add(this.vilko);
    this.sudar(w, VILKO.x, VILKO.z, 0.4, 1.6, 'lik');
    this.zimskiBrod(w, g);
    w.root.add(g);
  }

  /** Snijeg na krovovima i trgu, lampice pod svim krovovima, kućice, snjegovići i kape za životinje. */
  zimskiBrod(w, g) {
    const dio = (gr, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
      const o = new THREE.Mesh(geo, m?.isMaterial ? m : this.boja(m));
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz);
      o.castShadow = o.receiveShadow = true;
      gr.add(o);
      return o;
    };
    const snijeg = this.boja(0xf2f7fc);
    const krovovi = new THREE.Group();
    g.add(krovovi);
    for (const k of w.kuce || []) {
      const o = new THREE.Group();
      o.position.set(k.x, k.h, k.z);
      o.rotation.y = k.rotY || 0;
      krovovi.add(o);
      const pola = (k.d + 0.9) / 2;
      const kosina = Math.hypot(pola, k.roofH);
      const kut = Math.atan2(k.roofH, pola);
      // gornje dvije trećine krova su bijele, a uz rub proviruje crijep
      for (const s of [-1, 1]) dio(o, new THREE.BoxGeometry(k.w + 0.7, 0.12, kosina * 0.72), snijeg, 0, k.roofH * 0.64 + 0.07, s * pola * 0.36, s * kut).castShadow = false;
    }
    spojiNepomicno(krovovi);
    // nanosi snijega po gradu
    const nanosi = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 11, 3, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xeef4fa }), 420);
    const d = new THREE.Object3D();
    let n = 0;
    for (let i = 0; i < 1500 && n < 420; i++) {
      const x = -84 + ((i * 47.31) % 172);
      const z = -72 + ((i * 29.73) % 136);
      if (w.isWater?.(x, z) || w.isBlocked(x, z, 1.1) || Math.abs(w.groundHeight(x, z)) > 0.3 || (w.roads || []).some((r) => Math.abs(x - r.x) < r.w / 2 + 0.6 && Math.abs(z - r.z) < r.d / 2 + 0.6)) continue;
      d.position.set(x, w.groundHeight(x, z) - 0.02, z);
      d.rotation.y = i;
      d.scale.set(1.3 + (i % 5) * 0.55, 0.09 + (i % 3) * 0.04, 1.1 + (i % 4) * 0.5);
      d.updateMatrix();
      nanosi.setMatrixAt(n++, d.matrix);
    }
    nanosi.count = n;
    nanosi.receiveShadow = true;
    nanosi.name = 'nanosi';
    g.add(nanosi);
    // adventske kućice: iste kao u Zagrebu
    for (const [id, s] of Object.entries(STANDOVI_BROD)) {
      const o = new THREE.Group();
      o.position.set(s.x, w.groundHeight(s.x, s.z), s.z);
      o.rotation.y = s.ry;
      kucica({ dio }, o, s, s.roba[0][1] === 'stapic' ? 'slavlje' : 'fritule');
      spojiNepomicno(o);
      spojiPoMaterijalu(o);
      o.name = `advent_${id}`;
      g.add(o);
      const c = Object.assign(boxCollider(s.x, s.z, 3.6, 2.7, s.ry, w.groundHeight(s.x, s.z) + 3.4), { base: w.groundHeight(s.x, s.z) });
      w.colliders.push(c);
      this.kol.push([w, c]);
    }
    w._nav = null;
    // životinje s kapicama
    for (const [id, sirina] of [['mica', 0.75], ['zeko', 0.62]]) {
      const e = this.g.npcs?.find((q) => q.npc.id === id);
      const p = e?.mesh.userData.glava;
      if (p) this.kapa(p, sirina, 0xc8282c);
    }
  }
  boja(h) {
    this.boje ||= new Map();
    if (!this.boje.has(h)) this.boje.set(h, new THREE.MeshLambertMaterial({ color: h }));
    return this.boje.get(h);
  }

  /** Vilenjačka kapa: mjera glave se pročita iz modela, pa stoji i ako se lik kasnije promijeni. */
  kapa(glava, k = 1, boja = 0xc8282c) {
    glava.updateWorldMatrix(true, true);
    const b = new THREE.Box3().setFromObject(glava);
    glava.worldToLocal(V.set(0, b.max.y, 0));
    const vrh = k < 1 ? 0.15 : V.y; // životinji kapa sjedi među ušima
    const crvena = new THREE.MeshLambertMaterial({ color: boja });
    const bijela = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const stavi = (geo, m, y, x = 0, rz = 0) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x * k, vrh + y * k, 0);
      o.scale.setScalar(k);
      o.rotation.z = rz;
      o.castShadow = true;
      glava.add(o);
      return o;
    };
    stavi(new THREE.TorusGeometry(0.2, 0.06, 7, 18), bijela, -0.07).rotation.x = Math.PI / 2;
    stavi(new THREE.ConeGeometry(0.2, 0.42, 14), crvena, 0.13, 0.02, -0.12);
    stavi(new THREE.SphereGeometry(0.07, 9, 7), bijela, 0.35, 0.05);
  }

  okitiVatriste(w) {
    const g = (this.div = new THREE.Group());
    g.name = 'bozicVatriste';
    g.userData.razmakIgnore = true;
    const B = BOR_DIVLJINA;
    this.bor2 = napraviBor({ h: B.h, pokloni: 3 });
    const y = w.groundHeight(B.x, B.z);
    this.bor2.root.position.set(B.x, y, B.z);
    this.bor2.root.rotation.y = 0.4;
    this.bor2.kiti(1);
    g.add(this.bor2.root);
    this.sudar(w, B.x, B.z, B.r, 5, 'tree');
    const nizovi = [];
    this.sanduci = KUGLICE.map((k) => {
      const o = napraviSanduk(k.hex);
      const x = B.x + k.x;
      const z = B.z + k.z;
      const yy = w.groundHeight(x, z);
      const ry = Math.atan2(-k.x, -k.z);
      o.position.set(x, yy, z);
      o.rotation.y = ry;
      g.add(o);
      this.sudar(w, x, z, 0.7, 0.7, 'stanica');
      nizovi.push([x - Math.sin(ry) * 0.52, yy + 2.55, z - Math.cos(ry) * 0.52, B.x + k.x * 0.06, y + B.h * 0.86, B.z + k.z * 0.06, 0.7]);
      return o;
    });
    this.lampice2 = napraviLampice(nizovi, 0.8);
    g.add(this.lampice2.root);
    w.root.add(g);
  }

  staviPoklone() {
    for (const p of this.pokloni) p.o?.removeFromParent();
    this.pokloni = [];
    const w = this.g.worlds.brod;
    if (!this.traje || !this.brod) return;
    this.pokloni = pokloniZa(this.st.dan).map((m, i) => {
      if (this.st.nadjeno.includes(i)) return { ...m, i, o: null };
      const o = napraviIzgubljeni(i);
      o.position.set(m.x, w.groundHeight(m.x, m.z), m.z);
      this.brod.add(o);
      return { ...m, i, o };
    });
  }

  makni() {
    this.traje = false;
    this.vodi = false;
    for (const [w, c] of this.kol) {
      const i = w.colliders.indexOf(c);
      if (i >= 0) w.colliders.splice(i, 1);
      w._nav = null;
    }
    this.kol = [];
    this.pokloni = [];
    for (const o of [this.brod, this.div, this.snijeg?.mesh]) {
      o?.removeFromParent();
      o?.traverse((x) => x.geometry?.dispose());
    }
    this.brod = this.div = this.snijeg = this.bor = this.bor2 = this.lampice = this.lampice2 = this.vilko = this.sanduci = null;
  }
  dispose() {
    if (this.traje) this.makni();
  }

  // ------------------------------------------------------------ pomagala
  get uBrodu() {
    return this.traje && this.g.region === 'brod';
  }
  /** Pada li tu snijeg: tada nema kiše (oborine.js). */
  get snijezi() {
    if (!this.traje) return false;
    const { region, pos } = this.g;
    return region === 'brod' || region === 'zagreb' || (region === 'divljina' && Math.hypot(pos.x, pos.z) < 110);
  }
  tekst(s) {
    const t = keyText(s);
    return this.g.ui.rod ? this.g.ui.rod(t) : t;
  }
  toast(icon, title, text, ms = 6000, kind = '') {
    this.g.ui.toast({ icon, title, text: this.tekst(text), ms, kind });
  }
  /** Zvončići (melodija iz 1857.): kratko, kad se nešto otvori ili završi. */
  zvoncici(cijela = false) {
    const N = cijela ? [659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659] : [659, 659, 659, 784, 1046];
    N.forEach((f, i) => f && this.g.audio.tone?.(f, 0.22, 'triangle', 0.1, i * 0.17));
  }
  dodajZvjezdicu() {
    this.st.zvj++;
    this.g.saveSoon();
  }
  oZvjezdicama() {
    const u = sljedeciUkras(this.st.zvj);
    if (!u) return `Imaš ${this.st.zvj} ⭐ i oba božićna ukrasa. Bravo!`;
    const jos = u.zvj - this.st.zvj;
    return `Imaš ${this.st.zvj} ⭐. Skupi još ${jos} ${zvjezdica(jos)} i dobit ćeš ukras „${UKRASI[u.id].name}”.`;
  }
  get rast() {
    return rastSRazinom(this.g.levelInfo.level);
  }

  // ------------------------------------------------------------ [E]
  interactions() {
    if (!this.uBrodu || this.g.mounted) return [];
    const { x, z } = this.g.pos;
    const out = [];
    const dv = Math.hypot(x - VILKO.x, z - VILKO.z);
    if (dv < 2.6) out.push({ d: dv, prompt: `razgovor · ${VILKO.name}`, run: () => this.razgovor() });
    const db = Math.hypot(x - BOR_BROD.x, z - BOR_BROD.z);
    if (!this.st.dar && db < 4.6) out.push({ d: db - BOR_BROD.r, prompt: 'otvori svoj dar pod borom', run: () => this.otvoriDar() });
    return out;
  }

  otvoriDar() {
    if (this.st.dar) return;
    this.st.dar = true;
    this.dodajZvjezdicu();
    this.zvoncici();
    const y = this.brod ? this.bor.root.position.y : 0;
    this.g.effects.burst(V.set(BOR_BROD.x, y + 1.2, BOR_BROD.z + 2.6), 0xffe27a, 28, 3.6, { floor: y });
    this.g.rewardSimple({ bones: DAR.bones, xp: Math.round(DAR.xp * this.rast), icon: '🎁', title: 'Tvoj dar pod borom', text: `+1 ⭐. ${this.oZvjezdicama()} Sutra te čeka novi dar.` });
  }

  razgovor() {
    const g = this.g;
    const ui = g.ui;
    const st = this.st;
    const zatvori = () => ui.closeDialogue();
    if (st.nadjeno.length >= POKLONA && !st.predano) {
      st.predano = true;
      this.vodi = false;
      this.dodajZvjezdicu();
      this.zvoncici(true);
      ui.openDialogue({
        npc: VILKO, questTag: 'BOŽIĆ U BRODU',
        lines: ['Svih šest poklona! A ja sam mislio da ih je odnio vjetar.', `Djeca će se sutra tako veseliti. Hvala ti, {junače|junakinjo}! ${this.oZvjezdicama()}`],
        options: [{ label: 'Sretan Božić! 🎄', primary: true, action: zatvori }],
      });
      g.rewardSimple({ bones: LOV.bones, xp: Math.round(LOV.xp * this.rast), icon: '🎄', title: 'Pokloni su spašeni', text: '+1 ⭐ i medenjak od Vilka. Sutra ih opet treba potražiti!' });
      g.addTreat(LOV.treat, 1);
      return;
    }
    const kicenje = st.bor ? 'Danas si već {pomogao|pomogla} okititi bor na Vatrištu. Možeš i opet, zabavno je!' : `Na Vatrištu u Divljini svi psi zajedno kite bor${g.regionUnlocked?.('divljina') === false ? ', a tamo ćeš moći kad ti se otvori put' : ''}. I za to dobiješ ⭐.`;
    if (st.predano) {
      ui.openDialogue({
        npc: VILKO, questTag: 'BOŽIĆ U BRODU',
        lines: [`Danas su svi pokloni na broju! ${st.dar ? 'Vrati se sutra, bit će novih.' : 'A tvoj dar još čeka pod borom, pokraj mene.'}`, `${this.oZvjezdicama()} ${kicenje}`],
        options: [{ label: 'Sretan Božić! 🎄', primary: true, action: zatvori }],
      });
      return;
    }
    const fali = POKLONA - st.nadjeno.length;
    ui.openDialogue({
      npc: VILKO, questTag: 'BOŽIĆ U BRODU',
      lines: [
        st.nadjeno.length ? `Već ${st.nadjeno.length} od ${POKLONA}! Još ${fali} i svi će biti pod borom.` : 'Ajme! Saonice su se nagnule na zavoju i šest poklona ispalo je po Brodu. Pomozi mi ih naći!',
        'Nad svakim poklonom diže se zlatno svjetlo, a na maloj karti vidiš 🎁. Samo dotrči do njega. Svaki pas ima svoje poklone.',
        `${this.oZvjezdicama()} ${kicenje}`,
      ],
      options: [
        { label: 'Vodi me do poklona 🎁', primary: true, action: () => { this.vodi = true; zatvori(); g.updateTracker(); } },
        { label: this.vodi ? 'Tražit ću {sam|sama}' : 'Kasnije', action: () => { this.vodi = false; zatvori(); g.updateTracker(); } },
      ].map((o) => ({ ...o, label: this.tekst(o.label) })),
    });
  }

  pokupi(p) {
    const st = this.st;
    if (st.nadjeno.includes(p.i)) return;
    st.nadjeno.push(p.i);
    const g = this.g;
    g.effects.burst(V.set(p.x, p.o.position.y + 0.8, p.z), 0xffe27a, 22, 3.2, { floor: p.o.position.y });
    p.o.removeFromParent();
    p.o.traverse((x) => x.geometry?.dispose());
    p.o = null;
    g.audio.pickup();
    const n = st.nadjeno.length;
    if (n === POKLONA) {
      this.zvoncici();
      this.vodi = true;
      this.toast('🎁', 'Svih šest poklona!', 'Odnesi ih Vilenjaku Vilku pod veliki bor na trgu. Strelica te vodi.', 8000);
    } else this.toast('🎁', `Poklon ${n}/${POKLONA}`, n === 1 && !this.vodi ? 'Ispao je Vilku iz saonica. Nađi svih šest i odnesi ih njemu pod veliki bor na trgu.' : `Još ${POKLONA - n}. Traži zlatno svjetlo iznad krovova.`, 4500);
    g.saveSoon();
    g.updateTracker();
  }

  /** Pas je pomogao na događanju „Okitimo bor” (dogadanja.js, pri otvaranju škrinje). */
  okitio() {
    if (this.st.bor || !this.traje) return;
    this.st.bor = true;
    this.dodajZvjezdicu();
    this.toast('⭐', 'Božićna zvjezdica', this.oZvjezdicama(), 7000);
  }

  // ------------------------------------------------------------ strelica, karta, popis
  najblizi() {
    const { x, z } = this.g.pos;
    return this.pokloni.filter((p) => p.o).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] || null;
  }
  cilj() {
    if (!this.uBrodu || !this.vodi || this.st.predano) return null;
    const p = this.najblizi();
    return p
      ? { x: p.x, z: p.z, region: 'brod', label: 'izgubljeni poklon', questTitle: 'Božić u Brodu' }
      : { x: VILKO.x, z: VILKO.z, region: 'brod', label: VILKO.name, questTitle: 'Božić u Brodu' };
  }
  minimapDots() {
    if (this.traje && this.g.region === 'divljina') return [{ ...BOR_DIVLJINA, kind: 'dog', icon: '🎄' }];
    if (!this.uBrodu) return [];
    return [{ x: BOR_BROD.x, z: BOR_BROD.z, kind: 'dog', icon: '🎄' }, ...this.pokloni.filter((p) => p.o).map((p) => ({ x: p.x, z: p.z, kind: 'dog', icon: '🎁' }))];
  }
  trackerItem() {
    if (!this.uBrodu || this.st.predano) return null;
    const n = this.st.nadjeno.length;
    if (!n && !this.vodi) return null;
    return { usput: !this.vodi, title: '🎄 Izgubljeni pokloni', step: n >= POKLONA ? 'Odnesi ih Vilku pod veliki bor na trgu' : `Nađi poklone po Brodu ${n}/${POKLONA}`, progress: n / POKLONA };
  }
  onRegion() {
    this.vodi = false;
  }

  // ------------------------------------------------------------ svaka slika
  update(dt) {
    const g = this.g;
    this.sat -= dt;
    if (this.sat <= 0) {
      this.sat = 1;
      this.provjeri();
      if (this.traje && !this.st.javljeno && !g.novak && g.started && !g.traveling && !g.ui.dialogueOpen && g.ui.obavijesti?.prazno !== false) this.pozdrav();
    }
    if (!this.traje) return;
    const t = g.time;
    this.snijeg.update(dt, t, g.pos, this.snijezi ? 1 : 0, PAHULJA[g.platform?.gfx] || PAHULJA.medium);
    if (g.region === 'divljina') {
      if (Math.hypot(g.pos.x, g.pos.z) > 160) return;
      this.bor2.update(t);
      this.lampice2.update(t);
      return;
    }
    if (!this.uBrodu) return;
    this.bor.update(t);
    this.lampice.update(t);
    const dx = g.pos.x - VILKO.x;
    const dz = g.pos.z - VILKO.z;
    const d = Math.hypot(dx, dz);
    if (d < 40) {
      const kut = Math.atan2(dx, dz) - this.vilko.rotation.y;
      this.vilko.userData.gledaj = d < 5 ? Math.atan2(Math.sin(kut), Math.cos(kut)) : null;
      this.vilko.userData.update?.(dt, t);
    }
    for (const p of this.pokloni) {
      if (!p.o) continue;
      const q = p.o.userData;
      q.paket.position.y = 0.12 + Math.abs(Math.sin(t * 2.2 + p.i)) * 0.16;
      q.paket.rotation.y = t * 0.8 + p.i;
      q.stup.material.opacity = 0.17 + Math.sin(t * 2 + p.i) * 0.05;
      if (!g.traveling && Math.hypot(g.pos.x - p.x, g.pos.z - p.z) < POKLON_R && Math.abs(g.pos.y - p.o.position.y) < 2) this.pokupi(p);
    }
  }

  /** Jednom na dan: što je novo i kamo po to. */
  pozdrav() {
    this.st.javljeno = true;
    this.g.saveSoon();
    if (this.st.dar && this.st.predano) return;
    this.zvoncici();
    this.toast('🎄', 'Božić je u Brodu!', this.uBrodu ? 'Pod velikim borom na trgu čeka tvoj današnji dar, a vilenjak Vilko treba pomoć.' : 'Grad je okićen, a pod velikim borom na trgu u Brodu čeka tvoj današnji dar. Najbrže je kartom ([M]).', 9000, 'quest');
  }
}
