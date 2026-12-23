# AI HANDOVER — Brodske šape

**Snapshot:** 2026-10-26
**Project:** `C:\Users\vpapes\Downloads\MimoProjekti\PsiBroda`
**Stack:** Node.js 18+ (zero npm dependencies), native `http` + hand-written WebSocket, Three.js r160 vendored, vanilla JS/HTML/CSS.
**Status (v1.1, 2026-12-18):** playable; 3 regions, 25 quests, 25 achievements. Implemented since the snapshot: last-position reload (`progress.lastPos`), fast travel (`FAST_TRAVEL` in content.js, key T / map modal), rotating minimap + full map (`public/js/map.js`), quest selection (`progress.selectedQuest`, key R / tracker click) with F sniffing to the selected quest, Šapa po šapa bridge (link code + bearer token + rewards, see README), optional `GAME_PASSWORD`, remote equipment sync, per-region server limits, camera ray collision. Sections 11 A–D below are kept for history.

> Croatian summary of the next steps is at the bottom (`ŠTO DALJE — HRVATSKI SAŽETAK`).

---

## 1. What the game is

A 3rd-person 3D multiplayer dog adventure set in a stylized Slavonski Brod, Poloj and Ranč Ramarin. Up to 4 players, one per dog. Everything is procedural (no external models/textures/audio). Progress is saved **per dog** on whichever server hosts the game.

Core loop: explore → talk to NPCs → quests → collect bones/treats/equipment → level up/skills → city co-op finale unlocks a ship to Poloj → Poloj sports + biker convoy unlocks Ramarin → horses/goats/airfield.

---

## 2. Run / host

### Local (Windows)

```bat
start.bat
```

or

```bash
npm start
# node server.mjs
```

- Server binds `0.0.0.0:3000`.
- On this machine: `http://localhost:3000`
- LAN: printed at startup, e.g. `http://192.168.1.16:3000`
- Env: `PORT` (default 3000), `HOST` (default 0.0.0.0), `DATA_DIR` (default `./data`).

### Public

Cloudflare Tunnel (no port forwarding):

```powershell
winget install Cloudflare.cloudflared
cloudflared tunnel --url http://localhost:3000
```

Docker:

```bash
docker compose up -d --build
```

Saves in `data/progress.json`, volume-mounted by compose.

### Firewall

Admin CMD:

```bat
netsh advfirewall firewall add rule name="Brodske sape" dir=in action=allow protocol=TCP localport=3000
```

---

## 3. Current feature status

### Working / tested
- 4 dogs: Roxy (husky), Mo (Belgian shepherd, 12y), Koda (mix), Rexe (GSD).
- Brod: city, 10 quests incl. co-op finale (2 players), ship to Poloj.
- Poloj: 9 quests, pet shop (bag upgrades), mud/boots, owl riddles, memory puzzle, hidden sniff spots, bark-gated shadows, 4 repeatable sports games, biker convoy.
- Ramarin: 6 quests, horse riding, goat herding, stables/paddock/arena, lake/wine cellar, restaurant/hotel/bungalows, sports courts, grass runway 08/26 (685×30 m, real facts), hangar, two ultralights, windsock, fuel.
- Inventory/equipment (15 items, 5 slots), treats (6 buffs, 5–30 min), bag capacity, shop, skills (11), training (Brod), levels (10), achievements (23).
- Multiplayer position/chat/bark sync, region filtering (players in other regions hidden).
- Save/load per dog, old-save migration (equipment/skills/ship/skill points).
- Bark audio via WebAudio; grass z-fighting/shadow shimmer mitigations.

### Not implemented / known gaps
- Last position + last region on rejoin (currently fixed spawn).
- Fast travel between discovered regions.
- Rotatable/clearer minimap and full map.
- Select an active quest and sniff specifically toward it.
- Cloud accounts / cross-server inventory / global shop.
- Remote players do not see each other's equipment.
- Biker convoy/props are client-local (other players don't see them).
- Camera collision can clip close to buildings (especially after teleporting).
- Minimap is fixed north-up, small, and the arrow orientation is easy to misread.
- No automated tests committed; test scripts lived in `%TEMP%\opencode\brodtest`.
- Ramarin is stylized from satellite/OSM, not a survey-accurate replica.
- No anti-cheat: progress JSON is client-authored and saved by server.

---

## 4. File map

```
PsiBroda/
├─ start.bat                 Windows launcher
├─ server.mjs                static server + custom WebSocket + progress store
├─ package.json              no dependencies
├─ Dockerfile
├─ docker-compose.yml
├─ README.md                 presentation page (images in docs/slike)
├─ IZMJENE.md                changelog, one line per version
├─ docs/                     VODIC.md (player guide), POSTAVLJANJE.md (hosting, API)
├─ HANDOVER_AI.md            this file
├─ data/progress.json        live save (per dog)
└─ public/
   ├─ index.html             lobby, HUD, modals (inventory/skills/shop/memory)
   ├─ css/style.css
   ├─ vendor/three.module.js
   └─ js/
      ├─ main.js             bootstrap, renderer, lobby, net join, loop
      ├─ game.js             player, quests, inventory, skills, sports, horses, convoy
      ├─ content.js          all data: dogs/NPCs/quests/items/treats/skills/zones
      ├─ world.js            Brod environment + ship + colliders
      ├─ poloj.js            Poloj environment
      ├─ ramarin.js          Ramarin environment + runway/hangar/lake
      ├─ models.js           procedural dogs/NPCs/equipment/animals/planes/props
      ├─ ui.js               DOM HUD, dialogue, minimap, modals, memory puzzle
      ├─ net.js              WebSocket client wrapper
      ├─ effects.js          particles, rings, fireworks
      ├─ trenuci.js          when effects play: powers, level-up, steps, landing, camera
      ├─ pas-zivot.js        dog gaits, joints, poses, face, idle habits
      ├─ oprema-modeli.js    dog clothes cut to each dog's torso
      └─ audio.js            WebAudio synthesis (bark, UI, ambience)
```

Approx sizes (lines): game.js ~2800, world.js ~1345, models.js ~1285, content.js ~1048, ui.js ~894, ramarin.js ~636, poloj.js ~515, server.mjs ~413.

---

## 5. Architecture

### Client bootstrap (`main.js`)
- Creates renderer/camera/scene.
- `createWorld(scene)`, `createPolojWorld(scene)`, `createRamarinWorld(scene)`; Poloj/Ramarin roots hidden.
- UI lobby; WebSocket `net`; on `joined` constructs `Game` with all worlds and saved progress.
- Lobby camera orbit; `requestAnimationFrame` loop calls `game.update(dt,t)` or lobby world animation.
- `window.__brod` exposes game/worlds/ui/net/scene/camera/renderer/QUESTS/NPCS for debugging.

### Game (`game.js`)
Owns: local dog and controller, input, camera, NPC entries, bones/chests/treats, horses, goats, quest state, inventory/equipment/buffs/skills, training, sports activities, convoy, region switching, multiplayer remotes, minimap/HUD updates, save calls.

Important methods (approximate, use search):
- `constructor(...)`: builds progress, worlds, dog, NPCs, collectibles, horses/goats, UI callbacks.
- `bindEvents()`: keys/mouse/pointer lock/chat.
- `getStats()`: base dog stats × equipment × skills × active treat buffs. Flags: mud, waterproof, read, reflect, night.
- `update(dt,t)`: movement, water/mud, animations, network state, remotes, collectibles, training/sport/convoy, quest helper updates, camera, HUD/map.
- `switchRegion(region)`: toggles world roots, spawns player, visibility for NPCs/collectibles/animals/remotes, fog, starts convoy if needed.
- `travelTo(region)`: fade overlay then `switchRegion` after 1100 ms.
- `talk(entry)`: special NPCs (training/shop/travel/sports), active quest handling (riddle/memory/talk/deliver), available quest offer, locked finale hint, idle.
- `startQuest/finishStep/completeQuest`: quest state machine.
- `refreshQuestVisuals()`: creates objective markers by step type (spots/dig/hiddenSpots/bark/reach/ride/coop*).
- `refreshNpcMarkers()`: `!`, `?`, `★` markers per region and requirements.
- `updateTracker()`: active quests/training/sport text.
- `bark()`: sound, emote, shadows, goats, minBark gate, co-op bell timing.
- `doSniff()`: currently finds nearest among all objectives/targets/bones/chests/treats and shows a 3D arrow.
- `openChest/addEquipment/addTreat/equipItem/consumeTreat/openInventory/openSkills/spendSkill/openShop/buy`.
- `mountHorse/dismountHorse/updateHorses/updateRideQuest`.
- `updateGoats/scatterGoats`.
- `startSport/updateSport/finishSport/openSportsMenu/checkSportsQuest`.
- `startConvoy/updateConvoy/cancelConvoy`.
- `updateCoop`: co-op finale plates/bells/center.
- `drawMinimap()`: passes world/player/remotes/npcs/targets/bones/chests to UI.

### Regions
Each world module returns a compatible interface:
`{ root, colliders, roads, groundHeight, isWater, isBlocked, zoneAt, zones, update, spawn, bounds, fog, map, isMud?, swimYAt?, setShipVisible? }`.

Region IDs: `brod`, `poloj`, `ramarin`.
Server accepts only those; client sends `region` in every state packet; remotes show only in matching region.

### Progress / save
Client `Game.progress` (per dog) is sent via `{t:'progress', data}` on changes (debounced 500 ms) and on disconnect. Server stores it in `data/progress.json` under the dog ID (`roxy`, `mo`, `koda`, `rexe`).

Progress schema (current):

```js
{
  bones, xp,
  quests: { [id]: { status:'active'|'done', step, collected:{ [stepIdx]: bool[] }, talked:string[], riddleIndex?, sportsDone?[] } },
  achievements: string[],
  pickedBones: string[],          // `${region}:${index}`
  visited: string[],              // zone ids
  stats: { barks, sprint, metPlayers, treats, trainingRuns, sportWins },
  inventory: { equipment: string[], treats: { [treatId]: qty } },
  equipped: { collar?, vest?, hat?, glasses?, boots? },
  bagUpgrades, buffs: [{id, until}], skills: { [skillId]: level }, skillPoints,
  flags: { ship?, visitedPoloj?, visitedRamarin?, ramarinUnlocked?, trainingDone? },
  chests: string[], pickedTreats: string[],
  lastTraining: number,
  sports: { [sportId]: wins }, sportCooldowns: { [sportId]: timestamp },
  // TODO: lastPos/lastRegion
}
```

`buffs` use real `Date.now()` expiry; other timers may use game time (`this.time`), which pauses when the tab is backgrounded.

---

### Dolina skloništa (region `sklonista`, 1.28)
- `sklonista-podaci.js` pure rules (validation, yard layout `raspored`, care, packs), `sklonista-svijet.js` world, `sklonista-sadrzaj.js` NPCs/quests/spots, `sklonista-zivot.js` dog play + workers, `sklonista.js` runtime (`game.sklonista`), `spoji.js` mesh merging.
- Worker: `cloudflare/src/sklonista.js` (API, sync, photo look), `cloudflare/src/izvori.js` (one parser per shelter page). Cron `*/20 * * * *` reads one list or describes up to 6 new dogs.
- Never invent facts about real dogs: anything the source does not state goes into `nep` and the UI hides it or labels it as a guess. A failed or suspiciously short list never deletes dogs.
- Tests: `tests/sklonista.test.mjs` (Worker parts use `node:sqlite`, skipped on Node < 22).

### English version (`/en/`, 1.61)
- Croatian source stays in the code. `prijevod/alat.mjs` finds string literals and HTML texts, `prijevod/rjecnik.mjs` swaps them for English (`en/*.json` for the whole game, `rijeci.json` per file for short or ambiguous words, keys `field:word` / `function:word`). Data structures and ids must stay identical in both languages.
- New text: add `"hrvatski": "English"` to `prijevod/en/dodano.json`; `tests/prijevod.test.mjs` fails when one is missing. If one word in a file is both an id and a label, wrap the label in `T('riječ')` (`jezik.js`). `izvorno()` returns the Croatian original for logic that depends on names.
- Only `js/*.js`, `*.html` and the manifest differ under `/en/`; everything else is an alias of the root file. The embedded deploy ships only the edits (`/en/izmjene.txt`), applied by `worker-ugradeno.js` and `sw.js`.
- On the wire everything is Croatian: host files (`DOMACIN` in rjecnik.mjs), `server.mjs` and the Worker API. The English receiver translates with `naMomJeziku()` (`poruke.js`, `prijevod/posluzitelj.js`). Mails and Worker pages: `cloudflare/src/jezik.js`, language from the `bs_jezik` cookie or `?j=en`.
- Bot in English: `JEZIK=en node tests/igranje/cijela.mjs`, mixed room: `JEZICI=hr,en node tests/igranje/zajedno.mjs …`; both print any Croatian left on the English screen.

## 6. Network protocol (custom WS at `/ws`)

Client → server:
- `{t:'hello'}`
- `{t:'join', name, dogId}` (one player per dog)
- `{t:'state', x,y,z,ry,anim,region}`
- `{t:'chat', text}`
- `{t:'emote', kind:'bark'}`
- `{t:'progress', data}`
- `{t:'leave'}`

Server → client:
- `{t:'lobby', dogs, players, serverName, lan}`
- `{t:'joined', you, players, progress}`
- `{t:'join_error', reason}`
- `{t:'peer_join'|'peer_leave', ...}`
- `{t:'state', players, ts}` at ~15 Hz
- `{t:'chat'|'sys'|'emote'}`

Limits: 4 dogs, message rate ~90/s per client, state clamped to world limit, name 16 chars, chat 180 chars. WebSocket frames implement text/close/ping/pong; no fragmentation handling beyond single frames; heartbeat every 20 s.

Server static serving: `public/`, MIME map, path traversal guard, `/api/status`.

---

## 7. Content inventory

- Regions: 3 (`brod`, `poloj`, `ramarin`).
- Quests: 25 = 10 Brod + 9 Poloj + 6 Ramarin.
- Achievements: 23.
- NPCs: 26 (humans, cat, parrot, rabbit, horse, owl, dog, bikers).
- Equipment: 15 items / 5 slots; treats: 6.
- Skills: 11; levels: 10 (XP thresholds 0…3400).
- Sports: fetch, goat race, swim, arena.
- Brod landmarks: Korzo, Trg pobjede, Tvrđava, samostan, kazalište, Sava, most, riva, vrt, livada.
- Poloj: dock, village, pet shop Cico, mud flats, willow forest, mill, watchtower, training/sports field.
- Ramarin: restaurant/hotel/bungalows, lake + wine cellar, sports courts, stables/paddock, arena, goat pen, runway 08/26, hangar, two ultralights, windsock, fuel.
- Real Ramarin facts encoded: Garčin, Gardunska 18; runway grass 685×30 m; heading 08/26; elevation 85 m; freq 123.500 MHz; restaurant/hotel/lake/wine cellar/tennis/padel/pickleball/mini golf/horses.

---

## 8. Controls

`WASD` move, mouse camera, `Shift` sprint, `Space` jump, `E` interact/mount/dismount, `F` sniff, `B` bark, `I` inventory, `K` skills, `Q` quests, `Tab` achievements, `H` help, `M` mute, `Enter` chat, wheel zoom.

---

## 9. Dev / test workflow

**Critical:** never test on the live save. Use a separate data dir + port:

```powershell
cd C:\Users\vpapes\Downloads\MimoProjekti\PsiBroda
$env:PORT=3002
$env:DATA_DIR="$env:TEMP\brodske-test-data"
node server.mjs
```

Move a copy of the save there if testing migration. Stop test servers after.

Headless Chrome + puppeteer-core worked for verification (WebGL via SwiftShader):

```
--use-angle=swiftshader --enable-unsafe-swiftshader --no-sandbox
--disable-background-timer-throttling --disable-backgrounding-occluded-windows
--disable-renderer-backgrounding
```

Focus a tab before reading it; background tabs throttle/freeze. Screenshots need a visible window in some environments; `browser.preview`/local file viewing may be easier.

Checks used:
- join, no console/page errors;
- progress/migration;
- quests and all step types;
- co-op finale with 2 clients;
- region switch/travel;
- shop, bag, skills, treats, chests;
- sports fetch/race/swim/arena;
- horse mount/dismount/ride quest;
- convoy;
- Ramarin quests (hay/goats/runway/exam);
- old save migration.

**Encoding pitfall:** do not use PowerShell `Get-Content` + `Set-Content` without `-Encoding UTF8` on Croatian files; it corrupted UTF-8 once. Edit with the editor tools or Node `fs` with `'utf8'`. Verify with `node --check`.

**Server restart:** `server.mjs` changes require restarting; static client files are served fresh but browsers may cache — use `Ctrl+F5`.

**Zero dependencies:** keep it that way. `three.module.js` is vendored.

---

## 10. Known issues / risks

1. Camera collision can let the camera clip inside buildings (visible when teleporting/standing against walls).
2. Minimap is fixed north-up; player arrow is small; rotation/clear orientation is a requested improvement.
3. Sniff finds the globally nearest target, not the selected quest.
4. No last-position persistence: join always spawns at Brod square / `spawnPoint` from server.
5. No fast travel UI; travel is via NPCs/convoy/boat.
6. Remote equipment not synced; convoy/sport props local only.
7. Sports/activity timers use game time; background tab pauses them.
8. `bag` can be full (12/12) with a live save; upgrades needed.
9. Old saves get skill points only once (`hadSkillPoints` migration), not retroactive for every level; check if adjusting.
10. Biker convoy can be triggered only from Poloj; if a quest is active but player relogs to Brod, they must return to Poloj (switchRegion starts convoy).
11. Ramarin layout is approximate/stylized.
12. No cloud accounts/global shop.
13. Server has no auth; LAN trust model.
14. Save writes are debounced; a hard crash can lose the last <1 s. Client also saves on `beforeunload`.
15. Some content/props may overlap or float; visual QA still needed.
16. No committed automated test suite; test scripts were temporary.

---

## 11. NEXT TASKS — implement in this order

### A. Full reload + last position on rejoin (requested)

**Goal:** after login with same name/dog, restore all progress and exactly where the player was (region + position + rotation), unless that would be invalid/locked.

**Already loaded:** bones, XP/level, quests, achievements, inventory, equipped, treats, buffs, skill levels/points, bag upgrades, flags, chests, picked collectibles, sports stats. Confirm every field survives (they are part of the progress blob).

**Implement:**
1. Add to progress:
   ```js
   lastPos: { region:'brod'|'poloj'|'ramarin', x, y, z, ry, at: Date.now() }
   ```
2. In `Game.update`, every 2 s (and on `switchRegion`, quest completion, travel, `dispose`, `beforeunload`) update `lastPos` and `saveSoon()`.
   - Do not save while `traveling` or during the 100 ms after spawn.
3. On join, `main.js` currently passes `spawnPoint` from server. Prefer saved:
   - Validate region world exists and is unlocked (`visitedPoloj`/`ramarinUnlocked` or default fallback).
   - Check `bounds`, `isBlocked`, `isWater` (allow water? set swim), and not inside a collider; otherwise fallback to region spawn.
   - Start Game in saved region: either pass `initialRegion`/`initialPos` to constructor and set world visibility before first frame, or after construction call a silent `switchRegion(region, {pos})` (preferred) before showing HUD.
4. Preserve per-region position if desired: `lastPosByRegion` is a nice extension; at minimum store one global `lastPos`.
5. Acceptance test:
   - join, walk to Ramarin/Poloj, change equipment/quest, reload page, rejoin same dog → same region/position/rotation + all items/skills/buffs (buff timers may expire while offline; that's correct).
   - old saves without `lastPos` fall back to current spawns.
6. Don't forget server: progress blob is already persisted; no server schema change needed.

### B. Fast travel to discovered regions (requested)

**Goal:** player can teleport between discovered towns/regions.

**Implement:**
1. Add a travel UI/modal (key `T` or map button) listing:
   - Brod (always discovered)
   - Poloj (if `flags.visitedPoloj` or `flags.ship`)
   - Ramarin (if `flags.visitedRamarin` or `ramarinUnlocked`)
   - Optionally fast-travel points inside regions (Trg, Poloj dock, Ramarin entrance).
2. Data: `TRAVEL_POINTS` in content:
   ```js
   { region:'poloj', x:0, z:56, ry:Math.PI, name:'Poloj — pristanište' }
   ```
3. On click: close modal, `travelTo(region, point)`; reuse fade overlay; call `switchRegion`; update `lastPos`; save.
4. Restrictions:
   - Cannot travel while in dialogue/during another transition.
   - Do not allow Ramarin before the convoy/flag.
   - Consider a short cooldown (5 s) or "only out of combat" (no combat system).
5. Add discovered flags to travel menu; show locked with hint ("Dođi bikerskom kolonom").
6. Server: client sends new region in state; server already validates.
7. Acceptance: discover Poloj then Brod; travel both ways; position/region sync to remotes; `lastPos` updates; save survives reload.

### C. Better minimap / orientation (requested)

Current code: `ui.drawMinimap()` maps world bounds to a 220×220 canvas, fixed north-up; player arrow rotates with `-ry + PI`. Improve:
1. **Rotate map with player/camera**: center on player and rotate so forward is up (or camera yaw up). Implement world→map transform:
   ```js
   const dx = x - player.x, dz = z - player.z;
   const cos = Math.cos(rot), sin = Math.sin(rot);
   px = center + (dx*cos - dz*sin) * scale;
   py = center + (dx*sin + dz*cos) * scale;
   ```
   `rot = -player.ry` or `-cameraYaw` depending on desired behavior.
2. Keep a fixed player arrow at center pointing up; add cone/FOV.
3. Add north indicator (N) that rotates with map; optionally toggle north-up with `M`? (`M` is mute; use mouse click on minimap or `N`).
4. Improve contrast: water, roads, buildings, chests, active quest target, other players with dog color/name initials.
5. Add a **full map modal** (e.g., `T`/`M` conflict — use `N` or click minimap) showing zones and travel points; useful with fast travel.
6. Show selected quest target on minimap with a pulsing icon and a line from player.
7. Acceptance: in all regions, arrow direction matches movement; north marker correct; target visible; readable at 220 px and on 4K.

### D. Quest selection + F sniff directed to selected quest (requested)

Current: `doSniff()` searches nearest objective/bone/chest/treat and sets `this.sniff`; arrow above dog.
1. Add `Game.selectedQuestId` (persisted optional in progress `selectedQuest`).
2. UI:
   - Make tracker entries clickable ("Prati") and quest modal rows selectable.
   - Highlight selected quest; key to cycle (`R`?) or click.
   - Show a small "Prati" indicator.
3. `doSniff()`:
   - If a selected active quest exists, resolve its current step to a target:
     - spots/dig/hiddenSpots: nearest uncollected spot of that step.
     - talk: NPC position; talkMany: next un-talked target NPC.
     - bark: nearest un-scared shadow.
     - reach: beacon position.
     - herd: goat pen.
     - ride: next uncollected checkpoint (only while mounted).
     - convoy: next convoy waypoint.
     - sports: Rudi's position.
     - riddle/memory: giver NPC.
   - Set sniff arrow target to that point; toast with quest name + distance; do not target unrelated bones/chests.
   - If no active selected quest, keep current behavior (nearest useful target).
4. Extend arrow lifetime (e.g., 12 s), add a HUD line/compass "Trag: quest — 42 m" and optionally a 2D arrow at screen edge.
5. Acceptance: select quest A, F points to A's next objective even if B is nearer; completing the objective then F points to the next; switching selection changes arrow.

### E. Optional cloud / online shop (from earlier discussion)
- Cloudflare Worker + Durable Objects for live rooms is possible, but requires porting `server.mjs` (Node APIs) and persistence to D1/DO storage.
- Simpler: optionally keep local host authoritative and add a Cloudflare Worker + D1 for account inventory/global shop, with a separate kid-safe currency; local save still works offline.
- Not implemented. Do not block local play on it.

### F. Polish backlog
- Sync equipped items to remote dogs.
- Improve camera collision (ray sample with wall heights, or sphere cast).
- Move sports/activity timers to real time or pause correctly.
- Add full gamepad support / mobile touch.
- More animals/quests/achievements; more Ramarin airport activities.
- Performance: static geometry merging, instancing for trees/windows.
- Save/load backup & admin tools.
- Add automated tests under `tests/` using puppeteer-core (dev dependency optional; keep runtime zero-dep).

---

## 12. Rules for the next AI

1. **Preserve the live save.** `data/progress.json` contains a real player save (Vex/Jelena; see backup). Use `DATA_DIR` + another `PORT` for tests. Never run tests against port 3000's data.
2. **Do not corrupt UTF-8.** Use editor tools or Node `fs.readFileSync(...,'utf8')` / `writeFileSync(...,'utf8')`. Avoid Windows PowerShell text round-trips without explicit UTF-8.
3. **Keep zero runtime dependencies** and the vendored Three.js.
4. **Run `node --check`** on changed JS files. Restart `server.mjs` after server changes.
5. **Test with two clients** for region sync, co-op finale, convoy visibility, and remote filtering.
6. **Data migrations:** add fields with defaults; never break old `progress.json`. Current constructor normalizes old saves (numeric `pickedBones`, missing inventory/skills/flags).
7. **Don't reset the user's save** unless explicitly asked.
8. Use Croatian in player-facing strings, English in code identifiers/comments is fine.
9. If adding a new region: update server region whitelist, `worlds` in `main.js`, `switchRegion`, zones, content, minimap bounds, travel.
10. If adding a new quest step type: handle it in `refreshQuestVisuals`, `getQuestTargets`, `updateTracker`, `refreshNpcMarkers`, `update()` / specific helper, and `stepText`.
11. **Nothing may overlap or hide anything (Vedran, 20.12.2026).** NPCs, chests, bones, treats, animals, quest spots and arrival points must not stand inside buildings/fences/trees, under tree canopies, on each other, and NPC markers (!/?/★) must stay visible. Every fixed-position thing is listed in `public/js/razmak.js`; `npm test` (`tests/preklapanja.test.mjs`) builds all worlds in Node and fails on any overlap. If you add a new kind of placed thing, add it to `staticEntities()`. Random decoration (trees, willows) must skip spots with `blizuStvari(region, x, z)`. In game, `razmakni()` moves anything still inside a collider to the nearest free spot and warns in the console — treat that warning as a bug to fix in `content.js`.

---

## 13. Current live save (at handover)

- `roxy` → **Vex**, 16/25 quests done, 17/23 achievements, ship unlocked, inventory/treats/equipment present.
- `mo` → **Jelena**, 2/25 quests.
- Backup copied to `C:\Users\vpapes\Downloads\MimoProjekti\BrodskeSape_save_2026-10-26.json`.
- The handover ZIP includes the live `data/progress.json`; if you want a clean start, delete it (server will create a new one).

---

## 14. Package contents

The ZIP `BrodskeSape_AI_Handover_2026-10-26.zip` contains this project including `HANDOVER_AI.md`, README, Docker files, public assets and the live save. `node_modules` is not needed/included.

## 15. How to verify the package quickly

```powershell
# unpack, then
cd BrodskeSape
$env:PORT=3010
$env:DATA_DIR="$env:TEMP\brodske-package-test"
node server.mjs
# open http://localhost:3010
```

If you want fresh data, delete `$env:TEMP\brodske-package-test\progress.json`.

---

## ŠTO DALJE — HRVATSKI SAŽETAK

1. **Pamćenje zadnje pozicije:** spremiti regiju + x/y/z/rotaciju u progress, vaditi na joinu, validirati i nastaviti tamo gdje je igrač bio. Sve ostalo (kosti, level, questovi, oprema, poslastice, skillovi) već se sprema i učitava — samo to potvrditi testom.
2. **Brzo putovanje:** u otkrivene gradove/regije (Brod, Poloj, Ramarin) preko putnog izbornika (`T` ili klik na mapu), uz uvjet da su otkriveni; ista tranzicija kao brod/kolona.
3. **Mapa:** rotirati prema igraču/kameri, centrirati igrača, jasan sjever/accent, veći kontrast, oznake cilja, po potrebi velika mapa.
4. **Odabir questa + F:** klikom na quest u trackeru/logu odabrati aktivni quest; F tada vodi do sljedećeg cilja baš tog questa (NPC, spot, sjena, checkpoint, luka, tor, Rudi...), a ne do slučajno najbližeg objekta.
5. **Kasnije:** cloud računi/globalna trgovina, sinkronizacija opreme među igračima, kamera bez klipanja, još sadržaja i automatizirani testovi.
