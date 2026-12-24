// Prozori se često crtaju iznova (poruka o grešci, odgovor servera…). Ono što je igrač dotad upisao mora ostati.

const kljuc = (p) => (p.type === 'radio' ? `${p.name}=${p.value}` : p.id || p.name);
const promijenjeno = (p) => {
  if (p.type === 'checkbox' || p.type === 'radio') return p.checked !== p.defaultChecked;
  if (p.tagName === 'SELECT') return p.selectedIndex !== Math.max(0, [...p.options].findIndex((o) => o.defaultSelected));
  return p.value !== p.defaultValue;
};

/** Ima li u okviru nečega što još nije spremljeno. */
export const imaUpisano = (okvir) => [...okvir.querySelectorAll('input,textarea,select')].some((p) => p.type !== 'file' && p.type !== 'hidden' && promijenjeno(p));

/**
 * Pozovi prije crtanja, a vraćenu funkciju nakon njega. Vraća samo polja koja je igrač promijenio.
 * Prekidač koji odmah nešto uključuje na serveru ima `data-ziv`: on pokazuje stvarno stanje.
 */
export function zapamtiUpisano(okvir) {
  const polja = new Map();
  let fokus = null;
  for (const p of okvir.querySelectorAll('input,textarea,select')) {
    if (p.type === 'file' || p.dataset.ziv != null || !kljuc(p)) continue;
    if (promijenjeno(p)) polja.set(kljuc(p), p.type === 'checkbox' || p.type === 'radio' ? p.checked : p.value);
    if (p === document.activeElement) fokus = kljuc(p);
  }
  return (novi = okvir) => {
    for (const p of novi.querySelectorAll('input,textarea,select')) {
      const k = kljuc(p);
      if (p.type === 'file' || !k) continue;
      if (polja.has(k)) {
        const v = polja.get(k);
        if (typeof v === 'boolean') p.checked = v;
        else if (p.tagName !== 'SELECT' || [...p.options].some((o) => o.value === v)) p.value = v;
      }
      if (k === fokus) p.focus();
    }
  };
}

/** Gumb koji nešto briše traži drugi dodir. Prvi samo promijeni natpis. */
export function traziPotvrdu(gumb, natpis, radnja) {
  gumb.addEventListener('click', () => {
    if (gumb.dataset.sigurno) return radnja();
    gumb.dataset.sigurno = '1';
    gumb.textContent = natpis;
  });
}
