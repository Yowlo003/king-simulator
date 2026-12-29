# 14. Laws and Taxation

## Purpose and requirements
Rules that change behavior and income, with trade-offs.

## Responsibilities and dependencies
Depends on documents 10 and 13. MVP has one income tax; other laws come later.

## Data
`Law { id, type, value, sinceTick, enforcement }`

## Laws

| Law | Effect | Trade-off |
|---|---|---|
| Income tax 0 to 40% | Treasury income | Happiness -5 per point |
| Food tax | Income per sale | Hurts the poor |
| Curfew | Less night crime | Less leisure |
| Child labor ban | More schooling | Less labor |
| Theft penalty | Deterrence | Harsh penalties cause anger |

## Rules
A tax change takes effect next day, at most once every 5 days. Laws without enforcers are only partly obeyed.

## State transitions
Proposed, active, repealed.

## Pseudocode
```ts
function payWage(c: Citizen, from: Id, gross: number) {
  const tax = Math.floor(gross * taxRate / 100);
  if (!transfer(from, c.walletId, gross, 'wage')) return false;
  if (tax > 0) transfer(c.walletId, treasury, tax, 'tax');
  return true;
}
```

## Example
Raising tax from 10% to 20% lowers the happiness target by 50 and doubles income before rounding.

## Failure and recovery
Because tax rounds down, small daily wages may pay nothing. Accumulate the remainder per citizen.

## Performance
Applied on payment only.

## Tests and acceptance
- [ ] Tax collected matches the ledger.
- [ ] Higher tax lowers happiness in a controlled test.

## Implementation order and assets
Tax in Milestone 6. Assets: `ui.tax`, `ui.law.*`.

## As-built updates
- Implemented laws: income tax (0–40%, 5-day cooldown), food tax (0/5/10%), rationing, curfew, child schooling, and theft penalty (`lenient`, `normal`, `harsh`).
- Added succession laws (`eldest`, `appointed`, `council`) and legitimacy tracking. See [AS-BUILT.md](AS-BUILT.md).
