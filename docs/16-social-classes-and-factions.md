# 16. Social Classes and Factions

**After the MVP (Milestone 9).**

## Purpose and requirements

Groups with shared interests form from citizens' circumstances and pressure the crown.

## Responsibilities and dependencies

Class assignment, faction membership and demands. Depends on documents 10 and 15.

## Data

`Faction { id, interest, memberIds, leaderId, influence, demand, patience }`; `Citizen.class: 'poor'|'common'|'wealthy'|'noble'`.

## Rules and decisions

- Class is recalculated every 10 days from wealth and office. Nobility is granted.
- Factions (farmers, merchants, builders, soldiers, nobles) form when 5 or more share a grievance.
- Influence = members + share of total wealth × 100.
- A citizen joins at most one faction.

## State transitions

Forming, active, demanding, appeased or agitating, dissolved.

## Pseudocode

```ts
function reviewFaction(f: Faction, w: World) {
  if (f.memberIds.length < 5) return dissolve(f);
  if (f.demand && satisfied(f.demand, w)) return appease(f);
  if (f.demand && --f.patience <= 0) escalate(f);
}
```

## Example and interactions

Merchants demand lower tax while the poor need relief. Granting one costs the other. Interacts with laws (14) and succession (18).

## Failure and recovery

A leader who dies is replaced by the most sociable member.

## Performance

Reviewed daily; class every 10 days.

## Tests and acceptance

- [ ] Every faction demand traces to member grievances.
- [ ] Factions dissolve when causes end.

## Implementation order and assets

Classes first, then factions. Assets: `ui.class.*`, `flag.faction.*`.
