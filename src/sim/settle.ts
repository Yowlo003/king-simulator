import { SIZE, type Building, type Pos } from '../shared/types';
import { generate } from './world';
import { makeGrid, neighbors } from './path';
const PLAN = [['warehouse', 8, 8], ['house', 3, 3], ['house', 14, 3], ['house', 3, 13], ['house', 14, 13]] as const;

export function connectRoad(roads: number[], a: Pos, b: Pos) {
  let x = a.x, y = a.y;
  const set = new Set(roads);
  while (x !== b.x || y !== b.y) {
    set.add(y * SIZE + x);
    if (Math.abs(b.x - x) >= Math.abs(b.y - y)) x += Math.sign(b.x - x);
    else y += Math.sign(b.y - y);
  }
  set.add(b.y * SIZE + b.x);
  return [...set];
}

/** Finds a mostly grassy 20x20 area with enough resources within 60 steps. */
function settle(map: Uint8Array) {
  const sites: { x: number; y: number; score: number }[] = [];
  for (let y = 4; y < SIZE - 24; y += 4)
    for (let x = 4; x < SIZE - 24; x += 4) {
      let score = 0;
      for (let j = 0; j < 20; j++)
        for (let i = 0; i < 20; i++) { const t = map[(y + j) * SIZE + x + i]; score += t === 0 || t === 4 ? 1 : 0; }
      if (score > 260) sites.push({ x, y, score });
    }
  for (const s of sites.sort((a, b) => b.score - a.score)) {
    const cost = Uint8Array.from(map, t => (t === 1 || t === 3 ? 0 : t === 2 ? 2 : 1));
    const buildings: Building[] = PLAN.map(([type, dx, dy]) => {
      const n = type === 'house' ? 3 : 4, x = s.x + dx, y = s.y + dy;
      for (let j = 0; j <= n; j++)
        for (let i = 0; i < n; i++) {
          map[(y + j) * SIZE + x + i] = 0;
          cost[(y + j) * SIZE + x + i] = j < n ? 0 : 1;
        }
      return { type, x, y, w: n, h: n, door: { x: x + 1, y: y + n }, level: 1 };
    });
    const start = buildings[0].door.y * SIZE + buildings[0].door.x;
    const seen = new Set([start]), found = [0, 0, 0, 0, 0];
    let edge = [start];
    for (let d = 0; d < 60; d++) {
      const next: number[] = [];
      for (const i of edge) {
        found[map[i]]++;
        for (const j of [i - 1, i + 1, i - SIZE, i + SIZE])
          if ((map[j] === 1 || map[j] === 3) && !seen.has(j)) { seen.add(j); found[map[j]]++; }
        neighbors(cost, i, j => { if (!seen.has(j)) { seen.add(j); next.push(j); } });
      }
      edge = next;
    }
    if (found[4] >= 40 && found[2] >= 100 && found[3] >= 20 && found[1] >= 5) {
      let roads: number[] = [];
      for (let i = 1; i < buildings.length; i++) roads = connectRoad(roads, buildings[i].door, buildings[0].door);
      return { map, buildings, grid: makeGrid(cost), roads };
    }
  }
  return null;
}
export function startWorld(seed: number) {
  for (let i = 0; i < 20; i++) {
    const s = settle(generate(seed + i * 7919));
    if (s) return s;
  }
  // Fallback: an open field with a little of everything.
  const flat = new Uint8Array(SIZE * SIZE).map((_, i) => [0, 4, 2, 0, 0, 3, 0, 1][(i % SIZE >> 3) % 8]);
  console.warn('No valid map for this seed, using the fallback');
  return settle(flat)!;
}
