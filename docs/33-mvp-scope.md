# 33. MVP Scope

## Goal

Prove that a small settlement runs itself and that royal decrees change its course.

The MVP covers Milestones 1 to 8.

## In scope

| Area | MVP version |
|---|---|
| World | One seeded 128 x 128 map: grass, forest, water, stone, fertile land |
| Population | 25 starting citizens (20 to 30 configurable), adults |
| Needs | Hunger, energy, happiness |
| Jobs | Farmer, fisherman, lumberjack, miner, builder, merchant, unemployed |
| Resources | Food, wood, stone, tools |
| Production | Gathering; wood and stone to tools at a workshop |
| Economy | Wallets, wages, market buying and selling, simple prices |
| Buildings | House, farm, fishing dock, lumber camp, mine, workshop, market, warehouse |
| Government | Monarch, treasurer and governor, one income tax |
| Decrees | Improve housing, increase food production |
| Opinion | Satisfaction per citizen, averaged by group |
| UI | Camera, pause and speeds, HUD, citizen and building inspection, decree and treasury panels, event log |
| Persistence | Manual save, autosave, load |
| Assets | Registry, fallbacks, placeholder shapes, initial manifest, silent audio |

## Out of scope

Multiple kingdoms, warfare, diplomacy, factions, succession disputes, dynasties, courts, investigations, crime, education, families and births, aging, weather and seasons, multiplayer, external AI.

Leave room for them: keep `age`, `relationships`, `loyalty` and `traits` in the data model, and keep events generic.

With no births or immigration, the MVP population can only fall. That is intended: it keeps balancing simple.

## Starting state

| Item | Amount |
|---|---|
| Citizens | 25 |
| Food in market and warehouse | 8 days' worth (600) |
| Houses | 4, sleeping 4 each |
| Workplaces | 1 farm, 1 dock, 1 lumber camp |
| Treasury | 1,000 coins |
| Citizen wallets | 20 coins each |
| Market wallet | 500 coins |
| Workplace wallets | 50 coins each |
| Warehouse materials | 40 wood, 30 stone |

With room for 16 of 25, the first housing problem appears naturally.

## Demonstration scenario

1. Citizens find jobs and gather food.
2. They earn wages, buy food, eat and sleep.
3. They gather wood and stone.
4. Homeless citizens and builders produce new homes.
5. Workshops make tools and goods are traded.
6. The player issues "Improve housing".
7. The governor checks the shortage and funds, then creates projects.
8. Builders deliver materials and construct. The player assigns no one.

## Work order

| Milestone | Delivers | Asset work |
|---|---|---|
| 1 Foundation | Project setup, map, camera, input, clock | Registry, fallbacks, terrain shapes |
| 2 Citizens | Needs, movement, pathfinding, utility AI | Citizen shapes, activity icons |
| 3 Resources and jobs | Nodes, gathering, employment, production | Resource icons, profession colors |
| 4 Construction | Planning, reservations, stages, housing | Building and construction-stage shapes |
| 5 Economy | Money, wages, market, treasury | Coin and trade icons |
| 6 Government | Officials, decrees, tax, budgets | Official and decree icons |
| 7 Player experience | Dashboard, inspection, notices, history | UI placeholders, event sounds as silent IDs |
| 8 Persistence | Save and load, long runs, profiling | Missing-asset report |

## Acceptance criteria

- [ ] Over 30 game days with no input, on 20 test seeds, nobody starves to death while food is obtainable.
- [ ] Unemployment stays below 30% after day 5.
- [ ] Homelessness falls when builders and materials are available.
- [ ] Each decree creates visible projects or gives a stated reason why not.
- [ ] Total coins never change except through logged minting.
- [ ] No goods or building sites are double-reserved.
- [ ] Save, load and run produces the same state hash as running without saving.
- [ ] 100 citizens hold 10x speed at 60 fps on the reference machine.
- [ ] The game is playable with no asset files present.
- [ ] Clicking any citizen shows a current goal and a true reason for it.

## Main risks

| Risk | Detection | Response |
|---|---|---|
| Early starvation spiral | Long-run tests | Food buffer, hunger overrides other goals, emergency foraging |
| Money pools with a few merchants | Wealth share report | Wages, taxes, public spending recirculate it |
| AI flip-flopping | Goal changes per day | Commitment bonus and cooldowns |
| Stuck agents | Task age limit | Cancel, release reservations, choose again |
| Scope growth | Review each milestone | Move extras to `37-future-features.md` |
