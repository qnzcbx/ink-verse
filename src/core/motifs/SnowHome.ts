/// <reference types="vite/client" />
import { smooth } from '../brushes/geometry.js';
import type { Factory, View } from '../types';
import { shared } from '../runtime/shared';
import { surface } from '../runtime/surface';
import { palette } from './snow/ink';
import SnowPainter from './snow/paint.worker?worker&inline';
import type { Artwork } from './snow/paint';
import { footprints } from './snow/traveller';
import { light, snowfall } from './snow/air';

// 同主题的并发实例共用一次建稿。最后一位使用者退出时，即可终止未完成的绘制。
function offscreen(dark: boolean, signal: AbortSignal): Promise<Artwork> {
  return new Promise((resolve) => {
    const worker = new SnowPainter();
    function done(art?: Artwork) {
      worker.terminate();
      signal.removeEventListener('abort', cancel);
      resolve(art);
    }
    const cancel = () => done();
    signal.addEventListener('abort', cancel, { once: true });
    worker.onmessage = (event) => done(event.data);
    worker.onerror = (event) => {
      event.preventDefault();
      cancel();
    };
    worker.onmessageerror = cancel;
    worker.postMessage(dark);
  });
}

const acquire = shared(async (key, signal) => {
  const dark = key === 'night';
  if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
    const art = await offscreen(dark, signal).catch(() => undefined);
    if (art || signal.aborted) return art;
  }
  const { paint } = await import('./snow/paint');
  if (!signal.aborted) return paint(dark, signal);
});

export const create: Factory = (root, view) => {
  const base = surface(root),
    front = surface(root),
    wind = surface(root);
  const c = base.getContext('2d')!,
    glow = front.getContext('2d')!,
    flakes = wind.getContext('2d')!;
  const p = palette(view.dark),
    snow = snowfall(flakes, p);
  let art: Awaited<ReturnType<typeof acquire>>;
  let transparent = false;
  let compose: (() => void) | undefined;
  function resize({ W, H, dpr }: View) {
    if (!art) return;
    const { sky, paper, plain, hills, tree, home } = art;
    for (const ctx of [c, glow, flakes]) {
      ctx.canvas.width = Math.max(1, Math.round(W * dpr));
      ctx.canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    c.imageSmoothingQuality = 'high';
    snow.resize(W, H);
    // 以柴门落地处为水平基准。窄幅保留灯、人物和部分窗格，左景逐渐退出。
    const tall = smooth((1.4 - W / H) / 0.94),
      short = H <= 480;
    const natural = Math.min(H / 941, W / (1672 - 912 * tall));
    // 手机横屏把门楣让到输入框下边缘之外，脚下仍留出一段雪路。
    const s = short ? Math.min(natural * 0.84, Math.max(0.01, (H * 0.35 - 54) / 234)) : natural;
    const ground = short
      ? Math.max(H * 0.82, Math.min(H * 0.9, H * 0.55 + 54 + 234 * s))
      : H * (0.765 + 0.012 * tall);
    const man = W - (428 - 68 * tall) * s;
    const edge = Math.min(H / 941, W / (1672 - 1020 * tall));
    const left = -478 * edge * tall;
    const fogY = ground - 720 * edge;
    glow.translate(man + 61 * s, ground - 158 * s);
    glow.scale(s, s);
    compose = () => {
      c.clearRect(0, 0, W, H);
      if (!transparent) {
        const skyWidth = Math.max(W, (ground + 32 * s) * 1.87);
        c.fillStyle = p.mist;
        c.fillRect(0, ground, W, H - ground);
        c.drawImage(sky, (W - skyWidth) / 2, 0, skyWidth, ground + 32 * s);
      }
      c.drawImage(plain, 0, ground - 180 * s, W, H - ground + 180 * s);
      c.save();
      c.translate(0, fogY);
      c.scale(edge, edge);
      c.drawImage(hills.image, ...hills.box);
      c.restore();
      const run = Math.min(795 * s, man * (0.95 - 0.19 * tall));
      footprints(c, p, man - 4 * s, ground + 18 * s, s, run, H - ground - 4 * s);
      c.save();
      c.translate(left, fogY);
      c.scale(edge, edge);
      c.drawImage(tree.image, ...tree.box);
      c.restore();
      c.save();
      c.translate(man - 1242 * s, ground - 720 * s);
      c.scale(s, s);
      c.drawImage(home.image, ...home.box);
      c.restore();
      // 纸纤维只附着在已有颜料上，不给透明天空铺底。
      c.save();
      c.globalCompositeOperation = 'source-atop';
      c.globalAlpha = p.dark ? 0.72 : 0.38;
      c.fillStyle = c.createPattern(paper, 'repeat')!;
      c.fillRect(0, 0, W, H);
      c.restore();
    };
    compose();
  }
  return {
    layers: { base, front, wind },
    background(clear) {
      transparent = clear;
      compose?.();
    },
    ready: acquire(view.dark ? 'night' : 'day', view.signal).then((result) => {
      if (view.signal.aborted) return;
      art = result;
      resize(view);
    }),
    resize,
    frame(ms, still) {
      if (!art) return;
      light(glow, p, ms);
      snow.frame(ms, still);
    },
    pointer: snow.pointer,
  };
};
