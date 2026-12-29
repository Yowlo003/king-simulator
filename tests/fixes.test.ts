import { expect, test } from 'vitest';
import { createSim } from '../src/sim/sim';
import { answer } from '../src/sim/society';
test('refusing works once, and granting lower tax ignores the wait', () => {
  const s = createSim(1);
  s.tax = 25; s.taxSince = 0;
  s.factions = [{ key: 'taxes', size: 25, days: 2 }];
  answer(s, 'taxes', true);
  expect(s.tax).toBe(10);
  s.factions = [{ key: 'work', size: 25, days: 2 }];
  answer(s, 'work', false);
  const after = s.citizens[0].happiness;
  answer(s, 'work', false);
  expect(s.citizens[0].happiness).toBe(after);
});
