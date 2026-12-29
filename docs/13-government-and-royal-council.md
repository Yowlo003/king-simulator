# 13. Government and Royal Council

## Purpose and requirements
Officials are citizens who act for the crown, with their own ability and limits.

## Responsibilities and dependencies
Offices, appointments, reports. Depends on documents 05 and 10.

## Offices

| Office | Stage | Job |
|---|---|---|
| Governor | MVP | Construction, local shortages, decrees |
| Treasurer | MVP | Budgets, relief, finance reports |
| General, justice, diplomat, advisor | Later | Their own field |

## Data
`Official { citizenId, office, competence, honesty, salary, appointedTick }`, scores 0 to 100.

## Rules
- Salary is 15 coins a day from the treasury.
- The monarch sees competence as a range (±15) until the official has served 20 days.
- Low competence means reports arrive 1 to 3 days late and estimates are off by up to 30%.
- Vacancies are filled by the best known candidate after 3 days if the monarch does not choose.

## State transitions
Vacant, appointed, serving, dismissed or dead.

## Pseudocode
```ts
function report(o: Official, truth: number, rng: Rng) {
  const err = Math.floor((100 - o.competence) * 30 / 100);
  return { value: Math.floor(truth * (100 + rng.int(-err, err)) / 100),
           deliverAt: now() + delayFor(o.competence) };
}
```

## Example
A weak governor underestimates the wood needed, and a house waits for materials.

## Failure and recovery
No candidates: the monarch's office handles decrees at half speed.

## Performance
Daily.

## Tests and acceptance
- [ ] Officials use reports, not hidden state.
- [ ] Replacing an official changes measurable results.

## Implementation order and assets
Milestone 6. Assets: `character.{governor,treasurer}`, `ui.office.*`.

## As-built updates
- Offices implemented: `governor`, `treasurer`, and `general`, each with competence range (±15 until 20 days served), honesty, and flaw (`diligent`, `steady`, `greedy`, `careless`, `popular`, `harsh`).
- The panel uses a toggleable `Appoint…` candidate list (instead of a native `<select>` that resets on tick), supports appointing citizen ID `0`, `Replace`, and treasurer `Audit`. Player-appointed non-soldier Generals are retained across daily updates. See [AS-BUILT.md](AS-BUILT.md).
