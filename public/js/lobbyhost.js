// Lobby: pokreni svoj server u pregledniku ili se spoji kodom sobe na prijateljev.
import { uzPoruku } from './greske.js';
import { BrowserHost } from './browserhost.js';
import { spojiNaSobu, cistiKod, ispravanKod } from './rtc.js';
import { listWorlds, createWorld, getWorld, putWorld, downloadWorld, importWorld, exportJson } from './worldstore.js';
import { Drive } from './drive.js';
import { DOG_BY_ID } from './content.js';
import { procijeniOvdje } from './kapacitet.js';
import { cistoImeServera, pristojno, IZBOR_IGRACA } from './javno.js';
import { zadnjeSobe, zapamtiSobu, zaboraviSobu, prijeKoliko } from './zadnjesobe.js';
import { LOKALNO } from './jezik.js';

const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function zadnjiNacin() {
  try {
    return localStorage.getItem('bs_nacin') || '';
  } catch {
    return '';
  }
}

function vrijeme(ts) {
  if (!ts) return 'nikad';
  return new Date(ts).toLocaleString(LOKALNO, { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export class PlayPanel {
  constructor({ net, ui, env, version }) {
    this.net = net;
    this.ui = ui;
    this.env = env; // { base, googleClientId }
    this.version = version;
    this.bh = null;
    this.busy = false;
    this.drive = new Drive(env.googleClientId);
    this.joinedRoom = '';
    this.sobaStanje = new Map(); // kod -> { online, t }
    this.javni = null; // popis javnih servera, null = još nije stigao
    this.naJavnom = false; // spojen preko popisa, a ne kodom prijatelja
  }

  async init() {
    $('playPanel').classList.remove('hidden');
    $('tabHost').onclick = () => this.tab('host');
    $('tabJoin').onclick = () => {
      this.tab('join');
      this.renderRecent(true);
    };
    $('tabJavni').onclick = () => {
      this.tab('javni');
      this.ucitajJavne();
    };
    this.procjena = procijeniOvdje();
    $('hostNajvise').innerHTML = `<option value="0">Automatski (${this.procjena})</option>` + IZBOR_IGRACA.map((n) => `<option value="${n}">${n}</option>`).join('');
    for (const id of ['hostJavno', 'hostNajvise', 'hostIme']) $(id).onchange = () => this.spremiPostavke(id);
    $('worldSelect').onchange = () => this.prikaziPostavke();
    $('worldNew').onclick = () => this.newWorld();
    $('hostStart').onclick = () => this.startHost();
    $('hostStop').onclick = () => this.stopHost();
    $('worldExport').onclick = () => this.exportWorld();
    $('worldImport').onclick = () => $('worldFile').click();
    $('worldFile').onchange = (e) => this.importFile(e.target.files?.[0]);
    $('roomCopy').onclick = () => this.copyLink();
    $('roomJoin').onclick = () => this.join();
    $('roomInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.join();
    });
    $('roomInput').addEventListener('input', (e) => {
      e.target.value = cistiKod(e.target.value);
    });
    if (this.drive.available) {
      $('worldDrive').classList.remove('hidden');
      $('worldDrive').onclick = () => this.openDrive();
    }
    if (!this.env.base) {
      $('tabJoin').disabled = true;
      $('tabJoin').title = 'Spajanje kodom radi kad je igra otvorena s Cloudflarea.';
      $('hostPostavke').classList.add('hidden');
    } else $('tabJavni').classList.remove('hidden');
    // ime svijeta stiže s lobbyjem: zapamti ga uz kod sobe
    this.net.on('lobby', (m) => {
      if (this.bh || this.naJavnom || !this.joinedRoom || m.mode !== 'browser' || m.room !== this.joinedRoom) return;
      zapamtiSobu(this.joinedRoom, { ime: m.serverName });
      this.renderRecent();
    });
    // pas s kojim je igrač zadnji put ušao na taj server
    this.net.on('joined', (m) => {
      if (this.bh || this.naJavnom || !this.joinedRoom) return;
      zapamtiSobu(this.joinedRoom, { pas: m.you?.dogId });
      this.renderRecent();
    });

    try {
      await this.refreshWorlds();
    } catch (err) {
      this.msg('Ovaj preglednik ne dopušta spremanje (privatni način?). Server radi, ali se svijet neće zapamtiti. ' + err.message, true);
    }
    const kod = cistiKod(new URLSearchParams(location.search).get('soba'));
    if (kod && this.env.base) {
      this.tab('join');
      $('roomInput').value = kod;
      this.join();
    } else {
      // tko se zadnji put spajao kod prijatelja, odmah vidi svoje zadnje servere
      if (this.env.base && zadnjiNacin() === 'javni') this.tab('javni');
      else if (this.env.base && zadnjeSobe().length && zadnjiNacin() === 'join') this.tab('join');
      this.ui.setServerState('', 'spremno');
    }
    this.renderRecent(true);
    if (this.env.base) {
      this.ucitajJavne();
      // popis se osvježava samo dok ga netko gleda
      setInterval(() => {
        if (!document.hidden && this.odabrano === 'javni' && !$('lobby').classList.contains('hidden')) this.ucitajJavne();
      }, 30000);
    }
  }

  // ---------------------------------------------------------------- javni serveri
  async ucitajJavne() {
    if (this.ucitavaJavne) return;
    this.ucitavaJavne = true;
    try {
      const r = await fetch(new URL('/api/serveri', this.env.base), { cache: 'no-store' });
      if (!r.ok) throw new Error('popis');
      this.javni = (await r.json()).serveri || [];
      this.javniGreska = false;
    } catch {
      this.javniGreska = true;
    } finally {
      this.ucitavaJavne = false;
    }
    this.renderJavne();
  }

  renderJavne() {
    const radi = (this.javni || []).filter((s) => s.radi).length;
    $('javniBroj').textContent = String(radi);
    $('javniBroj').classList.toggle('hidden', !radi);
    const box = $('javniLista');
    if (!this.javni?.length) {
      box.innerHTML = `<div class="tiny">${this.javniGreska ? 'Popis se sada ne može učitati. Pokušaj malo kasnije.' : this.javni ? 'Trenutno nema javnih servera. Pokreni svoj i odaberi „Svi (javan)”.' : 'Tražim javne servere…'}</div>`;
      return;
    }
    box.innerHTML = this.javni
      .map((s) => {
        const pun = s.radi && s.najvise > 0 && s.igraca >= s.najvise;
        const spojen = this.net.connected && this.naJavnom && this.joinedRoom === s.kod;
        const stanje = !s.radi ? 'trenutno ugašen' : spojen ? 'spojen/a si, uđi u Brod' : pun ? 'pun, pokušaj kasnije' : s.igraca ? 'uđi i igraj s njima' : 'nitko ne igra, budi prvi';
        return `<div class="recentItem"><button class="miniBtn recentGo javniGo${spojen ? ' sel' : ''}" type="button" data-javni="${esc(s.kod)}" ${!s.radi || pun ? 'disabled' : ''}>
            <span class="recentName"><span class="recentDot ${s.radi ? 'on' : 'off'}"></span>${s.istaknut ? '⭐ ' : ''}${esc(s.ime)}</span>
            <span class="recentMeta">${stanje}</span>
            ${s.radi ? `<span class="javniIgraca">👥 ${s.igraca}/${s.najvise}</span>` : ''}
          </button></div>`;
      })
      .join('');
    box.querySelectorAll('[data-javni]').forEach((b) => {
      b.onclick = () => this.naJavni(b.dataset.javni);
    });
  }

  async naJavni(kod) {
    if (this.busy || this.bh) return;
    if (this.net.connected && this.joinedRoom === kod) return this.msg('Već si spojen/a. Odaberi psa i uđi.');
    $('roomInput').value = kod;
    await this.join(this.javni?.find((s) => s.kod === kod) || { kod });
    this.renderJavne();
  }

  /** Povratak na isti server nakon njegova prijelaza na novu verziju. */
  async vrati(kod, javni) {
    this.tab(javni ? 'javni' : 'join');
    $('roomInput').value = kod;
    await this.join(javni ? this.javni?.find((s) => s.kod === kod) || { kod } : null);
  }

  // ---------------------------------------------------------------- postavke servera
  async prikaziPostavke() {
    const w = this.bh ? this.bh.world : await this.selectedWorld().catch(() => null);
    const javno = this.bh ? this.bh.javno : !!w?.javno;
    $('hostJavno').value = javno ? '1' : '0';
    $('hostNajvise').value = String(IZBOR_IGRACA.includes(w?.najvise) ? w.najvise : 0);
    $('hostIme').value = w?.javnoIme || '';
    $('hostIme').placeholder = this.zadanoIme(w);
    $('hostJavnoWrap').classList.toggle('hidden', !javno);
  }

  // „Moj svijet” na popisu ne bi nikome ništa značilo
  zadanoIme(w) {
    const ja = this.env.lokalniRacun?.()?.ime;
    return cistoImeServera(!w || /^(Moj svijet|My world)$/.test(w.name) ? (ja ? `Server: ${ja}` : 'Brodski čopor') : w.name);
  }

  async spremiPostavke(sto) {
    const w = this.bh ? this.bh.world : await this.selectedWorld();
    if (!w) return;
    const javno = $('hostJavno').value === '1';
    let ime = cistoImeServera($('hostIme').value);
    if (ime && (ime.length < 2 || !pristojno(ime))) {
      this.msg('To ime ne može na popis. Odaberi drugo, bez ružnih riječi i podataka za kontakt.', true);
      if (sto === 'hostIme') return;
      ime = '';
    } else this.msg('');
    // odabir „samo s kodom” se pamti samo ako je igrač sam mijenjao tko smije ući
    const o = { najvise: Number($('hostNajvise').value) || 0, ...(sto === 'hostJavno' ? { javno } : {}), ...(javno ? { javnoIme: ime || this.zadanoIme(w) } : {}) };
    $('hostJavnoWrap').classList.toggle('hidden', !javno);
    if (this.bh) await this.bh.postavi(o);
    else await putWorld(Object.assign(w, o));
  }

  javnoStanje(s, tekst) {
    if (!this.bh) return;
    if (s === 'ok') $('hostStatus').textContent = `🌍 Server je na popisu javnih servera kao „${tekst}”.`;
    else if (s === 'kasnije') $('hostStatus').textContent = 'Server će se na popisu pojaviti za nekoliko sekundi.';
    else if (s === 'privatno') $('hostStatus').textContent = 'Server je opet privatan: ulazi se samo s kodom sobe.';
    else if (s === 'ne') this.msg(`${tekst} Server zato radi kao privatan.`, true);
    this.prikaziPostavke();
  }

  // ---------------------------------------------------------------- zadnji serveri
  renderRecent(provjeri = false) {
    const wrap = $('recentWrap');
    const box = $('recentList');
    if (!wrap || !box) return;
    const list = this.env.base ? zadnjeSobe() : [];
    wrap.classList.toggle('hidden', !list.length);
    box.innerHTML = list
      .map((s) => {
        const st = this.sobaStanje.get(s.kod);
        const dot = st ? (st.online ? 'on' : 'off') : '';
        const stanje = st ? (st.online ? 'radi' : 'ugašen') : '';
        const pas = s.pas && DOG_BY_ID[s.pas] ? ` · s psom ${DOG_BY_ID[s.pas].name}` : '';
        const ime = s.ime ? `${esc(s.ime)} · ${esc(s.kod)}` : esc(s.kod);
        return `<div class="recentItem">
          <button class="miniBtn recentGo" type="button" data-kod="${esc(s.kod)}" title="Spoji se na sobu ${esc(s.kod)}">
            <span class="recentName"><span class="recentDot ${dot}"></span>${ime}</span>
            <span class="recentMeta">${[stanje, prijeKoliko(s.zadnje) + pas].filter(Boolean).join(' · ')}</span>
          </button>
          <button class="miniBtn recentDel" type="button" data-del="${esc(s.kod)}" title="Makni s popisa" aria-label="Makni ${esc(s.kod)} s popisa">✕</button>
        </div>`;
      })
      .join('');
    box.querySelectorAll('[data-kod]').forEach((b) => {
      b.onclick = () => {
        if (this.busy || this.bh) return;
        if (this.net.connected && this.joinedRoom === b.dataset.kod) {
          this.msg(`Već si spojen/a na sobu ${b.dataset.kod}. Odaberi psa i uđi.`);
          return;
        }
        $('roomInput').value = b.dataset.kod;
        this.join();
      };
    });
    box.querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = () => {
        zaboraviSobu(b.dataset.del);
        this.renderRecent();
      };
    });
    if (provjeri) this.checkRecent(list);
  }

  // radi li soba sada (ima li host otvorenu karticu ili konzolni server)
  async checkRecent(list) {
    const sada = Date.now();
    const zaProvjeru = list.filter((s) => sada - (this.sobaStanje.get(s.kod)?.t || 0) > 20000);
    if (!zaProvjeru.length) return;
    await Promise.all(
      zaProvjeru.map(async (s) => {
        try {
          const r = await fetch(new URL('/api/soba/' + s.kod, this.env.base), { cache: 'no-store' });
          if (!r.ok) return;
          const j = await r.json();
          this.sobaStanje.set(s.kod, { online: !!j.online, t: Date.now() });
        } catch {
          /* bez stanja */
        }
      })
    );
    this.renderRecent();
  }

  msg(text, bad = false, err = null) {
    const el = $('playMsg');
    el.textContent = text || '';
    el.classList.toggle('bad', !!bad);
    if (err) uzPoruku(el, 'Server i soba', err);
  }

  /** Proba bez računa: igra samo na ovom uređaju, bez sobe za prijatelje. */
  async zaProbu(svijet) {
    if (this.net.connected) this.net.detach();
    this.env.base = '';
    this.env.racunBase = '';
    this.tab('host');
    await this.refreshWorlds(svijet.id);
  }

  /** Uz poruku da server ne prima: jedan klik i igrač igra na svom. */
  ponudiSvoj(el = $('playMsg')) {
    if (this.bh) return;
    const g = document.createElement('button');
    g.type = 'button';
    g.classList.add('miniBtn', 'main');
    g.textContent = '🏠 Igraj na svom serveru';
    g.onclick = () => {
      if (this.net.connected) this.net.detach();
      this.tab('host');
      this.ui.hooks.onJoin?.();
    };
    el.append(' ', g);
  }

  tab(which) {
    if (this.bh) return; // dok server radi, ostaje na svom serveru
    this.odabrano = which;
    $('tabJavni').classList.toggle('sel', which === 'javni');
    $('paneJavni').classList.toggle('hidden', which !== 'javni');
    $('tabHost').classList.toggle('sel', which === 'host');
    $('tabJoin').classList.toggle('sel', which === 'join');
    $('paneHost').classList.toggle('hidden', which !== 'host');
    $('paneJoin').classList.toggle('hidden', which !== 'join');
    this.msg('');
  }

  async refreshWorlds(selectId) {
    let worlds = (await listWorlds()).filter((w) => !w.proba || w.id === selectId);
    if (!worlds.length) worlds = [await createWorld('Moj svijet')];
    const sel = $('worldSelect');
    const keep = selectId || sel.value;
    sel.innerHTML = worlds
      .map((w) => {
        const dogs = Object.keys(w.progress || {}).length;
        return `<option value="${esc(w.id)}">${esc(w.name)} · ${dogs ? dogs + ' ' + (dogs === 1 ? 'pas' : 'psa') : 'novi'}${w.drive?.enabled ? ' · ☁️' : ''}</option>`;
      })
      .join('');
    if (keep && worlds.some((w) => w.id === keep)) sel.value = keep;
    await this.prikaziPostavke();
    return worlds;
  }

  async newWorld() {
    const name = (prompt('Ime novog svijeta:', 'Novi svijet') || '').trim();
    if (!name) return;
    const w = await createWorld(name.slice(0, 40));
    await this.refreshWorlds(w.id);
    this.msg(`Napravljen svijet „${w.name}”.`);
  }

  async selectedWorld() {
    const id = $('worldSelect').value;
    return id ? getWorld(id) : null;
  }

  async exportWorld() {
    const w = this.bh ? this.bh.world : await this.selectedWorld();
    if (!w) return;
    if (this.bh) await this.bh.flush();
    downloadWorld(w);
    this.msg('Svijet je spremljen u datoteku. Na drugom računalu ga učitaj s „📂 Uvezi”.');
  }

  async importFile(file) {
    $('worldFile').value = '';
    if (!file) return;
    try {
      const w = await importWorld(await file.text());
      await this.refreshWorlds(w.id);
      this.msg(`Učitan svijet „${w.name}”.`);
    } catch (err) {
      this.msg(err.message, true, err);
    }
  }

  async startHost() {
    if (this.busy || this.bh) return;
    this.busy = true;
    try {
      let w = await this.selectedWorld();
      if (!w) w = await createWorld('Moj svijet');
      // ako je svijet na Driveu, prvo uzmi noviju verziju (ako je igrač prijavljen)
      if (w.drive?.enabled && w.drive.fileId && this.drive.signedIn) {
        try {
          w = await importWorld(await this.drive.download(w.drive.fileId), w.id);
        } catch {
          /* igra i bez toga */
        }
      }
      this.bh = new BrowserHost({
        world: w,
        base: this.env.base,
        racunBase: this.env.racunBase,
        lokalniRacun: this.env.lokalniRacun,
        version: this.version,
        drive: this.drive,
        onStatus: (s, a, b) => this.hostStatus(s, a, b),
        onPlayers: (list) => this.renderPlayers(list),
        procjena: this.procjena,
        onJavno: (s, tekst) => this.javnoStanje(s, tekst),
      });
      this.bh.start();
      this.net.attach(this.bh.localLink(), 'local');
      $('hostSetup').classList.add('hidden');
      $('hostRunning').classList.remove('hidden');
      $('roomCode').textContent = this.env.base ? w.room : '—';
      $('roomCopy').disabled = !this.env.base;
      $('tabJoin').disabled = true;
      $('tabJavni').disabled = true;
      this.msg('');
      try {
        localStorage.setItem('bs_nacin', 'host');
      } catch {
        /* privatni način rada */
      }
    } catch (err) {
      this.msg('Server se ne može pokrenuti: ' + err.message, true, err);
      this.bh = null;
    } finally {
      this.busy = false;
    }
  }

  // za jedan klik na „Uđi u Brod”: svoj server ili prijateljev, prema odabranoj kartici
  async osiguraj() {
    if (this.odabrano === 'javni') {
      // bez odabira: istaknuti server ako radi, inače onaj s najviše igrača
      if (!this.javni) await this.ucitajJavne();
      const s = this.javni?.find((x) => x.kod === this.joinedRoom && x.radi) || this.javni?.find((x) => x.radi && x.igraca < x.najvise);
      if (s) await this.naJavni(s.kod);
      else {
        this.msg('Svi javni serveri su sada puni ili ugašeni.', true);
        this.ponudiSvoj();
      }
    } else if ($('tabJoin').classList.contains('sel')) await this.join();
    else if (this.bh) this.net.attach(this.bh.localLink(), 'local'); // server još radi, pukla je samo veza
    else await this.startHost();
  }

  hostStatus(s, a, b) {
    const el = $('hostStatus');
    if (s === 'online') {
      this.ui.setServerState('ok', 'tvoj server radi');
      el.textContent = 'Prijatelji se mogu spojiti dok je ova kartica otvorena.';
    } else if (s === 'lokalno') {
      this.ui.setServerState('ok', 'server na ovom računalu');
      el.textContent = 'Igra je otvorena bez Cloudflarea, pa se prijatelji ne mogu spojiti kodom.';
    } else if (s === 'ponovno') {
      this.ui.setServerState('', 'soba se ponovno spaja…');
      el.textContent = 'Igrati možeš odmah. Prijatelji će se moći spojiti kad se poslužitelj javi.';
    } else if (s === 'greska') {
      this.ui.setServerState('bad', 'soba nije dostupna');
      el.innerHTML = `<span class="badText">${esc(a)}</span> Igrati možeš sam/a, ali se prijatelji sada ne mogu spojiti.`;
    } else if (s === 'drive') {
      if (a === 'prijava') {
        el.innerHTML = '☁️ Spremanje na Drive čeka prijavu. <button class="linkBtn" id="driveRelogin" type="button">Prijavi se</button>';
        $('driveRelogin').onclick = async () => {
          try {
            await this.drive.signIn();
            await this.bh?.syncDrive();
          } catch (err) {
            this.msg(err.message, true, err);
          }
        };
      } else if (a === 'ok') {
        el.textContent = `☁️ Spremljeno na Google Drive u ${vrijeme(Date.now())}.`;
      } else {
        el.innerHTML = `<span class="badText">☁️ ${esc(b || 'Drive greška')}</span>`;
      }
    }
  }

  renderPlayers(list) {
    if (!this.bh) return;
    const n = list.length;
    this.ui.setServerState('ok', n <= 1 ? 'tvoj server radi' : `tvoj server · ${n} igrača`);
  }

  roomLink() {
    const u = new URL(location.href);
    u.search = '';
    u.hash = '';
    u.pathname = u.pathname.replace(/^\/en\//, '/'); // prijatelj dobije igru na svom jeziku
    u.searchParams.set('soba', this.bh.world.room);
    return u.toString();
  }

  async copyLink() {
    if (!this.bh) return;
    const link = this.roomLink();
    try {
      await navigator.clipboard.writeText(link);
      this.msg('Link je kopiran. Pošalji ga prijateljima: ' + link);
    } catch {
      this.msg('Pošalji prijateljima: ' + link);
    }
  }

  async stopHost() {
    if (!this.bh) return;
    const bh = this.bh;
    this.bh = null;
    this.net.detach();
    await bh.stop();
    $('hostSetup').classList.remove('hidden');
    $('hostRunning').classList.add('hidden');
    $('tabJoin').disabled = !this.env.base;
    $('tabJavni').disabled = false;
    this.ui.setServerState('', 'server ugašen');
    await this.refreshWorlds(bh.world.id).catch(() => {});
    this.msg('Server je ugašen, svijet je spremljen.');
  }

  // klik na „Uđi u Brod” dok se poveznica još spaja čeka isto spajanje, ne javlja grešku
  // javni: server s popisa javnih servera (bez njega je to prijateljev kod)
  join(javni = null) {
    this.spajanje ??= this.spoji(javni).finally(() => (this.spajanje = null));
    return this.spajanje;
  }

  async spoji(javni) {
    if (this.busy || this.bh) return;
    const kod = cistiKod($('roomInput').value);
    if (!ispravanKod(kod)) {
      this.msg('Kod sobe ima 6 znakova (slova i brojke).', true);
      return;
    }
    this.busy = true;
    $('roomJoin').disabled = true;
    this.ui.setServerState('', 'spajam se…');
    this.msg(javni ? 'Spajam se na javni server…' : 'Spajam se na prijateljev server…');
    try {
      if (this.net.connected) this.net.detach();
      const link = await spojiNaSobu(this.env.base, kod, undefined, !!javni);
      this.net.attach(link, 'rtc');
      this.joinedRoom = kod;
      this.naJavnom = !!javni;
      if (!javni) zapamtiSobu(kod);
      this.sobaStanje.set(kod, { online: true, t: Date.now() });
      try {
        localStorage.setItem('bs_nacin', javni ? 'javni' : 'join');
      } catch {
        /* privatni način rada */
      }
      this.renderRecent();
      this.ui.setServerState('ok', javni ? 'spojen/a na javni server' : 'spojen/a kod prijatelja');
      this.msg(javni ? `Spojen/a na server „${javni.ime || kod}”. Odaberi psa i uđi.` : `Spojen/a na sobu ${kod}. Odaberi psa i uđi.`);
    } catch (err) {
      this.ui.setServerState('bad', 'nije spojeno');
      this.msg(err.message, true, javni ? null : err); // javni server zna nestati s popisa: to nije greška igre
      this.ponudiSvoj();
    } finally {
      this.busy = false;
      $('roomJoin').disabled = false;
    }
  }

  // ---------------------------------------------------------------- Google Drive
  async openDrive() {
    $('driveModal').classList.remove('hidden');
    $('driveMsg').textContent = '';
    await this.renderDrive();
  }

  async renderDrive(files = null) {
    const w = this.bh ? this.bh.world : await this.selectedWorld();
    const body = $('driveBody');
    const on = !!w?.drive?.enabled;
    body.innerHTML = `
      <div class="formRow">${
        on
          ? `<span class="okText">✓ Svijet „${esc(w.name)}” se sprema na tvoj Drive.</span><br><span class="tiny">Zadnje spremanje: ${vrijeme(w.drive.synced)}</span>`
          : `Svijet „${esc(w?.name || '')}” se zasad sprema samo na ovom računalu.`
      }</div>
      <div class="playRow">
        ${on ? '<button id="drvSave" class="miniBtn main" type="button">Spremi sada</button><button id="drvOff" class="miniBtn" type="button">Ne spremaj više</button>' : '<button id="drvOn" class="miniBtn main" type="button">Spremaj na moj Drive</button>'}
        <button id="drvLoad" class="miniBtn" type="button">Učitaj svijet s Drivea</button>
      </div>
      ${files ? `<div class="fileList">${files.length ? files.map((f) => `<button class="miniBtn" data-file="${esc(f.id)}" type="button">📄 ${esc(f.name)} · ${vrijeme(Date.parse(f.modifiedTime))}</button>`).join('') : '<span class="tiny">Na Driveu nema spremljenih svjetova ove igre.</span>'}</div>` : ''}`;
    const say = (t, bad) => {
      $('driveMsg').textContent = t;
      $('driveMsg').className = 'tiny' + (bad ? ' badText' : '');
    };
    const run = (fn) => async () => {
      try {
        await this.drive.signIn();
        await fn();
      } catch (err) {
        say(err.message, true);
      }
    };
    const saveNow = async () => {
      if (this.bh) {
        if (!(await this.bh.syncDrive())) throw new Error('Spremanje na Drive nije uspjelo.');
      } else {
        const cur = await getWorld(w.id);
        const id = await this.drive.upload(cur.name, exportJson(cur), cur.drive?.fileId);
        cur.drive = { ...(cur.drive || {}), enabled: true, fileId: id, synced: Date.now() };
        await putWorld(cur);
      }
    };
    if ($('drvOn'))
      $('drvOn').onclick = run(async () => {
        const target = this.bh ? this.bh.world : await getWorld(w.id);
        target.drive = { ...(target.drive || {}), enabled: true };
        if (!this.bh) await putWorld(target);
        await saveNow();
        say('Spremljeno na Google Drive.');
        await this.refreshWorlds(w.id);
        await this.renderDrive();
      });
    if ($('drvSave'))
      $('drvSave').onclick = run(async () => {
        await saveNow();
        say('Spremljeno na Google Drive.');
        await this.renderDrive();
      });
    if ($('drvOff'))
      $('drvOff').onclick = async () => {
        const target = this.bh ? this.bh.world : await getWorld(w.id);
        target.drive = { ...(target.drive || {}), enabled: false };
        await putWorld(target);
        say('Svijet se više ne sprema na Drive. Datoteka na Driveu ostaje.');
        await this.refreshWorlds(w.id);
        await this.renderDrive();
      };
    $('drvLoad').onclick = run(async () => {
      const list = await this.drive.list();
      await this.renderDrive(list);
      body.querySelectorAll('[data-file]').forEach((b) => {
        b.onclick = run(async () => {
          const text = await this.drive.download(b.dataset.file);
          const nw = await importWorld(text, null);
          nw.drive = { enabled: true, fileId: b.dataset.file, synced: Date.now() };
          await putWorld(nw);
          await this.refreshWorlds(nw.id);
          say(`Učitan svijet „${nw.name}”. Pokreni server i nastavi igrati.`);
          await this.renderDrive();
        });
      });
    });
  }
}
