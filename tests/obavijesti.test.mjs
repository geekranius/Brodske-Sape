import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RedObavijesti, spojiUsput } from '../public/js/obavijesti.js';
import { keyText } from '../public/js/ui.js';

function red(najvise = 1) {
  const s = { vidi: [], povijest: [], skriveno: false, sad: 0 };
  s.r = new RedObavijesti({
    pokazi: (o) => { s.vidi.push(o); s.povijest.push([s.sad, o.title]); return o; },
    ukloni: (o) => s.vidi.splice(s.vidi.indexOf(o), 1),
    najvise: () => najvise, skriveno: () => s.skriveno,
  });
  s.dodaj = (...o) => o.forEach((x) => s.r.dodaj(x, s.sad));
  s.do = (t) => { for (; s.sad < t; s.sad += 200) s.r.otkucaj(s.sad); };
  return s;
}
const q = (title) => ({ title, kind: 'quest' });
const u = (title) => ({ title, icon: '⭐', usput: true });

test('kraj prvog questa: quest se stigne pročitati, novi quest dođe za njim, sitnice na kraju zajedno', () => {
  const s = red(1);
  s.dodaj(u('Šešir'), u('Postignuće'), q('Quest dovršen'), u('Dnevni zadatak'), q('Quest prihvaćen'));
  assert.deepEqual(s.vidi.map((o) => o.title), ['Quest dovršen']);
  s.do(30000);
  assert.deepEqual(s.povijest.map((x) => x[1]), ['Quest dovršen', 'Quest prihvaćen', 'Usput, još novoga']);
  assert.ok(s.povijest[1][0] >= 3000);
  assert.ok(s.r.prazno);
});

test('nikad ih nema više nego što stane, a nijedna o questu se ne izgubi', () => {
  for (const n of [1, 2, 3]) {
    const s = red(n);
    for (let i = 0; i < 4; i++) { s.dodaj(q(`q${i}`), { title: `obično ${i}` }); assert.ok(s.vidi.length <= n); }
    while (!s.r.prazno) { s.do(s.sad + 200); assert.ok(s.vidi.length <= n); assert.ok(s.sad < 90000); }
    for (let i = 0; i < 4; i++) assert.ok(s.povijest.some((x) => x[1] === `q${i}`), `q${i} uz ${n}`);
  }
});

test('odgovor na radnju dolazi odmah i zamijeni prethodni', () => {
  const s = red(1);
  s.dodaj({ title: 'Trag (1/8)' }, { title: 'Torba je puna!' });
  assert.deepEqual(s.vidi.map((o) => o.title), ['Torba je puna!']);
});

test('dok se obavijesti ne vide (razgovor), čekaju', () => {
  const s = red(2);
  s.skriveno = true;
  s.dodaj(q('A'), u('B'));
  s.do(20000);
  assert.equal(s.povijest.length, 0);
  s.skriveno = false;
  s.do(40000);
  assert.deepEqual(s.povijest.map((x) => x[1]), ['A', 'B']);
});

test('poruka koju prekrije razgovor ne istekne ispod njega', () => {
  const s = red(1);
  s.do(60000); // dugo prije toga nije bilo ničega
  s.dodaj({ title: 'Tvoja škrinja', kind: 'quest', ms: 4800 });
  s.do(61000);
  s.skriveno = true;
  s.do(90000);
  assert.equal(s.vidi.length, 1);
  s.skriveno = false;
  s.do(93000);
  assert.equal(s.vidi.length, 1, 'ostatak svog vremena još stoji');
  s.do(95000);
  assert.equal(s.vidi.length, 0);
});

test('u najvećoj gužvi prvo otpadne obična poruka, a ne novi cilj', () => {
  const s = red(1);
  s.dodaj(q('Quest dovršen'), { title: 'Novi cilj', tema: 'cilj' });
  for (let i = 0; i < 9; i++) s.dodaj({ title: `obično ${i}` });
  s.do(60000);
  assert.ok(s.povijest.some((x) => x[1] === 'Novi cilj'));
});

test('sitnice: jedna ostaje kakva jest, više njih postane jedna, a u gužvi ne čekaju zauvijek', () => {
  assert.equal(spojiUsput([u('Sama')]).title, 'Sama');
  assert.match(spojiUsput('abcdef'.split('').map(u)).text, /⭐ a · .*⭐ d · i još 2$/);
  const s = red(2);
  s.dodaj(u('Strpljiva'));
  for (let i = 0; i < 20; i++) { s.dodaj({ title: `gužva ${i}` }); s.do(s.sad + 2000); }
  assert.ok(s.povijest.some((x) => x[1] === 'Strpljiva'));
});

test('noviji cilj zamijeni onaj koji još čeka', () => {
  const s = red(1);
  s.dodaj(q('Quest dovršen'), { title: 'stari cilj', tema: 'cilj' }, { title: 'novi cilj', tema: 'cilj' });
  s.do(20000);
  assert.deepEqual(s.povijest.map((x) => x[1]), ['Quest dovršen', 'novi cilj']);
});

test('na mobitelu upute ne spominju tipke tipkovnice', () => {
  const prije = globalThis.document;
  try {
    globalThis.document = { body: { classList: { contains: (c) => c === 'touchMode' } } };
    assert.equal(keyText('Otvori torbu (I). Njuškaj (F), pa radi (E).'), 'Otvori torbu (🎒). Njuškaj (👃), pa radi (gumb 🐾).');
    assert.equal(keyText('Hodaj. [F] ih osvijetli, pa pritisni [E].'), 'Hodaj. Gumb 👃 njuh ih osvijetli, pa pritisni gumb 🐾.');
    assert.equal(keyText('[E]'), 'gumb 🐾'); // samostalno, npr. u zagradi iza „razgovor”
    assert.equal(keyText('Kopaj (F pa E), izvedi 3 pokreta (drži B, 6–0 ili 🎭).'), 'Kopaj (👃 pa 🐾), izvedi 3 pokreta (🎭).');
    globalThis.document = { body: { classList: { contains: (c) => c === 'padMode' } } };
    assert.equal(keyText('Otvori torbu (I). Njuškaj (F), pa radi (E). Drži [Skok], trči: [Shift].'), 'Otvori torbu (▼). Njuškaj (Y), pa radi (X). Drži A, trči: RT.');
    globalThis.document = { body: { classList: { contains: () => false } } };
    assert.equal(keyText('Otvori torbu (I).'), 'Otvori torbu (I).');
  } finally {
    globalThis.document = prije;
  }
});

test('tuđa skripta koju blokira preglednik nije greška igre', () => {
  const cuo = {};
  const okolina = { location: { origin: 'https://igra.test' }, document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {} } };
  okolina.window = { addEventListener: (v, f) => { (cuo[v] ||= []).push(f); } };
  new Function('window', 'document', 'location', 'setTimeout', readFileSync(new URL('../public/js/rano.js', import.meta.url), 'utf8'))(okolina.window, okolina.document, okolina.location, () => 0);
  const javi = (src) => cuo.error[0]({ target: { tagName: 'SCRIPT', src } });
  javi('https://brojac.example/beacon.js');
  assert.equal(okolina.window.__bsRane.length, 0);
  javi('https://igra.test/js/main.js?o=1');
  assert.equal(okolina.window.__bsRane.length, 1);
});
