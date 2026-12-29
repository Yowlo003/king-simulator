import type { Sim } from './sim';
import { DAY } from './clock';
import { pay } from './economy';
import { add } from './dynasty';
type Choice = { label: string; cost?: number; run: (s: Sim) => string };
type Def = { title: string; text: (s: Sim) => string; choices: Choice[] };
const adults = (s: Sim) => s.citizens.filter(c => c.alive && c.age >= 16);
const treasurer = (s: Sim) => s.citizens[s.officials.treasurer];
const upset = (s: Sim, by: number) => adults(s).forEach(c => { c.upset = by; c.happiness = Math.max(0, c.happiness - by); });
const neighbour = (s: Sim) => s.kingdoms[1];

export const EVENTS: Record<string, Def> = {
  refugees: {
    title: 'Refugees at the border', text: () => 'Three families ask to settle here. They will need food and homes.',
    choices: [
      { label: 'Take them in', run: s => { for (let i = 0; i < 3; i++) add(s, 20 + i * 5, [], null); return 'Three refugees joined the settlement'; } },
      { label: 'Turn them away', run: s => { upset(s, 30); return 'The refugees were turned away, and some people disapprove'; } },
    ],
  },
  tribute: {
    title: 'A demand from Esk', text: () => 'Their envoy asks for 100 coins "to keep the peace".',
    choices: [
      { label: 'Pay 100 coins', cost: 100, run: s => { pay(s, s.treasury, neighbour(s).wallet, 100, 'tribute'); neighbour(s).relation = Math.min(100, neighbour(s).relation + 20); return 'Tribute paid to Esk'; } },
      { label: 'Refuse', run: s => {
        const k = neighbour(s);
        k.relation = Math.max(-100, k.relation - 20);
        if (k.relation > -30) return 'We refused Esk. Relations are worse';
        k.state = 'war'; return 'Esk declared war after our refusal';
      } },
    ],
  },
  theft: {
    title: 'Missing coins', text: s => `The books do not add up, and ${treasurer(s).name}, your treasurer, is suspected.`,
    choices: [
      { label: 'Dismiss the treasurer', run: s => {
        const old = treasurer(s);
        pay(s, old, s.treasury, old.coins, 'recovered');
        const next = adults(s).find(c => c.id !== old.id && c.id !== s.officials.governor);
        if (next) s.officials.treasurer = next.id;
        return `${old.name} was dismissed and their coins recovered`;
      } },
      { label: 'Look the other way', run: s => { pay(s, s.treasury, treasurer(s), Math.min(80, s.treasury.coins), 'embezzled'); return 'More coins vanished from the treasury'; } },
    ],
  },
  festival: {
    title: 'Harvest festival', text: () => 'The people hope the crown will pay for a celebration.',
    choices: [
      { label: 'Hold it (150 coins)', cost: 150, run: s => {
        const folk = adults(s), share = Math.floor(150 / folk.length);
        folk.forEach(c => { pay(s, s.treasury, c, share, 'festival'); c.happiness = Math.min(1000, c.happiness + 150); });
        return 'The festival lifted everyone\u2019s spirits';
      } },
      { label: 'Not this year', run: s => { upset(s, 40); return 'There was no festival, and people grumbled'; } },
    ],
  },
  blight: {
    title: 'Blight in the stores', text: () => 'Rot is spreading through the grain.',
    choices: [
      { label: 'Treat it (60 coins)', cost: 60, run: s => { pay(s, s.treasury, neighbour(s).wallet, 60, 'remedy'); return 'The grain was saved'; } },
      { label: 'Burn the rot', run: s => { const lost = Math.min(150, s.stock.food); s.stock.food -= lost; return `${lost} food was burned`; } },
    ],
  },
  caravan: {
    title: 'Merchant caravan', text: () => 'Traders from Varholm offer timber and stone at a fair price.',
    choices: [
      { label: 'Buy supplies (70 coins)', cost: 70, run: s => {
        pay(s, s.treasury, s.kingdoms[0].wallet, 70, 'import');
        s.kingdoms[0].relation = Math.min(100, s.kingdoms[0].relation + 10);
        const w = Math.max(0, Math.min(15, 80 - s.stock.wood));
        const st = Math.max(0, Math.min(8, 40 - s.stock.stone));
        s.stock.wood += w; s.produced.wood += w;
        s.stock.stone += st; s.produced.stone += st;
        return `Bought ${w} wood and ${st} stone from Varholm`;
      } },
      { label: 'Send them on', run: () => 'The caravan moved on to the next town' },
    ],
  },
  tournament: {
    title: 'Royal tournament', text: () => 'Soldiers and youth wish to hold a friendly contest of arms.',
    choices: [
      { label: 'Sponsor it (80 coins)', cost: 80, run: s => {
        const folk = adults(s), share = Math.max(1, Math.floor(80 / Math.max(1, folk.length)));
        folk.forEach(c => { pay(s, s.treasury, c, share, 'festival'); c.xp += 10; });
        s.armyMorale = Math.min(100, (s.armyMorale ?? 80) + 10);
        s.royal.legitimacy = Math.min(100, (s.royal.legitimacy ?? 85) + 5);
        return 'The tournament boosted morale, skill and royal prestige';
      } },
      { label: 'Cancel it', run: s => { s.armyMorale = Math.max(30, (s.armyMorale ?? 80) - 5); return 'The tournament was cancelled, lowering morale'; } },
    ],
  },
  noble_dispute: {
    title: 'Council quarrel', text: () => 'Your governor and treasurer clash over how funds are spent.',
    choices: [
      { label: 'Back the governor', run: s => {
        s.officialMeta.treasurer.honesty = Math.min(100, s.officialMeta.treasurer.honesty + 5);
        upset(s, 15);
        return 'You backed the governor; spending moved faster but some grumbled';
      } },
      { label: 'Back the treasurer', run: s => {
        s.royal.legitimacy = Math.min(100, (s.royal.legitimacy ?? 85) + 5);
        return 'You backed the treasurer; the books stayed tight and legitimacy rose';
      } },
    ],
  },
};

function record(s: Sim, text: string) {
  s.log.unshift({ id: ++s.noteId, tick: s.tick, text });
  if (s.log.length > 100) s.log.pop();
}
/** A new matter every 10 days. If the crown stays silent for 4 days it passes. */
export function dailyEvent(s: Sim) {
  const day = Math.floor(s.tick / DAY);
  if (s.event && day >= s.event.until) { record(s, `${EVENTS[s.event.key].title}: the matter passed without a ruling`); s.event = null; }
  if (s.event || day < 15 || day % 10 !== 5) return; // the treasury has recovered by then
  const keys = Object.keys(EVENTS);
  const key = keys[(s.seed + (day - 5) / 10) % keys.length];
  if (key === 'tribute' && neighbour(s).state === 'war') return;
  s.event = { key, until: day + 4 };
}
export function choose(s: Sim, index: number) {
  const def = s.event && EVENTS[s.event.key], choice = def?.choices[index];
  if (!choice || s.treasury.coins < (choice.cost ?? 0)) return;
  record(s, choice.run(s));
  s.event = null;
}
export function eventView(s: Sim) {
  if (!s.event) return null;
  const def = EVENTS[s.event.key];
  return {
    key: s.event.key, title: def.title, text: def.text(s), days: s.event.until - Math.floor(s.tick / DAY),
    choices: def.choices.map(c => ({ label: c.label, cost: c.cost ?? 0 })),
  };
}
