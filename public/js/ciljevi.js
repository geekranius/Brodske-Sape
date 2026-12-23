// Ciljevi za iskusnog psa: questovi se potroše oko 28. razine, a razina ima 50. Zato „Što sada?”
// (vodic.js) poslije questova predlaže ono što pas još nije prošao ili danas nije igrao: tamnice,
// zajednička događanja i mini igre. Čista logika, bez DOM-a i Three.js.
import { LEVELS, ITEMS, NPC_BY_ID } from './content.js';
import { rastSRazinom, danasnjiDan } from './nagrade.js';
import { nagradaRazine, otkljucano, razinaIzXp, zvijezdeIzXp, ZVIJEZDA_XP } from './napredak-podaci.js';
import { ZABAVA, ZABAVA_IDS } from './zabava-sadrzaj.js';
import { igraDana } from './zabava-logika.js';
import { DOGADANJA, DOG_REGIJE, dogadanjaSada, regijaDog, IGRALISTE } from './dogadanja-podaci.js';
import { PLOCA_BROD } from './gradska-podaci.js';

export const CILJEVI_OD = 10; // niže razine imaju dovoljno questova

const dvije = (n) => String(n).padStart(2, '0');
const isoDan = (d) => `${d.getFullYear()}-${dvije(d.getMonth() + 1)}-${dvije(d.getDate())}`;

/** Gdje se događanje poziva: ploča na Trgu, lik u kraju ili igralište u Divljini. */
function gdjePozvati(v) {
  const lik = NPC_BY_ID[DOGADANJA[v].lik];
  if (lik) return { opis: `Pokreće ga ${lik.name}`, korak: `${lik.name} čeka na tebe: razgovaraj i zaigraj`, x: lik.x, z: lik.z };
  if (regijaDog(v) === 'brod') return { opis: 'Pozovi ga s ploče na Trgu', korak: 'Dođi na Trg pobjede i pozovi događanje s ploče', x: PLOCA_BROD.x, z: PLOCA_BROD.z };
  return { opis: 'Pozovi ga s ploče na igralištu', korak: 'Dođi na igralište i pozovi događanje s ploče', x: IGRALISTE[v].x, z: IGRALISTE[v].z };
}

/**
 * Popis ciljeva, najbolji prvi, iz svake skupine najviše jedan.
 * [{ id, icon, title, opis, korak, xp, kraj, x, z, unutra? }]; tamnice = TAMNICE_SPECS; otkriven(kraj): smije se putovati;
 * samo = id cilja koji se provjerava.
 */
export function ciljevi(progress, { razina, region = 'brod', pos = { x: 0, z: 0 }, tamnice = [], otkriven = () => true, samo = null, sad = new Date() }) {
  const dan = isoDan(sad);
  const danas = progress.igreDanas?.dan === danasnjiDan(sad) ? progress.igreDanas.n || {} : {};
  const rast = rastSRazinom(razina);
  const daljina = (c) => (c.kraj === region ? Math.hypot(c.x - pos.x, c.z - pos.z) : 2000);
  // prvo ono što pas nikad nije prošao, zatim bliže
  const najbolji = (l) => l.filter((c) => (samo ? c.id === samo : otkriven(c.kraj))).sort((a, b) => b.novo - a.novo || daljina(a) - daljina(b))[0];

  const t = najbolji(tamnice.map((s) => {
    const rec = progress.tamnice?.[s.id];
    if (rec?.firstDone && rec.lastDay === dan) return null;
    const novo = !rec?.firstDone;
    const o = s.entrance.out || s.entrance;
    return {
      id: `tamnica:${s.id}`, icon: s.icon || '🗝️', title: s.name, novo, unutra: s.id,
      opis: novo ? 'Ovu tamnicu još nisi do kraja {prošao|prošla}. Na kraju čeka škrinja s opremom.' : 'Današnja škrinja još te čeka.',
      korak: 'Uđi u tamnicu i otvori škrinju',
      xp: novo ? s.rewards.first.xp : Math.round(s.rewards.daily.xp * rast), kraj: s.entrance.region, x: o.x, z: o.z,
    };
  }).filter(Boolean));

  const d = najbolji(DOG_REGIJE.flatMap((r) => dogadanjaSada(sad.getTime(), r)).filter((v) => !danas[`dog_${v}`]).map((v) => ({
    id: `dogadanje:${v}`, icon: DOGADANJA[v].icon, title: DOGADANJA[v].name, novo: !progress.dogadanja?.vrste?.[v],
    opis: `Zajedničko događanje ${DOGADANJA[v].gdje}. ${gdjePozvati(v).opis}, možeš i {sam|sama}.`,
    korak: gdjePozvati(v).korak,
    xp: Math.round(55 * rast), kraj: regijaDog(v), x: gdjePozvati(v).x, z: gdjePozvati(v).z,
  })));

  const dnevna = igraDana(dan);
  const z = najbolji(ZABAVA_IDS.filter((id) => !danas[`zb_${id}`]).map((id) => {
    const m = progress.zabava?.[id]?.m || 0;
    return { id, m };
  }).filter(({ id, m }) => m < 3 || id === dnevna).map(({ id, m }) => ({
    id: `igra:${id}`, icon: ZABAVA[id].icon, title: ZABAVA[id].name, novo: m < 3,
    opis: m < 3 ? `Imaš ${m} od 3 zvjezdice.` : 'Ovo je igra dana.',
    korak: m < 3 ? 'Osvoji još jednu zvjezdicu' : 'Odigraj igru dana',
    xp: Math.round(48 * rast), kraj: ZABAVA[id].region, x: ZABAVA[id].start.x, z: ZABAVA[id].start.z,
  })));

  return [t, d, z].filter(Boolean).sort((a, b) => b.novo - a.novo || b.xp - a.xp);
}

/** Sljedeća razina koja donosi nešto veliko: { razina, jos (XP), sto: [tekst] }. Na vrhu je to zvijezda. */
export function sljedeceVeliko(xp, dogId) {
  const r = razinaIzXp(LEVELS, xp);
  for (let n = r + 1; n <= LEVELS.length; n++) {
    const sto = otkljucano(n, dogId).filter((x) => x.veliko).map((x) => `${x.icon} ${x.text}`);
    const it = ITEMS[nagradaRazine(n).oprema];
    if (it) sto.push(`${it.icon} ${it.name}`);
    if (sto.length) return { razina: n, jos: LEVELS[n - 1].xp - xp, sto };
  }
  if (r < LEVELS.length) return null;
  const z = zvijezdeIzXp(LEVELS, xp);
  return { razina: null, jos: Math.ceil(ZVIJEZDA_XP * (1 - z.pct)), sto: [`🌟 ${z.n + 1}. zvjezdana razina`] };
}
