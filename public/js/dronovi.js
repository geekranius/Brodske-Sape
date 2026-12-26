// Predstava dronova: do 1800 svijetlih točaka koje se na nebu slažu u natpise, pse, pahulje, katedralu…
// Sve je jedan poziv crtanja. Slike su natpisi s platna ili skupine točaka koje se miču (pas trči).
// Nema praska ni bljeska: dronovi se tiho prelijevaju iz slike u sliku.
import * as THREE from 'three';

export const KOLIKO = { low: 520, medium: 850, high: 1400, ultra: 1800 };
export const SIRINA = 104; // širina neba koju slika smije zauzeti
const VISINA = 46;
const PI2 = Math.PI * 2;

const C = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const BIJELA = C(0xf4f8ff);
const ZLATO = C(0xffc94a);
const CRVENA = C(0xff3a3a);
const PLAVA = C(0x4aa8ff);
const ZELENA = C(0x4ade6a);
const ROZA = C(0xff7ac0);
const LJUB = C(0xb07aff);
const TOPLA = C(0xffa04a);

// ------------------------------------------------------------------ gradnja slika od točaka
// Slika je { p: [x, y, z…], c: [r, g, b…], anim?(t, izlaz) }. Mjere su u metrima, sredina je (0, 0).
class Slika {
  constructor() {
    this.p = [];
    this.c = [];
    this.d = []; // dio kojem točka pripada, za pokret
  }
  t(x, y, boja, z = 0, dio = 0) {
    this.p.push(x, y, z);
    this.c.push(...boja);
    this.d.push(dio);
  }
  crta(x1, y1, x2, y2, boja, razmak = 0.85, dio = 0) {
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / razmak));
    for (let i = 0; i <= n; i++) this.t(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, boja, 0, dio);
  }
  krug(x, y, rx, ry, boja, razmak = 0.85, od = 0, dok = PI2, dio = 0, kut = 0) {
    const n = Math.max(3, Math.round((((rx + ry) / 2) * Math.abs(dok - od)) / razmak));
    const c = Math.cos(kut);
    const s = Math.sin(kut);
    for (let i = 0; i < n; i++) {
      const a = od + ((dok - od) * i) / n;
      const u = Math.cos(a) * rx;
      const v = Math.sin(a) * ry;
      this.t(x + u * c - v * s, y + u * s + v * c, boja, 0, dio);
    }
  }
  puno(x, y, rx, ry, boja, razmak = 1.5, dio = 0, kut = 0) {
    for (let k = 1; k > 0.12; k -= razmak / Math.max(rx, ry)) this.krug(x, y, rx * k, ry * k, boja, razmak, 0, PI2, dio, kut);
  }
  lik(tocke, boja, razmak = 0.85, zatvori = true) {
    for (let i = 0; i < tocke.length - (zatvori ? 0 : 1); i++) this.crta(...tocke[i], ...tocke[(i + 1) % tocke.length], boja, razmak);
  }
  /** Glatka crta kroz točke (Catmull-Rom), s jednakim razmacima. */
  luk(tocke, boja, razmak = 0.8, zatvori = false, dio = 0) {
    const n = tocke.length;
    const T = (i) => tocke[zatvori ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
    let ost = 0;
    let [px, py] = tocke[0];
    this.t(px, py, boja, 0, dio);
    for (let i = 0; i < (zatvori ? n : n - 1); i++) for (let q = 1; q <= 24; q++) {
      const u = q / 24;
      const [x, y] = [0, 1].map((k) => {
        const [a, b, c, d] = [T(i - 1)[k], T(i)[k], T(i + 1)[k], T(i + 2)[k]];
        return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
      });
      ost += Math.hypot(x - px, y - py);
      [px, py] = [x, y];
      if (ost >= razmak) {
        this.t(x, y, boja, 0, dio);
        ost = 0;
      }
    }
  }
}

/** Natpis: točke ravnomjerno po slovima. Redci su odvojeni znakom |. */
function natpis(tekst, n) {
  const redci = tekst.split('|');
  const W = 560;
  const H = 150 * redci.length;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000';
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  let v = 140;
  x.font = `900 ${v}px Nunito, "Segoe UI", sans-serif`;
  while (v > 30 && redci.some((r) => x.measureText(r).width > W - 16)) {
    v -= 4;
    x.font = `900 ${v}px Nunito, "Segoe UI", sans-serif`;
  }
  const korakR = v * 1.02;
  redci.forEach((r, i) => x.fillText(r, W / 2, H / 2 + (i - (redci.length - 1) / 2) * korakR));
  const d = x.getImageData(0, 0, W, H).data;
  let puno = 0;
  for (let i = 0; i < W * H; i += 5) if (d[i * 4] > 128) puno++;
  const k = Math.max(2, Math.sqrt((puno * 5) / (n * 0.9)));
  const s = new Slika();
  const m = SIRINA / W;
  const PAR = [[C(0xffb020), C(0xffe27a)], [C(0x3a8cff), C(0x7ad8ff)], [C(0xff4aa0), C(0xffa0d8)]];
  for (let y = k / 2, r = 0; y < H; y += k, r++) for (let q = (r % 2) * k * 0.5 + k / 2; q < W; q += k) {
    if (d[(Math.floor(y) * W + Math.floor(q)) * 4] <= 128) continue;
    const red = Math.min(redci.length - 1, Math.max(0, Math.floor((y - H / 2) / korakR + redci.length / 2)));
    const [a, b] = PAR[redci.length === 1 ? 0 : red % 3];
    const u = q / W;
    s.t((q - W / 2) * m, (H / 2 - y) * m, a.map((z, i) => z + (b[i] - z) * u));
  }
  return s;
}

const slike = {
  /** Pas trči ulijevo-udesno: noge, uši i rep se miču. */
  pas() {
    const s = new Slika();
    const Z = C(0xffb050);
    const S = C(0xffe6b8);
    s.luk([[10, 8.4], [4, 7], [-5, 7.4], [-11.4, 6], [-13.6, 1.8], [-11.6, -2.6], [-6, -1.2], [0, -2.4], [6, -4], [11.4, -2.8], [13.8, 0.6], [15, 3.6]], Z, 0.6);
    s.luk([[10, 8.4], [11.6, 12.2], [15, 14.2], [18.4, 13.2], [20, 10.8], [24, 9.8], [25.2, 7.8], [23.4, 6], [18.6, 5.2], [15, 3.6]], Z, 0.6, false, 1);
    s.luk([[14.4, 13], [10.8, 13], [7.4, 10.4], [7, 7.6], [9.6, 7.4], [13.6, 10.2]], S, 0.6, true, 2);
    s.puno(24.8, 8.8, 1.1, 1, CRVENA, 0.6, 1);
    s.puno(17.4, 10.6, 0.9, 1.1, BIJELA, 0.6, 1);
    s.crta(20.6, 5.6, 21.6, 2.6, ROZA, 0.6, 1);
    s.crta(-12.5, 5, -20, 12, Z, 0.7, 3);
    s.crta(-12.5, 3.8, -20.6, 10.6, S, 0.8, 3);
    // četiri noge po dvije kosti
    [[9, 4], [6.4, 5], [-8, 6], [-10.6, 7]].forEach(([x, d], i) => {
      for (let q = 0; q <= 12; q++) for (const o of [-0.7, 0.7]) s.t(x + o, -2.4 - q * 0.86, i % 2 ? Z : S, 0, d);
    });
    // ogrlica s kuglicom
    s.luk([[9.6, 6.6], [12.4, 3.6], [15.4, 3]], CRVENA, 0.6);
    s.puno(14, 1.4, 1.1, 1.1, ZLATO, 0.7);
    const NOGE = { 4: [9, 0], 5: [6.4, 0.6], 6: [-8, Math.PI], 7: [-10.6, Math.PI + 0.6] };
    s.anim = (t, o) => {
      const f = t * 7.5;
      const skok = Math.abs(Math.sin(f / 2)) * 2.6;
      const put = Math.sin(t * 0.32) * 8;
      const strana = Math.cos(t * 0.32) >= 0 ? 1 : -1;
      for (let i = 0; i < s.d.length; i++) {
        let x = s.p[i * 3];
        let y = s.p[i * 3 + 1];
        const d = s.d[i];
        if (NOGE[d]) {
          const [bx, faza] = NOGE[d];
          const kut = Math.sin(f + faza) * 0.85;
          const l = -2.4 - y;
          const dolje = Math.min(l, 5.2);
          const ost = Math.max(0, l - 5.2);
          const k2 = kut + (d < 6 ? 1 : -1) * Math.max(0, Math.cos(f + faza)) * 0.9;
          const o2 = x - bx;
          x = bx + o2 + Math.sin(kut) * dolje + Math.sin(k2) * ost;
          y = -2.4 - Math.cos(kut) * dolje - Math.cos(k2) * ost;
        } else if (d === 1) y += Math.sin(f) * 0.6;
        else if (d === 2) {
          y += Math.sin(f) * 0.6 + (0.5 + 0.5 * Math.sin(f - 0.8)) * (14 - x) * 0.55;
        } else if (d === 3) y += Math.sin(t * 11) * (-12 - x) * 0.22;
        o[i * 3] = (x + put * strana) * strana;
        o[i * 3 + 1] = y + skok;
        o[i * 3 + 2] = 0;
      }
    };
    return s;
  },
  /** Dva psa njuškica uz njuškicu, a između njih raste srce. */
  dvapsa() {
    const s = new Slika();
    for (const [k, Z] of [[-1, C(0xffb050)], [1, C(0x8ec8ff)]]) {
      const L = (...l) => l.map(([x, y]) => [k * x, y]);
      // pas sjedi postrance: njuška, čelo, leđa, stražnjica, prednja noga i prsa
      s.luk(L([8, 5.6], [11, 7.8], [14.4, 8.8], [16.6, 12.4], [20.4, 13.8], [24, 11.8], [26.6, 6.5], [30.4, -1], [34.6, -9], [35.6, -15], [33, -19], [25, -19], [24, -17], [26.4, -15.6], [23.2, -11.5], [21.4, -17], [20, -19], [16.4, -19], [16, -17.2], [17.8, -15.4], [18, -8], [16.6, -2.6], [17, 1.4], [12.6, 2], [8.8, 3.2]), Z, 0.8, true);
      s.luk(L([26.4, -15.6], [26.6, -11], [30.4, -8.4]), Z, 0.9);
      s.luk(L([21, 12.4], [24.4, 10.6], [26, 5.4], [24.8, 1.6], [22.4, 2.6], [20.8, 7.6]), BIJELA, 0.8, true);
      s.luk(L([35.4, -15], [40, -13.6], [42.6, -9], [42, -4]), Z, 0.7, false, k > 0 ? 1 : 2);
      s.puno(k * 8.6, 5.6, 1.2, 1.1, CRVENA, 0.6);
      s.puno(k * 16.4, 8.6, 0.9, 1.1, BIJELA, 0.6);
      s.luk(L([16.9, 0.2], [21, -1], [28.4, 2.4]), k < 0 ? CRVENA : ZELENA, 0.6);
      s.puno(k * 19, -3, 1.2, 1.2, ZLATO, 0.7);
    }
    const od = s.d.length;
    for (let i = 0; i < 150; i++) {
      const a = (i / 150) * PI2;
      const x = 16 * Math.sin(a) ** 3;
      const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      for (const q of i % 3 ? [1] : [1, 0.7, 0.42]) s.t(x * q * 0.42, 15 + y * q * 0.42, CRVENA, 0, 5);
    }
    s.anim = (t, o) => {
      const b = 1 + Math.sin(t * 4.2) * 0.13;
      for (let i = 0; i < s.d.length; i++) {
        o[i * 3] = s.p[i * 3];
        o[i * 3 + 1] = s.p[i * 3 + 1];
        o[i * 3 + 2] = 0;
        if (i >= od) {
          o[i * 3] *= b;
          o[i * 3 + 1] = 15 + (s.p[i * 3 + 1] - 15) * b;
        } else if (s.d[i]) o[i * 3 + 1] += Math.sin(t * 9) * (Math.abs(s.p[i * 3]) - 35) * 0.22;
      }
    };
    return s;
  },
  sapa() {
    const s = new Slika();
    s.puno(0, -6, 11, 9, ZLATO, 1.25);
    for (const [x, y, k] of [[-13.5, 5.5, 0.35], [-5.4, 12.6, 0.1], [5.4, 12.6, -0.1], [13.5, 5.5, -0.35]]) s.puno(x, y, 3.9, 5.4, TOPLA, 1.15, 0, k);
    return s;
  },
  kost() {
    const s = new Slika();
    for (const y of [-2.6, 0, 2.6]) s.crta(-15, y, 15, y, BIJELA, 0.8);
    for (const k of [-1, 1]) for (const y of [-4.6, 4.6]) s.puno(k * 19, y, 5.6, 5.4, BIJELA, 1.2);
    s.anim = okret(s, 0.5);
    return s;
  },
  srce() {
    const s = new Slika();
    for (let q = 1; q > 0.1; q -= 0.075) {
      const n = Math.round(130 * q);
      const rub = q > 0.86;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI2;
        s.t(16 * Math.sin(a) ** 3 * q * 1.2, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * q * 1.2, rub && i % 5 < 2 ? BIJELA : CRVENA);
      }
    }
    // ogledalce i šećerne vitice licitara
    s.krug(0, 3, 4, 4, BIJELA, 0.6);
    s.puno(0, 3, 2.6, 2.6, C(0xbfe6ff), 0.9);
    for (const k of [-1, 1]) s.krug(k * 9.5, 5.4, 3, 3, BIJELA, 0.7, 0.6, 5.2);
    s.anim = puls(s, 3.4, 0.05);
    return s;
  },
  bor() {
    const s = new Slika();
    for (const [w, y, h] of [[16, -13, 12], [12.5, -4, 11], [9, 4.5, 10]]) {
      for (let q = 1; q > 0.05; q -= 0.13) s.lik([[-w * q, y], [w * q, y], [0, y + h * (0.3 + 0.7 * q)]], ZELENA, 1);
    }
    for (const x of [-1.6, 0, 1.6]) s.crta(x, -14, x, -18.5, TOPLA, 0.8);
    const K = [CRVENA, ZLATO, PLAVA, ROZA];
    for (let i = 0; i < 16; i++) {
      const u = i / 16;
      s.puno(Math.sin(i * 2.4) * 12 * (1 - u), -11 + u * 22, 1.15, 1.15, K[i % 4], 0.65);
    }
    zvijezda(s, 0, 17.4, 4, ZLATO, 0.6);
    return s;
  },
  zvijezda() {
    const s = new Slika();
    for (let q = 1; q > 0.12; q -= 0.12) zvijezda(s, 0, 0, 20 * q, q > 0.9 ? BIJELA : ZLATO, 1);
    s.anim = okret(s, 0.7);
    return s;
  },
  pahulja() {
    const s = new Slika();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const T = (r, o) => [Math.cos(a) * r - Math.sin(a) * o, Math.sin(a) * r + Math.cos(a) * o];
      s.crta(0, 0, ...T(21, 0), BIJELA, 0.6);
      for (const [r, l] of [[7, 3.4], [12, 5.2], [17, 3.4]]) for (const k of [-1, 1]) s.crta(...T(r, 0), ...T(r + l * 0.75, k * l), C(0xa8dcff), 0.6);
    }
    s.krug(0, 0, 4, 4, PLAVA, 0.6);
    s.anim = vrti(s, 0.35);
    return s;
  },
  zvono() {
    const s = new Slika();
    for (let q = 1; q > 0.1; q -= 0.12) s.lik([[-13, -10], [-9.5, -4], [-8, 6], [-4, 11.5], [0, 13], [4, 11.5], [8, 6], [9.5, -4], [13, -10]].map(([x, y]) => [x * q, (y - 1) * q + 1]), ZLATO, 1);
    s.puno(0, -13, 2.6, 2.4, TOPLA, 0.8);
    s.krug(0, 15.5, 2.6, 2.6, ZLATO, 0.6);
    for (const k of [-1, 1]) {
      s.crta(k * 1.5, 18, k * 10, 21.5, CRVENA, 0.7);
      s.crta(k * 10, 21.5, k * 9, 15.6, CRVENA, 0.7);
      s.crta(k * 9, 15.6, k * 1.5, 17.4, CRVENA, 0.7);
    }
    s.anim = (t, o) => {
      const a = Math.sin(t * 2.6) * 0.3;
      const c = Math.cos(a);
      const n = Math.sin(a);
      for (let i = 0; i < s.d.length; i++) {
        const x = s.p[i * 3];
        const y = s.p[i * 3 + 1] - 18;
        o[i * 3] = x * c - y * n;
        o[i * 3 + 1] = x * n + y * c + 18;
        o[i * 3 + 2] = 0;
      }
    };
    return s;
  },
  /** Zagrebačka katedrala s dva šiljka. */
  katedrala() {
    const s = new Slika();
    const K = C(0xffe2a8);
    for (const k of [-1, 1]) {
      s.lik([[k * 4.6, -18], [k * 4.6, 3], [k * 12, 3], [k * 12, -18]], K, 0.8);
      s.lik([[k * 4.6, 3], [k * 8.3, 22], [k * 12, 3]], K, 0.7);
      for (const y of [-10, -3]) s.crta(k * 4.6, y, k * 12, y, TOPLA, 0.9);
      for (const y of [6, 9.4, 12.8, 16]) s.crta(k * 8.3 - (22 - y) * 0.19, y, k * 8.3 + (22 - y) * 0.19, y, TOPLA, 0.9);
      s.crta(k * 8.3, 22, k * 8.3, 24.6, ZLATO, 0.6);
      s.crta(k * 8.3 - 1, 23.6, k * 8.3 + 1, 23.6, ZLATO, 0.6);
      for (const y of [-15, -7.4, 0]) s.puno(k * 8.3, y, 1.1, 1.9, PLAVA, 0.8);
    }
    s.lik([[-4.6, -2], [0, 6.5], [4.6, -2]], K, 0.8, false);
    s.krug(0, -4.6, 2.8, 2.8, ROZA, 0.6);
    s.krug(0, -4.6, 1.3, 1.3, PLAVA, 0.6);
    s.lik([[-2.6, -18], [-2.6, -13.5], [0, -10.4], [2.6, -13.5], [2.6, -18]], TOPLA, 0.7, false);
    s.crta(-15, -18.6, 15, -18.6, K, 0.9);
    return s;
  },
  /** Brodska Tvrđava: zvjezdasti bedem s vratima i zastavom. */
  tvrdava() {
    const s = new Slika();
    const Z = C(0xff9a5a);
    s.lik([[-30, -10], [-24, 0], [-14, 0], [-12, -3], [12, -3], [14, 0], [24, 0], [30, -10]], Z, 0.8);
    for (const y of [-7.4, -4.6]) s.crta(-27, y, 27, y, TOPLA, 1.5);
    s.lik([[-6, -10], [-6, 6], [6, 6], [6, -10]], ZLATO, 0.75);
    s.lik([[-7.4, 6], [0, 12.4], [7.4, 6]], CRVENA, 0.75);
    s.krug(0, -10, 3.4, 7, BIJELA, 0.7, 0, Math.PI);
    s.crta(0, 12.4, 0, 21, BIJELA, 0.7);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) s.t(1 + k * 1.15, 20.6 - r * 1.3, (r + k) % 2 ? BIJELA : CRVENA);
    for (let i = 0; i < 46; i++) s.t(-34 + i * 1.5, -14 + Math.sin(i * 0.7) * 0.9, PLAVA, 0, 1);
    s.anim = (t, o) => {
      for (let i = 0; i < s.d.length; i++) {
        o[i * 3] = s.p[i * 3];
        o[i * 3 + 1] = s.d[i] ? -14 + Math.sin(s.p[i * 3] * 0.46 + t * 2.4) * 1.1 : s.p[i * 3 + 1];
        o[i * 3 + 2] = 0;
      }
    };
    return s;
  },
  /** Plavi tramvaj koji se vozi nebom. */
  tramvaj() {
    const s = new Slika();
    for (const x of [-17, 0, 17]) {
      s.lik([[x - 7.8, -6], [x - 7.8, 8], [x + 7.8, 8], [x + 7.8, -6]], PLAVA, 0.75);
      s.crta(x - 7.8, 0, x + 7.8, 0, BIJELA, 0.9);
      for (const q of [-4.6, 0, 4.6]) s.lik([[x + q - 1.6, 1.6], [x + q - 1.6, 6], [x + q + 1.6, 6], [x + q + 1.6, 1.6]], ZLATO, 0.95);
      for (const q of [-4.4, 4.4]) s.krug(x + q, -7.4, 1.9, 1.9, BIJELA, 0.6);
    }
    s.lik([[-3, 8], [0, 12], [3, 8]], BIJELA, 0.8, false);
    s.crta(-34, 12.4, 34, 12.4, TOPLA, 1.8);
    s.crta(-34, -9.8, 34, -9.8, TOPLA, 1.5);
    s.anim = (t, o) => {
      const x = Math.sin(t * 0.55) * 11;
      for (let i = 0; i < s.d.length; i++) {
        const linija = s.p[i * 3 + 1] > 12.2 || s.p[i * 3 + 1] < -9.5;
        o[i * 3] = s.p[i * 3] + (linija ? 0 : x);
        o[i * 3 + 1] = s.p[i * 3 + 1] + (linija ? 0 : Math.sin(t * 9) * 0.12);
        o[i * 3 + 2] = 0;
      }
    };
    return s;
  },
  snjegovic() {
    const s = new Slika();
    s.puno(0, -11, 9, 8.4, BIJELA, 1.35);
    s.puno(0, 2.4, 6.6, 6.2, BIJELA, 1.3);
    s.puno(0, 12.4, 4.8, 4.6, BIJELA, 1.2);
    for (const k of [-1, 1]) {
      s.puno(k * 1.7, 13.6, 0.7, 0.8, PLAVA, 0.5);
      s.crta(k * 6, 4, k * 14, 9, TOPLA, 0.75, k > 0 ? 1 : 0);
    }
    s.crta(0, 12, 5, 11.2, TOPLA, 0.5);
    s.krug(0, 7.8, 5, 1.5, CRVENA, 0.6);
    s.crta(-6, 16.6, 6, 16.6, LJUB, 0.7);
    s.lik([[-3.6, 16.6], [-3.6, 22], [3.6, 22], [3.6, 16.6]], LJUB, 0.7);
    for (const y of [4.6, 1.4, -1.8]) s.puno(0, y, 0.7, 0.7, CRVENA, 0.5);
    s.anim = (t, o) => {
      for (let i = 0; i < s.d.length; i++) {
        const k = s.d[i] ? (s.p[i * 3] - 6) * Math.sin(t * 6) * 0.55 : 0;
        o[i * 3] = s.p[i * 3];
        o[i * 3 + 1] = s.p[i * 3 + 1] + k;
        o[i * 3 + 2] = 0;
      }
    };
    return s;
  },
  /** Djetelina s četiri lista, za sreću. */
  djetelina() {
    const s = new Slika();
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      for (let q = 1; q > 0.15; q -= 0.17) for (let i = 0; i < 56 * q; i++) {
        const u = (i / (56 * q)) * PI2;
        const x = 16 * Math.sin(u) ** 3 * 0.5 * q;
        const y = (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * 0.5 * q + 9.5;
        s.t(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a) + 3, q > 0.9 ? C(0xc8ffb0) : ZELENA);
      }
    }
    for (let i = 0; i < 22; i++) s.t(Math.sin(i * 0.09) * 5, 1 - i * 0.95, ZELENA);
    return s;
  },
  /** Sat kojem se kazaljke bliže ponoći. */
  sat() {
    const s = new Slika();
    s.krug(0, 0, 20, 20, ZLATO, 0.65);
    s.krug(0, 0, 21.4, 21.4, BIJELA, 0.9);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      s.crta(Math.sin(a) * 16, Math.cos(a) * 16, Math.sin(a) * 18.4, Math.cos(a) * 18.4, i % 3 ? BIJELA : CRVENA, 0.5);
    }
    s.puno(0, 0, 1.4, 1.4, CRVENA, 0.5);
    for (const o of [-0.45, 0.45]) {
      for (let r = 1; r < 9; r += 0.7) s.t(o, r, BIJELA, 0, 1);
      for (let r = 1; r < 15; r += 0.7) s.t(o, r, PLAVA, 0, 2);
    }
    s.anim = (t, o) => {
      const fali = Math.max(0, 1 - t / 22);
      for (let i = 0; i < s.d.length; i++) {
        const a = s.d[i] === 1 ? -fali * 0.5 : s.d[i] === 2 ? -fali * PI2 : 0;
        const x = s.p[i * 3];
        const y = s.p[i * 3 + 1];
        o[i * 3] = x * Math.cos(a) + y * Math.sin(a);
        o[i * 3 + 1] = y * Math.cos(a) - x * Math.sin(a);
        o[i * 3 + 2] = 0;
      }
    };
    return s;
  },
  /** Hrvatske kockice koje se valjaju kao zastava. */
  kocke() {
    const s = new Slika();
    for (let r = 0; r < 6; r++) for (let k = 0; k < 12; k++) {
      const b = (r + k) % 2 ? BIJELA : CRVENA;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s.t(-27.5 + k * 5 + (i - 1) * 1.45, 12.5 - r * 5 + (j - 1) * 1.45, b);
    }
    s.anim = (t, o) => {
      for (let i = 0; i < s.d.length; i++) {
        const x = s.p[i * 3];
        o[i * 3] = x;
        o[i * 3 + 1] = s.p[i * 3 + 1] + Math.sin(x * 0.16 - t * 2.6) * 1.9;
        o[i * 3 + 2] = Math.cos(x * 0.16 - t * 2.6) * 3;
      }
    };
    return s;
  },
  /** Zlatna spirala koja se okreće: početak i kraj predstave. */
  spirala(n) {
    const s = new Slika();
    const N = Math.round(n * 0.8);
    for (let i = 0; i < N; i++) {
      const krak = i % 4;
      const u = Math.sqrt(i / N);
      const a = u * 5.4 + (krak * Math.PI) / 2;
      const b = [ZLATO, PLAVA, ROZA, ZELENA][krak];
      s.t(Math.cos(a) * u * 34, Math.sin(a) * u * 15, b, Math.sin(a) * u * 26, 0);
    }
    s.anim = (t, o) => {
      const c = Math.cos(t * 0.6);
      const n2 = Math.sin(t * 0.6);
      for (let i = 0; i < s.d.length; i++) {
        const x = s.p[i * 3];
        const z = s.p[i * 3 + 2];
        const u = x * c - z * n2;
        const v = x * n2 + z * c;
        o[i * 3] = u;
        o[i * 3 + 1] = v * 0.42 + Math.sin(t * 1.5 + u * 0.12) * 2;
        o[i * 3 + 2] = v;
      }
    };
    return s;
  },
};
function zvijezda(s, x, y, r, boja, razmak) {
  const l = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI2 + Math.PI / 2;
    const q = i % 2 ? r * 0.45 : r;
    l.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
  }
  s.lik(l, boja, razmak);
}
/** Okret oko uspravne osi, vrtnja u ravnini i puls. */
const okret = (s, v) => (t, o) => {
  const c = Math.cos(Math.sin(t * v) * 1.1);
  const n = Math.sin(Math.sin(t * v) * 1.1);
  for (let i = 0; i < s.d.length; i++) {
    o[i * 3] = s.p[i * 3] * c;
    o[i * 3 + 1] = s.p[i * 3 + 1];
    o[i * 3 + 2] = s.p[i * 3] * n;
  }
};
const vrti = (s, v) => (t, o) => {
  const c = Math.cos(t * v);
  const n = Math.sin(t * v);
  for (let i = 0; i < s.d.length; i++) {
    o[i * 3] = s.p[i * 3] * c - s.p[i * 3 + 1] * n;
    o[i * 3 + 1] = s.p[i * 3] * n + s.p[i * 3 + 1] * c;
    o[i * 3 + 2] = 0;
  }
};
const puls = (s, v, jak) => (t, o) => {
  const k = 1 + Math.sin(t * v) * jak;
  for (let i = 0; i < s.d.length * 3; i++) o[i] = s.p[i] * k;
};

// koliko se koja slika poveća da ispuni nebo
const VELICINA = { pas: 1.5, kost: 1.45, srce: 1.2, sapa: 1.3, bor: 1.15, pahulja: 1.15, zvono: 1.15, zvijezda: 1.15, tvrdava: 1.2, tramvaj: 1.3, djetelina: 1.1, kocke: 1.4 };
const velicina = (ime) => (ime.startsWith('t:') ? (ime.length < 5 ? 1.7 : 1) : VELICINA[ime] || 1);

const gotove = new Map();
/** Slika po imenu, prilagođena broju dronova: { n, p, c, anim }. */
export function napraviSliku(ime, n) {
  const kljuc = `${ime}|${n}`;
  if (gotove.has(kljuc)) return gotove.get(kljuc);
  const s = ime.startsWith('t:') ? natpis(ime.slice(2), n) : (slike[ime] || slike.zvijezda)(n);
  let koliko = s.d.length;
  if (koliko > n) {
    // previše točaka za ovaj uređaj: ravnomjerno izostavi višak
    const r = new Slika();
    const zadrzi = [];
    for (let i = 0; i < n; i++) zadrzi.push(Math.floor((i * koliko) / n));
    for (const i of zadrzi) r.t(s.p[i * 3], s.p[i * 3 + 1], s.c.slice(i * 3, i * 3 + 3), s.p[i * 3 + 2], s.d[i]);
    if (s.anim) {
      const sve = new Float32Array(koliko * 3);
      r.anim = (t, o) => {
        s.anim(t, sve);
        zadrzi.forEach((i, k) => {
          o[k * 3] = sve[i * 3];
          o[k * 3 + 1] = sve[i * 3 + 1];
          o[k * 3 + 2] = sve[i * 3 + 2];
        });
      };
    }
    koliko = n;
    gotove.set(kljuc, { k: velicina(ime), n: koliko, p: r.p, c: r.c, anim: r.anim });
  } else gotove.set(kljuc, { k: velicina(ime), n: koliko, p: s.p, c: s.c, anim: s.anim });
  if (gotove.size > 14) gotove.delete(gotove.keys().next().value);
  return gotove.get(kljuc);
}
export const IMENA_SLIKA = Object.keys(slike);

const PRIJELAZ = 2.6;
export class Dronovi {
  constructor(n) {
    this.n = n;
    this.grupa = new THREE.Group();
    this.grupa.name = 'dronovi';
    this.poz = new Float32Array(n * 3);
    this.boja = new Float32Array(n * 3);
    this.jako = new Float32Array(n);
    this.od = new Float32Array(n * 3);
    this.odB = new Float32Array(n * 3);
    this.odJ = new Float32Array(n);
    this.cilj = new Float32Array(n * 3);
    this.f = new Float32Array(n); // svakom dronu njegova mrvica kašnjenja
    for (let i = 0; i < n; i++) {
      this.f[i] = ((i * 7919) % 1000) / 1000;
      const a = i * 2.4;
      this.poz[i * 3] = Math.cos(a) * 40;
      this.poz[i * 3 + 1] = -52 + (i % 7);
      this.poz[i * 3 + 2] = Math.sin(a) * 12;
    }
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(this.poz, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('boja', new THREE.BufferAttribute(this.boja, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('jako', new THREE.BufferAttribute(this.jako, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uVis: { value: 400 }, uVel: { value: 1.9 * Math.sqrt(1400 / n) ** 0.7 }, uOkvir: { value: 1 } },
      vertexShader: `attribute vec3 boja; attribute float jako; varying vec4 vB; uniform float uVis; uniform float uVel;
void main() { vB = vec4( boja, jako ); vec4 m = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * m;
gl_PointSize = max( 2.2, uVel * length( modelViewMatrix[ 0 ].xyz ) * uVis * projectionMatrix[ 1 ][ 1 ] / -m.z ); }`,
      fragmentShader: `varying vec4 vB;
void main() { float r = length( gl_PointCoord - 0.5 ) * 2.0; if ( r > 1.0 ) discard;
float j = exp( -r * r * 5.0 ) * 0.75 + smoothstep( 0.42, 0.12, r );
gl_FragColor = vec4( mix( vB.rgb, vec3( 1.0 ), smoothstep( 0.26, 0.0, r ) * 0.45 ) * vB.a * j * 1.25, 1.0 );
#include <colorspace_fragment>
}`,
    });
    // na malom zaslonu svjetla se dodiruju: uzmi jače umjesto zbroja, da boje ne pobijele
    if (n <= KOLIKO.medium) Object.assign(this.mat, { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    const o = (this.tocke = new THREE.Points(g, this.mat));
    o.frustumCulled = false;
    o.renderOrder = 4;
    const v = new THREE.Vector2();
    o.onBeforeRender = (r) => {
      const rt = r.getRenderTarget();
      this.mat.uniforms.uVis.value = (rt ? rt.height : r.getDrawingBufferSize(v).y) / 2;
    };
    this.grupa.add(o);
    this.ime = '';
  }

  /** ime = slika, t = koliko je već na nebu (s), traje = koliko će biti, sat = za titranje */
  update(ime, t, traje, sat) {
    const { n, poz, boja, jako, f } = this;
    if (ime !== this.ime) {
      this.ime = ime;
      this.od.set(poz);
      this.odB.set(boja);
      this.odJ.set(jako);
      this.slika = ime ? napraviSliku(ime, n) : null;
      this.pocetak = sat - Math.min(t, 0.4);
    }
    const s = this.slika;
    const kratko = traje <= 1.2;
    const prijelaz = kratko ? 0.38 : Math.min(PRIJELAZ, traje * 0.45);
    const p = (sat - this.pocetak) / prijelaz;
    if (s?.anim) s.anim(t, this.cilj);
    const c = s?.anim ? this.cilj : s?.p;
    const k = s?.k || 1;
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      const ima = s && i < s.n;
      const u = Math.max(0, Math.min(1, kratko ? p : p * 1.45 - f[i] * 0.45));
      const e = u * u * (3 - 2 * u);
      // dron koji ne treba tiho se spusti ispod slike i ugasi
      const cx = ima ? c[j] * k : this.od[j] * 0.8;
      const cy = ima ? c[j + 1] * k : -VISINA;
      const cz = ima ? (c[j + 2] || 0) * k : 0;
      const luk = Math.sin(e * Math.PI) * (kratko ? 0 : 5 * (f[i] - 0.5));
      poz[j] = this.od[j] + (cx - this.od[j]) * e + Math.sin(sat * 1.3 + i) * 0.07;
      poz[j + 1] = this.od[j + 1] + (cy - this.od[j + 1]) * e + Math.cos(sat * 1.1 + i * 1.7) * 0.07;
      poz[j + 2] = this.od[j + 2] + (cz - this.od[j + 2]) * e + luk * 2;
      for (let q = 0; q < 3; q++) boja[j + q] = this.odB[j + q] + ((ima ? s.c[j + q] : 0.6) - this.odB[j + q]) * e;
      jako[i] = (this.odJ[i] + ((ima ? 1 : 0) - this.odJ[i]) * e) * (0.88 + 0.12 * Math.sin(sat * 3 + i * 2.1));
    }
    for (const a of ['position', 'boja', 'jako']) this.geo.attributes[a].needsUpdate = true;
  }

  dispose() {
    this.grupa.removeFromParent();
    this.geo.dispose();
    this.mat.dispose();
  }
}
