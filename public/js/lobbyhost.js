// Lobby: pokreni svoj server u pregledniku ili se spoji kodom sobe na prijateljev.
import { BrowserHost } from './browserhost.js';
import { spojiNaSobu, cistiKod, ispravanKod } from './rtc.js';
import { listWorlds, createWorld, getWorld, putWorld, downloadWorld, importWorld, exportJson } from './worldstore.js';
import { Drive } from './drive.js';

const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function vrijeme(ts) {
  if (!ts) return 'nikad';
  return new Date(ts).toLocaleString('hr-HR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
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
  }

  async init() {
    $('playPanel').classList.remove('hidden');
    $('tabHost').onclick = () => this.tab('host');
    $('tabJoin').onclick = () => this.tab('join');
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
    }
    window.addEventListener('beforeunload', (e) => {
      if (this.bh && this.bh.guestCount > 1) {
        e.preventDefault();
        e.returnValue = '';
      }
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
      this.ui.setServerState('', 'pokreni server ili upiši kod');
    }
  }

  msg(text, bad = false) {
    const el = $('playMsg');
    el.textContent = text || '';
    el.classList.toggle('bad', !!bad);
  }

  tab(which) {
    if (this.bh) return; // dok server radi, ostaje na svom serveru
    $('tabHost').classList.toggle('sel', which === 'host');
    $('tabJoin').classList.toggle('sel', which === 'join');
    $('paneHost').classList.toggle('hidden', which !== 'host');
    $('paneJoin').classList.toggle('hidden', which !== 'join');
    this.msg('');
  }

  async refreshWorlds(selectId) {
    let worlds = await listWorlds();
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
      this.msg(err.message, true);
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
        version: this.version,
        drive: this.drive,
        onStatus: (s, a, b) => this.hostStatus(s, a, b),
        onPlayers: (list) => this.renderPlayers(list),
      });
      this.bh.start();
      this.net.attach(this.bh.localLink(), 'local');
      $('hostSetup').classList.add('hidden');
      $('hostRunning').classList.remove('hidden');
      $('roomCode').textContent = this.env.base ? w.room : '—';
      $('roomCopy').disabled = !this.env.base;
      $('tabJoin').disabled = true;
      this.msg('');
    } catch (err) {
      this.msg('Server se ne može pokrenuti: ' + err.message, true);
      this.bh = null;
    } finally {
      this.busy = false;
    }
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
            this.msg(err.message, true);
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
    this.ui.setServerState('', 'server ugašen');
    await this.refreshWorlds(bh.world.id).catch(() => {});
    this.msg('Server je ugašen, svijet je spremljen.');
  }

  async join() {
    if (this.busy || this.bh) return;
    const kod = cistiKod($('roomInput').value);
    if (!ispravanKod(kod)) {
      this.msg('Kod sobe ima 6 znakova (slova i brojke).', true);
      return;
    }
    this.busy = true;
    $('roomJoin').disabled = true;
    this.ui.setServerState('', 'spajam se…');
    this.msg('Spajam se na prijateljev server…');
    try {
      if (this.net.connected) this.net.detach();
      const link = await spojiNaSobu(this.env.base, kod);
      this.net.attach(link, 'rtc');
      this.joinedRoom = kod;
      this.ui.setServerState('ok', 'spojen/a kod prijatelja');
      this.msg(`Spojen/a na sobu ${kod}. Odaberi psa i uđi.`);
    } catch (err) {
      this.ui.setServerState('bad', 'nije spojeno');
      this.msg(err.message, true);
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
