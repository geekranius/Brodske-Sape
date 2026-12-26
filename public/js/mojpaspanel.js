// Lobby: „📸 Moj pas”. Igrač doda fotografije svog psa, igra prepozna izgled (Workers AI + boje
// izravno s fotografija) i napravi lika u stilu ostalih pasa. Sve se može ručno popraviti.
// Fotografije ostaju u pregledniku; za prepoznavanje se samo pošalju na Worker i ne spremaju se.
import { uzPoruku } from './greske.js';
import * as THREE from 'three';
import { createDog } from './models.js';
import { DOG_BY_ID } from './content.js';
import { mozeNaUredaju, modelSpremljen, prepoznajNaUredaju, VELICINA_MB } from './mojpasuredaj.js';
import { imeUredu } from './filter.js';
import { cistiMojPas, mojPasDef, paletaSlike, spojiPalete, izPalete, izAnalize, rgbBroj, ZADANI_IZGLED, UZORCI, USI, REPOVI } from './mojpas.js';

const KEY = 'bs_moj_pas';
const NACRT = 'bs_moj_pas_nacrt'; // nedovršen pas: ostaje dok ga igrač ne spremi ili ne odustane
const MAX_SLIKA = 3;
const AI_PX = 512;
const PAL_PX = 160;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const opcije = (popis, sel) => Object.entries(popis).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${esc(v)}</option>`).join('');

export function lokalniMojPas() {
  try {
    return cistiMojPas(JSON.parse(localStorage.getItem(KEY) || 'null'));
  } catch {
    return null;
  }
}
function spremiLokalno(iz) {
  try {
    localStorage.setItem(KEY, JSON.stringify(iz));
  } catch {
    /* privatni način */
  }
}

function nacrtPsa() {
  try {
    return cistiMojPas(JSON.parse(localStorage.getItem(NACRT) || 'null'));
  } catch {
    return null;
  }
}

const SLOTOVI = [
  ['coat', 'Tijelo'],
  ['light', 'Svijetli dio (prsa, šape)'],
  ['dark', 'Tamni dio (sedlo, maska)'],
  ['ear', 'Uši'],
  ['tail', 'Rep'],
  ['eye', 'Oči'],
];

// Fotografije s mobitela znaju biti ogromne (50+ MP) ili u formatu HEIC, koji većina preglednika
// ne zna otvoriti. Zato redom: smanjeno dekodiranje (malo memorije), obična slika, data URL,
// a za HEIC pretvorba u JPG na uređaju (heic2any, MIT, s jsDelivr, samo kad zatreba).
const HEIC_JS = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js';
let heicLib = null;
function ucitajHeicLib() {
  if (!heicLib) {
    heicLib = new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = HEIC_JS;
      sc.onload = () => (window.heic2any ? res(window.heic2any) : rej(new Error('heic2any')));
      sc.onerror = () => rej(new Error('Ne mogu preuzeti pretvarač za HEIC fotografije. Provjeri internet.'));
      document.head.appendChild(sc);
    });
    heicLib.catch(() => (heicLib = null));
  }
  return heicLib;
}
async function jeHeic(file) {
  if (/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name || '')) return true;
  try {
    const t = new TextDecoder('latin1').decode(await file.slice(4, 12).arrayBuffer());
    return /^ftyp(heic|heix|hevc|hevx|heim|heis|mif1|msf1)/.test(t);
  } catch {
    return false;
  }
}
function slikaIzUrla(url) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('slika'));
    i.src = url;
  });
}
async function dekodiraj(blob) {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(blob, { imageOrientation: 'from-image', resizeWidth: 1024, resizeQuality: 'high' });
    } catch {
      /* stariji preglednik ili ne zna format */
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    return await slikaIzUrla(url);
  } catch {
    /* neki preglednici ne vole blob: adrese */
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const dataUrl = await new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = () => rej(new Error('citanje'));
    fr.readAsDataURL(blob);
  });
  return slikaIzUrla(dataUrl);
}
async function otvoriSliku(file) {
  try {
    return await dekodiraj(file);
  } catch {
    /* probaj HEIC */
  }
  const mb = (file.size / 1048576).toFixed(1);
  const nastavak = (/\.([a-z0-9]{1,5})$/i.exec(file.name || '') || [])[1] || '-';
  // detalji (bez imena datoteke) idu u zapis grešaka na serveru
  const greska = (poruka, heic) => Object.assign(new Error(poruka), { detalji: `vrsta=${file.type || '-'} velicina=${Math.round(file.size / 1024)}kB nastavak=${nastavak} heic=${heic ? 1 : 0}` });
  if (await jeHeic(file)) {
    try {
      const h = await ucitajHeicLib();
      const jpg = await h({ blob: file, toType: 'image/jpeg', quality: 0.9 });
      return await dekodiraj(Array.isArray(jpg) ? jpg[0] : jpg);
    } catch (e) {
      throw greska(`Fotografija je u formatu HEIC (${mb} MB) i ne mogu je pretvoriti: ${e.message || e}. U kameri uključi spremanje kao JPG ili pošalji snimku zaslona fotografije.`, true);
    }
  }
  throw greska(`Ne mogu otvoriti fotografiju (${file.type || 'nepoznata vrsta'}, ${mb} MB). Ako je fotografija u oblaku (Google Foto i sl.), prvo je preuzmi na mobitel, ili probaj drugu fotografiju ili snimku zaslona.`, false);
}

// Učitaj fotografiju: smanjena kopija za model (JPEG) i mala za boje.
async function ucitajSliku(file) {
  const img = await otvoriSliku(file);
  const w0 = img.naturalWidth || img.width;
  const h0 = img.naturalHeight || img.height;
  const crtaj = (max) => {
    const s = Math.min(1, max / Math.max(w0, h0));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w0 * s));
    c.height = Math.max(1, Math.round(h0 * s));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  };
  const velika = crtaj(AI_PX);
  const mala = crtaj(PAL_PX);
  img.close?.();
  const px = mala.getContext('2d').getImageData(0, 0, mala.width, mala.height);
  return { dataUrl: velika.toDataURL('image/jpeg', 0.82), canvas: velika, paleta: paletaSlike(px.data, mala.width, mala.height) };
}

export class MojPasPanel {
  constructor({ racun, onSaved }) {
    this.racun = racun;
    this.onSaved = onSaved || (() => {});
    this.slike = [];
    this.iz = null;
    this.slot = 'coat';
    this.el = null;
    this.renderer = null;
    this.raf = 0;
  }

  // izgled s računa (ako je igrač prijavljen), inače iz preglednika
  async ucitaj() {
    let iz = lokalniMojPas();
    if (this.racun?.signedIn) {
      try {
        const s = await this.racun.mojPas();
        if (s) {
          iz = s;
          spremiLokalno(s);
        }
      } catch {
        /* bez veze: ostaje lokalna kopija */
      }
    }
    return iz;
  }

  open() {
    const nacrt = this.pamti ? nacrtPsa() : null;
    this.iz = nacrt || cistiMojPas(DOG_BY_ID.moj?.izgled || lokalniMojPas() || ZADANI_IZGLED);
    if (!nacrt) this.slike = [];
    this.slot = 'coat';
    if (!this.el) this.build();
    this.el.classList.remove('hidden');
    this.fillForm();
    this.renderPhotos();
    this.status('');
    if (nacrt) this.javiNacrt();
    this.renderGdje();
    this.startPreview();
  }

  // Gdje se prepoznaje: na uređaju (ako je dovoljno jak) ili na serveru (samo s računom). Igrač uvijek vidi i bira.
  async renderGdje() {
    const ur = mozeNaUredaju();
    const srv = this.mozeAi();
    const ri = this.el.querySelector('[value="uredaj"]');
    const rs = this.el.querySelector('[value="server"]');
    ri.disabled = !ur.da;
    rs.disabled = !srv;
    this.el.querySelector('[data-gdje-server]').textContent = srv ? 'fotografije se pošalju na obradu i odmah zaborave' : 'treba prijava računom';
    const uEl = this.el.querySelector('[data-gdje-uredaj]');
    uEl.textContent = ur.da ? 'fotografije ne napuštaju uređaj' : `ne može: ${ur.razlog}`;
    if (!ri.checked && !rs.checked) (ur.da ? ri : srv ? rs : ri).checked = ur.da || !srv;
    if (ur.da && !(await modelSpremljen())) uEl.textContent += `; prvi put preuzima model (~${VELICINA_MB} MB, najbolje na Wi-Fi)`;
    this.renderPhotos();
  }

  gdje() {
    const r = this.el.querySelector('[name="mojPasGdje"]:checked');
    return r && !r.disabled ? r.value : null;
  }

  /** Prozor za psa iz skloništa (skloniste-portal.js) uređuje tuđe pse, pa nacrt ne pamti. */
  get pamti() {
    return true;
  }
  zapamti() {
    if (!this.pamti) return;
    try {
      localStorage.setItem(NACRT, JSON.stringify(this.iz));
    } catch {
      /* privatni način: nacrt se izgubi */
    }
  }
  zaboravi() {
    this.slike = [];
    try {
      if (this.pamti) localStorage.removeItem(NACRT);
    } catch {
      /* privatni način */
    }
  }
  javiNacrt() {
    this.status('Ovo je tvoj nedovršeni pas. ');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'miniBtn';
    b.textContent = 'Počni ispočetka';
    b.onclick = () => {
      this.zaboravi();
      this.open();
    };
    this.el.querySelector('[data-status]').append(b);
  }

  /** ✕ i dodir pokraj prozora samo zatvaraju. Odbacuje tek „Odustani”. */
  close() {
    this.el?.classList.add('hidden');
    this.stopPreview();
    if (!this.pamti) this.slike = [];
  }

  build() {
    const m = document.createElement('div');
    m.id = 'mojPasModal';
    m.className = 'modal lobbyModal hidden';
    m.innerHTML = `
    <div class="modalCard mojPasCard">
      <div class="modalHead"><h2>📸 Moj pas</h2><button class="closeBtn" type="button" data-x>✕</button></div>
      <p class="tiny">Dodaj 1 do 3 fotografije svog psa (najbolje cijeli pas sa strane i jedna s lica). Igra prepozna boje, uši, rep i šare i napravi tvog psa. Sve možeš poslije popraviti.</p>
      <div class="mojPasGrid">
        <div class="mojPasLijevo">
          <canvas class="mojPasPreview" width="320" height="260"></canvas>
          <div class="mojPasFotke"></div>
          <div class="mojPasGumbi">
            <label class="miniBtn">➕ Dodaj fotografije<input type="file" accept="image/*" multiple hidden data-file></label>
            <button class="miniBtn main" type="button" data-ai disabled>✨ Prepoznaj psa</button>
          </div>
          <div class="mojPasGdje" data-gdje>
            <label><input type="radio" name="mojPasGdje" value="uredaj"> <b>📱 Na ovom uređaju</b> <span class="tiny" data-gdje-uredaj></span></label>
            <label><input type="radio" name="mojPasGdje" value="server"> <b>☁️ Na serveru (Cloudflare)</b> <span class="tiny" data-gdje-server></span></label>
          </div>
          <div class="mojPasStatus tiny" data-status></div>
          <div class="mojPasVelika hidden" data-velika-wrap><p class="tiny">Dodirni psa na fotografiji da uzmeš boju za: <b data-slot-ime></b></p><canvas data-velika></canvas></div>
          <div class="mojPasPaleta" data-paleta></div>
        </div>
        <div class="mojPasDesno">
          <div class="formRow"><label>Ime psa</label><input type="text" maxlength="16" data-f="ime"></div>
          <div class="formRow mojPasRed"><label>Spol</label><select data-f="spol"><option value="muško">muško</option><option value="ženka">ženka</option></select></div>
          <div class="formRow"><label>Pasmina</label><input type="text" maxlength="30" data-f="pasmina"></div>
          <div class="formRow mojPasRed"><label>Šare</label><select data-f="uzorak">${opcije(UZORCI)}</select></div>
          <div class="formRow mojPasRed"><label><input type="checkbox" data-f="lice"> Svijetlo lice i njuška</label></div>
          <div class="formRow mojPasRed"><label>Uši</label><select data-f="usi">${opcije(USI)}</select></div>
          <div class="formRow mojPasRed"><label>Rep</label><select data-f="rep">${opcije(REPOVI)}</select></div>
          <div class="formRow mojPasRed"><label>Veličina</label><input type="range" min="0.78" max="1.18" step="0.02" data-f="velicina"></div>
          <div class="formRow mojPasRed"><label>Dlaka (gustoća)</label><input type="range" min="0.9" max="1.15" step="0.01" data-f="dlaka"></div>
          <div class="formRow mojPasRed"><label>Njuška</label><input type="range" min="0.75" max="1.35" step="0.01" data-f="njuska"></div>
          <div class="mojPasBoje" data-boje></div>
        </div>
      </div>
      <div class="tiny mojPasTajna">🔒 Fotografije se nigdje ne spremaju. Boje se uvijek računaju na tvom uređaju. Prepoznavanje „Na ovom uređaju” ne šalje fotografije nikamo; „Na serveru” ih jednom pošalje na Cloudflare Workers AI, koji ih odmah zaboravi. Spremi se samo opis psa (boje, uši, rep).</div>
      <div class="mojPasDno">
        <span class="mojPasDnoGumbi"><button class="miniBtn" type="button" data-odustani>Odustani</button><button class="miniBtn main" type="button" data-spremi>🐾 Spremi psa</button></span>
      </div>
    </div>`;
    document.body.appendChild(m);
    this.el = m;
    const q = (s) => m.querySelector(s);
    m.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => this.close()));
    q('[data-odustani]').addEventListener('click', () => {
      this.zaboravi();
      this.close();
    });
    m.addEventListener('click', (e) => {
      if (e.target === m) this.close();
    });
    q('[data-file]').addEventListener('change', (e) => this.dodaj([...e.target.files]).finally(() => (e.target.value = '')));
    q('[data-ai]').addEventListener('click', () => this.prepoznaj());
    m.querySelectorAll('[name="mojPasGdje"]').forEach((r) => r.addEventListener('change', () => this.renderPhotos()));
    q('[data-spremi]').addEventListener('click', () => this.spremi());
    for (const f of m.querySelectorAll('[data-f]')) {
      f.addEventListener(f.type === 'range' || f.type === 'text' ? 'input' : 'change', () => this.readForm());
    }
    q('[data-velika]').addEventListener('click', (e) => this.pipeta(e));
  }

  // err + detalji: pravi kvar, zapisuje se i dobije gumb „🐞 Prijavi grešku”
  status(t, bad = false, err = null, detalji = '') {
    const s = this.el.querySelector('[data-status]');
    s.textContent = t;
    s.classList.toggle('badText', !!bad);
    if (err) uzPoruku(s, 'Moj pas', err, detalji);
  }

  fillForm() {
    const iz = this.iz;
    for (const f of this.el.querySelectorAll('[data-f]')) {
      const k = f.dataset.f;
      if (f.type === 'checkbox') f.checked = iz.lice === 'light';
      else f.value = iz[k];
    }
    this.renderBoje();
  }

  readForm() {
    const o = { ...this.iz, boje: { ...this.iz.boje } };
    for (const f of this.el.querySelectorAll('[data-f]')) {
      const k = f.dataset.f;
      if (f.type === 'checkbox') o.lice = f.checked ? 'light' : '';
      else o[k] = f.type === 'range' ? Number(f.value) : f.value;
    }
    for (const c of this.el.querySelectorAll('[data-boja]')) {
      if (c.dataset.boja === 'tail' && !this.el.querySelector('[data-rep-isti]')?.checked) o.boje.tail = parseInt(c.value.slice(1), 16);
      else if (c.dataset.boja === 'tail') o.boje.tail = null;
      else o.boje[c.dataset.boja] = parseInt(c.value.slice(1), 16);
    }
    this.iz = cistiMojPas(o);
    this.zapamti();
    this.rebuildDog();
  }

  renderBoje() {
    const b = this.iz.boje;
    this.el.querySelector('[data-boje]').innerHTML =
      `<label class="tiny">${this.slike.length ? 'Boje (klikni ▸ pa dodirni fotografiju ili boju ispod fotografija)' : 'Boje (dodirni kvadratić i odaberi boju)'}</label>` +
      SLOTOVI.map(
        ([k, ime]) => `<div class="mojPasBoja${this.slot === k ? ' sel' : ''}">
          <button type="button" class="mojPasSlot" data-slot="${k}" title="Uzmi boju s fotografije">▸</button>
          <input type="color" data-boja="${k}" value="${hex(k === 'tail' ? b.tail ?? b.coat : b[k])}">
          <span>${ime}</span>${k === 'tail' ? `<label class="tiny"><input type="checkbox" data-rep-isti ${b.tail == null ? 'checked' : ''}> kao tijelo</label>` : ''}
        </div>`
      ).join('');
    for (const s of this.el.querySelectorAll('[data-slot]')) {
      s.addEventListener('click', () => {
        this.slot = s.dataset.slot;
        this.renderBoje();
        this.renderVelika();
      });
    }
    for (const c of this.el.querySelectorAll('[data-boja]')) {
      c.addEventListener('input', () => {
        if (c.dataset.boja === 'tail') this.el.querySelector('[data-rep-isti]').checked = false;
        this.readForm();
      });
    }
    this.el.querySelector('[data-rep-isti]')?.addEventListener('change', () => this.readForm());
  }

  postaviBoju(n) {
    const b = { ...this.iz.boje, [this.slot]: n };
    this.iz = cistiMojPas({ ...this.iz, boje: b });
    this.zapamti();
    this.renderBoje();
    this.rebuildDog();
  }

  async dodaj(files) {
    const slobodno = MAX_SLIKA - this.slike.length;
    if (!files.length) return;
    if (slobodno <= 0) return this.status(`Najviše ${MAX_SLIKA} fotografije. Makni jednu pa dodaj novu.`, true);
    this.status('Učitavam fotografije…');
    let greska = null;
    for (const f of files.slice(0, slobodno)) {
      if (f.type && !/^image\//.test(f.type) && !/\.hei[cf]$/i.test(f.name || '')) continue;
      try {
        this.slike.push(await ucitajSliku(f));
      } catch (e) {
        greska = e; // ostale fotografije ipak učitaj
        console.warn('Moj pas: fotografija se nije otvorila', e.detalji || '', e);
      }
    }
    if (greska && !this.slike.length) return this.status(greska.message || 'Ne mogu učitati fotografiju.', true, greska, greska.detalji);
    this.aktivna = this.slike.length - 1;
    this.renderPhotos();
    // boje odmah s fotografija, bez čekanja na prepoznavanje
    this.iz = izPalete(this.paleta(), this.iz);
    this.zapamti();
    this.fillForm();
    this.rebuildDog();
    this.status(this.gdje() ? 'Boje su uzete s fotografija. Klikni ✨ Prepoznaj psa za uši, rep i šare.' : 'Boje su uzete s fotografija. Uši, rep i šare odaberi desno.');
    if (greska) this.status(`Jedna fotografija se nije otvorila: ${greska.message} Ostale su učitane.`, true, greska, greska.detalji);
  }

  paleta() {
    return spojiPalete(this.slike.map((s) => s.paleta));
  }

  mozeAi() {
    return !!(this.racun?.signedIn && this.racun.available);
  }

  renderPhotos() {
    if (this.iz) this.renderBoje();
    const box = this.el.querySelector('.mojPasFotke');
    box.innerHTML = this.slike
      .map((s, i) => `<div class="mojPasFotka${i === this.aktivna ? ' sel' : ''}" data-i="${i}"><img src="${s.dataUrl}" alt="fotografija ${i + 1}"><button type="button" class="mojPasMakni" data-makni="${i}" title="Makni">✕</button></div>`)
      .join('') || '<div class="tiny mojPasPrazno">Još nema fotografija. Možeš i bez njih: odaberi uši, rep, šare i boje.</div>';
    box.querySelectorAll('[data-i]').forEach((d) =>
      d.addEventListener('click', (e) => {
        if (e.target.dataset.makni != null) {
          this.slike.splice(Number(e.target.dataset.makni), 1);
          this.aktivna = Math.min(this.aktivna ?? 0, this.slike.length - 1);
        } else this.aktivna = Number(d.dataset.i);
        this.renderPhotos();
      })
    );
    const ai = this.el.querySelector('[data-ai]');
    ai.disabled = !this.slike.length || !this.gdje() || this.radi;
    const pal = this.paleta();
    const pb = this.el.querySelector('[data-paleta]');
    pb.innerHTML = pal.map((p) => `<button type="button" class="mojPasChip" style="background:${hex(p.boja)}" data-c="${p.boja}" title="Postavi kao: ${esc(SLOTOVI.find((s) => s[0] === this.slot)?.[1])}"></button>`).join('');
    pb.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => this.postaviBoju(Number(b.dataset.c))));
    this.renderVelika();
  }

  renderVelika() {
    const wrap = this.el.querySelector('[data-velika-wrap]');
    const s = this.slike[this.aktivna];
    wrap.classList.toggle('hidden', !s);
    if (!s) return;
    this.el.querySelector('[data-slot-ime]').textContent = SLOTOVI.find((x) => x[0] === this.slot)?.[1] || '';
    const c = this.el.querySelector('[data-velika]');
    c.width = s.canvas.width;
    c.height = s.canvas.height;
    c.getContext('2d').drawImage(s.canvas, 0, 0);
  }

  // pipeta: prosjek malog kvadrata oko dodira (dlaka nije jednobojna)
  pipeta(e) {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * c.width);
    const y = Math.round(((e.clientY - r.top) / r.height) * c.height);
    const R = 4;
    const d = c.getContext('2d').getImageData(Math.max(0, x - R), Math.max(0, y - R), R * 2 + 1, R * 2 + 1).data;
    const s = [0, 0, 0];
    let n = 0;
    for (let i = 0; i < d.length; i += 4) {
      s[0] += d[i];
      s[1] += d[i + 1];
      s[2] += d[i + 2];
      n++;
    }
    if (n) this.postaviBoju(rgbBroj(s.map((v) => v / n)));
  }

  async prepoznaj() {
    const gdje = this.gdje();
    if (!this.slike.length || !gdje || this.radi) return;
    this.radi = true;
    this.renderPhotos();
    try {
      let r;
      if (gdje === 'uredaj') {
        this.status('📱 Pripremam prepoznavanje na tvom uređaju…');
        const ai = await prepoznajNaUredaju(
          this.slike.map((s) => s.canvas),
          (p) => this.status(`📱 Preuzimam model na tvoj uređaj (samo prvi put): ${Math.round(p * 100)} %`)
        );
        r = { pas: ai.pas, ai };
        this.renderGdje();
      } else {
        this.status('☁️ Šaljem fotografije na Cloudflare na prepoznavanje… (do 20 sekundi)');
        r = await this.racun.prepoznajPsa(this.slike.map((s) => s.dataUrl));
      }
      if (!r.pas) {
        this.status('Na fotografijama ne vidim psa. Probaj fotografiju na kojoj se vidi cijeli pas.', true);
        return;
      }
      const ime = this.iz.ime;
      this.iz = izAnalize(r.ai, this.paleta(), this.iz);
      this.iz.ime = ime; // ime ne pogađamo
      this.zapamti();
      this.fillForm();
      this.rebuildDog();
      const gdjeTxt = gdje === 'uredaj' ? 'na tvom uređaju' : 'na Cloudflareu';
      this.status(`Gotovo (${gdjeTxt})! Prepoznato: ${r.ai.pasmina || 'pas'}. Pogledaj psa gore i popravi što ne valja, pa klikni Spremi.`);
    } catch (e) {
      const savjet = gdje === 'uredaj' && this.mozeAi() ? ' Probaj „Na serveru”.' : '';
      this.status((e.message || 'Prepoznavanje nije uspjelo.') + savjet + ' Boje s fotografija su ostale, ostalo odaberi ručno.', true, e, gdje === 'uredaj' ? 'na uređaju' : 'na serveru');
    } finally {
      this.radi = false;
      this.renderPhotos();
    }
  }

  async spremi() {
    if (['ime', 'pasmina'].some((f) => !imeUredu(this.el.querySelector(`[data-f="${f}"]`).value))) {
      this.status('Odaberi drugo ime i pasminu, bez ružnih riječi i linkova.', true);
      return;
    }
    this.readForm();
    const iz = this.iz;
    if (!iz.ime || iz.ime === ZADANI_IZGLED.ime) {
      this.status('Upiši ime svog psa.', true);
      this.el.querySelector('[data-f="ime"]').focus();
      return;
    }
    spremiLokalno(iz);
    this.zaboravi();
    if (this.racun?.signedIn) {
      try {
        await this.racun.spremiMojPas(iz);
      } catch (e) {
        this.status(`Spremljeno u ovom pregledniku, ali ne i na račun: ${e.message}`, true, e);
        this.onSaved(iz);
        return;
      }
    }
    this.onSaved(iz);
    this.close();
  }

  // ------------------------------------------------------------ 3D pregled
  startPreview() {
    const canvas = this.el.querySelector('.mojPasPreview');
    if (!this.renderer) {
      try {
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      } catch {
        return;
      }
      this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      this.renderer.setSize(320, 260, false);
      this.scene = new THREE.Scene();
      this.scene.add(new THREE.HemisphereLight(0xfff1dc, 0x5a4632, 1.9));
      const sun = new THREE.DirectionalLight(0xffffff, 1.5);
      sun.position.set(3, 4, 5);
      this.scene.add(sun);
      this.cam = new THREE.PerspectiveCamera(30, 320 / 260, 0.1, 50);
      this.pivot = new THREE.Group();
      this.scene.add(this.pivot);
      let drag = null;
      canvas.addEventListener('pointerdown', (e) => (drag = e.clientX));
      window.addEventListener('pointerup', () => (drag = null));
      canvas.addEventListener('pointermove', (e) => {
        if (drag == null) return;
        this.pivot.rotation.y += (e.clientX - drag) * 0.012;
        drag = e.clientX;
      });
    }
    this.rebuildDog();
    let last = performance.now();
    const loop = (t) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      this.pivot.rotation.y += dt * 0.5;
      this.dog?.userData.update?.(dt, {});
      this.renderer.render(this.scene, this.cam);
    };
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(loop);
  }

  stopPreview() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  rebuildDog() {
    if (!this.pivot) return;
    if (this.dog) this.pivot.remove(this.dog);
    const def = mojPasDef(this.iz);
    this.dog = createDog(def, { accent: def.accent });
    this.pivot.add(this.dog);
    const s = this.iz.velicina;
    this.cam.position.set(1.9 * s, 1.2 * s, 2.6 * s);
    this.cam.lookAt(0, 0.6 * s, 0);
  }
}

