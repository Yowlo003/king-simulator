import type { ArmyInfo, ArmyPosture, Deal, Kingdom, StageInfo, Temperament } from '../shared/types';
import { DAY } from './clock';
import { pay } from './economy';
import { release, capacity } from './jobs';
import type { Sim } from './sim';

const kingdom = (name: string, strength: number, temperament: Temperament, distrust: number): Kingdom =>
  ({ name, strength, relation: 0, state: 'peace', wallet: { coins: 500 }, temperament, distrust });

export const realm = () => ({
  army: 0, stage: 'Hamlet', traded: 0,
  kingdoms: [
    kingdom('Varholm', 25, 'mercantile', 10),
    kingdom('Esk', 45, 'proud', 20),
    kingdom('Morrow', 70, 'aggressive', 30),
  ],
  armyPosture: 'garrison' as ArmyPosture,
  armyMorale: 80,
  stageMetDays: 0,
  stageFailDays: 0,
});

const roll = (s: Sim, a: number, b: number) =>
  (Math.imul(s.seed ^ Math.imul(a + 17, 668265263) ^ Math.imul(b + 5, 374761393), 1274126177) >>> 14) % 30;
function record(s: Sim, text: string) {
  s.log.unshift({ id: ++s.noteId, tick: s.tick, text });
  if (s.log.length > 100) s.log.pop();
}
const shift = (k: Kingdom, by: number) => { k.relation = Math.max(-100, Math.min(100, k.relation + by)); };
const declare = (s: Sim, k: Kingdom) => { k.state = 'war'; shift(k, -50); record(s, `War with ${k.name}`); };
export const armyTarget = (s: Sim) => s.army + (s.jobDecrees?.soldier ?? 0);
export const setArmy = (s: Sim, size: number) => {
  const next = Math.max(0, Math.min(6, size));
  if (next === s.army) return;
  s.army = next;
  const target = armyTarget(s);
  // Dismiss excess soldiers right away; new recruits are hired gradually each day.
  if (target < s.citizens.filter(c => c.alive && c.job === 'soldier').length) {
    muster(s, 6);
    record(s, `Army reduced to ${target} soldier(s)`);
  } else {
    record(s, `Ordered army target of ${target}: recruiting and training will begin`);
  }
};
export const setPosture = (s: Sim, posture: ArmyPosture) => {
  s.armyPosture = posture;
  record(s, `Army posture set to ${posture}`);
};

export function armyInfo(s: Sim): ArmyInfo {
  const soldiers = s.citizens.filter(c => c.alive && c.job === 'soldier');
  const trained = soldiers.filter(c => (c.training ?? 0) >= 100).length;
  const recruits = soldiers.length - trained;
  const avgTraining = soldiers.length
    ? Math.round(soldiers.reduce((n, c) => n + Math.min(100, c.training ?? 0), 0) / soldiers.length)
    : 0;
  const hasTrainingGround = s.buildings.some(b => !b.site && b.type === 'training_ground');
  const gen = soldiers.find(c => c.id === s.officials.general) ?? [...soldiers].sort((a, b) => b.xp - a.xp)[0] ?? null;
  const gear = 70 + Math.min(30, ((s.marketStock?.tools ?? 0) + (s.stock.tools ?? 0)) * 3) + (s.buildings.some(b => !b.site && b.type === 'barracks') ? 10 : 0);
  const morale = s.armyMorale ?? 80;
  const postureBonus = (s.armyPosture ?? 'garrison') === 'march' ? 1.15 : (s.armyPosture ?? 'garrison') === 'patrol' ? 1.05 : 1;
  // Untrained recruits fight at 40% effectiveness; fully trained soldiers at 100%.
  const effectiveCount = soldiers.reduce((n, c) => n + 0.4 + 0.6 * (Math.min(100, c.training ?? 0) / 100), 0);
  const strength = Math.floor(effectiveCount * 12 * (gear / 100) * (morale / 80) * postureBonus);
  return {
    size: soldiers.length,
    target: armyTarget(s),
    trained,
    recruits,
    avgTraining,
    hasTrainingGround,
    generalId: gen?.id ?? null,
    generalName: gen?.name ?? 'None',
    posture: s.armyPosture ?? 'garrison',
    morale,
    gear: Math.min(100, gear),
    strength,
  };
}

export function deal(s: Sim, what: Deal, id: number) {
  const k = s.kingdoms[id];
  if (!k) return;
  if (what === 'peace') {
    if (k.state === 'war' && pay(s, s.treasury, k.wallet, 100, 'peace')) { k.state = 'peace'; record(s, `Peace with ${k.name}`); }
    return;
  }
  if (k.state === 'war') return;
  if (what === 'gift') {
    if (pay(s, s.treasury, k.wallet, 50, 'gift')) {
      shift(k, 15);
      k.distrust = Math.max(0, (k.distrust ?? 10) - 5);
    }
  } else if (what === 'import') {
    const cost = Math.ceil(s.price.food * 1.25) * 50;
    if (pay(s, s.treasury, k.wallet, cost, 'import')) { s.stock.food += 50; s.traded += 50; record(s, `Bought 50 food from ${k.name} for ${cost}`); }
  } else if (what === 'treaty') {
    const benefit = k.temperament === 'mercantile' ? 10 : k.temperament === 'aggressive' ? -10 : 0;
    const score = benefit + k.relation - (k.distrust ?? 10);
    if (k.relation >= 25 || score >= 25) {
      k.state = 'treaty'; k.lastRefusal = '';
      record(s, `${k.name} signed a trade treaty`);
    } else {
      const reason = k.relation < 25 ? 'relation must be 25 or more' : `distrust (${k.distrust ?? 10}) outweighs benefit`;
      k.lastRefusal = reason;
      record(s, `${k.name} refused a treaty: ${reason}`);
    }
  } else if (what === 'insult') {
    shift(k, -30);
    k.distrust = Math.min(50, (k.distrust ?? 10) + 10);
    if (k.relation <= -30) declare(s, k);
  } else declare(s, k);
}

/** Recruits up to `limit` citizens per call (preferring unemployed and foragers), or sends excess soldiers home. */
export function muster(s: Sim, limit = 1) {
  const adults = s.citizens.filter(c => c.alive && c.age >= 16);
  let have = adults.filter(c => c.job === 'soldier').length;
  const target = armyTarget(s);
  // Release excess soldiers immediately if army target was lowered.
  if (have > target) {
    for (const c of adults) {
      if (have <= target) break;
      if (c.job !== 'soldier') continue;
      release(s, c); c.job = null; c.goal = null; c.path = [];
      have--;
    }
    return;
  }
  if (have >= target) return;
  const rank = (j: string | null) => j === null ? 0 : j === 'laborer' ? 1 : j === 'forager' ? 2 : 3;
  const candidates = adults
    .filter(c => !c.haul && !c.carry && c.job !== 'soldier' && c.job !== 'farmer' && c.job !== 'fisherman')
    .sort((a, b) => rank(a.job) - rank(b.job) || a.id - b.id);
  let hired = 0;
  for (const c of candidates) {
    if (have >= target || hired >= limit) break;
    release(s, c);
    c.job = 'soldier';
    c.training = c.training ?? 0;
    c.goal = null; c.path = [];
    // Pay a modest enlistment stipend if the treasury can afford it.
    if (s.treasury.coins >= 100) pay(s, s.treasury, c, 10, 'enlistment');
    record(s, `${c.name} enlisted as a recruit and began training`);
    have++; hired++;
  }
}

const STAGES = ['Hamlet', 'Village', 'Town', 'City', 'Kingdom'] as const;
function checkStageConditions(s: Sim, stage: string): string[] {
  const folk = s.citizens.filter(c => c.alive);
  const homed = folk.filter(c => c.home !== null).length >= folk.length * 0.8;
  const has = (type: string) => s.buildings.some(b => b.type === type && !b.site);
  const unmet: string[] = [];
  if (stage === 'Village') {
    if (folk.length < 30) unmet.push(`Need 30 people (${folk.length}/30)`);
    if (!homed) unmet.push('Need 80% housed');
  } else if (stage === 'Town') {
    if (folk.length < 40) unmet.push(`Need 40 people (${folk.length}/40)`);
    if (!homed) unmet.push('Need 80% housed');
    if (!has('school')) unmet.push('Need a school');
  } else if (stage === 'City') {
    if (folk.length < 55) unmet.push(`Need 55 people (${folk.length}/55)`);
    if (!homed) unmet.push('Need 80% housed');
    if (!has('market')) unmet.push('Need a market');
    if (!has('workshop')) unmet.push('Need a workshop');
    if (!has('guardpost')) unmet.push('Need a guardpost');
    if (!has('farm')) unmet.push('Need a farm');
  } else if (stage === 'Kingdom') {
    if (folk.length < 70) unmet.push(`Need 70 people (${folk.length}/70)`);
    if (!homed) unmet.push('Need 80% housed');
    if (!has('mine')) unmet.push('Need a mine');
    if (!s.kingdoms.some(k => k.state === 'treaty')) unmet.push('Need a trade treaty');
    if (armyTarget(s) < 3) unmet.push('Need an army of 3+');
  }
  return unmet;
}

export function stageInfo(s: Sim): StageInfo {
  const idx = Math.max(0, STAGES.indexOf(s.stage as (typeof STAGES)[number]));
  const next = STAGES[idx + 1] ?? null;
  return {
    stage: s.stage,
    next,
    unmet: next ? checkStageConditions(s, next) : [],
    metDays: s.stageMetDays ?? 0,
    failDays: s.stageFailDays ?? 0,
  };
}

export function dailyRealm(s: Sim) {
  const day = Math.floor(s.tick / DAY), folk = s.citizens.filter(c => c.alive);
  muster(s);
  // Morale responds to treasury health.
  s.armyMorale = Math.max(30, Math.min(100, (s.armyMorale ?? 80) + (s.treasury.coins >= 100 ? 1 : -2)));
  if (day && day % 5 === 0) s.kingdoms.forEach((k, id) => {
    if (k.state === 'treaty') for (const good of ['wood', 'stone', 'food'] as const) {
      // Sell what the warehouse has spare, so those workers can keep earning.
      const spare = s.stock[good] - Math.floor(capacity(s, good === 'food' ? 'farmer' : good === 'wood' ? 'lumberjack' : 'miner') / 2);
      const qty = Math.min(spare, 30, Math.floor(k.wallet.coins / s.price[good]));
      if (qty > 0 && pay(s, k.wallet, s.treasury, qty * s.price[good], 'export')) { s.stock[good] -= qty; s.traded -= qty; }
    }
    if (k.state !== 'war') return;
    const info = armyInfo(s);
    if (info.strength + roll(s, id, day) >= k.strength / 2 + roll(s, id + 9, day)) {
      k.strength = Math.max(0, k.strength - 10);
      pay(s, k.wallet, s.treasury, Math.min(60, k.wallet.coins), 'spoils');
      s.armyMorale = Math.min(100, (s.armyMorale ?? 80) + 5);
      record(s, `Our army won a battle against ${k.name}`);
      if (k.strength <= 10) { k.state = 'peace'; record(s, `${k.name} sued for peace`); }
    } else {
      pay(s, s.treasury, k.wallet, Math.min(80, s.treasury.coins), 'plunder');
      s.armyMorale = Math.max(30, (s.armyMorale ?? 80) - 5);
      const fallen = folk.find(c => c.job === 'soldier');
      if (fallen && roll(s, id + 3, day) < 10) { fallen.alive = false; release(s, fallen); record(s, `${fallen.name} fell in battle against ${k.name}`); }
      else record(s, `${k.name} raided the treasury`);
    }
  });
  // Hysteresis stage progression (Hamlet -> Village -> Town -> City -> Kingdom).
  const idx = Math.max(0, STAGES.indexOf(s.stage as (typeof STAGES)[number]));
  const next = STAGES[idx + 1];
  if (next && checkStageConditions(s, next).length === 0) {
    s.stageMetDays = (s.stageMetDays ?? 0) + 1;
    // Wait 5 days for higher stages, keep Hamlet->Village->Town snappy.
    if (s.stageMetDays >= (idx >= 2 ? 5 : 1)) {
      s.stage = next; s.stageMetDays = 0; s.stageFailDays = 0;
      record(s, `The settlement is now a ${next.toLowerCase()}`);
    }
  } else {
    s.stageMetDays = 0;
  }
  if (idx > 0 && checkStageConditions(s, s.stage).length > 0) {
    s.stageFailDays = (s.stageFailDays ?? 0) + 1;
    if (s.stageFailDays >= 40) {
      s.stage = STAGES[idx - 1]; s.stageFailDays = 0;
      record(s, `The settlement fell back to a ${s.stage.toLowerCase()}`);
    }
  } else {
    s.stageFailDays = 0;
  }
}
