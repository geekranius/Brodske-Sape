// Male računice upravljanja, bez Three.js-a (da se mogu testirati).

// Jačina nagiba palice → dio brzine hoda. Do ruba (od 80 % nagiba) je puni hod, malo nagnuto je polako.
export function hodPoPalici(x, z) {
  const m = Math.min(1, Math.hypot(x, z));
  return m >= 0.8 ? 1 : Math.max(0.35, m / 0.8);
}

// Kamera koja sama dođe iza psa dok hoda palicom. Vraća koliko treba okrenuti yaw.
// Najbrže se okreće kad pas ide u stranu; kad ide prema kameri, stoji (inače bi se vrtjela u krug).
export function pratiKamera(yaw, ry, dt, brzina = 1) {
  let d = (ry + Math.PI - yaw) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  if (Math.abs(d) > 2.4) return 0;
  const korak = Math.sin(d) * 0.95 * brzina * dt;
  return Math.abs(korak) > Math.abs(d) ? d : korak;
}

// Palica za okretanje kamere: mali nagib = precizno, pun nagib = brzo.
export const krivulja = (v) => Math.sign(v) * (0.35 * Math.abs(v) + 0.65 * v * v);
