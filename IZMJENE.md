# 🆕 Popis izmjena

[← Natrag na početak](README.md)

Najnovije je na vrhu. Uz verziju stoji poveznica na izmjenu na GitHubu, gdje su i detalji. Mali popravci skupljeni su uz veću verziju kojoj pripadaju.

## 26. prosinca 2026.

- **1.88.1 Doček svima u istom trenutku i bez zastajkivanja:** odbrojavanje i dronovi prate točno vrijeme s poslužitelja, pa ponoć stigne svima zajedno i kad sat na uređaju kasni ili žuri. Kad je na trgu mnogo igrača, dalji psi crtaju se lakše, s istim bojama i odjećom, pa igra teče glađe, najviše na mobitelu. [#207](https://github.com/geekranius/Brodske-Sape/pull/207)
- **1.88.0 Božićni Zagreb i doček s dronovima:** otvoreni svijet ima glavni trg, a to je pravo središte Zagreba. Ulice, trgovi i zgrade stoje kao u stvarnosti: Trg bana Jelačića, Dolac, Kaptol, Tkalčićeva, Gornji grad, Cvjetni trg, Zrinjevac i sve do Glavnog kolodvora. Voze plavi tramvaji i uspinjača, na Tomislavcu je klizalište, na Ribnjaku pseći gradić, a s Europskog trga teleporteri vode u sve krajeve Divljine. Na adventskim štandovima se za kosti kupuju fritule, štrukli i 14 novih ukrasa. U Zagrebu i Brodu svira 28 novih blagdanskih melodija, ljudi žamore, a Brođani nose božićno ruho. Umjesto vatrometa nebom crtaju dronovi: probe su svaki dan u puni sat od 17 do 22 h, a veliki doček počinje 31. 12. u 23:50. Tko uđe u igru prije ponoći, dobiva šeširić, svjetleću ogrlicu i rekvizite za slavlje. Ništa ne puca. [#205](https://github.com/geekranius/Brodske-Sape/pull/205)
- **1.87.1 Chat i imena bez psovki i linkova:** poruka sa psovkom, uvredom, linkom ili mail adresom se ne pošalje, a igra kaže zašto i ostavi je u polju da se popravi. Isto vrijedi za ime igrača, ime psa i pasminu. Prepoznaju se i prerušene riječi (brojke umjesto slova, razmaci, zvjezdice, ćirilica). Provjerava i server i igra koja poruku prima, pa štiti i na tuđim serverima. [#204](https://github.com/geekranius/Brodske-Sape/pull/204)
- **1.87.0 Novi izgled marke:** igra ima novi logotip, ikonu i maskotu, haskija plavih očiju. Haski čeka na ekranu učitavanja i u dobrodošlici, a gumbi, rubovi prozora i ikone karte, igrača, krajeva i skloništa nose nove boje. Nova je i slika koja se vidi kad netko podijeli link.

## 25. prosinca 2026.

- **1.86.0 Mjesto za zahvale pokroviteljima:** pripremljena je ploča na Trgu i redak na ekranu učitavanja, s oznakom „Sponzorirano”. Zasad je sve isključeno i u igri se ništa ne vidi. [#202](https://github.com/geekranius/Brodske-Sape/pull/202)
- **1.85.0 Svatko može imati svoj server:** nova [licenca](LICENSE.md) dopušta vlastiti server sa službenom igrom, a za njega postoji i Docker. Prijava na račun radi samo na službenoj adresi igre, pa lozinku ne može vidjeti nitko tko vodi server. Kućni server (`server.mjs`) zato igra bez računa i napredak čuva na tom računalu. Na račun više ne može nemoguće velik XP ili broj kostiju. Usred igre opet stižu poruke računa: da se s istim psom igra na drugom mjestu, kod za Šapu po šapa i nagrade iz aplikacije. [#201](https://github.com/geekranius/Brodske-Sape/pull/201)

## 24. prosinca 2026.

- **1.84.6 Ništa se ne gubi i uvijek ima izlaza:** „Na početnu” opet radi. Mini igre, izazovi, treninzi, pas-golf i kolona imaju gumb ✕, a vrijeme u mini igrama, izazovima i treninzima čeka dok je otvoren prozor, razgovor ili chat. Nedovršeni „Moj pas”, isprobani ukrasi i upisano u Zajednici, Računu i na stranici skloništa ostaju. Poklon ide igraču kojeg si odabrao, a brisanje stabla traži potvrdu. Gumbi u vodi, vlakiću i na pecanju pišu što rade. [#198](https://github.com/geekranius/Brodske-Sape/pull/198)
- **1.84.5 Nitko ne zapne u utrci:** auto, motor, bicikl ili buggy okrenut u krivi smjer nakon kratkog vremena sam se okrene natrag. Tko u utrci aviona sleti ili zapne na tlu, avion ga nakon tri sekunde opet digne kod zadnjeg koluta. Klizanje u autu počne i kad gumb držiš prije skretanja, a gumb „Guraj” u bobu nestane kad guranje završi. Savjeti u utrkama i na snowboardu pišu ono što stvarno treba pritisnuti i ne ponavljaju se svakih nekoliko sekundi. [#197](https://github.com/geekranius/Brodske-Sape/pull/197)
- **1.84.4 Veslanje i gumbi:** čamac uz bove više ne stane, a gumb pritisnut dok se vesla vraćaju ne propadne. Veliki gumb u svakom sportu i vožnji piše što stvarno radi (vuci, klizi, turbo, koči…), a trk se ne vidi gdje ne radi ništa. [#196](https://github.com/geekranius/Brodske-Sape/pull/196)
- **1.84.3 Prijava buga se ne gubi:** što napišeš u prijavu ostaje sačuvano dok je ne pošalješ ili sam ne obrišeš, i kad igra završi, prozor se zatvori ili se stranica ponovno učita. Prozor prijave više se ne zatvara sam kad igra završi ili otvori svoj prozor, a uz prijavu ostaju podaci iz trenutka kad je pisanje počelo. [#195](https://github.com/geekranius/Brodske-Sape/pull/195)
- **1.84.2 Igranje kontrolerom:** palicom ili križićem biraš bilo koji odgovor u razgovoru (prije su se mogla odabrati samo prva tri ili istaknuti), a upute, zadaci i razgovori pišu gumbe kontrolera kad igraš njime. Iz sporta izlaziš s View, a izbor kaže kojim gumbom. U skate parku botovi voze dalje s istog mjesta kad vodeći igrač ode, a ekipa za pohod nakon odigranog pohoda više ne čeka psa koji je izašao. Na mobitelu je ✕ za izlaz lakše pogoditi, a u curlingu ga više ne prekriva karta. [#194](https://github.com/geekranius/Brodske-Sape/pull/194)
- **1.84.1 Sportovi u društvu:** u igri s prijateljima svima vrijeme teče jednako, pa ni spor mobitel ni odlazak u drugu aplikaciju ne mijenja rezultat. Kad vodeći vozač izađe iz utrke, botovi voze dalje svojim tempom. Tko dođe usred utrke, vidi aute i motore, a ne pse koji klize cestom. U trčanju, plivanju i veslanju ostali čekaju najviše 40 sekundi nakon prvoga u cilju. [#193](https://github.com/geekranius/Brodske-Sape/pull/193)
- **1.84.0 Lakši i raznovrsniji sportovi:** tko igra prvi put, sada stvarno može pobijediti. Na lakom su zelena polja šira, pas se na crti odrazi sam, a botovi griješe i pričekaju. Dvije pobjede zaredom donesu jače botove, dva poraza lakše. Uz običnu igru biraš i zabavna pravila: lopta s Mjeseca, turbo kosti iznad staze, koplje u metu, skok „bomba”, kiša kutija i još dvadesetak. Svaki dan jedan sport nosi dvostruku nagradu, „Iznenadi me” bira umjesto tebe, a u svakom sportu skupljaš značke. [#192](https://github.com/geekranius/Brodske-Sape/pull/192)
- **1.83.0 Raznovrsnija igra:** uz svjetlosne stupove čeka osam novih događaja (pačići, pismo na vjetru, tamburaš, šeširi, vila i drugi), a isti se ne ponovi dvaput zaredom. Revanši u mini igrama imaju nova skrovišta, staze i pjesme, tamnice pamte tvoj rekord, dnevnih zadataka je sedam više, a likovi ne ponavljaju istu rečenicu. Sitnice s tla više ne zatrpaju torbu prije prve breze, a kod mlinara Stipe E otvara razgovor umjesto da puni kantu. [#191](https://github.com/geekranius/Brodske-Sape/pull/191)
- **1.82.0 Gas i kočnica u zraku:** avion i zmaj sada ubrzavaju na W i usporavaju na S, strelice gore i dolje miču nos, a Shift je turbo u avionu. Sporija letjelica skreće oštrije, a kočnicom avion nježno sleti. Na mobitelu su za to dva nova gumba, a na kontroleru RT i LT. Avion i kolutovi više ne znaju nestati na početku utrke. [#190](https://github.com/geekranius/Brodske-Sape/pull/190)
- **1.81.0 Veći skate park i lakši trikovi:** pas više ne propada u rampe, park ima veliki stol, vulkan, valove i deset ograda. Jedan pritisak je i skok i trik, a na ekranu piše što sada pritisnuti dok pas ne nauči sve poteze. Lakše je i na snowboardu. [#189](https://github.com/geekranius/Brodske-Sape/pull/189)
- **1.80.0 Tenis:** pravi teniski teren u Sportskom svijetu, uz stolni tenis. Trčiš po cijelom terenu, serviraš u dva koraka i biraš topspin, rezani, kratku ili lob, a visoku lopticu pas smečira. Broji se kao u pravom tenisu (15, 30, 40, gem), jedan na jedan ili u paru, protiv botova ili igrača. Brzina, okretnost, snaga, preciznost i izdržljivost psa mijenjaju igru. [#188](https://github.com/geekranius/Brodske-Sape/pull/188)
- **1.79.0 Buggy reli po dinama:** najveća staza u igri, 2,8 km pijeska s deset skokova, kostima zmaja i oazom. S dina se stvarno leti, mekani pijesak koči, a dobar doskok puni nitro. Biraš jedan od četiri buggyja, na jedan ili dva kruga. [#186](https://github.com/geekranius/Brodske-Sape/pull/186)
- **1.78.0 Izbor vozila i dvije moći:** u utrkama, letenju, sanjkanju i bobu biraš vozilo. Svako drukčije izgleda i vozi se, s prednostima i manama. U auto stanu dvije moći iz kutija: E baca naprijed, Q iza sebe, a F ih zamijeni, i sve to piše na ekranu. Karta, mjesto i krug u utrkama opet se vide. Botove se može prestići: svaki vozi svojim tempom i pričeka te kad pobjegne. [#187](https://github.com/geekranius/Brodske-Sape/pull/187)
- **1.77.0 Tipke umjesto klikova:** za laptop s touchpadom **J** je lijevi klik, a **K** desni: u sportu, na dasci, u hokeju, gradnji i kopanju. Strelice okreću kameru kad hodaš s WASD. Miš radi kao i prije. [#184](https://github.com/geekranius/Brodske-Sape/pull/184)
- **1.76.2 Nova verzija ne prekida igru:** server prelazi na novu verziju tek kad nitko nije usred sporta, izazova, pohoda ili tamnice. Ako netko zaigra dok traje odbrojavanje, prijelaz se odgađa. Odbrojavanje se sada vidi i u curlingu. [#183](https://github.com/geekranius/Brodske-Sape/pull/183)
- **1.76.1 Klase pasa u najtežim tamnicama:** Mudracu se prva pogreška u sobi stvarno ne broji, ni kad pas padne, ni kad ga zahvati valjak, a kod čuvara ne odnosi srce. Skakaču most i zavjesa stoje dulje i kad je u dubokoj tamnici bez ekipe. [#182](https://github.com/geekranius/Brodske-Sape/pull/182)
- **1.76.0 Sport s mišem i uobičajenim tipkama:** lijevi klik je glavni udarac ili šut, desni dodavanje, E uzima loptu, Q je finta, a Esc izlazi. Brojevi više ne troše moći i hranu usred igre. Svaka igra ima ploču „Kako se igra”, sport se pokreće bilo gdje na njegovu terenu, a u košarci lopta ostaje kod psa u skoku i šut sam cilja prema košu. [#181](https://github.com/geekranius/Brodske-Sape/pull/181)
- **1.75.1 Instalacija na svakom uređaju:** gumb „Instaliraj igru” stoji istaknut na početnom ekranu dok igra nije instalirana. Gdje preglednik to ne može jednim klikom, pokaže kratke upute sa slikama baš za taj uređaj, a iz Facebooka i sličnih aplikacija prvo otvori pravi preglednik. [#180](https://github.com/geekranius/Brodske-Sape/pull/180)
- **1.75.0 Server sam prelazi na novu verziju:** javni server više ne čeka da svi izađu. Pričeka kraj utakmica i pohoda, minutu ranije pokaže odbrojavanje, a igrači se zatim automatski vrate u igru s istim psom. [#179](https://github.com/geekranius/Brodske-Sape/pull/179)
- **1.74.9 Lakši početak za nove igrače:** njuh i strelica vode ravno do zadatka, a ne u ogradu. Vodič Tin i kapetan Šime više ne odvedu psa slučajno, „Što sada” vodi do broda za Poloj, a u igri skrivača strelica pokazuje djecu. Vlastiti pas može se napraviti bez fotografija, a u torbi je prvo oprema koju pas već smije nositi. [#178](https://github.com/geekranius/Brodske-Sape/pull/178)
- **1.74.8 Večer s prijateljima:** prijatelji vide psa kojeg šećeš u skloništu, curling pokazuje gdje će kamen stati i uvijek ima kraj, a čopor javi kad stigne molba i kad te prime. [#177](https://github.com/geekranius/Brodske-Sape/pull/177)
- **1.74.7 Pregled očima iskusnog igrača:** osvježavanje stranice više ne vraća psa nekoliko sekundi unatrag. Strelica do dubokih tamnica prvo vodi u one u koje pas smije sam. Dulji sportovi daju veću nagradu, protivnikovo bacanje u curlingu može se ubrzati, a utrka protiv botova završi i kad stojiš. U torbi je novi gumb „Obuci najjače”, a pločice na zaslonu manjeg računala više se ne prekrivaju. [#176](https://github.com/geekranius/Brodske-Sape/pull/176)
- **1.74.6 Pregled questova i priča:** upute i strelice pokazuju pravo mjesto, a dnevnik kaže što treba za zaključan quest. Curling uvijek završi, a u engleskoj igri opet rade „Pas pilot”, zagonetka sa zrcalima, pogled odozgo u gradnji i prijava skloništa. [#173](https://github.com/geekranius/Brodske-Sape/pull/173)
- **1.74.5 Igra u društvu:** prijeđen pohod opet otključava sljedeći izazov i diže rang klase, pa se quest „Pravi čopor” može završiti. U sportu nitko ne ispada zbog kratkog prekida veze, hokej se nastavlja kad domaćin ode, a u košarci nakon koša protivnik ima vremena iznijeti loptu. [#175](https://github.com/geekranius/Brodske-Sape/pull/175)
- **1.74.4 Ljepši i čišći izgled:** brda u daljini više nisu odrezana, noću nema oštrog ruba svijeta, natpisi stanu na ploče, a poruke ne prekrivaju popis questova. [#174](https://github.com/geekranius/Brodske-Sape/pull/174)
- **1.74.2 Šetnje u skloništima:** pas ide uz tebe na povodcu i više ne zaostaje. Biraš krug po aleji, dulji put ili slobodnu šetnju. [#172](https://github.com/geekranius/Brodske-Sape/pull/172)

## 23. prosinca 2026.

![Utrka automobila u Sportskom svijetu](docs/slike/utrka.jpg)

- **1.74.1 Pregled vještina i napredovanja:** svaka vještina i oprema radi ono što piše, a nagrade za razine su u punoj snazi. [#171](https://github.com/geekranius/Brodske-Sape/pull/171)
- **1.74.0 Olimpijski sportovi:** curling, trčanje i prepone, skok u dalj, koplje, plivanje, skokovi u vodu, veslanje i stolni tenis. [#168](https://github.com/geekranius/Brodske-Sape/pull/168)
- **1.73.4** Sport krene i na serveru sa starijom verzijom igre. [#169](https://github.com/geekranius/Brodske-Sape/pull/169)
- **1.73.3 Traka za gradnju u dva reda:** 18 dijelova odjednom, a dio kuće mora stajati na tlu, zidu ili stupu. [#167](https://github.com/geekranius/Brodske-Sape/pull/167)
- **1.73.2 Kopanje sa strane:** udubine i tuneli u okomitoj stijenci. [#166](https://github.com/geekranius/Brodske-Sape/pull/166)
- **1.73.0 Dolina basni:** bibliobus vodi do Satira, kurjaka i ždrala, a Šuma Striborova dobiva tri nova mjesta. Ukupno 12 questova. [#164](https://github.com/geekranius/Brodske-Sape/pull/164), [#165](https://github.com/geekranius/Brodske-Sape/pull/165)
- **1.72.0 Sportski svijet:** nogomet, košarka, skateboard, utrke automobila, motora i bicikala te letenje avionom i zmajem. Snowboard dobiva trikove i Veliku stazu. [#159](https://github.com/geekranius/Brodske-Sape/pull/159), [#160](https://github.com/geekranius/Brodske-Sape/pull/160), [#161](https://github.com/geekranius/Brodske-Sape/pull/161)
- **1.71.0 Klizanje i hokej:** potezi na tipkama 1–5 i dvostruko veće klizalište. [#158](https://github.com/geekranius/Brodske-Sape/pull/158)
- **1.71.1, 1.71.2** Tipke i izbornici stalno su na zaslonu računala. Iz iskopane rupe lako se izađe. [#162](https://github.com/geekranius/Brodske-Sape/pull/162), [#163](https://github.com/geekranius/Brodske-Sape/pull/163)
- **1.70.0 Odjeća i bojanje:** 122 nova ukrasa, svi za kosti ili kroz igru. [#154](https://github.com/geekranius/Brodske-Sape/pull/154)
- **1.70.1, 1.70.2** Pecanje jednim gumbom, zadaci na velikoj karti i upozorenje prije osvježavanja stranice. [#155](https://github.com/geekranius/Brodske-Sape/pull/155), [#156](https://github.com/geekranius/Brodske-Sape/pull/156)
- **1.69.0** U Divljini su moći i hrana na traci 1–9. [#152](https://github.com/geekranius/Brodske-Sape/pull/152)
- **1.68.0 Čopori:** stalna ekipa koja zajedno gradi, s blagajnom, ulogama, štandom i poviješću gradnje. [#147](https://github.com/geekranius/Brodske-Sape/pull/147)
- **1.68.1** Izlaz iz igre na početni ekran. [#153](https://github.com/geekranius/Brodske-Sape/pull/153)
- **1.67.0 Kopanje i dizanje zemlje:** podrum, bazen i brdo na svom gradilištu. [#150](https://github.com/geekranius/Brodske-Sape/pull/150)
- **1.66.0 Više gradilišta** po igraču i teleport kući. [#148](https://github.com/geekranius/Brodske-Sape/pull/148)
- **1.65.0** Oprema stari s razinom psa, a u kovačnici se podiže. [#149](https://github.com/geekranius/Brodske-Sape/pull/149)
- **1.64.0 Sedam dubokih tamnica** s bosovima i relikvijama. [#146](https://github.com/geekranius/Brodske-Sape/pull/146)
- **1.63.0 Šest klasa pasa i osam pasa pomoćnika:** u pohod se može i bez prijatelja. [#144](https://github.com/geekranius/Brodske-Sape/pull/144)
- **1.62.0 „Isprobaj odmah”:** igra bez računa. [#141](https://github.com/geekranius/Brodske-Sape/pull/141)
- **1.62.1, 1.62.2** Kraći popis questova, jednostavnija karta i stablo vještina. [#142](https://github.com/geekranius/Brodske-Sape/pull/142), [#143](https://github.com/geekranius/Brodske-Sape/pull/143)
- **1.61.0 Igra na engleskom** i izbor jezika na ulazu. [#132](https://github.com/geekranius/Brodske-Sape/pull/132), [#136](https://github.com/geekranius/Brodske-Sape/pull/136)
- **1.61.2, 1.61.3** Igra radi u pregledniku unutar Facebooka i troši manje zahtjeva. [#138](https://github.com/geekranius/Brodske-Sape/pull/138), [#140](https://github.com/geekranius/Brodske-Sape/pull/140)
- **1.60.0 Ljepši vlakić** s psećom njuškom i jasnim upravljanjem. [#118](https://github.com/geekranius/Brodske-Sape/pull/118)
- **1.60.8 Nove zimske igre:** bob, Snowpark, umjetničko klizanje i hokej. [#133](https://github.com/geekranius/Brodske-Sape/pull/133)
- **1.60.10 Javni serveri** na naslovnici i izbor tko smije ući. [#135](https://github.com/geekranius/Brodske-Sape/pull/135)
- **1.60.1 do 1.60.9** Popravci iz prijava igrača: crna trava na mobitelu, karta po vrstama, slika ekrana uz prijavu i manje skidanje. [#119](https://github.com/geekranius/Brodske-Sape/pull/119), [#120](https://github.com/geekranius/Brodske-Sape/pull/120), [#121](https://github.com/geekranius/Brodske-Sape/pull/121), [#128](https://github.com/geekranius/Brodske-Sape/pull/128), [#129](https://github.com/geekranius/Brodske-Sape/pull/129), [#134](https://github.com/geekranius/Brodske-Sape/pull/134)
- **1.59.0** Skok u grožđe u Vinogorju i skrivača s ježićima na Dilju. [#117](https://github.com/geekranius/Brodske-Sape/pull/117)
- **1.58.0 „Čitaj mi”** za djecu koja još ne čitaju. [#116](https://github.com/geekranius/Brodske-Sape/pull/116)
- **1.57.0** Događanja na Gajni i u Šumi Striborovoj. [#114](https://github.com/geekranius/Brodske-Sape/pull/114)
- **1.57.1** Mirniji početak za novog igrača. [#115](https://github.com/geekranius/Brodske-Sape/pull/115)
- **1.56.0 Događanja u Brodu:** kolo oko fontane, bubnjevi Tvrđave, obrana povrća i splav. [#113](https://github.com/geekranius/Brodske-Sape/pull/113)
- **1.55.0 Prozor „Što je novo”** za igrače koji se vrate. [#107](https://github.com/geekranius/Brodske-Sape/pull/107)
- **1.55.1 do 1.55.5** Napredak se ne gubi između uređaja, igra radi i kad poslužitelj ne odgovara, a Brodski trojac može završiti svaki pas. [#108](https://github.com/geekranius/Brodske-Sape/pull/108), [#109](https://github.com/geekranius/Brodske-Sape/pull/109), [#110](https://github.com/geekranius/Brodske-Sape/pull/110), [#111](https://github.com/geekranius/Brodske-Sape/pull/111), [#112](https://github.com/geekranius/Brodske-Sape/pull/112)
- **1.53.0, 1.54.0** Ljepše tamnice i Kukuruzni labirint od pravog kukuruza. [#103](https://github.com/geekranius/Brodske-Sape/pull/103), [#106](https://github.com/geekranius/Brodske-Sape/pull/106)
- **1.51.0, 1.52.0 Priča „Zvijezde Velikog Psa”** u osam poglavlja, za razine 28–50. [#101](https://github.com/geekranius/Brodske-Sape/pull/101), [#102](https://github.com/geekranius/Brodske-Sape/pull/102)
- **1.50.0 Božić u igri:** okićen Brod, darovi i zajedničko kićenje bora. [#100](https://github.com/geekranius/Brodske-Sape/pull/100)
- **1.49.0** Jasan cilj do 50. razine i manje crtanja u daljini. [#98](https://github.com/geekranius/Brodske-Sape/pull/98)
- **1.47.0 Ljepši grad** i krajevi izvan Divljine. [#96](https://github.com/geekranius/Brodske-Sape/pull/96)
- **1.45.0, 1.46.0, 1.48.0** Popravci događanja, čuda i strelica u Divljini. [#94](https://github.com/geekranius/Brodske-Sape/pull/94), [#95](https://github.com/geekranius/Brodske-Sape/pull/95), [#97](https://github.com/geekranius/Brodske-Sape/pull/97)
- **1.44.0** Svaki kraj Divljine dobiva svoju priču i zadatak. [#93](https://github.com/geekranius/Brodske-Sape/pull/93)
- **1.43.0 Devet zajedničkih događanja u Divljini**, trgovci i škrinje za svakog igrača posebno. [#89](https://github.com/geekranius/Brodske-Sape/pull/89), [#90](https://github.com/geekranius/Brodske-Sape/pull/90), [#91](https://github.com/geekranius/Brodske-Sape/pull/91), [#92](https://github.com/geekranius/Brodske-Sape/pull/92)

## 22. prosinca 2026.

![Vlakić kroz Divljinu](docs/slike/vlakic.jpg)

- **1.42.0 Energija psa:** trk, skok i kopanje troše energiju, a hrana je vraća. Odrasli mogu azilu pokloniti bon ako ga prima. [#85](https://github.com/geekranius/Brodske-Sape/pull/85), [#86](https://github.com/geekranius/Brodske-Sape/pull/86), [#88](https://github.com/geekranius/Brodske-Sape/pull/88)
- **1.41.0 Osam čuda Divljine i vlakići:** velike igračke, šest vlakića i jedanaest mostova. [#77](https://github.com/geekranius/Brodske-Sape/pull/77), [#78](https://github.com/geekranius/Brodske-Sape/pull/78), [#79](https://github.com/geekranius/Brodske-Sape/pull/79), [#81](https://github.com/geekranius/Brodske-Sape/pull/81)
- **1.41.1 do 1.41.4** Snimke pravog laveža, izmišljeni jezik likova i gumbi koji uvijek reagiraju. [#82](https://github.com/geekranius/Brodske-Sape/pull/82), [#83](https://github.com/geekranius/Brodske-Sape/pull/83), [#84](https://github.com/geekranius/Brodske-Sape/pull/84), [#87](https://github.com/geekranius/Brodske-Sape/pull/87)
- **1.40.0 Novi početni ekran, izbornici i ljepši svijet:** drveće, kuće, kiša, duga i snijeg. [#70](https://github.com/geekranius/Brodske-Sape/pull/70), [#71](https://github.com/geekranius/Brodske-Sape/pull/71), [#74](https://github.com/geekranius/Brodske-Sape/pull/74)
- **1.39.0 Živi pas:** novi hodovi, izrazi lica, efekti i odjeća po mjeri. [#73](https://github.com/geekranius/Brodske-Sape/pull/73)
- **1.39.1 Glazba po krajevima:** svaki kraj ima svoju melodiju. [#75](https://github.com/geekranius/Brodske-Sape/pull/75)
- **1.38.0 Vodič „Što sada?”** i uravnotežene nagrade. [#67](https://github.com/geekranius/Brodske-Sape/pull/67), [#68](https://github.com/geekranius/Brodske-Sape/pull/68), [#72](https://github.com/geekranius/Brodske-Sape/pull/72)
- **1.37.0 Ultra grafika** i izbor kvalitete slike. [#66](https://github.com/geekranius/Brodske-Sape/pull/66)
- **1.36.0 Osam rijetkosti opreme** i razmjena među igračima. [#63](https://github.com/geekranius/Brodske-Sape/pull/63), [#65](https://github.com/geekranius/Brodske-Sape/pull/65)
- **1.35.0** 104 nova ukrasa vezana uz račun. [#64](https://github.com/geekranius/Brodske-Sape/pull/64)
- **1.34.0 Velika Divljina:** osam novih krajeva, deset tamnica, novi otimači i 16 novih pokreta psa. [#53](https://github.com/geekranius/Brodske-Sape/pull/53), [#55](https://github.com/geekranius/Brodske-Sape/pull/55), [#56](https://github.com/geekranius/Brodske-Sape/pull/56), [#60](https://github.com/geekranius/Brodske-Sape/pull/60), [#61](https://github.com/geekranius/Brodske-Sape/pull/61), [#62](https://github.com/geekranius/Brodske-Sape/pull/62)
- **1.33.0 Gajna i Šuma Striborova** s pričom „Izgubljene stranice” u 12 dijelova. [#59](https://github.com/geekranius/Brodske-Sape/pull/59)
- **1.32.0 Ukrasi** za psa i dom. [#58](https://github.com/geekranius/Brodske-Sape/pull/58)
- **1.31.0 Sedam mini igara** na otvorenom. [#57](https://github.com/geekranius/Brodske-Sape/pull/57)
- **1.30.0** Bolje upravljanje, vlastite tipke i stabilnija igra. [#54](https://github.com/geekranius/Brodske-Sape/pull/54)
- **1.28.0 Dolina skloništa:** stvarni psi iz azila koji traže dom. [#50](https://github.com/geekranius/Brodske-Sape/pull/50)
- **1.27.0** Prijava greške na svakom ekranu. [#49](https://github.com/geekranius/Brodske-Sape/pull/49)
- **1.26.0 Novi izgled igre:** nebo, dan i noć, priroda, likovi i razgovori. [#46](https://github.com/geekranius/Brodske-Sape/pull/46)
- **1.25.0 Pohodi čopora:** ekipe od 2 do 6 pasa i tamnice koje su svaki put drukčije. [#47](https://github.com/geekranius/Brodske-Sape/pull/47)
- **1.24.0 Tržnice** u sedam krajeva. [#45](https://github.com/geekranius/Brodske-Sape/pull/45), [#52](https://github.com/geekranius/Brodske-Sape/pull/52)
- **1.23.0 Razine do 50**, moći, majstorstva i slava. [#44](https://github.com/geekranius/Brodske-Sape/pull/44)
- **1.22.0** Pogled odozgo pri gradnji, a dodir odmah gradi (1.21.1). [#43](https://github.com/geekranius/Brodske-Sape/pull/43), [#42](https://github.com/geekranius/Brodske-Sape/pull/42)
- **1.20.0, 1.21.0** Popis igrača s teleportom i brojač vremena igranja. [#40](https://github.com/geekranius/Brodske-Sape/pull/40), [#41](https://github.com/geekranius/Brodske-Sape/pull/41)

## 21. prosinca 2026.

![Bazen, brdo i kućica na gradilištu](docs/slike/kopanje.jpg)

- **1.17.0 Divljina:** otvoreni svijet s izradom, gradnjom, farmom i noćnim sjenama. [#31](https://github.com/geekranius/Brodske-Sape/pull/31), [#32](https://github.com/geekranius/Brodske-Sape/pull/32)
- **1.18.0, 1.19.0 Lakša gradnja:** traka s dijelovima, precizan dodir, novi krovovi i stepenice. [#35](https://github.com/geekranius/Brodske-Sape/pull/35), [#36](https://github.com/geekranius/Brodske-Sape/pull/36), [#37](https://github.com/geekranius/Brodske-Sape/pull/37), [#38](https://github.com/geekranius/Brodske-Sape/pull/38), [#39](https://github.com/geekranius/Brodske-Sape/pull/39)
- **1.17.3** Šuljanje i kočnica na sanjkama. [#34](https://github.com/geekranius/Brodske-Sape/pull/34)
- **1.16.0 Papuk:** sanjkanje, skijaški skok, zaprega, klizanje, Zimske igre i Ledena špilja. [#30](https://github.com/geekranius/Brodske-Sape/pull/30)
- **1.15.0** Zvukovi svijeta, govor likova i glazba. [#29](https://github.com/geekranius/Brodske-Sape/pull/29)
- **1.14.0** Glasine, tajne i pet mini igara. [#28](https://github.com/geekranius/Brodske-Sape/pull/28)

## 18. do 20. prosinca 2026.

![Trg pobjede u Slavonskom Brodu](docs/slike/brod.jpg)

- **Dilj gora** i nasumični događaji u svijetu. [#27](https://github.com/geekranius/Brodske-Sape/pull/27)
- **Tri tamnice:** Stara ložionica, Rimska Marsonija i Ribnjaci Jelas. [#26](https://github.com/geekranius/Brodske-Sape/pull/26)
- **1.11.0 Radionica:** izrada, dragulji i rune, veliko stablo vještina. [#20](https://github.com/geekranius/Brodske-Sape/pull/20)
- **1.10.0 Prilagodljivo sučelje**, START i CILJ na izazovima i povratak nakon pukle veze. [#11](https://github.com/geekranius/Brodske-Sape/pull/11), [#12](https://github.com/geekranius/Brodske-Sape/pull/12)
- **1.10.x** Uputa „Kako” uz svaki korak questa, usporedba opreme, novi avioni na Ramarinu i ništa se više ne preklapa. [#13](https://github.com/geekranius/Brodske-Sape/pull/13), [#15](https://github.com/geekranius/Brodske-Sape/pull/15), [#16](https://github.com/geekranius/Brodske-Sape/pull/16), [#17](https://github.com/geekranius/Brodske-Sape/pull/17), [#18](https://github.com/geekranius/Brodske-Sape/pull/18), [#19](https://github.com/geekranius/Brodske-Sape/pull/19), [#21](https://github.com/geekranius/Brodske-Sape/pull/21), [#22](https://github.com/geekranius/Brodske-Sape/pull/22), [#23](https://github.com/geekranius/Brodske-Sape/pull/23), [#25](https://github.com/geekranius/Brodske-Sape/pull/25)
- **1.9.0 Veza s aplikacijom Šapa po šapa:** pas i XP iz aplikacije u igri. [#7](https://github.com/geekranius/Brodske-Sape/pull/7), [#8](https://github.com/geekranius/Brodske-Sape/pull/8), [#9](https://github.com/geekranius/Brodske-Sape/pull/9)
- **1.8.0 „Moj pas”** iz fotografija. [#6](https://github.com/geekranius/Brodske-Sape/pull/6)
- **1.7.0 Korisnički računi:** napredak putuje s igračem. [#3](https://github.com/geekranius/Brodske-Sape/pull/3), [#4](https://github.com/geekranius/Brodske-Sape/pull/4), [#5](https://github.com/geekranius/Brodske-Sape/pull/5)
- **1.6.0** Njuška vodi pravim putem, Kukuruzni labirint na Ramarinu. [#1](https://github.com/geekranius/Brodske-Sape/pull/1)
- **1.5.0** Osobine psa, kontroler, mobitel, instalacija, izazovi i Katakombe Tvrđave. [#1](https://github.com/geekranius/Brodske-Sape/pull/1)
- **1.2.0 do 1.4.0** Igra iz preglednika bez instalacije, priča „Put kući”, Balto i Brodsko vinogorje. [#1](https://github.com/geekranius/Brodske-Sape/pull/1)
- **1.1.0** Prva verzija na GitHubu: Brod, Poloj i Ramarin, brzo putovanje, velika karta i nastavak na mjestu gdje si stao.
