// Štandovi u taborima Divljine i kola putujućeg trgovca (podaci: trgovci-podaci.js). Plaća se kostima,
// resursima iz Šapne torbe ili žetonima sa zajedničkih događanja. Zaliha je svakom psu svoja.
import * as THREE from 'three';
import { TRGOVCI, STANDOVI, standNa, stankaNa, STANKA_MS, izaTezge, zastoNe, kljucPonude, popraviTrgovce, danasKupljeno } from './trgovci-podaci.js';
import { RESURSI } from './gradnja-podaci.js';
import { dodaj, kapacitetTorbe, ukupno } from './gradnja-logika.js';
import { ITEMS, TREATS } from './content.js';
import { boxCollider } from './physics.js';
import { danasnjiDan } from './nagrade.js';
import { energijaPoslastice } from './energija.js';

const escapeHtml = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const veliko = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const SLOT_IME = { hat: 'kapa', vest: 'prsluk', boots: 'čizmice', collar: 'ogrlica', charm: 'privjesak', glasses: 'naočale' };

export class Trgovci {
  constructor(game) {
    this.g = game;
    this.st = game.progress.trgovci = popraviTrgovce(game.progress.trgovci);
    this.tko = null; // otvoren štand
    this.npc = null;
    this.stanka = null;
    this.modal = document.getElementById('trgovciModal');
    this.klik = (e) => {
      const b = e.target.closest?.('[data-trg]');
      if (b) this.kupi(Number(b.dataset.trg));
    };
    this.modal?.addEventListener('click', this.klik);
  }

  dispose() {
    this.modal?.removeEventListener('click', this.klik);
    const kol = this.g.worlds.divljina?.colliders;
    if (kol && this.sudar) kol.splice(kol.indexOf(this.sudar), 1);
  }

  // ------------------------------------------------------------ štand
  otvori(npc) {
    if (!TRGOVCI[npc.trgovina] || !this.modal) return false;
    this.tko = npc.trgovina;
    this.npc = npc;
    this.recenica = npc.idle[Math.floor(Math.random() * npc.idle.length)];
    this.g.ui.closeAllModals();
    this.crtaj();
    this.g.ui.showModal('trgovciModal');
    this.posjet(npc.trgovina);
    return true;
  }

  /** Najbliži štand na kojem pas još nije bio: strelica questa vodi od jednog do drugog. */
  sljedeciStand(pos = null) {
    const svi = STANDOVI.filter((k) => !this.st.posjeceno.includes(k)).map((k) => ({ ...standNa(k), label: TRGOVCI[k].name }));
    const d = (s) => (pos ? Math.hypot(s.x - pos.x, s.z - pos.z) : 0);
    const s = svi.sort((a, b) => d(a) - d(b))[0];
    return s ? { x: s.x, z: s.z, label: s.label } : null;
  }

  posjet(kraj) {
    if (!STANDOVI.includes(kraj) || this.st.posjeceno.includes(kraj)) return;
    const g = this.g;
    this.st.posjeceno.push(kraj);
    const n = this.st.posjeceno.length;
    g.ui.toast({ icon: TRGOVCI[kraj].icon, title: `Novi štand (${n}/${STANDOVI.length})`, text: `${TRGOVCI[kraj].name}: sad znaš što se tu kupuje i mijenja.`, kind: 'quest' });
    if (n >= 4) g.setFlag('dv_trg_4');
    if (n >= STANDOVI.length) {
      g.setFlag('dv_trg_8');
      g.unlock('trg_svi');
    }
    g.updateTracker();
    g.saveSoon();
  }

  imam(p, i) {
    const g = this.g;
    return {
      bones: g.progress.bones || 0, zetoni: g.dogadanja?.st.zetoni || 0, res: g.gradnja?.st.res || {},
      danas: danasKupljeno(this.st, danasnjiDan())[kljucPonude(this.tko, i)] || 0,
      imaItem: p.v === 'item' && g.progress.inventory.equipment.includes(p.id),
    };
  }

  kupi(i) {
    const g = this.g;
    const p = TRGOVCI[this.tko]?.roba[i];
    if (!p) return;
    const ne = zastoNe(p, this.imam(p, i));
    if (ne) return this.ne(ne, '');
    // prvo provjeri ima li mjesta, da se ništa ne plati uzalud
    if (p.v === 'res') {
      const daje = Object.values(p.c.res || {}).reduce((a, b) => a + b, 0);
      if (kapacitetTorbe(g.gradnja.st) - ukupno(g.gradnja.st.res) + daje < p.n) return this.ne('Šapna torba je puna', 'Spremi resurse u sanduk na svojoj parceli ili nešto izradi.');
    } else {
      const novo = p.v === 'item' || !g.progress.inventory.treats[p.id];
      if (novo && g.bagUsed() >= g.bagCapacity()) return this.ne('Torba je puna', 'Proširi je kod Cice na Poloju ili potroši nešto.');
    }
    if (p.c.bones) g.progress.bones -= p.c.bones;
    if (p.c.zetoni) g.dogadanja.st.zetoni -= p.c.zetoni;
    for (const [id, n] of Object.entries(p.c.res || {})) {
      g.gradnja.st.res[id] -= n;
      if (g.gradnja.st.res[id] <= 0) delete g.gradnja.st.res[id];
    }
    const k = danasKupljeno(this.st, danasnjiDan());
    const kljuc = kljucPonude(this.tko, i);
    k[kljuc] = (k[kljuc] || 0) + 1;
    if (p.v === 'res') {
      dodaj(g.gradnja.st, p.id, p.n);
      g.audio.pickup();
      g.ui.toast({ icon: RESURSI[p.id].icon, title: `${RESURSI[p.id].name} ×${p.n}`, text: 'Spremljeno u Šapnu torbu.' });
    } else if (p.v === 'treat') g.addTreat(p.id, p.n);
    else {
      g.addEquipment(p.id);
      g.unlock('trg_zeton');
    }
    g.gradnja.spremi();
    g.updateHud(true);
    g.saveSoon();
    this.crtaj();
  }
  ne(title, text) {
    this.g.audio.error();
    this.g.ui.toast({ icon: '🛒', title, text });
  }

  crtaj() {
    const T = TRGOVCI[this.tko];
    const g = this.g;
    const st = g.gradnja?.st.res || {};
    const cijena = (c) => (c.bones ? `${c.bones} 🦴` : `${c.zetoni} 🎟️`);
    const kartice = T.roba.map((p, i) => {
      const o = p.v === 'res' ? RESURSI[p.id] : p.v === 'treat' ? TREATS[p.id] : ITEMS[p.id];
      const u = this.imam(p, i);
      const ne = zastoNe(p, u);
      const opis = p.v === 'res' ? `Imaš ih ${st[p.id] || 0}.` : p.v === 'item' ? `${o.desc} (${SLOT_IME[o.slot] || 'oprema'})` : `${o.desc}${energijaPoslastice(p.id)}`;
      const zaSto = p.c.res ? `Daješ: ${Object.entries(p.c.res).map(([id, n]) => `${RESURSI[id].icon} ${RESURSI[id].name} ×${n} (imaš ${st[id] || 0})`).join(', ')}` : '';
      return `<div class="trgP${p.c.zetoni ? ' zet' : ''}"><b>${o.icon} ${veliko(escapeHtml(o.name))}${p.n > 1 ? ` ×${p.n}` : ''}</b><small>${escapeHtml(opis)}${zaSto ? `<br>${zaSto}` : ''}</small><button type="button" class="dogGumb" data-trg="${i}" ${ne ? 'disabled' : ''}>${p.c.res ? 'Zamijeni' : `Kupi · ${cijena(p.c)}`}</button><em>${ne || (p.dan ? `danas još ${p.dan - u.danas}` : 'jednom zauvijek')}</em></div>`;
    }).join('');
    document.getElementById('trgovciNaslov').textContent = `${T.icon} ${T.name}`;
    this.modal.querySelector('#trgovciBody').innerHTML = g.ui.rod(`<div class="trgIznosi"><span>🦴 <b>${g.progress.bones || 0}</b> kostiju</span><span>🎟️ <b>${g.dogadanja?.st.zetoni || 0}</b> žetona</span></div><p class="trgRec">${escapeHtml(this.npc.name)}: „${this.recenica}”</p><div class="trgPonude">${kartice}</div>${this.tko === 'putujuci' ? `<p class="dogZet">Zvonko odlazi za ${Math.ceil((STANKA_MS - (Date.now() % STANKA_MS)) / 60000)} min.</p>` : ''}`);
  }

  /** Popis štandova za ploču događanja na Vatrištu. */
  popisHtml() {
    const s = stankaNa(Date.now());
    return `<h3 class="dogH">🛒 Štandovi u taborima (${this.st.posjeceno.length}/${STANDOVI.length})</h3><div class="dogStandovi">${STANDOVI.map((k) => `<span class="${this.st.posjeceno.includes(k) ? 'ima' : ''}">${TRGOVCI[k].icon} ${TRGOVCI[k].name}${this.st.posjeceno.includes(k) ? ' ✓' : ''}</span>`).join('')}</div><p class="dogZet">🛒 Putujući trgovac Zvonko sada je ${s.gdje}.</p>`;
  }

  // ------------------------------------------------------------ putujući trgovac
  update() {
    const g = this.g;
    const w = g.worlds.divljina;
    if (g.region !== 'divljina' || !w?.dogadanja?.kola) return;
    const s = stankaNa(Date.now());
    if (s === this.stanka) return;
    const e = g.npcs.find((n) => n.npc.trgovina === 'putujuci');
    if (!e) return;
    // ne odlazi dok pas stoji uz njega ili kupuje
    if (this.stanka && Math.hypot(this.stanka.x - g.pos.x, this.stanka.z - g.pos.z) < 12) return;
    this.stanka = s;
    const kola = w.dogadanja.kola;
    kola.position.set(s.x, w.groundHeight(s.x, s.z), s.z);
    kola.rotation.y = s.ry;
    kola.visible = true;
    kola.updateMatrixWorld(true);
    const n = izaTezge(s);
    const y = w.groundHeight(n.x, n.z);
    const visina = e.baseY - e.mesh.position.y;
    e.mesh.position.set(n.x, y, n.z);
    e.mesh.rotation.y = s.ry;
    e.baseY = y + visina;
    e.wrap.position.set(n.x, e.baseY, n.z);
    Object.assign(e.npc, { x: n.x, z: n.z, ry: s.ry });
    if (this.sudar) w.colliders.splice(w.colliders.indexOf(this.sudar), 1);
    this.sudar = Object.assign(boxCollider(s.x, s.z, 3.3, 1.3, s.ry, kola.position.y + 1.2), { base: kola.position.y - 1 });
    w.colliders.push(this.sudar);
    g.effects.dim?.(new THREE.Vector3(s.x, kola.position.y + 0.5, s.z), 0xd8c8a8, 8);
  }
  minimapDots() {
    const s = this.stanka;
    return this.g.region === 'divljina' && s ? [{ x: s.x, z: s.z, kind: 'dog', icon: '🛒' }] : [];
  }
}
