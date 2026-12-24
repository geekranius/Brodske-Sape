// Tenis: bodovanje kao u pravom tenisu, put loptice, servis, botovi i utjecaj statsa psa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TenisIgra, TenisBot, TEREN, gdjeLopta, krajLopte, trenutak, najboljeMjesto } from '../public/js/tenis-logika.js';
import { SPORT_STATSI_IDS, rng } from '../public/js/sport-logika.js';

const S = (v, o = {}) => ({ ...Object.fromEntries(SPORT_STATSI_IDS.map((k) => [k, v])), ...o });
const dvoje = (a = S(0.5), b = a) => [{ id: 'a', ekipa: 0, s: a }, { id: 'b', ekipa: 1, s: b }];
const bodovi = (I, ...l) => l.map((t) => I.dajBod(t)).at(-1);

test('bodovi idu 15, 30, 40, a kod izjednačenja treba prednost', () => {
  const I = new TenisIgra({ sastav: dvoje(), format: 'mec' });
  bodovi(I, 0, 0, 1);
  assert.equal(I.ispis(0), '30 : 15');
  bodovi(I, 0, 1, 1);
  assert.equal(I.ispis(0), '40 : 40');
  assert.ok(!bodovi(I, 0).gem);
  assert.deepEqual([I.ispis(0), I.ispis(1)], ['P : 40', '40 : P']);
  assert.ok(!bodovi(I, 1).gem);
  assert.equal(I.ispis(0), '40 : 40');
  assert.ok(bodovi(I, 0, 0).gem);
  assert.deepEqual([I.gem, I.bod], [[1, 0], [0, 0]]);
});
test('kratka igra: kod 40 : 40 odlučuje jedan bod, a dva gema dobivaju', () => {
  const I = new TenisIgra({ sastav: dvoje(), format: 'brzo' });
  assert.ok(bodovi(I, 0, 0, 0, 1, 1, 1, 1).gem);
  bodovi(I, 1, 1, 1, 1);
  assert.ok(I.gotovo);
  assert.equal(I.korak(3)[0].tim, 1);
});
test('set: kod 6 : 6 igra se tie-break do sedam s dva razlike', () => {
  const I = new TenisIgra({ sastav: dvoje(), format: 'set' });
  I.gem = [6, 5];
  bodovi(I, 1, 1, 1, 1);
  assert.ok(I.tiebreak && !I.gotovo);
  const prvi = I.servira;
  const niz = [];
  for (let i = 0; i < 12; i++) {
    niz.push(I.servira === prvi ? 0 : 1);
    I.dajBod(i % 2);
  }
  assert.deepEqual(niz, [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0]);
  assert.ok(!bodovi(I, 0).gem);
  assert.ok(bodovi(I, 0).gem && I.gotovo);
  assert.deepEqual(I.gem, [7, 6]);
});
test('servis ide ukriž, mijenja se svaki gem, a u paru svaki pas dođe na red', () => {
  const par = [0, 1].flatMap((e) => [0, 1].map((i) => ({ id: `${e}${i}`, ekipa: e, s: S(0.5) })));
  const I = new TenisIgra({ sastav: par, format: 'set' });
  const serveri = [];
  for (let g = 0; g < 4; g++) {
    serveri.push(I.server);
    const prvi = I.prima;
    const a = I.pocetno(I.server);
    const b = I.pocetno(I.prima);
    assert.ok(a.x * b.x < 0 && a.z * b.z < 0, 'server i primatelj stoje ukriž');
    I.dajBod(g % 2);
    assert.notEqual(I.prima, prvi);
    bodovi(I, g % 2, g % 2, g % 2);
  }
  assert.equal(new Set(serveri).size, 4);
});
test('drugi servis: jedna pogreška se prašta, dvije su bod protivniku', () => {
  const I = new TenisIgra({ sastav: dvoje(), sjeme: 2 });
  const mimo = () => {
    let l;
    do l = I.servis(I.server, 'dr', 0, 1); while (l.u);
    I.primi(l);
    let e = [];
    while (!e.length) e = I.korak(0.05);
    return e[0];
  };
  const tim = I.servira;
  assert.equal(mimo().t, 'servis');
  I.korak(2);
  assert.ok(I.faza === 'servis' && I.drugi);
  const e = mimo();
  assert.deepEqual([e.t, e.zasto, e.tim], ['bod', 'dvostruka', 1 - tim]);
});
test('dobro pogođen servis gotovo uvijek pada u polje, a loptica prelazi mrežu', () => {
  const r = rng(5);
  let dobrih = 0;
  for (let i = 0; i < 400; i++) {
    const I = new TenisIgra({ sastav: dvoje(), sjeme: i });
    if (i % 2) I.bod = [1, 0];
    const l = I.servis(I.server, 'dr', 1, r() * 2 - 1, r);
    if (l.g) continue;
    dobrih += l.u ? 1 : 0;
    for (let t = 0; t < l.p[1][0]; t += 0.004) {
      const P = gdjeLopta(l, t);
      if (Math.abs(P.z) < 0.05) assert.ok(P.y > TEREN.mreza + 0.05, `servis prolazi kroz mrežu (${P.y})`);
    }
    assert.ok(trenutak(l, 0, l.p[1][3], 0, l.p[1][0] - 0.05, 9) == null, 'servis mora odskočiti');
  }
  assert.ok(dobrih > 360, `${dobrih}/400`);
});
test('pas udari kad mu je loptica najbliža, a loptica koja je pala van ne može se vratiti', () => {
  const I = new TenisIgra({ sastav: dvoje() });
  const l = { tim: 0, id: 'a', za: 'b', v: 'dr', a: 14, u: true, g: null, s: 0, q: 1, p: [[0, 0, 1, -12], [1, 1, 0.1, 9], [1.9, 1.5, 0.1, 18]] };
  I.primi(l);
  const N = najboljeMjesto(l);
  const t = trenutak(l, N.x, N.z, 0, krajLopte(l), 1.4);
  assert.ok(Math.abs(t - N.t) < 0.05);
  assert.equal(trenutak(l, 6, 12, 0, krajLopte(l), 1.4), null, 'predaleko');
  assert.equal(trenutak({ ...l, u: false }, N.x, N.z, l.p[1][0], krajLopte(l), 1.4), null);
  // spreman pas koji stoji udara točnije od zakašnjelog u trku
  const q = (o) => I.udarac('b', 'dr', { x: N.x, z: N.z, t, cx: 0, cz: 0, ...o }).q;
  assert.ok(q({ naboj: 0.6, trk: 0 }) > 0.95 && q({ naboj: 0, trk: 1 }) < 0.5);
  I.korak(1.95);
  assert.ok(I.istekla);
  assert.equal(I.promasaj().tim, 0);
});

function mec(sastav, sjeme, tezine = [1, 1], format = 'brzo') {
  const I = new TenisIgra({ sastav, format, sjeme });
  const botovi = sastav.map((n, i) => new TenisBot(n.id, tezine[n.ekipa], sjeme * 31 + i));
  const gdje = (id) => botovi.find((b) => b.id === id);
  let udaraca = 0;
  let bodova = 0;
  const ev = (e) => {
    if (e?.t === 'bod') { bodova++; udaraca += e.duga; }
  };
  while (I.faza !== 'kraj' && I.t < 4000) {
    for (const b of botovi) {
      const o = b.korak(I, 1 / 30, gdje);
      if (o === 'm') ev(I.promasaj());
      else if (o) {
        o.za ??= I.zaKoga(o, gdje);
        if (!o.g) for (let t = 0; t < o.p[1][0]; t += 0.01) {
          const P = gdjeLopta(o, t);
          if (Math.abs(P.z) < 0.06) assert.ok(P.y > TEREN.mreza, `loptica prolazi kroz mrežu (${o.v}, ${P.y})`);
        }
        I.primi(o);
      }
    }
    I.korak(1 / 30).forEach(ev);
  }
  assert.equal(I.faza, 'kraj');
  return { I, izmjena: udaraca / bodova, prvi: I.gem[0] > I.gem[1] };
}
test('botovi odigraju meč sami i u paru, izmjene nisu ni prekratke ni preduge', () => {
  let zbroj = 0;
  let sek = 0;
  for (let k = 0; k < 24; k++) {
    const po = 1 + (k % 2);
    const m = mec([0, 1].flatMap((e) => Array.from({ length: po }, (_, i) => ({ id: `${e}${i}`, ekipa: e, s: S(0.42) }))), k + 1);
    zbroj += m.izmjena / 24;
    sek += m.I.t / 24;
  }
  assert.ok(zbroj > 5 && zbroj < 13, `prosječna izmjena ${zbroj}`);
  assert.ok(sek > 120 && sek < 330, `kratka igra traje ${sek} s`);
});
test('teži bot i bolji pas pobjeđuju češće, a pomaže svaki važan stat', () => {
  const pobjeda = (a, b, tezine, n = 60) => Array.from({ length: n }, (_, k) => mec(dvoje(a, b), k + 1, tezine).prvi).filter(Boolean).length / n;
  assert.ok(pobjeda(S(0.42), S(0.42), [2, 0]) > 0.75, 'teški bot pobjeđuje laganog');
  assert.ok(pobjeda(S(0.7), S(0.3)) > 0.75, 'bolji pas');
  for (const k of ['brzina', 'preciznost', 'okretnost', 'snaga', 'izdrzljivost']) {
    const p = pobjeda(S(0.35, { [k]: 0.95 }), S(0.35, { [k]: 0.05 }), [1, 1], 160);
    assert.ok(p > 0.54, `${k}: ${p}`);
  }
});
