import { expect, test } from 'vitest';
import { createSim, step, type Sim } from '../src/sim/sim';
const wallets = (s: Sim) => [s.treasury, s.market, ...Object.values(s.firms), ...s.decrees.map(d => d.escrow), ...s.citizens].map(w => w.coins);
test('coins are conserved and nobody goes hungry to death over 60 days', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const s = createSim(seed);
    let broke = 0, worst = 0;
    for (let i = 1; i <= 60 * 1440; i++) {
      step(s);
      if (i % 1440) continue;
      broke = s.market.coins < 5 ? broke + 1 : 0; worst = Math.max(worst, broke);
      expect(wallets(s).reduce((a, b) => a + b)).toBe(2200);
      expect(Math.min(...wallets(s))).toBeGreaterThanOrEqual(0);
    }
    console.log(seed, 'treasury', s.treasury.coins, 'market', s.market.coins, 'food', s.stock.food, 'alive', s.citizens.filter(c => c.alive).length);
    expect(worst).toBeLessThanOrEqual(3);
    expect(s.citizens.filter(c => c.alive).length).toBeGreaterThanOrEqual(25);
  }
}, 120000);
