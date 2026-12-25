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
    if (t && t !== window && t.tagName === 'SCRIPT') {
      // tuđa skripta (brojač posjeta koji zaustavi blokator oglasa) nije dio igre
      if (String(t.src || '').indexOf(location.origin + '/') === 0) zabiljezi('Skripta se nije učitala: ' + String(t.src || '').split('/').pop().split('?')[0]);
    } else if (e.message) zabiljezi(e.message + (e.filename ? ' (' + e.filename.split('/').pop() + ':' + e.lineno + ')' : ''), e.error, e.filename);
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    zabiljezi((e.reason && e.reason.message) || e.reason, e.reason);
  });
  // Stil koji se nije učitao (kratki prekid mreže, objava u tijeku) traži se ponovno. Bez njega dijelovi
  // sučelja padnu gore lijevo i ne mogu se dodirnuti. Provjerava se kad je stranica gotova.
  function ponoviStil(l, put) {
    var n = l.cloneNode();
    n.href = l.href.split('?')[0] + '?ponovo=' + put;
    n.__ponovo = true;
    n.onload = function () { l.remove(); };
    n.onerror = function () {
      n.remove();
      if (put < 6) setTimeout(function () { ponoviStil(l, put + 1); }, 1500 * put);
    };
    l.parentNode.insertBefore(n, l.nextSibling);
  }
  // neuspjeli stil je ovisno o pregledniku i grešci null, prazan ili nečitljiv
  function prazan(l) {
    try {
      return !l.sheet || !l.sheet.cssRules.length;
    } catch (e) {
      return true; // prekinuta veza: pravila se ne daju pročitati, a svi su stilovi naši
    }
  }
  function provjeriStilove() {
    [].slice.call(document.querySelectorAll('link[rel="stylesheet"]')).forEach(function (l) {
      if (l.__ponovo || !prazan(l)) return;
      l.__ponovo = true;
      ponoviStil(l, 1);
    });
  }
  if (location.protocol !== 'file:') {
    // „load” prozora dolazi tek kad je svaki stil učitan ili je propao
    if (document.readyState === 'complete') provjeriStilove();
    else window.addEventListener('load', provjeriStilove);
  }
  // Zahvala pokrovitelju ispod „Njuškam po Brodu…”. Službena adresa kaže što se prikazuje; bez odgovora nema ničega.
  if (window.fetch && location.protocol !== 'file:') {
    window.__bsZahvale = fetch('/api/zahvale').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var popis = (j && j.zahvale) || [];
      var l = ucitava();
      var z = popis[new Date().getDate() % (popis.length || 1)]; // svaki dan druga, svima ista
      if (z && l) {
        var d = document.createElement('div');
        d.className = 'zahvala';
        d.appendChild(document.createElement('small')).textContent = 'Sponzorirano';
        d.appendChild(document.createElement('span')).textContent = 'Hvala: ' + z.ime;
        l.appendChild(d);
        window.__bsZahvalaUcitavanje = z.id;
      }
      return popis;
    }).catch(function () { return []; });
  }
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
    var dev;
    try {
      dev = localStorage.getItem('bs_dev') || undefined; // developer nema ograničenje broja prijava
    } catch (e) {
      /* privatni način rada */
    }
    var tijelo = JSON.stringify({
      dev: dev,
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
