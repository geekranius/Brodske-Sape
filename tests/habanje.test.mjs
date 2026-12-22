// Šapice se troše po vrsti izvora i raspadnu. Igrač pritom nikad ne smije zapeti.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../public/js/gradnja-podaci.js';
import * as L from '../public/js/gradnja-logika.js';
import * as I from '../public/js/izrada.js';

const sa = (...ids) => L.popraviStanje({ imaSapice: Object.fromEntries(ids.map((i) => [i, true])) });
const doRaspada = (st, id, tip) => { let n = 1; while (!L.trosiSapice(st, tip, id)) n++; return n; };
const GLAVNI = { pruce: 'breza', koza: 'hrast', kremen: 'stijena', kandze: 'ruda', kristal: 'ruda' };

test('habanje: tvrđi izvor troši više, jače šapice traju dulje', () => {
  const broj = (id, tip) => doRaspada(sa(id), id, tip);
  assert.deepEqual(Object.entries(GLAVNI).map(([id, t]) => broj(id, t)), [13, 13, 15, 18, 30]);
  assert.equal(broj('pruce', 'glina'), 17);
  assert.ok(broj('koza', 'breza') > broj('koza', 'mahovina') && broj('koza', 'mahovina') > broj('koza', 'hrast'));
  assert.ok(broj('kremen', 'breza') > broj('koza', 'breza') && broj('koza', 'breza') > broj('pruce', 'breza'));
  for (const iz of Object.values(P.IZVORI)) assert.ok(iz.habanje > 0);
});

test('habanje: izdrzeJos točno kaže kad će se raspasti, a vještina produži trajanje', () => {
  for (const [id, tip] of Object.entries(GLAVNI)) {
    const st = sa(id);
    for (let jos = L.izdrzeJos(st, id, tip); jos > 0; jos--) {
      assert.equal(L.izdrzeJos(st, id, tip), jos);
      assert.equal(L.trosiSapice(st, tip, id), jos === 1);
    }
  }
  const st = sa('pruce');
  st.vj.cuvar_sapica = 3;
  assert.ok(L.izdrzeJos(st, 'pruce', 'breza') > 20);
});

test('habanje: bose šape traju zauvijek, raspale traže novu izradu i odmah se nude', () => {
  const st = sa('pruce', 'kremen');
  st.sapNacin = 'rucno';
  st.sapice = 'pruce';
  doRaspada(st, 'pruce', 'breza');
  assert.ok(!st.imaSapice.pruce && st.imaSapice.kremen);
  assert.equal(st.sapNacin, 'auto');
  assert.equal(L.trosiSapice(st, 'grm', 'bose'), false);
  assert.equal(L.popraviStanje(JSON.parse(JSON.stringify(st))).slomljene.pruce, true);
  const ctx = { level: 20, stanice: new Set(['torba']) };
  st.res = { grancica: 6, travka: 4 };
  const p = I.prijedlogIzrade(st, ctx);
  assert.equal(p.r.sapice, 'pruce');
  assert.equal(p.popravak, false);
  assert.ok(I.izradiRecept(st, p.r, ctx));
  assert.ok(st.imaSapice.pruce && !st.slomljene.pruce);
});

test('habanje: jedne šapice skupe barem dvostruko više nego što stoje nove', () => {
  // prosječan prinos po izvoru
  const prosjek = (tip, id) => P.IZVORI[tip].daje.filter((d) => d[0] === id).reduce((a, [, min, max, s = 1]) => a + ((min + max) / 2) * s, 0);
  const sirovo = (iz) => {
    const out = {};
    for (const [k, n] of Object.entries(iz)) {
      const r = P.RECEPTI.find((x) => x.daje?.[k]);
      for (const [a, b] of r ? Object.entries(sirovo(r.iz)) : [[k, 1]]) out[a] = (out[a] || 0) + (b * n) / (r ? r.daje[k] : 1);
    }
    return out;
  };
  const tlo = ['grancica', 'travka', 'kamencic', 'slama', 'pamuk'];
  for (const r of P.RECEPTI.filter((x) => x.sapice)) {
    for (const [k, n] of Object.entries(sirovo(r.iz))) {
      if (tlo.includes(k)) continue; // skuplja se s tla ili bosim šapama
      const najvise = Math.max(...Object.keys(P.IZVORI).filter((t) => P.IZVORI[t].razina <= P.SAPICE[r.sapice].razina).map((t) => prosjek(t, k) * L.izdrzeJos(sa(r.sapice), r.sapice, t)));
      assert.ok(najvise >= 2 * n, `${r.sapice}: ${k} treba ${n}, skupi ${najvise}`);
    }
  }
});

test('habanje: stare spremljene šapice ostaju i nisu istrošenije nego prije', () => {
  const staro = { pruce: 160, koza: 260, kremen: 360, kandze: 500, kristal: 800 };
  for (const [id, max] of Object.entries(staro)) {
    for (const dio of [1, 0.5, 0.1]) {
      const st = L.popraviStanje({ imaSapice: { [id]: true }, sapiceTr: { [id]: max * dio } });
      assert.ok(L.udioSapica(st, id) >= dio - 1e-9);
      assert.ok(L.udioSapica(st, id) <= 1);
    }
  }
});
