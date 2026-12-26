// Filter psovki i linkova: chat, imena igrača i pasa, na strani domaćina i primatelja.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { zabranjeno, imeUredu, ocistiImena, ZABRANA_IME } from '../public/js/filter.js';
import { GameHost } from '../public/js/hostcore.js';
import { cistiMojPas, ZADANI_IZGLED } from '../public/js/mojpas.js';
import { Net } from '../public/js/net.js';
import { nizovi } from '../prijevod/alat.mjs';

test('psovke i uvrede, i kad su prerušene', () => {
  for (const t of ['jebote', 'Jebi se', 'j3b3m ti sve', 'k u r a c', 'k.u.r.a.c', 'kuuuurac', 'KURAC!!!', 'pička!', 'p1čka', 'odi u pičku materinu', 'j*bem te', 'k***c', 'f**k you', 'FUCKKK', 'fuсk', 'курва', 'јеби се', 'ｆｕｃｋ', '𝐤𝐮𝐫𝐚𝐜', 'ku\u200brac', 'kretenu jedan', 'glupačo', 'debilu', 'ubij se', 'kučko', 'idiujebenupicku', 'sh!t', 'a$$hole', 'pas ti mater', 'popuši mi', 'šupčino', 'retardiran si', 'zajebavaš me', 'kurrva']) assert.equal(zabranjeno(t), 'psovka', t);
});

test('linkovi i mail adrese, i kad su rastavljeni', () => {
  for (const t of ['https://x.com/a', 'http ://a', 'www.zlo.hr', 'bit.ly/abc', 'discord.gg/xyz', 't.me/abc', 'evil. com', 'evil dot com', 'evil(dot)com', 'evil[.]ru', 'evil točka com', 'igra.xyz', '1.2.3.4:80', 'pero@gmail.com', 'evil。com', 'klix.ba']) assert.equal(zabranjeno(t), 'link', t);
});

test('obične poruke i imena prolaze', () => {
  for (const t of ['Bok svima!', 'super.kako ti je?', 'bok.to je to', 'Imam 100000 kostiju', 'kucka na vrata', 'fućkati', 'načisto', 'pickup', 'cocker spaniel', 'Shih tzu', 'To je sramota', 'moj pas ima mater', 'verzija 1.87.0', 'jeli smo hljeba', 'hljebac', 'trgovina', 'dugovno', 'prijeboj', 'ždrijebac', 'u Gospićku', 'kuja i štene', 'naziv', '2.5 km', 'brzo/sporo', 'što nude?', 'W A S D', '3 jabuke i 5 bundeva', 'glupo mi je ovo', 'da li je.bi li']) assert.equal(zabranjeno(t), '', t);
  for (const n of ['Vedran', 'Roxy', 'Balto', 'Vex', 'Đuro', 'Marko 2015', 'Pero.K', 'Maks007', 'Cigo', 'Pedersen', 'Shih Tzu', 'Boris Rac', 'Igrač 123']) assert.ok(imeUredu(n), n);
  for (const n of ['VelikiKurac', 'Ku rac', 'xXjebacXx', 'S3x', 'pi_zda', 'www.a.hr']) assert.ok(!imeUredu(n), n);
});

test('nijedan tekst igre ne zapinje na psovci', () => {
  const dir = new URL('../public/js/', import.meta.url);
  const lose = new Set();
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.js') || /^(filter|javno)\.js$/.test(f)) continue;
    for (const n of nizovi(fs.readFileSync(new URL(f, dir), 'utf8'))) for (const t of n.dijelovi) if (/ /.test(t) && !/[<>{}=]/.test(t) && zabranjeno(t) === 'psovka') lose.add(`${f}: ${t}`);
  }
  assert.deepEqual([...lose], []);
});

function server(t, opts = {}) {
  const h = new GameHost({ store: {}, ...opts });
  h.staniOtkucaj();
  t.after(() => h.stop());
  return async (join) => {
    const v = { box: [] };
    v.c = h.connect({ send: (m) => v.box.push(JSON.parse(JSON.stringify(m))), close() {} }, {});
    v.salji = (m) => h.receive(v.c, m);
    v.zadnja = (tip) => v.box.findLast((m) => m.t === tip);
    v.salji({ t: 'join', ...join });
    await new Promise((r) => setTimeout(r, 0));
    return v;
  };
}

test('server ne prosljeđuje psovke i linkove, a pošiljatelju javi zašto', async (t) => {
  const veza = server(t);
  const a = await veza({ name: 'Ana', dogId: 'roxy' });
  const b = await veza({ name: 'Bruno', dogId: 'moj', moj: { ...ZADANI_IZGLED, ime: 'Kurac' } });
  a.salji({ t: 'chat', text: 'jebi se' });
  assert.match(a.zadnja('sys').text, /psovki/);
  a.salji({ t: 'chat', text: 'dođi na evil.com' });
  assert.match(a.zadnja('sys').text, /Linkovi/);
  assert.equal(b.zadnja('chat'), undefined);
  a.salji({ t: 'chat', text: 'Bok!' });
  assert.equal(b.zadnja('chat').text, 'Bok!');
  assert.equal(b.zadnja('joined').you.moj.ime, ZADANI_IZGLED.ime);
  assert.equal((await veza({ name: 'Pizda', dogId: 'koda' })).zadnja('join_error').reason, ZABRANA_IME);
});

test('račun s ružnim imenom uđe, ali ostali ga vide kao „Igrač”', async (t) => {
  const veza = server(t, { verifyTicket: async (u) => ({ racun: u, ime: u }) });
  const a = await veza({ dogId: 'roxy', ulaznica: 'Kurac99' });
  assert.match(a.zadnja('joined').you.name, /^Igrač \d+$/);
});

test('igra provjerava i ono što stigne s tuđeg servera', () => {
  const net = new Net();
  const stiglo = [];
  for (const k of ['chat', 'sys', 'peer_join', 'obj']) net.on(k, (m) => stiglo.push(m));
  const link = { send() {}, close() {} };
  net.attach(link, 'ws');
  link.onmessage({ t: 'chat', name: 'Zli', text: 'www.zlo.com' });
  link.onmessage({ t: 'sys', text: 'Kurac dolazi u igru' });
  assert.equal(stiglo.length, 0);
  link.onmessage({ t: 'chat', name: 'Kurac', text: 'bok' });
  link.onmessage({ t: 'peer_join', player: { name: 'Pizda', moj: { ime: 'Govno', pasmina: 'haski' } } });
  link.onmessage({ t: 'obj', s: { n: 'Kurva', k: 3 } });
  assert.equal(stiglo[0].name, 'Igrač');
  assert.deepEqual(stiglo[1].player, { name: 'Igrač', moj: { ime: 'Pas', pasmina: 'haski' } });
  assert.deepEqual(stiglo[2].s, { n: 'Igrač', k: 3 });
});

test('opis „Mog psa” ne prima ružno ime ni pasminu', () => {
  const p = cistiMojPas({ ime: 'Pička', pasmina: 'www.zlo.com' });
  assert.equal(p.ime, ZADANI_IZGLED.ime);
  assert.equal(p.pasmina, ZADANI_IZGLED.pasmina);
  assert.deepEqual(ocistiImena({ n: 5, name: 'Rex' }), { n: 5, name: 'Rex' });
});
