// Što u ovom trenutku rade [Skok] i trk. U mnogim igrama nisu skok ni trk (veslo, kočnica, turbo…), pa se
// po ovome natpis i slika promijene na gumbima mobitela, na pločicama računala i u tekstovima s [Skok].
// Gumb koji ne radi ništa (uloga je null) ne vidi se. Nova igra ili vožnja mora dobiti svoje mjesto ovdje.
import { BOB_FIZ } from './zima-nove.js';

export const SKOK = { ikona: '⤒', ime: 'Skok' };
export const TRK = { ikona: '🏃', ime: 'Trk' };

/** Igre u kojima [Skok] nije skok; ključ je isti kao u upute-podaci.js. */
export const SKOK_U_IGRI = {
  trcanje: { ikona: '⬆️', ime: 'Skoči' },
  dalj: { ikona: '🦘', ime: 'Odraz' },
  koplje: { ikona: '🎯', ime: 'Baci' },
  plivanje: { ikona: '🏊', ime: 'Zaveslaj' },
  skokovi: { ikona: '🤸', ime: 'Odraz' },
  veslanje: { ikona: '🚣', ime: 'Vuci' },
  stolni: { ikona: '🏓', ime: 'Udari' },
  tenis: { ikona: '🎾', ime: 'Udari' },
  auti: { ikona: '💨', ime: 'Klizi' },
  motori: { ikona: '🔥', ime: 'Turbo' },
  bicikli: { ikona: '💨', ime: 'Sprint' },
  buggy: { ikona: '🔥', ime: 'Nitro' },
  zmajevi: { ikona: '🪁', ime: 'zamah' },
  z_pista: { ikona: '🛑', ime: 'koči' },
  z_bob: { ikona: '💪', ime: 'Guraj' },
  z_hokej: { ikona: '🏒', ime: 'Pucaj' },
};
const CUDA = { top: { ikona: '💥', ime: 'Pali' }, tanjur: { ikona: '⏫', ime: 'gore' }, dino: { ikona: '🦕', ime: 'Propni' } };
/** Zimske igre u kojima pas trči svojim nogama po snijegu; drugdje se klizi ili sjedi, pa trk ne radi ništa. */
const ZIMA_TRK = new Set(['zaprega']);

/** U bobu se gura samo na početku; poslije taj gumb ne radi ništa. */
const gura = (z) => !z.bob || (z.bob.t < BOB_FIZ.zalet && (z.gurao || 0) < BOB_FIZ.guranja);

/** { skok, trk }: svaka uloga je { ikona, ime } ili null kad gumb ne radi ništa. */
export function ulogeGumba(g) {
  const let_ = g?.letenje;
  if (let_?.vozi) return let_.v?.m === 'zmaj' ? { skok: SKOK_U_IGRI.zmajevi, trk: null } : { skok: { ikona: '⤒', ime: 'gore' }, trk: { ikona: '🚀', ime: 'turbo' } };
  if (g?.daska?.vozi) return { skok: SKOK, trk: null };
  const s = g?.sportovi?.run;
  if (s && s.faza !== 'kraj') {
    const b = s.igra.gumbi?.().find((x) => x.skok || x.naSkok);
    const trk = s.igra.vozi ? null : TRK;
    if (b) return { skok: b.skok ? SKOK_U_IGRI[s.def.id] : { ikona: b.icon, ime: b.name }, trk };
    return { skok: s.igra.vozi ? null : SKOK, trk };
  }
  const z = g?.zima?.run;
  if (z && z.phase !== 'done') return { skok: gura(z) ? SKOK_U_IGRI[`z_${z.d.kind}`] || SKOK : null, trk: ZIMA_TRK.has(z.d.kind) ? TRK : null };
  if (g?.cuda?.vozi) return { skok: CUDA[g.cuda.v?.m] || null, trk: null };
  if (g?.vlak?.sjedim) return { skok: { ikona: '📯', ime: 'Truba' }, trk: null };
  if (g?.zabava?.run?.id === 'pecanje') return { skok: { ikona: '🎣', ime: 'Povuci' }, trk: null };
  if (g?.swimming) return { skok: null, trk: null }; // u vodi pas samo pliva
  return { skok: SKOK, trk: TRK };
}

let sada = { skok: SKOK, trk: TRK };
/** Gumb za [Skok] onako kako sada piše na zaslonu; za tekstove na mobitelu. */
export const gumbSkoka = () => `gumb ${(sada.skok || SKOK).ikona} ${(sada.skok || SKOK).ime}`;

const upisi = (el, u, ikona) => {
  if (!el) return;
  el.classList.toggle('bezUloge', !u);
  if (!u) return;
  el.querySelector(ikona).textContent = u.ikona;
  el.querySelector('small').textContent = u.ime;
};
/** Zove se svaki kadar; zaslon dira samo kad se uloga promijeni. */
export class UlogeGumba {
  constructor() {
    this.sig = '';
  }
  update(g) {
    const u = ulogeGumba(g);
    const sig = JSON.stringify(u);
    if (sig === this.sig) return;
    this.sig = sig;
    sada = u;
    upisi(document.querySelector('#touchUI .tJump'), u.skok, 'i');
    upisi(document.querySelector('#touchUI .tRun'), u.trk, 'i');
    upisi(document.querySelector('#tipkeHud [data-tipka="gore"]'), u.skok, 'i');
    upisi(document.querySelector('#tipkeHud [data-tipka="brzo"]'), u.trk, 'i');
    // trk koji se više ne vidi (osim kratko, u vodi) ne smije ostati uključen: igrač ga nema čime ugasiti
    if (!u.trk && !g?.swimming && document.body.classList.contains('touchMode')) g?.keys.delete('ShiftLeft');
  }
}
