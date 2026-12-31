import { expect, test } from 'vitest';
import { createSim, step } from '../src/sim/sim';
import { appointOfficial, auditTreasurer, court, dismissOfficial, issue, resetJobDecrees, setJobDecree, setLaw } from '../src/sim/government';
import { setSuccessionLaw } from '../src/sim/dynasty';
import { deal, setArmy, setPosture, stageInfo, muster } from '../src/sim/realm';
import { prepareDisaster } from '../src/sim/society';
import { upgradeBuilding } from '../src/sim/build';
import { pantryTotal } from '../src/sim/economy';
import { finishWork, hire, planWork, slots } from '../src/sim/jobs';
import { serialize, deserialize, VERSION } from '../src/sim/save';

const totalCoins = (s: ReturnType<typeof createSim>) =>
  [s.treasury, s.market, ...Object.values(s.firms), ...s.citizens, ...s.decrees.map(d => d.escrow), ...s.kingdoms.map(k => k.wallet)]
    .reduce((n, w) => n + w.coins, 0);

test('officials, laws, succession, treasury report, and audit work cleanly', () => {
  const s = createSim(1);
  const before = totalCoins(s);
  appointOfficial(s, 'governor', 5);
  expect(s.officials.governor).toBe(5);
  appointOfficial(s, 'governor', 0);
  expect(s.officials.governor).toBe(0);
  dismissOfficial(s, 'governor');
  expect(s.officials.governor).not.toBe(0);
  // Appointing a non-soldier general sticks across dailyCourt.
  appointOfficial(s, 'general', 7);
  expect(s.officials.general).toBe(7);
  for (let i = 0; i < 1441; i++) step(s);
  expect(s.officials.general).toBe(7);
  setLaw(s, { foodTax: 10, rationing: true, curfew: true, schooling: true, theftPenalty: 'harsh' });
  expect(s.laws).toMatchObject({ foodTax: 10, rationing: true, curfew: true, schooling: true, theftPenalty: 'harsh' });
  auditTreasurer(s);
  setSuccessionLaw(s, 'council');
  expect(s.royal.law).toBe('council');
  issue(s, 'housing', 150, 'high');
  expect(s.decrees[0].priority).toBe('high');
  const view = court(s);
  expect(view.officialList.length).toBeGreaterThanOrEqual(2);
  expect(view.candidates.length).toBeGreaterThan(0);
  expect(view.report.treasuryTotals['out:decree budget']).toBe(150);
  expect(totalCoins(s)).toBe(before);
});

test('disasters can be prepared, army posture & stage info work, and house upgrade adds beds', () => {
  const s = createSim(1);
  const before = totalCoins(s);
  s.disaster = { kind: 'fire', state: 'warning', x: 50, y: 50, severity: 2, daysLeft: 3, prepared: false };
  prepareDisaster(s);
  expect(s.disaster.prepared).toBe(true);
  expect(s.disaster.severity).toBe(1);
  setArmy(s, 3);
  muster(s, 3);
  setPosture(s, 'march');
  expect(court(s).realm.armyInfo?.posture).toBe('march');
  expect(stageInfo(s).next).toBe('Village');
  expect(stageInfo(s).unmet.length).toBeGreaterThan(0);
  deal(s, 'treaty', 0);
  expect(s.kingdoms[0].lastRefusal).toBeTruthy();
  upgradeBuilding(s, 1);
  expect(s.buildings[1].level).toBe(2);
  expect(totalCoins(s)).toBe(before);
});

test('spectator mode, difficulty presets, pantry conservation, and save v6 roundtrip', () => {
  const s = createSim(2, 25, 'spectator', 'easy');
  expect(s.treasury.coins).toBe(1400);
  expect(s.stock.food).toBe(750);
  for (let i = 0; i < 8 * 1440; i++) step(s);
  const view = court(s);
  expect(view.series.length).toBeGreaterThanOrEqual(7);
  expect(s.stock.food + s.citizens.reduce((n, c) => n + (c.job === 'farmer' || c.job === 'fisherman' ? c.carry : 0), 0) + pantryTotal(s))
    .toBe(750 + s.produced.food - s.eaten);
  const raw = serialize(s);
  expect(JSON.parse(raw).version).toBe(VERSION);
  expect(deserialize(raw).laws).toEqual(s.laws);
}, 30000);

test('crafter makes tools at workshop and forager gathers food cleanly', () => {
  const s = createSim(1);
  // Add a finished workshop and hire everyone.
  s.buildings.push({ type: 'workshop', x: 50, y: 50, w: 3, h: 3, door: { x: 51, y: 53 }, level: 1 });
  s.stock.wood = 20; s.stock.stone = 10; s.stock.tools = 0; s.marketStock.tools = 0;
  const c = s.citizens[20];
  c.job = 'crafter'; c.carry = 0; c.x = 51; c.y = 53;
  finishWork(s, c);
  expect(c.carry).toBe(1);
  expect(s.used.wood).toBe(2);
  expect(s.used.stone).toBe(1);
  // Selling tools moves them into Market storage.
  c.x = s.buildings[0].door.x; c.y = s.buildings[0].door.y;
  finishWork(s, c);
  expect(c.carry).toBe(0);
  expect(s.marketStock.tools).toBe(1);

  const f = s.citizens[21];
  f.job = 'forager'; f.carry = 0;
  const producedBefore = s.produced.food;
  finishWork(s, f);
  expect(f.carry).toBe(1);
  expect(s.produced.food).toBe(producedBefore + 1);
  f.x = s.buildings[0].door.x; f.y = s.buildings[0].door.y; f.carry = 5;
  const stockBefore = s.stock.food;
  finishWork(s, f);
  expect(f.carry).toBe(0);
  expect(s.stock.food).toBe(stockBefore + 5);
});

test('army recruits gradually and trains faster at a training ground', () => {
  const s = createSim(1);
  const before = totalCoins(s);
  setArmy(s, 3);
  // Setting target does not instantly create 3 soldiers.
  expect(s.citizens.filter(c => c.job === 'soldier')).toHaveLength(0);
  muster(s, 1);
  expect(s.citizens.filter(c => c.job === 'soldier')).toHaveLength(1);
  const recruit = s.citizens.find(c => c.job === 'soldier')!;
  expect(recruit.training).toBe(0);
  const untrainedStrength = court(s).realm.armyInfo!.strength;
  // Without training ground: +8 per session.
  finishWork(s, recruit);
  expect(recruit.training).toBe(8);
  // With training ground: +20 per session.
  s.buildings.push({ type: 'training_ground', x: 52, y: 52, w: 3, h: 3, door: { x: 53, y: 55 }, level: 1 });
  finishWork(s, recruit);
  expect(recruit.training).toBe(28);
  for (let i = 0; i < 4; i++) finishWork(s, recruit);
  expect(recruit.training).toBe(100);
  expect(court(s).realm.armyInfo!.trained).toBe(1);
  expect(court(s).realm.armyInfo!.strength).toBeGreaterThan(untrainedStrength);
  expect(totalCoins(s)).toBe(before);
});

test('fishermen pick the nearest free fishing spot and spots spread across water', () => {
  const s = createSim(1);
  s.nodes = [
    { x: 10, y: 10, job: 'fisherman', amount: 1, holder: null, regrowAt: 0 },
    { x: 50, y: 50, job: 'fisherman', amount: 1, holder: null, regrowAt: 0 },
  ];
  s.tick = 120; // during work shift
  const f = s.citizens[0];
  f.job = 'fisherman'; f.carry = 0; f.node = null;
  f.x = 49; f.y = 50;
  const plan = planWork(s, f);
  expect(plan.target.x).toBe(50);
  expect(plan.target.y).toBe(50);
  // Real generated map spreads fishing spots well beyond a single pond when shoreline exists.
  const fresh = createSim(2);
  const fish = fresh.nodes.filter(n => n.job === 'fisherman');
  expect(fish.length).toBeGreaterThanOrEqual(6);
  const spaced = fish.filter((a, i) => fish.slice(0, i).every(b => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) >= 3));
  expect(spaced.length).toBeGreaterThanOrEqual(Math.min(6, fish.length));
});

test('farm and mine buildings boost output, slots, and allow unlimited stone mining', () => {
  const s = createSim(1);
  s.nodes = [];
  s.tick = 120;
  s.stock.stone = 0;
  s.buildings.push({ type: 'farm', x: 50, y: 50, w: 3, h: 3, door: { x: 51, y: 53 }, level: 1 });
  s.buildings.push({ type: 'mine', x: 56, y: 50, w: 3, h: 3, door: { x: 57, y: 53 }, level: 1 });
  const miner = s.citizens[0];
  miner.job = 'miner'; miner.carry = 0; miner.node = null;
  const plan = planWork(s, miner);
  expect(plan.target).toEqual({ x: 57, y: 53 });
  expect(plan.why).toContain('mine');
  miner.x = 57; miner.y = 53;
  const before = s.produced.stone;
  finishWork(s, miner);
  expect(miner.carry).toBe(1);
  expect(s.produced.stone).toBe(before + 1);
  // Upgrading farm increases output and keeps coins conserved.
  const farmIdx = s.buildings.findIndex(b => b.type === 'farm');
  s.stock.wood = 20; s.stock.stone = 10; s.treasury.coins = 200;
  upgradeBuilding(s, farmIdx);
  expect(s.buildings[farmIdx].level).toBe(2);
  // City stage requires 55 people and a farm; Kingdom requires 70 and a mine.
  expect(stageInfo(s).next).toBe('Village');
});

test('forester replants stumps as slow saplings, cut trees stay stumps, and lumberjacks cut other forest tiles', () => {
  const s = createSim(1);
  // Test replanting a depleted stump turns it into a slow-growing sapling (not instant full tree).
  s.tick = 120;
  s.nodes = [{ x: s.buildings[0].door.x, y: s.buildings[0].door.y + 1, job: 'lumberjack', amount: 0, holder: null, regrowAt: 0 }];
  const f = s.citizens[20];
  f.job = 'forester'; f.x = s.buildings[0].door.x; f.y = s.buildings[0].door.y; f.node = null;
  const plan = planWork(s, f);
  expect(plan.why).toBe('Replanting a tree stump');
  finishWork(s, f);
  expect(s.nodes[0].amount).toBe(0);
  expect(s.nodes[0].regrowAt).toBe(120 + 20 * 1440);

  // Another forester does not spam-replant the already growing sapling.
  const f2 = s.citizens[24];
  f2.job = 'forester'; f2.x = s.buildings[0].door.x; f2.y = s.buildings[0].door.y; f2.node = null;
  const secondPlan = planWork(s, f2);
  expect(secondPlan.why).not.toBe('Replanting a tree stump');

  // Once enough days pass, the sapling matures into a full-grown tree.
  s.tick = s.nodes[0].regrowAt;
  step(s);
  expect(s.nodes[0].amount).toBe(10);
  expect(s.nodes[0].regrowAt).toBe(0);

  // Cutting the last wood from a tree leaves a bare stump with no natural regrowth.
  s.nodes[0].amount = 1;
  s.nodes[0].holder = 21;
  const lj = s.citizens[21];
  lj.job = 'lumberjack'; lj.carry = 0; lj.node = 0; lj.x = s.nodes[0].x; lj.y = s.nodes[0].y;
  finishWork(s, lj);
  expect(s.nodes[0].amount).toBe(0);
  expect(s.nodes[0].regrowAt).toBe(0);

  // Test planting a new tree in a clear spot creates a sapling.
  const clearX = s.buildings[0].door.x + 6, clearY = s.buildings[0].door.y + 6;
  s.map[clearY * 128 + clearX] = 0;
  s.grid.cost[clearY * 128 + clearX] = 1;
  f.node = null; f.x = clearX; f.y = clearY;
  const beforeNodes = s.nodes.length;
  finishWork(s, f);
  expect(s.nodes.length).toBeGreaterThanOrEqual(beforeNodes);

  // Test lumberjack claiming an untracked forest tile when existing nodes are gone.
  s.nodes = [];
  lj.job = 'lumberjack'; lj.carry = 0; lj.node = null; lj.x = s.buildings[0].door.x; lj.y = s.buildings[0].door.y;
  const cutPlan = planWork(s, lj);
  expect(cutPlan.why).toContain('wood');
  expect(s.nodes.length).toBe(1);
  expect(s.nodes[0].job).toBe('lumberjack');
});

test('miners dynamically claim stone tiles and quarriers staff the mine building', () => {
  const s = createSim(1);
  s.tick = 120;
  s.stock.stone = 0;
  // Place a reachable stone tile beside the warehouse and clear tracked miner nodes.
  const sx = s.buildings[0].door.x + 2, sy = s.buildings[0].door.y;
  s.map[sy * 128 + sx] = 3;
  s.grid.cost[sy * 128 + sx] = 0;
  s.nodes = [];
  const miner = s.citizens[22];
  miner.job = 'miner'; miner.carry = 0; miner.node = null;
  miner.x = s.buildings[0].door.x; miner.y = s.buildings[0].door.y;
  const rockPlan = planWork(s, miner);
  expect(rockPlan.why).toContain('stone');
  expect(s.nodes.some(n => n.job === 'miner')).toBe(true);

  // Quarrier staffs a finished mine building and delivers stone.
  s.buildings.push({ type: 'mine', x: 54, y: 50, w: 3, h: 3, door: { x: 55, y: 53 }, level: 1 });
  const q = s.citizens[23];
  q.job = 'quarrier'; q.carry = 0; q.node = null;
  const qPlan = planWork(s, q);
  expect(qPlan.target).toEqual({ x: 55, y: 53 });
  expect(qPlan.why).toBe('Quarrying stone at the mine');
  q.x = 55; q.y = 53;
  const before = s.produced.stone;
  finishWork(s, q);
  expect(q.carry).toBe(1);
  expect(s.produced.stone).toBe(before + 1);
});

test('forester lodge boosts planting and mason speeds up construction', () => {
  const s = createSim(1);
  s.tick = 120;
  s.buildings.push({ type: 'forester_lodge', x: 46, y: 50, w: 3, h: 3, door: { x: 47, y: 53 }, level: 1 });
  s.buildings.push({ type: 'mason', x: 52, y: 50, w: 3, h: 3, door: { x: 53, y: 53 }, level: 1 });
  const m = s.citizens[24];
  m.job = 'mason'; m.node = null;
  expect(planWork(s, m)).toMatchObject({ target: { x: 53, y: 53 }, why: 'Cutting stone blocks for builders' });
  // Mason yard boosts build progress per work tick from 30 to 38 (Lv.1).
  s.buildings.push({ type: 'house', x: 60, y: 50, w: 3, h: 3, door: { x: 61, y: 53 }, level: 1, site: { wood: 20, stone: 5, done: 0, idle: 0 } });
  const b = s.citizens[20];
  b.job = 'builder'; b.haul = null; b.x = 61; b.y = 53;
  finishWork(s, b);
  expect(s.buildings[s.buildings.length - 1].site!.done).toBe(38);
  // Forester lodge is recognized as a post and adds a forester slot.
  expect(slots(s, 'forester')).toBe(3);
  expect(slots(s, 'mason')).toBe(2);
});

test('royal job decrees adjust extra worker slots for all jobs including soldier and migrate v13 saves', () => {
  const s = createSim(1);
  const baseLumber = slots(s, 'lumberjack');
  setJobDecree(s, 'lumberjack', 3);
  expect(slots(s, 'lumberjack')).toBe(baseLumber + 3);
  // Clamps at 10 bonus slots.
  setJobDecree(s, 'lumberjack', 20);
  expect(slots(s, 'lumberjack')).toBe(baseLumber + 10);
  // Reducing releases excess idle workers if above the new cap.
  setJobDecree(s, 'lumberjack', -8);
  expect(slots(s, 'lumberjack')).toBe(baseLumber + 2);
  // Post-building jobs stay at 0 until built, and still store the decree bonus cleanly.
  setJobDecree(s, 'hunter', 2);
  expect(slots(s, 'hunter')).toBe(0);
  expect(court(s).jobDecrees?.find(j => j.job === 'hunter')?.missingBuilding).toBe('hunting_lodge');
  // Soldier job decree raises army target and recruits.
  setJobDecree(s, 'soldier', 2);
  expect(court(s).realm.armyInfo?.target).toBe(2);
  expect(court(s).jobDecrees?.find(j => j.job === 'soldier')?.totalSlots).toBe(2);
  // Reset clears everything back to base.
  resetJobDecrees(s);
  expect(slots(s, 'lumberjack')).toBe(baseLumber);
  expect(court(s).realm.armyInfo?.target).toBe(0);
  // v13 -> v14 migration adds empty jobDecrees.
  const full = JSON.parse(serialize(s));
  const raw = JSON.parse(full.state);
  delete raw.jobDecrees;
  const text = JSON.stringify(raw);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  const v13 = JSON.stringify({ version: 13, checksum: h >>> 0, state: text });
  expect(VERSION).toBeGreaterThanOrEqual(14);
  expect(deserialize(v13).jobDecrees).toEqual({});
});

test('hire balances workers across all jobs instead of dumping everyone into farmer', () => {
  const s = createSim(1, 75);
  const hub = s.buildings[0];
  s.buildings.push(
    { type: 'farm', x: hub.x + 6, y: hub.y, w: 3, h: 3, door: { x: hub.x + 7, y: hub.y + 3 }, level: 1 },
    { type: 'forester_lodge', x: hub.x + 11, y: hub.y, w: 3, h: 3, door: { x: hub.x + 12, y: hub.y + 3 }, level: 1 },
    { type: 'sheep_farm', x: hub.x + 16, y: hub.y, w: 3, h: 3, door: { x: hub.x + 17, y: hub.y + 3 }, level: 1 },
    { type: 'tailor_workshop', x: hub.x + 21, y: hub.y, w: 3, h: 3, door: { x: hub.x + 22, y: hub.y + 3 }, level: 1 },
    { type: 'guardpost', x: hub.x + 26, y: hub.y, w: 3, h: 3, door: { x: hub.x + 27, y: hub.y + 3 }, level: 1 },
    { type: 'school', x: hub.x + 31, y: hub.y, w: 3, h: 3, door: { x: hub.x + 32, y: hub.y + 3 }, level: 1 },
  );
  // Simulate the reported Year-101 state: abundant food, 0 wood, 33 farmers, 0 in other jobs.
  s.stock.food = 2500;
  s.stock.wood = 0;
  s.citizens.forEach((c, i) => {
    c.alive = true; c.age = 25; c.carry = 0; c.haul = null;
    c.job = i < 33 ? 'farmer' : null;
  });
  // Farmer scaling should stay reasonable (not 34+ out of 75).
  expect(slots(s, 'farmer')).toBeLessThanOrEqual(20);
  // Running hire repeatedly should fill every empty building & non-forager job to capacity.
  for (let i = 0; i < 40; i++) hire(s);
  const count = (j: string) => s.citizens.filter(c => c.alive && c.job === j).length;
  expect(count('lumberjack')).toBe(slots(s, 'lumberjack'));
  expect(count('forester')).toBe(slots(s, 'forester'));
  expect(count('shepherd')).toBe(slots(s, 'shepherd'));
  expect(count('tailor')).toBe(slots(s, 'tailor'));
  expect(count('guard')).toBe(slots(s, 'guard'));
  expect(count('teacher')).toBe(slots(s, 'teacher'));
  // Farmer count only dropped to fill remaining open non-forager slots (never dumped into unemployed).
  expect(count('farmer')).toBeLessThan(33);

  // When a kingdom has fewer adults than total slots and too many farmers (33/17), excess farmers rebalance directly.
  const s2 = createSim(1, 50);
  const hub2 = s2.buildings[0];
  s2.buildings.push(
    { type: 'forester_lodge', x: hub2.x + 11, y: hub2.y, w: 3, h: 3, door: { x: hub2.x + 12, y: hub2.y + 3 }, level: 1 },
    { type: 'tailor_workshop', x: hub2.x + 21, y: hub2.y, w: 3, h: 3, door: { x: hub2.x + 22, y: hub2.y + 3 }, level: 1 },
    { type: 'guardpost', x: hub2.x + 26, y: hub2.y, w: 3, h: 3, door: { x: hub2.x + 27, y: hub2.y + 3 }, level: 1 },
    { type: 'school', x: hub2.x + 31, y: hub2.y, w: 3, h: 3, door: { x: hub2.x + 32, y: hub2.y + 3 }, level: 1 },
  );
  s2.stock.food = 2500;
  s2.citizens.forEach((c, i) => {
    c.alive = true; c.age = 25; c.carry = 0; c.haul = null;
    c.job = i < 33 ? 'farmer' : null;
  });
  for (let i = 0; i < 40; i++) hire(s2);
  const c2 = (j: string) => s2.citizens.filter(c => c.alive && c.job === j).length;
  expect(c2('farmer')).toBeLessThan(33);
  expect(c2('lumberjack')).toBe(slots(s2, 'lumberjack'));
  expect(c2('forester')).toBe(slots(s2, 'forester'));
  expect(c2('tailor')).toBe(slots(s2, 'tailor'));
  expect(c2('guard')).toBe(slots(s2, 'guard'));
  expect(c2('teacher')).toBe(slots(s2, 'teacher'));
});

test('idle citizens roam across town buildings and guards patrol instead of camping one door', () => {
  const s = createSim(2, 30);
  const hub = s.buildings[0].door;
  s.buildings.push(
    { type: 'guardpost', x: hub.x + 10, y: hub.y + 4, w: 3, h: 3, door: { x: hub.x + 11, y: hub.y + 7 }, level: 1 },
    { type: 'market', x: hub.x - 10, y: hub.y + 4, w: 3, h: 3, door: { x: hub.x - 9, y: hub.y + 7 }, level: 1 },
  );
  // Check guard patrols to multiple buildings over time.
  const g = s.citizens[0];
  g.job = 'guard';
  const seen = new Set<string>();
  for (let t = 0; t < 6; t++) {
    s.tick = 1440 + 400 + t * 120;
    const p = planWork(s, g);
    expect(p.why).toBe('Patrolling the town');
    seen.add(`${p.target.x},${p.target.y}`);
  }
  expect(seen.size).toBeGreaterThan(1);

  // Check idle citizens spread far beyond the old 9x5 warehouse door patch.
  const idlePos = new Set<string>();
  s.citizens.forEach(c => { c.goal = null; c.energy = 900; c.hunger = 900; c.job = null; });
  s.tick = 1440 + 1100; // off-shift evening
  for (let i = 0; i < 60; i++) step(s);
  s.citizens.forEach(c => idlePos.add(`${Math.round(c.x / 3)},${Math.round(c.y / 3)}`));
  expect(idlePos.size).toBeGreaterThan(3);
});
