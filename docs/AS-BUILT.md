# As built

Where the game differs from the design documents. When they disagree, this file is right.

## Added
- Daily savings levy: 20% of a citizen's coins above 40 goes to the treasury (easy difficulty: 1/6).
- The treasury tops the market up to 500 coins daily.
- Building upkeep uses wood and stone; the daily builder repair stipend is split across active builders (`clamp(floor(15 / count), 2, 5)`).
- Strikes happen only over taxes or housing.
- Start menu: new game, continue saved game, watch current map, custom/random seed, Kingdom / Spectator / Sandbox modes, Easy / Normal / Hard difficulty, SFX and music volume sliders.
- Dashboard (`Stats`) tab: SVG sparkline charts for population, food, treasury, and happiness; council accuracy report; settlement stage progress and unmet conditions; treasury income/expense ledger; sandbox grant buttons (Sandbox mode only).
- Interface polish: interactive minimap with jump/drag camera, top-bar resource icons, toast pop-up notices, dismissible alerts with severity, citizen/building/resource-node inspection, touch pinch/drag camera, and debug metrics in the Game menu.
- Royal Council: appointable Governor, Treasurer, and General with visible competence range (revealed after 20 days), honesty, and flaws; scrollable candidate picker (`Appoint…`), `Replace`, and treasurer `Audit`. Player-appointed non-soldier Generals are no longer overwritten daily.
- Laws & succession: food tax (0/5/10%), rationing, curfew, child schooling, theft penalty (lenient/normal/harsh); succession laws (`eldest`, `appointed`, `council`) and legitimacy.
- Royal job decrees: in the **Government** tab under **Job Decrees**, the monarch can add or remove `+1` to `+10` extra worker slots for **any** of the 16 jobs (including raising the `soldier` recruitment target). Civilian decrees immediately call `hire(s)` (and release excess idle workers when lowered). Jobs that require a building stay disabled until that building is finished.
- Jobs & employment:
  - Added `merchant` (market, 2 slots), `crafter` (workshop toolmaker, 2 slots), `forester` (2 slots; +1/+2 at `forester_lodge`, replants stumps and plants new trees like Banished), `quarrier` (mine building, 2 slots; Lv.2: 3 slots), `mason` (`mason` building, 2 slots; Lv.2: 3 slots, speeds construction), `hunter` (`hunting_lodge`, 2 slots; Lv.2: 3 slots, hunts ambient wildlife and wolves for food), `shepherd` (`sheep_farm` / `pasture`, 2 base slots; +1/+2 at `sheep_farm`, tends sheep for meat & wool and cows for food), `tailor` (`tailor_workshop`, 2 slots; Lv.2: 3 slots, turns `2 wool` into `1 clothes` sold into Market storage), `laborer` (4 base slots, `+1` per 10 citizens above 25; Banished-style general worker that hauls materials to construction sites, clears nearby trees/stone when stock is low, and serves as the backup pool promoted into empty specialist jobs or recruited before foragers), and `forager` (fallback wild food gatherer, 6 slots).
  - Higher base slots (`farmer` 6, `fisherman` 5, `lumberjack` 5, `miner` 4, `builder` 4, `guard` 2, `teacher` 1) plus balanced population scaling above 25 citizens (`farmer`: `+1` per `6`, `fisherman`/`lumberjack`/`builder`: `+1` per `12`, `miner`: `+1` per `15`).
  - Balanced `hire(s)`: fills empty jobs first, then lowest fill ratio across all professions (prioritizing food jobs only when food `< pop × 12`, keeping `forager` last as fallback, and boosting player-decreed jobs). Also gently rebalances surplus workers from over-capped jobs (such as `33/17` farmers in older saves) into empty or understaffed jobs.
  - Natural town movement: idle citizens stroll between all finished buildings instead of crowding a fixed patch beneath the warehouse door; citizens eat at home when their pantry has food (or at the market if built); guards patrol between town buildings, and trained soldiers patrol when army posture is `patrol` or `march`.
  - Immediate `hire(s)` when non-house buildings finish; clearer idle reason when wood/stone storage is full.
  - Workers pick the nearest free resource node (by Manhattan distance). Lumberjacks dynamically claim any reachable forest tile (up to 120 tracked trees) and miners dynamically claim any reachable stone-edge tile (up to 60 tracked rock nodes) when initial nodes are depleted or busy. Cut trees do **not** regrow naturally — only `forester` workers replant bare stumps or clearings into slow-growing saplings (`20` in-game days to mature, `120` base work ticks, capped at `16` active saplings so planting isn't spammed).
- Economy & town: household pantries (up to 2 food buffered per home), foraging fallback, **Market Storage** (`s.marketStock` holds `tools` and `clothes`; `crafter` and `tailor` sell crafted goods into Market storage, and citizens **buy** `tools` and `clothes` from the Market; the monarch can also order `wool`, `tools`, or `clothes` from the Market inspector using treasury coins), workshops/tools (+25% output for 10 work days), placed `farm` (+20%/+35% farmer output, +3/+5 slots, placed near fertile land), `mine` (unlimited stone source, +20%/+35% speed, +2/+3 slots, placed near stone), `forester_lodge` (+25%/+45% planting speed, +1/+2 forester slots, placed near forest), `mason` (+25%/+45% construction speed, 2/3 mason slots, placed near stone), `hunting_lodge` (3×3, 15 wood, 5 stone, preferred near forest, 2/3 hunter slots), `pasture` (3×3, 15 wood, preferred near fertile land, spawns 2 sheep + 1 cow), `sheep_farm` (3×3, 15 wood, 5 stone, preferred near fertile land, spawns 3 sheep, produces wool & meat, Lv.2: 9 sheep cap & +2 shepherd slots), `tailor_workshop` (3×3, 20 wood, 5 stone, turns `2 wool → 1 clothes`, 2/3 tailor slots), markets, wells, granaries (+300 food cap), jails, barracks, training ground, connecting dirt roads (+30% walk speed), and level 2 upgrades for houses (+2 beds), warehouses (+200 food cap), workshops, granaries, farms, mines, forester lodges, mason yards, hunting lodges, pastures, sheep farms, and tailor workshops.
- Citizen clothing: `clothesDays` lasts 25 days; warmly dressed citizens get `+50` happiness (`Warmly dressed`), while unclothed citizens suffer `-60` happiness in Winter (`Cold in winter`).
- Wildlife & livestock (Phases 1–4):
  - Ambient `deer` (3 food, cap 10), `rabbit` (1 food, cap 12), and `boar` (4 food, cap 5) spawn deterministically from the map seed away from the warehouse, roam/graze near their home clearing, flee nearby citizens and wolves (except the hunter claiming them), and breed in Spring/Summer/Autumn (paused in Winter).
  - Predators (`wolf`, 2 food, cap 4) spawn deeper in forests (≥ 15 tiles from warehouse), stalk wild prey and unguarded livestock, lightly frighten/injure unprotected citizens (health clamped at ≥ 25%, never fatal), trigger a `wolves` warning alert when within 10 tiles of town, and are deterred/driven off by `guard`, `soldier`, `hunter`, or finished `guardpost`/`barracks`/`training_ground` buildings.
  - Domestic livestock (`sheep`, 1 food/tend; `cow`, 2 food/tend) spawn when a `pasture` finishes (2 sheep + 1 cow), breed year-round up to herd caps (`Lv.1: 4 sheep, 2 cows`; `Lv.2: 6 sheep, 4 cows`), stay tethered near the pasture, do not fear citizens, and are tended renewably by `shepherd` workers via `c.carry` / `s.produced.food` / `sell(s, c, 'food')`. Hunters skip domestic livestock.
  - Click any animal on the map to inspect its kind (`wildlife`, `predator`, or `livestock`), state, location, home, food yield, and assigned hunter/shepherd; the `Stats` tab shows live wildlife and livestock counts under Council Report.
- City & Kingdom balance: raised population cap in `src/sim/dynasty.ts` to `75`, scaled resource site caps (`farmer` 36, `lumberjack` 40 initial / up to 120 dynamic via lumberjacks & foresters, `miner` 12), capped daily upkeep material demand (`wood ≤ 24`, `stone ≤ 12`), set stage thresholds to Village `30`, Town `40`, City `55` (+ `farm`), and Kingdom `70` (+ `mine`), and added a `city` goal reward.
- Mobile & touch polish: anchored `.menu-drop` inside `.game-menu` (prevents left-edge clipping or HUD overlap), added `overscroll-behavior: contain` and `touch-action: none` on the minimap, lifted `#minimap` above the mobile bottom sheet when `#side` is open, horizontal-scroll resource strip on phones, and larger tap targets (`min-height: 34–36px`).
- Earlier civic building: `market`, `workshop`, `well`, `granary`, `jail`, and `barracks` start once wood ≥ 25, stone ≥ 10, and treasury ≥ 200 coins (after housing/school/guardpost).
- Military & training:
  - Raising army size sets a target instead of creating soldiers instantly; up to 1 recruit per day enlists (preferring unemployed → foragers → non-food jobs, never farmers/fishermen) with a 10-coin stipend when treasury ≥ 100.
  - Recruits start at 0% training (40% combat effectiveness) and drill up to 100% (`+20%` per session at a `training_ground`, `+12%` at `barracks`, `+8%` at the warehouse).
  - Builders automatically construct a `training_ground` (3×3, 15 wood, 5 stone) when `army > 0` and materials are available.
  - Named Generals, army posture (`garrison`, `patrol`, `march`), morale, gear rating, and citizen/building training views.
- Diplomacy, events, goals & disasters: neighbor temperaments (`mercantile`, `proud`, `aggressive`) and distrust with refusal reasons; more decision events (`caravan`, `tournament`, `noble_dispute`); goal rewards including surviving three winters (day 120); fire, flood, and disease disasters with warning signs and paid preparation (`40 coins`).
- World visuals & audio:
  - Multi-tier `vegetation.tree` (24×32, drawn 48×60) and baked woodland trees across ~52% of forest tiles.
  - Craggy `site.miner` (24×24, drawn 40×40, dims when depleted) and baked `site.boulder` outcrops across ~50% of stone tiles.
  - Shoreline fishing spots spread across all water bodies (3-tile minimum spacing, up to 24 sites, backfill to 6 minimum), rendered in the adjacent water tile with a rounded ripple/bobber sprite, plus sunlit water glints.
  - Seamless staggered raindrop overlay and procedural medieval lute music plus decree, crime, and battle SFX.
- Save version is **16** (migrates v1–v15 saves forward, including `crafter`/`forester`/`quarrier`/`mason`/`forager`/`hunter`/`shepherd`/`tailor`/`laborer` firms, citizen `training`/`clothesDays`, `animals`, `animalNextId`, `jobDecrees`, `marketStock`, `wool`, and `clothes`).
- Dead legacy UI modules (`src/ui/court.ts`, `src/ui/side.ts`) were removed.

## Simplified or missing
- One settlement; stages stop at Kingdom conditions without multi-settlement governors or territory maps.
- Courts, schools, factions, weather, disasters, and war are summary/lightweight versions.
- Pathfinding tracks expansion budget stats without a multi-tick FIFO queue.
- External `.ogg`/`.png` art files are not yet supplied (built-in fallbacks run everywhere); physical-device phone testing is still recommended alongside the responsive CSS pass.
- Custom citizen PNG overrides (`public/assets/citizen/citizen_<job>.png`) automatically support 3-frame (`[idle, walk1, walk2]`) and 2-frame (`[idle, walk]`) horizontal sprite sheets, as well as single-frame art (with a subtle walk hop), preserving aspect ratio.

## Assets the game loads
Put a file at the path to replace the built-in art or sound.

| ID | File |
|---|---|
| `building.house` | `public/assets/building/building_house.png` |
| `building.warehouse` | `public/assets/building/building_warehouse.png` |
| `building.school` | `public/assets/building/building_school.png` |
| `building.guardpost` | `public/assets/building/building_guardpost.png` |
| `building.market` | `public/assets/building/building_market.png` |
| `building.workshop` | `public/assets/building/building_workshop.png` |
| `building.well` | `public/assets/building/building_well.png` |
| `building.granary` | `public/assets/building/building_granary.png` |
| `building.jail` | `public/assets/building/building_jail.png` |
| `building.barracks` | `public/assets/building/building_barracks.png` |
| `building.training_ground` | `public/assets/building/building_training_ground.png` |
| `building.forester_lodge` | `public/assets/building/building_forester_lodge.png` |
| `building.mason` | `public/assets/building/building_mason.png` |
| `building.farm` | `public/assets/building/building_farm.png` |
| `building.mine` | `public/assets/building/building_mine.png` |
| `building.hunting_lodge` | `public/assets/building/building_hunting_lodge.png` |
| `building.pasture` | `public/assets/building/building_pasture.png` |
| `building.sheep_farm` | `public/assets/building/building_sheep_farm.png` |
| `building.tailor_workshop` | `public/assets/building/building_tailor_workshop.png` |
| `construction.foundation` | `public/assets/construction/construction_foundation.png` |
| `construction.frame` | `public/assets/construction/construction_frame.png` |
| `vegetation.tree` | `public/assets/vegetation/vegetation_tree.png` |
| `vegetation.sapling` | `public/assets/vegetation/vegetation_sapling.png` |
| `vegetation.stump` | `public/assets/vegetation/vegetation_stump.png` |
| `site.farmer` | `public/assets/site/site_farmer.png` |
| `site.fisherman` | `public/assets/site/site_fisherman.png` |
| `site.miner` | `public/assets/site/site_miner.png` |
| `terrain.grass` | `public/assets/terrain/terrain_grass.png` |
| `terrain.water` | `public/assets/terrain/terrain_water.png` |
| `terrain.forest` | `public/assets/terrain/terrain_forest.png` |
| `terrain.stone` | `public/assets/terrain/terrain_stone.png` |
| `terrain.fertile` | `public/assets/terrain/terrain_fertile.png` |
| `citizen.farmer` | `public/assets/citizen/citizen_farmer.png` |
| `citizen.fisherman` | `public/assets/citizen/citizen_fisherman.png` |
| `citizen.lumberjack` | `public/assets/citizen/citizen_lumberjack.png` |
| `citizen.miner` | `public/assets/citizen/citizen_miner.png` |
| `citizen.quarrier` | `public/assets/citizen/citizen_quarrier.png` |
| `citizen.builder` | `public/assets/citizen/citizen_builder.png` |
| `citizen.guard` | `public/assets/citizen/citizen_guard.png` |
| `citizen.teacher` | `public/assets/citizen/citizen_teacher.png` |
| `citizen.merchant` | `public/assets/citizen/citizen_merchant.png` |
| `citizen.crafter` | `public/assets/citizen/citizen_crafter.png` |
| `citizen.forester` | `public/assets/citizen/citizen_forester.png` |
| `citizen.mason` | `public/assets/citizen/citizen_mason.png` |
| `citizen.forager` | `public/assets/citizen/citizen_forager.png` |
| `citizen.hunter` | `public/assets/citizen/citizen_hunter.png` |
| `citizen.shepherd` | `public/assets/citizen/citizen_shepherd.png` |
| `citizen.tailor` | `public/assets/citizen/citizen_tailor.png` |
| `citizen.laborer` | `public/assets/citizen/citizen_laborer.png` |
| `citizen.soldier` | `public/assets/citizen/citizen_soldier.png` |
| `citizen.none` | `public/assets/citizen/citizen_none.png` |
| `animal.deer` | `public/assets/animal/animal_deer.png` |
| `animal.rabbit` | `public/assets/animal/animal_rabbit.png` |
| `animal.boar` | `public/assets/animal/animal_boar.png` |
| `animal.wolf` | `public/assets/animal/animal_wolf.png` |
| `animal.sheep` | `public/assets/animal/animal_sheep.png` |
| `animal.cow` | `public/assets/animal/animal_cow.png` |
| `sfx.ui.click` | `public/assets/audio/sfx_ui_click.ogg` |
| `sfx.ui.alert` | `public/assets/audio/sfx_ui_alert.ogg` |
| `sfx.building.complete` | `public/assets/audio/sfx_building_complete.ogg` |
| `sfx.ui.decree` | `public/assets/audio/sfx_ui_decree.ogg` |
| `sfx.crime` | `public/assets/audio/sfx_crime.ogg` |
| `sfx.battle` | `public/assets/audio/sfx_battle.ogg` |
| `ambience.birds` | `public/assets/audio/ambience_birds.ogg` |
| `music.peace` | `public/assets/audio/music_peace.ogg` |

Other rows in `38-asset-manifest.md` are planned and not loaded yet.

## Measured
- Headless Chromium, software rendering, 1280x720: about 60 fps with 25 and with 100 citizens, five seconds at 3x.
- Vitest (`tests/m8.test.ts`, Node): ~0.03 ms/tick with 100 citizens.
