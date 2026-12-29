import { expect, test } from 'vitest';
import { createSim, step } from '../src/sim/sim';
import { serialize, deserialize, hash } from '../src/sim/save';
test('three years with seasons: nobody dies, coins are conserved, people learn and marry', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const s = createSim(seed);
    for (let i = 0; i < 120 * 1440; i++) step(s);
    expect(s.citizens.filter(c => c.alive).length).toBeGreaterThanOrEqual(25);
    expect([s.treasury, s.market, ...Object.values(s.firms), ...s.citizens].reduce((n, w) => n + w.coins, 0)).toBe(2200);
    expect(s.citizens.some(c => c.spouse !== null)).toBe(true);
    expect(s.citizens.some(c => c.xp >= 100)).toBe(true);
  }
}, 300000);
test('a version 1 save is upgraded', () => {
  const state = JSON.parse(JSON.parse(serialize(createSim(1))).state);
  delete state.weather; delete state.factions;
  for (const c of state.citizens) { delete c.xp; delete c.spouse; delete c.thefts; }
  const text = JSON.stringify(state);
  const s = deserialize(JSON.stringify({ version: 1, checksum: hash(text), state: text }));
  expect(s.citizens[0]).toMatchObject({ xp: 0, spouse: null, thefts: 0 });
  step(s);
});
