// Igrači na serveru: popis svih igrača (pas, razina, gdje su) i teleport do njih.
//
// Pravilo: do prijatelja se može samo u kraj koji je i tebi otključan (Game.regionUnlocked, isto
// kao brzo putovanje). U tamnicama i labirintu stiže se na ulaz, jer se zagonetke tamo rješavaju
// od početka i ne smiju se preskočiti.
import { ligaZa } from './napredak-podaci.js';
import { DOG_BY_ID, REGION_INFO, FAST_TRAVEL, TAMNICE_IDS } from './content.js';
import { LOKALNO } from './jezik.js';

export const S_ULAZA = ['katakombe', 'labirint', ...TAMNICE_IDS];
const BLIZU = 6; // m: ovoliko blizu ste već zajedno
const COOLDOWN = 4; // s

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * Smije li se do igrača. ja/on: { region, x, z }.
 * Vraća { stanje: 'moze' | 'ulaz' | 'tu' | 'zakljucano', hint }.
 */
export function teleportStanje(ja, on, otkljucano) {
  // u tuđi pohod se ne skače s popisa: ekipa se bira u prozoru pohoda (Z)
  if (on.region === 'pohod' || on.region === 'pohod_drugi') return { stanje: 'zakljucano', hint: REGION_INFO.pohod.lockHint };
  if (!otkljucano(on.region)) return { stanje: 'zakljucano', hint: REGION_INFO[on.region]?.lockHint || 'Ovaj kraj još nisi {otključao|otključala}.' };
  const isti = ja.region === on.region;
  if (S_ULAZA.includes(on.region)) return isti ? { stanje: 'tu', hint: '' } : { stanje: 'ulaz', hint: 'Stižeš na ulaz.' };
  if (isti && Math.hypot(ja.x - on.x, ja.z - on.z) < BLIZU) return { stanje: 'tu', hint: '' };
  return { stanje: 'moze', hint: '' };
}

/**
 * Slobodno mjesto tik uz igrača: ista visina (i na katu ili krovu), bez zida između vas i ne u vodi.
 * Ako takvog nema (igrač pliva, leti, skače…), najbliže slobodno tlo. Vraća { x, y, z, ry } ili null.
 */
export function mjestoUz(world, p, radius = 0.5) {
  const b = world.bounds;
  const tlo = (x, z) => world.groundHeight(x, z);
  const unutra = (x, z) => x > b.minX + 1 && x < b.maxX - 1 && z > b.minZ + 1 && z < b.maxZ - 1;
  const prema = (x, z) => Math.atan2(p.x - x, p.z - z);
  const visina = (x, z) => Math.max(tlo(x, z), world.supportAt?.(x, z, p.y + 0.3, radius) ?? -Infinity);
  const uz = (x, z) => {
    if (!unutra(x, z)) return null;
    const y = visina(x, z);
    if (Math.abs(y - p.y) > 0.9 || world.isBlocked(x, z, radius, y)) return null;
    return world.isWater?.(x, z) && y <= tlo(x, z) ? null : y;
  };
  for (const r of [1.7, 2.4]) {
    for (let i = 0; i < 16; i++) {
      const a = (p.ry || 0) + Math.PI / 2 + (i / 16) * Math.PI * 2; // prvo pokraj psa, ne pred nos
      const dx = Math.sin(a) * r;
      const dz = Math.cos(a) * r;
      const y = uz(p.x + dx, p.z + dz);
      if (y == null) continue;
      let zid = false;
      for (let k = 0.25; k < 1 && !zid; k += 0.25) zid = world.isBlocked(p.x + dx * k, p.z + dz * k, 0.2, Math.max(y, p.y));
      if (!zid) return { x: p.x + dx, y, z: p.z + dz, ry: prema(p.x + dx, p.z + dz) };
    }
  }
  for (const voda of [false, true]) {
    for (let r = 0; r <= 16; r += 1) {
      for (let i = 0; i < (r ? 16 : 1); i++) {
        const x = p.x + Math.sin((i / 16) * Math.PI * 2) * r;
        const z = p.z + Math.cos((i / 16) * Math.PI * 2) * r;
        if (!unutra(x, z) || (!voda && world.isWater?.(x, z))) continue;
        const y = tlo(x, z);
        if (!world.isBlocked(x, z, radius, y)) return { x, y, z, ry: r ? prema(x, z) : p.ry || 0 };
      }
    }
  }
  return null;
}

/**
 * Mjesto dolaska u kraj: tko stiže za drugim psom ili zajedno s njim, stane pokraj njega, a ne u njega.
 * tu = psi koji već stoje u tom kraju ({ x, z }), prije = koliko pasa kreće zajedno sa mnom, a ima prednost.
 */
export function mjestoDolaska(world, sp, tu, prije = 0, radius = 0.5) {
  const zauzeto = (x, z) => tu.some((p) => Math.hypot(p.x - x, p.z - z) < 1.1);
  if (!prije && !zauzeto(sp.x, sp.z)) return sp;
  const y0 = world.groundHeight(sp.x, sp.z);
  let red = Math.max(0, prije - (zauzeto(sp.x, sp.z) ? 0 : 1)); // koliko slobodnih mjesta prepustiti drugima
  for (const r of [1.5, 2.8]) {
    for (let i = 0; i < 8; i++) {
      // redom desno, lijevo pa ukoso: nitko ne stoji drugome pred nosom
      const a = (sp.ry ?? Math.PI) + (i % 2 ? -1 : 1) * (Math.PI / 2 + (i >> 1) * (Math.PI / 4));
      const dx = Math.sin(a) * r;
      const dz = Math.cos(a) * r;
      const x = sp.x + dx;
      const z = sp.z + dz;
      const y = world.groundHeight(x, z);
      if (Math.abs(y - y0) > 0.6 || world.isWater?.(x, z) || zauzeto(x, z)) continue;
      if ([0.35, 0.7, 1].some((k) => world.isBlocked(sp.x + dx * k, sp.z + dz * k, radius, Math.max(y, y0)))) continue;
      if (red-- > 0) continue;
      return { ...sp, x, z };
    }
  }
  return sp;
}

export class Igraci {
  constructor(game) {
    this.g = game;
    this.modal = document.getElementById('igraciModal');
    this.body = document.getElementById('igraciBody');
    this.sig = '';
    this.timer = 0;
    this.zadnji = -99;
    this.onClick = (e) => {
      const b = e.target.closest('[data-tp]');
      if (b) this.teleport(b.dataset.tp);
      const v = e.target.closest('[data-van]');
      if (v) this.izbaci(v.dataset.van);
      const c = e.target.closest('[data-cop]');
      if (c && !c.disabled) {
        this.g.copori.salji('pozovi', { za: c.dataset.cop });
        c.disabled = true;
      }
      const z = e.target.closest('[data-rz]');
      if (z && !z.disabled) this.g.razmjena?.[z.dataset.rz === 'zovi' ? 'pozovi' : 'radnja'](z.dataset.rz === 'zovi' ? z.dataset.id : z.dataset.rz);
      if (z) this.crtaj();
    };
    this.onOtvori = () => this.toggle();
    this.body?.addEventListener('click', this.onClick);
    this.tiho = document.getElementById('razmjenaTiho');
    this.onTiho = () => { if (this.g.razmjena) this.g.razmjena.tiho = this.tiho.checked; };
    this.tiho?.addEventListener('change', this.onTiho);
    this.gumbi = ['onlinePanel', 'mapIgraci'].map((id) => document.getElementById(id)).filter(Boolean);
    for (const el of this.gumbi) el.addEventListener('click', this.onOtvori);
    this.pozdrav = setTimeout(() => this.pozdravi(), 3500);
  }

  // kratko nakon ulaska: tko je već na serveru i gdje
  pozdravi() {
    const drugi = this.popis().filter((p) => !p.ja);
    if (!drugi.length) return;
    const tko = drugi.slice(0, 4).map((p) => `${p.name} (${REGION_INFO[p.region === 'pohod_drugi' ? 'pohod' : p.region]?.short || p.region})`).join(', ');
    this.g.ui.toast({
      icon: '👥',
      title: `Na serveru: ${tko}${drugi.length > 4 ? ` i još ${drugi.length - 4}` : ''}`,
      text: `${this.g.isTouch() ? 'Dodirni ☰ pa Igrači' : 'Pritisni Y'} za popis igrača i teleport do njih.`,
      ms: 8000,
    });
  }

  dispose() {
    clearTimeout(this.pozdrav);
    this.body?.removeEventListener('click', this.onClick);
    this.tiho?.removeEventListener('change', this.onTiho);
    for (const el of this.gumbi) el.removeEventListener('click', this.onOtvori);
    this.g.ui.closeModal('igraciModal');
  }

  zona(region, x, z) {
    try {
      return this.g.worlds[region]?.zoneAt?.(x, z)?.name || '';
    } catch {
      return '';
    }
  }

  // svi igrači, ja prvi; položaj je zadnji koji je poslao server
  popis() {
    const g = this.g;
    const red = (id, name, dogId, dogName, lv, region, pos, away, sl = 0) => ({
      sl,
      id, name, dogId, lv, region, away, x: pos.x, y: pos.y, z: pos.z, ry: pos.ry,
      dogName: dogName || DOG_BY_ID[dogId]?.name || dogId,
      zona: this.zona(region, pos.x, pos.z),
      ja: id === g.selfId,
    });
    const ja = red(g.selfId, g.playerName, g.dogId, g.mojiPsi?.get(g.selfId)?.ime, g.levelInfo.level, g.region, { x: g.pos.x, y: g.pos.y, z: g.pos.z, ry: g.ry }, false, g.put?.slava || 0);
    const ostali = g.drugiIgraci().map((r) => red(r.id, r.name, r.dogId, g.mojiPsi?.get(r.id)?.ime, r.lv || 0, r.region, r.target, !!r.away, r.sl || 0));
    ostali.sort((a, b) => a.name.localeCompare(b.name, LOKALNO));
    return [ja, ...ostali];
  }

  stanje(p) {
    const g = this.g;
    return teleportStanje({ region: g.region, x: g.pos.x, z: g.pos.z }, p, (r) => g.regionUnlocked(r));
  }

  get otvoren() {
    return !!this.modal && !this.modal.classList.contains('hidden');
  }

  toggle() {
    const ui = this.g.ui;
    if (this.otvoren) return ui.closeModal('igraciModal');
    ui.closeAllModals();
    this.sig = '';
    if (this.tiho) this.tiho.checked = !!this.g.razmjena?.tiho;
    this.crtaj();
    ui.showModal('igraciModal');
  }

  gdje(p) {
    const info = REGION_INFO[p.region];
    let t = `${info?.icon || '📍'} ${info?.name || p.region}`;
    if (p.zona && p.zona !== info?.name) t += ` · ${p.zona}`;
    const g = this.g;
    if (!p.ja && p.region === g.region) t += ` · ${Math.round(Math.hypot(p.x - g.pos.x, p.z - g.pos.z))} m od tebe`;
    return t;
  }

  crtaj() {
    if (!this.body) return;
    const list = this.popis().map((p) => ({ p, s: p.ja ? null : this.stanje(p) }));
    // gumbi se ponovno crtaju samo kad se nešto bitno promijeni, da klik ne „pobjegne”
    const sig = JSON.stringify(list.map(({ p, s }) => [p.id, p.name, p.dogName, p.lv, p.sl, p.region, p.away, s?.stanje, this.razmjenaStanje(p), this.g.copori?.mogu(p.id)]));
    if (sig !== this.sig) {
      this.sig = sig;
      const rod = (t) => this.g.ui.rod(t);
      this.body.innerHTML = list
        .map(({ p, s }) => {
          const gumb = !s
            ? '<span class="igOznaka">ti</span>'
            : s.stanje === 'tu'
              ? '<span class="igOznaka">zajedno ste</span>'
              : s.stanje === 'zakljucano'
                ? '<span class="igOznaka">🔒 zaključano</span>'
                : `<button type="button" class="dlgBtn primary small" data-tp="${esc(p.id)}">🐾 Teleport${s.stanje === 'ulaz' ? ' na ulaz' : ''}</button>`;
          const hint = s?.stanje === 'zakljucano' ? `<div class="igHint">${esc(rod(s.hint))}</div>` : '';
          return `<div class="igRed${p.ja ? ' ja' : ''}">
            <span class="igBoja" style="background:${esc(DOG_BY_ID[p.dogId]?.accent || '#6fc3ff')}"></span>
            <div class="igTko"><b>${esc(p.name)}</b> <small>${esc(p.dogName)}${p.lv ? ` · razina ${p.lv}` : ''}${p.sl ? ` · ${ligaZa(p.sl).icon} ${p.sl} slave` : ''}${p.away ? ' · 💤 nakratko odsutan' : ''}</small>
              <div class="igGdje" data-gdje="${esc(p.id)}"></div>${hint}</div>
            <div class="igGumbi">${gumb}${p.ja ? '' : this.coporGumb(p) + this.razmjenaGumb(p) + this.izbaciGumb(p)}</div></div>`;
        })
        .join('') + (list.length < 2 ? '<div class="muted igSam">Trenutno si jedini igrač ovdje. Pozovi prijatelje kodom sobe!</div>' : '');
    }
    const polja = new Map([...this.body.querySelectorAll('[data-gdje]')].map((el) => [el.dataset.gdje, el]));
    for (const { p } of list) {
      const el = polja.get(p.id);
      const t = this.gdje(p);
      if (el && el.textContent !== t) el.textContent = t;
    }
  }

  // poziv na razmjenu: 'zove' (on mene), 'cekam' (ja njega), 'traje', '' (može se pozvati)
  razmjenaStanje(p) {
    const r = this.g.razmjena;
    if (p.ja || !r) return '';
    return r.poziv?.od === p.id ? 'zove' : r.zovem?.za === p.id ? 'cekam' : r.r?.on.id === p.id ? 'traje' : '';
  }

  razmjenaGumb(p) {
    const b = (rz, t, k = '') => `<button type="button" class="dlgBtn small ${k}" data-rz="${rz}" data-id="${esc(p.id)}" ${p.away ? 'disabled' : ''}>${t}</button>`;
    const s = this.razmjenaStanje(p);
    if (s === 'zove') return b('prihvati', '🤝 Prihvati', 'primary') + b('odbij', 'Ne sada');
    if (s === 'cekam') return b('opozovi', '⏳ Odustani');
    return b('zovi', s === 'traje' ? '🤝 Otvori' : '🤝 Razmjena');
  }

  coporGumb(p) {
    return this.g.copori?.mogu(p.id) ? `<button type="button" class="dlgBtn small" data-cop="${esc(p.id)}" ${p.away ? 'disabled' : ''}>🐾 Pozovi u čopor</button>` : '';
  }

  // samo domaćin, na svom serveru: igrač se ne može vratiti dok se server ne pokrene ponovno
  izbaciGumb(p) {
    return this.g.net?.kind === 'local' ? `<button type="button" class="dlgBtn small" data-van="${esc(p.id)}">🚪 Izbaci</button>` : '';
  }

  izbaci(id) {
    const p = this.popis().find((x) => x.id === id && !x.ja);
    if (p && window.confirm(`Izbaciti igrača ${p.name} sa servera? Neće se moći vratiti dok ponovno ne pokreneš server.`)) this.g.net.izbaci(id);
  }

  update(dt) {
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 0.5;
    if (this.otvoren) this.crtaj();
    this.g.ui.osvjeziIgraceNaKarti?.(this.zaKartu());
  }

  // drugi igrači kao točke na velikoj karti
  zaKartu() {
    return this.popis().filter((p) => !p.ja).map((p) => ({ id: p.id, name: p.name, region: p.region, x: p.x, z: p.z, color: DOG_BY_ID[p.dogId]?.accent }));
  }

  // zašto teleport baš sada ne može (ili null)
  zapreka() {
    const g = this.g;
    const why = g.canFastTravel();
    if (why) return why;
    if (g.time - this.zadnji < COOLDOWN) return 'Šape se još odmaraju. Pričekaj tren.';
    const igra = [g.challenges?.run, g.igrice?.run, g.zabava?.run, g.zima?.run, g.sportovi?.run, g.sklonista?.run].some((r) => r && r.phase !== 'done');
    return igra ? 'Prvo završi igru ili izazov.' : null;
  }

  teleport(id) {
    const g = this.g;
    const nadji = () => this.popis().find((p) => p.id === id && !p.ja);
    const p = nadji();
    if (!p) return g.ui.toast({ icon: '🐾', title: 'Igrač više nije tu', text: 'U međuvremenu je napustio igru.' });
    const s = this.stanje(p);
    if (s.stanje === 'zakljucano') return g.ui.toast({ icon: '🔒', title: `${REGION_INFO[p.region]?.name || 'Taj kraj'}: još zaključano`, text: s.hint });
    if (s.stanje === 'tu') return g.ui.toast({ icon: '🐾', title: 'Već ste zajedno', text: `${p.name} je odmah tu.` });
    const why = this.zapreka();
    if (why) return g.ui.toast({ icon: '⏳', title: 'Ne može sada', text: why });
    const opis = { text: `Trčimo do: ${p.name}…`, icon: '🐾', name: p.name };
    if (s.stanje === 'ulaz') {
      const u = FAST_TRAVEL.find((f) => f.region === p.region);
      this.zadnji = g.time;
      return g.travelTo(p.region, { x: u.x, z: u.z, ry: u.ry, ...opis });
    }
    const mjesto = mjestoUz(g.worlds[p.region], p);
    if (!mjesto) return g.ui.toast({ icon: '🚧', title: 'Nema mjesta', text: `Oko igrača ${p.name} nema slobodnog mjesta. Pokušaj za koji tren.` });
    this.zadnji = g.time;
    // dok traje put prijatelj se može pomaknuti: na dolasku uzmi njegovo novo mjesto
    const naDolasku = () => {
      const q = nadji();
      return (q && q.region === p.region && mjestoUz(g.worlds[p.region], q)) || mjesto;
    };
    return g.travelTo(p.region, { ...mjesto, ...opis, naDolasku });
  }
}
