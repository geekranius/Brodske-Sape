// Izlazak iz igre na početni ekran: server odmah oslobodi psa, a napredak ne zapne za sljedeći ulazak.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Net } from '../public/js/net.js';
import { Racun } from '../public/js/racun.js';

test('odlazak: server dobije „leave”, a poruke o prekinutoj vezi nema', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const net = new Net();
  const poslano = [];
  let prekid = 0;
  let zatvoreno = 0;
  net.on('disconnected', () => prekid++);
  const link = { send: (m) => poslano.push(m.t), close: () => (zatvoreno++, link.onclose?.()) };
  net.attach(link, 'rtc');
  net.odlazak();
  assert.deepEqual(poslano, ['hello', 'leave']);
  assert.equal(net.connected, false);
  // nova veza smije krenuti prije nego što se stara zatvori
  net.attach({ send() {}, close() {} }, 'local');
  t.mock.timers.tick(2000);
  assert.equal(zatvoreno, 1);
  assert.equal(prekid, 0);
  assert.equal(net.connected, true);
});

test('kraj igre ne gasi igru u koju je igrač u međuvremenu ušao', async () => {
  const druga = { dogId: 'mo' };
  const r = { game: { dogId: 'roxy' }, flush: async () => (r.game = druga), stopBridge: () => assert.fail('veza nove igre') };
  await Racun.prototype.endGame.call(r);
  assert.equal(r.game, druga);
});

test('izlaz je u izborniku i u postavkama', () => {
  const citaj = (f) => readFileSync(new URL('../public/js/' + f, import.meta.url), 'utf8');
  assert.match(citaj('izbornik.js'), /data-izb="pocetna"/);
  assert.match(citaj('platform.js'), /data-act="pocetna"/);
});
