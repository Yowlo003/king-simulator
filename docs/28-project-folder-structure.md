# 28. Project Folder Structure

**Milestone 1.**

## Purpose and requirements

A layout that keeps simulation, view and assets apart.

## Responsibilities and dependencies

Where code lives and what may import what. Depends on document 27.

## Data

```text
public/assets/{characters/{royalty,citizens,professions,clothing,animations},
               buildings/{residential,government,production,military,infrastructure},terrain,tilesets,vegetation,animals,resources,
               items,equipment,ui,icons,flags,weather,effects,music,sfx,
               ambience,placeholders}/
src/
  sim/{clock,world,ai,economy,construction,government,events}/
  shared/     types and messages
  config/     tunable numbers
  worker/     bridge
  render/     pixi layers, camera
  ui/         preact panels and strings
  assets/     registry, loader, fallbacks, animation, audio
  persist/    save, load, migrations
  debug/      overlays, asset report
tests/{unit,scenario,longrun,browser}/
docs/
```

## Rules and decisions

| Folder | May import |
|---|---|
| sim | shared, config |
| worker | sim, shared |
| render, ui | shared, assets, config |
| persist | shared |

## State transitions

Not applicable.

## Pseudocode

```ts
// lint rule: files under src/sim must not import render, ui, assets or persist
```

## Example and interactions

A new system gets its own folder in `sim` and its own tests.

## Failure and recovery

A forbidden import fails the build.

## Performance

Worker code is bundled separately.

## Tests and acceptance

- [ ] Lint enforces the import table.

## Implementation order and assets

Create with the project. Keep empty asset folders with `.gitkeep`.
