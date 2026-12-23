# 🐾 Brodske šape

**Besplatna 3D multiplayer avantura za djecu i obitelj, u Slavonskom Brodu, Polju i na Ranču Ramarin.** Ti si pas. Istraži grad, rješavaj questove, igraj polojske igre i provozi se u bikerskoj koloni do ranča s konjima, kozama i travnatom pistom 08/26.

Igra radi kao stare LAN igre: **jedno računalo je host (server)**, a svi ostali se spoje **iz preglednika**, bez instalacije. Ne treba internet za igru u kućnoj mreži: Three.js je u `public/vendor`, nema vanjskih modela, tekstura ni zvukova jer je sve proceduralno.

> **Licenca:** igra je besplatna za igranje i hostanje za vlastitu zabavu. Komercijalna ili bilo koja druga upotreba i forkanje nisu dopušteni bez pitanja autora. Prijedlozi novih svjetova, questova i ispravaka su dobrodošli. Vidi [LICENSE.md](LICENSE.md).

---

## 0. Najlakše: igraj iz preglednika, bez instalacije

Kad je igra objavljena na Cloudflareu (upute u [cloudflare/README.md](cloudflare/README.md)), dovoljno je otvoriti njezinu adresu:

1. **Upiši ime, odaberi psa i klikni „Uđi u Brod”.** Igra sama pokrene server ako ga još nema (ručno: **🏠 Moj server → ▶ Pokreni server**). Tvoja kartica postaje server. Svijet se sprema u preglednik ovog računala.
2. **📋 Kopiraj link za prijatelje** i pošalji ga. Prijatelji ga otvore (ili upišu 6-znamenkasti kod u **🔗 Kod prijatelja**) i igrate zajedno preko interneta.
3. Server radi dok ti je kartica otvorena. Sljedeći put odabereš isti svijet i kod sobe ostaje isti.
4. **💾 Izvezi / 📂 Uvezi** prenose svijet na drugo računalo. **☁️ Drive** ga sprema na tvoj Google Drive, pa ga možeš pokrenuti bilo gdje. Uvesti se može i `data/progress.json` s Node servera.

### Javni i privatni server

U **🏠 Moj server** biraš **Tko smije ući** (samo s kodom ili svi) i **Najviše igrača**. „Automatski” procijeni broj iz snage računala, a kad server počne kasniti, novi igrači pričekaju dok se ne oporavi. Javni server vide svi pod **🌍 Javni**. Na njemu su u chatu samo gotove poruke, a veza ide preko releja pa se IP adrese ne vide. Domaćin u popisu igrača (**Y**) može izbaciti igrača.

### Isti javni server iz konzole (Linux, macOS, Windows)

Za računalo koje samo drži server (bez otvorene kartice) postoji `host.mjs`. Treba Node 22+ i instaliran Chrome, Chromium, Edge ili Brave. Ne treba tunel ni otvaranje portova.

```bash
node host.mjs                          # svijet "Moj svijet"
node host.mjs --svijet "Kod Vedrana"   # drugi svijet, svaki ima svoj stalni kod
node host.mjs --uvoz svijet.json       # prije pokretanja uvezi izvezeni svijet ili data/progress.json
node host.mjs --javno --ime "Naš Brod" # stavi server na popis javnih servera (--privatno ga makne)
node host.mjs --najvise 10             # najviše igrača; bez toga prema snazi računala
```

Ispiše **kod sobe** i poveznicu `https://brodske-sape.paw-to-paw.com/?soba=KOD`, a prijatelji se spajaju izvana kao i na kartičin server. Kod se zapiše i u `data/konzola/kod.txt`. Napredak se sprema u `data/konzola/preglednik/` (profil headless Chromea), a kopija svijeta svakih 5 minuta i pri gašenju (Ctrl+C) u `data/konzola/svjetovi/`. Svijet ostaje vezan uz port (zadano 3077, `--port`). Drugi preglednik: `CHROME=/put/do/chrome node host.mjs`. Drugi Worker: `--cloud https://…`.

Kod igre server uzima s javne stranice (`--cloud`), pa uvijek vrti istu verziju kao igrači (novi psi, „Moj pas” i sl.). Svakih 5 minuta provjeri ima li nove verzije i, čim nitko ne igra, spremi svijet i sam se prebaci na nju, bez restarta. Lokalne datoteke iz `public/` koristi samo kad javna stranica nije dostupna ili uz `--lokalno`.

Po želji se možeš prijaviti u **📬 Zajednicu Brodskih šapa** (novosti, nagrade, bonovi). Prijava traži potvrdu maila, za mlađe od 16 godina potvrđuje roditelj, a odjava briše sve podatke. Vidi [pravila privatnosti](public/privatnost.html).

Sve radi na besplatnim razinama Cloudflarea i Googlea.

## 1. Host: pokreni server (jedno računalo)

Treba samo **Node.js 18 ili noviji** → <https://nodejs.org> (LTS).

| Sustav | Pokretanje |
|---|---|
| Windows | dvoklik na **`start.bat`** |
| Linux / macOS | `./start.sh` |
| Bilo gdje | `node server.mjs` |
| Docker / NAS / VPS | `docker compose up -d --build` |

Server ispiše adrese, npr.:

```
Na ovom računalu:  http://localhost:3000
U lokalnoj mreži:  http://192.168.1.16:3000
```

Na Windowsu prvi put pokreni **`firewall.bat` kao administrator** (desni klik → *Pokreni kao administrator*) da drugi u mreži mogu ući.

## 2. Klijent: uđi u igru (svako drugo računalo, tablet s tipkovnicom)

1. Otvori adresu koju je ispisao host (npr. `http://192.168.1.16:3000`) u Chromeu, Edgeu ili Firefoxu.
2. Upiši ime, odaberi psa i uđi. Ime i pas se pamte za idući put.
3. Do 5 igrača istovremeno, svaki sa svojim psom.

Napredak (kosti, razina, questovi, oprema, poslastice, skillovi **i mjesto gdje si stao**) sprema se **na hostu**, po psu, u `data/progress.json`.

## 3. Igra preko interneta

Najlakše, bez otvaranja portova, je Cloudflare Tunnel:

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

---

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

---

## Jezici

Igra je na hrvatskom (`/`) i engleskom (`/en/`). Jezik se bira na početnom ekranu ili u ⚙️ Postavkama, a prvi put igra sama predloži jezik preglednika. U istoj sobi svatko igra na svom jeziku.

Tekstovi se pišu na hrvatskom u kodu, a engleski stoji u mapi `prijevod/`. Kad dodaš novi tekst, dodaj ga i u `prijevod/en/dodano.json`; `npm test` javi ako prijevod fali. Engleske datoteke nastaju same: `server.mjs` ih prevodi pri posluživanju, a `npm run deploy:ugradeno` pri objavi. Obični `npm run deploy` objavljuje samo hrvatsku igru.

## Psi

| Pas | Pasmina | Dob | Posebnost |
|---|---|---|---|
| **Roxy** | Sibirski husky | 9 mjeseci | najbrža |
| **Mo** | Belgijski ovčar | 12 godina | najbolji njuh |
| **Koda** | Belgijaner / mješanac | 2 godine | najviši skok |
| **Rexe** | Njemački ovčar | 3 godine | izdržljiva |
| **Balto** | Haski mješanac | 1 godina i 8 mjeseci | najbolji plivač, izdržljiv |
| **Moj pas** 📸 | tvoj pas | — | napravljen iz tvojih fotografija, uravnotežen |

### Moj pas (pas iz fotografija)

U odabiru psa klikni **📸 Moj pas**, dodaj 1 do 3 fotografije svog psa i igra napravi lika u istom stilu kao ostali psi:

- **Boje** uzima preglednik izravno s fotografija (bez interneta). Svaku boju možeš i sam uzeti dodirom na fotografiju.
- **✨ Prepoznaj psa** prepozna uši, rep, šare, lice, veličinu i pasminu. Igrač uvijek vidi gdje se to radi i sam bira:
  - **📱 Na ovom uređaju** (zadano kad je uređaj dovoljno jak, radi i bez računa): model CLIP ViT-B/32 (MIT) u pregledniku preko Transformers.js (Apache 2.0). Fotografije ne napuštaju uređaj. Prvi put se preuzme ~90 MB (jsDelivr i Hugging Face, besplatno), poslije prepoznavanje traje oko sekunde. Opisi su unaprijed izračunati u `public/js/mojpas-clip.json` (`scripts/mojpas-clip.mjs`).
  - **☁️ Na serveru** (s prijavljenim računom, za slabije uređaje): Cloudflare Workers AI, model Mistral Small 3.1 (Apache 2.0), besplatnih 10 000 neurona dnevno. Fotografije se jednom pošalju i odmah zaborave.
- Sve se može popraviti ručno (uši, rep, šare, veličina, dlaka, njuška, boje), a pas se okreće u 3D pregledu.
- Opis psa (ne fotografije) sprema se na račun (u napredak psa „moj”) i u preglednik. Drugi igrači vide tvog psa onakvog kakvog si ga napravio/la.
- Ograničenja za server: 12 prepoznavanja po računu i 120 za sve igrače dnevno, pa besplatna kvota Workers AI nikad ne prelazi. Na uređaju nema ograničenja.

---

## Upravljanje

| Tipka | Radnja |
|---|---|
| **W A S D** | kretanje |
| **Miš** | kamera (klik u scenu; **Esc** oslobađa miš) |
| **Shift** | sprint |
| **Space** | skok: preskače niske ograde i živice (uz vještinu **Akrobat** i drugi skok u zraku) |
| **E** | razgovor / pretraži / otvori škrinju / **kopaj** / pokupi izgubljenu stvar / uzjaši ili sjaši konja |
| **1–9** | odgovor u razgovoru (E = istaknuti odgovor) |
| **F** | njuškaj: trag do sljedećeg cilja **questa koji pratiš**, skrivene rupe s blagom i izgubljene stvari u blizini |
| **R** | promijeni quest koji pratiš (ili klikni quest u kutiji „Tvoj put”) |
| **T** | velika karta i **brzo putovanje** u otkrivena mjesta i krajeve (na svojoj parceli u Divljini: kopanje zemlje, a kartu otvara **M**) |
| **B** | laj (plaši sjene i koze) |
| **1–9** | Divljina: donja traka, običnim brojevima iznad slova. **1** su šapice (zadano Auto: pas sam bira), **2–9** moći i hrana, **0** izrada. Na svom gradilištu i dok gradiš to je traka za gradnju: **2–8** dijelovi, **9** hrana, a gumb ⇄ (prva tipka desno od nule) mijenja trake. Drži tipku, dodir ili desni klik na traci: izbor za to mjesto. Dok gradiš: klik ili **E** postavi, desni klik ili **X** sruši, **R** okreni, **Q**/**Z** visina, **M** materijal |
| **G** | Divljina: izrada i svi dijelovi za traku |
| **I** | torba (oprema i zbroj statsa) |
| **C** | **osobine psa**: atributi, bodovi po razini i odakle dolazi svaki bonus |
| **K** | skill stablo |
| **Q** | dnevnik: glavna priča, dnevni zadaci, questovi po krajevima („Prati ovaj quest”) |
| **1–5** | moći psa: četiri mjesta na traci i velika moć tvog psa (u Divljini su na donjoj traci, na mjestima 2–9) |
| **Drži B** (🎭 na mobitelu) | kotačić pokreta: pozdravi, salto, ples, stani na dvije noge i još 17 (vide ih i drugi); **E** u kotačiću otvara sve pokrete i uređivanje |
| **6–0** | prvih pet pokreta s kotačića |
| **X** | **napredak**: staza nagrada, moći, majstorstva i slava, zvijezde |
| **L** | ljubimica Mrvica: pozovi je ili je pošalji na odmor (nakon glavne priče) |
| **P** | poveži sa Šapa po šapa |
| **Tab** | postignuća |
| **H** | pomoć |
| **M** | velika karta |
| **Y** | igrači na serveru: gdje su i teleport do njih (u krajeve koji su i tebi otključani) |
| **U** | zvuk uključi / isključi |
| **O** | postavke: grafika, cijeli zaslon, dodirne kontrole, osjetljivost, gamepad, instalacija, **sučelje (HUD)** |
| **V** | sakrij ili vrati cijelo sučelje (na mobitelu ☰ → Sakrij sučelje, a 👁 ga vraća) |
| **Enter** | chat |
| Kotačić | zoom |

### Gamepad (Xbox, PlayStation, Steam Deck)

Uključi kontroler i pritisni bilo koju tipku. Lijeva palica: kretanje. Desna palica: kamera. **RT** ili klik lijeve palice: trk.
**A** skok (u razgovoru: odaberi), **B** laj (u izborniku: natrag), **X** radnja E, **Y** njuh, **LB** sljedeći quest koji pratiš, **RB** ljubimica,
**Back** karta, **Start** postavke, križ: dnevnik, torba, skillovi, osobine. **LT** izrada i gradnja u Divljini, **R3** sruši dio u gradnji.

### Mobitel, tablet, cijeli zaslon i instalacija

- Na mobitelu i tabletu igra sama pali **dodirne kontrole**: lijevi palac vozi psa (joystick se pojavi gdje dotakneš), desni prst okreće kameru, dva prsta zumiraju. Gumbi: skok, radnja, njuh, laj, trk. Gornji red: torba, questovi, karta, chat i **☰**, u kojem je sve ostalo, chat, postavke. U postavkama (**O**) ih možeš uključiti i isključiti.
- **⛶** na početnom ekranu ili u ☰ prebacuje u cijeli zaslon (na mobitelu se zaključa u položeno).
- **Instalacija kroz preglednik:** gumb **📲 Instaliraj** u lobbyju ili postavkama. Na Androidu, Windowsu, Chromebooku i Steam Decku (Chrome/Edge) dobiješ ikonu na početnom zaslonu i igru bez trake preglednika. Na iPhoneu i iPadu: Safari → Dijeli → **Dodaj na početni zaslon**.
- **Kvaliteta slike** (niska, srednja, visoka, ultra) u postavkama, sa ⭐ prijedlogom za taj uređaj: niska gasi sjene i travu za slabije uređaje, visoka ima reljef, prava pročelja i prirodnije ljude, ultra je za računala s jačom grafičkom karticom (krzno, ljudi s pravim licem, kosom i odjećom, reljef kamena i crijepa, odrazi, sunčeve zrake). **Oštrina slike** ubrzava igru na velikim zaslonima.
- **Vrijeme**: povremeni kratki pljusak i duga nakon njega (`public/js/oborine.js`), po zidnom satu pa ga svi igrači vide isto. Ne pada na Papuku ni u podzemlju. Postavka „uvijek dan” gasi i kišu.
- **Automatska brzina**: ako igra zapinje, grafika se sama malo smanji (može se isključiti).
- **Doba dana**: dan, zalazak i noć izmjenjuju se svakih 16 minuta, a noću svijetle prozori i lampe. Tko želi, može birati „Uvijek dan”.

**Minimapa** se okreće s kamerom, tako da je gore uvijek smjer kamo gledaš. Crveni **S** pokazuje sjever, a zlatna zvijezda cilj questa koji pratiš. Klik na minimapu otvara veliku kartu. Na izazovima i mini-igrama minimapa crta stazu: ▶ start, brojevi bova ili obruča i 🏁 cilj.

### Prilagodba sučelja (⚙️ → Sučelje)

- **Veličina** i **prozirnost** svih ploča, brzi izbor *Zadano / Kompaktno / Minimalno*.
- **Minimapa:** krug, kvadrat ili sakrivena; veličina (ili automatski), zoom, okretanje sa psom ili sjever gore.
- **Tvoj put:** svi questovi, *Auto* (pokaže sve kad se nešto promijeni, pa se nakon 8 s skupi na praćeni quest), samo praćeni ili sakriven. Gumbi ▾ i ✕ na samoj kutiji je sklapaju i sakrivaju.
- **Chat** cijeli, kratki (zadnje tri poruke) ili sakriven; male obavijesti; uključi ili isključi kosti i torbu, igrače online, pojačanja i tipke na dnu.
- **Premjesti dijelove:** povuci Tvoj put, minimapu, chat ili psa kamo želiš. Sve se pamti u tom pregledniku. Na mobitelu je sučelje po zadanom manje.

### Pukla veza i mobitel u pozadini

Kad na mobitelu odeš u drugu aplikaciju ili signal nakratko nestane, tvoj pas ostaje u svijetu još **dvije minute**. Kad se vratiš, igra se sama ponovno spoji i nastaviš kao da nisi ni otišao/la, bez povratka u lobby. Zatvaranje kartice odmah oslobađa psa.

### Zvuk i glazba (⚙️ → Zvuk, Glazba, Zvukovi svijeta, Govor likova)

Glazba i većina zvukova stvaraju se u pregledniku (Web Audio). Lavež, zavijanje i podloge pod šapama prave su snimke pod CC0 licencom (javno dobro), popis autora je u [public/zvuk/IZVORI.md](public/zvuk/IZVORI.md).

- **Svijet zvuči po mjestu:** na Korzu žamor i golubovi, uz Savu voda (s lijeve ili desne strane, ovisno gdje je rijeka), kod fontane žubor, na Poloju žabe i mlin, na Ramarinu konji, koze i avion na pisti, u Vinogorju cvrčci i traktor, na Dilju djetlić, kukavica i slap, u podzemlju kapljice s odjekom, u Ložionici para i zviždaljka. Noću po stvarnom satu (21–5 h) ptice utihnu, a čuju se cvrčci i sova.
- **Koraci po podlozi:** mekani jastučići šapa, četiri noge u hodu i galop u trku, na travi, kamenu, šljunku, daskama, blatu, lišću, kukuruzu, snijegu, pijesku, u špilji i vodi; na kamenu se jedva čuju nokti. Na konju kopita.
- **Lavež po veličini psa:** štene, mali, srednji i veliki pas imaju svaki svoju snimku pravog psa, a dva laveža zaredom nikad nisu ista.
- **Likovi govore šapski:** tečan izmišljeni jezik koji potiho govore dok čitaš. Isti tekst uvijek zvuči isto, a pitanje, uskličnik i zarez se čuju. Svaki lik ima svoj glas: bake, djedovi, djeca, div i vila zvuče drukčije, a životinje prvo kažu nešto svoje. Kad prihvatiš quest, lik se kratko zahvali. Ako uređaj ima hrvatski glas, „Čitaj naglas” stvarno pročita rečenicu. Lik s questom za tebe zazvoni kad prođeš blizu.
- **Glazba:** svaka regija ima svoju melodiju (Brod tamburica i bugarija, Poloj frula, Ramarin trzalice, Vinogorje valcer na harmonici, Dilj frula i bordun, Jelas zvončići, Gajna, Šuma Striborova, Dolina skloništa i predvorje svoje pjesme, podzemlje tajanstveni zvončići, labirint zaigrani pizzicato). U Divljini stara dolina i svih osam krajeva imaju svoju pjesmu i svoje glazbalo (prašuma marimbu i bubnjeve, dine saz, kanjon zvižduk, snijeg staklo…). Dok istražuješ, svira fraza ili dvije pa utihne; u izazovima i igrama svira brzo kolo bez prestanka; noću ista melodija svira kao uspavanka.
- Na mobitelu zvuk krene tek nakon prvog dodira. Postavke glasnoće pamte se na uređaju.

---

## Glavna priča: „Put kući”

Pet poglavlja koja povezuju cijeli svijet. U oluji je iz **azila na Livadi** pobjeglo štene **Mrvica**, a volonterka **Vesna** traži pomoć.

1. **Prazna kućica** (Brod): prati trag šapica od azila do rive, ribar Jozo zna kamo je štene otišlo.
2. **Cijeli Brod traži** (Brod): plakati po gradu, susjedi i njihove priče, djed Luka i stari brod.
3. **Tragovi u blatu** (Poloj): Roko, baka Jelka, trag do Starog mlina i Sova koja sve vidi.
4. **Šapice u sijenu** (Ramarin): ranč, kradljivac kobasica i štene između bala sijena.
5. **Put kući** (Ramarin → Brod): let s pilotom Lukom, povratak u azil i novi dom za tri šteneta.

Na kraju te Mrvica bira za svog čovjeka i prati te kroz cijeli svijet (tipka **L**). Vide je i drugi igrači. Likovi s **plavim !** imaju novo poglavlje.

## Istraživanje: kopanje, njuškanje, zbirke

Umjesto borbe pas otkriva svijet nosom i šapama:
- **Rupe s blagom**: u svakoj regiji 20-ak mjesta sa svježom zemljom. **F** ih otkriva i na većoj udaljenosti, **E** kopa. Unutra su kosti, poslastice, dijelovi zbirki, rijetka oprema i ponekad zlatna kost. Rupa se sama napuni za nekoliko minuta, pa se isplati obilaziti krajeve.
- **Zbirke** (torba, I): Stari Brod, Savsko blago, Ranč i Vinogorje, po šest komada. Puna zbirka daje privjesak, a sve četiri zvjezdani privjesak.
- **Izgubljeno-nađeno**: svaki dan ljudi izgube tri stvari (iste za sve igrače). Nanjuši ih, odnesi vlasniku (oznaka **?**) i dobij kosti i XP.
- Vještine **Kopač → Tragač → Arheolog → Legenda Broda** brže kopaju, vide rupe izdaleka i donose rjeđe stvari.
- **Njuška (F) vodi pravim putem**: trag šapa i strelica idu oko zgrada, kroz vrata ograda i preko mosta (mreža puteva u `pathfind.js`). Kad u blizini nema ništa za tebe, njuška kaže u kojoj regiji te čekaju questovi.

## Dnevni zadaci

Svaki dan tri zadatka (skupljanje kostiju, lavež, sprint, plivanje, igre, druženje s prijateljem…). Isti su za sve igrače pa ih prijatelji rade zajedno. Tko dovrši sva tri više dana zaredom, dobiva bonus niza (do +50 %).

## Svjetovi

### 1. Slavonski Brod (10 questova)
Korzo, Trg pobjede, Tvrđava, Sava, riva i most. Klasične priče bake Ruže, pekara Stjepana, Mice, Lore, Joze, Ivana, Zeke, Šarca i djeda Luke.

**Co-op finale „Brod dolazi“** traži **dva psa**: dvije daske mosta, dva zvona i zajednički susret na sredini. Brod tada pristaje i vodi u Poloj.

### 2. Poloj (9 questova + sportske igre)
Močvarno pristanište, selo, pet shop, blatna ravnica, vrbova šuma, mlin i toranj.

**Sportske igre kod Rudija** (ponavljaju se, 30 s cooldown, kosti + XP):
- 🎾 **Loptica** — Rudi baca, ti donosiš 5 puta.
- 🐐 **Utrka s kozom** — prođi pet zastavica prije koze.
- 🌊 **Plivanje** — tri bove u polojskom jezercu.
- 🏟️ **Arena** — pet obruča na vrijeme.

Tu su i **trening/grind** (igre se mogu igrati iznova), pet shop s proširenjem torbe, zagonetke, skriveni kamenovi i jahanje konja u Ramarinu.

### 3. Ranč Ramarin (8 questova + pas-golf)
Stvarni Ramarin nalazi se u Garčinu, na adresi Gardunska 18. U igri su prepoznatljivi dijelovi:
- restoran, hotel i bungalovi,
- jezero s vinarijom u brežuljku i pristaništem,
- sportski tereni (tenis, padel, pickleball, mini golf),
- staje, paddock, jahačka arena,
- koze i konji (Vihor, Luna, Bagrem),
- **travnata pista 08/26**, dimenzije 685 × 30 m, nadmorska visina 85 m, frekvencija 123,500 MHz,
- hangar, dva ultralaka aviona, vjetrokaz i gorivo.

Questovi: sijeno za staje, koze u tor (kroz vrata tora), jahanje kroz ranč, čišćenje piste, letački ispit i obilazak ranča.

**Pas-golf** kod sportskih terena: četiri staze, lopticu guraš njuškom. Brojiš udarce i pokušaš biti ispod para.

**Bikerska kolona:** nakon dva polojska questa biker Dado vodi kolonu Harleya do Ramarina. Drži se uz motore — čekaju ako zaostaneš.

### 4. Brodsko vinogorje (5 questova)
Traktorist **Đuro** kod Tvrđave vozi te gore traktorom. Vinogradi, stara klijet s košnicama, kokošinjac s ograđenim dvorištem, hrastova šuma s tartufima, ribnjak i drveni vidikovac s kojeg se vidi cijeli Brod.

Questovi: upoznaj vinogorce, **kokoši u kokošinjac** (natjeraj ih kroz vrata pa nanjuši jaja), **tajna tartufara** (trag u šumu i kopanje tartufa), **čvorci u vinogradu** (otjeraj jata lavežom) i **košara za azil** (vidikovac pa košara Vesni u Brod, nagrada: Čizmice vinogradara).

### 5. Katakombe Tvrđave (co-op tamnica, bez borbe)
Od razine 4, nakon questa „Ključevi Tvrđave”: **Arheologinja Iva** u dvorištu Tvrđave pušta te niz stube ispod Tvrđave. Pet dvorana sa zagonetkama, za jednog ili više pasa (do 4 psa dobiju dodatak od 25 % po psu):

1. **Dvorana ploča:** dvije ploče moraju biti pritisnute istodobno (pas + pas ili pas + sanduk).
2. **Dvorana izbočine:** izbočina je previsoka za skok. Težak sanduk pogura pas sa **Snagom 8** ili dva psa zajedno.
3. **Dvorana mirisa:** dotakni četiri urne pravim redom. Njuh (**Njuh 8** otkrije cijeli red) i natpis na zidu (**Pamet 7** pročita cijelu zagonetku) pomažu. Redoslijed se mijenja svaki dan.
4. **Podzemni kanal:** most se spušta dok netko stoji na ploči, a poluga s druge strane ga zaključa za sve. Jak plivač (**Izdržljivost 8**) prepliva struju.
5. **Riznica:** svaki pas otvara svoju škrinju, i kad ju je prijatelj već otvorio. Prvi put epski privjesak „Ključ katakombi”, poslije dnevna nagrada. Tko stigne s prijateljima, dobije bonus i ako oni odu prije njega.

Sanduci, vrata, urne i most dijele se između svih igrača u tamnici. Kamen za vraćanje u svakoj dvorani vrati sanduke na početak ako zapnu.

### 6. Kukuruzni labirint (Ramarin, co-op, bez borbe)
Od razine 6: **Ratarica Kata** kod kukuruzišta na Ramarinu pušta te u labirint koji svaki dan izraste drukčije (isti za sve igrače tog dana).

1. **Labirint:** zidovi kukuruza viši od psa. **F** pokaže nekoliko sljedećih polja puta (više s boljim **Njuhom**). S **vidikovca** (rampa desno od ulaza) kamera se digne iznad polja, a suncokreti na pravom putu zasvijetle za sve pse u labirintu, pa jedan pas može voditi ostale.
2. **Gumno:** dvije ploče moraju biti pritisnute istodobno. Dva psa, ili pas i bala sijena koju pas gura (brže sa **Snagom**, a još brže kad gura više pasa).
3. **Pjevajuća strašila:** pozvoni zvonom, zapamti redoslijed šešira i zalaj (**B**) kod strašila istim redom. S **Pameti 7** iznad šešira pišu brojevi. Psi mogu lajati naizmjence.
4. **Zlatni klip:** nagrada za sve pse u sobi (+25 % po dodatnom psu), prvi put epski **Kukuruzni šešir**, poslije dnevna nagrada. Prečac vodi natrag do ulaza.

### Pohodi čopora (co-op, od razine 2)

Portal kod kujice Bure u Brodu, zapadno od Trga pobjede, vodi u **Predvorje čopora**. Tamo (ili tipkom **Z** bilo gdje) igrači naprave ekipu od 2 do 6 pasa. Kad su svi spremni, odbroji se i svi kreću zajedno.

- **Promjenjive tamnice**: svaki ulazak složi novu tamnicu iz deset vrsta zagonetki i pet tema, s drugim čuvarom na kraju.
- **Oblačni otoci** i **Divovski vrt**: dva svijeta koja se ne mogu prijeći bez drugog psa.
- **Težina** prati prosječnu razinu ekipe i **izazov** (0 do 15) koji bira vođa. Od izazova 1 dolaze mijene: magla, tama, žurba i druge.
- Zagonetke se prilagode broju pasa. Tko izgubi vezu, vrati se u isti pohod. Nema borbe: na kraju se razveseli tužni čuvar.
- Prva tri pohoda u danu daju punu nagradu, kasniji manju.

Pravila su u `public/js/pohod-logika.js` (domaćin i klijent iz istog sjemena slože isti raspored), ekipe u `pohod-ekipe.js`, 3D u `pohod-svijet.js` i `pohod-zagonetke.js`, a prozor ekipe, HUD i nagrade u `pohod.js`.

### Divljina (otvoreni svijet s gradnjom, od prve razine)
**Vodič Tin** na Livadi u Brodu vodi kroz kamena vrata u Divljinu: 400 × 400 m brda, Hrastova šuma, Kameni brijeg, Jezero Zrcalo s otočićem, potok sa starim mlinom i Maglene močvare s ruševnom kulom.

1. **Skupljanje:** grančice, travke, kamenčići, perca i žirevi leže po tlu i obnavljaju se svaka 3 minute (isti za sve, a svaki pas skuplja svoje). Samo prođi preko njih, **F** ih obasja.
2. **Šapice i grebanje:** stani uz grm, brezu, hrast, stijenu ili žilu rude i pritisni **E**. Pas grebe dok se izvor ne sruši, a onda izraste natrag. Izvori su osobni: drugim igračima isto stablo i dalje stoji. Jači izvori traže jače šapice koje sam izradiš: pruće (razina 1) → kožnate (4) → kremene (7) → željezne kandže (12, nacrt) → kristalne (16, nacrt). Šapice se troše i raspadnu: pruće izdrži 13 breza ili 17 glinenih obala, kožnate 13 hrastova, kremene 15 stijena, željezne 18 žila rude, a kristalne 30. Jače šapice na mekšem izvoru troše se 40 % manje po razini razlike. Bose šape ne troše se nikad.
3. **Izrada (G):** daske, uže, slamnati blokovi, cigle, kameni blokovi, staklo, željezne šipke, platno i kolači. Neki recepti trebaju radni panj, glinenu peć ili kamenorezačku klupu (javne su na Vatrištu, a možeš ih sagraditi i doma).
4. **Parcela i gradnja:** 24 parcele od 32 × 32 m. Slobodne imaju zeleni rub i natpis; stani unutra i dodirni **🏡 Uzmi parcelu** (tvoja ima zlatni rub). Na gradilištu je dolje traka s dijelovima: dodir na dio i gradiš ispred psa (✅), 🐾 vraća običnu šapu. Gradi po mreži od 2 m: pod, zidovi (pola zida, zabat, luk), prozori, vrata, blokovi, stupovi, ograde, krovovi (kosi, strmi, vanjski i unutarnji kut, sljeme, ravni, krov kule), stepenice (obične, niske, rampa, zavojite), do 16 katova (32 m) i do 1000 dijelova. Za fino slaganje su **kocke** (1 × 1 × 1 m) i **ploče** (pola kocke): stavljaju se u četvrtinu polja i slažu po pola metra u visinu, kao u Minecraftu. Materijali po razini psa: slama (1), drvo (3), kamen (8), cigla (11), željezo (15). Rušenje vraća sav materijal. **Kopanje (⛏️ ili T):** zemlja na parceli je od kocaka 1 × 1 m, besplatna, do 10 m u dubinu i 15 m u visinu. Dodir ili lijevi klik makne kocku, desni je doda, a držanjem se radi bez prestanka (1 × 1 ili 3 × 3). Ispod kuće može podrum, a kanta vode napuni cijelu rupu. Pravila su u `tlo-parcele.js`, crtanje i sudari u `tlo-kocke.js`, a upravljanje u `kopanje.js`. Radi i sa strane: u okomitoj stijenci nastaju udubine i tuneli, a dodana kocka može viriti iz nje. Iz duboke rupe vodi gumb „⬆️ Izađi iz rupe” ili držanje skoka. U tunelu se ne postavljaju dijelovi i ne može biti vode.
   - **Čopori (☰ → Moj čopor ili tipka točka):** stalna ekipa koja zajedno gradi na svojim gradilištima. Od 5. razine psa, 300 kostiju. Čopor ima blagajnu, razine 1–5, uloge (štene, član, čuvar, vođa), širenje i spajanje susjednih gradilišta, štand, zanatsku klupu i okupljanje uz vatru. Cijenu na štandu procjenjuje igra (`cijene.js`), a prodavač bira 80, 100 ili 120 %. Povijest gradnje i zemlje čuva se 7 dana, a vraćaju je vođa i čuvari. Pravila drži domaćin (`copor-host.js`, brojke u `copor-podaci.js`), prozor je u `copor.js`, a gradnja u `copor-gradnja.js`.
5. **Farma:** gredice (mrkva, kukuruz, bundeva, pamuk) rastu po stvarnom vremenu i dvostruko brže uz vodu. Kokošinjac nahranjen kukuruzom daje jaja i perca.
6. **Noć:** svakih 16 minuta padne 4 minute mraka (isti sat za sve). Sjene dolaze krasti iz sanduka. Laj (**B**), baklje i lanterne, zvono i strašila ih tjeraju. Slamu probiju brzo, drvo sporije, kamen jedva, a ciglu i željezo nikad. Željezna škrinja i skrivena jazbina su sigurne. Ništa se ne ruši.
7. **Graditelj i stablo Divljine:** grebanje, izrada, gradnja i obrana daju Graditelj XP i bodove za 13 vještina u tri grane (Grebač, Graditelj, Čuvar).
8. **S prijateljima:** domovi svih pasa u Divljini vide se kod svih, srušeni izvori su srušeni za sve, a lavež bilo kojeg psa tjera sjene. Dom se sprema uz psa i putuje s njim na svaki server.

Questovi: **Šape u divljini** i **Čuvar parcele** kod Tina na Vatrištu, **Moj dom** i **Mala farma** kod Mlinara Stipe uz stari mlin (on prodaje i sjeme, zemlju i nacrte).

#### Osam čuda Divljine

U svakom kraju stoji jedna velika igračka. **Zabavljač Fićo** na Vatrištu daje zadatak, a ploča pokraj njega vodi do svake.

- **Divovski klavir**: trči po tipkama ili odsviraj jednu od tri pjesme.
- **Skakutave gljive:** odbijaj se s klobuka na klobuk do osam zvjezdica.
- **Dinkova dolina:** jaši dinosaura Dinka. Na leđa stane više pasa.
- **Vodeni tobogan:** mjehur te digne na toranj, a niz žlijeb hvataš deset patkica i padneš u jezero.
- **Cirkuski top:** nanišani i odleti na jedan od tri jastuka.
- **Leteći tanjur:** leti i zrakom skupi šest kristala.
- **Čarobni kotlić:** div, miš, mjehurić ili duga na minutu i pol.
- **Divovski snjegović:** kotrljaj tri grude pa zapleše.
- **Vatromet** na Vatrištu vide svi psi u Divljini.

Drugi igrači vide tko jaše, leti i koji je napitak popio. Prvo isprobavanje nosi veću nagradu, a ponavljanja manju. Pet je postignuća.

#### Vlakići i mostovi

Šest vlakića vozi po pruzi kroz svih osam krajeva (17 postaja). Priđi lokomotivi i pritisni **E** za upravljač, ili vagonu za mjesto putnika (četiri po vlakiću). Ako na postaji nema vlakića, pozvoni zvonom.

| Tipka u vlakiću | Radnja |
|---|---|
| **W** / **S** | brže / sporije, pa natrag |
| **A** / **D** ili **1–3** | smjer na skretnici (piše kamo koji vodi) |
| **Space** | truba |
| **C** | pogled: iza, iz lokomotive, sa strane, iz zraka |
| **R** | vozi sam do odabrane postaje |
| **X** / **E** | stani / siđi |

Vlakići se ne mogu sudariti: server (`vlak-host.js`) zaustavi onaj koji bi drugome zapriječio put. Mreža pruge je u `vlak-trasa.js`, a pravila vožnje u `vlak-logika.js` (čiste funkcije, `tests/vlak.test.mjs`). Priča kreće kod **strojovođe Franje** uz Vatrište. Preko potoka i jezera vodi jedanaest mostova za pse (`mostovi.js`). Novi predmet u Divljini ne smije stajati na pruzi: provjeri ga s `prugaUdaljenost(x, z)`.

#### Deset tamnica u Divljini (bez borbe)

Ulazi su raspoređeni po krajevima Divljine, a na kartu ih ucrtava Istraživač Vid uz Vatrište. Svaka ima tri dvorane i škrinju, može se proći sam ili u društvu, a dio rasporeda mijenja se svaki dan. Pogreška samo vrati psa na početak dvorane.

- **Krijesnička špilja**: krijesnice i lampioni, put u mraku, zvijezde po veličini
- **Medvjeđi brlog**: tiho dok medvjed hrče, kotrljajući balvani, špiljski crteži
- **Korijenje starog hrasta**: ježeva šetnica, pjesma šupljih panjeva, stepenice od sanduka
- **Dvorana zrcala**: zrake svjetla i zrcala, dvije zrake odjednom, dugine ploče
- **Zaboravljeni rudnik**: vagoneti, jureća kolica, rudarske svjetiljke
- **Potopljeni hram**: kameni blokovi, plima i oseka, četiri kipa
- **Vjetrena kula**: naleti vjetra, vjetrokazi i strane svijeta, pera u zraku
- **Vilinske gljive**: mekana močvara, vilinsko kolo, iskre i ježevi
- **Ledenica**: klizni blokovi, dva bloka odjednom, zraka kroz led
- **Srce Divljine**: otvara se svjetlom iz pet škrinja, a na kraju čeka usamljeni Mrak kojem treba svjetlo

Nova tamnica je opis u `tamnice-divljine.js` složen od mehanika iz `tamnica-mehanike.js`, uz podatke u `tamnice-divljine-podaci.js`.

### Dolina skloništa (stvarni psi koji traže dom)
Otvoreni svijet u kojem svako sklonište ima dvorište s psećim hotelom, a u njemu žive psi koji su stvarno u tom skloništu.

1. **Stvarni psi:** popis se svaka 3 sata čita s javnih stranica (Azil Dumovec, Sretna šapica Slavonski Brod). Novi pas dođe u dvorište, a pas kojeg više nema na stranici ode i iz igre. Boje, uši, rep i veličinu model procijeni s fotografije.
2. **Život u dvorištu:** psi se love, skaču, njuškaju i drijemaju zajedno, a njegovatelji ih hrane, četkaju, bacaju loptu i vode u šetnju.
3. **Briga:** priđi psu za karticu (ime, sklonište, pasmina, dob) i pritisni **E**: nahrani, natoči vodu, ohrabri, loptica, šetnja. Svaka briga vrijedi jednom dnevno i daje XP, kosti i materijal za Divljinu.
4. **Udomljavanje:** ❤️ vodi na stranicu tog psa i kontakt skloništa. Kod udomljenja pretvara psa u „Moj pas”, uz paket i značku.
5. **Donacije:** ravno skloništu (njegova stranica, IBAN ili trgovina). Igra novac ne prima. Donacija je čist dar: tko pomogne dobije zahvalu i značku, bez kostiju, XP-a ili opreme.
   **Poklon bon:** ako sklonište potvrdi da ga prima, odrasla osoba kupi bon u trgovini i kod pošalje ravno skloništu. Kod ne prolazi kroz igru, a trgovine i mail potvrđuje samo sklonište.
6. **Nova skloništa:** prijava je na `/skloniste.html`. Nakon odobrenja sklonište svojim linkom upisuje pse, fotografije i kodove. Autor igre odobrava na `/sklonista-admin.html`.

### Tržnice (sedam krajeva)

U Brodu, na Poloju, Ramarinu, u Vinogorju, na Dilju, Papuku i u Divljini stoji tržnica s tri štanda, dva trgovca i pločom s narudžbama. Na karti je 🧺, a do nje vodi i brzo putovanje (T).

- **Roba:** svaki kraj ima dvije svoje robe koje su tamo jeftine, a drugdje vrijede više. Kupi, odnesi u drugi kraj i prodaj. Kartica „Gdje prodati” pokazuje najbolje cijene tog dana, a 🔥 označava robu koju danas svi traže. Kolica se mogu povećati (8 → 26 mjesta).
- **Oprema i materijal:** ponuda se mijenja svaki dan i ista je za sve igrače. Svaka tržnica ima i jedan predmet kojeg nema drugdje (otključava se ugledom).
- **Cjenkanje:** jednom na dan kod svakog trgovca. Zaustavi kazaljku u zelenom ili zlatnom polju. Šarm širi polje.
- **Narudžbe:** tri na dan po tržnici. Za sve tri dobivaš i zvjezdanu kuglicu.
- **Ugled:** raste trgovanjem i narudžbama, donosi popust do 12%.

Questovi s tržnica (9) vode do Velikog sajma na Savi. Novi koraci u questovima: **odluka** (likovi je kasnije pamte), **donesi** (predaješ stvari koje stvarno imaš) i **dostava na vrijeme**. Dodani su i u deset starijih questova.

### Izazovi s medaljama (Brod, od razine 3)
**Trenerica Ana** na livadi (pokraj Tornja spretnosti) mjeri vrijeme u tri discipline. Obični pas ne stigne ni do bronce: treba mu bolja osobina, oprema, vještina ili poslastica. Uđi u svijetleći startni krug i pritisni **E**. Vrijeme kreće čim izađeš iz kruga.

| Izazov | Gdje | Što odlučuje | 🥉 / 🥈 / 🥇 |
|---|---|---|---|
| 🏃 **Sprint po Rivi** | šetnica uz Savu, tri obruča | brzina: Spretnost, teniserke, šilterica, vještina Brzina, kolačić | 10,5 / 7,1 / 6,5 s (srebro i zlato: sporiji psi razmjerno više) |
| 🤸 **Toranj spretnosti** | pet platformi na livadi, zvona na vrhu | skok: Spretnost, planinarske čizme, kaciga, medenjak, Akrobat (dvostruki skok) | zadnji skok 1,75 / 2,15 / 2,7 m |
| 🏊 **Savski maraton** | sa šetnice oko tri bove i natrag | plivanje: Izdržljivost, savska školjka, vještina Plivač | 23 / 20 / 17 s |

Svaka nova medalja daje kosti i XP (zlato i bod vještine). Questovi: po jedan za broncu u svakoj disciplini, a **Brodski trojac** (razina 5) traži srebro u sve tri i daje epsku **Ogrlicu trojca**. Ana u razgovoru pokazuje tvoje rezultate, tvoje trenutne statse i što da poboljšaš.
---

## Oprema, poslastice, skillovi

- **27 predmeta** u 6 slotova: ogrlica, prsluk, kapa, naočale, cipelice i privjesak. Trajni efekti, 3D prikaz na psu. Boja imena pokazuje rijetkost: obična, rijetka, epska, legendarna.
- **Razine i rijetkosti opreme:** nađeni predmeti imaju razinu i jednu od osam rijetkosti (otrcano, obično, neobično, rijetko, epsko, legendarno, mitsko, pradavno). Viša rijetkost nosi više nasumičnih dodataka, a od legendarnog i posebnu moć. Pas nosi predmet kad doraste njegovoj razini, a najjači traže i riješene questove. Nagrade iz questova i zbirki te sve što je pas imao prije nose se odmah.
- **Plijen** daju rupe s blagom, škrinje, questovi, tajne, medalje, tamnice i pohodi. Šanse i jamstva pišu u igri: radionica (J) → 📖 Rijetkosti. Nakon najviše 8 predmeta dolazi rijedak, nakon najviše 60 legendaran.
- **4 kompleta** (Vučji čopor, Savska vidra, Mudra sova, Tragač blaga) daju bonus za 2, 4 i 6 dijelova.
- **Kovačnica (J):** promijeni dodatak, podigni predmet na razinu psa, skuj novi ili spoji tri ista u jedan bolji. Cico svaki dan nudi tri nova predmeta.
- **6 poslastica**: buffovi 5–30 min (brzina, njuh, skok, lavež, XP, sve). Spremaju se u torbu i jedu kasnije.
- **Torba**: 12 mjesta + proširenja kod Cice u Polju.
- **Razine 1–50**: prvih 20 traži isti XP kao prije, a nakon 50. svakih 4.000 XP daje zvijezdu za trajne male bonuse. Odmoran pas dobiva +50 % XP-a, a uz prijatelja u blizini svi dobivaju +10 %.
- **Staza nagrada (X)**: svaka razina ima nagradu koju preuzmeš, a 10., 20., 30., 40. i 50. donose i trag šapa.
- **12 moći i velika moć svakog psa**: juriš, vodohod, pjesma čopora, sidro… Uče se i jačaju bodovima moći. Isključene su u natjecanjima, a one za kretanje i u labirintu i tamnicama sa zagonetkama.
- **Majstorstva i slava**: 12 majstorstava po 5 stupnjeva daje bodove slave i ligu koju vide i drugi igrači (Y).
- **17 skillova u 5 razina**: Nos, Brze šape, Skakač, Glas, Plivač, Kopač, Sreća, Dresura, Noćni vid, Miran hod, Veća torba, Akrobat (dvostruki skok), Tragač, Arheolog, Supernjuh, Jahač i Legenda Broda.
- **Bodovi** kroz razine i trening kod Borisa na livadi.
- **Osobine (C), kao u D&D-u:** svaki pas ima 6 atributa: **Snaga** (kopanje, lavež, guranje teških stvari), **Spretnost** (brzina, skok), **Izdržljivost** (plivanje, trajanje poslastica), **Njuh** (njuškanje, vidiš dalje, sreća u kopanju), **Pamet** (više XP-a) i **Šarm** (više kostiju, popust u dućanima, koze te slušaju s veće udaljenosti). Svaka razina do 20. daje **2 boda**, a poslije po jedan, koje sam rasporediš (najviše 20 po atributu). Prvo resetiranje je besplatno, kasnije 150 🦴. Oprema i privjesci daju dodatne bodove.
- U osobinama vidiš svaki stat i **odakle dolazi**: pasmina, oprema, vještine, osobine, poslastice.
- **38 postignuća**, uključujući heroja azila, glumca (pokreti), vrijedne šape (dnevni zadaci), jahača, pilota, bikersku kolonu, kozara, sportaša i stvarnog šetača (Šapa po šapa).

**Jahanje:** priđi konju u paddocku i pritisni **E**. Dok jašeš, brži si i vidiš dalje; **E** ponovno za sjahati.

---

## Spremanje i napredak

Sve se sprema po psu u `data/progress.json` na hostu, uključujući zadnju regiju i poziciju, pa nastavljaš točno gdje si stao. Stariji saveovi se automatski nadograđuju. Reset: obriši `data/progress.json` dok server ne radi. Prije nadogradnje igre napravi kopiju mape `data/`.

---

## Struktura

```
Brodske-Sape/
├─ start.bat / start.sh / firewall.bat
├─ server.mjs              Node server + WebSocket + API za Šapa po šapa (bez npm paketa)
├─ Dockerfile / docker-compose.yml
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

Za autora igre: Worker šalje prijave na GitHub kad ima tajnu `GITHUB_TOKEN` (fine-grained token samo za ovaj repo, dozvola **Issues: Read and write**). Bez nje se prijave spremaju u D1 i proslijede čim se tajna postavi (svaki dan u 3:17, ili odmah `POST /api/admin/prijedlozi.json?proslijedi=1`). Popis: `GET /api/admin/prijedlozi.json` s `ADMIN_KLJUC`. Za razvoj nikad ne koristi pravi save: pokreni testni server na drugom portu i s drugom mapom podataka (`PORT=3002 DATA_DIR=/tmp/brodske-test node server.mjs`). Pravila za razvoj su u [HANDOVER_AI.md](HANDOVER_AI.md).

---

## Rješavanje problema

**Server nije dostupan** — pokreni `start.bat` i osvježi stranicu (`Ctrl+F5`).

**Prijatelji se ne mogu spojiti** — moraju biti u istoj mreži i koristiti točan IP. Port 3000 mora biti propušten kroz firewall (`firewall.bat`).

**„Kriva lozinka servera”** — pitaj hosta za `GAME_PASSWORD`.

**Crn ekran** — uključi WebGL/hardversku akceleraciju; Chrome ili Edge.

**Nema zvuka** — klikni jednom u scenu, provjeri **M**.

**Port zauzet** — `set PORT=8080` pa `node server.mjs` (ili `PORT=8080 ./start.sh`).

---

## Napomena

Ovo je stilizirani hommage Slavonskom Brodu, Polju i Ramarinu — ne geodetski točna karta. Ramarin je modeliran prema stvarnom rasporedu (jezero, restoran, staje, arena, pista 08/26), ali prilagođen igri. 🐾
