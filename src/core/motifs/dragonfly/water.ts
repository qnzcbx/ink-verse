import { noise, TAU } from '../../brushes/geometry.js';
import { dot, drag, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
import { stroke } from '../geese/ink';
import { curve, plate, type Paint } from './ink';

// 横笔两头枯断，倒影切成错开的短段。
function wash(c: Ctx, p: Paint, r: Random, x: number, y: number, w: number, h: number, a: number) {
  pool(c, x, y, w * 0.69, h, p.mist, a * 0.36);
  for (let i = 0; i < 30; i++) {
    const u = x + (r() - 0.5) * w, v = y + (r() - 0.5) * h;
    const width = r() * w * 0.44;
    const color = i % 3 ? p.mist : p.wash;
    if (i % 2) dot(c, u, v, width * 0.54, 0.5 + 1.5 * r(), color, a * 0.34 * r(), 0.06 * r() - 0.03);
    drag(c, r, u, v, width, r() * 2 - 1, 1 + 4.5 * r(), color, a * r());
  }
}

export function water(p: Paint) {
  return plate('ripples', [-476, -24, 718, 153], (c, r) => {
    wash(c, p, r, 18, 3, 186, 13, 0.5);
    wash(c, p, r, 9, 26, 218, 15, 0.27);
    wash(c, p, r, -69, 46, 192, 18, 0.49);
    wash(c, p, r, -179, 74, 281, 27, 0.35);
    wash(c, p, r, -292, 60, 169, 11, 0.41);
    for (let i = 0; i < 80; i++) {
      const t = r(), y = t * 58;
      const x = 4 * Math.sin(y * 0.5) + 9 * t + (r() - 0.5) * (11 + y * 0.48);
      dot(c, x, y, 1 + r() * 9, 0.48 + r() * 1.8, p.green, 0.24 * r() * (1 - t));
    }
    for (const [w, h] of [[22, 4], [44, 7], [72, 10], [105, 13]]) {
      const arc: Point[] = Array.from({ length: 121 }, (_, i) => {
        const t = TAU * i / 120;
        return [Math.cos(t) * w - 0.1 * w, Math.sin(t) * h + r() * 0.76 - 2 * Math.cos(t)];
      });
      stroke(c, r, arc, () => 2.2, p.wash, 0.47 - w * 0.0026, 0.5);
      line(c, arc.slice(8, 53), 1, p.light, 0.73);
    }
  });
}

export function wavelets(p: Paint) {
  return plate('wavelets', [-182, -60, 388, 120], (c, r) => {
    wash(c, p, r, -44, 15, 145, 14, 0.34);
    wash(c, p, r, 38, -10, 170, 15, 0.29);
    wash(c, p, r, 93, -26, 64, 3, 0.29);
  });
}

function pad(c: Ctx, p: Paint, r: Random, x: number, y: number, w: number, h: number, turn: number) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(w / 100, h / 100);
  const start = r() * TAU, cut = start + 1.9;
  const rim: Point[] = Array.from({ length: 280 }, (_, i) => {
    const t = start + TAU * i / 280;
    const lobes = Math.abs(Math.cos(t * 6.5)) ** 0.56;
    const split = Math.max(0, 1 - Math.abs(t - cut) * 23);
    const radius = 84 + 13 * lobes + 18 * (noise(i / 14, x, 37) - 0.5) + r() * 4 - split * 66;
    return [radius * Math.cos(t), radius * Math.sin(t)];
  });
  path(c, rim);
  const g = c.createLinearGradient(-22, -88, 17, 92);
  g.addColorStop(0, p.green);
  g.addColorStop(0.47, p.leaf);
  g.addColorStop(1, p.leaf + '94');
  fill(c, g, 0.6);
  c.save();
  c.clip();
  for (let i = 0; i < 165; i++) {
    const t = i * 2.4, d = r() ** 0.5 * 108;
    const u = d * Math.cos(t), v = d * Math.sin(t);
    const color = i % 2 ? p.green : p.light;
    pool(c, u, v, 6 + r() * 31, 8 + r() * 25, color, 0.29 * r(), t);
    dot(c, u, v, r() * 6, r() * 4, color, 0.21 * r(), t);
  }
  for (let i = 0; i < 14; i++) {
    const k = 20 * i, [u, v] = rim[k];
    const a = curve([0, 5], [0.36 * u - 9, 0.37 * v], [0.69 * u, 0.74 * v], [u, v], 24);
    path(c, [...a, ...rim.slice(k + 1, k + 17)]);
    fill(c, i % 2 ? p.light : p.wash, 0.32 * r());
    line(c, a, 1.04, p.green, 0.28);
    stroke(c, r, a, t => 3 * (1 - t) + 0.4, p.light, 0.54, 0.54);
    for (let j = 0; j < 11; j++) {
      const [bx, by] = rim[k + Math.floor(19 * r())];
      const length = 0.08 + r() * 0.38;
      drag(c, r, bx, by, -bx * length, -by * length, 16, j % 2 ? p.light : p.wash, 0.29 * r());
    }
    for (let j = 4; j < 19; j += 4) {
      const [ax, ay] = a[j];
      line(c, [[ax, ay], [ax + u * 0.2 + v * 0.13, ay + v * 0.2 - u * 0.13]], 0.82, p.light, 0.29);
    }
  }
  c.restore();
  stroke(c, r, rim, () => 2, p.straw, 0.47, 0.57);
  dot(c, 0, 4, 4.9, 4, p.light, 0.92);
  c.restore();
}

export function pads(p: Paint) {
  return plate('pads', [-182, -112, 641, 275], (c, r) => {
    for (const [x, y, w, h] of [[0, 0, 109, 39], [159, 10, 40, 13], [264, 50, 51, 15]]) {
      wash(c, p, r, x, y + h + 8, w * 1.76, 16, 0.49);
      wash(c, p, r, x - 13, y + h + 33, w * 2, 13, 0.26);
      for (let i = 0; i < 44; i++)
        dot(c, x + (r() - 0.5) * 0.46 * w, y + h + r() * 37, 2 + r() * 13, r() * 3, p.green, 0.18 * r());
      pad(c, p, r, x, y, w, h, -0.045 + 0.08 * r());
    }
    // 唯一一枚未开的花苞。
    const stem = curve([102, 0], [107, -24], [110, -39], [116, -57]);
    line(c, stem, 2.1, p.green, 0.63);
    stroke(c, r, stem, () => 2.8, p.wash, 0.47);
    for (let i = 0; i < 28; i++)
      dot(c, 102 + Math.sin(i * 0.53) * 2 + i * 0.25, i * 2, 3 * r(), 2 * r(), p.green, 0.31 * r());
    c.translate(116, -54);
    c.rotate(0.26);
    for (const [x, y, w] of [[-4, -27, 10], [2, -35, 9], [8, -25, 8], [-9, -19, 7], [4, -21, 6]]) {
      const g = c.createLinearGradient(0, y, 0, 0);
      g.addColorStop(0, p.rose);
      g.addColorStop(0.47, p.light);
      g.addColorStop(1, p.green);
      path(c, [...curve([0, 0], [-w, -1], [x - w, y * 0.68], [x, y]),
        ...curve([x, y], [x + w, y * 0.55], [w, -4], [0, 0])]);
      fill(c, g, 0.83);
    }
  }, 2);
}

export function foreground(p: Paint) {
  return plate('close', [-490, -252, 500, 265], (c, r) => {
    line(c, [[-93, 2], [-53, -134]], 6, p.green, 0.41);
    pad(c, p, r, -48, -135, 165, 91, -0.33);
    pad(c, p, r, -257, 12, 198, 114, -0.06);
  });
}
