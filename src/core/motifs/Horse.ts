import type { Factory, View as SceneView } from '../types';
import { shared } from '../runtime/shared';
import { motifOpacity } from '../math';
import { stacked } from '../layout/sceneLayout';
import { inkHitMap } from '../brushes/inkHit';
import {
  crop,
  paintHorse,
  paintLandscape,
  paintWind,
  type HorseArt,
  type HorseLayout,
} from './horseArt.js';

type Art = HorseArt & { hit: ReturnType<typeof inkHitMap> };
function layout(w: number, h: number): HorseLayout {
  const stack = stacked(w, h);
  if (stack) {
    const s = Math.min(w / 730, (h * (h <= 620 ? 0.36 : 0.415)) / 740);
    return { stack, s, x: w * 0.46 - 315 * s, y: h * (h <= 620 ? 0.775 : 0.748) - 390 * s };
  }
  const s = Math.min(w / 1659, h / 948);
  return {
    stack,
    s,
    x: Math.max(0, (w / 1659 - s) * 368),
    y: Math.max(h * 0.036, (h - s * 948) * 0.5),
  };
}

export class HorseScene {
  private readonly layer = document.createElement('div');
  readonly base = document.createElement('canvas');
  readonly wind = document.createElement('canvas');
  ready!: Promise<void>;
  private art?: Art;
  private grasses: ReturnType<typeof paintLandscape> = [];
  private view!: HorseLayout;
  private dark?: boolean;
  private last = -Infinity;
  private opacity = -1;
  private now = 0;

  constructor(
    private env: SceneView,
    root: HTMLElement,
  ) {
    this.layer.className = 'ink-horse';
    this.layer.setAttribute('aria-hidden', 'true');
    Object.assign(this.layer.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
    for (const canvas of [this.base, this.wind]) {
      Object.assign(canvas.style, {
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
      });
      this.layer.append(canvas);
    }
    root.append(this.layer);
  }
  configure(now: number) {
    const { W, H, dark } = this.env;
    this.now = now;
    this.view = layout(W, H);
    this.dark = dark;
    this.ready = acquire(String(dark), this.env.signal).then((art) => {
      if (art && !this.env.signal.aborted) this.draw(art);
    });
  }
  private draw(art: Art) {
    const { W, H, dpr } = this.env;
    for (const canvas of [this.base, this.wind]) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.getContext('2d')!.scale(dpr, dpr);
    }
    this.art = art;
    this.grasses = paintLandscape(this.base.getContext('2d')!, this.dark!, W, H, this.view, art);
    this.last = -Infinity;
    this.frame(this.now);
    this.layer.hidden = false;
    this.layer.dataset.ready = 'true';
  }
  frame(now: number) {
    this.now = now;
    if (!this.art) return;
    const age = (now - 0) / 1000;
    const opacity = motifOpacity(age);
    if (this.opacity !== opacity) {
      this.layer.style.opacity = String(opacity);
      this.opacity = opacity;
    }
    // 使用引擎时钟，暂停、切后台不再调度额外的动画。
    const ms = this.env.still ? 0 : now - 0;
    if (ms >= this.last && ms - this.last < 1000 / 20) return;
    this.last = ms;
    const c = this.wind.getContext('2d')!;
    c.clearRect(0, 0, this.env.W + 1, this.env.H + 1);
    paintWind(c, this.dark!, this.view, this.art, this.grasses, ms / 1000);
  }
  hit(x: number, y: number) {
    const { x: left, y: top, s } = this.view;
    return this.art?.hit((x - left) / s + crop.left, (y - top) / s + crop.top, 10 / s) ?? false;
  }
  destroy() {
    this.layer.remove();
    for (const canvas of [this.base, this.wind]) canvas.width = canvas.height = 0;
  }
}

const acquire = shared(async (key, signal) => {
  const paper = await paintHorse(key === 'true', signal);
  if (paper && !signal.aborted)
    return { ...paper, hit: inkHitMap(paper.canvas, crop.width, crop.height) };
});
export const create: Factory = (root, v) => {
  const h = new HorseScene(v, root);
  h.configure(0);
  return {
    ready: h.ready,
    ownReveal: true,
    layers: { base: h.base, wind: h.wind },
    frame(ms, still) {
      h.frame(still ? 1000 : ms);
    },
    pointer(e) {
      return h.hit(e.x, e.y);
    },
    destroy() {
      h.destroy();
    },
  };
};
