# 07. Professions and Employment

## Purpose and requirements
Citizens find work on their own, move to where labor is short, and earn a living. MVP professions: farmer, fisherman, lumberjack, miner, builder, merchant, unemployed.

## Responsibilities and dependencies
Workplaces post openings; citizens apply. Depends on documents 05, 10 and 11.

## Data
`Job { workplaceId, profession, slots, filled: Id[], expectedDailyPay }`

| Workplace | Profession | Slots |
|---|---|---|
| Farm | farmer | 6 |
| Fishing dock | fisherman | 4 |
| Lumber camp | lumberjack | 4 |
| Mine (built later) | miner | 3 |
| Market | merchant | 2 |
| Builders' guild (at warehouse) | builder | 6 |

The workshop is run by builders when no project needs them.

## Choosing a job
`score = expectedDailyPay × 10 - distance + skill + traits.diligence`

An employed citizen considers switching once every 5 days, and only for at least 25% better pay. If food stock is under 3 days, open farm and dock jobs score +200.

## State transitions
Unemployed, hired, working, quit or dismissed, unemployed.

## Pseudocode
```ts
function findJob(c: Citizen, w: World): Job | null {
  const open = w.jobs.filter(j => j.filled.length < j.slots && reachable(c, j));
  return best(open, j => jobScore(c, j, w));   // ties by workplace id
}
```

## Example
Food runs low. Two unemployed citizens take farm jobs, and one lumberjack moves to the dock.

## Failure and recovery
No openings: stay unemployed and retry daily. A workplace that cannot pay for 3 days releases its newest worker.

## Performance
Job board lookup only; runs for job seekers.

## Tests and acceptance
- [ ] No job exceeds its slots.
- [ ] A food shortage moves labor into food jobs within 2 days.

## Implementation order and assets
Milestone 3. Assets: `citizen.{profession}.{idle,walk,work}`, colored placeholder per profession.

## As-built updates
- Active professions (18): `farmer` (6 base, 36 sites), `fisherman` (5 base, 24 spread shoreline sites spaced ≥ 3 tiles apart), `lumberjack` (5 base, 40 initial sites + dynamic forest claiming up to 120), `miner` (4 base, 12 initial sites + dynamic stone-edge claiming up to 60), `quarrier` (2 at mine; Lv.2: 3), `builder` (4 base), `guard` (2 at guardpost), `teacher` (1 at school), `merchant` (2 at market), `crafter` (2 at workshop, sells tools into Market storage), `forester` (2 base; +1/+2 at `forester_lodge`, replants stumps & plants new trees), `mason` (2 at `mason`; Lv.2: 3, speeds construction), `hunter` (2 at `hunting_lodge`; Lv.2: 3, hunts wild `deer`, `rabbit`, `boar`, and `wolf` for food), `shepherd` (2 base at `sheep_farm`/`pasture`; +1/+2 at `sheep_farm`, tends sheep for meat & wool and cows for food), `tailor` (2 at `tailor_workshop`; Lv.2: 3, turns `2 wool` into `1 clothes` sold into Market storage), `laborer` (4 base, `+1/10` above 25; Banished-style hauler, low-stock tree/stone clearer, and backup pool for empty jobs), `forager` (6 fallback), `soldier` (recruited up to army target).
- Above 25 citizens, `farmer` (`+1/6`), `fisherman`/`lumberjack`/`builder` (`+1/12`), and `miner` (`+1/15`) scale gently with population.
- `hire(s)` fills empty jobs first, then the lowest fill ratio across all jobs (prioritizing food only when stock `< pop × 12`, keeping `forager` last, and boosting jobs with royal decrees). It also gently rebalances surplus workers from over-capped jobs (including old saves) into empty/needed jobs.
- Non-house completion immediately triggers `hire(s)`. Workers pick the nearest free resource node by Manhattan distance.
- **Royal job decrees:** the monarch can decree `0..+10` extra worker slots on any of the 16 professions (including raising the `soldier` target) from the Government tab. Increasing a slot immediately calls `hire(s)` / `muster(s, 1)`; lowering releases excess idle-handed workers. Jobs requiring an unbuilt structure show `needs <building>` until constructed.
- Full-storage workers display `Wood storage is full` / `Stone storage is full` instead of `No free work site`. See [AS-BUILT.md](AS-BUILT.md).
