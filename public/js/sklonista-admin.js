// Za autora igre: pregled prijava skloništa, odobravanje i partneri. Ključ (ADMIN_KLJUC) ostaje
// samo u ovoj kartici preglednika (sessionStorage).
import { CONFIG } from './config.js';
import { PARTNERI_VRSTE } from './sklonista-podaci.js';

const app = document.getElementById('app');
const base = String(CONFIG.cloudUrl || '').replace(/\/$/, '');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let kljuc = sessionStorage.getItem('bs_admin') || '';

function poruka(t, lose = false) {
  const el = document.getElementById('poruka');
  el.textContent = t;
  el.classList.toggle('lose', lose);
  clearTimeout(poruka.t);
  poruka.t = setTimeout(() => (el.textContent = ''), 9000);
}
async function api(sto, tijelo) {
  const r = await fetch(`${base}/api/admin/${sto}`, {
    method: tijelo ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${kljuc}`, ...(tijelo ? { 'content-type': 'application/json' } : {}) },
    body: tijelo ? JSON.stringify(tijelo) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Nije uspjelo.'), { status: r.status });
  return j;
}

function prijava() {
  app.innerHTML = '<h1>Odobravanje skloništa</h1><form class="kutija" id="f"><label class="polje">Admin ključ<input type="password" name="k" autocomplete="off" required></label><div><br><button class="miniBtn main">Otvori</button></div></form>';
  document.getElementById('f').addEventListener('submit', (e) => {
    e.preventDefault();
    kljuc = e.target.elements.k.value.trim();
    prikaz();
  });
}

const STANJE = { ceka: '⏳ čeka pregled', odobreno: '✅ u igri', pauzirano: '⏸️ pauzirano' };
async function prikaz() {
  let s;
  let p;
  try {
    [s, p] = await Promise.all([api('sklonista'), api('partneri')]);
  } catch (e) {
    prijava();
    return poruka(e.message, true);
  }
  sessionStorage.setItem('bs_admin', kljuc);
  const g = (x, r, n, main = '') => `<button class="miniBtn ${main}" data-r="${r}" data-id="${esc(x.id)}">${n}</button>`;
  app.innerHTML = `<h1>Skloništa</h1><p><small>Prije odobravanja provjeri da sklonište postoji i da se osoba javlja s njihove adrese ili telefona.</small></p>
    ${s.sklonista.map((x) => `<div class="kutija${x.stanje === 'ceka' ? ' vazno' : ''}"><div class="red"><div class="siri"><b>${esc(x.ime)}</b>, ${esc(x.mjesto)} · ${STANJE[x.stanje]} · ${x.pasa} pasa<br>
      <small>${x.izvor ? `Čita se s javne stranice. ${x.izvorU ? `Zadnje čitanje: ${new Date(x.izvorU).toLocaleString('hr-HR')}` : 'Još nije pročitano.'}${x.izvorGreska ? ` ⚠️ ${esc(x.izvorGreska)}` : ''}` : `${esc(x.osoba)} · ${esc(x.kontaktMail)} · ${esc(x.tel)} · ${new Date(x.kreirano).toLocaleDateString('hr-HR')}`}</small>
      ${x.web ? `<br><a href="${esc(x.web)}" target="_blank" rel="noopener noreferrer">${esc(x.web)}</a>` : ''}${x.opis ? `<br><small>${esc(x.opis)}</small>` : ''}</div></div>
      <div class="red">${x.stanje === 'odobreno' ? g(x, 'pauziraj', 'Pauziraj') : g(x, 'odobri', '✅ Odobri', 'main')}${x.izvor ? g(x, 'osvjezi', '🔄 Osvježi sada') : ''}${x.stanje !== 'ceka' ? g(x, 'novilink', 'Novi link za uređivanje') : ''}${x.osoba === 'javna stranica' ? '' : g(x, 'obrisi', 'Obriši')}</div><div data-link="${esc(x.id)}"></div></div>`).join('') || '<p>Još nema prijava.</p>'}
    <h1>Partneri</h1>${p.partneri.map((x) => `<div class="kutija red"><div class="siri"><b>${esc(x.naziv)}</b> ${esc(PARTNERI_VRSTE[x.vrsta])} ${esc(x.mjesto)}<br><small>${esc(x.ponuda)}</small></div>${g(x, 'makni', 'Obriši')}</div>`).join('')}
    <form class="kutija" id="p"><label class="polje">Naziv<input name="naziv" maxlength="60" required></label><label class="polje">Vrsta<select name="vrsta">${Object.entries(PARTNERI_VRSTE).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></label>
      <label class="polje">Mjesto<input name="mjesto" maxlength="40"></label><label class="polje">Stranica<input name="url" maxlength="300"></label><label class="polje cijeli">Ponuda za udomljene pse<input name="ponuda" maxlength="160"></label><div><button class="miniBtn main">Dodaj partnera</button></div></form>`;
  document.getElementById('p').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('partneri', Object.fromEntries(new FormData(e.target)));
      await prikaz();
    } catch (x) {
      poruka(x.message, true);
    }
  });
  return undefined;
}

app.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-r]');
  if (!b) return;
  const { r, id } = b.dataset;
  if (r === 'obrisi' && !confirm('Obrisati sklonište, sve njegove pse, fotografije i kodove? Ovo se ne može vratiti.')) return;
  if (r === 'novilink' && !confirm('Stari link za uređivanje prestaje vrijediti. Nastaviti?')) return;
  b.disabled = true;
  try {
    const o = r === 'makni' ? await api('partneri', { radnja: 'obrisi', id }) : await api('sklonista', { radnja: r, id });
    await prikaz();
    if (o.link) document.querySelector(`[data-link="${CSS.escape(id)}"]`).innerHTML = `<p><small>${o.mail ? 'Link je poslan mailom. ' : 'Pošalji im ovaj link:'}</small><br><a href="${esc(o.link)}">${esc(o.link)}</a></p>`;
    poruka(o.poruka || 'Gotovo.');
  } catch (x) {
    b.disabled = false;
    poruka(x.message, true);
  }
});

if (kljuc) prikaz();
else prijava();
