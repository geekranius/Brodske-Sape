// Dolina skloništa: zajednički podaci i pravila bez DOM-a i bez Three.js.
// Koriste ih igra (sklonista.js), stranica skloništa (skloniste-portal.js), Worker i testovi.
//
// Pravilo projekta: u igri se kao STVARNI prikazuju samo psi koje je unijelo odobreno sklonište.
// Dok ih nema, tu je ogledno sklonište s izmišljenim psima i to na njemu jasno piše.
import { cistiMojPas, ZADANI_IZGLED } from './mojpas.js';
import { jednina } from './jezik.js';

export const MJESTA_BROJ = 12; // parcela za skloništa u svijetu
export const PSI_MAX = 150; // pasa po skloništu
export const PSI_U_DVORISTU = 14; // u jednom dvorištu; ostali se pozovu s oglasne ploče
export const SVJEZE_DANA = 21; // nakon toliko dana bez potvrde piše da podaci možda nisu točni
export const SLIKA_MAX = 200000; // znakova base64 (oko 150 kB)
export const SLIKA_PRIJAVE_MAX = 340000; // slika ekrana uz prijavu greške (oko 250 kB)

export const STATUSI = {
  dostupan: { ime: 'traži dom', icon: '🏠' },
  rezerviran: { ime: 'rezerviran', icon: '⏳' },
  lijecenje: { ime: 'na oporavku', icon: '🩹' },
  udomljen: { ime: 'udomljen', icon: '❤️' },
};
export const NARAVI = {
  razigran: { m: 'razigran', z: 'razigrana', icon: '🎾', savjet: 'Obožava lopticu.' },
  miran: { m: 'miran', z: 'mirna', icon: '😌', savjet: 'Najviše voli društvo i maženje.' },
  sramezljiv: { m: 'sramežljiv', z: 'sramežljiva', icon: '🫣', savjet: 'Prilazi polako i ne trči. Ohrabrivanje puno znači.' },
  energican: { m: 'energičan', z: 'energična', icon: '⚡', savjet: 'Treba duge šetnje.' },
};
export const VELICINE = { mali: 'mali', srednji: 'srednji', veliki: 'veliki' };
export const SLAZE = { da: 'da', ne: 'ne', '?': 'još ne znamo' };

// ------------------------------------------------------------------ čišćenje unosa
const tekst = (v, max, red = false) =>
  String(v ?? '')
    .replace(red ? /[\u0000-\u0009\u000b-\u001f\u007f<>]/g : /[\u0000-\u001f\u007f<>]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim()
    .slice(0, max);
const izbor = (v, popis, d) => (Object.prototype.hasOwnProperty.call(popis, v) ? v : d);
const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;

/** Samo https (http se pretvara), bez korisničkog imena u adresi. Neispravno → ''. */
export function cistiUrl(v) {
  let s = String(v ?? '').trim();
  if (!s) return '';
  if (/^http:\/\//i.test(s)) s = 'https://' + s.slice(7);
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' || u.username || u.password || !u.hostname.includes('.')) return '';
    return u.href.length <= 300 ? u.href : '';
  } catch {
    return '';
  }
}
export function cistiMail(v) {
  const s = String(v ?? '').trim().toLowerCase();
  return EMAIL_RE.test(s) && s.length <= 254 ? s : '';
}
/** Hrvatski IBAN s ispravnim kontrolnim brojem, inače ''. */
export function cistiIban(v) {
  const s = String(v ?? '').toUpperCase().replace(/\s/g, '');
  if (!/^HR\d{19}$/.test(s)) return '';
  let r = 0;
  for (const z of s.slice(4) + '1727' + s.slice(2, 4)) r = (r * 10 + Number(z)) % 97;
  return r === 1 ? s : '';
}
const telefon = (v) => String(v ?? '').replace(/[^\d+ /()-]/g, '').trim().slice(0, 30);

/** Javni podaci skloništa. */
export function cistiSkloniste(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const ime = tekst(raw.ime, 60);
  const mjesto = tekst(raw.mjesto, 40);
  if (ime.length < 3 || mjesto.length < 2) return null;
  const don = Array.isArray(raw.donacije) ? raw.donacije : [];
  return {
    ime,
    mjesto,
    opis: tekst(raw.opis, 600, true),
    web: cistiUrl(raw.web),
    tel: telefon(raw.tel),
    mail: cistiMail(raw.mail),
    posjeti: tekst(raw.posjeti, 120), // radno vrijeme za posjete
    iban: cistiIban(raw.iban),
    primatelj: tekst(raw.primatelj, 90), // ime na računu za uplatu
    donirajUrl: cistiUrl(raw.donirajUrl),
    bonMail: cistiMail(raw.bonMail), // kamo roditelj pošalje kod poklon bona (inače javni mail)
    boja: /^#[0-9a-f]{6}$/i.test(raw.boja || '') ? raw.boja.toLowerCase() : '#5f8f5a',
    donacije: don
      .map((d) => ({ naziv: tekst(d?.naziv, 50), url: cistiUrl(d?.url), opis: tekst(d?.opis, 120), ...(d?.bon ? { bon: true } : {}) }))
      .filter((d) => d.naziv && d.url)
      .slice(0, 6),
  };
}

/** Trgovine čiji poklon bon sklonište prima. Samo ono što je sklonište samo potvrdilo, i ako ima kamo poslati kod. */
export const bonovi = (s) => (s?.bonMail || s?.mail ? (s.donacije || []).map((d, i) => ({ ...d, i })).filter((d) => d.bon) : []);

/** Jedan pas. godina = godina rođenja (procjena), slika se šalje odvojeno. */
export function cistiPsa(raw, godinaSad = new Date().getFullYear()) {
  if (!raw || typeof raw !== 'object') return null;
  const izgled = cistiMojPas({ ...ZADANI_IZGLED, ...(raw.izgled || {}), ime: raw.ime, spol: raw.spol, pasmina: raw.pasmina });
  const ime = tekst(raw.ime, 16);
  // ime psa ide i u „Moj pas”, pa vrijede ista pravila (slova, brojke, razmak, točka, crtica)
  if (!ime || izgled.ime !== ime) return null;
  const g = Math.round(Number(raw.godina));
  const s = raw.slaze && typeof raw.slaze === 'object' ? raw.slaze : {};
  return {
    ime,
    spol: izgled.spol,
    pasmina: izgled.pasmina,
    godina: g >= godinaSad - 30 && g <= godinaSad ? g : null,
    velicina: izbor(raw.velicina, VELICINE, 'srednji'),
    narav: izbor(raw.narav, NARAVI, 'miran'),
    opis: tekst(raw.opis, 700, true),
    slaze: { djeca: izbor(s.djeca, SLAZE, '?'), psi: izbor(s.psi, SLAZE, '?'), macke: izbor(s.macke, SLAZE, '?') },
    cip: !!raw.cip,
    cijepljen: !!raw.cijepljen,
    kastriran: !!raw.kastriran,
    status: izbor(raw.status, STATUSI, 'dostupan'),
    url: cistiUrl(raw.url), // stranica ovog psa na webu skloništa
    // što izvor ne navodi: u igri se ne prikazuje kao činjenica
    ...(Array.isArray(raw.nep) ? { nep: raw.nep.filter((x) => ['spol', 'pasmina', 'velicina', 'narav'].includes(x)) } : {}),
    izgled,
  };
}

/** Fotografija kao data URL (jpeg ili webp). Vraća { tip, b64 } ili null. */
export function cistiSliku(dataUrl, max = SLIKA_MAX) {
  const m = String(dataUrl || '').match(/^data:image\/(jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!m || m[2].length > max) return null;
  // početak datoteke mora odgovarati vrsti (jpeg FF D8 FF, webp „RIFF”)
  if (m[1] === 'jpeg' ? !m[2].startsWith('/9j/') : !m[2].startsWith('UklGR')) return null;
  return { tip: `image/${m[1]}`, b64: m[2] };
}

export function cistiPartnera(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const naziv = tekst(raw.naziv, 60);
  if (!naziv) return null;
  return {
    naziv,
    vrsta: izbor(raw.vrsta, PARTNERI_VRSTE, 'trgovina'),
    mjesto: tekst(raw.mjesto, 40),
    url: cistiUrl(raw.url),
    ponuda: tekst(raw.ponuda, 160), // što svi vide, npr. „10 % za udomljene pse”
  };
}
export const PARTNERI_VRSTE = { trgovina: '🛍️ Trgovina', veterinar: '🩺 Veterinar', skola: '🎓 Škola za pse', drugo: '🤝 Partner' };

export const dobPsa = (p, sad = new Date().getFullYear()) => {
  if (!p.godina) return 'dob nepoznata';
  const n = sad - p.godina;
  if (n <= 0) return 'mlađi od godinu dana';
  const d = n % 10;
  const s = n % 100;
  return `oko ${n} ${jednina(n) ? 'godinu' : d >= 2 && d <= 4 && (s < 12 || s > 14) ? 'godine' : 'godina'}`;
};
export const naravPsa = (p) => NARAVI[p.narav]?.[p.spol === 'ženka' ? 'z' : 'm'] || '';
export const svjeze = (potvrdjeno, sad = Date.now()) => !!potvrdjeno && sad - potvrdjeno < SVJEZE_DANA * 86400000;

const trazeDom = (s) => s.psi.filter((p) => p.status !== 'udomljen');

/**
 * Koje je sklonište na kojoj parceli. Veliko sklonište dobije više dvorišta (dok ima mjesta), pa svi
 * njegovi psi stanu u svijet. Kad je skloništa više nego parcela, zadnja je „gostujuća” i na njoj je
 * ono koje je igrač odabrao na info točki. Vraća po parceli { ...skloniste, psi, dio, dijelova }.
 */
export function raspored(lista, gost = null, n = MJESTA_BROJ) {
  const out = new Array(n).fill(null);
  if (lista.length <= n) {
    const k = lista.map(() => 1);
    for (let jos = n - lista.length - 1; jos > 0; jos--) {
      // jedno mjesto uvijek ostane slobodno za novo sklonište
      let naj = -1;
      lista.forEach((s, i) => {
        const g = trazeDom(s).length / k[i];
        if (g > PSI_U_DVORISTU && (naj < 0 || g > trazeDom(lista[naj]).length / k[naj])) naj = i;
      });
      if (naj < 0) break;
      k[naj] += 1;
    }
    let j = 0;
    lista.forEach((s, i) => {
      const psi = trazeDom(s);
      const po = Math.ceil(psi.length / k[i]);
      for (let d = 0; d < k[i]; d++) out[j++] = { ...s, psi: psi.slice(d * po, (d + 1) * po), dio: d + 1, dijelova: k[i] };
    });
    return out;
  }
  for (let i = 0; i < n - 1; i++) out[i] = lista[i];
  out[n - 1] = lista.slice(n - 1).find((s) => s.id === gost) || lista[n - 1];
  return out;
}

/** Tko je danas u dvorištu: pozvani s ploče, pa prijatelji, pa ostali redom (svaki dan drugi). */
export function uDvoristu(psi, { pozvani = [], prijatelji = [], dan = '', max = PSI_U_DVORISTU } = {}) {
  const tu = psi.filter((p) => p.status !== 'udomljen');
  let h = 0;
  for (const c of dan) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pomak = tu.length ? h % tu.length : 0;
  const red = [...tu.slice(pomak), ...tu.slice(0, pomak)];
  const rang = (p) => (pozvani.includes(p.id) ? 0 : prijatelji.includes(p.id) ? 1 : 2);
  return red.map((p, i) => ({ p, i })).sort((a, b) => rang(a.p) - rang(b.p) || a.i - b.i).slice(0, max).map((x) => x.p);
}

// ------------------------------------------------------------------ briga i povjerenje
// Svaka briga jednom dnevno po psu diže povjerenje (0–100, pet srca). Povjerenje nikad ne pada:
// pas te ne zaboravi i nitko nije kažnjen kad jedan dan ne igra.
export const BRIGA = {
  hrana: { icon: '🍖', ime: 'Nahrani', gotovo: 'Danas nahranjeno', p: 7, xp: 8, bones: 0, cijena: 3 },
  voda: { icon: '💧', ime: 'Natoči vodu', gotovo: 'Zdjela je puna', p: 4, xp: 4, bones: 0, cijena: 0 },
  hrabri: { icon: '💛', ime: 'Ohrabri', gotovo: 'Danas ohrabreno', p: 8, xp: 10, bones: 3, cijena: 0 },
  lopta: { icon: '🎾', ime: 'Loptica', gotovo: 'Loptica odigrana', p: 11, xp: 20, bones: 8, cijena: 0 },
  setnja: { icon: '🦮', ime: 'Šetnja', gotovo: 'Danas ste šetali', p: 14, xp: 26, bones: 12, cijena: 0 },
};
// uz ono što odgovara njegovoj naravi povjerenje raste brže
export const OMILJENO = { razigran: 'lopta', miran: 'hrabri', sramezljiv: 'hrabri', energican: 'setnja' };
export const DNEVNO_MAX = { xp: 260, bones: 90 };

export function novoStanje() {
  return { darovi: {}, dar: '', psi: {}, gost: null, dan: '', xp: 0, bones: 0, kodovi: [], udomljeni: [], zahvale: 0 };
}
export function popraviStanje(raw) {
  const z = novoStanje();
  if (!raw || typeof raw !== 'object') return z;
  const s = { ...z, ...raw };
  if (!s.psi || typeof s.psi !== 'object') s.psi = {};
  if (!s.darovi || typeof s.darovi !== 'object') s.darovi = {};
  if (!Array.isArray(s.kodovi)) s.kodovi = [];
  if (!Array.isArray(s.udomljeni)) s.udomljeni = [];
  return s;
}
export const srca = (p) => Math.min(5, Math.floor((p || 0) / 20));

/** Upiši brigu. Mijenja st. Vraća { prvi, p, srce (novo srce ili 0), xp, bones }. */
export function upisiBrigu(st, pas, vrsta, dan) {
  const b = BRIGA[vrsta];
  const s = (st.psi[pas.id] = st.psi[pas.id] || { p: 0, dan: '', d: {} });
  if (s.dan !== dan) {
    s.dan = dan;
    s.d = {};
  }
  if (st.dan !== dan) {
    st.dan = dan;
    st.xp = 0;
    st.bones = 0;
  }
  if (s.d[vrsta]) return { prvi: false, p: s.p, srce: 0, xp: 0, bones: 0 };
  s.d[vrsta] = 1;
  s.ime = pas.ime;
  const prije = srca(s.p);
  s.p = Math.min(100, s.p + b.p + (OMILJENO[pas.narav] === vrsta ? 5 : 0));
  const xp = Math.min(b.xp, DNEVNO_MAX.xp - st.xp);
  const bones = Math.min(b.bones, DNEVNO_MAX.bones - st.bones);
  st.xp += xp;
  st.bones += bones;
  const sada = srca(s.p);
  return { prvi: true, p: s.p, srce: sada > prije ? sada : 0, xp, bones };
}
export const danas = (st, id, vrsta, dan) => !!(st.psi[id] && st.psi[id].dan === dan && st.psi[id].d[vrsta]);

// ------------------------------------------------------------------ kodovi skloništa
export const KOD_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const KOD_RE = /^[A-HJKMNP-Z2-9]{8}$/;
export const cistiKod = (k) => String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const PAKETI = {
  udomljen: { bones: 500, xp: 400, item: 'collar_udomljen', ach: 'sk_udomitelj', ime: 'Paket dobrodošlice za udomljenog psa' },
  // donacija je čist dar: samo zahvala i značka, nikad kosti, XP ili oprema
  donacija: { ach: 'sk_donator', ime: 'Zahvala za donaciju' },
};

// ------------------------------------------------------------------ ogledno sklonište
const OG = (id, ime, spol, pasmina, god, velicina, narav, opis, boje, look, extra = {}) => ({
  id: `ogledni-${id}`,
  slika: null,
  srca: 0,
  ...cistiPsa({
    ime, spol, pasmina, velicina, narav, opis, godina: new Date().getFullYear() - god,
    slaze: { djeca: 'da', psi: 'da', macke: '?' }, cip: true, cijepljen: true, kastriran: god > 1,
    izgled: { boje, ...look }, ...extra,
  }),
});
export const OGLEDNO = {
  id: 'ogledno',
  ogledno: true,
  ime: 'Ogledno sklonište Livada',
  mjesto: 'Slavonski Brod (izmišljeno)',
  opis: 'Ovo sklonište i njegovi psi su izmišljeni. Pokazuju kako će izgledati stvarna skloništa kad se prijave.',
  web: '', tel: '', mail: '', posjeti: '', boja: '#e07a3f', donacije: [], potvrdjeno: 0,
  psi: [
    OG('luna', 'Luna', 'ženka', 'mješanka', 3, 'srednji', 'sramezljiv', 'Luna se boji glasnih zvukova. Kad joj daš vremena, spusti glavu na tvoju šapu.', { coat: 0x2d2a2a, light: 0xf0e6d8, dark: 0x191717, ear: 0x2d2a2a, eye: 0x6b4423, nose: 0x141212 }, { uzorak: 'tuxedo', usi: 'floppy', rep: 'saber' }),
    OG('bobi', 'Bobi', 'muško', 'terijer mješanac', 2, 'mali', 'razigran', 'Bobi bi lopticu donosio od jutra do mraka. I onda još jednom.', { coat: 0xd8b07a, light: 0xf7ecd9, dark: 0x8a5a34, ear: 0xa8743f, eye: 0x4a2f1c, nose: 0x221a16 }, { uzorak: 'patch', usi: 'fold', rep: 'short', velicina: 0.8, dlaka: 1.1 }),
    OG('medo', 'Medo', 'muško', 'ovčarski mješanac', 8, 'veliki', 'miran', 'Medo je stariji gospodin. Ne treba mu puno: topla deka i netko tko sjedne kraj njega.', { coat: 0x9a6b3f, light: 0xd9b98a, dark: 0x3a2a20, ear: 0x6a4528, eye: 0x4a3020, nose: 0x1c1614 }, { uzorak: 'saddle', usi: 'semi', rep: 'bushy', velicina: 1.16, dlaka: 1.13 }),
    OG('iskra', 'Iskra', 'ženka', 'haski mješanka', 4, 'veliki', 'energican', 'Iskra trči brže od vjetra. Traži nekoga tko voli duge šetnje.', { coat: 0x8d939c, light: 0xf5f5f2, dark: 0x3d434c, ear: 0x3d434c, eye: 0x6ec6ff, nose: 0x1a1a1e }, { uzorak: 'husky', usi: 'erect', rep: 'curl', velicina: 1.06, dlaka: 1.1 }),
    OG('zuti', 'Žuti', 'muško', 'labrador mješanac', 5, 'veliki', 'razigran', 'Žuti pozdravlja svakoga kao najboljeg prijatelja.', { coat: 0xe6c687, light: 0xf8ecd0, dark: 0xb98d4e, ear: 0xcfa361, eye: 0x4a3020, nose: 0x2a201a }, { uzorak: 'plain', usi: 'floppy', rep: 'saber', velicina: 1.1 }),
  ],
};

/** Što se prikazuje: prvo skloništa koja imaju pse; ogledno samo dok nema nijednog stvarnog psa. */
export function zaPrikaz(stvarna) {
  const ima = (s) => s.psi.some((p) => p.status !== 'udomljen');
  const sa = stvarna.filter(ima);
  const bez = stvarna.filter((s) => !ima(s));
  return sa.length ? [...sa, ...bez] : [OGLEDNO, ...bez];
}
