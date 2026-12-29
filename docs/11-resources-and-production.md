# 11. Resources and Production

## Purpose and requirements
Goods come only from nodes and recipes, take time, and must be carried.

## Responsibilities and dependencies
Nodes, gathering, recipes, storage. Depends on documents 04 and 07.

## Production

| Source | Output | Work ticks | Node |
|---|---|---|---|
| Farm | 1 food | 40 | none (farm tiles) |
| Fishing | 1 food | 45 | fish spot, regrows |
| Lumber | 1 wood | 60 | tree, 10 wood, regrows in 20 days |
| Mine or loose rock | 1 stone | 90 | rock, finite (mine: unlimited) |
| Foraging | 1 food | 120 | forest or fertile |
| Workshop | 1 tools from 2 wood + 1 stone | 120 | none |

A worker carries 5 units. Tools give +25% output and wear out after 10 work days.

## Food check
25 citizens need up to 75 food a day. A 600-tick shift with about 20% travel gives roughly 12 per farmer and 10 per fisherman. Six and four give about 112.

## State transitions
Node: available, reserved, depleted, regrowing. Work: travel, gather, carry, deliver.

## Pseudocode
```ts
function work(c: Citizen, job: Recipe) {
  if (++c.task!.progress < job.ticks) return;
  c.task!.progress = 0;
  if (!takeInputs(job)) return fail(c, 'NO_INPUTS');
  c.inventory[job.output] += 1;
  logProduction(job.output, 1, c.id);
  if (carried(c) >= 5) addDeliveryStep(c);
}
```

## Example
Nearby rocks run out, stone prices rise, and the governor starts a mine.

## Failure and recovery
Depleted node: pick another. Full storage: hold the goods and stop work.

## Performance
Nodes indexed by kind and area.

## Tests and acceptance
- [ ] Every unit created has a production log.
- [ ] Starting workforce keeps food stable over 40 days.

## Implementation order and assets
Milestone 3. Assets: `resource.{food,wood,stone,tools}`, `vegetation.{tree,stump}`, `terrain.rock`.
