import { clamp, lerp, smooth } from '../../math';
import type { Contact } from '../../types';
import { local, screen, type Layout } from './layout';
import { random, sheet, tau, type Ctx, type Paint } from './brush';
import { petal } from './flower';
import { onWater } from './stream';
import type { Blossom } from './tree';

type Flight = {
  x: number;
  y: number;
  size: number;
  near: boolean;
  turn: number;
  speed: number;
  duration: number;
  drop: number;
  drift: number;
  sway: number;
};
type Gust = { id: number; born: number; dx: number; dy: number };
export type Pose = {
  id: number;
  x: number;
  y: number;
  size: number;
  alpha: number;
  angle: number;
  flip: number;
  near: boolean;
  wet: number;
};
const ease = (n: number) => smooth(clamp(n, 0, 1));

// Sampling a flight by age makes an externally driven jump equivalent to small time steps.
function sample(
  f: Flight,
  id: number,
  age: number,
  now: number,
  layout: Layout,
  gusts: Gust[],
): Pose | undefined {
  if (age < 0 || age > f.duration + 5) return;
  const t = Math.min(age, f.duration),
    u = t / f.duration,
    a = f.turn;
  const wet = age - f.duration;
  const phase = a + t * f.speed + 0.65 * Math.sin(0.81 * t + a);
  const gust = Math.sin(phase * 0.63) + 0.43 * Math.sin(t * 1.76 + a);
  const angle = a + 1.23 * Math.sin(phase * 0.81) + 0.23 * t;
  const face = Math.cos(phase * 1.43 + gust * 0.56);
  const flatten = ease((wet + 0.26) / 0.51);
  let x =
    f.x +
    f.drift * u +
    (1 - ease((u - 0.86) / 0.14)) *
      f.sway *
      (gust - Math.sin((a + 0.65 * Math.sin(a)) * 0.63) - 0.43 * Math.sin(a));
  // Accelerate from the bud and ease into contact over the final few pixels.
  let y = f.y + f.drop * (u - 0.041 * u * (1 - u) + 0.026 * u * (1 - u) * Math.sin(phase));
  if (u > 0.96) y += f.drop * 0.04 * ((u - 0.96) / 0.04) ** 2 * ((1 - u) / 0.04);
  let endX = f.x + f.drift,
    endY = f.y + f.drop;
  for (const g of gusts) {
    if (id !== g.id) continue;
    const dt = now - Math.max(0, wet) - g.born;
    if (dt > 0) {
      const force = dt * Math.exp(-dt * 2.7);
      x += force * g.dx;
      y += force * g.dy;
      const end = dt + f.duration - t,
        rest = end * Math.exp(-end * 2.7);
      endX += rest * g.dx;
      endY += rest * g.dy;
    }
  }
  // Evaluate the predicted landing, not the pixels currently behind a falling
  // petal. Crossing the shoreline in projection must not fade it in and out.
  const [lx, ly] = local(layout.land, endX, endY);
  const radius = (f.size * 0.68 + 2) / layout.land.s;
  const water = id % 3 !== 1 && onWater(lx, ly, radius);
  let alpha = (f.near ? 0.94 : 0.66) * ease(age / 0.61);
  let size = f.size;
  if (wet >= 0) {
    if (!water) return;
    const travel = wet * 12 + 2 * Math.sin(wet * 2);
    x -= travel * layout.land.s;
    y += wet * 1.8 * layout.land.s;
    // Check the swept segment too, so a jump in external time cannot
    // resurrect a petal on the other side of a stone.
    for (let d = 0; d < travel; d += 4) if (!onWater(lx - d, ly + (wet * 1.8 * d) / travel, radius)) return;
    if (!onWater(lx - travel, ly + wet * 1.8, radius)) return;
    alpha *= 1 - ease((wet - 2) / 3);
    size *= 1 - flatten * 0.24;
  } else if (!water) alpha *= 1 - ease((wet + 1.38) / 1.38);
  const roll = wet > 0 ? Math.sin(1.55 * wet + id) * ease(wet / 0.7) : 0;
  const resting = Math.round(angle / Math.PI) * Math.PI + 0.08 + 0.13 * roll;
  return {
    id,
    x,
    y,
    size,
    near: f.near,
    alpha,
    wet,
    angle: lerp(angle, resting, flatten),
    flip: lerp(face, (face < 0 ? -1 : 1) * (0.32 + 0.045 * roll), flatten),
  };
}

export function drift(layout: Layout, flowers: Blossom[], p: Paint, branch: HTMLCanvasElement) {
  const { W, H, tree, land } = layout;
  const count = Math.round(16 - 9 * layout.portrait);
  const sources = flowers
    .map(({ x, y, size }) => {
      const [a, b] = screen(tree, x, y);
      return { x: a, y: b, size: size * tree.s };
    })
    .filter((q) => q.x > 3 && q.x < W - 4 && q.y > 2 && q.y < H * 0.62);
  const tops = sources.filter((q) => q.y < H * 0.31);
  const gusts: Gust[] = [];
  const sprites = sheet(256, 64);
  for (let i = 0; i < 4; i++) {
    sprites.save();
    sprites.translate(i * 64 + 7, 32);
    sprites.rotate(-Math.PI * 0.5);
    sprites.scale(48, 48);
    petal(sprites, p, random(602 + i * 44), i < 2 ? 0.75 : 0.42, i > 1);
    sprites.restore();
  }
  function flight(id: number, source?: Blossom): Flight {
    const r = random(Math.imul(id + 31, 7563491));
    const pool = tops.length && id % 4 ? tops : sources;
    const q = source ?? pool[Math.floor(r() * pool.length)];
    const near = r() < 0.53;
    const size = (near ? 17 + r() * 10 : 9 + r() * 7) * tree.s;
    const drop = screen(land, 0, 809 + r() * 106)[1] - q.y;
    const duration = (drop / H) * (near ? 9 + r() * 5 : 13 + r() * 6) + 1.8;
    const turn = r() * tau,
      speed = 1.15 + r() * 1.54;
    const drift = Math.min(W - q.x - size * 2, (0.04 + r() * 0.28) * W),
      sway = (12 + r() * 33) * tree.s;
    return { x: q.x, y: q.y, near, size, drop, duration, turn, speed, drift, sway };
  }
  // A slot may rest on the water while the next slot begins. No unbounded particle list.
  const schedule = Array.from({ length: sources.length ? count : 0 }, (_, i) => {
    const r = random(5421 + i * 871);
    const period = flight(i).duration + 3.7 + r() * 2.1;
    return { period, offset: ((i + r()) * period) / count };
  });
  let extra: { f: Flight; born: number; id: number } | undefined;
  let latest: Pose[] = [];
  function poses(ms: number) {
    const now = ms / 1000,
      items: Pose[] = [];
    for (let i = 0; i < schedule.length; i++) {
      const { period, offset } = schedule[i];
      const cycle = Math.floor((now + offset) / period);
      const id = i + cycle * count;
      const f = flight(id);
      const age = now + offset - cycle * period;
      f.duration = period - 4.6;
      const item = sample(f, id, age, now, layout, gusts);
      if (item) {
        item.alpha *= ease((period - age) / 0.7);
        items.push(item);
      }
    }
    if (extra) {
      const item = sample(extra.f, extra.id, now - extra.born, now, layout, gusts);
      if (item) items.push(item);
    }
    return items;
  }
  // A few petals are already afloat when the painting opens. Each lane
  // follows an uninterrupted stretch of the channel, in the bank's coordinates.
  const lanes = [
    [505, 896, 11, 19],
    [764, 887, 13, 17],
    [1177, 856, 15, 16],
  ];
  function floatingPetals(c: Ctx, ms: number) {
    for (const [i, [start, level, period, size]] of lanes.entries()) {
      const t = (ms / 1000 / period + 0.31 * i) % 1;
      const x = start - 118 * t + 2 * Math.sin(12 * t),
        y = level + 8 * t + 1.2 * Math.sin(15 * t + i);
      if (!onWater(x, y, size * 0.55)) continue;
      const [a, b] = screen(land, x, y);
      if (a < -size * land.s || a > W + size * land.s) continue;
      const opacity = 0.78 * ease(t * 7) * ease((1 - t) * 7);
      const turn = Math.sin(9 * t + i) * 0.17 - 0.12;
      c.save();
      c.translate(a, b);
      c.scale(land.s, land.s);
      c.rotate(turn);
      c.globalAlpha = opacity * 0.26;
      c.fillStyle = p.white;
      c.fillRect(-size * 0.42, 2, size * 1.36, 0.95);
      c.globalAlpha = opacity;
      c.scale(1, 0.39 + 0.07 * Math.sin(18 * t));
      c.drawImage(
        sprites.canvas,
        64 * (i % 2),
        0,
        64,
        64,
        -size * 0.64,
        -size * 0.64,
        size * 1.28,
        size * 1.28,
      );
      c.restore();
    }
  }

  function frame(c: Ctx, ms: number, still: boolean) {
    c.clearRect(0, 0, W, H);
    if (still) {
      latest = [];
      extra = undefined;
      gusts.length = 0;
      return;
    }
    floatingPetals(c, ms);
    latest = poses(ms);
    for (let i = gusts.length - 1; i >= 0; i--) if (ms / 1000 - gusts[i].born > 8) gusts.splice(i, 1);
    for (const near of [false, true]) {
      for (const q of latest) {
        if (q.near !== near || q.alpha <= 0.01) continue;
        const { x, y, alpha, angle, flip, size, wet } = q;
        c.save();
        c.translate(x, y);
        if (wet >= 0 && wet < 1.45) {
          // Anchor the ripple to the impact, independently of downstream drift.
          const cx = (wet * 12 + 2 * Math.sin(wet * 2)) * land.s,
            cy = -wet * 1.8 * land.s;
          const radius = (4 + 18 * wet) * land.s;
          const [u, v] = local(land, x + cx, y + cy);
          c.strokeStyle = p.white;
          c.lineWidth = Math.max(0.65, land.s);
          c.globalAlpha = alpha * (1 - wet / 1.45) * 0.91;
          c.beginPath();
          let connected = false;
          for (let i = 0; i <= 40; i++) {
            const a = (i * tau) / 40,
              dx = radius * Math.cos(a),
              dy = radius * 0.23 * Math.sin(a);
            const clear = onWater(u + dx / land.s, v + dy / land.s, 1);
            if (clear && connected) c.lineTo(cx + dx, cy + dy);
            else c.moveTo(cx + dx, cy + dy);
            connected = clear;
          }
          c.stroke();
        }
        c.globalAlpha = alpha;
        c.rotate(angle);
        c.scale(1, Math.sign(flip || 1) * (0.13 + 0.87 * Math.abs(flip)));
        const w = size * 1.28;
        c.drawImage(sprites.canvas, ((q.id & 1) + (flip < 0 ? 2 : 0)) * 64, 0, 64, 64, -w / 2, -w / 2, w, w);
        c.restore();
      }
      if (!near) {
        // Only the small moving patches behind branches need occlusion.
        c.save();
        c.globalCompositeOperation = 'destination-out';
        for (const q of latest) {
          if (q.near || q.wet >= 0) continue;
          const { size, x, y } = q;
          const [u, v] = local(tree, x - size, y - size),
            d = (2 * size) / tree.s;
          if (u < 1070 && v < 762)
            c.drawImage(branch, u + 30, v + 48, d, d, x - size, y - size, 2 * size, 2 * size);
        }
        c.restore();
      }
    }
  }
  function pointer(e: Contact, ms: number) {
    if (e.phase !== 'move' && e.phase !== 'down') return false;
    const now = ms / 1000;
    let hit = false;
    for (const q of latest) {
      if (q.wet > -0.5 || q.alpha < 0.2 || Math.hypot(e.x - q.x, e.y - q.y) > Math.max(24, q.size * 2))
        continue;
      hit = true;
      if (!gusts.some((g) => g.id === q.id && now - g.born < 0.37)) {
        gusts.push({
          id: q.id,
          born: now,
          dx: clamp(e.dx * 6 + (q.x - e.x) * 2, -135, 135),
          dy: clamp(e.dy * 4 - 62, -108, 65),
        });
      }
    }
    if (e.phase === 'down') {
      const flower = sources.find((q) => Math.hypot(q.x - e.x, q.y - e.y) < q.size);
      if (flower) {
        if (!extra || now - extra.born > extra.f.duration + 5) {
          const id = -1 - Math.floor(ms);
          extra = { id, born: now, f: flight(id, flower) };
        }
        return true;
      }
    }
    return hit;
  }
  return { frame, pointer, poses };
}
