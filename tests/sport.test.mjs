// Sportski svijet: prostori se ne preklapaju, statsi psa stvarno pomažu, sobe na serveru i cijele utakmice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROSTORI, PROSTOR, SPORT_VODE, SPORT_Y } from '../public/js/divljina-krajevi.js';
import { visinaTla, DV_BOUNDS, slobodnoTlo } from '../public/js/divljina-teren.js';
import { SPORTOVI, SPORT } from '../public/js/sport-popis.js';
import * as L from '../public/js/sport-logika.js';
import { SportHost } from '../public/js/sport-host.js';
import { NogometIgra, golmani, NOGOMET, TEREN as NT, GOL } from '../public/js/sport-nogomet-pravila.js';
import { KosarkaIgra, KOSARKA, sansaSuta, zeleno, MJERA } from '../public/js/sport-kosarka-pravila.js';

test('prostori za sportove su ravni, unutar svijeta i ne preklapaju se', () => {
  for (const a of PROSTORI) {
    assert.ok(a.x + a.w / 2 < DV_BOUNDS.maxX - 40 && a.x - a.w / 2 > 860, `${a.id} izlazi iz Sportskog svijeta`);
    for (const b of PROSTORI) if (a.id < b.id) assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.z - b.z) >= (a.d + b.d) / 2, `${a.id} i ${b.id} se preklapaju`);
    for (let x = a.x - a.w / 2 + 1; x < a.x + a.w / 2; x += 7) for (let z = a.z - a.d / 2 + 1; z < a.z + a.d / 2; z += 7) {
      if (SPORT_VODE.some((v) => Math.abs(x - v.x) <= v.w / 2 + 2 && Math.abs(z - v.z) <= v.d / 2 + 2)) continue;
      if (!a.dine) assert.ok(Math.abs(visinaTla(x, z) - SPORT_Y) < 0.05, `${a.id} nije ravan na ${x}, ${z}`);
      assert.ok(!slobodnoTlo(x, z), `na ${a.id} nešto raste`);
    }
  }
});

test('svaki sport ima potpun zapis, a prijava je u njegovu prostoru', () => {
  assert.equal(new Set(SPORTOVI.map((s) => s.id)).size, SPORTOVI.length);
  for (const s of SPORTOVI) {
    assert.ok(s.name && s.icon && s.opis.length <= 110 && s.kako.length >= 2 && s.kako.length <= 4, s.id);
    assert.ok([0, 2].includes(s.ekipe) && s.po.min <= s.po.zadano && s.po.zadano <= s.po.max, s.id);
    for (const k of Object.keys(s.statsi)) assert.ok(L.SPORT_STATSI[k], `${s.id}: nepoznat stat ${k}`);
    if ((s.region || 'divljina') !== 'divljina') continue;
    const P = PROSTOR[s.prostor];
    assert.ok(P && Math.abs(s.prijava.x - P.x) < P.w / 2 && Math.abs(s.prijava.z - P.z) < P.d / 2, `${s.id}: prijava je izvan prostora`);
  }
});

const PAS = { snaga: 4, spretnost: 4, izdrzljivost: 4, njuh: 4, pamet: 4, sarm: 4 };
test('svaka osobina psa podiže barem jedan stat, a množitelji ostaju pošteni', () => {
  const prije = L.sportStatsi(PAS, { speed: 1, jump: 1 });
  for (const o of Object.keys(PAS)) {
    const s = L.sportStatsi({ ...PAS, [o]: 14 }, { speed: 1, jump: 1 });
    assert.ok(L.SPORT_STATSI_IDS.some((k) => s[k] > prije[k] + 0.02), `${o} ne pomaže ni u čemu`);
    for (const k of L.SPORT_STATSI_IDS) assert.ok(s[k] >= prije[k] && s[k] <= 1);
  }
  assert.ok(L.sportStatsi(PAS, { speed: 1.4 }).brzina > prije.brzina);
  assert.equal(L.uz(0.5), 1);
  assert.ok(L.uz(1, 9) <= 1.2 && L.uz(0, 9) >= 0.8);
  assert.equal(L.uz(NaN), 0.85);
  assert.deepEqual(Object.values(L.cistiStatse({ brzina: 99, skok: 'x' })).filter((v) => v < 0 || v > 1), []);
});

const covjek = (id, ekipa = 0, s = {}) => ({ id, ime: id, dogId: 'roxy', ekipa, s });
test('sastav: botovi popune mjesta kako je odabrano', () => {
  const p = (o) => L.cistiPostavke(NOGOMET, o);
  const broj = (l) => [0, 1].map((e) => l.filter((x) => x.ekipa === e).length);
  let l = L.sloziSastav(NOGOMET, p({ nacin: 'botovi', po: 3 }), [covjek('a'), covjek('b', 1)], 1);
  assert.deepEqual(broj(l), [3, 3]);
  assert.ok(l.filter((x) => !x.bot).every((x) => x.ekipa === 0), 'protiv botova su svi igrači zajedno');
  l = L.sloziSastav(NOGOMET, p({ nacin: 'igraci', po: 2, popuni: true }), [covjek('a'), covjek('b', 1)], 1);
  assert.deepEqual([broj(l), l.filter((x) => x.bot).length], [[2, 2], 2]);
  l = L.sloziSastav(NOGOMET, p({ nacin: 'igraci', po: 2, popuni: false }), [covjek('a'), covjek('b', 1)], 1);
  assert.equal(l.length, 2);
  assert.ok(L.zapreka(NOGOMET, p({ nacin: 'igraci', popuni: false }), [covjek('a')]));
  assert.equal(new Set(L.sloziSastav(NOGOMET, p({ nacin: 'botovi', po: 5 }), [covjek('a')], 3).map((x) => x.id)).size, 10);
  assert.equal(L.cistiPostavke(NOGOMET, { nacin: 'sam', po: 99 }).nacin, 'botovi');
});

function server(n = 3) {
  const poslano = [];
  const klijenti = Array.from({ length: n }, (_, i) => ({ player: { id: `p${i}`, name: `Pas ${i}`, dogId: 'roxy', region: 'divljina' }, box: [] }));
  const host = { clients: new Set(klijenti), players: new Map(klijenti.map((c) => [c, c.player])), send: (c, m) => c && (c.box.push(JSON.parse(JSON.stringify(m))), poslano.push(m)) };
  let sad = 1000;
  const S = new SportHost(host, () => sad);
  const kraj = (c, a) => c.box.filter((m) => m.a === a).at(-1);
  return { S, k: klijenti, zadnja: kraj, proslo: (ms) => (sad += ms), host };
}
test('soba: otvori, uđi, kreni, voditelj ode, kraj i nova igra', () => {
  const { S, k, zadnja } = server();
  const s = L.sportStatsi(PAS);
  S.receive(k[0], { a: 'otvori', sport: 'nogomet', p: { nacin: 'igraci', po: 1 }, s });
  const id = zadnja(k[1], 'sobe').l[0].id;
  S.receive(k[1], { a: 'kreni' });
  assert.equal(zadnja(k[1], 'pocni'), undefined, 'samo domaćin pokreće');
  S.receive(k[1], { a: 'udji', id, s });
  S.receive(k[2], { a: 'udji', id, s });
  assert.ok(zadnja(k[2], 'ne'), 'treći igrač ne stane u 1 na 1');
  S.receive(k[0], { a: 'kreni' });
  const m = zadnja(k[1], 'pocni');
  assert.deepEqual(m.sastav.map((x) => x.ekipa).sort(), [0, 1]);
  assert.equal(m.voditelj, 'p0');
  S.receive(k[1], { a: 'd', d: { x: 1 } });
  assert.deepEqual(zadnja(k[0], 'd').d, { x: 1 });
  S.receive(k[2], { a: 'd', d: { x: 2 } });
  assert.deepEqual(zadnja(k[0], 'd').d, { x: 1 }, 'tko nije u igri, ne šalje');
  S.receive(k[1], { a: 'kraj', rez: { r: [9, 0] } });
  assert.equal(zadnja(k[0], 'kraj'), undefined, 'rezultat javlja samo voditelj');
  S.receive(k[0], { a: 'izadi' });
  assert.equal(zadnja(k[1], 'otisao').voditelj, 'p1');
  S.receive(k[1], { a: 'kraj', rez: { r: [1, 2] } });
  assert.deepEqual(zadnja(k[1], 'kraj').rez, { r: [1, 2] });
  S.receive(k[1], { a: 'kreni' });
  assert.equal(k[1].box.filter((x) => x.a === 'pocni').length, 2);
  k[1].player.region = 'brod';
  S.tik();
  assert.equal(S.sobe.size, 0, 'prazna soba nestane');
});
test('pukla veza i pozadina: propušteni početak i kraj stignu poslije, a igru vodi tko je budan', () => {
  const { S, k, zadnja, proslo } = server();
  const s = L.sportStatsi(PAS);
  const javi = (...l) => l.forEach((i) => (k[i].player.vidjen = S.sat()));
  S.receive(k[0], { a: 'otvori', sport: 'nogomet', p: { nacin: 'igraci', po: 2 }, s });
  const id = zadnja(k[1], 'sobe').l[0].id;
  S.receive(k[1], { a: 'udji', id, s });
  S.receive(k[2], { a: 'udji', id, s });
  S.receive(k[0], { a: 'kreni' });
  const prvi = zadnja(k[1], 'pocni');
  assert.equal(prvi.br, 1);
  proslo(6000);
  S.receive(k[1], { a: 'propusteno', br: 0 });
  const kasni = zadnja(k[1], 'pocni');
  assert.deepEqual([kasni.sjeme, kasni.br, kasni.za], [prvi.sjeme, 1, prvi.za - 6000], 'ista igra, a početak je već prošao');
  // kratko pukla veza ne izbacuje iz igre
  javi(0, 1, 2);
  Object.assign(k[2].player, { away: S.sat() + 120000, awayFrom: S.sat() });
  proslo(9000);
  javi(0, 1);
  S.tik();
  assert.equal([...S.sobe.values()][0].igraci.length, 3);
  k[2].player.away = 0;
  // voditelj ode u pozadinu: vodi netko budan, a utakmica se ne prekida
  javi(1, 2);
  k[0].player.vidjen = S.sat() - 5000;
  S.tik();
  assert.equal(zadnja(k[2], 'voditelj').voditelj, 'p1');
  assert.equal([...S.sobe.values()][0].igraci.length, 3);
  // tko se predugo ne javlja, izlazi
  proslo(26000);
  javi(1, 2);
  S.tik();
  assert.equal(zadnja(k[1], 'otisao').id, 'p0');
  // kraj koji je netko propustio stigne na upit, a stari ili tuđi broj ne donosi ništa
  S.receive(k[1], { a: 'kraj', rez: { r: [2, 1] } });
  k[2].box.length = 0;
  S.receive(k[2], { a: 'propusteno', br: 7 });
  assert.equal(k[2].box.length, 0);
  S.receive(k[2], { a: 'propusteno', br: 1 });
  assert.deepEqual(zadnja(k[2], 'kraj').rez, { r: [2, 1] });
});
test('kad su svi u pozadini ili je igrač sam, igra ga čeka', () => {
  const { S, k, proslo } = server(2);
  S.receive(k[0], { a: 'otvori', sport: 'nogomet', p: { nacin: 'botovi', po: 1 }, s: {} });
  S.receive(k[0], { a: 'kreni' });
  k[0].player.vidjen = S.sat();
  Object.assign(k[0].player, { away: S.sat() + 120000, awayFrom: S.sat() });
  proslo(40000);
  S.tik();
  assert.equal(S.sobe.size, 1);
});
test('nogomet: novi voditelj usred slavlja ne broji gol dvaput', () => {
  const I = Object.assign(Object.create(NogometIgra.prototype), { teren: { x: 0, hx: 20 }, lopta: { x: 21 }, t: 50, stankaDo: 0, rez: [1, 0], nakonGola(e) { this.kreceEkipa = e; } });
  I.preuzmi();
  assert.deepEqual([I.kreceEkipa, I.rez], [1, [1, 0]]);
  delete I.kreceEkipa;
  I.lopta.x = 3;
  I.preuzmi();
  assert.equal(I.kreceEkipa, undefined, 'lopta u igri: ništa se ne prekida');
});
test('košarka: nakon primljenog koša lopta se iznosi u miru', () => {
  const ig = (id, ekipa) => ({ id, ekipa, s: L.sportStatsi(PAS) });
  const I = new KosarkaIgra({ sastav: [ig('a', 0), ig('b', 1)], sjeme: 3 });
  const [a, b] = ['a', 'b'].map((id) => I.poId.get(id));
  I.t = I.stankaDo + 1;
  Object.assign(a, { x: b.x + 1, z: b.z, mirDo: 0 });
  Object.assign(b, { mirDo: 0 });
  I.r = () => 0; // svako oduzimanje bi uspjelo
  Object.assign(I, { samoEkipa: 1, samoDo: I.t + 4 });
  I.uzmi(b);
  assert.equal(I.potez('a', 'oduzmi'), false);
  assert.equal(I.kod, b);
  I.t += 2.6;
  assert.equal(I.potez('a', 'oduzmi'), true, 'poslije toga se opet smije oteti');
  I.t += 5;
  I.uzmi(b);
  assert.equal(I.potez('a', 'oduzmi'), true, 'u igri nema čekanja');
});
test('server ne vjeruje čudnim porukama', () => {
  const { S, k, zadnja } = server(1);
  for (const m of [{ a: 'otvori', sport: '__proto__' }, { a: 'otvori', sport: 'nema' }, { a: 'udji', id: 5 }, { a: 'kreni' }, { a: 'd', d: 'x' }, { a: 'kraj' }, { a: 'ekipa' }, {}]) S.receive(k[0], m);
  assert.equal(S.sobe.size, 0);
  S.receive(k[0], { a: 'otvori', sport: 'nogomet', p: { po: 1e9, tezina: 'x' }, s: { brzina: 1e9 } });
  S.receive(k[0], { a: 'kreni' });
  const m = zadnja(k[0], 'pocni');
  assert.ok(m.sastav.every((x) => Object.values(x.s).every((v) => v >= 0 && v <= 1)) && m.sastav.length === 10);
});

/** Odigra n utakmica samih botova; s = statsi prve ekipe (ako su zadani). */
function odigraj(Igra, def, { po = 2, tezina = 1, n = 8, s = null } = {}) {
  const zbroj = [0, 0];
  for (let i = 0; i < n; i++) {
    const sastav = L.sloziSastav(def, { nacin: 'botovi', po, tezina, popuni: true }, [], i + 1);
    if (def === NOGOMET) sastav.push(...golmani(tezina, i));
    if (s) for (const x of sastav) if (x.ekipa === 0) x.s = s;
    const G = new Igra({ sastav, tezina, sjeme: i + 5 });
    let k = 0;
    while (!G.gotovo && k++ < 9000) {
      G.korak(1 / 30);
      const P = G.igraci.find((p) => !Number.isFinite(p.x + p.z));
      assert.ok(!P && Number.isFinite(G.lopta.x + G.lopta.y), 'položaji su brojevi');
    }
    assert.ok(G.gotovo, 'utakmica završi');
    assert.ok(JSON.stringify({ m: G.stanje(), e: [] }).length < 1700, 'stanje stane u poruku');
    zbroj[0] += G.rez[0];
    zbroj[1] += G.rez[1];
  }
  return zbroj.map((z) => z / n);
}
const JAK = Object.fromEntries(L.SPORT_STATSI_IDS.map((k) => [k, 0.95]));
const SLAB = Object.fromEntries(L.SPORT_STATSI_IDS.map((k) => [k, 0.05]));
test('nogomet: golova ima, ali ne previše, a bolji pas češće pobjeđuje', () => {
  for (const tezina of [0, 1, 2]) {
    const [a, b] = odigraj(NogometIgra, NOGOMET, { po: 3, tezina });
    assert.ok(a + b >= 2 && a + b <= 16, `težina ${tezina}: ${a} : ${b}`);
  }
  const [a, b] = odigraj(NogometIgra, NOGOMET, { po: 3, s: JAK, n: 14 });
  const [c, d] = odigraj(NogometIgra, NOGOMET, { po: 3, s: SLAB, n: 14 });
  assert.ok(a - b > c - d + 1, `jak ${a}:${b}, slab ${c}:${d}`);
});
test('nogomet: lopta u gol je gol, a pored gola se odbije', () => {
  const sastav = [...L.sloziSastav(NOGOMET, { nacin: 'botovi', po: 1, tezina: 0, popuni: true }, [], 1)];
  const G = new NogometIgra({ sastav, sjeme: 1 });
  Object.assign(G.lopta, { x: NT.x + NT.hx - 2, z: NT.z + GOL.w / 2 + 2, vx: 20 });
  G.loptaKorak(0.3, false);
  assert.deepEqual(G.rez, [0, 0]);
  Object.assign(G.lopta, { x: NT.x + NT.hx - 2, z: NT.z, vx: 20, vz: 0 });
  G.loptaKorak(0.3, false);
  assert.deepEqual(G.rez, [1, 0]);
});
test('košarka: zeleno polje uvijek pogađa, preciznost ga širi, a jači pas zabija više', () => {
  assert.equal(sansaSuta(MJERA, 6, 0.1), 1);
  assert.ok(sansaSuta(0.25, 6, 0.9) < 0.2 && sansaSuta(1, 6, 0.9) < 0.75);
  assert.ok(zeleno(0.9, 5) > zeleno(0.1, 5) && zeleno(0.5, 3) > zeleno(0.5, 9));
  for (const tezina of [0, 1, 2]) {
    const [a, b] = odigraj(KosarkaIgra, KOSARKA, { tezina });
    assert.ok(a + b >= 10 && a + b <= 80, `težina ${tezina}: ${a} : ${b}`);
  }
  const [a, b] = odigraj(KosarkaIgra, KOSARKA, { s: JAK });
  const [c, d] = odigraj(KosarkaIgra, KOSARKA, { s: SLAB });
  assert.ok(a - b > c - d + 3, `jak ${a}:${b}, slab ${c}:${d}`);
});
test('ishod: zvjezdice i nagrada rastu s uspjehom', () => {
  assert.deepEqual([{ pobjeda: true }, { pobjeda: null }, { pobjeda: false }, { mjesto: 1, od: 4 }, { mjesto: 4, od: 4 }].map(L.zvjezdice), [3, 2, 1, 3, 0]);
  assert.ok(L.nagradaSporta(3, { nacin: 'botovi', tezina: 2 }).bones > L.nagradaSporta(3, { nacin: 'botovi', tezina: 0 }).bones);
  assert.ok(SPORT.nogomet && SPORT.kosarka);
});

test('svaki sport protiv botova krene i bez servera: istu sobu vodi uređaj igrača', () => {
  for (const def of SPORTOVI) {
    const ja = { id: 'ja', name: 'Ana', dogId: 'roxy', region: def.region || 'divljina' };
    const klijent = { player: ja };
    const stiglo = [];
    const h = new SportHost({ clients: [klijent], players: new Map([[ja.id, ja]]), send: (c, m) => c && stiglo.push(m) });
    h.receive(klijent, { t: 'sport', a: 'otvori', sport: def.id, p: L.cistiPostavke(def, {}), s: {} });
    h.receive(klijent, { t: 'sport', a: 'kreni' });
    const pocni = stiglo.find((m) => m.a === 'pocni');
    assert.ok(pocni && pocni.voditelj === 'ja' && pocni.sastav.some((i) => i.id === 'ja'), `${def.id} ne krene`);
    h.receive(klijent, { t: 'sport', a: 'izadi' });
    assert.deepEqual(stiglo.at(-1), { t: 'sport', a: 'sobe', l: [] }, 'nakon izlaska vrijedi opet server');
  }
});

test('dulja staza daje više: cijeli curling vrijedi više od kratkog, a najbrža igra ostaje ista', async () => {
  const { SPORTOVI } = await import('../public/js/sport-popis.js');
  const curling = Object.values(SPORTOVI).find((d) => d.id === 'curling');
  const uz = (staza) => L.nagradaSporta(3, { nacin: 'botovi', tezina: 1, staza }, curling).bones;
  const staze = curling.staze.map((x) => uz(x.id));
  assert.equal(staze[0], L.nagradaSporta(3, { nacin: 'botovi', tezina: 1 }).bones);
  assert.ok(staze.every((n, i) => !i || n > staze[i - 1]), staze.join());
  for (const d of Object.values(SPORTOVI)) for (const x of d.staze || []) assert.ok(!x.duljina || (x.duljina > 1 && x.duljina <= 4), `${d.id} ${x.id}`);
});
