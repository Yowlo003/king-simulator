# 25. UI, UX and Visual Design

**MVP from Milestone 1; polished in Milestone 7.**

## Purpose and requirements

A readable top-down kingdom where the player can understand what is happening and why.

## Responsibilities and dependencies

Screen layout, camera, panels, inspection, visual style. Depends on document 01.

## Data

`UiState { selectedId, openPanel, camera: {x, y, zoom}, filters }`. UI state is never part of the simulation.

## Rules and decisions

- Layout: top bar (date, speed, treasury, food, population), map in the middle, right-side panel, event log at the bottom.
- Camera: drag or WASD to pan, wheel to zoom (0.5x to 3x). Space pauses; 1, 2, 3 set speed.
- Citizen panel: portrait, name, age, profession, workplace, home, needs, wealth, current activity, goal and reason, approval, recent events. Skills, education and relationships appear when those systems exist.
- Explanations come from reason codes and string templates, with no LLM.
- Never signal by color alone; text scales; all controls work from the keyboard.
- Style: pixel art, 32 px tiles, warm muted terrain, strong silhouettes.

## State transitions

Nothing selected, entity selected, panel open. Esc steps back.

## Pseudocode

```ts
const explain = (r: Reason) => format(strings[r.code] ?? r.code, r.values);
```

## Example and interactions

Clicking a farmer shows: "Working: my household needs money for food."

## Failure and recovery

A selected entity that dies shows a final record. Missing art uses labeled shapes.

## Performance

Panels refresh at most 4 times a second; only visible chunks are drawn.

## Tests and acceptance

- [ ] Every alert leads to the affected place in one click.
- [ ] Usable at 1280 x 720.

## Implementation order and assets

Camera and top bar, inspector, government panels, history. Assets: `ui.panel.*`, `ui.icon.*`, `portrait.default`.
