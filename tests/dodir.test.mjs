import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { jeKlik } from '../public/js/dodir.js';

const r = { left: 100, right: 146, top: 6, bottom: 52 };
const od = { x: 120, y: 30 };

test('dodir gumba: malo sklizanje i dulji pritisak i dalje su klik', () => {
  assert.ok(jeKlik({ r, od, doo: od, ms: 60 }));
  assert.ok(jeKlik({ r, od, doo: { x: 129, y: 44 }, ms: 60 }));
  assert.ok(jeKlik({ r, od, doo: od, ms: 1200 }));
});

test('dodir gumba: prst odvučen s gumba nije klik', () => {
  assert.ok(!jeKlik({ r, od, doo: { x: 120, y: 90 }, ms: 60 }));
  assert.ok(!jeKlik({ r, od, doo: { x: 170, y: 30 }, ms: 60 }));
});

test('dodir u prozoru: povlačenje popisa ne pritisne gumb', () => {
  assert.ok(jeKlik({ r, od, doo: { x: 124, y: 33 }, ms: 60, klizi: true }));
  assert.ok(!jeKlik({ r, od, doo: { x: 120, y: 45 }, ms: 60, klizi: true }));
});

test('traka gradnje: dugi pritisak nije običan klik', () => {
  assert.ok(!jeKlik({ r, od, doo: od, ms: 600, traka: true }));
});

test('svaka stavka izbornika ima izravnu radnju u igri', () => {
  const izb = fs.readFileSync(new URL('../public/js/izbornik.js', import.meta.url), 'utf8');
  const igra = fs.readFileSync(new URL('../public/js/game.js', import.meta.url), 'utf8');
  const tijelo = igra.slice(igra.indexOf('  otvori(kod) {'), igra.indexOf('}[kod];'));
  const kodovi = [...izb.matchAll(/\{ kod: '(\w+)'/g)].map((m) => m[1]);
  assert.ok(kodovi.length > 10);
  for (const k of kodovi) assert.ok(tijelo.includes(`${k}: () =>`), k);
});
