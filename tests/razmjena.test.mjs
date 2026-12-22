// Razmjena među igračima: što se smije dati, dogovor preko servera i sigurna predaja.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { js } = await sviSvjetovi();
const R = await js('razmjena-podaci.js');
const { GameHost } = await js('hostcore.js');
const { UKRASI } = await js('ukrasi-podaci.js');
const { ITEMS, TREATS, COLLECTIONS } = await js('content.js');

const poslastica = Object.keys(TREATS)[0];

test('stavke: poznate vrste prolaze, sve drugo pada', () => {
  assert.deepEqual(R.cistiStavku({ k: 'mat', id: 'metal', n: 3, x: 1 }), { k: 'mat', id: 'metal', n: 3 });
  assert.deepEqual(R.cistiStavku({ k: 'kosti', id: 'bilo', n: 50 }), { k: 'kosti', id: 'kosti', n: 50 });
  assert.ok(R.cistiStavku({ k: 'res', id: 'daska', n: 20 }));
  assert.ok(R.cistiStavku({ k: 'gem', id: 'rubin_1', n: 1 }));
  assert.ok(R.cistiStavku({ k: 'treat', id: poslastica, n: 1 }));
  assert.ok(R.cistiStavku({ k: 'item', id: 'hat_cap', n: 1 }));
  assert.ok(R.cistiStavku({ k: 'piece', id: `${COLLECTIONS[0].id}:${COLLECTIONS[0].items[0].id}`, n: 1 }));
  for (const s of [null, 5, {}, { k: 'xp', id: 'xp', n: 5 }, { k: 'item', id: 'nema', n: 1 }, { k: 'item', id: 'hat_cap', n: 2 },
    { k: 'mat', id: 'metal', n: 0 }, { k: 'mat', id: 'metal', n: -3 }, { k: 'mat', id: 'metal', n: NaN }, { k: 'mat', id: 'metal', n: 1e9 },
    { k: 'treat', id: 'constructor', n: 1 }, { k: 'res', id: 'toString', n: 1 }, { k: 'constructor', id: 'x', n: 1 }]) assert.equal(R.cistiStavku(s), null, JSON.stringify(s));
});

test('ukrasi i stvari za podršku ne mogu se dati ni pod jednom vrstom', () => {
  for (const id of Object.keys(UKRASI)) for (const k of [...Object.keys(R.VRSTE).filter((x) => x !== 'kosti'), 'ukras']) assert.equal(R.cistiStavku({ k, id, n: 1 }), null, `${k}:${id}`);
});

test('vezana oprema ne može se dati', () => {
  ITEMS.hat_cap.vezano = true;
  try {
    assert.equal(R.cistiStavku({ k: 'item', id: 'hat_cap', n: 1 }), null);
    assert.ok(R.neMozeSeDati('item', 'hat_cap'));
  } finally {
    delete ITEMS.hat_cap.vezano;
  }
});

test('nađeni predmet putuje cijeli, a prejak ili s previše ukrasa ne prolazi', async () => {
  const { noviPredmet } = await js('oprema-podaci.js');
  const id = noviPredmet({ razina: 20, rarity: 'legendary', slot: 'hat' });
  const s = R.cistiStavku({ k: 'item', id, n: 1, m: { u: 2, s: ['g:rubin_2'] } });
  assert.deepEqual(s, { k: 'item', id, n: 1, m: { u: 2, s: ['g:rubin_2'] } });
  assert.deepEqual(R.cistiStavku(JSON.parse(JSON.stringify(s))), s);
  for (const m of [{ u: 99 }, { s: Array(9).fill('g:rubin_2') }, { s: ['g:laz_9'] }]) assert.equal(R.cistiStavku({ k: 'item', id, n: 1, m }), null);
  assert.equal(R.cistiStavku({ k: 'item', id, n: 1, v: 1 }), null);
});

test('ponuda: jedna loša stavka ili duplikat ruši cijelu', () => {
  assert.equal(R.cistiPonudu([{ k: 'mat', id: 'metal', n: 1 }, { k: 'item', id: 'nema', n: 1 }]), null);
  assert.equal(R.cistiPonudu([{ k: 'mat', id: 'metal', n: 1 }, { k: 'mat', id: 'metal', n: 1 }]), null);
  assert.equal(R.procjena([{ k: 'kosti', id: 'kosti', n: 500 }], []), 'poklon');
  assert.equal(R.procjena([{ k: 'kosti', id: 'kosti', n: 500 }], [{ k: 'res', id: 'daska', n: 1 }]), 'malo');
  assert.equal(R.procjena([{ k: 'kosti', id: 'kosti', n: 500 }], [{ k: 'kosti', id: 'kosti', n: 400 }]), '');
});

// ------------------------------------------------------------ server
function igra(t, imena = ['Ana', 'Bruno', 'Cvita']) {
  const h = new GameHost({ store: {} });
  t.after(() => h.stop());
  const ig = imena.map((ime, i) => {
    const p = { ime, box: [], dog: ['roxy', 'mo', 'koda'][i] };
    p.spoji = (nastavak) => {
      p.c = h.connect({ send: (m) => p.box.push(JSON.parse(JSON.stringify(m))), close() {} });
      h.receive(p.c, { t: 'join', name: ime, dogId: p.dog, ...(nastavak ? { nastavak } : {}) });
      p.nastavak = p.box.findLast((m) => m.t === 'joined').nastavak;
    };
    p.spoji();
    p.id = p.c.player.id;
    p.s = (a, o = {}) => h.receive(p.c, { t: 'razmjena', a, ...o });
    p.zadnja = (a) => p.box.findLast((m) => m.t === 'razmjena' && m.a === a);
    p.ima = (a) => p.box.some((m) => m.t === 'razmjena' && m.a === a);
    return p;
  });
  return { h, ig };
}
function otvori(a, b) {
  a.s('pozovi', { za: b.id });
  b.s('prihvati', { od: a.id });
  return a.zadnja('stanje').id;
}
const rev = (p) => p.zadnja('stanje').rev;
const kapa = { k: 'item', id: 'hat_cap', n: 1 };
const metal = { k: 'mat', id: 'metal', n: 5 };

test('dogovor: svatko dobije točno ono što je drugi dao, tek kad su oboje predali', (t) => {
  const { h, ig: [a, b] } = igra(t);
  const id = otvori(a, b);
  a.s('ponuda', { id, l: [kapa] });
  b.s('ponuda', { id, l: [metal] });
  assert.deepEqual(a.zadnja('stanje').on.l, [metal]);
  a.s('slazem', { id, da: true, rev: rev(a) });
  assert.ok(!a.ima('uzmi'));
  b.s('slazem', { id, da: true, rev: rev(b) });
  const ua = a.zadnja('uzmi');
  const ub = b.zadnja('uzmi');
  assert.notEqual(ua.k, ub.k);
  a.s('uzeto', { id, k: ua.k, ok: true });
  assert.ok(!b.ima('ishod'), 'dok drugi nije predao, nitko ništa ne dobiva');
  b.s('uzeto', { id, k: ua.k, ok: true });
  assert.ok(!b.ima('ishod'), 'tuđi ključ ne vrijedi');
  b.s('uzeto', { id, k: ub.k, ok: true });
  assert.equal(a.zadnja('ishod').ishod, 'gotovo');
  assert.deepEqual(a.zadnja('ishod').l, [metal]);
  assert.deepEqual(b.zadnja('ishod').l[0].id, 'hat_cap');
  assert.equal(h.razmjena.map.size, 0);
});

test('promjena ponude poništava pristanak, a pristanak na staru ponudu ne vrijedi', (t) => {
  const { ig: [a, b] } = igra(t);
  const id = otvori(a, b);
  a.s('slazem', { id, da: true, rev: rev(a) });
  assert.equal(a.zadnja('stanje').ja.ok, false, 'prazna razmjena nema smisla');
  a.s('ponuda', { id, l: [kapa] });
  b.s('ponuda', { id, l: [metal] });
  const stari = rev(a);
  a.s('slazem', { id, da: true, rev: stari });
  assert.ok(b.zadnja('stanje').on.ok);
  b.s('ponuda', { id, l: [{ ...metal, n: 1 }] });
  assert.equal(b.zadnja('stanje').on.ok, false);
  a.s('slazem', { id, da: true, rev: stari });
  assert.equal(a.zadnja('stanje').ja.ok, false);
  b.s('ponuda', { id, l: [{ k: 'item', id: 'izmisljeno', n: 1 }] });
  assert.deepEqual(a.zadnja('stanje').on.l, [{ ...metal, n: 1 }], 'izmišljena stvar se ne prima');
});

test('ako jedna strana ne preda ili kasni, oboje dobiju svoje natrag', (t) => {
  const { h, ig: [a, b] } = igra(t);
  for (const nacin of ['nema', 'kasni']) {
    const id = otvori(a, b);
    a.s('ponuda', { id, l: [kapa] });
    a.s('slazem', { id, da: true, rev: rev(a) });
    b.s('slazem', { id, da: true, rev: rev(b) });
    a.s('uzeto', { id, k: a.zadnja('uzmi').k, ok: true });
    if (nacin === 'nema') b.s('uzeto', { id, k: b.zadnja('uzmi').k, ok: false });
    else h.razmjena.tik(Date.now() + R.PREDAJA_MS + 1);
    assert.equal(a.zadnja('ishod').ishod, 'vraceno', nacin);
    assert.equal(b.zadnja('ishod').ishod, 'vraceno', nacin);
    assert.equal(h.razmjena.razmjenaOd(a.id), null);
  }
});

test('puknuta veza usred predaje: igrač po povratku sazna ishod', (t) => {
  const { h, ig: [a, b] } = igra(t);
  const id = otvori(a, b);
  a.s('ponuda', { id, l: [kapa] });
  b.s('ponuda', { id, l: [metal] });
  a.s('slazem', { id, da: true, rev: rev(a) });
  b.s('slazem', { id, da: true, rev: rev(b) });
  const k = a.zadnja('uzmi').k;
  a.s('uzeto', { id, k, ok: true });
  h.disconnect(a.c);
  b.s('uzeto', { id, k: b.zadnja('uzmi').k, ok: true });
  assert.equal(b.zadnja('ishod').ishod, 'gotovo');
  assert.ok(!a.ima('ishod'));
  a.spoji(a.nastavak);
  a.s('ishod', { k });
  assert.equal(a.zadnja('ishod').ishod, 'gotovo');
  assert.deepEqual(a.zadnja('ishod').l, [metal]);
  a.s('ishod', { k: 'nepoznat' });
  assert.equal(a.zadnja('ishod').ishod, 'nepoznato');
});

test('odlazak prije dogovora prekida razmjenu', (t) => {
  const { h, ig: [a, b] } = igra(t);
  otvori(a, b);
  h.disconnect(a.c);
  assert.match(b.zadnja('kraj').text, /Ana/);
  assert.equal(h.razmjena.map.size, 0);
});

test('pozivi: odbijanje, istek, zauzetost i treći igrač koji se ne može umiješati', (t) => {
  const { h, ig: [a, b, c] } = igra(t);
  a.s('pozovi', { za: b.id });
  c.s('prihvati', { od: a.id });
  assert.ok(!c.ima('stanje'));
  b.s('odbij', { od: a.id });
  assert.ok(a.ima('odbijeno'));
  a.s('pozovi', { za: b.id });
  assert.match(a.zadnja('nemoze').text, /kasnije/);
  c.s('pozovi', { za: a.id });
  h.razmjena.tik(Date.now() + R.POZIV_MS + 1);
  assert.ok(c.zadnja('odbijeno').istek);
  assert.ok(a.ima('poziv_kraj'));
  // oboje zovu jedno drugo → odmah otvoreno
  c.s('pozovi', { za: b.id });
  b.s('pozovi', { za: c.id });
  const id = c.zadnja('stanje').id;
  c.s('ponuda', { id, l: [metal] });
  a.s('ponuda', { id, l: [kapa] });
  a.s('prekini', { id });
  assert.equal(h.razmjena.map.size, 1, 'treći ne može prekinuti ni mijenjati');
  a.s('pozovi', { za: c.id });
  assert.match(a.zadnja('nemoze').text, /drugoj razmjeni/);
});

test('poklon: server propušta pravu stvar, a ukras vraća pošiljatelju', (t) => {
  const { h, ig: [a, b] } = igra(t);
  h.receive(a.c, { t: 'gift', to: b.id, kind: 'item', id: 'hat_cap', n: 1, nonce: 'x1' });
  assert.equal(b.box.findLast((m) => m.t === 'gift').id, 'hat_cap');
  assert.equal(a.box.findLast((m) => m.t === 'gift_ok').nonce, 'x1');
  const prije = b.box.filter((m) => m.t === 'gift').length;
  h.receive(a.c, { t: 'gift', to: b.id, kind: 'item', id: Object.keys(UKRASI)[0], n: 1, nonce: 'x2' });
  assert.equal(b.box.filter((m) => m.t === 'gift').length, prije);
  assert.ok(a.box.findLast((m) => m.t === 'gift_fail').zabranjeno);
});

test('prije predaje: „spremljeno” samo ako je račun stvarno primio najnoviji napredak', async (t) => {
  globalThis.window ??= { addEventListener() {} };
  const { Racun } = await js('racun.js');
  const r = new Racun('http://test');
  r.state = { token: 'x', id: '1', ime: 'Ana' };
  r.game = { dogId: 'roxy', igra: 'i', data: null, dirty: false };
  t.after(() => clearTimeout(r.saveTimer));
  let poslano = [];
  let kako = 'ok';
  const pravi = globalThis.fetch;
  t.after(() => { globalThis.fetch = pravi; });
  globalThis.fetch = async (u, o) => {
    poslano.push(JSON.parse(o.body).data.bones);
    if (kako === 'nema') throw new Error('mreža');
    return { ok: kako === 'ok', status: kako === 'ok' ? 200 : 409, json: async () => (kako === 'ok' ? {} : { drugdje: true, error: 'drugdje' }) };
  };
  r.save({ bones: 1 });
  const prvo = r.flush();
  r.save({ bones: 2 }); // promjena dok prvo spremanje još traje
  assert.equal(await r.spremiSada(), true);
  await prvo;
  assert.equal(poslano.at(-1), 2);
  kako = 'nema';
  r.save({ bones: 3 });
  assert.equal(await r.spremiSada(), false);
  kako = 'drugdje';
  assert.equal(await r.spremiSada(), false);
});
