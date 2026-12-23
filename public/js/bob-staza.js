// Bob staza na Papuku: duga ledena staza od grebena do doline, uz istočni rub planine.
// Čista matematika bez Three.js: dijele je svijet, vožnja i testovi.
//  • tlocrt: zavoji lijevo-desno i tri velika kruga (staza prođe sama ispod sebe)
//  • visina: uvijek iznad snijega i uvijek nizbrdo, složena od cilja prema startu
import { teren } from './papuk-teren.js';

export const BOB = {
  x: 106, // os staze
  zStart: -64,
  zCilj: 116,
  val: 4, // koliko zavoji idu lijevo i desno (m)
  duljinaVala: 32,
  krugovi: [-34, 14, 62], // gdje su veliki krugovi (z): uvijek na vrhu zavoja, okrenuti prema sredini
  r: 5, // polumjer velikog kruga
  pol: 1.5, // pola širine žlijeba
  korak: 1, // razmak točaka (m)
  pad: 0.045, // najmanji nagib
  padKruga: 0.12, // u krugu strmije, da ispod gornjeg dijela ima mjesta
  iznad: 0.7, // led je barem ovoliko iznad snijega
};

function tlocrt() {
  const B = BOB;
  const out = [];
  let i = 0;
  const xNa = (z) => B.x + B.val * Math.cos(((z - B.krugovi[0]) / B.duljinaVala) * Math.PI * 2);
  for (let z = B.zStart; z <= B.zCilj; z += 0.25) {
    out.push([xNa(z), z, 0]);
    if (i < B.krugovi.length && z >= B.krugovi[i]) {
      // puni krug: kreće i završava u smjeru staze, pa nema loma
      const smjer = Math.atan2(xNa(z + 0.05) - xNa(z - 0.05), 0.1);
      const s = i % 2 ? 1 : -1;
      const x0 = xNa(z);
      const cx = x0 + Math.cos(smjer) * B.r * s;
      const cz = z - Math.sin(smjer) * B.r * s;
      const n = 150;
      for (let k = 1; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const dx = x0 - cx;
        const dz = z - cz;
        const c = Math.cos(a * s);
        const q = Math.sin(a * s);
        out.push([cx + dx * c + dz * q, cz - dx * q + dz * c, 1]);
      }
      i++;
    }
  }
  return out;
}

let staza = null;
/** Točke staze na svaki metar: { x, y, z, h (smjer), k (zavoj, 1/m), krug, s }. */
export function bobStaza() {
  if (staza) return staza;
  const g = tlocrt();
  const pts = [];
  let ostatak = 0;
  for (let i = 0; i < g.length - 1; i++) {
    const [ax, az, ak] = g[i];
    const [bx, bz] = g[i + 1];
    const L = Math.hypot(bx - ax, bz - az);
    let d = ostatak;
    for (; d < L; d += BOB.korak) pts.push({ x: ax + ((bx - ax) * d) / L, z: az + ((bz - az) * d) / L, krug: !!ak });
    ostatak = d - L;
  }
  const n = pts.length;
  // visina od cilja prema startu
  for (let i = n - 1; i >= 0; i--) {
    const p = pts[i];
    let tlo = -Infinity;
    for (const dx of [-2, 0, 2]) for (const dz of [-2, 0, 2]) tlo = Math.max(tlo, teren(p.x + dx, p.z + dz));
    p.y = i === n - 1 ? tlo + BOB.iznad : Math.max(tlo + BOB.iznad, pts[i + 1].y + (p.krug ? BOB.padKruga : BOB.pad) * BOB.korak);
  }
  // zagladi lomove (prosjek po 9 m), pa zavoji i nagibi teku mekano
  const y = pts.map((p) => p.y);
  pts.forEach((p, i) => {
    let zbroj = 0;
    let m = 0;
    for (let k = Math.max(0, i - 4); k <= Math.min(n - 1, i + 4); k++) {
      zbroj += y[k];
      m++;
    }
    p.y = zbroj / m;
    p.s = i * BOB.korak;
  });
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    p.h = Math.atan2(b.x - a.x, b.z - a.z);
  });
  const sirov = pts.map((p, i) => {
    let d = pts[Math.min(n - 1, i + 2)].h - pts[Math.max(0, i - 2)].h;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d / (4 * BOB.korak);
  });
  pts.forEach((p, i) => {
    let zbroj = 0;
    let m = 0;
    for (let k = Math.max(0, i - 3); k <= Math.min(n - 1, i + 3); k++) {
      zbroj += sirov[k];
      m++;
    }
    p.k = zbroj / m;
  });
  staza = { pts, duljina: (n - 1) * BOB.korak };
  return staza;
}

/** Mjesto na stazi: s metara od starta, u = lijevo-desno (m, + je lijevo gledano nizbrdo). */
export function bobTocka(s, u = 0, out = {}) {
  const { pts, duljina } = bobStaza();
  const q = Math.min(duljina - 1e-6, Math.max(0, s)) / BOB.korak;
  const i = Math.floor(q);
  const f = q - i;
  const a = pts[i];
  const b = pts[i + 1];
  let dh = b.h - a.h;
  while (dh > Math.PI) dh -= Math.PI * 2;
  while (dh < -Math.PI) dh += Math.PI * 2;
  out.h = a.h + dh * f;
  out.k = a.k + (b.k - a.k) * f;
  out.nagib = (a.y - b.y) / BOB.korak;
  // žlijeb je okrugao: uz rub se bob popne
  out.x = a.x + (b.x - a.x) * f + Math.cos(out.h) * u;
  out.z = a.z + (b.z - a.z) * f - Math.sin(out.h) * u;
  out.y = a.y + (b.y - a.y) * f + 0.32 * u * u;
  return out;
}

/** Je li mjesto ispod ili uz bob stazu (šuma i kamenje tu ne rastu). */
export function uzBobStazu(x, z, pad = 3) {
  const { pts } = bobStaza();
  for (let i = 0; i < pts.length; i += 2) if ((pts[i].x - x) ** 2 + (pts[i].z - z) ** 2 < pad * pad) return true;
  return false;
}
