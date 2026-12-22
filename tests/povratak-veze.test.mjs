// Povratak nakon pukle veze: isti pas, ista ekipa i ista parcela, i kad server prekid još nije primijetio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GameHost, AWAY_MS } from '../public/js/hostcore.js';

function server(t, opts = {}) {
  const h = new GameHost({ store: {}, ...opts });
  h.staniOtkucaj();
  t.after(() => h.stop());
  const veza = async (join) => {
    const v = { box: [], zatvorena: false };
    v.c = h.connect({ send: (m) => v.box.push(JSON.parse(JSON.stringify(m))), close: () => (v.zatvorena = true) });
    v.salji = (m) => h.receive(v.c, m);
    v.zadnja = (tip) => v.box.findLast((m) => m.t === tip);
    v.salji({ t: 'join', potvrde: 1, ...join });
    await new Promise((r) => setTimeout(r, 0));
    return v;
  };
  return { h, veza };
}

test('nova veza s ključem nastavka zamijeni staru koju server još drži otvorenom', async (t) => {
  const { h, veza } = server(t);
  const a = await veza({ name: 'Ana', dogId: 'roxy' });
  const b = await veza({ name: 'Bruno', dogId: 'mo' });
  a.salji({ t: 'ekipa', a: 'stvori', zeli: 3 });
  const ekipa = a.zadnja('ekipe').list[0].id;
  b.salji({ t: 'ekipa', a: 'udi', id: ekipa });
  const { you, nastavak } = b.zadnja('joined');
  a.box.length = 0;
  const b2 = await veza({ name: 'Bruno', dogId: 'mo', nastavak });
  assert.equal(b2.zadnja('join_error'), undefined);
  assert.equal(b2.zadnja('joined').resumed, true);
  assert.equal(b2.zadnja('joined').you.id, you.id);
  assert.ok(b.zatvorena);
  assert.equal(h.players.size, 2);
  assert.deepEqual(b2.zadnja('ekipe').list[0].clanovi.map((c) => c.ime), ['Ana', 'Bruno']);
  assert.ok(!a.box.some((m) => m.t === 'peer_leave' || m.t === 'peer_join'), 'ostali ne vide odlazak ni dolazak');
  // zakašnjelo zatvaranje stare veze ne smije maknuti psa koji se vratio
  h.disconnect(b.c);
  assert.equal(h.players.size, 2);
  assert.ok(!h.players.get(you.id).away);
});

test('krivi ključ ili tuđi pas ne preuzima tuđe mjesto', async (t) => {
  const { h, veza } = server(t);
  const a = await veza({ name: 'Ana', dogId: 'roxy' });
  const { nastavak } = a.zadnja('joined');
  const x = await veza({ name: 'Ana', dogId: 'roxy', nastavak: 'nije-taj' });
  assert.match(x.zadnja('join_error').reason, /već igra/);
  const y = await veza({ name: 'Iva', dogId: 'mo', nastavak });
  assert.ok(!y.zadnja('joined').resumed);
  assert.ok(!a.zatvorena);
  assert.equal(h.players.size, 2);
});

test('s računima: isti račun zadrži mjesto, drugi račun s istim ključem ne', async (t) => {
  const { h, veza } = server(t, { verifyTicket: async (u) => ({ racun: u, ime: u }) });
  const a = await veza({ dogId: 'roxy', ulaznica: 'Ana' });
  const { you, nastavak } = a.zadnja('joined');
  const x = await veza({ dogId: 'roxy', ulaznica: 'Iva', nastavak });
  assert.ok(!x.zadnja('joined').resumed);
  assert.ok(!a.zatvorena);
  const a2 = await veza({ dogId: 'roxy', ulaznica: 'Ana', nastavak });
  assert.equal(a2.zadnja('joined').you.id, you.id);
  assert.equal(a.zadnja('odjavljen'), undefined);
  assert.equal(h.players.size, 2);
});

test('tko se ne vrati na vrijeme, odlazi', async (t) => {
  const { h, veza } = server(t);
  const a = await veza({ name: 'Ana', dogId: 'roxy' });
  h.disconnect(a.c);
  h.dropAway(Date.now() + AWAY_MS - 1000);
  assert.equal(h.players.size, 1);
  h.dropAway(Date.now() + AWAY_MS + 1000);
  assert.equal(h.players.size, 0);
});

test('dar poslan u puklu vezu stigne nakon povratka, a potvrđeni se ne šalje opet', async (t) => {
  const { veza } = server(t);
  const a = await veza({ name: 'Ana', dogId: 'roxy' });
  const b = await veza({ name: 'Bruno', dogId: 'mo' });
  const { you, nastavak } = b.zadnja('joined');
  const daruj = (n) => a.salji({ t: 'gift', to: you.id, kind: 'mat', id: 'metal', n, nonce: `n${n}` });
  daruj(1);
  b.salji({ t: 'gift_imam', gid: b.zadnja('gift').gid });
  daruj(2); // ovaj nije potvrđen
  const b2 = await veza({ name: 'Bruno', dogId: 'mo', nastavak });
  assert.deepEqual(b2.box.filter((m) => m.t === 'gift').map((m) => m.n), [2]);
});
