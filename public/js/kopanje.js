// Kopanje i dizanje zemlje na vlastitoj parceli, kao u Minecraftu: dodir makne ili stavi kocku od
// 1 m, a držani prst (ili miš) radi dalje dok klizi po tlu ili po stijenci: odozgo se kopa u dubinu,
// a sa strane u stijenku (udubina, tunel), i jednako se tako kocke dodaju. Ovdje su alat, ciljanje i gumbi;
// pravila su u tlo-parcele.js, crtanje i sudari u tlo-kocke.js, a ostatak gradnje u gradnja.js.
import * as THREE from 'three';
import { DIJELOVI } from './gradnja-podaci.js';
import { PARCELE, visinaParcele } from './divljina-teren.js';
import { DNO, S, kocka, mozeKocka, odKocke, otvoriTlo, podStupca, poljeStupca, pomakniKocke, praznoTlo, puna, stropStupca, stupac, vratiTlo, zahvat, zahvatSaStrane, zrakaTla } from './tlo-parcele.js';

const DRZANJE_MS = 240; // toliko prst miruje prije nego što počne kopati bez prestanka
const DUBLJE_S = 0.4; // držanje na istoj kocki: svakih toliko sekundi jedna kocka dalje
const DOSEG = 14;
const SKOK_VAN_S = 0.7; // toliko se drži skok da pas iskoči iz rupe
const DODIR = () => document.body.classList.contains('touchMode');

export class Kopanje {
  constructor(gradnja) {
    this.d = gradnja;
    this.g = gradnja.g;
    this.velicina = 1;
    this.potez = null; // { smjer, razina, y, i, od, zraka, prije }
    this.kopaDo = -1;
  }
  /** Je li u ruci alat za zemlju. */
  get radi() {
    return !!DIJELOVI[this.d.build?.dio]?.teren;
  }
  get smjer() {
    return DIJELOVI[this.d.build?.dio]?.teren || -1;
  }
  get kopaSad() {
    return this.kopaDo > this.g.time;
  }

  // ------------------------------------------------------------ ulaz, izlaz, gumbi
  udji(smjer = -1) {
    const { d, g } = this;
    if (!d.uDivljini || g.mounted) return;
    if ((d.st.plot == null || d.mojPlot == null) && d.copor.odaberi() == null) {
      g.ui.toast({ icon: '⛏️', title: 'Kopa se na vlastitoj parceli', text: 'Stani na slobodnu parcelu (zeleni rub) i dodirni 🏡 Uzmi parcelu.' });
      return;
    }
    this.prekini();
    d.slot = -1; // alat nije na traci, pa ne istisne ništa s nje
    d.pokreniGradnju(smjer < 0 ? 'lopata_dolje' : 'lopata_gore');
    g.audio.ui?.();
  }
  uGradnji() {
    const { akc, build } = this.d;
    akc.classList.toggle('tlo', this.radi);
    akc.querySelector('[data-g=postavi] small').textContent = this.radi ? 'ispred psa' : 'postavi';
    if (!this.radi) {
      this.sakrij();
      return;
    }
    build.obris?.group.removeFromParent();
    build.obris = null;
    build.kljuc = '';
    build.pin = null;
    build.rusenje = false;
    akc.querySelector('[data-g=kopaj]').classList.toggle('sel', this.smjer < 0);
    akc.querySelector('[data-g=dodaj]').classList.toggle('sel', this.smjer > 0);
    akc.querySelector('[data-g=velicina]').innerHTML = `${this.velicina > 1 ? '🔳' : '◽'}<small>${this.velicina}×${this.velicina}</small>`;
  }
  izlaz() {
    this.prekini();
    this.sakrij();
    this.d.akc?.classList.remove('tlo');
  }
  /** Gumb ⛏️ iznad trake: samo na vlastitoj parceli i dok se ništa drugo ne radi. */
  osvjeziGumb() {
    const { d, g } = this;
    const b = (this.gumb ||= d.dno.querySelector('#dvKopaj'));
    const on = !d.build && !d.grebe && !g.mounted && this.naSvome();
    const k = `${on}|${DODIR()}`;
    if (k === this.gumbK) return;
    this.gumbK = k;
    b.classList.toggle('hidden', !on);
    b.innerHTML = `⛏️ Kopaj zemlju${DODIR() ? '' : ' (T)'}<small>rupa, brdo ili bazen</small>`;
  }
  // ------------------------------------------------------------ izlaz iz rupe (i na tuđem gradilištu)
  /** Pas gura stijenku, a iznad ruba je nešto izgrađeno: neko vrijeme pokaži gumb i u plitkoj rupi. */
  zapeo() {
    this.zapeoDo = this.g.time + 6;
  }
  /** Svaki korak: pokaži gumb dok je pas u rupi i izbaci ga kad igrač drži skok. */
  izlazIzRupe(dt) {
    const { g } = this;
    this.rupaT = (this.rupaT || 0) - dt;
    if (this.rupaT <= 0 && (g.grounded || g.swimming)) {
      this.rupaT = 0.2;
      const r = g.world.uRupi?.(g.pos.x, g.pos.z, g.pos.y);
      this.uRupi = r === 'duboko' || (r === 'plitko' && this.zapeoDo > g.time);
      this.osvjeziIzlaz();
    }
    this.skokT = this.uRupi && g.keys.has('Space') ? (this.skokT || 0) + dt : 0;
    if (this.skokT > SKOK_VAN_S) this.vanIzRupe();
  }
  osvjeziIzlaz() {
    const b = (this.izlazGumb ||= this.d.dno.querySelector('#dvIzlaz'));
    const on = !!this.uRupi && this.d.uDivljini;
    const k = `${on}|${DODIR()}|${this.radi}`;
    if (k === this.izlazK) return;
    this.izlazK = k;
    b.classList.toggle('hidden', !on);
    b.classList.toggle('malen', this.radi);
    b.innerHTML = `⬆️ Izađi iz rupe<small>${DODIR() ? 'dodirni ili drži ⤒ skok' : 'drži razmaknicu'}</small>`;
  }
  vanIzRupe() {
    const { g } = this;
    this.skokT = 0;
    const m = g.world.izlazIzRupe?.(g.pos.x, g.pos.z, g.pos.y, g.mounted ? 0.62 : 0.42);
    if (!m) return false;
    this.prekini();
    g.naRub = null;
    g.vault = null;
    g.vel.set(0, 0, 0);
    g.pos.set(m.x, m.y + 0.6, m.z);
    g.vy = 0;
    g.swimming = false;
    g.grounded = false;
    g.lastGrounded = -1;
    g.jumpQueued = null;
    g.trenuci.skok();
    g.audio.ui?.();
    this.zapeoDo = 0;
    this.uRupi = false;
    this.osvjeziIzlaz();
    return true;
  }
  /** Stoji li pas na zemlji koju smije kopati: svojoj ili svojeg čopora. */
  naSvome() {
    const { d } = this;
    return (d.st.plot != null && d.naMojojParceli()) || d.copor.naKopnu();
  }
  /** Gumb iz reda iznad trake; vrati true ako je bio za zemlju. */
  akcija(a) {
    if (a === 'kopaj' || a === 'dodaj') this.udji(a === 'kopaj' ? -1 : 1);
    else if (a === 'velicina') {
      this.velicina = this.velicina > 1 ? 1 : 3;
      this.uGradnji();
      this.d.osvjeziBar(true);
    } else return false;
    return true;
  }
  onKey(code) {
    const { d } = this;
    if (code === 'KeyT') {
      if (this.radi) d.izlazIzGradnje();
      else if (!this.g.mounted && ((d.build && d.st.plot != null) || this.naSvome())) this.udji(-1);
      else return false;
      return true;
    }
    if (!this.radi) return false;
    if (code === 'KeyR') return this.akcija(this.smjer < 0 ? 'dodaj' : 'kopaj');
    if (code === 'KeyQ' || code === 'KeyZ') return this.akcija('velicina');
    return false;
  }
  barHtml() {
    const { d, g } = this;
    const kopa = this.smjer < 0;
    const razlog = d.build.razlog;
    const kako = DODIR()
      ? (kopa ? '👆 Dodir kopa, odozgo ili sa strane · drži za dalje' : '👆 Dodir dodaje kocku, i sa strane · drži za dalje')
      : (kopa ? 'Lijevi klik ili J kopa, desni klik ili K dodaje, i sa strane. Drži za dalje.' : 'Lijevi klik ili J dodaje, desni klik ili K kopa, i sa strane. Drži za dalje.');
    const poruka = razlog ? `⚠️ ${g.ui.rod(razlog)}` : kako;
    return `<div class="gSel"><b>${kopa ? '⛏️ Kopaš zemlju' : '⛰️ Dodaješ zemlju'}</b> <span class="gChip ok">besplatno</span></div><div class="gRazlog ${razlog ? 'no' : 'ok'}">${poruka}</div>`;
  }
  trackerItem() {
    return {
      title: this.smjer < 0 ? '⛏️ Kopaš zemlju' : '⛰️ Dodaješ zemlju',
      step: DODIR() ? '⛏️ kopaj · ⛰️ dodaj · ↩️ vrati · 🐾 gotovo' : 'J ili klik radi · K ili desni klik obrnuto · R kopaj ili dodaj · Q veličina · U vrati · V odozgo · T gotovo',
    };
  }

  // ------------------------------------------------------------ ciljanje
  stupci() {
    return this.d.tlo(this.d.mojPlot)?.h || (this.ravno ||= praznoTlo());
  }
  zraka(z) {
    const p = PARCELE[this.d.mojPlot];
    const y0 = visinaParcele(p);
    const h = zrakaTla(this.stupci(), { x: z.o.x - p.x0, y: z.o.y - y0, z: z.o.z - p.z0 }, z.d);
    return h && { ...h, x: h.x + p.x0, y: h.y + y0, z: h.z + p.z0 };
  }
  /** Za dijelove kuće: gdje zraka pogađa iskopano ili nasuto tlo (ravno tlo i voda idu starim putem). */
  naZemlji(z) {
    const t = this.d.mojPlot != null && this.d.tlo(this.d.mojPlot);
    if (!t) return null;
    const u = this.zraka(z);
    if (!u) return null;
    if (u.n[0] || u.n[1]) {
      // bok kocke: dio ide na polje ispred njega
      u.x += u.n[0] * 0.3;
      u.z += u.n[1] * 0.3;
      u.i = stupac(u.sx + u.n[0], u.sz + u.n[1]);
    }
    // u tunelu i udubini se ne gradi: dijelovi stoje na vrhu stupca
    if (u.i >= 0 && u.y < t.h[u.i] - 0.6) return null;
    return u.i < 0 || !t.h[u.i] || t.mokro[u.i] ? null : u;
  }
  /** Visina šapa od ravnog tla, kao broj kocke u kojoj pas stoji. */
  razinaPsa() {
    return Math.floor(this.g.pos.y - visinaParcele(PARCELE[this.d.mojPlot]) + 0.35);
  }
  /**
   * Kocka na koju pokazuje zraka (ili ona ispred psa): { i, k, y, os } ili { razlog }. k je visina kocke,
   * a os smjer u kojem ploha gleda: 'y' gore ili dolje, 'x' i 'z' okomita stijenka.
   * krizic = zraka je iz sredine ekrana: kad gleda predaleko, radi se kocka ispred psa.
   */
  cilj(z, smjer, krizic = false) {
    const { d, g } = this;
    const ne = d.copor.u != null && d.copor.razlogZemlje();
    if (ne) return { razlog: ne };
    const p = PARCELE[d.mojPlot];
    const h = this.stupci();
    let i;
    let k;
    let y;
    let u = null;
    if (z) {
      u = this.zraka(z);
      const daleko = !u || Math.hypot(u.x - g.pos.x, u.z - g.pos.z) > DOSEG;
      if (daleko && krizic) return { ...this.cilj(null, smjer), ispred: true };
      if (daleko) return { razlog: 'Predaleko je. Priđi bliže.' };
      const P = d.parcele.get(d.mojPlot);
      const rc = (this.rc ||= new THREE.Raycaster());
      rc.ray.origin.copy(z.o);
      rc.ray.direction.copy(z.d);
      rc.far = u.t - 0.05;
      if (P && rc.far > 0 && rc.intersectObject(P.grupa, true).length) return { razlog: 'Ispred je tvoja gradnja. Priđi s druge strane ili je prvo sruši.' };
      // dodavanje stavlja novu kocku na plohu u koju se gleda, kao u Minecraftu
      i = smjer > 0 ? stupac(u.sx + u.n[0], u.sz + u.n[1]) : u.i;
      k = smjer > 0 ? u.k + u.ny : u.k;
      y = u.y;
    } else {
      const ispred = (r) => stupac(Math.floor(g.pos.x + Math.sin(g.ry) * r - p.x0), Math.floor(g.pos.z + Math.cos(g.ry) * r - p.z0));
      const pas = this.razinaPsa();
      i = ispred(1.2);
      if (smjer < 0) {
        // stijenka pred njuškom: kopa se ravno u nju, pa nastaje tunel
        const blizu = ispred(0.75);
        if (blizu >= 0 && puna(h, blizu, pas)) i = blizu;
        k = i >= 0 && puna(h, i, pas) ? pas : podStupca(h, i, pas) - 1;
      } else {
        // u uskoj rupi se zemlja dodaje pod vlastite šape, pa pas izađe van
        if (i >= 0 && puna(h, i, pas) && ispred(0) >= 0) i = ispred(0);
        k = podStupca(h, i, pas);
        if (i === ispred(0) && stropStupca(h, i, pas) < k + 2) return { razlog: 'Nad glavom je zemlja, pas ne bi stao.' };
      }
      y = visinaParcele(p) + k + 1;
    }
    if (i < 0) return { razlog: d.copor.u == null ? 'Kopa se samo na tvojoj parceli (zlatni rub).' : 'Kopa se samo unutar gradilišta čopora.' };
    const os = u?.n[0] ? 'x' : u?.n[1] ? 'z' : 'y';
    const c = { i, k, y, os, n: u?.n || [0, 0], dolje: u?.ny < 0, ploha: os === 'x' ? u.x : os === 'z' ? u.z : 0 };
    const razlog = mozeKocka(otvoriTlo(d.st), i, k, smjer) || (smjer > 0 && u && this.uPsu(i, k) ? 'Tu stoji tvoj pas. Pomakni se pa dodaj.' : null);
    return { ...c, razlog };
  }
  /** Bi li nova kocka sa strane završila u psu? (Pod šape se smije: pas se digne s njom.) */
  uPsu(i, k) {
    const { g } = this;
    const p = PARCELE[this.d.mojPlot];
    const pas = this.razinaPsa();
    const blizu = Math.abs(p.x0 + (i % S) + 0.5 - g.pos.x) < 0.8 && Math.abs(p.z0 + Math.floor(i / S) + 0.5 - g.pos.z) < 0.8;
    return blizu && (k === pas ? stropStupca(this.stupci(), i, pas) < pas + 2 : k === pas + 1 && g.pos.y - visinaParcele(p) > pas - 0.1);
  }

  // ------------------------------------------------------------ rad
  /** Počni potez. zraka() vraća zraku pokazivača; bez nje se kopa ispred psa. Vrati je li uspjelo. */
  pocni(smjer, zraka = null, krizic = false) {
    this.prekini();
    const { d, g } = this;
    const naCoporu = d.copor.u == null ? d.copor.odaberi(zraka?.()) : null;
    if (naCoporu != null) return d.copor.uMjestu(naCoporu, () => this.pocni(smjer, zraka, krizic));
    if (d.mojPlot == null || d.st.plot == null) return false;
    const c = this.cilj(zraka?.() || null, smjer, krizic);
    if (c.razlog) {
      g.audio.error?.();
      g.ui.toast({ icon: '⛏️', title: 'Ne može ovdje', text: c.razlog });
      return false;
    }
    this.potez = { cop: d.copor.u, smjer, ...c, dub: 0, od: g.time, zraka, ispred: !!c.ispred, prije: { tlo: d.st.tlo, voda: [...d.st.voda] } };
    this.radiKocke(this.kocke(this.potez));
    return true;
  }
  /**
   * Kocke koje alat uzima ili stavlja na mjestu q. Na tlu se ravna na istu visinu, a na stijenci
   * (os x ili z) uzima se ploča u ravnini stijenke, svaki put za `dub` kocaka dalje.
   */
  kocke(q) {
    const h = this.stupci();
    const { smjer, os, k } = q;
    if (os !== 'y') {
      const w = q.dub * -smjer; // kopa se od sebe, a dodaje prema sebi
      const i = stupac((q.i % S) - q.n[0] * w, Math.floor(q.i / S) - q.n[1] * w);
      if (i < 0) return [];
      const popis = zahvatSaStrane(h, i, k, os, smjer, this.velicina, this.razinaPsa());
      return smjer > 0 ? popis.filter((x) => !this.uPsu(...odKocke(x))) : popis;
    }
    const vrh = q.vrh ?? (q.vrh = k === h[q.i] - (smjer < 0 ? 1 : 0));
    // vrh stupca: ravna se cijela okolica, a u tunelu samo dno ili strop na toj visini
    if (vrh) return zahvat(h, q.i, smjer < 0 ? k : k + 1, smjer, this.velicina).map((i) => kocka(i, h[i] - (smjer < 0 ? 1 : 0)));
    const r = this.velicina >> 1;
    const out = [];
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const i = stupac((q.i % S) + dx, Math.floor(q.i / S) + dz);
      if (i >= 0 && k >= DNO && puna(h, i, k) === smjer < 0) out.push(kocka(i, k));
    }
    return out;
  }
  radiKocke(kocke) {
    const { d, g } = this;
    const { smjer } = this.potez;
    const popis = kocke.length ? pomakniKocke(d.st, kocke, smjer) : [];
    if (!popis.length) return;
    const p = PARCELE[d.mojPlot];
    const [i, k] = odKocke(popis[popis.length >> 1]);
    const x = p.x0 + (i % S) + 0.5;
    const z = p.z0 + Math.floor(i / S) + 0.5;
    this.kopaDo = g.time + 0.35;
    if (this.potez.zraka && !this.potez.ispred && !g.moveDir && Math.hypot(x - g.pos.x, z - g.pos.z) > 0.6) g.ry = Math.atan2(x - g.pos.x, z - g.pos.z);
    // kuća se crta iznova samo ako je kopano baš ispod nje
    const zauzeta = new Set(d.st.dijelovi.map((q) => q.c));
    const ispodKuce = popis.some((q) => zauzeta.has(poljeStupca(odKocke(q)[0])));
    if (d.copor.u != null) d.copor.poKopanju(popis, smjer, ispodKuce);
    else if (ispodKuce) d.renderMoj();
    else d.osvjeziTlo(d.mojPlot);
    if (g.time - (this.zvukT ?? -1) > 0.11) {
      this.zvukT = g.time;
      g.audio.dig?.();
      g.effects.burst(new THREE.Vector3(x, visinaParcele(p) + k + (smjer < 0 ? 0.6 : 1.1), z), 0x7a5634, 8, 2.4, { up: 2 });
    }
    d.st.gotovo.kopanje = true;
    if (d.copor.u == null) d.timers.sync = 0.8; // drugima ide tek kad se ruka malo smiri
    d.spremi();
  }
  /** Sljedeća kocka u istom smjeru: dublje, više ili dalje u stijenku. */
  dalje(q) {
    q.od = this.g.time;
    if (q.os === 'y') q.k += q.dolje ? -q.smjer : q.smjer;
    else q.dub++;
    this.radiKocke(this.kocke(q));
  }
  /** Držani prst ili miš: nove kocke u istoj ravnini, a na mjestu sve dalje. */
  nastavi() {
    const { potez: q, g } = this;
    if (!q?.zraka) return;
    if (q.ispred) {
      // drži se bez ciljanja: ispred psa ide sve dalje
      if (g.time - q.od >= DUBLJE_S) this.dalje(q);
      return;
    }
    const z = q.zraka();
    const t = z && this.naPlohi(z, q);
    if (!t || Math.hypot(t.x - g.pos.x, t.z - g.pos.z) > DOSEG) return;
    const p = PARCELE[this.d.mojPlot];
    // točka na stijenci je točno na granici dviju kocaka: ravnina poteza ostaje ona s početka
    const x = q.os === 'x' ? q.i % S : Math.floor(t.x - p.x0);
    const zz = q.os === 'z' ? Math.floor(q.i / S) : Math.floor(t.z - p.z0);
    const k = q.os === 'y' ? q.k : Math.floor(t.y - visinaParcele(p));
    const i = stupac(x, zz);
    if (i < 0) return;
    if (i === q.i && k === q.k) {
      if (g.time - q.od >= DUBLJE_S) this.dalje(q);
      return;
    }
    // brz potez: i kocke koje je prst preskočio između dvije slike
    const [x0, z0, k0] = [q.i % S, Math.floor(q.i / S), q.k];
    const n = Math.max(Math.abs(x - x0), Math.abs(zz - z0), Math.abs(k - k0));
    q.dub = 0;
    for (let s = 1; s <= n; s++) {
      q.i = stupac(Math.round(x0 + ((x - x0) * s) / n), Math.round(z0 + ((zz - z0) * s) / n));
      q.k = Math.round(k0 + ((k - k0) * s) / n);
      this.radiKocke(this.kocke(q));
    }
    q.od = g.time;
  }
  /** Gdje zraka siječe ravninu u kojoj je potez počeo. */
  naPlohi(z, q) {
    if (q.os === 'y' && !q.dolje) return this.d.presjek(z, q.y);
    const os = q.os;
    if (Math.abs(z.d[os]) < 0.02) return null;
    const t = ((os === 'y' ? q.y : q.ploha) - z.o[os]) / z.d[os];
    return t > 0 ? { x: z.o.x + z.d.x * t, y: z.o.y + z.d.y * t, z: z.o.z + z.d.z * t } : null;
  }
  prekini() {
    const q = this.potez;
    this.potez = null;
    if (q?.cop != null) {
      this.d.copor.krajPoteza(q.cop, q.prije.tlo);
      return;
    }
    const { st } = this.d;
    if (!q || q.prije.tlo === st.tlo) return;
    this.d.povijest = [...(this.d.povijest || []).slice(-29), { ...q.prije, poslije: String(st.voda) }];
  }
  /** Jedna kocka tamo kamo pas gleda ili kamo pokazuje križić (E, ✅, kontroler). */
  jednom(predznak) {
    const cv = this.g.canvas;
    const z = document.pointerLockElement === cv ? this.d.zrakaEkrana(0, 0) : null;
    this.pocni(this.smjer * predznak, z && (() => z), true);
    this.prekini();
  }
  vrati(prije) {
    vratiTlo(this.d.st, prije);
    this.g.audio.dig?.();
    this.d.promjena();
  }

  // ------------------------------------------------------------ prst i miš
  dodir(t, zraka, mis) {
    const { d } = this;
    t.zraka = () => zraka(t.sx ?? t.x, t.sy ?? t.y);
    if (mis) return; // klik hvata miš, a kopa se kad se pusti (vidi pusti)
    const kreni = () => {
      if (d.tap !== t || !this.radi || t.potez) return;
      t.potez = this.pocni(this.smjer, t.zraka);
      if (t.potez) d.vuce = t.id; // kamera stoji dok prst kopa
      else t.gotov = true;
    };
    if (d.odozgo) {
      // odozgo prst odmah kopa; kratka stanka ostavlja vremena za drugi prst (zumiranje)
      d.vuce = t.id;
      t.timer = setTimeout(kreni, 90);
    } else t.timer = setTimeout(() => {
      if (!t.pomak) navigator.vibrate?.(12);
      kreni();
    }, DRZANJE_MS);
  }
  povuci(t, e) {
    t.sx = e.clientX;
    t.sy = e.clientY;
    if (t.potez || t.pomak || Math.hypot(e.clientX - t.x, e.clientY - t.y) <= 10) return;
    t.pomak = true;
    if (!this.d.odozgo) clearTimeout(t.timer); // prst okreće kameru
  }
  pusti(t, naSceni) {
    clearTimeout(t.timer);
    if (!t.potez && !t.gotov && naSceni && (!t.pomak || this.d.odozgo)) this.pocni(this.smjer, t.zraka);
    this.prekini();
  }
  /** Uhvaćen miš: lijevi gumb radi odabrano, desni obrnuto, dok se drži. */
  mis(gumb) {
    if (gumb !== 0 && gumb !== 2) return;
    this.pocni(gumb === 0 ? this.smjer : -this.smjer, () => this.d.zrakaEkrana(0, 0), true);
  }
  pustiMis() {
    if (this.potez && !this.d.tap?.potez) this.prekini();
  }

  // ------------------------------------------------------------ svake slike
  update() {
    const { d } = this;
    if (d.mojPlot == null || d.st.plot == null) {
      d.izlazIzGradnje();
      return;
    }
    this.nastavi();
    const uhvacen = document.pointerLockElement === this.g.canvas;
    let c = null;
    if (!this.potez && uhvacen) c = this.cilj(d.zrakaEkrana(0, 0), this.smjer, true);
    else if (!this.potez && !d.odozgo) c = this.cilj(null, this.smjer);
    // bez uhvaćenog miša dodir bira mjesto, pa razlog „ispred psa” ne smeta u natpisu
    d.build.razlog = uhvacen && !this.potez ? c?.razlog || '' : '';
    this.oznaci(c && c.i >= 0 && !c.razlog ? this.kocke({ ...c, smjer: this.smjer, dub: 0 }) : []);
  }
  /** Obris kocaka koje bi nestale (narančasto) ili nastale (zeleno). */
  oznaci(popis) {
    if (!popis.length) {
      if (this.obris) this.obris.visible = false;
      return;
    }
    if (!this.obris) {
      const g = new THREE.BoxGeometry(1.02, 1.02, 1.02);
      this.mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false });
      this.matL = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.95 });
      const crte = new THREE.EdgesGeometry(g);
      this.obris = new THREE.Group();
      this.obris.userData.razmakIgnore = true;
      for (let k = 0; k < 9; k++) {
        const m = new THREE.Mesh(g, this.mat);
        m.add(new THREE.LineSegments(crte, this.matL));
        this.obris.add(m);
      }
    }
    if (!this.obris.parent) this.d.w.root.add(this.obris);
    this.obris.visible = true;
    const smjer = this.potez?.smjer || this.smjer;
    this.mat.color.setHex(smjer < 0 ? 0xffb347 : 0x7dff8a);
    this.matL.color.setHex(smjer < 0 ? 0xffe0a8 : 0xd8ffd8);
    const p = PARCELE[this.d.mojPlot];
    const y0 = visinaParcele(p);
    this.obris.children.forEach((m, n) => {
      m.visible = n < popis.length;
      if (!m.visible) return;
      const [i, k] = odKocke(popis[n]);
      m.position.set(p.x0 + (i % S) + 0.5, y0 + k + 0.5, p.z0 + Math.floor(i / S) + 0.5);
    });
  }
  sakrij() {
    this.obris?.removeFromParent();
  }
}
