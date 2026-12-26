// Božićni Zagreb i doček: sve je dostupno, ništa ne stoji u prepreci, a raspored prati hrvatsku ponoć.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const S = await js('zagreb-sadrzaj.js');
const T = await js('zagreb-teren.js');
const D = await js('docek-podaci.js');
const A = await js('advent-podaci.js');
const M = await js('melodije-bozic.js');
const { NPC_BY_ID } = await js('content.js');
const { IMENA_SLIKA, napraviSliku } = await js('dronovi.js');
const { TEME, fraza } = await js('zvuk-podaci.js');
const { staticEntities, uPrepreci } = await js('razmak.js');
const w = worlds.zagreb;
const PONOC = Date.parse('2027-01-01T00:00:00+01:00');

// sve kamo pas može doći pješice od dolaska
const dostupno = (() => {
  const b = w.bounds;
  const pocetak = [Math.round(S.ZG_SPAWN.x), Math.round(S.ZG_SPAWN.z)];
  const red = [pocetak];
  const vid = new Set([pocetak.join()]);
  while (red.length) {
    const [x, z] = red.pop();
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx;
      const Z = z + dz;
      const k = `${X},${Z}`;
      if (vid.has(k) || X < b.minX + 1 || X > b.maxX - 1 || Z < b.minZ + 1 || Z > b.maxZ - 1) continue;
      if (w.isBlocked(X, Z, 0.42, w.groundHeight(X, Z))) continue;
      vid.add(k);
      red.push([X, Z]);
    }
  }
  return (x, z) => {
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (vid.has(`${Math.round(x + dx)},${Math.round(z + dz)}`)) return true;
    return false;
  };
})();

test('do svakog lika, cilja i teleportera u Zagrebu može se doći pješice', () => {
  const svi = staticEntities().filter((e) => e.region === 'zagreb' && Number.isFinite(e.x));
  assert.ok(svi.length > 20);
  for (const e of svi) {
    assert.ok(!uPrepreci(w, e), `${e.id} stoji u prepreci`);
    assert.ok(dostupno(e.x, e.z), `${e.id} nije dostupan`);
  }
  for (const f of S.ZG_FAST_TRAVEL) assert.ok(dostupno(f.x, f.z), f.name);
  S.PORTALI.forEach((p, i) => { const m = S.portalNa(i); assert.ok(dostupno(m.x, m.z + 2), p.id); });
});

test('pravi raspored grada: katedrala je sjeveroistočno, Zrinjevac južno, a Gornji grad na brijegu', () => {
  const { ZG } = T;
  assert.ok(ZG.katedrala.x > ZG.ban.x && ZG.katedrala.z < ZG.ban.z);
  assert.ok(ZG.zrinjevac.z > ZG.cvjetni.z && ZG.kolodvor.z > ZG.zrinjevac.z);
  assert.ok(ZG.marko.x < ZG.kamenita.x && ZG.lotrscak.z > ZG.marko.z);
  const gore = S.ZG_FAST_TRAVEL.map((f) => T.zgTlo(f.x, f.z));
  assert.ok(Math.max(...gore) - T.zgTlo(S.ZG_SPAWN.x, S.ZG_SPAWN.z) > 8, 'Gornji grad je iznad Trga');
});

test('predstava počinje deset minuta prije hrvatske ponoći i otkucava do nule', () => {
  assert.equal(D.ponoc(PONOC - 3600000), PONOC);
  assert.equal(D.ponoc(PONOC + 3600000), PONOC);
  assert.equal(D.novaGodina(PONOC - 5 * 86400000), 2027);
  assert.equal(D.predstava(PONOC - D.PRIJE - 1000)?.vrsta, undefined);
  assert.equal(D.predstava(PONOC - D.PRIJE).vrsta, 'velika');
  assert.equal(D.predstava(PONOC + D.POSLIJE), null);
  assert.equal(D.slikaNeba(PONOC - 9500).slika, 't:10');
  assert.equal(D.slikaNeba(PONOC - 500).slika, 't:1');
  assert.equal(D.slikaNeba(PONOC + 500).slika, 't:SRETNA|NOVA');
  assert.equal(D.predstava(Date.parse('2026-12-28T19:01:00+01:00')).vrsta, 'proba');
  assert.equal(D.predstava(Date.parse('2026-12-28T12:01:00+01:00')), null);
  assert.equal(D.predstava(Date.parse('2027-07-01T20:01:00+02:00')), null, 'ljeti nema dronova');
  assert.equal(D.sljedeca(Date.parse('2027-02-01T20:01:00+01:00')), null);
});

test('svaka slika u programu postoji i sastoji se od stvarnih točaka', () => {
  const imena = new Set();
  for (let t = PONOC - D.PRIJE; t < PONOC + D.POSLIJE; t += 1000) imena.add(D.slikaNeba(t).slika);
  for (let t = 0; t < D.PROBA_MS; t += 1000) imena.add(D.slikaNeba(Date.parse('2026-12-28T19:00:00+01:00') + t).slika);
  for (const x of ['pas', 't:HAPPY|NEW YEAR', 't:2027', 'dvapsa', 'srce']) assert.ok(imena.has(x), x);
  for (const x of imena) {
    assert.ok(x.startsWith('t:') || IMENA_SLIKA.includes(x), x);
    if (!x.startsWith('t:')) assert.ok(napraviSliku(x, 520), x);
  }
});

test('paket za slavlje dobije svatko prije ponoći, a pokvaren zapis ne smeta', () => {
  assert.ok(D.dijeliPaket(PONOC - 1000));
  assert.ok(!D.dijeliPaket(PONOC + 1000));
  for (const s of [null, 5, 'x', { rekviziti: 'x', jela: 3 }, { rekviziti: [1, null] }]) {
    const p = D.popraviDocek(s, PONOC - 1000);
    assert.deepEqual([p.rekviziti, p.jela, p.dobio], [[], [], false]);
  }
  assert.ok(D.popraviDocek({ g: 2026, dobio: true, paket: true }, PONOC - 1000).paket);
  assert.ok(!D.popraviDocek({ g: 2026, dobio: true }, PONOC - 1000).dobio, 'iduće godine dolazi novi paket');
  for (const id of A.POKLON_DOCEKA) assert.ok(A.REKVIZITI[id], id);
  assert.ok(!Object.keys(A.REKVIZITI).some((id) => /petard|vatromet|raket/i.test(id)));
});

test('barem dvadeset blagdanskih melodija, i svaki dio grada ima svoje', () => {
  const ids = Object.keys(TEME).filter((x) => x.startsWith('bz_'));
  assert.ok(ids.length >= 20, String(ids.length));
  assert.equal(new Set(ids.map((id) => JSON.stringify(fraza(id, 0).note.map((n) => [n.m, n.b])))).size, ids.length, 'melodije su različite');
  for (const [k, l] of Object.entries(M.BLAGDANSKI_KVART)) for (const id of l) assert.ok(TEME[id], `${k}: ${id}`);
  const t0 = PONOC - 86400000;
  for (const k of Object.keys(M.BLAGDANSKI_KVART)) {
    const cuje = new Set();
    for (let i = 0; i < 12; i++) cuje.add(M.blagdanskaTema(k, t0 + i * M.SMJENA_S * 1000));
    assert.ok(cuje.size >= Math.min(2, M.BLAGDANSKI_KVART[k].length), k);
  }
});

test('štandovi prodaju postojeću robu, a Brod ima svoje prodavače', () => {
  for (const s of [...Object.values(S.STANDOVI_ZG), ...Object.values(S.STANDOVI_BROD)]) assert.ok(s.x != null && s.z != null);
  assert.ok(A.ADVENT_IDS.length >= 10);
  assert.ok(NPC_BY_ID.zg_brod_ivo && (NPC_BY_ID.zg_brod_ivo.region || 'brod') === 'brod');
});

test('Zagreb je prvi u otvorenom svijetu, kojim god redom krajevi došli', async () => {
  const { skupineKrajeva } = await js('karta-raspored.js');
  const o = skupineKrajeva([{ id: 'divljina' }, { id: 'brod' }, { id: 'zagreb' }]).find((v) => v.id === 'otvoreni');
  assert.deepEqual(o.krajevi.map((r) => r.id), ['zagreb', 'divljina']);
});

test('Worker i package.json nose istu verziju, inače igrači ne dobiju poruku o novoj', async () => {
  const { readFileSync } = await import('node:fs');
  const c = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.equal(c('cloudflare/src/worker.js').match(/const VERZIJA = '([^']+)'/)[1], JSON.parse(c('package.json')).version);
});
