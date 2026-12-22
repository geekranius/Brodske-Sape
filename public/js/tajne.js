// Glasine i tajne: likovi u običnom razgovoru pričaju glasine o skrivenim mjestima
// u svim regijama. Glasina kaže kod čega i s koje strane; na mjestu njuh ([F]) otkrije
// zakopanu tajnu, a [E] je iskopa. Tajnu se može naći i bez glasine, samo njuškanjem.
import * as THREE from 'three';
import { keyText } from './ui.js';

import { TAJNE, TAJNA_BY_ID, TAJNA_NJUH, TAJNA_KRUG, tajnaKrug } from './tajne-sadrzaj.js';

export { TAJNE, TAJNA_BY_ID };

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class Tajne {
  constructor(game) {
    this.game = game;
    this.marks = new Map(); // id -> mesh (otkrivena, još neiskopana tajna)
    this.region = null;
  }

  get st() {
    const p = this.game.progress;
    p.tajne = p.tajne || { heard: [], found: [], seen: [] };
    p.tajne.heard = p.tajne.heard || [];
    p.tajne.found = p.tajne.found || [];
    p.tajne.seen = p.tajne.seen || [];
    return p.tajne;
  }

  isFound(t) {
    return this.st.found.includes(t.id);
  }

  // ------------------------------------------------------------ glasine u običnom razgovoru
  /** Glasina koju ovaj lik zna (ista za istog lika dok se ne nađe), ili null. */
  rumorFor(npc) {
    const g = this.game;
    const st = this.st;
    const region = npc.region || 'brod';
    const open = TAJNE.filter((t) => !st.found.includes(t.id) && (t.region === region || g.regionUnlocked?.(t.region)));
    if (!open.length) return null;
    // prvo neispričane iz iste regije, pa iz drugih otključanih
    const fresh = open.filter((t) => !st.heard.includes(t.id));
    const pool = fresh.filter((t) => t.region === region).length ? fresh.filter((t) => t.region === region) : fresh.length ? fresh : open;
    return pool[hashStr(npc.id) % pool.length];
  }

  /** Običan razgovor s likom: doda ponudu „Čuješ li kakve glasine?”. Vraća true ako je otvorio dijalog. */
  idleTalk(npc, lines) {
    const g = this.game;
    if (!npc || npc.kind === 'owl' || !npc.id || npc.id.startsWith('torbar')) return false;
    const t = this.rumorFor(npc);
    if (!t) return false;
    g.ui.openDialogue({
      npc,
      lines,
      options: [
        { label: 'Čuješ li kakve glasine? 👂', primary: true, action: () => this.tellRumor(npc, t) },
        { label: 'Doviđenja', action: () => g.ui.closeDialogue() },
      ],
    });
    return true;
  }

  tellRumor(npc, t) {
    const g = this.game;
    const st = this.st;
    const nova = !st.heard.includes(t.id);
    if (nova) st.heard.push(t.id);
    const gdje = t.region === (npc.region || 'brod') ? '' : ` (to je ${t.region === 'poloj' || t.region === 'ramarin' || t.region === 'dilj' ? 'na' : 'u'} ${{ brod: 'Brodu', poloj: 'Poloju', ramarin: 'Ramarinu', vinogorje: 'Vinogorju', dilj: 'Dilju' }[t.region]})`;
    g.ui.openDialogue({
      npc,
      questTag: 'GLASINA',
      lines: [`${t.glasina}${gdje}`, keyText('Kad dođeš blizu, njuši [F]. Ako je tajna tu, zasvijetlit će, a onda je iskopaj s [E].')],
      options: [{ label: nova ? 'Zapamti glasinu 📝' : 'Hvala!', primary: true, action: () => {
        g.ui.closeDialogue();
        if (nova) {
          g.ui.toast({ icon: '👂', title: `Glasina: ${t.name}`, text: 'Mjesto je označeno krugom na karti. Prati ga u traci zadataka.', kind: 'quest' });
          g.unlock('glasine');
          g.updateTracker();
          g.saveSoon();
        }
      } }],
    });
  }

  // ------------------------------------------------------------ njuh i kopanje
  /** Njuh: otkrije tajnu u blizini. Vraća true ako je njuh iskorišten. */
  onSniff() {
    const g = this.game;
    const st = this.st;
    let best = null;
    let bd = Infinity;
    for (const t of TAJNE) {
      if (t.region !== g.region || st.found.includes(t.id)) continue;
      const d = Math.hypot(g.pos.x - t.x, g.pos.z - t.z);
      if (d < TAJNA_NJUH && d < bd) { best = t; bd = d; }
    }
    if (!best) return false;
    if (!st.seen.includes(best.id)) st.seen.push(best.id);
    this.showMark(best);
    g.sniff = { x: best.x, z: best.z, fx: best.x, fz: best.z, until: g.time + 10, label: best.name };
    g.sniffRouteAt = 0;
    g.audio.tone?.(1046, 0.14, 'sine', 0.1);
    g.ui.toast({ icon: best.icon, title: 'Nešto je zakopano ovdje!', text: keyText(`${best.name}: ${Math.round(bd)} m odavde. Priđi svjetlucanju i pritisni [E].`) });
    g.saveSoon();
    return true;
  }

  showMark(t) {
    if (this.marks.has(t.id)) return;
    const g = this.game;
    const w = g.worlds[t.region];
    if (!w) return;
    const gy = w.groundHeight(t.x, t.z);
    const grp = new THREE.Group();
    grp.name = `tajna:${t.id}`;
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x7a5a3a }));
    mound.scale.y = 0.45;
    grp.add(mound);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 28), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    grp.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 6, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = 3;
    grp.add(beam);
    grp.position.set(t.x, gy, t.z);
    grp.userData.ring = ring;
    w.root.add(grp);
    this.marks.set(t.id, grp);
  }

  removeMark(id) {
    const m = this.marks.get(id);
    if (!m) return;
    m.parent?.remove(m);
    m.traverse((o) => {
      o.geometry?.dispose?.();
      o.material?.dispose?.();
    });
    this.marks.delete(id);
  }

  clearMarks() {
    for (const id of [...this.marks.keys()]) this.removeMark(id);
  }

  onRegion(prev, region) {
    this.clearMarks();
    // tajne koje je pas već nanjušio, a nije iskopao, ostaju vidljive
    for (const t of TAJNE) if (t.region === region && this.st.seen.includes(t.id) && !this.isFound(t)) this.showMark(t);
  }

  interactions() {
    const g = this.game;
    const out = [];
    for (const id of this.marks.keys()) {
      const t = TAJNA_BY_ID[id];
      if (!t || t.region !== g.region) continue;
      const d = Math.hypot(g.pos.x - t.x, g.pos.z - t.z);
      if (d < 2.4) out.push({ d, prompt: `iskopaj: ${t.name}`, run: () => this.dig(t) });
    }
    return out;
  }

  dig(t) {
    const g = this.game;
    const st = this.st;
    if (st.found.includes(t.id)) return;
    st.found.push(t.id);
    if (!st.heard.includes(t.id)) st.heard.push(t.id);
    this.removeMark(t.id);
    g.effects?.burst?.(new THREE.Vector3(t.x, g.pos.y + 0.6, t.z), 0xffce7a, 26, 3);
    g.audio.success?.();
    g.oprema?.nagradi('tajna');
    g.rewardSimple({ bones: t.bones, xp: t.xp, icon: t.icon, title: `Tajna: ${t.name} (${st.found.length}/${TAJNE.length})`, text: `${t.nalaz} Znaš li? ${t.fact}` });
    if (st.found.length >= 7) g.unlock('tajne_pola');
    if (st.found.length >= TAJNE.length) g.unlock('tajne_sve');
    g.updateTracker();
    g.saveSoon();
  }

  // ------------------------------------------------------------ praćenje i karta
  /** Najbliža čuta, a nepronađena glasina u ovoj regiji. */
  activeRumor() {
    const g = this.game;
    const st = this.st;
    let best = null;
    let bd = Infinity;
    for (const t of TAJNE) {
      if (t.region !== g.region || !st.heard.includes(t.id) || st.found.includes(t.id)) continue;
      const d = Math.hypot(g.pos.x - t.x, g.pos.z - t.z);
      if (d < bd) { best = t; bd = d; }
    }
    return best;
  }

  trackerItem() {
    const t = this.activeRumor();
    if (!t) return null;
    const g = this.game;
    const k = tajnaKrug(t);
    const d = Math.round(Math.hypot(g.pos.x - k.x, g.pos.z - k.z));
    const step = this.marks.has(t.id)
      ? keyText('Priđi svjetlucanju i pritisni [E] da iskopaš.')
      : d > TAJNA_KRUG ? `${t.glasina.split('.')[0]}. · ${d} m do kruga na karti` : keyText('Ovdje negdje! Njuši [F].');
    return { title: `👂 Glasina: ${t.name}`, step, progress: this.st.found.length / TAJNE.length };
  }

  minimapDots() {
    const g = this.game;
    const st = this.st;
    const out = [];
    for (const t of TAJNE) {
      if (t.region !== g.region || st.found.includes(t.id)) continue;
      if (this.marks.has(t.id)) out.push({ x: t.x, z: t.z, kind: 'lost' });
      else if (st.heard.includes(t.id)) out.push({ ...tajnaKrug(t), kind: 'lost' });
    }
    return out;
  }

  update() {
    const t = performance.now() / 1000;
    for (const m of this.marks.values()) {
      const r = m.userData.ring;
      if (r) r.material.opacity = 0.45 + Math.sin(t * 3) * 0.25;
    }
  }

  dispose() {
    this.clearMarks();
  }
}
