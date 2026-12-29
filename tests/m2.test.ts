import { expect, test } from 'vitest';
import { createSim, step } from '../src/sim/sim';
import { findPath, makeGrid } from '../src/sim/path';
test('paths go around walls and report unreachable targets', () => {
  const cost = new Uint8Array(128 * 128).fill(1);
  for (let y = 0; y < 127; y++) cost[y * 128 + 5] = 0;
  expect(findPath(makeGrid(cost), { x: 0, y: 0 }, { x: 10, y: 0 })!.length).toBeGreaterThan(127);
  cost[127 * 128 + 5] = 0;
  expect(findPath(makeGrid(cost), { x: 0, y: 0 }, { x: 10, y: 0 })).toBeNull();
});
test('citizens stay fed and rested for 40 days, repeatably', () => {
  const run = () => { const s = createSim(1); for (let i = 0; i < 40 * 1440; i++) step(s); return s.citizens; };
  const a = run();
  expect(a.filter(c => c.alive && c.health > 900).length).toBeGreaterThanOrEqual(25);
  expect(run()).toEqual(a);
}, 60000);
