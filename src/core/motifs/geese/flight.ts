import { randomFor, smooth, TAU } from '../../brushes/geometry.js';
import { dot, drag, fill, line, path, type Ctx, type Point, type Random } from '../peach/brush';
import { stroke, type Paint } from './ink';
import { backWing, frontWing, type WingMotion } from './nearWing';

function wash(c: Ctx, r: Random, outline: Point[], color: string, a: number) {
  const border: Point[] = [];
  for (let i = 0; i < outline.length; i++) {
    const [x, y] = outline[i], [u, v] = outline[(i + 1) % outline.length];
    // 每段固定取样，翼面转动时墨点不重新跳位。
    const n = 9;
    for (let k = 0; k < n; k++)
      border.push([x + (u - x) * k / n + (r() - 0.5) * 1.4, y + (v - y) * k / n + (r() - 0.5) * 1.4]);
  }
  path(c, border);
  fill(c, color, a);
}

// 从肩到肘、腕再到翼尖。收翼时腕先转，外段迟一步，远翼露出不同的投影。
function wing(c: Ctx, p: Paint, r: Random, lift: number, tip: number, far: boolean) {
  const span = Math.sqrt(1 - 0.9 * lift * lift);
  const across = far ? 5 - span ** 2 * 30 : 4 + span ** 2 * 31;
  const rise = far ? -14 * span : (10 + 6 * lift) * span;
  const elbow: Point = [-3 - across * 0.48, -7 - lift * 31 + rise];
  const wrist: Point = [2 - across * 0.83, -8 - lift * 59 + rise];
  const [u, v] = wrist;
  const spread = Math.abs(lift) * 0.65 + 0.35;
  const a = far ? 0.35 : 0.78;
  const [ex, ey] = elbow;
  // 外翼的长笔向后散开，腕部压入次级飞羽的短笔。
  const x = u - 43 - across * 0.56;
  const y = v - 49 * tip + rise;
  wash(c, r, [[20, -8], [ex + 8, ey + 7], wrist, [x + 14, y + 22 * tip],
    [x + 2, y + 43 * tip], [u - 48 * spread, v + 11 * lift],
    [ex - 37 * spread, ey + 11 * lift], [-31, 2], [-6, 5]], p.wash, a * 0.84);
  wash(c, r, [[18, -8], [ex + 4, ey], wrist, [u - 23 * spread, v - 2 * tip],
    [ex - 7, ey + 3], [-7, -9]], p.ink, a * 0.35);
  for (let i = 0; i < 5; i++) {
    const q = i / 4;
    const sx = u - q * 30 * spread, sy = v + q * 15 * lift;
    const dx = x - sx - 12 * Math.sin(q * 2.46) + r() * 9;
    const dy = y - sy + (q * 44 + 10 * r()) * tip;
    const bundle = Array.from({ length: 19 }, (_, k): Point => {
      const t = k / 18;
      return [sx + t * dx + Math.sin(Math.PI * t) * 2, sy + t * dy + lift * Math.sin(Math.PI * t) * 3];
    });
    stroke(c, r, bundle, t => 1.1 + (1 - t ** 2) * (10 + i), p.ink, a * (1 - q * 0.34), 0.37);
    for (let j = 0; j < 8; j++) {
      const [tx, ty] = bundle[Math.floor(r() * 19)];
      dot(c, tx + r() * 8 - 4, ty + r() * 6 - 3, 0.5 + 2.7 * r(), r() * 1.4,
        p.ink, a * r(), Math.atan2(dy, dx));
    }
  }
  for (let i = 0; i < 86; i++) {
    const t = r(), j = r();
    const xx = -8 + t * (u + 6) - Math.sin(t * Math.PI) * 5 + (j - 0.72) * 53 * spread;
    const yy = -4 + t * (v + 3) - 5 * j;
    dot(c, xx, yy, 0.7 + r() * 3, 0.4 + r() * 2.2,
      i % 5 ? p.wash : p.paper, a * r() * 0.53, -0.35);
  }
}

function goose(c: Ctx, p: Paint, id: number, lift: number, tip: number, distant: boolean, motion?: WingMotion) {
  const r = randomFor('flight:' + id);
  if (distant) {
    line(c, [[-54, 13], [7, -3], [61, -19], [85, -17]], 5.3, p.ink, 0.89);
    dot(c, 0, 0, 27, 8, p.wash, 0.88, -0.29);
    for (const side of [-1, 1]) {
      const x = side * (36 - 22 * Math.abs(lift));
      wash(c, r, [[6, -5], [x * 0.68, -34 * lift], [x - 53, -64 * tip + 14 * side],
        [x - 29, -35 * tip + 13 * side], [x - 32, -28 * lift], [-18, 4]], p.wash, 0.87);
      drag(c, r, -9, -5, x - 30, -49 * tip + 9 * side, 16, p.wash, 0.72);
    }
    return;
  }
  if (motion) {
    backWing(c, p, motion);
    // V1 远侧翼在两只雁身上各消耗固定次数的取样。保留躯干、颈背原来的墨纹。
    const offset = id === 5 ? 1931 : 2131;
    for (let k = 0; k < offset; k++) r();
  } else wing(c, p, r, lift * 0.91, tip * 0.89, true);
  // 双足贴腹向后收拢，尾下只留两道分叉的墨痕。
  wash(c, r, [[-15, -3], [-51, 7], [-60, 15], [-33, 13], [-11, 8]], p.ink, 0.86);
  for (const d of [0, 5]) {
    line(c, [[-19, 6], [-48, 14 + d], [-63 + d, 19 + d]], 1.88, p.ink, 0.94);
    dot(c, -64 + d, 19 + d, 6.3, 1.76, p.ink, 0.91, -0.32);
    drag(c, r, -60 + d, 18 + d, -16, 6, 3.5, p.ink, 0.98);
  }
  wash(c, r, [[-46, 9], [-29, -7], [-10, -12], [14, -12], [30, -10],
    [39, -12], [27, -1], [8, 10], [-10, 13], [-34, 12]], p.wash, 0.69);
  wash(c, r, [[-31, 11], [3, 0], [27, -6], [18, 2], [-3, 10]], p.paper, 0.72);
  drag(c, r, -44, 6, 46, -13, 10, p.ink, 0.65);
  // 挑出细长的颈背与额顶，颊下留纸。
  c.beginPath();
  c.moveTo(21, -10);
  c.bezierCurveTo(42, -14, 60, -21, 65, -25);
  c.quadraticCurveTo(78, -33, 84, -23);
  c.lineTo(99, -20);
  c.lineTo(83, -19);
  c.bezierCurveTo(69, -18, 69, -21, 61, -17);
  c.quadraticCurveTo(41, -11, 25, -3);
  fill(c, p.ink, 0.94);
  dot(c, 71, -22.1, 5.4, 2.8, p.paper, 0.9, -0.29);
  dot(c, 80, -24.3, 0.95, 0.77, p.paper, 0.85);
  drag(c, r, 23, -8, 39, -14, 5, p.ink, 0.56);
  for (let i = 0; i < 60; i++) {
    const x = r() * 61 - 39;
    dot(c, x, -x * 0.2 + (r() - 0.5) * 15, r() * 2.9, 1.4 * r(),
      i % 4 ? p.wash : p.paper, r() * 0.47, -0.21);
  }
  if (motion) frontWing(c, p, motion);
  else wing(c, p, r, lift, tip, false);
}

// 横向位置、高低差、相对大小、静帧翼相。
const flock = [
  [0.154, 3, 0.17, 0.49], [0.19, 0, 0.24, -0.43], [0.226, -8, 0.31, 0.76],
  [0.273, 19, 0.38, -0.69], [0.355, 8, 0.54, 0.59],
  [0.483, 4, 0.88, 0.97], [0.621, -5, 1, 0.91],
];

export function flight(c: Ctx, p: Paint, w: number, h: number, time: number) {
  const portrait = h > w * 1.1;
  const short = h < 510;
  const size = portrait ? Math.min(w / 925, h / 1020) : Math.min(w / 1550, h / (short ? 1180 : 1010));
  const level = h * (portrait ? 0.188 : short ? 0.171 : 0.16);
  for (const [i, [u, dy, scale, pose]] of flock.entries()) {
    if (portrait && (i === 0 || i === 2)) continue;
    // 以胸部为锚点原地振翅，保持队列与文案区之间的留白。
    const x = portrait ? 0.12 + (u - 0.19) * 1.51 : u;
    const height = level + size * (dy + (0.47 - x) * (portrait ? 92 : 60));
    const s = size * (portrait ? Math.max(0.32, scale) : scale);
    // 各雁的翼相与滑翔起点相错。滑翔时肩腕仍微抬，翼尖滞后。
    const cycle = (time + i * 0.21) % 6;
    const beating = 1 - smooth((cycle - 2.8) / 0.8) + smooth((cycle - 5.36) / 0.64);
    const initial = i % 2 ? Math.asin(pose) : Math.PI - Math.asin(pose);
    const phase = initial + time * TAU * (i < 4 ? 7 : i === 5 ? 6 : 5) / 6;
    const glide = 0.07 + 0.055 * Math.sin(time * TAU / 6 + i);
    // 下扑时外翼向后收短，留出正文上方的水天。
    const beat = (angle: number) => glide + (0.32 + 0.68 * Math.sin(angle) - glide) * beating;
    const lift = beat(phase);
    const tip = beat(phase - 0.29);
    const bob = 3 * Math.sin(time * TAU / 7 + i) - 2.5 * lift;
    c.save();
    c.translate(x * w, height + s * bob);
    c.rotate((i % 2 ? 0.038 : -0.017) + 0.024 * lift);
    c.scale(s, s);
    c.globalAlpha = (0.36 + 0.64 * scale) * (p.dark ? 0.85 : 0.94);
    const motion = i >= 5 ? { id: i, phase, beating, glide } : undefined;
    goose(c, p, i, lift, tip, i < 4, motion);
    c.restore();
  }
}
