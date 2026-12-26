// Dolina skloništa u igri: psi u dvorištima, briga o njima, loptica, šetnja, oglasne ploče,
// info točka i kodovi (udomljenje, donacija). Podaci dolaze s Workera (/api/sklonista).
//
// Igra sama ne prima novac i ne posreduje u udomljavanju: donacija je kupnja u trgovini koju je
// odabralo sklonište, a udomljenje dogovaraju odrasli izravno sa skloništem.
import * as THREE from 'three';
import { createDog, createBeacon } from './models.js';
import { mojPasDef } from './mojpas.js';
import { spojiPsa, oslobodi } from './spoji.js';
import { Druzenje, Njegovatelj } from './sklonista-zivot.js';
import { RESURSI } from './gradnja-podaci.js';
import { kapacitetTorbe, ukupno } from './gradnja-logika.js';
import {
  OGLEDNO, STATUSI, NARAVI, VELICINE, SLAZE, BRIGA, OMILJENO, PAKETI, PARTNERI_VRSTE, bonovi, KOD_RE, SVJEZE_DANA,
  cistiKod, danas, dobPsa, naravPsa, popraviStanje, raspored, srca, svjeze, uDvoristu, upisiBrigu, zaPrikaz,
} from './sklonista-podaci.js';
import { PARCELE, PSI_MJESTA, PLOCA, POMOC, SK_INFO, SK_POVRATAK_BROD, naParceli, parcelaAt, smjer } from './sklonista-sadrzaj.js';
import { Pratnja, Povodac, NJUSI_S, SLOBODNO_M, putKuci, rute, slobodanPut } from './setnja.js';
import { LOKALNO, jednina, spolPsa } from './jezik.js';

const PSI_CRTAJ = { mob: 14, pc: 26 }; // najviše 3D pasa odjednom
const BLIZU = 66; // m od dvorišta: psi se tek tada crtaju
const DOHVAT = 2.7;
const INFO_M = 5; // od koje udaljenosti se vidi kartica s podacima psa
const OSVJEZI_MS = 3 * 60 * 1000;
const LOPTA_BROJ = 4;
const HRABRI_S = 4;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dan = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const datum = (ms) => new Date(ms).toLocaleDateString(LOKALNO);
const slucajno = (a, b) => a + Math.random() * (b - a);
function kut(a, b, t) {
  let d = (b - a + Math.PI) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  return a + (d - Math.PI) * Math.min(1, t);
}
const rasa = (p) => (p.nep?.includes('pasmina') ? `izgleda kao ${p.pasmina}` : p.pasmina);
const hrN = (n, a, b, c) => (jednina(n) ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c);

// ------------------------------------------------------------------ jedan pas u dvorištu
class Stanar {
  constructor(sk, pas, skloniste, parcela, mjesto) {
    this.sk = sk;
    this.pas = pas;
    this.skloniste = skloniste;
    this.parcela = parcela;
    this.dom = naParceli(parcela, ...PSI_MJESTA[mjesto]);
    const def = mojPasDef(pas.izgled);
    this.mesh = createDog(def, { name: pas.ime, accent: skloniste.boja });
    spojiPsa(this.mesh);
    this.rast = 0;
    this.zadatak = null; // što mu je zadala igra s drugim psom ili njegovatelj
    sk.g.scene.add(this.mesh);
    this.mesh.position.set(this.dom.x, 0, this.dom.z);
    this.ry = smjer(parcela);
    this.nacin = 'dom'; // dom | prati | igra
    this.cilj = null;
    this.ceka = slucajno(1, 6);
    this.poza = Math.random() < 0.5 ? 'sit' : 'lie';
    this.pratnja = null; // samo dok je u šetnji
    this.vodi = null; // drugi igrač koji ga šeće: { id, x, z, v }
    this.skok = 0;
    this.bojiSe = 0;
  }

  get x() {
    return this.mesh.position.x;
  }
  get z() {
    return this.mesh.position.z;
  }
  makni() {
    this.zadatak = null;
    this.povodac?.dispose();
    oslobodi(this.mesh);
    this.sk.g.scene.remove(this.mesh);
  }

  korak(dt, tx, tz, brzina, slobodno = false) {
    const m = this.mesh.position;
    const dx = tx - m.x;
    const dz = tz - m.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.12) return false;
    const s = Math.min(d, brzina * dt);
    const nx = m.x + (dx / d) * s;
    const nz = m.z + (dz / d) * s;
    const w = this.sk.g.world;
    if (!slobodno && w.isBlocked(nx, nz, 0.35, 0)) {
      this.cilj = null;
      return false;
    }
    m.x = nx;
    m.z = nz;
    this.ry = kut(this.ry, Math.atan2(dx, dz), dt * 9);
    return true;
  }

  update(dt) {
    const g = this.sk.g;
    const m = this.mesh.position;
    if (this.rast < 1) this.mesh.scale.setScalar((this.rast = Math.min(1, this.rast + dt * 2.5)));
    this.zapeo = false;
    const dIgr = Math.hypot(g.pos.x - m.x, g.pos.z - m.z);
    let hoda = false;
    let trci = false;
    let poza = null;
    let rep = 1;
    let dize = 0;
    let pliva = false;
    if (this.nacin === 'prati') {
      const igr = this.vodi || { x: g.pos.x, z: g.pos.z, v: Math.hypot(g.vel.x, g.vel.z) };
      const k = this.pratnja.update(dt, m, igr);
      if (k.stvoren) this.rast = 0;
      hoda = k.hoda;
      trci = hoda && k.v > 5.5;
      dize = k.y;
      pliva = !!g.world.isWater?.(m.x, m.z);
      if (hoda) this.ry = kut(this.ry, k.smjer, dt * 11);
      else {
        this.ry = kut(this.ry, Math.atan2(igr.x - m.x, igr.z - m.z), dt * 4);
        if (this.njuska) poza = 'jede';
      }
      rep = 1.8;
    } else if (this.nacin === 'igra') {
      this.ry = kut(this.ry, Math.atan2(g.pos.x - m.x, g.pos.z - m.z), dt * 6);
      poza = 'sit';
      rep = 2;
    } else {
      const brzIgrac = Math.hypot(g.vel.x, g.vel.z) > 5.2;
      const p = this.sk.st.psi[this.pas.id]?.p || 0;
      if (this.pas.narav === 'sramezljiv' && p < 40 && dIgr < 5.5 && brzIgrac && this.bojiSe <= 0) this.prestrasi();
      if (this.bojiSe > 0) {
        this.bojiSe -= dt;
        rep = 0.2;
        if (this.cilj) {
          hoda = this.korak(dt, this.cilj.x, this.cilj.z, 4.6);
          trci = hoda;
          if (!hoda) this.cilj = null;
        }
        if (!hoda) poza = 'lie';
      } else if (this.zadatak && dIgr > (this.zadatak.put ? 4.2 : this.zadatak.slobodno ? 1.6 : 2.9)) {
        const z = this.zadatak;
        const d = Math.hypot(z.x - m.x, z.z - m.z);
        if (d > (z.stani || 0.3)) {
          hoda = this.korak(dt, z.x, z.z, z.v, z.slobodno);
          this.zapeo = !hoda;
          trci = hoda && z.v > 4.2;
        } else if (z.put) {
          // na putu kući: sljedeća točka, pa opet svoj život u dvorištu
          if (z.put.length) Object.assign(z, z.put.shift());
          else this.zadatak = null;
        } else {
          poza = z.poza || null;
          if (z.gledaj) this.ry = kut(this.ry, Math.atan2(z.gledaj.x - m.x, z.gledaj.z - m.z), dt * 6);
        }
        rep = 1.7;
      } else if (dIgr < 4.2) {
        // tko šeće s njegovateljem ili ide kući samo zastane, inače bi ostao sam na aleji
        if (!this.zadatak?.slobodno) this.zadatak = null;
        // netko je došao: pogledaj ga i maši repom
        this.cilj = null;
        this.ry = kut(this.ry, Math.atan2(g.pos.x - m.x, g.pos.z - m.z), dt * 5);
        poza = this.pas.narav === 'miran' || this.pas.narav === 'sramezljiv' ? 'sit' : null;
        rep = 1 + srca(p) * 0.25;
      } else if (this.cilj) {
        hoda = this.korak(dt, this.cilj.x, this.cilj.z, this.pas.narav === 'energican' ? 3.4 : 1.7);
        trci = hoda && this.pas.narav === 'energican';
        if (!hoda) {
          this.cilj = null;
          this.ceka = slucajno(4, 11);
          this.poza = this.pas.narav === 'energican' ? 'sit' : Math.random() < 0.5 ? 'sit' : 'lie';
        }
      } else {
        this.ceka -= dt;
        poza = this.poza;
        if (this.ceka <= 0 && !this.kuci()) {
          const a = slucajno(0, Math.PI * 2);
          const r = slucajno(0.5, 2.3);
          this.cilj = { x: this.dom.x + Math.sin(a) * r, z: this.dom.z + Math.cos(a) * r };
        }
      }
    }
    if (this.skok > 0) this.skok = Math.max(0, this.skok - dt * 1.8);
    m.y = pliva ? -0.45 * (this.mesh.userData.size || 1) : dize + Math.abs(Math.sin(this.skok * Math.PI * 2)) * 0.35;
    this.mesh.rotation.y = this.ry;
    this.mesh.userData.update(dt, { moving: hoda, running: trci, pose: hoda ? null : poza, wag: rep, swimming: pliva, airborne: dize > 0.05 });
  }

  /** Pas koji je daleko od svog mjesta krene onamo svojim nogama: s aleje kroz vrata, u dvorištu oko prepreka. */
  kuci() {
    const m = this.mesh.position;
    if (Math.hypot(m.x - this.dom.x, m.z - this.dom.z) < 4) return false;
    let put = putKuci(this.parcela, m, this.dom);
    if (!put && parcelaAt(m.x, m.z) === this.parcela && !slobodanPut(this.sk.world, m, this.dom)) put = [{ x: this.dom.x, z: this.parcela.z + 1 }, { ...this.dom }];
    if (!put) return false;
    this.zadatak = { ...put.shift(), put, v: 3.2, stani: 0.4, slobodno: true };
    return true;
  }

  prestrasi() {
    const g = this.sk.g;
    this.bojiSe = 2.6;
    const dx = this.dom.x - g.pos.x;
    const dz = this.dom.z - g.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    this.cilj = { x: this.dom.x + (dx / d) * 2.2, z: this.dom.z + (dz / d) * 2.2 };
    this.sk.savjetPolako(this);
  }
}

// ------------------------------------------------------------------ sustav
export class Sklonista {
  constructor(game) {
    this.g = game;
    this.st = game.progress.sklonista = popraviStanje(game.progress.sklonista);
    this.base = String(game.net.racun?.base ?? game.cloudBase ?? '').replace(/\/$/, '');
    this.stvarna = [];
    this.lista = [OGLEDNO];
    this.partneri = [];
    this.ucitano = 0;
    this.greska = false;
    this.stanari = new Map();
    this.pozvani = [];
    this.run = null;
    this.njeg = new Map();
    this.druzenja = [];
    this.druziSe = 1;
    this.timer = 0;
    this.fx = [];
    this.polakoU = -99;
    this.usta = new THREE.Vector3();
    this.vrat = new THREE.Vector3();
    this.povodac = new Povodac(game.scene);
    this.tudje = new Map(); // igrač → { p: pas kojeg šeće, d: dvorište, n: njuška }
    const on = (t, f) => {
      game.net?.on?.(t, f);
      game.netHandlers?.push([t, f]);
    };
    on('obj', (m) => m.region === 'sklonista' && this.primiSetnju(m.id, m.s));
    on('objs', (m) => {
      if (m.region !== 'sklonista' || !Array.isArray(m.list)) return;
      this.tudje.clear();
      for (const [id, s] of m.list) this.primiSetnju(id, s);
    });
    this.modal = document.getElementById('sklonistaModal');
    this.body = document.getElementById('sklonistaBody');
    this.naslov = document.getElementById('sklonistaNaslov');
    this.onClick = (e) => {
      const b = e.target.closest('[data-sk]');
      if (b && !b.disabled) this.klik(b.dataset.sk, b.dataset);
    };
    this.body?.addEventListener('click', this.onClick);
    document.getElementById('skInfo')?.addEventListener('click', this.onClick);
    this.svjetiljka = createBeacon(0xffb03a);
    this.svjetiljka.visible = false;
    game.scene.add(this.svjetiljka);
    this.lopta = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshLambertMaterial({ color: 0xd8f23a, emissive: 0x3a4400 }));
    this.lopta.castShadow = true;
    this.lopta.visible = false;
    game.scene.add(this.lopta);
    this.primijeni();
  }

  get uDolini() {
    return this.g.region === 'sklonista';
  }
  get world() {
    return this.g.worlds.sklonista;
  }

  dispose() {
    this.body?.removeEventListener('click', this.onClick);
    document.getElementById('skInfo')?.removeEventListener('click', this.onClick);
    this.makniStanare();
    this.povodac.dispose();
    this.g.ui.closeModal('sklonistaModal');
  }
  makniStanare() {
    this.druzenja = [];
    for (const n of this.njeg.values()) n.makni();
    this.njeg.clear();
    this.info(null);
    this.tudje.clear();
    for (const s of this.stanari.values()) s.makni();
    this.stanari.clear();
  }

  onRegion(prev, region) {
    this.prekini(true); // otišao je iz doline usred brige
    if (region !== 'sklonista') {
      this.makniStanare();
      return;
    }
    this.g.setFlag('visitedSklonista');
    this.g.unlock('sk_dosao');
    this.ucitaj();
    this.timer = 0;
  }

  // ------------------------------------------------------------ podaci
  async ucitaj(silom = false) {
    if (this.ucitava || (!silom && Date.now() - this.ucitano < OSVJEZI_MS)) return;
    this.ucitava = true;
    try {
      const r = await fetch(this.base + '/api/sklonista', { cache: 'no-cache' });
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json();
      if (!Array.isArray(j.sklonista)) throw new Error('oblik');
      this.stvarna = j.sklonista.filter((s) => s && s.id && Array.isArray(s.psi));
      this.partneri = Array.isArray(j.partneri) ? j.partneri : [];
      this.greska = false;
    } catch {
      this.greska = true; // bez interneta ostaje zadnji popis (ili ogledno sklonište)
    }
    this.ucitano = Date.now();
    this.ucitava = false;
    if (this.g.disposed) return;
    this.primijeni();
    this.nasliDom();
  }

  primijeni() {
    if (!this.world) return;
    this.lista = zaPrikaz(this.stvarna);
    this.mjesta = raspored(this.lista, this.st.gost);
    let novo = false;
    this.mjesta.forEach((s, i) => (novo = this.world.postavi(i, s) || novo));
    // pas koji više nije u popisu (ili je promijenjen) nestaje, ostali ostaju gdje jesu
    for (const [id, a] of this.stanari) {
      if (this.run?.a === a) continue;
      const s = this.mjesta[a.parcela.i];
      const p = s?.psi.find((x) => x.id === id && x.status !== 'udomljen');
      if (!p || JSON.stringify(p.izgled) !== JSON.stringify(a.pas.izgled)) {
        a.makni();
        this.stanari.delete(id);
      } else {
        a.pas = p;
        a.skloniste = s;
      }
    }
    // ako je nova kuća nikla na psu, izguraj ga van
    if (novo && this.uDolini) {
      const [x, z] = this.world.depenetrate(this.g.pos.x, this.g.pos.z, 0.42, this.g.pos.y);
      this.g.pos.x = x;
      this.g.pos.z = z;
    }
  }

  // prijatelj kojeg je igrač pazio našao je dom: lijepa vijest, jednom
  nasliDom() {
    for (const s of this.stvarna) for (const n of s.nasli || []) {
      const p = this.st.psi[n.id];
      if (!p || p.dom) continue;
      p.dom = 1;
      this.g.ui.toast({ icon: '❤️', title: `${n.ime}: ima dom!`, text: `Tvoj prijatelj iz skloništa ${s.ime} je stvarno udomljen. Hvala ti što si mu {pravio|pravila} društvo.`, kind: 'quest', ms: 10000 });
      this.g.audio.achievement();
      this.g.saveSoon();
    }
  }

  nadji(id) {
    for (const s of this.lista) {
      const p = s.psi.find((x) => x.id === id);
      if (p) return { s, p };
    }
    return null;
  }

  // koji se psi sada crtaju: najbliža dvorišta prva
  osvjeziStanare() {
    const g = this.g;
    const d = dan();
    const prijatelji = Object.entries(this.st.psi).filter(([, v]) => v.p >= 20).map(([id]) => id);
    const treba = new Map();
    const max = g.isTouch() ? PSI_CRTAJ.mob : PSI_CRTAJ.pc;
    const blizu = PARCELE.map((p) => ({ p, d: Math.hypot(p.x - g.pos.x, p.z - g.pos.z) })).filter((x) => x.d < BLIZU && this.mjesta[x.p.i]).sort((a, b) => a.d - b.d);
    if (this.run) treba.set(this.run.a.pas.id, null);
    // psi koje šeću drugi igrači: vide se dok je njihov šetač u blizini
    for (const [tko, o] of this.tudje) {
      const r = g.remotes?.get(tko);
      if (!r || r.region !== g.region || this.run?.a.pas.id === o.p) continue;
      if (Math.hypot(r.mesh.position.x - g.pos.x, r.mesh.position.z - g.pos.z) > BLIZU) continue;
      const s = this.mjesta[o.d];
      const pas = s?.psi.find((x) => x.id === o.p);
      if (pas) treba.set(o.p, { pas, s, p: PARCELE[o.d], mj: this.stanari.get(o.p)?.mjesto ?? PSI_MJESTA.length - 1 });
    }
    const kand = [];
    for (const { p } of blizu) {
      const s = this.mjesta[p.i];
      const tu = uDvoristu(s.psi, { pozvani: this.pozvani, prijatelji, dan: d });
      const zauzeta = new Set(tu.map((x) => this.stanari.get(x.id)?.mjesto).filter((x) => x != null));
      let k = 0;
      for (const pas of tu) {
        const ima = this.stanari.get(pas.id);
        while (!ima && zauzeta.has(k)) k++;
        const mj = ima ? ima.mjesto : k++;
        if (mj >= PSI_MJESTA.length) continue;
        const q = naParceli(p, ...PSI_MJESTA[mj]);
        // tko je već tu ima prednost, da psi ne nestaju i ne niču na granici
        kand.push({ pas, s, p, mj, d: Math.hypot(q.x - g.pos.x, q.z - g.pos.z) - (ima ? 7 : 0) - (this.pozvani.includes(pas.id) ? 30 : 0) });
      }
    }
    kand.sort((a, b) => a.d - b.d);
    for (const c of kand) if (treba.size < max && !treba.has(c.pas.id)) treba.set(c.pas.id, c);
    // njegovatelji u dva najbliža dvorišta
    const nj = new Set(blizu.slice(0, 2).map((x) => x.p.i));
    for (const [i, n] of this.njeg) if (!nj.has(i) || n.skloniste.id !== this.mjesta[i]?.id) (n.makni(), this.njeg.delete(i));
    for (const i of nj) if (!this.njeg.has(i)) this.njeg.set(i, new Njegovatelj(this, PARCELE[i], this.mjesta[i]));
    for (const [id, a] of this.stanari) {
      if (treba.has(id)) continue;
      a.makni();
      this.stanari.delete(id);
    }
    for (const [id, t] of treba) {
      if (!t || this.stanari.has(id)) continue;
      const a = new Stanar(this, t.pas, t.s, t.p, t.mj);
      a.mjesto = t.mj;
      this.stanari.set(id, a);
    }
  }

  // ------------------------------------------------------------ svaki kadar
  update(dt) {
    this.updateFx(dt);
    if (!this.uDolini) return;
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0.6;
      this.osvjeziStanare();
      if (Date.now() - this.ucitano > OSVJEZI_MS) this.ucitaj();
    }
    this.tudjeSetnje();
    for (const a of this.stanari.values()) a.update(dt);
    this.razmakni(dt);
    this.updateDruzenja(dt);
    for (const n of this.njeg.values()) n.update(dt);
    if (this.run) this.updateRun(dt);
    let naj = null;
    let nd = INFO_M;
    for (const a of this.stanari.values()) {
      const d = Math.hypot(a.x - this.g.pos.x, a.z - this.g.pos.z);
      if (d < nd) [naj, nd] = [a, d];
    }
    this.info(this.run ? (this.run.vrsta === 'setnja' ? this.run.a : null) : naj);
  }

  // ------------------------------------------------------------ šetnje drugih igrača
  // Šalje se samo tko koga šeće i njuška li pas; kako pas hoda svaki uređaj računa sam, istim pravilima.
  javiSetnju() {
    const r = this.run?.vrsta === 'setnja' ? this.run : null;
    const s = r ? { p: r.a.pas.id, d: r.a.parcela.i, n: r.a.njuska ? 1 : 0 } : null;
    this.g.net?.send?.({ t: 'obj', region: 'sklonista', id: `sks_${this.g.selfId}`.slice(0, 40), s });
  }

  /** Veza se vratila: popis tuđih šetnji stiže ponovno, a moju server možda više nema. */
  povratak() {
    this.tudje.clear();
    if (this.run?.vrsta === 'setnja') this.javiSetnju();
  }

  primiSetnju(id, s) {
    const tko = /^sks_(.+)$/.exec(id)?.[1];
    if (!tko || tko === this.g.selfId) return;
    if (s && typeof s.p === 'string' && PARCELE[s.d]) this.tudje.set(tko, { p: s.p, d: s.d, n: !!s.n });
    else this.tudje.delete(tko);
    this.timer = 0;
  }

  /** Igrač koji upravo šeće ovog psa, ili null. */
  tkoSece(id) {
    for (const [tko, o] of this.tudje) if (o.p === id) {
      const r = this.g.remotes?.get(tko);
      if (r?.region === this.g.region) return r;
    }
    return null;
  }

  tudjeSetnje() {
    const { g } = this;
    for (const tko of this.tudje.keys()) if (!g.remotes?.has(tko)) this.tudje.delete(tko);
    for (const a of this.stanari.values()) {
      const r = this.run?.a === a ? null : this.tkoSece(a.pas.id);
      if (!r) {
        if (a.vodi) this.pustiPsa(a);
        continue;
      }
      const P = r.mesh.position;
      if (a.vodi?.id !== r.id) {
        a.vodi = { id: r.id, x: P.x, z: P.z, v: 0 };
        a.nacin = 'prati';
        a.pratnja = new Pratnja(this.world);
        a.povodac ||= new Povodac(g.scene);
        a.zadatak = null;
        a.bojiSe = 0;
      }
      const q = a.vodi;
      const sad = g.time;
      const dt = sad - (q.t ?? sad);
      if (dt > 0) q.v += (Math.min(20, Math.hypot(P.x - q.x, P.z - q.z) / dt) - q.v) * Math.min(1, dt * 8);
      Object.assign(q, { x: P.x, z: P.z, t: sad });
      a.njuska = this.tudje.get(r.id).n;
      this.crtajPovodac(a.povodac, P, r.mesh.rotation.y, r.mesh.userData.size, a);
    }
  }

  /** Šetnja je gotova: pas ide kući sam, a ako je predaleko, dovede ga volonter. */
  pustiPsa(a) {
    a.vodi = null;
    a.nacin = 'dom';
    a.pratnja = null;
    a.njuska = false;
    a.zadatak = null;
    a.povodac?.sakrij();
    a.cilj = { ...a.dom };
    if (!a.kuci() && !parcelaBlizu(a.parcela, { x: a.x, z: a.z }, 0)) a.mesh.position.set(a.dom.x, 0, a.dom.z);
  }

  crtajPovodac(povodac, P, ry, s = 1, a) {
    const t = a.mesh.userData.size || 1;
    povodac.postavi(
      this.usta.set(P.x + Math.sin(ry) * 0.8 * s, P.y + 0.8 * s, P.z + Math.cos(ry) * 0.8 * s),
      this.vrat.set(a.x + Math.sin(a.ry) * 0.3 * t, a.mesh.position.y + 0.72 * t, a.z + Math.cos(a.ry) * 0.3 * t),
    );
  }

  /** Psi koji trenutno ništa ne rade i nisu uz igrača. */
  slobodniPsi(parcela) {
    const g = this.g.pos;
    return [...this.stanari.values()].filter((a) => a.parcela === parcela && a.nacin === 'dom' && !a.zadatak && a.bojiSe <= 0 && a.mjesto !== 5 && a.mjesto !== 9 && Math.hypot(a.x - g.x, a.z - g.z) > 4.5);
  }

  updateDruzenja(dt) {
    this.druzenja = this.druzenja.filter((d) => d.update(dt));
    this.druziSe -= dt;
    if (this.druziSe > 0) return;
    this.druziSe = 1.4;
    for (const i of this.njeg.keys()) {
      if (this.druzenja.filter((d) => d.a.parcela.i === i).length >= 4) continue;
      const l = this.slobodniPsi(PARCELE[i]);
      if (l.length < 2) continue;
      const a = l[Math.floor(Math.random() * l.length)];
      const b = l.filter((x) => x !== a).sort((x, y) => Math.hypot(x.x - a.x, x.z - a.z) - Math.hypot(y.x - a.x, y.z - a.z))[0];
      const tih = [a, b].some((x) => x.pas.narav === 'sramezljiv' || x.pas.narav === 'miran');
      const r = Math.random();
      this.druzenja.push(new Druzenje(this, a, b, tih ? (r < 0.35 ? 'drijem' : r < 0.7 ? 'njuskaj' : 'skaci') : r < 0.55 ? 'juri' : r < 0.85 ? 'skaci' : 'njuskaj'));
    }
  }

  // psi ne prolaze jedan kroz drugoga
  razmakni(dt) {
    const l = [...this.stanari.values()];
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const a = l[i].mesh.position;
      const b = l[j].mesh.position;
      const dx = a.x - b.x;
      const dz = a.z - b.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.75 || d < 0.001) continue;
      const k = ((0.75 - d) * Math.min(1, dt * 6)) / d / 2;
      if (!this.world.isBlocked(a.x + dx * k, a.z + dz * k, 0.35, 0)) (a.x += dx * k, a.z += dz * k);
      if (!this.world.isBlocked(b.x - dx * k, b.z - dz * k, 0.35, 0)) (b.x -= dx * k, b.z -= dz * k);
    }
  }

  // kartica uz psa kojem si prišao: tko je, u kojem je azilu i kako ga udomiti
  info(a) {
    const setnja = !!this.run;
    const setac = !setnja && a ? this.tkoSece(a.pas.id) : null;
    const id = a ? (setnja ? 'setnja:' : setac ? 'tudja:' : '') + a.pas.id : null;
    if (this.infoId === id) return;
    this.infoId = id;
    this.infoEl ??= document.getElementById('skInfo');
    const el = this.infoEl;
    if (!el) return;
    el.classList.toggle('hidden', !a);
    el.classList.toggle('uSetnji', setnja);
    document.body.classList.toggle('skKartica', !!a && !setnja); // na mobitelu je kartica na mjestu popisa zadataka
    if (!a) return;
    const { pas: p, skloniste: s } = a;
    if (setnja) {
      el.innerHTML = `${this.slika(p)}<div><b>${esc(p.ime)}</b><br>🦮 ${esc(this.run.ruta.ime)}<br>🏠 ${esc(s.ime)}</div>
        <button type="button" class="dlgBtn small" data-sk="zavrsi" aria-label="Završi šetnju">🏁<span> Završi šetnju</span></button>`;
      return;
    }
    const dodatak = (setac ? `<br>🦮 U šetnji: ${esc(setac.name)}` : '') + (s.ogledno ? '<br><i>izmišljen pas, za primjer</i>' : '');
    el.innerHTML = `${this.slika(p)}<div><b>${esc(p.ime)}</b> <span>${'❤️'.repeat(srca(this.st.psi[p.id]?.p))}</span><br>
      ${esc(rasa(p))}${p.nep?.includes('spol') ? '' : ` · ${esc(spolPsa(p.spol))}`}<br>${esc(dobPsa(p))}<br>🏠 ${esc(s.ime)}${dodatak}</div>
      <button type="button" class="dlgBtn small" data-sk="udomi" data-id="${esc(p.id)}" aria-label="Udomi: ${esc(p.ime)}">❤️<span> Udomi me</span></button>`;
  }

  updateRun(dt) {
    const r = this.run;
    const g = this.g;
    const a = r.a;
    const d = Math.hypot(a.x - g.pos.x, a.z - g.pos.z);
    r.t += dt;
    if (r.vrsta === 'hrabri') {
      const miran = d < 3.2 && Math.hypot(g.vel.x, g.vel.z) < 0.8;
      if (d > 7) return this.prekini(true);
      r.n = Math.max(0, r.n + (miran ? dt : -dt * 0.7));
      if (miran && Math.floor(r.n * 1.6) !== r.zadnje) {
        r.zadnje = Math.floor(r.n * 1.6);
        this.srce(a, 0.6);
      }
      if (r.n >= HRABRI_S) this.zavrsi();
    } else if (r.vrsta === 'setnja') {
      if (this.updateSetnja(dt, r, d)) return this.zavrsi();
    } else if (r.vrsta === 'lopta') this.updateLopta(dt, r, d);
    if (this.run === r && r.t - (r.trk || 0) > 0.3) {
      r.trk = r.t;
      g.updateTracker();
    }
  }

  /** Jedan kadar šetnje. Vraća true kad je gotova. */
  updateSetnja(dt, r, d) {
    const g = this.g;
    const { a } = r;
    const p = { x: g.pos.x, z: g.pos.z };
    const pomak = r.bio ? Math.hypot(p.x - r.bio.x, p.z - r.bio.z) : 0;
    r.bio = p;
    if (pomak < 2) r.m += pomak; // putovanje na drugi kraj nije šetnja
    this.crtajPovodac(this.povodac, g.pos, g.ry, g.dog.userData.size, a);
    if (!!a.njuska !== !!r.javioNjuh) {
      r.javioNjuh = a.njuska;
      this.javiSetnju();
    }
    // njuškanje kod stupa: pričekaj ga ili samo kreni dalje, pas ide s tobom
    if (r.njuska != null) {
      r.njuska += dt;
      const gotovo = r.njuska >= NJUSI_S;
      if (!gotovo && d < 4.5 && !r.zov) return false;
      if (gotovo) {
        r.nanjusio += 1;
        this.srce(a);
        this.srce(a);
        g.audio.pickup();
      }
      r.njuska = null;
      r.zov = false;
      a.njuska = false;
    }
    const slob = r.ruta.id === 'slobodna';
    const c = r.pts[r.i];
    this.svjetiljka.visible = !slob || r.m >= SLOBODNO_M;
    this.svjetiljka.position.set(c.x, 0, c.z);
    if (slob && !r.javljeno && r.m >= SLOBODNO_M) {
      r.javljeno = true;
      g.audio.pickup();
      g.ui.toast({ icon: '🦮', title: 'Lijepa šetnja!', text: `Kad želiš, vratite se u dvorište. ${a.pas.ime} ide s tobom.` });
    }
    const zadnja = r.i === r.pts.length - 1;
    if (!this.svjetiljka.visible || Math.hypot(c.x - p.x, c.z - p.z) >= 3.4 || (zadnja && d >= 7)) return false;
    if (r.ruta.njuh.includes(r.i)) {
      r.njuska = 0;
      a.njuska = true;
    }
    r.i += 1;
    g.audio.pickup();
    return r.i >= r.pts.length;
  }

  updateLopta(dt, r, d) {
    const g = this.g;
    const L = this.lopta;
    if (!parcelaBlizu(r.a.parcela, g.pos, 22)) return this.prekini(true);
    if (r.faza === 'leti') {
      r.let += dt / 0.8;
      const k = Math.min(1, r.let);
      L.position.set(r.od.x + (r.do.x - r.od.x) * k, 0.17 + Math.sin(k * Math.PI) * 3, r.od.z + (r.do.z - r.od.z) * k);
      if (k >= 1) r.faza = 'lezi';
    } else if (r.faza === 'lezi') {
      L.position.y = 0.17;
      if (Math.hypot(L.position.x - g.pos.x, L.position.z - g.pos.z) < 1.4) {
        r.faza = 'nosi';
        g.audio.pickup();
      }
    } else {
      // u ustima igračevog psa
      const s = g.dog.userData.size || 1;
      L.position.set(g.pos.x + Math.sin(g.ry) * 0.85 * s, g.pos.y + 0.86 * s, g.pos.z + Math.cos(g.ry) * 0.85 * s);
      if (d < 2.4) {
        r.n += 1;
        r.a.skok = 1;
        this.srce(r.a);
        g.audio.success();
        if (r.n >= LOPTA_BROJ) return this.zavrsi();
        this.baci(r);
      }
    }
    return undefined;
  }

  baci(r) {
    const w = this.world;
    let t = null;
    for (let i = 0; i < 40 && !t; i++) {
      const q = naParceli(r.a.parcela, slucajno(4, 25), slucajno(-11, 12));
      if (Math.hypot(q.x - r.a.x, q.z - r.a.z) > 7 && !w.isBlocked(q.x, q.z, 0.8, 0)) t = q;
    }
    r.od = { x: r.a.x, z: r.a.z };
    r.do = t || naParceli(r.a.parcela, 5, 0);
    r.let = 0;
    r.faza = 'leti';
    this.lopta.visible = true;
  }

  // ------------------------------------------------------------ briga
  pokreni(vrsta, id, ruta = 'aleja') {
    const g = this.g;
    const a = this.stanari.get(id);
    if (!a || this.run) return;
    const ime = a.pas.ime;
    const setac = this.tkoSece(id);
    if (setac) {
      g.ui.toast({ icon: '🦮', title: `${ime} je u šetnji`, text: `Šeće ga ${setac.name}. Pridruži im se ili odaberi drugog psa.` });
      return;
    }
    // prošetati se smije koliko god puta, ali nagrada je jednom dnevno
    if (vrsta !== 'setnja' && danas(this.st, id, vrsta, dan())) {
      g.ui.toast({ icon: BRIGA[vrsta].icon, title: BRIGA[vrsta].gotovo, text: `Sutra opet! ${ime} će te čekati.` });
      return;
    }
    const cijena = BRIGA[vrsta].cijena;
    if (cijena && (g.progress.bones || 0) < cijena) {
      g.ui.toast({ icon: '🦴', title: 'Nemaš dovoljno kostiju', text: `Obrok stoji ${cijena} 🦴. Kosti nađeš posvuda po Brodu.` });
      return;
    }
    if (Math.hypot(a.x - g.pos.x, a.z - g.pos.z) > 8) {
      g.ui.toast({ icon: '🐾', title: 'Predaleko si', text: `Priđi psu ${ime} u dvorištu.` });
      return;
    }
    this.run = { vrsta, a, t: 0, n: 0, i: 0 };
    if (vrsta === 'hrana' || vrsta === 'voda') {
      g.progress.bones -= cijena;
      this.zavrsi();
      return;
    }
    if (vrsta === 'hrabri') {
      a.nacin = 'igra';
      g.ui.toast({ icon: '💛', title: `Ostani uz psa ${ime}`, text: 'Stani blizu i budi {miran|mirna} nekoliko sekundi. Mirno društvo znači više od riječi.' });
    } else if (vrsta === 'setnja') {
      a.nacin = 'prati';
      a.pratnja = new Pratnja(this.world);
      a.zadatak = null;
      a.bojiSe = 0;
      const R = rute(a.parcela).find((x) => x.id === ruta);
      Object.assign(this.run, { ruta: R, pts: R.pts, m: 0, njuska: null, nanjusio: 0 });
      this.javiSetnju();
      g.ui.toast({ icon: '🦮', title: `Idemo u šetnju, ${ime}!`, text: ruta === 'slobodna' ? 'Idi kamo želiš po dolini, pas ide uz tebe.' : 'Prati svijetle stupove, pas ide uz tebe. Kad zastane i njuška, pričekaj ga.' });
    } else {
      a.nacin = 'igra';
      this.baci(this.run);
      g.ui.toast({ icon: '🎾', title: 'Donesi lopticu!', text: `Pokupi lopticu i donesi je psu ${ime}. Četiri puta!` });
    }
    g.updateTracker();
  }

  kraj() {
    const r = this.run;
    this.run = null;
    this.svjetiljka.visible = false;
    this.lopta.visible = false;
    if (!r) return;
    this.povodac.sakrij();
    this.pustiPsa(r.a);
    if (r.vrsta === 'setnja') this.javiSetnju();
    this.g.updateTracker();
  }

  prekini(javi) {
    if (!this.run) return;
    const { a, vrsta } = this.run;
    this.kraj();
    if (javi) this.g.ui.toast({ icon: BRIGA[vrsta].icon, title: 'Prekinuto', text: `${a.pas.ime} te čeka u dvorištu kad budeš {htio|htjela} opet.` });
  }

  zavrsi() {
    const g = this.g;
    const { vrsta, a, m, nanjusio } = this.run;
    const b = BRIGA[vrsta];
    const r = upisiBrigu(this.st, a.pas, vrsta, dan());
    this.kraj();
    a.skok = 1;
    for (let i = 0; i < 4; i++) this.srce(a, 0.9);
    g.progress.bones = (g.progress.bones || 0) + r.bones;
    if (r.xp) g.addXp(r.xp);
    g.dailyEvent?.('skloniste');
    const setali = vrsta !== 'setnja' ? '' : `Prošetali ste ${Math.round(m)} m${nanjusio ? `, njuškali ${nanjusio}×` : ''}. `;
    const dob = [r.xp ? `+${r.xp} XP` : '', r.bones ? `+${r.bones} 🦴` : ''].filter(Boolean).join(', ');
    g.ui.toast({ icon: b.icon, title: `${a.pas.ime}: ${'❤️'.repeat(srca(r.p)) || 'upoznajete se'}`, text: `${setali}Povjerenje ${r.p}/100${r.prvi && OMILJENO[a.pas.narav] === vrsta ? (a.pas.nep ? ' · dodatni bodovi!' : ' · ovo najviše voli!') : ''}${dob ? ` · ${dob}` : ''}`, kind: 'quest' });
    if (r.srce) {
      g.audio.success();
      g.setFlag('sk_srce');
      if (r.srce >= 5) g.unlock('sk_srce5');
      if (Object.values(this.st.psi).filter((p) => p.p >= 20).length >= 5) g.unlock('sk_pet');
    } else g.audio.pickup();
    if (r.prvi && vrsta !== 'voda') this.nagradaRes(vrsta === 'setnja' || vrsta === 'lopta' ? 3 : 1);
    const zast = { hrana: 'sk_nahranio', hrabri: 'sk_ohrabrio', setnja: 'sk_setao', lopta: 'sk_loptao' }[vrsta];
    if (zast) g.setFlag(zast);
    if (r.prvi) this.javiSklonistu(a);
    g.updateHud(true);
    g.updateTracker();
    g.saveSoon();
  }

  // zahvalan pas iskopa nešto korisno za gradnju u Divljini
  nagradaRes(n) {
    const dv = this.g.gradnja?.st;
    if (!dv?.res) return '';
    const mjesta = Math.min(n, kapacitetTorbe(dv) - ukupno(dv.res));
    if (mjesta <= 0) return '';
    const id = ['grancica', 'travka', 'kamencic'][Math.floor(Math.random() * 3)];
    dv.res[id] = (dv.res[id] || 0) + mjesta;
    const t = `${RESURSI[id].icon} +${mjesta} ${RESURSI[id].name}`;
    this.g.ui.toast({ icon: RESURSI[id].icon, title: 'Našli ste nešto!', text: `${t} za gradnju u Divljini.` });
    return t;
  }

  razgovor(n) {
    const g = this.g;
    const d = dan();
    const zatvori = () => g.ui.closeDialogue();
    const s = this.lista.find((x) => x.id === n.skloniste.id) || n.skloniste;
    const br = s.psi.filter((p) => p.status !== 'udomljen').length;
    g.ui.openDialogue({
      npc: { name: n.ime, role: `njegovatelj u igri · ${s.ime}`, emoji: '🧑‍🌾' },
      questTag: 'PSEĆI HOTEL',
      lines: [`Bok! U ovom hotelu ${hrN(br, 'živi', 'žive', 'živi')} ${br} ${hrN(br, 'pas', 'psa', 'pasa')} i svatko od njih traži svoj dom.`, 'Cijeli dan ih hranimo, četkamo, šetamo i igramo se. Pomozi nam kad god želiš!'],
      options: [
        ...(this.st.dar !== d ? [{ label: 'Poklon dana 🎁', primary: true, action: () => {
          zatvori();
          if (!g.addTreat(['kolacic', 'medenjak', 'suseno'][Math.floor(Math.random() * 3)], 1)) return;
          this.st.dar = d;
          g.progress.bones = (g.progress.bones || 0) + 15;
          this.nagradaRes(3);
          g.updateHud(true);
          g.saveSoon();
        } }] : []),
        { label: 'Pokaži mi pse 🐾', action: () => { zatvori(); this.otvoriSkloniste(s.id); } },
        { label: 'Kako pomoći 💝', action: () => { zatvori(); this.otvoriPomoc(s.id); } },
        { label: 'Bok!', action: zatvori },
      ],
    });
  }

  // sklonište vidi koliko je djece i odraslih pazilo njihovog psa (samo broj, bez imena)
  javiSklonistu(a) {
    if (a.skloniste.ogledno || this.g.progress.dev) return;
    const rac = this.g.net.racun;
    if (rac?.signedIn) rac.api('/api/sklonista/briga', { pas: a.pas.id }).catch(() => {});
  }

  savjetPolako(a) {
    if (this.g.time - this.polakoU < 14) return;
    this.polakoU = this.g.time;
    this.g.ui.toast({ icon: '🫣', title: `${a.pas.ime} se boji trčanja`, text: 'Pričekaj malo pa priđi polako, hodom.' });
  }

  onBark(x, z) {
    if (!this.uDolini) return;
    if (this.run?.njuska != null) this.run.zov = true; // zov prekida njuškanje
    for (const a of this.stanari.values()) {
      if (a.nacin !== 'dom' || Math.hypot(a.x - x, a.z - z) > 9) continue;
      if (a.pas.narav === 'sramezljiv' && (this.st.psi[a.pas.id]?.p || 0) < 40) a.prestrasi();
      else a.skok = 1;
    }
  }

  // ------------------------------------------------------------ srca koja lete
  srce(a, raspon = 0.4) {
    if (!this.srceMat) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d');
      x.fillStyle = '#ff5c7a';
      x.beginPath();
      x.moveTo(32, 56);
      x.bezierCurveTo(-8, 28, 10, 2, 32, 20);
      x.bezierCurveTo(54, 2, 72, 28, 32, 56);
      x.fill();
      this.srceMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
    }
    const s = new THREE.Sprite(this.srceMat);
    s.scale.setScalar(0.32);
    s.position.set(a.x + slucajno(-raspon, raspon), 1.1 + Math.random() * 0.4, a.z + slucajno(-raspon, raspon));
    this.g.scene.add(s);
    this.fx.push({ s, t: 0 });
  }
  updateFx(dt) {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      f.t += dt;
      f.s.position.y += dt * 0.9;
      f.s.scale.setScalar(0.32 * Math.max(0, 1 - f.t / 1.4));
      if (f.t > 1.4) {
        this.g.scene.remove(f.s);
        this.fx.splice(i, 1);
      }
    }
  }

  // ------------------------------------------------------------ tipka E, praćenje, karta
  interactions() {
    if (!this.uDolini || this.run) return null;
    const { x, z } = this.g.pos;
    const out = [];
    let naj = null;
    for (const a of this.stanari.values()) {
      const d = Math.hypot(a.x - x, a.z - z);
      if (d < DOHVAT && a.bojiSe <= 0 && (!naj || d < naj.d)) naj = { a, d };
    }
    if (naj) out.push({ d: naj.d, prompt: `upoznaj · ${esc(naj.a.pas.ime)}`, run: () => this.otvoriPsa(naj.a.pas.id) });
    const dodaj = (q, prompt, run, r = DOHVAT) => {
      const d = Math.hypot(q.x - x, q.z - z);
      if (d < r) out.push({ d, prompt, run });
    };
    for (const n of this.njeg.values()) dodaj({ x: n.x, z: n.z }, `razgovaraj · ${n.ime} (${n.radi})`, () => this.razgovor(n), 2.4);
    dodaj(SK_INFO, 'info točka', () => this.otvoriInfo(), 3.4);
    for (const p of PARCELE) {
      if (Math.abs(p.z - z) > 20) continue;
      const s = this.mjesta[p.i];
      if (!s) dodaj(naParceli(p, PLOCA[0], 0), 'slobodno mjesto za sklonište', () => this.otvoriInfo('prijava'), 3.4);
      else {
        dodaj(naParceli(p, ...PLOCA), `oglasna ploča · ${esc(s.ime)}`, () => this.otvoriSkloniste(s.id));
        dodaj(naParceli(p, ...POMOC), `kako pomoći · ${esc(s.ime)}`, () => this.otvoriPomoc(s.id));
      }
    }
    return out;
  }

  trackerItem() {
    const r = this.run;
    if (!r) return null;
    const ime = r.a.pas.ime;
    if (r.vrsta === 'hrabri') return { title: `💛 Ohrabri: ${ime}`, step: 'Ostani blizu i miruj', progress: r.n / HRABRI_S };
    if (r.vrsta === 'setnja') {
      const title = `🦮 ${r.ruta.ime}: ${ime}`;
      if (r.njuska != null) return { title, step: `${ime} njuška. Pričekaj trenutak`, progress: Math.max(0, r.njuska / NJUSI_S) };
      const c = r.pts[Math.min(r.i, r.pts.length - 1)];
      const jos = Math.round(Math.hypot(c.x - this.g.pos.x, c.z - this.g.pos.z));
      if (r.ruta.id === 'slobodna') return r.m < SLOBODNO_M ? { title, step: `Prošetano ${Math.round(r.m)}/${SLOBODNO_M} m`, progress: r.m / SLOBODNO_M } : { title, step: `Vratite se u dvorište · ${jos} m`, progress: 1 };
      return { title, step: `Stup ${Math.min(r.i + 1, r.pts.length)}/${r.pts.length} · ${jos} m`, progress: r.i / r.pts.length };
    }
    return { title: `🎾 Loptica: ${ime}`, step: r.faza === 'nosi' ? `Donesi lopticu psu ${ime} (${r.n}/${LOPTA_BROJ})` : `Pokupi lopticu (${r.n}/${LOPTA_BROJ})`, progress: r.n / LOPTA_BROJ };
  }

  minimapPsi() {
    return this.uDolini ? [...this.stanari.values()].map((a) => ({ x: a.x, z: a.z, marker: null })) : [];
  }

  travelDialogue(npc) {
    if (!npc.sklonista) return false;
    const g = this.g;
    const u = npc.region === 'brod';
    const zatvori = () => g.ui.closeDialogue();
    g.ui.openDialogue({
      npc,
      questTag: 'DOLINA SKLONIŠTA',
      lines: u
        ? ['U Dolini skloništa svako dvorište je jedno sklonište. Psi u njemu čekaju svoj dom.', 'Možeš ih nahraniti, ohrabriti, prošetati i igrati se s njima. Ideš sa mnom?']
        : [npc.idle[Math.floor(Math.random() * npc.idle.length)], 'Trebaš popis skloništa ili prijevoz natrag u Brod?'],
      options: [
        ...(u
          ? [{ label: 'Vodi me psima 🏠', primary: true, action: () => { zatvori(); g.travelTo('sklonista', { x: 0, z: 152, ry: Math.PI, text: 'Kombi vozi u Dolinu skloništa…', icon: '🚐' }); } }]
          : [
              { label: 'Popis skloništa 📋', primary: true, action: () => { zatvori(); this.otvoriInfo(); } },
              { label: 'Natrag u Brod 🏙️', action: () => { zatvori(); g.travelTo('brod', { ...SK_POVRATAK_BROD, text: 'Natrag na Livadu u Brodu…', icon: '🚐' }); } },
            ]),
        { label: 'Kasnije', action: zatvori },
      ],
    });
    return true;
  }

  // ------------------------------------------------------------ prozori
  prikazi(naslov, html) {
    if (!this.body) return;
    this.naslov.textContent = naslov.replace(/^🏠 /, ''); // kućica je već u znaku ispred naslova
    this.body.innerHTML = html;
    this.body.scrollTop = 0;
    this.g.ui.showModal('sklonistaModal');
  }
  zatvori() {
    this.g.ui.closeModal('sklonistaModal');
  }

  slika(p, veliko = false) {
    const boje = p.izgled?.boje || {};
    const hex = (n) => '#' + (Number(n) >>> 0).toString(16).padStart(6, '0').slice(-6);
    if (p.slika) return `<img class="skFoto${veliko ? ' veliko' : ''}" src="${esc(this.base + p.slika)}" alt="${esc(p.ime)}" loading="lazy">`;
    return `<div class="skFoto bez${veliko ? ' veliko' : ''}" style="background:linear-gradient(135deg,${hex(boje.coat)},${hex(boje.light)})">🐕</div>`;
  }
  oznaka(s) {
    if (s.ogledno) return '<span class="skOzn izm">izmišljeno, za primjer</span>';
    if (s.izvor) {
      const u = new Date(s.izvor.u);
      return `<span class="skOzn ${Date.now() - s.izvor.u < 3 * 86400000 ? 'ok' : 'staro'}">popis s javne stranice skloništa, pročitan ${esc(u.toLocaleString(LOKALNO, { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }))}</span>`;
    }
    return svjeze(s.potvrdjeno)
      ? `<span class="skOzn ok">✔ stvarno stanje, potvrđeno ${datum(s.potvrdjeno)}</span>`
      : `<span class="skOzn staro">${s.potvrdjeno ? `sklonište nije potvrdilo stanje više od ${SVJEZE_DANA} dana` : 'sklonište još nije potvrdilo popis'}</span>`;
  }

  otvoriPsa(id) {
    const f = this.nadji(id);
    if (!f) return;
    const { s, p } = f;
    const g = this.g;
    g.setFlag('sk_upoznao');
    const x = this.st.psi[id];
    const n = x?.p || 0;
    const tu = this.stanari.has(id);
    const ne = (k) => p.nep?.includes(k); // izvor to ne navodi
    const zn = [
      `<span>🎂 ${esc(dobPsa(p))}</span>`,
      ne('velicina') ? '' : `<span>📏 ${esc(VELICINE[p.velicina] || '')}</span>`,
      ne('narav') ? '' : `<span>${NARAVI[p.narav]?.icon || ''} ${esc(naravPsa(p))}</span>`,
      p.cijepljen ? '<span>💉 cijepljen</span>' : '',
      p.cip ? '<span>📡 čipiran</span>' : '',
      p.kastriran ? '<span>✂️ kastriran</span>' : '',
      ...(p.nep ? [] : [`<span>👧 djeca: ${esc(SLAZE[p.slaze?.djeca] || '?')}</span>`, `<span>🐕 psi: ${esc(SLAZE[p.slaze?.psi] || '?')}</span>`, `<span>🐈 mačke: ${esc(SLAZE[p.slaze?.macke] || '?')}</span>`]),
    ].join('');
    const d = dan();
    const gumbi = Object.entries(BRIGA)
      .map(([k, b]) => {
        const got = danas(this.st, id, k, d);
        return `<button type="button" class="skBriga${got && k !== 'setnja' ? ' gotovo' : ''}${OMILJENO[p.narav] === k ? ' voli' : ''}" data-sk="briga" data-v="${k}" data-id="${esc(id)}"${(got && k !== 'setnja') || !tu ? ' disabled' : ''}>
          <i>${b.icon}</i><b>${b.ime}</b><small>${got ? '✓ danas' : b.cijena ? `${b.cijena} 🦴` : OMILJENO[p.narav] === k ? (p.nep ? 'dodatni bodovi' : 'najviše voli') : '&nbsp;'}</small></button>`;
      })
      .join('');
    const st = STATUSI[p.status] || STATUSI.dostupan;
    this.prikazi(`🐾 ${p.ime}`, `
      <div class="skPas">
        ${this.slika(p, true)}
        <div class="skPodaci">
          <div class="skIme"><b>${esc(p.ime)}</b> <small>${esc(rasa(p))}${ne('spol') ? '' : ` · ${esc(spolPsa(p.spol))}`}</small></div>
          <div class="skStatus">${st.icon} ${st.ime} · ${esc(s.ime)}</div>
          <div class="skSrca" title="Povjerenje ${n}/100">${'❤️'.repeat(srca(n))}${'🤍'.repeat(5 - srca(n))} <small>povjerenje ${n}/100</small></div>
          <div class="skZn">${zn}</div>
        </div>
      </div>
      <p class="skOpis">${esc(p.opis) || (p.nep ? 'Više o ovom psu pitaj sklonište.' : 'Sklonište još nije napisalo njegovu priču.')}</p>
      <div class="skBrige">${gumbi}</div>
      ${tu ? `<p class="skTiho">${p.nep ? '' : esc(NARAVI[p.narav]?.savjet || '')} Svaka briga vrijedi jednom dnevno.</p>` : `<p class="skTiho">Ovaj pas sada odmara u kućici. <button type="button" class="dlgBtn small" data-sk="pozovi" data-id="${esc(id)}">Pozovi u dvorište</button></p>`}
      ${p.srca ? `<p class="skTiho">💛 Igrači su ga do sada pazili ${p.srca} puta.</p>` : ''}
      <div class="skDno">${this.oznaka(s)}
        <button type="button" class="dlgBtn" data-sk="skloniste" data-id="${esc(s.id)}">Svi psi</button>
        ${bonovi(s).length ? `<button type="button" class="dlgBtn" data-sk="pomoc" data-id="${esc(s.id)}">🎟️ Pokloni bon</button>` : ''}
        <button type="button" class="dlgBtn primary" data-sk="udomi" data-id="${esc(id)}">❤️ Želim ga udomiti</button></div>`);
  }

  // kamo u šetnju: kratki krug, dugi put ili kamo igrač hoće
  otvoriSetnju(id) {
    const a = this.stanari.get(id);
    if (!a) return;
    const vec = danas(this.st, id, 'setnja', dan());
    this.prikazi(`🦮 Šetnja: ${a.pas.ime}`, `
      <p class="skOpis">Kamo idete? Pas ide uz tebe cijelim putem, i kad trčiš. Šetnju možeš završiti kad god želiš.</p>
      <div class="skBrige skRute">${rute(a.parcela).map((x) => `<button type="button" class="skBriga" data-sk="briga" data-v="setnja" data-ruta="${x.id}" data-id="${esc(id)}"><i>${x.icon}</i><b>${x.ime}</b><small>${x.id === 'slobodna' ? `kamo želiš, barem ${x.m} m` : `oko ${Math.round(x.m / 10) * 10} m`}</small></button>`).join('')}</div>
      ${vec ? '<p class="skTiho">Danas ste već šetali. Ova šetnja je za druženje, nova nagrada je sutra.</p>' : ''}
      <div class="skDno"><button type="button" class="dlgBtn" data-sk="pas" data-id="${esc(id)}">Natrag</button></div>`);
  }

  otvoriSkloniste(id) {
    const s = this.lista.find((x) => x.id === id);
    if (!s) return;
    const psi = s.psi.filter((p) => p.status !== 'udomljen');
    const red = (p) => {
      const n = this.st.psi[p.id]?.p || 0;
      return `<button type="button" class="skRed" data-sk="pas" data-id="${esc(p.id)}">${this.slika(p)}
        <span><b>${esc(p.ime)}</b> <small>${esc(rasa(p))}, ${esc(dobPsa(p))}</small><br><small>${STATUSI[p.status]?.icon || ''} ${esc(STATUSI[p.status]?.ime || '')}${p.nep ? '' : ` · ${esc(naravPsa(p))}`}</small></span>
        <em>${'❤️'.repeat(srca(n))}</em></button>`;
    };
    this.prikazi(`🏠 ${s.ime}`, `
      <p class="skTiho">📍 ${esc(s.mjesto)} ${this.oznaka(s)}</p>
      ${s.opis ? `<p class="skOpis">${esc(s.opis)}</p>` : ''}
      ${s.udomljeno ? `<p class="skTiho">❤️ Dom je do sada našlo: ${s.udomljeno}</p>` : ''}
      <div class="skLista">${psi.map(red).join('') || (s.udomljeno ? '<p class="skTiho">Trenutno nijedan pas ne traži dom. Super vijest!</p>' : `<p class="skTiho">Popis pasa ovdje još nije upisan. Njihove pse možeš vidjeti na stranici skloništa:</p>${this.kontakt(s)}`)}</div>
      <div class="skDno"><button type="button" class="dlgBtn primary" data-sk="pomoc" data-id="${esc(s.id)}">🎁 Kako pomoći</button></div>`);
  }

  kontakt(s) {
    const r = [
      s.posjeti ? `<li>🕐 Posjeti: ${esc(s.posjeti)}</li>` : '',
      s.tel ? `<li>📞 <a href="tel:${esc(s.tel.replace(/[^\d+]/g, ''))}">${esc(s.tel)}</a></li>` : '',
      s.mail ? `<li>✉️ <a href="mailto:${esc(s.mail)}">${esc(s.mail)}</a></li>` : '',
      s.web ? `<li>🌐 <a href="${esc(s.web)}" target="_blank" rel="noopener noreferrer">${esc(new URL(s.web).hostname)}</a></li>` : '',
    ].join('');
    return r ? `<ul class="skKontakt">${r}</ul>` : '<p class="skTiho">Sklonište još nije upisalo javni kontakt.</p>';
  }

  otvoriUdomi(id) {
    const f = this.nadji(id);
    if (!f) return;
    const { s, p } = f;
    this.prikazi(`❤️ Udomi psa: ${p.ime}`, s.ogledno
      ? `<p class="skOpis">${esc(p.ime)} je izmišljen pas iz oglednog skloništa, pa ga ne možeš stvarno udomiti. Kad se prijave stvarna skloništa, ovdje će biti njihov kontakt.</p>
         <div class="skDno"><button type="button" class="dlgBtn" data-sk="pas" data-id="${esc(id)}">Natrag</button></div>`
      : `<p class="skOpis">Udomljavanje je velika odluka i traje cijeli život psa. Razgovaraj s roditeljima i cijelom obitelji, pa neka se <b>odrasla osoba</b> javi skloništu:</p>
         ${p.url || s.izvor ? `<div class="skDno"><a class="dlgBtn primary" href="${esc(p.url || s.izvor.url)}" target="_blank" rel="noopener noreferrer">🏠 ${p.url ? `${esc(p.ime)} na stranici skloništa` : 'Udomljavanje na stranici skloništa'}</a></div>` : ''}
         <h3>${esc(s.ime)}, ${esc(s.mjesto)}</h3>${this.kontakt(s)}
         <p class="skOpis">${s.izvor ? `Kad ${esc(p.ime)} stvarno dođe k vama, javite nam se gumbom „Bug ili ideja” u igri i dobit ćete <b>kod udomljenja</b>.` : `Kad ${esc(p.ime)} stvarno dođe k vama, sklonište vam da <b>kod udomljenja</b>.`} Upiši ga na info točki: ${esc(p.ime)} postaje tvoj pas u igri i dobivaš paket dobrodošlice i značku.</p>
         <div class="skDno"><button type="button" class="dlgBtn" data-sk="pas" data-id="${esc(id)}">Natrag</button><button type="button" class="dlgBtn primary" data-sk="info" data-v="kod">Imam kod</button></div>`);
  }

  otvoriPomoc(id) {
    const s = this.lista.find((x) => x.id === id);
    if (!s) return;
    const bon = bonovi(s);
    const don = (s.donacije || []).map((d, i) => `<div class="skDon"><div><b>${esc(d.naziv)}</b><br><small>${esc(d.opis)}</small></div><button type="button" class="dlgBtn small" data-sk="donacija" data-id="${esc(s.id)}" data-v="${i}">Otvori trgovinu</button></div>`).join('');
    this.prikazi(`🎁 Pomozi: ${s.ime}`, s.ogledno
      ? '<p class="skOpis">Ovo je ogledno sklonište. Kod stvarnih skloništa ovdje su trgovine koje su sama odabrala: tamo možeš s roditeljima kupiti hranu ili opremu koja ide ravno psima.</p>'
      : `<p class="skOpis">Donacija je <b>stvarna i izvan igre</b>, zato je radi s roditeljem. Novac ide ravno skloništu, igra ga ne prima i ne dobiva dio.</p>
        ${s.donirajUrl ? `<div class="skDon"><div><b>💝 Stranica za donacije</b><br><small>${esc(new URL(s.donirajUrl).hostname)}</small></div><button type="button" class="dlgBtn small primary" data-sk="donacija" data-id="${esc(s.id)}" data-v="stranica">Doniraj</button></div>` : ''}
        ${s.iban ? `<div class="skDon"><div><b>🏦 Uplata na račun</b><br><small>${esc(s.primatelj || s.ime)}<br>IBAN: <code>${esc(s.iban)}</code><br>Opis: Donacija za pse</small></div><button type="button" class="dlgBtn small" data-sk="kopiraj" data-v="${esc(s.iban)}">Kopiraj IBAN</button></div>` : ''}
        ${don || (s.iban || s.donirajUrl ? '' : '<p class="skTiho">Sklonište još nije upisalo kako donirati. Pitaj ih što im treba:</p>')}
        ${bon.length ? `<h3>🎟️ Pokloni bon</h3>${bon.map((d) => `<div class="skDon"><div><b>Poklon bon: ${esc(d.naziv)}</b><br><small>Sklonište njime samo odabere hranu i opremu za pse.</small></div><button type="button" class="dlgBtn small primary" data-sk="bon" data-id="${esc(s.id)}" data-v="${d.i}">Pokloni bon</button></div>`).join('')}` : '<p class="skTiho">🎟️ Sklonište još nije javilo prima li poklon bonove.</p>'}
        ${this.darHtml(s)}
        <h3>Kontakt</h3>${this.kontakt(s)}
        <p class="skTiho">Za donaciju ti sklonište može dati <b>kod zahvale</b>. Upiši ga na info točki.</p>`);
  }

  // poklon bon: roditelj ga kupi u trgovini i kod pošalje skloništu. Kod i novac ne prolaze kroz igru, a nagrade nema.
  otvoriBon(id, i) {
    const s = this.lista.find((x) => x.id === id);
    const d = bonovi(s).find((x) => x.i === Number(i));
    if (!d) return;
    const mail = s.bonMail || s.mail;
    this.prikazi(`🎟️ Pokloni bon: ${s.ime}`, `
      <p class="skOpis">Bon se plaća <b>pravim novcem</b>, zato ovo radi <b>roditelj ili druga odrasla osoba</b>.</p>
      <ol class="skOpis">
        <li>Odrasla osoba kupi poklon bon na stranici <b>${esc(new URL(d.url).hostname)}</b>.</li>
        <li>Kod bona pošalje mailom ravno skloništu: <b>${esc(mail)}</b></li>
      </ol>
      <p class="skTiho">Kod bona nikad ne upisuj u igru i ne šalji ga drugim igračima. Za bon u igri ne dobivaš ništa: to je čist dar psima.</p>
      <div class="skDno"><button type="button" class="dlgBtn" data-sk="pomoc" data-id="${esc(id)}">Natrag</button><button type="button" class="dlgBtn" data-sk="kopiraj" data-v="${esc(mail)}">Kopiraj mail</button>
      <a class="dlgBtn primary" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Roditelj je uz mene, otvori</a></div>`);
  }

  // zahvala na riječ odrasle osobe: značka, bez ikakve prednosti u igri
  darHtml(s) {
    if (this.st.darovi[s.id]) return '<p class="skTiho">💝 Hvala što pomažete psima!</p>';
    return `<div class="skDon dar"><div><b>💝 Pomogli ste?</b><br><small>Psi vam zahvaljuju značkom „Dobro srce”. Donacija ne daje prednost u igri.</small></div><button type="button" class="dlgBtn small" data-sk="dar" data-id="${esc(s.id)}">Pomogli smo</button></div>`;
  }
  otvoriDar(id) {
    const s = this.lista.find((x) => x.id === id);
    if (!s || s.ogledno) return;
    this.prikazi('💝 Hvala vam!', `<p class="skOpis">Psi iz skloništa <b>${esc(s.ime)}</b> računaju na ljude poput vas.</p>
      <label class="check"><input type="checkbox" id="skDarOk"> <span>Odrasla osoba potvrđuje da smo stvarno pomogli ovom skloništu.</span></label>
      <div class="skDno"><button type="button" class="dlgBtn" data-sk="pomoc" data-id="${esc(id)}">Natrag</button><button type="button" class="dlgBtn primary" data-sk="uzmidar" data-id="${esc(id)}">Potvrdi</button></div>`);
  }
  uzmiDar(id) {
    const g = this.g;
    const s = this.lista.find((x) => x.id === id);
    if (!s || !document.getElementById('skDarOk')?.checked) return g.ui.toast({ icon: '👪', title: 'Treba potvrda', text: 'Zamoli odraslu osobu da označi potvrdu.' });
    this.st.darovi[id] = Date.now();
    this.zahvali(s.ime);
    this.zatvori();
    return undefined;
  }
  zahvali(ime) {
    const g = this.g;
    this.st.zahvale += 1;
    g.unlock(PAKETI.donacija.ach);
    g.effects.fireworks(new THREE.Vector3(g.pos.x, 1.5, g.pos.z));
    g.saveSoon();
    g.ui.toast({ icon: '💝', title: 'Hvala od srca', text: `${ime} i svi psi mašu vam repom!`, kind: 'quest', ms: 9000 });
  }
  paket(pk) {
    const g = this.g;
    g.progress.bones = (g.progress.bones || 0) + pk.bones;
    g.addXp(pk.xp);
    if (pk.item) g.addEquipment(pk.item, { force: true });
    if (pk.ach) g.unlock(pk.ach);
    g.effects.fireworks(new THREE.Vector3(g.pos.x, 1.5, g.pos.z));
    g.audio.achievement();
    g.updateHud(true);
    g.saveSoon();
    g.ui.toast({ icon: '🎁', title: pk.ime, text: `+${pk.bones} 🦴, +${pk.xp} XP${pk.item ? ' i posebna oprema' : ''}. Psi ti mašu repom!`, kind: 'quest', ms: 9000 });
  }

  otvoriDonaciju(id, i) {
    const s = this.lista.find((x) => x.id === id);
    const d = i === 'stranica' ? s?.donirajUrl && { url: s.donirajUrl } : s?.donacije?.[Number(i)];
    if (!d) return;
    this.prikazi('🎁 Izlaziš iz igre', `
      <p class="skOpis">Otvara se stranica <b>${esc(new URL(d.url).hostname)}</b>. Tamo se plaća pravim novcem.</p>
      <p class="skOpis"><b>Ako imaš manje od 18 godina, pozovi roditelja ili skrbnika.</b></p>
      <div class="skDno"><button type="button" class="dlgBtn" data-sk="pomoc" data-id="${esc(id)}">Natrag</button>
      <a class="dlgBtn primary" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Roditelj je uz mene, otvori</a></div>`);
  }

  otvoriInfo(kartica = 'popis') {
    const kart = { popis: '🏠 Skloništa', partneri: '🤝 Partneri', kod: '🎟️ Upiši kod', prijava: '➕ Prijavi sklonište' };
    const tabs = `<div class="skTabs">${Object.entries(kart).map(([k, n]) => `<button type="button" class="dlgBtn small${k === kartica ? ' primary' : ''}" data-sk="info" data-v="${k}">${n}</button>`).join('')}</div>`;
    let h = '';
    if (kartica === 'popis') {
      h = this.lista.map((s) => {
        const n = s.psi.filter((p) => p.status !== 'udomljen').length;
        return `<div class="skDon"><div><b>${esc(s.ime)}</b> <small>${esc(s.mjesto)}</small><br><small>${n || s.udomljeno ? `${n} ${hrN(n, 'pas traži', 'psa traže', 'pasa traži')} dom` : 'popis pasa još nije upisan'}</small><br>${this.oznaka(s)}</div>
          <span><button type="button" class="dlgBtn small" data-sk="skloniste" data-id="${esc(s.id)}">Psi</button> <button type="button" class="dlgBtn small primary" data-sk="vodi" data-id="${esc(s.id)}">Vodi me</button></span></div>`;
      }).join('');
      if (!this.stvarna.length) h += `<p class="skTiho">${this.greska ? 'Popis stvarnih skloništa se trenutno ne može učitati. Provjeri internet.' : 'Još nema prijavljenih stvarnih skloništa. Znaš neko? Reci im za karticu „Prijavi sklonište”.'}</p>`;
    } else if (kartica === 'partneri') {
      h = '<p class="skTiho">Trgovine, veterinari i škole koji pomažu skloništima i daju pogodnosti udomljenim psima.</p>'
        + (this.partneri.map((p) => `<div class="skDon"><div><b>${esc(p.naziv)}</b> <small>${esc(PARTNERI_VRSTE[p.vrsta] || '')}${p.mjesto ? ` · ${esc(p.mjesto)}` : ''}</small><br><small>${esc(p.ponuda)}</small></div>${p.url ? `<a class="dlgBtn small" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Stranica</a>` : ''}</div>`).join('') || '<p class="skOpis">Partnera još nema.</p>');
      if (this.st.udomljeni.length) h += `<h3>Tvoje potvrde o udomljenju</h3>${this.st.udomljeni.map((u) => `<div class="skDon"><div><b>❤️ ${esc(u.ime)}</b><br><small>${esc(u.skloniste)} · ${esc(u.dan)}</small></div><a class="dlgBtn small" target="_blank" rel="noopener" href="${esc(this.base)}/api/sklonista/potvrda/${esc(u.kod)}">Pokaži partneru</a></div>`).join('')}`;
    } else if (kartica === 'kod') {
      const prij = !!this.g.net.racun?.signedIn && !this.g.progress.dev;
      h = `<p class="skOpis">Kod ti daje sklonište: kad stvarno udomite psa ili kao zahvalu za donaciju.</p>
        ${prij ? '<div class="skKod"><input id="skKodIn" type="text" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="npr. ABCD2345" aria-label="Kod skloništa"><button type="button" class="dlgBtn primary" data-sk="kod">Provjeri</button></div>' : '<p class="skTiho">Za kod trebaš biti u igri sa svojim računom.</p>'}
        <div id="skKodMsg" class="skTiho" role="status"></div>`;
    } else {
      h = `<p class="skOpis">Vodiš sklonište ili azil? Prijavi ga besplatno. Nakon provjere dobiješ svoje dvorište u Dolini i stranicu na kojoj sam upisuješ pse, fotografije i status. Što tamo piše, to se vidi i u igri.</p>
        <p class="skTiho">Prijavu šalje odrasla osoba koja predstavlja sklonište.</p>
        <div class="skDno"><a class="dlgBtn primary" href="${esc(this.base)}/skloniste.html" target="_blank" rel="noopener">Otvori prijavu</a></div>`;
    }
    this.prikazi('🏠 Info točka', tabs + h);
  }

  klik(sto, d) {
    const g = this.g;
    if (sto === 'pas') this.otvoriPsa(d.id);
    else if (sto === 'skloniste') this.otvoriSkloniste(d.id);
    else if (sto === 'pomoc') this.otvoriPomoc(d.id);
    else if (sto === 'udomi') this.otvoriUdomi(d.id);
    else if (sto === 'bon') this.otvoriBon(d.id, d.v);
    else if (sto === 'donacija') this.otvoriDonaciju(d.id, d.v);
    else if (sto === 'dar') this.otvoriDar(d.id);
    else if (sto === 'uzmidar') this.uzmiDar(d.id);
    else if (sto === 'kopiraj') navigator.clipboard?.writeText(d.v).then(() => g.ui.toast({ icon: '📋', title: 'Kopirano', text: d.v })).catch(() => {});
    else if (sto === 'info') this.otvoriInfo(d.v);
    else if (sto === 'kod') this.provjeriKod();
    else if (sto === 'iskoristi') this.iskoristiKod(d.v);
    else if (sto === 'zavrsi') this.prekini(true);
    else if (sto === 'briga' && d.v === 'setnja' && !d.ruta) this.otvoriSetnju(d.id);
    else if (sto === 'briga') {
      this.zatvori();
      this.pokreni(d.v, d.id, d.ruta);
    } else if (sto === 'pozovi') {
      this.pozvani = [d.id, ...this.pozvani.filter((x) => x !== d.id)].slice(0, 6);
      const f = this.nadji(d.id);
      const i = this.mjesta.findIndex((s) => s?.psi.some((x) => x.id === d.id));
      this.timer = 0;
      if (i >= 0 && parcelaAt(g.pos.x, g.pos.z)?.i !== i) this.vodi(f.s.id, i);
      this.zatvori();
      g.ui.toast({ icon: '🐾', title: `${f?.p.ime || 'Pas'} izlazi u dvorište`, text: 'Potraži ga među prijateljima.' });
    } else if (sto === 'vodi') this.vodi(d.id);
  }

  vodi(id, mjesto = -1) {
    const g = this.g;
    if (!this.mjesta.some((s) => s?.id === id)) {
      this.st.gost = id; // više od 12 skloništa: dolazi na gostujuću parcelu
      this.primijeni();
    }
    const i = mjesto >= 0 ? mjesto : this.mjesta.findIndex((s) => s?.id === id);
    if (i < 0) return;
    const why = g.canFastTravel();
    if (why) {
      g.ui.toast({ icon: '⏳', title: 'Ne može sada', text: why });
      return;
    }
    const q = naParceli(PARCELE[i], -5, 0);
    g.travelTo('sklonista', { ...q, ry: smjer(PARCELE[i], 1), text: `Trčimo do: ${this.mjesta[i].ime}…`, icon: '🐾', name: this.mjesta[i].ime });
  }

  // ------------------------------------------------------------ kodovi
  poruka(t, html = false) {
    const el = document.getElementById('skKodMsg');
    if (el) el[html ? 'innerHTML' : 'textContent'] = t;
  }
  async provjeriKod() {
    const kod = cistiKod(document.getElementById('skKodIn')?.value);
    if (!KOD_RE.test(kod)) return this.poruka('Kod ima 8 slova i brojki. Provjeri je li dobro prepisan.');
    this.poruka('Provjeravam…');
    try {
      const r = await this.g.net.racun.api('/api/sklonista/kod', { kod, dogId: this.g.dogId, provjera: true });
      if (this.st.kodovi.includes(kod)) return this.poruka('Ovaj kod je već iskorišten.');
      const ud = r.vrsta === 'udomljen';
      this.poruka(`<p class="skOpis">${ud ? `❤️ <b>${esc(r.pas?.ime)}</b> iz skloništa <b>${esc(r.skloniste)}</b> je našao dom kod vas. Čestitamo!` : `🎁 <b>${esc(r.skloniste)}</b> ti zahvaljuje za donaciju!`}</p>
        ${ud ? `<label class="check"><input type="checkbox" id="skZamijeni"${r.trenutni ? '' : ' checked'}> <span>Neka ${esc(r.pas?.ime)} bude „Moj pas” u igri${r.trenutni ? `. Sada je to ${esc(r.trenutni)}: izgled i ime bi se zamijenili, a napredak ostaje` : ''}.</span></label>` : ''}
        <button type="button" class="dlgBtn primary" data-sk="iskoristi" data-v="${kod}">Preuzmi: ${esc(PAKETI[r.vrsta].ime)}</button>`, true);
    } catch (e) {
      this.poruka(e.message || 'Ne mogu provjeriti kod.');
    }
    return undefined;
  }

  async iskoristiKod(kod) {
    const g = this.g;
    const zamijeni = !!document.getElementById('skZamijeni')?.checked;
    if (this.saljem) return;
    this.saljem = true;
    try {
      const r = await g.net.racun.api('/api/sklonista/kod', { kod, dogId: g.dogId, zamijeni });
      if (g.disposed || this.st.kodovi.includes(kod)) return;
      this.st.kodovi.push(kod);
      if (r.vrsta === 'udomljen') {
        this.paket(PAKETI.udomljen);
        this.st.udomljeni.push({ ime: r.pas.ime, skloniste: r.skloniste, dan: dan(), kod });
        if (r.izgled) {
          if (g.dogId === 'moj') g.progress.mojPas = r.izgled;
          g.net.emit('mojpas_nov', r.izgled);
        }
      } else this.zahvali(r.skloniste);
      this.zatvori();
      if (r.izgled) g.ui.toast({ icon: '❤️', title: `${r.pas.ime} je sada „Moj pas”`, text: 'Odaberi ga kad sljedeći put ulaziš u igru.', kind: 'quest', ms: 12000 });
    } catch (e) {
      this.poruka(e.message || 'Nije uspjelo. Pokušaj ponovno.');
    } finally {
      this.saljem = false;
    }
  }
}

// je li točka u dvorištu (ili do `rub` metara od njega)
function parcelaBlizu(p, q, rub) {
  return Math.abs(q.x - p.x) < 18 + rub && Math.abs(q.z - p.z) < 17 + rub;
}
