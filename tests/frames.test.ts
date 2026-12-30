import { expect, test } from 'vitest';
import { citizenFrameRects } from '../src/shared/frames';

test('slices 3-frame horizontal sprite sheets for idle and walk cycle', () => {
  expect(citizenFrameRects(30, 14)).toEqual([
    { x: 0, y: 0, w: 10, h: 14 },
    { x: 10, y: 0, w: 10, h: 14 },
    { x: 20, y: 0, w: 10, h: 14 },
  ]);
  expect(citizenFrameRects(48, 16)).toEqual([
    { x: 0, y: 0, w: 16, h: 16 },
    { x: 16, y: 0, w: 16, h: 16 },
    { x: 32, y: 0, w: 16, h: 16 },
  ]);
});

test('slices 2-frame horizontal sprite sheets', () => {
  expect(citizenFrameRects(32, 16)).toEqual([
    { x: 0, y: 0, w: 16, h: 16 },
    { x: 16, y: 0, w: 16, h: 16 },
  ]);
});

test('keeps single-frame custom art intact and handles zero dimensions', () => {
  expect(citizenFrameRects(16, 16)).toEqual([{ x: 0, y: 0, w: 16, h: 16 }]);
  expect(citizenFrameRects(10, 14)).toEqual([{ x: 0, y: 0, w: 10, h: 14 }]);
  expect(citizenFrameRects(0, 16)).toEqual([]);
});
