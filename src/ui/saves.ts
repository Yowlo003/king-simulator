import { h } from 'preact';
import { volume, setVolume, musicVolume, setMusicVolume } from '../assets/audio';
import { missing } from '../assets/loader';
import { VERSION_LABEL } from '../shared/version';
import { VERSION as SAVE_VERSION } from '../sim/save';
import type { Command } from '../shared/types';
export function download(data: string) {
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: 'kingdom-save.json' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function saveMenu(
  send: (c: Command) => void,
  load: (slot?: string) => void,
  onOpenMenu: () => void,
  metrics?: { tickMs: number; pathQueue: number; pathExpansions: number; entities: number },
) {
  const button = (label: string, onClick: () => void) => h('button', { onClick }, label);
  return h('details', { class: 'game-menu' },
    h('summary', null, 'Game menu'),
    h('div', { class: 'menu-drop' },
      button('Start menu', onOpenMenu),
      button('Save', () => send({ type: 'SAVE', slot: 'manual' })),
      button('Load my save', () => load('manual')),
      button('Continue (newest save)', () => load()),
      button('Export to file', () => send({ type: 'SAVE', slot: 'file' })),
      h('label', null, 'Import a file: ', h('input', {
        type: 'file', accept: '.json', style: 'width:100%',
        onChange: async (e: Event) => {
          const input = e.target as HTMLInputElement, file = input.files?.[0];
          if (file) send({ type: 'LOAD', data: await file.text() });
          input.value = '';
        },
      })),
      h('label', null, `SFX volume (${Math.round(volume * 100)}%) `, h('input', {
        type: 'range', min: 0, max: 1, step: 0.05, value: volume, style: 'width:100%',
        onInput: (e: Event) => setVolume(Number((e.target as HTMLInputElement).value)),
      })),
      h('label', null, `Music volume (${Math.round(musicVolume * 100)}%) `, h('input', {
        type: 'range', min: 0, max: 1, step: 0.05, value: musicVolume, style: 'width:100%',
        onInput: (e: Event) => setMusicVolume(Number((e.target as HTMLInputElement).value)),
      })),
      metrics && h('details', null,
        h('summary', null, 'Debug metrics'),
        h('div', { style: 'font-size:11px;opacity:.85' },
          `Tick: ${metrics.tickMs} ms · Entities: ${metrics.entities} · Path exp: ${metrics.pathExpansions} · Queue: ${metrics.pathQueue}`)),
      h('details', null,
        h('summary', null, `Using built-in art or sound (${missing.length})`),
        ...missing.map(m => h('div', { style: 'font-size:11px' }, m))),
      h('div', { class: 'menu-version' }, `King Simulator ${VERSION_LABEL} · Save v${SAVE_VERSION}`),
    ));
}
