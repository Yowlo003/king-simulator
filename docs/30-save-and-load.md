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
- Current save format version is **8**, with sequential migrations from `v1` through `v7` (adding `weather`/relationships, dynasty, crimes/services, realm/soldiers, laws/pantries/roads/tools/series/disasters/officialMeta, `crafter`/`forager` firms, and citizen `training`). See [AS-BUILT.md](AS-BUILT.md).
