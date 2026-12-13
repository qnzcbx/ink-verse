import type { Factory, View as SceneView } from '../types';
import { shared } from '../runtime/shared';
import { surface } from '../runtime/surface';
import { clamp, smooth } from '../math';
import { stacked } from '../layout/sceneLayout';
import { bounds, drip, paintLotusRain, waterY } from './lotusRainArt.js';
function layout(w: number, h: number) {
  const narrow = stacked(w, h) || w / h < 1.08;
  const scale = narrow ? Math.min(w / 1010, h / 1550) : Math.min(w / 1580, h / 896);
  // 短横屏给第八个试写入口下方的花苞多留一点空间。
  const gap = narrow ? Math.min(54, h * (w > h ? 0.05 : 0.076)) : 0;
  return { x: w - bounds.width * scale, y: h - gap - bounds.height * scale, scale };
}
function ripple(c: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number) {
  for (let i = 0; i < 3; i++) {
    const size = r * (1 - i * 0.21);
    c.beginPath();
    c.ellipse(x, y, size, size * 0.134, 0, i * 2.2, i * 2.2 + 5.48);
    c.globalAlpha = alpha * (1 - i * 0.27);
    c.lineWidth = 1.5 - i * 0.28;
    c.stroke();
  }
}
// 从卷边蓄水到落入池面，所有距离都以同一个叶尖为原点。
// 用留白透出纸色，暗边只压在背光侧，避免整圈描边。
function dew(
  c: CanvasRenderingContext2D,
  t: number,
  opacity: number,
  dark: boolean,
  scale: number,
) {
  const period = 3.85,
    flight = 0.53,
    release = period - flight;
  const phase = t % period,
    air = clamp((phase - release) / flight, 0, 1);
  const growth = smooth(clamp(phase / release, 0, 1));
  const neck = smooth(clamp((phase - release + 0.57) / 0.57, 0, 1));
  const size = clamp(0.78 + 0.22 / scale, 1, 1.42);
  const depth = (waterY - drip[1]) / size;
  const rim = dark ? '#c0d7d0' : '#45483d',
    paper = dark ? '#395958' : '#fffdf6';
  c.save();
  c.translate(drip[0], drip[1]);
  c.scale(size, size);
  c.lineCap = 'round';

  // 叶面的水光先滑向卷边，再汇入下垂的水珠。
  const slide = smooth(clamp((phase - 1.2) / 1.64, 0, 1));
  if (slide > 0 && slide < 1) {
    c.beginPath();
    c.ellipse(1 + 17 * (1 - slide), -4 - 12 * (1 - slide), 2.6, 1.18, -0.6, 0, 2 * Math.PI);
    c.globalAlpha = opacity * 0.77 * Math.sin(Math.PI * slide);
    c.fillStyle = '#fffdf5';
    c.fill();
  }

  function glass(x: number, y: number, r: number, tall: number, attached: boolean) {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    const path = new Path2D();
    if (attached) {
      const h = y / r,
        throat = 0.56 - 0.49 * neck;
      path.moveTo(-0.78, -h - 0.58);
      path.bezierCurveTo(-throat, -h + 0.55, -throat, -1.28, -0.84, -0.48);
      path.bezierCurveTo(-1.28, 0.26, -0.8, 1.1, -0.03, 1.12);
      path.bezierCurveTo(0.77, 1.1, 1.32, 0.37, 0.82, -0.5);
      path.bezierCurveTo(throat, -1.52, throat, -h + 0.48, 1.26, -h - 0.9);
    } else {
      path.moveTo(0, -tall);
      path.bezierCurveTo(-0.38, -tall * 0.77, -1, -0.58, -1, 0.08);
      path.bezierCurveTo(-1, 1.42, 1, 1.4, 1, 0.08);
      path.bezierCurveTo(1, -0.52, 0.34, -tall * 0.79, 0, -tall);
    }
    const wash = c.createLinearGradient(-1, -0.5, 0.88, 0.43);
    wash.addColorStop(0, rim + 'd0');
    wash.addColorStop(0.24, paper + 'cb');
    wash.addColorStop(0.55, paper + '71');
    wash.addColorStop(0.9, rim + '99');
    wash.addColorStop(1, rim + 'c8');
    c.globalAlpha = opacity;
    c.fillStyle = wash;
    c.fill(path);
    c.strokeStyle = rim;
    c.globalAlpha = opacity * 0.59;
    c.lineWidth = 0.19;
    c.stroke(path);
    c.globalAlpha = opacity * 0.93;
    c.fillStyle = '#fffef9';
    c.beginPath();
    c.ellipse(-0.39, -0.29, 0.21, 0.45, 0.36, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(0.18, 0.31, 0.47, 0.36, 1.84);
    c.strokeStyle = '#fffef9';
    c.lineWidth = 0.18;
    c.stroke();
    c.restore();
  }
  if (air === 0) {
    glass(0.45 - 0.45 * neck, 1 + 6.2 * growth + 7 * neck, 2.1 + 2.2 * growth, 1, true);
  } else {
    const recoil = 1 - smooth(clamp(air * 4, 0, 1));
    glass(0.45, 1 + 2.6 * recoil, 2.1, 1, true);
    const height = 14.2 + (depth - 18.4) * air * (0.16 + 0.84 * air);
    glass(0, height, 4.15, 1.36 + 0.96 * Math.exp(-air * 6), false);
  }
  if (phase < 0.48) {
    const u = phase / 0.48;
    c.globalAlpha = opacity * (1 - u);
    c.fillStyle = dark ? '#bddbd4' : '#fffdf6';
    c.beginPath();
    c.ellipse(0, depth, 4 + 6 * u, 1.8 - u, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(-3, depth);
    c.quadraticCurveTo(0, depth - 13 * Math.sin(Math.PI * u) * (1 - u), 3, depth);
    c.fill();
  }
  c.restore();
  const wave = phase / period;
  ripple(c, drip[0], waterY, 5 + 158 * (1 - (1 - wave) ** 2), opacity * 0.65 * (1 - wave) ** 2);
}
type Ring = { x: number; y: number; start: number };

export class LotusRainScene {
  readonly art = document.createElement('canvas');
  private rect = layout(1, 1);
  private last = -Infinity;
  private dark?: boolean;
  private dpr = 0;
  private still = false;
  private rings: Ring[] = [];

  constructor(private env: SceneView) {
    this.art.className = 'ink-lotus-rain';
    this.art.setAttribute('aria-hidden', 'true');
    Object.assign(this.art.style, { position: 'absolute', pointerEvents: 'none', opacity: '0' });
    this.rect = layout(env.W, env.H);
    this.dark = env.dark;
    this.ready = acquire(String(env.dark), env.signal).then((source) => {
      if (source && !env.signal.aborted) this.draw(source);
    });
  }
  ready: Promise<void>;
  private raining = false;

  setRain(enabled: boolean) {
    this.raining = enabled;
    this.rings.length = 0;
    this.still = false;
    this.last = -Infinity;
  }
  private draw(source: HTMLCanvasElement) {
    const { W, dpr } = this.env;
    const { x, y, scale } = this.rect;
    // 只为取景内的部分分配像素，窄屏裁去左侧留白。
    const left = Math.max(0, x),
      top = Math.max(0, y);
    const w = W - left,
      h = y + bounds.height * scale - top;
    Object.assign(this.art.style, {
      left: left + 'px',
      top: top + 'px',
      width: w + 'px',
      height: h + 'px',
    });
    this.art.width = Math.max(1, Math.round(w * dpr));
    this.art.height = Math.max(1, Math.round(h * dpr));
    const ctx = this.art.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.scale(dpr, dpr);
    ctx.drawImage(source, x - left, y - top, bounds.width * scale, bounds.height * scale);
    if (y + bounds.height * scale < this.env.H - 1) {
      const fade = ctx.createLinearGradient(0, h - 36 * scale, 0, h);
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, 'transparent');
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, w, h);
    }
    this.art.dataset.ready = 'true';
    this.art.hidden = false;
  }

  hit(x: number, y: number) {
    if (this.env.still || !Number.isFinite(this.last)) return;
    const rect = this.rect;
    const u = (x - rect.x) / rect.scale,
      v = (y - rect.y) / rect.scale;
    if (
      u < 0 ||
      v < 690 ||
      v > bounds.height ||
      this.last - (this.rings.at(-1)?.start ?? -Infinity) < 240
    )
      return;
    this.rings.push({ x: u, y: v, start: this.last });
    if (this.rings.length > 8) this.rings.shift();
    return true;
  }

  frame(c: CanvasRenderingContext2D, now: number) {
    const reduced = this.env.still;
    if (this.still === reduced && now >= this.last && now - this.last < 40) return;
    this.last = now;
    this.still = reduced;
    const { W, H } = this.env,
      { x, y, scale } = this.rect;
    const t = reduced ? 1.8 : (now - 0) * 0.001;
    const opacity = smooth(clamp(t / 1.45, 0, 1));
    if (this.art.style.opacity !== String(opacity)) this.art.style.opacity = String(opacity);
    // 静荷只在水面有触碰时重画动态层，最后一帧清除残纹。
    if (!this.raining && !this.rings.length) return;
    c.clearRect(0, 0, W, H);
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.strokeStyle = this.dark ? '#bbd7cd' : '#343b32';
    c.fillStyle = this.dark ? '#e0ece8' : '#fffdf4';
    if (this.raining) {
      // 细雨在纸面两侧错开，中央留给输入和题句。
      for (let i = 0; i < 36; i++) {
        const phase = (i * 0.618 + t * (0.35 + (i % 7) * 0.046)) % 1;
        const u = (i % 3 === 0 ? 230 : 1000) + ((i * 271) % 830);
        const v = 190 + ((i * 113) % 510) + phase * 87;
        c.beginPath();
        c.moveTo(u, v);
        c.lineTo(u - 3, v + 11 + (i % 19));
        c.lineWidth = 1;
        c.globalAlpha = opacity * 0.16 * Math.sin(Math.PI * phase);
        c.stroke();
      }
      dew(c, t, opacity, this.env.dark, scale);
      for (let i = 0; i < 5; i++) {
        const age = (t * 0.31 + i * 0.37) % 1;
        ripple(
          c,
          418 + i * 170,
          727 + ((i * 71) % 109),
          8 + age * 48,
          opacity * 0.23 * Math.sin(Math.PI * age),
        );
      }
    }
    this.rings = this.rings.filter((r) => now - r.start < 1800 && !reduced);
    for (const ring of this.rings) {
      const age = (now - ring.start) / 1800;
      ripple(c, ring.x, ring.y, 5 + age * 65, opacity * 0.41 * (1 - age));
    }
    c.restore();
  }

  destroy() {
    this.art.remove();
    this.art.width = this.art.height = 0;
  }
}

const acquire = shared((key, signal) => paintLotusRain(key === 'true', signal));
export const create: Factory = (root, v) => {
  const lotus = new LotusRainScene(v);
  root.append(lotus.art);
  lotus.setRain(v.id === 'lotus-rain');
  const water = surface(root, { ...v, dpr: Math.min(v.dpr, 1.5) });
  return {
    ready: lotus.ready,
    ownReveal: true,
    layers: { base: lotus.art, water },
    frame(ms) {
      lotus.frame(water.getContext('2d')!, ms);
    },
    pointer(e) {
      return !!lotus.hit(e.x, e.y);
    },
    destroy() {
      lotus.destroy();
    },
  };
};
