import { cubic, randomFor } from '../../brushes/geometry.js';
import { dot, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
import { stamp, type Curve, type Paint } from './ink';

// 沿弯曲的瓣脊下笔。近梗处窄，翻卷时先铺宽再侧锋收圆，瓣边稍积色。
function petals(c: Ctx, p: Paint, r: Random, golden: boolean) {
  return (curve: Curve, size: number, depth: number, turn = 0) => {
    // 瓣尖处减小采样间距。笔势反折过急时在回锋前收笔，避免两侧交叉。
    const axis = Array.from({ length: 25 }, (_, i) => cubic(...curve, 1 - (1 - i / 24) ** 1.36));
    for (let i = 14; i < 24; i++) {
      const [u, v] = axis[i], [a, b] = axis[i - 1], [d, e] = axis[i + 1];
      if ((u - a) * (d - u) + (v - b) * (e - v) < 0) {
        axis.length = i + 1;
        break;
      }
    }
    const left: Point[] = [], right: Point[] = [], silk: Point[] = [];
    const [x, y] = axis.at(-1)!;
    const tint = golden ? p.gold : p.cream;
    const g = c.createLinearGradient(...curve[0], x, y);
    g.addColorStop(0, p.rust);
    g.addColorStop(0.38, tint);
    g.addColorStop(0.77, r() < 0.6 ? tint : p.silk);
    g.addColorStop(1, tint);
    for (const [i, [u, v]] of axis.entries()) {
      const [a, b] = axis[Math.max(0, i - 1)], [d, e] = axis[Math.min(axis.length - 1, i + 1)];
      const t = i / (axis.length - 1);
      const w = size * (0.18 + 0.78 * Math.sin(t * 2.08)) * Math.sqrt(1 - t ** 14)
        * (1 - turn * 0.53 * Math.exp(-((t - 0.76) ** 2) * 90)) / (Math.hypot(d - a, e - b) || 1);
      const dx = (b - e) * w, dy = (d - a) * w;
      if (i > 0 && t > 0.59 && (Math.hypot(u - a, v - b) < size * 0.036 ||
        (i > 2 && Math.hypot(u - axis[i - 2][0], v - axis[i - 2][1]) < size * 0.062))) {
        dot(c, u, v, size * 0.43, size * 0.34, tint, depth * 0.77, Math.atan2(e - b, d - a));
        break;
      }
      left.push([u + dx * 0.54, v + dy * 0.54 + r() * 0.47]);
      right.push([u - dx * 0.46, v - dy * 0.46 - r() * 0.34]);
      silk.push([u + dx * 0.2, v + dy * 0.2]);
    }
    path(c, [...left, ...right.reverse()]);
    fill(c, g, depth);
    line(c, left, 0.45 + r() * 0.8, p.rust, 0.39 * depth);
    line(c, right.slice(2, 18), 0.68, p.rust, depth * 0.36);
    line(c, silk.slice(2, 21), size * 0.16, p.silk, depth * 0.48);
    if (turn) {
      const [u, v] = axis[Math.floor((axis.length - 1) * 0.84)];
      dot(c, u, v, size * 0.48, size * 0.26, p.rust, turn * depth * 0.31, Math.atan2(y - v, x - u));
    }
  };
}

function heart(c: Ctx, p: Paint, r: Random, x: number, y: number, radius: number) {
  pool(c, x, y, radius, radius * 0.7, p.rust, 0.7);
  for (let i = 0; i < 82; i++) {
    const a = i * 2.4, k = radius * Math.sqrt(r());
    const u = x + Math.cos(a) * k, v = y + Math.sin(a) * k * 0.53;
    const top: Point = [u + 2 * Math.cos(a), v - 1 - r() * 6];
    line(c, [[u, v + 2], top], 0.81, p.pollen, 0.57);
    dot(c, ...top, 0.6 + 1.8 * r(), 0.7 + r() * 1.6, i % 3 ? p.pollen : p.gold, 0.4 + r() * 0.54, a);
  }
}

function calyx(c: Ctx, p: Paint, r: Random, angle: number) {
  c.save();
  c.rotate(angle);
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.4;
    dot(c, 10 * Math.sin(a), 4 - 7 * Math.cos(a) + r() * 4, 1.8 + r() * 1.8, 6 + r() * 7,
      i % 3 ? p.leaf : p.vein, 0.45 + 0.26 * r(), a);
  }
  c.restore();
}

// 盛花向观者略仰。外瓣有下坠、横挑和上翻三种去向，内瓣前后包住花心。
function openFringe(c: Ctx, p: Paint, r: Random) {
  const paint = petals(c, p, r, true);
  // 从花托贴向两侧再翻起。低垂的几瓣在下方错开，不等角放射。
  for (const [a, b, u, v, x, y] of [
    [-73, 7, -123, -2, -156, -51], [-47, -17, -127, -13, -124, -44],
    [-82, 5, -109, 25, -104, 3], [-84, 51, -157, 52, -145, 11],
    [-68, 30, -114, 31, -131, 16], [-74, 18, -112, -34, -99, -66],
    [-24, 0, -79, 8, -96, -12], [-73, 9, -95, 75, -116, 60],
    [-56, 4, -78, 96, -107, 70], [-41, 10, -69, 52, -82, 31],
    [-19, 5, -39, 83, -46, 54], [-16, 8, -17, 47, -31, 38],
    [5, 16, -4, 69, 12, 56], [17, 8, 59, 45, 51, 61],
    [23, -5, 90, 54, 80, 34], [72, -12, 114, 54, 119, 14],
    [53, 0, 89, 26, 109, -4], [66, -15, 136, 35, 158, -12],
    [71, -15, 100, -14, 112, -50], [68, -15, 138, -40, 131, -81],
    [52, -13, 73, -68, 104, -64], [40, -17, 104, -19, 101, -41],
  ]) {
    paint([[a * 0.26, -6], [a, b], [u, v], [x, y]], 8 + r() * 6, 0.5 + r() * 0.26, 0.7);
  }
}

function open(c: Ctx, p: Paint, r: Random) {
  const paint = petals(c, p, r, true);
  for (const [x, y, hook] of [[-82, -62, -32], [-75, -26, -44], [-63, -91, -32],
    [-41, -66, -40], [-35, -83, -22], [-26, -48, -20], [6, -102, 53], [33, -70, 49],
    [65, -95, 43], [80, -42, 37], [70, -67, 25], [33, -56, 38]]) {
    paint([[x * 0.21, -3], [x + hook, -23], [x + hook, y - 10], [x, y]], 9 + 5 * r(), 0.84, 1);
  }
  calyx(c, p, r, -0.12);
  for (let i = 0; i < 38; i++) {
    const a = i * 2.4;
    const x = Math.cos(a) * (23 + r() * 33) - 9, y = -55 + Math.sin(a) * 27 - r() * 12;
    paint([[x * 0.28, -6], [x * 1.3, -14], [x * 1.27, y - 16], [x, y]],
      8 + 9 * r(), 0.53 + 0.28 * r(), 0.72);
  }
  for (let i = 0; i < 26; i++) {
    const x = 67 * (r() - 0.5) - 5, y = -61 - r() * 17;
    paint([[0, -27], [x + 3, -42], [x + 14 * Math.sign(x), y - 8], [x, y]], 6 + 6 * r(), 0.79, 1);
  }
  heart(c, p, r, -13, -52, 19);
  for (let i = -8; i <= 8; i++) {
    const x = i * 5 + r() * 7 - 7, side = Math.sign(i);
    const y = -41 - 12 * Math.abs(i / 8) + 8 * r();
    paint([[i * 1.8, -1], [x * 1.4, -7], [x + side * 19, y - 12], [x - 8, y]],
      10 + 6 * r(), 0.63 + r() * 0.28, 0.4);
  }
}

// 侧花的花心只露一线，前排长瓣自花托上包，后排从两侧向外散开。
function profile(c: Ctx, p: Paint, r: Random) {
  const paint = petals(c, p, r, false);
  for (let i = 0; i < 17; i++) {
    const side = i % 2 ? -1 : 1, x = side * (47 + r() * 44), y = -64 + r() * 92;
    paint([[0, -4], [x * 0.56, -7 + r() * 8], [x * 1.12, y + 35], [x, y]], 6 + r() * 5, 0.46 + r() * 0.34, 0.83);
  }
  for (let i = 0; i < 14; i++) {
    const x = (r() - 0.5) * 89, y = -46 - 17 * r();
    paint([[0, -3], [x, -11], [x * 1.54, y - 13], [x, y]], 9 + 5 * r(), 0.54, 1);
  }
  heart(c, p, r, -6, -46, 16);
  for (let i = -6; i <= 6; i++) {
    const x = i * 5;
    paint([[x * 0.21, 1], [x * 1.7, -11], [x * 1.35, -54], [x - 4, -38 - r() * 8]],
      8 + r() * 6, 0.61, 0.6);
  }
  calyx(c, p, r, -0.15);
}

// 垂菊从右侧花托生出，花心朝左下。下方长瓣越过花心继续垂落、回钩。
function hangingFringe(c: Ctx, p: Paint, r: Random) {
  const paint = petals(c, p, r, false);
  for (const [u, v, x, y] of [
    [-44, -61, -65, -27], [-74, -43, -90, -9], [-75, -29, -77, 9],
    [-91, 4, -79, 30], [-85, 49, -96, 37], [-76, 70, -81, 56],
    [-54, 90, -66, 72], [-31, 94, -44, 84], [-6, 71, -25, 65],
  ]) {
    paint([[1, 0], [-24, v * 0.15], [u, v], [x, y]], 8 + r() * 5, 0.7, 0.68);
  }
}

function hanging(c: Ctx, p: Paint, r: Random) {
  const paint = petals(c, p, r, false);
  for (let i = 0; i < 17; i++) {
    const x = -46 - r() * 25, y = 40 * Math.sin(i * 2.37) + 14;
    paint([[0, 0], [-28, -9], [x - 9, y - 9], [x, y]], 9 + 6 * r(), 0.55, 0.9);
  }
  heart(c, p, r, -60, 21, 8);
  for (let i = -5; i <= 6; i++) {
    const y = 8 * i + r() * 9 - 5;
    paint([[0, i], [-10, y * 0.63], [-47, y + 4], [-57 + r() * 15, y * 0.53 + 15]],
      9 + 6 * r(), 0.77, 0.54);
  }
  calyx(c, p, r, -1.92);
}

function bud(c: Ctx, p: Paint, r: Random) {
  const paint = petals(c, p, r, false);
  for (let i = -4; i <= 4; i++) {
    const x = i * 4;
    paint([[0, 0], [x * 1.7, -5], [x, -37], [x * 0.4, -26 - 5 * r()]], 10, 0.81);
  }
  calyx(c, p, r, 0);
  for (const s of [-1, 1]) {
    dot(c, s * 15, -9, 4, 12, p.leaf, 0.8, s * 0.66);
    dot(c, s * 10, -3, 5, 10, p.vein, 0.45, s * 0.87);
  }
}

export function flowers(p: Paint) {
  // 外瓣先画、花心后画，沿用同一随机序列。两层共用花托，风过时只有长瓣多让一点。
  function bloom(name: string, bounds: [number, number, number, number],
    fringe: typeof open, center: typeof open) {
    const r = randomFor('fence:' + name);
    const outer = stamp(name, bounds, c => fringe(c, p, r));
    const inner = stamp(name, bounds, c => center(c, p, r));
    return (c: Ctx, at: Point, angle: number, flutter: number, size = 1, opacity = 1) => {
      outer(c, at, angle + flutter, size, opacity);
      inner(c, at, angle, size, opacity);
    };
  }
  return {
    main: bloom('gold', [-202, -147, 404, 273], openFringe, open),
    pale: stamp('ivory', [-120, -100, 240, 170], (c, r) => profile(c, p, r)),
    hanging: bloom('pendant', [-122, -63, 161, 179], hangingFringe, hanging),
    bud: stamp('bud', [-33, -49, 66, 76], (c, r) => bud(c, p, r)),
  };
}
