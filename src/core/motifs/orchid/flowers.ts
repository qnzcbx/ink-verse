import { dot, drag, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
import { plate, trace, type Paint } from './ink';
import { wind } from './leaves';

// 每瓣两笔合成，一侧含水，另一侧偏锋积墨。窄的捧瓣遮住唇瓣上端。
function bloom(c: Ctx, r: Random, p: Paint, side: boolean) {
  function petal(knots: Point[], width: number, fold: number) {
    const axis = trace(knots, 2);
    const a: Point[] = [],
      b: Point[] = [],
      rib: Point[] = [];
    const n = axis.length - 1;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const [x, y] = axis[i],
        [u, v] = axis[Math.min(n, i + 1)],
        [h, k] = axis[Math.max(0, i - 1)];
      const w =
        (width * (0.12 * (1 - t) + Math.sin(t * Math.PI) ** 1.32) * (0.96 + 0.08 * r())) /
        Math.hypot(u - h, v - k);
      const dx = (k - v) * w,
        dy = (u - h) * w;
      a.push([x + 0.52 * dx, y + 0.52 * dy]);
      b.push([x - 0.48 * dx, y - 0.48 * dy]);
      const s = 0.27 * Math.sin(4 * t + fold);
      rib.push([x + s * dx, y + s * dy]);
    }
    path(c, [...a, ...b.slice().reverse()]);
    fill(c, p.petal, 0.92);
    c.save();
    c.clip();
    path(c, [...a, ...rib.slice().reverse()]);
    fill(c, p.fold, 0.26);
    const [x, y] = axis[n];
    pool(c, x, y, width * 1.23, width * 1.42, p.rim, 0.76);
    pool(c, ...axis[0], width * 1.4, width * 1.55, p.fold, 0.77);
    drag(c, r, ...axis[2], x - axis[2][0], y - axis[2][1], width, p.lip, 0.55);
    line(c, rib, 1, p.twig, 0.42);
    c.restore();
    line(c, a.slice(2), 0.84, p.fold, 0.72);
    line(c, b.slice(Math.floor(n * 0.37)), 0.72, p.rim, 0.55);
    line(c, axis.slice(-3), 1.7, p.rim, 0.91);
  }
  if (side) {
    petal(
      [
        [0, 0],
        [-12, -9],
        [-35, 9],
        [-49, 15],
      ],
      13,
      2,
    );
    petal(
      [
        [1, 0],
        [25, 9],
        [30, 18],
        [39, 32],
      ],
      12,
      1,
    );
    petal(
      [
        [0, 0],
        [1, 12],
        [-10, 26],
        [-10, 40],
      ],
      12,
      -2,
    );
  } else {
    petal(
      [
        [0, 0],
        [-24, -13],
        [-37, -1],
        [-61, 3],
      ],
      14,
      1,
    );
    petal(
      [
        [0, 0],
        [13, -24],
        [3, -35],
        [4, -51],
      ],
      16,
      3,
    );
    petal(
      [
        [0, 1],
        [21, 9],
        [25, 25],
        [31, 44],
      ],
      14,
      0,
    );
    petal(
      [
        [0, 2],
        [2, 20],
        [11, 32],
        [7, 46],
      ],
      10,
      1,
    );
  }
  // 唇瓣向外反卷，两边略收；蕊柱和斑点用赭色点出。
  c.save();
  c.rotate(side ? -0.23 : 0.56);
  const lip = trace(
    [
      [0, 2],
      [-13, 7],
      [-2, 14],
      [-10, 19],
      [-11, 25],
      [-5, 22],
      [-2, 26],
      [3, 29],
      [12, 22],
      [7, 17],
      [3, 13],
      [11, 6],
      [0, 2],
    ],
    1.5,
  );
  path(c, lip);
  fill(c, p.lip, 0.97);
  line(c, lip.slice(5, -9), 1.06, p.fold, 0.56);
  pool(c, 0, 11, 9, 15, p.pollen, 0.54);
  for (const [x, y, w] of [
    [-3, 10, 1.5],
    [3, 12, 1],
    [-5, 17, 1],
    [1, 17, 1.7],
    [5, 20, 1],
    [-2, 21, 1.3],
  ]) {
    dot(c, x, y, w, 1.4 * w, p.eye, 0.87, r() - 0.5);
    dot(c, x + 0.2, y - 0.8, w * 0.7, w, p.pollen, 0.83);
  }
  dot(c, 0, 5, 3.8, 5.8, p.eye, 0.75);
  dot(c, -0.4, 7, 3, 3, p.pollen, 1);
  dot(c, 0, 5, 1.3, 1, p.lip, 0.89);
  c.restore();
  petal(
    [
      [0, 0],
      [-5, 1],
      [-12, -1],
      [-19, side ? 15 : 4],
    ],
    8,
    1,
  );
  petal(
    [
      [0, 0],
      [6, 0],
      [12, 7],
      [13, side ? 18 : 10],
    ],
    9,
    3,
  );
}

export function blossoms(p: Paint) {
  const open = plate('orchid-open', [-67, -59, 110, 115], (c, r) => bloom(c, r, p, false), 2.5);
  const turned = plate('orchid-side', [-57, -18, 108, 66], (c, r) => bloom(c, r, p, true), 2.5);
  const bud = plate(
    'orchid-bud',
    [-14, -12, 45, 55],
    (c, r) => {
      const edge = trace(
        [
          [0, 0],
          [-5, 18],
          [6, 19],
          [15, 30],
          [20, 15],
          [11, 5],
          [0, 0],
        ],
        1.3,
      );
      path(c, edge);
      fill(c, p.petal, 0.98);
      c.save();
      c.clip();
      pool(c, 12, 22, 14, 22, p.leaf, 0.86);
      pool(c, 2, 1, 13, 13, p.twig, 0.77);
      for (const d of [-1, 1])
        line(
          c,
          trace([
            [0, 0],
            [9 + d * 5, 10],
            [3 + d * 5, 18],
            [15, 30],
          ]),
          1,
          p.rim,
          0.49,
        );
      c.restore();
      line(c, edge, 1, p.fold, 0.85);
      drag(c, r, 11, 23, 4, 7, 3, p.deep, 0.93);
      dot(c, 15, 29, 1.3, 2, p.deep, 0.85, -0.3);
    },
    2.5,
  );
  const stem = [
    [145, 831],
    [149, 753],
    [155, 725],
    [179, 668],
    [215, 582],
    [239, 550],
    [273, 512],
    [310, 469],
    [326, 480],
    [362, 446],
    [371, 436],
    [378, 436],
    [383, 432],
  ] as Point[];
  const branches = [
    { points: trace(stem, 5), width: 5.5 },
    {
      points: trace(
        [
          [327, 472],
          [349, 466],
          [360, 462],
          [365, 483],
        ],
        2,
      ),
      width: 3.1,
    },
    {
      points: trace(
        [
          [366, 443],
          [387, 446],
          [409, 430],
          [413, 442],
        ],
        2,
      ),
      width: 2.85,
    },
  ];
  // 分枝根部落在主梗的实测采样点上，苞片沿节位长出。
  const axis = branches[0].points;
  const closest = (x: number, y: number) =>
    axis.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a));
  for (const twig of branches.slice(1)) twig.points[0] = closest(...twig.points[0]);
  const scales = [
    [164, 704, -2, -32],
    [179, 668, 15, -30],
    [205, 608, 9, -34],
    [224, 568, 29, -14],
    [299, 487, 20, -18],
    [362, 446, 16, -12],
  ].map(([x, y, dx, dy]) => {
    const [u, v] = closest(x, y);
    return trace(
      [
        [u, v],
        [u + dx * 0.1 - 3, v + dy * 0.33],
        [u + dx * 0.66, v + dy * 0.54],
        [u + dx, v + dy],
      ],
      2,
    );
  });
  return (c: Ctx, time: number) => {
    const bend = ([x, y]: Point): Point => {
      const t = Math.max(0, (831 - y) / 399),
        k = wind(time - t * 0.61) * t * t;
      return [x + 6.6 * k, y - 2.6 * k];
    };
    for (const { points, width } of branches) {
      const moved = points.map(bend);
      // 贴着梗的浅赭与灰绿两锋随长度收细。
      line(c, moved, width * 0.49, p.twig, 0.69);
      path(c, [
        ...moved,
        ...moved.map(([x, y], i): Point => [x + width * 0.5 * (1 - i / moved.length), y + 1]).reverse(),
      ]);
      fill(c, p.twig, 0.54);
      for (let j = 2; j < moved.length - 4; j += 12)
        line(c, moved.slice(j, j + 4), width * 0.37, p.moss, 0.63);
    }
    for (const blade of scales) {
      const moved = blade.map(bend);
      line(c, moved, 1.15, p.leaf, 0.8);
      dot(c, ...moved[0], 2.5, 2.2, p.twig, 0.91);
      path(c, [
        ...moved,
        ...moved
          .map(([x, y], i): Point => [x + 3.3 * Math.sin((Math.PI * i) / (moved.length - 1)), y + 1])
          .reverse(),
      ]);
      fill(c, p.leaf, 0.77);
    }
    for (const [i, flower] of [open, turned, bud].entries()) {
      const pt = i === 0 ? closest(273, 512) : branches[i].points.at(-1)!;
      c.save();
      c.translate(...bend(pt));
      c.rotate(wind(time - 0.68 - i * 0.13) * (0.032 + i * 0.012));
      flower(c, 0, 0);
      c.restore();
    }
  };
}
