# 32. Testing and Debugging

**Every milestone.**

## Purpose and requirements

Show that the kingdom works with no player input.

## Responsibilities and dependencies

Unit, scenario, long-run and browser tests; debug tools.

## Data

`Scenario { seed, setup, commands, days, assertions }`

## Rules and decisions

Required checks: eating, seeking food, sleeping, no overspending, wages only by transaction, real material use, no double reservation, budget limits, taxes, blocked-path recovery, no overlapping buildings, missing-material response, official authority, opinion response, save and load.

Long runs watch for: deadlock, loops, duplication, economic collapse, population swings, unemployment spirals, overbuilding, famine, memory leaks and slowdown.

## State transitions

Pass, fail, reproduce by seed and command log.

## Pseudocode

```ts
test('coins are conserved', () => {
  const w = generate(7);
  const before = totalCoins(w);
  runDays(w, 30);
  expect(totalCoins(w)).toBe(before + minted(w));
});
```

## Example and interactions

A stuck citizen is found by the task age check, then replayed from the last save.

## Failure and recovery

A failing run writes its seed, tick and state dump.

## Performance

Short tests on each change; long runs on 20 seeds nightly.

## Tests and acceptance

- [ ] Every required check has a test.
- [ ] Any failure can be reproduced.

## Implementation order and assets

Vitest first. Debug overlays: paths, needs, reservations, ledger, missing assets.

## Asset tests

- [ ] Starts with no final assets.
- [ ] Missing images, audio, bad paths and broken sprite sheets fall back safely.
- [ ] A missing file is requested once and logged once.
- [ ] Replacing a placeholder needs no simulation change and keeps old saves working.
- [ ] Profession, weather, season and music changes pick the right assets.
- [ ] Volume and mute work; caching keeps load time and frame rate stable.
