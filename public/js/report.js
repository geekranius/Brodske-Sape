// Prijava buga, ideje ili prijedloga iz igre. Šalje se Cloudflare Workeru igre,
// koji je sprema i otvara issue na GitHubu (geekranius/brodske-sape).
// Ako server nije dostupan, igrač može istu prijavu otvoriti izravno na GitHubu.
import { QUEST_BY_ID, DOGS } from './content.js';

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
const REGION_NAME = { brod: 'Slavonski Brod', poloj: 'Poloj', ramarin: 'Ranč Ramarin', vinogorje: 'Brodsko vinogorje', dilj: 'Dilj gora', papuk: 'Papuk', divljina: 'Divljina', sklonista: 'Dolina skloništa' };

const $ = (id) => document.getElementById(id);
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// Osobni podaci ne idu na javni GitHub: mail i brojevi telefona se skrivaju već u igri (i još jednom na serveru).
export function redact(s) {
  return String(s || '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[mail skriven]')
    .replace(/(?:\+|00)?\d[\d\s/().-]{7,}\d/g, (m) => (m.replace(/\D/g, '').length >= 8 ? '[broj skriven]' : m));
}

// Zadnje greške iz igre (bez osobnih podataka) idu uz prijavu buga, da autor vidi što je puklo.
const LOG = [];
function zapisi(vrsta, poruka) {
  const t = redact(String(poruka || '').replace(/https?:\/\/[^\s)]+\/(?=[^/\s)]+\.js)/g, '')).replace(/\s+/g, ' ').trim().slice(0, 160);
  if (!t) return;
  const zadnja = LOG[LOG.length - 1];
  if (zadnja && zadnja.t === t) {
    zadnja.n++;
    return;
  }
  const d = new Date();
  LOG.push({ vrsta, t, n: 1, kad: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` });
  if (LOG.length > 12) LOG.shift();
}
if (typeof window !== 'undefined' && !window.__bsLog) {
  window.__bsLog = LOG;
  window.addEventListener('error', (e) => zapisi('greška', `${e.message || e.error?.message || 'greška'}${e.filename ? ` @${e.filename.split('/').pop()}:${e.lineno}` : ''}`));
  window.addEventListener('unhandledrejection', (e) => zapisi('promise', e.reason?.message || e.reason));
  const orig = console.error.bind(console);
  console.error = (...a) => {
    try {
      zapisi('console', a.map((x) => (x instanceof Error ? x.message : typeof x === 'string' ? x : '')).join(' '));
    } catch {}
    orig(...a);
  };
}
export function zadnjeGreske() {
  return LOG.map((l) => `[${l.kad}] ${l.t}${l.n > 1 ? ` (×${l.n})` : ''}`).join(' | ').slice(-1500);
}

function device() {
  const ua = navigator.userAgent || '';
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iOS/iPadOS' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? (/SteamOS|Steam Deck/i.test(ua) ? 'SteamOS' : 'Linux') : 'nepoznato';
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'nepoznat';
  const ver = (ua.match(/(?:Edg|OPR|Firefox|Chrome|Version)\/(\d+)/) || [])[1] || '';
  return `${br} ${ver} · ${os} · ekran ${screen.width}×${screen.height} @${(devicePixelRatio || 1).toFixed(2)}x · prozor ${innerWidth}×${innerHeight}`;
}

export class Report {
  constructor({ ui, getGame, getPlatform, base, version, mode }) {
    this.ui = ui;
    this.getGame = getGame;
    this.getPlatform = getPlatform || (() => null);
    this.base = (base || SLUZBENI).replace(/\/$/, '');
    this.version = version || '';
    this.mode = mode || '';
    this.kind = 'bug';
    this.sending = false;
  }

  context() {
    const g = this.getGame?.();
    const p = this.getPlatform?.();
    const c = { verzija: this.version || '?', nacin: { cloud: 'preglednik (Cloudflare)', node: 'Node server', static: 'statični hosting' }[this.mode] || this.mode || '?', uredaj: device() };
    if (p) {
      c.grafika = p.settings?.gfx;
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
      c.stanje = [ui.chatOpen && 'chat', ui.dialogueOpen && 'razgovor', ui.modalOpen && 'prozor', g.traveling && 'putovanje', g.mounted && 'jahanje', g.swimming && 'plivanje', g.challenges?.run && `izazov ${g.challenges.run.id}`].filter(Boolean).join(', ') || 'ništa';
    }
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
    this.ui.registerModal?.('reportModal');
  }

  open(kind) {
    this.ensureModal();
    if (kind && KIND[kind]) this.kind = kind;
    this.ui.closeAllModals();
    this.render();
    this.ui.showModal('reportModal');
    setTimeout(() => $('repTitle')?.focus(), 50);
  }

  close() {
    this.ui.closeModal('reportModal');
  }

  render(done) {
    const body = $('reportBody');
    if (!body) return;
    if (done) {
      body.innerHTML = done.url
        ? `<div class="repDone"><div class="repBig">🎉</div><h3>Hvala! Prijava #${done.broj} je na GitHubu.</h3>
           <p>Autor igre i ostali igrači sada je vide. Tamo možeš pratiti odgovore i kad bude riješena.</p>
           <p><a href="${esc(done.url)}" target="_blank" rel="noopener">Otvori prijavu #${done.broj} ↗</a></p>
           <button type="button" class="ghostBtn" data-new>Pošalji još jednu</button></div>`
        : `<div class="repDone"><div class="repBig">📬</div><h3>Hvala! Prijava je spremljena.</h3>
           <p>${esc(done.napomena || 'Autor igre će je vidjeti i prebaciti na GitHub.')}</p>
           <button type="button" class="ghostBtn" data-new>Pošalji još jednu</button></div>`;
      body.querySelector('[data-new]').addEventListener('click', () => this.render());
      return;
    }
    const k = KIND[this.kind];
    const ctx = this.context();
    const g = this.getGame?.();
    const ime = g?.playerName || '';
    body.innerHTML = `
      <div class="repKinds">${REPORT_KINDS.map((x) => `<button type="button" class="${x.id === this.kind ? 'on' : ''}" data-kind="${x.id}"><span>${x.icon}</span>${x.label}</button>`).join('')}</div>
      <label class="repLbl" for="repTitle">Naslov</label>
      <input id="repTitle" maxlength="90" autocomplete="off" placeholder="${this.kind === 'bug' ? 'npr. Pas propada kroz most na Poloju' : this.kind === 'svijet' ? 'npr. Tamnica ispod Tvrđave sa zagonetkama' : 'Kratko, u jednoj rečenici'}">
      <label class="repLbl" for="repText">Opis</label>
      <textarea id="repText" maxlength="4000" rows="6" placeholder="${esc(k.hint)}"></textarea>
      <input id="repWeb" class="repHp" tabindex="-1" autocomplete="off" aria-hidden="true">
      <label class="repChk"><input type="checkbox" id="repCtx" checked> Priloži podatke iz igre <small>(pomaže kod bugova)</small></label>
      <details class="repCtxBox"><summary>Što se šalje?</summary><pre>${esc(this.contextText(ctx))}</pre></details>
      ${ime ? `<label class="repChk"><input type="checkbox" id="repSign"> Potpiši me imenom iz igre: <b>${esc(ime)}</b></label>` : ''}
      <div class="repNote">🔒 Prijava je <b>javna</b> na GitHubu. Ne upisuj pravo ime i prezime, adresu, mail ni broj telefona. Ako imaš manje od 16 godina, pitaj roditelja da pogleda prije slanja.</div>
      <div id="repMsg" class="repMsg"></div>
      <div class="repBtns">
        <button type="button" class="repSendBtn" id="repSend">📨 Pošalji</button>
        <a class="ghostBtn" id="repGh" target="_blank" rel="noopener">Otvori na GitHubu ↗</a>
        <a class="repAll" href="${REPO_URL}/issues" target="_blank" rel="noopener">Sve prijave i ideje ↗</a>
      </div>`;
    body.querySelectorAll('[data-kind]').forEach((b) =>
      b.addEventListener('click', () => {
        const t = $('repTitle').value;
        const d = $('repText').value;
        this.kind = b.dataset.kind;
        this.render();
        $('repTitle').value = t;
        $('repText').value = d;
      }),
    );
    const upd = () => ($('repGh').href = this.githubLink());
    ['repTitle', 'repText', 'repCtx'].forEach((id) => $(id).addEventListener('input', upd));
    $('repCtx').addEventListener('change', upd);
    upd();
    $('repSend').addEventListener('click', () => this.send());
  }

  collect() {
    const naslov = redact($('repTitle').value.trim());
    const opis = redact($('repText').value.trim());
    const ctx = $('repCtx').checked ? this.context() : null;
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
    if (d.naslov.length < 4) return this.msg('Napiši naslov (barem 4 slova).');
    if (d.opis.length < 10) return this.msg('Opiši malo više (barem 10 znakova), da autor zna što misliš.');
    this.sending = true;
    $('repSend').disabled = true;
    this.msg('Šaljem…', false);
    try {
      const r = await fetch(this.base + '/api/prijedlozi', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Server ne odgovara.');
      this.render(j);
      this.getGame?.()?.ui?.toast?.({ icon: '🐞', title: 'Hvala na prijavi!', text: j.url ? `Prijava #${j.broj} je na GitHubu.` : 'Prijava je spremljena.' });
    } catch (err) {
      this.msg(`${err.message || 'Slanje nije uspjelo.'} Možeš je poslati i izravno: „Otvori na GitHubu” (treba GitHub račun).`);
    } finally {
      this.sending = false;
      const b = $('repSend');
      if (b) b.disabled = false;
    }
  }
}
