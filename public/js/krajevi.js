// Novi krajevi u igri: skela Poloj–Gajna, ulazak u knjigu, i sve što questovi priče „Izgubljene
// stranice” promijene u svijetu (voda i rode na Gajni, nasip i oganj u Šumi Striborovoj, svjetiljke
// u Ivaninu vrtu). Stanje se uvijek računa iz zastavica napretka, pa ne treba posebno spremanje.
import * as THREE from 'three';
import { NPC_BY_ID, REGION_INFO } from './content.js';
import { meetsRequire } from './ui.js';
import { GJ_SPAWN, GJ_POVRATAK_POLOJ, GJ_PLOCE } from './gajna-sadrzaj.js';
import { ST_SPAWN, ST_IZLAZ } from './stribor-sadrzaj.js';
import { BS_SPAWN, BS_POVRATAK, BS_KIPOVI } from './basne-sadrzaj.js';
import { KN_KNJIGA, KN_POVRATAK, KN_SVJETILJKE, KN_QUESTS } from './knjiga-sadrzaj.js';

const REGIJE = { gajna: ['visitedGajna', 'gajna_gost'], stribor: ['visitedStribor', 'stribor_gost'], basne: ['visitedBasne', 'basne_gost'] };
const SUMRAK = 0.32; // u priči je uvijek predvečerje

export class Krajevi {
  constructor(game) {
    this.game = game;
    this.t = 0;
    this.svjetala = -1;
    this.dodajKrila();
    this.primijeni(true);
  }

  get flags() {
    return this.game.progress.flags || {};
  }

  /** Vila Kosjenka ima krila i lebdi malo iznad trave. */
  dodajKrila() {
    this.vila = this.game.npcs?.find((n) => n.npc.id === 'st_kosjenka')?.mesh || null;
    if (!this.vila) return;
    this.vilaY = this.vila.position.y + 0.25;
    const m = new THREE.MeshLambertMaterial({ color: 0xe8f4ff, emissive: 0x5a7a9a, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
    this.krila = [-1, 1].map((s) => {
      const k = new THREE.Group();
      k.position.set(s * 0.06, 1.2, -0.2);
      for (const [y, r, kut] of [[0.22, 0.42, 0.5], [-0.18, 0.3, -0.45]]) {
        const list = new THREE.Mesh(new THREE.CircleGeometry(r, 18), m);
        list.scale.y = 0.55;
        list.position.set(s * r * 0.9, y, 0);
        list.rotation.z = s * kut;
        k.add(list);
      }
      this.vila.add(k);
      return k;
    });
  }

  onRegion(prev, region) {
    const r = REGIJE[region];
    if (r) {
      this.game.setFlag(r[0]);
      this.game.unlock(r[1]);
    }
    this.primijeni(true);
    if (region === 'stribor') this.game.skyRig?.setTama(SUMRAK);
  }

  onFlag() {
    this.primijeni(false);
  }

  /** Postavi svjetove prema zastavicama; odmah = bez animacije vode. */
  primijeni(odmah) {
    const f = this.flags;
    const { gajna, stribor } = this.game.worlds;
    if (gajna?.setVoda && this.voda !== !!f.gj_ustava) {
      this.voda = !!f.gj_ustava;
      gajna.setVoda(this.voda, odmah);
      gajna._nav = null; // dublja voda: njuška ponovno traži putove
    }
    stribor?.setNasip?.(f.st_brana);
    stribor?.setOganj?.(f.st_oganj);
    stribor?.setMlin?.(f.st_mlin);
    if (stribor?.setZid?.(f.st_zid)) stribor._nav = null; // njuška smije kroz vrt
    this.dolinaBasni(f);
  }

  /** Dolina basni: zdenac, mreže, ptica na brdu, drveće, kipovi i fenjeri u Kolu basni. */
  dolinaBasni(f) {
    const w = this.game.worlds.basne;
    if (!w?.setZdenac) return;
    w.setZdenac(f.bs_zdenac);
    w.setMreze(!f.bs_mreze_van);
    w.setPtica(f.bs_ptica_gore);
    w.setDrvece(f.bs_drvece_doma, f.izb_drvece_ostaje);
    w.setFenjeri(f.bs_predstava);
    for (const k of BS_KIPOVI) w.setKip(k.quest, this.game.progress.quests?.[k.quest]?.status === 'done');
  }

  travelDialogue(npc) {
    const g = this.game;
    if (npc.id.startsWith('bs_tena')) return this.bibliobus(npc);
    const naGajnu = npc.travel === 'gajna';
    const cilj = naGajnu ? GJ_SPAWN : GJ_POVRATAK_POLOJ;
    g.ui.openDialogue({
      npc,
      questTag: 'SKELA',
      lines: naGajnu
        ? ['Skela je spremna. Vozimo se nizvodno, do pašnjaka gdje rode hodaju među kravama.', 'Drži se sredine i ne laj na ribe. Uvrijede se.']
        : ['Natrag na Poloj? Uzvodno idemo sporije, ali stignemo.', 'Gajna te čeka kad god se poželiš vratiti.'],
      options: [
        { label: naGajnu ? 'Plovimo na Gajnu ⛴️' : 'Natrag na Poloj ⛴️', primary: true, action: () => {
          g.ui.closeDialogue();
          g.travelTo(npc.travel, { ...cilj, text: naGajnu ? 'Skela klizi niz Savu prema Gajni…' : 'Skela polako plovi uz Savu prema Poloju…', icon: '⛴️' });
        } },
        { label: 'Kasnije', action: () => g.ui.closeDialogue() },
      ],
    });
    return true;
  }

  bibliobus(npc) {
    const g = this.game;
    const onamo = npc.travel === 'basne';
    const cilj = onamo ? BS_SPAWN : BS_POVRATAK;
    g.ui.openDialogue({
      npc,
      questTag: 'BIBLIOBUS',
      lines: onamo
        ? ['Bibliobus vozi u Dolinu basni. Tamo životinje pričaju, a ljudi za promjenu slušaju.', 'Sjedni do prozora. Knjige ne grizi, one su za čitanje!']
        : ['Natrag u Brod? Može. Knjige se i tamo već vesele.', 'Dolina te čeka kad god se poželiš vratiti.'],
      options: [
        { label: onamo ? 'Vozimo se u Dolinu basni 🚌' : 'Natrag u Brod 🚌', primary: true, action: () => {
          g.ui.closeDialogue();
          g.travelTo(npc.travel, { ...cilj, text: onamo ? 'Tuu-tuu! Bibliobus juri uz Savu prema Davoru…' : 'Bibliobus se vraća u Brod, a knjige poskakuju…', icon: '🚌' });
        } },
        { label: 'Kasnije', action: () => g.ui.closeDialogue() },
      ],
    });
    return true;
  }

  interactions() {
    const g = this.game;
    const out = [];
    const blizu = (p, r) => {
      const d = Math.hypot(g.pos.x - p.x, g.pos.z - p.z);
      return d < r ? d : null;
    };
    if (g.region === 'brod') {
      const d = blizu(KN_KNJIGA, 2.2);
      if (d != null) {
        out.push(this.flags.st_otvoren
          ? { d, prompt: 'uđi u knjigu', run: () => this.uKnjigu() }
          : { d, prompt: 'pogledaj knjigu', run: () => g.ui.openDialogue({ npc: { name: 'Stara knjiga', emoji: '📖' }, questTag: 'PRIČE IZ DAVNINE', lines: ['Korice su lijepe, ali unutra nedostaju stranice.', 'Knjižničarka Zlata sigurno zna što se dogodilo.'] }) });
      }
    } else if (g.region === 'stribor') {
      const d = blizu(ST_IZLAZ, 2.4);
      if (d != null) out.push({ d, prompt: 'vrati se u Brod kroz knjigu', run: () => g.travelTo('brod', { ...KN_POVRATAK, text: 'Stranice šušte, a iza njih miriše Brod…', icon: '📖' }) });
    } else if (g.region === 'gajna') {
      for (const p of GJ_PLOCE) {
        const d = blizu(p, 2.4);
        if (d != null) out.push({ d, prompt: 'pročitaj ploču', run: () => g.ui.openDialogue({ npc: { name: 'Poučna ploča', emoji: '📜' }, questTag: 'ZANIMLJIVOST', lines: p.tekst }) });
      }
    }
    return out;
  }

  uKnjigu() {
    this.game.travelTo('stribor', { ...ST_SPAWN, text: 'Slova svijetle, stranica se otvara poput vrata…', icon: '📖' });
  }

  /** Nakon svakog dijela priče: tko i gdje daje sljedeći. */
  onQuest(q) {
    if (q.region === 'basne') {
      this.primijeni(false); // u Kolu basni stane novi kip
      if (q.id === 'bs_vecer') this.game.unlock('basne_vecer');
    }
    if (!q.lanac) return;
    const g = this.game;
    if (q.id === 'kn_vecer') {
      g.unlock('knjiga_cijela');
      return;
    }
    const quests = g.progress.quests || {};
    const dalje = KN_QUESTS.find((n) => !quests[n.id] && meetsRequire(n, g.progress));
    if (!dalje) return;
    const lik = NPC_BY_ID[dalje.giver];
    const kraj = REGION_INFO[dalje.region];
    setTimeout(() => {
      if (g.disposed) return;
      g.ui.toast({ icon: '📖', title: `Izgubljene stranice: ${dalje.lanac}. dio`, text: `„${dalje.title}”. ${lik.name} te čeka (${kraj.icon} ${kraj.short}).${g.regionUnlocked(dalje.region) ? '' : ` ${g.kakoDo(dalje.region)}`}`, kind: 'quest', ms: 9000 });
    }, 2600);
  }

  update(dt) {
    this.t += dt;
    const g = this.game;
    if (g.region === 'stribor' && this.vila) {
      this.vila.position.y = this.vilaY + Math.sin(this.t * 1.8) * 0.1;
      this.krila.forEach((k, i) => { k.rotation.y = (i ? -1 : 1) * (0.25 + Math.sin(this.t * 9) * 0.35); });
    }
    if (g.region !== 'brod') return;
    const k = g.worlds.brod?.kucaBrlic;
    if (!k) return;
    const otvorena = !!this.flags.st_otvoren;
    k.aura.visible = otvorena;
    if (otvorena) {
      k.aura.material.opacity = 0.55 + Math.sin(this.t * 2.4) * 0.25;
      k.knjiga.position.y = 1.12 + Math.sin(this.t * 1.6) * 0.06;
    }
    // u zadnjem dijelu priče svjetiljke se pale jedna po jedna
    const st = g.progress.quests.kn_vecer;
    const n = this.flags.kn_svjetla ? KN_SVJETILJKE.length : st?.status === 'active' && st.step === 0 ? (st.collected?.[0] || []).filter(Boolean).length : 0;
    if (n !== this.svjetala) {
      this.svjetala = n;
      k.setSvjetla(n);
    }
  }

  dispose() {
    this.game.worlds.brod?.kucaBrlic?.setSvjetla(0);
  }
}
