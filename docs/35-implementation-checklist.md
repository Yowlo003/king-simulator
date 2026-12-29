# 35. Implementation Checklist

Start only when implementation is requested.

## Milestone 1: Project foundation

- [ ] TypeScript and Vite setup
- [ ] Worker bridge
- [ ] World generation
- [ ] Camera and input
- [ ] Asset registry and fallbacks
- [ ] Folder lint
- [ ] Assets: Terrain, placeholder shapes, initial manifest
- [ ] Update `38-asset-manifest.md`
- [ ] Tests: Seed repeatability; missing-file load
- [ ] Accept: Same seed gives same map; runs with no assets

## Milestone 2: Autonomous citizens

- [ ] Data models
- [ ] Needs
- [ ] A* and regions
- [ ] Utility selector
- [ ] Task executor
- [ ] EAT and SLEEP
- [ ] Assets: Citizen shapes, walk and sleep states, need icons
- [ ] Update `38-asset-manifest.md`
- [ ] Tests: Needs rates; path tests; 40-day fed run
- [ ] Accept: Citizens eat and sleep unaided

## Milestone 3: Resources and jobs

- [ ] Nodes
- [ ] Recipes
- [ ] Storage
- [ ] Job board
- [ ] Reservations
- [ ] Assets: Resource icons, profession variants, trees
- [ ] Update `38-asset-manifest.md`
- [ ] Tests: Conservation and double-reservation tests
- [ ] Accept: Food stays stable for 40 days

## Milestone 4: Construction and housing

- [ ] Triggers
- [ ] Site scoring
- [ ] Projects
- [ ] Supply and build
- [ ] Home assignment
- [ ] Assets: Buildings and construction stages
- [ ] Update `38-asset-manifest.md`
- [ ] Tests: Overlap, missing material, cancel
- [ ] Accept: Homelessness falls

## Milestone 5: Economy

- [ ] Ledger
- [ ] Wages
- [ ] Buying
- [ ] Price update
- [ ] Relief
- [ ] Treasury
- [ ] Assets: Coin and trade icons
- [ ] Update `38-asset-manifest.md`
- [ ] Tests: Coin conservation; 60-day run
- [ ] Accept: No negative wallets

## Milestone 6: King and government

- [ ] Offices
- [ ] Reports
- [ ] Escrow
- [ ] Two decrees
- [ ] Income tax
- [ ] Satisfaction
- [ ] Assets: Officials, decree and office icons
- [ ] Update `38-asset-manifest.md`
- [ ] Tests: Budget limits; decree state tests
- [ ] Accept: Decrees create work or give reasons

## Milestone 7: Player experience

- [ ] Panels
- [ ] Alerts
- [ ] History
- [ ] Time controls
- [ ] Explanations
- [ ] Assets: UI icons, alert sounds, audio manager
- [ ] Update `38-asset-manifest.md`
- [ ] Tests: Browser tests at 1280 x 720
- [ ] Accept: A player can trace a shortage

## Milestone 8: Persistence and optimization

- [ ] Save, load, migrations
- [ ] Long runs
- [ ] Profiling
- [ ] Browser checks
- [ ] Assets: Missing-asset report
- [ ] Update `38-asset-manifest.md`
- [ ] Tests: State hash after load; 20 seeds
- [ ] Accept: All criteria in document 33

## Milestone 9: Society and politics

- [ ] Skills and schools
- [ ] Households
- [ ] Classes
- [ ] Justice
- [ ] Opinion
- [ ] Seasons
- [ ] Assets: Children, teachers, guards, weather, ambience
- [ ] Update `38-asset-manifest.md`
- [ ] Tests: 50-year runs
- [ ] Accept: Unrest has traceable causes

## Milestone 10: Dynasty and expansion

- [ ] Births and aging
- [ ] Royal family
- [ ] Governors
- [ ] Territory
- [ ] Assets: Royals, borders, advanced buildings
- [ ] Update `38-asset-manifest.md`
- [ ] Tests: Succession cases; population stability
- [ ] Accept: Reign passes to an heir

## Milestone 11: Military and diplomacy

- [ ] Guards to armies
- [ ] Foreign summaries
- [ ] Treaties
- [ ] War
- [ ] Full progression
- [ ] Assets: Soldiers, flags, war audio
- [ ] Update `38-asset-manifest.md`
- [ ] Tests: Ledger with trade; battle repeatability
- [ ] Accept: War and trade stay conserved

