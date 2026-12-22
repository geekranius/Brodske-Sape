import test from 'node:test';
import assert from 'node:assert/strict';
import { cistiMojPas, mojPasDef, paletaSlike, izAnalize, procitajAi, spojiAi, MOJ_ID } from '../public/js/mojpas.js';

test('opis „Mog psa” se čisti (preko mreže stiže od drugih igrača)', () => {
  const iz = cistiMojPas({ ime: '<script>Rex', spol: 'x', uzorak: 'zlo', velicina: 99, boje: { coat: '#ff0000', dark: -5 } });
  assert.equal(iz.ime, 'scriptRex');
  assert.equal(iz.spol, 'muško');
  assert.equal(iz.uzorak, 'plain');
  assert.equal(iz.velicina, 1.18);
  assert.equal(iz.boje.coat, 0xff0000);
  assert.equal(iz.boje.dark, 0x3a2e25);
  assert.equal(cistiMojPas(null), null);
});

test('opis postaje lik za createDog', () => {
  const d = mojPasDef({ ime: 'Luna', spol: 'ženka', uzorak: 'saddle', usi: 'fold', rep: 'short', njuska: 1.2 });
  assert.equal(d.id, MOJ_ID);
  assert.equal(d.name, 'Luna');
  assert.equal(d.sex, 'ženka');
  assert.equal(d.look.ears, 'fold');
  assert.equal(d.look.tail, 'short');
  assert.equal(d.look.snout, 1.2);
});

test('paleta s fotografije: pas u sredini, trava sa strane ne prevladava', () => {
  const w = 60;
  const h = 40;
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const pas = Math.abs(x - w / 2) < 14 && Math.abs(y - h / 2) < 10;
      px.set(pas ? [200, 160, 110, 255] : [60, 140, 40, 255], i);
    }
  const p = paletaSlike(px, w, h, 3);
  assert.equal(p[0].boja, (200 << 16) | (160 << 8) | 110);
});

test('odgovor modela (s ```json) + paleta → opis psa', () => {
  const a = procitajAi('```json\n{"pas":true,"pasmina":"haski","usi":"preklopljene","rep":"pahuljast","uzorak":"sedlo","lice":"svijetlo","velicina":"veliki","boje":{"tijelo":"#ffffff","tamna":"#333333","oci":"#000000"}}\n```');
  const b = procitajAi('{"pas":true,"usi":"preklopljene","rep":"ravan","uzorak":"sedlo"}');
  const ai = spojiAi([a, b, null]);
  assert.equal(ai.usi, 'preklopljene');
  const iz = izAnalize(ai, [{ boja: 0xeee6d8, udio: 0.5, svj: 230 }, { boja: 0x34363b, udio: 0.3, svj: 54 }]);
  assert.equal(iz.usi, 'fold');
  assert.equal(iz.uzorak, 'saddle');
  assert.equal(iz.lice, 'light');
  assert.equal(iz.boje.coat, 0xeee6d8); // bijela modela → prava krem boja s fotografije
  assert.equal(iz.boje.dark, 0x34363b);
  assert.equal(iz.velicina, 1.12);
  assert.equal(spojiAi([{ pas: false }]), null);
});

test('stari uzorak „patch” postaje „mrlja” (samo prsa), Kodin patch ostaje', () => {
  assert.equal(cistiMojPas({ uzorak: 'patch' }).uzorak, 'mrlja');
  assert.equal(cistiMojPas({ uzorak: 'tuxedo' }).uzorak, 'tuxedo');
});
