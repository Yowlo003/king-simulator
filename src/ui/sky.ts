import type { FromSim } from '../shared/types';
type Clock = Extract<FromSim, { type: 'CLOCK' }>;
/** Night tint, rain and snow. */
export function drawSky(data: Clock) {
  const sky = document.getElementById('sky')!, hour = ((data.tick + 360) % 1440) / 60;
  const dark = hour >= 21 || hour < 5 ? 0.45 : hour >= 19 ? (hour - 19) * 0.22 : hour < 7 ? (7 - hour) * 0.22 : 0;
  sky.style.backgroundColor = `rgba(15, 25, 60, ${dark})`;
  sky.className = data.court.weather === 'storm' ? 'rain' : data.court.weather;
  sky.style.animationPlayState = data.speed ? 'running' : 'paused';
}
