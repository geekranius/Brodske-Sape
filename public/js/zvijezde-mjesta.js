// Mjesta za priču „Zvijezde Velikog Psa”. Krugovi (x, z, r) su slobodne plohe; test provjerava da su prohodni.

/** Slika za zadatak „crta”: točke oko središta i parovi koje treba spojiti. */
const slika = (tocke, crte, o) => ({ tocke: tocke.map(([x, z]) => ({ x: o.x + x, z: o.z + z })), crte });

export const ZV_MJESTA = {
  prasina: [{ x: 352, z: -345 }, { x: 322, z: -345 }, { x: 352, z: -318 }],
  iskra1: { x: 361, z: -309, r: 13 },
  ples1: { x: 357, z: -361, r: 12 },
  trag2: [{ x: 86, z: -9 }, { x: 78, z: 6 }, { x: 78, z: 24 }, { x: 90, z: 38 }, { x: 104, z: 52 }],
  straza2: { x: 109, z: 73, r: 14 },
  led3: [{ x: -96, z: -28 }, { x: -88, z: -44 }, { x: -86, z: -30 }],
  pratnja3: { x: -90, z: -12, r: 9, put: [{ x: -90, z: -12 }, { x: -91, z: 14, sjene: 3 }, { x: -94, z: 34 }, { x: -80, z: 56, sjene: 4 }, { x: -78, z: 82 }] },
  gnijezda4: [{ x: 84, z: -38 }, { x: 58, z: -56 }, { x: 88, z: -58 }],
  ples4: { x: 56, z: -44, r: 12 },
  iskra4: { x: 40, z: -66, r: 13 },
  // 5: Ramarin
  trag5: [{ x: -14, z: -30 }, { x: -4, z: -36 }, { x: 6, z: -28 }, { x: 14, z: -16 }, { x: 16, z: -4 }],
  iskra5: { x: 16, z: 0, r: 12 },
  crta5: { x: -23, z: 48, r: 13, ...slika([[-5, 7], [-7.5, 1], [-6, -5], [0, -8], [6, -5], [7.5, 1], [5, 7]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]], { x: -23, z: 48 }) },
  pratnja5: { x: 16, z: 0, r: 9, put: [{ x: 16, z: 0 }, { x: 8, z: -24, sjene: 4 }, { x: -12, z: -36 }, { x: -40, z: -32, sjene: 5 }, { x: -52, z: -12 }] },
  // 6: Šuma Striborova
  prasina6: [{ x: -46, z: 66 }, { x: -36, z: 66 }, { x: -20, z: 64 }],
  ples6: { x: 24, z: 64, r: 12 },
  pratnja6: { x: 24, z: 64, r: 9, put: [{ x: 24, z: 64 }, { x: 41, z: 59, sjene: 5 }, { x: 57, z: 43 }] },
  straza6: { x: 57, z: 43, r: 12 },
  // 7: Poloj i Vinogorje
  iskra7: { x: -48, z: -24, r: 11 },
  crta7: { x: -26, z: -40, r: 13, ...slika([[-9, 4.5], [-5, 1.8], [5, 1.8], [9, 4.5], [9, -4.5], [5, -1.8], [-5, -1.8], [-9, -4.5]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]], { x: -26, z: -40 }) },
  pratnja7: { x: -26, z: -40, r: 9, put: [{ x: -26, z: -40 }, { x: -26, z: -16, sjene: 5 }, { x: -10, z: 0, sjene: 6 }, { x: -26, z: 10 }, { x: -38, z: 8 }] },
  // 8: Brod
  ples8: { x: -50, z: 29, r: 12 },
  straza8: { x: -50, z: 5, r: 12 },
  crta8: { x: -30, z: 41, r: 13 },
};
