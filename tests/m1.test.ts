import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import { generate } from '../src/sim/world';
import { loadAsset } from '../src/assets/loader';
import { registry } from '../src/assets/registry';
test('same seed gives the same map', () => {
  expect(generate(7)).toEqual(generate(7));
  expect(generate(7)).not.toEqual(generate(8));
});
test('a missing file is requested and logged once', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const load = vi.fn(() => Promise.reject(new Error('404')));
  expect(await loadAsset(registry[0], load)).toBeNull();
  await loadAsset(registry[0], load);
  expect([load.mock.calls.length, warn.mock.calls.length]).toEqual([1, 1]);
});
test('sim imports only sim and shared', () => {
  for (const f of readdirSync('src/sim'))
    expect(readFileSync(`src/sim/${f}`, 'utf8')).not.toMatch(/from '\.\.\/(render|ui|assets|worker)|pixi|preact/);
});
