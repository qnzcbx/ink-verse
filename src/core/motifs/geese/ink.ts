import { noise } from '../../brushes/geometry.js';
import { fill, type Ctx, type Point, type Random } from '../peach/brush';

export function palette(dark: boolean) {
  return dark
    ? { ink: '#e1dbce', wash: '#a4b2b4', ochre: '#d4a576', paper: '#171c1d', dark }
    : { ink: '#302923', wash: '#655950', ochre: '#b37742', paper: '#f8f6f0', dark };
}
export type Paint = ReturnType<typeof palette>;

// 沿笔路分束提按。宽笔的断处仍拖出几根细丝，窄笔只留下断续的中锋。
export function stroke(
  c: Ctx, r: Random, points: Point[], width: (t: number) => number,
  color: string, alpha: number, dry = 0.28,
) {
  const seed = Math.floor(10000 * r());
  const n = points.length - 1;
  const samples = points.map(([x, y], i) => {
    const [a, b] = points[Math.max(0, i - 1)], [u, v] = points[Math.min(n, i + 1)];
    const w = width(i / n) / (Math.hypot(u - a, v - b) || 1);
    return { x, y, dx: (b - v) * w, dy: (u - a) * w, wet: noise(i * 0.19, 0, seed) };
  });
  function strip(start: number, end: number, off: number, size: number, strength: number) {
    c.beginPath();
    for (const side of [-1, 1]) {
      for (let j = start; j <= end; j++) {
        const i = side < 0 ? j : start + end - j;
        const { x, y, dx, dy, wet } = samples[i];
        const d = off + size * side * (0.17 + wet * 0.49 + r() * 0.22);
        c.lineTo(x + dx * d, y + dy * d);
      }
    }
    fill(c, color, alpha * strength);
  }
  strip(0, n, 0, 0.73, 0.4 * (1 - dry));
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i < n;) {
      const j = Math.min(n, i + 2 + Math.floor(10 * r()));
      if (samples[i].wet + r() * 0.4 > dry)
        strip(i, j, (k - 1.5) * 0.235, 0.08 + 0.34 * r(), 0.44 + r() * 0.5);
      i = j;
    }
  }
}
