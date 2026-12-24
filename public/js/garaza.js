// Izbor vozila: kartice sa slikom, trakama, prednošću i manom. Pokazuje ih prozor sporta (sport.js)
// i prozorGaraze (sanjke, bob, zmajišta). Podaci su u vozila-podaci.js.
import { nacinIgre } from './upute.js';
import { keyText } from './ui.js';
import { GARAZA, trakeVozila, nadjiVozilo, mojeVozilo, mojaVozila } from './vozila-podaci.js';

/** slika(vrsta, id) → adresa slike ili null (tada ostaje sličica). */
export function garazaHtml(vrsta, odabrano, { slika = null, zakljucano = false } = {}) {
  const l = GARAZA[vrsta];
  if (!l) return '';
  const sad = nadjiVozilo(vrsta, odabrano);
  return `<h3 class="dogH">Odaberi vozilo</h3><div class="garaza">${l.map((v) => {
    const src = slika?.(vrsta, v.id);
    return `<button type="button" data-sp="vozilo" data-id="${v.id}" aria-pressed="${v === sad}"${v === sad ? ' class="on"' : ''}${zakljucano ? ' disabled' : ''}>${src ? `<img src="${src}" alt="" />` : `<i>${v.icon}</i>`}<b>${v.icon} ${v.ime}</b><small>${v.opis}</small>
      <span class="garTrake">${trakeVozila(vrsta, v).map((t) => `<span>${t.ime}<u><s style="width:${Math.round(t.k * 100)}%"></s></u></span>`).join('')}</span>
      <em class="plus">➕ ${v.plus}</em><em class="minus">➖ ${v.minus}</em></button>`;
  }).join('')}</div>`;
}
/** Kratko, uz ime igrača: sličica i ime vozila. */
export const garazaRedak = (vrsta, id) => {
  const v = nadjiVozilo(vrsta, id);
  return v ? `${v.icon} ${v.ime}` : '';
};

let sad = null; // { vrsta, g, kad, od } dok je prozor otvoren
/**
 * Prozor za izbor vozila izvan sporta (sanjke, bob, zmajište). Izbor se pamti u napretku.
 * naslov i gumb su tekstovi, kad() se zove na glavni gumb. Tipke: 1–9 vozilo, [E] ili Enter glavni gumb.
 */
export function prozorGaraze(g, vrsta, { naslov = '🛠️ Garaža', gumb = 'Kreni! 🐾', kad }) {
  const modal = document.getElementById('garazaModal');
  if (!modal) return kad();
  const crtaj = () => {
    modal.querySelector('#garazaNaslov').textContent = sad.naslov;
    modal.querySelector('#garazaBody').innerHTML = `${garazaHtml(sad.vrsta, mojeVozilo(sad.g.progress, sad.vrsta).id, { slika: sad.g.ui.slikaVozila })}${nacinIgre(sad.g.platform) === 'tipke' ? `<p class="spMalo">${keyText('Brojevi biraju vozilo, a [E] kreće.')}</p>` : ''}<div class="spDolje"><button type="button" class="dogGumb spGlavni" data-garaza="kreni">${sad.gumb}</button></div>`;
    modal.querySelector('[data-garaza="kreni"]').focus({ preventScroll: true });
  };
  const biraj = (id) => {
    if (!id) return;
    mojaVozila(sad.g.progress)[sad.vrsta] = id;
    sad.g.audio.ui?.();
    sad.g.saveSoon?.();
    crtaj();
  };
  const kreni = () => {
    const { g: igra, kad: dalje } = sad;
    igra.ui.closeModal('garazaModal');
    dalje();
  };
  sad = { g, vrsta, naslov, gumb, kad };
  if (!modal.dataset.spreman) {
    modal.dataset.spreman = '1';
    modal.addEventListener('click', (e) => {
      if (e.target.closest('[data-garaza="kreni"]')) kreni();
      else biraj(e.target.closest('[data-sp="vozilo"]')?.dataset.id);
    });
    window.addEventListener('keydown', (e) => {
      if (e.repeat || modal.classList.contains('hidden') || sad.g.ui.prijavaOtvorena) return;
      const n = /^Digit([1-9])$/.exec(e.code);
      if (n) biraj(GARAZA[sad.vrsta][n[1] - 1]?.id);
      else if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') kreni();
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
  }
  g.ui.closeAllModals();
  crtaj();
  g.ui.showModal('garazaModal');
}
