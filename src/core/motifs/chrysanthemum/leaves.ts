import { stroke } from '../geese/ink';
import { dot, drag, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
import { stamp, trace, type Paint } from './ink';

// 每枚侧裂片从一条支脉展开。两边错开落笔，缺刻深处是叶面的折线。
function blade(c: Ctx, p: Paint, r: Random, fold: number, curl: number, stalk: number, back: boolean) {
  const bend = (r() - 0.5) * 18;
  const rib = (y: number) => bend * Math.sin((y - 13) * 0.045) + curl * ((y - 13) / 89) ** 2;
  const pigment = back ? p.sage : p.leaf;
  const shadow = back ? p.leaf : p.vein;
  const axis: Point[] = Array.from({ length: 23 }, (_, i) => [rib(13 + 4 * i), 13 + 4 * i]);
  c.save();
  c.translate(0, stalk);
  c.scale(1.24, 1.24);
  c.translate(0, -13);
  const lobes: { base: Point; tip: Point; notch: Point; side: number }[] = [];
  function rim(side: number) {
    const points: Point[] = [[0, 13]];
    const spread = side > 0 ? fold : 1;
    const add = (w: number, y: number) => {
      const point: Point = [rib(y) + side * w * spread, y];
      points.push(point);
      return point;
    };
    for (const [h, reach, length] of [[21, 27, 20], [43, 35, 27], [67, 29, 23], [85, 16, 14]]) {
      const y = h + 8 * (r() - 0.5) + side * (1 - fold) * 6;
      const w = reach * (0.86 + r() * 0.26);
      const top = y - length * 0.5;
      const mid = y + length * (r() * 0.4 - 0.13);
      const root = Math.max(13, y - 15 - r() * 8);
      add(w * 0.48, top + 1);
      add(w * 0.72, top - 3 * r());
      add(w * 0.69, top + 4);
      add(w * 0.93, top + 1);
      add(w * 0.84, mid - 1);
      add(w * 1.04, mid - 4);
      const tip = add(w * 1.05, mid);
      add(w * 1.04, mid + length * 0.18);
      add(w * 0.79, mid + length * 0.22);
      if (r() < 0.78) {
        add(w * 0.9, y + length * 0.45);
        add(w * 0.68, y + length * 0.53);
      }
      const notch = add(w * (0.29 + r() * 0.21), y + length * (0.2 + r() * 0.27));
      lobes.push({ base: [rib(root), root], tip, notch, side });
    }
    add(9, 94);
    add(5, 98 + 3 * r());
    add(4, 96);
    add(0, 102);
    return points;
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
  fill(c, pigment, back ? 0.71 : 0.91);
  c.clip();
  const rolled = fold < 0.8;
  path(c, [...axis, [56, 108], [56, -4]]);
  fill(c, rolled ? p.shade : shadow, rolled ? 0.51 : 0.17);
  pool(c, 0, 22, 43, 45, shadow, 0.72);
  for (const { base, tip, notch, side } of lobes) {
    const [x, y] = tip, [u, v] = base;
    const a = Math.atan2(y - v, x - u);
    const turned = side > 0 && rolled;
    pool(c, x * 0.74, y, 24, 15, turned ? p.shade : shadow, 0.22 + r() * 0.46, a);
    pool(c, ...notch, 18, 9, shadow, 0.56, a);
    drag(c, r, x, y, u - x, v - y, 15, p.shade, 0.18);
    if (turned || r() < 0.34) {
      c.beginPath();
      c.moveTo(...notch);
      c.quadraticCurveTo(x * 0.93, y + 3, x + side * 8, y - 9);
      c.lineTo(x, y + 14);
      fill(c, p.shade, 0.47);
    }
    for (let k = 0; k < 6; k++) {
      dot(c, x * r(), y + 18 * r() - 9, 2 + 6 * r(), 1 + 3 * r(),
        k % 2 ? shadow : p.shade, 0.23 * r(), a + r());
    }
  }
  // 脉随叶肉的转折断续显出，支脉不勾到叶缘。
  for (const { base: [x, y], tip: [u, v], side } of lobes) {
    const branch = trace([[x, y], [x + side * 3, y + 8], [u * 0.75, v - 8], [u, v]], 10);
    stroke(c, r, branch, t => 1.56 - t * 1.32, shadow, 0.66);
    const [a, b] = branch[6];
    drag(c, r, a, b, (u - a) * 0.52, v - b + 4, 1.8, shadow, 0.64);
    line(c, branch.slice(2, 8), 0.6, shadow, 0.48);
  }
  stroke(c, r, axis, t => 2.45 - 2.2 * t, shadow, 0.75);
  line(c, axis.slice(0, 15), 0.86, shadow, 0.54);
  c.restore();

  const neck = trace([[0, 0], [-curl * 0.36, stalk * 0.42], [0, stalk - 5], [0, stalk + 1]], 10);
  line(c, neck, 2.65, pigment, 0.89);
  stroke(c, r, neck, t => 4.2 - 1.9 * t, shadow, 0.87);
  dot(c, 0, 1, 2.8, 3.6, shadow, 0.75, 0.3);
}

export function foliage(p: Paint) {
  const leaf = (id: number, fold: number, curl: number, stalk: number, back = false) =>
    stamp('blade' + id, [-68, -5, 136, 146], (c, r) => blade(c, p, r, fold, curl, stalk, back));
  return {
    broad: leaf(0, 1.08, -6, 17),
    turned: leaf(1, 0.67, 17, 19),
    hanging: leaf(2, 0.92, -15, 23),
    edge: leaf(3, 0.4, -22, 18, true),
    light: leaf(4, 1.07, 9, 21, true),
    folded: leaf(5, 0.62, 19, 14, true),
  };
}
