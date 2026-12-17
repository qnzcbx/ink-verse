import { randomFor } from '../../brushes/geometry.js';
import {
  dot,
  drag,
  line,
  mark,
  path,
  pool,
  stroke,
  wash,
  type Ctx,
  type Paint,
  type Point,
  type Random,
} from './ink';

export function traveller(c: Ctx, p: Paint, r: Random) {
  pool(c, 1209, 748, 81, 14, p.shade, 0.71, -0.36);
  pool(c, 1232, 738, 29, 6, p.brush, 0.69, -0.15);
  // 一脚承重，另一脚已到门槛。披风向风的下游掀起。
  wash(
    c,
    r,
    [
      [1223, 696],
      [1260, 691],
      [1252, 722],
      [1244, 730],
      [1241, 736],
      [1233, 736],
      [1235, 719],
      [1226, 717],
    ],
    p.ink,
    0.98,
  );
  wash(
    c,
    r,
    [
      [1238, 722],
      [1247, 728],
      [1244, 738],
      [1232, 738],
    ],
    p.bark,
    0.89,
    1,
  );
  mark(
    c,
    r,
    [
      [1244, 708],
      [1240, 720],
      [1243, 727],
    ],
    3,
    p.dry,
    0.72,
  );
  wash(
    c,
    r,
    [
      [1240, 599],
      [1239, 587],
      [1243, 581],
      [1252, 581],
      [1256, 587],
      [1253, 596],
      [1255, 601],
    ],
    p.ink,
    0.99,
    0.7,
  );
  dot(c, 1247, 579, 4.5, 5.3, p.ink, 1, -0.46);
  line(
    c,
    [
      [1240, 579],
      [1251, 578],
    ],
    1.4,
    p.dry,
    0.95,
  );
  line(
    c,
    [
      [1250, 580],
      [1255, 585],
      [1256, 591],
    ],
    1.03,
    p.warm,
    0.88,
  );
  // 右手、袖口与衣褶。
  wash(
    c,
    r,
    [
      [1259, 608],
      [1269, 617],
      [1276, 646],
      [1270, 665],
      [1267, 677],
      [1260, 670],
      [1260, 640],
    ],
    p.bark,
    0.94,
  );
  wash(
    c,
    r,
    [
      [1236, 597],
      [1248, 592],
      [1259, 598],
      [1265, 608],
      [1269, 628],
      [1265, 656],
      [1260, 712],
      [1253, 707],
      [1249, 716],
      [1239, 713],
      [1234, 719],
      [1219, 713],
      [1214, 705],
      [1205, 710],
      [1209, 699],
      [1194, 695],
      [1190, 700],
      [1203, 681],
      [1211, 663],
      [1209, 650],
      [1219, 617],
      [1224, 605],
    ],
    p.coat,
    1,
    1.64,
  );
  const cloak: Point[] = [
    [1236, 597],
    [1257, 598],
    [1268, 620],
    [1264, 699],
    [1254, 714],
    [1213, 709],
    [1191, 696],
    [1212, 660],
    [1211, 639],
    [1220, 609],
  ];
  c.save();
  path(c, cloak);
  c.clip();
  for (let i = 0; i < 32; i++) {
    const x = 1218 + r() * 51,
      y = 599 + r() * 20,
      dx = (x - 1261) * 0.82;
    pool(c, x + dx * 0.51, y + 48, 7 + r() * 14, 48, i % 3 ? p.fold : p.ink, 0.44 * r(), -dx / 91);
    drag(c, r, x, y, dx, 87, 3 + r() * 7, i % 3 ? p.fold : p.ink, 0.48 * r());
  }
  pool(c, 1216, 690, 46, 34, p.light, 0.4);
  for (const [x, y, w] of [
    [1212, 667, 4],
    [1227, 632, 3],
    [1232, 682, 3],
    [1244, 706, 4],
    [1253, 679, 2],
  ]) {
    mark(
      c,
      r,
      [
        [x, y],
        [x + 8, y - 17],
        [x + 13, y - 37],
      ],
      w,
      p.ink,
      0.57,
    );
    mark(
      c,
      r,
      [
        [x + 4, y],
        [x + 12, y - 17],
        [x + 14, y - 26],
      ],
      1,
      p.light,
      0.48,
    );
  }
  c.restore();
  mark(
    c,
    r,
    [
      [1234, 598],
      [1244, 594],
      [1255, 596],
      [1264, 606],
    ],
    6,
    p.brush,
    0.86,
  );
  for (let j = 0; j < 27; j++) {
    const x = 1220 + r() * 46;
    dot(
      c,
      x,
      601 + Math.abs(x - 1241) * 0.46 + r() * 7,
      0.48 + r() * 1.82,
      1.22 * r(),
      p.snow,
      0.23 + 0.57 * r(),
      -0.41,
    );
  }
  for (let j = 0; j < 34; j++) {
    const x = 1197 + 61 * r();
    drag(c, r, x, 687 + 20 * r(), -4 - r() * 4, 11, 3, p.coat, 0.75);
  }
  const rim: Point[] = [
    [1249, 593],
    [1258, 597],
    [1266, 607],
    [1268, 620],
    [1275, 643],
  ];
  mark(c, r, rim, 2.1, p.warm, 0.82);
  line(c, rim, 0.91, p.lamp, 0.78);
  pool(c, 1264, 610, 9, 29, p.warm, 0.38, -0.35);
  line(
    c,
    [
      [1267, 660],
      [1264, 678],
      [1259, 703],
    ],
    1.18,
    p.warm,
    0.64,
  );
}

// 以入门处为消失点。步距与鞋印随景深一起放大，左右足不共用同一条弧线。
export function footprints(c: Ctx, p: Paint, x: number, y: number, s: number, run: number, rise: number) {
  const r = randomFor('snow:walk');
  const steps = Math.max(13, Math.round(30 * Math.sqrt(run / (760 * s))));
  const bearing = Math.atan2(rise, -run);
  for (let i = 0; i <= steps; i++) {
    const k = (i + 0.22 + r() * 0.55) / steps,
      t = 0.29 * k + 0.71 * k * k,
      side = i % 2 ? 1 : -1;
    const size = s * (0.34 + 0.76 * k),
      swing = side * (6 + 6 * r()) * size;
    const u = x - run * t + Math.sin(k * 17) * size * 6 + swing * Math.sin(bearing);
    const v =
      y + rise * (t + 0.028 * Math.sin(t * 6.28)) + size * (r() - 0.5) * 8 - swing * Math.cos(bearing);
    c.save();
    c.translate(u, v);
    c.rotate(bearing + side * 0.075 + r() * 0.11 - 0.06);
    c.scale(size * (0.72 + 0.46 * r()), size * (0.71 + 0.37 * r()));
    pool(c, 0, 1, 26, 7, p.shade, 0.39);
    const tip = 7 + r() * 6;
    const print: Point[] = [
      [-16, -1],
      [-11, -4],
      [-5, -4],
      [2, -2],
      [5, -4],
      [tip, -3],
      [tip + 2, 1],
      [tip, 4],
      [3, 4],
      [0, 2],
      [-9, 4],
      [-14, 3],
    ];
    wash(c, r, print, p.brush, 0.19 + r() * 0.31, 2.6);
    stroke(c, r, print.slice(1, 7), () => 3, p.snow, 0.85, 0.45);
    dot(c, -8, 1, 6, 2 + r() * 2, p.hill, 0.25, -0.15);
    for (let j = 0; j < 15; j++)
      dot(c, r() * 35 - 17, r() * 11 - 5, r() * 3, 1.7 * r(), j % 3 ? p.shade : p.white, r() * 0.47);
    c.restore();
  }
}
