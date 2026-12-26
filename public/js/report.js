// Prijava buga, ideje ili prijedloga iz igre. Šalje se Cloudflare Workeru igre,
// koji je sprema i otvara issue na GitHubu (geekranius/brodske-sape).
// Ako server nije dostupan, igrač može istu prijavu otvoriti izravno na GitHubu.
import { QUEST_BY_ID, DOGS } from './content.js';
import { devKljuc } from './developer.js';
import { redact, uredaj, zadnje, zadnjeGreske } from './greske.js';
import { naMomJeziku } from './poruke.js';
import { gasenja } from './platna.js';
import { uJpeg } from './snimka.js';
import { imaTeksta, naGresku, naObicnu, prazanNacrt, spremiNacrt, ucitajNacrt } from './nacrt.js';

const REPO_URL = 'https://github.com/geekranius/brodske-sape';
const SLUZBENI = 'https://brodske-sape.paw-to-paw.com';

export const REPORT_KINDS = [
  { id: 'bug', icon: '🐞', label: 'Bug', hint: 'Što se dogodilo? Što si očekivao/la? Kako se može ponoviti (gdje si bio/la, što si pritisnuo/la)?' },
  { id: 'ideja', icon: '💡', label: 'Ideja', hint: 'Što bi volio/voljela da igra ima? Nova mogućnost, igra, oprema, pas…' },
  { id: 'izmjena', icon: '🔧', label: 'Izmjena', hint: 'Što bi promijenio/la u postojećoj igri i zašto? (upravljanje, quest, izgled, težina…)' },
  { id: 'svijet', icon: '🗺️', label: 'Svijet / level', hint: 'Opiši novi kraj, quest, tamnicu ili zagonetku: gdje je, tko je tamo, što pas radi i koja je nagrada.' },
  { id: 'drugo', icon: '💬', label: 'Drugo', hint: 'Napiši što god želiš poručiti autoru igre.' },
];
const KIND = Object.fromEntries(REPORT_KINDS.map((k) => [k.id, k]));
const DOG_NAME = Object.fromEntries(DOGS.map((d) => [d.id, d.name]));
const REGION_NAME = { brod: 'Slavonski Brod', poloj: 'Poloj', ramarin: 'Ranč Ramarin', vinogorje: 'Brodsko vinogorje', dilj: 'Dilj gora', papuk: 'Papuk', gajna: 'Gajna', stribor: 'Šuma Striborova', basne: 'Dolina basni', divljina: 'Divljina', zagreb: 'Zagreb', sklonista: 'Dolina skloništa' };

const $ = (id) => document.getElementById(id);
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export class Report {
  constructor({ ui, getGame, getPlatform, base, version, mode, snimi }) {
    this.ui = ui;
    this.getGame = getGame;
    this.getPlatform = getPlatform || (() => null);
    this.base = (base || SLUZBENI).replace(/\/$/, '');
    this.version = version || '';
    this.mode = mode || '';
    this.nacrt = ucitajNacrt(); // neposlano ostaje i nakon zatvaranja i ponovnog učitavanja
    if (!KIND[this.nacrt.kind]) this.nacrt.kind = 'bug';
    this.greska = null; // greška koju igrač prijavljuje jednim gumbom
    this.sending = false;
    this.snimi = snimi || (() => null);
    this.slika = null; // { stanje: 'ceka' | 'gotova' | 'nema', url } slika ekrana iz trenutka otvaranja
    this.saSlikom = false; // igrač je označio da se slika šalje
    this.zadnjaObavijest = 0;
    this.gumbiUProzorima();
    window.addEventListener('bs-prijava', (e) => this.open('bug', e.detail?.greska));
    window.addEventListener('bs-greska', (e) => this.ponudi(e.detail.greska));
    // F2 radi na svakom ekranu, i dok se nešto upisuje
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'F2') return;
      e.preventDefault();
      e.stopPropagation();
      if (this.isOpen) this.close();
      else this.open('bug');
    }, true);
  }

  get kind() {
    return this.nacrt.kind;
  }

  set kind(k) {
    this.nacrt.kind = k;
  }

  get isOpen() {
    const m = $('reportModal');
    return !!m && !m.classList.contains('hidden');
  }

  // 🐞 u zaglavlju svakog prozora (i onih koji nastanu kasnije) i u razgovoru s likom
  gumbiUProzorima() {
    const dodaj = (gdje, prije) => {
      if (!gdje || gdje.querySelector('.bugBtn') || gdje.closest('#reportModal')) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bugBtn';
      b.title = 'Prijavi grešku (F2)';
      b.setAttribute('aria-label', 'Prijavi grešku');
      b.textContent = '🐞';
      b.addEventListener('mousedown', (e) => e.stopPropagation()); // u razgovoru dodir inače ide na sljedeću rečenicu
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        this.open('bug');
      });
      gdje.insertBefore(b, prije);
    };
    const sve = () => {
      document.querySelectorAll('.modalHead').forEach((h) => dodaj(h, h.querySelector('.closeBtn')));
      dodaj(document.querySelector('#dialogue .dlgTop'), null);
      dodaj($('minimapWrap'), null);
    };
    sve();
    new MutationObserver(sve).observe(document.body, { childList: true });
  }

  // igra je pukla u pozadini: ponudi prijavu, ali ne češće od jednom u 5 minuta
  ponudi(greska) {
    if (this.isOpen || Date.now() - this.zadnjaObavijest < 5 * 60 * 1000) return;
    this.zadnjaObavijest = Date.now();
    const snimka = this.uhvati(); // sada, dok se još vidi što je puklo
    document.querySelector('.greskaTraka')?.remove();
    const t = document.createElement('div');
    t.className = 'greskaTraka';
    t.setAttribute('role', 'status');
    t.innerHTML = '<span>🐞 Nešto je puklo u igri.</span><button type="button" class="repSendBtn" data-da>Prijavi</button><button type="button" class="bugX" data-ne aria-label="Zatvori">✕</button>';
    t.querySelector('[data-da]').addEventListener('click', () => {
      t.remove();
      this.open('bug', greska, snimka);
    });
    t.querySelector('[data-ne]').addEventListener('click', () => t.remove());
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 15000);
  }

  uhvati() {
    try {
      return this.snimi();
    } catch {
      return null; // prijava mora raditi i bez slike
    }
  }

  // slika se složi u pozadini, a igrač je vidi prije nego što odluči hoće li je poslati
  pripremiSliku(snimka) {
    this.saSlikom = false;
    const s = (this.slika = { stanje: snimka ? 'ceka' : 'nema', url: '' });
    if (!snimka) return;
    uJpeg(snimka)
      .catch(() => '')
      .then((url) => {
        s.url = url;
        s.stanje = url ? 'gotova' : 'nema';
        if (this.slika === s) this.prikaziSliku();
      });
  }

  prikaziSliku() {
    const el = $('repSlika');
    if (!el) return;
    const s = this.slika;
    el.classList.toggle('hidden', !s || s.stanje === 'nema');
    if (!s || s.stanje === 'nema') return;
    if (s.stanje === 'ceka') {
      el.innerHTML = '<div class="repSlikaCeka">📷 Pripremam sliku ekrana…</div>';
      return;
    }
    el.innerHTML = `<label class="repChk"><input type="checkbox" id="repSaSlikom"${this.saSlikom ? ' checked' : ''}> 📷 Pošalji i ovu sliku ekrana</label>
      <button type="button" class="repSlikaGumb" aria-label="Povećaj sliku ekrana" title="Povećaj"><img alt="Slika ekrana koja se šalje uz prijavu"></button>
      <small>Vidi je samo autor igre i briše se nakon 60 dana. Chat i imena igrača nisu na njoj.</small>`;
    el.querySelector('img').src = s.url;
    el.querySelector('input').addEventListener('change', (e) => (this.saSlikom = e.target.checked));
    el.querySelector('.repSlikaGumb').addEventListener('click', () => el.classList.toggle('velika'));
  }

  context() {
    const g = this.getGame?.();
    const p = this.getPlatform?.();
    const prozori = [...document.querySelectorAll('.modal:not(.hidden):not(#reportModal) .modalHead h2')].map((h) => h.textContent.trim());
    const c = { verzija: this.version || '?', nacin: { cloud: 'preglednik (Cloudflare)', node: 'Node server', static: 'statični hosting' }[this.mode] || this.mode || '?', uredaj: uredaj() };
    if (p) {
      c.grafika = `${p.settings?.gfx}${p.gfx && p.gfx !== p.settings?.gfx ? ` (radi ${p.gfx})` : ''}${p.grafika ? `, ${p.grafika}` : ''}${p.brzina?.fps ? `, ${Math.round(p.brzina.fps)} sl/s` : ''}`;
      // mreže koje je grafika odbacila jer je ostala bez memorije ne javljaju se nikako drukčije
      const gl = p.renderer?.getContext?.()?.getError?.();
      if (gl) c.grafika += `, greška grafike ${gl}`;
      if (gasenja()) c.grafika += `, grafika se gasila ${gasenja()}×`;
      c.kontrole = [p.touchEnabled?.() ? 'dodir' : 'tipkovnica/miš', p.pad?.index != null ? 'gamepad' : ''].filter(Boolean).join(' + ');
    }
    if (g && !g.disposed) {
      c.kraj = REGION_NAME[g.region] || g.region;
      c.pozicija = `x ${g.pos.x.toFixed(1)}, z ${g.pos.z.toFixed(1)}`;
      c.pas = `${DOG_NAME[g.dogId] || g.dogId}, razina ${g.levelInfo?.level ?? '?'}`;
      const q = QUEST_BY_ID[g.progress?.selectedQuest];
      if (q) {
        const st = g.progress.quests?.[q.id];
        c.quest = `${q.title} (${q.id}, korak ${(st?.step ?? 0) + 1}/${q.steps?.length || '?'})`;
      }
      c.igraca = 1 + (g.remotes?.size || 0);
      const ui = g.ui || {};
      c.stanje = [ui.chatOpen && 'chat', ui.dialogueOpen && 'razgovor', ui.modalOpen && 'prozor', g.traveling && 'putovanje', g.mounted && 'jahanje', g.swimming && 'plivanje', g.challenges?.run && `izazov ${g.challenges.run.id}`, g.sportovi?.run && `sport ${g.sportovi.run.def.id}`].filter(Boolean).join(', ') || 'ništa';
    } else c.stanje = 'početni ekran';
    if (prozori.length) c.stanje = `${prozori.join(', ')} (${c.stanje})`;
    const gr = zadnjeGreske();
    if (gr) c.greske = gr;
    return c;
  }

  contextText(c) {
    const names = { verzija: 'Verzija', nacin: 'Igra preko', uredaj: 'Uređaj', grafika: 'Grafika', kontrole: 'Kontrole', kraj: 'Kraj', pozicija: 'Pozicija', pas: 'Pas', quest: 'Quest koji prati', igraca: 'Igrača u svijetu', stanje: 'Otvoreno', greske: 'Zadnje greške' };
    return Object.entries(c)
      .filter(([, v]) => v !== undefined && v !== '')
      .map(([k, v]) => `- ${names[k] || k}: ${v}`)
      .join('\n');
  }

  ensureModal() {
    if ($('reportModal')) return;
    const m = document.createElement('div');
    m.id = 'reportModal';
    m.className = 'modal hidden';
    m.innerHTML = `<div class="modalCard reportCard">
      <div class="modalHead"><h2>🐞 Bug, ideja ili prijedlog</h2><button class="closeBtn" type="button" data-close="reportModal">✕</button></div>
      <div id="reportBody" class="reportBody"></div>
    </div>`;
    document.body.appendChild(m);
    m.addEventListener('mousedown', (e) => {
      if (e.target === m) this.close();
    });
    m.querySelector('[data-close]').addEventListener('click', () => this.close());
    // tipke iz ovog prozora ne idu igri; Esc zatvara samo njega
    m.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') this.close();
    });
  }

  // Otvara se iznad svega što je već otvoreno, pa se igrač poslije vrati točno gdje je bio.
  open(kind, greska = null, snimka = null) {
    this.ensureModal();
    const n = this.nacrt;
    const pisano = imaTeksta(n);
    if (!this.isOpen) {
      // uz nedovršenu prijavu ostaju slika i podaci iz trenutka kad je pisanje počelo
      if (!pisano || !this.slika) this.pripremiSliku(snimka || this.uhvati());
      if (!pisano || !n.ctx) n.ctx = this.context();
    }
    if (!pisano && kind && KIND[kind]) this.kind = kind;
    if (greska) n.greska = greska;
    else if (!n.radio.trim()) n.greska = null;
    this.greska = n.greska;
    this.vraceno = pisano;
    const g = this.getGame?.();
    g?.keys?.clear?.();
    if (g) g.analog = null;
    this.render();
    this.ui.showModal('reportModal');
    // na mobitelu tipkovnica ne iskače sama preko gumba za slanje
    if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => (this.greska ? $('repSend') : $('repTitle')?.value ? $('repText') : $('repTitle'))?.focus(), 50);
  }

  close() {
    // fokus u skrivenom polju bi igri „pojeo” tipke
    if ($('reportModal')?.contains(document.activeElement)) document.activeElement.blur();
    this.ui.closeModal('reportModal');
  }

  render(done) {
    const body = $('reportBody');
    if (!body) return;
    if (done) {
      body.innerHTML = done.url
        ? `<div class="repDone"><div class="repBig">🎉</div><h3>${done.postojeca ? `Hvala! Tvoja prijava je dodana uz #${done.broj}.` : `Hvala! Prijava #${done.broj} je na GitHubu.`}</h3>
           <p>Autor igre i ostali igrači sada je vide. Tamo možeš pratiti odgovore i kad bude riješena.</p>
           ${done.slika === false ? '<p>Slika ekrana ovaj put nije spremljena, ali prijava jest.</p>' : ''}
           <p><a href="${esc(done.url)}" target="_blank" rel="noopener">Otvori prijavu #${done.broj} ↗</a></p>
           <button type="button" class="ghostBtn" data-new>Pošalji još jednu</button></div>`
        : `<div class="repDone"><div class="repBig">📬</div><h3>Hvala! Prijava je spremljena.</h3>
           <p>${esc(naMomJeziku(done.napomena) || 'Autor igre će je vidjeti i prebaciti na GitHub.')}</p>
           <button type="button" class="ghostBtn" data-new>Pošalji još jednu</button></div>`;
      body.querySelector('[data-new]').addEventListener('click', () => this.ispocetka());
      return;
    }
    if (this.greska) return this.renderGreska(body);
    const pamti = zadnje().slice(-3).reverse();
    const k = KIND[this.kind];
    const ctx = this.podaci();
    const g = this.getGame?.();
    const ime = g?.playerName || '';
    const zapamceno = this.kind === 'bug' && pamti.length
      ? `<div class="repPamti"><b>Igra je zapamtila grešku. Je li to ta?</b>${pamti.map((x, i) => `<button type="button" data-pamti="${i}"><span>${esc(x.mjesto ? `${x.mjesto}: ` : '')}${esc(x.poruka)}</span><i>Prijavi ovu</i></button>`).join('')}</div>`
      : '';
    body.innerHTML = `
      <div class="repKinds">${REPORT_KINDS.map((x) => `<button type="button" class="${x.id === this.kind ? 'on' : ''}" data-kind="${x.id}"><span>${x.icon}</span>${x.label}</button>`).join('')}</div>
      ${zapamceno}
      ${this.vracenoHtml()}
      <label class="repLbl" for="repTitle">Naslov</label>
      <input id="repTitle" maxlength="90" autocomplete="off" placeholder="${this.kind === 'bug' ? 'npr. Pas propada kroz most na Poloju' : this.kind === 'svijet' ? 'npr. Tamnica ispod Tvrđave sa zagonetkama' : 'Kratko, u jednoj rečenici'}">
      <label class="repLbl" for="repText">Opis</label>
      <textarea id="repText" maxlength="4000" rows="6" placeholder="${esc(k.hint)}"></textarea>
      <input id="repWeb" class="repHp" tabindex="-1" autocomplete="off" aria-hidden="true">
      <label class="repChk"><input type="checkbox" id="repCtx" checked> Priloži podatke iz igre <small>(pomaže kod bugova)</small></label>
      <details class="repCtxBox"><summary>Što se šalje?</summary><pre>${esc(this.contextText(ctx))}</pre></details>
      <div id="repSlika" class="repSlika"></div>
      ${ime ? `<label class="repChk"><input type="checkbox" id="repSign"> Potpiši me imenom iz igre: <b>${esc(ime)}</b></label>` : ''}
      <div class="repNote">🔒 Prijava je <b>javna</b> na GitHubu. Ne upisuj pravo ime i prezime, adresu, mail ni broj telefona. Ako imaš manje od 16 godina, pitaj roditelja da pogleda prije slanja.</div>
      <div id="repMsg" class="repMsg"></div>
      <div class="repBtns">
        <button type="button" class="repSendBtn" id="repSend">📨 Pošalji</button>
        <a class="ghostBtn" id="repGh" target="_blank" rel="noopener">Otvori na GitHubu ↗</a>
        <a class="repAll" href="${REPO_URL}/issues" target="_blank" rel="noopener">Sve prijave i ideje ↗</a>
      </div>`;
    body.querySelectorAll('[data-pamti]').forEach((b) => b.addEventListener('click', () => {
      naGresku(this.nacrt, pamti[Number(b.dataset.pamti)]);
      this.predi();
    }));
    body.querySelectorAll('[data-kind]').forEach((b) =>
      b.addEventListener('click', () => {
        this.kind = b.dataset.kind;
        spremiNacrt(this.nacrt);
        this.render();
      }),
    );
    this.povezi({ repTitle: 'naslov', repText: 'opis' });
    const upd = () => ($('repGh').href = this.githubLink());
    ['repTitle', 'repText', 'repCtx'].forEach((id) => $(id).addEventListener('input', upd));
    $('repCtx').addEventListener('change', upd);
    upd();
    this.prikaziSliku();
    $('repSend').addEventListener('click', () => this.send());
  }

  // na drugi obrazac, s istim tekstom
  predi() {
    this.greska = this.nacrt.greska;
    spremiNacrt(this.nacrt);
    this.render();
  }

  podaci() {
    return this.nacrt.ctx || this.context();
  }

  vracenoHtml() {
    if (!this.vraceno) return '';
    return '<div class="repVraceno"><span>✏️ Ova prijava još nije poslana. Možeš je nastaviti.</span><button type="button" class="ghostBtn" data-ispocetka>Počni ispočetka</button></div>';
  }

  ispocetka() {
    this.odbaciNacrt();
    this.greska = null;
    this.pripremiSliku(this.uhvati());
    this.nacrt.ctx = this.context();
    this.render();
  }

  odbaciNacrt() {
    this.nacrt = { ...prazanNacrt(), kind: this.kind };
    this.vraceno = false;
    spremiNacrt(this.nacrt);
  }

  // polja obrasca pune se iz nacrta, a svako slovo se odmah sprema
  povezi(polja) {
    const n = this.nacrt;
    for (const [id, ime] of Object.entries(polja)) {
      $(id).value = n[ime];
      $(id).addEventListener('input', (e) => {
        n[ime] = e.target.value;
        spremiNacrt(n);
      });
    }
    if ($('repCtx')) $('repCtx').checked = !n.bezPodataka;
    $('repCtx')?.addEventListener('change', (e) => {
      n.bezPodataka = !e.target.checked;
      spremiNacrt(n);
    });
    if ($('repSign')) $('repSign').checked = n.potpis;
    $('repSign')?.addEventListener('change', (e) => {
      n.potpis = e.target.checked;
      spremiNacrt(n);
    });
    $('reportBody').querySelector('[data-ispocetka]')?.addEventListener('click', () => this.ispocetka());
  }

  // Kratki obrazac: greška je već poznata, dovoljno je pritisnuti Pošalji.
  renderGreska(body) {
    const g = this.greska;
    const ctx = this.podaci();
    body.innerHTML = `
      ${this.vracenoHtml()}
      <div class="repGreska"><small>${esc(g.mjesto || 'Greška u igri')}</small><b>${esc(g.poruka)}</b>${g.detalji ? `<small>${esc(g.detalji)}</small>` : ''}</div>
      <label class="repLbl" for="repText">Što si radio/la? (nije obavezno)</label>
      <textarea id="repText" maxlength="4000" rows="3" placeholder="npr. Odabrao/la sam fotografiju iz galerije"></textarea>
      <input id="repWeb" class="repHp" tabindex="-1" autocomplete="off" aria-hidden="true">
      <details class="repCtxBox"><summary>Što se šalje?</summary><pre>${esc([g.stog, this.contextText(ctx)].filter(Boolean).join('\n\n'))}</pre></details>
      <div id="repSlika" class="repSlika"></div>
      <div class="repNote">🔒 Prijava je <b>javna</b> na GitHubu. Ne upisuj ime i prezime, adresu, mail ni broj telefona.</div>
      <div id="repMsg" class="repMsg"></div>
      <div class="repBtns">
        <button type="button" class="repSendBtn" id="repSend">📨 Pošalji prijavu</button>
        <button type="button" class="ghostBtn" data-drugo>Prijavi nešto drugo</button>
      </div>`;
    this.povezi({ repText: 'radio' });
    body.querySelector('[data-drugo]').addEventListener('click', () => {
      naObicnu(this.nacrt);
      this.predi();
    });
    this.prikaziSliku();
    $('repSend').addEventListener('click', () => this.send());
  }

  collect() {
    if (this.greska) {
      const { vrsta, mjesto, poruka, detalji, stog, n } = this.greska;
      return { vrsta: 'bug', naslov: `Greška: ${poruka}`.slice(0, 90), opis: redact($('repText').value.trim()), greska: { vrsta, mjesto, poruka, detalji, stog, n }, kontekst: this.podaci(), web: $('repWeb').value };
    }
    const naslov = redact($('repTitle').value.trim());
    const opis = redact($('repText').value.trim());
    const ctx = $('repCtx').checked ? this.podaci() : null;
    const ime = $('repSign')?.checked ? this.getGame?.()?.playerName || '' : '';
    return { vrsta: this.kind, naslov, opis, kontekst: ctx, ime, web: $('repWeb').value };
  }

  githubLink() {
    const d = this.collect();
    const k = KIND[d.vrsta];
    const body = `**Vrsta:** ${k.icon} ${k.label}\n\n${d.opis || '(opis)'}\n${d.kontekst ? `\n<details><summary>Podaci iz igre</summary>\n\n${this.contextText(d.kontekst)}\n</details>\n` : ''}`;
    const labels = { bug: 'bug', ideja: 'ideja', izmjena: 'izmjena', svijet: 'svijet-level' }[d.vrsta];
    const q = new URLSearchParams({ title: `${k.icon} ${d.naslov || ''}`.trim(), body: body.slice(0, 5500) });
    if (labels) q.set('labels', labels);
    return `${REPO_URL}/issues/new?${q}`;
  }

  msg(text, bad = true) {
    const el = $('repMsg');
    if (!el) return;
    el.textContent = text;
    el.className = 'repMsg ' + (bad ? 'bad' : 'ok');
  }

  async send() {
    if (this.sending) return;
    const d = this.collect();
    if (this.saSlikom && this.slika?.url) d.slika = this.slika.url;
    if (!d.greska && d.naslov.length < 4) return this.msg('Napiši naslov (barem 4 slova).');
    if (!d.greska && d.opis.length < 10) return this.msg('Opiši malo više (barem 10 znakova), da autor zna što misliš.');
    const poslano = this.nacrt;
    d.dev = devKljuc(); // developer nema ograničenje broja prijava
    this.sending = true;
    $('repSend').disabled = true;
    this.msg('Šaljem…', false);
    try {
      const r = await fetch(this.base + '/api/prijedlozi', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(naMomJeziku(j.error) || 'Server ne odgovara.');
      this.saSlikom = false; // iduća prijava opet pita
      if (this.nacrt === poslano) this.odbaciNacrt();
      this.render(j);
      this.getGame?.()?.ui?.toast?.({ icon: '🐞', title: 'Hvala na prijavi!', text: j.url ? `Prijava #${j.broj} je na GitHubu.` : 'Prijava je spremljena.' });
    } catch (err) {
      const poruka = err instanceof TypeError ? 'Nema veze sa serverom. Provjeri internet pa pokušaj ponovno.' : err.message || 'Slanje nije uspjelo.';
      this.msg(d.greska ? poruka : `${poruka} Možeš je poslati i izravno: „Otvori na GitHubu” (treba GitHub račun).`);
    } finally {
      this.sending = false;
      const b = $('repSend');
      if (b) b.disabled = false;
    }
  }
}
