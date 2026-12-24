// Tipke na zaslonu računala: ono što su na mobitelu gumbi, ovdje su pločice sa slikom, imenom i
// tipkom. Pokazuju tipku koju je igrač sam odabrao, a na kontroleru njegov gumb. Mogu se i kliknuti.
// Ovdje se i računa gdje stanu pločice, donja traka i chat, da se ništa ne preklapa.
import { tipke } from './tipke.js';

// id namjerno nije ista riječ kao ime: imena se prevode (prijevod/rijeci.json)
const PLOCICE = [
  { id: 'hod', ikona: '🐕', ime: 'hodaj', pad: '🕹️' },
  // gas, kočnica i nos vide se samo u letu (letenje.css)
  { id: 'ubrzaj', kod: 'KeyW', ikona: '⏫', ime: 'gas', pad: 'RT', drzi: true },
  { id: 'koci', kod: 'KeyS', ikona: '⏬', ime: 'koči', pad: 'LT', drzi: true },
  { id: 'visina', ikona: '↕️', ime: 'nos', pad: '🕹️' },
  { id: 'brzo', kod: 'ShiftLeft', ikona: '🏃', ime: 'trk', pad: 'L3' },
  { id: 'gore', kod: 'Space', ikona: '⤒', ime: 'skok', pad: 'A', drzi: true },
  { id: 'akcija', kod: 'KeyE', ikona: '🐾', ime: 'radnja', pad: 'X' },
  { id: 'nos', kod: 'KeyF', ikona: '👃', ime: 'njuh', pad: 'Y' },
  { id: 'glas', kod: 'KeyB', ikona: '📣', ime: 'laj', pad: 'B' },
  { id: 'ples', ikona: '🎭', ime: 'pokreti' },
  { id: 'polako', kod: 'CapsLock', ikona: '🐢', ime: 'šuljaj', pad: 'L3 ×2' },
];

const RUB = 16; // razmak od ruba zaslona
const RAZMAK = 12;
export const TIPKE_SIRINA = 132; // dva stupca pločica
export const TRAKA_DIVLJINA = 326; // pola trake u Divljini (gradnja.css)

/**
 * Gdje što stane. W, H = zaslon; s = veličina sučelja; mm = širina minimape u kutu (0 = nije ondje);
 * n = broj gumba u donjoj traci. Vraća tipke: 'uz' (lijevo od minimape), 'iznad' nje ili 'nema';
 * natpisi = imena ispod slika; gumb = širina gumba; stupaca i redova donje trake; chat = visina od dna.
 */
export function rasporediHud({ W, H, s = 1, mm = 220, n = 9, divljina = false }) {
  const desno = mm ? mm + RUB + RAZMAK : RUB;
  const slobodno = W / 2 - desno - TIPKE_SIRINA * s - RAZMAK; // od sredine do pločica
  let r;
  if (divljina) {
    // dno sredine pripada traci sa šapicama i moćima, pa izbornici stoje lijevo od nje
    const mjesta = (W / 2 - TRAKA_DIVLJINA - RUB - RAZMAK) / s - 8;
    const natpisi = Math.floor(mjesta / 60) >= Math.min(6, n);
    const gumb = natpisi ? 60 : 46;
    const redova = Math.ceil(n / Math.max(3, Math.min(n, Math.floor(mjesta / gumb))));
    r = { uz: slobodno >= TRAKA_DIVLJINA, natpisi, gumb, redova, stupaca: Math.ceil(n / redova) };
  } else {
    const pola = (gumb) => ((n * gumb + 8) / 2) * s;
    const gumb = [60, 48, 40].find((g) => pola(g) <= slobodno);
    // ne stanu jedno uz drugo ni sitni gumbi: pločice idu iznad minimape
    r = { uz: !!gumb, natpisi: gumb === 60, gumb: gumb || (pola(48) <= W / 2 - desno ? 48 : 40), redova: 1, stupaca: n };
  }
  const visina = r.redova * (r.natpisi ? 54 : 46) + 8;
  const trakaLijevo = divljina ? 0 : W / 2 - ((n * r.gumb + 8) / 2) * s;
  const chatDesno = RUB + Math.min(430, W * 0.42) * s;
  const iznadStane = H - (mm ? mm + 58 : RUB) - 112 * s >= 300;
  return {
    tipke: r.uz ? 'uz' : iznadStane ? 'iznad' : 'nema',
    natpisi: r.natpisi, gumb: r.gumb, stupaca: r.stupaca, redova: r.redova,
    chat: chatDesno + RAZMAK > trakaLijevo ? visina * s + RUB + 10 : RUB,
  };
}

/** Što piše na pločici: igračeva tipka ili gumb kontrolera. */
export function natpisTipke(p, { pad = false, naziv = (k) => tipke.naziv(k) } = {}) {
  if (pad && p.pad) return p.pad;
  if (p.id === 'hod') return ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(naziv).join('').slice(0, 9);
  if (p.id === 'visina') return `${naziv('ArrowUp')} ${naziv('ArrowDown')}`;
  if (p.id === 'ples') return `drži ${pad ? 'B' : naziv('KeyB')}`;
  return naziv(p.kod);
}

export class TipkeHud {
  constructor({ platform, press, release, tap }) {
    this.platform = platform;
    this.sig = '';
    const el = document.getElementById('tipkeHud');
    // hodanje je samo natpis, ostalo se može i kliknuti
    el.innerHTML = PLOCICE.map((p) => {
      const sadrzaj = `<kbd></kbd><i>${p.ikona}</i><small>${p.ime}</small>`;
      return p.id === 'hod' || p.id === 'visina' ? `<div class="tipka" data-tipka="${p.id}">${sadrzaj}</div>` : `<button type="button" class="tipka" data-tipka="${p.id}">${sadrzaj}</button>`;
    }).join('');
    this.el = el;
    this.polja = PLOCICE.map((p) => ({ p, b: el.querySelector(`[data-tipka="${p.id}"]`) }));
    for (const { p, b } of this.polja) {
      if (p.id === 'hod' || p.id === 'visina') continue;
      const slovo = p.kod === 'Space' ? ' ' : (p.kod || '').replace('Key', '').toLowerCase();
      let drzi = false;
      const pusti = () => {
        if (!drzi) return;
        drzi = false;
        release(p.kod, slovo);
      };
      b.addEventListener('pointerdown', (e) => {
        if (platform.hud?.editing || e.button) return;
        e.preventDefault(); // bez fokusa: razmaknica bi inače opet pritisnula gumb
        const g = platform.game;
        if (!g) return;
        if (p.id === 'ples') g.pokreti?.otvori();
        else if (p.id === 'brzo') {
          if (g.keys.has(p.kod)) g.keys.delete(p.kod);
          else g.keys.add(p.kod);
          this.osvjezi();
        } else if (p.drzi) {
          drzi = true;
          press(p.kod, slovo);
        } else tap(p.kod, slovo);
      });
      for (const v of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(v, pusti);
    }
    el.addEventListener('mousedown', (e) => e.stopPropagation());
    // pritisnuta tipka zasvijetli i na zaslonu
    const svijetli = (e) => {
      const kod = e.code === 'ShiftRight' ? 'ShiftLeft' : e.code;
      const x = this.polja.find(({ p }) => p.kod === kod);
      if (x && kod !== 'CapsLock' && kod !== 'ShiftLeft') x.b.classList.toggle('down', e.type === 'keydown');
      else if (x) setTimeout(() => this.osvjezi());
    };
    window.addEventListener('keydown', svijetli);
    window.addEventListener('keyup', svijetli);
    window.addEventListener('blur', () => this.polja.forEach(({ b }) => b.classList.remove('down')));
    window.addEventListener('resize', () => this.osvjezi());
    setInterval(() => this.osvjezi(), 300);
  }

  osvjezi() {
    const g = this.platform.game;
    if (!g || document.hidden || document.body.classList.contains('touchMode')) return;
    const pad = this.platform.pad.index != null && !this.platform.pad.tipke;
    for (const { p, b } of this.polja) {
      const t = natpisTipke(p, { pad });
      const kbd = b.firstElementChild;
      if (kbd.textContent !== t) kbd.textContent = t;
    }
    const oznaci = (id, da) => this.el.querySelector(`[data-tipka="${id}"]`).classList.toggle('on', !!da);
    oznaci('brzo', g.keys.has('ShiftLeft') || g.keys.has('ShiftRight') || this.platform.pad.sprint);
    oznaci('polako', g.suljanje);
    this.rasporedi();
  }

  rasporedi() {
    const b = document.body;
    const mapa = document.getElementById('minimapWrap');
    const traka = document.getElementById('helpHint');
    const s = this.platform.hud?.s.scale || 1;
    const mm = mapa && !mapa.classList.contains('hudMoved') && !b.classList.contains('hudNoMap') ? mapa.offsetWidth || 220 : 0;
    const poc = b.classList.contains('pocetnik');
    const n = [...(traka?.children || [])].filter((x) => !(poc && x.classList.contains('kasnije'))).length;
    const divljina = b.classList.contains('uDivljini');
    const W = window.innerWidth;
    const H = window.innerHeight;
    // na niskom ekranu chat ne smije preko popisa questova
    const popis = document.getElementById('questTracker');
    const popisDno = popis && !popis.classList.contains('hudMoved') ? Math.round(popis.getBoundingClientRect().bottom) : 0;
    const dvaReda = b.classList.contains('dvaReda'); // traka za gradnju je viša
    const sig = [W, H, s, mm, n, divljina, popisDno, dvaReda].join();
    if (sig === this.sig) return;
    this.sig = sig;
    const r = rasporediHud({ W, H, s, mm, n, divljina });
    this.el.dataset.mjesto = r.tipke;
    b.classList.toggle('dockNatpisi', r.natpisi);
    const css = document.documentElement.style;
    css.setProperty('--dock', `${r.gumb}px`);
    css.setProperty('--dock-n', r.stupaca);
    // u Divljini su izbornici u kutu ispod popisa questova: dugačak popis se tada pomiče kotačićem
    const podPopisom = divljina ? (traka?.getBoundingClientRect().height || 0) + 10 : 0;
    css.setProperty('--popis-visina', `${Math.max(120, Math.round((H - RUB - podPopisom) / s - 104 - 50))}px`);
    const mjesta = H - r.chat - popisDno - 10;
    const pokraj = divljina && mjesta < 50; // nema mjesta iznad donje trake, pa stoji desno od nje
    css.setProperty('--chat-dno', `${Math.round((pokraj ? (dvaReda ? 142 : 100) : r.chat) / s)}px`);
    css.setProperty('--chat-lijevo', `${Math.round((pokraj ? RUB + (r.stupaca * r.gumb + 8) * s + RAZMAK : RUB) / s)}px`);
    css.setProperty('--chat-visina', `${pokraj ? 64 : Math.max(24, Math.min(190, Math.round(mjesta / s)))}px`);
    css.setProperty('--tipke-desno', `${Math.round((r.tipke === 'uz' && mm ? mm + RUB + RAZMAK : RUB) / s)}px`);
    css.setProperty('--tipke-dno', `${Math.round((r.tipke === 'iznad' && mm ? mm + 58 : RUB) / s)}px`);
  }
}
