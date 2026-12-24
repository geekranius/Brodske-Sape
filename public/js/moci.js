// Aktivne moći psa (v1.23): traka 1–4 i velika moć 5. Bez borbe: zalet, superskok, hod po vodi,
// jači lavež i njuh, magnet za kosti, Krtica, pjesma za cijeli čopor…
// Podaci su u napredak-podaci.js. Napredak: progress.put.moci (rangovi) i progress.put.traka.

import { nacinIgre, PAD_BROJEVI } from './upute.js';
import { znakPoteza } from './igra-tipke.js';
import * as THREE from 'three';
import {
  VELIKE, MOC_BY_ID, VELIKA_RAZINE, velikaZa, velikaRang, mjesta, MJESTA, mocBrojke, smijeUciti, popraviPut, MOCI_NANOVO, tragZa,
} from './napredak-podaci.js';
import { TAMNICE_IDS } from './content.js';

// svjetovi sa zagonetkama: moći kretanja bi ih preskočile (novi svijet može reći world.moci = 'sve' ili false)
const ZAGONETKE = new Set(['katakombe', 'labirint', ...TAMNICE_IDS]);
const STAT = ['speed', 'jump', 'swim', 'xp', 'bones', 'luck'];
const BOJE = { snaga: 0xe0734f, spretnost: 0x6cc0ff, izdrzljivost: 0x5fb3a5, njuh: 0xd2a93f, pamet: 0xb48cff, sarm: 0xff8fb1 };

export class Moci {
  constructor(game) {
    this.g = game;
    game.progress.put = popraviPut(game.progress.put);
    this.cd = {}; // id → { od, do } (vrijeme igre)
    this.efekti = []; // { id, icon, name, fx, od, do, kret, led }
    this.zalet = null;
    this.mekano = false; // doskok nakon superskoka
    this.stupovi = null;
    this.sidro = null;
    this.magnet = null;
    this.barkMul = 1;
    this.tragT = 0;
    this.buildBar();
  }

  get put() {
    return this.g.progress.put;
  }

  get razina() {
    return this.g.levelInfo.level;
  }

  // ---------------------------------------------------------------- što je na traci
  mjesto(i) {
    if (i === 4) {
      const rang = velikaRang(this.razina);
      return rang ? { def: velikaZa(this.g.dogId), rang } : null;
    }
    if (i >= mjesta(this.razina)) return null;
    const id = this.put.traka[i];
    return id && this.put.moci[id] ? { def: MOC_BY_ID[id], rang: this.put.moci[id] } : null;
  }

  brojke(def, rang) {
    const st = this.g.statsNow || this.g.getStats();
    return mocBrojke(def, rang, { pow: st.pow || 0, cdr: st.cdr || 0 });
  }

  nauci(id) {
    const why = smijeUciti(this.put.moci, id, this.razina);
    if (why) return false;
    const novo = !this.put.moci[id];
    this.put.moci[id] = (this.put.moci[id] || 0) + 1;
    if (novo) {
      const i = this.put.traka.findIndex((x, k) => !x && k < mjesta(this.razina));
      if (i >= 0) this.put.traka[i] = id;
    }
    this.g.audio.levelUp();
    this.spremi();
    return true;
  }

  // stavi moć na mjesto (ili je makni ako je već tamo)
  stavi(id, i) {
    if (!this.put.moci[id] || i < 0 || i >= mjesta(this.razina)) return;
    const t = this.put.traka;
    const od = t.indexOf(id);
    if (od === i) t[i] = null;
    else {
      if (od >= 0) t[od] = t[i];
      t[i] = id;
    }
    this.g.audio.ui();
    this.spremi();
  }

  nanovo() {
    const g = this.g;
    if (!Object.keys(this.put.moci).length) return false;
    if ((g.progress.bones || 0) < MOCI_NANOVO) {
      g.audio.error();
      g.ui.toast({ icon: '🦴', title: 'Nemaš dovoljno kostiju', text: `Nova raspodjela moći košta ${MOCI_NANOVO} 🦴.` });
      return false;
    }
    g.progress.bones -= MOCI_NANOVO;
    this.put.moci = {};
    this.put.traka = [null, null, null, null];
    this.efekti = [];
    this.spremi();
    return true;
  }

  spremi() {
    this.g.updateHud(true);
    this.g.saveSoon();
    this.crtajTraku();
  }

  // ---------------------------------------------------------------- smije li se sada
  // Izazovi, utrke i mini-igre se mjere pošteno: bez moći kretanja.
  natjecanje() {
    const g = this.g;
    return !!(g.challenges?.run || g.igrice?.run || g.zabava?.run || g.activity || g.convoy || g.training || g.zima?.run || g.daska?.vozi || g.sportovi?.run || g.golf?.active);
  }

  /** Usred igre ili vožnje prazno mjesto ne smije otvoriti prozor ni pustiti miš. */
  get zauzet() {
    return this.natjecanje() || !!this.g.letenje?.vozi || !!this.g.cuda?.vozi;
  }

  /** Usred nečega što se ne smije prekinuti: server zbog toga odgađa prijelaz na novu verziju. */
  get neDiraj() {
    return this.zauzet || this.g.region === 'pohod' || this.zagonetke();
  }

  /** Tko je preuzeo tipke 1–5: daska, klizanje ili hokej. */
  get potezi() {
    return this.g.daska?.vozi ? this.g.daska : this.g.zima;
  }

  zagonetke() {
    const g = this.g;
    if (g.world.moci === 'sve') return false;
    return g.world.moci === false || ZAGONETKE.has(g.region);
  }

  zasto(def) {
    const g = this.g;
    if (!def.kret) return '';
    if (this.natjecanje()) return 'U izazovima i igrama svi psi trče bez moći kretanja.';
    if (this.zagonetke()) return 'Ovdje moći kretanja spavaju, inače bi preskočile zagonetke.';
    if (g.mounted) return 'Prvo sjaši s konja.';
    if (g.vlak?.sjedim) return 'Prvo siđi s vlakića.';
    if (g.letenje?.vozi) return 'Prvo sleti.';
    return '';
  }

  cekanje(id) {
    const c = this.cd[id];
    return c ? Math.max(0, c.do - this.g.time) : 0;
  }

  // ---------------------------------------------------------------- korištenje
  koristi(i) {
    const g = this.g;
    if (!g.started || g.traveling || g.ui.dialogueOpen || g.ui.chatOpen || g.ui.modalOpen) return false;
    if (this.potezi?.tipka(i)) { // daska, klizanje i hokej: tipke 1–5 su potezi
      this.osvjeziTraku();
      return true;
    }
    const m = this.mjesto(i);
    if (!m) {
      this.praznoMjesto(i);
      return false;
    }
    const { def } = m;
    if (this.cekanje(def.id) > 0) {
      this.zatresi(i);
      return false;
    }
    const why = this.zasto(def);
    if (why) {
      this.zatresi(i);
      this.poruka(def.icon, `${def.name} sada ne radi`, why);
      return false;
    }
    const b = this.brojke(def, m.rang);
    g.audio.ensure();
    const fn = this[`moc_${def.id}`];
    this.uTijeku = true; // bljesak crta trenuci.moc
    let cd;
    try {
      cd = fn ? fn.call(this, b, def) : this.osnovna(b, def);
    } finally {
      this.uTijeku = false;
    }
    if (cd === false) {
      this.zatresi(i);
      return false;
    }
    g.trenuci.moc(def.id, BOJE[def.grana] || 0xffce4a, g.dog, { traje: b.t && def.id !== 'orlovski' ? b.t : 0, R: b.m });
    const traje = typeof cd === 'number' ? cd : b.cd;
    this.cd[def.id] = { od: g.time, do: g.time + traje };
    g.progress.stats.moci = (g.progress.stats.moci || 0) + 1;
    g.emote = null;
    if (def.id !== 'pjesma' && def.id !== 'v_zov') g.net.moc({ k: def.id });
    g.saveSoon();
    this.crtajTraku();
    return true;
  }

  /** Tipka ili gumb je pušten (snaga udarca u hokeju). */
  pusti(i) {
    this.potezi?.tipkaGore(i);
  }

  praznoMjesto(i) {
    if (this.zauzet) return this.prvoZavrsi();
    if (i === 4) this.poruka('🔒', 'Velika moć', `Otključava se na razini ${VELIKA_RAZINE[0]}.`);
    else if (i >= mjesta(this.razina)) this.poruka('🔒', 'Mjesto je zaključano', `Otključava se na razini ${MJESTA[i]}.`);
    else this.g.put?.otvori('moci');
  }

  prvoZavrsi() {
    this.poruka('🎮', 'Igra još traje', 'Moći i hranu možeš složiti kad završiš.');
  }

  poruka(icon, title, text) {
    if (this.g.time - (this.porukaU || -9) < 1.5) return;
    this.porukaU = this.g.time;
    this.g.ui.toast({ icon, title, text, ms: 3200 });
  }

  tocka(dy = 0.1) {
    const p = this.g.pos;
    return new THREE.Vector3(p.x, p.y + dy, p.z);
  }

  // kratki znak na psu; veliki prikaz moći je u trenuci.js
  bljesak(def, r = 1.6) {
    if (this.uTijeku) return;
    const c = BOJE[def.grana] || 0xffce4a;
    this.g.effects.ring(this.tocka(), c, r, 0.7);
    this.g.effects.burst(this.tocka(0.6), c, 22, 4, { up: 1.8, life: 0.9 });
  }

  dodajEfekt(def, b, extra = {}) {
    const fx = {};
    for (const k of STAT) {
      const v = (b[k] || 0) + (b.sve && k !== 'luck' ? b.sve : 0);
      if (v) fx[k] = v;
    }
    this.efekti = this.efekti.filter((e) => e.id !== def.id);
    this.efekti.push({ id: def.id, icon: def.icon, name: def.name, kret: !!def.kret, fx, od: this.g.time, do: this.g.time + b.t, ...extra });
    this.g.lastBuffHud = 0;
  }

  // moći koje samo daju statse (Fokus, Vjetar, Vihor, Srce heroja)
  osnovna(b, def) {
    this.dodajEfekt(def, b);
    this.bljesak(def, 2);
    this.g.audio.success();
  }

  moc_juris(b, def) {
    const g = this.g;
    if (g.swimming || g.digging) return false;
    const d = g.moveDir || { x: Math.sin(g.ry), z: Math.cos(g.ry) };
    const brzina = 26;
    this.zalet = { x: d.x, z: d.z, v: brzina, do: g.time + b.d / brzina };
    g.ry = Math.atan2(d.x, d.z);
    g.vault = null;
    g.izdrzljivost?.trosi('zalet');
    this.bljesak(def, 1);
    g.audio.tone(300, 0.18, 'sawtooth', 0.06, 0, 500);
  }

  moc_gromki(b, def) {
    const g = this.g;
    this.barkMul = b.x;
    g.barkTimer = -9;
    try {
      g.bark();
    } finally {
      this.barkMul = 1;
    }
    g.audio.boom();
  }

  moc_orlovski(b, def) {
    this.pokaziBlago(b.m, b.t);
    this.bljesak(def, 3);
    this.g.doSniff();
  }

  moc_magnet(b, def) {
    this.dodajEfekt(def, b);
    this.magnet = { m: b.m, do: this.g.time + 4 };
    this.bljesak(def, 2.5);
    this.g.audio.success();
  }

  moc_superskok(b, def) {
    const g = this.g;
    if (g.swimming || g.digging) return false;
    g.vault = null;
    g.vy = b.v;
    g.grounded = false;
    g.lastGrounded = -1;
    g.jumpQueued = null;
    g.doubleJumped = false;
    this.mekano = true;
    this.bljesak(def, 1.8);
    g.audio.tone(220, 0.45, 'triangle', 0.14, 0, 900);
  }

  moc_vodohod(b, def) {
    this.dodajEfekt(def, b, { voda: true });
    this.bljesak(def, 2);
    this.g.audio.splash();
  }

  moc_krtica(b, def) {
    const g = this.g;
    if (g.mounted || g.swimming || !g.explore) return false;
    const rupe = (g.explore.spots[g.region] || [])
      .filter((s) => g.explore.ready(s))
      .map((s) => ({ s, d: Math.hypot(s.x - g.pos.x, s.z - g.pos.z) }))
      .filter((x) => x.d <= b.m)
      .sort((x, y) => x.d - y.d)
      .slice(0, b.n);
    if (!rupe.length) {
      this.poruka(def.icon, 'Nema rupa u blizini', `Krtica kopa rupe s blagom do ${b.m} m od tebe. Nanjuši ih s F.`);
      return false;
    }
    this.bljesak(def, 2.2);
    rupe.forEach(({ s }, i) => setTimeout(() => {
      if (g.disposed || !g.explore.ready(s)) return;
      const y = g.worlds[s.region || g.region]?.groundHeight(s.x, s.z) ?? 0;
      g.effects.burst(new THREE.Vector3(s.x, y + 0.3, s.z), 0x7a5634, 26, 4, { up: 3 });
      g.audio.dig?.();
      g.explore.finishDig(s);
    }, 150 + i * 350));
  }

  moc_sidro(b, def) {
    const g = this.g;
    const a = this.sidro;
    if (a && a.region === g.region && g.time < a.do) {
      const p = a.pos;
      this.makniSidro();
      this.bljesak(def, 1.5);
      g.pos.set(p.x, p.y, p.z);
      g.vel.set(0, 0, 0);
      g.vy = 0;
      g.vault = null;
      g.snapCamera = true;
      this.bljesak(def, 2);
      g.audio.success();
      return b.cd;
    }
    if (g.swimming) {
      this.poruka(def.icon, 'Sidro treba čvrsto tlo', 'U vodi se miris ispere.');
      return false;
    }
    this.makniSidro();
    const mesh = stup(BOJE.pamet, 3);
    mesh.position.copy(g.pos);
    g.scene.add(mesh);
    this.sidro = { region: g.region, pos: g.pos.clone(), do: g.time + b.t, mesh };
    g.audio.pickup();
    this.poruka(def.icon, 'Miris je ostavljen', `Pritisni opet da se vratiš ovamo (${Math.round(b.t / 60)} min).`);
    return 1;
  }

  makniSidro() {
    if (this.sidro) makni(this.g.scene, this.sidro.mesh);
    this.sidro = null;
  }

  moc_pjesma(b, def) {
    this.dodajEfekt(def, b);
    this.pjesma(def, b);
  }

  moc_tragac(b, def) {
    const g = this.g;
    let best = null;
    for (const s of g.explore?.spots[g.region] || []) {
      if (!g.explore.ready(s)) continue;
      const d = Math.hypot(s.x - g.pos.x, s.z - g.pos.z);
      if (!best || d < best.d) best = { s, d };
    }
    if (!best) {
      this.poruka(def.icon, 'Ovdje više nema blaga', 'Rupe se pune same nakon nekoliko minuta. Probaj u drugoj regiji.');
      return false;
    }
    this.dodajEfekt(def, b);
    this.bljesak(def, 2);
    const { s, d } = best;
    g.sniff = { x: s.x, z: s.z, fx: s.x, fz: s.z, until: g.time + b.t, label: 'rupa s blagom' };
    g.sniffRouteAt = 0;
    this.pokaziBlago(0, b.t, [s]);
    g.audio.success();
    g.ui.toast({ icon: def.icon, title: `Blago je ${Math.round(d)} m odavde`, text: 'Prati otiske šapa i kopaj s [E].', ms: 4500 });
  }

  // ---- velike moći pasa
  moc_v_nos(b, def) {
    this.dodajEfekt(def, b);
    this.pokaziBlago(b.m, b.t);
    this.bljesak(def, 4);
    this.g.audio.achievement();
  }

  moc_v_raketa(b, def) {
    if (this.moc_superskok(b, def) === false) return false;
    this.dodajEfekt(def, b);
  }

  moc_v_zov(b, def) {
    this.dodajEfekt(def, b);
    this.pjesma(def, b);
    this.g.audio.howl();
  }

  moc_v_led(b, def) {
    this.dodajEfekt(def, b, { voda: true, led: true });
    this.bljesak(def, 3);
    this.g.audio.success();
  }

  // ---------------------------------------------------------------- čopor
  pjesma(def, b) {
    this.bljesak(def, 3);
    [523, 659, 784, 1047].forEach((n, i) => this.g.audio.tone(n, 0.35, 'triangle', 0.1, i * 0.14));
    // m = domet; drugi psi dobiju isti učinak ako su dovoljno blizu
    this.g.net.moc({ k: def.id, m: b.m, sec: Math.round(b.t), r: def.id === 'v_zov' ? velikaRang(this.razina) : this.put.moci.pjesma || 1 });
  }

  // drugi igrač je iskoristio moć: svi vide bljesak, a pjesma pomaže cijelom čoporu u blizini
  naMoc(m) {
    const g = this.g;
    const r = g.remotes.get(m.id);
    if (!r || r.region !== g.region) return;
    const c = BOJE[MOC_BY_ID[m.k]?.grana] || 0xffce4a;
    const D = MOC_BY_ID[m.k] || Object.values(VELIKE).find((v) => v.id === m.k);
    if (D && r.mesh.visible) g.trenuci.moc(m.k, c, r.mesh, { traje: m.k === 'orlovski' ? 0 : m.sec || D.r[0].t || 0, R: m.m || D.r[0].m });
    const def = m.k === 'v_zov' ? velikaZa('rexe') : m.k === 'pjesma' ? MOC_BY_ID.pjesma : null;
    if (!def || !m.m || r.mesh.position.distanceTo(g.pos) > m.m) return;
    const b = def.r[Math.max(1, Math.min(3, m.r)) - 1];
    const moj = this.efekti.find((e) => e.id === def.id);
    if (moj && moj.do - g.time > m.sec) return;
    this.dodajEfekt(def, { ...b, t: m.sec });
    this.bljesak(def, 2);
    g.audio.tone(784, 0.3, 'triangle', 0.1);
    g.ui.toast({ icon: def.icon, title: `${m.name}: ${def.name}`, text: 'Cijeli čopor dobiva brzinu i više XP-a!', ms: 3500 });
  }

  // ---------------------------------------------------------------- stupovi svjetla iznad blaga
  pokaziBlago(m, t, samo = null) {
    const g = this.g;
    this.makniStupove();
    const u = (o) => Math.hypot(o.x - g.pos.x, o.z - g.pos.z) <= m;
    const list = [];
    if (samo) for (const s of samo) list.push([s, 0xb07a45]);
    else {
      for (const b of g.bones) if (!b.taken && b.region === g.region && u(b)) list.push([b, 0xfff1d6]);
      for (const c of g.chests) if (!c.opened && c.region === g.region && u(c)) list.push([c, 0xffce4a]);
      for (const p of g.treatPicks) if (!p.taken && p.region === g.region && u(p)) list.push([p, 0xff8fb1]);
      for (const s of g.explore?.spots[g.region] || []) if (g.explore.ready(s) && u(s)) list.push([s, 0xb07a45]);
    }
    const grupa = new THREE.Group();
    const stavke = [];
    for (const [o, boja] of list.slice(0, 80)) {
      const s = stup(boja, 9);
      s.position.set(o.x, g.world.groundHeight(o.x, o.z), o.z);
      grupa.add(s);
      stavke.push({ o, s });
    }
    g.scene.add(grupa);
    this.stupovi = { grupa, stavke, region: g.region, do: g.time + t };
    if (!samo) g.ui.toast({ icon: '🔦', title: list.length ? `Blaga u krugu: ${list.length}` : 'Ovdje nema ničega novog', text: list.length ? 'Stupovi svjetla pokazuju gdje je: zlatni su škrinje, bijeli kosti, smeđi rupe.' : 'Pokušaj na drugom mjestu.', ms: 4500 });
  }

  makniStupove() {
    if (this.stupovi) makni(this.g.scene, this.stupovi.grupa);
    this.stupovi = null;
  }

  // ---------------------------------------------------------------- u igri
  statSources() {
    const t = this.g.time;
    return this.efekti.filter((e) => e.do > t).map((e) => ({ src: 'moci', fx: e.fx }));
  }

  // pas hoda po površini vode
  get poVodi() {
    const t = this.g.time;
    return this.efekti.some((e) => e.voda && e.do > t);
  }

  // zalet upravlja brzinom dok traje
  vodi(vel) {
    const z = this.zalet;
    if (!z) return false;
    if (this.g.time >= z.do) {
      this.zalet = null;
      return false;
    }
    vel.x = z.x * z.v;
    vel.z = z.z * z.v;
    return true;
  }

  // učinci za traku s poslasticama
  buffovi() {
    const t = this.g.time;
    return this.efekti.filter((e) => e.do > t).map((e) => ({ icon: e.icon, name: e.name, remaining: 99999, timeText: `${Math.ceil(e.do - t)} s` }));
  }

  update(dt) {
    const g = this.g;
    const t = g.time;
    // utrka ili tamnica počne dok moć traje: moć kretanja prestaje, da je svima isto
    if (this.efekti.some((e) => e.kret) && (this.natjecanje() || this.zagonetke())) this.efekti = this.efekti.filter((e) => !e.kret);
    if (this.efekti.some((e) => e.do <= t)) this.efekti = this.efekti.filter((e) => e.do > t);
    if (this.mekano && g.grounded && g.vy === 0) {
      this.mekano = false;
      g.effects.ring(this.tocka(), 0xffffff, 1.4, 0.5);
    }
    if (this.sidro && (t > this.sidro.do || this.sidro.region !== g.region)) this.makniSidro();
    if (this.sidro) this.sidro.mesh.rotation.y += dt;
    if (this.stupovi) {
      const s = this.stupovi;
      if (t > s.do || s.region !== g.region) this.makniStupove();
      else for (const x of s.stavke) {
        x.s.visible = !(x.o.taken || x.o.opened || (x.o.parts && !g.explore.ready(x.o)));
        x.s.material.opacity = 0.26 + Math.sin(t * 3 + x.o.x) * 0.1;
      }
    }
    if (this.magnet) this.vuci(dt);
    // trag šapa po razini: vlastiti i prijateljev
    this.tragT -= dt;
    if (this.tragT <= 0) {
      this.tragT = 0.12;
      if (g.anim === 'run') this.trag(g.pos, this.razina);
      for (const r of g.remotes.values()) if (r.mesh.visible && r.target.anim === 'run') this.trag(r.mesh.position, r.lv || 0);
    }
    this.barT = (this.barT || 0) - dt;
    if (this.barT <= 0) {
      this.barT = 0.1;
      this.osvjeziTraku();
    }
  }

  trag(pos, razina) {
    const tr = tragZa(razina);
    if (!tr) return;
    const c = tr.boje[Math.floor(this.g.time * 6) % tr.boje.length];
    this.g.effects.burst(new THREE.Vector3(pos.x, pos.y + 0.12, pos.z), c, 2, 0.4, { up: 0.2, gravity: 0.2, life: 1, size: 0.14, floor: pos.y + 0.03 });
  }

  // magnet: kosti i poslastice klize prema psu; pokupi ih obična provjera u igri
  vuci(dt) {
    const g = this.g;
    if (g.time > this.magnet.do) {
      this.magnet = null;
      return;
    }
    for (const list of [g.bones, g.treatPicks]) for (const b of list) {
      if (b.taken || b.region !== g.region || !b.mesh) continue;
      const dx = g.pos.x - b.x;
      const dz = g.pos.z - b.z;
      const d = Math.hypot(dx, dz);
      if (d > this.magnet.m || d < 0.5) continue;
      const k = Math.min(1, (16 * dt) / d);
      b.x += dx * k;
      b.z += dz * k;
      b.mesh.position.x = b.x;
      b.mesh.position.z = b.z;
    }
  }

  // ---------------------------------------------------------------- traka na ekranu
  buildBar() {
    document.getElementById('mociBar')?.remove();
    const el = document.createElement('div');
    el.id = 'mociBar';
    el.setAttribute('aria-label', 'Moći psa');
    this.gumbi = [0, 1, 2, 3, 4].map((i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `mocBtn${i === 4 ? ' velika' : ''}`;
      b.innerHTML = '<span class="mocIkona"></span><i class="mocSjena"></i><b class="mocSek"></b><small class="mocTipka"></small><em class="mocIme"></em>';
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.koristi(i);
        if (!this.potezi?.tipke) return;
        try {
          b.setPointerCapture(e.pointerId); // prst smije skliznuti s gumba dok puni udarac
        } catch { /* pokazivač je već podignut */ }
      });
      for (const kraj of ['pointerup', 'pointercancel']) b.addEventListener(kraj, () => this.pusti(i));
      el.appendChild(b);
      return { b, ikona: b.children[0], sjena: b.children[1], sek: b.children[2], tipka: b.children[3], ime: b.children[4], sig: '' };
    });
    this.bar = el;
    this.smjesti();
    this.crtajTraku();
  }

  // na dodir traka pripada gumbima za kretanje: u #touchUI stoji iznad zone palice, pa joj ona ne krade dodire
  smjesti() {
    const dom = (document.body.classList.contains('touchMode') && document.getElementById('touchUI')) || document.getElementById('hud');
    if (this.bar.parentNode !== dom) dom.appendChild(this.bar);
  }

  /** Klizanje i hokej: na istim gumbima pišu potezi na ledu. */
  crtajLed(T) {
    this.bar.classList.remove('hidden');
    document.body.classList.add('imaMoci');
    const pad = nacinIgre(this.g.platform) === 'pad';
    const daska = !!this.g.daska?.vozi;
    const igra = daska ? 'skate' : `z_${this.g.zima?.run?.d.kind}`;
    this.gumbi.forEach((x, i) => {
      const p = T[i];
      const sig = `${pad}|${p.icon}|${p.ime}|${Math.ceil(p.sek)}|${Math.round(p.udio * 40)}|${p.sad}|${p.ne}|${Math.round(p.puni * 20)}`;
      if (sig === x.sig) return;
      x.sig = sig;
      x.ikona.textContent = p.icon;
      x.ime.textContent = p.ime;
      x.tipka.innerHTML = pad ? PAD_BROJEVI[daska ? 'daska' : 'led'][i] : znakPoteza(igra, i + 1);
      x.b.title = p.ime;
      x.b.className = `mocBtn${p.sad ? ' sad' : ''}${p.ne ? ' ne' : ''}`;
      x.sjena.style.setProperty('--p', `${Math.round(p.udio * 360)}deg`);
      x.sek.textContent = p.sek > 0 ? Math.ceil(p.sek) : '';
      x.b.style.setProperty('--puni', `${Math.round(p.puni * 20) * 5}%`);
    });
  }

  crtajTraku() {
    const led = this.potezi?.tipke;
    this.naLedu = !!led;
    this.bar.classList.toggle('led', this.naLedu);
    document.body.classList.toggle('potezi', this.naLedu);
    for (const x of this.gumbi) x.sig = '';
    if (led) return this.crtajLed(led);
    const imaIsta = this.razina >= MJESTA[0];
    this.bar.classList.toggle('hidden', !imaIsta);
    document.body.classList.toggle('imaMoci', imaIsta);
    this.gumbi.forEach((x, i) => {
      const m = this.mjesto(i);
      const zaklj = i === 4 ? !m : i >= mjesta(this.razina);
      x.ikona.textContent = m ? m.def.icon : zaklj ? '🔒' : '＋';
      x.b.className = `mocBtn${i === 4 ? ' velika' : ''}`;
      x.b.classList.toggle('prazno', !m);
      x.b.classList.toggle('zaklj', zaklj);
      x.tipka.textContent = String(i + 1);
      x.b.title = m ? `${m.def.name} (${i + 1}): ${m.def.desc}` : zaklj ? `Otključava se na razini ${i === 4 ? VELIKA_RAZINE[0] : MJESTA[i]}` : 'Prazno mjesto: odaberi moć (X)';
      x.sig = '';
    });
    this.barRegion = this.g.region;
    this.osvjeziTraku();
  }

  osvjeziTraku() {
    this.smjesti();
    const led = this.potezi?.tipke;
    if (!!led !== !!this.naLedu) return this.crtajTraku();
    if (led) return this.crtajLed(led);
    if (this.barRegion !== this.g.region) return this.crtajTraku();
    this.gumbi.forEach((x, i) => {
      const m = this.mjesto(i);
      const c = m ? this.cekanje(m.def.id) : 0;
      const uk = m && this.cd[m.def.id] ? this.cd[m.def.id].do - this.cd[m.def.id].od : 1;
      const radi = m && this.efekti.some((e) => e.id === m.def.id);
      const ne = !!(m && this.zasto(m.def));
      const sig = `${Math.ceil(c)}|${Math.round((c / uk) * 40)}|${radi}|${ne}`;
      if (sig === x.sig) return;
      if (x.sig && c <= 0 && !x.sig.startsWith('0|')) {
        x.b.classList.remove('spremno');
        void x.b.offsetWidth;
        x.b.classList.add('spremno');
      }
      x.sig = sig;
      x.sjena.style.setProperty('--p', `${Math.round((c / uk) * 360)}deg`);
      x.sek.textContent = c > 0 ? Math.ceil(c) : '';
      x.b.classList.toggle('radi', !!radi);
      x.b.classList.toggle('ne', ne);
    });
  }

  zatresi(i) {
    if (this.g.gradnja?.uDivljini) this.g.gradnja.brza.zatresi(i); // u Divljini su moći na donjoj traci
    const b = this.gumbi[i].b;
    b.classList.remove('tresi');
    void b.offsetWidth;
    b.classList.add('tresi');
  }

  dispose() {
    this.makniStupove();
    this.makniSidro();
    this.bar.remove();
    document.body.classList.remove('imaMoci', 'potezi');
  }
}

function stup(boja, h) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.42, h, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: boja, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }),
  );
  m.geometry.translate(0, h / 2, 0);
  return m;
}

function makni(scene, o) {
  scene.remove(o);
  o.traverse((x) => {
    x.geometry?.dispose();
    x.material?.dispose();
  });
}
