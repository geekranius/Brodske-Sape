// Tržnice po svjetovima: štandovi (3D), prozor za trgovanje, cjenkanje, narudžbe i ugled.
// Podaci su u trznice-sadrzaj.js, pravila u trznice-logika.js.
import * as THREE from 'three';
import { ITEMS, RARITY, REGION_INFO } from './content.js';
import { boxCollider, circleCollider } from './physics.js';
import { TRZNICE, TRZNICE_IDS, RASPORED, ROBA, ROBA_IDS, DOMA, KOLICA, UGLED, POSEBNO_OD, uSvijet } from './trznice-sadrzaj.js';
import {
  danas, stanjeTrznica, uKolicima, kapacitet, razinaUgleda, cijenaZa, ZALIHA, POTRAZNJA, trazenaRoba, nabavna, otkupna,
  najboljaProdaja, ponuda, opisStvari, narudzbe, gdjeNabaviti, poljeCjenkanja, ishodCjenkanja, kazaljka,
} from './trznice-logika.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ------------------------------------------------------------------ ŠTANDOVI
const G = {
  ploha: new THREE.BoxGeometry(3, 0.12, 1.3), noga: new THREE.BoxGeometry(0.1, 0.86, 0.1), stup: new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6),
  pruga: new THREE.BoxGeometry(0.4, 0.06, 2.1), resa: new THREE.BoxGeometry(0.4, 0.26, 0.04), gajba: new THREE.BoxGeometry(0.72, 0.18, 0.62),
  kutija: new THREE.BoxGeometry(0.8, 0.6, 0.7), bacva: new THREE.CylinderGeometry(0.34, 0.3, 0.85, 12), obruc: new THREE.CylinderGeometry(0.352, 0.352, 0.06, 12),
  kugla: new THREE.SphereGeometry(0.11, 10, 8), valjak: new THREE.CylinderGeometry(0.1, 0.12, 0.26, 10), kocka: new THREE.BoxGeometry(0.22, 0.16, 0.22),
  suknja: new THREE.BoxGeometry(2.96, 0.72, 0.05), lampa: new THREE.SphereGeometry(0.16, 10, 8), papir: new THREE.BoxGeometry(0.34, 0.4, 0.02),
};
const M = new Map();
const mat = (c, o) => { const k = `${c}|${o ? JSON.stringify(o) : ''}`; if (!M.has(k)) M.set(k, new THREE.MeshLambertMaterial({ color: c, ...o })); return M.get(k); };

// boje i oblici robe po kraju: [oblik, boja]
const IZLOG = {
  brod: [['kocka', 0xc9303a], ['kugla', 0xe8b93a], ['valjak', 0xf2ede0]],
  poloj: [['valjak', 0xb08a5a], ['kocka', 0x9fb4c0], ['kugla', 0x7a5a32]],
  ramarin: [['valjak', 0xf2d98a], ['kocka', 0x7a4a2a], ['kugla', 0xf4ead8]],
  vinogorje: [['kugla', 0x6b3f8a], ['kugla', 0x8a5a32], ['valjak', 0x7a2f5a]],
  dilj: [['kugla', 0xc98d5a], ['kocka', 0x5f8f3c], ['valjak', 0xc4553f]],
  papuk: [['kocka', 0xc0392b], ['valjak', 0x8a5a2a], ['kocka', 0x2f6f9a]],
  divljina: [['valjak', 0xb0603a], ['kugla', 0xd9c39a], ['kocka', 0x6b7a5a]],
};

function natpis(text, icon, boja) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 200;
  const x = c.getContext('2d');
  x.fillStyle = '#5a3a20';
  x.fillRect(0, 0, 1024, 200);
  x.fillStyle = `#${boja.toString(16).padStart(6, '0')}`;
  x.fillRect(14, 14, 996, 172);
  x.fillStyle = 'rgba(30,18,8,.55)';
  x.fillRect(28, 28, 968, 144);
  x.fillStyle = '#fff3d6';
  x.font = '900 84px "Segoe UI", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(`${icon} ${text}`, 512, 104, 930);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return new THREE.MeshLambertMaterial({ map: t });
}

/** Sagradi tržnice u svjetovima (poziva se jednom, kao i ostali ulazi u main.js). */
export function addTrznice(worlds) {
  for (const t of Object.values(TRZNICE)) {
    const w = worlds[t.region];
    if (!w) continue;
    const grp = new THREE.Group();
    grp.name = `trznica:${t.id}`;
    grp.userData.nepomicno = true;
    const tlo = (p) => { const s = uSvijet(t, p); return w.groundHeight(s.x, s.z); };
    const sudar = (p, sir, dub, h, o) => { const s = uSvijet(t, p); w.colliders.push(Object.assign(boxCollider(s.x, s.z, sir, dub, t.ry, tlo(p) + h, o), { base: tlo(p) - 0.3 })); };
    // dijelovi jedne skupine stoje na tlu na svojem mjestu (Dilj je brdovit)
    const skupina = (p, ry = 0) => { const g = new THREE.Group(); g.position.set(p.x, tlo(p), p.z); g.rotation.y = ry; grp.add(g); return g; };
    const dodaj = (g, geo, m, x, y, z, sjena = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sjena; o.receiveShadow = true; g.add(o); return o; };
    const drvo = mat(0x8a6038);
    const tamno = mat(0x5f4128);
    const bijelo = mat(0xf7f0e0);

    RASPORED.standovi.forEach((sx, i) => {
      const p = { x: sx, z: RASPORED.standZ };
      const g = skupina(p);
      const boja = mat(t.boje[i % t.boje.length]);
      dodaj(g, G.ploha, drvo, 0, 0.92, 0);
      dodaj(g, G.suknja, boja, 0, 0.5, 0.62);
      for (const nx of [-1.4, 1.4]) for (const nz of [-0.55, 0.55]) dodaj(g, G.noga, tamno, nx, 0.43, nz);
      for (const nx of [-1.45, 1.45]) for (const nz of [-0.75, 0.8]) dodaj(g, G.stup, tamno, nx, 1.25 - (nz > 0 ? 0.06 : 0), nz);
      // prugasta tenda s resama
      const tenda = new THREE.Group();
      tenda.position.set(0, 2.5, 0);
      tenda.rotation.x = 0.1;
      for (let k = 0; k < 8; k++) {
        const m = k % 2 ? bijelo : boja;
        dodaj(tenda, G.pruga, m, -1.4 + k * 0.4, 0, 0);
        dodaj(tenda, G.resa, m, -1.4 + k * 0.4, -0.13, 1.04, false);
      }
      g.add(tenda);
      // gajbe s robom, nagnute prema kupcu
      const iz = IZLOG[t.id];
      for (let k = 0; k < 3; k++) {
        const [oblik, c] = iz[(k + i) % iz.length];
        const gj = new THREE.Group();
        gj.position.set(-0.95 + k * 0.95, 1.08, 0.12);
        gj.rotation.x = 0.22;
        dodaj(gj, G.gajba, tamno, 0, 0, 0);
        for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) dodaj(gj, G[oblik], mat(c), -0.22 + a * 0.22, 0.14 + ((a + b) % 2) * 0.02, -0.14 + b * 0.27, false);
        g.add(gj);
      }
      sudar(p, 3.05, 1.7, 1.1);
    });

    // natpis iznad srednjeg štanda
    const pn = { x: 0, z: RASPORED.standZ };
    const n = skupina(pn);
    for (const x of [-1.7, 1.7]) {
      const s = dodaj(n, G.stup, tamno, x, 1.95, -0.95);
      s.scale.y = 1.56;
    }
    const ploca = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.72, 0.1), [tamno, tamno, tamno, tamno, natpis(t.name.toUpperCase(), t.icon, t.boje[0]), tamno]);
    ploca.position.set(0, 3.5, -0.88);
    ploca.castShadow = true;
    n.add(ploca);

    // ploča s narudžbama
    const pp = RASPORED.ploca;
    const b = skupina(pp, -0.35);
    for (const x of [-0.75, 0.75]) dodaj(b, G.noga, tamno, x, 0.85, 0).scale.y = 2;
    dodaj(b, new THREE.BoxGeometry(1.7, 1.15, 0.08), drvo, 0, 1.25, 0);
    dodaj(b, new THREE.BoxGeometry(2, 0.1, 0.4), mat(t.boje[0]), 0, 1.92, 0);
    [[-0.5, 1.4, 0xfff3c8], [0, 1.2, 0xffe0d0], [0.5, 1.38, 0xdff0ff]].forEach(([x, y, c], i) => { dodaj(b, G.papir, mat(c), x, y, 0.06, false).rotation.z = (i - 1) * 0.08; });
    b.traverse((o) => { o.userData.razmakIgnore = true; });
    sudar(pp, 1.9, 0.5, 1.9);

    // bačva i sanduci na drugom kraju
    const pb = { x: -7.5, z: -1.7 };
    const bg = skupina(pb);
    dodaj(bg, G.bacva, drvo, 0, 0.43, 0);
    for (const y of [0.2, 0.66]) dodaj(bg, G.obruc, mat(0x4a4a50), 0, y, 0, false);
    const sb = uSvijet(t, pb);
    w.colliders.push(Object.assign(circleCollider(sb.x, sb.z, 0.38, tlo(pb) + 0.85, { top: true, kind: 'bačva' }), { base: tlo(pb) - 0.3 }));

    // lampioni sajma (vide se kad je Veliki sajam otvoren)
    const sajam = new THREE.Group();
    sajam.visible = false;
    const boje = [0xff6b5a, 0xffd36b, 0x7fd8c0, 0xb48cff, 0xffa04a];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const p = { x: -7.2 + u * 14.4, z: -0.5 };
      const y = 4.35 - Math.sin(((u * 2) % 1) * Math.PI) * 0.5;
      const c = boje[i % boje.length];
      const l = dodaj(sajam, G.lampa, mat(c, { emissive: c, emissiveIntensity: 0.75 }), p.x, y, p.z, false);
      l.scale.y = 1.25;
    }
    for (const x of [-7.4, 7.4]) dodaj(sajam, G.stup, tamno, x, 2.2, -1).scale.y = 1.8;
    sajam.position.y = tlo({ x: 0, z: 0 });
    grp.add(sajam);

    grp.position.set(t.x, 0, t.z);
    grp.rotation.y = t.ry;
    w.root.add(grp);
    w.trznica = { grp, sajam };
    // ne kopaj blago ispod štandova
    w.noDig = [...(w.noDig || []), { x: t.x, z: t.z, w: 17.5, d: 7, rot: t.ry }];
  }
}

// ------------------------------------------------------------------ IGRA I PROZOR
const POZDRAV = {
  zlato: ['Uh! Ti me gledaš tim očima… Dobro, dobro, najbolja cijena!', 'Pobijedila me jedna šapa. Neka ti bude!'],
  dobro: ['Pošteno. Malo popusta za dobrog psa.', 'Hajde, može. Ali nikome ni riječi!'],
  nista: ['Ha-ha, dobar pokušaj! Sutra ćemo opet.', 'Ne danas, njuško. Ali sviđa mi se kako pokušavaš!'],
};

export class Trznice {
  constructor(game) {
    this.g = game;
    this.region = null;
    this.npc = null;
    this.tab = 'kupi';
    this.cj = null; // cjenkanje u tijeku
    this.modal = document.getElementById('trzModal');
    this.body = document.getElementById('trzBody');
    this.onClick = (e) => {
      const b = e.target.closest?.('[data-t]');
      if (b && !b.disabled) this.klik(b.dataset.t, b.dataset.id);
    };
    this.modal?.addEventListener('click', this.onClick);
    // razmaknica / E / Enter zaustavlja kazaljku prije nego tipku uzme igra
    this.onKey = (e) => {
      if (this.g.ui.prijavaOtvorena || !this.cj || this.cj.ishod || !this.otvoren || !['Space', 'KeyE', 'Enter'].includes(e.code)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      this.stani();
    };
    window.addEventListener('keydown', this.onKey, true);
    this.osvjeziSajam();
  }

  get s() {
    return stanjeTrznica(this.g.progress);
  }

  get otvoren() {
    return !!this.modal && !this.modal.classList.contains('hidden');
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.cj = null;
    window.removeEventListener('keydown', this.onKey, true);
    this.modal?.removeEventListener('click', this.onClick);
  }

  osvjeziSajam() {
    const on = !!this.g.progress.flags?.trz_sajam_otvoren;
    for (const id of TRZNICE_IDS) {
      const w = this.g.worlds?.[id];
      if (w?.trznica) w.trznica.sajam.visible = on;
    }
    if (on) this.g.unlock?.('trz_sajam');
    this.sajam = on;
  }

  update() {
    if (!this.sajam && this.g.progress.flags?.trz_sajam_otvoren) {
      this.osvjeziSajam();
      const t = TRZNICE.brod;
      this.g.effects.fireworks?.(new THREE.Vector3(t.x, 5, t.z));
    }
  }

  minimapDots() {
    const t = TRZNICE[this.g.region];
    return t ? [{ x: t.x, z: t.z, kind: 'trznica' }] : [];
  }

  interactions() {
    const t = TRZNICE[this.g.region];
    if (!t) return null;
    const p = uSvijet(t, RASPORED.ploca);
    const d = Math.hypot(this.g.pos.x - p.x, this.g.pos.z - p.z);
    return d < 2.9 ? { d, prompt: 'pročitaj · ploča s narudžbama', run: () => this.otvori(t.region, null, 'narudzbe') } : null;
  }

  /** Razgovor s trgovcem otvara tržnicu. */
  razgovor(npc, podsjetnik = null) {
    if (!npc.trznica) return false;
    this.otvori(npc.region, npc, npc.trznica === 'roba' ? 'roba' : 'kupi', podsjetnik);
    return true;
  }

  // ------------------------------------------------------------ stanje i cijene
  popusti(akcija = 0) {
    const s = this.s;
    return { shop: this.g.getStats().shop, ugled: s.ugled[this.region] || 0, cjenkanje: this.npc ? s.cjen[this.npc.id]?.popust || 0 : 0, akcija };
  }

  dajRobu(id, n) {
    const s = this.s;
    s.roba[id] = (s.roba[id] || 0) + n; // dar stane i kad su kolica puna
  }

  dodajUgled(region, n) {
    const s = this.s;
    const prije = razinaUgleda(s.ugled[region] || 0);
    s.ugled[region] = (s.ugled[region] || 0) + n;
    const sad = razinaUgleda(s.ugled[region]);
    if (sad.i <= prije.i) return;
    const bones = 40 * sad.i;
    this.g.progress.bones = (this.g.progress.bones || 0) + bones;
    this.g.audio.levelUp();
    this.g.ui.toast({ icon: '🤝', title: `${TRZNICE[region].name}: ${sad.name}`, text: `Popust ${Math.round(sad.popust * 100)}% i dar trgovaca: ${bones} 🦴.${prije.i < POSEBNO_OD && sad.i >= POSEBNO_OD ? ' Otključana je i posebna oprema ovog kraja!' : ''}`, kind: 'quest', ms: 8000 });
    if (sad.i === UGLED.length - 1) this.g.unlock('trz_pocasni');
  }

  trgovao(sto, n = 1) {
    const s = this.s;
    s.st[sto] = (s.st[sto] || 0) + n;
    if (this.region && sto !== 'zarada') s.bio[this.region] = 1;
    if ((s.st.prod || 0) >= 20) this.g.unlock('trz_trgovac');
    if ((s.st.nar || 0) >= 15) this.g.unlock('trz_dostavljac');
    if (TRZNICE_IDS.every((r) => s.bio[r])) this.g.unlock('trz_svi');
  }

  plati(cijena) {
    const p = this.g.progress;
    if ((p.bones || 0) >= cijena) {
      p.bones -= cijena;
      return true;
    }
    this.g.audio.error();
    this.g.ui.toast({ icon: '🦴', title: 'Nemaš dovoljno kostiju', text: `Treba ${cijena}, a imaš ${p.bones || 0}.` });
    return false;
  }

  zapamti() {
    this.g.updateHud(true);
    this.g.saveSoon();
    this.nacrtaj();
  }

  // ------------------------------------------------------------ radnje
  kupiRobu(id) {
    const s = this.s;
    if (DOMA[id] !== this.region) return;
    const kup = (s.kup[this.region] = s.kup[this.region] || {});
    if ((kup[id] || 0) >= ZALIHA) return;
    if (uKolicima(s) >= kapacitet(s)) {
      this.g.audio.error();
      this.g.ui.toast({ icon: '🛒', title: 'Kolica su puna', text: 'Prodaj nešto ili kupi veća kolica.' });
      return;
    }
    if (!this.plati(cijenaZa(nabavna(id, s.dan), this.popusti()))) return;
    kup[id] = (kup[id] || 0) + 1;
    this.dajRobu(id, 1);
    this.trgovao('kup');
    this.dodajUgled(this.region, 1);
    this.g.audio.pickup();
    this.g.setFlag('trz_kupnja');
    this.zapamti();
  }

  prodajRobu(id) {
    const s = this.s;
    if (!s.roba[id]) return;
    const prod = (s.prod[this.region] = s.prod[this.region] || {});
    if ((prod[id] || 0) >= POTRAZNJA) return;
    const c = otkupna(this.region, id, s.dan, prod[id] || 0);
    s.roba[id] -= 1;
    if (s.roba[id] <= 0) delete s.roba[id];
    prod[id] = (prod[id] || 0) + 1;
    this.g.progress.bones = (this.g.progress.bones || 0) + c;
    this.trgovao('prod');
    this.trgovao('zarada', c);
    this.dodajUgled(this.region, 2);
    this.g.audio.pickup();
    this.zapamti();
  }

  stavka(key) {
    return ponuda(this.region, this.s.dan).find((x) => x.key === key);
  }

  kupi(key, stavi = false) {
    const s = this.s;
    const it = this.stavka(key);
    if (!it) return;
    const g = this.g;
    const kup = (s.kup[this.region] = s.kup[this.region] || {});
    if ((kup[key] || 0) >= it.kom) return;
    if (it.ugled && razinaUgleda(s.ugled[this.region] || 0).i < it.ugled) return;
    const inv = g.progress.inventory;
    const nova = it.kind === 'item' ? !inv.equipment.includes(it.id) : it.kind === 'treat' && !inv.treats[it.id];
    if (it.kind === 'item' && !nova) return;
    if (nova && g.bagUsed() >= g.bagCapacity()) {
      g.audio.error();
      g.ui.toast({ icon: '🎒', title: 'Torba je puna!', text: 'Proširi je kod Cice na Poloju ili potroši nešto.' });
      return;
    }
    if (!this.plati(cijenaZa(it.cijena, this.popusti(it.akcija)))) return;
    kup[key] = (kup[key] || 0) + 1;
    if (it.kind === 'item') {
      g.addEquipment(it.id);
      if (stavi && g.oprema.provjeriNosenje(it.id)) {
        g.progress.equipped[ITEMS[it.id].slot] = it.id;
        g.obuci();
        g.checkAchievements();
      }
    } else if (it.kind === 'treat') g.addTreat(it.id, it.n);
    else {
      g.zanat.put(it.kind, it.id, it.n);
      const o = opisStvari(it.kind, it.id);
      g.ui.toast({ icon: o.icon, title: `${o.name} ×${it.n}`, text: 'Spremljeno u radionicu (J).' });
      g.audio.pickup();
    }
    this.trgovao('kup');
    this.dodajUgled(this.region, 2);
    g.setFlag('trz_kupnja');
    this.zapamti();
  }

  /** Opremu prvo usporedi s onim što pas nosi (kao u pet shopu). */
  usporedi(key) {
    const it = this.stavka(key);
    const cmp = it && this.g.compareEquip(it.id);
    if (!cmp) return this.kupi(key);
    const c = cijenaZa(it.cijena, this.popusti(it.akcija));
    const moze = (this.g.progress.bones || 0) >= c && this.g.bagUsed() < this.g.bagCapacity();
    this.g.ui.openCompare('trzModal', cmp, [
      { label: `🛒 Kupi i stavi na psa · ${c} 🦴`, primary: true, disabled: !moze, run: () => this.kupi(key, true) },
      { label: `Samo kupi · ${c} 🦴`, disabled: !moze, run: () => this.kupi(key) },
      { label: 'Natrag', run: () => {} },
    ], moze ? '' : this.g.bagUsed() >= this.g.bagCapacity() ? 'Torba je puna.' : `Treba ti još ${c - (this.g.progress.bones || 0)} 🦴.`);
    return undefined;
  }

  narudzbeDanas() {
    const s = this.s;
    if (!Array.isArray(s.nar[this.region])) {
      s.nar[this.region] = narudzbe(this.region, s.dan, TRZNICE_IDS.filter((r) => this.g.regionUnlocked(r)));
      this.g.saveSoon();
    }
    return s.nar[this.region];
  }

  imaZa(o) {
    return o.kind === 'roba' ? this.s.roba[o.sto] || 0 : this.g.zanat.count(o.kind, o.sto);
  }

  predaj(id) {
    const o = this.narudzbeDanas().find((x) => x.id === id);
    if (!o || o.gotovo || this.imaZa(o) < o.n) return;
    if (o.kind === 'roba') {
      const s = this.s;
      s.roba[o.sto] -= o.n;
      if (s.roba[o.sto] <= 0) delete s.roba[o.sto];
    } else this.g.zanat.take(o.kind, o.sto, o.n);
    o.gotovo = true;
    this.trgovao('nar');
    this.g.rewardSimple({ bones: o.nagrada.bones, xp: o.nagrada.xp, icon: '📋', title: 'Narudžba ispunjena', text: `${o.tko} zahvaljuje.` });
    this.dodajUgled(this.region, o.nagrada.ugled);
    if (this.narudzbeDanas().every((x) => x.gotovo)) {
      this.g.addTreat('zvjezdica', 1);
      this.g.ui.toast({ icon: '🌟', title: 'Ploča je prazna!', text: 'Sve tri narudžbe za danas su gotove. Dobivaš zvjezdanu kuglicu.' });
    }
    this.zapamti();
  }

  kupiKolica() {
    const s = this.s;
    const c = KOLICA.cijene[s.kolica];
    if (!c || !this.plati(c)) return;
    s.kolica += 1;
    this.g.audio.success();
    this.g.ui.toast({ icon: '🛒', title: 'Veća kolica!', text: `Sada stane ${kapacitet(s)} komada robe.` });
    this.zapamti();
  }

  // ------------------------------------------------------------ cjenkanje
  cjenkajSe() {
    if (!this.npc || this.s.cjen[this.npc.id]) return;
    this.cj = { polje: poljeCjenkanja(this.g.attrTotal('sarm')), t0: performance.now(), poz: 0, ishod: null };
    this.nacrtaj();
    this.body.querySelector('.cjStop')?.focus({ preventScroll: true });
    const tik = () => {
      if (!this.cj || this.cj.ishod) return;
      if (!this.otvoren) { // prozor zatvoren usred cjenkanja: pokušaj ostaje za poslije
        this.cj = null;
        return;
      }
      this.cj.poz = kazaljka((performance.now() - this.cj.t0) / 1000);
      const k = this.body.querySelector('.cjIgla');
      if (k) k.style.left = `${this.cj.poz * 100}%`;
      this.raf = requestAnimationFrame(tik);
    };
    this.raf = requestAnimationFrame(tik);
  }

  stani() {
    const c = this.cj;
    if (!c || c.ishod) return;
    c.poz = kazaljka((performance.now() - c.t0) / 1000);
    c.ishod = ishodCjenkanja(c.poz, c.polje);
    this.s.cjen[this.npc.id] = { popust: c.ishod.popust };
    const l = POZDRAV[c.ishod.vrsta];
    c.tekst = l[Math.floor(Math.random() * l.length)];
    if (c.ishod.popust) this.g.audio.success();
    else this.g.audio.ui();
    if (c.ishod.vrsta === 'zlato') this.g.unlock('trz_cjenkar');
    if (c.ishod.popust) this.dodajUgled(this.region, 2);
    this.zapamti();
  }

  // ------------------------------------------------------------ prozor
  otvori(region, npc = null, tab = 'roba', podsjetnik = null) {
    this.region = region;
    this.npc = npc;
    this.tab = tab;
    this.cj = null;
    const r = this.g.progress.flags || {};
    const idle = npc?.idle || ['Tko što danas treba? Donesi i dobit ćeš nagradu.'];
    this.pozdrav = podsjetnik || (npc && this.g.koraci.sjecanje(npc)) || idle[Math.floor(Math.random() * idle.length)];
    this.g.audio.ui();
    this.g.ui.closeAllModals();
    if (tab === 'narudzbe' && !r.trz_ploca) this.g.setFlag('trz_ploca');
    this.nacrtaj();
    this.g.ui.showModal('trzModal');
  }

  klik(sto, id) {
    if (sto === 'tab') {
      this.tab = id;
      this.cj = null;
      if (id === 'narudzbe') this.g.setFlag('trz_ploca');
      this.g.audio.ui();
      this.nacrtaj();
    } else if (sto === 'rkup') this.kupiRobu(id);
    else if (sto === 'rprod') this.prodajRobu(id);
    else if (sto === 'kup') (id.startsWith('item:') ? this.usporedi(id) : this.kupi(id));
    else if (sto === 'predaj') this.predaj(id);
    else if (sto === 'kolica') this.kupiKolica();
    else if (sto === 'cj') this.cjenkajSe();
    else if (sto === 'cjstop') this.stani();
    else if (sto === 'cjok') {
      this.cj = null;
      this.nacrtaj();
    }
  }

  nacrtaj() {
    if (!this.body || !this.region) return;
    const t = TRZNICE[this.region];
    const s = this.s;
    const u = razinaUgleda(s.ugled[this.region] || 0);
    const bones = this.g.progress.bones || 0;
    document.getElementById('trzNaslov').textContent = `🧺 ${t.name}`;
    document.getElementById('trzBones').textContent = bones;
    const cj = this.npc ? s.cjen[this.npc.id] : null;
    const tabs = [['roba', '⚖️ Roba'], ['kupi', '🛒 Kupi'], ['narudzbe', '📋 Narudžbe'], ['cijene', '📈 Gdje prodati']];
    const glava = `<div class="trzGlava">
      <div class="trzLik"><span class="trzEmoji">${this.npc?.emoji || '📋'}</span><div><b>${esc(this.npc?.name || 'Ploča s narudžbama')}</b><p>„${esc(this.g.ui.rod(this.pozdrav))}”</p></div></div>
      <div class="trzUgled" title="Ugled raste kad kupuješ, prodaješ i nosiš narudžbe">
        <span>🤝 <b>${u.name}</b>${u.popust ? ` · popust ${Math.round(u.popust * 100)}%` : ''}</span>
        <div class="zBar"><i style="width:${Math.round(u.pct * 100)}%"></i></div>
        <small>${u.dalje ? `do „${u.dalje.name}”: još ${u.dalje.od - (s.ugled[this.region] || 0)}` : 'najviši ugled!'}</small>
      </div>
      ${this.npc ? `<button type="button" class="zAct trzCj" data-t="cj" ${cj ? 'disabled' : ''}>${cj ? (cj.popust ? `🤝 Dogovoreno −${Math.round(cj.popust * 100)}%` : '🤝 Sutra opet') : '🤝 Cjenkaj se'}</button>` : ''}
    </div>`;
    const nav = `<div class="zTabs">${tabs.map(([id, n]) => `<button type="button" class="zTab ${this.tab === id ? 'on' : ''}" data-t="tab" data-id="${id}">${n}</button>`).join('')}</div>`;
    const tijelo = this.cj ? this.htmlCjenkanje() : this.tab === 'kupi' ? this.htmlKupi(bones) : this.tab === 'narudzbe' ? this.htmlNarudzbe() : this.tab === 'cijene' ? this.htmlCijene() : this.htmlRoba(bones);
    const vrh = this.modal.querySelector('.modalCard')?.scrollTop || 0;
    this.body.innerHTML = glava + nav + tijelo;
    const card = this.modal.querySelector('.modalCard');
    if (card) card.scrollTop = vrh;
  }

  htmlRoba(bones) {
    const s = this.s;
    const kup = s.kup[this.region] || {};
    const prod = s.prod[this.region] || {};
    const n = uKolicima(s);
    const max = kapacitet(s);
    const nase = TRZNICE[this.region].roba.map((id) => {
      const c = cijenaZa(nabavna(id, s.dan), this.popusti());
      const jos = ZALIHA - (kup[id] || 0);
      const naj = najboljaProdaja(id, s.dan, this.znane())[0];
      return `<div class="shopItem"><div class="siIcon">${ROBA[id].icon}</div><div class="siBody"><div class="siName">${ROBA[id].name}</div><div class="siDesc">${ROBA[id].desc}</div><div class="trzJos">još ${jos} danas${naj ? ` · najbolje se prodaje: ${REGION_INFO[naj.region].short} (${naj.cijena} 🦴)` : ''}</div></div>
        <button type="button" class="buyBtn" data-t="rkup" data-id="${id}" ${jos <= 0 || bones < c || n >= max ? 'disabled' : ''}>${jos <= 0 ? 'rasprodano' : `kupi · ${c} 🦴`}</button></div>`;
    }).join('');
    const trazi = trazenaRoba(this.region, s.dan);
    const moje = Object.keys(s.roba).filter((id) => ROBA[id]).map((id) => {
      const c = otkupna(this.region, id, s.dan, prod[id] || 0);
      const jos = POTRAZNJA - (prod[id] || 0);
      const doma = DOMA[id] === this.region;
      return `<div class="shopItem ${id === trazi ? 'trzTrazi' : ''}"><div class="siIcon">${ROBA[id].icon}</div><div class="siBody"><div class="siName">${ROBA[id].name} ×${s.roba[id]}</div><div class="siDesc">${doma ? 'Ovdje je ima svatko, pa se slabo plaća. Prodaj je u drugom kraju.' : id === trazi ? '🔥 Danas je svi traže!' : jos > 0 ? `otkupljuju još ${jos}` : 'danas više ne trebaju'}</div></div>
        <button type="button" class="buyBtn" data-t="rprod" data-id="${id}" ${jos <= 0 ? 'disabled' : ''}>${jos <= 0 ? 'dosta za danas' : `prodaj · ${c} 🦴`}</button></div>`;
    }).join('');
    const kc = KOLICA.cijene[s.kolica];
    return `<div class="trzStupci"><div class="shopSection"><div class="panelTitle">Domaća roba (ovdje je jeftina)</div>${nase}</div>
      <div class="shopSection"><div class="panelTitle">Tvoja kolica 🛒 ${n}/${max}</div>${moje || '<p class="trzPrazno">Kolica su prazna. Kupi domaću robu i prodaj je u drugom kraju, gdje vrijedi više.</p>'}</div></div>
      <p class="trzNapomena">🔥 Danas ovdje svi traže: <b>${ROBA[trazi].icon} ${ROBA[trazi].name}</b> (${TRZNICE[DOMA[trazi]].name}).
      ${kc ? `<button type="button" class="buyBtn" data-t="kolica" ${bones < kc ? 'disabled' : ''}>🛒 veća kolica (${KOLICA.mjesta[s.kolica + 1]}) · ${kc} 🦴</button>` : ''}</p>`;
  }

  htmlKupi(bones) {
    const s = this.s;
    const kup = s.kup[this.region] || {};
    const u = razinaUgleda(s.ugled[this.region] || 0).i;
    const karte = ponuda(this.region, s.dan).map((it) => {
      const o = opisStvari(it.kind, it.id);
      const c = cijenaZa(it.cijena, this.popusti(it.akcija));
      const jos = it.kom - (kup[it.key] || 0);
      const imam = it.kind === 'item' && this.g.progress.inventory.equipment.includes(it.id);
      const zakljucano = it.ugled && u < it.ugled;
      const gumb = imam ? 'imaš' : zakljucano ? '🔒' : jos <= 0 ? 'rasprodano' : `${c} 🦴`;
      return `<div class="shopItem ${it.akcija ? 'trzAkcija' : ''} ${zakljucano ? 'owned' : ''}" style="border-left:4px solid ${(RARITY[o.rarity] || RARITY.common).color}"><div class="siIcon">${o.icon}</div>
        <div class="siBody"><div class="siName">${esc(o.name)}${it.n > 1 ? ` ×${it.n}` : ''}${it.akcija ? ' <span class="trzOzn">ponuda dana −25%</span>' : ''}${it.posebno ? ' <span class="trzOzn poseb">samo ovdje</span>' : ''}</div><div class="siDesc">${esc(o.desc)}</div>
        ${zakljucano ? `<div class="trzJos">Otključava se s ugledom „${UGLED[it.ugled].name}”.</div>` : it.kom > 1 && !imam ? `<div class="trzJos">još ${Math.max(0, jos)} danas</div>` : ''}</div>
        <button type="button" class="buyBtn" data-t="kup" data-id="${it.key}" ${imam || zakljucano || jos <= 0 || (bones < c && it.kind !== 'item') ? 'disabled' : ''}>${gumb}</button></div>`;
    }).join('');
    return `<div class="shopGrid">${karte}</div><p class="trzNapomena">Ponuda se mijenja svaki dan. Ogrlice, prsluke i ostalu opremu prvo usporediš s onim što pas nosi.</p>`;
  }

  htmlNarudzbe() {
    const l = this.narudzbeDanas();
    return `<div class="trzNar">${l.map((o) => {
      const st = opisStvari(o.kind, o.sto);
      const ima = this.imaZa(o);
      return `<div class="trzPapir ${o.gotovo ? 'gotovo' : ima >= o.n ? 'spremno' : ''}"><b>${esc(o.tko)}</b><p>${esc(o.zasto)}</p>
        <div class="trzSto">${st.icon} ${esc(st.name)} <b>${o.gotovo ? '✓' : `${Math.min(ima, o.n)}/${o.n}`}</b></div>
        ${o.gotovo ? '' : `<small>${esc(gdjeNabaviti(o.kind, o.sto))}</small>`}
        <div class="trzNag">+${o.nagrada.bones} 🦴 · +${o.nagrada.xp} XP · +${o.nagrada.ugled} 🤝</div>
        <button type="button" class="buyBtn" data-t="predaj" data-id="${o.id}" ${o.gotovo || ima < o.n ? 'disabled' : ''}>${o.gotovo ? 'ispunjeno' : 'predaj'}</button></div>`;
    }).join('')}</div><p class="trzNapomena">Sutra stižu tri nove narudžbe. Ako ispuniš sve tri, dobivaš i zvjezdanu kuglicu 🌟.</p>`;
  }

  znane() {
    return TRZNICE_IDS.filter((r) => this.g.regionUnlocked(r));
  }

  htmlCijene() {
    const s = this.s;
    const zn = this.znane();
    const red = [...ROBA_IDS].filter((id) => zn.includes(DOMA[id]) || s.roba[id]).map((id) => {
      const naj = najboljaProdaja(id, s.dan, zn).slice(0, 2);
      return `<tr class="${s.roba[id] ? 'imam' : ''}"><td>${ROBA[id].icon} ${ROBA[id].name}${s.roba[id] ? ` <b>×${s.roba[id]}</b>` : ''}</td><td>${REGION_INFO[DOMA[id]].icon} ${REGION_INFO[DOMA[id]].short} · oko ${nabavna(id, s.dan)} 🦴</td>
        <td>${naj.length ? naj.map((n) => `<span class="${n.trazi ? 'vruce' : ''}">${n.trazi ? '🔥 ' : ''}${REGION_INFO[n.region].short} ${n.cijena} 🦴</span>`).join(' ') : 'otkrij još jedan kraj'}</td></tr>`;
    }).join('');
    const fali = TRZNICE_IDS.length - zn.length;
    return `<div class="trzTablica"><table><thead><tr><th>Roba</th><th>Kupi</th><th>Danas se najbolje prodaje</th></tr></thead><tbody>${red}</tbody></table></div>
      <p class="trzNapomena">Cijene vrijede danas, sutra su drugačije.${fali ? ` Još ${fali} ${fali === 1 ? 'tržnica čeka' : fali < 5 ? 'tržnice čekaju' : 'tržnica čeka'} da otkriješ njihov kraj.` : ''}</p>`;
  }

  htmlCjenkanje() {
    const c = this.cj;
    const p = c.polje;
    const zona = (sir, cls) => `<i class="${cls}" style="left:${(p.sredina - sir / 2) * 100}%;width:${sir * 100}%"></i>`;
    return `<div class="cjBox"><h3>🤝 Cjenkanje</h3>
      <p>${c.ishod ? esc(c.tekst) : 'Zaustavi kazaljku u zelenom polju. Zlatna sredina daje najveći popust!'}</p>
      <div class="cjTraka">${zona(p.sirina, 'zel')}${zona(p.zlato, 'zla')}<span class="cjIgla" style="left:${c.poz * 100}%"></span></div>
      ${c.ishod ? `<div class="cjIshod">${c.ishod.popust ? `Popust ${Math.round(c.ishod.popust * 100)}% kod ovog trgovca do kraja dana` : 'Bez popusta danas'}</div><button type="button" class="dlgBtn primary" data-t="cjok">U redu</button>`
    : '<button type="button" class="dlgBtn primary cjStop" data-t="cjstop">✋ Stani!</button><small>Razmaknica ili E. Više šarma širi zeleno polje.</small>'}</div>`;
  }
}
