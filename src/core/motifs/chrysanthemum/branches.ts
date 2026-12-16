import { cubic, randomFor, smooth } from '../../brushes/geometry.js';
import { dot, drag, line, type Ctx, type Point } from '../peach/brush';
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

function stem(c: Ctx, p: Paint, seed: string, curve: Curve, w: number, strength = 1) {
  const r = randomFor(seed);
  const axis = trace(curve, 36);
  line(c, axis, w * 0.63, p.leaf, 0.68 * strength);
  stroke(c, r, axis, t => w * (1.44 - 0.77 * t), p.vein, 0.48 * strength);
  for (let i = 1; i < 36; i += 3) {
    const [x, y] = axis[i], [u, v] = axis[i + 1];
    drag(c, r, x, y, u - x, v - y, w, p.straw, 0.65 * strength);
    if (i % 2 === 0 && r() > 0.29) {
      const d = r() * 10;
      const tip: Point = [x + (i % 4 ? 1 : -1) * (3 + d * 0.4), y - d];
      line(c, [[x, y], tip], 1.2, p.leaf, 0.72 * strength);
      dot(c, ...tip, w * 0.35, w * 0.78, p.vein, 0.55 * strength, i % 4 ? -0.3 : 0.4);
    }
  }
}

// 叶柄、分枝和花托都从同一条弯曲后的茎上取点，风越往梢头越迟。
export function branches(p: Paint) {
  const flower = flowers(p), leaves = foliage(p);
  const goldRoot: Point = [1310, 839], lowRoot: Point = [1149, 868];
  function still(c: Ctx, narrow: boolean) {
    // 贴土的两段根茎固定在底稿上，动茎和静茎共享端点。
    stem(c, p, 'gold-root', [[1297, 881], [1300, 870], [1306, 854], goldRoot], 7.1);
    stem(c, p, 'low-root', [[1171, 902], [1164, 890], [1156, 879], lowRoot], 8);
    if (narrow) return;
    const tall: Curve = [[1290, 892], [1330, 640], [1459, 511], [1438, 321]];
    stem(c, p, 'high', tall, 5.1, 0.72);
    const twig: Curve = [cubic(...tall, 0.52), [1444, 494], [1507, 448], [1530, 402]];
    stem(c, p, 'high-bud', twig, 3.6, 0.73);
    flower.bud(c, twig[3], 0.53, 0.87, 0.82);
    leaves(c, cubic(...twig, 0.46), -0.53, 1.04, 0.65, 4);
    leaves(c, cubic(...tall, 0.82), 0.83, 0.61, 0.66, 6);
    leaves(c, cubic(...tall, 0.83), -0.94, 0.71, 0.63, 2);
    flower.pale(c, tall[3], -0.13, 1.02, 0.8);
    const small: Curve = [[1265, 871], [1255, 604], [1078, 668], [1031, 547]];
    stem(c, p, 'small', small, 4.7, 0.79);
    leaves(c, cubic(...small, 0.75), 0.22, 0.71, 0.64, 9);
    flower.pale(c, small[3], -0.21, 0.79, 0.86);
    const foot: Curve = [[1330, 877], [1424, 800], [1446, 705], [1445, 612]];
    stem(c, p, 'foot', foot, 4.3);
    leaves(c, cubic(...foot, 0.74), -0.95, 0.82, 0.71, 11);
    leaves(c, cubic(...foot, 0.49), 0.76, 0.73, 0.74, 13);
  }

  function moving(c: Ctx, narrow: boolean, inset: number, t: number, rail: () => void) {
    const wind = (lag: number) => breeze(t - lag);
    const head: Point = [1258 + (narrow ? -23 : inset) + wind(0.72) * 12, 464 + wind(0.72) * 3];
    const gold: Curve = [goldRoot, [1345 + 3 * wind(0.32), 724], [1346 + 9 * wind(0.54), 658], head];
    const low: Curve = [lowRoot, [1115 + 2 * wind(0), 813],
      [1056 + 4 * wind(0.12), 746], [1002 + 4 * wind(0.23), 720 + 2 * wind(0.23)]];
    const cut = narrow ? 111 : 0;
    const bow: Curve = [low[3], [947 + cut * 0.38 + 4 * wind(0.32), 680 + 8 * wind(0.32)],
      [814 + cut, 631 + 12 * wind(0.44)], [757 + cut + 4 * wind(0.58), 652 + 13 * wind(0.58)]];
    stem(c, p, 'gold', gold, 6.6);
    stem(c, p, 'root', low, 7.5);
    leaves(c, cubic(...low, 0.52), 0.5 + wind(0.32) * 0.04, 0.95, 0.76, 2);
    for (const [u, angle, size, shade, seed] of [
      [0.27, 0.54, 0.87, 0.64, 8], [0.54, -0.86, 0.96, 0.76, 9],
      [0.72, 1.01, 1.33, 0.93, 7], [0.89, -0.84, 1.06, 0.82, 5],
    ]) {
      leaves(c, cubic(...gold, u), angle + wind(0.44 + u * 0.56) * 0.084, size, shade, seed);
    }
    leaves(c, cubic(...gold, 0.63), 1.02 + wind(0.84) * 0.065, 1.08, 0.73, 9);
    flower.main(c, head, -0.072 + wind(0.96) * 0.056, narrow ? 0.88 : 1 - inset / 500, 0.95);

    rail();
    // 粗茎在横篱后收住，探出的细梢和前排叶片压住篱面。
    stem(c, p, 'arch', bow, 5.3);
    leaves(c, cubic(...gold, 0.60), 0.02 + 0.057 * wind(0.85), 1.4, 0.83, 12);
    if (!narrow) flower.pale(c, [1445, 612], -0.05, 0.68, 0.93);
    for (const [u, dx, dy, size] of [[0.31, -22, -102, 0.94], [0.61, -25, -55, 0.83]]) {
      if (narrow && u > 0.5) continue;
      const start = cubic(...bow, u), [x, y] = start;
      const tip: Point = [x + dx + 6 * wind(0.59), y + dy + 2 * wind(0.63)];
      stem(c, p, 'bud' + u, [start, [x - 9, y - 13], [tip[0] + 5, tip[1] + 26], tip], 3.6);
      flower.bud(c, tip, -0.41 + 0.09 * wind(0.71), size);
    }
    leaves(c, cubic(...bow, 0.07), -0.47 + 0.05 * wind(0.4), 0.84, 0.62, 14);
    leaves(c, cubic(...bow, 0.28), 2.53 + 0.055 * wind(0.53), 1.04, 0.7, 8);
    if (!narrow) leaves(c, cubic(...bow, 0.46), 0.61 + 0.066 * wind(0.58), 1.05, 0.52, 5);
    leaves(c, cubic(...bow, 0.35), 0.23 + 0.083 * wind(0.64), 1.13, 0.94, 1);
    flower.hanging(c, bow[3], -0.04 - 0.095 * wind(0.81));
  }
  return { still, moving };
}
