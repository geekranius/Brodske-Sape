// Garaža: vozila koja igrač bira u utrkama, letenju i na Papuku. Samo podaci (čitaju ih i domaćin i testovi).
//
// Jedno vozilo: { id, ime, icon, opis, plus, minus, m }
//   m      množitelji osnovnih brojki te vrste (1 ili bez zapisa = kao osnova). Osnova je u utrke-pravila.js
//          (VOZILA), letenje-podaci.js (AVION, ZMAJ), zima-fizika.js (SANJKE) i zima-nove.js (BOB_FIZ).
//   Prvo u popisu je zadano: osnova bez mana. Svako drugo nešto dobiva i nešto gubi, a tests/vozila.test.mjs
//   provjerava da ni jedno nije bolje od svih (botovi istih statsa svime voze gotovo jednako brzo).
//
// Novo vozilo: redak ovdje i izgled u vozila-modeli.js (letenje-modeli.js, zima-sanjke.js). Nova vrsta: ključ u GARAZA i TRAKE,
// a zapis sporta dobije `vozila: '<ključ>'`, pa ga prozor sporta sam ponudi.
const steg = (v, a, b) => Math.max(a, Math.min(b, v));

export const GARAZA = {
  auto: [
    { id: 'sapko', ime: 'Šapko', icon: '🐾', opis: 'Veseli kart za svaku stazu.', plus: 'Sve mu ide dobro', minus: 'Ni u čemu nije najbolji', m: {} },
    { id: 'munja', ime: 'Munja', icon: '⚡', opis: 'Dug i nizak trkač s velikim krilom.', plus: 'Najbrži na ravnom', minus: 'Sporo ubrza i zapne u travi', m: { maks: 1.032, ubrz: 0.7, skret: 0.94, trava: 0.8, naboj: 0.85, masa: 1.05 } },
    { id: 'buba', ime: 'Bubamara', icon: '🐞', opis: 'Mala okrugla bubamara na četiri kotača.', plus: 'Naglo ubrza, lako skreće i brzo nabije turbo', minus: 'Sporija je i svi je odguruju', m: { maks: 0.985, ubrz: 1.5, skret: 1.12, naboj: 1.35, masa: 0.6 } },
    { id: 'medo', ime: 'Medo', icon: '🐻', opis: 'Terenac s ogromnim kotačima.', plus: 'Trava ga ne koči, a druge odgurne', minus: 'Teško skreće i sporije nabije turbo', m: { maks: 1.012, ubrz: 0.95, skret: 0.89, trava: 1.6, naboj: 0.75, masa: 1.8, vrti: 0.75 } },
  ],
  motor: [
    { id: 'kros', ime: 'Kros', icon: '🏍️', opis: 'Pouzdan motor za skokove.', plus: 'Lako se vozi', minus: 'Ni u čemu nije najbolji', m: {} },
    { id: 'zmaj', ime: 'Vatreni', icon: '🔥', opis: 'Trkaći motor s dva auspuha.', plus: 'Najjači turbo', minus: 'Brzo se pregrije', m: { maks: 0.998, gas2: 1.09, zagrij: 0.7, skret: 0.97 } },
    { id: 'skakavac', ime: 'Skakavac', icon: '🦗', opis: 'Lagan, s dugim oprugama.', plus: 'Leti daleko, a dobar doskok daje dulji turbo', minus: 'Manja najveća brzina', m: { maks: 0.958, ubrz: 1.15, skret: 1.12, g: 0.82, doskok: 1.9, masa: 0.7 } },
    { id: 'tegljac', ime: 'Bizon', icon: '🦬', opis: 'Težak motor s debelim gumama.', plus: 'Teško se pregrije i ne boji se trave', minus: 'Tromo ubrza i skreće', m: { maks: 1.022, ubrz: 0.75, skret: 0.88, trava: 1.3, zagrij: 1.35, masa: 1.7, vrti: 0.8 } },
  ],
  bicikl: [
    { id: 'gradski', ime: 'Gradski', icon: '🚲', opis: 'Udoban bicikl s košaricom.', plus: 'Sve mu ide dobro', minus: 'Ni u čemu nije najbolji', m: {} },
    { id: 'cestovni', ime: 'Cestovni', icon: '🚴', opis: 'Lagan, s tankim gumama i spuštenim volanom.', plus: 'Najbrži na ravnom', minus: 'Uzbrdo se muči, a u travi jedva ide', m: { maks: 1.036, trava: 0.7, brdo: 1.35, ubrz: 0.9 } },
    { id: 'brdski', ime: 'Brdski', icon: '⛰️', opis: 'Debele gume i jaki amortizeri.', plus: 'Uzbrdo ide kao od šale, i po travi', minus: 'Sporiji na ravnom', m: { maks: 0.972, trava: 1.35, brdo: 0.45 } },
    { id: 'bmx', ime: 'BMX', icon: '🤘', opis: 'Mali bicikl za nagle poteze.', plus: 'Naglo ubrza, a snaga se brzo vraća', minus: 'Sprint mu kratko traje', m: { maks: 0.985, ubrz: 1.6, skret: 1.18, sprint: 0.6, odmor: 0.52, masa: 0.8 } },
  ],
  buggy: [
    { id: 'skarabej', ime: 'Skarabej', icon: '🪲', opis: 'Okrugao i čvrst, stvoren za pijesak.', plus: 'Sve mu ide dobro', minus: 'Ni u čemu nije najbolji', m: {} },
    { id: 'lisica', ime: 'Pustinjska lisica', icon: '🦊', opis: 'Mala, niska i laka.', plus: 'Naglo ubrza i lako skreće', minus: 'U mekom pijesku zapne, a svi je odguruju', m: { ubrz: 1.35, skret: 1.15, trava: 0.8, masa: 0.65, ovjes: 0.85 } },
    { id: 'skakac', ime: 'Skakač', icon: '🦗', opis: 'Dugi amortizeri i kotači daleko od trupa.', plus: 'Leti najdalje i mekano doskoči', minus: 'Manja najveća brzina', m: { maks: 0.97, g: 0.85, ovjes: 1.6, nitro: 1.2 } },
    { id: 'deva', ime: 'Deva', icon: '🐪', opis: 'Velika i teška, s dvije grbe opreme.', plus: 'Brza, a meki pijesak je jedva koči', minus: 'Tromo ubrza i široko skreće', m: { maks: 1.02, ubrz: 0.72, skret: 0.87, trava: 1.3, masa: 1.8 } },
  ],
  // redni broj je ujedno avion na parkingu aerodroma (crveni, plavi, žuti)
  avion: [
    { id: 'lasta', ime: 'Lasta', icon: '✈️', opis: 'Dvokrilac s propelerom na nosu.', plus: 'Lako se vodi', minus: 'Ni u čemu nije najbolji', m: {} },
    { id: 'strijela', ime: 'Strijela', icon: '🚀', opis: 'Jedno krilo i šiljast nos.', plus: 'Najbrži u zraku', minus: 'Široko skreće i sporije se penje', m: { krstari: 1.03, ubrzaj: 0.75, okret: 0.78, gore: 0.8 } },
    { id: 'bumbar', ime: 'Bumbar', icon: '🐝', opis: 'Debeljko s prugama i širokim krilima.', plus: 'Skreće u mjestu, brzo se penje i ima dug turbo', minus: 'Sporiji na ravnom', m: { krstari: 0.96, ubrzaj: 1.3, okret: 1.25, gore: 1.3, turboS: 1.45 } },
  ],
  zmaj: [
    { id: 'leptir', ime: 'Leptir', icon: '🪁', opis: 'Trokutasto krilo za učenje.', plus: 'Lako se vodi', minus: 'Ni u čemu nije najbolji', m: {} },
    { id: 'sokol', ime: 'Sokol', icon: '🦅', opis: 'Usko krilo povijeno unatrag.', plus: 'Brz i okretan', minus: 'Brže gubi visinu', m: { brzina: 1.15, okret: 1.2, propada: 1.3 } },
    { id: 'oblak', ime: 'Oblak', icon: '☁️', opis: 'Široko krilo od dva sloja platna.', plus: 'Dugo ostaje u zraku i ima zamah više', minus: 'Spor i tromo skreće', m: { brzina: 0.87, okret: 0.8, propada: 0.65, zamaha: 1 } },
  ],
  sanjke: [
    { id: 'drvene', ime: 'Drvene sanjke', icon: '🛷', opis: 'Dobre stare sanjke.', plus: 'Slušaju i na zavoju i na ravnom', minus: 'Ni u čemu nisu najbolje', m: {} },
    { id: 'strijela', ime: 'Ledena strijela', icon: '❄️', opis: 'Niske i duge, s čeličnim skijama.', plus: 'Najbrže nizbrdo', minus: 'Teže skreću, slabije koče i prije padnu sa skakaonice', m: { maks: 1.1, g: 1.1, okret: 0.88, koci: 0.65, let: 1.12 } },
    { id: 'tanjur', ime: 'Tanjur', icon: '🛸', opis: 'Okrugli tanjur koji se vrti kako hoćeš.', plus: 'Skreće u mjestu, odmah stane i lebdi u skoku', minus: 'Sporiji nizbrdo', m: { maks: 0.9, g: 0.92, okret: 1.3, koci: 1.5, gura: 1.4, let: 0.87 } },
  ],
  bob: [
    { id: 'plavi', ime: 'Plavi bob', icon: '🛷', opis: 'Bob s kojim vozi naša ekipa.', plus: 'Miran u zavoju', minus: 'Ni u čemu nije najbolji', m: {} },
    { id: 'raketa', ime: 'Raketa', icon: '🚀', opis: 'Šiljast i gladak, zrak ga ne koči.', plus: 'Najbrži u ravnom žlijebu', minus: 'U zavoju ga jako baca van', m: { otpor: 0.84, maks: 1.06, zavoj: 1.12, volan: 0.94 } },
    { id: 'tuljan', ime: 'Tuljan', icon: '🦭', opis: 'Širok i težak, čvrsto drži led.', plus: 'Lako prati zavoje i mekano dira rub', minus: 'Manja najveća brzina', m: { otpor: 1.16, maks: 0.95, zavoj: 0.86, volan: 1.15, rub: 0.55 } },
  ],
};

/** Trake na prozoru: [ključ u m, naziv, koliko puta je razlika uvećana]. Negativno: manji broj je bolji. */
export const TRAKE = {
  auto: [['maks', 'Brzina', 9], ['ubrz', 'Ubrzanje', 0.8], ['skret', 'Skretanje', 3], ['naboj', 'Klizanje', 1.2], ['trava', 'Po travi', 0.7], ['masa', 'Težina', 0.5]],
  motor: [['maks', 'Brzina', 9], ['ubrz', 'Ubrzanje', 1.2], ['skret', 'Skretanje', 2.8], ['gas2', 'Jačina turba', 4], ['zagrij', 'Hlađenje', 1.1], ['g', 'Skokovi', -2]],
  bicikl: [['maks', 'Brzina', 9], ['ubrz', 'Ubrzanje', 0.7], ['skret', 'Skretanje', 2], ['brdo', 'Uzbrdo', -0.8], ['odmor', 'Odmor', -0.8], ['trava', 'Po travi', 1.1]],
  buggy: [['maks', 'Brzina', 9], ['ubrz', 'Ubrzanje', 1.1], ['skret', 'Skretanje', 2.8], ['trava', 'Po pijesku', 1.4], ['ovjes', 'Amortizeri', 0.8], ['masa', 'Težina', 0.5]],
  avion: [['krstari', 'Brzina', 9], ['ubrzaj', 'Ubrzanje', 1.4], ['okret', 'Skretanje', 1.6], ['gore', 'Penjanje', 1.3], ['turboS', 'Trajanje turba', 0.9]],
  zmaj: [['brzina', 'Brzina', 2.5], ['okret', 'Skretanje', 1.8], ['propada', 'Lebdenje', -1.2]],
  sanjke: [['maks', 'Brzina', 5], ['okret', 'Skretanje', 1.1], ['koci', 'Kočenje', 0.8], ['let', 'Skok', -2]],
  bob: [['maks', 'Brzina', 7], ['zavoj', 'Držanje u zavoju', -1.9], ['volan', 'Skretanje', 2.4]],
};

export const KLJUCEVI = Object.keys(GARAZA);
/** Vozilo po id-ju; nepoznato ili prazno daje zadano (prvo) vozilo te vrste. */
export const nadjiVozilo = (vrsta, id) => GARAZA[vrsta]?.find((v) => v.id === id) || GARAZA[vrsta]?.[0] || null;
export const cistoVozilo = (vrsta, id) => nadjiVozilo(vrsta, id)?.id || '';
/** Množitelj vozila za jednu brojku (1 ako ga nema). */
export const mnozi = (vrsta, id, kljuc) => nadjiVozilo(vrsta, id)?.m[kljuc] ?? 1;

const kes = new Map();
/** Osnovne brojke vrste pomnožene množiteljima vozila. Brojka koje u osnovi nema ima vrijednost samog množitelja. */
export function brojkeVozila(vrsta, id, osnova) {
  const v = nadjiVozilo(vrsta, id);
  if (!v) return osnova;
  const k = `${vrsta}.${v.id}`;
  let b = kes.get(k);
  if (!b) {
    b = { ...osnova };
    for (const [q, x] of Object.entries(v.m)) b[q] = (osnova[q] ?? 1) * x;
    kes.set(k, b);
  }
  return b;
}

/** [{ ime, k: 0–1 }] za prikaz. Pola trake je osnova. */
export const trakeVozila = (vrsta, v) => (TRAKE[vrsta] || []).map(([kljuc, ime, puta]) => ({ ime, k: steg(0.5 + ((v.m[kljuc] ?? 1) - 1) * puta, 0.08, 1) }));

/** Vozilo bota: svaki vozi nešto drugo, isto kod svih igrača. */
export const voziloBota = (vrsta, sjeme, n) => {
  const l = GARAZA[vrsta];
  return l ? l[Math.abs(Math.floor(sjeme) + n * 7 + (n >> 1)) % l.length].id : '';
};

/** Odabrana vozila u napretku igrača: { auto: 'munja', … }. */
export function mojaVozila(progress) {
  if (!progress.vozila || typeof progress.vozila !== 'object' || Array.isArray(progress.vozila)) progress.vozila = {};
  return progress.vozila;
}
export const mojeVozilo = (progress, vrsta) => nadjiVozilo(vrsta, mojaVozila(progress)[vrsta]);
