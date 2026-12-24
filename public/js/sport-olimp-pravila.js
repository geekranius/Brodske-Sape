// Olimpijski sportovi: zapisi za popis sportova i gdje je što u svijetu. Fizika je u olimp-logika.js. Bez Three.js.
import { PROSTOR, SPORT_VODE, SPORT_Y } from './divljina-krajevi.js';
import { rng } from './sport-logika.js';
import { Trcanje, Zalet, Plivanje, Veslanje, SkokUVodu, DALJ, KOPLJE, TORANJ, SKOKOVA } from './olimp-logika.js';

const A = PROSTOR.atletika;
const BAZEN = SPORT_VODE.find((v) => v.id === 'plivanje');
const JAMA = SPORT_VODE.find((v) => v.id === 'skokovi');
const JEZERO = SPORT_VODE.find((v) => v.id === 'veslanje');
const natjecanje = { ekipe: 0, po: { min: 2, max: 6, zadano: 4 }, sam: true };

export const TRCANJE = {
  id: 'trcanje', name: 'Trčanje', icon: '🏃', prostor: 'atletika', prijava: { x: A.x - 24, z: A.z + 55 },
  opis: 'Sprint, prepone i zavoj na pravoj atletskoj stazi. Trči lijeva, desna, lijeva, desna!',
  kako: [
    'Lijeva pa desna šapa, naizmjence: A i D, J i K, klikovi ili gumbi na zaslonu.',
    'Čekaj znak za start. Tko krene prerano, gubi vrijeme.',
    'Preko prepone skoči tik ispred nje: [Skok].',
    'Na 200 metara čuvaj dah za ravninu.',
  ],
  ...natjecanje,
  staze: [{ id: 'm100', name: '100 m', icon: '⚡' }, { id: 'prepone', name: '110 m prepone', icon: '🚧' }, { id: 'm200', name: '200 m', icon: '🔄', duljina: 1.5 }],
  statsi: { brzina: 3, ubrzanje: 2, izdrzljivost: 1, okretnost: 1 }, manje: true, jed: 's',
};
export const SKOK_DALJ = {
  id: 'dalj', name: 'Skok u dalj', icon: '🦘', prostor: 'atletika', prijava: { x: A.x, z: A.z + 55 },
  opis: 'Zaleti se, odrazi se prije bijele crte i poleti u pijesak. Imaš tri pokušaja.',
  kako: [
    'Zalet: naizmjence A i D, J i K, klikovi ili gumbi na zaslonu.',
    'Pred crtom drži [Skok] i pusti kad je kut u zelenom polju.',
    'Mjeri se od crte. Tko je prijeđe, tom pokušaj ne vrijedi.',
  ],
  ...natjecanje, statsi: { skok: 3, brzina: 3, ubrzanje: 1 }, jed: 'm',
};
export const BACANJE_KOPLJA = {
  id: 'koplje', name: 'Bacanje koplja', icon: '🎯', prostor: 'atletika', prijava: { x: A.x + 24, z: A.z + 55 },
  opis: 'Zalet, pravi kut i koplje leti preko travnjaka. Vrijedi najbolje od tri bacanja.',
  kako: [
    'Zalet: naizmjence A i D, J i K, klikovi ili gumbi na zaslonu.',
    'Pred crtom drži [Skok] i pusti kad je kut u zelenom polju.',
    'Bacanje preko crte ne vrijedi.',
  ],
  ...natjecanje, statsi: { snaga: 3, brzina: 2, preciznost: 1, ubrzanje: 1 }, jed: 'm',
};
export const PLIVANJE = {
  id: 'plivanje', name: 'Olimpijsko plivanje', icon: '🏊', prostor: 'bazeni', prijava: { x: BAZEN.x, z: BAZEN.z + 24 },
  opis: 'Pravi olimpijski bazen od 50 metara. Skoči s bloka i zaveslaj u ritmu.',
  kako: [
    'Na znak skoči s bloka: [Skok].',
    'Zaveslaj kad je mjera u zelenom polju: [Skok].',
    'Kad ponestane zraka, udahni: K, desni klik ili gumb 💨.',
    'Na 100 metara okreni se blizu zida: [Skok].',
  ],
  ...natjecanje,
  staze: [{ id: 'm50', name: '50 m', icon: '💦' }, { id: 'm100', name: '100 m s okretom', icon: '🔁', duljina: 1.5 }],
  statsi: { brzina: 3, izdrzljivost: 2, okretnost: 1, snaga: 1, skok: 1 }, manje: true, jed: 's',
};
export const SKOKOVI_VODA = {
  id: 'skokovi', name: 'Skokovi u vodu', icon: '🤽', prostor: 'bazeni', prijava: { x: JAMA.x, z: JAMA.z + 24 },
  opis: 'Salta i vijci s daske ili s tornja od 10 metara. Ocjenjuje sedam sudaca.',
  kako: [
    'Odrazi se kad je mjera u zelenom polju: [Skok].',
    'U zraku drži [Skok] za salto, a K, desni klik ili gumb 🌀 za vijak.',
    'Pusti na vrijeme: u vodu uđi ravno, na glavu ili na šape.',
    'Teži skok nosi veći faktor, ali samo ako ulaz uspije.',
  ],
  ...natjecanje,
  staze: [{ id: 'daska', name: 'Daska 3 m', icon: '🪵' }, { id: 'toranj', name: 'Toranj 10 m', icon: '🗼' }],
  statsi: { okretnost: 3, preciznost: 2, skok: 2 }, jed: 'bodova',
};
export const VESLANJE = {
  id: 'veslanje', name: 'Veslanje', icon: '🚣', prostor: 'veslanje', prijava: { x: JEZERO.x + 60, z: JEZERO.z + 36 },
  opis: 'Utrka malih čamaca na jezeru. Povuci vesla, pusti na vrijeme i drži smjer.',
  kako: [
    'Drži [Skok] da povučeš vesla, a pusti u zelenom polju.',
    'Pričekaj da se vesla vrate, pa povuci opet.',
    'Vjetar okreće čamac. Kormilari lijevo i desno i ostani među bovama.',
  ],
  ...natjecanje,
  staze: [{ id: 'm120', name: '120 m', icon: '🚣' }, { id: 'm240', name: '240 m', icon: '🌊', duljina: 1.5 }],
  statsi: { snaga: 3, izdrzljivost: 2, preciznost: 1, okretnost: 1 }, manje: true, jed: 's',
};
export const OLIMPIJSKI = [TRCANJE, SKOK_DALJ, BACANJE_KOPLJA, PLIVANJE, SKOKOVI_VODA, VESLANJE];

// ------------------------------------------------------------------ gdje je što
/** Atletska staza: unutarnji polumjer 36,5 m i ravnina 84,39 m kao na pravim stadionima. */
export const OVAL = { x: A.x, z: A.z, r: 36.5, ravno: 84.39, staza: 1.22, staza_n: 8, cilj: 38 };
export const DALJ_MJESTO = { x: A.x - 6, z: A.z - 21, razmak: 1.7 }; // crta odraza; zalet ide prema +x
export const KOPLJE_MJESTO = { x: A.x - 42, z: A.z + 17, razmak: 1.7 };
export const BAZEN_MJESTO = { x0: BAZEN.x - BAZEN.w / 2, z: BAZEN.z, razmak: 2.5, voda: BAZEN.razina };
export const TORANJ_MJESTO = {
  daska: { x: JAMA.x, z: JAMA.z - JAMA.d / 2, ry: 0, razmak: 2.4, voda: JAMA.razina }, // skače prema +z
  toranj: { x: JAMA.x + JAMA.w / 2, z: JAMA.z, ry: -Math.PI / 2, razmak: 2.4, voda: JAMA.razina }, // prema −x
};
export const VES_MJESTO = { cilj: JEZERO.x + 118, z: JEZERO.z, razmak: 7, voda: JEZERO.razina };

const red = (i, n, razmak) => (i - (n - 1) / 2) * razmak;
/** Točka na atletskoj stazi, `d` metara prije cilja (negativno = iza cilja). */
export function naOvalu(i, d) {
  const r = OVAL.r + OVAL.staza * (i + 0.5);
  const h = OVAL.ravno / 2;
  const prva = OVAL.cilj + h;
  if (d <= prva) return { x: OVAL.x + OVAL.cilj - d, z: OVAL.z + r, ry: Math.PI / 2 };
  const luk = Math.PI * r;
  if (d <= prva + luk) {
    const a = (d - prva) / r;
    return { x: OVAL.x - h - Math.sin(a) * r, z: OVAL.z + Math.cos(a) * r, ry: Math.PI / 2 - a };
  }
  return { x: OVAL.x - h + (d - prva - luk), z: OVAL.z - r, ry: -Math.PI / 2 };
}
/** Gdje je natjecatelj u svijetu: i = njegova staza, n = stanje nastupa (x, y). */
export const MJESTO = {
  trcanje(i, br, x, y, S) {
    // ravne utrke idu ravnim produžetkom, a 200 m kroz zavoj
    if (S.m <= 110) return { x: OVAL.x + OVAL.cilj - S.m + x, y: SPORT_Y + y, z: OVAL.z + OVAL.r + OVAL.staza * (i + 0.5), ry: Math.PI / 2 };
    const p = naOvalu(i, S.m - x);
    return { ...p, y: SPORT_Y + y };
  },
  dalj: (i, br, x, y) => ({ x: DALJ_MJESTO.x - DALJ.zalet + x, y: SPORT_Y + y, z: DALJ_MJESTO.z + red(i, br, DALJ_MJESTO.razmak), ry: Math.PI / 2 }),
  koplje: (i, br, x, y) => ({ x: KOPLJE_MJESTO.x - KOPLJE.zalet + x, y: SPORT_Y + y, z: KOPLJE_MJESTO.z + red(i, br, KOPLJE_MJESTO.razmak), ry: Math.PI / 2 }),
  plivanje(i, br, x, y, S) {
    const d = Math.min(Math.floor(x / 50), S.m / 50 - 1);
    const tamo = d % 2 === 0;
    const u = Math.min(x - d * 50, 49.2);
    return { x: BAZEN_MJESTO.x0 + (tamo ? u : 50 - u), y: BAZEN_MJESTO.voda + y, z: BAZEN_MJESTO.z + red(i, br, BAZEN_MJESTO.razmak), ry: tamo ? Math.PI / 2 : -Math.PI / 2 };
  },
  skokovi(i, br, x, y, S) {
    const T = TORANJ_MJESTO[S];
    const o = red(i, br, T.razmak);
    const c = Math.cos(T.ry);
    const s = Math.sin(T.ry);
    return { x: T.x + s * x + c * o, y: T.voda + y, z: T.z + c * x - s * o, ry: T.ry };
  },
  veslanje: (i, br, x, y, S) => ({ x: VES_MJESTO.cilj - S.m + x, y: VES_MJESTO.voda, z: VES_MJESTO.z + red(i, br, VES_MJESTO.razmak) - y, ry: Math.PI / 2 }),
};

/** „U metu”: koliko je meta daleko od crte. Ista je svima u istom bacanju, a svako bacanje druga. */
export const metaKoplja = (sjeme, pokusaj) => 20 + Math.floor(rng((sjeme >>> 0) + pokusaj * 101)() * 17);

/** Sve što zajednička klasa mora znati o disciplini. */
export const DISCIPLINE = {
  trcanje: { ruka: 'trk', novi: (s, staza, sjeme, v) => new Trcanje(s, staza, v), pokusaja: 1, start: true, medalje: { m100: [12.4, 13.6, 15.5], prepone: [13.4, 15.2, 18], m200: [23.5, 26, 30] } },
  dalj: { ruka: 'zalet', novi: (s, staza, sjeme, v) => new Zalet(s, 'dalj', v), pokusaja: DALJ.pokusaja, medalje: { '': [6.4, 5, 3.5], mjesec: [11.5, 9, 6.3] } },
  koplje: { ruka: 'zalet', novi: (s, staza, sjeme, v, br = 0) => new Zalet(s, 'koplje', v, v === 'meta' ? metaKoplja(sjeme, br) : 0), pokusaja: KOPLJE.pokusaja, medalje: { '': [57, 47, 35], meta: [90, 72, 40] } },
  plivanje: { ruka: 'pliv', novi: (s, staza, sjeme, v) => new Plivanje(s, staza, v), pokusaja: 1, start: true, medalje: { m50: [24.5, 30, 38], m100: [52, 63, 80] } },
  skokovi: { ruka: 'skok', novi: (s, staza, sjeme, v) => new SkokUVodu(s, staza, v), pokusaja: SKOKOVA, zbroj: true, medalje: { daska: [215, 160, 100], toranj: [230, 175, 110], bomba: [170, 130, 80] } },
  veslanje: { ruka: 'ves', novi: (s, staza, sjeme, v) => new Veslanje(s, staza, sjeme, v), pokusaja: 1, start: true, medalje: { m120: [32, 39, 50], m240: [73, 90, 115] } },
};
export const PAUZA = 2.6; // sekundi između pokušaja

/** Konačni rezultat iz pokušaja: najbolji, ili zbroj kod skokova u vodu. null = nije završio. */
export function ukupno(sport, l) {
  if (!l?.length) return null;
  return DISCIPLINE[sport].zbroj ? Math.round(l.reduce((a, b) => a + b, 0) * 100) / 100 : Math.max(...l);
}
/** Poredak: [{ id, v }], tko nije završio je zadnji. */
export function poredak(def, r) {
  return Object.entries(r).map(([id, v]) => ({ id, v })).sort((a, b) => (a.v == null) - (b.v == null) || (def.manje ? a.v - b.v : b.v - a.v));
}
export const TORNJEVI = TORANJ;
