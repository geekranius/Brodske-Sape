// Proba bez računa: novi igrač zaigra odmah, sam, u zasebnom svijetu na svom uređaju.
// Kad napravi račun, napredak iz tog svijeta prijeđe na račun, a svijet se obriše.
import { listWorlds, createWorld, putWorld, deleteWorld } from './worldstore.js';

const imaPsa = (w) => Object.values(w?.progress || {}).some((r) => r?.data);

/** Svijet probe s napretkom, ako ga na ovom uređaju ima. */
export async function svijetProbe() {
  return (await listWorlds()).find((w) => w.proba && imaPsa(w)) || null;
}

/** Svijet za probu: postojeći ili nov. */
export async function pripremiProbu() {
  const w = (await listWorlds()).find((x) => x.proba);
  return w || putWorld({ ...(await createWorld('Proba')), proba: true });
}

export function imeProbe(w) {
  const zadnji = Object.values(w?.progress || {}).sort((a, b) => (b?.updated || 0) - (a?.updated || 0))[0];
  return zadnji?.name || `Gost ${100 + Math.floor(Math.random() * 900)}`;
}

/**
 * Prenesi probu na račun. Psa kojeg račun već igra ne dira: on ostaje u svijetu probe.
 * @param {{ importDog(dogId: string, data: object): Promise }} racun
 * @param {object} psi sažeci pasa s računa
 * @returns {Promise<string[]>} preneseni psi
 */
export async function prenesiProbu(racun, psi) {
  const w = await svijetProbe();
  if (!w) return [];
  const preneseno = [];
  for (const [dogId, red] of Object.entries(w.progress)) {
    if (!red?.data || psi[dogId]?.started || psi[dogId]?.updated) continue;
    await racun.importDog(dogId, red.data);
    preneseno.push(dogId);
    // odmah zapiši: ako idući pas ne prođe, ovaj se ne prenosi ponovno
    delete w.progress[dogId];
    await putWorld(w);
  }
  if (!imaPsa(w)) await deleteWorld(w.id);
  return preneseno;
}
