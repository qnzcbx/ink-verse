import { cubic, lerp, randomFor, smooth } from '../../brushes/geometry.js';
import { dot, drag, fill, line, path, pool, type Ctx, type Point } from '../peach/brush';
import { stroke } from '../geese/ink';
import { foliage } from './leaves';
import { flowers } from './flowers';
import { trace, type Curve, type Paint } from './ink';

// 一阵风里先送出、再回弹。波形两端斜率为零，两阵之间完全静止。
function breeze(t: number) {
  function pulse(start: number, length: number) {
    const u = (t - start) / length;
    return smooth(u / 0.43) - smooth((u - 0.43) / 0.57);
  }
  return pulse(0.8, 3.3) - 0.34 * pulse(3.64, 2.32) + 0.09 * pulse(5.6, 1.7)
    - 0.67 * pulse(10.2, 3.8) + 0.17 * pulse(13.53, 2.4);
}

// 在原曲线的 36 段上逐节偏锋。相邻节间线性过渡，保留节处的轻折和两端的锚点。
type Joint = [index: number, dx: number, dy: number];
function stem(c: Ctx, p: Paint, seed: string, curve: Curve, base: number, tip: number,
  joints: Joint[] = [], strength = 1) {
  const r = randomFor(seed);
  const axis = trace(curve, 36);
  let start = 0, x = 0, y = 0;
  for (const [end, dx, dy] of joints.concat([[36, 0, 0]])) {
    for (let i = start + 1; i <= end; i++) {
      const u = (i - start) / (end - start);
      axis[i][0] += lerp(x, dx, u);
      axis[i][1] += lerp(y, dy, u);
    }
    start = end;
    x = dx;
    y = dy;
  }
  const profile = (t: number) => lerp(base, tip, t) * (1 + 0.06 * Math.sin(t * 17));
  // 正锋铺灰绿底，向节部略按宽，再以侧锋带出背阴的一侧。花梗在花托下重新张开。
  const width = (t: number) => profile(t) * (base >= 6 ? 1.29 : 1.09)
    + (tip < 4 ? 1.7 * smooth((t - 0.89) / 0.11) : 0);
  const wash = randomFor(seed + '-wash');
  const lit: Point[] = [], dark: Point[] = [];
  for (let i = 0; i < axis.length; i++) {
    const [a, b] = axis[Math.max(0, i - 1)], [u, v] = axis[Math.min(36, i + 1)];
    const [px, py] = axis[i];
    const w = width(i / 36) * (joints.some(([k]) => k === i) ? 0.58 : 0.48)
      / Math.hypot(u - a, v - b);
    const dx = (b - v) * w, dy = (u - a) * w;
    lit.push([px - dx, py - dy]);
    dark.push([px + dx, py + dy]);
  }
  path(c, [...dark, ...lit.slice().reverse()]);
  fill(c, p.leaf, 0.82 * strength);
  line(c, axis, tip * 0.68, p.sage, 0.58 * strength);
  stroke(c, r, axis, t => width(t) * 0.89, p.vein, 0.54 * strength);
  for (let i = 0; i < 35; i += 4) {
    const w = width(i / 36);
    line(c, dark.slice(i, i + 4), w * 0.19, p.vein, (0.22 + wash() * 0.42) * strength);
    const [a, b] = lit[i], [u, v] = lit[Math.min(i + 4, 36)];
    drag(c, wash, a, b, u - a, v - b, w * 0.62, p.bark, 0.75 * strength);
  }
  for (let i = 1; i < 36; i += 3) {
    const [a, b] = axis[i], [u, v] = axis[i + 1];
    // 枯笔的宽度会影响随机取样次数，沿用原笔宽以保留细芽的位置。
    const w = profile(i / 36);
    drag(c, r, a, b, u - a, v - b, w, p.straw, 0.62 * strength);
    if (i % 2 === 0 && r() > 0.29) {
      const d = 4 + r() * 9;
      const bud: Point = [a + (i % 4 ? 1 : -1) * (3 + d * 0.4), b - d];
      line(c, [[a, b], bud], 1.9, p.leaf, 0.79 * strength);
      dot(c, ...bud, w * 0.37, w * 0.84, p.vein, 0.66 * strength, i % 4 ? -0.3 : 0.4);
    }
  }
  for (const [i] of joints) {
    const w = width(i / 36);
    const a = Math.atan2(dark[i][1] - lit[i][1], dark[i][0] - lit[i][0]) - 0.24;
    dot(c, ...axis[i], w * 0.72, w * 0.36, p.vein, 0.58 * strength, a);
    dot(c, ...lit[i], w * 0.37, w * 0.23, p.straw, 0.58 * strength, a);
  }
  return axis;
}

export function branches(p: Paint) {
  const flower = flowers(p), leaf = foliage(p);
  const goldRoot: Point = [1310, 839], lowRoot: Point = [1149, 868];
  const footHead: Point = [1445, 612];
  function still(c: Ctx) {
    for (const [x, y] of [[1290, 881], [1169, 893], [1265, 871], [1324, 865]]) {
      pool(c, x, y, 37, 13, p.vein, 0.64, -0.21);
    }
    stem(c, p, 'gold-root', [[1297, 881], [1300, 870], [1306, 854], goldRoot], 10, 8.8);
    stem(c, p, 'low-root', [[1171, 902], [1164, 890], [1156, 879], lowRoot], 10.4, 9.2);
    const tall = stem(c, p, 'high', [[1290, 892], [1400, 654], [1416, 511], [1438, 321]],
      7.8, 3.3, [[13, -8, 0], [19, 4, 0], [25, -3, 0], [30, 3, 0], [33, -1, 0]], 0.81);
    const twig = stem(c, p, 'high-bud', [tall[19], [1444, 494], [1507, 448], [1530, 402]],
      4.6, 2, [[12, 2, -4], [19, 0, 4], [27, -3, 0]], 0.74);
    leaf.edge(c, twig[12], 0.4, 0.57, 0.65);
    leaf.light(c, twig[16], -1.21, 0.84, 0.7);
    leaf.turned(c, twig[19], -0.36, 0.88, 0.72);
    leaf.folded(c, twig[27], -1.29, 0.4, 0.66);
    flower.bud(c, twig[36], 0.53, 0.87, 0.82);
    leaf.folded(c, tall[29], 0.95, 0.54, 0.68);
    leaf.light(c, tall[30], -0.89, 0.57, 0.68);
    leaf.turned(c, tall[29], -0.46, 0.57, 0.68);
    flower.pale(c, tall[36], -0.13, 1.02, 0.8);

    const small = stem(c, p, 'small', [[1265, 871], [1255, 604], [1078, 668], [1031, 547]],
      6.2, 2.4, [[18, -2, -4], [25, 1, 5], [30, -3, -2]], 0.79);
    leaf.light(c, small[25], 0.38, 0.68, 0.64);
    leaf.edge(c, small[28], 1.16, 0.52, 0.64);
    leaf.folded(c, small[30], -1.86, 0.5, 0.61);
    flower.pale(c, small[36], -0.21, 0.79, 0.86);

    const foot = stem(c, p, 'foot', [[1330, 877], [1424, 800], [1446, 705], footHead],
      6.1, 2.3, [[16, -4, 0], [24, 5, 0], [29, -1, 0]], 0.82);
    leaf.light(c, foot[24], -1.16, 0.86, 0.75);
    leaf.turned(c, foot[26], -0.41, 0.73, 0.65);
    leaf.folded(c, foot[29], 1.32, 0.55, 0.62);
  }

  function moving(c: Ctx, inset: number, t: number, rail: () => void) {
    // 花托随茎轻移，叶尖与外瓣稍迟回落。保留两阵风之间的静歇。
    const wind = (lag: number) => breeze(t - lag) * 0.16;
    const sway = (lag: number) => breeze(t - lag) * 0.48;
    const head: Point = [1258 + inset + wind(0.72) * 12, 464 + wind(0.72) * 3];
    const gold = stem(c, p, 'gold', [goldRoot, [1351 + 3 * wind(0.32), 724],
      [1344 + 9 * wind(0.54), 627], head], 8.8, 4.5,
      [[8, 4, 0], [13, -3, 0], [18, -1, 0], [23, 3, 0], [27, -4, 0], [30, 2, 0], [33, -1, 0]]);
    const low = stem(c, p, 'root', [lowRoot, [1115 + 2 * wind(0), 813],
      [1056 + 4 * wind(0.12), 746], [1002 + 4 * wind(0.23), 720 + 2 * wind(0.23)]],
      9.2, 5.6, [[11, 2, -3], [18, -4, 2], [26, 3, -3]]);
    leaf.light(c, low[15], -0.59 + sway(0.26) * 0.04, 0.6, 0.57);
    leaf.broad(c, low[18], 1.28 + sway(0.32) * 0.04, 0.89, 0.72);
    leaf.folded(c, low[21], 0.18 + sway(0.35) * 0.06, 0.8, 0.68);
    leaf.folded(c, gold[13], 1.16 + sway(0.56) * 0.06, 0.88, 0.67);
    leaf.light(c, gold[18], -0.93 + sway(0.64) * 0.07, 1.03, 0.72);
    leaf.edge(c, gold[24], 0.65 + sway(0.73) * 0.08, 0.79, 0.64);
    leaf.turned(c, gold[30], -0.74 + sway(0.88) * 0.08, 0.91, 0.85);
    leaf.folded(c, gold[29], -1.54 + sway(0.83) * 0.06, 0.74, 0.82);
    leaf.folded(c, gold[29], 1.76 + sway(0.82) * 0.05, 0.53, 0.77);
    leaf.light(c, gold[32], -1.2 + sway(0.94) * 0.07, 0.71, 0.66);
    flower.main(c, head, -0.072 + wind(0.96) * 0.036, 0.013 * breeze(t - 0.99),
      1 - inset / 500, 0.95);

    rail();
    // 只让篱上探出的叶柄和垂梢压住横木，粗茎、根叶留在篱后。
    leaf.broad(c, gold[27], 0.91 + sway(0.8) * 0.08, 1.16, 0.91);
    leaf.turned(c, gold[23], -0.95 + 0.052 * sway(0.77), 0.85, 0.83);
    leaf.hanging(c, gold[23], 0.17 + 0.057 * sway(0.85), 1.21, 0.91);
    flower.half(c, footHead, -0.05, 0.68, 0.93);
    const bow: Curve = [low[36], [947 + 4 * wind(0.32), 680 + 8 * wind(0.32)],
      [814, 631 + 12 * wind(0.44)], [757 + 4 * wind(0.58), 652 + 13 * wind(0.58)]];
    const arch = stem(c, p, 'arch', bow, 6.1, 3.2,
      [[5, 0, -3], [11, 0, 1], [16, 0, -2], [22, 0, 1], [28, 0, -5], [31, 0, -6], [34, 0, -4]]);
    for (const [i, u, dx, dy, size] of [[11, 0.31, -22, -102, 0.94], [22, 0.61, -25, -55, 0.83]]) {
      // 保持原花苞轨迹，梗的下端随折后的枝节走。
      const [x, y] = cubic(...bow, u);
      const tip: Point = [x + dx + 6 * wind(0.59), y + dy + 2 * wind(0.63)];
      const twig = stem(c, p, 'bud' + u, [arch[i], [x - 9, y - 13], [tip[0] + 5, tip[1] + 26], tip],
        3.9, 1.9, [[14, -3, 1], [25, 2, 0]]);
      if (i === 11) {
        leaf.light(c, twig[14], -2.27 + 0.07 * sway(0.6), 0.69, 0.7);
        leaf.edge(c, twig[18], 1.32 + 0.05 * sway(0.62), 0.51, 0.65);
      }
      flower.bud(c, tip, -0.41 + 0.09 * wind(0.71), size);
    }
    leaf.folded(c, arch[5], -1.04 + 0.05 * sway(0.4), 0.76, 0.67);
    leaf.edge(c, arch[19], 0.4 + 0.066 * sway(0.58), 0.9, 0.56);
    leaf.light(c, arch[8], -0.32 + 0.06 * sway(0.5), 0.71, 0.64);
    leaf.turned(c, arch[11], 0.34 + 0.083 * sway(0.64), 1.04, 0.95);
    leaf.folded(c, arch[11], -0.58 + 0.06 * sway(0.61), 0.77, 0.82);
    leaf.broad(c, arch[14], 0.99 + 0.055 * sway(0.53), 0.79, 0.77);
    flower.hanging(c, arch[36], -0.04 - 0.052 * wind(0.81), -0.019 * breeze(t - 0.97));
  }
  return { still, moving };
}
