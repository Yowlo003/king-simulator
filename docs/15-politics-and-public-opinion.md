# 15. Politics and Public Opinion

## Purpose and requirements
Citizens judge the crown from their own experience, and discontent has consequences.

## Responsibilities and dependencies
Depends on documents 06 and 13. MVP covers satisfaction only.

## Data
`Opinion { approval: 0..1000, grievances: { code, weight, sinceTick }[] }`

## Rules
- Approval moves up to 30 a day toward happiness plus recent events.
- Events: home gained +100, relative starved -200, decree completed nearby +50, tax raised -50. Effects fade over 20 days.
- After MVP: approval under 300 for 10 days leads to petition, then protest, then strike. Each needs 15% of citizens sharing a grievance.

## State transitions
Content, grumbling, petitioning, protesting, striking. Any stage returns to content when the grievance is resolved.

## Pseudocode
```ts
function updateOpinion(c: Citizen, w: World) {
  const target = clamp(c.needs.happiness + recentEffects(c, w), 0, 1000);
  c.approval += clamp(target - c.approval, -30, 30);
}
```

## Example
Hungry farmers petition for tools. A food decree ends the grievance before a strike.

## Failure and recovery
Unrest never deadlocks food work: hungry citizens still eat and forage.

## Performance
Daily; group totals cached.

## Tests and acceptance
- [ ] Each approval change lists its causes.
- [ ] Fixing a grievance ends its protest.

## Implementation order and assets
Averages in Milestone 6, collective action in Milestone 9. Assets: `ui.mood.*`, `effect.protest`, `ambience.crowd`.
