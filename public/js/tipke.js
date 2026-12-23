// Preslagivanje tipki: igrač svakoj radnji može dati svoju tipku.
// Ostatak igre i dalje gleda zadane kodove (KeyE, Space…): ovdje se pritisnuta tipka
// prevede u zadani kod prije nego što ga itko drugi vidi.

const LS_KEY = 'bs_tipke';

export const RADNJE = [
  ['KeyW', 'Naprijed'], ['KeyS', 'Natrag'], ['KeyA', 'Lijevo'], ['KeyD', 'Desno'],
  ['ShiftLeft', 'Trk'], ['CapsLock', 'Šuljanje'], ['Space', 'Skok'], ['KeyE', 'Radnja'],
  ['KeyF', 'Njuškaj'], ['KeyB', 'Laj'], ['KeyL', 'Ljubimac'], ['KeyR', 'Sljedeći quest'],
  ['KeyQ', 'Dnevnik'], ['KeyI', 'Torba'], ['KeyC', 'Lik psa'], ['Comma', 'Ukrasi'], ['KeyK', 'Vještine'],
  ['KeyX', 'Napredak'], ['KeyJ', 'Radionica'], ['KeyM', 'Karta'], ['KeyG', 'Izrada (Divljina)'],
  ['KeyY', 'Igrači'], ['Period', 'Moj čopor'], ['KeyZ', 'Pohodi'], ['KeyV', 'Sakrij sučelje'], ['KeyO', 'Postavke'],
];
const ZADANE = new Set(RADNJE.map(([k]) => k));
// Esc, Tab, Enter, brojevi (moći, pokreti, odgovori) i F-tipke ostaju gdje jesu
const smijeSe = (c) => /^(Key[A-Z]|Space|Shift(Left|Right)|CapsLock|Control(Left|Right)|Semicolon|Quote|Comma|Period|Slash|Backslash|IntlBackslash|Bracket(Left|Right)|Minus|Equal|Backquote|Numpad\w+|Arrow\w+)$/.test(c) && !/^Numpad([1-5]|Enter)$/.test(c);

const IMENA = { Space: 'razmaknica', ShiftLeft: 'Shift', ShiftRight: 'desni Shift', CapsLock: 'Caps Lock', ControlLeft: 'Ctrl', ControlRight: 'desni Ctrl', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
const znakovi = {}; // što piše na tipki kod ovog igrača (č, š, ž…), zapamćeno pri odabiru

// Y i Z idu po slovu, ne po mjestu: na hrvatskoj su tipkovnici zamijenjeni
export function fizickaTipka(e) {
  const k = String(e.key || '').toLowerCase();
  return k === 'y' || k === 'z' ? `Key${k.toUpperCase()}` : e.code;
}

export function novaVeza(veze, radnja, tipka) {
  const v = { ...veze };
  const stara = v[radnja] || radnja;
  // tipku već ima druga radnja: zamijene se, da nijedna ne ostane bez tipke
  const druga = RADNJE.map(([k]) => k).find((k) => k !== radnja && (v[k] || k) === tipka);
  v[radnja] = tipka;
  if (druga) v[druga] = stara;
  for (const k of Object.keys(v)) if (v[k] === k) delete v[k];
  return v;
}

// zadani kod za pritisnutu tipku; null = tipka je ostala bez radnje
export function prevedi(veze, tipka) {
  for (const [radnja, t] of Object.entries(veze)) if (t === tipka) return radnja;
  return veze[tipka] ? null : tipka;
}

export function ocistiVeze(o) {
  const v = {};
  if (!o || typeof o !== 'object') return v;
  const zauzete = new Set();
  for (const [r, t] of Object.entries(o)) {
    if (!ZADANE.has(r) || typeof t !== 'string' || !smijeSe(t) || zauzete.has(t)) continue;
    zauzete.add(t);
    v[r] = t;
  }
  // tipka koju koristi netko drugi ne smije istodobno biti i nečija zadana
  for (const [k] of RADNJE) if (!v[k] && zauzete.has(k)) return {};
  return v;
}

class Tipke {
  constructor() {
    this.veze = {};
    this.ceka = null;
    try {
      const s = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
      this.veze = ocistiVeze(s.veze);
      Object.assign(znakovi, s.znakovi || {});
    } catch {
      /* prvi put, privatni način ili test bez preglednika */
    }
    if (typeof window === 'undefined' || !window.addEventListener) return;
    for (const vrsta of ['keydown', 'keyup']) window.addEventListener(vrsta, (e) => this.naTipku(e), true);
  }

  spremi() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ veze: this.veze, znakovi }));
    } catch {
      /* privatni način */
    }
  }

  naTipku(e) {
    if (!e.isTrusted) return; // naši događaji: dodirni gumbi, kontroler, već prevedene tipke
    const tipka = fizickaTipka(e);
    if (this.ceka) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.type !== 'keydown' || e.repeat) return;
      const { radnja, gotovo } = this.ceka;
      if (tipka === 'Escape') {
        this.ceka = null;
        gotovo('');
      } else if (!smijeSe(tipka)) gotovo('Ta je tipka zauzeta za nešto drugo. Probaj drugu.');
      else {
        this.ceka = null;
        if (e.key?.length === 1 && e.key !== ' ') znakovi[tipka] = e.key.toUpperCase();
        this.veze = novaVeza(this.veze, radnja, tipka);
        this.spremi();
        gotovo('');
      }
      return;
    }
    if (!Object.keys(this.veze).length || e.ctrlKey && !tipka.startsWith('Control') || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable)) return;
    const kod = prevedi(this.veze, tipka);
    if (kod === tipka) return;
    e.stopImmediatePropagation();
    if (!kod) return;
    const key = kod === 'Space' ? ' ' : kod.startsWith('Key') ? kod.slice(3).toLowerCase() : kod;
    const novi = new KeyboardEvent(e.type, { code: kod, key, repeat: e.repeat, bubbles: true, cancelable: true });
    if (!(t || window).dispatchEvent(novi)) e.preventDefault();
  }

  // čekaj da igrač pritisne tipku; gotovo(poruka) se zove nakon svakog pokušaja
  postavi(radnja, gotovo) {
    this.ceka = { radnja, gotovo };
  }

  odustani() {
    this.ceka = null;
  }

  vrati() {
    this.veze = {};
    this.ceka = null;
    this.spremi();
  }

  naziv(radnja) {
    const t = this.veze[radnja] || radnja;
    return IMENA[t] || znakovi[t] || t.replace(/^Key/, '').replace(/^Numpad/, 'Num ');
  }
}

export const tipke = new Tipke();
