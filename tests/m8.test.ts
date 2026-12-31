import { expect, test } from 'vitest';
import { createSim, step, type Sim } from '../src/sim/sim';
import { serialize, deserialize } from '../src/sim/save';
import { issue } from '../src/sim/government';
const run = (s: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) step(s); return s; };
test('loading and continuing matches an unbroken run', () => {
  for (const at of [700, 1500, 5000]) {
    const a = createSim(3);
    issue(a, 'housing', 200);
    run(a, at);
    const b = deserialize(serialize(a));
    expect(serialize(run(b, 4000))).toBe(serialize(run(a, 4000)));
  }
});
test('damaged and newer saves are refused', () => {
  const save = serialize(createSim(1));
  expect(() => deserialize(save.replace('Ada', 'Eda'))).toThrow('damaged');
  expect(() => deserialize(save.replace('"version":16', '"version":17'))).toThrow('newer');
  expect(() => deserialize('nonsense')).toThrow('not a save');
});
test('20 seeds run 30 days with no deaths and unemployment under 30%', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = run(createSim(seed), 30 * 1440);
    expect(s.citizens.filter(c => c.alive).length).toBeGreaterThanOrEqual(25);
    expect(s.citizens.filter(c => !c.job && c.age >= 16).length).toBeLessThan(8);
  }
}, 300000);
test('100 citizens stay under 5 ms a tick', () => {
  const s = createSim(1, 100), start = performance.now();
  run(s, 3 * 1440);
  const ms = (performance.now() - start) / (3 * 1440);
  console.log('ms per tick', ms.toFixed(3));
  expect(ms).toBeLessThan(5);
}, 120000);
