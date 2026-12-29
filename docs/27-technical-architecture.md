# 27. Technical Architecture

## 1. Stack

| Concern | Choice | Reason |
|---|---|---|
| Language | TypeScript (strict) | Large data model needs types |
| Build | Vite | Fast, simple worker support |
| Rendering | PixiJS (WebGL) | Fast 2D sprites without imposing a game loop |
| UI | HTML, CSS, Preact | Panel-heavy interface, small footprint |
| Simulation | Plain TypeScript in a Web Worker | Keeps UI responsive; testable without a browser |
| Storage | IndexedDB | Large saves, offline |
| Tests | Vitest, Playwright | Unit, headless simulation and browser tests |
| Offline | Service worker | No backend needed |

### Trade-offs

| Option | For | Against |
|---|---|---|
| Phaser | Scenes, input, tilemaps and audio built in | Its update loop and object model tempt game logic into rendering |
| PixiJS | Small, fast, clean separation | Camera, tilemap and audio are our work |
| Canvas 2D | No dependency | Slows with many sprites |

PixiJS is chosen because the game is a simulation with a view attached.

## 2. Layers

```mermaid
flowchart TB
  subgraph Main thread
    IN[Input] --> UI[Preact UI]
    R[PixiJS renderer]
    AU[Audio manager]
    AS[Asset registry and loader]
    P[IndexedDB persistence]
  end
  subgraph Worker
    CL[Clock and scheduler]
    SYS[Simulation systems]
    AI[AI layers]
    W[World state]
    EV[Event bus]
  end
  UI -- commands --> CL
  CL --> SYS --> W
  AI --> W
  SYS --> EV
  EV -- events and view snapshots --> R
  EV --> UI
  EV --> AU
  W -- serialized save --> P
  AS --> R
  AS --> AU
```

Rules:

1. `sim/` imports nothing from rendering, UI, audio or the DOM. A lint rule enforces this.
2. The main thread never edits world state. It sends commands.
3. Visual and audio feedback comes only from events and snapshots.

## 3. Messages

```ts
type Command =
  | { type: 'SET_SPEED'; speed: 0 | 1 | 3 | 10 }
  | { type: 'ISSUE_DECREE'; decree: DecreeInput }
  | { type: 'SET_TAX'; rate: number }
  | { type: 'INSPECT'; entityId: string }
  | { type: 'SAVE' }
  | { type: 'LOAD'; data: SaveFile };

type FromSim =
  | { type: 'SNAPSHOT'; tick: number; movers: ArrayBuffer; hud: Hud }
  | { type: 'EVENTS'; events: SimEvent[] }
  | { type: 'DETAILS'; entity: EntityView }
  | { type: 'SAVE_DATA'; data: SaveFile };
```

Snapshots are sent at most 10 times a second and the renderer interpolates between them.

## 4. Tick pipeline

Fixed timestep. Order is fixed so runs are repeatable.

1. Apply queued commands
2. Clock: day, season, scheduled events
3. Needs decay
4. Citizen decisions (only agents due this tick)
5. Task execution and movement
6. Production and construction
7. Market and payments
8. Settlement and government planning (hourly or daily)
9. Flush events, record history

If the machine cannot keep up, game time slows. Ticks are never skipped or enlarged.

## 5. AI

| Technique | Used for | Why |
|---|---|---|
| Utility scoring | Choosing a citizen's goal | Handles competing needs smoothly |
| State machines | Executing a task | Predictable and debuggable |
| Fixed task sequences | Multi-step jobs | Cheaper than full GOAP |
| Job board | Matching workers to work | Avoids every agent searching |
| Event triggers | Interrupts | Avoids constant re-evaluation |
| Planners | Settlement and government | Run rarely over summaries and reports |

Behavior trees and GOAP are not used in the MVP.

| Layer | Decides | Frequency |
|---|---|---|
| Citizen | What to do now | Every 30 to 60 ticks, or on interrupt |
| Household | Shared food and money | Daily |
| Workplace | Openings, output, wages | Daily |
| Settlement | Buildings and shortages | Daily |
| Government | Projects and budgets | Daily |
| Kingdom | Strategy, AI monarch | Weekly (every 7 days) |

## 6. Determinism

- One seeded random generator, split into streams (world, citizens, economy). Its state is saved.
- No `Math.random` or wall clock inside `sim/`.
- Iterate entities in ID order.
- Integers for money and goods; needs are integers from 0 to 1000.
- Target: same build, seed and commands give the same state hash.

## 7. Data and ledger

State is plain serializable objects keyed by ID. References are IDs, never object pointers.

All money moves through one function:

```ts
function transfer(from: WalletId, to: WalletId, coins: number, why: string): boolean {
  if (!Number.isInteger(coins) || coins <= 0 || balance(from) < coins) return false;
  adjust(from, -coins);
  adjust(to, +coins);
  ledger.append({ tick, from, to, coins, why });
  return true;
}
```

The total of all wallets is checked in tests. Minting is a separate, logged function.

## 8. Performance targets

Reference machine: 4-core laptop with integrated graphics. These are targets to verify.

| Target | Citizens | Sustained speed | Frame rate | Tick budget |
|---|---|---|---|---|
| MVP | 100 | 10x | 60 fps | 5 ms |
| Version 1 | 500 | 3x | 60 fps | 20 ms |
| Stretch | 2,000 | 1x | 30+ fps | 60 ms |

Tools: staggered decisions, spatial hash, path cache and per-tick path budget, chunked terrain, sprite pooling, and lower detail for distant settlements.

## 9. Assets, animation and audio

Gameplay refers to assets only by ID. The worker knows nothing about files.

```ts
interface AssetDef {
  id: string;                 // "citizen.farmer.idle"
  type: 'image' | 'sheet' | 'music' | 'sfx' | 'ambience' | 'effect';
  path?: string;
  fallback: string;           // placeholder id, or "silence"
  status: 'pending' | 'placeholder' | 'in-progress' | 'completed'
        | 'needs-revision' | 'optional';
  priority: 'mvp' | 'high' | 'medium' | 'low';
  frames?: { w: number; h: number; count: number; fps: number; loop: boolean };
}
```

| Module | Job |
|---|---|
| `assetRegistry` | ID to definition |
| `assetLoader` | Load once, cache, remember failures so they are not retried every frame |
| `fallbackManager` | Draw shapes with labels, or return silence |
| `animationManager` | Map citizen activity to animation, with `idle` fallback |
| `audioManager` | React to events; music, SFX and ambience volumes; crossfade |

Each missing asset logs one development warning. It never throws.

## 10. Saves

`{ version, seed, tick, rngState, world, entities, ledger, history }`, compressed, in IndexedDB. Autosave daily in rotating slots, plus manual save and file export. Each version change ships a migration function. Saves store asset IDs, never paths.

## 11. Folder structure

```text
public/assets/   characters buildings terrain tilesets vegetation animals
                 resources items equipment ui icons flags weather effects
                 music sfx ambience placeholders
src/
  sim/        clock world ai economy construction government events
  worker/     message bridge
  render/     pixi layers, camera
  ui/         preact panels
  assets/     assetRegistry assetLoader animationManager audioManager fallbackManager
  persist/    save, load, migrations
  config/     tunable numbers
  debug/      overlays, asset report
tests/        unit, scenario, long-run, browser
docs/
```

## 12. Acceptance criteria

- The simulation runs headless in tests with no browser.
- Starting with an empty `public/assets/` gives a playable game.
- Two identical runs give identical state hashes.
- Changing frame rate does not change outcomes.
