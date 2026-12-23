// Pokreti psa (emotikoni): popis i kretnje. Čisti podaci i matematika, bez grafike i mreže,
// pa ih dijele model psa (models.js), igra, server (hostcore.js) i testovi.
//
// Novi pokret = jedan redak u POKRETI. Polja:
//   id      ide i mrežom kao animacija psa (mala slova, bez razmaka)
//   traje   sekundi; bez njega pas ostaje u pokretu dok ne krene ili ga igrač ne prekine
//   oblak   sličica koja iskoči iznad glave · visina: koliko se podigne pločica s imenom
//   zvuk    [[sekunda, što], …] (vidi ZVUKOVI u pokretiui.js) · ritam: razmak udaraca glazbe
//   led     potez na klizalištu: nije na kotačiću pokreta
//   f(t)    kretnja: kutovi tijela i nogu t sekundi od početka. Bez f vrijedi mirna poza iz models.js.
// f vraća samo ono što nije 0: rx/ry/rz nagib, okret i valjanje tijela, x/y/z pomak, fl/fr/bl/br
// noge, kf/kb lakat i koljeno, sf/sb zapešće i skočni zglob (ili po nozi: kfl, sbr…), h/hy/hz glava, rep (brzina mahanja), repx (koliko se rep makne od tla), jezik, piv (točka oko koje se tijelo okreće),
// tlo (najniža šapa uvijek točno na tlu).

import { POKRETI_DASKE } from './pokreti-daske.js';

const S = Math.sin;
const PI2 = Math.PI * 2;
const stegni = (v) => Math.max(0, Math.min(1, v));
// glatko od 0 do 1 između a i b
const od = (t, a, b) => {
  const u = stegni((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};

const sjedi = (jos) => ({ rx: -0.6, y: -0.2, fl: 0.6, fr: 0.6, bl: -0.35, br: -0.35, kb: 1.7, sb: -2.1, h: 0.2, rep: 7, repx: 0.6, jezik: true, ...jos });
const uspravno = (jos) => ({ rx: -1.22, bl: 1.22, br: 1.22, fl: 0.1, fr: 0.1, kf: -0.95, sf: 0.9, h: 1.05, rep: 7, repx: 1, ...jos });

export const PIVOT = {
  bok: [0, 0.5, -0.3],
  sred: [0, 0.62, 0],
  prednje: [0, 0.53, 0.28],
};

export const POKRETI = [
  { id: 'sit', icon: '🐕', name: 'Sjedni' },
  { id: 'lie', icon: '💤', name: 'Lezi' },
  { id: 'paw', icon: '🐾', name: 'Daj šapu', traje: 4 },
  { id: 'howl', icon: '🌙', name: 'Zavijaj', traje: 4 },
  { id: 'roll', icon: '🌀', name: 'Prevrni se', traje: 2.6 },
  {
    id: 'pozdrav', icon: '👋', name: 'Pozdravi', traje: 2.6, oblak: '👋', zvuk: [[0.2, 'veselo']],
    f: (t) => sjedi({ fr: -1.25 + S(t * 12) * 0.12, kfr: -0.9 + S(t * 12) * 0.5, sfr: 0.35 + S(t * 12 - 0.8) * 0.4, h: 0.1, hz: S(t * 3) * 0.14, rep: 12 }),
  },
  {
    id: 'dvije', icon: '🧍', name: 'Stani na dvije noge', visina: 0.45, zvuk: [[0.05, 'skok']],
    f: (t) => uspravno({ rx: -1.22 + S(t * 2.6) * 0.05, rz: S(t * 1.7) * 0.04, fl: 0.1 + S(t * 5) * 0.12, fr: 0.1 - S(t * 5) * 0.12, bl: 1.22 + S(t * 2.6) * 0.08, br: 1.22 - S(t * 2.6) * 0.08 }),
  },
  {
    id: 'salto', icon: '🤸', name: 'Salto unatrag', traje: 1.45, visina: 0.9, zvuk: [[0.25, 'skok'], [1.02, 'doskok']],
    f: (t) => {
      const cuc = od(t, 0, 0.18) * (1 - od(t, 0.2, 0.3)) + od(t, 0.98, 1.08) * (1 - od(t, 1.12, 1.4));
      const u = stegni((t - 0.25) / 0.77);
      const zrak = S(u * Math.PI);
      return { piv: 'sred', rx: -PI2 * od(t, 0.27, 1.0), y: 4.4 * u * (1 - u) - 0.14 * cuc, fl: -0.5 * cuc - 0.9 * zrak, fr: -0.5 * cuc - 0.9 * zrak, bl: 0.4 * cuc + 0.9 * zrak, br: 0.4 * cuc + 0.9 * zrak, h: 0.25 * zrak, jezik: t > 1.05, rep: 9 };
    },
  },
  {
    id: 'laj', icon: '📣', name: 'Zalaj', traje: 1.7, zvuk: [[0.1, 'laj'], [0.6, 'laj'], [1.1, 'laj']],
    f: (t) => {
      const p = t - 0.1 - Math.floor(Math.max(0, Math.min(2, (t - 0.1) / 0.5))) * 0.5;
      const v = p < 0 ? 0 : Math.exp(-p * 7) * stegni(p * 25);
      return { rx: -0.22 * v, y: 0.07 * v, fl: -0.3 * v, fr: -0.3 * v, bl: 0.22 * v, br: 0.22 * v, h: -0.5 * v, rep: 10, jezik: v > 0.25 };
    },
  },
  {
    id: 'poskok', icon: '🦘', name: 'Poskoči', traje: 1.7, visina: 0.4, zvuk: [[0.02, 'skok'], [0.57, 'skok'], [1.12, 'skok'], [1.65, 'doskok']],
    f: (t) => {
      const a = t < 1.65 ? Math.abs(S((t / 0.55) * Math.PI)) : 0;
      return { y: 0.5 * a, rx: -0.16 * a, fl: -0.8 * a, fr: -0.8 * a, bl: 0.7 * a, br: 0.7 * a, h: -0.15 * a, rep: 12, jezik: true };
    },
  },
  {
    id: 'vrti', icon: '🌪️', name: 'Lovi rep', traje: 3, zvuk: [[0.1, 'vrtnja'], [1.1, 'vrtnja'], [2.1, 'vrtnja']],
    f: (t) => {
      const h = t * 16;
      return { piv: 'sred', ry: 7.2 * t, rz: -0.12, fl: S(h) * 0.5, br: S(h) * 0.5, fr: -S(h) * 0.5, bl: -S(h) * 0.5, y: Math.abs(S(h)) * 0.04, hy: 0.85, h: 0.1, rep: 11, jezik: true };
    },
  },
  {
    id: 'ples', icon: '💃', name: 'Zapleši', oblak: '🎵', ritam: 0.25,
    f: (t) => {
      const b = t * Math.PI * 2; // dva koraka u sekundi
      const l = Math.max(0, S(b));
      const d = Math.max(0, -S(b));
      return { x: S(b) * 0.1, rz: -S(b) * 0.13, ry: S(b / 2) * 0.28, y: Math.abs(S(b)) * 0.09, fl: -0.95 * l, br: 0.5 * l, fr: -0.95 * d, bl: 0.5 * d, h: S(b * 2) * 0.16, hz: S(b) * 0.2, rep: 13, jezik: true };
    },
  },
  {
    id: 'valcer', icon: '🪩', name: 'Ples na dvije noge', oblak: '🎶', ritam: 0.25, visina: 0.45,
    f: (t) => {
      const b = t * Math.PI * 2;
      return uspravno({ ry: t * 2.1, rz: S(b) * 0.1, y: Math.abs(S(b)) * 0.07, fl: -0.45 + S(b) * 0.7, fr: -0.45 - S(b) * 0.7, bl: 1.22 + S(b) * 0.28, br: 1.22 - S(b) * 0.28, hz: S(b) * 0.15, rep: 12, jezik: true });
    },
  },
  {
    id: 'ledja', icon: '🌟', name: 'Vrtnja na leđima', oblak: '🎶', ritam: 0.25,
    f: (t) => ({ piv: 'sred', rz: Math.PI * od(t, 0, 0.35), rx: -0.42 * od(t, 0, 0.35), repx: 1, y: 0.3 * S(stegni(t / 0.35) * Math.PI) - 0.11 * od(t, 0.1, 0.4), ry: Math.max(0, t - 0.3) * 6.5, fl: -0.5 + S(t * 8) * 0.35, fr: -0.5 - S(t * 8) * 0.35, bl: 0.5 - S(t * 8) * 0.35, br: 0.5 + S(t * 8) * 0.35, h: -0.25, rep: 9, jezik: true }),
  },
  {
    id: 'prednje', icon: '🙃', name: 'Stoj na prednjim šapama', visina: 0.3, zvuk: [[0.05, 'skok']],
    f: (t) => ({ piv: 'prednje', rx: 1.2 + S(t * 3) * 0.05, rz: S(t * 2.1) * 0.05, fl: -1.2 + S(t * 6) * 0.06, fr: -1.2 - S(t * 6) * 0.06, bl: 0.55 + S(t * 4) * 0.35, br: 0.55 - S(t * 4) * 0.35, h: -0.95, rep: 9 }),
  },
  {
    id: 'poziv', icon: '🎾', name: 'Pozovi na igru', traje: 3, zvuk: [[0.15, 'veselo'], [1.6, 'veselo']],
    f: (t) => ({ rx: 0.42, y: -0.02, x: S(t * 9) * 0.035, rz: S(t * 9) * 0.05, fl: -1.5, fr: -1.5, bl: -0.4, br: -0.4, h: -0.45, rep: 14, jezik: true }),
  },
  {
    id: 'moli', icon: '🙏', name: 'Moli za keks', traje: 3.5, oblak: '🍪', visina: 0.2, zvuk: [[0.3, 'cvil'], [1.6, 'cvil']],
    f: (t) => uspravno({ rx: -1.02, y: -0.24, tlo: true, bl: 0.07, br: 0.07, kb: 1.7, sb: -2.1, fl: -0.3 + S(t * 9) * 0.16, fr: -0.3 + S(t * 9) * 0.16, kf: -1.1, sf: 1.1, repx: 1.35, h: 0.75, hz: S(t * 2.4) * 0.16, rep: 10 }),
  },
  {
    id: 'srce', icon: '❤️', name: 'Pošalji srce', traje: 3, oblak: '❤️', srca: true, zvuk: [[0.15, 'srce'], [1.4, 'srce']],
    f: (t) => sjedi({ h: 0.05, hz: S(t * 2.6) * 0.3, rz: S(t * 2.6) * 0.04, rep: 13 }),
  },
  {
    id: 'zbunjen', icon: '🤔', name: 'Nagni glavu', traje: 2.6, oblak: '❓', zvuk: [[0.2, 'upit']],
    f: (t) => ({ hz: 0.5 * od(t, 0.05, 0.25) - 1.0 * od(t, 1.2, 1.45), h: -0.05, fr: -0.12, rep: 2 }),
  },
  {
    id: 'otresi', icon: '💦', name: 'Otresi se', traje: 1.6, kapljice: true, zvuk: [[0.1, 'tresi'], [0.5, 'tresi'], [0.9, 'tresi']],
    f: (t) => {
      const v = od(t, 0, 0.2) * (1 - od(t, 1.1, 1.5));
      return { rz: S(t * 34) * 0.26 * v, hz: S(t * 34 + 1.4) * 0.5 * v, h: 0.12 * v, y: -0.03 * v, rep: 16 * v };
    },
  },
  {
    id: 'pad', icon: '😵', name: 'Odglumi pad', oblak: '💫', zvuk: [[0.1, 'cvil'], [0.75, 'doskok']],
    f: (t) => {
      const p = od(t, 0.35, 0.8);
      const trza = Math.max(0, S(t * 1.6 - 2.2)) ** 12 * 0.35;
      return { piv: 'sred', rz: S(t * 11) * 0.12 * (1 - p) + 1.5 * p, y: -0.36 * p, fl: -0.25 * p - trza, fr: 0.12 * p, bl: 0.25 * p + trza, br: -0.1 * p, h: -0.3 * p, rep: 1.2, jezik: p > 0.5 };
    },
  },
  // potezi na ledu (zima-nove-igre.js): izvode se samo u klizanju i hokeju, pa ih nema na kotačiću
  {
    id: 'ledlasta', led: true, icon: '🕊️', name: 'Lasta', traje: 1.1,
    f: (t) => {
      const v = od(t, 0, 0.18) * (1 - od(t, 0.85, 1.1));
      return { piv: 'prednje', rx: 0.42 * v, rz: S(t * 6) * 0.06 * v, fr: -1.5 * v, kfr: 0.2 * v, fl: -0.42 * v, bl: 1.5 * v, br: 0.5 * v, h: -0.75 * v, rep: 3, repx: 0.8 * v, jezik: true };
    },
  },
  {
    id: 'ledpirueta', led: true, icon: '🌀', name: 'Pirueta', traje: 1.1, visina: 0.45,
    f: (t) => {
      const v = od(t, 0, 0.16) * (1 - od(t, 0.88, 1.1));
      return { rx: -1.22 * v, bl: 1.22 * v, br: 1.22 * v, fl: 0.5 * v, fr: 0.5 * v, kf: -1.5 * v, sf: 0.9 * v, h: 0.95 * v, ry: PI2 * 3 * od(t, 0.05, 1.05), rep: 8, repx: v, jezik: true };
    },
  },
  {
    id: 'ledaksel', led: true, icon: '💫', name: 'Aksel', traje: 1, visina: 0.7,
    f: (t) => {
      const u = stegni((t - 0.1) / 0.72);
      const z = S(u * Math.PI);
      return { y: 3.6 * u * (1 - u), ry: PI2 * 2 * od(t, 0.1, 0.84), rz: -0.22 * z, rx: -0.3 * z, fl: -1.1 * z, fr: -0.7 * z, kf: -0.8 * z, bl: 0.6 * z, br: 1.1 * z, h: -0.2 * z, rep: 9, jezik: true };
    },
  },
  {
    id: 'ledsalto', led: true, icon: '🤸', name: 'Salto', traje: 1.05, visina: 0.9,
    f: (t) => {
      const u = stegni((t - 0.1) / 0.78);
      const z = S(u * Math.PI);
      return { piv: 'sred', rx: PI2 * od(t, 0.12, 0.88), y: 4 * u * (1 - u), fl: -1.0 * z, fr: -1.0 * z, bl: 1.0 * z, br: 1.0 * z, h: 0.3 * z, rep: 9, jezik: true };
    },
  },
  {
    id: 'ledpahulja', led: true, icon: '❄️', name: 'Pahulja', traje: 1.15,
    f: (t) => {
      const v = od(t, 0, 0.15) * (1 - od(t, 0.92, 1.15));
      return { piv: 'sred', y: -0.2 * v, ry: PI2 * 2 * od(t, 0.05, 1.05), fl: -1.45 * v, fr: -1.45 * v, bl: 1.45 * v, br: 1.45 * v, h: -0.5 * v, rep: 13, jezik: true };
    },
  },
  {
    id: 'leduzmi', led: true, icon: '🏒', name: 'Uzmi pak', traje: 0.4,
    f: (t) => {
      const v = od(t, 0, 0.1) * (1 - od(t, 0.2, 0.4));
      return { rx: 0.34 * v, z: 0.3 * v, fl: -1.3 * v, fr: -1.1 * v, bl: 0.7 * v, br: 0.7 * v, h: 0.35 * v, rep: 6 };
    },
  },
  {
    id: 'ledpuc', led: true, icon: '🥅', name: 'Udarac', traje: 0.5,
    f: (t) => {
      const v = od(t, 0, 0.08) * (1 - od(t, 0.22, 0.5));
      return { ry: 0.9 * v - 0.5 * od(t, 0.08, 0.2) * (1 - od(t, 0.3, 0.5)), rx: -0.2 * v, fl: -1.2 * v, fr: 0.5 * v, bl: 0.4 * v, br: -0.3 * v, h: 0.2 * v, hy: 0.6 * v, rep: 8 };
    },
  },
  {
    id: 'ledfinta', led: true, icon: '💨', name: 'Finta', traje: 0.6,
    f: (t) => {
      const v = S(stegni(t / 0.6) * Math.PI);
      return { ry: PI2 * od(t, 0.02, 0.5), rz: 0.35 * v, y: 0.12 * v, fl: -0.6 * v, br: 0.6 * v, rep: 10, jezik: true };
    },
  },
  ...POKRETI_DASKE,
];
export const POKRET_BY_ID = Object.fromEntries(POKRETI.map((p) => [p.id, p]));
export const POKRET_IDS = POKRETI.map((p) => p.id);
const zaKotacic = (id) => !!POKRET_BY_ID[id] && !POKRET_BY_ID[id].led;

// Kotačić: osam mjesta koja igrač puni po želji. Prvih pet je i na tipkama 6, 7, 8, 9 i 0.
export const KOTACIC_MJESTA = 8;
export const KOTACIC_ZADANO = ['sit', 'lie', 'paw', 'howl', 'roll', 'pozdrav', 'dvije', 'salto'];
export const TIPKE_POKRETA = ['6', '7', '8', '9', '0'];

// spremljeni kotačić (ili ništa) → uvijek osam poznatih, različitih pokreta
export function popraviKotacic(lista) {
  const out = [];
  const van = new Set();
  for (let i = 0; i < KOTACIC_MJESTA; i++) {
    const id = Array.isArray(lista) ? lista[i] : null;
    const ok = zaKotacic(id) && !van.has(id);
    out.push(ok ? id : null);
    if (ok) van.add(id);
  }
  const slobodni = [...KOTACIC_ZADANO, ...POKRET_IDS].filter((id) => zaKotacic(id) && !van.has(id));
  return out.map((id, i) => {
    if (id) return id;
    const j = Math.max(0, slobodni.indexOf(KOTACIC_ZADANO[i]));
    return slobodni.splice(j, 1)[0];
  });
}

// stavi pokret na mjesto; ako je već na kotačiću, zamijene se
export function staviNaKotacic(lista, i, id) {
  const l = popraviKotacic(lista);
  if (!zaKotacic(id) || !(i >= 0 && i < KOTACIC_MJESTA)) return l;
  const prije = l.indexOf(id);
  if (prije >= 0) l[prije] = l[i];
  l[i] = id;
  return l;
}

// smjer (dx desno, dy dolje) → mjesto na kotačiću; 0 je gore, dalje u smjeru kazaljke
export function mjestoIzSmjera(dx, dy, najmanje = 0) {
  if (Math.hypot(dx, dy) <= najmanje) return -1;
  const k = PI2 / KOTACIC_MJESTA;
  return Math.round((Math.atan2(dx, -dy) + PI2) / k) % KOTACIC_MJESTA;
}
