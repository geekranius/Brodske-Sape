// Ukrasi u stilovima: samo podaci (modeli su u ukrasi-stil.js i ukrasi-odjeca.js, tragovi u
// ukrasi-slike.js). Spajaju se u UKRASI_PAS u ukrasi-podaci.js.
//   stil: 'z' za kujice, 'm' za mužjake, 's' za sve. To je samo filtar: svaki pas nosi što želi.
//   boja: ukras se može obojiti, a ovo je boja s kojom dolazi.

/** Boje za bojanje ukrasa. Slovo ide mrežom i u spremljeni napredak, zato se ne mijenja. */
export const PALETA = {
  a: { name: 'crvena', hex: 0xe23a3f },
  b: { name: 'narančasta', hex: 0xff8a2f },
  c: { name: 'žuta', hex: 0xffd23f },
  d: { name: 'zelena', hex: 0x4fae4a },
  e: { name: 'mentol', hex: 0x5fe0b8 },
  f: { name: 'tirkizna', hex: 0x2fb8c8 },
  g: { name: 'plava', hex: 0x2f6fe0 },
  h: { name: 'nebeska', hex: 0x8fd0ff },
  i: { name: 'ljubičasta', hex: 0x8a4fe0 },
  j: { name: 'ciklama', hex: 0xf0409a },
  k: { name: 'roza', hex: 0xffa8cc },
  l: { name: 'bijela', hex: 0xf7f4ee },
  m: { name: 'crna', hex: 0x2a2732 },
  n: { name: 'smeđa', hex: 0x8f5a30 },
};

export const STILOVI = [
  { id: '', name: 'Svi stilovi', icon: '🎨' },
  { id: 'z', name: 'Za kujice', icon: '🎀' },
  { id: 'm', name: 'Za mužjake', icon: '🏆' },
  { id: 's', name: 'Fora za sve', icon: '🤪' },
];

export const UKRASI_STIL = {
  // ------------------------------------------------------------ glava
  g_tijara: { utor: 'glava', stil: 'z', name: 'Tijara', icon: '👸', kosti: 450, boja: 0xff6fb0, opis: 'zlatna tijara s velikim draguljem' },
  g_masna: { utor: 'glava', stil: 'z', name: 'Velika mašna', icon: '🎀', kosti: 160, boja: 0xf0409a, opis: 'mašna veća od ušiju' },
  g_dama: { utor: 'glava', stil: 'z', name: 'Damski šešir', icon: '👒', kosti: 380, boja: 0xffa8cc, opis: 'široki šešir s ružama' },
  g_beretka: { utor: 'glava', stil: 'z', name: 'Beretka', icon: '🎨', kosti: 180, boja: 0xe23a3f, opis: 'kapa za umjetničku dušu' },
  g_skoljke: { utor: 'glava', stil: 'z', name: 'Kruna od školjki', icon: '🐚', kosti: 420, boja: 0xffa8cc, opis: 'školjke, biseri i morska zvijezda' },
  g_maca: { utor: 'glava', stil: 'z', name: 'Mačje uši', icon: '🐱', kosti: 200, boja: 0x2a2732, opis: 'pas prerušen u macu' },
  g_zeko: { utor: 'glava', stil: 'z', name: 'Zečje uši', icon: '🐰', kosti: 220, boja: 0xf7f4ee, opis: 'jedno uho stoji, a drugo se savilo' },
  g_ruze: { utor: 'glava', stil: 'z', name: 'Kruna od ruža', icon: '🌹', kosti: 360, boja: 0xe23a3f, opis: 'osam ruža u krugu' },
  g_silterica: { utor: 'glava', stil: 'm', name: 'Šilterica unatrag', icon: '🧢', kosti: 180, boja: 0x2f6fe0, opis: 'šilt gleda prema repu' },
  g_mohawk: { utor: 'glava', stil: 'm', name: 'Irokeza', icon: '🤘', kosti: 320, boja: 0x4fae4a, opis: 'šiljasta frizura za rokere' },
  g_moto: { utor: 'glava', stil: 'm', name: 'Motoristička kaciga', icon: '🏍️', kosti: 480, boja: 0xe23a3f, opis: 'sjajna kaciga s tamnim vizirom' },
  g_radnik: { utor: 'glava', stil: 'm', name: 'Radnička kaciga', icon: '👷', kosti: 240, boja: 0xffd23f, opis: 'kaciga s lampom, za kopače' },
  g_detektiv: { utor: 'glava', stil: 'm', name: 'Detektivska kapa', icon: '🕵️', kosti: 340, boja: 0x8f5a30, opis: 'za njušku koja sve otkrije' },
  g_ragbi: { utor: 'glava', stil: 'm', name: 'Ragbi kaciga', icon: '🏈', uvjet: { razina: 12 }, boja: 0x2f6fe0, opis: 'kaciga s rešetkom preko njuške' },
  g_zaba: { utor: 'glava', stil: 's', name: 'Kapa žabica', icon: '🐸', kosti: 230, boja: 0x4fae4a, opis: 'kapa s velikim žabljim očima' },
  g_patka: { utor: 'glava', stil: 's', name: 'Gumena patkica', icon: '🦆', kosti: 260, opis: 'patkica koja se ljulja na glavi' },
  g_pizza: { utor: 'glava', stil: 's', name: 'Komad pizze', icon: '🍕', kosti: 280, opis: 'topla pizza, ne jesti!' },
  g_sladoled: { utor: 'glava', stil: 's', name: 'Pao sladoled', icon: '🍦', kosti: 260, boja: 0xffa8cc, opis: 'kornet je završio na glavi' },
  g_ananas: { utor: 'glava', stil: 's', name: 'Ananas', icon: '🍍', kosti: 300, opis: 'cijeli ananas s lišćem' },
  g_zarulja: { utor: 'glava', stil: 's', name: 'Dobra ideja', icon: '💡', uvjet: { questovi: 15 }, opis: 'žarulja koja svijetli iznad glave' },
  g_gnijezdo: { utor: 'glava', stil: 's', name: 'Gnijezdo s pticom', icon: '🪺', kosti: 440, boja: 0x2f6fe0, opis: 'ptica koja se ogleda oko sebe' },
  g_hobotnica: { utor: 'glava', stil: 's', name: 'Hobotnica', icon: '🐙', kosti: 520, boja: 0x8a4fe0, opis: 'hobotnica koja miče kracima' },

  // ------------------------------------------------------------ uši
  h_masnice: { utor: 'usi', stil: 'z', name: 'Mašnice na ušima', icon: '🎀', kosti: 120, boja: 0xf0409a, opis: 'po jedna na svakom uhu' },
  h_cvijet: { utor: 'usi', stil: 'z', name: 'Cvijet za uhom', icon: '🌺', kosti: 90, boja: 0xffa8cc, opis: 'veliki cvijet s listom' },
  h_nausnice: { utor: 'usi', stil: 'z', name: 'Viseće naušnice', icon: '💎', kosti: 280, boja: 0x2fb8c8, opis: 'dragulji koji se vrte' },
  h_perje: { utor: 'usi', stil: 's', name: 'Perje', icon: '🪶', kosti: 170, boja: 0x2fb8c8, opis: 'po tri pera uz svako uho' },
  h_karike: { utor: 'usi', stil: 'm', name: 'Zlatne karike', icon: '🏴‍☠️', kosti: 210, opis: 'jedna na lijevom, tri na desnom uhu' },
  h_zvijezde: { utor: 'usi', stil: 's', name: 'Zvjezdice na ušima', icon: '⭐', kosti: 150, boja: 0xffd23f, opis: 'sjajne zvijezde na ušima' },
  h_tresnje: { utor: 'usi', stil: 'z', name: 'Trešnje', icon: '🍒', kosti: 110, opis: 'par trešanja kao naušnice' },
  h_munje: { utor: 'usi', stil: 'm', name: 'Munje na ušima', icon: '⚡', kosti: 190, boja: 0xffd23f, opis: 'za najbrže pse' },
  h_pomponi: { utor: 'usi', stil: 's', name: 'Pomponi', icon: '🧶', kosti: 130, boja: 0xff8a2f, opis: 'čupave loptice na vrhu ušiju' },
  h_agent: { utor: 'usi', stil: 'm', name: 'Slušalica agenta', icon: '🕴️', kosti: 250, opis: 'tajni agent te sluša' },

  // ------------------------------------------------------------ oči
  o_macje: { utor: 'oci', stil: 'z', name: 'Naočale filmske zvijezde', icon: '🕶️', kosti: 240, boja: 0xe23a3f, opis: 'šiljasti okvir s kamenčićima' },
  o_leptir: { utor: 'oci', stil: 'z', name: 'Maska leptira', icon: '🦋', kosti: 330, boja: 0x8a4fe0, opis: 'maska za maškare' },
  o_trepavice: { utor: 'oci', stil: 'z', name: 'Duge trepavice', icon: '👁️', kosti: 140, opis: 'trepavice i rumeni obrazi' },
  o_junak: { utor: 'oci', stil: 'm', name: 'Maska junaka', icon: '🦸', kosti: 260, boja: 0x2f6fe0, opis: 'nitko te ne prepoznaje' },
  o_povez: { utor: 'oci', stil: 'm', name: 'Gusarski povez', icon: '🏴‍☠️', kosti: 150, opis: 'crni povez preko oka' },
  o_skijaske: { utor: 'oci', stil: 'm', name: 'Skijaške naočale', icon: '🥽', kosti: 270, boja: 0xff8a2f, opis: 'za Papuk i sanjke' },
  o_piksel: { utor: 'oci', stil: 'm', name: 'Naočale u kockicama', icon: '👾', kosti: 300, opis: 'kao iz stare videoigre' },
  o_kino: { utor: 'oci', stil: 's', name: 'Naočale za kino', icon: '🎬', kosti: 160, opis: 'jedno staklo crveno, drugo plavo' },
  o_brkovi: { utor: 'oci', stil: 's', name: 'Nos i brkovi', icon: '🥸', kosti: 220, boja: 0x8f5a30, opis: 'savršena maska, sigurno' },

  // ------------------------------------------------------------ vrat
  v_cipka: { utor: 'vrat', stil: 'z', name: 'Čipkasti ovratnik', icon: '🤍', kosti: 210, boja: 0xf7f4ee, opis: 'nježna čipka s ružom' },
  v_srce: { utor: 'vrat', stil: 'z', name: 'Ogrlica sa srcem', icon: '💗', kosti: 290, boja: 0xe23a3f, opis: 'srce koje kuca' },
  v_boa: { utor: 'vrat', stil: 'z', name: 'Boa od perja', icon: '🪶', kosti: 400, boja: 0xf0409a, opis: 'mekani šal od perja' },
  v_bandana: { utor: 'vrat', stil: 'm', name: 'Bandana s kostima', icon: '🦴', kosti: 130, boja: 0x2f6fe0, opis: 'marama s malim kostima' },
  v_siljci: { utor: 'vrat', stil: 'm', name: 'Ogrlica sa šiljcima', icon: '🤘', kosti: 260, boja: 0x2a2732, opis: 'opasno izgleda, a pas je dobar' },
  v_plocice: { utor: 'vrat', stil: 'm', name: 'Metalne pločice', icon: '🪪', kosti: 190, opis: 'dvije pločice na lančiću' },
  v_zvizdaljka: { utor: 'vrat', stil: 'm', name: 'Trenerska zviždaljka', icon: '📣', kosti: 140, boja: 0xff8a2f, opis: 'svi u vrstu!' },
  v_kamera: { utor: 'vrat', stil: 's', name: 'Fotoaparat', icon: '📷', kosti: 310, boja: 0x2fb8c8, opis: 'bljeskalica povremeno bljesne' },
  v_djetelina: { utor: 'vrat', stil: 's', name: 'Djetelina za sreću', icon: '🍀', kosti: 170, opis: 'baš ona s četiri lista' },
  v_krafna: { utor: 'vrat', stil: 's', name: 'Krafna oko vrata', icon: '🍩', kosti: 350, boja: 0xffa8cc, opis: 'velika krafna s mrvicama u boji' },

  // ------------------------------------------------------------ odjeća
  d_tutu: { utor: 'tijelo', stil: 'z', name: 'Baletna suknjica', icon: '🩰', kosti: 480, boja: 0xffa8cc, opis: 'tri sloja tila i mašna' },
  d_tockice: { utor: 'tijelo', stil: 'z', name: 'Haljina s točkicama', icon: '👗', kosti: 420, boja: 0xe23a3f, opis: 'lepršava ljetna haljina' },
  d_princeza: { utor: 'tijelo', stil: 'z', name: 'Haljina princeze', icon: '👑', kosti: 850, boja: 0x8fd0ff, opis: 'zvjezdice, dragulji i puf rukavi' },
  d_kimono: { utor: 'tijelo', stil: 'z', name: 'Kimono', icon: '🌸', kosti: 620, boja: 0xe23a3f, opis: 'cvjetovi trešnje i široki pojas' },
  d_cvjetna: { utor: 'tijelo', stil: 'z', name: 'Haljina od cvijeća', icon: '🌷', uvjet: { razina: 18 }, boja: 0xf0409a, opis: 'suknja puna pravih cvjetova' },
  d_sirena: { utor: 'tijelo', stil: 'z', name: 'Sirenine ljuske', icon: '🧜‍♀️', kosti: 700, boja: 0x2fb8c8, opis: 'sjajne ljuske od vrata do repa' },
  d_rubina: { utor: 'tijelo', stil: 'z', name: 'Šokačka rubina', icon: '🌾', uvjet: { razina: 10 }, boja: 0xc4202f, opis: 'bijela nošnja s crvenim vezom' },
  d_dres: { utor: 'tijelo', stil: 'm', name: 'Dres s brojem 10', icon: '⚽', kosti: 380, boja: 0x2f6fe0, opis: 'za najboljeg strijelca' },
  d_kockice: { utor: 'tijelo', stil: 'm', name: 'Dres na kockice', icon: '🏁', kosti: 450, opis: 'crveno-bijeli navijački dres' },
  d_odijelo: { utor: 'tijelo', stil: 'm', name: 'Svečano odijelo', icon: '🤵', kosti: 780, boja: 0x2a2732, opis: 'odijelo, bijela košulja i mašna' },
  d_kozna: { utor: 'tijelo', stil: 'm', name: 'Rokerska jakna', icon: '🎸', kosti: 680, boja: 0x2a2732, opis: 'jakna sa zakovicama i zvijezdom' },
  d_mornar: { utor: 'tijelo', stil: 'm', name: 'Mornarska majica', icon: '⛵', kosti: 360, boja: 0x2f6fe0, opis: 'pruge za plovidbu Savom' },
  d_junak: { utor: 'tijelo', stil: 'm', name: 'Kostim superjunaka', icon: '🦸‍♂️', kosti: 750, boja: 0xe23a3f, opis: 'munja na leđima, plašt posebno' },
  d_traper: { utor: 'tijelo', stil: 'm', name: 'Traper prsluk', icon: '👖', kosti: 410, boja: 0x3f6a9f, opis: 'prsluk s prišivcima i toplim rubom' },
  d_becar: { utor: 'tijelo', stil: 'm', name: 'Bećarski prsluk', icon: '🎻', uvjet: { razina: 10 }, boja: 0x2a2732, opis: 'zlatni vez za pravog bećara' },
  d_hudica: { utor: 'tijelo', stil: 's', name: 'Hudica sa šapom', icon: '🧥', kosti: 390, boja: 0x8a4fe0, opis: 'mekana majica s kapuljačom' },
  d_dzemper: { utor: 'tijelo', stil: 's', name: 'Džemper s pahuljama', icon: '❄️', kosti: 430, boja: 0xe23a3f, opis: 'bakin topli džemper' },
  d_kabanica: { utor: 'tijelo', stil: 's', name: 'Kabanica', icon: '☔', kosti: 340, boja: 0xffd23f, opis: 'neka samo pada' },
  d_pidzama: { utor: 'tijelo', stil: 's', name: 'Pidžama', icon: '🌙', kosti: 320, boja: 0x2f6fe0, opis: 'mjesec i zvijezde za laku noć' },
  d_kostur: { utor: 'tijelo', stil: 's', name: 'Kostim kostura', icon: '💀', kosti: 560, boja: 0xf7f4ee, opis: 'rebra su samo nacrtana' },
  d_tigar: { utor: 'tijelo', stil: 's', name: 'Kostim tigra', icon: '🐯', kosti: 580, boja: 0xff8a2f, opis: 'pruge od glave do repa' },
  d_hrenovka: { utor: 'tijelo', stil: 's', name: 'Pas u pecivu', icon: '🌭', kosti: 640, boja: 0xffd23f, opis: 'hrenovka, pecivo i senf' },
  d_svemir: { utor: 'tijelo', stil: 's', name: 'Svemirsko odijelo', icon: '👨‍🚀', kosti: 900, boja: 0xff8a2f, opis: 'odijelo sa svjetlima i bocama' },
  d_ovcica: { utor: 'tijelo', stil: 's', name: 'Ovčje runo', icon: '🐑', kosti: 540, boja: 0xf7f4ee, opis: 'pas među ovcama, nitko ne vidi' },

  // ------------------------------------------------------------ leđa
  l_srce: { utor: 'leda', stil: 'z', name: 'Krila od srca', icon: '💘', kosti: 650, boja: 0xf0409a, opis: 'velika srca koja mašu' },
  l_cvjetna: { utor: 'leda', stil: 'z', name: 'Cvjetna krila', icon: '🌼', kosti: 720, boja: 0xffa8cc, opis: 'krila od grančica i cvijeća' },
  l_torbica: { utor: 'leda', stil: 'z', name: 'Torbica', icon: '👜', kosti: 300, boja: 0xe23a3f, opis: 'mala torba sa zlatnim srcem' },
  l_skejt: { utor: 'leda', stil: 'm', name: 'Skejt na leđima', icon: '🛹', kosti: 370, boja: 0x2fb8c8, opis: 'daska s munjom' },
  l_gitara: { utor: 'leda', stil: 'm', name: 'Električna gitara', icon: '🎸', kosti: 600, boja: 0xe23a3f, opis: 'za najglasniji lavež u bendu' },
  l_mac: { utor: 'leda', stil: 'm', name: 'Drveni mač i štit', icon: '🗡️', kosti: 460, boja: 0x2f6fe0, opis: 'oprema malog viteza, samo ukras' },
  l_lopta: { utor: 'leda', stil: 'm', name: 'Lopta u mreži', icon: '⚽', kosti: 290, boja: 0x2a2732, opis: 'uvijek spreman za utakmicu' },
  l_medo: { utor: 'leda', stil: 's', name: 'Medo na leđima', icon: '🧸', kosti: 350, boja: 0x8f5a30, opis: 'plišani prijatelj se vozi' },
  l_papiga: { utor: 'leda', stil: 's', name: 'Papiga', icon: '🦜', kosti: 550, boja: 0xe23a3f, opis: 'papiga koja sve gleda' },
  l_puz: { utor: 'leda', stil: 's', name: 'Puževa kućica', icon: '🐌', kosti: 390, boja: 0xff8a2f, opis: 'dom na leđima' },
  l_kisobran: { utor: 'leda', stil: 's', name: 'Kišobran', icon: '☂️', kosti: 330, boja: 0xe23a3f, opis: 'otvoreni kišobran iznad psa' },
  l_navijanje: { utor: 'leda', stil: 's', name: 'Ključ za navijanje', icon: '🗝️', kosti: 470, opis: 'pas kao igračka na navijanje' },

  // ------------------------------------------------------------ šape
  s_tenisice: { utor: 'sape', stil: 'm', name: 'Tenisice', icon: '👟', kosti: 280, boja: 0xe23a3f, opis: 'četiri tenisice sa zvijezdom' },
  s_balet: { utor: 'sape', stil: 'z', name: 'Baletanke', icon: '🩰', kosti: 260, boja: 0xffa8cc, opis: 'vrpce oko nogu i mašnice' },
  s_lak: { utor: 'sape', stil: 'z', name: 'Lakirani noktići', icon: '💅', kosti: 170, boja: 0xf0409a, opis: 'sjajan lak i prsten s kamenčićem' },
  s_carape: { utor: 'sape', stil: 's', name: 'Prugaste čarape', icon: '🧦', kosti: 190, boja: 0x2fb8c8, opis: 'sve četiri su u paru' },
  s_koturaljke: { utor: 'sape', stil: 'z', name: 'Koturaljke', icon: '🛼', kosti: 430, boja: 0xf0409a, opis: 'retro koturaljke sa zvijezdom' },
  s_kopacke: { utor: 'sape', stil: 'm', name: 'Kopačke', icon: '⚽', kosti: 310, boja: 0x2a2732, opis: 'kopačke s bijelim crtama' },
  s_narukvice: { utor: 'sape', stil: 's', name: 'Narukvice prijateljstva', icon: '🌈', kosti: 150, opis: 'pet boja i mali privjesak' },
  s_papuce: { utor: 'sape', stil: 's', name: 'Zeko papuče', icon: '🐇', kosti: 270, boja: 0xffa8cc, opis: 'mekane papuče s ušima' },
  s_cudoviste: { utor: 'sape', stil: 'm', name: 'Čudovišne šape', icon: '👹', kosti: 400, boja: 0x4fae4a, opis: 'dlakave papuče s kandžama' },

  // ------------------------------------------------------------ rep
  r_perjanica: { utor: 'rep', stil: 'z', name: 'Perjanica', icon: '🦚', kosti: 380, boja: 0x2fb8c8, opis: 'lepeza perja sa sjajnim vrhovima' },
  r_vrpce: { utor: 'rep', stil: 'z', name: 'Vrpce na repu', icon: '🎀', kosti: 200, boja: 0xf0409a, opis: 'četiri vrpce koje lete' },
  r_lav: { utor: 'rep', stil: 'm', name: 'Lavlji kist', icon: '🦁', kosti: 240, boja: 0x8f5a30, opis: 'rep pravog lava' },
  r_bodlje: { utor: 'rep', stil: 'm', name: 'Zmajeve bodlje', icon: '🦖', kosti: 320, boja: 0x4fae4a, opis: 'tri reda bodlji na repu' },
  r_komet: { utor: 'rep', stil: 's', name: 'Komet', icon: '☄️', uvjet: { razina: 22 }, boja: 0x8fd0ff, opis: 'mali komet kruži oko repa' },
  r_peraja: { utor: 'rep', stil: 'z', name: 'Sirenina peraja', icon: '🧜', kosti: 410, boja: 0x2fb8c8, opis: 'velika peraja na repu' },
  r_zastavica: { utor: 'rep', stil: 'm', name: 'Kockasta zastavica', icon: '🏁', kosti: 230, opis: 'za kraj svake utrke' },
  r_mis: { utor: 'rep', stil: 's', name: 'Miš na uzici', icon: '🐭', kosti: 180, boja: 0x9a9aa8, opis: 'igračka koja se njiše' },

  // ------------------------------------------------------------ trag
  t_ruze: { utor: 'trag', stil: 'z', name: 'Trag ruža', icon: '🌹', kosti: 520, opis: 'iza psa ostaju ruže' },
  t_leptirici: { utor: 'trag', stil: 'z', name: 'Leptirići', icon: '🦋', kosti: 560, opis: 'iza psa lete leptirići' },
  t_dijamanti: { utor: 'trag', stil: 'z', name: 'Dijamanti', icon: '💎', kosti: 750, opis: 'iza psa svjetlucaju dijamanti' },
  t_lopte: { utor: 'trag', stil: 'm', name: 'Nogometne lopte', icon: '⚽', kosti: 480, opis: 'iza psa lete lopte' },
  t_dim: { utor: 'trag', stil: 'm', name: 'Oblak dima', icon: '💨', kosti: 420, opis: 'kao da pas ima motor' },
  t_lubanje: { utor: 'trag', stil: 'm', name: 'Gusarski trag', icon: '☠️', kosti: 620, opis: 'iza psa lete gusarski znakovi' },
  t_vocke: { utor: 'trag', stil: 's', name: 'Voćni trag', icon: '🍓', kosti: 460, opis: 'trešnje, banane, lubenice i naranče' },
  t_pikseli: { utor: 'trag', stil: 's', name: 'Mali svemirci', icon: '👾', kosti: 580, opis: 'svemirci iz stare videoigre' },
  t_konfeti: { utor: 'trag', stil: 's', name: 'Konfeti', icon: '🎊', uvjet: { questovi: 10 }, opis: 'svaki dan je tulum' },
  t_kapi: { utor: 'trag', stil: 's', name: 'Kapljice vode', icon: '💦', kosti: 380, opis: 'kao da je pas ravno iz Save' },

  // ------------------------------------------------------------ sjaj
  a_leptiri: { utor: 'aura', stil: 'z', name: 'Jato leptira', icon: '🦋', kosti: 820, boja: 0xf0409a, opis: 'šest leptira leti oko psa' },
  a_latice: { utor: 'aura', stil: 'z', name: 'Kiša latica', icon: '🌸', kosti: 700, boja: 0xffa8cc, opis: 'latice polako padaju oko psa' },
  a_zvjezdice: { utor: 'aura', stil: 'z', name: 'Vijenac zvjezdica', icon: '🌟', uvjet: { razina: 30 }, boja: 0xffd23f, opis: 'osam zvjezdica kruži oko psa' },
  a_oluja: { utor: 'aura', stil: 'm', name: 'Mala oluja', icon: '⛈️', kosti: 880, boja: 0xffd23f, opis: 'tamni oblak i munje oko psa' },
  a_note: { utor: 'aura', stil: 's', name: 'Ples nota', icon: '🎶', kosti: 640, boja: 0x8a4fe0, opis: 'pas s vlastitom glazbom' },
  a_kosti: { utor: 'aura', stil: 'm', name: 'Kosti u orbiti', icon: '🦴', kosti: 600, boja: 0xf7f4ee, opis: 'pet kostiju kruži oko psa' },
  a_lopte: { utor: 'aura', stil: 's', name: 'Žongler', icon: '🤹', kosti: 660, boja: 0x4fae4a, opis: 'četiri loptice skaču oko psa' },
  a_duga: { utor: 'aura', stil: 's', name: 'Osobna duga', icon: '🌈', uvjet: { questovi: 40 }, opis: 'duga s oblacima iznad psa' },
};

// raniji ukrasi: stil i boja s kojom dolaze (bez zapisa: za sve, ne boji se)
export const STIL_RANIJIH = {
  z: 'g_cvijece g_jednorog g_kruna g_ledena o_srca v_biseri v_hawaii v_licitar l_leptir l_vila r_masna r_cvijet r_balon t_srca t_latice a_srca s_zlato s_cizme'.split(' '),
  m: 'g_gusar g_viking g_kauboj g_samuraj g_vitez g_vatrogasac g_kapetan g_sokac g_cilindar o_monokl o_pilot o_vizir v_masna v_kravata v_lanac l_plast l_raketa l_zmaj s_vatra r_plamen t_vatra t_munje'.split(' '),
};
export const BOJA_RANIJIH = { g_kapica: 0x4fb0ff, v_masna: 0x6a3fd0, v_sal: 0xc94f2e, r_masna: 0xff5f9a };
