import { randomFor } from '../../brushes/geometry.js';
import { dot, drag, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
import { stamp, type Paint } from './ink';

// 以中脉为轴，叶基两翼较宽。左右叶缘各自落笔，深缺刻之间夹一两处浅齿。
function blade(c: Ctx, p: Paint, r: Random, fold: number) {
  const bend = (r() - 0.5) * 25;
  const rib = (y: number) => bend * Math.sin((y - 10) * 0.034);
  const tips: Point[] = [];
  function rim(sign: number): Point[] {
    const side: Point[] = [];
    const add = (w: number, y: number) => {
      side.push([rib(y) + sign * w * (sign > 0 ? fold : 1), y]);
    };
    add(0, 13);
    for (const [h, width, len] of [[22, 24, 14], [44, 32, 22], [68, 24, 18], [85, 14, 13]]) {
      const y = h + 5 * (r() - 0.5), w = width * (0.81 + r() * 0.37);
      add(0.59 * w, y - 0.4 * len);
      add(w * 0.83, y - len * 0.53);
      add(w * 0.81, y - len * 0.33);
      add(w, y - len * 0.15);
      add(w * 1.05, y + 1);
      tips.push(side.at(-1)!);
      add(w * 0.93, y + len * 0.18);
      add(w * 0.97, y + len * 0.32);
      add(w * 0.78, y + len * 0.48);
      add(w * 0.48, y + len * 0.51);
      add(w * (0.28 + 0.28 * r()), y + len * 0.43 + r() * 3);
    }
    add(8, 95);
    add(0, 105);
    return side;
  }
  const outline = [...rim(-1), ...rim(1).reverse()];
  const edge: Point[] = [];
  for (let i = 0; i < outline.length; i++) {
    const [x, y] = outline[i], [u, v] = outline[(i + 1) % outline.length];
    const [a, b] = outline[(i + 2) % outline.length];
    for (let k = 0; k < 5; k++) {
      const t = k / 5;
      edge.push([u + ((x - u) * (1 - t) ** 2 + (a - u) * t * t) / 2 + r() - 0.5,
        v + ((y - v) * (1 - t) ** 2 + (b - v) * t * t) / 2 + r() - 0.5]);
    }
  }
  path(c, edge);
  const g = c.createLinearGradient(0, 10, 15, 105);
  g.addColorStop(0, p.vein);
  g.addColorStop(0.42, p.leaf);
  g.addColorStop(1, p.leaf + '8a');
  fill(c, g, 0.91);
  c.save();
  c.clip();
  for (let i = 0; i < 64; i++) {
    const y = r() * 108, x = rib(y) + (r() - 0.5) * 62;
    const color = i % 3 ? p.vein : p.shade;
    pool(c, x, y, 4 + 14 * r(), 8 + 15 * r(), color, 0.42 * r(), 4 * r());
    dot(c, x, y, 2 + 6 * r(), 1 + 4 * r(), color, 0.16 * r(), r());
  }
  const axis: Point[] = Array.from({ length: 19 }, (_, i) => [rib(12 + i * 5), 12 + i * 5]);
  path(c, [...axis, [48, 110], [48, 0]]);
  fill(c, fold < 0.8 ? p.shade : p.vein, fold < 0.8 ? 0.41 : 0.13);
  line(c, axis, 1.1, p.shade, 0.64);
  for (const [x, y] of tips) {
    const t = Math.max(13, y - 18);
    drag(c, r, rib(t), t, x - rib(t), y - t, 2.4, p.vein, 0.6);
    line(c, [[rib(t), t], [0.6 * x + 0.4 * rib(t), t + 8], [x, y]], 0.6, p.vein, 0.46);
  }
  c.restore();
  line(c, [[0, 0], [rib(16), 16], [rib(38), 38]], 2.5, p.leaf, 0.91);
  drag(c, r, 0, 3, rib(35), 32, 3, p.vein, 0.6);
}

export function foliage(p: Paint) {
  const leaves = [1.16, 0.74, 1.13, 0.48, 1.2, 0.92].map((fold, i) =>
    stamp('blade' + i, [-62, -6, 124, 120], (c, r) => blade(c, p, r, fold)));
  return (c: Ctx, at: Point, turn: number, size: number, a: number, seed: number) => {
    const r = randomFor('spray:' + seed);
    for (const side of [-1, 1, 0]) {
      const leaf = leaves[Math.floor(r() * leaves.length)];
      leaf(c, at, turn + side * (0.61 + r() * 0.43), size * (side ? 0.63 + r() * 0.29 : 1),
        a * (side ? 0.81 + 0.19 * r() : 1));
    }
  };
}
