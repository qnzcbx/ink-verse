import type { Factory, View } from '../types';
import { shared } from '../runtime/shared';
import { surface } from '../runtime/surface';
import { palette, settle, sheet } from './peach/brush';
import { tree } from './peach/tree';
import { hills, orchard } from './peach/grove';
import { village, pavilion, fence } from './peach/buildings';
import { stream } from './peach/stream';
import { framing, type Frame } from './peach/layout';
import { drift } from './peach/drift';

// Commit small batches independently: otherwise Chromium may defer rasterisation
// of every path until the final pigment readback, making one large blocking job.
async function paint<T>(steps: Generator<CanvasRenderingContext2D, T>, signal: AbortSignal) {
  for (let step = steps.next(); ; step = steps.next()) {
    if (step.done) return step.value;
    step.value.getImageData(0, 0, 1, 1);
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    if (signal.aborted) return;
  }
}

function* backdrop(p: ReturnType<typeof palette>) {
  const land = sheet(2180, 621);
  land.translate(0, -320);
  for (const _ of hills(land, p)) yield land;
  yield land;
  const grove = orchard(land, p);
  grove.far();
  village(land, p);
  yield land;
  for (const _ of grove.middle()) yield land;
  // 先砌台基，再由近岸岩肩遮住台脚，山石原有的参差轮廓就是接缝。
  pavilion(land, p);
  yield land;
  for (const _ of stream(land, p)) yield land;
  fence(land, p);
  yield land;
  settle(land, 121);
  return land.canvas;
}

// Read-only, at most one master per plane and theme.
const acquireTree = shared((key, signal) => paint(tree(palette(key === 'night')), signal));
const acquireLand = shared((key, signal) => paint(backdrop(palette(key === 'night')), signal));

export const create: Factory = (root, view) => {
  const base = surface(root),
    wind = surface(root);
  const c = base.getContext('2d')!,
    air = wind.getContext('2d')!;
  const key = view.dark ? 'night' : 'day';
  let branch: Awaited<ReturnType<typeof acquireTree>>;
  let land: HTMLCanvasElement | undefined;
  let motion: ReturnType<typeof drift> | undefined;
  function place(frame: Frame, image: HTMLCanvasElement, x: number, y: number) {
    c.save();
    c.translate(frame.x, frame.y);
    c.scale(frame.s, frame.s);
    c.drawImage(image, x, y);
    c.restore();
  }
  function resize({ W, H, dpr }: View) {
    if (!branch || view.signal.aborted) return;
    const layout = framing(W, H);
    for (const ctx of [c, air]) {
      ctx.canvas.width = Math.max(1, Math.round(W * dpr));
      ctx.canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (land) place(layout.land, land, 0, 320);
    place(layout.tree, branch.canvas, -30, -48);
    if (land) motion = drift(layout, branch.sources, palette(view.dark), branch.canvas);
  }
  root.dataset.ready = 'false';
  return {
    layers: { base, wind },
    ownReveal: true,
    ready: (async () => {
      const treeArt = await acquireTree(key, view.signal);
      if (view.signal.aborted) return;
      branch = treeArt;
      resize(view);
      const ground = await acquireLand(key, view.signal);
      if (view.signal.aborted) return;
      land = ground;
      resize(view);
      root.dataset.ready = 'true';
    })(),
    resize,
    frame(ms, still) {
      motion?.frame(air, ms, still);
    },
    pointer(e, ms) {
      return motion?.pointer(e, ms) ?? false;
    },
    destroy() {
      delete root.dataset.ready;
      motion = undefined;
      branch = undefined;
      land = undefined;
    },
  };
};
