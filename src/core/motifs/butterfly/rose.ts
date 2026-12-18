import { landscape } from '../orchid/ink';
import {
  broken,
  dot,
  drag,
  fill,
  grain,
  line,
  mottled,
  path,
  pool,
  trace,
  type Ctx,
  type Paint,
  type Point,
  type Random,
} from './ink';

// 以花心、瓣端与最宽处定形。瓣端呈波状，内侧沿纵褶扫开淡色。
function petals(c: Ctx, r: Random, p: Paint, x: number, y: number) {
  return (u: number, v: number, w: number, turn: number, tint: number, curl = 0) => {
    const h = Math.hypot(u - x, v - y);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(v - y, u - x));
    const col = tint < 0 ? p.gold : p.rose;
    const phase = r() * 5;
    const outline: Point[] = [];
    for (let i = 0; i <= 170; i++) {
      const a = (i * Math.PI) / 85,
        t = 0.5 - 0.5 * Math.cos(a);
      const bend = turn * 4 * t * (1 - t);
      const scallop =
        t ** 4 *
        ((0.013 + 0.011 * Math.sin(phase) ** 2) * Math.cos(a * 10 + phase) +
          0.009 * Math.sin(a * 17 + phase) -
          0.033 * Math.exp(-((a - Math.PI) ** 2) * 26));
      const breadth = Math.sin(a) * w * (0.34 + t * 0.41) * (1 + 0.048 * Math.sin(7 * a + phase));
      outline.push([(t + scallop) * h, bend + breadth]);
    }
    const edge = grain(outline, r, 1.58);
    path(c, edge);
    fill(c, p.cream, 0.94);
    c.save();
    c.clip();
    pool(c, h * 0.6, 0, h, w, p.petal, p.dark ? 0.91 : 0.49);
    pool(c, h * 0.96, -w * 0.22, h * 0.67, w * 0.72, col, 0.075 + 0.29 * Math.abs(tint));
    pool(
      c,
      h * 0.73,
      w * 0.46,
      h * 0.62,
      w * 0.54,
      tint < 0 ? p.gold : p.blush,
      0.12 + 0.5 * Math.abs(tint),
    );
    pool(c, h * 0.18, 0, h * 0.53, w * 0.39, p.cream, 0.92);
    for (let i = 0; i < 43; i++) {
      const k = r(),
        b = (r() - 0.5) * w;
      const ink = i % 3 ? p.cream : col;
      pool(c, k * h, b, 4 + 15 * r(), 4 + 10 * r(), ink, 0.14 * r() * (0.3 + k));
    }
    // 细丝顺着瓣根向外散开，断续留白。
    for (let i = 0; i < 25; i++) {
      const b = (r() - 0.5) * w;
      const pts = trace(
        [
          [0, 0],
          [0.33 * h, turn + b * 0.3],
          [0.53 * h, turn + b * 0.63],
          [h * (0.63 + 0.45 * r()), b],
        ],
        2,
      );
      broken(c, r, pts, i % 3 ? p.cream : col, 0.48 + 1.36 * r(), 0.082);
    }
    for (let i = 47; i < 126; i += 3) {
      const [a, b] = edge[i];
      pool(c, a, b, 4 + 13 * r(), 5 + 13 * r(), col, (0.07 + 0.16 * r()) * (0.33 + Math.abs(tint)));
    }
    if (curl) {
      const lip = trace(
        [
          [h * 0.49, turn + w * 0.5 * curl],
          [h * 0.92, w * 0.17 * curl],
          [h * 0.64, w * 0.27 * curl],
          [h * 0.874, -w * 0.29 * curl],
        ],
        1,
      );
      path(c, [...lip, [h * 1.1, w * curl], [h * 0.37, w * curl]]);
      fill(c, p.blush, 0.16);
      line(c, lip, 1.48, p.cream, 0.59);
      broken(c, r, lip, col, 1.06, 0.48);
    }
    mottled(
      c,
      r,
      0,
      -w * 0.63,
      h * 1.1,
      w * 1.26,
      Math.ceil(w * h * 0.12),
      [p.cream, col, p.cream],
      2.48,
      0.104,
    );
    c.restore();
    broken(c, r, edge, col, 1.04, 0.32);
    broken(c, r, edge.slice(58, 116), p.rim, 1.36, 0.57);
    c.restore();
  };
}
function heart(c: Ctx, r: Random, p: Paint, x: number, y: number, a: number, n: number, len: number) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  pool(c, 0, -6, len * 0.52, 20, p.gold, 0.47);
  for (let i = 0; i < n; i++) {
    const angle = (r() - 0.5) * (len > 80 ? 1.27 : 2.3),
      d = len * (0.29 + 0.75 * r());
    const u = Math.sin(angle) * d,
      v = -Math.cos(angle) * d;
    const filament = trace(
      [
        [(r() - 0.5) * 12, 0],
        [u * 0.32 + Math.sin(i) * 7, -3],
        [u * 0.78 + Math.cos(i * 4) * 5, v * 0.79],
        [u, v],
      ],
      1.5,
    );
    line(c, filament, 0.53 + r() * 0.63, i % 4 ? p.gold : p.stem, 0.32 + r() * 0.31);
    dot(c, u, v, 1.23 + r() * 1.6, 1.4 + r() * 2.2, p.gold, 0.69 + 0.29 * r(), angle);
    drag(c, r, u, v - 1, 1, 3, 4, p.shadow, 0.22);
    dot(c, u - 0.7, v - 1, 0.65, 0.84, p.cream, 0.69);
  }
  c.restore();
}

export async function roses(p: Paint, signal: AbortSignal) {
  // 靠后的瓣面托住足，近处大瓣最后盖过后翅下缘。
  const seat = await landscape(
    signal,
    'butterfly-rest',
    [951, 587, 267, 140],
    function* (c, r) {
      const petal = petals(c, r, p, 1184, 674);
      petal(978, 646, 48, -5, 0.44, -1);
      yield;
      petal(1010, 666, 41, 2, 0.63);
      pool(c, 1014, 643, 18, 4, p.shadow, 0.18);
    },
    2,
  );
  if (!seat) return;
  const main = await landscape(
    signal,
    'butterfly-rose',
    [996, 500, 350, 291],
    function* (c, r) {
      const petal = petals(c, r, p, 1184, 674);
      petal(1307, 552, 56, 11, 0.38);
      yield;
      petal(1304, 682, 77, -12, 0.31);
      yield;
      petal(1057, 606, 98, -20, 0.29, -1);
      yield;
      petal(1122, 559, 97, -20, 0.22);
      yield;
      petal(1216, 531, 91, 2, 0.58);
      yield;
      petal(1314, 614, 90, -9, 0.65, 1);
      yield;
      petal(1025, 710, 94, 4, 0.21, -1);
      heart(c, r, p, 1184, 675, -0.46, 44, 67);
      yield;
      petal(1154, 756, 109, -25, 0.85, 1);
    },
    1.8,
  );
  if (!main) return;
  const upper = await landscape(
    signal,
    'butterfly-high',
    [1150, 340, 329, 224],
    function* (c, r) {
      const petal = petals(c, r, p, 1304, 494);
      petal(1445, 402, 47, 11, 0.29);
      yield;
      petal(1185, 442, 65, -4, 0.49, -1);
      yield;
      petal(1242, 411, 92, 8, 0.09);
      yield;
      petal(1364, 376, 95, -4, 0.17);
      yield;
      petal(1453, 452, 53, 19, -0.79);
      heart(c, r, p, 1304, 495, 0.05, 30, 52);
      yield;
      petal(1311, 522, 77, 2, 0.09);
      yield;
      petal(1176, 519, 43, -12, 0.05);
      yield;
      petal(1369, 485, 46, 8, 0.09);
    },
    1.75,
  );
  if (!upper) return;
  const side = await landscape(
    signal,
    'butterfly-side',
    [732, 555, 180, 271],
    function* (c, r) {
      const petal = petals(c, r, p, 855, 701);
      petal(818, 608, 40, -9, 0.86);
      yield;
      petal(855, 582, 51, -9, 0.23);
      yield;
      petal(761, 798, 33, 6, 0.5);
      heart(c, r, p, 851, 701, -1.4, 22, 90);
      yield;
      petal(770, 786, 52, -4, 0.35, -1);
    },
    1.75,
  );
  if (!side) return;
  const bud = await landscape(
    signal,
    'butterfly-bud',
    [1474, 301, 130, 144],
    function* (c, r) {
      const petal = petals(c, r, p, 1507, 400);
      petal(1573, 321, 39, -5, 1);
      yield;
      petal(1584, 336, 28, 8, 0.91);
      yield;
      petal(1568, 333, 42, 2, 0.72, -1);
      for (const [u, v, h] of [
        [1491, 340, 6],
        [1536, 346, 13],
        [1585, 372, 10],
        [1531, 428, 4],
      ]) {
        const lip = trace(
          [
            [1505, 405],
            [1516, 386],
            [u - 9, v + 12],
            [u, v],
            [u - 14, v + 4],
            [1518 + h * 2, 392 + h],
            [1505, 405],
          ],
          1,
        );
        path(c, grain(lip, r, 0.9));
        fill(c, p.leaf, 0.78);
        broken(c, r, lip, p.shadow, 1.4, 0.83);
      }
      path(
        c,
        grain(
          trace(
            [
              [1495, 397],
              [1519, 372],
              [1533, 400],
              [1505, 416],
              [1492, 426],
              [1490, 402],
              [1495, 397],
            ],
            1,
          ),
          r,
          2.3,
        ),
      );
      fill(c, p.stem, 0.86);
      pool(c, 1506, 405, 13, 16, p.light, 0.98);
    },
    2.3,
  );
  if (bud) return { seat, main, upper, side, bud };
}
