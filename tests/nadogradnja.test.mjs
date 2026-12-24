// Server iz konzole prelazi na novu verziju i s igračima: najava, čekanje utakmica i povratak igrača.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GameHost } from '../public/js/hostcore.js';
import { Nadogradnja, PORUKE_SERVERA, NAJAVA_S } from '../public/js/nadogradnja-host.js';
import { Najava, zapamtiPovratak, uzmiPovratak } from '../public/js/nadogradnja.js';

async function proba(t, { igrac = true } = {}) {
  const host = new GameHost({ store: {}, version: '1.0.0' });
  host.staniOtkucaj();
  t.after(() => host.stop());
  const box = [];
  const c = host.connect({ send: (m) => box.push(m), close() {} });
  if (igrac) {
    host.receive(c, { t: 'join', name: 'Ana', dogId: 'roxy' });
    await new Promise((r) => setTimeout(r, 0));
  }
  const sat = { t: 1e6 };
  let ziva = '1.0.0';
  const n = new Nadogradnja({
    host, moja: '1.0.0', sada: () => sat.t, dohvati: async () => ziva,
    cekaj: async (ms) => { sat.t += ms; sat.svake?.(); await new Promise((r) => setImmediate(r)); },
  });
  const objavi = async (v) => { ziva = v; await n.pogledaj(); };
  return { host, c, box, n, sat, objavi };
}
const najave = (box) => box.filter((m) => m.t === 'nadogradnja');
const sys = (box, text) => box.filter((m) => m.t === 'sys' && m.text === text).length;

test('nova verzija je spremna tek kad je dvije minute vani, a povučena se zaboravi', async (t) => {
  const { n, sat, objavi } = await proba(t);
  await objavi('1.1.0');
  assert.equal(n.spremna, false);
  sat.t += 120_000;
  assert.equal(n.spremna, true);
  await objavi('1.0.0');
  assert.equal(n.spremna, false);
});

test('igrači vide odbrojavanje, a server se gasi nakon minute', async (t) => {
  const { n, sat, box, objavi } = await proba(t);
  await objavi('1.1.0');
  sat.t += 120_000;
  const od = sat.t;
  await n.prijelaz();
  const l = najave(box);
  assert.deepEqual([l[0].za, l.at(-1).za, l[0].v], [NAJAVA_S, 0, '1.1.0']);
  assert.equal(sys(box, PORUKE_SERVERA.najava), 1);
  assert.ok(sat.t - od >= NAJAVA_S * 1000 && sat.t - od < (NAJAVA_S + 5) * 1000);
});

test('prazan server i obično gašenje ne čekaju ništa', async (t) => {
  const prazan = await proba(t, { igrac: false });
  await prazan.objavi('1.1.0');
  prazan.sat.t += 120_000;
  const od = prazan.sat.t;
  await prazan.n.prijelaz();
  assert.equal(prazan.sat.t, od);
  const pun = await proba(t);
  await pun.n.prijelaz();
  assert.equal(najave(pun.box).length, 0);
});

test('igra se dočeka do kraja i kad traje dulje od sat vremena; samo zaboravljena ne drži server zauvijek', async (t) => {
  for (const [kraj, cekanje] of [[70 * 60, 70 * 60], [Infinity, 3 * 60 * 60]]) {
    const { host, n, sat, box, objavi } = await proba(t);
    await objavi('1.1.0');
    const od = sat.t;
    sat.t += 120_000;
    host.sport.sobe.set('x', { faza: 'igra', igraci: [] });
    sat.svake = () => sat.t - od >= kraj * 1000 && host.sport.sobe.clear();
    await n.prijelaz();
    const trajalo = (sat.t - od) / 1000;
    assert.ok(Math.abs(trajalo - cekanje - NAJAVA_S) < 5, `${trajalo}`);
    assert.equal(sys(box, PORUKE_SERVERA.ceka), 1);
    host.sport.sobe.clear();
  }
});

test('tko zaigra usred odbrojavanja, odgodi prijelaz do kraja svoje igre', async (t) => {
  const { host, c, n, sat, box, objavi } = await proba(t);
  await objavi('1.1.0');
  sat.t += 120_000;
  const od = sat.t;
  sat.svake = () => {
    const s = (sat.t - od) / 1000;
    if (s === 59) host.receive(c, { t: 'zauzet', z: true }); // npr. curling na uređaju, za koji server ne zna
    if (s === 600) host.receive(c, { t: 'zauzet', z: false });
  };
  await n.prijelaz();
  const l = najave(box).map((m) => m.za);
  const odgoda = l.indexOf(-1);
  assert.ok(odgoda > 0 && !l.slice(0, odgoda).includes(0));
  assert.equal(l[odgoda + 1], NAJAVA_S); // nakon igre odbrojavanje ide ispočetka
  assert.ok((sat.t - od) / 1000 >= 660);
});

test('gašenje servisa usred odbrojavanja ne čeka', async (t) => {
  const { n, sat, box, objavi } = await proba(t);
  await objavi('1.1.0');
  sat.t += 120_000;
  const prvi = n.prijelaz();
  await n.prijelaz();
  await prvi;
  assert.ok(najave(box).every((m) => m.za > 50));
});

test('igrač razlikuje najavljeni prijelaz od pukle veze', () => {
  let t = 1000;
  const n = new Najava(() => t);
  assert.deepEqual([n.jos, n.prelazi], [null, false]);
  n.primi({ za: 60, v: '1.1.0' });
  t += 20_000;
  assert.deepEqual([n.jos, n.prelazi], [40, false]);
  n.primi({ za: 0, v: '1.1.0' });
  assert.deepEqual([n.jos, n.prelazi, n.v], [0, true, '1.1.0']);
  n.primi({ za: -1 });
  assert.deepEqual([n.jos, n.prelazi], [null, false]);
});

test('povratak vrijedi jednom i samo nekoliko minuta', () => {
  const m = new Map();
  const s = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  zapamtiPovratak({ kod: 'ABCDEF', javni: true, pas: 'mo' }, s, 0);
  assert.equal(uzmiPovratak(s, 1000).kod, 'ABCDEF');
  assert.equal(uzmiPovratak(s, 1000), null);
  zapamtiPovratak({ kod: 'ABCDEF' }, s, 0);
  assert.equal(uzmiPovratak(s, 6 * 60_000), null);
  assert.equal(zapamtiPovratak({}, { setItem() { throw new Error('ne'); } }), false);
});

test('stranica starog servera iz konzole ne sazna za novu verziju, a host.mjs, igrači i nova stranica saznaju', async () => {
  const { verzijaZa } = await import('../cloudflare/src/serveri.js');
  const pitaj = (upit, origin) => verzijaZa(new Request('https://igra/api/status' + upit, { headers: origin ? { origin } : {} }), new URL('https://igra/api/status' + upit), '1.80.0');
  const ziva = pitaj('');
  assert.equal(ziva, '1.80.0');
  assert.equal(pitaj('', 'http://127.0.0.1:3077'), '1.76.1');
  assert.equal(pitaj('?ceka=1', 'http://127.0.0.1:3077'), ziva);
  assert.equal(pitaj('', 'https://igra'), ziva);
});
