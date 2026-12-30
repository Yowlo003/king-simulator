import { createMapView } from './render/map';
import { createMinimap } from './render/minimap';
import { saveMenu, download } from './ui/saves';
import { readSave, writeSave } from './persist/storage';
import { soundscape, unlock, play } from './assets/audio';
import { drawPanel } from './ui/panel';
import { showToast } from './ui/toast';
import { drawStartMenu, openStartMenu, closeStartMenu, isMenuOpen } from './ui/menu';
import type { Building, Node } from './shared/types';
import { drawSky } from './ui/sky';
import { statusLine } from './ui/status';
import { drawHud } from './ui/hud';
import type { Command, FromSim, Speed } from './shared/types';

let selected: number | null = null;
let selectedAnimal: number | null = null;
let building: Building | null = null;
let buildingIndex = -1;
let node: Node | null = null;
let list: Building[] = [];
let nodesList: Node[] = [];
let hasSave = false;
readSave().then(d => { hasSave = !!d; }).catch(() => {});

const view = await createMapView((id, p, animalId) => {
  selected = id;
  selectedAnimal = id === null && animalId != null ? animalId : null;
  if (id === null && selectedAnimal === null) {
    buildingIndex = list.findIndex(b => p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h);
    building = buildingIndex >= 0 ? list[buildingIndex] : null;
    node = building ? null : nodesList.find(n => n.x === p.x && n.y === p.y) ?? null;
  } else {
    building = null; buildingIndex = -1; node = null;
  }
});
const minimap = createMinimap(p => view.focus(p));

const worker = new Worker(new URL('./worker/sim.worker.ts', import.meta.url), { type: 'module' });
const send = (c: Command) => worker.postMessage(c);
let seed = Number(new URLSearchParams(location.search).get('seed')) || 1;
let speed: Speed = 1, resume: Speed = 1;
const setSpeed = (s: Speed) => { if (s) resume = s; send({ type: 'SET_SPEED', speed: s }); };
const newMap = () => send({ type: 'NEW', seed: Math.floor(Math.random() * 1e6) + 1 });
const say = (text: string, warn = false) => showToast(text, warn ? 'warn' : 'info');
const load = async (slot?: string) => {
  try {
    const data = await readSave(slot);
    if (data) { send({ type: 'LOAD', data }); say('Loaded saved kingdom'); }
    else say('No save found', true);
  } catch { say('Could not read saves', true); }
};

let lastLogId = 0;
worker.onmessage = ({ data }: MessageEvent<FromSim>) => {
  if (data.type === 'ERROR') { say(data.text, true); return; }
  if (data.type === 'SAVE_DATA') {
    if (data.slot === 'file') { download(data.data); say('Exported save file'); }
    else writeSave(data.slot, data.data).then(() => {
      hasSave = true;
      if (data.slot === 'manual') say('Game saved');
    }, () => say('Save failed: storage may be full', true));
    return;
  }
  if (data.type === 'MAP') {
    seed = data.seed; selected = null; selectedAnimal = null; building = null; buildingIndex = -1; node = null;
    view.drawMap(data.map, data.buildings, data.roads ?? [], data.nodes ?? []);
    minimap.setMap(data.map);
    return;
  }
  speed = data.speed;
  view.drawCitizens(data.citizens);
  view.drawAnimals(data.animals ?? []);
  view.drawNodes(data.nodes);
  view.drawBuildings(data.buildings);
  view.drawRoads(data.roads);
  view.drawDisaster(data.court.disaster);
  minimap.draw(data.buildings, data.citizens, data.roads, data.court.disaster, view.getViewport());
  const town = statusLine(data);
  drawHud(
    data.tick, speed, seed, setSpeed, newMap, data.stock, town,
    saveMenu(send, load, () => openStartMenu(seed), data.court.metrics),
    data.marketStock,
  );
  list = data.buildings;
  nodesList = data.nodes;
  drawSky(data);
  const atWar = data.court.realm.kingdoms.some(k => k.state === 'war');
  soundscape(
    data.court.event ? [...data.alerts, { key: `event ${data.court.event.key}` }] : data.alerts,
    data.log, data.court.weather, data.speed > 0, atWar,
  );
  // Pop-up notices for important events.
  if (lastLogId && data.log[0]?.id > lastLogId) {
    const fresh = data.log.filter(n => n.id > lastLogId);
    const note = fresh.find(n => /Goal achieved|struck|Warning signs|now a |crowned|War with|Peace with|completed training/.test(n.text));
    if (note) showToast(note.text, /struck|Warning|War/.test(note.text) ? 'warn' : 'info');
  }
  lastLogId = data.log[0]?.id ?? lastLogId;

  drawPanel({
    who: data.citizens.find(z => z.id === selected),
    animal: (data.animals ?? []).find(a => a.id === selectedAnimal),
    building, buildingIndex, node, data, send,
    pick: id => { selected = id; selectedAnimal = null; building = null; buildingIndex = -1; node = null; const z = data.citizens[id]; if (z) view.focus(z); },
    go: view.focus, close: () => { selected = null; selectedAnimal = null; building = null; buildingIndex = -1; node = null; },
  });
  drawStartMenu({
    seed, hasSave,
    onNew: (newSeed, mode, difficulty) => {
      send({ type: 'NEW', seed: newSeed, mode, difficulty });
      setSpeed(1);
      say(`Started ${mode} kingdom (#${newSeed})`);
    },
    onContinue: () => { load(); setSpeed(1); },
    onClose: () => { setSpeed(resume); },
  });
};

const typing = (e: KeyboardEvent) => {
  const tag = (e.target as HTMLElement | null)?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
};
addEventListener('pointerdown', unlock);
addEventListener('keydown', unlock);
addEventListener('click', e => { if ((e.target as HTMLElement).closest('button')) play('sfx.ui.click'); });
addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (isMenuOpen()) { closeStartMenu(); return; }
    selected = null; selectedAnimal = null; building = null; buildingIndex = -1; node = null;
  }
  if (typing(e)) return;
  if (e.code === 'Space') { e.preventDefault(); setSpeed(speed ? 0 : resume); }
  const s = ({ '1': 1, '2': 3, '3': 10 } as Record<string, Speed>)[e.key];
  if (s) setSpeed(s);
});

// ?seed=X skips start menu when explicitly provided; ?pop=100 starts a crowded town for speed testing.
const params = new URLSearchParams(location.search);
if (params.has('seed') || params.has('pop')) closeStartMenu();
send({ type: 'NEW', seed, population: Number(params.get('pop')) || undefined });
