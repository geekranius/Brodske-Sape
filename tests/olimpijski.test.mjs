// Curling, atletika, plivanje, skokovi u vodu, veslanje i stolni tenis: pravila, botovi i utjecaj statsa psa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../public/js/curling-logika.js';
import * as O from '../public/js/olimp-logika.js';
import { StolniIgra, StolniBot, STOL, gdjeLopta } from '../public/js/stolni-logika.js';
import { OLIMPIJSKI, DISCIPLINE, MJESTO, ukupno, poredak, TRCANJE } from '../public/js/sport-olimp-pravila.js';
import { CURLING, CURLING_P } from '../public/js/sport-curling-pravila.js';
import { PROSTOR } from '../public/js/divljina-krajevi.js';
import { rng, SPORT_STATSI_IDS } from '../public/js/sport-logika.js';

const S = (v, o = {}) => ({ ...Object.fromEntries(SPORT_STATSI_IDS.map((k) => [k, v])), ...o });
const sredina = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];

test('curling: kamen zakreće, a metenje ga nosi dalje i ravnije', () => {
  const b = C.rjesenje(0, 0, 1);
  const kraj = C.putKamena({ cilj: b.cilj, v: b.v ?? 2.3, rot: 1 }).at(-1);
  assert.ok(Math.abs(b.cilj - kraj.x) > 0.6, 'kamen mora vidljivo zakrenuti');
  const klizi = (mete) => {
    const k = [C.pusti(0, { cilj: 0.8, v: 2.25, rot: 1 })];
    for (let i = 0; i < 60 * 60 && Math.hypot(k[0].vx, k[0].vy) > 0; i++) C.korakKamenja(k, 1 / 60, mete, k[0]);
    return k[0];
  };
  const bez = klizi(0);
  const uz = klizi(1);
  assert.ok(uz.y > bez.y + 1.5, `metenje: ${bez.y} → ${uz.y}`);
  assert.ok(Math.abs(uz.x - 0.8) < Math.abs(bez.x - 0.8) + 0.4);
});

test('curling: boduje samo kamenje bliže od najboljeg protivničkog', () => {
  const k = (tim, x, y) => ({ tim, x, y, vx: 0, vy: 0 });
  assert.deepEqual(C.bodoviEnda([k(0, 0, 0.2), k(0, 0.6, 0), k(1, 1, 0), k(0, 1.5, 0)]), { ...C.bodoviEnda([k(0, 0, 0.2), k(0, 0.6, 0), k(1, 1, 0), k(0, 1.5, 0)]), tim: 0, bodova: 2 });
  assert.equal(C.bodoviEnda([k(0, 0, -5)]).tim, null, 'kamen izvan kuće ne boduje');
});

test('curling: cijela utakmica botova završi, a stanje preko mreže je isto', () => {
  const I = new C.CurlingIgra({ format: 'brza', seed: 4 });
  const J = new C.CurlingIgra({ format: 'brza', seed: 9 });
  let i = 0;
  for (; i < 60 * 1500 && I.faza !== 'kraj'; i++) {
    if (I.faza === 'cilj') {
      let q;
      const g = C.razmisli(I, C.BOTOVI.lagan);
      do q = g.next(); while (!q.done);
      I.kreni(q.value);
    } else if (I.faza === 'zalet' && I.t > 1.6) I.pusti(C.greskaBota(C.BOTOVI.lagan), 0.5);
    I.korak(1 / 30);
    if (i % 200 === 0) {
      const p = JSON.stringify(I.stanje());
      assert.ok(p.length < 1500, 'poruka mora stati u granicu servera');
      J.primi(JSON.parse(p));
      assert.deepEqual([J.bod, J.end, J.bacenih, J.faza], [I.bod, I.end, I.bacenih, I.faza]);
    }
  }
  assert.equal(I.faza, 'kraj');
  assert.notEqual(I.bod[0], I.bod[1], 'neriješeno se razrješava dodatnim endom');
});

test('curling: tko mete stalno, izgura kamen van; tko stane na znak, pogodi kuću', () => {
  const baci = (stani) => {
    const I = new C.CurlingIgra({ format: 'brza', seed: 1 });
    const b = C.rjesenje(0, 0, 1);
    I.kreni(b);
    const tim = I.timKamena(0);
    I.pusti(0, 0.5);
    while (I.faza === 'klizi') {
      I.mete[tim] = stani && I.predvidi()?.y > -0.35 ? 0 : 1;
      I.korak(1 / 30);
    }
    return I.kamenje[0];
  };
  assert.equal(baci(false).van, true);
  assert.equal(C.uKuci(baci(true)), true);
});

test('curling: bez ijednog boda utakmica svejedno završi, neriješeno', () => {
  const I = new C.CurlingIgra({ format: 'brza', seed: 1 });
  let endova = 0;
  for (let i = 0; i < 40000 && I.faza !== 'kraj'; i++) {
    if (I.faza === 'cilj') I.kreni({ cilj: 0, v: 1.2, rot: 1 });
    else if (I.faza === 'zalet' && I.t > 1) I.pusti(null);
    for (const e of I.korak(1 / 10)) if (e.t === 'end') endova++;
  }
  assert.equal(I.faza, 'kraj');
  assert.equal(endova, 2 + C.DODATNIH);
  assert.deepEqual(I.bod, [0, 0]);
});

test('curling: novi domaćin nastavi kamen približno do istog mjesta', () => {
  const I = new C.CurlingIgra({ format: 'brza', seed: 1 });
  I.kreni(C.rjesenje(0, 0, 1));
  I.pusti(0, 0.5);
  for (let i = 0; i < 120; i++) I.korak(1 / 30);
  const p = I.predvidi();
  Object.assign(I.moj, { vx: 0, vy: 0 });
  I.nastavi(I.moj, p);
  const q = I.predvidi();
  assert.ok(Math.hypot(q.x - p.x, q.y - p.y) < 0.3, JSON.stringify([p, q]));
});

test('curling: poruka domaćina ne gazi polja stanja', () => {
  const kod = readFileSync(new URL('../public/js/sport-curling.js', import.meta.url), 'utf8');
  const omot = kod.match(/posalji\(\{ (\w+): 's', \.\.\.this\.igra\.stanje\(\), (.*)\}\);/);
  const kljucevi = [omot[1], ...[...omot[2].matchAll(/(?:^|, )(\w+): /g)].map((m) => m[1])];
  const stanje = new C.CurlingIgra({ format: 'brza', seed: 1 }).stanje();
  assert.deepEqual(kljucevi, ['vrsta', 'd', 'w', 'n', 'kr']);
  for (const k of kljucevi) assert.ok(!(k in stanje), `polje ${k} se gazi`);
});
test('curling je i na Papuku i u Sportskom svijetu', () => {
  assert.equal(CURLING_P.region, 'papuk');
  assert.equal(CURLING.prostor, 'curling');
});

function sviNastupi(def, staza, tezina, s, n = 25) {
  const D = DISCIPLINE[def.id];
  const l = [];
  for (let i = 0; i < n; i++) {
    const r = rng(i * 91 + 7);
    const o = O.odigraj(D.ruka, D.novi(s, staza, i), tezina, r, { sve: false });
    if (o.n.ocijeni) o.n.ocijeni(r);
    l.push(o.n.rezultat ?? (def.manje ? 999 : 0));
  }
  return l;
}
const nastupi = (...a) => sredina(sviNastupi(...a));
test('svaka disciplina: teži bot i bolji pas postižu bolji rezultat', () => {
  for (const def of OLIMPIJSKI) for (const staza of (def.staze || [{ id: '' }]).map((x) => x.id)) {
    const bolje = (a, b) => (def.manje ? a < b : a > b);
    const [lako, tesko] = [0, 2].map((t) => nastupi(def, staza, t, S(0.4)));
    assert.ok(bolje(tesko, lako), `${def.id} ${staza}: teško ${tesko}, lako ${lako}`);
    const [slab, jak] = [0.2, 0.8].map((v) => nastupi(def, staza, 1, S(v)));
    assert.ok(bolje(jak, slab), `${def.id} ${staza}: jak ${jak}, slab ${slab}`);
    const M = DISCIPLINE[def.id].medalje[staza];
    assert.ok(M && bolje(M[0], M[1]) && bolje(M[1], M[2]), `${def.id} ${staza}: medalje`);
  }
});
test('svaki važan stat stvarno mijenja svoju disciplinu', () => {
  for (const def of OLIMPIJSKI) for (const k of Object.keys(def.statsi)) {
    // trening vidi pogreške (lagani bot), a vrhunski nastup izdržljivost
    const razlika = (def.staze || [{ id: '' }]).some(({ id }) => [0, 2].some((t) => String(sviNastupi(def, id, t, S(0.45, { [k]: 0.1 }), 15)) !== String(sviNastupi(def, id, t, S(0.45, { [k]: 0.95 }), 15))));
    assert.ok(razlika, `${def.id}: ${k} ne mijenja ništa`);
  }
});

test('svi natjecatelji stoje na svojoj stazi i unutar prostora', () => {
  for (const def of OLIMPIJSKI) for (const staza of (def.staze || [{ id: '' }]).map((x) => x.id)) {
    const P = PROSTOR[def.prostor];
    const n = DISCIPLINE[def.id].novi(S(0.5), staza, 1);
    const Sx = def.id === 'skokovi' ? staza : n.S;
    const kraj = n.S?.m || (def.id === 'skokovi' ? 4 : def.id === 'koplje' ? 28 + 95 : 34 + 12);
    for (let x = 0; x <= kraj; x += kraj / 20) {
      const m = Array.from({ length: 6 }, (_, i) => MJESTO[def.id](i, 6, x, 0, Sx));
      for (const q of m) assert.ok(Math.abs(q.x - P.x) <= P.w / 2 && Math.abs(q.z - P.z) <= P.d / 2, `${def.id} ${staza} izlazi na ${x} m`);
      for (let i = 1; i < 6; i++) assert.ok(Math.hypot(m[i].x - m[i - 1].x, m[i].z - m[i - 1].z) > 1.1, `${def.id}: staze ${i} i ${i + 1} su preblizu`);
    }
  }
});

test('trčanje: ista šapa dvaput usporava, krivi start košta, srušena prepona usporava', () => {
  const trci = (f, staza = 'm100') => {
    const n = new O.Trcanje(S(0.5), staza);
    for (let i = 0; !n.gotov && i < 3000; i++) {
      f(n, i);
      n.korak(1 / 30);
    }
    return n;
  };
  const dobro = trci((n, i) => i % 7 === 0 && n.noga(i % 14 ? 1 : -1));
  const lose = trci((n, i) => i % 7 === 0 && n.noga(1));
  assert.ok(dobro.rezultat < 14 && !(lose.rezultat < 30), `${dobro.rezultat} / ${lose.rezultat}`);
  const krivi = trci((n, i) => {
    if (!i) n.prerano();
    if (i % 7 === 0) n.noga(i % 14 ? 1 : -1);
  });
  assert.ok(krivi.rezultat > dobro.rezultat + 0.4);
  const prepone = trci((n, i) => i % 7 === 0 && n.noga(i % 14 ? 1 : -1), 'prepone');
  assert.equal(prepone.srusene.length, 10);
});

test('skok i koplje: prijestup ne vrijedi, a najbolji je kut u zelenom polju', () => {
  for (const [vrsta, f, Z] of [['dalj', O.duljinaSkoka, O.DALJ], ['koplje', O.duljinaBacanja, O.KOPLJE]]) {
    let naj = 0;
    for (let k = 5; k <= Z.najKut; k++) if (f(9.5, k, S(0.5)) > f(9.5, naj || 5, S(0.5))) naj = k;
    assert.ok(naj >= Z.dobar[0] && naj <= Z.dobar[1], `${vrsta}: najbolji kut ${naj}`);
    const n = new O.Zalet(S(0.5), vrsta);
    for (let i = 0; !n.gotov && i < 2000; i++) {
      if (i % 7 === 0) n.noga(i % 14 ? 1 : -1);
      if (n.x > Z.zalet + 0.1) {
        n.drzi();
        n.pusti();
      }
      n.korak(1 / 30);
    }
    assert.ok(n.prijestup && n.rezultat === 0);
  }
  assert.equal(ukupno('dalj', [5.2, 0, 6.1]), 6.1);
  assert.equal(ukupno('skokovi', [50, 40.5, 10]), 100.5);
  assert.deepEqual(poredak(TRCANJE, { a: 12, b: null, c: 11 }).map((x) => x.id), ['c', 'a', 'b']);
});

test('skokovi u vodu: trbuh je loš, teži skok nosi više, sudi se kao na natjecanju', () => {
  const n = new O.SkokUVodu(S(0.5), 'toranj');
  const ocjena = (salto) => {
    Object.assign(n, { salto, vijak: 0, odrazQ: 1, y: -0.1 });
    n.ulaz();
    return n.ocijeni(() => 0.5);
  };
  assert.ok(ocjena(Math.PI * 3) > ocjena(Math.PI) && ocjena(Math.PI) > ocjena(Math.PI * 1.45));
  assert.equal(n.ocjene.length, 7);
});

test('stolni tenis: servis se mijenja svaka dva boda, a dobiva se s dva razlike', () => {
  const I = new StolniIgra({ sastav: [{ id: 'a', ekipa: 0, s: S(0.5) }, { id: 'b', ekipa: 1, s: S(0.5) }], format: 'set' });
  const niz = [];
  for (let i = 0; i < 6; i++) {
    niz.push(I.servira);
    I.dajBod(0);
  }
  assert.ok(niz[0] === niz[1] && niz[1] !== niz[2] && niz[2] === niz[3] && niz[3] !== niz[4]);
  I.bod = [10, 10];
  assert.ok(!I.dajBod(0).set);
  assert.ok(I.dajBod(0).set);
});
test('stolni tenis: botovi odigraju meč, loptica prelazi mrežu, bolji pas pobjeđuje češće', () => {
  let jaki = 0;
  for (let g = 0; g < 16; g++) {
    const po = g % 2 ? 2 : 1;
    const sastav = [0, 1].flatMap((e) => Array.from({ length: po }, (_, i) => ({ id: `${e}${i}`, ekipa: e, s: S(e ? 0.25 : 0.8) })));
    const I = new StolniIgra({ sastav, format: 'brzo', sjeme: g });
    const botovi = sastav.map((n, i) => new StolniBot(n.id, 1, g * 17 + i));
    for (let k = 0; k < 30 * 900 && I.faza !== 'kraj'; k++) {
      for (const b of botovi) {
        const o = b.korak(I, 1 / 30);
        if (o === 'm') I.promasaj();
        else if (o) {
          if (!o.g) for (let t = 0; t < o.T; t += 0.01) {
            const P = gdjeLopta(o, t);
            if (Math.abs(P.z) < 0.03) assert.ok(P.y > STOL.h + STOL.mreza * 0.9, `loptica prolazi kroz mrežu (${o.v}, ${P.y})`);
          }
          I.primi(o);
        }
      }
      I.korak(1 / 30);
    }
    assert.equal(I.faza, 'kraj');
    if (I.set[0] > I.set[1]) jaki++;
  }
  assert.ok(jaki >= 11, `jači par dobiva ${jaki}/16`);
});

test('veslanje: uz bove čamac uspori, ali nikad ne stane', () => {
  for (const smjer of [0, 1, -1]) for (const sjeme of [1, 2, 3]) {
    const n = new O.Veslanje(S(50), 'm120', sjeme);
    let najmanje = 9;
    for (let i = 0; i < 60 * 120 && !n.gotov; i++) {
      if (!n.vuce) n.povuci();
      else if (n.k > 0.83) n.pusti();
      n.korak(1 / 60, smjer);
      if (n.t > 5) najmanje = Math.min(najmanje, n.v);
    }
    assert.ok(n.gotov, `smjer ${smjer}: nije stigao do cilja`);
    assert.ok(najmanje > 0.8, `smjer ${smjer}: brzina pala na ${najmanje}`);
  }
});

test('veslanje: gumb pritisnut dok se vesla vraćaju ne propadne', () => {
  const n = new O.Veslanje(S(50), 'm120', 1);
  n.povuci();
  for (let i = 0; i < 50; i++) n.korak(1 / 60);
  n.pusti();
  n.korak(1 / 60);
  assert.equal(n.povuci(), false, 'vesla se još vraćaju');
  for (let i = 0; i < 60; i++) n.korak(1 / 60);
  assert.ok(n.vuce, 'vuče čim se vrate');
  n.pusti();
  for (let i = 0; i < 60; i++) n.korak(1 / 60);
  assert.ok(!n.vuce, 'pušten gumb ne vuče');
});
