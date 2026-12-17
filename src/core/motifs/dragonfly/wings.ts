import { smooth } from '../../brushes/geometry.js';
import { dot, fill, line, path, pool, type Point, type Ctx } from '../peach/brush';
import { stroke } from '../geese/ink';
import { hinges, silhouette } from './body';
import { plate, type Paint } from './ink';

// 前翅狭长，后翅的臀区在近根处展开。用同一翼面坐标定位轮廓、脉络与翅痣。
function membrane(p: Paint, id: number, span: number) {
  const hind = id % 2 === 1;
  return plate(
    'wing' + id,
    [-4, -28, span + 10, 57],
    (c, r) => {
      const at = (t: number, cross: number): Point => {
        const tip = Math.sqrt(Math.max(0, 1 - t ** 5));
        const width = hind
          ? (22 + 5 * Math.sin(t * Math.PI) - 5 * t) * (1 - Math.exp(-17 * t))
          : (10 + 16 * t) * (1 - Math.exp(-6.6 * t));
        const lead = (hind ? -0.35 : -0.52) - (hind ? 0.13 : 0.07) * Math.sin(t * Math.PI);
        return [span * t, (cross + lead) * width * tip - 2.4 * Math.sin(t * Math.PI)];
      };
      const trace = (a: number, b: number, f: (t: number) => number) =>
        Array.from({ length: 81 }, (_, i) => {
          const t = a + (b - a) * (1 - (1 - i / 80) ** 2);
          return at(t, f(t));
        });
      const front = trace(0, 1, () => 0),
        back = trace(0, 1, () => 1);
      path(c, [...front, ...back.slice().reverse()]);
      const tint = c.createLinearGradient(0, 0, span, 0);
      tint.addColorStop(0, p.rust + '86');
      tint.addColorStop(0.21, p.straw + '28');
      tint.addColorStop(0.53, p.silk + '09');
      tint.addColorStop(0.79, p.silk + '03');
      tint.addColorStop(1, p.wash + '24');
      fill(c, tint, 0.77);
      c.save();
      c.clip();
      for (let i = 0; i < 32; i++) {
        const t = r();
        pool(c, ...at(t, r()), 5 + r() * 14, 2 + r() * 7, i % 3 ? p.silk : p.straw, 0.09 * r());
      }
      // 纵脉从基部扇出，翅结之后径脉再分叉。后缘只以断线提示。
      const node = (hind ? 0.43 : 0.53) + r() * 0.035;
      const radius = (t: number) => 0.24 + 0.12 * Math.sin(t * 3.9) + 0.19 * t;
      const veins: [number, number, (t: number) => number, number][] = [
        [0, node, (t) => 0.14 * Math.sin((Math.PI * t) / node), 0.83],
        [0, 0.963, (t) => 0.16 + 0.062 * Math.sin(t * 5.6), 0.73],
        [0, 0.966, radius, 0.75],
        [node, 0.93, (t) => radius(t) - 0.23 * smooth((t - node) / 0.36), 0.5],
        [0.12, 0.85, (t) => radius(t) + 0.43 * smooth((t - 0.12) / 0.73), 0.64],
        [0, 0.58, (t) => 0.44 + 0.51 * smooth(t / 0.6), 0.63],
      ];
      if (hind) veins.push([0, 0.27, (t) => 0.48 + 0.51 * smooth(t / 0.27), 0.61]);
      for (const [a, b, fn, w] of veins) {
        const vein = trace(a, b, fn);
        line(c, vein, w * 0.65, p.wash, 0.33);
        stroke(c, r, vein, (t) => w * (1.36 - t * 0.68), p.silk, 0.56, 0.49);
      }
      // 相邻行错位，保留不完整的小室，外缘尤淡。
      let prev: Point[] = [];
      for (let row = 0; row <= 5; row++) {
        const cells: Point[] = [];
        for (let col = 0; col < 20; col++) {
          const t = 0.064 + (col + 0.48 * (row % 2) + 0.43 * r()) * 0.046;
          const cross = row === 0 ? 0 : row === 5 ? 1 : row / 5 + (r() - 0.5) * 0.105;
          const q = at(t, cross);
          cells.push(q);
          if (row && r() < 0.78) {
            const a = prev[col];
            const mid: Point = [(a[0] + q[0]) / 2 + r() - 0.5, (a[1] + q[1]) / 2];
            line(c, [a, mid, q], 0.38 + 0.19 * r(), p.wash, 0.085 + 0.17 * r());
          }
          if (row > 0 && row < 5 && col && r() < 0.52)
            line(c, [cells[col - 1], q], 0.4, p.silk, 0.08 + 0.14 * r());
        }
        prev = cells;
      }
      c.restore();
      line(c, front, 0.62, p.wash, 0.36);
      stroke(c, r, front, (t) => 1.4 - t * 0.61, p.ink, 0.41, 0.48);
      line(c, back, 0.54, p.silk, 0.3);
      stroke(c, r, back, () => 0.89, p.wash, 0.35, 0.55);
      stroke(c, r, front.slice(0, 10), (t) => 2.2 - t, p.rust, 0.85);
      const mark = 0.81 + 0.045 * r();
      path(c, [at(mark, 0), at(mark + 0.065, 0), at(mark + 0.058, 0.115), at(mark + 0.012, 0.117)]);
      fill(c, p.ink, 0.74);
      dot(c, ...at(node, 0.01), 1.72, 0.83, p.ink, 0.71);
    },
    3,
  );
}

const start = 2100,
  riseTime = 1500,
  delay = 150,
  hold = 400,
  fallTime = 2350;
const peak = start + riseTime + delay,
  descent = peak + hold;

export function wingPose(ms: number) {
  const phase = ms % 14000;
  if (phase <= start || phase >= descent + fallTime + delay) return 0;
  return phase >= peak && phase <= descent ? peak : phase;
}

export function wings(p: Paint) {
  // 远侧前后翅、近侧前后翅。保持翅长，绕胸节抬起时只改变投影。
  const specs = [
    [151, 0.144, 0.48, 0.127, 0],
    [157, -0.091, 0.47, 0.112, 114],
    [139, 0.328, 0.51, 0.148, 43],
    [154, 0.085, 0.44, 0.101, delay],
  ];
  const sheets = specs.map(([span], i) => membrane(p, i, span));
  const far = silhouette();
  far.rect(-167, -94, 332, 141);
  return (c: Ctx, phase: number) => {
    c.clearRect(-167, -94, 332, 141);
    for (const [i, [, angle, sweep, rise, lag]] of specs.entries()) {
      const time = phase - lag;
      const lift = smooth((time - start) / riseTime) - smooth((time - descent) / fallTime);
      const pitch = angle + rise * lift;
      const dx = Math.cos(pitch) * Math.cos(sweep - lift * 0.086);
      const dy = -Math.sin(pitch);
      c.save();
      if (i < 2) c.clip(far, 'evenodd');
      c.translate(...hinges[i]);
      c.scale(i < 2 ? 1 : -1, 1);
      c.rotate(Math.atan2(dy, dx));
      c.scale(Math.hypot(dx, dy), Math.cos(0.28 + lift * 0.24));
      c.globalAlpha = (p.dark ? 0.77 : 0.9) * (i < 2 ? 0.87 : 1);
      sheets[i](c, 0, 0);
      c.restore();
    }
  };
}
