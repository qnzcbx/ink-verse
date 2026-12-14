import type { Factory, View as SceneView } from '../types';
import { shared } from '../runtime/shared';
import { clamp, lerp, motifOpacity, smooth } from '../math';
import { stacked } from '../layout/sceneLayout';
import { inkHitMap } from '../brushes/inkHit';
import { crop, paintPlum, type Blossom } from './plumArt.js';

type Art = { canvas: HTMLCanvasElement; flowers: Blossom[]; hit: ReturnType<typeof inkHitMap> };
function layout(w: number, h: number) {
  const mobile = w <= 700;
  const portrait = stacked(w, h) || w / h < 1.04;
  // 中宽屏增加横枝占比，逐渐过渡到桌面的原取景。短屏给居中的输入区留空。
  const tablet = clamp((1280 - w) / 256, 0, 1);
  let scale;
  if (mobile) {
    scale = Math.min(w / 1020, (h * 0.38) / crop.height);
  } else if (portrait) {
    // 小屏内容区居中于 41%，下半部约 95px，枝梢在其下入画。
    const available = clamp(h * 0.59 - 95, h * 0.38, h * 0.46);
    scale = Math.min(w / lerp(1250, 1020, tablet), lerp(h * 0.38, available, tablet) / crop.height);
  } else {
    const boost = 1 + 0.15 * tablet * clamp((w - 740) / 200, 0, 1);
    scale = Math.min((w * boost) / 1825, h / 862);
  }
  const bottom = h - (mobile ? Math.min(30, h * 0.04) : 0) - crop.height * scale;
  // 保持 V1 的左下入画和横枝比例。横屏上让上梢从输入区域上方掠过。
  const top = portrait ? bottom : Math.min(bottom, h * 0.39 - (346 - crop.top) * scale);
  return { x: 0, y: top, w: crop.width * scale, h: crop.height * scale };
}

const spread = 1100,
  hold = 5500,
  fade = 4000;
type Tint = {
  canvas: HTMLCanvasElement;
  start: number;
  touched: number;
  progress: number;
  strength: number;
  from: number;
};

// 仅洇开时更新这一朵的小画布。停留与褪色期间复用完整色版。
function reveal(canvas: HTMLCanvasElement, { wash, origin }: Blossom, progress: number) {
  const c = canvas.getContext('2d')!;
  const r = canvas.width / 2;
  c.clearRect(0, 0, r * 2, r * 2);
  c.drawImage(wash, 0, 0, canvas.width, canvas.height);
  if (progress === 1) return;
  // 从浅到浓，宽湿边先润开，再让整瓣的底色显出来。
  const x = r * (1 + origin[0]),
    y = r * (1 + origin[1]);
  const reach = r * (1 + Math.hypot(...origin));
  const edge = c.createRadialGradient(x, y, 0, x, y, reach * (0.62 + progress));
  edge.addColorStop(0, '#000');
  edge.addColorStop(0.6 * progress, '#000');
  edge.addColorStop(0.5 + 0.3 * progress, '#0008');
  edge.addColorStop(1, '#0000');
  c.save();
  c.globalCompositeOperation = 'destination-in';
  c.globalAlpha = smooth(Math.min(1, progress * 1.5));
  c.fillStyle = edge;
  c.fillRect(0, 0, r * 2, r * 2);
  c.restore();
}

export class PlumScene {
  readonly canvas = document.createElement('canvas');
  private readonly tints = new Map<Blossom, Tint>();
  private art?: Art;
  ready!: Promise<void>;
  private rect?: ReturnType<typeof layout>;
  private opacity = -1;

  constructor(
    private env: SceneView,
    root: HTMLElement,
  ) {
    this.canvas.className = 'ink-plum';
    this.canvas.setAttribute('aria-hidden', 'true');
    Object.assign(this.canvas.style, { position: 'absolute', left: '0', pointerEvents: 'none' });
    root.append(this.canvas);
  }

  // Stage mutates the existing view. Keep the same art, Blossom keys and animation clock.
  resize() {
    const { W, H } = this.env;
    const rect = (this.rect = layout(W, H));
    Object.assign(this.canvas.style, {
      top: rect.y + 'px',
      width: rect.w + 'px',
      height: rect.h + 'px',
    });
    if (this.art) this.draw(this.art);
  }

  configure() {
    this.resize();
    this.ready = acquire(String(this.env.dark), this.env.signal).then((art) => {
      if (art && !this.env.signal.aborted) this.draw(art);
    });
  }
  private draw(art: Art) {
    const rect = this.rect!;
    this.art = art;
    this.canvas.width = Math.max(1, Math.round(rect.w * this.env.dpr));
    this.canvas.height = Math.max(1, Math.round(rect.h * this.env.dpr));
    const ctx = this.canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(art.canvas, 0, 0, this.canvas.width, this.canvas.height);
    for (const [flower, tint] of this.tints) this.position(flower, tint.canvas);
    this.canvas.hidden = false;
    this.canvas.dataset.ready = 'true';
  }

  private position(flower: Blossom, canvas: HTMLCanvasElement) {
    const { x, y, radius } = flower;
    const rect = this.rect!;
    const scale = rect.w / crop.width;
    // Keep the original wash resolution as a floor, including on small screens.
    const size = Math.max(flower.wash.width, Math.ceil(2 * radius * scale * this.env.dpr));
    if (canvas.width !== size) {
      canvas.width = canvas.height = size;
      const tint = this.tints.get(flower);
      if (tint?.progress) reveal(canvas, flower, tint.progress);
    }
    canvas.style.left = rect.x + (x - radius) * scale + 'px';
    canvas.style.top = rect.y + (y - crop.top - radius) * scale + 'px';
    canvas.style.width = canvas.style.height = 2 * radius * scale + 'px';
  }

  private touch(flower: Blossom, now: number) {
    const active = this.tints.get(flower);
    if (active) {
      // 褪色中再次轻触时，从当前浓度回升。连续移动只延长停留时间。
      if (active.strength === 1 || now > active.touched + hold) {
        active.from = active.strength;
        active.touched = now;
      }
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.className = 'ink-plum-tint';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = canvas.height = flower.wash.width;
    canvas.style.opacity = String(this.opacity);
    Object.assign(canvas.style, { position: 'absolute', pointerEvents: 'none' });
    this.position(flower, canvas);
    this.canvas.after(canvas);
    this.tints.set(flower, { canvas, start: now, touched: now, progress: 0, strength: 1, from: 1 });
  }

  frame(now: number) {
    const opacity = motifOpacity((now - 0) / 1000);
    if (opacity !== this.opacity) this.canvas.style.opacity = String(opacity);
    for (const [flower, tint] of this.tints) {
      const elapsed = now - tint.start;
      const fading = now - Math.max(tint.start + spread, tint.touched) - hold;
      if (fading >= fade) {
        tint.canvas.remove();
        this.tints.delete(flower);
        continue;
      }
      const progress = Math.min(1, elapsed / spread);
      if (progress > tint.progress) {
        reveal(tint.canvas, flower, progress);
        tint.progress = progress;
      }
      const strength =
        fading > 0
          ? 1 - smooth(fading / fade)
          : lerp(tint.from, 1, smooth(Math.min(1, (now - tint.touched) / spread)));
      if (opacity !== this.opacity || strength !== tint.strength) {
        tint.canvas.style.opacity = String(opacity * strength);
        tint.strength = strength;
      }
    }
    this.opacity = opacity;
  }

  hit(x: number, y: number, now: number) {
    const rect = this.rect;
    if (!rect || !this.art) return false;
    const scale = crop.width / rect.w;
    const u = (x - rect.x) * scale,
      v = (y - rect.y) * scale + crop.top;
    for (const flower of this.art.flowers) {
      if (Math.abs(u - flower.x) > flower.radius || Math.abs(v - flower.y) > flower.radius)
        continue;
      const ctx = this.canvas.getContext('2d')!;
      if (flower.paths.some((path) => ctx.isPointInPath(path, u, v))) {
        if (this.env.still) {
          for (const tint of this.tints.values()) tint.canvas.remove();
          this.tints.clear();
          this.touch(flower, now - spread);
          this.frame(now);
        } else this.touch(flower, now);
        return true;
      }
    }
    return this.art.hit(u, v - crop.top, 10 * scale);
  }

  private release() {
    for (const { canvas } of this.tints.values()) canvas.remove();
    this.tints.clear();
    this.art = undefined;
  }

  destroy() {
    this.release();
    this.canvas.remove();
    this.canvas.width = this.canvas.height = 0;
  }
}

const acquire = shared(async (key, signal) => {
  const paper = await paintPlum(key === 'true', signal);
  if (paper && !signal.aborted)
    return { ...paper, hit: inkHitMap(paper.canvas, crop.width, crop.height) };
});
export const create: Factory = (root, v) => {
  const p = new PlumScene(v, root);
  p.configure();
  return {
    ready: p.ready,
    resize: () => p.resize(),
    ownReveal: true,
    layers: { base: p.canvas },
    frame(ms, still) {
      p.frame(still ? 1500 : ms);
    },
    pointer(e, t) {
      return p.hit(e.x, e.y, v.still ? 1500 : t);
    },
    destroy() {
      p.destroy();
    },
  };
};
