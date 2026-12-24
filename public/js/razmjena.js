// Razmjena stvari s drugim igračem: poziv, prozor s dvije ponude i sigurna predaja.
// Pravila i tok su u razmjena-podaci.js i razmjena-host.js. Ovdje je prikaz i igračeva torba.
//
// Stvari koje su predane, a ishod još nije stigao, stoje u progress.razmjene. Napredak se sprema prije
// nego što server javi drugoj strani, pa pukla veza ili zatvorena kartica ništa ne izgubi.
import { RARITY } from './content.js';
import { RESURSI } from './gradnja-podaci.js';
import { razinaPredmeta, snagaPredmeta } from './oprema-logika.js';
import { VRSTE, MJESTA, PROMJENA_MS, POVRAT_MS, cistiPonudu, cistiStavku, kljucStavke, neMozeSeDati, procjena } from './razmjena-podaci.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const TIHO = 'bs_razmjena_tiho'; // „ne primaj pozive na razmjenu”
const ODGOVOR_MS = 6000;

export class Razmjena {
  constructor(game) {
    this.g = game;
    this.r = null; // zadnje stanje sa servera
    this.moje = []; // moja ponuda (odmah vidljiva, server je potvrđuje)
    this.poziv = null; // { od, ime, do } netko zove mene
    this.zovem = null; // { za, ime, do } ja zovem nekoga
    this.vrsta = 'sve';
    this.sel = '';
    this.promjena = 0;
    this.sigurno = false;
    this.modal = document.getElementById('razmjenaModal');
    this.body = document.getElementById('razmjenaBody');
    this.kart = document.getElementById('razmjenaKartica');
    game.progress.razmjene = Array.isArray(game.progress.razmjene) ? game.progress.razmjene : [];
    this.naPoruku = (m) => this.poruka(m);
    this.naUlaz = (m) => this.povratak(m);
    game.net.on('razmjena', this.naPoruku);
    game.net.on('joined', this.naUlaz);
    this.naKlik = (e) => {
      const b = e.target.closest('[data-r]');
      if (b && !b.disabled) this.radnja(b.dataset.r, b.dataset.v || '');
    };
    this.body?.addEventListener('click', this.naKlik);
    this.kart?.addEventListener('click', this.naKlik);
    this.pocetak = setTimeout(() => this.pitajIshode(), 1500);
    // predaja u kojoj je pukla veza: pitaj dok server ne javi kako je završila
    this.pitanje = setInterval(() => this.pitajIshode(), 10000);
  }

  dispose() {
    clearTimeout(this.pocetak);
    clearInterval(this.pitanje);
    clearTimeout(this.cekaServer);
    this.g.net.off('razmjena', this.naPoruku);
    this.g.net.off('joined', this.naUlaz);
    this.body?.removeEventListener('click', this.naKlik);
    this.kart?.removeEventListener('click', this.naKlik);
    this.kart?.classList.add('hidden');
    this.g.ui.closeModal('razmjenaModal');
  }

  salji(a, o = {}) {
    this.g.net.send({ t: 'razmjena', a, ...o });
  }

  get tiho() {
    return localStorage.getItem(TIHO) === '1';
  }
  set tiho(v) {
    if (v) localStorage.setItem(TIHO, '1');
    else localStorage.removeItem(TIHO);
  }

  get otvoren() {
    return !!this.modal && !this.modal.classList.contains('hidden');
  }

  // ------------------------------------------------------------ poziv
  pozovi(id) {
    const r = this.g.remotes.get(id);
    if (!r) return this.obavijest('Taj igrač više nije u igri.');
    if (this.r) return this.otvori();
    if (this.poziv?.od === id) return this.radnja('prihvati');
    this.salji('pozovi', { za: id });
    clearTimeout(this.cekaServer);
    this.cekaServer = setTimeout(() => this.obavijest('Server ne odgovara. Možda domaćin ima staru verziju igre: neka osvježi stranicu.'), ODGOVOR_MS);
  }

  obavijest(text, icon = '🤝', title = 'Razmjena') {
    this.g.ui.toast({ icon, title, text });
  }

  // zašto se baš sada ne može otvoriti prozor (utrka, mini igra…)
  zauzet() {
    const g = this.g;
    return !!g.moci?.neDiraj || [g.challenges?.run, g.igrice?.run, g.zima?.run, g.sklonista?.run].some((x) => x && x.phase !== 'done');
  }

  radnja(a, v) {
    const g = this.g;
    if (a === 'prihvati' && this.poziv) {
      if (this.zauzet()) return this.obavijest('Prvo završi igru ili izazov, pa prihvati.');
      this.salji('prihvati', { od: this.poziv.od });
      this.poziv = null;
    } else if (a === 'odbij' && this.poziv) {
      this.salji('odbij', { od: this.poziv.od });
      this.poziv = null;
    } else if (a === 'opozovi') {
      this.salji('opozovi');
      this.zovem = null;
    } else if (a === 'otvori') this.otvori();
    else if (a === 'prekini') {
      if (this.r) this.salji('prekini', { id: this.r.id });
      this.zatvori();
    } else if (a === 'vrsta') this.vrsta = v;
    else if (a === 'dodaj') this.dodaj(v);
    else if (a === 'biraj') this.sel = v;
    else if (a === 'kol') this.kolicina(v);
    else if (a === 'slazem') {
      if (v === 'ne') this.salji('slazem', { id: this.r.id, da: false, rev: this.r.rev });
      else if (procjena(this.moje, this.r.on.l) && !this.sigurno) this.sigurno = true;
      else this.salji('slazem', { id: this.r.id, da: true, rev: this.r.rev });
    }
    g.audio.ui?.();
    this.crtajKarticu();
    this.crtaj();
  }

  otvori() {
    if (!this.r) return;
    this.g.ui.closeAllModals();
    this.g.ui.showModal('razmjenaModal');
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.crtaj();
    this.crtajKarticu();
  }

  zatvori() {
    this.r = null;
    this.moje = [];
    this.sel = '';
    this.sigurno = false;
    if (this.otvoren) this.g.ui.closeModal('razmjenaModal');
    this.crtajKarticu();
  }

  // ------------------------------------------------------------ poruke sa servera
  poruka(m) {
    clearTimeout(this.cekaServer);
    const g = this.g;
    switch (m.a) {
      case 'poziv':
        if (this.tiho) return this.salji('odbij', { od: m.od, stalno: true });
        this.poziv = { od: m.od, ime: m.ime, do: Date.now() + m.ms };
        g.audio.success();
        break;
      case 'poziv_kraj':
        if (this.poziv?.od === m.od) this.poziv = null;
        break;
      case 'pozvan':
        this.zovem = { za: m.za, ime: m.ime, do: Date.now() + m.ms };
        break;
      case 'odbijeno':
        this.zovem = null;
        this.obavijest(m.otisao ? `${m.ime} više nije u igri.` : m.istek ? `${m.ime} nije odgovorio/la na poziv.` : m.stalno ? `${m.ime} ne prima pozive na razmjenu.` : `${m.ime} sada ne želi razmjenu.`);
        break;
      case 'nemoze':
        this.obavijest(m.text);
        break;
      case 'stanje':
        this.naStanje(m);
        break;
      case 'uzmi':
        this.predaj(m);
        break;
      case 'ishod':
        this.naIshod(m);
        break;
      case 'kraj':
        if (this.r?.id !== m.id) return;
        this.zatvori();
        if (m.text) this.obavijest(m.text);
        break;
      default:
        return;
    }
    this.crtajKarticu();
  }

  naStanje(m) {
    const nova = this.r?.id !== m.id;
    const prije = nova ? '' : JSON.stringify(this.r.on.l);
    this.r = m;
    if (nova) {
      this.moje = [];
      this.zovem = this.poziv = null;
      this.vrsta = 'sve';
      this.promjena = 0;
      this.g.audio.success();
    } else if (JSON.stringify(m.on.l) !== prije) {
      this.promjena = Date.now();
      this.sigurno = false;
      this.g.audio.pickup();
    }
    // usred utrke ili igre prozor ne iskače: na kartici piše „Otvori”
    if (nova && !this.zauzet()) this.otvori();
    else this.crtaj();
  }

  // ------------------------------------------------------------ moja ponuda
  // sve što se može dati: [{ k, id, n, m? }] + koliko toga imam
  imam() {
    const g = this.g;
    const out = [];
    if (g.progress.bones > 0) out.push({ k: 'kosti', id: 'kosti', n: Math.floor(g.progress.bones) });
    for (const e of g.zanat.stashEntries()) out.push({ k: e.kind, id: e.id, n: e.n });
    for (const [id, n] of Object.entries(g.progress.divljina?.res || {})) if (n > 0 && RESURSI[id]) out.push({ k: 'res', id, n });
    return out;
  }

  koliko(k, id) {
    return this.imam().find((s) => s.k === k && s.id === id)?.n || 0;
  }

  dodaj(kljuc) {
    if (this.r?.faza !== 'ponuda') return;
    const s = this.imam().find((x) => kljucStavke(x) === kljuc);
    if (!s) return;
    const zasto = this.zasto(s);
    if (zasto) return this.obavijest(zasto, '🔒', 'Samo tvoje');
    const u = this.moje.find((x) => kljucStavke(x) === kljuc);
    if (!u && this.moje.length >= MJESTA) return this.obavijest(`U jednu razmjenu stane najviše ${MJESTA} različitih stvari.`);
    this.sel = kljuc;
    this.postavi(kljuc, (u?.n || 0) + (s.k === 'kosti' ? 10 : 1));
  }

  zasto(s) {
    return neMozeSeDati(s.k, s.id, s.k === 'item' ? { m: this.g.progress.itemMods[s.id] } : null) || (s.k === 'item' && this.g.oprema?.zakljucan?.(s.id) ? 'Predmet je zaključan. Otključaj ga u torbi.' : null);
  }

  kolicina(v) {
    const s = this.moje.find((x) => kljucStavke(x) === this.sel);
    if (s) this.postavi(this.sel, v === 'sve' ? Infinity : v === '0' ? 0 : s.n + Number(v));
  }

  postavi(kljuc, n) {
    if (this.r?.faza !== 'ponuda') return;
    const [k, ...ost] = kljuc.split(':');
    const id = ost.join(':');
    n = Math.max(0, Math.min(n, this.koliko(k, id), VRSTE[k].max));
    const bez = this.moje.filter((x) => kljucStavke(x) !== kljuc);
    if (!n) {
      this.moje = bez;
      this.sel = '';
    } else {
      const nova = k === 'kosti' || k === 'res' ? cistiStavku({ k, id, n }) : this.g.zanat.zaDati(k, id, n);
      if (!nova) return this.obavijest('Ovo se ne može dati.');
      const i = this.moje.findIndex((x) => kljucStavke(x) === kljuc);
      if (i < 0) this.moje.push(nova);
      else this.moje[i] = nova;
    }
    this.sigurno = false;
    this.salji('ponuda', { id: this.r.id, l: this.moje });
  }

  // ------------------------------------------------------------ predaja
  // makni jednu stavku iz torbe; vrati je onakvu kakva je stvarno izašla (ili null)
  izvadi(s) {
    const g = this.g;
    if (s.k === 'kosti') {
      if ((g.progress.bones || 0) < s.n) return null;
      g.progress.bones -= s.n;
      return s;
    }
    if (s.k === 'res') {
      const res = g.progress.divljina?.res;
      if ((res?.[s.id] || 0) < s.n) return null;
      res[s.id] -= s.n;
      if (!res[s.id]) delete res[s.id];
      return s;
    }
    return g.zanat.izvadi(s);
  }

  // sve ili ništa
  izvadiSve(l) {
    const van = [];
    for (const s of l) {
      const x = this.izvadi(s);
      if (!x) {
        this.primiSve(van);
        return null;
      }
      van.push(x);
    }
    return van;
  }

  primiSve(l) {
    const g = this.g;
    for (const s of l) {
      if (s.k === 'kosti') g.progress.bones = (g.progress.bones || 0) + s.n;
      else if (s.k === 'res') {
        const d = (g.progress.divljina = g.progress.divljina || {});
        d.res = d.res || {};
        d.res[s.id] = (d.res[s.id] || 0) + s.n; // i preko ruba torbe: ništa ne propada
      } else g.zanat.primi(s);
    }
  }

  async predaj(m) {
    const l = cistiPonudu(m.l);
    // predaje se samo ono što sam zaista ponudio
    const isto = l && this.r?.id === m.id && JSON.stringify(l) === JSON.stringify(cistiPonudu(this.moje));
    const dao = isto ? this.izvadiSve(l) : null;
    if (!dao) return this.salji('uzeto', { id: m.id, k: m.k, ok: false });
    const zapis = { k: m.k, hid: m.hid, dao, ime: m.ime, t: Date.now() };
    this.g.progress.razmjene.push(zapis);
    const spremljeno = await this.g.spremiOdmah();
    if (!this.g.progress.razmjene.includes(zapis)) return; // u međuvremenu je stiglo „vrati”
    if (!spremljeno) this.vrati(zapis);
    this.salji('uzeto', { id: m.id, k: m.k, ok: spremljeno });
  }

  makni(zapis) {
    this.g.progress.razmjene = this.g.progress.razmjene.filter((x) => x !== zapis);
  }

  vrati(zapis) {
    this.makni(zapis);
    this.primiSve(zapis.dao);
    this.g.updateHud(true);
    this.g.spremiOdmah();
  }

  naIshod(m) {
    const g = this.g;
    const zapis = g.progress.razmjene.find((x) => x.k === m.k);
    if (!zapis || m.ishod === 'traje') return;
    if (m.ishod === 'gotovo') {
      const dobio = (Array.isArray(m.l) ? m.l : []).map(cistiStavku).filter(Boolean);
      this.makni(zapis);
      this.primiSve(dobio);
      const st = g.progress.stats;
      const poklon = zapis.dao.length && !dobio.length;
      if (poklon) {
        st.gifts = (st.gifts || 0) + 1;
        g.unlock('darezljiv');
      } else if (zapis.dao.length) {
        st.razmjena = (st.razmjena || 0) + 1;
        g.unlock('trgovac');
      }
      g.updateHud(true);
      g.spremiOdmah();
      this.zatvori();
      g.audio.success();
      g.ui.toast({ icon: '🤝', title: poklon ? `Poklonjeno: ${m.ime}` : `Razmjena gotova: ${m.ime}`, text: dobio.length ? `Dobivaš: ${dobio.map((s) => this.opis(s)).join(', ')}` : `Daješ: ${zapis.dao.map((s) => this.opis(s)).join(', ')}`, kind: 'quest', ms: 8000 });
      return;
    }
    // vraćeno, ili isti server za ovu razmjenu ne zna; na drugom serveru se čeka sat vremena
    if (m.ishod === 'nepoznato' && m.hid !== zapis.hid && Date.now() - zapis.t < POVRAT_MS) return;
    this.vrati(zapis);
    if (m.ishod === 'nepoznato') this.obavijest(`Razmjena s ${zapis.ime} nije dovršena. Tvoje stvari su opet u torbi.`);
  }

  povratak(m) {
    // nakon pukle veze server više ne drži otvorenu ponudu
    this.poziv = this.zovem = null;
    if (this.r && (this.r.faza === 'ponuda' || !m?.resumed)) this.zatvori();
    this.pitajIshode();
  }

  pitajIshode() {
    for (const z of this.g.progress.razmjene) this.salji('ishod', { k: z.k });
  }

  // ------------------------------------------------------------ prikaz
  ime(s) {
    if (s.k === 'kosti') return 'Kosti';
    if (s.k === 'res') return RESURSI[s.id].name.replace(/^./, (c) => c.toUpperCase());
    return this.g.zanat.imeStavke(s);
  }
  ikona(s) {
    if (s.k === 'kosti') return '🦴';
    if (s.k === 'res') return RESURSI[s.id].icon;
    return this.g.zanat.icon(s.k, s.id);
  }
  opis(s) {
    return `${this.ime(s)}${s.n > 1 ? ` ×${s.n}` : ''}`;
  }
  boja(s) {
    return RARITY[s.k === 'kosti' || s.k === 'res' ? 'common' : this.g.zanat.rarityOf(s.k, s.id)]?.color || '#ccc';
  }

  celija(s, radnja, { n = s.n, on = false, lock = '', tudja = false } = {}) {
    const key = (tudja ? 'on|' : '') + kljucStavke(s);
    return `<button type="button" class="zCell${on ? ' on' : ''}${lock ? ' rzLock' : ''}" data-r="${radnja}" data-v="${esc(key)}" data-f="${radnja}:${esc(key)}" style="--r:${this.boja(s)}" title="${esc(lock || this.ime(s))}">
      <span class="zIcon">${this.ikona(s)}</span><span class="zQty">×${n}</span><span class="zName">${esc(this.ime(s))}</span>${lock ? '<span class="zTag">🔒 samo tvoje</span>' : ''}</button>`;
  }

  // što znam o odabranoj stvari (i tuđoj, da se vidi što se dobiva)
  detalj() {
    const moja = this.moje.find((s) => kljucStavke(s) === this.sel);
    const tudja = this.sel.startsWith('on|') ? this.r.on.l.find((s) => `on|${kljucStavke(s)}` === this.sel) : null;
    const s = moja || tudja;
    if (!s) return '<div class="rzDetalj muted">Dodirni svoju stvar dolje da je ponudiš. Dodirni ponuđenu stvar da vidiš što je.</div>';
    const rar = s.k === 'kosti' || s.k === 'res' ? '' : RARITY[this.g.zanat.rarityOf(s.k, s.id)]?.name || '';
    const opis = s.k === 'kosti' ? 'Za kupnju i izradu.' : s.k === 'res' ? 'Materijal za gradnju i izradu u Divljini.' : this.g.zanat.opisStvari(s.k, s.id, s.m);
    const utori = s.k === 'item' ? this.g.zanat.utoriStavke(s) : '';
    const jacina = s.k === 'item' ? `razina ${razinaPredmeta(s.id)} · snaga ${snagaPredmeta(s.id)}` : '';
    const nosi = tudja && s.k === 'item' ? this.g.zanat.zastoNeNosi(s.id) : '';
    const imam = tudja ? this.koliko(s.k, s.id) : 0;
    const b = (v, t) => `<button type="button" class="dlgBtn small" data-r="kol" data-v="${v}" data-f="kol:${v}">${t}</button>`;
    const kol = moja && this.r.faza === 'ponuda' ? `<div class="rzKol">${VRSTE[s.k].max > 1 ? `${b('-10', '−10')}${b('-1', '−1')}<b>×${s.n}</b>${b('1', '+1')}${b('10', '+10')}${b('sve', 'Sve')}` : ''}${b('0', '✕ Makni')}</div>` : '';
    return `<div class="rzDetalj"><span class="zIcon">${this.ikona(s)}</span><div class="rzTekst"><b style="color:${this.boja(s)}">${esc(this.opis(s))}</b> <small>${esc([VRSTE[s.k].name, rar, jacina, imam ? `već imaš ×${imam}` : ''].filter(Boolean).join(' · '))}</small><div>${esc(opis)}</div>${utori ? `<div>${esc(utori)}</div>` : ''}${nosi ? `<div class="rzUpoz">${esc(nosi)}</div>` : ''}</div>${kol}</div>`;
  }

  crtaj() {
    if (!this.r || !this.otvoren) return;
    const { r } = this;
    const on = r.on;
    const predaja = r.faza === 'predaja';
    const fokus = document.activeElement?.dataset?.f;
    const skrol = this.body.querySelector('.rzTorba')?.scrollTop || 0;
    const prazna = (t) => `<div class="rzPrazno">${t}</div>`;
    const sve = this.imam();
    const vrste = ['sve', ...Object.keys(VRSTE).filter((k) => sve.some((s) => s.k === k))];
    if (!vrste.includes(this.vrsta)) this.vrsta = 'sve';
    const uPonudi = new Map(this.moje.map((s) => [kljucStavke(s), s.n]));
    const torba = sve
      .filter((s) => this.vrsta === 'sve' || s.k === this.vrsta)
      .map((s) => ({ s, n: s.n - (uPonudi.get(kljucStavke(s)) || 0) }))
      .filter((x) => x.n > 0)
      .map(({ s, n }) => this.celija(s, 'dodaj', { n, lock: this.zasto(s) || '' }))
      .join('');
    const ceka = Date.now() - this.promjena < PROMJENA_MS;
    const ista = JSON.stringify(cistiPonudu(r.ja.l)) === JSON.stringify(cistiPonudu(this.moje));
    const nesto = this.moje.length || on.l.length;
    const proc = procjena(this.moje, on.l);
    const upoz = proc === 'poklon' ? `Za ovo ne dobivaš ništa: to je poklon za igrača ${on.ime}.` : proc === 'malo' ? 'Pazi: daješ puno više nego što dobivaš.' : '';
    let gumb;
    if (predaja) gumb = '<span class="rzCeka">⏳ Predajem stvari…</span>';
    else if (r.ja.ok) gumb = `<span class="rzCeka">Čeka se ${esc(on.ime)}…</span><button type="button" class="dlgBtn" data-r="slazem" data-v="ne" data-f="ne">Predomislio/la sam se</button>`;
    else gumb = `<button type="button" class="dlgBtn primary" data-r="slazem" data-f="da" ${nesto && ista && !ceka ? '' : 'disabled'}>${this.sigurno && proc ? (proc === 'poklon' ? '🎁 Da, poklanjam' : '✅ Da, svejedno') : '✅ Slažem se'}</button>`;
    const stupac = (naslov, l, ok, celije) => `<div class="rzStrana${ok ? ' ok' : ''}"><div class="rzNaslov"><b>${naslov}</b><span>${ok ? '✅ slaže se' : `${l.length}/${MJESTA}`}</span></div><div class="zGrid">${celije}</div></div>`;
    this.body.innerHTML = `
      <div class="rzPonude">
        ${stupac('Ti daješ', this.moje, r.ja.ok, this.moje.map((s) => this.celija(s, 'biraj', { on: this.sel === kljucStavke(s) })).join('') || prazna('Još ništa'))}
        ${stupac(`${esc(on.ime)} daje`, on.l, on.ok, on.l.map((s) => this.celija(s, 'biraj', { on: this.sel === `on|${kljucStavke(s)}`, tudja: true })).join('') || prazna('Još ništa'))}
      </div>
      ${this.detalj()}
      <div class="rzPotvrda">${upoz && !r.ja.ok ? `<span class="rzUpoz">${esc(upoz)}</span>` : ceka ? `<span class="rzUpoz">${esc(on.ime)} je promijenio/la ponudu. Pogledaj je još jednom.</span>` : '<span></span>'}
        <div class="rzGumbi">${predaja ? '' : '<button type="button" class="dlgBtn" data-r="prekini" data-f="prekini">Prekini</button>'}${gumb}</div></div>
      <div class="rzVrste">${vrste.map((k) => `<button type="button" class="zTab${this.vrsta === k ? ' on' : ''}" data-r="vrsta" data-v="${k}" data-f="vrsta:${k}">${k === 'sve' ? '🎒 Sve' : `${VRSTE[k].icon} ${VRSTE[k].name}`}</button>`).join('')}</div>
      <div class="rzTorba"><div class="zGrid">${torba || prazna('Ovdje nemaš više ništa za dati. Ono što pas nosi prvo skini u torbi (I).')}</div></div>`;
    const t = this.body.querySelector('.rzTorba');
    if (t) t.scrollTop = skrol;
    if (fokus) this.body.querySelector(`[data-f="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
    clearTimeout(this.opet);
    if (ceka) this.opet = setTimeout(() => this.crtaj(), PROMJENA_MS + 50 - (Date.now() - this.promjena));
  }

  // mala kartica na vrhu ekrana: poziv, čekanje ili smanjena razmjena
  crtajKarticu() {
    if (!this.kart) return;
    const b = (r, t, p = '') => `<button type="button" class="dlgBtn small ${p}" data-r="${r}">${t}</button>`;
    const dodir = this.g.isTouch();
    let html = '';
    if (this.poziv) html = `<span>🤝 <b>${esc(this.poziv.ime)}</b> želi razmjenu${dodir ? '' : ' <small>(Y)</small>'}</span>${b('prihvati', 'Prihvati', 'primary')}${b('odbij', 'Ne sada')}`;
    else if (this.zovem) html = `<span>🤝 Čekam odgovor: <b>${esc(this.zovem.ime)}</b></span>${b('opozovi', 'Odustani')}`;
    else if (this.r && !this.otvoren) html = `<span>🤝 Razmjena: <b>${esc(this.r.on.ime)}</b></span>${b('otvori', 'Otvori', 'primary')}${this.r.faza === 'ponuda' ? b('prekini', 'Prekini') : ''}`;
    if (html !== this.kartHtml) {
      this.kartHtml = html;
      this.kart.innerHTML = html;
    }
    this.kart.classList.toggle('hidden', !html);
  }

  update() {
    const now = Date.now();
    if (this.poziv && this.poziv.do + 1000 < now) this.poziv = null;
    if (this.zovem && this.zovem.do + 3000 < now) this.zovem = null;
    if (this.r || this.poziv || this.zovem || this.kartHtml) this.crtajKarticu();
  }
}
