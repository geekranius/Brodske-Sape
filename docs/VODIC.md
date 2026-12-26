# 📖 Vodič kroz igru

[← Natrag na početak](../README.md)

- [Psi](#psi) i [Moj pas](#moj-pas-pas-iz-fotografija)
- [Upravljanje](#upravljanje)
- [Glavna priča](#glavna-priča-put-kući)
- [Istraživanje](#istraživanje-kopanje-njuškanje-zbirke) i [dnevni zadaci](#dnevni-zadaci)
- [Krajevi, tamnice i sportovi](#svjetovi)
- [Oprema, poslastice i vještine](#oprema-poslastice-i-vještine)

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
| **Miš, E, Q, Esc u sportu** | lijevi klik: šut ili glavni udarac, desni klik: dodavanje ili drugi udarac, **E** uzmi loptu ili smeč, **Q** finta ili lob, **H** upute, **Esc** izlaz. Brojevi 1–4 i dalje rade. |
| **J i K** | umjesto lijevog i desnog klika, za laptop s touchpadom: u sportu, na dasci, u hokeju, gradnji i kopanju. **L** i **I** su preostali potezi u sportu. |
| **Strelice** | okreću kameru kad hodaš s WASD. Tko hoda strelicama, i dalje hoda. U vožnji skreću. |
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
**A** skok (u razgovoru: odaberi odgovor, a palica ili križ mijenjaju odabir), **B** laj (u izborniku: natrag), **X** radnja E, **Y** njuh, **LB** sljedeći quest koji pratiš, **RB** ljubimica,
**Back** karta (u sportu: izlaz), **Start** postavke, križ: dnevnik, torba, skillovi, osobine. **LT** izrada i gradnja u Divljini, **R3** sruši dio u gradnji.

### Mobitel, tablet, cijeli zaslon i instalacija

- Na mobitelu i tabletu igra sama pali **dodirne kontrole**: lijevi palac vozi psa (joystick se pojavi gdje dotakneš), desni prst okreće kameru, dva prsta zumiraju. U igrama i vožnjama veliki gumb piše što ondje radi (vuci, koči, turbo…), a gumb koji ne radi ništa se ne vidi. Gumbi: skok, radnja, njuh, laj, trk. Gornji red: torba, questovi, karta, chat i **☰**, u kojem je sve ostalo, chat, postavke. U postavkama (**O**) ih možeš uključiti i isključiti.
- **⛶** na početnom ekranu ili u ☰ prebacuje u cijeli zaslon (na mobitelu se zaključa u položeno).
- **Instalacija:** gumb **Instaliraj igru** na početnom ekranu ili u postavkama. U Chromeu, Edgeu i Samsungovu pregledniku instalira se jednim klikom kad je preglednik ponudi. Na iPhoneu, iPadu, Macu, u Firefoxu i u pregledniku unutar Facebooka gumb pokaže upute sa slikama za taj uređaj. Firefox na Macu i Linuxu ne može instalirati igru, pa gumb ponudi adresu za drugi preglednik.
- **Kvaliteta slike** (niska, srednja, visoka, ultra) u postavkama, sa ⭐ prijedlogom za taj uređaj: niska gasi sjene i travu za slabije uređaje, visoka ima reljef, prava pročelja i prirodnije ljude, ultra je za računala s jačom grafičkom karticom (krzno, ljudi s pravim licem, kosom i odjećom, reljef kamena i crijepa, odrazi, sunčeve zrake). **Oštrina slike** ubrzava igru na velikim zaslonima.
- **Vrijeme**: povremeni kratki pljusak i duga nakon njega (`public/js/oborine.js`), po zidnom satu pa ga svi igrači vide isto. Ne pada na Papuku ni u podzemlju. Postavka „uvijek dan” gasi i kišu.

  ![Kiša na Trgu pobjede](slike/kisa.jpg)

- **Automatska brzina**: ako igra zapinje, grafika se sama malo smanji (može se isključiti).
- **Doba dana**: dan, zalazak i noć izmjenjuju se svakih 16 minuta, a noću svijetle prozori i lampe. Tko želi, može odabrati „Uvijek dan”.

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

Glazba i većina zvukova stvaraju se u pregledniku (Web Audio). Lavež, zavijanje i podloge pod šapama prave su snimke pod CC0 licencom (javno dobro), popis autora je u [public/zvuk/IZVORI.md](../public/zvuk/IZVORI.md).

- **Svijet zvuči po mjestu:** na Korzu žamor i golubovi, uz Savu voda (s lijeve ili desne strane, ovisno gdje je rijeka), kod fontane žubor, na Poloju žabe i mlin, na Ramarinu konji, koze i avion na pisti, u Vinogorju cvrčci i traktor, na Dilju djetlić, kukavica i slap, u podzemlju kapljice s odjekom, u Ložionici para i zviždaljka. Noću po stvarnom satu (21–5 h) ptice utihnu, a čuju se cvrčci i sova.
- **Koraci po podlozi:** mekani jastučići šapa, četiri noge u hodu i galop u trku, na travi, kamenu, šljunku, daskama, blatu, lišću, kukuruzu, snijegu, pijesku, u špilji i vodi; na kamenu se jedva čuju nokti. Na konju kopita.
- **Lavež po veličini psa:** štene, mali, srednji i veliki pas imaju svaki svoju snimku pravog psa, a dva laveža zaredom nikad nisu ista.
- **Likovi govore šapski:** tečan izmišljeni jezik koji potiho govore dok čitaš. Isti tekst uvijek zvuči isto, a pitanje, uskličnik i zarez se čuju. Svaki lik ima svoj glas: bake, djedovi, djeca, div i vila zvuče drukčije, a životinje prvo kažu nešto svoje. Kad prihvatiš quest, lik se kratko zahvali. Ako uređaj ima hrvatski glas, „Čitaj naglas” stvarno pročita rečenicu. Lik s questom za tebe zazvoni kad prođeš blizu.
- **Glazba:** svaka regija ima svoju melodiju (Brod tamburica i bugarija, Poloj frula, Ramarin trzalice, Vinogorje valcer na harmonici, Dilj frula i bordun, Jelas zvončići, Gajna, Šuma Striborova, Dolina skloništa i predvorje svoje pjesme, podzemlje tajanstveni zvončići, labirint zaigrani pizzicato). U Divljini stara dolina i svih osam krajeva imaju svoju pjesmu i svoje glazbalo (prašuma marimbu i bubnjeve, dine saz, kanjon zvižduk, snijeg staklo…). Dok istražuješ, svira fraza ili dvije pa utihne; u izazovima i igrama svira brzo kolo bez prestanka; noću ista melodija svira kao uspavanka.
- Na mobitelu zvuk krene tek nakon prvog dodira. Postavke glasnoće pamte se na uređaju.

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

Svaki dan tri zadatka (skupljanje kostiju, lavež, sprint, plivanje, igre, razgovori, obilazak mjesta, pomoć psu u skloništu…). Isti su za sve igrače pa ih prijatelji rade zajedno. Ima ih 21 i miješaju se kao karte: dok svi ne prođu, nijedan se ne vraća. Tko dovrši sva tri više dana zaredom, dobiva bonus niza (do +50 %).

## Događaji u svijetu

Svakih nekoliko minuta u kraju se nešto dogodi. Mjesto pokazuje svjetlosni stup, a do njega vode zlatna točka na karti i njuh (**F**). Vrsta je 17 i nikad ne dolazi ista dvaput zaredom: izgubljeni pačići, pismo na vjetru, brojevi u travi, lopta za Janka, tamburaš Pajo, tri šešira, velike pahulje, vilinski krug, duga, pala zvijezda, srna, torbar i drugi. Događaji su u Brodu, na Poloju, Ramarinu, Dilju, Gajni i Papuku, u Vinogorju, Šumi Striborovoj i Dolini basni.

**Revanši su svaki put drukčiji.** Skrivača ima nova skrovišta, crvene kovanice drukčiji raspored, zec Brzić druge staze i brže noge, a žablji zbor pjeva unatrag, brzo ili dulje. U tamnici koju je pas već prošao mjeri se vrijeme: tko sam obori svoj rekord, dobiva 25 % više iz škrinje.

## Svjetovi

### 1. Slavonski Brod

![Trg pobjede noću](slike/brod-noc.jpg)

Korzo, Trg pobjede, Tvrđava, Sava, riva i most. Klasične priče bake Ruže, pekara Stjepana, Mice, Lore, Joze, Ivana, Zeke, Šarca i djeda Luke.

**Co-op finale „Brod dolazi“** traži **dva psa**: dvije daske mosta, dva zvona i zajednički susret na sredini. Brod tada pristaje i vodi u Poloj.

### 2. Poloj

![Selo Poloj](slike/poloj.jpg)

Močvarno pristanište, selo, pet shop, blatna ravnica, vrbova šuma, mlin i toranj.

**Sportske igre kod Rudija** (ponavljaju se, 30 s cooldown, kosti + XP):
- 🎾 **Loptica** — Rudi baca, ti donosiš 5 puta.
- 🐐 **Utrka s kozom** — prođi pet zastavica prije koze.
- 🌊 **Plivanje** — tri bove u polojskom jezercu.
- 🏟️ **Arena** — pet obruča na vrijeme.

Tu su i **trening/grind** (igre se mogu igrati iznova), pet shop s proširenjem torbe, zagonetke, skriveni kamenovi i jahanje konja u Ramarinu.

### 3. Ranč Ramarin

![Ranč Ramarin](slike/ramarin.jpg)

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

### 4. Brodsko vinogorje

![Brodsko vinogorje](slike/vinogorje.jpg)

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

### 7. Dilj gora

![Planinarski dom na Dilju](slike/dilj.jpg)

Ulaz je na putu „DILJ GORA ➜” u Vinogorju, a otvara ga quest **Poziv s Dilja** (razina 4). Čekaju te brda i šuma s planinarskim stazama, jezero s čamcem, izvor Bazovac, Hajdučka pećina, slapić i 15 mjesta sa zanimljivostima. Na događanju **skrivača s ježićima** lavež odaje u kojoj su hrpi lišća.

### 8. Papuk (snijeg)

![Ledena arena na Papuku](slike/papuk.jpg)

Zimskim kombijem s Dilja vozi te spašavateljica Lana.

- **Sanjkanje:** zelena, plava, crvena i crna staza. Promašena vratašca nose 3 sekunde kazne.
- **Skijaški skok, utrka zaprega i bob** (300 m leda, posada do tri psa).
- **Snowboard:** Snowpark i duga Velika staza s kombinacijama trikova.
- **Ledena arena:** umjetničko klizanje i hokej s potezima na mišu i tipkama oko WASD, i curling.
- **Zimske igre:** svake 4 minute nova disciplina, ista za sve pse u kraju.
- **Ledena špilja:** tamnica s klizavim blokovima, ledenim sviralama i smrznutim slapom.

### 9. Gajna

![Gajna](slike/gajna.jpg)

Poplavni pašnjak uz Savu kod Oprisavaca. Do njega vozi skela s Poloja. Žive tu podolci, posavci i crne svinje, a kad riješiš quest s ustavom, bare se napune i vrate se rode.

### 10. Šuma Striborova

![Šuma Striborova](slike/stribor.jpg)

Svijet iz „Priča iz davnine” Ivane Brlić-Mažuranić: baka i Malik Tintilinić, Regoč, Kosjenka, Potjeh, Palunko i Stribor. Priča **„Izgubljene stranice”** u 12 dijelova vodi kroz sedam krajeva, a likovi pamte tvoje odluke. Nova mjesta su Nevin mlin, vrt župana Jurine i Jagorova štalica.

### 11. Dolina basni

![Bibliobus kraj Ivanina vrta](slike/basne.jpg)

U nju vodi bibliobus kraj Ivanina vrta u Brodu, otvoren od početka. Po Relkovićevim basnama i „Satiru” pomažeš kurjaku i ždralu, kopunu i Satiru koji govori u stihovima. Na kraju je Večer basni s predstavom.

### 12. Tri tamnice s poviješću

- **Stara ložionica** (Brod, razina 5): vagoneti, okretnica i lokomotiva u tvornici vagona.
- **Rimska Marsonija** (Poloj, razina 7): mozaik CAVE CANEM, terme i rimski brojevi.
- **Ribnjaci Jelas** (Ramarin, razina 8): ustave i kolonija čaplji kroz koju se ide tiho.

### Zvijezde Velikog Psa (razine 28–50)

Zviježđe se ugasilo. U osam poglavlja, od Divljine do finala u Brodu, vraćaš zvijezde na nebo iznad igre. Zadaci rade i sami i u društvu.

### Pohodi čopora (co-op, od razine 2)

![Pohod čopora](slike/pohod.jpg)

Portal kod kujice Bure u Brodu, zapadno od Trga pobjede, vodi u **Predvorje čopora**. Tamo (ili tipkom **Z** bilo gdje) igrači naprave ekipu od 2 do 6 pasa. Kad su svi spremni, odbroji se i svi kreću zajedno.

- **Promjenjive tamnice**: svaki ulazak složi novu tamnicu iz deset vrsta zagonetki i pet tema, s drugim čuvarom na kraju.
- **Oblačni otoci** i **Divovski vrt**: dva svijeta koja se ne mogu prijeći bez drugog psa.
- **Težina** prati prosječnu razinu ekipe i **izazov** (0 do 15) koji bira vođa. Od izazova 1 dolaze mijene: magla, tama, žurba i druge.
- Zagonetke se prilagode broju pasa. Tko izgubi vezu, vrati se u isti pohod. Nema borbe: na kraju se razveseli tužni čuvar.
- Prva tri pohoda u danu daju punu nagradu, kasniji manju.

Pravila su u `public/js/pohod-logika.js` (domaćin i klijent iz istog sjemena slože isti raspored), ekipe u `pohod-ekipe.js`, 3D u `pohod-svijet.js` i `pohod-zagonetke.js`, a prozor ekipe, HUD i nagrade u `pohod.js`.

#### Klase, psi pomoćnici i duboke tamnice

- **Šest klasa:** Čuvar, Skakač, Planinar, Tragač, Mudrac i Srce čopora. Svaka olakšava dio pohoda cijeloj ekipi.
- **Osam pasa pomoćnika:** za kosti ih povedeš na 24 sata, najviše dva odjednom, pa u pohod možeš i bez prijatelja.
- **Sedam dubokih tamnica:** Podzemlje Tvrđave, Ledene dubine, Korijenje svijeta, Vrt divova, Kristalne dubine, Zatrpana palača i Dvorac oluje. Svaka ima tri dijela, dva odmorišta i bosa koji čuva relikviju. Put se spremi i možeš ga nastaviti unutar 24 sata.

### Zagreb (glavni trg otvorenog svijeta, od prve razine)

![Trg bana Jelačića](slike/zagreb.jpg)

**Vodič Tin** s Livade u Brodu vodi na **Trg bana Jelačića**, a možeš i izravno preko karte (**M**), od prvog ulaska u igru. Zagreb je zadani dolazak u otvoreni svijet i prvi na popisu mjesta. Središte grada složeno je prema pravoj karti, u mjerilu 1 : 2.

- **Kamo:** Europski trg, Kaptol s katedralom, Dolac, Tkalčićeva, Kamenita vrata, Markov trg, Strossmayerovo šetalište i Lotrščak, Ilica, Cvjetni trg, Zrinjevac, Tomislavac i Glavni kolodvor.
- **Vrata u Divljinu:** na Europskom trgu je niz teleportera, po jedan za svaki kraj.
- **Vožnja:** plavi tramvaj staje na Trgu, Zrinjevcu i Ilici, a uspinjača vozi na Gornji grad. Tramvaj stane i pozvoni ako je pas na tračnicama.
- **Zadaci:** Dora vodi u šetnju gradom, baka Marica s Dolca šalje štrukle trubaču na Zrinjevac, a slastičarka Mila traži šest štenaca u psećem gradiću na Ribnjaku.

#### Advent (24. 12. – 6. 1.)

Štandovi u Zagrebu i na Trgu pobjede u Brodu za kosti prodaju poslastice kojih inače nema (fritule, štrukli, kesteni…), ukrase i rekvizite. Poslastice imaju dnevno ograničenje, a ukrasi i rekviziti ostaju zauvijek. Na Tomislavcu je klizalište: zatrči se i pas klizi. Svaki dio grada ima svoje blagdanske melodije, ukupno 28.

#### Doček s dronovima

![Dronovi nad Trgom](slike/docek.jpg)

- **Probe:** svaki dan u 17, 18, 19, 20, 21 i 22 h po hrvatskom vremenu, po četiri i pol minute.
- **Veliki doček:** 31. 12. od 23:50 do 00:15, s odbrojavanjem. Isto vide svi igrači, u Zagrebu i u Brodu. **E** (🐾 na mobitelu) diže pogled u nebo.
- **Paket:** tko uđe u igru prije ponoći, dobiva novogodišnji šeširić, svjetleću ogrlicu, svjetleći štapić, mjehuriće, papirnate trake i trubicu. Rekviziti su pod Pokreti (🎭). Ničeg što puca nema, da se nijedan pas ne prestraši.

Raspored je u `docek-podaci.js`, crteži u `dronovi.js`, a karta grada u `scripts/zagreb-karta`.

### Divljina (otvoreni svijet s gradnjom, od prve razine)

![Bazen, brdo i kućica na gradilištu](slike/kopanje.jpg)

**Vodič Tin** na Livadi u Brodu vodi kroz kamena vrata u Divljinu. U sredini je stara dolina: Hrastova šuma, Kameni brijeg, Jezero Zrcalo s otočićem, potok sa starim mlinom i Maglene močvare s ruševnom kulom. Oko nje je osam krajeva (Snježni vrhovi, Stara prašuma, Kristalna visoravan, Crveni kanjon, Zlatne dine, Veliko jezero, Cvjetna polja i Gljivlja šuma), a na istoku je Sportski svijet.

1. **Skupljanje:** grančice, travke, kamenčići, perca i žirevi leže po tlu i obnavljaju se svaka 3 minute (isti za sve, a svaki pas skuplja svoje). Samo prođi preko njih, **F** ih obasja.
2. **Šapice i grebanje:** stani uz grm, brezu, hrast, stijenu ili žilu rude i pritisni **E**. Pas grebe dok se izvor ne sruši, a onda izraste natrag. Izvori su osobni: drugim igračima isto stablo i dalje stoji. Jači izvori traže jače šapice koje sam izradiš: pruće (razina 1) → kožnate (4) → kremene (7) → željezne kandže (12, nacrt) → kristalne (16, nacrt). Šapice se troše i raspadnu: pruće izdrži 13 breza ili 17 glinenih obala, kožnate 13 hrastova, kremene 15 stijena, željezne 18 žila rude, a kristalne 30. Jače šapice na mekšem izvoru troše se 40 % manje po razini razlike. Bose šape ne troše se nikad.
3. **Izrada (G):** daske, uže, slamnati blokovi, cigle, kameni blokovi, staklo, željezne šipke, platno i kolači. Neki recepti trebaju radni panj, glinenu peć ili kamenorezačku klupu (javne su na Vatrištu, a možeš ih sagraditi i doma).
4. **Parcela i gradnja:** parcele su od 32 × 32 m. Prva je besplatna, a za kosti ih možeš imati do pet i na svaku se teleportirati. Slobodne imaju zeleni rub i natpis; stani unutra i dodirni **🏡 Uzmi parcelu** (tvoja ima zlatni rub). Na gradilištu je dolje traka s dijelovima: dodir na dio i gradiš ispred psa (✅), 🐾 vraća običnu šapu. Gradi po mreži od 2 m: pod, zidovi (pola zida, zabat, luk), prozori, vrata, blokovi, stupovi, ograde, krovovi (kosi, strmi, vanjski i unutarnji kut, sljeme, ravni, krov kule), stepenice (obične, niske, rampa, zavojite), do 16 katova (32 m) i do 1000 dijelova. Za fino slaganje su **kocke** (1 × 1 × 1 m) i **ploče** (pola kocke): stavljaju se u četvrtinu polja i slažu po pola metra u visinu, kao u Minecraftu. Materijali po razini psa: slama (1), drvo (3), kamen (8), cigla (11), željezo (15). Rušenje vraća sav materijal. **Kopanje (⛏️ ili T):** zemlja na parceli je od kocaka 1 × 1 m, besplatna, do 10 m u dubinu i 15 m u visinu. Dodir ili lijevi klik makne kocku, desni je doda, a držanjem se radi bez prestanka (1 × 1 ili 3 × 3). Ispod kuće može podrum, a kanta vode napuni cijelu rupu. Pravila su u `tlo-parcele.js`, crtanje i sudari u `tlo-kocke.js`, a upravljanje u `kopanje.js`. Radi i sa strane: u okomitoj stijenci nastaju udubine i tuneli, a dodana kocka može viriti iz nje. Iz duboke rupe vodi gumb „⬆️ Izađi iz rupe” ili držanje skoka. U tunelu se ne postavljaju dijelovi i ne može biti vode.
   - **Čopori (☰ → Moj čopor ili tipka točka):** stalna ekipa koja zajedno gradi na svojim gradilištima. Od 5. razine psa, 300 kostiju. Čopor ima blagajnu, razine 1–5, uloge (štene, član, čuvar, vođa), širenje i spajanje susjednih gradilišta, štand, zanatsku klupu i okupljanje uz vatru. Cijenu na štandu procjenjuje igra (`cijene.js`), a prodavač bira 80, 100 ili 120 %. Povijest gradnje i zemlje čuva se 7 dana, a vraćaju je vođa i čuvari. Pravila drži domaćin (`copor-host.js`, brojke u `copor-podaci.js`), prozor je u `copor.js`, a gradnja u `copor-gradnja.js`.
5. **Farma:** gredice (mrkva, kukuruz, bundeva, pamuk) rastu po stvarnom vremenu i dvostruko brže uz vodu. Kokošinjac nahranjen kukuruzom daje jaja i perca.
6. **Noć:** svakih 16 minuta padne 4 minute mraka (isti sat za sve). Sjene dolaze krasti iz sanduka. Laj (**B**), baklje i lanterne, zvono i strašila ih tjeraju. Slamu probiju brzo, drvo sporije, kamen jedva, a ciglu i željezo nikad. Željezna škrinja i skrivena jazbina su sigurne. Ništa se ne ruši.
7. **Graditelj i stablo Divljine:** grebanje, izrada, gradnja i obrana daju Graditelj XP i bodove za 13 vještina u tri grane (Grebač, Graditelj, Čuvar).
8. **S prijateljima:** domovi svih pasa u Divljini vide se kod svih, srušeni izvori su srušeni za sve, a lavež bilo kojeg psa tjera sjene. Dom se sprema uz psa i putuje s njim na svaki server.

Questovi: **Šape u divljini** i **Čuvar parcele** kod Tina na Vatrištu, **Moj dom** i **Mala farma** kod Mlinara Stipe uz stari mlin (on prodaje i sjeme, zemlju i nacrte).

#### Osam čuda Divljine

![Osam čuda Divljine](slike/cuda.jpg)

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

![Vlakić](slike/vlakic.jpg)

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

### Sportski svijet (Divljina)

![Utrka automobila](slike/utrka.jpg)

![Buggy leti s Velike dine](slike/buggy.jpg)

S karte otputuješ odmah. Na trgu je ploča sa svim sportovima. Biraš igraš li protiv botova ili prijatelja, veličinu ekipe i koliko su botovi jaki.

Prvi put igraš na težini Lako: zelena polja su šira, a botovi griješe i pričekaju te kad pobjegnu. Nakon dvije pobjede zaredom igra predloži jače botove, a nakon dva poraza lakše. Pod **Pravila** možeš umjesto obične igre odabrati zabavno pravilo, npr. Lopta s Mjeseca, Turbo kosti ili Bomba! Na vrhu ploče je **Sport dana**, čija prva igra nosi dvostruku nagradu, i **🎲 Iznenadi me** za one koji ne znaju što bi igrali. U svakom sportu skupljaš značke: pobjeda protiv lakih, srednjih i teških botova te isprobano zabavno pravilo.

| Sport | Kako se igra |
|---|---|
| ⚽ Nogomet | od 1 na 1 do 5 na 5, s golmanima |
| 🏀 Košarka | do 3 na 3, ili trening |
| 🛹 Skateboard | kombinacije trikova u skate parku |
| 🏎️ Automobili, 🏍️ motori, 🚲 bicikli | svaki na svojoj stazi, do 8 vozača |
| 🏜️ Buggy reli po dinama | gotovo tri kilometra pijeska, deset skokova, četiri buggyja, do 8 vozača |
| ✈️ Avion i 🪁 zmaj | slobodan let, utrka i slijetanje na metu; W je gas, S kočnica, ↑ i ↓ nos |
| 🥌 Curling | do 4 psa po ekipi, metenje nosi kamen dalje |
| 🏃 Atletika | trčanje i prepone, skok u dalj, koplje |
| 🏊 Voda | plivanje, skokovi u vodu, veslanje |
| 🎾 Tenis | pravi teren, servis i gemovi, jedan na jedan ili u paru |
| 🏓 Stolni tenis | jedan na jedan ili u paru |

**Vozila** biraš u prozoru utrke: četiri auta, četiri motora, četiri bicikla, tri aviona i tri zmaja. Na Papuku biraš i sanjke i bob. Trake pokazuju u čemu je koje bolje, a nijedno nije najbolje u svemu.

**Moći u utrci automobila:** iz šarenih kutija stanu dvije. **E** baca naprijed, **Q** iza sebe, **F** ih zamijeni. Sapunica i loptica idu na obje strane, a veliki lavež zavrti sve na strani na koju laješ.

![Teniski teren](slike/tenis.jpg)

### Zajednička događanja

![Ples na bojama](slike/dogadanje.jpg)

Svakih nekoliko minuta u Divljini i Brodu krene igra za sve pse u blizini: ples na bojama, zvjezdana kiša, kanjonska utrka, Brodsko kolo oko fontane, bubnjevi Tvrđave i druge. Pozvati je možeš i s ploče, a gumb **Kreni** vodi ravno onamo. Svaki pas dobije svoju škrinju.

### Mini igre na otvorenom

Leteći disk i šarene ploče (Brod), pecanje na Savi (Poloj), pseći nogomet (Ramarin) i još tri. Svaka ima zvjezdice i rekord, a svaki dan je jedna **igra dana**.

### Dolina skloništa (stvarni psi koji traže dom)

![Dvorište skloništa](slike/sklonista.jpg)

Otvoreni svijet u kojem svako sklonište ima dvorište s psećim hotelom, a u njemu žive psi koji su stvarno u tom skloništu.

1. **Stvarni psi:** popis se svaka 3 sata čita s javnih stranica (Azil Dumovec, Sretna šapica Slavonski Brod). Novi pas dođe u dvorište, a pas kojeg više nema na stranici ode i iz igre. Boje, uši, rep i veličinu model procijeni s fotografije.
2. **Život u dvorištu:** psi se love, skaču, njuškaju i drijemaju zajedno, a njegovatelji ih hrane, četkaju, bacaju loptu i vode u šetnju.
3. **Briga:** priđi psu za karticu (ime, sklonište, pasmina, dob) i pritisni **E**: nahrani, natoči vodu, ohrabri, loptica, šetnja. Za šetnju biraš krug po aleji, dulji put ili slobodnu šetnju, a pas ide na povodcu uz tebe. Svaka briga vrijedi jednom dnevno i daje XP, kosti i materijal za Divljinu.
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

## Oprema, poslastice i vještine

![Psi u različitoj odjeći](slike/ukrasi.jpg)

- **85 stalnih predmeta** i nasumični plijen u 6 slotova: ogrlica, prsluk, kapa, naočale, cipelice i privjesak. Trajni efekti, 3D prikaz na psu. Boja imena pokazuje rijetkost: obična, rijetka, epska, legendarna.
- **Razine i rijetkosti opreme:** nađeni predmeti imaju razinu i jednu od osam rijetkosti (otrcano, obično, neobično, rijetko, epsko, legendarno, mitsko, pradavno). Viša rijetkost nosi više nasumičnih dodataka, a od legendarnog i posebnu moć. Pas nosi predmet kad doraste njegovoj razini, a najjači traže i riješene questove. Nagrade iz questova i zbirki te sve što je pas imao prije nose se odmah.
- **Oprema stari:** do šest razina iznad predmeta pas dobiva punu snagu, a zatim 3 % manje po razini, najmanje 30 %. U kovačnici je podigneš na razinu psa.
- **Plijen** daju rupe s blagom, škrinje, questovi, tajne, medalje, tamnice i pohodi. Šanse i jamstva pišu u igri: radionica (J) → 📖 Rijetkosti. Nakon najviše 8 predmeta dolazi rijedak, nakon najviše 60 legendaran.
- **4 kompleta** (Vučji čopor, Savska vidra, Mudra sova, Tragač blaga) daju bonus za 2, 4 i 6 dijelova.
- **Kovačnica (J):** promijeni dodatak, podigni predmet na razinu psa, skuj novi ili spoji tri ista u jedan bolji. Cico svaki dan nudi tri nova predmeta.
- **6 poslastica**: buffovi 5–30 min (brzina, njuh, skok, lavež, XP, sve). Spremaju se u torbu i jedu kasnije.
- **Torba**: 12 mjesta + proširenja kod Cice u Polju.
- **Razine 1–50**: prvih 20 traži isti XP kao prije, a nakon 50. svakih 4.000 XP daje zvijezdu za trajne male bonuse. Odmoran pas dobiva +50 % XP-a, a uz prijatelja u blizini svi dobivaju +10 %.
- **Staza nagrada (X)**: svaka razina ima nagradu koju preuzmeš, a 10., 20., 30., 40. i 50. donose i trag šapa.
- **12 moći i velika moć svakog psa**: juriš, vodohod, pjesma čopora, sidro… Uče se i jačaju bodovima moći. Isključene su u natjecanjima, a one za kretanje i u labirintu i tamnicama sa zagonetkama.
- **Majstorstva i slava**: 12 majstorstava po 5 stupnjeva daje bodove slave i ligu koju vide i drugi igrači (Y).
- **Stablo vještina (K):** 109 čvorova u šest grana, po jedna za svaku osobinu. Tu su, među ostalim, Kopač, Plivač, Akrobat (dvostruki skok), Tragač, Arheolog i Supernjuh.
- **Bodovi** kroz razine, questove i prvih pet treninga kod Borisa na livadi.
- **Osobine (C), kao u D&D-u:** svaki pas ima 6 atributa: **Snaga** (kopanje, lavež, guranje teških stvari), **Spretnost** (brzina, skok), **Izdržljivost** (plivanje, trajanje poslastica), **Njuh** (njuškanje, vidiš dalje, sreća u kopanju), **Pamet** (više XP-a) i **Šarm** (više kostiju, popust u dućanima, koze te slušaju s veće udaljenosti). Svaka razina do 20. daje **2 boda**, a poslije po jedan, koje sam rasporediš (najviše 20 po atributu). Prvo resetiranje je besplatno, kasnije 150 🦴. Oprema i privjesci daju dodatne bodove.
- U osobinama vidiš svaki stat i **odakle dolazi**: pasmina, oprema, vještine, osobine, poslastice.
- **Više od 170 postignuća**, uključujući heroja azila, glumca (pokreti), vrijedne šape (dnevni zadaci), jahača, pilota, bikersku kolonu, kozara, sportaša i stvarnog šetača (Šapa po šapa).

**Jahanje:** priđi konju u paddocku i pritisni **E**. Dok jašeš, brži si i vidiš dalje; **E** ponovno za sjahati.
