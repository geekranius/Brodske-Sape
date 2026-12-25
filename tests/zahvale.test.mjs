// Zahvale pokroviteljima: isključene dok ih autor ne uključi, bez poziva na kupnju, bez podataka o igraču.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { noviD1 } from './pomoc/d1.mjs';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';
import { cistaZahvala, zahvale } from '../cloudflare/src/zahvale.js';

const opt = { skip: await import('node:sqlite').then(() => false, () => 'treba noviji Node 22') };
const DOBRA = { ime: 'Izmišljena trgovina Šapica', tekst: 'Pomaže psima iz skloništa.', tekstEn: 'Helps shelter dogs.', od: '2020-01-01', do: '2099-12-31' };
const H = { json: (o, status = 200) => ({ ...o, status }), readJson: (req) => req.json() };

async function sluzba(ukljuceno) {
  const env = { DB: await noviD1(), ...(ukljuceno === undefined ? {} : { ZAHVALE: ukljuceno }) };
  const zovi = (put, tijelo, admin = true) => {
    const url = new URL('https://igra.test' + put);
    return zahvale(new Request(url, tijelo ? { method: 'POST', body: JSON.stringify(tijelo) } : {}), env, url, H, async () => (admin ? null : { status: 401 }));
  };
  return { env, zovi };
}

test('objavljena igra ima zahvale isključene', () => {
  for (const f of ['wrangler.jsonc', 'wrangler.ugradeno.jsonc']) assert.match(readFileSync(new URL(`../cloudflare/${f}`, import.meta.url), 'utf8'), /"ZAHVALE": "0"/, f);
});

test('dok su isključene, igra ne dobije ništa ni kad je zahvala upisana', opt, async () => {
  for (const v of [undefined, '0']) {
    const s = await sluzba(v);
    const { zahvale: z, ukljuceno } = await s.zovi('/api/admin/zahvale', DOBRA);
    assert.equal(ukljuceno, false);
    assert.equal(z.length, 1);
    assert.deepEqual((await s.zovi('/api/zahvale')).zahvale, []);
    await s.zovi('/api/zahvale/prikaz', { id: z[0].id, mjesto: 'grad' });
    assert.deepEqual((await s.zovi('/api/admin/zahvale')).zahvale[0].prikazi, []);
  }
});

test('uključene: samo one kojima traje rok, broji se samo dnevni zbroj, brisanje vrijedi odmah', opt, async () => {
  const s = await sluzba('1');
  await s.zovi('/api/admin/zahvale', { ...DOBRA, ime: 'Prošla', do: '2020-02-01' });
  await s.zovi('/api/admin/zahvale', { ...DOBRA, ime: 'Buduća', od: '2099-01-01' });
  await s.zovi('/api/admin/zahvale', DOBRA);
  const { zahvale: z } = await s.zovi('/api/zahvale');
  assert.deepEqual(z.map((r) => ({ ...r, id: 0 })), [{ id: 0, ime: DOBRA.ime, tekst: DOBRA.tekst, tekstEn: DOBRA.tekstEn }]);
  for (const mjesto of ['grad', 'grad', 'ucitavanje', 'drugdje']) await s.zovi('/api/zahvale/prikaz', { id: z[0].id, mjesto });
  await s.zovi('/api/zahvale/prikaz', { id: 'nepoznata', mjesto: 'grad' });
  const { results } = await s.env.DB.prepare('SELECT * FROM zahvale_prikazi ORDER BY mjesto').all();
  assert.deepEqual(results.map((r) => [r.zahvala, r.mjesto, r.broj]), [[z[0].id, 'grad', 2], [z[0].id, 'ucitavanje', 1]]);
  await s.zovi('/api/admin/zahvale', { radnja: 'obrisi', id: z[0].id });
  assert.deepEqual((await s.zovi('/api/zahvale')).zahvale, []);
});

test('upisuje samo autor, a tekst ne poziva na kupnju i ne vodi iz igre', opt, async () => {
  const s = await sluzba('1');
  assert.equal((await s.zovi('/api/admin/zahvale', DOBRA, false)).status, 401);
  assert.ok(!cistaZahvala(DOBRA).greska);
  for (const tekst of ['Kupi hranu kod nas', 'Popust za tebe', 'Hrana -20 %', 'www.primjer.test', 'primjer.hr', 'Zovi 0911234567', 'Samo 5 €', 'Naruči odmah', '']) {
    assert.ok(cistaZahvala({ ...DOBRA, tekst }).greska, tekst);
  }
  assert.ok(cistaZahvala({ ...DOBRA, tekstEn: 'Buy now' }).greska);
  assert.ok(cistaZahvala({ ...DOBRA, do: '2019-01-01' }).greska);
  assert.ok(cistaZahvala({ ...DOBRA, od: '2027-02-31' }).greska);
});

test('ploča ne zatvara put na Trgu', async () => {
  const { worlds, js } = await sviSvjetovi();
  const { addPlocaZahvala } = await js('zahvale.js');
  const { PLOCA_ZAHVALA: P } = await js('gradska-podaci.js');
  const w = worlds.brod;
  assert.ok(!w.isBlocked(P.x, P.z, 1.4, 0), 'mjesto je slobodno');
  addPlocaZahvala(w, [DOBRA, DOBRA, DOBRA]);
  assert.ok(w.root.getObjectByName('ploca_zahvala'));
  assert.ok(w.isBlocked(P.x, P.z, 0.42, 0));
  for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) assert.ok(!w.isBlocked(P.x + Math.cos((a * Math.PI) / 4) * 2.3, P.z + Math.sin((a * Math.PI) / 4) * 2.3, 0.42, 0), `oko ploče, smjer ${a}`);
});
