# 34. Development Roadmap

Build in order. Each milestone ends playable. Complexity is relative, not a time estimate.

## Milestone 1: Project foundation

- **Objectives:** A running shell with a map and clock
- **Dependencies:** None
- **Deliverables:** Map view, camera, clock
- **Implementation tasks:** TypeScript and Vite setup; worker bridge; world generation; camera and input; asset registry and fallbacks; folder lint
- **Testing steps:** Seed repeatability; missing-file load
- **Acceptance criteria:** Same seed gives same map; runs with no assets
- **Risks:** Over-building tooling
- **Complexity:** Medium
- **Assets:** Terrain, placeholder shapes, initial manifest

## Milestone 2: Autonomous citizens

- **Objectives:** Citizens live without input
- **Dependencies:** M1
- **Deliverables:** Moving citizens with needs
- **Implementation tasks:** Data models; needs; A* and regions; utility selector; task executor; EAT and SLEEP
- **Testing steps:** Needs rates; path tests; 40-day fed run
- **Acceptance criteria:** Citizens eat and sleep unaided
- **Risks:** AI loops
- **Complexity:** High
- **Assets:** Citizen shapes, walk and sleep states, need icons

## Milestone 3: Resources and jobs

- **Objectives:** Goods come from labor
- **Dependencies:** M2
- **Deliverables:** Gathering and employment
- **Implementation tasks:** Nodes; recipes; storage; job board; reservations
- **Testing steps:** Conservation and double-reservation tests
- **Acceptance criteria:** Food stays stable for 40 days
- **Risks:** Poor balance
- **Complexity:** Medium
- **Assets:** Resource icons, profession variants, trees

## Milestone 4: Construction and housing

- **Objectives:** The town builds its own homes
- **Dependencies:** M3
- **Deliverables:** Staged buildings
- **Implementation tasks:** Triggers; site scoring; projects; supply and build; home assignment
- **Testing steps:** Overlap, missing material, cancel
- **Acceptance criteria:** Homelessness falls
- **Risks:** Blocked paths
- **Complexity:** High
- **Assets:** Buildings and construction stages

## Milestone 5: Economy

- **Objectives:** Money circulates
- **Dependencies:** M4
- **Deliverables:** Wallets, market, prices
- **Implementation tasks:** Ledger; wages; buying; price update; relief; treasury
- **Testing steps:** Coin conservation; 60-day run
- **Acceptance criteria:** No negative wallets
- **Risks:** Money pooling
- **Complexity:** High
- **Assets:** Coin and trade icons

## Milestone 6: King and government

- **Objectives:** Rule through decrees
- **Dependencies:** M5
- **Deliverables:** Officials, decrees, tax
- **Implementation tasks:** Offices; reports; escrow; two decrees; income tax; satisfaction
- **Testing steps:** Budget limits; decree state tests
- **Acceptance criteria:** Decrees create work or give reasons
- **Risks:** Opaque failures
- **Complexity:** High
- **Assets:** Officials, decree and office icons

## Milestone 7: Player experience

- **Objectives:** Understand the kingdom
- **Dependencies:** M6
- **Deliverables:** Dashboard and inspector
- **Implementation tasks:** Panels; alerts; history; time controls; explanations
- **Testing steps:** Browser tests at 1280 x 720
- **Acceptance criteria:** A player can trace a shortage
- **Risks:** UI sprawl
- **Complexity:** Medium
- **Assets:** UI icons, alert sounds, audio manager

## Milestone 8: Persistence and optimization

- **Objectives:** The MVP is solid
- **Dependencies:** M7
- **Deliverables:** Saves and benchmarks
- **Implementation tasks:** Save, load, migrations; long runs; profiling; browser checks
- **Testing steps:** State hash after load; 20 seeds
- **Acceptance criteria:** All criteria in document 33
- **Risks:** Hidden nondeterminism
- **Complexity:** Medium
- **Assets:** Missing-asset report

## Milestone 9: Society and politics

- **Objectives:** A society with interests
- **Dependencies:** M8
- **Deliverables:** Education, families, crime, factions, weather
- **Implementation tasks:** Skills and schools; households; classes; justice; opinion; seasons
- **Testing steps:** 50-year runs
- **Acceptance criteria:** Unrest has traceable causes
- **Risks:** Too many systems at once
- **Complexity:** Very high
- **Assets:** Children, teachers, guards, weather, ambience

## Milestone 10: Dynasty and expansion

- **Objectives:** Play across generations
- **Dependencies:** M9
- **Deliverables:** Succession and settlements
- **Implementation tasks:** Births and aging; royal family; governors; territory
- **Testing steps:** Succession cases; population stability
- **Acceptance criteria:** Reign passes to an heir
- **Risks:** Population runaway
- **Complexity:** High
- **Assets:** Royals, borders, advanced buildings

## Milestone 11: Military and diplomacy

- **Objectives:** A wider world
- **Dependencies:** M10
- **Deliverables:** Armies and other kingdoms
- **Implementation tasks:** Guards to armies; foreign summaries; treaties; war; full progression
- **Testing steps:** Ledger with trade; battle repeatability
- **Acceptance criteria:** War and trade stay conserved
- **Risks:** Scope growth
- **Complexity:** Very high
- **Assets:** Soldiers, flags, war audio

## Later, optional

Developer Asset Viewer (M7 or later): browse and search by ID or filename, preview images, sheets and audio, show paths, status, metadata, missing, placeholder and unused assets, and test replacements. Hidden from players.
