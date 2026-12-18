// Korisničko sučelje: lobby, HUD, dijalozi, minimapa, modali.
import { DOGS, DOG_BY_ID, ALL_QUESTS, ACHIEVEMENTS, NPC_BY_ID, ITEMS, TREATS, EQUIP_SLOTS, SKILLS, BAG } from './content.js';

const $ = (id) => document.getElementById(id);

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
      skillsModal: $('skillsModal'),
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
    };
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
    [this.el.questModal, this.el.achModal, this.el.helpModal, this.el.invModal, this.el.skillsModal, this.el.shopModal, this.el.memoryModal].forEach((m) => {      m.addEventListener('mousedown', (e) => {
        if (e.target === m) this.closeModal(m.id);
      });
    });
    this.el.dialogue.addEventListener('mousedown', (e) => {
      if (e.target.closest('.dlgBtn')) return;
      this.advanceDialogue();
    });
    this.el.chatLog.addEventListener('mousedown', (e) => e.stopPropagation());
  }

  // ------------------------------------------------------------ lobby
  renderDogs(taken) {
    this.taken = new Map(taken.map((t) => [t.dogId, t.name]));
    this.el.dogGrid.innerHTML = '';
    for (const dog of DOGS) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'dogCard';
      card.dataset.dog = dog.id;
      const takenBy = this.taken.get(dog.id);
      if (takenBy) card.classList.add('taken');
      if (this.selectedDog === dog.id) card.classList.add('sel');
      card.innerHTML = `
        <div class="dogAvatar" style="background:linear-gradient(150deg, ${dog.accent}55, #2a2118)">${dog.emoji}</div>
        <div class="dogName">${dog.name} <small>${dog.sex} · ${dog.age}</small></div>
        <div class="dogBreed">${dog.breed}</div>
        <div class="dogPerk">${dog.perk}</div>
        ${takenBy ? `<div class="takenTag">${takenBy}</div>` : ''}
      `;
      card.addEventListener('click', () => {
        if (this.taken.has(dog.id)) {
          this.showError(`${takenBy} već igra s psom ${dog.name}.`);
          return;
        }
        this.selectedDog = dog.id;
        this.showError('');
        this.renderDogs([...this.taken.entries()].map(([dogId, name]) => ({ dogId, name })));
        this.refreshJoinState();
        this.hooks.onDogSelect?.(dog.id);
      });
      this.el.dogGrid.appendChild(card);
    }
    this.refreshJoinState();
  }

  refreshJoinState() {
    const name = this.el.playerName.value.trim();
    const ok = name.length > 0 && this.selectedDog && !this.taken.has(this.selectedDog);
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

  showError(msg) {
    this.el.lobbyError.textContent = msg;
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
    this.el.dogBadgeIcon.textContent = dog.emoji;
    this.el.dogBadgeName.textContent = `${data.name} · ${dog.name}`;
    this.el.dogBadgeBreed.textContent = `${dog.breed} · ${dog.age}`;
    this.el.levelPill.textContent = `Razina ${data.level} · ${data.levelName}`;
    this.el.xpFill.style.width = `${Math.round(data.xpPercent * 100)}%`;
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
    this.el.onlineList.innerHTML = '';
    for (const p of players) {
      const row = document.createElement('div');
      row.className = 'onlineRow';
      const dog = DOG_BY_ID[p.dogId];
      row.innerHTML = `<span class="onlineDot"></span><span>${escapeHtml(p.name)}</span><small>${dog ? dog.name : p.dogId}${p.id === selfId ? ' · ti' : ''}</small>`;
      this.el.onlineList.appendChild(row);
    }
    if (players.length === 0) {
      this.el.onlineList.innerHTML = '<div class="onlineRow muted">Nitko online</div>';
    }
  }

  setTracker(items) {
    if (!items || items.length === 0) {
      this.el.trackerBody.innerHTML = `<div class="muted">Priđi nekom liku i pritisni <b>E</b> za razgovor. Likovi s <b>!</b> imaju zadatak.</div>`;
      return;
    }
    this.el.trackerBody.innerHTML = items
      .map((it) => {
        const prog = it.progress ? `<div class="trackProgress"><i style="width:${Math.round(it.progress * 100)}%"></i></div>` : '';
        return `<div class="trackTitle">${escapeHtml(it.title)}</div><div class="trackStep">${escapeHtml(it.step)}</div>${prog}`;
      })
      .join('');
  }

  setZone(name) {
    if (this.el.zoneLabel.textContent !== name) this.el.zoneLabel.textContent = name;
  }

  prompt(html) {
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

  toast({ icon = '✨', title, text = '', kind = '' }) {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.innerHTML = `<div class="toastIcon">${icon}</div><div><b>${escapeHtml(title)}</b>${text ? `<span>${escapeHtml(text)}</span>` : ''}</div>`;
    this.el.toasts.appendChild(el);
    while (this.el.toasts.children.length > 4) this.el.toasts.firstChild.remove();
    setTimeout(() => {
      el.style.transition = 'opacity .4s, transform .4s';
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      setTimeout(() => el.remove(), 420);
    }, 4800);
  }

  // ------------------------------------------------------------ chat
  addChat({ name, dogId, text, sys = false, self = false }) {
    const line = document.createElement('div');
    line.className = 'chatLine' + (sys ? ' sys' : '');
    if (sys) {
      line.textContent = text;
    } else {
      const dog = DOG_BY_ID[dogId];
      line.innerHTML = `<b>${escapeHtml(name)}</b><span class="dogTag">${dog ? dog.name : ''}</span> ${escapeHtml(text)}`;
    }
    this.el.chatLog.appendChild(line);
    while (this.el.chatLog.children.length > 9) this.el.chatLog.firstChild.remove();
  }

  openChat() {
    this.chatOpen = true;
    this.el.chatInputWrap.classList.remove('hidden');
    this.el.chatInput.value = '';
    setTimeout(() => this.el.chatInput.focus(), 10);
  }

  closeChat() {
    this.chatOpen = false;
    this.el.chatInputWrap.classList.add('hidden');
    this.el.chatInput.blur();
  }

  getChatText() {
    return this.el.chatInput.value.trim();
  }

  // ------------------------------------------------------------ dijalozi
  openDialogue({ npc, questTag = null, lines, options = [], onClose }) {
    this.dlg = { npc, lines: lines.slice(), index: 0, options, onClose, optionsShown: false };
    const emoji = npc ? npc.emoji || '💬' : '🐾';
    this.el.dlgPortrait.textContent = emoji;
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
    this.el.dlgHint.textContent = d.options.length ? 'E / Space za nastavak' : 'E / Space za nastavak';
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
      this.el.dlgHint.textContent = 'E / Space za zatvaranje';
    }
  }

  showOptions() {
    const d = this.dlg;
    if (!d || d.optionsShown) return;
    d.optionsShown = true;
    this.el.dlgActions.innerHTML = '';
    for (const opt of d.options) {
      const b = document.createElement('button');
      b.className = 'dlgBtn' + (opt.primary ? ' primary' : '');
      b.textContent = opt.label;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        opt.action?.();
      });
      this.el.dlgActions.appendChild(b);
    }
    this.el.dlgHint.textContent = 'Odaberi odgovor';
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
      // čeka odabir
      return;
    }
    this.closeDialogue();
  }

  closeDialogue() {
    clearInterval(this.typing);
    this.typing = null;
    const d = this.dlg;
    this.dlg = null;
    this.el.dialogue.classList.add('hidden');
    this.el.dlgActions.innerHTML = '';
    this.el.dlgText.textContent = '';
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
    this.el.questModal.classList.remove('hidden');
  }

  toggleAchievements(progress) {
    if (!this.el.achModal.classList.contains('hidden')) {
      this.closeModal('achModal');
      return;
    }
    this.closeAllModals();
    this.renderAchievements(progress);
    this.el.achModal.classList.remove('hidden');
  }

  toggleHelp() {
    if (!this.el.helpModal.classList.contains('hidden')) {
      this.closeModal('helpModal');
      return;
    }
    this.closeAllModals();
    this.el.helpModal.classList.remove('hidden');
  }

  toggleInventory(data, force = false) {
    if (!force && !this.el.invModal.classList.contains('hidden')) {
      this.closeModal('invModal');
      return;
    }
    this.closeAllModals();
    this.renderInventory(data);
    this.el.invModal.classList.remove('hidden');
  }

  renderInventory(data) {
    this.invData = data;
    this.el.bagCapText.textContent = `${data.bagUsed}/${data.bagCap}`;
    this.el.equipSlots.innerHTML = '';
    for (const slot of EQUIP_SLOTS) {
      const id = data.equipped[slot.id];
      const item = id ? ITEMS[id] : null;
      const el = document.createElement('div');
      el.className = 'equipSlot';
      el.innerHTML = `<div class="slotIcon">${slot.icon}</div>
        <div class="slotBody"><div class="slotName">${slot.name}</div>
        <div class="slotItem ${item ? '' : 'empty'}">${item ? `${item.icon} ${item.name}` : 'prazno'}</div></div>`;
      if (item) {
        el.title = 'Klikni da skineš';
        el.addEventListener('click', () => data.onAction('unequip', slot.id));
      }
      this.el.equipSlots.appendChild(el);
    }

    this.el.invGrid.innerHTML = '';
    const owned = data.equipment.filter((id) => !Object.values(data.equipped).includes(id));
    let shown = 0;
    for (const id of owned) {
      const item = ITEMS[id];
      if (!item) continue;
      shown++;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'invItem equip';
      btn.innerHTML = `<span class="iiIcon">${item.icon}</span><div class="iiName">${item.name}</div>
        <div class="iiDesc">${item.desc}</div><div class="iiTag">oprema · ${EQUIP_SLOTS.find((s) => s.id === item.slot)?.name || ''}</div>`;
      btn.addEventListener('click', () => data.onAction('equip', id));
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
        <div class="iiName">${treat.name}</div><div class="iiDesc">${treat.desc}</div>
        <div class="iiTag">poslastica · pojedi</div>`;
      btn.addEventListener('click', () => data.onAction('consume', tid));
      this.el.invGrid.appendChild(btn);
    }
    if (!shown) {
      this.el.invGrid.innerHTML = '<div class="invEmpty">Torba je prazna. Istraži svijet i otvori škrinje!</div>';
    }
    this.el.invHint.textContent = `Mjesta: ${data.bagUsed}/${data.bagCap} · Oprema se nosi, poslastice se jedu.`;
  }

  toggleSkills(data, force = false) {
    if (!force && !this.el.skillsModal.classList.contains('hidden')) {
      this.closeModal('skillsModal');
      return;
    }
    this.closeAllModals();
    this.renderSkills(data);
    this.el.skillsModal.classList.remove('hidden');
  }

  renderSkills(data) {
    this.el.skillPoints.textContent = data.points;
    this.el.skillTree.innerHTML = '';
    for (let tier = 1; tier <= 4; tier++) {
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
    this.el.shopModal.classList.remove('hidden');
  }

  renderShop(data) {
    this.shopData = data;
    this.el.shopBones.textContent = data.bones;
    const itemCards = data.items
      .map((id) => {
        const it = ITEMS[id];
        if (!it) return '';
        const owned = data.equipment.includes(id);
        return `<div class="shopItem ${owned ? 'owned' : ''}">
          <div class="siIcon">${it.icon}</div>
          <div class="siBody"><div class="siName">${it.name}</div><div class="siDesc">${it.desc}</div></div>
          <button class="buyBtn" data-buy="${id}" ${owned || data.bones < it.price ? 'disabled' : ''}>${owned ? 'kupljeno' : `${it.price} 🦴`}</button>
        </div>`;
      })
      .join('');
    const treatCards = data.treats
      .map((t) => {
        const tr = TREATS[t.id];
        if (!tr) return '';
        return `<div class="shopItem">
          <div class="siIcon">${tr.icon}</div>
          <div class="siBody"><div class="siName">${tr.name} ×${t.qty}</div><div class="siDesc">${tr.desc}</div></div>
          <button class="buyBtn" data-treat="${t.id}" ${data.bones < t.price ? 'disabled' : ''}>${t.price} 🦴</button>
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
      <div class="shopSection"><div class="panelTitle">Oprema</div><div class="shopGrid">${itemCards}</div></div>
      <div class="shopSection"><div class="panelTitle">Poslastice</div><div class="shopGrid">${treatCards}</div></div>
      <div class="shopSection"><div class="panelTitle">Torba</div><div class="shopGrid">${bagCard}</div></div>`;
    this.el.shopBody.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', () => data.onBuy('item', b.dataset.buy)));
    this.el.shopBody.querySelectorAll('[data-treat]').forEach((b) => b.addEventListener('click', () => data.onBuy('treat', b.dataset.treat)));
    this.el.shopBody.querySelectorAll('[data-bag]').forEach((b) => b.addEventListener('click', () => data.onBuy('bag', 'bag')));
  }

  openMemory({ sequence, onResult, onClose }) {
    this.closeAllModals();
    this.el.memoryModal.classList.remove('hidden');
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

  showTravel(text = 'Preplovljavamo Savu…') {
    this.el.travelText.textContent = text;
    this.el.travelOverlay.classList.remove('hidden', 'gone');
  }

  hideTravel() {
    this.el.travelOverlay.classList.add('gone');
    setTimeout(() => this.el.travelOverlay.classList.add('hidden'), 550);
  }

  closeModal(id) {
    if (id === 'memoryModal') {
      this.closeMemory();
      return;
    }
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  closeAllModals() {
    ['questModal', 'achModal', 'helpModal', 'invModal', 'skillsModal', 'shopModal', 'memoryModal'].forEach((id) => this.closeModal(id));
  }

  get modalOpen() {
    return ['questModal', 'achModal', 'helpModal', 'invModal', 'skillsModal', 'shopModal', 'memoryModal'].some((id) => !document.getElementById(id).classList.contains('hidden'));
  }

  renderQuests(progress) {
    const doneCount = Object.values(progress.quests || {}).filter((q) => q.status === 'done').length;
    let html = `<div class="modalFoot" style="margin-top:0;margin-bottom:12px;border:0;padding:0">Dovršeno ${doneCount} / ${ALL_QUESTS.length} questova.</div>`;
    for (const q of ALL_QUESTS) {
      const st = progress.quests?.[q.id];
      const npc = NPC_BY_ID[q.giver];
      let tag = 'Dostupno', cls = '';
      if (st?.status === 'done') {
        tag = 'Dovršeno';
        cls = 'done';
      } else if (st?.status === 'active') {
        tag = 'U tijeku';
        cls = '';
      } else if (q.require && !meetsRequire(q, progress)) {
        tag = 'Zaključano';
        cls = 'locked';
      }
      const steps = q.steps
        .map((s, i) => {
          const complete = st && (st.status === 'done' || i < st.step);
          const active = st && st.status === 'active' && i === st.step;
          return `<div class="${complete ? 'ok' : ''}">${escapeHtml(stepText(q, i, st))}${active ? ' ←' : ''}</div>`;
        })
        .join('');
      html += `
        <div class="questItem ${cls}">
          <div class="qTop">
            <div class="qTitle">${escapeHtml(q.title)} <span style="opacity:.45;font-size:10px;letter-spacing:1px">${q.region === 'poloj' ? 'POLOJ' : q.region === 'ramarin' ? 'RAMARIN' : 'BROD'}</span></div>
            <div class="qTag ${st?.status === 'active' ? 'active' : st?.status === 'done' ? 'done' : ''}">${tag}</div>
          </div>
          <div class="qDesc">${escapeHtml(q.text)}</div>
          <div class="qSteps">${steps}</div>
          <div class="qReward">Nagrada: 🦴 ${q.reward.bones} · ⭐ ${q.reward.xp} XP · davatelj: ${npc ? escapeHtml(npc.name) : '—'}</div>
        </div>`;
    }
    this.el.questList.innerHTML = html;
  }

  renderAchievements(progress) {
    const got = new Set(progress.achievements || []);
    this.el.achList.innerHTML = ACHIEVEMENTS.map((a) => {
      const unlocked = got.has(a.id);
      return `<div class="achItem ${unlocked ? 'got' : 'locked'}">
        <div class="achIcon">${a.icon}</div>
        <div>
          <div class="achName">${escapeHtml(a.name)}</div>
          <div class="achDesc">${unlocked ? escapeHtml(a.desc) : 'Još nije otključano.'}</div>
        </div>
      </div>`;
    }).join('');
  }

  // ------------------------------------------------------------ minimapa
  drawMinimap({ world, player, players, npcs, targets, bones, chests, selfId }) {
    const ctx = this.minimapCtx;
    const W = this.el.minimap.width;
    const H = this.el.minimap.height;
    const pad = 8;
    const b = (world && world.bounds) || { minX: -122, maxX: 122, minZ: -122, maxZ: 164 };
    const spanX = Math.max(40, b.maxX - b.minX);
    const spanZ = Math.max(40, b.maxZ - b.minZ);
    const s = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanZ);
    const offX = pad + ((W - pad * 2) - spanX * s) / 2 - b.minX * s;
    const offZ = pad + ((H - pad * 2) - spanZ * s) / 2 - b.minZ * s;
    const map = (x, z) => [offX + x * s, offZ + z * s];

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(13,24,17,0.88)';
    ctx.fillRect(0, 0, W, H);

    // voda
    const water = (world && world.map && world.map.water) || [];
    for (const r of water) {
      const [wx, wz] = map(r.x1, r.z1);
      ctx.fillStyle = 'rgba(47,111,128,0.55)';
      ctx.fillRect(wx, wz, (r.x2 - r.x1) * s, (r.z2 - r.z1) * s);
    }
    const ponds = (world && world.map && world.map.ponds) || [];
    for (const p of ponds) {
      const [px, pz] = map(p.x, p.z);
      ctx.beginPath();
      ctx.arc(px, pz, p.r * s, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(47,111,128,0.55)';
      ctx.fill();
    }

    // ceste
    for (const r of world.roads || []) {
      const [rx, rz] = map(r.x - r.w / 2, r.z - r.d / 2);
      ctx.fillStyle = r.kind === 'korzo' ? 'rgba(203,184,148,0.5)' : 'rgba(110,108,104,0.55)';
      ctx.fillRect(rx, rz, r.w * s, r.d * s);
    }

    // zgrade
    for (const c of world.colliders) {
      const w = c.maxX - c.minX;
      const d = c.maxZ - c.minZ;
      if (w * d < 6) continue;
      const [bx, bz] = map(c.minX, c.minZ);
      ctx.fillStyle = 'rgba(158,138,106,0.68)';
      ctx.fillRect(bx, bz, w * s, d * s);
      ctx.strokeStyle = 'rgba(30,26,20,0.5)';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(bx, bz, w * s, d * s);
    }

    // most
    if (world.bridge) {
      const [mx, mz] = map(world.bridge.x1, world.bridge.rampEnd);
      ctx.fillStyle = 'rgba(220,205,175,0.75)';
      ctx.fillRect(mx, mz, (world.bridge.x2 - world.bridge.x1) * s, 68 * s);
    }

    // kosti
    if (bones) {
      ctx.fillStyle = 'rgba(240,227,194,0.55)';
      for (const b of bones) {
        if (b.taken) continue;
        const [bx, bz] = map(b.x, b.z);
        ctx.beginPath();
        ctx.arc(bx, bz, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // škrinje
    if (chests) {
      for (const c of chests) {
        if (c.opened) continue;
        const [cx, cz] = map(c.x, c.z);
        ctx.fillStyle = 'rgba(255,206,122,0.9)';
        ctx.fillRect(cx - 2, cz - 2, 4, 4);
      }
    }

    // NPC
    for (const n of npcs) {
      const [nx, nz] = map(n.x, n.z);
      ctx.beginPath();
      ctx.arc(nx, nz, n.marker ? 4 : 2.6, 0, Math.PI * 2);
      ctx.fillStyle = n.marker ? '#ffce7a' : 'rgba(247,239,226,0.55)';
      ctx.fill();
      if (n.marker) {
        ctx.strokeStyle = 'rgba(255,206,122,0.5)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(nx, nz, 6.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // ciljevi questa
    if (targets) {
      const pulse = (Math.sin(performance.now() / 350) + 1) / 2;
      for (const t of targets) {
        const [tx, tz] = map(t.x, t.z);
        ctx.beginPath();
        ctx.arc(tx, tz, 3 + pulse * 3, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(122,199,125,0.9)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(tx, tz, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#7ac77d';
        ctx.fill();
      }
    }

    // drugi igrači
    for (const p of players) {
      if (p.id === selfId) continue;
      const [px, pz] = map(p.x, p.z);
      ctx.beginPath();
      ctx.arc(px, pz, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#6fc3ff';
      ctx.fill();
      ctx.font = '700 7px "Segoe UI", sans-serif';
      ctx.fillStyle = 'rgba(247,239,226,0.8)';
      ctx.textAlign = 'center';
      ctx.fillText(p.name.slice(0, 6), px, pz - 5);
    }

    // ja
    if (player) {
      const [px, pz] = map(player.x, player.z);
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-player.ry + Math.PI);
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4.4, 4.6);
      ctx.lineTo(0, 2.6);
      ctx.lineTo(-4.4, 4.6);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 4;
      ctx.fill();
      ctx.restore();
    }

    // kompas
    ctx.font = '700 9px "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(255,206,122,0.8)';
    ctx.textAlign = 'center';
    ctx.fillText('S', W / 2, H - 2);
  }

  setCamHint(show) {
    this.el.camHint.classList.toggle('hidden', !show);
  }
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
  return true;
}

export function stepText(quest, index, state) {
  const step = quest.steps[index];
  if (!step) return '';
  if (step.type === 'talkMany') {
    const n = state?.talked?.length || 0;
    return `${step.title} (${n}/${step.count})`;
  }
  if (step.type === 'spots' || step.type === 'dig' || step.type === 'bark') {
    const n = state?.collected?.[index]?.filter(Boolean).length || 0;
    return `${step.title} (${n}/${step.count})`;
  }
  return step.title;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
