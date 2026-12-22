// Mostovi za pse preko voda Divljine: podaci i visine. Čista matematika bez Three.js.
// Svaki most ide od kopna do kopna (ili do otoka), a visina se sama prilagodi obali.

export const MOSTOVI = [
  { id: 'zrcalo_s', ime: 'Most na otočić', t: [[44, 104], [31, 146]] },
  { id: 'zrcalo_j', ime: 'Most na otočić', t: [[30, 154], [34, 191]] },
  { id: 'potok_mlin', ime: 'Mlinski most', t: [[37, 40], [54, 48]] },
  { id: 'potok_usce', ime: 'Most kod ušća', t: [[15, 86], [32, 92]] },
  { id: 'svjetionik', ime: 'Most do svjetionika', t: [[-53.3, 506.2], [-60, 518]], y0: 2.14 }, // počinje na peronu postaje Svjetionik,
  { id: 'zapad', ime: 'Dugi most', t: [[-81, 536], [-150, 552], [-232, 556]] },
  { id: 'galebovi', ime: 'Galebov most', t: [[-56, 540], [10, 572], [88, 610]] },
  { id: 'lada', ime: 'Gusarski most', t: [[92, 634], [54, 660], [11, 674]] },
  { id: 'jug', ime: 'Južni most', t: [[-4, 687], [-14, 720], [-14, 757]] },
  { id: 'istok', ime: 'Istočni most', t: [[121, 612], [170, 592], [236, 588]] },
  { id: 'oaza', ime: 'Most u oazi', t: [[546, 406], [570, 455]] },
];
export const MOST_SIRINA = 3.2;
const VISINA = 1.25; // daske nad vodom (m)

/** Točke mosta svakih oko 2 m: [{ x, y, z, sx, sz }], y = gornja strana dasaka. */
export function tockeMosta(M, visinaTla) {
  const out = [];
  let L = 0;
  for (let i = 1; i < M.t.length; i++) L += Math.hypot(M.t[i][0] - M.t[i - 1][0], M.t[i][1] - M.t[i - 1][1]);
  const n = Math.max(3, Math.round(L / 2));
  const [a, b] = [M.t[0], M.t[M.t.length - 1]];
  const ya = (M.y0 ?? visinaTla(...a)) + 0.1;
  const yb = (M.y1 ?? visinaTla(...b)) + 0.1;
  for (let i = 0; i <= n; i++) {
    let s = (i / n) * L;
    let k = 1;
    let d;
    while ((d = Math.hypot(M.t[k][0] - M.t[k - 1][0], M.t[k][1] - M.t[k - 1][1])) < s - 1e-6) {
      s -= d;
      k++;
    }
    const [ax, az] = M.t[k - 1];
    const [bx, bz] = M.t[k];
    const sx = (bx - ax) / d;
    const sz = (bz - az) / d;
    const u = i / n;
    // s obale se blago popne na visinu dasaka i na kraju spusti
    const uz = Math.min(1, (u * L) / 7);
    const niz = Math.min(1, ((1 - u) * L) / 7);
    const m = Math.min(uz, niz);
    const g = m * m * (3 - 2 * m);
    const obala = ya + (yb - ya) * u;
    out.push({ x: ax + sx * s, z: az + sz * s, y: obala + (Math.max(obala, VISINA) + 0.35 * Math.sin(Math.PI * u) - obala) * g, sx, sz });
  }
  return out;
}

const TOCKE = MOSTOVI.map(({ t }) => {
  const xs = t.map((p) => p[0]);
  const zs = t.map((p) => p[1]);
  return { t, k: [Math.min(...xs) - 9, Math.max(...xs) + 9, Math.min(...zs) - 9, Math.max(...zs) + 9] };
});
/** Udaljenost do najbližeg mosta (najviše 9). */
export function mostUdaljenost(x, z) {
  let naj = 81;
  for (const { t, k } of TOCKE) if (x > k[0] && x < k[1] && z > k[2] && z < k[3]) for (let i = 1; i < t.length; i++) {
    const [ax, az] = t[i - 1];
    const dx = t[i][0] - ax;
    const dz = t[i][1] - az;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    naj = Math.min(naj, (x - ax - dx * u) ** 2 + (z - az - dz * u) ** 2);
  }
  return Math.sqrt(naj);
}
/** Je li (x, z) na nekom mostu za pse (njuška tada smije voditi preko vode). */
export const naMostu = (x, z) => mostUdaljenost(x, z) < MOST_SIRINA / 2;
