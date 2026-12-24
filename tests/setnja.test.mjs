// Šetnja psa iz skloništa: pas slijedi igrača koliko god ovaj trčao, skretao, vraćao se ili skakao.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js, scene } = await sviSvjetovi();
const S = await js('sklonista-sadrzaj.js');
const { Sklonista } = await js('sklonista.js');
const N = await js('setnja.js');
const THREE = await import('three');
globalThis.fetch = async () => { throw new Error('bez mreže'); };
document.getElementById = () => null;

const nista = () => new Proxy({}, { get: () => () => {} });
const DT = 1 / 30;
function igra() {
  const g = {
    region: 'sklonista', worlds, world: worlds.sklonista, scene: scene || new THREE.Scene(), time: 0, ry: 0,
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), progress: { bones: 50, stats: {} }, net: {}, ui: nista(), audio: nista(),
    dog: { userData: { size: 1 } }, isTouch: () => false, getStats: () => ({}),
    zastavice: new Set(), setFlag(f) { this.zastavice.add(f); }, unlock() {}, addXp() {}, updateHud() {}, updateTracker() {}, saveSoon() {},
  };
  const q = S.naParceli(S.PARCELE[0], 6, 0);
  g.pos.set(q.x, 0, q.z);
  const sk = new Sklonista(g);
  sk.ucitano = Date.now();
  sk.update(DT);
  const a = [...sk.stanari.values()].sort((x, y) => Math.hypot(x.x - q.x, x.z - q.z) - Math.hypot(y.x - q.x, y.z - q.z))[0];
  g.pos.set(a.x + 1.5, 0, a.z);
  return { g, sk, a };
}
const kreni = (o, ruta) => { o.sk.pokreni('setnja', o.a.pas.id, ruta); assert.equal(o.sk.run?.vrsta, 'setnja'); };
/** Igrač ide kroz točke zadanom brzinom; vraća najveću udaljenost psa i koliko je puta pas išao od njega. */
function hodaj({ g, sk, a }, tocke, v, stani = 0) {
  let naj = 0;
  let od = 0;
  const korak = (dx, dz) => {
    g.pos.x += dx; g.pos.z += dz;
    g.vel.set(dx / DT, 0, dz / DT);
    g.time += DT;
    const prije = Math.hypot(a.x - g.pos.x, a.z - g.pos.z);
    const [x, z] = [a.x, a.z];
    sk.update(DT);
    const d = Math.hypot(a.x - g.pos.x, a.z - g.pos.z);
    if (Math.hypot(a.x - x, a.z - z) > 0.01 && d > prije + 0.005 && prije > 2) od += DT;
    naj = Math.max(naj, d);
  };
  for (const t of tocke) for (;;) {
    const d = Math.hypot(t.x - g.pos.x, t.z - g.pos.z);
    if (d < 0.01) break;
    const s = Math.min(d, v * DT);
    korak(((t.x - g.pos.x) / d) * s, ((t.z - g.pos.z) / d) * s);
  }
  for (let s = 0; s < stani; s += DT) korak(0, 0);
  return { naj, od, d: Math.hypot(a.x - g.pos.x, a.z - g.pos.z) };
}
const p0 = S.PARCELE[0];
const izlaz = [S.naParceli(p0, 5, 0), S.naParceli(p0, -9, 0)];

for (const v of [4.3, 8.4, 13, 18]) test(`pas stigne igrača i pri ${v} m/s`, () => {
  const o = igra();
  kreni(o, 'aleja');
  const r = hodaj(o, [...izlaz, { x: 0, z: 0 }, { x: 0, z: -100 }], v, 4);
  assert.ok(r.naj < 12, `najdalje ${r.naj.toFixed(1)} m`);
  assert.ok(r.d < 3, `na kraju ${r.d.toFixed(1)} m`);
});

test('kad se igrač okrene i vrati, pas ne odlazi od njega po starom tragu', () => {
  const o = igra();
  kreni(o, 'aleja');
  hodaj(o, izlaz, 4.3, 1);
  const { x, z } = o.g.pos;
  // naprijed i natrag, pa krug oko psa
  const r = hodaj(o, [{ x, z: z - 6 }, { x, z: z + 12 }, { x, z: z - 12 }, { x: x + 4, z }, { x, z: z + 4 }, { x: x - 4, z }, { x, z: z + 25 }], 8.4, 3);
  assert.ok(r.od < 0.5, `pas je ${r.od.toFixed(1)} s išao od igrača`);
  assert.ok(r.d < 3);
});

test('nakon putovanja na drugi kraj doline pas je opet uz igrača', () => {
  const o = igra();
  kreni(o, 'aleja');
  hodaj(o, izlaz, 4.3, 1);
  o.g.pos.set(0, 0, -132);
  assert.ok(hodaj(o, [{ x: 0, z: -125 }], 4.3, 3).d < 3);
});

test('kad igrač preskoči ogradu, pas preskoči za njim', () => {
  const o = igra();
  kreni(o, 'slobodna');
  let y = 0;
  const { update } = o.a;
  o.a.update = function (dt) { update.call(this, dt); y = Math.max(y, this.mesh.position.y); };
  const van = S.naParceli(p0, 3, 21); // bočna ograda, daleko od vrata
  assert.ok(hodaj(o, [S.naParceli(p0, 3, 6), S.naParceli(p0, 1.5, 12), van], 6, 3).d < 3);
  assert.ok(y > 0.9, `skok ${y.toFixed(2)} m`);
});

test('igrač na kućici: pas čeka pred njom i ne poskakuje', () => {
  const o = igra();
  kreni(o, 'slobodna');
  hodaj(o, [S.naParceli(p0, 9.5, -11.5), S.naParceli(p0, 9.5, -14.6)], 4, 2);
  const { x, z } = o.a;
  const r = hodaj(o, [], 4, 3);
  assert.ok(r.d < 4 && Math.hypot(o.a.x - x, o.a.z - z) < 0.3, `${r.d}`);
  assert.equal(o.a.mesh.position.y, 0);
});

test('svaka ruta iz svakog dvorišta može se prošetati do kraja, a pas je stalno uz igrača', () => {
  const o = igra();
  o.sk.mjesta.forEach((s, i) => worlds.sklonista.postavi(i, o.sk.lista[0]));
  for (const { p, rute } of N.sveRute()) for (const r of rute) {
    o.a.parcela = p;
    o.a.dom = S.naParceli(p, ...S.PSI_MJESTA[0]);
    const q = S.naParceli(p, 6, 0);
    o.g.pos.set(q.x, 0, q.z);
    o.a.mesh.position.set(q.x + 1, 0, q.z);
    o.sk.stanari.set(o.a.pas.id, o.a); // između šetnji ga dolina skloni jer je dvorište daleko
    kreni(o, r.id);
    for (const [i, t] of r.pts.entries()) for (const n of [r.pts[i - 1] || q]) assert.ok(N.slobodanPut(o.g.world, n, t), `dvorište ${p.i}, ${r.id}, stup ${i + 1}`);
    if (r.id === 'slobodna') hodaj(o, [S.naParceli(p, -9, 0), { x: p.s * 3, z: p.z + 30 }, { x: p.s * 3, z: p.z - 30 }, S.naParceli(p, -9, 0), q], 4.3);
    else for (const [i, t] of r.pts.entries()) {
      const k = hodaj(o, [t], 4.3, r.njuh.includes(i) ? 3.3 : 0);
      assert.ok(k.naj < 8, `dvorište ${p.i}, ${r.id}: pas ${k.naj.toFixed(1)} m daleko`);
    }
    assert.equal(o.sk.run, null, `dvorište ${p.i}, ${r.id} nije gotovo`);
  }
  worlds.sklonista.postavi(0, o.sk.lista[0]);
});

test('kod stupa pas njuška, a lavež ili odlazak to prekidaju', () => {
  const o = igra();
  kreni(o, 'aleja');
  const [a, b, c] = o.sk.run.pts;
  hodaj(o, [a, b, c], 4.3, 0.5);
  assert.ok(o.a.njuska);
  o.sk.onBark(o.g.pos.x, o.g.pos.z);
  hodaj(o, [], 1, 0.2);
  assert.ok(!o.a.njuska);
  assert.equal(o.sk.run.nanjusio, 0);
});

test('druga šetnja isti dan ne daje ništa', () => {
  const o = igra();
  let xp = 0;
  o.g.addXp = (n) => (xp += n);
  const krug = () => {
    kreni(o, 'aleja');
    hodaj(o, o.sk.run.pts, 6);
    hodaj(o, [], 6, 1);
    assert.equal(o.sk.run, null);
  };
  krug();
  const [x1, k1, p1] = [xp, o.g.progress.bones, o.sk.st.psi[o.a.pas.id].p];
  assert.ok(x1 > 0);
  krug();
  assert.deepEqual([xp, o.g.progress.bones, o.sk.st.psi[o.a.pas.id].p], [x1, k1, p1]);
});

test('prekinuta šetnja: pas se sam vrati na svoje mjesto', () => {
  for (const mj of S.PSI_MJESTA.keys()) {
    const o = igra();
    o.a.dom = S.naParceli(p0, ...S.PSI_MJESTA[mj]);
    kreni(o, 'aleja');
    hodaj(o, [...izlaz, { x: p0.s * 3, z: p0.z - 24 }], 5, 1);
    o.sk.prekini(true);
    const bio = { x: o.a.x, z: o.a.z };
    o.g.pos.set(30, 0, p0.z);
    assert.ok(Math.hypot(o.a.x - bio.x, o.a.z - bio.z) < 0.01, 'pas ne nestane pred igračem');
    let kod = false;
    for (let t = 0; t < 40 && !kod; t += DT) {
      o.a.update(DT);
      kod = Math.hypot(o.a.x - o.a.dom.x, o.a.z - o.a.dom.z) < 1;
    }
    assert.ok(kod, `mjesto ${mj}: ${o.a.x.toFixed(1)}, ${o.a.z.toFixed(1)}`);
  }
});

test('pas u šetnji s njegovateljem ne ostane sam na aleji kad mu priđe igrač', () => {
  const o = igra();
  const z = { x: 3, z: 90, v: 3, slobodno: true };
  o.a.zadatak = z;
  o.g.pos.set(o.a.x + 1, 0, o.a.z);
  o.a.update(DT);
  assert.equal(o.a.zadatak, z);
});

test('šetnju vidi i drugi igrač: pas ide za svojim šetačem, a kad šetnja završi vrati se kući', () => {
  const o = igra();
  const { g, sk, a } = o;
  const iva = { id: 'iva', name: 'Iva', region: 'sklonista', mesh: new THREE.Object3D() };
  iva.mesh.position.set(a.x + 1, 0, a.z);
  g.remotes = new Map([['iva', iva]]);
  sk.primiSetnju('sks_iva', { p: a.pas.id, d: a.parcela.i, n: 0 });
  for (const c of izlaz) for (let i = 0; i < 90; i++) {
    iva.mesh.position.x += (c.x - iva.mesh.position.x) * 0.06;
    iva.mesh.position.z += (c.z - iva.mesh.position.z) * 0.06;
    g.time += DT;
    sk.update(DT);
  }
  assert.ok(Math.hypot(a.x - iva.mesh.position.x, a.z - iva.mesh.position.z) < 3, 'pas je uz Ivu');
  g.pos.set(a.x, 0, a.z);
  sk.pokreni('setnja', a.pas.id, 'aleja');
  assert.equal(sk.run, null, 'istog psa ne mogu voditi dvoje');
  sk.primiSetnju('sks_iva', null);
  for (let i = 0; i < 40; i++) { g.time += DT; sk.update(DT); }
  assert.equal(a.nacin, 'dom');
  assert.equal(a.vodi, null);
});

test('šetač ode iz doline ili s poslužitelja: pas ne ostane vezan za njega', () => {
  const { g, sk, a } = igra();
  const iva = { id: 'iva', name: 'Iva', region: 'sklonista', mesh: new THREE.Object3D() };
  iva.mesh.position.set(a.x + 1, 0, a.z);
  g.remotes = new Map([['iva', iva]]);
  sk.primiSetnju('sks_iva', { p: a.pas.id, d: a.parcela.i, n: 0 });
  sk.update(DT);
  assert.equal(a.nacin, 'prati');
  g.remotes.clear();
  sk.update(DT);
  assert.equal(a.nacin, 'dom');
  assert.equal(sk.tudje.size, 0);
});
