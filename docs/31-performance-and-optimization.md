# 31. Performance and Optimization

**Budgets from Milestone 1; profiling in Milestone 8.**

## Purpose and requirements

Meet the targets in document 27, section 8, by measuring first.

## Responsibilities and dependencies

Budgets, profiling, scaling techniques.

## Data

`Metrics { tickMs, perSystemMs, fps, pathQueue, entities, heapMB }`

## Rules and decisions

| Technique | When |
|---|---|
| Staggered AI, path budget, chunked terrain | From the start |
| Spatial hash, sprite pooling, event batching | By Milestone 4 |
| Path cache | Only if profiled and replay-safe |
| Lower detail for distant settlements | Multiple settlements |

Lower detail is chosen by simulation state, never by camera, so outcomes stay repeatable.

## State transitions

Within budget, over budget, game time slows.

## Pseudocode

```ts
let acc = 0;
function frame(dt: number) {
  acc = Math.min(acc + dt * ticksPerSecond(), MAX_BACKLOG);
  const end = performance.now() + 12;
  while (acc >= 1 && performance.now() < end) { step(); acc--; }
}
```
This lives in `worker/`, not `sim/`.

## Example and interactions

A queue growing for 10 seconds means paths need work.

## Failure and recovery

A background tab pauses by default.

## Performance

A debug overlay shows the metrics.

## Tests and acceptance

- [ ] Automated benchmark at 100 and 500 citizens.
- [ ] Heap stays flat over a long run.

## Implementation order and assets

Metrics, benchmarks, then optimize. No assets.
