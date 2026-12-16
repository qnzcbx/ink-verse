import { stroke } from '../geese/ink';
import { dot, drag, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
import { stamp, trace, type Paint } from './ink';

// 以中脉为轴，叶基两翼较宽。左右叶缘各自落笔，深缺刻之间夹一两处浅齿。
function blade(c: Ctx, p: Paint, r: Random, fold: number, curl: number, stalk: number, back: boolean) {
  const bend = (r() - 0.5) * 25;
  const rib = (y: number) => bend * Math.sin((y - 13) * 0.034) + curl * ((y - 13) / 92) ** 2;
  const pigment = back ? p.sage : p.leaf;
  const shadow = back ? p.leaf : p.vein;
  // 以叶基为中心放大叶身，叶柄仍从原枝节伸到叶基。
  c.save();
  c.translate(0, stalk);
  c.scale(1.24, 1.24);
  c.translate(0, -13);
  const tips: Point[] = [];
  function rim(sign: number): Point[] {
    const side: Point[] = [];
    const add = (w: number, y: number) => {
      side.push([rib(y) + sign * w * (sign > 0 ? fold : 1), y]);
    };
    add(0, 13);
    for (const [h, width, len] of [[22, 24, 14], [44, 31, 21], [68, 27, 20], [85, 16, 15]]) {
      const y = h + 8 * (r() - 0.5) + sign * (1 - fold) * 7, w = width * (0.81 + r() * 0.37);
      const notch = 0.1 + 0.5 * r();
      add(0.5 * w, y - 0.38 * len);
      add(w * 0.76, y - len * 0.52);
      add(w * 0.81, y - len * (0.35 - notch * 0.25));
      add(w, y - len * 0.15);
      add(w * 1.05, y + 1);
      tips.push(side.at(-1)!);
      add(w * 0.93, y + len * 0.18);
      add(w * (0.92 + notch * 0.2), y + len * 0.32);
      add(w * 0.78, y + len * 0.48);
      add(w * (notch + 0.16), y + len * 0.51);
      add(w * notch, y + len * 0.36 + r() * 3);
    }
    add(8 + fold * 3, 95);
    add(3, 99);
    add(0, 102);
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
  g.addColorStop(0, shadow);
  g.addColorStop(0.42, pigment);
  g.addColorStop(1, pigment + '98');
  fill(c, g, 0.91);
  c.clip();
  for (let i = 0; i < 64; i++) {
    const y = r() * 108, x = rib(y) + (r() - 0.5) * 62;
    const color = i % 3 ? shadow : p.shade;
    pool(c, x, y, 4 + 14 * r(), 8 + 15 * r(), color, 0.42 * r(), 4 * r());
    dot(c, x, y, 2 + 6 * r(), 1 + 4 * r(), color, 0.16 * r(), r());
  }
  const axis: Point[] = Array.from({ length: 19 }, (_, i) => [rib(12 + i * 5), 12 + i * 5]);
  path(c, [...axis, [48, 110], [48, 0]]);
  fill(c, fold < 0.8 ? p.shade : shadow, fold < 0.8 ? 0.29 : 0.13);
  line(c, axis, 1, p.shade, 0.23);
  for (const [x, y] of tips) {
    const t = Math.max(13, y - 18);
    drag(c, r, rib(t), t, x - rib(t), y - t, 2.4, shadow, 0.48);
    line(c, [[rib(t), t], [0.6 * x + 0.4 * rib(t), t + 8], [x, y]], 0.6, shadow, 0.34);
  }
  c.restore();
  // 柄与叶身共用一张画稿，转动时始终以茎上的节为原点。
  c.translate(0, stalk - 13);
  const neck = trace([[0, 13 - stalk], [-curl * 0.32, 15 - stalk],
    [rib(13), 9], [rib(30), 30]], 12);
  line(c, neck, 1.6, pigment, 0.85);
  stroke(c, r, neck, t => 3.6 - 2.7 * t, shadow, 0.65);
}

export function foliage(p: Paint) {
  const leaf = (id: number, fold: number, curl: number, stalk: number, back = false) =>
    stamp('blade' + id, [-68, -5, 136, 146], (c, r) => blade(c, p, r, fold, curl, stalk, back));
  return {
    broad: leaf(0, 1.14, -6, 17),
    turned: leaf(1, 0.72, 17, 19),
    hanging: leaf(2, 0.94, -15, 23),
    edge: leaf(3, 0.4, -22, 18, true),
    light: leaf(4, 1.07, 9, 21, true),
    folded: leaf(5, 0.73, 19, 14, true),
  };
}
