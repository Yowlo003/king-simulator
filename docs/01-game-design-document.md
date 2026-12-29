# 01. Game Design Document

## 1. Fantasy

Ruling a real, evolving society. The player sets direction; the kingdom answers in its own way, sometimes late, badly or not at all.

## 2. Pillars

| Pillar | Player experience | Design consequence |
|---|---|---|
| Autonomy | The town works without me | Every need has an agent that can solve it |
| Governance | I steer, I don't micromanage | All player actions are kingdom-level |
| Individual agency | These are people | Persistent personality, goals and memory |
| Emergent story | Nobody scripted that | Events come from simulation state |
| Persistent history | My reign left marks | Events are stored, linked and reviewable |

## 3. Core loop

```mermaid
flowchart LR
  A[Observe] --> B[Reports and alerts]
  B --> C{Intervene?}
  C -->|Yes| D[Decree, law, budget, appointment]
  C -->|No| E[Kingdom acts on its own]
  D --> E
  E --> F[Consequences]
  F --> A
```

The player is never blocked waiting for input. Alerts may pause the game only if the player turns that option on.

## 4. Player actions

| Action | Effect | Limit |
|---|---|---|
| Decree | Creates an objective for an official | Budget, labor, materials, official's ability and loyalty |
| Tax rate | Changes treasury income | Affects opinion and spending |
| Law | Changes what is allowed and punished | Needs enforcement |
| Appointment | Puts a citizen in office | Candidate traits are only partly known |
| Budget | Caps official spending | Cannot exceed treasury |
| Diplomacy, war | Relations with other kingdoms | Later milestone |
| Succession | Names or influences the heir | Succession law, legitimacy |

## 5. Decrees

```ts
interface Decree {
  id: string;
  type: 'IMPROVE_HOUSING' | 'INCREASE_FOOD';  // MVP
  priority: 'low' | 'normal' | 'high';
  budget: number;              // coins, held from the treasury
  scope: { settlementId: string };
  deadlineTick: number | null;
  officialId: string;
  completion: Condition;       // e.g. homeless households == 0
  failure: Condition;          // e.g. deadline passed
  progress: number;            // 0..1, derived from projects
  state: DecreeState;
  explanation: string[];       // reasons, shown to the player
}
```

```mermaid
stateDiagram-v2
  [*] --> Issued
  Issued --> Evaluating
  Evaluating --> Rejected: infeasible
  Evaluating --> Active: plan made
  Active --> Blocked: missing money, labor, materials
  Blocked --> Active: resolved
  Active --> Completed
  Active --> PartiallyCompleted: deadline
  Blocked --> Failed
  Active --> Cancelled: by monarch
```

Unspent budget returns to the treasury when a decree ends. Deliberate disobedience arrives with loyalty and corruption (Milestone 9).

## 6. Example: food shortage

The report shows falling reserves, rising prices, struggling households, overtime and theft.

| Choice | Cost | Benefit | Risk |
|---|---|---|---|
| Subsidize farmers | Coins | More output later | Slow |
| Import food | Many coins | Fast relief | Drains treasury |
| Cut food tax | Lost income | Cheaper food | Little help if supply is zero |
| Release reserves | Stock | Immediate | No buffer left |
| Fund farmland | Coins, labor | Lasting fix | Slowest |
| Replace advisor | Political | Better decisions | New advisor may be worse |
| Do nothing | None | Market may adjust | Hunger, emigration, unrest |

## 7. Play styles

One simulation supports all five: Ruler, Observer (follow citizens, read their reasoning), Political Strategist (manage interests), Dynasty Builder (heirs across generations) and Sandbox Experimenter (starting conditions and save comparisons).

## 8. Modes

| Mode | Description |
|---|---|
| Kingdom | Normal constraints, the default |
| Sandbox | Adjustable starting conditions and cheats, flagged in the save |
| Spectator | An AI monarch uses the same decree commands as the player |
| Challenges | Optional goals; play continues after completion |

## 9. Progression

Stages unlock from conditions, not timers. Thresholds are starting values.

| Stage | Population | Also requires |
|---|---|---|
| Hamlet | any | Shelter and a food source |
| Village | 30 | Homes for 80%, a market, a guard |
| Town | 80 | A school, a government office, 14 days of food |
| City | 200 | Several districts, major roads, balanced budget for a year |
| Kingdom | 400 | 2+ settlements, governors, national laws |

A stage drops only after its conditions fail for a full year, so it does not flicker.

## 10. Failure and ending

There is no forced game over while anyone can succeed the monarch and the population is above zero. Collapse (zero population, or no eligible successor under current law and no council choice) ends the run with a history summary.

## 11. Acceptance criteria

- Every player action is kingdom-level.
- Every decree outcome comes with a readable reason.
- A run with no input continues to develop.
- Each choice in a crisis changes measurable values.
