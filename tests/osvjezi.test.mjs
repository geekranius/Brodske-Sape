// Osvježavanje stranice usred igre: igra prvo pita, a na početnom ekranu i pri namjernom izlazu ne smeta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cuvajOdOsvjezavanja, dozvoliOdlazak, jeOsvjezi } from '../public/js/osvjezi.js';

const proba = (u = {}) => {
  const s = {};
  const st = { uIgri: true, gosti: false, otvoreno: false, pokazano: 0, ...u };
  cuvajOdOsvjezavanja(
    { uIgri: () => st.uIgri, imaGoste: () => st.gosti, otvoreno: () => st.otvoreno, sakrij: () => (st.otvoreno = false), pokazi: () => ((st.otvoreno = true), st.pokazano++) },
    { addEventListener: (t, fn) => (s[t] = fn) }
  );
  const posalji = (t, o = {}) => {
    const e = { ...o, preventDefault: () => (e.stao = true), stopImmediatePropagation: () => (e.skriven = true) };
    s[t](e);
    return e;
  };
  return { st, posalji };
};

test('tipke za osvježavanje', () => {
  for (const e of [{ key: 'F5' }, { key: 'F5', ctrlKey: true }, { key: 'r', ctrlKey: true }, { key: 'R', ctrlKey: true, shiftKey: true }, { key: 'r', metaKey: true }]) assert.ok(jeOsvjezi(e), JSON.stringify(e));
  for (const e of [{ key: 'r' }, { key: 'F2' }, { key: 'c', ctrlKey: true }]) assert.ok(!jeOsvjezi(e), JSON.stringify(e));
});

test('u igri F5 pita, a obična tipka R prolazi do igre', () => {
  const { st, posalji } = proba();
  assert.ok(!posalji('keydown', { key: 'r' }).skriven);
  assert.ok(posalji('keydown', { key: 'F5' }).stao);
  assert.ok(posalji('keydown', { key: 'F5' }).stao, 'ni drugi F5 ne osvježi');
  assert.equal(st.pokazano, 1);
  assert.ok(posalji('keydown', { key: 'Escape' }).skriven);
  assert.equal(st.otvoreno, false);
});

test('na početnom ekranu osvježavanje radi kao i uvijek, osim domaćinu s gostima', () => {
  const { st, posalji } = proba({ uIgri: false });
  assert.ok(!posalji('keydown', { key: 'F5' }).stao);
  assert.ok(!posalji('beforeunload').stao);
  st.gosti = true;
  assert.ok(posalji('beforeunload').stao);
});

test('preglednik pita usred igre, ali ne kad igra sama otvara stranicu', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1e12 });
  const { posalji } = proba();
  assert.ok(posalji('beforeunload').stao);
  dozvoliOdlazak();
  assert.ok(!posalji('beforeunload').stao);
  t.mock.timers.tick(6000);
  assert.ok(posalji('beforeunload').stao);
});

test('povlačenje prsta prema dolje ne osvježava stranicu', () => {
  assert.match(readFileSync(new URL('../public/css/pocetna.css', import.meta.url), 'utf8'), /html, ?body ?\{[^}]*overscroll-behavior:\s*none/);
});
