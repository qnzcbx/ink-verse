import type { Factory, View as SceneView } from '../types';
import { shared } from '../runtime/shared';
import type { BambooOptions } from '../types';
import { clamp, lerp, motifOpacity, smooth } from '../math';
import { bambooArt, crop, type BambooLeaf } from './bambooArt.js';
import { inkHitMap } from '../brushes/inkHit';

type View = NonNullable<BambooOptions['view']>;
const breeze = { interval: 4600, step: 1000 / 24, angle: 0.052, reach: 4.5 };
type Impulse = { leaf: BambooLeaf; start: number; duration: number; strength: number };
type FallingLeaf = {
  leaf: BambooLeaf;
  born: number;
  duration: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  swayAmp: number;
  swayFreq: number;
  flipFreq: number;
  phase: number;
  spin: number;
  baseAngle: number;
};

// 常态清风：持续微风底波叠加周期性阵风，由左至右拂过竹梢。
function wind(time: number) {
  const index = Math.floor(time / breeze.interval);
  const start = 360 + 320 * Math.sin(index * 2.17);
  const duration = 2650 + 520 * Math.cos(index * 1.39);
  return { index, duration, elapsed: (time % breeze.interval) - start };
}

function angle(leaf: BambooLeaf, gust: ReturnType<typeof wind>, age: number, scale: number) {
  const [x, y] = leaf.root;
  const phase = leaf.seed * 6.28 + gust.index * 2.41;
  const length = Math.hypot(leaf.tip[0] - x, leaf.tip[1] - y) * scale;
  const limit = Math.min(breeze.angle, breeze.reach / Math.max(18, length));
  const baseSway =
    0.26 * Math.sin(age * 0.00145 + leaf.seed * 6.28 + x * 0.0055) +
    0.13 * Math.sin(age * 0.00235 + leaf.seed * 11.3);
  const delay = x * 1.05 + leaf.seed * 320 + y * 0.22;
  const t = (gust.elapsed - delay) / (gust.duration * (0.85 + leaf.seed * 0.25));
  let gustSway = 0;
  if (t > 0 && t < 1) {
    const envelope = Math.sin(Math.PI * t) ** 1.4;
    const strength = 0.72 + 0.34 * Math.sin(phase);
    const dir = Math.sin(gust.index * 1.9 + 0.5) >= 0 ? 1 : -1;
    gustSway = dir * strength * envelope * Math.sin(t * 7.6 + phase * 0.35) * (1 - 0.22 * t);
  }
  return clamp((baseSway + gustSway) * limit, -limit * 1.25, limit * 1.25);
}

const DESKTOP_ASPECT = 4 / 3;
const PORTRAIT_ASPECT = 0.45;
const MIN_VISIBLE_BAMBOO_WIDTH = 520;

export function bambooHomeLayout(w: number, h: number) {
  const aspect = w / Math.max(1, h);
  if (aspect >= DESKTOP_ASPECT) {
    const scale = Math.min(w / 1672, h / 941);
    return { x: 0, y: h - 941 * scale, scale };
  }
  // 随容器纵横比平滑过渡：平板与手机竖屏保持修竹拔节感，超出右侧的末梢叶尖自然裁切。
  const t = smooth(clamp((DESKTOP_ASPECT - aspect) / (DESKTOP_ASPECT - PORTRAIT_ASPECT), 0, 1));
  const edgeHeightRatio = (crop.height * DESKTOP_ASPECT) / 1672;
  const heightRatio = lerp(edgeHeightRatio, 0.54, t * t);
  const scale = Math.min((h * heightRatio) / crop.height, w / MIN_VISIBLE_BAMBOO_WIDTH);
  const bottomAnchor = lerp(941, 888, t);
  return { x: 0, y: h - bottomAnchor * scale, scale };
}

// 沿用 画稿取景。近观只给容器内可见区域分配像素。
function layout(w: number, h: number, view: View) {
  const mobile = w <= 700;
  if (view === 'home') return bambooHomeLayout(w, h);
  const top = Math.min(h * 0.2, mobile ? 112 : Math.max(88, h * 0.132));
  const area = h - top - Math.min(h * 0.12, mobile ? 44 : h * 0.09);
  if (view === 'close') {
    const scale = Math.min(w / (mobile ? 422 : 680), area / (mobile ? 500 : 333));
    return { x: (w - 475 * scale) / 2, y: top + area * 0.5 - 266 * scale, scale };
  }
  const dual = view === 'compare',
    stacked = dual && w / h < 0.9;
  const span = dual && !stacked ? w * 0.47 : w * 0.93;
  const available = stacked ? area * 0.5 : area;
  const gap = dual ? Math.min(31, available * 0.15) : 0;
  const scale = Math.min(span / crop.width, (available - gap) / crop.height);
  const x = (dual && !stacked ? w * 0.75 : w * 0.5) - (crop.width * scale) / 2;
  const y = top + (available - crop.height * scale - gap) / 2;
  return {
    x,
    y: y + (stacked ? available : 0) - crop.top * scale,
    scale,
    reference: dual ? { x: stacked ? x : x - w * 0.5, y } : undefined,
  };
}

export class BambooScene {
  private readonly layer = document.createElement('div');
  readonly canvas = document.createElement('canvas');
  private readonly ctx = this.canvas.getContext('2d')!;
  private art?: Awaited<ReturnType<typeof bambooArt>>;
  ready!: Promise<void>;
  private now = 0;
  private onInk?: ReturnType<typeof inkHitMap>;
  private impulses: Impulse[] = [];
  private falling: FallingLeaf[] = [];
  private hadFalling = false;
  private lastDrop = -Infinity;
  private lastHit = -Infinity;
  private dropSeq = 0;
  private view: View = 'home';
  private moving = true;
  private rect?: { x: number; y: number; w: number; h: number };
  private scale = 1;
  private last = -Infinity;
  private swaying = false;
  private opacity = -1;
  private offsetX = 0;
  private offsetY = 0;

  constructor(
    private env: SceneView,
    root: HTMLElement,
  ) {
    this.layer.className = 'ink-bamboo';
    this.layer.setAttribute('aria-hidden', 'true');
    Object.assign(this.layer.style, {
      position: 'absolute',
      inset: '0',
      overflow: 'hidden',
      pointerEvents: 'none',
    });
    this.canvas.style.position = 'absolute';
    this.layer.append(this.canvas);
    root.append(this.layer);
  }

  get standalone() {
    return this.view !== 'home';
  }

  configure(options: BambooOptions, now: number) {
    const { W, H, dpr } = this.env;
    const { mode = 'ink', breeze = true, reference } = options;
    this.impulses.length = 0;
    this.falling.length = 0;
    this.hadFalling = false;
    this.lastDrop = -Infinity;
    this.lastHit = -Infinity;
    this.view = options.view ?? 'home';
    this.moving = breeze && mode === 'ink';
    const frame = layout(W, H, this.view);
    const { x, y, scale } = frame;
    this.scale = scale;
    const density = scale * dpr > 2 ? 3 : 1.6;
    this.ready = acquire([mode, +this.env.dark, density].join('/'), this.env.signal).then((art) => {
      if (!art || this.env.signal.aborted) return;
      this.art = art;
      this.layer.dataset.ready = 'true';
      this.frame(this.now, true);
    });
    const padRight = this.view === 'home' ? 280 : 0;
    const padBottom = this.view === 'home' ? 90 : 0;
    const left = Math.max(0, x),
      top = Math.max(0, y + crop.top * scale);
    const w = Math.min(W, x + (crop.width + padRight) * scale) - left;
    const h = Math.min(H, y + (crop.top + crop.height + padBottom) * scale) - top;
    this.rect = { x: left, y: top, w, h };
    const px = (v: number) => v + 'px';
    Object.assign(this.canvas.style, { left: px(left), top: px(top), width: px(w), height: px(h) });
    const width = Math.max(1, Math.round(w * dpr)),
      height = Math.max(1, Math.round(h * dpr));
    this.offsetX = x - left;
    this.offsetY = y - top;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.layer.style.zIndex = this.standalone ? '2' : '0';
    this.layer.dataset.view = this.view;
    this.layer.dataset.mode = mode;
    this.layer.style.background = this.view === 'home' ? '' : this.env.dark ? '#1d2524' : '#f7f4ed';
    this.frame(now, true);
  }

  frame(now: number, force = false) {
    this.now = now;
    if (!this.art) return;
    const age = now - 0;
    const opacity = this.view === 'home' ? motifOpacity(age / 1000) : 1;
    if (this.opacity !== opacity) {
      this.canvas.style.opacity = String(opacity);
      this.opacity = opacity;
    }
    if (!force && now - this.last < breeze.step) return;
    const gust = wind(age);
    if (this.env.still) {
      this.impulses.length = 0;
      this.falling.length = 0;
    }
    if (this.impulses.length)
      this.impulses = this.impulses.filter((i) => now < i.start + i.duration);
    if (this.falling.length)
      this.falling = this.falling.filter((f) => now < f.born + f.duration * 1000);
    const ambient = this.moving && !this.env.still;
    const hasFalling = this.falling.length > 0;
    const active = ambient || this.impulses.length > 0 || hasFalling;
    if (!force && !active && !this.swaying && !this.hadFalling) return;
    this.last = now;
    this.swaying = active;
    const fullRedraw = force || hasFalling || this.hadFalling;
    this.hadFalling = hasFalling;
    const { ctx, canvas, scale, art } = this;
    const d = this.env.dpr;
    ctx.save();
    ctx.resetTransform();
    if (!fullRedraw) {
      // 仅还原有活动叶片的局部底稿。留出叶尖摆动及抗锯齿边缘。
      const pad = 7 * d;
      ctx.beginPath();
      // 对齐物理像素，反复重绘时裁剪边缘不会累积半透明墨色。
      for (const leaf of art.leaves) {
        const left = (leaf.x * scale + this.offsetX) * d;
        const top = (leaf.y * scale + this.offsetY) * d;
        ctx.rect(
          Math.floor(left - pad),
          Math.floor(top - pad),
          Math.ceil(leaf.w * scale * d + 2 * pad + 1),
          Math.ceil(leaf.h * scale * d + 2 * pad + 1),
        );
      }
      ctx.clip();
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale * d, 0, 0, scale * d, this.offsetX * d, this.offsetY * d);
    ctx.drawImage(art.base, 0, crop.top, crop.width, crop.height);
    for (const leaf of art.leaves) {
      const [x, y] = leaf.root;
      ctx.save();
      ctx.translate(x, y);
      let rotation = ambient ? angle(leaf, gust, age, scale) : 0;
      if (this.impulses.length) {
        let push = 0;
        for (const impulse of this.impulses) {
          if (impulse.leaf !== leaf || now <= impulse.start) continue;
          const t = (now - impulse.start) / impulse.duration;
          push += impulse.strength * Math.sin(t * 8) * (1 - t) ** 2;
        }
        const length = Math.hypot(leaf.tip[0] - x, leaf.tip[1] - y) * scale;
        const limit = Math.min(0.055, 4 / Math.max(18, length));
        rotation = clamp(rotation + push * limit, -limit * 1.4, limit * 1.4);
      }
      if (rotation) ctx.rotate(rotation);
      ctx.globalAlpha = leaf.opacity;
      ctx.drawImage(leaf.image, leaf.x - x, leaf.y - y, leaf.w, leaf.h);
      ctx.restore();
    }
    // 绘制点击后随风飘落的竹叶：顺风滑翔、左右轻荡、缓缓翻旋淡出。
    for (const f of this.falling) {
      const elapsed = Math.max(0, (now - f.born) / 1000);
      const p = clamp(elapsed / f.duration, 0, 1);
      const entry = smooth(clamp(p * 6, 0, 1));
      const exit = 1 - smooth(clamp((p - 0.72) / 0.28, 0, 1));
      const sway = Math.sin(elapsed * f.swayFreq + f.phase) * f.swayAmp * entry;
      const px = f.x + f.vx * elapsed + sway;
      const py =
        f.y +
        f.vy * elapsed * (0.62 + 0.38 * Math.min(1, elapsed)) +
        Math.cos(elapsed * f.swayFreq + f.phase) * 9 * entry;
      const rot = f.baseAngle + Math.sin(elapsed * f.swayFreq + f.phase) * 0.42 + f.spin * elapsed;
      const flip = 0.4 + 0.6 * Math.abs(Math.cos(elapsed * f.flipFreq + f.phase));
      const cx = f.leaf.x + f.leaf.w * 0.5;
      const cy = f.leaf.y + f.leaf.h * 0.5;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.scale(1, flip);
      ctx.globalAlpha = f.leaf.opacity * 0.92 * entry * exit;
      ctx.drawImage(f.leaf.image, f.leaf.x - cx, f.leaf.y - cy, f.leaf.w, f.leaf.h);
      ctx.restore();
    }
    ctx.restore();
    if (force) this.onInk = inkHitMap(canvas, canvas.width / d, canvas.height / d);
  }

  private spawnFallingLeaves(artX: number, artY: number, now: number) {
    if (!this.art || !this.art.leaves.length || this.falling.length >= 6) return;
    // 间隔超过 1 秒的点击必落叶，高频连点以自然概率触发，避免落叶泛滥。
    const ready = now - this.lastDrop > 1000;
    const roll = Math.random();
    if (!ready && roll > 0.68) return;
    this.lastDrop = now;

    // 优先从触点附近的叶片挑选，保持墨色浓淡与竹丛层次一致。
    const ranked = this.art.leaves
      .map((leaf) => {
        const cx = leaf.x + leaf.w * 0.5;
        const cy = leaf.y + leaf.h * 0.5;
        return { leaf, cx, cy, dist: Math.hypot(artX - cx, artY - cy) };
      })
      .sort((a, b) => a.dist - b.dist);

    const count = this.falling.length <= 4 && roll < 0.36 ? 2 : 1;
    const pool = ranked.slice(0, Math.min(5, ranked.length));
    for (let i = 0; i < count; i++) {
      const pick = pool[(this.dropSeq++ + i) % pool.length];
      const jitterX = (Math.random() - 0.3) * 28;
      const jitterY = (Math.random() - 0.5) * 22;
      this.falling.push({
        leaf: pick.leaf,
        born: now + i * 160,
        duration: 3.4 + Math.random() * 1.4,
        x: lerp(artX, pick.cx, 0.55) + jitterX,
        y: lerp(artY, pick.cy, 0.55) + jitterY,
        vx: 38 + Math.random() * 44,
        vy: 62 + Math.random() * 42,
        swayAmp: 24 + Math.random() * 26,
        swayFreq: 2.1 + Math.random() * 1.1,
        flipFreq: 1.5 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() < 0.5 ? -1 : 1) * (0.28 + Math.random() * 0.42),
        baseAngle: (Math.random() - 0.5) * 0.45,
      });
    }
  }

  hit(
    x: number,
    y: number,
    dx: number,
    dy: number,
    now: number,
    phase: import('../types').Contact['phase'] = 'move',
  ) {
    const rect = this.rect;
    if (!rect || !this.art || this.layer.dataset.ready !== 'true') return false;
    if (x < 0 || y < 0 || x > this.env.W || y > this.env.H) return false;
    x -= rect.x;
    y -= rect.y;
    if (x < 0 || y < 0 || x > rect.w || y > rect.h) return false;
    if (!this.onInk?.(x, y, 12)) return false;
    if (this.env.still) return true;
    const artX = (x - this.offsetX) / this.scale;
    const artY = (y - this.offsetY) / this.scale;
    if (phase === 'down') {
      this.spawnFallingLeaves(artX, artY, now);
    }
    if (now - this.lastHit < 240) return true;
    this.lastHit = now;
    // 轻触时仍带动邻近叶片微微一颤，配合落叶更显自然。
    const speed = Math.hypot(dx, dy);
    for (const leaf of this.art.leaves) {
      const [rx, ry] = leaf.root;
      const vx = leaf.tip[0] - rx,
        vy = leaf.tip[1] - ry;
      const distance = Math.hypot(artX - rx - vx * 0.45, artY - ry - vy * 0.45);
      if (distance > 265) continue;
      const cross = speed ? (vx * dy - vy * dx) / (Math.hypot(vx, vy) * speed) : -1;
      const strength =
        (cross > 0 ? 1 : -1) * (0.65 + 0.45 * Math.abs(cross)) * (1 - (distance / 265) ** 2);
      this.impulses.push({
        leaf,
        strength,
        start: now + distance * 0.45,
        duration: 1100 + leaf.seed * 350,
      });
    }
    return true;
  }

  destroy() {
    this.layer.remove();
    this.canvas.width = this.canvas.height = 0;
    this.impulses.length = 0;
    this.falling.length = 0;
  }
}

const acquire = shared((key, signal) => {
  const [mode, dark, k] = key.split('/');
  return bambooArt(mode as NonNullable<BambooOptions['mode']>, dark === '1', Number(k), signal);
});
export const create: Factory = (root, v) => {
  const b = new BambooScene(v, root);
  b.configure(v.bamboo ?? {}, 0);
  return {
    ready: b.ready,
    layers: { base: b.canvas },
    ownReveal: true,
    frame(ms, still) {
      b.frame(still ? 1000 : ms, still);
    },
    pointer(e, t) {
      return b.hit(e.x, e.y, e.dx, e.dy, t, e.phase);
    },
    destroy() {
      b.destroy();
    },
  };
};
