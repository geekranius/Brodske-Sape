// Različite verzije igre u istoj sobi i kartica koja ostane otvorena preko objave (public/js/verzija.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { usporedi, zaGosta, pratiVerziju, PORUKE } from '../public/js/verzija.js';
import { GameHost } from '../public/js/hostcore.js';

test('usporedba verzija ide po brojevima, a nepoznata ne tvrdi ništa', () => {
  assert.ok(usporedi('1.9.0', '1.10.0') < 0);
  assert.ok(usporedi('2.0.0', '1.99.9') > 0);
  assert.equal(usporedi('1.52.0', '1.52.0'), 0);
  assert.equal(usporedi('', '1.52.0'), 0);
  assert.equal(usporedi('?', '1.52.0'), 0);
});

test('domaćin javi gostu sa starijom verzijom, a onome s istom ili novijom ne', () => {
  assert.equal(zaGosta('1.53.0', ''), PORUKE.gostStari); // stare igre ne šalju verziju
  assert.equal(zaGosta('1.53.0', '1.52.0'), PORUKE.gostStari);
  for (const v of ['1.53.0', '1.54.0', '?']) assert.equal(zaGosta('1.53.0', v), '');
  assert.equal(zaGosta('', ''), '');
});

test('poruka stiže kroz pravi ulazak u igru', async (t) => {
  const host = new GameHost({ store: {}, version: '1.53.0' });
  host.staniOtkucaj();
  t.after(() => host.stop());
  const udji = async (dogId, v) => {
    const poruke = [];
    const c = host.connect({ send: (m) => poruke.push(m), close() {} });
    host.receive(c, { t: 'join', name: `P${dogId}`, dogId, ...(v ? { v } : {}) });
    await new Promise((r) => setTimeout(r, 0));
    assert.ok(poruke.some((m) => m.t === 'joined'));
    return poruke.some((m) => m.t === 'sys' && m.text === PORUKE.gostStari);
  };
  assert.equal(await udji('roxy'), true);
  assert.equal(await udji('mo', '1.53.0'), false);
});

test('otvorena kartica javi novu verziju jednom', async () => {
  let t = 0;
  let ziva = '1.53.0';
  const javljeno = [];
  const doc = { visibilityState: 'visible', addEventListener() {} };
  const pogledaj = pratiVerziju({ moja: '1.53.0', dohvati: async () => ziva, javi: (v) => javljeno.push(v), doc, sada: () => t });
  const poslije = async (min) => { t += min * 60000; await pogledaj(); };
  await poslije(11);
  ziva = '1.54.0';
  await poslije(1); // prerano za novi upit
  assert.deepEqual(javljeno, []);
  await poslije(11);
  await poslije(11);
  assert.deepEqual(javljeno, ['1.54.0']);
});
