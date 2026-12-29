import { SIZE, type Pos } from '../shared/types';
export type Grid = { cost: Uint8Array; region: Int32Array }; // cost 0 = blocked
const DIRS = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
export const PATH_BUDGET = 4000;
export function neighbors(cost: Uint8Array, i: number, visit: (j: number, step: number) => void) {
  const x = i % SIZE, y = (i / SIZE) | 0;
  for (const [dx, dy] of DIRS) {
    const nx = x + dx, ny = y + dy, j = ny * SIZE + nx;
    if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE || !cost[j]) continue;
    if (dx && dy && (!cost[y * SIZE + nx] || !cost[ny * SIZE + x])) continue; // no corner cutting
    visit(j, (dx && dy ? 14 : 10) * cost[j]);
  }
}
export function makeGrid(cost: Uint8Array): Grid {
  const region = new Int32Array(cost.length);
  let id = 0;
  cost.forEach((c, start) => {
    if (!c || region[start]) return;
    region[start] = ++id;
    const todo = [start];
    while (todo.length) neighbors(cost, todo.pop()!, j => { if (!region[j]) { region[j] = id; todo.push(j); } });
  });
  return { cost, region };
}
/** A*. Returns the steps after `a`, or null if unreachable. Reports node expansions if `stats` is given. */
export function findPath(g: Grid, a: Pos, b: Pos, stats?: { expansions: number }): Pos[] | null {
  const from = a.y * SIZE + a.x, to = b.y * SIZE + b.x;
  if (!g.region[from] || g.region[from] !== g.region[to]) return null;
  const h = (i: number) => {
    const dx = Math.abs(i % SIZE - b.x), dy = Math.abs(((i / SIZE) | 0) - b.y);
    return 10 * Math.max(dx, dy) + 4 * Math.min(dx, dy);
  };
  const best = new Map([[from, 0]]), prev = new Map<number, number>();
  const heap: [number, number, number][] = [[h(from), from, 0]]; // f, index, g
  const less = (i: number, j: number) => (heap[i][0] - heap[j][0] || heap[i][1] - heap[j][1]) < 0;
  const swap = (i: number, j: number) => { [heap[i], heap[j]] = [heap[j], heap[i]]; };
  while (heap.length) {
    const [, i, cost] = heap[0], end = heap.pop()!;
    if (heap.length) {
      heap[0] = end;
      for (let p = 0, c = 1; c < heap.length; p = c, c = 2 * p + 1) {
        if (c + 1 < heap.length && less(c + 1, c)) c++;
        if (!less(c, p)) break;
        swap(c, p);
      }
    }
    if (stats) stats.expansions++;
    if (i === to) {
      const out: Pos[] = [];
      for (let k = to; k !== from; k = prev.get(k)!) out.push({ x: k % SIZE, y: (k / SIZE) | 0 });
      return out.reverse();
    }
    if (cost > best.get(i)!) continue;
    neighbors(g.cost, i, (j, s) => {
      const n = cost + s;
      if (n >= (best.get(j) ?? Infinity)) return;
      best.set(j, n); prev.set(j, i);
      heap.push([n + h(j), j, n]);
      for (let c = heap.length - 1; c && less(c, (c - 1) >> 1); c = (c - 1) >> 1) swap(c, (c - 1) >> 1);
    });
  }
  return null;
}
