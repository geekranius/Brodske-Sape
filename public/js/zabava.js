// Mini igre na otvorenom (popis i pravila: zabava-sadrzaj.js, zabava-logika.js):
//  • Leteći disk (Brod)       trči na krug, hvataj u skoku
//  • Šarene ploče (Brod)      stani na pozvanu boju; svi psi igraju istu igru iz sata
//  • Pecanje na Savi (Poloj)  čekanje, trzaj i povlačenje; knjiga s deset riba
//  • Pseći nogomet (Ramarin)  lopta, lavež kao udarac i jarac na golu
//  • Čvorci i grožđe (Vinogorje)  lovi grozdove, nosi ih u kacu, tjeraj ose
//  • Pozdravi krticu (Dilj)   brze šape, pazi na ježa
//  • Izgubljene rukavice (Papuk)  pamćenje parova
// Svaka daje do tri zvjezdice i pamti rekord. Igra dana nosi dodatnu nagradu.
import * as THREE from 'three';
import { ZABAVA, ZABAVA_IDS, BOJE, RIBE, PRVAK_TREBA } from './zabava-sadrzaj.js';
import {
  zvjezdice, boljiRezultat, zvjezdiceUkupno, igraDana, promijesaj, plocaKrug, plocaRaspored, plocaNa, plocaPobjednici,
  DISK, visinaDiska, bacanje, LOPTA_R, korakLopte, gurni, udarac, golman, izaberiRibu, velicina, novaBorba, korakBorbe,
  ZV, br, danas, jedinica,
} from './zabava-logika.js';
import {
  addZabavaProps, diskMesh, metaMesh, loptaMesh, krticaMesh, grozdMesh, osaMesh, kosaraMesh, rukavicaMesh, plovakMesh, ribaMesh, oslobodi, usklicnik,
} from './zabava-modeli.js';
import { createGoat, createBirdFlock } from './models.js';
import { keyText } from './ui.js';
import { udioZaDanas, rastSRazinom, napomenaUdjela } from './nagrade.js';

export { addZabavaProps };

const NAGRADA = [{ bones: 5, xp: 8 }, { bones: 30, xp: 35 }, { bones: 45, xp: 48 }, { bones: 60, xp: 62 }]; // prve tri na dan, poslije trećina
const NOVA_ZVJEZDICA = { bones: 40, xp: 45 }; // jednom po zvjezdici i igri
const IGRA_DANA = { bones: 80, xp: 90 };

export class Zabava {
  constructor(game) {
    this.game = game;
    this.run = null;
    this.objs = [];
    this.opet = null; // { id, do } kratko nakon igre: [E] bilo gdje na igralištu
    this.drugi = new Map(); // drugi psi na šarenim pločama
    this.ploca = { kljuc: '', ja: null };
    this.trackerAt = 0;
    this.hud = document.createElement('div');
    this.hud.id = 'zabHud';
    this.hud.className = 'hidden';
    (document.getElementById('hud') || document.body).appendChild(this.hud);
    this.hudTxt = '';
    const on = (tip, fn) => {
      game.net?.on?.(tip, fn);
      game.netHandlers?.push([tip, fn]);
    };
    on('obj', (m) => m.region === 'brod' && this.primiObj(m.id, m.s));
    on('objs', (m) => {
      if (m.region !== 'brod' || !Array.isArray(m.list)) return;
      this.drugi.clear();
      for (const [id, s] of m.list) this.primiObj(id, s);
    });
  }

  // ------------------------------------------------------------ stanje
  get sve() {
    const p = this.game.progress;
    if (!p.zabava || typeof p.zabava !== 'object') p.zabava = {};
    return p.zabava;
  }
  stanje(id) {
    const s = this.sve;
    if (!s[id] || typeof s[id] !== 'object') s[id] = { w: 0, best: null, m: 0 };
    return s[id];
  }
  get ribe() {
    const s = this.sve;
    if (!s.ribe || typeof s.ribe !== 'object') s.ribe = {};
    return s.ribe;
  }
  ref(id) {
    return this.game.worlds?.[ZABAVA[id].region]?.zabava?.[id];
  }
  /** Pas je zauzet pecanjem: kretanje i skok miruju (game.update). */
  get drzi() {
    return this.run?.id === 'pecanje';
  }
  tlo(x, z) {
    return this.game.world.groundHeight(x, z);
  }
  zvuk(f, d = 0.1, tip = 'square', v = 0.07) {
    this.game.audio.tone?.(f, d, tip, v);
  }
  prasak(x, y, z, boja, n = 14) {
    this.game.effects?.burst?.(new THREE.Vector3(x, y, z), boja, n, 3);
  }
  dodaj(o) {
    this.game.world.root.add(o);
    this.objs.push(o);
    return o;
  }
  makni(o) {
    const i = this.objs.indexOf(o);
    if (i >= 0) this.objs.splice(i, 1);
    oslobodi(o);
  }
  smeta() {
    const g = this.game;
    if (g.mounted) return 'Prvo sjaši s konja.';
    if (g.vlak?.sjedim) return 'Prvo siđi s vlakića.';
    if (g.letenje?.vozi) return 'Prvo sleti.';
    if (g.challenges?.run || g.igrice?.run || g.activity || g.golf?.active || g.convoy || g.training || g.zima?.run) return 'Prvo završi igru koju već igraš.';
    return '';
  }

  // ------------------------------------------------------------ [E]
  interactions() {
    const g = this.game;
    const out = [];
    const r = this.run;
    if (r?.id === 'pecanje') return [{ d: 0, prompt: r.faza === 'ceka' ? 'čekaj da plovak potone…' : r.faza === 'grize' ? 'POVUCI!' : r.faza === 'borba' ? (r.borba.vuci ? 'VUCI!' : 'pusti, otima se…') : 'pusti ribu', run: () => this.trzni() }];
    if (r?.id === 'rukavice' && r.faza === 'igra') {
      let naj = null;
      this.ref('rukavice').hrpe.forEach((h, i) => {
        const d = Math.hypot(g.pos.x - h.x, g.pos.z - h.z);
        if (d < 1.45 && !r.otvorene.includes(i) && !r.nadeni.has(i) && (!naj || d < naj.d)) naj = { d, i };
      });
      if (naj) out.push({ d: naj.d, prompt: 'otkopaj hrpu snijega', run: () => this.otkopaj(naj.i) });
    }
    for (const id of ZABAVA_IDS) {
      const def = ZABAVA[id];
      if (def.region !== g.region) continue;
      const d = Math.hypot(g.pos.x - def.start.x, g.pos.z - def.start.z);
      if (r?.id === id) {
        if (d < 1.5 && id !== 'ploce') out.push({ d: d + 0.5, prompt: `prekini: ${def.name}`, run: () => this.stop('Igra je prekinuta.') });
        continue;
      }
      if (r) continue;
      if (id === 'ploce') {
        if (d < 1.5) out.push({ d, prompt: `pravila: ${def.name}`, run: () => this.pravilaPloca() });
        continue;
      }
      const blizu = d < (id === 'pecanje' ? 1.9 : 1.5);
      const jos = this.opet?.id === id && g.time < this.opet.do && Math.hypot(g.pos.x - def.c.x, g.pos.z - def.c.z) < def.r + 2;
      if (blizu) out.push({ d, prompt: `igraj: ${def.name}`, run: () => this.start(id) });
      else if (jos) out.push({ d: 2.5, prompt: `još jednom: ${def.name}`, run: () => this.start(id) });
    }
    return out;
  }

  pravilaPloca() {
    const def = ZABAVA.ploce;
    const st = this.stanje('ploce');
    const K = plocaKrug();
    this.game.ui.toast({ icon: def.icon, title: def.name, text: `${def.kratko} ${K.faza === 'cekanje' ? `Kreće za ${Math.ceil(K.jos / 1000)} s, stani na polje!` : 'Igra je u tijeku, uskoro kreće nova.'}${st.best ? ` Tvoj rekord: ${st.best}/8 rundi.` : ''}`, ms: 7000 });
  }

  // ------------------------------------------------------------ početak i kraj
  start(id) {
    const g = this.game;
    const def = ZABAVA[id];
    const smeta = this.smeta();
    if (smeta) {
      g.ui.toast({ icon: def.icon, title: def.name, text: smeta });
      return false;
    }
    this.ocisti();
    this.opet = null;
    this.run = { id, def, t: 0, faza: 'odbrojavanje', broj: 3, v: 0 };
    this[`start_${id}`]?.(this.run, def);
    if (id !== 'pecanje') g.ui.toast({ icon: def.icon, title: def.name, text: keyText(def.kratko), kind: 'quest', ms: 6000 });
    g.updateTracker();
    return true;
  }

  /** Igrač je sam izašao (✕). */
  prekini() {
    if (this.run?.id === 'ploce') {
      this.ploca.ja = null;
      this.objavi();
    }
    this.stop('Igra je prekinuta.');
  }

  stop(text) {
    const r = this.run;
    if (text && r) this.game.ui.toast({ icon: r.def.icon, title: r.def.name, text: keyText(text) });
    this.ocisti();
    this.game.updateTracker();
  }

  ocisti() {
    for (const o of [...this.objs]) oslobodi(o);
    this.objs = [];
    const h = this.ref('rukavice')?.hrpe;
    if (h) for (const x of h) x.mesh.visible = true;
    const vrh = this.ref('berba')?.vrh;
    if (vrh) vrh.position.y = 0.2;
    this.run = null;
  }

  /** Kraj igre s rezultatom v: zvjezdice, rekord, nagrada i zastavica za quest. */
  kraj(id, v, opis) {
    const g = this.game;
    const def = ZABAVA[id];
    const st = this.stanje(id);
    const n = zvjezdice(def, v);
    const novih = Math.max(0, n - (st.m || 0));
    const rekord = n > 0 && boljiRezultat(def, v, st.best);
    const prije = st.best;
    if (rekord) st.best = v;
    if (n) st.w = (st.w || 0) + 1;
    st.m = Math.max(st.m || 0, n);
    this.ocisti();
    this.opet = { id, do: g.time + 15 };
    const udio = n ? udioZaDanas(g.progress, `zb_${id}`) : 1;
    const bones = Math.round(NAGRADA[n].bones * udio) + novih * NOVA_ZVJEZDICA.bones;
    const xp = Math.round(NAGRADA[n].xp * udio * rastSRazinom(g.levelInfo.level)) + novih * NOVA_ZVJEZDICA.xp;
    if (n) {
      const dalje = n < 3 ? ` Za ${ZV(n + 1)} treba ${def.manje ? 'najviše ' : ''}${def.prag[n]} ${jedinica(def, def.prag[n])}.` : '';
      g.rewardSimple({ bones, xp, icon: def.icon, title: `${def.name}: ${ZV(n)}`, text: `${opis}${rekord && prije != null ? ' Novi rekord!' : ''}${dalje}${napomenaUdjela(udio)}` });
      g.oprema?.nagradi(novih ? 'medalja' : 'igra', { min: novih && n === 3 ? 'rare' : null });
      this.igraDanaNagrada(id);
      g.dailyEvent?.('mini');
      if (!g.progress.flags?.[def.flag]) g.setFlag(def.flag);
      g.unlock('igrac');
      if (zvjezdiceUkupno(this.sve) >= PRVAK_TREBA && !g.progress.flags?.zb_prvak) {
        g.setFlag('zb_prvak');
        g.unlock('zb_prvak');
      }
    } else {
      g.audio.error?.();
      g.ui.toast({ icon: def.icon, title: `${def.name}: ${ZV(0)}`, text: `${opis} Za prvu zvjezdicu treba ${def.prag[0]} ${jedinica(def, def.prag[0])}. Probaj opet!`, ms: 6500 });
      if (v > 0) g.addXp?.(NAGRADA[0].xp);
    }
    g.updateTracker();
    g.saveSoon();
    return n;
  }

  igraDanaNagrada(id) {
    const g = this.game;
    const dan = danas();
    if (igraDana(dan) !== id || this.sve.dan === dan) return;
    this.sve.dan = dan;
    g.addTreat?.('zvjezdica', 1);
    g.rewardSimple({ ...IGRA_DANA, icon: '📅', title: 'Igra dana!', text: 'Današnja igra je odigrana. Sutra je na redu druga.' });
  }

  // ------------------------------------------------------------ svaki kadar
  update(dt) {
    const g = this.game;
    this.tickPloce(dt);
    const r = this.run;
    if (r && r.id !== 'ploce') {
      if (r.def.region !== g.region) this.stop('{Otišao|Otišla} si, pa je igra prekinuta.');
      else if (Math.hypot(g.pos.x - r.def.c.x, g.pos.z - r.def.c.z) > r.def.r + 12) this.stop('{Otišao|Otišla} si predaleko, pa je igra prekinuta.');
      else if (g.mounted) this.stop('Na konju se ovo ne igra.');
      else if (g.stanka) { /* otvoren je prozor ili razgovor: vrijeme čeka */ }
      else if (r.faza === 'odbrojavanje') this.odbroji(r, dt);
      else {
        r.t += dt;
        this[`tick_${r.id}`](r, Math.min(dt, 0.1));
      }
    }
    this.crtajHud();
    if (this.run && g.time - this.trackerAt > 0.3) {
      this.trackerAt = g.time;
      g.updateTracker();
    }
  }

  odbroji(r, dt) {
    const prije = Math.ceil(r.broj);
    r.broj -= dt;
    const sad = Math.ceil(r.broj);
    if (sad === prije && r.zvonio) return;
    r.zvonio = true;
    if (sad > 0) this.zvuk(440, 0.12);
    else {
      r.faza = 'igra';
      this.zvuk(880, 0.25);
      this[`kreni_${r.id}`]?.(r);
    }
  }

  /** Preostalo vrijeme igre na sat; zadnjih pet sekundi otkucava. */
  sat(r) {
    const jos = r.def.vrijeme - r.t;
    const s = Math.ceil(jos);
    if (s !== r.zadnja && s <= 5 && s > 0) this.zvuk(660, 0.06);
    r.zadnja = s;
    return jos;
  }

  // ------------------------------------------------------------ leteći disk
  start_disk(r) {
    r.i = -1;
    r.niz = 0;
  }
  kreni_disk(r) {
    this.baciDisk(r);
  }
  baciDisk(r) {
    const g = this.game;
    r.i += 1;
    if (r.i >= r.def.bacanja) {
      this.kraj('disk', r.v, `{Skupio|Skupila} si ${r.v} bodova iz ${r.def.bacanja} bacanja.`);
      return;
    }
    const zlatni = r.def.zlatna.includes(r.i);
    const b = bacanje(r.i, g.pos, Math.random, r.def);
    r.disk = { ...b, zlatni, t: -DISK.priprema, mesh: this.dodaj(diskMesh(zlatni)), meta: this.dodaj(metaMesh(zlatni ? 0xffc83d : 0x4fd1ff)) };
    r.disk.meta.position.set(b.x, this.tlo(b.x, b.z) + 0.07, b.z);
    r.disk.mesh.position.set(r.def.c.x, 1.6, r.def.c.z - r.def.r - 1);
    this.zvuk(zlatni ? 990 : 590, 0.12, 'triangle', 0.1);
  }
  tick_disk(r, dt) {
    const g = this.game;
    const d = r.disk;
    if (!d) return;
    d.t += dt;
    const k = Math.max(0, d.t / d.traje);
    const x0 = r.def.c.x;
    const z0 = r.def.c.z - r.def.r - 1;
    const kk = Math.min(1, k);
    const x = x0 + (d.x - x0) * kk;
    const z = z0 + (d.z - z0) * kk;
    const y = this.tlo(x, z) + visinaDiska(kk);
    d.mesh.position.set(x, y, z);
    d.mesh.rotation.y += dt * 14;
    d.mesh.rotation.z = Math.sin(kk * Math.PI) * 0.25;
    d.meta.userData.vanjski.scale.setScalar(1 + (1 - kk) * 1.6);
    if (k > 0.25 && Math.hypot(g.pos.x - x, g.pos.z - z) < DISK.hvat && y > g.pos.y - 0.2 && y < g.pos.y + 1.35) {
      const skok = !g.grounded && !g.swimming;
      const bod = (skok ? 2 : 1) + (d.zlatni ? 2 : 0);
      r.v += bod;
      r.niz += 1;
      this.zvuk(520 + r.niz * 45, 0.14, 'square', 0.09);
      this.prasak(x, y, z, d.zlatni ? 0xffc83d : 0x4fd1ff, skok ? 24 : 12);
      r.poruka = `${skok ? 'U skoku! ' : ''}+${bod}`;
    } else if (k < 1 + 0.15 / d.traje) return;
    else {
      r.niz = 0;
      r.poruka = 'Promašaj';
      this.zvuk(180, 0.15, 'sine', 0.08);
      g.effects?.dust?.(new THREE.Vector3(d.x, this.tlo(d.x, d.z) + 0.1, d.z));
    }
    this.makni(d.mesh);
    this.makni(d.meta);
    r.disk = null;
    this.baciDisk(r);
  }

  // ------------------------------------------------------------ pseći nogomet
  start_nogomet(r, def) {
    r.lopta = { x: def.c.x, z: def.c.z, vx: 0, vz: 0 };
    r.loptaM = this.dodaj(loptaMesh(LOPTA_R));
    r.branko = { x: def.c.x };
    r.brankoM = this.dodaj(createGoat({ fur: 0xf0ead8, horn: 0x6b5a44 }));
    r.brankoM.rotation.y = 0;
    r.udarac = 0;
    r.mirna = 0;
    this.smjestiLoptu(r);
  }
  smjestiLoptu(r) {
    const b = r.lopta;
    r.loptaM.position.set(b.x, this.tlo(b.x, b.z) + LOPTA_R, b.z);
    const gz = r.def.c.z - r.def.l / 2 + 0.9;
    r.brankoM.position.set(r.branko.x, this.tlo(r.branko.x, gz), gz);
  }
  naSredinu(r) {
    Object.assign(r.lopta, { x: r.def.c.x, z: r.def.c.z, vx: 0, vz: 0 });
    r.mirna = 0;
  }
  tick_nogomet(r, dt) {
    const g = this.game;
    const def = r.def;
    const b = r.lopta;
    if (gurni(b, g.pos, g.vel || { x: 0, z: 0 }) && g.time - r.udarac > 0.3) {
      r.udarac = g.time;
      this.zvuk(150, 0.07, 'sine', 0.14);
    }
    if (golman(r.branko, b, r.v, dt, def)) {
      this.zvuk(240, 0.12, 'sawtooth', 0.06);
      r.poruka = 'Branko brani!';
      r.skok = 0.35;
    }
    const z0 = b.z;
    const x0 = b.x;
    const sto = korakLopte(b, dt, def);
    r.loptaM.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), (b.z - z0) / LOPTA_R);
    r.loptaM.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), -(b.x - x0) / LOPTA_R);
    if (sto === 'rub') this.zvuk(200, 0.05, 'sine', 0.08);
    if (sto === 'gol') {
      r.v += 1;
      r.poruka = 'GOOOL!';
      g.audio.success?.();
      this.prasak(b.x, 1, b.z, 0xffd84a, 30);
      this.naSredinu(r);
    }
    // lopta zapela u kutu: vrati je na sredinu
    const uKutu = Math.abs(b.x - def.c.x) > def.w / 2 - 1.2 && Math.abs(b.z - def.c.z) > def.l / 2 - 1.2;
    r.mirna = uKutu ? r.mirna + dt : 0;
    if (r.mirna > 2.5) {
      this.naSredinu(r);
      r.poruka = 'Lopta na sredinu';
    }
    r.skok = Math.max(0, (r.skok || 0) - dt);
    this.smjestiLoptu(r);
    r.brankoM.position.y += Math.sin((r.skok / 0.35) * Math.PI) * 0.5;
    if (this.sat(r) <= 0) this.kraj('nogomet', r.v, `Golova u minuti: ${r.v}.`);
  }

  // ------------------------------------------------------------ čvorci i grožđe
  start_berba(r, def) {
    r.kos = [];
    r.padaju = [];
    r.ose = [];
    r.sljedeci = 0.2;
    r.osaZa = 9;
    r.jato = this.dodaj(createBirdFlock(9));
    r.jato.scale.setScalar(1.8);
    r.jato.position.set(def.c.x, this.tlo(def.c.x, def.c.z) + 6.5, def.c.z);
    r.jato.children[r.jato.children.length - 1].visible = false; // sjena jata
    r.kosara = kosaraMesh();
    this.dodaj(r.kosara);
    this.kosaraNaPsu(r);
  }
  kosaraNaPsu(r) {
    const g = this.game;
    const s = g.dogSize?.() || 1;
    const ry = g.ry || 0;
    r.kosara.position.set(g.pos.x - Math.sin(ry) * 0.12 * s, g.pos.y + 0.72 * s, g.pos.z - Math.cos(ry) * 0.12 * s);
    r.kosara.rotation.y = ry;
    const p = r.kosara.userData.puno;
    p.visible = r.kos.length > 0;
    p.scale.y = 0.04 + (r.kos.length / r.def.kosara) * 0.16;
  }
  tick_berba(r, dt) {
    const g = this.game;
    const def = r.def;
    r.jato.userData.update?.(dt, g.time);
    r.jato.position.x = def.c.x + Math.sin(g.time * 0.7) * 3;
    r.jato.position.z = def.c.z + Math.cos(g.time * 0.9) * 3;
    // novi grozd
    r.sljedeci -= dt;
    if (r.sljedeci <= 0) {
      r.sljedeci = 1.05 - Math.min(0.45, r.t * 0.009);
      const a = Math.random() * Math.PI * 2;
      const q = Math.sqrt(Math.random()) * (def.r - 0.8);
      const x = def.c.x + Math.cos(a) * q;
      const z = def.c.z + Math.sin(a) * q;
      const zlatni = Math.random() < 0.1;
      const m = this.dodaj(grozdMesh(zlatni));
      const s = this.dodaj(metaMesh(zlatni ? 0xffc83d : 0xb06ae0));
      s.scale.setScalar(0.5);
      s.position.set(x, this.tlo(x, z) + 0.06, z);
      r.padaju.push({ x, z, y: 7.5, v: 3 + r.t * 0.025, zlatni, m, s });
    }
    for (const p of [...r.padaju]) {
      p.y -= p.v * dt;
      const tlo = this.tlo(p.x, p.z);
      p.m.position.set(p.x, tlo + p.y, p.z);
      p.m.rotation.y += dt * 3;
      const ulov = tlo + p.y < g.pos.y + 1.25 && Math.hypot(g.pos.x - p.x, g.pos.z - p.z) < 1.05;
      if (ulov && r.kos.length < def.kosara) {
        r.kos.push(p.zlatni ? 3 : 1);
        this.zvuk(440 + r.kos.length * 50, 0.09, 'triangle', 0.12);
        r.poruka = r.kos.length >= def.kosara ? 'Košara je puna, u kacu!' : p.zlatni ? 'Zlatni grozd!' : '';
      } else if (p.y > 0.05) continue;
      else this.prasak(p.x, tlo + 0.1, p.z, 0x7a3fa0, 6);
      this.makni(p.m);
      this.makni(p.s);
      r.padaju.splice(r.padaju.indexOf(p), 1);
    }
    // kaca
    if (r.kos.length && Math.hypot(g.pos.x - def.kaca.x, g.pos.z - def.kaca.z) < 2.1) {
      const n = r.kos.reduce((a, b) => a + b, 0);
      r.v += n;
      r.kos = [];
      r.poruka = `+${n} u kacu`;
      g.audio.pickup?.();
      this.prasak(def.kaca.x, this.tlo(def.kaca.x, def.kaca.z) + 1.1, def.kaca.z, 0x7a3fa0, 20);
      const vrh = this.ref('berba').vrh;
      vrh.position.y = Math.min(0.88, 0.2 + r.v * 0.022);
    }
    // ose
    r.osaZa -= dt;
    if (r.osaZa <= 0 && r.ose.length < 2) {
      r.osaZa = 7.5;
      const a = Math.random() * Math.PI * 2;
      const m = this.dodaj(osaMesh());
      r.ose.push({ x: g.pos.x + Math.cos(a) * 9, z: g.pos.z + Math.sin(a) * 9, m, bjezi: 0 });
      this.zvuk(170, 0.4, 'sawtooth', 0.04);
      r.poruka = keyText('Osa! Zalaj [B]');
    }
    for (const o of [...r.ose]) {
      const dx = g.pos.x - o.x;
      const dz = g.pos.z - o.z;
      const d = Math.hypot(dx, dz) || 1;
      const v = o.bjezi > 0 ? -9 : 4.6;
      o.x += (dx / d) * v * dt;
      o.z += (dz / d) * v * dt;
      o.m.position.set(o.x, this.tlo(o.x, o.z) + 0.95 + Math.sin(g.time * 9) * 0.15, o.z);
      o.m.rotation.y = Math.atan2(dx, dz) + (o.bjezi > 0 ? Math.PI : 0);
      o.m.userData.krila.forEach((k, i) => { k.rotation.z = Math.sin(g.time * 60) * 0.6 * (i ? -1 : 1); });
      if (o.bjezi > 0) o.bjezi -= dt;
      else if (d < 0.7) {
        const izgubljeno = r.kos.splice(-2).length;
        r.poruka = izgubljeno ? `Jao! Ispalo: ${izgubljeno}` : 'Jao!';
        g.audio.error?.();
        this.prasak(g.pos.x, g.pos.y + 0.8, g.pos.z, 0xffc21f, 12);
        o.bjezi = 1.3;
        o.kraj = true;
      }
      if (o.kraj && o.bjezi <= 0) {
        this.makni(o.m);
        r.ose.splice(r.ose.indexOf(o), 1);
      }
    }
    this.kosaraNaPsu(r);
    const jos = this.sat(r);
    if (jos < 10 && !r.zuri) {
      r.zuri = true;
      r.poruka = 'Još 10 s, u kacu!';
    }
    if (jos <= 0) this.kraj('berba', r.v, `U kaci je grozdova: ${r.v}.`);
  }

  // ------------------------------------------------------------ pozdravi krticu
  start_krtice(r) {
    r.vani = new Map(); // rupa → { vrsta, t, traje, m }
    r.sljedeci = 0.1;
    r.zadnjaRupa = -1;
  }
  tick_krtice(r, dt) {
    const g = this.game;
    const R = this.ref('krtice').rupe;
    r.sljedeci -= dt;
    if (r.sljedeci <= 0 && r.vani.size < 3) {
      r.sljedeci = 0.95 - Math.min(0.35, r.t * 0.009);
      const slobodne = R.map((_, i) => i).filter((i) => !r.vani.has(i) && i !== r.zadnjaRupa && Math.hypot(g.pos.x - R[i].x, g.pos.z - R[i].z) > 1.3);
      if (slobodne.length) {
        const i = slobodne[Math.floor(Math.random() * slobodne.length)];
        const k = Math.random();
        const vrsta = k < 0.08 ? 'zlatna' : k < 0.24 ? 'jez' : 'krtica';
        const m = this.dodaj(krticaMesh(vrsta));
        m.position.set(R[i].x, R[i].y - 0.8, R[i].z);
        r.vani.set(i, { vrsta, t: 0, traje: Math.max(1.35, 2.3 - r.t * 0.02) * (vrsta === 'zlatna' ? 0.8 : 1), m });
        r.zadnjaRupa = i;
      }
    }
    for (const [i, k] of [...r.vani]) {
      const p = R[i];
      k.t += dt;
      const van = Math.min(1, k.t / 0.18, Math.max(0, (k.traje - k.t) / 0.18));
      k.m.position.y = p.y + 0.12 - 0.85 * (1 - van);
      k.m.rotation.y = Math.atan2(g.pos.x - p.x, g.pos.z - p.z);
      if (van > 0.4 && Math.hypot(g.pos.x - p.x, g.pos.z - p.z) < 0.95 && g.pos.y < p.y + 0.75) {
        const bod = k.vrsta === 'jez' ? -2 : k.vrsta === 'zlatna' ? 3 : 1;
        r.v = Math.max(0, r.v + bod);
        r.poruka = k.vrsta === 'jez' ? 'Jao, jež! −2' : k.vrsta === 'zlatna' ? 'Zlatna! +3' : '+1';
        if (bod < 0) g.audio.error?.();
        else this.zvuk(620 + bod * 90, 0.1);
        this.prasak(p.x, p.y + 0.6, p.z, bod < 0 ? 0x6a5140 : 0xffce7a, 12);
      } else if (k.t < k.traje) continue;
      this.makni(k.m);
      r.vani.delete(i);
    }
    if (this.sat(r) <= 0) this.kraj('krtice', r.v, `Bodova: ${r.v}.`);
  }

  // ------------------------------------------------------------ izgubljene rukavice
  start_rukavice(r) {
    r.broj = 0.01; // nema utrke s vremenom, pa ni odbrojavanja
    r.karte = promijesaj([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    r.otvorene = [];
    r.nadeni = new Set();
    r.modeli = new Map();
    r.njuh = 1;
  }
  pokazi(r, i, da) {
    const h = this.ref('rukavice').hrpe[i];
    h.mesh.visible = !da;
    if (da && !r.modeli.has(i)) {
      const m = this.dodaj(rukavicaMesh(r.karte[i]));
      m.position.set(h.x, h.y + 0.25, h.z);
      m.scale.setScalar(1.5);
      r.modeli.set(i, m);
    } else if (!da && r.modeli.has(i)) {
      this.makni(r.modeli.get(i));
      r.modeli.delete(i);
    }
  }
  otkopaj(i) {
    const r = this.run;
    if (r?.id !== 'rukavice' || r.faza !== 'igra' || r.svi > 0) return;
    if (r.zatvori) this.zatvoriPar(r); // ne čekaj da se prošle dvije zatrpaju
    if (r.otvorene.includes(i) || r.nadeni.has(i)) return;
    const h = this.ref('rukavice').hrpe[i];
    this.pokazi(r, i, true);
    this.game.audio.dig?.();
    this.prasak(h.x, h.y + 0.4, h.z, 0xf4f9ff, 16);
    r.otvorene.push(i);
    if (r.otvorene.length < 2) return;
    r.v += 1;
    const [a, b] = r.otvorene;
    if (r.karte[a] === r.karte[b]) {
      r.nadeni.add(a);
      r.nadeni.add(b);
      r.otvorene = [];
      r.poruka = 'Par!';
      this.zvuk(784, 0.16, 'triangle', 0.14);
      this.prasak(h.x, h.y + 0.8, h.z, 0xffd84a, 22);
      if (r.nadeni.size >= r.karte.length) r.gotovo = 0.9;
    } else {
      r.poruka = 'Nije par, zapamti ih';
      r.zatvori = 1.5;
      this.zvuk(220, 0.15, 'sine', 0.08);
    }
  }
  zatvoriPar(r) {
    for (const i of r.otvorene) this.pokazi(r, i, false);
    r.otvorene = [];
    r.zatvori = 0;
  }
  tick_rukavice(r, dt) {
    for (const m of r.modeli.values()) m.rotation.y += dt * 1.6;
    if (r.zatvori > 0 && (r.zatvori -= dt) <= 0) this.zatvoriPar(r);
    if (r.svi > 0 && (r.svi -= dt) <= 0) for (let i = 0; i < r.karte.length; i++) if (!r.nadeni.has(i) && !r.otvorene.includes(i)) this.pokazi(r, i, false);
    if (r.gotovo > 0 && (r.gotovo -= dt) <= 0) this.kraj('rukavice', r.v, `Svih šest parova u ${r.v} pokušaja.`);
  }

  /** [F] u igri rukavica: jednom na tren pokaže sve. Vraća true ako je njuh potrošen ovdje. */
  onSniff() {
    const r = this.run;
    if (r?.id !== 'rukavice' || r.faza !== 'igra') return !!r;
    if (!r.njuh) {
      this.game.ui.toast({ icon: '👃', title: 'Nos se smrznuo', text: 'Njuh vrijedi samo jednom po igri.' });
      return true;
    }
    if (r.zatvori) this.zatvoriPar(r);
    r.njuh = 0;
    r.v += 1;
    r.svi = 1.6;
    for (let i = 0; i < r.karte.length; i++) this.pokazi(r, i, true);
    r.poruka = 'Pamti! (+1 pokušaj)';
    return true;
  }

  // ------------------------------------------------------------ pecanje
  start_pecanje(r, def) {
    const g = this.game;
    g.pos.x = def.start.x;
    g.pos.z = def.start.z + 0.8;
    if (g.vel) g.vel.x = g.vel.z = 0;
    g.ry = 0; // prema vodi
    r.broj = 0.01;
    r.plovak = this.dodaj(plovakMesh());
    // najlon od dasaka do plovka
    r.najlon = this.dodaj(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(def.start.x + 1, 1.5, def.start.z + 1.6), new THREE.Vector3(def.plovak.x, this.voda + 0.3, def.plovak.z),
    ]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })));
    const stap = this.dodaj(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.045, 2.3, 7), new THREE.MeshLambertMaterial({ color: 0x8a5a2a })));
    stap.position.set(def.start.x + 1, 0.8, def.start.z + 0.95);
    stap.rotation.x = 0.6;
    r.uskl = this.dodaj(usklicnik());
    r.uskl.visible = false;
  }
  get voda() {
    const w = this.game.world;
    const p = ZABAVA.pecanje.plovak;
    return w.waterSurfaceAt ? w.waterSurfaceAt(p.x, p.z) : (w.waterY ?? -0.6);
  }
  kreni_pecanje(r) {
    this.zabaci(r);
  }
  zabaci(r) {
    r.faza = 'ceka';
    r.do = 1.8 + Math.random() * 3.6;
    r.laz = Math.random() < 0.6 ? 0.7 + Math.random() * (r.do - 1.2) : 99; // lažni trzaj
    r.f = 0;
    r.poruka = '';
    if (r.riba3d) {
      this.makni(r.riba3d);
      r.riba3d = null;
    }
    this.game.audio.splash?.();
    this.game.effects?.splash?.(new THREE.Vector3(r.def.plovak.x, this.voda, r.def.plovak.z));
  }
  trzni() {
    const r = this.run;
    if (r?.id !== 'pecanje') return;
    if (r.faza === 'ceka' && r.f > 0.5) {
      r.poruka = 'Prerano! Čekaj da potone';
      r.f = 0;
      r.do = 1.6 + Math.random() * 3;
      r.laz = 99;
      this.zvuk(200, 0.1, 'sine', 0.08);
    } else if (r.faza === 'grize') {
      r.faza = 'borba';
      r.f = 0;
      r.riba = izaberiRibu();
      r.borba = novaBorba(r.riba);
      this.game.audio.splash?.();
      r.poruka = '';
    } else if (r.faza === 'borba') r.potez = true;
    else if (r.faza === 'ulov') this.zabaci(r);
  }
  tick_pecanje(r, dt) {
    const g = this.game;
    const P = r.def.plovak;
    // kretanje prekida pecanje (palica ili tipke)
    const mice = g.hodaTipkama || (g.analog && Math.hypot(g.analog.x, g.analog.z) > 0.5);
    r.mice = mice ? (r.mice || 0) + dt : 0;
    if (r.mice > 0.3) {
      this.stop('Pecanje je gotovo. Stani opet na daske i pritisni [E] kad poželiš.');
      return;
    }
    // tipka za skok radi isto što i radnja: tko je navikao na nju, ne mora ništa učiti
    const skok = !!g.keys?.has('Space');
    if (skok && !r.skok && r.faza !== 'ceka') this.trzni();
    r.skok = skok;
    r.f += dt;
    let y = this.voda + 0.04 + Math.sin(g.time * 2.2) * 0.03;
    if (r.faza === 'ceka') {
      if (r.f > r.laz && r.f < r.laz + 0.25) y -= 0.1;
      if (r.f >= r.do) {
        r.faza = 'grize';
        r.f = 0;
        r.poruka = '';
        this.zvuk(880, 0.1);
        this.zvuk(1175, 0.14);
        g.effects?.splash?.(new THREE.Vector3(P.x, this.voda, P.z));
      }
    } else if (r.faza === 'grize') {
      y -= 0.34;
      if (r.f > 1.9) {
        this.zabaci(r);
        r.poruka = 'Pobjegla je. Čekaj sljedeću';
      }
    } else if (r.faza === 'borba') {
      const B = r.borba;
      const vukao = B.vuci;
      const potez = !!r.potez;
      r.potez = false;
      y -= B.vuci ? 0.12 : 0.24 + Math.random() * 0.12;
      const ishod = korakBorbe(B, dt, potez);
      if (potez) this.zvuk(B.greska ? 180 : 420 + B.p * 420, 0.06, B.greska ? 'sawtooth' : 'sine', 0.07);
      if (vukao && !B.vuci) g.effects?.splash?.(new THREE.Vector3(P.x, this.voda, P.z));
      if (Math.random() < dt * (B.vuci ? 2 : 7)) g.effects?.ring?.(new THREE.Vector3(P.x, this.voda + 0.02, P.z), 0xeaf8ff, 0.7, 0.6);
      if (ishod === 'pobjegla') {
        this.zvuk(170, 0.25, 'sine', 0.1);
        this.zabaci(r);
        r.poruka = 'Otela se! Probaj opet';
      } else if (ishod === 'ulov') this.ulov(r);
    } else if (r.faza === 'ulov') {
      r.riba3d.rotation.y += dt * 2;
      r.riba3d.position.y = g.pos.y + 1.5 + Math.sin(g.time * 5) * 0.08;
      if (r.f > 3.2) this.zabaci(r);
    }
    r.plovak.visible = r.faza !== 'ulov';
    // što je riba bliže, plovak je bliže daskama
    const blize = r.faza === 'borba' ? Math.max(0, r.borba.p - 0.3) * 3 : 0;
    r.plovak.position.set(P.x + (r.faza === 'borba' ? Math.sin(g.time * 7) * (r.borba.vuci ? 0.15 : 0.6) : 0), y, P.z - blize);
    const vrh = r.najlon.geometry.attributes.position;
    vrh.setXYZ(1, r.plovak.position.x, y + 0.3, r.plovak.position.z);
    vrh.needsUpdate = true;
    r.uskl.visible = r.faza === 'grize';
    if (r.uskl.visible) r.uskl.position.set(P.x, this.voda + 1.15 + Math.abs(Math.sin(g.time * 9)) * 0.25, P.z);
  }
  ulov(r) {
    const g = this.game;
    const riba = r.riba;
    const kg = velicina(riba);
    const knjiga = this.ribe;
    const nova = !knjiga[riba.id];
    const st = (knjiga[riba.id] = knjiga[riba.id] || { n: 0, kg: 0 });
    st.n += 1;
    const veca = kg > st.kg;
    if (veca) st.kg = kg;
    r.faza = 'ulov';
    r.f = 0;
    r.riba3d = this.dodaj(ribaMesh(riba));
    r.riba3d.position.set(g.pos.x, g.pos.y + 1.5, g.pos.z + 0.3);
    r.poruka = `${riba.ime}, ${br(kg)} kg`;
    const vrsta = RIBE.filter((x) => knjiga[x.id]).length;
    r.v = vrsta;
    g.rewardSimple({
      bones: 5 + Math.round(riba.tezina * 18), xp: 8 + Math.round(riba.tezina * 22) + (nova ? 25 : 0), icon: '🐟',
      title: nova ? `Nova riba: ${riba.ime}!` : riba.ime,
      text: `${br(kg)} kg${!nova && veca ? ', tvoj najveći primjerak' : ''}. Pozdravljena i puštena natrag.${nova ? ` U knjizi: ${vrsta}/${RIBE.length}.` : ''}`,
    });
    this.igraDanaNagrada('pecanje');
    // zvjezdice za pecanje broje vrste u knjizi, pa igra ide dalje i nakon njih
    const def = r.def;
    const s = this.stanje('pecanje');
    s.w += 1;
    s.best = Math.max(s.best || 0, vrsta);
    const n = zvjezdice(def, vrsta);
    if (n > s.m) {
      s.m = n;
      g.rewardSimple({ ...NOVA_ZVJEZDICA, icon: '🎣', title: `${def.name}: ${ZV(n)}`, text: `Različitih riba u knjizi: ${vrsta}.` });
      g.setFlag(def.flag);
      g.unlock('igrac');
      if (zvjezdiceUkupno(this.sve) >= PRVAK_TREBA && !g.progress.flags?.zb_prvak) {
        g.setFlag('zb_prvak');
        g.unlock('zb_prvak');
      }
    }
    if (vrsta >= RIBE.length) g.unlock('zb_ribar');
    g.saveSoon();
  }

  // ------------------------------------------------------------ šarene ploče (svi psi zajedno)
  mojId() {
    return `zp:${String(this.game.selfId ?? 'ja').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 30) || 'ja'}`;
  }
  primiObj(id, s) {
    if (!String(id).startsWith('zp:') || id === this.mojId()) return;
    if (!s) this.drugi.delete(id);
    else this.drugi.set(id, s);
  }
  objavi() {
    const ja = this.ploca.ja;
    const g = this.game;
    if (ja) g.net?.send?.({ t: 'obj', region: 'brod', id: this.mojId(), s: { r: ja.n, k: ja.k, z: ja.ziv ? 1 : 0, n: String(g.playerName || 'pas').slice(0, 24) } });
  }
  igraciPloca(n) {
    const out = [...this.drugi.values()].filter((s) => s.r === n).map((s) => ({ name: String(s.n || 'pas').slice(0, 24), k: Number(s.k) || 0, ziv: !!s.z }));
    const ja = this.ploca.ja;
    if (ja?.n === n) out.push({ name: this.game.playerName, k: ja.k, ziv: ja.ziv, ja: true });
    return out;
  }
  tickPloce(dt, sad = Date.now()) {
    const g = this.game;
    const P = this.ploca;
    const def = ZABAVA.ploce;
    const ref = this.ref('ploce');
    const blizu = g.region === 'brod' && Math.hypot(g.pos.x - def.c.x, g.pos.z - def.c.z) < 45;
    if (!ref || !blizu) {
      if (P.ja) {
        P.ja = null;
        if (this.run?.id === 'ploce') this.stop('{Otišao|Otišla} si s ploča.');
      }
      P.kljuc = '';
      return;
    }
    const K = plocaKrug(sad);
    P.K = K;
    P.naPolju = plocaNa(g.pos.x, g.pos.z);
    // pad ploča: krive potonu
    if (P.raspored) {
      const pad = K.faza === 'pad';
      ref.ploce.forEach((m, i) => {
        const dolje = pad && P.raspored.boje[i] !== P.raspored.cilj;
        const y = dolje ? -0.06 : 0.09;
        m.position.y += (y - m.position.y) * Math.min(1, dt * 16);
        m.visible = m.position.y > -0.02;
      });
    }
    const kljuc = `${K.n}:${K.runda}:${K.faza}`;
    if (kljuc === P.kljuc) return;
    const prvi = P.kljuc === ''; // tek je {došao|došla}: samo postavi sliku, bez zvukova i ispadanja
    P.kljuc = kljuc;
    if (K.runda >= 0 && K.runda < 8) {
      P.raspored = plocaRaspored(K.n, K.runda);
      P.raspored.boje.forEach((b, i) => { ref.ploce[i].material = ref.mats[b]; });
    }
    if (prvi) return;
    const ja = P.ja;
    if (K.faza === 'stanka' && K.runda === 0) {
      P.ja = null;
      if (P.naPolju >= 0 && !this.run && !this.smeta()) {
        P.ja = { n: K.n, k: 0, ziv: true };
        this.opet = null;
        this.run = { id: 'ploce', def, t: 0, faza: 'igra', v: 0 };
        this.objavi();
        this.zvuk(880, 0.2);
        g.updateTracker();
      }
    } else if (K.faza === 'boja' && ja?.ziv) this.zvuk([523, 587, 659, 784, 880][P.raspored.cilj], 0.16, 'triangle', 0.14);
    else if (K.faza === 'pad' && ja?.ziv && ja.n === K.n) {
      if (P.naPolju >= 0 && P.raspored.boje[P.naPolju] === P.raspored.cilj) {
        ja.k = K.runda + 1;
        if (this.run) this.run.v = ja.k;
        this.zvuk(660 + ja.k * 40, 0.12);
      } else {
        ja.ziv = false;
        g.audio.error?.();
        g.effects?.splash?.(new THREE.Vector3(g.pos.x, 0.1, g.pos.z));
        this.gotovePloce();
      }
      this.objavi();
    } else if (K.faza === 'kraj' && ja?.n === K.n) {
      if (ja.ziv) this.gotovePloce();
      const svi = this.igraciPloca(K.n);
      if (svi.length > 1) {
        const pob = plocaPobjednici(svi);
        if (pob.some((x) => x.ja)) g.rewardSimple({ bones: 30, xp: 35, icon: '🏆', title: pob.length > 1 ? 'Podijeljena pobjeda!' : 'Pobjeda u čoporu!', text: `Na pločama je igralo pasa: ${svi.length}.` });
        else if (pob.length) g.ui.toast({ icon: '🏆', title: 'Pobjeda na pločama', text: `${pob.map((x) => x.name).join(', ')} (${pob[0].k}/8 rundi)` });
      }
      P.ja = null;
    }
  }
  gotovePloce() {
    const ja = this.ploca.ja;
    const tek = this.run?.id === 'ploce';
    if (tek && ja) this.kraj('ploce', ja.k, ja.ziv ? 'Svih osam rundi!' : `Preživljenih rundi: ${ja.k}.`);
  }

  // ------------------------------------------------------------ lavež
  onBark() {
    const r = this.run;
    const g = this.game;
    if (!r || r.faza !== 'igra') return;
    if (r.id === 'nogomet') {
      const b = r.lopta;
      if (Math.hypot(b.x - g.pos.x, b.z - g.pos.z) > 2.1) return;
      udarac(b, g.ry, r.def);
      this.zvuk(110, 0.12, 'sine', 0.2);
      this.prasak(b.x, this.tlo(b.x, b.z) + 0.4, b.z, 0xffffff, 10);
    }
    if (r.id === 'berba') {
      for (const o of r.ose) if (!o.kraj && Math.hypot(o.x - g.pos.x, o.z - g.pos.z) < 6.5) {
        o.bjezi = 1.4;
        o.kraj = true;
        r.poruka = 'Osa je pobjegla!';
      }
    }
  }

  // ------------------------------------------------------------ prikaz
  /** Podaci za traku na vrhu: { naziv, veliko, malo, zv, boja, borba }. */
  prikaz() {
    const g = this.game;
    const r = this.run;
    const K = this.ploca.K;
    if (g.region === 'brod' && K && this.ploca.kljuc && (r?.id === 'ploce' || (!r && this.ploca.naPolju >= 0))) {
      const ja = r?.id === 'ploce' ? this.ploca.ja : null;
      const zivih = this.igraciPloca(K.n).filter((x) => x.ziv).length;
      const jos = zivih > 1 ? ` · još pasa: ${zivih}` : '';
      if (!ja) return { naziv: '🎨 Šarene ploče', veliko: `${Math.ceil(K.faza === 'cekanje' ? K.jos / 1000 : (K.n + 1) * 48 + 10 - Date.now() / 1000)} s`, malo: K.faza === 'cekanje' ? 'ostani na polju, kreće!' : `do nove igre${jos}` };
      const b = BOJE[this.ploca.raspored?.cilj ?? 0];
      const runda = `runda ${Math.min(8, K.runda + 1)}/8${jos}`;
      if (K.faza === 'boja' || K.faza === 'pad') return { naziv: '🎨', veliko: `${b.znak} ${b.ime.toUpperCase()}`, malo: runda, boja: b.hex, traka: K.faza === 'boja' ? K.jos / K.od : 0, zv: zvjezdice(ZABAVA.ploce, ja.k) };
      return { naziv: '🎨', veliko: 'Pripremi se…', malo: runda, zv: zvjezdice(ZABAVA.ploce, ja.k) };
    }
    if (!r) return null;
    const def = r.def;
    if (r.faza === 'odbrojavanje') return { naziv: `${def.icon} ${def.name}`, veliko: r.id === 'pecanje' || r.id === 'rukavice' ? '' : `${Math.ceil(r.broj)}`, malo: 'pripremi se' };
    const n = zvjezdice(def, r.v);
    const cilj = n < 3 ? `za ${ZV(n + 1)}: ${def.prag[n]}` : 'najviše zvjezdica!';
    const vrijeme = def.vrijeme ? `⏱ ${Math.max(0, Math.ceil(def.vrijeme - r.t))} s` : '';
    const osnovno = { naziv: `${def.icon} ${vrijeme}`, zv: n, malo: r.poruka || cilj };
    if (r.id === 'disk') return { ...osnovno, naziv: `🥏 ${Math.min(def.bacanja, r.i + 1)}/${def.bacanja}`, veliko: `${r.v}` };
    if (r.id === 'berba') return { ...osnovno, veliko: `${r.v}`, naziv: `🍇 ${vrijeme} · 🧺 ${r.kos.length}/${def.kosara}` };
    if (r.id === 'rukavice') return { naziv: '🧤', veliko: `${r.nadeni.size / 2}/6`, malo: r.poruka || (r.njuh ? keyText('[F] jednom pokaže sve') : ''), zv: zvjezdice(def, r.v), dodatak: `pokušaj ${r.v}` };
    if (r.id === 'pecanje') {
      const B = r.faza === 'borba' ? r.borba : null;
      const naslov = { ceka: 'Čekaj…', grize: keyText('SAD! [E]'), borba: B?.vuci ? keyText('VUCI! [E]') : 'PUSTI!', ulov: r.riba?.ime || '' }[r.faza];
      const uputa = r.faza === 'ceka' ? 'Gledaj plovak i čekaj da potone' : r.faza === 'grize' ? 'Riba je zagrizla!' : B ? (B.vuci ? 'Riba je mirna, pritišći!' : 'Otima se, ne diraj!') : '';
      return { naziv: '🎣', veliko: naslov, malo: r.poruka || uputa || `u knjizi ${RIBE.filter((x) => this.ribe[x.id]).length}/${RIBE.length} · makni se za kraj`, borba: B, boja: r.faza === 'grize' ? 0xffc83d : B ? (B.vuci ? 0x5fe08a : 0xff7a6a) : null };
    }
    return { ...osnovno, veliko: `${r.v}` };
  }

  crtajHud() {
    const p = this.prikaz();
    const el = this.hud;
    if (!p) {
      if (this.hudTxt !== '') {
        this.hudTxt = '';
        el.classList.add('hidden');
      }
      return;
    }
    // oblik se crta samo kad se promijeni; trake (vrijeme, povlačenje) pomiču se posebno
    const sig = JSON.stringify([p.naziv, p.veliko, p.malo, p.zv, p.boja, p.dodatak, p.traka != null, !!p.borba]);
    if (sig !== this.hudTxt) {
      this.hudTxt = sig;
      const boja = p.boja != null ? ` style="color:#${p.boja.toString(16).padStart(6, '0')}"` : '';
      el.innerHTML = `<div class="zhRed"><b>${p.naziv}</b>${p.veliko ? `<strong${boja}>${p.veliko}</strong>` : ''}${p.zv != null ? `<i>${ZV(p.zv)}</i>` : ''}</div>
        ${p.borba ? '<div class="zhTraka zhUlov"><s></s></div>' : ''}
        ${p.traka != null ? '<div class="zhTraka"><s></s></div>' : ''}
        ${p.malo || p.dodatak ? `<small>${[p.dodatak, p.malo].filter(Boolean).join(' · ')}</small>` : ''}`;
      el.classList.remove('hidden');
    }
    if (p.traka != null) {
      const s = el.querySelector?.('.zhTraka s');
      if (s) s.style.width = `${Math.round(p.traka * 100)}%`;
    }
    if (p.borba) {
      const s = el.querySelector?.('.zhUlov s');
      if (s) s.style.width = `${Math.max(0, Math.min(1, p.borba.p)) * 100}%`;
    }
  }

  cilj() {
    const r = this.run;
    if (!r) return null;
    if (r.id === 'disk' && r.disk) return { x: r.disk.x, z: r.disk.z };
    if (r.id === 'nogomet') return { x: r.lopta.x, z: r.lopta.z };
    if (r.id === 'berba' && r.kos.length >= r.def.kosara) return r.def.kaca;
    return null;
  }
  trackerItem() {
    const r = this.run;
    if (!r) return null;
    const def = r.def;
    return { title: `🎮 ${def.icon} ${def.name}`, step: keyText(def.kratko), progress: def.vrijeme ? Math.min(1, r.t / def.vrijeme) : r.id === 'disk' ? Math.max(0, r.i) / def.bacanja : r.id === 'rukavice' ? r.nadeni.size / 12 : r.v / def.prag[2] };
  }
  minimapDots() {
    const t = this.cilj();
    return t ? [{ x: t.x, z: t.z, kind: 'lost' }] : [];
  }
  onRegion() {
    if (this.run && this.run.def.region !== this.game.region) this.stop(null);
    this.opet = null;
  }
  dispose() {
    this.ocisti();
    this.hud.remove?.();
  }
}
