import type { Alert, HistoryPoint, Note, Pos } from '../shared/types';
import { DAY } from './clock';
import { court } from './government';
import type { Sim } from './sim';
export const history = () => ({
  log: [] as Note[], alerts: [] as Alert[], noteId: 0,
  series: [] as HistoryPoint[],
  seen: { dead: [] as number[], houses: 4, sites: 0, tax: 10, decrees: {} as Record<string, string> },
});
const spot = (p: Pos): Pos => ({ x: p.x, y: p.y }); // copies survive saving unchanged
function note(s: Sim, text: string, at?: Pos, who?: number) {
  s.log.unshift({ id: ++s.noteId, tick: s.tick, text, at: at && spot(at), who });
  if (s.log.length > 100) s.log.pop();
}
export function recordSeries(s: Sim) {
  const day = Math.floor(s.tick / DAY);
  const folk = s.citizens.filter(c => c.alive);
  if (!s.series) s.series = [];
  if (s.series[s.series.length - 1]?.day === day) return;
  const mood = Math.round(folk.reduce((n, c) => n + c.happiness, 0) / Math.max(1, folk.length) / 10);
  s.series.push({
    day, pop: folk.length, food: s.stock.food, treasury: s.treasury.coins, happiness: mood,
    wood: s.stock.wood, stone: s.stock.stone,
    tools: (s.marketStock?.tools ?? 0) + (s.stock.tools ?? 0),
    wool: s.stock.wool ?? 0,
    clothes: s.marketStock?.clothes ?? 0,
  });
  if (s.series.length > 80) s.series.shift();
}
/** Hourly: record what changed and raise or clear alerts. */
export function chronicle(s: Sim) {
  const folk = s.citizens.filter(c => c.alive), store = s.buildings[0].door, seen = s.seen;
  for (const c of s.citizens) if (!c.alive && !seen.dead.includes(c.id)) {
    seen.dead.push(c.id); note(s, `${c.name} died${c.hunger === 0 ? ' of hunger' : ''}`, { x: c.x, y: c.y }, c.id);
  }
  const site = s.buildings.find(b => b.site);
  const houses = s.buildings.filter(b => b.type === 'house' && !b.site).length;
  if (houses > seen.houses) note(s, 'A house was finished', s.buildings[s.buildings.length - (site ? 2 : 1)]);
  if (site && !seen.sites) note(s, `The governor started a ${site.type.replace(/_/g, ' ')}`, site);
  seen.houses = houses; seen.sites = site ? 1 : 0;
  if (s.tax !== seen.tax) { note(s, `Income tax changed from ${seen.tax}% to ${s.tax}%`); seen.tax = s.tax; }
  for (const d of s.decrees) {
    if (seen.decrees[d.kind] !== d.state) note(s, `Decree (${d.kind}): ${d.state}. ${d.reason}`, store);
    seen.decrees[d.kind] = d.state;
  }
  const homeless = folk.filter(c => c.home === null).length;
  const count = (job: string) => folk.filter(c => c.job === job).length;
  const mood = court(s).happiness;
  const rule = (key: string, enter: boolean, exit: boolean, text: string, at: Pos, severity: 'warning' | 'critical' = 'warning') => {
    const i = s.alerts.findIndex(a => a.key === key);
    if (i < 0 && enter) { s.alerts.push({ key, text, at: spot(at), severity }); note(s, text, at); }
    else if (i >= 0 && exit) { s.alerts.splice(i, 1); note(s, key.startsWith('group: ') ? `The complaint about ${key.slice(7)} has ended` : `Resolved: ${key}`, at); }
    else if (i >= 0) s.alerts[i] = { key, text, at: spot(at), severity };
  };
  for (const f of s.factions.filter(o => o.days > 0))
    rule(`group: ${f.key}`, true, false, `${f.size} people ${f.days >= 10 ? 'are on strike' : f.days >= 3 ? 'are protesting' : 'are grumbling'} about ${f.key}.`, store, f.days >= 10 ? 'critical' : 'warning');
  for (const a of [...s.alerts]) if (a.key.startsWith('group: ') && !s.factions.some(f => f.days > 0 && a.key === `group: ${f.key}`)) rule(a.key, false, true, '', store);
  rule('food', s.stock.food < folk.length * 9, s.stock.food >= folk.length * 15,
    `Food is low (${s.stock.food}). ${count('farmer')} farmers and ${count('fisherman')} fishers feed ${folk.length} people. Price ${s.price.food}.`, store, 'critical');
  rule('homes', homeless > folk.length * 0.15, homeless <= folk.length * 0.05,
    `${homeless} people have no home. ${site ? `Construction is under way with ${count('builder')} builders.` : 'No house is being built.'}`, site ?? store, 'warning');
  rule('treasury', s.treasury.coins < 100, s.treasury.coins > 200, `The treasury is low (${s.treasury.coins}). Tax is ${s.tax}%.`, store, 'critical');
  rule('project', !!site && site.site!.idle >= 2, !site || site.site!.idle === 0,
    `Building has stalled. Wood in store ${s.stock.wood}, stone ${s.stock.stone}.`, site ?? store, 'warning');
  rule('unrest', mood < 35, mood > 45, `The people are unhappy (${mood}%). Check homes, food, work and tax.`, store, 'critical');
  rule('disaster', !!s.disaster, !s.disaster,
    s.disaster ? `Disaster (${s.disaster.state}): ${s.disaster.kind} (${s.disaster.daysLeft}d left).` : '',
    s.disaster ? { x: s.disaster.x, y: s.disaster.y } : store, 'critical');
  const nearWolf = s.animals?.find(a => a.alive && a.kind === 'wolf' && Math.abs(a.x - store.x) + Math.abs(a.y - store.y) <= 10);
  const clearWolves = !s.animals?.some(a => a.alive && a.kind === 'wolf' && Math.abs(a.x - store.x) + Math.abs(a.y - store.y) <= 14);
  rule('wolves', !!nearWolf, clearWolves,
    nearWolf ? 'A wolf was spotted near town! Guards, soldiers, and hunters will drive it off.' : '',
    nearWolf ? { x: nearWolf.x, y: nearWolf.y } : store, 'warning');
}
