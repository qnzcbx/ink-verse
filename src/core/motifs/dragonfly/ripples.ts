import type { Contact } from '../../types';
import { randomFor } from '../../brushes/geometry.js';
import { sheet, type Ctx } from '../peach/brush';
import type { Paint } from './ink';

// 水平的长笔在前后两沿积墨，转到两侧时渐细、断开。笔触只在制稿时生成。
export function rippleBrushes(p: Paint) {
  const r = randomFor('pond:touch');
  const brushes = Array.from({ length: 5 }, () => {
    const strokes = [new Path2D(), new Path2D(), new Path2D()];
    const offset = r() * Math.PI;
    for (let a = offset; a < offset + 2 * Math.PI; ) {
      const length = 0.17 + r() * 0.74;
      const wet = 0.57 + r() * 1.32;
      const d = r() * 1.9 - 0.95;
      const path = strokes[Math.floor(r() * 3)];
      for (let j = 0; j <= 48; j++) {
        const t = j <= 24 ? j / 24 : (48 - j) / 24;
        const angle = a + t * length;
        const weight = (j <= 24 ? 1 : -1) * (0.5 + 0.8 * r()) * Math.sin(t * Math.PI) * wet;
        const radius = 100 + d + Math.sin(angle * 5 + offset) * 1.34;
        const x = (radius + weight) * Math.cos(angle);
        const y =
          (radius * 0.18 + weight) * Math.sin(angle) + 0.48 * Math.sin(angle * 9 + offset) + r() * 0.27;
        if (j === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
      path.closePath();
      a += length + 0.025 + r() * 0.19;
    }
    return strokes;
  });
  return (c: Ctx, index: number, alpha: number) => {
    c.fillStyle = p.dark ? p.ink : p.wash;
    for (const [i, path] of brushes[index % brushes.length].entries()) {
      c.globalAlpha = alpha * (0.55 + i * 0.22);
      c.fill(path);
    }
  };
}

type Drop = {
  x: number;
  y: number;
  start: number;
  radius: number;
  duration: number;
  strength: number;
  seed: number;
};

export function lake(c: Ctx) {
  const drops: Drop[] = [];
  const cover = sheet(1, 1);
  let blocked = new Uint8Array(0);
  let dirty: [number, number, number, number] | undefined;
  let top = 0,
    scale = 1,
    lastX = 0,
    lastY = 0,
    lastTime = -Infinity,
    seed = 0;

  // 仅在取景改变时采样水线以下的实物，水面横笔和倒影不参与遮挡。
  function resize(w: number, h: number, horizon: number, paint: (ctx: Ctx) => void) {
    drops.length = 0;
    dirty = undefined;
    lastX = lastY = -Infinity;
    lastTime = -Infinity;
    top = Math.ceil(horizon);
    scale = Math.max(0.58, Math.min(1.35, w / 1024, h / 790));
    const width = (cover.canvas.width = Math.ceil(w));
    const height = (cover.canvas.height = Math.max(1, Math.ceil(h) - top));
    cover.setTransform(1, 0, 0, 1, 0, -top);
    paint(cover);
    const image = cover.getImageData(0, 0, width, height);
    blocked = new Uint8Array(width * height);
    for (let i = 0; i < blocked.length; i++) {
      const k = 4 * i + 3;
      blocked[i] = image.data[k] = image.data[k] >= 19 ? 255 : 0;
    }
    cover.putImageData(image, 0, 0);
  }

  function pointer({ phase, x, y, dx, dy }: Contact, ms: number) {
    if (phase !== 'down' && phase !== 'move') return false;
    const w = cover.canvas.width,
      h = cover.canvas.height;
    if (!(x >= 0 && x < w && y >= top && y < top + h)) return false;
    const ix = Math.floor(x),
      iy = Math.floor(y) - top;
    for (let j = Math.max(0, iy - 2); j <= Math.min(h - 1, iy + 2); j++)
      for (let i = Math.max(0, ix - 2); i <= Math.min(w - 1, ix + 2); i++)
        if (blocked[j * w + i]) return false;
    const skim = phase === 'move';
    if (skim && ((!dx && !dy) || ms - lastTime < 190 || Math.hypot(x - lastX, y - lastY) < 36 * scale))
      return false;
    lastTime = ms;
    lastX = x;
    lastY = y;
    const depth = (y - top) / h;
    const radius = scale * (74 + depth * 92) * (skim ? 0.54 : 1);
    if (drops.length >= 10) drops.shift();
    drops.push({
      x,
      y,
      start: ms,
      radius,
      duration: skim ? 1640 : 2880,
      strength: skim ? 0.32 : 0.64,
      seed: seed++,
    });
    return true;
  }

  function frame(ms: number, still: boolean, brush: ReturnType<typeof rippleBrushes>) {
    if (dirty) c.clearRect(...dirty);
    dirty = undefined;
    if (still) {
      drops.length = 0;
      lastTime = -Infinity;
    }
    if (!drops.length) return;
    let left = cover.canvas.width,
      right = 0,
      low = top,
      high = top + cover.canvas.height;
    for (let j = drops.length - 1; j >= 0; j--) {
      const d = drops[j],
        elapsed = (ms - d.start) / d.duration;
      if (elapsed >= 1 || elapsed < 0) {
        drops.splice(j, 1);
        continue;
      }
      const w = d.radius * 1.06 + 12,
        h = w * 0.32 + 2;
      left = Math.min(left, d.x - w);
      right = Math.max(right, d.x + w);
      high = Math.min(high, d.y - h);
      low = Math.max(low, d.y + h);
    }
    if (!drops.length) return;
    const x = Math.max(0, Math.floor(left)),
      y = Math.max(top, Math.floor(high));
    dirty = [x, y, Math.ceil(right) - x, Math.ceil(low) - y];
    c.save();
    c.beginPath();
    c.rect(...dirty);
    c.clip();
    for (const d of drops) {
      const elapsed = (ms - d.start) / d.duration;
      for (let i = 0; i < 4; i++) {
        const t = (elapsed - i * 0.103) / (1 - i * 0.046);
        if (t < 0) break;
        const size = 0.07 + (d.radius * (1 - (1 - t) ** 1.8) * (1 - 0.056 * i)) / 100;
        const alpha = d.strength * (1 - t) ** 1.56 * (1 - i * 0.12);
        c.save();
        c.translate(d.x, d.y);
        c.scale(size, size * (0.71 + (0.66 * (d.y - top)) / cover.canvas.height));
        brush(c, d.seed + i, alpha);
        c.restore();
      }
    }
    c.globalCompositeOperation = 'destination-out';
    c.drawImage(cover.canvas, 0, top);
    c.restore();
  }
  return {
    resize,
    frame,
    pointer,
    destroy() {
      drops.length = 0;
      blocked = new Uint8Array(0);
      cover.canvas.width = cover.canvas.height = 0;
    },
  };
}
