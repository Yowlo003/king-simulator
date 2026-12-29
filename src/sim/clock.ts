export const DAY = 1440, TICKS_PER_SECOND = 10;
export function date(tick: number) {
  const t = tick + 360; // a new game starts at 06:00
  const day = Math.floor(t / DAY);
  return {
    year: Math.floor(day / 40) + 1,
    season: ['Spring', 'Summer', 'Autumn', 'Winter'][Math.floor(day / 10) % 4],
    day: (day % 10) + 1,
    time: `${String(Math.floor((t % DAY) / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`,
  };
}
