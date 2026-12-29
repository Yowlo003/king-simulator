# 19. Population and Relationships

**After the MVP (Milestone 10).**

## Purpose and requirements

Citizens form ties, start families, age, migrate and die, keeping population in balance.

## Responsibilities and dependencies

Relationships, households, births, deaths, migration. Depends on documents 05 and 06.

## Data

`Relationship { otherId, kind: 'friend'|'spouse'|'parent'|'child'|'rival', value: -100..100 }`

## Rules and decisions

- Shared work or leisure raises value slowly. Keep at most 12 ties, family always.
- Couples (adults, value 70+) may marry and join a household.
- Birth chance requires a home with space and 5 days of food.
- Adults at 16. Old-age death risk rises after 60.
- Immigrants arrive when homes and jobs are open; people leave after 20 days of approval under 200.

## State transitions

Child, adult, elder, dead or emigrated.

## Pseudocode

```ts
function maybeBirth(h: Household, w: World) {
  if (eligible(h, w) && w.rng.citizens.int(0, 99) < birthChance(h)) addChild(h, w);
}
```

## Example and interactions

A new home allows a marriage, then a child, then more food demand. Interacts with economy (10) and succession (18).

## Failure and recovery

Orphans join a relative's household, or are fed by the treasury.

## Performance

Daily; ties only between citizens who actually meet.

## Tests and acceptance

- [ ] Family links are consistent in both directions.
- [ ] A 50-year test neither explodes nor dies out on most seeds.

## Implementation order and assets

Aging, then households, then migration. Assets: `citizen.child`, `citizen.elder`.
