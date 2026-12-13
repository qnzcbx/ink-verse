import type { Factory } from '../types';
import { surface } from '../runtime/surface';
import { clamp, smooth } from '../math';
import { stacked } from '../layout/sceneLayout';
import { bankArt, duckweedArt, paintBubble, paintFish, type FishPose } from './fishArt.js';

import { school, swimmers, type Swimmer } from './swimmers';
function shoal(w: number, h: number) {
  // 手机以一浓一朱两尾错层取景，保留完整的尾摆空间。
  if (w <= 600 && h > w) {
    const scale = Math.min(w / 906, h / 1540);
    // 短屏里两条游线至少相隔 390 个画稿单位，给摆尾都留出余量。
    const gap = Math.max(h * 0.2, 390 * scale);
    const x = w * 0.79 - 952 * scale,
      y = h * 0.81 - gap * 0.7 - 509 * scale;
    return {
      x,
      y,
      scale,
      fish: [
        { ...school[1], scale: 0.61, x: (w * 0.53 - x) / scale, y: 509 + gap / scale },
        school[2],
      ],
    };
  }
  const compact = stacked(w, h);
  const scale = compact ? Math.min(w / 1260, h / 1330) : Math.min(w / 1690, h / 1030);
  const x = compact ? w * 0.5 - 755 * scale : w * 0.5 - 910 * scale;
  const y =
    h -
    (compact
      ? Math.min(h * 0.11, Math.max(25, (h - 1200 * scale) * 0.4))
      : Math.max(0, h - 925 * scale) * 0.36) -
    884 * scale;
  return { x, y, scale, fish: school };
}
const ease = (t: number) => smooth(clamp(t, 0, 1));

// 每次浮首间隔约 16～28 秒。直接由场景时间求最近一次，跳帧也无需补发。
function breathAt(age: number) {
  const start = (i: number) => 22 * i + 3.25 * Math.sin(i * 2.37);
  let index = Math.floor((age + 3.25) / 22);
  if (start(index) > age) index--;
  return { index, elapsed: index > 0 ? age - start(index) : Infinity };
}

function restingPose(f: Swimmer, age: number, phone: boolean, breath: number) {
  const lead = f.pattern === 'ink';
  const cycle = age * f.rate * 0.83 + f.phase;
  // 相位连续向前，划水之后同时放慢尾拍和漂移，再短暂停驻。
  const tide = cycle * 0.41 + 0.35 * Math.sin(cycle * 0.19 + f.phase);
  const beat = cycle - 1.64 * Math.sin(tide);
  const stroke = (1 - Math.cos(tide)) * 0.5;
  const glide = Math.sin(beat * 0.27 + 0.18 * Math.sin(beat * 0.56));
  const turn = Math.sin(beat * 0.43) * (lead ? 0.056 : 0.039);
  const lift = lead ? ease(breath / 1.55) * (1 - ease((breath - 1.87) / 2.17)) : 0;
  return {
    ...f,
    pond: false,
    lift,
    x: f.x + glide * (phone ? 14 : f.pattern === 'cap' ? -27 : lead ? 24 : 17) + lift * 7,
    y:
      f.y +
      (lead ? -11 * glide + 3.5 * Math.sin(beat * 0.57) : 6.5 * Math.cos(beat * 0.32)) -
      lift * 17,
    beat,
    effort: (0.11 + 0.49 * stroke) * (lead ? 0.62 : f.pattern === 'cap' ? 0.95 : 0.83),
    angle: f.angle + turn,
    bend: f.bend + 0.044 * Math.sin(beat * 0.35) - turn * 1.6,
    paddle: 0.045 + 0.66 * stroke ** 4,
  };
}

// 由出生时刻还原吻端坐标。随后在画稿坐标里独立上浮，不跟随鱼头。
function bubbles(
  c: CanvasRenderingContext2D,
  dark: boolean,
  f: Swimmer,
  phone: boolean,
  age: number,
  breath: ReturnType<typeof breathAt>,
) {
  const { index, elapsed } = breath;
  if (elapsed < 1.25 || elapsed > 5.6) return;
  const releases = [
    [1.25, 6.2, 3.35, 31],
    [1.7, 3.8, 2.75, 26],
    [2.08, 2.65, 2.37, 22],
  ];
  for (let i = 0; i < (index % 2 ? 3 : 2); i++) {
    const [birth, size, life, speed] = releases[i];
    const t = elapsed - birth;
    if (t < 0 || t >= life) continue;
    const mouth = restingPose(f, age - t, phone, birth);
    const x = mouth.x + 4 + Math.sin(t * 2.1 + i) * 3 + (i === 1 ? -3 : 4) * t;
    const y = mouth.y - 6 - t * speed;
    paintBubble(
      c,
      dark,
      x,
      y,
      size * (0.6 + 0.4 * ease(t / 0.45)),
      ease(t / 0.24) * ease((life - t) / 0.91),
    );
  }
}

export const create: Factory = (root, { W, H, dark, dpr }) => {
  const rgba = surface(root, { W, H, dpr });
  const c = rgba.getContext('2d')!;
  const group = swimmers(c, dark);
  function drawFish(time: number) {
    c.clearRect(0, 0, W, H);
    const age = time,
      view = shoal(W, H);
    const phone = view.fish.length === 2;
    const { x, y, scale } = view;
    {
      const s = scale * (stacked(W, H) ? 0.68 : 1);
      if (!phone) c.drawImage(bankArt(dark), 0, y + 850 * scale - 640 * s, 480 * s, 640 * s);
      const d = phone ? W / 1170 : Math.min(W / 1760, H / 1260);
      c.drawImage(
        duckweedArt(dark),
        W - 520 * d,
        H - 280 * d - Math.min(H * 0.06, 45),
        520 * d,
        280 * d,
      );
    }
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);

    group.begin();
    const breath = breathAt(age);
    bubbles(c, dark, school[2], phone, age, breath);
    for (const f of view.fish) {
      const pose = restingPose(f, age, phone, breath.elapsed);
      group.paint(f, pose, time, x, y, scale);
    }
    c.restore();
  }
  return {
    layers: { rgba },
    frame(ms, still) {
      if (still) {
        group.reset();
      }
      drawFish(ms / 1000);
    },
    pointer(e, ms) {
      if (e.phase === 'leave' || e.phase === 'cancel' || e.phase === 'up') {
        group.release();
        return false;
      }
      return group.hit(e.x, e.y, ms / 1000, e.dx, e.dy);
    },
  };
};
