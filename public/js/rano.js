// Prije same igre (obična skripta, radi i u starom pregledniku): pamti greške učitavanja
// i na ekranu „Njuškam po Brodu…” ponudi prijavu ako se igra ne pokrene.
(function () {
  var rane = (window.__bsRane = []);
  var pokazano = false;
  var ucitava = function () {
    var l = document.getElementById('loading');
    return l && !l.classList.contains('gone') ? l : null;
  };

  function zabiljezi(poruka, err, izvor) {
    if (window.__bsLog) return; // greske.js je preuzeo
    rane.push({ poruka: String(poruka || 'greška'), err: err, izvor: izvor || '' });
    ponudi('Igra se nije učitala. Osvježi stranicu ili prijavi grešku.');
  }
  window.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window && t.tagName === 'SCRIPT') zabiljezi('Skripta se nije učitala: ' + String(t.src || '').split('/').pop().split('?')[0]);
    else if (e.message) zabiljezi(e.message + (e.filename ? ' (' + e.filename.split('/').pop() + ':' + e.lineno + ')' : ''), e.error, e.filename);
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    zabiljezi((e.reason && e.reason.message) || e.reason, e.reason);
  });
  setTimeout(function () {
    if (ucitava()) ponudi('Učitavanje traje neobično dugo.');
  }, 45000);

  function ponudi(tekst) {
    var l = ucitava();
    if (!l || pokazano || location.protocol === 'file:') return;
    pokazano = true;
    var d = document.createElement('div');
    d.className = 'ranoBox';
    var p = document.createElement('p');
    p.textContent = tekst;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'prijaviGresku';
    b.textContent = '🐞 Prijavi grešku';
    b.onclick = function () {
      b.disabled = true;
      p.textContent = 'Šaljem…';
      posalji(function (ok, broj) {
        b.disabled = false;
        if (ok) b.remove();
        p.textContent = ok ? 'Hvala! ' + (broj ? 'Prijava #' + broj + ' je na GitHubu.' : 'Prijava je spremljena.') : 'Slanje nije uspjelo. Provjeri internet pa pokušaj ponovno.';
      });
    };
    d.appendChild(p);
    d.appendChild(b);
    var n = document.createElement('small');
    n.textContent = 'Prijava je javna. Šalje se samo opis greške i vrsta preglednika.';
    d.appendChild(n);
    l.appendChild(d);
  }

  function posalji(gotovo) {
    var log = window.__bsLog || [];
    var g = rane[0] || log[log.length - 1] || { poruka: 'Igra se predugo učitava' };
    var tijelo = JSON.stringify({
      vrsta: 'bug',
      greska: { vrsta: 'js', mjesto: 'učitavanje', poruka: g.poruka, stog: g.stog || (g.err && g.err.stack) || '' },
      kontekst: { stanje: 'učitavanje igre', uredaj: navigator.userAgent + ' · ekran ' + screen.width + '×' + screen.height },
    });
    var slanje = function (adresa) {
      return fetch(adresa + '/api/prijedlozi', { method: 'POST', headers: { 'content-type': 'application/json' }, body: tijelo }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      });
    };
    // na Cloudflareu ista adresa, a na svom (Node) serveru prijave prima adresa autora
    slanje('').catch(function () {
      return slanje('https://brodske-sape.paw-to-paw.com');
    }).then(function (j) {
      gotovo(true, j.broj);
    }, function () {
      gotovo(false);
    });
  }
})();
