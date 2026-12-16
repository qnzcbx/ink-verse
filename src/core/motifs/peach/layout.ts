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
  // Frame the first fork in tall windows. Wider tablets also admit the
  // trailing spray, keeping the lower spur clear of the centre.
  const upright = smooth(clamp((1.14 - aspect) / 0.41, 0, 1));
  const narrow = smooth(clamp((0.74 - aspect) / 0.18, 0, 1));
  const compact = smooth(clamp((aspect - 0.47) / 0.09, 0, 1));
  const scale = lerp(H / 941, lerp(W / 916, W / lerp(357, 382, compact), narrow), upright);
  const tree = {
    s: scale,
    x: -scale * lerp(Math.min(65, crop * 0.15), lerp(158, 151, narrow), upright),
    y: -scale * upright * lerp(91, 128, compact) * narrow,
  };
  return { tree, land, W, H, portrait };
}
export type Layout = ReturnType<typeof framing>;
