import { noise, randomFor, smooth, TAU } from '../../brushes/geometry.js';
import { dot, drag, fill, line, pool, settle, sheet, type Ctx, type Point, type Random } from '../peach/brush';
import type { Paint } from './ink';

// 用山脊到雾线的距离调墨，留几处斜向山坳，山脚完全透出宿主纸色。
function range(c: Ctx, p: Paint, nodes: Point[], foot: number, weight: number, seed: number) {
  const r = randomFor('autumn-ridge' + seed);
  const crest: Point[] = [];
  const start = nodes[0][0], end = nodes.at(-1)![0];
  const top = Math.min(...nodes.map(q => q[1]));
  for (let i = 1; i < nodes.length; i++) {
    const [x0, y0] = nodes[i - 1], [x1, y1] = nodes[i];
    for (let x = x0; x < x1; x++) {
      const u = (x - x0) / (x1 - x0);
      const y = y0 + (y1 - y0) * (0.64 * u + 0.36 * smooth(u));
      const v = (foot - y) / (foot - top);
      const ridge = (noise(x / 31, 0, seed) - 0.5) * 18 + (noise(x / 6, 1, seed) - 0.5) * 7;
      crest.push([x, y + v * (ridge + 4 * r())]);
    }
  }
  c.save();
  c.beginPath();
  for (const [x, y] of crest) c.lineTo(x, y);
  c.lineTo(end, foot + 10);
  c.lineTo(start, foot + 10);
  c.clip();
  const g = c.createLinearGradient(0, top, 0, foot);
  g.addColorStop(0, p.wash);
  g.addColorStop(0.5, p.wash + '73');
  g.addColorStop(1, p.wash + '00');
  fill(c, g, weight);
  for (const [x, y] of crest) {
    const depth = Math.max(0, foot - y), v = depth / (foot - top);
    const wet = noise(x / 41, y / 49, seed);
    const a = weight * v * (0.22 + 0.78 * wet);
    if (x % 5 === 0) {
      const h = (0.08 + 0.33 * r()) * depth;
      pool(c, x - 0.52 * h, y + 0.67 * h, 9 + r() * 21, h + 1, p.wash, a * 0.43, 0.58);
    }
    const d = r() ** 2;
    dot(c, x - d * 65, y + d * depth, 2 + 5 * r(), 3 + 12 * r(),
      wet > 0.45 ? p.wash : p.paper, a * (1 - d) * 0.36, 0.57);
    if (wet > 0.45 && r() < 0.28) {
      const l = 6 + 38 * r();
      drag(c, r, x, y + r() * 18, -l, l * 1.14, 8, p.ink, a * 0.43);
    }
  }
  c.restore();
  for (const [x, y] of crest) {
    const a = weight * Math.max(0, foot - y) / (foot - top);
    dot(c, x, y + 1, r() * 3, 0.5 + r() * 3.5, p.wash, r() * a * 0.71, 0.6);
    if (x % 18 === 0) pool(c, x, y + 12, 34, 26, p.wash, a * 0.18);
  }
}

function tree(c: Ctx, p: Paint, r: Random, x: number, y: number, h: number, a: number) {
  const lean = (r() - 0.41) * h * 0.42;
  const trunk = (t: number): Point =>
    [x + lean * t + 0.034 * h * Math.sin(11 * t), y - h * t];
  const wood = (q: Point[], w: number) => {
    line(c, q, w, p.ink, a * 0.72);
    for (let j = 1; j < q.length; j++) {
      const [u, v] = q[j - 1];
      drag(c, r, u, v, q[j][0] - u, q[j][1] - v, w * 2.6, p.ink, a * 0.6);
    }
  };
  wood(Array.from({ length: 10 }, (_, i) => trunk(i / 10)), h * 0.023);
  for (let i = 0; i < 8; i++) {
    const t = 0.29 + i * 0.084;
    const [u, v] = trunk(t);
    const dx = h * (0.21 + 0.54 * r()) * (1 - t * 0.81) * (i % 2 ? 1 : -1);
    const ex = u + dx, ey = v - h * (0.16 + r() * 0.14);
    const fork: Point = [u + dx * 0.6, ey + h * 0.12];
    wood([[u, v], [u + dx * 0.26, v - h * 0.13], fork, [ex, ey]], h * 0.012);
    for (let j = 0; j < 3; j++) {
      const tx = ex + (r() - 0.5) * h * 0.33, ty = ey - h * r() * 0.15;
      line(c, [j ? [ex, ey] : fork, [tx, ty]], 0.7, p.ink, a * 0.74);
      const color = r() < 0.68 ? p.ochre : p.wash;
      pool(c, tx, ty, h * 0.17, h * 0.09, color, a * 0.25);
      for (let k = 0; k < 16; k++) {
        const angle = r() * TAU, d = r() * h * 0.14;
        dot(c, tx + d * Math.cos(angle), ty + d * Math.sin(angle) * 0.65,
          h * (0.006 + r() * 0.032), 0.51 + h * r() * 0.016, color, a * r(), 3 * r());
      }
    }
  }
}

function bank(c: Ctx, p: Paint, r: Random) {
  for (const [x, y, rx, ry, a] of [
    [996, 617, 88, 19, 0.08], [1090, 626, 84, 14, 0.29], [1164, 616, 69, 18, 0.28],
    [1234, 608, 108, 33, 0.35], [1310, 616, 89, 17, 0.2], [1376, 594, 74, 33, 0.25],
    [1473, 589, 105, 28, 0.38], [1551, 581, 76, 54, 0.38], [1672, 569, 129, 50, 0.46],
  ]) {
    pool(c, x, y, rx * 1.4, ry * 1.3, p.wash, a * 0.65);
    for (let j = 0; j < 74; j++) {
      const u = 2 * r() - 1, k = (1 - u * u) * r();
      const xx = x + u * rx, yy = y - k * ry;
      const w = (3 + k * 11) * r();
      dot(c, xx, yy, w, w * (0.3 + 0.62 * r()), p.wash, a * r() * 0.68, r() - 0.8);
      drag(c, r, xx, yy, -w, w * 0.68, 6, p.wash, a * 0.58);
      if (j % 2) pool(c, xx, yy + 14, 22, 19, p.wash, a * 0.26);
    }
    for (let i = 0; i < 84; i++) {
      const u = r() * 2 - 1;
      dot(c, x + rx * u, y - ry * (1 - u * u) * (0.83 + 0.42 * r()),
        r() * 4, 1 + 2 * r(), i % 8 ? p.wash : p.paper, a * r(), r());
    }
  }
  for (const [x, y, h, a] of [
    [973, 617, 27, 0.17], [1004, 619, 33, 0.16], [1129, 616, 35, 0.57],
    [1155, 612, 22, 0.48], [1213, 596, 34, 0.41], [1375, 592, 52, 0.49],
    [1394, 594, 88, 0.83], [1438, 578, 36, 0.36], [1559, 561, 38, 0.47],
    [1622, 570, 53, 0.48],
  ]) tree(c, p, r, x, y, h, a);
}

function shallows(c: Ctx, p: Paint, r: Random) {
  for (const [x, y, w, h, a] of [
    [790, 646, 433, 14, 0.13], [1109, 636, 189, 6, 0.29],
    [1470, 686, 361, 25, 0.32], [1270, 681, 127, 8, 0.29],
    [1112, 753, 181, 10, 0.24], [1095, 800, 223, 24, 0.18],
    [941, 797, 75, 4, 0.33], [723, 862, 183, 8, 0.11],
  ]) {
    // 破开的洲渚上缘偏干，几处积水沿着短横笔散开。
    for (let j = 0; j < 14; j++) {
      const xx = x + (r() - 0.5) * w * 1.4, yy = y + (r() - 0.5) * h;
      drag(c, r, xx, yy, w * (0.14 + 0.35 * r()), -1.3, 3 + 6 * r(), p.wash, a * 0.95);
      dot(c, xx + w * 0.15, yy + 4, 0.18 * w, r() * 3, p.wash, a * 0.27);
    }
    pool(c, x, y + 5, w * 1.2, h * 1.7, p.wash, a * 0.26);
    for (let j = 0; j < 86; j++) {
      const u = 2 * r() - 1, v = (r() - 0.5) * 2;
      const xx = x + w * u, yy = y + v * h * (1 - u * u);
      const wet = noise(xx * 0.019, yy * 0.17, 11);
      const len = (0.06 + 0.33 * r()) * w;
      const color = j % 5 === 0 ? p.paper : p.wash;
      drag(c, r, xx - len * 0.55, yy, len, r() * 2 - 1, Math.min(9, h * 0.51) * r(), color, a * wet);
      if (j % 3 === 0) pool(c, xx, yy + r() * h, len, 2 + h * 0.42, color, a * 0.17);
      if (j % 5 === 0) drag(c, r, xx, yy, len * 0.7, 0.7, 5, color, a * 0.69);
    }
  }
}

export function marsh(p: Paint) {
  const c = sheet(1672, 671);
  c.translate(0, -270);
  range(c, p, [[182, 619], [476, 541], [669, 473], [709, 480], [936, 546],
    [1203, 423], [1319, 410], [1518, 534], [1690, 587]], 610, 0.073, 11);
  range(c, p, [[830, 554], [1106, 494], [1246, 436], [1313, 399], [1363, 389],
    [1399, 333], [1420, 331], [1474, 305], [1526, 321], [1607, 357], [1683, 349]], 493, 0.158, 27);
  range(c, p, [[573, 610], [877, 524], [971, 511], [1088, 461], [1153, 479],
    [1206, 481], [1350, 542], [1491, 486], [1554, 428], [1610, 436], [1685, 452]], 592, 0.107, 39);
  bank(c, p, randomFor('autumn-bank'));
  shallows(c, p, randomFor('autumn-water'));
  settle(c, 73);
  return c.canvas;
}
