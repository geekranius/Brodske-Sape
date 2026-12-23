// Jednostavniji prozori: popis questova po skupinama i kraći izbornik za početnika.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { razvrstajQuestove } from '../public/js/ui.js';
import { ALL_QUESTS } from '../public/js/content.js';

const citaj = (f) => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');

test('svaki quest je u točno jednoj skupini, a aktivni stoji samo na vrhu prozora', () => {
  const brod = ALL_QUESTS.filter((q) => !q.story && (q.region || 'brod') === 'brod');
  const quests = { [brod[0].id]: { status: 'done' }, [brod[1].id]: { status: 'active', step: 0 } };
  const { slobodni, zakljucani, gotovi } = razvrstajQuestove(brod, { quests, xp: 0, flags: {} });
  assert.deepEqual(gotovi.map((q) => q.id), [brod[0].id]);
  assert.ok(slobodni.length && zakljucani.length);
  const svi = [...slobodni, ...zakljucani, ...gotovi].map((q) => q.id);
  assert.equal(new Set(svi).size, brod.length - 1);
  assert.ok(!svi.includes(brod[1].id));
});

test('početniku izbornik pokazuje osnovno, a ostalo je iza jednog gumba', () => {
  const redci = citaj('js/izbornik.js').match(/^ {2}\{ kod: .*$/gm);
  const kasnije = redci.filter((r) => r.includes('kasnije: true'));
  assert.ok(redci.length - kasnije.length <= 9);
  for (const ime of ['Torba', 'Questovi', 'Karta', 'Pomoć i tipke']) assert.ok(!kasnije.some((r) => r.includes(`'${ime}'`)), ime);
  assert.match(citaj('js/izbornik.js'), /data-izb="sve"/);
});

test('pomoć na mobitelu ne nabraja tipke tipkovnice', () => {
  const html = citaj('index.html');
  const dodir = html.match(/<div class="helpGrid naDodir">[\s\S]*?\n {4}<\/div>/)[0];
  assert.doesNotMatch(dodir, /Shift|Caps|Space|W A S D|Miš|<b>[A-Z]<\/b>/);
  assert.match(html, /<div class="helpGrid naTipke">/);
});
