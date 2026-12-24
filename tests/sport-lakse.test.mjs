// Lakši i raznovrsniji sportovi: dijete koje igra prvi put mora moći dobiti na lakom, uvježbano na srednjem, a zabavna
// pravila, sport dana, značke i prilagodba težine moraju raditi u svim sportovima.
import test from 'node:test';
import assert from 'node:assert/strict';
const js = (f) => import(`../public/js/${f}`);
const L = await js('sport-lakse.js');
const V = await js('sport-varijante.js');
const O = await js('olimp-logika.js');
const P = await js('sport-olimp-pravila.js');
const S = await js('sport-logika.js');
const C = await js('curling-logika.js');
const U = await js('utrke-pravila.js');
const { StolniIgra } = await js('stolni-logika.js');
const { TenisIgra } = await js('tenis-logika.js');
const { NogometIgra, golmani } = await js('sport-nogomet-pravila.js');
const { KosarkaIgra } = await js('sport-kosarka-pravila.js');
const { SPORT, SPORTOVI } = await js('sport-popis.js');

const statsi = (v) => Object.fromEntries(S.SPORT_STATSI_IDS.map((k) => [k, v]));
const oko = (r) => r() + r() + r() - 1.5; // oko nule, najviše ±1,5

/** Dijete: tipka sporije i neravnomjerno, a gumb pusti malo prerano ili prekasno. */
const DIJETE = { pocetnik: { tempo: 3, kasni: 0.13 }, uvjezbano: { tempo: 4.2, kasni: 0.07 } };
function trciDijete(n, r, D) {
  let iduci = 0.5;
  let noga = -1;
  let pusti = null;
  for (let k = 0; k < 30 * 120 && !n.gotov; k++) {
    if ((n.faza || 'zalet') === 'zalet' && n.t >= iduci) {
      n.noga(noga);
      noga = -noga;
      iduci = n.t + (1 / D.tempo) * (1 + oko(r) * 0.5);
    }
    if (n.faza === 'zalet' && n.doCrte < (n.vrsta === 'koplje' ? 6 : 4)) {
      n.drzi();
      pusti = (n.dobar[0] + n.dobar[1]) / 2 + n.Z.kutBrzina * n.pomoc.kut * oko(r) * D.kasni * 2;
    } else if (n.faza === 'kut' && n.kut >= pusti) n.pusti();
    n.korak(1 / 30);
  }
  return n.rezultat;
}
function pobjeda(id, staza, tezina, vrsta, N = 40) {
  const def = SPORT[id];
  const D = P.DISCIPLINE[id];
  let prvi = 0;
  for (let i = 0; i < N; i++) {
    const r = S.rng(i * 77 + 5);
    const svi = S.sloziSastav(def, { nacin: 'botovi', po: 4, tezina, staza }, [{ id: 'ja', ime: 'x', dogId: 'mo', ekipa: 0, s: statsi(0.25) }], i + 1);
    const rez = {};
    svi.forEach((q, j) => {
      const l = [];
      for (let p = 0; p < D.pokusaja; p++) {
        const n = D.novi(q.s, staza, i + j, '', p);
        if (q.bot) O.odigraj(D.ruka, n, tezina, S.rng(i * 971 + j * 77 + p));
        else {
          n.pomoc = L.pomocZa({ nacin: 'botovi', tezina });
          trciDijete(n, r, DIJETE[vrsta]);
        }
        if (n.rezultat != null) l.push(n.rezultat);
      }
      rez[q.id] = P.ukupno(id, l);
    });
    if (P.poredak(def, rez)[0].id === 'ja') prvi++;
  }
  return prvi / N;
}
for (const [id, staza] of [['trcanje', 'm100'], ['trcanje', 'm200'], ['dalj', ''], ['koplje', '']]) {
  test(`${id} ${staza}: početnik na lakom češće dobije nego izgubi, a teži botovi su teži`, () => {
    const lako = pobjeda(id, staza, 0, 'pocetnik');
    const srednje = pobjeda(id, staza, 1, 'uvjezbano');
    const tesko = pobjeda(id, staza, 2, 'uvjezbano');
    assert.ok(lako >= 0.55, `lako ${lako}`);
    assert.ok(srednje >= 0.3, `srednje ${srednje}`);
    assert.ok(tesko < srednje, `teško ${tesko}, srednje ${srednje}`);
  });
}

test('na lakom i srednjem nitko ne ostane bez skoka: pas se na crti odrazi sam, a na teškom je to prijestup', () => {
  for (const [tezina, prijestup] of [[0, false], [1, false], [2, true]]) {
    const n = P.DISCIPLINE.dalj.novi(statsi(0.4), '', 1, '', 0);
    n.pomoc = L.pomocZa({ nacin: 'botovi', tezina });
    for (let k = 0, noga = -1; k < 3000 && !n.gotov; k++) {
      if (k % 7 === 0) n.noga((noga = -noga));
      n.korak(1 / 30);
    }
    assert.equal(!!n.prijestup, prijestup, `težina ${tezina}`);
    if (!prijestup) assert.ok(n.rezultat > 1, `skok ${n.rezultat}`);
  }
});

test('pomoć ima samo čovjek, ista je svima u igri protiv ljudi, a lakši botovi popuste kad vode', () => {
  assert.ok(L.pomocZa({ nacin: 'botovi', tezina: 0 }).sire > L.pomocZa({ nacin: 'botovi', tezina: 2 }).sire);
  assert.equal(L.pomocZa({ nacin: 'igraci', tezina: 0 }), L.pomocZa({ nacin: 'igraci', tezina: 2 }));
  assert.ok(L.popusti(0.6, 1, 4) < 0.6);
  assert.equal(L.popusti(0.6, 1, -2), 0.6);
  assert.equal(L.popusti(0.6, 2, 9), 0.6);
  const p = { nacin: 'botovi', tezina: 0 };
  for (const Igra of [StolniIgra, TenisIgra]) {
    const I = new Igra({ sastav: [{ id: 'ja', ekipa: 0, s: statsi(0.4) }, { id: 'b', ekipa: 1, bot: true, s: statsi(0.4) }], p });
    assert.ok(I.sire('ja') > 1 && I.sire('b') === 1);
  }
});

test('težina: prvi put lako, dvije pobjede korak gore, dva poraza korak dolje', () => {
  assert.equal(L.predloziTezinu(undefined), 0);
  assert.equal(L.predloziTezinu({ i: 4, w: 2 }), 1); // stari zapis s pobjedom
  const st = {};
  assert.equal(L.zapisiTezinu(st, 0, true), 0);
  assert.equal(L.zapisiTezinu(st, 0, true), 1);
  assert.equal(L.predloziTezinu(st), 1);
  assert.equal(L.zapisiTezinu(st, 1, false), 0);
  assert.equal(L.zapisiTezinu(st, 1, true), 0);
  assert.equal(L.zapisiTezinu(st, 1, false), 0);
  assert.equal(L.zapisiTezinu(st, 1, false), -1);
  assert.equal(L.predloziTezinu(st), 0);
  L.zapisiTezinu(st, 0, false);
  assert.equal(L.zapisiTezinu(st, 0, false), 0, 'ispod lakog nema');
  assert.equal(L.predloziTezinu(st), 0);
});

test('zabavna pravila: svako ima potpun zapis, a postavke propuštaju samo ona tog sporta', () => {
  for (const [id, l] of Object.entries(V.VARIJANTE)) {
    assert.ok(SPORT[id], id);
    assert.equal(new Set(l.map((v) => v.id)).size, l.length);
    for (const v of l) {
      assert.ok(v.id && v.name && v.icon && v.opis.length < 120, `${id} ${v.id}`);
      assert.equal(S.cistiPostavke(SPORT[id], { varijanta: v.id }).varijanta, v.id);
    }
    assert.equal(S.cistiPostavke(SPORT[id], { varijanta: 'nema_me' }).varijanta, '');
  }
  assert.equal(S.cistiPostavke(SPORT.trcanje, { staza: 'prepone', varijanta: 'kosti' }).varijanta, '', 'uz prepone kosti ne vise');
  assert.equal(V.kljucRekorda({ staza: 'm100' }), 'm100');
  assert.equal(V.kljucRekorda({}), '_');
  assert.notEqual(V.kljucRekorda({ varijanta: 'mjesec' }), '_');
  assert.equal(V.jedinicaSporta(SPORT.koplje, { varijanta: 'meta' }), 'bodova');
  assert.equal(V.jedinicaSporta(SPORT.koplje, {}), 'm');
});

test('sport dana: svaki dan drugi, isti kod svih, obiđe sve sportove i vrijedi jednom', () => {
  const dani = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10));
  const l = dani.map((d) => V.sportDana(d));
  for (let i = 1; i < l.length; i++) assert.notEqual(l[i].id, l[i - 1].id, dani[i]);
  const razliciti = new Set(l.map((x) => x.id));
  assert.equal(razliciti.size, Object.keys(V.VARIJANTE).length - 1); // curling na Papuku je isti sport
  for (const x of l) assert.ok(SPORT[x.id] && V.varijanta(x.id, x.varijanta));
  const pr = {};
  const D = l[0];
  assert.ok(V.jeSportDana(pr, D.id, { varijanta: D.varijanta }, dani[0]));
  assert.ok(!V.jeSportDana(pr, D.id, { varijanta: '' }, dani[0]));
  pr.sportDana = dani[0];
  assert.ok(!V.jeSportDana(pr, D.id, { varijanta: D.varijanta }, dani[0]));
});

test('„Iznenadi me”: nov sport kreće običnom igrom, a isti ne dođe dvaput zaredom', () => {
  const r = S.rng(3);
  let zadnji = '';
  const bilo = new Set();
  for (let i = 0; i < 200; i++) {
    const x = V.iznenadi(SPORTOVI, { nogomet: { i: 2 } }, zadnji, r);
    assert.notEqual(x.id, zadnji);
    if (x.id !== 'nogomet') assert.equal(x.varijanta, '');
    zadnji = x.id;
    bilo.add(x.id);
  }
  assert.ok(bilo.size > 10);
});

test('značke: teža pobjeda donosi i lakše, a svaka vrijedi samo jednom', () => {
  const st = {};
  const p = { nacin: 'botovi', tezina: 1, varijanta: 'mjesec' };
  assert.deepEqual(V.noveZnacke('nogomet', st, p, 3).map((z) => z.id), ['l', 's', 'v']);
  st.zn = 'lsv';
  assert.equal(V.noveZnacke('nogomet', st, p, 3).length, 0);
  assert.equal(V.noveZnacke('nogomet', {}, { nacin: 'igraci', tezina: 2 }, 3).length, 0);
  assert.equal(V.noveZnacke('nogomet', {}, { nacin: 'botovi', tezina: 0 }, 1).length, 0);
});

test('nogomet i košarka: „prvi do” završi čim netko skupi dovoljno', () => {
  for (const [id, Igra, varijanta, treba, trajanje] of [['nogomet', NogometIgra, 'prvi3', 3, 900], ['kosarka', KosarkaIgra, 'prvi11', 11, 180]]) {
    const p = S.cistiPostavke(SPORT[id], { varijanta, po: 1 });
    const sastav = S.sloziSastav(SPORT[id], p, [{ id: 'ja', ime: 'x', dogId: 'mo', ekipa: 0, s: statsi(0.4) }], 4);
    if (id === 'nogomet') sastav.push(...golmani(1, 4));
    for (const q of sastav) q.bot = true; // inače moj pas samo stoji s loptom
    const I = new Igra({ sastav, tezina: 1, sjeme: 8, trajanje, p });
    let k = 0;
    while (!I.gotovo && k++ < 30 * trajanje) I.korak(1 / 30);
    assert.ok(Math.max(...I.rez) >= treba && Math.min(...I.rez) < treba, `${id} ${I.rez}`);
    assert.ok(k < 30 * trajanje - 30, `${id} nije stao prije vremena`);
  }
});

test('curling „Svaki kamen vrijedi”: boduju obje ekipe, a stanje preko mreže je isto', () => {
  const I = new C.CurlingIgra({ seed: 2, varijanta: 'krugovi' });
  I.kamenje = [{ tim: 0, x: 0, y: 0 }, { tim: 1, x: 0, y: 1 }, { tim: 0, x: 0, y: -1.8 }, { tim: 1, x: 0, y: 0, van: true }];
  assert.deepEqual(I.bodovi().red, [4, 2]);
  I.zavrsiEnd();
  assert.deepEqual(I.bod, [4, 2]);
  const J = new C.CurlingIgra({ seed: 2, varijanta: 'krugovi' });
  J.primi(JSON.parse(JSON.stringify(I.stanje())));
  assert.deepEqual(J.bod, [4, 2]);
});

test('stolni tenis i tenis: duga izmjena vrijedi dvostruko samo uz „Zlatnu izmjenu”', () => {
  for (const Igra of [StolniIgra, TenisIgra]) for (const varijanta of ['', 'duga']) {
    const I = new Igra({ sastav: [{ id: 'a', ekipa: 0, s: statsi(0.4) }, { id: 'b', ekipa: 1, s: statsi(0.4) }], p: { nacin: 'igraci', varijanta } });
    I.izmjena = 7;
    I.dajBod(0, 'van');
    assert.equal(I.bod[0], varijanta ? 2 : 1);
  }
});

test('utrke: turbo je brži, na Mjesecu se leti dulje, a kiša kutija daje više moći', () => {
  const vozi = (vrsta, varijanta) => {
    const I = new U.Utrka(vrsta, [0, 1, 2, 3].map((i) => ({ id: `b${i}`, ime: 'b', bot: true, moj: true, s: statsi(0.4) })), { seme: 3, varijanta });
    let zrak = 0;
    let kutija = 0;
    for (let n = 0; n < 30 * 400 && I.vozaci.some((v) => !v.cilj); n++) {
      for (const e of I.korak(1 / 30, new Map())) if (e[0] === 'kutija') kutija++;
      for (const v of I.vozaci) if (v.b.zrak) zrak++;
    }
    assert.ok(I.vozaci.every((v) => v.cilj), `${vrsta} ${varijanta}: svi u cilju`);
    return { t: Math.min(...I.vozaci.map((v) => v.cilj)), zrak, kutija };
  };
  for (const vrsta of ['auto', 'motor', 'bicikl', 'buggy']) assert.ok(vozi(vrsta, 'turbo_v').t < vozi(vrsta, '').t * 0.92, vrsta);
  assert.ok(vozi('motor', 'mjesec').zrak > vozi('motor', '').zrak * 1.5);
  for (const vrsta of ['auto', 'buggy']) assert.ok(vozi(vrsta, 'kutije').kutija > vozi(vrsta, '').kutija * 1.4, vrsta);
});

test('atletika i voda: kosti ubrzaju, na Mjesecu se skače dalje, meta se seli, bomba voli trbuh, ritam gura', () => {
  const D = P.DISCIPLINE;
  const bot = (id, staza, varijanta, sjeme = 4) => {
    const r = S.rng(sjeme);
    const n = D[id].novi(statsi(0.6), staza, sjeme, varijanta, 0);
    O.odigraj(D[id].ruka, n, 2, r);
    if (n.ocijeni) n.ocijeni(r);
    return n;
  };
  const kosti = bot('trcanje', 'm100', 'kosti');
  assert.ok(kosti.uzete.length > 0 && kosti.rezultat < bot('trcanje', 'm100', '').rezultat);
  assert.equal(bot('trcanje', 'prepone', 'kosti').kosti.length, 0, 'uz prepone kosti ne vise');
  assert.ok(bot('dalj', '', 'mjesec').rezultat > bot('dalj', '', '').rezultat * 1.4);
  assert.equal(new Set([0, 1, 2, 3, 4, 5].map((i) => P.metaKoplja(9, i))).size > 2, true);
  assert.ok(O.bodoviMete(0) === 100 && O.bodoviMete(-5) < 80 && O.bodoviMete(40) === 0);
  const naTrbuh = (varijanta) => {
    const n = D.skokovi.novi(statsi(0.5), 'daska', 1, varijanta, 0);
    n.odraz();
    for (let k = 0; k < 600 && !n.gotov; k++) {
      n.drziSalto = n.ulazAko < Math.PI * 1.5;
      n.korak(1 / 60);
    }
    n.ocijeni(S.rng(1));
    return n.rezultat;
  };
  assert.ok(naTrbuh('bomba') > naTrbuh('') + 10, `${naTrbuh('bomba')} prema ${naTrbuh('')}`);
  const zbroj = (v) => [1, 2, 3, 4, 5, 6].reduce((a, s) => a + bot('plivanje', 'm50', v, s).rezultat, 0);
  assert.ok(zbroj('ritam') < zbroj(''));
});
