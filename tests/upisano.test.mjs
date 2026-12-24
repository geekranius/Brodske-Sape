// Što igrač upiše ostaje i kad se prozor nacrta iznova; mini igre stoje dok je prozor otvoren i uvijek imaju izlaz.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { zapamtiUpisano, imaUpisano, traziPotvrdu } from '../public/js/upisano.js';

globalThis.document ||= { activeElement: null };
const polje = (o) => ({ tagName: 'INPUT', type: 'text', id: '', name: '', dataset: {}, value: '', defaultValue: '', ...o });
const okvir = (...p) => ({ querySelectorAll: () => p });

test('vraća se samo ono što je igrač promijenio', () => {
  const vrati = zapamtiUpisano(okvir(
    polje({ id: 'mail', value: 'a@b.hr' }),
    polje({ id: 'ime', value: 'Ana', defaultValue: 'Ana' }),
    polje({ id: 'da', type: 'checkbox', checked: true, defaultChecked: false }),
    polje({ id: 'tjedno', type: 'checkbox', checked: true, defaultChecked: false, dataset: { ziv: '' } }),
    polje({ name: 'pas', type: 'radio', value: 'roxy', checked: true, defaultChecked: false }),
  ));
  const novo = [polje({ id: 'mail' }), polje({ id: 'ime', value: 'Iva', defaultValue: 'Iva' }), polje({ id: 'da', type: 'checkbox', checked: false }), polje({ id: 'tjedno', type: 'checkbox', checked: false, dataset: { ziv: '' } }), polje({ name: 'pas', type: 'radio', value: 'roxy', checked: false })];
  vrati(okvir(...novo));
  assert.deepEqual(novo.map((p) => (p.type === 'text' ? p.value : p.checked)), ['a@b.hr', 'Iva', true, false, true]);
});

test('odabir u popisu koji je nestao se ne vraća', () => {
  const popis = (vrijednosti, i) => {
    const options = vrijednosti.map((value) => ({ value, defaultSelected: false }));
    return polje({ tagName: 'SELECT', type: 'select-one', id: 's', options, selectedIndex: i, value: vrijednosti[i] });
  };
  assert.equal(imaUpisano(okvir(popis(['a', 'b'], 0))), false);
  assert.equal(imaUpisano(okvir(popis(['a', 'b'], 1))), true);
  const nema = popis(['a', 'c'], 0);
  zapamtiUpisano(okvir(popis(['a', 'b'], 1)))(okvir(nema));
  assert.equal(nema.value, 'a');
});

test('brisanje traži drugi dodir', () => {
  let klik;
  let n = 0;
  const gumb = { dataset: {}, textContent: 'Novo stablo', addEventListener: (_, f) => { klik = f; } };
  traziPotvrdu(gumb, 'Sigurno?', () => n++);
  klik();
  assert.deepEqual([n, gumb.textContent], [0, 'Sigurno?']);
  klik();
  assert.equal(n, 1);
});

test('svaka igra koja broji kao natjecanje ima izlaz', async () => {
  const { IzlazIgre } = await import('../public/js/izlaz-igre.js');
  const prekid = (g) => Object.getOwnPropertyDescriptor(IzlazIgre.prototype, 'mala').get.call({ g });
  assert.equal(prekid({}), null);
  const izvor = readFileSync(new URL('../public/js/moci.js', import.meta.url), 'utf8');
  const redak = /natjecanje\(\) \{[^]*?return ([^;]+);/.exec(izvor)[1];
  // sportovi i igre na ledu imaju svoj izlaz, ostale zimske igre i daska također
  const imena = [...redak.matchAll(/g\.(\w+)/g)].map((m) => m[1]).filter((x) => !['zima', 'daska', 'sportovi'].includes(x));
  assert.ok(imena.length >= 7);
  for (const x of imena) assert.equal(typeof prekid({ [x]: { run: {}, active: {} } }), 'function', x);
});

test('gašenje ne dira dio koji ne postoji', () => {
  const mapa = new URL('../public/js/', import.meta.url);
  for (const f of readdirSync(mapa).filter((x) => x.endsWith('.js'))) {
    const s = readFileSync(new URL(f, mapa), 'utf8');
    for (const [, tijelo] of s.matchAll(/\n {2}dispose\(\) \{([^]*?)\n {2}\}/g)) {
      for (const [, ime] of tijelo.matchAll(/this\.(\w+)\.remove\(\)/g)) {
        assert.match(s, new RegExp(`this\\.${ime}\\s*(\\|\\|)?=[^=]`), `${f}: this.${ime} se nigdje ne stvara, pa izlazak iz igre pukne`);
      }
    }
  }
});
