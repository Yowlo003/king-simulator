import { expect, test } from 'vitest';
import { createSim, step, type Sim } from '../src/sim/sim';
import { deal, setArmy } from '../src/sim/realm';
const total = (s: Sim) => [s.treasury, s.market, ...Object.values(s.firms), ...s.citizens, ...s.decrees.map(d => d.escrow), ...s.kingdoms.map(k => k.wallet)].reduce((n, w) => n + w.coins, 0);
const play = () => {
  const s = createSim(2);
  deal(s, 'gift', 0); deal(s, 'gift', 0); deal(s, 'treaty', 0); deal(s, 'import', 1); deal(s, 'war', 2); setArmy(s, 6);
  for (let i = 0; i < 60 * 1440; i++) step(s);
  return s;
};
test('trade and war conserve coins and repeat exactly', () => {
  const s = play();
  expect(total(s)).toBe(3700);
  expect(s.kingdoms[0].state).toBe('treaty');
  expect(s.log.some(n => /battle|raided|sued/.test(n.text))).toBe(true);
  expect(play().kingdoms).toEqual(s.kingdoms);
}, 200000);
