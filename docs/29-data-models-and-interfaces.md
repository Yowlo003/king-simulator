# 29. Data Models and Interfaces

## Purpose and requirements
One shared definition of simulation state. State is plain, serializable data keyed by ID, with no class instances or object pointers. Money, goods, needs and time are integers.

## Models

```ts
type Id = number;            // never reused; from world.nextId
type Tick = number;
type Need = number;          // 0 (empty) to 1000 (full)
type Good = 'food' | 'wood' | 'stone' | 'tools';
type Stock = Record<Good, number>;
type Pos = { x: number; y: number };
type Profession = 'farmer'|'fisherman'|'lumberjack'|'miner'|'builder'|'merchant'|'unemployed';

interface Citizen {
  id: Id; name: string; age: number; alive: boolean;
  pos: Pos;
  needs: { hunger: Need; energy: Need; happiness: Need };
  health: Need;
  traits: { diligence: number; thrift: number; sociability: number }; // 0..100
  loyalty: number;                        // 0..100, unused in MVP
  relationships: { otherId: Id; value: number }[]; // unused in MVP
  profession: Profession; workplaceId: Id | null;
  householdId: Id; walletId: Id; inventory: Stock;
  goal: Goal | null; task: Task | null;
  nextThinkTick: Tick;
  cooldowns: Partial<Record<GoalType, Tick>>;
  decisionLog: Decision[];                // last 10
}

interface Household { id: Id; memberIds: Id[]; homeId: Id | null; pantry: Stock }
interface Wallet { id: Id; coins: number }
interface Building {
  id: Id; type: string; pos: Pos; w: number; h: number; door: Pos;
  state: 'planned'|'supplying'|'building'|'complete';
  stock: Stock; capacity: number; ownerId: Id | null;
}
interface ResourceNode { id: Id; kind: 'tree'|'rock'|'fertile'|'fish'; pos: Pos; amount: number }
interface Reservation {
  id: Id; holderId: Id; targetId: Id;
  kind: 'good'|'site'|'slot'|'coins'; good?: Good; qty: number; expires: Tick;
}
interface Project { id: Id; decreeId: Id | null; buildingId: Id; cost: Stock; budget: number; state: string }

type GoalType = 'EAT'|'SLEEP'|'WORK'|'FIND_JOB'|'BUY_FOOD'|'FORAGE'|'LEISURE'|'IDLE';
interface Goal { type: GoalType; score: number; reason: Reason; since: Tick }
interface Reason { code: string; values: Record<string, number> }
interface Step { kind: 'move'|'take'|'give'|'pay'|'act'; targetId?: Id; pos?: Pos; ticks?: number; good?: Good; qty?: number }
interface Task { goal: GoalType; steps: Step[]; index: number; progress: number; startedTick: Tick; reservationIds: Id[] }
interface Decision { tick: Tick; chosen: GoalType; scores: [GoalType, number][]; reason: Reason }
interface SimEvent { id: Id; tick: Tick; type: string; actorIds: Id[]; data: Record<string, number|string>; causeId: Id | null }
```

`Decree` is defined in document 01.

## Responsibilities and dependencies
`sim/world` owns the state. Each system changes only its own fields; money moves only through `transfer`. Depends on document 27.

## Rules and state
- A good is in exactly one place: a building, a pantry or a citizen.
- Available quantity = stock minus reserved quantity.
- Reservations go: created, then consumed, released or expired.
- Dead citizens stay as records with `alive: false`, so history links still work.

## Example
A farmer carrying 5 food has `inventory.food = 5`. Delivering moves all 5 into the warehouse in one step.

```ts
function moveGood(from: Stock, to: Stock, good: Good, qty: number): boolean {
  if (!Number.isInteger(qty) || qty <= 0 || from[good] < qty) return false;
  from[good] -= qty; to[good] += qty;
  return true;
}
```

## Failure and recovery
On load, validate every reference. Drop tasks and reservations that point to missing entities, and log a warning.

## Performance
Keep a `Map<Id, Entity>` per type. Indexes (by position, by job) are rebuilt on load and must never change outcomes.

## Tests and acceptance
- [ ] State survives a serialize and parse round trip unchanged.
- [ ] No negative stock, coins or needs after a long run.
- [ ] Total goods change only through logged production or consumption.

## Implementation order and assets
Implement in Milestone 1, extend per milestone. No assets.
