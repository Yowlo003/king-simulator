# 00. Project Overview

## Summary

A 2D, real-time, autonomous kingdom simulator for the browser. The player is the monarch. Citizens, officials, merchants, builders and soldiers run their own lives. The player shapes the kingdom through decrees, laws, taxes, budgets, appointments and diplomacy.

It combines colony simulation, civilization building, political and dynasty simulation, economics and emergent storytelling.

## Non-negotiable principles

1. No direct unit control. The player never assigns a worker a task or places each building.
2. The kingdom survives and develops with zero player input.
3. Nothing is created from nothing. Money, goods and labor are accounted for.
4. Agents act only on information they could have.
5. Every decision can be explained from real simulation data.
6. Simulation is independent of rendering, audio and frame rate.
7. Offline, single player, with no accounts, backend, paid API or required LLM.
8. Fully playable with placeholder assets.

## Audience and platform

- Players who enjoy colony sims, management games and watching systems interact.
- Desktop browsers first (current Chrome, Edge, Firefox, Safari), mouse and keyboard.
- Touch and mobile layouts are a later feature.

## Assumptions

All numbers are starting values, kept in configuration and tuned through testing.

| Area | Assumption |
|---|---|
| Tick | 1 tick = 1 game minute. At 1x, 10 ticks run per real second. |
| Day | 1,440 ticks, about 2.4 real minutes at 1x |
| Year | 4 seasons of 10 days, 40 days, about 96 minutes at 1x |
| Aging | A citizen ages 1 year per game year |
| Speeds | Pause, 1x, 3x, 10x |
| Map | Square tile grid, 128 x 128 in the MVP, 32 px tiles |
| View | Top-down, pixel-art style |
| Money | Whole coins only |
| Goods | Whole units only |
| Language | English; UI text kept in string tables for later translation |

A 30-year reign takes about 48 hours at 1x, or about 5 hours at 10x. Year length is configurable if dynasty play feels too slow.

## Glossary

Use these terms in all documents and code.

| Term | Meaning |
|---|---|
| Citizen | Any simulated person, including officials and royals |
| Household | Citizens sharing a home and food |
| Workplace | A building or site that offers jobs |
| Business | A workplace with a private owner and its own wallet |
| Settlement | A group of buildings with local administration |
| Official | A citizen holding a government position |
| Decree | A royal objective with budget, scope and responsible official |
| Project | A concrete piece of work, such as one house |
| Task | One executable step assigned to one citizen |
| Reservation | A temporary claim on goods, a site or a job slot |
| Treasury | Government money, separate from all personal wallets |
| Event | A recorded fact that something happened |
| Report | Information passed from one agent to another |

## Success criteria for the whole project

- A kingdom runs for many game years unattended without deadlock or unexplained collapse.
- Two different seeds produce noticeably different histories.
- A player can trace why a shortage, project delay or protest happened.
