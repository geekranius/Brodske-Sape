// Letenje iznad Divljine: aerodrom, zmajevi, topli zrak, kolutovi i pravila leta.
// Čista matematika bez Three.js, pa je koriste igra (letenje.js), izgled (letenje-modeli.js) i testovi.
//
// Stanje leta s = { x, y, z, ry, v, vy, nagib, … }: y je visina kotača ili šapa, ry smjer nosa kao kod psa
// (0 = +z), v brzina naprijed u m/s. Upravljanje u = { ix, iz, gas, turbo, zamah }: ix -1 lijevo … 1 desno,
// iz 1 nos gore … -1 dolje, gas 1 ubrzaj … -1 koči (0 = ni jedno ni drugo). Svijet W = { tlo(x, z), voda(x, z), zapreka(x, z, y), granice, uzgon(x, z, y) }.
import { AERODROMI, METE_ZMAJA, TABORI, ZNAMENITOSTI, PROSTOR } from './divljina-krajevi.js';
import { uz } from './sport-logika.js';
import { mnozi, nadjiVozilo, cistoVozilo } from './vozila-podaci.js';

export { AERODROMI, METE_ZMAJA };
export const STROP = 150; // najviša visina leta (server reže iznad 160)
export const RUB = 70; // toliko metara od ruba svijeta vjetar okrene letjelicu natrag
export const VRSTE = ['avion', 'zmaj'];

const stegni = (v, a, b) => Math.max(a, Math.min(b, v));
const prema = (a, b, k) => a + (b - a) * (1 - Math.exp(-k));

// Pilot p su statsi psa u sportu (game.sportovi.statsi(), svaki od 0 do 1), a množitelj je uvijek `uz`.

// ------------------------------------------------------------------ avion
export const AVION = { uzlet: 16, najmanje: 15, krstari: 31, prilaz: 14, ubrzaj: 5.8, koci: 13, gore: 11, dolje: 11, okret: 1.15, turbo: 1.38, turboS: 6.5, razmak: 4, lagano: 0.75, uspon: 2.2 };
/** Brojke aviona za psa: brz pas leti brže, spretan jače skreće i penje, izdržljiv ima dulji turbo. model = avion iz garaže. */
export const avionZa = (p, model = '') => {
  const m = (k) => mnozi('avion', model, k);
  return {
    krstari: AVION.krstari * uz(p.brzina, 0.26) * m('krstari'), ubrzaj: AVION.ubrzaj * uz(p.ubrzanje, 0.4) * m('ubrzaj'), okret: AVION.okret * uz(p.okretnost, 0.4) * m('okret'),
    gore: AVION.gore * uz(p.okretnost, 0.36) * m('gore'), turboS: AVION.turboS * uz(p.izdrzljivost, 0.4) * m('turboS'),
  };
};
export const noviAvion = (x, z, ry, y, model = '') => ({ model: cistoVozilo('avion', model), x, y, z, ry, v: 0, vy: 0, nagib: 0, turbo: 1, naTlu: true, najvisa: 0, put: 0 });

/** Sporija letjelica skreće oštrije, brža šire. k = brzina prema običnoj (1 = okret iz brojki). */
const okretnost = (k) => stegni(1 + (1 - k) * 0.6, 0.75, 1.35);
const skreni = (s, ix, okret, dt) => {
  s.nagib = prema(s.nagib, ix, dt * 5);
  s.ry -= s.nagib * okret * dt;
};
/** Blizu ruba svijeta vjetar okreće nos prema sredini. Vraća true dok okreće. */
function drziURubu(s, W, dt) {
  const g = W.granice;
  const van = s.x < g.minX + RUB || s.x > g.maxX - RUB || s.z < g.minZ + RUB || s.z > g.maxZ - RUB;
  if (van) {
    const cilj = Math.atan2((g.minX + g.maxX) / 2 - s.x, (g.minZ + g.maxZ) / 2 - s.z);
    const d = Math.atan2(Math.sin(cilj - s.ry), Math.cos(cilj - s.ry));
    if (Math.abs(d) > 0.6) {
      s.ry += Math.sign(d) * 1.5 * dt;
      s.nagib = prema(s.nagib, -Math.sign(d), dt * 5);
    }
  }
  s.x = stegni(s.x, g.minX + 4, g.maxX - 4);
  s.z = stegni(s.z, g.minZ + 4, g.maxZ - 4);
  return van;
}
/** Može li se ovdje sletjeti: suho i dovoljno ravno. */
export function ravnoZaSlijetanje(W, x, z) {
  if (W.voda(x, z)) return false;
  const h = W.tlo(x, z);
  for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (Math.abs(W.tlo(x + dx, z + dz) - h) > 1.7) return false;
  return true;
}

/** Jedan korak aviona (mijenja s). Vraća što se dogodilo: '' | 'poletio' | 'sletio' | 'odskok' | 'voda' | 'zapeo'. */
export function korakAviona(s, u, p, W, dt) {
  const A = avionZa(p, s.model);
  const gas = u.gas || 0;
  const sx = Math.sin(s.ry);
  const sz = Math.cos(s.ry);
  if (s.naTlu) {
    // na pisti i nos gore znači naprijed, a nos dolje kočnicu
    const vuce = Math.max(gas, u.iz);
    const koci = Math.min(gas, u.iz) < -0.1;
    s.vy = 0;
    s.v = stegni(s.v + (koci ? -AVION.koci : vuce > 0.1 ? A.ubrzaj * vuce : -1.6) * dt, 0, A.krstari);
    s.nagib = prema(s.nagib, 0, dt * 6);
    s.ry -= u.ix * (0.7 + 0.5 * Math.min(1, s.v / 5)) * dt * (s.v > 10 ? 0.6 : 1);
    const nx = s.x + sx * s.v * dt;
    const nz = s.z + sz * s.v * dt;
    const g = W.granice;
    let sto = '';
    if (s.v > 0 && (W.voda(nx, nz) || W.zapreka(nx, nz, s.y + 0.3) || nx < g.minX + 4 || nx > g.maxX - 4 || nz < g.minZ + 4 || nz > g.maxZ - 4)) {
      if (s.v > 3) sto = 'zapeo';
      s.v = 0;
    } else {
      s.put += s.v * dt;
      s.x = nx;
      s.z = nz;
    }
    s.y = W.tlo(s.x, s.z);
    if (s.v >= AVION.uzlet && vuce > 0.1 && !koci) {
      s.naTlu = false;
      s.vy = 3;
      s.uZraku = 0;
      return 'poletio';
    }
    return sto;
  }
  s.uZraku = (s.uZraku || 0) + dt;
  const tlo = W.tlo(s.x, s.z);
  const h = s.y - tlo;
  // tko koči do kraja, polako tone, pa se i samom kočnicom može sletjeti
  const tone = gas < -0.1 && u.iz <= 0.1 && s.v < A.krstari * 0.6;
  const slijece = u.iz < -0.1 || tone;
  // turbo se troši dok se drži i sam se puni
  const gura = u.turbo && s.turbo > 0 && !s.prazan;
  s.turbo = stegni(s.turbo + (gura ? -1 / A.turboS : 0.09) * dt, 0, 1);
  if (s.turbo <= 0) s.prazan = true;
  else if (!u.turbo || s.turbo > 0.25) s.prazan = false;
  s.gura = !!gura;
  // puni gas = krstari, bez gasa nešto sporije, kočnica do najmanje brzine
  const mjera = gura ? AVION.turbo : gas < 0 ? AVION.lagano * (1 + gas) : AVION.lagano + (1 - AVION.lagano) * gas;
  const prilaz = slijece && h < 16 && gas <= 0.1 && !gura;
  const cilj = prilaz ? AVION.prilaz : A.krstari * mjera - s.vy * 0.7;
  s.v = Math.max(prilaz ? AVION.prilaz : AVION.najmanje, prema(s.v, cilj, dt * (gura ? 1.6 : gas < -0.1 ? 1.1 : 0.9)));
  drziURubu(s, W, dt);
  skreni(s, u.ix, A.okret * okretnost(s.v / A.krstari), dt);

  // visina: nos gore penje, dolje spušta, a pred brijegom i krošnjom avion se sam digne
  let vy = u.iz > 0 ? u.iz * A.gore : u.iz * AVION.dolje;
  if (tone && u.iz >= -0.1) vy = -4;
  if (s.uZraku < AVION.uspon && !u.iz && !tone) vy = 6; // nakon uzleta se sam digne iznad trave
  if (slijece && h < 7) vy = Math.max(vy, -1.4 - h * 0.75); // mekano pred tlom
  let najnize = -Infinity;
  for (const t of [0.35, 0.8, 1.4]) {
    const px = s.x + sx * s.v * t;
    const pz = s.z + sz * s.v * t;
    const g = W.tlo(px, pz);
    // tko drži dolje, želi sletjeti: ravno tlo ispred njega ne diže
    if (!slijece || g > tlo + 3 || W.voda(px, pz)) najnize = Math.max(najnize, (W.voda(px, pz) ? Math.max(g, 0) : g) + AVION.razmak);
    const vrh = W.zapreka(px, pz, s.y - 1);
    if (vrh) najnize = Math.max(najnize, vrh + 2.5);
  }
  if (s.y < najnize) vy = Math.max(vy, Math.min(26, (najnize - s.y) * 2.4));
  if (s.y > STROP - 12) vy = Math.min(vy, (STROP - s.y) * 0.8);
  s.vy = prema(s.vy, vy, dt * 3.2);
  s.y = Math.min(STROP, s.y + s.vy * dt);
  const nx = s.x + sx * s.v * dt;
  const nz = s.z + sz * s.v * dt;
  if (W.zapreka(nx, nz, s.y)) {
    // vrh krošnje ili zid: avion se odbije uvis, nikad ne ostane zaglavljen
    s.y += 16 * dt;
    s.vy = Math.max(s.vy, 7);
    s.v = AVION.najmanje;
    if (s.y > tlo + 45) { s.x = nx; s.z = nz; }
    const prvi = !s.udar || s.uZraku - s.udar > 1.5;
    s.udar = s.uZraku;
    return prvi ? 'odskok' : '';
  }
  s.x = nx;
  s.z = nz;
  s.put += s.v * dt;
  s.najvisa = Math.max(s.najvisa, h);
  const g = W.tlo(s.x, s.z);
  const voda = W.voda(s.x, s.z);
  const dno = voda ? Math.max(0, g) + 0.5 : g;
  if (s.y <= dno) {
    s.y = dno;
    if (slijece && !voda && ravnoZaSlijetanje(W, s.x, s.z)) {
      s.naTlu = true;
      s.vy = 0;
      return 'sletio';
    }
    s.vy = 6;
    return voda ? 'voda' : 'odskok';
  }
  return '';
}

// ------------------------------------------------------------------ zmaj (glider)
export const ZMAJ = { brzina: 15, dolje: 9, propada: 1.42, ponire: 25, okret: 1.4, vitlo: 2.4, vitloGore: 9, zamaha: 3, zamahGore: 7, zamahS: 0.9, uzgon: 6.5, uzgonDo: 125, brze: 0.35, sporije: 0.38, strmije: 0.9 };
/** Brojke zmaja: brz pas klizi brže, spretan jače skreće, izdržljiv sporije propada i ima više zamaha.
 * `zamaha` je u garaži iznimka: ne množi, nego dodaje zamahe. */
export const zmajZa = (p, model = '') => ({
  brzina: ZMAJ.brzina * uz(p.brzina, 0.26) * mnozi('zmaj', model, 'brzina'), okret: ZMAJ.okret * uz(p.okretnost, 0.4) * mnozi('zmaj', model, 'okret'),
  propada: ZMAJ.propada * uz(1 - p.izdrzljivost, 0.4) * mnozi('zmaj', model, 'propada'), zamaha: ZMAJ.zamaha + Math.round(2 * p.izdrzljivost) + (nadjiVozilo('zmaj', model).m.zamaha || 0),
});
export const noviZmaj = (x, z, ry, y, p, vitlo = ZMAJ.vitlo, model = '') => ({ model: cistoVozilo('zmaj', model), x, y, z, ry, v: zmajZa(p, model).brzina, vy: 2, nagib: 0, vitlo, zamaha: zmajZa(p, model).zamaha, zamahT: 0, najvisa: 0, put: 0, t: 0, uzgon: 0, puni: 0 });

/** Jedan korak zmaja (mijenja s). Vraća '' | 'zamah' | 'pun' | 'sletio' | 'voda' | 'zapeo'. Zadnja tri završavaju let. */
export function korakZmaja(s, u, p, W, dt) {
  const Z = zmajZa(p, s.model);
  s.t += dt;
  let sto = '';
  const gas = u.gas || 0;
  const tlo = W.tlo(s.x, s.z);
  const h = s.y - tlo;
  drziURubu(s, W, dt);
  skreni(s, u.ix, Z.okret * okretnost(s.v / Z.brzina), dt);
  if (s.vitlo > 0) {
    s.vitlo -= dt;
    s.vy = prema(s.vy, ZMAJ.vitloGore, dt * 5);
  } else {
    // gas povuče krilo naprijed: brže, ali strmije. Kočnica uspori, a tone jednako.
    const lagano = Z.brzina * (1 + (gas > 0 ? ZMAJ.brze : ZMAJ.sporije) * gas);
    // nos dolje: pas ponire i ubrza, nos gore: zalet pretvori u visinu i uspori
    const cilj = u.iz < 0 ? lagano + (Math.max(ZMAJ.ponire, lagano) - lagano) * -u.iz : lagano * (1 - 0.3 * u.iz);
    const visak = Math.max(0, s.v - Math.max(cilj, Z.brzina * (1 - 0.3 * u.iz))); // kočenje samo ne daje visinu
    s.v = prema(s.v, cilj, dt * (u.iz < 0 || gas > 0 ? 0.8 : 1.25));
    let vy = -Z.propada * (1 + Math.max(0, gas) * ZMAJ.strmije) + (u.iz < 0 ? u.iz * ZMAJ.dolje : visak * 0.85 * u.iz);
    if (u.zamah && s.zamaha > 0 && s.zamahT <= 0) {
      s.zamaha--;
      s.zamahT = ZMAJ.zamahS;
      sto = 'zamah';
    }
    if (s.zamahT > 0) {
      s.zamahT -= dt;
      vy = Math.max(vy, ZMAJ.zamahGore);
    }
    s.uzgon = W.uzgon(s.x, s.z, h);
    vy += s.uzgon;
    // topli zrak odmori šape: zamasi se vrate
    s.puni = s.uzgon > 1 ? s.puni + dt : 0;
    if (s.puni > 1.6 && s.zamaha < Z.zamaha) {
      s.puni = 0;
      s.zamaha++;
      sto ||= 'pun';
    }
    if (h < 5) vy = Math.max(vy, -1.3 - h * 0.8);
    s.vy = prema(s.vy, vy, dt * 3.5);
  }
  if (s.y > STROP - 8) s.vy = Math.min(s.vy, STROP - s.y);
  s.y += s.vy * dt;
  const nx = s.x + Math.sin(s.ry) * s.v * dt;
  const nz = s.z + Math.cos(s.ry) * s.v * dt;
  if (s.vitlo <= 0 && W.zapreka(nx, nz, s.y)) return 'zapeo';
  s.x = nx;
  s.z = nz;
  s.put += s.v * dt;
  s.najvisa = Math.max(s.najvisa, h);
  const g = W.tlo(s.x, s.z);
  if (W.voda(s.x, s.z)) {
    if (s.y <= Math.max(0, g)) return 'voda';
  } else if (s.y <= g) {
    s.y = g;
    if (s.vitlo <= 0) return 'sletio';
  }
  return sto;
}

// ------------------------------------------------------------------ topli zrak (diže zmaja)
// Zrak se diže iznad vatre i toplog kamena: svaki tabor ima svoj stup, pa se od jednog do drugog doleti.
const znam = (id) => ZNAMENITOSTI.find((z) => z.id === id);
export const TERMIKE = [{ x: 0, z: 0 }, ...TABORI, ...['luk', 'hram', 'vjetrenjaca', 'kralj', 'krug', 'siljci'].map(znam)].map((m) => ({ x: m.x, z: m.z, r: 24 }));
export function uzgonNa(x, z, h) {
  if (h > ZMAJ.uzgonDo) return 0;
  for (const t of TERMIKE) {
    const d2 = ((x - t.x) ** 2 + (z - t.z) ** 2) / (t.r * t.r);
    if (d2 < 1) return ZMAJ.uzgon * (1 - d2 * d2) * Math.min(1, (ZMAJ.uzgonDo - h) / 15);
  }
  return 0;
}
export const najbliziTopli = (x, z) => TERMIKE.reduce((a, b) => ((a.x - x) ** 2 + (a.z - z) ** 2 <= (b.x - x) ** 2 + (b.z - z) ** 2 ? a : b));

// ------------------------------------------------------------------ mjesta
export const AERO = AERODROMI[0];
export const PISTA = { z: -6, sirina: 11 }; // os piste prema sredini aerodroma
export const BOJE_AVIONA = [{ id: 0, ime: 'crveni', x: -26, boja: 0xe2483d, pruga: 0xffffff }, { id: 1, ime: 'plavi', x: -13, boja: 0x2f7fd6, pruga: 0xffd23f }, { id: 2, ime: 'žuti', x: 0, boja: 0xf5b92e, pruga: 0x3a3a55 }];
// boje u utrkama, za one kojima ne zapne ništa od gornjih
export const BOJE_UTRKE = [...BOJE_AVIONA, { boja: 0x3f9f4a, pruga: 0xffffff }, { boja: 0x8a55c8, pruga: 0xffd23f }, { boja: 0xf2f2f2, pruga: 0xe2483d }];
export const PARKING_Z = 9; // gdje avioni stoje
// Oba aerodroma imaju isti raspored: pista sjeverno, avioni i hangar južno od nje. `pista` je njezina duljina.
export const SPORT_AERO = { ...PROSTOR.aerodrom };
export const AEROI = [{ ...AERO, natpis: 'LIVADSKI AERODROM', pista: 112 }, { ...SPORT_AERO, natpis: 'SPORTSKI AERODROM', pista: 240 }];
/** Točka na aerodromu u svijetu (lx uz pistu, lz poprijeko). */
export const naAerodromu = (lx, lz, a = AERO) => ({ x: a.x + lx, z: a.z + lz });
/** Start piste: avion je okrenut niz pistu. */
export const startPiste = (i = 0, a = AEROI[0]) => ({ ...naAerodromu(-a.pista / 2 + 6, PISTA.z + (i - 1) * 2, a), ry: Math.PI / 2 });

const premaMeti = (z) => {
  const m = METE_ZMAJA.find((q) => q.id === z.meta);
  return { ...z, ry: Math.atan2(m.x - z.x, m.z - z.z) };
};
// Zmajišta: odakle vitlo povuče zmaja uvis. Svako ima metu na koju se slijeće.
export const ZMAJISTA = [
  { id: 'aero', meta: 'm_aero', name: 'Zmajište na aerodromu', ...naAerodromu(24, 9) },
  { id: 'vid', meta: 'm_vid', name: 'Zmajište na Kamenom brijegu', x: 137, z: -6 },
  { id: 'vrh', meta: 'm_vrh', name: 'Zmajište na Bijelom vrhu', x: 45, z: -645 },
  { id: 'gnijezdo', meta: 'm_gnijezdo', name: 'Zmajište kod Orlova gnijezda', x: 665, z: 65 },
  { id: 'sport', meta: 'm_sport', name: 'Zmajište Sportskog aerodroma', ...naAerodromu(-84, 10, SPORT_AERO) },
].map(premaMeti);
/** Zvjezdice za slijetanje d metara od sredine mete. */
export const zvjezdiceMete = (d) => (d < 2.5 ? 3 : d < 5 ? 2 : d < 9 ? 1 : 0);

// ------------------------------------------------------------------ kolutovi
// Krug od aerodroma preko Velikog jezera i natrag; h = visina sredine koluta iznad tla.
export const KOLUTOVI = [
  { x: 305, z: 306, h: 26 }, { x: 390, z: 368, h: 34 }, { x: 420, z: 460, h: 44 }, { x: 370, z: 550, h: 40 }, { x: 270, z: 600, h: 30 }, { x: 160, z: 590, h: 22 },
  { x: 50, z: 560, h: 34 }, { x: -50, z: 490, h: 46 }, { x: -70, z: 400, h: 38 }, { x: -20, z: 330, h: 30 }, { x: 70, z: 304, h: 20 },
];
export const KOLUT_R = 7.5;
export const VRIJEME_KOLUTOVA = { zlato: 31, srebro: 38, bronca: 60 };
export const medalja = (t) => (t <= VRIJEME_KOLUTOVA.zlato ? 3 : t <= VRIJEME_KOLUTOVA.srebro ? 2 : t <= VRIJEME_KOLUTOVA.bronca ? 1 : 0);
/** Je li avion upravo prošao kolut na (k.x, y, k.z). */
export const krozKolut = (s, k, y, puta = 1) => Math.hypot(s.x - k.x, s.y + 1.2 - y, s.z - k.z) < KOLUT_R * puta + 0.8;

// ------------------------------------------------------------------ napredak
export const CILJEVI_LETA = ['avion', 'kolutovi', 'zmaj', 'meta'];
export function popraviLetenje(s) {
  const o = s && typeof s === 'object' && !Array.isArray(s) ? s : {};
  const zv = {};
  for (const z of ZMAJISTA) if (Number.isInteger(o.zv?.[z.id]) && o.zv[z.id] > 0) zv[z.id] = Math.min(3, o.zv[z.id]);
  return {
    // do 1.74.4 je engleska igra slijetanje na metu upisivala kao „target”
    gotovo: [...new Set((Array.isArray(o.gotovo) ? o.gotovo : []).map((x) => (x === 'target' ? 'meta' : x)))].filter((x) => CILJEVI_LETA.includes(x)),
    najbolje: Number.isFinite(o.najbolje) && o.najbolje > 5 ? o.najbolje : null, zv,
  };
}

// ------------------------------------------------------------------ zona, putovanje, lik, zadatak, postignuća
const krug = (m, r) => [m.x - r, m.z - r, m.x + r, m.z + r];
export const LET_ZONE = [{ id: `dv_${AERO.id}`, kraj: AERO.kraj, name: AERO.name, rect: krug(AERO, 14), color: '#8fc7ff', fact: 'Krilo je odozgo zaobljeno. Zrak zato iznad njega teče brže, pa ga razlika tlaka podigne.' }];
export const LET_FAST_TRAVEL = [{ skupina: 'Velike igračke', id: `dv_${AERO.id}`, region: 'divljina', zone: `dv_${AERO.id}`, name: AERO.name, icon: AERO.icon, ...naAerodromu(-6, 1), ry: 0 },
  { skupina: 'Velike igračke', id: 'dv_sp_aerodrom', region: 'divljina', zone: 'dv_sp_aerodrom', name: SPORT_AERO.name, icon: SPORT_AERO.icon, ...naAerodromu(-6, 1, SPORT_AERO), ry: 0 }];
export const LET_NPCS = [{
  id: 'dv_zora', name: 'Pilotkinja Zora', role: 'uči pse letjeti', kind: 'human', emoji: '🧑‍✈️',
  ...naAerodromu(12, 5), ry: Math.PI, region: 'divljina', quest: 'dv_pilot',
  look: { shirt: 0x7a4a2a, pants: 0x3a4a6a, skin: 0xe0b48c, hair: 0x5a3420, hat: 0x8a5a32 },
  intro: [
    'Vidim da gledaš u nebo! Ja sam Zora i učim pse letjeti. Pravi avioni, pravi zmajevi i cijela Divljina ispod tebe.',
    'Brz pas leti brže, spretan bolje skreće, a izdržljiv dulje ostaje u zraku. Hajde, avion čeka!',
  ],
  idle: ['Avion možeš uzeti kad god želiš. Sletiš gdje je ravno, a kući se vrati sam.', 'Iznad vatre u taborima zrak je topao i diže zmaja. Kruži u njemu!'],
  busy: ['Nebo je veliko, polako. Priđi avionu ili zmaju i pritisni [E].'],
  thanks: ['Od danas si pravi pas pilot! Sklopivi zmaj je tvoj. U skoku s visine pritisni [E] i raširi ga.'],
}];
const M_ = METE_ZMAJA[0];
export const LET_QUESTS = [{
  id: 'dv_pilot', region: 'divljina', title: 'Pas pilot', giver: 'dv_zora',
  text: 'Nauči letjeti avionom i zmajem iznad cijele Divljine.',
  steps: [
    { type: 'flag', title: 'Poleti avionom i popni se na 40 metara', flag: 'dv_let_avion', region: 'divljina', ...naAerodromu(-13, 5),
      how: 'Na aerodromu priđi avionu i pritisni [E]. Drži [Gas]: avion ubrza i sam poleti. Nos dižeš i spuštaš na [Nos], a lijevo i desno skrećeš.' },
    { type: 'flag', title: 'Proleti kroz sve kolutove', flag: 'dv_let_kolutovi', region: 'divljina', ...naAerodromu(-13, 5),
      how: `Poleti avionom i prati zlatni kolut. Ima ih ${KOLUTOVI.length}, a strelica uvijek pokazuje sljedeći. Vrijeme kreće od prvoga.` },
    { type: 'flag', title: 'Poleti zmajem', flag: 'dv_let_zmaj', region: 'divljina', x: ZMAJISTA[0].x, z: ZMAJISTA[0].z - 2,
      how: 'Zmajevi stoje na aerodromu pokraj aviona. Pritisni [E] i vitlo te povuče uvis. Skok ([Skok]) je zamah krilima.' },
    { type: 'flag', title: 'Sleti zmajem na metu', flag: 'dv_let_meta', region: 'divljina', x: M_.x, z: M_.z,
      how: 'Sa zmajišta poleti prema šarenoj meti na livadi. Uspori na [Kocnica], a strmije siđi na [Nos]. Što bliže sredini sletiš, to više zvjezdica.' },
    { type: 'talk', title: 'Javi se pilotkinji Zori', npc: 'dv_zora', how: 'Zora stoji na Livadskom aerodromu, između aviona i zmajeva.' },
  ],
  reward: { bones: 380, xp: 420 },
  done: 'Imaš sklopivog zmaja! Kad skočiš s visine, pritisni [E] i raširi ga.',
}];
export const LET_ACHIEVEMENTS = [
  { id: 'let_prvi', icon: '✈️', name: 'Šape u oblacima', desc: 'Poleti avionom iznad Divljine.' },
  { id: 'let_zlato', icon: '🥇', name: 'As kolutova', desc: 'Osvoji zlato u letu kroz kolutove.' },
  { id: 'let_mete', icon: '🎯', name: 'Pero na dlanu', desc: 'Sleti zmajem na svih pet meta.' },
  { id: 'let_daleko', icon: '🪁', name: 'Od vatre do vatre', desc: 'Preleti zmajem 1000 metara u jednom letu.' },
];
