// Osvježavanje stranice usred igre izbaci igrača na početni ekran. F5 i Ctrl+R igra uhvati i prvo pita.
// Gumb preglednika, zatvaranje kartice i natrag zna zaustaviti samo preglednik, i to svojim upitom
// (beforeunload). Povlačenje prsta prema dolje na mobitelu isključuje css (overscroll-behavior).

/** Je li to tipka kojom preglednik osvježava stranicu? */
export function jeOsvjezi(e) {
  if (e.key === 'F5' || e.code === 'F5' || e.key === 'BrowserRefresh') return true;
  return !!(e.ctrlKey || e.metaKey) && !e.altKey && String(e.key).toLowerCase() === 'r';
}

let dozvoljenoDo = 0;
/** Igra sama otvara stranicu (jezik, račun, potvrđeno osvježavanje): preglednik ne treba pitati još jednom. */
export function dozvoliOdlazak() {
  dozvoljenoDo = Date.now() + 5000;
}
export const odlazakDozvoljen = () => Date.now() < dozvoljenoDo;

/** u: { uIgri(), imaGoste(), pokazi(imaGoste), sakrij(), otvoreno() } */
export function cuvajOdOsvjezavanja(u, prozor = window) {
  // capture: prije tipki igre, razgovora i chata
  prozor.addEventListener('keydown', (e) => {
    if (!u.uIgri()) return;
    if (jeOsvjezi(e)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat && !u.otvoreno()) u.pokazi(u.imaGoste());
    } else if (u.otvoreno()) {
      // Enter, razmak i Tab rade na gumbima upita, a igra iza njega miruje
      e.stopImmediatePropagation();
      if (e.key === 'Escape') u.sakrij();
    }
  }, true);
  prozor.addEventListener('beforeunload', (e) => {
    if (odlazakDozvoljen() || !(u.uIgri() || u.imaGoste())) return;
    e.preventDefault();
    e.returnValue = '';
  });
}
