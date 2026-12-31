# 39. Next Features and Improvements Plan

Follows the finished Milestones 1 to 11. Each build is released and tested on its own. See [AS-BUILT.md](AS-BUILT.md) for what exists today.

## Build 1: Foundation
- [x] Clean up the layered code (removed unused `src/ui/court.ts` and `src/ui/side.ts`, expanded typed worker commands/handlers).
- [x] Keep long-game and old-save tests passing (save version 16 migrates v1–v15 forward; note `m10.test.ts` should be re-run when tuning long-term growth).
- Done when: all tests pass, the game behaves the same, and earlier saves load.

## Build 2: Interface
- [x] First-screen menu: new game, continue, seed, mode, difficulty, audio settings.
- [x] Dashboard (`Stats` tab) with charts for population, food, treasury and happiness.
- [x] Minimap, top-bar icons and pop-up toast notices.
- [x] Touch and phone support: pinch/drag camera, bottom-sheet layout, lifted minimap, horizontal-scroll HUD pills, anchored dropdown, and larger tap targets implemented (physical device verification still optional).
- Done when: a new player can start and find key information without help.

## Build 3: Ruling and goals
- [x] Goals with rewards, including surviving three winters (day 120).
- [x] More decision events (`caravan`, `tournament`, `noble_dispute`) with trade-offs.
- [x] Appoint officials (Governor, Treasurer, General) with visible skills, honesty, and flaws, plus candidate picker and treasurer audit.
- [x] Laws: food tax, rationing, curfew, child schooling, theft penalties; succession laws and legitimacy.
- Done when: most decisions have a real trade-off.

## Build 4: Economy and town
- [x] Workshops as buildings with dedicated `crafter` job and tools that boost output (+25%).
- [x] Farms and mines as placed buildings (placed near fertile/stone land; `farm` boosts output/slots, `mine` provides unlimited stone, both upgradeable to Lv.2).
- [x] Roads (+30% walk speed), wells, market square (`merchant`), granary, jail, barracks, training ground, and level 2 building upgrades.
- [x] Balanced employment: higher base job slots, population scaling, `forager` fallback job, earlier civic buildings (200-coin gate), and immediate hiring on build completion.
- [x] Treasury report showing income and expense totals by category.
- [x] Larger population balance pass (`LIMIT = 75`, scaled resource sites, capped upkeep demand, City `55` and Kingdom `70` thresholds, `city` goal).
- Done when: long games stay balanced with no hunger deaths.

## Build 5: World and atmosphere
- [x] Fire, flood, and disease disasters with warnings, preparation, and recovery.
- [x] Gradual army recruitment, soldier training (0–100%) with `training_ground` bonus, named generals, posture/morale/gear; neighbors with temperaments, distrust, and refusal reasons.
- [x] Procedural medieval music, more SFX (decree, crime, battle), and forest/stone/water visual upgrades (baked woodland trees and rock outcrops, spread shoreline fishing spots, wave glints, seamless staggered rain).
- [x] Walking frames for custom citizen art (supports 3-frame `[idle, walk1, walk2]` and 2-frame `[idle, walk]` horizontal sprite sheets on `citizen_<job>.png`, plus single-frame hop fallback and true aspect ratio).
- Done when: two games on different seeds feel noticeably different.

## Wildlife
- [x] Phase 1 — Ambient wildlife: `deer`, `rabbit`, and `boar` spawning deterministically, wandering/grazing near home clearings, fleeing citizens, seasonal breeding (paused in Winter), built-in pixel art, click-to-inspect, and save migration `v11 → v12`.
- [x] Phase 2 — Hunting economy: `hunting_lodge` building (3×3, 15 wood, 5 stone, Lv.2 upgradeable) and `hunter` job (`2/3` slots) that hunts prey and delivers food with exact conservation.
- [x] Phase 3 — Predators (`wolf` / guard deterrence): `wolf` predators stalking wild/unguarded prey, lightly frightening/injuring unprotected citizens (non-fatal floor), `wolves` warning alert near town, and deterrence by `guard`, `soldier`, `hunter`, and security buildings.
- [x] Phase 4 — Domestic livestock: `pasture` building (3×3, 15 wood, Lv.2 upgradeable), `shepherd` job (`2/3` slots), renewable `sheep` and `cow` herds breeding year-round, built-in pixel art, inspector/dashboard views, and save migration `v12 → v13`.

## Order
Builds 1 to 5.
