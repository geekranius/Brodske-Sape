// Radionica (J): višak i materijali (prodaj, pokloni, rastavi), recepti, ukrasi na opremi
// (dragulji, rune, runske riječi, ojačanje, začaravanje, bušenje utora) i stablo zanata.
// Ovdje je i veliko stablo vještina (K) jer dijeli isti prikaz.

import { ITEMS, TREATS, RARITY, EQUIP_SLOTS, COLLECTIONS, DOG_BY_ID } from './content.js';
import {
  MATERIALS, GEMS, GEM_TIERS, RUNES, RUNEWORDS, AFFIXES, RECIPES, RECIPE_CATS, CLOTHES,
  parseGem, gemKey, gemName, socketCount, displayName, runewordOf, itemExtraFx, salvageYield, salvagePreview,
  sellPrice, zanatLevel, ZANAT_LEVELS, upgradeCost, upgradeMax, SOCKET_COST, SOCKET_RULES, ENCHANT_COST, REMOVE_COST,
  fuseCost, fuseNeed, CRAFT_TREE, CRAFT_BRANCHES, craftCanAllocate, craftFx, craftPoints, digExtras, BASE_SOCKETS,
} from './zanat.js';
import { TREE, BRANCHES, DOG_HOME, startNode, canAllocate, canRemove, treeFx, treeSummary, TREE_RULES } from './stablo.js';
import { fxLines, fxAttrs, sumFx, PCT_STATS } from './fx.js';
import { TreeView } from './stablopanel.js';
import { cistiStavku, neMozeSeDati } from './razmjena-podaci.js';
import { opremaFx, smijeNositi, ucinakRazine, oslabi } from './oprema-logika.js';
import { itemBonusLines } from './ui.js';
import { traziPotvrdu } from './upisano.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const KIND_NAMES = { item: 'oprema', treat: 'poslastica', piece: 'dio zbirke', mat: 'materijal', gem: 'dragulj', rune: 'runa' };
const PIECES = {};
for (const c of COLLECTIONS) for (const it of c.items) PIECES[`${c.id}:${it.id}`] = { ...it, col: c };

export function runeHtml(id, extra = '') {
  return `<span class="runa ${extra}" title="Runa ${esc(id)} (${esc(RUNES[id]?.name || '')})">${esc(id)}</span>`;
}
export function gemHtml(key, extra = '') {
  const g = parseGem(key);
  if (!g) return '';
  return `<span class="gem t${g.t} ${extra}" style="--g:${g.gem.color}" title="${esc(gemName(key))}"></span>`;
}

export class Radionica {
  constructor(game) {
    this.g = game;
    this.tab = 'stvari';
    this.sel = null; // odabrana stvar u tabu „Stvari”: { kind, id }
    this.selItem = null; // odabrani predmet u tabu „Ukrasi”
    this.selSocket = null;
    this.confirm = null;
    this.giftTo = null; // kome se poklanja: izbor ostaje i kad se prozor nacrta iznova
    this.izbor = {}; // odabrani dragulj ili runa po receptu
    this.pendingGifts = new Map();
    this.normalize();
    this.modal = document.getElementById('zanatModal');
    this.body = document.getElementById('zanatBody');
    this.tabsEl = document.getElementById('zanatTabs');
    this.lvlEl = document.getElementById('zanatLvl');
    this.tabsEl?.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tab]')?.dataset.tab;
      if (t) {
        this.tab = t;
        this.confirm = null;
        this.render();
      }
    });
    document.getElementById('zanatOpenInv')?.addEventListener('click', () => this.open('stvari'));
  }

  get p() {
    return this.g.progress;
  }

  normalize() {
    const p = this.p;
    const inv = p.inventory;
    for (const k of ['spare', 'pieces', 'mats', 'gems', 'runes']) inv[k] = inv[k] && typeof inv[k] === 'object' ? inv[k] : {};
    p.itemMods = p.itemMods && typeof p.itemMods === 'object' ? p.itemMods : {};
    p.tree = p.tree && Array.isArray(p.tree.n) ? p.tree : { n: [] };
    p.zanat = p.zanat && typeof p.zanat === 'object' ? p.zanat : {};
    p.zanat.xp = p.zanat.xp || 0;
    p.zanat.n = Array.isArray(p.zanat.n) ? p.zanat.n : [];
    // čvorovi kojih više nema ili tuđa duša psa → bod natrag
    const keep = [];
    let refund = 0;
    const start = startNode(this.g.dogId);
    for (const id of p.tree.n) {
      const n = TREE.nodes[id];
      if (!n || id === start || keep.includes(id) || (n.kind === 'soul' && n.dog !== (DOG_HOME[this.g.dogId] ? this.g.dogId : 'moj'))) refund++;
      else keep.push(id);
    }
    p.tree.n = keep;
    if (refund) p.skillPoints = (p.skillPoints || 0) + refund;
    // stablo vještina v1.11: stari skillovi se vraćaju kao bodovi
    const old = p.skills || {};
    const oldSpent = Object.values(old).reduce((a, b) => a + (Number(b) || 0), 0);
    if (oldSpent > 0) {
      p.skillPoints = (p.skillPoints || 0) + oldSpent;
      p.skills = {};
      p.flags = p.flags || {};
      p.flags.treeRefund = oldSpent;
    }
  }

  // ---------------------------------------------------------------- statsi za game.getStats
  get craft() {
    return craftFx(this.p.zanat.n);
  }

  // [{ src, fx }] za lik psa
  statSources(equipped = this.p.equipped || {}) {
    const out = [];
    for (const fx of treeFx(this.p.tree.n, this.g.dogId)) out.push({ src: 'stablo', fx });
    const ucinak = (id) => ucinakRazine(id, this.p.itemMods[id], this.g.levelInfo.level);
    for (const fx of opremaFx(equipped, ucinak)) out.push({ src: 'oprema', fx });
    const craft = this.craft;
    for (const id of Object.values(equipped)) {
      const m = this.p.itemMods[id];
      if (!m) continue;
      // ojačanje pojačava sam predmet, pa stari s njim; dragulji, rune i začaravanje ne stare
      if (m.u) for (const fx of itemExtraFx(id, { u: m.u }, craft)) out.push({ src: 'ukrasi', fx: oslabi(fx, ucinak(id)) });
      for (const fx of itemExtraFx(id, { ...m, u: 0 }, craft)) out.push({ src: 'ukrasi', fx });
    }
    const cs = {};
    for (const k of PCT_STATS) if (craft[k]) cs[k] = craft[k];
    if (Object.keys(cs).length) out.push({ src: 'zanat', fx: cs });
    return out;
  }

  attrBonus(id, equipped) {
    let n = 0;
    for (const { fx } of this.statSources(equipped)) n += fxAttrs(fx)[id] || 0;
    return n;
  }

  // ---------------------------------------------------------------- spremište
  count(kind, id) {
    const inv = this.p.inventory;
    if (kind === 'item') {
      const owned = inv.equipment.includes(id) && !Object.values(this.p.equipped).includes(id) ? 1 : 0;
      return (inv.spare[id] || 0) + owned;
    }
    const map = { treat: inv.treats, piece: inv.pieces, mat: inv.mats, gem: inv.gems, rune: inv.runes }[kind];
    return map?.[id] || 0;
  }

  bucket(kind) {
    const inv = this.p.inventory;
    return { treat: inv.treats, piece: inv.pieces, mat: inv.mats, gem: inv.gems, rune: inv.runes, spare: inv.spare }[kind];
  }

  put(kind, id, n = 1) {
    if (n <= 0) return;
    const inv = this.p.inventory;
    if (kind === 'item') {
      if (!ITEMS[id]) return;
      if (!inv.equipment.includes(id)) {
        inv.equipment.push(id);
        n -= 1;
      }
      if (n > 0) inv.spare[id] = (inv.spare[id] || 0) + n;
      return;
    }
    const b = this.bucket(kind);
    if (b) b[id] = (b[id] || 0) + n;
  }

  // uzmi n komada; vrati koliko je stvarno uzeto
  take(kind, id, n = 1) {
    const inv = this.p.inventory;
    let got = 0;
    if (kind === 'item') {
      if (this.g.oprema?.zakljucan(id)) {
        this.fail('Predmet je zaključan. Otključaj ga u torbi (I).');
        return 0;
      }
      while (got < n && (inv.spare[id] || 0) > 0) {
        inv.spare[id] -= 1;
        got++;
      }
      if (!inv.spare[id]) delete inv.spare[id];
      if (got < n && inv.equipment.includes(id) && !Object.values(this.p.equipped).includes(id)) {
        inv.equipment = inv.equipment.filter((x) => x !== id);
        this.stripMods(id);
        got++;
      }
      return got;
    }
    const b = this.bucket(kind);
    if (!b) return 0;
    got = Math.min(n, b[id] || 0);
    b[id] = (b[id] || 0) - got;
    if (b[id] <= 0) delete b[id];
    return got;
  }

  // predmet nestaje: dragulji i rune iz njega vraćaju se u spremište
  stripMods(id) {
    const m = this.p.itemMods[id];
    if (!m) return;
    for (const v of m.s || []) {
      if (!v) continue;
      if (v.startsWith('g:')) this.put('gem', v.slice(2), 1);
      else if (v.startsWith('r:')) this.put('rune', v.slice(2), 1);
    }
    delete this.p.itemMods[id];
  }

  // nešto što pas već ima → višak (vidi game.addEquipment)
  addSpare(id) {
    const inv = this.p.inventory;
    inv.spare[id] = (inv.spare[id] || 0) + 1;
    const it = ITEMS[id];
    this.g.ui.toast({ icon: it?.icon || '🎒', title: `${it?.name || id} — već imaš`, text: 'Spremljeno kao višak: u radionici (J) ga prodaj, pokloni prijatelju ili rastavi na materijale.' });
    this.g.audio.pickup();
    this.g.saveSoon();
  }

  addPiece(colId, pieceId) {
    const key = `${colId}:${pieceId}`;
    this.put('piece', key, 1);
    const pc = PIECES[key];
    this.g.ui.toast({ icon: pc?.icon || '🧩', title: `${pc?.name || 'Dio zbirke'} (već imaš)`, text: 'Spremljeno u radionicu (J): pokloni ga prijatelju kojem fali, prodaj ili rastavi na kristal.' });
    this.g.audio.pickup();
  }

  // nalaz iz rupe uz glavni plijen
  digBonus(region) {
    const st = this.g.getStats();
    const luck = (st.flags.has('lucky') ? 2 : 1) * (1 + (st.luck || 0));
    const out = digExtras(region, this.craft, luck);
    this.giveBundle(out, '⛏️ Iz zemlje');
  }

  giveBundle(out, title) {
    const parts = [];
    for (const [m, n] of Object.entries(out.mats || {})) {
      this.put('mat', m, n);
      parts.push(`${MATERIALS[m].icon} ${MATERIALS[m].name} ×${n}`);
    }
    for (const [k, n] of Object.entries(out.gems || {})) {
      this.put('gem', k, n);
      parts.push(`💎 ${gemName(k)} ×${n}`);
    }
    for (const [k, n] of Object.entries(out.runes || {})) {
      this.put('rune', k, n);
      parts.push(`🔣 runa ${k} ×${n}`);
    }
    if (parts.length) this.g.ui.toast({ icon: '🧰', title, text: `${parts.join(', ')} → radionica (J)` });
    return parts.length;
  }

  // ---------------------------------------------------------------- zanatski XP
  addZanatXp(n) {
    const before = zanatLevel(this.p.zanat.xp).level;
    this.p.zanat.xp += Math.max(0, Math.round(n));
    const after = zanatLevel(this.p.zanat.xp).level;
    if (after > before) {
      this.g.audio.levelUp();
      this.g.ui.toast({ icon: '🔨', title: `Zanat razina ${after}!`, text: 'Novi bod u stablu zanata i novi recepti u radionici (J).', kind: 'ach' });
    }
  }

  // ---------------------------------------------------------------- radnje
  pay(need) {
    const craft = this.craft;
    const bones = Math.round((need.bones || 0) * (1 - (craft.craftBonesCheap || 0)));
    for (const [m, n] of Object.entries(need.mats || {})) if (this.count('mat', m) < n) return { ok: false, why: `Fali ${MATERIALS[m].icon} ${MATERIALS[m].name} (${this.count('mat', m)}/${n})` };
    if ((this.p.bones || 0) < bones) return { ok: false, why: `Treba ${bones} 🦴` };
    for (const [m, n] of Object.entries(need.mats || {})) this.take('mat', m, n);
    this.p.bones -= bones;
    return { ok: true };
  }

  canPay(need) {
    const bones = Math.round((need.bones || 0) * (1 - (this.craft.craftBonesCheap || 0)));
    return Object.entries(need.mats || {}).every(([m, n]) => this.count('mat', m) >= n) && (this.p.bones || 0) >= bones;
  }

  needHtml(need) {
    const bones = Math.round((need.bones || 0) * (1 - (this.craft.craftBonesCheap || 0)));
    const parts = Object.entries(need.mats || {}).map(([m, n]) => {
      const have = this.count('mat', m);
      return `<span class="need ${have >= n ? 'ok' : 'no'}" title="${esc(MATERIALS[m].name)}">${MATERIALS[m].icon} ${have}/${n}</span>`;
    });
    if (bones) parts.push(`<span class="need ${(this.p.bones || 0) >= bones ? 'ok' : 'no'}">🦴 ${bones}</span>`);
    return parts.join('');
  }

  fail(why) {
    this.g.audio.error();
    this.g.ui.toast({ icon: '🔨', title: 'Ne može još', text: why });
  }

  done(save = true) {
    this.g.updateHud(true);
    if (save) this.g.saveSoon();
    this.render();
  }

  sell(kind, id, n = 1) {
    const got = this.take(kind, id, n);
    if (!got) return;
    const each = sellPrice(kind, id, this.craft);
    this.p.bones = (this.p.bones || 0) + each * got;
    this.g.audio.pickup();
    this.g.ui.toast({ icon: '🦴', title: `Prodano ×${got}`, text: `+${each * got} kostiju` });
    if (!this.count(kind, id)) this.sel = null;
    this.done();
  }

  salvage(kind, id, n = 1) {
    if (kind === 'mat') return;
    let total = { mats: {}, gems: {}, runes: {} };
    let got = 0;
    for (let i = 0; i < n; i++) {
      if (!this.take(kind, id, 1)) break;
      got++;
      const y = salvageYield(kind, id, this.craft);
      for (const k of ['mats', 'gems', 'runes']) for (const [a, b] of Object.entries(y[k])) total[k][a] = (total[k][a] || 0) + b;
    }
    if (!got) return;
    this.g.audio.dig?.();
    this.giveBundle(total, `Rastavljeno ×${got}`);
    this.addZanatXp(3 * got);
    if (!this.count(kind, id)) this.sel = null;
    this.done();
  }

  // ---------------------------------------------------------------- davanje drugom igraču
  // Stavka { k, id, n, m? } izlazi iz torbe (null ako je nema dovoljno). Isto koristi razmjena.js.
  izvadi(s) {
    if (s.k === 'item') {
      const x = this.g.oprema.uzmi(s.id); // cijeli predmet, s draguljima i runama u njemu
      if (!x) return null;
      const st = cistiStavku({ k: 'item', n: 1, ...x });
      // predmet se u međuvremenu promijenio (izvađen dragulj, novo ojačanje): to nije ono što je ponuđeno
      if (JSON.stringify(st) !== JSON.stringify(cistiStavku(s))) {
        this.g.oprema.primi(x);
        return null;
      }
      return st;
    }
    if (this.count(s.k, s.id) < s.n) return null;
    this.take(s.k, s.id, s.n);
    return s;
  }

  // Stavka kakva bi stvarno otišla: ako ima višak, ide običan komad, a ukrašeni ostaje.
  zaDati(kind, id, n = 1) {
    const m = kind === 'item' && !(this.p.inventory.spare[id] > 0) ? this.p.itemMods[id] : null;
    return cistiStavku({ k: kind, id, n, ...(m ? { m } : {}) });
  }

  // ime s ojačanjem i dodatkom te popis onoga što je u utorima
  imeStavke(s) {
    return s.k === 'item' ? displayName(s.id, s.m) : this.label(s.k, s.id);
  }
  utoriStavke(s) {
    return (s.m?.s || []).filter(Boolean).map((v) => (v[0] === 'g' ? `💎 ${gemName(v.slice(2))}` : `🔣 Runa ${v.slice(2)}`)).join(', ');
  }

  // Primljena ili vraćena stavka ide u torbu. Vrati napomenu za poruku igraču.
  primi(s) {
    if (s.k === 'item') {
      this.g.oprema.primi({ id: s.id, m: s.m || {} });
      return '';
    }
    if (s.k !== 'piece') {
      this.put(s.k, s.id, s.n);
      return '';
    }
    // dio zbirke koji fali ide ravno u zbirku
    const [colId, pid] = s.id.split(':');
    const col = COLLECTIONS.find((c) => c.id === colId);
    if (!col || !col.items.some((i) => i.id === pid)) return '';
    const have = new Set(this.p.collections?.[colId] || []);
    let left = s.n;
    let text = '';
    if (!have.has(pid)) {
      have.add(pid);
      this.p.collections = this.p.collections || {};
      this.p.collections[colId] = [...have];
      left -= 1;
      text = ' — dodano u zbirku!';
      if (have.size >= col.items.length) this.g.explore?.completeCollection(col);
    }
    if (left > 0) this.put('piece', s.id, left);
    return text;
  }

  // predmet se smije primiti i kad je prejak za psa, ali tada piše što mu fali da ga nosi
  zastoNeNosi(id) {
    const x = smijeNositi(id, this.p);
    return x.ok ? '' : `Tvoj pas ovo još ne može nositi: ${x.razlozi.join(', ')}`;
  }

  // zašto se stvar ne može dati (ili null)
  zastoNeDati(kind, id) {
    return neMozeSeDati(kind, id, kind === 'item' ? { m: this.p.itemMods[id] } : null) || (kind === 'item' && this.g.oprema?.zakljucan?.(id) ? 'Predmet je zaključan. Otključaj ga u torbi.' : null);
  }

  async gift(kind, id, n, to) {
    const why = this.zastoNeDati(kind, id);
    if (why) return this.fail(why);
    const r = this.g.remotes.get(to);
    if (!r) return this.fail('Taj igrač više nije u igri.');
    const s = this.zaDati(kind, id, n);
    const st = s && this.izvadi(s);
    if (!st) return;
    if (!this.count(kind, id)) this.sel = null;
    this.done(false);
    const nonce = Math.random().toString(36).slice(2, 10);
    // prvo spremi da je stvar otišla, pa je tek onda pošalji: zatvorena kartica je ne može udvostručiti
    if (!(await this.g.spremiOdmah())) {
      this.primi(st);
      this.fail('Napredak se sada ne može spremiti, pa poklon nije poslan. Provjeri internet.');
      return this.done();
    }
    this.pendingGifts.set(nonce, { st, name: r.name, t: Date.now() });
    this.g.net.send({ t: 'gift', to, kind, id: st.id, n: st.n, ...(st.m ? { m: st.m } : {}), nonce });
    // bez odgovora u 8 s (npr. igra bez hosta) → vrati
    setTimeout(() => this.vratiPoklon(nonce, 'Poklon nije stigao, vraćen je u torbu.'), 8000);
  }

  vratiPoklon(nonce, why) {
    const pg = this.pendingGifts.get(nonce);
    if (!pg) return;
    this.pendingGifts.delete(nonce);
    this.primi(pg.st);
    this.fail(why);
    this.done();
  }

  onGiftOk(m) {
    const pg = this.pendingGifts.get(m.nonce);
    if (!pg) return;
    this.pendingGifts.delete(m.nonce);
    this.g.audio.success();
    this.g.ui.toast({ icon: '🎁', title: `Poklonjeno: ${m.name}`, text: `${this.imeStavke(pg.st)} ×${pg.st.n}` });
    if (this.craft.giftXp) {
      this.g.addXp(15);
      this.addZanatXp(5);
    }
    this.g.progress.stats.gifts = (this.g.progress.stats.gifts || 0) + 1;
    this.g.unlock('darezljiv');
    this.g.saveSoon();
  }

  onGiftFail(m) {
    this.vratiPoklon(m.nonce, m.zabranjeno ? 'Ovo se ne može pokloniti, vraćeno je u torbu.' : 'Igrač je otišao, poklon je vraćen u torbu.');
  }

  onGift(m) {
    if (m.gid) {
      this.g.net.send({ t: 'gift_imam', gid: m.gid });
      this.primljeniDarovi ??= new Set();
      if (this.primljeniDarovi.has(m.gid)) return; // server ga je nakon pukle veze poslao još jednom
      this.primljeniDarovi.add(m.gid);
    }
    const s = cistiStavku({ k: m.kind, id: m.id, n: m.n ?? 1, m: m.m });
    if (!s || s.k === 'kosti' || s.k === 'res') return; // to ide samo razmjenom
    const text = `${this.imeStavke(s)} ×${s.n}${this.primi(s)}`;
    this.g.audio.success();
    this.g.ui.toast({ icon: '🎁', title: `${m.name || 'Prijatelj'} ti je poklonio/la`, text, kind: 'quest' });
    this.g.saveSoon();
    if (this.isOpen()) this.render();
  }

  label(kind, id) {
    if (kind === 'item') return ITEMS[id]?.name || id;
    if (kind === 'treat') return TREATS[id]?.name || id;
    if (kind === 'mat') return MATERIALS[id]?.name || id;
    if (kind === 'gem') return gemName(id);
    if (kind === 'rune') return `Runa ${id}`;
    if (kind === 'piece') return PIECES[id]?.name || id;
    return id;
  }

  icon(kind, id) {
    if (kind === 'item') return esc(ITEMS[id]?.icon || '🎒');
    if (kind === 'treat') return esc(TREATS[id]?.icon || '🍪');
    if (kind === 'mat') return esc(MATERIALS[id]?.icon || '📦');
    if (kind === 'gem') return gemHtml(id, 'big');
    if (kind === 'rune') return runeHtml(id, 'big');
    if (kind === 'piece') return esc(PIECES[id]?.icon || '🧩');
    return '❔';
  }

  rarityOf(kind, id) {
    if (kind === 'item') return ITEMS[id]?.rarity || 'common';
    if (kind === 'mat') return MATERIALS[id]?.rarity || 'common';
    if (kind === 'gem') return ['common', 'rare', 'epic', 'legendary'][(parseGem(id)?.t || 1) - 1];
    if (kind === 'rune') return 'epic';
    if (kind === 'piece') return 'rare';
    return 'common';
  }

  // recepti
  recipeState(r) {
    const lv = zanatLevel(this.p.zanat.xp).level;
    if (r.lvl > lv) return { ok: false, lock: `Zanat razina ${r.lvl}` };
    if (r.node && !this.p.zanat.n.includes(r.node)) return { ok: false, lock: `Stablo zanata: ${CRAFT_TREE.nodes[r.node]?.name}` };
    return { ok: this.canPay(r.need) };
  }

  craftRecipe(rid, choice) {
    const r = RECIPES.find((x) => x.id === rid);
    if (!r) return;
    const st = this.recipeState(r);
    if (st.lock) return this.fail(`Treba ${st.lock}.`);
    const paid = this.pay(r.need);
    if (!paid.ok) return this.fail(paid.why);
    const gv = r.gives;
    let text = '';
    if (gv.treat) {
      let n = gv.n || 1;
      if (Math.random() < (this.craft.craftDouble || 0)) {
        n *= 2;
        text = ' Dvostruka tura!';
      }
      this.put('treat', gv.treat, n);
      text = `${TREATS[gv.treat].icon} ${TREATS[gv.treat].name} ×${n}.${text}`;
    } else if (gv.mat) {
      this.put('mat', gv.mat, gv.n || 1);
      text = `${MATERIALS[gv.mat].icon} ${MATERIALS[gv.mat].name} ×${gv.n || 1}`;
    } else if (gv.gem) {
      const type = GEMS[choice] ? choice : Object.keys(GEMS)[0];
      const k = gemKey(type, 1);
      this.put('gem', k, gv.n || 1);
      text = gemName(k);
    } else if (gv.rune) {
      const id = RUNES[choice] ? choice : 'A';
      this.put('rune', id, gv.n || 1);
      text = `Runa ${id} (${RUNES[id].name})`;
    } else if (gv.item) {
      const had = this.g.progress.inventory.equipment.includes(gv.item);
      this.put('item', gv.item, 1);
      text = `${ITEMS[gv.item].icon} ${ITEMS[gv.item].name}${had ? ' (višak)' : ' — u torbi (I)'}`;
    }
    this.p.stats.crafted = (this.p.stats.crafted || 0) + 1;
    this.addZanatXp(r.xp || 10);
    this.g.audio.success();
    this.g.effects?.burst?.(this.g.pos.clone().setY(this.g.pos.y + 1.2), 0xffce7a, 16, 3);
    this.g.ui.toast({ icon: '🔨', title: 'Izrađeno!', text, kind: 'quest' });
    this.g.unlock?.('majstor');
    this.done();
  }

  mods(id) {
    const m = (this.p.itemMods[id] = this.p.itemMods[id] || {});
    m.s = Array.isArray(m.s) ? m.s : [];
    return m;
  }

  upgrade(id) {
    const m = this.mods(id);
    const u = m.u || 0;
    if (u >= upgradeMax(this.craft)) return this.fail('Predmet je već najjače ojačan.');
    const paid = this.pay(upgradeCost(u, this.craft));
    if (!paid.ok) return this.fail(paid.why);
    m.u = u + 1;
    this.addZanatXp(15 * (u + 1));
    this.g.audio.success();
    this.g.ui.toast({ icon: '🔨', title: `${ITEMS[id].name} +${m.u}`, text: ITEMS[id].attrs && [3, 5, 7].includes(m.u) ? 'Osobine predmeta su još +1!' : 'Postoci predmeta su jači.' });
    this.done();
  }

  punch(id) {
    const m = this.mods(id);
    const max = SOCKET_RULES.maxExtra + (this.craft.socketMax || 0);
    if ((m.x || 0) >= max || socketCount(id, m, this.craft) >= SOCKET_RULES.maxTotal) return this.fail('Više utora ne stane.');
    const paid = this.pay(SOCKET_COST);
    if (!paid.ok) return this.fail(paid.why);
    m.x = (m.x || 0) + 1;
    this.addZanatXp(20);
    this.g.audio.success();
    this.g.ui.toast({ icon: '🕳️', title: 'Novi utor!', text: `${ITEMS[id].name} sada ima ${socketCount(id, m, this.craft)} utora.` });
    this.done();
  }

  enchant(id) {
    const m = this.mods(id);
    const paid = this.pay(ENCHANT_COST);
    if (!paid.ok) return this.fail(paid.why);
    const keys = Object.keys(AFFIXES).filter((k) => k !== m.a);
    m.a = keys[Math.floor(Math.random() * keys.length)];
    this.addZanatXp(12);
    this.g.audio.success();
    this.g.ui.toast({ icon: '✨', title: displayName(id, m), text: fxLines(AFFIXES[m.a].fx).join(', ') });
    this.done();
  }

  insert(id, idx, key) {
    const m = this.mods(id);
    if (idx >= socketCount(id, m, this.craft) || m.s[idx]) return;
    const [kind, v] = key.split(':');
    if (!this.take(kind === 'g' ? 'gem' : 'rune', v, 1)) return;
    m.s[idx] = key;
    this.selSocket = null;
    const rw = runewordOf(id, m, this.craft);
    this.g.audio.success();
    if (rw) this.g.ui.toast({ icon: '🔣', title: `Runska riječ „${rw.name}”!`, text: fxLines(rw.fx).join(', '), kind: 'ach' });
    this.done();
  }

  remove(id, idx) {
    const m = this.mods(id);
    const v = m.s[idx];
    if (!v) return;
    const cost = this.craft.freeRemove ? 0 : REMOVE_COST;
    if ((this.p.bones || 0) < cost) return this.fail(`Vađenje košta ${cost} 🦴.`);
    this.p.bones -= cost;
    m.s[idx] = null;
    if (v.startsWith('g:')) this.put('gem', v.slice(2), 1);
    else this.put('rune', v.slice(2), 1);
    this.g.audio.ui();
    this.done();
  }

  fuse(key) {
    const g = parseGem(key);
    if (!g || g.t >= 4) return;
    const need = fuseNeed(this.craft);
    if (this.count('gem', key) < need) return this.fail(`Treba ${need} ista dragulja.`);
    const paid = this.pay(fuseCost(g.t));
    if (!paid.ok) return this.fail(paid.why);
    this.take('gem', key, need);
    const nk = gemKey(g.type, g.t + 1);
    this.put('gem', nk, 1);
    this.addZanatXp(12 * g.t);
    this.g.audio.success();
    this.g.ui.toast({ icon: '💎', title: `Spojeno: ${gemName(nk)}`, text: `${need} × ${gemName(key)} → 1 × ${gemName(nk)}` });
    this.sel = { kind: 'gem', id: this.count('gem', key) ? key : nk };
    this.done();
  }

  // ---------------------------------------------------------------- stablo vještina (K)
  treeState(id) {
    const own = this.p.tree.n;
    if (id === startNode(this.g.dogId) || own.includes(id)) return 'on';
    const n = TREE.nodes[id];
    if (n.kind === 'soul' && n.dog !== (DOG_HOME[this.g.dogId] ? this.g.dogId : 'moj')) return 'other';
    if (canAllocate(own, id, this.g.dogId)) return (this.p.skillPoints || 0) > 0 ? 'avail' : 'reach';
    return 'locked';
  }

  treeAlloc(id) {
    if ((this.p.skillPoints || 0) <= 0) return this.fail('Nemaš slobodnih bodova. Dobivaš ih novom razinom, questovima i prvim treninzima kod Borisa.');
    if (!canAllocate(this.p.tree.n, id, this.g.dogId)) return;
    this.p.tree.n.push(id);
    this.p.skillPoints -= 1;
    const n = TREE.nodes[id];
    this.g.audio.levelUp();
    if (n.kind !== 'small') this.g.ui.toast({ icon: n.icon || '🌟', title: n.name, text: fxLines(n.fx).join(', ') });
    this.afterTree();
  }

  treeRemove(id) {
    if (!canRemove(this.p.tree.n, id, this.g.dogId)) return;
    const cost = this.treeRemoveCost();
    if ((this.p.bones || 0) < cost) return this.fail(`Vraćanje boda košta ${cost} 🦴.`);
    this.p.bones -= cost;
    this.p.tree.n = this.p.tree.n.filter((x) => x !== id);
    this.p.skillPoints = (this.p.skillPoints || 0) + 1;
    this.g.audio.ui();
    this.afterTree();
  }

  treeRemoveCost() {
    return 20;
  }

  treeReset() {
    const n = this.p.tree.n.length;
    if (!n) return;
    const free = !this.p.flags.treeRespecUsed;
    const cost = free ? 0 : TREE_RULES.respecCost;
    if ((this.p.bones || 0) < cost) return this.fail(`Novo stablo košta ${cost} 🦴.`);
    this.p.bones -= cost;
    this.p.flags.treeRespecUsed = true;
    this.p.tree.n = [];
    this.p.skillPoints = (this.p.skillPoints || 0) + n;
    this.g.ui.toast({ icon: '🌳', title: 'Stablo je resetirano', text: `${n} bodova je vraćeno${free ? ' (prvi put besplatno)' : ` za ${cost} 🦴`}.` });
    this.afterTree();
  }

  afterTree() {
    this.g.updateHud(true);
    this.g.saveSoon();
    this.renderTreeHead();
    this.treeView?.refresh();
  }

  openSkillTree(force = false) {
    const modal = document.getElementById('skillsModal');
    if (!force && !modal.classList.contains('hidden')) {
      this.g.ui.closeModal('skillsModal');
      return;
    }
    this.g.ui.closeAllModals();
    this.g.ui.showModal('skillsModal');
    const box = document.getElementById('skillTree');
    const colors = Object.fromEntries(BRANCHES.map((b) => [b.id, b.color]));
    const labels = BRANCHES.map((b, i) => {
      const a = ((-90 + i * 60) * Math.PI) / 180;
      return { x: Math.round(Math.cos(a) * 735), y: Math.round(Math.sin(a) * 735) + 8, text: `${b.icon} ${b.name}`, color: b.color };
    });
    this.treeView = new TreeView(box, {
      tree: TREE,
      colors,
      labels,
      home: startNode(this.g.dogId),
      state: (id) => this.treeState(id),
      onAlloc: (id) => this.treeAlloc(id),
      onRemove: (id) => this.treeRemove(id),
      canRemove: (id) => this.p.tree.n.includes(id) && canRemove(this.p.tree.n, id, this.g.dogId),
      removeCost: () => `${this.treeRemoveCost()} 🦴`,
      prijedlozi: {
        naslov: (ima) => (ima ? 'Odaberi što pas uči' : 'Sljedeći bod možeš uložiti ovdje'),
        ikona: (n) => BRANCHES.find((b) => b.id === n.branch)?.icon || '⭐',
      },
      extraInfo: (n, s) => {
        if (s === 'other') return `<div class="tvNote">Samo za psa ${esc(DOG_BY_ID[n.dog]?.name || n.dog)}.</div>`;
        if (s === 'locked') return '<div class="tvNote">Prvo uzmi susjedni čvor (spojen linijom).</div>';
        if (s === 'reach') return '<div class="tvNote">Nemaš slobodnih bodova.</div>';
        if (n.kind === 'keystone') return '<div class="tvNote">Ključna vještina: jako pomaže, ali nešto i uzima. Razmisli!</div>';
        return '';
      },
    });
    this.renderTreeHead();
    if (this.p.flags.treeRefund) {
      this.g.ui.toast({ icon: '🌳', title: 'Novo, veliko stablo vještina!', text: `Bodovi iz starog stabla (${this.p.flags.treeRefund}) su ti vraćeni. Rasporedi ih ponovno.`, kind: 'quest' });
      delete this.p.flags.treeRefund;
      this.g.saveSoon();
    }
    setTimeout(() => this.treeView?.svg?.focus({ preventScroll: true }), 50);
  }

  renderTreeHead() {
    const pts = document.getElementById('skillPoints');
    if (pts) pts.textContent = this.p.skillPoints || 0;
    const sum = document.getElementById('treeSum');
    if (!sum) return;
    const lines = fxLines(treeSummary(this.p.tree.n, this.g.dogId));
    const free = !this.p.flags.treeRespecUsed;
    sum.innerHTML = `<div class="treeSumHead"><b>Uloženo: ${this.p.tree.n.length}</b>
      <button type="button" class="ghostBtn treeReset" ${this.p.tree.n.length ? '' : 'disabled'}>↺ Novo stablo ${free ? '(prvi put besplatno)' : `(${TREE_RULES.respecCost} 🦴)`}</button></div>
      <div class="treeSumList">${lines.map((l) => `<span>${esc(l)}</span>`).join('') || '<span>Još ništa. Uloži prvi bod pokraj svog početka.</span>'}</div>`;
    const novo = sum.querySelector('.treeReset');
    if (novo) traziPotvrdu(novo, 'Sigurno? Svi čvorovi se brišu, bodovi se vraćaju', () => this.treeReset());
  }

  // ---------------------------------------------------------------- stablo zanata
  craftState(id) {
    if (id === 'stol' || this.p.zanat.n.includes(id)) return 'on';
    if (craftCanAllocate(this.p.zanat.n, id)) return craftPoints(this.p.zanat.xp, this.p.zanat.n) > 0 ? 'avail' : 'reach';
    return 'locked';
  }

  craftAlloc(id) {
    if (craftPoints(this.p.zanat.xp, this.p.zanat.n) <= 0) return this.fail('Nemaš bodova zanata. Izrađuj stvari i dobit ćeš novu razinu zanata.');
    if (!craftCanAllocate(this.p.zanat.n, id)) return;
    this.p.zanat.n.push(id);
    this.g.audio.levelUp();
    this.g.saveSoon();
    this.renderHead();
    this.craftView?.refresh();
    this.renderCraftSide();
  }

  craftReset() {
    const n = this.p.zanat.n.length;
    if (!n) return;
    const cost = this.p.flags.craftRespecUsed ? 100 : 0;
    if ((this.p.bones || 0) < cost) return this.fail(`Novo stablo zanata košta ${cost} 🦴.`);
    this.p.bones -= cost;
    this.p.flags.craftRespecUsed = true;
    this.p.zanat.n = [];
    this.done();
  }

  // ---------------------------------------------------------------- prikaz radionice
  isOpen() {
    return this.modal && !this.modal.classList.contains('hidden');
  }

  toggle(tab) {
    if (this.isOpen() && !tab) {
      this.g.ui.closeModal('zanatModal');
      return;
    }
    this.open(tab || this.tab);
  }

  open(tab) {
    if (tab) this.tab = tab;
    this.g.ui.closeAllModals();
    this.g.ui.showModal('zanatModal');
    this.confirm = null;
    this.render();
  }

  renderHead() {
    const z = zanatLevel(this.p.zanat.xp);
    const pts = craftPoints(this.p.zanat.xp, this.p.zanat.n);
    if (this.lvlEl) this.lvlEl.innerHTML = `<span>🔨 Zanat <b>${z.level}</b></span><span class="zBar"><i style="width:${Math.round(z.pct * 100)}%"></i></span>${pts > 0 ? `<span class="zPts">bodova: ${pts}</span>` : ''}<span>🦴 <b>${this.p.bones || 0}</b></span>`;
    if (this.tabsEl) {
      const tabs = [['stvari', '🎒 Višak i materijali'], ['recepti', '📜 Recepti'], ['ukrasi', '💎 Ukrasi opreme'], ['kovacnica', '⚒️ Kovačnica'], ['rijetkosti', '📖 Rijetkosti'], ['zanat', '🌳 Stablo zanata']];
      this.tabsEl.innerHTML = tabs.map(([id, n]) => `<button type="button" class="zTab ${this.tab === id ? 'on' : ''}" data-tab="${id}">${n}${id === 'zanat' && pts > 0 ? ' •' : ''}</button>`).join('');
    }
  }

  render() {
    if (!this.isOpen()) return;
    this.renderHead();
    if (this.tab === 'stvari') this.renderStash();
    else if (this.tab === 'recepti') this.renderRecipes();
    else if (this.tab === 'ukrasi') this.renderSockets();
    else if (this.tab === 'kovacnica') this.g.oprema.crtajKovacnicu(this.body);
    else if (this.tab === 'rijetkosti') this.g.oprema.crtajVodic(this.body);
    else if (this.tab === 'zanat') this.renderCraftTree();
  }

  stashEntries() {
    const inv = this.p.inventory;
    const out = [];
    const ids = new Set([...inv.equipment, ...Object.keys(inv.spare)]);
    for (const id of ids) {
      const n = this.count('item', id);
      if (n > 0 && ITEMS[id]) out.push({ kind: 'item', id, n, spare: inv.spare[id] || 0 });
    }
    for (const [id, n] of Object.entries(inv.treats)) if (n > 0 && TREATS[id]) out.push({ kind: 'treat', id, n });
    for (const [id, n] of Object.entries(inv.pieces)) if (n > 0) out.push({ kind: 'piece', id, n });
    for (const id of Object.keys(MATERIALS)) if (inv.mats[id] > 0) out.push({ kind: 'mat', id, n: inv.mats[id] });
    for (const [id, n] of Object.entries(inv.gems)) if (n > 0 && parseGem(id)) out.push({ kind: 'gem', id, n });
    for (const [id, n] of Object.entries(inv.runes)) if (n > 0 && RUNES[id]) out.push({ kind: 'rune', id, n });
    return out;
  }

  renderStash() {
    const list = this.stashEntries();
    if (this.sel && !this.count(this.sel.kind, this.sel.id)) this.sel = null;
    const groups = [['item', 'Oprema (višak i ono što pas ne nosi)'], ['treat', 'Poslastice'], ['piece', 'Dijelovi zbirki'], ['mat', 'Materijali'], ['gem', 'Dragulji'], ['rune', 'Rune']];
    const html = groups
      .map(([k, title]) => {
        const items = list.filter((e) => e.kind === k);
        if (!items.length) return '';
        return `<div class="zGroup"><div class="panelTitle">${title}</div><div class="zGrid">${items
          .map((e) => {
            const on = this.sel && this.sel.kind === e.kind && this.sel.id === e.id;
            const rar = RARITY[this.rarityOf(e.kind, e.id)];
            return `<button type="button" class="zCell ${on ? 'on' : ''}" data-k="${e.kind}" data-id="${esc(e.id)}" title="${esc(this.label(e.kind, e.id))}" style="--r:${rar.color}">
              <span class="zIcon">${this.icon(e.kind, e.id)}</span><span class="zQty">×${e.n}</span>
              <span class="zName">${esc(this.label(e.kind, e.id))}</span>${e.kind === 'item' && e.spare ? '<span class="zTag">višak</span>' : ''}</button>`;
          })
          .join('')}</div></div>`;
      })
      .join('');
    this.body.innerHTML = `<div class="zStash">
      <div class="zList">${html || '<div class="invEmpty">Još nemaš viška ni materijala. Kopaj rupe s blagom (F pa E): uz nalaz izlaze i materijali. Kad nađeš nešto što već imaš, završi ovdje.</div>'}</div>
      <div class="zSide">${this.sel ? this.detailHtml(this.sel) : '<div class="zHelp"><b>Što se ovdje radi?</b><br>Odaberi stvar lijevo pa je:<br>🦴 <b>prodaj</b> za kosti,<br>🎁 <b>pokloni</b> prijatelju u igri ili s njim 🤝 <b>razmijeni</b>,<br>⚒️ <b>rastavi</b> na materijale za recepte.<br><br>Materijale dobivaš kopanjem, rastavljanjem i poklonima. Od njih u „Receptima” radiš poslastice, dragulje, rune i novu opremu.</div>'}</div>
    </div>`;
    this.body.querySelectorAll('.zCell').forEach((b) => b.addEventListener('click', () => {
      this.sel = { kind: b.dataset.k, id: b.dataset.id };
      this.confirm = null;
      this.render();
      // na mobitelu je opis ispod popisa: pokaži ga
      if (window.innerWidth <= 760) this.body.querySelector('.zSide')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
    this.bindDetail();
  }

  // što stvar radi, jednom rečenicom (radionica i razmjena)
  opisStvari(kind, id) {
    const craft = this.craft;
    let desc = '';
    if (kind === 'item') desc = ITEMS[id].naden ? itemBonusLines(ITEMS[id]).join(', ') : ITEMS[id].desc;
    else if (kind === 'treat') desc = TREATS[id].desc;
    else if (kind === 'mat') desc = MATERIALS[id].desc;
    else if (kind === 'gem') {
      const g = parseGem(id);
      desc = `U odjeći (prsluk, kapa, cipelice): ${fxLines({ attrs: { [g.gem.attr]: g.tier.attr } })[0]}. U nakitu (ogrlica, privjesak, naočale): ${fxLines({ [g.gem.stat]: g.tier.pct * g.gem.scale * (1 + (craft.gemPower || 0)) })[0]}.`;
    } else if (kind === 'rune') desc = `Runa iz glagoljice „${RUNES[id].name}”: ${fxLines(RUNES[id].fx).join(', ')}. Složi rune u pravom redu u predmet s isto toliko utora i dobit ćeš runsku riječ.`;
    else if (kind === 'piece') {
      const pc = PIECES[id];
      const have = (this.p.collections?.[pc?.col.id] || []).includes(pc?.id);
      desc = `Iz zbirke „${pc?.col.name}”. ${have ? 'Ti ga već imaš u zbirci — prijatelju kojem fali poklon ide ravno u zbirku!' : ''}`;
    }
    return desc;
  }

  detailHtml(sel) {
    const { kind, id } = sel;
    const n = this.count(kind, id);
    const craft = this.craft;
    const price = sellPrice(kind, id, craft);
    const rar = RARITY[this.rarityOf(kind, id)];
    const desc = this.opisStvari(kind, id);
    const players = this.g.drugiIgraci();
    if (!players.some((r) => r.id === this.giftTo)) {
      if (this.confirm?.startsWith('gift:')) this.confirm = null; // onaj kome je bilo namijenjeno je otišao
      this.giftTo = players[0]?.id ?? null;
    }
    const zasto = this.zastoNeDati(kind, id);
    const giftSel = zasto
      ? `<div class="zNote">🔒 ${esc(zasto)}</div>`
      : players.length
      ? `<select class="zGiftTo">${players.map((r) => `<option value="${esc(r.id)}" ${r.id === this.giftTo ? 'selected' : ''}>${esc(r.name)} · ${esc(DOG_BY_ID[r.dogId]?.name || r.dogId)}</option>`).join('')}</select>`
      : '<div class="zNote">Nema drugih igrača u igri. Pozovi prijatelja (kod sobe) pa mu pokloni.</div>';
    const last = kind === 'item' && !(this.p.inventory.spare[id] > 0);
    const isConfirm = (a) => this.confirm === `${a}:${kind}:${id}`;
    const btn = (a, label) => (last && !isConfirm(a) ? `<button type="button" class="zAct" data-a="${a}" data-confirm="1">${label}</button>` : `<button type="button" class="zAct" data-a="${a}">${isConfirm(a) ? `Sigurno? ${label}` : label}</button>`);
    let fuse = '';
    if (kind === 'gem') {
      const g = parseGem(id);
      const need = fuseNeed(craft);
      if (g.t < 4) fuse = `<div class="zFuse"><button type="button" class="zAct" data-a="fuse" ${n >= need ? '' : 'disabled'}>💎 Spoji ${need} → ${esc(gemName(gemKey(g.type, g.t + 1)))}</button><div class="needs">${this.needHtml(fuseCost(g.t))}</div></div>`;
    }
    return `<div class="zDetail">
      <div class="zdHead"><span class="zIcon big">${this.icon(kind, id)}</span><div><div class="zdName" style="color:${rar.color}">${esc(this.label(kind, id))}</div>
      <div class="zdSub">${KIND_NAMES[kind]} · ${rar.name} · imaš ×${n}</div></div></div>
      <div class="zdDesc">${esc(desc)}</div>
      ${last ? '<div class="zNote">Ovo je tvoj jedini primjerak (pas ga trenutno ne nosi).</div>' : ''}
      <div class="zActs">
        ${btn('sell', `🦴 Prodaj (${price})`)}
        ${n > 1 && kind !== 'item' ? `<button type="button" class="zAct" data-a="sellAll">🦴 Prodaj sve (${price * n})</button>` : ''}
        ${kind !== 'mat' ? `${btn('salvage', '⚒️ Rastavi')}<div class="zNote small">Daje: ${esc(salvagePreview(kind, id))}</div>` : ''}
        ${kind !== 'mat' && n > 1 && kind !== 'item' ? `<button type="button" class="zAct" data-a="salvageAll">⚒️ Rastavi sve</button>` : ''}
      </div>
      ${fuse}
      <div class="zGift"><div class="panelTitle">🎁 Pokloni ili razmijeni</div>${giftSel}
        ${players.length && !zasto ? `<div class="zActs">${btn('gift', '🎁 Pokloni 1')}${n > 1 && kind !== 'item' ? '<button type="button" class="zAct" data-a="giftAll">🎁 Pokloni sve</button>' : ''}<button type="button" class="zAct" data-a="razmjena">🤝 Razmijeni</button></div>` : ''}</div>
    </div>`;
  }

  bindDetail() {
    this.body.querySelector('.zGiftTo')?.addEventListener('change', (e) => {
      this.giftTo = e.target.value;
    });
    this.body.querySelectorAll('.zAct[data-a]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.a;
      const { kind, id } = this.sel || {};
      if (!kind) return;
      if (b.dataset.confirm) {
        this.confirm = `${a}:${kind}:${id}`;
        this.render();
        return;
      }
      this.confirm = null;
      const to = this.body.querySelector('.zGiftTo')?.value;
      const n = this.count(kind, id);
      if (a === 'sell') this.sell(kind, id, 1);
      else if (a === 'sellAll') this.sell(kind, id, n);
      else if (a === 'salvage') this.salvage(kind, id, 1);
      else if (a === 'salvageAll') this.salvage(kind, id, n);
      else if (a === 'gift' && to) this.gift(kind, id, 1, to);
      else if (a === 'giftAll' && to) this.gift(kind, id, Math.min(99, n), to);
      else if (a === 'razmjena' && to) this.g.razmjena?.pozovi(to);
      else if (a === 'fuse') this.fuse(id);
    }));
  }

  renderRecipes() {
    const lv = zanatLevel(this.p.zanat.xp).level;
    const cards = RECIPE_CATS.map((c) => {
      const rs = RECIPES.filter((r) => r.cat === c.id);
      return `<div class="zGroup"><div class="panelTitle">${c.icon} ${c.name}</div><div class="zRecipes">${rs
        .map((r) => {
          const st = this.recipeState(r);
          const gv = r.gives;
          let icon = '';
          let name = '';
          let desc = '';
          let rar = 'common';
          if (gv.treat) [icon, name, desc] = [TREATS[gv.treat].icon, `${TREATS[gv.treat].name} ×${gv.n}`, TREATS[gv.treat].desc];
          else if (gv.mat) [icon, name, desc, rar] = [MATERIALS[gv.mat].icon, MATERIALS[gv.mat].name, MATERIALS[gv.mat].desc, MATERIALS[gv.mat].rarity];
          else if (gv.gem) [icon, name, desc, rar] = ['💎', 'Krhotina dragulja', 'Odaberi vrstu. Tri ista spoji u jači dragulj.', 'rare'];
          else if (gv.rune) [icon, name, desc, rar] = ['🔣', 'Runa', 'Odaberi slovo. Rune u pravom redu daju runsku riječ.', 'epic'];
          else if (gv.item) {
            const it = ITEMS[gv.item];
            [icon, name, desc, rar] = [it.icon, it.name, `${it.desc} Utora: ${BASE_SOCKETS[it.rarity || 'common']}.`, it.rarity || 'common'];
          }
          const choose = gv.gem === 'choose'
            ? `<select class="zChoose">${Object.values(GEMS).map((g) => `<option value="${g.id}" ${this.izbor[r.id] === g.id ? 'selected' : ''}>${g.name} (${esc(fxLines({ attrs: { [g.attr]: 1 } })[0].split(' ').slice(0, 2).join(' '))})</option>`).join('')}</select>`
            : gv.rune === 'choose'
              ? `<select class="zChoose">${Object.values(RUNES).map((r2) => `<option value="${r2.id}" ${this.izbor[r.id] === r2.id ? 'selected' : ''}>${r2.id} · ${r2.name} (${esc(fxLines(r2.fx)[0])})</option>`).join('')}</select>`
              : '';
          return `<div class="zRecipe ${st.lock ? 'locked' : st.ok ? 'ready' : ''}" style="--r:${RARITY[rar].color}">
            <div class="zrIcon">${esc(icon)}</div>
            <div class="zrBody"><div class="zrName">${esc(name)}</div><div class="zrDesc">${esc(desc)}</div>
              <div class="needs">${st.lock ? `<span class="need lock">🔒 ${esc(st.lock)}</span>` : this.needHtml(r.need)}</div>${st.lock ? '' : choose}</div>
            <button type="button" class="buyBtn" data-r="${r.id}" ${st.ok ? '' : 'disabled'}>Izradi</button>
          </div>`;
        })
        .join('')}</div></div>`;
    }).join('');
    this.body.innerHTML = `<div class="zRecipesWrap"><div class="zNote">Zanat razina ${lv}. Svaka izrada daje zanatski XP, nova razina daje bod za stablo zanata i otključava recepte.</div>${cards}</div>`;
    this.body.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => {
      const choice = b.closest('.zRecipe')?.querySelector('.zChoose')?.value;
      this.izbor[b.dataset.r] = choice;
      this.craftRecipe(b.dataset.r, choice);
    }));
  }

  renderSockets() {
    const inv = this.p.inventory;
    const craft = this.craft;
    const owned = inv.equipment.filter((id) => ITEMS[id]);
    if (!owned.length) {
      this.body.innerHTML = '<div class="invEmpty">Još nemaš opreme. Kupi je kod Cice ili izradi u „Receptima”.</div>';
      return;
    }
    if (!this.selItem || !owned.includes(this.selItem)) this.selItem = Object.values(this.p.equipped).find((x) => owned.includes(x)) || owned[0];
    const id = this.selItem;
    const it = ITEMS[id];
    const m = this.p.itemMods[id] || { s: [] };
    const nS = socketCount(id, m, craft);
    const rw = runewordOf(id, m, craft);
    const equippedSet = new Set(Object.values(this.p.equipped));
    const list = EQUIP_SLOTS.map((slot) => {
      const items = owned.filter((x) => ITEMS[x].slot === slot.id);
      if (!items.length) return '';
      return `<div class="zSlotGroup"><div class="zSlotName">${slot.icon} ${slot.name}</div>${items
        .map((x) => {
          const mm = this.p.itemMods[x];
          const rar = RARITY[ITEMS[x].rarity || 'common'];
          const socks = Array.from({ length: socketCount(x, mm, craft) }, (_, i) => this.socketMini(mm?.s?.[i])).join('');
          return `<button type="button" class="zItemRow ${x === id ? 'on' : ''}" data-item="${x}"><span>${ITEMS[x].icon}</span><span class="zirName" style="color:${rar.color}">${esc(displayName(x, mm))}</span>${equippedSet.has(x) ? '<span class="zTag">nosi</span>' : ''}<span class="zSocks">${socks}</span></button>`;
        })
        .join('')}</div>`;
    }).join('');
    const sockets = Array.from({ length: nS }, (_, i) => {
      const v = m.s?.[i];
      const on = this.selSocket === i;
      let inner = '<span class="sockEmpty">+</span>';
      let title = 'Prazan utor: klikni pa odaberi dragulj ili runu';
      if (v?.startsWith('g:')) {
        inner = gemHtml(v.slice(2), 'big');
        title = `${gemName(v.slice(2))} — klikni za vađenje`;
      } else if (v?.startsWith('r:')) {
        inner = runeHtml(v.slice(2), 'big');
        title = `Runa ${v.slice(2)} — klikni za vađenje`;
      }
      return `<button type="button" class="sock ${on ? 'on' : ''} ${v ? 'full' : ''}" data-sock="${i}" title="${esc(title)}">${inner}</button>`;
    }).join('');
    const extras = sumFx(itemExtraFx(id, m, craft));
    const extraLines = fxLines(extras);
    const clothes = CLOTHES.includes(it.slot);
    let picker = '';
    if (this.selSocket != null && this.selSocket < nS) {
      const v = m.s?.[this.selSocket];
      if (v) {
        const cost = craft.freeRemove ? 0 : REMOVE_COST;
        picker = `<div class="zPicker"><button type="button" class="zAct" data-a="remove">↩ Izvadi (${cost ? `${cost} 🦴` : 'besplatno'})</button></div>`;
      } else {
        const gems = Object.entries(inv.gems).filter(([k, n]) => n > 0 && parseGem(k));
        const runes = Object.entries(inv.runes).filter(([k, n]) => n > 0 && RUNES[k]);
        picker = `<div class="zPicker"><div class="panelTitle">Stavi u utor ${this.selSocket + 1}</div>${gems.length || runes.length ? '' : '<div class="zNote">Nemaš dragulja ni runa. Nađi ih kopanjem ili ih izradi u „Receptima”.</div>'}
          <div class="zPick">${gems
            .map(([k, n]) => {
              const g = parseGem(k);
              const fx = clothes || craft.gemsBoth ? { attrs: { [g.gem.attr]: g.tier.attr } } : {};
              if (!clothes || craft.gemsBoth) fx[g.gem.stat] = g.tier.pct * g.gem.scale * (1 + (craft.gemPower || 0));
              return `<button type="button" class="zPickBtn" data-put="g:${k}">${gemHtml(k)} ${esc(gemName(k))} ×${n}<small>${esc(fxLines(fx).join(', '))}</small></button>`;
            })
            .join('')}${runes.map(([k, n]) => `<button type="button" class="zPickBtn" data-put="r:${k}">${runeHtml(k)} Runa ${k} (${RUNES[k].name}) ×${n}<small>${esc(fxLines(RUNES[k].fx).join(', '))}</small></button>`).join('')}</div></div>`;
      }
    }
    const u = m.u || 0;
    const uMax = upgradeMax(craft);
    const canPunch = (m.x || 0) < SOCKET_RULES.maxExtra + (craft.socketMax || 0) && nS < SOCKET_RULES.maxTotal;
    const words = RUNEWORDS.map((w) => `<div class="zWord ${rw?.id === w.id ? 'on' : ''}"><span class="zWordRunes">${[...w.id].map((c) => runeHtml(c)).join('')}</span><b>„${esc(w.name)}”</b><small>${w.id.length} utora · ${esc(fxLines(w.fx).join(', '))}</small></div>`).join('');
    this.body.innerHTML = `<div class="zSockLayout">
      <div class="zItems">${list}</div>
      <div class="zItemDetail">
        <div class="zdHead"><span class="zIcon big">${it.icon}</span><div><div class="zdName" style="color:${RARITY[it.rarity || 'common'].color}">${esc(displayName(id, m))}</div>
          <div class="zdSub">${EQUIP_SLOTS.find((s) => s.id === it.slot)?.name} · ${clothes ? 'odjeća: dragulji daju osobine' : 'nakit: dragulji daju postotke'}${equippedSet.has(id) ? ' · pas ga nosi' : ''}</div></div></div>
        <div class="zdDesc">${esc(it.desc)}</div>
        <div class="panelTitle">Utori (${nS})</div>
        <div class="sockRow">${sockets}</div>
        ${rw ? `<div class="zWordOn">🔣 Runska riječ <b>„${esc(rw.name)}”</b> je aktivna!</div>` : ''}
        ${extraLines.length ? `<div class="zExtra"><div class="panelTitle">Ukrasi daju</div>${extraLines.map((l) => `<span>${esc(l)}</span>`).join('')}${equippedSet.has(id) ? '' : '<div class="zNote small">Vrijedi kad pas nosi ovaj predmet.</div>'}</div>` : ''}
        ${picker}
        <div class="zUpg">
          <div class="zUpgRow"><button type="button" class="zAct" data-a="upgrade" ${u >= uMax ? 'disabled' : ''}>🔨 Ojačaj ${u >= uMax ? `(najviše +${uMax})` : `na +${u + 1}`}</button><div class="needs">${u >= uMax ? '' : this.needHtml(upgradeCost(u, craft))}</div></div>
          <div class="zUpgRow"><button type="button" class="zAct" data-a="enchant">✨ ${m.a ? 'Začaraj ponovno' : 'Začaraj'}</button><div class="needs">${this.needHtml(ENCHANT_COST)}</div></div>
          <div class="zUpgRow"><button type="button" class="zAct" data-a="punch" ${canPunch ? '' : 'disabled'}>🕳️ Probuši utor</button><div class="needs">${canPunch ? this.needHtml(SOCKET_COST) : '<span class="need">više ne stane</span>'}</div></div>
          <div class="zNote small">Ojačanje: postoci predmeta +12% po razini, na +3, +5 i +7 još +1 na osobine koje predmet već ima. Začaravanje daje nasumičan dodatak (npr. „vjetra” = brzina).</div>
        </div>
        <details class="zWords"><summary>📖 Knjiga runskih riječi</summary>${words}</details>
      </div>
    </div>`;
    this.body.querySelectorAll('[data-item]').forEach((b) => b.addEventListener('click', () => {
      this.selItem = b.dataset.item;
      this.selSocket = null;
      this.render();
    }));
    this.body.querySelectorAll('[data-sock]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.sock);
      this.selSocket = this.selSocket === i ? null : i;
      this.render();
    }));
    this.body.querySelectorAll('[data-put]').forEach((b) => b.addEventListener('click', () => this.insert(id, this.selSocket, b.dataset.put)));
    this.body.querySelectorAll('.zAct[data-a]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.a;
      if (a === 'upgrade') this.upgrade(id);
      else if (a === 'enchant') this.enchant(id);
      else if (a === 'punch') this.punch(id);
      else if (a === 'remove') {
        this.remove(id, this.selSocket);
        this.selSocket = null;
        this.render();
      }
    }));
  }

  socketMini(v) {
    if (!v) return '<i class="sm"></i>';
    if (v.startsWith('g:')) {
      const g = parseGem(v.slice(2));
      return `<i class="sm full" style="--g:${g?.gem.color || '#fff'}"></i>`;
    }
    return '<i class="sm rune"></i>';
  }

  renderCraftTree() {
    this.body.innerHTML = '<div class="zCraftLayout"><div class="zCraftTree"></div><div class="zCraftSide"></div></div>';
    const colors = Object.fromEntries(CRAFT_BRANCHES.map((b) => [b.id, b.color]));
    const labels = CRAFT_BRANCHES.map((b, i) => {
      const a = ((-90 + i * 72) * Math.PI) / 180;
      return { x: Math.round(Math.cos(a) * 395), y: Math.round(Math.sin(a) * 395) + 6, text: `${b.icon} ${b.name}`, color: b.color };
    });
    this.craftView = new TreeView(this.body.querySelector('.zCraftTree'), {
      tree: CRAFT_TREE,
      colors,
      labels,
      home: 'stol',
      state: (id) => this.craftState(id),
      onAlloc: (id) => this.craftAlloc(id),
      hint: 'Stablo zanata ima svoje bodove: dobivaš ih novim razinama zanata (izrađuj, rastavljaj, ojačavaj). Dodirni čvor da vidiš što daje.',
      extraInfo: (n, s) => (s === 'locked' ? '<div class="tvNote">Prvo uzmi čvor prije njega.</div>' : s === 'reach' ? '<div class="tvNote">Nemaš bodova zanata.</div>' : ''),
    });
    this.renderCraftSide();
  }

  renderCraftSide() {
    const side = this.body.querySelector('.zCraftSide');
    if (!side) return;
    const z = zanatLevel(this.p.zanat.xp);
    const pts = craftPoints(this.p.zanat.xp, this.p.zanat.n);
    const lines = fxLines(this.craft);
    side.innerHTML = `<div class="panelTitle">Zanat razina ${z.level}</div>
      <div class="zNote">XP zanata: ${this.p.zanat.xp}${z.next ? ` / ${z.next}` : ''} · slobodnih bodova: <b>${Math.max(0, pts)}</b></div>
      <div class="treeSumList">${lines.map((l) => `<span>${esc(l)}</span>`).join('')}</div>
      <button type="button" class="ghostBtn zCraftReset" ${this.p.zanat.n.length ? '' : 'disabled'}>↺ Novo stablo zanata ${this.p.flags.craftRespecUsed ? '(100 🦴)' : '(prvi put besplatno)'}</button>`;
    traziPotvrdu(side.querySelector('.zCraftReset'), 'Sigurno? Svi čvorovi se brišu, bodovi se vraćaju', () => this.craftReset());
  }
}

export { ZANAT_LEVELS, GEM_TIERS, AFFIXES };
