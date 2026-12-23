// Kopanje i dizanje zemlje na vlastitoj parceli, kao u Minecraftu: dodir makne ili stavi kocku od
// 1 m, a držani prst (ili miš) radi dalje dok klizi po tlu. Ovdje su alat, ciljanje i gumbi;
// pravila su u tlo-parcele.js, crtanje i sudari u tlo-kocke.js, a ostatak gradnje u gradnja.js.
import * as THREE from 'three';
import { DIJELOVI } from './gradnja-podaci.js';
import { PARCELE, visinaParcele } from './divljina-teren.js';
import { S, mozeStupac, otvoriTlo, poljeStupca, pomakniStupce, praznoTlo, stupac, vratiTlo, zahvat, zrakaTla } from './tlo-parcele.js';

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
    const k = `${on}|${DODIR()}`;
    if (k === this.izlazK) return;
    this.izlazK = k;
    b.classList.toggle('hidden', !on);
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
      ? (kopa ? '👆 Dodir kopa · drži i vuci za dalje' : '👆 Dodir dodaje kocku · drži i vuci za dalje')
      : (kopa ? 'Lijevi klik kopa, desni dodaje. Drži za dalje.' : 'Lijevi klik dodaje, desni kopa. Drži za dalje.');
    const poruka = razlog ? `⚠️ ${g.ui.rod(razlog)}` : kako;
    return `<div class="gSel"><b>${kopa ? '⛏️ Kopaš zemlju' : '⛰️ Dodaješ zemlju'}</b> <span class="gChip ok">besplatno</span></div><div class="gRazlog ${razlog ? 'no' : 'ok'}">${poruka}</div>`;
  }
  trackerItem() {
    return {
      title: this.smjer < 0 ? '⛏️ Kopaš zemlju' : '⛰️ Dodaješ zemlju',
      step: DODIR() ? '⛏️ kopaj · ⛰️ dodaj · ↩️ vrati · 🐾 gotovo' : 'R kopaj ili dodaj · Q veličina · U vrati · V odozgo · T gotovo',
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
    return u.i < 0 || !t.h[u.i] || t.mokro[u.i] ? null : u;
  }
  /**
   * Kocka na koju pokazuje zraka (ili ona ispred psa): { i, y } ili { razlog }.
   * krizic = zraka je iz sredine ekrana: kad gleda predaleko, radi se kocka ispred psa.
   */
  cilj(z, smjer, krizic = false) {
    const { d, g } = this;
    const ne = d.copor.u != null && d.copor.razlogZemlje();
    if (ne) return { razlog: ne };
    const p = PARCELE[d.mojPlot];
    const h = this.stupci();
    let i;
    let y;
    let n = [0, 0];
    if (z) {
      const u = this.zraka(z);
      const daleko = !u || Math.hypot(u.x - g.pos.x, u.z - g.pos.z) > DOSEG;
      if (daleko && krizic) return { ...this.cilj(null, smjer), ispred: true };
      if (daleko) return { razlog: 'Predaleko je. Priđi bliže.' };
      const P = d.parcele.get(d.mojPlot);
      const rc = (this.rc ||= new THREE.Raycaster());
      rc.ray.origin.copy(z.o);
      rc.ray.direction.copy(z.d);
      rc.far = u.t - 0.05;
      if (P && rc.far > 0 && rc.intersectObject(P.grupa, true).length) return { razlog: 'Ispred je tvoja gradnja. Priđi s druge strane ili je prvo sruši.' };
      // dodavanje na bok kocke stavlja novu ispred nje, kao u Minecraftu
      i = smjer > 0 ? stupac(u.sx + u.n[0], u.sz + u.n[1]) : u.i;
      y = u.y;
      // točka na boku je točno na granici dviju kocaka: držani prst neka ostane na odabranoj
      n = u.n.map((v) => v * 0.02 * smjer);
    } else {
      const kocka = (r) => stupac(Math.floor(g.pos.x + Math.sin(g.ry) * r - p.x0), Math.floor(g.pos.z + Math.cos(g.ry) * r - p.z0));
      i = kocka(1.2);
      // u uskoj rupi se zemlja dodaje pod vlastite šape, pa pas izađe van
      const y0 = visinaParcele(p);
      if (smjer > 0 && i >= 0 && y0 + h[i] > g.pos.y + 0.6 && kocka(0) >= 0) i = kocka(0);
      y = y0 + (h[i] || 0);
    }
    if (i < 0) return { razlog: d.copor.u == null ? 'Kopa se samo na tvojoj parceli (zlatni rub).' : 'Kopa se samo unutar gradilišta čopora.' };
    const razlog = mozeStupac(otvoriTlo(d.st), i, smjer);
    return { i, y, n, razlog };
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
    this.potez = { cop: d.copor.u, smjer, razina: this.stupci()[c.i] + smjer, y: c.y, n: c.n, i: c.i, od: g.time, zraka, ispred: !!c.ispred, prije: { tlo: d.st.tlo, voda: [...d.st.voda] } };
    this.pomakni(c.i);
    return true;
  }
  pomakni(i) {
    const { d, g } = this;
    const { smjer, razina } = this.potez;
    const popis = pomakniStupce(d.st, zahvat(this.stupci(), i, razina, smjer, this.velicina), smjer);
    if (!popis.length) return;
    const p = PARCELE[d.mojPlot];
    const x = p.x0 + (i % S) + 0.5;
    const z = p.z0 + Math.floor(i / S) + 0.5;
    this.kopaDo = g.time + 0.35;
    if (this.potez.zraka && !this.potez.ispred && !g.moveDir && Math.hypot(x - g.pos.x, z - g.pos.z) > 0.6) g.ry = Math.atan2(x - g.pos.x, z - g.pos.z);
    // kuća se crta iznova samo ako je kopano baš ispod nje
    const puna = new Set(d.st.dijelovi.map((q) => q.c));
    const ispodKuce = popis.some((k) => puna.has(poljeStupca(k)));
    if (d.copor.u != null) d.copor.poKopanju(popis, smjer, ispodKuce);
    else if (ispodKuce) d.renderMoj();
    else d.osvjeziTlo(d.mojPlot);
    if (g.time - (this.zvukT ?? -1) > 0.11) {
      this.zvukT = g.time;
      g.audio.dig?.();
      g.effects.burst(new THREE.Vector3(x, visinaParcele(p) + razina + (smjer < 0 ? 1.1 : 0.2), z), 0x7a5634, 8, 2.4, { up: 2 });
    }
    d.st.gotovo.kopanje = true;
    if (d.copor.u == null) d.timers.sync = 0.8; // drugima ide tek kad se ruka malo smiri
    d.spremi();
  }
  /** Držani prst ili miš: nove kocke na istoj visini, a na mjestu sve dublje (ili više). */
  nastavi() {
    const { potez: q, g } = this;
    if (!q?.zraka) return;
    if (q.ispred) {
      // drži se bez ciljanja: ispred psa ide sve dublje (ili više)
      if (g.time - q.od < DUBLJE_S) return;
      q.od = g.time;
      q.razina += q.smjer;
      this.pomakni(q.i);
      return;
    }
    const z = q.zraka();
    const t = z && this.d.presjek(z, q.y);
    if (!t || Math.hypot(t.x - g.pos.x, t.z - g.pos.z) > DOSEG) return;
    const p = PARCELE[this.d.mojPlot];
    const x = Math.floor(t.x + q.n[0] - p.x0);
    const zz = Math.floor(t.z + q.n[1] - p.z0);
    const i = stupac(x, zz);
    if (i < 0) return;
    if (i === q.i) {
      if (g.time - q.od < DUBLJE_S) return;
      q.od = g.time;
      q.razina += q.smjer;
      this.pomakni(i);
      return;
    }
    // brz potez: i kocke koje je prst preskočio između dvije slike
    const x0 = q.i % S;
    const z0 = Math.floor(q.i / S);
    const n = Math.max(Math.abs(x - x0), Math.abs(zz - z0));
    for (let k = 1; k <= n; k++) this.pomakni(stupac(Math.round(x0 + ((x - x0) * k) / n), Math.round(z0 + ((zz - z0) * k) / n)));
    q.i = i;
    q.od = g.time;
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
    if (this.potez) c = { i: this.potez.i };
    else if (uhvacen) c = this.cilj(d.zrakaEkrana(0, 0), this.smjer, true);
    else if (!d.odozgo) c = this.cilj(null, this.smjer);
    // bez uhvaćenog miša dodir bira mjesto, pa razlog „ispred psa” ne smeta u natpisu
    d.build.razlog = uhvacen && !this.potez ? c?.razlog || '' : '';
    this.oznaci(c && c.i >= 0 && !c.razlog ? c.i : -1);
  }
  /** Obris kocaka koje bi nestale (narančasto) ili nastale (zeleno). */
  oznaci(i) {
    if (i < 0) {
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
    const h = this.stupci();
    const p = PARCELE[this.d.mojPlot];
    const y0 = visinaParcele(p);
    const popis = zahvat(h, i, h[i] + smjer, smjer, this.velicina);
    this.obris.children.forEach((m, k) => {
      const s = popis[k];
      m.visible = s != null;
      if (s != null) m.position.set(p.x0 + (s % S) + 0.5, y0 + h[s] + smjer * 0.5, p.z0 + Math.floor(s / S) + 0.5);
    });
  }
  sakrij() {
    this.obris?.removeFromParent();
  }
}
