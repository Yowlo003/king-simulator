import { expect, test } from 'vitest';
import { createSim, type Sim } from '../src/sim/sim';
import { finishWork, planWork, slots } from '../src/sim/jobs';
import { spawnSheepAt } from '../src/sim/wildlife';
import { buyClothes, buyTool, marketBuy } from '../src/sim/economy';
import { factors } from '../src/shared/happiness';
import { deserialize, hash, serialize, VERSION } from '../src/sim/save';

const totalCoins = (s: Sim) => [
  s.treasury, s.market, ...Object.values(s.firms), ...s.citizens,
  ...s.decrees.map(d => d.escrow), ...s.kingdoms.map(k => k.wallet),
].reduce((n, w) => n + w.coins, 0);

test('sheep farm spawns sheep and shepherd produces wool and meat', () => {
  const s = createSim(3);
  const hub = s.buildings[0];
  const farm = { type: 'sheep_farm' as const, x: hub.x + hub.w + 1, y: hub.y, w: 3, h: 3, door: { x: hub.x + hub.w + 2, y: hub.y + 3 }, level: 1 };
  s.buildings.push(farm);
  spawnSheepAt(s, farm);
  const sheep = s.animals.filter(a => a.alive && a.kind === 'sheep');
  expect(sheep.length).toBe(3);
  expect(slots(s, 'shepherd')).toBe(3); // 2 base + 1 sheep_farm bonus

  const shepherd = s.citizens[0];
  shepherd.job = 'shepherd'; shepherd.carry = 0; shepherd.node = null;
  shepherd.x = sheep[0].x; shepherd.y = sheep[0].y;
  s.tick = 1440 + 400;
  const plan = planWork(s, shepherd);
  expect(plan.why).toContain('Tending sheep');
  finishWork(s, shepherd);
  expect(shepherd.carry).toBe(1); // meat
  expect(s.stock.wool).toBe(1);
  expect(s.produced.wool).toBe(1);
});

test('tailor crafts clothes from wool and sells into market storage; citizens buy tools and clothes with exact coin conservation', () => {
  const s = createSim(4);
  const hub = s.buildings[0];
  const market = { type: 'market' as const, x: hub.x + hub.w + 1, y: hub.y, w: 3, h: 3, door: { x: hub.x + hub.w + 2, y: hub.y + 3 }, level: 1 };
  const tw = { type: 'tailor_workshop' as const, x: hub.x, y: hub.y + hub.h + 2, w: 3, h: 3, door: { x: hub.x + 1, y: hub.y + hub.h + 5 }, level: 1 };
  s.buildings.push(market, tw);

  const buyer = s.citizens[2];
  buyer.coins = 50; buyer.clothesDays = 0;
  const startCoins = totalCoins(s);

  s.stock.wool = 4;
  s.marketStock.clothes = 0;
  s.marketStock.tools = 0;

  const tailor = s.citizens[1];
  tailor.job = 'tailor'; tailor.carry = 0; tailor.x = tw.door.x; tailor.y = tw.door.y;
  s.tick = 1440 + 400;
  const craftPlan = planWork(s, tailor);
  expect(craftPlan.why).toBe('Tailoring citizen clothes');
  finishWork(s, tailor);
  expect(s.stock.wool).toBe(2);
  expect(tailor.carry).toBe(1);
  expect(s.produced.clothes).toBe(1);

  // Deliver and sell clothes into the market storage.
  const sellPlan = planWork(s, tailor);
  expect(sellPlan.why).toBe('Selling clothes at the market');
  tailor.x = market.door.x; tailor.y = market.door.y;
  finishWork(s, tailor);
  expect(tailor.carry).toBe(0);
  expect(s.marketStock.clothes).toBe(1);
  expect(s.firms.tailor.coins).toBeGreaterThan(0);

  // Citizen buys clothes from market storage and gains Winter warmth happiness.
  expect(buyClothes(s, buyer)).toBe(true);
  expect(buyer.clothesDays).toBe(25);
  expect(s.marketStock.clothes).toBe(0);
  expect(factors(buyer, s.tax, s.laws, 'Winter').some(([l]) => l === 'Warmly dressed')).toBe(true);

  buyer.clothesDays = 0;
  expect(factors(buyer, s.tax, s.laws, 'Winter').some(([l]) => l === 'Cold in winter')).toBe(true);

  // Monarch stocks tools into market storage; citizen buys a tool.
  marketBuy(s, 'tools', 2);
  expect(s.marketStock.tools).toBe(2);
  expect(buyTool(s, buyer)).toBe(true);
  expect(buyer.toolDays).toBe(10);
  expect(s.marketStock.tools).toBe(1);

  expect(totalCoins(s)).toBe(startCoins);
});

test('v14 save migrates to v15 moving tools to marketStock and adding wool, clothes, and tailor firm', () => {
  const s = createSim(1);
  const full = JSON.parse(serialize(s));
  const state = JSON.parse(full.state);
  delete state.marketStock;
  delete state.stock.wool;
  delete state.stock.clothes;
  delete state.produced.wool;
  delete state.produced.clothes;
  delete state.used.wool;
  delete state.used.clothes;
  delete state.price.wool;
  delete state.price.clothes;
  delete state.firms.tailor;
  state.stock.tools = 5;
  state.citizens.forEach((c: Record<string, unknown>) => { delete c.clothesDays; });
  const raw = JSON.stringify(state);
  const v14 = JSON.stringify({ version: 14, checksum: hash(raw), state: raw });
  expect(VERSION).toBeGreaterThanOrEqual(15);
  const loaded = deserialize(v14);
  expect(loaded.marketStock.tools).toBe(5);
  expect(loaded.stock.tools).toBe(0);
  expect(loaded.stock.wool).toBe(0);
  expect(loaded.marketStock.clothes).toBe(0);
  expect(loaded.firms.tailor).toEqual({ coins: 0 });
  expect(loaded.citizens[0].clothesDays).toBe(0);
});
