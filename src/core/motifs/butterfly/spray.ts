import {
  paintSeries,
  broken,
  dot,
  drag,
  fill,
  grain,
  line,
  mottled,
  path,
  plate,
  pool,
  trace,
  type Point,
  type Random,
  type Paint,
  type Ctx,
} from './ink';
import { smooth } from '../../brushes/geometry.js';

// 各分枝和叶柄直接引用同一个节位。枝段在两端之间做局部仿射变换。
const joint = {
  root: [1708, 949],
  heel: [1590, 870],
  knot: [1533, 801],
  fork: [1448, 764],
  spur: [1392, 749],
  side: [1328, 736],
  cup: [1237, 711],
  rose: [1184, 674],
  low: [1120, 741],
  base: [1080, 741],
  sprig: [995, 704],
  little: [877, 700],
  left: [855, 701],
  up: [1414, 679],
  axis: [1387, 661],
  upper: [1362, 633],
  cap: [1319, 532],
  high: [1304, 494],
  split: [1483, 596],
  green: [1510, 551],
  right: [1493, 588],
  short: [1449, 540],
  bud: [1507, 400],
  back: [1361, 644],
  brown: [1293, 742],
  end: [1548, 865],
  shoot: [1608, 856],
} satisfies Record<string, Point>;
type Node = keyof typeof joint;
const branches: [Node, Node, number, number, number][] = [
  ['root', 'heel', 21, 14, 3],
  ['heel', 'knot', 15, 11, 5],
  ['knot', 'fork', 14, 10, 1],
  ['fork', 'spur', 10, 8, 1],
  ['spur', 'side', 8, 7, 0],
  ['side', 'cup', 7, 6, 1],
  ['cup', 'rose', 5, 3, 2],
  ['side', 'low', 4, 4, -18],
  ['low', 'base', 5, 4, 6],
  ['base', 'sprig', 3, 2.6, -3],
  ['sprig', 'little', 2.8, 2, 1],
  ['little', 'left', 6, 3, 0],
  ['fork', 'up', 7, 6, -2],
  ['up', 'axis', 5, 4, 2],
  ['axis', 'upper', 4, 3, 2],
  ['upper', 'cap', 4, 4, -5],
  ['cap', 'high', 6, 3, -4],
  ['up', 'split', 4.3, 2.6, 3],
  ['split', 'green', 2, 1.8, 0],
  ['split', 'right', 2, 1.7, 2],
  ['up', 'short', 4, 3, -8],
  ['short', 'bud', 3, 2.8, -8],
  ['axis', 'back', 2.4, 1.6, 1],
  ['side', 'brown', 2.6, 1.5, -1],
  ['heel', 'end', 2, 1.4, -2],
  ['heel', 'shoot', 2, 1, 1],
];
const leaves: [Node, number, number, number, number, number][] = [
  ['green', 1671, 451, 76, -24, 0.89],
  ['right', 1583, 708, 87, -23, 0.86],
  ['short', 1360, 639, 58, 22, 0.91],
  ['back', 1241, 715, 61, 14, 0.66],
  ['axis', 1278, 671, 54, 9, 0.64],
  ['brown', 1257, 817, 47, 16, 0.68],
  ['base', 922, 885, 99, 29, 1],
  ['sprig', 933, 758, 38, 13, 0.77],
  ['low', 1037, 768, 37, 13, 0.62],
  ['end', 1421, 934, 47, 24, 0.55],
  ['shoot', 1672, 846, 28, -11, 0.52],
];
function blade(c: Ctx, r: Random, p: Paint, len: number, w: number, bow: number) {
  const spine = (t: number) => bow * Math.sin(Math.PI * t) * (1.17 - 0.39 * t);
  const mid: Point[] = [],
    edges: Point[][] = [[], []];
  for (let i = 0; i <= 102; i++) {
    const t = i / 102,
      x = len * t,
      y = spine(t);
    const h = w * 0.52 * Math.sin(Math.PI * t ** 0.76) ** 0.8 * (1 - 0.88 * smooth((t - 0.66) / 0.24));
    mid.push([x, y]);
    for (const k of [0, 1]) {
      const sign = k ? 1 : -1;
      const tooth = i % 4 === 1 ? 0.75 + 1.32 * r() : -0.22;
      edges[k].push([
        x + (t > 0 && t < 0.82 ? tooth * 0.84 : 0),
        y + sign * h * (1 + sign * 0.17 * Math.cos(5 * t)) + (t > 0 && t < 0.82 ? sign * tooth : 0),
      ]);
    }
  }
  const edge = grain([...edges[0], ...edges[1].slice().reverse()], r, 1.68);
  path(c, edge);
  fill(c, p.leaf, 0.5);
  c.save();
  c.clip();
  path(c, [...mid, ...edges[1].slice().reverse()]);
  fill(c, p.light, 0.56);
  for (let i = 0; i < 74; i++) {
    const t = r(),
      x = t * len,
      y = spine(t) + (r() - 0.5) * w;
    const col = i % 4 === 0 ? p.light : y < spine(t) ? p.deep : p.stem;
    pool(c, x, y, 5 + r() * w * 0.41, 4 + r() * w * 0.34, col, 0.17 + 0.52 * r());
    drag(c, r, x, y, 19 + r() * 19, -9 + r() * 21, w * 0.28, col, 0.22);
  }
  for (let i = 0; i < 14; i++) {
    const t = i * 0.046 + 0.04,
      sign = i % 2 ? 1 : -1;
    const v = edges[sign === 1 ? 1 : 0][Math.floor(102 * (t + 0.13))];
    const a = trace(
      [[t * len, spine(t)], [t * len + 13, spine(t)], [v[0] - 9, v[1] - sign * 5], v],
      1.9,
    );
    broken(c, r, a, i % 3 ? p.deep : p.light, 1.28, 0.66);
  }
  line(c, mid, 1.27, p.light, 0.7);
  broken(c, r, mid, p.shadow, 1.47, 0.76);
  mottled(c, r, 0, -w, len, 2 * w, Math.ceil(w * len * 0.14), [p.edge, p.light, p.deep], 3, 0.21);
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 32; i++) {
    const t = r();
    dot(c, len * t, spine(t) + (r() - 0.5) * w, 1 + r() * 2, 0.6 + r(), p.leaf, r(), -0.68);
  }
  c.restore();
  broken(c, r, edge, p.deep, 1.68, 0.56);
}
function wood(c: Ctx, r: Random, p: Paint, len: number, w: number, end: number, bow: number) {
  const axis = trace(
    [
      [0, 0],
      [len * 0.29, bow],
      [len * 0.62, bow * 0.91],
      [len, 0],
    ],
    2,
  );
  for (let j = 0; j < 11; j++) {
    const side = (j / 10 - 0.5) * 1.1;
    const strand = axis.map(([x, y]): Point => [x, y + (w + ((end - w) * x) / len) * side]);
    const ink = j === 7 || j === 2 ? p.edge : j % 3 ? p.stem : p.shadow;
    const width = Math.max(0.62, w * 0.16);
    line(c, grain(strand, r, w * 0.13), width, ink, 0.16 + r() * 0.32);
    broken(c, r, strand, ink, width * 1.68, 0.66);
  }
  dot(c, len, 0, end * 0.82, end * 0.81, p.stem, 0.7);
  pool(c, len, 0, end * 1.34, end * 1.13, p.shadow, 0.7);
  if (end > 5) {
    drag(c, r, len - 6, -end * 0.66, 13, end * 0.37, end * 0.86, p.shadow, 0.89);
    dot(c, len - 4, -end * 0.71, end * 0.5, end * 0.78, p.stem, 0.76, -0.41);
  }
  if (w > 3) {
    const [x, y] = axis[Math.floor(axis.length * (0.32 + 0.46 * r()))];
    const a = (r() < 0.5 ? -1 : 1) * Math.min(13, 1.52 * w);
    path(
      c,
      grain(
        [
          [x - 3, y],
          [x, y - a * 0.49],
          [x + 7, y - a],
          [x + 4, y],
          [x - 3, y],
        ],
        r,
        1.9,
      ),
    );
    fill(c, p.shadow, 0.73);
    drag(c, r, len, 0, 9, -8, end, p.shadow, 0.69);
  }
}
function calyx(c: Ctx, r: Random, p: Paint) {
  path(
    c,
    grain(
      trace(
        [
          [-15, -8],
          [-19, -27],
          [19, -21],
          [16, 1],
          [12, 23],
          [-9, 19],
          [-15, -8],
        ],
        0.81,
      ),
      r,
      2.7,
    ),
  );
  fill(c, p.stem, 0.76);
  pool(c, 0, 0, 17, 15, p.light, 0.89);
  for (const s of [-1, 1]) {
    const edge = trace(
      [
        [0, -14],
        [s * 24, -27],
        [s * 40, -14],
        [s * 45, 14],
        [s * 26, -17],
        [s * 23, 6],
        [0, -5],
      ],
      1.4,
    );
    path(c, grain(edge, r, 2.78));
    fill(c, p.leaf, 0.75);
    broken(c, r, edge, p.shadow, 1.47, 0.92);
  }
}
export function pale(p: Paint) {
  return plate(
    'butterfly-mist',
    [396, 731, 675, 230],
    (c, r) => {
      const a = trace(
        [
          [611, 954],
          [750, 863],
          [770, 897],
          [991, 827],
        ],
        2,
      );
      line(c, a, 4, p.stem, 0.41);
      broken(c, r, a, p.shadow, 6, 0.6);
      line(
        c,
        trace([
          [741, 903],
          [669, 881],
          [606, 794],
          [477, 819],
        ]),
        2.8,
        p.stem,
        0.47,
      );
      for (const [x, y, l, b] of [
        [568, 818, 75, -2.65],
        [537, 813, 90, 2.83],
        [604, 831, 61, 2.13],
        [629, 835, 46, 0.1],
        [734, 886, 62, 3.07],
        [770, 880, 45, 2.69],
      ]) {
        c.save();
        c.translate(x, y);
        c.rotate(b);
        blade(c, r, p, l, 31, 9);
        c.restore();
      }
    },
    1,
  );
}
export async function twigs(p: Paint, signal: AbortSignal) {
  const woodwork = await paintSeries(signal, branches, ([a, b, w, end, bow], i) => {
    const len = distance(joint[a], joint[b]);
    const stamp = plate(
      'butterfly-twig' + i,
      [-13, -52, len + 39, 101],
      (c, r) => wood(c, r, p, len, w, end, bow),
      1.8,
    );
    return { a, b, len, stamp };
  });
  if (!woodwork) return;
  const cup = plate('butterfly-cup', [-54, -44, 108, 86], (c, r) => calyx(c, r, p), 2);
  return (c: Ctx, at: Positions) => {
    for (const { a, b, len, stamp } of woodwork) {
      const [x, y] = at[a],
        [u, v] = at[b];
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(v - y, u - x));
      c.scale(distance(at[a], at[b]) / len, 1);
      stamp(c, 0, 0);
      c.restore();
    }
    for (const [k, a] of [
      ['cap', -0.18],
      ['cup', -0.95],
      ['little', -1.42],
    ] as const) {
      c.save();
      c.translate(...at[k]);
      c.rotate(a);
      cup(c, 0, 0);
      c.restore();
    }
  };
}
const distance = ([x, y]: Point, [a, b]: Point) => Math.hypot(x - a, y - b);
export function foliage(p: Paint, signal: AbortSignal) {
  return paintSeries(signal, leaves, ([key, u, v, w, bow, opacity], i) => {
    const [x, y] = joint[key],
      l = distance([x, y], [u, v]);
    const angle = Math.atan2(v - y, u - x);
    const stamp = plate(
      'butterfly-leaf' + i,
      [-7, -w - 20, l + 16, 2 * w + 40],
      (c, r) => blade(c, r, p, l, w, bow),
      1.75,
    );
    return { key, x, y, u, v, angle, stamp, opacity };
  });
}
export type Touch = { x: number; y: number; start: number; force: number };
type Positions = Record<Node, Point>;
export function breeze(t: number) {
  const gust = (start: number, len: number) =>
    smooth((t - start) / len) - smooth((t - start - len) / len);
  return (
    gust(1, 2.7) -
    0.42 * gust(5.4, 1.65) +
    0.29 * gust(9.1, 1.84) -
    0.73 * gust(13.1, 2.26) +
    0.15 * gust(17.4, 1.53)
  );
}
export function pose(ms: number, touch?: Touch) {
  const t = (ms % 24000) / 1000;
  const age = touch ? (ms - touch.start) / 1000 : 0;
  const peak = touch ? touch.force * smooth(age / 0.39) * (1 - smooth((age - 0.39) / 1.98)) : 0;
  const force = (x: number, y: number, lag: number) => {
    const local = touch ? peak * (1 - smooth(Math.hypot(x - touch.x, y - touch.y) / 290)) : 0;
    return breeze(t - lag) + local;
  };
  const at = {} as Positions;
  for (const k of Object.keys(joint) as Node[]) {
    const [x, y] = joint[k];
    const flex = Math.min(1, Math.hypot(1708 - x, 949 - y) / 770);
    const pressure = force(x, y, flex * 1.07) * flex ** 1.8;
    at[k] = [x + pressure * (949 - y) * 0.014, y - pressure * (1708 - x) * 0.008];
  }
  return { at, force };
}
export function onSpray(x: number, y: number) {
  const near = ([a, b]: Point, [u, v]: Point, w: number) => {
    const dx = u - a,
      dy = v - b,
      t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - a - dx * t, y - b - dy * t) < w;
  };
  return (
    branches.some(([a, b]) => near(joint[a], joint[b], 31)) ||
    leaves.some(([k, u, v, w]) => near(joint[k], [u, v], w * 0.68)) ||
    (['rose', 'high', 'left', 'bud'] as const).some(
      (k, i) => distance(joint[k], [x, y]) < [149, 119, 79, 57][i],
    )
  );
}
