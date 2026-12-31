import { SIZE, type Citizen, type Good, type Job, type Node, type Pos } from '../shared/types';
import { neighbors } from './path';
import { DAY } from './clock';
import { planBuild, finishBuild, needed, currentSite, costOf } from './build';
import { buyTool, sell, servicePay } from './economy';
import { active } from './government';
import { workTicks } from './society';
import { isDomestic } from './wildlife';
import type { Sim } from './sim';
import type { startWorld } from './settle';
type Def = { good: Good; ticks: number; slots: number; size: number; sites: number; cap: number };
export const JOBS: Record<Job, Def> = {
  farmer: { good: 'food', ticks: 40, slots: 6, size: 1, sites: 36, cap: 600 },
  fisherman: { good: 'food', ticks: 45, slots: 5, size: 1, sites: 24, cap: 600 },
  lumberjack: { good: 'wood', ticks: 60, slots: 5, size: 10, sites: 40, cap: 80 },
  miner: { good: 'stone', ticks: 90, slots: 4, size: 20, sites: 12, cap: 40 },
  quarrier: { good: 'stone', ticks: 75, slots: 2, size: 0, sites: 0, cap: 40 },
  builder: { good: 'wood', ticks: 30, slots: 4, size: 0, sites: 0, cap: Infinity },
  guard: { good: 'wood', ticks: 60, slots: 2, size: 0, sites: 0, cap: Infinity },
  teacher: { good: 'wood', ticks: 60, slots: 1, size: 0, sites: 0, cap: Infinity },
  merchant: { good: 'food', ticks: 60, slots: 2, size: 0, sites: 0, cap: Infinity },
  crafter: { good: 'tools', ticks: 75, slots: 2, size: 0, sites: 0, cap: 15 },
  forester: { good: 'wood', ticks: 120, slots: 2, size: 0, sites: 0, cap: Infinity },
  mason: { good: 'stone', ticks: 70, slots: 2, size: 0, sites: 0, cap: Infinity },
  hunter: { good: 'food', ticks: 75, slots: 2, size: 0, sites: 0, cap: 600 },
  shepherd: { good: 'food', ticks: 70, slots: 2, size: 0, sites: 0, cap: 600 },
  tailor: { good: 'clothes', ticks: 75, slots: 2, size: 0, sites: 0, cap: 30 },
  laborer: { good: 'wood', ticks: 95, slots: 4, size: 0, sites: 0, cap: 80 },
  forager: { good: 'food', ticks: 90, slots: 6, size: 0, sites: 0, cap: 600 },
  soldier: { good: 'wood', ticks: 60, slots: 0, size: 0, sites: 0, cap: Infinity },
};
export const shift = (tick: number) => { const t = (tick + 360) % DAY; return t >= 420 && t < 1020; };
const renewable = (job: Job) => job === 'farmer' || job === 'fisherman';
/** Picks the work sites nearest the warehouse, by walking distance. */
export function makeNodes(w: ReturnType<typeof startWorld>): Node[] {
  const start = w.buildings[0].door.y * SIZE + w.buildings[0].door.x;
  const order = [start], seen = new Set(order), nodes: Node[] = [];
  const count: Record<Job, number> = {
    farmer: 0, fisherman: 0, lumberjack: 0, miner: 0, quarrier: 0, builder: 0, guard: 0, teacher: 0, merchant: 0, crafter: 0, forester: 0, mason: 0, hunter: 0, shepherd: 0, tailor: 0, laborer: 0, forager: 0, soldier: 0,
  };
  const doors = new Set(w.buildings.map(b => b.door.y * SIZE + b.door.x));
  const beside = (i: number, t: number) => {
    const x = i % SIZE, y = (i / SIZE) | 0;
    return (x > 0 && w.map[i - 1] === t)
      || (x < SIZE - 1 && w.map[i + 1] === t)
      || (y > 0 && w.map[i - SIZE] === t)
      || (y < SIZE - 1 && w.map[i + SIZE] === t);
  };
  const fishCandidates: number[] = [];
  for (let k = 0; k < order.length; k++) {
    const i = order[k];
    neighbors(w.grid.cost, i, j => { if (!seen.has(j)) { seen.add(j); order.push(j); } });
    const job: Job | null = w.map[i] === 4 ? 'farmer' : w.map[i] === 2 ? 'lumberjack'
      : beside(i, 1) ? 'fisherman' : beside(i, 3) ? 'miner' : null;
    if (!job || doors.has(i) || count[job] >= JOBS[job].sites) continue;
    const x = i % SIZE, y = (i / SIZE) | 0;
    if (job === 'fisherman') {
      fishCandidates.push(i);
      // Spread fishing spots across lakes and ponds instead of clustering on one puddle.
      const tooClose = nodes.some(n => n.job === 'fisherman' && Math.abs(n.x - x) + Math.abs(n.y - y) < 3);
      if (tooClose) continue;
    }
    count[job]++;
    nodes.push({ x, y, job, amount: JOBS[job].size, holder: null, regrowAt: 0 });
  }
  // If a seed has very little shoreline, backfill closer fishing spots so there are at least 6.
  for (const i of fishCandidates) {
    if (count.fisherman >= 6) break;
    const x = i % SIZE, y = (i / SIZE) | 0;
    if (nodes.some(n => n.x === x && n.y === y)) continue;
    count.fisherman++;
    nodes.push({ x, y, job: 'fisherman', amount: JOBS.fisherman.size, holder: null, regrowAt: 0 });
  }
  return nodes;
}
/** Guards, teachers, merchants, crafters, quarriers and soldiers work at a finished building. */
export const post = (s: Sim, j: Job | null) =>
  j === 'soldier' ? (
    s.buildings.find(b => !b.site && b.type === 'training_ground')
    ?? s.buildings.find(b => !b.site && b.type === 'barracks')
    ?? s.buildings[0]
  )
  : j === 'merchant' ? s.buildings.find(b => !b.site && b.type === 'market')
  : j === 'crafter' ? s.buildings.find(b => !b.site && b.type === 'workshop')
  : j === 'quarrier' ? s.buildings.find(b => !b.site && b.type === 'mine')
  : j === 'mason' ? s.buildings.find(b => !b.site && b.type === 'mason')
  : j === 'forester' ? s.buildings.find(b => !b.site && b.type === 'forester_lodge')
  : j === 'hunter' ? s.buildings.find(b => !b.site && b.type === 'hunting_lodge')
  : j === 'shepherd' ? (s.buildings.find(b => !b.site && b.type === 'sheep_farm') ?? s.buildings.find(b => !b.site && b.type === 'pasture'))
  : j === 'tailor' ? s.buildings.find(b => !b.site && b.type === 'tailor_workshop')
  : (j === 'guard' || j === 'teacher') ? s.buildings.find(b => !b.site && b.type === (j === 'guard' ? 'guardpost' : 'school'))
  : undefined;
const REQUIRED_BUILDING: Partial<Record<Job, string>> = {
  guard: 'guardpost',
  teacher: 'school',
  merchant: 'market',
  crafter: 'workshop',
  quarrier: 'mine',
  mason: 'mason',
  hunter: 'hunting_lodge',
  shepherd: 'sheep_farm',
  tailor: 'tailor_workshop',
};
export const missingBuildingFor = (s: Sim, j: Job): string | undefined => {
  const req = REQUIRED_BUILDING[j];
  return req && !post(s, j) ? req : undefined;
};
export const baseSlots = (s: Sim, j: Job) => {
  if (missingBuildingFor(s, j)) return 0;
  const extra = Math.max(0, s.citizens.filter(c => c.alive).length - 25);
  const scale = j === 'farmer' ? Math.floor(extra / 6)
    : j === 'fisherman' || j === 'lumberjack' || j === 'builder' ? Math.floor(extra / 12)
    : j === 'laborer' ? Math.floor(extra / 10)
    : j === 'miner' ? Math.floor(extra / 15)
    : 0;
  const farmB = s.buildings.find(b => !b.site && b.type === 'farm');
  const mineB = s.buildings.find(b => !b.site && b.type === 'mine');
  const lodgeB = s.buildings.find(b => !b.site && b.type === 'forester_lodge');
  const huntB = s.buildings.find(b => !b.site && b.type === 'hunting_lodge');
  const pastureB = s.buildings.find(b => !b.site && b.type === 'pasture');
  const sheepB = s.buildings.find(b => !b.site && b.type === 'sheep_farm');
  const tailorB = s.buildings.find(b => !b.site && b.type === 'tailor_workshop');
  const masonB = s.buildings.find(b => !b.site && b.type === 'mason');
  const bldgBonus = j === 'farmer' && farmB ? ((farmB.level ?? 1) >= 2 ? 5 : 3)
    : j === 'miner' && mineB ? ((mineB.level ?? 1) >= 2 ? 3 : 2)
    : j === 'quarrier' && mineB && (mineB.level ?? 1) >= 2 ? 1
    : j === 'forester' && lodgeB ? ((lodgeB.level ?? 1) >= 2 ? 2 : 1)
    : j === 'hunter' && huntB && (huntB.level ?? 1) >= 2 ? 1
    : j === 'shepherd' ? ((sheepB ? ((sheepB.level ?? 1) >= 2 ? 2 : 1) : 0) + (pastureB && (pastureB.level ?? 1) >= 2 ? 1 : 0))
    : j === 'tailor' && tailorB && (tailorB.level ?? 1) >= 2 ? 1
    : j === 'mason' && masonB && (masonB.level ?? 1) >= 2 ? 1
    : 0;
  const decreeBonus = j === 'builder' && active(s, 'housing') ? 3 : j === 'farmer' && active(s, 'food') ? 2 : 0;
  return JOBS[j].slots + scale + bldgBonus + decreeBonus;
};
export const slots = (s: Sim, j: Job) => {
  if (missingBuildingFor(s, j)) return 0;
  return baseSlots(s, j) + (s.jobDecrees?.[j] ?? 0);
};
export const capacity = (s: Sim, job: Job) => {
  if (JOBS[job].good === 'food') {
    const granary = s.buildings.some(b => !b.site && b.type === 'granary') ? 300 : 0;
    const wh = (s.buildings[0]?.level ?? 1) >= 2 ? 200 : 0;
    return Math.max(JOBS[job].cap + granary + wh, s.citizens.filter(c => c.alive).length * 30 + granary);
  }
  return JOBS[job].cap;
};
/** Picks the open job that needs workers most (food first when low, then empty/lowest fill ratio, laborer/forager last). */
function pickOpenJob(s: Sim, counts: Record<Job, number>): Job | undefined {
  const living = s.citizens.filter(c => c.alive).length;
  const foodLow = s.stock.food < living * 12;
  const open = (Object.keys(JOBS) as Job[]).filter(j => j !== 'soldier' && counts[j] < slots(s, j));
  if (!open.length) return undefined;
  const score = (j: Job) => {
    if (foodLow && (j === 'farmer' || j === 'fisherman')) return -10 + counts[j] / Math.max(1, slots(s, j));
    if (j === 'forager') return 10;
    const cap = slots(s, j);
    const decreed = (s.jobDecrees?.[j] ?? 0) > 0;
    if (j === 'laborer') return decreed ? counts[j] / Math.max(1, cap) : 5 + counts[j] / Math.max(1, cap);
    // Empty jobs always get filled first so no building or profession sits abandoned.
    if (counts[j] === 0) return decreed ? -5 : -2;
    const ratio = counts[j] / Math.max(1, cap);
    return decreed ? ratio - 1 : ratio;
  };
  return open.sort((a, b) => score(a) - score(b))[0];
}

/** Fills open slots proportionally across all jobs, using laborers as a Banished-style backup pool. */
export function hire(s: Sim) {
  const counts = Object.fromEntries((Object.keys(JOBS) as Job[]).map(j => [j, 0])) as Record<Job, number>;
  let living = 0;
  for (const c of s.citizens) {
    if (!c.alive) continue;
    living++;
    if (c.job) counts[c.job]++;
  }
  for (const c of s.citizens) {
    if (!c.alive || c.job || c.age < 16) continue;
    const job = pickOpenJob(s, counts);
    if (!job) break;
    c.job = job;
    counts[job]++;
  }
  // Rebalance backup workers (laborers/foragers) and surplus over-capped workers into empty/needed specialist jobs.
  const target = pickOpenJob(s, counts);
  if (!target || target === 'forager' || target === 'laborer') return;
  const foodSafe = s.stock.food >= living * 12;
  const donorJob = (Object.keys(JOBS) as Job[])
    .filter(j => j !== 'soldier' && j !== target && (
      (j === 'laborer' && counts[j] > 0)
      || (j === 'forager' && counts[j] > 0)
      || (foodSafe && counts[j] > slots(s, j))
      || (foodSafe && counts[target] === 0 && j === 'farmer' && counts[j] > 6 && s.stock.food >= living * 16)
      || (foodSafe && counts[target] === 0 && counts[j] >= 4 && counts[j] / Math.max(1, slots(s, j)) >= 0.8)
    ))
    .sort((a, b) => {
      if (a === 'forager') return -1;
      if (b === 'forager') return 1;
      if (a === 'laborer') return -1;
      if (b === 'laborer') return 1;
      return (counts[b] - slots(s, b)) - (counts[a] - slots(s, a)) || counts[b] - counts[a];
    })[0];
  if (!donorJob) return;
  const worker = s.citizens.find(c => c.alive && c.age >= 16 && c.job === donorJob && !c.carry && !c.haul);
  if (!worker) return;
  release(s, worker);
  worker.job = target;
  worker.goal = null;
  worker.path = [];
}
export function release(s: Sim, c: Citizen) {
  if (!c.alive && c.haul) { s.stock[c.haul.good] += c.haul.qty; c.haul = null; }
  if (c.node !== null && s.nodes[c.node]) s.nodes[c.node].holder = null;
  c.node = null;
  if (s.animals) for (const a of s.animals) if (a.holder === c.id) a.holder = null;
}
const MAX_TREES = 120;
const MAX_SAPLINGS = 16;
export const TREE_GROW_DAYS = 20;
const isClearForTree = (s: Sim, x: number, y: number) => {
  if (x < 1 || y < 1 || x >= SIZE - 1 || y >= SIZE - 1) return false;
  const k = y * SIZE + x;
  if (s.map[k] !== 2 && s.map[k] !== 0) return false;
  if (s.grid.cost[k] === 0) return false;
  if (s.buildings.some(b => x >= b.x - 1 && x <= b.x + b.w && y >= b.y - 1 && y <= b.y + b.h)) return false;
  if (s.roads?.includes(k)) return false;
  if (s.nodes.some(n => n.x === x && n.y === y)) return false;
  return s.grid.region[k] === s.grid.region[s.buildings[0].door.y * SIZE + s.buildings[0].door.x];
};

/** Finds the nearest reachable forest tile that isn't a tracked node yet, so any tree on the map can be cut. */
function claimForestTree(s: Sim, c: Citizen): number {
  const treeCount = s.nodes.filter(n => n.job === 'lumberjack').length;
  if (treeCount >= MAX_TREES) return -1;
  const hubRegion = s.grid.region[s.buildings[0].door.y * SIZE + s.buildings[0].door.x];
  let bestX = -1, bestY = -1, bestDist = Infinity;
  const taken = new Set(s.nodes.map(n => n.y * SIZE + n.x));
  const r = 45;
  for (let y = Math.max(1, c.y - r); y <= Math.min(SIZE - 2, c.y + r); y++) {
    for (let x = Math.max(1, c.x - r); x <= Math.min(SIZE - 2, c.x + r); x++) {
      const k = y * SIZE + x;
      if (s.map[k] !== 2 || taken.has(k) || s.grid.region[k] !== hubRegion) continue;
      if (s.buildings.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) continue;
      const d = Math.abs(x - c.x) + Math.abs(y - c.y);
      if (d < bestDist) { bestDist = d; bestX = x; bestY = y; }
    }
  }
  if (bestX < 0) return -1;
  s.nodes.push({ x: bestX, y: bestY, job: 'lumberjack', amount: JOBS.lumberjack.size, holder: null, regrowAt: 0 });
  return s.nodes.length - 1;
}

const MAX_ROCKS = 60;
/** Finds the nearest reachable walkable tile beside stone that isn't a tracked node yet, so any stone outcrop can be mined. */
function claimStoneRock(s: Sim, c: Citizen): number {
  const rockCount = s.nodes.filter(n => n.job === 'miner').length;
  if (rockCount >= MAX_ROCKS) return -1;
  const hubRegion = s.grid.region[s.buildings[0].door.y * SIZE + s.buildings[0].door.x];
  const taken = new Set(s.nodes.map(n => n.y * SIZE + n.x));
  const besideStone = (x: number, y: number) =>
    (x > 0 && s.map[y * SIZE + x - 1] === 3)
    || (x < SIZE - 1 && s.map[y * SIZE + x + 1] === 3)
    || (y > 0 && s.map[(y - 1) * SIZE + x] === 3)
    || (y < SIZE - 1 && s.map[(y + 1) * SIZE + x] === 3);
  let bestX = -1, bestY = -1, bestDist = Infinity;
  const r = 45;
  for (let y = Math.max(1, c.y - r); y <= Math.min(SIZE - 2, c.y + r); y++) {
    for (let x = Math.max(1, c.x - r); x <= Math.min(SIZE - 2, c.x + r); x++) {
      const k = y * SIZE + x;
      if (s.map[k] === 1 || s.map[k] === 3 || taken.has(k) || s.grid.region[k] !== hubRegion) continue;
      if (!besideStone(x, y)) continue;
      if (s.buildings.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) continue;
      const d = Math.abs(x - c.x) + Math.abs(y - c.y);
      if (d < bestDist) { bestDist = d; bestX = x; bestY = y; }
    }
  }
  if (bestX < 0) return -1;
  s.nodes.push({ x: bestX, y: bestY, job: 'miner', amount: JOBS.miner.size, holder: null, regrowAt: 0 });
  return s.nodes.length - 1;
}

/** Finds a nearby clearing beside an existing tree (or forester lodge) where a forester can plant a new tree. */
function findPlantSpot(s: Sim, c: Citizen): Pos | null {
  if (s.nodes.filter(n => n.job === 'lumberjack').length >= MAX_TREES) return null;
  if (s.nodes.filter(n => n.job === 'lumberjack' && n.regrowAt > 0).length >= MAX_SAPLINGS) return null;
  const lodge = post(s, 'forester');
  const anchors = s.nodes.filter(n => n.job === 'lumberjack');
  const base = lodge ? lodge.door : anchors.length ? anchors[(c.id * 5 + Math.floor(s.tick / 120)) % anchors.length] : s.buildings[0].door;
  const radius = lodge ? 6 : 4;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (!dx && !dy) continue;
      const x = base.x + dx, y = base.y + dy;
      if (isClearForTree(s, x, y)) return { x, y };
    }
  }
  return null;
}

export function planWork(s: Sim, c: Citizen): { target: Pos; ticks: number; why: string } {
  if (c.job === 'builder') return planBuild(s, c);
  const store = s.buildings[0].door;
  if (c.job === 'forester') {
    // Priority 1: replant depleted stumps that aren't already growing saplings.
    let stumpIdx = -1, bestDist = Infinity;
    for (let k = 0; k < s.nodes.length; k++) {
      const n = s.nodes[k];
      if (n.job !== 'lumberjack' || n.amount > 0 || n.regrowAt > 0 || n.holder !== null) continue;
      const d = Math.abs(n.x - c.x) + Math.abs(n.y - c.y);
      if (d < bestDist) { bestDist = d; stumpIdx = k; }
    }
    if (stumpIdx >= 0) {
      s.nodes[stumpIdx].holder = c.id; c.node = stumpIdx;
      return { target: s.nodes[stumpIdx], ticks: workTicks(s, c, JOBS.forester.ticks), why: 'Replanting a tree stump' };
    }
    // Priority 2: plant a new tree in a nearby forest clearing.
    const spot = findPlantSpot(s, c);
    if (spot) return { target: spot, ticks: workTicks(s, c, JOBS.forester.ticks), why: 'Planting a new tree sapling' };
    return { target: store, ticks: 40, why: 'Tending the woodlands' };
  }
  if (c.job === 'quarrier') {
    const mine = post(s, 'quarrier');
    const coming = s.citizens.reduce((n, o) => n + (o.alive && o.job && JOBS[o.job].good === 'stone'
      ? o.carry + (o.node !== null || o.job === 'quarrier' || (o.job === 'miner' && o.reason === 'Mining stone at the mine') ? 1 : 0) : 0), 0);
    const spare = s.stock.stone + coming < capacity(s, 'quarrier');
    if (c.carry >= 5 || !shift(s.tick) || (!spare && c.carry > 0)) {
      return { target: store, ticks: 5, why: c.carry ? 'Delivering stone to the warehouse' : 'Stone storage is full' };
    }
    if (mine && spare) {
      const speed = (mine.level ?? 1) >= 2 ? 60 : JOBS.quarrier.ticks;
      return { target: mine.door, ticks: workTicks(s, c, speed), why: 'Quarrying stone at the mine' };
    }
    return { target: store, ticks: 40, why: !mine ? 'Waiting for a mine' : 'Stone storage is full' };
  }
  if (c.job === 'crafter') {
    const ws = post(s, 'crafter');
    const market = s.buildings.find(b => !b.site && b.type === 'market');
    const mTools = s.marketStock?.tools ?? 0;
    if (c.carry > 0) {
      return { target: market?.door ?? store, ticks: 5, why: 'Selling tools at the market' };
    }
    if (ws && mTools < JOBS.crafter.cap && s.stock.wood >= 6 && s.stock.stone >= 4) {
      return { target: ws.door, ticks: (ws.level ?? 1) >= 2 ? 55 : JOBS.crafter.ticks, why: 'Crafting tools for the market' };
    }
    return { target: ws?.door ?? store, ticks: 40, why: mTools >= JOBS.crafter.cap ? 'Market tool stock is full' : 'Waiting for wood and stone' };
  }
  if (c.job === 'tailor') {
    const tw = post(s, 'tailor');
    const market = s.buildings.find(b => !b.site && b.type === 'market');
    const mClothes = s.marketStock?.clothes ?? 0;
    if (c.carry > 0) {
      return { target: market?.door ?? store, ticks: 5, why: 'Selling clothes at the market' };
    }
    if (tw && mClothes < JOBS.tailor.cap && (s.stock.wool ?? 0) >= 2) {
      return { target: tw.door, ticks: (tw.level ?? 1) >= 2 ? 55 : JOBS.tailor.ticks, why: 'Tailoring citizen clothes' };
    }
    return { target: tw?.door ?? store, ticks: 40, why: !tw ? 'Waiting for a tailor workshop' : mClothes >= JOBS.tailor.cap ? 'Market clothes stock is full' : 'Waiting for wool' };
  }
  if (c.job === 'hunter') {
    const lodge = post(s, 'hunter');
    const cap = capacity(s, 'hunter');
    if (c.carry >= 3 || !shift(s.tick) || (c.carry > 0 && s.stock.food >= cap)) {
      return { target: store, ticks: 5, why: c.carry ? 'Delivering game meat to the warehouse' : 'Food storage is full' };
    }
    if (s.stock.food < cap && s.animals?.length) {
      let best = null, bestDist = Infinity;
      for (const a of s.animals) {
        if (!a.alive || a.holder !== null || isDomestic(a.kind)) continue;
        const d = Math.abs(a.x - c.x) + Math.abs(a.y - c.y);
        if (d < bestDist) { bestDist = d; best = a; }
      }
      if (best) {
        best.holder = c.id;
        const ticks = lodge && (lodge.level ?? 1) >= 2 ? 55 : JOBS.hunter.ticks;
        return { target: { x: best.x, y: best.y }, ticks: workTicks(s, c, ticks), why: `Hunting ${best.kind} for food` };
      }
    }
    return { target: lodge?.door ?? store, ticks: 40, why: !lodge ? 'Waiting for a hunting lodge' : s.stock.food >= cap ? 'Food storage is full' : 'Tracking wildlife' };
  }
  if (c.job === 'shepherd') {
    const pasture = post(s, 'shepherd');
    const cap = capacity(s, 'shepherd');
    if (c.carry >= 4 || !shift(s.tick) || (c.carry > 0 && s.stock.food >= cap)) {
      return { target: store, ticks: 5, why: c.carry ? 'Delivering milk and wool to the warehouse' : 'Food storage is full' };
    }
    if (pasture && s.stock.food < cap && s.animals?.length) {
      let best = null, bestDist = Infinity;
      for (const a of s.animals) {
        if (!a.alive || a.holder !== null || !isDomestic(a.kind)) continue;
        const d = Math.abs(a.x - c.x) + Math.abs(a.y - c.y);
        if (d < bestDist) { bestDist = d; best = a; }
      }
      if (best) {
        best.holder = c.id;
        const ticks = (pasture.level ?? 1) >= 2 ? 50 : JOBS.shepherd.ticks;
        return { target: { x: best.x, y: best.y }, ticks: workTicks(s, c, ticks), why: `Tending ${best.kind} at the pasture` };
      }
    }
    return { target: pasture?.door ?? store, ticks: 40, why: !pasture ? 'Waiting for a pasture' : s.stock.food >= cap ? 'Food storage is full' : 'Watching the pasture' };
  }
  if (c.job === 'laborer') {
    const site = currentSite(s);
    // Priority 1: deliver whatever is already being hauled (to building site if open, else warehouse).
    if (c.haul) {
      if (site && site.site![c.haul.good] < costOf(site)[c.haul.good]) {
        return { target: site.door, ticks: 5, why: `Hauling ${c.haul.good} to the building site` };
      }
      return { target: store, ticks: 5, why: `Delivering ${c.haul.good} to the warehouse` };
    }
    // Priority 2: pick up building materials for an active construction site (freeing builders to hammer).
    if (site && needed(s)) {
      return { target: store, ticks: 5, why: 'Hauling materials for builders' };
    }
    // Priority 3: clear nearby trees/stone when stock is low (slower than specialists; leaves stumps for foresters).
    const needWood = s.stock.wood < 40;
    const needStone = s.stock.stone < 20;
    if (shift(s.tick) && (needWood || needStone)) {
      const wantJob: Job | null = needWood && (s.stock.wood <= s.stock.stone * 2 || !needStone) ? 'lumberjack' : needStone ? 'miner' : null;
      if (wantJob) {
        let bestIdx = -1, bestDist = Infinity;
        for (let k = 0; k < s.nodes.length; k++) {
          const n = s.nodes[k];
          if (n.job !== wantJob || n.amount <= 0 || n.holder !== null) continue;
          const d = Math.abs(n.x - c.x) + Math.abs(n.y - c.y);
          if (d < bestDist) { bestDist = d; bestIdx = k; }
        }
        if (bestIdx < 0 && wantJob === 'lumberjack') bestIdx = claimForestTree(s, c);
        if (bestIdx < 0 && wantJob === 'miner') bestIdx = claimStoneRock(s, c);
        if (bestIdx >= 0) {
          s.nodes[bestIdx].holder = c.id;
          c.node = bestIdx;
          const slowTicks = wantJob === 'lumberjack' ? 95 : 115;
          return {
            target: s.nodes[bestIdx],
            ticks: workTicks(s, c, slowTicks),
            why: wantJob === 'lumberjack' ? 'Clearing trees for wood' : 'Clearing loose stone',
          };
        }
      }
    }
    const finished = s.buildings.filter(b => !b.site);
    const roam = finished[(c.id * 9 + Math.floor(s.tick / 120)) % finished.length]?.door ?? store;
    return { target: roam, ticks: 40, why: 'Helping around town' };
  }
  if (c.job === 'forager') {
    const cap = capacity(s, 'forager');
    if (c.carry >= 5 || !shift(s.tick) || s.stock.food >= cap) {
      return { target: store, ticks: 5, why: c.carry ? 'Delivering foraged food to the warehouse' : 'Food storage is full' };
    }
    const woods = s.nodes.filter(n => n.job === 'lumberjack' || n.job === 'farmer');
    const spot = woods.length ? woods[(c.id * 7 + Math.floor(s.tick / 120)) % woods.length] : store;
    return { target: { x: spot.x, y: spot.y }, ticks: workTicks(s, c, JOBS.forager.ticks), why: 'Foraging for wild food' };
  }
  const at = post(s, c.job);
  if (at) {
    const tr = c.training ?? 0;
    const finished = s.buildings.filter(b => !b.site);
    const patrolSpot = finished[(c.id * 11 + Math.floor(s.tick / 120)) % finished.length]?.door ?? at.door;
    if (c.job === 'guard') {
      return { target: patrolSpot, ticks: 45, why: 'Patrolling the town' };
    }
    if (c.job === 'soldier' && tr >= 100 && (s.armyPosture === 'patrol' || s.armyPosture === 'march')) {
      return { target: patrolSpot, ticks: 45, why: 'Trained soldier on patrol' };
    }
    const why = c.job === 'soldier'
      ? (tr >= 100 ? 'Trained soldier on duty'
        : at.type === 'training_ground' ? `Training at the training ground (${tr}%)`
        : at.type === 'barracks' ? `Drilling at the barracks (${tr}%)`
        : `Basic drilling near warehouse (${tr}%)`)
      : c.job === 'merchant' ? 'Running the market stalls'
      : c.job === 'mason' ? 'Cutting stone blocks for builders'
      : 'Teaching the children';
    return { target: at.door, ticks: 60, why };
  }
  const def = JOBS[c.job!];
  // Buy a tool from the market storage if available and affordable (+25% output speed).
  if (!c.toolDays && ['farmer', 'fisherman', 'lumberjack', 'miner'].includes(c.job!)) {
    buyTool(s, c);
  }
  // Count goods already on the way (including miners and quarriers at a placed mine), so storage never overfills.
  const coming = s.citizens.reduce((n, o) => n + (o.alive && o.job && JOBS[o.job].good === def.good
    ? o.carry + (o.node !== null || o.job === 'quarrier' || (o.job === 'miner' && o.reason === 'Mining stone at the mine') ? 1 : 0) : 0), 0);
  const spare = s.stock[def.good] + coming < capacity(s, c.job!);
  // Pick the nearest free node to the citizen (tie-break by node index for determinism).
  let i = -1;
  if (c.carry < 5 && shift(s.tick) && spare) {
    let bestDist = Infinity;
    for (let k = 0; k < s.nodes.length; k++) {
      const n = s.nodes[k];
      if (n.job !== c.job || n.amount <= 0 || n.holder !== null) continue;
      const d = Math.abs(n.x - c.x) + Math.abs(n.y - c.y);
      if (d < bestDist) { bestDist = d; i = k; }
    }
  }
  // If all tracked lumberjack nodes are depleted or busy, cut any other reachable forest tree on the map.
  if (i < 0 && c.job === 'lumberjack' && c.carry < 5 && shift(s.tick) && spare) {
    i = claimForestTree(s, c);
  }
  // A finished mine provides unlimited stone even when loose rock nodes are exhausted or busy.
  if (i < 0 && c.job === 'miner' && c.carry < 5 && shift(s.tick) && spare) {
    const mine = s.buildings.find(b => !b.site && b.type === 'mine');
    if (mine) {
      return { target: mine.door, ticks: workTicks(s, c, def.ticks), why: 'Mining stone at the mine' };
    }
    i = claimStoneRock(s, c);
  }
  if (i < 0) {
    if (c.carry) return { target: store, ticks: 5, why: `Delivering ${def.good} to the warehouse` };
    const finished = s.buildings.filter(b => !b.site);
    const roam = finished[(c.id * 9 + Math.floor(s.tick / 120)) % finished.length]?.door ?? store;
    return {
      target: roam, ticks: 30,
      why: !spare ? `${def.good[0].toUpperCase()}${def.good.slice(1)} storage is full` : 'No free work site',
    };
  }
  s.nodes[i].holder = c.id; c.node = i;
  const toolNote = c.toolDays ? ' (with tool)' : '';
  return { target: s.nodes[i], ticks: workTicks(s, c, def.ticks), why: `Working to gather ${def.good}${toolNote}` };
}
export function finishWork(s: Sim, c: Citizen) {
  if (c.job === 'builder') return finishBuild(s, c);
  const door = s.buildings[0].door;
  if (c.job === 'forester') {
    if (c.node !== null) {
      const n = s.nodes[c.node];
      if (n && n.job === 'lumberjack' && n.amount === 0 && n.regrowAt === 0) {
        n.regrowAt = s.tick + TREE_GROW_DAYS * DAY; c.xp += 2;
        s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `${c.name} planted a tree sapling (${TREE_GROW_DAYS}d to grow)`, at: { x: n.x, y: n.y } });
        if (s.log.length > 100) s.log.pop();
      }
      release(s, c);
    } else if (
      isClearForTree(s, c.x, c.y)
      && s.nodes.filter(n => n.job === 'lumberjack').length < MAX_TREES
      && s.nodes.filter(n => n.job === 'lumberjack' && n.regrowAt > 0).length < MAX_SAPLINGS
    ) {
      s.nodes.push({ x: c.x, y: c.y, job: 'lumberjack', amount: 0, holder: null, regrowAt: s.tick + TREE_GROW_DAYS * DAY });
      c.xp += 2;
    }
    if (s.treasury.coins >= 100) servicePay(s, c);
    return;
  }
  if (c.job === 'quarrier') {
    const mine = post(s, 'quarrier');
    if (c.x === door.x && c.y === door.y && c.carry > 0) { sell(s, c, 'stone'); return; }
    if (mine && c.x === mine.door.x && c.y === mine.door.y && c.carry < 5 && s.stock.stone < capacity(s, 'quarrier')) {
      c.carry++; c.xp++; s.produced.stone++;
    }
    return;
  }
  if (c.job === 'crafter') {
    const ws = post(s, 'crafter');
    const market = s.buildings.find(b => !b.site && b.type === 'market');
    const sellAt = market?.door ?? door;
    if (c.carry > 0 && c.x === sellAt.x && c.y === sellAt.y) { sell(s, c, 'tools'); return; }
    if (ws && c.x === ws.door.x && c.y === ws.door.y && (s.marketStock?.tools ?? 0) < JOBS.crafter.cap && s.stock.wood >= 2 && s.stock.stone >= 1) {
      s.stock.wood -= 2; s.used.wood += 2;
      s.stock.stone -= 1; s.used.stone += 1;
      c.carry++;
      s.produced.tools = (s.produced.tools ?? 0) + 1;
    }
    return;
  }
  if (c.job === 'tailor') {
    const tw = post(s, 'tailor');
    const market = s.buildings.find(b => !b.site && b.type === 'market');
    const sellAt = market?.door ?? door;
    if (c.carry > 0 && c.x === sellAt.x && c.y === sellAt.y) { sell(s, c, 'clothes'); return; }
    if (tw && c.x === tw.door.x && c.y === tw.door.y && (s.marketStock?.clothes ?? 0) < JOBS.tailor.cap && (s.stock.wool ?? 0) >= 2) {
      s.stock.wool -= 2; s.used.wool = (s.used.wool ?? 0) + 2;
      c.carry++;
      c.xp += 2;
      s.produced.clothes = (s.produced.clothes ?? 0) + 1;
    }
    return;
  }
  if (c.job === 'hunter') {
    if (c.x === door.x && c.y === door.y && c.carry > 0) { sell(s, c, 'food'); return; }
    const prey = s.animals?.find(a => a.alive && a.holder === c.id);
    if (prey) {
      prey.alive = false;
      prey.holder = null;
      c.carry += prey.food;
      c.xp += 2;
      s.produced.food += prey.food;
      if (prey.kind !== 'rabbit') {
        s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `${c.name} hunted a ${prey.kind} (+${prey.food} food)`, at: { x: prey.x, y: prey.y } });
        if (s.log.length > 100) s.log.pop();
      }
    }
    return;
  }
  if (c.job === 'shepherd') {
    if (c.x === door.x && c.y === door.y && c.carry > 0) { sell(s, c, 'food'); return; }
    const stockAnimal = s.animals?.find(a => a.alive && isDomestic(a.kind) && a.holder === c.id);
    if (stockAnimal) {
      stockAnimal.holder = null;
      stockAnimal.state = 'graze';
      c.carry += stockAnimal.food; // meat / milk
      c.xp += 2;
      s.produced.food += stockAnimal.food;
      // Sheep also yield wool for the tailor workshop.
      if (stockAnimal.kind === 'sheep' && (s.stock.wool ?? 0) < 40) {
        s.stock.wool = (s.stock.wool ?? 0) + 1;
        s.produced.wool = (s.produced.wool ?? 0) + 1;
      }
    }
    return;
  }
  if (c.job === 'laborer') {
    const site = currentSite(s);
    if (c.haul) {
      if (site && site.site![c.haul.good] < costOf(site)[c.haul.good] && c.x === site.door.x && c.y === site.door.y) {
        return finishBuild(s, c);
      }
      if (c.x === door.x && c.y === door.y) {
        const g = c.haul.good;
        const room = g === 'wood' ? Math.max(0, capacity(s, 'lumberjack') - s.stock.wood) : Math.max(0, capacity(s, 'miner') - s.stock.stone);
        const drop = Math.min(c.haul.qty, room);
        if (drop > 0) {
          s.stock[g] += drop;
          c.haul.qty -= drop;
          if (s.treasury.coins >= 100) servicePay(s, c);
        }
        if (c.haul.qty <= 0) c.haul = null;
      }
      return;
    }
    if (c.node !== null) {
      const n = s.nodes[c.node];
      if (n && n.amount > 0 && (n.job === 'lumberjack' || n.job === 'miner')) {
        const g: 'wood' | 'stone' = n.job === 'lumberjack' ? 'wood' : 'stone';
        c.haul = { good: g, qty: 1 };
        c.xp++;
        s.produced[g]++;
        if (--n.amount === 0 && n.job !== 'lumberjack') n.regrowAt = s.tick + 20 * DAY;
      }
      release(s, c);
      return;
    }
    if (site && needed(s) && c.x === door.x && c.y === door.y) {
      return finishBuild(s, c);
    }
    return;
  }
  if (c.job === 'forager') {
    if (c.carry >= 5 || (c.x === door.x && c.y === door.y && c.carry > 0)) {
      if (c.x === door.x && c.y === door.y) sell(s, c, 'food');
      return;
    }
    if (s.stock.food < capacity(s, 'forager')) {
      c.carry++; c.xp++; s.produced.food++;
    }
    return;
  }
  const activePost = post(s, c.job);
  if (activePost) {
    if (c.job === 'soldier') {
      const prev = c.training ?? 0;
      if (prev < 100) {
        const gain = activePost.type === 'training_ground' ? 20 : activePost.type === 'barracks' ? 12 : 8;
        c.training = Math.min(100, prev + gain);
        c.xp += activePost.type === 'training_ground' ? 3 : 1;
        if (c.training >= 100) {
          s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `${c.name} completed training and is now a ready soldier` });
          if (s.log.length > 100) s.log.pop();
        }
      }
    }
    return servicePay(s, c);
  }
  const def = JOBS[c.job!];
  if (c.node === null) {
    if (c.x === door.x && c.y === door.y) { sell(s, c, def.good); return; }
    if (c.job === 'miner') {
      const mine = s.buildings.find(b => !b.site && b.type === 'mine');
      if (mine && c.x === mine.door.x && c.y === mine.door.y && s.stock.stone < capacity(s, 'miner')) {
        c.carry++; c.xp++; s.produced.stone++;
      }
    }
    return;
  }
  const n = s.nodes[c.node];
  c.carry++; c.xp++; s.produced[def.good]++;
  // Cut trees do not regrow naturally — only foresters can replant them as slow-growing saplings.
  if (!renewable(n.job) && --n.amount === 0 && n.job !== 'lumberjack') n.regrowAt = s.tick + 20 * DAY;
  release(s, c);
}
