# 08. Education and Skills

**After the MVP (Milestone 9 or later).**

## Purpose and requirements
Citizens improve by working, teaching and schooling, so experience matters and can be lost.

## Responsibilities and dependencies
Skill growth, schools, apprenticeships. Depends on documents 07 and 19.

## Data
`skills: Partial<Record<Profession, number>>` (0 to 100); `education: 'none'|'basic'|'advanced'`.

## Rules
- Practice: +1 skill per 3 full work days, slower above 60.
- Apprentice beside a worker 20 or more points higher: double growth.
- Output multiplier: `100 + skill / 2` percent.
- School: ages 6 to 14, needs a teacher and a seat, grants `basic` (+20% growth).
- Skills never fall below half their best value.

## State transitions
None, pupil, apprentice, worker, master (skill 80+).

## Pseudocode
```ts
function practise(c: Citizen, p: Profession, mentor?: Citizen) {
  const s = c.skills[p] ?? 0;
  const teach = mentor && (mentor.skills[p] ?? 0) >= s + 20 ? 2 : 1;
  c.xp += teach * (c.education === 'none' ? 10 : 12) / (s > 60 ? 2 : 1);
  if (c.xp >= 30) { c.xp -= 30; c.skills[p] = Math.min(100, s + 1); }
}
```
Store `xp` as an integer and round down.

## Example
The only skilled miner dies; stone output drops until an apprentice catches up.

## Failure and recovery
No teacher: learning by practice still works.

## Performance
Updated once per work day.

## Tests and acceptance
- [ ] Skills stay within 0 to 100.
- [ ] Mentored workers improve measurably faster.

## Implementation order and assets
Skills first, then apprentices, then schools. Assets: `building.school`, `ui.skill`.
