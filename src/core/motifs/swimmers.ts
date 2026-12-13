import { clamp } from '../math';
import { paintFish, type FishPose } from './fishArt.js';
export type Swimmer = Pick<
  FishPose,
  'pattern' | 'seed' | 'alpha' | 'angle' | 'bend' | 'tailScale'
> & {
  x: number;
  y: number;
  scale: number;
  phase: number;
  rate: number;
};

// 以吻端定位。大鱼向右上收头，朱砂鱼从左下穿入，最远一尾迎面游回。
export const school: Swimmer[] = [
  {
    x: 1100,
    y: 624,
    scale: 0.4,
    angle: -0.9,
    bend: 1.73,
    seed: 13,
    phase: 4,
    rate: 1.32,
    alpha: 0.72,
    pattern: 'cap',
  },
  {
    x: 558,
    y: 800,
    scale: 0.52,
    angle: 3.21,
    bend: 0.15,
    seed: 59,
    phase: 2.1,
    rate: 1.06,
    alpha: 0.94,
    pattern: 'koi',
  },
  {
    x: 952,
    y: 509,
    scale: 1.12,
    angle: 2.09,
    bend: 1.56,
    seed: 91,
    phase: 0.3,
    rate: 0.88,
    alpha: 1,
    pattern: 'ink',
  },
];

type Silhouette = { seed: number; x: number; y: number; scale: number; paths: Path2D[] };

export function swimmers(c: CanvasRenderingContext2D, dark: boolean) {
  const outlines: Silhouette[] = [];
  const impulses = new Map<number, number>();
  const touching = new Set<number>();
  // 用独立、无缩放的上下文测试鱼身和两片尾鳍，坐标不受主画布 DPR 影响。
  const probe = document.createElement('canvas').getContext('2d')!;
  function hit(x: number, y: number, time: number, dx = 0, dy = 0) {
    let crossed = false;
    const steps = Math.min(80, Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6)));
    for (const f of outlines) {
      const { scale, seed } = f;
      probe.lineWidth = 5 / scale;
      const inside = (t: number) => {
        const u = (x - dx * t - f.x) / scale,
          v = (y - dy * t - f.y) / scale;
        if (Math.abs(u) > 660 || Math.abs(v) > 660) return false;
        return f.paths.some(
          (path) => probe.isPointInPath(path, u, v) || probe.isPointInStroke(path, u, v),
        );
      };
      const contact = inside(0);
      let swept = contact;
      for (let j = 1; !swept && j < steps; j++) swept = inside(j / steps);
      if (swept && !touching.has(seed) && time - (impulses.get(seed) ?? -Infinity) > 1.85)
        impulses.set(seed, time);
      if (contact) touching.add(seed);
      else touching.delete(seed);
      crossed ||= swept;
    }
    return crossed;
  }
  function paint(
    f: Swimmer,
    pose: Omit<FishPose, 'tailImpulse'> & { x: number; y: number },
    time: number,
    x: number,
    y: number,
    scale: number,
  ) {
    const u = clamp((time - (impulses.get(f.seed) ?? -Infinity)) / 1.32, 0, 1);
    const tailImpulse = Math.sin(Math.PI * u) ** 2 * Math.sin(2 * Math.PI * u);
    c.save();
    c.translate(pose.x, pose.y);
    c.scale(f.scale, f.scale);
    const paths = paintFish(c, { ...pose, tailImpulse }, dark);
    outlines.push({
      paths,
      seed: f.seed,
      x: x + pose.x * scale,
      y: y + pose.y * scale,
      scale: scale * f.scale,
    });
    c.restore();
  }
  return {
    hit,
    paint,
    begin() {
      outlines.length = 0;
    },
    release() {
      touching.clear();
    },
    reset() {
      touching.clear();
      impulses.clear();
    },
  };
}
