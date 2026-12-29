import type { Royal, SuccessionLaw } from '../shared/types';
import { release } from './jobs';
import { inherit } from './economy';
import { DAY } from './clock';
import { buildingBeds } from './build';
import type { Sim } from './sim';
const YEAR = 40, LIMIT = 75;
const NAMES = 'Aldric Berin Cecily Doran Elswyth Frey Gisela Hadrian Isolde Leofric Maud Osric Rowena Theron'.split(' ');
export const dynasty = () => ({
  royal: {
    name: 'Aldric', age: 45, reign: 0, chosen: null, born: 3, law: 'eldest', legitimacy: 85,
    heirs: [{ name: 'Berin', age: 19 }, { name: 'Cecily', age: 14 }],
  } as Royal,
});
const roll = (s: Sim, a: number, b: number) =>
  (Math.imul(s.seed ^ Math.imul(a + 3, 668265263) ^ Math.imul(b + 11, 374761393), 1274126177) >>> 12) % 1000;
function record(s: Sim, text: string) {
  s.log.unshift({ id: ++s.noteId, tick: s.tick, text });
  if (s.log.length > 100) s.log.pop();
}
export function chooseHeir(s: Sim, index: number) {
  if (s.royal.heirs[index]) s.royal.chosen = index;
}
export function setSuccessionLaw(s: Sim, law: SuccessionLaw) {
  s.royal.law = law;
  s.royal.legitimacy = Math.max(0, (s.royal.legitimacy ?? 85) - 5);
  record(s, `Succession law changed to ${law}`);
}
function succeed(s: Sim) {
  const r = s.royal;
  const law = r.law ?? 'eldest';
  const eldest = r.heirs.reduce((best, h, i) => (h.age > (r.heirs[best]?.age ?? -1) ? i : best), 0);
  const pick = law === 'appointed' ? (r.chosen ?? eldest)
    : law === 'council' ? (r.heirs.findIndex(h => h.age >= 16) >= 0 ? r.heirs.findIndex(h => h.age >= 16) : eldest)
    : (r.chosen ?? eldest);
  const heir = r.heirs[pick];
  const name = heir?.name ?? s.citizens[s.officials.governor]?.name ?? 'Regent';
  record(s, !heir ? `${r.name} died without an heir. The council crowned ${name}.`
    : `${r.name} died. ${name} is crowned${heir.age < 16 ? ' with a regent' : ''} (${law} law).`);
  let legitimacy = r.legitimacy ?? 85;
  if (heir && law === 'eldest' && pick !== eldest) {
    record(s, 'Some dispute the succession over the eldest');
    legitimacy = Math.max(10, legitimacy - 25);
    for (const c of s.citizens) c.happiness = Math.max(0, c.happiness - 100);
  } else {
    legitimacy = Math.min(100, legitimacy + 5);
  }
  s.royal = { name, age: heir?.age ?? 35, reign: 0, chosen: null, born: r.born, law, legitimacy, heirs: r.heirs.filter((_, i) => i !== pick) };
}

export function dailyDynasty(s: Sim) {
  const day = Math.floor(s.tick / DAY);
  const folk = s.citizens.filter(c => c.alive);
  for (const c of folk) {
    if (day && (day + c.id) % YEAR === 0) c.age++;
    if (c.age >= 60 && roll(s, c.id, day) < c.age - 59) { c.alive = false; release(s, c); inherit(s, c); record(s, `${c.name} died of old age, aged ${c.age}`); }
  }
  // Births need a married couple, stored food and room to grow.
  for (const a of folk) {
    if (folk.length >= LIMIT || s.stock.food < folk.length * 12) break;
    const b = a.spouse === null ? null : s.citizens[a.spouse];
    if (!a.alive || !b?.alive || a.id > b.id || a.age > 45 || b.age > 45 || roll(s, a.id + 500, day) >= 6) continue;
    const free = (i: number) => buildingBeds(s.buildings[i]) > s.citizens.filter(c => c.alive && c.home === i).length;
    const home = a.home !== null && free(a.home) ? a.home : s.buildings.findIndex((_, i) => free(i));
    add(s, 0, [a.id, b.id], home < 0 ? null : home);
    record(s, `${a.name} and ${b.name} had a child`);
  }
  if (folk.filter(c => c.age >= 16).length < 20 && s.stock.food > 200) {
    add(s, 22, [], null);
    record(s, 'A newcomer arrived looking for work');
  }
  // The royal family.
  if (!day || day % YEAR) return;
  const r = s.royal;
  r.age++; r.reign++;
  for (const heir of r.heirs) heir.age++;
  if (r.age < 50 && r.heirs.length < 3 && roll(s, 901, day) < 300) r.heirs.push({ name: NAMES[r.born++ % NAMES.length], age: 0 });
  if (r.age >= 55 && roll(s, 902, day) < (r.age - 54) * 30) succeed(s);
}

export function add(s: Sim, age: number, parents: number[], home: number | null) {
  const id = s.citizens.length, door = s.buildings[0].door;
  const like = s.citizens[0];
  s.citizens.push({
    ...like, id, name: NAMES[(id * 5) % NAMES.length], age, parents, home, x: door.x, y: door.y, alive: true,
    hunger: 800, energy: 1000, health: 1000, happiness: 600, coins: 0, owed: 0, xp: 0, spouse: null, thefts: 0,
    job: null, node: null, carry: 0, haul: null, goal: null, reason: 'Just arrived', path: [], walk: 0, busy: 0,
    education: 'none', toolDays: 0, jailedUntil: 0,
  });
}
