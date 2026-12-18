import type { Factory, View } from '../types';
import { shared } from '../runtime/shared';
import { surface } from '../runtime/surface';
import { smooth } from '../brushes/geometry.js';
import { palette } from './butterfly/ink';
import { roses } from './butterfly/rose';
import { wings, unfold } from './butterfly/wings';
import { insect } from './butterfly/insect';
import { foliage, twigs, pale, pose, onSpray, type Touch } from './butterfly/spray';

const next = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
const acquire = shared(async (key, signal) => {
  const p = palette(key === 'night');
  const wing = await wings(p, signal);
  if (!wing) return;
  await next();
  if (signal.aborted) return;
  const flowers = await roses(p, signal);
  if (!flowers) return;
  const body = insect(p);
  await next();
  if (signal.aborted) return;
  const stem = await twigs(p, signal);
  if (!stem) return;
  await next();
  if (signal.aborted) return;
  const leaves = await foliage(p, signal);
  if (!leaves) return;
  await next();
  if (signal.aborted) return;
  return { wing, body, stem, leaves, flowers, ghost: pale(p) };
});
// 一轮 16 秒，舒翅 1.68 秒，略停后回落。手势不打断已开始的动作。
function natural(ms: number) {
  return unfold(((ms % 16000) - 11200) / 4300);
}
export const create: Factory = (root, view) => {
  const base = surface(root),
    wind = surface(root);
  const paper = base.getContext('2d')!,
    c = wind.getContext('2d')!;
  let art: Awaited<ReturnType<typeof acquire>>;
  let scale = 1,
    left = 0,
    top = 0,
    last = -1,
    rest = false;
  let touch: Touch | undefined,
    reaction = -Infinity;
  let seat = new DOMMatrix(),
    matrices: DOMMatrix[] = [];
  function resize({ W, H, dpr }: View) {
    if (!art) return;
    rest = false;
    const tall = W / H < 1.04;
    // 手机横屏中，中央表单和候选词高度基本固定，翅尖需要额外的净空。
    const clearance = 0.8 + 0.2 * smooth((H - 400) / 230);
    scale = tall ? Math.min(W / 615, H / 1450) : Math.min(W / 1580, (H * clearance) / 941);
    left = tall ? Math.max(W - 1672 * scale, W * 0.34 - 1010 * scale) : W - 1672 * scale;
    top = H - 941 * scale;
    for (const ctx of [paper, c]) {
      ctx.canvas.width = Math.max(1, Math.round(W * dpr));
      ctx.canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(scale * dpr, 0, 0, scale * dpr, dpr * left, dpr * top);
    }
    paper.globalAlpha = 0.155;
    art.ghost(paper, 0, 0);
  }
  function frame(ms: number, still: boolean) {
    if (!art) return;
    if (still || ms < last) {
      touch = undefined;
      reaction = -Infinity;
    }
    last = ms;
    if (touch && ms - touch.start > 2370) touch = undefined;
    const elapsed = ms - reaction;
    const open = Math.max(natural(ms), 0.8 * unfold(elapsed / 3060));
    const phase = ms % 24000;
    const antenna = Math.sin(phase * 0.004) * Math.max(unfold((phase - 6900) / 1930), open);
    const quiet = !touch && !open && !antenna && (phase <= 1000 || phase > 21500);
    if (quiet && rest) return;
    rest = quiet;
    const { at, force } = pose(ms, touch);
    c.clearRect(685, 238, 1070, 760);
    art.stem(c, at);
    for (const [i, l] of art.leaves.entries()) {
      c.save();
      c.translate(...at[l.key]);
      c.rotate(l.angle + force(l.u, l.v, 0.8 + i * 0.073) * (0.034 + 0.014 * (i % 3)));
      c.globalAlpha = l.opacity;
      l.stamp(c, 0, 0);
      c.restore();
    }
    const { flowers, wing, body } = art;
    function mount(key: 'rose' | 'high' | 'left' | 'bud', x: number, y: number, tilt: number) {
      const [u, v] = at[key];
      const angle = (tilt * force(u, v, 1.13) * 180) / Math.PI;
      const m = new DOMMatrix().translate(u, v).rotate(angle).translate(-x, -y);
      c.save();
      c.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      return m;
    }
    mount('bud', 1507, 400, 0.026);
    flowers.bud(c, 0, 0);
    c.restore();
    mount('left', 855, 701, 0.021);
    flowers.side(c, 0, 0);
    c.restore();
    mount('high', 1304, 494, 0.016);
    flowers.upper(c, 0, 0);
    c.restore();
    seat = mount('rose', 1184, 674, 0.012);
    flowers.seat(c, 0, 0);
    matrices = wing.map((w) => w.matrix(open));
    for (const [i, w] of wing.entries()) if (w.far) w.draw(c, matrices[i]);
    body(c, antenna);
    for (const [i, w] of wing.entries()) if (!w.far) w.draw(c, matrices[i]);
    flowers.main(c, 0, 0);
    c.restore();
  }
  return {
    layers: { base, wind },
    resize,
    frame,
    ready: acquire(view.dark ? 'night' : 'day', view.signal).then((a) => {
      if (!a || view.signal.aborted) return;
      art = a;
      resize(view);
    }),
    pointer(e, ms) {
      if (!art || last < 0 || (e.phase !== 'down' && e.phase !== 'move')) return false;
      const x = (e.x - left) / scale,
        y = (e.y - top) / scale;
      const q = seat.inverse().transformPoint({ x, y });
      c.save();
      c.resetTransform();
      const insectHit =
        Math.hypot(q.x - 1023, q.y - 598) < 32 ||
        art.wing.some((w, i) => w.hit(c, matrices[i], q.x, q.y));
      c.restore();
      if (insectHit) {
        if (ms - reaction < 9500 || ms % 16000 > 7800) return false;
        reaction = ms;
        return true;
      }
      if (!onSpray(x, y) || touch) return false;
      touch = {
        x,
        y,
        start: ms,
        force: (e.dx < 0 ? -1 : 1) * Math.min(1.3, 0.56 + Math.hypot(e.dx, e.dy) / 24),
      };
      return true;
    },
  };
};
