import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./pomoc/three-hook.mjs', import.meta.url);
const { Sportovi } = await import('../public/js/sport.js');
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
