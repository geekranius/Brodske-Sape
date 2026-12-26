// Žamor ljudi: dvanaest „govornika” izgovara izmišljene slogove, svaki svojom visinom i tempom. Snimka
// od šest sekundi složi se jednom, u samoj igri, i vrti se u krug. Riječi se ne razaznaju, kao na trgu.
const SAMOGLASNICI = [[730, 1090], [530, 1840], [390, 1990], [570, 840], [440, 1020]];
const HARMONIKA = 14;

/** Uzorci jednog kanala žamora: Float32Array, glatko se spaja s početkom. sl = slučajni brojevi 0–1. */
export function slozi(sr, sekundi = 6, govornika = 6, sl = Math.random) {
  const N = Math.floor(sr * sekundi);
  const out = new Float32Array(N);
  for (let g = 0; g < govornika; g++) {
    const visina = g % 2 ? 175 + sl() * 70 : 98 + sl() * 45;
    const glas = 0.55 + sl() * 0.45;
    let t = sl() * 0.4;
    while (t < sekundi - 0.05) {
      if (sl() < 0.16) {
        t += 0.25 + sl() * 0.7; // predah
        continue;
      }
      const d = 0.09 + sl() * 0.13;
      const [f1, f2] = SAMOGLASNICI[Math.floor(sl() * 5)];
      const f = visina * (0.92 + sl() * 0.2);
      const klizi = (sl() - 0.55) * 0.25;
      const amp = [];
      for (let h = 1; h <= HARMONIKA; h++) {
        const x = f * h;
        amp.push((Math.exp(-(((x - f1) / 170) ** 2)) + 0.45 * Math.exp(-(((x - f2) / 260) ** 2)) + 0.05) / Math.sqrt(h));
      }
      const od = Math.floor(t * sr);
      const n = Math.floor(d * sr);
      let faza = 0;
      for (let i = 0; i < n; i++) {
        const u = i / n;
        faza += (2 * Math.PI * f * (1 + klizi * u)) / sr;
        let y = 0;
        for (let h = 0; h < HARMONIKA; h++) y += amp[h] * Math.sin(faza * (h + 1));
        out[(od + i) % N] += y * Math.sin(Math.PI * u) ** 0.7 * glas;
      }
      t += d + 0.015 + sl() * 0.05;
    }
  }
  let naj = 1e-6;
  for (const y of out) naj = Math.max(naj, Math.abs(y));
  for (let i = 0; i < N; i++) out[i] = (out[i] / naj) * 0.85;
  return out;
}
export function zamorBuffer(ctx) {
  const SR = 11025;
  const b = ctx.createBuffer(2, SR * 6, SR);
  for (let k = 0; k < 2; k++) b.copyToChannel(slozi(SR), k);
  return b;
}
