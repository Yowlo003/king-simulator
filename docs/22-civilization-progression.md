# 22. Civilization Progression

**Basic stage display can follow the MVP; full progression is Milestone 11.**

## Purpose and requirements

The settlement advances through stages by what it actually achieves.

## Responsibilities and dependencies

Stage checks and unlocks. Depends on documents 09 and 13. Thresholds are in document 01.

## Data

`Progress { stage, metSinceTick, failedSinceTick }`

## Rules and decisions

- Stages: hamlet, village, town, city, kingdom.
- Advance after conditions hold for 5 days.
- Regress only after they fail for a full year.
- Unlocks add options (school, governor districts) and never remove existing buildings.

## State transitions

One step up or down at a time.

## Pseudocode

```ts
function checkStage(p: Progress, w: World) {
  if (heldFor(next(p.stage), w, 5 * DAY)) advance(p);
  else if (failedFor(p.stage, w, YEAR)) regress(p);
}
```

## Example and interactions

A famine shrinks a town below 80; it stays a town unless recovery fails for a year.

## Failure and recovery

Regression disables new unlocked actions only.

## Performance

Daily.

## Tests and acceptance

- [ ] No flicker between stages.
- [ ] The UI lists unmet conditions.

## Implementation order and assets

Display first, then unlocks. Assets: `ui.stage.*`, `music.stage.*`.
