import { expect, test } from 'vitest';
import { createSim, step } from '../src/sim/sim';
import { choose, EVENTS } from '../src/sim/events';
import { serialize, deserialize } from '../src/sim/save';
const total = (s: ReturnType<typeof createSim>) => [s.treasury, s.market, ...Object.values(s.firms), ...s.citizens, ...s.kingdoms.map(k => k.wallet)].reduce((n, w) => n + w.coins, 0);
test('every ruling works, keeps coins balanced and survives saving', () => {
  for (const key of Object.keys(EVENTS)) for (const index of [0, 1]) {
    const s = createSim(1);
    for (let i = 0; i < 1440; i++) step(s);
    const before = total(s);
    s.event = { key, until: 9 };
    const loaded = deserialize(serialize(s));
    choose(loaded, index);
    expect(loaded.event).toBeNull();
    expect(total(loaded)).toBe(before);
  }
});
test('a matter arrives on day 15 and passes if ignored', () => {
  const s = createSim(1);
  for (let i = 0; i < 15 * 1440 + 1; i++) step(s);
  expect(s.event).not.toBeNull();
  for (let i = 0; i < 4 * 1440; i++) step(s);
  expect(s.event).toBeNull();
});
