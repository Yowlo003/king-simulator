import { SIZE } from '../shared/types';
function hash(seed: number, x: number, y: number) {
  let h = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(seed: number, x: number, y: number) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const s = (t: number) => t * t * (3 - 2 * t);
  const tx = s(x - x0), ty = s(y - y0);
  const row = (j: number) => hash(seed, x0, j) * (1 - tx) + hash(seed, x0 + 1, j) * tx;
  return row(y0) * (1 - ty) + row(y0 + 1) * ty;
}
const layered = (seed: number, x: number, y: number) =>
  noise(seed, x / 24, y / 24) * 0.7 + noise(seed + 1, x / 8, y / 8) * 0.3;
/** Values index into TERRAIN. */
export function generate(seed: number): Uint8Array {
  const map = new Uint8Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const e = layered(seed, x, y), m = layered(seed + 999, x, y);
      map[y * SIZE + x] =
        e < 0.3 ? 1 : e > 0.78 ? 3 : m > 0.62 ? 2 : m > 0.45 && e < 0.55 ? 4 : 0;
    }
  return map;
}
