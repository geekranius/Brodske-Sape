// Raspored velike karte: pogled (pomak i povećanje), skupine znakova i nazivi bez preklapanja.
// Čiste funkcije bez Three.js i bez DOM-a, pa ih provjerava tests/karta.test.mjs.

export const RUB = 14; // prazan prostor oko svijeta, u CSS točkicama

const stegni = (v, a, b) => Math.max(a, Math.min(b, v));

/** Mjerilo (točkica po metru) kod kojeg cijeli svijet stane u platno. */
export function mjeriloCijele(b, W, H) {
  return Math.max(0.001, Math.min((W - RUB * 2) / (b.maxX - b.minX), (H - RUB * 2) / (b.maxZ - b.minZ)));
}

/** Najveće mjerilo: na velikom svijetu smije se prići puno bliže nego na malom. */
export function najveceMjerilo(b, W, H) {
  return Math.max(mjeriloCijele(b, W, H) * 3, 3.2);
}

/** Početni pogled: karta ispuni platno, a pas je u kadru. */
export function pocetniPogled(b, W, H, igrac) {
  const cijela = mjeriloCijele(b, W, H);
  const puna = Math.max(W / (b.maxX - b.minX), H / (b.maxZ - b.minZ));
  return stegniPogled({ x: igrac ? igrac.x : (b.minX + b.maxX) / 2, z: igrac ? igrac.z : (b.minZ + b.maxZ) / 2, s: Math.min(puna, cijela * 2.4) }, b, W, H);
}

/** Drži pogled unutar svijeta. Smjer u kojem svijet stane cijeli ostaje u sredini. */
export function stegniPogled(p, b, W, H) {
  const s = stegni(p.s, mjeriloCijele(b, W, H), najveceMjerilo(b, W, H));
  const os = (v, a, c, D) => {
    const pola = (D / 2 - RUB) / s;
    return c - a <= pola * 2 ? (a + c) / 2 : stegni(v, a + pola, c - pola);
  };
  return { x: os(p.x, b.minX, b.maxX, W), z: os(p.z, b.minZ, b.maxZ, H), s };
}

/** Poveća ili smanji pogled tako da točka (sx, sy) na platnu ostane na mjestu. */
export function povecaj(p, faktor, sx, sy, b, W, H) {
  const s = stegni(p.s * faktor, mjeriloCijele(b, W, H), najveceMjerilo(b, W, H));
  const wx = p.x + (sx - W / 2) / p.s;
  const wz = p.z + (sy - H / 2) / p.s;
  return stegniPogled({ x: wx - (sx - W / 2) / s, z: wz - (sy - H / 2) / s, s }, b, W, H);
}

/**
 * Znakovi koji bi se na platnu preklopili postaju jedna skupina s brojem.
 * znakovi: [{ x, y, unlocked, … }] u točkicama. Vraća [{ x, y, clanovi }].
 */
export function skupine(znakovi, razmak) {
  const out = znakovi.map((z) => ({ x: z.x, y: z.y, clanovi: [z] }));
  for (;;) {
    let par = null;
    let min = razmak;
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const d = Math.hypot(out[i].x - out[j].x, out[i].y - out[j].y);
      if (d < min) {
        min = d;
        par = [i, j];
      }
    }
    if (!par) return out;
    const [a, c] = [out[par[0]], out[par[1]]];
    const n = a.clanovi.length;
    const m = c.clanovi.length;
    a.x = (a.x * n + c.x * m) / (n + m);
    a.y = (a.y * n + c.y * m) / (n + m);
    a.clanovi.push(...c.clanovi);
    out.splice(par[1], 1);
  }
}

export const sijeku = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
export const kutijaKruga = (x, y, r) => ({ x1: x - r, y1: y - r, x2: x + r, y2: y + r });

/** Naziv od više riječi u dva što ravnija retka. */
export function prelomi(tekst, mjeri) {
  const r = tekst.split(' ');
  if (r.length < 2) return null;
  let naj = null;
  for (let i = 1; i < r.length; i++) {
    const redci = [r.slice(0, i).join(' '), r.slice(i).join(' ')];
    const w = Math.max(mjeri(redci[0]), mjeri(redci[1]));
    if (!naj || w < naj.w) naj = { redci, w };
  }
  return naj;
}

/**
 * Svaki naziv dobije slobodno mjesto ili se ne crta (pojavi se kad se karta poveća).
 * natpisi: [{ tekst, x, y, r, vel, vazno, povrsina }] — r je polumjer znaka uz koji naziv stoji,
 * povrsina znači da naziv pripada cijelom kraju pa se smije više odmaknuti.
 * zauzeto: kutije u koje se ne smije pisati. mjeri(tekst, natpis) vraća širinu.
 */
export function rasporediNatpise(natpisi, zauzeto, W, H, mjeri) {
  const puno = [...zauzeto];
  const out = [];
  for (const n of [...natpisi].sort((a, b) => b.vazno - a.vazno)) {
    const m = (t) => mjeri(t, n);
    const oblici = [{ redci: [n.tekst], w: m(n.tekst) }];
    const dva = prelomi(n.tekst, m);
    if (dva) oblici.push(dva);
    const nadi = () => {
      for (const o of oblici) {
        const w = o.w / 2 + 3;
        const h = (o.redci.length * n.vel * 1.12) / 2 + 1;
        const mjesta = [];
        if (n.povrsina) for (const dy of [0, 1, -1, 2, -2]) for (const dx of [0, 0.3, -0.3, 0.6, -0.6]) mjesta.push([dx * w, dy * n.vel * 1.3]);
        else {
          const r = n.r + 2;
          mjesta.push([0, r + h], [0, -r - h], [r + w, 0], [-r - w, 0], [w * 0.6, r + h], [-w * 0.6, r + h], [w * 0.6, -r - h], [-w * 0.6, -r - h]);
        }
        for (const [dx, dy] of mjesta) {
          const k = { x1: n.x + dx - w, y1: n.y + dy - h, x2: n.x + dx + w, y2: n.y + dy + h };
          if (k.x1 < 2 || k.y1 < 2 || k.x2 > W - 2 || k.y2 > H - 2) continue;
          if (puno.some((p) => sijeku(p, k))) continue;
          return { ...n, redci: o.redci, x: n.x + dx, y: n.y + dy, kutija: k };
        }
      }
      return null;
    };
    const t = nadi();
    if (!t) continue;
    puno.push(t.kutija);
    out.push(t);
  }
  return out;
}

/** Krajevi otvoreni svakom psu od prve razine, ovim redom. Na karti stoje prvi i odvojeno od priče. */
export const UVIJEK_DOSTUPNI = ['sklonista', 'zagreb', 'divljina'];

/** Vrste krajeva na karti. Vrsta s jednim krajem otvara ga odmah, a ostale pokažu svoje krajeve. */
export const VRSTE_KRAJEVA = [
  { id: 'sklonista', icon: '<img class="znak" src="icons/skloniste.svg" alt="">', naslov: 'Skloništa' },
  { id: 'otvoreni', icon: '🌲', naslov: 'Otvoreni svijet' },
  { id: 'krajevi', icon: '<img class="znak" src="icons/krajevi.svg" alt="">', naslov: 'Krajevi' },
  { id: 'tamnice', icon: '🗝️', naslov: 'Tamnice' },
];
export const skupineKrajeva = (krajevi, tamnice = []) => {
  const vrsta = (id) => (id === 'sklonista' ? 'sklonista' : id === 'divljina' || id === 'zagreb' ? 'otvoreni' : tamnice.includes(id) ? 'tamnice' : 'krajevi');
  return VRSTE_KRAJEVA.map((v) => ({ ...v, krajevi: krajevi.filter((r) => vrsta(r.id) === v.id).sort((a, b) => UVIJEK_DOSTUPNI.indexOf(a.id) - UVIJEK_DOSTUPNI.indexOf(b.id)) })).filter((v) => v.krajevi.length);
};

/** Kartice krajeva: otvoreni krajevi (i onaj koji se gleda), a zaključani čekaju iza jednog gumba. */
export function kraceKartice(krajevi, gledani, sve = false) {
  const vidljivi = krajevi.filter((r) => r.unlocked || r.id === gledani);
  // vrsta u kojoj još ništa nije otvoreno pokaže sve: ondje piše kako se dolazi
  if (sve || !vidljivi.length) return { vidljivi: krajevi, skriveno: 0 };
  return { vidljivi, skriveno: krajevi.length - vidljivi.length };
}

/** Popis mjesta jednog kraja po skupinama (polje `skupina`), redom kojim se pojavljuju. */
export function skupineMjesta(mjesta) {
  const m = new Map();
  for (const p of mjesta) {
    const k = p.skupina || '';
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(p);
  }
  return [...m].map(([naslov, lista]) => ({ naslov, lista }));
}
