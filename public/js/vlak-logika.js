// Vožnja vlakića: brzina, skretnice, automatska vožnja i pravila da se nikad ne sudare.
// Čiste funkcije bez Three.js. Isti korak() računa server (njegovo stanje vrijedi) i svaki igrač
// kod sebe između dviju poruka, pa se vlakić miče glatko i kad veza kasni.
import { DIONICE, ZONE, ZONA_NA, POSTAJA, izlazi, tockaNa, doPostaje } from './vlak-pruga.js';

export const VLAK_D = 14.4; // lokomotiva i dva vagona
export const STUPNJEVI = [-5, 0, 7, 15, 26]; // m/s: natrag, stoj, polako, brzo, najbrže
export const STOJ = 1; // redni broj stupnja „stoj”
const UBRZANJE = 3.6;
const KOCENJE = 7;
const RAZMAK = 5; // najmanji razmak između dva vlakića
const ZAVOJ = 3.4; // dopušteno bočno ubrzanje (m/s²): vlakić sam uspori u zavoju

export const VLAKICI = [
  { i: 0, ime: 'Iskra', boja: 0xd8362f, boja2: 0xffc83a, dom: 'vatriste' },
  { i: 1, ime: 'Pahuljica', boja: 0x2f8fd8, boja2: 0xf4f8ff, dom: 'snijeg' },
  { i: 2, ime: 'Rudarko', boja: 0xe07a2a, boja2: 0x4a3f3a, dom: 'kanjon' },
  { i: 3, ime: 'Kapetan', boja: 0x1f6f7a, boja2: 0xffffff, dom: 'more' },
  { i: 4, ime: 'Žabac', boja: 0x3f9a3a, boja2: 0xffe08a, dom: 'gljive' },
  { i: 5, ime: 'Bubamara', boja: 0xc23a7a, boja2: 0x2a2430, dom: 'cvijet' },
];
export const MJESTA_PUTNIKA = 4;

/** Vlakić parkiran na odmorištu postaje. put = dionice ispod njega, h = metara od početka puta do nosa. */
export function parkiraj(v, postaja) {
  v.put = [[POSTAJA[postaja].odmoriste, 1]];
  v.h = VLAK_D + 2;
  v.v = 0;
  v.g = STOJ;
  v.z = '';
  v.a = '';
  v.c = '';
  v.dom = postaja;
  return v;
}
export const noviVlak = (V) => parkiraj({ i: V.i, o: null, u: [], k: 0 }, V.dom);

const L = (d) => DIONICE[d].L;
export function duljinaPuta(put) {
  let s = 0;
  for (const [d] of put) s += L(d);
  return s;
}

/** Točka vlakića `iza` metara iza nosa: { x, y, z, sx, sz, nagib, most, d } (s = smjer naprijed). */
export function tockaVlaka(v, iza, out = {}) {
  let s = Math.max(0, v.h - iza);
  let i = 0;
  while (i < v.put.length - 1 && s > L(v.put[i][0])) s -= L(v.put[i++][0]);
  const [d, sm] = v.put[i];
  tockaNa(d, sm > 0 ? s : L(d) - s, out);
  if (sm < 0) {
    out.sx = -out.sx;
    out.sz = -out.sz;
    out.nagib = -out.nagib;
  }
  out.d = d;
  return out;
}

/** Dijelovi pruge koje vlakić zauzima: [[dionica, od, do]]. */
export function zauzima(v) {
  const out = [];
  let p = 0;
  for (const [d, sm] of v.put) {
    const a = Math.max(0, v.h - VLAK_D - p);
    const b = Math.min(L(d), v.h - p);
    if (b > a) out.push(sm > 0 ? [d, a, b] : [d, L(d) - b, L(d) - a]);
    p += L(d);
  }
  return out;
}

// ---------------------------------------------------------------- što je ispred
/** Kraj vlakića koji vodi: { d, smjer, s } gdje je s = metara do kraja te dionice. dir: 1 naprijed, -1 natrag. */
export function vodeci(v, dir) {
  if (dir > 0) {
    const [d, sm] = v.put[v.put.length - 1];
    return { d, smjer: sm, s: duljinaPuta(v.put) - v.h };
  }
  const [d, sm] = v.put[0];
  return { d, smjer: -sm, s: v.h - VLAK_D };
}
/** Sljedeći izbor smjera u vožnji: { m: metara do njega, izlazi } ili null ako je dalje od `do`. */
export function sljedeciIzbor(v, dir, dokle = 140) {
  const e = vodeci(v, dir);
  let m = e.s;
  let { d, smjer } = e;
  for (let k = 0; k < 12 && m < dokle; k++) {
    const o = izlazi(d, smjer);
    if (o.length !== 1) return o.length ? { m, izlazi: o } : null;
    d = o[0].d;
    smjer = o[0].smjer;
    m += L(d);
  }
  return null;
}
/** Smjer u kojem se vlakić miče ili želi krenuti (0 = stoji i ne želi nikamo). */
export function smjerVoznje(v) {
  if (Math.abs(v.v) > 0.05) return Math.sign(v.v);
  if (v.a) return v.r || 1;
  return Math.sign(STUPNJEVI[v.g]);
}
function odaberi(v, o) {
  if (o.length === 1) return o[0];
  if (v.a) {
    let naj = null;
    let min = Infinity;
    for (const x of o) {
      const g = doPostaje(v.a, x.d, x.smjer);
      if (g < min) {
        min = g;
        naj = x;
      }
    }
    return naj;
  }
  return v.z ? o.find((x) => x.strana === v.z) || null : null;
}

/** Metara od vodećeg kraja do perona odredišta ako je na putu, inače Infinity. */
function doPerona(v, dir) {
  if (!v.a) return Infinity;
  const P = POSTAJA[v.a];
  const e = vodeci(v, dir);
  // sredina vlakića staje na sredinu perona
  const pol = VLAK_D / 2;
  let m = e.s;
  let { d, smjer } = e;
  for (let k = 0; k < 14; k++) {
    if (d === P.d) {
      const doKraja = smjer > 0 ? L(d) - P.sPeron : P.sPeron;
      const x = m - doKraja + pol;
      if (x > -3) return x;
      if (k > 0) return x;
    }
    if (m > 220) return Infinity;
    const o = odaberi(v, izlazi(d, smjer));
    if (!o) return Infinity;
    d = o.d;
    smjer = o.smjer;
    m += L(d);
  }
  return Infinity;
}
/** Kojim smjerom krenuti prema postaji (1 naprijed, -1 natrag). */
export function smjerPrema(v, postaja) {
  const P = POSTAJA[postaja];
  const cijena = (dir) => {
    const e = vodeci(v, dir);
    const pol = VLAK_D / 2;
    if (e.d === P.d) {
      const x = e.s - (e.smjer > 0 ? L(e.d) - P.sPeron : P.sPeron) + pol;
      if (x > -3) return Math.max(0, x);
    }
    let min = Infinity;
    for (const o of izlazi(e.d, e.smjer)) min = Math.min(min, e.s + doPostaje(postaja, o.d, o.smjer));
    return min;
  };
  const a = cijena(1);
  const b = cijena(-1);
  return b + 60 < a ? -1 : 1; // naprijed je ljepše, natrag samo kad je puno bliže
}

/** Kojim smjerom se vlakić miče po dionici d (1, -1). */
const smjerNa = (o, d) => (o.put.find((x) => x[0] === d)?.[1] || 0) * Math.sign(o.v);

const presjek = (l, d, a, b) => l.some(([e, x, y]) => e === d && y > a && x < b);

/**
 * Jedan korak vlakića. svi = svi vlakići (za razmak), rez = Map zona → vlakić koji ju je zauzeo.
 * Vraća prijeđeni put (m, s predznakom). v.c: '' vozi, 'izbor' čeka smjer, 'vlak' prugu drži drugi
 * vlakić (v.b = njegov broj), 'kraj' kraj pruge, 'stigao' automatska vožnja je na cilju.
 */
export function korak(v, dt, svi, rez) {
  const dir = smjerVoznje(v);
  v.c = '';
  v.b = -1;
  if (!dir) {
    v.v = 0;
    return 0;
  }
  let zelja = v.a ? (dir > 0 ? 24 : 10) : STUPNJEVI[v.g] * dir; // brzina u smjeru dir
  if (!v.o) zelja = 0;
  zelja = Math.max(0, zelja);
  let max = zelja;
  const brz = Math.abs(v.v);
  const stani = (m, zasto, b = -1) => {
    const s = Math.sqrt(2 * KOCENJE * 0.6 * Math.max(0, m));
    if (s < max) {
      max = s;
      if (m < 6 && s < 2.5) {
        v.c = zasto;
        v.b = b;
      }
    }
  };
  const peron = doPerona(v, dir);
  if (peron < 200) {
    stani(peron, 'stigao');
    if (peron < 0.6 && brz < 1.2) {
      v.c = 'stigao';
      v.v = 0;
      return 0;
    }
  }

  // pogled unaprijed: zavoji, skretnice, kraj pruge i drugi vlakići
  const dogled = (brz * brz) / (KOCENJE * 0.6) + 40; // dvostruki put kočenja: i drugi možda juri prema nama
  const e = vodeci(v, dir);
  let { d, smjer } = e;
  let m = 0; // metara od vodećeg kraja do početka promatranog dijela
  let od = smjer > 0 ? L(d) - e.s : e.s; // položaj vodećeg kraja na dionici d
  const drugi = [];
  for (const o of svi) if (o !== v) drugi.push([o, (o.zauz ||= zauzima(o))]);
  const provjereno = new Set();
  // zone u kojima vlakić već jest ostaju njegove dok iz njih ne izađe
  for (const [q, a, b] of (v.zauz ||= zauzima(v))) for (const z of ZONA_NA.get(q) || []) if (b > z.od && a < z.do) {
    provjereno.add(z.z);
    if (!rez.has(z.z)) rez.set(z.z, v.i);
  }
  const T = {};
  while (m < dogled) {
    const kraj = smjer > 0 ? L(d) : 0;
    const duz = Math.abs(kraj - od);
    // drugi vlakić na ovoj dionici, ispred nas
    for (const [o, l] of drugi) for (const [q, a, b] of l) {
      if (q !== d) continue;
      const blizi = smjer > 0 ? a - od : od - b;
      if (blizi <= -VLAK_D) continue;
      const slobodno = m + blizi - RAZMAK;
      // dolazi u susret: svakome pripada pola slobodne pruge
      stani(o.v && smjerNa(o, d) === -smjer ? slobodno / 2 : slobodno, 'vlak', o.i);
    }
    // zona skretnice: ulazi samo onaj kome je slobodna
    for (const z of ZONA_NA.get(d) || []) {
      if (provjereno.has(z.z)) continue;
      const x = smjer > 0 ? z.od - od : od - z.do;
      if (x < -0.01 && (smjer > 0 ? od >= z.do : od <= z.od)) continue; // već iza nas
      const gz = m + Math.max(0, x);
      if (gz > dogled) continue;
      provjereno.add(z.z);
      let tko = rez.get(z.z);
      if (tko == null || tko === v.i) {
        tko = undefined;
        for (const [o, l] of drugi) if (l.some(([q, a, b]) => ZONE[z.z].dijelovi.some(([zd, za, zb]) => zd === q && b > za - 1 && a < zb + 1))) tko = o.i;
        if (tko == null) rez.set(z.z, v.i);
      }
      if (tko != null && tko !== v.i) stani(gz - 2.5, 'vlak', tko);
    }
    // zavoj: brzina prema zakrivljenosti
    for (let s = 0; s < Math.min(duz, dogled - m); s += 4) {
      const p = smjer > 0 ? od + s : od - s;
      tockaNa(d, p - 2, T);
      const ax = T.sx;
      const az = T.sz;
      tockaNa(d, p + 2, T);
      const kut = Math.abs(Math.atan2(ax * T.sz - az * T.sx, ax * T.sx + az * T.sz));
      if (kut < 0.03) continue;
      const vz = Math.max(4.5, Math.sqrt((ZAVOJ * 4) / kut));
      max = Math.min(max, Math.sqrt(vz * vz + 2 * KOCENJE * 0.6 * (m + s)));
    }
    m += duz;
    if (m >= dogled) break;
    const iz = izlazi(d, smjer);
    if (!iz.length) {
      stani(m - 1, 'kraj');
      break;
    }
    const o = odaberi(v, iz);
    if (!o) {
      stani(m - 6, 'izbor');
      break;
    }
    d = o.d;
    smjer = o.smjer;
    od = smjer > 0 ? 0 : L(d);
  }

  // brzina
  let b = v.v * dir;
  if (b < max) b = Math.min(max, b + UBRZANJE * dt);
  else b = Math.max(max, b - KOCENJE * dt);
  if (b < 0.02 && max < 0.02) b = 0;
  v.v = b * dir;
  let put = b * dt;
  if (!put) return 0;
  return pomakni(v, put, dir) * dir;
}

/** Pomakni vlakić za put metara; na skretnici nastavi odabranim smjerom. Vraća stvarni pomak. */
function pomakni(v, put, dir) {
  v.zauz = null;
  let e = vodeci(v, dir);
  let prije = 0;
  while (put > e.s) {
    const iz = izlazi(e.d, e.smjer);
    const o = odaberi(v, iz);
    if (!o) {
      put = Math.max(0, e.s);
      v.v = 0;
      break;
    }
    if (iz.length > 1) v.z = ''; // izbor je potrošen
    if (dir > 0) v.put.push([o.d, o.smjer]);
    else {
      v.put.unshift([o.d, -o.smjer]);
      v.h += L(o.d);
    }
    e = vodeci(v, dir);
    if (++prije > 6) break;
  }
  v.h += put * dir;
  // odbaci dionice koje su cijele iza ili ispred vlakića
  while (v.put.length > 1 && v.h - VLAK_D > L(v.put[0][0]) + 0.01) v.h -= L(v.put.shift()[0]);
  while (v.put.length > 1 && v.h < duljinaPuta(v.put) - L(v.put[v.put.length - 1][0]) - 0.01) v.put.pop();
  return put;
}

/** Oslobodi zone iz kojih je vlakić izašao i kojima više ne prilazi. */
export function oslobodiZone(svi, rez) {
  for (const [z, i] of [...rez]) {
    const v = svi.find((o) => o.i === i);
    if (!v) {
      rez.delete(z);
      continue;
    }
    if ((v.zauz ||= zauzima(v)).some(([d, a, b]) => ZONE[z].dijelovi.some(([zd, za, zb]) => zd === d && b > za - 1 && a < zb + 1))) continue;
    // još joj prilazi? inače zona je opet slobodna
    const dir = smjerVoznje(v);
    if (dir && v.o && prilazi(v, dir, z)) continue;
    rez.delete(z);
  }
}
function prilazi(v, dir, zona) {
  const e = vodeci(v, dir);
  let { d, smjer } = e;
  let m = e.s;
  for (let k = 0; k < 8 && m < 120; k++) {
    if (ZONE[zona].dijelovi.some(([q]) => q === d)) return true;
    const o = odaberi(v, izlazi(d, smjer));
    if (!o) return false;
    d = o.d;
    smjer = o.smjer;
    if (ZONE[zona].dijelovi.some(([q]) => q === d)) return true;
    m += L(d);
  }
  return false;
}

/** Je li odmorište postaje slobodno. */
export function slobodnoOdmoriste(postaja, svi, osim = null) {
  const o = POSTAJA[postaja].odmoriste;
  return !svi.some((v) => v !== osim && presjek((v.zauz ||= zauzima(v)), o, 0, 99));
}
/** Najbliže slobodno odmorište točki (x, z). */
export function najblizeOdmoriste(x, z, svi, osim = null) {
  let naj = null;
  let min = Infinity;
  const p = {};
  for (const id of Object.keys(POSTAJA)) {
    tockaNa(POSTAJA[id].odmoriste, 12, p);
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < min && slobodnoOdmoriste(id, svi, osim)) {
      min = d;
      naj = id;
    }
  }
  return naj;
}

/**
 * Dva vlakića stoje jedan drugome na putu: ovaj ga preskoči i nastavi svojim putem.
 * Traži prvo slobodno mjesto iza prepreke. Vraća true ako je skok uspio.
 */
export function preskoci(v, svi, rez) {
  const dir = smjerVoznje(v) || 1;
  const k = { ...v, put: v.put.map((x) => [...x]), zauz: null };
  const drugi = svi.filter((o) => o !== v).map((o) => [o, (o.zauz ||= zauzima(o))]);
  let naisao = false;
  for (let m = 0; m < 110; m += 1) {
    if (pomakni(k, 1, dir) < 0.99) return false;
    const moje = zauzima(k);
    const dira = drugi.some(([o, l]) => moje.some(([d, a, b]) => presjek(l, d, a - 5.5 - o.v * o.v * 0.3, b + 5.5 + o.v * o.v * 0.3)));
    if (dira) naisao = true;
    if (dira || (!naisao && m < 30)) continue;
    const zone = [];
    let zauzeto = false;
    for (const [d, a, b] of moje) for (const z of ZONA_NA.get(d) || []) if (b > z.od && a < z.do) {
      const tko = rez.get(z.z);
      if ((tko != null && tko !== v.i) || drugi.some(([, l]) => l.some(([q, x, y]) => ZONE[z.z].dijelovi.some(([zd, za, zb]) => zd === q && y > za - 1 && x < zb + 1)))) zauzeto = true;
      zone.push(z.z);
    }
    if (zauzeto) continue;
    v.put = k.put;
    v.h = k.h;
    v.z = k.z;
    v.v = 0;
    v.zauz = null;
    for (const [z, i] of [...rez]) if (i === v.i) rez.delete(z);
    for (const z of zone) rez.set(z, v.i);
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- zapis za mrežu
const r2 = (n) => Math.round(n * 100) / 100;
export const zapis = (v) => ({ i: v.i, o: v.o || 0, u: v.u, p: v.put.flat(), h: r2(v.h), v: r2(v.v), g: v.g, z: v.z, a: v.a, r: v.r || 0, c: v.c, b: v.b, k: v.k });
/** Provjeri i pročitaj zapis; null ako nije ispravan (stariji ili pokvaren server). */
export function izZapisa(m) {
  if (!m || !VLAKICI[m.i] || !Array.isArray(m.p) || !m.p.length || m.p.length % 2 || !Number.isFinite(m.h) || !Number.isFinite(m.v)) return null;
  const put = [];
  for (let i = 0; i < m.p.length; i += 2) {
    if (!DIONICE[m.p[i]] || Math.abs(m.p[i + 1]) !== 1) return null;
    put.push([m.p[i], m.p[i + 1]]);
  }
  return { i: m.i, o: m.o || null, u: Array.isArray(m.u) ? m.u : [], put, h: m.h, v: m.v, g: STUPNJEVI[m.g] === undefined ? STOJ : m.g, z: m.z || '', a: POSTAJA[m.a] ? m.a : '', r: m.r || 0, c: m.c || '', b: m.b ?? -1, k: m.k || 0, zauz: null };
}
