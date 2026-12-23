// Igra bez računa: napredak probe prelazi na račun, a napredak koji račun već ima ostaje netaknut.
import test from 'node:test';
import assert from 'node:assert/strict';

// IndexedDB u memoriji: koliko worldstore.js treba
const red = new Map();
const zahtjev = (v) => {
  const r = {};
  queueMicrotask(() => ((r.result = v), r.onsuccess?.()));
  return r;
};
const spremiste = {
  getAll: () => zahtjev([...red.values()].map((w) => structuredClone(w))),
  get: (id) => zahtjev(structuredClone(red.get(id))),
  put: (w) => (red.set(w.id, structuredClone(w)), zahtjev(w.id)),
  delete: (id) => (red.delete(id), zahtjev()),
};
globalThis.indexedDB = {
  open: () => zahtjev({
    transaction: () => {
      const t = { objectStore: () => spremiste };
      setTimeout(() => t.oncomplete?.(), 1);
      return t;
    },
  }),
};
const { pripremiProbu, prenesiProbu, svijetProbe, imeProbe } = await import('../public/js/proba.js');
const { putWorld, listWorlds, createWorld } = await import('../public/js/worldstore.js');

const spremi = async (psi) => {
  const w = await pripremiProbu();
  for (const [id, xp] of Object.entries(psi)) w.progress[id] = { name: 'Gost 123', data: { xp }, updated: xp };
  return putWorld(w);
};
const racun = (padne = '') => {
  const na = {};
  return { na, importDog: async (id, data) => { if (id === padne) throw new Error('mreža'); na[id] = data.xp; } };
};

test('proba: jedan svijet na uređaju, odvojen od ostalih, s istim imenom igrača', async () => {
  const moj = await createWorld('Moj svijet');
  const a = await pripremiProbu();
  assert.equal((await pripremiProbu()).id, a.id);
  assert.notEqual(a.id, moj.id);
  assert.equal(await svijetProbe(), null, 'prazna proba se ne nudi za nastavak');
  assert.match(imeProbe(a), /^Gost \d{3}$/);
  await spremi({ roxy: 40 });
  assert.equal(imeProbe(await svijetProbe()), 'Gost 123');
});

test('proba: napredak prelazi na nov račun, a svijet probe nestaje', async () => {
  await spremi({ roxy: 40, mo: 10 });
  const r = racun();
  assert.deepEqual((await prenesiProbu(r, {})).sort(), ['mo', 'roxy']);
  assert.deepEqual(r.na, { roxy: 40, mo: 10 });
  assert.equal(await svijetProbe(), null);
  assert.deepEqual((await listWorlds()).map((w) => w.name), ['Moj svijet']);
  assert.deepEqual(await prenesiProbu(r, {}), [], 'drugi put nema što');
});

test('proba: psa kojeg račun već igra ne prepisuje', async () => {
  await spremi({ roxy: 40, mo: 10, balto: 5 });
  const r = racun();
  assert.deepEqual(await prenesiProbu(r, { roxy: { started: true }, balto: { updated: 5 } }), ['mo']);
  assert.deepEqual(r.na, { mo: 10 });
  assert.deepEqual(Object.keys((await svijetProbe()).progress).sort(), ['balto', 'roxy']);
});

test('proba: prekid usred prijenosa ništa ne gubi i ne šalje dvaput', async () => {
  await spremi({ roxy: 40, mo: 10, balto: 5 });
  await assert.rejects(prenesiProbu(racun('mo'), {}));
  const ostalo = Object.keys((await svijetProbe()).progress);
  assert.ok(ostalo.includes('mo'));
  const r = racun();
  await prenesiProbu(r, {});
  assert.deepEqual(Object.keys(r.na).sort(), ostalo.sort());
  assert.equal(await svijetProbe(), null);
});
