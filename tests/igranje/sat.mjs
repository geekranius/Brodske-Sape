// DAN=2026-12-24T10:00:00+01:00: bot, poslužitelj i stranica misle da je taj trenutak (Božić, događanja po rasporedu…).
// U poslužitelj koji se pokreće zasebno ulazi preko NODE_OPTIONS=--import.
const pomak = process.env.POMAK ? Number(process.env.POMAK) : process.env.DAN ? Date.parse(process.env.DAN) - Date.now() : 0;
if (Number.isNaN(pomak)) throw new Error('DAN nije datum');
process.env.POMAK = String(pomak); // potproces dobije isti pomak, a ne novi

export function pomakni(ms) {
  if (!ms) return;
  const Pravi = Date;
  globalThis.Date = class extends Pravi {
    constructor(...a) { if (a.length) super(...a); else super(Pravi.now() + ms); }
    static now() { return Pravi.now() + ms; }
  };
}
pomakni(pomak);
/** Isto u svakoj stranici preglednika, prije skripti igre. */
export const satStranice = (ctx) => ctx.addInitScript(`(${pomakni})(${pomak})`);
