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
  // 回望、曲颈、埋喙入羽、憩息与舒展起身：
  // 去程与回程扭颈共用同一套直立 3D 颈脊动力学与节奏，保证来回转颈连贯一致；
  // 探入/拔出覆羽与肩翼开合保留自然生物节律。
  const span = 34;
  const auto = (t % span) - 12 - noise(Math.floor(t / span) * 3, 2, 57) * 11;

  const evalCycle = (age: number) => {
    if (age <= 0 || age >= 8.75) {
      return { back: 0, nest: 0, arc: 0, nuzzle: 0, wing: 0, flightLift: 0, blink: 0 };
    }
    // 1. 回首与回正：去程(0.15~1.50s)与回程(7.20~8.55s)时长与曲线完全一致(各1.35s)，
    //    且整个转头扫过正面的过程均在直立颈姿(nest≈0)下完成，确保来回扭颈形态一致、顺滑无跳变。
    const backIn = smooth((age - 0.15) / 1.35);
    const backOut = 1 - smooth((age - 7.2) / 1.35);
    const back = backIn * backOut;

    // 2. 曲颈埋喙与抬头拔喙：仅在头颈已转至左侧后探入(1.35~3.20s)，回程先完全拔出(5.75~7.35s)再转回。
    const nestIn = smooth((age - 1.35) / 1.85);
    const nestOut = 1 - smooth((age - 5.75) / 1.6);
    const nest = nestIn * nestOut;

    // 3. 越过肩峰的柔和拱弧（仅在埋入与拔出羽隙阶段生效，不干扰扭颈段）
    const inArc = Math.sin(Math.PI * nestIn) * (age < 3.3 ? 1 : 0);
    const outArc = Math.sin(Math.PI * nestOut) * (age > 5.65 ? 1 : 0);
    const arc = Math.max(inArc, outArc) * back;

    // 4. 憩息期(3.2~5.7s)极轻柔的枕羽微蹭与深缓呼吸
    const restEnv = smooth((age - 3.2) / 0.65) * (1 - smooth((age - 5.25) / 0.55));
    const nuzzle = restEnv * Math.sin((age - 3.2) * 2.1);

    // 5. 肩翼配合：入羽前轻抬松开羽隙 -> 入羽后缓缓合拢盖喙 -> 起身前轻抬让喙抽离 -> 贴合收翼
    const openIn = smooth((age - 1.25) / 0.95) * (1 - 0.72 * smooth((age - 2.45) / 1.05));
    const openOut = 0.5 * smooth((age - 5.55) / 0.85);
    const wingClose = 1 - smooth((age - 6.7) / 1.45);
    const wing = Math.min(1, openIn + openOut * (1 - openIn * 0.35)) * wingClose;

    const fIn = smooth((age - 1.4) / 1.0) * (1 - 0.76 * smooth((age - 2.6) / 1.1));
    const fOut = 0.42 * smooth((age - 5.7) / 0.85);
    const flightLift = Math.min(1, fIn + fOut * (1 - fIn * 0.35)) * (1 - smooth((age - 6.85) / 1.5));

    // 6. 眼睑：回首前轻眨、埋羽后安详闭合、起身前微睁
    const preBlink = smooth((age - 0.05) / 0.12) * (1 - smooth((age - 0.22) / 0.16));
    const sleepEye = smooth((age - 2.55) / 0.65) * (1 - smooth((age - 5.7) / 0.6));
    const blink = Math.max(preBlink, sleepEye);

    return { back, nest, arc, nuzzle, wing, flightLift, blink };
  };

  const cAuto = evalCycle(auto);
  const cTouch = evalCycle(sinceTouch);
  const active = cTouch.back + cTouch.nest + cTouch.wing >= cAuto.back + cAuto.nest + cAuto.wing ? cTouch : cAuto;

  const { back, nest, arc, nuzzle, wing, flightLift } = active;
  // 转颈与憩息期间平稳收敛日常微晃，防止叠加随机扰动导致来回姿态不一致
  const calm = 1 - smooth(Math.max(back, nest) / 0.25);
  const turn = gesture(t, 12, 4.2, 31) * calm;
  const lift = gesture(t, 17, 5.3, 98) * 0.61 * calm;

  // 静立时保持原版呼吸频率与振幅，憩息时呼吸略深沉并伴随轻微重心下沉
  const inhale = Math.sin(t * 1.84 + 0.68 * Math.sin(t * 0.56)) * (0.72 + 0.36 * nest);
  const settle = nest;

  // 3D 柱面转头与上颈脊严格同步：facing = cos(π·back), front = sin(π·back)
  const yaw = Math.PI * back;
  const facing = Math.cos(yaw);
  const front = Math.sin(yaw);

  // 五点圆润颈脊：静立(back=0,nest=0)与原版像素级一致；
  // 扭颈时(head相对nape沿facing从+11平滑扫至-10)颈身随视线自然转向，去程与回程轨线完全一致。
  const mid1: Joint = [
    326 - 2 * back - 9 * nest,
    -214 + 1 * back + 5 * nest + 1.1 * nuzzle,
  ];
  const mid2: Joint = [
    319 - 4 * back - 14 * nest - 2 * arc,
    -231 + 6 * nest - 4 * arc + 1.4 * nuzzle,
  ];
  const nape: Joint = [
    310 + turn * 4 + lift * 3 - 3 * back - 25 * nest - 3 * arc + 1.2 * nuzzle,
    -248 + turn * 3 - lift * 6 - 1.5 * front + 23 * nest - 7 * arc + 1.6 * nuzzle,
  ];
  const head: Joint = [
    nape[0] + 10.5 * facing + 0.5 + turn * 3 - lift * 1 + 1 * nest + 0.8 * nuzzle,
    -264 + turn * 4 - lift * 7 + 4 * back + 53 * nest - 10 * arc + 2.1 * nuzzle,
  ];

  const tilt = turn * 0.13 - lift * 0.115 + 0.48 * back + 0.64 * nest + 0.12 * arc + 0.05 * nuzzle;
  const blink = Math.max(gesture(t, 5.8, 0.19, 91), active.blink);

  return { inhale, settle, mid1, mid2, head, nape, tilt, facing, front, back, nest, wing, flightLift, blink };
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
