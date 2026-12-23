// Energija psa (public/js/energija.js): brojke koje drže ravnotežu između pasmina, osobina i hrane.
import test from 'node:test';
import assert from 'node:assert/strict';
import './pomoc/svjetovi.mjs';

const { EN, HRANA, najvisaEnergija, brzinaOdmora, popust, korakEnergije, potrosi, mnoziSkok, mnoziTrk } = await import('../public/js/energija.js');
const { DOGS, TREATS } = await import('../public/js/content.js');
const { RESURSI } = await import('../public/js/gradnja-podaci.js');

const DT = 1 / 60;
const svjez = (max) => ({ e: max, iscrpljen: false, mir: 9 });
// koliko sekundi traje dok uvjet ne bude ispunjen
function vrijeme(s, u, dok, najvise = 600) {
  let t = 0;
  while (t < najvise && !dok(s)) { korakEnergije(s, DT, u); t += DT; }
  return t;
}
const trkOd = (max) => vrijeme(svjez(max), { max, trci: true, giba: true }, (s) => s.iscrpljen);
const punjenje = (max, u) => vrijeme({ e: 0, iscrpljen: true, mir: 0 }, { max, ...u }, (s) => s.e >= max);
// prosječna brzina kad igrač stalno drži trk (umoran pas hoda), u m/s
function prosjek(max, sek = 600) {
  const s = svjez(max);
  let put = 0;
  for (let t = 0; t < sek; t += DT) {
    const trci = !s.iscrpljen;
    put += (trci ? 8.4 * mnoziTrk(s, max) : 4.3) * DT;
    korakEnergije(s, DT, { max, trci, giba: true });
  }
  return put / sek;
}

test('svaka pasmina od prve razine trči barem pola minute', () => {
  for (const d of DOGS) {
    const t = trkOd(najvisaEnergija(d.attrs.izdrzljivost));
    assert.ok(t >= 30 && t <= 45, `${d.id}: ${t.toFixed(1)} s`);
  }
});

test('Izdržljivost uvijek pomaže, ali nijedan pas ne trči beskonačno', () => {
  for (let i = 1; i <= 60; i++) assert.ok(najvisaEnergija(i) >= najvisaEnergija(i - 1));
  assert.ok(najvisaEnergija(20) / najvisaEnergija(4) < 3);
  assert.equal(najvisaEnergija(200, 3), EN.najvise);
  assert.ok(trkOd(EN.najvise) < 150);
  // bod preko 20 vrijedi manje od boda ispod 20
  assert.ok(najvisaEnergija(21) - najvisaEnergija(20) < najvisaEnergija(20) - najvisaEnergija(19));
});

test('odmor je kratak za svakog psa, a sjedenje brže od stajanja i hoda', () => {
  for (const max of [90, 100, 120, 260, 400]) {
    const stoji = punjenje(max, {});
    assert.ok(stoji < 22, `${max}: stoji ${stoji.toFixed(1)} s`);
    assert.ok(punjenje(max, { odmara: true }) < stoji && stoji < punjenje(max, { giba: true }));
    assert.ok(punjenje(max, { giba: true }) < 42);
  }
  assert.ok(brzinaOdmora(260) < 2.6, 'odmor raste sporije od energije');
});

test('tko stalno drži trk nije puno sporiji nego prije, a jači pas gubi manje', () => {
  const slab = prosjek(100) / 8.4;
  const jak = prosjek(260) / 8.4;
  assert.ok(slab > 0.75 && slab < 0.9, slab.toFixed(3));
  assert.ok(jak > slab && jak < 0.97, jak.toFixed(3));
});

test('natjecanje nikad ne umori psa: ni trk, ni skokovi, ni ulazak bez energije', () => {
  for (const max of [90, 260]) {
    const u = { max, trci: true, giba: true, mjereno: true };
    const s = { e: 0, iscrpljen: true, mir: 0 };
    for (let t = 0; t < 300; t += DT) {
      korakEnergije(s, DT, u);
      if (Math.floor(t * 60) % 40 === 0) potrosi(s, EN.skok, u);
      assert.ok(!s.iscrpljen && mnoziTrk(s, max) === 1 && mnoziSkok(s, max) === 1);
    }
  }
  assert.ok(EN.mjereno > EN.umor && EN.mjereno >= EN.oporavak);
});

test('u tamnici i pred otimačem trošak je upola manji', () => {
  const max = 100;
  const t = vrijeme(svjez(max), { max, trci: true, giba: true, lagano: true }, (s) => s.iscrpljen);
  assert.ok(Math.abs(t - 2 * trkOd(max)) < 0.2);
});

test('iscrpljen pas ne trči i skače pola visine, a za nekoliko sekundi opet može', () => {
  const max = 100;
  const s = svjez(max);
  for (let i = 0; i < 40; i++) potrosi(s, EN.skok, { max });
  assert.ok(s.iscrpljen && s.e === 0);
  const visina = mnoziSkok(s, max) ** 2;
  assert.ok(visina > 0.45 && visina < 0.6);
  const t = vrijeme(s, { max }, (x) => !x.iscrpljen);
  assert.ok(t > 2 && t < 5, `${t}`);
  assert.equal(mnoziSkok(s, max), 1);
  // drži tipku za trk dok je iscrpljen: hoda i svejedno se odmori
  const h = { e: 0, iscrpljen: true, mir: 0 };
  assert.ok(vrijeme(h, { max, trci: true, giba: true }, (x) => !x.iscrpljen) < 9);
  // usred rijeke se ne zaglavi
  assert.ok(vrijeme({ e: 0, iscrpljen: true, mir: 0 }, { max, pliva: true, giba: true }, (x) => !x.iscrpljen) < 20);
});

test('trk i skok slabe postupno, bez naglog zastoja', () => {
  const max = 100;
  let prije = 2;
  for (let e = 100; e > 0; e -= 1) {
    const v = mnoziTrk({ e, iscrpljen: false }, max);
    assert.ok(v <= prije + 1e-9 && v >= EN.trkUmoran);
    prije = v;
  }
});

test('popust osobina ima granice', () => {
  assert.equal(popust(2), 1);
  assert.equal(popust(4), 1);
  assert.ok(popust(10) < 1);
  assert.equal(popust(99), 0.6);
});

test('svaka poslastica i svaka hrana iz Divljine vraća energiju', () => {
  for (const id of Object.keys(TREATS)) assert.ok(HRANA[`t:${id}`] > 0, id);
  for (const [id, r] of Object.entries(RESURSI)) if (r.hrana) assert.ok(HRANA[`r:${id}`] > 0, id);
  for (const [k, v] of Object.entries(HRANA)) {
    assert.ok(v > 0 && v <= 1, k);
    assert.ok(k[0] === 't' ? TREATS[k.slice(2)] : RESURSI[k.slice(2)], k);
  }
});

test('prva kućica u Divljini: upola manji trošak, ali samo mladom psu i samo do kraja questa', async () => {
  const { gradiPrviDom } = await import('../public/js/energija.js');
  const g = (region, level, status) => ({ region, levelInfo: { level }, progress: { quests: status ? { dv_dom: { status } } : {} } });
  assert.equal(gradiPrviDom(g('divljina', 1)), true);
  assert.equal(gradiPrviDom(g('divljina', 3, 'active')), true);
  assert.equal(gradiPrviDom(g('divljina', 3, 'done')), false);
  assert.equal(gradiPrviDom(g('divljina', 30)), false);
  assert.equal(gradiPrviDom(g('brod', 1)), false);
});
