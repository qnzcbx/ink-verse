import { clamp, lerp, smooth } from '../../math';
import type { Point } from './brush';

export type Frame = { x: number; y: number; s: number };
export const screen = (f: Frame, x: number, y: number): Point => [f.x + x * f.s, f.y + y * f.s];
export const local = (f: Frame, x: number, y: number): Point => [(x - f.x) / f.s, (y - f.y) / f.s];

export function framing(W: number, H: number) {
  const aspect = W / H;
  const portrait = smooth(clamp((1.36 - aspect) / 0.82, 0, 1));
  // The near branch leaves the frame first. The bank pans independently
  // toward the bend in the stream. Both planes retain their native aspect.
  const s = Math.max(W / 2180, Math.min(H / 941, W / lerp(1300, 710, portrait)));
  const crop = Math.max(0, 1672 - W / s);
  const land = { s, x: -s * crop * lerp(0.12, 0.65, portrait), y: H - 941 * s };
  const scale = lerp(H / 941, Math.min(H / 1000, W / 592), portrait);
  const tree = { s: scale, x: -scale * lerp(Math.min(65, crop * 0.15), 143, portrait), y: 0 };
  return { tree, land, W, H, portrait };
}
export type Layout = ReturnType<typeof framing>;
