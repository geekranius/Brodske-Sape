// Kopanje i dizanje zemlje na parceli (kocke od 1 m): pravila, voda, podrum, vraćanje, stari
// domovi, ciljanje i svijet (tlo bez rupa, sudari, izlazak iz rupe).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const K = await js('tlo-parcele.js');
const L = await js('gradnja-logika.js');
const T = await js('divljina-teren.js');
const { zemljaGeo } = await js('tlo-kocke.js');
const { BEZ_ZEMLJE } = await js('physics.js');
const W = worlds.divljina;
const i = (x, z) => K.stupac(x, z);
const h = (st, x, z) => K.citajTlo(st.tlo)[i(x, z)];
const puta = (st, popis, smjer, n) => {
  for (let k = 0; k < n; k++) K.pomakniStupce(st, popis, smjer);
};
const polje = (c) => K.stupciPolja(c);

test('kocka se makne i vrati, a kopanje ne traži ništa', () => {
  const st = L.novoStanje();
  assert.deepEqual(K.pomakniStupce(st, [i(5, 6)], -1), [i(5, 6)]);
  assert.equal(h(st, 5, 6), -1);
  assert.equal(st.res.zemlja, 1);
  K.pomakniStupce(st, [i(5, 6)], 1);
  assert.equal(st.tlo, '', 'ravna parcela nema zapisa');
  assert.equal(st.res.zemlja, 1, 'dodavanje ne troši zemlju');
  K.pomakniStupce(st, [i(5, 6)], 1);
  assert.equal(h(st, 5, 6), 1);
  puta(st, [i(0, 0)], -1, 40);
  assert.equal(st.res.zemlja, 1 + -K.DNO, 'zemlja se daje po kocki');
  puta(st, K.zahvat(K.citajTlo(st.tlo), i(20, 20), -10, -1, 3), -1, 10);
  assert.equal(st.res.zemlja, K.ZEMLJE_NAJVISE, 'torba se ne zatrpa zemljom');
});

test('granice: 10 m u dubinu, 15 m u visinu, samo vlastita parcela', () => {
  const st = L.novoStanje();
  puta(st, [i(1, 1)], -1, 30);
  puta(st, [i(3, 3)], 1, 30);
  assert.equal(h(st, 1, 1), -10);
  assert.equal(h(st, 3, 3), 15);
  const t = K.otvoriTlo(st);
  assert.match(K.mozeStupac(t, i(1, 1), -1), /stijena/);
  assert.match(K.mozeStupac(t, i(3, 3), 1), /odronilo/);
  assert.match(K.mozeStupac(t, -1, -1), /tvojoj parceli/);
  assert.equal(i(32, 0), -1);
  assert.equal(i(-1, 5), -1);
});

test('3 × 3 ravna tlo: ne produbljuje ono što je već na toj visini', () => {
  const st = L.novoStanje();
  K.pomakniStupce(st, [i(10, 10)], -1);
  const z = K.zahvat(K.citajTlo(st.tlo), i(10, 10), -1, -1, 3);
  assert.equal(z.length, 8);
  K.pomakniStupce(st, z, -1);
  for (let a = 9; a < 12; a++) for (let b = 9; b < 12; b++) assert.equal(h(st, a, b), -1);
  assert.equal(K.zahvat(K.praznoTlo(), i(0, 0), -1, -1, 3).length, 4, 'uz rub samo ono što je na parceli');
});

test('voda se razlije po cijeloj rupi, a kanta je pokupi', () => {
  const st = L.novoStanje();
  const c = 5 * K.P2 + 5;
  assert.match(K.mozeVodu(st, c), /Kanta je prazna/);
  st.kanta = true;
  assert.match(K.mozeVodu(st, c), /iskopaj/);
  K.pomakniStupce(st, [...polje(c), ...polje(c + 1), ...polje(c + 2)], -1);
  K.pomakniStupce(st, polje(0), -1); // odvojena rupa ostaje suha
  assert.equal(K.mozeVodu(st, c), null);
  assert.equal(K.vodaIzKante(st, c), true);
  assert.equal(st.kanta, false);
  const mokro = () => K.otvoriTlo(st).mokro.reduce((a, b) => a + b, 0);
  assert.equal(mokro(), 12);
  K.pomakniStupce(st, [i(16, 10)], -1); // kopanje uz bazen ga proširi
  assert.equal(mokro(), 13);
  K.pomakniStupce(st, polje(c), 1); // zatrpan je izvor: ostatak ostaje pun
  assert.equal(mokro(), 9);
  assert.equal(K.vodaIzKante(st, c + 2), false);
  assert.equal(st.kanta, true);
  assert.equal(mokro(), 0);
});

test('podrum: ispod poda se kopa i kuća ostaje gdje je, ispod gredice ne', () => {
  const st = L.novoStanje();
  const c = 40;
  st.dijelovi.push({ id: 'pod', c, l: 0, r: 0, m: 'drvo' });
  puta(st, polje(c), -1, 3);
  assert.equal(K.citajTlo(st.tlo)[polje(c)[0]], -3);
  const t = K.otvoriTlo(st);
  assert.equal(K.bazaPolja(t.h, t.baze, t.mokro, c), 0);
  assert.equal(K.mozeStupac(t, polje(c)[0], 1), null, 'podrum se smije zatrpati');
  puta(st, polje(c), 1, 9);
  assert.equal(st.tlo, '', 'ali ne preko poda');
  st.dijelovi.push({ id: 'gredica', c: 80, l: 0, r: 0 });
  assert.match(K.mozeStupac(K.otvoriTlo(st), polje(80)[0], -1), /Prvo to sruši/);
  st.dijelovi.length = 0;
  K.ocistiBaze(st);
  assert.deepEqual(st.baze, {});
});

test('gradnja na brdu pamti visinu', () => {
  const st = L.novoStanje();
  puta(st, polje(7), 1, 4);
  K.zapamtiBazu(st, 7);
  assert.equal(st.baze[7], 4);
});

test('vrati: potez se poništi, bazen se opet napuni, a gradnja ostaje čitava', () => {
  const st = L.novoStanje();
  const c = 100;
  K.pomakniStupce(st, polje(c), -1);
  st.kanta = true;
  K.vodaIzKante(st, c);
  const prije = { tlo: st.tlo, voda: [...st.voda] };
  K.pomakniStupce(st, polje(c), 1);
  assert.deepEqual(st.voda, []);
  K.vratiTlo(st, { ...prije, poslije: String(st.voda) });
  assert.equal(st.tlo, prije.tlo);
  assert.deepEqual(st.voda, prije.voda);
  // snimka cijele zemlje za povijest
  const s = JSON.parse(JSON.stringify(K.snimiZemlju(st)));
  puta(st, polje(3), 1, 2);
  K.postaviZemlju(st, s);
  assert.deepEqual(K.snimiZemlju(st), s);
  K.postaviZemlju(st, { tlo: 'x', baze: { a: 1 }, voda: ['b', 9999] });
  assert.deepEqual(K.snimiZemlju(st), { tlo: '', baze: {}, voda: [] });
});

test('zapis: ide mrežom i u napredak, a loš se odbaci', () => {
  const st = L.novoStanje();
  puta(st, [i(4, 9)], -1, 10);
  puta(st, [i(30, 31)], 1, 15);
  assert.equal(st.tlo.length, 1024);
  assert.equal(L.rasklopi(JSON.parse(JSON.stringify(L.sazmi(st)))).tlo, st.tlo);
  const p = L.popraviStanje(JSON.parse(JSON.stringify(st)));
  assert.equal(p.tlo, st.tlo);
  assert.equal(L.popraviStanje({ tlo: 'k'.repeat(1023) + '<' }).tlo, '');
});

test('stari dom: brda i rupe od lopate postanu kocke, kuća ostane na svojoj visini', () => {
  const teren = {};
  const v = (x, z) => z * 17 + x;
  for (const [x, z] of [[2, 2], [3, 2], [2, 3], [3, 3]]) teren[v(x, z)] = -4; // 2 m duboko
  for (const [x, z] of [[8, 8], [9, 8], [8, 9], [9, 9]]) teren[v(x, z)] = 4;
  const kuca = 8 * 16 + 8;
  const st = L.popraviStanje({ teren, voda: [2 * 16 + 2], dijelovi: [{ id: 'pod', c: kuca, l: 0, r: 0, m: 'drvo' }] });
  assert.equal(h(st, 5, 5), -2);
  assert.equal(h(st, 17, 17), 2);
  assert.equal(st.baze[kuca], 2);
  assert.ok(K.otvoriTlo(st).mokro[i(5, 5)]);
  const jos = L.popraviStanje(JSON.parse(JSON.stringify(st)));
  assert.equal(jos.tlo, st.tlo, 'pretvara se samo jednom');
});

test('ciljanje: vrh, bok i dno rupe', () => {
  const t = K.praznoTlo();
  t[i(10, 10)] = 3;
  t[i(5, 5)] = -4;
  const gore = K.zrakaTla(t, { x: 10.5, y: 9, z: 10.5 }, { x: 0, y: -1, z: 0 });
  assert.deepEqual([gore.i, gore.n, gore.y], [i(10, 10), [0, 0], 3]);
  const bok = K.zrakaTla(t, { x: 4.5, y: 1.5, z: 10.5 }, { x: 1, y: 0, z: 0 });
  assert.deepEqual([bok.i, bok.n, bok.x], [i(10, 10), [-1, 0], 10]);
  const dno = K.zrakaTla(t, { x: 5.5, y: 6, z: 5.5 }, { x: 0, y: -1, z: 0 });
  assert.deepEqual([dno.i, dno.y], [i(5, 5), -4]);
  assert.equal(K.zrakaTla(t, { x: 5, y: 6, z: 5 }, { x: 0, y: 1, z: 0 }), null);
});

test('mreža kocaka je zatvorena: svaki vodoravni i okomiti dio pokriven je točno jednom', () => {
  const t = K.praznoTlo();
  for (let k = 0; k < 400; k++) t[(k * 7919) % 1024] = ((k * 31) % 26) - 10;
  const g = zemljaGeo({ x0: 0, z0: 0 }, 0, t, (x, z, c) => c.setRGB(0.2, 0.5, 0.1));
  const p = g.attributes.position.array;
  const n = g.attributes.normal.array;
  const id = g.index.array;
  let gore = 0;
  let strane = 0;
  for (let k = 0; k < id.length; k += 3) {
    const [a, b, c] = [id[k] * 3, id[k + 1] * 3, id[k + 2] * 3];
    const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
    const v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
    const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const s = (x[0] * n[a] + x[1] * n[a + 1] + x[2] * n[a + 2]) / 2;
    assert.ok(s > 0, 'trokut gleda na pravu stranu');
    if (n[a + 1]) gore += s;
    else strane += s;
  }
  let treba = 0;
  const vis = (x, z) => (i(x, z) < 0 ? 0 : t[i(x, z)]);
  for (let z = -1; z < 32; z++) for (let x = -1; x < 32; x++) {
    if (z >= 0) treba += Math.abs(vis(x, z) - vis(x + 1, z));
    if (x >= 0) treba += Math.abs(vis(x, z) - vis(x, z + 1));
  }
  assert.ok(Math.abs(gore - 1024) < 0.01);
  assert.ok(Math.abs(strane - treba) < 0.01, `${strane} umjesto ${treba}`);
});

test('svijet: u rupu se padne, stijenka zaustavi psa, a vraćanje ravnog tla sve makne', () => {
  const p = T.PARCELE[4];
  const y0 = T.visinaParcele(p);
  const x = p.x0 + 10.5;
  const z = p.z0 + 10.5;
  const prije = W.groundHeight(x, z);
  assert.ok(Math.abs(prije - y0) < 0.01);
  const t = K.praznoTlo();
  for (let a = 9; a < 12; a++) for (let b = 9; b < 12; b++) t[i(a, b)] = -4;
  W.postaviTlo(4, 'a', t, new Uint8Array(1024));
  assert.ok(Math.abs(W.groundHeight(x, z) - (y0 - 4)) < 0.01);
  assert.equal(W.isBlocked(x, z, 0.42, y0 - 4), null);
  assert.ok(W.isBlocked(x + 1.4, z, 0.42, y0 - 4), 'stijenka rupe');
  assert.ok(!W.isBlocked(x + 1.4, z, 0.42, y0 - 4, BEZ_ZEMLJE), 'kamera zemlju zanemari');
  assert.ok(!W.isBlocked(x + 1.4, z, 0.42, y0), 'na rubu je slobodno');
  assert.ok(W.naKopanom(x, z) && !W.naKopanom(p.x0 - 3, z));
  assert.ok(Math.abs(W.stijenka(x + 1, z, 1, 0, y0 - 4).rise - 4) < 0.01);
  W.postaviTlo(4, '', null);
  assert.equal(W.groundHeight(x, z), prije);
  assert.ok(!W.isBlocked(x + 1.4, z, 0.42, y0 - 4) || !W.imaZemlje());
});

test('više gradilišta: svako čuva svoju zemlju, a stara lopata se pretvori i na neaktivnom', () => {
  const st = L.novoStanje();
  Object.assign(st, { plot: 3, glavno: 3, kupljeno: 1, dijelovi: [{ id: 'kamen_doma', c: 7, l: 0, r: 2 }] });
  st.druga = [{ plot: 9, dijelovi: L.sazmiDijelove([{ id: 'kamen_doma', c: 7, l: 0, r: 2 }]), teren: { 40: 4, 41: 4, 57: 4, 58: 4 }, voda: [], spremista: {} }];
  K.pomakniStupce(st, [i(5, 6)], -1);
  const p = L.popraviStanje(JSON.parse(JSON.stringify(st)));
  const prvo = p.tlo;
  L.prebaciGradiliste(p, 9);
  assert.ok(Math.max(...K.citajTlo(p.tlo)) === 2, 'staro brdo na drugom gradilištu');
  const q = L.popraviStanje(JSON.parse(JSON.stringify(p)));
  assert.equal(q.tlo, p.tlo);
  L.prebaciGradiliste(q, 3);
  assert.equal(q.tlo, prvo);
});

const van = (t, mokro, k) => K.mozeVan(K.putVan(t, mokro), t, k);
test('izlaz iz rupe: put van postoji samo kocku po kocku', () => {
  const t = K.praznoTlo();
  const suho = new Uint8Array(1024);
  for (let a = 9; a < 12; a++) for (let b = 9; b < 12; b++) t[i(a, b)] = -3;
  assert.equal(van(t, suho, i(10, 10)), false, 'jama od 3 m');
  assert.equal(van(t, suho, i(20, 20)), true);
  assert.equal(van(t, suho.map((_, k) => (t[k] < 0 ? 1 : 0)), i(10, 10)), true, 'iz punog bazena se ispliva');
  t[i(12, 10)] = -2;
  t[i(13, 10)] = -1;
  assert.equal(van(t, suho, i(10, 10)), true, 'stube');
  const zid = K.praznoTlo();
  for (let a = 5; a < 10; a++) for (let b = 5; b < 10; b++) if (a === 5 || a === 9 || b === 5 || b === 9) zid[i(a, b)] = 3;
  assert.equal(van(zid, suho, i(7, 7)), false, 'ograđen zemljom');
  assert.equal(van(zid, suho, i(5, 5)), true, 's vrha zida se siđe');
});

test('izlaz iz rupe: uvijek nađe slobodno mjesto, i kad je uz rub zid ili je iskopana cijela parcela', () => {
  const p = T.PARCELE[4];
  const y0 = T.visinaParcele(p);
  const suho = new Uint8Array(1024);
  const x = p.x0 + 10.5;
  const z = p.z0 + 10.5;
  const t = K.praznoTlo();
  t[i(10, 10)] = -10; // jama 1 × 1
  W.postaviTlo(4, 'jama', t, suho);
  assert.equal(W.uRupi(x, z, y0 - 10), 'duboko');
  assert.equal(W.uRupi(x, z, y0), null, 'na podu iznad rupe');
  assert.equal(W.uRupi(x + 3, z, y0), null);
  let m = W.izlazIzRupe(x, z, y0 - 10);
  assert.ok(Math.abs(m.y - y0) < 0.3 && Math.hypot(m.x - x, m.z - z) < 1.5);
  // kuća oko jame: zidovi pokriju sve do 4 m od nje
  const zid = { type: 'box', cx: x, cz: z, hw: 4, hd: 4, cos: 1, sin: 0, h: y0 + 3, minX: x - 4, maxX: x + 4, minZ: z - 4, maxZ: z + 4 };
  W.colliders.push(zid);
  m = W.izlazIzRupe(x, z, y0 - 10);
  W.colliders.pop();
  assert.ok(Math.max(Math.abs(m.x - x), Math.abs(m.z - z)) > 4.4);
  W.postaviTlo(4, 'sve', new Int8Array(1024).fill(-8), suho);
  m = W.izlazIzRupe(x, z, y0 - 8);
  assert.ok(m.x < p.x0 || m.z < p.z0, 'izvan parcele');
  assert.ok(!W.isBlocked(m.x, m.z, 0.42, m.y + 0.01));
  W.postaviTlo(4, 'plitko', new Int8Array(1024).map((_, k) => (k === i(10, 10) ? -1 : 0)), suho);
  assert.equal(W.uRupi(x, z, y0 - 1), 'plitko');
  assert.ok(W.izlazIzRupe(x, z, y0 - 1).y > y0 - 0.1);
  W.postaviTlo(4, '', null);
  assert.equal(W.izlazIzRupe(x, z, y0), null);
});

// ---------------------------------------------------------------- sa strane: udubine, tuneli, kocke koje vise
const suho = new Uint8Array(1024);
const C = (x, z, y) => K.kocka(i(x, z), y);
/** Parcela s jamom 6 × 6 (dno na -5) i tunelom iz nje prema istoku na visini -5 do ruba x = 20. */
const sTunelom = () => {
  const st = L.novoStanje();
  const jama = [];
  for (let x = 4; x < 10; x++) for (let z = 4; z < 10; z++) jama.push(i(x, z));
  puta(st, jama, -1, 5);
  const tunel = [];
  for (let x = 10; x < 20; x++) tunel.push(C(x, 6, -5));
  assert.equal(K.pomakniKocke(st, tunel, -1).length, 10);
  return st;
};

test('sa strane: tunel, udubina i kocka koja viri, zapis i povratak', () => {
  const st = sTunelom();
  const t = K.citajTlo(st.tlo);
  assert.equal(t[i(12, 6)], 0, 'površina ostaje');
  assert.ok(!K.puna(t, i(12, 6), -5) && K.puna(t, i(12, 6), -4) && K.puna(t, i(12, 6), -6));
  assert.equal(K.podStupca(t, i(12, 6), -5), -5);
  assert.equal(K.podStupca(t, i(12, 6), 0), 0);
  assert.equal(K.stropStupca(t, i(12, 6), -5), -4);
  assert.equal(K.stropStupca(t, i(12, 6), 0), Infinity);
  assert.ok(K.valjanoTlo(st.tlo));
  assert.equal(K.pisiTlo(K.citajTlo(st.tlo)), st.tlo);
  assert.equal(L.popraviStanje(JSON.parse(JSON.stringify(st))).tlo, st.tlo, 'napredak');
  // kocka na bok stijenke visi iznad dna jame
  K.pomakniKocke(st, [C(9, 5, -2)], 1);
  const b = K.citajTlo(st.tlo);
  assert.equal(b[i(9, 5)], -1);
  assert.equal(K.podStupca(b, i(9, 5), -5), -5);
  // makni je: stupac je opet običan
  K.pomakniKocke(st, [C(9, 5, -2)], -1);
  assert.equal(K.citajTlo(st.tlo)[i(9, 5)], -5);
  // probijen strop: tunel je na tom mjestu otvoren
  K.pomakniKocke(st, [-1, -2, -3, -4].map((y) => C(15, 6, y)), -1);
  assert.equal(K.citajTlo(st.tlo)[i(15, 6)], -5);
  assert.match(K.mozeKocka(K.otvoriTlo(st), i(15, 6), -5, -1), /nema zemlje/);
  assert.equal(K.citajTlo('k'.repeat(1024) + '|zzzzzzz').sup?.size || 0, 0, 'pokvaren zapis se zanemari');
});

test('sa strane: ↩️ vrati tunel i kocku, a zatrpano je netaknuta parcela', () => {
  const st = sTunelom();
  const prije = { tlo: st.tlo, voda: [], poslije: '' };
  K.pomakniKocke(st, [C(20, 6, -5), C(21, 6, -5)], -1);
  K.pomakniKocke(st, [C(8, 8, -1)], 1);
  K.vratiTlo(st, prije);
  assert.equal(st.tlo, prije.tlo);
  const { kopaj, dodaj } = K.razlikaTla(K.citajTlo(st.tlo), K.praznoTlo());
  assert.equal(kopaj.length, 0);
  assert.equal(dodaj.length, 36 * 5 + 10);
  K.pomakniKocke(st, dodaj, 1);
  assert.equal(st.tlo, '');
});

test('sa strane: voda ne može poplaviti tunel, ni obrnuto', () => {
  const st = sTunelom();
  st.kanta = true;
  assert.match(K.mozeVodu(st, 2 * K.P2 + 2), /tunel/);
  const b = L.novoStanje();
  puta(b, polje(0), -1, 4);
  b.voda = [0];
  assert.match(K.mozeKocka(K.otvoriTlo(b), i(2, 0), -3, -1), /Iza je voda/);
  assert.equal(K.mozeKocka(K.otvoriTlo(b), i(2, 0), -1, -1), null, 'odozgo se bazen i dalje širi');
  assert.match(K.mozeKocka(K.otvoriTlo(b), i(0, 0), 0, 1), /voda/);
});

test('sa strane: ispod kuće se kopa tunel, a u kuću se ne dodaje', () => {
  const st = L.novoStanje();
  st.dijelovi.push({ id: 'pod', c: 0, l: 0, r: 0, m: 'drvo' });
  K.pomakniKocke(st, [C(0, 0, -3)], -1);
  assert.equal(st.baze[0], 0);
  assert.equal(K.citajTlo(st.tlo)[0], 0);
  assert.match(K.mozeKocka(K.otvoriTlo(st), 0, 0, 1), /gradnja/);
});

test('ciljanje sa strane: bok, strop i kocka u tunelu', () => {
  const t = K.citajTlo(sTunelom().tlo);
  const bok = K.zrakaTla(t, { x: 6, y: -2.5, z: 6.5 }, { x: 1, y: 0, z: 0 });
  assert.deepEqual([bok.i, bok.k, bok.n, bok.ny], [i(10, 6), -3, [-1, 0], 0]);
  const kraj = K.zrakaTla(t, { x: 6, y: -4.5, z: 6.5 }, { x: 1, y: 0, z: 0 });
  assert.deepEqual([kraj.i, kraj.k, kraj.x], [i(20, 6), -5, 20]);
  const strop = K.zrakaTla(t, { x: 12.5, y: -4.5, z: 6.5 }, { x: 0, y: 1, z: 0 });
  assert.deepEqual([strop.i, strop.k, strop.ny], [i(12, 6), -4, -1]);
  // 3 × 3 ne kopa ispod šapa
  const z = K.zahvatSaStrane(t, i(10, 8), -5, 'x', -1, 3, -5).map((q) => K.odKocke(q)[1]);
  assert.equal(Math.min(...z), -5);
  assert.equal(z.length, 9);
});

test('mreža s tunelima: svaka ploha između zemlje i zraka je nacrtana točno jednom', () => {
  const t = K.praznoTlo();
  for (let k = 0; k < 500; k++) t[(k * 7919) % 1024] = ((k * 31) % 20) - 9;
  for (let k = 0; k < 900; k++) K.postaviKocku(t, (k * 6151) % 1024, ((k * 17) % 25) - 10, k % 3 === 0);
  assert.ok(t.sup.size > 100);
  const g = zemljaGeo({ x0: 0, z0: 0 }, 0, t, (x, z, c) => c.setRGB(0.2, 0.5, 0.1));
  const p = g.attributes.position.array;
  const n = g.attributes.normal.array;
  const id = g.index.array;
  const ima = { gore: 0, dolje: 0, strane: 0 };
  for (let k = 0; k < id.length; k += 3) {
    const [a, b, c] = [id[k] * 3, id[k + 1] * 3, id[k + 2] * 3];
    const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
    const v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
    const s = ((u[1] * v[2] - u[2] * v[1]) * n[a] + (u[2] * v[0] - u[0] * v[2]) * n[a + 1] + (u[0] * v[1] - u[1] * v[0]) * n[a + 2]) / 2;
    assert.ok(s > 0, 'trokut gleda na pravu stranu');
    ima[n[a + 1] > 0 ? 'gore' : n[a + 1] < 0 ? 'dolje' : 'strane'] += s;
  }
  const treba = { gore: 0, dolje: 0, strane: 0 };
  const P = (x, z, y) => K.puna(t, i(x, z), y);
  for (let z = -1; z < 32; z++) for (let x = -1; x < 32; x++) for (let y = -11; y < 16; y++) {
    if (z >= 0 && P(x, z, y) !== P(x + 1, z, y)) treba.strane++;
    if (x >= 0 && P(x, z, y) !== P(x, z + 1, y)) treba.strane++;
    if (x < 0 || z < 0) continue;
    if (P(x, z, y) && !P(x, z, y + 1)) treba.gore++;
    if (!P(x, z, y) && P(x, z, y + 1)) treba.dolje++;
  }
  for (const k of Object.keys(treba)) assert.ok(Math.abs(ima[k] - treba[k]) < 0.05, `${k}: ${ima[k]} umjesto ${treba[k]}`);
});

test('svijet: kroz tunel se hoda, strop zaustavi glavu, a po travi iznad njega se hoda kao i prije', () => {
  const p = T.PARCELE[4];
  const y0 = T.visinaParcele(p);
  const t = K.citajTlo(sTunelom().tlo);
  W.postaviTlo(4, 'tunel', t, suho);
  const [x, z] = [p.x0 + 12.5, p.z0 + 6.5];
  assert.ok(Math.abs(W.groundHeight(x, z) - y0) < 0.01, 'trava');
  assert.ok(Math.abs(W.tloIspod(x, z, y0 - 5) - (y0 - 5)) < 0.01, 'dno tunela');
  assert.ok(Math.abs(W.stropNad(x, z, y0 - 5) - (y0 - 4)) < 0.01);
  assert.equal(W.stropNad(x, z, y0), Infinity);
  assert.equal(W.isBlocked(x, z, 0.42, y0 - 5), null, 'pas stane u tunel visok jednu kocku');
  assert.ok(W.isBlocked(x, z + 0.8, 0.42, y0 - 5), 'zid tunela');
  assert.ok(!W.isBlocked(x, z, 0.42, y0));
  assert.equal(W.uRupi(x, z, y0 - 5), 'duboko');
  const van1 = W.izlazIzRupe(x, z, y0 - 5);
  assert.ok(Math.abs(van1.y - y0) < 0.3);
  // drugi izlaz sa stubama: gumb više ne treba
  for (let k = 0; k < 5; k++) for (let y = -5 + k; y < 0; y++) K.postaviKocku(t, i(20 + k, 6), y, false);
  W.postaviTlo(4, 'stube', t, suho);
  assert.equal(W.uRupi(x, z, y0 - 5), 'plitko');
  W.postaviTlo(4, '', null);
});
