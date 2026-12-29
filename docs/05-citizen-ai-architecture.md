# 05. Citizen AI Architecture

## Purpose and requirements
Each citizen chooses and carries out their own actions, using only what they could know, and can explain why.

## Responsibilities and dependencies
Three parts: **selector** (utility scores pick a goal), **planner** (turns the goal into steps) and **executor** (runs one step per tick). Depends on documents 27, 29, 06 and 24.

## Knowledge
A citizen knows their own state and household, their workplace, public places (market, warehouse, job board) and yesterday's market price. They cannot read other citizens' wallets or plans.

## Scoring
Scores are integers 0 to 1000. `lack = 1000 - need`.

| Goal | Available when | Score |
|---|---|---|
| EAT | pantry or inventory has food | lack(hunger)² / 1000 |
| BUY_FOOD | pantry below 1 day, can afford 1, market has food | lack(hunger)² / 1000 + 150 |
| FORAGE | hunger < 300 and no other food source | lack(hunger) |
| SLEEP | always | lack(energy)² / 1000, +250 at night |
| WORK | has job, shift hours, energy > 150 | 450 + diligence |
| FIND_JOB | no job | 500 |
| LEISURE | off shift | lack(happiness) / 2 |
| IDLE | always | 50 |

Stability: the current goal gets +100. A failed goal has a 60-tick cooldown. Ties go to the order in the table.

## When to think
Every 30 to 60 ticks (offset by ID), when a task ends or fails, and on interrupts: hunger below 150, energy below 100, or home or job lost. An interrupt fires once when the line is crossed.

## State transitions

```mermaid
stateDiagram-v2
  [*] --> Choosing
  Choosing --> Planning
  Planning --> Executing: plan found
  Planning --> Choosing: no plan, cooldown
  Executing --> Choosing: done
  Executing --> Choosing: failed or interrupted, release reservations
```

## Pseudocode

```ts
function think(c: Citizen, w: World) {
  const scored = GOALS.filter(g => g.available(c, w) && !coolingDown(c, g, w.tick))
    .map(g => ({ g, score: g.score(c, w) + (c.goal?.type === g.type ? 100 : 0) }))
    .sort((a, b) => b.score - a.score || a.g.order - b.g.order);
  for (const { g, score } of scored) {
    if (c.task && c.goal?.type === g.type) return;   // keep going
    abortTask(c, w);
    const task = g.plan(c, w);                       // reserves what it needs
    if (task) return start(c, g, task, score, w);    // also writes decisionLog
    c.cooldowns[g.type] = w.tick + 60;
  }
}
```

## Example
Hunger 200, energy 700, on shift, pantry empty, 20 coins. BUY_FOOD = 640 + 150 = 790. WORK with diligence 60 = 510. They buy food. The inspector shows: "Going to the market: hungry and no food at home."

## Interactions
Needs (06), pathfinding (24), jobs (07), market (10), construction (09).

## Failure and recovery
- Unreachable target or missing goods: fail the task and release reservations.
- Task older than 720 ticks (sleep excepted): cancel and log it.
- IDLE always succeeds, so a citizen is never without a goal.

## Performance
Only citizens due this tick think. Scoring is cheap; planning runs only for the goal being tried.

## Tests and acceptance
- [ ] A starving citizen with food available eats before working.
- [ ] No citizen switches goal more than 20 times a day in a normal run.
- [ ] Aborted tasks leave no reservations.
- [ ] Every goal shown has a reason built from real values.

## Implementation order and assets
Selector, executor, EAT and SLEEP first (Milestone 2); WORK in Milestone 3; BUY_FOOD in Milestone 5. Until then citizens take food free from the warehouse. Assets: activity icons `ui.activity.{eat,sleep,work,walk,idle}`, with text fallbacks.
