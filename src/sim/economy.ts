import type { Citizen, Good, Stock } from '../shared/types';
import { active } from './government';
import { steal } from './society';
import { capacity } from './jobs';
import type { Sim } from './sim';
export type Wallet = { coins: number };
const BASE: Stock = { food: 4, wood: 3, stone: 5, tools: 12, wool: 5, clothes: 14 };
const TARGET: Stock = { food: 500, wood: 60, stone: 30, tools: 15, wool: 40, clothes: 30 };

export const economy = () => ({
  treasury: { coins: 1000 }, market: { coins: 500 },
  marketStock: { food: 0, wood: 0, stone: 0, tools: 0, wool: 0, clothes: 0 } as Stock,
  firms: {
    soldier: { coins: 0 }, guard: { coins: 0 }, teacher: { coins: 0 }, merchant: { coins: 0 },
    crafter: { coins: 0 }, forester: { coins: 0 }, mason: { coins: 0 }, hunter: { coins: 0 }, shepherd: { coins: 0 }, tailor: { coins: 0 }, laborer: { coins: 0 }, forager: { coins: 0 }, quarrier: { coins: 0 },
    farmer: { coins: 50 }, fisherman: { coins: 50 }, lumberjack: { coins: 50 }, miner: { coins: 50 }, builder: { coins: 0 },
  },
  price: { ...BASE },
  ledger: [] as { tick: number; why: string; coins: number }[],
  ledgerTotals: {} as Record<string, number>,
  pantries: {} as Record<number, number>,
});

export const pantryTotal = (s: Sim) => Object.values(s.pantries ?? {}).reduce((a, b) => a + b, 0);

/** The only way coins move. */
export function pay(s: Sim, from: Wallet, to: Wallet, coins: number, why: string) {
  if (!Number.isInteger(coins) || coins <= 0 || from.coins < coins) return false;
  from.coins -= coins; to.coins += coins;
  s.ledger.push({ tick: s.tick, why, coins });
  if (s.ledger.length > 200) s.ledger.shift();
  if (!s.ledgerTotals) s.ledgerTotals = {};
  if (to === s.treasury) s.ledgerTotals[`in:${why}`] = (s.ledgerTotals[`in:${why}`] ?? 0) + coins;
  if (from === s.treasury) s.ledgerTotals[`out:${why}`] = (s.ledgerTotals[`out:${why}`] ?? 0) + coins;
  return true;
}
function wage(s: Sim, from: Wallet, c: Citizen, gross: number) {
  if (!pay(s, from, c, gross, 'wage')) return;
  c.owed += gross * s.tax; // hundredths of a coin, so small wages still pay tax
  const tax = Math.floor(c.owed / 100);
  if (pay(s, c, s.treasury, tax, 'tax')) c.owed -= tax * 100;
}
/** A housing decree pays from its own budget first, and pays builders more. */
export const fund = (s: Sim): Wallet => {
  const d = active(s, 'housing');
  return d && d.escrow.coins >= 10 ? d.escrow : s.treasury;
};
export const builderPay = (s: Sim, c: Citizen) => {
  const d = active(s, 'housing');
  const from = fund(s);
  const bonus = d && d.priority === 'high' && from === d.escrow ? 4 : from === s.treasury ? 2 : 3;
  wage(s, from, c, Math.min(bonus, from.coins));
};
export const servicePay = (s: Sim, c: Citizen) => wage(s, s.treasury, c, Math.min(1, s.treasury.coins));
export const salary = (s: Sim, c: Citizen) => wage(s, s.treasury, c, Math.min(15, s.treasury.coins));

export function sell(s: Sim, c: Citizen, good: Good) {
  const price = Math.max(1, Math.floor(s.price[good] * 0.8));
  const room = good === 'wood' || good === 'stone' ? Math.max(0, capacity(s, c.job!) - s.stock[good]) : c.carry;
  const qty = Math.min(c.carry, room, Math.floor(s.market.coins / price));
  if (!qty || !c.job) return;
  pay(s, s.market, s.firms[c.job], qty * price, 'goods');
  // Tools and clothes are sold into the market's own storage for citizens to buy.
  if (good === 'tools' || good === 'clothes') {
    if (!s.marketStock) s.marketStock = { food: 0, wood: 0, stone: 0, tools: 0, wool: 0, clothes: 0 };
    s.marketStock[good] = (s.marketStock[good] ?? 0) + qty;
  } else {
    s.stock[good] += qty;
  }
  c.carry -= qty;
  const d = active(s, 'food');
  if (d && good === 'food') pay(s, d.escrow, c, Math.min(qty, d.escrow.coins), 'food subsidy');
}

/** Citizen buys a tool from the market storage for +25% output speed over 10 work days. */
export function buyTool(s: Sim, c: Citizen): boolean {
  if (!s.marketStock || (s.marketStock.tools ?? 0) < 1) return false;
  const cost = s.price.tools ?? BASE.tools;
  if (!pay(s, c, s.market, cost, 'tool')) return false;
  s.marketStock.tools--;
  s.used.tools = (s.used.tools ?? 0) + 1;
  c.toolDays = 10;
  return true;
}

/** Citizen (or parent for a child) buys warm clothing from the market storage. */
export function buyClothes(s: Sim, c: Citizen): boolean {
  if (!s.marketStock || (s.marketStock.clothes ?? 0) < 1) return false;
  const cost = s.price.clothes ?? BASE.clothes;
  const from = c.coins >= cost ? c
    : c.age < 16 ? s.citizens.find(o => c.parents.includes(o.id) && o.alive && o.coins >= cost) ?? null
    : partner(s, c, cost);
  if (!from || !pay(s, from, s.market, cost, 'clothes')) return false;
  s.marketStock.clothes--;
  s.used.clothes = (s.used.clothes ?? 0) + 1;
  c.clothesDays = 25;
  return true;
}

/** Monarch orders wool (to warehouse) or tools/clothes (to market storage) using treasury coins. */
export function marketBuy(s: Sim, good: 'wool' | 'tools' | 'clothes', qty: number) {
  if (qty <= 0 || !Number.isInteger(qty)) return;
  const unit = s.price[good] ?? BASE[good];
  const cost = unit * qty;
  if (!pay(s, s.treasury, s.market, cost, `buy ${good}`)) return;
  if (!s.marketStock) s.marketStock = { food: 0, wood: 0, stone: 0, tools: 0, wool: 0, clothes: 0 };
  if (good === 'wool') {
    s.stock.wool = (s.stock.wool ?? 0) + qty;
    s.produced.wool = (s.produced.wool ?? 0) + qty;
  } else {
    s.marketStock[good] = (s.marketStock[good] ?? 0) + qty;
    s.produced[good] = (s.produced[good] ?? 0) + qty;
  }
  s.log.unshift({ id: ++s.noteId, tick: s.tick, text: `Purchased ${qty} ${good} for ${cost} coins` });
  if (s.log.length > 100) s.log.pop();
}
/** Broke and very hungry citizens are fed at the treasury's expense. */
const mealFoodTax = (s: Sim) => Math.floor(s.price.food * (s.laws?.foodTax ?? 0) / 100);
const mealCost = (s: Sim) => s.price.food + mealFoodTax(s);
const payer = (s: Sim, c: Citizen): Wallet | null => {
  const cost = mealCost(s);
  return c.coins >= cost ? c : c.age < 16
    // Children are fed by a parent, or by the crown.
    ? s.citizens.find(o => c.parents.includes(o.id) && o.alive && o.coins >= cost)
      ?? (s.treasury.coins >= s.price.food ? s.treasury : null)
    : partner(s, c, cost) ?? (c.hunger < 250 && s.treasury.coins >= s.price.food ? s.treasury : null);
};
const partner = (s: Sim, c: Citizen, cost: number) =>
  s.citizens.find(o => o.id === c.spouse && o.alive && o.coins >= cost) ?? null;
export const canEat = (s: Sim, c: Citizen) =>
  (c.home !== null && (s.pantries?.[c.home] ?? 0) > 0) || (s.stock.food > 0 && (!!payer(s, c) || c.hunger < 400)); // the desperate may steal

export function buyMeal(s: Sim, c: Citizen) {
  const gain = s.laws?.rationing ? 400 : 480;
  if (c.home !== null && s.pantries?.[c.home] > 0) {
    s.pantries[c.home]--; s.eaten++; c.hunger = Math.min(1000, c.hunger + gain);
    return;
  }
  const from = payer(s, c);
  if (s.stock.food < 1) return;
  if (from) {
    if (!pay(s, from, s.market, s.price.food, 'food')) return;
    const ft = mealFoodTax(s);
    if (ft > 0 && from !== s.treasury) pay(s, from, s.treasury, ft, 'food tax');
  } else if (c.hunger < 400) steal(s, c);
  else return;
  s.stock.food--; s.eaten++; c.hunger = Math.min(1000, c.hunger + gain);
  // Well-off households stock 1 extra unit in their home pantry when food is plentiful.
  if (c.home !== null && from === c && s.stock.food > 300 && (s.pantries[c.home] ?? 0) < 2 && c.coins >= s.price.food * 2) {
    if (pay(s, c, s.market, s.price.food, 'food')) {
      s.stock.food--; s.pantries[c.home] = (s.pantries[c.home] ?? 0) + 1;
    }
  }
}
export const inherit = (s: Sim, c: Citizen) => { pay(s, c, s.treasury, c.coins, 'estate'); };

/** Buildings wear out: the crown buys materials and pays builders to repair them. */
function upkeep(s: Sim) {
  const count = s.buildings.filter(b => !b.site).length;
  const floor = s.difficulty === 'hard' ? 150 : 200;
  for (const [good, need] of [['wood', Math.min(24, count * 2)], ['stone', Math.min(12, count)]] as const) {
    // Repairs wait rather than eat the crown's last coins.
    const qty = Math.min(need, s.stock[good], Math.floor(Math.max(0, s.treasury.coins - floor) / s.price[good]));
    if (pay(s, s.treasury, s.market, qty * s.price[good], 'upkeep')) { s.stock[good] -= qty; s.used[good] += qty; }
  }
  // Keep total builder repair stipend balanced as builder count scales up.
  const builders = s.citizens.filter(c => c.alive && c.job === 'builder');
  if (builders.length) {
    const share = Math.max(2, Math.min(5, Math.floor(15 / builders.length)));
    for (const c of builders) wage(s, s.treasury, c, Math.min(share, s.treasury.coins));
  }
}
export function dailyMoney(s: Sim) {
  for (const [job, firm] of Object.entries(s.firms)) {
    const workers = s.citizens.filter(c => c.alive && c.job === job);
    if (!workers.length) continue;
    const share = Math.floor(Math.floor(Math.max(0, firm.coins - 20) * 0.9) / workers.length);
    workers.forEach(c => wage(s, firm, c, share));
  }
  upkeep(s);
  pay(s, s.market, s.treasury, s.market.coins - 500, 'market dues');
  // The crown's market must always be able to buy, or food stops arriving.
  pay(s, s.treasury, s.market, Math.min(s.treasury.coins, 500 - s.market.coins), 'market funding');
  // Without this, savings pile up and the treasury can no longer feed the jobless.
  const levy = s.difficulty === 'easy' ? 6 : 5;
  for (const c of s.citizens) if (c.alive) pay(s, c, s.treasury, Math.floor(Math.max(0, c.coins - 40) / levy), 'savings levy');
  // Corrupt treasurer siphon (only if honesty < 35 and treasury > 350).
  const tMeta = s.officialMeta?.treasurer;
  if (tMeta && tMeta.honesty < 35 && s.treasury.coins > 350) {
    const holder = s.citizens[s.officials.treasurer];
    if (holder?.alive) pay(s, s.treasury, holder, Math.min(10, Math.floor((35 - tMeta.honesty) / 3)), 'embezzled');
  }
  for (const g of Object.keys(BASE) as Good[]) {
    const supply = (s.stock[g] ?? 0) + (g === 'tools' || g === 'clothes' ? (s.marketStock?.[g] ?? 0) : 0);
    const goal = Math.round(BASE[g] * Math.min(3, Math.max(0.5, TARGET[g] / Math.max(1, supply))));
    const limit = Math.max(1, Math.floor((s.price[g] ?? BASE[g]) / 10));
    s.price[g] = (s.price[g] ?? BASE[g]) + Math.max(-limit, Math.min(limit, goal - (s.price[g] ?? BASE[g])));
  }
}
