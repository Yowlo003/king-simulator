import { Texture } from 'pixi.js';
/** Built-in pixel art, used for any asset that has no file. */
function make(w: number, h: number, paint: (r: (c: string, x: number, y: number, w: number, h: number) => void) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  paint((c, x, y, rw, rh) => { ctx.fillStyle = c; ctx.fillRect(x, y, rw, rh); });
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  return texture;
}
const SHIRT: Record<string, string> = {
  farmer: '#d8b23c', fisherman: '#3f9fc4', lumberjack: '#2f8f4e', miner: '#8c8c99', quarrier: '#6d6a75', builder: '#e0762f',
  guard: '#b8382b', teacher: '#8a5cc0', merchant: '#d49a2a', crafter: '#a86b3a', forester: '#1e6b3a', mason: '#a5a8b0', hunter: '#7a4b2a', shepherd: '#c9a66b', tailor: '#9b3b6e', laborer: '#8b8459', forager: '#6ea35a', soldier: '#34495e', none: '#d9cdb0',
};
const person = (shirt: string, step: number) => make(10, 14, r => {
  r('#1d1712', 2, 0, 6, 7); r('#e8b88a', 3, 2, 4, 4); r('#1d1712', 4, 3, 1, 1); r('#1d1712', 6, 3, 1, 1);
  r('#1d1712', 1, 6, 8, 5); r(shirt, 2, 7, 6, 4);
  r('#3a2c22', step === 1 ? 2 : 3, 11, 2, step === 2 ? 2 : 3); r('#3a2c22', step === 1 ? 6 : 5, 11, 2, step === 1 ? 2 : 3);
});
/** Three frames per job: standing, then two walking steps. */
export const people = Object.fromEntries(Object.entries(SHIRT).map(([job, c]) => [job, [0, 1, 2].map(n => person(c, n))]));

const house = (wall: string, roof: string, size = 48, extra?: (r: (c: string, x: number, y: number, w: number, h: number) => void) => void) => make(size, size, r => {
  const m = size / 2;
  r('#2a1d14', 3, 18, size - 6, size - 19); r(wall, 5, 20, size - 10, size - 23);
  for (let y = 0; y < 18; y += 3) { const half = 6 + y; r('#2a1d14', m - half - 1, y, half * 2 + 2, 4); r(roof, m - half, y + 1, half * 2, 2); }
  r('#4a2f1c', m - 5, size - 17, 10, 14); r('#f0d98a', 9, size - 22, 7, 7); r('#f0d98a', size - 16, size - 22, 7, 7);
  extra?.(r);
});
const speckle = (base: string, dots: string[]) => make(16, 16, r => {
  r(base, 0, 0, 16, 16);
  for (let i = 0; i < 8; i++) r(dots[i % dots.length], (i * 5 + 3) % 15, (i * 9 + 1) % 15, 1, 1);
});
export function builtIn(): Record<string, Texture> {
  return {
    'terrain.grass': speckle('#7d9a4e', ['#8bab57', '#6f8b45']), 'terrain.water': speckle('#3d7389', ['#5a93a8', '#356579']),
    'terrain.forest': speckle('#4a7040', ['#3a5c33', '#5b8049']), 'terrain.stone': speckle('#8d8a82', ['#a5a29a', '#6f6c66']),
    'terrain.fertile': speckle('#a98b4f', ['#93773f', '#bd9d5c']),
    'building.house': house('#d9bf8c', '#b5543c'),
    'building.warehouse': house('#9a7450', '#5e4632', 64, r => {
      for (const x of [7, 46]) { r('#2a1d14', x, 50, 12, 12); r('#c4a06a', x + 1, 51, 10, 10); r('#8a6238', x + 1, 55, 10, 2); }
    }),
    'building.school': house('#cfc6e0', '#6b5599'),
    'building.guardpost': house('#b9b6ad', '#8c2f22', 48, r => { r('#2a1d14', 40, 0, 2, 20); r('#e3c04a', 30, 1, 10, 7); }),
    'building.market': make(48, 48, r => {
      r('#7a684a', 2, 8, 44, 38); r('#a98b5a', 4, 10, 40, 34);
      // Striped market awnings
      for (let x = 4; x < 44; x += 8) { r(x % 16 === 4 ? '#c04030' : '#f2ead3', x, 8, 8, 12); r(x % 16 === 4 ? '#2f8f4e' : '#f2ead3', x, 26, 8, 10); }
      r('#4a2f1c', 18, 22, 12, 2); r('#d8b23c', 8, 20, 6, 4); r('#d8b23c', 34, 36, 6, 4);
    }),
    'building.workshop': house('#8f7a66', '#4a3d33', 48, r => {
      r('#55524c', 34, 2, 6, 14); r('#a5a29a', 34, 0, 6, 3); // chimney
      r('#d8b23c', 6, 34, 8, 4); // anvil/bench
    }),
    'building.well': make(32, 32, r => {
      r('#6f6c66', 4, 12, 24, 16); r('#8d8a82', 6, 10, 20, 12);
      r('#3d7389', 9, 13, 14, 7); r('#5a93a8', 11, 14, 6, 2);
      r('#5a3d22', 6, 3, 2, 14); r('#5a3d22', 24, 3, 2, 14); r('#8a6238', 4, 1, 24, 4);
    }),
    'building.granary': house('#d9c298', '#c89b3c', 48, r => {
      r('#6f5020', 8, 22, 32, 2); r('#6f5020', 8, 28, 32, 2);
    }),
    'building.jail': house('#7a7d80', '#3a3e42', 48, r => {
      for (let x = 10; x <= 38; x += 4) r('#1d1712', x, 24, 1, 10);
    }),
    'building.barracks': house('#8a8275', '#2c3e50', 48, r => {
      r('#c0392b', 6, 4, 8, 12); r('#e3c04a', 8, 7, 4, 4); // banner
    }),
    'building.training_ground': make(48, 48, r => {
      // Sandy training yard
      r('#8a6f47', 2, 2, 44, 44);
      r('#a88c5d', 4, 4, 40, 40);
      r('#9c8052', 8, 12, 32, 24);
      // Wooden fence border with front entrance gap
      r('#4a2f1c', 2, 2, 44, 3);
      r('#4a2f1c', 2, 2, 3, 44);
      r('#4a2f1c', 43, 2, 3, 44);
      r('#4a2f1c', 2, 43, 15, 3);
      r('#4a2f1c', 31, 43, 15, 3);
      // Archery targets (top-left)
      for (const tx of [10, 20]) {
        r('#5a3d22', tx + 2, 14, 2, 5);
        r('#f2ead3', tx, 8, 6, 6);
        r('#c0392b', tx + 1, 9, 4, 4);
        r('#e3c04a', tx + 2, 10, 2, 2);
      }
      // Sparring dummy (right side)
      r('#5a3d22', 34, 18, 2, 14);
      r('#5a3d22', 30, 21, 10, 2);
      r('#c4a06a', 32, 13, 6, 6);
      // Weapon rack (bottom-left)
      r('#4a2f1c', 8, 30, 14, 2);
      r('#b9b9c4', 10, 24, 1, 10); r('#b9b9c4', 14, 24, 1, 10); r('#b9b9c4', 18, 24, 1, 10);
      // Corner banner
      r('#2a1d14', 41, 0, 2, 14); r('#c0392b', 33, 1, 8, 5);
    }),
    'building.farm': make(48, 48, r => {
      r('#6b532e', 2, 2, 44, 44);
      for (let y = 5; y < 44; y += 6) r('#e3c04a', 5, y, 38, 3);
    }),
    'building.mine': make(48, 48, r => {
      r('#6f6c66', 2, 2, 44, 44); r('#55524c', 10, 10, 28, 32); r('#1d1712', 16, 22, 16, 20);
      r('#8a6238', 14, 18, 20, 4);
    }),
    'building.forester_lodge': house('#b58b5b', '#2b5e36', 48, r => {
      // Pine sapling rack outside the cabin
      r('#5a3d22', 6, 36, 2, 8); r('#246635', 4, 30, 6, 7); r('#398249', 5, 29, 4, 3);
      r('#5a3d22', 39, 36, 2, 8); r('#246635', 37, 30, 6, 7); r('#398249', 38, 29, 4, 3);
    }),
    'building.hunting_lodge': house('#9c7048', '#6b3b24', 48, r => {
      // Antler trophy over the doorway & drying rack on the side
      r('#e8dcc0', 20, 14, 2, 3); r('#e8dcc0', 26, 14, 2, 3); r('#e8dcc0', 22, 16, 4, 2);
      r('#4a2f1c', 6, 34, 2, 10); r('#4a2f1c', 12, 34, 2, 10); r('#4a2f1c', 6, 35, 8, 2);
      r('#b86a4a', 8, 37, 4, 5);
    }),
    'building.pasture': make(48, 48, r => {
      // Lush fenced meadow pen with open front gate
      r('#6e9643', 2, 2, 44, 44);
      r('#7ea84e', 5, 5, 38, 38);
      // Wooden fence rails
      r('#5a3d22', 2, 2, 44, 3);
      r('#5a3d22', 2, 2, 3, 44);
      r('#5a3d22', 43, 2, 3, 44);
      r('#5a3d22', 2, 43, 15, 3);
      r('#5a3d22', 31, 43, 15, 3);
      for (const px of [2, 14, 31, 43]) { r('#3d2918', px, 1, 3, 5); r('#3d2918', px, 42, 3, 5); }
      // Water trough (top-left)
      r('#4a2f1c', 8, 10, 14, 6); r('#4f9ab8', 10, 11, 10, 4);
      // Golden hay bale (right)
      r('#c99f32', 30, 10, 10, 9); r('#e3c04a', 31, 10, 8, 4); r('#8a6238', 30, 14, 10, 1);
      // Small shed lean-to (bottom-left)
      r('#8a6238', 7, 29, 12, 10); r('#a97b48', 8, 27, 10, 4);
    }),
    'building.sheep_farm': make(48, 48, r => {
      // Lush fenced sheep meadow with small wool barn
      r('#709848', 2, 2, 44, 44);
      r('#82ab55', 5, 5, 38, 38);
      // Fence border
      r('#5a3d22', 2, 2, 44, 3); r('#5a3d22', 2, 2, 3, 44);
      r('#5a3d22', 43, 2, 3, 44); r('#5a3d22', 2, 43, 15, 3); r('#5a3d22', 31, 43, 15, 3);
      // Timber wool barn (top-left)
      r('#2a1d14', 6, 8, 18, 14); r('#b89b72', 7, 12, 16, 9); r('#8c4f38', 5, 7, 20, 6);
      r('#4a2f1c', 12, 15, 5, 6);
      // Stacked wool bales (right)
      r('#e8e2d5', 30, 11, 8, 6); r('#f5f1e8', 31, 9, 6, 5);
      r('#e8e2d5', 28, 20, 8, 6); r('#f5f1e8', 29, 18, 6, 5);
      // Tiny resting sheep inside pen
      r('#f5f1e8', 11, 30, 6, 4); r('#3d3833', 16, 31, 2, 2);
      r('#f5f1e8', 25, 32, 6, 4); r('#3d3833', 30, 33, 2, 2);
    }),
    'building.tailor_workshop': house('#d9c8c0', '#7e3358', 48, r => {
      // Striped cloth bolt awning & dye display
      for (let x = 6; x < 42; x += 6) r(x % 12 === 0 ? '#9b3b6e' : '#f2ead3', x, 19, 6, 4);
      // Hanging bolts of cloth outside
      r('#4a2f1c', 6, 33, 10, 2);
      r('#9b3b6e', 7, 35, 3, 7); r('#3f9fc4', 11, 35, 3, 7);
      r('#e3c04a', 34, 34, 6, 8);
    }),
    'animal.wolf': make(16, 16, r => {
      r('#1d2b1855', 2, 13, 12, 2);
      // Legs
      r('#3d4045', 4, 11, 2, 3); r('#3d4045', 10, 11, 2, 3);
      // Bushy tail & lean grey body
      r('#4e5259', 1, 8, 3, 2); r('#5c6169', 3, 7, 9, 4); r('#767c85', 4, 6, 7, 3);
      // Head, pointed ears, snout & amber eye
      r('#5c6169', 10, 4, 4, 4); r('#767c85', 11, 5, 4, 2);
      r('#3d4045', 10, 2, 1, 2); r('#3d4045', 12, 2, 1, 2);
      r('#f2b632', 13, 5, 1, 1);
    }),
    'animal.sheep': make(12, 12, r => {
      r('#1d2b1855', 2, 9, 8, 2);
      // Dark legs
      r('#3d3833', 3, 8, 2, 2); r('#3d3833', 7, 8, 2, 2);
      // Fluffy cream fleece
      r('#e8e2d5', 2, 3, 7, 6); r('#f5f1e8', 3, 2, 5, 4);
      // Dark head & eye
      r('#3d3833', 8, 4, 3, 3); r('#1d1712', 10, 5, 1, 1);
    }),
    'animal.cow': make(16, 16, r => {
      r('#1d2b1855', 2, 13, 12, 2);
      // Legs & udder
      r('#4a3525', 3, 11, 2, 3); r('#4a3525', 10, 11, 2, 3); r('#e8b8b8', 7, 11, 2, 1);
      // Spotted white & brown body
      r('#f2ede1', 2, 6, 10, 5); r('#6e4828', 4, 6, 4, 3); r('#6e4828', 8, 8, 3, 3);
      // Head, muzzle & horns
      r('#f2ede1', 11, 4, 4, 4); r('#d9a8a8', 14, 6, 2, 2); r('#1d1712', 13, 5, 1, 1);
      r('#d4c5a3', 11, 2, 1, 2); r('#d4c5a3', 13, 2, 1, 2);
    }),
    'animal.deer': make(16, 16, r => {
      // Shadow
      r('#1d2b1855', 3, 13, 10, 2);
      // Legs
      r('#5e3d24', 4, 10, 2, 4); r('#5e3d24', 10, 10, 2, 4);
      // Body & tail
      r('#9e6d3d', 3, 6, 9, 5); r('#b8844e', 4, 6, 7, 3); r('#f2ead3', 2, 7, 2, 2);
      // Neck, head & antlers
      r('#9e6d3d', 10, 4, 3, 4); r('#b8844e', 11, 3, 4, 3); r('#1d1712', 14, 4, 1, 1);
      r('#e6d5b8', 11, 1, 1, 2); r('#e6d5b8', 13, 1, 1, 2); r('#e6d5b8', 10, 0, 2, 1); r('#e6d5b8', 13, 0, 2, 1);
    }),
    'animal.rabbit': make(12, 12, r => {
      r('#1d2b1855', 2, 9, 8, 2);
      // Body & fluffy tail
      r('#c9c0b0', 3, 5, 6, 4); r('#dfd7c7', 4, 5, 4, 2); r('#f5f1e8', 2, 6, 2, 2);
      // Head, eye & long ears
      r('#d4cab8', 7, 4, 3, 3); r('#1d1712', 9, 5, 1, 1);
      r('#c9c0b0', 7, 1, 1, 3); r('#d4cab8', 9, 1, 1, 3);
    }),
    'animal.boar': make(16, 16, r => {
      r('#1d2b1855', 2, 13, 12, 2);
      // Legs
      r('#2e2520', 4, 11, 2, 3); r('#2e2520', 10, 11, 2, 3);
      // Stocky dark bristly body
      r('#3f322b', 2, 6, 11, 6); r('#5a483e', 3, 5, 9, 4); r('#2e2520', 5, 4, 5, 2);
      // Snout, eye & tusks
      r('#8c6b5e', 13, 8, 2, 3); r('#1d1712', 11, 7, 1, 1); r('#f2ead3', 13, 10, 1, 2);
    }),
    'building.mason': house('#9d9b94', '#5c6470', 48, r => {
      // Stacked cut stone blocks beside the doorway
      r('#5a5853', 5, 34, 11, 10); r('#b8b5ad', 6, 35, 9, 4); r('#d0cdc5', 6, 35, 9, 1);
      r('#5a5853', 33, 35, 10, 9); r('#a5a29a', 34, 36, 8, 4);
    }),
    'construction.foundation': make(48, 48, r => { r('#7a684a', 0, 0, 48, 48); for (let i = 4; i < 48; i += 12) r('#a5a29a', i, 40, 8, 6); }),
    'construction.frame': make(48, 48, r => { for (const x of [4, 22, 40]) r('#8a6238', x, 10, 4, 36); for (const y of [10, 26, 42]) r('#a97b48', 4, y, 40, 4); }),
    'vegetation.tree': make(24, 32, r => {
      // Soft ground shadow
      r('#172c1a', 5, 27, 14, 4);
      // Trunk
      r('#422a16', 9, 20, 6, 10);
      r('#6e4828', 10, 20, 3, 9);
      // Lower canopy tier
      r('#16381f', 2, 15, 20, 7);
      r('#214f2d', 3, 14, 18, 6);
      r('#2d683b', 4, 14, 11, 3);
      // Middle canopy tier
      r('#16381f', 4, 9, 16, 7);
      r('#245831', 5, 8, 14, 6);
      r('#367d47', 6, 8, 8, 3);
      // Top canopy crown
      r('#1c4627', 7, 3, 10, 7);
      r('#2f6e3e', 8, 2, 8, 6);
      r('#479458', 9, 2, 4, 3);
    }),
    'vegetation.stump': make(16, 16, r => {
      r('#3d2918', 3, 10, 10, 4);
      r('#5a3d22', 4, 8, 8, 5);
      r('#c4a06a', 4, 7, 8, 2);
      r('#8a6238', 6, 8, 4, 1);
    }),
    'vegetation.sapling': make(16, 16, r => {
      // Soft ground shadow
      r('#172c1a66', 5, 12, 6, 2);
      // Young slender stem
      r('#5a3d22', 7, 8, 2, 5);
      // Small bright green sapling crown
      r('#245831', 4, 5, 8, 4);
      r('#3c8a4c', 5, 3, 6, 4);
      r('#59b069', 6, 2, 4, 2);
    }),
    'site.miner': make(24, 24, r => {
      // Ground shadow
      r('#45433e', 3, 18, 18, 4);
      // Main craggy rock body
      r('#3a3833', 2, 11, 20, 9);
      r('#58554f', 3, 9, 18, 10);
      r('#75726b', 5, 5, 14, 10);
      r('#949088', 6, 4, 9, 6);
      // Secondary boulder on the right
      r('#3a3833', 14, 13, 8, 7);
      r('#66635d', 15, 12, 6, 6);
      r('#8a867e', 16, 12, 3, 3);
      // Top highlight
      r('#b8b4ab', 7, 5, 5, 2);
      r('#d2cfc7', 8, 5, 2, 1);
    }),
    'site.boulder': make(24, 24, r => {
      // Ground shadow for stone biome rock formations
      r('#52504a', 3, 19, 18, 3);
      r('#46443f', 2, 12, 20, 8);
      r('#66635d', 3, 9, 18, 10);
      r('#7d7a73', 6, 4, 12, 10);
      r('#9c9890', 7, 3, 7, 5);
      r('#b5b1a8', 8, 4, 3, 2);
    }),
    'site.farmer': make(16, 16, r => { for (const y of [3, 8, 13]) for (let x = 2; x < 14; x += 3) r('#e3c04a', x, y - 2, 1, 3); }),
    'site.fisherman': make(24, 24, r => {
      // Rounded water ripple ring (softened corners, no harsh box)
      r('#dff3fa', 8, 5, 8, 1); r('#dff3fa', 8, 18, 8, 1);
      r('#dff3fa', 6, 6, 2, 1); r('#dff3fa', 16, 6, 2, 1);
      r('#dff3fa', 6, 17, 2, 1); r('#dff3fa', 16, 17, 2, 1);
      r('#dff3fa', 5, 8, 1, 8); r('#dff3fa', 18, 8, 1, 8);
      r('#b5e3f2', 9, 8, 6, 1); r('#b5e3f2', 9, 15, 6, 1);
      r('#b5e3f2', 8, 9, 1, 6); r('#b5e3f2', 15, 9, 1, 6);
      // Swimming fish silhouette + bobber
      r('#22495a', 11, 11, 4, 2); r('#22495a', 15, 10, 1, 4);
      r('#e0523d', 9, 10, 2, 2); r('#ffffff', 9, 12, 2, 1);
    }),
  };
}
