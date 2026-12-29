import { expect, test } from 'vitest';
import { createSim, step } from '../src/sim/sim';
test('a food shortage raises an alert that names its cause, then clears', () => {
  const s = createSim(1);
  s.stock.food = 100;
  for (let i = 0; i < 60; i++) step(s);
  expect(s.alerts.find(a => a.key === 'food')?.text).toMatch(/farmers/);
  s.stock.food = 600;
  for (let i = 0; i < 60; i++) step(s);
  expect(s.alerts.some(a => a.key === 'food')).toBe(false);
  expect(s.log.some(n => n.text === 'Resolved: food')).toBe(true);
});
