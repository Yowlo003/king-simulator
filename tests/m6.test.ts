import { expect, test } from 'vitest';
import { createSim, step, type Sim } from '../src/sim/sim';
import { issue, cancelDecree, setTax } from '../src/sim/government';
const total = (s: Sim) => [s.treasury, s.market, ...Object.values(s.firms), ...s.citizens, ...s.decrees.map(d => d.escrow)].reduce((n, w) => n + w.coins, 0);
const run = (s: Sim, days: number) => { for (let i = 0; i < days * 1440; i++) step(s); };
test('a housing decree completes within budget and refunds the rest', () => {
  const s = createSim(1);
  issue(s, 'housing', 200);
  run(s, 10);
  expect(s.decrees[0].state).toBe('Completed');
  expect(s.decrees[0].escrow.coins).toBe(0);
  expect(total(s)).toBe(2200);
});
test('decrees are rejected with a reason, and cancelling refunds', () => {
  const s = createSim(1);
  issue(s, 'food', 200);
  expect(s.decrees[0]).toMatchObject({ state: 'Rejected' });
  issue(s, 'housing', 200);
  cancelDecree(s, 'housing');
  expect(s.treasury.coins).toBe(1000);
});
test('higher tax lowers happiness and cannot change twice at once', () => {
  const mean = (rate: number) => { const s = createSim(1); setTax(s, rate); setTax(s, 0); expect(s.tax).toBe(rate); run(s, 10); return s.citizens.reduce((n, c) => n + c.happiness, 0); };
  expect(mean(40)).toBeLessThan(mean(5));
});
