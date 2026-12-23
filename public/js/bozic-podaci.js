// Božić u igri: kad traje, gdje je što i koliko se dobije. Samo podaci i čiste funkcije (koriste ih
// server, igra i testovi), bez Three.js i DOM-a.
//
// Sve se pojavi 24. 12. i nestane nakon 6. 1. po hrvatskom vremenu, svake godine. Da se dodatak
// ugasi odmah, dovoljno je UKLJUCEN staviti na false: nestanu ukrasi, darovi i događanje.
export const UKLJUCEN = true;

// U to doba godine Hrvatska je uvijek na UTC+1, pa ne treba popis vremenskih zona.
const uZagrebu = (ms) => new Date(ms + 3600000);

/** Traje li Božić u igri u trenutku ms. */
export function jeBozic(ms = Date.now()) {
  if (!UKLJUCEN) return false;
  const d = uZagrebu(ms);
  const m = d.getUTCMonth();
  const dan = d.getUTCDate();
  return (m === 11 && dan >= 24) || (m === 0 && dan <= 6);
}
/** Dan u Hrvatskoj, „2026-12-24”: po njemu se dijele dnevni darovi. */
export const danBozica = (ms = Date.now()) => uZagrebu(ms).toISOString().slice(0, 10);

// ------------------------------------------------------------------ mjesta
export const BOR_BROD = { x: 0, z: -5.5, r: 1.7, h: 8.4 };
export const VILKO = {
  id: 'bozic_vilko', name: 'Vilenjak Vilko', role: 'čuva darove pod borom', kind: 'human', emoji: '🧝', x: 3.4, z: -3, ry: 0.25, region: 'brod', scale: 0.82,
  look: { shirt: 0x2f8a46, pants: 0xb8262c, skin: 0xf0c8a0, hair: 0xc9803a, scarf: 0xffffff },
};
// Bor na Vatrištu (događanje „Okitimo bor”): mjesta su prema boru
export const BOR_DIVLJINA = { x: -4, z: -8, r: 1.15, h: 5.6 };
export const KUGLICE = [
  { ime: 'crvenu', hex: 0xe8322e, icon: '🔴', x: 8.9, z: 1.6 },
  { ime: 'žutu', hex: 0xffc928, icon: '🟡', x: 1.6, z: -8.9 },
  { ime: 'plavu', hex: 0x3a86ff, icon: '🔵', x: -6.9, z: -5.8 },
  { ime: 'zelenu', hex: 0x48d05a, icon: '🟢', x: -3.1, z: 8.5 },
];
/** Koju kuglicu bor želi od ovog psa po redu n: nikad dvaput istu zaredom. */
export function kojaKuglica(seme, n) {
  let b = (seme >>> 0) % 4;
  let h = seme >>> 0;
  for (let i = 0; i < n; i++) {
    h = (Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + 0x9e3779b9 + i) >>> 0;
    b = (b + 1 + ((h >>> 9) % 3)) % 4;
  }
  return b;
}

// Izgubljeni pokloni: svaki dan šest mjesta u Brodu, svim psima ista, a svaki pas skuplja svoje.
export const POKLONA = 6;
export const POKLON_R = 1.7;
export const MJESTA_POKLONA = [
  [-42, 18], [42, 37], [-14, 72], [42, -26], [-36, -1], [-49, 44], [-43, -16], [37, 15], [-27, 49], [-11, 49], [-4, 34], [-17, 16],
  [-58, -11], [-70, 29], [5, -37], [-24, -24], [34, -64], [-55, 30], [-56, 6], [-36, 32], [-72, 46], [-8, -29], [22, -44], [-24, -50],
].map(([x, z]) => ({ x, z }));
export function pokloniZa(dan) {
  let h = 2166136261;
  for (const c of String(dan)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const l = MJESTA_POKLONA.map((_, i) => i);
  for (let i = l.length - 1; i > 0; i--) {
    h = (Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    const j = (h >>> 5) % (i + 1);
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l.slice(0, POKLONA).map((i) => MJESTA_POKLONA[i]);
}

// ------------------------------------------------------------------ nagrade
// Svaki dan najviše tri zvjezdice: dar pod borom, svi pokloni i pomoć pri kićenju. Zvjezdice ostaju
// i sljedeće godine, a za njih se dobiju dva ukrasa (ukrasi-podaci.js, uvjet { bozic }).
export const DAR = { bones: 40, xp: 50 };
export const LOV = { bones: 70, xp: 90, treat: 'medenjak' };
export const UKRASI_BOZICA = [
  { id: 'v_lampice', zvj: 3 },
  { id: 'g_zvijezda', zvj: 10 },
];
export const sljedeciUkras = (zvj) => UKRASI_BOZICA.find((u) => zvj < u.zvj) || null;

/** Stanje u napretku: stari napredak dobije polja, a novi dan počinje ispočetka. */
export function popraviBozic(s, dan = danBozica()) {
  const o = s && typeof s === 'object' ? s : {};
  const isti = o.dan === dan;
  const zvj = Math.min(999, Math.max(0, Math.floor(Number(o.zvj) || 0)));
  return {
    zvj, dan,
    nadjeno: isti && Array.isArray(o.nadjeno) ? [...new Set(o.nadjeno.filter((i) => Number.isInteger(i) && i >= 0 && i < POKLONA))] : [],
    predano: isti && !!o.predano,
    dar: isti && !!o.dar,
    bor: isti && !!o.bor,
    javljeno: isti && !!o.javljeno,
  };
}
