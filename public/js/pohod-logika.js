// Pohodi čopora: nasumične tamnice i co-op svijetovi koje mogu prijeći samo dva ili više pasa zajedno.
// Čista logika bez Three.js-a i bez DOM-a. Ista datoteka radi na dva mjesta:
//   - kod domaćina (hostcore → pohod-ekipe.js): PohodSim vodi zagonetke i jedini odlučuje što je riješeno,
//   - kod igrača (pohod.js, pohod-svijet.js): iz istog sjemena složi isti raspored i nacrta ga.
// Raspored = niz soba na mreži (skreće lijevo-desno), svaka soba ima jednu zajedničku zagonetku,
// a zadnja je soba s čuvarom kojeg treba razveseliti. Nema borbe.
//
// Lokalne koordinate sobe: ulaz je na +z, „naprijed” je -z. globalno()/lokalno() okreću sobu.
import { LEVELS } from './content.js';
import { klaseEkipe, sKlasama, KLASE } from './klase.js';
import { DUBOKE, PROVJERE, provjera } from './dungeoni.js';
import { ATTR_IDS } from './fx.js';

export const NAJMANJE = 2;
export const NAJVISE = 6;
export const KORAK = 38; // razmak središta susjednih soba
export const HODNIK = 5; // širina hodnika / mosta između soba
export const JAMA_Y = -30; // „tlo” ondje gdje ga nema
export const IZAZOV_MAX = 15;

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot;

export function slucajni(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const biraj = (r, a) => a[Math.floor(r() * a.length)];
export function promijesaj(a, r) {
  const o = a.slice();
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
}

// ------------------------------------------------------------------ vrste pohoda
// 'tamnica' se slaže nasumično (i tema i sobe). Svijetovi imaju svoju temu i svoj redoslijed,
// ali su raspored, položaji i pravila svejedno svaki put drukčiji.
export const VRSTE = {
  tamnica: { id: 'tamnica', ime: 'Promjenjive tamnice', icon: '🌀', opis: 'Svaki ulazak složi novu tamnicu: druge sobe, drugi put, drugi čuvar.', minuta: '6–12 min' },
  oblaci: { id: 'oblaci', ime: 'Oblačni otoci', icon: '☁️', opis: 'Otoci na nebu iznad Slavonije. Mostovi postoje samo dok ih netko drži.', minuta: '10–14 min', tema: 'oblaci',
    red: ['ploce', 'most', 'lanac', 'zvona', 'staza', 'teret'] },
  vrt: { id: 'vrt', ime: 'Divovski vrt', icon: '🥕', opis: 'Psi mali kao mravi, mrkve velike kao tornjevi. Sve se gura, traži i pleše zajedno.', minuta: '10–14 min', tema: 'vrt',
    red: ['teret', 'oko', 'straza', 'ples', 'most', 'lanac'] },
  // tri dijela s odmorištima i bos na kraju; ide i jedan pas (min po mjestu je u dungeoni.js)
  duboka: { id: 'duboka', ime: 'Duboke tamnice', icon: '🕯️', opis: 'Dug put u tri dijela: otimači, zagonetke, škrinje i bos s relikvijom. Možeš i {sam|sama}.', minuta: '20–30 min', duboka: true },
};
/** Najmanje pasa za tu vrstu (duboke tamnice: ovisi o mjestu). */
export const najmanjePasa = (vrsta, mjesto) => (vrsta === 'duboka' ? DUBOKE[mjesto]?.min || 1 : NAJMANJE);
export const TEME_TAMNICA = ['opeka', 'kristal', 'led', 'korijen', 'mramor'];
export const TEME = {
  opeka: { ime: 'Zaboravljeni prolazi Tvrđave', icon: '🧱', cuvar: 'Kapetan Cigla' },
  kristal: { ime: 'Kristalna jama', icon: '💎', cuvar: 'Kristalni Srko' },
  led: { ime: 'Ledeno srce Papuka', icon: '🧊', cuvar: 'Ledena Bura' },
  korijen: { ime: 'Korijenje starog hrasta', icon: '🌳', cuvar: 'Hrast Hrastko' },
  mramor: { ime: 'Potonula Marsonija', icon: '🏛️', cuvar: 'Cezar Mramorko' },
  oblaci: { ime: 'Oblačni otoci', icon: '☁️', cuvar: 'Oluja Grmelj' },
  vrt: { ime: 'Divovski vrt', icon: '🥕', cuvar: 'Grga Gomolj' },
};

// Mijene: posebna pravila koja se nasumično dodaju na težim izazovima
export const MIJENE = {
  magla: { ime: 'Magla', icon: '🌫️', opis: 'Vidi se samo nekoliko koraka naprijed.' },
  tama: { ime: 'Tama', icon: '🌑', opis: 'Mrak. Držite se svjetla jedni drugih.' },
  zurba: { ime: 'Žurba', icon: '⏩', opis: 'Za sve imate petinu manje vremena.' },
  krhko: { ime: 'Krhka sreća', icon: '💔', opis: 'Kod čuvara imate jedno srce manje.' },
  dvostruko: { ime: 'Još jednom!', icon: '🔁', opis: 'Zagonetke u krugovima imaju krug više.' },
  mjesecina: { ime: 'Mjesečina', icon: '🌙', opis: 'Sve je lakše: skačete više i dulje.' },
  zlato: { ime: 'Zlatna žila', icon: '✨', opis: 'Nagrada je za četvrtinu veća.' },
};

/**
 * Težina 0..1 iz razine ekipe i izazova. Razina se mjeri prema najvećoj razini u igri (LEVELS),
 * pa promjena raspona razina ne traži nikakvu izmjenu ovdje.
 */
export function tezina(razina, izazov = 0, maxRazina = LEVELS.length) {
  const u = clamp((razina - 1) / Math.max(1, maxRazina - 1));
  return clamp(0.05 + 0.55 * Math.pow(u, 0.8) + 0.04 * clamp(izazov, 0, IZAZOV_MAX));
}

// razina ekipe: prosjek svih, da slabiji pas može s jačim i obrnuto
export function razinaEkipe(razine) {
  const l = razine.map((v) => Math.max(1, Number(v) || 1));
  return l.length ? Math.max(1, Math.round(l.reduce((a, b) => a + b, 0) / l.length)) : 1;
}

export function parametri({ razina = 1, izazov = 0, mijene = [] }) {
  const d = tezina(razina, izazov);
  const z = mijene.includes('zurba') ? 0.8 : 1;
  return {
    d,
    soba: 3 + Math.round(d * 3),
    krugovi: 1 + Math.round(d * 2) + (mijene.includes('dvostruko') ? 1 : 0),
    drzi: lerp(1.1, 2.4, d), // koliko dugo treba držati ploče i lanac
    prozor: lerp(3.4, 1.3, d) * z, // koliko su udaljena dva laveža „u isto vrijeme”
    popust: lerp(1.6, 0.6, d) * z, // koliko most ostane nakon što pas siđe s ploče
    ples: lerp(8, 4.2, d) * z,
    slijed: 3 + Math.round(d * 3),
    savjet: lerp(2.5, 7, d), // koliko često promatrač smije lavežom pokazati put
    klizi: d > 0.35 ? lerp(0.1, 0.55, d) : 0, // kamen polako klizi natrag
    valjci: lerp(2.6, 5.4, d),
    dogadjaja: 5 + Math.round(d * 4),
    krug: lerp(8, 4.6, d) * z,
    val: lerp(6.5, 10.5, d),
    srca: 5 - Math.round(d * 1.6) - (mijene.includes('krhko') ? 1 : 0),
  };
}

// ------------------------------------------------------------------ smjerovi: 0 = -z, 1 = +x, 2 = +z, 3 = -x
export const SMJER = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const okreni = (h, x, z) => (h === 0 ? [x, z] : h === 1 ? [-z, x] : h === 2 ? [-x, -z] : [z, -x]);
export const globalno = (soba, x, z) => {
  const [a, b] = okreni(soba.h, x, z);
  return { x: soba.cx + a, z: soba.cz + b };
};
export const lokalno = (soba, x, z) => {
  const [a, b] = okreni((4 - soba.h) % 4, x - soba.cx, z - soba.cz);
  return { x: a, z: b };
};
// rotation.y za Three.js grupu u kojoj se crta u lokalnim koordinatama sobe
export const zakret = (soba) => -soba.h * Math.PI / 2;

// ------------------------------------------------------------------ položaji u sobi
function mjesta(r, n, minD, [x1, z1, x2, z2], zauzeto = []) {
  for (let d = minD; d > 1; d *= 0.92) {
    const out = [];
    for (let t = 0; t < 400 && out.length < n; t++) {
      const p = { x: Math.round(lerp(x1, x2, r()) * 10) / 10, z: Math.round(lerp(z1, z2, r()) * 10) / 10 };
      if (out.every((o) => hyp(o.x - p.x, o.z - p.z) >= d) && zauzeto.every((o) => hyp(o.x - p.x, o.z - p.z) >= 2.6)) out.push(p);
    }
    if (out.length === n) return out;
  }
  throw new Error('nema mjesta u sobi');
}
const PROSTOR = [-9.5, -8.5, 9.5, 7.5];
const naploci = (p, m, r = 1.15) => p.y > -1 && p.y < 1.4 && Math.abs(p.x - m.x) < r && Math.abs(p.z - m.z) < r;
const SAM_POPUST = 8000; // sam pas mora sići s ploče i stići preko
const uKrugu = (p, m, r) => p.y > -1 && hyp(p.x - m.x, p.z - m.z) < r;

// Zagonetke. Svaka ima:
//   gen(r, P, s)  raspored iz sjemena (isti kod svih)          pocetak()  početno stanje
//   tik(c)        jedan korak kod domaćina; vraća true kad je riješeno
//   jama          pravokutnik bez poda [z1, z2] preko cijele sobe
// c = { dt, now, psi:[{id,x,z,y,trci,naprijed}], n, laj:[{id,x,z}], P, m (raspored), s (stanje), fx(dogadjaj), greska() }
export const ZAGONETKE = {
  ploce: {
    ime: 'Zajedno na ploče', icon: '🐾',
    uputa: (n) => `Svaki pas na svoju svijetleću ploču (${n}), pa ostanite dok se krug ne napuni.`,
    gen: (r, P) => ({ krugovi: Array.from({ length: P.krugovi }, () => mjesta(r, NAJVISE, 5, PROSTOR)) }),
    pocetak: () => ({ k: 0, h: 0, p: [] }),
    tik(c) {
      const { m, s, P } = c;
      const akt = m.krugovi[s.k].slice(0, c.n);
      s.p = akt.map((q) => (c.psi.some((d) => naploci(d, q)) ? 1 : 0));
      s.h = clamp(s.h + (s.p.every(Boolean) ? c.dt / P.drzi : -c.dt * 0.8));
      if (s.h < 1) return false;
      s.k += 1;
      s.h = 0;
      s.p = [];
      c.fx('krug');
      if (s.k < m.krugovi.length) return false;
      s.k = m.krugovi.length - 1;
      return true;
    },
  },

  zvona: {
    ime: 'Zvona u isti tren', icon: '🔔',
    uputa: (n) => `Svaki pas stane uz svoje zvono (${n}). Odbrojite i zalajte ([B]) u isti tren.`,
    gen: (r, P) => {
      const z = mjesta(r, NAJVISE, 5.5, PROSTOR);
      return { zvona: z, krugovi: Array.from({ length: P.krugovi }, () => promijesaj([0, 1, 2, 3, 4, 5], r)) };
    },
    pocetak: () => ({ k: 0, u: {} }),
    tik(c) {
      const { m, s, P } = c;
      const akt = m.krugovi[s.k].slice(0, c.n);
      for (const [i, u] of Object.entries(s.u)) if (c.now - u.t > P.prozor * 1000 || !akt.includes(+i)) delete s.u[i];
      for (const l of c.laj) {
        const i = akt.find((k) => hyp(m.zvona[k].x - l.x, m.zvona[k].z - l.z) < 3);
        if (i == null) continue;
        // jedan pas ne može pokriti dva zvona
        for (const [k, u] of Object.entries(s.u)) if (u.id === l.id) delete s.u[k];
        s.u[i] = { t: c.now, id: l.id };
        c.fx('zvono', { i });
      }
      if (!akt.every((i) => s.u[i])) return false;
      s.u = {};
      c.fx('krug');
      s.k += 1;
      if (s.k < m.krugovi.length) return false;
      s.k = m.krugovi.length - 1;
      return true;
    },
  },

  lanac: {
    ime: 'Lanac svjetla', icon: '🔗',
    sam: 'Stani točno između izvora i kristala, da svjetlo preko tebe skoči do kraja.',
    uputa: () => 'Stanite u niz između izvora i kristala. Svjetlo skače s psa na psa ako ste dovoljno blizu.',
    gen: (r, P) => {
      const lijevo = r() < 0.5 ? -1 : 1;
      const izvor = { x: lijevo * 10, z: Math.round(lerp(2, 7.5, r()) * 10) / 10 };
      const cilj = [{ x: -lijevo * 9.5, z: -8 }, { x: -lijevo * 10, z: 5.5 }, { x: lijevo * 5, z: -9.5 }, { x: -lijevo * 2.5, z: -9.5 }];
      return { izvor, ciljevi: [cilj[0], ...promijesaj(cilj.slice(1), r)].slice(0, Math.min(4, P.krugovi)) };
    },
    pocetak: () => ({ k: 0, h: 0, R: 0, ok: 0 }),
    tik(c) {
      const { m, s, P } = c;
      const kraj = m.ciljevi[s.k];
      // domet se računa iz broja pasa: jedan pas manje više ne dosegne
      // (s pomoćnikom u ekipi krugovi su malo veći, jer mu igrač ne može reći kamo točno da stane)
      s.R = Math.round((hyp(kraj.x - m.izvor.x, kraj.z - m.izvor.z) / (c.n + 1)) * (c.bota ? 1.32 : 1.16) * 100) / 100;
      s.ok = lanac(m.izvor, kraj, c.psi, s.R) ? 1 : 0;
      s.h = clamp(s.h + (s.ok ? c.dt / P.drzi : -c.dt * 0.7));
      if (s.h < 1) return false;
      s.h = 0;
      s.k += 1;
      c.fx('krug');
      if (s.k < m.ciljevi.length) return false;
      s.k = m.ciljevi.length - 1;
      return true;
    },
  },

  most: {
    ime: 'Most drži netko drugi', icon: '🌉',
    ravno: true, jama: [-5, 5],
    sam: 'Stani na ploču i most se pojavi. Kad siđeš, još malo stoji: trči preko!',
    uputa: (n) => (n >= 4 ? 'Dva psa na ploče, most se pojavi, ostali prelaze. S druge strane držite most za njih.' : 'Jedan pas stoji na ploči i drži most, drugi prelazi. S druge strane vratite uslugu.'),
    gen: (r) => {
      const s = r() < 0.5 ? -1 : 1;
      const x = Math.round(lerp(-2, 5, r()) * 10) / 10;
      return { most: { x: s * x, w: 3.4 }, blizu: [{ x: -s * 8, z: 8.5 }, { x: s * 9.5, z: 8.5 }], daleko: [{ x: -s * 8, z: -8.5 }, { x: s * 9.5, z: -8.5 }] };
    },
    pocetak: () => ({ o: 0, t: 0, p: [] }),
    tik(c) {
      const { m, s } = c;
      const k = c.n >= 4 ? 2 : 1;
      const drzi = (l) => l.slice(0, k).every((q) => c.psi.some((d) => naploci(d, q)));
      s.k = k;
      s.p = [...m.blizu, ...m.daleko].map((q) => (c.psi.some((d) => naploci(d, q)) ? 1 : 0));
      const da = drzi(m.blizu) || drzi(m.daleko);
      // Skakaču most stoji dulje i kad je sam
      if (da) s.t = c.now + (c.n === 1 ? SAM_POPUST + (c.P.popust - c.L.P.popust) * 1000 : c.P.popust * 1000);
      s.o = da || s.t > c.now ? 1 : 0;
      return sviPreko(c, -5.3);
    },
  },

  straza: {
    ime: 'Zavjesa i valjci', icon: '🛞',
    ravno: true,
    sam: 'Zavjesa nestane kad staneš na ploču i ostane otvorena još malo. Trči i pazi na valjke!',
    uputa: (n) => (n >= 4 ? 'Zavjesa nestane dok dva psa stoje na pločama. Pazite na valjke!' : 'Zavjesa nestane dok netko stoji na ploči. Drugi prolazi i pazi na valjke!'),
    gen: (r, P) => {
      const s = r() < 0.5 ? -1 : 1;
      const v = (z) => ({ z, v: Math.round(P.valjci * lerp(0.8, 1.15, r()) * 100) / 100, f: Math.round(r() * 1000) / 1000 });
      return { valjci: P.d > 0.55 ? [v(4.6), v(2.1), v(-2.1), v(-4.6)] : [v(3.2), v(-3.2)], blizu: [{ x: s * 8, z: 9 }, { x: -s * 8, z: 9 }], daleko: [{ x: -s * 8, z: -9 }, { x: s * 8, z: -9 }] };
    },
    pocetak: () => ({ o: 0, t: 0, p: [] }),
    tik(c) {
      return ZAGONETKE.most.tik(c); // isto pravilo držanja, samo što umjesto mosta nestaje zavjesa
    },
  },

  staza: {
    ime: 'Nevidljiva staza', icon: '👣',
    ravno: true, jama: [-6.5, 6.5],
    sam: 'S promatračnice se vidi siguran put. Zapamti ga, pa prijeđi istim pločicama.',
    uputa: () => 'Samo pas na promatračnici vidi siguran put. Neka vodi druge: lavežom ([B]) put nakratko zasvijetli svima.',
    gen: (r) => {
      const STUPACA = 7;
      const REDOVA = 5;
      let c = 1 + Math.floor(r() * (STUPACA - 2));
      const put = [[c, 0]];
      for (let red = 0; red < REDOVA; red++) {
        if (red > 0) put.push([c, red]);
        if (red === REDOVA - 1) break;
        const smjer = c <= 1 ? 1 : c >= STUPACA - 2 ? -1 : r() < 0.5 ? -1 : 1;
        const korak = Math.floor(r() * 3);
        for (let k = 0; k < korak; k++) {
          if (c + smjer < 0 || c + smjer >= STUPACA) break;
          c += smjer;
          put.push([c, red]);
        }
      }
      const s = r() < 0.5 ? -1 : 1;
      return { put, stupaca: STUPACA, redova: REDOVA, blizu: { x: s * 9.5, z: 9.3 }, daleko: { x: -s * 9.5, z: -9.3 } };
    },
    pocetak: () => ({ f: 0, v: 0, b: 0, c: 0 }),
    tik(c) {
      const { m, s, P } = c;
      const vidi = c.psi.filter((d) => naploci(d, m.blizu, 1.3));
      s.v = vidi.length ? 1 : 0;
      if (!s.f && c.now > s.c && c.laj.some((l) => vidi.some((d) => d.id === l.id))) {
        s.b = c.now + 1700 + (P.svijetli || 0) * 1000;
        s.c = c.now + P.savjet * 1000;
        c.fx('put');
      }
      // prvi pas s druge strane stane na ploču i put ostane svijetliti
      if (!s.f && c.psi.some((d) => naploci(d, m.daleko, 1.3))) {
        s.f = 1;
        c.fx('krug');
      }
      return sviPreko(c, -6.8);
    },
  },

  oko: {
    ime: 'Jedan vidi, drugi gazi', icon: '👁️',
    sam: 'S promatračnice vidiš redoslijed sličica. Zapamti ga, pa stani na ploče tim redom.',
    uputa: () => 'Pas na promatračnici vidi redoslijed sličica. Javi ga ekipi (chat, glas ili lavež), a drugi stanu na ploče tim redom.',
    gen: (r, P) => {
      const s = r() < 0.5 ? -1 : 1;
      const slike = promijesaj(['🦴', '⭐', '🐾', '🌙', '🔔', '🍖', '🌸', '🔥', '💧'], r);
      const ploce = slike.map((ikona, i) => ({ ikona, x: (i % 3) * 3.6 - 3.6, z: Math.floor(i / 3) * 3.6 - 6.4 }));
      const krugova = P.d > 0.5 ? 2 : 1;
      const slijed = Array.from({ length: krugova }, () => promijesaj(ploce.map((_, i) => i), r).slice(0, P.slijed));
      // novi krug ne počinje pločom na kojoj pas već stoji
      if (krugova > 1 && slijed[1][0] === slijed[0].at(-1)) slijed[1].reverse();
      return { ploce, oko: { x: s * 9, z: 8 }, slijed };
    },
    pocetak: () => ({ k: 0, n: 0, v: 0, b: 0, c: 0, g: {} }),
    tik(c) {
      const { m, s, P } = c;
      const slijed = m.slijed[s.k];
      const vidi = c.psi.filter((d) => naploci(d, m.oko, 1.3));
      s.v = vidi.length ? 1 : 0;
      if (s.v) s.vd = 1;
      const zna = s.v || (c.n === 1 && s.vd); // sam pas smije zapamtiti redoslijed
      if (c.now > s.c && c.laj.some((l) => vidi.some((d) => d.id === l.id))) {
        s.b = c.now + 1500 + (P.svijetli || 0) * 1000;
        s.c = c.now + P.savjet * 1000;
      }
      for (const d of c.psi) {
        const i = m.ploce.findIndex((q) => naploci(d, q, 1.15));
        const g = s.g[d.id];
        if (i < 0) {
          delete s.g[d.id];
          continue;
        }
        if (!g || g.i !== i || (d.trci && !g.ok)) s.g[d.id] = { i, t: c.now, ok: 0 };
        else if (!g.ok && c.now - g.t > 250) {
          // tek kad pas stvarno stane: prolazak preko susjedne ploče se ne broji
          g.ok = 1;
          if (slijed.slice(0, s.n).includes(i)) continue;
          if (slijed[s.n] === i && zna) {
            s.n += 1;
            c.fx('tocno', { i });
          } else if (slijed[s.n] !== i) {
            if (s.n && !c.greska()) s.n = 0;
            for (const o of Object.values(s.g)) if (o !== g) o.ok = 0; // tko već stoji na prvoj ploči, ne mora silaziti
            c.fx('krivo', { i });
          } else g.ok = 0; // pravo mjesto, ali nitko ne gleda s promatračnice
        }
      }
      for (const id of Object.keys(s.g)) if (!c.psi.some((d) => d.id === id)) delete s.g[id];
      if (s.n < slijed.length) return false;
      s.n = 0;
      s.k += 1;
      s.vd = 0;
      c.fx('krug');
      if (s.k < m.slijed.length) return false;
      s.k = m.slijed.length - 1;
      s.n = m.slijed[s.k].length;
      return true;
    },
  },

  teret: {
    ime: 'Guramo svi', icon: '🪨',
    ravno: true,
    sam: 'Stani iza kamena i guraj ga do rupe.',
    uputa: (n) => `Kamen je pretežak za jednog. ${n >= 3 ? 'Tri psa' : 'Dva psa'} stanu iza njega i guraju zajedno do rupe.`,
    gen: (r) => ({ x: Math.round(lerp(-4, 4, r()) * 10) / 10, od: 5.5, do: -8.5, pola: 1.5 }),
    pocetak: () => ({ z: 5.5, g: 0, t: 2 }),
    tik(c) {
      const { m, s, P } = c;
      s.t = Math.min(3, c.n);
      const iza = c.psi.filter((d) => d.y < 1 && Math.abs(d.x - m.x) < m.pola + 0.9 && d.z > s.z + m.pola - 0.1 && d.z < s.z + m.pola + 1.7 && d.trci && d.naprijed > 0.35);
      s.g = iza.reduce((a, d) => a + ([d.kl, d.kl2].includes('cuvar') ? 2 : 1), 0); // Čuvar gura za dvoje
      if (s.g >= s.t && c.psi.length >= c.min) s.z = Math.max(m.do, s.z - 1.9 * c.dt);
      else if (P.klizi && s.z < m.od && !iza.length) s.z = Math.min(m.od, s.z + P.klizi * c.dt);
      return s.z <= m.do + 0.01;
    },
  },

  ples: {
    ime: 'Ples šapa', icon: '💃',
    sam: 'Kad ploča zasvijetli, stani na nju prije nego što istekne vrijeme.',
    uputa: () => 'Svaki pas ima svoju boju. Kad zasvijetli, stani na ploču svoje boje prije nego što istekne vrijeme.',
    gen: (r) => ({ ploce: mjesta(r, 10, 4.2, PROSTOR) }),
    pocetak: () => ({ k: 0, od: 0, do: 0, m: null, R: 0 }),
    tik(c) {
      const { m, s, P } = c;
      s.R = P.krugovi + 1;
      const novi = (kasni) => {
        const slobodne = promijesaj(m.ploce.map((_, i) => i), Math.random);
        s.m = {};
        for (const d of c.psi) {
          const j = slobodne.findIndex((i) => !naploci(d, m.ploce[i], 1.6));
          s.m[d.id] = slobodne.splice(j < 0 ? 0 : j, 1)[0];
        }
        s.od = c.now + kasni;
        s.do = s.od + P.ples * 1000;
        s.h = 0;
      };
      if (c.psi.length < c.min) {
        s.m = null;
        return false;
      }
      if (!s.m || c.psi.some((d) => s.m[d.id] == null)) {
        novi(1200);
        return false;
      }
      if (c.now < s.od) return false;
      const svi = c.psi.every((d) => naploci(d, m.ploce[s.m[d.id]], 1.2));
      s.h = svi ? (s.h || 0) + c.dt : 0;
      if (s.h > 0.35) {
        s.k += 1;
        c.fx('krug');
        if (s.k >= s.R) {
          s.m = null;
          return true;
        }
        novi(900);
      } else if (c.now > s.do) {
        c.greska();
        c.fx('krivo');
        novi(1600);
      }
      return false;
    },
  },

  // ---------------------------------------------------------------- samo u dubokim tamnicama (dub)
  // Otimači: lisice, kune i svrake dolaze s ruba po kosti. Lavež ih otjera, nitko nikoga ne ozlijedi.
  otimaci: {
    ime: 'Otimači!', icon: '🦊', dub: true,
    uputa: () => 'Otimači idu po hrpu kostiju! Priđi im i zalaj ([B]) da pobjegnu. Neki su tvrdoglavi i treba im dvaput.',
    gen: (r) => ({ hrpa: { x: 0, z: -1 }, f: Math.round(r() * 628) / 100 }),
    pocetak: () => ({ v: 0, V: 0, l: [], k: 5, K: 5, t: 0 }),
    tik(c) {
      const { m, s, P } = c;
      s.V = 2 + Math.round(P.d * 2);
      if (!s.t) s.t = c.now + 3000; // da ekipa stigne pogledati
      const bilo = s.l.length;
      const ukrali = otimaci(s.l, c, m.hrpa);
      s.k -= ukrali;
      s.u = (s.u || 0) + ukrali;
      if (s.k <= 0) {
        c.greska();
        c.fx('krivo');
        s.k = s.K;
        s.l = [];
        s.t = c.now + 3500;
        return false;
      }
      if (s.l.length || c.now < s.t) return false;
      if (bilo) {
        s.t = c.now + 2200;
        if (s.u * 2 > s.br) { // odnijeli su više nego što je otjerano: isti val ispočetka
          c.greska();
          c.fx('krivo');
          return false;
        }
        s.v += 1;
        c.fx('krug');
        return s.v >= s.V;
      }
      s.l = noviOtimaci(c, m.hrpa, 1 + c.n + Math.round(P.d * 1.5) + (s.v ? 1 : 0));
      s.br = s.l.length;
      s.u = 0;
      return false;
    },
  },

  pamti: {
    ime: 'Pjesma kamenja', icon: '🎶', dub: true,
    uputa: () => 'Gledaj kojim redom kamenje zasvijetli, pa stani na njega istim redom. Pjesma se sama ponovi ako dugo čekate.',
    gen: (r, P) => {
      const kamenje = Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + 0.52;
        return { x: Math.round(Math.sin(a) * 65) / 10, z: Math.round((Math.cos(a) * 6.5 - 0.5) * 10) / 10 };
      });
      return { kamenje, slijed: Array.from({ length: P.krugovi }, () => promijesaj([0, 1, 2, 3, 4, 5], r)), dulj: Array.from({ length: P.krugovi }, (_, k) => Math.max(2, P.slijed - (P.krugovi - 1 - k))) };
    },
    pocetak: () => ({ k: 0, n: 0, od: 0, g: {} }),
    tik(c) {
      const { m, s } = c;
      const slijed = m.slijed[s.k].slice(0, m.dulj[s.k]);
      if (!s.od) s.od = c.now + 1500;
      const kraj = s.od + slijed.length * NOTA_MS;
      stani(c, m.kamenje, (i) => {
        if (c.now < kraj) return false;
        s.t = c.now;
        if (slijed[s.n] === i) {
          s.n += 1;
          c.fx('zvono', { i });
        } else if (!slijed.slice(0, s.n).includes(i)) {
          if (!c.greska()) s.n = 0;
          s.od = c.now + 1200;
          c.fx('krivo', { i });
        }
        return true;
      });
      if (c.now - Math.max(kraj, s.t || 0) > 12000) s.od = c.now + 400; // ponovi pjesmu
      if (s.n < slijed.length) return false;
      s.k += 1;
      s.n = 0;
      s.od = c.now + 1800;
      c.fx('krug');
      if (s.k < m.slijed.length) return false;
      s.k = m.slijed.length - 1;
      s.n = m.dulj[s.k];
      return true;
    },
  },

  svjetiljke: {
    ime: 'Pet svjetiljki', icon: '🏮', dub: true,
    sam: 'Upali svih pet. Svaka ploča promijeni svoju svjetiljku i dvije susjedne. Zapneš li, zalaj ([B]): zasvijetli prava ploča.',
    uputa: () => 'Upalite svih pet. Svaka ploča promijeni svoju svjetiljku i dvije susjedne. Zapnete li, zalajte ([B]): zasvijetli prava ploča.',
    gen: (r) => {
      const lampe = Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return { x: Math.round(Math.sin(a) * 65) / 10, z: Math.round((-Math.cos(a) * 6.5) * 10) / 10 };
      });
      let poc = [1, 1, 1, 1, 1];
      for (const i of promijesaj([0, 1, 2, 3, 4], r).slice(0, 2 + Math.floor(r() * 2))) poc = okreniLampu(poc, i);
      return { lampe, poc };
    },
    pocetak: () => ({ l: null, g: {}, b: 0, i: -1 }),
    tik(c) {
      const { m, s } = c;
      if (!s.l) s.l = m.poc.slice();
      stani(c, m.lampe, (i) => {
        s.l = okreniLampu(s.l, i);
        s.b = 0;
        c.fx('zvono', { i });
        return true;
      });
      if (c.laj.length && s.b < c.now) {
        s.b = c.now + 3500 + (c.P.svijetli || 0) * 1000;
        s.i = rijesiLampe(s.l)[0] ?? -1;
      }
      return s.l.every(Boolean);
    },
  },

  kljucevi: {
    ime: 'Zakopani ključevi', icon: '🗝️', dub: true,
    uputa: () => 'Ključevi su zakopani. Prati toplo i hladno, a kad je vruće, stani mirno i kopaj.',
    gen: (r, P) => ({ kljucevi: mjesta(r, 2 + Math.round(P.d * 2), 6, PROSTOR) }),
    pocetak: () => ({ n: [], h: {} }),
    tik(c) {
      const { m, s } = c;
      m.kljucevi.forEach((q, i) => {
        if (s.n.includes(i)) return;
        const tu = c.psi.filter((d) => !d.trci && uKrugu(d, q, 1.6));
        const br = tu.some((d) => [d.kl, d.kl2].includes('tragac')) ? 2 : 1;
        const h = tu.length ? (s.h[i] || 0) + (c.dt * br) / 1.6 : Math.max(0, (s.h[i] || 0) - c.dt * 0.5);
        if (h >= 1) {
          s.n.push(i);
          delete s.h[i];
          c.fx('krug');
        } else if (h > 0) s.h[i] = Math.round(h * 100) / 100;
        else delete s.h[i];
      });
      return s.n.length >= m.kljucevi.length;
    },
  },

  skokovi: {
    ime: 'Kamen do kamena', icon: '🪨', dub: true, ravno: true, jama: [-6.5, 6.5],
    uputa: () => 'Preskoči ([Skok]) s kamena na kamen do druge strane. Padneš li, probaj ponovno.',
    gen: (r) => {
      let x = Math.round(lerp(-4, 4, r()) * 10) / 10;
      const kam = [4.6, 1.55, -1.55, -4.6].map((z, i) => {
        if (i) x = Math.round(clamp(x + (r() < 0.5 ? -1 : 1) * lerp(0.6, 1.7, r()), -7, 7) * 10) / 10;
        return { x, z };
      });
      return { kam };
    },
    pocetak: () => ({}),
    tik: (c) => sviPreko(c, -6.9),
  },

  // Odmorište: vatra, škrinja (svaki pas svoju) i jedna provjera vještine za dodatnu škrinju.
  odmor: {
    ime: 'Odmorište', icon: '🔥', dub: true, odmor: true,
    sam: 'Predahni uz vatru. Put je spremljen. Kad želiš dalje, stani uz izlaz.',
    uputa: () => 'Predahnite uz vatru. Put je spremljen. Za dalje svi stanite uz izlaz.',
    gen: (r) => {
      const attr = biraj(r, ATTR_IDS);
      const s = r() < 0.5 ? -1 : 1;
      return { attr, var: Math.floor(r() * PROVJERE[attr].length), vatra: { x: 0, z: 1 }, skrinja: { x: s * 7.5, z: 1 }, provjera: { x: -s * 7, z: -1 }, dodatna: { x: -s * 10.3, z: -4 } };
    },
    pocetak: () => ({ b: {}, ok: 0, h: 0 }),
    tik(c) {
      const { m, s } = c;
      for (const l of c.laj) {
        if (s.ok || s.b[l.id] || !uKrugu(l, m.provjera, 2)) continue;
        s.b[l.id] = provjera(l, m.attr, { razina: c.L.razina, izazov: c.L.izazov, pomoc: c.psi.length - 1 });
        if (s.b[l.id].ok) s.ok = 1;
        c.fx('kocka', { id: l.id, ...s.b[l.id] });
      }
      const ljudi = c.psi.filter((d) => !d.bot);
      const svi = ljudi.length > 0 && ljudi.every((d) => uKrugu(d, c.izlaz, 3));
      s.h = svi ? clamp(s.h + c.dt / 1.6) : 0;
      return s.h >= 1;
    },
  },

  // Čuvar: velik tužan pas od kamena, leda, korijenja… Nitko se godinama nije igrao s njim.
  // Zajedničke igre pune mjerač radosti; greška košta srce, a bez srca se radost prepolovi.
  cuvar: {
    ime: 'Čuvar', icon: '💛',
    uputa: () => 'Razveselite čuvara! Pratite znakove na podu i igrajte zajedno dok mu radost ne bude puna.',
    gen: () => ({
      cuvar: { x: 0, z: -10 },
      zvona: Array.from({ length: NAJVISE }, (_, i) => {
        const a = (i / NAJVISE) * Math.PI * 2 + 0.5;
        return { x: Math.round(Math.sin(a) * 88) / 10, z: Math.round((Math.cos(a) * 7 + 1.5) * 10) / 10 };
      }),
    }),
    pocetak: (P) => ({ f: 0, m: 0, h: P.srca, H: P.srca, t: 0, e: null, u: {}, r: 0 }),
    tik(c) {
      const { m, s, P } = c;
      if (s.f === 0) {
        // svi u dvoranu, pa kratko predstavljanje
        if (c.psi.length >= c.min && c.psi.every((d) => d.z < 11)) {
          s.f = 1;
          s.t = c.now + 4200;
          c.fx('budi');
        }
        return false;
      }
      if (c.psi.length < c.min) {
        s.e = null;
        s.t = c.now + 2500;
        return false;
      }
      const kraj = (ok, udio = 1) => {
        if (ok) {
          s.m = Math.min(100, s.m + Math.ceil((100 / P.dogadjaja) * udio * (P.radost || 1)));
          c.fx('veseo');
        } else {
          if (!c.greska()) s.h -= 1; // Mudrac: prva pogreška ne odnosi ni srce
          c.fx('tuzan');
          if (s.h <= 0) {
            s.h = s.H;
            s.m = Math.floor(s.m * (P.pad || 0.5));
            c.fx('iznova');
          }
        }
        s.e = null;
        s.u = {};
        s.t = c.now + lerp(2000, 1100, P.d);
      };
      const e = s.e;
      if (!e) {
        if (s.m >= 100) return true;
        if (c.now < s.t) return false;
        if (!s.v?.length) s.v = promijesaj(['krug', 'rasprsi', 'zvona', 'val', 'kamenje', ...(P.duboka ? ['stit', 'lopovi'] : [])], Math.random);
        s.e = this.novi(s.v.pop(), c);
        return false;
      }
      if (e.v === 'krug') {
        const unutra = c.psi.filter((d) => uKrugu(d, e, e.r)).length;
        e.n = unutra;
        e.h = unutra >= c.psi.length ? (e.h || 0) + c.dt : 0;
        if (e.h > 0.8) kraj(true);
        else if (c.now > e.do) kraj(false);
      } else if (e.v === 'rasprsi') {
        const svi = c.psi.every((d) => !e.m[d.id] || uKrugu(d, e.m[d.id], 1.7));
        e.h = svi ? (e.h || 0) + c.dt : 0;
        if (e.h > 0.6) kraj(true);
        else if (c.now > e.do) kraj(false);
      } else if (e.v === 'zvona') {
        for (const [i, u] of Object.entries(s.u)) if (c.now - u.t > P.prozor * 1000) delete s.u[i];
        for (const l of c.laj) {
          const i = e.a.find((k) => hyp(m.zvona[k].x - l.x, m.zvona[k].z - l.z) < 3);
          if (i == null) continue;
          for (const [k, u] of Object.entries(s.u)) if (u.id === l.id) delete s.u[k];
          s.u[i] = { t: c.now, id: l.id };
          c.fx('zvono', { i });
        }
        const treba = e.a.slice(0, c.n);
        if (treba.every((i) => s.u[i])) kraj(true);
        else if (c.now > e.do) kraj(false);
      } else if (e.v === 'stit') {
        // svaki kristal štita razbija pas koji stoji uz njega; tko ima pravu klasu, dvaput brže
        for (const q of e.a) {
          if (q.h >= 1) continue;
          const uz = c.psi.filter((d) => uKrugu(d, q, 1.9));
          const br = uz.reduce((a, d) => Math.max(a, [d.kl, d.kl2].includes(q.kl) ? 2 : 1), 0);
          q.h = uz.length ? Math.min(1, q.h + (c.dt * br) / 1.4) : Math.max(0, q.h - c.dt * 0.2);
          if (q.h >= 1) c.fx('tocno', {});
        }
        if (e.a.every((q) => q.h >= 1)) kraj(true);
        else if (c.now > e.do) kraj(false);
      } else if (e.v === 'lopovi') {
        e.k -= otimaci(e.l, c, HRPA_BOS);
        if (e.k <= 0) kraj(false);
        else if (!e.l.length) kraj(true);
      } else if (c.now > e.do) {
        // val i kamenje: tko je pogođen javlja njegov uređaj (udarac u e.hit)
        kraj(!e.hit);
      }
      return false;
    },
    novi(v, c) {
      const { m, P } = c;
      const now = c.now;
      const T = P.krug * 1000;
      if (v === 'krug') return { v, x: Math.round(lerp(-8, 8, Math.random())), z: Math.round(lerp(-4, 8, Math.random())), r: 2.6 + c.psi.length * 0.2, od: now, do: now + T };
      if (v === 'rasprsi') {
        const tocke = mjesta(Math.random, c.psi.length, 6, [-10, -4, 10, 9]);
        return { v, od: now, do: now + T, m: Object.fromEntries(c.psi.map((d, i) => [d.id, tocke[i]])) };
      }
      if (v === 'zvona') return { v, od: now, do: now + T * 1.6 + P.prozor * 1000, a: promijesaj(m.zvona.map((_, i) => i), Math.random).slice(0, Math.max(c.n, c.min)) };
      if (v === 'val') {
        const broj = 1 + Math.round(P.d * 2);
        return { v, od: now + 1500, br: broj, raz: 1500, br_v: P.val, do: now + 1500 + (broj - 1) * 1500 + (28 / P.val) * 1000 };
      }
      if (v === 'stit') {
        const br = Math.min(6, 2 + c.psi.length);
        const kl = promijesaj(Object.keys(KLASE), Math.random);
        return { v, od: now, do: now + T * (c.psi.length === 1 ? 2.2 : 1.6) + 3000, a: mjesta(Math.random, br, 6, [-10, -4, 10, 9]).map((q, i) => ({ ...q, h: 0, kl: kl[i] })) };
      }
      if (v === 'lopovi') return { v, od: now, do: now + 60000, k: 3, K: 3, l: noviOtimaci(c, HRPA_BOS, 2 + c.psi.length) };
      const komada = 5 + Math.round(P.d * 6);
      return { v: 'kamenje', od: now, do: now + 1600 + komada * 420 + 700, k: Array.from({ length: komada }, (_, i) => {
        // svaki drugi kamen cilja mjesto nekog psa, da nitko ne stoji na miru
        const d = i % 2 === 0 ? c.psi[i % c.psi.length] : null;
        return { x: Math.round((d ? d.x : lerp(-10, 10, Math.random())) * 10) / 10, z: Math.round((d ? d.z : lerp(-5, 10, Math.random())) * 10) / 10, t: 1600 + i * 420 };
      }) };
    },
  },
};
export const KAMEN_R = 1.7;

// ------------------------------------------------------------------ dijelovi soba u dubokim tamnicama
export const HRPA_BOS = { x: 0, z: 3 };
export const LAV_DOMET = 5; // dokle otimač čuje lavež
export const NOTA_MS = 800;
const OTIMACI_VRSTE = ['lisac', 'kuna', 'svraka'];

/** Gdje je otimač: ravna crta od ruba do hrpe. Ovisi samo o vremenu, pa svi vide isto. */
export function otimacPoz(l, hrpa, now) {
  const t = clamp((now - l.od) / l.T);
  return { x: lerp(l.x, hrpa.x, t), z: lerp(l.z, hrpa.z, t), t };
}
function noviOtimaci(c, hrpa, broj) {
  const n = Math.min(8, broj);
  const f = Math.random() * 6.28;
  return Array.from({ length: n }, (_, i) => {
    const a = f + (i / n) * 6.28 + (Math.random() - 0.5) * 0.5;
    const tvrd = c.P.d > 0.25 && i % 3 === 2;
    return { x: Math.round(clamp(hrpa.x + Math.sin(a) * 11, -11.5, 11.5) * 10) / 10, z: Math.round(clamp(hrpa.z + Math.cos(a) * 11, -10, 11) * 10) / 10,
      v: OTIMACI_VRSTE[Math.floor(Math.random() * 3)], h: tvrd ? 2 : 1, od: Math.round(c.now + 700 + i * (c.n === 1 ? 2600 : 900)), T: Math.round(lerp(13000, 8500, c.P.d)) };
  });
}
/** Pomakni otimače: lavež ih vraća ili otjera. Vrati koliko je kostiju upravo odneseno. */
function otimaci(l, c, hrpa) {
  let ukradeno = 0;
  for (let i = l.length - 1; i >= 0; i--) {
    const q = l[i];
    if (q.b) { // bježi: još malo se vidi
      if (c.now - q.b > 1100) l.splice(i, 1);
      continue;
    }
    if (c.now < q.od) continue;
    const p = otimacPoz(q, hrpa, c.now);
    for (const d of c.laj) {
      if (hyp(d.x - p.x, d.z - p.z) > LAV_DOMET || q.h <= 0) continue;
      q.h -= d.kl === 'cuvar' || d.kl2 === 'cuvar' ? 2 : 1;
      q.od = Math.min(c.now, q.od + 1800);
    }
    if (q.h <= 0) {
      const g = otimacPoz(q, hrpa, c.now);
      Object.assign(q, { b: Math.round(c.now), bx: Math.round(g.x * 10) / 10, bz: Math.round(g.z * 10) / 10 });
      c.fx('bjezi', { x: q.bx, z: q.bz });
    } else if (p.t >= 1) {
      l.splice(i, 1);
      ukradeno += 1;
      c.fx('ukrao');
    }
  }
  return ukradeno;
}
/** Pas je stvarno stao na jedno od mjesta: jednom po dolasku pozovi f(i). f vrati false ako se još ne broji. */
function stani(c, mj, f) {
  const g = c.s.g;
  for (const d of c.psi) {
    const i = mj.findIndex((q) => naploci(d, q, 1.2));
    if (i < 0) delete g[d.id];
    else if (!g[d.id] || g[d.id].i !== i || (d.trci && !g[d.id].ok)) g[d.id] = { i, t: c.now, ok: 0 };
    else if (!g[d.id].ok && c.now - g[d.id].t > 200 && f(i) !== false) g[d.id].ok = 1;
  }
  for (const id of Object.keys(g)) if (!c.psi.some((d) => d.id === id)) delete g[id];
}
export const okreniLampu = (l, i) => l.map((v, j) => (j === i || j === (i + 1) % 5 || j === (i + 4) % 5 ? 1 - v : v));
/** Koje ploče treba dodirnuti (najmanji broj njih). */
export function rijesiLampe(l) {
  let naj = null;
  for (let m = 0; m < 32; m++) {
    const p = [0, 1, 2, 3, 4].filter((i) => m & (1 << i));
    if (p.reduce(okreniLampu, l).every(Boolean) && (!naj || p.length < naj.length)) naj = p;
  }
  return naj || [];
}

/** Točka uz izlaz sobe (lokalno). */
export const izlazSobe = (soba) => ({ x: SMJER[soba.izlaz || 0][0] * (soba.s - 2.5), z: SMJER[soba.izlaz || 0][1] * (soba.s - 2.5) });

function sviPreko(c, z) {
  return c.psi.length >= c.min && c.psi.every((d) => d.z < z && d.y > -0.8);
}

/** Najkraći lanac od izvora do cilja preko pasa (svaki skok najviše R), ili null. */
export function lanac(izvor, cilj, psi, R) {
  const cv = [izvor, ...psi, cilj];
  const od = new Array(cv.length).fill(-1);
  const red = [0];
  od[0] = 0;
  while (red.length) {
    const i = red.shift();
    if (i === cv.length - 1) {
      const put = [];
      for (let k = i; k !== 0; k = od[k]) put.unshift(cv[k]);
      return [izvor, ...put];
    }
    for (let j = 1; j < cv.length; j++) {
      if (od[j] >= 0 || hyp(cv[i].x - cv[j].x, cv[i].z - cv[j].z) > R) continue;
      od[j] = i;
      red.push(j);
    }
  }
  return null;
}

// položaj valjka: ide od zida do zida i natrag (isti za sve jer ovisi samo o vremenu domaćina)
export function valjakX(v, now, sirina = 11.5) {
  const put = 4 * sirina;
  const s = ((((now / 1000) * v.v) / put + v.f) % 1) * put;
  return s < put / 2 ? s - sirina : put - s - sirina;
}
export const VALJAK_R = 0.85;

// središte pločice nevidljive staze (stupac, red); red 0 je uz bliži rub
export const KAMEN_POLA = 1.15; // pola širine kamena za skakanje
export const PLOCICA = 2.6;
export const plocicaNa = (c, red) => ({ x: (c - 3) * PLOCICA, z: 6.5 - PLOCICA / 2 - red * PLOCICA });
export function naStazi(m, x, z, rub = 0.35) {
  return m.put.some(([c, red]) => {
    const p = plocicaNa(c, red);
    return Math.abs(x - p.x) < PLOCICA / 2 + rub && Math.abs(z - p.z) < PLOCICA / 2 + rub;
  });
}

// ------------------------------------------------------------------ raspored pohoda
/**
 * Složi cijeli pohod iz sjemena. Isti ulaz → isti izlaz (domaćin i svi igrači).
 * Vraća { sobe, hodnici, bounds, P, tema, mijene, ... }.
 */
export function slozi({ seed, vrsta = 'tamnica', razina = 1, izazov = 0, mjesto = null }) {
  const V = VRSTE[vrsta] || VRSTE.tamnica;
  const r = slucajni(seed);
  const D = V.duboka ? DUBOKE[mjesto] || DUBOKE.tvrdava : null;
  const tema = D?.tema || V.tema || biraj(r, TEME_TAMNICA);
  const vani = tema === 'oblaci' || tema === 'vrt';
  const brojMijena = izazov >= 7 ? 3 : izazov >= 3 ? 2 : izazov >= 1 ? 1 : 0;
  let mijene = promijesaj(Object.keys(MIJENE), r).slice(0, brojMijena);
  if (mijene.includes('magla') && mijene.includes('tama')) mijene = mijene.filter((m) => m !== 'magla');
  if (vani) mijene = mijene.filter((m) => m !== 'tama');
  const P = parametri({ razina, izazov, mijene });

  // koje zagonetke i kojim redom
  let tipovi;
  if (D) {
    P.duboka = 1;
    P.dogadjaja += 2; // bos traži malo dulju igru od čuvara
    // otimači na početku i pri kraju, između njih sve različite sobe
    const vreca = promijesaj(DUBOKE_SOBE, r);
    const dijelovi = P.d > 0.55 ? [4, 5, 4] : [4, 4, 4];
    tipovi = dijelovi.flatMap((n, k) => {
      const d = vreca.splice(0, k === 1 ? n : n - 1);
      if (k !== 1) d.splice(1 + Math.floor(r() * (d.length - 0.01)), 0, 'otimaci');
      return k < 2 ? [...d, 'odmor'] : d;
    });
  } else if (V.red) tipovi = V.red.slice(0, Math.max(4, Math.min(V.red.length, P.soba + 1)));
  else {
    const vreca = promijesaj(Object.keys(ZAGONETKE).filter((t) => t !== 'cuvar' && !ZAGONETKE[t].dub), r);
    tipovi = vreca.slice(0, P.soba);
  }
  const red = ['start', ...tipovi, 'cuvar'];

  // put po mreži: ne križa se sam sa sobom
  const polja = slozPut(red, r);
  const sobe = red.map((tip, i) => {
    const f = polja[i];
    const s = tip === 'start' ? 10 : tip === 'cuvar' ? 16 : 13.5;
    const soba = { i, tip, h: f.h, izlaz: f.van, cx: f.x * KORAK, cz: f.z * KORAK, s, y: f.y };
    soba.m = ZAGONETKE[tip] ? ZAGONETKE[tip].gen(r, P, s) : {};
    return soba;
  });
  // hodnici: od ruba sobe do ruba sljedeće
  const hodnici = [];
  for (let i = 0; i + 1 < sobe.length; i++) {
    const a = sobe[i];
    const b = sobe[i + 1];
    const [dx, dz] = SMJER[b.h];
    const p = { x: a.cx + dx * a.s, z: a.cz + dz * a.s };
    const q = { x: b.cx - dx * b.s, z: b.cz - dz * b.s };
    hodnici.push({ i, h: b.h, a: p, b: q, y1: a.y, y2: b.y, duljina: hyp(q.x - p.x, q.z - p.z) });
  }
  // zlatne šape: skrivene u kutovima nekih soba
  const zlatne = [];
  for (const soba of promijesaj(sobe.slice(1, -1), r)) {
    if (soba.tip === 'odmor') continue;
    if (zlatne.length >= (D ? 5 : 3)) break;
    const p = slobodanKut(soba, r);
    if (p) zlatne.push({ soba: soba.i, ...p });
  }
  zlatne.sort((a, b) => a.soba - b.soba);
  const rub = 30;
  return {
    seed, vrsta: V.id, ...(D ? { mjesto: D.id } : {}), min: D ? D.min : NAJMANJE, tema, mijene, razina, izazov, P, vani, sobe, hodnici, zlatne,
    bounds: {
      minX: Math.min(...sobe.map((q) => q.cx)) - rub, maxX: Math.max(...sobe.map((q) => q.cx)) + rub,
      minZ: Math.min(...sobe.map((q) => q.cz)) - rub, maxZ: Math.max(...sobe.map((q) => q.cz)) + rub,
    },
    rok: Math.round((60 + tipovi.length * lerp(85, 65, P.d) + (D ? 200 : 130) + P.krugovi * 12 * tipovi.length * 0.5)) * 1000,
  };
}

const DUBOKE_SOBE = ['lanac', 'most', 'straza', 'staza', 'oko', 'teret', 'ples', 'pamti', 'svjetiljke', 'kljucevi', 'skokovi'];
/** Koji je to dio duboke tamnice (1–3) i koliko ih ima. */
export const dioTamnice = (L, i) => 1 + L.sobe.slice(0, i).filter((s) => s.tip === 'odmor').length;
/** Ime onoga tko čeka na kraju. */
export const imeCuvara = (L) => (L.mjesto ? DUBOKE[L.mjesto].boss : TEME[L.tema].cuvar);
export const imeTamnice = (L) => (L.mjesto ? DUBOKE[L.mjesto].ime : TEME[L.tema].ime);

function slozPut(red, r) {
  for (let pokusaj = 0; pokusaj < 2000; pokusaj++) {
    const out = [{ x: 0, z: 0, h: 0, y: 0 }];
    const zauzeto = new Set(['0,0']);
    let ok = true;
    for (let i = 1; i < red.length && ok; i++) {
      const a = out[i - 1];
      const ravno = i === 1 || ZAGONETKE[red[i - 1]]?.ravno;
      const smjerovi = ravno ? [a.h] : promijesaj([a.h, (a.h + 1) % 4, (a.h + 3) % 4], r);
      ok = false;
      for (const h of smjerovi) {
        const x = a.x + SMJER[h][0];
        const z = a.z + SMJER[h][1];
        if (zauzeto.has(`${x},${z}`) || Math.abs(x) > 9 || Math.abs(z) > 9) continue; // server pušta do 420 m
        zauzeto.add(`${x},${z}`);
        a.van = (h - a.h + 4) % 4;
        out.push({ x, z, h, y: Math.round(clamp(a.y + lerp(-1.5, 1.8, r()), 0, 6) * 10) / 10 });
        ok = true;
        break;
      }
    }
    if (ok) return out;
  }
  // ravna crta uvijek stane
  return red.map((_, i) => ({ x: 0, z: -i, h: 0, y: 0, van: 0 }));
}

/** Sve čvrste ili važne točke zagonetke u sobi (za razmak ukrasa, zlatnih šapa i testove). */
export function tockeSobe(soba) {
  const m = soba.m;
  const out = [];
  for (const k of ['zvona', 'ploce', 'ciljevi', 'blizu', 'daleko', 'kamenje', 'lampe', 'kljucevi']) if (m[k]) out.push(...[].concat(m[k]));
  for (const k of ['izvor', 'oko', 'cuvar', 'hrpa', 'vatra', 'skrinja', 'provjera', 'dodatna']) if (m[k]) out.push(m[k]);
  if (soba.tip === 'ploce') out.push(...m.krugovi.flat());
  if (soba.tip === 'teret') for (let z = m.do; z <= m.od + 3; z += 1.5) out.push({ x: m.x, z });
  return out;
}

function slobodanKut(soba, r) {
  const k = soba.s - 2.4;
  const t = tockeSobe(soba);
  const kut = promijesaj([[-k, k], [k, k], [-k, -k], [k, -k], [-k, 9], [k, 9], [-k, -9], [k, -9]], r);
  for (const [x, z] of kut) {
    const j = ZAGONETKE[soba.tip].jama;
    if (j && z > j[0] - 1 && z < j[1] + 1) continue;
    if (t.every((q) => hyp(q.x - x, q.z - z) > 2.7)) return { x, z };
  }
  return null;
}

/** Soba (ili null) u kojoj je točka svijeta. */
export function sobaNa(L, x, z) {
  for (const s of L.sobe) if (Math.abs(x - s.cx) <= s.s && Math.abs(z - s.cz) <= s.s) return s;
  return null;
}
export function hodnikNa(L, x, z) {
  for (const h of L.hodnici) {
    const pol = HODNIK / 2;
    if (h.h % 2 === 0) {
      if (Math.abs(x - h.a.x) <= pol && z >= Math.min(h.a.z, h.b.z) && z <= Math.max(h.a.z, h.b.z)) return h;
    } else if (Math.abs(z - h.a.z) <= pol && x >= Math.min(h.a.x, h.b.x) && x <= Math.max(h.a.x, h.b.x)) return h;
  }
  return null;
}

/**
 * Visina tla. st = { i, s }: soba u kojoj je ekipa i stanje njezine zagonetke.
 * Mostovi i staze u već riješenim sobama ostaju prohodni.
 */
export function tlo(L, st, x, z) {
  const soba = sobaNa(L, x, z);
  if (soba) {
    const j = ZAGONETKE[soba.tip]?.jama;
    if (j) {
      const p = lokalno(soba, x, z);
      if (p.z > j[0] && p.z < j[1]) {
        const rijeseno = st.i > soba.i;
        const s = st.i === soba.i ? st.s : null;
        if (soba.tip === 'most') return (rijeseno || s?.o) && Math.abs(p.x - soba.m.most.x) < soba.m.most.w / 2 ? soba.y : JAMA_Y;
        if (soba.tip === 'skokovi') return soba.m.kam.some((q) => Math.abs(p.x - q.x) < KAMEN_POLA && Math.abs(p.z - q.z) < KAMEN_POLA) ? soba.y : JAMA_Y;
        return naStazi(soba.m, p.x, p.z) ? soba.y : JAMA_Y;
      }
    }
    return soba.y;
  }
  const h = hodnikNa(L, x, z);
  if (h) {
    const t = clamp(hyp(x - h.a.x, z - h.a.z) / (h.duljina || 1));
    return h.h % 2 === 0 ? lerp(h.y1, h.y2, clamp(Math.abs(z - h.a.z) / (h.duljina || 1))) : lerp(h.y1, h.y2, t);
  }
  return JAMA_Y;
}

/** Gdje se pojavi pas koji uđe ili padne: na ulazu sobe u kojoj je ekipa. */
export function mjestoUlaska(L, i, mjesto = 0) {
  const soba = L.sobe[Math.min(i, L.sobe.length - 1)];
  const [x, z] = soba.i === 0 ? [(mjesto % 3 - 1) * 2, 4 + Math.floor(mjesto / 3) * 2] : [(mjesto % 3 - 1) * 1.6, soba.s - 1.3 - Math.floor(mjesto / 3) * 1.2];
  const p = globalno(soba, x, z);
  const [dx, dz] = SMJER[soba.h];
  return { x: p.x, z: p.z, y: soba.y, ry: Math.atan2(dx, dz) };
}

// ------------------------------------------------------------------ zvjezdice i nagrada
export function zvjezdice({ vrijeme, rok, greske, n }) {
  return 1 + (vrijeme <= rok ? 1 : 0) + (greske <= 3 + n ? 1 : 0);
}

/**
 * Nagrada jednog psa. Raste s razinom ekipe, izazovom, zvjezdicama i veličinom ekipe.
 * danas = koliko je pohoda taj pas već završio danas: nakon trećeg je nagrada manja.
 */
export function nagrada({ razina, izazov, zvj, n, zlatne = 0, mijene = [], danas = 0 }) {
  const k = (1 + 0.12 * izazov) * (0.8 + 0.2 * zvj) * (1 + 0.08 * (clamp(n, 2, NAJVISE) - 2)) * (1 + 0.08 * zlatne) * (mijene.includes('zlato') ? 1.25 : 1) * (danas < 3 ? 1 : 0.4);
  return { bones: Math.round((110 + 9 * razina) * k), xp: Math.round((130 + 13 * razina) * k) };
}

// ------------------------------------------------------------------ tijek pohoda kod domaćina
export class PohodSim {
  constructor(opts, now) {
    this.L = slozi(opts);
    this.min = this.L.min;
    this.now = now;
    this.i = 0;
    this.od = now;
    this.pocetak = 0; // mjeri se od izlaska iz prve sobe
    this.greske = 0;
    this.zlatne = [];
    this.n = this.min;
    this.kraj = null;
    this.lajanja = [];
    this.udarci = [];
    this.fx = [];
    this.s = {};
    this.ocekuje = opts.ekipa || this.min;
    // nastavak od odmorišta
    if (opts.od && this.L.sobe[opts.od]?.tip === 'odmor') {
      this.i = opts.od;
      this.s = ZAGONETKE.odmor.pocetak();
      this.pocetak = now - (opts.v || 0);
      this.greske = opts.g || 0;
    }
  }

  laj(id) {
    this.lajanja.push(id);
  }

  // pravila uz pomoć klasa koje su upravo u ekipi
  pravila(igraci) {
    const tim = klaseEkipe(igraci);
    const kljuc = JSON.stringify(tim);
    if (kljuc !== this.timKljuc) {
      this.timKljuc = kljuc;
      this.tim = tim;
      this.P = sKlasama(this.L.P, tim);
    }
    return this.P;
  }

  // vrati true ako je pogreška oproštena (Mudrac: prva u svakoj sobi)
  greska() {
    if (this.P?.oprost && this.oprosteno !== this.i) {
      this.oprosteno = this.i;
      this.fx.push({ v: 'oprost' });
      return true;
    }
    this.greske += 1;
    return false;
  }

  // uređaj igrača javlja: pao u ponor, zahvatio ga valjak, val ili kamen kod čuvara.
  // Broji se u sljedećem koraku, da i poruka o oproštenoj pogrešci stigne ekipi.
  udarac(vrsta) {
    this.udarci.push(vrsta);
  }

  primiUdarac(vrsta) {
    const soba = this.L.sobe[this.i];
    if (vrsta === 'pad' || vrsta === 'valjak') this.greska();
    else if (soba.tip === 'cuvar' && this.s.e && this.s.e.v === vrsta) this.s.e.hit = 1;
  }

  tik(now, igraci) {
    const dt = clamp((now - this.now) / 1000, 0, 0.25);
    this.now = now;
    this.fx = [];
    const laj = this.lajanja;
    this.lajanja = [];
    const udarci = this.udarci;
    this.udarci = [];
    if (this.kraj) return;
    for (const v of udarci) this.primiUdarac(v);
    const L = this.L;
    const soba = L.sobe[this.i];
    const [fx, fz] = SMJER[soba.h];
    const psi = igraci.map((p) => {
      const q = lokalno(soba, p.x, p.z);
      return { id: p.id, kl: p.kl, kl2: p.kl2, r: p.r, at: p.at, bot: p.bot, x: q.x, z: q.z, y: p.y - soba.y, trci: p.anim === 'walk' || p.anim === 'run', naprijed: Math.sin(p.ry) * fx + Math.cos(p.ry) * fz };
    });
    this.n = clamp(psi.length, this.min, NAJVISE);
    // zlatne šape skupi tko god dođe do njih, vrijede za cijelu ekipu
    L.zlatne.forEach((q, k) => {
      if (this.zlatne.includes(k) || q.soba > this.i) return;
      const g = globalno(L.sobe[q.soba], q.x, q.z);
      const tko = igraci.find((p) => hyp(p.x - g.x, p.z - g.z) < 1.4);
      if (tko) {
        this.zlatne.push(k);
        this.fx.push({ v: 'zlatna', k, id: tko.id });
      }
    });
    let gotovo = false;
    if (soba.tip === 'start') {
      const svi = psi.length >= this.min && (psi.length >= this.ocekuje || now - this.od > 30000);
      if (svi && !this.s.t) this.s = { t: now + 4000 };
      if (!svi) this.s = {};
      gotovo = svi && now > this.s.t;
      if (gotovo) this.pocetak = now;
    } else {
      gotovo = ZAGONETKE[soba.tip].tik({
        dt, now, psi, n: this.n, P: this.pravila(igraci), m: soba.m, s: this.s, L, min: this.min, izlaz: izlazSobe(soba), bota: igraci.some((p) => p.bot),
        laj: psi.filter((p) => laj.includes(p.id)),
        fx: (v, o = {}) => this.fx.push({ v, ...o }),
        greska: () => this.greska(),
      });
    }
    if (!gotovo) return;
    if (this.i >= L.sobe.length - 1) {
      const vrijeme = now - this.pocetak;
      this.kraj = { vrijeme, greske: this.greske, zlatne: this.zlatne.length, n: this.n, zvj: zvjezdice({ vrijeme, rok: L.rok, greske: this.greske, n: this.n }), tim: this.tim || klaseEkipe(igraci) };
      this.fx.push({ v: 'kraj' });
      return;
    }
    this.i += 1;
    const z = ZAGONETKE[L.sobe[this.i].tip];
    this.s = z.pocetak(this.pravila(igraci));
    this.fx.push({ v: 'soba', i: this.i });
  }

  stanje() {
    return { i: this.i, n: this.n, s: this.s, od: this.pocetak, g: this.greske, z: this.zlatne, ...(this.kraj ? { kraj: this.kraj } : {}) };
  }
}
