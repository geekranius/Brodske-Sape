// Botovi u utrkama: igrač koji kasni i griješi na srednjoj težini mora moći pretjecati i završiti u sredini,
// dobar igrač pobijediti, a na lakom i početnik biti blizu vrha. Teško ostaje teško.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const js = (f) => import(join(dirname(fileURLToPath(import.meta.url)), '../public/js', f));
const { Utrka, ulazBota, gumica, BOTOVI } = await js('utrke-pravila.js');
const { sportStatsi, statsiBota, rng } = await js('sport-logika.js');
const { voziloBota } = await js('vozila-podaci.js');
const PAS = sportStatsi(); // pas s početka igre
// kasni: sekundi do reakcije, greska: prosječno sekundi između dva pogrešna zavoja
const IGRAC = { pocetnik: { kasni: 0.25, greska: 7, vjestina: 0.2 }, prosjek: { kasni: 0.18, greska: 14, vjestina: 0.3 }, dobar: { kasni: 0.1, greska: 40, vjestina: 0.7 } };

function utrka(vrsta, tezina, seme, { kasni, greska, vjestina }) {
  const r = rng(seme * 7);
  const u = new Utrka(vrsta, [{ id: 'ja', moj: true, s: PAS }, ...Array.from({ length: 7 }, (_, i) => ({ id: `b${i}`, bot: true, moj: true, s: statsiBota(tezina, r, PAS.brzina), vozilo: voziloBota(vrsta, seme, i) }))], { seme, tezina });
  const [ja, ...botovi] = u.vozaci;
  const um = { r, linija: 0.3, vjestina };
  const red = [];
  const ispred = new Set();
  let doGreske = 6 + r() * greska;
  let grijesi = 0;
  let kamo = 1;
  let pretekao = 0;
  for (let n = 0; n < 60 * 260 && !ja.cilj; n++) {
    red.push(ulazBota(ja.b, um, u.S, botovi.map((v) => v.b), u.zamke, 1 / 60));
    let ulaz = red.length > kasni * 60 ? red.shift() : red[0];
    if ((doGreske -= 1 / 60) < 0) {
      doGreske = greska * (0.6 + r() * 0.8);
      grijesi = 0.9;
      kamo = r() < 0.5 ? -1 : 1;
    }
    if ((grijesi -= 1 / 60) > 0) ulaz = { ...ulaz, volan: kamo, skok: false };
    u.korak(1 / 60, new Map([['ja', ulaz]]));
    for (const v of botovi) {
      if (v.b.put > ja.b.put + 1) ispred.add(v.id);
      else if (v.b.put < ja.b.put - 1 && ispred.delete(v.id)) pretekao++;
    }
  }
  return { mjesto: u.poredak().indexOf(ja) + 1, pretekao };
}
const prosjek = (vrsta, tezina, tko, utrka_ = [1, 2, 3].map((s) => utrka(vrsta, tezina, s, IGRAC[tko]))) => ({ mjesto: utrka_.reduce((a, x) => a + x.mjesto, 0) / 3, pretekao: utrka_.reduce((a, x) => a + x.pretekao, 0) / 3 });

for (const vrsta of ['auto', 'motor', 'bicikl', 'buggy']) test(`${vrsta}: na srednjem se botovi mogu prestići, lako je lako, a teško teško`, () => {
  const s = prosjek(vrsta, 1, 'prosjek');
  assert.ok(s.mjesto <= 5 && s.mjesto >= 2, `prosječan igrač na srednjem: ${s.mjesto}. mjesto`);
  assert.ok(s.pretekao >= 4, `prosječan igrač pretekne samo ${s.pretekao} puta`);
  const d = prosjek(vrsta, 1, 'dobar');
  assert.ok(d.mjesto <= 2.4, `dobar igrač na srednjem: ${d.mjesto}. mjesto`);
  const p = prosjek(vrsta, 0, 'pocetnik');
  assert.ok(p.mjesto <= 5.7, `početnik na lakom: ${p.mjesto}. mjesto`);
  const t = prosjek(vrsta, 2, 'dobar');
  assert.ok(t.mjesto > d.mjesto + 1, `teško: ${t.mjesto}. mjesto, srednje ${d.mjesto}.`);
});

test('bot koji pobjegne pričeka igrača, a najbrži drži prednost', () => {
  for (const B of BOTOVI) {
    assert.ok(gumica(B, 400) === -B.ceka && gumica(B, -2000) === B.stize);
    assert.ok(gumica(B, 60, -1) < gumica(B, 60, 1));
    assert.ok(B.stize <= 0.02, 'bot koji zaostaje ne smije vidljivo ubrzati');
  }
});

test('kad vodeći igrač izađe, botovi više ne čekaju njegovo vozilo', () => {
  const voze = (izade) => {
    const u = new Utrka('auto', [{ id: 'ja', moj: true, s: PAS }, { id: 'drugi', s: PAS }, { id: 'b', bot: true, moj: true, s: statsiBota(0, rng(3), PAS.brzina) }], { seme: 4, tezina: 0, t: -0.01 });
    const [ja, drugi, bot] = u.vozaci;
    drugi.otisao = izade;
    for (let n = 0; n < 60 * 40; n++) {
      ja.b.put = bot.b.put + 20; // igrač koji je ostao vozi malo ispred bota
      drugi.b.put = izade ? 2000 : 5;
      u.korak(1 / 60, new Map());
    }
    return bot.b.put;
  };
  const mirno = voze(false);
  const izasao = voze(true);
  assert.ok(Math.abs(izasao - mirno) < 15, `bot je prešao ${Math.round(izasao)} m, a treba oko ${Math.round(mirno)} m`);
});
