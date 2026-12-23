// Lobby: skriveni ulaz za developerski lik (gumb 🛠️ dolje u kartici → šifra).
import { devAktivan, devIskljuci, devNacin, devOtkljucaj, devPostaviNacin } from './developer.js';

const NACINI = [
  { id: 'max', ime: '⭐ Sve na maksimumu', opis: 'Sve regije, questovi, oprema i vještine. Ne sprema se na račun.' },
  { id: 'moj', ime: '🐾 Moj pravi pas', opis: 'Pas s kojim prolaziš igru, sa svojim napretkom. Sprema se kao i inače.' },
];

export function postaviDevPanel() {
  const foot = document.querySelector('#lobby .lobbyFoot');
  if (!foot) return;
  const box = document.createElement('div');
  box.id = 'devBox';
  foot.appendChild(box);

  const crtaj = (poruka = '') => {
    document.body.classList.toggle('devLik', devAktivan());
    if (devAktivan()) {
      const n = devNacin();
      box.innerHTML = `<div class="devOn">🛠️ <b>Developerski lik je uključen.</b> S kojim napretkom ulaziš u igru?
        <div class="devNacini" role="group" aria-label="Napredak developerskog lika">${NACINI.map((x) => `<button type="button" data-nacin="${x.id}" aria-pressed="${x.id === n}"><b>${x.ime}</b><small>${x.opis}</small></button>`).join('')}</div>
        Prijava grešaka možeš poslati koliko želiš.
        <button type="button" class="linkBtn" id="devOff">Isključi developerski lik</button></div>`;
      box.querySelectorAll('[data-nacin]').forEach((b) => {
        b.onclick = () => {
          devPostaviNacin(b.dataset.nacin);
          crtaj();
          box.querySelector(`[data-nacin="${b.dataset.nacin}"]`)?.focus();
        };
      });
      box.querySelector('#devOff').onclick = () => {
        devIskljuci();
        crtaj();
      };
      return;
    }
    box.innerHTML = `<button type="button" class="devKey" id="devKey" title="Developer" aria-label="Developer">🛠️</button>
      <form class="devForm hidden" id="devForm" autocomplete="off">
        <input type="password" id="devSifra" maxlength="64" placeholder="šifra za developera" autocomplete="off" />
        <button type="submit" class="ghostBtn">Otključaj</button>
        <span class="devMsg">${poruka}</span>
      </form>`;
    const form = box.querySelector('#devForm');
    const input = box.querySelector('#devSifra');
    if (poruka) form.classList.remove('hidden');
    box.querySelector('#devKey').onclick = () => {
      form.classList.toggle('hidden');
      if (!form.classList.contains('hidden')) input.focus();
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      const sifra = input.value;
      input.value = '';
      if (!sifra.trim()) return;
      // provjera traje djelić sekunde: neka se prvo vidi da radi
      form.querySelector('.devMsg').textContent = 'Provjeravam…';
      setTimeout(() => crtaj(devOtkljucaj(sifra) ? '' : 'Kriva šifra.'), 30);
    };
  };
  crtaj();
}
