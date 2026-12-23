// Pamet pasa pomoćnika u pohodu. Radi kod domaćina: pomoćnik čita isto stanje zagonetke kao i igrači,
// hoda istom brzinom i samo po tlu koje postoji, a ulogu bira prema tome gdje stoje pravi igrači.
// Pravilo: igrač uvijek ima prednost. Pomoćnik uzme ono što je ostalo slobodno i ne rješava umjesto njega.
import { SMJER, JAMA_Y, ZAGONETKE, KAMEN_R, globalno, lokalno, tlo, sobaNa, plocicaNa, NAJVISE, mjestoUlaska, otimacPoz, izlazSobe, rijesiLampe, HRPA_BOS, LAV_DOMET, NOTA_MS } from './pohod-logika.js';

const BRZINA = 6.4;
const hyp = Math.hypot;
const naPloci = (p, m, r = 1.15) => Math.abs(p.x - m.x) < r && Math.abs(p.z - m.z) < r;

/** Svakom igraču najbliže mjesto, a pomoćnicima ostala (najbliže prvo). Vraća Map(botId → mjesto). */
export function podijeli(mjesta, ljudi, botovi) {
  const slob = mjesta.slice();
  const uzmi = (p) => {
    let naj = -1;
    for (let i = 0; i < slob.length; i++) if (naj < 0 || hyp(slob[i].x - p.x, slob[i].z - p.z) < hyp(slob[naj].x - p.x, slob[naj].z - p.z)) naj = i;
    return naj < 0 ? null : slob.splice(naj, 1)[0];
  };
  // tko već stoji na mjestu, bira prvi
  const red = ljudi.map((p) => ({ p, d: Math.min(...mjesta.map((m) => hyp(m.x - p.x, m.z - p.z))) })).sort((a, b) => a.d - b.d);
  for (const { p } of red) uzmi(p);
  const out = new Map();
  for (const b of botovi) out.set(b.id, uzmi(b));
  return out;
}

const c0 = (put, i) => put.at(-1).x + (i ? 1.4 : 0);

export class UmPomocnika {
  constructor(L) {
    this.L = L;
    this.i = -1;
    this.mem = new Map();
  }

  /** Postavi pomoćnika na ulaz sobe u kojoj je ekipa. */
  postavi(b, i, mjesto) {
    Object.assign(b, mjestoUlaska(this.L, i, mjesto % NAJVISE), { anim: 'idle' });
  }

  /** Jedan korak. botovi i ljudi = [{ id, x, y, z, ry, anim }] u svijetu. Vraća id-jeve pomoćnika koji laju. */
  korak(sim, botovi, ljudi, dt, now) {
    const L = this.L;
    this.sim = sim;
    this.now = now;
    this.dt = Math.min(0.25, dt);
    this.laju = [];
    const soba = L.sobe[sim.i];
    this.soba = soba;
    if (this.i !== sim.i) {
      this.i = sim.i;
      this.od = now;
      this.ev = null;
      for (const b of botovi) this.mem.set(b.id, { korak: 0, lajao: 0 });
    }
    for (const b of botovi) b.anim = 'idle';
    const unutra = [];
    for (const b of botovi) {
      if (!this.mem.has(b.id)) this.mem.set(b.id, { korak: 0, lajao: 0 });
      if (this.stigao(b)) unutra.push({ b, id: b.id, ...lokalno(soba, b.x, b.z) });
    }
    if (!unutra.length) return this.laju;
    const lj = ljudi.map((p) => ({ id: p.id, ...lokalno(soba, p.x, p.z) }));
    if (sim.kraj) this.slavi(unutra, lj);
    else this[soba.tip]?.(unutra, lj, soba.m, sim.s, L.P);
    return this.laju;
  }

  // ---------------------------------------------------------------- kretanje
  // prema točki u svijetu; true kad je stigao
  pomakni(b, cx, cz, prekoJame = false) {
    const dx = cx - b.x;
    const dz = cz - b.z;
    const d = hyp(dx, dz);
    if (d < 0.06) return true;
    const k = Math.min(1, (BRZINA * this.dt) / d);
    const nx = b.x + dx * k;
    const nz = b.z + dz * k;
    b.ry = Math.atan2(dx, dz);
    const y = tlo(this.L, { i: this.sim.i, s: this.sim.s }, nx, nz);
    if (y <= JAMA_Y && !prekoJame) return false; // rub ponora: pričekaj
    b.anim = 'run';
    b.x = nx;
    b.z = nz;
    if (y > JAMA_Y) b.y = y;
    return k === 1;
  }

  idi(q, x, z, prekoJame) {
    const c = globalno(this.soba, x, z);
    return this.pomakni(q.b, c.x, c.z, prekoJame);
  }

  gledaj(q, x, z) {
    const c = globalno(this.soba, x, z);
    if (q.b.anim === 'idle' && hyp(c.x - q.b.x, c.z - q.b.z) > 0.3) q.b.ry = Math.atan2(c.x - q.b.x, c.z - q.b.z);
  }

  laj(q, svakih = 900) {
    const m = this.mem.get(q.id);
    if (this.now - m.lajao < svakih) return;
    m.lajao = this.now;
    this.laju.push(q.id);
  }

  // iz prethodne sobe kroz izlaz i hodnik do ove; true kad je unutra
  stigao(b) {
    const L = this.L;
    const cilj = this.soba;
    const tu = sobaNa(L, b.x, b.z);
    if (tu === cilj) {
      const q = lokalno(cilj, b.x, b.z);
      if (q.z < cilj.s - 1 || cilj.i === 0) return true;
      const g = globalno(cilj, q.x * 0.6, cilj.s - 1.4);
      this.pomakni(b, g.x, g.z);
      return false;
    }
    if (tu) {
      // daleko iza (npr. tek se pridružio): skoči na ulaz
      if (tu.i !== cilj.i - 1) {
        this.postavi(b, cilj.i, 3);
        return false;
      }
      const [dx, dz] = SMJER[tu.izlaz];
      const p = lokalno(tu, b.x, b.z);
      const kr = dx ? Math.abs(p.z) : Math.abs(p.x);
      // kamen koji je ekipa dogurala stoji pred izlazom: oko njega
      if (tu.tip === 'teret' && p.z > tu.m.do - 1.6 && Math.abs(p.x - tu.m.x) < 2.6) {
        const st = tu.m.x > 0 ? -1 : 1;
        const g = globalno(tu, tu.m.x + st * 2.9, p.z);
        this.pomakni(b, g.x, g.z);
        return false;
      }
      if (tu.tip === 'teret' && p.z > tu.m.do - 1.6) {
        const g = globalno(tu, p.x, tu.m.do - 2.4);
        this.pomakni(b, g.x, g.z);
        return false;
      }
      const cz = kr > 0.25 ? tu.s - 1.6 : tu.s + 1.2;
      const g = globalno(tu, dx * cz, dz * cz);
      this.pomakni(b, g.x, g.z);
      return false;
    }
    const g = globalno(cilj, 0, cilj.s - 1.2);
    this.pomakni(b, g.x, g.z, true);
    return false;
  }

  // mirno čekaj uz igrača, malo iza njega
  prati(q, lj, k) {
    const c = lj[0];
    if (!c) return;
    const d = hyp(c.x - q.x, c.z - q.z);
    if (d > 3.6) this.idi(q, c.x + (k % 2 ? 1.6 : -1.6), c.z + 1.6);
    else this.gledaj(q, c.x, c.z);
  }

  slavi(un, lj) {
    un.forEach((q, k) => this.prati(q, lj, k));
  }

  // ---------------------------------------------------------------- sobe
  start(un, lj) {
    un.forEach((q, k) => this.prati(q, lj, k));
  }

  naMjesta(un, lj, mjesta, dz = 0) {
    const m = podijeli(mjesta, lj, un);
    let svi = true;
    for (const q of un) {
      const c = m.get(q.id);
      if (c && !this.idi(q, c.x, c.z + dz)) svi = false;
    }
    return svi;
  }

  ploce(un, lj, m, s) {
    this.naMjesta(un, lj, m.krugovi[s.k].slice(0, this.sim.n));
  }

  // zalaju tek kad čuju igrača: on vodi
  zvonjava(un, lj, zvona, u) {
    const tu = this.naMjesta(un, lj, zvona, 1.2);
    const botovi = new Set(un.map((q) => q.id));
    const covjek = Object.values(u || {}).find((x) => !botovi.has(x.id));
    if (tu && covjek && this.now - covjek.t > 180) for (const q of un) if (!Object.values(u).some((x) => x.id === q.id)) this.laj(q, 500);
  }

  zvona(un, lj, m, s) {
    this.zvonjava(un, lj, m.krugovi[s.k].slice(0, this.sim.n).map((i) => m.zvona[i]), s.u);
  }

  lanac(un, lj, m, s) {
    const a = m.izvor;
    const c = m.ciljevi[s.k];
    const n = this.sim.n;
    const duz = hyp(c.x - a.x, c.z - a.z) || 1;
    const t = (p) => ((p.x - a.x) * (c.x - a.x) + (p.z - a.z) * (c.z - a.z)) / (duz * duz);
    // igrači zauzmu mjesto u nizu ondje gdje stoje, pomoćnici popune rupe
    const niz = new Array(n + 2).fill(null);
    niz[0] = a;
    niz[n + 1] = c;
    for (const p of lj.slice().sort((x, y) => t(x) - t(y))) {
      let naj = -1;
      for (let i = 1; i <= n; i++) if (!niz[i] && (naj < 0 || Math.abs(i / (n + 1) - t(p)) < Math.abs(naj / (n + 1) - t(p)))) naj = i;
      const daleko = hyp(a.x + ((c.x - a.x) * naj) / (n + 1) - p.x, a.z + ((c.z - a.z) * naj) / (n + 1) - p.z) > 4.5;
      niz[naj] = daleko ? { x: a.x + ((c.x - a.x) * naj) / (n + 1), z: a.z + ((c.z - a.z) * naj) / (n + 1) } : p;
    }
    const prazna = [];
    for (let i = 1; i <= n; i++) {
      if (niz[i]) continue;
      let l = i;
      let d = i;
      while (!niz[l]) l--;
      while (!niz[d]) d++;
      const k = (i - l) / (d - l);
      prazna.push({ x: niz[l].x + (niz[d].x - niz[l].x) * k, z: niz[l].z + (niz[d].z - niz[l].z) * k });
    }
    const ods = podijeli(prazna, [], un);
    for (const q of un) {
      const p = ods.get(q.id);
      if (p) this.idi(q, p.x, p.z);
    }
  }

  most(un, lj, m, s) {
    const [z1, z2] = ZAGONETKE.most.jama;
    const k = s.k || (this.sim.n >= 4 ? 2 : 1);
    const blizu = m.blizu.slice(0, k);
    const daleko = m.daleko.slice(0, k);
    const x = m.most ? m.most.x : 0;
    const svi = [...lj, ...un];
    const ostalo = svi.some((p) => p.z > z1 - 0.3); // netko još nije prešao
    const drzeDaleko = daleko.every((d) => svi.some((p) => naPloci(p, d)));
    // slobodne ploče na ovoj strani: one na kojima (ili tik uz koje) ne stoji igrač
    const ovdje = un.filter((q) => q.z >= z2);
    const slobodne = blizu.filter((d) => !lj.some((p) => naPloci(p, d, 1.6)));
    const drzaci = podijeli(slobodne, [], ovdje);
    const tamo = un.filter((q) => q.z <= z1);
    const slobodneT = daleko.filter((d) => !lj.some((p) => naPloci(p, d, 1.6)));
    const drzaciT = podijeli(slobodneT, [], tamo);
    for (const [i, q] of un.entries()) {
      if (q.z > z1 && q.z < z2) this.idi(q, x, z1 - 1.6, true);
      else if (q.z <= z1) {
        const d = ostalo && drzaciT.get(q.id);
        if (d) this.idi(q, d.x, d.z);
        else this.idi(q, x + (i - 0.5) * 1.4, -9);
      } else {
        const d = drzaci.get(q.id);
        const moze = s.o && (drzeDaleko || blizu.every((b) => svi.some((p) => p.id !== q.id && naPloci(p, b))));
        if (moze) {
          if (Math.abs(q.x - x) > 0.5) this.idi(q, x, Math.max(z2 + 1.2, Math.min(q.z, z2 + 2)));
          else this.idi(q, x, z1 - 1.6);
        } else if (d) this.idi(q, d.x, d.z);
        else this.idi(q, x + (i - 0.5) * 1.6, z2 + 2.4);
      }
    }
  }

  straza(un, lj, m, s) {
    this.most(un, lj, { ...m, most: null }, s);
  }

  staza(un, lj, m, s) {
    const vodi = !s.f && !lj.some((p) => naPloci(p, m.blizu, 2)); // nitko ne gleda put: netko od nas mora
    const vodic = vodi ? un.filter((q) => q.z > 6).sort((a, b) => hyp(a.x - m.blizu.x, a.z - m.blizu.z) - hyp(b.x - m.blizu.x, b.z - m.blizu.z))[0] : null;
    for (const [i, q] of un.entries()) {
      const pam = this.mem.get(q.id);
      if (q === vodic) {
        if (this.idi(q, m.blizu.x, m.blizu.z)) this.laj(q, 700);
        this.gledaj(q, 0, 0);
        continue;
      }
      if (pam.korak < m.put.length) {
        const p = plocicaNa(...m.put[pam.korak]);
        if (pam.korak === 0 && q.z > 7.7) this.idi(q, p.x, 7.5);
        else if (pam.korak === 0 && Math.abs(q.x - p.x) > 0.15 && q.z > 6.9) this.idi(q, p.x, 7.5);
        else if (this.idi(q, p.x, p.z, true)) pam.korak += 1;
      } else if (q.z > -7.9) this.idi(q, q.x, -8.1);
      else if (!s.f) this.idi(q, m.daleko.x, m.daleko.z);
      else this.idi(q, -m.daleko.x * 0.4 + i * 1.4, -9.4);
    }
  }

  oko(un, lj, m, s) {
    const igracGleda = lj.some((p) => naPloci(p, m.oko, 1.6));
    const [prvi, ...ostali] = un;
    if (igracGleda) {
      // igrač vodi, pomoćnik gazi: ne žuri, da se vidi redoslijed
      const c = m.ploce[m.slijed[s.k][s.n]];
      if (c && this.now - this.od > 1500) this.gaziPlocu(prvi, c);
      else this.gledaj(prvi, m.oko.x, m.oko.z);
    } else if (this.idi(prvi, m.oko.x, m.oko.z)) {
      this.laj(prvi, 700);
      this.gledaj(prvi, 0, -3);
    }
    // igrač gazi; ako dugo nitko ne krene, a ima nas više, krene drugi pomoćnik
    const c = m.ploce[m.slijed[s.k][s.n]];
    if (!igracGleda && ostali.length && c && this.now - this.od > 20000) this.gaziPlocu(ostali.shift(), c);
    ostali.forEach((q, k) => this.idi(q, -m.oko.x + k * 1.5, 8.5));
  }

  gaziPlocu(q, c) {
    this.idi(q, c.x, c.z);
  }

  teret(un, lj, m, s) {
    const mj = [0, -1.15, 1.15].slice(0, Math.max(s.t || 2, 2)).map((d) => ({ x: m.x + d, z: s.z + m.pola + 0.75 }));
    const iza = lj.filter((p) => Math.abs(p.x - m.x) < 2.6 && Math.abs(p.z - s.z - m.pola - 0.8) < 2.4);
    const ods = podijeli(mj, iza, un);
    const [fx, fz] = SMJER[this.soba.h];
    for (const [i, q] of un.entries()) {
      const c = ods.get(q.id);
      if (!c) {
        this.idi(q, m.x > 0 ? -8 : 8, 7 - i);
        continue;
      }
      // sprijeda ili sa strane: prvo iza kamena
      if (q.z < s.z + m.pola + 0.3 && Math.abs(q.x - m.x) < 2.4) this.idi(q, m.x + (q.x > m.x ? 2.8 : -2.8), q.z);
      else if (q.z < s.z + m.pola + 0.3) this.idi(q, q.x, s.z + m.pola + 1);
      else if (hyp(q.x - c.x, q.z - c.z) > 0.7) this.idi(q, c.x, c.z);
      else {
        this.idi(q, c.x, c.z);
        q.b.anim = 'walk';
        q.b.ry = Math.atan2(fx, fz);
      }
    }
  }

  ples(un, lj, m, s) {
    for (const q of un) {
      const p = s.m && m.ploce[s.m[q.id]];
      if (p && this.now > s.od - 300) this.idi(q, p.x, p.z);
    }
  }

  // ---------------------------------------------------------------- duboke tamnice
  // svaki goni otimača od kojeg je igrač najdalje, prvo onoga tko je najbliži hrpi
  goni(un, lj, l, hrpa) {
    const c = l.filter((q) => !q.b && this.now > q.od).map((q) => ({ ...otimacPoz(q, hrpa, this.now) })).sort((a, b) => b.t - a.t);
    const slob = c.filter((q) => !lj.some((p) => hyp(p.x - q.x, p.z - q.z) < LAV_DOMET - 1));
    un.forEach((q, i) => {
      const o = slob[i % Math.max(1, slob.length)] || (c.length ? c[i % c.length] : null);
      if (!o) return void this.idi(q, hrpa.x + (i ? 1.8 : -1.8), hrpa.z + 1.6);
      if (hyp(o.x - q.x, o.z - q.z) < LAV_DOMET - 1) this.laj(q, 1300);
      return void this.idi(q, o.x, o.z);
    });
  }

  otimaci(un, lj, m, s) {
    this.goni(un, lj, s.l, m.hrpa);
  }

  // Pomoćnik pušta igrača da odsvira pjesmu; pomogne tek kad dugo stoji.
  pamti(un, lj, m, s) {
    const red = m.slijed[s.k].slice(0, m.dulj[s.k]);
    const zadnje = Math.max(s.od + red.length * NOTA_MS, s.t || 0);
    const q = m.kamenje[red[s.n]];
    un.forEach((b, i) => {
      if (!i && q && this.now > s.od + red.length * NOTA_MS && this.now - zadnje > 6000) this.idi(b, q.x, q.z);
      else this.idi(b, i * 1.8 - 0.9, 0);
    });
  }

  svjetiljke(un, lj, m, s) {
    const l = s.l || m.poc;
    const kljuc = l.join('');
    if (this.lampe !== kljuc) {
      this.lampe = kljuc;
      this.lampeOd = this.now;
    }
    const i = rijesiLampe(l)[0];
    un.forEach((b, k) => {
      const g = s.g[b.id];
      if (!k && i != null && this.now - Math.max(this.lampeOd, this.od) > 9000 && !(g?.i === i && g.ok)) this.idi(b, m.lampe[i].x, m.lampe[i].z);
      else this.idi(b, k * 1.8 - 0.9, 0);
    });
  }

  // kopa ključ koji je igraču najdalji, ali ne odmah
  kljucevi(un, lj, m, s) {
    const jos = m.kljucevi.filter((_, i) => !s.n.includes(i)).map((q) => ({ q, d: Math.min(...lj.map((p) => hyp(p.x - q.x, p.z - q.z))) })).sort((a, b) => b.d - a.d);
    un.forEach((b, i) => {
      const c = jos[i];
      if (c && this.now - this.od > 7000) this.idi(b, c.q.x, c.q.z);
      else this.prati(b, lj, i);
    });
  }

  skokovi(un, lj, m) {
    const put = [...m.kam, { x: m.kam.at(-1).x, z: -8.4 }];
    un.forEach((q, i) => {
      const pam = this.mem.get(q.id);
      const c = put[pam.korak];
      if (!c) this.idi(q, c0(put, i), -9.4);
      else if (!pam.korak && Math.abs(q.x - c.x) > 0.3 && q.z > 6.6) this.idi(q, c.x, 7.6);
      else if (this.idi(q, c.x, c.z, true)) pam.korak += 1;
      if (q.b.anim === 'run' && pam.korak > 0 && c) q.b.anim = 'jump';
    });
  }

  // uz vatru; ako igrač nije uspio na provjeri, proba i pomoćnik
  odmor(un, lj, m, s) {
    const iz = izlazSobe(this.soba);
    const ide = lj.length && lj.every((p) => hyp(p.x - iz.x, p.z - iz.z) < 4);
    const probali = lj.some((p) => s.b[p.id]);
    un.forEach((q, i) => {
      if (ide) this.idi(q, iz.x * 0.8 + (i ? 1.4 : -1.4), iz.z * 0.8);
      else if (!s.ok && probali && !s.b[q.id]) {
        if (this.idi(q, m.provjera.x, m.provjera.z)) this.laj(q, 1500);
      } else if (this.idi(q, m.vatra.x + (i ? 2 : -2), m.vatra.z + 1.8)) this.gledaj(q, m.vatra.x, m.vatra.z);
    });
  }

  cuvar(un, lj, m, s) {
    const e = s.e;
    if (!e) {
      this.ev = null;
      un.forEach((q, k) => {
        if (q.z > 11) this.idi(q, 0, 9);
        else this.prati(q, lj, k);
      });
      return;
    }
    if (this.ev !== e.od) {
      this.ev = e.od;
      this.evOd = this.now + 500; // i pas treba tren da shvati igru
    }
    if (this.now < this.evOd) return;
    if (e.v === 'krug') un.forEach((q, k) => this.idi(q, e.x + (k % 2 ? 0.9 : -0.9), e.z + (k > 1 ? 0.9 : -0.4)));
    else if (e.v === 'rasprsi') un.forEach((q) => e.m[q.id] && this.idi(q, e.m[q.id].x, e.m[q.id].z));
    else if (e.v === 'lopovi') this.goni(un, lj, e.l, HRPA_BOS);
    else if (e.v === 'stit') {
      const jos = e.a.filter((q) => q.h < 1);
      const ods = podijeli(jos, lj, un);
      un.forEach((q) => {
        const c = ods.get(q.id) || jos[0];
        if (c) this.idi(q, c.x, c.z);
      });
    } else if (e.v === 'zvona') this.zvonjava(un, lj, e.a.slice(0, this.sim.n).map((i) => m.zvona[i]), s.u);
    else if (e.v === 'val') {
      for (const q of un) {
        const d = hyp(q.x - m.cuvar.x, q.z - m.cuvar.z);
        for (let k = 0; k < e.br; k++) if (Math.abs(d - ((this.now - e.od - k * e.raz) / 1000) * e.br_v) < 1.6) q.b.anim = 'jump';
      }
    } else if (e.v === 'kamenje') {
      for (const q of un) {
        const k = e.k.find((x) => {
          const jos = e.od + x.t - this.now;
          return jos > 0 && jos < 1300 && hyp(x.x - q.x, x.z - q.z) < KAMEN_R + 0.6;
        });
        if (!k) continue;
        const u = hyp(q.x - k.x, q.z - k.z) || 1;
        const cl = (v) => Math.max(-12, Math.min(12, v));
        this.idi(q, cl(k.x + ((q.x - k.x || 0.5) / u) * (KAMEN_R + 1.2)), Math.max(-5, cl(k.z + ((q.z - k.z) / u) * (KAMEN_R + 1.2))));
      }
    }
  }
}
