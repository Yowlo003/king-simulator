import { SIZE, type Building, type Citizen, type Disaster, type Pos } from '../shared/types';

const COLORS = ['#7d9a4e', '#3d7389', '#3f6b3a', '#8d8a82', '#a98b4f'];

export function createMinimap(onJump: (p: Pos) => void) {
  let canvas = document.getElementById('minimap') as HTMLCanvasElement | null;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'minimap';
    canvas.width = SIZE;
    canvas.height = SIZE;
    canvas.style.touchAction = 'none';
    document.body.appendChild(canvas);
  }
  const ctx = canvas.getContext('2d')!;
  let base: ImageData | null = null;
  const jump = (e: PointerEvent) => {
    const r = canvas!.getBoundingClientRect();
    onJump({
      x: Math.max(0, Math.min(SIZE - 1, ((e.clientX - r.left) / r.width) * SIZE)),
      y: Math.max(0, Math.min(SIZE - 1, ((e.clientY - r.top) / r.height) * SIZE)),
    });
  };
  canvas.onpointerdown = e => { canvas!.setPointerCapture(e.pointerId); jump(e); };
  canvas.onpointermove = e => { if (e.buttons) jump(e); };

  const setMap = (map: Uint8Array) => {
    base = ctx.createImageData(SIZE, SIZE);
    for (let i = 0; i < map.length; i++) {
      const hex = COLORS[map[i]] ?? COLORS[0];
      base.data[i * 4] = parseInt(hex.slice(1, 3), 16);
      base.data[i * 4 + 1] = parseInt(hex.slice(3, 5), 16);
      base.data[i * 4 + 2] = parseInt(hex.slice(5, 7), 16);
      base.data[i * 4 + 3] = 255;
    }
  };
  const draw = (
    buildings: Building[],
    citizens: Citizen[],
    roads: number[],
    disaster: Disaster | null,
    view: { x: number; y: number; w: number; h: number },
  ) => {
    if (!base) return;
    ctx.putImageData(base, 0, 0);
    ctx.fillStyle = '#c4a878';
    for (const k of roads) ctx.fillRect(k % SIZE, Math.floor(k / SIZE), 1, 1);
    for (const b of buildings) {
      ctx.fillStyle = b.site ? '#e0762f' : b.type === 'house' ? '#d9bf8c' : '#b8923f';
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }
    ctx.fillStyle = '#ffffff';
    for (const c of citizens) if (c.alive) ctx.fillRect(c.x, c.y, 1, 1);
    if (disaster) {
      ctx.strokeStyle = disaster.kind === 'fire' ? '#ff5a2a' : disaster.kind === 'flood' ? '#3b8ed0' : '#8cc63f';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(disaster.x + 1, disaster.y + 1, 5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = '#f2ead3';
    ctx.lineWidth = 1;
    ctx.strokeRect(view.x, view.y, view.w, view.h);
  };
  return { setMap, draw };
}
