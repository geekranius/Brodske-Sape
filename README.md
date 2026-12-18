# 🐾 Brodske šape

**3D LAN/internet multiplayer avantura u Slavonskom Brodu, Polju i na Ranču Ramarin.** Ti si pas. Istraži grad, igraj polojske igre, provozi se u bikerskoj koloni do ranča s konjima, kozama i travnatom pistom 08/26.

Igra ne treba internet za igranje na lokalnoj mreži — Three.js je u `public/vendor`. Nema vanjskih modela, tekstura ni zvukova; sve je proceduralno.

---

## Brzo pokretanje (Windows)

1. Instaliraj **Node.js 18 ili noviji** → <https://nodejs.org>.
2. Dvoklik na **`start.bat`**.
3. Otvori <http://localhost:3000>.
4. Upiši ime, odaberi psa i uđi.

Server se zaustavlja s `Ctrl+C`.

---

## Lokalna mreža i javni hosting

Server ispiše adresu, npr. `http://192.168.1.16:3000`. Pošalji je igračima na istoj mreži. Za firewall (Command Prompt **kao administrator**):

```bat
netsh advfirewall firewall add rule name="Brodske sape" dir=in action=allow protocol=TCP localport=3000
```

**Javno bez otvaranja portova:**

```powershell
winget install Cloudflare.cloudflared
cloudflared tunnel --url http://localhost:3000
```

**Docker / VPS / NAS:**

```bash
docker compose up -d --build
```

Napredak se sprema **na serveru koji hosta igru**: `data/progress.json`. Mapa podataka može se promijeniti varijablom `DATA_DIR`. Port varijablom `PORT`.

> Cloud računi i globalna online trgovina nisu dio ove verzije — svaki host je samostalan.

---

## Psi

| Pas | Pasmina | Dob | Posebnost |
|---|---|---|---|
| **Roxy** | Sibirski husky | 9 mjeseci | najbrža |
| **Mo** | Belgijski ovčar | 12 godina | najbolji njuh |
| **Koda** | Belgijaner / mješanac | 2 godine | najviši skok |
| **Rexe** | Njemački ovčar | 3 godine | izdržljiva |

---

## Upravljanje

| Tipka | Radnja |
|---|---|
| **W A S D** | kretanje |
| **Miš** | kamera (klik u scenu; **Esc** oslobađa miš) |
| **Shift** | sprint |
| **Space** | skok |
| **E** | razgovor / pretraži / otvori škrinju / **uzjaši ili sjaši konja** |
| **F** | njuškaj — otkriva skriveno |
| **B** | laj (plaši sjene i koze) |
| **I** | torba |
| **K** | skill stablo |
| **Q** | questovi |
| **Tab** | postignuća |
| **H** | pomoć |
| **M** | zvuk |
| **Enter** | chat |
| Kotačić | zoom |

---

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

### 3. Ranč Ramarin (6 questova)
Stvarni Ramarin nalazi se u Garčinu, na adresi Gardunska 18. U igri su prepoznatljivi dijelovi:
- restoran, hotel i bungalovi,
- jezero s vinarijom u brežuljku i pristaništem,
- sportski tereni (tenis, padel, pickleball, mini golf),
- staje, paddock, jahačka arena,
- koze i konji (Vihor, Luna, Bagrem),
- **travnata pista 08/26**, dimenzije 685 × 30 m, nadmorska visina 85 m, frekvencija 123,500 MHz,
- hangar, dva ultralaka aviona, vjetrokaz i gorivo.

Questovi: sijeno za staje, koze u tor, jahanje kroz ranč, čišćenje piste, letački ispit i obilazak ranča.

**Bikerska kolona:** nakon dva polojska questa biker Dado vodi kolonu Harleya do Ramarina. Drži se uz motore — čekaju ako zaostaneš.

---

## Oprema, poslastice, skillovi

- **15 predmeta** u 5 slotova: ogrlica, prsluk, kapa, naočale, cipelice. Trajni efekti, 3D prikaz na psu.
- **6 poslastica**: buffovi 5–30 min (brzina, njuh, skok, lavež, XP, sve). Spremaju se u torbu i jedu kasnije.
- **Torba**: 12 mjesta + proširenja kod Cice u Polju.
- **11 skillova**: Nos, Brze šape, Skakač, Glas, Plivač, Kopač, Sreća, Dresura, Noćni vid, Miran hod, Veća torba.
- **Bodovi** kroz razine i trening kod Borisa na livadi.
- **23 postignuća**, uključujući jahača, pilota, bikersku kolonu, kozara i sportaša.

**Jahanje:** priđi konju u paddocku i pritisni **E**. Dok jašeš, brži si i vidiš dalje; **E** ponovno za sjahati.

---

## Spremanje i napredak

Sve se sprema po psu u `data/progress.json` na serveru. Stariji saveovi se automatski nadograđuju; za već dosegnute razine dobiju se skill bodovi. Reset: obriši `data/progress.json` dok server ne radi.

---

## Struktura

```
PsiBroda/
├─ start.bat
├─ server.mjs              Node server + WebSocket (bez paketa)
├─ Dockerfile / docker-compose.yml
├─ data/progress.json
└─ public/
   ├─ index.html / css / vendor/three.module.js
   └─ js/
      ├─ main.js           lobby i render petlja
      ├─ game.js           igrač, questovi, oprema, igre, jahanje, kolona
      ├─ world.js          Slavonski Brod
      ├─ poloj.js          Poloj: selo, blato, šuma, mlin, toranj
      ├─ ramarin.js        Ramarin: restoran, jezero, staje, arena, pista
      ├─ models.js         psi, konji, koze, bikeri, avioni, oprema
      ├─ content.js        likovi, questovi, predmeti, postignuća
      ├─ ui.js             HUD, dijalozi, minimapa, torba, skillovi, shop
      ├─ net.js / effects.js / audio.js
```

---

## Rješavanje problema

**Server nije dostupan** — pokreni `start.bat` i osvježi stranicu (`Ctrl+F5`).

**Prijatelji se ne mogu spojiti** — ista mreža, točan IP, port 3000 propušten kroz firewall.

**Crn ekran** — uključi WebGL/hardversku akceleraciju; Chrome ili Edge.

**Nema zvuka** — klikni jednom u scenu, provjeri **M**.

**Port zauzet** — `set PORT=8080` pa `node server.mjs`.

---

## Napomena

Ovo je stilizirani hommage Slavonskom Brodu, Polju i Ramarinu — ne geodetski točna karta. Ramarin je modeliran prema stvarnom rasporedu (jezero, restoran, staje, arena, pista 08/26), ali prilagođen igri. 🐾
