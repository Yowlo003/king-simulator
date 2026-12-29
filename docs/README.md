# Autonomous Kingdom Simulator: Documentation Index

A 2D browser game where the player rules a living kingdom. **The player governs. The AI operates.**

Status: implemented through Milestones 1 to 11 plus post-MVP feature updates. See [AS-BUILT.md](AS-BUILT.md) for current behavior.

## Sources

- `promptv1.md`: game design and technical plan
- `promptv2.md`: placeholder assets, asset registry and asset tracking

## Decisions that reconcile the two prompts

| Topic | Conflict | Decision |
|---|---|---|
| Roadmap | V1 has 11 milestones, V2 has 6 phases | Keep the 11 milestones. V2 asset checklists are folded into them. |
| Weather | V2 marks rain as MVP, V1's MVP has none | Simple weather and seasons come after the MVP. |
| Numbering | V1 ends at 37, V2 names 39 | The asset manifest is `38-asset-manifest.md`. |

## Documents

All planned documents are written.

| File | Depends on | Batch | Status |
|---|---|---|---|
| [00-project-overview.md](00-project-overview.md) | none | 1 | Ready |
| [01-game-design-document.md](01-game-design-document.md) | 00 | 1 | Ready |
| [27-technical-architecture.md](27-technical-architecture.md) | 01 | 1 | Ready |
| [33-mvp-scope.md](33-mvp-scope.md) | 01, 27 | 1 | Ready |
| [29-data-models-and-interfaces.md](29-data-models-and-interfaces.md) | 27 | 2 | Ready |
| [05-citizen-ai-architecture.md](05-citizen-ai-architecture.md) | 27, 29 | 2 | Ready |
| [06-needs-and-daily-routines.md](06-needs-and-daily-routines.md) | 05 | 2 | Ready |
| [24-pathfinding-and-navigation.md](24-pathfinding-and-navigation.md) | 27 | 2 | Ready |
| [04-world-generation.md](04-world-generation.md) | 27 | 2 | Ready |
| [07-professions-and-employment.md](07-professions-and-employment.md) | 05 | 3 | Ready |
| [08-education-and-skills.md](08-education-and-skills.md) | 07 | 3 | Ready |
| [09-autonomous-construction.md](09-autonomous-construction.md) | 05, 11 | 3 | Ready |
| [10-economy-and-trading.md](10-economy-and-trading.md) | 29 | 3 | Ready |
| [11-resources-and-production.md](11-resources-and-production.md) | 04 | 3 | Ready |
| [02-core-gameplay-loop.md](02-core-gameplay-loop.md) | 01 | 4 | Ready |
| [03-player-roles-and-game-modes.md](03-player-roles-and-game-modes.md) | 01 | 4 | Ready |
| [12-royal-decrees.md](12-royal-decrees.md) | 09, 13 | 4 | Ready |
| [13-government-and-royal-council.md](13-government-and-royal-council.md) | 05, 10 | 4 | Ready |
| [14-laws-and-taxation.md](14-laws-and-taxation.md) | 10, 13 | 4 | Ready |
| [15-politics-and-public-opinion.md](15-politics-and-public-opinion.md) | 13 | 4 | Ready |
| [16-social-classes-and-factions.md](16-social-classes-and-factions.md) | 15 | 5 | Ready |
| [17-crime-and-justice.md](17-crime-and-justice.md) | 13, 14 | 5 | Ready |
| [18-royal-family-and-succession.md](18-royal-family-and-succession.md) | 19 | 5 | Ready |
| [19-population-and-relationships.md](19-population-and-relationships.md) | 05 | 5 | Ready |
| [20-military-and-defense.md](20-military-and-defense.md) | 13 | 5 | Ready |
| [21-diplomacy-and-kingdoms.md](21-diplomacy-and-kingdoms.md) | 10, 20 | 5 | Ready |
| [22-civilization-progression.md](22-civilization-progression.md) | 09, 13 | 5 | Ready |
| [23-weather-and-disasters.md](23-weather-and-disasters.md) | 04, 11 | 5 | Ready |
| [25-ui-ux-and-visual-design.md](25-ui-ux-and-visual-design.md) | 01 | 6 | Ready |
| [26-history-and-emergent-stories.md](26-history-and-emergent-stories.md) | 29 | 6 | Ready |
| [28-project-folder-structure.md](28-project-folder-structure.md) | 27 | 6 | Ready |
| [30-save-and-load.md](30-save-and-load.md) | 29 | 6 | Ready |
| [31-performance-and-optimization.md](31-performance-and-optimization.md) | 27 | 6 | Ready |
| [32-testing-and-debugging.md](32-testing-and-debugging.md) | all systems | 6 | Ready |
| [34-development-roadmap.md](34-development-roadmap.md) | all systems | 7 | Ready |
| [35-implementation-checklist.md](35-implementation-checklist.md) | 34 | 7 | Ready |
| [36-risks-and-edge-cases.md](36-risks-and-edge-cases.md) | all systems | 7 | Ready |
| [37-future-features.md](37-future-features.md) | 33 | 7 | Ready |
| [38-asset-manifest.md](38-asset-manifest.md) | all systems | 7 | Ready |
| [39-next-features-plan.md](39-next-features-plan.md) | 34 | post-MVP | Updated |
| [AS-BUILT.md](AS-BUILT.md) | all systems | current | Updated |

The six example scenarios from V1 section 29 go into `26-history-and-emergent-stories.md`.

## Reading order

1. 00, 01, 33: what the game is and what ships first
2. 27, 29: how it is built
3. Batches 2 to 5: each system
4. 34, 35: build order

## Rules for every system document

Each covers: purpose, requirements, responsibilities, dependencies, data and fields, algorithms and decision rules, state transitions, example, pseudocode, interactions, failure and recovery, performance, tests, acceptance criteria, implementation order and asset requirements.
