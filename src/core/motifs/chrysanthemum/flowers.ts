import { cubic, randomFor } from '../../brushes/geometry.js';
import { dot, drag, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
import { stamp, type Curve, type Paint } from './ink';

// 以瓣脊为准分别铺出两侧。翻折处一侧先收笔，另一侧反包，露出颜色较重的瓣背。
function petals(c: Ctx, p: Paint, r: Random, golden: boolean) {
  const tint = golden ? p.gold : p.cream;
  return (curve: Curve, size: number, depth: number, turn = 0) => {
    const axis: Point[] = [];
    for (let i = 0; i <= 23; i++) {
      const pt = cubic(...curve, 1 - (1 - i / 23) ** 1.34);
      if (i > 12) {
        const [x, y] = axis[i - 1], [u, v] = axis[i - 2];
        // 极短的回锋留给瓣背补完，避免法线在拐点交叉。
        if ((pt[0] - x) * (x - u) + (pt[1] - y) * (y - v) <= 0) break;
      }
      axis.push(pt);
    }
    // 偶有回钩，沿收笔的切线转回小半圈。短瓣只卷边，不再拉长。
    const [ex, ey] = axis.at(-1)!, [bx, by] = axis.at(-3)!;
    const reach = Math.hypot(ex - curve[0][0], ey - curve[0][1]);
    if (turn > 0.43 && reach > 57 && r() < 0.57) {
      const sign = (ex - bx) * (curve[0][1] - ey) > (ey - by) * (curve[0][0] - ex) ? 1 : -1;
      let angle = Math.atan2(ey - by, ex - bx);
      for (let j = 0; j < 5; j++) {
        angle += sign * (0.24 + 0.16 * r());
        const [x, y] = axis.at(-1)!;
        axis.push([x + size * 0.15 * Math.cos(angle), y + size * 0.15 * Math.sin(angle)]);
      }
    }
    const end = axis.length - 1;
    const twist = (r() < 0.5 ? -1 : 1) * turn;
    const bend = 0.61 + 0.2 * r(), breadth = 0.87 + r() * 0.32;
    const left: Point[] = [], right: Point[] = [];
    for (let i = 0; i <= end; i++) {
      const [x, y] = axis[i], [a, b] = axis[Math.max(0, i - 1)], [u, v] = axis[Math.min(end, i + 1)];
      const t = i / end;
      const roll = Math.exp(-((t - bend) ** 2) * 85);
      const w = size * breadth * (0.2 + 0.8 * Math.sin(t * (2.07 + 0.49 * turn)))
        * Math.sqrt(1 - t ** 6) / (Math.hypot(u - a, v - b) || 1);
      const dx = (b - v) * w, dy = (u - a) * w;
      const near = 0.54 - Math.max(twist, 0) * roll * 0.56;
      const far = 0.46 + Math.min(twist, 0) * roll * 0.49;
      left.push([x + dx * near, y + dy * near + r() * 0.45]);
      right.push([x - dx * far, y - dy * far - r() * 0.4]);
    }
    const front = twist > 0 ? left : right, back = twist > 0 ? right : left;
    const fold = Math.round(end * bend);
    const wash = (points: Point[], color: string, alpha: number) => {
      path(c, points);
      fill(c, color, depth * alpha);
    };
    const base = golden ? tint : r() < 0.56 ? p.silk : tint;
    wash([...left, ...right.slice().reverse()], base, 0.95);
    // 短瓣直接沿轮廓分染。长瓣再用裁切限制侧锋，避免笔毫穿出翻卷处。
    const long = reach > 62;
    if (long) {
      c.save();
      c.clip();
    }
    // 根部积赭，瓣腹用偏锋扫出薄色，留几段不勾边的纸白。
    wash([...back.slice(0, fold), ...axis.slice(0, fold).reverse()], p.rust, 0.08 + 0.23 * r());
    if (long) {
      const [x, y] = axis[1], [u, v] = axis[fold];
      drag(c, r, x, y, (u - x) * 0.72, (v - y) * 0.72, size * 0.61, p.rust, depth * 0.49);
      const [a, b] = front[fold - 2];
      drag(c, r, a, b, (x - a) * 0.6, (y - b) * 0.6, size * 0.42, p.silk, depth * 0.39);
      pool(c, x, y, size * 1.27, size * 1.45, p.rust, depth * 0.57);
    } else {
      const root = 5 + Math.floor(r() * 6);
      wash([...front.slice(0, root), ...back.slice(0, 4).reverse()], p.rust, 0.38);
      wash([...front.slice(4, fold + 1), ...axis.slice(8, fold - 1).reverse()], p.silk, 0.13 + 0.25 * r());
    }
    if (turn) {
      const lip = [...back.slice(fold - 1), ...front.slice(fold).reverse()];
      wash(lip, r() < 0.48 ? p.rust : tint, turn * (0.1 + r() * 0.24));
      if (long) {
        const [m, n] = axis[end - 3], [tx, ty] = axis[end];
        const angle = Math.atan2(ty - n, tx - m);
        pool(c, m, n, size * 0.84, size * 0.56, p.rust, 0.37 * depth, angle);
        if (r() < 0.5) drag(c, r, m, n, tx - m, ty - n, size * 0.41, p.silk, depth * 0.72);
      }
    }
    if (long) c.restore();
    const first = Math.floor(r() * 6);
    line(c, back.slice(first, fold + 2), 0.53 + r() * 0.86, p.rust, depth * (0.37 + r() * 0.38));
    if (r() < 0.72) line(c, front.slice(fold - 1), 0.6 + r() * 0.7, p.rust, depth * turn * 0.74);
  };
}

function heart(c: Ctx, p: Paint, r: Random, x: number, y: number, radius: number) {
  pool(c, x, y, radius * 1.34, radius * 0.88, p.rust, 0.89);
  for (let i = 0; i < 65; i++) {
    const a = i * 2.4, k = radius * Math.sqrt(r());
    const u = x + Math.cos(a) * k, v = y + Math.sin(a) * k * 0.53;
    const top: Point = [u + 3 * Math.cos(a), v - 2 - r() * 7];
    line(c, [[u, v + 2], top], 1.05, p.rust, 0.72);
    dot(c, ...top, 0.91 + 1.86 * r(), 1 + r() * 1.72, i % 3 ? p.pollen : p.gold, 0.42 + r() * 0.53, a);
    if (i % 3) dot(c, top[0] - 0.6, top[1] - 1, 0.86, 1.23, p.cream, 0.67, a);
  }
}

function calyx(c: Ctx, p: Paint, r: Random, angle: number) {
  c.save();
  c.rotate(angle);
  dot(c, 0, 2, 8, 9, p.leaf, 0.87);
  for (let i = -4; i <= 4; i++) {
    const x = i * (3.6 + r()), y = -5 - 10 * r() + Math.abs(i);
    const base: Point = [i * 0.47, 8 + 4 * r()];
    c.beginPath();
    c.moveTo(...base);
    c.quadraticCurveTo(x * 0.7 - 7, 4, x, y);
    c.quadraticCurveTo(x * 0.62 + 7, 3, ...base);
    fill(c, i % 2 ? p.leaf : p.vein, 0.66 + r() * 0.25);
    drag(c, r, ...base, x - base[0], y - base[1], 3.8, p.shade, 0.7);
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
    paint([[a * 0.26, -6], [a, b], [u, v], [x, y]], 8 + r() * 8, 0.55 + r() * 0.28, 0.26 + r() * 0.7);
  }
}

function open(c: Ctx, p: Paint, r: Random) {
  const paint = petals(c, p, r, true);
  for (const [x, y, hook] of [[-82, -62, -32], [-75, -26, -44], [-63, -91, -32],
    [-41, -66, -40], [-35, -83, -22], [-26, -48, -20], [6, -102, 53], [33, -70, 49],
    [65, -95, 43], [80, -42, 37], [70, -67, 25], [33, -56, 38]]) {
    paint([[x * 0.21, -3], [x + hook, -23], [x + hook, y - 10], [x, y]], 10 + 7 * r(), 0.86, 0.84);
  }
  calyx(c, p, r, -0.32);
  // 后排分簇探出，中排向心回扣。前瓣从两侧裹住花心的下缘。
  for (const [x, y, drift] of [[-56, -59, -22], [-37, -71, -20], [-9, -78, 4],
    [18, -77, 12], [46, -54, 21], [59, -44, 33]]) {
    for (let j = 0; j < 5; j++) {
      const u = x + 20 * r() - 10, v = y + 18 * r() - 9;
      paint([[u * 0.22, -4], [u + drift, -22], [u + drift * r(), v - 22], [u, v]],
        10 + 7 * r(), 0.66 + 0.27 * r(), 0.64 + r() * 0.34);
    }
  }
  for (let i = 0; i < 19; i++) {
    const x = 64 * (r() - 0.5) - 8, y = -58 - r() * 12;
    paint([[-6, -31], [x + 3, -42], [x + 13 * Math.sign(x), y - 13], [x - 4, y]], 7 + 6 * r(), 0.86, 1);
  }
  heart(c, p, r, -13, -49, 18);
  for (const i of [-6, 6, -5, -4, 5, 4, -3, 3, 2, -2, -1, 1, 0]) {
    const x = i * 6.2 - 6 + 7 * r(), y = -38 - 13 * Math.abs(i / 6) + 12 * r();
    const side = Math.sign(i);
    paint([[i * 2.8, -1], [x * 1.48, -7], [x + side * (10 + 16 * r()), y - 13], [x - 10 * r(), y]],
      12 + 7 * r(), 0.77 + r() * 0.22, 0.26 + r() * 0.51);
  }
}

// 盛开的浅菊向外挑，篱上的小花收成半盏，花心只露一线。
function profile(c: Ctx, p: Paint, r: Random, half = false) {
  const paint = petals(c, p, r, false);
  for (const [dx, dy] of [[-79, -32], [67, -58], [-94, -5], [54, -31], [-76, 8],
    [84, -21], [78, 12], [-62, 22], [-44, -50], [53, 9], [-62, -25], [64, -12]]) {
    const x = dx * (half ? 0.83 : 1), y = dy + r() * 9 - (half ? 8 : 0);
    paint([[0, -4], [x * 0.62, -6 + r() * 12], [x * 1.15, y + 24], [x, y]],
      7 + r() * 7, 0.5 + r() * 0.37, 0.27 + r() * 0.7);
  }
  for (let i = 0; i < 19; i++) {
    const x = (r() - 0.5) * (half ? 77 : 97), y = -38 - 24 * r();
    paint([[0, -3], [x, -11], [x * 1.56, y - 16], [x - 3, y]], 9 + 6 * r(), 0.73, 0.84);
  }
  heart(c, p, r, -6, -43, 14);
  for (const i of [6, -6, -5, 5, 4, -4, -3, 3, -2, 2, 1, -1, 0]) {
    const x = i * 5 + r() * 6;
    paint([[x * 0.24, 1], [x * 1.65, -9], [x * (1.16 + r() * 0.6), -45 - 13 * r()],
      [x * 0.92 - 10 * r(), -29 - r() * 12 - (half ? 6 : 0)]],
      9 + r() * 7, 0.74 + 0.2 * r(), 0.23 + r() * 0.55);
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
  dot(c, 0, -13, 17, 15, p.cream, 0.91);
  for (const i of [4, -4, -3, 3, -2, 2, -1, 1, 0]) {
    const x = i * 4;
    paint([[0, 0], [x * 1.74, -6], [x + 3, -39], [x * 0.45 - 3, -24 - 7 * r()]], 9 + r() * 4, 0.87, 0.66);
  }
  calyx(c, p, r, 0);
  for (const s of [-1, 1]) {
    const edge: Point[] = [[s * 3, 3], [s * 13, -3], [s * 19, -11], [s * 18, -21]];
    path(c, [...edge, [s * 12, -13], [s * 9, -6]]);
    fill(c, p.leaf, 0.94);
    line(c, edge, 1.6, p.vein, 0.73);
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
    half: stamp('half-open', [-120, -100, 240, 170], (c, r) => profile(c, p, r, true), 1.5),
    hanging: bloom('pendant', [-122, -63, 161, 179], hangingFringe, hanging),
    bud: stamp('bud', [-33, -49, 66, 76], (c, r) => bud(c, p, r)),
  };
}
