# 12. Royal Decrees

## Purpose and requirements
Turn a royal intention into autonomous work with a budget, an owner and a clear result.

## Responsibilities and dependencies
Monarch issues; official plans; construction and jobs execute. Depends on documents 09 and 13. Data and states are in document 01.

## MVP decrees

| Decree | Official actions | Completes when |
|---|---|---|
| Improve housing | Plan houses, buy materials, pay builders | No homeless citizens |
| Increase food | Add farm slots or a farm, buy tools | Food reaches 8 days |

One active decree of each type. Budget is moved to an escrow wallet on issue.

## Feasibility
Rejected if already satisfied, no site exists, or the budget is under the cheapest first step. Missing labor or materials means Blocked, not Rejected.

## Priority
High priority decrees get builders first and pay them 20% more.

## Pseudocode
```ts
function reviewDecree(d: Decree, w: World) {
  if (holds(d.completion, w)) return finish(d, 'Completed');
  if (d.deadlineTick && w.tick >= d.deadlineTick) return finish(d, expiry(d));
  const step = nextStep(d, w);
  if (!step.ok) return block(d, step.reason);
  step.run();
}
```
`expiry` gives PartiallyCompleted if progress is above 0, otherwise Failed. `finish` refunds escrow.

## Example
Budget 300: two houses are built, then stone runs out. The decree shows "Blocked: needs 5 stone".

## Failure and recovery
Official dies: the decree is Blocked until a replacement is appointed, then resumes.

## Performance
Reviewed daily.

## Tests and acceptance
- [ ] Escrow is fully spent or refunded.
- [ ] Every state change records a reason.
- [ ] Cancel releases all reservations.

## Implementation order and assets
Milestone 6. Assets: `ui.decree.{housing,food}`, `sfx.ui.decree`.
