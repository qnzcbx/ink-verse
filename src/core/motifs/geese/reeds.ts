import { cubic, noise, randomFor, TAU } from '../../brushes/geometry.js';
import { dot, drag, pool, sheet, settle, type Point, type Ctx, type Random } from '../peach/brush';
import { stroke, type Paint } from './ink';

type Stem = [number, number, number, number, number, number, number, number];
// 根、穗基、穗长、穗弓高度、墨量、暖色比例。
const leftBank: Stem[] = [
  [-80, 798, 34, 405, 192, 106, 0.39, 0.13],
  [-95, 799, 41, 324, 196, 107, 0.71, 0.63],
  [-26, 785, 40, 473, 165, 72, 0.46, 0.05],
  [78, 829, 146, 483, 147, 53, 0.31, 0.12],
  [-22, 813, 139, 488, 148, 88, 0.55, 0.07],
  [31, 816, 201, 408, 211, 114, 0.88, 0.28],
  [87, 832, 243, 565, 138, 103, 0.47, 0.58],
  [121, 839, 162, 469, 209, 117, 0.97, 0.51],
  [196, 863, 249, 563, 187, 82, 0.52, 0.24],
  [202, 863, 374, 534, 196, 89, 1, 0.86],
  [338, 914, 464, 693, 102, 98, 0.52, 0.19],
  [414, 895, 579, 630, 172, 76, 0.94, 0.42],
  [497, 942, 507, 790, 138, 57, 0.28, 0.21],
  [622, 967, 731, 775, 202, 95, 0.78, 0.82],
];
const right: Stem[] = [
  [1317, 965, 1404, 838, 78, 49, 0.43, 0.16],
  [1410, 968, 1471, 820, 154, 90, 0.7, 0.64],
  [1503, 987, 1617, 852, 111, 57, 0.45, 0.24],
];
function curve(a: Point, b: Point, d: Point, e: Point, n: number) {
  return Array.from({ length: n + 1 }, (_, i) => cubic(a, b, d, e, i / n));
}

// 穗枝从弯曲的花轴分出，穗尖迎风压低，末梢留白。
function plume(c: Ctx, r: Random, p: Paint, [,, x, y, w, h,, warm]: Stem) {
  const end = y - h * (0.5 + r() * 0.28);
  const axis = curve([x, y], [x + 0.38 * w, y - h * 1.08],
    [x + 0.77 * w, y - h * 1.09], [x + w, end], 74);
  stroke(c, r, axis, t => 1.9 - 1.6 * t, p.wash, 0.59, 0.61);
  const scale = w / 190;
  for (let i = 0; i < 27; i++) {
    const t = 0.03 + 0.76 * r();
    const [u, v] = axis[Math.floor(74 * t)];
    const length = (0.16 + r() * 0.37) * (1 - t * 0.68) * w;
    const dy = length * ((end - y) / w * (1.4 - 1.9 * t) + r() * 0.85 - 0.13);
    const points = curve([u, v], [u + length * 0.29, v + dy * 0.56 - 7],
      [u + length * 0.89, v + dy - 17 * scale], [u + length, v + dy], 24);
    const color = r() < warm * 0.92 ? p.ochre : p.wash;
    stroke(c, r, points, f => scale * (1 + 5.4 * Math.sin(Math.PI * f)), color, 0.2 + r() * 0.32, 0.61);
    for (let j = 0; j < 15; j++) {
      const k = Math.floor(23 * r());
      const [a, b] = points[k], [e, f] = points[k + 1];
      const angle = Math.atan2(f - b, e - a) + (r() - 0.5) * 0.69;
      const s = scale * (0.54 + 0.61 * r());
      const tone = k > 14 && r() < warm ? p.ochre : color;
      dot(c, a, b + (r() - 0.5) * 9, s * (0.8 + 4 * r()), s * (0.5 + r() * 1.3),
        j % 7 === 0 ? p.paper : tone, 0.26 + r() * 0.6, angle);
      if (k > 16) drag(c, r, a, b, 10 * s * Math.cos(angle), 10 * s * Math.sin(angle), 2.5, tone, 0.42);
    }
  }
}

function blade(c: Ctx, p: Paint, r: Random, x: number, y: number, length: number, dy: number, width: number, a: number) {
  const arch = Math.abs(length) * (0.15 + 0.48 * r());
  const angle = r() * 0.34;
  const path = curve([x, y], [x + length * angle, y - arch * 0.88],
    [x + length * 0.82, y + dy * 0.64 - arch], [x + length, y + dy], 66);
  const color = r() < 0.045 ? p.ochre : r() < 0.55 ? p.ink : p.wash;
  const peak = 0.23 + r() * 0.31;
  stroke(c, r, path, t => 0.24 + width * Math.sin(Math.PI * (t < peak
    ? 0.5 * t / peak : 0.5 + 0.5 * (t - peak) / (1 - peak))) ** 1.6, color, a, 0.55);
  stroke(c, r, path, t => 1.36 - t, color, a * 0.77, 0.42);
  for (let j = 0; j < 13; j++) {
    const k = Math.floor((peak * 0.66 + 0.25 * noise(j, x, 8)) * 66);
    const [u, v] = path[k], [ex, ey] = path[k + 3];
    drag(c, r, u, v, ex - u, ey - v, width * 1.3, color, a * 0.4);
  }
}

// 主茎、节与长叶同稿，摆动的支点始终是根部。
function stalk(p: Paint, spec: Stem, id: number) {
  const [x, y, u, v, w, h, strength] = spec;
  const left = x - 97, top = v - h - 68;
  const c = sheet(Math.ceil(u + w + 76 - left), Math.ceil(y + 130 - top));
  c.translate(-left, -top);
  const r = randomFor('reed:' + id);
  const bend = 17 + 0.16 * (y - v) * r();
  const stem = curve([x, y], [x + 0.11 * (u - x), y - 0.33 * (y - v)],
    [u - bend, v + 0.18 * (y - v)], [u, v], 138);
  stroke(c, r, stem, t => (1 - t) * 2.6 + 0.79, p.ink, 0.91, 0.6);
  for (let j = 0; j < 36; j++) {
    const i = 1 + Math.floor(132 * r());
    const [a, b] = stem[i], [d, e] = stem[i + 4];
    drag(c, r, a, b, d - a, e - b, 1 + 3 * r(), p.ink, 0.53);
  }
  for (let i = 0; i < 4; i++) {
    const k = Math.floor(7 + 29 * i + 12 * r());
    const [a, b] = stem[k], [d, e] = stem[k + 3];
    const angle = Math.atan2(e - b, d - a);
    const wide = (4 - i * 0.65) * (0.75 + r() * 0.44);
    for (let j = 0; j < 8; j++) {
      dot(c, a + (r() - 0.5) * wide * 1.6, b + (r() - 0.5) * 6,
        wide * r() * 2, wide * r(), p.ink, 0.58, angle);
    }
    if (r() < 0.65 && i < 3) {
      const len = Math.min(0.95 * w, (y - v) * 0.5) * (0.44 + 0.7 * r());
      blade(c, p, r, a, b, len, len * (r() - 0.48), 2 + 9 * r(), 0.49 + r() * 0.5);
    }
  }
  // 贴近镜头的几支在节下多停一笔，留下开叉的浓墨。
  const dry = randomFor('reed:dry:' + id);
  if (strength > 0.68) {
    for (let j = 0; j < 16; j++) {
      const k = Math.floor(dry() * 103);
      const [a, b] = stem[k], [d, e] = stem[k + 6];
      drag(c, dry, a, b, d - a, e - b, 2 + 5 * dry(), p.ink, 0.65);
    }
  }
  if (id >= leftBank.length) {
    blade(c, p, dry, x + 28, y - 25, 155, -83, 9, 0.65);
    blade(c, p, dry, x + 70, y - 41, 103, -47, 4.8, 0.49);
  }
  settle(c, 78 + id);
  // 穗在花轴处单独转动。干笔与茎端交叠，避免摇动时露出接缝。
  const head = sheet(w + 85, h + 155);
  head.translate(8 - u, h + 68 - v);
  plume(head, r, p, spec);
  settle(head, 110 + id);
  return { image: c.canvas, x, y, dx: left - x, dy: top - y, strength, id,
    right: id >= leftBank.length, secondary: [2, 6, 12, 13, 14].includes(id),
    head: head.canvas, tipX: u - x, tipY: v - y, headY: -h - 68 };
}

function roots(p: Paint) {
  const c = sheet(1120, 460), r = randomFor('reed:roots');
  c.translate(0, -520);
  for (let i = 0; i < 29; i++) {
    const x = r() ** 1.22 * 804, y = 803 + x * 0.17 + (r() - 0.5) * 90;
    const len = 44 + 177 * r();
    blade(c, p, r, x, y, len, -(0.2 + 0.51 * r()) * len,
      3 + 16 * r() ** 3, 0.25 + 0.56 * r());
  }
  // 根部只见散墨，枯湿交替，向底边和水心留出缺口。
  for (let i = 0; i < 91; i++) {
    const x = r() * 810, y = 818 + 0.156 * x + (r() - 0.5) * 149;
    const s = (0.3 + 0.76 * r()) * (1 - x / 1190);
    const color = i % 5 ? p.wash : p.ink;
    pool(c, x, y + 8, 79 * s, 49 * s, color, 0.2);
    for (let j = 0; j < 66; j++) {
      const a = r() * TAU, d = r() ** 0.55 * (27 + noise(a, x, 10) * 23) * s;
      const u = x + Math.cos(a) * d, v = y + Math.sin(a) * d * 0.74;
      dot(c, u, v, s * (1 + 10 * r()), s * (1 + 7 * r()), color, r() * 0.23, a);
      if (j % 6 === 0) drag(c, r, u, v, 17 * s, -13 * s, 8 * s, color, 0.19);
    }
  }
  for (let i = 0; i < 34; i++) {
    const x = 670 * r(), y = 801 + x * 0.18 + (r() - 0.5) * 73;
    drag(c, r, x - 21, y + 22, 55, -66, 28, p.wash, 0.24);
    pool(c, x, y, 47, 88, p.wash, 0.19, 0.62);
  }
  for (const [x, y, w] of [[28, 743, 74], [81, 789, 85], [168, 829, 72], [373, 892, 60]]) {
    for (let i = 0; i < 54; i++) {
      const d = r() * w;
      drag(c, r, x + d * 0.76 - 33, y - d * 0.9 + r() * 36, 19, -24, 13, p.wash, 0.39);
    }
  }
  settle(c, 411);
  return c.canvas;
}

export function reeds(p: Paint) {
  return { roots: roots(p), stems: [...leftBank, ...right].map((s, i) => stalk(p, s, i)) };
}
