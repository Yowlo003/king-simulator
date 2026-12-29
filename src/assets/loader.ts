import type { AssetDef } from './registry';
type Load<T> = (path: string) => Promise<T>;
const cache = new Map<string, Promise<unknown>>();
export const missing: string[] = [];
/** Resolves to null when the file is missing. Each path is tried and reported once. */
export function loadAsset<T>(def: AssetDef, load: Load<T>): Promise<T | null> {
  if (!cache.has(def.path))
    cache.set(def.path, load(def.path).catch(() => {
      missing.push(`${def.id}: ${def.path}`);
      console.warn(`Missing asset ${def.id} (${def.path}), using placeholder`);
      return null;
    }));
  return cache.get(def.path) as Promise<T | null>;
}
