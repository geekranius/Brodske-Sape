// Ukrasi: izgled psa i uređenje doma u Divljini. Samo podaci i čiste funkcije (koriste ih igra,
// Worker i testovi), bez Three.js i DOM-a.
//
// Pravilo: ukras NIKAD ne mijenja snagu, statse, XP ni napredak. Zato ovdje nema nijednog polja
// sa statsima, a dijelovi doma s oznakom `ukras` ne svijetle sjenama, ne zaustavljaju ih, ne
// daju XP i ne broje se u jačinu noći.
//
// Kako se dolazi do ukrasa (točno jedno polje):
//   kosti  — kupuje se kostima iz igre
//   uvjet  — osvaja se igrom: { razina }, { questovi }, { bozic } (božićne zvjezdice) ili { docek } (paket za Novu godinu)
//   uz kosti može stajati advent: true = prodaje se samo na adventskim štandovima
//   eur    — „Podrži igru”: cijena u eurima, kupuje odrasla osoba izvan igre (Ko-fi)
import { ZAREZ } from './jezik.js';
import { BOJA_RANIJIH, PALETA, STIL_RANIJIH, UKRASI_STIL } from './ukrasi-stil-podaci.js';

export const UTORI = [
  { id: 'glava', name: 'Glava', icon: '🎩' },
  { id: 'usi', name: 'Uši', icon: '👂' },
  { id: 'oci', name: 'Oči', icon: '🕶️' },
  { id: 'vrat', name: 'Vrat', icon: '🎀' },
  { id: 'tijelo', name: 'Odjeća', icon: '👕' },
  { id: 'leda', name: 'Leđa', icon: '🦋' },
  { id: 'sape', name: 'Šape', icon: '👢' },
  { id: 'rep', name: 'Rep', icon: '🎗️' },
  { id: 'trag', name: 'Trag', icon: '🐾' },
  { id: 'aura', name: 'Sjaj', icon: '✨' },
];

// ---------------------------------------------------------------- ukrasi za psa
export const UKRASI_PAS = {
  g_kapica: { utor: 'glava', name: 'Rođendanska kapica', icon: '🥳', kosti: 120, opis: 'šarena kapica s kićankom' },
  g_bozic: { utor: 'glava', name: 'Božićna kapa', icon: '🎅', kosti: 200, opis: 'crvena kapa s bijelim cofom' },
  // Advent u Zagrebu i Brodu: kupuju se samo dok traju blagdani, a ostaju zauvijek
  g_vilenjak: { utor: 'glava', stil: 's', name: 'Vilenjačka kapa', icon: '🧝', kosti: 40, advent: true, opis: 'zelena kapa sa zlatnim cofom' },
  g_borak: { utor: 'glava', stil: 's', name: 'Kapa okićeni bor', icon: '🎄', kosti: 60, advent: true, opis: 'mali bor s kuglicama i zvijezdom' },
  g_brojke: { utor: 'glava', stil: 's', name: 'Obruč 2027', icon: '🎆', kosti: 60, advent: true, opis: 'svijetle brojke nove godine' },
  g_nazigac: { utor: 'glava', stil: 'm', name: 'Cilindar nažigača', icon: '🏮', kosti: 70, advent: true, opis: 'šešir gornjogradskog nažigača s plamičkom' },
  o_godina: { utor: 'oci', stil: 's', name: 'Naočale 2027', icon: '🥽', kosti: 50, advent: true, opis: 'ružičaste brojke umjesto stakala' },
  v_medeno: { utor: 'vrat', stil: 'z', name: 'Licitar na vrpci', icon: '💗', kosti: 45, advent: true, opis: 'malo crveno srce s bijelim ukrasom' },
  v_zvonca: { utor: 'vrat', stil: 's', name: 'Ogrlica s praporcima', icon: '🔔', kosti: 45, advent: true, opis: 'sedam zlatnih praporaca' },
  v_zimski: { utor: 'vrat', stil: 's', name: 'Šal s pahuljama', icon: '❄️', kosti: 45, advent: true, opis: 'plavo-bijeli šal za Ledeni park' },
  l_saonice: { utor: 'leda', stil: 's', name: 'Saonice s poklonima', icon: '🛷', kosti: 90, advent: true, opis: 'tri poklona na malim saonicama' },
  r_kuglica: { utor: 'rep', stil: 's', name: 'Kuglica na repu', icon: '🔴', kosti: 35, advent: true, opis: 'božićna kuglica koja maše s repom' },
  t_licitari: { utor: 'trag', stil: 'z', name: 'Trag licitara', icon: '💝', kosti: 70, advent: true, opis: 'iza psa lebde licitarska srca' },
  t_kuglice: { utor: 'trag', stil: 's', name: 'Trag kuglica', icon: '🟡', kosti: 80, advent: true, opis: 'iza psa ostaju šarene kuglice' },
  // paket za doček: dobije ga svaki pas koji uđe u igru prije Nove godine
  g_docek: { utor: 'glava', stil: 's', name: 'Novogodišnji šeširić', icon: '🎉', uvjet: { docek: true }, opis: 'plavi šeširić sa sjajnim točkicama' },
  v_sjaj: { utor: 'vrat', stil: 's', name: 'Svjetleća ogrlica', icon: '🌈', uvjet: { docek: true }, opis: 'polako mijenja sve dugine boje' },

  g_cvijece: { utor: 'glava', name: 'Vjenčić od cvijeća', icon: '🌼', kosti: 250, opis: 'vjenčić s livade' },
  g_gusar: { utor: 'glava', name: 'Gusarski šešir', icon: '🏴‍☠️', kosti: 600, opis: 'za kapetana Save' },
  g_rogovi: { utor: 'glava', name: 'Sobovi rogovi', icon: '🦌', uvjet: { razina: 8 }, opis: 'rogovi za zimske dane' },
  g_zvijezda: { utor: 'glava', name: 'Božićna zvijezda', icon: '🌟', uvjet: { bozic: 10 }, opis: 'zvijezda s vrha bora koja svijetli' },
  g_carobnjak: { utor: 'glava', name: 'Čarobnjački šešir', icon: '🧙', uvjet: { razina: 20 }, opis: 'plavi šešir sa zvijezdama' },
  g_jednorog: { utor: 'glava', name: 'Rog jednoroga', icon: '🦄', eur: 3, opis: 'sedefasti rog i grivica u duginim bojama' },
  g_kruna: { utor: 'glava', name: 'Kristalna kruna', icon: '👑', eur: 5, opis: 'kruna od svijetlih kristala' },

  v_marama: { utor: 'vrat', name: 'Crvena marama', icon: '🧣', kosti: 80, opis: 'marama s bijelim točkama' },
  v_masna: { utor: 'vrat', name: 'Leptir-mašna', icon: '🎀', kosti: 150, opis: 'za svečane prilike' },
  v_sal: { utor: 'vrat', name: 'Prugasti šal', icon: '🧶', kosti: 220, opis: 'topli pleteni šal' },
  v_lampice: { utor: 'vrat', name: 'Lampice oko vrata', icon: '🎄', uvjet: { bozic: 3 }, opis: 'šarene lampice koje trepću' },
  v_licitar: { utor: 'vrat', name: 'Licitarsko srce', icon: '❤️', uvjet: { razina: 5 }, opis: 'crveno srce s bijelim šarama' },

  l_ruksak: { utor: 'leda', name: 'Mali ruksak', icon: '🎒', kosti: 300, opis: 'ruksak za izlet na Dilj' },
  l_plast: { utor: 'leda', name: 'Plašt junaka', icon: '🦸', kosti: 500, opis: 'plašt koji vijori' },
  l_andjeo: { utor: 'leda', name: 'Bijela krila', icon: '🕊️', uvjet: { razina: 35 }, opis: 'velika pernata krila' },
  l_leptir: { utor: 'leda', name: 'Leptirova krila', icon: '🦋', eur: 3, opis: 'šarena krila koja mašu' },
  l_zmaj: { utor: 'leda', name: 'Zmajeva krila', icon: '🐉', eur: 5, opis: 'velika zmajeva krila s kandžama' },

  r_masna: { utor: 'rep', name: 'Mašna na repu', icon: '🎗️', kosti: 100, opis: 'mašna koja maše s repom' },
  r_prsten: { utor: 'rep', name: 'Svjetleći prsten', icon: '💫', uvjet: { razina: 15 }, opis: 'prsten koji svijetli oko repa' },

  t_lisce: { utor: 'trag', name: 'Jesenje lišće', icon: '🍂', kosti: 400, opis: 'iza psa leti lišće' },
  t_srca: { utor: 'trag', name: 'Srca', icon: '💕', uvjet: { questovi: 25 }, opis: 'iza psa lebde srca' },
  t_zvijezde: { utor: 'trag', name: 'Zvijezde', icon: '⭐', uvjet: { razina: 25 }, opis: 'iza psa ostaju zvijezde' },
  t_duga: { utor: 'trag', name: 'Dugin trag', icon: '🌈', eur: 3, opis: 'trag u svim duginim bojama' },

  // samo u „Podrži igru”; modeli su u ukrasi-podrska.js
  g_sokac: { utor: 'glava', name: 'Šokački šešir', icon: '🌺', eur: 3, opis: 'crni šešir s cvijećem i perom' },
  g_viking: { utor: 'glava', name: 'Vikinška kaciga', icon: '⚔️', eur: 3, opis: 'željezna kaciga s rogovima' },
  g_astronaut: { utor: 'glava', name: 'Svemirska kaciga', icon: '🧑‍🚀', eur: 5, opis: 'prozirna kaciga s antenom koja svijetli' },
  g_kuhar: { utor: 'glava', name: 'Kuharska kapa', icon: '👨‍🍳', eur: 2, opis: 'visoka bijela kapa glavnog kuhara' },
  g_kauboj: { utor: 'glava', name: 'Kaubojski šešir', icon: '🤠', eur: 3, opis: 'smeđi šešir sa šerifskom zvijezdom' },
  g_faraon: { utor: 'glava', name: 'Faraonova kapa', icon: '🐍', eur: 5, opis: 'zlatno-plava kapa sa zmijom' },
  g_samuraj: { utor: 'glava', name: 'Samurajska kaciga', icon: '🏯', eur: 5, opis: 'crvena kaciga sa zlatnim polumjesecom' },
  g_vitez: { utor: 'glava', name: 'Viteška kaciga', icon: '🛡️', eur: 5, opis: 'oklopna kaciga s plavom perjanicom' },
  g_robot: { utor: 'glava', name: 'Robotske antene', icon: '🤖', eur: 3, opis: 'dvije antene koje mijenjaju boju' },
  g_zmajrog: { utor: 'glava', name: 'Zmajevi rogovi', icon: '🐲', eur: 3, opis: 'zavijeni rogovi i greben' },
  g_aureola: { utor: 'glava', name: 'Aureola', icon: '😇', eur: 3, opis: 'zlatni krug koji lebdi iznad glave' },
  g_cilindar: { utor: 'glava', name: 'Mađioničarski cilindar', icon: '🎩', eur: 2, opis: 'visoki šešir s kartom za trapom' },
  g_slusalice: { utor: 'glava', name: 'DJ slušalice', icon: '🎧', eur: 3, opis: 'velike slušalice sa svjetlima' },
  g_gljiva: { utor: 'glava', name: 'Kapa gljiva', icon: '🍄', eur: 3, opis: 'crvena gljiva s bijelim točkama' },
  g_lubenica: { utor: 'glava', name: 'Kapa od lubenice', icon: '🍉', eur: 2, opis: 'pola lubenice, ravno s brodske tržnice' },
  g_peraja: { utor: 'glava', name: 'Kapa morski pas', icon: '🦈', eur: 2, opis: 'peraja, oči i red zubića' },
  g_propeler: { utor: 'glava', name: 'Kapica s propelerom', icon: '🚁', eur: 3, opis: 'šarena kapica kojoj se vrti propeler' },
  g_vatrogasac: { utor: 'glava', name: 'Vatrogasna kaciga', icon: '🚒', eur: 3, opis: 'crvena kaciga sa zlatnim štitom' },
  g_kapetan: { utor: 'glava', name: 'Kapetanska kapa', icon: '⚓', eur: 3, opis: 'bijela kapa sa sidrom za plovidbu Savom' },
  g_oblak: { utor: 'glava', name: 'Kišni oblak', icon: '🌧️', eur: 5, opis: 'vlastiti oblačić iz kojeg pada kiša' },
  g_vulkan: { utor: 'glava', name: 'Mali vulkan', icon: '🌋', eur: 5, opis: 'vulkan iz kojeg lete iskre' },
  g_ledena: { utor: 'glava', name: 'Ledena kruna', icon: '❄️', eur: 5, opis: 'visoka kruna od ledenih šiljaka' },
  g_torta: { utor: 'glava', name: 'Torta na glavi', icon: '🎂', eur: 3, opis: 'torta na dva kata s upaljenom svjećicom' },
  o_sunce: { utor: 'oci', name: 'Sunčane naočale', icon: '😎', eur: 2, opis: 'crne naočale za ljeto na Poloju' },
  o_srca: { utor: 'oci', name: 'Naočale srca', icon: '😍', eur: 2, opis: 'crvena stakla u obliku srca' },
  o_zvijezde: { utor: 'oci', name: 'Naočale zvijezde', icon: '🤩', eur: 2, opis: 'zlatna stakla u obliku zvijezda' },
  o_okrugle: { utor: 'oci', name: 'Okrugle naočale', icon: '🤓', eur: 2, opis: 'okvir pametnog psa' },
  o_monokl: { utor: 'oci', name: 'Monokl i brkovi', icon: '🧐', eur: 3, opis: 'zlatni monokl na lančiću i otmjeni brkovi' },
  o_ronilac: { utor: 'oci', name: 'Maska i disalica', icon: '🤿', eur: 3, opis: 'maska za ronjenje s narančastom disalicom' },
  o_pilot: { utor: 'oci', name: 'Pilotske naočale', icon: '🛩️', eur: 3, opis: 'kožna traka i mjedeni okviri na čelu' },
  o_vizir: { utor: 'oci', name: 'Robotski vizir', icon: '🔴', eur: 5, opis: 'crno staklo s crvenim svjetlom koje šeta' },
  v_biseri: { utor: 'vrat', name: 'Biserna ogrlica', icon: '🦪', eur: 2, opis: 'niz krupnih bisera' },
  v_zvono: { utor: 'vrat', name: 'Alpsko zvono', icon: '🔔', eur: 2, opis: 'veliko zvono koje se njiše na kožnom remenu' },
  v_medalja: { utor: 'vrat', name: 'Zlatna medalja', icon: '🥇', eur: 3, opis: 'medalja sa zvijezdom na vrpci' },
  v_lanac: { utor: 'vrat', name: 'Zlatni lanac', icon: '🔗', eur: 3, opis: 'debeli lanac s privjeskom šape' },
  v_hawaii: { utor: 'vrat', name: 'Havajski vijenac', icon: '🌸', eur: 2, opis: 'vijenac od velikog cvijeća' },
  v_dukati: { utor: 'vrat', name: 'Šokački dukati', icon: '🪙', eur: 5, opis: 'tri reda dukata uz svečanu nošnju' },
  v_kobasice: { utor: 'vrat', name: 'Vijenac kobasica', icon: '🌭', eur: 3, opis: 'san svakog slavonskog psa' },
  v_griva: { utor: 'vrat', name: 'Lavlja griva', icon: '🦁', eur: 5, opis: 'gusta griva u dva reda' },
  v_kravata: { utor: 'vrat', name: 'Hrvatska kravata', icon: '👔', eur: 2, opis: 'crvena kravata s kockicama' },
  v_kristal: { utor: 'vrat', name: 'Čarobni kristal', icon: '🔮', eur: 5, opis: 'kristal koji polako mijenja boju' },
  l_raketa: { utor: 'leda', name: 'Raketni ruksak', icon: '🚀', eur: 5, opis: 'dvije rakete s plamenom, samo za izgled' },
  l_pcela: { utor: 'leda', name: 'Pčelinje odijelo', icon: '🐝', eur: 3, opis: 'pruge, žalac i brza krilca' },
  l_vila: { utor: 'leda', name: 'Vilinska krila', icon: '🧚', eur: 5, opis: 'prozirna krila sa svjetlucavim točkama' },
  l_feniks: { utor: 'leda', name: 'Krila feniksa', icon: '🔥', eur: 8, opis: 'četiri reda vatrenog perja' },
  l_mehanicka: { utor: 'leda', name: 'Mehanička krila', icon: '⚙️', eur: 8, opis: 'mjedena krila sa zupčanicima koji se vrte' },
  l_sismis: { utor: 'leda', name: 'Krila šišmiša', icon: '🦇', eur: 3, opis: 'tamna krila iz katakombi' },
  l_kornjaca: { utor: 'leda', name: 'Oklop kornjače', icon: '🐢', eur: 3, opis: 'zeleni oklop sa šesterokutima' },
  l_tambura: { utor: 'leda', name: 'Tambura', icon: '🪕', eur: 3, opis: 'tambura na crvenom remenu' },
  l_baloni: { utor: 'leda', name: 'Buket balona', icon: '🎈', eur: 3, opis: 'pet balona koji se njišu na leđima' },
  l_jezinac: { utor: 'leda', name: 'Ježeve bodlje', icon: '🦔', eur: 3, opis: 'bodlje od vrata do repa' },
  l_dinosaur: { utor: 'leda', name: 'Ploče dinosaura', icon: '🦕', eur: 3, opis: 'zeleno-narančaste ploče niz leđa' },
  l_ronilac: { utor: 'leda', name: 'Ronilačke boce', icon: '🫧', eur: 2, opis: 'žute boce iz kojih idu mjehurići' },
  l_stijeg: { utor: 'leda', name: 'Stijeg na leđima', icon: '🚩', eur: 3, opis: 'plava zastava koja vijori' },
  l_galaksija: { utor: 'leda', name: 'Plašt galaksije', icon: '🌌', eur: 8, opis: 'dugi plašt pun treperavih zvijezda' },
  l_poklon: { utor: 'leda', name: 'Poklon na leđima', icon: '🎁', eur: 2, opis: 'zeleni poklon s crvenom mašnom' },
  s_cizme: { utor: 'sape', name: 'Crvene čizmice', icon: '👢', eur: 2, opis: 'četiri čizmice s bijelim rubom' },
  s_vatra: { utor: 'sape', name: 'Vatrene šape', icon: '☄️', eur: 5, opis: 'plamičci oko svake šape' },
  s_led: { utor: 'sape', name: 'Ledene šape', icon: '🧊', eur: 5, opis: 'ledeni kristali oko šapa' },
  s_zlato: { utor: 'sape', name: 'Zlatne narukvice', icon: '💎', eur: 3, opis: 'po dvije narukvice i drugi dragulj na svakoj nozi' },
  s_opanci: { utor: 'sape', name: 'Slavonski opanci', icon: '🥿', eur: 3, opis: 'kožni opanci s crvenom vezicom' },
  s_krila: { utor: 'sape', name: 'Krilca na šapama', icon: '🪽', eur: 5, opis: 'zlatni obruči s bijelim krilcima' },
  r_plamen: { utor: 'rep', name: 'Plamen na repu', icon: '🕯️', eur: 5, opis: 'plameni vijenac oko repa' },
  r_zvoncic: { utor: 'rep', name: 'Zvončić na repu', icon: '🛎️', eur: 2, opis: 'zlatni zvončić koji se njiše' },
  r_zvijezda: { utor: 'rep', name: 'Zvijezda na repu', icon: '🌟', eur: 3, opis: 'zvijezda koja se vrti iznad repa' },
  r_propeler: { utor: 'rep', name: 'Propeler na repu', icon: '🌀', eur: 3, opis: 'žuti propeler, kao helikopter' },
  r_cvijet: { utor: 'rep', name: 'Suncokret na repu', icon: '🌻', eur: 2, opis: 'veliki slavonski suncokret' },
  r_balon: { utor: 'rep', name: 'Srce na uzici', icon: '❣️', eur: 2, opis: 'balon u obliku srca vezan za rep' },
  t_snijeg: { utor: 'trag', name: 'Snježni trag', icon: '🌨️', eur: 2, opis: 'iza psa padaju pahulje' },
  t_vatra: { utor: 'trag', name: 'Vatreni trag', icon: '🧨', eur: 3, opis: 'iza psa ostaju plamičci' },
  t_mjehurici: { utor: 'trag', name: 'Mjehurići', icon: '🛁', eur: 2, opis: 'iza psa lebde mjehurići sapunice' },
  t_latice: { utor: 'trag', name: 'Latice trešnje', icon: '💮', eur: 2, opis: 'iza psa lete ružičaste latice' },
  t_note: { utor: 'trag', name: 'Note', icon: '🎵', eur: 2, opis: 'iza psa plešu note' },
  t_sapice: { utor: 'trag', name: 'Šapice', icon: '🐕', eur: 2, opis: 'iza psa lebde šapice' },
  t_munje: { utor: 'trag', name: 'Munje', icon: '⚡', eur: 3, opis: 'iza psa sijevaju munje' },
  t_kosti: { utor: 'trag', name: 'Kosti', icon: '🦴', eur: 2, opis: 'iza psa lete kosti (ne skupljaju se)' },
  t_dukati: { utor: 'trag', name: 'Dukati', icon: '💰', eur: 3, opis: 'iza psa lete dukati (samo ukras)' },
  t_galaksija: { utor: 'trag', name: 'Zvjezdana prašina', icon: '🌠', eur: 5, opis: 'iza psa svijetli prašina u četiri boje' },
  a_krijesnice: { utor: 'aura', name: 'Krijesnice', icon: '🪲', eur: 3, opis: 'krijesnice lete oko psa' },
  a_planeti: { utor: 'aura', name: 'Mali planeti', icon: '🪐', eur: 5, opis: 'četiri planeta kruže oko psa' },
  a_snijeg: { utor: 'aura', name: 'Snježna kugla', icon: '⛄', eur: 3, opis: 'oko psa stalno sniježi' },
  a_srca: { utor: 'aura', name: 'Oblak srca', icon: '💞', eur: 3, opis: 'oko psa se dižu srca' },
  a_rune: { utor: 'aura', name: 'Čarobni krug', icon: '🔯', eur: 5, opis: 'svijetli krug koji se vrti pod šapama' },
  ...UKRASI_STIL,
};
for (const [stil, ids] of Object.entries(STIL_RANIJIH)) for (const id of ids) UKRASI_PAS[id].stil = stil;
for (const [id, boja] of Object.entries(BOJA_RANIJIH)) UKRASI_PAS[id].boja = boja;
for (const u of Object.values(UKRASI_PAS)) u.stil ||= 's';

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

  // samo u „Podrži igru”; modeli su u ukrasi-dom-podrska.js (novi dijelovi idu samo na kraj)
  u_licitar_zid: { name: 'Veliko licitarsko srce', icon: '❤️', zidni: true, eur: 3, opis: 'srce s ogledalom za zid' },
  u_vitraj: { name: 'Vitraj sa šapom', icon: '🪟', zidni: true, eur: 5, opis: 'obojeno staklo koje svijetli' },
  u_tepih_galaksija: { name: 'Tepih galaksija', icon: '🌌', tepih: true, eur: 5, opis: 'okrugli tepih sa spiralom zvijezda' },
  u_prijestolje: { name: 'Zlatno prijestolje', icon: '👑', eur: 5, opis: 'prijestolje s plavim draguljem' },
  u_kip_zlatni: { name: 'Zlatni kip psa', icon: '🏆', eur: 8, opis: 'svjetlucavi kip na postolju' },
  u_teleskop: { name: 'Teleskop', icon: '🔭', eur: 3, opis: 'plavi teleskop na tronošcu' },
  u_dvorac: { name: 'Dvorac za psa', icon: '🏰', eur: 8, opis: 'dvorac s pet kula i zastavom' },
  u_gramofon: { name: 'Gramofon', icon: '📻', eur: 3, opis: 'ploča se vrti, rog je zlatan' },
  u_arkada: { name: 'Arkadni automat', icon: '🕹️', eur: 5, opis: 'stara igra sa svijetlećim zaslonom' },
  u_dzuboks: { name: 'Džuboks', icon: '🎶', eur: 5, opis: 'svjetla koja mijenjaju boju' },
  u_vrtuljak: { name: 'Vrtuljak sa psima', icon: '🎠', eur: 8, opis: 'četiri psa koja se voze ukrug' },
  u_globus: { name: 'Veliki globus', icon: '🌍', eur: 3, opis: 'globus koji se polako okreće' },
};

export const UKRASI = { ...UKRASI_PAS, ...UKRASI_KUCA };
export const UKRAS_IDS = Object.keys(UKRASI);
export const PODRSKA_IDS = UKRAS_IDS.filter((id) => UKRASI[id].eur);
// cijene koje postoje: na Ko-fiju je po jedna stavka za svaku (ne za svaki ukras)
export const PODRSKA_CIJENE = [...new Set(PODRSKA_IDS.map((id) => UKRASI[id].eur))].sort((a, b) => a - b);
/** Ukrasi se ne mogu dati ni zamijeniti: kupljeni su vezani uz račun, ostali uz psa. */
export const smijeSeDati = (id) => !Object.hasOwn(UKRASI, id);
export const eurTekst = (n) => `${Number(n).toFixed(2).replace('.', ZAREZ)} €`;

// dijelovi gradnje iz ukrasa za dom (dodaju se na kraj DIJELOVI)
export const dijeloviUkrasa = () => Object.fromEntries(Object.entries(UKRASI_KUCA).map(([id, u]) => [id, {
  name: u.name, icon: u.icon, opis: u.opis, grupa: 'uredenje', level: 1, cijena: {}, ukras: true,
  ...(u.zidni ? { zidni: true } : {}), ...(u.tepih ? { tepih: true } : {}),
}]));

// ---------------------------------------------------------------- stanje (progress.ukrasi)
// nosi = { utor: id }, boje = { id: slovo iz PALETA }, izgledi = tri spremljena izgleda (ili null)
export const IZGLEDA = 3;
const cisteBoje = (o) => Object.fromEntries(Object.entries(o || {}).filter(([id, b]) => smijeBoja(id, b)));
const cistoNosi = (o) => Object.fromEntries(Object.entries(o || {}).filter(([utor, id]) => Object.hasOwn(UKRASI_PAS, id) && UKRASI_PAS[id].utor === utor));
export const smijeBoja = (id, b) => Object.hasOwn(UKRASI_PAS, id) && UKRASI_PAS[id].boja !== undefined && Object.hasOwn(PALETA, b);
export function popraviUkrase(s) {
  const izgledi = Array.isArray(s?.izgledi) ? s.izgledi : [];
  const out = {
    ima: {}, nosi: cistoNosi(s?.nosi), javljeno: {}, boje: cisteBoje(s?.boje),
    izgledi: Array.from({ length: IZGLEDA }, (_, i) => (izgledi[i]?.nosi ? { nosi: cistoNosi(izgledi[i].nosi), boje: cisteBoje(izgledi[i].boje) } : null)),
  };
  for (const id of Object.keys(s?.ima || {})) if (UKRASI[id]?.kosti && s.ima[id]) out.ima[id] = 1;
  for (const id of Object.keys(s?.javljeno || {})) if (UKRASI[id]) out.javljeno[id] = 1;
  return out;
}

/** ctx = { razina, questovi, bozic, docek, kupljeno: Set, sve } */
export function imaUkras(st, id, ctx = {}) {
  const u = UKRASI[id];
  if (!u) return false;
  if (ctx.sve) return true;
  if (u.eur) return !!ctx.kupljeno?.has(id);
  if (u.uvjet) return (ctx.razina || 1) >= (u.uvjet.razina || 0) && (ctx.questovi || 0) >= (u.uvjet.questovi || 0) && (ctx.bozic || 0) >= (u.uvjet.bozic || 0) && (!u.uvjet.docek || !!ctx.docek);
  return !!st?.ima?.[id];
}

/** Kako se dolazi do ukrasa, riječima. */
export function kakoDo(id) {
  const u = UKRASI[id];
  if (!u) return '';
  if (u.eur) return 'Ukras iz „Podrži igru”.';
  if (u.uvjet?.razina) return `Dobiješ ga na razini ${u.uvjet.razina}.`;
  if (u.uvjet?.bozic) return `Dobiješ ga za ${u.uvjet.bozic} ⭐ na Božić (od 24. 12. do 6. 1.).`;
  if (u.uvjet?.docek) return 'Iz paketa za doček Nove godine.';
  if (u.advent) return `Prodaje se na adventskim štandovima u Zagrebu i Brodu za ${u.kosti} kostiju, do 6. 1.`;
  if (u.uvjet?.questovi) return `Dobiješ ga kad završiš ${u.uvjet.questovi} questova.`;
  return `Cijena: ${u.kosti} kostiju.`;
}

/** Kupnja kostima: promijeni stanje i vrati null, ili razlog zašto ne može. */
export function kupiKostima(st, progress, id, advent = false) {
  const u = UKRASI[id];
  if (u?.advent && !advent) return kakoDo(id);
  if (!u?.kosti) return 'Ovaj ukras se ne kupuje kostima.';
  if (st.ima[id]) return 'Već ga imaš.';
  if ((progress.bones || 0) < u.kosti) return `Fali ti još ${u.kosti - (progress.bones || 0)} kostiju.`;
  progress.bones -= u.kosti;
  st.ima[id] = 1;
  return null;
}

/** Što je na psu, zajedno s bojama: { utor: id, …, boje: { utor: slovo } } (boje samo ako ih ima). */
export function izgledPsa({ nosi = {}, boje = {} } = {}) {
  const b = {};
  for (const [utor, id] of Object.entries(nosi)) if (id && boje[id]) b[utor] = boje[id];
  return Object.keys(b).length ? { ...nosi, boje: b } : { ...nosi };
}
/** Nasumičan izgled: iz svakog popisa jedan ukras ili ništa. imaju = { utor: [id, …] } */
export function nasumicno(imaju, slucaj = Math.random) {
  const nosi = {};
  const boje = {};
  const slova = Object.keys(PALETA);
  const iz = (l) => l[Math.floor(slucaj() * l.length)];
  for (const [utor, l] of Object.entries(imaju)) {
    if (!l.length || slucaj() < 0.25) continue;
    nosi[utor] = iz(l);
    if (UKRASI_PAS[nosi[utor]].boja !== undefined) boje[nosi[utor]] = iz(slova);
  }
  return { nosi, boje };
}

// ---------------------------------------------------------------- mreža: „g_gusar,l_plast,b_gaol”
// Zadnji dio su boje: redni broj utora kao slovo pa slovo boje. Starija igra ga preskoči.
export function nosiTekst(nosi) {
  const l = UTORI.map((u) => nosi?.[u.id]).filter((id) => UKRASI_PAS[id]);
  const b = UTORI.map((u, i) => (nosi?.boje?.[u.id] ? String.fromCharCode(97 + i) + nosi.boje[u.id] : '')).join('');
  if (b) l.push(`b_${b}`);
  return l.join(',');
}
export function nosiIzTeksta(s) {
  const out = {};
  for (const id of String(s || '').split(',')) {
    const u = Object.hasOwn(UKRASI_PAS, id) ? UKRASI_PAS[id] : null;
    if (u) out[u.utor] = id;
    else if (id.startsWith('b_')) {
      const boje = {};
      for (let i = 2; i + 1 < id.length; i += 2) {
        const utor = UTORI[id.charCodeAt(i) - 97]?.id;
        if (utor && smijeBoja(out[utor], id[i + 1])) boje[utor] = id[i + 1];
      }
      if (Object.keys(boje).length) out.boje = boje;
    }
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
