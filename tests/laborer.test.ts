import { expect, test } from 'vitest';
import { createSim, type Sim } from '../src/sim/sim';
import { finishWork, hire, planWork, slots } from '../src/sim/jobs';
import { muster, setArmy } from '../src/sim/realm';
import { deserialize, hash, serialize, VERSION } from '../src/sim/save';

const totalCoins = (s: Sim) => [
  s.treasury, s.market, ...Object.values(s.firms), ...s.citizens,
  ...s.decrees.map(d => d.escrow), ...s.kingdoms.map(k => k.wallet),
].reduce((n, w) => n + w.coins, 0);

test('laborer hauls building materials to construction site with exact conservation', () => {
  const s = createSim(3);
  const startCoins = totalCoins(s);
  const hub = s.buildings[0];
  const site = {
    type: 'house' as const, x: hub.x + hub.w + 2, y: hub.y, w: 3, h: 3,
    door: { x: hub.x + hub.w + 3, y: hub.y + 3 }, level: 1,
    site: { wood: 0, stone: 0, done: 0, idle: 0 },
  };
  s.buildings.push(site);
  s.stock.wood = 20;
  s.stock.stone = 10;

  const lab = s.citizens[0];
  lab.job = 'laborer'; lab.haul = null; lab.carry = 0; lab.node = null;
  lab.x = hub.door.x; lab.y = hub.door.y;
  s.tick = 1440 + 400;

  const pickPlan = planWork(s, lab);
  expect(pickPlan.why).toBe('Hauling materials for builders');
  finishWork(s, lab);
  expect(lab.haul).toEqual({ good: 'wood', qty: 5 });
  expect(s.stock.wood).toBe(15);

  const deliverPlan = planWork(s, lab);
  expect(deliverPlan.why).toBe('Hauling wood to the building site');
  lab.x = site.door.x; lab.y = site.door.y;
  finishWork(s, lab);
  expect(lab.haul).toBeNull();
  expect(site.site.wood).toBe(5);
  expect(totalCoins(s)).toBe(startCoins);
});

test('laborer clears trees when wood is low and leaves cut trees as bare stumps', () => {
  const s = createSim(5);
  const hub = s.buildings[0];
  s.stock.wood = 10;
  s.stock.stone = 30;
  s.nodes = [{ x: hub.door.x + 1, y: hub.door.y, job: 'lumberjack', amount: 1, holder: null, regrowAt: 0 }];
  const lab = s.citizens[1];
  lab.job = 'laborer'; lab.haul = null; lab.carry = 0; lab.node = null;
  lab.x = hub.door.x; lab.y = hub.door.y;
  s.tick = 1440 + 400;

  const clearPlan = planWork(s, lab);
  expect(clearPlan.why).toBe('Clearing trees for wood');
  expect(s.nodes[0].holder).toBe(lab.id);
  lab.x = s.nodes[0].x; lab.y = s.nodes[0].y;
  finishWork(s, lab);
  expect(lab.haul).toEqual({ good: 'wood', qty: 1 });
  expect(s.nodes[0].amount).toBe(0);
  expect(s.nodes[0].regrowAt).toBe(0); // cut trees do not regrow naturally

  lab.x = hub.door.x; lab.y = hub.door.y;
  finishWork(s, lab);
  expect(lab.haul).toBeNull();
  expect(s.stock.wood).toBe(11);
});

test('hire promotes laborers into empty specialist jobs and army recruits laborers before foragers', () => {
  const s = createSim(2, 40);
  const hub = s.buildings[0];
  s.buildings.push({ type: 'tailor_workshop', x: hub.x + 8, y: hub.y, w: 3, h: 3, door: { x: hub.x + 9, y: hub.y + 3 }, level: 1 });
  s.stock.food = 1500;
  s.citizens.forEach((c, i) => {
    c.alive = true; c.age = 25; c.carry = 0; c.haul = null;
    c.job = i < 2 ? 'laborer' : 'farmer';
  });
  expect(slots(s, 'tailor')).toBe(2);
  // Promote both laborers into empty specialist jobs (eventually filling tailor too).
  hire(s);
  expect(s.citizens.filter(c => c.job === 'laborer').length).toBe(1);
  for (let i = 0; i < 20; i++) hire(s);
  expect(s.citizens.filter(c => c.job === 'tailor').length).toBeGreaterThan(0);

  // Army enlistment prefers unemployed -> laborer -> forager.
  s.citizens[0].job = 'forager';
  s.citizens[1].job = 'laborer';
  setArmy(s, 1);
  muster(s, 1);
  expect(s.citizens[1].job).toBe('soldier');
  expect(s.citizens[0].job).toBe('forager');
});

test('v15 save migrates forward adding laborer firm', () => {
  const s = createSim(1);
  const full = JSON.parse(serialize(s));
  const state = JSON.parse(full.state);
  delete state.firms.laborer;
  const raw = JSON.stringify(state);
  const v15 = JSON.stringify({ version: 15, checksum: hash(raw), state: raw });
  expect(VERSION).toBeGreaterThanOrEqual(16);
  expect(deserialize(v15).firms.laborer).toEqual({ coins: 0 });
});
