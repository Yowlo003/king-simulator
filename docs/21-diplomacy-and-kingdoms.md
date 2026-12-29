# 21. Diplomacy and Kingdoms

**After the MVP (Milestone 11).**

## Purpose and requirements

Other kingdoms trade, bargain and fight with their own interests.

## Responsibilities and dependencies

Relations, treaties, trade. Depends on documents 10 and 20.

## Data

`Kingdom { id, population, stock, coins, temperament, relations }`; `Treaty { type, terms, untilTick }`

## Rules and decisions

- Foreign kingdoms are summary simulations, updated weekly.
- Relation -100 to 100, changed by trade, treaties, insults and war.
- Acceptance = benefit to them + relation - distrust.
- Imports and exports move goods and coins through an external wallet, so totals still balance.

## State transitions

Unknown, contact, peace, alliance or hostility, war, truce.

## Pseudocode

```ts
function consider(p: Proposal, k: Kingdom) {
  return benefit(p, k) + relation(k) - distrust(k) > 0;
}
```

## Example and interactions

A food import saves a famine year but drains the treasury.

## Failure and recovery

Broken or unpaid treaties end with a relation penalty.

## Performance

Weekly, a few kingdoms.

## Tests and acceptance

- [ ] Foreign trade keeps goods and coin accounting correct.
- [ ] Refusals give a reason.

## Implementation order and assets

Trade first, then treaties. Assets: `flag.kingdom.*`, `ui.diplomacy.*`.
