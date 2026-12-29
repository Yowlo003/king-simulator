# 04. World Generation

## Purpose and requirements
Create a 128 x 128 map from a seed that is varied, repeatable and always playable.

## Responsibilities and dependencies
Produces terrain, resource nodes and the starting settlement. Uses the `world` random stream. Depends on documents 27 and 29.

## Algorithm
1. Build elevation and moisture with seeded value noise, using only basic arithmetic.
2. Assign terrain (values 0 to 1):

| Rule, in order | Terrain |
|---|---|
| elevation < 0.30 | water |
| elevation > 0.78 | stone |
| moisture > 0.62 | forest |
| moisture 0.45 to 0.62, elevation < 0.55 | fertile |
| otherwise | grass |

3. Place nodes: trees in forest, rocks beside stone, fish spots on shores.
4. Pick the start: a 20 x 20 area, mostly grass, scored by distance to water, forest, stone and fertile land.
5. Place 4 houses, farm, dock, lumber camp, market and warehouse. Stock them as in document 33.
6. Validate. On failure, try the next derived seed, at most 20 times.

## Validation
From the warehouse, in the same region and within 60 steps: at least 40 fertile tiles, 100 trees, 20 rocks and 5 fish spots.

## State transitions
Generating, validating, accepted or retry.

## Pseudocode

```ts
function generate(seed: number): World {
  for (let i = 0; i < 20; i++) {
    const rng = makeRng(deriveSeed(seed, i));
    const map = terrainFrom(noise(rng, 'elevation'), noise(rng, 'moisture'));
    placeNodes(map, rng);
    const start = bestStart(map);
    if (start && valid(map, start)) return settle(map, start, rng);
  }
  return settle(...fallbackMap(), makeRng(seed));
}
```

## Example
One seed gives a lakeside village with plenty of fish and little stone, so tools are scarce.

## Failure and recovery
A hand-made fallback map is used after 20 failures, with a logged warning.

## Interactions
Pathfinding (24), resources (11), construction (09).

## Performance
Target under 1 second.

## Tests and acceptance
- [ ] The same seed gives the same map hash.
- [ ] 1,000 seeds all pass validation, with the fallback used in under 1%.
- [ ] Two different seeds give visibly different layouts.

## Implementation order and assets
Milestone 1: terrain and camera; nodes in Milestone 3. Assets: `terrain.{grass,water,forest,stone,fertile}` and `vegetation.tree`, with flat colored squares as fallbacks.
