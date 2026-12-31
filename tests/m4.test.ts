import { expect, test } from 'vitest';
import { createSim, step } from '../src/sim/sim';
import { cancel } from '../src/sim/build';
test('everyone gets a home and houses never overlap', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const s = createSim(seed);
    for (let i = 0; i < 25 * 1440; i++) step(s);
    expect(s.citizens.slice(0, 25).filter(c => c.home === null)).toHaveLength(0);
    for (const a of s.buildings) for (const b of s.buildings)
      if (a !== b) expect(a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y).toBe(false);
  }
}, 120000);
test('a project without materials waits, and cancelling returns them', () => {
  const s = createSim(1);
  step(s);
  s.stock.wood = 0;
  s.nodes = s.nodes.filter(n => n.job !== 'lumberjack');
  for (let i = 0; i < s.map.length; i++) if (s.map[i] === 2) s.map[i] = 0;
  for (let i = 0; i < 2 * 1440; i++) step(s);
  expect(s.buildings.find(b => b.site)?.site!.done).toBe(0);
  const site = s.buildings.find(b => b.site)!.site!, stone = s.stock.stone + site.stone;
  s.citizens.forEach(c => { c.haul = null; });
  cancel(s);
  expect(s.buildings.some(b => b.site)).toBe(false);
  expect(s.stock.stone).toBe(stone);
});
