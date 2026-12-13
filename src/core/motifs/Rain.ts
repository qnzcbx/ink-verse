import type { Factory } from '../types';
import { surface } from '../runtime/surface';
import { Ripples } from './Ripples';

export const create: Factory = (root, v) => {
  const rgba = surface(root, v),
    c = rgba.getContext('2d')!,
    rain = new Ripples(v, false);
  if (v.dark) rgba.style.filter = 'invert(.9) grayscale(1)';
  let last = 0,
    wasStill = false;
  return {
    layers: { rgba },
    frame(ms, still) {
      c.clearRect(0, 0, v.W, v.H);
      if (still !== wasStill) {
        rain.falling.length = rain.rings.length = 0;
        rain.nextFall = last = 0;
        wasStill = still;
      }
      if (still) for (let i = 0; i < 12; i++) rain.rainFall(ms - i * 82);
      rain.draw(c, still ? 0 : Math.min(0.055, (ms - last) / 1000), ms, true);
      last = ms;
    },
    pointer(e) {
      if (e.phase !== 'down') return false;
      rain.addRing(e.x, e.y);
      return true;
    },
  };
};
