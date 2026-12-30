import { h, render } from 'preact';
import { volume, setVolume, musicVolume, setMusicVolume } from '../assets/audio';
import { VERSION_LABEL } from '../shared/version';
import type { Difficulty, GameMode } from '../shared/types';

type StartOpts = {
  seed: number;
  hasSave: boolean;
  onNew: (seed: number, mode: GameMode, difficulty: Difficulty) => void;
  onContinue: () => void;
  onClose: () => void;
};

let visible = true;
let seedVal = 1;
let modeVal: GameMode = 'kingdom';
let diffVal: Difficulty = 'normal';

export const isMenuOpen = () => visible;
export const openStartMenu = (seed?: number) => { if (seed) seedVal = seed; visible = true; };
export const closeStartMenu = () => { visible = false; render(null, rootEl()); };

function rootEl() {
  let el = document.getElementById('start-menu');
  if (!el) {
    el = document.createElement('div');
    el.id = 'start-menu';
    document.body.appendChild(el);
  }
  return el;
}

export function drawStartMenu(opts: StartOpts) {
  const root = rootEl();
  if (!visible) { render(null, root); return; }
  if (!seedVal) seedVal = opts.seed;
  render(h('div', { class: 'menu-backdrop' },
    h('div', { class: 'menu-card' },
      h('h1', { class: 'menu-title' }, 'King Simulator ', h('span', { class: 'version-tag' }, VERSION_LABEL)),
      h('p', { class: 'menu-sub' }, 'You govern. The kingdom runs itself.'),
      h('div', { class: 'menu-row' },
        h('label', null, 'Map seed'),
        h('input', {
          type: 'number', min: 1, max: 999999, value: seedVal,
          onInput: (e: Event) => { seedVal = Math.max(1, Number((e.target as HTMLInputElement).value) || 1); drawStartMenu(opts); },
        }),
        h('button', { onClick: () => { seedVal = Math.floor(Math.random() * 999999) + 1; drawStartMenu(opts); } }, 'Random'),
      ),
      h('div', { class: 'menu-row' },
        h('label', null, 'Mode'),
        ...(['kingdom', 'spectator', 'sandbox'] as GameMode[]).map(m =>
          h('button', { 'aria-pressed': modeVal === m, onClick: () => { modeVal = m; drawStartMenu(opts); } },
            m[0].toUpperCase() + m.slice(1))),
      ),
      h('small', { class: 'menu-hint' },
        modeVal === 'kingdom' ? 'Standard rule: decrees, laws, diplomacy, and war.'
          : modeVal === 'spectator' ? 'AI monarch governs weekly while you watch the realm unfold.'
          : 'Sandbox: adds grant buttons in the Dashboard to experiment freely.'),
      h('div', { class: 'menu-row' },
        h('label', null, 'Difficulty'),
        ...(['easy', 'normal', 'hard'] as Difficulty[]).map(d =>
          h('button', { 'aria-pressed': diffVal === d, onClick: () => { diffVal = d; drawStartMenu(opts); } },
            d[0].toUpperCase() + d.slice(1))),
      ),
      h('div', { class: 'menu-row' },
        h('label', null, `SFX ${Math.round(volume * 100)}%`),
        h('input', {
          type: 'range', min: 0, max: 1, step: 0.05, value: volume,
          onInput: (e: Event) => { setVolume(Number((e.target as HTMLInputElement).value)); drawStartMenu(opts); },
        }),
      ),
      h('div', { class: 'menu-row' },
        h('label', null, `Music ${Math.round(musicVolume * 100)}%`),
        h('input', {
          type: 'range', min: 0, max: 1, step: 0.05, value: musicVolume,
          onInput: (e: Event) => { setMusicVolume(Number((e.target as HTMLInputElement).value)); drawStartMenu(opts); },
        }),
      ),
      h('div', { class: 'menu-actions' },
        h('button', { class: 'primary', onClick: () => { visible = false; opts.onNew(seedVal, modeVal, diffVal); render(null, root); } }, 'Start New Kingdom'),
        opts.hasSave && h('button', { onClick: () => { visible = false; opts.onContinue(); render(null, root); } }, 'Continue Saved Game'),
        h('button', { onClick: () => { visible = false; opts.onClose(); render(null, root); } }, 'Watch Current Map'),
      ),
    ),
  ), root);
}
