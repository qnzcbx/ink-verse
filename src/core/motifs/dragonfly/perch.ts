import { TAU } from '../../brushes/geometry.js';
import { dot, drag, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
import { stroke } from '../geese/ink';
import { insect } from './body';
import { curve, plate, type Paint } from './ink';

function pod(c: Ctx, p: Paint, r: Random) {
  const stem = curve([-69, 306], [-69, 226], [-68, 174], [-20, 113], 90);
  line(c, stem, 8.7, p.leaf, 0.74);
  stroke(c, r, stem, t => 12 - 2 * t, p.green, 0.49);
  for (let i = 0; i < 90; i++) {
    const [x, y] = stem[i], [u, v] = stem[i + 1];
    const d = 4 + r() * 2;
    dot(c, x + (i % 2 ? d : -d), y, r() * 1.5, r() * 1.8, p.green, 0.51 * r());
    drag(c, r, x - 2, y, u - x, v - y, 5, i % 4 ? p.light : p.wash, 0.46);
  }
  // 残存的萼丝从梗端向下散开。
  for (let i = 0; i < 31; i++) {
    const x = -20 + 14 * (r() - 0.5);
    const end: Point = [x + r() * 16 - 15, 120 + 18 * r()];
    const fiber = curve([x, 108], [x, 117], [end[0] + 1, 122], end, 12);
    line(c, fiber, 0.55 + 1.6 * r(), i % 2 ? p.wash : p.straw, 0.68);
  }
  dot(c, -21, 114, 10, 3.6, p.ink, 0.58, 0.31);

  // 莲盘顶面与足尖共用这套斜坐标。
  const rim: Point[] = Array.from({ length: 181 }, (_, i) => {
    const a = TAU * i / 180;
    const k = 1 + 0.022 * Math.sin(7 * a) + 0.016 * Math.sin(15 * a);
    return [15 + 58 * k * Math.cos(a), 43 + 17 * k * Math.sin(a) - 12 * Math.cos(a) + r() - 0.5];
  });
  const wall = [...rim.slice(0, 91),
    ...curve(rim[90], [-42, 76], [-37, 100], [-28, 111]),
    ...curve([-28, 111], [-13, 128], [63, 65], rim[0])];
  path(c, wall);
  const shade = c.createLinearGradient(-42, 55, 52, 80);
  shade.addColorStop(0, p.green);
  shade.addColorStop(0.28, p.leaf);
  shade.addColorStop(0.6, p.light);
  shade.addColorStop(1, p.leaf);
  fill(c, shade, 0.82);
  c.save();
  c.clip();
  pool(c, 5, 56, 86, 38, p.green, 0.53, -0.2);
  pool(c, -14, 107, 34, 24, p.wash, 0.52);
  for (let i = 0; i < 48; i++) {
    const [x, y] = rim[Math.floor(89 * r())];
    const u = -23 + r() * 16;
    const vein = curve([x, y], [x - 3, y + 13], [(x + u) / 2, 106], [u, 119], 20);
    stroke(c, r, vein, t => (1 - t) * 6 + 1, i % 4 ? p.green : p.light, 0.06 + 0.17 * r(), 0.5);
  }
  for (let i = 0; i < 145; i++) {
    const x = 105 * r() - 42, y = 44 + r() * 73;
    dot(c, x, y, 0.4 + 1.8 * r(), 1.5 * r(), i % 3 ? p.wash : p.light, 0.43 * r());
  }
  c.restore();
  line(c, wall, 1.2, p.wash, 0.48);
  path(c, rim);
  fill(c, p.leaf, 0.9);
  fill(c, p.light, 0.56);
  c.save();
  c.clip();
  for (let i = 0; i < 110; i++)
    pool(c, r() * 116 - 43, 21 + 46 * r(), 3 + r() * 15, 4 + r() * 5,
      i % 2 ? p.light : p.green, 0.22 * r(), -0.3);
  c.restore();
  stroke(c, r, rim, () => 2.5, p.straw, 0.73);
  for (const [a, b] of [[-45, 1], [-34, -7], [-28, 6], [-17, -1], [-9, 10], [-8, -10],
    [6, 2], [15, -8], [20, 9], [32, 0], [43, -5], [44, 5]]) {
    const x = a + 15, y = b + 43 - a * 0.207;
    dot(c, x, y + 1, 4.3, 2.2, p.light, 0.5, -0.18);
    dot(c, x, y, 2.6 + 1.5 * r(), 1.4 + 0.67 * r(), p.green, 0.71, -0.18);
    dot(c, x - 0.4, y - 0.34, 2.6, 1.1, p.eye, 0.56, -0.22);
  }
}

export function perch(p: Paint) {
  return plate('perch', [-205, -23, 296, 339], (c, r) => {
    pod(c, p, r);
    insect(c, p, r);
  }, 3);
}
