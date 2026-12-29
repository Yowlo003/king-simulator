import type { FromSim } from '../shared/types';
type Clock = Extract<FromSim, { type: 'CLOCK' }>;
export function statusLine(data: Clock) {
  const homeless = data.citizens.filter(z => z.alive && z.home === null).length;
  const site = data.buildings.find(b => b.site)?.site;
  return `Weather: ${data.court.weather}  Treasury ${data.treasury}  Food price ${data.foodPrice}  Homeless ${homeless}` + (site ? `. Building a ${data.buildings.find(b => b.site)!.type.replace(/_/g, ' ')}: wood ${site.wood}/20, stone ${site.stone}/5, work ${site.done / 6 | 0}%` : '');
}
