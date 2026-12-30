import type { Citizen, Laws } from './types';
export const DEFAULT_LAWS: Laws = {
  foodTax: 0, rationing: false, curfew: false, schooling: false, theftPenalty: 'normal',
};
export const factors = (c: Citizen, tax: number, laws: Laws = DEFAULT_LAWS, season?: string): [string, number][] => [
  c.home === null ? ['No home', -200] : ['Has a home', 150],
  c.hunger > 300 ? ['Well fed', 100] : ['Hungry', -200],
  c.age < 16 ? [laws.schooling ? 'Attending school' : 'A child', laws.schooling ? 120 : 100]
    : c.job ? ['Employed', 100] : ['No work', -150],
  ...((c.clothesDays ?? 0) > 0 ? [['Warmly dressed', 50] as [string, number]]
    : season === 'Winter' ? [['Cold in winter', -60] as [string, number]] : []),
  ...(c.spouse === null ? [] : [['Married', 50] as [string, number]]),
  ...(c.upset ? [['Recent punishment or royal ruling', -c.upset] as [string, number]] : []),
  ...(laws.foodTax > 0 ? [[`Food tax ${laws.foodTax}%`, -laws.foodTax * 4] as [string, number]] : []),
  ...(laws.rationing ? [['Rationing', -25] as [string, number]] : []),
  ...(laws.curfew ? [['Curfew', -20] as [string, number]] : []),
  ...(laws.theftPenalty === 'harsh' ? [['Harsh laws', -15] as [string, number]] : []),
  [`Tax ${tax}%`, -tax * 5],
];
