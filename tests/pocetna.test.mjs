// Početni ekran i izbornik: sve na što se kod oslanja stvarno postoji u stranici.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const citaj = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const html = citaj('public/index.html');
const idovi = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));

test('dijelovi početnog ekrana koje traži kod postoje u stranici', () => {
  const trazi = new Set();
  for (const f of ['lobbyhost.js', 'racunpanel.js']) {
    for (const m of citaj('public/js/' + f).matchAll(/\$\('([\w-]+)'\)/g)) trazi.add(m[1]);
  }
  for (const id of ['pozornica', 'pasOpis', 'dogGrid', 'joinBtn', 'lobbyError', 'kakoOpen', 'kakoModal', 'prijelaz', 'statQuests', 'statAch']) trazi.add(id);
  // ova dva se crtaju tek u prozoru Google Drivea i poruci servera
  const izKoda = citaj('public/js/lobbyhost.js') + citaj('public/js/racunpanel.js');
  const fale = [...trazi].filter((id) => !idovi.has(id) && !izKoda.includes(`id="${id}"`));
  assert.deepEqual(fale, []);
});

test('id se u stranici ne ponavlja', () => {
  const svi = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(svi.filter((x, i) => svi.indexOf(x) !== i), []);
});

test('svaka stavka izbornika ima tipku koju igra sluša', () => {
  const kodovi = [...citaj('public/js/izbornik.js').matchAll(/kod: '(\w+)'/g)].map((m) => m[1]);
  assert.ok(kodovi.length > 12);
  const igra = citaj('public/js/game.js');
  // Y i Z idu po slovu (hrvatska tipkovnica), ostale po kodu
  const slusa = (k) => igra.includes(`'${k}'`) || (/^Key[YZ]$/.test(k) && igra.includes(`=== '${k.slice(3).toLowerCase()}'`));
  assert.deepEqual(kodovi.filter((k) => !slusa(k)), []);
});

test('slova i stilovi na koje se stranica poziva postoje', () => {
  const put = [...html.matchAll(/href="((?:css|fonts)\/[^"]+)"/g)].map((m) => 'public/' + m[1]);
  for (const m of citaj('public/css/slova.css').matchAll(/url\(\.\.\/([^)]+)\)/g)) put.push('public/' + m[1]);
  for (const p of put) assert.ok(fs.existsSync(new URL('../' + p, import.meta.url)), p);
});

test('slike na koje se poziva sučelje postoje i server ih zna poslužiti', () => {
  const izvori = [html, ...['js/izbornik.js', 'js/karta-raspored.js', 'js/instalacija.js', 'css/pocetna.css', 'manifest.webmanifest'].map((p) => citaj('public/' + p))].join('\n');
  const slike = new Set([...izvori.matchAll(/icons\/[\w-]+\.(\w+)/g)].map((m) => m[0]));
  for (const m of citaj('public/js/izbornik.js').matchAll(/ZNAK\('(\w+)'\)/g)) slike.add(`icons/${m[1]}.svg`);
  assert.ok(slike.size > 8);
  for (const p of slike) {
    assert.ok(fs.existsSync(new URL('../public/' + p, import.meta.url)), p);
    const vrsta = p.split('.').pop();
    for (const f of ['server.mjs', 'host.mjs']) assert.ok(citaj(f).includes(`'.${vrsta}':`), `${f}: ${vrsta}`);
    assert.match(citaj('cloudflare/src/worker-ugradeno.js'), new RegExp(`\\b${vrsta}: '`));
  }
});
