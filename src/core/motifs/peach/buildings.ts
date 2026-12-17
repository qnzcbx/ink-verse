import { dot, drag, fill, line, path, pool, random, type Ctx, type Paint } from './brush';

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

export { pavilion } from './pavilion';
