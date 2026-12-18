import { drag, dot, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
import { broken, cleave, fleck } from '../peach/stoneInk';
import { landscape, trace, type Paint } from './ink';

function rock(c: Ctx, r: Random, p: Paint, top: Point[], foot: number, depth: number) {
  const edge = broken(top, r, 4.3);
  const x = top[0][0],
    end = top.at(-1)![0];
  const low = Math.min(...top.map((pt) => pt[1]));
  const h = foot - low;
  c.save();
  c.globalAlpha = depth;
  const bottom = broken(
    [
      [end, foot],
      [end - (end - x) * 0.32, foot - 7],
      [x + (end - x) * 0.19, foot + 2],
      [x, foot],
    ],
    r,
    3,
  );
  path(c, [...edge, ...bottom]);
  fill(c, p.stone, 0.74);
  c.clip();
  // 阴面大笔皴擦，石顶留出斑驳的受光面。
  for (let i = 0; i < (end - x) * 0.48; i++) {
    const u = x + r() * (end - x),
      v = low + r() * h;
    const w = 4 + r() * 25;
    const ink = i % 4 ? p.brush : p.chalk;
    pool(c, u, v, w, w * 0.65, ink, 0.12 + 0.22 * r(), -0.55);
    drag(c, r, u, v, -w * 0.69, w * 0.75, 1 + w * 0.49, ink, 0.37);
  }
  for (let i = 0; i < top.length - 1; i++) {
    const a = top[i],
      b = top[i + 1];
    const rising = b[1] < a[1];
    cleave(
      c,
      r,
      rising ? p.chalk : p.ink,
      [a, b],
      rising ? -24 : 12,
      Math.min(88, h * (0.25 + 0.5 * r())),
      rising ? 0.65 : 0.88,
    );
  }
  c.restore();
  line(c, edge, 2.2, p.brush, depth * 0.45);
  for (let i = 0; i < edge.length; i += 3 + Math.floor(r() * 8)) {
    const [u, v] = edge[i];
    fleck(c, r, u, v + 2, 14, 1.7 + 2.5 * r(), p.ink, depth * 0.79);
    if (r() < 0.55) drag(c, r, u, v, 14, -3, 6, p.ink, depth * 0.73);
  }
}

export function bank(p: Paint, signal: AbortSignal) {
  return landscape(
    signal,
    'orchid-bank',
    [-4, 680, 1040, 267],
    function* (c, r) {
      for (let i = 0; i < 58; i++) {
        const x = 432 + r() * 496,
          y = 888 + r() * 58;
        drag(c, r, x, y, -25 - 47 * r(), 4, 6 + 12 * r(), p.stone, 0.3);
        pool(c, x, y, 53, 11, p.stone, 0.38);
      }
      yield;
      yield;
      yield;
      yield;
      yield;
      rock(
        c,
        r,
        p,
        [
          [351, 886],
          [431, 841],
          [503, 834],
          [536, 826],
          [580, 839],
          [625, 890],
        ],
        899,
        0.37,
      );
      rock(
        c,
        r,
        p,
        [
          [546, 907],
          [635, 872],
          [678, 885],
          [696, 901],
          [731, 881],
          [783, 906],
        ],
        920,
        0.48,
      );
      rock(
        c,
        r,
        p,
        [
          [633, 944],
          [727, 903],
          [783, 898],
          [847, 886],
          [890, 917],
          [948, 916],
          [1020, 953],
        ],
        960,
        0.66,
      );
      rock(
        c,
        r,
        p,
        [
          [299, 919],
          [422, 887],
          [472, 875],
          [511, 904],
          [520, 924],
          [587, 914],
          [654, 948],
        ],
        963,
        0.88,
      );
      rock(
        c,
        r,
        p,
        [
          [-13, 735],
          [43, 710],
          [67, 719],
          [87, 742],
          [113, 770],
          [133, 809],
          [160, 831],
          [194, 813],
          [256, 902],
        ],
        963,
        1,
      );
      cleave(
        c,
        r,
        p.ink,
        [
          [-9, 762],
          [27, 746],
          [52, 739],
          [84, 759],
          [97, 792],
        ],
        -25,
        136,
        0.94,
      );
      cleave(
        c,
        r,
        p.brush,
        [
          [5, 857],
          [74, 789],
          [91, 797],
        ],
        -56,
        116,
        0.8,
      );
      for (let i = 0; i < 43; i++) {
        const x = 117 + 55 * r(),
          y = 828 + 18 * r();
        drag(c, r, x, y, (r() - 0.54) * 32, -13 - r() * 37, 3 + 8 * r(), p.moss, 0.9);
        fleck(c, r, x, y, 16, 3, p.ink, 0.86);
      }
      for (const side of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const x = 142 + (r() - 0.5) * 20,
            dx = side * (6 + r() * 54),
            dy = -21 - r() * 59;
          line(
            c,
            trace([
              [x, 837],
              [x + dx * 0.45, 814],
              [x + dx * 0.5, 829 + dy],
              [x + dx, 837 + dy],
            ]),
            0.5 + 1.3 * r(),
            i % 3 ? p.moss : p.dry,
            0.76,
          );
        }
    },
    1.4,
  );
}

export function ledge(p: Paint, signal: AbortSignal) {
  return landscape(
    signal,
    'orchid-crack',
    [-4, 754, 567, 199],
    function* (c, r) {
      const top: Point[] = [
        [-8, 949],
        [44, 889],
        [78, 882],
        [107, 853],
        [139, 837],
        [174, 830],
        [215, 805],
        [254, 812],
        [316, 802],
        [355, 795],
        [399, 816],
        [422, 828],
        [470, 907],
        [514, 955],
      ];
      rock(c, r, p, top, 963, 1);
      yield;
      const lit: Point[] = [
        [-12, 963],
        [99, 858],
        [190, 832],
        [229, 809],
        [280, 814],
        [354, 797],
        [379, 815],
        [299, 848],
        [249, 876],
        [165, 906],
        [143, 967],
      ];
      path(c, broken(lit, r, 5));
      fill(c, p.chalk, 0.62);
      cleave(
        c,
        r,
        p.ink,
        [
          [125, 948],
          [179, 900],
          [257, 873],
          [324, 846],
          [355, 828],
          [385, 848],
        ],
        -45,
        77,
        0.87,
      );
      cleave(
        c,
        r,
        p.brush,
        [
          [345, 825],
          [399, 850],
          [422, 890],
        ],
        18,
        100,
        0.8,
      );
      cleave(
        c,
        r,
        p.ink,
        [
          [29, 916],
          [54, 884],
          [101, 857],
          [130, 848],
        ],
        -25,
        46,
        0.86,
      );
      for (let i = 0; i < 93; i++) {
        const x = 90 + r() * 327,
          y = 944 - r() * Math.min(82, (x - 90) * 0.34);
        pool(c, x, y, 10 + r() * 26, 12 + r() * 22, i % 2 ? p.chalk : p.brush, r() * 0.46);
        drag(c, r, x, y, -19, 16, 16, p.brush, 0.42);
      }
      yield;
      for (let i = 0; i < 185; i++) {
        const x = 129 + r() * 226,
          y = 887 - (x - 129) * 0.3 + (r() - 0.45) * 38;
        drag(
          c,
          r,
          x,
          y,
          -22 * r(),
          7 + r() * 11,
          3 + 10 * r(),
          i % 3 ? p.brush : p.chalk,
          0.23 + r() * 0.42,
        );
      }
      for (const [x, y] of [
        [110, 853],
        [133, 841],
        [154, 835],
        [172, 831],
        [207, 812],
        [263, 810],
        [341, 804],
        [389, 823],
      ]) {
        fleck(c, r, x, y, 28, 4.8, p.ink, 0.88);
        fleck(c, r, x - 5, y + 6, 36, 2.7, p.moss, 0.97);
        dot(c, x + 3, y + 6, 3, 1.5, p.chalk, 0.7);
      }
    },
    1.65,
  );
}
