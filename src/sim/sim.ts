import { SIZE, type Citizen, type Difficulty, type GameMode, type Goal, type Pos } from '../shared/types';
import { startWorld } from './settle';
import { findPath, PATH_BUDGET } from './path';
import { government, dailyCourt, reviewDecrees } from './government';
import { history, chronicle, recordSeries } from './history';
import { society, dailySociety, onStrike } from './society';
import { dynasty, dailyDynasty } from './dynasty';
import { realm, dailyRealm } from './realm';
import { makeWildlife, dailyWildlife, updateWildlife } from './wildlife';
import { dailyEvent } from './events';
import { dailyGoals } from './goals';
import { DAY } from './clock';
import { economy, canEat, buyMeal, dailyMoney, inherit } from './economy';
import { govern, hasBuildWork } from './build';
import { capacity, JOBS, makeNodes, hire, release, shift, planWork, finishWork } from './jobs';
const NAMES = 'Ada Bram Cora Dain Edda Finn Greta Hal Ivy Joren Kesa Lorn Mira Nils Orla Penn Quill Rosa Sten Tova Ulf Vera Wim Yara Zeb'.split(' ');

export function createSim(seed: number, population = 25, mode: GameMode = 'kingdom', difficulty: Difficulty = 'normal') {
  const world = startWorld(seed);
  const hub = world.buildings[0].door;
  const startCoins = difficulty === 'easy' ? 1400 : difficulty === 'hard' ? 750 : 1000;
  const startFood = difficulty === 'easy' ? 750 : difficulty === 'hard' ? 520 : 600;
  const econ = economy();
  econ.treasury.coins = startCoins;
  const citizens: Citizen[] = Array.from({ length: population }, (_, id) => ({
    id, name: NAMES[id % NAMES.length], x: hub.x, y: hub.y, alive: true, hunger: 500 + (id * 137) % 400, energy: 1000, health: 1000,
    home: id < 16 ? 1 + (id >> 2) : null, goal: null, reason: 'Waking up', path: [], walk: 0, busy: 0, job: null, node: null, carry: 0,
    age: 18 + (id * 7) % 23, parents: [], xp: 0, spouse: null, thefts: 0, happiness: 600, coins: 20, owed: 0, haul: null,
    education: 'none', toolDays: 0, jailedUntil: 0,
  }));
  return {
    ...econ, ...government(), ...history(), ...society(), ...dynasty(), ...realm(),
    ...makeWildlife(seed, world),
    event: null as { key: string; until: number } | null,
    goals: [] as string[], seed, tick: 0, citizens, ...world, nodes: makeNodes(world),
    stock: { food: startFood, wood: 40, stone: 30, tools: 0, wool: 0, clothes: 0 },
    produced: { food: 0, wood: 0, stone: 0, tools: 0, wool: 0, clothes: 0 },
    eaten: 0,
    used: { food: 0, wood: 0, stone: 0, tools: 0, wool: 0, clothes: 0 },
    mode, difficulty,
    lastTickMs: 0, pathQueue: 0, pathExpansions: 0,
  };
}
export type Sim = ReturnType<typeof createSim>;
const night = (tick: number) => { const t = (tick + 360) % DAY; return t >= 1260 || t < 360; };

function idleTarget(s: Sim, c: Citizen): Pos {
  const hub = s.buildings[0].door;
  const hubRegion = s.grid.region[hub.y * SIZE + hub.x];
  const finished = s.buildings.filter(b => !b.site);
  const pick = finished[(c.id * 13 + Math.floor(s.tick / 90)) % finished.length] ?? s.buildings[0];
  const base = pick.door;
  // Walk to a nearby walkable tile around the chosen building so the whole town feels alive.
  for (let attempt = 0; attempt < 6; attempt++) {
    const dx = ((c.id * 7 + Math.floor(s.tick / 30) + attempt * 3) % 7) - 3;
    const dy = ((c.id * 5 + Math.floor(s.tick / 30) + attempt * 5) % 7) - 3;
    const x = base.x + dx, y = base.y + dy;
    if (x < 1 || y < 1 || x >= SIZE - 1 || y >= SIZE - 1) continue;
    const k = y * SIZE + x;
    if (s.grid.cost[k] > 0 && s.grid.region[k] === hubRegion) return { x, y };
  }
  return base;
}

function think(s: Sim, c: Citizen, pathStats: { expansions: number }) {
  const lack = (v: number) => ((1000 - v) ** 2 / 1000) | 0;
  const eat = c.hunger < 600 && canEat(s, c) ? lack(c.hunger) : 0;
  const forage = !eat && c.hunger < 300 && s.stock.food === 0 ? lack(c.hunger) : 0;
  const sleep = (night(s.tick) && c.energy < 800) || c.energy < 250 ? lack(c.energy) + (night(s.tick) ? 250 : 0) : 0;
  const full = !c.job || s.stock[JOBS[c.job].good] >= capacity(s, c.job);
  const able = c.job === 'builder' ? hasBuildWork(s)
    : c.job === 'laborer' ? (hasBuildWork(s) || s.stock.wood < 40 || s.stock.stone < 20)
    : !full;
  const jailed = !!c.jailedUntil && Math.floor(s.tick / DAY) < c.jailedUntil;
  const striking = !jailed && !!c.job && onStrike(s, c);
  const work = !jailed && !striking && (c.carry > 0 || c.haul || (able && c.age >= 16 && shift(s.tick) && c.energy > 150)) ? 450 : 0;
  const top = Math.max(eat, forage, sleep, work);
  const goal: Goal = top <= 50 ? 'IDLE' : top === eat ? 'EAT' : top === forage ? 'FORAGE' : top === sleep ? 'SLEEP' : 'WORK';
  release(s, c);
  const hub = s.buildings[0].door;
  let target: Pos = hub;
  if (goal === 'EAT') {
    const home = c.home !== null ? s.buildings[c.home] : null;
    const market = s.buildings.find(b => !b.site && b.type === 'market');
    target = home && (s.pantries?.[c.home!] ?? 0) > 0 ? home.door : market?.door ?? hub;
  }
  if (goal === 'SLEEP') target = c.home === null ? c : s.buildings[c.home].door;
  if (goal === 'FORAGE') {
    const f = s.nodes.find(n => n.job === 'lumberjack' || n.job === 'farmer');
    target = f ? { x: f.x, y: f.y } : hub;
  }
  if (goal === 'IDLE') target = idleTarget(s, c);
  let labor = 0, why = '';
  if (goal === 'WORK') ({ target, ticks: labor, why } = planWork(s, c));
  const path = findPath(s.grid, c, target, pathStats);
  c.goal = goal;
  c.path = path ?? [];
  c.busy = goal === 'EAT' ? 20 : goal === 'FORAGE' ? 120 : goal === 'IDLE' ? 60 : labor;
  c.reason = goal === 'WORK' ? why
    : goal === 'EAT' ? 'Going to eat because they are hungry'
    : goal === 'FORAGE' ? 'Foraging for food in the wild'
    : goal === 'SLEEP' ? (c.home === null ? 'Sleeping outdoors with no home' : 'Heading home to sleep')
    : jailed ? 'Serving a brief jail sentence'
    : striking ? 'On strike over taxes or housing'
    : 'Nothing pressing, taking a walk';
}

export function step(s: Sim) {
  s.tick++;
  const pathStats = { expansions: 0 };
  if (s.tick % DAY === 1) {
    dailyMoney(s); govern(s); dailyCourt(s); dailySociety(s); dailyDynasty(s); dailyWildlife(s); dailyRealm(s); dailyEvent(s); dailyGoals(s); recordSeries(s);
  }
  updateWildlife(s);
  if (s.tick % 60 === 0) reviewDecrees(s);
  if (s.tick % 10 === 0) chronicle(s); // keeps alert text in step with the top bar
  if (s.tick % 60 === 1) hire(s);
  for (const n of s.nodes) if (n.regrowAt && s.tick >= n.regrowAt) { n.amount = JOBS[n.job].size; n.regrowAt = 0; }
  const roadSet = s.roads?.length ? new Set(s.roads) : null;
  for (const c of s.citizens) {
    if (!c.alive) continue;
    const asleep = c.goal === 'SLEEP' && !c.path.length;
    const before = [c.hunger, c.energy];
    if (!asleep || s.tick % 2 === 0) c.hunger = Math.max(0, c.hunger - 1);
    c.energy = Math.max(0, Math.min(1000, c.energy + (asleep ? (c.home === null ? 1 : 2) : -1)));
    if (s.tick % 4 === 0) {
      if (c.hunger === 0) c.health--;
      else if (c.hunger > 300) c.health = Math.min(1000, c.health + 1);
    }
    if (c.health <= 0) { c.alive = false; release(s, c); inherit(s, c); continue; }
    const urgent = (before[0] >= 150 && c.hunger < 150 && c.goal !== 'EAT' && c.goal !== 'FORAGE')
      || (before[1] >= 100 && c.energy < 100 && c.goal !== 'SLEEP');
    if (!c.goal || urgent) { think(s, c, pathStats); continue; }
    if (c.path.length) {
      const n = c.path[0];
      const k = n.y * SIZE + n.x;
      const baseCost = s.grid.cost[k];
      const price = (n.x !== c.x && n.y !== c.y ? 14 : 10) * baseCost;
      const stepSpeed = roadSet?.has(k) ? 13 : 10; // roads speed travel by 30%
      if ((c.walk += stepSpeed) >= price) { c.walk -= price; c.x = n.x; c.y = n.y; c.path.shift(); }
    } else if (c.goal === 'SLEEP') {
      if (c.energy >= 1000 || (!night(s.tick) && c.energy > 800)) c.goal = null;
    } else if (--c.busy <= 0) {
      if (c.goal === 'EAT') buyMeal(s, c);
      if (c.goal === 'FORAGE') { s.produced.food++; s.eaten++; c.hunger = Math.min(1000, c.hunger + 300); }
      if (c.goal === 'WORK') finishWork(s, c);
      c.goal = null;
    }
  }
  s.pathExpansions = pathStats.expansions;
  s.pathQueue = pathStats.expansions > PATH_BUDGET ? 1 : 0;
}
