// Lobby: skriveni ulaz za developerski lik (gumb 🛠️ dolje u kartici → šifra).
import { devAktivan, devOtkljucaj, devIskljuci } from './developer.js';

export function postaviDevPanel() {
  const foot = document.querySelector('#lobby .lobbyFoot');
  if (!foot) return;
  const box = document.createElement('div');
  box.id = 'devBox';
  foot.appendChild(box);

  const crtaj = (poruka = '') => {
    document.body.classList.toggle('devLik', devAktivan());
    if (devAktivan()) {
      box.innerHTML = `<div class="devOn">🛠️ <b>Developerski lik je uključen.</b> Svaki pas s kojim uđeš ima sve na maksimumu: sve regije, questove, opremu i stablo vještina. Taj napredak se ne sprema na račun.
        <button type="button" class="linkBtn" id="devOff">Isključi developerski lik</button></div>`;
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
