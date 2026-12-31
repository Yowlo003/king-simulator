export interface AssetDef { id: string; path: string; fallback: number; status: 'placeholder' | 'completed' }
const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
const terrain = (name: string, fallback: number): AssetDef =>
  ({ id: `terrain.${name}`, path: `${base}assets/terrain/terrain_${name}.png`, fallback, status: 'placeholder' });
const shape = (id: string): AssetDef => ({
  id, path: `${base}assets/${id.split('.')[0]}/${id.replace(/\./g, '_')}.png`, fallback: 0x888888, status: 'placeholder',
});
const sound = (id: string): AssetDef => ({ ...shape(id), path: `${base}assets/audio/${id.replace(/\./g, '_')}.ogg` });
export const registry: AssetDef[] = [
  ...['sfx.ui.click', 'sfx.ui.alert', 'sfx.building.complete', 'sfx.ui.decree', 'sfx.crime', 'sfx.battle', 'ambience.birds', 'music.peace'].map(sound),
  ...['farmer', 'fisherman', 'lumberjack', 'miner', 'quarrier', 'builder', 'guard', 'teacher', 'merchant', 'crafter', 'forester', 'mason', 'hunter', 'shepherd', 'tailor', 'laborer', 'forager', 'soldier', 'none'].map(j => shape(`citizen.${j}`)),
  ...['house', 'warehouse', 'school', 'guardpost', 'market', 'workshop', 'well', 'granary', 'jail', 'barracks', 'training_ground', 'forester_lodge', 'hunting_lodge', 'pasture', 'sheep_farm', 'tailor_workshop', 'mason', 'farm', 'mine'].map(b => shape(`building.${b}`)),
  ...['deer', 'rabbit', 'boar', 'wolf', 'sheep', 'cow'].map(a => shape(`animal.${a}`)),
  ...['construction.foundation', 'construction.frame',
    'vegetation.tree', 'vegetation.sapling', 'vegetation.stump', 'site.farmer', 'site.fisherman', 'site.miner'].map(shape),
  terrain('grass', 0x7d9a4e), terrain('water', 0x3d7389), terrain('forest', 0x3f6b3a),
  terrain('stone', 0x8d8a82), terrain('fertile', 0xa98b4f),
];
