// Donja traka u Divljini: dodir, dugo držanje i mali izbornik iznad trake.
// Mjesto 0 su šapice (dodir: šapa, držanje: izbor šapica), 1–7 dijelovi ili hrana
// (držanje: što ide na to mjesto), 'hrana' jede odabrano jelo (držanje: izbor), 'meni' otvara izradu.
import { SAPICE, IZVORI, DIJELOVI } from './gradnja-podaci.js';
import { dostupneSapice, izdrzeJos, mozeGrebati, udioSapica } from './gradnja-logika.js';
import { jelo, koliko, ostatak, popisJela } from './hrana.js';
import { keyText } from './ui.js';

export const DRZANJE_MS = 380; // kraće od sustavnog dugog pritiska na mobitelu
const KRATKE = { bose: 'Bose šape', pruce: 'Od pruća', koza: 'Kožnate', kremen: 'Kremene', kandze: 'Željezne kandže', kristal: 'Kristalne' };
const POMAK = 16; // prst koji klizne dalje od ovoga nije dodir
const TIPKE = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Digit7: 6, Digit8: 7, Digit9: 'meni', Digit0: 'hrana' };
const ESC = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mjestoOd = (el) => {
  const v = el?.closest?.('[data-t]')?.dataset.t;
  return v == null ? null : v === 'meni' || v === 'hrana' ? v : Number(v);
};

export class BrzaTraka {
  constructor(gradnja) {
    this.d = gradnja;
    this.g = gradnja.g;
    this.meni = null; // { vrsta: 'sapice' | 'hrana', mjesto, stavke, kljuc }
    this.zadnjiPritisak = -Infinity;
    this.drzi = null; // { mjesto, id | code, x, y, timer, gotov }
    this.dno = gradnja.dno;
    this.el = this.dno.querySelector('#dvMeni');
    this.slusaci = [];
    const on = (cilj, tip, fn, opt) => {
      cilj.addEventListener(tip, fn, opt);
      this.slusaci.push([cilj, tip, fn, opt]);
    };
    on(this.dno, 'pointerdown', (e) => {
      const m = mjestoOd(e.target);
      if (m == null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      this.pritisni(m, { id: e.pointerId, x: e.clientX, y: e.clientY });
      e.target.closest('[data-t]').classList.add('drzim');
    });
    // na prozoru, jer se traka smije iscrtati ispod prsta
    on(window, 'pointermove', (e) => {
      const p = this.drzi;
      if (p && p.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > POMAK) this.odustani();
    }, true);
    on(window, 'pointerup', (e) => this.drzi?.id === e.pointerId && this.pusti(), true);
    on(window, 'pointercancel', (e) => this.drzi?.id === e.pointerId && this.odustani(), true);
    on(window, 'keyup', (e) => this.drzi?.code && this.drzi.code === e.code && this.pusti());
    on(window, 'blur', () => this.odustani());
    on(document, 'pointerdown', (e) => this.meni && !this.dno.contains(e.target) && this.zatvori(), true);
    on(this.dno, 'contextmenu', (e) => {
      e.preventDefault();
      const m = mjestoOd(e.target);
      // desni klik mišem je isto što i držanje; na dodir držanje već radi tajmer
      if (m != null && e.pointerType !== 'touch' && !this.drzi) this.otvoriZa(m);
    });
    on(this.dno, 'click', (e) => {
      const b = e.target.closest('[data-m]');
      if (b) {
        e.preventDefault();
        this.odaberi(b.dataset.m);
        return;
      }
      // klik bez pokazivača (tipkovnica, čitač ekrana); pravi dodir je riješen na pointerup,
      // pa se klik koji nakon njega pošalje netko drugi (npr. dodir.js) ne broji
      const m = mjestoOd(e.target);
      if (m != null && e.detail === 0 && performance.now() - this.zadnjiPritisak > 700) this.dodir(m);
    });
  }
  dispose() {
    this.odustani();
    for (const [c, t, f, o] of this.slusaci) c.removeEventListener(t, f, o);
  }

  // ------------------------------------------------------------ dodir i držanje
  pritisni(mjesto, izvor) {
    this.odustani();
    const p = { mjesto, ...izvor, gotov: false };
    if (mjesto !== 'meni') {
      p.timer = setTimeout(() => {
        p.gotov = true;
        navigator.vibrate?.(18);
        this.otvoriZa(mjesto);
      }, DRZANJE_MS);
    }
    this.drzi = p;
  }
  pusti() {
    const p = this.drzi;
    this.odustani();
    if (p && !p.gotov) this.dodir(p.mjesto);
  }
  odustani() {
    if (!this.drzi) return;
    if (this.drzi.id != null) this.zadnjiPritisak = performance.now();
    clearTimeout(this.drzi.timer);
    this.drzi = null;
    for (const b of this.dno.querySelectorAll('.drzim')) b.classList.remove('drzim');
  }
  dodir(m) {
    const d = this.d;
    if (!d.uDivljini) return;
    if (m === 'meni') {
      this.zatvori();
      d.otvori(d.build ? 'gradnja' : undefined);
      return;
    }
    if (this.meni && this.meni.mjesto === m) {
      this.zatvori();
      return;
    }
    if (m === 0 && !d.build) {
      this.otvoriZa(0); // šapa je već odabrana: ponovni dodir nudi druge šapice
      return;
    }
    this.zatvori();
    if (m === 'hrana') this.jedi(d.st.hrana, 'hrana');
    else if (m > 0 && d.st.traka[m - 1]?.h) this.jedi(d.st.traka[m - 1].h, m);
    else d.odaberiSlot(m);
  }
  jedi(k, m) {
    if (k && koliko(this.g, k) > 0) {
      this.g.hrana.sTrake(k);
      this.d.osvjeziTraku(true);
    } else this.otvoriZa(m); // ništa odabrano ili je potrošeno: ponudi što ima
  }
  /** Tipke 0–9 i Esc; vrati true ako je tipka potrošena. */
  onKey(code) {
    if (this.meni) {
      if (code === 'Escape') {
        this.zatvori();
        return true;
      }
      const n = /^Digit([1-9])$/.exec(code);
      if (n) {
        const s = this.meni.stavke[Number(n[1]) - 1];
        if (s) this.odaberi(s.v);
        return true;
      }
    }
    if (!(code in TIPKE)) return false;
    this.pritisni(TIPKE[code], { code });
    return true;
  }

  // ------------------------------------------------------------ mali izbornik
  otvoriZa(m) {
    if (m === 'meni' || !this.d.uDivljini) return;
    this.d.prekiniGrebanje();
    // uhvaćen miš ne može kliknuti izbornik: pusti ga i vrati kad se izbornik zatvori
    const cv = this.g.canvas;
    if (cv && document.pointerLockElement === cv) {
      this.vratiMis = true;
      document.exitPointerLock?.();
    }
    this.meni = { vrsta: m === 0 ? 'sapice' : 'hrana', mjesto: m, stavke: [], kljuc: '' };
    document.body.classList.add('dvMeniOtv');
    this.el.classList.remove('hidden');
    this.osvjezi();
  }
  zatvori() {
    if (!this.meni) return;
    this.meni = null;
    document.body.classList.remove('dvMeniOtv');
    this.el.classList.add('hidden');
    if (this.vratiMis && !this.g.disposed && !this.g.ui.modalOpen && !this.g.ui.dialogueOpen) {
      try {
        this.g.canvas.requestPointerLock?.()?.catch?.(() => {});
      } catch {
        /* preglednik ne da odmah natrag: klik na scenu opet hvata miš */
      }
    }
    this.vratiMis = false;
  }
  stavke() {
    const { d, g } = this;
    const { st } = d;
    if (this.meni.vrsta === 'sapice') {
      const blizu = d.najbliziIzvor()?.s.tip || null;
      const ime = blizu && IZVORI[blizu].name;
      return {
        naslov: blizu ? `🐾 Čime grebeš? Blizu je: ${ime}` : '🐾 Odaberi šapice za grebanje',
        stavke: [
          { v: 'auto', ikona: '✨', ime: 'Pas bira', opis: 'čuva skuplje šapice', sel: st.sapNacin === 'auto' },
          ...dostupneSapice(st).map((id) => {
            const slabe = blizu && mozeGrebati(blizu, id);
            return { v: `s:${id}`, ikona: SAPICE[id].icon, ime: KRATKE[id] || SAPICE[id].name, opis: slabe ? `preslabe: ${ime}` : blizu && id !== 'bose' ? `izdrže još ${izdrzeJos(st, id, blizu)}× ${ime}` : SAPICE[id].opis, crta: udioSapica(st, id), slabo: !!slabe, sel: st.sapNacin === 'rucno' && st.sapice === id };
          }),
        ],
      };
    }
    const m = this.meni.mjesto;
    const sad = m === 'hrana' ? st.hrana : st.traka[m - 1]?.h;
    const jela = popisJela(g);
    const stavke = jela.map((j) => ({ v: `j:${j.k}`, ikona: j.icon, ime: j.ime, opis: j.opis, broj: j.n, sel: j.k === sad }));
    if (m !== 'hrana') stavke.push({ v: 'dio', ikona: '🧱', ime: 'Dio za gradnju', opis: 'odaberi dio za ovo mjesto' });
    return {
      naslov: m === 'hrana' ? '🍪 Što će biti na gumbu za hranu?' : `Što ide na ${m + 1}. mjesto trake?`,
      napomena: jela.length ? '' : 'Nemaš hrane. Poslastice su u škrinjama, trgovinama i na tržnicama.',
      stavke,
    };
  }
  osvjezi() {
    if (!this.meni) return;
    if (this.g.ui.modalOpen || this.g.ui.dialogueOpen) {
      this.zatvori();
      return;
    }
    const touch = document.body.classList.contains('touchMode');
    const s = this.stavke();
    const kljuc = JSON.stringify([s, touch]);
    if (kljuc === this.meni.kljuc) return;
    this.meni.kljuc = kljuc;
    this.meni.stavke = s.stavke;
    this.el.innerHTML = `<div class="dmNaslov"><span>${ESC(s.naslov)}</span>${this.meni.vrsta === 'sapice' ? '<button type="button" class="dmUredi" data-m="uredi">⚙️ Uredi</button>' : ''}</div>${s.napomena ? `<div class="dmNap">${ESC(s.napomena)}</div>` : ''}<div class="dmRed">${s.stavke
      .map((x, i) => `<button type="button" data-m="${ESC(x.v)}" class="${x.sel ? 'sel' : ''}${x.slabo ? ' slabo' : ''}"><span>${x.ikona}</span><b>${ESC(x.ime)}</b><small>${ESC(x.opis || '')}</small>${x.crta != null && x.crta < 1 ? `<u><s style="width:${Math.round(x.crta * 100)}%"></s></u>` : ''}${x.broj ? `<em>${x.broj}</em>` : ''}${touch || i > 8 ? '' : `<i>${i + 1}</i>`}</button>`)
      .join('')}</div>`;
  }
  odaberi(v) {
    const { d } = this;
    const m = this.meni?.mjesto;
    if (m == null) return;
    if (v === 'uredi' || v === 'dio') this.vratiMis = false; // prozor treba slobodan miš
    this.zatvori();
    if (v === 'uredi') d.otvori('torba');
    else if (v === 'dio') d.otvori('gradnja', m);
    else if (v === 'auto' || v.startsWith('s:')) d.odaberiSapice(v === 'auto' ? null : v.slice(2));
    else if (v.startsWith('j:')) this.staviJelo(m, v.slice(2));
  }
  staviJelo(m, k) {
    const { d } = this;
    if (m === 'hrana') d.st.hrana = k;
    else {
      const isto = d.st.traka.findIndex((x) => x.h === k);
      if (d.slot === m) d.izlazIzGradnje();
      if (isto >= 0) d.st.traka[isto] = d.st.traka[m - 1]; // isto jelo se preseli, ne udvostruči
      d.st.traka[m - 1] = { h: k };
    }
    this.g.audio.ui?.();
    d.spremi();
    d.osvjeziTraku(true);
    const j = jelo(k);
    this.g.ui.toast({ icon: j.icon, title: `${j.ime} je na traci`, text: keyText(`Dodirni je kad želiš jesti${document.body.classList.contains('touchMode') ? '' : ` (tipka ${m === 'hrana' ? 0 : m + 1})`}. Drži za drugi izbor.`) });
  }

  // ------------------------------------------------------------ prikaz jela na traci
  /** { icon, ime, n, traje } za gumb; bez odabira prazno mjesto. */
  prikaz(k) {
    const j = k && jelo(k);
    if (!j) return { icon: '🍪', ime: 'hrana', n: null, traje: 0 };
    return { icon: j.icon, ime: j.ime, n: koliko(this.g, k), traje: Math.ceil(ostatak(this.g, k) * 20) / 20 };
  }
}

/** Kratko ime dijela za usko mjesto na traci. */
const KRATKO = { prozor: 'Prozor', klupa: 'Klupa', krevet: 'Krevet', cvijece: 'Cvijeće', skrinja: 'Škrinja', kucica: 'Kućica', zvono: 'Zvono', lopata_gore: 'Dodaj', lopata_dolje: 'Kopaj' };
export const kratkoIme = (id) => KRATKO[id] || DIJELOVI[id].name;
