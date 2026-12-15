import { dot, drag, fill, line, path, pool, random, type Ctx, type Paint, type Point } from './brush';

export function village(c: Ctx, p: Paint) {
  const r = random(667);
  c.save();
  c.globalAlpha = 0.72;
  for (const [x, y, w, h] of [
    [1454, 625, 64, 27],
    [1317, 646, 83, 27],
    [1393, 643, 81, 31],
    [1162, 667, 72, 31],
    [1213, 679, 67, 27],
  ]) {
    const e = y - h,
      peak = x + w * 0.27;
    path(c, [
      [x, y],
      [x, e],
      [peak, e - 14],
      [x + w, e],
      [x + w, y],
    ]);
    fill(c, p.wall, 0.92);
    line(
      c,
      [
        [x, y],
        [x, e],
        [peak, e - 14],
        [x + w * 0.51, e],
        [x + w * 0.51, y],
      ],
      0.86,
      p.stone,
      0.67,
    );
    for (let j = 0; j < 5; j++) {
      const u = x + 5 + j * w * 0.2;
      const door = j === 1;
      line(
        c,
        [
          [u, e + 5],
          [u, e + (door ? h : 11)],
        ],
        door ? 6 : 4,
        p.ink,
        0.54,
      );
    }
    path(c, [
      [peak - 2, e - 15],
      [x + w * 0.81, e - 15],
      [x + w + 8, e],
      [x + w * 0.5, e + 1],
    ]);
    fill(c, p.mist, 0.83);
    for (let j = 0; j < w * 0.54; j += 3)
      line(
        c,
        [
          [peak + j, e - 14],
          [x + w * 0.5 + j, e + 1],
        ],
        1.3,
        p.ink,
        0.33 + r() * 0.43,
      );
    line(
      c,
      [
        [x - 5, e],
        [peak - 3, e - 15],
        [x + w * 0.8, e - 15],
      ],
      1.35,
      p.bark,
      0.82,
    );
    line(
      c,
      [
        [x + w * 0.48, e],
        [x + w + 7, e - 1],
      ],
      1.5,
      p.bark,
      0.68,
    );
    if (x === 1393) {
      line(
        c,
        [
          [x + 34, e - 10],
          [x + 34, e - 24],
        ],
        6,
        p.wood,
        0.88,
      );
      line(
        c,
        [
          [x + 29, e - 24],
          [x + 39, e - 24],
        ],
        2,
        p.ink,
        0.7,
      );
      for (let j = 0; j < 29; j++)
        pool(
          c,
          x + 33 + j * 0.71 + Math.sin(j * 0.39) * 4,
          e - 29 - j * 1.59,
          4 + j * 0.59,
          7 + j * 0.28,
          p.white,
          0.59 - j * 0.017,
        );
    }
  }
  c.restore();
}

export function fence(c: Ctx, p: Paint) {
  const r = random(150);
  const wood = p.dark ? p.edge : p.bark;
  c.save();
  c.globalAlpha = 0.74;
  for (const [from, to] of [
    [1114, 1353],
    [1432, 1543],
  ]) {
    for (let x = from; x < to; x += 4 + r() * 7) {
      const y = 751 - (x - 1114) * 0.055;
      line(
        c,
        [
          [x, y],
          [x + r() * 6 - 3, y - 31 - r() * 14],
        ],
        1 + r() * 2,
        wood,
        0.73,
      );
    }
    for (const rise of [11, 27]) {
      for (let x = from; x < to; x += 36) {
        const y = 751 - (x - 1114) * 0.055 - rise;
        line(
          c,
          [
            [x - 3, y],
            [x + 31, y - 1 - r() * 3],
          ],
          1.8,
          wood,
          0.87,
        );
        line(
          c,
          [
            [x, y - 3],
            [x + 4, y + 4],
          ],
          1,
          p.ink,
          0.7,
        );
      }
    }
  }
  for (const x of [1352, 1437]) {
    line(
      c,
      [
        [x, 750],
        [x, 669],
      ],
      6,
      wood,
      0.97,
    );
    line(
      c,
      [
        [x - 2, 747],
        [x - 2, 662],
      ],
      1.3,
      p.light,
      0.8,
    );
    line(
      c,
      [
        [x, 684],
        [x + (x > 1400 ? -14 : 14), 670],
      ],
      3,
      wood,
    );
  }
  line(
    c,
    [
      [1342, 674],
      [1449, 668],
    ],
    4,
    wood,
  );
  for (let i = 0; i < 85; i++) {
    const x = 1345 + i * 1.24;
    const y = 650 - (x - 1345) * 0.055 + r() * 4;
    line(
      c,
      [
        [x, y],
        [x - 12 + (x - 1345) * 0.21 + r() * 6, y + 17 + r() * 6],
      ],
      1.1 + r() * 2.2,
      i % 4 ? p.edge : wood,
      0.94,
    );
  }
  line(
    c,
    [
      [1339, 646],
      [1346, 652],
      [1443, 645],
      [1447, 640],
    ],
    2.6,
    wood,
  );
  c.restore();
}

// A shallow three-quarter view of a timber pavilion, all eaves share one finial.
export function pavilion(c: Ctx, p: Paint) {
  const r = random(52),
    wood = p.dark ? p.edge : p.bark;
  const beam = (a: Point, b: Point, w: number) => {
    line(c, [a, b], w, wood, 0.95);
    line(
      c,
      [
        [a[0] - 1, a[1]],
        [b[0] - 1, b[1]],
      ],
      w * 0.36,
      p.light,
      0.67,
    );
    drag(c, r, ...a, b[0] - a[0], b[1] - a[1], w, p.ink, 0.58);
  };
  c.save();
  c.lineCap = 'round';
  c.globalAlpha = 0.88;
  // Stone foundation, rear pillars, rail panels, front pillars and bracket sets.
  path(c, [
    [54, 655],
    [238, 655],
    [251, 661],
    [246, 683],
    [56, 689],
  ]);
  fill(c, p.light, 0.95);
  for (let i = 0; i < 5; i++) {
    line(
      c,
      [
        [55, 657 + i * 6],
        [242 + r() * 9, 659 + i * 6],
      ],
      i === 0 ? 3 : 1,
      p.stone,
      0.76,
    );
    for (let x = 75 + r() * 36; x < 239; x += 38 + r() * 24)
      line(
        c,
        [
          [x, 659 + i * 6],
          [x, 665 + i * 6],
        ],
        1,
        p.mist,
        0.74,
      );
  }
  for (const x of [85, 198]) beam([x, 645], [x, 535], 5);
  for (let x = 60; x <= 229; x += 15) {
    beam([x, 658], [x, 634], 2.8);
    dot(c, x, 632, 2.5, 2.8, wood, 0.8);
    line(
      c,
      [
        [x, 644],
        [x + 11, 644],
        [x + 11, 651],
        [x + 5, 651],
        [x + 5, 647],
      ],
      1.2,
      wood,
      0.88,
    );
  }
  for (const y of [635, 640, 655]) beam([54, y], [232, y + 1], 2.8);
  for (const x of [125, 229]) {
    beam([x, 657], [x, 536], 8);
    for (let i = 0; i < 3; i++) beam([x - 8 - i * 5, 557 - i * 6], [x + 8 + i * 5, 557 - i * 6], 4.7);
    for (const side of [-1, 1])
      line(
        c,
        [
          [x, 573],
          [x + side * 22, 550],
        ],
        2,
        wood,
        0.88,
      );
  }
  for (const y of [547, 555, 566]) beam([55, y - 4], [237, y], y === 547 ? 7 : 3);
  for (let x = 63; x < 236; x += 9)
    line(
      c,
      [
        [x, 555],
        [x, 563],
        [x + 5, 563],
        [x + 5, 558],
      ],
      1.1,
      wood,
      0.8,
    );

  const apex: Point = [157, 468];
  function tile(edge: Point, t: number): Point {
    return [
      157 + (edge[0] - 157) * t,
      468 + (edge[1] - 468) * (1 - (1 - t) ** 1.52) + Math.sin(t * 3.14) * 3,
    ];
  }
  const eaves: Point[] = [
    [15, 517],
    [110, 536],
    [259, 537],
    [302, 519],
  ];
  for (let f = 1; f < eaves.length; f++) {
    const [x, y] = eaves[f - 1],
      [u, v] = eaves[f];
    const count = Math.ceil((u - x) / 12);
    const ribs = Array.from({ length: count + 1 }, (_, i) => {
      const t = i / count;
      const corner = f === 1 ? 1 - (1 - t) ** 3 : f === 3 ? t ** 3 : t;
      const end: Point = [x + (u - x) * t, y + (v - y) * corner + Math.sin(t * Math.PI) * 4];
      return Array.from({ length: 12 }, (_, j) => tile(end, j / 11));
    });
    const lip = ribs.map((row) => row[11]);
    path(c, [...ribs[0], ...lip, ...ribs[count].slice().reverse()]);
    fill(c, p.stone, 0.98);
    c.save();
    c.clip();
    for (let i = 0; i < 80; i++) {
      const a = x + r() * (u - x),
        b = 482 + r() * 60;
      drag(c, r, a, b, (a - 157) * 0.25, 12, 7 + r() * 13, i % 2 ? p.ink : p.light, 0.18 + r() * 0.39);
    }
    c.restore();
    for (let j = 0; j <= count; j++) {
      const row = ribs[j];
      line(c, row, j % count === 0 ? 4 : 1.15, p.ink, 0.56);
      line(
        c,
        row.map(([a, b]) => [a + 1, b]),
        1,
        p.light,
        0.53,
      );
      dot(c, ...row[11], 3, 2.5, p.ink, 0.76);
      dot(c, ...row[11], 1.1, 0.85, p.light, 0.94);
    }
    line(c, lip, 3.2, wood, 0.94);
    line(
      c,
      lip.map(([a, b]) => [a, b + 5]),
      2.1,
      wood,
      0.76,
    );
  }
  line(c, [apex, [157, 456]], 6, wood);
  dot(c, 157, 455, 8, 9, wood, 0.94);
  dot(c, 157, 454, 5, 6, p.light, 0.96);
  dot(c, 157, 456, 2, 3, p.ink, 0.94);
  c.restore();
}
