// Ništa u igri se ne smije preklapati ni skrivati: likovi, škrinje, kosti, poslastice, životinje
// i ciljevi questova ne stoje u zgradama, ogradama, stablima, ispod krošnji ni jedni na drugima,
// a oznaka !/?/★ iznad lika se uvijek vidi. Test gradi sve svjetove kao igra i provjerava svaku
// stvar iz razmak.js. Kad dodaješ lik ili predmet, ovaj test ti kaže ako je na krivom mjestu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { THREE, worlds, js } = await sviSvjetovi();
const { staticEntities, uPrepreci, preblizu, markerYOf, RAZMAK } = await js('razmak.js');
const sve = staticEntities();
const opis = (e) => `[${e.region}] ${e.kind} ${e.id} (${+e.x.toFixed(2)}, ${+e.z.toFixed(2)})`;
const popis = (l) => `\n  ${l.join('\n  ')}\n`;

// vidljivi predmeti svijeta (kuće, stabla, krošnje, klupe, stupovi…) kao kutije u prostoru
const box = new THREE.Box3();
function predmeti(world, maxSize) {
  const out = [];
  world.root.updateMatrixWorld(true);
  world.root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.razmakIgnore) return;
    for (let p = o; p && p !== world.root; p = p.parent) if (!p.visible) return;
    box.setFromObject(o);
    if (box.max.x - box.min.x > maxSize || box.max.z - box.min.z > maxSize) return; // tlo, voda, ceste
    out.push({ o, b: box.clone() });
  });
  return out;
}
const PRIZEMNI = Object.fromEntries(Object.entries(worlds).map(([id, w]) => [id, predmeti(w, 14).filter(({ b }) => b.max.y - b.min.y >= 0.25 && b.max.y >= 0.35 && b.min.y <= 1.6)]));
const SVI = Object.fromEntries(Object.entries(worlds).map(([id, w]) => [id, predmeti(w, 30)]));
const ime = (p) => `${p.o.name || p.o.geometry?.type} [${p.b.min.x.toFixed(1)}..${p.b.max.x.toFixed(1)}, ${p.b.min.z.toFixed(1)}..${p.b.max.z.toFixed(1)}]`;

test('svaka stvar ima svoj svijet', () => {
  const bez = sve.filter((e) => !worlds[e.region]).map(opis);
  assert.deepEqual(bez, []);
});

test('ništa ne stoji u zgradi, ogradi, stablu ni zidu', () => {
  const lose = [];
  for (const e of sve) {
    const c = uPrepreci(worlds[e.region], e);
    if (c) lose.push(`${opis(e)} je u prepreci ${c.kind || c.type} oko (${c.cx.toFixed(1)}, ${c.cz.toFixed(1)})`);
  }
  assert.equal(lose.length, 0, `Pomakni u content.js:${popis(lose)}`);
});

test('ništa ne stoji u vodi (osim ciljeva u vodi)', () => {
  const lose = sve.filter((e) => !e.kind.startsWith('cilj') && e.kind !== 'trag' && worlds[e.region].isWater?.(e.x, e.z)).map(opis);
  assert.equal(lose.length, 0, `U vodi:${popis(lose)}`);
});

test('nijedna stvar nije na drugoj (lik, škrinja, kost, poslastica, cilj)', () => {
  const lose = preblizu(sve).map(({ a, b, d }) => `${opis(a)} ↔ ${opis(b)}: ${d.toFixed(2)} m (treba ${(a.r + b.r + RAZMAK).toFixed(2)})`);
  assert.equal(lose.length, 0, `Razmakni:${popis(lose)}`);
});

test('nijedna stvar nije u predmetu svijeta niti ispod krošnje', () => {
  const lose = [];
  for (const e of sve) {
    if (e.soft) continue;
    const gy = worlds[e.region].groundHeight(e.x, e.z) + (e.y || 0);
    for (const p of PRIZEMNI[e.region]) {
      const { b } = p;
      if (b.max.y <= gy + 0.05 || b.min.y > gy + 1.6) continue; // ispod nogu (tlo, klupa na kojoj sjedi) ili visoko gore
      const dx = Math.max(b.min.x - e.x, 0, e.x - b.max.x);
      const dz = Math.max(b.min.z - e.z, 0, e.z - b.max.z);
      if (Math.hypot(dx, dz) < e.r * 0.8) {
        lose.push(`${opis(e)} ↔ ${ime(p)}`);
        break;
      }
    }
  }
  assert.equal(lose.length, 0, `Skriveno ili u predmetu:${popis(lose)}`);
});

test('oznaka iznad svakog lika se vidi (nije u krošnji ni krovu)', () => {
  const lose = [];
  for (const e of sve) {
    if (!e.npc) continue;
    const y = worlds[e.region].groundHeight(e.x, e.z) + markerYOf(e.npc) + (e.y || 0);
    const p = SVI[e.region].find(({ b }) => e.x > b.min.x - 0.3 && e.x < b.max.x + 0.3 && e.z > b.min.z - 0.3 && e.z < b.max.z + 0.3 && y + 0.4 > b.min.y && y - 0.4 < b.max.y);
    if (p) lose.push(`${opis(e)}: oznaka na ${y.toFixed(1)} m je u ${ime(p)}`);
  }
  assert.equal(lose.length, 0, `Oznaka se ne vidi:${popis(lose)}`);
});
