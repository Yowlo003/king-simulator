# 24. Pathfinding and Navigation

## Purpose and requirements
Move citizens across the grid around water, stone and buildings, repeatably and within a time budget.

## Responsibilities and dependencies
Owns the walkability grid, region map, path requests and movement. Depends on documents 27 and 04.

## Rules
- A* with 8 directions. Step cost 10 straight, 14 diagonal. No cutting corners.
- Blocked: water, stone, building footprints. Forest costs double. Doors are walkable targets.
- Speed: one step per tick. Forest and diagonal steps take proportionally longer.
- Regions: flood fill gives each connected area an ID. Different IDs mean unreachable, with no search needed.
- Budget: 4,000 node expansions per tick. Requests wait in a first-in, first-out queue.
- Citizens do not block each other.

## State transitions
Requested, queued, found or unreachable, following, arrived or invalidated.

## Pseudocode

```ts
function findPath(a: Pos, b: Pos, g: Grid): Pos[] | null {
  if (g.region(a) !== g.region(b)) return null;
  const open = new Heap<Node>((x, y) => x.f - y.f || x.index - y.index);
  open.push(node(a, 0, octile(a, b)));
  while (open.size) {
    const n = open.pop();
    if (same(n.pos, b)) return rebuild(n);
    for (const m of g.neighbors(n.pos)) relax(open, n, m, b);
  }
  return null;
}
```

A single search is allowed to finish even if it passes the budget.

## Example
A farmer's route crosses a new house footprint. On reaching the blocked tile, they request a new path.

## Failure and recovery
A citizen inside a new footprint moves to its nearest walkable edge. Unreachable targets fail the task. Buildings that would split a region or block a door are rejected (09).

## Performance
Region map is rebuilt only when blocking changes. Waiting paths and current routes are saved, so loading does not change outcomes. No path cache in the MVP, for the same reason; add one only if profiling requires it and replay tests still pass.

## Tests and acceptance
- [ ] Paths are optimal on test maps and identical across runs.
- [ ] Unreachable targets return without a search.
- [ ] 100 citizens stay within the tick budget at 10x.

## Implementation order and assets
Milestone 2: grid, A*, movement, then regions and queue. Debug overlay draws paths. Assets: citizen walk animation, with a moving placeholder shape as fallback.
