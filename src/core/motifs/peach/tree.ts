import {
  dot,
  drag,
  fill,
  line,
  path,
  pool,
  random,
  settle,
  sheet,
  type Ctx,
  type Paint,
  type Point,
  type Random,
} from './brush';
import { flowers, leaf } from './flower';

type Joint = [number, number, number];
export type Blossom = { x: number; y: number; size: number };
const trunk: Joint[] = [
  [-57, 744, 112],
  [-24, 657, 94],
  [-39, 611, 84],
  [-3, 537, 77],
  [14, 455, 63],
  [41, 385, 62],
  [101, 348, 55],
  [158, 324, 50],
  [232, 286, 46],
  [247, 223, 36],
  [274, 176, 30],
  [325, 155, 25],
  [386, 132, 21],
  [409, 94, 19],
  [420, 36, 13],
  [391, -25, 9],
];
const arms: Joint[][] = [
  [
    [50, 391, 22],
    [53, 333, 17],
    [39, 308, 14],
    [77, 262, 11],
    [125, 223, 9],
    [189, 182, 6],
    [263, 152, 2],
  ],
  [
    [41, 308, 13],
    [-8, 280, 8],
    [-36, 213, 5],
  ],
  [
    [231, 287, 10],
    [204, 237, 8],
    [213, 187, 4],
    [191, 147, 1],
  ],
  [
    [249, 224, 11],
    [300, 202, 9],
    [339, 197, 7],
    [385, 179, 5],
    [425, 147, 2],
  ],
  [
    [408, 94, 18],
    [446, 75, 17],
    [493, 62, 14],
    [545, -6, 10],
    [565, -37, 7],
  ],
  [
    [491, 61, 10],
    [525, 61, 8],
    [543, 97, 7],
    [579, 85, 6],
    [657, 94, 5],
    [710, 64, 2],
  ],
  [
    [516, 32, 10],
    [546, 24, 9],
    [598, 42, 6],
    [641, 8, 3],
    [702, -17, 1],
  ],
  [
    [660, 92, 5],
    [703, 132, 4],
    [745, 136, 3],
    [789, 157, 3],
    [859, 145, 2],
    [921, 126, 1],
  ],
  [
    [-25, 657, 28],
    [13, 642, 19],
    [49, 600, 13],
    [66, 547, 8],
    [96, 521, 2],
  ],
  [
    [-5, 539, 14],
    [45, 498, 9],
    [74, 438, 6],
    [151, 400, 4],
    [176, 336, 1],
  ],
  [
    [-25, 659, 32],
    [21, 680, 20],
    [49, 678, 14],
    [96, 702, 4],
  ],
  [
    [-31, 635, 24],
    [8, 677, 14],
    [25, 714, 9],
    [61, 745, 1],
  ],
];
// Tapered ribbon with continuous grain through the elbows.
function wood(c: Ctx, p: Paint, r: Random, joints: Joint[]) {
  const samples: Joint[] = [];
  for (let i = 1; i < joints.length; i++) {
    const [x, y, w] = joints[i - 1],
      [u, v, h] = joints[i];
    const n = Math.ceil(Math.hypot(u - x, v - y) / 3);
    for (let j = 0; j < n; j++) {
      const t = j / n,
        k = Math.min(3, w * 0.15) * Math.sin(t * Math.PI);
      samples.push([
        x + (u - x) * t + (r() - 0.5) * k,
        y + (v - y) * t + (r() - 0.5) * k,
        (w + (h - w) * t) * (0.92 + r() * 0.16),
      ]);
    }
  }
  samples.push(joints.at(-1)!);
  function at(i: number, d: number): Point {
    const [x, y, w] = samples[i],
      a = samples[Math.max(0, i - 3)],
      b = samples[Math.min(samples.length - 1, i + 3)];
    const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return [x - Math.sin(t) * w * d, y + Math.cos(t) * w * d];
  }
  const run = (d: number) => samples.map((_, i) => at(i, d));
  c.save();
  path(c, run(-0.51).concat(run(0.52).reverse()));
  fill(c, p.wood, 0.91);
  c.clip();
  path(c, run(-0.53).concat(run(0.13).reverse()));
  fill(c, p.ink, 0.47);
  for (let i = 0; i < samples.length - 1; i++) {
    const [x, y, w] = samples[i],
      t = r() - 0.5;
    const j = Math.min(samples.length - 1, i + Math.floor(2 + r() * 10));
    const [a, b] = at(i, t),
      [u, v] = at(j, t * 0.84);
    if (w > 7) {
      if (i % 3 === 0) pool(c, a, b, w * 0.58, w * 0.41, r() > 0.46 ? p.ink : p.edge, 0.74);
      drag(c, r, a, b, u - a, v - b, 1 + w * 0.17, r() < 0.52 ? p.ink : p.light, 0.24 + r() * 0.5);
      if (i % 4 === 0)
        line(
          c,
          [[a, b], at((i + j) >> 1, t + 0.04), [u, v]],
          0.35 + r() * 1.8,
          r() < 0.57 ? p.light : p.ink,
          0.63,
        );
    } else
      line(
        c,
        [
          [x, y],
          [u, v],
        ],
        0.4 + r() * 1.5,
        p.bark,
        0.42,
      );
  }
  if (joints[0][2] > 40) {
    const bark = random(261);
    for (let n = 0; n < 54; n++) {
      const start = Math.floor(bark() * samples.length * 0.8),
        d = bark() - 0.5;
      const strand = samples
        .slice(start, start + 4 + Math.floor(bark() * 17))
        .map((_, i) => at(start + i, d + 0.045 * Math.sin(i * 0.3)));
      line(c, strand, 0.4 + bark() * 2.4, n % 3 ? p.light : p.ink, 0.28 + bark() * 0.45);
    }
  }
  c.restore();
  for (let i = 1; i < samples.length - 2; i += 1 + Math.floor(r() * 5)) {
    const w = samples[i][2];
    const d = r() < 0.56 ? -0.49 : 0.48;
    const a = at(i, d),
      b = at(i + 2, d);
    line(c, [a, at(i + 1, d), b], 0.35 + r() * 1.35, p.ink, 0.56);
    if (w < 5 || r() < 0.48) continue;
    for (let k = 0; k < 6; k++) {
      const x = a[0] + r() * 10 - 5,
        y = a[1] + r() * 9 - 4;
      dot(c, x, y, 0.5 + r() * 3, 0.5 + r() * 2, k % 3 ? p.ink : p.moss, 0.5 + r() * 0.45, r() * 3);
      if (k === 2) dot(c, x, y, 0.8, 0.55, p.light, 0.9);
    }
  }
}

// Each extension lists its crotch, bending points, terminal bud, flower radius and vigour.
const shoots: [Point[], number, number][] = [
  [
    [
      [77, 262],
      [63, 223],
      [70, 181],
      [54, 138],
    ],
    29,
    0.97,
  ],
  [
    [
      [66, 207],
      [38, 199],
      [-15, 150],
    ],
    24,
    0.72,
  ],
  [
    [
      [42, 310],
      [7, 295],
      [-10, 243],
      [-2, 184],
    ],
    25,
    0.95,
  ],
  [
    [
      [125, 223],
      [143, 184],
      [133, 133],
      [148, 93],
    ],
    28,
    0.84,
  ],
  [
    [
      [138, 158],
      [106, 152],
      [74, 166],
    ],
    19,
    0.71,
  ],
  [
    [
      [186, 184],
      [164, 222],
      [130, 265],
      [102, 291],
    ],
    24,
    0.8,
  ],
  [
    [
      [190, 179],
      [226, 160],
      [245, 137],
      [271, 131],
    ],
    26,
    0.59,
  ],
  [
    [
      [157, 327],
      [188, 307],
      [244, 310],
      [290, 277],
    ],
    16,
    0.62,
  ],
  [
    [
      [230, 289],
      [266, 311],
      [310, 306],
      [354, 338],
    ],
    15,
    0.78,
  ],
  [
    [
      [277, 308],
      [269, 338],
      [252, 358],
    ],
    14,
    0.75,
  ],
  [
    [
      [367, 143],
      [357, 108],
      [375, 71],
    ],
    19,
    0.85,
  ],
  [
    [
      [301, 201],
      [348, 194],
      [387, 216],
      [447, 220],
      [491, 206],
    ],
    18,
    0.54,
  ],
  [
    [
      [385, 215],
      [409, 183],
      [448, 162],
      [465, 122],
    ],
    17,
    0.79,
  ],
  [
    [
      [408, 92],
      [436, 44],
      [469, 21],
      [492, -9],
    ],
    18,
    0.51,
  ],
  [
    [
      [420, 36],
      [370, 8],
      [316, -6],
    ],
    17,
    0.73,
  ],
  [
    [
      [540, 91],
      [522, 71],
      [551, 51],
      [586, 67],
      [632, 39],
    ],
    26,
    0.8,
  ],
  [
    [
      [545, 96],
      [575, 103],
      [590, 145],
    ],
    16,
    0.74,
  ],
  [
    [
      [599, 42],
      [567, 7],
      [566, -31],
    ],
    24,
    0.93,
  ],
  [
    [
      [601, 45],
      [652, 50],
      [703, -8],
    ],
    28,
    0.85,
  ],
  [
    [
      [656, 93],
      [686, 68],
      [741, 49],
      [793, 12],
      [837, -6],
    ],
    23,
    0.86,
  ],
  [
    [
      [697, 63],
      [671, 20],
      [658, -25],
    ],
    22,
    0.67,
  ],
  [
    [
      [745, 136],
      [769, 139],
      [800, 119],
    ],
    16,
    0.65,
  ],
  [
    [
      [779, 154],
      [799, 187],
      [852, 214],
    ],
    13,
    0.44,
  ],
  [
    [
      [815, 152],
      [864, 141],
      [902, 128],
      [951, 125],
      [1003, 94],
    ],
    17,
    0.62,
  ],
  [
    [
      [793, 12],
      [817, -16],
      [852, -8],
      [882, 11],
      [925, 10],
    ],
    12,
    0.56,
  ],
  [
    [
      [75, 438],
      [82, 412],
      [113, 387],
    ],
    15,
    0.63,
  ],
  [
    [
      [46, 499],
      [85, 483],
      [118, 451],
      [127, 425],
    ],
    18,
    0.72,
  ],
  [
    [
      [65, 548],
      [45, 532],
      [12, 549],
      [-19, 587],
    ],
    19,
    0.97,
  ],
  [
    [
      [47, 597],
      [74, 610],
      [100, 562],
    ],
    16,
    0.63,
  ],
  [
    [
      [12, 640],
      [51, 645],
      [64, 678],
      [100, 721],
    ],
    17,
    0.81,
  ],
];
export function* tree(p: Paint) {
  const c = sheet(1100, 810),
    r = random(97531),
    stamp = flowers(p);
  const sources: Blossom[] = [];
  c.translate(30, 48);
  c.lineJoin = c.lineCap = 'round';
  const draw = (x: number, y: number, size: number, angle: number, i: number) => {
    c.save();
    c.globalAlpha = i % 4 === 0 ? 0.95 : 0.81;
    stamp(c, x, y, size, angle, i);
    c.restore();
    if (i % 8 >= 2 && size > 11) sources.push({ x, y, size });
  };
  function spray([nodes, radius, vigour]: (typeof shoots)[number]) {
    for (let i = 1; i < nodes.length; i++) {
      const [x, y] = nodes[i - 1],
        [u, v] = nodes[i];
      const dir = Math.atan2(v - y, u - x),
        length = Math.hypot(u - x, v - y);
      line(
        c,
        [
          [x, y],
          [u, v],
        ],
        1 + (1 - i / nodes.length) * 2.4,
        p.bark,
        0.84,
      );
      for (let d = 3 + r() * 9; d < length; d += radius * (0.53 + r() * 0.83)) {
        const a = x + Math.cos(dir) * d,
          b = y + Math.sin(dir) * d;
        dot(c, a, b, 1 + r(), 0.6 + r() * 1.4, p.ink, 0.81, dir);
        if (r() > vigour) continue;
        const side = r() < 0.5 ? -1 : 1;
        const pair = r() < 0.34;
        for (let j = 0; j < (pair ? 2 : 1); j++) {
          const turn = dir + side * (j ? -1 : 1) * (0.56 + r() * 1.11);
          const bud = r() < 0.2 + (((d / length) * i) / nodes.length) * 0.32;
          const size = radius * (bud ? 0.58 : 0.77 + r() * 0.43);
          const reach = size * (0.17 + r() * 0.44);
          const fx = a + reach * Math.cos(turn),
            fy = b + reach * Math.sin(turn);
          line(
            c,
            [
              [a, b],
              [fx, fy],
            ],
            1.25,
            p.sepal,
            0.8,
          );
          const kind = bud ? 0 : 1 + Math.floor(r() * 7);
          draw(fx, fy, size, turn + Math.PI / 2, kind + 8 * Math.floor(r() * 4));
        }
      }
    }
    const [x, y] = nodes.at(-1)!,
      [a, b] = nodes.at(-2)!;
    const dir = Math.atan2(y - b, x - a);
    draw(x, y, 9 + r() * 5, dir + Math.PI / 2, r() > 0.42 ? 0 : 9);
    if (r() < 0.55) for (let i = 0; i < 3; i++) leaf(c, p, r, x, y, dir + (i - 1) * 0.55, 13 + r() * 24);
  }
  yield c;
  shoots.slice(7, 11).forEach(spray);
  wood(c, p, r, trunk);
  yield c;
  for (const arm of arms) wood(c, p, r, arm);
  yield c;
  shoots.forEach((s, i) => {
    if (i < 7 || i > 10) spray(s);
  });
  // Large open flowers at the two principal forks.
  line(
    c,
    [
      [133, 133],
      [130, 101],
    ],
    1.5,
    p.bark,
    0.72,
  );
  draw(130, 109, 18, -0.6, 17);
  draw(216, 193, 36, 0.18, 20);
  draw(142, 180, 33, -0.21, 15);
  draw(238, 150, 35, 0.21, 10);
  draw(609, 65, 37, 0.41, 28);
  draw(708, 82, 29, 1.1, 19);
  draw(911, 127, 28, 0.1, 30);
  const tips = random(42);
  for (const [x, y, angle] of [
    [137, 130, -2.4],
    [739, 49, -1.1],
    [786, 157, 2.52],
    [445, 219, 0.28],
    [1002, 94, -0.35],
    [325, 318, 0.3],
  ]) {
    for (let i = 0; i < 3; i++) leaf(c, p, tips, x, y, angle + (i - 1) * 0.5, 17 + tips() * 21);
  }
  yield c;
  settle(c, 71);
  return { canvas: c.canvas, sources };
}
