import { SIZE, type Building, type BuildingType, type Citizen, type Pos } from '../shared/types';
import { makeGrid } from './path';
import { connectRoad } from './settle';
import { pay, builderPay, fund } from './economy';
import { hire } from './jobs';
import { spawnLivestockAt, spawnSheepAt } from './wildlife';
import type { Sim } from './sim';
export const COST = { wood: 20, stone: 5 }, WORK = 600, BEDS = 4;
const GOODS = ['wood', 'stone'] as const;
export const BUILDING_COST: Partial<Record<BuildingType, { wood: number; stone: number; work: number; w: number; h: number }>> = {
  house: { wood: 20, stone: 5, work: 600, w: 3, h: 3 },
  school: { wood: 20, stone: 5, work: 600, w: 3, h: 3 },
  guardpost: { wood: 20, stone: 5, work: 600, w: 3, h: 3 },
  market: { wood: 20, stone: 5, work: 600, w: 3, h: 3 },
  workshop: { wood: 20, stone: 5, work: 600, w: 3, h: 3 },
  well: { wood: 10, stone: 5, work: 360, w: 2, h: 2 },
  granary: { wood: 20, stone: 5, work: 600, w: 3, h: 3 },
  jail: { wood: 15, stone: 5, work: 540, w: 3, h: 3 },
  barracks: { wood: 20, stone: 5, work: 600, w: 3, h: 3 },
  training_ground: { wood: 15, stone: 5, work: 420, w: 3, h: 3 },
  forester_lodge: { wood: 15, stone: 5, work: 420, w: 3, h: 3 },
  hunting_lodge: { wood: 15, stone: 5, work: 420, w: 3, h: 3 },
  pasture: { wood: 15, stone: 0, work: 420, w: 3, h: 3 },
  sheep_farm: { wood: 15, stone: 5, work: 420, w: 3, h: 3 },
  tailor_workshop: { wood: 20, stone: 5, work: 540, w: 3, h: 3 },
  mason: { wood: 15, stone: 10, work: 480, w: 3, h: 3 },
  farm: { wood: 15, stone: 0, work: 480, w: 3, h: 3 },
  mine: { wood: 20, stone: 0, work: 540, w: 3, h: 3 },
};
export const buildingBeds = (b: Building) => b.type !== 'house' || b.site ? 0 : (b.level ?? 1) >= 2 ? 6 : BEDS;
export const costOf = (b: Building | undefined) => b ? (BUILDING_COST[b.type] ?? { wood: 20, stone: 5, work: 600, w: 3, h: 3 }) : { wood: 20, stone: 5, work: 600, w: 3, h: 3 };
const current = (s: Sim) => s.buildings.find(b => b.site);

/** Flat grass plot (optionally preferring spots near a terrain type) that keeps every door and work site connected. */
function findSite(s: Sim, w = 3, h = 3, preferTerrain?: number) {
  const hub = s.buildings[0].door;
  const spots: (Pos & { d: number })[] = [];
  for (let y = Math.max(1, hub.y - 30); y < Math.min(SIZE - h - 2, hub.y + 30); y++)
    for (let x = Math.max(1, hub.x - 30); x < Math.min(SIZE - w - 2, hub.x + 30); x++) {
      let d = Math.abs(x - hub.x) + Math.abs(y - hub.y);
      if (preferTerrain !== undefined) {
        // Bonus if adjacent/nearby tiles match the preferred biome (fertile for farm, stone for mine).
        let near = 0;
        for (let dy = -3; dy <= h + 2; dy++) {
          for (let dx = -3; dx <= w + 2; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE && s.map[ny * SIZE + nx] === preferTerrain) near++;
          }
        }
        d -= Math.min(18, near * 2);
      }
      spots.push({ x, y, d });
    }
  spots.sort((a, b) => a.d - b.d || a.y - b.y || a.x - b.x);
  for (const { x, y } of spots) {
    const inside = (p: Pos) => p.x >= x && p.x < x + w && p.y >= y && p.y < y + h;
    const near = s.buildings.some(b => x < b.x + b.w + 1 && x + w + 1 > b.x && y < b.y + b.h + 1 && y + h + 1 > b.y);
    if (near || s.nodes.some(inside)) continue;
    const cost = Uint8Array.from(s.grid.cost);
    let flat = true;
    for (let j = 0; j <= h; j++)
      for (let i = 0; i < w; i++) {
        const k = (y + j) * SIZE + x + i;
        if (s.map[k] !== 0 || cost[k] !== 1) flat = false;
        if (j < h) cost[k] = 0;
      }
    if (!flat) continue;
    const grid = makeGrid(cost), door = { x: x + (w >> 1), y: y + h };
    const region = (p: Pos) => grid.region[p.y * SIZE + p.x];
    if ([door, ...s.nodes, ...s.buildings.map(b => b.door)].every(p => region(p) === region(hub)))
      return { x, y, w, h, door, grid, inside };
  }
  return null;
}

export function cancel(s: Sim) {
  const b = current(s);
  if (!b) return;
  for (const g of GOODS) {
    s.stock[g] += b.site![g];
    pay(s, s.market, s.treasury, Math.min(s.market.coins, b.site![g] * s.price[g]), 'refund');
  }
  s.buildings.splice(s.buildings.indexOf(b), 1);
  const cost = Uint8Array.from(s.grid.cost);
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) cost[(b.y + j) * SIZE + b.x + i] = 1;
  s.grid = makeGrid(cost);
}

/** Daily: drop a stalled project, or start the next needed building. */
export function govern(s: Sim) {
  const b = current(s);
  if (b) {
    if (++b.site!.idle > 5) cancel(s);
    return;
  }
  const has = (type: BuildingType) => s.buildings.some(o => o.type === type);
  const folk = s.citizens.filter(c => c.alive);
  const type: BuildingType | null = folk.some(c => c.home === null) ? 'house'
    : !has('training_ground') && s.army > 0 && s.stock.wood >= 15 && s.stock.stone >= 5 ? 'training_ground'
    : !has('mine') && s.stock.wood >= 20 && s.stock.stone < 10 ? 'mine'
    : !has('school') && folk.filter(c => c.age < 16).length >= 3 ? 'school'
    : !has('guardpost') && s.crimes.length ? 'guardpost'
    : !has('farm') && s.stock.wood >= 15 && (s.stock.food < folk.length * 15 || folk.length >= 28 || s.decrees.some(d => d.kind === 'food' && (d.state === 'Active' || d.state === 'Blocked'))) ? 'farm'
    : !has('mine') && s.stock.wood >= 20 && (s.stock.stone < 12 || folk.length >= 28) ? 'mine'
    : !has('forester_lodge') && s.stock.wood >= 15 && s.stock.stone >= 5 && folk.some(c => c.job === 'forester') ? 'forester_lodge'
    : !has('hunting_lodge') && s.stock.wood >= 15 && s.stock.stone >= 5 && (s.animals?.some(a => a.alive) ?? false) && (s.stock.food < folk.length * 16 || folk.length >= 26) ? 'hunting_lodge'
    : !has('pasture') && s.stock.wood >= 15 && (s.stock.food < folk.length * 18 || folk.length >= 26) ? 'pasture'
    : !has('sheep_farm') && s.stock.wood >= 15 && s.stock.stone >= 5 && folk.length >= 26 ? 'sheep_farm'
    : !has('tailor_workshop') && s.stock.wood >= 20 && s.stock.stone >= 5 && (has('sheep_farm') || has('pasture')) ? 'tailor_workshop'
    : !has('mason') && s.stock.wood >= 15 && s.stock.stone >= 10 && folk.length >= 28 ? 'mason'
    : s.stock.wood >= 25 && s.stock.stone >= 10 && s.treasury.coins >= 200 ? (
      !has('market') ? 'market'
      : !has('workshop') ? 'workshop'
      : !has('well') ? 'well'
      : !has('granary') && folk.length >= 28 ? 'granary'
      : !has('jail') && s.crimes.filter(k => k.state === 'convicted').length >= 2 ? 'jail'
      : !has('barracks') && s.army >= 3 ? 'barracks'
      : null
    ) : null;
  if (!type) return;
  const spec = BUILDING_COST[type] ?? { w: 3, h: 3 };
  const prefer = type === 'farm' || type === 'pasture' || type === 'sheep_farm' ? 4 : type === 'mine' || type === 'mason' ? 3 : type === 'forester_lodge' || type === 'hunting_lodge' ? 2 : undefined;
  const spot = findSite(s, spec.w, spec.h, prefer);
  if (!spot) return;
  s.grid = spot.grid;
  s.buildings.push({ type, x: spot.x, y: spot.y, w: spot.w, h: spot.h, door: spot.door, level: 1, site: { wood: 0, stone: 0, done: 0, idle: 0 } });
  for (const c of s.citizens) {
    if (spot.inside(c)) { c.x = spot.door.x; c.y = spot.door.y; }
    c.path = []; if (c.goal !== 'SLEEP') c.goal = null;
  }
}

export function upgradeBuilding(s: Sim, index: number) {
  const b = s.buildings[index];
  if (!b || b.site || (b.level ?? 1) >= 2) return;
  if (!['house', 'warehouse', 'workshop', 'granary', 'farm', 'mine', 'forester_lodge', 'hunting_lodge', 'pasture', 'sheep_farm', 'tailor_workshop', 'mason'].includes(b.type)) return;
  const wood = 10, stone = 5, coins = wood * s.price.wood + stone * s.price.stone;
  if (s.stock.wood < wood || s.stock.stone < stone || s.treasury.coins < coins) return;
  if (!pay(s, s.treasury, s.market, coins, 'upgrade')) return;
  s.stock.wood -= wood; s.used.wood += wood;
  s.stock.stone -= stone; s.used.stone += stone;
  b.level = 2;
  s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `Upgraded ${b.type} to level 2`, at: { x: b.x, y: b.y } });
  if (b.type === 'house') {
    const homeless = s.citizens.filter(o => o.alive && o.home === null).slice(0, 2);
    homeless.forEach(o => { o.home = index; });
  }
}

export function needed(s: Sim) {
  const b = current(s);
  if (!b) return null;
  const need = costOf(b);
  for (const g of GOODS) {
    const coming = s.citizens.reduce((n, c) => n + (c.haul?.good === g ? c.haul.qty : 0), 0);
    const want = need[g] - b.site![g] - coming;
    const qty = Math.min(5, want, s.stock[g], Math.floor(fund(s).coins / s.price[g]));
    if (qty > 0) return { good: g, qty };
  }
  return null;
}
export const currentSite = (s: Sim) => current(s);
const supplied = (s: Sim) => {
  const b = current(s);
  if (!b) return false;
  const need = costOf(b);
  return GOODS.every(g => b.site![g] >= need[g]);
};
export const hasBuildWork = (s: Sim) => {
  if (needed(s) || supplied(s)) return true;
  // Idle builders craft tools for the market at a finished workshop if materials are plentiful.
  return s.buildings.some(b => !b.site && b.type === 'workshop')
    && (s.marketStock?.tools ?? 0) < 15 && s.stock.wood >= 12 && s.stock.stone >= 8;
};

export function planBuild(s: Sim, c: Citizen): { target: Pos; ticks: number; why: string } {
  const b = current(s), store = s.buildings[0].door;
  if (c.haul) return { target: b?.door ?? store, ticks: 5, why: `Carrying ${c.haul.good} ${b ? 'to the building site' : 'back to the warehouse'}` };
  if (needed(s)) return { target: store, ticks: 5, why: 'Collecting building materials' };
  if (b && supplied(s)) return { target: b.door, ticks: 30, why: `Building a ${b.type}` };
  const workshop = s.buildings.find(o => !o.site && o.type === 'workshop');
  if (workshop && (s.marketStock?.tools ?? 0) < 15 && s.stock.wood >= 12 && s.stock.stone >= 8) {
    return { target: workshop.door, ticks: (workshop.level ?? 1) >= 2 ? 45 : 60, why: 'Crafting tools for the market' };
  }
  return { target: store, ticks: 30, why: 'Waiting for a project' };
}

export function finishBuild(s: Sim, c: Citizen) {
  const b = current(s), store = s.buildings[0].door;
  const at = (p: Pos) => c.x === p.x && c.y === p.y;
  if (c.haul) {
    if (b && at(b.door)) { b.site![c.haul.good] += c.haul.qty; b.site!.idle = 0; c.haul = null; builderPay(s, c); }
    else if (!b && at(store)) { s.stock[c.haul.good] += c.haul.qty; c.haul = null; }
    return;
  }
  const load = needed(s);
  if (load && at(store)) {
    pay(s, fund(s), s.market, load.qty * s.price[load.good], 'materials');
    s.stock[load.good] -= load.qty; c.haul = load; return;
  }
  const workshop = s.buildings.find(o => !o.site && o.type === 'workshop');
  if (!b && workshop && at(workshop.door) && s.stock.wood >= 2 && s.stock.stone >= 1 && (s.marketStock?.tools ?? 0) < 15) {
    s.stock.wood -= 2; s.used.wood += 2;
    s.stock.stone -= 1; s.used.stone += 1;
    if (!s.marketStock) s.marketStock = { food: 0, wood: 0, stone: 0, tools: 0, wool: 0, clothes: 0 };
    s.marketStock.tools = (s.marketStock.tools ?? 0) + 1;
    s.produced.tools = (s.produced.tools ?? 0) + 1;
    builderPay(s, c);
    return;
  }
  if (!b || !at(b.door) || !supplied(s)) return;
  const need = costOf(b);
  const masonYard = s.buildings.find(o => !o.site && o.type === 'mason');
  const buildGain = masonYard ? ((masonYard.level ?? 1) >= 2 ? 44 : 38) : 30;
  b.site!.done += buildGain; b.site!.idle = 0; builderPay(s, c);
  if (b.site!.done < need.work) return;
  for (const g of GOODS) s.used[g] += need[g];
  delete b.site;
  s.roads = connectRoad(s.roads ?? [], b.door, store);
  if (b.type === 'pasture') spawnLivestockAt(s, b);
  if (b.type === 'sheep_farm') spawnSheepAt(s, b);
  if (b.type !== 'house') { hire(s); return; }
  const index = s.buildings.indexOf(b);
  s.citizens.filter(o => o.alive && o.home === null).slice(0, BEDS).forEach(o => { o.home = index; });
}
