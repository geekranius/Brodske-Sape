// Napadači u Divljini (osim noćnih sjena): tko su, gdje žive, što otimaju i kako se pas brani.
// Nitko se ne ozljeđuje: napadač samo uzme nešto kostiju ili resursa, a sve što odnese čeka
// psa u skrovištu tog kraja. Čista logika bez Three.js i DOM-a (koriste je napadaci.js i testovi).
//  - OTIMAČI sretnu psa u divljini; svaki ima svoju obranu (pogled, izmicanje, skok, mir, lavež…),
//  - GOSTI danju dođu na parcelu po zalihe, usjeve i jaja.
import { prugaUdaljenost } from './vlak-pruga.js';
import * as TEREN from './divljina-teren.js';
import { PREDJELI, PARCELE, PARCELA, MJESTA, DV_SPAWN, DV_BOUNDS, POTOK, predjelAt, parcelaAt, izvori, uJezeru, distPolyline, osnovnaVisina, rng } from './divljina-teren.js';

// ---------------------------------------------------------------- otimači
// voli = užina kojom se može sprijateljiti; dar = što ostavi kad ga pas nadmudri
export const OTIMACI = {
  lisac: {
    name: 'Lukavi lisac', icon: '🦊', brzina: 5.2, bijeg: 6.4, uzme: 'kosti',
    voli: ['jaje', 'bobice'], dar: { bobice: 2 },
    najava: 'Šulja ti se iza leđa!', obrana: 'Okreni se i gledaj ga u oči 3 sekunde.',
    opis: 'Prikrada se samo kad ga ne gledaš. Čim se okreneš prema njemu, stane kao kip i pravi se da ga nema.',
  },
  svraka: {
    name: 'Kradljiva svraka', icon: '🐦‍⬛', brzina: 8, bijeg: 6.6, leti: true, uzme: 'kosti',
    voli: ['zir', 'sjeme'], dar: { perce: 2 },
    najava: 'Kruži iznad tebe!', obrana: 'Kad se na tlu pojavi krug, bježi iz njega ili zalaj dok se obrušava.',
    opis: 'Obrušava se tri puta na mjesto prema kojem ideš. Promijeni smjer i ostat će praznog kljuna.',
  },
  vepar: {
    name: 'Tvrdoglavi vepar', icon: '🐗', brzina: 4.6, bijeg: 5, uzme: 'resursi', razbaca: true,
    voli: ['zir', 'gljiva', 'bundeva'], dar: { zir: 3 },
    najava: 'Kopa nogom i cilja te!', obrana: 'Kad potrči, skoči u stranu. Namami ga da udari u stablo!',
    opis: 'Trči samo ravno. Lavež ga ne plaši, ali ako promaši i udari u stablo ili stijenu, zavrti mu se u glavi i odustane.',
  },
  gusak: {
    name: 'Ljuti gusak', icon: '🪿', brzina: 5.5, bijeg: 5.8, uzme: 'resursi',
    voli: ['klip', 'travka'], dar: { perce: 2, skoljka: 1 },
    najava: 'Sikće i juri na tebe!', obrana: 'Ne bježi! Okreni se prema njemu i zalaj 3 puta.',
    opis: 'Najhrabriji je kad mu okreneš leđa. Lavež pomaže samo ako si okrenut prema njemu. Možeš mu i pobjeći daleko od obale.',
  },
  blatko: {
    name: 'Blatko', icon: '🫧', brzina: 3.4, bijeg: 5, uzme: 'resursi',
    voli: ['gljiva', 'mahovina'], dar: { glina: 2 },
    najava: 'Izronio je iz blata!', obrana: 'Skači pokraj njega! Tri doskoka ga skroz rasprskaju.',
    opis: 'Ljepljiva gruda blata s velikim očima. Svaki tvoj doskok u blizini ga rasprska i smanji, a on se na kraju samo nasmije i ode u lokvu.',
  },
  vihor: {
    name: 'Vihorko', icon: '🌪️', brzina: 4.6, bijeg: 6, leti: true, uzme: 'resursi', razbaca: true,
    voli: [], dar: { perce: 1, kamencic: 2 },
    najava: 'Vjetar se vrti prema tebi!', obrana: 'Stani mirno i pričekaj da prođe. Ne miči se!',
    opis: 'Mali vihor koji otpuše sve što se miče. Tko stoji mirno kao stablo, tome ništa ne može.',
  },
  grudvas: {
    name: 'Grudvaš', icon: '⛄', brzina: 4, bijeg: 5.4, uzme: 'resursi', razbaca: true,
    voli: ['mrkva'], dar: { kamencic: 3 },
    najava: 'Gađa te grudama!', obrana: 'Potrči ravno prema njemu! Izbliza se odmah prepadne.',
    opis: 'Snježni nestaško koji gađa samo izdaleka. Izmakni se grudi i dotrči do njega, a on će pobjeći od smijeha.',
  },
  pjescanko: {
    name: 'Pješčanko', icon: '🦔', brzina: 6, bijeg: 5.6, uzme: 'resursi',
    voli: ['klip', 'zir'], dar: { pijesak: 2 },
    najava: 'Čuje tvoje korake kroz pijesak!', obrana: 'Šuljaj se ili stani. Kad je tiho 4 sekunde, izgubi te.',
    opis: 'Putuje ispod tla i ništa ne vidi, ali čuje svaki korak. Tko se šulja ili stoji, za njega ne postoji.',
  },
  cikavac: {
    name: 'Šišmiš Cikavac', icon: '🦇', brzina: 4.8, bijeg: 6, leti: true, uzme: 'kosti',
    voli: ['bobice', 'gljiva'], dar: { gljiva: 1, kamencic: 1 },
    najava: 'Lepeće ti oko ušiju!', obrana: 'Zavij! Od zavijanja mu se sve zavrti i odleti.',
    opis: 'Sluša odjeke. Običan lavež ga samo malo zbuni, ali dugo zavijanje mu potpuno pomiješa sliku svijeta.',
  },
};
export const OTIMACI_IDS = Object.keys(OTIMACI);

// tko živi u kojem predjelu; kraj koji ovdje nije naveden dobije ZADANI
export const PO_PREDJELU = {
  dol: ['lisac', 'svraka', 'svraka'],
  suma: ['lisac', 'vepar', 'vepar'],
  brijeg: ['vihor', 'vihor', 'svraka'],
  jezero: ['gusak', 'gusak', 'svraka'],
  mocvara: ['blatko', 'blatko', 'lisac'],
  // novi krajevi velike Divljine
  snijeg: ['grudvas', 'grudvas', 'lisac', 'vihor'],
  prasuma: ['vepar', 'lisac', 'cikavac', 'svraka'],
  kristal: ['cikavac', 'cikavac', 'vihor', 'lisac'],
  kanjon: ['pjescanko', 'vihor', 'svraka'],
  dine: ['pjescanko', 'pjescanko', 'vihor'],
  more: ['gusak', 'svraka'],
  gljive: ['blatko', 'cikavac', 'vepar'],
  cvijet: [], // mirno: ovdje nitko ne otima
  sport: [],
};
export const ZADANI = ['lisac', 'svraka', 'vihor'];
const OPASNOST = { dol: 1, jezero: 1, suma: 2, brijeg: 2, mocvara: 2 };
/** Koliko je kraj opasan: 0 mirno … 3 najopasnije (novi krajevi to pišu u PREDJELI). */
export function opasnostKraja(id) {
  if (PO_PREDJELU[id] && !PO_PREDJELU[id].length) return 0;
  return PREDJELI.find((p) => p.id === id)?.opasnost ?? OPASNOST[id] ?? 2;
}
/** Sekundi šetnje do sljedećeg otimača. */
export function razmakSusreta(opasnost, r = Math.random) {
  return opasnost <= 0 ? Infinity : [0, 105, 80, 60][Math.min(3, opasnost)] * (0.75 + r() * 0.5);
}

// ---------------------------------------------------------------- gosti na parceli (danju)
export const GOSTI = {
  jato: { name: 'Jato svraka', icon: '🐦‍⬛', brzina: 3.4, leti: true, nosi: 4, hrabrost: 1, cilj: 'spremiste',
    po: 'zalihe iz otvorenih sanduka', obrana: 'Zalaj na njih, postavi strašilo ili stavi krov iznad sanduka.' },
  jazavac: { name: 'Gladni jazavac', icon: '🦡', brzina: 2.6, nosi: 1, hrabrost: 2, cilj: 'gredica',
    po: 'usjeve iz gredica', obrana: 'Zalaj dvaput. Zid ili ograda oko gredica ga zaustavi.' },
  kuna: { name: 'Kuna jajarica', icon: '🦦', brzina: 3.4, nosi: 2, hrabrost: 1, penje: true, bojiSvjetla: true, cilj: 'kokosinjac',
    po: 'jaja iz kokošinjca', obrana: 'Zalaj na nju ili stavi baklju kraj kokošinjca. Ograda je ne zaustavlja.' },
};
export const GOSTI_IDS = Object.keys(GOSTI);

/** Koliko gostiju dođe (raste polako s razinom i veličinom doma). */
export function brojGostiju(dijelova, level) {
  return Math.min(4, 1 + Math.floor(level / 8) + Math.floor(dijelova / 150));
}
/** U kojoj sekundi dana (0–660) gosti dolaze taj krug. Isti krug → isto vrijeme. */
export function vrijemeGostiju(krug) {
  return 150 + Math.floor(rng(krug * 131 + 7)() * 330);
}

// ---------------------------------------------------------------- skrovišta
// Svijet je podijeljen na polja od 130 m i svako ima jedno skrovište (ako ima mjesta). Mjesto se
// računa tek kad zatreba i isto je kod svih, pa radi i kad se svijet proširi: izvan parcela,
// vode, izvora i važnih mjesta, na dovoljno ravnom.
export const IMENA_SKROVISTA = {
  dol: 'Lisičja rupa', suma: 'Šuplji panj', brijeg: 'Svračje gnijezdo', jezero: 'Guščja trska', mocvara: 'Blatna jama',
  snijeg: 'Snježna špiljica', prasuma: 'Šuplje korijenje', kristal: 'Pukotina odjeka', kanjon: 'Rupa u stijeni', dine: 'Pješčana rupa', more: 'Guščja trska', gljive: 'Jama pod gljivom',
};
/** Veliki ukras (jela, kristal, gljiva…) preblizu točki; postoji samo u velikoj Divljini. */
function ukrasSmeta(x, z) {
  const { komad, komadNa, komadNaX, UKRASI } = TEREN;
  if (!komad || !komadNa || !UKRASI) return false;
  for (let kz = komadNa(z - 6); kz <= komadNa(z + 6); kz++) {
    for (let kx = komadNaX(x - 6); kx <= komadNaX(x + 6); kx++) {
      for (const u of komad(kx, kz).ukrasi) {
        const r = UKRASI[u.tip]?.r;
        if (r && Math.hypot(u.x - x, u.z - z) < r * u.s + 2.6) return true;
      }
    }
  }
  return false;
}
/** Ima li na (x, z) dovoljno slobodnog mjesta za skrovište. */
export function slobodnoZaSkroviste(x, z) {
  if (prugaUdaljenost(x, z) < 7) return false;
  if (parcelaAt(x, z) || uJezeru(x, z) || distPolyline(POTOK, x, z) < 6 || osnovnaVisina(x, z) < 0.5) return false;
  for (const p of PARCELE) if (Math.abs(p.x - x) < PARCELA.size / 2 + 6 && Math.abs(p.z - z) < PARCELA.size / 2 + 6) return false;
  for (const m of [DV_SPAWN, ...Object.values(MJESTA)]) if (Math.hypot(m.x - x, m.z - z) < 24 && !m.rx) return false;
  // velika Divljina ima svoju provjeru (staze, tabori, ulazi u tamnice) i izvore po komadima
  if (TEREN.slobodnoTlo && Math.max(Math.abs(x), Math.abs(z)) > 200 && !TEREN.slobodnoTlo(x, z, 4)) return false;
  for (const s of TEREN.izvoriOko ? TEREN.izvoriOko(x, z, 8) : izvori()) if (Math.hypot(s.x - x, s.z - z) < s.rad * s.s + 2.6) return false;
  if (ukrasSmeta(x, z)) return false;
  const h = osnovnaVisina(x, z);
  for (let a = 0; a < 8; a++) if (Math.abs(osnovnaVisina(x + Math.cos(a * 0.785) * 2.5, z + Math.sin(a * 0.785) * 2.5) - h) > 1) return false;
  return true;
}
export const POLJE_SKR = 130;
const skrCache = new Map();
/** Skrovište polja (i, j) ili null (kraj bez otimača, sama voda, nema mjesta). */
export function skrovisteU(i, j) {
  const id = `s${i}_${j}`;
  if (skrCache.has(id)) return skrCache.get(id);
  const r = rng((i + 50) * 7193 + (j + 50) * 613 + 9001);
  let out = null;
  for (let k = 0; k < 160 && !out; k++) {
    const x = Math.round((i + 0.1 + r() * 0.8) * POLJE_SKR * 2) / 2;
    const z = Math.round((j + 0.1 + r() * 0.8) * POLJE_SKR * 2) / 2;
    if (x < DV_BOUNDS.minX + 24 || x > DV_BOUNDS.maxX - 24 || z < DV_BOUNDS.minZ + 24 || z > DV_BOUNDS.maxZ - 24) continue;
    const kraj = predjelAt(x, z);
    if (!opasnostKraja(kraj) || !slobodnoZaSkroviste(x, z)) continue;
    out = { id, kraj, name: IMENA_SKROVISTA[kraj] || 'Skrovište lopova', x, z };
  }
  skrCache.set(id, out);
  return out;
}
export function skrovisteId(id) {
  const m = /^s(-?\d+)_(-?\d+)$/.exec(id);
  return m ? skrovisteU(Number(m[1]), Number(m[2])) : null;
}
/** Skrovišta oko točke, najbliže prvo. */
export function skrovistaOko(x, z, d = POLJE_SKR) {
  const out = [];
  const k = Math.ceil(d / POLJE_SKR);
  const i0 = Math.floor(x / POLJE_SKR);
  const j0 = Math.floor(z / POLJE_SKR);
  for (let i = i0 - k; i <= i0 + k; i++) for (let j = j0 - k; j <= j0 + k; j++) {
    const s = skrovisteU(i, j);
    if (s) out.push({ s, d: Math.hypot(s.x - x, s.z - z) });
  }
  return out.sort((a, b) => a.d - b.d).filter((o) => o.d <= d).map((o) => o.s);
}
export function najblizeSkroviste(x, z) {
  return skrovistaOko(x, z, POLJE_SKR)[0] || skrovistaOko(x, z, POLJE_SKR * 3)[0] || null;
}
const STRANE = ['sjeverno', 'sjeveroistočno', 'istočno', 'jugoistočno', 'južno', 'jugozapadno', 'zapadno', 'sjeverozapadno'];
/** Strana svijeta od (ax, az) prema (bx, bz); -z je sjever. */
export function strana(ax, az, bx, bz) {
  const a = Math.atan2(bx - ax, -(bz - az));
  return STRANE[(Math.round(a / (Math.PI / 4)) + 8) % 8];
}

// ---------------------------------------------------------------- stanje u napretku psa
export function popraviNapadace(n) {
  const out = { sreo: {}, obrana: {}, prijatelj: {}, skrov: {} };
  const broj = (v) => Math.max(0, Math.min(99999, Math.floor(Number(v) || 0)));
  if (!n || typeof n !== 'object') return out;
  for (const k of ['sreo', 'obrana', 'prijatelj']) {
    for (const id of [...OTIMACI_IDS, ...GOSTI_IDS]) if (broj(n[k]?.[id])) out[k][id] = broj(n[k][id]);
  }
  for (const [id, s] of Object.entries(n.skrov || {})) {
    if (!/^s-?\d+_-?\d+$/.test(id) || !s || typeof s !== 'object') continue;
    const res = {};
    for (const [r, v] of Object.entries(s.res || {})) if (broj(v)) res[r] = broj(v);
    const kosti = broj(s.kosti);
    if (kosti || Object.keys(res).length) out.skrov[id] = { kosti, res };
  }
  return out;
}
export const UZINA_M = 14; // s koliko metara se može ponuditi užina
export const PRIJATELJ_OD = 3; // toliko podijeljenih užina i više ne otima, nego nosi darove
export const jePrijatelj = (n, tip) => (n?.prijatelj?.[tip] || 0) >= PRIJATELJ_OD;

/** Koji otimač dolazi u ovom kraju. Isti ne dolazi dvaput zaredom ako ima drugih. */
/** nov = vrsta koju pas još nije obranio dolazi prva (dok traje quest „Lopovi s njuškom”). */
export function odaberiOtimaca(predjel, zadnji, r = Math.random, nov = null) {
  const svi = PO_PREDJELU[predjel] || ZADANI;
  if (!svi.length) return null;
  const novi = nov ? svi.filter(nov) : [];
  const l = novi.length ? novi : svi;
  const drugi = l.filter((t) => t !== zadnji);
  const iz = drugi.length ? drugi : l;
  return iz[Math.floor(r() * iz.length)];
}

export const NAJVISE_KOSTI = 20;
export const NAJVISE_RES = 6;
/**
 * Što otimač uzme: najviše 6 % kostiju (do 20) ili najviše 6 komada, nikad više od desetine
 * jedne vrste, da mali pas ne ostane bez grančica za prve šapice. Mijenja `res`; kosti vraća.
 */
export function uzmiPlijen(tip, kosti, res, r = Math.random) {
  const T = OTIMACI[tip];
  const izKostiju = () => Math.min(NAJVISE_KOSTI, Math.ceil(Math.max(0, kosti - 5) * 0.06));
  const izTorbe = () => {
    const uzeto = {};
    const ids = Object.keys(res).filter((k) => res[k] >= 5);
    let n = NAJVISE_RES;
    while (n > 0 && ids.length) {
      const i = Math.floor(r() * ids.length);
      const id = ids[i];
      const smije = Math.max(1, Math.floor((res[id] + (uzeto[id] || 0)) * 0.1));
      if ((uzeto[id] || 0) >= smije) {
        ids.splice(i, 1);
        continue;
      }
      res[id] -= 1;
      uzeto[id] = (uzeto[id] || 0) + 1;
      n--;
    }
    return uzeto;
  };
  const out = { kosti: 0, res: {} };
  if (T?.uzme === 'kosti') {
    out.kosti = izKostiju();
    if (!out.kosti) out.res = izTorbe();
  } else {
    out.res = izTorbe();
    if (!Object.keys(out.res).length) out.kosti = izKostiju();
  }
  return out;
}
export const praznoJe = (p) => !p || (!p.kosti && !Object.keys(p.res || {}).length);

// ---------------------------------------------------------------- susret s otimačem
// korakSusreta pomiče napadača i vraća događaje:
//   ukrao | razbacao | obranjen (nacin) | odustao | utekao | promasaj | cilja | prsk | dar | pojeo | kraj
// ctx = { pas: { x, z, y, ry, brzina, vx, vz, doskok }, slobodno(x, z), skrov: { x, z }, r }
// pas.y je visina iznad tla, doskok je true u kadru u kojem je pas doskočio.
const POGLED_S = 3;
const MIR_S = 2.5;
const VIHOR_R = 2.8;
const TISINA_S = 4;

export function noviSusret(tip, x, z, { prijatelj = false } = {}) {
  return { tip, x, z, y: 0, ry: 0, dom: { x, z }, stanje: prijatelj ? 'dar' : 'prilazi', prijatelj, t: 0, ts: 0, lavez: 0, pogled: 0, promasaji: 0, prsk: 0, mir: 0, nemir: 0, cilj: null, nosi: false, hoda: false, a: 0 };
}
function stanje(s, st) {
  s.stanje = st;
  s.ts = 0;
}
/** Gleda li pas prema točki (kut manji od `kut` radijana). */
export function gledaPrema(pas, x, z, kut = 0.96) {
  const a = Math.atan2(x - pas.x, z - pas.z) - pas.ry;
  return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < kut;
}
// korak prema točki; vraća false kad je zapeo
function idi(s, x, z, v, dt, ctx) {
  const T = OTIMACI[s.tip] || GOSTI[s.tip];
  const dx = x - s.x;
  const dz = z - s.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.05) return true;
  const k = Math.min(d, v * dt);
  const ux = dx / d;
  const uz = dz / d;
  s.ry = Math.atan2(ux, uz);
  s.hoda = true;
  const moze = (nx, nz) => T.leti || ctx.slobodno(nx, nz);
  if (moze(s.x + ux * k, s.z + uz * k)) {
    s.x += ux * k;
    s.z += uz * k;
    return true;
  }
  // obiđi prepreku: drži istu stranu dok ne prođe
  s.strana = s.strana || (Math.sin(s.x * 12.9 + s.z * 78.2) > 0 ? 1 : -1);
  for (const kut of [0.8, 1.4, 2, -0.8, -1.4, -2]) {
    const a = Math.atan2(ux, uz) + kut * s.strana;
    const nx = s.x + Math.sin(a) * k;
    const nz = s.z + Math.cos(a) * k;
    if (moze(nx, nz)) {
      s.x = nx;
      s.z = nz;
      s.ry = a;
      return true;
    }
  }
  return false;
}

function obranjen(s, nacin, ev) {
  stanje(s, 'odlazi');
  ev.push({ e: 'obranjen', nacin });
}
function otmi(s, ev) {
  if (OTIMACI[s.tip].razbaca) {
    ev.push({ e: 'razbacao' });
    stanje(s, 'odlazi');
  } else {
    // napadaci.js upiše plijen; prazna torba = nema što nositi
    s.nosi = true;
    ev.push({ e: 'ukrao' });
    stanje(s, 'bjezi');
  }
}

export function korakSusreta(s, dt, ctx) {
  const ev = [];
  const T = OTIMACI[s.tip];
  const { pas } = ctx;
  s.t += dt;
  s.ts += dt;
  s.hoda = false;
  const d = Math.hypot(pas.x - s.x, pas.z - s.z);
  switch (s.stanje) {
    case 'bjezi': {
      idi(s, ctx.skrov.x, ctx.skrov.z, T.bijeg, dt, ctx);
      s.y = T.leti ? Math.min(2.4, s.y + dt * 2) : 0;
      if (Math.hypot(ctx.skrov.x - s.x, ctx.skrov.z - s.z) < 1.5 || s.ts > 18 || (d > 45 && s.ts > 3)) {
        ev.push({ e: 'utekao' }, { e: 'kraj' });
      }
      return ev;
    }
    case 'odlazi': {
      if (s.ts > 0.7) idi(s, s.x + (s.x - pas.x) / (d || 1) * 5 + 0.01, s.z + (s.z - pas.z) / (d || 1) * 5, T.bijeg, dt, ctx);
      if (T.leti) s.y = Math.min(7, s.y + dt * 3);
      if (s.ts > 4.5 || d > 32) ev.push({ e: 'kraj' });
      return ev;
    }
    case 'jede':
      s.y = Math.max(0, s.y - dt * 6);
      if (s.ts > 2.5) {
        ev.push({ e: 'pojeo' });
        stanje(s, 'odlazi');
      }
      return ev;
    case 'dar':
      s.y = T.leti ? 1.4 : 0;
      if (d > 2.2) idi(s, pas.x, pas.z, Math.min(5, T.brzina), dt, ctx);
      else {
        ev.push({ e: 'dar' });
        stanje(s, 'odlazi');
      }
      if (s.t > 25) ev.push({ e: 'kraj' });
      return ev;
    default:
  }
  // pobjegao mu je: svaki otimač se umori
  if (d > 38 && s.t > 2) {
    obranjen(s, 'bijeg', ev);
    return ev;
  }
  if (s.t > 50) {
    ev.push({ e: 'odustao' });
    stanje(s, 'odlazi');
    return ev;
  }
  if (s.stanje === 'plasi') {
    // kratko ustukne od laveža ili pljuska
    if (d < 6) idi(s, s.x + (s.x - pas.x), s.z + (s.z - pas.z), 3, dt, ctx);
    if (s.ts > 1.1) stanje(s, 'prilazi');
    return ev;
  }
  KORACI[s.tip](s, dt, ctx, d, ev, T);
  return ev;
}

const KORACI = {
  lisac(s, dt, ctx, d, ev, T) {
    const gleda = d < 18 && gledaPrema(ctx.pas, s.x, s.z);
    s.gledan = gleda;
    if (gleda) {
      s.ry = Math.atan2(ctx.pas.x - s.x, ctx.pas.z - s.z);
      s.pogled += dt;
      if (s.pogled >= POGLED_S) obranjen(s, 'pogled', ev);
      return;
    }
    s.pogled = Math.max(0, s.pogled - dt * 0.5);
    idi(s, ctx.pas.x, ctx.pas.z, d > 14 ? T.brzina : 3.8, dt, ctx);
    if (d < 1.3) otmi(s, ev);
  },
  svraka(s, dt, ctx, d, ev) {
    const { pas } = ctx;
    if (s.stanje === 'prilazi') {
      // kruži iznad psa
      s.a += dt * 1.5;
      const cx = pas.x + Math.cos(s.a) * 5;
      const cz = pas.z + Math.sin(s.a) * 5;
      s.y += (5 - s.y) * Math.min(1, dt * 2);
      idi(s, cx, cz, 11, dt, ctx);
      if (d < 8 && s.ts > 2.4) {
        // cilja mjesto prema kojem pas ide
        const v = Math.hypot(pas.vx || 0, pas.vz || 0) || 1;
        const naprijed = Math.min(7, v * 1.3);
        s.cilj = { x: pas.x + ((pas.vx || 0) / v) * naprijed, z: pas.z + ((pas.vz || 0) / v) * naprijed };
        s.od = { x: s.x, z: s.z, y: s.y };
        stanje(s, 'cilja');
        ev.push({ e: 'cilja' });
      }
      return;
    }
    const UKUPNO = 1.4;
    s.hoda = true;
    if (s.stanje === 'cilja') {
      s.ry = Math.atan2(s.cilj.x - s.x, s.cilj.z - s.z);
      if (s.ts < 0.9) return;
      const k = Math.min(1, (s.ts - 0.9) / (UKUPNO - 0.9));
      s.x = s.od.x + (s.cilj.x - s.od.x) * k;
      s.z = s.od.z + (s.cilj.z - s.od.z) * k;
      s.y = s.od.y * (1 - k) + 0.3 * k;
      if (k < 1) return;
      if (Math.hypot(pas.x - s.cilj.x, pas.z - s.cilj.z) < 1.5) {
        otmi(s, ev);
        return;
      }
      s.promasaji += 1;
      if (s.promasaji >= 3) obranjen(s, 'izmicanje', ev);
      else {
        ev.push({ e: 'promasaj', n: s.promasaji });
        stanje(s, 'prilazi');
      }
    }
  },
  vepar(s, dt, ctx, d, ev, T) {
    const { pas } = ctx;
    if (s.stanje === 'prilazi') {
      if (d > 11) idi(s, pas.x, pas.z, T.brzina, dt, ctx);
      else if (s.ts > 0.6) {
        stanje(s, 'cilja');
        ev.push({ e: 'cilja' });
      }
      return;
    }
    if (s.stanje === 'cilja') {
      // prati psa, a zadnjih 0,4 s smjer je zaključan (tada se pas makne)
      if (s.ts < 1) s.ry = Math.atan2(pas.x - s.x, pas.z - s.z);
      if (s.ts > 1.4) {
        stanje(s, 'juris');
        s.put = 0;
      }
      return;
    }
    if (s.stanje === 'juris') {
      const k = 11.5 * dt;
      const n = Math.max(1, Math.ceil(k / 0.3));
      s.hoda = true;
      for (let i = 0; i < n; i++) {
        const nx = s.x + Math.sin(s.ry) * (k / n);
        const nz = s.z + Math.cos(s.ry) * (k / n);
        if (!ctx.slobodno(nx, nz)) {
          stanje(s, 'vrti');
          ev.push({ e: 'udar' });
          return;
        }
        s.x = nx;
        s.z = nz;
        s.put += k / n;
        if (Math.hypot(pas.x - s.x, pas.z - s.z) < 1.15 && (pas.y || 0) < 0.6) {
          otmi(s, ev);
          return;
        }
      }
      if (s.put > 19) {
        s.promasaji += 1;
        if (s.promasaji >= 3) obranjen(s, 'izmicanje', ev);
        else {
          ev.push({ e: 'promasaj', n: s.promasaji });
          stanje(s, 'prilazi');
        }
      }
      return;
    }
    if (s.stanje === 'vrti' && s.ts > 3) obranjen(s, 'stablo', ev);
  },
  gusak(s, dt, ctx, d, ev, T) {
    if (Math.hypot(s.x - s.dom.x, s.z - s.dom.z) > 34) {
      obranjen(s, 'bijeg', ev);
      return;
    }
    // dok ga pas gleda, malo je oprezniji
    idi(s, ctx.pas.x, ctx.pas.z, gledaPrema(ctx.pas, s.x, s.z, 1.2) ? T.brzina * 0.55 : T.brzina, dt, ctx);
    if (d < 1.2) otmi(s, ev);
  },
  blatko(s, dt, ctx, d, ev, T) {
    if (ctx.pas.doskok && d < 4.6) {
      s.prsk += 1;
      if (s.prsk >= 3) obranjen(s, 'skok', ev);
      else {
        ev.push({ e: 'prsk', n: s.prsk });
        stanje(s, 'plasi');
      }
      return;
    }
    idi(s, ctx.pas.x, ctx.pas.z, T.brzina, dt, ctx);
    if (d < 1.3 && (ctx.pas.y || 0) < 0.35) otmi(s, ev);
  },
  vihor(s, dt, ctx, d, ev, T) {
    if (d > 0.6) idi(s, ctx.pas.x, ctx.pas.z, d < VIHOR_R ? 1.2 : T.brzina, dt, ctx);
    if (d > VIHOR_R) return;
    if ((ctx.pas.brzina || 0) > 0.8 || (ctx.pas.y || 0) > 0.3) {
      s.nemir += dt;
      s.mir = Math.max(0, s.mir - dt);
    } else s.mir += dt;
    if (s.nemir > 0.7) otmi(s, ev);
    else if (s.mir >= MIR_S) obranjen(s, 'mir', ev);
  },
  grudvas(s, dt, ctx, d, ev, T) {
    const { pas } = ctx;
    if (d < 2.6) {
      s.grudva = null;
      obranjen(s, 'hrabrost', ev);
      return;
    }
    const G = s.grudva;
    if (G) {
      G.t += dt / 1.1;
      G.x = s.x + (G.cx - s.x) * G.t;
      G.z = s.z + (G.cz - s.z) * G.t;
      G.y = 1 + Math.sin(Math.min(1, G.t) * Math.PI) * 2.6 - G.t * 0.8;
      if (G.t >= 1) {
        s.grudva = null;
        ev.push({ e: 'pala', x: G.cx, z: G.cz });
        if (Math.hypot(pas.x - G.cx, pas.z - G.cz) < 1.2 && (pas.y || 0) < 1) {
          otmi(s, ev);
          return;
        }
      }
    }
    if (d > 13) idi(s, pas.x, pas.z, T.brzina, dt, ctx);
    else {
      s.ry = Math.atan2(pas.x - s.x, pas.z - s.z);
      if (!s.grudva && s.ts > 2.4) {
        s.ts = 0;
        // gađa mjesto na kojem pas stoji: tko se kreće, izmakne se
        s.grudva = { t: 0, x: s.x, z: s.z, y: 1, cx: pas.x, cz: pas.z };
        ev.push({ e: 'cilja' });
      }
    }
  },
  pjescanko(s, dt, ctx, d, ev, T) {
    const { pas } = ctx;
    // skok i hod se čuju, šuljanje i stajanje ne
    if ((pas.brzina || 0) > 2.6 || pas.doskok) {
      s.mir = Math.max(0, s.mir - dt * 2);
      s.cilj = { x: pas.x, z: pas.z };
      idi(s, pas.x, pas.z, T.brzina, dt, ctx);
    } else {
      if (d > 13) {
        // još je daleko: polako dolazi za zadnjim zvukom, pa tek onda osluškuje
        idi(s, pas.x, pas.z, 3.4, dt, ctx);
        return;
      }
      s.mir += dt;
      if (s.mir >= TISINA_S) {
        obranjen(s, 'tisina', ev);
        return;
      }
      // luta oko mjesta gdje je zadnji put čuo korake, ali se psa ne dotakne
      s.a += dt * 1.4;
      const c = s.cilj || s.dom;
      idi(s, c.x + Math.cos(s.a) * 3.4, c.z + Math.sin(s.a) * 3.4, 2.4, dt, ctx);
      return;
    }
    if (d < 1.1 && (pas.y || 0) < 0.4) otmi(s, ev);
  },
  cikavac(s, dt, ctx, d, ev, T) {
    const { pas } = ctx;
    s.y += ((d < 3 ? 1 : 2.6) + Math.sin(s.t * 5) * 0.3 - s.y) * Math.min(1, dt * 3);
    if (pas.zavija && d < 20) {
      obranjen(s, 'zavijanje', ev);
      return;
    }
    // leti vijugavo; prije nego otme, tri sekunde lepeće oko psa
    s.a += dt * 3;
    idi(s, pas.x + Math.cos(s.a) * 1.6, pas.z + Math.sin(s.a) * 1.6, T.brzina, dt, ctx);
    s.nemir = d > 2.6 ? Math.max(0, s.nemir - dt * 0.5) : s.nemir + dt;
    if (s.nemir > 3) otmi(s, ev);
  },
};

/** Napreduje li pas s obranom (0–1), za traku iznad napadača. */
export function napredakObrane(s) {
  switch (s.tip) {
    case 'lisac': return Math.min(1, Math.max(s.pogled / POGLED_S, s.lavez / 3));
    case 'svraka': return Math.min(1, Math.max(s.promasaji, s.lavez) / 3);
    case 'vepar': return s.stanje === 'vrti' ? 1 : s.promasaji / 3;
    case 'gusak': return s.lavez / 3;
    case 'blatko': return s.prsk / 3;
    case 'vihor': return Math.min(1, s.mir / MIR_S);
    case 'pjescanko': return Math.min(1, s.mir / TISINA_S);
    case 'cikavac': return s.lavez / 5;
    default: return 0;
  }
}

/**
 * Pas je zalajao dovoljno blizu. snaga = 1 (običan lavež) ili 3 (Gromki lavež).
 * Vraća: 'vratio' | 'obranjen' | 'ustuknuo' | 'okreni' | 'nista'.
 */
export function lavezNa(s, pas, snaga = 1) {
  if (s.stanje === 'odlazi' || s.stanje === 'jede' || s.stanje === 'dar') return 'nista';
  if (s.stanje === 'bjezi') {
    s.nosi = false;
    stanje(s, 'odlazi');
    return 'vratio';
  }
  if (['vepar', 'vihor', 'grudvas', 'pjescanko'].includes(s.tip)) return 'nista';
  if (s.tip === 'cikavac') s.nemir = 0;
  if (s.tip === 'gusak' && pas && !gledaPrema(pas, s.x, s.z, 1.3)) return 'okreni';
  s.lavez += s.tip === 'svraka' && s.stanje === 'cilja' ? 3 : snaga;
  if (s.tip !== 'blatko' && s.lavez >= (s.tip === 'cikavac' ? 5 : 3)) {
    stanje(s, 'odlazi');
    return 'obranjen';
  }
  if (s.tip !== 'svraka') stanje(s, 'plasi');
  return 'ustuknuo';
}
export function ponudiUzinu(s) {
  if (['odlazi', 'jede', 'dar', 'bjezi', 'juris'].includes(s.stanje)) return false;
  stanje(s, 'jede');
  return true;
}

// ---------------------------------------------------------------- gost na parceli
// ctx = { cilj(s) → { x, z, key } | null, dom: { x, z }, svjetla, odbija, slobodno(x, z) }
export function noviGost(tip, x, z) {
  return { tip, x, z, y: 0, ry: 0, stanje: 'ide', t: 0, ts: 0, lavez: 0, plasi: 0, kruzi: 0, zapeo: 0, nosi: false, hoda: false, cilj: null };
}
export function korakGosta(s, dt, ctx) {
  const ev = [];
  const T = GOSTI[s.tip];
  s.t += dt;
  s.ts += dt;
  s.plasi = Math.max(0, s.plasi - dt);
  s.hoda = false;
  const odDoma = Math.hypot(s.x - ctx.dom.x, s.z - ctx.dom.z);
  if (T.leti) s.y += ((s.stanje === 'jede' ? 0.6 : 3.2) - s.y) * Math.min(1, dt * 2.5);
  if (s.stanje === 'bjezi' || s.plasi > 0) {
    const a = Math.atan2(s.x - ctx.dom.x, s.z - ctx.dom.z);
    // s parcele bježi i kroz prolaz kojim je došao, da nikad ne ostane zatvoren
    const v = T.brzina * (s.stanje === 'bjezi' ? 1.5 : 1.2);
    if (!idi(s, s.x + Math.sin(a) * 6, s.z + Math.cos(a) * 6, v, dt, ctx) && s.stanje === 'bjezi' && s.ts > 4) {
      s.x += Math.sin(a) * v * dt;
      s.z += Math.cos(a) * v * dt;
    }
    if (s.stanje === 'bjezi' && (odDoma > 40 || s.ts > 25)) ev.push({ e: s.nosi ? 'utekao' : 'otisao' }, { e: 'kraj' });
    return ev;
  }
  if (s.stanje === 'jede') {
    if (s.ts > 2.2) {
      s.nosi = true;
      ev.push({ e: 'ukrao', cilj: s.cilj });
      stanje(s, 'bjezi');
    }
    return ev;
  }
  s.cilj = ctx.cilj(s);
  if (!s.cilj || s.t > 75) {
    stanje(s, 'bjezi');
    return ev;
  }
  let tx = s.cilj.x;
  let tz = s.cilj.z;
  const d = Math.hypot(tx - s.x, tz - s.z);
  // strašila tjeraju sve, svjetlo samo kunu
  for (const o of [...ctx.odbija, ...(T.bojiSvjetla ? ctx.svjetla : [])]) {
    const ox = s.x - o.x;
    const oz = s.z - o.z;
    const od = Math.hypot(ox, oz) || 1;
    if (od > o.r + 0.8) continue;
    s.kruzi += dt;
    if (Math.hypot(tx - o.x, tz - o.z) < o.r + 1 && s.kruzi > 3) {
      // cilj je pod zaštitom: odustaje
      ev.push({ e: 'zasticeno' });
      stanje(s, 'bjezi');
      return ev;
    }
    const sgn = ox * (tz - s.z) - oz * (tx - s.x) >= 0 ? 1 : -1;
    tx = s.x + (-oz / od) * -sgn * 3 + (ox / od) * 3;
    tz = s.z + (ox / od) * -sgn * 3 + (oz / od) * 3;
    break;
  }
  if (s.kruzi > 12) {
    ev.push({ e: 'zasticeno' });
    stanje(s, 'bjezi');
    return ev;
  }
  if (d < 1.4) {
    stanje(s, 'jede');
    ev.push({ e: 'poceo' });
    return ev;
  }
  const prije = d;
  const prolaz = T.penje ? { ...ctx, slobodno: () => true } : ctx;
  const spor = T.penje && !ctx.slobodno(s.x, s.z) ? 0.5 : 1;
  s.penje = spor < 1;
  idi(s, tx, tz, T.brzina * spor, dt, prolaz);
  // ne približava se: traži put, pa odustane
  s.zapeo = Math.hypot(s.cilj.x - s.x, s.cilj.z - s.z) < (s.najblize ?? prije) - 0.05 ? 0 : s.zapeo + dt;
  s.najblize = Math.min(s.najblize ?? prije, Math.hypot(s.cilj.x - s.x, s.cilj.z - s.z));
  if (s.zapeo > 14) {
    ev.push({ e: 'zasticeno' });
    stanje(s, 'bjezi');
  }
  return ev;
}
export function lavezNaGosta(s, snaga = 1) {
  const nosio = s.nosi;
  if (s.stanje === 'bjezi' && !nosio) return 'nista';
  s.lavez += snaga;
  if (nosio || s.lavez >= GOSTI[s.tip].hrabrost) {
    s.nosi = false;
    if (s.stanje !== 'bjezi') stanje(s, 'bjezi');
    return nosio ? 'vratio' : 'obranjen';
  }
  s.plasi = 1.5;
  if (s.stanje === 'jede') stanje(s, 'ide');
  return 'ustuknuo';
}

// ---------------------------------------------------------------- quest i postignuća
export const NAP_QUESTS = [
  {
    id: 'dv_lopovi', region: 'divljina', title: 'Lopovi s njuškom', giver: 'dv_tin',
    require: { quest: 'dv_sape' },
    text: 'Divljinom se šuljaju lisac, svraka, vepar i društvo. Nauči kako se od koga braniš, bez ijedne ogrebotine.',
    intro: [
      'Jesi li {vidio|vidjela} onog lisca? Ukrao mi je pola doručka! Nije zao, samo je gladan i jako brz.',
      'Svaki lopov u Divljini ima svoju slabost. Kad se pojavi, na vrhu ekrana piše što učiniti. A što ti odnese, čeka te u njegovom skrovištu.',
    ],
    steps: [
      { type: 'flag', title: 'Obrani se od jednog otimača', flag: 'dv_obrana1', region: 'divljina', x: 6, z: 44,
        how: 'Šeći dalje od Vatrišta i parcela. Kad ti otimač priđe, na vrhu ekrana piše kako se od njega brani. Možeš i pobjeći trkom.' },
      { type: 'flag', title: 'Nadmudri tri različita otimača', flag: 'dv_obrana3', region: 'divljina', x: 0, z: -84,
        how: 'Svaki kraj ima svoje otimače: lisac i vepar su u šumi, gusak na jezeru, Blatko u močvari, a Vihorko na brijegu. Popis je u 🎒 na traci → Lopovi.' },
      { type: 'flag', title: 'Podijeli užinu s jednim otimačem', flag: 'dv_uzina', region: 'divljina', x: 0, z: 44,
        how: 'Kad je otimač blizu, a ti imaš hranu koju voli (lisac bobice, svraka i vepar žir, gusak travku), pritisni [E] i podijeli je s njim.' },
      { type: 'talk', title: 'Ispričaj Tinu što si {naučio|naučila}', npc: 'dv_tin', how: 'Tin je na Vatrištu tragača. Priđi mu i pritisni [E].' },
    ],
    reward: { bones: 150, xp: 170 },
    done: 'Lopovi te sad pozdravljaju izdaleka. Neki čak nose i darove.',
  },
];
export const NAP_ACHIEVEMENTS = [
  { id: 'dv_svi_lopovi', icon: '🦊', name: 'Nitko me ne pokrade', desc: 'Obrani se od šest različitih otimača u Divljini.' },
  { id: 'dv_prijatelj', icon: '🤝', name: 'Od lopova do prijatelja', desc: 'Podijeli tri užine s istim otimačem.' },
];
