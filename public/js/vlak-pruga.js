// Pruga kao mreža dionica: iz podataka u vlak-trasa.js slaže glatke krivulje, skretnice, odmorišta
// i postaje. Čista matematika bez Three.js, pa je dijele teren, svijet, vožnja, server i testovi.
//
// Dionica (segment) ide od svog početka (kraj 0) do kraja (kraj 1). Vlakić je uvijek na nizu
// dionica [broj, smjer], smjer 1 = od početka prema kraju, -1 = obrnuto.
import { CVOROVI, KOLOSIJECI, POSTAJE } from './vlak-trasa.js';
import { KRAJ } from './divljina-krajevi.js';

export const ODMORISTE = { razmak: 7, ravno: 24, duljina: 46 }; // sporedni kolosijek uz postaju
const DOL = 'Livadski dol';
const KORAK = 1; // razmak točaka na dionici (m)

// ---------------------------------------------------------------- krivulje
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function gusto(tocke) {
  const out = [];
  const P = (i) => tocke[Math.max(0, Math.min(tocke.length - 1, i))];
  for (let i = 0; i < tocke.length - 1; i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    const n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.5));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t), cr(a[2], b[2], c[2], d[2], t), b[3] || c[3] ? 1 : 0]);
    }
  }
  out.push(tocke[tocke.length - 1]);
  return out;
}
/** Točke na jednakom razmaku: x, y, z, most (četiri broja po točki). */
function jednako(lista) {
  const duz = [0];
  for (let i = 1; i < lista.length; i++) duz.push(duz[i - 1] + Math.hypot(lista[i][0] - lista[i - 1][0], lista[i][1] - lista[i - 1][1]));
  const L = duz[duz.length - 1];
  const n = Math.max(2, Math.round(L / KORAK));
  const t = new Float32Array((n + 1) * 4);
  let j = 0;
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * L;
    while (j < lista.length - 2 && duz[j + 1] < s) j++;
    const u = Math.min(1, Math.max(0, (s - duz[j]) / (duz[j + 1] - duz[j] || 1)));
    const [a, b] = [lista[j], lista[j + 1]];
    t.set([a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u, a[1] + (b[1] - a[1]) * u, u < 0.5 ? a[3] : b[3]], i * 4);
  }
  return { t, n, L };
}

export const DIONICE = [];
function dodaj(vrsta, lista, o = {}) {
  const d = { i: DIONICE.length, vrsta, ...jednako(lista), dalje: [[], []], ...o };
  DIONICE.push(d);
  return d;
}

/** Točka na dionici d, s metara od početka: puni out { x, y, z, sx, sz, nagib } (s = smjer prema kraju). */
export function tockaNa(d, s, out = {}) {
  const D = typeof d === 'number' ? DIONICE[d] : d;
  const f = Math.max(0, Math.min(D.n, (s / D.L) * D.n));
  const i = Math.min(D.n - 1, Math.floor(f));
  const u = f - i;
  const a = i * 4;
  const { t } = D;
  out.x = t[a] + (t[a + 4] - t[a]) * u;
  out.y = t[a + 1] + (t[a + 5] - t[a + 1]) * u;
  out.z = t[a + 2] + (t[a + 6] - t[a + 2]) * u;
  const dx = t[a + 4] - t[a];
  const dz = t[a + 6] - t[a + 2];
  const L = Math.hypot(dx, dz) || 1;
  out.sx = dx / L;
  out.sz = dz / L;
  out.nagib = (t[a + 5] - t[a + 1]) / L;
  out.most = t[a + 3] > 0;
  return out;
}

// ---------------------------------------------------------------- slaganje mreže
export const POSTAJA = {};
const krakovi = {}; // čvor → [{ d, kraj }]: koji kraj koje dionice ulazi u skretnicu
const spoji = (a, ka, b, kb, o = {}) => {
  a.dalje[ka].push({ d: b.i, smjer: kb ? -1 : 1, ...o });
  b.dalje[kb].push({ d: a.i, smjer: ka ? -1 : 1, ...o });
};
export const ZONE = []; // skretnice i ulazi s odmorišta: u svakoj smije biti samo jedan vlakić
export const RUBOVI = []; // cijeli kolosijek između dviju skretnica: { a, b, d: [dionice] }

KOLOSIJECI.forEach((k, ri) => {
  const cijeli = jednako(gusto(k.t.map(([x, z, y, m]) => [x / 10, z / 10, y / 10, m])));
  const tocka = {};
  const na = (s) => tockaNa({ ...cijeli }, s, tocka);
  // rezovi: tamo gdje se odmorište spaja na prugu
  const postaje = POSTAJE.filter((p) => p.rub === ri).map((p) => {
    const od = p.smjer > 0 ? p.s : p.s + ODMORISTE.duljina + 2;
    return { ...p, od, spoj: od + p.smjer * ODMORISTE.duljina };
  });
  const rezovi = [0, ...postaje.map((p) => p.spoj).sort((a, b) => a - b), cijeli.L];
  const dijelovi = [];
  for (let i = 0; i < rezovi.length - 1; i++) {
    const lista = [];
    const n = Math.ceil((rezovi[i + 1] - rezovi[i]) / 0.5);
    for (let j = 0; j <= n; j++) {
      const p = na(rezovi[i] + ((rezovi[i + 1] - rezovi[i]) * j) / n);
      lista.push([p.x, p.z, p.y, p.most ? 1 : 0]);
    }
    dijelovi.push(dodaj('pruga', lista, { rub: ri, od: rezovi[i] }));
    if (i) spoji(dijelovi[i - 1], 1, dijelovi[i], 0);
  }
  RUBOVI.push({ a: k.a, b: k.b, d: dijelovi.map((d) => d.i), L: cijeli.L });
  (krakovi[k.a] ||= []).push({ d: dijelovi[0], kraj: 0 });
  (krakovi[k.b] ||= []).push({ d: dijelovi[dijelovi.length - 1], kraj: 1 });
  for (const p of postaje) {
    // odmorište: ravni dio uz peron pa blagi zavoj na prugu
    const { razmak, ravno, duljina } = ODMORISTE;
    const lista = [];
    for (let s = 0; s <= duljina; s += 0.5) {
      const q = na(p.od + p.smjer * s);
      const u = Math.max(0, Math.min(1, (s - ravno) / (duljina - ravno)));
      const o = razmak * (1 - u * u * u * (u * (6 * u - 15) + 10)) * p.strana;
      lista.push([q.x - q.sz * o, q.z + q.sx * o, q.y, q.most ? 1 : 0]);
    }
    const o = dodaj('odmoriste', lista, { postaja: p.id, rub: ri });
    const i = rezovi.indexOf(p.spoj);
    // na prugu se izlazi u smjeru vožnje; s pruge se na odmorište ne skreće
    const cilj = p.smjer > 0 ? dijelovi[i] : dijelovi[i - 1];
    const prije = p.smjer > 0 ? dijelovi[i - 1] : dijelovi[i];
    o.dalje[1].push({ d: cilj.i, smjer: p.smjer });
    const sSred = p.od + (p.smjer * ravno) / 2 - prije.od; // sredina perona na glavnom kolosijeku
    // peron stoji između glavnog i sporednog kolosijeka
    const m = na(p.od + (p.smjer * ravno) / 2);
    const pol = (razmak / 2) * p.strana;
    const mjestoPerona = { x: m.x - m.sz * pol, y: m.y, z: m.z + m.sx * pol, sx: m.sx * p.smjer, sz: m.sz * p.smjer };
    POSTAJA[p.id] = { ...p, odmoriste: o.i, d: prije.i, sPeron: sSred, rub: ri, mjestoPerona };
    const rubni = (D, naKraju, L) => (naKraju ? [D.i, D.L - L, D.L] : [D.i, 0, L]);
    ZONE.push({ id: `s_${p.id}`, dijelovi: [[o.i, ravno, o.L], rubni(prije, p.smjer > 0, 20), rubni(cilj, p.smjer < 0, 3)] });
  }
});

// skretnice: iz svakog kraka u svaki drugi vodi vlastiti zavoj
const skret = (ux, uz, ix, iz) => Math.atan2(ux * iz - uz * ix, ux * ix + uz * iz); // + = desno (z ide prema jugu)
/** Strana svakog izlaza kako je vidi strojovođa: L lijevo, R ravno, D desno. Uvijek različite. */
function odrediStrane(l) {
  const po = [...l].sort((a, b) => a.kut - b.kut);
  if (po.length === 3) po.forEach((o, i) => (o.strana = 'LRD'[i]));
  else {
    for (const o of po) o.strana = Math.abs(o.kut) < 0.6 ? 'R' : o.kut > 0 ? 'D' : 'L';
    if (po[0].strana === po[1].strana) {
      const ravnije = Math.abs(po[0].kut) < Math.abs(po[1].kut) ? po[0] : po[1];
      const drugi = ravnije === po[0] ? po[1] : po[0];
      ravnije.strana = 'R';
      drugi.strana = drugi.kut > ravnije.kut ? 'D' : 'L';
    }
  }
}
for (const [id, C] of Object.entries(CVOROVI)) {
  const kr = krakovi[id].map((k) => {
    const p = tockaNa(k.d, k.kraj ? k.d.L : 0);
    const z = k.kraj ? -1 : 1;
    return { ...k, x: p.x, y: p.y, z: p.z, vx: p.sx * z, vz: p.sz * z }; // v = smjer od skretnice van
  });
  const zona = { id, cvor: id, dijelovi: [] };
  for (let i = 0; i < kr.length; i++) for (let j = i + 1; j < kr.length; j++) {
    const a = kr[i];
    const b = kr[j];
    const h = Math.hypot(b.x - a.x, b.z - a.z) * 0.39;
    const lista = [];
    for (let k = 0; k <= 60; k++) {
      const t = k / 60;
      const w = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      lista.push([
        w[0] * a.x + w[1] * (a.x - a.vx * h) + w[2] * (b.x - b.vx * h) + w[3] * b.x,
        w[0] * a.z + w[1] * (a.z - a.vz * h) + w[2] * (b.z - b.vz * h) + w[3] * b.z,
        a.y + (b.y - a.y) * t, 0,
      ]);
    }
    const most = id === 'S2' ? 1 : 0; // skretnica na jezeru stoji na stupovima
    for (const l of lista) l[3] = most;
    const s = dodaj('skretnica', lista, { cvor: id });
    spoji(a.d, a.kraj, s, 0);
    spoji(s, 1, b.d, b.kraj);
    Object.assign(a.d.dalje[a.kraj].at(-1), { kut: skret(-a.vx, -a.vz, b.vx, b.vz), kamo: [b.d.rub, b.kraj ? 0 : 1] });
    Object.assign(b.d.dalje[b.kraj].at(-1), { kut: skret(-b.vx, -b.vz, a.vx, a.vz), kamo: [a.d.rub, a.kraj ? 0 : 1] });
    zona.dijelovi.push([s.i, 0, s.L]);
  }
  for (const k of kr) odrediStrane(k.d.dalje[k.kraj]);
  for (const k of kr) zona.dijelovi.push(k.kraj ? [k.d.i, k.d.L - 4.5, k.d.L] : [k.d.i, 0, 4.5]);
  ZONE.push(zona);
}
/** Krakovi svih skretnica: { cvor, d, kraj } (kraj dionice koji ulazi u skretnicu). */
export const CVOR_KRAKOVI = Object.entries(krakovi).flatMap(([cvor, l]) => l.map((k) => ({ cvor, d: k.d.i, kraj: k.kraj })));
export const ZONA_NA = new Map(); // dionica → [{ z, od, do }]
ZONE.forEach((z, zi) => z.dijelovi.forEach(([d, od, dok]) => {
  if (!ZONA_NA.has(d)) ZONA_NA.set(d, []);
  ZONA_NA.get(d).push({ z: zi, od, do: dok });
}));

/** Kamo se može s kraja dionice u smjeru vožnje: [{ d, smjer, strana, kamo }]. */
export const izlazi = (d, smjer) => DIONICE[d].dalje[smjer > 0 ? 1 : 0];

// ---------------------------------------------------------------- natpisi
/** Što piše na skretnici za kolosijek prema čvoru: { icon, ime, mjesto }. */
export function natpisCvora(id, izRuba = -1) {
  const C = CVOROVI[id];
  if (id === 'C') return { icon: '🔥', ime: 'Vatrište', mjesto: DOL };
  if (id !== 'Z') return { icon: KRAJ[C.kraj].icon, ime: KRAJ[C.kraj].name, mjesto: C.mjesto };
  // prolazna skretnica: piše kamo se preko nje stiže
  const dalje = RUBOVI.flatMap((r, i) => (i === izRuba ? [] : r.a === id ? [r.b] : r.b === id ? [r.a] : []));
  const n = dalje.map((c) => natpisCvora(c));
  return { icon: n[0].icon, ime: n.map((o) => o.ime).join(' i '), mjesto: '' };
}
export function natpisIzlaza(o) {
  const [rub, kraj] = o.kamo;
  const n = natpisCvora(kraj ? RUBOVI[rub].b : RUBOVI[rub].a, rub);
  // drugi kraj iste regije: tamo pomaže samo ime mjesta (Bijeli vrh), a ne opet ime kraja
  const odavde = CVOROVI[kraj ? RUBOVI[rub].a : RUBOVI[rub].b].kraj;
  const tamo = CVOROVI[kraj ? RUBOVI[rub].b : RUBOVI[rub].a].kraj;
  return n.mjesto && odavde === tamo && n.mjesto !== DOL ? { ...n, ime: n.mjesto } : n;
}

// ---------------------------------------------------------------- najkraći put (automatska vožnja)
const kljuc = (d, smjer) => d * 2 + (smjer > 0 ? 1 : 0);
const putCache = new Map();
/** Udaljenost od kraja svake dionice (u smjeru vožnje) do postaje: Float64Array po kljuc(d, smjer). */
export function daljine(postajaId) {
  if (putCache.has(postajaId)) return putCache.get(postajaId);
  const P = POSTAJA[postajaId];
  const G = new Float64Array(DIONICE.length * 2).fill(Infinity);
  // G = koliko još treba od ULASKA u dionicu; za ciljnu je to do perona
  const red = [];
  const stavi = (d, sm, g) => {
    if (g < G[kljuc(d, sm)]) {
      G[kljuc(d, sm)] = g;
      red.push([g, d, sm]);
    }
  };
  const L = DIONICE[P.d].L;
  stavi(P.d, 1, P.sPeron);
  stavi(P.d, -1, L - P.sPeron);
  while (red.length) {
    red.sort((a, b) => b[0] - a[0]);
    const [g, d, sm] = red.pop();
    if (g > G[kljuc(d, sm)]) continue;
    // tko sve može ući u (d, sm)
    for (const D of DIONICE) for (const s of [1, -1]) {
      if (izlazi(D.i, s).some((o) => o.d === d && o.smjer === sm)) stavi(D.i, s, g + D.L);
    }
  }
  putCache.set(postajaId, G);
  return G;
}
export const doPostaje = (postajaId, d, smjer) => daljine(postajaId)[kljuc(d, smjer)];

// ---------------------------------------------------------------- pruga u prostoru
const POLJE = 16;
const DOSEG = 20;
const mreza = new Map();
for (const D of DIONICE) {
  for (let i = 0; i < D.n; i++) {
    const a = i * 4;
    const x0 = Math.min(D.t[a], D.t[a + 4]) - DOSEG;
    const x1 = Math.max(D.t[a], D.t[a + 4]) + DOSEG;
    const z0 = Math.min(D.t[a + 2], D.t[a + 6]) - DOSEG;
    const z1 = Math.max(D.t[a + 2], D.t[a + 6]) + DOSEG;
    for (let p = Math.floor(x0 / POLJE); p <= Math.floor(x1 / POLJE); p++) for (let q = Math.floor(z0 / POLJE); q <= Math.floor(z1 / POLJE); q++) {
      const k = q * 1000 + p;
      if (!mreza.has(k)) mreza.set(k, []);
      mreza.get(k).push(D.t, a);
    }
  }
}
const naj = { d: Infinity, y: 0, most: false };
/** Najbliža točka pruge do 20 m: { d, y, most } (zajednički objekt) ili null. */
export function najblizaPruga(x, z) {
  const l = mreza.get(Math.floor(z / POLJE) * 1000 + Math.floor(x / POLJE));
  if (!l) return null;
  let best = DOSEG * DOSEG;
  let bi = -1;
  let bu = 0;
  for (let i = 0; i < l.length; i += 2) {
    const t = l[i];
    const a = l[i + 1];
    const dx = t[a + 4] - t[a];
    const dz = t[a + 6] - t[a + 2];
    const u = Math.max(0, Math.min(1, ((x - t[a]) * dx + (z - t[a + 2]) * dz) / (dx * dx + dz * dz || 1)));
    const d = (x - t[a] - dx * u) ** 2 + (z - t[a + 2] - dz * u) ** 2;
    if (d < best) {
      best = d;
      bi = i;
      bu = u;
    }
  }
  if (bi < 0) return null;
  const t = l[bi];
  const a = l[bi + 1];
  naj.d = Math.sqrt(best);
  naj.y = t[a + 1] + (t[a + 5] - t[a + 1]) * bu;
  naj.most = t[a + 3] > 0 || t[a + 7] > 0;
  return naj;
}
/** Udaljenost do najbliže pruge (najviše 20). */
export const prugaUdaljenost = (x, z) => najblizaPruga(x, z)?.d ?? DOSEG;

/** Koliko je (x, z) izvan najbližeg perona: ispod njega je nasip iste visine kao pod šinama. */
function izvanPerona(x, z) {
  let naj = Infinity;
  for (const { mjestoPerona: M } of Object.values(POSTAJA)) {
    const dx = x - M.x;
    const dz = z - M.z;
    if (dx * dx + dz * dz > 676) continue;
    const u = Math.max(0, Math.abs(dx * M.sx + dz * M.sz) - 11.6);
    const b = Math.max(0, Math.abs(dx * M.sz - dz * M.sx) - 2.6);
    naj = Math.min(naj, Math.hypot(u, b));
  }
  return naj;
}
/** Visina tla uz prugu: usjek kroz brijeg, nasip preko udubine. Mostu tlo samo ne smije viriti kroz daske. */
export function tloUzPrugu(x, z, h) {
  const p = najblizaPruga(x, z);
  if (!p) return h;
  const y = p.y - 0.32;
  const van = p.d <= 3.2 ? 0 : Math.min(p.d - 3.2, izvanPerona(x, z));
  if (p.most) return Math.min(y + van * 1.5, h);
  return Math.max(y - van * 0.6, Math.min(y + van * 1.5, h));
}
