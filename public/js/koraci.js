// Novi tipovi koraka u questovima:
//  izbor   — odluka u razgovoru s posljedicom (ili jedan točan odgovor, uz savjet kad pogriješi)
//  donesi  — lik traži stvari koje pas stvarno mora imati; predajom nestanu iz torbe ili kolica
//  dostava — paket s mjesta A na mjesto B prije isteka vremena; ako ne stigne, uzme novi
// Ovdje je i `daj` (mali dar na kraju koraka) te rečenice kojima se likovi sjete odluka.
import * as THREE from 'three';
import { PAMTI } from './questovi-dodatak.js';
import { opisStvari, gdjeNabaviti } from './trznice-logika.js';
import { createSpotMarker, createBeacon } from './models.js';
import { ROBA } from './trznice-sadrzaj.js';
import { oduzmi } from './gradnja-logika.js';
import { RECEPTI } from './gradnja-podaci.js';

const DOHVAT = 2.7;

export class Koraci {
  constructor(game) {
    this.g = game;
    this.nosi = null; // dostava u tijeku: { questId, stepIndex, step, left }
    this.zadnji = null; // zadnje mjesto psa (teleport prekida dostavu)
    this.trackerAt = 0;
  }

  // ------------------------------------------------------------ razgovor (izbor, donesi)
  /** Vrati true ako je korak preuzeo razgovor s ovim likom. */
  razgovor(npc, q, st, step) {
    if ((step.npc || q.giver) !== npc.id) return false;
    if (step.type === 'izbor') this.izbor(npc, q, st, step);
    else if (step.type === 'donesi') this.donesi(npc, q, st, step);
    else return false;
    return true;
  }

  izbor(npc, q, st, step) {
    const g = this.g;
    const stepIndex = st.step;
    // dok je razgovor otvoren, korak se ne smije završiti dvaput
    const jos = () => st.status === 'active' && st.step === stepIndex;
    g.ui.openDialogue({
      npc,
      questTag: step.opcije.some((o) => o.krivo) ? 'RAZMISLI' : 'TVOJA ODLUKA',
      odluka: true,
      lines: step.lines,
      options: step.opcije.map((o, i) => ({
        label: o.label,
        action: () => {
          g.ui.closeDialogue();
          if (!jos()) return;
          if (o.krivo) {
            g.audio.ui();
            g.ui.openDialogue({ npc, questTag: 'HM…', lines: [o.krivo], options: [
              { label: 'Razmislit ću još', primary: true, action: () => { g.ui.closeDialogue(); this.izbor(npc, q, st, { ...step, lines: step.lines.slice(-1) }); } },
              { label: 'Vratit ću se', action: () => g.ui.closeDialogue() },
            ] });
            return;
          }
          let gotovo = false;
          const zavrsi = () => {
            if (gotovo || !jos()) return;
            gotovo = true;
            st.izbor = { ...(st.izbor || {}), [stepIndex]: i };
            if (o.setFlag) g.setFlag(o.setFlag);
            this.daj(o.nagrada);
            g.finishStep(q.id);
          };
          g.ui.openDialogue({ npc, questTag: 'TVOJA ODLUKA', lines: o.odgovor, onClose: zavrsi, options: [{ label: 'Dogovoreno', primary: true, action: () => { g.ui.closeDialogue(); zavrsi(); } }] });
        },
      })),
    });
  }

  ima(t) {
    if (t.kind === 'roba') return this.g.trznice?.s.roba[t.id] || 0;
    if (t.kind === 'dv') return this.g.gradnja?.st.res[t.id] || 0; // resursi iz Šapne torbe
    return this.g.zanat.count(t.kind, t.id);
  }

  fali(step) {
    return step.treba.filter((t) => this.ima(t) < t.n);
  }

  /** Najbliže mjesto gdje pas u Divljini skuplja ono što mu za predaju fali, ili null (tada strelica vodi do lika). */
  gdjeSkupiti(step) {
    const g = this.g;
    const { gradnja } = g;
    if (g.region !== 'divljina' || !gradnja?.sakupljanje) return null;
    if (this.skupi?.step === step && g.time - this.skupi.at < 1.5 && g.time >= this.skupi.at) return this.skupi.t;
    const { res } = gradnja.st;
    let t = null;
    const f = this.fali(step).find((x) => x.kind === 'dv');
    if (f) {
      // ono što se izrađuje traži se preko sastojaka
      const r = RECEPTI.find((x) => x.daje?.[f.id]);
      const id = r ? Object.keys(r.iz).find((k) => (res[k] || 0) < r.iz[k]) : f.id;
      const m = id && gradnja.sakupljanje.nadji(id);
      if (m?.x != null) t = { x: m.x, z: m.z, label: m.tekst };
    }
    this.skupi = { step, at: g.time, t };
    return t;
  }

  donesi(npc, q, st, step) {
    const g = this.g;
    const stepIndex = st.step;
    const fali = this.fali(step);
    if (fali.length) {
      const popis = step.treba.map((t) => { const o = opisStvari(t.kind, t.id); return `${o.icon} ${o.name} ${Math.min(this.ima(t), t.n)}/${t.n}`; }).join(', ');
      g.ui.openDialogue({ npc, questTag: 'TREBA', lines: [`Još mi treba: ${popis}.`, gdjeNabaviti(fali[0].kind, fali[0].id)], options: [
        { label: 'Razumijem', primary: true, action: () => g.ui.closeDialogue() },
        ...(npc.trznica ? [{ label: '🧺 Otvori tržnicu', action: () => { g.ui.closeDialogue(); g.trznice.razgovor(npc); } }] : []),
      ] });
      return;
    }
    g.ui.openDialogue({
      npc,
      questTag: 'PREDAJA',
      lines: step.lines || ['Baš to mi je trebalo!'],
      options: [{ label: `Predaj ${step.treba.map((t) => `${opisStvari(t.kind, t.id).icon} ×${t.n}`).join(' ')}`, primary: true, action: () => {
        g.ui.closeDialogue();
        if (st.step !== stepIndex || this.fali(step).length) return;
        for (const t of step.treba) this.uzmi(t);
        g.finishStep(q.id);
      } }],
    });
  }

  uzmi(t) {
    if (t.kind === 'roba') oduzmiRobu(this.g.trznice.s, t.id, t.n);
    else if (t.kind === 'dv') {
      oduzmi(this.g.gradnja.st.res, { [t.id]: t.n });
      this.g.gradnja.spremi();
    } else this.g.zanat.take(t.kind, t.id, t.n);
  }

  /** Dar uz korak ili odluku: kosti, XP, poslastica, materijal, roba, ugled. */
  daj(n) {
    if (!n) return;
    const g = this.g;
    const parts = [];
    if (n.bones) {
      g.progress.bones = (g.progress.bones || 0) + n.bones;
      parts.push(`+${n.bones} 🦴`);
    }
    if (n.xp) {
      g.addXp(n.xp);
      parts.push(`+${n.xp} XP`);
    }
    for (const [id, k] of Object.entries(n.mats || {})) {
      g.zanat.put('mat', id, k);
      parts.push(`${opisStvari('mat', id).icon} ×${k}`);
    }
    for (const [id, k] of Object.entries(n.roba || {})) {
      g.trznice?.dajRobu(id, k);
      parts.push(`${ROBA[id].icon} ${ROBA[id].name} ×${k}`);
    }
    for (const [r, k] of Object.entries(n.ugled || {})) g.trznice?.dodajUgled(r, k);
    if (n.ugled) parts.push('🤝 ugled na tržnici');
    if (n.treat) g.addTreat(n.treat, n.qty || 1);
    if (parts.length) g.ui.toast({ icon: '🎁', title: 'Dobivaš', text: parts.join(', ') });
    g.updateHud(true);
    g.saveSoon();
  }

  /** Rečenica kojom se lik sjeti jedne od prošlih odluka (ili null). */
  sjecanje(npc) {
    const l = (PAMTI[npc.id] || []).filter(([f]) => this.g.progress.flags?.[f]);
    return l.length ? l[Math.floor(Math.random() * l.length)][1] : null;
  }

  // ------------------------------------------------------------ dostava
  vizuali(q, step, stepIndex) {
    const g = this.g;
    const nosi = this.nosi?.questId === q.id && this.nosi.stepIndex === stepIndex;
    const p = nosi ? step.do : step.od;
    const m = nosi ? createBeacon(0x7ac77d) : createSpotMarker(step.label, 0xffa04a);
    m.position.set(p.x, g.world.groundHeight(p.x, p.z), p.z);
    g.scene.add(m);
    g.objectiveGroups.push(m);
  }

  aktivne() {
    const g = this.g;
    const out = [];
    for (const q of g.activeQuests()) {
      const i = g.progress.quests[q.id].step;
      const step = q.steps[i];
      if (step?.type === 'dostava' && (step.region || q.region || 'brod') === g.region) out.push({ q, step, i });
    }
    return out;
  }

  cilj(q, step) {
    const nosi = this.nosi?.questId === q.id;
    return nosi ? { x: step.do.x, z: step.do.z, label: `${step.label}: cilj` } : { x: step.od.x, z: step.od.z, label: `uzmi: ${step.label}` };
  }

  interactions() {
    const g = this.g;
    if (this.nosi) return null;
    const out = [];
    for (const { q, step, i } of this.aktivne()) {
      const d = Math.hypot(g.pos.x - step.od.x, g.pos.z - step.od.z);
      if (d < DOHVAT) out.push({ d: d - 0.01, prompt: `uzmi · ${step.icon || '📦'} ${step.label} (${step.vrijeme} s)`, run: () => this.kreni(q, step, i) });
    }
    return out;
  }

  kreni(q, step, stepIndex) {
    const g = this.g;
    this.nosi = { questId: q.id, stepIndex, step, left: step.vrijeme };
    this.zadnji = { x: g.pos.x, z: g.pos.z };
    g.selectQuest(q.id, true);
    g.audio.pickup();
    g.ui.toast({ icon: step.icon || '📦', title: `Trči! ${step.vrijeme} sekundi`, text: `Nosiš: ${step.label}. Prati strelicu do zelenog svjetla. Stigneš li prije pola vremena, čeka te ⚡ nagrada!`, kind: 'quest' });
    g.refreshQuestVisuals();
    g.updateTracker();
  }

  prekini(razlog) {
    const n = this.nosi;
    if (!n) return;
    this.nosi = null;
    const g = this.g;
    g.audio.error();
    g.ui.toast({ icon: '⏱️', title: n.step.propalo || 'Nije stiglo na vrijeme', text: razlog || `Bez brige! Vrati se po novi paket (${n.step.label}) i pokušaj opet. Trči cijelim putem.`, ms: 7000 });
    g.refreshQuestVisuals();
    g.updateTracker();
  }

  trackerItem() {
    const n = this.nosi;
    if (!n) return null;
    return { title: `${n.step.icon || '📦'} Dostava: ${n.step.label}`, step: `⏱️ ${Math.ceil(n.left)} s · trči do zelenog svjetla`, progress: n.left / n.step.vrijeme };
  }

  onRegion() {
    if (this.nosi) this.prekini('Dostava ide samo pješice. Vrati se po novi paket.');
  }

  update(dt) {
    const n = this.nosi;
    if (!n) return;
    const g = this.g;
    const st = g.progress.quests[n.questId];
    if (!st || st.status !== 'active' || st.step !== n.stepIndex) {
      this.nosi = null;
      return;
    }
    const skok = Math.hypot(g.pos.x - this.zadnji.x, g.pos.z - this.zadnji.z);
    this.zadnji = { x: g.pos.x, z: g.pos.z };
    if (skok > 12) return this.prekini('Dostava ide samo pješice, bez karte. Vrati se po novi paket.');
    // stoji u razgovoru ili na karti: vrijeme ne teče
    if (!g.ui.dialogueOpen && !g.ui.modalOpen) n.left -= dt;
    const c = n.step.do;
    if (Math.hypot(g.pos.x - c.x, g.pos.z - c.z) <= (n.step.r || 3)) {
      this.nosi = null;
      g.effects.confetti(new THREE.Vector3(c.x, g.world.groundHeight(c.x, c.z) + 1.2, c.z));
      const ostalo = Math.max(1, Math.round(n.left));
      if (n.left >= n.step.vrijeme / 2) {
        g.effects.fireworks?.(new THREE.Vector3(c.x, g.world.groundHeight(c.x, c.z) + 3, c.z));
        g.ui.toast({ icon: '⚡', title: 'Munjevito!', text: `Ostalo je čak ${ostalo} s. Za takvu brzinu ide dodatna nagrada.` });
        this.daj({ bones: 25, xp: 20 });
      } else g.ui.toast({ icon: '⏱️', title: 'Na vrijeme!', text: `Ostalo je još ${ostalo} s.` });
      g.finishStep(n.questId);
      return;
    }
    if (n.left <= 0) return this.prekini();
    if (n.left < 6 && Math.ceil(n.left) !== n.tik) {
      n.tik = Math.ceil(n.left);
      g.audio.tone(720, 0.05, 'square', 0.05);
    }
    if (g.time - this.trackerAt > 0.5) {
      this.trackerAt = g.time;
      g.updateTracker();
    }
  }
}

function oduzmiRobu(s, id, n) {
  s.roba[id] = (s.roba[id] || 0) - n;
  if (s.roba[id] <= 0) delete s.roba[id];
}
