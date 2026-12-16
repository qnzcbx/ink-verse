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
  [-54, 740, 112],
  [-32, 657, 89],
  [-36, 614, 80],
  [0, 535, 67],
  [13, 460, 57],
  [39, 394, 64],
  [94, 349, 57],
  [154, 322, 46],
  [213, 288, 48],
  [234, 265, 45],
  [246, 222, 34],
  [272, 184, 31],
  [307, 163, 28],
  [367, 143, 23],
  [392, 127, 22],
  [408, 91, 19],
  [420, 38, 13],
  [397, 6, 10],
  [368, -26, 7],
];
const arms: Joint[][] = [
  [
    [54, 382, 20],
    [49, 340, 16],
    [41, 309, 12],
    [76, 261, 11],
    [125, 221, 8],
    [182, 181, 6],
    [229, 160, 4],
    [262, 153, 1],
  ],
  [
    [41, 309, 12],
    [9, 288, 9],
    [-17, 261, 6],
    [-35, 227, 3],
  ],
  [
    [225, 274, 9],
    [217, 245, 7],
    [223, 200, 4],
    [209, 169, 1],
  ],
  [
    [251, 216, 9],
    [300, 201, 8],
    [336, 197, 6],
    [382, 172, 4],
    [413, 154, 1],
  ],
  [
    [407, 93, 17],
    [445, 74, 16],
    [494, 62, 14],
    [532, 14, 10],
    [560, -38, 7],
  ],
  [
    [490, 63, 11],
    [523, 66, 8],
    [543, 94, 7],
    [583, 86, 7],
    [633, 95, 6],
    [665, 90, 5],
    [710, 64, 2],
  ],
  [
    [516, 34, 10],
    [548, 26, 9],
    [597, 41, 6],
    [641, 8, 3],
    [702, -17, 1],
  ],
  [
    [650, 92, 5.6],
    [678, 106, 5.3],
    [704, 129, 4.5],
    [743, 137, 4.2],
    [785, 155, 3.5],
    [831, 148, 2.9],
    [872, 142, 2.5],
  ],
  [
    [-25, 653, 23],
    [14, 632, 16],
    [45, 594, 11],
    [64, 552, 7],
    [97, 518, 1],
  ],
  [
    [0, 539, 15],
    [45, 498, 9],
    [74, 438, 5],
    [107, 416, 4],
    [146, 386, 2],
    [163, 343, 0.5],
  ],
  [
    [-25, 653, 26],
    [19, 675, 17],
    [50, 679, 10],
    [96, 702, 1],
  ],
  [
    [-31, 634, 19],
    [2, 678, 13],
    [22, 720, 7],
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
        k = Math.min(2.6, w * 0.1) * Math.sin(t * Math.PI);
      // Short tangents soften the turn without straightening out the fork.
      const prev = joints[Math.max(0, i - 2)],
        next = joints[Math.min(joints.length - 1, i + 1)];
      const bend = (axis: 0 | 1) =>
        (2 * t + 1) * (1 - t) ** 2 * joints[i - 1][axis] +
        (3 - 2 * t) * t * t * joints[i][axis] +
        0.36 *
          t *
          (1 - t) *
          ((1 - t) * (joints[i][axis] - prev[axis]) - t * (next[axis] - joints[i - 1][axis]));
      samples.push([
        bend(0) + (r() - 0.5) * k,
        bend(1) + (r() - 0.5) * k,
        (w + (h - w) * t) * (0.95 + r() * 0.1),
      ]);
    }
  }
  samples.push(joints.at(-1)!);
  // Seat each subsidiary brush stroke inside the parent rather than leaving a flat cut.
  if (joints !== trunk) {
    const [x, y, w] = samples[0];
    samples.unshift([x, y, 0.08 * w]);
    samples[1][2] *= 0.64;
  }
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
  fill(c, p.wood, 0.83);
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
      if (i % 3 === 0) pool(c, a, b, w * 0.58, w * 0.41, r() > 0.46 ? p.ink : p.light, 0.59);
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
    for (let i = 16; i < samples.length - 28; i += 12) {
      const d = bark() * 0.62 - 0.25;
      const [x, y] = at(i, d),
        [a, b] = at(i + 16, d + 0.07);
      drag(c, bark, x, y, a - x, b - y, samples[i][2] * 0.23, p.light, 0.67);
      const [u, v] = at(i, -0.35),
        [h, k] = at(i + 12, -0.3);
      drag(c, bark, u, v, h - u, k - v, samples[i][2] * 0.17, p.ink, 0.8);
    }
    for (let n = 0; n < 68; n++) {
      const start = Math.floor(bark() * samples.length * 0.8),
        d = bark() - 0.5;
      const strand = samples
        .slice(start, start + 4 + Math.floor(bark() * 17))
        .map((_, i) => at(start + i, d + 0.045 * Math.sin(i * 0.3)));
      line(c, strand, 0.4 + bark() ** 2 * 3.6, n % 3 ? p.light : p.ink, 0.32 + bark() * 0.53);
    }
  }
  c.restore();
  for (let i = 1; i < samples.length - 2; i += 1 + Math.floor(r() * 5)) {
    const w = samples[i][2];
    const d = r() < 0.56 ? -0.49 : 0.48;
    const a = at(i, d),
      b = at(i + 2, d);
    line(c, [a, at(i + 1, d), b], 0.35 + r() * 1.35, p.ink, 0.56);
    if (w < 5 || r() < 0.65) continue;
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
      [76, 261],
      [65, 223],
      [69, 178],
      [53, 146],
    ],
    29,
    0.97,
  ],
  [
    [
      [67, 202],
      [36, 191],
      [5, 160],
      [-19, 154],
    ],
    24,
    0.72,
  ],
  [
    [
      [41, 309],
      [9, 286],
      [-10, 243],
      [-2, 184],
    ],
    25,
    0.95,
  ],
  [
    [
      [125, 221],
      [145, 181],
      [132, 133],
      [152, 95],
    ],
    28,
    0.84,
  ],
  [
    [
      [139, 152],
      [108, 138],
      [84, 149],
    ],
    19,
    0.71,
  ],
  [
    [
      [182, 181],
      [165, 225],
      [144, 248],
      [111, 278],
    ],
    24,
    0.8,
  ],
  [
    [
      [222, 162],
      [235, 143],
      [269, 126],
    ],
    26,
    0.59,
  ],
  [
    [
      [160, 318],
      [188, 309],
      [241, 305],
      [293, 270],
    ],
    16,
    0.62,
  ],
  [
    [
      [214, 290],
      [261, 308],
      [308, 302],
      [342, 329],
    ],
    15,
    0.78,
  ],
  [
    [
      [273, 306],
      [272, 335],
      [245, 353],
    ],
    14,
    0.75,
  ],
  [
    [
      [367, 143],
      [349, 112],
      [359, 80],
    ],
    19,
    0.85,
  ],
  [
    [
      [300, 201],
      [336, 197],
      [386, 217],
      [447, 217],
      [488, 201],
    ],
    18,
    0.54,
  ],
  [
    [
      [386, 217],
      [407, 178],
      [446, 155],
      [455, 123],
    ],
    17,
    0.79,
  ],
  [
    [
      [408, 91],
      [436, 44],
      [469, 21],
      [492, -9],
    ],
    18,
    0.51,
  ],
  [
    [
      [420, 38],
      [370, 8],
      [316, -6],
    ],
    17,
    0.73,
  ],
  [
    [
      [543, 94],
      [555, 73],
      [591, 64],
      [622, 38],
    ],
    26,
    0.62,
  ],
  [
    [
      [543, 94],
      [572, 103],
      [592, 132],
    ],
    16,
    0.74,
  ],
  [
    [
      [597, 41],
      [567, 7],
      [566, -31],
    ],
    24,
    0.93,
  ],
  [
    [
      [597, 41],
      [654, 41],
      [702, -16],
    ],
    28,
    0.75,
  ],
  [
    [
      [665, 90],
      [700, 63],
      [738, 50],
      [784, 19],
      [831, -10],
    ],
    23,
    0.86,
  ],
  [
    [
      [705, 61],
      [683, 28],
      [670, -17],
    ],
    22,
    0.67,
  ],
  [
    [
      [743, 137],
      [769, 140],
      [792, 115],
    ],
    16,
    0.65,
  ],
  [
    [
      [785, 155],
      [802, 181],
      [839, 204],
    ],
    13,
    0.48,
  ],
  [
    [
      [872, 142],
      [909, 125],
      [953, 117],
      [991, 96],
    ],
    17,
    0.52,
  ],
  [
    [
      [784, 19],
      [817, -10],
      [854, -8],
      [887, 12],
      [932, 17],
    ],
    12,
    0.56,
  ],
  [
    [
      [74, 438],
      [82, 413],
      [104, 391],
    ],
    15,
    0.63,
  ],
  [
    [
      [45, 498],
      [86, 482],
      [118, 451],
      [127, 425],
    ],
    18,
    0.72,
  ],
  [
    [
      [64, 552],
      [42, 536],
      [11, 555],
      [-19, 587],
    ],
    19,
    0.97,
  ],
  [
    [
      [45, 594],
      [73, 603],
      [103, 570],
    ],
    16,
    0.63,
  ],
  [
    [
      [14, 632],
      [51, 646],
      [64, 678],
      [99, 716],
    ],
    17,
    0.81,
  ],
  [
    [
      [382, 172],
      [410, 164],
      [438, 135],
    ],
    18,
    0.91,
  ],
  [
    [
      [493, 62],
      [515, 78],
      [525, 99],
    ],
    17,
    0.9,
  ],
  [
    [
      [831, 148],
      [846, 138],
      [868, 140],
    ],
    12,
    0.85,
  ],
  [
    [
      [407, 93],
      [394, 60],
      [411, 34],
    ],
    17,
    0.71,
  ],
  [
    [
      [97, 518],
      [113, 504],
      [129, 486],
    ],
    14,
    0.7,
  ],
  [
    [
      [14, 632],
      [54, 628],
      [67, 602],
    ],
    17,
    0.9,
  ],
  [
    [
      [9, 288],
      [34, 267],
      [45, 248],
    ],
    18,
    0.86,
  ],
];
export function* tree(p: Paint) {
  const c = sheet(1100, 810),
    r = random(97531),
    stamp = flowers(p);
  const sources: Blossom[] = [];
  c.translate(30, 48);
  c.lineJoin = c.lineCap = 'round';
  // Reserve the principal flower centres before placing the smaller sprays.
  const focal: [number, number, number, number, number][] = [
    [130, 109, 17, -0.6, 1],
    [165, 222, 23, 0.27, 12],
    [195, 176, 23, -0.2, 31],
    [385, 204, 18, 0.73, 11],
    [216, 193, 37, 0.18, 20],
    [141, 173, 32, -0.21, 7],
    [238, 146, 34, 0.06, 18],
    [609, 65, 37, 0.41, 28],
    [708, 82, 29, 1.1, 19],
    [911, 127, 28, 0.1, 6],
  ];
  const centres: Blossom[] = focal.map(([x, y, size]) => ({ x, y, size }));
  const group: (Blossom & { angle: number; index: number })[] = [];
  const draw = (x: number, y: number, size: number, angle: number, index: number) => {
    group.push({ x, y, size, angle, index });
    if (index % 8 >= 2 && size > 10) sources.push({ x, y, size });
  };
  function flush() {
    // Small buds and backs recede behind the larger open faces.
    const depth = (q: (typeof group)[number]) => q.size * (q.index % 8 === 5 ? 0.63 : 1);
    group.sort((a, b) => depth(a) - depth(b));
    for (const { x, y, size, angle, index } of group) stamp(c, x, y, size, angle, index);
    group.length = 0;
  }
  function spray([nodes, radius, vigour]: (typeof shoots)[number]) {
    for (let i = 1; i < nodes.length; i++) {
      const [x, y] = nodes[i - 1],
        [u, v] = nodes[i];
      const dir = Math.atan2(v - y, u - x),
        length = Math.hypot(u - x, v - y);
      const t = (i - 1) / (nodes.length - 1);
      const width = 1.6 * (1 - t);
      const nx = -Math.sin(dir),
        ny = Math.cos(dir);
      c.beginPath();
      c.moveTo(x - nx * width, y - ny * width);
      const end = i === nodes.length - 1 ? 0.29 : width * 0.78;
      const midX = (x + u) * 0.5,
        midY = (y + v) * 0.5;
      c.quadraticCurveTo(midX + nx * 0.6, midY + ny * 0.6, u - nx * end, v - ny * end);
      c.lineTo(u + nx * end, v + ny * end);
      c.quadraticCurveTo(
        midX + nx * (width * 1.8 + 0.6),
        midY + ny * (width * 1.8 + 0.6),
        x + nx * width,
        y + ny * width,
      );
      fill(c, p.bark, 0.87);
      dot(c, x, y, width, width * 0.83, p.ink, 0.62, dir);
      for (let d = 3 + r() * 9; d < length; d += radius * (0.53 + r() * 0.83)) {
        const a = x + Math.cos(dir) * d,
          b = y + Math.sin(dir) * d;
        dot(c, a, b, 1 + r(), 0.6 + r() * 1.4, p.ink, 0.81, dir);
        if (r() > vigour) continue;
        const side = r() < 0.5 ? -1 : 1;
        const pair = r() < 0.34;
        for (let j = 0; j < (pair ? 2 : 1); j++) {
          let turn = dir + side * (j ? -1 : 1) * (0.56 + r() * 1.11);
          const bud = r() < 0.2 + (((d / length) * i) / nodes.length) * 0.32;
          const size = radius * (bud ? 0.59 : 0.63 + r() * 0.4);
          const reach = size * (0.22 + r() * 0.42);
          // Swing a crowded short stalk toward the free side of its node.
          let room = -1;
          const start = turn;
          for (const offset of [0, 0.58, -0.58, Math.PI]) {
            const angle = start + offset;
            const x = a + reach * Math.cos(angle),
              y = b + reach * Math.sin(angle);
            let gap = 1;
            for (const q of centres) gap = Math.min(gap, Math.hypot(x - q.x, y - q.y) / (size + q.size));
            if (gap > room) {
              room = gap;
              turn = angle;
            }
            if (room > 0.69) break;
          }
          const fx = a + reach * Math.cos(turn),
            fy = b + reach * Math.sin(turn);
          centres.push({ x: fx, y: fy, size });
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
  flush();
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
  line(
    c,
    [
      [383, 216],
      [385, 204],
    ],
    1.6,
    p.bark,
    0.88,
  );
  line(
    c,
    [
      [597, 41],
      [609, 65],
    ],
    2.4,
    p.bark,
    0.9,
  );
  line(
    c,
    [
      [700, 63],
      [708, 82],
    ],
    1.7,
    p.bark,
    0.91,
  );
  for (const flower of focal) draw(...flower);
  const tips = random(42);
  // Catch the pauses of the brush with small, uneven ink knots.
  for (const [x, y] of [
    [52, 340],
    [227, 266],
    [239, 250],
    [146, 319],
    [264, 179],
    [337, 196],
    [390, 129],
    [410, 82],
    [494, 64],
    [544, 95],
    [657, 92],
    [744, 137],
    [785, 155],
    [911, 125],
    [64, 552],
  ]) {
    const scale = x < 510 ? 1 : 0.64;
    for (let j = 0; j < 7; j++)
      dot(
        c,
        x + (tips() - 0.5) * 13,
        y + (tips() - 0.5) * 11,
        (1 + tips() * 2.7) * scale,
        (1 + tips() * 1.8) * scale,
        j % 4 ? p.ink : p.moss,
        0.76,
        tips() * 3,
      );
  }
  for (const [x, y, angle] of [
    [132, 132, -2.4],
    [739, 49, -1.1],
    [786, 157, 2.52],
    [446, 217, 0.28],
    [989, 97, -0.35],
    [328, 319, 0.3],
  ]) {
    for (let i = 0; i < 3; i++) leaf(c, p, tips, x, y, angle + (i - 1) * 0.5, 17 + tips() * 21);
  }
  yield c;
  settle(c, 71);
  flush();
  return { canvas: c.canvas, sources };
}
