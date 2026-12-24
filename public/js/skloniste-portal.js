// Stranica za skloništa: prijava novog skloništa i, s linkom iz maila (#k=…), uređivanje pasa.
import { imaUpisano, zapamtiUpisano } from './upisano.js';
import { CONFIG } from './config.js';
import { MojPasPanel } from './mojpaspanel.js';
import { ZADANI_IZGLED, cistiMojPas } from './mojpas.js';
import { NARAVI, SLAZE, STATUSI, VELICINE, SLIKA_MAX, dobPsa, svjeze } from './sklonista-podaci.js';
import { LOKALNO } from './jezik.js';
import { naMomJeziku } from './poruke.js';

const app = document.getElementById('app');
const base = String(CONFIG.cloudUrl || '').replace(/\/$/, '');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const kljuc = new URLSearchParams(location.hash.slice(1)).get('k');
let stanje = null;

function poruka(t, lose = false) {
  const el = document.getElementById('poruka');
  el.textContent = t;
  el.classList.toggle('lose', lose);
  clearTimeout(poruka.t);
  poruka.t = setTimeout(() => (el.textContent = ''), 6000);
}
async function api(put, tijelo) {
  const r = await fetch(`${base}/api/sklonista/${put}`, {
    method: tijelo ? 'POST' : 'GET',
    headers: { ...(tijelo ? { 'content-type': 'application/json' } : {}), ...(kljuc ? { authorization: `Bearer ${kljuc}` } : {}) },
    body: tijelo ? JSON.stringify(tijelo) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(naMomJeziku(j.error) || 'Nije uspjelo. Pokušaj ponovno.');
  return j;
}
// gumb ne može poslati isto dvaput; greška se uvijek vidi
async function radi(gumb, posao) {
  if (gumb) gumb.disabled = true;
  try {
    await posao();
  } catch (e) {
    poruka(e.message, true);
  } finally {
    if (gumb) gumb.disabled = false;
  }
}
const polje = (ime, n, v = '', o = {}) => `<label class="polje${o.cijeli ? ' cijeli' : ''}">${n}${o.red ? `<textarea name="${ime}" rows="${o.red}" maxlength="${o.max}">${esc(v)}</textarea>` : `<input name="${ime}" value="${esc(v)}" type="${o.tip || 'text'}" maxlength="${o.max || 120}"${o.treba ? ' required' : ''}>`}</label>`;
const izbor = (ime, n, popis, v) => `<label class="polje">${n}<select name="${ime}">${Object.entries(popis).map(([k, x]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(x.ime || x.m || x)}</option>`).join('')}</select></label>`;
const kvaka = (ime, n, v) => `<label class="kvaka"><input type="checkbox" name="${ime}"${v ? ' checked' : ''}> <span>${n}</span></label>`;

const poljaSklonista = (s = {}) => `
  ${polje('ime', 'Ime skloništa *', s.ime, { max: 60, treba: 1 })}${polje('mjesto', 'Mjesto *', s.mjesto, { max: 40, treba: 1 })}
  ${polje('opis', 'Kratak opis', s.opis, { red: 3, max: 600, cijeli: 1 })}
  ${polje('web', 'Web ili Facebook stranica', s.web, { max: 300 })}${polje('tel', 'Telefon za posjete', s.tel, { max: 30 })}
  ${polje('mail', 'Javni e-mail', s.mail, { max: 254 })}${polje('posjeti', 'Kada su posjeti', s.posjeti, { max: 120 })}
  ${polje('iban', 'IBAN za donacije', s.iban, { max: 34 })}${polje('primatelj', 'Primatelj uplate', s.primatelj, { max: 90 })}
  ${polje('donirajUrl', 'Stranica za donacije', s.donirajUrl, { max: 300 })}<label class="polje">Boja krova u igri<br><input type="color" name="boja" value="${esc(s.boja || '#5f8f5a')}"></label>
  <div class="cijeli"><b>Trgovine preko kojih vam ljudi mogu kupiti hranu</b>${[0, 1, 2].map((i) => `<div class="red">${['naziv', 'url', 'opis'].map((k, j) => `<label class="polje siri">${['Naziv', 'Link', 'Što kupiti'][j]}<input name="don_${i}_${k}" value="${esc(s.donacije?.[i]?.[k])}" maxlength="${[50, 300, 120][j]}"></label>`).join('')}${kvaka(`don_${i}_bon`, 'Primamo poklon bon ove trgovine', s.donacije?.[i]?.bon)}</div>`).join('')}
    <p><small>Ako primate poklon bonove, u „Link” stavite stranicu na kojoj se bon kupuje. Kupac vam kod šalje sam, mailom. Igra kod ne vidi i ne sprema.</small></p></div>
  ${polje('bonMail', 'E-mail na koji primate kodove bonova (vidi se u igri)', s.bonMail, { max: 254 })}`;
function procitaj(form) {
  const o = Object.fromEntries(new FormData(form));
  o.donacije = [0, 1, 2].map((i) => ({ naziv: o[`don_${i}_naziv`], url: o[`don_${i}_url`], opis: o[`don_${i}_opis`], bon: !!o[`don_${i}_bon`] }));
  return o;
}

// ------------------------------------------------------------------ prijava
function prijava() {
  app.innerHTML = `<h1>🏠 Prijavi sklonište u Brodske šape</h1>
    <p>Brodske šape su besplatna igra za djecu i obitelji. U Dolini skloništa svako sklonište ima svoje dvorište, a u njemu su vaši stvarni psi. Igrači ih upoznaju, a obitelji preko igre dolaze do vašeg kontakta.</p>
    <p>Sudjelovanje je besplatno. Igra ne prima donacije i ne posreduje u udomljavanju.</p>
    <form id="f" class="kutija">${poljaSklonista()}
      <div class="cijeli"><h2>Osoba za kontakt (ne vidi se u igri)</h2></div>
      ${polje('kontaktIme', 'Ime i prezime *', '', { max: 60, treba: 1 })}${polje('kontaktMail', 'E-mail na koji šaljemo link *', '', { tip: 'email', max: 254, treba: 1 })}
      <div class="cijeli">${kvaka('ovlast', 'Punoljetna sam osoba i smijem prijaviti ovo sklonište. Fotografije i podatke koje upišem smijemo objaviti.', false)}
      <p><small>Kako čuvamo podatke: <a href="privatnost.html">pravila privatnosti</a>.</small></p>
      <button class="miniBtn main">Pošalji prijavu</button></div></form>
    <h2>Već sudjelujete?</h2>
    <form id="l" class="kutija">${polje('mail', 'E-mail kojim ste se prijavili', '', { tip: 'email', max: 254, treba: 1 })}<div><br><button class="miniBtn">Pošalji mi link za uređivanje</button></div></form>`;
  const f = document.getElementById('f');
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    radi(e.submitter, async () => {
      const o = procitaj(f);
      await api('prijava', { ...o, ovlast: o.ovlast === 'on' });
      app.innerHTML = '<h1>Hvala! 🐾</h1><p>Prijava je stigla. Kad je pregledamo, na vaš e-mail stiže link na kojem upisujete pse.</p><p><a href="./">Pogledaj igru</a></p>';
    });
  });
  const l = document.getElementById('l');
  l.addEventListener('submit', (e) => {
    e.preventDefault();
    radi(e.submitter, async () => {
      await api('link', { mail: l.elements.mail.value });
      poruka('Ako je ta adresa prijavljena, link stiže za nekoliko minuta.');
    });
  });
}

// ------------------------------------------------------------------ stranica skloništa
const foto = (p, v = '') => (p.slikaNova || p.slika ? `<img class="foto ${v}" src="${esc(p.slikaNova || base + p.slika)}" alt="">` : `<div class="foto ${v}">🐕</div>`);

async function ucitaj() {
  stanje = await api('moje');
  prikaz();
}
let podaciSklonista = null; // upisano u „Podaci skloništa”, a još nije spremljeno
const zapamtiPodatke = () => {
  const f = document.getElementById('s');
  if (f) podaciSklonista = zapamtiUpisano(f);
};
function prikaz() {
  const { skloniste: s, psi, kodovi } = stanje;
  zapamtiPodatke();
  const sv = svjeze(s.potvrdjeno);
  app.innerHTML = `<h1>🏠 ${esc(s.ime)}</h1>
    ${s.stanje === 'pauzirano' ? '<p class="kutija vazno">Sklonište je trenutno pauzirano i ne vidi se u igri.</p>' : ''}
    ${s.izvor ? '<p class="kutija vazno">Popis pasa se sam čita s vaše web stranice. Izmjene pasa radite tamo, a ovdje uređujete podatke skloništa i kodove.</p>' : `
    <div class="kutija${sv ? '' : ' vazno'} red"><div class="siri"><b>${sv ? 'Popis je potvrđen' : 'Je li popis točan?'}</b><br><small>${s.potvrdjeno ? `Zadnja potvrda: ${new Date(s.potvrdjeno).toLocaleDateString(LOKALNO)}. ` : ''}U igri piše kad ste zadnji put potvrdili stanje. Potvrdite barem svaka tri tjedna.</small></div><button class="miniBtn main" data-r="potvrdi">✔ Stanje je točno</button></div>`}
    <h2>Psi (${psi.length})</h2>
    ${s.izvor ? '' : '<button class="miniBtn main" data-r="novi">➕ Dodaj psa</button>'}
    ${psi.map((p) => `<div class="kutija red">${foto(p)}<div class="siri"><b>${esc(p.ime)}</b> <small>${esc(p.pasmina)}, ${esc(dobPsa(p))}</small><br>${STATUSI[p.status].icon} ${STATUSI[p.status].ime}${p.srca ? ` · 💛 ${p.srca}` : ''}</div>
      ${s.izvor ? '' : `<button class="miniBtn" data-r="uredi" data-id="${p.id}">Uredi</button>`}<button class="miniBtn" data-r="kod" data-id="${p.id}">❤️ Udomljen: kod</button></div>`).join('')}
    <h2>Kodovi</h2><p><small>Kod udomljenja dajte obitelji koja je udomila psa, a kod zahvale onome tko je donirao. Udomitelj u igri dobije paket dobrodošlice, a donator zahvalu i značku. Svaki kod vrijedi jednom.</small></p>
    <button class="miniBtn" data-r="zahvala">🎁 Novi kod zahvale</button>
    ${kodovi.map((k) => `<div class="kutija red"><code>${k.kod}</code><span class="siri">${k.vrsta === 'udomljen' ? `❤️ ${esc(k.ime_psa)}` : '🎁 zahvala'}</span><small>${k.iskoristeno ? 'iskorišten' : 'još nije iskorišten'}</small></div>`).join('')}
    <h2>Podaci skloništa</h2><form id="s" class="kutija">${poljaSklonista(s)}<div class="cijeli"><button class="miniBtn main">Spremi podatke</button></div></form>`;
  const f = document.getElementById('s');
  podaciSklonista?.(f);
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    radi(e.submitter, async () => {
      await api('moje', procitaj(f));
      f.id = ''; // spremljeno: nema se što prenositi u novi obrazac
      podaciSklonista = null;
      poruka('Spremljeno.');
      await ucitaj();
    });
  });
}

app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-r]');
  if (!b) return;
  const { r, id } = b.dataset;
  const p = stanje.psi.find((x) => x.id === id);
  if (r === 'novi') uredi({ izgled: { ...ZADANI_IZGLED } });
  else if (r === 'uredi') uredi(p);
  else if (r === 'natrag') prikaz();
  else if (r === 'potvrdi') radi(b, async () => (await api('moje/potvrdi', {}), await ucitaj(), poruka('Hvala! U igri piše da je stanje točno.')));
  else if (r === 'zahvala') radi(b, async () => (await api('moje/kod', { vrsta: 'donacija' }), await ucitaj(), poruka('Novi kod je na popisu.')));
  else if (r === 'kod') {
    if (!confirm(`Je li ${p.ime} stvarno udomljen? Pas tada nestaje iz dvorišta, a vi dobijete kod za novu obitelj.`)) return;
    radi(b, async () => {
      const o = await api('moje/kod', { vrsta: 'udomljen', pas: id });
      await ucitaj();
      poruka(`Kod za novu obitelj: ${o.kod}`);
    });
  } else if (r === 'obrisi') {
    if (confirm(`Obrisati psa ${p.ime} s popisa?`)) radi(b, async () => (await api('moje/pas/obrisi', { id }), await ucitaj()));
  }
});

// fotografija: smanji i ponovno spremi kao JPEG (tako nestane i mjesto snimanja iz datoteke)
async function pripremi(file) {
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) throw new Error('Ne mogu otvoriti fotografiju.');
  for (const [max, q] of [[720, 0.82], [600, 0.72], [480, 0.6]]) {
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const d = c.toDataURL('image/jpeg', q);
    if (d.length < SLIKA_MAX) return d;
  }
  throw new Error('Fotografija je prevelika.');
}

// isti uređivač kao „Moj pas” u igri, samo što vraća izgled ovoj stranici
class Izgled extends MojPasPanel {
  get pamti() {
    return false;
  }
  otvori(iz, slika, gotovo) {
    this.gotovo = gotovo;
    super.open();
    this.iz = cistiMojPas({ ...ZADANI_IZGLED, ...iz });
    this.el.querySelector('h2').textContent = '🎨 Izgled psa u igri';
    this.el.querySelector('.modalHead + p').textContent = 'Dodaj fotografije psa, pa klikni „Prepoznaj psa”. Prepoznavanje radi na tvom uređaju. Sve možeš i ručno popraviti.';
    this.el.querySelector('.mojPasTajna').textContent = '';
    this.el.querySelector('[data-gdje-server]').closest('label').classList.add('hidden'); // traži račun igrača
    for (const k of ['ime', 'spol', 'pasmina']) this.el.querySelector(`[data-f="${k}"]`).closest('.formRow').classList.add('hidden');
    this.fillForm();
    this.rebuildDog();
    if (slika) this.dodaj([slika]);
  }
  async spremi() {
    this.readForm();
    this.gotovo(this.iz);
    this.close();
  }
}
let panel = null;

function uredi(p) {
  zapamtiPodatke();
  let slika = null; // null = bez promjene, '' = makni, data URL = nova
  let datoteka = null;
  let izgled = p.izgled;
  let izgledPostavljen = !!p.id;
  const sad = new Date().getFullYear();
  app.innerHTML = `<h1>${p.id ? esc(p.ime) : 'Novi pas'}</h1><form id="p" class="kutija">
    <div class="cijeli red"><span id="foto">${foto(p, 'velika')}</span><div class="siri"><label class="miniBtn">📷 Odaberi fotografiju<input type="file" accept="image/*" hidden id="file"></label> <button type="button" class="miniBtn" id="izgled">🎨 Izgled u igri</button><br><small>Najbolja je fotografija na kojoj se vidi cijeli pas, bez ljudi.</small></div></div>
    ${polje('ime', 'Ime *', p.ime, { max: 16, treba: 1 })}${izbor('spol', 'Spol', { muško: 'muško', ženka: 'ženka' }, p.spol)}
    ${polje('pasmina', 'Pasmina', p.pasmina || 'mješanac', { max: 30 })}${polje('godina', 'Godina rođenja (procjena)', p.godina || '', { tip: 'number' })}
    ${izbor('velicina', 'Veličina', VELICINE, p.velicina || 'srednji')}${izbor('narav', 'Narav', NARAVI, p.narav || 'miran')}
    ${izbor('status', 'Status', STATUSI, p.status || 'dostupan')}${izbor('djeca', 'Slaže se s djecom', SLAZE, p.slaze?.djeca || '?')}
    ${izbor('psi', 'Slaže se s psima', SLAZE, p.slaze?.psi || '?')}${izbor('macke', 'Slaže se s mačkama', SLAZE, p.slaze?.macke || '?')}
    ${polje('opis', 'Njegova priča', p.opis, { red: 4, max: 700, cijeli: 1 })}
    <div class="cijeli">${kvaka('cijepljen', 'Cijepljen', p.cijepljen)}${kvaka('cip', 'Čipiran', p.cip)}${kvaka('kastriran', 'Kastriran ili steriliziran', p.kastriran)}</div>
    <div class="cijeli red"><button class="miniBtn main">Spremi psa</button><button type="button" class="miniBtn" data-r="natrag">Odustani</button>${p.id ? `<button type="button" class="miniBtn" data-r="obrisi" data-id="${p.id}">Obriši s popisa</button>` : ''}</div></form>`;
  scrollTo(0, 0);
  const f = document.getElementById('p');
  f.elements.godina.min = sad - 30;
  f.elements.godina.max = sad;
  const otvoriIzgled = () => {
    panel ||= new Izgled({ racun: null });
    panel.otvori({ ...izgled, ime: f.elements.ime.value || 'Pas', spol: f.elements.spol.value, pasmina: f.elements.pasmina.value }, datoteka, (iz) => {
      izgled = iz;
      izgledPostavljen = true;
    });
  };
  document.getElementById('izgled').addEventListener('click', otvoriIzgled);
  document.getElementById('file').addEventListener('change', (e) => radi(null, async () => {
    datoteka = e.target.files[0] || null;
    if (!datoteka) return;
    slika = await pripremi(datoteka);
    document.getElementById('foto').innerHTML = foto({ slikaNova: slika }, 'velika');
    if (!izgledPostavljen) otvoriIzgled();
  }));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    radi(e.submitter, async () => {
      const o = Object.fromEntries(new FormData(f));
      await api('moje/pas', {
        ...o, id: p.id, izgled, slika,
        slaze: { djeca: o.djeca, psi: o.psi, macke: o.macke },
        cijepljen: !!o.cijepljen, cip: !!o.cip, kastriran: !!o.kastriran,
      });
      await ucitaj();
      scrollTo(0, 0);
      poruka('Pas je spremljen i vidi se u igri.');
    });
  });
}

addEventListener('beforeunload', (e) => {
  if (imaUpisano(app)) e.preventDefault();
});

if (kljuc) {
  ucitaj().catch((e) => {
    prijava();
    poruka(e.message, true);
  });
} else prijava();
