# King Simulator

A 2D real-time autonomous kingdom simulator for the browser. **You govern. The kingdom runs itself.**

**[▶ Play Live on GitHub Pages](https://yowlo003.github.io/king-simulator/)**

<p align="center">
  <img src="docs/media/gameplay.gif" alt="King Simulator autonomous gameplay preview" width="860" />
</p>

Citizens find jobs, eat, sleep, form families, build homes and civic structures, plant trees, craft tools, trade, and defend the realm on their own. You guide the kingdom through decrees, laws, taxes, council appointments, diplomacy, and succession.

---

## Screenshots

| Start Menu | Stats Dashboard |
| :---: | :---: |
| ![Start Menu](docs/media/start-menu.png) | ![Kingdom Dashboard with population, food, treasury, and happiness charts](docs/media/dashboard.png) |
| **Realm, Army & Training** | **Royal Council & Succession** |
| ![Realm tab with army training, forester lodge, and treaties](docs/media/realm-army.png) | ![Royal Council, laws, monarch, and succession](docs/media/royal-council.png) |

<p align="center">
  <img src="docs/media/citizen-inspector.png" alt="Citizen inspector showing needs, relationships, and happiness breakdown" width="720" />
  <br />
  <sub>Inspect any citizen to see their needs, relationships, decision reasons, and full happiness breakdown.</sub>
</p>

---

## Features

### Autonomous Simulation
- **Utility AI citizens** with hunger, energy, health, happiness, relationships, skills, education, and traceable decision reasons.
- **Jobs & employment**: `farmer`, `fisherman`, `lumberjack`, `miner`, `quarrier`, `builder`, `guard`, `teacher`, `merchant`, `crafter`, `forester`, `mason`, `hunter`, `shepherd`, `tailor`, `laborer`, `forager`, and `soldier` with balanced hiring, population-scaled slots, nearest-node work selection, and **Job Decrees** (`0..+10` bonus slots for any job).
- **Dynamic gathering, forestry, wildlife & livestock**: lumberjacks dynamically claim any reachable forest tree (no natural regrowth — `forester` workers replant slow-growing saplings), miners dynamically claim any reachable stone outcrop, ambient wildlife (`deer`, `rabbit`, `boar`) and `wolf` predators roam/flee/breed seasonally, `hunter` workers hunt wild prey from a `hunting_lodge`, `shepherd` workers tend `sheep` (wool + meat) and `cow` herds at a `sheep_farm` or `pasture`, and `tailor` workers turn wool into `clothes` sold into **Market Storage** alongside `tools` for citizens to buy.
- **Autonomous construction & upgrades**: houses, warehouse, school, guardpost, market, workshop, well, granary, jail, barracks, `training_ground`, `forester_lodge`, `mason`, `hunting_lodge`, `pasture`, `sheep_farm`, `tailor_workshop`, placed `farm` (near fertile land), and placed `mine` (near stone, unlimited stone source). Connecting dirt roads boost walking speed by 30%, and key buildings upgrade to Lv.2.
- **Conservation-safe economy**: coin and good conservation across wallets, market pricing, household pantries, wages, taxes, savings levy, building upkeep, and a treasury income/expense ledger.
- **Seasons, weather & disasters**: Spring/Summer/Autumn/Winter, rain, storm, drought, snow, and fire/flood/disease disasters with warnings and paid preparation.
- **Dynasty, military & diplomacy**: royal succession (`eldest`, `appointed`, `council`), legitimacy, gradual army recruitment with `0–100%` soldier training at the `training_ground`, army posture/morale/gear, named Generals, and neighboring kingdoms with temperaments, distrust, treaties, trade, and war.
- **Progression**: Hamlet → Village (`30`) → Town (`40`) → City (`55` + farm) → Kingdom (`70` + mine) with goals and rewards.

### Player Experience
- **Start menu**: new game, continue saved game, custom or random seed, **Kingdom / Spectator / Sandbox** modes, **Easy / Normal / Hard** difficulty, and SFX/music volume controls.
- **Stats Dashboard**: SVG sparkline charts for population, food, treasury, and happiness, council accuracy report, stage progress, and treasury ledger.
- **Royal Council**: appoint or replace the Governor, Treasurer, and General with visible skill ranges, honesty, and flaws, plus treasurer `Audit`.
- **Laws & decrees**: income tax, food tax, rationing, curfew, child schooling, theft penalties, housing/food decrees with priority and escrow budgets, plus **Job Decrees** (`0..+10` extra worker slots for any job).
- **Map & controls**: interactive minimap, toast notifications, dismissible alerts, citizen/building/node inspection, procedural medieval music & SFX, and responsive mobile/touch layout.
- **Offline saves**: IndexedDB autosave slots, manual save/load, JSON file export/import, and save format **v16** with automatic migration from v1–v15 saves.

---

## Tech Stack
- **TypeScript** (strict mode)
- **Vite** (dev server & production build)
- **PixiJS 8** (WebGL 2D rendering)
- **Preact** (UI panels, HUD, dashboard, start menu)
- **Web Workers** (simulation runs off the main thread)
- **Vitest** (unit, conservation, determinism, migration, and long-run simulation tests)

---

## Getting Started

Requires **Node.js 20+**.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173/king-simulator/`).

### Build for Production
```bash
npm run build
```

### Run Tests
```bash
npm test
```

---

## Controls

| Action | Control |
|---|---|
| Pan camera | Drag / touch-drag, or `W` `A` `S` `D` |
| Zoom camera | Scroll wheel or pinch |
| Pause / resume | `Space` |
| Simulation speed | `1` (1x), `2` (3x), `3` (10x) |
| Inspect | Click any citizen, building, or resource node |
| Jump camera | Click or drag on the minimap |
| Step back / close menu | `Esc` |

### URL Parameters
- `?seed=42` — Start on a specific deterministic map seed (skips the start menu).
- `?pop=100` — Start with 100 citizens for performance testing.

---

## Project Structure

```text
src/
  sim/        Headless deterministic simulation (world, jobs, build, economy, government, society, dynasty, realm, events, goals, save)
  worker/     Web Worker bridge and command handlers
  render/     PixiJS map renderer, ground baking, pixel-art fallbacks, camera, minimap
  ui/         Preact HUD, start menu, side panel, dashboard charts, toasts, save menu
  assets/     Asset registry, lazy loader, procedural audio & music manager
  persist/    IndexedDB save/load storage
  shared/     Shared types and happiness factor helpers
tests/        Unit, determinism, conservation, migration, and long-run tests
docs/         Design documents, as-built notes, media, and post-MVP roadmap
public/assets/ Optional drop-in PNG sprites and OGG audio overrides
```

---

## Custom Art & Audio

The game runs completely out of the box using built-in pixel art and procedural Web Audio synth/music. To replace any asset with your own file, drop it at the matching path listed in [docs/AS-BUILT.md](docs/AS-BUILT.md) — no simulation changes required.

---

## Documentation

- [docs/AS-BUILT.md](docs/AS-BUILT.md) — Current implemented behavior, save version, and asset paths (source of truth).
- [docs/39-next-features-plan.md](docs/39-next-features-plan.md) — Progress tracker for post-MVP features.
- [docs/GITHUB-UPLOAD-GUIDE.md](docs/GITHUB-UPLOAD-GUIDE.md) — Guide for uploading updates and GitHub Pages.
- [docs/README.md](docs/README.md) — Full index of design and architecture documents (`00`–`38`).

---

## License

This project's engine and source code are released under the [MIT License](LICENSE) — Copyright (c) 2026 Yahiko003 (@Yowlo003). You are free to use, modify, share, and build your own kingdom games on top of it as long as you keep the copyright notice.

**Community assets:** Custom art and audio you place in `public/assets/` remain yours and can use any license you choose (for example CC0, CC-BY, or proprietary).
