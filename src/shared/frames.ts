export type FrameRect = { x: number; y: number; w: number; h: number };

/**
 * Slices a custom citizen image into animation frames when provided as a horizontal sprite sheet:
 * - 3 frames (e.g. 30×14 or 48×16): [idle, walk1, walk2]
 * - 2 frames (e.g. 20×14 or 32×16): [idle, walk]
 * - 1 frame  (e.g. 10×14 or 16×16): [idle] (renderer adds a subtle walk hop)
 */
export function citizenFrameRects(w: number, h: number): FrameRect[] {
  if (w <= 0 || h <= 0) return [];
  if (w >= h * 2.1) {
    const fw = Math.floor(w / 3);
    return [
      { x: 0, y: 0, w: fw, h },
      { x: fw, y: 0, w: fw, h },
      { x: fw * 2, y: 0, w: fw, h },
    ];
  }
  if (w >= h * 1.4) {
    const fw = Math.floor(w / 2);
    return [
      { x: 0, y: 0, w: fw, h },
      { x: fw, y: 0, w: fw, h },
    ];
  }
  return [{ x: 0, y: 0, w, h }];
}
