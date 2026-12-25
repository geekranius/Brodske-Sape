// Zajednička događanja u Brodu: gdje su, koliko traju i kako se računa potez. Samo podaci i čiste
// funkcije (bez Three.js i DOM-a), kao dogadanja-podaci.js, koji ih uvozi. Izgled i igra: gradska.js.
// U gradu ništa ne stoji stalno osim ploče: pozornica se pojavi s pozivom i nestane na kraju, pa
// questovima, tržnici i ukrasima ne smeta.
import { rng } from './dogadanja-podaci.js';

export const GRADSKA = {
  kolo: { region: 'brod', icon: '🎻', name: 'Brodsko kolo', gdje: 'na Trgu pobjede', cilj: 32, plus: 18, traje: 180, razmak: 1.6, jedinica: 'korak', daje: [], slastica: 'medenjak',
    poziv: 'Tamburaši sviraju kod fontane. Svi u kolo!', kako: 'Trči oko fontane i ostani u svjetlu. Kad glazba stane, skoči ([Skok])! Onda kolo krene na drugu stranu.' },
  bubnjevi: { region: 'brod', icon: '🥁', name: 'Bubnjevi Tvrđave', gdje: 'na Tvrđavi', cilj: 20, plus: 12, traje: 200, razmak: 0.4, jedinica: 'udarac', daje: [], slastica: 'suseno',
    poziv: 'Straža je zaboravila svoju pjesmu. Pomozi je odsvirati!', kako: 'Gledaj kojim redom svijetle bubnjevi. Onda istim redom stani na njih.' },
  vrane: { region: 'brod', icon: '🥕', name: 'Obrani povrće', gdje: 'u Vrtu', cilj: 20, plus: 12, traje: 180, razmak: 0.35, jedinica: 'vrana', daje: [], slastica: 'buhtla',
    poziv: 'Vrane su sletjele u Vrt i kradu mrkvu. Treba glasan lavež!', kako: 'Dotrči do vrane i zalaj ([B]). Odletjet će i ostaviti povrće na miru.' },
  splav: { region: 'brod', icon: '🛶', name: 'Povuci splav', gdje: 'na rivi uz Savu', cilj: 20, plus: 12, traje: 180, razmak: 1.3, jedinica: 'potez', daje: [], slastica: 'riblja',
    poziv: 'Splav pun bundeva zapeo je na Savi. Povucimo ga do obale!', kako: 'Stani uz konop. Kad konop pozeleni i čuješ RUK, povuci ([E]).' },
};

export const IGRALISTA_GRADA = [
  { id: 'igr_kolo', v: 'kolo', name: 'Kolo oko fontane', icon: '🎻', x: 0, z: 11, r: 10.5 },
  { id: 'igr_bubnjevi', v: 'bubnjevi', name: 'Dvorište Tvrđave', icon: '🥁', x: -77, z: -47, r: 9 },
  { id: 'igr_vrane', v: 'vrane', name: 'Vrt', icon: '🥕', x: 13, z: -67, r: 17 },
  { id: 'igr_splav', v: 'splav', name: 'Riva uz Savu', icon: '🛶', x: -10, z: 75, r: 7 },
];
// ploča na Trgu, desno od mjesta na kojem igra počinje; ry = kamo gleda lice ploče
export const PLOCA_BROD = { x: 6.5, z: 21.5, ry: -Math.PI / 4 };
/** Ploča sa zahvalama pokroviteljima: stoji samo dok ima koga pokazati (zahvale.js). */
export const PLOCA_ZAHVALA = { x: -6, z: 17, ry: Math.PI / 4 };

/** Kamo pas stigne na „Kreni” i gdje ga čeka škrinja (prema sredini igrališta). */
export const DOLAZAK_GRAD = {
  kolo: { x: -4.8, z: 4.8, ry: Math.PI * 0.75 },
  bubnjevi: { x: 0, z: 7.5, ry: Math.PI },
  vrane: { x: -1, z: 4, ry: Math.PI },
  splav: { x: 1.6, z: -3, ry: 0 },
};
export const SKRINJA_GRAD = { kolo: [5.6, 5.6], bubnjevi: [0, 0], vrane: [-1, 4], splav: [3, -1] };

// ------------------------------------------------------------------ kolo
// Oko fontane kruže tri svjetla. Stih: 12 s vrtnje pa 2 s stanke za skok; svaki stih ide na drugu stranu.
export const KOLO = { r: 6.7, od: 5, do: 8.3, svjetala: 3, luk: 0.5, stih: 14, vrtnja: 12, brzina: 0.52 };
export function koloNa(t) {
  const stih = Math.max(0, Math.floor(t / KOLO.stih));
  const f = Math.max(0, t) - stih * KOLO.stih;
  const put = Math.min(f, KOLO.vrtnja) * KOLO.brzina;
  const smjer = stih % 2 ? -1 : 1;
  return { stih, smjer, kut: smjer > 0 ? put : KOLO.vrtnja * KOLO.brzina - put, hop: f >= KOLO.vrtnja };
}
/** Je li točka (prema sredini) u jednom od svjetala u trenutku t. */
export function uSvjetlu(x, z, t, vise = 0) {
  const r = Math.hypot(x, z);
  if (r < KOLO.od - vise * 2 || r > KOLO.do + vise * 2) return false;
  const korak = (Math.PI * 2) / KOLO.svjetala;
  const d = Math.atan2(z, x) - koloNa(t).kut;
  return Math.abs(d - Math.round(d / korak) * korak) < KOLO.luk + vise;
}

// ------------------------------------------------------------------ bubnjevi
// Runda: bubnjevi zasvijetle redom, a onda ih pas ponovi. Prve dvije runde imaju dva udarca.
export const BUBNJEVI = [{ x: -4.4, z: -4.4 }, { x: 4.4, z: -4.4 }, { x: 4.4, z: 4.4 }, { x: -4.4, z: 4.4 }];
export const BUBANJ = { r: 1.7, uvod: 1, ton: 0.8, vrijeme: 2.1, visak: 2 };
/** { runda, niz, faza: 'slusaj'|'ponovi', svijetli: bubanj ili −1, jos (s) } */
export function bubnjeviNa(seme, t) {
  let od = 0;
  for (let runda = 0; ; runda++) {
    const n = Math.min(4, 2 + (runda >> 1));
    const slusaj = BUBANJ.uvod + n * BUBANJ.ton;
    const cijela = slusaj + n * BUBANJ.vrijeme + BUBANJ.visak;
    if (t >= od + cijela) {
      od += cijela;
      continue;
    }
    const r = rng(seme + runda * 7907);
    const niz = [];
    while (niz.length < n) {
      const b = Math.floor(r() * BUBNJEVI.length);
      if (b !== niz.at(-1)) niz.push(b); // isti bubanj dvaput zaredom ne bi se razlikovao od jednog
    }
    const f = t - od;
    if (f >= slusaj) return { runda, niz, faza: 'ponovi', svijetli: -1, jos: cijela - f };
    const k = (f - BUBANJ.uvod) / BUBANJ.ton;
    return { runda, niz, faza: 'slusaj', svijetli: k >= 0 && k % 1 < 0.75 ? niz[Math.floor(k)] : -1, jos: slusaj - f };
  }
}
/** Bubanj pod psom ili −1. */
export const bubanjNa = (x, z, vise = 0) => BUBNJEVI.findIndex((b) => Math.hypot(x - b.x, z - b.z) < BUBANJ.r + vise);
/** Redni broj udarca, isti u igri i na serveru. */
export const brojUdarca = (runda, red) => runda * 8 + red;

// ------------------------------------------------------------------ vrane
export const VRANE = { razmak: 1.6, leti: 1.4, sjedi: 9, doseg: 5, w: 21, d: 23 };
export function vrana(seme, i) {
  const r = rng(seme + i * 6101);
  return { i, t: i * VRANE.razmak, x: (r() - 0.5) * VRANE.w, z: (r() - 0.5) * VRANE.d, kut: r() * Math.PI * 2 };
}
/** Redni brojevi vrana koje u trenutku t slijeću ili kljucaju. */
export function vraneNa(t) {
  const zadnja = Math.floor(t / VRANE.razmak);
  const prva = Math.max(0, Math.ceil((t - VRANE.leti - VRANE.sjedi) / VRANE.razmak));
  return Array.from({ length: Math.max(0, zadnja - prva + 1) }, (_, k) => prva + k);
}

// ------------------------------------------------------------------ splav
// Zamah pa RUK: zamasi nisu jednako dugi, pa treba slušati i gledati, a ne samo brojiti.
export const SPLAV = { ruk: 0.9, konop: 2.8, stup: -5.5, od: 22, do: 12 };
const ZAMASI = [3.4, 3.4, 3, 3, 2.6, 3.6, 2.6, 3];
/** { i, ruk, k: 0–1 koliko je zamah odmakao } */
export function rukNa(t) {
  const krug = ZAMASI.reduce((a, b) => a + b, 0);
  let i = Math.max(0, Math.floor(t / krug)) * ZAMASI.length;
  let f = Math.max(0, t) - (i / ZAMASI.length) * krug;
  while (f >= ZAMASI[i % ZAMASI.length]) f -= ZAMASI[i++ % ZAMASI.length];
  const zamah = ZAMASI[i % ZAMASI.length] - SPLAV.ruk;
  return { i, ruk: f >= zamah, k: Math.min(1, f / zamah) };
}
export const uzKonop = (x, z, vise = 0) => Math.abs(x) < SPLAV.konop + vise && z > SPLAV.stup - 1 - vise && z < 6.6 + vise;

/**
 * Server: vrijedi li potez i na mjestu (x, z) u trenutku t? uzeto = što je pas već napravio.
 * Položaj psa kasni do pola sekunde, pa su granice malo šire nego u igri.
 */
export function gradskiPotez(v, { i, x, z, t, seme, uzeto }) {
  const kasni = [t, t - 0.35, t - 0.7];
  const jednom = () => !uzeto.set.has(i) && !!uzeto.set.add(i);
  if (v === 'kolo') {
    // 0 = korak u svjetlu, a 1 + stih = skok u stanci: jedan po stihu
    if (i === 0) return kasni.some((s) => !koloNa(s).hop && uSvjetlu(x, z, s, 0.3));
    return kasni.some((s) => koloNa(s).hop && koloNa(s).stih === i - 1) && jednom();
  }
  if (v === 'bubnjevi') {
    const runda = i >> 3;
    const red = i & 7;
    const b = kasni.map((s) => bubnjeviNa(seme, s)).find((q) => q.runda === runda && q.faza === 'ponovi');
    if (!b || red >= b.niz.length || (red && !uzeto.set.has(i - 1))) return false;
    const m = BUBNJEVI[b.niz[red]];
    return Math.hypot(x - m.x, z - m.z) < BUBANJ.r + 3 && jednom();
  }
  if (v === 'vrane') {
    const q = vrana(seme, i);
    if (t < q.t || t > q.t + VRANE.leti + VRANE.sjedi + 1) return false;
    return Math.hypot(x - q.x, z - q.z) < VRANE.doseg + 4 && jednom();
  }
  if (v === 'splav') return uzKonop(x, z, 2) && kasni.some((s) => rukNa(s).i === i && rukNa(s).ruk) && jednom();
  return false;
}
