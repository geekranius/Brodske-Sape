// Izrada u Divljini kao čiste funkcije (bez Three.js i DOM-a): zaliha iz torbe i sanduka na
// parceli, plan izrade koji sam napravi međumaterijale (drvo → daske → sanduk), popravak šapica
// i mjesta na kojima se nalazi ono što fali. Koriste ih gradnja.js, sakupljanje.js i testovi.
import { RESURSI, SAPICE, IZVORI, RECEPTI, DIJELOVI, STIPE_TRGOVINA, STANICE } from './gradnja-podaci.js';
import { ukupno, izradi, provjeriRecept, vjestina, VJ } from './gradnja-logika.js';

// ---------------------------------------------------------------- zaliha
/** Sanduci na parceli iz kojih se smije trošiti (samo oni koji stvarno stoje). */
export function kutijeParcele(st) {
  const out = [];
  for (const d of st.dijelovi) {
    if (!DIJELOVI[d.id]?.spremiste) continue;
    const box = st.spremista[`${d.c}:${d.l}`];
    if (box) out.push({ box, max: DIJELOVI[d.id].spremiste, zakljucano: !!DIJELOVI[d.id].zakljucano });
  }
  return out;
}
/** Zbroj torbe i kutija kao novi objekt (izvorni se ne mijenja). */
export function zaliha(st, kutije = []) {
  const out = { ...st.res };
  for (const { box } of kutije) for (const [k, v] of Object.entries(box)) out[k] = (out[k] || 0) + v;
  return out;
}
/** Potroši cijenu: prvo iz torbe, pa iz kutija. Prije toga provjeri da zaliha dostaje. */
export function potrosi(st, cijena, kutije = []) {
  for (const [id, treba] of Object.entries(cijena || {})) {
    let ostalo = treba;
    for (const box of [st.res, ...kutije.map((k) => k.box)]) {
      const n = Math.min(ostalo, box[id] || 0);
      if (n <= 0) continue;
      box[id] -= n;
      if (box[id] <= 0) delete box[id];
      ostalo -= n;
      if (ostalo <= 0) break;
    }
  }
}
/** Sve iz torbe u sanduke: prvo tamo gdje iste stvari već leže, pa u zaključane, pa redom. */
export function spremiUSanduke(st, kutije) {
  let n = 0;
  for (const id of Object.keys(st.res)) {
    const red = [...kutije].sort((a, b) => (b.box[id] ? 1 : 0) - (a.box[id] ? 1 : 0) || (b.zakljucano ? 1 : 0) - (a.zakljucano ? 1 : 0));
    for (const k of red) {
      const x = Math.min(st.res[id] || 0, k.max - ukupno(k.box));
      if (x <= 0) continue;
      k.box[id] = (k.box[id] || 0) + x;
      st.res[id] -= x;
      n += x;
      if (st.res[id] <= 0) {
        delete st.res[id];
        break;
      }
    }
  }
  return n;
}

// ---------------------------------------------------------------- popravak šapica
/** Istrošene šapice se popravljaju: plaća se samo potrošeni dio (barem četvrtina). */
export function cijenaRecepta(st, r) {
  if (!r.sapice || !st.imaSapice?.[r.sapice]) return { ...r.iz };
  const max = SAPICE[r.sapice].trajanje;
  const dio = Math.max(0.25, Math.min(1, 1 - (st.sapiceTr?.[r.sapice] ?? max) / max));
  return Object.fromEntries(Object.entries(r.iz).map(([k, v]) => [k, Math.max(1, Math.ceil(v * dio))]));
}
export function istrosenost(st, id) {
  const max = SAPICE[id]?.trajanje;
  if (!st.imaSapice?.[id] || !Number.isFinite(max)) return 0;
  return Math.max(0, 1 - (st.sapiceTr?.[id] ?? max) / max);
}

// ---------------------------------------------------------------- plan izrade
const DUBINA = 4;
const otkljucan = (st, r, ctx) => (ctx.level || 1) >= r.level && (!r.nacrt || !!st.nacrti?.[r.nacrt]);

/**
 * Kako od zalihe doći do cijene. Ono čega nema, a može se izraditi, izradi se usput.
 * ctx = { level, stanice: Set }. Vrati { ok, koraci: [{ r, n }], fali: { sirovina: koliko još },
 * stanice: [radna mjesta koja nisu u blizini], trosi: { resurs: n iz zalihe } }.
 */
export function planiraj(st, zal, cijena, ctx) {
  let s = { pool: { ...zal }, koraci: [], fali: {}, stanice: new Set(), trosi: {} };
  for (const [id, n] of Object.entries(cijena || {})) s = nabavi(st, s, id, n, ctx, []);
  return { ok: !Object.keys(s.fali).length && !s.stanice.size, koraci: s.koraci, fali: s.fali, stanice: [...s.stanice], trosi: s.trosi };
}
const kopija = (s) => ({ pool: { ...s.pool }, koraci: [...s.koraci], fali: { ...s.fali }, stanice: new Set(s.stanice), trosi: { ...s.trosi } });
const zbroj = (o) => Object.values(o).reduce((a, b) => a + b, 0);

function nabavi(st, s0, id, n, ctx, put) {
  const s = kopija(s0);
  const imam = Math.min(n, s.pool[id] || 0);
  if (imam > 0) {
    s.pool[id] -= imam;
    s.trosi[id] = (s.trosi[id] || 0) + imam;
  }
  const treba = n - imam;
  if (treba <= 0) return s;
  let best = null;
  if (put.length < DUBINA && !put.includes(id)) {
    for (const r of RECEPTI) {
      const komada = r.daje?.[id];
      if (!komada || !otkljucan(st, r, ctx)) continue;
      const puta = Math.ceil(treba / komada);
      let t = kopija(s);
      if (r.st !== 'torba' && !ctx.stanice?.has(r.st)) t.stanice.add(r.st);
      for (const [k, v] of Object.entries(r.iz)) t = nabavi(st, t, k, v * puta, ctx, [...put, id]);
      t.koraci.push({ r, n: puta });
      const visak = komada * puta - treba;
      if (visak > 0) t.pool[id] = (t.pool[id] || 0) + visak;
      // bolje je ono čemu manje fali, a kod istog ono kojem je radno mjesto blizu
      const ocjena = zbroj(t.fali) * 10 + t.stanice.size;
      if (!best || ocjena < best.ocjena) best = { t, ocjena };
    }
  }
  if (best) return best.t;
  s.fali[id] = (s.fali[id] || 0) + treba;
  return s;
}

/**
 * Stanje recepta za prikaz i izradu: { stanje, razlog, plan, cijena, popravak }.
 * stanje: 'moze' | 'fali' (sirovine) | 'mjesto' (radno mjesto) | 'ima' (nove šapice) | 'zakljucano'
 */
export function stanjeRecepta(st, r, ctx, kutije = [], zal = zaliha(st, kutije)) {
  const cijena = cijenaRecepta(st, r);
  const popravak = !!r.sapice && !!st.imaSapice?.[r.sapice];
  const p = provjeriRecept({ ...st, res: zal }, { ...r, st: 'torba', iz: {} }, ctx);
  if (!p.ok) return { stanje: p.zakljucano ? 'zakljucano' : 'ima', razlog: p.razlog, plan: null, cijena, popravak };
  const plan = planiraj(st, zal, cijena, ctx);
  if (r.st !== 'torba' && !ctx.stanice?.has(r.st) && !plan.stanice.includes(r.st)) {
    plan.stanice.unshift(r.st);
    plan.ok = false;
  }
  if (plan.ok) return { stanje: 'moze', razlog: '', plan, cijena, popravak };
  if (Object.keys(plan.fali).length) return { stanje: 'fali', razlog: tekstFali(plan.fali), plan, cijena, popravak };
  return { stanje: 'mjesto', razlog: `Priđi: ${plan.stanice.map((x) => STANICE[x]?.name.toLowerCase() || x).join(', ')}.`, plan, cijena, popravak };
}
export function tekstFali(f) {
  return `Fali još: ${Object.entries(f).map(([k, v]) => `${v} ${RESURSI[k]?.name || k}`).join(', ')}.`;
}

/** Koliko puta zaredom se cijena može platiti (s usputnom izradom), najviše max. */
export function kolikoPuta(st, zal, cijena, ctx, max = 99) {
  if (!Object.keys(cijena || {}).length) return max;
  const moze = (n) => planiraj(st, zal, Object.fromEntries(Object.entries(cijena).map(([k, v]) => [k, v * n])), ctx).ok;
  if (!moze(1)) return 0;
  let lo = 1;
  let hi = 2;
  while (hi <= max && moze(hi)) {
    lo = hi;
    hi *= 2;
  }
  hi = Math.min(hi, max + 1);
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (moze(m)) lo = m;
    else hi = m;
  }
  return lo;
}

/** Izvedi korake plana; vrati { izradeno: { resurs: n }, puta } (s vještinom Dobar majstor). */
export function izvediPlan(st, plan, kutije = [], rnd = Math.random) {
  const izradeno = {};
  let puta = 0;
  for (const { r, n } of plan.koraci) {
    for (let i = 0; i < n; i++) {
      potrosi(st, r.iz, kutije);
      for (const [k, v] of Object.entries(r.daje)) {
        const x = v + (rnd() < vjestina(st, 'dobar_majstor') * VJ.dobar_majstor.po ? 1 : 0);
        st.res[k] = (st.res[k] || 0) + x;
        izradeno[k] = (izradeno[k] || 0) + x;
      }
      puta++;
    }
  }
  return { izradeno, puta };
}

/** Izradi recept jednom (plan mora biti ok). Vrati { izradeno, puta, sapice? }. */
export function izradiRecept(st, r, ctx, kutije = [], rnd = Math.random) {
  const s = stanjeRecepta(st, r, ctx, kutije);
  if (s.stanje !== 'moze') return null;
  const out = izvediPlan(st, s.plan, kutije, rnd);
  potrosi(st, s.cijena, kutije);
  if (r.sapice) {
    izradi(st, { ...r, iz: {} });
    return { ...out, sapice: r.sapice, popravak: s.popravak };
  }
  const kraj = izvediPlan(st, { koraci: [{ r: { ...r, iz: {} }, n: 1 }] }, [], rnd);
  for (const [k, v] of Object.entries(kraj.izradeno)) out.izradeno[k] = (out.izradeno[k] || 0) + v;
  out.puta += 1;
  return out;
}

// ---------------------------------------------------------------- potraga: gdje se nalazi sirovina
/** Izvori koji daju resurs (sigurniji prvi). */
export function izvoriZa(id) {
  return Object.entries(IZVORI)
    .map(([tip, iz]) => ({ tip, sansa: iz.daje.find((d) => d[0] === id)?.[3] ?? (iz.daje.some((d) => d[0] === id) ? 1 : 0) }))
    .filter((x) => x.sansa > 0)
    .sort((a, b) => b.sansa - a.sansa);
}
export const kodStipe = (id) => STIPE_TRGOVINA.some((t) => t.id === id);

/** Recept s kojim se isplati odmah nešto napraviti: nove bolje šapice ili popravak onih na izmaku. */
export function prijedlogIzrade(st, ctx, kutije = []) {
  const zal = zaliha(st, kutije);
  let best = null;
  for (const r of RECEPTI) {
    if (!r.sapice) continue;
    const imam = !!st.imaSapice?.[r.sapice];
    if (imam && istrosenost(st, r.sapice) < 0.8) continue;
    // slabije šapice od onih koje pas već ima ne nudimo, osim ako su se upravo raspale
    if (!imam && !st.slomljene?.[r.sapice] && Object.keys(st.imaSapice || {}).some((k) => (SAPICE[k]?.brzina || 0) >= SAPICE[r.sapice].brzina)) continue;
    if (stanjeRecepta(st, r, ctx, kutije, zal).stanje !== 'moze') continue;
    if (!best || SAPICE[r.sapice].brzina > SAPICE[best.r.sapice].brzina) best = { r, popravak: imam };
  }
  return best;
}

// ---------------------------------------------------------------- pravi trenutak pri grebanju
// Biljeg klizi po traci; tko pritisne u zlatnom polju, zamahne dvostruko jače. Promašaj ne kažnjava.
export const ZAMAH = { krug: 1.05, od: 0.56, do: 0.88, po: 0.12, max: 0.6 };
export const uZlatnom = (t) => {
  const k = (((t % ZAMAH.krug) + ZAMAH.krug) % ZAMAH.krug) / ZAMAH.krug;
  return k >= ZAMAH.od && k <= ZAMAH.do;
};
/** Koliko više izvor daje nakon n dobrih zamaha (0,12 po zamahu, najviše 0,6). */
export const bonusZamaha = (n) => Math.min(ZAMAH.max, Math.max(0, n) * ZAMAH.po);

