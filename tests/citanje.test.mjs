import test from 'node:test';
import assert from 'node:assert/strict';
import { Citac, naKomade, odaberiGlas, stanjeGlasa, tekstZaCitanje } from '../public/js/citanje.js';
import { ALL_NPCS, ALL_QUESTS } from '../public/js/content.js';

const HR = { lang: 'hr-HR', name: 'Lana', localService: true };
const HR_MREZA = { lang: 'hr-HR', name: 'Gabrijela Online', localService: false };
const EN = { lang: 'en-US', name: 'Samantha', localService: true, default: true };

function uredaj(glasovi) {
  const s = { glasovi, receno: [], prekida: 0, getVoices: () => s.glasovi, speak: (u) => s.receno.push(u), cancel: () => s.prekida++, addEventListener: (_, f) => { s.stigli = f; } };
  class Izgovor { constructor(t) { this.text = t; } }
  return { s, c: new Citac(s, Izgovor) };
}

test('čita samo hrvatski glas koji radi na uređaju', () => {
  assert.equal(stanjeGlasa([EN, HR]), 'ima');
  assert.equal(stanjeGlasa([EN, HR_MREZA]), 'mreza');
  assert.equal(stanjeGlasa([EN, { ...HR, lang: 'sr-RS' }, { ...HR, lang: 'hrx' }]), 'nema');
  assert.equal(stanjeGlasa([{ ...HR, lang: 'hr_HR' }]), 'ima', 'Android piše s podvlakom');
  assert.equal(odaberiGlas([EN, HR_MREZA, HR]), HR);
  for (const glasovi of [[EN], [EN, HR_MREZA], []]) {
    const { s, c } = uredaj(glasovi);
    assert.equal(c.citaj('Bok!'), false);
    assert.equal(s.receno.length, 0);
  }
  assert.equal(new Citac(undefined, undefined).stanje, 'nema');
});

test('tekst s ekrana postane govor bez sličica i kratica', () => {
  const t = (a, b) => assert.equal(tekstZaCitanje(a), b);
  t('Pritisni [E] 🐾 <b>sad</b>', 'Pritisni E sad');
  t('Idi do lika Vesna (ima ❓ iznad glave) i pritisni gumb 🐾.', 'Idi do lika Vesna (ima upitnik iznad glave) i pritisni gumb radnja.');
  t('🧭 strelica i gumb 👃 njuh pokazuju put.', 'strelica i gumb njuh pokazuju put.');
  t('Otvori torbu (🎒).', 'Otvori torbu (gumb torba).');
  t('Nađi plakate (0/4) · +140 🦴, +90 XP', 'Nađi plakate (0 od 4), 140 kostiju, plus 90 bodova iskustva');
  t('Brzina +10% na 25 m', 'Brzina plus 10 posto na 25 metara');
  t('Mrvica — štene „s Livade”', 'Mrvica, štene s Livade');
});

test('svaki razgovor i quest da se pročitati, bez ostataka i u kratkim komadima', () => {
  const tekstovi = [...ALL_NPCS.flatMap((n) => [...(n.idle || []), ...(n.busy || [])]), ...ALL_QUESTS.flatMap((q) => [q.title, q.text, q.done, ...(q.intro || []), ...(q.thanks || []), ...q.steps.flatMap((k) => [k.title, k.how])])].filter((x) => typeof x === 'string' && /\p{L}/u.test(x));
  assert.ok(tekstovi.length > 500);
  for (const x of tekstovi) {
    const g = tekstZaCitanje(x);
    assert.doesNotMatch(g, /[\p{Extended_Pictographic}\uFE0F[\]<>„”]/u, x);
    const k = naKomade(g);
    assert.ok(k.length && k.every((r) => r.length <= 180), x);
    const slova = (r) => r.replace(/[^\p{L}\d]/gu, '');
    assert.equal(slova(k.join('')), slova(g), 'ništa se ne izgubi');
  }
});

test('novo čitanje prekine staro, a kraj i zaustavljanje se jave', () => {
  const { s, c } = uredaj([HR]);
  const stanja = [];
  c.naPromjenu((x) => stanja.push(x.sad?.izvor || null));
  assert.ok(c.citaj('Prva. Druga.', { izvor: 'razgovor' }));
  assert.equal(s.receno.length, 2);
  assert.equal(s.receno[0].voice, HR);
  assert.ok(c.citaj('Treća.', { izvor: 'quest' }));
  assert.equal(s.prekida, 1);
  s.receno[1].onend(); // zakašnjeli kraj starog ne gasi novo
  assert.equal(c.cita, true);
  c.stani('razgovor');
  assert.equal(c.cita, true, 'zatvoren razgovor ne prekida quest');
  s.receno[2].onend();
  assert.deepEqual(stanja, ['razgovor', null, 'quest', null]);
});

test('glas koji ne radi: nakon dva kvara gumb nestane, a prekid nije kvar', () => {
  const { s, c } = uredaj([HR]);
  let javljeno = 0;
  c.onKvar = () => javljeno++;
  for (const error of ['interrupted', 'canceled', 'not-allowed']) { c.citaj('Bok.'); s.receno.at(-1).onerror({ error }); }
  assert.equal(c.ima, true);
  for (let i = 0; i < 2; i++) { c.citaj('Bok.'); s.receno.at(-1).onerror({ error: 'synthesis-failed' }); }
  assert.equal(javljeno, 2);
  assert.equal(c.ima, false);
  assert.equal(c.cita, false);
});

test('glasovi koji stignu poslije pojave gumb', () => {
  const { s, c } = uredaj([]);
  let ima = null;
  c.naPromjenu((x) => { ima = x.ima; });
  s.glasovi = [HR];
  s.stigli();
  assert.equal(ima, true);
});
