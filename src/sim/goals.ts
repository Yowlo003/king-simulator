import type { Sim } from './sim';
import { DAY } from './clock';
const folk = (s: Sim) => s.citizens.filter(c => c.alive);
const built = (s: Sim, type: string) => s.buildings.some(b => b.type === type && !b.site);
export const GOALS: [string, string, string, (s: Sim) => boolean, (s: Sim) => void][] = [
  ['village', 'Grow into a village (30 people, most with homes)', '+10 happiness, +5 legitimacy',
    s => s.stage !== 'Hamlet',
    s => { s.royal.legitimacy = Math.min(100, (s.royal.legitimacy ?? 85) + 5); }],
  ['civic', 'Have both a school and a guard post', '+10 happiness, +5 legitimacy',
    s => built(s, 'school') && built(s, 'guardpost'),
    s => { s.royal.legitimacy = Math.min(100, (s.royal.legitimacy ?? 85) + 5); }],
  ['workshop', 'Build a workshop for tools', '+10 happiness, +10 morale',
    s => built(s, 'workshop'),
    s => { s.armyMorale = Math.min(100, (s.armyMorale ?? 80) + 10); }],
  ['market', 'Build a market square', '+10 relation with Varholm',
    s => built(s, 'market'),
    s => { s.kingdoms[0].relation = Math.min(100, s.kingdoms[0].relation + 10); }],
  ['city', 'Grow into a city (55 people & civic buildings)', '+10 happiness, +10 legitimacy',
    s => s.stage === 'City' || s.stage === 'Kingdom',
    s => { s.royal.legitimacy = Math.min(100, (s.royal.legitimacy ?? 85) + 10); }],
  ['winters', 'Survive three winters (day 120)', '+10 happiness, +10 legitimacy',
    s => s.tick >= 120 * DAY,
    s => { s.royal.legitimacy = Math.min(100, (s.royal.legitimacy ?? 85) + 10); }],
  ['treasury', 'Hold 1,000 coins in the treasury', '+10 happiness',
    s => s.treasury.coins >= 1000, () => {}],
  ['trade', 'Sign a trade treaty', '+10 relation with all peaceful kingdoms',
    s => s.kingdoms.some(k => k.state === 'treaty'),
    s => { s.kingdoms.filter(k => k.state !== 'war').forEach(k => { k.relation = Math.min(100, k.relation + 10); }); }],
  ['content', 'Reach 80% average happiness', '+10 legitimacy',
    s => folk(s).reduce((n, c) => n + c.happiness, 0) / Math.max(1, folk(s).length) >= 800,
    s => { s.royal.legitimacy = Math.min(100, (s.royal.legitimacy ?? 85) + 10); }],
  ['dynasty', 'Pass the crown to an heir', '+10 happiness',
    s => s.royal.name !== 'Aldric', () => {}],
];
/** Once a day. A goal stays achieved, and reaching it cheers everyone and grants a reward. */
export function dailyGoals(s: Sim) {
  for (const [id, text, reward, met, apply] of GOALS) {
    if (s.goals?.includes(id) || !met(s)) continue;
    s.goals = [...(s.goals ?? []), id];
    folk(s).forEach(c => { c.happiness = Math.min(1000, c.happiness + 100); });
    apply(s);
    s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `Goal achieved: ${text} (${reward})` });
  }
}
export const goalView = (s: Sim) => GOALS.map(([id, text, reward]) => ({ text, reward, done: !!s.goals?.includes(id) }));
