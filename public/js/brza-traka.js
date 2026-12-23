// Donja traka u Divljini: dodir, dugo držanje i mali izbornik iznad trake.
// Dvije su trake, a tipke 1–9 i 0 idu redom kako gumbi stoje:
// - obična: šapice, pa osam mjesta za moći i hranu ('b0'–'b7'), pa izrada
// - za gradnju (dok gradiš ili stojiš na svom gradilištu): šapice, sedam dijelova ili hrana (1–7),
//   odabrano jelo ('hrana'), pa izrada ('meni')
// Na gradilištu ih 'mijenja' izmjenjuje. Držanje bilo kojeg mjesta otvara izbor za to mjesto.
import { SAPICE, IZVORI, DIJELOVI } from './gradnja-podaci.js';
import { dostupneSapice, izdrzeJos, MOCI_MJESTA, mozeGrebati, staviNaBrzu, udioSapica } from './gradnja-logika.js';
import { jelo, koliko, ostatak, popisJela } from './hrana.js';
import { keyText } from './ui.js';
import { tipke } from './tipke.js';
import { MJESTA, VELIKA_RAZINE } from './napredak-podaci.js';

export const DRZANJE_MS = 380; // kraće od sustavnog dugog pritiska na mobitelu
const KRATKE = { bose: 'Bose šape', pruce: 'Od pruća', koza: 'Kožnate', kremen: 'Kremene', kandze: 'Željezne kandže', kristal: 'Kristalne' };
const POMAK = 16; // prst koji klizne dalje od ovoga nije dodir
const BROJ = /^(?:Digit|Numpad)(\d)$/; // brojevi iznad slova; numerička tipkovnica radi isto, ali nije potrebna
const TIPKA_MIJENJA = 'Minus'; // prva tipka desno od nule
/** Što je pod brojem n (0–9) na traci za gradnju ili na običnoj. */
export function mjestoZaBroj(n, gradnja) {
  if (n === 0) return 'meni';
  if (n === 1) return 0;
  if (!gradnja) return `b${n - 2}`;
  return n === 9 ? 'hrana' : n - 1;
}
/** Broj tipke za mjesto trake (obrnuto od mjestoZaBroj). */
export const brojZaMjesto = (m) => (m === 'meni' ? 0 : m === 'hrana' ? 9 : typeof m === 'string' ? Number(m.slice(1)) + 2 : m + 1);
const obicno = (m) => (/^b\d$/.test(m) ? Number(m.slice(1)) : -1); // 'b3' → 3
const ESC = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mjestoOd = (el) => {
  const v = el?.closest?.('[data-t]')?.dataset.t;
  return v == null ? null : /^\d+$/.test(v) ? Number(v) : v;
};

export class BrzaTraka {
  constructor(gradnja) {
    this.d = gradnja;
    this.g = gradnja.g;
    this.meni = null; // { vrsta: 'sapice' | 'hrana' | 'obicno', mjesto, stavke, kljuc }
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
    if (mjesto !== 'meni' && mjesto !== 'mijenja') {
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
    if (m === 'mijenja') {
      this.zatvori();
      d.zamijeniTraku();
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
    const o = obicno(m);
    if (o >= 0) {
      const x = d.st.brza[o];
      if (!x) this.otvoriZa(m);
      else if (x.h) this.jedi(x.h, m);
      else this.g.moci?.koristi(x.p); // prazno ili zaključano mjesto moći samo kaže što treba
      return;
    }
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
  /** Tipke 0–9, prva desno od nule i Esc; vrati true ako je tipka potrošena. */
  onKey(code) {
    if (this.meni) {
      if (code === 'Escape') {
        this.zatvori();
        return true;
      }
      const n = BROJ.exec(code);
      if (n && n[1] !== '0') {
        const s = this.meni.stavke[Number(n[1]) - 1];
        if (s) this.odaberi(s.v);
        return true;
      }
    }
    if (this.drzi?.code === code) return true; // držana tipka se ponavlja
    const n = BROJ.exec(code);
    if (!n && !(code === TIPKA_MIJENJA && this.d.naGradilistu)) return false;
    this.pritisni(n ? mjestoZaBroj(Number(n[1]), this.d.trakaGradnje) : 'mijenja', { code });
    return true;
  }

  // ------------------------------------------------------------ mali izbornik
  otvoriZa(m) {
    if (m === 'meni' || m === 'mijenja' || !this.d.uDivljini) return;
    this.d.prekiniGrebanje();
    // uhvaćen miš ne može kliknuti izbornik: pusti ga i vrati kad se izbornik zatvori
    const cv = this.g.canvas;
    if (cv && document.pointerLockElement === cv) {
      this.vratiMis = true;
      document.exitPointerLock?.();
    }
    this.meni = { vrsta: m === 0 ? 'sapice' : obicno(m) >= 0 ? 'obicno' : 'hrana', mjesto: m, stavke: [], kljuc: '' };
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
          { v: 'auto', ikona: '✨', ime: 'Auto', opis: 'pas bira i čuva skuplje šapice', sel: st.sapNacin === 'auto' },
          ...dostupneSapice(st).map((id) => {
            const slabe = blizu && mozeGrebati(blizu, id);
            return { v: `s:${id}`, ikona: SAPICE[id].icon, ime: KRATKE[id] || SAPICE[id].name, opis: slabe ? `preslabe: ${ime}` : blizu && id !== 'bose' ? `izdrže još ${izdrzeJos(st, id, blizu)}× ${ime}` : SAPICE[id].opis, crta: udioSapica(st, id), slabo: !!slabe, sel: st.sapNacin === 'rucno' && st.sapice === id };
          }),
        ],
      };
    }
    const m = this.meni.mjesto;
    if (this.meni.vrsta === 'obicno') {
      const x = st.brza[obicno(m)];
      const moci = [];
      for (let p = 0; p < MOCI_MJESTA; p++) {
        const def = g.moci?.mjesto(p)?.def;
        if (def) moci.push({ v: `p:${p}`, ikona: def.icon, ime: def.name, opis: def.desc, sel: x?.p === p });
      }
      const jela = popisJela(g).map((j) => ({ v: `j:${j.k}`, ikona: j.icon, ime: j.ime, opis: j.opis, broj: j.n, sel: j.k === x?.h }));
      return {
        naslov: `Što ide na ${brojZaMjesto(m)}. mjesto trake?`,
        napomena: jela.length ? '' : 'Nemaš hrane. Poslastice su u škrinjama, trgovinama i na tržnicama.',
        stavke: [...jela, ...moci, { v: 'moci', ikona: '⚡', ime: 'Nauči moći', opis: 'odaberi koje moći pas nosi' }, ...(x ? [{ v: 'prazno', ikona: '✖️', ime: 'Isprazni', opis: 'mjesto ostaje prazno' }] : [])],
      };
    }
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
    if (v === 'uredi' || v === 'dio' || v === 'moci') this.vratiMis = false; // prozor treba slobodan miš
    this.zatvori();
    if (v === 'uredi') d.otvori('torba');
    else if (v === 'dio') d.otvori('gradnja', m);
    else if (v === 'moci') this.g.put?.otvori('moci');
    else if (v === 'prazno' || v.startsWith('p:')) {
      staviNaBrzu(d.st.brza, obicno(m), v === 'prazno' ? null : { p: Number(v.slice(2)) });
      this.g.audio.ui?.();
      d.spremi();
      d.osvjeziTraku(true);
    }
    else if (v === 'auto' || v.startsWith('s:')) d.odaberiSapice(v === 'auto' ? null : v.slice(2));
    else if (v.startsWith('j:')) this.staviJelo(m, v.slice(2));
  }
  staviJelo(m, k) {
    const { d } = this;
    if (m === 'hrana') d.st.hrana = k;
    else if (obicno(m) >= 0) staviNaBrzu(d.st.brza, obicno(m), { h: k });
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
    this.g.ui.toast({ icon: j.icon, title: `${j.ime} je na traci`, text: keyText(`Dodirni je kad želiš jesti${document.body.classList.contains('touchMode') ? '' : ` (tipka ${brojZaMjesto(m)})`}. Drži za drugi izbor.`) });
  }

  // ------------------------------------------------------------ moći na običnoj traci
  /** { icon, ime, znak, cls } za gumb moći na mjestu p (0–3, a 4 je velika moć). */
  prikazMoci(p) {
    const { moci } = this.g;
    const m = moci?.mjesto(p);
    if (m) return { icon: m.def.icon, ime: m.def.name, znak: '', cls: `dvMoc${p === 4 ? ' velika' : ''}` };
    const treba = p === 4 ? VELIKA_RAZINE[0] : MJESTA[p];
    if ((moci?.razina || 1) < treba) return { icon: '⚡', ime: 'moć', znak: `🔒${treba}`, cls: 'dvMoc lock' };
    return { icon: '＋', ime: 'moć', znak: '', cls: 'dvMoc prazno' };
  }
  /** Čekanje i učinak moći: mijenja se stalno, pa ne crta traku ispočetka. */
  osvjeziMoci() {
    const { moci } = this.g;
    if (!moci) return;
    for (const b of this.dno.querySelectorAll('#dvTraka [data-p]')) {
      const m = moci.mjesto(Number(b.dataset.p));
      const c = m ? moci.cekanje(m.def.id) : 0;
      const cd = m && moci.cd[m.def.id];
      b.style.setProperty('--p', `${c > 0 ? Math.round((c / (cd.do - cd.od)) * 360) : 0}deg`);
      const sek = b.querySelector('.dvSek');
      const t = c > 0 ? String(Math.ceil(c)) : '';
      if (sek && sek.textContent !== t) sek.textContent = t;
      b.classList.toggle('radi', !!m && moci.efekti.some((e) => e.id === m.def.id));
      b.classList.toggle('ne', !!m && !!moci.zasto(m.def));
    }
  }
  /** Moć sada ne može: gumb se zatrese. */
  zatresi(p) {
    const b = this.dno.querySelector(`#dvTraka [data-p="${p}"]`);
    if (!b) return;
    b.classList.remove('tresi');
    void b.offsetWidth;
    b.classList.add('tresi');
  }
  get tipkaMijenja() {
    const n = tipke.naziv(TIPKA_MIJENJA);
    return n === TIPKA_MIJENJA ? '-' : n;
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
