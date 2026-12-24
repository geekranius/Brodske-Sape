// Utrke: zapisi za odabir sporta (bez staza i vožnje, jer ih čita i domaćin).
// Vožnja i botovi su u utrke-pravila.js, staze u utrke-staze.js, igra u utrke.js.
const zajedno = { prostor: 'utrke', ekipe: 0, po: { min: 2, max: 8, zadano: 8 }, sam: true, manje: true, jed: 's' };

export const UTRKE = [
  {
    ...zajedno,
    id: 'auti', vozila: 'auto', name: 'Utrka automobila', icon: '🏎️',
    opis: 'Tri kruga Šarenog kruga: klizanje kroz zavoje, turbo i kutije s iznenađenjima.',
    kako: [
      'Gas ide sam, ti skrećeš. U zavoju drži [Skok] i klizi, pa pusti za turbo.',
      'U autu stanu dvije moći iz kutija. [E] baca naprijed, [Q] iza sebe, a [F] ih zamijeni.',
      'Stisni [Skok] tik prije „Kreni!” za brzi start.',
    ],
    prijava: { x: 1295.8, z: 218.8 },
    statsi: { brzina: 2, okretnost: 2, ubrzanje: 1 },
  },
  {
    ...zajedno,
    id: 'motori', vozila: 'motor', name: 'Utrka motora', icon: '🏍️',
    opis: 'Tri kruga po Blatnjavim skokovima: brijegovi, letovi i turbo koji grije motor.',
    kako: [
      'Gas ide sam. Drži [Skok] za turbo, ali pusti ga prije nego se motor pregrije.',
      'U zraku tipkama naprijed i natrag poravnaj motor s tlom: dobar doskok daje turbo.',
      'Stisni [Skok] tik prije „Kreni!” za brzi start.',
    ],
    prijava: { x: 1410.1, z: 236.7 },
    statsi: { ubrzanje: 2, brzina: 2, izdrzljivost: 1, okretnost: 1 },
  },
  {
    ...zajedno,
    id: 'bicikli', vozila: 'bicikl', name: 'Biciklizam', icon: '🚲',
    opis: 'Dva kruga Brdske petlje: čuvaj snagu za uzbrdicu i sprint pred ciljem.',
    kako: [
      'Pedale idu same. Drži [Skok] za sprint dok imaš snage.',
      'Vozi odmah iza drugoga: u zavjetrini se snaga brže vraća.',
      'Stisni [Skok] tik prije „Kreni!” za brzi start.',
    ],
    prijava: { x: 1412.8, z: 369.2 },
    statsi: { izdrzljivost: 3, brzina: 2, ubrzanje: 1 },
  },
  {
    ...zajedno,
    id: 'buggy', vozila: 'buggy', name: 'Buggy reli po dinama', icon: '🏜️', prostor: 'dine_staza',
    opis: 'Gotovo tri kilometra pijeska: letovi s dina, kosti zmaja i oaza. Najveća staza u igri!',
    kako: [
      'Gas ide sam, ti skrećeš. Po utabanom je najbrže, a mekani pijesak koči.',
      'U zraku tipkama naprijed i natrag poravnaj buggy s dinom: dobar doskok puni nitro.',
      'Drži [Skok] za nitro. Moći iz kutija: [E] baca naprijed, [Q] iza sebe, a [F] ih zamijeni.',
    ],
    staze: [{ id: 'krug', name: 'Jedan krug', icon: '🏜️' }, { id: 'dva', name: 'Dva kruga', icon: '🐪', duljina: 1.8 }],
    prijava: { x: 1357.1, z: 436.3 },
    statsi: { brzina: 2, okretnost: 2, izdrzljivost: 1, ubrzanje: 1 },
  },
];
