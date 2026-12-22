// Prave snimke pasa i podloga u jednoj datoteci (zvuk/pas.mp3, ~170 KB): [početak s, trajanje s].
// Sve su CC0 (javno dobro); popis autora i izvora je u public/zvuk/IZVORI.md.
export const SNIMKE = {
  lavez_stene: [[0.1, 0.18], [0.38, 0.185], [0.665, 0.2]],
  lavez_mali: [[0.965, 0.355], [1.42, 0.335]],
  lavez_srednji: [[1.855, 0.31], [2.265, 0.31], [2.675, 0.325], [3.1, 0.295], [3.495, 0.305]],
  lavez_veliki: [[3.9, 0.245], [4.245, 0.25], [4.595, 0.28], [4.975, 0.3], [5.375, 0.29]],
  zavijanje: [[5.765, 2.78]],
  sapa_trava: [[8.645, 0.24], [8.985, 0.24], [9.325, 0.24], [9.665, 0.24]],
  sapa_pijesak: [[10.005, 0.24], [10.345, 0.24], [10.685, 0.24], [11.025, 0.24]],
  sapa_staza: [[11.365, 0.24], [11.705, 0.24], [12.045, 0.24], [12.385, 0.24]],
  sapa_blato: [[12.725, 0.24], [13.065, 0.24], [13.405, 0.24], [13.745, 0.24]],
  sapa_lisce: [[14.085, 0.24], [14.425, 0.24], [14.765, 0.24], [15.105, 0.24]],
  sapa_snijeg: [[15.445, 0.24], [15.785, 0.24], [16.125, 0.24], [16.465, 0.24]],
};

// koji pas laje po veličini: do = najveća veličina, ref = veličina psa sa snimke
const PSI = [
  { ime: 'lavez_stene', do: 0.65, ref: 0.5 },
  { ime: 'lavez_mali', do: 0.85, ref: 0.75 },
  { ime: 'lavez_srednji', do: 1.06, ref: 0.97 },
  { ime: 'lavez_veliki', do: Infinity, ref: 1.15 },
];

/** Snimka za psa ove veličine i brzina puštanja (malo manji pas laje malo više). */
export function glasPsa(velicina = 1) {
  const p = PSI.find((x) => velicina <= x.do) || PSI[2];
  return { ime: p.ime, brzina: Math.max(0.85, Math.min(1.18, (p.ref / Math.max(0.3, velicina)) ** 0.4)) };
}

/** Izreže isječke; MP3 na nekim uređajima kasni pa se početak nađe po zvuku, ne po satu. */
export function izrezi(d, sr, [poc, traj]) {
  const a = Math.max(0, Math.floor((poc - 0.01) * sr));
  const b = Math.min(d.length, Math.ceil((poc + traj + 0.07) * sr));
  let vrh = 0;
  for (let i = a; i < b; i++) vrh = Math.max(vrh, Math.abs(d[i]));
  let i0 = a;
  while (i0 < b && Math.abs(d[i0]) < vrh * 0.04) i0++;
  i0 = Math.max(a, i0 - Math.floor(0.003 * sr));
  const out = d.slice(i0, Math.min(b, i0 + Math.ceil((traj + 0.01) * sr)));
  const rub = Math.min(out.length >> 2, Math.floor(0.002 * sr));
  for (let i = 0; i < rub; i++) {
    out[i] *= i / rub;
    out[out.length - 1 - i] *= i / rub;
  }
  return out;
}
