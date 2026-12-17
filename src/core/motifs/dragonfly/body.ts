import { cubic } from '../../brushes/geometry.js';
import { dot, drag, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
import { stroke } from '../geese/ink';
import { curve, type Paint } from './ink';

// 头胸的外形同时给远侧翼做遮挡，避免翅膜穿过复眼和颈部。
export function silhouette() {
  const body = new Path2D();
  body.moveTo(-22, 5);
  body.bezierCurveTo(-18, 1, -16, -8, -6, -9);
  body.bezierCurveTo(1, -11, 9, -13, 13, -7);
  body.lineTo(18, -7);
  body.bezierCurveTo(20, -19, 32, -18, 34, -9);
  body.bezierCurveTo(41, -2, 32, 11, 23, 7);
  body.quadraticCurveTo(19, 6, 18, 2);
  body.lineTo(14, 2);
  body.bezierCurveTo(11, 12, -2, 16, -14, 10);
  body.quadraticCurveTo(-23, 12, -22, 5);
  body.closePath();
  return body;
}

function legs(c: Ctx, p: Paint, r: Random) {
  // 基节、膝、胫端、跗节、爪尖。远侧三足落在盘面偏后，近侧稍向前伸。
  const feet: Point[][] = [
    [
      [-8, 6],
      [-18, 17],
      [-29, 23],
      [-33, 44],
      [-36, 49],
    ],
    [
      [0, 8],
      [4, 16],
      [-6, 29],
      [-4, 32],
      [-1, 33],
    ],
    [
      [11, 1],
      [21, 15],
      [30, 15],
      [37, 27],
      [41, 31],
    ],
    [
      [-5, 7],
      [-11, 19],
      [-22, 27],
      [-24, 46],
      [-27, 51],
    ],
    [
      [4, 8],
      [1, 19],
      [4, 31],
      [15, 34],
      [17, 41],
    ],
    [
      [11, 4],
      [15, 22],
      [25, 23],
      [31, 34],
      [34, 37],
    ],
  ];
  for (const [i, leg] of feet.entries()) {
    const a = i < 3 ? 0.63 : 0.94;
    const [x, y] = leg[4];
    pool(c, x, y + 0.5, 5, 1.9, p.eye, 0.48, -0.21);
    for (let k = 0; k < 4; k++) {
      const [u, v] = leg[k],
        [b, d] = leg[k + 1];
      const w = [2.35, 1.64, 1.18, 0.88][k] * (i < 3 ? 0.86 : 1);
      const arc = curve(
        [u, v],
        [u * 0.7 + b * 0.3 - 0.52, v * 0.7 + d * 0.3],
        [u * 0.3 + b * 0.7, v * 0.3 + d * 0.7 + 0.55],
        [b, d],
        12,
      );
      line(c, arc, w * 0.64, p.ink, a);
      stroke(c, r, arc, (t) => w * (1.31 - t * 0.78), p.ink, a);
      dot(c, b, d, w * 0.61, w * 0.78, p.ink, a, -0.49);
    }
    const dir = x < 0 ? -1 : 1;
    line(
      c,
      [
        [x - dir, y - 2],
        [x, y],
        [x + dir * 2, y - 0.1],
        [x + dir * 2.3, y + 1],
      ],
      0.9,
      p.ink,
      a,
    );
  }
}

function abdomen(c: Ctx, p: Paint, r: Random) {
  const axis = (t: number) => cubic([-15, 6], [-67, 15], [-139, 2], [-192, 33], t);
  const stops = [0, 0.042, 0.112, 0.222, 0.363, 0.506, 0.65, 0.797, 0.9, 0.964, 1];
  const radii = [4.3, 4.6, 3.25, 2.49, 2.23, 2.04, 1.91, 1.68, 1.49, 1.21, 0.79];
  for (let i = 0; i < 10; i++) {
    const at = (t: number, side: number): Point => {
      const [x, y] = axis(stops[i] + (stops[i + 1] - stops[i]) * t);
      const w = radii[i] * (1 - t) + radii[i + 1] * t;
      return [x, y + side * w * (1 - 0.11 * Math.sin(Math.PI * t))];
    };
    const contour = (side: number) => Array.from({ length: 15 }, (_, j) => at(j / 14, side));
    const [x, y] = at(0, 0),
      [u, v] = at(1, 0);
    const wash = c.createLinearGradient(x, y, u, v);
    wash.addColorStop(0, p.wash);
    wash.addColorStop(0.17, i < 7 ? p.rust : p.wash);
    wash.addColorStop(0.74, i < 8 ? p.straw : p.ink);
    wash.addColorStop(1, p.ink);
    path(c, [...contour(-1), ...contour(1).reverse()]);
    fill(c, wash, 0.78);
    stroke(c, r, contour(-0.83), () => 1.2, p.wash, 0.73);
    stroke(c, r, contour(0.81), () => 1.3, p.ink, 0.74);
    drag(c, r, x, y, u - x, v - y, radii[i], p.rust, 0.61);
    line(c, [at(0.18, -0.44), at(0.51, -0.56), at(0.68, -0.44)], 0.64, p.light, 0.51);
    const w = radii[i + 1];
    line(
      c,
      [
        [u, v - w],
        [u + 0.69, v],
        [u, v + w],
      ],
      1.14,
      p.ink,
      0.64,
    );
    dot(c, u + 1, v + w * 0.43, 1.49, w * 0.51, p.ink, 0.63);
    dot(c, u + 2, v - w * 0.43, 0.77, w * 0.38, p.light, 0.77);
  }
  line(
    c,
    [
      [-191, 32],
      [-194, 33],
      [-198, 37],
    ],
    1.2,
    p.ink,
    0.8,
  );
  line(
    c,
    [
      [-191, 33],
      [-196, 33],
    ],
    0.81,
    p.wash,
    0.89,
  );
}

export function insect(c: Ctx, p: Paint, r: Random) {
  legs(c, p, r);
  abdomen(c, p, r);
  c.save();
  c.clip(silhouette());
  const wash = c.createLinearGradient(-4, -11, 3, 13);
  wash.addColorStop(0, p.ink);
  wash.addColorStop(0.32, p.wash);
  wash.addColorStop(0.74, p.light);
  wash.addColorStop(1, p.wash);
  c.fillStyle = wash;
  c.fillRect(-23, -18, 66, 34);
  pool(c, -9, 2, 16, 12, p.rust, 0.81);
  pool(c, 3, -1, 13, 10, p.straw, 0.84);
  pool(c, 16, 0, 5, 11, p.eye, 0.98);
  pool(c, 28, -4, 13, 18, p.straw, 0.9);
  for (let i = 0; i < 64; i++) {
    const x = -21 + r() * 35,
      y = -12 + r() * 22;
    drag(c, r, x, y, 4 + r() * 8, 4 + r() * 5, r() * 4, i % 3 ? p.wash : p.light, 0.59 * r());
  }
  for (const x of [-16, -9, 2, 11]) {
    const band = curve([x, -9], [x - 6, -3], [x + 7, 4], [x + 10, 12], 24);
    stroke(c, r, band, (t) => 1.4 + 2.8 * Math.sin(t * Math.PI), p.ink, 0.69, 0.41);
    stroke(
      c,
      r,
      band.map(([u, v]) => [u + 2, v]),
      () => 1.34,
      p.light,
      0.77,
      0.39,
    );
  }
  pool(c, -4, 10, 19, 6, p.ink, 0.84);
  // 复眼边缘用两次浅赭积染，朝光面留一笔淡墨。
  for (const [x, y, w, h] of [
    [25, -12, 5.6, 4.6],
    [26, -3, 7.4, 9.3],
  ]) {
    pool(c, x, y, w * 1.48, h * 1.38, p.light, 0.92);
    dot(c, x, y, w, h, p.rust, 0.47, -0.21);
    dot(c, x, y, w * 0.85, h * 0.9, p.eye, 0.76, -0.18);
    pool(c, x - 1, y - 1, w, h, p.eye, 0.95);
    pool(c, x + 2, y + 3, w * 0.84, h * 0.65, p.straw, 0.44);
    pool(c, x - 1.7, y - 2.2, 2.8, 1.8, p.light, 0.51, -0.34);
  }
  stroke(c, r, curve([35, -10], [32, -6], [35, 0], [31, 5]), () => 1.6, p.wash, 0.88);
  c.restore();
  line(
    c,
    [
      [32, -9],
      [35, -14],
      [38, -15],
    ],
    0.72,
    p.ink,
    0.72,
  );
  dot(c, 30, 6, 3.5, 1.34, p.ink, 0.73, -0.34);
  for (const [x, y] of hinges) {
    dot(c, x, y, 3.7, 1.9, p.wash, 0.83, -0.44);
    dot(c, x, y, 2, 1.16, p.ink, 0.92, -0.4);
  }
}

export const hinges: Point[] = [
  [6, -9],
  [-6, -8],
  [1, -8],
  [-10, -4],
];
