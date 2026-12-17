import { noise, randomFor } from '../../brushes/geometry.js';
import {
  dot,
  fill,
  line,
  path,
  sheet as domSheet,
  type Ctx,
  type Point,
  type Random,
} from '../peach/brush';
import { stroke } from '../geese/ink';
export { dot, drag, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
export { stroke } from '../geese/ink';

// 暗景以蓝灰宿墨衬偏暖的雪；日景让纸白从薄墨中透出来。
export const palette = (dark: boolean) =>
  dark
    ? {
        dark,
        ink: '#20212a',
        bark: '#36353b',
        dry: '#695f5b',
        light: '#a69b93',
        snow: '#d5c9c4',
        white: '#eee2d9',
        shade: '#766f79',
        brush: '#46434c',
        hill: '#2f3544',
        wall: '#a19691',
        plank: '#776354',
        coat: '#34353f',
        fold: '#575764',
        warm: '#ffbc78',
        lamp: '#ffe0a8',
        sky: '#3d424e',
        mist: '#787781',
        earth: '#c6b9b3',
      }
    : {
        dark,
        ink: '#302f2f',
        bark: '#49453e',
        dry: '#887765',
        light: '#c1ae96',
        snow: '#faf7ee',
        white: '#fffdf6',
        shade: '#95969c',
        brush: '#73716a',
        hill: '#787e82',
        wall: '#ded6c7',
        plank: '#90745c',
        coat: '#464953',
        fold: '#797775',
        warm: '#ea8e3c',
        lamp: '#ffce79',
        sky: '#e1e2dd',
        mist: '#eeeae3',
        earth: '#f9f6ee',
      };
export type Paint = ReturnType<typeof palette>;
export type Box = [number, number, number, number];

// 笔刷只调用两种 2D 上下文共有的绘制方法。离屏母稿完成后再转交主线程。
export function sheet(w: number, h: number): Ctx {
  if (typeof document !== 'undefined') return domSheet(w, h);
  const c = new OffscreenCanvas(w, h);
  return c.getContext('2d', { willReadFrequently: true }) as unknown as Ctx;
}

export function finish(c: Ctx): HTMLCanvasElement | ImageBitmap {
  if (typeof document !== 'undefined') return c.canvas;
  return (c.canvas as unknown as OffscreenCanvas).transferToImageBitmap();
}

// 母稿用原画幅中的坐标。分片绘制，让不同画幅各自取景。
export function plate(
  name: string,
  [x, y, w, h]: Box,
  scale: number,
  paint: (c: Ctx, r: Random) => void,
) {
  const c = sheet(Math.ceil(w * scale), Math.ceil(h * scale));
  c.scale(scale, scale);
  c.translate(-x, -y);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  paint(c, randomFor('hearth:' + name));
  return { image: finish(c), box: [x, y, w, h] as Box };
}

export function broken(points: Point[], r: Random, amount: number, step = 3): Point[] {
  const out: Point[] = [points[0]];
  for (let j = 1; j < points.length; j++) {
    const [x, y] = points[j - 1],
      [u, v] = points[j];
    const n = Math.ceil(Math.hypot(u - x, v - y) / step);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      out.push([x + (u - x) * t + (r() - 0.5) * amount, y + (v - y) * t + (r() - 0.5) * amount]);
    }
    out.push([u, v]);
  }
  return out;
}

export function wash(c: Ctx, r: Random, pts: Point[], color: string, alpha = 1, edge = 1.9) {
  const q = broken([...pts, pts[0]], r, edge);
  path(c, q);
  fill(c, color, alpha);
  if (edge > 1) stroke(c, r, q, () => edge * 1.7, color, alpha * 0.42, 0.47);
}

export function mark(c: Ctx, r: Random, pts: Point[], width: number, color: string, alpha = 1) {
  const q = broken(pts, r, Math.min(2, width * 0.42), 2.4);
  line(c, q, width * 0.61, color, alpha * 0.7);
  stroke(c, r, q, (t) => width * (0.83 + 0.24 * Math.sin(9 * t)), color, alpha, 0.39);
}

// 朝上的断续雪檐，迎风面稍厚，末端打散成雪屑。
export function cap(c: Ctx, r: Random, p: Paint, points: Point[], depth: number, alpha = 0.9) {
  const q = broken(points, r, Math.min(3, depth * 0.42), 2);
  const seed = r() * 4321;
  const top: Point[] = q.map(([x, y], i) => {
    const d = depth * (0.16 + 0.97 * noise(i / 9, 0, seed)) * (0.7 + 0.53 * r());
    return [x, y - d];
  });
  path(c, [...top, ...q.slice().reverse()]);
  fill(c, p.snow, alpha);
  stroke(c, r, top, (t) => 0.7 + depth * 0.43 * noise(t * 15, 1, seed), p.white, alpha * 0.73, 0.43);
  for (let i = 0; i < q.length; i++)
    if (r() < 0.3) {
      const [x, y] = q[i];
      dot(
        c,
        x,
        y + depth * 0.2 * r(),
        r() * depth * 0.63,
        r() * depth * 0.46,
        p.snow,
        alpha * (0.48 + 0.51 * r()),
        -0.35,
      );
    }
}
