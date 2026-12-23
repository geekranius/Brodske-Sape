// Oslonac: gradnja ne lebdi i ne ide beskonačno u visinu, a ono što već stoji ostaje.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../public/js/gradnja-logika.js';
import { zastoPada, stojiNa, NAJVISE_KATOVA } from '../public/js/oslonac.js';
import { mjestoOslonca, komad, oznakaKomada } from '../public/js/copor-teren.js';
import { praznoTlo, pisiTlo, otvoriTlo, stupciPolja, kocka, mozeKocka, pomakniKocke, postaviKocku } from '../public/js/tlo-parcele.js';

const P = (x, z) => z * 16 + x;
const dio = (id, x, z, l = 0, r = 0, s = 0) => ({ id, c: P(x, z), l, r, m: 'drvo', s });
const mj = (dijelovi, t = null) => [{ dijelovi, t }];
const stoji = (dijelovi, d, t) => zastoPada(mj(dijelovi, t), d) === null;
/** Gradi redom i traži da svaki dio smije. */
function sagradi(popis) {
  const out = [];
  for (const d of popis) {
    assert.equal(zastoPada(mj(out), d), null, `${d.id} ${d.c % 16},${d.c >> 4} kat ${d.l}`);
    out.push(d);
  }
  return out;
}

test('u zraku se ne gradi, na tlu i na zidu da', () => {
  for (const id of ['pod', 'zid', 'blok', 'krov', 'stup', 'kocka', 'stepenice', 'baklja', 'stol']) {
    assert.ok(stoji([], dio(id, 5, 5)), `${id} na tlu`);
    assert.ok(!stoji([], dio(id, 5, 5, 1)), `${id} u zraku`);
    assert.ok(!stoji([dio('blok', 9, 9)], dio(id, 5, 5, 1)), `${id} daleko od gradnje`);
  }
  assert.ok(!stoji([], dio('kocka', 5, 5, 0, 0, 8)), 'kocka metar iznad tla');
  assert.ok(stoji([dio('kocka', 5, 5)], dio('kocka', 5, 5, 0, 0, 8)));
});

test('obična kuća na kat gradi se bez zapreke', () => {
  const kuca = [];
  for (const l of [0, 1]) {
    for (let x = 4; x < 8; x++) for (let z = 4; z < 8; z++) kuca.push(dio('pod', x, z, l));
    kuca.sort((a, b) => a.l - b.l);
    for (let i = 4; i < 8; i++) kuca.push(dio(i === 5 ? 'vrata' : 'zid', i, 4, l, 0), dio('prozor', i, 7, l, 2), dio('zid', 4, i, l, 3), dio('zid', 7, i, l, 1));
  }
  // na katu pod ide od zida prema sredini
  kuca.sort((a, b) => a.l - b.l || (a.id === 'pod' ? 0 : 1) - (b.id === 'pod' ? 0 : 1) || Number([5, 6].includes(a.c % 16) && [5, 6].includes(a.c >> 4)) - Number([5, 6].includes(b.c % 16) && [5, 6].includes(b.c >> 4)));
  for (let x = 4; x < 8; x++) for (let z = 4; z < 8; z++) kuca.push(dio('krov', x, z, 2, z < 6 ? 0 : 2));
  const krov = kuca.splice(-16).sort((a, b) => Number([5, 6].includes(a.c % 16) && [5, 6].includes(a.c >> 4)) - Number([5, 6].includes(b.c % 16) && [5, 6].includes(b.c >> 4)));
  const sve = sagradi([...kuca, ...krov, dio('sanduk', 5, 5, 1), dio('stepenice', 6, 6, 1)]);
  assert.match(zastoPada(mj(sve), dio('sanduk', 9, 9, 1)), /lebdjeti/);
});

test('balkon smije stršati tri polja, a sa stupom dalje', () => {
  const g = sagradi([dio('blok', 2, 2), dio('pod', 2, 2, 1), dio('pod', 3, 2, 1), dio('pod', 4, 2, 1), dio('pod', 5, 2, 1)]);
  assert.match(zastoPada(mj(g), dio('pod', 6, 2, 1)), /oslonca/);
  // ni zid gore ne produži doseg
  g.push(dio('zid', 5, 2, 1, 1));
  assert.ok(!stoji(g, dio('pod', 6, 2, 2)));
  g.push(dio('stup', 6, 2, 0));
  assert.ok(stoji(g, dio('pod', 6, 2, 1)));
});

test('dio koji nosi gradnju ne ruši se prije onoga gore, ali se sve može srušiti odozgo', () => {
  const g = sagradi([dio('stup', 2, 2), dio('pod', 2, 2, 1), dio('zid', 2, 2, 1, 0), dio('baklja', 2, 2, 1)]);
  assert.deepEqual(stojiNa(mj(g), g[0]).map((d) => d.id).sort(), ['baklja', 'pod', 'zid']);
  assert.deepEqual(stojiNa(mj(g), g[3]), []);
  while (g.length) {
    const i = g.findLastIndex((d) => !stojiNa(mj(g), d).length);
    assert.ok(i >= 0);
    g.splice(i, 1);
  }
  // stara gradnja u zraku ostaje i smije se rušiti bilo kojim redom
  const stara = [dio('pod', 9, 9, 5), dio('zid', 9, 9, 5, 1)];
  for (const d of stara) assert.deepEqual(stojiNa(mj(stara), d), []);
  const st = L.popraviStanje({ dijelovi: [...stara, dio('blok', 1, 1, 15)] });
  assert.equal(st.dijelovi.length, 3, 'spremljeno se ne briše');
});

test('visina: najviše deset katova, a na brdu do 30 m', () => {
  const st = L.novoStanje();
  st.res = { daska: 999 };
  const moze = (l) => L.mozePostaviti(st, { id: 'blok', c: 20, l, r: 0, m: 'drvo' }, { level: 20 });
  for (let l = 0; l < NAJVISE_KATOVA; l++) {
    assert.equal(moze(l), null, `kat ${l + 1}`);
    st.dijelovi.push({ id: 'blok', c: 20, l, r: 0, m: 'drvo' });
  }
  assert.match(moze(NAJVISE_KATOVA), /Najviše 10 katova/);
  const h = praznoTlo();
  h.fill(15);
  const brdo = { ...L.novoStanje(), res: { daska: 999 }, tlo: pisiTlo(h) };
  for (let l = 0; l < 7; l++) brdo.dijelovi.push({ id: 'blok', c: 20, l, r: 0, m: 'drvo' });
  assert.match(L.mozePostaviti(brdo, { id: 'blok', c: 20, l: 7, r: 0, m: 'drvo' }, { level: 20 }), /Previsoko/);
});

test('zemlja: podrum ispod kuće ostaje, a brdo sa strane drži gradnju', () => {
  const h = praznoTlo();
  for (const i of stupciPolja(P(5, 5))) h[i] = -4;
  const t = otvoriTlo({ tlo: pisiTlo(h), baze: { [P(5, 5)]: 0 }, voda: [], dijelovi: [] });
  assert.ok(stoji([], dio('pod', 5, 5), t), 'pod iznad podruma drži se ruba');
  for (const i of stupciPolja(P(9, 9))) h[i] = 2;
  const t2 = otvoriTlo({ tlo: pisiTlo(h), baze: {}, voda: [], dijelovi: [] });
  assert.ok(stoji([], dio('pod', 10, 9, 1), t2), 'most s brda');
  assert.ok(!stoji([], dio('pod', 12, 9, 1), t2));
});

test('čopor: krov se nastavlja preko ruba gradilišta na prošireni dio', () => {
  const plot = 6;
  const k = komad(oznakaKomada(plot, 1));
  const prazno = { tlo: '', baze: {}, voda: [] };
  const gl = mjestoOslonca(plot, null, { ...prazno, dijelovi: [dio('blok', 15, 5), dio('pod', 15, 5, 1)] });
  const kom = mjestoOslonca(k.id, k, { ...prazno, dijelovi: [] });
  assert.equal(zastoPada([kom, gl], dio('pod', 0, 5, 1)), null);
  assert.ok(zastoPada([kom, gl], dio('pod', 0, 9, 1)));
  assert.equal(zastoPada([kom, gl], dio('zid', 0, 9)), null, 'na tlu');
});

test('na ravni krov (terasu) idu stol i ograda', () => {
  const g = sagradi([dio('blok', 3, 3), dio('krov_ravni', 3, 3, 1), dio('stol', 3, 3, 1), dio('ograda', 3, 3, 1, 2)]);
  assert.ok(L.slobodno(L.zauzetaMjesta(g.slice(0, 2)), 'stol', P(3, 3), 1, 0));
});

test('puna parcela: provjera je dovoljno brza za svaki kadar', () => {
  const g = [];
  for (let i = 0; i < 1000; i++) g.push(dio('pod', i % 16, (i >> 4) % 16, 0), ...(i % 4 ? [] : [dio('stup', i % 16, (i >> 4) % 16, 0)]));
  g.length = 1000;
  const m = mj(g);
  zastoPada(m, dio('pod', 1, 1, 1));
  const t = performance.now();
  for (let i = 0; i < 50; i++) zastoPada(m, dio('pod', 1, 1, 1));
  assert.ok((performance.now() - t) / 50 < 8);
});

test('kopanje: podrum smije, a zadnja zemlja koja nosi kuću ostaje', () => {
  const kuca = [];
  for (let x = 5; x < 9; x++) for (let z = 5; z < 9; z++) kuca.push(dio('pod', x, z));
  for (let i = 5; i < 9; i++) kuca.push(dio('zid', i, 5, 0, 0), dio('zid', i, 8, 0, 2));
  const st = { tlo: '', baze: {}, voda: [], dijelovi: kuca, res: {} };
  const iskopaj = (x, z) => stupciPolja(P(x, z)).map((i) => pomakniKocke(st, [kocka(i, -1)], -1).length).reduce((a, b) => a + b);
  for (let x = 5; x < 9; x++) for (let z = 5; z < 9; z++) assert.equal(iskopaj(x, z), 4, `podrum ${x},${z}`);
  // zemlja oko kuće: sve se ne može maknuti, jer bi kuća ostala u zraku
  let ostalo = 0;
  for (let k = 4; k < 10; k++) for (const [x, z] of [[k, 4], [k, 9], [4, k], [9, k]]) iskopaj(x, z);
  const t = otvoriTlo(st);
  for (let i = 0; i < 1024; i++) if (t.h[i] === 0 && /drži gradnju/.test(mozeKocka(t, i, -1, -1) || '')) ostalo++;
  assert.ok(ostalo >= 1, 'zadnja zemlja se ne da iskopati');
  for (const d of kuca) assert.equal(zastoPada([{ dijelovi: kuca.filter((x) => x !== d), t }], d), null);
});

test('kopanje: tunel pod stupom traži drugi oslonac, a kocka koja viri nosi', () => {
  const h = praznoTlo();
  for (const i of stupciPolja(P(3, 3))) h[i] = 3;
  const st = { tlo: pisiTlo(h), baze: { [P(3, 3)]: 3 }, voda: [], dijelovi: [dio('stup', 3, 3)], res: {} };
  const s = stupciPolja(P(3, 3));
  assert.equal(pomakniKocke(st, s.map((i) => kocka(i, 2)), -1).length, 3, 'četvrti stupac brda drži stup');
  assert.equal(pomakniKocke(st, [kocka(s[3], 0), kocka(s[3], 1)], -1).length, 2, 'ispod kocke koja nosi smije tunel');
  const g = praznoTlo();
  postaviKocku(g, s[0], 5, true);
  const t = { h: g, baze: { [P(3, 3)]: 6 }, mokro: null };
  assert.ok(stoji([], dio('pod', 3, 3), t));
});

test('kopanje: što je već lebdjelo ne brani zemlju', () => {
  const st = { tlo: '', baze: {}, voda: [], dijelovi: [dio('blok', 5, 5, 6)], res: {} };
  assert.equal(stupciPolja(P(5, 5)).filter((i) => pomakniKocke(st, [kocka(i, -1)], -1).length).length, 4);
});
