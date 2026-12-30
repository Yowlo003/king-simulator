import { h, render } from 'preact';
import { date } from '../sim/clock';
import { VERSION_LABEL } from '../shared/version';
import type { Speed, Stock } from '../shared/types';
let armed = 0;

const BADGE: Record<string, { label: string; color: string }> = {
  food: { label: 'Food', color: '#e3c04a' },
  wood: { label: 'Wood', color: '#8a6238' },
  stone: { label: 'Stone', color: '#9c9890' },
  tools: { label: 'Tools', color: '#6fc3df' },
  wool: { label: 'Wool', color: '#f0ebe0' },
  clothes: { label: 'Clothes', color: '#c45b8e' },
};

export function drawHud(
  tick: number, speed: Speed, seed: number, setSpeed: (s: Speed) => void,
  newMap: () => void, stock?: Stock, town = '', menu?: unknown, marketStock?: Stock,
) {
  const d = date(tick);
  const button = (label: string, onClick: () => void, on?: boolean, tip?: string) =>
    h('button', { onClick, 'aria-pressed': on, title: tip }, label);
  const qtyOf = (g: keyof typeof BADGE) => g === 'tools'
    ? (marketStock?.tools ?? 0) + (stock?.tools ?? 0)
    : g === 'clothes' ? (marketStock?.clothes ?? 0)
    : (stock?.[g as keyof Stock] ?? 0);
  render(h('div', { style: 'display:contents' },
    h('strong', { class: 'clock' }, `Y${d.year} ${d.season} ${d.day} · ${d.time}`),
    h('span', { class: 'group' },
      ...([0, 1, 3, 10] as Speed[]).map(s => button(s ? `${s}x` : '⏸', () => setSpeed(s), s === speed, s ? `Speed ${s}x` : 'Pause (Space)'))),
    button(Date.now() - armed < 4000 ? 'Confirm new map?' : 'New map',
      () => { if (Date.now() - armed < 4000) { armed = 0; newMap(); } else armed = Date.now(); }, undefined, 'Generate a new seeded map'),
    h('span', { class: 'seed-badge', title: `Map seed #${seed} · Game version ${VERSION_LABEL}` }, `#${seed} · ${VERSION_LABEL}`),
    stock && h('span', { class: 'group resources' },
      ...(['food', 'wood', 'stone', 'tools', 'wool', 'clothes'] as const).map(g =>
        h('span', { class: 'pill', title: g === 'tools' || g === 'clothes' ? `${BADGE[g].label} (market storage)` : BADGE[g].label },
          h('span', { class: 'dot', style: `background:${BADGE[g].color}` }),
          `${BADGE[g].label} ${qtyOf(g)}`))),
    menu as never,
    h('span', { class: 'status-strip', title: town }, town),
  ), document.getElementById('hud')!);
}
