// Izbor jezika igre: hrvatska je na /, engleska na /en/. Koju otvoriti pri ulasku odlučuje skripta na
// vrhu index.html, a ovdje je izbor igrača. Jezik mailova server čita iz kolačića bs_jezik.
import { JEZIK } from './jezik.js';
import { dozvoliOdlazak } from './osvjezi.js';

export const JEZICI = [['hr', 'Hrvatski'], ['en', 'English']];

/** Zapamti izbor i otvori istu stranicu na tom jeziku. */
export function promijeniJezik(jezik) {
  if (jezik === JEZIK) return;
  try {
    localStorage.setItem('bs_jezik', jezik);
  } catch {
    /* privatni način: vrijedi samo za ovo otvaranje */
  }
  const { search, hash } = location;
  dozvoliOdlazak();
  location.href = (jezik === 'en' ? '/en/' : '/') + (search ? `${search}&` : '?') + `jezik=${jezik}` + hash;
}

/** Dva gumba, za početni ekran i postavke. */
export const izborHtml = () =>
  `<div class="seg izborJezika" role="group" aria-label="Jezik / Language">${JEZICI.map(([k, ime]) => `<button type="button" lang="${k}" class="${k === JEZIK ? 'on' : ''}" aria-pressed="${k === JEZIK}" data-jezik="${k}">${ime}</button>`).join('')}</div>`;

document.addEventListener('click', (e) => {
  const jezik = e.target.closest?.('[data-jezik]')?.dataset.jezik;
  if (jezik) promijeniJezik(jezik);
});
