import type { Factory, View } from '../types';
import { shared } from '../runtime/shared';
import { surface } from '../runtime/surface';
import { palette } from './chrysanthemum/ink';
import { fence, ground, hills } from './chrysanthemum/landscape';
import { branches } from './chrysanthemum/branches';

const acquire = shared(async (key, signal) => {
  const p = palette(key === 'night');
  const ridge = hills(p), plants = branches(p);
  await new Promise<void>(resolve => setTimeout(resolve, 0));
  if (signal.aborted) return;
  const rails = [fence(p, false), fence(p, true)];
  await new Promise<void>(resolve => setTimeout(resolve, 0));
  if (!signal.aborted) return { ridge, plants, rails, earth: ground(p) };
});

export const create: Factory = (root, view) => {
  const base = surface(root), wind = surface(root);
  const still = base.getContext('2d')!, air = wind.getContext('2d')!;
  let art: Awaited<ReturnType<typeof acquire>>;
  let narrow = false, resting = false, inset = 0;
  function resize({ W, H, dpr }: View) {
    if (!art) return;
    narrow = W < 1190 || W / H < 1.3;
    resting = false;
    for (const c of [still, air]) {
      c.canvas.width = Math.max(1, Math.round(W * dpr));
      c.canvas.height = Math.max(1, Math.round(H * dpr));
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    // 远山另取景。窄幅只取两根立桩，垂菊向内收，裁去两边的陪衬花枝。
    const ridgeScale = Math.min(W / 1460, H / 930);
    art.ridge(still, [0, H * (H <= 480 ? 0.68 : narrow ? 0.54 : 0.414)], 0, ridgeScale, narrow ? 0.81 : 1);
    const side = W / 2 - (W > 1024 ? 343 : 291);
    const below = H <= 480 ? H * 0.45 - 63 : H * 0.57 - 87;
    const size = narrow
      ? Math.min(W / 831, Math.max(H * 0.0003, below / 620, Math.min(side / 460, below / 350)))
      : Math.min(W / 1580, H / 934, side / 537, below / 460);
    // 主花下方的垂菊保持原位，只有主花向右让出中部留白。
    inset = narrow ? 0 : Math.max(0, 584 - side / size);
    for (const c of [still, air]) {
      c.translate(W - size * (narrow ? 1534 : 1672), H - size * 941);
      c.scale(size, size);
    }
    art.plants.still(still, narrow);
  }
  return {
    layers: { base, wind },
    ready: acquire(view.dark ? 'night' : 'day', view.signal).then(image => {
      if (view.signal.aborted) return;
      art = image;
      resize(view);
    }),
    resize,
    frame(ms, reduced) {
      if (!art) return;
      const t = reduced ? 0 : ms % 20000 / 1000;
      const calm = t < 0.8 || (t > 8.3 && t < 10.2) || t > 17;
      if (calm && resting) return;
      resting = calm;
      air.clearRect(0, 150, 1740, 830);
      const rail = art.rails[Number(narrow)];
      art.plants.moving(air, narrow, inset, t, () => rail(air, [0, 0]));
      art.earth(air, [0, 0]);
    },
    pointer: () => false,
  };
};
