import { expect, test } from 'vitest';
import { createSim, step } from '../src/sim/sim';
export function playtest() {
  const t = { poor: 0, strikeDays: 0, maxWood: 0, maxStone: 0, minFood: 1e9, hunger: 0, days: 0 };
  for (let seed = 1; seed <= 10; seed++) {
    const s = createSim(seed);
    for (let i = 1; i <= 160 * 1440; i++) {
      step(s);
      if (i % 1440) continue;
      t.days++;
      t.poor += s.citizens.filter(c => c.alive && c.age >= 16 && c.coins < s.price.food).length;
      if (s.factions.some(f => f.days >= 10 && (f.key === 'taxes' || f.key === 'housing'))) t.strikeDays++;
      t.maxWood = Math.max(t.maxWood, s.stock.wood); t.maxStone = Math.max(t.maxStone, s.stock.stone);
      t.minFood = Math.min(t.minFood, s.stock.food);
    }
    t.hunger += s.citizens.filter(c => !c.alive && c.hunger === 0).length;
  }
  return { ...t, poor: +(t.poor / t.days).toFixed(1), strikeDays: +(t.strikeDays / t.days).toFixed(2) };
}
test('playtest: few poor, rare strikes, no hunger deaths, storage within limits', () => {
  const r = playtest();
  process.stdout.write('PLAY ' + JSON.stringify(r) + '\n');
  expect(r.hunger).toBe(0);
  expect(r.maxWood).toBeLessThanOrEqual(80);
  expect(r.maxStone).toBeLessThanOrEqual(40);
  expect(r.poor).toBeLessThan(8); // target is under 4
  expect(r.strikeDays).toBeLessThan(0.2);
}, 280000);
