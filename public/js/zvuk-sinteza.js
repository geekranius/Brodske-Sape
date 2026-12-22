// Zvukovi psa izračunati uzorak po uzorak: lavež, zavijanje i šape na podlozi.
// Čista matematika bez Web Audija (vraća Float32Array), pa se može testirati u Nodeu.
// audio.js svaki zvuk izračuna jednom, spremi u međuspremnik i poslije ga samo pušta.
//
// Lavež: glasnice (niz impulsa s hrapavošću) + dah prolaze kroz „usta” psa. Usta se u
// 40 ms otvore i opet zatvore, pa se čuje „vau”, a ne pisak ili udarac.

export const SR = 32000;
const TAU = Math.PI * 2;

// mali ponovljivi generator slučajnih brojeva
export function slucajno(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

// vrijednost na izlomljenoj crti [[t, v], ...], glatko između točaka
export function crta(tocke, t) {
  if (t <= tocke[0][0]) return tocke[0][1];
  for (let i = 1; i < tocke.length; i++) {
    const [t1, v1] = tocke[i];
    if (t > t1) continue;
    const [t0, v0] = tocke[i - 1];
    const k = (t - t0) / (t1 - t0);
    return v0 + (v1 - v0) * k * k * (3 - 2 * k);
  }
  return tocke[tocke.length - 1][1];
}

// pojasni filtar čija se frekvencija smije mijenjati svaki uzorak (state variable)
export function pojas() {
  let lo = 0;
  let bp = 0;
  let g = 0;
  let k = 1;
  let i = 0;
  return (x, f, q) => {
    // usta se miču sporo: dovoljno je osvježiti filtar svakih 16 uzoraka
    if (i++ % 16 === 0) {
      g = Math.tan(Math.PI * Math.min(f, SR * 0.45) / SR);
      k = 1 / q;
    }
    const h = (x - (k + g) * bp - lo) / (1 + g * (g + k));
    const b = g * h + bp;
    bp = g * h + b;
    const l = g * b + lo;
    lo = g * b + l;
    return b * k; // vrh = 1
  };
}

export function nisko() {
  let y = 0;
  let zaF = -1;
  let k = 0;
  return (x, f) => {
    if (f !== zaF) {
      zaF = f;
      k = 1 - Math.exp((-TAU * f) / SR);
    }
    return (y += k * (x - y));
  };
}

function naVrh(d, vrh = 0.9) {
  let m = 0;
  for (const v of d) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < d.length; i++) d[i] *= vrh / m;
  return d;
}

// glas psa: visina, usta i jačina kao crte kroz vrijeme (0..dur)
function glas({ dur, rep = 0.12, visina, usta, jacina, dah, hrapavost, velicina, r }) {
  const n = Math.floor((dur + rep) * SR);
  const d = new Float32Array(n);
  const F = [pojas(), pojas(), pojas(), pojas()];
  const lp = nisko();
  const prsa = nisko();
  const pod = nisko();
  const pod2 = nisko();
  const cijev = velicina ** -0.55; // veći pas ima dužu njušku i dublja usta
  let faza = 0;
  let impuls = 1;
  let titraj = 1;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const amp = t < dur ? crta(jacina, t / dur) : 0;
    const f0 = crta(visina, Math.min(1, t / dur)) * titraj;
    faza += f0 / SR;
    if (faza >= 1) {
      faza -= 1;
      // svaki drugi impuls slabiji i malo pomaknut: hrapav, „pseći” glas
      impuls = impuls === 1 ? 1 - hrapavost * (0.7 + r() * 0.5) : 1;
      titraj = 1 + (r() - 0.5) * 0.05 * (0.3 + hrapavost);
    }
    // otvaranje i naglo zatvaranje glasnica
    const o = faza < 0.62 ? Math.sin((Math.PI * faza) / 0.62) ** 2 * (faza / 0.62) : 0;
    const izvor = (o * 2 - 0.42) * impuls * amp;
    const sum = (r() * 2 - 1) * crta(dah, Math.min(1, t / (dur + rep)));
    const x = izvor + sum * (0.35 + 0.65 * amp);
    const u = crta(usta, Math.min(1, t / dur)); // 0 zatvoreno, 1 otvoreno
    const y =
      F[0](x, (430 + 520 * u) * cijev, 3.2) * 1.0 +
      F[1](x, (950 + 750 * u) * cijev, 4) * (0.35 + 0.5 * u) +
      F[2](x, (2500 + 400 * u) * cijev, 4) * (0.2 + 0.7 * u) +
      F[3](x, 4300 * cijev, 4) * 0.4 * u;
    d[i] = Math.tanh((y + prsa(izvor, 260) * 0.5) * 2.2);
  }
  // malo zaobljeno na vrhu, da ne reže u slušalicama
  // i bez tutnjave ispod glasa
  for (let i = 0; i < n; i++) {
    const y = d[i] - pod(d[i], 110);
    d[i] = lp(y - pod2(y, 110), 7500);
  }
  // zvuk na otvorenom: par odraza od tla i kuća
  const out = new Float32Array(n + Math.floor(0.16 * SR));
  out.set(d);
  for (const [ms, k] of [[13, 0.16], [29, 0.1], [47, 0.07], [83, 0.045], [131, 0.025]]) {
    const o = Math.floor((ms / 1000) * SR);
    const f = nisko();
    for (let i = 0; i < n && i + o < out.length; i++) out[i + o] += f(d[i], 2200) * k;
  }
  // tihi rubovi, bez pucketanja
  for (let i = 0; i < 40; i++) out[i] *= i / 40;
  for (let i = 0; i < 400; i++) out[out.length - 1 - i] *= i / 400;
  return naVrh(out);
}

// visina glasa (Hz) po veličini psa: štene visoko, veliki pas duboko
export const visinaGlasa = (velicina) => 430 * Math.max(0.4, velicina) ** -1.15;

/** Jedan „vau”. velicina 1 = pas srednje veličine, inacica = mala razlika od laveža do laveža. */
export function lavez(velicina = 1, inacica = 0) {
  const r = slucajno(inacica * 77 + Math.round(velicina * 100) + 11);
  const f = visinaGlasa(velicina) * (0.94 + r() * 0.12);
  const dur = (0.15 + r() * 0.05) * Math.max(0.7, velicina) ** 0.5;
  return glas({
    dur,
    velicina,
    r,
    hrapavost: 0.32 + r() * 0.18,
    visina: [[0, f * 0.72], [0.22, f * 1.18], [0.5, f * 1.05], [1, f * 0.58]],
    usta: [[0, 0.05], [0.25, 0.95], [0.55, 0.85], [1, 0.1]],
    jacina: [[0, 0], [0.07, 0.85], [0.25, 1], [0.6, 0.7], [1, 0]],
    dah: [[0, 0.5], [0.12, 0.22], [0.5, 0.16], [0.7, 0.12], [1, 0]],
  });
}

/** Zavijanje: glas se polako digne, drži s blagim titrajem i spusti. */
export function zavijanje(velicina = 1, inacica = 0) {
  const r = slucajno(inacica * 131 + 29);
  const f = visinaGlasa(velicina) * (0.95 + r() * 0.1);
  const visina = [[0, f * 0.7], [0.18, f * 1.15]];
  for (let k = 0.24; k < 0.72; k += 0.05) visina.push([k, f * (1.2 + (visina.length % 2 ? 0.018 : -0.018))]);
  visina.push([0.8, f * 1.08], [1, f * 0.72]);
  return glas({
    dur: 1.7 + r() * 0.3,
    rep: 0.2,
    velicina,
    r,
    hrapavost: 0.04,
    visina,
    usta: [[0, 0.1], [0.2, 0.3], [0.6, 0.18], [1, 0.02]],
    jacina: [[0, 0], [0.12, 0.6], [0.3, 1], [0.7, 0.85], [1, 0]],
    dah: [[0, 0.05], [0.5, 0.03], [1, 0]],
  });
}

// ------------------------------------------------------------------ šape
// Šapa je mekana: prvo tupi dodir jastučića, pa tek malo podloge ispod nje.
// tup: visina i trajanje dodira; sloj: šum podloge [od Hz, do Hz, jačina, trajanje s];
// zrna: sitni pucketi (šljunak, lišće, snijeg); nokti: tiho kuckanje na tvrdom.
export const SAPE = {
  trava: { tup: [95, 0.05, 0.8], sloj: [500, 2200, 0.3, 0.09], zrna: 5, zrno: [1800, 0.1] },
  kamen: { tup: [130, 0.035, 0.9], sloj: [300, 1400, 0.22, 0.035], nokti: 0.13 },
  staza: { tup: [110, 0.045, 0.8], sloj: [500, 2400, 0.22, 0.07], zrna: 9, zrno: [2300, 0.16] },
  drvo: { tup: [165, 0.07, 1], sloj: [250, 1100, 0.2, 0.05], nokti: 0.1, supljina: 235 },
  blato: { tup: [80, 0.08, 0.9], sloj: [200, 900, 0.5, 0.13], mljac: 0.35 },
  lisce: { tup: [90, 0.05, 0.6], sloj: [900, 3400, 0.3, 0.12], zrna: 14, zrno: [2600, 0.22] },
  kukuruz: { tup: [90, 0.05, 0.6], sloj: [800, 3000, 0.34, 0.14], zrna: 10, zrno: [2200, 0.2] },
  spilja: { tup: [125, 0.04, 0.9], sloj: [300, 1300, 0.22, 0.05], nokti: 0.12 },
  voda: { tup: [120, 0.05, 0.4], sloj: [350, 1700, 0.6, 0.17], mljac: 0.6 },
  snijeg: { tup: [85, 0.07, 0.7], sloj: [500, 1900, 0.4, 0.13], zrna: 20, zrno: [1500, 0.16] },
  pijesak: { tup: [80, 0.06, 0.65], sloj: [500, 2600, 0.42, 0.14] },
};

/** Jedan dodir šape o podlogu. */
export function sapa(podloga = 'trava', inacica = 0) {
  const s = SAPE[podloga] || SAPE.trava;
  const r = slucajno(inacica * 911 + podloga.length * 37 + podloga.charCodeAt(0));
  const n = Math.floor(0.24 * SR);
  const d = new Float32Array(n);
  const [f0, tt, tv] = s.tup;
  const f = f0 * (0.88 + r() * 0.24);
  const [od, doo, sv, st] = s.sloj;
  const jak = 0.8 + r() * 0.4;
  const a = nisko();
  const a2 = nisko();
  const b = nisko();
  const mek = nisko();
  let faza = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const sum = r() * 2 - 1;
    // jastučić: kratak dubok dodir koji tone, uz tup šum kože
    faza += (f * (1 + 0.5 * Math.exp(-t / 0.012))) / SR;
    const napad = 1 - Math.exp(-t / 0.004);
    let y = Math.sin(TAU * faza) * tv * napad * Math.exp(-t / (tt * 0.5));
    y += mek(sum, 420) * 2.2 * tv * napad * Math.exp(-t / (tt * 0.45));
    if (s.supljina) y += Math.sin(TAU * s.supljina * (0.95 + 0.1 * jak) * t) * 0.3 * napad * Math.exp(-t / 0.035);
    // podloga: šum bez oštrih visina, raste pa pada
    const e = (1 - Math.exp(-t / 0.009)) * Math.exp(-t / (st * 0.4));
    const pod = a2(a(sum, doo), doo);
    y += (pod - b(pod, od)) * sv * jak * 2.4 * e;
    d[i] = y;
  }
  // sitna zrna rasuta unutar koraka
  const dodaj = (t0, frek, v, traj) => {
    const i0 = Math.floor(t0 * SR);
    const len = Math.min(n - i0, Math.floor(traj * 6 * SR));
    const p = r() * TAU;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      d[i0 + i] += Math.sin(TAU * frek * t + p) * v * (1 - Math.exp(-t / 0.0006)) * Math.exp(-t / traj);
    }
  };
  for (let k = 0; k < (s.zrna || 0); k++) dodaj(0.006 + r() * st, s.zrno[0] * (0.6 + r() * 0.9), s.zrno[1] * (0.3 + r() * 0.7), 0.0025);
  // nokti: jedva čujno, malo prije jastučića
  if (s.nokti) for (let k = 0; k < 2; k++) dodaj(0.002 + r() * 0.012, 2100 + r() * 900, s.nokti * (0.4 + r() * 0.6), 0.003);
  // blato i voda: mekani „mljac” koji klizne prema gore
  if (s.mljac) {
    let p = 0;
    const t0 = 0.03 + r() * 0.03;
    const od2 = 260 + r() * 120;
    for (let i = Math.floor(t0 * SR); i < n; i++) {
      const t = i / SR - t0;
      p += (od2 + 2600 * t) / SR;
      d[i] += Math.sin(TAU * p) * s.mljac * 0.4 * (1 - Math.exp(-t / 0.006)) * Math.exp(-t / 0.028);
    }
  }
  const kraj = Math.floor(0.03 * SR);
  for (let i = 0; i < kraj; i++) d[n - 1 - i] *= i / kraj;
  return naVrh(d, 0.8);
}

// Raspored šapa unutar jednog para koraka: [kašnjenje kao dio koraka, jačina]
// hod: prednja pa stražnja; trk: galop, tri brza dodira pa let
export const HOD = {
  walk: [[0, 1], [0.46, 0.7]],
  run: [[0, 1], [0.17, 0.8], [0.4, 0.9]],
};
