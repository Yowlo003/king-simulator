# 17. Crime and Justice

**After the MVP (Milestone 9).**

## Purpose and requirements

Crime arises from need and opportunity, and justice depends on evidence.

## Responsibilities and dependencies

Offences, witnesses, guards, courts. Depends on documents 13 and 14.

## Data

`Crime { id, type, offenderId, victimId, pos, tick, witnessIds, evidence, state }`

## Rules and decisions

- Theft urge = hunger lack + poverty - honesty - expected risk.
- Witnesses are citizens within 6 tiles who are awake.
- Evidence 0 to 100; conviction needs 60.
- Guards only know reported crimes.
- Penalties: fine, labor, short jail. The offender's household still eats.

## State transitions

Committed, reported or unnoticed, investigating, tried, convicted, acquitted or unsolved.

## Pseudocode

```ts
function judge(c: Crime) {
  if (c.evidence >= 60) sentence(c);
  else if (c.tick + 20 * DAY < now()) close(c, 'unsolved');
}
```

## Example and interactions

A starving citizen steals bread, a merchant reports it, and relief policy becomes the real fix. Feeds opinion (15).

## Failure and recovery

No guards: crimes stay unsolved and theft risk drops, so the government gets a warning.

## Performance

Witness checks use the spatial index only at the time of the offence.

## Tests and acceptance

- [ ] No conviction without evidence.
- [ ] Stolen goods move, never duplicate.

## Implementation order and assets

Theft first. Assets: `citizen.guard`, `building.{guardpost,jail}`, `sfx.crime`.
