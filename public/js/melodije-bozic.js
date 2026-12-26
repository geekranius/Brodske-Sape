// Blagdanska glazba: 28 izvornih melodija za Zagreb i Brod, napisanih za ovu igru (nijedna nije
// preuzeta pjesma). Zapis je isti kao u melodije.js: takt je niz „stupanj,trajanje”, 0 je tonika,
// a = osam taktova, b = četiri takta drugog dijela. Koja svira ovisi o dijelu grada i o satu.
const DUR = [0, 2, 4, 5, 7, 9, 11];
const MOL = [0, 2, 3, 5, 7, 8, 10];
const DORSKI = [0, 2, 3, 5, 7, 9, 10];
const LIDIJSKI = [0, 2, 4, 6, 7, 9, 11];

const PRAPORCI = [[0, 'praporci', 0.5], [1, 'praporci', 0.3], [2, 'praporci', 0.42], [3, 'praporci', 0.3]];
const PRAPORCI3 = [[0, 'praporci', 0.45], [1, 'praporci', 0.22], [2, 'praporci', 0.22]];
const KOLO = [[0, 'bubanj', 0.7], [1, 'praporci', 0.4], [2, 'bubanj', 0.55], [3, 'praporci', 0.4]];

// [id, ime, root, ljestvica, tempo, mjera, akordi, vodi, pratnja, bas, drugi, ritam, a, akordiB, b]
const P = [
  // ---- Trg bana Jelačića i Europski trg
  ['bz_trg1', 'Lampice nad Trgom', 55, DUR, 116, 4, [0, 3, 4, 0, 5, 3, 4, 0], 'zvoncici', 'bumcika', 'korak', 'harmonika', PRAPORCI,
    '4,.5 5,.5 4,1 2,1 4,1 | 5,.5 7,.5 5,1 3,2 | 6,1 4,.5 5,.5 6,1 8,1 | 7,3 -,1 | 9,.5 7,.5 5,1 7,1 9,1 | 10,1 9,.5 7,.5 5,2 | 6,.5 7,.5 8,1 6,1 4,1 | 7,3 -,1',
    [3, 0, 1, 4], '10,1.5 9,.5 7,1 5,1 | 9,1.5 7,.5 4,2 | 8,.5 7,.5 5,1 3,1 5,1 | 6,1 8,1 4,2'],
  ['bz_trg2', 'Sastanak pod satom', 53, DUR, 108, 4, [0, 5, 3, 4, 0, 5, 4, 0], 'klarinet', 'bumcika', 'korak', 'zvoncici', PRAPORCI,
    '2,1 4,.5 2,.5 0,1 4,1 | 5,1.5 4,.5 2,2 | 3,1 5,.5 3,.5 7,1 5,1 | 4,2 1,1 -,1 | 2,1 4,.5 2,.5 7,1 4,1 | 9,1.5 7,.5 5,2 | 4,.5 5,.5 6,1 8,1 6,1 | 7,3 -,1',
    [5, 3, 1, 4], '7,.5 9,.5 9,1 7,1 5,1 | 5,.5 7,.5 10,1 7,2 | 8,1 5,1 3,1 5,1 | 4,2 6,1 -,1'],
  ['bz_trg3', 'Manduša nosi vodu', 55, DUR, 96, 4, [0, 4, 5, 3, 0, 4, 4, 0], 'tambura', 'bugarija', 'korak', 'frula', PRAPORCI,
    '0,1 2,.5 4,.5 7,1 4,1 | 6,1.5 4,.5 1,2 | 5,1 7,.5 5,.5 2,1 4,1 | 3,2 5,1 -,1 | 7,1 6,.5 5,.5 4,1 2,1 | 4,1.5 6,.5 8,2 | 6,.5 5,.5 4,1 3,1 1,1 | 0,3 -,1',
    [3, 0, 3, 4], '5,1 7,1 10,1.5 9,.5 | 7,1 4,1 2,2 | 3,.5 5,.5 7,1 8,1 7,1 | 6,2 4,1 -,1'],
  ['bz_trg4', 'Snijeg na Banovoj kapi', 57, DUR, 124, 4, [0, 0, 3, 4, 0, 5, 4, 0], 'pizz', 'osmine', 'korak', 'zvoncici', PRAPORCI,
    '7,.5 4,.5 2,.5 4,.5 0,1 2,1 | 4,.5 2,.5 0,.5 2,.5 4,2 | 5,.5 3,.5 5,.5 7,.5 10,1 7,1 | 8,1 6,1 4,2 | 7,.5 4,.5 2,.5 4,.5 9,1 7,1 | 5,.5 7,.5 9,.5 7,.5 5,2 | 4,.5 6,.5 8,.5 6,.5 4,1 6,1 | 7,2 0,1 -,1',
    [5, 2, 3, 4], '9,1 7,.5 9,.5 5,2 | 6,1 4,.5 6,.5 2,2 | 5,1 7,.5 5,.5 3,1 5,1 | 4,1 1,1 4,2'],
  // ---- Ilica, Cvjetni trg i Donji grad
  ['bz_ilica1', 'Izlozi na Ilici', 50, DUR, 120, 4, [0, 3, 0, 4, 0, 3, 4, 0], 'klarinet', 'bumcika', 'korak', 'marimba', PRAPORCI,
    '4,.75 5,.25 4,1 7,1 4,1 | 5,.75 7,.25 5,1 3,2 | 2,.75 4,.25 2,1 0,1 2,1 | 1,2 4,1 -,1 | 4,.75 5,.25 4,1 9,1 7,1 | 10,.75 9,.25 7,1 5,2 | 6,.75 4,.25 6,1 8,1 6,1 | 7,3 -,1',
    [5, 3, 0, 4], '9,1 7,1 5,1 7,1 | 10,1 9,1 7,2 | 4,1 7,1 4,1 2,1 | 6,1 5,1 4,2'],
  ['bz_ilica2', 'Špica s rukavicama', 52, LIDIJSKI, 102, 4, [0, 1, 0, 4, 0, 1, 4, 0], 'zvizduk', 'pizz', 'korak', 'klarinet', PRAPORCI,
    '4,1 2,.5 4,.5 7,2 | 8,1 5,.5 3,.5 5,2 | 4,.5 5,.5 4,.5 2,.5 0,1 2,1 | 1,1 4,1 6,2 | 9,1 7,.5 4,.5 7,2 | 8,1.5 7,.5 5,1 3,1 | 4,.5 6,.5 8,1 6,1 4,1 | 7,3 -,1',
    [5, 1, 5, 4], '7,1 9,1 5,2 | 5,1 8,1 3,2 | 9,.5 7,.5 5,1 7,1 2,1 | 4,2 6,1 -,1'],
  ['bz_cvjetni', 'Ruža u snijegu', 55, DUR, 112, 3, [0, 5, 3, 4, 0, 5, 4, 0], 'harfa', 'valcer', 'valcer', 'klarinet', PRAPORCI3,
    '4,2 7,1 | 9,2 7,1 | 5,1 7,1 5,1 | 4,3 | 2,2 4,1 | 5,2 9,1 | 8,1 6,1 4,1 | 7,3',
    [3, 0, 1, 4], '10,2 9,1 | 7,2 4,1 | 5,1 3,1 5,1 | 6,2 -,1'],
  // ---- Tkalčićeva i Radićeva
  ['bz_tkalca1', 'Potok ispod kaldrme', 50, DORSKI, 118, 4, [0, 3, 0, 6, 0, 3, 6, 0], 'harmonika', 'bugarija', 'korak', 'frula', KOLO,
    '0,.5 2,.5 4,1 4,.5 2,.5 4,1 | 5,.5 4,.5 3,1 5,2 | 4,.5 2,.5 0,1 2,.5 4,.5 2,1 | 1,1 -1,1 1,2 | 7,.5 6,.5 4,1 4,.5 6,.5 7,1 | 5,.5 7,.5 5,1 3,2 | 6,.5 5,.5 3,1 1,1 3,1 | 0,3 -,1',
    [3, 0, 3, 6], '7,1 5,.5 7,.5 10,1 7,1 | 9,.5 7,.5 4,1 7,2 | 5,1 3,.5 5,.5 7,1 5,1 | 6,1 3,1 1,2'],
  ['bz_tkalca2', 'Topla šalica u šapama', 53, DUR, 92, 4, [0, 5, 1, 4, 0, 5, 4, 0], 'klarinet', 'arpeggio', 'korak', 'harfa', [[1, 'zvecka', 0.35], [3, 'zvecka', 0.35], [0, 'praporci', 0.3]],
    '4,1.5 2,.5 4,1 7,1 | 5,1.5 4,.5 2,2 | 3,1 5,1 8,1 5,1 | 6,2 4,1 -,1 | 7,1.5 4,.5 2,1 4,1 | 9,1.5 7,.5 5,2 | 6,.5 7,.5 8,1 6,1 1,1 | 0,3 -,1',
    [3, 4, 2, 5], '5,1 7,1 10,2 | 8,1 6,1 4,2 | 9,1 6,1 4,1 2,1 | 5,3 -,1'],
  ['bz_radiceva', 'Uzbrdo prema svjetlu', 57, MOL, 88, 4, [0, 5, 2, 6, 0, 3, 6, 0], 'frula', 'harfa', 'dugi', 'zvoncici', [[0, 'praporci', 0.3], [2, 'praporci', 0.2]],
    '0,1 2,1 4,1.5 2,.5 | 5,2 2,2 | 4,1 6,1 9,1.5 6,.5 | 8,3 -,1 | 7,1 4,1 2,1.5 4,.5 | 3,1 5,1 7,2 | 6,1 3,1 1,1 3,1 | 0,4',
    [5, 2, 3, 4], '9,1.5 7,.5 5,2 | 9,1 6,1 4,2 | 5,1.5 7,.5 5,1 3,1 | 4,3 -,1'],
  // ---- Dolac
  ['bz_dolac', 'Kumica pleše polku', 55, DUR, 132, 2, [0, 0, 4, 4, 4, 4, 0, 0, 3, 3, 0, 0, 4, 4, 0, 0], 'harmonika', 'bumcika', 'korak', 'pizz', [[0, 'bubanj', 0.7], [1, 'praporci', 0.5]],
    '4,.5 4,.5 2,1 | 4,.5 7,.5 4,1 | 6,.5 6,.5 4,1 | 6,.5 8,.5 6,1 | 8,.5 6,.5 4,1 | 6,.5 4,.5 1,1 | 2,.5 4,.5 7,1 | 4,1 -,1 | 5,.5 5,.5 3,1 | 5,.5 7,.5 10,1 | 9,.5 7,.5 4,1 | 7,.5 4,.5 2,1 | 6,.5 5,.5 4,1 | 1,.5 3,.5 6,1 | 7,1 4,1 | 7,1 -,1',
    [3, 3, 0, 0, 1, 1, 4, 4], '10,1 7,1 | 10,.5 9,.5 7,1 | 9,1 4,1 | 9,.5 7,.5 4,1 | 8,1 5,1 | 8,.5 7,.5 5,1 | 6,1 4,1 | 8,1 -,1'],
  // ---- Kaptol i katedrala
  ['bz_kaptol1', 'Zvona nad Kaptolom', 50, DUR, 72, 4, [0, 3, 4, 0, 5, 1, 4, 0], 'zbor', 'pad', 'bordun', 'zvoncici', null,
    '4,2 5,1 4,1 | 3,2 5,2 | 6,1 5,1 4,1 1,1 | 2,3 -,1 | 7,2 5,1 2,1 | 3,1 5,1 8,2 | 6,1 4,1 1,1 4,1 | 0,4',
    [3, 0, 1, 4], '7,2 5,2 | 7,1 4,1 2,2 | 5,1.5 3,.5 1,2 | 4,3 -,1'],
  ['bz_kaptol2', 'Tiha večer', 53, DUR, 84, 3, [0, 0, 3, 0, 4, 0, 4, 0], 'staklo', 'harfa', 'dugi', 'zbor', PRAPORCI3,
    '2,2 4,1 | 7,2 4,1 | 5,2 3,1 | 4,3 | 6,2 4,1 | 7,1 4,1 2,1 | 1,1 3,1 1,1 | 0,3',
    [5, 3, 0, 4], '9,2 7,1 | 5,2 7,1 | 4,1 7,1 9,1 | 8,2 -,1'],
  // ---- Gornji grad, Markov trg i Strossmayerovo šetalište
  ['bz_gornji1', 'Valcer nažigača', 52, DUR, 120, 3, [0, 3, 4, 0, 5, 1, 4, 0], 'harmonika', 'valcer', 'valcer', 'zvoncici', PRAPORCI3,
    '0,1 2,1 4,1 | 7,2 5,1 | 6,1 4,1 1,1 | 2,3 | 9,1 7,1 5,1 | 8,2 5,1 | 6,1 8,1 6,1 | 7,3',
    [3, 0, 1, 4], '10,2 7,1 | 9,1 7,1 4,1 | 8,2 5,1 | 6,2 4,1'],
  ['bz_gornji2', 'Plinske svjetiljke', 57, DORSKI, 80, 4, [0, 6, 3, 0, 0, 6, 4, 0], 'harfa', 'arpeggio', 'dugi', 'frula', [[0, 'praporci', 0.25]],
    '4,1 2,1 0,1 2,1 | 1,1.5 3,.5 6,2 | 5,1 7,1 5,1 3,1 | 4,3 -,1 | 7,1 4,1 2,1 4,1 | 6,1.5 3,.5 1,2 | 4,1 1,1 3,1 1,1 | 0,4',
    [2, 6, 3, 4], '9,1.5 6,.5 4,2 | 8,1.5 6,.5 3,2 | 7,1 5,1 3,1 5,1 | 4,3 -,1'],
  ['bz_strossmayerovo', 'Pogled s Griča', 55, LIDIJSKI, 76, 4, [0, 1, 0, 1, 5, 1, 4, 0], 'staklo', 'osmine', 'bordun', 'harfa', [[0, 'praporci', 0.25], [2, 'praporci', 0.15]],
    '7,2 4,1 5,1 | 8,3 5,1 | 9,2 7,1 4,1 | 5,3 -,1 | 9,1 11,1 9,1 7,1 | 8,2 10,2 | 8,1 6,1 4,1 6,1 | 7,4',
    [5, 1, 5, 4], '11,2 9,2 | 10,2 8,2 | 9,1 7,1 5,1 2,1 | 4,3 -,1'],
  // ---- Zrinjevac i Strossmayerov trg
  ['bz_zrinjevac1', 'Promenada pod platanama', 53, DUR, 138, 3, [0, 0, 4, 4, 1, 4, 4, 0], 'klarinet', 'valcer', 'valcer', 'harmonika', [[0, 'bubanj', 0.4], [1, 'praporci', 0.3], [2, 'praporci', 0.3]],
    '2,1 4,1 7,1 | 9,2 7,1 | 6,1 8,1 6,1 | 4,3 | 5,1 3,1 5,1 | 8,2 6,1 | 4,1 6,1 8,1 | 7,3',
    [3, 0, 3, 4], '10,2 9,1 | 7,1 9,1 7,1 | 5,2 7,1 | 6,1 4,1 1,1'],
  ['bz_zrinjevac2', 'Truba na Paviljonu', 50, DUR, 104, 4, [0, 3, 0, 4, 5, 3, 4, 0], 'klarinet', 'bumcika', 'korak', 'zvoncici', [[0, 'bubanj', 0.8], [1, 'def', 0.4], [2, 'bubanj', 0.7], [3, 'def', 0.4], [0, 'praporci', 0.35]],
    '4,.5 4,.5 7,1 7,.5 9,.5 7,1 | 10,1 9,.5 7,.5 5,2 | 4,.5 4,.5 2,1 4,.5 5,.5 4,1 | 6,1 8,1 4,2 | 9,.5 9,.5 7,1 5,.5 7,.5 9,1 | 10,1 7,.5 5,.5 3,2 | 6,.5 7,.5 8,1 6,.5 5,.5 4,1 | 7,2 7,1 -,1',
    [1, 4, 0, 4], '8,1 5,.5 8,.5 10,2 | 8,1 6,.5 4,.5 6,2 | 7,1 4,.5 7,.5 9,1 7,1 | 6,1 5,1 4,2'],
  ['bz_zrinjevac3', 'Ples u lampicama', 57, DUR, 126, 3, [0, 5, 3, 4, 0, 3, 4, 0], 'zvoncici', 'valcer', 'valcer', 'harfa', PRAPORCI3,
    '7,2 4,1 | 5,2 2,1 | 3,1 5,1 7,1 | 6,3 | 9,2 7,1 | 10,2 5,1 | 8,1 6,1 4,1 | 7,3',
    [5, 2, 3, 4], '9,1 7,1 9,1 | 11,2 9,1 | 10,1 9,1 7,1 | 8,2 -,1'],
  ['bz_strossmayerov', 'Miris kestena', 55, DUR, 110, 4, [0, 4, 5, 3, 0, 4, 4, 0], 'marimba', 'bumcika', 'korak', 'zvizduk', PRAPORCI,
    '0,.5 2,.5 4,.5 7,.5 4,1 2,1 | 6,.5 4,.5 1,.5 4,.5 6,2 | 5,.5 7,.5 9,.5 7,.5 5,1 2,1 | 3,1 5,1 7,2 | 4,.5 7,.5 9,.5 7,.5 4,1 7,1 | 8,.5 6,.5 4,.5 6,.5 8,2 | 6,1 4,.5 3,.5 1,1 4,1 | 0,2 7,1 -,1',
    [3, 0, 5, 4], '10,1 7,1 5,1 7,1 | 9,1 7,1 4,2 | 5,.5 7,.5 9,1 7,1 5,1 | 6,1 8,1 6,2'],
  // ---- Ledeni park na Tomislavcu
  ['bz_led1', 'Klizaljke i mjesečina', 52, DUR, 144, 3, [0, 3, 0, 4, 5, 1, 4, 0], 'zvoncici', 'valcer', 'valcer', 'staklo', PRAPORCI3,
    '4,1 5,1 4,1 | 7,3 | 4,1 2,1 4,1 | 6,3 | 9,1 7,1 5,1 | 8,2 5,1 | 4,1 6,1 8,1 | 7,3',
    [3, 0, 1, 4], '10,1 9,1 7,1 | 9,3 | 8,1 7,1 5,1 | 6,3'],
  ['bz_led2', 'Pirueta', 57, DUR, 128, 4, [0, 5, 3, 4, 0, 5, 4, 0], 'pizz', 'osmine', 'korak', 'zvoncici', PRAPORCI,
    '7,1 9,.5 7,.5 4,1 7,1 | 5,1 7,.5 5,.5 2,2 | 3,.5 5,.5 7,1 10,1 7,1 | 8,1 6,1 4,2 | 7,.5 9,.5 11,1 9,1 7,1 | 9,1 7,.5 5,.5 2,2 | 4,.5 6,.5 8,1 6,1 8,1 | 7,3 -,1',
    [1, 4, 0, 4], '8,1.5 10,.5 8,1 5,1 | 6,1.5 8,.5 6,2 | 9,1 7,1 4,1 7,1 | 8,2 6,1 -,1'],
  // ---- pseći gradić na Ribnjaku
  ['bz_ribnjak1', 'Šape u snijegu', 60, DUR, 122, 4, [0, 3, 0, 4, 0, 3, 4, 0], 'marimba', 'pizz', 'korak', 'zvizduk', [[0, 'praporci', 0.4], [1.5, 'drvce', 0.4], [2, 'praporci', 0.3], [3, 'drvce', 0.5]],
    '4,.5 -,.5 4,.5 2,.5 4,1 7,1 | 5,.5 -,.5 5,.5 3,.5 5,2 | 2,.5 -,.5 2,.5 0,.5 2,1 4,1 | 1,.5 3,.5 4,1 -,2 | 7,.5 -,.5 7,.5 4,.5 7,1 9,1 | 7,.5 -,.5 5,.5 3,.5 5,2 | 6,.5 4,.5 3,.5 1,.5 3,1 1,1 | 0,1 0,1 -,2',
    [5, 3, 0, 4], '9,.5 7,.5 5,1 7,2 | 10,.5 7,.5 5,1 7,2 | 9,.5 7,.5 4,1 2,1 4,1 | 6,1 4,1 -,2'],
  ['bz_ribnjak2', 'Uspavanka za štence', 53, DUR, 78, 3, [0, 3, 0, 4, 0, 3, 4, 0], 'harfa', 'valcer', 'dugi', 'frula', PRAPORCI3,
    '4,1.5 2,.5 0,1 | 3,2 5,1 | 4,1.5 5,.5 7,1 | 6,3 | 7,1.5 4,.5 2,1 | 5,2 3,1 | 1,1 3,1 1,1 | 0,3',
    [5, 2, 3, 4], '5,1.5 7,.5 9,1 | 6,2 4,1 | 5,1 3,1 5,1 | 4,3'],
  // ---- Slavonski Brod
  ['bz_brod1', 'Badnjak na Korzu', 55, DUR, 100, 4, [0, 3, 4, 0, 5, 3, 4, 0], 'tambura', 'bugarija', 'korak', 'zvoncici', PRAPORCI,
    '4,.5 5,.5 4,.5 2,.5 4,2 | 5,.5 7,.5 5,.5 3,.5 5,2 | 6,.5 7,.5 6,.5 4,.5 1,1 4,1 | 2,3 -,1 | 7,.5 9,.5 7,.5 5,.5 2,2 | 3,.5 5,.5 7,.5 5,.5 3,1 5,1 | 6,.5 5,.5 4,.5 3,.5 1,1 6,1 | 7,2 0,1 -,1',
    [3, 0, 1, 4], '10,1 9,.5 7,.5 5,1 7,1 | 9,1 7,.5 4,.5 2,2 | 3,1 5,.5 8,.5 7,1 5,1 | 4,2 6,1 -,1'],
  ['bz_brod2', 'Saonice uz Savu', 50, DUR, 134, 2, [0, 0, 3, 3, 4, 4, 0, 0, 0, 0, 3, 3, 4, 4, 0, 0], 'tambura', 'bumcika', 'korak', 'harmonika', [[0, 'praporci', 0.6], [0.5, 'praporci', 0.3], [1, 'praporci', 0.5], [1.5, 'praporci', 0.3]],
    '4,.5 2,.5 4,1 | 7,.5 4,.5 2,1 | 5,.5 3,.5 5,1 | 7,.5 5,.5 3,1 | 6,.5 4,.5 6,1 | 8,.5 6,.5 4,1 | 7,.5 4,.5 2,.5 4,.5 | 0,1 -,1 | 4,.5 2,.5 4,1 | 9,.5 7,.5 4,1 | 10,.5 7,.5 5,1 | 7,.5 5,.5 3,1 | 4,.5 6,.5 8,1 | 6,.5 5,.5 4,.5 1,.5 | 0,.5 4,.5 7,1 | 7,1 -,1',
    [5, 5, 2, 2, 3, 3, 4, 4], '9,.5 7,.5 5,1 | 7,.5 9,.5 5,1 | 6,.5 4,.5 2,1 | 4,.5 6,.5 9,1 | 10,.5 9,.5 7,1 | 5,.5 7,.5 3,1 | 4,1 6,1 | 8,1 -,1'],
  // ---- predstava dronova i ponoć
  ['bz_nebo', 'Crteži od svjetla', 52, LIDIJSKI, 90, 4, [0, 1, 0, 1, 5, 1, 4, 0], 'staklo', 'osmine', 'dugi', 'zbor', [[0, 'bubanj', 0.35], [2, 'praporci', 0.3]],
    '4,2 7,2 | 8,1.5 7,.5 5,2 | 9,2 7,1 4,1 | 5,3 -,1 | 9,1.5 11,.5 12,2 | 10,1 8,1 5,2 | 6,1 8,1 11,1 8,1 | 7,4',
    [5, 1, 5, 4], '12,2 11,1 9,1 | 10,2 8,2 | 9,1.5 7,.5 5,1 7,1 | 8,3 -,1'],
  ['bz_docek', 'Sretna nova', 55, DUR, 132, 4, [0, 3, 0, 4, 5, 3, 4, 0], 'zvoncici', 'bumcika', 'korak', 'klarinet', KOLO,
    '4,.5 4,.5 7,1 7,1 9,1 | 10,1 9,.5 7,.5 5,2 | 7,.5 7,.5 9,1 7,1 4,1 | 6,1 8,1 8,2 | 9,.5 9,.5 11,1 9,1 7,1 | 10,1 12,1 10,2 | 8,.5 9,.5 11,1 8,1 6,1 | 7,3 -,1',
    [3, 0, 3, 4], '12,1 10,1 7,1 10,1 | 11,1 9,1 7,2 | 10,.5 9,.5 7,1 5,1 7,1 | 8,1 6,1 8,2'],
  // ---- Zagreb izvan blagdana
  ['zagreb', 'Kava na špici', 55, DUR, 106, 4, [0, 5, 1, 4, 0, 3, 4, 0], 'klarinet', 'bumcika', 'korak', 'gitara', [[1, 'zvecka', 0.35], [2.5, 'drvce', 0.35], [3, 'zvecka', 0.35]],
    '4,1 2,.5 4,.5 5,1 4,1 | 7,1.5 5,.5 2,2 | 3,1 5,.5 3,.5 8,1 5,1 | 6,2 4,1 -,1 | 4,1 2,.5 4,.5 9,1 7,1 | 10,1.5 9,.5 5,2 | 6,.5 5,.5 4,1 6,1 8,1 | 7,3 -,1',
    [3, 0, 5, 4], '10,1 7,.5 5,.5 7,2 | 9,1 7,.5 4,.5 7,2 | 5,1 9,1 7,1 5,1 | 6,1 8,1 4,2'],
];

const takti = (s) => s.split('|').map((t) => t.trim().split(/\s+/).map((n) => {
  const [st, d] = n.split(',');
  return [st === '-' ? null : Number(st), Number(d)];
}));
export const TEME_BOZIC = {};
export const MELODIJE_BOZIC = {};
for (const [id, ime, root, ljestvica, tempo, mjera, akordi, vodi, pratnja, bas, drugi, ritam, a, akordiB, b] of P) {
  TEME_BOZIC[id] = { ime, root, ljestvica, tempo, mjera, akordi, vodi, pratnja, bas, gustoca: 0.7, drugi, ritam, ...(pratnja === 'valcer' ? { pratnjaIns: vodi === 'harmonika' ? 'gitara' : 'harmonikaAkord' } : {}) };
  MELODIJE_BOZIC[id] = { a: takti(a), akordiB, b: takti(b) };
}

/** Koje se melodije izmjenjuju u kojem dijelu grada. */
export const BLAGDANSKI_KVART = {
  trg: ['bz_trg1', 'bz_trg3', 'bz_trg2', 'bz_trg4'], europski: ['bz_trg4', 'bz_trg1', 'bz_ilica2'], ilica: ['bz_ilica1', 'bz_ilica2'], donji: ['bz_ilica2', 'bz_cvjetni', 'bz_tkalca2'],
  cvjetni: ['bz_cvjetni', 'bz_ilica1'], tkalca: ['bz_tkalca1', 'bz_tkalca2'], radiceva: ['bz_radiceva', 'bz_tkalca1'], dolac: ['bz_dolac', 'bz_trg3'], kaptol: ['bz_kaptol1', 'bz_kaptol2'],
  gornji: ['bz_gornji2', 'bz_gornji1'], markov: ['bz_gornji1', 'bz_kaptol2', 'bz_gornji2'], strossmayerovo: ['bz_strossmayerovo', 'bz_gornji1'], zrinjevac: ['bz_zrinjevac1', 'bz_zrinjevac2', 'bz_zrinjevac3'],
  strossmayerov: ['bz_strossmayerov', 'bz_zrinjevac2'], tomislavac: ['bz_led1', 'bz_led2'], ribnjak: ['bz_ribnjak1', 'bz_ribnjak2'],
  brod: ['bz_brod1', 'bz_brod2', 'bz_trg2', 'bz_kaptol2'],
};
export const SMJENA_S = 150; // svaka svira dvije i pol minute, pa dolazi sljedeća
/** Tema za kvart u trenutku ms. */
export function blagdanskaTema(kvart, ms = Date.now()) {
  const l = BLAGDANSKI_KVART[kvart] || BLAGDANSKI_KVART.donji;
  return l[Math.floor(ms / 1000 / SMJENA_S) % l.length];
}
