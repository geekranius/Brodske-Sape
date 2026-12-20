/**
 * Brodske šape — Google Apps Script (besplatno, radi s Google računa autora igre).
 *
 * Što radi:
 *  1. doPost: Cloudflare Worker ga zove da pošalje mail za potvrdu prijave (MailApp, s ovog Gmaila).
 *  2. osvjeziPopis: povuče popis potvrđenih igrača iz Workera u list "Igrači" ove tablice.
 *  3. posaljiObavijest: pošalje obavijest (naslov i tekst iz lista "Obavijest") svim igračima,
 *     s osobnim linkom za odjavu na dnu. Pazi na dnevni limit Gmaila i nastavlja sutra.
 *
 * Postavljanje (jednom): vidi cloudflare/README.md, korak 5.
 * Svojstva skripte (Project Settings → Script properties):
 *   KLJUC        isti niz kao Worker tajna APPS_SCRIPT_KLJUC
 *   WORKER_URL   npr. https://brodske-sape.geekranius.workers.dev
 *   ADMIN_KLJUC  isti niz kao Worker tajna ADMIN_KLJUC
 */

function svojstvo_(ime) {
  return PropertiesService.getScriptProperties().getProperty(ime) || '';
}

function odgovor_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Worker → slanje maila za potvrdu
function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return odgovor_({ ok: false, error: 'bad json' });
  }
  var kljuc = svojstvo_('KLJUC');
  if (!kljuc || body.kljuc !== kljuc) return odgovor_({ ok: false, error: 'kljuc' });
  if (body.radnja === 'mail') {
    if (!body.to || !body.subject) return odgovor_({ ok: false, error: 'podaci' });
    MailApp.sendEmail({
      to: String(body.to),
      subject: String(body.subject).slice(0, 200),
      htmlBody: String(body.html || ''),
      body: String(body.text || ''),
      name: 'Brodske šape',
    });
    return odgovor_({ ok: true });
  }
  return odgovor_({ ok: false, error: 'radnja' });
}

// Popis igrača → list "Igrači". Možeš postaviti okidač (Triggers) da se pokreće svaki dan.
function osvjeziPopis() {
  var r = UrlFetchApp.fetch(svojstvo_('WORKER_URL').replace(/\/$/, '') + '/api/admin/igraci.csv', {
    headers: { Authorization: 'Bearer ' + svojstvo_('ADMIN_KLJUC') },
    muteHttpExceptions: true,
  });
  if (r.getResponseCode() !== 200) throw new Error('Worker je vratio ' + r.getResponseCode() + ': ' + r.getContentText());
  var redovi = Utilities.parseCsv(r.getContentText('UTF-8'));
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Igrači') || ss.insertSheet('Igrači');
  sh.clearContents();
  if (redovi.length) sh.getRange(1, 1, redovi.length, redovi[0].length).setValues(redovi);
  sh.setFrozenRows(1);
}

// Obavijest svima: list "Obavijest", A1 = naslov, A2 = tekst (može HTML). {ime} i {pas} se zamijene.
function posaljiObavijest() {
  osvjeziPopis();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var ob = ss.getSheetByName('Obavijest');
  if (!ob) throw new Error('Napravi list "Obavijest": A1 naslov, A2 tekst.');
  var naslov = String(ob.getRange('A1').getValue());
  var tekst = String(ob.getRange('A2').getValue());
  if (!naslov || !tekst) throw new Error('Upiši naslov u A1 i tekst u A2.');
  var podaci = ss.getSheetByName('Igrači').getDataRange().getValues();
  var zag = podaci[0];
  var iEmail = zag.indexOf('email'), iIme = zag.indexOf('ime'), iPas = zag.indexOf('pas'), iOdjava = zag.indexOf('odjava_link');
  // List "Poslano" pamti kome je ova obavijest već otišla, pa se sutra nastavlja (dnevni limit Gmaila).
  var oznaka = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, naslov + tekst));
  var ps = ss.getSheetByName('Poslano') || ss.insertSheet('Poslano');
  if (String(ps.getRange('A1').getValue()) !== oznaka) {
    ps.clearContents();
    ps.getRange('A1').setValue(oznaka);
  }
  var poslano = ps.getLastRow() > 1 ? ps.getRange(2, 1, ps.getLastRow() - 1, 1).getValues().map(function (x) { return x[0]; }) : [];
  var n = 0;
  for (var r = 1; r < podaci.length; r++) {
    var email = podaci[r][iEmail];
    if (!email || poslano.indexOf(email) >= 0) continue;
    if (MailApp.getRemainingDailyQuota() < 1) break;
    var t = tekst.replace(/\{ime\}/g, podaci[r][iIme]).replace(/\{pas\}/g, podaci[r][iPas]);
    MailApp.sendEmail({
      to: email,
      subject: naslov,
      htmlBody: t + '<p style="color:#888;font-size:12px">Primaš ovo jer si prijavljen/a u zajednicu Brodskih šapa. <a href="' + podaci[r][iOdjava] + '">Odjava i brisanje podataka</a></p>',
      name: 'Brodske šape',
    });
    poslano.push(email);
    ps.appendRow([email]);
    n++;
  }
  var ostalo = podaci.length - 1 - poslano.length;
  SpreadsheetApp.getActiveSpreadsheet().toast('Poslano ' + n + ' mailova.' + (ostalo > 0 ? ' Ostalo ' + ostalo + ' (dnevni limit), pokreni ponovno sutra.' : ' Gotovo.'));
}
