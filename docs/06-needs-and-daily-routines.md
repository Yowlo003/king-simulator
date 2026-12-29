# 06. Needs and Daily Routines

## Purpose and requirements
Needs drive behavior. Routines emerge from needs and work hours, not a fixed script.

## Responsibilities and dependencies
The needs system updates values; the AI (05) reacts to them. Depends on documents 05 and 29.

## Rates

| Need | Change |
|---|---|
| Hunger | -1 per tick (asleep: -1 every 2 ticks) |
| Meal | 1 food, 20 ticks, hunger +480 |
| Energy awake | -1 per tick |
| Energy asleep at home | +2 per tick |
| Energy asleep outdoors | +1 per tick |
| Health at hunger 0 | -1 every 4 ticks (death after about 2.8 days) |
| Health when hunger > 300 | +1 every 4 ticks |

About 2 to 3 meals a day.

## Happiness
Once a day, happiness moves up to 100 toward a target:

`500 + home(150 or -200) + fed(100 or -200) + job(100 or -150) - tax_rate_percent × 5`

Clamped to 0 to 1000. Stored factors give the reasons shown to the player.

## Daily rhythm

| Time | Usual activity |
|---|---|
| 06:00 | Wake, eat |
| 07:00 to 17:00 | Work |
| 17:00 to 21:00 | Shop, eat, leisure |
| 21:00 to 06:00 | Sleep |

Each citizen's shift is offset by -30 to +30 minutes to avoid crowds.

## State transitions
Fed (above 300), hungry (1 to 300), starving (0), dead (health 0). Each change emits one event.

## Pseudocode

```ts
function updateNeeds(c: Citizen, w: World) {
  const asleep = isSleeping(c);
  if (!asleep || w.tick % 2 === 0) c.needs.hunger = Math.max(0, c.needs.hunger - 1);
  c.needs.energy = clamp(c.needs.energy + (asleep ? sleepGain(c, w) : -1), 0, 1000);
  if (w.tick % 4 === 0) {
    if (c.needs.hunger === 0) c.health = Math.max(0, c.health - 1);
    else if (c.needs.hunger > 300) c.health = Math.min(1000, c.health + 1);
  }
  if (c.health === 0) die(c, w, 'starvation');
}
```

## Example
A homeless farmer sleeps outdoors, regains half as much energy, loses happiness and supports the case for a housing decree.

## Interactions
Housing (09), market (10), opinion (15).

## Failure and recovery
Exhaustion at energy 0 forces sleep where they stand. Death releases the job, home place, reservations and wallet (to the household, or the treasury if none remain).

## Performance
A few integer operations per citizen per tick.

## Tests and acceptance
- [ ] With food and a bed, a citizen stays fed and rested for 40 days.
- [ ] Without food, death occurs between 3 and 4 days from full hunger and health.
- [ ] Happiness changes are traceable to listed factors.

## Implementation order and assets
Milestone 2. Assets: `ui.need.{hunger,energy,happiness}` icons, silent `sfx.citizen.death`.
