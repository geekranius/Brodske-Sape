// Prozor „Napredak” (X): staza nagrada po razinama, moći, majstorstva, slava i zvijezde.
// Ovdje su i čestitka za novu razinu, brojčanik XP-a i odmor. Pravila su u napredak-podaci.js.

import { LEVELS, ITEMS, TREATS, RARITY } from './content.js';
import { MATERIALS, RUNES, gemName } from './zanat.js';
import { BRANCHES } from './stablo.js';
import {
  MOCI, VELIKA_RAZINE, velikaZa, velikaRang, mjesta, MJESTA, bodoviMoci, mociPotroseno, smijeUciti, mocRedci, MOCI_NANOVO,
  nagradaRazine, otkljucano, MAJSTORSTVA, RANGOVI, majstorstvo, slava, slavaDijelovi, ligaZa, zaPreuzeti,
  ODMOR, odmorNajvise, skupiOdmor, ZVIJEZDE, ZVIJEZDA_XP, zvijezdePotroseno,
} from './napredak-podaci.js';
import { fxLines } from './fx.js';
import { LOKALNO, ZAREZ } from './jezik.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const br = (n) => Math.round(n).toLocaleString(LOKALNO);
const GRANE = Object.fromEntries(BRANCHES.map((b) => [b.id, b]));

export class Napredak {
  constructor(game) {
    this.g = game;
    this.tab = 'put';
    this.redCestitki = [];
    this.odmoriPsa();
    this.modal = document.getElementById('putModal');
    this.body = document.getElementById('putBody');
    this.onClick = (e) => this.klik(e);
    this.modal?.addEventListener('click', this.onClick);
    const hud = document.getElementById('hud');
    this.xpEl = document.createElement('div');
    this.xpEl.id = 'xpPop';
    this.xpEl.setAttribute('aria-live', 'off');
    this.lvlEl = document.createElement('div');
    this.lvlEl.id = 'lvlBanner';
    this.lvlEl.className = 'hidden';
    hud?.append(this.xpEl, this.lvlEl);
    this.badge = document.getElementById('levelPill');
    this.onBadge = (e) => {
      e.stopPropagation();
      this.otvori('put');
    };
    if (this.badge) {
      this.badge.title = 'Napredak i nagrade (X)';
      this.badge.addEventListener('click', this.onBadge);
    }
    this.osvjezi();
    this.pozdrav();
  }

  get p() {
    return this.g.progress;
  }

  get otvoren() {
    return !!this.modal && !this.modal.classList.contains('hidden');
  }

  // odmor skupljen dok pas nije igrao
  odmoriPsa() {
    const put = this.p.put;
    const sada = Date.now();
    const prije = put.odmor || 0;
    if (!put.vidjen) put.odmor = this.p.xp ? 200 : 0;
    else put.odmor = skupiOdmor(prije, (sada - put.vidjen) / 3600000, this.g.levelInfo.level);
    this.odmorNovo = put.odmor - prije;
    put.vidjen = sada;
  }

  pozdrav() {
    const put = this.p.put;
    const novi = !put.upoznat;
    put.upoznat = true;
    if (!this.p.xp) return;
    this.tPozdrav = setTimeout(() => {
      if (this.g.disposed) return;
      const tipka = this.g.isTouch() ? '⚡' : 'X';
      if (novi && this.ceka) this.g.ui.toast({ icon: '⚡', title: 'Novo: moći i nagrade za razine', text: `Razine sada idu do ${LEVELS.length}. Čeka te ${this.ceka} nagrada za sve što si već {postigao|postigla}. Otvori Napredak (${tipka}).`, kind: 'quest', ms: 12000 });
      else if (this.odmorNovo >= 40) this.g.ui.toast({ icon: '💤', title: 'Pas je odmoran', text: `Sljedećih ${br(put.odmor)} XP-a dobivaš kao dodatak: +${ODMOR.bonus * 100} % na sve.`, ms: 7000 });
    }, 6000);
  }

  osvjezi() {
    this.ceka = zaPreuzeti(this.p, LEVELS).n;
    this.slava = slava(this.p, LEVELS);
    const l = ligaZa(this.slava);
    if (this.liga != null && l.i > this.liga) {
      this.g.audio.achievement();
      this.g.ui.toast({ icon: l.icon, title: `Nova liga: ${l.name}`, text: `Imaš ${br(this.slava)} bodova slave. Vide ih i prijatelji na popisu igrača (Y).`, kind: 'ach', ms: 7000, usput: true });
    }
    this.liga = l.i;
  }

  update(dt) {
    this.t = (this.t || 0) - dt;
    if (this.t > 0) return;
    this.t = 2;
    this.p.put.vidjen = Date.now();
    this.osvjezi();
  }

  // ---------------------------------------------------------------- XP i nova razina
  naXp(x, prije, poslije) {
    const dod = [x.odmor && `💤 +${x.odmor}`, x.drustvo && `🐾 +${x.drustvo}`].filter(Boolean).join(' ');
    // više malih iznosa zaredom zbroji se u jedan natpis
    const sad = performance.now();
    this.xpZbroj = sad - (this.xpU || 0) < 900 ? this.xpZbroj + x.ukupno : x.ukupno;
    this.xpU = sad;
    if (this.xpZbroj >= 2) {
      this.xpEl.innerHTML = `<div><b>+${br(this.xpZbroj)} XP</b>${dod ? `<small>${dod}</small>` : ''}</div>`;
    }
    if (poslije > prije) {
      this.osvjezi();
      for (let r = prije + 1; r <= poslije; r++) this.redCestitki.push(r);
      if (!this.cestita) this.cestitaj();
    }
    if (this.otvoren) this.crtaj();
  }

  cestitaj() {
    // više razina odjednom: jedna čestitka s posljednjom razinom i svim novim moćima
    const razine = this.redCestitki.splice(0);
    const r = razine[razine.length - 1];
    const g = this.g;
    if (r == null || g.disposed) {
      this.cestita = false;
      this.lvlEl.classList.add('hidden');
      return;
    }
    this.cestita = true;
    this.osvjezi();
    const sve = razine.flatMap((x) => otkljucano(x, g.dogId));
    // bodovi stignu na svakoj razini, pa su u istoj oznaci s nagradom; posebno stoji samo ono novo
    const stvari = sve.filter((s) => s.veliko).slice(-3);
    this.lvlEl.innerHTML = `<div class="lvlSjaj"></div><small>NOVA RAZINA</small><b>${r}</b><span>${esc(LEVELS[r - 1].name)}</span>
      <div class="lvlDar">${stvari.map((s) => `<i class="veliko">${s.icon} ${esc(s.text)}</i>`).join('')}<i>🎁 Čekaju te bodovi i nagrada (${g.isTouch() ? '⚡' : 'X'})</i></div>`;
    this.lvlEl.classList.remove('hidden');
    void this.lvlEl.offsetWidth;
    g.trenuci.novaRazina(r);
    clearTimeout(this.tCest);
    this.tCest = setTimeout(() => this.cestitaj(), stvari.length ? 5200 : 3600);
  }

  // ---------------------------------------------------------------- preuzimanje nagrada
  // vraća popis redaka za prikaz
  daj(n) {
    const g = this.g;
    const out = [];
    if (n.kosti) {
      this.p.bones = (this.p.bones || 0) + n.kosti;
      out.push(`${n.kosti} 🦴`);
    }
    if (n.skill) {
      this.p.skillPoints = (this.p.skillPoints || 0) + n.skill;
      out.push('+1 bod vještina');
    }
    if (n.oprema) {
      g.addEquipment(n.oprema, { force: true });
      out.push(ITEMS[n.oprema].name);
    }
    if (n.poslastica) {
      const [id, k] = n.poslastica;
      // puna torba ne smije progutati nagradu
      const t = this.p.inventory.treats;
      t[id] = (t[id] || 0) + k;
      out.push(`${k}× ${TREATS[id].name}`);
    }
    for (const [vrsta, kljuc] of [['mat', 'materijal'], ['gem', 'dragulj'], ['rune', 'runa']]) {
      if (!n[kljuc]) continue;
      g.zanat.put(vrsta, ...n[kljuc]);
      out.push(this.stvar(kljuc, n[kljuc]).text);
    }
    return out;
  }

  stvar(kljuc, [id, k]) {
    if (kljuc === 'materijal') return { icon: MATERIALS[id].icon, text: `${k}× ${MATERIALS[id].name}` };
    if (kljuc === 'dragulj') return { icon: '💎', text: gemName(id) };
    return { icon: '🔤', text: `Runa ${RUNES[id].name}` };
  }

  preuzmi(sto) {
    const z = zaPreuzeti(this.p, LEVELS);
    const put = this.p.put;
    const raz = z.raz.filter((r) => sto === 'sve' || sto === `r${r}`);
    const maj = z.maj.filter(([id]) => sto === 'sve' || sto === `m${id}`);
    if (!raz.length && !maj.length) return;
    const popis = [];
    for (const r of raz) {
      put.uzeto.push(r);
      popis.push(...this.daj(nagradaRazine(r)));
    }
    let xp = 0;
    for (const [id, i] of maj) {
      put.maj[id] = i + 1;
      xp += RANGOVI[i].xp;
      popis.push(...this.daj({ kosti: RANGOVI[i].kosti }));
    }
    const g = this.g;
    g.audio.success();
    const kosti = popis.filter((x) => x.endsWith('🦴')).reduce((a, x) => a + parseInt(x, 10), 0);
    const ost = popis.filter((x) => !x.endsWith('🦴'));
    const text = [`+${br(kosti)} 🦴`, xp && `+${br(xp)} XP`, ...ost.slice(0, 5), ost.length > 5 && `i još ${ost.length - 5}`].filter(Boolean).join(', ');
    g.ui.toast({ icon: '🎁', title: 'Nagrada preuzeta', text, kind: 'quest', ms: 6500 });
    if (xp) g.addXp(xp, { bonus: false });
    this.osvjezi();
    g.checkAchievements();
    g.updateHud(true);
    g.saveSoon();
    this.crtaj();
  }

  // ---------------------------------------------------------------- prozor
  toggle() {
    if (this.otvoren) this.g.ui.closeModal('putModal');
    else this.otvori();
  }

  otvori(tab) {
    if (tab) this.tab = tab;
    this.g.ui.closeAllModals();
    this.osvjezi();
    this.g.ui.showModal('putModal');
    this.crtaj(true);
  }

  klik(e) {
    const el = e.target.closest('[data-akc]');
    if (!el || el.disabled) return;
    const [akc, a, b] = el.dataset.akc.split(':');
    const m = this.g.moci;
    if (akc === 'tab') {
      this.tab = a;
      this.crtaj(true);
      return;
    }
    if (akc === 'uzmi') return this.preuzmi(a);
    if (akc === 'uci') m.nauci(a);
    else if (akc === 'stavi') m.stavi(a, Number(b));
    else if (akc === 'nanovo') m.nanovo();
    else if (akc === 'zv') this.zvijezda(a);
    else if (akc === 'stablo') return this.g.openSkills();
    else if (akc === 'lik') return this.g.openCharacter();
    this.crtaj();
  }

  zvijezda(id) {
    const put = this.p.put;
    const d = ZVIJEZDE.find((x) => x.id === id);
    if (!d || (put.zv[id] || 0) >= d.max || this.g.levelInfo.zvijezde - zvijezdePotroseno(put.zv) <= 0) return;
    put.zv[id] = (put.zv[id] || 0) + 1;
    this.g.audio.levelUp();
    this.g.saveSoon();
  }

  crtaj(naVrh = false) {
    if (!this.otvoren) return;
    const lv = this.g.levelInfo;
    const l = ligaZa(this.slava);
    const put = this.p.put;
    const slob = bodoviMoci(lv.level) - mociPotroseno(put.moci);
    const zvSlob = lv.zvijezde - zvijezdePotroseno(put.zv);
    const maj = zaPreuzeti(this.p, LEVELS);
    const tabs = [
      ['put', '🎁 Staza nagrada', maj.raz.length],
      ['moci', '⚡ Moći', slob],
      ['maj', '🏆 Majstorstva i slava', maj.maj.length],
      ['zv', '⭐ Zvijezde', zvSlob],
    ];
    const list = this.body.querySelector('.putSadrzaj');
    const skrol = naVrh ? null : list?.scrollTop;
    const skrolX = naVrh ? null : this.body.querySelector('.staza')?.scrollLeft;
    this.body.innerHTML = `
      <div class="putGlava">
        <div class="putKrug" style="--p:${Math.round(lv.pct * 360)}deg"><b>${lv.level}</b></div>
        <div class="putOpis"><h3>${esc(lv.name)}${lv.zvijezde ? ` ⭐${lv.zvijezde}` : ''}</h3>
          <span>${br(lv.ima)} / ${br(lv.treba)} XP do ${lv.level < LEVELS.length ? `${lv.level + 1}. razine` : 'sljedeće zvijezde'}</span>
          <span class="putOdmor" title="Odmor se skuplja dok ne igraš">💤 Odmor: ${br(put.odmor || 0)} / ${br(odmorNajvise(lv.level))} XP dodatka</span></div>
        <div class="putLiga"><i>${l.icon}</i><div><b>${esc(l.name)}</b><span>${br(this.slava)} slave${l.dalje ? ` · još ${br(l.dalje.od - this.slava)} do: ${esc(l.dalje.name)}` : ''}</span></div></div>
        ${maj.n ? `<button type="button" class="tvAlloc" data-akc="uzmi:sve">🎁 Preuzmi sve (${maj.n})</button>` : ''}
      </div>
      <div class="zTabs">${tabs.map(([id, n, k]) => `<button type="button" class="zTab ${this.tab === id ? 'on' : ''}" data-akc="tab:${id}">${n}${k > 0 ? ` <em>${k}</em>` : ''}</button>`).join('')}</div>
      <div class="putSadrzaj">${this[`html_${this.tab}`](lv, { slob, zvSlob })}</div>`;
    const novi = this.body.querySelector('.putSadrzaj');
    if (skrol) novi.scrollTop = skrol;
    const st = this.body.querySelector('.staza');
    if (st) {
      const cilj = st.querySelector('.ceka') || st.querySelector('.sada');
      st.scrollLeft = skrolX ?? Math.max(0, (cilj?.offsetLeft || 0) - 60);
    }
  }

  html_put(lv) {
    const uzeto = new Set(this.p.put.uzeto);
    const kartice = [];
    for (let r = 2; r <= LEVELS.length; r++) {
      const n = nagradaRazine(r);
      const ima = r <= lv.level;
      const ceka = ima && !uzeto.has(r);
      const red = [[`🦴`, `${n.kosti} kostiju`]];
      if (n.oprema) red.unshift([ITEMS[n.oprema].icon, ITEMS[n.oprema].name, RARITY[ITEMS[n.oprema].rarity]?.color]);
      if (n.skill) red.push(['🌟', '+1 bod vještina']);
      if (n.poslastica) red.push([TREATS[n.poslastica[0]].icon, `${n.poslastica[1]}× ${TREATS[n.poslastica[0]].name}`]);
      for (const k of ['materijal', 'dragulj', 'runa']) if (n[k]) {
        const s = this.stvar(k, n[k]);
        red.push([s.icon, s.text]);
      }
      const otk = otkljucano(r, this.g.dogId).filter((x) => x.veliko);
      kartice.push(`<div class="stKart ${ceka ? 'ceka' : ima ? 'uzeto' : ''} ${r === lv.level + 1 ? 'sada' : ''} ${r % 5 === 0 ? 'velika' : ''}">
        <div class="stBroj">${r}</div><div class="stIme">${esc(LEVELS[r - 1].name)}</div>
        <ul>${red.map(([i, t, c]) => `<li${c ? ` style="color:${c};font-weight:800"` : ''}${n.oprema && t === ITEMS[n.oprema].name ? ` title="${esc(ITEMS[n.oprema].desc)}"` : ''}>${i} ${esc(t)}</li>`).join('')}</ul>
        ${otk.map((o) => `<div class="stOtk">${o.icon} ${esc(o.text)}</div>`).join('')}
        ${ceka ? `<button type="button" class="tvAlloc" data-akc="uzmi:r${r}">Preuzmi</button>` : `<div class="stStanje">${ima ? '✓ preuzeto' : `🔒 ${br(LEVELS[r - 1].xp)} XP`}</div>`}</div>`);
    }
    const bod = [];
    if (this.p.skillPoints > 0) bod.push(`<button type="button" class="ghostBtn" data-akc="stablo">🌟 Bodovi vještina: <b>${this.p.skillPoints}</b> · odaberi vještinu</button>`);
    if (this.p.attrPoints > 0) bod.push(`<button type="button" class="ghostBtn" data-akc="lik">🎲 Bodovi osobina: <b>${this.p.attrPoints}</b> · ojačaj psa</button>`);
    return `<div class="staza">${kartice.join('')}</div>${bod.length ? `<div class="putBodovi">${bod.join('')}</div>` : ''}
      <div class="zNote">XP dobivaš questovima, izazovima, tamnicama, kopanjem, dnevnim zadacima i majstorstvima. Uz prijatelja u blizini sve daje 10 % više, a odmoran pas dobiva 50 % više.</div>`;
  }

  html_moci(lv, { slob }) {
    const m = this.g.moci;
    const put = this.p.put;
    const naziv = ['1', '2', '3', '4'];
    const v = velikaZa(this.g.dogId);
    const vr = velikaRang(lv.level);
    const kart = MOCI.map((d) => {
      const r = put.moci[d.id] || 0;
      const why = smijeUciti(put.moci, d.id, lv.level);
      const gr = GRANE[d.grana];
      const sad = m.brojke(d, Math.max(1, r));
      const iduci = r > 0 && r < 3 ? mocRedci(m.brojke(d, r + 1)) : null;
      const polje = put.traka.indexOf(d.id);
      return `<div class="mocKart ${r ? 'ima' : ''} ${lv.level < d.level ? 'zaklj' : ''}" style="--c:${gr.color}">
        <div class="mocGore"><i>${d.icon}</i><div><b>${esc(d.name)}</b><small>${gr.icon} ${esc(gr.name)}</small></div><span class="mocPip">${[1, 2, 3].map((k) => `<u class="${k <= r ? 'on' : ''}"></u>`).join('')}</span></div>
        <p>${esc(d.desc)}</p><div class="mocBroj">${mocRedci(sad).map((x) => `<span>${esc(x)}</span>`).join('')}</div>
        ${iduci ? `<div class="mocDalje">Rang ${r + 1}: ${esc(iduci.join(' · '))}</div>` : ''}
        <div class="mocDno">${why === 'razina' ? `<em>🔒 od ${d.level}. razine</em>` : why === 'max' ? '<em>najviši rang</em>' : `<button type="button" class="tvAlloc" data-akc="uci:${d.id}" ${why ? 'disabled' : ''}>${r ? 'Ojačaj' : 'Nauči'}</button>`}
        ${r ? `<span class="mocMj">${naziv.map((t, i) => `<button type="button" title="Stavi na mjesto ${t}" class="${polje === i ? 'on' : ''}" data-akc="stavi:${d.id}:${i}" ${i < mjesta(lv.level) ? '' : 'disabled'}>${i < mjesta(lv.level) ? t : '🔒'}</button>`).join('')}</span>` : ''}</div></div>`;
    }).join('');
    const vb = m.brojke(v, Math.max(1, vr));
    const dalje = VELIKA_RAZINE[vr];
    // dok je velika moć zaključana (do 25. razine) stoji na dnu: prvo ono što se sada može naučiti
    const velika = `<div class="mocKart velikaK ${vr ? 'ima' : 'zaklj'}"><div class="mocGore"><i>${v.icon}</i><div><b>${esc(v.name)}</b><small>velika moć tvog psa · mjesto 5</small></div><span class="mocPip">${[1, 2, 3].map((k) => `<u class="${k <= vr ? 'on' : ''}"></u>`).join('')}</span></div>
        <p>${esc(v.desc)}</p><div class="mocBroj">${mocRedci(vb).map((x) => `<span>${esc(x)}</span>`).join('')}</div>
        ${dalje ? `<div class="mocDalje">${vr ? 'Jača' : 'Otključava se'} na ${dalje}. razini</div>` : ''}</div>`;
    return `<div class="mocVrh"><div>Slobodni bodovi moći: <b>${slob}</b> · mjesta na traci: <b>${mjesta(lv.level)}/${MJESTA.length}</b></div>
        <button type="button" class="ghostBtn small" data-akc="nanovo" ${Object.keys(put.moci).length ? '' : 'disabled'}>↺ Rasporedi nanovo (${MOCI_NANOVO} 🦴)</button></div>
      ${vr ? velika : ''}<div class="mocMreza">${kart}</div>${vr ? '' : velika}
      <div class="zNote">Moći koristiš tipkama 1–5 ili dodirom na traku (u Divljini su na donjoj traci na mjestima 2–9, na kontroleru RB + gumb). U izazovima, igrama i tamnicama sa zagonetkama moći kretanja ne rade. Vanjski čvorovi stabla vještina (K) jačaju moći i skraćuju čekanje.</div>`;
  }

  html_maj() {
    const put = this.p.put;
    const d = slavaDijelovi(this.p, LEVELS);
    const kart = MAJSTORSTVA.map((m) => {
      const { n, rang, cilj } = majstorstvo(m, this.p);
      const ceka = rang > (put.maj[m.id] || 0);
      const R = RANGOVI[rang - 1];
      const N = RANGOVI[rang];
      const od = rang ? m.p[rang - 1] : 0;
      const pct = cilj ? Math.min(100, ((n - od) / (cilj - od)) * 100) : 100;
      return `<div class="majKart ${ceka ? 'ceka' : ''}" style="--c:${R?.color || 'rgba(255,255,255,.25)'}">
        <div class="majGore"><i>${m.icon}</i><div><b>${esc(m.name)}</b><small>${R ? `${R.icon} ${R.name}` : 'još bez ranga'}</small></div>${ceka ? `<button type="button" class="tvAlloc" data-akc="uzmi:m${m.id}">Preuzmi</button>` : ''}</div>
        <div class="zBar"><i style="width:${pct}%"></i></div>
        <small>${br(n)}${cilj ? ` / ${br(cilj)}` : ''} ${esc(m.opis)}${N ? ` · ${N.icon} +${N.slava} slave, +${N.xp} XP` : ' · sve osvojeno'}</small></div>`;
    }).join('');
    return `<div class="slavaRed"><span>📜 Questovi <b>${br(d.questovi)}</b></span><span>🏅 Postignuća <b>${br(d.postignuca)}</b></span><span>🏆 Majstorstva <b>${br(d.majstorstva)}</b></span><span>⭐ Razine <b>${br(d.razine)}</b></span><span class="uk">Slava <b>${br(this.slava)}</b></span></div>
      <div class="majMreza">${kart}</div>
      <div class="zNote">Slava su tvoji ukupni bodovi: 10 po questu, 15 po postignuću, 10 po razini i 10–200 po rangu majstorstva. Prijatelji je vide na popisu igrača (Y).</div>`;
  }

  html_zv(lv, { zvSlob }) {
    const put = this.p.put;
    const vrh = lv.level >= LEVELS.length;
    return `<div class="mocVrh"><div>${vrh ? `Slobodne zvijezde: <b>${zvSlob}</b>` : `Zvijezde se otvaraju na ${LEVELS.length}. razini.`}</div></div>
      <div class="majMreza">${ZVIJEZDE.map((z) => {
        const n = put.zv[z.id] || 0;
        return `<div class="majKart ${vrh ? '' : 'zaklj'}" style="--c:#ffce4a"><div class="majGore"><i>${z.icon}</i><div><b>${esc(z.name)}</b><small>${n}/${z.max} · po zvijezdi ${esc(fxLines(Object.fromEntries(Object.entries(z.fx).map(([k, v]) => [k, v * 10]))).join(', ').replace(/(\d+)%/, (_, x) => `${String(x / 10).replace('.', ZAREZ)} %`))}</small></div>
          <button type="button" class="tvAlloc" data-akc="zv:${z.id}" ${vrh && zvSlob > 0 && n < z.max ? '' : 'disabled'}>+</button></div><div class="zBar"><i style="width:${(n / z.max) * 100}%"></i></div></div>`;
      }).join('')}</div>
      <div class="zNote">Kad stigneš do vrha, XP se i dalje isplati: svakih ${br(ZVIJEZDA_XP)} XP daje jednu zvijezdu za mali trajni bonus.</div>`;
  }

  dispose() {
    clearTimeout(this.tCest);
    clearTimeout(this.tPozdrav);
    this.modal?.removeEventListener('click', this.onClick);
    this.badge?.removeEventListener('click', this.onBadge);
    this.g.ui.closeModal('putModal');
    this.xpEl.remove();
    this.lvlEl.remove();
  }
}

