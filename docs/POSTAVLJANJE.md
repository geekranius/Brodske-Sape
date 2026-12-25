# 🛠️ Postavljanje igre

[← Natrag na početak](../README.md)

- [Iz preglednika](#najlakše-iz-preglednika-bez-instalacije)
- [Koji server odabrati](#koji-server-odabrati)
- [Kućni server](#kućni-server-jedno-računalo) i [ulazak s drugih računala](#klijent-uđi-u-igru-svako-drugo-računalo-tablet-s-tipkovnicom)
- [Igra preko interneta](#igra-preko-interneta)
- [Šapa po šapa](#šapa-po-šapa-paw-to-paw)
- [Jezici](#jezici), [spremanje](#spremanje-i-napredak) i [struktura koda](#struktura)
- [Kako predložiti izmjenu](#kako-predložiti-izmjenu)
- [Rješavanje problema](#rješavanje-problema)

## Najlakše: iz preglednika, bez instalacije

Otvori <https://brodske-sape.paw-to-paw.com>. 
1. **Upiši ime, odaberi psa i klikni „Uđi u Brod”.** Igra sama pokrene server ako ga još nema (ručno: **🏠 Moj server → ▶ Pokreni server**). Tvoja kartica postaje server. Svijet se sprema u preglednik ovog računala.
2. **📋 Kopiraj link za prijatelje** i pošalji ga. Prijatelji ga otvore (ili upišu 6-znamenkasti kod u **🔗 Kod prijatelja**) i igrate zajedno preko interneta.
3. Server radi dok ti je kartica otvorena. Sljedeći put odabereš isti svijet i kod sobe ostaje isti.
4. **💾 Izvezi / 📂 Uvezi** prenose svijet na drugo računalo. **☁️ Drive** ga sprema na tvoj Google Drive, pa ga možeš pokrenuti bilo gdje. Uvesti se može i `data/progress.json` s Node servera.

### Javni i privatni server

U **🏠 Moj server** biraš **Tko smije ući** (samo s kodom ili svi) i **Najviše igrača**. „Automatski” procijeni broj iz snage računala, a kad server počne kasniti, novi igrači pričekaju dok se ne oporavi. Javni server vide svi pod **🌍 Javni**. Na njemu su u chatu samo gotove poruke, a veza ide preko releja pa se IP adrese ne vide. Domaćin u popisu igrača (**Y**) može izbaciti igrača.

## Koji server odabrati

| | Iz preglednika | `host.mjs` | `server.mjs` |
|---|---|---|---|
| Za koga | igra s prijateljima odmah | server koji radi stalno | kućna mreža, i bez interneta |
| Računi igrača | da | da | ne, napredak je na serveru |
| Nadogradnja | sama | sama | ručno |
| Popis javnih servera | da | da | ne |

Za svaki vlastiti server vrijede [pravila iz licence](../LICENSE.md): samo službena verzija igre, server na internetu nadograđen najkasnije 14 dana nakon objave, besplatan ulaz i bez diranja reklama.

Prijava na račun radi samo na službenoj adresi igre. Stranicu s `server.mjs` poslužuje tuđe računalo, pa ondje lozinku računa nikad ne upisuj.

### Server iz konzole: `host.mjs` (Linux, macOS, Windows)

Za računalo koje samo drži server (bez otvorene kartice) postoji `host.mjs`. Treba Node 22+ i instaliran Chrome, Chromium, Edge ili Brave. Ne treba tunel ni otvaranje portova.

```bash
node host.mjs                          # svijet "Moj svijet"
node host.mjs --svijet "Kod Vedrana"   # drugi svijet, svaki ima svoj stalni kod
node host.mjs --uvoz svijet.json       # prije pokretanja uvezi izvezeni svijet ili data/progress.json
node host.mjs --javno --ime "Naš Brod" # stavi server na popis javnih servera (--privatno ga makne)
node host.mjs --najvise 10             # najviše igrača; bez toga prema snazi računala
```

Ispiše **kod sobe** i poveznicu `https://brodske-sape.paw-to-paw.com/?soba=KOD`, a prijatelji se spajaju izvana kao i na kartičin server. Kod se zapiše i u `data/konzola/kod.txt`. Napredak se sprema u `data/konzola/preglednik/` (profil headless Chromea), a kopija svijeta svakih 5 minuta i pri gašenju (Ctrl+C) u `data/konzola/svjetovi/`. Svijet ostaje vezan uz port (zadano 3077, `--port`). Drugi preglednik: `CHROME=/put/do/chrome node host.mjs`. Drugi Worker: `--cloud https://…`.

Kod igre server uzima s javne stranice (`--cloud`), pa uvijek vrti istu verziju kao igrači (novi psi, „Moj pas” i sl.). Svakih 5 minuta provjeri ima li nove verzije i sam se prebaci na nju, bez restarta. Ako netko igra, prvo pričeka da nitko nije usred igre, pohoda ili tamnice, pa minutu prije prijelaza svima pokaže odbrojavanje. Igrači se zatim automatski vrate u igru. Lokalne datoteke iz `public/` koristi samo kad javna stranica nije dostupna ili uz `--lokalno`. Sam `host.mjs` se ne nadograđuje: kad treba novi, piše u konzoli. Ondje se javi i promjena licence. Server s prestarom igrom ne može otvoriti sobu.

**Docker:** `docker compose --profile host up -d --build host`, a kod sobe je u `docker compose logs host`. Ime svijeta zadaje varijabla `SVIJET`. Za javni server u `docker-compose.yml` pod `host` dodaj `command: ["--javno", "--ime", "Naš Brod"]`.

Po želji se možeš prijaviti u **📬 Zajednicu Brodskih šapa** (novosti, nagrade, bonovi). Prijava traži potvrdu maila, za mlađe od 16 godina potvrđuje roditelj, a odjava briše sve podatke. Vidi [pravila privatnosti](../public/privatnost.html).

Sve radi na besplatnim razinama Cloudflarea i Googlea.

## Kućni server (jedno računalo)

Za igru u kućnoj mreži, i bez interneta. Upiše se samo ime, a napredak ostaje na tom računalu.

Treba samo **Node.js 18 ili noviji** → <https://nodejs.org> (LTS).

| Sustav | Pokretanje |
|---|---|
| Windows | dvoklik na **`start.bat`** |
| Linux / macOS | `./start.sh` |
| Bilo gdje | `node server.mjs` |
| Docker / NAS | `docker compose up -d --build` |

Server ispiše adrese, npr.:

```
Na ovom računalu:  http://localhost:3000
U lokalnoj mreži:  http://192.168.1.16:3000
```

Na Windowsu prvi put pokreni **`firewall.bat` kao administrator** (desni klik → *Pokreni kao administrator*) da drugi u mreži mogu ući.

## Klijent: uđi u igru (svako drugo računalo, tablet s tipkovnicom)

1. Otvori adresu koju je ispisao host (npr. `http://192.168.1.16:3000`) u Chromeu, Edgeu ili Firefoxu.
2. Upiši ime, odaberi psa i uđi. Ime i pas se pamte za idući put.
3. Isti pas može igrati više igrača, svatko sa svojim napretkom. Broj igrača ograničava `NAJVISE_IGRACA` (zadano bez granice).

Napredak se sprema na hostu, u `data/progress.json`. Na račun ga preneseš na službenoj adresi: **⚙️ Račun → Prenesi stari napredak**. Do verzije 1.84.6 ovaj je server mogao koristiti i račune; taj je napredak i dalje na računu.

## Igra preko interneta

Za igru preko interneta koristi server iz preglednika ili `host.mjs`: rade bez otvaranja portova, s računima i automatskom nadogradnjom.

I kućni server može na internet, preko Cloudflare Tunnela. Tada ga nadograđuj ručno, najkasnije 14 dana nakon nove verzije:

```powershell
winget install Cloudflare.cloudflared
cloudflared tunnel --url http://localhost:3000
```

Dobit ćeš `https://….trycloudflare.com` adresu. Pošalji je prijateljima: spajaju se s bilo koje mreže, bez otvaranja portova na ruteru. Adresa vrijedi dok `cloudflared` radi (nakon ponovnog pokretanja dobiješ novu). **Postavi lozinku servera** da ti strani ljudi ne preuzmu pse:

```powershell
$env:GAME_PASSWORD="tajna-lozinka"; node server.mjs     # PowerShell
set GAME_PASSWORD=tajna-lozinka && node server.mjs       # cmd
GAME_PASSWORD=tajna-lozinka ./start.sh                   # Linux / macOS
```

U lobbyju se tada pojavi polje „Lozinka servera”.

### Postavke servera (varijable okoline)

| Varijabla | Zadano | Opis |
|---|---|---|
| `PORT` | `3000` | port servera |
| `HOST` | `0.0.0.0` | adresa na kojoj server sluša |
| `DATA_DIR` | `./data` | gdje se spremaju napredak i veze |
| `GAME_PASSWORD` | prazno | lozinka za ulaz (preporučeno za internet) |
| `BRIDGE_ORIGINS` | `https://paw-to-paw.com,https://www.paw-to-paw.com` | web adrese koje smiju koristiti API za Šapa po šapa |

## Šapa po šapa (Paw to Paw)

Igra se povezuje s aplikacijom **Šapa po šapa**: stvarne šetnje i treninzi psa donose **kosti i XP** u igri, a aplikacija vidi napredak psa u igri.

1. U igri pritisni **P** → *Pokaži kod za povezivanje*. Dobiješ 6 znamenki koje vrijede 10 minuta.
2. U aplikaciji upiši adresu servera i kod.
3. Gotovo. Aplikacija dobije token koji vrijedi **samo za tog psa**. Vezu prekidaš u igri (P → *Prekini vezu*).

Radi na oba načina igranja:

- **Igra iz preglednika** (brodske-sape.paw-to-paw.com, 🏠 Moj server): u aplikaciju upišeš adresu `https://brodske-sape.paw-to-paw.com` i kod. Svijet u tvojoj kartici svake dvije minute pošalje sažetak napretka na Cloudflare, a nagrade iz šetnji čekaju tamo dok svijet ne otvoriš. Aplikacija vidi zadnji poslani napredak i kad je svijet zatvoren.
- **Node server** (start.bat): u aplikaciju upišeš adresu svog servera. Aplikacija na internetu (https) može se spojiti samo na server s **https** adresom, npr. preko Cloudflare Tunnela.

### API za aplikaciju

| Metoda i putanja | Opis |
|---|---|
| `GET /api/status` | ime igre, verzija, tko je online, treba li lozinka |
| `POST /api/link` `{code, xp?, pas?}` | zamijeni kod iz igre za `{token, dogId, summary, imported, mojPas}`. `xp` = ukupni XP psa u aplikaciji: prvi put se jednom pretvori u XP i kosti u igri (1 XP = 1 XP + ½ kosti, najviše 3000 XP / 1500 kostiju). `pas` = `{ime, spol:"m"\|"f", pasmina, velicina, look}` (avatar iz aplikacije); za psa `moj` na računu igra od toga napravi „Moj pas” (ako je već napravljen iz fotografija, preuzme samo ime, spol i pasminu) |
| `POST /api/xp` + token, `{xp}` | novi ukupni XP psa u aplikaciji. Na Cloudflareu (od v1.10) samo pamti najveći XP i **ne donosi nagradu** (nagrade su u `/api/aktivnosti`); Node server i dalje daje razliku kao nagradu |
| `POST /api/aktivnosti` + token, `{items:[…]}` (1–50) | **knjiga bodova (Cloudflare):** aktivnosti s dokazom. `{id, kind:"walk", start, end, dur, km, gps, pts}`, `{id, kind:"training", at, dur, reps, skill}`, `{id, kind:"skill", at, skill, title}`. Poslužitelj provjeri vrijeme (najviše 7 dana unatrag), trajanje, brzinu (≤ 10 km/h), preklapanja i dnevne granice (10 km, 5 treninga, 250 XP, 200 kostiju), km priznaje samo uz GPS (`gps:true`, `pts ≥ 10`), a nizove od 3/7/30 dana nagradi jednom. Odgovor: `{results:[{id, status:"ok"\|"dup"\|"odbijeno", razlog, xp, bones, km}], nizovi, ukupno, danas, strop, niz}`. Pravila: `cloudflare/src/knjiga.js` |
| `GET /api/knjiga` + token | stanje knjige (ukupno, danas, strop, niz) i zadnjih 30 zapisa |
| `GET /api/progress/:dogId` + `Authorization: Bearer <token>` | sažetak napretka (razina, XP, kosti, questovi, postignuća, skillovi, oprema, regije) |
| `POST /api/reward` + token, `{id, kind:"walk", km, minutes}` / `{id, kind:"training", skill, reps}` / `{id, kind:"achievement", title}` | nagrada u igri; server sam računa iznos, `id` sprječava dupliće, dnevni limit 200 kostiju / 250 XP. Na Cloudflareu prolazi iste provjere kao `/api/aktivnosti` (bez vremena i trajanja ne donosi ništa) |
| `DELETE /api/link` + token | prekini vezu |

Tokeni se čuvaju samo kao SHA-256 hash (Node: `data/bridge.json`, preglednik: D1 tablice `most_*`). Napredak bez tokena **nije** javno dostupan. API je isti na obje adrese, pa aplikacija samo mijenja adresu servera.

## Jezici

Igra je na hrvatskom (`/`) i engleskom (`/en/`). Jezik se bira na početnom ekranu ili u ⚙️ Postavkama, a prvi put igra sama predloži jezik preglednika. U istoj sobi svatko igra na svom jeziku.

Tekstovi se pišu na hrvatskom u kodu, a engleski stoji u mapi `prijevod/`. Kad dodaš novi tekst, dodaj ga i u `prijevod/en/dodano.json`; `npm test` javi ako prijevod fali. Engleske datoteke nastaju same: `server.mjs` ih prevodi pri posluživanju, a `npm run deploy:ugradeno` pri objavi. Obični `npm run deploy` objavljuje samo hrvatsku igru.

## Spremanje i napredak

Napredak svakog psa sprema se na račun, uključujući zadnji kraj i mjesto. Na kućnom serveru sprema se u `data/progress.json` na hostu. Stariji saveovi se automatski nadograđuju. Reset: obriši `data/progress.json` dok server ne radi. Prije nadogradnje igre napravi kopiju mape `data/`.

## Struktura

```
Brodske-Sape/
├─ start.bat / start.sh / firewall.bat
├─ server.mjs              Node server + WebSocket + API za Šapa po šapa (bez npm paketa)
├─ host.mjs                server s računima, sam se nadograđuje (treba Chrome)
├─ Dockerfile / Dockerfile.host / docker-compose.yml
├─ data/                   napredak i veze (ne ide u git)
└─ public/
   ├─ index.html / css / vendor/three.module.js
   └─ js/
      ├─ main.js           lobby i render petlja
      ├─ game.js           igrač, questovi, oprema, igre, jahanje, kolona, putovanje
      ├─ map.js            minimapa i velika karta
      ├─ world.js          Slavonski Brod
      ├─ poloj.js          Poloj: selo, blato, šuma, mlin, toranj
      ├─ ramarin.js        Ramarin: restoran, jezero, staje, arena, pista
      ├─ vinogorje.js      Brodsko vinogorje: vinograd, klijet, kokošinjac, šuma, vidikovac
      ├─ explore.js        rupe s blagom, zbirke, izgubljeno-nađeno
      ├─ dungeon.js / maze.js   Katakombe Tvrđave i Kukuruzni labirint (co-op zagonetke)
      ├─ pathfind.js       mreža puteva za njušku (A* oko zidova, kroz vrata)
      ├─ fences.js / golf.js / flock.js   ograde s vratima, pas-golf, stado (kokoši)
      ├─ ambient.js        trava na vjetru, leptiri, pelud
      ├─ models.js         psi, konji, koze, bikeri, avioni, oprema
      ├─ content.js        likovi, questovi, predmeti, postignuća, točke putovanja
      ├─ ui.js             HUD, dijalozi, torba, skillovi, shop, karta
      ├─ net.js / effects.js
      ├─ audio.js          zvučni motor: glasnoće, trzalica (Karplus-Strong), kratki zvukovi
      ├─ zvuk-podaci.js    zvučna karta (zona → ambijent), podloge, glazbene teme
      ├─ govor.js          šapski, izmišljeni jezik likova: glasovi likova i karta rečenica u zvuk/glas-*.mp3
      ├─ zvuk-svijeta.js   ambijent, izvori, životinje, koraci, govor likova
      ├─ glazba.js         glazba po regiji i trenutku; frazu složi unaprijed u jednu snimku
      ├─ melodije.js       napisane melodije za svaki kraj svijeta
      ├─ snimke.js         karta snimki u zvuk/pas.mp3 (lavež, zavijanje, podloge)
      ├─ zvuk-sinteza.js   lavež, zavijanje i šape izračunati uzorak po uzorak
```

## Kako predložiti izmjenu

Najlakše **iz igre**, na bilo kojem ekranu: tipka **F2** ili gumb **🐞** (u lobbyju, u gornjoj traci, uz kartu na mobitelu, u svakom prozoru i razgovoru). Odabereš vrstu (bug, ideja, izmjena, svijet/level, drugo), napišeš naslov i opis, a igra sama doda verziju, kraj, poziciju i uređaj. Prijava postaje *Issue* na GitHubu s oznakom `iz-igre`, bez GitHub računa. Mail adrese i brojevi telefona automatski se skrivaju jer su prijave javne. Igra sama složi i sliku ekrana (bez prozora prijave, chata i imena igrača); šalje se samo ako je igrač označi, a otvara je samo autor igre na `/greske.html`.

**Greške se zapisuju same.** Kad nešto pukne, igra javi grešku serveru (`/api/greske`, tablica `greske`), bez imena i osobnih podataka. Uz poruku o kvaru stoji **🐞 Prijavi grešku**: naslov, opis i tehnički podaci već su upisani, igrač samo pritisne *Pošalji*. Ista greška ne otvara novi issue dok je stari otvoren, nego se doda kao komentar. Slanje se gasi u Postavkama. Popis za autora: `/greske.html` (traži `ADMIN_KLJUC`). Tko igru drži na svom Node serveru, vidi iste greške u konzoli i u `data/greske.log`.

Isto možeš i izravno na GitHubu: otvori *Issue* po predlošku (bug, ideja, izmjena, svijet/level) ili pošalji *Pull Request*.

Za autora igre: Worker šalje prijave na GitHub kad ima tajnu `GITHUB_TOKEN` (fine-grained token samo za ovaj repo, dozvola **Issues: Read and write**). Bez nje se prijave spremaju u D1 i proslijede čim se tajna postavi (svaki dan u 3:17, ili odmah `POST /api/admin/prijedlozi.json?proslijedi=1`). Popis: `GET /api/admin/prijedlozi.json` s `ADMIN_KLJUC`. Za razvoj nikad ne koristi pravi save: pokreni testni server na drugom portu i s drugom mapom podataka (`PORT=3002 DATA_DIR=/tmp/brodske-test node server.mjs`). Pravila za razvoj su u [HANDOVER_AI.md](../HANDOVER_AI.md).

## Rješavanje problema

**Server nije dostupan** — pokreni `start.bat` i osvježi stranicu (`Ctrl+F5`).

**Prijatelji se ne mogu spojiti** — moraju biti u istoj mreži i koristiti točan IP. Port 3000 mora biti propušten kroz firewall (`firewall.bat`).

**„Kriva lozinka servera”** — pitaj hosta za `GAME_PASSWORD`.

**Crn ekran** — uključi WebGL/hardversku akceleraciju; Chrome ili Edge.

**Nema zvuka** — klikni jednom u scenu i provjeri tipku **U**.

**Port zauzet** — `set PORT=8080` pa `node server.mjs` (ili `PORT=8080 ./start.sh`).
