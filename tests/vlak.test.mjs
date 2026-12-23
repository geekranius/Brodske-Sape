// Vlakići Divljine: pruga je cijela i prohodna, dva vlakića se nikad ne sudare, server pazi tko
// vozi, a preko svakog mosta pas prijeđe suhih šapa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const P = await js('vlak-pruga.js');
const { POSTAJA } = P;
const L = await js('vlak-logika.js');
const { VlakHost } = await js('vlak-host.js');
const M = await js('mostovi.js');
const S = await js('vlak-sadrzaj.js');
const { staticEntities } = await js('razmak.js');
const { TRZNICE } = await js('trznice-sadrzaj.js');
const { KRAJEVI } = await js('divljina-krajevi.js');
const { Vlak } = await js('vlak.js');
const W = worlds.divljina;
const NASE = new Set(['most', 'peron', 'stup', 'ograda']);

function domacin(n) {
  const h = { players: new Map(), clients: new Set(), poruke: [], send: (c, m) => h.poruke.push([c.player.id, m]) };
  for (let i = 0; i < n; i++) {
    const p = { id: `p${i}`, region: 'divljina', x: 0, z: 0 };
    h.players.set(p.id, p);
    h.clients.add({ player: p, closed: false });
  }
  return { h, V: new VlakHost(h), k: [...h.clients] };
}
const kod = (V, i, p) => {
  const t = L.tockaVlaka(V.vlakovi[i], 5);
  p.x = t.x + 1.5;
  p.z = t.z;
};

test('pruga: bez slijepih krajeva, bez skokova i blagih uspona', () => {
  for (const D of P.DIONICE) {
    for (const s of [1, -1]) {
      const iz = P.izlazi(D.i, s);
      if (!iz.length) assert.ok(D.vrsta === 'odmoriste' && s === -1, `dionica ${D.i} nema nastavka`);
      const a = P.tockaNa(D, s > 0 ? D.L : 0, {});
      for (const o of iz) {
        const b = P.tockaNa(o.d, o.smjer > 0 ? 0 : P.DIONICE[o.d].L, {});
        assert.ok(Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y) < 0.15, `rupa između ${D.i} i ${o.d}`);
        assert.ok((a.sx * b.sx + a.sz * b.sz) * s * o.smjer > 0.97, `lom između ${D.i} i ${o.d}`);
      }
      if (iz.length > 1) assert.equal(new Set(iz.map((o) => o.strana)).size, iz.length, 'dva izlaza na istu stranu');
    }
    for (let s = 0; s < D.L; s += 3) assert.ok(Math.abs(P.tockaNa(D, s, {}).nagib) < 0.13, `prestrmo na ${D.i}`);
  }
});

test('svaki kraj ima postaju, a sa svake se može do svake', () => {
  for (const k of KRAJEVI) assert.ok(Object.values(P.POSTAJA).some((p) => p.kraj === k.id), `${k.name} nema postaju`);
  for (const a of Object.values(P.POSTAJA)) for (const b of Object.keys(P.POSTAJA)) {
    const g = Math.min(...P.izlazi(a.odmoriste, 1).map((o) => P.doPostaje(b, o.d, o.smjer)));
    assert.ok(Number.isFinite(g), `od ${a.id} se ne može do ${b}`);
  }
});

test('na svakoj skretnici piše kamo vodi', () => {
  for (const { d, kraj } of P.CVOR_KRAKOVI) {
    const n = P.izlazi(d, kraj ? 1 : -1).map((o) => P.natpisIzlaza(o).ime);
    assert.ok(n.every(Boolean));
    assert.equal(new Set(n).size, n.length, `isti natpis dvaput: ${n}`);
  }
  assert.equal(W.vlak.putokazi.length, P.CVOR_KRAKOVI.filter(({ d, kraj }) => P.izlazi(d, kraj ? 1 : -1).length > 1).length, 'neka skretnica nema putokaz');
});

test('ništa ne stoji na pruzi i tlo je ne zatrpava', () => {
  const lose = [];
  const p = {};
  for (const D of P.DIONICE) for (let s = 0; s <= D.L; s += 1.5) {
    P.tockaNa(D, s, p);
    if (W.groundHeight(p.x, p.z) > p.y - 0.05) lose.push(`tlo iznad šina (${p.x.toFixed(0)}, ${p.z.toFixed(0)})`);
    for (const c of W.kolideriOko(p.x, p.z, 2)) {
      if (NASE.has(c.kind) && c.kind !== 'stup' && c.kind !== 'ograda') continue;
      const x = Math.max(c.minX - p.x, 0, p.x - c.maxX);
      const z = Math.max(c.minZ - p.z, 0, p.z - c.maxZ);
      if (Math.hypot(x, z) < 1.15 && c.h > p.y + 0.1 && !(c.under > p.y + 3.2)) lose.push(`${c.kind || c.type} na pruzi (${p.x.toFixed(0)}, ${p.z.toFixed(0)})`);
    }
  }
  for (const e of staticEntities()) if (e.region === 'divljina' && !e.soft && P.prugaUdaljenost(e.x, e.z) < 1.5 + e.r) lose.push(`${e.kind} ${e.id} je na pruzi`);
  for (const t of W.vlak.putokazi) for (const r of [TRZNICE.divljina]) if (Math.hypot(t.x - r.x, t.z - r.z) < 10) lose.push(`putokaz na tržnici (${t.x.toFixed(0)}, ${t.z.toFixed(0)})`);
  assert.deepEqual([...new Set(lose)].slice(0, 20), []);
});

test('šest vlakića pola sata vozi bez ijednog sudara i nijedan ne zapne', () => {
  let sjeme = 7;
  const R = () => (sjeme = (sjeme * 16807) % 2147483647) / 2147483647;
  const { h, V, k } = domacin(6);
  V.vlakovi.forEach((v, i) => V.vozac(v, `p${i}`));
  const ids = Object.keys(P.POSTAJA);
  const stoji = new Array(6).fill(0);
  let sad = 1e6;
  let km = 0;
  let stiglo = 0;
  V.svima = (m) => (stiglo += m.t === 'vlak_stigao');
  for (let n = 0; n < 15 * 1800; n++) {
    sad += 66;
    V.vlakovi.forEach((v, i) => {
      if (i < 4) {
        if (!v.a && R() < 0.03) V.receive(k[i], { a: 'auto', p: ids[Math.floor(R() * ids.length)] });
      } else {
        // djeca voze kako im padne na pamet
        if (R() < 0.004) V.receive(k[i], { a: 'g', g: [0, 2, 3, 4, 4][Math.floor(R() * 5)] });
        const iz = v.c === 'izbor' && R() < 0.05 && L.sljedeciIzbor(v, L.smjerVoznje(v));
        if (iz) V.receive(k[i], { a: 'z', z: iz.izlazi[Math.floor(R() * iz.izlazi.length)].strana });
      }
      km += (Math.abs(v.v) * 0.066) / 1000;
      stoji[i] = Math.abs(v.v) < 0.1 && (v.a || v.c === 'vlak') ? stoji[i] + 0.066 : 0;
      assert.ok(stoji[i] < 60, `vlakić ${i} je zapeo (${v.c})`);
    });
    V.tik(sad);
    if (n % 3) continue;
    const t = V.vlakovi.map((v) => [0, 3.6, 7.2, 10.8, 14.4].map((s) => L.tockaVlaka(v, s, {})));
    for (let a = 1; a < 6; a++) for (let b = 0; b < a; b++) for (const p of t[a]) for (const q of t[b]) {
      if (Math.abs(p.x - q.x) < 3 && Math.abs(p.z - q.z) < 3) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 2.6, `sudar vlakića ${a} i ${b}`);
    }
  }
  assert.ok(km > 60 && stiglo > 40, `${km.toFixed(0)} km, ${stiglo} dolazaka`);
  assert.equal(h.players.size, 6);
});

test('na skretnici vlakić čeka da strojovođa odabere smjer', () => {
  const { V, k, h } = domacin(1);
  const p = h.players.get('p0');
  kod(V, 0, p);
  V.receive(k[0], { a: 'vozi', i: 0 });
  V.receive(k[0], { a: 'g', g: 4 });
  let sad = 1e6;
  const vozi = (s) => {
    for (let n = 0; n < s * 15; n++) V.tik((sad += 66));
  };
  vozi(60);
  const v = V.vlakovi[0];
  assert.equal(v.c, 'izbor');
  assert.equal(v.v, 0);
  const o = L.sljedeciIzbor(v, 1).izlazi[0];
  V.receive(k[0], { a: 'z', z: o.strana });
  vozi(8);
  assert.ok(v.v > 5, 'nakon izbora nastavlja sam');
  assert.ok(DIO(v).includes(o.d) || v.put.some(([d]) => P.DIONICE[d].rub === P.DIONICE[P.izlazi(o.d, o.smjer)[0].d].rub), 'otišao je odabranim smjerom');
  V.receive(k[0], { a: 'g', g: 0 });
  vozi(10);
  assert.ok(v.v < -2, 'vozi i natrag');
});
const DIO = (v) => v.put.map(([d]) => d);

test('server: jedan strojovođa, putnici, predaja upravljača i odlazak', () => {
  const { V, k, h } = domacin(7);
  const pl = [...h.players.values()];
  V.receive(k[0], { a: 'vozi', i: 1 });
  assert.equal(V.vlakovi[1].o, null, 'iz daljine se ne može sjesti');
  for (const p of pl) kod(V, 1, p);
  V.receive(k[0], { a: 'vozi', i: 1 });
  V.receive(k[1], { a: 'vozi', i: 1 });
  assert.equal(V.vlakovi[1].o, 'p0');
  for (let i = 1; i < 7; i++) V.receive(k[i], { a: 'sjedni', i: 1 });
  assert.deepEqual(V.vlakovi[1].u, ['p1', 'p2', 'p3', 'p4']);
  V.receive(k[1], { a: 'g', g: 4 });
  assert.equal(V.vlakovi[1].g, L.STOJ, 'putnik ne upravlja');
  V.receive(k[0], { a: 'sidji' });
  assert.equal(V.vlakovi[1].o, 'p1', 'upravljač preuzima prvi putnik');
  pl[1].region = 'brod';
  V.tik(1e6);
  assert.equal(V.vlakovi[1].o, 'p2', 'tko ode u drugi kraj više nije u vlakiću');
  for (const m of [{}, { a: 'vozi', i: 99 }, { a: 'g', g: 'x' }, { a: 'auto', p: '__proto__' }, { a: 'zovi', p: 'constructor' }, { a: 'z', z: 5 }]) V.receive(k[2], m);
  assert.equal(V.vlakovi[1].a, '');
});

test('zvono na peronu dovede slobodan vlakić, a napušten se vrati na odmorište', () => {
  const { V, k, h } = domacin(1);
  const p = h.players.get('p0');
  const prazna = Object.values(P.POSTAJA).find((x) => L.slobodnoOdmoriste(x.id, V.vlakovi));
  Object.assign(p, { x: prazna.mjestoPerona.x, z: prazna.mjestoPerona.z });
  V.receive(k[0], { a: 'zovi', p: prazna.id });
  assert.ok(!L.slobodnoOdmoriste(prazna.id, V.vlakovi), 'vlakić je došao');
  V.receive(k[0], { a: 'zovi', p: prazna.id });
  assert.equal(h.poruke.at(-1)[1].t, 'vlak_ne');
});

test('zapis za mrežu se vrati isti, a pokvaren se odbaci', () => {
  const v = L.noviVlak(L.VLAKICI[2]);
  const n = L.izZapisa(JSON.parse(JSON.stringify(L.zapis(v))));
  assert.deepEqual(n.put, v.put);
  for (const z of [null, {}, { i: 0, p: [9999, 1], h: 1, v: 0 }, { i: 0, p: [1, 5], h: 1, v: 0 }, { i: 0, p: [1, 1], h: null, v: 0 }]) assert.equal(L.izZapisa(z), null);
});

/** Pas hoda crtom kao u igri: sudari, stajanje na daskama i pad. */
function hodaj(tocke, y0) {
  let y = y0;
  for (let i = 1; i < tocke.length; i++) {
    const [a, b] = [tocke[i - 1], tocke[i]];
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.12);
    for (let k = 1; k <= n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n;
      const z = a.z + ((b.z - a.z) * k) / n;
      const c = W.isBlocked(x, z, 0.42, y);
      if (c) return `zapeo na (${x.toFixed(1)}, ${z.toFixed(1)}): ${c.kind || c.type}`;
      const s = W.supportAt(x, z, y);
      if (s === -Infinity && W.isWater(x, z)) return `u vodi na (${x.toFixed(1)}, ${z.toFixed(1)})`;
      y = Math.max(W.groundHeight(x, z), s);
    }
  }
  return '';
}
test('preko svakog mosta pas prijeđe u oba smjera i ne smoči šape', () => {
  assert.ok(M.MOSTOVI.length >= 10);
  for (const m of M.MOSTOVI) {
    const t = M.tockeMosta(m, W.groundHeight);
    assert.ok(t.some((o) => W.isWater(o.x, o.z)), `${m.id} nije iznad vode`);
    for (const l of [t, [...t].reverse()]) assert.equal(hodaj(l, l[0].y), '', m.id);
    if (m.y0 == null) assert.ok(t[0].y - W.groundHeight(t[0].x, t[0].z) < 0.32, `${m.id}: na početku je previsok prag`);
    assert.ok(t.at(-1).y - W.groundHeight(t.at(-1).x, t.at(-1).z) < 0.32, `${m.id}: na kraju je previsok prag`);
    const s = t[Math.floor(t.length / 2)];
    assert.ok(M.naMostu(s.x, s.z));
  }
});
test('i po vijaduktu preko jezera se može hodati, a na peron se popeti', () => {
  for (const D of P.DIONICE) {
    const t = [];
    for (let s = 0; s <= D.L; s += 1) {
      const p = P.tockaNa(D, s, {});
      t.push(p);
    }
    if (!t.some((p) => p.most)) continue;
    const g = hodaj(t, t[0].y - 0.16);
    assert.equal(g, '', `dionica ${D.i}`);
  }
  for (const p of W.vlak.postaje) {
    const { sx, sz } = P.POSTAJA[p.id].mjestoPerona;
    const kraj = [11.5, -11.5].map((u) => ({ x: p.x + sx * u + sz * 0.7, z: p.z + sz * u - sx * 0.7 }));
    if (kraj.some((k) => W.isWater(k.x, k.z))) continue;
    const g = hodaj([kraj[0], { x: p.x + sz * 0.7, z: p.z - sx * 0.7 }], W.groundHeight(kraj[0].x, kraj[0].z));
    assert.equal(g, '', `peron ${p.id}`);
  }
});

test('postignuća i zadatak: sve što kod otključava stvarno postoji', async () => {
  const { ACHIEVEMENTS, QUEST_BY_ID, NPC_BY_ID } = await js('content.js');
  const { readFileSync } = await import('node:fs');
  const kod_ = readFileSync(new URL('../public/js/vlak.js', import.meta.url), 'utf8');
  const u = new Set([...kod_.matchAll(/unlock\('(vlak_\w+)'\)/g)].map((m) => m[1]));
  assert.deepEqual([...u].sort(), S.VLAK_ACHIEVEMENTS.map((a) => a.id).sort());
  for (const id of u) assert.ok(ACHIEVEMENTS.some((a) => a.id === id), id);
  assert.ok(QUEST_BY_ID.dv_vlak && NPC_BY_ID.dv_franjo);
  for (const s of QUEST_BY_ID.dv_vlak.steps) if (s.type === 'flag') assert.ok(kod_.includes(`setFlag('${s.flag}')`), s.flag);
});

test('njuška zaobilazi vlakić koji stoji u postaji', async () => {
  const { NavGrid } = await import('../public/js/pathfind.js');
  const nav = new NavGrid({ bounds: { minX: -30, maxX: 30, minZ: -30, maxZ: 30 }, colliders: [] });
  const cijene = nav.cost.slice();
  const vlak = [-5, 0, 5].map((z) => ({ x: 0, z, sx: 0, sz: 1, uz: 2.8, bok: 1.8 }));
  assert.equal(nav.findPath(-10, 0, 10, 0).length, 2, 'bez vlakića ravno');
  const put = nav.findPath(-10, 0, 10, 0, vlak);
  let [x, z] = [-10, 0];
  for (const [bx, bz] of put) {
    for (let k = 0; k <= 40; k++) {
      const px = x + ((bx - x) * k) / 40;
      const pz = z + ((bz - z) * k) / 40;
      assert.ok(Math.abs(px) > 1.32 || Math.abs(pz) > 7.6, `kroz vlakić na ${px.toFixed(1)}, ${pz.toFixed(1)}`);
    }
    [x, z] = [bx, bz];
  }
  assert.deepEqual(nav.cost, cijene, 'mreža ostaje čista kad vlakić ode');
});

test('strelica questa stane na peronu gdje [E] nudi vlakić, a zvono samo kad vlakića nema', () => {
  for (const [id, P] of Object.entries(POSTAJA)) {
    const M_ = P.mjestoPerona;
    const v = L.parkiraj({ i: 0, o: null, u: [], k: 0, v: 0 }, id);
    const uredaj = (vlakovi) => Object.assign(Object.create(Vlak.prototype, { ovdje: { value: true }, sjedim: { value: null, writable: true } }), {
      vlakovi, p: {}, q: {},
      g: { mounted: false, pos: M_, world: { vlak: { postaje: [{ id, zvono: { x: M_.x, z: M_.z } }] } } },
    });
    const sVlakom = uredaj([v]).interactions().map((x) => x.prompt);
    assert.equal(sVlakom.length, 1, `${id}: ${sVlakom}`);
    assert.match(sVlakom[0], /vozi vlakić/, id);
    assert.match(uredaj([]).interactions()[0].prompt, /pozvoni/, id);
  }
});

test('popis postaja radi bez miša, a gumbi pišu tipku onoga čime se igra', () => {
  const naredbe = [];
  const gumbi = Array.from({ length: 17 }, (_, i) => ({ offsetTop: Math.floor(i / 3) * 60, classList: { toggle() {} }, scrollIntoView() {} }));
  const v = Object.create(Vlak.prototype);
  Object.assign(v, { biram: true, oznaka: 0, hud: { querySelectorAll: () => gumbi }, naredba: (k, x) => naredbe.push([k, x]) });
  v.g = { audio: { tone() {} }, platform: { pad: { kad: 5 } } };
  for (const t of ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'KeyD', 'KeyI']) assert.equal(v.tipkaUPopisu(t), true);
  assert.equal(v.oznaka, 7, 'preko ruba ne ide, a red ima tri postaje');
  v.tipkaUPopisu('KeyE');
  assert.deepEqual(naredbe, [['kamo', Object.keys(POSTAJA)[7]]]);
  v.tipkaUPopisu('Escape');
  assert.equal(v.biram, false);
  assert.equal(v.cime, 'pad');
  assert.match(v.uputaZa('truba', '📯'), /Pritisni A/);
});
