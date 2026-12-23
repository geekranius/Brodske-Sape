// Pokreti psa: popis je ispravan, server ih pušta, kotačić se popravi iz starog napretka,
// a model psa svaki pokret izvede bez propadanja kroz tlo i vrati se u stajanje.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { THREE, js } = await sviSvjetovi();
const P = await js('pokreti.js');
const { createDog } = await js('models.js');
const { GameHost } = await js('hostcore.js');

test('svaki pokret ima id, ime, sličicu i konačne brojke', () => {
  assert.equal(new Set(P.POKRET_IDS).size, P.POKRETI.length);
  for (const p of P.POKRETI) {
    assert.match(p.id, /^[a-z]{2,16}$/);
    assert.ok(p.icon && p.name);
    if (!p.f) continue;
    for (let t = 0; t < 12; t += 0.05) for (const [k, v] of Object.entries(p.f(t))) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${p.id}.${k} u ${t}`);
  }
});

test('kotačić: stari napredak dobije zadano, pokvaren se popravi, zamjena mjesta', () => {
  assert.deepEqual(P.popraviKotacic(undefined), P.KOTACIC_ZADANO);
  const k = P.popraviKotacic(['ples', 'ples', 'nema', null, 5]);
  assert.equal(k.length, 8);
  assert.equal(k[0], 'ples');
  assert.equal(new Set(k).size, 8);
  assert.ok(k.every((id) => P.POKRET_BY_ID[id]));
  const z = P.staviNaKotacic(P.KOTACIC_ZADANO, 0, 'salto');
  assert.equal(z[0], 'salto');
  assert.equal(z[7], 'sit');
  assert.equal(new Set(P.staviNaKotacic(P.KOTACIC_ZADANO, 2, 'ples')).size, 8);
});

test('server svaki pokret pošalje drugim igračima kao animaciju', () => {
  const host = new GameHost({ store: {}, onSave() {} });
  try {
    const c = host.connect({ send() {}, close() {} }, { local: true });
    host.receive(c, { t: 'join', name: 'Ana', dogId: 'roxy' });
    assert.ok(c.player, 'igrač nije ušao');
    for (const id of P.POKRET_IDS) {
      host.receive(c, { t: 'state', x: 0, y: 0, z: 20, ry: 0, anim: id, region: 'brod' });
      assert.equal(host.joinedPlayers()[0].anim, id);
    }
    host.receive(c, { t: 'state', x: 0, y: 0, z: 20, ry: 0, anim: 'izmišljeno', region: 'brod' });
    assert.equal(host.joinedPlayers()[0].anim, 'idle');
  } finally {
    host.stop();
  }
});

test('smjer na kotačiću', () => {
  assert.equal(P.mjestoIzSmjera(0, -10), 0);
  assert.equal(P.mjestoIzSmjera(10, 0), 2);
  assert.equal(P.mjestoIzSmjera(0, 10), 4);
  assert.equal(P.mjestoIzSmjera(-10, 0), 6);
  assert.equal(P.mjestoIzSmjera(-1, -10), 0);
  assert.equal(P.mjestoIzSmjera(3, 3, 10), -1);
});

test('pas nijednim pokretom ne propadne u tlo ni ne odleti, i na kraju opet stoji', () => {
  const dog = createDog('roxy');
  const { body, legs, head } = dog.userData.parts;
  const box = new THREE.Box3();
  const dt = 1 / 60;
  const lose = [];
  for (const p of P.POKRETI.filter((x) => x.f)) {
    let min = Infinity;
    let max = -Infinity;
    for (let t = 0; t < Math.min(p.traje || 5, 5); t += dt) {
      dog.userData.update(dt, { pose: p.id });
      if (Math.round(t / dt) % 6) continue;
      dog.updateMatrixWorld(true);
      box.setFromObject(body, true);
      min = Math.min(min, box.min.y);
      max = Math.max(max, box.max.y);
    }
    // salta na dasci (zrak) rade se samo u letu, pa se pas vrti oko svoje sredine
    if (min < (p.zrak ? -0.6 : -0.08) || min > 0.12 || max > 2.8) lose.push(`${p.id}: od ${min.toFixed(2)} do ${max.toFixed(2)} m`);
    for (let i = 0; i < 90; i++) dog.userData.update(dt, {});
    for (const v of [body.rotation.x, body.rotation.y, body.rotation.z, body.position.x, body.position.y, body.position.z, head.rotation.z]) assert.ok(Math.abs(v) < 0.02, `${p.id} ne vrati psa u stajanje`);
    for (const l of legs) assert.ok(Math.abs(l.pivot.rotation.x) < 0.2, `${p.id} ostavi nogu u zraku`);
  }
  assert.deepEqual(lose, []);
});
