// Prozor „🎨 Ukrasi” (tipka ,): oblačenje psa, uređenje doma i „Podrži igru”.
// Ukrasi su samo izgled (ukrasi-podaci.js). Podaci o kupljenim ukrasima dolaze s Workera
// (/api/racun/podrska) i vrijede za sve pse na računu.
//
// Pravila za „Podrži igru” (igru igraju djeca):
//  • vidi se samo kad je naplata uključena na poslužitelju (ili developerskom liku), u svojoj kartici
//  • cijena je uvijek u eurima; nema kutija iznenađenja, odbrojavanja ni poziva na kupnju u igri
//  • kupljeni ukras vezan je uz račun i ne može se dati ni zamijeniti
//  • plaća odrasla osoba na Ko-fiju, nakon provjere; igra ne vidi podatke o plaćanju
import * as THREE from 'three';
import { MOJ_ID, mojPasDef, ZADANI_IZGLED } from './mojpas.js';
import { DOG_BY_ID } from './content.js';
import { createDog } from './models.js';
import { DIJELOVI } from './gradnja-podaci.js';
import { dioModel } from './gradnja-modeli.js';
import { devAktivan } from './developer.js';
import {
  UTORI, UKRASI, UKRASI_PAS, UKRASI_KUCA, UKRAS_IDS, PODRSKA_IDS, PODRSKA_CIJENE, popraviUkrase, imaUkras, izgledPsa, kakoDo, kupiKostima, nasumicno, nosiTekst, smijeBoja, eurTekst, bonIzTeksta,
} from './ukrasi-podaci.js';
import { PALETA, STILOVI } from './ukrasi-stil-podaci.js';
import { obuciPsa, staviUkrase } from './ukrasi-modeli.js';
import { slikaTraga, TRAG_BOJA } from './ukrasi-slike.js';
import { slikaj } from './ukrasi-studio.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS_SAKRIJ = 'bs_podrska_sakrij';
const LS_KUPLJENO = 'bs_ukrasi_'; // + id računa: da ukrasi rade i bez interneta
const TRAG_MAX = 90;
const ls = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* privatni način */
    }
  },
};
const platno = (v) => {
  const c = document.createElement('canvas');
  c.width = c.height = v;
  return c;
};

export class Ukrasi {
  constructor(game) {
    this.g = game;
    this.st = game.progress.ukrasi = popraviUkrase(game.progress.ukrasi);
    this.racun = game.net?.racun || null;
    this.kupljeno = new Set();
    this.ponuda = null; // { ukljuceno, stavke: [id] } s poslužitelja
    this.tab = 'pas';
    this.utor = 'glava';
    this.stil = ''; // filtar u prozoru: '' sve, 'z', 'm', 's' ili 'ima'
    this.prije = null; // odjeća prije „Skini sve” ili spremljenog izgleda, za „Vrati prethodno”
    this.proba = {}; // što igrač isprobava (nije spremljeno)
    this.probaBoje = {}; // i u kojim bojama
    this.dio = 'glava'; // „Podrži igru”: koji dio psa (ili 'dom') i cijena se gleda
    this.cijena = 0;
    this.bon = null; // { bon, cijena } dok igrač bira ukras za kod s maila
    this.korak = null; // „Podrži igru”: { id, faza, … }
    this.slicice = new Map();
    this.portreti = new Map();
    this.cestice = [];
    this.sat = { trag: 0, provjera: 2, proba: 0, upit: 0 };
    this.modal = document.getElementById('ukrasiModal');
    this.body = document.getElementById('ukrasiBody');
    try {
      const l = JSON.parse(ls.get(LS_KUPLJENO + (this.racun?.state?.id || '')) || '[]');
      for (const id of l) if (UKRASI[id]?.eur) this.kupljeno.add(id);
    } catch {
      /* pokvaren zapis */
    }
    this.onClick = (e) => {
      const b = e.target.closest('[data-u]');
      if (b && !b.disabled) this.akcija(b.dataset.u, b.dataset.v);
    };
    this.onChange = (e) => {
      if (e.target.matches('[data-odrasla]') && this.korak) {
        this.korak.odrasla = e.target.checked;
        this.crtaj();
      }
    };
    this.onOtvori = () => this.otvori();
    this.body?.addEventListener('click', this.onClick);
    this.body?.addEventListener('change', this.onChange);
    this.gumb = document.getElementById('ukrasiOpenInv');
    this.gumb?.addEventListener('click', this.onOtvori);
    this.ocistiNosi();
    game.obuci();
    this.povuci();
  }

  dispose() {
    this.body?.removeEventListener('click', this.onClick);
    this.body?.removeEventListener('change', this.onChange);
    this.gumb?.removeEventListener('click', this.onOtvori);
    for (const c of this.cestice) c.s.removeFromParent();
    for (const m of Object.values(this.matTraga || {})) m.dispose();
    for (const t of this.portreti.values()) t?.dispose();
    this.cestice = [];
    this.g.ui.closeModal('ukrasiModal');
  }

  // ------------------------------------------------------------ što igrač ima i nosi
  get ctx() {
    return { razina: this.g.levelInfo.level, questovi: Object.values(this.g.progress.quests || {}).filter((q) => q.status === 'done').length, bozic: this.g.progress.bozic?.zvj || 0, docek: !!this.g.progress.docek?.paket, kupljeno: this.kupljeno, sve: !!this.g.progress.dev };
  }
  ima(id) {
    return imaUkras(this.st, id, this.ctx);
  }
  get tekst() {
    return nosiTekst(izgledPsa(this.st));
  }
  // „Podrži igru” se ne pokazuje ako je naplata isključena ili ju je roditelj sakrio
  get podrskaVidljiva() {
    return !!(this.ponuda?.ukljuceno || devAktivan()) && ls.get(LS_SAKRIJ) !== '1';
  }
  vidljiv(id) {
    return !UKRASI[id].eur || this.ima(id) || this.proba[UKRASI_PAS[id]?.utor] === id;
  }
  // ukras koji igrač više nema (npr. vraćen novac) skida se sa psa
  ocistiNosi() {
    let n = 0;
    for (const [utor, id] of Object.entries(this.st.nosi)) if (!this.ima(id)) {
      delete this.st.nosi[utor];
      n++;
    }
    return n;
  }

  async povuci() {
    const r = this.racun;
    if (!r?.available) return;
    try {
      if (r.signedIn) {
        const j = await r.api('/api/racun/podrska');
        this.ponuda = j.ponuda;
        this.primiKupljeno(j.ukrasi, true);
      } else this.ponuda = await r.api('/api/podrska');
    } catch {
      /* bez interneta vrijedi zadnji zapamćeni popis */
    }
    if (this.otvoren) this.crtaj();
  }
  primiKupljeno(lista, tiho = false) {
    if (!Array.isArray(lista) || this.g.disposed) return [];
    const novi = lista.filter((id) => UKRASI[id]?.eur && !this.kupljeno.has(id));
    this.kupljeno = new Set(lista.filter((id) => UKRASI[id]?.eur));
    ls.set(LS_KUPLJENO + (this.racun?.state?.id || ''), JSON.stringify([...this.kupljeno]));
    if (this.ocistiNosi()) {
      this.g.obuci();
      this.g.saveSoon();
    }
    if (novi.length && !tiho) {
      this.g.audio.achievement?.();
      this.g.ui.toast({ icon: '💛', title: 'Hvala na podršci!', text: `Otključano: ${novi.map((id) => UKRASI[id].name).join(', ')}.`, kind: 'ach', ms: 9000 });
    }
    return novi;
  }

  // ------------------------------------------------------------ portret psa za sliku na zidu
  opisPsa(id) {
    const g = this.g;
    if (id === g.selfId) return { def: g.dogId === MOJ_ID ? mojPasDef(g.progress.mojPas || DOG_BY_ID.moj.izgled || ZADANI_IZGLED) : DOG_BY_ID[g.dogId], kljuc: g.dogId === MOJ_ID ? 'moj:ja' : g.dogId };
    const r = g.remotes.get(id);
    if (!r) return null;
    return { def: r.dogId === MOJ_ID ? mojPasDef(g.mojiPsi?.get(id) || ZADANI_IZGLED) : DOG_BY_ID[r.dogId], kljuc: r.dogId === MOJ_ID ? `moj:${id}` : r.dogId };
  }
  portret(id) {
    const o = this.opisPsa(id);
    if (!o?.def) return null;
    if (!this.portreti.has(o.kljuc)) {
      const pas = createDog(o.def);
      for (let i = 0; i < 8; i++) pas.userData.update(0.05, {});
      pas.rotation.y = 0.4;
      const p = platno(256);
      const s = o.def.look?.size || 1;
      const okvir = new THREE.Box3(new THREE.Vector3(-0.3 * s, 0.62 * s, 0), new THREE.Vector3(0.42 * s, 1.3 * s, 0.6 * s));
      let t = null;
      if (slikaj(pas, p, { okvir, visina: 0.05, margina: 0.6 })) {
        // pozadina ispod psa
        const c = p.getContext('2d');
        c.globalCompositeOperation = 'destination-over';
        const gr = c.createLinearGradient(0, 0, 0, 256);
        gr.addColorStop(0, '#8fd0f0');
        gr.addColorStop(1, '#e8f6d8');
        c.fillStyle = gr;
        c.fillRect(0, 0, 256, 256);
        t = new THREE.CanvasTexture(p);
        t.colorSpace = THREE.SRGBColorSpace;
      }
      this.portreti.set(o.kljuc, t);
    }
    return this.portreti.get(o.kljuc);
  }

  // ------------------------------------------------------------ trag iza psa
  pustiTrag(vrsta, x, y, z) {
    const n = TRAG_BOJA[vrsta];
    if (!n) return;
    this.matTraga ||= {};
    this.redTraga = ((this.redTraga || 0) + 1) % n;
    const key = `${vrsta}${this.redTraga}`;
    this.matTraga[key] ||= new THREE.SpriteMaterial({ map: slikaTraga(vrsta, this.redTraga), transparent: true, depthWrite: false });
    let c = this.cestice.length >= TRAG_MAX ? this.cestice.shift() : null;
    if (!c) {
      c = { s: new THREE.Sprite() };
      c.s.userData.razmakIgnore = true;
      this.g.scene.add(c.s);
    }
    c.s.material = this.matTraga[key];
    c.s.position.set(x + (Math.random() - 0.5) * 0.35, y + 0.15 + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.35);
    c.t = 0;
    c.vy = ['t_lisce', 't_snijeg', 't_latice', 't_dukati', 't_konfeti', 't_kapi', 't_vocke', 't_ruze'].includes(vrsta) ? -0.12 : 0.35;
    c.k = Math.random() * 6;
    c.s.visible = true;
    this.cestice.push(c);
  }
  updateTrag(dt) {
    for (let i = this.cestice.length - 1; i >= 0; i--) {
      const c = this.cestice[i];
      c.t += dt;
      const u = c.t / 1.3;
      if (u >= 1) {
        c.s.removeFromParent();
        this.cestice.splice(i, 1);
        continue;
      }
      c.s.position.y += c.vy * dt;
      c.s.position.x += Math.sin(c.t * 4 + c.k) * 0.25 * dt;
      c.s.scale.setScalar(0.26 * Math.min(1, u * 8) * (1 - u * u));
    }
    this.sat.trag -= dt;
    if (this.sat.trag > 0) return;
    this.sat.trag = 0.09;
    const g = this.g;
    this.zadnje ||= new Map();
    const korak = (id, mesh) => {
      const trag = mesh.userData.trag;
      if (!trag || !mesh.visible) return this.zadnje.delete(id);
      const p = mesh.position;
      const z = this.zadnje.get(id);
      this.zadnje.set(id, { x: p.x, z: p.z });
      const d = z ? Math.hypot(p.x - z.x, p.z - z.z) : 0;
      if (d > 0.1 && d < 4) this.pustiTrag(trag, p.x, p.y, p.z);
    };
    korak('ja', g.dog);
    for (const r of g.remotes.values()) if (r.region === g.region) korak(r.id, r.mesh);
  }

  update(dt) {
    this.updateTrag(dt);
    if (this.otvoren) {
      this.sat.proba -= dt;
      if (this.sat.proba <= 0) {
        this.sat.proba = 0.06;
        this.crtajProbu(0.06);
      }
      this.slicicaDalje();
      // kad odrasla osoba plati na Ko-fiju, ukras se pojavi sam
      if (this.korak?.kod) {
        this.sat.upit -= dt;
        if (this.sat.upit <= 0) {
          this.sat.upit = 12;
          this.provjeriUplatu();
        }
      }
    }
    this.sat.provjera -= dt;
    if (this.sat.provjera > 0) return;
    this.sat.provjera = 4;
    this.javiOsvojeno();
  }
  // ukras osvojen razinom ili questovima: jedna obavijest i za više njih odjednom
  javiOsvojeno() {
    if (this.g.progress.dev) return;
    const ctx = this.ctx;
    const novi = UKRAS_IDS.filter((id) => UKRASI[id].uvjet && !this.st.javljeno[id] && imaUkras(this.st, id, ctx));
    if (!novi.length) return;
    for (const id of novi) this.st.javljeno[id] = 1;
    this.g.ui.toast({ icon: '🎨', title: novi.length > 1 ? 'Osvojeni ukrasi!' : `Osvojen ukras: ${UKRASI[novi[0]].name}`, text: `${novi.length > 1 ? `${novi.map((id) => UKRASI[id].name).join(', ')}. ` : ''}Pogledaj ${this.g.isTouch() ? '🎨 Ukrasi' : '🎨 Ukrasi (tipka ,)'}.`, ms: 8000, usput: true });
    this.g.saveSoon();
  }

  // ------------------------------------------------------------ prozor
  get otvoren() {
    return !!this.modal && !this.modal.classList.contains('hidden');
  }
  otvori(tab) {
    const ui = this.g.ui;
    if (this.otvoren && !tab) return ui.closeModal('ukrasiModal');
    ui.closeAllModals();
    if (tab) this.tab = tab; // isprobana kombinacija čeka i kad se prozor zatvori
    this.korak = null;
    this.noviPas();
    this.crtaj();
    ui.showModal('ukrasiModal');
    if (!this.ponuda) this.povuci();
  }
  // probna soba: kopija psa s opremom i ukrasima
  noviPas() {
    const o = this.opisPsa(this.g.selfId);
    this.lutka = createDog(o.def);
    this.model = null; // pas za sličice
    this.lutkaRy = 0.55;
    const s = o.def.look?.size || 1;
    this.lutkaOkvir = new THREE.Box3(new THREE.Vector3(-0.8 * s, -0.05, -0.8 * s), new THREE.Vector3(0.8 * s, 1.75 * s, 0.8 * s));
    this.obuciLutku();
  }
  get bojeProbe() {
    return { ...this.st.boje, ...this.probaBoje };
  }
  get izgledProbe() {
    const n = { ...this.st.nosi, ...this.proba };
    for (const k of Object.keys(n)) if (!n[k]) delete n[k];
    return n;
  }
  obuciLutku() {
    if (this.lutka) obuciPsa(this.lutka, this.g.progress.equipped, izgledPsa({ nosi: this.izgledProbe, boje: this.bojeProbe }));
  }
  crtajProbu(dt) {
    const c = this.body?.querySelector('#ukrasiProba');
    if (!c || !this.lutka) return;
    this.lutkaRy += dt * 0.55;
    this.lutka.rotation.y = this.lutkaRy;
    this.lutka.userData.update(dt, { wag: 1 });
    slikaj(this.lutka, c, { okvir: this.lutkaOkvir, visina: 0.12, margina: 0.52 });
  }

  // sličice se crtaju jedna po jedna dok je prozor otvoren, da igra ne zastane
  slicicaDalje() {
    const el = this.body?.querySelector('canvas[data-slika]:not([data-ok])');
    if (!el) return;
    el.dataset.ok = '1';
    const id = el.dataset.slika;
    const utor = UKRASI_PAS[id]?.utor;
    const kljuc = `${id}${this.bojeProbe[id] || ''}`;
    if (!this.slicice.has(kljuc)) {
      const p = platno(160);
      if (utor === 'trag') {
        const c = p.getContext('2d');
        const n = TRAG_BOJA[id];
        for (let i = 0; i < 9; i++) c.drawImage(slikaTraga(id, i % n).image, 6 + i * 14, 60 + Math.sin(i * 1.1) * 38, 24 + i * 2.6, 24 + i * 2.6);
      } else if (utor) {
        const o = this.opisPsa(this.g.selfId);
        const pas = (this.model ||= createDog(o.def));
        staviUkrase(pas, izgledPsa({ nosi: { [utor]: id }, boje: this.bojeProbe }));
        for (let i = 0; i < 5; i++) pas.userData.update(0.05, {});
        const s = o.def.look?.size || 1;
        // kut psa, središte kadra (u prostoru psa) i polumjer
        const [kut, x, y, z, R] = { glava: [0.6, 0, 1.2, 0.5, 0.6], usi: [0.45, 0, 1.16, 0.5, 0.42], tijelo: [0.85, 0, 0.72, 0, 0.78], oci: [0.5, 0, 1.05, 0.6, 0.42], sape: [0.7, 0, 0.35, 0.05, 0.62], aura: [0.6, 0, 0.84, 0, 1.02], vrat: [0.45, 0, 0.78, 0.42, 0.42], leda: [0.8, 0, 0.98, 0, 0.88], rep: [2.5, 0, 0.95, -0.55, 0.55] }[utor];
        pas.rotation.y = kut;
        const o3 = new THREE.Vector3(x, y, z).multiplyScalar(s).applyAxisAngle(new THREE.Vector3(0, 1, 0), kut);
        slikaj(pas, p, { okvir: new THREE.Box3().setFromCenterAndSize(o3, new THREE.Vector3(R, R * 2, R).multiplyScalar(s)), visina: 0.12, margina: 0.52 });
      } else {
        const m = dioModel({ id, c: 0, l: 0, r: 0 }, { x: 0, y: 0, z: 0 }, { portret: () => this.portret(this.g.selfId) });
        m.group.rotation.y = DIJELOVI[id].zidni ? 0.25 : 0.5;
        slikaj(m.group, p, { visina: DIJELOVI[id].tepih ? 0.7 : DIJELOVI[id].zidni ? 0.04 : 0.28 });
      }
      this.slicice.set(kljuc, p);
    }
    el.getContext('2d').drawImage(this.slicice.get(kljuc), 0, 0);
  }

  crtaj() {
    if (!this.body) return;
    const stara = this.body.querySelector('.ukSadrzaj')?.scrollTop || 0;
    const tabovi = [['pas', '🐕 Pas'], ['kuca', '🏡 Dom']];
    if (this.podrskaVidljiva) tabovi.push(['podrska', '💛 Podrži igru']);
    if (!tabovi.some(([t]) => t === this.tab)) this.tab = 'pas';
    const kljuc = `${this.tab}|${this.utor}|${this.stil}|${this.dio}|${this.cijena}|${this.korak?.id || ''}`;
    const h = { pas: () => this.htmlPas(), kuca: () => this.htmlKuca(), podrska: () => (this.korak ? this.htmlKorak() : this.htmlPodrska()) }[this.tab]();
    this.body.innerHTML = `<div class="zTabs ukTabs">${tabovi.map(([t, n]) => `<button type="button" class="zTab ${t === this.tab ? 'on' : ''}" data-u="tab" data-v="${t}">${n}</button>`).join('')}<span class="ukKosti">🦴 ${this.g.progress.bones || 0}</span></div>${h}`;
    const s = this.body.querySelector('.ukSadrzaj');
    if (s && kljuc === this.zadnjiKljuc) s.scrollTop = stara;
    this.zadnjiKljuc = kljuc;
    const bon = document.getElementById('ukBonPolje');
    if (bon) {
      bon.value = this.bonUpis || '';
      bon.addEventListener('input', () => {
        this.bonUpis = bon.value;
      });
    }
    // na uskom ekranu redovi idu u stranu: odabrani gumb ostaje vidljiv
    for (const r of this.body.querySelectorAll('.ukUtori')) {
      const on = r.querySelector('.on');
      if (on) r.scrollLeft = on.offsetLeft - r.offsetLeft - (r.clientWidth - on.offsetWidth) / 2;
    }
    this.sat.proba = 0;
  }
  kartica(id, gumbi, { oznaka = '', cls = '' } = {}) {
    const u = UKRASI[id];
    return `<div class="ukKart ${cls}"><canvas width="160" height="160" data-slika="${id}"></canvas>${oznaka ? `<i class="ukOzn">${oznaka}</i>` : ''}<b>${esc(u.name)}</b><small>${esc(u.opis)}</small><div class="ukGumbi">${gumbi}</div></div>`;
  }
  gumbKupi(id) {
    const u = UKRASI[id];
    if (u.eur) return '<button type="button" class="dlgBtn small" data-u="tab" data-v="podrska">← 💛 Podrži igru</button>';
    if (u.uvjet || u.advent) return `<span class="ukZaklj">🔒 ${esc(kakoDo(id))}</span>`;
    return `<button type="button" class="dlgBtn small" data-u="kupi" data-v="${id}" ${(this.g.progress.bones || 0) < u.kosti ? 'disabled' : ''}>🦴 ${u.kosti}</button>`;
  }
  htmlPas() {
    const n = this.izgledProbe;
    const kart = Object.keys(UKRASI_PAS).filter((id) => UKRASI_PAS[id].utor === this.utor && this.vidljiv(id) && (!this.stil || (this.stil === 'ima' ? this.ima(id) : UKRASI_PAS[id].stil === this.stil))).map((id) => {
      const ima = this.ima(id);
      const nosi = this.st.nosi[this.utor] === id;
      const proba = n[this.utor] === id;
      return this.kartica(id, (ima
        ? `<button type="button" class="dlgBtn small ${nosi ? '' : 'primary'}" data-u="${nosi ? 'skini' : 'obuci'}" data-v="${id}">${nosi ? 'Skini' : 'Obuci'}</button>`
        : this.gumbKupi(id)) + (nosi || ima ? '' : `<button type="button" class="ghostBtn" data-u="proba" data-v="${id}">${proba ? 'Makni' : 'Isprobaj'}</button>`), { cls: nosi ? 'nosi' : proba ? 'proba' : ima ? 'ima' : '', oznaka: nosi ? '✓ nosi' : '' });
    }).join('');
    const isprobava = Object.keys(this.proba).length > 0;
    const zadrzi = Object.values(this.proba).some((id) => id && this.ima(id));
    const naPsu = n[this.utor];
    const boje = naPsu && UKRASI_PAS[naPsu].boja !== undefined ? `<div class="ukBoje" role="group" aria-label="Boja ukrasa"><button type="button" class="${this.bojeProbe[naPsu] ? '' : 'on'}" data-u="boja" data-v="" style="--b:#${UKRASI_PAS[naPsu].boja.toString(16).padStart(6, '0')}" title="početna boja" aria-label="početna boja">↺</button>${Object.entries(PALETA).map(([s, b]) => `<button type="button" class="${this.bojeProbe[naPsu] === s ? 'on' : ''}" data-u="boja" data-v="${s}" style="--b:#${b.hex.toString(16).padStart(6, '0')}" title="${b.name}" aria-label="${b.name}"></button>`).join('')}</div>` : '';
    const izgledi = this.st.izgledi.map((iz, i) => `<span><button type="button" class="ghostBtn" data-u="izgled" data-v="${i}" ${iz ? '' : 'disabled'}>👗 ${i + 1}</button><button type="button" class="ghostBtn" data-u="spremiIzgled" data-v="${i}" title="Spremi izgled" aria-label="Spremi izgled ${i + 1}">💾</button></span>`).join('');
    return `<div class="ukPas"><div class="ukSoba"><canvas id="ukrasiProba" width="384" height="384"></canvas><div class="ukAlati"><small>${isprobava ? 'Isprobavaš. Ovako bi izgledalo.' : 'Ovako te vide drugi igrači.'}</small>${boje}
      <div class="ukGumbi">${isprobava ? `${zadrzi ? '<button type="button" class="dlgBtn small primary" data-u="zadrzi">Zadrži</button>' : ''}<button type="button" class="ghostBtn" data-u="odbaci">Vrati staro</button>` : ''}<button type="button" class="ghostBtn" data-u="kocka">🎲 Iznenadi me</button>${this.prije && !isprobava ? '<button type="button" class="ghostBtn" data-u="prethodno">↩ Vrati prethodno</button>' : ''}${Object.keys(this.st.nosi).length && !isprobava ? '<button type="button" class="ghostBtn" data-u="skiniSve">Skini sve</button>' : ''}</div>
      ${isprobava ? '' : `<div class="ukIzgledi">${izgledi}</div>`}</div></div>
      <div class="ukDesno"><div class="ukUtori">${UTORI.map((u) => `<button type="button" class="${u.id === this.utor ? 'on' : ''}" data-u="utor" data-v="${u.id}">${u.icon} ${u.name}${this.st.nosi[u.id] ? ' ✓' : ''}</button>`).join('')}</div>
      <div class="ukUtori ukStilovi">${[...STILOVI, { id: 'ima', name: 'Moji ukrasi', icon: '✓' }].map((s) => `<button type="button" class="${s.id === this.stil ? 'on' : ''}" data-u="stil" data-v="${s.id}">${s.icon} ${s.name}</button>`).join('')}</div>
      <div class="ukSadrzaj">${this.stil === 'z' || this.stil === 'm' ? '<p class="ukNap">Ovo su samo prijedlozi. Svaki pas smije nositi sve što ti se sviđa.</p>' : ''}${kart ? `<div class="ukGrid">${kart}</div>` : `<p class="ukNap">${this.stil === 'ima' ? 'Za ovo mjesto još nemaš ukras.' : 'Ovdje nema ukrasa u tom stilu.'}</p>`}</div></div></div>`;
  }
  htmlKuca() {
    const uDv = this.g.gradnja?.uDivljini;
    const grupa = (naslov, uvjet) => `<h3>${naslov}</h3><div class="ukGrid">${Object.keys(UKRASI_KUCA).filter((id) => uvjet(UKRASI_KUCA[id]) && this.vidljiv(id)).map((id) => this.kartica(id, this.ima(id)
      ? (uDv ? `<button type="button" class="dlgBtn small primary" data-u="gradi" data-v="${id}">Postavi</button>` : '<span class="ukZaklj ok">✓ Tvoje</span>')
      : this.gumbKupi(id), { cls: this.ima(id) ? 'ima' : '' })).join('')}</div>`;
    return `<div class="ukSadrzaj"><p class="ukUvod">Ukras nabaviš jednom, a na svoju parcelu u Divljini ga postavljaš <b>besplatno i koliko puta želiš</b>. Slike idu na puni zid, a na tepih možeš staviti namještaj.${uDv ? '' : ' Postavlja se kad si u Divljini.'}</p>
      ${grupa('🖼️ Na zid', (u) => u.zidni)}${grupa('🟥 Tepisi', (u) => u.tepih)}${grupa('🛋️ Namještaj i dvorište', (u) => !u.zidni && !u.tepih)}</div>`;
  }

  // ------------------------------------------------------------ Podrži igru
  // probna uplata prije otvaranja svima: kupnju vidi samo developerski lik
  get naplataRadi() {
    return !!(this.ponuda?.ukljuceno || (this.ponuda?.proba && devAktivan()));
  }
  htmlPodrska() {
    const radi = this.naplataRadi;
    const bon = this.bon;
    const nudi = new Set(this.ponuda?.stavke || []);
    const cijena = bon ? bon.cijena : this.cijena;
    const dioOd = (id) => UKRASI_PAS[id]?.utor || 'dom';
    const uPonudi = PODRSKA_IDS.filter((id) => bon || !radi || nudi.has(id) || this.kupljeno.has(id));
    const lista = uPonudi.filter((id) => dioOd(id) === this.dio && (!cijena || UKRASI[id].eur === cijena));
    const gumb = (id) => {
      if (this.kupljeno.has(id)) return '<span class="ukZaklj ok">✓ Tvoje. Hvala!</span>';
      const glavni = bon
        ? `<button type="button" class="dlgBtn small primary" data-u="bonIzbor" data-v="${id}">Izaberi</button>`
        : `<button type="button" class="dlgBtn small" data-u="podrzi" data-v="${id}" ${radi ? '' : 'disabled'}>${eurTekst(UKRASI[id].eur)}</button>`;
      return glavni + (UKRASI_PAS[id] ? `<button type="button" class="ghostBtn" data-u="pogledaj" data-v="${id}">Na psu</button>` : '');
    };
    const dijelovi = [...UTORI, { id: 'dom', name: 'Dom', icon: '🏡' }];
    return `<div class="ukSadrzaj"><div class="ukInfo"><b>Za odrasle.</b> Igra je besplatna i takva ostaje. Ovim ukrasima odrasla osoba može pomoći platiti server i održavanje igre.
        <ul><li>Ukrasi su <b>samo izgled</b>: pas zbog njih nije jači ni brži i ne napreduje brže.</li><li>To je jednokratna kupnja, bez pretplate. Vrijedi za sve pse na računu.</li><li>Ukras ostaje na tvom računu. Ne može se dati ni zamijeniti s drugim igračem.</li><li>Ovo nije donacija skloništima. Njima se pomaže izravno, u Dolini skloništa.</li></ul></div>
      ${radi && !this.ponuda.ukljuceno ? '<p class="ukNap">🛠️ Probna naplata: ovo vidi samo developerski lik, a uplata je prava.</p>' : ''}
      ${radi ? '' : '<p class="ukNap">🛠️ Naplata nije uključena. Ovo vidi samo developerski lik.</p>'}
      ${bon ? `<div class="ukInfo">Kod <b>${esc(bon.bon)}</b> vrijedi za jedan ukras od <b>${eurTekst(bon.cijena)}</b>. Izaberi koji želiš. Izbor se poslije ne može promijeniti. <button type="button" class="ghostBtn" data-u="bonOdustani">Odustani</button></div>` : ''}
      <div class="ukUtori">${dijelovi.map((u) => `<button type="button" class="${u.id === this.dio ? 'on' : ''}" data-u="dio" data-v="${u.id}">${u.icon} ${u.name}</button>`).join('')}</div>
      ${bon ? '' : `<div class="ukUtori ukCijene">${[0, ...PODRSKA_CIJENE].map((c) => `<button type="button" class="${c === this.cijena ? 'on' : ''}" data-u="cijena" data-v="${c}">${c ? eurTekst(c) : 'Sve cijene'}</button>`).join('')}</div>`}
      ${this.porukaBona ? `<p class="ukNap" role="status">${esc(this.porukaBona)}</p>` : ''}
      ${lista.length ? `<div class="ukGrid">${lista.map((id) => this.kartica(id, gumb(id), { cls: this.kupljeno.has(id) ? 'ima' : '' })).join('')}</div>` : '<p class="ukNap">Ovdje nema ukrasa te cijene. Pogledaj drugi dio.</p>'}
      ${bon ? '' : '<div class="ukBon"><label for="ukBonPolje">Kod s maila (DAR-…)</label><input id="ukBonPolje" maxlength="20" autocomplete="off" placeholder="DAR-XXXXXXXXXX"><button type="button" class="dlgBtn small" data-u="bon">Upiši kod</button></div>'}
      <button type="button" class="ghostBtn" data-u="sakrij">Sakrij ovu karticu na ovom uređaju</button></div>`;
  }
  htmlKorak() {
    const k = this.korak;
    const u = UKRASI[k.id];
    const glava = `<div class="ukKorakGlava"><canvas width="160" height="160" data-slika="${k.id}"></canvas><div><b>${esc(u.name)}</b><span>${eurTekst(u.eur)}</span><small>${esc(u.opis)}</small></div></div>`;
    let h;
    if (k.gotovo) h = `<p class="ukVeliko">💛 Hvala! Ukras je na računu.</p><button type="button" class="dlgBtn primary" data-u="natrag">U redu</button>`;
    else if (!this.racun?.signedIn) h = '<p>Za ovo treba račun igrača, da ukras ostane tvoj na svakom uređaju.</p>';
    else if (!k.kod) h = `<p>Ovaj korak radi <b>odrasla osoba</b>.</p>
        <label class="ukKvacica"><input type="checkbox" data-odrasla ${k.odrasla ? 'checked' : ''}> Imam 18 ili više godina i ja plaćam.</label>
        <label class="ukRacun">Koliko je ${k.a} × ${k.b}? <input id="ukRacunPolje" inputmode="numeric" maxlength="4" autocomplete="off"></label>
        ${k.greska ? `<p class="ukGreska">${esc(k.greska)}</p>` : ''}
        <button type="button" class="dlgBtn primary" data-u="dalje" ${k.odrasla && !k.ceka ? '' : 'disabled'}>${k.ceka ? 'Pričekaj…' : 'Dalje'}</button>`;
    else h = `<ol class="ukUpute"><li>Kopiraj kod: <code>${esc(k.kod)}</code> <button type="button" class="ghostBtn" data-u="kopiraj">${k.kopirano ? '✓ Kopirano' : 'Kopiraj'}</button></li>
        <li><a class="dlgBtn primary" href="${esc(k.url)}" target="_blank" rel="noopener noreferrer">Otvori Ko-fi (${eurTekst(u.eur)})</a></li>
        <li>Na Ko-fiju klikni „Buy now”, kod zalijepi u polje <b>„Your display name”</b> i plati. Ako ga zaboraviš, ne brini: na mail kupca stiže kod kojim se ukras izabere u igri.</li></ol>
        <p class="ukNap">Ukras se pojavi sam, obično za manje od minute. Ovaj prozor možeš i zatvoriti.</p>
        <p class="ukNap">Predomisliš li se u roku od 14 dana, javi se porukom na Ko-fiju: novac se vraća, a ukras se miče s računa.</p>
        <button type="button" class="dlgBtn small" data-u="provjeri">Provjeri sada</button>${k.poruka ? `<p class="ukNap">${esc(k.poruka)}</p>` : ''}`;
    return `<div class="ukSadrzaj ukKorak">${glava}${h}<button type="button" class="ghostBtn" data-u="natrag">← Natrag</button></div>`;
  }
  async naruci() {
    const k = this.korak;
    const v = Number(document.getElementById('ukRacunPolje')?.value);
    if (!k?.odrasla) return;
    if (v !== k.a * k.b) {
      Object.assign(k, this.zadatak(), { greska: 'Rezultat nije točan. Pokušaj ponovno.' });
      return this.crtaj();
    }
    k.ceka = true;
    k.greska = '';
    this.crtaj();
    try {
      const r = await this.racun.api('/api/racun/podrska', { ukras: k.id });
      k.kod = r.kod;
      k.url = r.url;
      this.sat.upit = 20;
    } catch (err) {
      k.greska = err.message;
    }
    k.ceka = false;
    if (this.korak === k) this.crtaj();
  }
  zadatak() {
    return { a: 12 + Math.floor(Math.random() * 8), b: 6 + Math.floor(Math.random() * 4) };
  }
  async provjeriUplatu(rucno = false) {
    const k = this.korak;
    if (!k || k.upit) return;
    k.upit = true;
    try {
      this.primiKupljeno((await this.racun.api('/api/racun/podrska')).ukrasi);
      if (this.kupljeno.has(k.id)) {
        k.gotovo = true;
        k.kod = null;
      } else if (rucno) k.poruka = 'Uplata još nije stigla. Pričekaj minutu.';
    } catch (err) {
      if (rucno) k.poruka = err.message;
    }
    k.upit = false;
    if (this.korak === k && (rucno || k.gotovo)) this.crtaj();
  }
  // kod s maila: prvo se provjeri koliko vrijedi, a onda igrač izabere ukras te cijene
  async upisiBon(ukras) {
    const bon = this.bon?.bon || bonIzTeksta(document.getElementById('ukBonPolje')?.value);
    if (this.bonCeka) return;
    if (!bon) this.porukaBona = 'Kod izgleda ovako: DAR- i još 10 znakova.';
    else if (!this.racun?.signedIn) this.porukaBona = 'Prvo se prijavi svojim računom.';
    else {
      this.bonCeka = true;
      try {
        const r = await this.racun.api('/api/racun/podrska/bon', ukras ? { bon, ukras } : { bon });
        if (r.izaberi) {
          this.bon = { bon, cijena: r.cijena };
          this.bonUpis = bon;
          this.porukaBona = '';
        } else {
          this.bon = null;
          this.bonUpis = '';
          this.primiKupljeno(r.ukrasi);
          this.porukaBona = `Otključano: ${UKRASI[r.ukras]?.name || r.ukras}. Hvala!`;
        }
      } catch (err) {
        this.porukaBona = err.message;
      }
      this.bonCeka = false;
    }
    if (this.otvoren) this.crtaj();
  }

  // ------------------------------------------------------------ radnje
  odbaci() {
    this.proba = {};
    this.probaBoje = {};
    this.obuciLutku();
  }
  zapamtiPrije() {
    this.prije = Object.keys(this.st.nosi).length ? { nosi: { ...this.st.nosi }, boje: { ...this.st.boje } } : null;
  }
  spremi() {
    this.g.obuci();
    this.obuciLutku();
    this.g.updateHud(true);
    this.g.saveSoon();
  }
  akcija(a, v) {
    const g = this.g;
    const utor = UKRASI_PAS[v]?.utor;
    switch (a) {
      case 'tab':
        this.tab = v;
        this.korak = null;
        this.porukaBona = '';
        break;
      case 'utor':
        this.utor = v;
        break;
      case 'stil':
        this.stil = v;
        break;
      case 'boja': {
        const id = this.izgledProbe[this.utor];
        delete this.probaBoje[id];
        if (smijeBoja(id, v)) this.st.boje[id] = v;
        else delete this.st.boje[id];
        this.spremi();
        break;
      }
      case 'kocka': {
        // iz onoga što igrač ima; dok nema gotovo ništa, isprobava se bilo što
        const moji = UTORI.map((u) => [u.id, Object.keys(UKRASI_PAS).filter((id) => UKRASI_PAS[id].utor === u.id && this.ima(id))]);
        const svi = moji.filter(([, l]) => l.length).length < 3;
        const r = nasumicno(Object.fromEntries(svi ? UTORI.map((u) => [u.id, Object.keys(UKRASI_PAS).filter((id) => UKRASI_PAS[id].utor === u.id && this.vidljiv(id))]) : moji));
        this.probaBoje = r.boje;
        this.proba = Object.fromEntries(UTORI.map((u) => [u.id, r.nosi[u.id]]));
        this.obuciLutku();
        break;
      }
      case 'zadrzi':
        for (const [u, id] of Object.entries(this.proba)) {
          if (!id) delete this.st.nosi[u];
          else if (this.ima(id)) this.st.nosi[u] = id;
        }
        Object.assign(this.st.boje, this.probaBoje);
        this.proba = {};
        this.probaBoje = {};
        g.audio.success?.();
        this.spremi();
        break;
      case 'odbaci':
        this.odbaci();
        break;
      case 'prethodno':
        if (!this.prije) return;
        this.st.nosi = this.prije.nosi;
        this.st.boje = this.prije.boje;
        this.prije = null;
        this.spremi();
        break;
      case 'spremiIzgled':
        if (this.st.izgledi[v] && this.zamijeni !== v) {
          this.zamijeni = v;
          g.ui.toast({ icon: '💾', title: `Izgled ${Number(v) + 1} već postoji`, text: 'Dodirni 💾 još jednom da ga zamijeniš.' });
          return;
        }
        this.zamijeni = null;
        this.st.izgledi[v] = { nosi: { ...this.st.nosi }, boje: Object.fromEntries(Object.values(this.st.nosi).filter((id) => this.st.boje[id]).map((id) => [id, this.st.boje[id]])) };
        g.ui.toast({ icon: '💾', title: `Izgled ${Number(v) + 1} je spremljen`, text: 'Vrati ga kad god želiš.' });
        g.saveSoon();
        break;
      case 'izgled': {
        const iz = this.st.izgledi[v];
        if (!iz) return;
        this.zapamtiPrije();
        this.st.nosi = Object.fromEntries(Object.entries(iz.nosi).filter(([, id]) => this.ima(id)));
        for (const id of Object.values(this.st.nosi)) if (!iz.boje[id]) delete this.st.boje[id];
        Object.assign(this.st.boje, iz.boje);
        this.proba = {};
        this.probaBoje = {};
        g.audio.success?.();
        this.spremi();
        break;
      }
      case 'proba':
        this.proba[utor] = this.izgledProbe[utor] === v ? undefined : v;
        this.obuciLutku();
        break;
      case 'obuci':
        if (!this.ima(v)) return;
        this.st.nosi[utor] = v;
        delete this.proba[utor];
        g.audio.success?.();
        this.spremi();
        break;
      case 'skini':
        delete this.st.nosi[utor];
        delete this.proba[utor];
        g.audio.ui?.();
        this.spremi();
        break;
      case 'skiniSve':
        this.zapamtiPrije();
        this.st.nosi = {};
        this.proba = {};
        this.spremi();
        break;
      case 'kupi': {
        const r = kupiKostima(this.st, g.progress, v);
        if (r) {
          g.audio.error?.();
          g.ui.toast({ icon: '🦴', title: UKRASI[v].name, text: r });
          break;
        }
        if (utor) {
          this.st.nosi[utor] = v;
          delete this.proba[utor];
        }
        g.audio.success?.();
        g.ui.toast({ icon: UKRASI[v].icon, title: `Novi ukras: ${UKRASI[v].name}`, text: utor ? 'Tvoj pas ga već nosi.' : 'Postavi ga na svojoj parceli u Divljini.' });
        this.spremi();
        break;
      }
      case 'gradi':
        g.ui.closeAllModals();
        g.gradnja.udjiUGradnju(v, null, true);
        return;
      case 'dio':
        this.dio = v;
        break;
      case 'cijena':
        this.cijena = Number(v);
        break;
      case 'pogledaj':
        // ukras na psu u probnoj sobi
        this.tab = 'pas';
        this.utor = utor;
        this.proba[utor] = v;
        this.obuciLutku();
        break;
      case 'bonIzbor':
        this.upisiBon(v);
        return;
      case 'bonOdustani':
        this.bon = null;
        break;
      case 'podrzi':
        this.korak = { id: v, ...this.zadatak() };
        break;
      case 'natrag':
        this.korak = null;
        break;
      case 'dalje':
        this.naruci();
        return;
      case 'kopiraj':
        navigator.clipboard?.writeText(this.korak.kod).then(() => {
          if (this.korak) this.korak.kopirano = true;
          this.crtaj();
        }, () => {});
        return;
      case 'provjeri':
        this.provjeriUplatu(true);
        return;
      case 'bon':
        this.upisiBon();
        return;
      case 'sakrij':
        ls.set(LS_SAKRIJ, '1');
        g.ui.toast({ icon: '💛', title: 'Kartica je sakrivena', text: 'Vraća se u Postavkama (O).' });
        break;
      default:
        return;
    }
    this.crtaj();
  }
  // Postavke: pokaži ili sakrij „Podrži igru” na ovom uređaju
  static get sakriveno() {
    return ls.get(LS_SAKRIJ) === '1';
  }
  static sakrij(da) {
    ls.set(LS_SAKRIJ, da ? '1' : '');
  }
}
