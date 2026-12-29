# 26. History and Emergent Stories

**Events from Milestone 1; timeline in Milestone 7.**

## Purpose and requirements

Keep a permanent, linked record of what happened and why.

## Responsibilities and dependencies

Event log, timeline, notable biographies. Depends on document 29.

## Data

`SimEvent` from document 29, with `causeId` linking effect to cause, plus `importance: 1|2|3`.

## Rules and decisions

- Importance 3 (founding, rulers, famine, war) is kept forever.
- Importance 2 is kept for 5 years, 1 for 20 days, then summarized per year.
- Stories are never scripted; text is built from event data.

## State transitions

Recorded, shown, summarized.

## Pseudocode

```ts
function chain(id: Id): SimEvent[] {
  const e = events.get(id);
  return e ? [...(e.causeId ? chain(e.causeId) : []), e] : [];
}
```

## Example and interactions

A protest traces back to a price rise and then a failed harvest.

## Failure and recovery

A summarized cause shows as "earlier events".

## Performance

Capped by importance so saves stay small.

## Tests and acceptance

- [ ] History survives save and load.
- [ ] Every timeline entry names real entities.

## Implementation order and assets

Log, then timeline, then summaries. Assets: `ui.history.*`.

## Example scenarios

### A. Housing shortage (MVP; population growth needs Milestone 10)

- **Initial conditions:** 25 citizens, room for 16.
- **Trigger:** 9 are homeless; later, immigrants arrive.
- **AI decisions:** Governor plans a house; after growth, private builders may too.
- **Resource changes:** Each house uses 20 wood, 5 stone and builder pay.
- **Government response:** Projects, or an Improve housing decree.
- **Citizen response:** Unhoused sleep outside, then move in; builders take the work.
- **Player options:** Decree, budget, priority, tax.
- **Possible outcomes:** All housed; or stalled for materials and approval falls.
- **History events:** SHORTAGE, PROJECT_STARTED, HOUSE_BUILT.

### B. Food crisis (harvest failure needs Milestone 9)

- **Initial conditions:** Reserve of 5 days.
- **Trigger:** Drought halves farm output.
- **AI decisions:** Citizens fish and forage; more take food jobs.
- **Resource changes:** Stock falls; price rises up to 10% a day.
- **Government response:** Relief, more farm slots, later imports.
- **Citizen response:** Buy less, forage, grumble.
- **Player options:** Food decree, subsidy, cut food tax, import, wait.
- **Possible outcomes:** Recovery, or poverty, theft and emigration.
- **History events:** DROUGHT, FOOD_LOW, DECREE_ISSUED, CRISIS_ENDED.

### C. Corrupt governor (Milestone 9)

- **Initial conditions:** Governor with honesty 20.
- **Trigger:** Large project budget arrives.
- **AI decisions:** Diverts a share each day.
- **Resource changes:** Coins move to the governor's wallet, visible in the ledger.
- **Government response:** Treasurer compares spending with progress and reports.
- **Citizen response:** Builders go unpaid; trust falls.
- **Player options:** Investigate, dismiss, ignore.
- **Possible outcomes:** Money recovered and official replaced, or repeated losses.
- **History events:** PROJECT_DELAYED, AUDIT, DISMISSAL.

### D. Career progression (Milestones 9 and 10; blacksmith is a new profession)

- **Initial conditions:** Child aged 8, school with a seat.
- **Trigger:** Child enrolls.
- **AI decisions:** Studies, apprentices, takes a job, saves.
- **Resource changes:** Fees, wages, then capital for a workshop.
- **Government response:** Funds the school.
- **Citizen response:** A mentor teaches; customers buy.
- **Player options:** Fund education, set taxes.
- **Possible outcomes:** Owns a workshop, or stays a hired worker.
- **History events:** SCHOOLED, APPRENTICED, HIRED, BUSINESS_OPENED.

### E. Royal succession (Milestone 10)

- **Initial conditions:** Two heirs, eldest law.
- **Trigger:** Monarch dies.
- **AI decisions:** Law picks heir; factions weigh legitimacy.
- **Resource changes:** Coronation cost.
- **Government response:** Regent if the heir is a child.
- **Citizen response:** Support or protest.
- **Player options:** Name heir or change law beforehand; play the successor.
- **Possible outcomes:** Peaceful transfer or instability.
- **History events:** ROYAL_DEATH, CORONATION, DISPUTE.

### F. Autonomous recovery (Milestone 9)

- **Initial conditions:** Town with stores.
- **Trigger:** Fire destroys homes and a warehouse part.
- **AI decisions:** Put out fire, rehouse, replan.
- **Resource changes:** Materials and coins spent; some stock lost.
- **Government response:** Governor orders rebuild and relief unprompted.
- **Citizen response:** Share homes, join building crews.
- **Player options:** None required; may raise budget.
- **Possible outcomes:** Restored in weeks, or slow decline if funds are gone.
- **History events:** FIRE, RELIEF, REBUILT.
