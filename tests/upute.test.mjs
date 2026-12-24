// „Kako se igra”: svaki sport i svaka igra ima upute, a tipke rade i ne puštaju miš.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';

register('./pomoc/three-hook.mjs', import.meta.url);
const { UPUTE, kljucUpute } = await import('../public/js/upute-podaci.js');
const { znakTipke, znakovi } = await import('../public/js/upute.js');
const { SPORTOVI, SPORT, sportoviOvdje, naTerenu } = await import('../public/js/sport-popis.js');
const { ZIMSKI_SPORTOVI } = await import('../public/js/papuk-sadrzaj.js');
const { ZABAVA_IDS } = await import('../public/js/zabava-sadrzaj.js');
const { brojPoteza } = await import('../public/js/igra-tipke.js');
const { IzlazIgre } = await import('../public/js/izlaz-igre.js');
const { Sportovi } = await import('../public/js/sport.js');
const { KosarkaIgra, sansaSuta, TEREN } = await import('../public/js/sport-kosarka-pravila.js');

test('svaki sport, zimska igra i mini igra ima cilj i tipke', () => {
  const treba = [...SPORTOVI.map((s) => s.id), ...Object.values(ZIMSKI_SPORTOVI).map((s) => `z_${s.kind}`), ...ZABAVA_IDS.map((id) => `m_${id}`)];
  for (const id of treba) {
    const U = UPUTE[id];
    assert.ok(U?.cilj && U.tipke.length, `${id} nema uputa`);
    for (const [oznake, sto, o] of U.tipke) {
      assert.ok(sto && oznake.split(' ').every((t) => /^(LR|UD|MOVE|SPACE|SHIFT|GAS|KOCI|NOS|TURBO|[EFB1-5])$/.test(t)), `${id}: ${oznake}`);
      if (/\d/.test(oznake)) assert.ok(o?.ik && U.pad, `${id}: broj na mobitelu treba sliku gumba, a na kontroleru njegov gumb`);
    }
  }
});

test('oznake prate uređaj: tipkovnica, dodir i kontroler', () => {
  const naziv = (k) => ({ Space: 'razmaknica', KeyA: 'A', KeyD: 'D' })[k] || k;
  const red = ['SPACE 1', '', { ik: '🏓' }];
  const [skok, klik] = znakovi(red, { nacin: 'tipke', id: 'stolni', naziv });
  assert.equal(skok, 'razmaknica');
  assert.match(klik, /misZnak l.*lijevi klik/);
  assert.equal(znakTipke('3', { id: 'stolni', naziv }), 'KeyE');
  assert.match(znakTipke('3', { id: 'nogomet', naziv }), /misZnak l/);
  assert.deepEqual(znakovi(red, { nacin: 'dodir' }), ['⤒', '🏓']);
  assert.deepEqual(znakovi(red, { nacin: 'pad' }), ['A', 'X']);
  assert.equal(znakTipke('LR', { naziv }), 'A D');
  assert.equal(znakTipke('2', { nacin: 'pad', pad: 'led' }), 'RB + B');
});

test('ploča zna koja igra traje', () => {
  assert.equal(kljucUpute({ sportovi: { run: { faza: 'igra', def: SPORT.stolni } } }), 'stolni');
  assert.equal(kljucUpute({ zima: { run: { phase: 'go', d: { kind: 'hokej' } } } }), 'z_hokej');
  assert.equal(kljucUpute({ zabava: { run: { id: 'disk' } } }), 'm_disk');
  assert.equal(kljucUpute({}), null);
});

test('sport se može početi bilo gdje na njegovu terenu, ne samo kod prijave', () => {
  for (const s of SPORTOVI) {
    assert.ok(naTerenu(s, s.prijava.x, s.prijava.z), `${s.id}: prijava je izvan terena`);
    assert.equal(sportoviOvdje(s.region || 'divljina', s.prijava.x, s.prijava.z)[0], s);
  }
  assert.equal(sportoviOvdje('divljina', 1120, 62)[0].id, 'stolni', 'uz sam stol');
  assert.equal(sportoviOvdje('divljina', 920, 0).length, 0, 'na trgu nema terena');
  assert.equal(sportoviOvdje('brod', 1120, 62).length, 0);
});

test('dok sport traje, tipke 1–4 ne stignu do trake moći, a prozori se ne otvaraju', () => {
  const stiglo = [];
  const s = Object.create(Sportovi.prototype);
  Object.assign(s, { g: {}, run: { faza: 'igra', def: { id: 'stolni' }, igra: { gumbi: () => [{ id: 'a' }, { id: 'b' }], radnja: (id, d) => stiglo.push([id, d]) } } });
  for (const c of ['Digit1', 'Digit2', 'Digit3', 'Digit0', 'KeyI', 'KeyM', 'KeyG', 'KeyE', 'Mouse0', 'Mouse2']) assert.equal(s.naTipku(c), true, c);
  for (const c of ['KeyW', 'KeyA', 'Space', 'ShiftLeft', 'Escape', 'Enter']) assert.equal(s.naTipku(c), false, c);
  assert.deepEqual(stiglo, [['a', true], ['b', true], ['a', true], ['b', true]]);
  assert.equal(s.padGumb(3, true), true);
  assert.deepEqual(stiglo.at(-1), ['b', true]);
  s.run = null;
  assert.equal(s.naTipku('Digit1'), false);
  // redoslijed u igri: sport prije trake u Divljini
  const src = readFileSync(new URL('../public/js/game.js', import.meta.url), 'utf8');
  assert.ok(src.indexOf('this.sportovi?.naTipku(') < src.indexOf('this.gradnja?.uDivljini && this.gradnja.onKey(e.code)) {'));
});

test('košarka: u skoku lopta ostaje kod psa, a šut uvijek ide prema košu', () => {
  const I = new KosarkaIgra({ sastav: [{ id: 'a', ekipa: 0, s: { preciznost: 0.5, skok: 1, snaga: 0.5, okretnost: 0.5, brzina: 0.5 } }], sjeme: 2, trening: true });
  const p = I.poId.get('a');
  Object.assign(p, { x: TEREN.x + 5, z: TEREN.z + 3, ry: Math.PI, dy: 1.1 }); // gleda od koša
  I.uzmi(p);
  for (let i = 0; i < 30; i++) I.korak(1 / 30);
  assert.equal(I.kod, p);
  assert.ok(I.lopta.y > TEREN.y + 1.8 && Math.hypot(I.lopta.x - p.x, I.lopta.z - p.z) < 0.6, 'lopta je uz psa u zraku');
  I.r = () => 0.99; // i promašaj leti do obruča
  I.potez('a', 'sut', 0.05, Math.PI);
  const K = I.kos(0);
  while (I.let) I.korak(1 / 60);
  assert.ok(Math.hypot(I.lopta.x - K.x, I.lopta.z - K.z) < 1);
  assert.ok(sansaSuta(0.05, 5, 0.9) > sansaSuta(0.05, 5, 0.1) + 0.1, 'brzi šut: precizan pas pogađa češće');
  assert.ok(sansaSuta(0.05, 5, 0.9) < 0.8, 'dobra mjera i dalje je bolja');
});

test('raspored kao u poznatim igrama: lijevi klik šut, desni dodavanje, E uzmi, Q finta', () => {
  for (const id of ['nogomet', 'kosarka', 'z_hokej']) assert.deepEqual(['KeyE', 'Mouse2', 'Mouse0', 'KeyQ'].map((c) => brojPoteza(c, id)), [1, 2, 3, 4], id);
  assert.deepEqual(['Mouse0', 'Mouse2', 'KeyE', 'KeyQ', 'Digit2'].map((c) => brojPoteza(c, 'stolni')), [1, 2, 3, 4, 2]);
  // laptop bez miša: J i K su klikovi, L, I i O ostali potezi
  assert.deepEqual(['KeyJ', 'KeyK', 'KeyL', 'KeyI', 'KeyO'].map((c) => brojPoteza(c, 'nogomet')), [3, 2, 1, 4, 5]);
  for (const id of ['stolni', 'skate']) assert.deepEqual(['KeyJ', 'KeyK', 'KeyL', 'KeyI', 'KeyO'].map((c) => brojPoteza(c, id)), [1, 2, 3, 4, 5], id);
  assert.deepEqual(['KeyJ', 'KeyK', 'KeyL', 'KeyI'].map((c) => brojPoteza(c, 'curling')), [0, 1, 0, 0]);
  for (const id of ['skate', 'z_daska', 'z_ples']) assert.equal(brojPoteza('KeyE', id), 0, `${id}: E je izlaz`);
  for (const id of Object.keys(UPUTE)) for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'KeyH', 'Escape']) assert.equal(brojPoteza(c, id), 0, `${id}: ${c}`);
});

test('Esc i 9 uvijek nude izlaz, a drugi pritisak na 9 ili Enter izlazi', () => {
  let van = 0;
  const x = Object.create(IzlazIgre.prototype);
  Object.assign(x, { otvoreno: false, g: { sportovi: { run: {}, izadi: () => van++ } }, el: { classList: { toggle() {} } }, uhvatiMis() {} });
  globalThis.document ??= { pointerLockElement: null };
  assert.equal(x.naTipku('Digit9'), true);
  assert.equal(x.otvoreno, true);
  assert.equal(x.naTipku('Digit9'), true);
  assert.equal(van, 1);
  x.naTipku('Escape');
  x.naTipku('Escape'); // isti pritisak: preglednik javi i pušten miš i tipku
  assert.equal(x.otvoreno, true);
  x.od = -1000;
  x.naTipku('Escape');
  assert.equal(x.otvoreno, false);
  x.naTipku('Escape');
  x.naTipku('Enter');
  assert.equal(van, 2);
  x.g.sportovi.run = null;
  assert.equal(x.naTipku('Digit9'), false, 'izvan igre 9 je obična tipka');
});

test('kontroler: View pita pa izlazi, B nastavlja, a A ostaje igri', () => {
  let van = 0;
  const x = Object.create(IzlazIgre.prototype);
  Object.assign(x, { otvoreno: false, g: { zima: { imaPoteze: true, odustani: () => van++ } }, el: { classList: { toggle() {} } }, uhvatiMis() {} });
  assert.equal(x.naGumb(1, true), false, 'dok izbor nije otvoren, B je potez');
  assert.equal(x.naGumb(8, true), true);
  assert.equal(x.naGumb(8, false), true);
  assert.equal(x.otvoreno, true);
  assert.equal(x.naGumb(0, true), false);
  assert.equal(x.naGumb(1, true), true);
  assert.deepEqual([x.otvoreno, van], [false, 0]);
  x.naGumb(8, true);
  x.naGumb(8, true);
  assert.equal(van, 1);
  x.g.zima = null;
  assert.equal(x.naGumb(8, true), false, 'izvan igre View otvara kartu');
});

test('gumbi za skok i trk pišu što stvarno rade, a bez uloge se ne vide', async () => {
  const { ulogeGumba, SKOK_U_IGRI, SKOK, TRK } = await import('../public/js/uloge-gumba.js');
  const { UPUTE: U } = await import('../public/js/upute-podaci.js');
  for (const id of Object.keys(SKOK_U_IGRI)) assert.ok(U[id], `${id} nema upute`);
  const sport = (id, vozi, gumbi = []) => ulogeGumba({ sportovi: { run: { faza: 'igra', def: { id }, igra: { vozi, gumbi: () => gumbi } } } });
  assert.deepEqual(ulogeGumba({}), { skok: SKOK, trk: TRK });
  assert.deepEqual(sport('nogomet', false), { skok: SKOK, trk: TRK });
  assert.deepEqual(sport('trcanje', true), { skok: null, trk: null });
  assert.deepEqual(sport('veslanje', true, [{ id: 'g', naSkok: true, icon: '🚣', name: 'Vuci' }]), { skok: { ikona: '🚣', ime: 'Vuci' }, trk: null });
  for (const id of ['auti', 'motori', 'bicikli', 'buggy']) assert.deepEqual(sport(id, true, [{ skok: true }]), { skok: SKOK_U_IGRI[id], trk: null });
  const zima = (kind) => ulogeGumba({ zima: { run: { phase: 'go', d: { kind } } } });
  assert.equal(zima('pista').skok.ime, 'koči');
  assert.equal(zima('hokej').trk, null);
  assert.equal(zima('zaprega').trk, TRK);
  const bob = (t, gurao = 0) => ulogeGumba({ zima: { run: { phase: 'go', d: { kind: 'bob' }, bob: { t }, gurao } } }).skok;
  assert.equal(bob(1).ime, 'Guraj');
  assert.equal(bob(1, 6), null, 'dosta je guranja');
  assert.equal(bob(5), null, 'poslije zaleta se samo skreće');
  assert.equal(ulogeGumba({ letenje: { vozi: true, v: { m: 'zmaj' } } }).skok.ime, 'zamah');
  assert.deepEqual(ulogeGumba({ cuda: { vozi: true, v: { m: 'tobogan' } } }), { skok: null, trk: null });
  assert.deepEqual(ulogeGumba({ vlak: { sjedim: true } }), { skok: { ikona: '📯', ime: 'Truba' }, trk: null });
  assert.equal(ulogeGumba({ zabava: { run: { id: 'pecanje' } } }).skok.ime, 'Povuci');
  assert.deepEqual(ulogeGumba({ swimming: true }), { skok: null, trk: null });
});
