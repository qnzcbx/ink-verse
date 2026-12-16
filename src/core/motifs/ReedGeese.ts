import type { Factory, View } from '../types';
import { shared } from '../runtime/shared';
import { surface } from '../runtime/surface';
import { smooth, TAU } from '../brushes/geometry.js';
import { palette } from './geese/ink';
import { marsh } from './geese/marsh';
import { reeds } from './geese/reeds';
import { flight } from './geese/flight';

const acquire = shared(async (key, signal) => {
  const p = palette(key === 'night');
  const shore = marsh(p);
  await new Promise<void>(resolve => setTimeout(resolve, 0));
  if (!signal.aborted) return { shore, ...reeds(p) };
});

export const create: Factory = (root, view) => {
  const base = surface(root), wind = surface(root);
  const c = base.getContext('2d')!, air = wind.getContext('2d')!;
  const p = palette(view.dark);
  let art: Awaited<ReturnType<typeof acquire>>;
  let size = 1, offset = 0, tall = 0;
  function resize({ W, H, dpr }: View) {
    if (!art) return;
    for (const ctx of [c, air]) {
      ctx.canvas.width = Math.max(1, Math.round(W * dpr));
      ctx.canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    tall = smooth((1.36 - W / H) / 0.77);
    const shore = Math.min(W / (1470 - 475 * tall), H / 941);
    const water = H * (0.679 + 0.015 * tall);
    c.drawImage(art.shore, W - 1672 * shore, water - 370 * shore, 1672 * shore, 671 * shore);
    size = Math.min(W / (1570 - 600 * tall), H / 937);
    offset = -tall * 90 * size;
  }
  return {
    layers: { base, wind },
    ready: acquire(view.dark ? 'night' : 'day', view.signal).then(image => {
      if (view.signal.aborted) return;
      art = image;
      resize(view);
    }),
    resize,
    frame(ms, still) {
      if (!art) return;
      const { W, H } = view;
      // 翼相、滑翔、风与起伏的周期都整除 84 秒。
      const t = still ? 0 : (ms % 84000) / 1000;
      air.clearRect(0, 0, W, H);
      flight(air, p, W, H, t);
      // 阵风沿岸传播，根部固定。长茎先摆，穗尖迟半拍回弹。
      const phase = t * TAU / 84;
      const sway = (x: number, id: number, lag: number) => {
        const wave = phase - lag / 84 * TAU;
        const gust = 0.62 + 0.38 * Math.sin(wave * 5 - x * 0.0027);
        return gust * (0.75 * Math.sin(wave * 13 - x * 0.0045 + id * 0.27)
          + 0.25 * Math.sin(wave * 23 - x * 0.009 + id * 1.67));
      };
      for (const stem of art.stems) {
        const { image, x, y, dx, dy, strength } = stem;
        const depth = stem.secondary ? 1 - tall : 1;
        if (depth === 0) continue;
        const anchor = stem.right ? W - (1672 - 80 * tall) * size : offset;
        air.save();
        air.translate(anchor + x * size, H + (y - 941) * size);
        air.scale(size, size);
        if (!still) air.rotate(0.035 * sway(x, stem.id, 0));
        air.globalAlpha = strength * depth * (view.dark ? 0.78 : 1);
        air.drawImage(image, dx, dy);
        air.translate(stem.tipX, stem.tipY);
        if (!still) air.rotate(0.074 * sway(x, stem.id, 0.43));
        air.drawImage(stem.head, -8, stem.headY);
        air.restore();
      }
      air.save();
      air.globalAlpha = view.dark ? 0.76 : 1;
      air.drawImage(art.roots, offset, H - 421 * size, (1120 - 180 * tall) * size, 460 * size);
      air.restore();
    },
    pointer: () => false,
  };
};
