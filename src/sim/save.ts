import { DEFAULT_LAWS } from '../shared/happiness';
import { dynasty } from './dynasty';
import { realm } from './realm';
import { makeGrid } from './path';
import type { Sim } from './sim';
export const VERSION = 16;
/** Upgrades a save from the keyed version to the next one. */
const migrations: Record<number, (state: any) => any> = {
  1: old => ({
    ...old, weather: 'clear', factions: [],
    citizens: old.citizens.map((c: object) => ({ ...c, xp: 0, spouse: null, thefts: 0 })),
  }),
  2: old => ({
    ...old, ...dynasty(),
    citizens: old.citizens.map((c: { id: number }) => ({ ...c, age: 18 + (c.id * 7) % 23, parents: [] })),
  }),
  3: old => ({ ...old, crimes: [], firms: { ...old.firms, guard: { coins: 0 }, teacher: { coins: 0 } } }),
  4: old => ({ ...old, ...realm(), firms: { ...old.firms, soldier: { coins: 0 } } }),
  5: old => ({
    ...old,
    laws: old.laws ?? { ...DEFAULT_LAWS },
    ledgerTotals: old.ledgerTotals ?? {},
    pantries: old.pantries ?? {},
    roads: old.roads ?? [],
    series: old.series ?? [],
    disaster: old.disaster ?? null,
    lastDisasterYear: old.lastDisasterYear ?? 0,
    armyPosture: old.armyPosture ?? 'garrison',
    armyMorale: old.armyMorale ?? 80,
    stageMetDays: old.stageMetDays ?? 0,
    stageFailDays: old.stageFailDays ?? 0,
    mode: old.mode ?? 'kingdom',
    difficulty: old.difficulty ?? 'normal',
    lastTickMs: 0, pathQueue: 0, pathExpansions: 0,
    stock: { tools: 0, ...old.stock },
    produced: { tools: 0, ...old.produced },
    used: { tools: 0, ...old.used },
    price: { tools: 12, ...old.price },
    firms: { merchant: { coins: 0 }, ...old.firms },
    royal: { law: 'eldest', legitimacy: 85, ...old.royal },
    officials: { general: 2, ...old.officials },
    officialMeta: old.officialMeta ?? {
      governor: { competence: 55, honesty: 75, flaw: 'steady', appointedTick: 0 },
      treasurer: { competence: 60, honesty: 70, flaw: 'steady', appointedTick: 0 },
      general: { competence: 50, honesty: 80, flaw: 'steady', appointedTick: 0 },
    },
    citizens: old.citizens.map((c: object) => ({ education: 'none', toolDays: 0, jailedUntil: 0, ...c })),
  }),
  6: old => ({
    ...old,
    firms: { crafter: { coins: 0 }, forager: { coins: 0 }, ...old.firms },
  }),
  7: old => ({
    ...old,
    citizens: old.citizens.map((c: { job?: string | null }) => ({ training: c.job === 'soldier' ? 100 : 0, ...c })),
  }),
  8: old => ({
    ...old,
    firms: { forester: { coins: 0 }, ...old.firms },
  }),
  9: old => ({
    ...old,
    firms: { quarrier: { coins: 0 }, ...old.firms },
  }),
  10: old => ({
    ...old,
    firms: { mason: { coins: 0 }, ...old.firms },
  }),
  11: old => ({
    ...old,
    animals: old.animals ?? [],
    animalNextId: old.animalNextId ?? 0,
    firms: { hunter: { coins: 0 }, ...old.firms },
  }),
  12: old => ({
    ...old,
    firms: { shepherd: { coins: 0 }, ...old.firms },
  }),
  13: old => ({
    ...old,
    jobDecrees: old.jobDecrees ?? {},
  }),
  14: old => ({
    ...old,
    marketStock: old.marketStock ?? {
      food: 0, wood: 0, stone: 0, tools: old.stock?.tools ?? 0, wool: 0, clothes: 0,
    },
    stock: { wool: 0, clothes: 0, ...old.stock, tools: 0 },
    produced: { wool: 0, clothes: 0, ...old.produced },
    used: { wool: 0, clothes: 0, ...old.used },
    price: { wool: 5, clothes: 14, ...old.price },
    firms: { tailor: { coins: 0 }, ...old.firms },
    citizens: old.citizens.map((c: object) => ({ clothesDays: 0, ...c })),
  }),
  15: old => ({
    ...old,
    firms: { laborer: { coins: 0 }, ...old.firms },
  }),
};

export function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function serialize(s: Sim) {
  const { grid, map, ...rest } = s;
  const state = JSON.stringify({ ...rest, map: Array.from(map), cost: Array.from(grid.cost) });
  return JSON.stringify({ version: VERSION, checksum: hash(state), state });
}
export function deserialize(text: string): Sim {
  let file: { version: number; checksum: number; state: string };
  try { file = JSON.parse(text); } catch { throw new Error('That file is not a save'); }
  if (file.version > VERSION) throw new Error('This save is from a newer version');
  if (typeof file.state !== 'string' || hash(file.state) !== file.checksum) throw new Error('The save is damaged');
  let state = JSON.parse(file.state);
  for (let v = file.version; v < VERSION; v++) state = migrations[v](state);
  const { map, cost, ...rest } = state;
  return { ...rest, map: Uint8Array.from(map), grid: makeGrid(Uint8Array.from(cost)) };
}
