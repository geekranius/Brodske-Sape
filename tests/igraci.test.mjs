// Popis igrača na serveru i teleport: pravilo otključanog kraja, mjesto dolaska, podaci s hosta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const { teleportStanje, mjestoUz, mjestoDolaska, S_ULAZA } = await js('igraci.js');
const { FAST_TRAVEL } = await js('content.js');
const { GameHost } = await js('hostcore.js');
const { boxCollider, attachPhysics } = await js('physics.js');

const sve = () => true;
const samoBrod = (r) => r === 'brod';

test('teleport samo u otključan kraj, uz uputu kako se otključa', () => {
  const ja = { region: 'brod', x: 0, z: 0 };
  const s = teleportStanje(ja, { region: 'papuk', x: 0, z: 0 }, samoBrod);
  assert.equal(s.stanje, 'zakljucano');
  assert.match(s.hint, /Lana/);
  assert.equal(teleportStanje(ja, { region: 'papuk', x: 0, z: 0 }, sve).stanje, 'moze');
  assert.equal(teleportStanje(ja, { region: 'brod', x: 50, z: 0 }, samoBrod).stanje, 'moze');
  assert.equal(teleportStanje(ja, { region: 'brod', x: 3, z: 0 }, samoBrod).stanje, 'tu');
});

test('u tamnice i labirint stiže se na ulaz, a svaka ima točku dolaska', () => {
  for (const r of S_ULAZA) {
    assert.equal(teleportStanje({ region: 'brod', x: 0, z: 0 }, { region: r, x: 0, z: -60 }, sve).stanje, 'ulaz');
    assert.equal(teleportStanje({ region: r, x: 0, z: 0 }, { region: r, x: 0, z: -60 }, sve).stanje, 'tu');
    assert.ok(FAST_TRAVEL.some((f) => f.region === r), `ulaz za ${r}`);
  }
});

test('kod svake točke putovanja ima slobodnog mjesta uz prijatelja', () => {
  for (const f of FAST_TRAVEL) {
    const w = worlds[f.region];
    const m = mjestoUz(w, { x: f.x, y: w.groundHeight(f.x, f.z), z: f.z, ry: f.ry });
    assert.ok(m, f.id);
    assert.ok(Math.hypot(m.x - f.x, m.z - f.z) < 3, `${f.id}: blizu prijatelja`);
    assert.ok(!w.isBlocked(m.x, m.z, 0.45, m.y), `${f.id}: nije u prepreci`);
  }
});

const ravno = (colliders) => attachPhysics({ colliders, bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }, groundHeight: () => 0 });

test('zid: dolazi se na istu stranu na kojoj je prijatelj', () => {
  const w = ravno([boxCollider(1, 0, 0.3, 40, 0, 3)]);
  const m = mjestoUz(w, { x: 0, y: 0, z: 0, ry: 0 });
  assert.ok(m.x < 1);
});

test('prijatelj na krovu ili katu: dolazi se na istu visinu, a ne u zgradu', () => {
  const w = ravno([boxCollider(0, 0, 10, 10, 0, 4, { top: true })]);
  assert.equal(mjestoUz(w, { x: 0, y: 4, z: 0, ry: 0 }).y, 4);
});

test('prijatelj u vodi: najbliža obala; bez slobodnog mjesta nema teleporta', () => {
  const w = ravno([]);
  w.isWater = (x) => x > -5;
  const m = mjestoUz(w, { x: 0, y: -0.8, z: 0, ry: 0 });
  assert.ok(m.x <= -5);
  assert.equal(mjestoUz(ravno([boxCollider(0, 0, 90, 90, 0, 9)]), { x: 0, y: 0, z: 0, ry: 0 }), null);
});

test('host svima šalje razinu, kraj i oznaku odsutnog igrača', async () => {
  const host = new GameHost({ store: {}, onSave() {} });
  try {
    const kraj = () => { const out = []; return { out, send: (m) => out.push(m), close() {} }; };
    const [a, b] = [kraj(), kraj()];
    const ca = host.connect(a);
    const cb = host.connect(b);
    host.receive(ca, { t: 'join', name: 'Ana', dogId: 'roxy' });
    host.receive(cb, { t: 'join', name: 'Bruno', dogId: 'balto' });
    await new Promise((r) => setTimeout(r, 5));
    assert.ok(ca.player && cb.player);
    host.receive(cb, { t: 'state', x: 1, y: 0, z: 2, ry: 0, anim: 'idle', region: 'papuk', lv: 7 });
    host.tick();
    const vidi = () => a.out.filter((m) => m.t === 'state').at(-1).players.find((p) => p.name === 'Bruno');
    assert.equal(vidi().region, 'papuk');
    assert.equal(vidi().lv, 7);
    assert.equal(vidi().away, undefined);
    host.receive(cb, { t: 'state', x: 1, y: 0, z: 2, ry: 0, anim: 'idle', region: 'papuk', lv: 'x' });
    assert.equal(cb.player.lv, 7);
    host.disconnect(cb);
    host.tick();
    assert.equal(vidi().away, 1);
  } finally {
    host.stop();
  }
});

test('psi koji stižu u isti kraj stanu jedan pokraj drugoga', () => {
  const w = ravno([boxCollider(3, 0, 1, 40, 0, 3)]);
  const sp = { x: 0, z: 0, ry: 0 };
  assert.equal(mjestoDolaska(w, sp, []), sp, 'sam pas stiže točno na ulaz');
  const tu = [];
  for (let i = 0; i < 6; i++) tu.push(mjestoDolaska(w, sp, tu));
  const zajedno = [0, 1, 2, 3].map((prije) => mjestoDolaska(w, sp, [], prije)); // svi u istom trenu
  const prvi = [mjestoDolaska(w, sp, [])]; // prvi je već stigao, drugi još putuje, a treći bira mjesto
  const napola = [...prvi, mjestoDolaska(w, sp, prvi), mjestoDolaska(w, sp, prvi, 1)];
  for (const l of [tu, zajedno, napola]) for (const [i, a] of l.entries()) {
    assert.ok(!w.isBlocked(a.x, a.z, 0.5, 0) && a.x < 2.5, 'nije u zidu ni iza njega');
    for (const b of l.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1, `${JSON.stringify(l)}`);
  }
});
