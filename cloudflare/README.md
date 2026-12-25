# Brodske šape na Cloudflareu (besplatno)

> Ove upute su za autora igre. [Licenca](../LICENSE.md) ne dopušta vlastitu objavu cijele igre. Za svoj server vidi [Postavljanje](../docs/POSTAVLJANJE.md#koji-server-odabrati).

Ovdje je sve što treba da igra radi s interneta, **bez plaćanja**:

| Dio | Gdje radi | Cijena |
|---|---|---|
| Igra (HTML, JS, Three.js) | Cloudflare Workers, statične datoteke iz `../public` | besplatno, bez ograničenja prometa |
| Server igre | **u pregledniku igrača** koji klikne „🏠 Moj server” | besplatno |
| Spajanje prijatelja (kod sobe) | Durable Object `Soba` u ovom Workeru (samo upoznavanje, igra ide izravno između preglednika preko WebRTC-a) | besplatna razina: 100.000 zahtjeva dnevno |
| Spremanje svijeta | preglednik (IndexedDB) + izvoz u datoteku + po želji igračev Google Drive | besplatno |
| Baza zajednice (mailovi, napredak) | Cloudflare D1 u EU | besplatna razina: 5 GB |
| Slanje mailova | Google Apps Script s tvog Gmaila | besplatno, do 100 mailova dnevno |
| TURN relej za stroge mreže (po želji) | Cloudflare Realtime TURN | ima besplatnu kvotu |

> Zašto Workers, a ne Pages? Cloudflare danas preporučuje Workers sa statičnim datotekama umjesto Pagesa. Hosting je jednako besplatan, a Durable Object i D1 žive u istom projektu, pa je sve na jednoj adresi.
> Ako ipak želiš Pages: objavi mapu `public` na Pages, ovaj Worker objavi posebno i u `public/js/config.js` upiši njegovu adresu u `cloudUrl`.

Node server (`start.bat`, `server.mjs`) je za kućnu igru bez računa. Obje verzije dijele istu jezgru igre (`public/js/hostcore.js`).

---

## 1. Jednom: Cloudflare račun i alati

1. Napravi besplatni račun na <https://dash.cloudflare.com/sign-up>.
2. Instaliraj Node.js 18+ (već ga imaš za `start.bat`).
3. U ovoj mapi (`cloudflare`):

```powershell
npm install
npx wrangler login
```

## 2. Baza zajednice (D1, u EU)

```powershell
npx wrangler d1 create brodske-sape --jurisdiction eu
```

Wrangler ispiše `database_id`. Upiši ga u `wrangler.jsonc` umjesto `00000000-...`. Zatim napravi tablicu:

```powershell
npm run baza
```

## 3. Tajne

Svaka naredba pita za vrijednost. Za `TAJNA`, `ADMIN_KLJUC` i `APPS_SCRIPT_KLJUC` upiši duge nasumične nizove (npr. iz upravitelja lozinki). Zapiši `ADMIN_KLJUC` i `APPS_SCRIPT_KLJUC`, trebat će u koraku 5.

```powershell
npx wrangler secret put TAJNA
npx wrangler secret put ADMIN_KLJUC
npx wrangler secret put APPS_SCRIPT_KLJUC
```

`APPS_SCRIPT_URL` dodaješ u koraku 5.

## 4. Objava

```powershell
npm run deploy
```

Dobiješ adresu, npr. `https://brodske-sape.geekranius.workers.dev`. To je igra. Svatko je može otvoriti i:

- kliknuti **🏠 Moj server → ▶ Pokreni server**, pa poslati prijateljima link ili 6-znamenkasti **kod sobe**,
- ili upisati prijateljev kod u **🔗 Kod prijatelja**.

Server radi dok je hostu kartica otvorena. Svijet ostaje spremljen i sljedeći put se pokreće s **istim kodom sobe**.

> **Objavljeno 18.12.2026:** <https://brodske-sape.paw-to-paw.com> (D1 `brodske-sape` u EU, tajne TAJNA, ADMIN_KLJUC i APPS_SCRIPT_KLJUC postavljene). Ta objava koristi `npm run deploy:ugradeno` (`wrangler.ugradeno.jsonc`): datoteke igre su ugrađene u sam Worker jer upload Static Assets iz Claudeove sesije ne prolazi. S tvog računala radi i obični `npm run deploy`; oba koriste istu bazu i isto ime Workera.

**Automatska objava iz GitHuba (po želji):** Cloudflare dashboard → Workers & Pages → brodske-sape → Settings → Builds → poveži repo `geekranius/brodske-sape`, Root directory `cloudflare`, Deploy command `npx wrangler deploy`. Svaki push na `main` tada objavi novu verziju.

## 5. Mailovi za potvrdu i popis igrača (Google Apps Script, besplatno)

Mailove šalje tvoj Google račun (npr. geekranius), pa nije potrebna nikakva plaćena usluga ni vlastita domena.

1. Na Google Driveu (geekranius) napravi novu Google tablicu, npr. „Brodske šape: igrači”.
2. U tablici: **Extensions → Apps Script**. Obriši sve i zalijepi sadržaj datoteke `apps-script/Kod.gs`. Spremi.
3. **Project Settings → Script properties**, dodaj:
   - `KLJUC` = isti niz kao `APPS_SCRIPT_KLJUC`
   - `WORKER_URL` = adresa iz koraka 4
   - `ADMIN_KLJUC` = isti niz kao `ADMIN_KLJUC`
4. **Deploy → New deployment → Web app**. *Execute as:* Me, *Who has access:* Anyone. Odobri dozvole (Gmail i vanjski zahtjevi). Kopiraj **Web app URL**.
5. U mapi `cloudflare`:

```powershell
npx wrangler secret put APPS_SCRIPT_URL
```

Zalijepi Web app URL. Prijava u igri sada šalje mail za potvrdu.

**Popis igrača:** u Apps Scriptu pokreni `osvjeziPopis`. List „Igrači” dobije sve potvrđene igrače s napretkom i osobnim linkom za odjavu. Za dnevno osvježavanje: **Triggers → Add trigger → osvjeziPopis → Time-driven → Day timer**.

**Obavijest svima:** napravi list „Obavijest”, u **A1** upiši naslov, u **A2** tekst (može HTML, `{ime}` i `{pas}` se zamijene). Pokreni `posaljiObavijest`. Link za odjavu se doda sam. Gmail dopušta oko 100 mailova dnevno; ako ih ima više, pokreni ponovno sutra i nastavit će gdje je stao.

Popis se može preuzeti i izravno: `https://<adresa>/api/admin/igraci.csv` uz zaglavlje `Authorization: Bearer <ADMIN_KLJUC>`.

> Umjesto Apps Scripta možeš koristiti Resend (besplatna razina, traži vlastitu domenu): `npx wrangler secret put RESEND_API_KEY` i u `wrangler.jsonc` postavi `MAIL_OD`.

## 6. Google Drive za igrače (po želji)

Da igrači mogu spremati svijet na svoj Drive, treba besplatni Google OAuth Client ID:

1. <https://console.cloud.google.com> → novi projekt „Brodske šape”.
2. **APIs & Services → Library → Google Drive API → Enable**.
3. **OAuth consent screen**: External, ime aplikacije „Brodske šape”, tvoj mail. Scope: samo `.../auth/drive.file`. Zatim **Publish app** (za `drive.file` Google ne traži dodatnu provjeru).
4. **Credentials → Create credentials → OAuth client ID → Web application**. *Authorized JavaScript origins:* adresa igre iz koraka 4.
5. Client ID upiši u `wrangler.jsonc` → `vars.GOOGLE_CLIENT_ID` i ponovno `npm run deploy`.

U lobbyju se pojavi gumb **☁️ Drive**.

## 7. TURN za stroge mreže (po želji)

Većina kućnih i mobilnih mreža spaja se izravno. Ako se nekome veza ne uspostavi (neke škole i firme), uključi Cloudflare TURN:

Cloudflare dashboard → Realtime → TURN Server → Create. Zatim:

```powershell
npx wrangler secret put TURN_KEY_ID
npx wrangler secret put TURN_KEY_API_TOKEN
```

## 8. Korisnički računi igrača (v1.7)

Svaki igrač ima račun (korisničko ime + lozinka, bez maila). Napredak svakog psa sprema se na račun u D1, pa igrač ima svoj napredak na kojem god serveru igra: u svojoj kartici, kod prijatelja preko koda sobe ili na javnom serveru. Isti pas može igrati više igrača, svatko sa svojim napretkom.

- Tablice `racuni`, `racun_sesije`, `racun_psi` su u `schema.sql` (`npm run baza` ih doda, postojeće tablice ostaju).
- Treba tajna `TAJNA` (njome se potpisuju ulaznice i „papri” lozinke). Ako se `TAJNA` promijeni, sve lozinke prestaju vrijediti.
- Server igre od igrača dobije samo potpisanu ulaznicu (vrijedi 10 min) i provjeri je na `/api/racun/provjeri`. Ime iznad psa je ime računa, pa nitko ne može ući pod tuđim imenom.
- Stari napredak (prije računa): igrač ga prenese u „⚙️ Račun → Prenesi stari napredak” (svijet u pregledniku, izvezeni svijet ili `progress.json`). Na serveru ga dobije automatski i onaj čije se ime računa podudara sa starim imenom igrača.
- Zaboravljena lozinka (računi nemaju mail):

```powershell
curl -X POST https://brodske-sape.paw-to-paw.com/api/admin/racun/lozinka -H "authorization: Bearer ADMIN_KLJUC" -H "content-type: application/json" -d "{\"ime\":\"Ana\",\"nova\":\"nova-lozinka\"}"
```

Prijava radi samo na stranici koju poslužuje ovaj Worker (`naSluzbenojAdresi` u `worker.js`), jer bi stranica s tuđeg računala mogla pročitati lozinku. Node server zato nema račune.

Napredak računa preglednik igrača, pa Worker odbija ono što nije moguće: više od 30 000 XP ili 100 000 kostiju odjednom, uz 10 000 XP i 20 000 kostiju po satu (`src/granice.js`). Odbijeno ostaje na uređaju i šalje se opet kasnije, a ono što je na računu ne mijenja se. Tablica `racun_granica` nastaje sama. Kad nova stvar u igri donosi više, povećaj granicu. Prijenos starog napretka ima samo gornju granicu, a oprema i questovi se ne provjeravaju.

## 9. Skloništa i stvarni psi (v1.28)

- Postojeća baza prije objave treba migraciju: `npx wrangler d1 execute brodske-sape --remote --file=migracije/2026-12-22-sklonista.sql`
- Popise čita cron svakih 20 minuta (`src/izvori.js`), jedan izvor najviše jednom u 3 sata. Izgled novih pasa opisuje Workers AI, najviše 250 fotografija dnevno.
- `/sklonista-admin.html` (traži `ADMIN_KLJUC`): odobravanje prijava, novi link skloništa, partneri i „Osvježi” za izvore.
- `ADMIN_MAIL` (po želji): kamo stiže obavijest o novoj prijavi skloništa.
- Prije dodavanja novog izvora provjeri `robots.txt` i pitaj sklonište za dopuštenje. Facebook ne dopušta automatsko čitanje.

## 10. „Podrži igru” preko Ko-fija (v1.32, zadano isključeno)

Ukrasi iz `PODRSKA_IDS` (`public/js/ukrasi-podaci.js`) su samo izgled. Dok tajne ispod nisu postavljene, igrači ne vide karticu „Podrži igru” i ništa se ne može platiti.

- Postojeća baza prije objave treba migracije: `npx wrangler d1 execute brodske-sape --remote --file=migracije/2026-12-22-podrska.sql`, pa isto s `migracije/2026-12-22-podrska-cijena.sql` (v1.35, pokreće se samo jednom).
1. Na Ko-fiju poveži PayPal ili Stripe, valutu postavi na EUR i u trgovini napravi četiri digitalne stavke, po jednu za svaku cijenu: „Ukras za Brodske šape” za 2 €, 3 €, 5 € i 8 €. „Pay what you want” ostavi isključeno. U opis napiši da se ukras bira u igri i da se kod iz igre upisuje u polje „Your display name” (na plaćanju nema polja za poruku).
2. Iz adrese svake stavke (`https://ko-fi.com/s/KOD`) uzmi `KOD` i složi JSON: `{"2":"KOD1","3":"KOD2","5":"KOD3","8":"KOD4"}`. Nude se samo ukrasi s cijenom koja je na popisu.
3. Ko-fi → More → API: Webhook URL je `https://brodske-sape.paw-to-paw.com/api/podrska/kofi`, a „Verification Token” je `KOFI_TOKEN`.
4. `npx wrangler secret put KOFI_PROBA` (vrijednost `1`), pa `KOFI_STAVKE` i `KOFI_TOKEN`. Kupnju tada vidi samo developerski lik. Isključuje se brisanjem `KOFI_STAVKE`; kupljeni ukrasi ostaju igračima.
5. Kupi jedan ukras i provjeri da se otključao. Zatim `npx wrangler secret delete KOFI_PROBA` otvara „Podrži igru” svima.

Uplata bez koda iz igre: kupac na mail dobije kod `DAR-…` i u igri bira ukras te cijene. Popis uplata i kodova je na `GET /api/admin/podrska` (`ADMIN_KLJUC`). Povrat: vrati novac na Ko-fiju, pa pošalji `POST /api/admin/podrska` s `{"vrati":"OZNAKA_UPLATE"}` i ukras se miče s računa.

## 11. Zahvale pokroviteljima (v1.86, zadano isključeno)

Ploča „Hvala pokroviteljima!” na Trgu i redak na ekranu učitavanja, oba s oznakom „Sponzorirano”. Popis dolazi s ove adrese, pa se promjena vidi na svim serverima bez nove verzije igre, kad igrač sljedeći put otvori igru. Bez aktivne zahvale nema ni ploče ni retka.

Prekidač je `ZAHVALE` u `wrangler.jsonc` i `wrangler.ugradeno.jsonc` (`"0"` ili `"1"`). Prije uključivanja promijeni „Bez oglasa” i „no ads” u glavnom `README.md` te `public/privatnost.html`.

Upis radi i dok je isključeno. Najviše tri zahvale prikazuju se istodobno, a tekst s adresom, kontaktom, cijenom ili pozivom na kupnju se odbija:

```bash
curl -X POST https://brodske-sape.paw-to-paw.com/api/admin/zahvale -H "authorization: Bearer ADMIN_KLJUC" -H "content-type: application/json" -d '{"ime":"Ime","tekst":"Pomaže psima iz skloništa.","tekstEn":"Helps shelter dogs.","od":"2027-01-01","do":"2027-01-31"}'
```

Isti zahtjev bez `-X POST` i `-d` vraća popis s dnevnim brojem prikaza. Broj je okviran i ne sadrži ništa o igračima. Brisanje: `{"radnja":"obrisi","id":"…"}`.

## Lokalno testiranje

```powershell
copy .dev.vars.example .dev.vars
npm run baza:lokalno
npm run dev
```

Otvori <http://localhost:8787>. S `DEV=1` odgovor na prijavu sadrži link za potvrdu (mail se lokalno ne šalje), a ispisuje se i u konzoli preglednika.

## Greške igrača (v1.27)

Prije objave jednom napravi tablicu: `npx wrangler d1 execute brodske-sape --remote --file=migracije/2026-12-22-greske.sql`. Bez nje igra i prijave rade, samo se greške ne zapisuju.

Slike ekrana uz prijave (v1.60.5) trebaju `migracije/2026-12-23-slike-prijava.sql`. Na GitHub ide samo poveznica `greske.html#slika=ID`; sliku otvara tko ima `ADMIN_KLJUC`. Brišu se nakon 60 dana, a čuva se najviše 400 zadnjih. Granice: 30 prijava na sat i 100 na dan po igraču, 500 na dan ukupno, 150 slika na dan (`worker.js`).

Popis je na `https://<adresa>/greske.html`. Upiši `ADMIN_KLJUC`; iz popisa se greška jednim gumbom otvara kao issue ili briše. Zapisi se brišu 90 dana nakon zadnjeg pojavljivanja.

## Javni serveri (v1.60.10)

Popis na naslovnici je u tablici `javni_serveri`. Prije objave jednom: `npx wrangler d1 execute brodske-sape --remote --file=migracije/2026-12-23-javni-serveri.sql`. Treba i TURN (7. korak): veza s javnim serverom ide samo preko releja, da se ne vide IP adrese. Bez TURN-a server ne može biti javan. Promet releja je besplatan do 1000 GB mjesečno, poslije 0,05 $ po GB.

- Domaćin se javlja svake 2 minute, a tko utihne 5 minuta nestaje s popisa. Najviše 3 javna servera s iste mreže i 20 ukupno (`src/serveri.js`).
- `NAJMANJI_SERVER` u `worker.js`: domaćin sa starijom igrom ne može otvoriti sobu. Licenca mu daje 14 dana, pa ovdje upiši verziju koja je vani barem toliko.
- `KONZOLA` u `worker.js` i `host.mjs` povećaj zajedno kad se promijeni `host.mjs`, a `LICENCA` kad se promijeni `LICENSE.md`. Server to javi domaćinu.
- `{"kod":"ABC234","blokiran":true}` na istu adresu kao dolje zatvara sobu i ne da joj da se opet otvori (`false` je pusti). Tko je već spojen, ostaje dok ne izađe, a domaćin može otvoriti novi svijet s drugim kodom.
- Autor igre može server staviti stalno na naslovnicu (`stalno`), zadati mu ime (`naziv`) ili ga maknuti (`skriven`):

```powershell
curl -X POST https://brodske-sape.paw-to-paw.com/api/admin/serveri -H "authorization: Bearer ADMIN_KLJUC" -H "content-type: application/json" -d "{\"kod\":\"ABC234\",\"skriven\":true}"
```
