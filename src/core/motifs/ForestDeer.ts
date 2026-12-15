import { cloud, type Ink } from '../brushes/pineInk';
import { surface } from '../runtime/surface';
import type { Factory } from '../types';
import { framing, foreground, hills } from './forestArt';
import { sika } from './sikaDeer';

export const create: Factory = (root, view) => {
  const { W, H, dark } = view;
  const base = surface(root, view),
    wind = surface(root, view);
  const paper = base.getContext('2d')!,
    c = wind.getContext('2d')!;
  const f = framing(W, H);
  const { pine, grass } = foreground(paper, dark, f);
  // 首帧借用风层画远景，树皮的罩染和林雾的擦除都只作用于各自的画面。
  c.save();
  hills(c, dark, W, H, f);
  c.restore();
  paper.save();
  paper.resetTransform();
  paper.globalCompositeOperation = 'destination-over';
  paper.drawImage(wind, 0, 0);
  paper.restore();
  const deer = sika(dark),
    mist = cloud(dark);
  const { x, s, foot, treeX, treeScale, radius, moonX, moonY } = f;
  const ground = foot - 698 * s;
  let listen = -Infinity,
    breeze = -Infinity,
    px = 0,
    py = 0;
  const groups = [
    { tips: pine, x: treeX, y: 0, scale: treeScale },
    { tips: grass, x, y: ground, scale: s },
  ];
  let gust: Ink['tips'] | undefined;
  function sway(tips: Ink['tips'], t: number, age: number) {
    for (const tip of tips) {
      const phase = t * 1.13 + tip.x * 0.018 + tip.y * 0.031;
      const local =
        tips === gust && age >= 0 && age < 2.2
          ? 0.19 * Math.exp(-age * 1.25 - Math.hypot(px - tip.x, py - tip.y) / 62) * Math.sin(age * 5)
          : 0;
      c.save();
      c.translate(tip.x, tip.y);
      c.rotate(tip.angle + 0.037 * Math.sin(phase) * Math.sin(t * 0.58) + local);
      c.globalAlpha = 0.76;
      c.fillStyle = tip.color;
      c.fill(tip.path);
      c.restore();
    }
  }
  // 谷口、林腰、坡脚各用同一张雾纹。竖屏收窄谷口，留出鹿身。
  const valleyMist = [
    [0.642 + f.narrow * 0.099, 0.707, 0.427 - f.narrow * 0.134, 0.138, 0.073, 0.12],
    [0.883, 0.722, 0.446, 0.156, -0.28, 0.087],
    [0.915, 0.872, 0.444, 0.19, -0.17, 0.03],
  ];
  function veil(x: number, y: number, w: number, h: number, angle: number, alpha: number) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.globalAlpha = alpha;
    c.drawImage(mist, -w / 2, -h / 2, w, h);
    c.restore();
  }
  return {
    layers: { base, wind },
    frame(ms, still) {
      if (still) listen = breeze = -Infinity;
      const t = ms * 0.001;
      c.clearRect(0, 0, W, H);
      veil(
        moonX + radius * (0.44 * Math.sin(t * 0.12) - 0.72),
        moonY + radius * 0.48,
        radius * 6,
        radius * 0.73,
        0.084,
        0.84,
      );
      for (const [i, [u, v, width, height, slope, offset]] of valleyMist.entries()) {
        const phase = t * (0.088 + i * 0.013) + i * 2.3;
        veil(
          W * (u + 0.022 * Math.sin(phase)),
          H * (v + offset * f.narrow + 0.006 * Math.cos(phase)),
          W * width,
          H * height,
          slope,
          (dark ? 0.51 : 0.68) + 0.1 * Math.sin(phase),
        );
      }
      for (const group of groups) {
        c.save();
        c.translate(group.x, group.y);
        c.scale(group.scale, group.scale);
        sway(group.tips, t, (ms - breeze) * 0.001);
        c.restore();
      }
      c.save();
      c.translate(x, ground);
      c.scale(s, s);
      deer.draw(c, t, ms < listen ? 10 : Math.min(10, (ms - listen) * 0.001));
      c.restore();
    },
    pointer(e, ms) {
      const u = (e.x - x) / s,
        v = (e.y - ground) / s;
      if (Math.hypot((u - 261) / 103, (v - 553) / 62) < 1 || Math.hypot(u - 345, v - 465) < 55) {
        if (ms - listen > 3900) listen = ms;
        return true;
      }
      for (const group of groups) {
        const a = (e.x - group.x) / group.scale,
          b = (e.y - group.y) / group.scale;
        if (group.tips.some((tip) => Math.hypot(tip.x - a, tip.y - b) < 35)) {
          if (ms - breeze > 1000) {
            gust = group.tips;
            px = a;
            py = b;
            breeze = ms;
          }
          return true;
        }
      }
      return false;
    },
    destroy() {
      deer.destroy();
      mist.width = mist.height = 0;
    },
  };
};
