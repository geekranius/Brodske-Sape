// Divljina: oblik terena (dol, šuma, brijeg, jezero, močvare), potok, parcele i mjesta izvora.
// Čista matematika bez Three.js: dijele je svijet (divljina-svijet.js), gradnja (gradnja.js),
// sadržaj i testovi. Teren je mreža od 2 m (ista kao mreža gradnje), pa lopata mijenja točno
// jedan vrh mreže, a pas uvijek hoda po istoj plohi koja se crta.
// Koordinate: -z je sjever (Hrastova šuma), +z jug (Jezero Zrcalo), +x istok (Kameni brijeg),
// -x zapad (Maglene močvare). Visina je uvijek između -2 i 34 m (server pamti visinu do 40 m).

export const DV_BOUNDS = { minX: -196, maxX: 196, minZ: -196, maxZ: 196 };
export const CELL = 2; // mreža gradnje i terena
export const MREZA = { size: 400, seg: 200 }; // 201 × 201 vrhova
export const N = MREZA.seg + 1;
export const VODA_Y = 0; // razina jezera i potoka

export const DV_SPAWN = { x: 0, z: 18, ry: Math.PI };

// važna mjesta
export const MJESTA = {
  vatriste: { x: 0, z: 0 }, // Vatrište tragača: zajednička radna mjesta i spremište
  mlin: { x: 34, z: 66 }, // Stari mlin na potoku (Mlinar Stipe)
  vidikovac: { x: 142, z: -12 }, // vrh Kamenog brijega
  spilja: { x: 118, z: 34 }, // špiljica s rudom
  kula: { x: -150, z: -58 }, // Ruševna kula u močvari (gnijezdo sjena)
  jezero: { x: 10, z: 146, rx: 76, rz: 38 },
  otok: { x: 30, z: 150, r: 7 },
  vrata: { x: 0, z: 30 }, // kamena vrata (povratak u Brod)
};

// predjeli (biomi): o njima ovise izvori, sitnice i odakle dolaze sjene
export const PREDJELI = [
  { id: 'dol', name: 'Livadski dol', color: '#7aa64a' },
  { id: 'suma', name: 'Hrastova šuma', color: '#3f6b34' },
  { id: 'brijeg', name: 'Kameni brijeg', color: '#8d8572' },
  { id: 'jezero', name: 'Jezero Zrcalo', color: '#d9c58f' },
  { id: 'mocvara', name: 'Maglene močvare', color: '#5a6b52' },
];

export function predjelAt(x, z) {
  const J = MJESTA.jezero;
  if (((x - J.x) / (J.rx + 22)) ** 2 + ((z - J.z) / (J.rz + 26)) ** 2 < 1) return 'jezero';
  if (x > 86 && Math.abs(z) < 150) return 'brijeg';
  if (x < -84) return 'mocvara';
  if (z < -74) return 'suma';
  return 'dol';
}

// potok: izvire ispod Kamenog brijega, teče pokraj mlina u jezero
export const POTOK = [
  [96, -20], [84, -6], [70, 8], [60, 22], [50, 36], [42, 52], [36, 62], [30, 76], [24, 92], [18, 110],
];

function smooth(e0, e1, x) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

export function distPolyline(pts, x, z) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}

// ---------------------------------------------------------------- parcele
// 24 parcele od 32 × 32 m (16 × 16 polja). Središta su na mreži od 2 m, pa rubovi padaju na vrhove.
export const PARCELA = { size: 32, cells: 16 };
export const PARCELE = [
  // Livadski dol, oko Vatrišta
  { x: -48, z: -20 }, { x: -48, z: 22 }, { x: 48, z: -20 }, { x: 30, z: 18 },
  { x: -18, z: -56 }, { x: 18, z: -56 }, { x: -24, z: 58 }, { x: -60, z: 62 },
  // rub Hrastove šume
  { x: -76, z: -104 }, { x: -40, z: -100 }, { x: 18, z: -98 }, { x: 64, z: -102 },
  // obala Jezera Zrcalo
  { x: -84, z: 120 }, { x: 112, z: 122 }, { x: -48, z: 98 }, { x: 76, z: 96 },
  // podnožje Kamenog brijega
  { x: 104, z: -54 }, { x: 112, z: 70 }, { x: 168, z: 60 }, { x: 170, z: -96 },
  // Maglene močvare
  { x: -112, z: -40 }, { x: -116, z: 26 }, { x: -166, z: 70 }, { x: -160, z: -6 },
].map((o, i) => ({ id: i, ...o, p: predjelAt(o.x, o.z), x0: o.x - PARCELA.size / 2, z0: o.z - PARCELA.size / 2 }));

/** Parcela na (x, z) ili null. */
export function parcelaAt(x, z) {
  for (const p of PARCELE) if (x >= p.x0 && x < p.x0 + PARCELA.size && z >= p.z0 && z < p.z0 + PARCELA.size) return p;
  return null;
}

// ---------------------------------------------------------------- osnovni teren
const BRDA = [
  // [x, z, visina, širina]
  [142, -12, 24, 26], // Kameni brijeg
  [168, 40, 12, 24],
  [150, -76, 14, 22],
  [-60, -150, 9, 30], // brežuljci u šumi
  [40, -160, 11, 28],
  [-130, -140, 7, 24],
  [100, -150, 8, 24],
];

function prirodno(x, z) {
  let h = 2;
  for (const [bx, bz, bh, bs] of BRDA) {
    const d2 = (x - bx) ** 2 + (z - bz) ** 2;
    h += bh * Math.exp(-d2 / (2 * bs * bs));
  }
  // valovita livada i šumski brežuljci
  h += 0.8 * Math.sin(x * 0.051 + 0.7) * Math.cos(z * 0.047 - 1.1) + 0.45 * Math.sin(x * 0.11 - z * 0.09 + 2.3);
  const sumaK = smooth(-60, -110, z);
  h += sumaK * (1.6 * Math.sin(x * 0.07 + 2.0) * Math.sin(z * 0.06 + 0.4) + 1.6);
  // močvara je niska i ravna
  const moc = smooth(-80, -110, x);
  h = h * (1 - moc) + (0.7 + 0.25 * Math.sin(x * 0.2) * Math.cos(z * 0.17)) * moc;
  // jezero: zdjela ispod razine vode
  const J = MJESTA.jezero;
  const e = Math.sqrt(((x - J.x) / J.rx) ** 2 + ((z - J.z) / J.rz) ** 2);
  if (e < 1.35) {
    const dno = -1.7 + 0.5 * e;
    const k = smooth(1.35, 0.9, e);
    h = h * (1 - k) + dno * k;
    if (e > 0.88 && e < 1.25) h = Math.min(h, 0.9 + (e - 0.88) * 4); // pješčana obala
  }
  // otočić
  const O = MJESTA.otok;
  const od = Math.hypot(x - O.x, z - O.z);
  if (od < O.r + 4) h = Math.max(h, 1.2 * smooth(O.r + 4, O.r - 2, od));
  // korito potoka
  const pd = distPolyline(POTOK, x, z);
  if (pd < 5) h = Math.min(h, h - 1.6 * smooth(5, 1.2, pd) + 0.0) ;
  if (pd < 1.6) h = Math.min(h, -0.5);
  // rub svijeta se diže (dolina zatvorena brdima)
  const edge = Math.max(Math.abs(x) - 178, Math.abs(z) - 178, 0);
  h += edge * edge * 0.05;
  return Math.max(-1.9, Math.min(h, 34));
}

// ravna mjesta: parcele, Vatrište, mlin, vrata (gradi se i stoji na ravnom)
function ravnaj(x, z, h) {
  for (const p of PARCELE) {
    const dx = Math.max(p.x0 - x, 0, x - (p.x0 + PARCELA.size));
    const dz = Math.max(p.z0 - z, 0, z - (p.z0 + PARCELA.size));
    const d = Math.hypot(dx, dz);
    if (d < 6) {
      const k = smooth(6, 0, d);
      h = h * (1 - k) + visinaParcele(p) * k;
    }
  }
  for (const m of [MJESTA.vatriste, MJESTA.mlin, MJESTA.vrata, MJESTA.vidikovac, MJESTA.kula]) {
    const r = m === MJESTA.vatriste ? 16 : 9;
    const d = Math.hypot(x - m.x, z - m.z);
    if (d < r + 6) {
      const k = smooth(r + 6, r, d);
      h = h * (1 - k) + prirodno(m.x, m.z) * k;
    }
  }
  return h;
}

const parcelH = new Map();
export function visinaParcele(p) {
  if (!parcelH.has(p.id)) {
    // prosjek prirodnog terena, nikad ispod vode
    let s = 0;
    for (const [ox, oz] of [[0, 0], [-10, -10], [10, -10], [-10, 10], [10, 10]]) s += prirodno(p.x + ox, p.z + oz);
    parcelH.set(p.id, Math.max(1.4, Math.round((s / 5) * 2) / 2));
  }
  return parcelH.get(p.id);
}

let osnova = null;
/** Visine osnovnog terena (bez lopate) u vrhovima mreže, red po red od sjevera (z = -200). */
export function osnovnaMreza() {
  if (osnova) return osnova;
  osnova = new Float32Array(N * N);
  const half = MREZA.size / 2;
  for (let iz = 0; iz < N; iz++) {
    for (let ix = 0; ix < N; ix++) {
      const x = -half + ix * CELL;
      const z = -half + iz * CELL;
      osnova[iz * N + ix] = ravnaj(x, z, prirodno(x, z));
    }
  }
  return osnova;
}

export const vrhIndeks = (ix, iz) => iz * N + ix;
export function vrhNa(x, z) {
  const half = MREZA.size / 2;
  return [Math.round((x + half) / CELL), Math.round((z + half) / CELL)];
}
export function vrhPoz(ix, iz) {
  const half = MREZA.size / 2;
  return [-half + ix * CELL, -half + iz * CELL];
}

/**
 * Visina na (x, z) iz mreže visina h (Float32Array N×N), ista triangulacija kao mesh tla:
 * dijagonala svakog polja ide od (ix, iz+1) do (ix+1, iz).
 */
export function visinaIz(h, x, z) {
  const half = MREZA.size / 2;
  const fx = Math.min(MREZA.seg - 1e-6, Math.max(0, (x + half) / CELL));
  const fz = Math.min(MREZA.seg - 1e-6, Math.max(0, (z + half) / CELL));
  const ix = Math.floor(fx);
  const iz = Math.floor(fz);
  const u = fx - ix;
  const v = fz - iz;
  const ha = h[iz * N + ix];
  const hb = h[(iz + 1) * N + ix];
  const hc = h[(iz + 1) * N + ix + 1];
  const hd = h[iz * N + ix + 1];
  if (u + v <= 1) return ha + (hd - ha) * u + (hb - ha) * v;
  return hc + (hb - hc) * (1 - u) + (hd - hc) * (1 - v);
}

export function osnovnaVisina(x, z) {
  return visinaIz(osnovnaMreza(), x, z);
}

export function uJezeru(x, z) {
  const J = MJESTA.jezero;
  return ((x - J.x) / J.rx) ** 2 + ((z - J.z) / J.rz) ** 2 < 0.86 && Math.hypot(x - MJESTA.otok.x, z - MJESTA.otok.z) > MJESTA.otok.r;
}
export function uPotoku(x, z) {
  return distPolyline(POTOK, x, z) < 1.3;
}

// ---------------------------------------------------------------- izvori (stabla, stijene, grmlje…)
// Ista mjesta za sve igrače (sjeme), daleko od parcela, putova i važnih mjesta.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// koliko izvora svake vrste i u kojem predjelu
const RASPORED = [
  { tip: 'grm', n: 70, predjeli: ['dol', 'suma', 'jezero', 'brijeg'] },
  { tip: 'breza', n: 46, predjeli: ['dol', 'jezero'] },
  { tip: 'hrast', n: 70, predjeli: ['suma'] },
  { tip: 'stijena', n: 44, predjeli: ['brijeg'] },
  { tip: 'glina', n: 22, uz: 'voda' },
  { tip: 'ruda', n: 12, predjeli: ['brijeg'], blizu: MJESTA.spilja, r: 34 },
  { tip: 'pamuk', n: 18, predjeli: ['dol'] },
  { tip: 'mahovina', n: 30, predjeli: ['mocvara'] },
];

const SLOBODNO_OD = [
  { ...MJESTA.vatriste, r: 18 }, { ...MJESTA.mlin, r: 11 }, { ...MJESTA.vrata, r: 7 }, { ...MJESTA.vidikovac, r: 8 },
  { ...MJESTA.kula, r: 10 }, { ...MJESTA.spilja, r: 6 }, { ...DV_SPAWN, r: 6 },
];

let izvoriCache = null;
export function izvori() {
  if (izvoriCache) return izvoriCache;
  const out = [];
  const r = rng(20261221);
  const free = (x, z, rad) => {
    if (x < DV_BOUNDS.minX + 14 || x > DV_BOUNDS.maxX - 14 || z < DV_BOUNDS.minZ + 14 || z > DV_BOUNDS.maxZ - 14) return false;
    for (const p of PARCELE) {
      if (x > p.x0 - 4 && x < p.x0 + PARCELA.size + 4 && z > p.z0 - 4 && z < p.z0 + PARCELA.size + 4) return false;
    }
    for (const m of SLOBODNO_OD) if (Math.hypot(x - m.x, z - m.z) < m.r + rad) return false;
    if (uJezeru(x, z) || distPolyline(POTOK, x, z) < 2.6 + rad) return false;
    if (osnovnaVisina(x, z) < 0.4) return false;
    for (const o of out) if (Math.hypot(o.x - x, o.z - z) < o.rad + rad + 1.2) return false;
    return true;
  };
  for (const R of RASPORED) {
    let placed = 0;
    let tries = 0;
    while (placed < R.n && tries < R.n * 400) {
      tries++;
      let x;
      let z;
      if (R.uz === 'voda') {
        // glinena obala: uz potok ili rub jezera
        if (r() < 0.5) {
          const i = Math.floor(r() * (POTOK.length - 1));
          const t = r();
          const [ax, az] = POTOK[i];
          const [bx, bz] = POTOK[i + 1];
          const side = r() < 0.5 ? -1 : 1;
          const nx = -(bz - az);
          const nz = bx - ax;
          const L = Math.hypot(nx, nz) || 1;
          x = ax + (bx - ax) * t + (nx / L) * side * 5;
          z = az + (bz - az) * t + (nz / L) * side * 5;
        } else {
          const J = MJESTA.jezero;
          const a = r() * Math.PI * 2;
          x = J.x + Math.cos(a) * (J.rx + 6);
          z = J.z + Math.sin(a) * (J.rz + 6);
        }
      } else if (R.blizu) {
        const a = r() * Math.PI * 2;
        const d = 6 + r() * R.r;
        x = R.blizu.x + Math.cos(a) * d;
        z = R.blizu.z + Math.sin(a) * d;
      } else {
        x = DV_BOUNDS.minX + r() * (DV_BOUNDS.maxX - DV_BOUNDS.minX);
        z = DV_BOUNDS.minZ + r() * (DV_BOUNDS.maxZ - DV_BOUNDS.minZ);
      }
      if (R.predjeli && !R.predjeli.includes(predjelAt(x, z))) continue;
      const rad = R.tip === 'hrast' ? 1.0 : R.tip === 'stijena' || R.tip === 'ruda' ? 1.1 : R.tip === 'breza' ? 0.6 : 0.7;
      if (!free(x, z, rad + 1)) continue;
      out.push({ i: out.length, tip: R.tip, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, rad, s: 0.85 + r() * 0.35, ry: r() * Math.PI * 2 });
      placed++;
    }
  }
  izvoriCache = out;
  return out;
}

// ---------------------------------------------------------------- sitnice (grančice, travke, kamenčići…)
// Svijet je podijeljen na komade od 32 m. Svakih SITNICE_SLOT sekundi u svakom komadu se pojavi
// nova hrpa sitnica. Isto za sve igrače (sat), a svaki pas skuplja svoje (kao kosti). Računaju se
// samo komadi oko psa, pa gustoća i brzina ostaju iste koliko god svijet bio velik.
export const SITNICE_SLOT = 180;
export const SITNICE_SLOTOVA = 3; // toliko zadnjih slotova leži na tlu (9 minuta)
export const SITNICE_KOMAD = 32;
export const SITNICE_PO_KOMADU = 2; // po slotu
export const HRPA_SANSA = 0.1; // velika hrpa daje više komada odjednom
export const HRPA_N = 4;
export const SITNICE_PO_PREDJELU = {
  dol: ['grancica', 'grancica', 'travka', 'travka', 'kamencic', 'perce'],
  suma: ['grancica', 'grancica', 'zir', 'travka'],
  brijeg: ['kamencic', 'kamencic', 'grancica'],
  jezero: ['skoljka', 'kamencic', 'travka', 'grancica'],
  mocvara: ['grancica', 'travka', 'perce'],
  // krajevi velike Divljine (predjel kojeg nema na popisu dobije sitnice Livadskog dola)
  snijeg: ['grancica', 'grancica', 'kamencic'],
  prasuma: ['grancica', 'grancica', 'travka', 'perce'],
  kristal: ['kamencic', 'kamencic', 'grancica'],
  kanjon: ['kamencic', 'kamencic', 'grancica'],
  dine: ['kamencic', 'skoljka', 'grancica'],
  more: ['skoljka', 'skoljka', 'grancica', 'kamencic'],
  cvijet: ['travka', 'travka', 'perce', 'grancica'],
  gljive: ['grancica', 'grancica', 'zir', 'travka'],
};
const komadOd = (x, z) => [Math.floor(x / SITNICE_KOMAD), Math.floor(z / SITNICE_KOMAD)];
let izvoriPoKomadu = null;
function izvoriUzKomad(kx, kz) {
  if (!izvoriPoKomadu) {
    izvoriPoKomadu = new Map();
    for (const s of izvori()) {
      const k = komadOd(s.x, s.z).join(',');
      if (!izvoriPoKomadu.has(k)) izvoriPoKomadu.set(k, []);
      izvoriPoKomadu.get(k).push(s);
    }
  }
  const out = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(...(izvoriPoKomadu.get(`${kx + i},${kz + j}`) || []));
  return out;
}

/** Sitnice jednog komada u jednom slotu: { key, id, n, x, z }. */
export function sitniceKomada(slot, kx, kz) {
  const r = rng((slot * 7919 + 17) ^ Math.imul(kx + 4096, 73856093) ^ Math.imul(kz + 4096, 19349663));
  const out = [];
  const blizu = izvoriUzKomad(kx, kz);
  const stabla = blizu.filter((s) => IMA_GRANE.has(s.tip) && komadOd(s.x, s.z).join() === `${kx},${kz}`);
  for (let tries = 0; out.length < SITNICE_PO_KOMADU && tries < 24; tries++) {
    let x = (kx + r()) * SITNICE_KOMAD;
    let z = (kz + r()) * SITNICE_KOMAD;
    const izbor = r();
    const uzStablo = r() < 0.7;
    const kut = r() * Math.PI * 2;
    const hrpa = r() < HRPA_SANSA;
    let list = SITNICE_PO_PREDJELU[predjelAt(x, z)] || SITNICE_PO_PREDJELU.dol;
    let id = list[Math.floor(izbor * list.length)];
    // grančice padaju sa stabala, pa ih najviše leži oko debla
    if (id === 'grancica' && stabla.length && uzStablo) {
      const s = stabla[Math.floor(r() * stabla.length)];
      const d = s.rad + 2 + r() * 1.6;
      x = s.x + Math.cos(kut) * d;
      z = s.z + Math.sin(kut) * d;
      list = SITNICE_PO_PREDJELU[predjelAt(x, z)] || list;
      if (!list.includes(id)) id = list[0];
    }
    if (x < DV_BOUNDS.minX + 20 || x > DV_BOUNDS.maxX - 20 || z < DV_BOUNDS.minZ + 20 || z > DV_BOUNDS.maxZ - 20) continue;
    if (uJezeru(x, z) || distPolyline(POTOK, x, z) < 2.2 || osnovnaVisina(x, z) < 0.15) continue;
    if (parcelaAt(x, z)) continue;
    if (SLOBODNO_OD.some((m) => Math.hypot(x - m.x, z - m.z) < m.r * 0.6)) continue;
    if (blizu.some((s) => Math.hypot(s.x - x, s.z - z) < s.rad + 1.4)) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 1.6)) continue;
    out.push({ key: `${slot}:${kx},${kz}:${out.length}`, id, n: hrpa ? HRPA_N : 1, x, z });
  }
  return out;
}
const IMA_GRANE = new Set(['breza', 'hrast']);

/** Komadi svijeta kojih se dotiče krug oko (x, z). */
export function komadiOko(x, z, r) {
  const [ax, az] = komadOd(Math.max(DV_BOUNDS.minX, x - r), Math.max(DV_BOUNDS.minZ, z - r));
  const [bx, bz] = komadOd(Math.min(DV_BOUNDS.maxX, x + r), Math.min(DV_BOUNDS.maxZ, z + r));
  const out = [];
  for (let kx = ax; kx <= bx; kx++) for (let kz = az; kz <= bz; kz++) out.push([kx, kz]);
  return out;
}

/** Sve sitnice jednog slota na cijelom svijetu (za testove i kartu). */
export function sitnice(slot) {
  return komadiOko(0, 0, 1e6).flatMap(([kx, kz]) => sitniceKomada(slot, kx, kz));
}

// ---------------------------------------------------------------- dan i noć (isti sat za sve)
// Krug traje 16 minuta: 11 min dan, 1 min sumrak (upozorenje), 4 min noć.
export const DAN = { krug: 960, dan: 660, sumrak: 60, noc: 240 };
export function doba(ms = Date.now()) {
  const s = (ms / 1000) % DAN.krug;
  const n = Math.floor(ms / 1000 / DAN.krug);
  if (s < DAN.dan) return { faza: 'dan', t: s / DAN.dan, doNoci: DAN.dan + DAN.sumrak - s, noc: n };
  if (s < DAN.dan + DAN.sumrak) return { faza: 'sumrak', t: (s - DAN.dan) / DAN.sumrak, doNoci: DAN.dan + DAN.sumrak - s, noc: n };
  return { faza: 'noc', t: (s - DAN.dan - DAN.sumrak) / DAN.noc, doJutra: DAN.krug - s, noc: n };
}
/** 0 = puni dan, 1 = puna noć (za svjetlo i boje neba). */
export function tama(ms = Date.now()) {
  const s = (ms / 1000) % DAN.krug;
  const a = DAN.dan - 20;
  const b = DAN.dan + DAN.sumrak;
  if (s < a) return 0;
  if (s < b) return smooth(a, b, s);
  if (s > DAN.krug - 25) return 1 - smooth(DAN.krug - 25, DAN.krug, s);
  return 1;
}
