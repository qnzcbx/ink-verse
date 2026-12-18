import {
  paintSeries,
  broken,
  dot,
  drag,
  fill,
  grain,
  line,
  mottled,
  opaque,
  path,
  pool,
  trace,
  type Ctx,
  type Paint,
  type Point,
  type Random,
} from './ink';
import { smooth } from '../../brushes/geometry.js';

// 近侧翅的静栖投影。中室在前缘下方闭合，径脉由中室前方分叉。
const fore: Point[] = [
  [1027, 600],
  [1014, 555],
  [1055, 486],
  [1110, 455],
  [1128, 445],
  [1152, 444],
  [1149, 452],
  [1163, 454],
  [1145, 463],
  [1154, 467],
  [1160, 471],
  [1144, 477],
  [1153, 483],
  [1157, 486],
  [1142, 493],
  [1155, 501],
  [1153, 508],
  [1166, 509],
  [1163, 522],
  [1162, 547],
  [1092, 587],
  [1027, 600],
];
const hind: Point[] = [
  [1036, 604],
  [1046, 548],
  [1111, 489],
  [1156, 506],
  [1162, 510],
  [1176, 509],
  [1171, 515],
  [1165, 526],
  [1193, 530],
  [1184, 536],
  [1176, 543],
  [1191, 548],
  [1181, 556],
  [1173, 562],
  [1189, 571],
  [1176, 580],
  [1168, 585],
  [1176, 597],
  [1162, 600],
  [1154, 601],
  [1155, 613],
  [1142, 615],
  [1095, 632],
  [1057, 615],
  [1036, 604],
];
const foreVeins: Point[][] = [
  [
    [1029, 599],
    [1020, 542],
    [1082, 465],
    [1152, 453],
  ],
  [
    [1030, 596],
    [1020, 550],
    [1067, 499],
    [1086, 490],
    [1113, 476],
    [1144, 465],
    [1155, 467],
  ],
  [
    [1086, 490],
    [1106, 476],
    [1131, 463],
    [1155, 457],
  ],
  [
    [1030, 596],
    [1031, 558],
    [1060, 538],
    [1085, 529],
    [1094, 513],
    [1091, 504],
    [1086, 490],
  ],
  [
    [1090, 504],
    [1111, 493],
    [1137, 482],
    [1152, 484],
  ],
  [
    [1091, 511],
    [1117, 492],
    [1144, 499],
    [1155, 502],
  ],
  [
    [1085, 529],
    [1106, 511],
    [1147, 524],
    [1162, 518],
  ],
  [
    [1058, 544],
    [1093, 529],
    [1127, 541],
    [1157, 535],
  ],
  [
    [1030, 597],
    [1052, 553],
    [1102, 555],
    [1143, 549],
  ],
];
const hindVeins: Point[][] = [
  [
    [1038, 602],
    [1053, 559],
    [1117, 504],
    [1170, 514],
  ],
  [
    [1039, 602],
    [1057, 557],
    [1100, 545],
    [1115, 541],
    [1132, 538],
    [1167, 526],
    [1185, 533],
  ],
  [
    [1115, 541],
    [1114, 531],
    [1111, 526],
    [1107, 523],
  ],
  [
    [1040, 603],
    [1071, 548],
    [1110, 569],
    [1115, 541],
  ],
  [
    [1111, 549],
    [1130, 553],
    [1163, 549],
    [1185, 554],
  ],
  [
    [1102, 555],
    [1128, 554],
    [1157, 570],
    [1179, 577],
  ],
  [
    [1089, 560],
    [1132, 567],
    [1136, 591],
    [1164, 598],
  ],
  [
    [1039, 603],
    [1067, 563],
    [1127, 595],
    [1142, 615],
  ],
  [
    [1039, 603],
    [1096, 582],
    [1095, 609],
    [1122, 618],
  ],
];
function feather(c: Ctx, r: Random, p: Paint, back: boolean, far: boolean) {
  const edge = grain(trace(back ? hind : fore, 0.86), r, 0.45);
  const veins = back ? hindVeins : foreVeins;
  path(c, edge);
  fill(c, p.cocoa);
  c.save();
  c.clip();
  const wash = (x: number, y: number, w: number, h: number, color: string, a: number, turn = 0) =>
    pool(c, x, y, w, h, color, a, turn);
  wash(1119, 514, 105, 142, p.clay, 0.94, -0.6);
  wash(1070, 557, 34, 86, p.wing, 0.86, 0.57);
  wash(1120, back ? 553 : 489, 80, 30, back ? p.ivory : p.cocoa, 0.84, -0.68);
  for (let i = 0; i < 165; i++) {
    const x = 1017 + r() * 166,
      y = 444 + r() * 167;
    drag(
      c,
      r,
      x,
      y,
      12 + r() * 26,
      -(8 + 26 * r()),
      2 + 10 * r(),
      i % 3 ? p.cocoa : p.ivory,
      0.09 + 0.16 * r(),
    );
  }
  const patch = (
    x: number,
    y: number,
    w: number,
    h: number,
    a: number,
    color: string,
    opacity: number,
  ) => {
    const pts: Point[] = [];
    for (let j = 0; j <= 36; j++) {
      const t = (j * Math.PI) / 18,
        u = w * Math.cos(t) * (0.85 + r() * 0.26),
        v = h * Math.sin(t) * (0.78 + r() * 0.28);
      pts.push([x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]);
    }
    path(c, pts);
    fill(c, color, opacity);
    broken(c, r, pts, p.wing, 0.7, 0.46);
  };
  if (!back) {
    for (const [x, y, w, h] of [
      [1059, 505, 11, 2.5],
      [1068, 502, 17, 4],
      [1080, 499, 13, 4.8],
      [1093, 508, 12, 3.2],
      [1124, 459, 9, 3],
      [1132, 475, 8, 2.5],
    ])
      patch(x, y, w, h, -0.79, p.ivory, far ? 0.72 : 0.96);
    for (const [x, y, w, h] of [
      [1050, 546, 16, 6],
      [1060, 523, 15, 6],
      [1099, 482, 13, 4],
      [1112, 475, 8, 5],
      [1110, 505, 8, 4],
    ])
      patch(x, y, w, h, -0.83, p.cocoa, 0.53);
    for (let j = 0; j < 5; j++) {
      const y = 453 + j * 12,
        x = 1147 + Math.sin(j) * 2;
      patch(x - 4, y + 3, 3.4, 2.1, -0.7, p.ivory, 0.85);
      patch(x, y + 5, 2.6, 4.2, -0.2, p.cocoa, 0.8);
    }
  } else {
    wash(1124, 530, 71, 34, p.slate, 0.63, -0.27);
    for (const [x, y, w, h] of [
      [1084, 544, 10, 4],
      [1125, 513, 11, 5],
      [1144, 527, 10, 5],
      [1155, 543, 8, 6],
      [1160, 562, 8, 6],
      [1155, 581, 9, 5],
      [1144, 597, 7, 4],
    ]) {
      patch(x - 3, y, w * 1.55, h * 1.6, -0.59, p.slate, 0.66);
      patch(x, y, w, h, -0.62, p.ink, 0.89);
      patch(x + 4, y + 4, w * 0.74, h * 0.68, 0.21, p.ink, 0.9);
      patch(x - 7, y + 5, 3, 1.65, -0.3, p.ivory, 0.7);
    }
  }
  // 断续的双层缘带，在波状外缘内露出几弯浅色月斑。
  const rim = edge.slice(Math.floor(edge.length * 0.39), Math.floor(edge.length * 0.68));
  for (const [d, w, col] of [
    [8, 9, p.cocoa],
    [6, 3, p.ivory],
    [3, 3, p.ink],
  ] as const) {
    const strip: Point[] = rim.map(([x, y]) => [x - d, y + d * 0.35]);
    line(c, strip, w, col, 0.39);
    broken(c, r, strip, col, w, 0.95);
  }
  for (const v of veins) {
    const axis = trace(v, 1.7);
    line(c, axis, 2, p.ivory, 0.35);
    line(c, axis, 0.87, p.ink, 0.68);
    broken(c, r, axis, p.ink, 1.07, 0.49);
  }
  path(c, edge);
  fill(c, far ? p.cocoa : p.ivory, far ? 0.1 : 0.09);
  mottled(c, r, 1016, 442, 173, 180, 9100, [p.ink, p.ivory, p.clay], 1.06, 0.41);
  c.restore();
  line(c, edge, 1.54, p.ink, 0.83);
  broken(c, r, edge, p.cocoa, 2.48, 0.81);
}
const axis = 0.49;
// 以胸腹轴为纵向基向量，翅展方向在垂直截面内转动。斜视下第三轴同时投影到纵、横两个方向。
export function wingMatrix(far: boolean, hindwing: boolean, open: number) {
  const sign = far ? -1 : 1;
  const start = far ? -0.215 : 0.165;
  const end = start + sign * open * (far ? 0.98 : 0.65) * (hindwing ? 0.91 : 1);
  const u = (a: number) => Math.cos(a) - 0.13 * Math.sin(a);
  const scale = u(end) / u(start);
  const shear = 0.47 * (Math.sin(end) - Math.sin(start) * scale);
  const x = (hindwing ? 1036 : 1027) - (far ? 2 : 0),
    y = (hindwing ? 603 : 599) - (far ? 2 : 0);
  const mount = far ? (hindwing ? -10 : -13) : 0;
  return new DOMMatrix()
    .translate(x, y)
    .rotate((axis * 180) / Math.PI)
    .multiply(new DOMMatrix([1, 0, -shear, scale, 0, 0]))
    .rotate((-axis * 180) / Math.PI)
    .rotate(mount)
    .scale(far ? 1.045 : 1)
    .translate(hindwing ? -1036 : -1027, hindwing ? -604 : -600);
}
export function wings(p: Paint, signal: AbortSignal) {
  return paintSeries(
    signal,
    [
      [true, false],
      [true, true],
      [false, false],
      [false, true],
    ],
    ([far, back]) => {
      const img = opaque(
        (far ? 'far' : 'near') + (back ? 'hind' : 'fore'),
        1009,
        435,
        191,
        196,
        (c, r) => feather(c, r, p, back, far),
      );
      const shape = new Path2D();
      for (const [x, y] of trace(back ? hind : fore)) shape.lineTo(x, y);
      return {
        far,
        matrix: (open: number) => wingMatrix(far, back, open),
        draw(c: Ctx, m: DOMMatrix) {
          c.save();
          c.transform(m.a, m.b, m.c, m.d, m.e, m.f);
          img(c, 0, 0);
          c.restore();
        },
        hit(c: Ctx, m: DOMMatrix, x: number, y: number) {
          const pt = m.inverse().transformPoint({ x, y });
          return c.isPointInPath(shape, pt.x, pt.y);
        },
      };
    },
  );
}
export const unfold = (phase: number) => smooth(phase / 0.39) - smooth((phase - 0.57) / 0.43);
