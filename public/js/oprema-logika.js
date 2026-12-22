// Provjera predmeta koji putuje mrežom (razmjena i pokloni). Čisto, bez DOM-a i Three.js.
// Ukrasi na predmetu (dragulji, rune, ojačanje) ne putuju: dragulji i rune ostaju vlasniku.
import { ITEMS } from './content.js';

// { id } → provjeren predmet ili null
export function cistiPredmet(o) {
  const id = o?.id;
  if (typeof id !== 'string' || !Object.hasOwn(ITEMS, id)) return null;
  return { id, m: {}, ...(o.v ? { v: 1 } : {}) };
}

// samo tvoje: ne može se dati drugom igraču
export function jeVezan(o) {
  return !!(ITEMS[typeof o === 'string' ? o : o?.id]?.vezano || o?.v);
}

// smije li pas nositi predmet; razlozi su tekst za igrača
export function smijeNositi() {
  return { ok: true, razlozi: [] };
}
