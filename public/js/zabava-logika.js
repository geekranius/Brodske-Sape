// Pravila mini igara iz zabava-sadrzaj.js kao čiste funkcije (bez Three.js i bez igre),
// da ih test može odigrati botom i da svi psi na serveru izračunaju isto.
import { ZABAVA, ZABAVA_IDS, BOJE, RIBE } from './zabava-sadrzaj.js';
import { ZAREZ } from './jezik.js';

/** Ponovljiv niz „slučajnih” brojeva iz sjemena (isti kod svih igrača). */
export function niz(sjeme) {
  let a = sjeme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function promijesaj(lista, rnd = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Jedinica uz broj: „2 gola”, „6 golova”, „42 grozda”, „12 bodova”. */
export function jedinica(def, n) {
  const malo = n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14);
  return (malo && def.jedMalo) || def.jed;
}

/** Zvjezdice 0–3 za rezultat (kod nekih igara je manji broj bolji). */
export function zvjezdice(def, v) {
  if (v == null || !Number.isFinite(v)) return 0;
  return def.prag.filter((p) => (def.manje ? v <= p : v >= p)).length;
}
export const boljiRezultat = (def, novi, stari) => stari == null || (def.manje ? novi < stari : novi > stari);
/** Igra u kojoj još fali zvjezdica: prvo ona s najmanje zvjezdica (najlakše do iduće), pa bliža. */
export function sljedecaIgra(stanje, region, pos, otkriven = () => true) {
  const m = (id) => stanje?.[id]?.m || 0;
  const d = (id) => (ZABAVA[id].region === region ? Math.hypot(ZABAVA[id].start.x - pos.x, ZABAVA[id].start.z - pos.z) : 9999);
  const id = ZABAVA_IDS.filter((i) => m(i) < 3 && otkriven(ZABAVA[i].region)).sort((a, b) => m(a) - m(b) || d(a) - d(b))[0];
  return id ? { ...ZABAVA[id].start, region: ZABAVA[id].region, label: `${ZABAVA[id].name} (${m(id)}/3 ⭐)` } : null;
}
export const zvjezdiceUkupno = (stanje) => ZABAVA_IDS.reduce((s, id) => s + (stanje?.[id]?.m || 0), 0);

/** Igra dana: svaki dan druga, ista za sve igrače. dan = 'YYYY-MM-DD'. */
export function igraDana(dan) {
  const t = Math.floor(Date.parse(`${dan}T00:00:00Z`) / 86400000);
  return ZABAVA_IDS[((t % ZABAVA_IDS.length) + ZABAVA_IDS.length) % ZABAVA_IDS.length];
}

// ------------------------------------------------------------------ šarene ploče
// Raspored je iz sata, pa svi psi igraju istu igru bez dogovaranja preko servera.
export const PLOCE = { krug: 48000, cekanje: 10000, boja: [3600, 3300, 3000, 2700, 2400, 2100, 1900, 1700], pad: 1200, stanka: 600 };

export function plocaKrug(sad = Date.now()) {
  const n = Math.floor(sad / PLOCE.krug);
  let t = sad - n * PLOCE.krug;
  if (t < PLOCE.cekanje) return { n, faza: 'cekanje', jos: PLOCE.cekanje - t, runda: -1 };
  t -= PLOCE.cekanje;
  for (let r = 0; r < PLOCE.boja.length; r++) {
    for (const [faza, d] of [['stanka', PLOCE.stanka], ['boja', PLOCE.boja[r]], ['pad', PLOCE.pad]]) {
      if (t < d) return { n, faza, runda: r, jos: d - t, od: d };
      t -= d;
    }
  }
  return { n, faza: 'kraj', runda: PLOCE.boja.length, jos: PLOCE.krug - (sad - n * PLOCE.krug) };
}

/** Boje svih ploča u rundi i pozvana boja. Sve je manje ploča prave boje (9 → 4). */
export function plocaRaspored(n, runda, broj = ZABAVA.ploce.n ** 2) {
  const rnd = niz(n * 31 + runda * 7919 + 17);
  const cilj = Math.floor(rnd() * BOJE.length);
  const pravih = Math.max(4, 9 - Math.floor(runda * 0.8));
  const ostale = BOJE.map((_, i) => i).filter((i) => i !== cilj);
  const boje = [];
  for (let i = 0; i < broj; i++) boje.push(i < pravih ? cilj : ostale[i % ostale.length]);
  return { cilj, boje: promijesaj(boje, rnd) };
}

/** Indeks ploče pod točkom ili -1. */
export function plocaNa(x, z, def = ZABAVA.ploce) {
  const pol = (def.n * def.a) / 2;
  const u = Math.floor((x - def.c.x + pol) / def.a);
  const v = Math.floor((z - def.c.z + pol) / def.a);
  return u < 0 || v < 0 || u >= def.n || v >= def.n ? -1 : v * def.n + u;
}
export function plocaSredina(i, def = ZABAVA.ploce) {
  const pol = (def.n * def.a) / 2;
  return { x: def.c.x - pol + ((i % def.n) + 0.5) * def.a, z: def.c.z - pol + (Math.floor(i / def.n) + 0.5) * def.a };
}

/** Tko je najbolji u krugu n: najviše rundi. sudionici = [{ name, k, ja }]. */
export function plocaPobjednici(sudionici) {
  const max = Math.max(0, ...sudionici.map((s) => s.k));
  return max > 0 ? sudionici.filter((s) => s.k === max) : [];
}

/** Je li (x, z) na nekom igralištu u regiji? Šuma i kamenje ondje ne rastu (dilj.js, papuk.js). */
export function naIgralistu(region, x, z, rub = 2) {
  return ZABAVA_IDS.some((id) => {
    const g = ZABAVA[id];
    if (g.region !== region) return false;
    const npc = Math.hypot(g.start.x - x, g.start.z - z) < 3 + rub;
    return npc || Math.hypot(g.c.x - x, g.c.z - z) < g.r + rub;
  });
}

// ------------------------------------------------------------------ mreže rupa i hrpa
export function rupe(def = ZABAVA.krtice) {
  const out = [];
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) out.push({ x: def.c.x + i * def.a, z: def.c.z + j * def.a });
  return out;
}
export function hrpe(def = ZABAVA.rukavice) {
  const out = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < def.red; i++) out.push({ x: def.c.x + (i - (def.red - 1) / 2) * def.a, z: def.c.z + (j - 1) * def.a });
  return out;
}

// ------------------------------------------------------------------ leteći disk
export const DISK = { priprema: 0.8, hvat: 1.25 };
/** Visina diska za t = 0..1 leta (od ruke do trave). */
export const visinaDiska = (t) => 1.6 * (1 - t) + 0.1 * t + 8.4 * t * (1 - t);
/** Kamo i koliko dugo leti: dovoljno daleko da treba trčati, ali se stigne. */
export function bacanje(i, pas, rnd = Math.random, def = ZABAVA.disk) {
  let t = def.c;
  for (let k = 0; k < 30; k++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * (def.r - 1.2);
    t = { x: def.c.x + Math.cos(a) * r, z: def.c.z + Math.sin(a) * r };
    const d = Math.hypot(t.x - pas.x, t.z - pas.z);
    if (d > 5 && d < 13) break;
  }
  const d = Math.hypot(t.x - pas.x, t.z - pas.z);
  const v = 6.2 + i * 0.2; // koliko brzo pas mora trčati da stigne (trk je 8,4)
  return { x: t.x, z: t.z, traje: Math.max(1.5, d / v + 0.35) };
}

// ------------------------------------------------------------------ nogomet
export const LOPTA_R = 0.38;
/** Pomak lopte uz rubove igrališta. Vraća 'gol', 'rub' ili null. b = { x, z, vx, vz }. */
export function korakLopte(b, dt, def = ZABAVA.nogomet) {
  let out = null;
  const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vz) * dt) / 0.2));
  const hw = def.w / 2 - LOPTA_R;
  const hl = def.l / 2 - LOPTA_R;
  for (let i = 0; i < n; i++) {
    b.x += (b.vx * dt) / n;
    b.z += (b.vz * dt) / n;
    const u = b.x - def.c.x;
    const v = b.z - def.c.z;
    if (v < -def.l / 2 && Math.abs(u) < def.gol / 2) return 'gol';
    if (Math.abs(u) > hw) {
      b.x = def.c.x + Math.sign(u) * hw;
      b.vx *= -0.55;
      out = 'rub';
    }
    const uGolu = v < 0 && Math.abs(u) < def.gol / 2 - LOPTA_R * 0.5;
    if (Math.abs(v) > hl && !uGolu) {
      b.z = def.c.z + Math.sign(v) * hl;
      b.vz *= -0.55;
      out = 'rub';
    }
  }
  const k = Math.exp(-dt * 0.85);
  b.vx *= k;
  b.vz *= k;
  return out;
}
/** Pas gura loptu tijelom. */
export function gurni(b, pas, vel) {
  const dx = b.x - pas.x;
  const dz = b.z - pas.z;
  const d = Math.hypot(dx, dz) || 0.001;
  if (d > LOPTA_R + 0.5) return false;
  const nx = dx / d;
  const nz = dz / d;
  const brz = Math.hypot(vel.x, vel.z);
  const prema = vel.x * nx + vel.z * nz;
  if (brz > 0.5 && prema > brz * 0.35) {
    // vođenje: lopta ide kamo pas trči, tek malo ispred njuške (ne bježi preko igrališta)
    let sx = (vel.x / brz) * 1.6 + nx;
    let sz = (vel.z / brz) * 1.6 + nz;
    const s = Math.hypot(sx, sz) || 1;
    sx /= s;
    sz /= s;
    const v = brz * 1.12 + 0.6;
    b.vx = sx * v;
    b.vz = sz * v;
  } else {
    const v = Math.max(0, prema) + 0.8;
    const sada = b.vx * nx + b.vz * nz;
    if (sada < v) {
      b.vx += (v - sada) * nx;
      b.vz += (v - sada) * nz;
    }
  }
  b.x = pas.x + nx * (LOPTA_R + 0.5);
  b.z = pas.z + nz * (LOPTA_R + 0.5);
  return true;
}
/** Udarac lavežom: kamo pas gleda, a ako gleda prema golu, lopta ide unutar stativa. */
export function udarac(b, ry, def = ZABAVA.nogomet) {
  let x = Math.sin(ry);
  let z = Math.cos(ry);
  const gz = def.c.z - def.l / 2;
  if (z < -0.5) {
    const pol = def.gol / 2 - 0.6;
    const u = b.x + (x / z) * (gz - b.z) - def.c.x;
    if (Math.abs(u) < def.gol / 2 + 2) {
      const mx = def.c.x + Math.max(-pol, Math.min(pol, u)) - b.x;
      const mz = gz - 0.5 - b.z;
      const m = Math.hypot(mx, mz) || 1;
      x = mx / m;
      z = mz / m;
    }
  }
  b.vx = x * 14;
  b.vz = z * 14;
}
/** Jarac na golu: prati loptu, svakim golom je malo brži. g = { x }. Vraća true ako je obranio. */
export function golman(g, b, golova, dt, def = ZABAVA.nogomet) {
  const lim = def.gol / 2 - 0.9;
  const cilj = Math.max(-lim, Math.min(lim, b.x - def.c.x)) + def.c.x;
  // prva tri gola brani lijeno, da prvu zvjezdicu dobije i sporiji pas, poslije je sve brži
  const v = Math.min(3.2, golova < 3 ? 0.5 + golova * 0.2 : 1.2 + golova * 0.2) * dt;
  g.x += Math.max(-v, Math.min(v, cilj - g.x));
  const gz = def.c.z - def.l / 2 + 0.9;
  const d = Math.hypot(b.x - g.x, b.z - gz);
  if (d > 0.5 + LOPTA_R || b.vz > 0) return false;
  b.vz = Math.max(5, Math.abs(b.vz) * 0.7);
  b.vx = (b.x - g.x) * 4;
  return true;
}

// ------------------------------------------------------------------ pecanje
/** Koja je riba zagrizla (rjeđe ribe imaju manju težinu izbora). */
export function izaberiRibu(rnd = Math.random) {
  const uk = RIBE.reduce((s, r) => s + r.cesto, 0);
  let k = rnd() * uk;
  for (const r of RIBE) {
    k -= r.cesto;
    if (k < 0) return r;
  }
  return RIBE[0];
}
export function velicina(riba, rnd = Math.random) {
  const [a, b] = riba.kg;
  return Math.round((a + (b - a) * rnd() ** 2.2) * 100) / 100;
}
/** Povlačenje ribe: dok je mirna, svaki pritisak je privuče; dok se otima, treba je pustiti. */
export function novaBorba(riba) {
  return { p: 0.3, tezina: riba.tezina, vuci: true, do: 2.2 - riba.tezina * 0.7, f: 0, zadnji: 1 };
}
const RUKA = 0.2; // sekundi između dva pritiska koja se broje (lupanje po tipki ne pomaže)
const PREDAH = 0.5; // toliko nakon promjene pritisak još ne šteti: treba stići pročitati „PUSTI”
/** Jedan korak povlačenja. potez = igrač je upravo pritisnuo. 'ulov' | 'pobjegla' | null */
export function korakBorbe(s, dt, potez, rnd = Math.random) {
  s.f += dt;
  s.zadnji += dt;
  s.greska = false;
  if (s.f >= s.do) {
    s.vuci = !s.vuci;
    s.f = 0;
    s.do = s.vuci ? 2.2 - s.tezina * 0.4 + rnd() * 0.6 : 1.1 + s.tezina * 0.7 + rnd() * 0.4;
  }
  if (potez && s.zadnji >= RUKA) {
    s.zadnji = 0;
    if (s.vuci) s.p += 0.115 - s.tezina * 0.03;
    else if (s.f > PREDAH) {
      s.p -= 0.12 + s.tezina * 0.05;
      s.greska = true;
    }
  }
  s.p -= 0.028 * dt; // tko samo gleda, ribi popusti najlon
  if (s.p >= 1) return 'ulov';
  if (s.p <= 0) return 'pobjegla';
  return null;
}

// ------------------------------------------------------------------ dnevnik
export const ZV = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
export const br = (n) => String(Math.round(n * 100) / 100).replace('.', ZAREZ);
export const danas = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Redci za dnevnik: sve igre sa zvjezdicama i rekordom (ui.js). */
export function popisZabave(progress, dan = danas()) {
  const s = progress?.zabava || {};
  const danasnja = igraDana(dan);
  return ZABAVA_IDS.map((id) => {
    const def = ZABAVA[id];
    const st = s[id] || {};
    return { id, icon: def.icon, name: def.name, region: def.region, zv: ZV(st.m || 0), m: st.m || 0, rekord: st.best != null ? `${st.best} ${jedinica(def, st.best)}` : null, dana: id === danasnja, odigrana: s.dan === dan, kratko: def.kratko };
  });
}
export function knjigaRiba(progress) {
  const k = progress?.zabava?.ribe || {};
  return RIBE.map((r) => ({ ime: r.ime, n: k[r.id]?.n || 0, kg: k[r.id] ? br(k[r.id].kg) : null }));
}
