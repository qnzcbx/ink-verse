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
  wash,
  type Ctx,
  type Paint,
  type Point,
  type Random,
} from './ink';
import { bough, sprig, grass, rock } from './grove';
import { traveller } from './traveller';

// 木料沿轴顺纹皴擦，朝灯的一侧吃到少许赭色。
function timber(c: Ctx, p: Paint, r: Random, a: Point, b: Point, w: number, lit = 0) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const len = Math.hypot(dx, dy),
    angle = Math.atan2(dy, dx);
  c.save();
  c.translate(...a);
  c.rotate(angle);
  wash(
    c,
    r,
    [
      [0, -w * 0.48],
      [len, -w * 0.53],
      [len, w * 0.45],
      [0, w * 0.54],
    ],
    p.bark,
    0.94,
    Math.min(1.9, w * 0.26),
  );
  for (let i = 0; i < 8; i++) {
    const y = w * (r() - 0.48),
      x = len * 0.27 * r();
    drag(c, r, x, y, len * 0.72, 0, Math.min(w * 0.4, 4), i % 3 ? p.plank : p.light, 0.73);
  }
  line(
    c,
    [
      [0, -0.41 * w],
      [len, -0.38 * w],
    ],
    1.1,
    p.ink,
    0.61,
  );
  if (lit)
    mark(
      c,
      r,
      [
        [2, w * 0.46],
        [len * 0.57, w * 0.45],
        [len, w * 0.41],
      ],
      Math.min(w * 0.32, 3),
      p.warm,
      lit,
    );
  c.restore();
}

function fence(c: Ctx, p: Paint, r: Random, x: number, end: number, side: number) {
  const h = (t: number) => 45 + 42 * t + Math.sin(5 * t) * 10;
  const ground = (t: number) => 703 + 21 * t;
  const xAt = (t: number) => x + (end - x) * t;
  const n = Math.ceil(Math.abs(end - x) / 15);
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = xAt(t) + r() * 9,
      b = ground(t) + 9 * r(),
      u = a + side * (r() - 0.45) * 14,
      v = b - h(t) - 24 * r();
    const w = 4 + 6 * r();
    timber(c, p, r, [u, v], [a, b], w);
    cap(
      c,
      r,
      p,
      [
        [u - w * 0.54, v + 3],
        [u + w * 0.51, v],
      ],
      3 + r() * 4,
    );
    if (r() < 0.63)
      mark(
        c,
        r,
        [
          [a, b - 12],
          [a + (r() - 0.56) * 14, b + 5],
        ],
        4,
        p.shade,
        0.74,
      );
  }
  for (let i = 0; i < 3; i++) {
    const rail: Point[] = [];
    for (let j = 0; j <= 10; j++) {
      const t = j / 10;
      rail.push([xAt(t), ground(t) - h(t) * [0.87, 0.63, 0.16][i] + r() * 6]);
    }
    mark(c, r, rail, i === 2 ? 5 : 7, p.bark, 0.88);
    cap(c, r, p, rail, i === 2 ? 3 : 6, 0.81);
  }
  for (let i = 0; i < 230; i++) {
    const t = r(),
      a = xAt(t),
      b = ground(t) - 6 + r() * 21;
    dot(c, a, b, 7 * r(), 2 + r() * 4, i % 4 ? p.snow : p.bark, 0.2 + 0.42 * r(), -0.46);
  }
}

function wall(c: Ctx, p: Paint, r: Random) {
  const plane: Point[] = [
    [1321, 510],
    [1770, 449],
    [1770, 720],
    [1324, 700],
  ];
  wash(c, r, plane, p.wall, 1);
  c.save();
  path(c, plane);
  c.clip();
  for (let i = 0; i < 310; i++) {
    const x = 1320 + r() * 440,
      y = 482 + r() * 220;
    pool(c, x, y, 5 + r() * 45, 8 + r() * 30, i % 3 ? p.shade : p.snow, r() * 0.23);
    if (i % 4 === 0) drag(c, r, x, y, 5, r() * 52, 4 + r() * 18, p.dry, r() * 0.39);
  }
  for (let j = 0; j < 52; j++) {
    const x = 1327 + r() * 400,
      y = 513 - (x - 1320) * 0.095;
    wash(
      c,
      r,
      [
        [x - 7, y],
        [x + 8, y],
        [x + r() * 4, y + 25 + r() * 39],
      ],
      p.ink,
      r() * 0.29,
    );
  }
  for (const x of [1369, 1631, 1712]) timber(c, p, r, [x, 487], [x + 2, 712], 9, 0.12);
  mark(
    c,
    r,
    [
      [1352, 593],
      [1359, 603],
      [1370, 601],
      [1376, 604],
      [1384, 603],
    ],
    2,
    p.dry,
    0.94,
  );
  for (let i = 0; i < 100; i++)
    dot(c, 1322 + 411 * r(), 648 + r() * 53, 4 + r() * 12, 5 + r() * 13, p.dry, r() * 0.48);
  c.restore();
  // 略有透视的木格窗，室内留一点炉色。
  wash(
    c,
    r,
    [
      [1479, 531],
      [1546, 526],
      [1545, 590],
      [1480, 594],
    ],
    p.ink,
    0.93,
  );
  pool(c, 1519, 583, 54, 36, p.warm, p.dark ? 0.49 : 0.29);
  for (let i = 0; i < 10; i++) {
    const x = 1481 + i * 7;
    timber(c, p, r, [x, 531 - i * 0.54], [x + 1, 594 - i * 0.42], i === 0 || i === 9 ? 6 : 2.5, 0.12);
  }
  for (const y of [530, 544, 580, 593])
    timber(c, p, r, [1477, y], [1548, y - 4], y === 530 || y === 593 ? 6 : 2);
  cap(
    c,
    r,
    p,
    [
      [1475, 595],
      [1521, 593],
      [1548, 591],
    ],
    3,
    0.68,
  );
}

function roof(c: Ctx, p: Paint, r: Random) {
  const eave: Point[] = [
    [1300, 522],
    [1364, 513],
    [1440, 511],
    [1510, 500],
    [1619, 491],
    [1764, 457],
  ];
  const ridge: Point[] = [
    [1357, 426],
    [1414, 424],
    [1484, 409],
    [1567, 396],
    [1641, 377],
    [1751, 339],
  ];
  timber(c, p, r, [1358, 435], [1759, 352], 15);
  const rim: Point[] = [
    [1300, 520],
    [1348, 486],
    [1383, 447],
    [1360, 431],
    ...ridge.slice(1),
    [1768, 480],
    ...eave.slice().reverse(),
  ];
  wash(c, r, rim, p.bark, 0.99, 5);
  for (let i = 0; i < 4; i++) {
    const x = 1345 + i * 94;
    pool(c, x, 524 - i * 10, 116, 43, p.ink, 0.61, -0.12);
  }
  mark(c, r, eave, 17, p.bark, 0.97);
  for (let i = 0; i < 63; i++) {
    const x = 1306 + i * 7 + r() * 3,
      y = 523 - 0.081 * (x - 1300) - 0.00014 * (x - 1380) ** 2 + r() * 4;
    const w = 5 + 6 * r(),
      d = 9 + r() * 13;
    mark(
      c,
      r,
      [
        [x + d, y - d * 1.24],
        [x, y],
      ],
      w,
      p.ink,
      0.9,
    );
    dot(c, x, y, w * 0.54, w * 0.34, p.bark, 0.98, -0.14);
    line(
      c,
      [
        [x - 4, y - 1],
        [x, y + 1],
        [x + 4, y - 2],
      ],
      1,
      p.light,
      0.56,
    );
  }
  const edge = broken(eave, r, 7, 5).map(
    ([x, y]) => [x, y - 10 - 5 * r() - 9 * noise(x / 16, 5, 19)] as Point,
  );
  const snow: Point[] = [
    [1305, 512],
    [1374, 442],
    [1358, 426],
    ...ridge.slice(1),
    [1768, 451],
    ...edge.reverse(),
  ];
  wash(c, r, snow, p.snow, 0.88, 4);
  c.save();
  path(c, snow);
  c.clip();
  for (let i = 0; i < 560; i++) {
    const x = 1309 + r() * 400,
      y = 355 + r() * 164;
    pool(c, x, y, 6 + r() * 41, 3 + 8 * r(), i % 3 ? p.shade : p.white, 0.16 * r(), -0.52);
    if (i % 3 === 0) drag(c, r, x, y, -21 * r(), 9 * r(), 4 + r() * 5, p.brush, r() * 0.26);
  }
  for (let i = 0; i < 38; i++) {
    const x = 1357 + 336 * r(),
      y = 427 - (x - 1360) * 0.14 + 22 * r() - Math.max(0, x - 1570) * 0.13;
    if (r() < 0.68)
      mark(
        c,
        r,
        [
          [x, y],
          [x + 12 * r(), y - 2],
          [x + 16, y - 5],
        ],
        2 + 6 * r(),
        p.brush,
        0.75,
      );
  }
  c.restore();
  cap(c, r, p, ridge, 8, 0.85);
  cap(c, r, p, edge, 5, 0.76);
  for (let j = 0; j < 54; j++) {
    const [x, y] = edge[Math.floor(r() * edge.length)];
    dot(c, x, y + 2, 3 + r() * 6, 1 + 3 * r(), j % 4 ? p.snow : p.dry, 0.65, -0.45);
  }
}

function entry(c: Ctx, p: Paint, r: Random) {
  // 门楣向院内消失，左扇向外半开。
  timber(c, p, r, [1184, 535], [1185, 717], 10, 0.27);
  timber(c, p, r, [1324, 503], [1325, 725], 15, 0.83);
  timber(c, p, r, [1181, 542], [1321, 518], 9, 0.68);
  timber(c, p, r, [1185, 572], [1205, 540], 5, 0.32);
  timber(c, p, r, [1320, 542], [1299, 519], 6, 0.54);
  const lintel: Point[] = [
    [1138, 537],
    [1171, 523],
    [1226, 513],
    [1271, 498],
    [1317, 488],
    [1354, 473],
  ];
  mark(c, r, lintel, 14, p.ink, 0.96);
  cap(c, r, p, lintel, 12);
  for (let i = 0; i < 30; i++) {
    const x = 1145 + r() * 164,
      y = 537 - (x - 1145) * 0.27;
    dot(c, x, y + 3, 4 + r() * 5, 2 + 3 * r(), i % 4 ? p.bark : p.light, 0.83, -0.33);
  }
  for (let j = 0; j < 8; j++) {
    const x = 1127 + j * 7.3,
      y = 578 + j * 0.68 + r() * 4,
      b = 725 - j * 1.3;
    timber(c, p, r, [x, y], [x + 1, b], j === 0 ? 11 : 7.2, 0.28);
    mark(
      c,
      r,
      [
        [x + 2, y + 6],
        [x + 3, y + 40],
        [x + 2, b - 7],
      ],
      0.89,
      p.light,
      0.65,
    );
    cap(
      c,
      r,
      p,
      [
        [x - 3, y],
        [x + 4, y + 1],
      ],
      4,
    );
  }
  for (const y of [595, 654, 707]) {
    const k = (650 - y) * 0.15;
    timber(c, p, r, [1132, y], [1181, y + k], 6, 0.27);
    cap(
      c,
      r,
      p,
      [
        [1133, y - 2],
        [1181, y + k - 2],
      ],
      2,
    );
    for (const x of [1136, 1176]) dot(c, x, y + ((x - 1132) * k) / 48, 1.9, 1.8, p.ink, 0.92);
  }
  line(
    c,
    [
      [1137, 649],
      [1142, 651],
      [1143, 659],
      [1138, 661],
      [1136, 656],
      [1137, 649],
    ],
    1.54,
    p.ink,
    0.86,
  );
  for (const x of [1126, 1183, 1324]) {
    for (let i = 0; i < 19; i++)
      dot(c, x + 21 * r() - 10, 720 + r() * 9, 4 * r(), 2 * r(), i % 3 ? p.earth : p.ink, 0.71);
  }
}

function lantern(c: Ctx, p: Paint, r: Random) {
  c.save();
  c.translate(1303, 562);
  line(
    c,
    [
      [0, -40],
      [0, -18],
    ],
    1.8,
    p.ink,
    0.99,
  );
  pool(c, 0, 0, 61, 66, p.warm, p.dark ? 0.39 : 0.28);
  wash(
    c,
    r,
    [
      [-9, -11],
      [-7, -15],
      [6, -15],
      [10, -10],
      [9, 4],
      [5, 10],
      [-8, 9],
      [-10, 1],
    ],
    p.lamp,
    1,
    0.8,
  );
  for (const x of [-8, -4, 4, 8])
    line(
      c,
      [
        [x * 0.62, -11],
        [x * 1.14, -4],
        [x * 1.1, 3],
        [x * 0.68, 9],
      ],
      0.9,
      p.dry,
      0.69,
    );
  for (const y of [-14, 10]) {
    mark(
      c,
      r,
      [
        [-9, y],
        [0, y - 1],
        [9, y],
      ],
      4,
      p.bark,
      0.92,
    );
    dot(c, 0, y, 5, 1.3, p.warm, 0.69);
  }
  wash(
    c,
    r,
    [
      [-11, -14],
      [0, -21],
      [11, -14],
    ],
    p.bark,
    0.93,
    0.56,
  );
  mark(
    c,
    r,
    [
      [0, 11],
      [0, 16],
      [1, 21],
    ],
    1.7,
    p.dry,
    0.94,
  );
  c.restore();
}

export function cottage(p: Paint) {
  return plate('village', [730, 115, 1060, 731], 1.65, (c, r) => {
    c.save();
    c.globalAlpha = 0.64;
    bough(c, p, r, [
      [1613, 438, 24],
      [1590, 362, 17],
      [1574, 329, 11],
      [1541, 304, 6],
      [1512, 286, 3],
      [1469, 282, 1.5],
      [1437, 269, 0.7],
    ]);
    bough(c, p, r, [
      [1587, 377, 15],
      [1604, 340, 11],
      [1629, 307, 5],
      [1661, 293, 3],
      [1687, 242, 1],
    ]);
    bough(c, p, r, [
      [1551, 314, 5],
      [1556, 274, 3],
      [1578, 248, 1.7],
      [1591, 229, 0.8],
    ]);
    bough(c, p, r, [
      [1607, 339, 7],
      [1599, 293, 3],
      [1602, 263, 1.3],
      [1622, 240, 0.74],
    ]);
    for (let j = 0; j < 14; j++) {
      const x = 1513 + r() * 180,
        y = 408 + r() * 22 - (x - 1513) * 0.185;
      sprig(c, p, r, x, y, -2.3 + r() * 1.3, 56 + r() * 94, 1.4 + r() * 2.4);
    }
    c.restore();
    for (let i = 0; i < 72; i++) {
      const x = 761 + r() * 931,
        y = 695 + r() * 36;
      if (x > 1123 && x < 1340) continue;
      grass(c, p, r, x, y, 4 + r() * 24);
    }
    pool(c, 1390, 719, 479, 48, p.shade, 0.57);
    pool(c, 1042, 716, 281, 32, p.shade, 0.45, -0.014);
    wall(c, p, r);
    entry(c, p, r);
    roof(c, p, r);
    pool(c, 1301, 567, 109, 116, p.warm, p.dark ? 0.36 : 0.18);
    pool(c, 1328, 573, 18, 62, p.lamp, 0.37);
    pool(c, 1261, 721, 161, 32, p.warm, p.dark ? 0.68 : 0.33, -0.093);
    pool(c, 1281, 718, 95, 18, p.lamp, p.dark ? 0.56 : 0.51, -0.11);
    pool(c, 1212, 736, 137, 28, p.lamp, 0.33, -0.21);
    lantern(c, p, r);
    for (const [x, y] of [
      [872, 705],
      [952, 710],
      [1004, 698],
      [1076, 702],
      [1491, 718],
      [1541, 709],
      [1595, 711],
    ])
      sprig(c, p, r, x, y, -1.4 + r() * 0.4, 58 + r() * 72, 3.6);
    fence(c, p, r, 869, 1124, 1);
    fence(c, p, r, 1745, 1333, -1);
    for (let i = 0; i < 25; i++) {
      const x = 1404 + r() * 315;
      grass(c, p, r, x, 724 + 17 * r(), 14 + r() * 42);
    }
    for (const [x, y, w, h] of [
      [1471, 747, 94, 48],
      [1434, 748, 49, 26],
      [1520, 750, 43, 19],
      [1601, 753, 69, 29],
    ])
      rock(c, p, r, x, y, w, h);
    traveller(c, p, r);
  });
}
