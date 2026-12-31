# 30. Save and Load

**Milestone 8.**

## Purpose and requirements

Resume exactly where the player left off.

## Responsibilities and dependencies

Serialization, storage, migration. Depends on documents 27 and 29.

## Data

`SaveFile { version, build, createdAt, checksum, settings, tick, rngState, nextId, world }`. `world` holds citizens, households (families), buildings, nodes, goods, wallets, ledger, government, laws, royal family, relationships, history, tasks, reservations and path queue.

## Rules and decisions

- Save only between ticks.
- Three rotating daily autosaves plus manual slots; file export and import.
- Keep the last 10,000 ledger rows; older rows become daily totals.
- Indexes are rebuilt, not saved.

## State transitions

Idle, snapshot, compress, write; or read, check, migrate, validate, start.

## Pseudocode

```ts
function load(f: SaveFile) {
  if (f.version > CURRENT) throw new Error('newer save');
  if (checksum(f.world) !== f.checksum) throw new Error('damaged');
  while (f.version < CURRENT) f = migrations[f.version](f);
  return validate(f);
}
```

## Example and interactions

An old save gains a new `health` field through a migration with a default.

## Failure and recovery

A damaged or failed write keeps the previous slot. Full storage prompts export. `createdAt` uses wall time outside `sim`.

## Performance

Target under 200 ms at 500 citizens, compression off the main thread.

## Tests and acceptance

- [ ] Loaded and unbroken runs match by state hash.
- [ ] Every past version has a test save.

## Implementation order and assets

Snapshot, storage, autosave, migration. Assets: `ui.save`.

## As-built updates
- Current save format version is **16**, with sequential migrations from `v1` through `v15`:
  - `1 → 2`: `weather`, `factions`, citizen `xp`/`spouse`/`thefts`.
  - `2 → 3`: dynasty fields, citizen `age`/`parents`.
  - `3 → 4`: `crimes`, `guard`/`teacher` firms.
  - `4 → 5`: realm fields, `soldier` firm.
  - `5 → 6`: `laws`, `ledgerTotals`, `pantries`, `roads`, `series`, disasters, army posture/morale, stage counters, mode/difficulty, `tools` stock/produced/used/price, `merchant` firm, `royal`, `officials`, `officialMeta`, citizen `education`/`toolDays`/`jailedUntil`.
  - `6 → 7`: `crafter` and `forager` firms.
  - `7 → 8`: citizen `training`.
  - `8 → 9`: `forester` firm.
  - `9 → 10`: `quarrier` firm.
  - `10 → 11`: `mason` firm.
  - `11 → 12`: `animals`, `animalNextId`, and `hunter` firm.
  - `12 → 13`: `shepherd` firm.
  - `13 → 14`: `jobDecrees` (`Partial<Record<Job, number>>`).
  - `14 → 15`: `marketStock` (migrating existing `stock.tools`), `wool`/`clothes` goods & prices, `tailor` firm, and citizen `clothesDays`.
  - `15 → 16`: `laborer` firm.
- See [AS-BUILT.md](AS-BUILT.md).
