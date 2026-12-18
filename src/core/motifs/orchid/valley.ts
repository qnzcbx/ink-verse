import { drag, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
import { broken, cleave, fleck } from '../peach/stoneInk';
import { landscape, plate, type Paint } from './ink';

function pine(c: Ctx, r: Random, p: Paint, x: number, y: number, h: number) {
  const lean = (r() - 0.5) * h * 0.69;
  const tip: Point = [x + lean, y - h];
  const ink = p.ink;
  const trunk: Point[] = [[x, y], [x + lean * 0.52, y - h * 0.35], [x + lean * 0.5, y - h * 0.76], tip];
  line(c, broken(trunk, r, 0.73), h * 0.042 + 1, ink, 0.8);
  for (let i = 0; i < 5; i++) {
    const side = i % 2 ? 1 : -1;
    const u = x + lean * 0.63 + side * h * (0.1 + r() * 0.28),
      v = y - h * (0.38 + 0.11 * i);
    line(
      c,
      [
        [x + lean * 0.53, v + h * 0.17],
        [u, v],
      ],
      h * 0.025 + 0.5,
      ink,
      0.85,
    );
    for (let j = 0; j < 3; j++) {
      const xx = u + (r() - 0.5) * h * 0.34,
        yy = v + r() * h * 0.11;
      fleck(c, r, xx, yy, h * 0.36, h * 0.05, ink, 0.84);
      pool(c, xx, yy, h * 0.19, h * 0.08, p.brush, 0.28);
    }
  }
  fleck(c, r, ...tip, h * 0.41, h * 0.085, ink, 0.95);
}

// 在同一张局部画稿内先染远山，再按山腰擦开雾带，最后点近岸。
export function cliffs(p: Paint, signal: AbortSignal) {
  return landscape(
    signal,
    'orchid-cliff',
    [860, 172, 856, 650],
    function* (c, r) {
      function* ridge(nodes: Point[], base: number, strength: number, trees: number) {
        const rim = broken(nodes, r, 6);
        c.save();
        c.globalAlpha = strength;
        const top = Math.min(...nodes.map((a) => a[1]));
        const g = c.createLinearGradient(0, top, 0, base);
        g.addColorStop(0, p.brush + 'ad');
        g.addColorStop(0.64, p.brush + '64');
        g.addColorStop(1, p.stone + '00');
        path(c, [...rim, [1710, base], [nodes[0][0], base]]);
        fill(c, g, 0.83);
        c.save();
        c.clip();
        for (let i = 0; i < rim.length; i += 6) {
          if (i % 90 === 0) yield;
          const [x, y] = rim[i],
            h = base - y;
          const len = Math.min(104, h) * (0.18 + r() * 0.72);
          const d = -(0.14 + r() * 0.59) * len;
          pool(c, x, y, 19 + r() * 51, 22 + r() * 54, p.stone, 0.36);
          drag(c, r, x, y, d, len, 5 + r() * 16, p.ink, 0.13);
          drag(c, r, x + 7, y - 3, d, len * 0.77, 6 + r() * 11, p.chalk, 0.35);
          if (i % 18 === 0) cleave(c, r, p.brush, rim.slice(i, i + 10), d, len, 0.51);
          // 斜断的侧面和中途露出的岩台，皴笔顺着各自的石理下落。
          if (h > 55 && r() < 0.59) {
            const u = x - 24 * r(),
              v = y + h * (0.08 + 0.52 * r()),
              w = 20 + r() * 59;
            const lip: Point[] = [
              [u - w, v + 9],
              [u - w * 0.42, v + 3],
              [u, v - 12 * r()],
            ];
            cleave(c, r, r() < 0.58 ? p.brush : p.chalk, lip, -w * (0.38 + r()), 22 + r() * 49, 0.59);
            line(c, broken(lip, r, 3.1), 1.35, p.ink, 0.4);
          }
        }
        c.restore();
        for (let i = 0; i < rim.length; i += 3) {
          if (i % 90 === 0) yield;
          const [x, y] = rim[i];
          pool(c, x, y, 10 + r() * 20, 4 + r() * 14, p.brush, 0.22);
          fleck(c, r, x, y - 2, 18, 2 + 4 * r(), p.brush, 0.45);
          if (trees && i % 6 === 0 && r() < 0.34) pine(c, r, p, x, y + 5, trees * (0.14 + 0.46 * r()));
        }
        c.restore();
      }
      function mist(x: number, y: number, w: number, h: number, a: number) {
        c.save();
        c.globalCompositeOperation = 'destination-out';
        pool(c, x, y, w, h, p.chalk, a, -0.09);
        c.restore();
      }
      yield* ridge(
        [
          [954, 626],
          [1168, 533],
          [1301, 474],
          [1462, 365],
          [1545, 337],
          [1624, 266],
          [1705, 213],
        ],
        763,
        0.07,
        0,
      );
      yield* ridge(
        [
          [1135, 615],
          [1220, 516],
          [1267, 476],
          [1320, 454],
          [1361, 426],
          [1425, 437],
          [1498, 391],
          [1538, 317],
          [1626, 278],
          [1679, 240],
          [1708, 229],
        ],
        675,
        0.18,
        30,
      );
      mist(1347, 556, 339, 147, 1);
      mist(1532, 528, 333, 101, 0.8);
      yield* ridge(
        [
          [993, 778],
          [1154, 688],
          [1217, 642],
          [1284, 617],
          [1340, 655],
          [1418, 607],
          [1509, 564],
          [1631, 496],
          [1700, 484],
        ],
        806,
        0.19,
        45,
      );
      mist(1214, 725, 278, 97, 0.89);
      yield* ridge(
        [
          [1220, 791],
          [1330, 744],
          [1393, 687],
          [1447, 605],
          [1509, 560],
          [1538, 518],
          [1605, 493],
          [1656, 452],
          [1708, 436],
        ],
        798,
        0.3,
        58,
      );
      c.save();
      c.globalAlpha = 0.39;
      for (const [x, y, h] of [
        [1444, 612, 31],
        [1462, 608, 54],
        [1523, 546, 41],
        [1535, 539, 31],
        [1601, 497, 57],
        [1633, 489, 63],
        [1645, 471, 55],
        [1666, 476, 35],
      ])
        pine(c, r, p, x, y, h);
      c.restore();
      mist(1404, 684, 300, 70, 0.72);
      mist(1633, 635, 173, 85, 0.85);
      yield* ridge(
        [
          [1201, 799],
          [1284, 766],
          [1348, 758],
          [1380, 720],
          [1468, 697],
          [1534, 668],
          [1587, 640],
          [1649, 628],
          [1708, 639],
        ],
        806,
        0.29,
        15,
      );
      c.save();
      c.globalAlpha = 0.24;
      for (const lip of [
        [
          [1373, 733],
          [1412, 718],
          [1457, 708],
          [1483, 682],
        ],
        [
          [1483, 682],
          [1515, 676],
          [1546, 658],
          [1593, 642],
        ],
        [
          [1505, 560],
          [1555, 528],
          [1626, 487],
        ],
        [
          [1531, 694],
          [1584, 670],
          [1632, 661],
          [1681, 631],
        ],
      ] as Point[][]) {
        cleave(c, r, p.brush, lip, -34, 61, 0.76);
        line(c, broken(lip, r, 4), 2.6, p.ink, 0.61);
        for (let i = 0; i < lip.length - 1; i++) fleck(c, r, ...lip[i], 29, 4, p.moss, 0.73);
      }
      c.restore();
      // 浅滩之后的断崖向左下落，两三处重墨收在岩肩，底部融入水汽。
      for (const [x, y, w, h] of [
        [1290, 469, 74, 78],
        [1508, 397, 94, 117],
        [1587, 336, 129, 146],
        [1286, 646, 101, 93],
        [1502, 570, 92, 131],
        [1568, 533, 106, 148],
        [1437, 715, 106, 82],
        [1594, 660, 119, 102],
      ]) {
        yield;
        pool(c, x, y + h * 0.27, w, h, p.stone, 0.21, -0.37);
        c.save();
        c.globalAlpha = 0.19;
        const rim: Point[] = [
          [x - w * 0.36, y + 15],
          [x - w * 0.26, y - 1],
          [x + w * 0.2, y - 6],
          [x + w * 0.35, y - 18],
        ];
        cleave(c, r, p.brush, rim, -w * 0.48, h * 0.73, 0.84);
        for (let j = 0; j < 11; j++) {
          const u = x + (r() - 0.5) * w * 0.6,
            v = y + r() * h * 0.35;
          drag(c, r, u, v, -h * (0.21 + r() * 0.26), h * 0.5, w * 0.24, j % 3 ? p.brush : p.chalk, 0.72);
        }
        c.restore();
      }
      // 远端山脚随雾散开。
      mist(1030, 654, 285, 290, 1);
      mist(1113, 563, 181, 247, 1);
      c.save();
      const fade = c.createLinearGradient(886, 0, 1240, 0);
      fade.addColorStop(0, '#000');
      fade.addColorStop(0.29, '#000');
      fade.addColorStop(1, '#0000');
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = fade;
      c.fillRect(850, 170, 392, 652);
      c.restore();
      mist(1533, 784, 352, 49, 0.7);
    },
    1.22,
  );
}

export function water(p: Paint) {
  return plate(
    'orchid-water',
    [-50, 752, 1760, 199],
    (c, r) => {
      for (const [x, y, w, h] of [
        [1480, 838, 249, 54],
        [1033, 849, 148, 28],
        [1323, 903, 411, 51],
      ]) {
        pool(c, x, y, w, h, p.stone, 0.24);
        for (let i = 0; i < 58; i++) {
          const a = x + w * (r() - 0.5),
            b = y + (r() - 0.5) * h;
          const len = 17 + r() * 112;
          drag(c, r, a, b, len, 1, r() * 12, p.brush, 0.03 + r() * 0.06);
          line(
            c,
            [
              [a, b],
              [a + len * 0.36, b - 1.1],
              [a + len, b + 0.6],
            ],
            r() * 2 + 0.4,
            p.brush,
            0.13 * r(),
          );
        }
      }
      for (let i = 0; i < 144; i++) {
        const x = 330 + 1320 * r(),
          y = 792 + 145 * r(),
          w = 17 + 174 * r();
        const k = Math.min(1, (x - 330) / 670);
        const ink = i % 3 ? p.brush : p.chalk;
        line(
          c,
          [
            [x, y],
            [x + w * 0.62, y + r() * 2],
            [x + w, y + r() * 1.4],
          ],
          0.5 + 1.5 * r(),
          ink,
          0.17 * r() * k,
        );
        drag(c, r, x, y, w, 1, 3 + 8 * r(), ink, 0.14 * r() * k);
      }
    },
    1.25,
  );
}

export function shoals(p: Paint) {
  return plate(
    'orchid-shoals',
    [746, 764, 960, 110],
    (c, r) => {
      for (const [x, y, w, h, a] of [
        [762, 834, 412, 27, 0.23],
        [1181, 801, 273, 19, 0.22],
        [1413, 808, 191, 10, 0.25],
      ]) {
        const points: Point[] = [
          [x, y],
          [x + w * 0.32, y - h * 0.46],
          [x + w * 0.47, y - h * 0.94],
          [x + w * 0.55, y - h],
          [x + w * 0.65, y - h * 0.57],
          [x + w, y + 3],
        ];
        const ridge = broken(points, r, 2.21);
        path(c, ridge);
        fill(c, p.stone, a);
        c.save();
        c.clip();
        for (let i = 0; i < ridge.length; i += 5) {
          const [u, v] = ridge[i];
          drag(c, r, u, v, -12, 17, 14, p.brush, a);
          fleck(c, r, u, v, 21, 3, p.ink, a);
        }
        c.restore();
        for (let i = 0; i < 25; i++) {
          const u = x + r() * w;
          drag(c, r, u, y + 3 * r(), -r() * 76, 2, 2.7, p.brush, a * 0.77);
        }
      }
    },
    1.3,
  );
}
