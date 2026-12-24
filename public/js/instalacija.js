// Instalacija igre: koji put vodi do ikone na ovom uređaju i kratke upute sa slikama za njega.
// Jednim klikom ide samo gdje preglednik javi `beforeinstallprompt` (Chrome, Edge, Samsung).

const UGRADEN = /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Bytedance|Snapchat|Messenger|Line\//i;

/** Preglednik unutar druge aplikacije (Facebook, Instagram…): odande se ništa ne može instalirati. */
export const uAplikaciji = (ua) => UGRADEN.test(ua);

/** Koji put instalacije vrijedi za ovaj preglednik. */
export function nacin({ ua = '', platforma = '', dodira = 0 } = {}) {
  const ios = /iPad|iPhone|iPod/.test(ua) || (platforma === 'MacIntel' && dodira > 1);
  if (ios) {
    if (uAplikaciji(ua) || !/Safari\//.test(ua)) return 'ios-aplikacija';
    if (/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|Brave/.test(ua)) return 'ios-drugi';
    if (!/iPhone|iPod/.test(ua)) return 'ipad';
    return Number(ua.match(/Version\/(\d+)/)?.[1] || 0) >= 26 ? 'iphone' : 'iphone-stari';
  }
  if (/Android/.test(ua)) {
    if (uAplikaciji(ua) || /; wv\)/.test(ua)) return 'android-aplikacija';
    if (/Firefox\//.test(ua)) return 'android-firefox';
    return /SamsungBrowser/.test(ua) ? 'samsung' : 'android';
  }
  if (/Firefox\//.test(ua)) return /Windows/.test(ua) ? 'firefox' : 'bez';
  if (/Edg\//.test(ua)) return 'edge';
  if (/Chrome\/|Chromium\//.test(ua)) return 'chrome';
  return /Macintosh/.test(ua) && /Safari\//.test(ua) ? 'mac' : 'bez';
}

/** Poveznica koja iz druge aplikacije otvori igru u pravom pregledniku. */
export function izAplikacije(put, adresa) {
  const u = new URL(adresa);
  if (u.protocol !== 'https:') return '';
  const dio = u.host + u.pathname + u.search;
  if (put === 'android-aplikacija') return `intent://${dio}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
  return put === 'ios-aplikacija' ? `x-safari-https://${dio}` : '';
}

// ------------------------------------------------------------------ slike
const crtez = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const IKONE = {
  dijeli: crtez('<path d="M12 15V3M8 6.500 12 3l4 3.500M7 10H5v11h14V10h-2"/>'),
  tocke: crtez('<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="4"/>'),
  tockeVod: crtez('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>'),
  crtice: crtez('<path d="M4 6h16M4 12h16M4 18h16"/>'),
  plus: crtez('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>'),
  instal: crtez('<path d="M12 4v9M8.500 10l3.500 3.500 3.500-3.500M4 15v5h16v-5"/>'),
  prozor: crtez('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>'),
};
const igra = '<img src="icons/icon-192.png" alt="">';

/** Prozor preglednika s istaknutim gumbom. gdje: gore | dolje */
const traka = (ikona, gdje = 'gore', sredina = false) => `<div class="insSlika ${gdje}"><div class="insStr">${igra}</div>
  <div class="insTraka ${sredina ? 'sred' : ''}">${sredina ? '' : '<i class="insAdr"></i>'}<b class="insCilj">${IKONE[ikona]}</b></div></div>`;
/** Otvoreni izbornik s istaknutim retkom. */
const izbor = (ikona, tekst) => `<div class="insSlika"><div class="insIzb"><i></i><i></i><b class="insCilj">${IKONE[ikona]}<span>${tekst}</span></b><i></i></div></div>`;
/** Gumb u potvrdi. */
const potvrda = (tekst) => `<div class="insSlika"><div class="insIzb insPotvrda">${igra}<span>Brodske šape</span><b class="insCilj">${tekst}</b></div></div>`;
/** Gotovo: ikona igre među ostalima. */
const zaslon = (racunalo = false) => `<div class="insSlika insZaslon ${racunalo ? 'rac' : ''}"><i></i><i></i><b class="insCilj">${igra}</b><i></i>${racunalo ? '' : '<i></i><i></i>'}</div>`;

const DODAJ = 'Dodaj na početni zaslon';
const DOK = 'Dodaj na Dock';
const POTVRDI_IOS = [potvrda('Dodaj'), 'Dodirni <b>Dodaj</b>. Ikona igre je na početnom zaslonu.'];
const GOTOVO = [zaslon(), 'Potvrdi. Ikona igre je na početnom zaslonu.'];
const RACUNALO = [zaslon(true), 'Potvrdi s <b>Instaliraj</b>. Igra dobije svoj prozor i ikonu.'];

/** Koraci po putu: [slika, tekst]. `prijava`: ikona ne vidi napredak iz preglednika. */
const UPUTE = {
  iphone: { uredaj: 'iPhone, Safari', prijava: true, koraci: [
    [traka('tockeVod', 'dolje'), 'Dodirni <b>⋯</b> desno od adrese, pa <b>Dijeli</b>.'],
    [izbor('plus', DODAJ), 'Povuci popis prema gore i odaberi <b>Dodaj na početni zaslon</b>.'], POTVRDI_IOS] },
  'iphone-stari': { uredaj: 'iPhone, Safari', prijava: true, koraci: [
    [traka('dijeli', 'dolje', true), 'Dodirni <b>Dijeli</b>, kvadrat sa strelicom na dnu zaslona.'],
    [izbor('plus', DODAJ), 'Povuci popis prema gore i odaberi <b>Dodaj na početni zaslon</b>.'], POTVRDI_IOS] },
  ipad: { uredaj: 'iPad, Safari', prijava: true, koraci: [
    [traka('dijeli'), 'Dodirni <b>Dijeli</b>, kvadrat sa strelicom gore desno.'],
    [izbor('plus', DODAJ), 'Odaberi <b>Dodaj na početni zaslon</b>.'], POTVRDI_IOS] },
  'ios-drugi': { uredaj: 'iPhone i iPad', prijava: true, koraci: [
    [traka('dijeli'), 'Dodirni <b>Dijeli</b>, kvadrat sa strelicom uz adresu. Ako ga nema, potraži ga u izborniku preglednika.'],
    [izbor('plus', DODAJ), 'Povuci popis prema gore i odaberi <b>Dodaj na početni zaslon</b>.'], POTVRDI_IOS] },
  'ios-aplikacija': { uredaj: 'iPhone i iPad', prijava: true, izlaz: 'Otvori u Safariju', koraci: [
    [traka('tockeVod'), 'Dodirni <b>⋯</b> u kutu zaslona.'],
    [izbor('prozor', 'Otvori u pregledniku'), 'Odaberi <b>Otvori u pregledniku</b>.'],
    [traka('dijeli', 'dolje', true), 'U Safariju opet dodirni <b>Instaliraj igru</b> i slijedi slike.']] },
  'android-aplikacija': { uredaj: 'Android', prijava: true, izlaz: 'Otvori u pregledniku', koraci: [
    [traka('tocke'), 'Dodirni <b>⋮</b> ili <b>⋯</b> u kutu zaslona.'],
    [izbor('prozor', 'Otvori u pregledniku'), 'Odaberi <b>Otvori u pregledniku</b>.'],
    [potvrda('Instaliraj'), 'Ondje opet dodirni <b>Instaliraj igru</b>.']] },
  android: { uredaj: 'Android', koraci: [
    [traka('tocke'), 'Dodirni <b>⋮</b> gore desno.'],
    [izbor('instal', DODAJ), 'Odaberi <b>Dodaj na početni zaslon</b> ili <b>Instaliraj aplikaciju</b>.'], GOTOVO] },
  'android-firefox': { uredaj: 'Android, Firefox', koraci: [
    [traka('tocke'), 'Dodirni <b>⋮</b> uz adresu.'],
    [izbor('instal', 'Instaliraj'), 'Odaberi <b>Instaliraj</b> ili <b>Dodaj na početni zaslon</b>.'], GOTOVO] },
  samsung: { uredaj: 'Samsung Internet', koraci: [
    [traka('crtice', 'dolje'), 'Dodirni <b>☰</b> dolje desno.'],
    [izbor('plus', 'Dodaj stranicu u'), 'Odaberi <b>Dodaj stranicu u</b>, pa <b>Početni zaslon</b>.'], GOTOVO] },
  chrome: { uredaj: 'Računalo, Chrome', koraci: [
    [traka('instal'), 'Klikni ikonu za instalaciju desno u adresnoj traci.'],
    [izbor('instal', 'Instaliraj stranicu kao aplikaciju'), 'Nema ikone? Otvori <b>⋮</b>, pa <b>Emitiraj, spremi i dijeli</b>, pa <b>Instaliraj</b>.'], RACUNALO] },
  edge: { uredaj: 'Računalo, Edge', koraci: [
    [traka('instal'), 'Klikni ikonu za instalaciju desno u adresnoj traci.'],
    [izbor('instal', 'Instaliraj ovu stranicu kao aplikaciju'), 'Nema ikone? Otvori <b>⋯</b>, pa <b>Aplikacije</b>, pa <b>Instaliraj</b>.'], RACUNALO] },
  firefox: { uredaj: 'Windows, Firefox', koraci: [
    [traka('instal'), 'Klikni ikonu za web-aplikacije desno u adresnoj traci.'],
    [zaslon(true), 'Potvrdi. Igra je na programskoj traci i u izborniku Start.']],
  dodatak: 'Nema ikone? Ažuriraj Firefox ili otvori igru u Chromeu ili Edgeu.' },
  mac: { uredaj: 'Mac, Safari', prijava: true, koraci: [
    [traka('dijeli'), 'Klikni <b>Dijeli</b> gore desno ili izbornik <b>Datoteka</b> na vrhu zaslona.'],
    [izbor('plus', DOK), 'Odaberi <b>Dodaj na Dock</b>.'],
    [zaslon(true), 'Klikni <b>Dodaj</b>. Ikona igre je u Docku.']],
  dodatak: 'Treba macOS Sonoma 14 ili noviji. Na starijem otvori igru u Chromeu.' },
  bez: { uredaj: '', kopiraj: true, koraci: [
    [traka('prozor'), 'Ovaj preglednik ne može instalirati igru. Kopiraj adresu i otvori je u <b>Chromeu</b> ili <b>Edgeu</b>.'],
    [potvrda('Instaliraj'), 'Ondje opet klikni <b>Instaliraj igru</b>.']] },
};
export const PUTEVI = Object.keys(UPUTE);

/** Sadržaj prozora. jednim: preglednik je ponudio instalaciju. */
export function uputeHtml(put, { jednim = false, izlaz = '' } = {}) {
  const u = UPUTE[put] || UPUTE.bez;
  const ikona = `<button type="button" class="linkBtn" data-ins="imam">Već imam ikonu igre</button>`;
  if (jednim) {
    return `<p class="insUvod">Igra dobije svoju ikonu i otvara se bez trake preglednika.</p>
      <button type="button" class="joinBtn" data-ins="odmah">Instaliraj</button>`;
  }
  return `${u.uredaj ? `<p class="insUvod">Tvoj uređaj: <b>${u.uredaj}</b></p>` : ''}
    ${u.izlaz ? '<p class="insUvod">Igra je otvorena unutar druge aplikacije, a odande se ne može instalirati. Prvo je otvori u pregledniku.</p>' : ''}
    ${u.izlaz && izlaz ? `<a class="joinBtn insIzlaz" href="${izlaz.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">${u.izlaz}</a><p class="tiny">Ako se ništa ne dogodi:</p>` : ''}
    <ol class="insKoraci">${u.koraci.map(([slika, tekst]) => `<li><div aria-hidden="true">${slika}</div><p>${tekst}</p></li>`).join('')}</ol>
    ${u.kopiraj ? `<button type="button" class="miniBtn main" data-ins="kopiraj">📋 Kopiraj adresu igre</button>` : ''}
    ${u.dodatak ? `<p class="tiny">${u.dodatak}</p>` : ''}
    ${u.prijava ? '<p class="insNapomena">👤 Igra s ikone i ova stranica ne dijele napredak na uređaju. Napravi račun i prijavi se u oboje, pa te napredak prati.</p>' : ''}
    <p class="tiny">Nazivi u tvom pregledniku mogu biti malo drukčiji.</p>
    ${u.izlaz || u.kopiraj ? '' : ikona}`;
}
