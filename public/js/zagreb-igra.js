// Zagreb u igri: teleporteri, adventski štandovi, tramvaj, uspinjača, klizanje u Ledenom parku i
// zimski sumrak u kojem lampice svijetle. Svijet: zagreb.js, podaci: zagreb-sadrzaj.js.
import * as THREE from 'three';
import { jeBozic } from './bozic-podaci.js';
import { STANDOVI_ZG, STANDOVI_BROD, ZG_FAST_TRAVEL } from './zagreb-sadrzaj.js';
import { ZG } from './zagreb-teren.js';
import { TREATS } from './content.js';
import { UKRASI, UKRASI_PAS, kupiKostima } from './ukrasi-podaci.js';
import { REKVIZITI, ADVENT_IDS } from './advent-podaci.js';
import { danasnjiDan } from './nagrade.js';
import { energijaPoslastice } from './energija.js';
import { ponoc, jos } from './docek-podaci.js';
import { tocnoSada } from './tocan-sat.js';

const SUMRAK = 0.5; // za blagdane je u gradu uvijek plavi sat: tada lampice najljepše svijetle
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const VOZNJA = ['zg_trg', 'zg_zrinjevac', 'zg_strossmayerov', 'zg_tomislavac', 'zg_cvjetni'];
const v = new THREE.Vector3();

/** Kupljeno danas po štandu: { dan, n: { 'fritule:0': 2 } } */
export function popraviAdvent(s, dan) {
  const o = s && typeof s === 'object' && s.dan === dan ? s : {};
  return { dan, n: o.n && typeof o.n === 'object' ? { ...o.n } : {} };
}

export class Zagreb {
  constructor(game) {
    this.g = game;
    this.w = game.worlds.zagreb;
    this.sat = 0;
    this.stand = null;
    this.klizi = new THREE.Vector3();
    this.prije = new THREE.Vector3();
    game.progress.advent = popraviAdvent(game.progress.advent, danasnjiDan());
    this.modal = document.getElementById('trgovciModal');
    this.klik = (e) => {
      const b = e.target.closest?.('[data-adv]');
      if (b) this.kupi(Number(b.dataset.adv));
    };
    this.modal?.addEventListener('click', this.klik);
    if (this.w?.zivot) this.w.zivot.zvoni = (x, z) => {
      const d = Math.hypot(x - game.pos.x, z - game.pos.z);
      if (d < 30) [0, 0.22].forEach((q) => game.audio.tone?.(1568, 0.35, 'triangle', 0.09 * (1 - d / 30), q));
    };
    if (game.region === 'zagreb') this.onRegion(null, 'zagreb');
  }
  dispose() {
    this.modal?.removeEventListener('click', this.klik);
  }

  onRegion(prije, region) {
    const g = this.g;
    if (region === 'zagreb') {
      g.setFlag('visitedZagreb');
      g.unlock('zg_gost');
      this.svjetlo();
      this.prije.copy(g.pos);
    } else if (prije === 'zagreb') {
      g.skyRig?.setTama(null);
      this.w?.napusti();
    }
  }
  svjetlo() {
    const rig = this.g.skyRig;
    if (!rig || !this.w) return;
    const bl = jeBozic();
    const mrak = this.g.docek?.mrak || 0;
    const zeli = bl ? SUMRAK + (0.86 - SUMRAK) * mrak : null;
    if (zeli !== null || rig.zadanaTama !== null) rig.setTama(zeli === null ? null : Math.max(zeli, this.g.zvijezde?.tama || 0));
    this.w.noc = Math.min(1, rig.tama * 1.75);
  }

  // ------------------------------------------------------------ [E]
  interactions() {
    const g = this.g;
    if (g.region !== 'zagreb' || g.mounted) return [];
    const { x, z } = g.pos;
    const out = [];
    for (const p of this.w.advent.portali) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < 2.6) out.push({ d, prompt: `prođi kroz vrata · ${p.ime}`, run: () => this.portal(p) });
    }
    for (const [mj, dalje, kamo] of [[ZG.uspDolje, 'vozi se uspinjačom na Gornji grad', { x: -161.6, z: -82.6, ry: -Math.PI / 2 }], [ZG.uspGore, 'vozi se uspinjačom na Ilicu', { x: -164, z: -39.5, ry: 0 }]]) {
      const d = Math.hypot(x - mj.x, z - mj.z);
      if (d < 7) out.push({ d: d - 1.5, prompt: dalje, run: () => this.uspinjaca(kamo) });
    }
    for (const T of this.w.zivot.tramvaji) {
      if (!T.vidljiv || !T.stoji) continue;
      const d = Math.min(...T.clanci.filter((c) => c.visible).map((c) => Math.hypot(x - c.position.x, z - c.position.z)));
      if (d < 3.6) out.push({ d: Math.max(1.2, d), prompt: 'uđi u tramvaj', run: () => this.vozi() });
    }
    return out;
  }
  portal(p) {
    this.g.audio.tone?.(330, 0.6, 'sine', 0.08, 0, 500);
    this.g.travelTo(p.kamo.region, { ...p.kamo, name: p.ime, icon: '🌀', text: `Vrata zasvijetle i pas je već tamo: ${p.ime}…` });
  }
  uspinjaca(kamo) {
    this.g.travelTo('zagreb', { ...kamo, name: 'uspinjača', icon: '🚡', text: 'Uspinjača klizi preko Tomićeve ulice. Šezdeset i šest metara čiste romantike…' });
    this.g.unlock('zg_uspinjaca');
  }
  /** Vozač ili tramvaj na stajalištu: kamo ćemo? */
  vozi(npc = { name: 'Plavi tramvaj', emoji: '🚋' }) {
    const g = this.g;
    g.ui.openDialogue({
      npc, questTag: 'TRAMVAJ',
      lines: ['Din-din! Kamo te vozim? Psi se voze besplatno.'],
      options: [
        ...VOZNJA.map((id) => ZG_FAST_TRAVEL.find((f) => f.id === id)).filter((f) => Math.hypot(f.x - g.pos.x, f.z - g.pos.z) > 40).slice(0, 4).map((f, i) => ({
          label: `${f.icon} ${f.name}`, primary: !i, action: () => { g.ui.closeDialogue(); g.travelTo('zagreb', { x: f.x, z: f.z, ry: f.ry, name: f.name, icon: '🚋', text: `Tramvaj zvoni i kreće: ${f.name}…` }); },
        })),
        { label: 'Ostajem ovdje', action: () => g.ui.closeDialogue() },
      ],
    });
  }

  // ------------------------------------------------------------ likovi
  razgovor(npc) {
    const g = this.g;
    if (npc.tramvaj) {
      this.vozi(npc);
      return true;
    }
    if (npc.id === 'zg_tin_zg' || npc.vodicZg) {
      if (npc.vodicZg && g.activeQuests().some((q) => q.giver === npc.id)) return false;
      g.ui.openDialogue({
        npc, lines: [g.novaRecenica(npc.id, npc.idle)],
        options: [
          { label: '🌀 Vodi me do teleportera', primary: true, action: () => { g.ui.closeDialogue(); g.travelTo('zagreb', { ...ZG_FAST_TRAVEL.find((f) => f.id === 'zg_portali'), text: 'Preko Trga, kraj Manduševca, pa na Europski trg…', icon: '🌀' }); } },
          { label: '🗺️ Pokaži mi kartu', action: () => { g.ui.closeDialogue(); g.openMap(true); } },
          { label: 'Idem {sam|sama} istraživati', action: () => g.ui.closeDialogue() },
        ].map((o) => ({ ...o, label: g.ui.rod ? g.ui.rod(o.label) : o.label })),
      });
      return true;
    }
    if (!npc.advent || !jeBozic()) return false;
    if (npc.docek) {
      const s = g.docek?.sl;
      const do0 = ponoc(tocnoSada()) - tocnoSada();
      g.ui.openDialogue({
        npc, questTag: 'DOČEK',
        lines: [
          g.novaRecenica(npc.id, npc.idle),
          g.docek?.pr ? 'Upravo lete! Digni glavu i pritisni gumb za pogled u nebo.' : s ? `Sljedeći let dronova je za ${jos(s.od - tocnoSada())}.${do0 > 0 ? ` Do ponoći u staroj godini ostalo je još ${jos(do0)}.` : ''}` : 'Dronovi su se vratili kući na punjenje. Vidimo se iduće zime!',
        ],
        options: [
          { label: '🎉 Pokaži što prodaješ', primary: true, action: () => { g.ui.closeDialogue(); this.otvori(npc); } },
          { label: 'Hvala!', action: () => g.ui.closeDialogue() },
        ],
      });
      return true;
    }
    this.otvori(npc);
    return true;
  }

  // ------------------------------------------------------------ štand
  otvori(npc) {
    this.stand = npc.advent;
    this.npc = npc;
    this.recenica = npc.idle[Math.floor(Math.random() * npc.idle.length)];
    this.g.ui.closeAllModals();
    this.crtaj();
    this.g.ui.showModal('trgovciModal');
  }
  get S() {
    return STANDOVI_ZG[this.stand] || STANDOVI_BROD[this.stand];
  }
  get kupljeno() {
    const dan = danasnjiDan();
    if (this.g.progress.advent?.dan !== dan) this.g.progress.advent = popraviAdvent(null, dan);
    return this.g.progress.advent.n;
  }
  /** Zašto se sada ne može kupiti, ili ''. */
  zasto(i) {
    const g = this.g;
    const [vrsta, id, cijena, dan] = this.S.roba[i];
    if (vrsta === 'u' && g.ukrasi?.ima(id)) return 'već ga imaš';
    if (vrsta === 'r' && g.docek?.st.rekviziti.includes(id)) return 'već ga imaš';
    if (vrsta === 't' && (this.kupljeno[`${this.stand}:${i}`] || 0) >= dan) return 'za danas dosta, vrati se sutra';
    if ((g.progress.bones || 0) < cijena) return `fali ti još ${cijena - (g.progress.bones || 0)} 🦴`;
    return '';
  }
  kupi(i) {
    const g = this.g;
    const r = this.S?.roba[i];
    if (!r || !jeBozic()) return;
    const ne = this.zasto(i);
    if (ne) {
      g.audio.error();
      g.ui.toast({ icon: '🛒', title: ne, text: '' });
      return;
    }
    const [vrsta, id, cijena] = r;
    if (vrsta === 't') {
      if (!g.addTreat(id, 1)) return; // torba je puna: ništa se ne plaća
      g.progress.bones -= cijena;
      const k = `${this.stand}:${i}`;
      this.kupljeno[k] = (this.kupljeno[k] || 0) + 1;
      const st = g.docek?.st;
      if (st && !st.jela.includes(id)) {
        st.jela.push(id);
        if (st.jela.filter((x) => ADVENT_IDS.includes(x)).length >= 10) g.unlock('zg_sladokusac');
      }
    } else if (vrsta === 'u') {
      const greska = kupiKostima(g.ukrasi.st, g.progress, id, true);
      if (greska) return void g.ui.toast({ icon: '🛒', title: UKRASI[id].name, text: greska });
      g.ukrasi.st.nosi[UKRASI_PAS[id].utor] = id;
      g.ukrasi.spremi?.();
      g.obuci();
      g.audio.success();
      g.ui.toast({ icon: UKRASI[id].icon, title: `Novi ukras: ${UKRASI[id].name}`, text: 'Tvoj pas ga već nosi.' });
    } else {
      g.progress.bones -= cijena;
      g.docek.dodajRekvizit(id);
      g.audio.success();
      g.ui.toast({ icon: REKVIZITI[id].icon, title: REKVIZITI[id].ime, text: 'Nađi ga pod Pokreti (🎭), gdje je sve za slavlje.' });
    }
    g.effects.burst(v.copy(g.pos).setY(g.pos.y + 1), 0xffe27a, 14, 2.6, { floor: g.pos.y });
    g.updateHud(true);
    g.saveSoon();
    this.crtaj();
  }
  crtaj() {
    const g = this.g;
    const S = this.S;
    const kartice = S.roba.map(([vrsta, id, cijena, dan], i) => {
      const o = vrsta === 't' ? TREATS[id] : vrsta === 'u' ? UKRASI[id] : REKVIZITI[id];
      const ime = o.name || o.ime;
      const opis = vrsta === 't' ? `${o.desc}${energijaPoslastice(id)}` : vrsta === 'u' ? `Ukras: ${o.opis}` : `Rekvizit: ${o.opis}`;
      const ne = this.zasto(i);
      const ostalo = vrsta === 't' ? `danas još ${dan - (this.kupljeno[`${this.stand}:${i}`] || 0)}` : 'ostaje ti zauvijek';
      return `<div class="trgP"><b>${o.icon} ${esc(ime)}</b><small>${esc(opis)}</small><button type="button" class="dogGumb" data-adv="${i}" ${ne ? 'disabled' : ''}>${`Kupi · ${cijena} 🦴`}</button><em>${ne || ostalo}</em></div>`;
    }).join('');
    document.getElementById('trgovciNaslov').textContent = `${S.icon} ${S.ime}`;
    this.modal.querySelector('#trgovciBody').innerHTML = g.ui.rod(`<div class="trgIznosi"><span>🦴 <b>${g.progress.bones || 0}</b> kostiju</span></div><p class="trgRec">${esc(this.npc.name)}: „${this.recenica}”</p><div class="trgPonude">${kartice}</div><p class="dogZet">🎄 Samo dok traje Advent, do 6. siječnja.</p>`);
  }

  // ------------------------------------------------------------ karta
  minimapDots() {
    if (this.g.region !== 'zagreb') return [];
    const { x, z } = this.g.pos;
    const blizu = (p) => Math.hypot(p.x - x, p.z - z) < 90;
    const out = [{ x: 84, z: -14, kind: 'dog', icon: '🌀' }, { x: ZG.uspDolje.x, z: ZG.uspDolje.z, kind: 'dog', icon: '🚡' }];
    if (this.w.blagdan) {
      out.push({ ...ZG.bor, kind: 'dog', icon: '🎄' }, { ...ZG.led, kind: 'dog', icon: '⛸️' });
      for (const s of Object.values(STANDOVI_ZG)) out.push({ x: s.x, z: s.z, kind: 'dog', icon: s.icon });
    }
    for (const T of this.w.zivot.tramvaji) if (T.vidljiv) out.push({ x: T.x, z: T.z, kind: 'dog', icon: '🚋' });
    return out.filter(blizu);
  }

  // ------------------------------------------------------------ svaka slika
  update(dt) {
    const g = this.g;
    if (g.region !== 'zagreb' || !this.w) return;
    const w = this.w;
    this.sat -= dt;
    if (this.sat <= 0) {
      this.sat = 1;
      w.blagdan = jeBozic();
      w.advent.sudari(w.blagdan);
    }
    this.svjetlo();
    const l = w.zivot.igraci;
    l.length = 0;
    l.push(g.pos);
    for (const r of g.remotes.values()) if (r.region === 'zagreb' && r.mesh.visible) l.push(r.mesh.position);
    this.klizanje(dt);
  }
  /** Na ledu zalet nosi psa i kad pusti tipku. */
  klizanje(dt) {
    const g = this.g;
    const p = g.pos;
    const naLedu = this.w.blagdan && g.grounded && this.w.advent.naLedu?.(p.x, p.z);
    if (naLedu && dt > 0) {
      const vx = (p.x - this.prije.x) / dt;
      const vz = (p.z - this.prije.z) / dt;
      const jako = Math.hypot(vx, vz);
      if (jako > 25) this.klizi.set(0, 0, 0); // premješten, ne trčao
      else if (jako > this.klizi.length() * 0.9) this.klizi.set(vx, 0, vz);
      else {
        this.klizi.multiplyScalar(Math.exp(-dt * 0.75));
        const x = p.x + (this.klizi.x - vx) * dt * 0.92;
        const z = p.z + (this.klizi.z - vz) * dt * 0.92;
        if (this.klizi.lengthSq() > 0.1 && !this.w.isBlocked(x, z, 0.42, p.y)) {
          p.x = x;
          p.z = z;
          p.y = Math.max(p.y, this.w.groundHeight(x, z));
          if (Math.random() < dt * 14) g.effects.cestica({ x, y: p.y + 0.08, z, vx: -this.klizi.x * 0.1, vy: 0.9, vz: -this.klizi.z * 0.1, life: 0.6, boja: 0xe8f6ff, size: 0.12, gravity: 3 });
        } else this.klizi.set(0, 0, 0);
      }
    } else this.klizi.set(0, 0, 0);
    this.prije.copy(p);
  }
}
