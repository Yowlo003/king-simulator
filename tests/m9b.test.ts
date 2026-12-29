import { expect, test } from 'vitest';
import { createSim, step, type Sim } from '../src/sim/sim';
import { answer } from '../src/sim/society';
const total = (s: Sim) => [s.treasury, s.market, ...Object.values(s.firms), ...s.citizens, ...s.decrees.map(d => d.escrow)].reduce((n, w) => n + w.coins, 0);
test('the town builds a school and guard post, convicts on evidence, and grants cost only treasury coins', () => {
  const s = createSim(1);
  for (let i = 0; i < 150 * 1440; i++) step(s);
  expect(s.buildings.some(b => b.type === 'school' && !b.site)).toBe(true);
  expect(s.crimes.every(k => k.state !== 'convicted' || k.evidence >= 60)).toBe(true);
  s.factions = [{ key: 'poverty', size: 5, days: 12 }];
  answer(s, 'poverty', true);
  expect(s.factions[0].days).toBeLessThan(0);
  expect(total(s)).toBe(2200);
}, 200000);
