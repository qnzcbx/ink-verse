import type { Factory } from '../types';
import { surface } from '../runtime/surface';
import { clamp, lerp, smooth } from '../math';
import { paintMountain } from './mountainBrush.js';
import { inkHitMap } from '../brushes/inkHit';

export interface MountainFrame {
  x: number;
  y: number;
  width: number;
  height: number;
  scaleX: number;
  scaleY: number;
  visibleWidth: number;
}

const DESKTOP_ASPECT = 4 / 3;
const PORTRAIT_ASPECT = 0.45;
const MIN_VISIBLE_ART_WIDTH = 580;

export function mountainFrame(W: number, H: number, artW: number, artH: number): MountainFrame {
  const aspect = W / Math.max(1, H);
  let scaleY: number;
  let scaleX: number;

  if (aspect >= DESKTOP_ASPECT) {
    // 桌面横屏保留原有构图与比例；极矮横屏适度收敛横向舒展，避免山体被压扁。
    scaleY = Math.min(H / artH, W / 1170);
    const shortLandscape = smooth(clamp((600 - H) / 180, 0, 1));
    const maxStretch = lerp(1.23, 1.08, shortLandscape);
    scaleX = Math.min(W / 1672, scaleY * maxStretch);
  } else {
    // 平板竖屏与手机端：分离显示比例、可见范围与左下锚点。
    // 随容器纵横比平滑过渡，优先保持山峰高耸感，让右侧远山自然超出画布裁切。
    const t = smooth(clamp((DESKTOP_ASPECT - aspect) / (DESKTOP_ASPECT - PORTRAIT_ASPECT), 0, 1));
    const heightRatio = lerp(1, 0.65, t);
    const desktopEdgeRatio = (DESKTOP_ASPECT * artH) / 1672;
    const aspectRatio = lerp(desktopEdgeRatio, 0.94, t);
    scaleY = (H * heightRatio) / artH;
    scaleX = scaleY * aspectRatio;
    if (W / scaleX < MIN_VISIBLE_ART_WIDTH) {
      scaleX = W / MIN_VISIBLE_ART_WIDTH;
      scaleY = scaleX / aspectRatio;
    }
  }

  const width = artW * scaleX;
  const height = artH * scaleY;
  const x = 0;
  const y = H - height;
  return { x, y, width, height, scaleX, scaleY, visibleWidth: Math.min(artW, W / scaleX) };
}

function mountainArt() {
  const image = paintMountain();
  return { image, hit: inkHitMap(image, image.width, image.height) };
}

let master: ReturnType<typeof mountainArt> | undefined;
type Mist = { el: HTMLDivElement; x: number; y: number; born: number; drift: number };

class MountainScene {
  private readonly art = master ??= mountainArt();
  private readonly mist: Mist[] = [];
  private readonly placement: MountainFrame;

  constructor(private env: import("../types").View, motifCtx: CanvasRenderingContext2D, private root: HTMLElement) {
    const { W, H } = env;
    const { image } = this.art;
    this.placement = mountainFrame(W, H, image.width, image.height);
    const { x, y, width, height } = this.placement;
    motifCtx.drawImage(image, x, y, width, height);
  }

  hit(x: number, y: number, dx: number, now: number) {
    if (x < 0 || y < 0 || x > this.env.W || y > this.env.H) return false;
    const { x: ox, y: oy, scaleX, scaleY } = this.placement;
    const s = Math.min(scaleX, scaleY);
    const artX = (x - ox) / scaleX;
    const artY = (y - oy) / scaleY;
    const radiusArt = 10 / s;
    if (
      artX + radiusArt < 0 ||
      artX - radiusArt > this.art.image.width ||
      artY + radiusArt < 0 ||
      artY - radiusArt > this.art.image.height
    ) {
      return false;
    }
    if (!this.art.hit(artX, artY, radiusArt)) return false;
    const radius = clamp(150 * s, 62, 148);
    const last = this.mist.at(-1);
    if (last && now - last.born < 120) return true;
    if (this.mist.some(m => now - m.born < 800 && Math.hypot(x - m.x, (y - m.y) * 2) < radius * .7)) return true;

    // 仅在触点上方叠一层薄雾，模糊局部山纹。原稿和 WebGL 纹理保持不变。
    const el = document.createElement('div');
    el.className = 'ink-mountain-mist';
    const mask = 'radial-gradient(ellipse 50% 39% at 50% 50%, #000 5%, #0009 45%, transparent 100%),' +
      'radial-gradient(ellipse 30% 25% at 32% 37%, #0009, transparent 100%)';
    Object.assign(el.style, {
      position: 'absolute', pointerEvents: 'none', opacity: '0',
      left: x - radius + 'px', top: y - radius * .5 + 'px',
      width: radius * 2 + 'px', height: radius + 'px',
      maskImage: mask, webkitMaskImage: mask,
      backdropFilter: 'blur(3px)', webkitBackdropFilter: 'blur(3px)',
    });
    this.root.append(el);
    this.mist.push({ el, x, y, born: now, drift: dx ? clamp(dx * 1.5, -24, 24) : 12 });
    return true;
  }

  frame(now: number) {
    // 连续划过时，第三缕新雾出现后让旧雾提前淡出，避免突然截断或无限叠加。
    for (let i = this.mist.length - 1; i >= 0; i--) {
      const { el, born, drift } = this.mist[i];
      const t = (now - born) / 2200;
      const newer = this.mist[i + 3];
      const fade = newer ? (now - newer.born) / 340 : 0;
      if (t >= 1 || fade >= 1) {
        el.remove();
        this.mist.splice(i, 1);
        continue;
      }
      const opacity = smooth(Math.min(1, t * 6)) * (1 - smooth(t)) * (1 - smooth(fade));
      el.style.opacity = String(.78 * opacity);
      el.style.background = this.env.dark ? 'rgba(132,151,147,.36)' : 'rgba(251,249,242,.56)';
      el.style.transform = 
        `translate(${drift * t}px, ${-16 * t}px) scale(${.88 + .5 * t}, ${.96 + .24 * t})`;
    }
  }

  destroy() {
    for (const { el } of this.mist) el.remove();
    this.mist.length = 0;
  }
}

export const create: Factory = (root, view) => {
  const mask = surface(null, view)
  const mountain = new MountainScene(view, mask.getContext('2d')!, root)
  const base = surface(root, view)
  const c = base.getContext('2d')!
  c.drawImage(mask,0,0,view.W,view.H)
  c.globalCompositeOperation='source-in'
  c.fillStyle=view.dark?'rgba(171,189,182,.73)':'rgba(26,34,32,.68)'
  c.fillRect(0,0,view.W,view.H)
  return {
    layers:{base,mask},
    frame(ms,still){ if(still) mountain.destroy(); else mountain.frame(ms) },
    pointer(e,ms){return mountain.hit(e.x,e.y,e.dx,ms)},
    destroy(){mountain.destroy()}
  }
}
