// Slike (natpisi, ploče, fasade) kraja iz kojeg pas ode ostale bi u memoriji grafike dok se igra
// ne zatvori. Mobitel tada ostane bez memorije i oduzme igri sliku. Ovdje se oslobode, a kad se
// pas vrati, preglednik ih ponovno preda grafici iz istog platna.
const slikeU = (korijen, u = new Set()) => {
  korijen?.traverse((o) => {
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m) continue;
      for (const k of ['map', 'alphaMap', 'emissiveMap']) if (m[k]?.isCanvasTexture) u.add(m[k]);
    }
  });
  return u;
};

/** Oslobodi slike kraja `stari` koje ne trebaju ništa od onoga što se sada vidi. Vraća koliko ih je. */
export function oslobodiKraj(scena, stari) {
  const treba = new Set();
  for (const c of scena.children) if (c.visible && c !== stari) slikeU(c, treba);
  let n = 0;
  for (const t of slikeU(stari)) {
    if (treba.has(t)) continue;
    t.dispose();
    n++;
  }
  return n;
}
