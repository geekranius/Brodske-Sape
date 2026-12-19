// Lobby: prijava, novi račun i postavke računa (prijenos starog napretka, lozinka, odjava, brisanje).
import { DOGS, DOG_BY_ID } from './content.js';
import { progressSummary } from './hostcore.js';
import { listWorlds, putWorld, parseWorldFile } from './worldstore.js';

const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function datum(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleString('hr-HR', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function opisNapretka(dogId, row) {
  const s = progressSummary(dogId, row);
  if (!s.started) return 'bez napretka';
  return `razina ${s.level}, ${s.questsDone}/${s.questsTotal} questova, ${s.bones} 🦴`;
}

export class RacunPanel {
  constructor({ racun, ui, onChange }) {
    this.racun = racun;
    this.ui = ui;
    this.onChange = onChange || (() => {});
    this.mode = 'prijava';
    this.busy = false;
    this.psi = {}; // dogId → sažetak s računa
  }

  init() {
    $('racunTabPrijava').onclick = () => this.setMode('prijava');
    $('racunTabNovi').onclick = () => this.setMode('novi');
    $('racunForm').onsubmit = (e) => {
      e.preventDefault();
      this.submit();
    };
    $('racunPostavke').onclick = () => this.openModal();
    $('racunZaboravljena').onclick = () => this.forgot();
    this.racun.onChange(() => this.render());
    this.render();
    if (this.racun.signedIn) this.refresh();
  }

  msg(text, bad = false) {
    const el = $('racunMsg');
    el.textContent = text || '';
    el.classList.toggle('bad', !!bad);
  }

  setMode(m) {
    this.mode = m;
    $('racunTabPrijava').classList.toggle('sel', m === 'prijava');
    $('racunTabNovi').classList.toggle('sel', m === 'novi');
    $('racunLozinka2').classList.toggle('hidden', m !== 'novi');
    $('racunEmail').classList.toggle('hidden', m !== 'novi');
    $('racunZaboravljena').classList.toggle('hidden', m === 'novi');
    $('racunNapomena').classList.toggle('hidden', m !== 'novi');
    $('racunLozinka').autocomplete = m === 'novi' ? 'new-password' : 'current-password';
    $('racunGo').textContent = m === 'novi' ? 'Napravi račun' : 'Prijavi se';
    this.msg('');
  }

  render() {
    const on = this.racun.signedIn;
    $('racunOut').classList.toggle('hidden', on);
    $('racunIn').classList.toggle('hidden', !on);
    $('racunImeTxt').textContent = this.racun.ime;
    this.ui.el.playerName.value = on ? this.racun.ime : '';
    if (!on) this.psi = {};
    this.ui.dogProgress = this.psi;
    this.onChange();
  }

  async refresh() {
    if (!this.racun.signedIn) return;
    try {
      const r = await this.racun.me();
      this.psi = r.psi || {};
      this.email = r.racun?.email || '';
      this.render();
      if (!this.email) this.msg('Tvoj račun još nema mail. Dodaj ga u ⚙️ Račun, da možeš dobiti novu lozinku ako je zaboraviš.');
    } catch (err) {
      if (this.racun.signedIn) this.msg(err.message, true);
    }
  }

  async submit() {
    if (this.busy) return;
    const ime = $('racunIme').value.trim();
    const loz = $('racunLozinka').value;
    if (!ime || !loz) return this.msg('Upiši korisničko ime i lozinku.', true);
    if (this.mode === 'novi' && loz !== $('racunLozinka2').value) return this.msg('Lozinke se ne podudaraju.', true);
    const email = $('racunEmail').value.trim();
    if (this.mode === 'novi' && !/^\S+@\S+\.\S+$/.test(email)) return this.msg('Upiši mail (svoj ili od roditelja). Trebat će ako zaboraviš lozinku.', true);
    this.busy = true;
    $('racunGo').disabled = true;
    this.msg(this.mode === 'novi' ? 'Stvaram račun…' : 'Prijavljujem…');
    try {
      if (this.mode === 'novi') await this.racun.register(ime, loz, email);
      else await this.racun.login(ime, loz);
      $('racunLozinka').value = '';
      $('racunLozinka2').value = '';
      $('racunEmail').value = '';
      const novi = this.mode === 'novi';
      this.setMode('prijava');
      this.msg(novi ? `Račun ${this.racun.ime} je spreman. Odaberi psa i uđi u igru.` : '');
      await this.refresh();
    } catch (err) {
      this.msg(err.message, true);
    } finally {
      this.busy = false;
      $('racunGo').disabled = false;
    }
  }

  async forgot() {
    const upis = window.prompt('Upiši korisničko ime ili mail računa. Poslat ćemo ti link za novu lozinku.', $('racunIme').value.trim());
    if (!upis || !upis.trim()) return;
    try {
      const r = await this.racun.forgotPassword(upis.trim());
      this.msg(r.poruka || 'Ako taj račun ima mail, poslali smo link za novu lozinku.');
    } catch (err) {
      this.msg(err.message, true);
    }
  }

  // ------------------------------------------------------------ postavke računa
  modalMsg(text, bad = false) {
    const el = $('racunModalMsg');
    el.textContent = text || '';
    el.classList.toggle('bad', !!bad);
  }

  async openModal() {
    $('racunModal').classList.remove('hidden');
    this.modalMsg('');
    this.renderModal();
    await this.refresh();
    this.renderModal();
  }

  renderModal() {
    const psi = DOGS.map((d) => {
      const s = this.psi[d.id];
      return `<div>${d.emoji || '🐕'} <b>${esc(d.name)}</b>: ${s?.started ? `razina ${s.level}, ${s.questsDone}/${s.questsTotal} questova` : '<span class="tiny">još nije igrano</span>'}</div>`;
    }).join('');
    $('racunBody').innerHTML = `
      <p>Prijavljen/a si kao <b>${esc(this.racun.ime)}</b>. Napredak svakog psa čuva se na računu, pa ga imaš na kojem god serveru igraš.</p>
      <div class="racunDogs">${psi}</div>
      <div class="racunSekcija">
        <h3>📦 Prenesi stari napredak</h3>
        <p class="tiny">Napredak iz vremena prije računa (svijet u ovom pregledniku, izvezeni svijet ili <code>progress.json</code> s Node servera).</p>
        <div class="playRow">
          <button id="racunUvozSvijet" class="miniBtn" type="button">🌍 Iz svijeta u ovom pregledniku</button>
          <button id="racunUvozDatoteka" class="miniBtn" type="button">📂 Iz datoteke</button>
          <input id="racunUvozFile" type="file" accept=".json,application/json" class="hidden" />
        </div>
        <div id="racunUvozLista" class="racunDogs"></div>
      </div>
      <div class="racunSekcija">
        <h3>✉️ Mail za novu lozinku</h3>
        <p class="tiny">${this.email ? `Sada: <b>${esc(this.email)}</b>` : '<span class="badText">Račun nema mail. Bez njega ne možeš sam/a dobiti novu lozinku ako je zaboraviš.</span>'}</p>
        <div class="formRow"><input id="racunNoviEmail" type="email" placeholder="mail (tvoj ili od roditelja)" autocomplete="email" /></div>
        <div class="formRow"><input id="racunEmailLozinka" type="password" placeholder="tvoja lozinka (za potvrdu)" autocomplete="current-password" /></div>
        <button id="racunEmailGo" class="miniBtn" type="button">${this.email ? 'Promijeni mail' : 'Dodaj mail'}</button>
      </div>
      <div class="racunSekcija">
        <h3>🔑 Promijeni lozinku</h3>
        <div class="formRow"><input id="racunStara" type="password" placeholder="stara lozinka" autocomplete="current-password" /></div>
        <div class="formRow"><input id="racunNova" type="password" placeholder="nova lozinka (barem 6 znakova)" autocomplete="new-password" /></div>
        <button id="racunLozinkaGo" class="miniBtn" type="button">Spremi novu lozinku</button>
      </div>
      <div class="racunSekcija playRow">
        <button id="racunOdjava" class="miniBtn" type="button">🚪 Odjavi se</button>
        <button id="racunOdjavaSve" class="miniBtn" type="button">Odjavi sve uređaje</button>
        <button id="racunBrisi" class="miniBtn" type="button">🗑️ Obriši račun</button>
      </div>`;
    $('racunUvozSvijet').onclick = () => this.listLocalWorlds();
    $('racunUvozDatoteka').onclick = () => $('racunUvozFile').click();
    $('racunUvozFile').onchange = (e) => this.importFile(e.target.files?.[0]);
    $('racunLozinkaGo').onclick = () => this.changePassword();
    $('racunEmailGo').onclick = () => this.changeEmail();
    $('racunOdjava').onclick = () => this.logout(false);
    $('racunOdjavaSve').onclick = () => this.logout(true);
    $('racunBrisi').onclick = () => this.deleteAccount();
  }

  // izvori: [{ label, progress, world? }]
  showImportChoices(sources) {
    const list = $('racunUvozLista');
    const rows = [];
    for (const src of sources) {
      for (const [dogId, row] of Object.entries(src.progress || {})) {
        if (!DOG_BY_ID[dogId] || !row?.data) continue;
        rows.push({ src, dogId, row });
      }
    }
    if (!rows.length) {
      list.innerHTML = '<span class="tiny">Tu nema spremljenog napretka pasa.</span>';
      return;
    }
    list.innerHTML = rows
      .map(
        (r, i) =>
          `<button class="miniBtn" type="button" data-i="${i}">${esc(DOG_BY_ID[r.dogId].name)} · igrač ${esc(r.row.name || '?')} · ${esc(opisNapretka(r.dogId, r.row))}${r.row.preuzeo ? ` · <span class="badText">već prenio/la ${esc(r.row.preuzeoIme || 'netko')}</span>` : ''}<br><span class="tiny">${esc(r.src.label)} · ${datum(r.row.updated)}</span></button>`
      )
      .join('');
    list.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => this.importRow(rows[Number(b.dataset.i)])));
  }

  async listLocalWorlds() {
    try {
      const worlds = await listWorlds();
      if (!worlds.length) return this.modalMsg('U ovom pregledniku nema spremljenih svjetova.');
      this.showImportChoices(worlds.map((w) => ({ label: `svijet „${w.name}”`, progress: w.progress, world: w })));
    } catch (err) {
      this.modalMsg(err.message, true);
    }
  }

  async importFile(file) {
    if (!file) return;
    try {
      const parsed = parseWorldFile(await file.text());
      this.showImportChoices([{ label: `datoteka ${file.name}`, progress: parsed.progress }]);
    } catch (err) {
      this.modalMsg(err.message, true);
    } finally {
      $('racunUvozFile').value = '';
    }
  }

  async importRow({ src, dogId, row }) {
    const dog = DOG_BY_ID[dogId].name;
    const cur = this.psi[dogId];
    const q = cur?.started
      ? `Na računu već imaš napredak psa ${dog} (razina ${cur.level}, ${cur.questsDone} questova). Zamijeniti ga starim napretkom (${opisNapretka(dogId, row)})?`
      : `Prenijeti napredak psa ${dog} (${opisNapretka(dogId, row)}) na račun ${this.racun.ime}?`;
    if (!window.confirm(q)) return;
    try {
      await this.racun.importDog(dogId, row.data);
      if (src.world) {
        // u svijetu zapamti da je ovaj napredak prenesen (ne nudi se drugima)
        row.preuzeo = this.racun.state.id;
        row.preuzeoIme = this.racun.ime;
        await putWorld(src.world).catch(() => {});
      }
      this.modalMsg(`✓ Napredak psa ${dog} je na tvom računu.`);
      await this.refresh();
      this.renderModal();
    } catch (err) {
      this.modalMsg(err.message, true);
    }
  }

  async changeEmail() {
    try {
      const r = await this.racun.setEmail($('racunNoviEmail').value.trim(), $('racunEmailLozinka').value);
      this.email = r.email;
      this.renderModal();
      this.modalMsg('✓ Mail je spremljen. Poslali smo poruku na tu adresu.');
    } catch (err) {
      this.modalMsg(err.message, true);
    }
  }

  async changePassword() {
    try {
      await this.racun.changePassword($('racunStara').value, $('racunNova').value);
      this.modalMsg('✓ Lozinka je promijenjena. Drugi uređaji su odjavljeni.');
      $('racunStara').value = '';
      $('racunNova').value = '';
    } catch (err) {
      this.modalMsg(err.message, true);
    }
  }

  async logout(svugdje) {
    await this.racun.logout(svugdje);
    $('racunModal').classList.add('hidden');
    this.msg(svugdje ? 'Odjavljen/a si sa svih uređaja.' : 'Odjavljen/a si.');
  }

  async deleteAccount() {
    const loz = window.prompt(`Brisanje računa ${this.racun.ime} briše i napredak svih pasa na njemu. To se ne može vratiti.\n\nZa potvrdu upiši svoju lozinku:`);
    if (!loz) return;
    try {
      await this.racun.deleteAccount(loz);
      $('racunModal').classList.add('hidden');
      this.msg('Račun je obrisan.');
    } catch (err) {
      this.modalMsg(err.message, true);
    }
  }
}
