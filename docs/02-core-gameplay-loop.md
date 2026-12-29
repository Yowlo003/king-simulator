# 02. Core Gameplay Loop

## Purpose and requirements
Give the player something worth watching and deciding, without ever requiring input.

## Responsibilities and dependencies
Alerts, reports and feedback pacing. Depends on document 01.

## Loops

| Loop | Length | Player does | Sees |
|---|---|---|---|
| Watch | seconds | Follow citizens, inspect | Activity and reasons |
| Govern | days | Read reports, issue decrees | Projects and prices change |
| Reign | years | Set laws, appoint, succeed | History and growth |

## Data
`Alert { type, severity, subjectIds, sinceTick, causeEventIds, dismissed }`

## Alerts

| Alert | Raised when | Cleared when |
|---|---|---|
| Food low | under 3 days | 5 days or more |
| Homeless | over 15% | under 5% |
| Treasury low | under 100 coins | over 200 |
| Project stalled | 2 days without progress | progress resumes |
| Unrest | average happiness under 350 | over 450 |

## State transitions
Raised, seen, dismissed or resolved. The two thresholds stop flicker.

## Pseudocode
```ts
function checkAlert(a: AlertRule, w: World) {
  if (!a.active && a.enter(w)) raise(a, w);
  else if (a.active && a.exit(w)) resolve(a, w);
}
```

## Example
Food low: the player sees the cause (two farmers idle), issues a decree and watches the reserve recover.

## Failure and recovery
An ignored alert stays in the list and the kingdom keeps responding.

## Performance
Checked hourly.

## Tests and acceptance
- [ ] Every alert links to causes and affected entities.
- [ ] No alert repeats more than once a day.

## Implementation order and assets
Milestone 7. Assets: `ui.alert.{food,home,coin,project,unrest}`, `sfx.ui.alert`.
