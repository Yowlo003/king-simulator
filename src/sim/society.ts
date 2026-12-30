import type { Citizen, Disaster, DisasterKind } from '../shared/types';
import { DAY, date } from './clock';
import { issue } from './government';
import { buyClothes, pay } from './economy';
import type { Sim } from './sim';

export const society = () => ({
  weather: 'clear',
  factions: [] as { key: string; size: number; days: number }[],
  crimes: [] as { thief: number; day: number; evidence: number; state: string }[],
  disaster: null as Disaster | null,
  lastDisasterYear: 0,
});

export const socialClass = (s: Sim, c: Citizen) => Object.values(s.officials).includes(c.id) ? 'noble'
  : c.coins >= 30 ? 'wealthy' : c.coins < s.price.food ? 'poor' : 'common';

/** Grant a group's demand, or refuse it and pay in goodwill. */
export function answer(s: Sim, key: string, accept: boolean) {
  const f = s.factions.find(o => o.key === key);
  if (!f || f.days <= 0) return;
  const members = s.citizens.filter(c => c.alive && c.age >= 16 && GRIEVANCES[key](c, s));
  if (!accept) members.forEach(c => { c.happiness = Math.max(0, c.happiness - 100); c.upset = 100; });
  else if (key === 'taxes') { s.tax = Math.min(s.tax, 10); s.taxSince = s.tick; } // a royal grant skips the wait
  else if (key === 'housing') issue(s, 'housing', 200);
  else members.forEach(c => pay(s, s.treasury, c, Math.min(10, s.treasury.coins), 'grant'));
  f.days = -5; // either answer settles the matter for a few days
  s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `The crown ${accept ? 'granted' : 'refused'} the demand about ${key}` });
}

/** Repeatable 0-99 roll, so saves need no random state. */
const roll = (s: Sim, a: number, b: number) =>
  ((Math.imul(s.seed ^ Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263), 1274126177) >>> 16) % 100);
const SEASON: Record<string, number> = { Spring: 100, Summer: 120, Autumn: 110, Winter: 40 };
const WEATHER: Record<string, number> = { clear: 100, rain: 115, storm: 70, drought: 50, snow: 90 };

export function workTicks(s: Sim, c: Citizen, base: number) {
  let output = 100 + Math.min(100, (c.xp / 10) | 0) / 2;
  if (c.toolDays && c.toolDays > 0) output *= 1.25; // tools boost output by 25%
  if (c.job === 'farmer') {
    const farm = s.buildings.find(b => !b.site && b.type === 'farm');
    if (farm) output *= (farm.level ?? 1) >= 2 ? 1.35 : 1.2;
    output = output * SEASON[date(s.tick).season] / 100;
  }
  if (c.job === 'miner' || c.job === 'quarrier') {
    const mine = s.buildings.find(b => !b.site && b.type === 'mine');
    if (mine) output *= (mine.level ?? 1) >= 2 ? 1.35 : 1.2;
  }
  if (c.job === 'forester') {
    const lodge = s.buildings.find(b => !b.site && b.type === 'forester_lodge');
    if (lodge) output *= (lodge.level ?? 1) >= 2 ? 1.45 : 1.25;
  }
  if (c.job === 'farmer' || c.job === 'fisherman') output = output * WEATHER[s.weather] / 100;
  return Math.max(10, Math.round(base * 100 / output));
}

export function steal(s: Sim, c: Citizen) {
  c.thefts++;
  const near = s.citizens.filter(o => o !== c && o.alive && o.goal !== 'SLEEP' && Math.abs(o.x - c.x) + Math.abs(o.y - c.y) <= 6);
  const curfewBonus = s.laws?.curfew ? 20 : 0;
  const evidence = Math.min(100, near.length * 20 + curfewBonus + (near.some(o => o.job === 'guard') ? 40 : 0));
  // One case per thief every 5 days, so the courts and history are not flooded.
  if (s.crimes.some(k => k.thief === c.id && Math.floor(s.tick / DAY) - k.day < 5)) return;
  s.crimes.push({ thief: c.id, day: Math.floor(s.tick / DAY), evidence, state: evidence ? 'open' : 'unnoticed' });
  if (s.crimes.length > 30) s.crimes.shift();
}

/** Guards gather evidence; a court convicts only at 60 or more. */
function courts(s: Sim, day: number) {
  const guards = s.citizens.filter(c => c.alive && c.job === 'guard').length;
  const penalty = s.laws?.theftPenalty ?? 'normal';
  const fineAmt = penalty === 'lenient' ? 5 : penalty === 'harsh' ? 20 : 10;
  const upsetAmt = penalty === 'lenient' ? 50 : penalty === 'harsh' ? 160 : 100;
  const hasJail = s.buildings.some(b => !b.site && b.type === 'jail');
  for (const k of s.crimes) {
    if (k.state !== 'open' || !guards) continue;
    const c = s.citizens[k.thief];
    k.evidence = Math.min(100, k.evidence + guards * 10);
    if (k.evidence >= 60) {
      k.state = 'convicted';
      pay(s, c, s.treasury, Math.min(c.coins, fineAmt), 'fine');
      c.happiness = Math.max(0, c.happiness - upsetAmt);
      c.upset = upsetAmt;
      if (penalty === 'harsh' && hasJail) c.jailedUntil = day + 1;
      s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `${c.name} was convicted of theft (${penalty} penalty)` });
    } else if (day - k.day > 20) k.state = 'unsolved';
  }
}

export function prepareDisaster(s: Sim) {
  if (!s.disaster || s.disaster.prepared) return;
  const cost = 40;
  if (s.treasury.coins < cost) return;
  pay(s, s.treasury, s.market, cost, 'remedy');
  s.disaster.prepared = true;
  s.disaster.severity = Math.max(1, s.disaster.severity - 1);
  s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `Prepared defenses against ${s.disaster.kind}` });
}

function updateDisasters(s: Sim, day: number) {
  const year = date(s.tick).year;
  if (s.disaster) {
    s.disaster.daysLeft--;
    if (s.disaster.state === 'warning' && s.disaster.daysLeft <= 0) {
      s.disaster.state = 'active';
      s.disaster.daysLeft = 3;
      const hasWell = s.buildings.some(b => !b.site && b.type === 'well');
      if (s.disaster.kind === 'fire' && hasWell) s.disaster.severity = Math.max(1, s.disaster.severity - 1);
      s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `A ${s.disaster.kind} struck the settlement!`, at: { x: s.disaster.x, y: s.disaster.y } });
    } else if (s.disaster.state === 'active') {
      if (s.disaster.kind === 'fire') {
        const loss = Math.min(s.stock.wood, s.disaster.prepared ? 1 : 3);
        if (loss > 0) { s.stock.wood -= loss; s.used.wood += loss; }
      } else if (s.disaster.kind === 'flood') {
        const loss = Math.min(Math.max(0, s.stock.food - 200), s.disaster.prepared ? 5 : 12);
        if (loss > 0) { s.stock.food -= loss; s.eaten += loss; }
      } else if (s.disaster.kind === 'disease') {
        for (const c of s.citizens) if (c.alive && c.health > 500) c.health -= s.disaster.prepared ? 15 : 35;
      }
      if (s.disaster.daysLeft <= 0) {
        s.disaster.state = 'recovering';
        s.disaster.daysLeft = 2;
      }
    } else if (s.disaster.state === 'recovering' && s.disaster.daysLeft <= 0) {
      s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `The ${s.disaster.kind} has passed and the town recovers.` });
      s.disaster = null;
    }
    return;
  }
  // At most one major disaster per year, starting after Year 1 day 35.
  if (day >= 35 && year > (s.lastDisasterYear ?? 0) && roll(s, 777, year) < 35) {
    const kinds: DisasterKind[] = ['fire', 'flood', 'disease'];
    const kind = kinds[roll(s, 778, year) % kinds.length];
    const target = s.buildings[Math.min(s.buildings.length - 1, roll(s, 779, year) % s.buildings.length)];
    s.disaster = { kind, state: 'warning', x: target.x, y: target.y, severity: 2, daysLeft: 3, prepared: false };
    s.lastDisasterYear = year;
    s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `Warning signs of ${kind} near the settlement!`, at: { x: target.x, y: target.y } });
  }
}

const GRIEVANCES: Record<string, (c: Citizen, s: Sim) => boolean> = {
  housing: c => c.home === null, work: c => !c.job, taxes: (_, s) => s.tax >= 25, poverty: (c, s) => c.coins < s.price.food,
};
/** After 10 days of a grievance, members stop non-food work. Food work never stops. */
export const onStrike = (s: Sim, c: Citizen) => (c.job === 'lumberjack' || c.job === 'miner')
  && s.factions.some(f => f.days >= 10 && (f.key === 'taxes' || f.key === 'housing') &&
     GRIEVANCES[f.key](c, s));

export function dailySociety(s: Sim) {
  const day = Math.floor(s.tick / DAY), season = date(s.tick).season, r = roll(s, day, 1);
  s.weather = r < 60 ? 'clear'
    : season === 'Winter' ? 'snow' : season === 'Summer' && r >= 90 ? 'drought' : r < 92 ? 'rain' : 'storm';
  const folk = s.citizens.filter(c => c.alive);
  for (const c of folk) {
    if (c.upset) c.upset = Math.max(0, c.upset - 10);
    if (c.toolDays && c.toolDays > 0 && c.job) c.toolDays--;
    if (c.clothesDays && c.clothesDays > 0) c.clothesDays--;
    if (!c.clothesDays) buyClothes(s, c);
  }
  courts(s, day);
  updateDisasters(s, day);
  // Schooling gives children a head start on skills.
  const hasTeacher = folk.some(c => c.job === 'teacher');
  if (hasTeacher || s.laws?.schooling) {
    const gain = hasTeacher && s.laws?.schooling ? 4 : hasTeacher ? 2 : 1;
    folk.filter(c => c.age >= 6 && c.age < 16).forEach(c => { c.xp += gain; c.education = 'basic'; });
  }
  for (const c of folk) if (c.spouse !== null && !s.citizens[c.spouse].alive) c.spouse = null;
  // Workmates and housemates sometimes marry.
  for (const a of folk) {
    if (a.age < 18 || a.spouse !== null || roll(s, a.id, day) >= 3) continue;
    const b = folk.find(o => o !== a && o.age >= 18 && o.spouse === null && !a.parents.includes(o.id) && !o.parents.includes(a.id)
      && !o.parents.some(p => a.parents.includes(p)) && (o.job === a.job || (a.home !== null && o.home === a.home)));
    if (b) { a.spouse = b.id; b.spouse = a.id; }
  }
  s.factions = !day ? [] : Object.entries(GRIEVANCES).flatMap(([key, has]) => {
    const size = folk.filter(c => c.age >= 16 && has(c, s)).length;
    return size >= 5 ? [{ key, size, days: (s.factions.find(f => f.key === key)?.days ?? 0) + 1 }] : [];
  });
}
