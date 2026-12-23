// Teksture prežive gašenje grafike: svako platno koje postane tekstura spremi se kad se smiri.
import test from 'node:test';
import assert from 'node:assert/strict';
import './pomoc/svjetovi.mjs'; // uz njega se 'three' nađe i bez preglednika

const { zabiljeziPlatno, sljedecePlatno } = await import('../public/js/platna.js');
const { Dogadanja } = await import('../public/js/dogadanja.js');

const platno = (width, height) => ({ width, height, toBlob() {} });

test('platno teksture čeka da se smiri, a tlo i trava idu prije natpisa', () => {
  assert.equal(zabiljeziPlatno({ width: 5, height: 5 }), null, 'obična slika nije platno');
  const natpis = platno(512, 128);
  const trava = platno(256, 256);
  const a = zabiljeziPlatno(natpis, 0);
  const b = zabiljeziPlatno(trava, 100);
  assert.equal(sljedecePlatno(1000), null, 'možda se još crta');
  assert.equal(sljedecePlatno(5000), b);
  b.spremljeno = b.promjena;
  b.slika = {};
  assert.equal(sljedecePlatno(5000), a);
  a.spremljeno = a.promjena;
  a.slika = {};
  assert.equal(sljedecePlatno(5000), null);
  // promijenjen natpis sprema se ponovno, a onaj koji se mijenja stalno ne
  assert.equal(zabiljeziPlatno(natpis, 6000), a);
  assert.equal(sljedecePlatno(9000), a);
  for (let i = 0; i < 10; i++) zabiljeziPlatno(natpis, 9000 + i);
  assert.equal(sljedecePlatno(20000), null);
});

test('poziv na događanje nestane nakon 20 sekundi ili na ✕, a novi se opet pokaže', () => {
  const d = Object.create(Dogadanja.prototype);
  d.hudPodaci = () => null;
  d.crtajHud = () => {};
  assert.ok(d.pozivVidljiv('a', 0));
  assert.ok(d.pozivVidljiv('a', 19000));
  assert.ok(!d.pozivVidljiv('a', 20000));
  assert.ok(!d.pozivVidljiv('a', 20001));
  assert.ok(d.pozivVidljiv('b', 21000));
  d.skrijPoziv();
  assert.ok(!d.pozivVidljiv('b', 21001));
});
