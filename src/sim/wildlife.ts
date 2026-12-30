import { SIZE, type Animal, type AnimalKind, type Building } from '../shared/types';
import { DAY, date } from './clock';
import type { Sim } from './sim';

type Spec = {
  cap: number;
  food: number;
  terrains: number[]; // 0 grass, 2 forest, 4 fertile
  interval: number;
  fleeDist: number;
  leash: number;
  domestic?: boolean;
  predator?: boolean;
};

export const WILDLIFE: Record<AnimalKind, Spec> = {
  deer: { cap: 10, food: 3, terrains: [2, 0], interval: 22, fleeDist: 3, leash: 12 },
  rabbit: { cap: 12, food: 1, terrains: [0, 4], interval: 14, fleeDist: 3, leash: 10 },
  boar: { cap: 5, food: 4, terrains: [2], interval: 26, fleeDist: 2, leash: 9 },
  wolf: { cap: 4, food: 2, terrains: [2], interval: 18, fleeDist: 5, leash: 16, predator: true },
  sheep: { cap: 9, food: 1, terrains: [0, 4], interval: 28, fleeDist: 3, leash: 4, domestic: true },
  cow: { cap: 4, food: 2, terrains: [0, 4], interval: 34, fleeDist: 2, leash: 4, domestic: true },
};

const WILD_KINDS: AnimalKind[] = ['deer', 'rabbit', 'boar', 'wolf'];
const DOMESTIC_KINDS: AnimalKind[] = ['sheep', 'cow'];
export const isDomestic = (kind: AnimalKind) => !!WILDLIFE[kind].domestic;
export const isPredator = (kind: AnimalKind) => !!WILDLIFE[kind].predator;

const roll = (seed: number, a: number, b: number, mod: number) =>
  ((Math.imul(seed ^ Math.imul(a + 13, 374761393) ^ Math.imul(b + 29, 668265263), 1274126177) >>> 14) % mod);

const walkable = (s: { map: Uint8Array; grid: { cost: Uint8Array }; buildings: { x: number; y: number; w: number; h: number }[] }, x: number, y: number) => {
  if (x < 1 || y < 1 || x >= SIZE - 1 || y >= SIZE - 1) return false;
  const k = y * SIZE + x;
  if (s.map[k] === 1 || s.map[k] === 3 || s.grid.cost[k] === 0) return false;
  return !s.buildings.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
};

function findSpawn(
  s: { seed: number; map: Uint8Array; grid: { cost: Uint8Array }; buildings: { x: number; y: number; w: number; h: number; door: { x: number; y: number } }[] },
  kind: AnimalKind,
  salt: number,
  minDist = 9,
): { x: number; y: number } | null {
  const spec = WILDLIFE[kind];
  const hub = s.buildings[0].door;
  const region = (s.grid as { region?: Int32Array }).region;
  const hubRegion = region?.[hub.y * SIZE + hub.x];
  for (let attempt = 0; attempt < 40; attempt++) {
    const dx = roll(s.seed, salt + attempt, 1, 76) - 38;
    const dy = roll(s.seed, salt + attempt, 2, 76) - 38;
    const x = hub.x + dx, y = hub.y + dy;
    // Keep wildlife slightly outside the starting town center so they feel natural.
    if (Math.abs(dx) + Math.abs(dy) < minDist) continue;
    if (!walkable(s, x, y)) continue;
    const k = y * SIZE + x;
    if (region && hubRegion && region[k] !== hubRegion) continue;
    if (!spec.terrains.includes(s.map[k])) continue;
    return { x, y };
  }
  return null;
}

/** Initial wildlife population generated deterministically from the map seed. */
export function makeWildlife(
  seed: number,
  world: { map: Uint8Array; grid: { cost: Uint8Array; region: Int32Array }; buildings: { x: number; y: number; w: number; h: number; door: { x: number; y: number } }[] },
): { animals: Animal[]; animalNextId: number } {
  const animals: Animal[] = [];
  let nextId = 0;
  const initial: Record<AnimalKind, number> = { deer: 7, rabbit: 8, boar: 3, wolf: 2, sheep: 0, cow: 0 };
  const s = { seed, ...world };
  for (const kind of WILD_KINDS) {
    const target = initial[kind];
    const minDist = kind === 'wolf' ? 15 : 9;
    for (let i = 0; i < target; i++) {
      const pos = findSpawn(s, kind, nextId * 17 + i * 31 + kind.length * 101, minDist);
      if (!pos) continue;
      animals.push({
        id: nextId++,
        kind,
        x: pos.x,
        y: pos.y,
        alive: true,
        state: 'graze',
        food: WILDLIFE[kind].food,
        homeX: pos.x,
        homeY: pos.y,
        holder: null,
      });
    }
  }
  return { animals, animalNextId: nextId };
}

function findPastureSpot(s: Sim, pasture: Building, salt: number): { x: number; y: number } {
  const d = pasture.door;
  for (let attempt = 0; attempt < 16; attempt++) {
    const dx = roll(s.seed, salt + attempt, 7, 7) - 3;
    const dy = roll(s.seed, salt + attempt, 11, 7) - 3;
    const x = d.x + dx, y = d.y + dy;
    if (walkable(s, x, y)) return { x, y };
  }
  return { x: d.x, y: d.y };
}

/** Spawns starter domestic livestock when a pasture is completed. */
export function spawnLivestockAt(s: Sim, pasture: Building) {
  if (!s.animals) s.animals = [];
  if (s.animalNextId === undefined) s.animalNextId = s.animals.reduce((m, a) => Math.max(m, a.id + 1), 0);
  const starter: AnimalKind[] = ['sheep', 'sheep', 'cow'];
  for (let i = 0; i < starter.length; i++) {
    const kind = starter[i];
    const pos = findPastureSpot(s, pasture, s.animalNextId * 13 + i * 29);
    s.animals.push({
      id: s.animalNextId++,
      kind,
      x: pos.x,
      y: pos.y,
      alive: true,
      state: 'graze',
      food: WILDLIFE[kind].food,
      homeX: pasture.door.x,
      homeY: pasture.door.y,
      holder: null,
    });
  }
}

/** Spawns starter sheep when a sheep farm is completed. */
export function spawnSheepAt(s: Sim, farm: Building) {
  if (!s.animals) s.animals = [];
  if (s.animalNextId === undefined) s.animalNextId = s.animals.reduce((m, a) => Math.max(m, a.id + 1), 0);
  for (let i = 0; i < 3; i++) {
    const pos = findPastureSpot(s, farm, s.animalNextId * 19 + i * 37);
    s.animals.push({
      id: s.animalNextId++,
      kind: 'sheep',
      x: pos.x,
      y: pos.y,
      alive: true,
      state: 'graze',
      food: WILDLIFE.sheep.food,
      homeX: farm.door.x,
      homeY: farm.door.y,
      holder: null,
    });
  }
}

/** Daily breeding & cleanup. Wild species pause in Winter; sheltered livestock breed year-round. */
export function dailyWildlife(s: Sim) {
  if (!s.animals) s.animals = [];
  if (s.animalNextId === undefined) s.animalNextId = s.animals.reduce((m, a) => Math.max(m, a.id + 1), 0);
  // Keep dead records trimmed so saves stay small (clear any dead animal not held).
  if (s.animals.length > 60) s.animals = s.animals.filter(a => a.alive || a.holder !== null);
  const season = date(s.tick).season;
  const day = Math.floor(s.tick / DAY);

  // Domestic livestock breed near a finished pasture or sheep farm (slower in Winter).
  const pasture = s.buildings.find(b => !b.site && b.type === 'pasture');
  const sheepFarm = s.buildings.find(b => !b.site && b.type === 'sheep_farm');
  if (pasture || sheepFarm) {
    const sheepHome = sheepFarm ?? pasture!;
    const sheepCap = sheepFarm ? ((sheepFarm.level ?? 1) >= 2 ? 9 : 6) : ((pasture?.level ?? 1) >= 2 ? 6 : 4);
    const cowCap = pasture ? ((pasture.level ?? 1) >= 2 ? 4 : 2) : 0;
    const rate = season === 'Winter' ? 15 : 30;
    for (const kind of DOMESTIC_KINDS) {
      const home = kind === 'sheep' ? sheepHome : pasture;
      const cap = kind === 'sheep' ? sheepCap : cowCap;
      if (!home || cap <= 0) continue;
      const living = s.animals.filter(a => a.alive && a.kind === kind).length;
      if (living >= cap) continue;
      if (roll(s.seed, day * 13 + kind.length, 707, 100) >= rate) continue;
      const pos = findPastureSpot(s, home, day * 17 + s.animalNextId * 23);
      s.animals.push({
        id: s.animalNextId++,
        kind,
        x: pos.x,
        y: pos.y,
        alive: true,
        state: 'graze',
        food: WILDLIFE[kind].food,
        homeX: home.door.x,
        homeY: home.door.y,
        holder: null,
      });
    }
  }

  // Wild animals pause breeding in Winter.
  if (season === 'Winter') return;
  const boost = season === 'Spring' ? 2 : 1;
  for (const kind of WILD_KINDS) {
    const living = s.animals.filter(a => a.alive && a.kind === kind).length;
    if (living >= WILDLIFE[kind].cap) continue;
    const chance = (kind === 'rabbit' ? 35 : kind === 'deer' ? 20 : kind === 'wolf' ? 10 : 12) * boost;
    if (roll(s.seed, day * 7 + kind.length, 404, 100) >= chance) continue;
    const minDist = kind === 'wolf' ? 15 : 9;
    const pos = findSpawn(s, kind, day * 43 + s.animalNextId * 19, minDist);
    if (!pos) continue;
    s.animals.push({
      id: s.animalNextId++,
      kind,
      x: pos.x,
      y: pos.y,
      alive: true,
      state: 'graze',
      food: WILDLIFE[kind].food,
      homeX: pos.x,
      homeY: pos.y,
      holder: null,
    });
  }
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const isDefender = (job: string | null) => job === 'guard' || job === 'soldier' || job === 'hunter';

function pushNote(s: Sim, text: string, at: { x: number; y: number }) {
  // Avoid flooding the chronicle with duplicate wolf notices on the same day.
  if (s.log.some(n => n.text === text && s.tick - n.tick < DAY)) return;
  s.log.unshift({ id: ++s.noteId, tick: s.tick, text, at: { x: at.x, y: at.y } });
  if (s.log.length > 100) s.log.pop();
}

function stepAway(
  s: Sim,
  a: Animal,
  tx: number,
  ty: number,
  curDist: number,
) {
  let bestX = a.x, bestY = a.y, bestD = curDist;
  for (const [dx, dy] of DIRS) {
    const nx = a.x + dx, ny = a.y + dy;
    if (!walkable(s, nx, ny)) continue;
    const d = Math.abs(nx - tx) + Math.abs(ny - ty);
    if (d > bestD) { bestD = d; bestX = nx; bestY = ny; }
  }
  a.x = bestX; a.y = bestY;
}

function stepToward(s: Sim, a: Animal, tx: number, ty: number, curDist: number) {
  let bestX = a.x, bestY = a.y, bestD = curDist;
  for (const [dx, dy] of DIRS) {
    const nx = a.x + dx, ny = a.y + dy;
    if (!walkable(s, nx, ny)) continue;
    const d = Math.abs(nx - tx) + Math.abs(ny - ty);
    if (d < bestD) { bestD = d; bestX = nx; bestY = ny; }
  }
  a.x = bestX; a.y = bestY;
}

/** Lightweight, deterministic wandering, fleeing, predator hunting, and guard deterrence — no A* needed. */
export function updateWildlife(s: Sim) {
  if (!s.animals?.length) return;
  const livingCitizens = s.citizens.filter(c => c.alive);
  const livingWolves = s.animals.filter(a => a.alive && isPredator(a.kind));

  for (const a of s.animals) {
    if (!a.alive) continue;
    const spec = WILDLIFE[a.kind];
    if ((s.tick + a.id * 5) % spec.interval !== 0) continue;

    // Domestic livestock do not fear citizens, only nearby wolves.
    if (spec.domestic) {
      if (a.holder !== null) { a.state = 'tended'; continue; }
      let wolfThreat: Animal | null = null, wolfDist = 4;
      for (const w of livingWolves) {
        const d = Math.abs(w.x - a.x) + Math.abs(w.y - a.y);
        if (d < wolfDist) { wolfDist = d; wolfThreat = w; }
      }
      if (wolfThreat) {
        stepAway(s, a, wolfThreat.x, wolfThreat.y, wolfDist);
        a.state = 'flee';
        continue;
      }
      const r = roll(s.seed, s.tick, a.id * 11, 100);
      if (r < 65) { a.state = 'graze'; continue; }
      a.state = 'roam';
      const [dx, dy] = DIRS[r % 4];
      let nx = a.x + dx, ny = a.y + dy;
      if (Math.abs(nx - a.homeX) + Math.abs(ny - a.homeY) > spec.leash) {
        nx = a.x + Math.sign(a.homeX - a.x);
        ny = a.y + Math.sign(a.homeY - a.y);
      }
      if (walkable(s, nx, ny)) { a.x = nx; a.y = ny; }
      continue;
    }

    // Wolves: deterred by guards/soldiers/hunters, stalk wild/unguarded prey, lightly harass unprotected folk.
    if (spec.predator) {
      let defender: (typeof livingCitizens)[number] | null = null;
      let defDist = spec.fleeDist + 1;
      for (const c of livingCitizens) {
        if (!isDefender(c.job)) continue;
        if (c.job === 'hunter' && a.holder === c.id) continue;
        const d = Math.abs(c.x - a.x) + Math.abs(c.y - a.y);
        if (d <= spec.fleeDist && d < defDist) { defDist = d; defender = c; }
      }
      if (defender) {
        stepAway(s, a, defender.x, defender.y, defDist);
        a.state = 'flee';
        if (defDist <= 2 && (defender.job === 'guard' || defender.job === 'soldier')) {
          pushNote(s, `${defender.name} drove off a wolf`, a);
        }
        continue;
      }

      // Also avoid staying right inside a guardpost/barracks/training ground radius.
      const guardBldg = s.buildings.find(b => !b.site && (b.type === 'guardpost' || b.type === 'barracks' || b.type === 'training_ground')
        && Math.abs(b.door.x - a.x) + Math.abs(b.door.y - a.y) <= 5);
      if (guardBldg) {
        stepAway(s, a, guardBldg.door.x, guardBldg.door.y, Math.abs(guardBldg.door.x - a.x) + Math.abs(guardBldg.door.y - a.y));
        a.state = 'flee';
        continue;
      }

      // Stalk nearest wild prey or unguarded domestic animal within 7 tiles.
      let prey: Animal | null = null, preyDist = 8;
      for (const p of s.animals) {
        if (!p.alive || p.id === a.id || isPredator(p.kind) || p.holder !== null) continue;
        const d = Math.abs(p.x - a.x) + Math.abs(p.y - a.y);
        if (d < preyDist) {
          // A shepherd or guard near domestic livestock scares the wolf away from taking it.
          if (isDomestic(p.kind) && livingCitizens.some(c => (c.job === 'shepherd' || isDefender(c.job)) && Math.abs(c.x - p.x) + Math.abs(c.y - p.y) <= 4)) continue;
          preyDist = d; prey = p;
        }
      }
      if (prey) {
        a.state = 'hunt';
        if (preyDist <= 1) {
          if (roll(s.seed, s.tick, a.id * 17 + prey.id, 100) < 25) {
            prey.alive = false;
            prey.holder = null;
            pushNote(s, `A wolf hunted a ${prey.kind}`, prey);
          }
        } else {
          stepToward(s, a, prey.x, prey.y, preyDist);
        }
        continue;
      }

      // Lightly frighten/injure adjacent unprotected citizens (never fatal — clamped at 25% health).
      const victim = livingCitizens.find(c => !isDefender(c.job) && Math.abs(c.x - a.x) + Math.abs(c.y - a.y) <= 1);
      if (victim && roll(s.seed, s.tick, a.id * 23 + victim.id, 100) < 35) {
        victim.health = Math.max(250, victim.health - 40);
        victim.reason = 'Scared by a wolf';
        pushNote(s, `A wolf frightened ${victim.name}`, victim);
      }

      const r = roll(s.seed, s.tick, a.id * 11, 100);
      if (r < 45) { a.state = 'graze'; continue; }
      a.state = 'roam';
      const [dx, dy] = DIRS[r % 4];
      let nx = a.x + dx, ny = a.y + dy;
      if (Math.abs(nx - a.homeX) + Math.abs(ny - a.homeY) > spec.leash) {
        nx = a.x + Math.sign(a.homeX - a.x);
        ny = a.y + Math.sign(a.homeY - a.y);
      }
      if (walkable(s, nx, ny)) { a.x = nx; a.y = ny; }
      continue;
    }

    // Wild herbivores (deer, rabbit, boar): flee nearby citizens or wolves.
    let threat: { x: number; y: number } | null = null;
    let threatDist = spec.fleeDist + 1;
    for (const c of livingCitizens) {
      if (c.job === 'hunter' && a.holder === c.id) continue;
      const d = Math.abs(c.x - a.x) + Math.abs(c.y - a.y);
      if (d <= spec.fleeDist && d < threatDist) {
        threatDist = d;
        threat = c;
      }
    }
    for (const w of livingWolves) {
      const d = Math.abs(w.x - a.x) + Math.abs(w.y - a.y);
      if (d <= spec.fleeDist + 1 && d < threatDist) {
        threatDist = d;
        threat = w;
      }
    }

    if (threat) {
      stepAway(s, a, threat.x, threat.y, threatDist);
      a.state = 'flee';
      continue;
    }

    const r = roll(s.seed, s.tick, a.id * 11, 100);
    if (r < 55) { a.state = 'graze'; continue; }
    a.state = 'roam';
    const [dx, dy] = DIRS[r % 4];
    let nx = a.x + dx, ny = a.y + dy;
    // Stay gently tethered to the home biome/clearing.
    if (Math.abs(nx - a.homeX) + Math.abs(ny - a.homeY) > spec.leash) {
      nx = a.x + Math.sign(a.homeX - a.x);
      ny = a.y + Math.sign(a.homeY - a.y);
    }
    if (walkable(s, nx, ny)) { a.x = nx; a.y = ny; }
  }
}
