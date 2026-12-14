import { noise, smooth, clamp } from '../brushes/geometry.js';

export type Joint = [number, number];
export const feet: Joint[] = [
  [248, -5],
  [266, 3],
];
export const hocks: Joint[] = [
  [251, -76],
  [263, -70],
];

// 时间只由 Stage 提供。事件窗由时间段索引确定，暂停和受控跳帧不改变下一次动作。
function gesture(t: number, span: number, duration: number, seed: number) {
  const n = Math.floor(t / span);
  const start = n * span + 1 + (span - duration - 2) * noise(n * 3, 0, seed);
  const u = clamp((t - start) / duration);
  return smooth(u * 2.6) * (1 - smooth((u - 0.53) * 2.13));
}

export function standingPose(t: number, sinceTouch: number) {
  const inhale = Math.sin(t * 1.84 + 0.68 * Math.sin(t * 0.56)) * 0.72;
  const turn = gesture(t, 12, 4.2, 31);
  const lift = gesture(t, 17, 5.3, 98) * 0.61;
  // 回望、曲颈、藏喙，起身时先伸颈再转回。自然休息与触碰共用同一动作。
  const span = 34;
  const auto = (t % span) - 12 - noise(Math.floor(t / span) * 3, 2, 57) * 11;
  const fold = (age: number) => smooth(age / 3.25) * (1 - smooth((age - 5.15) / 3.37));
  const tuck = Math.max(fold(auto), fold(sinceTouch));
  const back = smooth(tuck / 0.68),
    nest = smooth((tuck - 0.37) / 0.63);
  const nape: Joint = [
    310 + turn * 4 + lift * 3 + 8 * back - 30 * nest,
    -248 + turn * 3 - lift * 6 - 7 * back + 32 * nest,
  ];
  const head: Joint = [
    321 + turn * 7 + lift * 2 - 20 * back - 35 * nest,
    -264 + turn * 4 - lift * 7 + 9 * back + 55 * nest,
  ];
  const tilt = turn * 0.13 - lift * 0.115 + 0.51 * back + 0.69 * nest;
  const facing = Math.cos(Math.PI * back);
  const blink = Math.max(gesture(t, 5.8, 0.19, 91), smooth((nest - 0.86) / 0.14));
  const open = (age: number) => {
    const raise = smooth((age - 1.41) / 1.13);
    const settle = 0.74 * smooth((age - 2.54) / 1.09);
    const release = 0.48 * smooth((age - 5.1) / 0.93);
    return (raise - settle + release) * (1 - smooth((age - 6.03) / 1.44));
  };
  const wing = Math.max(open(auto), open(sinceTouch));
  const flightLift = Math.max(open(auto - 0.16), open(sinceTouch - 0.16));
  return { inhale, head, nape, tilt, blink, facing, back, nest, wing, flightLift };
}

// 上臂、前臂与掌部先在翼展平面内弯曲，再投影到斜侧视图。
// 两翼共用拍频，翼指依腕部方向延伸。末端收翼慢半拍。
export function flightPose(t: number) {
  const cycle = (t + 0.94) % 13.8;
  const group = cycle < 6.6 ? cycle : cycle - 6.6;
  const beats = cycle < 6.6 ? 4 : 3;
  const duration = cycle < 6.6 ? 3.82 : 3.24;
  const wave = (lag: number) => {
    const u = clamp((group - lag) / duration);
    const phase = u * beats * 2 * Math.PI + 0.33 * Math.sin(u * 4.9);
    const weight = smooth(u / 0.11) * (1 - smooth((u - 0.74) / 0.26));
    return (
      0.12 +
      0.64 * Math.sin(t * 0.57) * 0.08 +
      weight * (0.76 * Math.cos(phase) + 0.055 * Math.cos(phase * 2))
    );
  };
  // 两段滑翔之间以平滑坡度恢复拍翼。
  const upper = wave(0),
    fore = wave(0.064),
    tip = wave(0.117);
  const wing = (side: number) => {
    const shoulder: Joint = [-5, side * 2 - 1];
    const bone = (from: Joint, size: number, angle: number, sweep: number): Joint => {
      const span = Math.cos(angle) * size;
      return [
        from[0] + side * span * 0.48 + sweep,
        from[1] + side * span * 0.36 - size * Math.sin(angle),
      ];
    };
    const elbow = bone(shoulder, 14, upper * 0.88 + 0.16, 4.8);
    const wrist = bone(elbow, 17, fore * 1.09, -5.4);
    const finger = bone(wrist, 21, tip * 1.28 - 0.13, 5.6);
    return { shoulder, elbow, wrist, finger };
  };
  return {
    near: wing(1),
    far: wing(-1),
    pitch: 0.255 + 0.021 * fore + 0.027 * Math.sin(0.41 * t),
    lift: 0.85 * fore + 4 * noise(t * 0.39, 1, 47),
  };
}
