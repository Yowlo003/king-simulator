# 09. Autonomous Construction

## Purpose and requirements
The kingdom decides what to build, where, and builds it with real materials and labor.

## Responsibilities and dependencies
Governor detects needs; planner picks sites; builders work. Depends on documents 05, 10, 11 and 24.

## Buildings

| Building | Size | Wood | Stone | Work (ticks) |
|---|---|---|---|---|
| House (4 people) | 3x3 | 20 | 5 | 600 |
| Farm | 6x6 | 15 | 0 | 500 |
| Mine | 4x4 | 25 | 0 | 700 |
| Workshop | 4x4 | 25 | 10 | 800 |
| Warehouse | 4x4 | 30 | 10 | 900 |

## Triggers, checked daily
Homeless citizens: house. Food under 4 days and farm slots full: farm. Stone under 10: mine. No workshop and population 20+: workshop. One project per trigger type at a time.

## Site choice
Flat, free, reachable tiles, not blocking a door or splitting a region. Score by closeness to the warehouse and related workplaces. Farms need fertile land. Ties go to lowest tile index.

## State transitions
Planned (site reserved), supplying, building, complete. Cancel returns unused materials and coins.

## Pseudocode
```ts
function plan(kind: Kind, w: World) {
  if (w.projects.some(p => p.kind === kind && p.state !== 'complete')) return;
  const site = bestSite(kind, w);
  if (!site) return report('NO_SITE', kind);
  const budget = estimateCost(kind, w);
  if (!holdFunds(budget)) return report('NO_FUNDS', kind);
  createProject(kind, site, budget);
}
```

The budget buys materials from the warehouse or market and pays builders per work tick. Up to 3 builders per site.

## Example
9 homeless citizens lead to a house project, then further houses until all are housed.

## Failure and recovery
Missing materials or builders: wait and report the reason. No progress for 5 days: cancel and refund.

## Performance
Site search runs only when a project is created.

## Tests and acceptance
- [ ] No overlapping sites or double-used materials.
- [ ] Homelessness reaches 0 with enough funds and labor.

## Implementation order and assets
Milestone 4 uses free labor and materials from stock; payment arrives in Milestone 5. Assets: `building.{house,farm,mine,workshop,warehouse}` plus `construction.{foundation,frame}`.

## As-built updates
- Added autonomous buildings: `farm` (3×3, 15 wood, preferred near fertile tiles, +20%/+35% farmer output & +3/+5 slots), `mine` (3×3, 20 wood, preferred near stone tiles, unlimited stone source & +20%/+35% speed & +2/+3 slots & `quarrier` job), `forester_lodge` (3×3, 15 wood, 5 stone, preferred near forest, +25%/+45% planting speed & +1/+2 forester slots), `mason` (3×3, 15 wood, 10 stone, preferred near stone, +25%/+45% construction speed & 2/3 mason slots), `hunting_lodge` (3×3, 15 wood, 5 stone, 420 work ticks, preferred near forest, 2/3 `hunter` slots, built when living wildlife exists and food is low or population ≥ 26), `pasture` (3×3, 15 wood, 420 work ticks, preferred near fertile land, spawns 2 sheep + 1 cow, 2/3 `shepherd` slots, built when food is low or population ≥ 26), `training_ground` (3×3, 15 wood, 5 stone, built after housing when `army > 0`), `market`, `workshop`, `well`, `granary`, `jail`, and `barracks` (civic gate lowered to 200 treasury coins with 25 wood and 10 stone).
- Connecting dirt roads are laid automatically between finished buildings and the warehouse (+30% walk speed).
- Level 2 upgrades are available for `house` (+2 beds), `warehouse` (+200 food cap), `workshop` (faster tool crafting), `granary`, `farm`, `mine`, `forester_lodge`, `mason`, `hunting_lodge` (+1 hunter slot, faster hunts), and `pasture` (+1 shepherd slot, larger herd cap, faster tending). See [AS-BUILT.md](AS-BUILT.md).
