# 03. Player Roles and Game Modes

## Purpose and requirements
One simulation supports several ways to play. The MVP ships Kingdom mode only.

## Responsibilities and dependencies
Mode settings and the AI monarch. Depends on documents 01 and 12.

## Modes

| Mode | Player commands | Special rule |
|---|---|---|
| Kingdom | All royal commands | None |
| Sandbox | Plus cheats | Save is flagged; cheats are logged |
| Spectator | Speed and camera only | AI monarch governs |
| Challenge | As Kingdom | Goal tracked, play continues |

Play styles (Ruler, Observer, Strategist, Dynasty Builder, Experimenter) are not modes. They use the same features.

## Data
`GameSettings { mode, seed, startCitizens, cheatsUsed, challengeId | null }`

## AI monarch
Runs weekly, sees only reports, and sends the same `Command` objects as the player. It picks the worst active alert with no decree already answering it, and spends at most 40% of the treasury.

## State transitions
Mode is fixed at new game, except Kingdom to Sandbox, which cannot be undone.

## Pseudocode
```ts
function aiMonarch(reports: Report[], w: World): Command | null {
  const worst = reports.filter(r => !hasDecreeFor(w, r.issue)).sort(bySeverity)[0];
  return worst ? decreeFor(worst, Math.floor(treasury(w) * 0.4)) : null;
}
```

## Example
In Spectator mode the AI orders housing after the governor reports 9 homeless.

## Failure and recovery
No affordable response: it waits a week.

## Performance
Negligible.

## Tests and acceptance
- [ ] The AI monarch cannot do anything a player cannot.
- [ ] A Spectator run lasts 5 game years without collapse on most test seeds.

## Implementation order and assets
Kingdom first; other modes after the MVP. Assets: `ui.mode.*`.
