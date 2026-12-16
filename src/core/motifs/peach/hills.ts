import { drag, fill, line, path, pool, random, type Ctx, type Paint, type Point, type Random } from './brush';
import { broken, cleave, fleck } from './stoneInk';

// Keep the pale paper visible between individual shoulders and in the folds
// of the mountain. Each run follows a different direction of descent.
function mass(c: Ctx, r: Random, ink: string, top: Point[], foot: number, load: number, lean: number) {
  const rim = broken(top, r, 4.5);
  const high = Math.min(...top.map((v) => v[1]));
  const [left] = top[0],
    [right] = top.at(-1)!;
  const wash = c.createLinearGradient(0, high, 0, foot);
  wash.addColorStop(0, ink + 'c3');
  wash.addColorStop(0.48, ink + '56');
  wash.addColorStop(1, ink + '00');
  c.save();
  path(c, [...rim, [right, foot], [left, foot]]);
  fill(c, wash, load * 0.39);
  c.clip();
  for (let i = 0; i < rim.length;) {
    const [x, y] = rim[i];
    c.globalAlpha = Math.min(1, i / 36, (rim.length - i) / 32);
    const height = (foot - y) * (0.22 + r() * 0.58);
    const turn = lean + (r() - 0.5) * 0.74;
    const width = 9 + r() * 27;
    pool(c, x, y + 6, width, height * 0.83, ink, load * (0.065 + r() * 0.19), turn);
    for (let k = 0; k < 2; k++) {
      const a = x + (r() - 0.5) * width,
        b = y + r() * height * 0.36;
      drag(c, r, a, b, -Math.sin(turn) * height * 0.47, height * 0.41, width * 0.63, ink, load * 0.135);
      fleck(c, r, a, b, 23, 2 + r() * 2, ink, load * 0.25);
    }
    i += 3 + Math.floor(r() * 9);
  }
  c.restore();
  for (let i = 3; i < rim.length - 3; i += 3 + Math.floor(r() * 10)) {
    const [x, y] = rim[i];
    if (r() > 0.45) fleck(c, r, x, y, 22, 1 + r() * 2.7, ink, load * 0.69);
    if (r() < 0.45) line(c, rim.slice(i, i + 6), 0.6 + r(), ink, load * 0.74);
  }
}

// Scattered pine silhouettes and broadleaf clumps share a sloping foot.
function copse(c: Ctx, r: Random, ink: string, x: number, y: number, h: number, pine: boolean) {
  const u = x + (r() - 0.5) * h * 0.12,
    v = y - h;
  const elbow: Point = [x + 0.24 * (u - x), y - h * 0.46];
  line(c, [[x, y], elbow, [u, v]], h * 0.035, ink, 0.62);
  if (pine) {
    for (let i = 0; i < 12; i++) {
      const t = i / 15,
        a = u + (x - u) * t,
        b = v + t * h;
      const dx = h * (i % 2 ? -1 : 1) * (0.052 + t * 0.38) * (0.75 + r() * 0.6);
      line(
        c,
        [
          [a, b],
          [a + dx * 0.61, b + 2],
          [a + dx, b - 1],
        ],
        0.77,
        ink,
        0.77,
      );
      drag(c, r, a, b, dx, -2, 4, ink, 0.72);
      fleck(c, r, a + dx * 0.74, b - 1, Math.abs(dx) + 4, h * 0.041, ink, 0.76);
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const a = u + (r() - 0.5) * h * 0.96,
        b = v + r() * h * 0.41;
      line(c, [elbow, [a, b]], 1.07, ink, 0.52);
      pool(c, a, b, h * 0.43, h * 0.32, ink, 0.56);
      fleck(c, r, a, b, h * 0.48, 1 + h * 0.082, ink, 0.64);
    }
  }
}

export function* hills(c: Ctx, p: Paint) {
  const r = random(895);
  const ink = p.dark ? '#a09e98' : '#736f6a';
  const mist = (x: number, y: number, w: number, h: number, a: number, turn = -0.27) => {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    pool(c, x, y, w, h, ink, a, turn);
    c.restore();
  };
  // A shallow saddle behind the stream, and two ridges receding to the left.
  mass(
    c,
    r,
    ink,
    [
      [362, 738],
      [478, 700],
      [537, 681],
      [567, 687],
      [589, 701],
      [629, 711],
      [690, 726],
      [793, 719],
      [879, 746],
    ],
    788,
    0.12,
    0.83,
  );
  mass(
    c,
    r,
    ink,
    [
      [567, 651],
      [640, 615],
      [706, 590],
      [757, 601],
      [805, 621],
      [856, 634],
      [894, 640],
    ],
    715,
    0.083,
    0.66,
  );
  mass(
    c,
    r,
    ink,
    [
      [685, 685],
      [768, 617],
      [825, 607],
      [884, 587],
      [912, 571],
      [954, 564],
      [993, 574],
      [1038, 593],
      [1107, 621],
      [1150, 656],
    ],
    721,
    0.143,
    0.84,
  );
  mist(682, 685, 99, 50, 1);
  mist(525, 643, 170, 46, 1);
  mist(830, 662, 211, 52, 0.91);
  yield;
  mass(
    c,
    r,
    ink,
    [
      [953, 642],
      [1014, 598],
      [1072, 576],
      [1113, 565],
      [1145, 548],
      [1180, 562],
      [1224, 541],
      [1292, 563],
      [1386, 643],
    ],
    687,
    0.16,
    0.71,
  );
  mass(
    c,
    r,
    ink,
    [
      [1164, 599],
      [1255, 547],
      [1291, 511],
      [1322, 474],
      [1357, 470],
      [1392, 502],
      [1438, 564],
    ],
    628,
    0.17,
    0.59,
  );
  mist(1240, 589, 224, 63, 0.88);
  yield;
  // Upper summit falls away to the right. A second, steeper spur below it
  // carries the strongest ink and the light seam under the main shoulder.
  mass(
    c,
    r,
    ink,
    [
      [1286, 586],
      [1346, 506],
      [1362, 447],
      [1387, 426],
      [1418, 412],
      [1432, 390],
      [1465, 378],
      [1495, 386],
      [1520, 406],
      [1543, 441],
      [1604, 493],
      [1730, 589],
    ],
    615,
    0.25,
    0.49,
  );
  mist(1540, 428, 104, 68, 0.99, 0.32);
  mass(
    c,
    r,
    ink,
    [
      [1275, 609],
      [1321, 553],
      [1358, 510],
      [1382, 429],
      [1413, 412],
      [1444, 423],
      [1471, 429],
      [1529, 468],
      [1586, 484],
      [1628, 529],
      [1680, 593],
    ],
    631,
    0.228,
    0.63,
  );
  for (const [lip, dx, dy, tone] of [
    [
      [
        [1340, 546],
        [1362, 478],
        [1374, 443],
        [1396, 425],
        [1411, 423],
      ],
      -24,
      77,
      0.31,
    ],
    [
      [
        [1370, 529],
        [1394, 465],
        [1421, 429],
        [1441, 427],
      ],
      -27,
      87,
      0.34,
    ],
    [
      [
        [1396, 536],
        [1419, 485],
        [1458, 445],
        [1472, 455],
      ],
      -32,
      73,
      0.19,
    ],
    [
      [
        [1433, 435],
        [1450, 431],
        [1492, 456],
        [1514, 457],
      ],
      -22,
      39,
      0.24,
    ],
    [
      [
        [1470, 484],
        [1498, 463],
        [1530, 478],
        [1567, 480],
      ],
      -51,
      58,
      0.22,
    ],
    [
      [
        [1337, 560],
        [1372, 542],
        [1394, 523],
      ],
      -22,
      39,
      0.19,
    ],
  ] as [Point[], number, number, number][]) {
    cleave(c, r, ink, lip, dx, dy, tone);
  }
  for (const [x, y] of [
    [1353, 516],
    [1374, 447],
    [1389, 428],
    [1423, 409],
    [1456, 384],
    [1450, 431],
    [1487, 446],
    [1506, 460],
    [1398, 519],
    [1364, 555],
  ]) {
    fleck(c, r, x, y, 24, 3.5, ink, 0.255);
    fleck(c, r, x + 3, y + 4, 20, 1.9, ink, 0.35);
  }
  mist(1405, 482, 72, 17, 0.57, -1.08);
  mist(1385, 465, 43, 8, 0.56, -1.35);
  mist(1410, 522, 60, 28, 0.74, -0.87);
  mist(1521, 414, 81, 67, 0.83, 0.28);
  mist(1470, 549, 176, 61, 1);
  mist(1568, 497, 132, 47, 0.86);
  mist(1377, 579, 120, 33, 0.86);
  // Offset the exposed edges of the cliff. Leave breaks in the longer clefts
  // so that rock, pale seams and distant haze read at different depths.
  const folds = random(1826);
  const cliff = (knots: Point[], width: number, alpha: number) => {
    const points = broken(knots, folds, 3.9);
    for (let i = 0; i < points.length - 2;) {
      const j = Math.min(points.length - 1, i + 3 + Math.floor(folds() * 7));
      const [x, y] = points[i],
        [u, v] = points[j];
      line(c, points.slice(i, j + 1), width * (0.32 + folds()), ink, alpha);
      drag(c, folds, x, y, u - x, v - y, 5 + width * 4, ink, alpha * 1.13);
      i = j + Math.floor(folds() * 3);
    }
  };
  for (const vein of [
    [
      [1344, 531],
      [1361, 503],
      [1359, 491],
      [1368, 466],
      [1371, 450],
    ],
    [
      [1360, 505],
      [1377, 489],
      [1383, 463],
      [1396, 446],
    ],
    [
      [1368, 535],
      [1381, 504],
      [1401, 473],
      [1405, 464],
      [1434, 437],
    ],
    [
      [1396, 548],
      [1413, 525],
      [1431, 516],
      [1447, 484],
      [1452, 457],
      [1471, 449],
    ],
    [
      [1446, 433],
      [1458, 436],
      [1479, 452],
      [1489, 461],
      [1513, 466],
    ],
    [
      [1453, 507],
      [1460, 481],
      [1474, 469],
      [1482, 471],
    ],
    [
      [1504, 466],
      [1479, 488],
      [1474, 502],
    ],
    [
      [1534, 552],
      [1543, 520],
      [1559, 509],
      [1573, 493],
    ],
    [
      [1551, 512],
      [1579, 491],
      [1607, 475],
      [1628, 458],
    ],
  ] as Point[][])
    cliff(vein, 1.47, 0.28);
  for (const [x, y, w, h] of [
    [1459, 402, 46, 24],
    [1427, 417, 42, 19],
    [1407, 435, 34, 20],
    [1454, 467, 23, 38],
    [1481, 475, 16, 32],
    [1415, 532, 31, 26],
    [1332, 498, 33, 22],
  ]) {
    pool(c, x, y + 4, w * 1.14, h * 1.02, ink, 0.132, 0.21);
    for (let i = 0; i < 7; i++) {
      const a = x + w * (folds() - 0.5),
        b = y + h * (folds() - 0.5);
      fleck(c, folds, a, b, 15, 2.6, ink, 0.09);
      drag(c, folds, a, b, -13, 16, 12, ink, 0.16);
    }
  }
  yield;
  mass(
    c,
    r,
    ink,
    [
      [1475, 617],
      [1523, 543],
      [1561, 500],
      [1586, 473],
      [1616, 463],
      [1649, 435],
      [1676, 429],
      [1724, 452],
      [1745, 477],
      [1780, 483],
      [1825, 532],
      [1966, 577],
      [2036, 614],
      [2168, 659],
    ],
    721,
    0.222,
    0.81,
  );
  cleave(
    c,
    r,
    ink,
    [
      [1518, 558],
      [1547, 525],
      [1567, 497],
      [1592, 484],
    ],
    -26,
    49,
    0.26,
  );
  cleave(
    c,
    r,
    ink,
    [
      [1577, 501],
      [1618, 463],
      [1645, 463],
      [1664, 445],
    ],
    -42,
    72,
    0.21,
  );
  mist(1615, 553, 146, 49, 0.85);
  mass(
    c,
    r,
    ink,
    [
      [1015, 695],
      [1097, 628],
      [1170, 606],
      [1231, 599],
      [1273, 582],
      [1313, 573],
      [1363, 550],
      [1392, 563],
      [1440, 597],
      [1536, 581],
      [1601, 638],
    ],
    711,
    0.205,
    0.72,
  );
  mist(1136, 654, 174, 42, 0.77);
  for (const [x, y] of [
    [964, 593],
    [1160, 585],
    [1289, 573],
    [1375, 552],
    [1511, 567],
    [1592, 522],
    [1661, 482],
  ]) {
    pool(c, x, y, 74, 32, ink, 0.11, -0.27);
    cliff(
      [
        [x - 38, y + 24],
        [x - 5, y + 3],
        [x + 7, y - 1],
        [x + 22, y - 12],
      ],
      0.84,
      0.11,
    );
  }
  yield;
  const trees = p.dark ? p.mist : '#615746';
  for (const [x, y, h] of [
    [1106, 659, 44],
    [1141, 635, 29],
    [1239, 626, 35],
    [1289, 602, 38],
    [1346, 587, 37],
    [1427, 603, 29],
    [1519, 579, 39],
    [1643, 568, 42],
    [1804, 570, 32],
  ]) {
    c.save();
    c.globalAlpha = p.dark ? 0.15 : 0.115;
    pool(c, x, y - 5, 61, 24, trees, 0.62, -0.28);
    for (let j = 0; j < 3; j++) {
      const d = (r() - 0.5) * 74;
      copse(c, r, trees, x + d, y - d * 0.32, h * (0.48 + r() * 0.52), false);
    }
    if (h > 36) {
      c.globalAlpha = 0.22;
      copse(c, r, trees, x - 4, y, h * 1.54, true);
    }
    c.restore();
  }
}
