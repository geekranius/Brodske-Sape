// Ukrasi: izgled psa i uređenje doma u Divljini. Samo podaci i čiste funkcije (koriste ih igra,
// Worker i testovi), bez Three.js i DOM-a.
//
// Pravilo: ukras NIKAD ne mijenja snagu, statse, XP ni napredak. Zato ovdje nema nijednog polja
// sa statsima, a dijelovi doma s oznakom `ukras` ne svijetle sjenama, ne zaustavljaju ih, ne
// daju XP i ne broje se u jačinu noći.
//
// Kako se dolazi do ukrasa (točno jedno polje):
//   kosti  — kupuje se kostima iz igre
//   uvjet  — osvaja se igrom: { razina } ili { questovi }
//   eur    — „Podrži igru”: cijena u eurima, kupuje odrasla osoba izvan igre (Ko-fi)

export const UTORI = [
  { id: 'glava', name: 'Glava', icon: '🎩' },
  { id: 'vrat', name: 'Vrat', icon: '🎀' },
  { id: 'leda', name: 'Leđa', icon: '🦋' },
  { id: 'rep', name: 'Rep', icon: '✨' },
  { id: 'trag', name: 'Trag', icon: '🐾' },
];

// ---------------------------------------------------------------- ukrasi za psa
export const UKRASI_PAS = {
  g_kapica: { utor: 'glava', name: 'Rođendanska kapica', icon: '🥳', kosti: 120, opis: 'šarena kapica s kićankom' },
  g_bozic: { utor: 'glava', name: 'Božićna kapa', icon: '🎅', kosti: 200, opis: 'crvena kapa s bijelim cofom' },
  g_cvijece: { utor: 'glava', name: 'Vjenčić od cvijeća', icon: '🌼', kosti: 250, opis: 'vjenčić s livade' },
  g_gusar: { utor: 'glava', name: 'Gusarski šešir', icon: '🏴‍☠️', kosti: 600, opis: 'za kapetana Save' },
  g_rogovi: { utor: 'glava', name: 'Sobovi rogovi', icon: '🦌', uvjet: { razina: 8 }, opis: 'rogovi za zimske dane' },
  g_carobnjak: { utor: 'glava', name: 'Čarobnjački šešir', icon: '🧙', uvjet: { razina: 20 }, opis: 'plavi šešir sa zvijezdama' },
  g_jednorog: { utor: 'glava', name: 'Rog jednoroga', icon: '🦄', eur: 3, opis: 'sedefasti rog i grivica u duginim bojama' },
  g_kruna: { utor: 'glava', name: 'Kristalna kruna', icon: '👑', eur: 5, opis: 'kruna od svijetlih kristala' },

  v_marama: { utor: 'vrat', name: 'Crvena marama', icon: '🧣', kosti: 80, opis: 'marama s bijelim točkama' },
  v_masna: { utor: 'vrat', name: 'Leptir-mašna', icon: '🎀', kosti: 150, opis: 'za svečane prilike' },
  v_sal: { utor: 'vrat', name: 'Prugasti šal', icon: '🧶', kosti: 220, opis: 'topli pleteni šal' },
  v_licitar: { utor: 'vrat', name: 'Licitarsko srce', icon: '❤️', uvjet: { razina: 5 }, opis: 'crveno srce s bijelim šarama' },

  l_ruksak: { utor: 'leda', name: 'Mali ruksak', icon: '🎒', kosti: 300, opis: 'ruksak za izlet na Dilj' },
  l_plast: { utor: 'leda', name: 'Plašt junaka', icon: '🦸', kosti: 500, opis: 'crveni plašt koji vijori' },
  l_andjeo: { utor: 'leda', name: 'Bijela krila', icon: '🕊️', uvjet: { razina: 35 }, opis: 'velika pernata krila' },
  l_leptir: { utor: 'leda', name: 'Leptirova krila', icon: '🦋', eur: 3, opis: 'šarena krila koja mašu' },
  l_zmaj: { utor: 'leda', name: 'Zmajeva krila', icon: '🐉', eur: 5, opis: 'velika zmajeva krila s kandžama' },

  r_masna: { utor: 'rep', name: 'Mašna na repu', icon: '🎗️', kosti: 100, opis: 'mašna koja maše s repom' },
  r_prsten: { utor: 'rep', name: 'Svjetleći prsten', icon: '💫', uvjet: { razina: 15 }, opis: 'prsten koji svijetli oko repa' },

  t_lisce: { utor: 'trag', name: 'Jesenje lišće', icon: '🍂', kosti: 400, opis: 'iza psa leti lišće' },
  t_srca: { utor: 'trag', name: 'Srca', icon: '💕', uvjet: { questovi: 25 }, opis: 'iza psa lebde srca' },
  t_zvijezde: { utor: 'trag', name: 'Zvijezde', icon: '⭐', uvjet: { razina: 25 }, opis: 'iza psa ostaju zvijezde' },
  t_duga: { utor: 'trag', name: 'Dugin trag', icon: '🌈', eur: 3, opis: 'trag u svim duginim bojama' },
};

// ---------------------------------------------------------------- ukrasi za dom (Divljina)
// Isti id je dio gradnje (DIJELOVI u gradnja-podaci.js). Kad ga imaš, postavljaš ga besplatno i
// koliko god puta želiš. zidni = visi na zidu; tepih = leži na podu, a na njega ide namještaj.
export const UKRASI_KUCA = {
  u_slika_tvrdava: { name: 'Slika: Tvrđava', icon: '🖼️', zidni: true, kosti: 150, opis: 'slika brodske Tvrđave' },
  u_slika_sava: { name: 'Slika: Zalazak na Savi', icon: '🌅', zidni: true, kosti: 150, opis: 'slika Save u sumrak' },
  u_sat: { name: 'Zidni sat', icon: '🕰️', zidni: true, kosti: 180, opis: 'sat koji pokazuje pravo vrijeme' },
  u_slika_sape: { name: 'Slika: Šapice', icon: '🎨', zidni: true, kosti: 200, opis: 'četiri šapice u jarkim bojama' },
  u_portret: { name: 'Portret tvog psa', icon: '🐶', zidni: true, kosti: 300, opis: 'na slici je baš tvoj pas' },
  u_lampice: { name: 'Šarene lampice', icon: '🎄', zidni: true, uvjet: { razina: 10 }, opis: 'niz lampica uz vrh zida' },
  u_portret_zlatni: { name: 'Zlatni portret', icon: '🏆', zidni: true, eur: 3, opis: 'veliki portret tvog psa u zlatnom okviru' },
  u_neon: { name: 'Neonska šapa', icon: '💜', zidni: true, eur: 3, opis: 'svijetli znak u obliku šape' },

  u_tepih: { name: 'Okrugli tepih', icon: '🔴', tepih: true, kosti: 120, opis: 'mekani tepih; na njega ide namještaj' },
  u_tepih_sapa: { name: 'Tepih sa šapom', icon: '🐾', tepih: true, kosti: 250, opis: 'plavi tepih s velikom šapom' },

  u_biljka: { name: 'Sobna biljka', icon: '🪴', kosti: 140, opis: 'velika biljka u tegli' },
  u_snjegovic: { name: 'Snjegović', icon: '⛄', kosti: 200, opis: 'ne topi se ni ljeti' },
  u_lampa: { name: 'Stojeća lampa', icon: '💡', kosti: 220, opis: 'ukrasna lampa (sjene je se ne boje)' },
  u_fotelja: { name: 'Fotelja', icon: '💺', kosti: 250, opis: 'zelena fotelja s jastukom' },
  u_polica: { name: 'Polica s knjigama', icon: '📚', kosti: 300, opis: 'puna knjiga o psima' },
  u_bor: { name: 'Okićeni bor', icon: '🎄', kosti: 300, opis: 'bor s kuglicama i zvijezdom' },
  u_kauc: { name: 'Kauč', icon: '🛋️', kosti: 350, opis: 'udoban kauč za cijeli čopor' },
  u_akvarij: { name: 'Akvarij', icon: '🐠', kosti: 700, opis: 'ribice koje plivaju' },
  u_baloni: { name: 'Luk od balona', icon: '🎈', uvjet: { razina: 12 }, opis: 'za rođendan ili tulum' },
  u_klavir: { name: 'Klavir', icon: '🎹', uvjet: { questovi: 30 }, opis: 'crni klavir sa stolčićem' },
  u_krevet_kralj: { name: 'Kraljevski krevet', icon: '🛏️', eur: 5, opis: 'krevet s baldahinom za psa' },
  u_fontana: { name: 'Fontana sa psom', icon: '⛲', eur: 5, opis: 'kamena fontana s kipom psa' },
};

export const UKRASI = { ...UKRASI_PAS, ...UKRASI_KUCA };
export const UKRAS_IDS = Object.keys(UKRASI);
export const PODRSKA_IDS = UKRAS_IDS.filter((id) => UKRASI[id].eur);
export const eurTekst = (n) => `${Number(n).toFixed(2).replace('.', ',')} €`;

// dijelovi gradnje iz ukrasa za dom (dodaju se na kraj DIJELOVI)
export const dijeloviUkrasa = () => Object.fromEntries(Object.entries(UKRASI_KUCA).map(([id, u]) => [id, {
  name: u.name, icon: u.icon, opis: u.opis, grupa: 'uredenje', level: 1, cijena: {}, ukras: true,
  ...(u.zidni ? { zidni: true } : {}), ...(u.tepih ? { tepih: true } : {}),
}]));

// ---------------------------------------------------------------- stanje (progress.ukrasi)
export function popraviUkrase(s) {
  const out = { ima: {}, nosi: {}, javljeno: {} };
  for (const id of Object.keys(s?.ima || {})) if (UKRASI[id]?.kosti && s.ima[id]) out.ima[id] = 1;
  for (const id of Object.keys(s?.javljeno || {})) if (UKRASI[id]) out.javljeno[id] = 1;
  for (const [utor, id] of Object.entries(s?.nosi || {})) if (UKRASI_PAS[id]?.utor === utor) out.nosi[utor] = id;
  return out;
}

/** ctx = { razina, questovi, kupljeno: Set, sve } */
export function imaUkras(st, id, ctx = {}) {
  const u = UKRASI[id];
  if (!u) return false;
  if (ctx.sve) return true;
  if (u.eur) return !!ctx.kupljeno?.has(id);
  if (u.uvjet) return (ctx.razina || 1) >= (u.uvjet.razina || 0) && (ctx.questovi || 0) >= (u.uvjet.questovi || 0);
  return !!st?.ima?.[id];
}

/** Kako se dolazi do ukrasa, riječima. */
export function kakoDo(id) {
  const u = UKRASI[id];
  if (!u) return '';
  if (u.eur) return 'Ukras iz „Podrži igru”.';
  if (u.uvjet?.razina) return `Dobiješ ga na razini ${u.uvjet.razina}.`;
  if (u.uvjet?.questovi) return `Dobiješ ga kad završiš ${u.uvjet.questovi} questova.`;
  return `Cijena: ${u.kosti} kostiju.`;
}

/** Kupnja kostima: promijeni stanje i vrati null, ili razlog zašto ne može. */
export function kupiKostima(st, progress, id) {
  const u = UKRASI[id];
  if (!u?.kosti) return 'Ovaj ukras se ne kupuje kostima.';
  if (st.ima[id]) return 'Već ga imaš.';
  if ((progress.bones || 0) < u.kosti) return `Fali ti još ${u.kosti - (progress.bones || 0)} kostiju.`;
  progress.bones -= u.kosti;
  st.ima[id] = 1;
  return null;
}

// ---------------------------------------------------------------- mreža: „g_gusar,l_plast”
export const nosiTekst = (nosi) => Object.values(nosi || {}).filter((id) => UKRASI_PAS[id]).join(',');
export function nosiIzTeksta(s) {
  const out = {};
  for (const id of String(s || '').split(',')) {
    const u = Object.hasOwn(UKRASI_PAS, id) ? UKRASI_PAS[id] : null;
    if (u) out[u.utor] = id;
  }
  return out;
}

// ---------------------------------------------------------------- kod podrške
// Kod veže uplatu na Ko-fiju uz račun igrača. Bez slova i brojki koje se lako zamijene (0/O, 1/I).
export const PODRSKA_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function kodIzTeksta(t) {
  const m = String(t || '').toUpperCase().match(/SAPA[\s-]*([A-HJ-NP-Z2-9]{6})(?![A-Z0-9])/);
  return m ? `SAPA-${m[1]}` : null;
}
export function bonIzTeksta(t) {
  const m = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').match(/^(?:DAR)?([A-HJ-NP-Z2-9]{10})$/);
  return m ? `DAR-${m[1]}` : null;
}
