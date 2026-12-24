// Lobby: prijava, novi račun i postavke računa (prijenos starog napretka, lozinka, odjava, brisanje).
import { PORUKE_BEZ } from './posluzitelj.js';
import { uzPoruku } from './greske.js';
import { DOGS, DOG_BY_ID } from './content.js';
import { progressSummary } from './hostcore.js';
import { trajanjeTekst, vrijemeRacuna } from './vrijeme.js';
import { listWorlds, putWorld, parseWorldFile } from './worldstore.js';
import { prenesiProbu, svijetProbe } from './proba.js';
import { Drive } from './drive.js';
import { pawAppLink } from './ui.js';
import { LOKALNO } from './jezik.js';
import { naMomJeziku } from './poruke.js';
import { zapamtiUpisano } from './upisano.js';

const DRIVE_KEY = 'bs_racun_drive';

// most prema aplikaciji Šapa po šapa na istom uređaju (paw-to-paw.com/most.html u skrivenom okviru)
let mostOkvir = null;
let mostBroj = 0;
function mostAplikacije(t, podaci = {}, cekaj = 20000) {
  if (!mostOkvir) {
    mostOkvir = document.createElement('iframe');
    mostOkvir.src = PAW_URL + '/most.html';
    mostOkvir.title = 'Šapa po šapa';
    mostOkvir.setAttribute('aria-hidden', 'true');
    mostOkvir.style.cssText = 'position:absolute;width:1px;height:1px;border:0;opacity:0;pointer-events:none;left:-9999px';
    document.body.appendChild(mostOkvir);
  }
  const n = ++mostBroj;
  const izvor = new URL(PAW_URL).origin;
  return new Promise((res, rej) => {
    let ponovi = 0;
    const kraj = (fn, v) => {
      clearTimeout(rok);
      clearInterval(ponovi);
      window.removeEventListener('message', slusaj);
      fn(v);
    };
    const slusaj = (e) => {
      if (e.origin !== izvor || e.source !== mostOkvir.contentWindow || e.data?.most !== 'paw-to-paw' || e.data.n !== n) return;
      kraj(res, e.data);
    };
    const rok = setTimeout(() => kraj(rej, new Error('Aplikacija se ne javlja.')), cekaj);
    window.addEventListener('message', slusaj);
    const salji = () => mostOkvir.contentWindow?.postMessage({ ...podaci, t, n }, izvor);
    // okvir se možda još učitava: šalji ponovno dok ne odgovori (samo upit, povezivanje jednom)
    salji();
    if (t === 'psi') ponovi = setInterval(salji, 1000);
  });
}
// aplikacija Šapa po šapa (Paw to Paw): briga o psu, šetnje, trening; povezuje se s igrom kodom
export const PAW_URL = 'https://paw-to-paw.com';
const DRIVE_GAP = 5 * 60 * 1000;
function driveState() {
  try {
    return JSON.parse(localStorage.getItem(DRIVE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
function setDriveState(s) {
  try {
    localStorage.setItem(DRIVE_KEY, JSON.stringify(s));
  } catch {}
}

const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function datum(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleString(LOKALNO, { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function opisNapretka(dogId, row) {
  const s = progressSummary(dogId, row);
  if (!s.started) return 'bez napretka';
  return `razina ${s.level}, ${s.questsDone}/${s.questsTotal} questova, ${s.bones} 🦴`;
}

function igraoOvdje() {
  try {
    return !!localStorage.getItem('bs_dog');
  } catch {
    return false;
  }
}

export class RacunPanel {
  constructor({ racun, ui, onChange, googleClientId, onMojPas, onBezRacuna, onProba }) {
    this.onProba = onProba;
    this.onBezRacuna = onBezRacuna;
    this.racun = racun;
    this.onMojPas = onMojPas || (() => {});
    this.drive = new Drive(googleClientId);
    this.driveLast = 0;
    // kopija na Google Drive nakon spremanja na račun (samo dok je Google prijava aktivna, bez skočnih prozora)
    racun.onSaved = () => this.autoDrive();
    racun.onGameEnd = () => this.autoDrive(true);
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
    $('racunZajednica').onchange = (e) => $('racunOdraslaWrap').classList.toggle('hidden', !e.target.checked);
    // tko na ovom uređaju još nije igrao, vjerojatno nema račun
    if (!this.racun.signedIn && !igraoOvdje()) this.setMode('novi');
    this.racun.onChange(() => this.render());
    this.pripremiProbu();
    this.render();
    // proba koja prošli put nije stigla na račun
    if (this.racun.signedIn) this.refresh().then(async (ima) => {
      const proba = ima && (await this.preuzmiProbu());
      if (proba) this.msg('✓ ' + proba);
    });
  }

  /** Gumb za igru bez računa. Tko dolazi prijatelju u sobu, treba račun, pa mu se ne nudi. */
  async pripremiProbu() {
    const upit = new URLSearchParams(location.search);
    if (!this.onProba || upit.has('soba')) return;
    $('probaBox').classList.remove('hidden');
    $('probaGo').onclick = () => this.onProba();
    const w = await svijetProbe().catch(() => null);
    if (!w || this.racun.signedIn) return;
    $('probaGo').textContent = '🐾 Nastavi bez računa';
    $('probaOpis').textContent = 'Napredak je samo na ovom uređaju. Napravi račun i prelazi na njega.';
    // iz igre je odabrao „Napravi račun”
    if (upit.has('racun')) {
      this.setMode('novi');
      $('probaBox').classList.add('hidden');
      this.msg('Napravi račun, a dosadašnji napredak ide s tobom.');
      $('racunIme').focus();
    }
  }

  /** Nakon prijave: napredak iz probe ide na račun. */
  async preuzmiProbu() {
    try {
      const psi = await prenesiProbu(this.racun, this.psi);
      if (!psi.length) return '';
      await this.refresh();
      return `Napredak iz probe je na računu (${psi.map((id) => DOG_BY_ID[id]?.name || id).join(', ')}).`;
    } catch (err) {
      this.msg('Napredak iz probe još nije prenesen. Ostaje na ovom uređaju, a prenijet će se kad se ponovno prijaviš.', true, err.nedostupan ? null : err);
      return null;
    }
  }

  msg(text, bad = false, err = null) {
    const el = $('racunMsg');
    el.textContent = text || '';
    el.classList.toggle('bad', !!bad);
    if (err) uzPoruku(el, 'Račun', err);
  }

  setMode(m) {
    this.mode = m;
    $('racunTabPrijava').classList.toggle('sel', m === 'prijava');
    $('racunTabNovi').classList.toggle('sel', m === 'novi');
    $('racunLozinka2').classList.toggle('hidden', m !== 'novi');
    $('racunEmail').classList.toggle('hidden', m !== 'novi');
    $('racunTjednoWrap').classList.toggle('hidden', m !== 'novi');
    $('racunZajednicaWrap').classList.toggle('hidden', m !== 'novi');
    $('racunOdraslaWrap').classList.toggle('hidden', m !== 'novi' || !$('racunZajednica').checked);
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
      this.tjedno = !!r.racun?.tjedno;
      this.zajednica = r.racun?.zajednica || 0;
      this.odrasla = r.racun?.odrasla;
      this.render();
      if (!this.email) this.msg('Tvoj račun još nema mail. Dodaj ga u ⚙️ Račun, da možeš dobiti novu lozinku ako je zaboraviš.');
      return true; // popis pasa je stvarno s računa
    } catch (err) {
      if (!this.racun.signedIn) return;
      if (!err.nedostupan) return this.msg(err.message, true, err);
      this.psi = this.racun.sazeciSUredaja();
      this.render();
      this.msg(PORUKE_BEZ.lobi(Object.keys(this.psi).length > 0));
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
      const zajednica = $('racunZajednica').checked;
      let mail = true;
      if (this.mode === 'novi') ({ mail = true } = await this.racun.register(ime, loz, email, { tjedno: $('racunTjedno').checked, zajednica, odrasla: $('racunOdrasla').checked }));
      else await this.racun.login(ime, loz);
      $('racunLozinka').value = '';
      $('racunLozinka2').value = '';
      $('racunEmail').value = '';
      this.ui.showError(''); // „Prijavi se ili napravi račun” je upravo riješeno
      const novi = this.mode === 'novi';
      this.setMode('prijava');
      this.msg(novi ? `Račun ${this.racun.ime} je spreman. Odaberi psa i uđi u igru.` : '');
      const proba = (await this.refresh()) && (await this.preuzmiProbu());
      if (proba) this.msg('✓ ' + proba);
      if (novi) this.showWelcome(zajednica, mail ? email : '');
    } catch (err) {
      this.msg(err.message, true, err.nedostupan ? null : err);
      if (err.nedostupan || err.status === 429) this.ponudiBezRacuna();
    } finally {
      this.busy = false;
      $('racunGo').disabled = false;
    }
  }

  /** Kad se račun sada ne može otvoriti, igrač ne smije ostati pred vratima. */
  ponudiBezRacuna() {
    const g = document.createElement('button');
    g.type = 'button';
    g.classList.add('miniBtn', 'main');
    g.textContent = '🐾 Igraj bez računa';
    g.onclick = () => this.onBezRacuna();
    $('racunMsg').append(' ', g);
  }

  async forgot() {
    const upis = window.prompt('Upiši korisničko ime ili mail računa. Poslat ćemo ti link za novu lozinku.', $('racunIme').value.trim());
    if (!upis || !upis.trim()) return;
    try {
      const r = await this.racun.forgotPassword(upis.trim());
      this.msg(naMomJeziku(r.poruka) || 'Ako taj račun ima mail, poslali smo link za novu lozinku.');
    } catch (err) {
      this.msg(err.message, true, err);
    }
  }

  // ------------------------------------------------------------ dobrodošlica i Šapa po šapa
  showWelcome(zajednica, email) {
    $('dobrodosliBody').innerHTML = `
      <p>Račun <b>${esc(this.racun.ime)}</b> je spreman. Napredak svakog psa sprema se na njega, na kojem god serveru igraš.</p>
      ${email ? `<p class="tiny">✉️ Na <b>${esc(email)}</b> smo poslali ${zajednica ? '<b>mail za potvrdu Zajednice</b> (klikni „Potvrđujem”; ako je igrač mlađi od 16, potvrđuje roditelj)' : 'poruku dobrodošlice'}. Pogledaj i neželjenu poštu.</p>` : ''}
      <div class="playRow"><button id="dobIgraj" class="miniBtn main" type="button">🐾 Odaberi psa i igraj</button></div>
      ${this.pawHtml('dob')}`;
    this.bindPaw('dob');
    $('dobIgraj').onclick = () => $('dobrodosliModal').classList.add('hidden');
    $('dobrodosliModal').classList.remove('hidden');
  }

  pawHtml(k) {
    const opts = DOGS.filter((d) => d.id !== 'moj').map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('');
    return `<div class="pawPromo">
      <h3>🐶 Imaš psa? Poveži igru sa Šapa po šapa</h3>
      <p class="tiny" style="color:inherit"><a href="${PAW_URL}" target="_blank" rel="noopener">Šapa po šapa</a> je besplatna aplikacija za brigu o psu (šetnje, trening, zdravlje). Povezani pas u igri dobiva <b>XP i kosti</b> za sve što s njim radiš u stvarnosti.</p>
      <ol>
        <li>Odaberi psa: <b>📸 Moj pas</b> = tvoj pas iz aplikacije (ime, pasmina i izgled), ili bilo kojeg psa iz igre.</li>
        <li>Dodirni <b>📱 Poveži s aplikacijom</b> i odaberi svog psa. Ako je aplikacija na ovom uređaju, sve se poveže odmah, bez otvaranja aplikacije.</li>
      </ol>
      <div class="playRow"><select id="${k}PawPas"><option value="moj">📸 Moj pas (iz aplikacije)</option>${opts}</select><button id="${k}PawApp" class="miniBtn main" type="button">📱 Poveži s aplikacijom</button></div>
      <p class="tiny" style="color:inherit">Aplikacija je na drugom uređaju ili je nemaš? <button id="${k}PawKod" class="linkBtn" type="button" style="margin:0;font-size:inherit">Pokaži kod</button> pa ga upiši u aplikaciji: <b>Više → Brodske Šape → Poveži s igrom</b>.</p>
      <p class="tiny" style="color:inherit">Dosadašnji XP iz aplikacije jednom postaje XP i kosti u igri (1 XP = 1 XP i ½ 🦴, najviše 3000 XP i 1500 🦴), a poslije svaki novi XP stiže sam.</p>
      <div id="${k}PawOut"></div>
    </div>`;
  }

  bindPaw(k) {
    const sel = $(k + 'PawPas');
    try {
      const last = localStorage.getItem('bs_dog');
      if (last && DOG_BY_ID[last]) sel.value = last;
    } catch {}
    const pokazi = async (app) => {
      const out = $(k + 'PawOut');
      out.innerHTML = '<span class="tiny">Tražim kod…</span>';
      try {
        const r = await this.racun.linkCodeFor(sel.value);
        const mins = Math.max(1, Math.round((r.expires - Date.now()) / 60000));
        const url = pawAppLink(r.code, this.racun.base);
        out.innerHTML = `${app ? `<p class="tiny" style="color:inherit">Aplikacija Šapa po šapa nije pronađena u ovom pregledniku. <a href="${esc(url)}" target="_blank" rel="noopener"><b>📱 Otvori aplikaciju i poveži</b></a> ili upiši kod na drugom uređaju.</p>` : ''}
          <div class="pawCode">${esc(r.code.slice(0, 3))} ${esc(r.code.slice(3))}</div>
          <p class="tiny" style="color:inherit">Kod za drugi uređaj: u aplikaciji <b>Više → Brodske Šape → Poveži s igrom</b>. Vrijedi ${mins} min.${r.linked ? ' Ovaj pas je već povezan; novi kod dodaje još jedan uređaj.' : ''}</p>
          <p class="tiny" id="${k}PawStanje" style="color:inherit">⏳ Čekam potvrdu u aplikaciji…</p>`;
        this.cekajVezu(k, sel.value, r.expires, r.linked);
      } catch (err) {
        out.innerHTML = `<span class="badText">${esc(err.message)}</span>`;
      }
    };
    // aplikacija na ovom uređaju: igra u skrivenom okviru vidi njezine pse i poveže ih bez otvaranja aplikacije
    const izravno = async () => {
      const out = $(k + 'PawOut');
      out.innerHTML = '<span class="tiny">Tražim aplikaciju Šapa po šapa na ovom uređaju…</span>';
      const psi = await mostAplikacije('psi').then((m) => m?.psi || [], () => []);
      if (!psi.length) return pokazi(true);
      const gdje = sel.value === 'moj' ? 'kao 📸 Moj pas' : `s psom ${esc(DOG_BY_ID[sel.value]?.name || sel.value)}`;
      out.innerHTML = `<p class="tiny" style="color:inherit">Na ovom uređaju imaš Šapa po šapa. Kojeg psa povezujem ${gdje}?</p>
        <div class="playRow" style="flex-wrap:wrap">${psi.map((p) => `<button class="miniBtn" type="button" data-most="${esc(p.id)}">🐶 ${esc(p.ime)}${p.pasmina ? ` · ${esc(p.pasmina)}` : ''} · ${Number(p.xp) || 0} XP${p.povezan ? ' · povezan' : ''}</button>`).join('')}</div>
        <p class="tiny" style="color:inherit">Igra dobije ime, spol, pasminu, izgled i XP psa iz aplikacije. <button id="${k}PawDrugi" class="linkBtn" type="button" style="margin:0;font-size:inherit">Aplikacija je na drugom uređaju?</button></p>`;
      $(k + 'PawDrugi').onclick = () => pokazi(false);
      out.querySelectorAll('[data-most]').forEach((b) => {
        b.onclick = async () => {
          out.querySelectorAll('button').forEach((x) => (x.disabled = true));
          try {
            const r = await this.racun.linkCodeFor(sel.value);
            const m = await mostAplikacije('povezi', { id: b.dataset.most, kod: r.code }, 20000);
            if (m?.t !== 'povezano') throw new Error(m?.poruka || 'Povezivanje nije uspjelo.');
            const im = m.imported;
            out.innerHTML = `<p class="tiny okText">✅ <b>${esc(m.ime)}</b> je povezan${sel.value === 'moj' ? ' i stigao je u igru kao 📸 Moj pas' : ''}.${im ? ` Kad uđeš u igru čeka te <b>+${im.xp} XP i +${im.bones} 🦴</b> iz aplikacije.` : ''} Novi XP iz aplikacije stiže sam.</p>`;
            if (sel.value === 'moj') this.onMojPas();
          } catch (err) {
            out.innerHTML = `<span class="badText">${esc(err.message)}</span>`;
          }
        };
      });
    };
    $(k + 'PawApp').onclick = () => izravno();
    $(k + 'PawKod').onclick = () => pokazi(false);
  }

  // dok je kod otvoren, provjerava je li ga aplikacija upisala (za „Moj pas” odmah preuzme psa iz aplikacije)
  cekajVezu(k, dogId, istice, bio) {
    clearTimeout(this.vezaTimer);
    const kraj = Math.min(istice || 0, Date.now() + 10 * 60_000);
    let prije = null;
    const korak = async () => {
      const el = $(k + 'PawStanje');
      if (!el || Date.now() > kraj) return;
      try {
        const r = await this.racun.api('/api/racun/most', { dogId, radnja: 'sync' });
        const n = Array.isArray(r.rewards) ? r.rewards.length : 0;
        if (prije === null) prije = n;
        if ((r.linked && !bio) || n > prije) {
          const uvoz = (r.rewards || []).find((x) => x?.kind === 'uvoz');
          el.innerHTML = `✅ <b>Povezano!</b>${dogId === 'moj' ? ' Tvoj pas iz aplikacije je stigao u igru (📸 Moj pas).' : ''}${uvoz ? ` Kad uđeš u igru čeka te <b>+${uvoz.xp} XP i +${uvoz.bones} 🦴</b> iz aplikacije.` : ''}`;
          if (dogId === 'moj') this.onMojPas();
          return;
        }
      } catch {
        /* pokušaj ponovno */
      }
      this.vezaTimer = setTimeout(korak, 4000);
    };
    this.vezaTimer = setTimeout(korak, 3000);
  }

  zajednicaHtml() {
    const z = this.zajednica || 0;
    const stanje =
      z === 2
        ? '<span class="okText">✓ Član/ica si Zajednice Brodskih šapa.</span>'
        : z === 1
          ? '⏳ Čeka potvrdu: otvori mail i klikni „Potvrđujem” (za mlađe od 16 potvrđuje roditelj).'
          : 'Novosti iz igre, nagrade, bonovi i obavijesti o azilima i psima za udomljavanje. Šaljemo na mail računa, uz tvoj pristanak.';
    return `<div class="racunSekcija">
      <h3>📬 Zajednica Brodskih šapa</h3>
      <p class="tiny" style="color:inherit">${stanje}</p>
      ${
        z === 0
          ? `<label class="racunCheck sub"><input id="racunZajOdrasla" type="checkbox" /> Imam 16 ili više godina (inače pristanak daje roditelj)</label>
             <button id="racunZajGo" class="miniBtn" type="button" ${this.email ? '' : 'disabled title="Prvo dodaj mail"'}>📬 Pridruži se</button>`
          : `<div class="playRow">${z === 1 ? '<button id="racunZajPonovi" class="miniBtn" type="button">Pošalji mail ponovno</button>' : ''}<button id="racunZajIzlaz" class="miniBtn" type="button">Izađi iz Zajednice</button></div>`
      }
    </div>`;
  }

  async setCommunity(da, odrasla) {
    try {
      const r = await this.racun.setCommunity(da, odrasla);
      this.zajednica = r.zajednica;
      if (da) this.odrasla = odrasla;
      this.renderModal();
      this.modalMsg(da ? '✓ Poslali smo mail za potvrdu. Pogledaj i neželjenu poštu.' : 'Izašao/la si iz Zajednice. Račun i napredak ostaju.');
    } catch (err) {
      this.modalMsg(err.message, true, err);
    }
  }

  // ------------------------------------------------------------ postavke računa
  modalMsg(text, bad = false, err = null) {
    const el = $('racunModalMsg');
    el.textContent = text || '';
    el.classList.toggle('bad', !!bad);
    if (err) uzPoruku(el, 'Račun', err);
  }

  async openModal() {
    $('racunModal').classList.remove('hidden');
    this.modalMsg('');
    // novi račun počinje praznim prozorom, a lozinke se ne vraćaju ni istom
    if (this.prozorZa !== this.racun.ime) $('racunBody').innerHTML = '';
    this.prozorZa = this.racun.ime;
    for (const p of $('racunBody').querySelectorAll('[type="password"]')) p.value = '';
    this.renderModal();
    await this.refresh();
    this.renderModal();
  }

  renderModal() {
    // prozor se crta iznova i nakon odgovora servera: upisano, popis za prijenos i kod za aplikaciju ostaju
    const vrati = zapamtiUpisano($('racunBody'));
    const ostaje = ['racunUvozLista', 'modPawOut'].map((id) => $(id)).filter((x) => x?.childElementCount);
    const psi = DOGS.map((d) => {
      const s = this.psi[d.id];
      return `<div>${d.emoji || '🐕'} <b>${esc(d.name)}</b>: ${s?.started ? `razina ${s.level}, ${s.questsDone}/${s.questsTotal} questova${s.stats?.igraSec ? `, igrano ${trajanjeTekst(s.stats.igraSec)}` : ''}` : '<span class="tiny">još nije igrano</span>'}</div>`;
    }).join('');
    const v = vrijemeRacuna(this.psi);
    const igrano = v.sec ? `<p id="racunVrijeme">⏱️ Vrijeme igranja: <b>${trajanjeTekst(v.sec)}</b>${v.od ? ` <span class="tiny">(broji se od ${new Date(v.od).toLocaleDateString(LOKALNO)})</span>` : ''}</p>` : '';
    $('racunBody').innerHTML = `
      <p>Prijavljen/a si kao <b>${esc(this.racun.ime)}</b>. Napredak svakog psa čuva se na računu, pa ga imaš na kojem god serveru igraš.</p>
      ${igrano}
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
      ${this.email ? `<label class="racunCheck"><input id="racunTjednoSet" type="checkbox" data-ziv ${this.tjedno ? 'checked' : ''} /> Šalji tjedni pregled napretka na mail</label>` : ''}
      ${this.zajednicaHtml()}
      <div class="racunSekcija">${this.pawHtml('mod')}</div>
      ${
        this.drive.available
          ? `<div class="racunSekcija">
        <h3>☁️ Kopija na Google Drive</h3>
        <p class="tiny">Napredak svih pasa s računa sprema se i na tvoj Google Drive (igra vidi samo svoje datoteke). ${this.driveInfo()}</p>
        <label class="racunCheck"><input id="racunDriveAuto" type="checkbox" data-ziv ${this.driveOn() ? 'checked' : ''} /> Spremaj automatski dok igram (svakih 5 min i na kraju igre)</label>
        <div class="playRow">
          <button id="racunDriveSave" class="miniBtn" type="button">☁️ Spremi kopiju sada</button>
          <button id="racunDriveLoad" class="miniBtn" type="button">📥 Vrati s Drivea</button>
          <button id="racunFileSave" class="miniBtn" type="button">💾 Preuzmi kopiju</button>
        </div>
      </div>`
          : ''
      }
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
    for (const x of ostaje) $(x.id).replaceWith(x);
    $('racunUvozSvijet').onclick = () => this.listLocalWorlds();
    $('racunUvozDatoteka').onclick = () => $('racunUvozFile').click();
    $('racunUvozFile').onchange = (e) => this.importFile(e.target.files?.[0]);
    $('racunLozinkaGo').onclick = () => this.changePassword();
    $('racunEmailGo').onclick = () => this.changeEmail();
    this.bindPaw('mod');
    vrati();
    if ($('racunZajGo')) $('racunZajGo').onclick = () => this.setCommunity(true, $('racunZajOdrasla').checked);
    if ($('racunZajPonovi')) $('racunZajPonovi').onclick = () => this.setCommunity(true, !!this.odrasla);
    if ($('racunZajIzlaz')) $('racunZajIzlaz').onclick = () => this.setCommunity(false);
    if ($('racunTjednoSet')) $('racunTjednoSet').onchange = (e) => this.setWeekly(e.target.checked);
    if ($('racunDriveSave')) {
      $('racunDriveSave').onclick = () => this.driveSave(true);
      $('racunDriveLoad').onclick = () => this.driveLoad();
      $('racunDriveAuto').onchange = (e) => this.driveAuto(e.target.checked);
    }
    $('racunFileSave') && ($('racunFileSave').onclick = () => this.fileSave());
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
      this.modalMsg(err.message, true, err);
    }
  }

  async importFile(file) {
    if (!file) return;
    try {
      const parsed = parseWorldFile(await file.text());
      this.showImportChoices([{ label: `datoteka ${file.name}`, progress: parsed.progress }]);
    } catch (err) {
      this.modalMsg(err.message, true, err);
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
      this.modalMsg(err.message, true, err);
    }
  }

  async setWeekly(da) {
    try {
      await this.racun.setWeekly(da);
      this.tjedno = da;
      this.modalMsg(da ? '✓ Tjedni pregled je uključen.' : '✓ Tjedni pregled je isključen.');
    } catch (err) {
      this.modalMsg(err.message, true, err);
    }
  }

  // ------------------------------------------------------------ Google Drive
  driveOn() {
    const d = driveState();
    return d.racun === this.racun.state?.id && !!d.auto;
  }
  driveInfo() {
    const d = driveState();
    if (d.racun !== this.racun.state?.id || !d.synced) return '';
    return `Zadnja kopija: ${datum(d.synced)}.`;
  }
  async backupJson() {
    const r = await this.racun.exportAll();
    // isti oblik kao izvoz svijeta, pa se može i uvesti kao svijet
    return JSON.stringify({ format: 'brodske-sape-svijet', v: 1, name: `Račun ${r.ime}`, racun: r.ime, progress: r.psi, exported: Date.now() }, null, 1);
  }
  async driveSave(fromClick = false) {
    try {
      if (fromClick) await this.drive.signIn();
      if (!this.drive.signedIn) return false;
      const d = driveState();
      const same = d.racun === this.racun.state?.id;
      const id = await this.drive.upload(`Račun ${this.racun.ime}`, await this.backupJson(), same ? d.fileId : null);
      setDriveState({ ...(same ? d : {}), racun: this.racun.state.id, fileId: id, synced: Date.now(), auto: same ? d.auto : false });
      this.driveLast = Date.now();
      if (fromClick) {
        this.modalMsg('✓ Kopija napretka je na tvom Google Driveu.');
        this.renderModal();
      }
      return true;
    } catch (err) {
      if (fromClick) this.modalMsg(err.message, true, err);
      return false;
    }
  }
  async driveAuto(on) {
    if (on) {
      const ok = await this.driveSave(true);
      if (!ok) return this.renderModal();
    }
    setDriveState({ ...driveState(), racun: this.racun.state.id, auto: on });
    this.modalMsg(on ? '✓ Napredak će se spremati i na Drive dok igraš.' : 'Automatsko spremanje na Drive je isključeno.');
  }
  async autoDrive(force = false) {
    if (!this.racun.signedIn || !this.driveOn()) return;
    if (!force && Date.now() - this.driveLast < DRIVE_GAP) return;
    if (!this.drive.signedIn) {
      // Google prijava traje sat vremena; nova traži klik
      if (force) this.msg('☁️ Kopija na Google Drive čeka prijavu: ⚙️ Račun → Spremi kopiju sada.');
      return;
    }
    this.driveLast = Date.now();
    await this.driveSave(false);
  }
  async driveLoad() {
    try {
      await this.drive.signIn();
      const files = (await this.drive.list()).filter((f) => /Račun|Racun|svijet|Brodske/i.test(f.name));
      const list = $('racunUvozLista');
      if (!files.length) return this.modalMsg('Na Driveu nema spremljenih kopija.');
      list.innerHTML = files.map((f, i) => `<button class="miniBtn" type="button" data-f="${i}">📄 ${esc(f.name)}<br><span class="tiny">${datum(Date.parse(f.modifiedTime))}</span></button>`).join('');
      list.querySelectorAll('[data-f]').forEach(
        (b) =>
          (b.onclick = async () => {
            try {
              const f = files[Number(b.dataset.f)];
              const parsed = parseWorldFile(await this.drive.download(f.id));
              this.showImportChoices([{ label: `Drive: ${f.name}`, progress: parsed.progress }]);
            } catch (err) {
              this.modalMsg(err.message, true, err);
            }
          })
      );
      this.modalMsg('Odaberi kopiju, pa psa kojeg želiš vratiti na račun.');
    } catch (err) {
      this.modalMsg(err.message, true, err);
    }
  }
  async fileSave() {
    try {
      const blob = new Blob([await this.backupJson()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Brodske sape - Racun ${this.racun.ime}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (err) {
      this.modalMsg(err.message, true, err);
    }
  }

  async changeEmail() {
    try {
      const r = await this.racun.setEmail($('racunNoviEmail').value.trim(), $('racunEmailLozinka').value);
      this.email = r.email;
      $('racunNoviEmail').value = $('racunEmailLozinka').value = '';
      this.renderModal();
      this.modalMsg('✓ Mail je spremljen. Poslali smo poruku na tu adresu.');
    } catch (err) {
      this.modalMsg(err.message, true, err);
    }
  }

  async changePassword() {
    try {
      await this.racun.changePassword($('racunStara').value, $('racunNova').value);
      this.modalMsg('✓ Lozinka je promijenjena. Drugi uređaji su odjavljeni.');
      $('racunStara').value = '';
      $('racunNova').value = '';
    } catch (err) {
      this.modalMsg(err.message, true, err);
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
      this.modalMsg(err.message, true, err);
    }
  }
}
