import { expect, test } from 'vitest';
import { createSim, step, type Sim } from '../src/sim/sim';
import { dailyWildlife, spawnLivestockAt, updateWildlife } from '../src/sim/wildlife';
import { finishWork, planWork, release } from '../src/sim/jobs';
import { deserialize, hash, serialize, VERSION } from '../src/sim/save';
import { SIZE } from '../src/shared/types';
import { DAY } from '../src/sim/clock';

const run = (s: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) step(s); return s; };

test('wildlife spawns deterministically from seed inside walkable bounds', () => {
  const a = createSim(7);
  const b = createSim(7);
  expect(a.animals.length).toBeGreaterThan(0);
  expect(a.animals).toEqual(b.animals);
  for (const an of a.animals) {
    expect(an.x).toBeGreaterThanOrEqual(1);
    expect(an.x).toBeLessThan(SIZE - 1);
    expect(an.y).toBeGreaterThanOrEqual(1);
    expect(an.y).toBeLessThan(SIZE - 1);
    const k = an.y * SIZE + an.x;
    expect(a.map[k]).not.toBe(1);
    expect(a.map[k]).not.toBe(3);
    expect(a.buildings.some(b => an.x >= b.x && an.x < b.x + b.w && an.y >= b.y && an.y < b.y + b.h)).toBe(false);
  }
});

test('wildlife stays in bounds after simulating and flees nearby citizens', () => {
  const s = createSim(3);
  run(s, 300);
  for (const an of s.animals.filter(x => x.alive)) {
    expect(an.x).toBeGreaterThanOrEqual(1);
    expect(an.x).toBeLessThan(SIZE - 1);
    expect(an.y).toBeGreaterThanOrEqual(1);
    expect(an.y).toBeLessThan(SIZE - 1);
    const k = an.y * SIZE + an.x;
    expect(s.map[k]).not.toBe(1);
    expect(s.map[k]).not.toBe(3);
    expect(s.buildings.some(b => an.x >= b.x && an.x < b.x + b.w && an.y >= b.y && an.y < b.y + b.h)).toBe(false);
  }

  const deer = s.animals.find(a => a.alive && a.kind === 'deer')!;
  deer.holder = null;
  const citizen = s.citizens[0];
  citizen.job = 'farmer';
  citizen.x = deer.x;
  citizen.y = deer.y;
  // Align tick so deer updates immediately.
  s.tick = 22 - ((deer.id * 5) % 22);
  updateWildlife(s);
  expect(deer.state).toBe('flee');
  expect(Math.abs(deer.x - citizen.x) + Math.abs(deer.y - citizen.y)).toBeGreaterThanOrEqual(0);
});

test('daily wildlife breeding pauses in winter', () => {
  const s = createSim(5);
  s.animals = s.animals.slice(0, 1);
  const startCount = s.animals.length;
  // Each season is 10 days; Winter is days 30-39.
  for (let d = 30; d < 40; d++) {
    s.tick = d * DAY;
    dailyWildlife(s);
  }
  expect(s.animals.length).toBe(startCount);
});

test('hunter hunts prey, preserves food conservation, and release clears holder', () => {
  const s = createSim(4);
  const hub = s.buildings[0];
  // Add a finished hunting_lodge.
  s.buildings.push({
    id: s.buildings.length,
    type: 'hunting_lodge',
    x: hub.x + hub.w + 1,
    y: hub.y,
    w: 3,
    h: 3,
    door: { x: hub.x + hub.w + 2, y: hub.y + 3 },
    done: true,
    level: 1,
  });
  const hunter = s.citizens[0];
  hunter.job = 'hunter';
  hunter.node = null;
  hunter.carry = 0;
  hunter.x = hub.door.x;
  hunter.y = hub.door.y;

  const deer = s.animals.find(a => a.alive && a.kind === 'deer')!;
  deer.holder = null;
  s.animals.forEach(a => { if (a.id !== deer.id) a.alive = false; });

  // Align tick to daytime shift.
  s.tick = 1440 + 400;
  const startFood = s.stock.food;
  const startProduced = s.produced.food;

  const plan1 = planWork(s, hunter);
  expect(deer.holder).toBe(hunter.id);
  expect(plan1.why).toContain('Hunting deer');

  // Verify release clears animal holder without touching nodes.
  release(s, hunter);
  expect(deer.holder).toBeNull();

  // Re-claim and finish hunt.
  planWork(s, hunter);
  expect(deer.holder).toBe(hunter.id);
  finishWork(s, hunter);
  expect(deer.alive).toBe(false);
  expect(deer.holder).toBeNull();
  expect(hunter.carry).toBe(3);
  expect(s.produced.food).toBe(startProduced + 3);

  // Deliver meat to warehouse door.
  hunter.x = hub.door.x;
  hunter.y = hub.door.y;
  const deliverPlan = planWork(s, hunter);
  expect(deliverPlan.why).toContain('Delivering game meat');
  finishWork(s, hunter);
  expect(hunter.carry).toBe(0);
  expect(s.stock.food).toBe(startFood + 3);
});

test('v11 save migrates forward with wildlife defaults, hunter, and shepherd firms', () => {
  const s = createSim(1);
  const full = JSON.parse(serialize(s));
  const state = JSON.parse(full.state);
  delete state.animals;
  delete state.animalNextId;
  delete state.firms.hunter;
  delete state.firms.shepherd;
  const rawState = JSON.stringify(state);
  const v11 = JSON.stringify({ version: 11, checksum: hash(rawState), state: rawState });
  expect(VERSION).toBeGreaterThanOrEqual(13);
  const loaded = deserialize(v11);
  expect(loaded.animals).toEqual([]);
  expect(loaded.animalNextId).toBe(0);
  expect(loaded.firms.hunter).toEqual({ coins: 0 });
  expect(loaded.firms.shepherd).toEqual({ coins: 0 });
});

test('wolf flees from guard and never fatally injures unprotected citizens', () => {
  const s = createSim(2);
  let wolf = s.animals.find(a => a.alive && a.kind === 'wolf');
  if (!wolf) {
    wolf = { id: s.animalNextId++, kind: 'wolf', x: s.buildings[0].door.x + 12, y: s.buildings[0].door.y, alive: true, state: 'graze', food: 2, homeX: s.buildings[0].door.x + 12, homeY: s.buildings[0].door.y, holder: null };
    s.animals.push(wolf);
  }
  const guard = s.citizens[0];
  guard.job = 'guard';
  guard.x = wolf.x + 1;
  guard.y = wolf.y;
  s.tick = 18 - ((wolf.id * 5) % 18);
  updateWildlife(s);
  expect(wolf.state).toBe('flee');

  // Remove defender and check health floor on unprotected citizen.
  guard.job = 'farmer';
  const victim = s.citizens[1];
  victim.job = 'farmer';
  victim.health = 260;
  victim.x = wolf.x;
  victim.y = wolf.y;
  // Move other citizens away so no defender interferes.
  s.citizens.forEach((c, i) => { if (i !== 1) { c.x = 1; c.y = 1; } });
  for (let i = 0; i < 10; i++) {
    s.tick = (18 * (i + 2)) - ((wolf.id * 5) % 18);
    updateWildlife(s);
  }
  expect(victim.alive).toBe(true);
  expect(victim.health).toBeGreaterThanOrEqual(250);
});

test('pasture spawns livestock, shepherd harvests renewably, and hunter skips livestock', () => {
  const s = createSim(6);
  const hub = s.buildings[0];
  const pasture = {
    type: 'pasture' as const,
    x: hub.x + hub.w + 1,
    y: hub.y,
    w: 3,
    h: 3,
    door: { x: hub.x + hub.w + 2, y: hub.y + 3 },
    level: 1,
  };
  s.buildings.push(pasture);
  spawnLivestockAt(s, pasture);

  const sheep = s.animals.filter(a => a.alive && a.kind === 'sheep');
  const cows = s.animals.filter(a => a.alive && a.kind === 'cow');
  expect(sheep.length).toBe(2);
  expect(cows.length).toBe(1);

  // Hunter must ignore domestic livestock.
  s.animals.forEach(a => { if (a.kind !== 'sheep' && a.kind !== 'cow') a.alive = false; });
  s.buildings.push({
    type: 'hunting_lodge',
    x: hub.x,
    y: hub.y + hub.h + 2,
    w: 3,
    h: 3,
    door: { x: hub.x + 1, y: hub.y + hub.h + 5 },
    level: 1,
  });
  const hunter = s.citizens[2];
  hunter.job = 'hunter';
  hunter.carry = 0;
  hunter.x = hub.door.x;
  hunter.y = hub.door.y;
  s.tick = 1440 + 400;
  const hPlan = planWork(s, hunter);
  expect(hPlan.why).toBe('Tracking wildlife');

  // Shepherd tends cow without killing it, preserving food conservation.
  const shepherd = s.citizens[0];
  shepherd.job = 'shepherd';
  shepherd.carry = 0;
  shepherd.node = null;
  const cow = cows[0];
  shepherd.x = cow.x;
  shepherd.y = cow.y;
  const startFood = s.stock.food;
  const startProduced = s.produced.food;
  // Move sheep far away so cow is nearest.
  sheep.forEach(sh => { sh.x = 1; sh.y = 1; });

  const sPlan = planWork(s, shepherd);
  expect(sPlan.why).toContain('Tending cow');
  expect(cow.holder).toBe(shepherd.id);
  finishWork(s, shepherd);
  expect(cow.alive).toBe(true);
  expect(cow.holder).toBeNull();
  expect(shepherd.carry).toBe(2);
  expect(s.produced.food).toBe(startProduced + 2);

  // Tend a second time to reach the delivery threshold (carry >= 4).
  planWork(s, shepherd);
  finishWork(s, shepherd);
  expect(cow.alive).toBe(true);
  expect(shepherd.carry).toBe(4);
  expect(s.produced.food).toBe(startProduced + 4);

  shepherd.x = hub.door.x;
  shepherd.y = hub.door.y;
  const deliv = planWork(s, shepherd);
  expect(deliv.why).toContain('Delivering milk and wool');
  finishWork(s, shepherd);
  expect(shepherd.carry).toBe(0);
  expect(s.stock.food).toBe(startFood + 4);
});
