import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { step } from '../src/sim/sim';
import { deserialize } from '../src/sim/save';
const dir = 'tests/saves';
test.runIf(existsSync(dir))('saves from earlier builds load and keep running', () => {
  for (const file of readdirSync(dir)) {
    const s = deserialize(readFileSync(`${dir}/${file}`, 'utf8'));
    for (let i = 0; i < 20 * 1440; i++) step(s);
    expect(s.citizens.filter(c => c.alive && c.hunger === 0), file).toHaveLength(0);
    expect(s.citizens.filter(c => c.alive).length, file).toBeGreaterThanOrEqual(20);
  }
}, 200000);
