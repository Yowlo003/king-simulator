import { expect, test } from 'vitest';
import { createSim } from '../src/sim/sim';
import { dailyGoals } from '../src/sim/goals';
test('a goal is achieved once and stays achieved', () => {
  const s = createSim(1);
  s.treasury.coins = 1200;
  dailyGoals(s); dailyGoals(s);
  s.treasury.coins = 0;
  dailyGoals(s);
  expect(s.goals.filter(id => id === 'treasury')).toHaveLength(1);
});
