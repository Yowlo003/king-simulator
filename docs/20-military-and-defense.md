# 20. Military and Defense

**After the MVP (Milestone 11).**

## Purpose and requirements

Defence costs people and money, and war is decided at kingdom level with no unit control.

## Responsibilities and dependencies

Recruitment, patrols, battles. Depends on documents 13 and 10.

## Data

`Army { id, soldierIds, generalId, supply, morale, posture }`

## Rules and decisions

- The monarch sets posture and budget; the general deploys.
- Soldiers leave civilian jobs and need pay and food.
- Battles resolve from numbers, equipment, morale, terrain and seeded chance.
- Unpaid soldiers lose morale and may desert.

## State transitions

Garrison, patrolling, marching, fighting, retreating, disbanded.

## Pseudocode

```ts
const strength = (a: Army) => Math.floor(a.soldierIds.length * gear(a) * a.morale / 10000);
```
`gear` and `morale` are 0 to 100.

## Example and interactions

Raising an army during harvest causes a food shortage. Interacts with diplomacy (21).

## Failure and recovery

A dead general is replaced by the most experienced soldier.

## Performance

Off-map battles are resolved as summaries.

## Tests and acceptance

- [ ] Casualties are real citizens.
- [ ] Army food and pay appear in the ledger.

## Implementation order and assets

Guards, then soldiers, then war. Assets: `citizen.soldier`, `flag.army`, `sfx.battle`.

## As-built updates
- Setting army size sets a target (0, 3, or 6) instead of spawning soldiers instantly. Up to 1 citizen per day enlists (preferring unemployed → foragers → non-food jobs, never farmers or fishermen) with a 10-coin stipend if treasury ≥ 100.
- Each soldier tracks `training` (0–100%). Untrained recruits fight at 40% effectiveness. Drills grant `+20%` at a `training_ground`, `+12%` at `barracks`, or `+8%` near the warehouse.
- Builders automatically construct a `training_ground` when `army > 0`. Generals are player-appointable in the Royal Council (auto-appointed only if dead/missing). Posture (`garrison`, `patrol`, `march`), morale, and gear affect battle strength. See [AS-BUILT.md](AS-BUILT.md).
