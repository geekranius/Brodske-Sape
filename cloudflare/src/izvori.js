// Skloništa čiji se popis pasa sam čita s njihove javne stranice (Dolina skloništa).
// Svaki izvor ima popis(dohvati) koji vrati pse; ostalo (baza, slike, izgled) radi sklonista.js.
// Čitamo samo javne stranice čiji robots.txt to dopušta, nekoliko puta dnevno, uz jasno ime čitača.
// Broj čipa i podatke o ljudima ne uzimamo.

const DEK = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', scaron: 'š', Scaron: 'Š' };
export const tekst = (s) => String(s || '')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (m, d, h, i) => (d ? String.fromCodePoint(+d) : h ? String.fromCodePoint(parseInt(h, 16)) : DEK[i] ?? m))
  .replace(/\s+/g, ' ')
  .trim();

/** Ime smije u „Moj pas”: slova, brojke, razmak, točka i crtica, najviše 16 znakova. */
export const imePsa = (s) => tekst(s).replace(/[^\p{L}\p{N} .-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 16).trim();

const DUM = 'https://www.dumovec.hr/o-nama/udomljavanje-kucnih-ljubimaca/udomljavanje-zivotinja/';
/** Jedna stranica popisa azila Dumovec. */
export function dumovecStranica(h, godina) {
  const psi = [];
  const od = h.indexOf('class="nz-grid"');
  h = od < 0 ? '' : h.slice(od, h.indexOf('</main>', od) + 1 || undefined); // ostatak stranice ne treba čitati
  for (const k of h.split('<a class="nz-card"').slice(1)) {
    const url = k.match(/^[^>]*href="(https:\/\/www\.dumovec\.hr\/nase-zivotinje\/([^/"]+)\/)"/);
    const ime = imePsa(k.match(/class="nz-card-line ime">\s*<strong>([\s\S]*?)<\/strong>/)?.[1]);
    if (!url || !ime) continue;
    const red = (n) => tekst(k.match(new RegExp(`<strong>${n}:</strong>([^<]*)`))?.[1]);
    const starost = parseInt(red('Starost'), 10);
    const slika = k.match(/<img[^>]*\ssrc="(https:\/\/www\.dumovec\.hr\/wp-content\/uploads\/[^"]+\.(?:jpe?g|png|webp))"/i);
    const dolazak = red('Datum dolaska');
    psi.push({
      izvorId: url[2], url: url[1], ime, slikaUrl: slika?.[1] || null,
      spol: red('Spol').startsWith('Ž') ? 'ženka' : 'muško',
      pasmina: red('Pasmina').toLowerCase().replace(/^(križani|kr\.) /, 'mješanac, ').replace(/^križanac$/, 'mješanac').slice(0, 30).trim(),
      godina: Number.isFinite(starost) ? godina - starost : null,
      opis: dolazak ? `U azilu od ${dolazak}` : '',
    });
  }
  const str = [...h.matchAll(/class="page-numbers"[^>]*>(\d+)</g)].map((m) => +m[1]);
  return { psi, stranica: Math.max(1, ...str) };
}

/** Objave kategorije „životinje” na stranici Komunalca (WordPress JSON). */
export function komunalacObjave(l) {
  return l.map((p) => {
    const m = p._embedded?.['wp:featuredmedia']?.[0];
    const v = m?.media_details?.sizes?.medium_large?.source_url || m?.source_url || '';
    return {
      izvorId: String(p.id), ime: imePsa(p.title?.rendered), opis: tekst(p.content?.rendered).slice(0, 600),
      url: 'https://www.komunalac-sb.hr/page/662/6', slikaUrl: v.startsWith('https://www.komunalac-sb.hr/wp-content/') ? v : null,
      spol: null, pasmina: null, godina: null,
    };
  }).filter((p) => p.ime);
}

export const IZVORI = {
  'komunalac-brod': {
    skloniste: {
      ime: 'Sretna šapica', mjesto: 'Slavonski Brod', boja: '#ff8a5c',
      opis: 'Sklonište za napuštene životinje „Sretna šapica” vodi Komunalac Slavonski Brod. Pomoći možeš i donacijom hrane te igračaka za pse.',
      web: 'https://www.komunalac-sb.hr/page/662/6', tel: '099 311 5877', posjeti: 'uz najavu, pon–pet 7–19, sub–ned 7–12',
    },
    async popis(dohvati) {
      const r = await dohvati('https://www.komunalac-sb.hr/wp-json/wp/v2/posts?categories=6&per_page=100&_embed');
      return komunalacObjave(await r.json());
    },
  },
  'azil-dumovec': {
    skloniste: {
      ime: 'Azil Dumovec', mjesto: 'Zagreb', boja: '#4aa3b8',
      opis: 'Sklonište za nezbrinute životinje Grada Zagreba u Dumovcu, u sastavu Zoološkog vrta grada Zagreba.',
      web: 'https://www.dumovec.hr/', tel: '01 2008 354', mail: 'info@dumovec.hr',
      iban: 'HR9223600001501426697', primatelj: 'Sklonište za nezbrinute životinje Grada Zagreba', donirajUrl: 'https://www.dumovec.hr/doniraj/',
    },
    async popis(dohvati) {
      const godina = new Date().getFullYear();
      const psi = [];
      for (let i = 1, n = 1; i <= n && i <= 20; i++) {
        const s = dumovecStranica(await (await dohvati(`${DUM}${i > 1 ? `page/${i}/` : ''}?nz_vrsta=13`)).text(), godina);
        if (!s.psi.length) throw new Error(`prazna stranica ${i}`);
        psi.push(...s.psi);
        n = Math.max(n, s.stranica);
      }
      return psi;
    },
  },
};

// Pse objavljuje samo na Facebooku, koji ne dopušta automatsko čitanje: sklonište (ili autor igre)
// ih upisuje na stranici skloništa. Do tada je ovdje samo kontakt.
IZVORI['azil-virovitica'] = {
  skloniste: {
    ime: 'Sklonište Virovitica', mjesto: 'Virovitica', boja: '#8a6bd0',
    opis: 'Sklonište za životinje Virovitica, u sklopu veterinarske prakse Feliks. Pse koji traže dom objavljuju na svojoj Facebook stranici.',
    web: 'https://www.facebook.com/sklonistezazivotinje.virovitica/', tel: '099 306 5375',
  },
};

const BIJEL = { tijelo: 'white', njuska: 'white', celo: 'white', prsa: 'white', sape: 'white', ledja: 'white', usi: 'white' };
const KREM = { tijelo: 'cream', njuska: 'cream', celo: 'cream', prsa: 'cream', sape: 'cream', ledja: 'cream', usi: 'cream' };
/** Boje psa koje je model krivo pročitao s fotografije, ispravljene ručno (po id-u na stranici skloništa). */
export const RUCNO = {
  lea: { ...KREM, njuska: 'dark grey', usi: 'tan' },
  brut: { ...BIJEL, usi: 'silver', ledja: 'silver' },
  conan: BIJEL,
  'grof-3': BIJEL,
  zvonko: { ...BIJEL, usi: 'cream' },
  'sime-3': KREM,
  aria: { ...KREM, tijelo: 'yellow', ledja: 'yellow', usi: 'yellow', celo: 'yellow' },
  'cliff-2': { ...KREM, tijelo: 'yellow', ledja: 'yellow', njuska: 'dark grey', celo: 'yellow', usi: 'dark grey' },
  romi: { ...BIJEL, ledja: 'black', usi: 'black', celo: 'black' },
};
