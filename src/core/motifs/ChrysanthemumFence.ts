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
  // 整丛花共用原宽幅横篱，避免窄幅右桩穿过下方的浅菊。
  const rail = fence(p, false);
  await new Promise<void>(resolve => setTimeout(resolve, 0));
  if (!signal.aborted) return { ridge, plants, rail, ...ground(p) };
});

export const create: Factory = (root, view) => {
  const base = surface(root), wind = surface(root);
  const still = base.getContext('2d')!, air = wind.getContext('2d')!;
  let art: Awaited<ReturnType<typeof acquire>>;
  let resting = false, inset = 0;
  function resize({ W, H, dpr }: View) {
    if (!art) return;
    const narrow = W < 1190 || W / H < 1.3;
    resting = false;
    for (const c of [still, air]) {
      c.canvas.width = Math.max(1, Math.round(W * dpr));
      c.canvas.height = Math.max(1, Math.round(H * dpr));
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    // 远山另取景。窄幅保留整丛花，按垂菊左缘与最高的浅菊给风摆留余地。
    const ridgeScale = Math.min(W / 1460, H / 930);
    art.ridge(still, [0, H * (H <= 480 ? 0.68 : narrow ? 0.54 : 0.414)], 0, ridgeScale, narrow ? 0.81 : 1);
    const side = W / 2 - (W > 1024 ? 343 : 291);
    const below = H <= 480 ? H * 0.45 - 63 : H * 0.57 - 87;
    // 中等宽度下，只在山肩接近中央留白时沿缓弧收墨。
    if (!narrow && side < 580 * ridgeScale) {
      still.save();
      still.globalCompositeOperation = 'destination-out';
      still.translate(side + 220, H - below - 50);
      still.scale(330, 60);
      const fade = still.createRadialGradient(0, 0, 1, 0, 0, 1.28);
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, '#0000');
      still.fillStyle = fade;
      still.fillRect(-1.3, -1.3, 2.6, 2.6);
      still.restore();
    }
    const size = narrow
      ? Math.min(W / 1010, Math.max(0.01, below / 700, Math.min(side / 535, below / 465)))
      : Math.min(W / 1580, H / 934, side / 537, below / 460);
    // 主花下方的垂菊保持原位，只有主花向右让出中部留白。
    inset = narrow ? 0 : Math.max(0, 584 - side / size);
    for (const c of [still, air]) {
      c.translate(W - size * (narrow ? 1630 : 1672), H - size * 941);
      c.scale(size, size);
    }
    art.plants.still(still);
    // 石面是半透明淡墨，只在底稿上扣去被遮挡的茎段。
    still.save();
    still.globalCompositeOperation = 'destination-out';
    still.fill(art.behindStone);
    still.restore();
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
      const rail = art.rail;
      art.plants.moving(air, inset, t, () => rail(air, [0, 0]));
      art.earth(air, [0, 0]);
    },
    pointer: () => false,
  };
};
