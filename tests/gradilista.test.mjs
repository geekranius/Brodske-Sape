// Više gradilišta po psu: spremanje, prebacivanje, cijene i pravila servera (tko smije, tko dobije mjesto).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../public/js/gradnja-logika.js';
import { GRANICA_DIJELOVA, GRANICA_UKUPNO } from '../public/js/gradnja-podaci.js';
import { NAJVISE_GRADILISTA, CIJENE_GRADILISTA, REZERVA_ZA_PRVE, NAPUSTENO_MS, cijenaSljedeceg } from '../public/js/gradilista-podaci.js';
import { PARCELA_BROJ } from '../public/js/gradilista-host.js';
import { PARCELE } from '../public/js/divljina-teren.js';
import { GameHost } from '../public/js/hostcore.js';

const G = { d: [], t: [], w: [] };
const cekaj = () => new Promise((r) => setTimeout(r, 0));
function server(t, svijet) {
  const h = new GameHost({ store: {}, svijet });
  h.staniOtkucaj();
  t.after(() => h.stop());
  return h;
}
async function ude(h, name, dogId = 'roxy') {
  const poruke = [];
  const c = h.connect({ send: (m) => poruke.push(JSON.parse(JSON.stringify(m))), close() {} });
  h.receive(c, { t: 'join', name, dogId });
  await cekaj();
  const zadnja = () => poruke.filter((m) => m.t === 'gradnja_ok').at(-1);
  const gradi = (k, dod = {}) => {
    h.receive(c, { t: 'gradnja', plot: k, k, alt: [], g: G, ...dod });
    return zadnja();
  };
  return { c, poruke, gradi, id: c.player?.id };
}

test('cijena raste, a prvo gradilište je besplatno', () => {
  assert.equal(L.slobodnihPrava(L.novoStanje()), 1);
  for (let i = 1; i < CIJENE_GRADILISTA.length; i++) assert.ok(CIJENE_GRADILISTA[i] > CIJENE_GRADILISTA[i - 1] * 1.9);
  assert.equal(cijenaSljedeceg(0), CIJENE_GRADILISTA[0]);
  assert.equal(cijenaSljedeceg(NAJVISE_GRADILISTA - 1), null);
  assert.equal(PARCELA_BROJ, PARCELE.length);
});

test('stari napredak s jednim domom ostaje isti', () => {
  const star = { plot: 7, dijelovi: [{ id: 'kamen_doma', c: 7, l: 0, r: 2 }, { id: 'sanduk', c: 20, l: 0, r: 0 }], spremista: { '20:0': { kamen: 5 } }, teren: { 3: 2 }, voda: [4] };
  const st = L.popraviStanje(star);
  assert.equal(st.plot, 7);
  assert.equal(st.glavno, 7);
  assert.equal(st.kupljeno, 0);
  assert.deepEqual(st.druga, []);
  assert.deepEqual(st.dijelovi, star.dijelovi);
  assert.deepEqual(st.spremista, star.spremista);
});

test('prebacivanje amo-tamo i ponovno učitavanje ništa ne izgubi', () => {
  const st = L.novoStanje();
  st.plot = 3;
  st.dijelovi = [{ id: 'kamen_doma', c: 7, l: 0, r: 2 }, { id: 'zid', c: 9, l: 1, r: 3, m: 'drvo' }, { id: 'kocka', c: 11, l: 0, r: 0, m: 'cigla', s: 3 }, { id: 'gredica', c: 40, l: 0, r: 0, e: { s: 'sjeme', t: 123 } }];
  st.spremista = { '9:0': { kamen: 4 } };
  st.voda = [50];
  st.kupljeno = 1;
  st.druga = [{ plot: 30, dijelovi: L.sazmiDijelove([{ id: 'kamen_doma', c: 7, l: 0, r: 2 }]), teren: {}, voda: [], spremista: {} }];
  const prije = JSON.parse(JSON.stringify({ d: st.dijelovi, s: st.spremista, v: st.voda }));
  assert.ok(L.prebaciGradiliste(st, 30));
  assert.equal(st.plot, 30);
  assert.equal(st.dijelovi.length, 1);
  assert.equal(L.ukupnoDijelova(st), 5);
  const opet = L.popraviStanje(JSON.parse(JSON.stringify(st)));
  assert.deepEqual(L.svaGradilista(opet), [30, 3]);
  L.prebaciGradiliste(opet, 3);
  assert.deepEqual({ d: opet.dijelovi, s: opet.spremista, v: opet.voda }, prije);
  // srušeno: ostaje drugo, a plaćeno pravo vrijedi za novo mjesto
  L.napustiGradiliste(opet);
  assert.equal(opet.plot, 30);
  assert.equal(L.slobodnihPrava(opet), 1);
});

test('puna gradilišta stanu u napredak od 200 kB', () => {
  const pun = (n) => Array.from({ length: n }, (_, i) => ({ id: 'kocka', c: i % 256, l: (i >> 8) % 16, r: 0, m: 'cigla', s: i % 12 }));
  const st = L.novoStanje();
  st.plot = 0;
  st.dijelovi = pun(GRANICA_DIJELOVA);
  st.kupljeno = 4;
  for (const plot of [1, 2]) st.druga.push({ ...L.spakiraj({ ...L.novoStanje(), plot, dijelovi: pun(GRANICA_DIJELOVA) }) });
  assert.equal(L.ukupnoDijelova(st), GRANICA_UKUPNO);
  assert.ok(JSON.stringify(st).length < 120000, `${JSON.stringify(st).length}`);
  st.dijelovi.pop();
  st.druga[0] = L.spakiraj({ ...L.novoStanje(), plot: 1, dijelovi: pun(GRANICA_DIJELOVA) });
  st.druga.push(L.spakiraj({ ...L.novoStanje(), plot: 3, dijelovi: pun(1) }));
  st.res = { slama: 99, grancica: 99, daska: 99 };
  assert.match(L.mozePostaviti(st, { id: 'pod', c: 255, l: 15, r: 0, m: 'slama' }, { level: 50 }), /zajedno/);
});

test('server: tuđe gradilište nitko ne može preuzeti, mijenjati ni obrisati', async (t) => {
  const h = server(t);
  const a = await ude(h, 'Ana', 'roxy');
  const b = await ude(h, 'Bor', 'mo');
  assert.equal(a.gradi(5).plot, 5);
  assert.equal(b.gradi(5).plot, null, 'zauzeto');
  assert.equal(b.gradi(5, { alt: [6] }).plot, 6, 'dom dobije drugo mjesto');
  h.receive(b.c, { t: 'gradnja', k: 5, g: null });
  assert.ok(h.svijet.gradilista[5], 'brisanje po tuđoj parceli ne dira Anu');
  assert.ok(!h.svijet.gradilista[6], 'Borovo je oznaka 5, pa nestaje samo njegovo');
  assert.ok(h.gradilista.smijeGraditi(a.c.player, 5));
  assert.ok(!h.gradilista.smijeGraditi(b.c.player, 5));
});

test('server: više gradilišta, svi ih vide, i kad vlasnik izađe', async (t) => {
  const svijet = { gradilista: {}, copori: {} };
  const h = server(t, svijet);
  const a = await ude(h, 'Ana');
  a.gradi(1);
  a.gradi(2, { d: 1 });
  a.gradi(3, { d: 1 });
  h.disconnect(a.c, true);
  const b = await ude(h, 'Bor', 'mo');
  assert.deepEqual(b.poruke.find((m) => m.t === 'gradnja_popis').l, [1, 2, 3]);
  assert.deepEqual(b.poruke.filter((m) => m.t === 'gradnja').map((m) => [m.plot, m.name, m.id]), [[1, 'Ana', ''], [2, 'Ana', ''], [3, 'Ana', '']]);
  // server se ponovno pokrene, a Ana se vrati i dobije ista mjesta; ono čega više nema se oslobodi
  const h2 = server(t, JSON.parse(JSON.stringify(svijet)));
  const a2 = await ude(h2, 'Ana');
  h2.receive(a2.c, { t: 'gradnja', popis: [1, 3] });
  assert.equal(a2.gradi(3, { d: 1 }).plot, 3);
  assert.deepEqual(Object.keys(h2.svijet.gradilista), ['1', '3']);
});

test('server: najviše dodatnih, zadnja mjesta čekaju prve domove', async (t) => {
  const h = server(t);
  const a = await ude(h, 'Ana');
  a.gradi(0);
  for (let i = 1; i < NAJVISE_GRADILISTA; i++) assert.equal(a.gradi(i, { d: 1 }).plot, i);
  assert.equal(a.gradi(NAJVISE_GRADILISTA, { d: 1 }).plot, null, 'preko granice');
  // napuni do rezerve tuđim kućama koje nisu u igri
  const sad = Date.now();
  for (let n = NAJVISE_GRADILISTA; n < PARCELA_BROJ - REZERVA_ZA_PRVE; n++) h.svijet.gradilista[n] = { vl: `x${n}`, o: `x${n}`, k: n, ime: 'X', g: G, t: sad - n * 1000 };
  const b = await ude(h, 'Bor', 'mo');
  const slobodna = PARCELA_BROJ - 1;
  assert.equal(b.gradi(slobodna, { d: 1 }).plot, null, 'dodatno ne može u rezervu');
  assert.equal(b.gradi(slobodna).plot, slobodna, 'prvi dom može');
});

test('server: na punom serveru dom dobije mjesto nekoga tko nije u igri, čopor se ne dira', async (t) => {
  const h = server(t);
  const sad = Date.now();
  for (let n = 0; n < PARCELA_BROJ; n++) h.svijet.gradilista[n] = { vl: `x${n}`, o: `x${n}`, k: n, ime: 'X', g: G, t: sad - 1000 - n };
  h.svijet.gradilista[10].d = 1;
  h.svijet.gradilista[11] = { cop: 'c1', g: G, t: 0 };
  const sva = Array.from({ length: PARCELA_BROJ }, (_, i) => i);
  const a = await ude(h, 'Ana');
  assert.equal(a.gradi(4, { alt: sva }).plot, 10, 'prvo dodatno gradilište');
  const b = await ude(h, 'Bor', 'mo');
  assert.equal(b.gradi(4, { alt: sva }).plot, PARCELA_BROJ - 1, 'pa najstarije viđeno');
  assert.ok(h.svijet.gradilista[11].cop);
  // mjesec dana bez vlasnika
  for (const z of Object.values(h.svijet.gradilista)) if (!z.id && !z.cop) z.t = sad - NAPUSTENO_MS - 1000;
  assert.equal(b.gradi(20, { d: 1 }).plot, 20);
  assert.ok(h.svijet.gradilista[11]);
});

test('server: stara verzija igre (bez k) i dalje ima jedno gradilište', async (t) => {
  const h = server(t);
  const a = await ude(h, 'Ana');
  const stara = (plot, g = G) => h.receive(a.c, { t: 'gradnja', plot, alt: [], g });
  stara(4);
  stara(9);
  assert.deepEqual(Object.keys(h.svijet.gradilista), ['9']);
  h.receive(a.c, { t: 'gradnja', g: null });
  assert.deepEqual(Object.keys(h.svijet.gradilista), []);
});
