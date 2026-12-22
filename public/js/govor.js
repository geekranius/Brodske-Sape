// Šapski: izmišljeni jezik likova. Svaka prava riječ ima svoju izmišljenu, uvijek istu, pa se
// „quest”, „hvala” ili ime psa s vremenom prepoznaju. Rečenica zadrži ritam i melodiju teksta
// (zarez zastane, pitanje se digne, uskličnik živne), ali se ništa ne razumije.
//
// Čista matematika bez Web Audija: jezik (naSapski), glas lika (glasGovora) i izračun zvuka
// (izgovori, riječ po riječ da slika ne zapne). Pušta ga zvuk-svijeta.js.
import { SR, slucajno, pojas, nisko } from './zvuk-sinteza.js';

const TAU = Math.PI * 2;

function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ------------------------------------------------------------------ jezik
// mekani suglasnici češći od tvrdih: jezik zvuči toplo i pomalo pseći (vu, ru, mrm, ham)
const POCETAK = ['m', 'm', 'n', 'l', 'l', 'v', 'v', 'b', 'd', 'g', 'r', 'r', 'j', 'h', 'š', 'k', 't', 'p', 'br', 'vr', 'gr', 'ml', 'dr', 'šm'];
const SREDINA = ['m', 'n', 'l', 'v', 'b', 'd', 'g', 'r', 'j', 'l', 'n', 'nd', 'mb', 'rl', 'lm', 'rn', 'ld'];
const SAMO = ['a', 'a', 'a', 'o', 'o', 'e', 'e', 'u', 'u', 'i'];
const KRAJ = ['', '', '', '', 'm', 'n', 'r', 'l', 'š'];
const NAJVISE_SLOGOVA = 26; // oko četiri sekunde: dok pročitaš rečenicu

/** Izmišljena riječ za pravu riječ: [[početak, samoglasnik, kraj], ...] */
export function rijecSapski(rijec) {
  const w = String(rijec).toLowerCase();
  const r = slucajno(hash(w));
  r(); // prvi broj je preblizu sjemenu
  const pravih = (w.match(/[aeiou]|(?<![aeiou])r(?![aeiou])/g) || []).length;
  const n = Math.max(1, Math.min(4, pravih));
  const uzmi = (l) => l[Math.floor(r() * l.length)];
  const out = [];
  for (let i = 0; i < n; i++) out.push([i ? uzmi(SREDINA) : n === 1 || r() < 0.85 ? uzmi(POCETAK) : '', uzmi(SAMO), i === n - 1 ? uzmi(KRAJ) : '']);
  return out;
}

/** Tekst → [{ slogovi, stanka: s nakon riječi, kraj: '', ',', '.', '?' ili '!' }] */
export function naSapski(text, najvise = NAJVISE_SLOGOVA) {
  const t = String(text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/(\d+)/g, ' tri ');
  const out = [];
  let slogova = 0;
  for (const m of t.matchAll(/([\p{L}]+)([^\p{L}]*)/gu)) {
    if (slogova >= najvise) break;
    const iza = m[2];
    const kraj = /\?/.test(iza) ? '?' : /!/.test(iza) ? '!' : /[.…:]/.test(iza) ? '.' : /[,;–—(]/.test(iza) ? ',' : '';
    const slogovi = rijecSapski(m[1]);
    slogova += slogovi.length;
    out.push({ slogovi, kraj, stanka: kraj === ',' ? 0.13 : kraj ? 0.24 : 0 });
  }
  // rečenica prekinuta zbog duljine ipak završi mirno
  const z = out.at(-1);
  if (z && !z.kraj) z.kraj = /\?\s*$/.test(t) ? '?' : /!\s*$/.test(t) ? '!' : '.';
  return out;
}

// ------------------------------------------------------------------ glas lika
const MUSKA_NA_A = new Set(['luka', 'joza', 'jura', 'borna', 'nikola', 'matija', 'ilija', 'toma', 'andrija', 'ivica', 'braca', 'stipa', 'mata']);
const DIJETE = /dijete|dječa|djevojčic|\bmali\b|\bmala\b|brat\b|najmlađi|klinac|štene|snjegovića|crvene kovanice/;
const ZIVOTINJE = { cat: [430, 1.3], parrot: [470, 1.45], owl: [190, 1.1], horse: [105, 0.78], rabbit: [430, 1.4], dog: [230, 1.12] };

/** Spol iz imena: hrvatska ženska imena završavaju na -a, muške iznimke su popisane. */
export function jeZenski(npc) {
  const ime = String(npc?.name || '').trim().toLowerCase().split(/\s+/).at(-1) || '';
  if (/^(baka|teta|kumica)\b/i.test(npc?.name || '')) return true;
  if (/^(djed|kapetan|div|dječak)\b/i.test(npc?.name || '')) return false;
  return ime.endsWith('a') && !MUSKA_NA_A.has(ime);
}

/**
 * f0 visina (Hz), usta: veličina glave (veće = tanji glas), brzina slogova, raspon melodije,
 * dah i hrapavost. Isti lik na dva mjesta (isto ime) ima isti glas.
 */
export function glasGovora(npc) {
  if (!npc) return { f0: 230, usta: 1.12, brzina: 1, raspon: 1, dah: 0.2, hrapavost: 0.1 };
  const r = slucajno(hash(npc.name || npc.id || ''));
  r();
  const opis = `${npc.name || ''} ${npc.role || ''}`.toLowerCase();
  const ziv = ZIVOTINJE[npc.kind];
  const g = { brzina: 0.92 + r() * 0.2, raspon: 0.8 + r() * 0.5, dah: 0.12 + r() * 0.16, hrapavost: 0.04 + r() * 0.1 };
  if (ziv) return { ...g, f0: ziv[0] * (0.92 + r() * 0.16), usta: ziv[1] };
  if (/^div\b/.test(opis)) return { ...g, f0: 62, usta: 0.72, brzina: 0.66, hrapavost: 0.3 };
  if (/^vila\b/.test(opis)) return { ...g, f0: 285, usta: 1.22, dah: 0.4, raspon: 1.4 };
  if (DIJETE.test(opis)) return { ...g, f0: 265 + r() * 50, usta: 1.27, brzina: g.brzina * 1.08, raspon: 1.25 };
  const zena = jeZenski(npc);
  let f0 = zena ? 178 + r() * 48 : 98 + r() * 38;
  let usta = zena ? 1.12 + r() * 0.08 : 0.94 + r() * 0.1;
  if (/^(baka|djed)\b/.test(opis)) {
    f0 *= zena ? 0.95 : 1.12; // stariji glas: malo titrav i sporiji
    return { ...g, f0, usta, brzina: g.brzina * 0.85, dah: 0.32, hrapavost: 0.24 };
  }
  if (npc.kind === 'biker' || /kovač|rudar|bačvar|kapetan/.test(opis)) {
    f0 *= 0.88;
    usta *= 0.94;
    g.hrapavost += 0.12;
  }
  return { ...g, f0, usta };
}

// ------------------------------------------------------------------ izgovor
// cilj glasa: [F1, F2, F3, glasnice, šum, visina šuma, trajanje s]
const V = {
  a: [740, 1250, 2550, 1],
  e: [510, 1800, 2550, 0.95],
  i: [310, 2200, 2950, 0.8],
  o: [500, 900, 2450, 0.95],
  u: [340, 750, 2350, 0.85],
};
const C = {
  m: [260, 1000, 2200, 0.42, 0, 0, 0.065],
  n: [270, 1500, 2500, 0.4, 0, 0, 0.055],
  l: [360, 1150, 2650, 0.55, 0, 0, 0.055],
  r: [450, 1350, 2100, 0.28, 0.02, 1800, 0.03],
  j: [290, 2150, 2900, 0.55, 0, 0, 0.05],
  v: [310, 950, 2250, 0.4, 0.05, 2200, 0.055],
  h: [500, 1300, 2500, 0.05, 0.16, 1300, 0.06],
  š: [320, 1700, 2600, 0, 0.16, 2700, 0.075],
  b: [220, 800, 2200, 0.16, 0, 0, 0.05],
  d: [220, 1650, 2600, 0.16, 0, 0, 0.045],
  g: [220, 1500, 2100, 0.16, 0, 0, 0.05],
  p: [220, 800, 2200, 0, 0, 0, 0.055],
  t: [220, 1700, 2600, 0, 0, 0, 0.05],
  k: [220, 1600, 2100, 0, 0, 0, 0.055],
};
const PRASAK = { b: [900, 0.12], d: [2600, 0.1], g: [1600, 0.12], p: [900, 0.2], t: [2900, 0.16], k: [1700, 0.2] };

/** Red glasova rečenice s melodijom: [{ g: glas, traj, f0, jac }], podijeljen po riječima. */
export function izgovorPlan(rijeci, glas, sjeme = 1) {
  const r = slucajno(sjeme + 7);
  const plan = [];
  // rečenice: melodija se spušta od početka do kraja svake
  let poc = 0;
  while (poc < rijeci.length) {
    let kr = poc;
    while (kr < rijeci.length - 1 && !/[.?!]/.test(rijeci[kr].kraj)) kr++;
    const znak = rijeci[kr].kraj;
    const ukupno = rijeci.slice(poc, kr + 1).reduce((z, w) => z + w.slogovi.length, 0);
    let n = 0;
    for (let w = poc; w <= kr; w++) {
      const glasovi = [];
      const { slogovi, stanka } = rijeci[w];
      const naglasena = slogovi.length > 1 || r() < 0.35;
      slogovi.forEach(([a, v, b], i) => {
        const k = ukupno > 1 ? n / (ukupno - 1) : 1;
        n += 1;
        const naglasak = i === 0 && naglasena;
        let st = 2.2 - 4.4 * k + (naglasak ? 2.6 : 0) + (r() - 0.5) * 1.6; // polutonovi
        if (znak === '!') st += 1.5 * (1 - k) + (naglasak ? 1.2 : 0);
        if (znak === '?' && k > 0.75) st += 6.5 * ((k - 0.75) / 0.25);
        const f0 = glas.f0 * 2 ** ((st * glas.raspon) / 12);
        const jac = (naglasak ? 1 : 0.78) * (1 - 0.25 * k);
        const zadnji = w === kr && i === slogovi.length - 1;
        for (const c of a) glasovi.push({ g: c, traj: C[c][6] / glas.brzina, f0, jac });
        const traj = ((naglasak ? 0.105 : 0.075) + r() * 0.025 + (zadnji ? 0.07 : 0)) / glas.brzina;
        glasovi.push({ g: v, traj, f0, jac });
        for (const c of b) glasovi.push({ g: c, traj: (C[c][6] * 1.1) / glas.brzina, f0: f0 * 0.96, jac: jac * 0.8 });
      });
      plan.push({ glasovi, stanka });
    }
    poc = kr + 1;
  }
  return plan;
}

/**
 * Izračuna govor riječ po riječ. Svaki poziv next() vrati Float32Array jedne riječi (sa
 * stankom iza nje). Usta i glasnice pamte stanje iz prethodne riječi, pa govor teče.
 */
export function* izgovori(plan, glas, sjeme = 1) {
  const r = slucajno(sjeme * 31 + 5);
  const F = [pojas(), pojas(), pojas()];
  const N = pojas();
  const mek = nisko();
  const mek2 = nisko();
  const dno = nisko();
  let [f1, f2, f3, av, an, fn] = [450, 1300, 2500, 0, 0, 1500];
  let f0 = glas.f0;
  let faza = 0;
  let impuls = 1;
  let titraj = 1;
  let vibr = 0;
  const klizi = 1 - Math.exp(-1 / (0.014 * SR)); // koliko brzo se usta miču
  const jako = 2.6 * (200 / glas.f0) ** 0.8; // dubok glas ima manje impulsa u sekundi, pa ga treba pojačati
  const brzo = 1 - Math.exp(-1 / (0.006 * SR));
  for (const { glasovi, stanka } of plan) {
    const niz = stanka ? [...glasovi, { g: '', traj: stanka, f0: glas.f0 * 0.9, jac: 0 }] : glasovi;
    const out = new Float32Array(niz.reduce((z, x) => z + Math.round(x.traj * SR), 0));
    let i = 0;
    niz.forEach((x, k) => {
      const c = V[x.g] || C[x.g] || [450, 1300, 2500, 0];
      const cilj = { av: c[3] * x.jac, an: (c[4] || 0) * x.jac };
      if (c[5]) fn = c[5] * glas.usta;
      const prasak = PRASAK[x.g];
      const n = Math.round(x.traj * SR);
      const odPraska = prasak ? n - Math.floor(0.012 * SR) : Infinity;
      // suglasnik već gleda prema samoglasniku iza sebe
      const iduci = V[niz[k + 1]?.g];
      const m2 = iduci && !V[x.g] ? c[1] * 0.6 + iduci[1] * 0.4 : c[1];
      for (let j = 0; j < n; j++, i++) {
        f1 += klizi * (c[0] * glas.usta - f1);
        f2 += klizi * (m2 * glas.usta - f2);
        f3 += klizi * (c[2] * glas.usta - f3);
        av += brzo * (cilj.av - av);
        let sumCilj = cilj.an;
        if (j >= odPraska) {
          fn = prasak[0] * glas.usta;
          sumCilj = prasak[1] * x.jac;
        }
        an += brzo * 2 * (sumCilj - an);
        f0 += 0.0009 * (x.f0 - f0);
        vibr += 5.1 / SR;
        faza += (f0 * titraj * (1 + 0.008 * Math.sin(TAU * vibr))) / SR;
        if (faza >= 1) {
          faza -= 1;
          impuls = impuls === 1 ? 1 - glas.hrapavost * (0.4 + r() * 0.6) : 1;
          titraj = 1 + (r() - 0.5) * (0.012 + 0.05 * glas.hrapavost);
        }
        const o = faza < 0.6 ? Math.sin((Math.PI * faza) / 0.6) ** 2 * (faza / 0.6) : 0;
        const bijeli = r() * 2 - 1;
        const izvor = ((o * 2 - 0.4) * impuls + bijeli * glas.dah * (0.15 + o)) * av;
        const y = F[0](izvor, f1, 6) + F[1](izvor, f2, 9) * 0.55 + F[2](izvor, f3, 11) * 0.28 + N(bijeli, fn, 2) * an * 1.6;
        // mrmljanje: iza zatvorenih usana, bez oštrih visina i tutnjave
        const z = mek2(mek(y, 3400), 4200);
        out[i] = Math.tanh((z - dno(z, 70)) * jako) * 0.8;
      }
    });
    // riječi se puštaju kao zasebni isječci: rub od 3 ms, da spoj ne klikne
    const rub = Math.floor(0.003 * SR);
    for (let k = 0; k < rub; k++) {
      out[k] *= k / rub;
      out[out.length - 1 - k] *= k / rub;
    }
    yield out;
  }
}
