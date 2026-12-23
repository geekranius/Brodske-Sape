// Verzije igre: u sobi mogu biti psi s različitim verzijama (kartica otvorena od prije objave), a
// kartica može stajati otvorena danima. Igra tada radi, ali novosti ne rade svima, pa to jasno reci.
const brojevi = (v) => (/^\d+\.\d+\.\d+$/.test(v || '') ? v.split('.').map(Number) : null);

/** < 0 ako je a starija od b, 0 ako su iste ili se ne zna, > 0 ako je a novija. */
export function usporedi(a, b) {
  const x = brojevi(a);
  const y = brojevi(b);
  if (!x || !y) return 0;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

export const PORUKE = {
  // gostu, od domaćina: stare verzije igre ne šalju svoju verziju
  gostStari: 'Imaš stariju verziju igre od domaćina, pa ti neke novosti neće raditi. Osvježi stranicu i ponovno uđi u svijet.',
  domacinStari: 'Domaćin ima stariju verziju igre, pa neka događanja i zajednički zadaci neće raditi. Neka domaćin osvježi stranicu i ponovno otvori svijet.',
  izasla: 'Izašla je nova verzija igre. Kad ti odgovara, osvježi stranicu. Napredak ostaje spremljen.',
};

/** Što domaćin javlja gostu pri ulasku ('' = ništa). */
export const zaGosta = (domacin, gost) => (brojevi(domacin) && (!gost || usporedi(gost, domacin) < 0) ? PORUKE.gostStari : '');

const RAZMAK = 30 * 60 * 1000;
/** Dok je kartica otvorena, povremeno pogledaj je li izašla nova verzija. javi() se zove jednom po verziji. */
export function pratiVerziju({ moja, dohvati, javi, doc = document, sada = () => Date.now() }) {
  let zadnje = sada();
  let javljeno = moja;
  const pogledaj = async () => {
    if (doc.visibilityState === 'hidden' || sada() - zadnje < RAZMAK) return;
    zadnje = sada();
    const nova = await dohvati().catch(() => '');
    if (usporedi(nova, javljeno) <= 0) return;
    javljeno = nova;
    javi(nova);
  };
  doc.addEventListener('visibilitychange', pogledaj);
  const sat = setInterval(pogledaj, RAZMAK);
  sat.unref?.(); // u testovima ne drži proces živim
  return pogledaj;
}
