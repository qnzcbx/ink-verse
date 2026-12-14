import { surface } from '../runtime/surface';
import type { Factory } from '../types';
import { cloud, glance, paintPineCrane } from './pineCraneArt';

export const create: Factory = (root, view) => {
  const { W, H, dark } = view;
  const base = surface(root, view);
  const wind = surface(root, view);
  const c = wind.getContext('2d')!;
  const { s, foot, horizon } = paintPineCrane(base.getContext('2d')!, W, H, dark);
  const mist = cloud(dark);
  let look = -Infinity;
  let drift = -Infinity;
  let x = 0,
    y = 0;
  const bands = [
    [0.36, 0.763, 0.77, 0.14, 0.8],
    [0.82, 0.86, 0.94, 0.17, 1],
    [0.39, 0.927, 1.07, 0.21, 1],
    [0.88, 0.985, 0.74, 0.19, 0.67],
  ];
  return {
    layers: { base, wind },
    frame(ms, still) {
      const t = ms * 0.001;
      if (still) look = drift = -Infinity;
      c.clearRect(0, 0, W, H);
      for (const [i, [u, v, width, height, a]] of bands.entries()) {
        const phase = t * (0.165 + 0.012 * i) + i * 2.35;
        c.globalAlpha = a * (0.9 + 0.1 * Math.sin(phase));
        c.drawImage(
          mist,
          (u - width / 2 + 0.028 * Math.sin(phase)) * horizon,
          (v - height / 2 + 0.007 * Math.cos(phase)) * H,
          width * horizon,
          height * H,
        );
      }
      const age = (ms - drift) / 2100;
      if (age >= 0 && age < 1) {
        c.save();
        c.globalCompositeOperation = 'destination-out';
        c.translate(x, y - age * 12);
        c.scale(1, 0.43);
        const radius = Math.max(56, 166 * s) * (0.74 + age * 0.73);
        const mask = c.createRadialGradient(0, 0, 0, 0, 0, radius);
        mask.addColorStop(0, '#000');
        mask.addColorStop(1, '#0000');
        c.fillStyle = mask;
        c.globalAlpha = 0.83 * Math.sin(age * Math.PI);
        c.fillRect(-radius, -radius, radius * 2, radius * 2);
        c.restore();
      }
      const progress = (ms - look) / 3200;
      const lift = progress >= 0 && progress < 1 ? Math.sin(progress * Math.PI) ** 2 : 0;
      c.save();
      c.translate(0, foot);
      c.scale(s, s);
      glance(c, dark, 0.021 * Math.sin(t * 0.89) - 0.115 * lift);
      c.restore();
    },
    pointer(e, ms) {
      if (Math.hypot(e.x - 316 * s, e.y - foot + 237 * s) < Math.max(29, 75 * s)) {
        if (ms - look > 3300) look = ms;
        return true;
      }
      if (e.y > H * 0.71 && (e.x > 315 * s || e.y > foot + 15 * s)) {
        if (ms - drift > 1400) {
          x = e.x;
          y = e.y;
          drift = ms;
        }
        return true;
      }
      return false;
    },
    destroy() {
      mist.width = mist.height = 0;
    },
  };
};
