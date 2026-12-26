// Korisničko sučelje: lobby, HUD, dijalozi, minimapa, modali.
import { citac } from './citanje.js';
import { RedObavijesti } from './obavijesti.js';
import { fxLines } from './fx.js';
import { POSEBNE, KOMPLETI } from './oprema-podaci.js';
import { snagaPredmeta, razinaPredmeta } from './oprema-logika.js';
import { tipke } from './tipke.js';
import { gumbSkoka } from './uloge-gumba.js';
import { energijaPoslastice } from './energija.js';
import { ROBA } from './trznice-sadrzaj.js';
import { FRAZE } from './javno.js';
import { LEVELS, DOGS, DOG_BY_ID, ALL_QUESTS, QUEST_BY_ID, ACHIEVEMENTS, NPC_BY_ID, ITEMS, TREATS, EQUIP_SLOTS, SKILLS, BAG, ATTR_RULES, ZONES, POLOJ_ZONES, RAMARIN_ZONES, DAILY_TASKS, REGION_INFO, TAMNICE_NA_KARTI, RARITY, VINOGORJE_ZONES, KATAKOMBE_ZONES, LABIRINT_ZONES, LOZNICA_ZONES, MARSONIJA_ZONES, JELAS_ZONES, ZG_ZONES, DILJ_ZONES, LEDENA_ZONES, DVT_ZONES, PAPUK_ZONES, DV_ZONES, SK_ZONES, PREDVORJE_ZONES, POHOD_ZONES, GJ_ZONES, BS_ZONES, ST_ZONES } from './content.js';
import { drawMinimap, drawFullMap } from './map.js';
import { povecaj, skupineKrajeva, kraceKartice, skupineMjesta } from './karta-raspored.js';
import { TAJNE } from './tajne-sadrzaj.js';
import { popisZabave, knjigaRiba } from './zabava-logika.js';
import { uzPoruku } from './greske.js';
import { LOKALNO, ZAREZ } from './jezik.js';

// aplikacija Šapa po šapa otvori se s kodom i sama ponudi povezivanje psa
export const pawAppLink = (code, base) => `https://paw-to-paw.com/#igra&kod=${encodeURIComponent(code)}&igra=${encodeURIComponent(String(base || '').replace(/\/+$/, ''))}`;
const MODALS = ['questModal', 'questDetailModal', 'achModal', 'helpModal', 'invModal', 'charModal', 'skillsModal', 'shopModal', 'memoryModal', 'mapModal', 'pawModal', 'settingsModal', 'reportModal', 'zanatModal', 'gradnjaModal', 'igraciModal', 'putModal', 'sklonistaModal', 'trzModal', 'pohodModal', 'ukrasiModal', 'pokretiModal', 'razmjenaModal', 'coporModal', 'izbornikModal', 'cudaModal', 'dogModal', 'sportModal', 'garazaModal', 'trgovciModal', 'novostiModal', 'osvjeziModal', 'instalModal'];
const REGION_ZONES = { brod: ZONES, poloj: POLOJ_ZONES, ramarin: RAMARIN_ZONES, vinogorje: VINOGORJE_ZONES, katakombe: KATAKOMBE_ZONES, labirint: LABIRINT_ZONES, loznica: LOZNICA_ZONES, marsonija: MARSONIJA_ZONES, jelas: JELAS_ZONES, ledena: LEDENA_ZONES, ...DVT_ZONES, dilj: DILJ_ZONES, papuk: PAPUK_ZONES, divljina: DV_ZONES, sklonista: SK_ZONES, predvorje: PREDVORJE_ZONES, pohod: POHOD_ZONES, gajna: GJ_ZONES, stribor: ST_ZONES, basne: BS_ZONES, zagreb: ZG_ZONES };

// Oslobodi miš (pointer lock) da se mogu kliknuti gumbi u prozorima.
function freeMouse() {
  if (document.pointerLockElement) document.exitPointerLock?.();
}

const $ = (id) => document.getElementById(id);

// ------------------------------------------------------------ usporedba opreme
// Redovi statsa za usporedbu (kao u RPG-ovima): vrijednost sada → s novim predmetom.
// `why` djetetu kaže čemu stat služi, da zna zašto bi nešto stavio na psa.
const CMP_STATS = [
  { k: 'speed', icon: '🏃', name: 'Brzina', why: 'brže trčiš, utrke i dostave' },
  { k: 'jump', icon: '🦘', name: 'Skok', why: 'više skačeš, ograde i grede' },
  { k: 'sniff', icon: '👃', name: 'Njuh', why: 'dalje njušiš tragove' },
  { k: 'energija', icon: '⚡', name: 'Energija', why: 'dulje trčiš i skačeš' },
  { k: 'reveal', icon: '✨', name: 'Njuškanje traje', unit: 'sek', why: 'dulje vidiš skrivene tragove' },
  { k: 'swim', icon: '🏊', name: 'Plivanje', why: 'brže plivaš u Savi' },
  { k: 'bark', icon: '📣', name: 'Lavež', unit: 'm', why: 'lavež se čuje dalje' },
  { k: 'xp', icon: '⭐', name: 'XP', why: 'brže dižeš razine' },
  { k: 'bones', icon: '🦴', name: 'Kosti', why: 'više kostiju za trgovinu' },
  { k: 'dig', icon: '⛏️', name: 'Kopanje', why: 'brže iskopaš blago' },
  { k: 'see', icon: '🔭', name: 'Vid za blago', why: 'rupe s blagom vidiš izdaleka' },
  { k: 'luck', icon: '🍀', name: 'Sreća', unit: 'add', why: 'češće nađeš rijetke stvari' },
  { k: 'shop', icon: '🛒', name: 'Cijene', lower: true, why: 'jeftinija trgovina' },
  { k: 'buff', icon: '⏳', name: 'Trajanje poslastica', why: 'poslastice traju dulje' },
  { k: 'bag', icon: '🎒', name: 'Torba', unit: 'slots', why: 'više mjesta u torbici' },
  { k: 'herd', icon: '🐐', name: 'Stado', why: 'koze i ovce te bolje slušaju' },
  { k: 'pow', icon: '💫', name: 'Snaga moći', unit: 'add', why: 'moći traju dulje i dosežu dalje' },
  { k: 'cdr', icon: '⏱️', name: 'Kraće čekanje', unit: 'add', why: 'moći su prije spremne' },
  { k: 'pack', icon: '🐾', name: 'Čopor', unit: 'add', why: 'više XP-a i kostiju uz drugog psa' },
];
const CMP_FLAGS = {
  waterproof: '💧 Plivanje te ne umara',
  reflect: '🦺 Nanjušeni put na minimapi',
  read: '👓 Čitaš rune i skrivene tragove',
  mud: '🥾 Blato te ne usporava',
  lucky: '🍀 Dvostruka šansa za rijetke nalaze',
  dowsing: '🧭 Rupe s blagom vidiš izdaleka',
  fastdig: '⛏️ Kopanje 25% brže',
  night: '🌙 Vidiš skrivene tragove',
  kopac: '⛏️ +5 kostiju iz svake rupe',
  doublejump: '🤸 Dvostruki skok',
  supersniff: '👃 Super njuh',
  rider: '🐎 Jahanje',
};
const CMP_ATTR_NAMES = { snaga: 'Snaga', spretnost: 'Spretnost', izdrzljivost: 'Izdržljivost', njuh: 'Njuh (osobina)', pamet: 'Pamet', sarm: 'Šarm' };

const metri = (n) => n.toFixed(1).replace('.', ZAREZ);
function cmpFmt(row, v) {
  if (row.unit === 'm') return `${metri(v)} m`;
  if (row.unit === 'slots') return `+${Math.round(v)}`;
  if (row.unit === 'sek') return `+${Math.round(v)} s`;
  if (row.unit === 'add') return `+${Math.round(v * 100)}%`;
  return `${Math.round(v * 100)}%`;
}

// razlika u „bodovima” koje igrač vidi (postotni bodovi, metri, mjesta)
function cmpDelta(row, a, b) {
  if (row.unit === 'm') return Math.round((b - a) * 10) / 10;
  if (row.unit === 'slots' || row.unit === 'sek') return Math.round(b - a);
  return Math.round(b * 100) - Math.round(a * 100);
}

function cmpDeltaText(row, d) {
  const sign = d > 0 ? '+' : '−';
  const n = Math.abs(d);
  if (row.unit === 'm') return `${sign}${metri(n)} m`;
  if (row.unit === 'slots') return `${sign}${n}`;
  if (row.unit === 'sek') return `${sign}${n} s`;
  return `${sign}${n}%`;
}

// Sve razlike između „sada” i „s novim predmetom”; good = je li promjena dobra za psa
export function diffEquip(cmp) {
  const rows = [];
  for (const r of CMP_STATS) {
    const a = cmp.now[r.k] ?? 0;
    const b = cmp.after[r.k] ?? 0;
    const d = cmpDelta(r, a, b);
    if (!d) continue;
    rows.push({ ...r, a, b, d, good: r.lower ? d < 0 : d > 0 });
  }
  const attrs = (cmp.attrs || []).filter((a) => a.after !== a.now).map((a) => ({ ...a, d: a.after - a.now, good: a.after > a.now }));
  const fa = cmp.now.flags || new Set();
  const fb = cmp.after.flags || new Set();
  const gained = [...fb].filter((f) => !fa.has(f) && CMP_FLAGS[f]);
  const lost = [...fa].filter((f) => !fb.has(f) && CMP_FLAGS[f]);
  const up = rows.filter((r) => r.good).length + attrs.filter((a) => a.good).length + gained.length;
  const down = rows.filter((r) => !r.good).length + attrs.filter((a) => !a.good).length + lost.length;
  return { rows, attrs, gained, lost, up, down };
}

// Bonusi samog predmeta, u retcima (za kartice jedna pokraj druge)
/** Oznaka zastarjelog predmeta: koliko posto snage daje psu ove razine. */
const starost = (f = 1) => (f < 1 ? `⏳${Math.round(f * 100)}% · ` : '');

export function itemBonusLines(it) {
  if (!it) return [];
  const out = [];
  for (const [k, v] of Object.entries(it.attrs || {})) out.push(`${CMP_ATTR_NAMES[k] || k} +${v}`);
  for (const [k, v] of Object.entries(it.stats || {})) {
    const r = CMP_STATS.find((x) => x.k === k);
    if (!r) continue;
    if (k === 'bag') out.push(`${r.icon} Torba +${v} mjesta`);
    else {
      const pct = Math.round((v - 1) * 100);
      out.push(`${r.icon} ${r.name} ${pct >= 0 ? '+' : '−'}${Math.abs(pct)}%`);
    }
  }
  for (const f of it.flags || []) if (CMP_FLAGS[f]) out.push(CMP_FLAGS[f]);
  for (const fx of it.fx || []) out.push(...fxLines(fx));
  if (it.moc) out.push(`✨ ${POSEBNE[it.moc].name}`);
  if (it.komplet) out.push(`${KOMPLETI[it.komplet].icon} dio kompleta ${KOMPLETI[it.komplet].name}`);
  return out;
}

// Mali pokazatelji na kartici predmeta: ▲ bolje / ▼ lošije u odnosu na ono što pas nosi
function cmpChips(cmp) {
  if (!cmp) return '';
  if (cmp.wearing) return '<div class="cmpChips"><span class="cmpChip same">✔ Pas ovo nosi</span></div>';
  const df = diffEquip(cmp);
  const chips = [];
  for (const r of df.rows) chips.push({ good: r.good, t: `${r.icon} ${r.name} ${cmpDeltaText(r, r.d)}` });
  for (const a of df.attrs) chips.push({ good: a.good, t: `${a.icon} ${a.short} ${a.d > 0 ? '+' : '−'}${Math.abs(a.d)}` });
  for (const f of df.gained) chips.push({ good: true, t: CMP_FLAGS[f] });
  for (const f of df.lost) chips.push({ good: false, t: `bez: ${CMP_FLAGS[f]}` });
  if (!chips.length) return '<div class="cmpChips"><span class="cmpChip same">= bez promjene</span></div>';
  chips.sort((x, y) => Number(y.good) - Number(x.good));
  const shown = chips.slice(0, 4);
  const more = chips.length - shown.length;
  return `<div class="cmpChips">${shown.map((c) => `<span class="cmpChip ${c.good ? 'up' : 'down'}">${c.good ? '▲' : '▼'} ${escapeHtml(c.t)}</span>`).join('')}${more > 0 ? `<span class="cmpChip same">+${more}</span>` : ''}</div>`;
}

export class UI {
  constructor(hooks = {}) {
    this.hooks = hooks;
    this.el = {
      lobby: $('lobby'),
      hud: $('hud'),
      dogGrid: $('dogGrid'),
      playerName: $('playerName'),
      joinBtn: $('joinBtn'),
      lobbyError: $('lobbyError'),
      serverBadge: $('serverBadge'),
      lanInfo: $('lanInfo'),
      dogBadgeIcon: $('dogBadgeIcon'),
      dogBadgeName: $('dogBadgeName'),
      dogBadgeBreed: $('dogBadgeBreed'),
      levelPill: $('levelPill'),
      xpFill: $('xpFill'),
      boneCount: $('boneCount'),
      achCount: $('achCount'),
      questCount: $('questCount'),
      onlineList: $('onlineList'),
      trackerBody: $('trackerBody'),
      interactPrompt: $('interactPrompt'),
      interactText: $('interactText'),
      chatLog: $('chatLog'),
      chatWrap: $('chatWrap'),
      chatInputWrap: $('chatInputWrap'),
      chatInput: $('chatInput'),
      chatFraze: $('chatFraze'),
      chatSend: $('chatSend'),
      chatClose: $('chatClose'),
      toasts: $('toasts'),
      minimap: $('minimap'),
      zoneLabel: $('zoneLabel'),
      dialogue: $('dialogue'),
      dlgPortrait: $('dlgPortrait'),
      dlgName: $('dlgName'),
      dlgRole: $('dlgRole'),
      dlgQuestTag: $('dlgQuestTag'),
      dlgText: $('dlgText'),
      dlgActions: $('dlgActions'),
      dlgHint: $('dlgHint'),
      questModal: $('questModal'),
      questList: $('questList'),
      achModal: $('achModal'),
      achList: $('achList'),
      helpModal: $('helpModal'),
      loading: $('loading'),
      camHint: $('camHint'),
      buffBar: $('buffBar'),
      bagCount: $('bagCount'),
      invModal: $('invModal'),
      bagCapText: $('bagCapText'),
      equipSlots: $('equipSlots'),
      invGrid: $('invGrid'),
      invHint: $('invHint'),
      collections: $('collections'),
      skillsModal: $('skillsModal'),
      charModal: $('charModal'),
      charBody: $('charBody'),
      attrPoints: $('attrPoints'),
      invStats: $('invStats'),
      skillPoints: $('skillPoints'),
      skillTree: $('skillTree'),
      shopModal: $('shopModal'),
      shopBones: $('shopBones'),
      shopBody: $('shopBody'),
      memoryModal: $('memoryModal'),
      memoryGrid: $('memoryGrid'),
      memoryStatus: $('memoryStatus'),
      memoryHint: $('memoryHint'),
      travelOverlay: $('travelOverlay'),
      travelText: $('travelText'),
      travelIcon: $('travelIcon'),
      trackerFoot: $('trackerFoot'),
      mapModal: $('mapModal'),
      mapCanvas: $('mapCanvas'),
      mapTitle: $('mapTitle'),
      mapRegions: $('mapRegions'),
      mapPoints: $('mapPoints'),
      mapToggleNorth: $('mapToggleNorth'),
      pawModal: $('pawModal'),
      pawBody: $('pawBody'),
      passwordWrap: $('passwordWrap'),
      serverPassword: $('serverPassword'),
    };
    this.northUp = localStorage.getItem('bs_northUp') === '1';
    this.selectedDog = null;
    this.taken = new Map();
    this.dlg = null;
    this.typing = null;
    this.chatOpen = false;
    this.minimapCtx = this.el.minimap.getContext('2d');

    this.el.joinBtn.addEventListener('click', () => {
      this.hooks.onJoin?.();
    });
    this.el.playerName.addEventListener('input', () => this.refreshJoinState());
    this.el.playerName.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.hooks.onJoin?.();
    });
    document.querySelectorAll('.closeBtn').forEach((btn) => {
      btn.addEventListener('click', () => this.closeModal(btn.dataset.close));
    });
    this.el.minimap.addEventListener('click', () => this.onMapClick?.());
    this.el.minimap.title = 'Klikni za veliku kartu (T)';
    this.el.trackerBody.addEventListener('click', (e) => {
      const fol = e.target.closest('[data-trkfollow]');
      if (fol) {
        e.stopPropagation();
        this.onTrackerSelect?.(fol.dataset.trkfollow);
        return;
      }
      const row = e.target.closest('[data-quest]');
      if (row) this.onQuestDetail?.(row.dataset.quest);
    });
    this.questDetailId = null;
    $('questDetailBody')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-qd]');
      if (b && this.questDetailId) this.onQuestDetailAction?.(this.questDetailId, b.dataset.qd);
    });
    this.el.trackerBody.addEventListener('mousedown', (e) => e.stopPropagation());
    this.el.questList.addEventListener('toggle', (e) => {
      const id = e.target.dataset?.dio;
      if (id) this._qOtvoreno?.set(id, e.target.open);
    }, true); // „toggle” se ne penje do popisa
    this.el.questList.addEventListener('click', (e) => {
      const det = e.target.closest('[data-detail]');
      if (det) {
        this.onQuestDetail?.(det.dataset.detail);
        return;
      }
      const vodi = e.target.closest('[data-vodi]');
      if (vodi) {
        this.onVodi?.(vodi.dataset.vodi);
        return;
      }
      const btn = e.target.closest('[data-follow]');
      if (btn) this.onQuestSelect?.(btn.dataset.follow);
    });
    this.el.mapToggleNorth?.addEventListener('click', () => this.setNorthUp(!this.northUp));
    if (this.el.mapToggleNorth) this.el.mapToggleNorth.textContent = this.northUp ? 'Minimapa: sjever gore' : 'Minimapa: okreće se sa psom';
    MODALS.map((id) => $(id)).filter(Boolean).forEach((m) => {      m.addEventListener('mousedown', (e) => {
        if (e.target === m) this.closeModal(m.id);
      });
    });
    this.el.dialogue.addEventListener('mousedown', (e) => {
      if (e.target.closest('.dlgBtn, .citajBtn')) return;
      if (this.dlg?.optionsShown) return;
      this.advanceDialogue();
    });
    this.el.chatLog.addEventListener('mousedown', (e) => e.stopPropagation());
    this.gumbiCitanja();
  }

  // ------------------------------------------------------------ lobby
  // taken = [{ dogId, name }] tko je trenutno u igri. S računima isti pas može igrati više igrača
  // (svaki ima svoj napredak), pa je to samo informacija. dogProgress = sažeci s računa.
  /** Unaprijed odabranog psa već netko vodi: ponudi prvog slobodnog, da gumb za ulazak ne ostane siv. */
  slobodanPas(zauzeti) {
    if (this.accountMode || !this.selectedDog || this.selectedDog === 'moj') return;
    const z = new Set(zauzeti.map((t) => t.dogId));
    if (!z.has(this.selectedDog)) return;
    const slobodan = DOGS.find((d) => d.id !== 'moj' && !z.has(d.id));
    if (slobodan) this.selectedDog = slobodan.id;
  }

  renderDogs(taken) {
    this.taken = new Map();
    for (const t of taken) this.taken.set(t.dogId, [...(this.taken.get(t.dogId) || []), t.name]);
    const shared = !!this.accountMode;
    this.el.dogGrid.innerHTML = '';
    for (const dog of DOGS) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'dogCard';
      card.dataset.dog = dog.id;
      const names = this.taken.get(dog.id) || [];
      const takenBy = names.map(escapeHtml).join(', ');
      const moj = dog.id === 'moj'; // svatko ima svog, nikad nije zauzet
      if (names.length && !shared && !moj) card.classList.add('taken');
      if (this.selectedDog === dog.id) card.classList.add('sel');
      const prog = shared ? this.dogProgress?.[dog.id] : null;
      card.setAttribute('aria-pressed', String(this.selectedDog === dog.id));
      card.title = names.length && !shared && !moj ? `U igri: ${names.join(', ')}` : dog.breed;
      const slika = this.portraits?.[dog.id];
      card.innerHTML = `
        <span class="dogAvatar" style="--pas:${dog.accent}">${slika ? `<img src="${slika}" alt="">` : dog.emoji}${prog?.started ? `<b class="dogRaz" title="Tvoja razina">${prog.level}</b>` : ''}</span>
        <span class="dogName">${escapeHtml(dog.name)}</span>
        ${names.length && !moj && !shared ? `<span class="takenTag">${takenBy}</span>` : ''}
        ${moj ? `<span class="dogEdit" data-uredi title="${dog.izgled ? 'Uredi psa' : 'Napravi psa iz fotografija'}">${dog.izgled ? '✏️' : '📸'}</span>` : ''}
      `;
      card.addEventListener('click', (e) => {
        // „Moj pas”: prvi put (ili gumb Uredi) otvara izradu psa iz fotografija
        if (moj && (!dog.izgled || e.target.closest('[data-uredi]'))) {
          this.hooks.onMojPas?.();
          return;
        }
        this.odaberiPsa(dog.id);
      });
      this.el.dogGrid.appendChild(card);
    }
    this.refreshJoinState();
    this.hooks.onDogs?.(this.selectedDog, (this.taken.get(this.selectedDog) || []).join(', '));
  }

  // klik na sličicu ili na psa u svijetu iza izbornika
  odaberiPsa(id) {
    const names = this.taken.get(id) || [];
    if (!this.accountMode && id !== 'moj' && names.length) {
      this.showError(`${names.join(', ')} već igra s psom ${DOG_BY_ID[id].name}.`);
      return;
    }
    this.selectedDog = id;
    this.showError('');
    const fokus = document.activeElement?.closest?.('.dogCard')?.dataset.dog;
    this.renderDogs([...this.taken].flatMap(([dogId, imena]) => imena.map((name) => ({ dogId, name }))));
    if (fokus) this.el.dogGrid.querySelector(`[data-dog="${fokus}"]`)?.focus();
    this.hooks.onDogSelect?.(id);
  }

  refreshJoinState() {
    const name = this.el.playerName.value.trim();
    // bez prijave gumb radi: odvede igrača na prijavu
    const ok = (this.accountMode || name.length > 0) && this.selectedDog && (this.accountMode || this.selectedDog === 'moj' || !this.taken.has(this.selectedDog));
    this.el.joinBtn.disabled = !ok;
  }

  setServerState(kind, text) {
    const b = this.el.serverBadge;
    b.className = 'serverBadge' + (kind ? ' ' + kind : '');
    b.textContent = text;
  }

  setLanInfo(urls, serverName) {
    if (!urls || urls.length === 0) {
      this.el.lanInfo.textContent = 'Za igru u mreži koristi IP adresu ovog računala (ispisanu u konzoli servera).';
      return;
    }
    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (isLocal) {
      this.el.lanInfo.innerHTML = `Prijatelji u lokalnoj mreži otvaraju: <b>${urls[0]}</b>`;
    } else {
      this.el.lanInfo.innerHTML = `Ti si na <b>${location.origin}</b> · server: ${serverName || ''}`;
    }
  }

  // err: pravi kvar (ne „upiši ime”), uz poruku se zapisuje i dobije gumb za prijavu
  showError(msg, err = null) {
    this.el.lobbyError.textContent = msg;
    if (err) uzPoruku(this.el.lobbyError, 'Ulazak u igru', err);
  }

  hideLobby() {
    this.el.lobby.classList.add('hidden');
    this.el.hud.classList.remove('hidden');
    this.el.loading.classList.add('gone');
  }

  showLobby() {
    this.el.lobby.classList.remove('hidden');
    this.el.hud.classList.add('hidden');
  }

  hideLoading() {
    this.el.loading.classList.add('gone');
  }

  // ------------------------------------------------------------ HUD
  setHud(data) {
    const dog = DOG_BY_ID[data.dogId] || DOGS[0];
    // isti portret kao na početnom ekranu (postavlja se samo kad se pas promijeni)
    if (this._znacka !== (this.portraits?.[dog.id] || dog.emoji)) {
      this._znacka = this.portraits?.[dog.id] || dog.emoji;
      this.el.dogBadgeIcon.innerHTML = this.portraits?.[dog.id] ? `<img src="${this._znacka}" alt="">` : dog.emoji;
    }
    this.el.dogBadgeIcon.parentElement.dataset.raz = data.level;
    this.el.dogBadgeName.textContent = `${data.name} · ${dog.name}`;
    this.el.dogBadgeBreed.textContent = `${dog.breed} · ${dog.age}`;
    this.el.levelPill.innerHTML = `Razina ${data.level}${data.zvijezde ? ` ⭐${data.zvijezde}` : ''} · ${escapeHtml(data.levelName)}${data.attrPoints ? ` <span class="ptsDot" title="Slobodni bodovi osobina (C)">+${data.attrPoints}</span>` : ''}${data.ceka ? ` <span class="ptsDot dar" title="Nagrade te čekaju (X)">🎁${data.ceka}</span>` : ''}`;
    this.el.xpFill.style.width = `${Math.round(data.xpPercent * 100)}%`;
    // tko još uči osnove vidi manje gumba (izbornik.js, css: body.pocetnik)
    document.body.classList.toggle('pocetnik', !!data.pocetnik);
    document.body.classList.toggle('bezSuljanja', !!data.pocetnik && data.region === 'brod'); // u gradu za njega nema posla
    this.el.boneCount.textContent = data.bones;
    this.el.achCount.textContent = `${data.achGot}/${data.achTotal}`;
    this.el.questCount.textContent = `${data.questDone}/${data.questTotal}`;
    this.el.bagCount.textContent = `${data.bagUsed ?? 0}/${data.bagCap ?? 12}`;
  }

  setBuffs(list) {
    if (!this.el.buffBar) return;
    if (!list || list.length === 0) {
      this.el.buffBar.innerHTML = '';
      return;
    }
    this.el.buffBar.innerHTML = list
      .map((b) => {
        const soon = b.remaining < 60000 ? ' expiring' : '';
        return `<div class="buff${soon}"><span>${b.icon}</span><b>${b.name}</b><small>${b.timeText}</small></div>`;
      })
      .join('');
  }

  setOnline(players, selfId) {
    // server šalje stanje 15 puta u sekundi: crtaj samo kad se popis stvarno promijeni
    const sig = JSON.stringify([players, selfId]);
    if (sig === this._onlineSig) return;
    this._onlineSig = sig;
    this.el.onlineList.innerHTML = '';
    for (const p of players) {
      const row = document.createElement('div');
      row.className = 'onlineRow';
      const dog = DOG_BY_ID[p.dogId];
      row.innerHTML = `<span class="onlineDot"></span><span>${escapeHtml(p.name)}</span><small>${escapeHtml(p.dogName || (dog ? dog.name : p.dogId))}${p.id === selfId ? ' · ti' : ''}${p.gdje ? ` · ${escapeHtml(p.gdje)}` : ''}</small>`;
      this.el.onlineList.appendChild(row);
    }
    if (players.length === 0) {
      this.el.onlineList.innerHTML = '<div class="onlineRow muted">Nitko online</div>';
    }
  }

  // ponovno nacrtaj tracker sa zadnjim podacima (npr. kad se promijeni postavka sučelja)
  refreshTracker() {
    if (this._trkArgs) {
      this._trackerHtml = null;
      this.setTracker(...this._trkArgs);
    }
  }

  setTracker(items, foot = '') {
    this._trkArgs = [items, foot];
    // potpis bez udaljenosti („· 118 m”): mijenja se samo kad se promijeni quest ili korak
    const sig = (items || []).map((it) => `${it.id || ''}|${it.title}|${String(it.step || '').replace(/\s*·\s*\d+\s*m\b/g, '')}`).join('~');
    if (sig !== this._trkSig) {
      const first = this._trkSig === undefined;
      this._trkSig = sig;
      if (!first) this.hud?.trackerChanged();
    }
    if (this.hud) {
      const v = this.hud.trackerItems(items);
      items = v.items;
      if (!v.foot) foot = '';
    }
    let html;
    if (!items || items.length === 0) {
      html = `<div class="muted">Priđi nekom liku i pritisni <b>${keyText('[E]')}</b> za razgovor. Likovi s <b>!</b> imaju zadatak.</div>`;
    } else {
      // udaljenost i strelica se ne pišu u HTML: mijenjaju se na mjestu (inače bi klik „pobjegao” dok se redak crta ponovo)
      html = items
        .map((it, i) => {
          const prog = it.progress ? `<div class="trackProgress"><i style="width:${Math.round(it.progress * 100)}%"></i></div>` : '';
          const attrs = it.id ? ` data-quest="${escapeHtml(it.id)}" title="Klikni za detalje: kako se rješava i gdje je"` : '';
          const hasWhere = it.dist != null || it.far;
          const where = hasWhere ? `<span class="trkDist${it.far ? ' far' : ''}" data-di="${i}">${it.far ? `🗺️ ${escapeHtml(it.far)}` : '<i class="trkArrow">▲</i><b></b>'}</span>` : '';
          const follow = it.id && !it.selected ? `<button type="button" class="trkFollow" data-trkfollow="${escapeHtml(it.id)}" title="Prati ovaj quest (F pokazuje trag)">🧭</button>` : '';
          return `<div class="trackItem${it.selected ? ' selected' : ''}${it.id ? ' clickable' : ''}${it.story ? ' story' : ''}"${attrs}><div class="trackTitleRow"><div class="trackTitle">${it.selected ? '🧭 ' : ''}${escapeHtml(it.title)}</div>${where}${follow}</div><div class="trackStep">${escapeHtml(it.step)}</div>${it.how ? `<div class="trackHow">💡 ${escapeHtml(it.how)}</div>` : ''}${prog}</div>`;
        })
        .join('');
    }
    if (foot) html += `<div class="trackFoot">${escapeHtml(foot)}</div>`;
    html = this.rod(html); // upute koraka imaju {bio|bila}
    if (html !== this._trackerHtml) {
      this._trackerHtml = html;
      this.el.trackerBody.innerHTML = html;
    }
    this._trkShown = items || [];
    this.setTrackerArrows();
  }

  // samo udaljenosti i strelice (poziva se često, ne dira ostatak trackera)
  setTrackerArrows(fresh) {
    const items = this._trkShown || [];
    for (const el of this.el.trackerBody.querySelectorAll('.trkDist[data-di]')) {
      const it = items[+el.dataset.di];
      if (!it || it.far) continue;
      const w = fresh?.get(it.tid || it.id || '_story') || it;
      if (w.dist == null) continue;
      const b = el.querySelector('b');
      const txt = w.dist < 6 ? 'tu si' : `${w.dist} m`;
      if (b && b.textContent !== txt) b.textContent = txt;
      const a = el.querySelector('.trkArrow');
      if (a) a.style.transform = `rotate(${w.ang || 0}deg)`;
      el.classList.toggle('near', w.dist < 6);
    }
  }

  trackerSort() {
    if (!this._trkSort) {
      try { this._trkSort = localStorage.getItem('bs_trkSort') || 'dist'; } catch { this._trkSort = 'dist'; }
    }
    return this._trkSort;
  }

  setTrackerSort(mode) {
    this._trkSort = mode;
    try { localStorage.setItem('bs_trkSort', mode); } catch { /* privatni način */ }
    this.onTrackerSort?.();
  }

  // ------------------------------------------------------------ detalji questa (kao dnevnik u RPG-ovima)
  showQuestDetail(d, refresh = false) {
    const modal = $('questDetailModal');
    const body = $('questDetailBody');
    if (!modal || !body) return;
    if (refresh && (modal.classList.contains('hidden') || this.questDetailId !== d.id)) return;
    this.questDetailId = d.id;
    const r = d.reward || {};
    const reward = [r.bones ? `🦴 ${r.bones}` : '', r.xp ? `⭐ ${r.xp} XP` : '', r.skillPoint ? `🎓 +${r.skillPoint} skill` : '', r.item && ITEMS[r.item] ? `${ITEMS[r.item].icon} ${ITEMS[r.item].name}` : '', r.treat && TREATS[r.treat] ? `${TREATS[r.treat].icon} ×${r.qty || 1}` : '', ...Object.entries(r.roba || {}).map(([id, n]) => `${ROBA[id].icon} ${ROBA[id].name} ×${n}`), r.ugled ? '🤝 ugled na tržnici' : ''].filter(Boolean).join(' · ');
    const shown = d.steps.filter((s) => s.done || s.current);
    const ahead = d.steps.length - shown.length;
    const steps = shown.map((s) => `<div class="qdStep${s.done ? ' ok' : ''}${s.current ? ' cur' : ''}"><span>${s.done ? '✓' : '▸'}</span><div>${escapeHtml(s.text)}${s.current && d.progress ? `<div class="trackProgress"><i style="width:${Math.round(d.progress * 100)}%"></i></div>` : ''}</div></div>`).join('')
      + (ahead > 0 && d.status === 'active' ? `<div class="qdStep ahead"><span>…</span><div>još ${ahead} ${ahead === 1 ? 'korak' : 'koraka'} nakon ovoga</div></div>` : '');
    const sad = d.steps.find((s) => s.current);
    this._qdNaglas = this.rod([d.title, d.text, sad && `Sada: ${sad.text}`, d.how].filter(Boolean).map((t) => String(t).replace(/([^.!?…])\s*$/, '$1.')).join(' '));
    if (!refresh) citac.stani('quest');
    const L = d.loc;
    let loc = '';
    if (L) {
      const place = [L.zone, `${L.regionIcon} ${L.region}`.trim()].filter(Boolean).join(', ');
      if (L.here) {
        loc = `<div class="qdLoc"><div class="qdArrow" style="transform:rotate(${L.ang || 0}deg)">▲</div><div><b>${escapeHtml(L.label)}</b><br>${L.dist < 6 ? 'Tu si! Pogledaj oko sebe.' : `${L.dist} m ${escapeHtml(L.compass)} od tebe`}<br><small>${escapeHtml(place)}</small></div></div>`;
      } else {
        loc = `<div class="qdLoc"><div class="qdArrow far">🗺️</div><div><b>${escapeHtml(L.label)}</b><br>U drugom kraju: ${escapeHtml(place)}<br><small>Otvori kartu (T) i otputuj tamo.</small></div></div>`;
      }
    }
    const story = d.story ? `<span class="qChapter">${d.story}</span>` : '';
    const status = d.status === 'done' ? '<span class="qTag done">Dovršeno</span>' : d.status === 'active' ? '<span class="qTag active">U tijeku</span>' : '';
    const html = this.rod(`
      <div class="qdHead">${story}<h3>${escapeHtml(d.title)}</h3>${status}</div>
      ${d.giver ? `<div class="qdGiver">🗣️ Zadatak daje <b>${escapeHtml(d.giver.name)}</b> · ${escapeHtml([d.giver.zone, d.giver.region].filter(Boolean).join(', '))}</div>` : ''}
      <div class="qdText">${escapeHtml(d.text || '')}</div>
      ${loc ? '<div class="qdSec">📍 Gdje</div><div id="qdLocBox"></div>' : ''}
      ${d.how ? `<div class="qdSec">💡 Kako riješiti</div><div class="qdHow">${escapeHtml(d.how)}</div>` : ''}
      <div class="qdSec">🎯 Koraci</div><div class="qdSteps">${steps}</div>
      ${reward && d.status !== 'done' ? `<div class="qdSec">🎁 Nagrada</div><div class="qdReward">${reward}</div>` : ''}
      ${d.status === 'active' ? `<div class="qdBtns">
        ${d.selected ? '<span class="qFollow on">🧭 Pratiš ovaj quest</span>' : '<button type="button" class="qFollow" data-qd="follow">🧭 Prati ovaj quest</button>'}
        <button type="button" class="qFollow" data-qd="map">🗺️ Pokaži na karti</button>
        ${L?.here ? `<button type="button" class="qFollow" data-qd="sniff">${this.dodir('🐽 Njuši trag', keyText('🐽 Njuši trag [F]'))}</button>` : ''}
      </div>` : ''}`);
    // udaljenost se osvježava sama; ostatak samo kad se nešto stvarno promijeni (da gumbi ne nestanu ispod prsta)
    if (html !== this._qdHtml || !refresh) {
      this._qdHtml = html;
      body.innerHTML = html;
    }
    const box = $('qdLocBox');
    if (box && box.innerHTML !== loc) box.innerHTML = loc;
    if (!refresh) this.showModal('questDetailModal');
  }

  setZone(name) {
    if (this.el.zoneLabel.textContent !== name) this.el.zoneLabel.textContent = name;
  }

  prompt(html) {
    document.body.classList.toggle('imaRadnju', !!html);
    if (!html) {
      if (this._lastPrompt !== null) {
        this._lastPrompt = null;
        this.el.interactPrompt.classList.add('hidden');
      }
      return;
    }
    if (this._lastPrompt === html) return;
    this._lastPrompt = html;
    this.el.interactText.innerHTML = html;
    this.el.interactPrompt.classList.remove('hidden');
  }

  /** Obavijest. `usput: true` je za sitnice koje mogu pričekati mir (vidi obavijesti.js). */
  toast(o) {
    this.obavijesti ||= new RedObavijesti({
      pokazi: (x) => this.crtajToast(x),
      ukloni: (el) => {
        el.style.transition = 'opacity .4s, transform .4s';
        el.style.opacity = '0';
        el.style.transform = 'translateX(20px)';
        // u uskom stupcu poruka koja odlazi ne smije gurati novu
        el.style.position = 'absolute';
        setTimeout(() => el.remove(), 420);
      },
      // na mobitelu jedna po jedna: dvije bi prekrile psa
      najvise: () => (document.body.classList.contains('touchMode') ? 1 : 3),
      // na mobitelu ih razgovor sakrije, a čestitka za novu razinu stoji na istom mjestu
      skriveno: () => document.body.classList.contains('touchMode') && (this.dialogueOpen || document.getElementById('lvlBanner')?.classList.contains('hidden') === false),
    });
    this.obavijesti.dodaj(o, performance.now());
    this._toastSat ||= setInterval(() => {
      this.obavijesti.otkucaj(performance.now());
      if (!this.obavijesti.prazno) return;
      clearInterval(this._toastSat);
      this._toastSat = null;
    }, 200);
  }

  crtajToast({ icon = '✨', title, text = '', kind = '' }) {
    title = this.rod(title);
    text = keyText(this.rod(text));
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.innerHTML = `<div class="toastIcon">${icon}</div><div><b>${escapeHtml(title)}</b>${text ? `<span>${escapeHtml(text)}</span>` : ''}</div>`;
    this.el.toasts.appendChild(el);
    return el;
  }

  // ------------------------------------------------------------ chat
  addChat({ name, dogId, text, sys = false, self = false }) {
    if (sys) text = this.rod(text);
    const line = document.createElement('div');
    line.className = 'chatLine' + (sys ? ' sys' : '');
    if (sys) {
      line.textContent = text;
    } else {
      const dog = DOG_BY_ID[dogId];
      line.innerHTML = `<b>${escapeHtml(name)}</b><span class="dogTag">${dog ? dog.name : ''}</span> ${escapeHtml(text)}`;
    }
    this.el.chatLog.appendChild(line);
    // stare poruke se sklone da ne prekrivaju igru; otvoren chat ih opet pokaže
    setTimeout(() => line.classList.add('staro'), sys ? 14000 : 45000);
    while (this.el.chatLog.children.length > 9) this.el.chatLog.firstChild.remove();
  }

  // nedovršena poruka ostaje u polju kad se chat zatvori (npr. dodir izvan polja na mobitelu)
  openChat() {
    this.chatOpen = true;
    document.body.classList.add('chatOpen');
    if (this.naFrazu) {
      this.el.chatFraze.classList.remove('hidden');
      document.exitPointerLock?.(); // poruka se bira i mišem
      return;
    }
    this.el.chatInputWrap.classList.remove('hidden');
    // fokus odmah (dok traje dodir, inače mobitel ne otvori tipkovnicu) i još jednom za svaki slučaj
    this.el.chatInput.focus();
    setTimeout(() => this.chatOpen && this.el.chatInput.focus(), 10);
  }

  closeChat() {
    this.chatOpen = false;
    document.body.classList.remove('chatOpen');
    this.el.chatInputWrap.classList.add('hidden');
    this.el.chatFraze.classList.add('hidden');
    this.el.chatInput.blur();
  }

  /** Javni server: umjesto polja za pisanje gumbi s gotovim porukama. salji = null: opet obični chat. */
  postaviFraze(salji) {
    const el = this.el.chatFraze;
    if (this.chatOpen) this.closeChat();
    this.naFrazu = salji;
    if (!salji) return;
    el.innerHTML = Object.entries(FRAZE).map(([id, t], i) => `<button type="button" data-fraza="${id}">${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}${escapeHtml(t)}</button>`).join('');
    el.onclick = (e) => {
      const b = e.target.closest('[data-fraza]');
      if (!b) return;
      this.naFrazu?.(b.dataset.fraza);
      this.closeChat();
    };
  }

  odaberiFrazu(i) {
    this.el.chatFraze.querySelectorAll('[data-fraza]')[i]?.click();
  }

  clearChat() {
    this.el.chatInput.value = '';
  }

  getChatText() {
    return this.el.chatInput.value.trim();
  }

  // ------------------------------------------------------------ dijalozi
  // odluka: kratko nakon što se pokažu odgovori, E/Space ne bira (da brzo listanje ne odluči umjesto igrača)
  openDialogue({ npc, questTag = null, lines, options = [], onClose, odluka = false }) {
    lines = (lines || []).map((l) => keyText(this.rod(l)));
    this.dlg = { npc, lines: lines.slice(), index: 0, options, onClose, odluka, optionsShown: false };
    const emoji = npc ? npc.emoji || '💬' : '🐾';
    const slika = this.portretLika?.(npc);
    this.el.dlgPortrait.textContent = slika ? '' : emoji;
    this.el.dlgPortrait.style.backgroundImage = slika ? `url(${slika}), radial-gradient(circle at 40% 25%, #8fb7c9, #3d5a52)` : '';
    this.el.dlgPortrait.classList.toggle('lik', !!slika);
    document.body.classList.add('razgovor');
    this.el.dlgName.textContent = npc ? npc.name : 'Brod';
    this.el.dlgRole.textContent = npc ? npc.role : '';
    if (questTag) {
      this.el.dlgQuestTag.textContent = questTag;
      this.el.dlgQuestTag.classList.remove('hidden');
    } else {
      this.el.dlgQuestTag.classList.add('hidden');
    }
    this.el.dlgActions.innerHTML = '';
    this.el.dialogue.classList.remove('hidden');
    this.showLine(0);
  }

  // na mobitelu nema tipki, pa uputa govori o dodiru
  dodir(naDodir, naTipke, naPadu = naTipke) {
    const c = document.body.classList;
    return c.contains('touchMode') ? naDodir : c.contains('padMode') ? naPadu : naTipke;
  }

  showLine(i) {
    const d = this.dlg;
    if (!d) return;
    if (i >= d.lines.length) {
      this.finishLines();
      return;
    }
    d.index = i;
    d.optionsShown = false;
    this.el.dlgActions.innerHTML = '';
    this.typeText(d.lines[i]);
    this.javiRecenicu(this.citajRazgovor);
    this.el.dlgHint.textContent = this.dodir('Dodirni za nastavak', 'E / Space za nastavak', 'A za nastavak');
  }

  /** Rečenica na ekranu: lik je izgovori ili je pročita „Čitaj mi” (tada i ponuđene odgovore). */
  javiRecenicu(citaj = null) {
    const d = this.dlg;
    if (!d) return;
    const line = d.lines[d.index] || '';
    const odgovori = d.index >= d.lines.length - 1 && d.options.length > 1 ? ` Možeš odgovoriti: ${d.options.map((o) => this.rod(o.label).replace(/[.!]?\s*$/, '')).join('. Ili: ')}.` : '';
    this.onDialogueLine?.(d.npc, line, { citaj, naglas: line + odgovori });
  }

  /** Gumb ili tipka C: čitaj ovaj razgovor, odnosno prestani (vrijedi do kraja razgovora). */
  prebaciCitanje() {
    if (!this.dlg || !citac.ima) return;
    this.citajRazgovor = !citac.cita;
    if (this.citajRazgovor) this.javiRecenicu(true);
    else citac.stani();
  }

  // 🔊 u razgovoru i u detaljima questa; gumbi se vide samo kad uređaj ima hrvatski glas
  gumbiCitanja() {
    const razgovor = $('dlgCitaj');
    const quest = $('qdCitaj');
    // u razgovoru dodir inače ide na sljedeću rečenicu
    for (const v of ['mousedown', 'pointerdown', 'touchstart']) razgovor?.addEventListener(v, (e) => e.stopPropagation(), { passive: true });
    razgovor?.addEventListener('click', (e) => {
      e.stopPropagation();
      razgovor.blur(); // E i razmak i dalje vode razgovor
      this.prebaciCitanje();
    });
    quest?.addEventListener('click', () => {
      quest.blur();
      if (citac.cita) citac.stani();
      else citac.citaj(this._qdNaglas, { izvor: 'quest' });
    });
    const osvjezi = () => {
      document.body.classList.toggle('imaGlas', citac.ima);
      for (const [b, izvor] of [[razgovor, 'razgovor'], [quest, 'quest']]) {
        if (!b) continue;
        const cita = citac.sad?.izvor === izvor;
        b.classList.toggle('cita', cita);
        // miš je u razgovoru vezan za kameru, pa na računalu treba i tipka
        b.innerHTML = (cita ? '⏹ <span>Stani</span>' : '🔊 <span>Čitaj mi</span>') + (b === razgovor ? ` <kbd>${escapeHtml(tipke.naziv('KeyC'))}</kbd>` : '');
        b.setAttribute('aria-label', cita ? 'Prestani čitati' : 'Čitaj mi naglas');
      }
    };
    citac.naPromjenu(osvjezi);
    citac.onKvar = () => this.toast({ icon: '🔊', title: 'Glas se nije javio', text: 'Hrvatski glas ovog uređaja trenutačno ne radi. Pokušaj ponovno.' });
    osvjezi();
  }

  typeText(text) {
    clearInterval(this.typing);
    this.el.dlgText.textContent = '';
    let i = 0;
    this.typing = setInterval(() => {
      i += 2;
      this.el.dlgText.textContent = text.slice(0, i);
      if (i >= text.length) {
        clearInterval(this.typing);
        this.typing = null;
        this.el.dlgText.textContent = text;
        this.afterLine();
      }
    }, 16);
  }

  afterLine() {
    const d = this.dlg;
    if (!d) return;
    const last = d.index >= d.lines.length - 1;
    if (last && d.options.length) this.showOptions();
    else if (last) {
      this.el.dlgHint.textContent = this.dodir('Dodirni za kraj razgovora', 'E / Space za zatvaranje', 'A za kraj razgovora');
    }
  }

  showOptions() {
    const d = this.dlg;
    if (!d || d.optionsShown) return;
    d.optionsShown = true;
    d.optionsAt = performance.now();
    this.el.dlgActions.innerHTML = '';
    freeMouse();
    d.options.forEach((opt, i) => {
      const b = document.createElement('button');
      b.className = 'dlgBtn' + (opt.primary ? ' primary' : '');
      b.innerHTML = `<kbd>${i + 1}</kbd> ${escapeHtml(opt.label)}`;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        opt.action?.();
      });
      this.el.dlgActions.appendChild(b);
    });
    this.el.dlgHint.textContent = this.dodir('Dodirni odgovor', 'Klikni ili pritisni broj (E = istaknuti odgovor)', 'Palicom odaberi odgovor, pa A');
  }

  chooseOption(i) {
    const d = this.dlg;
    if (!d || !d.optionsShown) return false;
    const opt = i === 'primary' ? d.options.find((o) => o.primary) || d.options[0] : d.options[i];
    if (!opt) return false;
    opt.action?.();
    return true;
  }

  advanceDialogue() {
    const d = this.dlg;
    if (!d) return;
    if (this.typing) {
      clearInterval(this.typing);
      this.typing = null;
      this.el.dlgText.textContent = d.lines[d.index] || '';
      this.afterLine();
      return;
    }
    if (d.index < d.lines.length - 1) {
      this.showLine(d.index + 1);
      return;
    }
    if (d.options.length && !d.optionsShown) {
      this.showOptions();
      return;
    }
    if (d.options.length) {
      if (d.odluka && performance.now() - (d.optionsAt || 0) < 900) return;
      this.chooseOption('primary');
      return;
    }
    this.closeDialogue();
  }

  closeDialogue() {
    clearInterval(this.typing);
    this.typing = null;
    const d = this.dlg;
    this.dlg = null;
    document.body.classList.remove('razgovor');
    this.el.dialogue.classList.add('hidden');
    this.el.dlgActions.innerHTML = '';
    this.el.dlgText.textContent = '';
    this.citajRazgovor = null;
    this.onDialogueClose?.();
    if (d?.onClose) d.onClose();
  }

  get dialogueOpen() {
    return !!this.dlg;
  }

  // ------------------------------------------------------------ modali
  toggleQuests(progress) {
    if (!this.el.questModal.classList.contains('hidden')) {
      this.closeModal('questModal');
      return;
    }
    this.closeAllModals();
    this.renderQuests(progress);
    this.showModal('questModal');
  }

  toggleAchievements(progress) {
    if (!this.el.achModal.classList.contains('hidden')) {
      this.closeModal('achModal');
      return;
    }
    this.closeAllModals();
    this.renderAchievements(progress);
    this.showModal('achModal');
  }

  toggleHelp() {
    if (!this.el.helpModal.classList.contains('hidden')) {
      this.closeModal('helpModal');
      return;
    }
    this.closeAllModals();
    this.showModal('helpModal');
  }

  toggleInventory(data, force = false) {
    if (!force && !this.el.invModal.classList.contains('hidden')) {
      this.closeModal('invModal');
      return;
    }
    this.closeAllModals();
    this.renderInventory(data);
    this.showModal('invModal');
  }

  renderInventory(data) {
    this.invData = data;
    this.el.bagCapText.textContent = `${data.bagUsed}/${data.bagCap}`;
    this.el.equipSlots.innerHTML = '';
    for (const slot of EQUIP_SLOTS) {
      const id = data.equipped[slot.id];
      const item = id ? ITEMS[id] : null;
      const el = document.createElement('div');
      el.className = item ? 'equipSlot imaR' : 'equipSlot';
      if (item) el.style.setProperty('--r', RARITY[item.rarity || 'common'].color);
      el.innerHTML = `<div class="slotIcon">${slot.icon}</div>
        <div class="slotBody"><div class="slotName">${slot.name}</div>
        <div class="slotItem ${item ? '' : 'empty'}" ${item?.rarity ? `style="color:${RARITY[item.rarity].color}"` : ''}>${item ? `${item.icon} ${escapeHtml(item.name)} <small>⚡${snagaPredmeta(id)}</small>` : 'prazno'}</div></div>`;
      if (item) {
        el.title = 'Klikni da skineš';
        el.addEventListener('click', () => data.onAction('unequip', slot.id));
      }
      this.el.equipSlots.appendChild(el);
    }
    // sažetak statsa odmah ispod opreme
    if (data.stats && this.el.invStats) {
      const st = data.stats;
      const p = (v) => `${Math.round(v * 100)}%`;
      const cls = (v) => (v > 1.001 ? 'up' : '');
      this.el.invStats.innerHTML = `<div class="panelTitle">Statsi psa</div>
        <div class="isGrid">
          <span>🏃 Brzina <b class="${cls(st.speed)}">${p(st.speed)}</b></span>
          <span>🦘 Skok <b class="${cls(st.jump)}">${p(st.jump)}</b></span>
          <span>👃 Njuh <b class="${cls(st.sniff)}">${p(st.sniff)}</b></span>
          <span>🏊 Plivanje <b class="${cls(st.swim)}">${p(st.swim)}</b></span>
          <span>📣 Lavež <b>${metri(st.bark)} m</b></span>
          <span>⭐ XP <b class="${cls(st.xp)}">${p(st.xp)}</b></span>
          <span>🦴 Kosti <b class="${cls(st.bones)}">${p(st.bones)}</b></span>
          <span>⛏️ Kopanje <b class="${cls(st.dig)}">${p(st.dig)}</b></span>
        </div>
        <div class="isAttrs">${(data.attrs || []).map((a) => `<span title="${a.name}">${a.icon} ${a.short} ${a.total}</span>`).join('')}</div>
        <button class="ghostBtn isMore">📊 Lik psa i svi bonusi${this.dodir('', ' (C)')}${data.attrPoints ? ` · slobodni bodovi: ${data.attrPoints}` : ''}</button>${data.oprema?.kompletiHtml() || ''}`;
      this.el.invStats.querySelector('.isMore').addEventListener('click', () => data.onOpenChar?.());
    }

    this.el.invGrid.innerHTML = '';
    const osvjezi = () => this.renderInventory({ ...data, equipment: data.oprema.p.inventory.equipment });
    const alati = document.getElementById('invTools');
    if (alati && data.oprema) data.oprema.alatna(alati, osvjezi);
    const slobodna = data.equipment.filter((id) => !Object.values(data.equipped).includes(id));
    const owned = data.oprema ? data.oprema.poredaj(slobodna).sort((a, b) => data.oprema.smije(b).ok - data.oprema.smije(a).ok) : slobodna;
    // ^ prvo ono što pas sada može nositi, a oprema za više razine iza
    let shown = 0;
    for (const id of owned) {
      const item = ITEMS[id];
      if (!item) continue;
      shown++;
      const btn = document.createElement('button');
      btn.type = 'button';
      const rar = RARITY[item.rarity || 'common'];
      const smije = data.oprema?.smije(id) || { ok: true };
      const zak = !!data.oprema?.zakljucan(id);
      btn.className = `invItem equip imaR${smije.ok ? '' : ' nemoze'}`;
      btn.style.setProperty('--r', rar.color);
      btn.innerHTML = `<div class="opVrh"><span>${zak ? '🔒 ' : ''}raz. ${data.oprema?.razinaOd(id) ?? razinaPredmeta(id)}</span><span>${starost(data.oprema?.ucinak(id))}⚡${snagaPredmeta(id)}</span></div><span class="iiIcon">${item.icon}</span><div class="iiName" style="color:${rar.color}">${escapeHtml(item.name)}</div>
        <div class="iiDesc">${item.naden ? escapeHtml(itemBonusLines(item).slice(0, 3).join(' · ')) : item.desc}</div><div class="iiTag">${item.rarity ? `${rar.name} · ` : ''}oprema · ${EQUIP_SLOTS.find((s) => s.id === item.slot)?.name || ''}</div>
        ${smije.ok ? '' : `<div class="opTreba">🔒 ${escapeHtml(smije.razlozi.join(', '))}</div>`}${data.compare ? cmpChips(data.compare(id)) : ''}`;
      btn.title = 'Klikni za usporedbu s onim što pas nosi';
      btn.addEventListener('click', () => {
        const cmp = data.compare?.(id);
        if (!cmp) return data.onAction('equip', id);
        this.openCompare('invModal', cmp, [
          { label: '✅ Stavi na psa', primary: true, disabled: !smije.ok, run: () => data.onAction('equip', id) },
          ...(data.oprema ? [{ label: zak ? '🔓 Otključaj' : '🔒 Zaključaj', run: () => (data.oprema.zakljucaj(id), osvjezi()) }] : []),
          { label: 'Ostavi u torbi', run: () => {} },
        ], '', data.oprema?.uvjeti(id));
      });
      this.el.invGrid.appendChild(btn);
    }
    for (const [tid, qty] of Object.entries(data.treats)) {
      if (!qty) continue;
      const treat = TREATS[tid];
      if (!treat) continue;
      shown++;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'invItem treat';
      btn.innerHTML = `<span class="iiQty">×${qty}</span><span class="iiIcon">${treat.icon}</span>
        <div class="iiName">${treat.name}</div><div class="iiDesc">${treat.desc}${energijaPoslastice(tid)}</div>
        <div class="iiTag">poslastica · pojedi</div>`;
      btn.addEventListener('click', () => data.onAction('consume', tid));
      this.el.invGrid.appendChild(btn);
    }
    if (!shown) {
      this.el.invGrid.innerHTML = '<div class="invEmpty">Torba je prazna. Istraži svijet i otvori škrinje!</div>';
    }
    this.el.invHint.textContent = `Mjesta: ${data.bagUsed}/${data.bagCap} · Klikni opremu za usporedbu s onom na psu (▲ bolje, ▼ lošije), poslasticu da je pojedeš.`;
    this.renderCollections(data.collections || []);
  }

  // Zbirke: dijelovi koje pas iskopa; potpuna zbirka daje privjesak
  renderCollections(list) {
    if (!this.el.collections) return;
    if (!list.length) {
      this.el.collections.innerHTML = '';
      return;
    }
    this.el.collections.innerHTML = `<div class="panelTitle">${keyText('Zbirke · kopaj rupe s blagom (F pa E)')}</div>
      <div class="colGrid">${list
        .map((c) => {
          const n = c.have.length;
          const items = c.items
            .map((it) => (c.have.includes(it.id) ? `<span class="colItem got" title="${escapeHtml(it.name)}">${it.icon}</span>` : `<span class="colItem" title="Još nije pronađeno">?</span>`))
            .join('');
          const rw = c.rewardItem;
          return `<div class="colCard ${c.done ? 'done' : ''}">
            <div class="colHead"><span>${c.icon} ${escapeHtml(c.name)}</span><b>${n}/${c.items.length}</b></div>
            <div class="colItems">${items}</div>
            <div class="colReward">${c.done ? '✓ Nagrada preuzeta' : `Nagrada: ${rw ? `${rw.icon} ${escapeHtml(rw.name)}` : ''}`}</div>
          </div>`;
        })
        .join('')}</div>`;
  }

  toggleCharacter(data, force = false) {
    if (!force && !this.el.charModal.classList.contains('hidden')) {
      this.closeModal('charModal');
      return;
    }
    this.closeAllModals();
    this.renderCharacter(data);
    this.showModal('charModal');
  }

  // Lik psa: osobine (s gumbom +) i svi statsi s izvorima bonusa.
  renderCharacter(data) {
    this.el.attrPoints.textContent = data.points;
    const attrRows = data.attrs
      .map((a) => {
        const pct = Math.min(100, (a.total / ATTR_RULES.max) * 100);
        const parts = [`pasmina ${a.base}`];
        if (a.spent) parts.push(`bodovi +${a.spent}`);
        if (a.items) parts.push(`oprema i stablo +${a.items}`);
        const can = data.points > 0 && !a.capped;
        return `<div class="attrRow">
          <div class="attrIcon">${a.icon}</div>
          <div class="attrMain">
            <div class="attrTop"><b>${a.name}</b><span class="attrVal">${a.total}</span></div>
            <div class="attrBar"><i style="width:${pct}%"></i></div>
            <div class="attrDesc">${a.desc}</div>
            <div class="attrSrc">${parts.join(' · ')}</div>
          </div>
          <button class="attrPlus" data-attr="${a.id}" ${can ? '' : 'disabled'} title="${can ? 'Dodaj 1 bod' : a.capped ? 'Najviše ' + ATTR_RULES.max : 'Nema slobodnih bodova'}">+</button>
        </div>`;
      })
      .join('');
    const st = data.stats;
    const SRC = { pasmina: 'pasmina', oprema: 'oprema', vjestine: 'vještine', osobine: 'osobine', poslastice: 'poslastice', stablo: 'stablo', ukrasi: 'ukrasi', zanat: 'zanat', copor: 'čopor', moci: 'moći', zvijezde: 'zvijezde' };
    const pctOf = (v) => `${v >= 1 ? '+' : ''}${Math.round((v - 1) * 100)}%`;
    const chips = (key, addMode = false, fmt = pctOf) => {
      const src = st.src[key] || {};
      return Object.entries(src)
        .filter(([, v]) => (addMode ? v !== 0 : Math.abs(v - 1) > 0.001))
        .map(([k, v]) => `<span class="srcChip src_${k}">${SRC[k] || k} ${addMode ? fmt(v) : pctOf(v)}</span>`)
        .join('');
    };
    const rows = [
      ['🏃', 'Brzina', `${Math.round(st.speed * 100)}%`, 'speed'],
      ['🦘', 'Skok', `${Math.round(st.jump * 100)}%`, 'jump'],
      ['⚡', 'Energija', `${st.energijaMax}`, 'energija'],
      ['👃', 'Njuh', `${Math.round(st.sniff * 100)}%`, 'sniff'],
      ...(st.reveal ? [['✨', 'Njuškanje traje', `+${st.reveal} s`, 'reveal', true, (v) => `+${v} s`]] : []),
      ['📣', 'Lavež', `${metri(st.bark)} m`, 'bark'],
      ['🏊', 'Plivanje', `${Math.round(st.swim * 100)}%`, 'swim'],
      ['⭐', 'XP', `${Math.round(st.xp * 100)}%`, 'xp'],
      ['🦴', 'Kosti', `${Math.round(st.bones * 100)}%`, 'bones'],
      ['⛏️', 'Kopanje', `${Math.round(st.dig * 100)}%`, 'dig'],
      ['🔭', 'Vid za blago', `${Math.round(st.see * 100)}%`, 'see'],
      ['🍀', 'Rijetki nalazi', `+${Math.round(st.luck * 100)}%`, 'luck', true, (v) => `+${Math.round(v * 100)}%`],
      ['🛒', 'Cijene u trgovini', `${Math.round(st.shop * 100)}%`, 'shop'],
      ['🐐', 'Stado te sluša', `${Math.round(st.herd * 100)}%`, 'herd'],
      ['🍪', 'Trajanje poslastica', `${Math.round(st.buff * 100)}%`, 'buff'],
      ['💫', 'Snaga moći', `+${Math.round(st.pow * 100)}%`, 'pow', true, (v) => `+${Math.round(v * 100)}%`],
      ['⏱️', 'Kraće čekanje', `−${Math.round(Math.min(0.4, st.cdr) * 100)}%`, 'cdr', true, (v) => `−${Math.round(v * 100)}%`],
      ...(st.pack ? [['🐾', 'Uz drugog psa', `+${Math.round(st.pack * 100)}%`, 'pack', true, (v) => `+${Math.round(v * 100)}%`]] : []),
      ['🎒', 'Torba', `+${st.bag} mjesta`, 'bag', true, (v) => `+${v}`],
    ];
    const statRows = rows
      .map(([icon, name, val, key, addMode, fmt]) => `<div class="statRow"><span class="stIcon">${icon}</span><span class="stName">${name}</span><b class="stVal">${val}</b><div class="stSrc">${chips(key, addMode, fmt)}</div></div>`)
      .join('');
    const FLAG_NAMES = { kopac: '⛏️ Kopač', doublejump: '🤸 Dvostruki skok', supersniff: '👃 Supernjuh', rider: '🐎 Jahač', mud: '🥾 Blato ne usporava', night: '🌙 Noćni vid', fastdig: '⛏️ Brzo kopanje', lucky: '🍀 Sretna šapa', dowsing: '🧭 Blago na minimapi', reflect: '🦺 Nanjušeni put na minimapi', read: '👓 Čita rune', waterproof: '💧 Vodootporan' };
    const flags = [...st.flags].map((f) => `<span class="flagChip">${FLAG_NAMES[f] || f}</span>`).join('') || '<span class="flagNone">Još nema posebnih moći. Dobivaš ih vještinama (K) i opremom.</span>';
    this.el.charBody.innerHTML = `
      <div class="charHead">
        <div class="charName">${escapeHtml(data.name)} · ${escapeHtml(data.dog.name)}</div>
        <div class="charSub">${escapeHtml(data.dog.breed || '')} · Razina ${data.level.level} · ${escapeHtml(data.level.name)}${data.skillPoints ? ` · bodovi vještina: <b>${data.skillPoints}</b>` : ''}</div>
        ${data.klasa ? `<div class="charKlasa" style="--k:${data.klasa.boja}"><b>${data.klasa.icon} ${data.klasa.ime} · rang ${data.klasa.rang}</b> ${data.klasa.opis} <small>Klasu mijenjaš u prozoru pohoda.</small></div>` : ''}
      </div>
      <div class="charGrid">
        <div class="charCol">
          <div class="panelTitle">Osobine</div>
          ${attrRows}
          <button class="ghostBtn respecBtn" ${data.attrs.some((a) => a.spent) ? '' : 'disabled'}>↺ Preraspodijeli bodove ${data.respecCost ? `(${data.respecCost} 🦴)` : '(prvi put besplatno)'}</button>
        </div>
        <div class="charCol">
          <div class="panelTitle">Statsi i odakle dolaze</div>
          <div class="statList">${statRows}</div>
          <div class="panelTitle" style="margin-top:12px">Posebne moći</div>
          <div class="flagList">${flags}</div>
        </div>
      </div>`;
    this.el.charBody.querySelectorAll('[data-attr]').forEach((b) => b.addEventListener('click', () => data.onSpend(b.dataset.attr)));
    this.el.charBody.querySelector('.respecBtn')?.addEventListener('click', () => data.onRespec());
  }

  toggleSkills(data, force = false) {
    if (!force && !this.el.skillsModal.classList.contains('hidden')) {
      this.closeModal('skillsModal');
      return;
    }
    this.closeAllModals();
    this.renderSkills(data);
    this.showModal('skillsModal');
  }

  renderSkills(data) {
    this.el.skillPoints.textContent = data.points;
    this.el.skillTree.innerHTML = '';
    for (let tier = 1; tier <= 5; tier++) {
      const nodes = SKILLS.filter((s) => s.tier === tier);
      if (!nodes.length) continue;
      const wrap = document.createElement('div');
      wrap.innerHTML = `<div class="skillTierLabel">Razina ${tier}</div>`;
      const grid = document.createElement('div');
      grid.className = 'skillTier';
      for (const sk of nodes) {
        const lvl = data.skills[sk.id] || 0;
        const missing = sk.req.filter((r) => (data.skills[r] || 0) < 1);
        const locked = missing.length > 0;
        const maxed = lvl >= sk.max;
        const can = !locked && !maxed && data.points > 0;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'skillNode' + (maxed ? ' maxed' : locked ? ' locked' : '');
        const pips = Array.from({ length: sk.max }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
        const reqText = locked ? `Traži: ${missing.map((r) => SKILLS.find((s) => s.id === r)?.name || r).join(', ')}` : '';
        btn.innerHTML = `<div class="skTop"><span class="skIcon">${sk.icon}</span><span class="skName">${sk.name}</span>
          <span class="skLvl">${lvl}/${sk.max}</span></div>
          <div class="skDesc">${sk.desc}</div>
          ${reqText ? `<div class="skReq">${reqText}</div>` : ''}
          <div class="skPips">${pips}</div>
          ${can ? '<span class="skPlus">+1</span>' : ''}`;
        btn.title = can ? 'Uloži 1 bod' : maxed ? 'Maksimalno' : locked ? 'Zaključano' : 'Nema bodova';
        if (can) btn.addEventListener('click', () => data.onSpend(sk.id));
        grid.appendChild(btn);
      }
      wrap.appendChild(grid);
      this.el.skillTree.appendChild(wrap);
    }
  }

  toggleShop(data, force = false) {
    if (!force && !this.el.shopModal.classList.contains('hidden')) {
      this.closeModal('shopModal');
      return;
    }
    this.closeAllModals();
    this.renderShop(data);
    this.showModal('shopModal');
  }

  renderShop(data) {
    this.shopData = data;
    this.el.shopBones.textContent = data.bones;
    const dnevno = data.oprema?.ponuda() || [];
    const dnevnoHtml = dnevno
      .map(({ id, cijena, kupljeno }) => {
        const it = ITEMS[id];
        const s = data.oprema.smije(id);
        return `<div class="shopItem canCmp ${kupljeno ? 'owned' : ''}" data-cmp="${id}" style="border-left:4px solid ${RARITY[it.rarity].color}">
          <div class="siIcon">${it.icon}</div>
          <div class="siBody"><div class="siName" style="color:${RARITY[it.rarity].color}">${escapeHtml(it.name)}</div><div class="siDesc">${RARITY[it.rarity].name} · razina ${it.lvl} · ⚡${snagaPredmeta(id)}${s.ok ? '' : ` · 🔒 ${escapeHtml(s.razlozi.join(', '))}`}</div>${kupljeno ? '' : cmpChips(data.compare?.(id))}</div>
          <button class="buyBtn" data-buy="${id}" ${kupljeno || data.bones < cijena ? 'disabled' : ''}>${kupljeno ? 'kupljeno' : `${cijena} 🦴`}</button>
        </div>`;
      })
      .join('');
    const itemCards = data.items
      .map((id) => {
        const it = ITEMS[id];
        if (!it) return '';
        const owned = data.equipment.includes(id);
        const price = data.priceOf ? data.priceOf(it.price) : it.price;
        const cmp = data.compare ? data.compare(id) : null;
        return `<div class="shopItem ${owned ? 'owned' : ''} ${cmp ? 'canCmp' : ''}" ${cmp ? `data-cmp="${id}" title="Klikni za usporedbu s onim što pas nosi"` : ''}>
          <div class="siIcon">${it.icon}</div>
          <div class="siBody"><div class="siName">${it.name}</div><div class="siDesc">${it.desc}${data.oprema && !data.oprema.smije(id).ok ? ` 🔒 Razina ${razinaPredmeta(id)}.` : ''}</div>${cmpChips(cmp)}</div>
          <button class="buyBtn" data-buy="${id}" ${owned || data.bones < price ? 'disabled' : ''}>${owned ? 'kupljeno' : `${price} 🦴`}</button>
        </div>`;
      })
      .join('');
    const treatCards = data.treats
      .map((t) => {
        const tr = TREATS[t.id];
        if (!tr) return '';
        return `<div class="shopItem">
          <div class="siIcon">${tr.icon}</div>
          <div class="siBody"><div class="siName">${tr.name} ×${t.qty}</div><div class="siDesc">${tr.desc}${energijaPoslastice(t.id)}</div></div>
          <button class="buyBtn" data-treat="${t.id}" ${data.bones < (data.priceOf ? data.priceOf(t.price) : t.price) ? 'disabled' : ''}>${data.priceOf ? data.priceOf(t.price) : t.price} 🦴</button>
        </div>`;
      })
      .join('');
    const nextPrice = data.bagPrice;
    const bagCard = `<div class="shopItem">
      ${data.bagUpgrades >= BAG.prices.length ? '<div class="siIcon">🎒</div><div class="siBody"><div class="siName">Torba je maksimalno velika</div><div class="siDesc">Cico nema veću.</div></div>' :
      `<div class="siIcon">🎒</div><div class="siBody"><div class="siName">Veća torba (+${BAG.upgrade} mjesta)</div><div class="siDesc">Trenutno ${data.bagCap} mjesta.</div></div>
       <button class="buyBtn" data-bag="1" ${data.bones < nextPrice ? 'disabled' : ''}>${nextPrice} 🦴</button>`}
    </div>`;
    this.el.shopBody.innerHTML = `
      ${dnevnoHtml ? `<div class="shopSection"><div class="panelTitle">Danas kod Cice · sutra nešto novo</div><div class="shopGrid">${dnevnoHtml}</div></div>` : ''}
      <div class="shopSection"><div class="panelTitle">Oprema</div><div class="shopGrid">${itemCards}</div></div>
      <div class="shopSection"><div class="panelTitle">Poslastice</div><div class="shopGrid">${treatCards}</div></div>
      <div class="shopSection"><div class="panelTitle">Torba</div><div class="shopGrid">${bagCard}</div></div>`;
    // klik na opremu (karticu ili cijenu) prvo pokaže usporedbu, tek onda kupnju
    const shopCompare = (id) => {
      const cmp = data.compare?.(id);
      if (!cmp) return data.onBuy('item', id);
      const it = ITEMS[id];
      const dn = dnevno.find((x) => x.id === id);
      const price = dn ? dn.cijena : data.priceOf ? data.priceOf(it.price) : it.price;
      const owned = dn ? dn.kupljeno : data.equipment.includes(id);
      const canBuy = !owned && data.bones >= price && (dn || !data.bagFull);
      const mozeNositi = !data.oprema || data.oprema.smije(id).ok;
      const why = owned ? 'Već imaš ovaj predmet. Stavljaš ga na psa u torbi (I).' : data.bones < price ? `Treba ti još ${price - data.bones} 🦴.` : data.bagFull && !dn ? 'Torba je puna. Proširi je dolje u trgovini.' : '';
      this.openCompare('shopModal', cmp, [
        { label: `🛒 Kupi i stavi na psa · ${price} 🦴`, primary: true, disabled: !canBuy || !mozeNositi, run: () => data.onBuy('item', id, { equip: true }) },
        { label: `Samo kupi · ${price} 🦴`, disabled: !canBuy, run: () => data.onBuy('item', id) },
        { label: 'Natrag', run: () => {} },
      ], why, data.oprema?.uvjeti(id));
    };
    this.el.shopBody.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      shopCompare(b.dataset.buy);
    }));
    this.el.shopBody.querySelectorAll('[data-cmp]').forEach((c) => c.addEventListener('click', () => shopCompare(c.dataset.cmp)));
    this.el.shopBody.querySelectorAll('[data-treat]').forEach((b) => b.addEventListener('click', () => data.onBuy('treat', b.dataset.treat)));
    this.el.shopBody.querySelectorAll('[data-bag]').forEach((b) => b.addEventListener('click', () => data.onBuy('bag', 'bag')));
  }

  openMemory({ sequence, onResult, onClose }) {
    this.closeAllModals();
    this.showModal('memoryModal');
    this.memory = { sequence, onResult, onClose, input: 0, locked: true, timers: [] };
    const colors = [
      { c: '#c4553f', icon: '🔴' }, { c: '#4f9a4f', icon: '🟢' },
      { c: '#3f7fb0', icon: '🔵' }, { c: '#d9a441', icon: '🟡' },
    ];
    this.el.memoryGrid.innerHTML = '';
    colors.forEach((col, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'memoryBtn';
      b.style.setProperty('--c', col.c);
      b.textContent = col.icon;
      b.dataset.idx = i;
      b.addEventListener('click', () => this.memoryClick(i));
      this.el.memoryGrid.appendChild(b);
    });
    this.el.memoryStatus.textContent = 'Gledaj…';
    this.el.memoryHint.textContent = 'Gledaj redoslijed svjetiljki, pa ga ponovi.';
    this.memory.locked = true;
    this.playMemorySequence();
  }

  playMemorySequence() {
    const m = this.memory;
    if (!m) return;
    for (const t of m.timers) clearTimeout(t);
    m.timers = [];
    m.locked = true;
    m.input = 0;
    this.el.memoryStatus.textContent = 'Gledaj…';
    const btns = [...this.el.memoryGrid.children];
    btns.forEach((b) => b.classList.remove('lit', 'wrong'));
    m.sequence.forEach((idx, step) => {
      m.timers.push(setTimeout(() => {
        btns[idx]?.classList.add('lit');
        m.timers.push(setTimeout(() => btns[idx]?.classList.remove('lit'), 360));
      }, 550 + step * 620));
    });
    m.timers.push(setTimeout(() => {
      m.locked = false;
      this.el.memoryStatus.textContent = `Ponovi (0/${m.sequence.length})`;
    }, 550 + m.sequence.length * 620));
  }

  memoryClick(idx) {
    const m = this.memory;
    if (!m || m.locked) return;
    const btns = [...this.el.memoryGrid.children];
    if (m.sequence[m.input] === idx) {
      btns[idx]?.classList.add('lit');
      m.timers.push(setTimeout(() => btns[idx]?.classList.remove('lit'), 200));
      m.input++;
      this.el.memoryStatus.textContent = `Ponovi (${m.input}/${m.sequence.length})`;
      if (m.input >= m.sequence.length) {
        m.locked = true;
        this.el.memoryStatus.textContent = 'Točno! 🎉';
        m.onResult?.(true);
        m.timers.push(setTimeout(() => this.closeMemory(), 900));
      }
    } else {
      btns[idx]?.classList.add('wrong');
      m.locked = true;
      this.el.memoryStatus.textContent = 'Pogrešno — gledaj ponovno.';
      m.onResult?.(false);
      m.timers.push(setTimeout(() => {
        btns.forEach((b) => b.classList.remove('wrong'));
        this.playMemorySequence();
      }, 1200));
    }
  }

  closeMemory() {
    const m = this.memory;
    if (m) {
      for (const t of m.timers) clearTimeout(t);
      m.onClose?.();
    }
    this.memory = null;
    this.el.memoryModal.classList.add('hidden');
    this.el.memoryGrid.innerHTML = '';
  }

  showTravel(text = 'Preplovljavamo Savu…', icon = '⛴️') {
    this.el.travelText.textContent = text;
    if (this.el.travelIcon) this.el.travelIcon.textContent = icon;
    this.el.travelOverlay.classList.remove('hidden', 'gone');
  }

  hideTravel() {
    this.el.travelOverlay.classList.add('gone');
    setTimeout(() => this.el.travelOverlay.classList.add('hidden'), 550);
  }

  // ------------------------------------------------------------ usporedba opreme
  // Prozor preko torbe ili trgovine: lijevo ono što pas nosi, desno novi predmet,
  // ispod promjene statsa psa (▲ zeleno bolje, ▼ crveno lošije) i zašto su važne.
  openCompare(modalId, cmp, buttons, note = '', uvjeti = null) {
    this.closeCompare();
    const card = document.querySelector(`#${modalId} .modalCard`);
    const it = ITEMS[cmp.id];
    if (!card || !it) return;
    const cur = cmp.curId && !cmp.wearing ? ITEMS[cmp.curId] : null;
    const slot = EQUIP_SLOTS.find((s) => s.id === cmp.slot);
    const df = diffEquip(cmp);
    const rar = (x) => RARITY[x.rarity || 'common'];
    const side = (x, label, empty) => {
      if (!x) return `<div class="cmpItem empty"><div class="cmpLabel">${label}</div><div class="cmpIcon">${slot?.icon || '·'}</div><div class="cmpName">${empty}</div></div>`;
      const lines = itemBonusLines(x);
      return `<div class="cmpItem"><div class="cmpLabel">${label}</div><div class="cmpIcon">${x.icon}</div>
        <div class="cmpName" style="color:${rar(x).color}">${escapeHtml(x.name)}</div>
        <div class="cmpRar">${rar(x).name} · razina ${razinaPredmeta(x.id)} · ⚡ snaga ${snagaPredmeta(x.id)}</div>
        ${(cmp.ucinak?.[x.id] ?? 1) < 1 ? `<div class="cmpStaro">⏳ Zastarjelo: tvom psu daje ${Math.round(cmp.ucinak[x.id] * 100)}% snage. Podigni ga u kovačnici.</div>` : ''}
        <ul class="cmpBonus">${lines.length ? lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('') : '<li class="none">bez bonusa</li>'}</ul></div>`;
    };
    let verdict;
    if (cmp.wearing) verdict = { cls: 'same', t: '✔ Tvoj pas ovo već nosi.' };
    else if (df.up && !df.down) verdict = { cls: 'up', t: '👍 Bolje za tvog psa: sve se promjene penju.' };
    else if (df.down && !df.up) verdict = { cls: 'down', t: '👎 Lošije od onoga što pas sada nosi.' };
    else if (df.up && df.down) verdict = { cls: 'mix', t: '⚖️ Nešto bolje, nešto lošije. Odaberi ono što ti sada treba.' };
    else verdict = { cls: 'same', t: '= Brojke se ne mijenjaju.' };
    const statRows = df.rows
      .map((r) => `<tr class="${r.good ? 'up' : 'down'}"><td>${r.icon} ${r.name}<small>${r.why}</small></td>
        <td class="v">${cmpFmt(r, r.a)}</td><td class="arr">→</td><td class="v new">${cmpFmt(r, r.b)}</td>
        <td class="d">${r.good ? '▲' : '▼'} ${cmpDeltaText(r, r.d)}</td></tr>`)
      .join('');
    const attrRows = df.attrs
      .map((a) => `<tr class="${a.good ? 'up' : 'down'}"><td>${a.icon} ${a.name}<small>osobina psa</small></td>
        <td class="v">${a.now}</td><td class="arr">→</td><td class="v new">${a.after}</td>
        <td class="d">${a.good ? '▲' : '▼'} ${a.d > 0 ? '+' : '−'}${Math.abs(a.d)}</td></tr>`)
      .join('');
    const flagRows = [...df.gained.map((f) => `<li class="up">▲ Dobiva: ${CMP_FLAGS[f]}</li>`), ...df.lost.map((f) => `<li class="down">▼ Gubi: ${CMP_FLAGS[f]}</li>`)].join('');
    const el = document.createElement('div');
    el.className = 'cmpOverlay';
    el.innerHTML = `<div class="cmpBox" role="dialog" aria-label="Usporedba opreme">
      <div class="cmpHead"><b>⚖️ Usporedba · ${slot ? `${slot.icon} ${slot.name}` : ''}</b><button class="closeBtn cmpClose" aria-label="Zatvori">✕</button></div>
      <div class="cmpSides">
        ${side(cmp.wearing ? it : cur, 'Na psu sada', 'prazno')}
        <div class="cmpVs">VS</div>
        ${side(cmp.wearing ? null : it, 'Novo', 'isti predmet')}
      </div>
      <div class="cmpVerdict ${verdict.cls}">${verdict.t}</div>
      ${statRows || attrRows ? `<table class="cmpTable"><thead><tr><th>Statsi psa</th><th>sada</th><th></th><th>novo</th><th>razlika</th></tr></thead><tbody>${statRows}${attrRows}</tbody></table>` : ''}
      ${flagRows ? `<ul class="cmpFlags">${flagRows}</ul>` : ''}
      ${uvjeti?.length ? `<ul class="cmpUvjeti">${uvjeti.map((u) => `<li class="${u.ok ? 'ok' : 'ne'}">${u.ok ? '✓' : '🔒'} ${escapeHtml(u.tekst)}</li>`).join('')}</ul>` : ''}
      ${note ? `<div class="cmpNote">${escapeHtml(note)}</div>` : ''}
      <div class="cmpBtns"></div>
      <div class="cmpHint">Enter = ${escapeHtml(buttons.find((b) => b.primary)?.label || 'potvrdi')} · Esc = natrag</div>
    </div>`;
    const btnWrap = el.querySelector('.cmpBtns');
    const btns = cmp.wearing ? buttons.filter((b) => !b.primary) : buttons;
    for (const b of btns) {
      const bt = document.createElement('button');
      bt.type = 'button';
      bt.className = b.primary ? 'dlgBtn primary' : 'dlgBtn';
      bt.textContent = b.label;
      bt.disabled = !!b.disabled;
      bt.addEventListener('click', () => {
        this.closeCompare();
        b.run();
      });
      btnWrap.appendChild(bt);
    }
    el.querySelector('.cmpClose').addEventListener('click', () => this.closeCompare());
    el.addEventListener('click', (e) => {
      if (e.target === el) this.closeCompare();
    });
    card.appendChild(el);
    this.compare = { el, primary: btns.find((b) => b.primary && !b.disabled) || null };
  }

  get compareOpen() {
    return !!this.compare?.el?.isConnected;
  }

  closeCompare() {
    if (!this.compare) return false;
    this.compare.el.remove();
    this.compare = null;
    return true;
  }

  confirmCompare() {
    const p = this.compare?.primary;
    this.closeCompare();
    p?.run();
  }

  closeModal(id) {
    if (this.compare && document.getElementById(id)?.contains(this.compare.el)) this.closeCompare();
    if (id === 'memoryModal') {
      this.closeMemory();
      return;
    }
    if (id === 'questDetailModal') {
      this.questDetailId = null;
      citac.stani('quest');
    }
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  closeAllModals() {
    // prijavu buga zatvara samo igrač: kad igra završi ili otvori svoj prozor, pisanje se ne prekida
    MODALS.forEach((id) => id !== 'reportModal' && this.closeModal(id));
  }

  get prijavaOtvorena() {
    const el = document.getElementById('reportModal');
    return !!el && !el.classList.contains('hidden');
  }

  get modalOpen() {
    return MODALS.some((id) => { const el = document.getElementById(id); return el && !el.classList.contains('hidden'); });
  }

  showModal(id) {
    freeMouse();
    document.getElementById(id)?.classList.remove('hidden');
  }

  renderQuests(progress) {
    const doneCount = Object.values(progress.quests || {}).filter((q) => q.status === 'done').length;
    const regionTag = (r) => (REGION_INFO[r]?.short || 'Brod').toUpperCase();
    const card = (q) => {
      const st = progress.quests?.[q.id];
      const npc = NPC_BY_ID[q.giver];
      let tag = 'Dostupno';
      let cls = '';
      if (st?.status === 'done') {
        tag = 'Dovršeno';
        cls = 'done';
      } else if (st?.status === 'active') {
        tag = 'U tijeku';
      } else if (q.require && !meetsRequire(q, progress)) {
        tag = 'Zaključano';
        cls = 'locked';
      }
      const zasto = cls === 'locked' && !q.story ? stoFali(q, progress) : '';
      const showSteps = st?.status === 'active' || (q.story && st?.status === 'done');
      const steps = showSteps
        ? q.steps
          .map((s, i) => {
            const complete = st && (st.status === 'done' || i < st.step);
            const active = st && st.status === 'active' && i === st.step;
            const how = active ? stepHow(q, i) : '';
            return `<div class="${complete ? 'ok' : ''}${active ? ' now' : ''}">${escapeHtml(stepText(q, i, st))}${active ? ' ←' : ''}${how ? `<div class="qHow">💡 Kako: ${escapeHtml(how)}</div>` : ''}</div>`;
          })
          .join('')
        : '';
      const r = q.reward;
      const reward = [`🦴 ${r.bones}`, `⭐ ${r.xp} XP`, r.skillPoint ? `🎓 +${r.skillPoint} skill` : '', r.item && ITEMS[r.item] ? `${ITEMS[r.item].icon} ${ITEMS[r.item].name}` : '', r.treat && TREATS[r.treat] ? `${TREATS[r.treat].icon} ×${r.qty || 1}` : '', ...Object.entries(r.roba || {}).map(([id, n]) => `${ROBA[id].icon} ${ROBA[id].name} ×${n}`), r.ugled ? '🤝 ugled na tržnici' : ''].filter(Boolean).join(' · ');
      return `
        <div class="questItem ${cls}${q.story ? ' story' : ''}${progress.selectedQuest === q.id ? ' followed' : ''}">
          <div class="qTop">
            <div class="qTitle">${q.story || q.lanac || q.zv ? `<span class="qChapter">${q.story || q.lanac || q.zv}</span>` : ''}${escapeHtml(q.title)} <span class="qRegion">${regionTag(q.region)}</span></div>
            <div class="qTag ${st?.status === 'active' ? 'active' : st?.status === 'done' ? 'done' : ''}">${tag}</div>
          </div>
          ${cls === 'done' && !q.story ? '' : `<div class="qDesc">${escapeHtml(keyText(this.rod(cls === 'locked' && q.story ? 'Otključava se kad dovršiš prethodno poglavlje.' : st?.status === 'done' ? q.done : q.text)))}</div>`}
          ${zasto ? `<div class="qDesc">🔒 ${escapeHtml(zasto)}</div>` : ''}
          ${steps ? `<div class="qSteps">${steps}</div>` : ''}
          ${cls === 'done' ? '' : `<div class="qReward">Nagrada: ${reward} · ${npc ? escapeHtml(npc.name) : '—'}</div>`}
          ${st ? `<button type="button" class="qFollow qDetailBtn" data-detail="${q.id}">📋 Detalji</button>` : ''}
          ${st?.status === 'active' ? (progress.selectedQuest === q.id ? '<div class="qFollow on">🧭 Pratiš ovaj quest · F pokazuje trag</div>' : `<button type="button" class="qFollow" data-follow="${q.id}">🧭 Prati ovaj quest</button>`) : ''}
        </div>`;
    };
    // sklopivi dijelovi: igrač otvori što ga zanima, a to ostane otvoreno i kad se popis osvježi
    this._qOtvoreno ||= new Map();
    const dio = (id, naslov, broj, tijelo, { otvoren = false, cls = '' } = {}) => `<details class="qSection qDio ${cls}" data-dio="${id}"${this._qOtvoreno.get(id) ?? otvoren ? ' open' : ''}>
      <summary class="qSectionHead">${naslov} <span>${broj}</span></summary>${tijelo}</details>`;

    let html = `<div class="qSummary">Dovršeno <b>${doneCount}</b> / ${ALL_QUESTS.length} questova</div>`;
    // ono što pas upravo radi uvijek je prvo
    const uTijeku = ALL_QUESTS.filter((q) => progress.quests?.[q.id]?.status === 'active')
      .sort((a, b) => (b.id === progress.selectedQuest) - (a.id === progress.selectedQuest));
    if (uTijeku.length) html += `<div class="qSection"><div class="qSectionHead">🐾 Radiš sada <span>${uTijeku.length}</span></div>${uTijeku.map(card).join('')}</div>`;
    // glavna priča
    const story = ALL_QUESTS.filter((q) => q.story).sort((a, b) => a.story - b.story);
    const storyDone = story.filter((q) => progress.quests?.[q.id]?.status === 'done').length;
    html += `<div class="qSection story"><div class="qSectionHead">📖 Glavna priča: Put kući <span>${storyDone}/${story.length}</span></div>
      <div class="qStoryBar"><i style="width:${Math.round((storyDone / story.length) * 100)}%"></i></div>`;
    // samo poglavlje koje je na redu; aktivno je već gore
    const naRedu = story.find((q) => !progress.quests?.[q.id]);
    if (naRedu && !uTijeku.some((q) => q.story)) html += card(naRedu);
    const procitana = story.filter((q) => progress.quests?.[q.id]?.status === 'done');
    if (procitana.length) html += dio('prica', '✓ Dovršena poglavlja', procitana.length, procitana.map(card).join(''), { cls: 'story' });
    html += '</div>';
    // „Što sada?”: najviše tri jasna koraka na vrhu dugog popisa
    const pr = this.onPrijedlozi?.() || [];
    const ci = this.onCiljevi?.();
    if (pr.length || ci?.popis.length) {
      html += '<div class="qSection stoSada"><div class="qSectionHead">💡 Što sada?</div>';
      if (ci?.veliko) html += `<div class="stoVeliko">🎯 ${ci.veliko.razina ? `Na <b>${ci.veliko.razina}. razini</b> dobivaš` : 'Sljedeće'}: ${ci.veliko.sto.map(escapeHtml).join(', ')}. Još <b>${ci.veliko.jos.toLocaleString(LOKALNO)} XP</b>.</div>`;
      html += '<div class="dailyList">';
      // iskusan pas: dva questa i jedan drugi cilj, a kad questova nema, sve su drugi ciljevi
      const questova = ci?.popis.length ? 2 : 3;
      html += pr.slice(0, questova).map(({ q, npc, kraj, novost }) => `<div class="dailyItem"><div class="dailyIcon">${novost?.icon || REGION_INFO[kraj]?.icon || '🐾'}</div><div class="dailyBody"><div class="dailyTitle">${novost ? `Novo: ${escapeHtml(novost.name)}` : escapeHtml(q.title)}</div>
        <div class="dailyFoot">${novost ? `${escapeHtml(novost.opis)} ` : ''}${escapeHtml(npc.name)} · ${escapeHtml(REGION_INFO[kraj]?.short || kraj)} · ${q.reward.xp} XP</div></div><button type="button" class="qFollow" data-vodi="${q.id}">🧭 Vodi me</button></div>`).join('');
      html += (ci?.popis || []).slice(0, 3 - Math.min(questova, pr.length)).map((c) => `<div class="dailyItem"><div class="dailyIcon">${c.icon}</div><div class="dailyBody"><div class="dailyTitle">${escapeHtml(c.title)}</div>
        <div class="dailyFoot">${escapeHtml(c.opis)} ${escapeHtml(REGION_INFO[c.kraj]?.short || c.kraj)} · oko ${c.xp} XP</div></div><button type="button" class="qFollow" data-vodi="${c.id}">🧭 Vodi me</button></div>`).join('');
      html += '</div></div>';
    }
    // dnevni zadaci
    const d = progress.daily;
    if (d && d.tasks) {
      const byId = Object.fromEntries(DAILY_TASKS.map((t) => [t.id, t]));
      html += `<div class="qSection"><div class="qSectionHead">📅 Dnevni zadaci <span>niz: ${d.streak || 0} 🔥</span></div><div class="dailyList">`;
      for (const t of d.tasks) {
        const def = byId[t.id];
        if (!def) continue;
        const pct = Math.round(((t.n || 0) / def.goal) * 100);
        const nTxt = def.goal >= 45 ? `${Math.floor(t.n || 0)}/${def.goal}` : `${t.n || 0}/${def.goal}`;
        html += `<div class="dailyItem${t.done ? ' done' : ''}"><div class="dailyIcon">${def.icon}</div><div class="dailyBody"><div class="dailyTitle">${escapeHtml(keyText(def.title))}</div>
          <div class="trackProgress"><i style="width:${pct}%"></i></div></div><div class="dailyN">${t.done ? '✓' : nTxt}</div></div>`;
      }
      html += '<div class="dailyFoot">Novi zadaci svaki dan u ponoć. Isti su za sve igrače — radite ih zajedno!</div></div></div>';
    }
    // sporedni questovi po regijama
    for (const region of ['brod', 'poloj', 'ramarin', 'vinogorje', 'dilj', 'papuk', 'gajna', 'stribor', 'basne', 'zagreb', 'divljina', 'sklonista', 'predvorje']) {
      const list = ALL_QUESTS.filter((q) => !q.story && (q.region || 'brod') === region);
      const { slobodni, zakljucani, gotovi } = razvrstajQuestove(list, progress);
      let tijelo = slobodni.map(card).join('');
      if (zakljucani.length) tijelo += dio(`${region}-zak`, '🔒 Otključat će se kasnije', zakljucani.length, zakljucani.map(card).join(''));
      if (gotovi.length) tijelo += dio(`${region}-got`, '✓ Dovršeno', gotovi.length, gotovi.map(card).join(''));
      html += dio(region, `${REGION_INFO[region]?.icon || ''} ${escapeHtml(REGION_INFO[region]?.name || region)}`, `${gotovi.length}/${list.length}`, tijelo);
    }
    // mini igre na otvorenom: zvjezdice, rekordi, igra dana i knjiga riba
    const zab = popisZabave(progress);
    html += dio('zabava', '🎮 Mini igre', `★ ${zab.reduce((n, z) => n + z.m, 0)}/${zab.length * 3}`, zab.map((z) => `<div class="dailyItem${z.m >= 3 ? ' done' : ''}"><div class="dailyIcon">${z.icon}</div><div class="dailyBody"><div class="dailyTitle">${escapeHtml(z.name)} · ${escapeHtml(REGION_INFO[z.region]?.short || z.region)}${z.dana ? `<span class="zabDana">${z.odigrana ? 'igra dana ✓' : 'igra dana: dodatna nagrada'}</span>` : ''}</div>
      <div class="dailyFoot">${escapeHtml(keyText(z.kratko))}${z.rekord ? ` Rekord: ${escapeHtml(z.rekord)}.` : ''}</div>${z.id === 'pecanje' ? `<div class="zabRibe">${knjigaRiba(progress).map((r) => `<span class="${r.n ? 'ima' : ''}">${r.n ? `${escapeHtml(r.ime)} ${r.kg} kg` : '???'}</span>`).join('')}</div>` : ''}</div><div class="dailyN">${z.zv}</div></div>`).join(''), { cls: 'zabPopis' });
    // otkrića: mjesta sa zanimljivostima (Dilj gora, Papuk, Gajna, Šuma Striborova, Divljina)
    const seen = new Set(progress.visited || []);
    for (const [zones, title, hint] of [[DILJ_ZONES, 'Otkrića na Dilju', 'Istraži puteljke Dilj gore.'], [PAPUK_ZONES, 'Otkrića na Papuku', 'Istraži staze i vrhove Papuka.'], [GJ_ZONES, 'Otkrića na Gajni', 'Istraži pašnjak, bare i nasip.'], [ST_ZONES, 'Otkrića u Šumi Striborovoj', 'Istraži svijet iz knjige.'], [BS_ZONES, 'Otkrića u Dolini basni', 'Istraži Davor, potok i brda oko njega.'], [REGION_ZONES.divljina, 'Otkrića u Divljini', 'Istraži krajeve velike Divljine.']]) {
      const places = zones.filter((z) => z.fact);
      if (!places.length) continue;
      const found = places.filter((z) => seen.has(z.id)).length;
      html += dio(`otk-${places[0].id}`, `🗺️ ${title}`, `${found}/${places.length}`, places.map((z) => (seen.has(z.id)
        ? `<div class="dailyItem done"><div class="dailyIcon">📍</div><div class="dailyBody"><div class="dailyTitle">${escapeHtml(z.name)}</div><div class="dailyFoot">${escapeHtml(z.fact)}</div></div></div>`
        : `<div class="dailyItem"><div class="dailyIcon">❔</div><div class="dailyBody"><div class="dailyTitle">Neotkriveno mjesto</div><div class="dailyFoot">${hint}</div></div></div>`)).join(''));
    }
    // tajne i glasine (sve regije)
    const tj = progress.tajne || {};
    const tFound = new Set(tj.found || []);
    const tHeard = new Set(tj.heard || []);
    html += dio('tajne', '🗝️ Tajne i glasine', `${tFound.size}/${TAJNE.length}`, TAJNE.map((t) => (tFound.has(t.id)
      ? `<div class="dailyItem done"><div class="dailyIcon">${t.icon}</div><div class="dailyBody"><div class="dailyTitle">${escapeHtml(t.name)}</div><div class="dailyFoot">${escapeHtml(t.nalaz)}</div></div></div>`
      : tHeard.has(t.id)
        ? `<div class="dailyItem"><div class="dailyIcon">👂</div><div class="dailyBody"><div class="dailyTitle">Glasina: ${escapeHtml(t.name)} · ${escapeHtml(REGION_INFO[t.region]?.short || t.region)}</div><div class="dailyFoot">${escapeHtml(t.glasina)} ${escapeHtml(keyText('Na mjestu njuši [F], pa kopaj [E].'))}</div></div></div>`
        : '<div class="dailyItem"><div class="dailyIcon">❔</div><div class="dailyBody"><div class="dailyTitle">Neispričana tajna</div><div class="dailyFoot">Razgovaraj s likovima i pitaj „Čuješ li kakve glasine?”.</div></div></div>')).join(''));
    this.el.questList.innerHTML = html;
  }

  renderAchievements(progress) {
    const got = new Set(progress.achievements || []);
    // osvojena gore; kod ostalih piše što treba napraviti
    const red = [...ACHIEVEMENTS].sort((a, b) => got.has(b.id) - got.has(a.id));
    this.el.achList.innerHTML = `<div class="qSummary">Osvojeno <b>${got.size}</b> / ${ACHIEVEMENTS.length}</div>` + red.map((a) => {
      const unlocked = got.has(a.id);
      return `<div class="achItem ${unlocked ? 'got' : 'locked'}">
        <div class="achIcon">${a.icon}</div>
        <div>
          <div class="achName">${escapeHtml(a.name)}</div>
          <div class="achDesc">${escapeHtml(keyText(this.rod(a.desc)))}</div>
        </div>
      </div>`;
    }).join('');
  }

  // ------------------------------------------------------------ minimapa
  setNorthUp(on) {
    this.northUp = !!on;
    try {
      localStorage.setItem('bs_northUp', this.northUp ? '1' : '0');
    } catch {
      /* privatni način */
    }
    if (this.el.mapToggleNorth) this.el.mapToggleNorth.textContent = this.northUp ? 'Minimapa: sjever gore' : 'Minimapa: okreće se sa psom';
  }

  drawMinimap(opts) {
    const c = this.el.minimap;
    drawMinimap(this.minimapCtx, c.width, c.height, { ...opts, northUp: this.northUp, radius: this.hudMap?.radius || opts.radius, shape: this.hudMap?.shape });
  }

  // ------------------------------------------------------------ velika karta + brzo putovanje
  toggleMap(data, force = false) {
    if (!force && !this.el.mapModal.classList.contains('hidden')) {
      this.closeModal('mapModal');
      return;
    }
    this.closeAllModals();
    this.mapData = data;
    this.mapPogled = null;
    this.mapSviKrajevi = false;
    this.showModal('mapModal');
    this.renderMap(data.region);
  }

  renderMap(viewRegion) {
    const data = this.mapData;
    if (!data) return;
    if (this.mapView !== viewRegion) this.mapPogled = null;
    this.mapView = viewRegion;
    const info = data.regions.find((r) => r.id === viewRegion);
    this.el.mapTitle.textContent = info?.name || viewRegion;
    // kartice regija
    const kartica = (r) => `<button type="button" class="regionTab${r.id === viewRegion ? ' sel' : ''}${r.unlocked ? '' : ' locked'}" data-region="${r.id}" ${r.unlocked ? '' : `title="${escapeHtml(r.lockHint)}"`}>${r.unlocked ? r.icon : '🔒'} ${escapeHtml(r.short)}${r.id === data.region ? ' · ovdje si' : ''}</button>`;
    const vrste = skupineKrajeva(data.regions, TAMNICE_NA_KARTI);
    const crtajKrajeve = (vrsta) => {
      const otvorena = vrste.find((v) => v.id === vrsta);
      const gumb = (v) => `<button type="button" class="mapVrsta${v.id === vrsta ? ' sel' : ''}" data-vrsta="${v.id}" aria-pressed="${v.id === vrsta}">${v.icon} ${escapeHtml(v.naslov)}</button>`;
      const k = kraceKartice(otvorena?.krajevi || [], viewRegion, this.mapSviKrajevi);
      const jos = k.skriveno ? `<button type="button" class="regionTab locked mapJos" data-jos>🔒 Još ${k.skriveno}</button>` : '';
      this.el.mapRegions.innerHTML = `<div class="mapVrste">${vrste.map(gumb).join('')}</div>${otvorena?.krajevi.length > 1 ? `<div class="mapKartice" role="group" aria-label="${escapeHtml(otvorena.naslov)}">${k.vidljivi.map(kartica).join('')}${jos}</div>` : ''}`;
      this.el.mapRegions.querySelectorAll('[data-vrsta]').forEach((b) =>
        b.addEventListener('click', () => {
          const v = vrste.find((x) => x.id === b.dataset.vrsta);
          // otvoreni svijet uvijek počinje glavnim trgom, Zagrebom
          if ((v.krajevi.length === 1 || v.id === 'otvoreni') && v.krajevi[0].unlocked) this.renderMap(v.krajevi[0].id);
          else crtajKrajeve(v.id);
          this.el.mapRegions.querySelector('.mapVrsta.sel')?.focus({ preventScroll: true });
          this.crtajKartuUskoro();
        })
      );
      this.el.mapRegions.querySelector('[data-jos]')?.addEventListener('click', () => {
        this.mapSviKrajevi = true;
        crtajKrajeve(vrsta);
      });
      veziKrajeve();
    };
    const veziKrajeve = () => this.el.mapRegions.querySelectorAll('[data-region]').forEach((b) =>
      b.addEventListener('click', () => {
        const r = data.regions.find((x) => x.id === b.dataset.region);
        if (!r?.unlocked) {
          this.toast({ icon: '🔒', title: `${r?.name} je još zaključan`, text: r?.lockHint || '' });
          return;
        }
        this.renderMap(b.dataset.region);
      })
    );
    crtajKrajeve(vrste.find((v) => v.krajevi.some((r) => r.id === viewRegion))?.id);
    this.crtajGumbCilja(); // prije karte: ispod gumba se ne piše
    this.drawMapCanvas();
    const points = data.points.filter((p) => p.region === viewRegion);
    // glavni trg je na vrhu popisa i kad se gleda Divljina
    const trg = viewRegion === 'divljina' && data.points.find((p) => p.id === 'zg_trg');
    if (trg) points.unshift({ ...trg, name: 'Zagreb, glavni trg', icon: '🏰' });
    // popis točaka: gore kamo pas već može, a neotkriveno je sklopljeno
    const otvorena = points.filter((p) => p.unlocked);
    const zatvorena = points.filter((p) => !p.unlocked);
    const popis = (lista) => skupineMjesta(lista)
          // mjesta bez skupine dobiju naslov samo kad stoje iza neke skupine, da ne izgledaju kao njezin dio
          .map(({ naslov, lista }, i) => `${naslov || i ? `<div class="mapPodnaslov">${escapeHtml(naslov || 'Ostala mjesta')}</div>` : ''}${lista.map((p) => `<button type="button" class="travelBtn${p.unlocked ? '' : ' locked'}" data-travel="${p.id}">
            <span class="tpIcon">${p.unlocked ? p.icon : '🔒'}</span>
            <span class="tpName">${escapeHtml(p.name)}</span>
            <small>${p.here ? 'tu si' : p.unlocked ? 'putuj' : 'neotkriveno'}</small></button>`).join('')}`)
          .join('');
    this.el.mapPoints.innerHTML = points.length
      ? `${popis(otvorena)}${zatvorena.length ? `<details class="mapZatvorena"${otvorena.length ? '' : ' open'}><summary>🔒 Još neotkriveno <span>${zatvorena.length}</span></summary><div class="muted">Prošeći do mjesta i otključat će se.</div>${popis(zatvorena)}</details>` : ''}`
      : '<div class="muted">Ovdje nema točaka za putovanje.</div>';
    this.el.mapPoints.querySelectorAll('[data-travel]').forEach((b) => b.addEventListener('click', () => this.mapData?.onTravel(b.dataset.travel)));
  }

  /** Gumb „Cilj” na karti: jedan dodir pokaže kamo treba ići, i kad je cilj u drugom kraju. */
  crtajGumbCilja() {
    const b = this.el.mapModal.querySelector('.mapCilj');
    const vodi = this.el.mapModal.querySelector('.mapVodi');
    const d = this.mapData;
    const t = d.target && d.worlds[d.target.region] ? d.target : null;
    b.classList.toggle('hidden', !t);
    vodi.classList.toggle('hidden', !t);
    if (!t) return;
    const kraj = t.region === this.mapView ? '' : d.regions.find((r) => r.id === t.region)?.short;
    b.textContent = `★ Cilj: ${[t.label, kraj].filter(Boolean).join(' · ')}`;
  }

  drawMapCanvas() {
    const data = this.mapData;
    if (!data) return;
    const viewRegion = this.mapView;
    const world = data.worlds[viewRegion];
    const canvas = this.el.mapCanvas;
    this.veziKartu(canvas);
    // platno je veliko koliko i njegov okvir, u punoj oštrini zaslona
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.mapHits = [];
    if (!world) {
      ctx.clearRect(0, 0, W, H);
      return;
    }
    const visited = new Set(data.visited || []);
    const zones = (REGION_ZONES[viewRegion] || []).map((z) => ({ ...z, visited: visited.has(z.id) }));
    const points = data.points.filter((p) => p.region === viewRegion);
    const target = data.target && data.target.region === viewRegion ? data.target : null;
    const slika = drawFullMap(ctx, W, H, { world, zones, points, target, gumbi: [{ x1: W - 60, y1: H - 164, x2: W, y2: H }, ...(data.target ? [{ x1: 0, y1: 0, x2: Math.min(W, (canvas.parentElement.querySelector('.mapVodi')?.offsetWidth || 120) + (canvas.parentElement.querySelector('.mapCilj')?.offsetWidth || 200) + 24), y2: 60 }] : [])], pogled: this.mapPogled, zadaci: (data.zadaci || []).filter((q) => q.region === viewRegion), ...(viewRegion === data.region ? { put: data.put, stvari: data.stvari, skrinje: data.skrinje, staza: data.staza } : {}), player: viewRegion === data.region ? data.player : null, players: (data.players || []).filter((p) => p.region === viewRegion) });
    this.mapHits = slika.hits;
    this.mapPogled = slika.pogled;
    // teren Divljine crta se po malo: dok je karta otvorena, dovrši ga
    if (world.map?.docrtaj?.()) this.crtajKartuUskoro();
  }

  crtajKartuUskoro() {
    if (this._kartaCeka) return;
    this._kartaCeka = true;
    requestAnimationFrame(() => {
      this._kartaCeka = false;
      if (!this.el.mapModal.classList.contains('hidden')) this.drawMapCanvas();
    });
  }

  // povlačenje, štipanje, kotačić i dodir na karti
  veziKartu(canvas) {
    if (canvas._bound) return;
    canvas._bound = true;
    const prsti = new Map();
    let put = 0;
    const granice = () => this.mapData?.worlds[this.mapView]?.bounds;
    const zumiraj = (f, x, y) => {
      const b = granice();
      if (!b || !this.mapPogled) return;
      this.mapPogled = povecaj(this.mapPogled, f, x, y, b, canvas.clientWidth, canvas.clientHeight);
      this.crtajKartuUskoro();
    };
    const tocka = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      if (!prsti.size) put = 0;
      prsti.set(e.pointerId, tocka(e));
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      const bio = prsti.get(e.pointerId);
      const p = tocka(e);
      if (!bio || !this.mapPogled) {
        if (e.pointerType === 'mouse') canvas.style.cursor = this.pogodiNaKarti(p) ? 'pointer' : 'grab';
        return;
      }
      put += Math.hypot(p.x - bio.x, p.y - bio.y);
      const drugi = [...prsti].find(([id]) => id !== e.pointerId)?.[1];
      prsti.set(e.pointerId, p);
      if (put < 8 && !drugi) return;
      this.mapPogled = { ...this.mapPogled, x: this.mapPogled.x - (p.x - bio.x) / this.mapPogled.s / (drugi ? 2 : 1), z: this.mapPogled.z - (p.y - bio.y) / this.mapPogled.s / (drugi ? 2 : 1) };
      if (drugi) zumiraj(Math.hypot(p.x - drugi.x, p.y - drugi.y) / Math.max(10, Math.hypot(bio.x - drugi.x, bio.y - drugi.y)), (p.x + drugi.x) / 2, (p.y + drugi.y) / 2);
      else this.crtajKartuUskoro();
    });
    const kraj = (e) => {
      const p = prsti.get(e.pointerId);
      prsti.delete(e.pointerId);
      if (!p || put >= 8 || prsti.size || e.type !== 'pointerup') return;
      const hit = this.pogodiNaKarti(p);
      if (hit?.igrac) this.mapData?.onPlayer?.(hit.igrac);
      else if (hit?.zadatak) this.mapData?.onZadatak?.(hit.zadatak);
      else if (hit?.skupina) {
        // približi toliko da se mjesta iz skupine razdvoje
        const xs = hit.skupina.map((c) => c.x);
        const zs = hit.skupina.map((c) => c.z);
        this.mapPogled = { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2, s: this.mapPogled.s * 2.2 };
        this.crtajKartuUskoro();
      } else if (hit) this.mapData?.onTravel(hit.id);
    };
    canvas.addEventListener('pointerup', kraj);
    canvas.addEventListener('pointercancel', kraj);
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = tocka(e);
      zumiraj(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0025), p.x, p.y);
    }, { passive: false });
    canvas.parentElement.querySelector('.mapCilj')?.addEventListener('click', () => {
      const t = this.mapData?.target;
      if (!t) return;
      if (this.mapView !== t.region) this.renderMap(t.region);
      this.mapPogled = { x: t.x, z: t.z, s: Math.max(this.mapPogled?.s || 0, 1.6) };
      this.crtajKartuUskoro();
    });
    canvas.parentElement.querySelector('.mapVodi')?.addEventListener('click', () => this.mapData?.onVodi?.());
    canvas.parentElement.querySelector('.mapZum')?.addEventListener('click', (e) => {
      const z = e.target.closest('[data-zum]')?.dataset.zum;
      if (z === 'ja') {
        const d = this.mapData;
        if (this.mapView !== d.region) this.renderMap(d.region);
        this.mapPogled = { x: d.player.x, z: d.player.z, s: Math.max(this.mapPogled?.s || 0, 1.1) };
        this.crtajKartuUskoro();
      } else if (z) zumiraj(Number(z), canvas.clientWidth / 2, canvas.clientHeight / 2);
    });
    if (window.ResizeObserver) new ResizeObserver(() => this.crtajKartuUskoro()).observe(canvas);
  }

  pogodiNaKarti(p) {
    let naj = null;
    let min = Infinity;
    for (const h of this.mapHits || []) {
      const d = Math.hypot(h.x - p.x, h.y - p.y);
      if (d <= h.r && d < min) {
        min = d;
        naj = h;
      }
    }
    return naj;
  }

  // drugi igrači se kreću i dok je karta otvorena
  osvjeziIgraceNaKarti(players) {
    if (!this.mapData || this.el.mapModal.classList.contains('hidden')) return;
    this.mapData.players = players;
    this.drawMapCanvas();
  }

  // ------------------------------------------------------------ Šapa po šapa
  openPawLink(data) {
    this.closeAllModals();
    this.pawData = data;
    this.renderPaw({ linked: data.linked });
    this.showModal('pawModal');
  }

  renderPaw(state) {
    const d = this.pawData || {};
    const linked = state.linked ?? d.linked;
    let html = `<p>Poveži igru s aplikacijom <b>Šapa po šapa</b>. Kad ti pas prošeta ili trenira u stvarnom svijetu, u igri dobiješ <b>kosti i XP</b>.</p>`;
    if (state.error) html += `<div class="pawMsg bad">${escapeHtml(state.error)}</div>`;
    if (state.done) html += `<div class="pawMsg ok">✅ Povezano! Aplikacija sada vidi napredak ovog psa.</div>`;
    if (state.unlinked) html += `<div class="pawMsg">Veza je prekinuta. Aplikacija više ne vidi napredak.</div>`;
    if (state.code) {
      const mins = Math.max(1, Math.round((state.expires - Date.now()) / 60000));
      html += `<div class="pawCode">${escapeHtml(state.code.slice(0, 3))} ${escapeHtml(state.code.slice(3))}</div>
        <a class="dlgBtn primary" href="${escapeHtml(pawAppLink(state.code, state.base || location.origin))}" target="_blank" rel="noopener">📱 Otvori aplikaciju i poveži</a>
        <p class="muted">Na drugom uređaju: u aplikaciji Šapa po šapa otvori <b>Više → Brodske Šape → Poveži s igrom</b> i upiši ovaj kod (adresa igre: <b>${escapeHtml(state.base || location.origin)}</b>). Vrijedi ${mins} min.</p>`;
      if (state.base) html += `<p class="muted small">Igra ide preko preglednika: aplikacija vidi napredak dok je ovaj svijet otvoren, a nagrade iz šetnji stižu čim ga sljedeći put otvoriš.</p>`;
    } else if (!state.done) {
      html += `<button type="button" class="dlgBtn primary" data-paw="code">Pokaži kod za povezivanje</button>`;
    }
    html += `<div class="pawStatus">${linked ? '🔗 Pas je povezan.' : 'Pas još nije povezan.'}${d.realWalkKm ? ` Stvarne šetnje: <b>${d.realWalkKm} km</b>.` : ''}</div>`;
    if (linked) html += `<button type="button" class="dlgBtn" data-paw="unlink">Prekini vezu</button>`;
    if (location.protocol !== 'https:' && !state.base) html += `<p class="muted small">Napomena: aplikacija na internetu može se spojiti samo na server s <b>https</b> adresom (npr. Cloudflare Tunnel). Vidi README.</p>`;
    this.el.pawBody.innerHTML = html;
    this.el.pawBody.querySelector('[data-paw="code"]')?.addEventListener('click', () => d.onCode?.());
    this.el.pawBody.querySelector('[data-paw="unlink"]')?.addEventListener('click', () => d.onUnlink?.());
  }

  showLinkCode(m) {
    if (this.pawData && m.linked !== undefined) this.pawData.linked = m.linked;
    if (this.el.pawModal.classList.contains('hidden')) return;
    this.renderPaw(m);
  }

  // ------------------------------------------------------------ lobby lozinka
  setPasswordNeeded(need) {
    this.passwordNeeded = !!need;
    this.el.passwordWrap?.classList.toggle('hidden', !need);
  }

  rod(text) {
    return rodTeksta(text, !!this.dogFem);
  }

  setCamHint(show) {
    this.el.camHint.classList.toggle('hidden', !show);
  }
}

// Rod psa u tekstu: „{došao|došla}” → muški ili ženski oblik prema psu kojeg igrač vodi.
export function rodTeksta(text, fem) {
  if (typeof text !== 'string' || text.indexOf('{') < 0) return text;
  return text.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, m, z) => (fem ? z : m));
}

/** Questovi jednog kraja za popis: što pas može uzeti, što još čeka i što je gotovo (aktivni stoje na vrhu prozora). */
export function razvrstajQuestove(list, progress) {
  const out = { slobodni: [], zakljucani: [], gotovi: [] };
  for (const q of list) {
    const st = progress.quests?.[q.id]?.status;
    if (st === 'done') out.gotovi.push(q);
    else if (!st) out[meetsRequire(q, progress) ? 'slobodni' : 'zakljucani'].push(q);
  }
  return out;
}

export function meetsRequire(quest, progress) {
  if (!quest.require) return true;
  const req = quest.require;
  const doneAll = Object.values(progress.quests || {}).filter((q) => q.status === 'done').length;
  if (req.quests && doneAll < req.quests) return false;
  if (req.polojQuests) {
    const donePoloj = ALL_QUESTS.filter((q) => q.region === 'poloj' && progress.quests?.[q.id]?.status === 'done').length;
    if (donePoloj < req.polojQuests) return false;
  }
  if (req.quest && progress.quests?.[req.quest]?.status !== 'done') return false;
  if (req.allQuests && !req.allQuests.every((id) => progress.quests?.[id]?.status === 'done')) return false;
  if (req.anyFlag && !req.anyFlag.some((f) => progress.flags?.[f])) return false;
  if (req.level) {
    let lv = 0;
    for (let i = 0; i < LEVELS.length; i++) if ((progress.xp || 0) >= LEVELS[i].xp) lv = i + 1;
    if (lv < req.level) return false;
  }
  return true;
}

/** Zašto je quest još zaključan, jednom rečenicom: prvo quest koji treba dovršiti, pa razina ('' ako se ne da kratko reći). */
export function stoFali(quest, progress) {
  const req = quest.require || {};
  const gotov = (id) => progress.quests?.[id]?.status === 'done';
  const prije = QUEST_BY_ID[[req.quest, ...(req.allQuests || [])].find((id) => id && !gotov(id))];
  if (prije) return prije.giver === quest.giver ? `Prvo dovrši „${prije.title}”.` : `Prvo dovrši „${prije.title}” (${npcName(prije.giver)}).`;
  if (req.level && !meetsRequire({ require: { level: req.level } }, progress)) return `Otključava se na ${req.level}. razini.`;
  if (req.quests && !meetsRequire({ require: { quests: req.quests } }, progress)) return `Prvo dovrši barem ${req.quests} questova.`;
  return '';
}

export function stepText(quest, index, state) {
  const step = quest.steps[index];
  if (!step) return '';
  const title = keyText(step.title);
  if (step.type === 'talkMany') {
    const n = state?.talked?.length || 0;
    return `${title} (${n}/${step.count})`;
  }
  if (step.type === 'spots' || step.type === 'dig' || step.type === 'bark' || step.type === 'hiddenSpots' || step.type === 'trail') {
    const n = state?.collected?.[index]?.filter(Boolean).length || 0;
    return `${title} (${n}/${step.count})`;
  }
  return title;
}

// Tipke u tekstovima questova pišu se kao [E], [F], [B], [Shift], [Skok].
// Na tipkovnici ostaju slova, a na mobitelu postaju imena gumba na ekranu.
const KEY_NAMES = {
  E: ['E', 'gumb 🐾'],
  F: ['F', 'gumb 👃 njuh'],
  B: ['B', 'gumb 📣 laj'],
  Shift: ['Shift', 'gumb 🏃 trk'],
  Skok: ['razmaknica', 'gumb ⤒ skok'],
  G: ['G', '🎒 na traci'],
  Sulj: ['Caps Lock', 'gumb 🐢 šuljaj'],
  M: ['M', 'gumb 🗺️'],
  T: ['T', 'gumb 🗺️'],
  Gas: ['W', 'gumb ⏫'],
  Kocnica: ['S', 'gumb ⏬'],
  Nos: ['↑ ↓', 'palica 🕹️'],
};
// Dok se igra kontrolerom (platform.js stavi razred padMode), u tekstovima su njegovi gumbi.
const NA_PADU = { E: 'X', F: 'Y', B: 'B', M: 'View', T: 'View', G: 'LT', Shift: 'RT', Skok: 'A', Sulj: 'L3', Gas: 'RT', Kocnica: 'LT', Nos: '🕹️', I: '▼', C: '▶', K: '◀', X: 'R3', O: 'Menu' };
const NA_DODIR = { F: '👃', B: '📣', M: '🗺️', T: '🗺️', I: '🎒', C: 'dodirni sliku psa', X: '⚡', J: 'u izborniku ☰', K: 'u izborniku ☰', Y: 'u izborniku ☰', O: 'u izborniku ☰' };
const KEY_CODES = { E: 'KeyE', F: 'KeyF', B: 'KeyB', G: 'KeyG', Shift: 'ShiftLeft', Skok: 'Space', Sulj: 'CapsLock', M: 'KeyM', T: 'KeyT', Gas: 'KeyW', Kocnica: 'KeyS' };
export function keyText(text) {
  const touch = typeof document !== 'undefined' && document.body?.classList.contains('touchMode');
  const pad = !touch && typeof document !== 'undefined' && document.body?.classList.contains('padMode');
  const t = String(text || '').replace(/\[(E|F|B|G|M|T|Shift|Skok|Sulj|Gas|Kocnica|Nos)\]/g, (m, k, i, sve) => {
    if (pad) return NA_PADU[k];
    if (!touch) {
      const ime = KEY_CODES[k] ? tipke.naziv(KEY_CODES[k]) : KEY_NAMES[k][0];
      return ime === 'razmaknica' && /(drži|pritisni|stisni|pritišći|pritisneš) $/i.test(sve.slice(0, i)) ? 'razmaknicu' : ime;
    }
    const ime = k === 'Skok' ? gumbSkoka() : KEY_NAMES[k][1];
    return m.length < sve.length && /(^|[.!?] )$/.test(sve.slice(0, i)) ? ime[0].toUpperCase() + ime.slice(1) : ime; // „Gumb 👃 …” na početku rečenice
  });
  if (pad) return t.replace(/\(F (\p{L}+) E\)/gu, '(Y $1 X)').replace(/\((E|F|B|M|T|I|C|X|K|O)\)/g, (_, k) => `(${NA_PADU[k]})`);
  // „torba (I)”: na mobitelu nema tipki, pa piše što dodirnuti
  return touch ? t.replace(/\(F (\p{L}+) E\)/gu, '(👃 $1 🐾)').replace(/\([^()]*\bB\b[^()]*🎭\)/gu, '(🎭)').replace(/\((E|F|B|M|T|I|C|X|J|K|Y|O)\)/g, (_, k) => `(${NA_DODIR[k] || KEY_NAMES[k][1]})`) : t;
}

function npcName(id) {
  return NPC_BY_ID[id]?.name || 'lik';
}

// „Kako?” — jedna jednostavna rečenica za djecu: što točno napraviti u ovom koraku.
// Korak može imati svoj `how`, inače se uzme opis prema vrsti koraka.
export function stepHow(quest, index) {
  const step = quest?.steps?.[index];
  if (!step) return '';
  if (step.how) return keyText(step.how);
  const giver = npcName(quest.giver);
  let t = '';
  switch (step.type) {
    case 'talk':
      t = `Idi do lika ${npcName(step.npc || quest.giver)} (ima ❓ iznad glave) i pritisni [E]. 🧭 strelica i [F] pokazuju put.`;
      break;
    case 'izbor':
      t = `Razgovaraj s likom ${npcName(step.npc || quest.giver)} ([E]) i odaberi odgovor.`;
      break;
    case 'donesi':
      t = `Nabavi što piše, pa razgovaraj s likom ${npcName(step.npc || quest.giver)} ([E]).`;
      break;
    case 'dostava':
      t = 'Uzmi paket kod oznake ([E]) i trči ([Shift]) do zelenog svjetla prije nego vrijeme istekne. Ako ne stigneš, uzmi novi.';
      break;
    case 'talkMany':
      t = `Priđi svakom liku s ❓ iznad glave i pritisni [E]: ${step.targets.map(npcName).join(', ')}.`;
      break;
    case 'spots':
      t = 'Idi do žutih svjetlećih krugova i kod svakoga pritisni [E]. [F] pokazuje put do najbližeg.';
      break;
    case 'dig':
      t = 'Idi do smeđih krugova na tlu i pritisni [E] da kopaš.';
      break;
    case 'hiddenSpots':
      t = 'Ovo se ne vidi okom! Pritisni [F] da njuškaš i pojavit će se plavi krugovi. Priđi im i pritisni [E].';
      break;
    case 'bark':
      t = 'Priđi blizu i zalaj ([B]) da ih otjeraš.';
      break;
    case 'trail':
      t = 'Hodaj po svjetlećim šapicama na tlu, jednu za drugom. [F] ih jače osvijetli.';
      break;
    case 'reach':
      t = 'Samo dođi do označenog mjesta. 🧭 strelica na karti i [F] pokazuju put.';
      break;
    case 'riddle':
      t = `Razgovaraj s likom ${giver} ([E]) i odaberi točan odgovor. Ako pogriješiš, smiješ probati opet.`;
      break;
    case 'memory':
      t = `Razgovaraj s likom ${giver} ([E]). Zapamti kojim redom svjetiljke zasvijetle, pa ih ponovi istim redom.`;
      break;
    case 'sports':
      t = `Razgovaraj s likom ${giver} ([E]) i odaberi igru. Odigraj ${step.count} različite igre.`;
      break;
    case 'herd':
      t = 'Koze bježe od psa. Obiđi kozu pa hodaj prema njoj tako da je guraš kroz otvorena vrata u tor.';
      break;
    case 'flock':
      t = 'Kokoši bježe od psa. Obiđi kokoš pa hodaj prema njoj tako da je guraš kroz vrata u kokošinjac.';
      break;
    case 'ride':
      t = 'Priđi konju i pritisni [E] da ga uzjašeš. Zatim projaši kroz sve svjetleće točke.';
      break;
    case 'convoy':
      t = 'Trči odmah iza motora. Ako zaostaneš, bikeri te pričekaju.';
      break;
    default:
      t = '';
  }
  return keyText(t);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
