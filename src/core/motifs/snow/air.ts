import { clamp, randomFor, TAU } from '../../brushes/geometry.js';
import type { Contact } from '../../types';
import { dot, pool, type Ctx, type Paint } from './ink';

export function light(c: Ctx, p: Paint, ms: number) {
  const pulse =
    0.55 + 0.25 * Math.sin(ms / 1940) + 0.13 * Math.sin(ms / 1080 + 0.52) + 0.07 * Math.sin(ms / 678);
  c.clearRect(-175, -115, 320, 323);
  pool(c, 0, 0, 106, 111, p.warm, (p.dark ? 0.084 : 0.048) + 0.09 * pulse);
  pool(c, 0, -2, 34, 47, p.warm, 0.18 + 0.15 * pulse);
  pool(c, 0, -2, 13, 18, '#fff3ca', 0.57 + 0.32 * pulse);
  pool(c, -1, -1, 7, 12, '#fffbdf', 0.74 + 0.23 * pulse);
  pool(c, 21, 5, 9, 54, p.warm, 0.11 + 0.18 * pulse);
  pool(c, -42, 158, 111, 22, p.lamp, 0.09 + 0.13 * pulse, -0.105);
}

type Flake = {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  opacity: number;
  drift: number;
};
type Gust = { x: number; y: number; dx: number; dy: number; time: number };

export function snowfall(c: Ctx, p: Paint) {
  let w = 0,
    h = 0,
    last = -Infinity;
  const flakes: Flake[] = [],
    air: Gust[] = [];
  function resize(width: number, height: number) {
    w = width;
    h = height;
    flakes.length = air.length = 0;
    last = -Infinity;
    const r = randomFor('snow:fall');
    const area = ((w * h) / 1573352) ** 0.8;
    for (const [n, radius, speed, opacity] of [
      [127, 0.91, 12, 0.47],
      [64, 1.43, 22, 0.64],
      [16, 2.19, 36, 0.72],
    ]) {
      for (let i = 0; i < Math.ceil(area * n); i++)
        flakes.push({
          x: r() * (w + 120),
          y: r() * (h + 42),
          phase: r() * TAU,
          size: radius * (0.55 + r() * 0.78),
          speed: speed * (0.68 + r() * 0.69),
          opacity: opacity * (0.52 + r() * 0.48),
          drift: 0.12 + 0.52 * r(),
        });
    }
  }
  function pointer(e: Contact, ms: number) {
    if (e.phase !== 'move' || ms - last < 88 || !(Math.hypot(e.dx, e.dy) > 1)) return false;
    last = ms;
    if (air.length >= 7) air.shift();
    air.push({
      x: e.x,
      y: e.y,
      dx: Math.max(-9, Math.min(9, e.dx)),
      dy: Math.max(-6, Math.min(6, e.dy)),
      time: ms,
    });
    return true;
  }
  function frame(ms: number, still: boolean) {
    if (still || ms < last) {
      air.length = 0;
      last = -Infinity;
    }
    while (air.length && ms - air[0].time > 1440) air.shift();
    const t = ms * 0.001;
    c.clearRect(0, 0, w, h);
    for (const f of flakes) {
      const a = f.phase + t * (0.42 + f.drift * 0.57);
      let x = (f.x - f.speed * f.drift * t) % (w + 120);
      if (x < 0) x += w + 120;
      x += -60 + 13 * Math.sin(a) + 7 * Math.cos(t * 0.54 + f.phase * 2);
      let y = ((f.y + f.speed * t) % (h + 42)) - 21 + 5 * Math.sin(a * 0.89);
      for (const gust of air) {
        const d = ((x - gust.x) ** 2 + (y - gust.y) ** 2) / 18000;
        if (d >= 1) continue;
        const k = (ms - gust.time) / 1440;
        const v = k * (1 - k) ** 3 * 3.1 * (1 - d) ** 2;
        x += gust.dx * v;
        y += gust.dy * v;
      }
      const opacity =
        f.opacity * (0.81 + 0.19 * Math.sin(a * 1.3)) * (0.45 + 0.55 * clamp((h - y) / (0.29 * h)));
      const turn = -0.77 + 0.35 * Math.sin(a);
      if (!p.dark) dot(c, x + 0.3, y + 0.5, f.size * 1.47, f.size * 0.64, p.hill, opacity * 0.48, turn);
      dot(c, x, y, f.size * 1.42, f.size * 0.57, p.dark ? '#fffbf6' : '#ffffff', opacity, turn);
    }
  }
  return { resize, frame, pointer };
}
