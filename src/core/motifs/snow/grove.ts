import { noise } from '../../brushes/geometry.js';
import {
  broken,
  cap,
  dot,
  drag,
  line,
  mark,
  path,
  plate,
  pool,
  stroke,
  wash,
  type Ctx,
  type Point,
  type Paint,
  type Random,
} from './ink';

// 手定老枝的转折与收锋；幼梢从外侧择节抽出，不做等距二叉分枝。
export function sprig(
  c: Ctx,
  p: Paint,
  r: Random,
  x: number,
  y: number,
  angle: number,
  len: number,
  w: number,
) {
  const pts: Point[] = [[x, y]];
  for (let i = 0; i < 7; i++) {
    const old = angle;
    angle += (r() - 0.5) * 0.99;
    const d = (0.07 + 0.124 * r()) * len;
    x += Math.cos(angle) * d;
    y += Math.sin(angle) * d;
    pts.push([x, y]);
    if (i > 0 && i < 6 && r() < 0.66) {
      const side = old + (r() < 0.5 ? -1 : 1) * (0.47 + r() * 0.84);
      const a = x + Math.cos(side) * d * 1.7,
        b = y + Math.sin(side) * d * 1.7;
      const u = a + Math.cos(side - 0.28) * d,
        v = b + Math.sin(side - 0.28) * d;
      mark(
        c,
        r,
        [
          [x, y],
          [a, b],
          [u, v],
        ],
        Math.max(0.48, w * (0.52 - i * 0.05)),
        p.ink,
        0.78,
      );
      dot(c, a, b, w * 0.41, w * 0.6, p.bark, 0.73, side);
      if (r() < 0.49)
        line(
          c,
          [
            [a, b],
            [a + Math.cos(side + 0.82) * d, b + Math.sin(side + 0.82) * d],
          ],
          0.61,
          p.bark,
          0.76,
        );
    }
  }
  stroke(c, r, pts, (t) => w * 1.7 * (1 - t) + 0.45, p.ink, 0.87, 0.27);
  line(c, pts, w * 0.37, p.ink, 0.79);
}

type Knot = [number, number, number];
export function bough(c: Ctx, p: Paint, r: Random, knots: Knot[]) {
  for (let j = 1; j < knots.length; j++) {
    const [x, y, w] = knots[j - 1],
      [u, v, z] = knots[j];
    const len = Math.hypot(u - x, v - y),
      angle = Math.atan2(v - y, u - x);
    const axis = broken(
      [
        [x, y],
        [u, v],
      ],
      r,
      Math.min(4.5, w * 0.32),
      3,
    );
    const radius = (t: number) => ((1 - t) * w + t * z) * (0.96 + 0.17 * Math.cos(t * 6.28));
    stroke(c, r, axis, (t) => radius(t) * 1.32, p.ink, 0.96, 0.24);
    stroke(c, r, axis, (t) => radius(t) * 0.92, p.dry, 0.63, 0.43);
    line(c, axis, Math.min(w, z) * 0.45, p.bark, 0.89);
    dot(c, x, y, w * 0.48, w * 0.35, p.ink, 0.59, angle);
    for (let n = 0; n < w * 0.85; n++) {
      const t = r(),
        d = radius(t) * (r() - 0.5);
      const a = x + (u - x) * t + Math.sin(angle) * d,
        b = y + (v - y) * t - Math.cos(angle) * d;
      const k = Math.min(0.63, 21 / len) * r();
      drag(c, r, a, b, (u - x) * k, (v - y) * k, Math.min(5, w / 4), n % 3 ? p.ink : p.light, 0.81 * r());
      if (n % 3 === 0) dot(c, a, b, 1 + r() * 3, 1 + r() * 2, p.ink, 0.71, angle);
    }
    if (w > 3 && Math.abs(u - x) > 0.15 * len && (w > 11 || r() < 0.86)) {
      const side = u > x ? 1 : -1;
      const shelf: Point[] = axis.map(([a, b], i) => {
        const d = radius(i / (axis.length - 1)) * 0.42 * side;
        return [a + d * Math.sin(angle), b - d * Math.cos(angle)];
      });
      cap(
        c,
        r,
        p,
        shelf.slice(0, Math.max(2, Math.round(shelf.length * (0.54 + r() * 0.46)))),
        Math.min(13, 1.4 + w * 0.32),
        0.84,
      );
    }
    if (w < 8 && j > 1 && r() < 0.83)
      sprig(
        c,
        p,
        r,
        x,
        y,
        angle + (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.94),
        20 + r() * 61,
        1 + r() * 1.6,
      );
  }
  const [x, y] = knots[knots.length - 1],
    [u, v] = knots[knots.length - 2];
  sprig(c, p, r, x, y, Math.atan2(y - v, x - u), 29 + r() * 53, 1);
}

export function rock(c: Ctx, p: Paint, r: Random, x: number, y: number, w: number, h: number) {
  c.save();
  c.translate(x, y);
  pool(c, 0, 0, w * 1.26, h * 0.32, p.shade, 0.53, -0.03);
  const shape: Point[] = [
    [-0.58, 0],
    [-0.51, -0.46],
    [-0.35, -0.72],
    [-0.11, -0.96],
    [0.16, -0.9],
    [0.39, -0.64],
    [0.54, -0.14],
    [0.43, 0.03],
    [0.21, -0.06],
    [-0.08, 0.09],
  ];
  const rim = broken(
    shape.map(([a, b]) => [a * w, (b + r() * 0.13) * h]),
    r,
    Math.min(w * 0.12, 9),
    4,
  );
  wash(c, r, rim, p.brush, 0.91, 1.5);
  c.save();
  path(c, rim);
  c.clip();
  for (let i = 0; i < 56; i++) {
    const a = (r() - 0.5) * w,
      b = -r() * h;
    const pigment = i % 3 ? p.ink : p.light;
    pool(c, a, b, w * (0.07 + 0.27 * r()), h * 0.22, pigment, 0.22 + 0.45 * r(), -0.74);
    drag(c, r, a, b, -0.08 * w, 0.14 * h, 0.13 * h, pigment, r() * 0.9);
  }
  for (let i = 0; i < 6; i++) {
    const a = (r() - 0.5) * w,
      b = -r() * h;
    mark(
      c,
      r,
      [
        [a, b],
        [a - w * 0.05, b + h * 0.12],
        [a - w * 0.03, b + h * 0.17],
        [a - w * 0.15, b + h * 0.29],
      ],
      0.04 * h,
      p.ink,
      0.76,
    );
  }
  c.restore();
  const cover: Point[] = [
    [-0.61, -0.48],
    [-0.47, -0.71],
    [-0.19, -0.95],
    [-0.04, -1],
    [0.19, -0.91],
    [0.4, -0.66],
    [0.44, -0.47],
    [0.28, -0.57],
    [0.19, -0.55],
    [0.05, -0.7],
    [-0.17, -0.53],
    [-0.24, -0.44],
    [-0.34, -0.52],
  ];
  wash(
    c,
    r,
    cover.map(([a, b]) => [a * w, (b + 0.12 * r()) * h]),
    p.snow,
    0.9,
    Math.min(9, h * 0.086),
  );
  for (let i = 0; i < 46; i++) {
    const a = (r() - 0.5) * w,
      b = -h * (0.37 + 0.48 * r());
    pool(c, a, b, w * 0.16, h * 0.12, i % 4 ? p.shade : p.white, r() * 0.27, -0.66);
    drag(c, r, a, b, -0.15 * w, 0.08 * h, 0.095 * h, p.shade, 0.33 * r());
  }
  for (let i = 0; i < 38; i++) {
    const a = (r() - 0.5) * w,
      b = -h * (0.12 + 0.8 * r());
    dot(
      c,
      a,
      b,
      w * 0.054 * r(),
      h * 0.048 * r(),
      i % 4 ? p.snow : p.bark,
      0.24 + r() * 0.55,
      r() - 0.58,
    );
  }
  pool(c, 0, h * 0.045, w * 0.89, h * 0.26, p.earth, 0.87);
  c.restore();
}

export function grass(c: Ctx, p: Paint, r: Random, x: number, y: number, h: number) {
  for (let i = 0; i < 7; i++) {
    const w = h * (r() - 0.5) * 1.55,
      u = h * (0.19 + 0.8 * r());
    const a = x + w,
      b = y - u;
    mark(
      c,
      r,
      [
        [x + 6 * r(), y],
        [x + w * 0.26, y - u * 0.52],
        [a, b],
      ],
      0.47 + 1.7 * r(),
      p.bark,
      0.68,
    );
    if (i % 2 === 0) dot(c, a, b, 1.4 * r(), 3 * r(), p.bark, 0.85, Math.atan2(w, u));
  }
}

export function grove(p: Paint) {
  return plate('tree', [-70, 66, 720, 956], 1.42, (c, r) => {
    const paths: Knot[][] = [
      [
        [-20, 785, 69],
        [35, 701, 53],
        [73, 644, 38],
        [65, 615, 47],
        [44, 563, 32],
        [36, 538, 26],
        [52, 484, 23],
        [99, 446, 19],
        [142, 431, 15],
        [163, 390, 12],
        [217, 358, 7],
        [264, 347, 6],
        [295, 322, 4],
        [326, 307, 3],
        [372, 299, 1.8],
        [420, 286, 1],
      ],
      [
        [40, 577, 24],
        [8, 522, 15],
        [-6, 477, 10],
        [-26, 421, 6],
        [-11, 393, 3],
        [1, 359, 1],
      ],
      [
        [15, 531, 13],
        [25, 455, 8],
        [15, 413, 5],
        [34, 398, 3],
        [64, 351, 1.8],
        [103, 327, 1],
      ],
      [
        [23, 457, 6],
        [61, 421, 3],
        [98, 413, 2],
        [124, 377, 0.7],
      ],
      [
        [145, 427, 12],
        [158, 354, 8],
        [170, 335, 7],
        [200, 307, 6],
        [195, 267, 4],
        [218, 242, 2],
        [273, 232, 1.4],
        [303, 214, 0.7],
      ],
      [
        [198, 287, 3],
        [207, 241, 2],
        [189, 213, 1],
        [185, 166, 0.55],
      ],
      [
        [161, 383, 5],
        [202, 368, 3],
        [257, 332, 1],
        [270, 307, 0.55],
      ],
      [
        [253, 350, 4],
        [291, 345, 3],
        [322, 360, 1.8],
        [363, 343, 1],
      ],
      [
        [367, 300, 2],
        [405, 316, 1.7],
        [452, 330, 1.1],
        [486, 326, 0.6],
      ],
      [
        [59, 671, 9],
        [106, 640, 5],
        [120, 593, 2.2],
        [110, 562, 1],
        [140, 528, 0.7],
      ],
      [
        [29, 727, 11],
        [81, 744, 7],
        [143, 718, 4],
        [175, 676, 1.6],
        [226, 654, 0.6],
      ],
    ];
    for (const points of paths) bough(c, p, r, points);
    for (const [x, y, dir, h, w] of [
      [22, 529, -1.92, 143, 3],
      [43, 545, -0.84, 86, 2],
      [170, 335, -2, 67, 2],
      [96, 450, -0.47, 130, 2],
      [132, 723, -0.66, 137, 2],
      [7, 743, -1.6, 121, 3],
      [213, 852, -1.04, 141, 3],
      [204, 849, -0.77, 139, 3],
      [280, 866, -0.65, 101, 2],
      [418, 899, -0.74, 83, 2],
    ])
      sprig(c, p, r, x, y, dir, h, w);
    cap(
      c,
      r,
      p,
      [
        [52, 475],
        [69, 463],
        [90, 444],
        [116, 437],
        [134, 426],
      ],
      7,
      0.7,
    );
    cap(
      c,
      r,
      p,
      [
        [145, 394],
        [161, 393],
        [171, 381],
        [204, 369],
      ],
      5,
      0.68,
    );
    for (let j = 0; j < 18; j++) {
      const x = 132 + 270 * r(),
        y = 796 + 86 * r();
      sprig(c, p, r, x, y, -0.91 + r() * 0.54, 34 + r() * 51, 1.3);
    }
    for (let j = 0; j < 26; j++) {
      const a = 8 + r() * 445,
        b = 731 + Math.sqrt(a) * 7 + noise(j, 0, 4) * 19;
      grass(c, p, r, a, b, 9 + r() * 32);
    }
    for (const spec of [
      [34, 814, 171, 94],
      [100, 870, 243, 143],
      [-17, 857, 167, 72],
      [136, 886, 119, 81],
      [291, 903, 148, 63],
      [77, 887, 67, 39],
      [340, 912, 62, 38],
    ] as [number, number, number, number][])
      rock(c, p, r, ...spec);
    for (let i = 0; i < 180; i++) {
      const x = r() * 423,
        y = 870 + 39 * noise(x / 129, 1, 8) + r() * 20;
      dot(c, x, y, 1 + r() * 12, 1 + r() * 5, i % 3 ? p.dry : p.ink, 0.39 * r(), r() - 0.51);
    }
    for (let i = 0; i < 7; i++) pool(c, r() * 400, 915, 120, 27, p.earth, 0.55);
  });
}
