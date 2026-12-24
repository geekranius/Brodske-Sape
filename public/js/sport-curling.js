// Curling u igri: ciljanje, zalet i puštanje kamena, metenje, psi na ledu, kamera i ploča s rezultatom.
// Pravila i fizika su u curling-logika.js, a sobe, ekipe i nagrade u sport.js. Utakmicu računa voditelj.
// Poruke: { k: 's' } stanje utakmice (voditelj svima), { k: 'r' } što je pas napravio (cilja, pušta, mete).
import * as THREE from 'three';
import {
  STAZA, KAMEN, CurlingIgra, BOTOVI, CILJANJE, ZALET, bacac, razmisli, greskaBota, putKamena, rjesenje,
  tezinaUBrzinu, imeTezine, snagaMetenja,
} from './curling-logika.js';
import { EKIPE, uSvijet, smjer, stazeMjesta, kamenMesh, metlaMesh, ciljMesh, putMesh, dodajCurling, sudariCurlinga, BOJE_KUCE, LED_Y } from './curling-svijet.js';
import { BORILISTE, CURLING_SPORT } from './sport-curling-pravila.js';
import { SportKamera } from './sport-kamera.js';
import { uz } from './sport-logika.js';
import { pomocZa } from './sport-lakse.js';
import { textBoard } from './papuk.js';
import { boxCollider } from './physics.js';
import { createDog } from './models.js';
import { keyText } from './ui.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const steg = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = (n) => Math.round(n * 100) / 100;
const BRZE = 4;
const TEZINA = ['lagan', 'srednji', 'jak'];
const METACI = [['rexe', 'koda'], ['balto', 'mo']]; // psi koji pomažu mesti kad ih u ekipi nema dovoljno
/** Uputa za glavni gumb: na mobitelu ovdje nema gumba za skok, nego veliki gumb s natpisom. */
const uputa = (t, gumb) => (document.body.classList.contains('touchMode') ? t.replace('[Skok]', `<b>${gumb}</b>`) : keyText(t));
const kratko = () => window.matchMedia?.('(pointer: coarse)').matches;

/** Curling u Sportskom svijetu. Na Papuku stazu slaže papuk.js. */
export function curlingSvijet(W) {
  const m = CURLING_SPORT;
  sudariCurlinga(m, (cx, cz, w, d, rot, h) => {
    const base = W.gy(cx, cz);
    W.stalniSudar(Object.assign(boxCollider(cx, cz, w, d, rot, base + h), { base }));
  });
  W.mjesto(m.x, m.z, () => dodajCurling(m, { textBoard, gy: W.gy }), { doseg: 170, r: 26 });
}

export class Curling {
  constructor(u) {
    this.u = u;
    this.g = u.g;
    this.vozi = true;
    this.kam = new SportKamera();
    this.ploca = true;
    this.bezKrugova = true; // na uskoj stazi bi prekrili led
    this.poza = 'stoji';
    this.st = stazeMjesta(BORILISTE[u.def.id])[0];
    this.y0 = this.g.world.groundHeight(this.st.x, this.st.z);
    this.igra = new CurlingIgra({ format: u.p.staza, seed: u.sjeme, varijanta: u.p.varijanta });
    // čisto bacanje: koliko igla smije biti izvan sredine; na lakom je polje šire, a igla mirnija
    this.pomoc = pomocZa(u.p);
    this.cisto = 0.08 + (this.pomoc.sire - 1) * 0.35;
    this.metlaX = 0;
    this.tezina = 0.523;
    this.rot = 1;
    this.namjesti();
    this.dah = 1;
    this.mete = new Map(); // pas → { s: snaga, t }
    this.dog = 0; // broj zadnjeg događaja
    this.slao = 0;
    this.gumb = false;
    this.drz = {};
    this.root = new THREE.Group();
    this.root.userData.razmakIgnore = true;
    this.g.scene.add(this.root);
    this.kamenje = [];
    this.metle = [0, 1].map((t) => [0, 1].map(() => {
      const m = metlaMesh(t);
      m.visible = false;
      this.root.add(m);
      return m;
    }));
    this.ciljM = ciljMesh();
    this.putM = putMesh();
    this.root.add(this.ciljM, this.putM);
    this.psi = new Map(); // psi koji samo pomažu mesti: 'tim:broj' → { mesh, x, y }
    this.bilo = new Map(); // botovi iz sastava → zadnje mjesto na stazi
    this.ja = { x: 0, y: STAZA.hack };
    this.napraviHud();
    this.novoBacanje = -1;
  }
  get vodim() {
    return this.u.voditelj;
  }
  get mojTim() {
    return this.u.ja?.ekipa || 0;
  }
  get s() {
    return this.u.ja.s;
  }
  clanovi(tim) {
    return this.u.sastav.filter((x) => x.ekipa === tim).map((x) => x.id);
  }
  jeBot(id) {
    return !!this.u.natjecatelj(id)?.bot;
  }
  ljudi(tim) {
    return this.clanovi(tim).filter((id) => !this.jeBot(id));
  }
  /** Tko baca (id iz sastava). */
  get tkoBaca() {
    const I = this.igra;
    const n = I.faza === 'cilj' || I.faza === 'zalet' ? I.bacenih : I.bacenih - 1;
    return bacac(this.clanovi(I.timKamena(Math.max(0, n))), Math.floor(Math.max(0, n) / 2), I.f.kamena);
  }
  get timBaca() {
    const I = this.igra;
    return I.timKamena(I.faza === 'cilj' || I.faza === 'zalet' ? I.bacenih : Math.max(0, I.bacenih - 1));
  }
  get mojRed() {
    return this.tkoBaca === this.u.jaId;
  }
  imeEkipe(t) {
    return EKIPE[t].name;
  }

  // ------------------------------------------------------------ poruke
  objavi() {
    if (!this.vodim) return;
    this.slao = this.g.time;
    this.u.posalji({ vrsta: 's', ...this.igra.stanje(), d: this.zadnji || null, w: this.igra.mete.map((x) => (x > 0 ? 1 : 0)), n: this.namjeraBota || null, kr: this.stane ? [r2(this.stane.x), r2(this.stane.y)] : null });
  }
  primi(od, s) {
    if (s.vrsta === 's' && od === this.u.voditeljId && !this.vodim) {
      this.igra.primi(s);
      this.igra.mete = s.w || [0, 0];
      this.stane = Array.isArray(s.kr) ? { x: Number(s.kr[0]) || 0, y: Number(s.kr[1]) || 0 } : null;
      if (s.n) this.tudji = { cilj: s.n[0], v: s.n[1], rot: s.n[2] };
      if (s.d && s.d[0] !== this.dog) {
        this.dog = s.d[0];
        this.dogadaj({ t: s.d[1], tim: s.d[2], bodova: s.d[3], v: s.d[4] });
      }
    } else if (s.vrsta === 'r') this.potez(od, s);
  }
  ponovi() {
    this.objavi();
  }
  /** Radnja jednog psa: moja ili s mreže. Pravila provjerava domaćin. */
  potez(id, s) {
    const I = this.igra;
    if (s.a === 'm') {
      if (s.s) this.mete.set(id, { s: steg(Number(s.s) || 0, 0.01, 1), t: this.g.time });
      else this.mete.delete(id);
      return;
    }
    if (id !== this.tkoBaca) return;
    if (s.a === 'c') this.tudji = { cilj: Number(s.x) || 0, v: Number(s.v) || 2.3, rot: s.r < 0 ? -1 : 1 };
    if (!this.vodim) return;
    if (s.a === 'z' && I.kreni({ cilj: s.x, v: s.v, rot: s.r })) this.objavi();
    else if (s.a === 'p') this.pusti(s.g == null ? null : steg(Number(s.g) || 0, -1, 1), steg(Number(s.p) || 0, 0, 1));
  }
  radim(s) {
    this.potez(this.u.jaId, s);
    this.u.posalji({ vrsta: 'r', ...s });
  }
  pusti(g, preciznost, bot = false) {
    const e = this.igra.pusti(g, preciznost, bot ? undefined : this.cisto);
    if (e) this.zabiljezi(e);
    this.mete.clear();
  }
  zabiljezi(e) {
    this.dog++;
    this.zadnji = [this.dog, e.t, e.tim ?? null, e.bodova ?? null, e.v ? r2(e.v) : null];
    this.dogadaj(e);
    this.objavi();
  }
  dogadaj(e) {
    const a = this.g.audio;
    const ime = e.tim != null ? this.imeEkipe(e.tim) : '';
    if (e.t === 'udar') {
      a?.tone?.(190, 0.09, 'square', 0.1);
      a?.noise?.(0.06, 0.2, 900);
    } else if (e.t === 'hog') this.reci(`${ime}: kamen nije pušten prije crvene crte, pa ne vrijedi.`);
    else if (e.t === 'kratak') this.reci('Kamen nije prešao crvenu crtu, pa ispada.');
    else if (e.t === 'zona') this.reci('Zaštićena zona: taj se čuvar još ne smije izbiti. Kamenje se vraća.');
    else if (e.t === 'sredina') this.reci('Čuvar na sredini se još ne smije pomaknuti. Kamenje se vraća.');
    else if (e.t === 'end') {
      a?.[e.tim === this.mojTim ? 'success' : 'ui']?.();
      this.reci(e.tim == null ? 'Prazan end: nema bodova, čekić ostaje.' : `${ime} uzimaju ${e.bodova} ${e.bodova === 1 ? 'bod' : 'boda'}!`, 5);
    }
  }
  reci(t, s = 3.2) {
    this.poruka = t;
    this.porukaDo = this.g.time + s;
  }
  ishod(rez) {
    const b = rez.b || this.igra.bod;
    const E = this.mojTim;
    return { pobjeda: b[E] === b[1 - E] ? null : b[E] > b[1 - E], opis: `${this.imeEkipe(0)} ${b[0]} : ${b[1]} ${this.imeEkipe(1)}` };
  }
  otisao(id) {
    this.u.uBota(id);
    this.mete.delete(id);
  }
  postaoVoditelj() {
    // domaćin je otišao usred bacanja: kamen klizi dalje prema mjestu na kojem bi stao
    const I = this.igra;
    if (I.faza === 'klizi') {
      I.moj = I.kamenje.at(-1) || null;
      I.prije = I.kamenje.slice(0, -1).map((k) => ({ ...k }));
      if (!I.moj) I.uFazu('pauza');
      else if (this.stane) I.nastavi(I.moj, this.stane);
    }
    this.dog += 100;
  }

  // ------------------------------------------------------------ otkucaj
  update(dt) {
    const I = this.igra;
    const g = this.g;
    if (this.u.faza === 'start') {
      this.crtaj(dt);
      return this.crtajHud();
    }
    if (this.vodim && this.u.faza === 'igra') {
      this.vodiBotove(dt);
      for (const t of [0, 1]) {
        const m = this.ljudi(t).filter((id) => this.mete.has(id) && g.time - this.mete.get(id).t < 1.2).map((id) => this.mete.get(id).s);
        if (m.length === 1) m.push(0.25); // uz jednog igrača mete i drugi pas iz ekipe
        I.mete[t] = this.ljudi(t).length ? snagaMetenja(m) : I.smijeMesti(t) && this.botMete ? 0.85 : 0;
      }
      const faza = I.faza;
      if (I.faza !== 'klizi') this.stane = null;
      else if (!this.stane || g.time - (this.staneAt || 0) > 0.1) {
        this.staneAt = g.time;
        this.stane = I.predvidi();
      }
      for (const e of I.korak(dt * (this.zuri ? BRZE : 1))) if (e.t !== 'van' && e.t !== 'stao') this.zabiljezi(e);
      if (I.faza === 'zalet' && I.t > ZALET + (this.mojRed ? 0.02 : 1.2)) this.pusti(null, 0);
      if (I.faza === 'kraj') this.u.zavrsi({ b: I.bod }); // ponavlja se dok server ne potvrdi
      if (I.faza !== faza || g.time - this.slao > (I.faza === 'klizi' ? 0.11 : 2)) this.objavi();
    } else {
      I.t += dt;
      const q = 1 - Math.exp(-dt * 11);
      for (const k of I.kamenje) if (k.cx != null && !k.van) {
        const vx = (k.cx - k.x) * q;
        const vy = (k.cy - k.y) * q;
        k.x += vx;
        k.y += vy;
        k.kut -= (Math.abs(vy) > 0.0005 ? 1 : 0) * dt;
      }
    }
    this.crtaj(dt);
    this.crtajHud();
  }
  /** Jedini igrač smije ubrzati protivnikovo bacanje; čim kamen može mesti, opet ide pravim tempom. */
  get smijeBrze() {
    const I = this.igra;
    return this.vodim && this.ljudi(0).length + this.ljudi(1).length === 1 && this.timBaca !== this.mojTim && (I.faza === 'cilj' || I.faza === 'zalet' || I.faza === 'klizi') && !this.smijem();
  }
  get zuri() {
    return (this.gumb || this.g.keys.has('Space')) && this.smijeBrze;
  }
  vodiBotove() {
    const I = this.igra;
    const g = this.g;
    const bot = BOTOVI[TEZINA[this.u.p.tezina]] || BOTOVI.lagan;
    const covjek = !this.jeBot(this.tkoBaca);
    if (I.faza === 'cilj' && (!covjek || I.t > CILJANJE)) {
      if (this.zaBacanje !== `${I.end}:${I.bacenih}`) {
        this.zaBacanje = `${I.end}:${I.bacenih}`;
        this.misli = razmisli(I, bot);
        this.odluka = null;
      }
      for (let i = 0; i < 4 && !this.odluka; i++) {
        const q = this.misli.next();
        if (q.done) this.odluka = q.value;
      }
      if (this.odluka) {
        this.tudji = this.odluka;
        this.namjeraBota = [r2(this.odluka.cilj), r2(this.odluka.v), this.odluka.rot];
        if (I.t > 1.8) {
          this.botPusta = 1.1 + Math.random() * 1.2;
          this.botBaca = true;
          if (I.kreni(this.odluka)) this.objavi();
        }
      }
    } else if (I.faza === 'zalet' && this.botBaca && I.t > this.botPusta) {
      this.botBaca = false;
      this.pusti(greskaBota(bot), 0.5, true);
    } else if (I.faza === 'klizi' && g.time - (this.gledao || 0) > 0.35) {
      // bot mete kad bi kamen stao prerano, a protivnički kamen iza sredine gura van
      this.gledao = g.time;
      const p = I.predvidi();
      const moj = !this.ljudi(I.moj?.tim ?? 0).length;
      this.botMete = !!p && (moj ? I.namjera.v < 2.6 && p.y < putKamena(I.namjera).at(-1).y - 0.2 : p.y > 0.2);
    }
  }

  // ------------------------------------------------------------ što radi moj pas
  namjesti() {
    this.metlaX = r2(rjesenje(0, 0, this.rot).cilj);
  }
  skok() {
    this.skocio = this.g.time;
    return true;
  }
  vodi(dt, ix, iz) {
    const I = this.igra;
    const g = this.g;
    const skok = this.skocio != null && g.time - this.skocio < 0.25;
    this.skocio = null;
    const drzi = g.keys.has('Space') || this.gumb;
    if (this.u.faza !== 'igra') return this.pomakniMe(dt);
    if (I.faza === 'cilj' && this.mojRed) {
      const kljuc = I.end * 100 + I.bacenih;
      if (this.novoBacanje !== kljuc) {
        this.novoBacanje = kljuc;
        this.pocetak = g.time;
        g.audio?.tone?.(660, 0.12, 'triangle', 0.1);
        this.putStar = null;
      }
      const lr = steg(ix + (this.drz.d ? 1 : 0) - (this.drz.l ? 1 : 0), -1, 1);
      const gd = steg(iz + (this.drz.g ? 1 : 0) - (this.drz.s ? 1 : 0), -1, 1);
      this.zadrzao = lr || gd ? (this.zadrzao || 0) + dt : 0;
      const brzo = Math.min(1, 0.25 + this.zadrzao * 0.9);
      this.metlaX = steg(this.metlaX + lr * dt * 1.5 * brzo, -STAZA.pola, STAZA.pola);
      this.tezina = steg(this.tezina + gd * dt * 0.3 * brzo, 0.05, 1);
      if (g.time - (this.javioCilj || 0) > 0.35) {
        this.javioCilj = g.time;
        this.u.posalji({ vrsta: 'r', a: 'c', ...this.namjera() });
      }
      if (skok && g.time - this.pocetak > 0.4) {
        this.igla = null;
        this.pustio = false;
        this.radim({ a: 'z', ...this.namjera() });
      }
    } else if (I.faza === 'zalet' && this.mojRed && !this.botBaca) {
      // igla se njiše, a pas je mora pustiti kad je u sredini; spretan pas ima mirniju iglu
      this.igla = Math.sin(I.t * (3.9 * this.pomoc.kut ** 0.5 * (2 - uz(this.s.okretnost, 0.4))) + 1.2);
      if (skok && I.t > 0.35 && !this.pustio) {
        this.pustio = true;
        this.puknuto = this.igla;
        g.audio?.tone?.(Math.abs(this.igla) < Math.max(0.2, this.cisto) ? 880 : 420, 0.12, 'triangle', 0.12);
        this.radim({ a: 'p', g: r2(this.igla), p: this.s.preciznost });
      }
    }
    // metenje: drži Skok. Jak pas mete bolje, a izdržljiv dulje.
    const smije = I.faza === 'klizi' && this.smijem();
    const mete = smije && drzi && this.dah > 0.03 && !this.zadihan;
    this.dah = steg(this.dah + dt * (mete ? -0.19 / uz(this.s.izdrzljivost, 0.4) : I.faza === 'klizi' ? 0.07 : 0.5), 0, 1);
    if (this.dah <= 0.03) this.zadihan = true;
    if (this.dah > 0.25 || !drzi) this.zadihan = false;
    if (mete && g.time - (this.metem || 0) > 0.4) {
      this.metem = g.time;
      this.radim({ a: 'm', s: Math.max(0.05, this.s.snaga) });
      g.audio?.noise?.(0.12, 0.05, 2600);
    } else if (!mete && this.metem) {
      this.metem = 0;
      this.radim({ a: 'm', s: 0 });
    }
    this.pomakniMe(dt);
  }
  namjera() {
    return { x: r2(this.metlaX), v: Math.round(tezinaUBrzinu(this.tezina) * 1000) / 1000, r: this.rot };
  }
  smijem() {
    const I = this.igra;
    if (this.vodim) return I.smijeMesti(this.mojTim);
    const k = I.kamenje.at(-1);
    return I.faza === 'klizi' && !!k && !k.van && (this.timBaca === this.mojTim || k.y > 0);
  }
  /** Kamen moje ekipe i bez metenja stiže do sredine: tko mete dalje, izgurat će ga van. */
  get dosta() {
    return this.igra.faza === 'klizi' && this.timBaca === this.mojTim && !!this.stane && this.stane.y > -0.35;
  }
  /** Jak kamen, npr. za izbijanje: i bez metenja prelazi stražnju crtu. */
  get prolazi() {
    return this.dosta && this.stane.y - KAMEN.r > STAZA.straznja;
  }
  okreni() {
    if (this.igra.faza !== 'cilj' || !this.mojRed) return;
    // metla se preseli na drugu stranu, da kamen i dalje ide na isto mjesto
    const v = tezinaUBrzinu(this.tezina);
    const kraj = putKamena({ cilj: this.metlaX, v, rot: this.rot }).at(-1);
    this.rot = -this.rot;
    this.metlaX = steg(rjesenje(kraj.x, kraj.y, this.rot, v).cilj, -STAZA.pola, STAZA.pola);
    this.g.audio?.ui?.();
  }
  gumbi() {
    return this.igra.faza === 'cilj' && this.mojRed ? [{ id: 'rot', icon: '↻', name: 'Vrtnja' }] : [];
  }
  radnja(id, dolje) {
    if (id === 'rot' && dolje) this.okreni();
  }

  // ------------------------------------------------------------ gdje tko stoji
  /** Popis pasa na ledu: { kljuc, id|null (samo pomaže), tim, x, y, natrag, mete } u mjerama staze. */
  raspored() {
    const I = this.igra;
    const tim = this.timBaca;
    const baca = this.tkoBaca;
    const out = [];
    const k = I.kamenje.at(-1);
    const klizi = I.faza === 'klizi' && k && !k.van;
    const zalet = I.faza === 'zalet' ? steg(I.t / ZALET, 0, 1) : I.faza === 'cilj' ? 0 : 1;
    const yBaca = STAZA.hack - 0.2 + (zalet < 1 ? zalet ** 1.6 : 1) * 9.2;
    this.yBaca = yBaca;
    const ljudi = this.clanovi(tim);
    const ostali = ljudi.filter((id) => id !== baca);
    // igrač uvijek mete sam: ostali iz ekipe, pa bacač kad pusti kamen, pa pomoćnici
    const metaci = [...ostali.filter((id) => !this.jeBot(id)), ...(this.jeBot(baca) ? [] : [baca]), ...ostali.filter((id) => this.jeBot(id))].slice(0, 2);
    const dodaj = (id, broj, o) => out.push({ kljuc: id || `${tim}:${broj}`, id, tim, broj, ...o });
    const uMetenju = klizi && k.y > STAZA.hogBlizu + 0.6;
    if (!(uMetenju && metaci.includes(baca))) dodaj(baca, 0, { x: -0.42, y: yBaca });
    for (let j = 0; j < 2; j++) {
      const id = metaci[j] || null;
      if (id === baca && !uMetenju) continue;
      const s = j ? 1 : -1;
      if (uMetenju) dodaj(id, j + 1, { x: k.x + s * 0.85, y: Math.min(k.y + 0.35, 3.2), j, mete: I.mete[tim] > 0 });
      else dodaj(id, j + 1, { x: s * 1.75, y: I.faza === 'pauza' || I.faza === 'end' ? STAZA.hog + 1 : STAZA.hogBlizu - 1.5 });
    }
    ostali.filter((id) => !metaci.includes(id)).forEach((id, i) => dodaj(id, 9, { x: -1.9, y: -9 - i * 1.6 }));
    // druga ekipa čeka iza kuće; kad protivnički kamen prijeđe sredinu, smije ga mesti
    const drugi = 1 - tim;
    const d = this.clanovi(drugi);
    d.forEach((id, i) => out.push({ kljuc: id, id, tim: drugi, broj: 0, x: (i % 2 ? 1 : -1) * (0.9 + Math.floor(i / 2) * 1.1), y: 3.6, natrag: true, mete: klizi && k.y > 0 && I.mete[drugi] > 0 }));
    return out;
  }
  pomakniMe(dt) {
    const g = this.g;
    const mj = this.raspored().find((q) => q.id === this.u.jaId);
    if (!mj) return;
    const J = this.ja;
    const dx = mj.x - J.x;
    const dy = mj.y - J.y;
    const d = Math.hypot(dx, dy);
    const q = d > 14 ? 1 : 1 - Math.exp(-dt * 7);
    J.x += dx * q;
    J.y += dy * q;
    const v = d > 14 ? 0 : (d * q) / Math.max(dt, 0.001);
    this.mojaV = v;
    const ok = this.igra.okrenuto;
    const P = uSvijet(this.st, J.x, J.y, ok, {});
    g.pos.set(P.x, this.y0 + LED_Y, P.z);
    const kut = smjer(this.st, ok) + (mj.natrag ? Math.PI : 0);
    g.ry += Math.atan2(Math.sin(kut - g.ry), Math.cos(kut - g.ry)) * Math.min(1, dt * 8);
    this.mojaMetla = mj.mete;
  }
  get kret() {
    const v = this.mojaV || 0;
    return { moving: v > 0.35, running: v > 4, speed: v, anim: v > 4 ? 'run' : v > 0.35 ? 'walk' : 'idle' };
  }

  // ------------------------------------------------------------ crtanje u svijetu
  tocka(x, y, visina = 0) {
    const P = uSvijet(this.st, x, y, this.igra.okrenuto, {});
    return new THREE.Vector3(P.x, this.y0 + LED_Y + visina, P.z);
  }
  crtaj(dt) {
    const I = this.igra;
    const g = this.g;
    const kut = smjer(this.st, I.okrenuto);
    // kamenje
    const red = I.faza === 'cilj' || I.faza === 'zalet' ? [...I.kamenje, { tim: this.timBaca, x: 0, y: this.yBaca + 0.75 || STAZA.hack, kut: 0 }] : I.kamenje;
    red.forEach((k, i) => {
      let m = this.kamenje[i];
      if (!m || m.userData.tim !== k.tim) {
        m?.removeFromParent();
        m = this.kamenje[i] = kamenMesh(k.tim);
        m.userData.tim = k.tim;
        this.root.add(m);
      }
      m.visible = !k.van;
      m.position.copy(this.tocka(k.x, k.y));
      m.rotation.y = kut + (k.kut || 0);
    });
    for (let i = red.length; i < this.kamenje.length; i++) this.kamenje[i].visible = false;
    // psi botovi
    const R = this.raspored();
    const ima = new Set();
    for (const q of R) {
      if (q.id) {
        if (!this.jeBot(q.id)) continue;
        const P = uSvijet(this.st, q.x, q.y, I.okrenuto, {});
        const b = this.bilo.get(q.id);
        this.u.bot(q.id, P.x, P.z, kut + (q.natrag ? Math.PI : 0), { y: this.y0 + LED_Y, trci: true, glatko: !!b && Math.hypot(b.x - P.x, b.z - P.z) < 12 });
        this.bilo.set(q.id, P);
        const mreza = this.u.psi.get(q.id)?.mesh; // ime metača bi u bližem kadru prekrilo kamen
        if (mreza) for (const c of mreza.children) if (c.isSprite) c.visible = q.j == null;
        continue;
      }
      ima.add(q.kljuc);
      let p = this.psi.get(q.kljuc);
      if (!p) {
        const mesh = createDog(METACI[q.tim][q.broj % 2], { name: null });
        this.root.add(mesh);
        p = { mesh, x: q.x, y: q.y };
        this.psi.set(q.kljuc, p);
      }
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const d = Math.hypot(dx, dy);
      const u = d > 14 ? 1 : 1 - Math.exp(-dt * 7);
      p.x += dx * u;
      p.y += dy * u;
      const v = d > 14 ? 0 : (d * u) / Math.max(dt, 0.001);
      p.mesh.visible = true;
      p.mesh.position.copy(this.tocka(p.x, p.y));
      p.mesh.rotation.y = kut + (q.natrag ? Math.PI : 0);
      p.mesh.userData.update?.(dt, { moving: v > 0.35, running: v > 4, speed: v, pose: null });
    }
    for (const [k, p] of this.psi) if (!ima.has(k)) p.mesh.visible = false;
    // metle: ispred kamena, njišu se dok ekipa mete
    for (const [t, par] of this.metle.entries()) par.forEach((m, j) => {
      const k = I.kamenje.at(-1);
      const q = R.find((x) => x.tim === t && x.mete && (x.j ?? 0) === j);
      m.visible = !!q && !!k;
      if (!m.visible) return;
      m.position.copy(this.tocka(k.x + Math.sin(g.time * 22 + j * 2) * 0.12, k.y + 0.3 + j * 0.13));
      m.rotation.y = kut + (j ? -1.2 : 1.2) + (q.natrag ? Math.PI : 0);
      if (Math.random() < 0.15) g.effects?.burst?.(m.position.clone(), 0xeaf8ff, 2, 0.8);
    });
    // metla u kući i crta puta dok se cilja
    const cilja = I.faza === 'cilj' && (this.mojRed || this.tudji);
    this.ciljM.visible = cilja || I.faza === 'zalet';
    this.putM.visible = I.faza === 'cilj' && this.mojRed;
    const b = this.mojRed ? { cilj: this.metlaX, v: tezinaUBrzinu(this.tezina), rot: this.rot } : this.tudji;
    if (this.ciljM.visible && b) {
      this.ciljM.position.copy(this.tocka(b.cilj, 0));
      this.ciljM.rotation.y = kut;
      this.ciljM.userData.glava.material.color.setHex(EKIPE[this.timBaca].boja);
    }
    if (this.putM.visible) {
      const z = `${this.metlaX.toFixed(3)}:${this.tezina.toFixed(4)}:${this.rot}:${I.end}`;
      if (z !== this.putStar) {
        this.putStar = z;
        this.put = putKamena(b);
        this.crtajPut();
      }
    }
  }
  /** Koliko puta pas vidi unaprijed: pametniji više. */
  crtajPut() {
    const vidi = 0.72 + 0.28 * Math.min(1, this.s.taktika * 1.4);
    const n = Math.max(2, Math.floor(this.put.length * vidi));
    const a = this.putM.geometry.attributes.position;
    for (let i = 0; i < 60; i++) {
      const p = this.put[Math.min(i, n - 1)];
      for (const s of [0, 1]) {
        const t = this.tocka(p.x + (s ? 0.05 : -0.05), p.y, 0.012);
        a.setXYZ(i * 2 + s, t.x, t.y, t.z);
      }
    }
    a.needsUpdate = true;
  }

  // ------------------------------------------------------------ kamera
  kamera(cam, dt) {
    return this.kam.vodi(cam, dt, this.kadar());
  }
  kadar() {
    const I = this.igra;
    const F = I.faza;
    const e = `${I.end}:${I.bacenih}`;
    const od = (x, y, h, lx, ly, lh, rez, brzo) => {
      const a = this.tocka(x, y, h);
      const b = this.tocka(lx, ly, lh);
      return { x: a.x, y: a.y, z: a.z, lx: b.x, ly: b.y, lz: b.z, rez, brzo };
    };
    if (F === 'cilj') return od(0, -10.5, 5, 0, -1.6, 0, `c${e}`);
    if (F === 'zalet') return od(1.3, this.yBaca - 3.6, 2, 0, this.yBaca + 7, 0.2, `z${e}`, 9);
    const k = I.kamenje.at(-1);
    if (F === 'klizi' && k && !k.van) {
      const u = steg((k.y - STAZA.hog + 4) / 6, 0, 1); // pred kućom se kamera digne
      const y = k.y - 4 - u * 0.8;
      return od(k.x * 0.5, y, 1.9 + u * 2.4, k.x * (1 - u), k.y + 3 - u * 2, 0, `k${I.end}:${Math.floor((I.bacenih - 1))}`, 9);
    }
    return od(0, -5, 5.4, 0, -0.2, 0, `k${I.end}:${Math.floor(I.bacenih - 1)}`, 2.5);
  }

  // ------------------------------------------------------------ ploča na ekranu
  napraviHud() {
    const el = (this.el = document.createElement('div'));
    el.id = 'curlHud';
    (document.getElementById('hud') || document.body).append(el);
    const G = (id, znak, ime) => `<button type="button" class="curlGumb" data-c="${id}" aria-label="${ime}">${znak}</button>`;
    el.innerHTML = `<div class="curlGore"><div class="curlBod"></div></div>
      <canvas class="curlKuca" width="200" height="376"></canvas>
      <div class="curlDolje"><div class="curlTekst"></div>
        <div class="curlIgla"><i></i><u></u></div>
        <div class="curlDah"><s></s></div>
        <div class="curlGumbi curlCilj">${G('l', '◀', 'Metla lijevo')}${G('d', '▶', 'Metla desno')}${G('s', '−', 'Slabije')}${G('g', '+', 'Jače')}${G('rot', '↻', 'Vrtnja')}<button type="button" class="curlGumb glavni" data-c="skok"></button></div>
      </div>`;
    this.H = Object.fromEntries(['curlBod', 'curlKuca', 'curlTekst', 'curlIgla', 'curlDah', 'curlCilj'].map((c) => [c, el.querySelector(`.${c}`)]));
    this.H.igla = this.H.curlIgla.querySelector('u');
    this.H.dah = this.H.curlDah.querySelector('s');
    this.H.glavni = el.querySelector('.glavni');
    this.naDolje = (e) => {
      const c = e.target.closest?.('[data-c]')?.dataset.c;
      if (!c) return;
      e.preventDefault();
      if (c === 'rot') this.okreni();
      else if (c === 'skok') {
        this.gumb = true;
        this.skocio = this.g.time;
      } else this.drz[c] = true;
    };
    this.naGore = () => {
      this.drz = {};
      this.gumb = false;
    };
    el.addEventListener('pointerdown', this.naDolje);
    window.addEventListener('pointerup', this.naGore);
    window.addEventListener('pointercancel', this.naGore);
  }
  html(ime, h) {
    if (this.H[`_${ime}`] === h) return;
    this.H[`_${ime}`] = h;
    this.H[ime].innerHTML = h;
  }
  crtajHud() {
    const I = this.igra;
    const g = this.g;
    const H = this.H;
    const b = I.bod;
    const tip = kratko();
    const ek = (t) => `<b style="color:${EKIPE[t].css}">${this.imeEkipe(t)}${t === this.mojTim ? ' ★' : ''}</b>`;
    const kamen = Math.min(I.ukupno, I.bacenih + (I.faza === 'cilj' || I.faza === 'zalet' ? 1 : 0));
    this.html('curlBod', `${ek(0)}<strong>${b[0]} : ${b[1]}</strong>${ek(1)}<small>${I.end > I.f.endova ? 'dodatni end' : `end ${I.end}/${I.f.endova}`} · kamen ${kamen}/${I.ukupno} · čekić: ${this.imeEkipe(I.zadnjiBaca)}</small>`);
    let t = '';
    const mojeBacanje = this.mojRed && !this.botBaca;
    if (this.poruka && g.time < this.porukaDo) t = this.poruka;
    else if (I.faza === 'cilj') {
      const s = Math.ceil(CILJANJE - I.t);
      t = mojeBacanje ? `Bacaš ti: <b>${imeTezine(this.tezina)}</b>${s <= 15 ? ` · još ${s} s` : ''}<br>${tip ? 'Namjesti metlu, snagu i vrtnju.' : uputa('A i D metla · W i S snaga · 1 vrtnja · kreni: [Skok]', 'KRENI')}` : `Baca ${esc(this.u.natjecatelj(this.tkoBaca)?.ime)} (${this.imeEkipe(this.timBaca)})`;
    } else if (I.faza === 'zalet') t = mojeBacanje ? (this.pustio ? '' : uputa('Pusti kamen kad je igla u zelenom: [Skok]', 'PUSTI')) : '';
    else if (I.faza === 'klizi') t = this.smijem() ? (this.timBaca === this.mojTim ? (this.prolazi ? 'Kamen ide jako i proći će kroz kuću. Ne treba mesti.' : this.dosta ? 'Dosta! Kamen stiže u kuću. Pusti ga da stane.' : uputa('Meti, da kamen ide dalje i ravnije: drži [Skok]', 'METI')) : uputa('Kamen je iza sredine! Izmeti ga van: drži [Skok]', 'METI')) : 'Gledaj kamo kamen skreće.';
    else if (I.faza === 'pauza' || I.faza === 'end') {
      const e = I.bodovi();
      t = I.krugovi ? `U kući sada: ${this.imeEkipe(0)} ${e.red[0]} : ${e.red[1]} ${this.imeEkipe(1)}` : e.tim == null ? 'U kući nema kamenja.' : `Najbliži su ${this.imeEkipe(e.tim)}: ${e.bodova}`;
    }
    if (this.smijeBrze && !(this.poruka && g.time < this.porukaDo)) t += `${t ? '<br>' : ''}${this.zuri ? '⏩' : uputa('Ne čeka ti se? Drži [Skok] za brže.', '⏩')}`;
    this.html('curlTekst', t);
    H.curlCilj.dataset.f = I.faza === 'cilj' && mojeBacanje ? 'cilj' : I.faza === 'zalet' && mojeBacanje && !this.pustio ? 'pusti' : I.faza === 'klizi' && this.smijem() ? 'meti' : this.smijeBrze ? 'brze' : 'nista';
    this.html('glavni', this.smijeBrze ? '⏩' : I.faza === 'cilj' ? 'KRENI' : I.faza === 'zalet' ? 'PUSTI' : 'METI');
    H.curlIgla.classList.toggle('vidi', I.faza === 'zalet' && mojeBacanje);
    if (this.igla != null) H.igla.style.left = `${50 + (this.pustio ? this.puknuto : this.igla) * 48}%`;
    H.curlDah.classList.toggle('vidi', I.faza === 'klizi' && this.smijem());
    H.dah.style.width = `${this.dah * 100}%`;
    H.curlDah.classList.toggle('umor', !!this.zadihan);
    this.crtajKucu();
  }
  /** Pogled odozgo na kuću: kamenje, metla i kamo kamen ide. */
  crtajKucu() {
    const c = this.H.curlKuca.getContext('2d');
    const I = this.igra;
    const m = 42; // točaka na metar
    const X = (x) => 100 + x * m;
    const Y = (y) => 286 - y * m;
    c.fillStyle = '#eaf7fd';
    c.fillRect(0, 0, 200, 376);
    STAZA.krugovi.forEach((r, j) => {
      c.fillStyle = `#${BOJE_KUCE[j].toString(16)}`;
      c.beginPath();
      c.arc(X(0), Y(0), r * m, 0, 7);
      c.fill();
    });
    c.fillStyle = '#33475a';
    c.fillRect(X(0) - 0.5, 0, 1, 376);
    c.fillRect(0, Y(0), 200, 1);
    c.fillRect(0, Y(STAZA.straznja), 200, 1);
    c.fillStyle = '#d0302a';
    c.fillRect(0, Y(STAZA.hog) - 2, 200, 4);
    for (const k of I.kamenje) {
      if (k.van) continue;
      c.beginPath();
      c.arc(X(k.x), Y(k.y), KAMEN.r * m, 0, 7);
      c.fillStyle = `#${EKIPE[k.tim].boja.toString(16).padStart(6, '0')}`;
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = '#23272e';
      c.stroke();
    }
    // gdje će kamen koji klizi stati ako ga nitko više ne mete
    if (I.faza === 'klizi' && this.stane && Math.abs(this.stane.x) < STAZA.pola && this.stane.y < STAZA.straznja + 0.6) {
      c.strokeStyle = this.dosta ? '#1fa34a' : '#e08a1c';
      c.lineWidth = 3;
      c.setLineDash([5, 4]);
      c.beginPath();
      c.arc(X(this.stane.x), Math.max(8, Y(this.stane.y)), KAMEN.r * m, 0, 7);
      c.stroke();
      c.setLineDash([]);
    }
    if (I.faza === 'cilj' && this.mojRed && this.put) {
      c.strokeStyle = '#1fa34a';
      c.lineWidth = 3;
      c.setLineDash([7, 5]);
      c.beginPath();
      this.put.forEach((p, i) => (i ? c.lineTo(X(p.x), Y(p.y)) : c.moveTo(X(p.x), Y(p.y))));
      c.stroke();
      c.setLineDash([]);
      const z = this.put.at(-1);
      const r = KAMEN.r + 0.45 * (1 - Math.min(1, this.s.taktika * 1.4));
      c.beginPath();
      c.arc(X(z.x), Math.max(6, Y(z.y)), r * m, 0, 7);
      c.stroke();
      c.fillStyle = '#23272e';
      c.fillRect(X(this.metlaX) - 7, Y(0) - 3, 14, 6);
    }
  }
  ugasi() {
    this.el.removeEventListener('pointerdown', this.naDolje);
    window.removeEventListener('pointerup', this.naGore);
    window.removeEventListener('pointercancel', this.naGore);
    this.el.remove();
    this.root.removeFromParent();
    if ((this.u.def.region || 'divljina') === this.g.region) {
      this.u.naPrijavu(0, this.g.ry);
      this.g.snapCamera = true;
    }
  }
}
