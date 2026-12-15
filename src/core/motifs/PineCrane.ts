import { surface } from '../runtime/surface';
import { noise } from '../brushes/geometry.js';
import type { Factory } from '../types';
import { cloud } from '../brushes/pineInk';
import { glance, paintPineCrane, plumage, flyingCrane, pineTop } from './pineCraneArt';

export const create: Factory = (root, view) => {
  const { W, H, dark } = view;
  const base = surface(root, view);
  const wind = surface(root, view);
  const c = wind.getContext('2d')!;
  const { layout, tips } = paintPineCrane(base.getContext('2d')!, W, H, dark);
  const {
    s,
    pineX,
    pineS,
    craneX,
    craneY,
    craneS,
    rangeX,
    rangeW,
    flightX,
    flightY,
    flightS,
    flightRoom,
  } = layout;
  const treeTop = pineTop(layout);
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
      c.translate(pineX, treeTop);
      c.scale(pineS, pineS);
      const elapsed = (ms - breeze) * 0.001;
      c.globalAlpha = 0.86;
      for (const tip of tips) {
        const sx = pineX + tip.x * pineS;
        if (sx < -120 || sx > W + 40) continue;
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
        const center = rangeX + (u + 0.024 * Math.sin(phase)) * rangeW;
        if (center + width * rangeW * 0.53 < 0 || center - width * rangeW * 0.53 > W) continue;
        c.save();
        c.translate(center, (v + 0.009 * Math.cos(phase)) * H);
        c.rotate(slope);
        if (i % 2) c.scale(-1, 1);
        c.globalAlpha = a * (0.9 + 0.1 * Math.sin(phase));
        c.drawImage(mist, (-width * rangeW) / 2, (-height * H) / 2, width * rangeW, height * H);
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
      if (flightRoom > 0) {
        // 飞行轨迹限制在远山谷口，机位缓慢随行。
        const offset = (noise(t * 0.14, 1, 63) - noise(0, 1, 63)) * flightRoom * 0.5;
        c.save();
        c.translate(flightX - offset, flightY + flightS * 13 * (noise(t * 0.165, 0, 84) - 0.5));
        c.scale(flightS, flightS);
        flyingCrane(c, dark, t);
        c.restore();
      }
      c.save();
      c.translate(craneX, craneY);
      c.scale(craneS, craneS);
      glance(c, dark, body, t, (ms - look) * 0.001);
      c.restore();
    },
    pointer(e, ms) {
      if (e.x < 0 || e.y < 0 || e.x > W || e.y > H) return false;
      const u = (e.x - pineX) / pineS,
        v = (e.y - treeTop) / pineS;
      if (v < 310 && tips.some((q) => Math.hypot(u - q.x, v - q.y) < 26)) {
        if (ms - breeze > 1200) {
          tx = u;
          ty = v;
          breeze = ms;
        }
        return true;
      }
      const cu = (e.x - craneX) / craneS,
        cv = (e.y - craneY) / craneS;
      if (
        Math.hypot(e.x - (craneX + 316 * craneS), e.y - (craneY - 237 * craneS)) < Math.max(29, 75 * craneS) ||
        Math.hypot(cu - 257, cv + 158) < 60
      ) {
        if (ms - look > 9000) look = ms;
        return true;
      }
      if (e.y > H * 0.71 && (e.x > craneX + 315 * craneS || e.y > craneY + 15 * craneS)) {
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
