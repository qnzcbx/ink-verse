import type { Factory, View } from '../types';
import { smooth } from '../brushes/geometry.js';
import { shared } from '../runtime/shared';
import { surface } from '../runtime/surface';
import { palette } from './dragonfly/ink';
import { bank, reeds } from './dragonfly/bank';
import { foreground, pads, water, wavelets } from './dragonfly/water';
import { perch } from './dragonfly/perch';
import { wingPose, wings } from './dragonfly/wings';

const acquire = shared(async (key, signal) => {
  const p = palette(key === 'night');
  const shore = bank(p), rushes = reeds(p);
  await new Promise<void>(resolve => setTimeout(resolve, 0));
  if (signal.aborted) return;
  const leaves = pads(p), near = foreground(p), lines = wavelets(p), ripples = water(p);
  await new Promise<void>(resolve => setTimeout(resolve, 0));
  if (!signal.aborted) return { shore, rushes, leaves, near, lines, ripples, perch: perch(p), wings: wings(p) };
});

export const create: Factory = (root, view) => {
  const base = surface(root), wind = surface(root);
  const c = base.getContext('2d')!, air = wind.getContext('2d')!;
  let art: Awaited<ReturnType<typeof acquire>>;
  let last = -1;

  function resize({ W, H, dpr }: View) {
    if (!art) return;
    for (const ctx of [c, air]) {
      ctx.canvas.width = Math.max(1, Math.round(W * dpr));
      ctx.canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.imageSmoothingQuality = 'high';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    last = -1;
    // 胸节为画稿原点，梗入水处在 (-69, 306)。窄屏将两岸移出画幅，主景独立取景。
    const tall = smooth((1.53 - W / H) / 1.03);
    const short = H <= 480;
    const side = W / 2 + (W > 1024 ? 343 : 291);
    const below = Math.min(H * 0.85, short ? H * 0.55 + 59 : H * 0.43 + 82);
    const natural = Math.min(W / (1620 - 870 * tall), H / 941);
    // 有侧向余量时给翼尖、尾端让位，否则整只蜻蜓移到中央留白下方。
    const left = 124 + 33 * smooth((920 - H) / 100) + 51 * smooth((750 - H) / 80);
    const beside = (W - side) / (left + 172);
    const room = beside > natural * 0.8;
    const s = Math.min(natural, room ? beside : Math.max(0.01, (H - below) / 440));
    const x = room ? Math.max(W * 0.685, side + left * s) : W * (0.685 - 0.033 * tall);
    const y = Math.min(H - 349 * s, Math.max(H * (0.565 + tall * 0.095), room ? 0 : below + 83 * s));
    const edges = Math.min(W / (1610 - 360 * tall), short ? (H - below) / 415 : H / 941);
    const shore = Math.min(W / (1620 - 500 * tall), short ? edges : H / 941);
    const margin = room ? 113 - 51 * smooth((W - 1350) / 450) : 130 - tall * 36;
    const waterline = Math.max(H * (0.59 + 0.019 * tall), below + (short ? 175 : margin) * shore);
    c.globalAlpha = 0.72;
    art.shore(c, 0, waterline, shore);
    c.globalAlpha = 0.76;
    const surfaceY = Math.max(H * 0.725, below + 42 * edges);
    art.lines(c, W * 0.45, surfaceY, edges);
    art.lines(c, W * 0.88, surfaceY + 0.012 * H, edges * 1.19);
    c.globalAlpha = 0.84;
    art.leaves(c, W * (0.243 + 0.045 * tall), H * (short ? 0.84 : 0.79 + tall * 0.046), edges);
    art.rushes(c, -tall * 103 * edges, H, edges);
    art.ripples(c, x - 69 * s, y + 306 * s, s);
    c.globalAlpha = 1;
    art.perch(c, x, y, s);
    c.globalAlpha = 0.68;
    art.near(c, W + tall * 87 * edges, H + (short ? 78 : 7) * edges, edges);
    c.globalAlpha = 1;
    air.translate(x, y);
    air.scale(s, s);
  }

  return {
    layers: { base, wind },
    restOnPause: true,
    ready: acquire(view.dark ? 'night' : 'day', view.signal).then(picture => {
      if (view.signal.aborted) return;
      art = picture;
      resize(view);
    }),
    resize,
    frame(ms, still) {
      if (!art) return;
      const pose = still ? 0 : wingPose(ms);
      if (pose === last) return;
      last = pose;
      art.wings(air, pose);
    },
    pointer: () => false,
  };
};
