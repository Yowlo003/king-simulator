import type { Application, Container } from 'pixi.js';

const typing = (e: KeyboardEvent) => {
  const tag = (e.target as HTMLElement | null)?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
};

/** Drag/touch or WASD to pan, wheel or pinch to zoom toward the pointer. */
export function addCamera(app: Application, world: Container) {
  const c = app.canvas;
  c.style.touchAction = 'none';
  const pointers = new Map<number, { x: number; y: number }>();
  let pinchDist = 0;

  const zoom = (z: number, px: number, py: number) => {
    const s = Math.min(3, Math.max(0.25, z)), k = s / world.scale.x;
    world.position.set(px - (px - world.x) * k, py - (py - world.y) * k);
    world.scale.set(s);
  };

  c.addEventListener('pointerdown', e => {
    c.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  c.addEventListener('pointermove', e => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 5) zoom(world.scale.x * (d / pinchDist), (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinchDist = d;
    } else if (e.buttons || e.pointerType === 'touch') {
      world.x += e.clientX - prev.x;
      world.y += e.clientY - prev.y;
    }
  });
  const end = (e: PointerEvent) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinchDist = 0; };
  c.addEventListener('pointerup', end);
  c.addEventListener('pointercancel', end);

  c.addEventListener('wheel', e => {
    e.preventDefault();
    zoom(world.scale.x * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY);
  }, { passive: false });

  const held = new Set<string>();
  addEventListener('keydown', e => { if (!typing(e)) held.add(e.key.toLowerCase()); });
  addEventListener('keyup', e => held.delete(e.key.toLowerCase()));
  addEventListener('blur', () => held.clear());
  app.ticker.add(t => {
    const d = t.deltaMS * 0.6;
    world.x += (Number(held.has('a')) - Number(held.has('d'))) * d;
    world.y += (Number(held.has('w')) - Number(held.has('s'))) * d;
  });
}
