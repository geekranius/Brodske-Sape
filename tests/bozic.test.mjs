// Božić: pojavi se i nestane na vrijeme, sve je dostupno i ne preklapa se, a svaki pas dobije svoje.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { THREE, worlds, js } = await sviSvjetovi();
const B = await js('bozic-podaci.js');
const P = await js('dogadanja-podaci.js');
const U = await js('ukrasi-podaci.js');
const M = await js('bozic-modeli.js');
const { Bozic } = await js('bozic.js');
const { DogadanjaHost } = await js('dogadanja-host.js');
const { staticEntities } = await js('razmak.js');
const { TREATS } = await js('content.js');
const { RESURSI } = await js('gradnja-podaci.js');
document.body.classList ??= { contains: () => false };
const zg = (s) => Date.parse(`${s}+01:00`);
const BADNJAK = zg('2026-12-24T12:00:00');
const pravi = Date.now;
const uDoba = (ms, fn) => {
  Date.now = () => ms;
  try {
    return fn();
  } finally {
    Date.now = pravi;
  }
};

test('traje od 24. 12. do kraja 6. 1. po hrvatskom vremenu, svake godine', () => {
  for (const [s, je] of [['2026-12-23T23:59:59', 0], ['2026-12-24T00:00:00', 1], ['2026-12-31T23:59:59', 1], ['2027-01-01T00:00:00', 1], ['2027-01-06T23:59:59', 1], ['2027-01-07T00:00:00', 0], ['2027-12-25T10:00:00', 1], ['2027-07-01T10:00:00', 0]]) {
    assert.equal(B.jeBozic(zg(s)), !!je, s);
  }
  assert.equal(B.danBozica(zg('2026-12-25T00:10:00')), '2026-12-25');
  assert.equal(B.danBozica(zg('2026-12-25T23:50:00')), '2026-12-25');
});

test('pokloni: šest različitih mjesta na dan, isti za sve, do svakog se može dotrčati', () => {
  const w = worlds.brod;
  const kljuc = (d) => JSON.stringify(B.pokloniZa(d));
  assert.equal(kljuc('2026-12-24'), kljuc('2026-12-24'));
  assert.notEqual(kljuc('2026-12-24'), kljuc('2026-12-25'));
  assert.equal(new Set(B.pokloniZa('2026-12-24')).size, B.POKLONA);
  // poplava od početka igre: korak po korak, bez skakanja
  const vidio = new Set(['0,20']);
  const red = [[0, 20]];
  while (red.length) {
    const [x, z] = red.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${x + a},${z + b}`;
      if (vidio.has(k) || Math.abs(x + a) > 90 || z + b < -80 || z + b > 79) continue;
      if (w.isBlocked(x + a, z + b, 0.42, 0) || w.isBlocked(x + a / 2, z + b / 2, 0.42, 0)) continue;
      vidio.add(k);
      red.push([x + a, z + b]);
    }
  }
  const stvari = staticEntities().filter((e) => e.region === 'brod' && !e.soft);
  for (const m of B.MJESTA_POKLONA) {
    assert.ok(vidio.has(`${m.x},${m.z}`), `poklon ${m.x}, ${m.z} nije dostupan`);
    assert.ok(!w.isBlocked(m.x, m.z, 1, 0) && !w.isWater(m.x, m.z));
    for (const e of stvari) assert.ok(!(Math.hypot(e.x - m.x, e.z - m.z) < e.r + 0.8), `poklon ${m.x}, ${m.z} je na: ${e.id}`);
  }
});

test('borovi, sanduci i Vilko stoje na slobodnom mjestu', () => {
  const sve = staticEntities().filter((e) => !e.soft);
  const slobodno = (reg, x, z, r, sto) => {
    const w = worlds[reg];
    assert.ok(!w.isBlocked(x, z, r, w.groundHeight(x, z)) && !w.isWater(x, z), `${sto} je u prepreci`);
    for (const e of sve) if (e.region === reg) assert.ok(!(Math.hypot(e.x - x, e.z - z) < e.r + r + 0.3), `${sto} je na: ${e.id}`);
  };
  slobodno('brod', B.BOR_BROD.x, B.BOR_BROD.z, 3, 'bor u Brodu');
  slobodno('brod', B.VILKO.x, B.VILKO.z, 0.5, 'Vilko');
  const D = B.BOR_DIVLJINA;
  slobodno('divljina', D.x, D.z, 2, 'bor na Vatrištu');
  for (const k of B.KUGLICE) slobodno('divljina', D.x + k.x, D.z + k.z, 1, `sanduk ${k.ime}`);
  const d = P.dolazak('bor');
  slobodno('divljina', d.x, d.z, 0.5, 'dolazak');
  slobodno('divljina', D.x + P.SKRINJA.bor[0], D.z + P.SKRINJA.bor[1], 0.8, 'škrinja');
});

/** Najmanja igra u kojoj Božić može raditi. */
function igra(progress = {}) {
  const g = {
    progress, region: 'brod', pos: { x: 0, y: 0, z: 20 }, time: 1, started: true, novak: false, levelInfo: { level: 1 }, dano: [], poslastice: [], dijalog: null,
    worlds: { brod: worlds.brod, divljina: worlds.divljina }, scene: new THREE.Scene(),
    ui: { toast() {}, openDialogue(d) { g.dijalog = d; }, closeDialogue() {} }, audio: { tone() {}, pickup() {} }, effects: { burst() {} },
    rewardSimple: (n) => g.dano.push(n), addTreat: (t) => g.poslastice.push(t), saveSoon() {}, updateTracker() {},
  };
  g.bozic = new Bozic(g);
  return g;
}
const sudari = () => worlds.brod.colliders.length + worlds.divljina.colliders.length;

test('izvan blagdana nema ničega, a kad prođe, sve se makne samo', () => {
  const prije = [worlds.brod.root.children.length, worlds.divljina.root.children.length, sudari()];
  const sada = () => [worlds.brod.root.children.length, worlds.divljina.root.children.length, sudari()];
  uDoba(zg('2026-12-23T20:00:00'), () => {
    const g = igra();
    g.bozic.update(0.016);
    assert.deepEqual(sada(), prije);
    assert.deepEqual([g.bozic.interactions(), g.bozic.minimapDots(), g.bozic.trackerItem(), g.bozic.cilj(), g.bozic.snijezi], [[], [], null, null, false]);
    // ponoć usred igre
    Date.now = () => zg('2026-12-24T00:00:05');
    g.bozic.update(2);
    assert.equal(worlds.brod.root.children.length, prije[0] + 1);
    assert.equal(g.bozic.snijezi, true);
    Date.now = () => zg('2027-01-07T00:00:05');
    g.bozic.update(2);
    assert.deepEqual(sada(), prije);
    assert.equal(g.scene.children.length, 0);
  });
  uDoba(BADNJAK, () => {
    const g = igra();
    g.bozic.dispose();
    assert.deepEqual(sada(), prije, 'izlazak iz igre ne ostavlja ukrase');
  });
});

test('dar i pokloni: jednom na dan, svaki pas svoje, a zvjezdice donose ukrase', () => {
  uDoba(BADNJAK, () => {
    const g = igra();
    const b = g.bozic;
    const E = (sto) => b.interactions().find((i) => i.prompt.includes(sto));
    Object.assign(g.pos, { x: 0, z: -2 });
    E('dar').run();
    assert.equal(E('dar'), undefined);
    assert.equal(b.st.zvj, 1);
    Object.assign(g.pos, { x: 4, z: -1.5 });
    E('Vilko').run();
    assert.equal(g.dano.length, 1, 'bez poklona nema nagrade');
    g.dijalog.options[0].action();
    for (let i = 0; i < B.POKLONA; i++) {
      const c = b.cilj();
      assert.match(c.label, /poklon/);
      Object.assign(g.pos, { x: c.x, z: c.z });
      b.update(0.016);
      assert.equal(b.st.nadjeno.length, i + 1);
    }
    assert.match(b.cilj().label, /Vilko/);
    Object.assign(g.pos, { x: 4, z: -1.5 });
    E('Vilko').run();
    E('Vilko').run();
    assert.equal(g.dano.length, 2);
    assert.deepEqual(g.poslastice, [B.LOV.treat]);
    b.okitio();
    b.okitio();
    assert.equal(b.st.zvj, 3);
    assert.ok(U.imaUkras({}, 'v_lampice', { bozic: b.st.zvj }) && !U.imaUkras({}, 'g_zvijezda', { bozic: b.st.zvj }));
    b.dispose();
    // ponovni ulazak isti dan ne daje ništa novo, a drugi pas ima svoje
    const opet = igra(JSON.parse(JSON.stringify(g.progress)));
    Object.assign(opet.pos, { x: 0, z: -2 });
    assert.equal(opet.bozic.interactions().filter((i) => i.prompt.includes('dar')).length, 0);
    assert.equal(opet.bozic.pokloni.filter((p) => p.o).length, 0);
    Date.now = () => BADNJAK + 864e5;
    opet.bozic.update(2);
    assert.equal(opet.bozic.pokloni.filter((p) => p.o).length, B.POKLONA, 'sutra su opet tu');
    assert.equal(opet.bozic.st.zvj, 3);
    opet.bozic.dispose();
  });
  assert.ok(TREATS[B.LOV.treat]);
  for (const u of B.UKRASI_BOZICA) assert.equal(U.UKRASI[u.id].uvjet.bozic, u.zvj);
  const s = B.popraviBozic({ zvj: 'x', dan: 'jučer', nadjeno: [1, 1, 99], dar: true }, 'danas');
  assert.deepEqual([s.zvj, s.nadjeno, s.dar], [0, [], false]);
});

/** Server s dva psa i satom koji počinje u zadanom trenutku. */
function server(od, ...imena) {
  let sat = od;
  const host = { players: new Map(), clients: new Set(), send: (c, m) => c.poruke.push(m) };
  const psi = imena.map((id) => {
    const c = { player: { id, name: id, region: 'divljina', x: 0, y: 0, z: 0 }, poruke: [], closed: false };
    host.players.set(id, c.player);
    host.clients.add(c);
    return c;
  });
  const h = new DogadanjaHost(host, () => sat);
  return { h, psi, sat: () => sat, teci: (ms, fn) => { for (let t = 0; t < ms; t += 66) { sat += 66; fn?.(); h.tik(); } } };
}

test('Okitimo bor: samo na Božić, dolazi prvo, jedan pas stigne sam, a dva brže', () => {
  const ljeti = server(zg('2026-07-01T10:00:00'), 'Ana');
  ljeti.h.receive(ljeti.psi[0], { a: 'zovi', v: 'bor' });
  assert.equal(ljeti.h.e, null);
  for (let i = 0; i < 40; i++) assert.notEqual(ljeti.h.iduce(), 'bor');
  const s = server(BADNJAK, 'Ana');
  const red = Array.from({ length: 11 }, () => s.h.iduce());
  assert.equal(red[0], 'bor');
  assert.equal(red.filter((v) => v === 'bor').length, 2);
  assert.equal(new Set(red).size, 10, 'ostalih devet se i dalje izreda');
  // vreća iz blagdana ne pušta bor poslije njega
  s.h.vreca = ['dine', 'bor'];
  s.teci(0);
  const kasno = server(zg('2027-01-07T01:00:00'), 'Ana');
  kasno.h.vreca = ['dine', 'bor'];
  assert.equal(kasno.h.iduce(), 'dine');

  const igraj = (...imena) => {
    const q = server(BADNJAK, ...imena);
    q.h.tik();
    q.h.receive(q.psi[0], { a: 'zovi', v: 'bor' });
    q.teci(P.NAJAVA + 200);
    assert.equal(q.h.e.faza, 'traje');
    const od = q.sat();
    const A = P.IGRALISTE.bor;
    const st = q.psi.map((c, i) => (Object.assign(c.player, { x: A.x - 6, z: A.z }), { nosi: false, red: 0, seme: 77 + i }));
    let gotovo = 0;
    const e = q.h.e;
    q.teci(P.DOGADANJA.bor.traje * 1000, () => {
      if (q.h.e?.faza === 'kraj') gotovo ||= q.sat();
      if (gotovo) return;
      q.psi.forEach((c, i) => {
        const b = st[i];
        const k = B.KUGLICE[B.kojaKuglica(b.seme, b.red)];
        const [tx, tz, r] = b.nosi ? [A.x, A.z, 3.3] : [A.x + k.x, A.z + k.z, 2.3];
        const d = Math.hypot(tx - c.player.x, tz - c.player.z);
        if (d > r) {
          c.player.x += ((tx - c.player.x) / d) * 6 * 0.066;
          c.player.z += ((tz - c.player.z) / d) * 6 * 0.066;
        } else if (b.nosi) {
          q.h.receive(c, { a: 'korak', e: q.h.e.id, i: 0 });
          b.nosi = false;
          b.red++;
        } else b.nosi = true;
      });
    });
    assert.ok(e.uspjeh, `${imena}: ${e.n}/${e.cilj}`);
    for (const c of q.psi) assert.ok(e.s.get(c.player.id) >= P.MIN_TRUD);
    if (process.env.ISPIS) console.log(imena, (gotovo - od) / 1000);
    return (gotovo - od) / 1000;
  };
  const sam = igraj('Ana');
  const dvoje = igraj('Ana', 'Ivo');
  assert.ok(sam > 30 && sam < 130, `sam: ${sam} s`);
  assert.ok(dvoje < sam);
});

test('bor se ne broji u stalnih devet, a njegova škrinja se pamti', () => {
  assert.equal(P.DOG_IDS.length, 9);
  assert.ok(!P.DOG_IDS.includes('bor'));
  assert.deepEqual(P.popraviDogadanja({ vrste: { bor: 2 } }).vrste, { bor: 2 }, 'inače bi svaki ulazak opet bio „prvi put”');
  for (const r of P.DOGADANJA.bor.daje) assert.ok(RESURSI[r]);
  for (let s = 0; s < 50; s++) for (let n = 1; n < 25; n++) assert.notEqual(B.kojaKuglica(s, n), B.kojaKuglica(s, n - 1));
  assert.ok(new Set(Array.from({ length: 30 }, (_, n) => B.kojaKuglica(5, n))).size === 4);
});

test('modeli su štedljivi za mobitel', () => {
  uDoba(BADNJAK, () => {
    const g = igra();
    const broji = (o) => { let n = 0; let t = 0; o.traverse((x) => { if (x.isMesh || x.isSprite || x.isLineSegments) { n++; const q = x.geometry; if (x.isMesh) t += ((q.index?.count ?? q.attributes.position.count) / 3) * (x.count ?? 1); } }); return [n, t]; };
    const [n, t] = broji(g.bozic.brod);
    const [n2, t2] = broji(g.bozic.div);
    if (process.env.ISPIS) console.log({ n, t, n2, t2, lampica: g.bozic.lampice.broj });
    assert.ok(n < 70 && t < 75000, `Brod: ${n} poziva, ${t} trokuta`);
    assert.ok(n2 < 30 && t2 < 40000, `Vatrište: ${n2} poziva, ${t2} trokuta`);
    g.bozic.dispose();
  });
  assert.ok(M.napraviPoklon(1, 2).children.length === 1);
});

test('njuška u Divljini zaobilazi bor koji je izrastao tijekom igre', () => {
  const w = worlds.divljina;
  const { x, z } = B.BOR_DIVLJINA;
  const kroz = () => {
    const put = [[x - 6, z], ...w.navProzor(x, z).findPath(x - 6, z, x + 6, z)];
    return put.slice(1).some(([bx, bz], i) => {
      const [ax, az] = put[i];
      return Array.from({ length: 41 }, (_, k) => Math.hypot(ax + ((bx - ax) * k) / 40 - x, az + ((bz - az) * k) / 40 - z)).some((d) => d < B.BOR_DIVLJINA.r);
    });
  };
  const sat = performance.now;
  let t = sat.call(performance);
  performance.now = () => t;
  try {
    assert.equal(kroz(), true, 'prije Božića je tu ravan put');
    uDoba(BADNJAK, () => {
      const g = igra();
      t += 5000;
      assert.equal(kroz(), false);
      g.bozic.dispose();
    });
    t += 5000;
    assert.equal(kroz(), true, 'poslije Božića opet ravno');
  } finally {
    performance.now = sat;
  }
});
