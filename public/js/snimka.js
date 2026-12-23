// Slika ekrana za prijavu greške: 3D prizor i sve što je preko njega (traka, razgovor, prozori),
// onako kako je igrač vidio, ali bez prozora prijave, chata, imena igrača, kodova i upisanih podataka.
// Slika nastaje na uređaju. Šalje se tek kad igrač to označi u prijavi (report.js).
import { redact } from './greske.js';
import { prikazKarte } from './map.js';
import { SLIKA_PRIJAVE_MAX } from './sklonista-podaci.js';

const NAJDUZA = 1280; // piksela
const CEKAJ_MS = 6000;

// ne pripada na sliku: prijava, tuđe poruke i imena, kodovi, fotografije s uređaja
const PRESKOCI = '#scene, #reportModal, .greskaTraka, #chatWrap, #recentWrap, #roomCode, #worldSelect, .pawCode, .skKod, .mojPasFotke, .mojPasVelika, .hidden, script, style, link, noscript, iframe, video, audio';
const BEZ_VRIJEDNOSTI = /^(?:checkbox|radio|range|button|submit|color)$/; // ostala polja se prazne

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Vraća funkciju koja u tekstu skriva zadana imena, mailove, telefone i kodove. */
export function skrivac(imena = []) {
  const l = [...new Set(imena.map((x) => String(x || '').trim()).filter((x) => x.length > 1))].sort((a, b) => b.length - a.length);
  const re = l.length ? new RegExp(`(^|[^\\p{L}\\p{N}])(?:${l.map(escRe).join('|')})(?=$|[^\\p{L}\\p{N}])`, 'giu') : null;
  return (t) => {
    let s = redact(t).replace(/\b(?:SAPA|DAR)-[A-Z0-9]{4,}/g, '•••');
    if (re) s = s.replace(re, '$1•••');
    // znakovi koji u XML-u nisu dopušteni srušili bi cijelu sliku
    return s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '');
  };
}

function platno(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// slika ili platno iz igre postaje ugrađena slika, jer slika ekrana ne smije ništa skidati s mreže
function uSliku(el, mjerilo) {
  const w = el.clientWidth;
  const h = el.clientHeight;
  if (!w || !h) return '';
  if (el.tagName === 'IMG' && el.src.startsWith('data:')) return el.src;
  try {
    const c = platno(w * mjerilo, h * mjerilo);
    c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  } catch {
    return ''; // slika s druge adrese ili se još nije učitala
  }
}

function prepisi(cvor, skrij, mjerilo) {
  if (cvor.nodeType === 3) return document.createTextNode(skrij(cvor.data));
  if (cvor.nodeType !== 1 || cvor.matches(PRESKOCI)) return null;
  const ime = cvor.localName;
  if (ime === 'canvas' || ime === 'img') {
    const n = document.createElement('img');
    for (const a of ['id', 'class', 'style']) if (cvor.hasAttribute(a)) n.setAttribute(a, cvor.getAttribute(a));
    n.style.width = `${cvor.offsetWidth}px`;
    n.style.height = `${cvor.offsetHeight}px`;
    const src = uSliku(cvor, mjerilo);
    if (src) n.src = src;
    else n.style.visibility = 'hidden';
    return n;
  }
  const n = cvor.cloneNode(false);
  if (ime === 'textarea') return n;
  if (ime === 'input') {
    if (!BEZ_VRIJEDNOSTI.test(cvor.type)) n.removeAttribute('value');
    else n.setAttribute('value', cvor.value);
    n.toggleAttribute('checked', cvor.checked);
    return n;
  }
  if (ime === 'option') n.toggleAttribute('selected', cvor.selected);
  const x = cvor.scrollLeft;
  const y = cvor.scrollTop;
  for (const d of cvor.childNodes) {
    const k = prepisi(d, skrij, mjerilo);
    if (!k) continue;
    // prozor pomaknut prema dolje: na slici se vidi isti dio
    if ((x || y) && k.style) k.style.translate = `${-x}px ${-y}px`;
    n.appendChild(k);
  }
  return n;
}

// ------------------------------------------------------------ stilovi (jednom po otvaranju igre)
let stil = null;
async function stilovi() {
  const pravila = [];
  const slova = [];
  for (const l of document.styleSheets) {
    let r = [];
    try {
      r = l.cssRules;
    } catch {
      /* stil s druge adrese */
    }
    for (const p of r) {
      if (p.type !== 5) pravila.push(p.cssText);
      else slova.push({ css: p.cssText, baza: l.href || location.href });
    }
  }
  const ugradena = await Promise.all(
    slova.map(async ({ css, baza }) => {
      const u = css.match(/url\(["']?([^"')]+)["']?\)/)?.[1];
      if (!u) return '';
      try {
        const b = await (await fetch(new URL(u, baza))).blob();
        const d = await new Promise((ok, ne) => {
          const f = new FileReader();
          f.onload = () => ok(f.result);
          f.onerror = ne;
          f.readAsDataURL(b);
        });
        return css.replace(/url\([^)]*\)/, `url(${d})`);
      } catch {
        return ''; // bez ovih slova slika koristi obična
      }
    })
  );
  return `${ugradena.join('\n')}\n${pravila.join('\n')}\nbody{background:none !important; margin:0 !important}\n*,*::before,*::after{animation:none !important; transition:none !important; caret-color:transparent !important}`;
}

function ucitaj(src) {
  return new Promise((ok, ne) => {
    const i = new Image();
    const t = setTimeout(() => ne(new Error('predugo')), CEKAJ_MS);
    i.onload = () => (clearTimeout(t), ok(i));
    i.onerror = () => (clearTimeout(t), ne(new Error('sučelje se ne da nacrtati')));
    i.src = src;
  });
}

/**
 * Zapamti što je sada na ekranu. Radi odmah (bez čekanja), da uhvati baš taj trenutak;
 * gotovu sliku složi tek uJpeg(). crtaj = nacrta 3D prizor, igra = Game ili null.
 */
export function snimi({ scena, crtaj, igra = null, ui = null, imena = [] }) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const mjerilo = Math.min(NAJDUZA / Math.max(w, h), Math.max(1, window.devicePixelRatio || 1));
  const s = { w, h, mjerilo, svijet: platno(w * mjerilo, h * mjerilo), tijelo: null, korijen: null };
  const plocice = [...(igra?.remotes?.values() || [])].map((r) => r.mesh?.userData.tag).filter((t) => t?.visible);
  const karta = () => {
    if (!igra || igra.disposed) return;
    igra.drawMinimap?.();
    if (document.querySelector('#mapModal:not(.hidden)')) ui?.drawMapCanvas?.();
  };
  try {
    for (const t of plocice) t.visible = false;
    crtaj();
    s.svijet.getContext('2d').drawImage(scena, 0, 0, s.svijet.width, s.svijet.height);
  } catch {
    /* crtanje je možda baš ono što je puklo: ostaje sučelje */
  } finally {
    for (const t of plocice) t.visible = true;
  }
  try {
    prikazKarte.imena = false;
    karta();
    s.tijelo = prepisi(document.body, skrivac(imena), mjerilo);
    const d = document.documentElement;
    s.korijen = { stil: d.getAttribute('style') || '', klase: d.className };
  } catch {
    s.tijelo = null;
  } finally {
    prikazKarte.imena = true;
    try {
      karta();
    } catch {
      /* iduća slika igre je ionako nacrta ponovno */
    }
  }
  return s;
}

async function sucelje(s) {
  stil ||= stilovi().catch((e) => ((stil = null), Promise.reject(e)));
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', s.w);
  svg.setAttribute('height', s.h);
  if (s.korijen.stil) svg.setAttribute('style', s.korijen.stil);
  if (s.korijen.klase) svg.setAttribute('class', s.korijen.klase);
  const css = document.createElementNS(NS, 'style');
  css.textContent = await stil;
  const okvir = document.createElementNS(NS, 'foreignObject');
  okvir.setAttribute('width', '100%');
  okvir.setAttribute('height', '100%');
  okvir.appendChild(s.tijelo);
  svg.append(css, okvir);
  // adresa „data:”: s adresom „blob:” preglednik ne da pročitati gotovu sliku
  return ucitaj(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`);
}

function sazmi(c) {
  for (let i = 0; i < 4; i++) {
    for (const q of [0.82, 0.68, 0.5]) {
      const d = c.toDataURL('image/jpeg', q);
      if (d.length <= SLIKA_PRIJAVE_MAX) return d;
    }
    const m = platno(c.width * 0.75, c.height * 0.75);
    m.getContext('2d').drawImage(c, 0, 0, m.width, m.height);
    c = m;
  }
  return '';
}

/** Gotova slika (JPEG kao data URL) ili '' ako preglednik to ne dopušta. */
export async function uJpeg(s) {
  const slozi = (sloj) => {
    const c = platno(s.svijet.width, s.svijet.height);
    const x = c.getContext('2d');
    x.fillStyle = '#1b1712';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(s.svijet, 0, 0);
    if (sloj) x.drawImage(sloj, 0, 0, c.width, c.height);
    return sazmi(c);
  };
  if (s.tijelo) {
    try {
      return slozi(await sucelje(s));
    } catch {
      /* stariji Safari ne da pročitati sučelje: ostaje slika svijeta */
    }
  }
  try {
    return slozi(null);
  } catch {
    return '';
  }
}
