import { expect, test } from 'vitest';
import { createSim, step } from '../src/sim/sim';
import { chooseHeir } from '../src/sim/dynasty';
test('over 50 years the town neither dies out nor runs away, and the crown passes on', () => {
  for (const seed of [1, 2]) {
    const s = createSim(seed);
    let low = 99, high = 0;
    chooseHeir(s, 1);
    for (let i = 1; i <= 2000 * 1440; i++) {
      step(s);
      if (i % 1440) continue;
      const n = s.citizens.filter(c => c.alive).length;
      low = Math.min(low, n); high = Math.max(high, n);
    }
    console.log(seed, 'low', low, 'high', high, 'born or arrived', s.citizens.length - 25, 'monarch', s.royal.name,
      'hunger deaths', s.citizens.filter(c => !c.alive && c.hunger === 0).length);
    expect(low).toBeGreaterThanOrEqual(15);
    expect(high).toBeLessThanOrEqual(85);
    expect(s.citizens.filter(c => !c.alive && c.hunger === 0)).toHaveLength(0);
    expect(s.royal.name).not.toBe('Aldric');
  }
}, 900000);
