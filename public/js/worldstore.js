// Svjetovi servera u pregledniku: spremaju se u IndexedDB ovog računala,
// mogu se izvesti u datoteku, uvesti na drugom računalu i sinkronizirati na Google Drive.
import { DOG_IDS } from './hostcore.js';
import { noviKodSobe } from './rtc.js';

const DB_NAME = 'brodske-sape';
const STORE = 'svjetovi';
const FORMAT = 'brodske-sape-svijet';

function randomKey() {
  const b = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

let dbPromise = null;
function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB nije dostupan.'));
    });
  }
  return dbPromise;
}

function tx(mode, fn) {
  return db().then(
    (d) =>
      new Promise((resolve, reject) => {
        const t = d.transaction(STORE, mode);
        const store = t.objectStore(STORE);
        let result;
        Promise.resolve(fn(store)).then((r) => (result = r));
        t.oncomplete = () => resolve(result);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error || new Error('Spremanje prekinuto.'));
      })
  );
}

function reqP(r) {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

// Što trajno stoji u svijetu, a nije napredak jednog psa: gradilišta i čopori. t = zadnja promjena.
export function noviSvijet(s) {
  const dio = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
  const x = dio(s);
  return { ...x, gradilista: dio(x.gradilista), copori: dio(x.copori), t: Number(x.t) || 0 };
}
/** Pri uvozu ostaje novija inačica (cijela: predmet na štandu ne smije postojati u obje). */
export const novijiSvijet = (a, b) => ((b?.t || 0) > (a?.t || 0) ? noviSvijet(b) : noviSvijet(a));

// novi polja uvijek s defaultima, da stari svjetovi rade
function normalize(w) {
  return {
    id: w.id,
    name: String(w.name || 'Moj svijet').slice(0, 40),
    room: w.room || noviKodSobe(),
    hostKey: w.hostKey || randomKey(),
    progress: w.progress && typeof w.progress === 'object' ? w.progress : {},
    svijet: noviSvijet(w.svijet), // gradilišta i čopori ovog svijeta
    created: w.created || Date.now(),
    updated: w.updated || 0,
    drive: w.drive || null, // { fileId, synced }
    // tko smije ući: undefined = nije birano, false = samo s kodom, true = na popisu javnih servera
    javno: typeof w.javno === 'boolean' ? w.javno : undefined,
    javnoIme: String(w.javnoIme || '').slice(0, 30),
    proba: w.proba === true, // igra bez računa (proba.js): samo za ovog igrača, ne nudi se na popisu
    najvise: Number.isInteger(w.najvise) ? w.najvise : 0, // najviše igrača, 0 = prema snazi računala
  };
}

export async function listWorlds() {
  const all = await tx('readonly', (s) => reqP(s.getAll()));
  return (all || []).map(normalize).sort((a, b) => (b.updated || b.created) - (a.updated || a.created));
}

export async function getWorld(id) {
  const w = await tx('readonly', (s) => reqP(s.get(id)));
  return w ? normalize(w) : null;
}

export async function putWorld(w) {
  const n = normalize(w);
  await tx('readwrite', (s) => reqP(s.put(n)));
  return n;
}

export async function deleteWorld(id) {
  await tx('readwrite', (s) => reqP(s.delete(id)));
}

export async function createWorld(name = 'Moj svijet') {
  return putWorld({ id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, created: Date.now() });
}

// Spoji dva napretka: za svakog psa ostaje noviji zapis.
export function mergeProgress(a, b) {
  const out = { ...(a || {}) };
  for (const [dog, row] of Object.entries(b || {})) {
    if (!DOG_IDS.includes(dog) || !row || typeof row !== 'object') continue;
    if (!out[dog] || (row.updated || 0) > (out[dog].updated || 0)) out[dog] = row;
  }
  return out;
}

export function worldUpdated(progress) {
  return Math.max(0, ...Object.values(progress || {}).map((r) => r?.updated || 0));
}

export function exportJson(w) {
  return JSON.stringify(
    { format: FORMAT, v: 1, name: w.name, room: w.room, hostKey: w.hostKey, progress: w.progress, svijet: w.svijet, updated: w.updated, exported: Date.now() },
    null,
    1
  );
}

export function downloadWorld(w) {
  const blob = new Blob([exportJson(w)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const safe = w.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'svijet';
  a.download = `Brodske sape - ${safe}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// Prima izvoz svijeta ili progress.json s Node servera (data/progress.json).
export function parseWorldFile(text) {
  let j;
  try {
    j = JSON.parse(text);
  } catch {
    throw new Error('Datoteka nije ispravan JSON.');
  }
  if (j && j.format === FORMAT && j.progress) {
    return { name: j.name, room: j.room, hostKey: j.hostKey, progress: mergeProgress({}, j.progress), svijet: noviSvijet(j.svijet) };
  }
  if (j && typeof j === 'object' && Object.keys(j).length && Object.keys(j).every((k) => DOG_IDS.includes(k))) {
    return { name: 'Uvezeno sa servera', progress: mergeProgress({}, j) };
  }
  throw new Error('Ovo nije spremljeni svijet Brodskih šapa.');
}

export async function importWorld(text, intoId = null) {
  const parsed = parseWorldFile(text);
  if (intoId) {
    const w = await getWorld(intoId);
    if (w) {
      w.progress = mergeProgress(w.progress, parsed.progress);
      w.svijet = novijiSvijet(w.svijet, parsed.svijet);
      w.updated = worldUpdated(w.progress);
      return putWorld(w);
    }
  }
  const existing = parsed.room ? (await listWorlds()).find((w) => w.room === parsed.room && w.hostKey === parsed.hostKey) : null;
  if (existing) {
    existing.progress = mergeProgress(existing.progress, parsed.progress);
    existing.svijet = novijiSvijet(existing.svijet, parsed.svijet);
    existing.updated = worldUpdated(existing.progress);
    return putWorld(existing);
  }
  return putWorld({
    id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: parsed.name || 'Uvezeni svijet',
    room: parsed.room,
    hostKey: parsed.hostKey,
    progress: parsed.progress,
    updated: worldUpdated(parsed.progress),
  });
}
