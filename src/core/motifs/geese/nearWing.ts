import { cubic, lerp, randomFor, smooth } from '../../brushes/geometry.js';
import { dot, fill, path, type Ctx, type Point, type Random } from '../peach/brush';
import { stroke, type Paint } from './ink';

export type WingMotion = { id: number; phase: number; beating: number; glide: number };

function between(a: Point, b: Point, t: number): Point {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
}

// 肩、腕、指端各自沿闭合曲线运动。两次过平取不同的投影，滑翔时仍顺气流微抬。
function joint({ id, phase, beating, glide }: WingMotion, lag: number) {
  // 高处展翅多停一瞬，肩部换向后，腕和长羽在速度最大时随气流向后弯。
  const angle = phase - lag;
  const speed = Math.cos(angle);
  const flex = angle + 0.195 * speed - 0.48 * lag * speed ** 2;
  const rise = Math.sin(flex), sweep = -Math.cos(flex);
  return (high: Point, press: Point, low: Point, fold: Point, rest: Point): Point => {
    const point = between(high, low, (1 - rise) / 2);
    for (const i of [0, 1]) {
      const bias = (press[i] + fold[i] - high[i] - low[i]) / 2;
      point[i] += sweep * (bias * sweep + (press[i] - fold[i]) / 2);
    }
    // 左雁略向后掠，翼根不移。
    if (id === 5) point[0] -= lag * 31 * smooth(rise);
    return between([rest[0], rest[1] - glide * lag * 280], point, beating);
  };
}

type Curve = [Point, Point, Point, Point];

function trace(curve: Curve, r: Random, tooth: number) {
  return Array.from({ length: 21 }, (_, i): Point => {
    const [x, y] = cubic(...curve, i / 20);
    return [x + (r() - 0.5) * tooth, y + (r() - 0.5) * tooth];
  });
}

// 羽轴顺着掌骨带出。笔腹偏向后缘，羽尖圆转后收束。
function feather(c: Ctx, p: Paint, r: Random, curve: Curve, size: number, alpha: number) {
  const axis = trace(curve, r, 0);
  const front: Point[] = [], back: Point[] = [];
  for (let i = 0; i <= 20; i++) {
    const [x, y] = axis[i], t = i / 20;
    const [a, b] = axis[Math.max(0, i - 2)], [u, v] = axis[Math.min(20, i + 2)];
    const w = size * Math.sin(Math.PI * t) ** 0.48 / (Math.hypot(u - a, v - b) || 1);
    const dx = w * (b - v), dy = w * (u - a);
    front.push([x + dx * 0.38 + r() * 0.84, y + dy * 0.38 + r() * 0.84]);
    back.push([x - dx * 0.62 - r() * 1.12, y - dy * 0.62 - r() * 1.12]);
  }
  path(c, [...front, ...back.reverse()]);
  const ink = c.createLinearGradient(...curve[0], ...curve[3]);
  ink.addColorStop(0, p.wash + '19');
  ink.addColorStop(0.5, p.ink + 'ac');
  ink.addColorStop(0.93, p.ink + 'f4');
  fill(c, ink, alpha);
  stroke(c, r, axis, t => size * 0.7 * Math.sin(Math.PI * t), p.ink, alpha * 0.74, 0.4);
}

// 两翼共用肩、腕、指端的发力时刻。远侧投影较短，过平时露背，下压时转到尾后。
function joints(m: WingMotion) {
  return { arm: joint(m, 0.03), hand: joint(m, 0.15), fingers: joint(m, 0.22), outer: joint(m, 0.29) };
}

export function backWing(c: Ctx, p: Paint, m: WingMotion) {
  const r = randomFor('back:' + m.id);
  const { arm, hand, fingers, outer } = joints(m);
  // 远侧沿背向后展开，滑翔时让外侧长羽在浅色翼腹之外分开收锋。
  const wrist = hand([-28, -48], [-9, -26], [-23, 19], [-5, -24], [-7, -28]);
  const heel = hand([-56, -37], [-37, -13], [-53, 13], [-34, -15], [-39, -16]);
  const leading: Curve = [[12, -7],
    arm([-19, -17], [3, -17], [5, 5], [2, -14], [4, -17]),
    arm([-19, -38], [-1, -23], [-9, 16], [2, -21], [2, -24]), wrist];
  const trailing: Curve = [[-19, 0],
    arm([-41, -5], [-27, -5], [-33, 7], [-26, -6], [-29, -4]),
    arm([-52, -24], [-33, -11], [-45, 9], [-30, -12], [-34, -13]), heel];
  const palm = hand([-49, -54], [-30, -35], [-43, 29], [-24, -34], [-30, -39]);
  const bend = fingers([-70, -62], [-52, -41], [-64, 38], [-44, -41], [-58, -44]);
  const tip = outer([-86, -80], [-72, -46], [-86, 43], [-62, -47], [-80, -50]);
  const second = outer([-94, -73], [-75, -40], [-92, 37], [-65, -41], [-84, -44]);
  const third = outer([-91, -64], [-70, -34], [-89, 31], [-60, -36], [-79, -38]);
  const fourth = outer([-84, -55], [-63, -28], [-82, 26], [-55, -30], [-72, -32]);
  const last = outer([-73, -46], [-52, -21], [-70, 20], [-46, -23], [-56, -24]);
  const spread = 0.38 + 0.24 * smooth(Math.sin(m.phase - 0.29)) * m.beating;
  c.save();
  // 侧翼转到窄面时，叠在一起的羽片少积一层墨。
  c.globalAlpha *= 0.77 - 0.22 * smooth((16 - Math.abs(tip[1] - last[1])) / 11);
  paintWing(c, p, r, { leading, trailing, palm, bend, tip, second, third, fourth, last, spread });
  c.restore();
}

export function frontWing(c: Ctx, p: Paint, m: WingMotion) {
  const r = randomFor('front:' + m.id);
  const { arm, hand, fingers, outer } = joints(m);
  // 肩到腕的前后缘。肘部内收，次级飞羽在后缘撑出弧面。
  const wrist = hand([7, -47], [-42, -19], [3, 25], [-26, -12], [-38, -12]);
  const heel = hand([-41, -43], [-52, 4], [-39, 17], [-48, 3], [-51, 8]);
  const leading: Curve = [[16, -8],
    arm([3, -19], [1, -9], [10, -2], [5, -5], [1, -6]),
    arm([4, -35], [-18, -22], [13, 12], [-11, -16], [-21, -16]), wrist];
  const trailing: Curve = [[-29, 2],
    arm([-44, -6], [-36, 5], [-33, 9], [-31, 5], [-37, 8]),
    arm([-46, -29], [-47, 4], [-36, 13], [-42, 2], [-45, 6]), heel];

  // 腕骨延伸到掌端，外侧几根长羽的弧线先并行再散开。
  const palm = hand([-6, -65], [-68, -17], [-12, 40], [-46, -19], [-67, -8]);
  const tip = outer([-30, -107], [-110, -2], [-44, 53], [-82, -7], [-110, 19]);
  const second = outer([-40, -104], [-106, 4], [-54, 50], [-80, -4], [-105, 23]);
  const third = outer([-48, -96], [-99, 6], [-61, 45], [-74, -1], [-98, 24]);
  const fourth = outer([-52, -83], [-88, 8], [-63, 38], [-67, 0], [-89, 24]);
  const last = outer([-50, -67], [-76, 8], [-56, 30], [-61, 1], [-78, 21]);
  const bend = fingers([-28, -81], [-86, -11], [-24, 49], [-63, -14], [-89, 4]);
  const spread = smooth(Math.sin(m.phase - 0.29)) * m.beating;
  paintWing(c, p, r, { leading, trailing, palm, bend, tip, second, third, fourth, last, spread });
}

type Wing = {
  leading: Curve; trailing: Curve; palm: Point; bend: Point;
  tip: Point; second: Point; third: Point; fourth: Point; last: Point; spread: number;
};

// 两侧按同样的顺序铺翼腹、叠飞羽，再以覆羽的淡墨接回肩背。
function paintWing(c: Ctx, p: Paint, r: Random, wing: Wing) {
  const { leading, trailing, palm, bend, tip, second, third, fourth, last, spread } = wing;
  const wrist = leading[3], heel = trailing[3];
  const belly = (t: number, q: number) => between(cubic(...leading, t), cubic(...trailing, t), q);
  const wash = c.createLinearGradient(...belly(0, 0.44), ...tip);
  wash.addColorStop(0, p.wash + '2a');
  wash.addColorStop(0.31, p.wash + '7a');
  wash.addColorStop(0.7, p.wash + 'ae');
  const knuckle = between(palm, bend, 0.55);
  path(c, [...trace(leading, r, 1.2), ...trace([wrist, palm, palm, knuckle], r, 1.1),
    ...trace([knuckle, between(third, heel, 0.43), last, heel], r, 2.3),
    ...trace(trailing, r, 3.2).reverse()]);
  fill(c, wash);

  // 次级飞羽沿前臂相叠，向肘部收短。回收时缩进翼腹。
  const fan = 0.36 + 0.64 * spread;
  for (let i = 0; i < 7; i++) {
    const t = 0.05 + i * 0.14;
    feather(c, p, r, [belly(t + 0.22, 0.36), belly(t + 0.23, 0.66),
      belly(t + 0.07, 0.88), belly(t, 1 + 0.12 * r())], fan * (9 + r() * 4), 0.31 + r() * 0.3);
  }
  const primaries = [tip, second, third, fourth, between(fourth, last, 0.57), last, between(last, heel, 0.45)];
  for (let i = primaries.length - 1; i >= 0; i--) {
    const end = primaries[i], q = i / 6;
    const root = between(palm, belly(0.87, 0.31), q);
    const arc = between(bend, between(heel, end, 0.7), q);
    arc[0] -= 10 * spread * Math.sin(q * Math.PI);
    const shaft: Curve = [root, between(root, arc, 0.45), arc, end];
    feather(c, p, r, shaft, (6.6 + 6 * q + 3 * Math.sin(q * 4)) * (0.68 + 0.32 * spread), 0.91 - 0.26 * q);
  }

  const brush = (curve: Curve, size: number, color: string, alpha: number) =>
    stroke(c, r, trace(curve, r, 0.4), t => size * Math.sin(t * 3.08) ** 0.72, color, alpha);
  brush(leading, 4, p.ink, 0.53);
  brush([belly(0, 0.26), belly(0.47, 0.4), wrist, palm], 13, p.wash, 0.56);
  brush([belly(0.02, 0.75), belly(0.62, 0.69), belly(0.97, 0.71), palm], 11, p.paper, 0.38);
  brush([belly(0.6, 0.38), belly(0.94, 0.48), between(palm, heel, 0.2), palm], 9, p.ink, 0.65);
  brush([belly(0.38, 0.31), belly(0.92, 0.08), palm, bend], 10, p.wash, 0.53);
  for (let i = 0; i < 90; i++) {
    const t = r(), q = r(), [x, y] = belly(t, q);
    dot(c, x, y, 0.6 + r() * 4, 0.4 + r() * 2.8,
      i % 4 ? p.wash : p.paper, r() * 0.31, -0.4);
  }
}
