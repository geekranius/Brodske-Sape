// Zajednička gradnja čopora kod igrača: crtanje gradilišta svih čopora i gradnja na svojem.
// Pravila i zapis drži domaćin (copor-host.js); ovdje se dio odmah nacrta, a ako ga domaćin
// odbije, nestane i materijal se vrati.
//
// Alati gradnje (obris, hvatanje rubova, cijena, rušenje) isti su kao na vlastitoj parceli.
// Dok pas gradi na zemlji svojeg čopora, gradnja.js zato kratko, za vrijeme jednog poziva, umjesto
// svoje parcele i svojih dijelova vidi one od čopora (vidi umjesto() i uMjestu()).
import * as THREE from 'three';
import { DIJELOVI, KAT, STANICA_DOSEG, GRANICA_DIJELOVA } from './gradnja-podaci.js';
import { cijenaZa } from './gradnja-logika.js';
import { PARCELE, PARCELA, CELL, visinaParcele } from './divljina-teren.js';
import { komad, izKomada, uKomadu, visinaKomada, visinaPolja, mjestoOslonca, vrh } from './copor-teren.js';
import { dioZaCopor, BOJE, ZNAKOVI, STENE_DIJELOVA, pravaRazine } from './copor-podaci.js';
import { citajTlo, razlikaTla, zapamtiBazu, ocistiBaze } from './tlo-parcele.js';
import { mat } from './gradnja-modeli.js';

const RUB = 4; // m oko gradilišta gdje se još smatra da je pas na njemu
const ODGOVOR_MS = 15000;
const KOPANJE_MS = 250; // iskopano ide domaćinu u skupinama
const bezZemlje = () => ({ tlo: '', baze: {}, voda: [] });
const NE_GRADI_SE = 'Na gradilištu čopora to ne može. Krevet, sanduk, farma i osobni ukrasi idu na tvoju parcelu.';

/** Dio iz mreže: [vrsta, polje, kat, smjer, materijal, s, broj, tko, minuta]. */
const izMreze = (g, a) => {
  const d = { id: a[0], c: a[1], l: a[2], r: a[3], q: a[6], tko: a[7], t: a[8], g };
  if (a[4]) d.m = a[4];
  if (DIJELOVI[a[0]]?.mini) d.s = a[5];
  return d;
};
const isti = (a, b) => a.id === b.id && a.c === b.c && a.l === b.l && a.r === b.r && (a.s || 0) === (b.s || 0);

export class CoporGradnja {
  constructor(gradnja) {
    this.gr = gradnja;
    this.g = gradnja.g;
    this.mjesta = new Map(); // id gradilišta ili komada → { id, plot, cop, k, dij }
    this.ceka = new Map(); // oznaka radnje → { g, d, cijena, t }
    this.prljavo = new Set();
    this.redZemlje = []; // iskopano, a još neposlano: { g, v, s: [stupci] }
    this.cekaZemlju = new Map(); // oznaka poruke → kad je poslana
    this.u = null; // id mjesta dok traje posuđeni poziv
    this.moje = []; // što sam sagradio u ovoj igri, za ↩️
    this.br = 0;
  }

  get c() {
    return this.g.copori;
  }
  /** Kvadrat zemlje: gradilište ili komad čopora, s x0, z0, x i z. */
  zemlja(id) {
    return PARCELE[id] || this.mjesta.get(id)?.k || null;
  }
  razina(id) {
    return visinaParcele(PARCELE[izKomada(id)?.plot ?? id]);
  }
  mojaMjesta() {
    const cop = this.c?.moj?.id;
    return cop ? [...this.mjesta.values()].filter((m) => m.cop === cop) : [];
  }
  sadrzi(m, x, z, rub = 0) {
    const r = m.k ? { x0: m.k.kx, z0: m.k.kz, w: m.k.w, d: m.k.d } : { x0: PARCELE[m.id].x0, z0: PARCELE[m.id].z0, w: PARCELA.size, d: PARCELA.size };
    return x >= r.x0 - rub && x < r.x0 + r.w + rub && z >= r.z0 - rub && z < r.z0 + r.d + rub;
  }
  /** Gradilište čopora na kojem pas stoji (bilo čijeg), ili null. */
  tu() {
    const { x, z } = this.g.pos;
    return [...this.mjesta.values()].find((m) => this.sadrzi(m, x, z)) || null;
  }

  // ------------------------------------------------------------ posuđeni pogled za alate gradnje
  /** Na kojem komadu mog čopora pas sada gradi, ili null (tada gradi na svojoj parceli). */
  odaberi(zraka) {
    const { gr, g } = this;
    if (!gr.uDivljini) return null;
    if (gr.kopanje.potez) return gr.kopanje.potez.cop; // započeti potez ostaje na istom gradilištu
    const { x, z } = g.pos;
    const l = this.mojaMjesta().filter((m) => this.sadrzi(m, x, z, 18));
    if (!l.length) return null;
    const b = gr.build;
    const zr = zraka || (document.pointerLockElement === g.canvas ? gr.zrakaEkrana(0, 0) : b?.pin?.z);
    const na = (px, pz) => l.find((m) => this.sadrzi(m, px, pz))?.id ?? null;
    if (zr) {
      // prvo dio u koji se gleda, pa tlo iza njega
      gr.rc = gr.rc || new THREE.Raycaster();
      gr.rc.ray.origin.copy(zr.o);
      gr.rc.ray.direction.copy(zr.d);
      gr.rc.far = 40;
      let najblize = null;
      for (const m of l) {
        const P = gr.parcele.get(m.id);
        const h = P && gr.rc.intersectObject(P.grupa, true).find((o) => !o.object.userData.razmakIgnore);
        if (h && (!najblize || h.distance < najblize.d)) najblize = { d: h.distance, id: m.id };
      }
      if (najblize) return najblize.id;
      const t = gr.presjek(zr, this.razina(l[0].id));
      const id = t ? na(t.x, t.z) : null;
      if (id != null) return id;
    } else {
      const id = na(x + Math.sin(g.ry) * 2.2, z + Math.cos(g.ry) * 2.2);
      if (id != null) return id;
    }
    return l.find((m) => this.sadrzi(m, x, z, RUB))?.id ?? null;
  }

  /**
   * Ako pas gradi na zemlji čopora, pozovi istu metodu gradnje nad tom zemljom i vrati { v: rezultat }.
   * Inače null, pa metoda radi nad vlastitom parcelom.
   */
  umjesto(ime, args = [], zraka = null) {
    if (this.u != null) return null;
    const id = this.odaberi(zraka);
    return id == null ? null : { v: this.uMjestu(id, () => this.gr[ime](...args)) };
  }
  uMjestu(id, fn) {
    const { gr } = this;
    const { st } = gr;
    const m = this.mjesta.get(id);
    const iznad = { plot: id, dijelovi: m.dij, ...m.z, spremista: {} };
    this.u = id;
    gr.st = new Proxy(st, {
      get: (t, k) => (Object.hasOwn(iznad, k) ? iznad[k] : t[k]),
      set: (t, k, v) => {
        (Object.hasOwn(iznad, k) ? iznad : t)[k] = v;
        if (Object.hasOwn(m.z, k)) m.z[k] = v;
        return true;
      },
    });
    try {
      return fn();
    } finally {
      gr.st = st;
      this.u = null;
    }
  }

  /** Zašto se dio ne može na ciljano polje zemlje čopora, ili ''. */
  razlog(dio, t) {
    if (this.u == null) return '';
    const m = this.mjesta.get(this.u);
    if (DIJELOVI[dio].voda) return this.razlogZemlje();
    if (!dioZaCopor(dio)) return NE_GRADI_SE;
    if (m.k && t.c != null && !uKomadu(m.k, t.c)) return 'Tu više nije vaše gradilište. Rub je u boji čopora.';
    const cl = this.c.ja;
    if (!cl) return 'Nisi u ovom čoporu.';
    if (this.c.uloga === 'stene' && (cl.gradio || 0) >= STENE_DIJELOVA) return `Štene prvi dan sagradi najviše ${STENE_DIJELOVA} dijelova. Sutra gradiš bez granice.`;
    if (this.ukupno(m.plot) >= GRANICA_DIJELOVA) return `Gradilište je puno (${GRANICA_DIJELOVA} dijelova).`;
    if (dio === 'cp_stand' && this.koliko('cp_stand') >= pravaRazine(this.c.moj.xp).standova) return 'Čopor na ovoj razini nema pravo na još jedan štand.';
    if (dio === 'cp_vatra' && this.koliko('cp_vatra')) return 'Čopor već ima svoju vatru okupljanja.';
    return '';
  }
  /** Zašto se zemlja na gradilištu čopora ne može mijenjati, ili ''. */
  razlogZemlje() {
    if (this.mjesta.get(this.u)?.k) return 'Na proširenom dijelu gradilišta zemlja se ne kopa.';
    return this.c.smijem('zemlja') ? '' : 'Zemlju na gradilištu čopora kopaju samo čuvari i vođa.';
  }
  visinaTla(k, x, z) {
    return visinaPolja(k, x, z);
  }
  /** Mjesto na kojem se gradi i ostala zemlja čopora, za provjeru oslonca; null na vlastitoj parceli. */
  zaOslonac(id = this.u) {
    const m = this.mjesta.get(id);
    if (!m) return null;
    return [m, ...this.mojaMjesta().filter((x) => x !== m)].map((x) => mjestoOslonca(x.id, x.k, { ...x.z, dijelovi: x.dij }, x.k ? null : this.gr.tlo(x.id)));
  }
  /** Stoji li pas na gradilištu svojeg čopora na kojem se može kopati? */
  naKopnu() {
    const m = this.tu();
    return !!m && !m.k && m.cop === this.c?.moj?.id && this.c.smijem('zemlja');
  }
  ukupno(plot) {
    let n = 0;
    for (const m of this.mjesta.values()) if (m.plot === plot) n += m.dij.length;
    return n;
  }
  koliko(dio, cop = this.c?.moj?.id) {
    let n = 0;
    for (const m of this.mjesta.values()) if (m.cop === cop) n += m.dij.filter((d) => d.id === dio).length;
    return n;
  }

  // ------------------------------------------------------------ gradi i ruši
  /** Dio je plaćen: nacrtaj ga i pošalji domaćinu. */
  gradi(d, cijena) {
    const g = this.u;
    const b = `g${++this.br}`;
    const x = { ...d, g, tko: this.c.ja?.n, ceka: b };
    const m = this.mjesta.get(g);
    zapamtiBazu({ ...m.z, dijelovi: m.dij }, d.c);
    m.dij.push(x);
    this.ceka.set(b, { g, d: x, cijena, t: Date.now() });
    this.prljavo.add(g);
    this.c.salji('gradi', { g, d: { id: d.id, c: d.c, l: d.l, r: d.r, m: d.m, s: d.s }, b });
  }
  /** Kocke su upravo promijenjene u posuđenom zapisu: zapamti ih za domaćina i nacrta. */
  poKopanju(popis, v, ispodKuce) {
    const g = this.u;
    const q = this.redZemlje.at(-1);
    if (q && q.g === g && q.v === v && q.k.length + popis.length < 300) q.k.push(...popis);
    else this.redZemlje.push({ g, v, k: [...popis] });
    if (ispodKuce) this.crtaj(g);
    else this.gr.osvjeziTlo(g);
  }
  posaljiZemlju() {
    this.zemljaT = Date.now();
    for (const q of this.redZemlje.splice(0)) this.saljiZemlju('kopaj', q);
  }
  saljiZemlju(a, o) {
    const b = `z${++this.br}`;
    this.cekaZemlju.set(b, Date.now());
    this.c.salji(a, { ...o, b });
  }
  potvrdiZemlju(b) {
    this.cekaZemlju.delete(b);
  }
  /** Voda ulivena (ulio) ili pokupljena kantom. */
  voda(c, ulio) {
    const g = this.u;
    this.posaljiZemlju();
    this.saljiZemlju('voda', { g, c, u: ulio ? 1 : 0 });
    this.crtaj(g);
    this.gr.spremi();
  }
  /** Potez kopanja je gotov: ↩️ ga može vratiti. prije = tlo prije poteza. */
  krajPoteza(g, prije) {
    const m = this.mjesta.get(g);
    if (!m) return;
    const pomak = razlikaTla(citajTlo(m.z.tlo), citajTlo(prije));
    if (pomak.kopaj.length + pomak.dodaj.length) this.moje = [...this.moje.slice(-29), { g, pomak }];
  }
  vratiPotez({ g, pomak }) {
    if (!this.mjesta.has(g)) return false;
    this.posaljiZemlju();
    for (const [s, v] of [[pomak.kopaj, -1], [pomak.dodaj, 1]]) {
      for (let n = 0; n < s.length; n += 300) this.saljiZemlju('kopaj', { g, v, k: s.slice(n, n + 300) });
    }
    return true;
  }
  imaDio(d) {
    return !!d && this.mjesta.get(d.g)?.dij.includes(d);
  }
  /** Sruši dio ako stoji na zemlji čopora. Vraća false kad to nije dio čopora. */
  srusi(d) {
    if (!this.imaDio(d)) return false;
    const m = this.mjesta.get(d.g);
    if (m.cop !== this.c?.moj?.id) this.reci('Tuđe gradilište', 'Ovdje gradi drugi čopor.');
    else if (d.tko !== this.c.ja?.n && !this.c.smijem('rusi_tude')) this.reci('Nije tvoj dio', 'Tuđe dijelove ruše samo čuvari i vođa. Zamoli njih.');
    else if (this.gr.nosiJos(d, this.zaOslonac(d.g))) return true;
    else if (d.q != null) this.c.salji('srusi', { g: d.g, q: d.q });
    return true;
  }
  /** ↩️ sruši zadnje što sam sagradio ovdje. */
  vratiZadnje() {
    while (this.moje.length) {
      const d = this.moje.pop();
      if (d.pomak) {
        if (this.vratiPotez(d)) return true;
        continue;
      }
      if (this.imaDio(d)) return this.srusi(d);
    }
    this.reci('Nema što vratiti', 'Vraćaš samo ono što si upravo sagradio.', '↩️');
    return true;
  }
  reci(title, text, icon = '🚧') {
    this.g.ui.toast({ icon, title, text });
  }
  vratiMaterijal(cijena) {
    const { res } = this.gr.st;
    for (const [k, n] of Object.entries(cijena || {})) res[k] = (res[k] || 0) + n;
    this.gr.spremi();
  }
  odustani(b) {
    const z = this.ceka.get(b);
    if (!z) return false;
    this.ceka.delete(b);
    const m = this.mjesta.get(z.g);
    if (m) m.dij = m.dij.filter((d) => d !== z.d);
    this.prljavo.add(z.g);
    this.vratiMaterijal(z.cijena);
    return true;
  }

  // ------------------------------------------------------------ poruke domaćina
  poruka(m) {
    if (m.a === 'gradiliste') this.naGradiliste(m);
    else if (m.a === 'dio') {
      const x = this.mjesta.get(m.g);
      for (const a of m.d || []) {
        if (!x || !DIJELOVI[a[0]]) continue;
        const d = izMreze(m.g, a);
        // isti dio istodobno može postaviti i netko drugi: njegov ostaje i kad moj bude odbijen
        const moj = d.tko === this.c.ja?.n && x.dij.find((y) => y.ceka && isti(y, d));
        if (moj) Object.assign(moj, d);
        else {
          zapamtiBazu({ ...x.z, dijelovi: x.dij }, d.c);
          x.dij.push(d);
        }
      }
      this.prljavo.add(m.g);
    } else if (m.a === 'gradio') {
      const z = this.ceka.get(m.b);
      if (!z) return;
      this.ceka.delete(m.b);
      z.d.q = m.q;
      delete z.d.ceka;
      if (this.c.ja) this.c.ja.gradio = (this.c.ja.gradio || 0) + 1;
      this.moje = [...this.moje.slice(-29), z.d];
    } else if (m.a === 'makni') {
      const x = this.mjesta.get(m.g);
      if (!x) return;
      const q = new Set(m.q);
      const pada = x.dij.find((d) => q.has(d.q));
      x.dij = x.dij.filter((d) => !q.has(d.q));
      ocistiBaze({ ...x.z, dijelovi: x.dij });
      this.prljavo.add(m.g);
      if (pada && this.gr.uDivljini) this.prasina(m.g, pada, 0xb08a5a);
    } else if (m.a === 'kopao') this.potvrdiZemlju(m.b);
    else if (m.a === 'tlo') {
      const x = this.mjesta.get(m.g);
      // dok moje kopanje još putuje, ovo je starije stanje: novije stiže čim ga domaćin obradi
      if (!x || this.kopam(m.g)) return;
      x.z = { ...bezZemlje(), ...m.z };
      this.prljavo.add(m.g);
    } else if (m.a === 'materijal') this.vratiMaterijal(cijenaZa(this.gr.st, m.d?.id, m.d?.m));
  }
  kopam(g) {
    return this.cekaZemlju.size > 0 || this.redZemlje.some((q) => q.g === g) || this.gr.kopanje.potez?.cop === g;
  }
  prasina(id, d, boja) {
    const s = this.gr.poljeSvijet(id, d.c);
    this.g.effects.burst(new THREE.Vector3(s.x, s.y + d.l * KAT + 0.8, s.z), boja, 14, 3, { up: 2 });
    this.g.audio.dig?.();
  }
  naGradiliste(m) {
    const ostaje = new Set();
    if (m.cop) {
      const komadi = (m.k || []).map(([id, susjed]) => komad(id, susjed)).filter(Boolean);
      for (const x of [{ id: m.plot, k: null }, ...komadi.map((k) => ({ id: k.id, k }))]) {
        ostaje.add(x.id);
        const dij = (m.d?.[x.id] || []).filter((a) => DIJELOVI[a[0]]).map((a) => izMreze(x.id, a));
        // ono što sam upravo postavio, a domaćin još nije potvrdio, ostaje na mjestu; ako je već kod
        // domaćina, potvrda se putem izgubila (pukla veza) i materijal se ne smije vratiti
        for (const [b, z] of [...this.ceka]) {
          if (z.g !== x.id) continue;
          const tu = dij.find((d) => isti(d, z.d));
          if (!tu) dij.push(z.d);
          else if (tu.tko === this.c?.ja?.n) this.ceka.delete(b);
        }
        this.mjesta.set(x.id, { ...x, plot: m.plot, cop: m.cop, dij, z: { ...bezZemlje(), ...m.z?.[x.id] } });
        this.prljavo.add(x.id);
      }
    }
    for (const x of [...this.mjesta.values()]) if (x.plot === m.plot && !ostaje.has(x.id)) this.makni(x.id);
    this.gr.osvjeziUzmi?.(true);
  }
  makni(id) {
    this.mjesta.delete(id);
    this.prljavo.delete(id);
    const P = this.gr.parcele.get(id);
    if (P?.cop) this.gr.ocistiParcelu(P);
  }
  /** Popis čopora je stigao: gradilišta kojih više nema odlaze, a promijenjeno ime ili boja se vide. */
  uskladi(popis) {
    const sva = new Map(popis.flatMap((c) => c.grad.map((x) => [x.plot, c.id])));
    for (const m of [...this.mjesta.values()]) if (sva.get(m.plot) !== m.cop) this.makni(m.id);
  }
  ocisti() {
    for (const id of [...this.mjesta.keys()]) this.makni(id);
    for (const b of [...this.ceka.keys()]) this.odustani(b);
  }

  // ------------------------------------------------------------ crtanje
  update() {
    const now = Date.now();
    for (const [b, z] of this.ceka) if (now - z.t > ODGOVOR_MS) this.odustani(b);
    for (const [b, t] of this.cekaZemlju) if (now - t > ODGOVOR_MS) this.cekaZemlju.delete(b);
    if (this.redZemlje.length && now - (this.zemljaT || 0) > KOPANJE_MS) this.posaljiZemlju();
    if (!this.gr.w) return;
    for (const id of this.prljavo) this.crtaj(id);
    this.prljavo.clear();
  }
  crtaj(id) {
    const m = this.mjesta.get(id);
    if (!m) return;
    const c = this.c?.nadji(m.cop);
    this.gr.postaviParcelu(id, {
      ja: false,
      cop: m.cop,
      ime: c ? `${ZNAKOVI[c.znak]} ${this.c.ime(c)}` : 'Čopor',
      izgled: { boja: BOJE[c?.boja] || BOJE[0], znak: ZNAKOVI[c?.znak] || ZNAKOVI[0] },
      komad: m.k,
      data: { dijelovi: m.dij, ...m.z, faze: {} },
    });
    this.rub(m, BOJE[c?.boja] || BOJE[0]);
  }
  rub(m, boja) {
    const P = this.gr.parcele.get(m.id);
    if (!P) return;
    const { x0, z0, w, d } = m.k ? { x0: m.k.kx, z0: m.k.kz, w: m.k.w, d: m.k.d } : { ...PARCELE[m.id], w: PARCELA.size, d: PARCELA.size };
    const y = (x, z) => (m.k ? visinaKomada(m.k, x, z) : visinaParcele(PARCELE[m.id])) + 0.07;
    for (const [bw, bd, x, z] of [[w, 0.3, x0 + w / 2, z0], [w, 0.3, x0 + w / 2, z0 + d], [0.3, d, x0, z0 + d / 2], [0.3, d, x0 + w, z0 + d / 2]]) {
      const o = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat(new THREE.Color(boja).getHex()));
      o.scale.set(bw, 0.06, bd);
      o.position.set(x, y(x, z), z);
      o.userData.razmakIgnore = true;
      P.grupa.add(o);
    }
  }
  /** Komad izravna tlo i makne stabla i stijene na sebi. gradnja.js sve vrati kad ga makne. */
  pripremiTlo(P) {
    const k = P.komad;
    if (!k) return;
    const { w } = this.gr;
    for (let x = k.kx; x <= k.kx + k.w; x += CELL) {
      for (let z = k.kz; z <= k.kz + k.d; z += CELL) {
        w.postaviVrh(vrh(x), vrh(z), visinaKomada(k, x, z));
        P.vrhovi.push([vrh(x), vrh(z)]);
      }
    }
    P.izvori = w.izvoriBlizu(k.x, k.z, Math.max(k.w, k.d) / 2 + 1).filter((s) => s.x > k.kx - 1 && s.x < k.kx + k.w + 1 && s.z > k.kz - 1 && s.z < k.kz + k.d + 1).map((s) => s.i);
    for (const i of P.izvori) w.izvorVidljiv(i, false);
  }
  /** Raste li izvor na zemlji nekog čopora (tada se ne vraća). */
  naKomadu(i) {
    for (const P of this.gr.parcele.values()) if (P.izvori?.includes(i)) return true;
    return false;
  }

  // ------------------------------------------------------------ [E] na gradilištu
  interactions() {
    const { g, gr } = this;
    const out = [];
    for (const m of this.mjesta.values()) {
      if (!this.sadrzi(m, g.pos.x, g.pos.z, 3)) continue;
      for (const d of m.dij) {
        const D = DIJELOVI[d.id];
        if (!D.stanica && !D.copor) continue;
        const s = gr.poljeSvijet(m.id, d.c);
        const dist = Math.hypot(s.x - g.pos.x, s.z - g.pos.z);
        if (dist > 2.4 || Math.abs(g.pos.y - s.y - d.l * KAT) > 1.6) continue;
        const it = this.radnja(d, D, m);
        if (it) out.push({ d: dist, ...it });
      }
    }
    return out;
  }
  radnja(d, D, m) {
    if (D.stanica) return { prompt: `radi · ${D.name}`, run: () => this.gr.otvori('izrada') };
    if (d.id === 'cp_stand') return { prompt: 'pogledaj štand 🏪', run: () => this.c.otvoriStand(m.cop) };
    if (d.id === 'cp_klupa') return { prompt: 'radi · Zanatska klupa', run: () => this.g.openWorkshop() };
    if (d.id === 'cp_vatra' && m.cop === this.c.moj?.id && this.c.smijem('okuplja') && !this.c.okup.has(m.cop)) return { prompt: 'pozovi na okupljanje 🏕️', run: () => this.c.salji('okupi') };
    return null;
  }
  /** Radna mjesta na zemlji čopora koja vrijede odavde. */
  stanice(set) {
    const { x, z } = this.g.pos;
    for (const m of this.mjesta.values()) {
      if (!this.sadrzi(m, x, z, STANICA_DOSEG)) continue;
      const moje = m.cop === this.c?.moj?.id && this.sadrzi(m, x, z, RUB);
      for (const d of m.dij) {
        const S = DIJELOVI[d.id].stanica;
        if (!S) continue;
        const s = this.gr.poljeSvijet(m.id, d.c);
        if (moje || Math.hypot(s.x - x, s.z - z) < STANICA_DOSEG) set.add(S);
      }
    }
  }
}
