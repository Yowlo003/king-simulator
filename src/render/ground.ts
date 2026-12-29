import { Sprite, Texture } from 'pixi.js';
import { SIZE, TERRAIN, TILE, type Pos } from '../shared/types';

const tileHash = (x: number, y: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) % 100;
};

/** Paints the whole ground into one sprite, with ragged edges and woodland trees. */
export function paintGround(
  map: Uint8Array,
  textures: (Texture | null)[],
  drawn: Record<string, Texture>,
  lumberNodes: Pos[] = [],
  treeTex?: Texture | null,
) {
  // Paint the ground once into a single picture, so it stays fast.
  const ground = document.createElement('canvas');
  ground.width = ground.height = SIZE * 16;
  const paint = ground.getContext('2d')!;
  map.forEach((kind, i) => {
    const tile = textures[kind] ?? drawn[`terrain.${TERRAIN[kind]}`];
    paint.drawImage(tile.source.resource as CanvasImageSource, (i % SIZE) * 16, Math.floor(i / SIZE) * 16, 16, 16);
  });
  // Ragged edges: the "higher" ground spills a few pixels onto its neighbour.
  const RANK = [2, 0, 4, 5, 3]; // grass, water, forest, stone, fertile
  map.forEach((kind, i) => {
    const x = i % SIZE, y = Math.floor(i / SIZE);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const other = map[(y + dy) * SIZE + x + dx];
      if (x + dx < 0 || x + dx >= SIZE || other === undefined || RANK[other] <= RANK[kind]) continue;
      const tile = (textures[other] ?? drawn[`terrain.${TERRAIN[other]}`]).source.resource as CanvasImageSource;
      for (let k = 0; k < 16; k += 2) {
        const depth = 2 + ((i * 7 + k * 5 + dx * 3 + dy) & 3);
        const px = dx ? (dx > 0 ? 16 - depth : 0) : k, py = dy ? (dy > 0 ? 16 - depth : 0) : k;
        const w = dx ? depth : 2, h = dy ? depth : 2;
        paint.drawImage(tile, px, py, w, h, x * 16 + px, y * 16 + py, w, h);
      }
    }
  });
  // Bake decorative trees onto forest tiles and rock formations onto stone tiles.
  const treeImg = (treeTex ?? drawn['vegetation.tree']).source.resource as CanvasImageSource;
  const rockImg = drawn['site.boulder'].source.resource as CanvasImageSource;
  const reserved = new Set(lumberNodes.map(n => n.y * SIZE + n.x));
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x;
      if (reserved.has(i)) continue;
      const r = tileHash(x, y);
      if (map[i] === 2) {
        if (r >= 52) continue; // ~52% forest tree cover
        const ox = (r % 5) - 2;
        const oy = ((r * 3) % 5) - 2;
        const w = 18 + (r % 4);
        const h = 24 + (r % 5);
        paint.drawImage(treeImg, x * 16 + 8 - w / 2 + ox, y * 16 + 15 - h + oy, w, h);
      } else if (map[i] === 3) {
        if (r >= 50) continue; // ~50% stone outcrop cover
        const ox = (r % 5) - 2;
        const oy = ((r * 3) % 5) - 2;
        const s = 15 + (r % 6);
        paint.drawImage(rockImg, x * 16 + 8 - s / 2 + ox, y * 16 + 14 - s + oy, s, s);
      } else if (map[i] === 1 && r < 22) {
        // Subtle sunlit wave glints across lakes and ponds
        paint.fillStyle = r < 8 ? '#6da9bd88' : '#53899e88';
        paint.fillRect(x * 16 + 2 + (r % 7), y * 16 + 4 + ((r * 3) % 8), 5 + (r % 3), 1);
        paint.fillRect(x * 16 + 4 + (r % 6), y * 16 + 9 + ((r * 5) % 5), 3, 1);
      }
    }
  }
  const texture = Texture.from(ground);
  texture.source.scaleMode = 'nearest';
  return new Sprite({ texture, width: SIZE * TILE, height: SIZE * TILE });
}
