import type { Factory, View } from '../types';
import { shared } from '../runtime/shared';
import { surface } from '../runtime/surface';
import { lake, rippleBrushes } from './dragonfly/ripples';
import { palette as pondPalette } from './dragonfly/ink';
import { palette, yieldBrush } from './orchid/ink';
import { cliffs, shoals, water } from './orchid/valley';
import { bank, ledge } from './orchid/stones';
import { leaves, pen } from './orchid/leaves';
import { blossoms } from './orchid/flowers';

const acquire = shared(async (key, signal) => {
  const p = palette(key === 'night');
  const blades = leaves(),
    flowers = blossoms(p);
  await yieldBrush();
  if (signal.aborted) return;
  const far = await cliffs(p, signal);
  if (!far) return;
  const shore = await bank(p, signal);
  if (!shore) return;
  const front = await ledge(p, signal);
  if (!front) return;
  const flats = shoals(p);
  await yieldBrush();
  if (signal.aborted) return;
  const river = water(p);
  await yieldBrush();
  if (signal.aborted) return;
  return {
    p,
    blades,
    flowers,
    far,
    shore,
    front,
    flats,
    river,
    rings: rippleBrushes(pondPalette(p.dark)),
  };
});

export const create: Factory = (root, view) => {
  const base = surface(root),
    water = surface(root),
    wind = surface(root);
  const c = base.getContext('2d')!,
    air = wind.getContext('2d')!,
    wet = water.getContext('2d')!;
  const waves = lake(wet);
  let art: Awaited<ReturnType<typeof acquire>>;
  let pens: ReturnType<typeof pen>[] = [];
  let scale = 1,
    origin = 0,
    resting = false;

  function resize({ W, H, dpr }: View) {
    if (!art) return;
    resting = false;
    for (const ctx of [c, wet, air]) {
      ctx.canvas.width = Math.max(1, Math.round(W * dpr));
      ctx.canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    // 兰丛与山崖分别靠左、右岸取景。窄屏放开长叶的右端，保留花苞。
    const portrait = W / H < 1.05;
    scale = portrait ? Math.min(W / 530, H / 1500) : Math.min(W / 1420, H / 941);
    origin = H - scale * 941;
    const mountain = Math.min(W / (portrait ? 930 : 1160), H / 941);
    const x = W - (portrait ? 1580 : 1672) * mountain,
      y = H - 941 * mountain;
    c.globalAlpha = portrait ? 0.47 : 0.79;
    art.far(c, x, y, mountain);
    c.globalAlpha = 1;
    art.river(c, x, y, mountain);
    art.flats(c, x, y, mountain);
    art.shore(c, 0, origin, scale);
    air.translate(0, origin);
    air.scale(scale, scale);
    const { far, shore, front, flats } = art;
    // 只取岸线与石滩的实墨遮住水纹，倒影和横波仍可点水。
    waves.resize(W, H, y + 793 * mountain, (mask) => {
      far(mask, x, y, mountain);
      flats(mask, x, y, mountain);
      shore(mask, 0, origin, scale);
      front(mask, 0, origin, scale);
    });
  }
  return {
    layers: { base, water, wind },
    ready: acquire(view.dark ? 'night' : 'day', view.signal).then((picture) => {
      if (view.signal.aborted || !picture) return;
      art = picture;
      pens = picture.blades.map((blade) => pen(air, picture.p, blade));
      resize(view);
    }),
    resize,
    frame(ms, still) {
      if (!art) return;
      waves.frame(ms, still, art.rings);
      const t = still ? 0 : (ms % 20000) / 1000;
      const quiet = (still || t === 0 || t > 19) && !pens.some((brush) => brush.active);
      if (quiet && resting) return;
      resting = quiet;
      air.clearRect(0, 244, 1220, 706);
      for (const [i, brush] of pens.entries()) {
        if (i === 8) art.flowers(air, t);
        brush.draw(t, ms, still);
      }
      art.front(air, 0, 0, 1);
    },
    pointer(e, ms) {
      if (!art) return false;
      const x = e.x / scale,
        y = (e.y - origin) / scale;
      if (e.phase === 'move' && (e.dx || e.dy)) {
        let hit = false;
        for (const brush of pens) if (brush.disturb(x, y, e.dx, e.dy, ms)) hit = true;
        return hit;
      }
      if (e.phase !== 'down' || pens.some((brush) => brush.covers(x, y))) return false;
      return waves.pointer(e, ms);
    },
    destroy: waves.destroy,
  };
};
