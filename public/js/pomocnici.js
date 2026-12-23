// Psi pomoćnici: unajme se za kosti na 24 sata i idu s igračem u pohode i tamnice.
// Pomoćnik je uvijek iste razine kao pas koji ga je unajmio i specijalist je za jednu klasu (klase.js).
// Samo podaci i čiste funkcije: koriste ih domaćin, igra i testovi.
import { KLASE } from './klase.js';
import { ATTR_IDS } from './fx.js';

export const NAJAM_MS = 24 * 3600 * 1000;
export const NAJVISE_POMOCNIKA = 2; // po igraču, istodobno u ekipi

// kl: klase; od: od koje razine; eq: što nosi (samo izgled)
export const POMOCNICI = {
  grom: {
    id: 'grom', ime: 'Grom', kl: ['cuvar'], od: 1, pasmina: 'tornjak', spol: 'muško', eq: 'collar:collar_bells',
    opis: 'Velik i miran čuvar stada. Kamen koji drugi guraju udvoje, Grom pomakne sam.', pozdrav: 'Vuf. Tko stoji iza mene, taj je na sigurnom.',
    colors: { coat: 0xf0e8d8, light: 0xffffff, dark: 0x2c2622, ear: 0x2c2622, eye: 0x4a3018, nose: 0x161210 }, look: { pattern: 'saddle', face: 'light', ears: 'floppy', tail: 'bushy', fluff: 1.4, size: 1.2 }, accent: '#ff9d6b',
  },
  iskra: {
    id: 'iskra', ime: 'Iskra', kl: ['skakac'], od: 1, pasmina: 'hrvatski ovčar', spol: 'ženka', eq: 'boots:boots_sneakers',
    opis: 'Crna kovrčava munja. Dok ti trepneš, Iskra je već preko mosta.', pozdrav: 'Idemo, idemo, idemo! Zašto još stojimo?',
    colors: { coat: 0x1f1d22, light: 0x3a3740, dark: 0x121014, ear: 0x17151a, eye: 0x7a4a20, nose: 0x0c0b0d }, look: { pattern: 'plain', ears: 'erect', tail: 'curl', fluff: 1.2, size: 0.88 }, accent: '#7fd0ff',
  },
  snjezan: {
    id: 'snjezan', ime: 'Snježan', kl: ['planinar'], od: 4, pasmina: 'aljaški malamut', spol: 'muško', eq: 'vest:vest_reflect',
    opis: 'Prešao je Papuk uzduž i poprijeko. Može stajati na ploči cijeli dan.', pozdrav: 'Polako i ravnomjerno. Tako se stigne do vrha.',
    colors: { coat: 0x6d7683, light: 0xf5f7f9, dark: 0x343b46, ear: 0x4a525e, eye: 0x7a5a30, nose: 0x15171a }, look: { pattern: 'husky', ears: 'erect', tail: 'curl', fluff: 1.35, size: 1.14 }, accent: '#8fe08a',
  },
  njusko: {
    id: 'njusko', ime: 'Njuško', kl: ['tragac'], od: 6, pasmina: 'posavski gonič', spol: 'muško', eq: 'glasses:glasses_magnify',
    opis: 'Nos mu je dulji od popisa blaga koje je našao. S njim je plijen bolji.', pozdrav: 'Njuf, njuf… Ovdje nešto miriše na škrinju!',
    colors: { coat: 0xb5642c, light: 0xf6ead6, dark: 0x7d3f18, ear: 0x9a5122, eye: 0x4a2a14, nose: 0x2a1812 }, look: { pattern: 'tuxedo', ears: 'floppy', tail: 'saber', fluff: 0.95, size: 0.94, snout: 1.15 }, accent: '#ffd76b',
  },
  minerva: {
    id: 'minerva', ime: 'Minerva', kl: ['mudrac'], od: 8, pasmina: 'velika pudla', spol: 'ženka', eq: 'glasses:glasses_sun',
    opis: 'Pročitala je sve natpise u Tvrđavi. Krivo zvono još nije pozvonila.', pozdrav: 'Prvo razmislimo, pa onda zalajemo. Točno tim redom.',
    colors: { coat: 0xcfc4d8, light: 0xf3edf8, dark: 0x8a7d99, ear: 0xb5a7c4, eye: 0x3a2a4a, nose: 0x241c2c }, look: { pattern: 'plain', ears: 'floppy', tail: 'short', fluff: 1.3, size: 1 }, accent: '#c9a4ff',
  },
  tocka: {
    id: 'tocka', ime: 'Točka', kl: ['srce'], od: 10, pasmina: 'dalmatinac', spol: 'ženka', eq: 'hat:hat_straw',
    opis: 'Svaka joj točka zna jedan vic. Nema čuvara kojeg ne može nasmijati.', pozdrav: 'Bok! Znaš li onaj o mački i kobasici? Ispričat ću ti putem!',
    colors: { coat: 0xfafafa, light: 0xffffff, dark: 0x1b1b1f, ear: 0x1b1b1f, eye: 0x4a3018, nose: 0x101013 }, look: { pattern: 'tocke', ears: 'floppy', tail: 'saber', fluff: 0.95, size: 1.02 }, accent: '#ff9ec4',
  },
  vuk: {
    id: 'vuk', ime: 'Sivko', kl: ['cuvar', 'tragac'], od: 20, pasmina: 'češkoslovački vučjak', spol: 'muško', eq: 'collar:collar_rope',
    opis: 'Tih, jak i oštra njuha. Vrijedi za dvojicu, pa toliko i košta.', pozdrav: 'Čuo sam te prije nego što si {došao|došla}. Vodi.',
    colors: { coat: 0x8b8a86, light: 0xd8d2c4, dark: 0x45423e, ear: 0x5c5853, eye: 0xf0b23a, nose: 0x141312 }, look: { pattern: 'husky', ears: 'erect', tail: 'bushy', fluff: 1.18, size: 1.13 }, accent: '#b8c4d6',
  },
  zora: {
    id: 'zora', ime: 'Zora', kl: ['mudrac', 'srce'], od: 30, pasmina: 'zlatni retriver', spol: 'ženka', eq: 'charm:charm_star',
    opis: 'Stara prijateljica Velikog Psa. Mudra je i vesela, a zna i smiriti cijeli čopor.', pozdrav: 'Svaka tama ima svoju zoru. Hajdemo je pronaći.',
    colors: { coat: 0xe6b45e, light: 0xfbe6b8, dark: 0xb9812f, ear: 0xcf9742, eye: 0x4a2e14, nose: 0x2a1c14 }, look: { pattern: 'patch', ears: 'floppy', tail: 'bushy', fluff: 1.25, size: 1.06 }, accent: '#ffe08a',
  },
};
export const POMOCNICI_IDS = Object.keys(POMOCNICI);

/**
 * Cijena najma. Podešena je prema nagradi čuvara na istoj razini: pas je mora zaraditi igrajući, a
 * jedan do dva pohoda s pomoćnikom je vrate.
 */
export function cijenaNajma(id, razina) {
  const l = Math.max(1, Math.min(50, razina || 1));
  return Math.round(((110 + 12 * l) * (POMOCNICI[id].kl.length > 1 ? 1.6 : 1)) / 5) * 5;
}

/** Rang klase pomoćnika raste s razinom psa koji ga vodi. */
export const rangPomocnika = (razina) => 1 + Math.min(3, Math.floor(Math.max(1, razina) / 14));

/** Osobine pomoćnika te razine: u svojoj klasi je jak, u ostalom prosječan. */
export function osobinePomocnika(id, razina) {
  const jake = POMOCNICI[id].kl.map((k) => KLASE[k].attr);
  const l = Math.max(1, Math.min(50, razina || 1));
  return ATTR_IDS.map((a) => Math.round(jake.includes(a) ? 6 + 0.55 * l : 4 + 0.2 * l));
}

/** Koliko još vrijedi najam (ms); 0 = nije unajmljen. najam = { grom: vrijeme isteka } */
export const vrijediJos = (najam, id, sad = Date.now()) => Math.max(0, (Number(najam?.[id]) || 0) - sad);

/** Opis psa za createDog i portret. */
export const pasPomocnik = (id) => {
  const P = POMOCNICI[id];
  return { id: `pom_${id}`, name: P.ime, breed: P.pasmina, sex: P.spol, colors: P.colors, look: P.look, accent: P.accent };
};

// gdje čekaju u Predvorju čopora: lijevo i desno od staze, licem prema sredini trga
export const MJESTA = [
  { id: 'grom', x: -19.5, z: 2.6 }, { id: 'iskra', x: -20, z: 6.2 }, { id: 'snjezan', x: -19, z: 9.8 }, { id: 'njusko', x: -17, z: 13 },
  { id: 'minerva', x: 19.5, z: 2.6 }, { id: 'tocka', x: 20, z: 6.2 }, { id: 'vuk', x: 19, z: 9.8 }, { id: 'zora', x: 17, z: 13 },
].map((m) => ({ ...m, ry: Math.atan2(-m.x, 6 - m.z) }));
