// Nove stvari moraju raditi zajedno: događanja i noć, skok kartom i grebanje, istrošene šapice i savjet,
// uputa na mobitelu, energija iz hrane.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { js } = await sviSvjetovi();
const { Gradnja } = await js('gradnja.js');
const { Dogadanja } = await js('dogadanja.js');
const { HudSettings } = await js('hud.js');
const { HRANA, energijaPoslastice } = await js('energija.js');
const { TREATS } = await js('content.js');
const { novoStanje } = await js('gradnja-logika.js');

test('svaka poslastica u torbi i trgovini kaže koliko energije vraća', () => {
  for (const id of Object.keys(TREATS)) assert.match(energijaPoslastice(id), /energij/, id);
  assert.match(energijaPoslastice('kolacic'), new RegExp(`\\+${HRANA['t:kolacic'] * 100} %`));
  assert.equal(energijaPoslastice('nema'), '');
});

test('sažeti „Tvoj put”: uz quest iz drugog kraja vidi se i uputa za kraj u kojem je pas', () => {
  const hud = { s: { tracker: 'compact' }, flashUntil: 0 };
  const popis = (l) => HudSettings.prototype.trackerItems.call(hud, l).items.map((i) => i.title);
  const divljina = { title: 'Divljina' };
  assert.deepEqual(popis([divljina, { title: 'Priča', selected: true, far: 'Brod' }]), ['Divljina', 'Priča']);
  assert.deepEqual(popis([divljina, { title: 'Priča', selected: true, dist: 9 }]), ['Priča']);
});

test('savjet: tko ima jače šapice, a one od pruća su se raspale, ne počinje ispočetka', () => {
  const savjet = (ima) => {
    const st = { ...novoStanje(), imaSapice: ima };
    return Gradnja.prototype.savjetTekst.call({ st, imaDio: () => false, level: 9 });
  };
  assert.match(savjet({ bose: true }), /šapice od pruća/);
  assert.match(savjet({ bose: true, kremen: true }), /parcelu/);
});

test('grebanje prestane kad skok kartom odvede psa daleko', () => {
  const lazni = (x, putuje = false) => {
    const o = { grebe: { s: { x: 0, z: 0 } }, g: { keys: new Set(), region: 'divljina', pos: { x, z: 0 }, traveling: putuje }, prekiniGrebanje() { this.prekid = true; } };
    try { Gradnja.prototype.updateGrebanje.call(o, 0.01); } catch { /* ostatak traži pravi svijet */ }
    return !!o.prekid;
  };
  assert.equal(lazni(1), false);
  assert.equal(lazni(60), true);
  assert.equal(lazni(1, true), true);
});

test('dok pas pomaže na događanju, sjene se okrenu; plijen koji već nose ostaje njima', () => {
  const o = { g: { dogadanja: { pomaze: true }, ui: { toast() {} } }, sjene: new Map([[1, { stanje: 'ide' }], [2, { stanje: 'ide', nosi: { res: {} } }]]), noc: { aktivna: true } };
  assert.equal(Gradnja.prototype.mirNaParceli.call(o), true);
  assert.deepEqual([...o.sjene.values()].map((s) => s.stanje), ['bjezi', 'ide']);
  o.g.dogadanja.pomaze = false;
  assert.equal(Gradnja.prototype.mirNaParceli.call(o), false);
});

test('pas pomaže samo na igralištu i samo dok događanje nije gotovo', () => {
  const pomaze = (e, tu, radi = false) => Object.getOwnPropertyDescriptor(Dogadanja.prototype, 'pomaze').get.call({ e, radi, naIgralistu: () => tu });
  assert.equal(pomaze(null, true), false);
  assert.equal(pomaze({ faza: 'najava' }, true), true);
  assert.equal(pomaze({ faza: 'traje' }, false), false);
  assert.equal(pomaze({ faza: 'kraj' }, true, true), false);
});

test('daleka gradilišta se ne crtaju, a proširena zemlja čopora nema svoju parcelu', () => {
  const p = { x: 100, z: 50 };
  const parcele = new Map([7, 127].map((id) => [id, { id, grupa: { visible: false } }]));
  const g = Object.assign(Object.create(Gradnja.prototype), { g: { pos: { x: p.x, z: p.z } }, parcele });
  g.copor = { zemlja: () => ({ x: p.x + 5000, z: p.z }) };
  g.vidljivaGradilista();
  assert.deepEqual([...parcele.values()].map((x) => x.grupa.visible), [true, false]);
});

test('gradnja čopora: dvoje gradi isto polje, a tko je odbijen i dalje vidi tuđi dio', async () => {
  const { CoporGradnja } = await js('copor-gradnja.js');
  const res = {};
  const G = new CoporGradnja({ st: { res }, spremi() {}, g: { copori: { ja: { n: 2 }, salji() {} } } });
  const m = { id: 3, plot: 3, cop: 'c', k: null, dij: [], z: { tlo: '', baze: {}, voda: [] } };
  G.mjesta.set(3, m);
  G.u = 3;
  G.gradi({ id: 'zid', c: 85, l: 0, r: 0, m: 'drvo' }, { daska: 2 });
  const [b] = [...G.ceka.keys()];
  G.poruka({ a: 'dio', g: 3, d: [['zid', 85, 0, 0, 'drvo', 0, 7, 1, 0]] });
  G.odustani(b); // domaćin: zauzeto
  assert.deepEqual(m.dij.map((d) => [d.q, d.tko]), [[7, 1]]);
  assert.deepEqual(res, { daska: 2 });
  // potvrda se izgubila s vezom, a dio je kod domaćina: ne vraćaj materijal
  G.gradi({ id: 'pod', c: 90, l: 0, r: 0, m: 'drvo' }, { daska: 2 });
  G.gr.parcele = new Map();
  G.naGradiliste({ plot: 3, cop: 'c', k: [], d: { 3: [['pod', 90, 0, 0, 'drvo', 0, 8, 2, 0]] } });
  assert.equal(G.ceka.size, 0);
  assert.equal(G.mjesta.get(3).dij.length, 1);
});
