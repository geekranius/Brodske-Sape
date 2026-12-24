// Instalacija igre: svaki preglednik dobije svoj put i svoje upute.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PUTEVI, izAplikacije, nacin, uputeHtml } from '../public/js/instalacija.js';

const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const AND = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)';
const WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const POPIS = [
  ['iphone', `${IOS} Version/26.1 Mobile/15E148 Safari/604.1`],
  ['iphone-stari', `${IOS} Version/18.6 Mobile/15E148 Safari/604.1`],
  ['ios-drugi', `${IOS} CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`],
  ['ios-drugi', `${IOS} FxiOS/146.0 Mobile/15E148 Safari/605.1.15`],
  ['ios-aplikacija', `${IOS} Mobile/15E148 [FBAN/FBIOS;FBAV/540.0;FBDV/iPhone15,2]`],
  ['ios-aplikacija', `${IOS} Mobile/15E148 Instagram 400.0`],
  ['ipad', `${MAC} Version/26.0 Safari/605.1.15`, 'MacIntel', 5],
  ['mac', `${MAC} Version/26.0 Safari/605.1.15`, 'MacIntel', 0],
  ['chrome', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', 'MacIntel', 0],
  ['android', `${AND} Chrome/143.0.0.0 Mobile Safari/537.36`],
  ['samsung', `${AND} SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36`],
  ['android-firefox', 'Mozilla/5.0 (Android 16; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0'],
  ['android-aplikacija', 'Mozilla/5.0 (Linux; Android 15; SM-S921B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/540.0;]'],
  ['chrome', `${WIN} AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36`],
  ['edge', `${WIN} AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0`],
  ['firefox', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0'],
  ['bez', 'Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0'],
  ['bez', ''],
];

test('preglednik se prepozna i dobije svoj put', () => {
  for (const [put, ua, platforma = '', dodira = 0] of POPIS) assert.equal(nacin({ ua, platforma, dodira }), put, ua);
  assert.deepEqual(PUTEVI.filter((p) => !POPIS.some(([x]) => x === p)), [], 'svaki put ima primjer');
});

test('svaki put ima korake sa slikom i izlaz iz prozora', () => {
  for (const put of PUTEVI) {
    const h = uputeHtml(put, { izlaz: izAplikacije(put, 'https://primjer.hr/en/?a=1&b=2') });
    const koraka = h.split('<li>').length - 1;
    assert.ok(koraka >= 2 && koraka <= 3, put);
    assert.equal(h.split('class="insSlika').length - 1, koraka, put);
    assert.doesNotMatch(h, /undefined|null/, put);
  }
  assert.match(uputeHtml('android', { jednim: true }), /data-ins="odmah"/);
});

test('iz Facebooka i sličnih poveznica vodi u pravi preglednik', () => {
  assert.equal(izAplikacije('android-aplikacija', 'https://primjer.hr/en/?a=1#x'), 'intent://primjer.hr/en/?a=1#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end');
  assert.equal(izAplikacije('ios-aplikacija', 'https://primjer.hr/'), 'x-safari-https://primjer.hr/');
  assert.equal(izAplikacije('chrome', 'https://primjer.hr/'), '');
  assert.equal(izAplikacije('ios-aplikacija', 'http://192.168.1.5:3000/'), '');
});
