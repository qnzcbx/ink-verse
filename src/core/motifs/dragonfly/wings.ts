import { smooth } from '../../brushes/geometry.js';
import { dot, fill, line, path, pool, type Point, type Ctx } from '../peach/brush';
import { plate, type Paint } from './ink';

// 翼面坐标从翼根起，前缘略挺，后缘弧度较大。只留几条主脉和断续横脉。
function membrane(p: Paint, id: number, span: number, breadth: number) {
  return plate('wing' + id, [-4, -26, span + 10, 52], (c, r) => {
    const at = (t: number, cross: number): Point => {
      const chord = breadth * Math.sin(Math.PI * t) ** 0.53 * (0.43 + 0.86 * t);
      return [span * t, chord * (cross - 0.42) + (id % 2 ? 3 : -3) * Math.sin(t * Math.PI)];
    };
    const edge = (cross: number) => Array.from({ length: 65 }, (_, i) => at(i / 64, cross));
    const front = edge(0), back = edge(1);
    path(c, [...front, ...back.slice().reverse()]);
    const g = c.createLinearGradient(0, 0, span, 0);
    g.addColorStop(0, p.straw + '79');
    g.addColorStop(0.3, p.silk + '21');
    g.addColorStop(0.68, p.silk + '0c');
    g.addColorStop(1, p.silk + '37');
    fill(c, g, id < 2 ? 0.87 : 0.72);
    c.save();
    c.clip();
    for (let i = 0; i < 27; i++) {
      const t = r();
      pool(c, ...at(t, r()), 6 + r() * 14, 2 + r() * 6, p.silk, 0.072 * r());
    }
    for (const [v, end] of [[0.14, 0.84], [0.4, 0.96], [0.7, 0.74]]) {
      const vein = Array.from({ length: 33 }, (_, i) =>
        at(i / 32 * end, v + 0.045 * Math.sin(i * 0.23 + id) + 0.23 * (i / 32) ** 6));
      line(c, vein, v < 0.3 ? 0.74 : 0.57, p.wash, v < 0.3 ? 0.45 : 0.33);
    }
    for (let i = 0; i < 12; i++) {
      const t = 0.1 + i * 0.064 + 0.053 * r();
      const a = i % 3 === 0 ? 0.03 : 0.27;
      line(c, [at(t, a), at(t + 0.018, 0.51), at(t + 0.016 + 0.073 * r(), i % 3 ? 1 : 0.68)],
        0.5 + r() * 0.23, p.silk, 0.16 + 0.16 * r());
    }
    c.restore();
    line(c, front, 0.86, p.wash, 0.49);
    line(c, back, 0.7, p.wash, 0.31);
    line(c, front.slice(0, 14), 1.5, p.rust, 0.54);
    // 翅痣和翅结。
    dot(c, ...at(0.8 + r() * 0.07, 0.06), 5.4, 1.16, p.ink, 0.68, 0.09);
    dot(c, ...at(0.51, 0.01), 1.65, 0.96, p.ink, 0.62);
    for (let i = 0; i < 20; i++)
      dot(c, ...at(r(), r() < 0.7 ? 0.02 : 0.98), r() * 1.6, 0.6, p.wash, 0.42 * r());
  }, 3);
}

const start = 2100, riseTime = 1500, delay = 150, hold = 400, fallTime = 2350;
const peak = start + riseTime + delay, descent = peak + hold;

export function wingPose(ms: number) {
  const phase = ms % 14000;
  if (phase <= start || phase >= descent + fallTime + delay) return 0;
  return phase >= peak && phase <= descent ? peak : phase;
}

export function wings(p: Paint) {
  // 两对翼共用胸节坐标。抬翼时保持翼展实长，按仰角和前后扫角投影到画面。
  const specs = [
    [-6, -8, -1, 132, 20, 0.345, 0.52, 0.145],
    [ 7, -7,  1, 148, 21, 0.157, 0.51, 0.132],
    [-9, -4, -1, 154, 24, 0.089, 0.44, 0.104],
    [ 9, -1,  1, 143, 22, -0.054, 0.5, 0.104],
  ];
  const sheets = specs.map(([,,, span, width], i) => membrane(p, i, span, width));
  return (c: Ctx, phase: number) => {
    c.clearRect(-163, -92, 325, 138);
    // 右侧的翼从复眼后穿过，眼面不叠加翅脉。
    c.save();
    c.beginPath();
    c.rect(-163, -92, 325, 138);
    c.moveTo(35, -4);
    c.ellipse(24, -4, 11, 12, 0, 0, Math.PI * 2);
    c.clip('evenodd');
    for (const [i, [x, y, side, , , angle, sweep, rise]] of specs.entries()) {
      const time = phase - (i < 2 ? 0 : delay);
      const lift = smooth((time - start) / riseTime) - smooth((time - descent) / fallTime);
      const pitch = angle + rise * lift;
      const dx = Math.cos(pitch) * Math.cos(sweep - lift * 0.086);
      const dy = -Math.sin(pitch);
      c.save();
      c.translate(x, y);
      c.scale(side, 1);
      c.rotate(Math.atan2(dy, dx));
      c.scale(Math.hypot(dx, dy), Math.cos(0.28 + lift * 0.24));
      c.globalAlpha = (p.dark ? 0.73 : 1) * (i < 2 ? 1 : 0.9);
      sheets[i](c, 0, 0);
      c.restore();
    }
    c.restore();
  };
}
