// Pohodi čopora kod igrača: prozor ekipe (predvorje), ulazak u pohod, HUD, padovi i udarci, nagrade.
// Zagonetke rješava i nagrađuje domaćin (pohod-ekipe.js, pohod-logika.js). Ovdje se samo prikazuje
// njegovo stanje i javlja ono što zna samo ovaj uređaj: pao sam, zahvatio me valjak ili val.
import * as THREE from 'three';
import { LEVELS, DOG_BY_ID, ITEMS } from './content.js';
import { POHOD_ULAZ, PREDVORJE_SPAWN, PREDVORJE_IZLAZ, PREDVORJE_PLOCA, PORTALI, POHOD_BOJE, POHOD_NALAZI } from './pohod-sadrzaj.js';
import {
  VRSTE, TEME, MIJENE, ZAGONETKE, NAJMANJE, NAJVISE, IZAZOV_MAX, JAMA_Y, KAMEN_R, VALJAK_R, TEME_TAMNICA,
  slozi, mjestoUlaska, lokalno, globalno, tlo, valjakX, sobaNa, nagrada, tezina, SMJER,
} from './pohod-logika.js';
import { KLASE, KLASE_IDS, RANG_MAX, klasaZa, rangKlase, doRanga, srecaKlasa } from './klase.js';
import { POMOCNICI, POMOCNICI_IDS, NAJAM_MS, NAJVISE_POMOCNIKA, cijenaNajma, vrijediJos, pasPomocnik } from './pomocnici.js';
import { PomocniciUPredvorju } from './pomocnici-svijet.js';
import { ATTR_IDS } from './fx.js';
import { keyText } from './ui.js';
import { today } from './tamnica.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const css = (n) => `#${n.toString(16).padStart(6, '0')}`;
const mmss = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
// ime pomoćnika je u rječniku, ime igrača nije
const imePsa = (c) => POMOCNICI[c.bot]?.ime || c.ime;
// „još 5 h” na kartici unajmljenog psa
const jos = (ms) => (ms >= 3600000 ? `još ${Math.ceil(ms / 3600000)} h` : `još ${Math.max(1, Math.ceil(ms / 60000))} min`);
const TEZINA = [[0.2, 'Lagano', '#7fdc6a'], [0.4, 'Srednje', '#ffd23f'], [0.65, 'Teško', '#ff9d4a'], [2, 'Vrlo teško', '#ff6b5c']];
const opisTezine = (razina, izazov) => TEZINA.find(([d]) => tezina(razina, izazov) < d);
const CUVAR_IGRE = {
  krug: ['⭕', 'Svi u krug!', 'Skupite se u žutom krugu prije nego što se zatvori.'],
  rasprsi: ['⭐', 'Raspršite se!', 'Svatko na svoju zvjezdicu. Tvoja ima zraku svjetla.'],
  zvona: ['🔔', 'Pjesma za čuvara!', 'Svaki pas do jednog zvona, pa svi zalajte ([B]) u isti tren.'],
  val: ['🌊', 'Val!', 'Skoči ([Skok]) kad val stigne do tebe.'],
  kamenje: ['☄️', 'Pazi, pada!', 'Bježi iz crvenih krugova.'],
};

export function noviPohodi() {
  return { izazov: 0, n: 0, dan: '', danas: 0, teme: [], rek: {}, kl: '', kn: {}, najam: {} }; // kl: odabrana klasa, kn: pohodi po klasi, najam: { grom: kad istječe }
}

export class Pohod {
  constructor(game) {
    this.g = game;
    this.world = game.worlds.pohod;
    this.lista = [];
    this.imaDomacin = false; // stari server ne zna za ekipe
    this.inst = '';
    this.L = null;
    this.st = null;
    this.kraj = null;
    this.krajOd = 0;
    this.off = null;
    this.uzorci = [];
    this.hudT = 0;
    this.izbor = { vrsta: 'tamnica', izazov: 0, zeli: 2 };
    this.sig = '';
    this.pogodci = new Set();
    this.modal = document.getElementById('pohodModal');
    this.body = document.getElementById('pohodBody');
    this.napraviHud();
    const on = (t, f) => {
      game.net.on(t, f);
      game.netHandlers?.push([t, f]);
    };
    on('ekipe', (m) => this.onEkipe(m));
    on('ekipa_info', (m) => game.ui.toast({ icon: '🐾', title: 'Ekipa', text: String(m.text || '').slice(0, 160) }));
    on('pohod_start', (m) => (this.cekaStart = m));
    on('pohod', (m) => this.onStanje(m));
    this.onClick = (e) => {
      const b = e.target.closest('[data-p]');
      if (b && !b.disabled) this.klik(b.dataset.p, b.dataset.v);
    };
    this.body?.addEventListener('click', this.onClick);
    // dok je prst na gumbu, prozor se ne crta iznova: inače gumb nestane ispod prsta i klik se izgubi
    this.onDolje = () => (this.pritisnuto = performance.now());
    this.onGore = () => setTimeout(() => (this.pritisnuto = 0), 0);
    this.body?.addEventListener('pointerdown', this.onDolje);
    window.addEventListener('pointerup', this.onGore);
    window.addEventListener('pointercancel', this.onGore);
    // prsten u boji ekipe ispod svakog psa
    this.prsteni = Array.from({ length: NAJVISE }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 28), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      game.scene.add(m);
      return m;
    });
    this.uPredvorju = new PomocniciUPredvorju(game);
    this.salji('popis');
  }

  dispose() {
    this.uPredvorju.dispose();
    this.body?.removeEventListener('click', this.onClick);
    this.body?.removeEventListener('pointerdown', this.onDolje);
    window.removeEventListener('pointerup', this.onGore);
    window.removeEventListener('pointercancel', this.onGore);
    clearTimeout(this.rezT);
    this.hud?.remove();
    this.broj?.remove();
    for (const m of this.prsteni) {
      this.g.scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    }
    document.body.classList.remove('uPohodu', 'imaPohode');
    this.world?.rastavi();
    this.g.ui.closeModal('pohodModal');
  }

  get p() {
    return (this.g.progress.pohodi = { ...noviPohodi(), ...(this.g.progress.pohodi || {}) });
  }

  salji(a, o = {}) {
    this.g.net.send({ t: 'ekipa', a, ...o });
  }

  get moja() {
    return this.lista.find((e) => e.clanovi.some((c) => c.id === this.g.selfId)) || null;
  }

  // ---------------------------------------------------------------- klasa i pomoćnici
  /** Klasa mog psa; dok je igrač ne odabere, ona kojoj pripada najjača osobina. */
  get klasa() {
    const g = this.g;
    return KLASE[this.p.kl] ? this.p.kl : klasaZa(Object.fromEntries(ATTR_IDS.map((a) => [a, g.attrTotal(a)])));
  }

  lik() {
    return { kl: this.klasa, r: rangKlase(this.p.kn[this.klasa]), at: ATTR_IDS.map((a) => this.g.attrTotal(a)) };
  }

  klasaOpis() {
    const K = KLASE[this.klasa];
    return { ...K, rang: rangKlase(this.p.kn[K.id]) };
  }

  unajmljen(id) {
    return vrijediJos(this.p.najam, id);
  }

  /** Povedi pomoćnika: po potrebi prvo napravi ekipu, pa ga unajmi i dodaj. */
  povedi(id) {
    const g = this.g;
    const P = POMOCNICI[id];
    const e = this.moja;
    if (!P || g.levelInfo.level < P.od || e?.stanje === 'igra') return;
    const cijena = cijenaNajma(id, g.levelInfo.level);
    if (!this.unajmljen(id) && (g.progress.bones || 0) < cijena) {
      g.audio.error();
      return g.ui.toast({ icon: '🦴', title: `${P.ime} traži ${cijena} kostiju`, text: `Imaš ${g.progress.bones || 0}. Zaradi ih questovima, događanjima i igrama, pa se vrati.` });
    }
    if (!e) {
      this.cekaPomocnika = { id, do: Date.now() + 6000 };
      return this.salji('stvori', { ...this.izbor, zeli: NAJMANJE, ...this.lik() });
    }
    // domaćin sa starijom igrom ne zna za pomoćnike: ne naplati ništa
    if (!e.clanovi.some((c) => c.r)) return g.ui.toast({ icon: '🌙', title: 'Pomoćnici ovdje još ne rade', text: 'Domaćin sobe ima stariju igru. Neka osvježi stranicu, pa probajte ponovno.' });
    if (e.clanovi.some((c) => c.bot === id)) return;
    if (e.clanovi.length >= NAJVISE) return g.ui.toast({ icon: '🐾', title: 'Ekipa je puna', text: `U pohod ide najviše ${NAJVISE} pasa.` });
    if (e.clanovi.filter((c) => c.bot && c.vlasnik === g.selfId).length >= NAJVISE_POMOCNIKA) return g.ui.toast({ icon: '🐾', title: 'Dosta pomoćnika', text: `Možeš povesti najviše ${NAJVISE_POMOCNIKA}. Prvo nekoga ostavi.` });
    if (!this.unajmljen(id)) {
      g.progress.bones -= cijena;
      const p = this.p;
      p.najam = { ...p.najam, [id]: Date.now() + NAJAM_MS };
      g.updateHud(true);
      g.saveSoon();
      g.ui.toast({ icon: KLASE[P.kl[0]].icon, title: `${P.ime} ide s tobom!`, text: `${g.ui.rod(P.pozdrav)} Vrijedi 24 sata, za koliko god pohoda želiš.`, ms: 7000 });
    }
    this.salji('pomocnik', { id, v: 1, ...this.lik() });
  }

  // istekao najam: započeti pohod se dovrši, a prije novoga pas ide kući
  provjeriNajam() {
    const e = this.moja;
    if (!e || e.stanje !== 'ceka') return;
    for (const c of e.clanovi) {
      if (!c.bot || c.vlasnik !== this.g.selfId || this.unajmljen(c.bot) || this.otpusten === c.id + this.p.najam[c.bot]) continue;
      this.otpusten = c.id + this.p.najam[c.bot];
      this.salji('pomocnik', { id: c.bot, v: 0 });
      this.g.ui.toast({ icon: '👋', title: `${imePsa(c)} ide kući na počinak`, text: 'Prošla su 24 sata najma. Za novi pohod pritisni „Unajmi”.' });
    }
  }

  get uPohodu() {
    return this.g.region === 'pohod' && !!this.L;
  }

  sada() {
    return Date.now() + (this.off ?? 0);
  }

  // razlika satova: uzorak s najmanjim kašnjenjem je najtočniji
  sat(ts) {
    if (!Number.isFinite(ts)) return;
    this.uzorci.push(ts - Date.now());
    if (this.uzorci.length > 25) this.uzorci.shift();
    this.off = Math.max(...this.uzorci);
  }

  boja(id) {
    const c = this.moja?.clanovi.find((q) => q.id === id);
    return POHOD_BOJE[c ? c.boja : 0];
  }

  // ---------------------------------------------------------------- poruke domaćina
  onEkipe(m) {
    document.body.classList.toggle('imaPohode', this.g.regionUnlocked('predvorje'));
    const prije = new Set(this.lista.map((e) => e.id));
    const prvi = !this.imaDomacin;
    this.imaDomacin = true;
    this.sat(m.ts);
    this.lista = Array.isArray(m.list) ? m.list : [];
    const e = this.moja;
    if (e && e.clanovi.length >= NAJMANJE) this.g.setFlag('poh_ekipa');
    if (e && this.cekaPomocnika) {
      const c = this.cekaPomocnika;
      this.cekaPomocnika = null;
      if (Date.now() < c.do) this.povedi(c.id);
    }
    this.provjeriNajam();
    // netko skuplja ekipu: javi i onima koji nisu u predvorju
    if (!prvi && !e && this.g.regionUnlocked('predvorje')) {
      const nova = this.lista.find((q) => !prije.has(q.id) && q.stanje === 'ceka');
      if (nova) {
        this.g.ui.toast({
          icon: VRSTE[nova.vrsta].icon, title: `${nova.clanovi[0]?.ime} skuplja ekipu`,
          text: `${VRSTE[nova.vrsta].ime} · ${nova.clanovi.length}/${nova.zeli} · ${this.tipka()} za pridruživanje`, ms: 8000,
        });
        this.g.audio.ui();
      }
    }
    // više nisam u ekipi, a stojim u pohodu (vođa me maknuo, domaćin se ponovno pokrenuo)
    if (this.uPohodu && !this.kraj && (!e || e.stanje !== 'igra') && this.g.time - this.usao > 3) this.natrag('Pohod je završio.');
    this.crtaj();
  }

  tipka() {
    return this.g.isTouch() ? 'dodirni 🐾' : 'pritisni Z';
  }

  kreniUPohod(m) {
    const g = this.g;
    this.sat(m.ts);
    if (this.inst === m.inst && this.uPohodu) return this.primi(m.s);
    this.inst = m.inst;
    this.L = slozi(m);
    this.kraj = null;
    this.nagradeno = false;
    this.pogodci.clear();
    this.guraj = null;
    this.st = null;
    this.world.slozi(this.L);
    this.primi(m.s);
    const ja = Math.max(0, this.moja?.clanovi.findIndex((c) => c.id === g.selfId) ?? 0);
    const p = mjestoUlaska(this.L, m.s.i, ja);
    g.ui.closeAllModals();
    if (g.ui.dialogueOpen) g.ui.closeDialogue();
    this.usao = g.time;
    g.switchRegion('pohod', { pos: { x: p.x, y: p.y, z: p.z, ry: p.ry }, silent: true });
    document.body.classList.add('uPohodu');
    g.audio.success();
    const T = TEME[this.L.tema];
    g.ui.toast({ icon: T.icon, title: T.ime, text: this.L.mijene.length ? `Mijene: ${this.L.mijene.map((k) => `${MIJENE[k].icon} ${MIJENE[k].ime}. ${MIJENE[k].opis}`).join(' ')}` : `Izazov ${this.L.izazov}. Držite se zajedno!`, kind: 'quest', ms: 8000 });
    // drugi pas može već biti unutra: osvježi tko je u mojem primjerku
    if (g.serverPlayers) g.onServerState({ players: g.serverPlayers });
    this.crtajHud(true);
  }

  onStanje(m) {
    if (m.inst !== this.inst || !this.L) return;
    this.sat(m.ts);
    const bilo = this.st?.i;
    this.primi(m.s);
    for (const f of m.fx || []) this.dogadjaj(f);
    if (bilo != null && m.s.i > bilo) this.crtajHud(true);
  }

  primi(s) {
    this.st = s;
    this.world.postaviStanje(s.i, s.s, s.z);
    if (s.kraj && !this.kraj) this.zavrsi(s.kraj);
  }

  dogadjaj(f) {
    const g = this.g;
    const a = g.audio;
    const soba = this.L.sobe[this.st.i];
    const sred = new THREE.Vector3(soba.cx, soba.y + 1.2, soba.cz);
    if (f.v === 'krug' || f.v === 'tocno') {
      a.tone(660, 0.12, 'triangle', 0.16);
      a.tone(f.v === 'krug' ? 990 : 830, 0.18, 'triangle', 0.16, 0.1);
      if (f.v === 'krug') g.effects.burst(sred, 0x7fdc6a, 26, 5);
    } else if (f.v === 'zvono') a.tone(520 + (f.i || 0) * 70, 0.9, 'sine', 0.22);
    else if (f.v === 'krivo') a.error();
    else if (f.v === 'oprost') {
      a.tone(700, 0.16, 'sine', 0.14);
      g.ui.toast({ icon: KLASE.mudrac.icon, title: 'Mudrac je primijetio pogrešku', text: 'Prva pogreška u sobi se ne broji. Probajte ponovno.' });
    }
    else if (f.v === 'put') a.tone(1200, 0.25, 'sine', 0.12, 0, -300);
    else if (f.v === 'soba') {
      a.success();
      if (f.i > 1) g.effects.confetti(new THREE.Vector3(g.pos.x, g.pos.y + 1.4, g.pos.z));
    } else if (f.v === 'zlatna') {
      a.pickup();
      const tko = f.id === g.selfId ? 'Ti' : this.moja?.clanovi.find((c) => c.id === f.id)?.ime || 'Ekipa';
      g.ui.toast({ icon: '🐾', title: 'Zlatna šapa!', text: `${tko}: ${this.st.z.length}/${this.L.zlatne.length}. Nagrada raste za cijelu ekipu.` });
    } else if (f.v === 'budi') {
      a.howl();
      g.ui.toast({ icon: '💧', title: `${TEME[this.L.tema].cuvar} je jako tužan pas`, text: 'Nitko se godinama nije igrao s ovim psom. Igrajte zajedno dok ne počne mahati repom.', kind: 'quest', ms: 7000 });
    } else if (f.v === 'veseo') {
      a.success();
      g.effects.confetti(this.uSobi(soba, 0, -7, 3));
    } else if (f.v === 'tuzan') a.error();
    else if (f.v === 'iznova') g.ui.toast({ icon: '💔', title: 'Čuvar se opet rastužio', text: 'Ponestalo je srca, pa je radost pala na pola. Probajte ponovno!' });
  }

  uSobi(soba, x, z, y = 1) {
    const p = globalno(soba, x, z);
    return new THREE.Vector3(p.x, soba.y + y, p.z);
  }

  // ---------------------------------------------------------------- kraj i nagrada
  zavrsi(k) {
    this.kraj = k;
    this.krajOd = this.sada();
    if (this.nagradeno || !this.uPohodu && this.g.region !== 'pohod') return;
    this.nagradeno = true;
    const g = this.g;
    const L = this.L;
    const p = this.p;
    const dan = today();
    if (p.dan !== dan) {
      p.dan = dan;
      p.danas = 0;
    }
    const stats = g.getStats();
    const r = nagrada({ razina: L.razina, izazov: L.izazov, zvj: k.zvj, n: k.n, zlatne: k.zlatne, mijene: L.mijene, danas: p.danas });
    const bones = Math.round(r.bones * stats.bones);
    const xp = Math.round(r.xp * stats.xp);
    const manje = p.danas >= 3;
    p.danas += 1;
    p.n += 1;
    const kl = this.klasa;
    const rangPrije = rangKlase(p.kn[kl]);
    p.kn = { ...p.kn, [kl]: (p.kn[kl] || 0) + 1 };
    const rang = rangKlase(p.kn[kl]);
    const novi = L.izazov >= p.izazov && p.izazov < IZAZOV_MAX;
    if (novi) p.izazov = L.izazov + 1;
    const rek = p.rek[L.vrsta];
    if (!rek || k.zvj > rek.zvj || (k.zvj === rek.zvj && k.vrijeme < rek.vrijeme) || L.izazov > rek.izazov) p.rek[L.vrsta] = { zvj: k.zvj, vrijeme: k.vrijeme, izazov: L.izazov };
    if (TEME_TAMNICA.includes(L.tema) && !p.teme.includes(L.tema)) p.teme.push(L.tema);
    g.progress.bones = (g.progress.bones || 0) + bones;
    g.addXp(xp);
    g.dailyEvent?.('quest');
    // materijali i nalazi
    const t = Math.min(3, 1 + Math.floor(L.izazov / 4));
    const vrste = ['rubin', 'smaragd', 'safir', 'topaz', 'ametist', 'dijamant'];
    const dar = { mats: { kristal: 1 + Math.floor(Math.random() * k.zvj), ...(k.zvj === 3 || L.izazov >= 3 ? { zvjezdana: 1 } : {}) }, gems: Math.random() < 0.25 + 0.04 * L.izazov ? { [`${vrste[Math.floor(Math.random() * 6)]}_${t}`]: 1 } : {} };
    g.zanat?.giveBundle(dar, '🎁 Dar čuvara');
    let nalaz = null;
    if (!manje) {
      if (L.izazov >= 5 && Math.random() < 0.05 + 0.01 * L.izazov) nalaz = 'charm_srce';
      else if (Math.random() < 0.1 + 0.03 * L.izazov) nalaz = POHOD_NALAZI[Math.floor(Math.random() * POHOD_NALAZI.length)];
    }
    if (nalaz) g.addEquipment(nalaz, { force: true });
    g.oprema?.nagradi('pohod', { min: k.zvj === 3 ? 'rare' : null, sreca: 0.12 * L.izazov + srecaKlasa(k.tim || {}) });
    // questovi i postignuća
    g.setFlag({ tamnica: 'poh_tamnica', oblaci: 'poh_oblaci', vrt: 'poh_vrt' }[L.vrsta]);
    if (L.izazov >= 3) g.setFlag('poh_izazov3');
    if (k.zvj === 3) g.setFlag('poh_zvjezdice');
    g.unlock({ tamnica: 'poh_prvi', oblaci: 'poh_oblaci', vrt: 'poh_vrt' }[L.vrsta]);
    if (k.zvj === 3) g.unlock('poh_zvjezdice');
    if (k.n >= 4) g.unlock('poh_cetvorka');
    if (L.zlatne.length && k.zlatne >= L.zlatne.length) g.unlock('poh_zlatne');
    if (L.izazov >= 5) g.unlock('poh_izazov5');
    if (L.izazov >= 10) g.unlock('poh_izazov10');
    if (p.teme.length >= TEME_TAMNICA.length) g.unlock('poh_teme');
    this.rezultat = { ...k, bones, xp, nalaz, manje, novi: novi ? p.izazov : 0, L, kl, rang: rang > rangPrije ? rang : 0 };
    g.updateHud(true);
    g.checkAchievements?.();
    g.saveSoon();
    g.audio.levelUp();
    const c = this.L.sobe.at(-1);
    g.effects.fireworks(this.uSobi(c, 0, -4, 1));
    this.crtajHud(true);
    clearTimeout(this.rezT);
    this.rezT = setTimeout(() => {
      if (g.disposed || !this.uPohodu || !this.kraj) return;
      this.otvori();
    }, 4500);
  }

  natrag(razlog = '') {
    const g = this.g;
    if (g.region !== 'pohod' || g.traveling) return;
    if (razlog) g.ui.toast({ icon: '🌀', title: razlog, text: 'Vraćaš se u Predvorje čopora.' });
    g.travelTo('predvorje', { x: PREDVORJE_SPAWN.x, z: PREDVORJE_SPAWN.z - 5, ry: PREDVORJE_SPAWN.ry, text: 'Natrag u Predvorje čopora…', icon: '🌀', name: 'Predvorje čopora' });
  }

  onRegion(prije, sada) {
    if (sada === 'predvorje') {
      this.g.setFlag('poh_predvorje');
      document.body.classList.add('imaPohode');
    }
    if (prije === 'pohod' && sada !== 'pohod') {
      // otišao usred pohoda (karta, izlaz): ekipa nastavlja bez mene
      if (!this.kraj && this.moja?.stanje === 'igra') this.salji('izadi');
      this.L = null;
      this.inst = '';
      this.st = null;
      this.kraj = null;
      this.rezultat = null;
      this.world.rastavi();
      document.body.classList.remove('uPohodu');
      for (const m of this.prsteni) m.visible = false;
      this.crtajHud(true);
    }
  }

  // ---------------------------------------------------------------- [E]
  interactions() {
    const g = this.g;
    const out = [];
    const blizu = (x, z, r, prompt, run) => {
      const d = Math.hypot(x - g.pos.x, z - g.pos.z);
      if (d < r) out.push({ d, prompt, run });
    };
    if (g.region === 'brod') blizu(POHOD_ULAZ.x, POHOD_ULAZ.z, POHOD_ULAZ.r, 'uđi u Predvorje čopora 🌀', () => this.uPredvorje());
    else if (g.region === 'predvorje') {
      for (const P of PORTALI) blizu(P.x, P.z, 4.2, `${VRSTE[P.vrsta].icon} ${VRSTE[P.vrsta].ime} · skupi ekipu`, () => this.otvori(P.vrsta));
      blizu(PREDVORJE_PLOCA.x, PREDVORJE_PLOCA.z, 3.2, 'ploča ekipa · napravi ekipu ili se pridruži', () => this.otvori());
      blizu(PREDVORJE_IZLAZ.x, PREDVORJE_IZLAZ.z, 3.6, 'natrag u Brod', () => g.travelTo('brod', { ...POHOD_ULAZ.out, text: 'Portal vodi natrag u Brod…', icon: '🌀', name: 'Brod' }));
      for (const q of this.uPredvorju.mjesta()) blizu(q.x, q.z, 2.3, `${POMOCNICI[q.id].ime} · ${POMOCNICI[q.id].kl.map((k) => KLASE[k].ime).join(' i ')} · unajmi psa pomoćnika`, () => this.otvori(null, q.id));
    } else if (this.uPohodu) {
      if (this.kraj) {
        const c = this.L.sobe.at(-1);
        const q = globalno(c, 0, -6);
        blizu(q.x, q.z, 5, 'rezultat i nova tamnica', () => this.otvori());
      } else if (this.st?.i === 0) {
        const c = this.L.sobe[0];
        blizu(c.cx, c.cz + c.s - 1.5, 2.4, 'izađi iz pohoda', () => this.otvori());
      }
    }
    return out;
  }

  uPredvorje() {
    const g = this.g;
    if (g.levelInfo.level < 2) return g.ui.toast({ icon: '🔒', title: 'Portal te još ne pušta', text: 'Vrati se kad budeš razina 2. Prvo pomozi nekome u Brodu.' });
    g.travelTo('predvorje', { ...PREDVORJE_SPAWN, text: 'Portal te vuče među oblake…', icon: '🌀', name: 'Predvorje čopora' });
  }

  // kamo vodi njuh i strelica: soba u kojoj je ekipa stala
  cilj() {
    if (!this.uPohodu || !this.st) return null;
    const s = this.L.sobe[this.st.i];
    const q = s.tip === 'start' ? { x: s.cx, z: s.cz } : globalno(s, 0, 0);
    return { x: q.x, z: q.z, region: 'pohod', label: s.tip === 'cuvar' ? TEME[this.L.tema].cuvar : ZAGONETKE[s.tip]?.ime || 'okupljanje ekipe', questTitle: TEME[this.L.tema].ime };
  }

  // ---------------------------------------------------------------- prozor ekipe
  get otvoren() {
    return !!this.modal && !this.modal.classList.contains('hidden');
  }

  toggle() {
    if (this.otvoren) return this.g.ui.closeModal('pohodModal');
    if (!this.g.regionUnlocked('predvorje') && !this.lista.length) return this.g.ui.toast({ icon: '🌀', title: 'Pohodi čopora', text: 'Portal je u Brodu, zapadno od Trga pobjede. Potraži kujicu Buru (razina 2).' });
    this.otvori();
  }

  otvori(vrsta = null, pomocnik = null) {
    this.istakni = pomocnik;
    this.potvrda = null;
    if (vrsta) {
      this.izbor.vrsta = vrsta;
      const e = this.moja;
      if (e && e.vodja === this.g.selfId && e.stanje !== 'igra' && e.vrsta !== vrsta) this.salji('postavke', { vrsta });
    }
    this.izbor.izazov = Math.min(this.izbor.izazov, this.p.izazov);
    this.salji('popis');
    this.otvorenoOd = Date.now();
    this.g.ui.closeAllModals();
    this.sig = '';
    this.crtaj(true);
    this.g.ui.showModal('pohodModal');
    if (pomocnik) this.body?.querySelector(`[data-pas="${pomocnik}"]`)?.scrollIntoView({ block: 'center' });
  }

  klik(a, v) {
    const e = this.moja;
    const vodja = e && e.vodja === this.g.selfId;
    const mijenjaj = (k, n) => {
      if (vodja) this.salji('postavke', { [k]: n });
      this.izbor[k] = n;
    };
    const sad = vodja ? e : this.izbor;
    if (a === 'vrsta') mijenjaj('vrsta', v);
    else if (a === 'izazov') mijenjaj('izazov', Math.max(0, Math.min(this.p.izazov, sad.izazov + Number(v))));
    else if (a === 'zeli') mijenjaj('zeli', Number(v));
    else if (a === 'stvori') this.salji('stvori', { ...this.izbor, ...this.lik() });
    else if (a === 'udi') this.salji('udi', { id: v, ...this.lik() });
    else if (a === 'klasa') {
      this.p.kl = v;
      this.g.saveSoon();
      if (e) this.salji('lik', this.lik());
    } else if (a === 'povedi') {
      // plaćanje traži drugi dodir, da dijete ne potroši kosti slučajno
      if (this.unajmljen(v) || this.potvrda === v) {
        this.potvrda = null;
        this.povedi(v);
      } else this.potvrda = v;
    } else if (a === 'ostavi') this.salji('pomocnik', { id: v, v: 0 });
    else if (a === 'spreman') {
      this.provjeriNajam();
      this.salji('spreman', { v: v === '1', ...this.lik() });
    }
    else if (a === 'kreni') this.salji('kreni');
    else if (a === 'izbaci') this.salji('izbaci', { id: v });
    else if (a === 'izadi') {
      this.rezultat = null;
      const unutra = this.uPohodu;
      this.salji('izadi');
      if (unutra) {
        this.g.ui.closeAllModals();
        this.kraj = this.kraj || {}; // već javljeno, ne šalji dvaput
        this.natrag();
      }
    } else if (a === 'predvorje') {
      this.g.ui.closeAllModals();
      this.natrag();
    } else if (a === 'pozovi') this.pozovi();
    this.g.audio.ui();
    this.crtaj(true);
  }

  // poruka u chat: da svi na serveru znaju
  pozovi() {
    const e = this.moja;
    if (!e || Date.now() - (this.zadnjiPoziv || 0) < 15000) return this.g.ui.toast({ icon: '📣', title: 'Poziv je već poslan', text: 'Pričekaj malo prije novog poziva.' });
    this.zadnjiPoziv = Date.now();
    // poziv složi domaćin, a svatko ga vidi na svom jeziku; tekst treba samo domaćin sa starijom igrom
    this.g.net.send({ t: 'chat', poziv: 1, text: `🐾 Tražim ekipu: ${VRSTE[e.vrsta].ime}, izazov ${e.izazov} (${e.clanovi.length}/${e.zeli}). Pritisni Z za pridruživanje!` });
    this.g.ui.toast({ icon: '📣', title: 'Poziv je u chatu', text: 'Vide ga svi igrači na serveru.' });
  }

  crtaj(sila = false) {
    if (!this.body || (!this.otvoren && !sila)) return;
    if (!sila && this.pritisnuto && performance.now() - this.pritisnuto < 1500) return; // update() pokuša opet
    const e = this.moja;
    const nema = !this.imaDomacin && Date.now() - (this.otvorenoOd || 0) > 2500;
    const sig = JSON.stringify([this.lista, this.izbor, this.p.izazov, !!this.rezultat, nema, this.uPohodu, this.g.drugiIgraci().length, this.zadnjiBroj, this.klasa, this.p.kn, this.p.najam, this.potvrda, Math.floor(Date.now() / 60000), POMOCNICI_IDS.map((id) => (this.g.progress.bones || 0) >= cijenaNajma(id, this.g.levelInfo.level))]);
    if (sig === this.sig && !sila) return;
    this.sig = sig;
    const h = nema ? '<div class="phPrazno">🌙<br>Ovaj server još nema pohode. Domaćin treba osvježiti stranicu igre, pa uđite ponovno.</div>'
      : `${this.rezultat ? this.htmlRezultat() : ''}${e ? this.htmlEkipa(e) : this.htmlPopis()}`;
    this.body.innerHTML = this.g.ui.rod(h);
  }

  htmlRezultat() {
    const r = this.rezultat;
    const T = TEME[r.L.tema];
    return `<div class="phRez">
      <div class="phZvj">${[1, 2, 3].map((i) => `<span class="${i <= r.zvj ? 'da' : ''}">★</span>`).join('')}</div>
      <b>${esc(T.cuvar)} opet maše repom!</b>
      <div class="phRezRed"><span>⏱️ ${mmss(r.vrijeme)} <small>cilj ${mmss(r.L.rok)}</small></span><span>🙈 ${r.greske} <small>pogrešaka</small></span><span>🐾 ${r.zlatne}/${r.L.zlatne.length} <small>zlatnih</small></span></div>
      <div class="phNagrada">+${r.bones} 🦴 · +${r.xp} XP${r.nalaz ? ` · ${ITEMS[r.nalaz].icon} ${esc(ITEMS[r.nalaz].name)}` : ''}</div>
      ${r.novi ? `<div class="phNovo">🔓 Otključan izazov ${r.novi}</div>` : ''}
      ${r.rang ? `<div class="phNovo">${KLASE[r.kl].icon} ${KLASE[r.kl].ime}: novi rang ${r.rang}!</div>` : ''}
      ${r.manje ? '<div class="phMalo">Danas si već {prešao|prešla} tri pohoda, pa je nagrada manja. Sutra je opet puna.</div>' : ''}
    </div>`;
  }

  // klasa pasa: šest gumba i jedna rečenica o odabranoj
  htmlKlase() {
    const sel = this.klasa;
    const K = KLASE[sel];
    const n = this.p.kn[sel] || 0;
    const r = rangKlase(n);
    return `<h3>Tvoja klasa</h3><div class="phKlase">${KLASE_IDS.map((id) => `<button type="button" class="${id === sel ? 'sel' : ''}" style="--k:${KLASE[id].boja}" data-p="klasa" data-v="${id}" aria-pressed="${id === sel}"><span>${KLASE[id].icon}</span>${KLASE[id].ime}</button>`).join('')}</div>
      <div class="phKlasaOpis" style="--k:${K.boja}"><b>${K.icon} ${K.ime} · rang ${r}</b> ${K.opis}<small>${r >= RANG_MAX ? 'Najviši rang!' : `Do ranga ${r + 1} još pohoda: ${doRanga(n)}.`} Klasa pomaže cijeloj ekipi, a ista klasa se ne zbraja. Zato je najbolji šaren čopor.</small></div>`;
  }

  htmlPomocnici(e) {
    const lv = this.g.levelInfo.level;
    const kosti = this.g.progress.bones || 0;
    const imaKlase = new Set((e?.clanovi || []).flatMap((c) => [c.kl, c.kl2]).concat(this.klasa).filter(Boolean));
    const red = POMOCNICI_IDS.map((id) => {
      const P = POMOCNICI[id];
      const tu = e?.clanovi.find((c) => c.bot === id);
      const vrijedi = this.unajmljen(id);
      const cijena = cijenaNajma(id, lv);
      const slika = this.g.ui.portretLika?.({ id: `pom_${id}`, kind: 'dog', dogDef: pasPomocnik(id) });
      let gumb;
      if (lv < P.od) gumb = `<button type="button" class="dlgBtn small" disabled>🔒 razina ${P.od}</button>`;
      else if (tu) gumb = tu.vlasnik === this.g.selfId ? `<button type="button" class="dlgBtn small" data-p="ostavi" data-v="${id}">✔ Ide s tobom · ostavi</button>` : '<button type="button" class="dlgBtn small" disabled>✔ U ekipi</button>';
      else if (vrijedi) gumb = `<button type="button" class="dlgBtn primary small" data-p="povedi" data-v="${id}">🐾 Povedi</button>`;
      else gumb = `<button type="button" class="dlgBtn small${kosti >= cijena ? ' primary' : ' phSkupo'}" data-p="povedi" data-v="${id}">${this.potvrda === id ? `Sigurno? ${cijena} 🦴` : `Unajmi · ${cijena} 🦴`}</button>`;
      return `<div class="phPom${tu ? ' tu' : ''}${lv < P.od ? ' zaklj' : ''}${this.istakni === id ? ' ist' : ''}" data-pas="${id}" style="--k:${KLASE[P.kl[0]].boja}">
        <span class="phPomSl">${slika ? `<img src="${slika}" alt="">` : KLASE[P.kl[0]].icon}</span>
        <div class="phPomTx"><b>${esc(P.ime)}</b> <small>${esc(P.pasmina)}</small>
          <div class="phPomKl">${P.kl.map((k) => `<span style="--k:${KLASE[k].boja}">${KLASE[k].icon} ${KLASE[k].ime}</span>`).join('')}${!tu && !P.kl.some((k) => imaKlase.has(k)) && lv >= P.od ? '<em>dobro te dopunjava</em>' : ''}</div>
          <p>${esc(P.opis)}</p></div>
        <div class="phPomGumb">${vrijedi ? `<small>⏳ ${jos(vrijedi)}</small>` : ''}${gumb}</div></div>`;
    }).join('');
    return `<h3>Psi pomoćnici <small class="phKosti">imaš ${kosti} 🦴</small></h3>
      <div class="phMalo">Nemaš s kim? Unajmi psa svoje razine. Platiš jednom, a ide s tobom 24 sata, u koliko god pohoda želiš. Možeš povesti najviše ${NAJVISE_POMOCNIKA}.</div>
      <div class="phPomocnici">${red}</div>`;
  }

  htmlVrste(sel, moze) {
    return `<div class="phVrste">${Object.values(VRSTE).map((v) => {
      const rek = this.p.rek[v.id];
      return `<button type="button" class="phVrsta v-${v.id}${v.id === sel ? ' sel' : ''}" data-p="vrsta" data-v="${v.id}" ${moze ? '' : 'disabled'}>
        <span class="phIk">${v.icon}</span><b>${esc(v.ime)}</b><span class="phOpis">${esc(v.opis)}</span>
        <small>${v.minuta}${rek ? ` · ${'★'.repeat(rek.zvj)} izazov ${rek.izazov}` : ''}</small></button>`;
    }).join('')}</div>`;
  }

  htmlPravila(o, moze, razina) {
    const [, ime, boja] = opisTezine(razina, o.izazov);
    const mij = o.izazov >= 7 ? 3 : o.izazov >= 3 ? 2 : o.izazov >= 1 ? 1 : 0;
    const max = this.p.izazov;
    return `<div class="phPravila">
      <div class="phPolje"><span>Izazov</span><div class="phKorak">
        ${moze ? `<button type="button" data-p="izazov" data-v="-1" ${o.izazov <= 0 ? 'disabled' : ''} aria-label="Manji izazov">−</button>` : ''}<b>${o.izazov}</b>
        ${moze ? `<button type="button" data-p="izazov" data-v="1" ${o.izazov >= max ? 'disabled' : ''} aria-label="Veći izazov">+</button>` : ''}</div>
        <small>${moze && o.izazov >= max && max < IZAZOV_MAX ? `prijeđi izazov ${max} za sljedeći` : mij ? `mijene: ${mij}, svaki put druge` : 'bez posebnih pravila'}</small></div>
      <div class="phPolje"><span>Broj pasa</span><div class="phKorak">${[2, 3, 4, 5, 6].map((n) => (moze ? `<button type="button" class="${n === o.zeli ? 'sel' : ''}" data-p="zeli" data-v="${n}">${n}</button>` : n === o.zeli ? `<b>${n}</b>` : '')).join('')}</div>
        <small>kreće čim su svi tu i spremni</small></div>
      <div class="phPolje"><span>Težina</span><b style="color:${boja}">${ime}</b><small>prema razini ekipe: ${razina} od ${LEVELS.length}</small></div>
    </div>`;
  }

  htmlPopis() {
    const sam = !this.g.drugiIgraci().length;
    const red = this.lista.map((e) => {
      const puno = e.clanovi.length >= NAJVISE;
      return `<div class="phEkipa"><span class="phIk">${VRSTE[e.vrsta].icon}</span>
        <div class="phTko"><b>${esc(VRSTE[e.vrsta].ime)}</b> <small>izazov ${e.izazov} · razina ${e.razina}</small>
        <div>${e.clanovi.map((c) => `<span class="phCip" style="--b:${css(POHOD_BOJE[c.boja])}">${esc(imePsa(c))}</span>`).join('')}</div></div>
        <div class="phBroj">${e.clanovi.length}/${Math.max(e.zeli, e.clanovi.length)}</div>
        <button type="button" class="dlgBtn primary small" data-p="udi" data-v="${esc(e.id)}" ${puno ? 'disabled' : ''}>${puno ? 'Puna' : e.stanje === 'igra' ? 'Uskoči' : 'Pridruži se'}</button></div>`;
    }).join('');
    return `${red ? `<h3>Ekipe koje traže pse</h3>${red}` : ''}
      <h3>Napravi svoju ekipu</h3>
      ${this.htmlVrste(this.izbor.vrsta, true)}
      ${this.htmlPravila(this.izbor, true, this.g.levelInfo.level)}
      <button type="button" class="dlgBtn primary phVeliki" data-p="stvori">🐾 Napravi ekipu</button>
      <div class="phMalo">${sam ? 'Trenutno si {jedini|jedina} na serveru. ' : ''}U pohod idu barem dva psa: pozovi prijatelja ili povedi psa pomoćnika.</div>
      ${this.htmlPomocnici(null)}
      ${this.htmlKlase()}`;
  }

  htmlEkipa(e) {
    const g = this.g;
    const vodja = e.vodja === g.selfId;
    const ja = e.clanovi.find((c) => c.id === g.selfId);
    const mjesta = Math.max(e.zeli, e.clanovi.length);
    const red = e.clanovi.map((c) => `<div class="phClan${c.spreman ? ' ok' : ''}" style="--b:${css(POHOD_BOJE[c.boja])}">
        <span class="phBoja"></span><b>${esc(imePsa(c))}</b>${c.id === e.vodja ? ' <span title="Vođa ekipe">👑</span>' : ''}
        ${[c.kl, c.kl2].filter((k) => KLASE[k]).map((k) => `<span class="phKl" style="--k:${KLASE[k].boja}" title="${KLASE[k].ime}">${KLASE[k].icon}</span>`).join('')}
        <small>${c.bot ? 'pomoćnik' : esc(DOG_BY_ID[c.dogId]?.name || 'Moj pas')} · razina ${c.lv}</small>
        <span class="phSt">${c.away ? '💤 veza' : e.stanje === 'igra' ? '🐾 u pohodu' : c.spreman ? '✔ spreman' : 'čeka'}</span>
        ${(vodja || c.vlasnik === g.selfId) && c.id !== g.selfId && e.stanje !== 'igra' ? `<button type="button" class="phX" data-p="${c.bot ? 'ostavi' : 'izbaci'}" data-v="${esc(c.bot || c.id)}" title="Makni iz ekipe" aria-label="Makni ${esc(imePsa(c))}">✕</button>` : ''}</div>`).join('');
    const prazna = Array.from({ length: mjesta - e.clanovi.length }, () => '<div class="phClan prazno"><span class="phBoja"></span>čekamo još jednog psa…</div>').join('');
    const svi = e.clanovi.length >= NAJMANJE && e.clanovi.every((c) => c.spreman);
    let gumbi = '';
    if (e.stanje === 'igra') {
      gumbi = `<div class="phMalo">Pohod traje.</div><button type="button" class="dlgBtn" data-p="izadi">Izađi iz pohoda</button>`;
    } else {
      gumbi = `<button type="button" class="dlgBtn ${ja.spreman ? '' : 'primary'} phVeliki" data-p="spreman" data-v="${ja.spreman ? 0 : 1}">${ja.spreman ? '✔ {Spreman|Spremna} si · klikni za čekanje' : this.rezultat ? '🔁 Spremno za novu tamnicu' : '🐾 Spremno!'}</button>
        ${vodja && svi && e.clanovi.length < e.zeli && e.stanje === 'ceka' ? `<button type="button" class="dlgBtn primary" data-p="kreni">Kreni odmah s ${e.clanovi.length} psa</button>` : ''}
        ${e.clanovi.length < NAJVISE && g.drugiIgraci().length ? '<button type="button" class="dlgBtn" data-p="pozovi">📣 Pozovi u chatu</button>' : ''}
        ${this.uPohodu ? '<button type="button" class="dlgBtn" data-p="predvorje">🌀 U predvorje</button>' : ''}
        <button type="button" class="dlgBtn" data-p="izadi">Napusti ekipu</button>`;
    }
    const st = e.stanje === 'odbrojava' ? `🚀 Krećemo za ${Math.max(1, Math.ceil((e.kad - this.sada()) / 1000))}…` : e.stanje === 'igra' ? '' : e.clanovi.length < NAJMANJE ? 'Treba barem još jedan pas. Pozovi prijatelja ili ispod odaberi psa pomoćnika.' : svi ? (e.clanovi.length < e.zeli ? 'Svi su spremni. Čekamo ostale, ili vođa može krenuti odmah.' : 'Svi su spremni!') : 'Čekamo da svi pritisnu „Spremno”.';
    return `<div class="phClanovi">${red}${prazna}</div>${st ? `<div class="phStatus">${st}</div>` : ''}
      <div class="phGumbi">${gumbi}</div>
      ${e.stanje === 'igra' ? '' : `${this.htmlPomocnici(e)}${this.htmlKlase()}<h3>Kamo idemo</h3>${this.htmlVrste(e.vrsta, vodja)}${this.htmlPravila(e, vodja, e.razina)}${vodja ? '' : '<div class="phMalo">Pravila bira vođa ekipe 👑.</div>'}`}`;
  }

  // ---------------------------------------------------------------- HUD u pohodu
  napraviHud() {
    const hud = document.getElementById('hud');
    if (!hud) return;
    this.hud = document.createElement('div');
    this.hud.id = 'pohodHud';
    this.hud.className = 'hidden';
    this.hud.innerHTML = '<div class="phH1"><span class="phSobe"></span><b class="phIme"></b><span class="phVrijeme"></span></div><div class="phUputa"></div><div class="phTraka"><i></i></div><div class="phSrca"></div>';
    hud.appendChild(this.hud);
    const q = (s) => this.hud.querySelector(s);
    this.h = { sobe: q('.phSobe'), ime: q('.phIme'), vrijeme: q('.phVrijeme'), uputa: q('.phUputa'), traka: q('.phTraka'), puni: q('.phTraka i'), srca: q('.phSrca') };
    this.broj = document.createElement('div');
    this.broj.id = 'pohodBroj';
    this.broj.className = 'hidden';
    hud.appendChild(this.broj);
  }

  crtajHud(sila = false) {
    if (!this.hud) return;
    const da = this.uPohodu && !!this.st;
    this.hud.classList.toggle('hidden', !da);
    if (!da) return;
    const { L, st } = this;
    const s = st.s || {};
    const soba = L.sobe[st.i];
    const now = this.sada();
    const tekst = (el, t) => {
      if (el && (sila || el._t !== t)) {
        el._t = t;
        el.textContent = t;
      }
    };
    const zivo = !this.kraj;
    tekst(this.h.sobe, `${Math.min(st.i, L.sobe.length - 1)}/${L.sobe.length - 1}`);
    const prije = st.od && zivo ? L.rok - (now - st.od) : null;
    tekst(this.h.vrijeme, prije == null ? '' : prije > 0 ? `⭐ ${mmss(prije)}` : `+${mmss(-prije)}`);
    this.h.vrijeme.classList.toggle('kasno', prije != null && prije < 30000);
    let ime = '';
    let uputa = '';
    let traka = null;
    let srca = '';
    const Z = ZAGONETKE[soba.tip];
    const ja = lokalno(soba, this.g.pos.x, this.g.pos.z);
    const naOku = (q) => q && Math.abs(ja.x - q.x) < 1.3 && Math.abs(ja.z - q.z) < 1.3;
    if (this.kraj) {
      ime = `${TEME[L.tema].cuvar} opet maše repom!`;
      uputa = `Pohod je gotov. ${this.g.isTouch() ? 'Dodirni 🐾' : 'Pritisni Z'} za rezultat i novu tamnicu.`;
    } else if (soba.tip === 'start') {
      const e = this.moja;
      ime = TEME[L.tema].ime;
      uputa = s.t ? `Vrata se otvaraju za ${Math.max(0, Math.ceil((s.t - now) / 1000))}…` : `Čekamo da stigne cijela ekipa (${this.psi().length}/${e?.clanovi.length || 2}).`;
    } else if (soba.tip === 'cuvar') {
      ime = TEME[L.tema].cuvar;
      const E = s.e && CUVAR_IGRE[s.e.v];
      uputa = E ? `${E[0]} ${E[1]} ${E[2]}` : s.f ? 'Pripremite se za sljedeću igru…' : 'Uđite svi u dvoranu.';
      traka = (s.m || 0) / 100;
      srca = '💛'.repeat(Math.max(0, s.h || 0)) + '🤍'.repeat(Math.max(0, (s.H || 0) - (s.h || 0)));
    } else {
      ime = `${Z.icon} ${Z.ime}`;
      uputa = Z.uputa(st.n);
      const m = soba.m;
      if (soba.tip === 'oko' && m.slijed[s.k]) {
        traka = s.n / m.slijed[s.k].length;
        if (naOku(m.oko)) uputa = `Ti vidiš redoslijed! Javi ekipi: ${m.slijed[s.k].map((i, j) => (j < s.n ? '✔' : m.ploce[i].ikona)).join(' ')}`;
        else if (naOku(m.ploce.find((q) => naOku(q))) && !s.v) uputa = 'Netko mora stajati na promatračnici 👁️ da se ploče broje.';
      } else if (soba.tip === 'staza') {
        if (s.f) uputa = 'Put je otključan i svijetli. Neka svi prijeđu.';
        else if (naOku(m.blizu)) uputa = 'Ti vidiš siguran put! Vodi druge, a lavežom ([B]) ga na tren pokažeš svima.';
      } else if (soba.tip === 'teret') traka = (m.od - s.z) / (m.od - m.do);
      else if (soba.tip === 'ples') {
        traka = s.R ? s.k / s.R : 0;
        if (s.m && now > s.od) uputa = 'Stani na ploču svoje boje, tamo gdje je zraka svjetla!';
      } else if (m.krugovi || m.ciljevi) traka = s.k / (m.krugovi || m.ciljevi).length + (s.h || 0) / (m.krugovi || m.ciljevi).length;
      if (soba.tip === 'teret' && s.g && s.g < s.t) uputa = `Guraju ${s.g} od ${s.t}. Treba vas više iza kamena!`;
    }
    tekst(this.h.ime, ime);
    tekst(this.h.uputa, keyText(uputa));
    tekst(this.h.srca, srca);
    this.h.traka.classList.toggle('hidden', traka == null);
    if (traka != null) this.h.puni.style.width = `${Math.round(Math.max(0, Math.min(1, traka)) * 100)}%`;
  }

  // ---------------------------------------------------------------- petlja
  // svi psi moje ekipe u ovom pohodu, i ja
  psi() {
    const g = this.g;
    const out = [{ id: g.selfId, x: g.pos.x, y: g.pos.y, z: g.pos.z, boja: this.boja(g.selfId) }];
    for (const r of g.remotes.values()) if (r.region === 'pohod' && !r.away) out.push({ id: r.id, x: r.mesh.position.x, y: r.mesh.position.y, z: r.mesh.position.z, boja: this.boja(r.id) });
    return out;
  }

  nadPonorom() {
    const g = this.g;
    return this.uPohodu && tlo(this.L, this.world.stanje, g.pos.x, g.pos.z) <= JAMA_Y;
  }

  // iznad ponora puše prema dolje: ni najbrži pas ne preskoči cijeli ponor sam
  speedMul() {
    return this.nadPonorom() ? 0.3 : 1;
  }

  ride() {
    const p = this.guraj;
    if (!p || !this.uPohodu) return null;
    if (this.g.time > p.do) {
      this.guraj = null;
      return null;
    }
    return { vx: p.vx, vz: p.vz };
  }

  udarac(v, vx, vz, tekst) {
    const g = this.g;
    this.guraj = { vx, vz, do: g.time + 0.38 };
    g.vy = 3.6;
    g.grounded = false;
    this.zadnjiUdar = g.time;
    g.net.send({ t: 'pohod', a: 'udar', v });
    g.audio.error();
    g.effects.burst(new THREE.Vector3(g.pos.x, g.pos.y + 0.6, g.pos.z), 0xffd23f, 16, 4);
    if (!this.receno?.has(v)) {
      (this.receno ||= new Set()).add(v);
      g.ui.toast({ icon: '💫', title: 'Ups!', text: tekst });
    }
  }

  provjeriUdarce(now) {
    const g = this.g;
    const { L, st } = this;
    if (this.kraj || g.time - (this.zadnjiUdar ?? -9) < 1.3) return;
    const soba = L.sobe[st.i];
    const p = lokalno(soba, g.pos.x, g.pos.z);
    const y = g.pos.y - soba.y;
    const [fx, fz] = SMJER[soba.h];
    if (soba.tip === 'straza') {
      for (const v of soba.m.valjci) {
        const x = valjakX(v, now);
        if (Math.abs(p.z - v.z) > 1.35 || Math.abs(p.x - x) > VALJAK_R + 0.35 || y > 1.5) continue;
        // odgurne natrag od valjka, prema onoj strani s koje je došao
        const k = p.z > v.z ? -1 : 1;
        this.udarac('valjak', fx * k * 7, fz * k * 7, 'Valjak te odgurnuo. Pričekaj da prođe, pa pretrči iza njega.');
        return;
      }
    } else if (soba.tip === 'cuvar' && st.s.e) {
      const e = st.s.e;
      const c = soba.m.cuvar;
      const d = Math.hypot(p.x - c.x, p.z - c.z);
      if (e.v === 'val') {
        for (let k = 0; k < e.br; k++) {
          const kljuc = `v${e.od}-${k}`;
          const r = ((now - e.od - k * e.raz) / 1000) * e.br_v;
          if (r < 2.4 || Math.abs(d - r) > 0.55 || y > 0.45 || this.pogodci.has(kljuc)) continue;
          this.pogodci.add(kljuc);
          const g0 = globalno(soba, c.x, c.z);
          const dl = Math.hypot(g.pos.x - g0.x, g.pos.z - g0.z) || 1;
          this.udarac('val', ((g.pos.x - g0.x) / dl) * 6, ((g.pos.z - g0.z) / dl) * 6, 'Val te oborio. Skoči tik prije nego što stigne do tebe.');
          return;
        }
      } else if (e.v === 'kamenje') {
        e.k.forEach((q, i) => {
          const dt = now - e.od - q.t;
          const kljuc = `k${e.od}-${i}`;
          if (dt < 0 || dt > 170 || this.pogodci.has(kljuc)) return;
          const dx = p.x - q.x;
          const dz = p.z - q.z;
          const u = Math.hypot(dx, dz);
          if (u > KAMEN_R + 0.1) return;
          this.pogodci.add(kljuc);
          const a = globalno(soba, u ? dx / u : 1, u ? dz / u : 0);
          this.udarac('kamenje', (a.x - soba.cx) * 5, (a.z - soba.cz) * 5, 'Pogodio te kamen. Crveni krug na podu pokazuje gdje će pasti.');
        });
      }
    }
  }

  provjeriPad() {
    const g = this.g;
    const { L, st } = this;
    const soba = sobaNa(L, g.pos.x, g.pos.z) || L.sobe[st.i];
    if (g.pos.y > soba.y - 5.5) return;
    const p = mjestoUlaska(L, Math.min(st.i, soba.i), 1);
    g.pos.set(p.x, p.y + 0.6, p.z);
    g.vel.set(0, 0, 0);
    g.vy = 0;
    g.ry = p.ry;
    g.yaw = p.ry + Math.PI;
    g.snapCamera = true;
    g.audio.splash();
    g.effects.ring(new THREE.Vector3(p.x, p.y + 0.1, p.z), 0x9fd8ff, 1.6, 0.8);
    if (!this.kraj) g.net.send({ t: 'pohod', a: 'udar', v: 'pad' });
  }

  update(dt) {
    const g = this.g;
    if (g.region === 'brod') g.worlds.brod.pohodUlaz?.userData.vrti(dt, g.time);
    if (this.cekaStart && !g.traveling && g.started) {
      const m = this.cekaStart;
      this.cekaStart = null;
      this.kreniUPohod(m);
    }
    this.uPredvorju.update(dt);
    this.odbrojavanje();
    this.hudT -= dt;
    const osvjezi = this.hudT <= 0;
    if (osvjezi) this.hudT = 0.15;
    if (osvjezi && this.otvoren) this.crtaj();
    if (!this.uPohodu || !this.st) {
      if (g.region === 'pohod' && !this.cekaStart && !g.traveling) this.natrag();
      return;
    }
    const now = this.sada();
    if (this.L.mijene.includes('mjesecina') && !g.grounded && !this.nadPonorom()) g.vy += 8 * dt;
    if (this.nadPonorom() && !g.grounded) g.vy -= 26 * dt;
    this.provjeriPad();
    this.provjeriUdarce(now);
    const psi = this.psi();
    this.world.prikazi(dt, g.time, { now, n: this.st.n, ja: g.pos, kam: g.camera.position, mojId: g.selfId, psi, kraj: this.kraj, krajOd: this.krajOd });
    this.world.cestice(g.time, g.pos);
    this.prsteni.forEach((m, i) => {
      const p = psi[i];
      m.visible = !!p && p.y > -3;
      if (!m.visible) return;
      const t = tlo(this.L, this.world.stanje, p.x, p.z);
      m.position.set(p.x, (t > JAMA_Y ? Math.min(t, p.y + 0.2) : p.y) + 0.07, p.z);
      m.material.color.setHex(p.boja);
    });
    if (osvjezi) this.crtajHud();
  }

  // veliko 5 4 3 2 1 prije polaska, gdje god igrač bio
  odbrojavanje() {
    const e = this.moja;
    const s = e?.stanje === 'odbrojava' ? Math.max(1, Math.ceil((e.kad - this.sada()) / 1000)) : 0;
    if (s === this.zadnjiBroj) return;
    this.zadnjiBroj = s;
    this.broj?.classList.toggle('hidden', !s);
    if (!s) return;
    this.broj.innerHTML = `<b>${s}</b><span>${VRSTE[e.vrsta].icon} ${esc(VRSTE[e.vrsta].ime)}</span>`;
    this.g.audio.tone(s === 1 ? 880 : 587, 0.14, 'triangle', 0.18);
  }
}
