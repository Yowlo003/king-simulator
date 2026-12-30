import type {
  CandidateInfo, Citizen, CouncilReport, Court, Decree, DecreeKind, DecreePriority,
  Job, JobSlotInfo, Laws, Office, OfficialFlaw, OfficialInfo,
} from '../shared/types';
import { DEFAULT_LAWS, factors } from '../shared/happiness';
import { govern } from './build';
import { eventView } from './events';
import { goalView } from './goals';
import { pay, salary } from './economy';
import { JOBS, baseSlots, hire, missingBuildingFor, release, slots } from './jobs';
import { DAY, date } from './clock';
import { armyInfo, armyTarget, muster, stageInfo } from './realm';
import type { Sim } from './sim';

const OFFICES = ['governor', 'treasurer'] as const;
const FLAWS: OfficialFlaw[] = ['diligent', 'steady', 'greedy', 'careless', 'popular', 'harsh'];

export const officialMeta = (s: Sim, id: number) => {
  const competence = 30 + ((id * 37 + s.seed) % 61);
  const honesty = 20 + ((id * 53 + s.seed * 3) % 76);
  const flaw = FLAWS[(id * 11 + s.seed) % FLAWS.length];
  return { competence, honesty, flaw };
};
const competence = (s: Sim, id: number) => {
  const m = officialMeta(s, id);
  return m.flaw === 'diligent' ? Math.min(100, m.competence + 10) : m.flaw === 'careless' ? Math.max(10, m.competence - 10) : m.competence;
};

export const government = () => ({
  tax: 10, taxSince: -5 * DAY, decrees: [] as Decree[],
  jobDecrees: {} as Partial<Record<Job, number>>,
  officials: { governor: 0, treasurer: 1 } as Record<Office, number>,
  officialMeta: {
    governor: { competence: 55, honesty: 75, flaw: 'steady' as OfficialFlaw, appointedTick: 0 },
    treasurer: { competence: 60, honesty: 70, flaw: 'steady' as OfficialFlaw, appointedTick: 0 },
    general: { competence: 50, honesty: 80, flaw: 'steady' as OfficialFlaw, appointedTick: 0 },
  } as Record<Office, { competence: number; honesty: number; flaw: OfficialFlaw; appointedTick: number }>,
  laws: { ...DEFAULT_LAWS } as Laws,
});

const RUNNING = ['Evaluating', 'Active', 'Blocked'];
export const active = (s: Sim, kind: DecreeKind) =>
  s.decrees.find(d => d.kind === kind && (d.state === 'Active' || d.state === 'Blocked'));
const alive = (s: Sim) => s.citizens.filter(c => c.alive);
const homeless = (s: Sim) => alive(s).filter(c => c.home === null).length;
const foodTarget = (s: Sim) => alive(s).length * 24; // 8 days of meals
const met = (s: Sim, kind: DecreeKind) => (kind === 'housing' ? !homeless(s) : s.stock.food >= foodTarget(s));

export function appointOfficial(s: Sim, office: Office, citizenId: number) {
  const c = alive(s).find(o => o.id === citizenId && o.age >= 16);
  if (!c) return;
  const meta = officialMeta(s, citizenId);
  s.officials[office] = citizenId;
  if (!s.officialMeta) s.officialMeta = {} as Sim['officialMeta'];
  s.officialMeta[office] = { ...meta, appointedTick: s.tick };
  s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `${c.name} was appointed ${office}` });
  if (s.log.length > 100) s.log.pop();
}

export function dismissOfficial(s: Sim, office: Office) {
  const prev = s.citizens[s.officials[office]];
  const taken = new Set(Object.values(s.officials));
  const best = alive(s).filter(c => c.age >= 16 && !taken.has(c.id))
    .sort((a, b) => competence(s, b.id) - competence(s, a.id))[0];
  if (!best) return;
  appointOfficial(s, office, best.id);
  if (prev && prev.id !== best.id) s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `${prev.name} was dismissed as ${office}` });
}

export function auditTreasurer(s: Sim) {
  const id = s.officials.treasurer, holder = s.citizens[id];
  const meta = s.officialMeta?.treasurer ?? { ...officialMeta(s, id), appointedTick: 0 };
  if (!holder?.alive) return;
  if (meta.honesty < 50 && holder.coins > 20) {
    const recovered = Math.min(holder.coins - 10, 60);
    pay(s, holder, s.treasury, recovered, 'recovered');
    holder.upset = 100; holder.happiness = Math.max(0, holder.happiness - 100);
    s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `Audit found irregularities! Recovered ${recovered} coins from ${holder.name}.` });
  } else {
    s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `Audit cleared ${holder.name}'s books.` });
  }
}

export function setLaw(s: Sim, patch: Partial<Laws>) {
  if (!s.laws) s.laws = { ...DEFAULT_LAWS };
  if (patch.foodTax !== undefined) s.laws.foodTax = Math.max(0, Math.min(20, Math.round(patch.foodTax)));
  if (patch.rationing !== undefined) s.laws.rationing = patch.rationing;
  if (patch.curfew !== undefined) s.laws.curfew = patch.curfew;
  if (patch.schooling !== undefined) s.laws.schooling = patch.schooling;
  if (patch.theftPenalty !== undefined) s.laws.theftPenalty = patch.theftPenalty;
  s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `Royal law updated: ${Object.keys(patch).join(', ')}` });
}

export function issue(s: Sim, kind: DecreeKind, budget: number, priority: DecreePriority = 'normal') {
  if (s.decrees.some(d => d.kind === kind && RUNNING.includes(d.state))) return;
  const escrow = { coins: 0 };
  const d: Decree = {
    kind, escrow, state: 'Evaluating', reason: 'The governor is planning', progress: 0, from: 0, priority,
    start: s.tick + Math.ceil((100 - competence(s, s.officials.governor)) / 30) * 60,
    deadline: s.tick + (priority === 'high' ? 12 : 10) * DAY,
  };
  if (met(s, kind)) { d.state = 'Rejected'; d.reason = kind === 'housing' ? 'Everyone already has a home' : 'There is already 8 days of food'; }
  else if (budget < 50 || !pay(s, s.treasury, escrow, budget, 'decree budget')) { d.state = 'Rejected'; d.reason = 'The treasury cannot cover a budget of at least 50'; }
  d.from = kind === 'housing' ? homeless(s) : s.stock.food;
  s.decrees = [...s.decrees.filter(o => o.kind !== kind), d];
}

function finish(s: Sim, d: Decree, state: string, reason: string) {
  d.state = state; d.reason = reason;
  pay(s, d.escrow, s.treasury, d.escrow.coins, 'unspent budget');
}
export function cancelDecree(s: Sim, kind: DecreeKind) {
  const d = s.decrees.find(o => o.kind === kind && RUNNING.includes(o.state));
  if (d) finish(s, d, 'Cancelled', 'Cancelled by the monarch');
}

export const MAX_JOB_DECREE = 10;
/** Royal decree adjusting extra worker slots for any job (0..10 bonus slots). */
export function setJobDecree(s: Sim, job: Job, delta: number) {
  if (!(job in JOBS) || !delta) return;
  if (!s.jobDecrees) s.jobDecrees = {};
  const prev = s.jobDecrees[job] ?? 0;
  const next = Math.max(0, Math.min(MAX_JOB_DECREE, prev + Math.trunc(delta)));
  if (next === prev) return;
  if (next === 0) delete s.jobDecrees[job];
  else s.jobDecrees[job] = next;
  if (job === 'soldier') {
    muster(s, next < prev ? 6 : 1);
  } else if (next > prev) {
    hire(s);
  } else {
    const cap = slots(s, job);
    const workers = alive(s).filter(c => c.job === job && !c.haul && !c.carry).sort((a, b) => b.id - a.id);
    let count = alive(s).filter(c => c.job === job).length;
    for (const w of workers) {
      if (count <= cap) break;
      release(s, w);
      w.job = null; w.goal = null; w.path = [];
      count--;
    }
  }
  const label = job === 'soldier' ? 'soldier' : job;
  s.log.unshift({
    id: ++s.noteId, tick: s.tick,
    text: next > prev
      ? `Royal decree: +${next - prev} extra ${label} worker slot(s) (bonus: +${next})`
      : `Royal decree: reduced extra ${label} slots to +${next}`,
  });
  if (s.log.length > 100) s.log.pop();
}

/** Clears all royal extra-worker job decrees. */
export function resetJobDecrees(s: Sim) {
  if (!s.jobDecrees || !Object.keys(s.jobDecrees).length) return;
  s.jobDecrees = {};
  muster(s, 6);
  s.log.unshift({ id: ++s.noteId, tick: s.tick, text: 'Royal decree: cleared all extra job worker slots' });
  if (s.log.length > 100) s.log.pop();
}

function buildJobSlots(s: Sim): JobSlotInfo[] {
  const folk = alive(s);
  return (Object.keys(JOBS) as Job[]).map(job => {
    const assigned = folk.filter(c => c.job === job).length;
    const bonus = s.jobDecrees?.[job] ?? 0;
    if (job === 'soldier') {
      return { job, assigned, baseSlots: s.army, bonus, totalSlots: armyTarget(s) };
    }
    const missingBuilding = missingBuildingFor(s, job);
    const base = baseSlots(s, job);
    return { job, assigned, baseSlots: base, bonus, totalSlots: missingBuilding ? 0 : base + bonus, missingBuilding };
  });
}

export function reviewDecrees(s: Sim) {
  for (const d of s.decrees) {
    if (!RUNNING.includes(d.state)) continue;
    const gain = d.kind === 'housing' ? (d.from - homeless(s)) / Math.max(1, d.from)
      : (s.stock.food - d.from) / Math.max(1, foodTarget(s) - d.from);
    d.progress = Math.round(Math.max(0, Math.min(1, gain)) * 100);
    if (met(s, d.kind)) { d.progress = 100; finish(s, d, 'Completed', 'The goal was reached'); continue; }
    if (s.tick >= d.deadline) { finish(s, d, d.progress ? 'PartiallyCompleted' : 'Failed', 'The deadline passed'); continue; }
    if (s.tick < d.start) continue;
    let block = !alive(s).some(c => c.id === s.officials.governor) ? 'There is no governor'
      : d.escrow.coins < 10 ? 'The budget is spent' : '';
    const site = s.buildings.find(b => b.site)?.site;
    if (!block && d.kind === 'housing' && site && ((site.wood < 20 && !s.stock.wood) || (site.stone < 5 && !s.stock.stone))) block = 'Waiting for wood or stone';
    d.state = block ? 'Blocked' : 'Active';
    d.reason = block || (d.kind === 'housing' ? 'Extra builders are being hired and paid more' : 'Extra farmers are wanted and food earns a bonus');
    if (d.state === 'Active' && d.kind === 'housing' && !site) govern(s); // start the next house at once
    // Builders with nothing to build move to the fields.
    if (d.state === 'Active' && d.kind === 'food' && !site) {
      const spare: Citizen | undefined = alive(s).find(c => c.job === 'builder' && !c.haul);
      if (spare && alive(s).filter(c => c.job === 'farmer').length < 8) { release(s, spare); spare.job = 'farmer'; spare.goal = null; spare.path = []; }
    }
  }
}

export function setTax(s: Sim, rate: number) {
  if (rate < 0 || rate > 40 || s.tick - s.taxSince < 5 * DAY) return;
  s.tax = rate; s.taxSince = s.tick;
}

/** Spectator mode AI monarch: governs weekly using the exact same decree/tax commands. */
function aiMonarch(s: Sim) {
  const day = Math.floor(s.tick / DAY);
  if (!day || day % 7 !== 0 || s.mode !== 'spectator') return;
  const budget = Math.floor(s.treasury.coins * 0.4);
  if (budget >= 100) {
    if (s.alerts.some(a => a.key === 'food') && !active(s, 'food')) issue(s, 'food', Math.min(200, budget));
    else if (s.alerts.some(a => a.key === 'homes') && !active(s, 'housing')) issue(s, 'housing', Math.min(200, budget));
  }
  if (s.treasury.coins < 120 && s.tax < 20) setTax(s, s.tax + 5);
  else if (s.treasury.coins > 650 && s.tax > 10) setTax(s, s.tax - 5);
}

export function dailyCourt(s: Sim) {
  if (!s.officialMeta) {
    s.officialMeta = {
      governor: { ...officialMeta(s, s.officials.governor), appointedTick: 0 },
      treasurer: { ...officialMeta(s, s.officials.treasurer), appointedTick: 0 },
      general: { ...officialMeta(s, s.officials.general ?? 2), appointedTick: 0 },
    };
  }
  if (!s.laws) s.laws = { ...DEFAULT_LAWS };
  for (const office of OFFICES) {
    let holder = alive(s).find(c => c.id === s.officials[office]);
    if (!holder) {
      const best = alive(s).filter(c => !Object.values(s.officials).includes(c.id))
        .sort((a, b) => competence(s, b.id) - competence(s, a.id))[0];
      if (best) {
        s.officials[office] = best.id;
        s.officialMeta[office] = { ...officialMeta(s, best.id), appointedTick: s.tick };
        holder = best;
      }
    }
    if (holder) salary(s, holder);
  }
  // Auto-appoint general only if the current general is dead/missing and soldiers exist.
  const currentGen = alive(s).find(c => c.id === s.officials.general);
  if (!currentGen) {
    const soldiers = alive(s).filter(c => c.job === 'soldier').sort((a, b) => b.xp - a.xp || a.id - b.id);
    if (soldiers.length) {
      s.officials.general = soldiers[0].id;
      s.officialMeta.general = { ...officialMeta(s, soldiers[0].id), appointedTick: s.tick };
    }
  }
  aiMonarch(s);
  const laws = s.laws ?? DEFAULT_LAWS;
  const season = date(s.tick).season;
  for (const c of alive(s)) {
    const target = factors(c, s.tax, laws, season).reduce((n, f) => n + f[1], 500);
    c.happiness += Math.max(-100, Math.min(100, Math.max(0, Math.min(1000, target)) - c.happiness));
  }
}

function buildOfficialList(s: Sim): OfficialInfo[] {
  const list: OfficialInfo[] = [];
  for (const office of ['governor', 'treasurer', 'general'] as Office[]) {
    const id = s.officials[office] ?? 0;
    const c = s.citizens[id];
    if (!c) continue;
    const meta = s.officialMeta?.[office] ?? { ...officialMeta(s, id), appointedTick: 0 };
    const daysServed = Math.max(0, Math.floor((s.tick - meta.appointedTick) / DAY));
    const known = daysServed >= 20;
    list.push({
      office, id, name: c.name,
      competenceMin: known ? meta.competence : Math.max(0, meta.competence - 15),
      competenceMax: known ? meta.competence : Math.min(100, meta.competence + 15),
      competenceKnown: known,
      honesty: meta.honesty, flaw: meta.flaw, daysServed,
    });
  }
  return list;
}

function buildCandidates(s: Sim): CandidateInfo[] {
  const current = new Set([s.officials.governor, s.officials.treasurer, s.officials.general]);
  return alive(s).filter(c => c.age >= 16 && !current.has(c.id))
    .map(c => {
      const m = officialMeta(s, c.id);
      return {
        id: c.id, name: c.name,
        competenceMin: Math.max(0, m.competence - 15),
        competenceMax: Math.min(100, m.competence + 15),
        flaw: m.flaw, job: c.job,
      };
    });
}

function buildReport(s: Sim): CouncilReport {
  const gov = s.officialMeta?.governor ?? { ...officialMeta(s, s.officials.governor), appointedTick: 0 };
  const delayDays = Math.max(0, Math.floor((100 - gov.competence) / 30));
  const errorPct = Math.floor((100 - gov.competence) * 30 / 100);
  const sign = ((Math.floor(s.tick / DAY) + gov.competence) % 2 === 0 ? 1 : -1);
  const est = (v: number) => Math.max(0, Math.round(v * (100 + sign * Math.floor(errorPct / 2)) / 100));
  return {
    delayDays, errorPct,
    estimatedFood: est(s.stock.food),
    estimatedWood: est(s.stock.wood),
    treasuryTotals: s.ledgerTotals ?? {},
  };
}

export function court(s: Sim): Court {
  const folk = alive(s);
  return {
    tax: s.tax,
    taxWait: Math.max(0, Math.ceil((s.taxSince + 5 * DAY - s.tick) / DAY)),
    decrees: s.decrees,
    jobDecrees: buildJobSlots(s),
    weather: s.weather,
    goals: goalView(s),
    event: eventView(s),
    realm: {
      army: s.army, stage: s.stage, kingdoms: s.kingdoms,
      armyInfo: armyInfo(s), stageInfo: stageInfo(s),
    },
    factions: s.factions,
    royal: s.royal,
    happiness: Math.round(folk.reduce((n, c) => n + c.happiness, 0) / Math.max(1, folk.length) / 10),
    officials: OFFICES.map(o => `${o} ${s.citizens[s.officials[o]]?.name ?? 'vacant'}`).join(', '),
    officialList: buildOfficialList(s),
    candidates: buildCandidates(s),
    laws: s.laws ?? { ...DEFAULT_LAWS },
    report: buildReport(s),
    disaster: s.disaster ?? null,
    mode: s.mode ?? 'kingdom',
    difficulty: s.difficulty ?? 'normal',
    series: s.series ?? [],
    metrics: {
      tickMs: s.lastTickMs ?? 0,
      pathQueue: s.pathQueue ?? 0,
      pathExpansions: s.pathExpansions ?? 0,
      entities: folk.length + s.buildings.length + s.nodes.length,
    },
  };
}
