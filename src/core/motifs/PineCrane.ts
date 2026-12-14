import { surface } from '../runtime/surface';
import { noise, smooth } from '../brushes/geometry.js';
import type { Factory } from '../types';
import { cloud } from '../brushes/pineInk';
import { glance, paintPineCrane, plumage, flyingCrane } from './pineCraneArt';

export const create: Factory = (root, view) => {
  const { W, H, dark } = view;
  const base = surface(root, view);
  const wind = surface(root, view);
  const c = wind.getContext('2d')!;
  const { s, foot, horizon, tips } = paintPineCrane(base.getContext('2d')!, W, H, dark);
  const center = horizon * 0.667;
  const room = Math.min(196 * s, W - center - 60 * s);
  const altitude = H * (0.657 + 0.11 * smooth((530 - H) / 100));
  const mist = cloud(dark);
  const body = plumage(dark);
  let look = -Infinity;
  let drift = -Infinity;
  let breeze = -Infinity,
    tx = 0,
    ty = 0;
  let x = 0,
    y = 0;
  const plumes = [
    [0.39, 0.746, 0.51, 0.13, 0.59, -0.06],
    [0.66, 0.815, 0.39, 0.21, 0.81, 0.12],
    [0.86, 0.882, 0.46, 0.17, 0.92, -0.19],
    [0.275, 0.916, 0.61, 0.225, 0.92, 0.064],
    [0.92, 0.97, 0.4, 0.19, 0.57, 0.054],
  ];
  return {
    layers: { base, wind },
    frame(ms, still) {
      const t = ms * 0.001;
      if (still) look = drift = breeze = -Infinity;
      c.clearRect(0, 0, W, H);
      c.save();
      c.translate(0, foot - 651 * s);
      c.scale(s, s);
      const elapsed = (ms - breeze) * 0.001;
      c.globalAlpha = 0.86;
      for (const tip of tips) {
        if (tip.x * s > W + 40) continue;
        const wind = 0.038 * Math.sin(t * 1.3 - 0.019 * tip.x) * Math.sin(t * 0.49);
        const local =
          elapsed < 2.2
            ? 0.18 *
              Math.sin(elapsed * 4) *
              Math.exp(-elapsed - Math.hypot(tip.x - tx, tip.y - ty) / 62)
            : 0;
        c.save();
        c.translate(tip.x, tip.y);
        c.rotate(tip.angle + wind + local);
        c.fillStyle = tip.color;
        c.fill(tip.path);
        c.restore();
      }
      c.restore();
      for (const [i, [u, v, width, height, a, slope]] of plumes.entries()) {
        const phase = t * (0.165 + 0.012 * i) + i * 2.35;
        const center = (u + 0.024 * Math.sin(phase)) * horizon;
        if (center - width * horizon * 0.53 > W) continue;
        c.save();
        c.translate(center, (v + 0.009 * Math.cos(phase)) * H);
        c.rotate(slope);
        if (i % 2) c.scale(-1, 1);
        c.globalAlpha = a * (0.9 + 0.1 * Math.sin(phase));
        c.drawImage(mist, (-width * horizon) / 2, (-height * H) / 2, width * horizon, height * H);
        c.restore();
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
      if (room > 0) {
        // 飞行轨迹限制在远山谷口，机位缓慢随行。
        const offset = (noise(t * 0.14, 1, 63) - noise(0, 1, 63)) * room * 0.5;
        c.save();
        c.translate(center - offset, altitude + s * 13 * (noise(t * 0.165, 0, 84) - 0.5));
        c.scale(s, s);
        flyingCrane(c, dark, t);
        c.restore();
      }
      c.save();
      c.translate(0, foot);
      c.scale(s, s);
      glance(c, dark, body, t, (ms - look) * 0.001);
      c.restore();
    },
    pointer(e, ms) {
      const u = e.x / s,
        v = (e.y - foot) / s + 651;
      if (v < 310 && tips.some((q) => Math.hypot(u - q.x, v - q.y) < 26)) {
        if (ms - breeze > 1200) {
          tx = u;
          ty = v;
          breeze = ms;
        }
        return true;
      }
      if (
        Math.hypot(e.x - 316 * s, e.y - foot + 237 * s) < Math.max(29, 75 * s) ||
        Math.hypot(e.x / s - 257, (e.y - foot) / s + 158) < 60
      ) {
        if (ms - look > 9000) look = ms;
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
      for (const sheet of Object.values(body)) sheet.width = sheet.height = 0;
    },
  };
};
