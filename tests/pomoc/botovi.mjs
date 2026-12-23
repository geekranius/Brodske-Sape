// Botovi koji zajedno prelaze pohod: svaki korak idu najviše brzinom običnog psa, hodaju samo
// po tlu koje stvarno postoji i laju kao igrači. Tako test zna da je svaka tamnica prelaziva
// za svaki broj pasa, i da je NIJE moguće prijeći sam.
import * as P from '../../public/js/pohod-logika.js';
import { UmPomocnika } from '../../public/js/pomocnik-um.js';

const BRZINA = 6;
export const DT = 1 / 15;

export class Ekipica {
  constructor(opts, n) {
    this.now = 1e6;
    this.sim = new P.PohodSim({ ...opts, ekipa: n }, this.now);
    this.L = this.sim.L;
    this.psi = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, ...P.mjestoUlaska(this.L, 0, i), anim: 'idle', lajao: 0 }));
    this.padova = 0;
    this.poSobi = [];
  }

  // pas b ide prema lokalnoj točki; vraća true kad je stigao
  idi(b, x, z, prekoJame = false) {
    const soba = this.L.sobe[this.sim.i];
    const cilj = P.globalno(soba, x, z);
    const dx = cilj.x - b.x;
    const dz = cilj.z - b.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) {
      b.anim = 'idle';
      return true;
    }
    const k = Math.min(1, (BRZINA * DT) / d);
    const nx = b.x + dx * k;
    const nz = b.z + dz * k;
    b.ry = Math.atan2(dx, dz);
    b.anim = 'run';
    const y = P.tlo(this.L, { i: this.sim.i, s: this.sim.s }, nx, nz);
    if (y === P.JAMA_Y && !prekoJame) return false; // rub ponora: čekaj
    b.x = nx;
    b.z = nz;
    if (y !== P.JAMA_Y) b.y = y;
    return k === 1;
  }

  // svaki pas na najbližeg otimača kojeg nitko bliži ne goni
  goni(slob, l, hrpa) {
    const zivi = l.filter((q) => !q.b && this.now > q.od - 600).map((q) => ({ q, ...P.otimacPoz(q, hrpa, this.now) })).sort((a, b) => b.t - a.t);
    slob.forEach((b, i) => {
      const c = zivi[i % Math.max(1, zivi.length)];
      if (!c) return this.idi(b, hrpa.x + (i - 2) * 0.8, hrpa.z + 1);
      const p = this.lok(b);
      if (Math.hypot(p.x - c.x, p.z - c.z) < P.LAV_DOMET - 0.7) this.laj(b, 900);
      return this.idi(b, c.x, c.z);
    });
  }

  lok(b) {
    return P.lokalno(this.L.sobe[this.sim.i], b.x, b.z);
  }

  laj(b, svakih = 600) {
    if (this.now - b.lajao < svakih) return;
    b.lajao = this.now;
    this.sim.laj(b.id);
  }

  tik() {
    this.now += DT * 1000;
    this.sim.tik(this.now, this.psi);
  }

  // jedan korak pameti botova za sobu u kojoj su
  misli() {
    const { sim, psi } = this;
    const soba = this.L.sobe[sim.i];
    const { m } = soba;
    const s = sim.s;
    const n = psi.length;
    // iz hodnika prvo ravno u sobu
    for (const b of psi) {
      const q = this.lok(b);
      if (q.z > soba.s - 0.5) b.vani = true;
      if (b.vani) {
        if (Math.abs(q.x) > 0.3 && q.z > soba.s) this.idi(b, 0, q.z);
        else if (this.idi(b, q.x * 0.5, soba.s - 1.5)) b.vani = false;
        if (q.z < soba.s - 1.2) b.vani = false;
      }
    }
    const slob = psi.filter((b) => !b.vani);
    const svi = slob.length === n;
    // put preko ponora: do mosta, preko, pa sa strane
    const preko = (b, x, zNaKraju) => {
      const q = this.lok(b);
      if (q.z > 5.6 && Math.abs(q.x - x) > 0.1) return this.idi(b, x, Math.max(6, Math.min(q.z, 7)));
      if (q.z > zNaKraju + 0.1) return this.idi(b, x, zNaKraju);
      return true;
    };
    switch (soba.tip) {
      case 'start':
        for (const b of psi) this.idi(b, 0, -2);
        break;
      case 'ploce':
        slob.forEach((b) => { const q = m.krugovi[s.k][psi.indexOf(b)]; this.idi(b, q.x, q.z); });
        break;
      case 'zvona': {
        const tu = slob.map((b) => { const q = m.zvona[m.krugovi[s.k][psi.indexOf(b)]]; return this.idi(b, q.x, q.z + 1.2); });
        if (svi && tu.every(Boolean)) psi.forEach((b) => this.laj(b));
        break;
      }
      case 'lanac': {
        const a = m.izvor;
        const c = m.ciljevi[s.k];
        slob.forEach((b) => { const t = (psi.indexOf(b) + 1) / (n + 1); this.idi(b, a.x + (c.x - a.x) * t, a.z + (c.z - a.z) * t); });
        break;
      }
      case 'most':
      case 'straza': {
        const k = n >= 4 ? 2 : 1;
        const x = soba.tip === 'most' ? m.most.x : 0;
        if (n === 1) {
          // sam: na ploču, pa trk preko dok most još stoji
          const [b] = slob;
          if (!b) break;
          if (s.p[0]) b.trci = true;
          if (!s.o) b.trci = false;
          if (b.trci) preko(b, x, -7.5);
          else if (this.lok(b).z > 5.6) this.idi(b, m.blizu[0].x, m.blizu[0].z);
          break;
        }
        const dalje = psi.filter((b) => this.lok(b).z < -7.4);
        slob.forEach((b) => {
          const i = psi.indexOf(b);
          const q = this.lok(b);
          const naDalekoj = i >= n - k ? m.daleko[i - (n - k)] : null;
          if (i < k && dalje.length < k) return this.idi(b, m.blizu[i].x, m.blizu[i].z);
          if (q.z > -7.4) {
            if (i < k && !(s.p.slice(2, 2 + k).every(Boolean))) return null;
            return preko(b, x, -7.5);
          }
          return naDalekoj ? this.idi(b, naDalekoj.x, naDalekoj.z) : this.idi(b, x + (i - 1) * 0.3, -8);
        });
        break;
      }
      case 'staza':
        slob.forEach((b) => {
          const i = psi.indexOf(b);
          if (i === 0 && !s.f && (n > 1 || !b.vidio)) {
            if (this.idi(b, m.blizu.x, m.blizu.z) && s.v) b.vidio = true; // sam zapamti put
            return null;
          }
          const q = this.lok(b);
          if (b.korak == null) b.korak = 0;
          if (b.korak < m.put.length) {
            const p = P.plocicaNa(...m.put[b.korak]);
            if (b.korak === 0 && q.z > 7 && Math.abs(q.x - p.x) > 0.1) return this.idi(b, p.x, 7.5);
            if (this.idi(b, p.x, p.z)) b.korak += 1;
            return null;
          }
          if (q.z > -8) return this.idi(b, q.x, -8.1);
          return i === (n > 1 ? 1 : 0) ? this.idi(b, m.daleko.x, m.daleko.z) : null;
        });
        break;
      case 'oko': {
        const sam = n === 1 && s.vd;
        const gazi = slob.find((b) => psi.indexOf(b) === (sam ? 0 : 1));
        const gleda = slob.find((b) => psi.indexOf(b) === 0);
        if (gleda && !sam) this.idi(gleda, m.oko.x, m.oko.z);
        slob.filter((b) => psi.indexOf(b) > 1).forEach((b) => this.idi(b, -m.oko.x, 8 - psi.indexOf(b)));
        if (gazi && (s.v || sam)) {
          const q = m.ploce[m.slijed[s.k][s.n]];
          if (q) this.idi(gazi, q.x, q.z);
        }
        break;
      }
      case 'teret':
        slob.forEach((b) => {
          const i = psi.indexOf(b);
          const x = m.x + ((i % 3) - 1) * 1;
          if (i >= 3) return this.idi(b, -10, 9);
          // kamen je čvrst: pas gura u mjestu
          this.idi(b, x, s.z + m.pola + 0.6);
          b.anim = 'walk';
          const g = P.SMJER[soba.h];
          b.ry = Math.atan2(g[0], g[1]);
          return null;
        });
        break;
      case 'ples':
        if (s.m) slob.forEach((b) => { const q = m.ploce[s.m[b.id]]; if (q) this.idi(b, q.x, q.z); });
        break;
      case 'otimaci':
        this.goni(slob, s.l, m.hrpa);
        break;
      case 'pamti': {
        const red = m.slijed[s.k].slice(0, m.dulj[s.k]);
        const q = m.kamenje[red[s.n]];
        slob.forEach((b) => (psi.indexOf(b) ? this.idi(b, psi.indexOf(b) - 3, 10) : this.now < s.od + red.length * P.NOTA_MS ? this.idi(b, 0, 0) : q && this.idi(b, q.x, q.z)));
        break;
      }
      case 'svjetiljke': {
        const i = s.l ? P.rijesiLampe(s.l)[0] : null;
        slob.forEach((b) => {
          if (psi.indexOf(b)) return this.idi(b, psi.indexOf(b) - 3, 10);
          const g = s.g[b.id];
          if (i == null || (g?.i === i && g.ok)) return this.idi(b, 0, 0);
          return this.idi(b, m.lampe[i].x, m.lampe[i].z);
        });
        break;
      }
      case 'kljucevi':
        slob.forEach((b) => {
          const jos = m.kljucevi.filter((_, i) => !s.n.includes(i));
          const q = jos[psi.indexOf(b) % Math.max(1, jos.length)];
          if (q) this.idi(b, q.x, q.z);
        });
        break;
      case 'skokovi':
        // skok od kamena do kamena: test provjerava razmake, a ovdje pas samo preleti
        slob.forEach((b) => {
          b.korak ??= 0;
          const put = [...m.kam, { x: m.kam[3].x, z: -8.2 }];
          const q = put[b.korak];
          if (!q) return;
          if (b.korak === 0 && Math.abs(this.lok(b).x - q.x) > 0.2) return void this.idi(b, q.x, 7.5);
          if (this.idi(b, q.x, q.z, true)) b.korak += 1;
        });
        break;
      case 'odmor': {
        const iz = P.izlazSobe(soba);
        slob.forEach((b) => {
          if (!b.probao && !s.ok && !s.b[b.id]) {
            if (this.idi(b, m.provjera.x, m.provjera.z)) this.laj(b);
          } else this.idi(b, iz.x + (psi.indexOf(b) % 3) - 1, iz.z);
        });
        break;
      }
      case 'cuvar': {
        const e = s.e;
        if (!e) slob.forEach((b) => this.idi(b, psi.indexOf(b) * 1.5 - 3, 4));
        else if (e.v === 'lopovi') this.goni(slob, e.l, P.HRPA_BOS);
        else if (e.v === 'stit') {
          const jos = e.a.filter((q) => q.h < 1);
          slob.forEach((b) => { const q = jos[psi.indexOf(b) % Math.max(1, jos.length)]; if (q) this.idi(b, q.x, q.z); });
        }
        else if (e.v === 'krug') slob.forEach((b) => this.idi(b, e.x, e.z));
        else if (e.v === 'rasprsi') slob.forEach((b) => e.m[b.id] && this.idi(b, e.m[b.id].x, e.m[b.id].z));
        else if (e.v === 'zvona') {
          const tu = slob.map((b) => { const q = m.zvona[e.a[psi.indexOf(b)]]; return this.idi(b, q.x, q.z + 1); });
          if (tu.every(Boolean)) psi.forEach((b) => this.laj(b));
        }
        break;
      }
      default:
    }
  }

  // igraj do kraja ili do vremena (u sekundama igre)
  igraj(maxSek = 1500) {
    const kraj = this.now + maxSek * 1000;
    let soba = -1;
    while (this.now < kraj && !this.sim.kraj) {
      if (this.sim.i !== soba) {
        soba = this.sim.i;
        for (const b of this.psi) Object.assign(b, { korak: null, vidio: false, trci: false, probao: false });
        this.poSobi.push({ i: soba, tip: this.L.sobe[soba].tip, od: this.now });
      }
      this.misli();
      this.tik();
    }
    return !!this.sim.kraj;
  }
}

// Igrači (stara pamet botova gore) zajedno s unajmljenim pomoćnicima (prava pamet iz igre).
// zadnji: igrači uzimaju zadnje uloge umjesto prvih, da se isprobaju obje strane svake zagonetke.
export class Mjesovita extends Ekipica {
  constructor(opts, ljudi, botova, zadnji = false) {
    super(opts, ljudi + botova);
    const botDa = (i) => (zadnji ? i < botova : i >= ljudi);
    this.psi.forEach((p, i) => Object.assign(p, botDa(i) ? { bot: 'grom' } : {}));
    this.ljudi = this.psi.filter((p) => !p.bot);
    this.botovi = this.psi.filter((p) => p.bot);
    this.um = new UmPomocnika(this.L);
  }

  laj(b, svakih) {
    if (!b.bot) super.laj(b, svakih);
  }

  misli() {
    const prije = this.botovi.map((b) => ({ ...b }));
    this.prije = new Map(this.ljudi.map((b) => [b.id, { x: b.x, y: b.y, z: b.z }]));
    super.misli();
    this.covjekNaMostu();
    this.covjekZvoni();
    this.botovi.forEach((b, i) => Object.assign(b, { x: prije[i].x, y: prije[i].y, z: prije[i].z, ry: prije[i].ry, anim: prije[i].anim, vani: false }));
    for (const b of this.um.korak(this.sim, this.botovi, this.ljudi, DT, this.now)) this.sim.laj(b);
  }

  // Zalaje kad je uz svako zvono netko, bez obzira tko je koje uzeo.
  covjekZvoni() {
    const { sim } = this;
    const { tip, m } = this.L.sobe[sim.i];
    const a = tip === 'zvona' ? m.krugovi[sim.s.k] : tip === 'cuvar' && sim.s.e?.v === 'zvona' ? sim.s.e.a : null;
    if (a?.slice(0, this.psi.length).every((i) => this.psi.some((p) => { const q = this.lok(p); return Math.hypot(q.x - m.zvona[i].x, q.z - m.zvona[i].z) < 2; }))) for (const b of this.ljudi) this.laj(b);
  }

  // Tko je prešao, stane na slobodnu ploču; tko nije, prijeđe kad drugi drže most.
  covjekNaMostu() {
    const { sim } = this;
    const soba = this.L.sobe[sim.i];
    if (soba.tip !== 'most' && soba.tip !== 'straza') return;
    const x = soba.tip === 'most' ? soba.m.most.x : 0;
    const k = this.psi.length >= 4 ? 2 : 1;
    const na = (p, m) => { const q = this.lok(p); return Math.abs(q.x - m.x) < 1.15 && Math.abs(q.z - m.z) < 1.15; };
    for (const b of this.ljudi) {
      if (b.vani) continue;
      const sad = { x: b.x, y: b.y, z: b.z };
      Object.assign(b, this.prije.get(b.id));
      const q = this.lok(b);
      const drugi = this.psi.filter((p) => p !== b);
      if (q.z < -7.4) {
        const pl = soba.m.daleko.slice(0, k).find((m) => !drugi.some((p) => na(p, m) && (!na(b, m) || this.psi.indexOf(p) < this.psi.indexOf(b)))); // dvoje na istoj ploči: drugi se makne

        if (pl) this.idi(b, pl.x, pl.z);
      } else if (q.z < 5.6 || (sim.s.o && soba.m.blizu.slice(0, k).every((m) => drugi.some((p) => na(p, m))))) {
        if (q.z > 5.6 && Math.abs(q.x - x) > 0.1) this.idi(b, x, 6.4);
        else this.idi(b, x, -7.5);
      } else Object.assign(b, sad);
    }
  }
}
