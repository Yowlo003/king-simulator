import { expect, test } from 'vitest';
import { createSim, step } from '../src/sim/sim';
import { JOBS } from '../src/sim/jobs';
import { pantryTotal } from '../src/sim/economy';
test('food holds for 40 days, goods are conserved, sites are never shared', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const s = createSim(seed);
    for (let i = 1; i <= 40 * 1440; i++) {
      step(s);
      if (i % 97) continue;
      const held = s.citizens.flatMap(c => (c.node === null ? [] : [c.node]));
      expect(new Set(held).size).toBe(held.length);
    }
    const carried = (good: string) => s.citizens.reduce((n, c) => n + (c.job && JOBS[c.job].good === good ? c.carry : 0), 0);
    expect(s.stock.food + carried('food') + pantryTotal(s)).toBe(600 + s.produced.food - s.eaten);
    const hauled = s.citizens.reduce((n, c) => n + (c.haul?.good === 'wood' ? c.haul.qty : 0), 0);
    const wood = s.citizens.reduce((n, c) => n + (c.job === 'lumberjack' ? c.carry : 0), 0);
    expect(s.stock.wood + wood + hauled + (s.buildings.find(b => b.site)?.site!.wood ?? 0) + s.used.wood).toBe(40 + s.produced.wood);
    expect(s.stock.food).toBeGreaterThan(300);
    expect(s.citizens.filter(c => c.alive).length).toBeGreaterThanOrEqual(25);
  }
}, 120000);
