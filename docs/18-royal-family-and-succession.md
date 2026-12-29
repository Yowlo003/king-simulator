# 18. Royal Family and Succession

**After the MVP (Milestone 10).**

## Purpose and requirements

The crown passes between generations, sometimes with dispute.

## Responsibilities and dependencies

Heirs, succession law, legitimacy. Depends on document 19.

## Data

`Dynasty { monarchId, heirId, law: 'eldest'|'appointed'|'council', legitimacy, history }`

## Rules and decisions

- Eldest: oldest eligible child. Appointed: monarch chooses. Council: officials vote.
- Adults only rule; a child heir gets a regent.
- Legitimacy drops if the law is bypassed.
- The player continues as the successor.

## State transitions

Reigning, vacant, succeeding, crowned or disputed, or ended.

## Pseudocode

```ts
function succeed(d: Dynasty, w: World) {
  const heir = pickHeir(d, w) ?? councilChoice(w);
  if (!heir) return endRun(w);
  crown(heir, needsRegent(heir));
}
```

## Example and interactions

Appointing a capable younger child upsets nobles who back the eldest. Interacts with factions (16).

## Failure and recovery

A dead heir is replaced automatically by the next in line.

## Performance

Event-driven.

## Tests and acceptance

- [ ] There is never more than one monarch.
- [ ] Every succession is recorded with its reason.

## Implementation order and assets

Needs births and aging first. Assets: `character.{monarch,heir}`, `ui.crown`.
