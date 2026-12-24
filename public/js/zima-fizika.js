import { LED } from './papuk-teren.js';

// Fizika zimskih sportova bez Three.js (dijele je igra i testovi s botom):
//  • sanjke: brzinu daje nagib brijega, pas upravlja smjerom, okretanje na drugu stranu koči
//  • led: klizanje s malim trenjem (zalet traje, kočenje traje)
//  • odskok: koliko pas poleti na pragu skakaonice

import { brojkeVozila } from './vozila-podaci.js';

export const SANJKE = {
  g: 15, // koliko nagib ubrzava (arkadno, da je zabavno)
  trenje: 0.45,
  otpor: 0.016,
  maks: 17, // najveća brzina običnog psa (m/s), raste s brzinom psa
  okret: 2.9, // rad/s pri maloj brzini
  gura: 3.2, // na ravnom pas se odgurne šapama
  koci: 11, // kočnica (drži Skok ili palicu unatrag)
  brzinaMax: 1.6, // jako brz pas (oprema, stablo, dev lik) ne smije sanjkama postati neupravljiv
  polako: 6, // šuljanje: sanjke ne idu brže od ovoga (m/s)
  let: 1, // koliko brzo sanjke padaju sa skakaonice (LET_G)
};

function kut(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** Jedan korak vožnje sanjkama. s = { v, h } (brzina i smjer, h = atan2(dx, dz)). Vraća { vx, vz }.
 *  opt.koci = kočnica (drži Skok), opt.polako = šuljanje (sanjke ne idu brže od SANJKE.polako),
 *  opt.model = sanjke iz garaže. */
export function korakSanjki(s, x, z, ulaz, dt, tlo, brzina = 1, opt = {}) {
  const C = brojkeVozila('sanjke', opt.model, SANJKE);
  brzina = Math.min(brzina, C.brzinaMax);
  let koci = !!opt.koci;
  if (ulaz) {
    const zeljeni = Math.atan2(ulaz.x, ulaz.z);
    const d = kut(zeljeni - s.h);
    if (Math.abs(d) > 2.3 && s.v > 2) koci = true; // palica unatrag = kočnica
    else {
      const max = (C.okret / (1 + s.v / 14)) * dt;
      const k = Math.max(-max, Math.min(max, d));
      s.h = kut(s.h + k);
      s.v -= Math.abs(k) * s.v * 0.1; // oštar zavoj malo uspori
    }
  }
  const fx = Math.sin(s.h);
  const fz = Math.cos(s.h);
  const nagib = (tlo(x - fx * 0.9, z - fz * 0.9) - tlo(x + fx * 0.9, z + fz * 0.9)) / 1.8; // > 0 nizbrdo
  let a = C.g * nagib * brzina - C.trenje - C.otpor * s.v * s.v;
  if (ulaz && !koci && s.v < 4.5 * brzina) a += C.gura * brzina;
  if (koci || (opt.polako && s.v > C.polako)) a -= C.koci;
  const maks = opt.polako ? Math.max(C.polako, Math.min(C.maks * brzina, s.v)) : C.maks * brzina;
  s.v = Math.max(0, Math.min(maks, s.v + a * dt));
  return { vx: fx * s.v, vz: fz * s.v };
}

export const LED_FIZ = { ubrzanje: 9, trenje: 0.55, maks: 10.5, brzinaMax: 1.6, polako: 3.5 };
/** Klizanje: s = { vx, vz }. ulaz = smjer palice (ili null). opt.polako = šuljanje (sporo i precizno). */
export function korakLeda(s, ulaz, dt, brzina = 1, opt = {}) {
  const C = LED_FIZ;
  brzina = Math.min(brzina, C.brzinaMax);
  if (ulaz) {
    s.vx += ulaz.x * C.ubrzanje * brzina * dt;
    s.vz += ulaz.z * C.ubrzanje * brzina * dt;
  }
  const k = Math.exp(-C.trenje * dt * (ulaz ? 1 : 1.6));
  s.vx *= k;
  s.vz *= k;
  const v = Math.hypot(s.vx, s.vz);
  const max = opt.polako ? C.polako : C.maks * brzina;
  if (v > max) {
    s.vx *= max / v;
    s.vz *= max / v;
  }
  return { vx: s.vx, vz: s.vz };
}

/** Okomita brzina na pragu skakaonice: dio brzine zaleta + odraz ako je Skok na vrijeme. */
export function odskok(v, naVrijeme, skok = 1) {
  return v * 0.16 + (naVrijeme ? 3.4 * skok : 0.6);
}
// gravitacija u letu (ista kao kad pas drži Skok u igri), i bez držanja
export const LET_G = { drzi: 19, pusti: 30 };

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Zvjezdice na ledu: niz mjesta, svako 9 do 22 m od prethodnog (isto za isti seed). */
export function zvjezdice(seed, n = 10) {
  const r = rng(seed);
  const out = [];
  let px = LED.x1 + 4;
  let pz = (LED.z1 + LED.z2) / 2;
  for (let i = 0; i < n; i++) {
    let x;
    let z;
    let k = 0;
    do {
      x = LED.x1 + 3 + r() * (LED.x2 - LED.x1 - 6);
      z = LED.z1 + 3 + r() * (LED.z2 - LED.z1 - 6);
    } while ((Math.hypot(x - px, z - pz) < 9 || Math.hypot(x - px, z - pz) > 22) && ++k < 200);
    out.push({ x, z });
    px = x;
    pz = z;
  }
  return out;
}
