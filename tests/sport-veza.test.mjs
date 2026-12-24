import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./pomoc/three-hook.mjs', import.meta.url);
const sport = await import('../public/js/sport.js');
const { Sportovi } = sport;
const { POMOCNICI } = await import('../public/js/pomocnici.js');
const { SPORT } = await import('../public/js/sport-popis.js');

function igra() {
  const poslano = [];
  const poruke = [];
  const s = Object.create(Sportovi.prototype);
  Object.assign(s, {
    g: { selfId: 1, playerName: 'Ana', dogId: 'roxy', region: 'divljina', time: 0, net: { send: (m) => poslano.push(m.a) } },
    sobe: [], cekam: null, bezServera: new Set(), zna: false, lokal: null, prvi: false, run: null,
    postavke: () => ({}), statsi: () => ({}), osvjeziProzor() {}, uskladi() {}, toast: (_, naslov) => poruke.push(naslov),
  });
  return { s, poslano, poruke };
}
const istekni = (s) => { s.cekam.rok = -1; s.nemaOdgovora(); };

test('spora veza nije stari server: čeka se dulje i smije se ponovno', () => {
  const { s, poslano, poruke } = igra();
  s.primi({ a: 'sobe', l: [] });
  s.otvoriSobu(SPORT.nogomet, true);
  assert.deepEqual(poslano, ['otvori', 'stanje']);
  istekni(s);
  assert.ok(s.cekam && !poruke.length, 'još čeka');
  istekni(s);
  assert.deepEqual(poruke, ['Veza je spora']);
  assert.equal(s.bezServera.size, 0);
});

test('server koji se javio, a na sport šuti, doista je stariji', () => {
  const { s, poruke } = igra();
  s.otvoriSobu(SPORT.nogomet, true);
  s.primi({ a: 'sobe', l: [] });
  istekni(s);
  assert.deepEqual(poruke, ['Ovdje još ne može zajedno']);
  s.otvoriSobu(SPORT.nogomet, true); // drugi put se zna odmah
  assert.equal(poruke.length, 2);
});

test('početak i kraj koji nakon pukle veze stignu dvaput vrijede jednom', () => {
  const { s } = igra();
  let krajeva = 0;
  const run = { id: 'sp1', br: 2, faza: 'igra', igra: {} };
  s.run = run;
  s.kraj = () => { krajeva++; run.faza = 'kraj'; };
  s.prekini = () => assert.fail('ista igra ne smije krenuti ispočetka');
  s.primi({ a: 'pocni', id: 'sp1', br: 2, sport: 'nogomet' });
  s.primi({ a: 'kraj', id: 'sp1', rez: {} });
  s.primi({ a: 'kraj', id: 'sp1', rez: {} });
  assert.equal(krajeva, 1);
});

test('u igri s drugima vrijeme ide po satu, i kad je igra bila u pozadini', () => {
  const { s } = igra();
  const { Utakmica } = sport;
  const m = (sastav) => ({ id: 'sp1', br: 1, sport: 'skate', p: {}, sjeme: 1, voditelj: 1, za: -20000, sastav });
  const ja = { id: 1, ime: 'Ana', dogId: 'roxy', ekipa: 0, s: {} };
  Object.assign(s, { crtajHud() {}, gledatelji: [] });
  for (const [sastav, najmanje] of [[[ja, { ...ja, id: 2 }], 24.9], [[ja, { ...ja, id: 'bot1', bot: true }], 20]]) {
    const u = new Utakmica(s, m(sastav));
    u.igra = { update() {} };
    u.crtaj = () => {};
    u.faza = 'igra';
    u.nula -= 5000; // pet sekundi igra nije dobila nijedan kadar
    s.run = u;
    s.update(0.02);
    assert.ok(u.t >= najmanje && u.t < najmanje + 1, `${u.t}`);
  }
});

test('bot koji zamijeni igrača ima ime koje se u igri još ne čuje', () => {
  const { s } = igra();
  const psi = Object.keys(POMOCNICI);
  const u = new sport.Utakmica(s, { id: 'sp1', br: 1, sport: 'tenis', p: { tezina: 1 }, sjeme: 1, voditelj: 1, za: 0, sastav: [{ id: 1, ime: 'Ana' }, { id: 2, ime: 'Tom' }, { id: 'bot1', bot: true, dogId: psi[1], ime: 'x' }, { id: 'bot2', bot: true, dogId: psi[0], ime: 'y' }] });
  u.uBota(2);
  assert.equal(new Set(u.sastav.map((i) => i.ime)).size, 4);
});

test('tko u Divljinu dođe usred utrke, vidi i vozila koja su krenula prije njega', async () => {
  const { Gledatelji } = await import('../public/js/utrke.js');
  const slusa = {};
  const G = new Gledatelji({ selfId: 'ja', net: { on: (t, f) => (slusa[t] = f) }, remotes: new Map() });
  slusa.obj({ region: 'divljina', id: 'utv_stari', s: { v: 'auto', i: 0 } });
  slusa.objs({ region: 'divljina', list: [['utv_ana', { v: 'buggy', i: 1 }], ['utv_ja', { v: 'auto', i: 2 }], ['le_tom', { v: 'avion' }]] });
  assert.deepEqual([...G.tko.keys()], ['ana']);
});

test('u utrci bez vozila ostali ne čekaju dulje od 40 s nakon prvog psa u cilju', async () => {
  const { Olimpijska } = await import('../public/js/sport-olimp.js');
  const o = Object.create(Olimpijska.prototype);
  let kraj = 0;
  Object.assign(o, {
    id: 'trcanje', D: { pokusaja: 1 }, botovi: [], g: { time: 0 }, l: new Map([[1, { l: [15], g: true }], [2, { l: [], g: false }]]),
    u: { t: 15, def: SPORT.trcanje, sastav: [{ id: 1 }, { id: 2 }], zavrsi: ({ r }) => { kraj++; assert.equal(r[2], null); } },
  });
  o.provjeriKraj();
  o.u.t = 54;
  o.provjeriKraj();
  assert.equal(kraj, 0);
  o.u.t = 56;
  o.provjeriKraj();
  assert.equal(kraj, 1);
});
