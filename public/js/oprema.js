// Oprema s razinama i rijetkostima u igri: plijen, spremnik, Cicina dnevna ponuda, kovačnica i vodič.
// Podaci su u oprema-podaci.js, pravila u oprema-logika.js. Prozori su kartice radionice (J).

import * as THREE from 'three';
import { ITEMS, RARITY, EQUIP_SLOTS } from './content.js';
import {
  RIJETKOSTI, RIJ_REDOM, redRijetkosti, jeNaden, rastaviId, dodatakVrijednost, DODACI, POSEBNE, KOMPLETI, IZVORI, JAMSTVO, SPAJANJE,
  sanse, noviPredmet, kompletiNaPsu, prekuj, podigniRazinu, sljedecaRijetkost, mocFx, bacajRijetkost, MAX_RAZINA,
} from './oprema-podaci.js';
import {
  ucinakRazine, razinaSada, cijenaRazineKataloga, popraviOpremu, jeZasluzen, uvjeti, smijeNositi, snagaPredmeta, razinaPredmeta, jaceIzTorbe, cistiPredmet, noviBroj, jeVezan,
  baciPlijen, najboljePoUtoru, SPREMNIK, zaCiscenje, cijenaPrekivanja, cijenaRazine, cijenaSpajanja, cijenaKovanja,
} from './oprema-logika.js';
import { upgradeCost, salvageYield, itemValue, displayName } from './zanat.js';
import { fxLines, STAT_NAMES, ATTR_NAMES } from './fx.js';
import { LOKALNO, ZAREZ } from './jezik.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const danas = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
const posto = (v) => `${(v * 100).toLocaleString(LOKALNO, { maximumFractionDigits: v < 0.01 ? 2 : 1 })} %`;
const boja = (id) => (RARITY[ITEMS[id]?.rarity || 'common'] || RARITY.common).color;

/** Redak dodatka: „👃 njuh +6%”, uz oznaku koliko je kvalitetan. */
function dodatakTekst(d) {
  const D = DODACI[d.s];
  if (D.a) return `${ATTR_NAMES[D.a]} +${d.v}`;
  if (D.k === 'bag') return `${STAT_NAMES.bag} +${d.v}`;
  return `${STAT_NAMES[D.k]} ${D.k === 'cdr' ? '−' : '+'}${(d.v * 100).toFixed(1).replace('.', ZAREZ)}%`;
}

export class Oprema {
  constructor(game) {
    this.g = game;
    const p = this.p;
    const prvi = !p.oprema;
    p.oprema = popraviOpremu(p.oprema, (p.inventory.equipment || []).filter((id) => !jeNaden(id)));
    this.kov = null; // odabrani predmet u kovačnici
    this.spoji = []; // odabrani za spajanje
    this.utor = 'collar';
    this.red = 'novo';
    this.filtar = '';
    if (prvi && p.inventory.equipment.length) this.najava = true;
  }

  get p() {
    return this.g.progress;
  }
  get o() {
    return this.p.oprema;
  }
  get razina() {
    return this.g.levelInfo.level;
  }

  pozdrav() {
    this.zastarjelo();
    if (!this.najava) return;
    this.najava = false;
    this.g.ui.toast({ icon: '⚔️', title: 'Oprema sada ima razine i rijetkosti!', text: 'Sve što već imaš smiješ nositi i dalje. Nove stvari nalaziš kopanjem, questovima i u tamnicama. Vodič je u radionici (J).', kind: 'quest', ms: 11000 });
  }

  // ---------------------------------------------------------------- nošenje
  smije(id) {
    return smijeNositi(id, this.p);
  }
  uvjeti(id) {
    return uvjeti(id, this.p);
  }
  // zaslužena nagrada (quest, zbirka, tamnica) nosi se odmah
  zasluzi(id) {
    if (jeZasluzen(id) && !this.o.slobodno.includes(id)) this.o.slobodno.push(id);
  }
  /** Smije li pas staviti predmet? Ako ne smije, reci zašto. */
  provjeriNosenje(id) {
    const s = this.smije(id);
    if (s.ok) return true;
    this.g.audio.error();
    this.g.ui.toast({ icon: '🔒', title: 'Tvoj pas ovo još ne može nositi', text: `Treba: ${s.razlozi.join(', ')}.` });
    return false;
  }
  // pas je prerastao ono što nosi: podsjeti ga, ali ne na svakoj razini
  zastarjelo() {
    const staro = Object.values(this.p.equipped).filter((id) => ITEMS[id] && this.ucinak(id) <= 0.82).sort((a, b) => this.ucinak(a) - this.ucinak(b));
    if (!staro.length || this.razina < (this.o.podsjeti || 0)) return;
    this.o.podsjeti = this.razina + 5;
    const id = staro[0];
    this.g.ui.toast({ icon: '⏳', title: 'Tvoj pas je prerastao svoju opremu', text: `${ITEMS[id].name} daje još samo ${Math.round(this.ucinak(id) * 100)}% snage. Nađi bolje ili ga podigni u kovačnici (J).`, usput: true, ms: 9000 });
  }
  naRazinu(prije, poslije) {
    this.zastarjelo();
    const sad = this.p.inventory.equipment.filter((id) => {
      const l = razinaPredmeta(id);
      return l > prije && l <= poslije && !this.o.slobodno.includes(id) && this.smije(id).ok;
    });
    if (!sad.length) return;
    const naj = sad.sort((a, b) => snagaPredmeta(b) - snagaPredmeta(a))[0];
    this.g.ui.toast({ icon: ITEMS[naj].icon, title: 'Tvoj pas je narastao za novu opremu!', text: `Sad može nositi: ${ITEMS[naj].name}${sad.length > 1 ? ` i još ${sad.length - 1}` : ''}. Otvori torbu (I).`, usput: true });
  }

  // ---------------------------------------------------------------- zaključavanje, slanje
  zakljucan(id) {
    return this.o.zak.includes(id);
  }
  zakljucaj(id) {
    this.o.zak = this.zakljucan(id) ? this.o.zak.filter((x) => x !== id) : [...this.o.zak, id];
    this.g.audio.ui();
    this.g.saveSoon();
  }
  /** Koliki dio snage predmet daje psu sada (starenje opreme). */
  ucinak(id) {
    return ucinakRazine(id, this.p.itemMods[id], this.razina);
  }
  razinaOd(id) {
    return razinaSada(id, this.p.itemMods[id]);
  }
  nosi(id) {
    return Object.values(this.p.equipped).includes(id);
  }

  /** Uzmi predmet iz torbe da se pošalje drugom igraču: { id, m } ili null. Dragulji i rune ostaju u njemu. */
  uzmi(id) {
    const inv = this.p.inventory;
    if (!ITEMS[id] || this.zakljucan(id) || jeVezan(id)) return null;
    if (inv.spare[id] > 0) {
      inv.spare[id] -= 1;
      if (!inv.spare[id]) delete inv.spare[id];
      this.g.saveSoon();
      return { id, m: {} };
    }
    if (!inv.equipment.includes(id) || this.nosi(id)) return null;
    const cist = cistiPredmet({ id, m: this.p.itemMods[id] || {} });
    if (!cist) return null;
    inv.equipment = inv.equipment.filter((x) => x !== id);
    delete this.p.itemMods[id];
    this.g.saveSoon();
    return cist;
  }

  /** Stavi primljeni predmet u torbu. Vrati id pod kojim je spremljen ili null. */
  primi(o) {
    const c = cistiPredmet(o);
    if (!c) return null;
    const inv = this.p.inventory;
    let id = c.id;
    while (jeNaden(id) && (inv.equipment.includes(id) || inv.spare[id])) id = noviBroj(id);
    if (inv.equipment.includes(id)) {
      // isti kataloški predmet već postoji: drugi ide u višak (bez ukrasa). Jače ojačani ukrasi ostaju
      // na opremi, a iz slabijih se vraćaju dragulji, rune i materijal ojačanja.
      inv.spare[id] = (inv.spare[id] || 0) + 1;
      const moji = this.p.itemMods[id] || {};
      const bolji = (c.m.u || 0) > (moji.u || 0) || !Object.values(moji).some((v) => (Array.isArray(v) ? v.some(Boolean) : v));
      const slabiji = bolji ? moji : c.m;
      const r = Math.max(moji.r || 0, c.m.r || 0); // podignuta razina se ne gubi
      if (bolji && Object.keys(c.m).length) this.p.itemMods[id] = c.m;
      if (r) this.p.itemMods[id] = { ...(this.p.itemMods[id] || {}), r };
      for (const v of slabiji.s || []) if (v) this.g.zanat.put(v[0] === 'g' ? 'gem' : 'rune', v.slice(2), 1);
      for (let u = 0; u < (slabiji.u || 0); u++) for (const [m, n] of Object.entries(upgradeCost(u).mats)) this.g.zanat.put('mat', m, n);
    } else {
      inv.equipment.push(id);
      if (Object.keys(c.m).length) this.p.itemMods[id] = c.m;
    }
    this.g.saveSoon();
    return id;
  }

  // ---------------------------------------------------------------- plijen
  sreca() {
    const st = this.g.getStats();
    return (st.luck || 0) + (st.flags.has('lucky') ? 0.5 : 0);
  }

  /** Nagrada iz izvora (oprema-podaci.js, IZVORI). Vrati id ili null. */
  nagradi(izvor, { min = null, sreca = 0 } = {}) {
    const id = baciPlijen(this.o, izvor, { razina: this.razina, luck: this.sreca() + sreca, equipped: najboljePoUtoru(this.p), dan: danas(), min });
    if (id) this.dodaj(id);
    return id;
  }

  dodaj(id, { tiho = false } = {}) {
    const g = this.g;
    const it = ITEMS[id];
    const red = redRijetkosti(it.rarity);
    if (!tiho && this.o.auto && red <= redRijetkosti(this.o.auto)) {
      this.rastavi([id], `Automatski rastavljeno: ${it.name}`);
      return;
    }
    const inv = this.p.inventory;
    // pun spremnik: mjesto oslobodi najslabija nezaključana stvar do rijetke
    if (inv.equipment.filter(jeNaden).length >= SPREMNIK) {
      const slabi = zaCiscenje(this.p, 'rare').sort((a, b) => redRijetkosti(ITEMS[a].rarity) - redRijetkosti(ITEMS[b].rarity) || snagaPredmeta(a) - snagaPredmeta(b))[0];
      if (slabi && redRijetkosti(ITEMS[slabi].rarity) <= red) {
        inv.equipment = inv.equipment.filter((x) => x !== slabi);
        this.rastavi([slabi], `Spremnik je pun. Rastavljeno: ${ITEMS[slabi].name}`);
      } else if (red <= 3) {
        this.rastavi([id], `Spremnik je pun. Rastavljeno: ${it.name}`);
        return;
      }
    }
    inv.equipment.push(id);
    if (!tiho) this.pokazi(id);
    g.checkAchievements?.();
    g.updateHud(true);
    g.saveSoon();
  }

  pokazi(id) {
    const g = this.g;
    const it = ITEMS[id];
    const R = RIJETKOSTI[it.rarity];
    const s = this.smije(id);
    const na = this.p.equipped[it.slot];
    const razlika = snagaPredmeta(id) - (na ? snagaPredmeta(na) : 0);
    const uci = this.razina < 5; // brojke i rijetkosti dolaze poslije, u torbi ionako sve piše
    const savjet = !s.ok ? uci ? `Čuvaj za kasnije. Treba: ${s.razlozi.join(', ')}.` : `Treba: ${s.razlozi.join(', ')}.` : razlika > 0 ? '▲ Jače od onoga što pas nosi! Otvori torbu (I).' : 'Spremljeno u torbu (I).';
    g.ui.toast({ icon: it.icon, title: it.name, text: uci ? savjet : `${R.name.toUpperCase()} · razina ${it.lvl} · snaga ${snagaPredmeta(id)}. ${savjet}`, usput: this.razina < 10 && R.red < 3, kind: `plijen r_${it.rarity}`, ms: R.red >= 5 ? 10000 : R.red >= 3 ? 6500 : 4200 });
    const at = new THREE.Vector3(g.pos.x, g.pos.y + 1.1, g.pos.z);
    g.trenuci.plijen(R.red, parseInt(R.color.slice(1), 16));
    if (R.red >= 5) {
      g.audio.achievement();
      g.effects.fireworks(at);
      g.ui.addChat({ sys: true, text: `✨ ${g.playerName}: ${it.name} (${R.name}, razina ${it.lvl})` });
    } else if (R.red >= 3) g.audio.success();
    else g.audio.pickup();
  }

  // predmeti su već maknuti iz torbe (ili nikad nisu ni ušli)
  rastavi(ids, naslov) {
    const zb = { mats: {}, gems: {}, runes: {} };
    for (const id of ids) {
      const y = salvageYield('item', id, this.g.zanat.craft);
      for (const k of Object.keys(zb)) for (const [a, n] of Object.entries(y[k])) zb[k][a] = (zb[k][a] || 0) + n;
    }
    this.g.zanat.giveBundle(zb, naslov);
    this.g.saveSoon();
  }

  pocisti(doR) {
    const ids = zaCiscenje(this.p, doR);
    if (!ids.length) return;
    const s = new Set(ids);
    this.p.inventory.equipment = this.p.inventory.equipment.filter((x) => !s.has(x));
    this.rastavi(ids, `⚒️ Rastavljeno ${ids.length} kom`);
    this.g.zanat.addZanatXp(2 * ids.length);
    this.g.updateHud(true);
  }

  // ---------------------------------------------------------------- Cicina dnevna ponuda
  ponuda() {
    const dan = danas();
    if (this.o.ponuda?.dan !== dan) {
      const ids = [];
      for (const min of ['uncommon', 'rare', 'rare']) {
        let r = bacajRijetkost('skrinja', this.razina, {});
        if (redRijetkosti(r) < redRijetkosti(min)) r = min;
        // legendarno i više se ne kupuje, to se nalazi
        if (redRijetkosti(r) > 4) r = 'epic';
        const uzeto = ids.map((x) => ITEMS[x].slot);
        const slot = EQUIP_SLOTS.map((s) => s.id).filter((s) => !uzeto.includes(s))[Math.floor(Math.random() * (6 - uzeto.length))];
        ids.push(noviPredmet({ razina: this.razina, rarity: r, slot }));
      }
      this.o.ponuda = { dan, ids, kup: [] };
      this.g.saveSoon();
    }
    return this.o.ponuda.ids.filter((id) => ITEMS[id]).map((id) => ({ id, cijena: this.g.shopPrice(Math.round(itemValue(id) * 2.2 + 40)), kupljeno: this.o.ponuda.kup.includes(id) }));
  }

  kupi(id, stavi) {
    const x = this.ponuda().find((y) => y.id === id);
    const g = this.g;
    if (!x || x.kupljeno) return;
    if ((this.p.bones || 0) < x.cijena) {
      g.audio.error();
      g.ui.toast({ icon: '🦴', title: 'Nemaš dovoljno kostiju', text: `Treba ${x.cijena}.` });
      return;
    }
    this.p.bones -= x.cijena;
    this.o.ponuda.kup.push(id);
    this.dodaj(id, { tiho: true });
    g.audio.success();
    if (stavi && this.smije(id).ok) g.equipItem(id);
    else g.ui.toast({ icon: ITEMS[id].icon, title: `Kupljeno: ${ITEMS[id].name}`, text: 'Spremljeno u torbu (I).' });
    g.updateHud(true);
    g.saveSoon();
  }

  // ---------------------------------------------------------------- torba: poredak i alatna traka
  poredaj(ids) {
    const list = this.filtar ? ids.filter((id) => ITEMS[id]?.slot === this.filtar) : [...ids];
    if (this.red === 'novo') return list.reverse();
    const f = { snaga: snagaPredmeta, rijetkost: (id) => redRijetkosti(ITEMS[id]?.rarity || 'common') * 1000 + snagaPredmeta(id), razina: razinaPredmeta }[this.red];
    return list.sort((a, b) => f(b) - f(a));
  }

  alatna(el, osvjezi) {
    // poredak i čišćenje imaju smisla tek kad u torbi ima što birati
    const ima = this.p.inventory.equipment.length > 5 || !!this.filtar || !!this.o.auto;
    el.classList.toggle('hidden', !ima);
    if (!ima) return;
    const n = this.p.inventory.equipment.filter(jeNaden).length;
    const smece = zaCiscenje(this.p, 'common').length;
    const jace = Object.values(jaceIzTorbe(this.p, this.g.levelInfo.level));
    const opt = (v, t, sad) => `<option value="${v}" ${v === sad ? 'selected' : ''}>${t}</option>`;
    el.innerHTML = `<label>Poredaj <select data-red>${opt('novo', 'najnovije', this.red)}${opt('snaga', 'po snazi', this.red)}${opt('rijetkost', 'po rijetkosti', this.red)}${opt('razina', 'po razini', this.red)}</select></label>
      <label>Pokaži <select data-filtar>${opt('', 'sve', this.filtar)}${EQUIP_SLOTS.map((s) => opt(s.id, `${s.icon} ${s.name}`, this.filtar)).join('')}</select></label>
      <label title="Slabe stvari odmah pretvori u materijale">Sam rastavi <select data-auto>${opt('', 'ništa', this.o.auto)}${opt('trash', 'otrcano', this.o.auto)}${opt('common', 'do običnog', this.o.auto)}${opt('uncommon', 'do neobičnog', this.o.auto)}</select></label>
      <button type="button" class="ghostBtn" data-najjace ${jace.length ? '' : 'disabled'} title="Obuci najjače što pas smije nositi. Kompleti i stvari s draguljima, runama ili nadogradnjom ostaju na psu.">⚡ Obuci najjače (${jace.length})</button>
      <button type="button" class="ghostBtn" data-cisti ${smece ? '' : 'disabled'} title="Otrcane i obične nađene stvari koje pas ne nosi i nisu zaključane">⚒️ Rastavi slabo (${smece})</button>
      <span class="opSpremnik">Nađeno ${n}/${SPREMNIK}</span>`;
    el.querySelector('[data-red]').addEventListener('change', (e) => ((this.red = e.target.value), osvjezi()));
    el.querySelector('[data-filtar]').addEventListener('change', (e) => ((this.filtar = e.target.value), osvjezi()));
    el.querySelector('[data-auto]').addEventListener('change', (e) => {
      this.o.auto = e.target.value;
      this.g.saveSoon();
    });
    el.querySelector('[data-najjace]').addEventListener('click', () => this.g.equipItems(jace));
    el.querySelector('[data-cisti]').addEventListener('click', () => {
      this.pocisti('common');
      osvjezi();
    });
  }

  kompletiHtml() {
    const k = kompletiNaPsu(this.p.equipped);
    return k.map((x) => this.kompletKartica(x.komplet, x.broj)).join('');
  }

  kompletKartica(k, broj = 0) {
    const redci = Object.entries(k.bonus).map(([t, fx]) => `<li class="${broj >= t ? 'on' : ''}"><b>${t}</b> ${esc(fxLines(fx).join(', '))}</li>`).join('');
    return `<div class="opKomplet" style="--r:${k.color}"><b>${k.icon} ${esc(k.name)}${broj ? ` · ${broj}/6` : ''}</b><ul>${redci}</ul></div>`;
  }

  // ---------------------------------------------------------------- kovačnica (kartica radionice)
  zamijeni(stari, novi) {
    const inv = this.p.inventory;
    inv.equipment = inv.equipment.map((x) => (x === stari ? novi : x));
    if (this.p.itemMods[stari]) {
      this.p.itemMods[novi] = this.p.itemMods[stari];
      delete this.p.itemMods[stari];
    }
    for (const [s, x] of Object.entries(this.p.equipped)) if (x === stari) this.p.equipped[s] = novi;
    this.o.zak = this.o.zak.map((x) => (x === stari ? novi : x));
    this.kov = novi;
    this.g.obuci();
  }

  plati(cijena) {
    const r = this.g.zanat.pay(cijena);
    if (!r.ok) this.g.zanat.fail(r.why);
    return r.ok;
  }

  radi(sto, i) {
    const z = this.g.zanat;
    const id = this.kov;
    if (sto === 'prekuj') {
      const novi = prekuj(id, i);
      if (!novi || !this.plati(cijenaPrekivanja(id))) return;
      this.zamijeni(id, novi);
      this.g.ui.toast({ icon: '🔁', title: 'Novi dodatak', text: dodatakTekst(ITEMS[novi].dodaci[i]) });
      z.addZanatXp(12);
    } else if (sto === 'razina' && !jeNaden(id)) {
      const od = this.razinaOd(id);
      const na = Math.min(MAX_RAZINA, this.razina);
      if (na <= od || !this.plati(cijenaRazineKataloga(id, od, na))) return;
      const prije = this.ucinak(id);
      this.p.itemMods[id] = { ...(this.p.itemMods[id] || {}), r: na };
      this.g.ui.toast({ icon: '⬆️', title: `${ITEMS[id].name} · razina ${na}`, text: `Tvom psu opet daje svu snagu (prije ${Math.round(prije * 100)}%).` });
      z.addZanatXp(20);
    } else if (sto === 'razina') {
      const novi = podigniRazinu(id, this.razina);
      if (!novi || !this.plati(cijenaRazine(id, this.razina))) return;
      this.zamijeni(id, novi);
      this.g.ui.toast({ icon: '⬆️', title: `${ITEMS[novi].name} · razina ${ITEMS[novi].lvl}`, text: `Snaga ${snagaPredmeta(id)} → ${snagaPredmeta(novi)}` });
      z.addZanatXp(20);
    } else if (sto === 'spoji') {
      const ids = this.spoji.filter((x) => this.zaSpajanje().includes(x));
      const rar = ITEMS[ids[0]]?.rarity;
      if (ids.length !== SPAJANJE.treba || ids.some((x) => ITEMS[x].rarity !== rar)) return;
      const nova = sljedecaRijetkost(rar);
      if (this.razina < (RIJETKOSTI[nova].odRazine || 1)) return z.fail(`Tako jaka oprema traži razinu ${RIJETKOSTI[nova].odRazine}.`);
      if (!this.plati(cijenaSpajanja(rar))) return;
      const utori = ids.map((x) => ITEMS[x].slot);
      for (const x of ids) z.take('item', x, 1);
      const novi = noviPredmet({ razina: this.razina, rarity: nova, slot: utori[Math.floor(Math.random() * utori.length)] });
      this.spoji = [];
      this.dodaj(novi, { tiho: true });
      this.pokazi(novi);
      z.addZanatXp(15 * redRijetkosti(nova));
    } else if (sto === 'skuj') {
      if (!this.plati(cijenaKovanja(this.razina))) return;
      let rarity = bacajRijetkost('kopanje', this.razina, { luck: this.sreca() });
      if (redRijetkosti(rarity) < 2) rarity = 'uncommon';
      const novi = noviPredmet({ razina: this.razina, rarity, slot: this.utor });
      this.dodaj(novi, { tiho: true });
      this.pokazi(novi);
      z.addZanatXp(25);
      this.p.stats.crafted = (this.p.stats.crafted || 0) + 1;
      this.g.unlock?.('majstor');
    }
    this.g.audio.success();
    z.done();
  }

  zaSpajanje() {
    return this.p.inventory.equipment.filter((id) => jeNaden(id) && ITEMS[id] && redRijetkosti(ITEMS[id].rarity) <= redRijetkosti(SPAJANJE.najvise) && !this.nosi(id) && !this.zakljucan(id));
  }

  redak(id, on, attr) {
    const it = ITEMS[id];
    return `<button type="button" class="zItemRow ${on ? 'on' : ''}" ${attr}="${esc(id)}"><span>${it.icon}</span><span class="zirName" style="color:${boja(id)}">${esc(displayName(id, this.p.itemMods[id]))}</span>${this.nosi(id) ? '<span class="zTag">nosi</span>' : ''}<span class="opRaz">${this.ucinak(id) < 1 ? `⏳${Math.round(this.ucinak(id) * 100)}% · ` : ''}${this.razinaOd(id)}. · ⚡${snagaPredmeta(id)}</span></button>`;
  }

  crtajKovacnicu(body) {
    const z = this.g.zanat;
    const svi = this.p.inventory.equipment.filter((id) => ITEMS[id]);
    const poredani = [...svi].sort((a, b) => Number(this.nosi(b)) - Number(this.nosi(a)) || snagaPredmeta(b) - snagaPredmeta(a));
    if (!svi.includes(this.kov)) this.kov = poredani[0] || null;
    const zaSp = this.zaSpajanje();
    this.spoji = this.spoji.filter((x) => zaSp.includes(x));
    let desno = '<div class="zNote">Još nemaš opreme. Kopaj, rješavaj questove i tamnice, ili skuj prvi komad ovdje.</div>';
    const staro = (id) => (this.ucinak(id) < 1 ? `<div class="cmpStaro">⏳ Zastarjelo: tvom psu daje ${Math.round(this.ucinak(id) * 100)}% snage.</div>` : '');
    if (this.kov && !jeNaden(this.kov)) {
      // kupljena, izrađena i zaslužena oprema: nema dodataka, ali joj se razina može podići
      const id = this.kov;
      const it = ITEMS[id];
      const od = this.razinaOd(id);
      const na = Math.min(MAX_RAZINA, this.razina);
      desno = `<div class="zdHead"><span class="zIcon big">${it.icon}</span><div><div class="zdName" style="color:${boja(id)}">${esc(displayName(id, this.p.itemMods[id]))}</div>
          <div class="zdSub">${RARITY[it.rarity || 'common'].name} · razina ${od} · snaga ${snagaPredmeta(id)}</div></div></div>${staro(id)}
        <div class="zUpgRow opRazRed"><button type="button" class="zAct" data-op="razina" ${od < na ? '' : 'disabled'}>⬆️ Podigni na razinu ${od < na ? na : od}</button><div class="needs">${od < na ? z.needHtml(cijenaRazineKataloga(id, od, na)) : '<span class="need ok">na razini tvog psa</span>'}</div></div>`;
    } else if (this.kov) {
      const id = this.kov;
      const it = ITEMS[id];
      const r = rastaviId(id);
      const dod = it.dodaci
        .map((d, i) => {
          const naj = dodatakVrijednost(d.s, it.lvl, it.rarity, 35);
          return `<div class="opDod"><span>${esc(dodatakTekst(d))}${d.q === 35 ? ' ★' : ''}<i class="opKval"><i style="width:${Math.round((d.v / naj) * 100)}%"></i></i></span>
            <button type="button" class="zAct" data-op="prekuj" data-i="${i}" title="Zamijeni ovaj dodatak drugim, nasumičnim">🔁</button></div>`;
        })
        .join('');
      const visa = it.lvl < Math.min(MAX_RAZINA, this.razina);
      desno = `<div class="zdHead"><span class="zIcon big">${it.icon}</span><div><div class="zdName" style="color:${boja(id)}">${esc(displayName(id, this.p.itemMods[id]))}</div>
          <div class="zdSub">${RARITY[it.rarity].name} · razina ${it.lvl} · snaga ${snagaPredmeta(id)}</div></div></div>${staro(id)}
        ${r.moc ? `<div class="zWordOn">✨ ${esc(POSEBNE[r.moc].name)}: ${esc(fxLines(mocFx(r.moc, RIJETKOSTI[it.rarity].moc)).join(', '))}</div>` : ''}
        ${dod ? `<div class="panelTitle">Dodaci · 🔁 mijenja jedan</div>${dod}<div class="needs">${z.needHtml(cijenaPrekivanja(id))}</div>` : '<div class="zNote">Ovaj predmet nema dodataka koje bi mijenjao.</div>'}
        <div class="zUpgRow opRazRed"><button type="button" class="zAct" data-op="razina" ${visa ? '' : 'disabled'}>⬆️ Podigni na razinu ${visa ? Math.min(MAX_RAZINA, this.razina) : it.lvl}</button><div class="needs">${visa ? z.needHtml(cijenaRazine(id, this.razina)) : '<span class="need ok">na razini tvog psa</span>'}</div></div>`;
    }
    const prvi = this.spoji[0] && ITEMS[this.spoji[0]].rarity;
    const grupe = RIJ_REDOM.filter((r) => zaSp.some((x) => ITEMS[x].rarity === r));
    const spHtml = grupe.length
      ? grupe.map((r) => `<div class="opGrupa" style="color:${RARITY[r].color}">${RARITY[r].name}</div>${zaSp.filter((x) => ITEMS[x].rarity === r).map((x) => this.redak(x, this.spoji.includes(x), 'data-sp')).join('')}`).join('')
      : '<div class="zNote">Nemaš što spojiti. Predmeti na psu i zaključani se ne vide ovdje.</div>';
    body.innerHTML = `<div class="opKov">
      <section><div class="panelTitle">Prekuj i podigni razinu</div><div class="opPopis">${poredani.map((id) => this.redak(id, id === this.kov, 'data-kov')).join('')}</div><div class="opDetalj">${desno}</div></section>
      <section><div class="panelTitle">Skuj novi predmet</div>
        <div class="zNote">Ti biraš vrstu, a rijetkost je najmanje neobična. Razina je kao tvoj pas (${this.razina}).</div>
        <div class="zUpgRow"><select data-utor>${EQUIP_SLOTS.map((s) => `<option value="${s.id}" ${s.id === this.utor ? 'selected' : ''}>${s.icon} ${s.name}</option>`).join('')}</select>
          <button type="button" class="zAct" data-op="skuj">⚒️ Skuj</button><div class="needs">${z.needHtml(cijenaKovanja(this.razina))}</div></div>
        <div class="panelTitle opRazmak">Spoji tri u jedan bolji</div>
        <div class="zNote">Odaberi tri predmeta iste rijetkosti. Dobiješ jedan sljedeće rijetkosti, na razini tvog psa. Tri epska daju legendarni.</div>
        <div class="opPopis">${spHtml}</div>
        <div class="zUpgRow"><button type="button" class="zAct" data-op="spoji" ${this.spoji.length === SPAJANJE.treba ? '' : 'disabled'}>🔺 Spoji (${this.spoji.length}/${SPAJANJE.treba})${prvi ? ` → ${RARITY[sljedecaRijetkost(prvi)].name}` : ''}</button><div class="needs">${prvi ? z.needHtml(cijenaSpajanja(prvi)) : ''}</div></div>
      </section></div>`;
    body.querySelectorAll('[data-kov]').forEach((b) => b.addEventListener('click', () => ((this.kov = b.dataset.kov), this.ponovo(body))));
    body.querySelectorAll('[data-sp]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.sp;
      if (this.spoji.includes(id)) this.spoji = this.spoji.filter((x) => x !== id);
      else if (prvi && ITEMS[id].rarity !== prvi) this.spoji = [id];
      else if (this.spoji.length < SPAJANJE.treba) this.spoji.push(id);
      this.ponovo(body);
    }));
    body.querySelector('[data-utor]').addEventListener('change', (e) => (this.utor = e.target.value));
    body.querySelectorAll('[data-op]').forEach((b) => b.addEventListener('click', () => this.radi(b.dataset.op, Number(b.dataset.i))));
  }

  // ponovno crtanje bez skakanja popisa na vrh
  ponovo(body) {
    const y = [...body.querySelectorAll('.opPopis')].map((e) => e.scrollTop);
    this.crtajKovacnicu(body);
    body.querySelectorAll('.opPopis').forEach((e, i) => (e.scrollTop = y[i] || 0));
  }

  // ---------------------------------------------------------------- vodič: rijetkosti, šanse, kompleti
  crtajVodic(body) {
    const luck = this.sreca();
    const raz = this.razina;
    const kartice = RIJ_REDOM.map((r) => {
      const R = RIJETKOSTI[r];
      const u = [R.odRazine ? `od razine ${R.odRazine}` : '', R.questova ? `${R.questova} riješenih questova` : ''].filter(Boolean).join(', ');
      return `<div class="opRij" style="--r:${R.color}"><b>${R.name}</b><span>${esc(R.desc)}</span>${u ? `<small>Nosi se: ${u}</small>` : ''}<small>Nađeno: ${this.o.n[r] || 0}</small></div>`;
    }).join('');
    const redci = Object.entries(IZVORI)
      .map(([k, I]) => {
        const s = sanse(k, raz, luck);
        return `<tr><td>${I.icon} ${I.name}</td><td>${posto(I.p)}</td>${RIJ_REDOM.map((r) => `<td style="color:${RIJETKOSTI[r].color}">${s[r] ? posto(s[r]) : '·'}</td>`).join('')}</tr>`;
      })
      .join('');
    const doL = raz >= RIJETKOSTI.legendary.odRazine ? `Legendarno ili bolje je sigurno najkasnije za ${Math.max(1, JAMSTVO.legendary - this.o.bezL)} nađenih predmeta.` : `Legendarna oprema dolazi od razine ${RIJETKOSTI.legendary.odRazine}.`;
    const na = Object.fromEntries(kompletiNaPsu(this.p.equipped).map((k) => [k.komplet.id, k.broj]));
    body.innerHTML = `<div class="opVodic">
      <div class="zNote">Predmet ima razinu. Nosi ga pas koji je dorastao toj razini, a najjače stvari traže i riješene questove. Nagrade iz questova i zbirki nose se odmah. Boja kaže rijetkost, a ⚡ snaga je zbroj svega što predmet daje.</div>
      <div class="zNote">⏳ Oprema stari: kad je pas više od šest razina iznad nje, svaka iduća razina uzme joj 3% snage. Posebne sposobnosti, dragulji i rune ne slabe. U kovačnici svaki predmet možeš podići na razinu svog psa.</div>
      <div class="opRijetkosti">${kartice}</div>
      <div class="panelTitle">Tvoje šanse sada (razina ${raz})</div>
      <div class="opTabWrap"><table class="opTab"><thead><tr><th>Gdje</th><th>Predmet</th>${RIJ_REDOM.map((r) => `<th style="color:${RIJETKOSTI[r].color}">${RIJETKOSTI[r].name}</th>`).join('')}</tr></thead><tbody>${redci}</tbody></table></div>
      <div class="zNote">🍀 Sreća tvog psa: +${Math.round(luck * 100)} %. Rijetko ili bolje je sigurno najkasnije za ${Math.max(1, JAMSTVO.rare - this.o.bezR)} predmeta. ${doL}</div>
      <div class="panelTitle">Kompleti</div>
      <div class="zNote">Dijelovi kompleta su epski ili bolji. Nosi 2, 4 ili 6 dijelova istog kompleta i dobiješ dodatni bonus.</div>
      <div class="opKompleti">${Object.values(KOMPLETI).map((k) => this.kompletKartica(k, na[k.id] || 0)).join('')}</div>
    </div>`;
  }
}
