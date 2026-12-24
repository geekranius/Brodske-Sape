// Zajednica Brodskih šapa: dobrovoljna prijava mailom na novosti, nagrade i bonove.
// Napredak se šalje samo nakon prijave, i samo za psa s kojim se igrač prijavio.
import { progressSummary } from './hostcore.js';
import { DOGS as DOG_LIST } from './content.js';
import { naMomJeziku } from './poruke.js';
import { zapamtiUpisano } from './upisano.js';

const $ = (id) => document.getElementById(id);
const KEY = 'bs_zajednica';
const DOGS = Object.fromEntries(DOG_LIST.map((d) => [d.id, d.name]));
const REPORT_EVERY = 10 * 60 * 1000;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
}
function save(s) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* privatni način */
  }
}

export class Zajednica {
  constructor({ base, ui, getGame }) {
    this.base = base;
    this.ui = ui;
    this.getGame = getGame;
    this.state = load();
    this.lastLevel = 0;
  }

  url(p) {
    return new URL(p, this.base).toString();
  }

  async api(p, opts = {}) {
    const headers = { 'content-type': 'application/json', ...(opts.headers || {}) };
    if (this.state?.token) headers.authorization = `Bearer ${this.state.token}`;
    const r = await fetch(this.url(p), { ...opts, headers });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && this.state) {
      save((this.state = null));
      throw new Error('Prijava više ne postoji (odjavljena ili istekla).');
    }
    if (!r.ok) throw new Error(naMomJeziku(j.error) || 'Server zajednice ne odgovara.');
    return j;
  }

  /** stanje: već dohvaćen /api/status s iste adrese, da se ne pita dvaput */
  async init(stanje = null) {
    if (!this.base) return;
    try {
      const j = stanje || (await (await fetch(this.url('/api/status'), { cache: 'no-store' })).json());
      if (!j.zajednica) return;
    } catch {
      return;
    }
    $('zajednicaOpen').classList.remove('hidden');
    $('zajednicaOpen').onclick = () => this.open();
    this.timer = setInterval(() => this.report(), REPORT_EVERY);
    setInterval(() => {
      // pošalji odmah i kad pas dobije razinu
      const g = this.getGame();
      if (!g || !this.state || g.dogId !== this.state.pas) return;
      const lv = g.levelInfo?.level || 0;
      if (this.lastLevel && lv > this.lastLevel) this.report(true);
      this.lastLevel = lv;
    }, 5000);
  }

  async report(force = false) {
    const g = this.getGame();
    if (!g || !this.state || g.dogId !== this.state.pas) return;
    const now = Date.now();
    if (!force && now - (this.lastReport || 0) < REPORT_EVERY - 5000) return;
    this.lastReport = now;
    try {
      const sum = progressSummary(g.dogId, { name: g.playerName, data: g.progress, updated: now });
      const j = await this.api('/api/zajednica/napredak', { method: 'POST', body: JSON.stringify(sum) });
      if (j.potvrdjeno && !this.state.potvrdjeno) save((this.state = { ...this.state, potvrdjeno: true }));
    } catch {
      /* pokušat će ponovno */
    }
  }

  open() {
    $('zajednicaModal').classList.remove('hidden');
    this.render();
    if (this.state) this.refresh();
  }

  async refresh() {
    try {
      const j = await this.api('/api/zajednica/ja');
      save((this.state = { ...this.state, potvrdjeno: j.potvrdjeno, email: j.email }));
    } catch (err) {
      this.render(err.message, true);
      return;
    }
    this.render();
  }

  render(note = '', bad = false) {
    const body = $('zajednicaBody');
    const vrati = zapamtiUpisano(body); // poruka o grešci ne smije isprazniti obrazac
    const msg = note ? `<div class="tiny ${bad ? 'badText' : 'okText'}" style="margin-top:8px">${esc(note)}</div>` : '';
    const s = this.state;
    if (s) {
      body.innerHTML = `
        <p>Prijavljen/a: <b>${esc(s.email)}</b> · ${esc(s.ime)} s psom <b>${esc(DOGS[s.pas])}</b></p>
        <p>${s.potvrdjeno ? '<span class="okText">✓ Potvrđeno. Napredak se sprema dok igraš s ovim psom.</span>' : '⏳ Čeka potvrdu: otvori mail i klikni „Potvrđujem prijavu”. Provjeri i neželjenu poštu.'}</p>
        <div class="playRow">
          <button id="zjMoji" class="miniBtn" type="button">Prikaži moje podatke</button>
          <button id="zjOdjava" class="miniBtn" type="button">Odjavi se i obriši podatke</button>
        </div>
        <pre id="zjPodaci" class="tiny hidden" style="white-space:pre-wrap"></pre>
        <div class="tiny"><a href="privatnost.html" target="_blank" rel="noopener">Pravila privatnosti</a></div>${msg}`;
      $('zjMoji').onclick = async () => {
        try {
          const j = await this.api('/api/zajednica/ja');
          $('zjPodaci').textContent = JSON.stringify(j, null, 2);
          $('zjPodaci').classList.remove('hidden');
        } catch (err) {
          this.render(err.message, true);
        }
      };
      $('zjOdjava').onclick = async () => {
        if (!confirm('Odjaviti se iz zajednice i obrisati sve spremljene podatke?')) return;
        try {
          await this.api('/api/zajednica', { method: 'DELETE' });
        } catch {
          /* ako ne postoji, svejedno očisti */
        }
        save((this.state = null));
        this.render('Odjavljeno. Svi podaci su obrisani.');
      };
      return;
    }

    const name = this.ui.el.playerName.value.trim();
    const dog = this.ui.selectedDog || '';
    body.innerHTML = `
      <p class="muted">Prijavi se i dobivaj obavijesti o novim psima, azilima, popustima i nagradama, a tvoj pas ulazi na popis igrača za nagrade i bonove. Prijava je dobrovoljna i besplatna, a odjaviti se možeš kad god želiš.</p>
      <div class="formRow"><label class="check"><input id="zjOdrasla" type="checkbox"> Imam 16 ili više godina</label></div>
      <div class="formRow"><label for="zjEmail" id="zjEmailLabel">E-mail roditelja ili skrbnika</label><input id="zjEmail" type="email" maxlength="254" autocomplete="email" placeholder="ime@primjer.hr"></div>
      <div id="zjDijete" class="tiny">Ako imaš manje od 16 godina, upiši mail mame, tate ili skrbnika. Oni dobiju mail i sami odluče hoće li potvrditi.</div>
      <div class="formRow"><label for="zjIme">Ime u igri</label><input id="zjIme" type="text" maxlength="16" value="${esc(name)}"></div>
      <div class="formRow"><label>Pas</label><div class="radioRow">${Object.entries(DOGS)
        .map(([id, n]) => `<label class="check"><input type="radio" name="zjPas" value="${id}" ${id === dog ? 'checked' : ''}> ${n}</label>`)
        .join('')}</div></div>
      <label class="check"><input id="zjPristanak" type="checkbox"> <span>Pristajem da Brodske šape spremaju ovaj e-mail, ime iz igre, odabranog psa i napredak u igri radi popisa igrača, nagrada, bonova i obavijesti o igri, popustima, azilima i psima. Podaci se ne prodaju i ne dijele. Detalji u <a href="privatnost.html" target="_blank" rel="noopener">pravilima privatnosti</a>.</span></label>
      <div class="playRow"><button id="zjPrijava" class="miniBtn main" type="button">Prijavi se</button></div>${msg}`;
    const sync = () => {
      const adult = $('zjOdrasla').checked;
      $('zjEmailLabel').textContent = adult ? 'Tvoj e-mail' : 'E-mail roditelja ili skrbnika';
      $('zjDijete').classList.toggle('hidden', adult);
    };
    vrati();
    $('zjOdrasla').onchange = sync;
    sync();
    $('zjPrijava').onclick = async () => {
      const pas = body.querySelector('input[name=zjPas]:checked')?.value || '';
      const data = {
        email: $('zjEmail').value.trim(),
        ime: $('zjIme').value.trim(),
        pas,
        odrasla: $('zjOdrasla').checked,
        pristanak: $('zjPristanak').checked,
      };
      if (!data.pristanak) return this.render('Za prijavu treba označiti pristanak.', true);
      $('zjPrijava').disabled = true;
      try {
        const j = await this.api('/api/zajednica/prijava', { method: 'POST', body: JSON.stringify(data) });
        save((this.state = { token: j.token, email: j.email, ime: data.ime, pas, potvrdjeno: false }));
        this.render(
          j.poslano
            ? `Poslali smo mail na ${j.email}. ${data.odrasla ? 'Klikni link u njemu' : 'Roditelj treba kliknuti link u njemu'} i prijava je gotova.`
            : naMomJeziku(j.napomena) || 'Prijava je spremljena, ali mail nije poslan.',
          !j.poslano
        );
        if (j.potvrdaLink) console.info('[zajednica] DEV potvrda:', j.potvrdaLink);
      } catch (err) {
        $('zjPrijava').disabled = false;
        const keep = { ...data };
        this.render(err.message, true);
        $('zjEmail').value = keep.email;
        $('zjOdrasla').checked = keep.odrasla;
        $('zjOdrasla').onchange();
      }
    };
  }
}
