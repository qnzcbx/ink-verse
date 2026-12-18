import { randomFor } from '../../brushes/geometry.js';
import { sheet, line, dot, type Ctx, type Point, type Random } from '../peach/brush';
export { plate } from '../dragonfly/ink';
export { dot, drag, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
export { trace } from '../orchid/ink';
// 分批制稿，批次之间可中断。相同主题的多个实例共用成稿。
export async function paintSeries<T, U>(
  signal: AbortSignal,
  items: readonly T[],
  paint: (item: T, i: number) => U,
) {
  const pictures: U[] = [];
  let start = performance.now();
  for (const [i, item] of items.entries()) {
    if (signal.aborted) return;
    pictures.push(paint(item, i));
    if (performance.now() - start > 14) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      start = performance.now();
    }
  }
  return pictures;
}
export function palette(dark: boolean) {
  return dark
    ? {
        dark,
        stem: '#b49876',
        shadow: '#6a5143',
        edge: '#e8cca1',
        leaf: '#a19f78',
        deep: '#51655a',
        light: '#dad3a8',
        rose: '#88373d',
        blush: '#d87775',
        cream: '#f3dab9',
        petal: '#dda697',
        rim: '#ffdfc7',
        gold: '#f9bf70',
        cocoa: '#382b2b',
        wing: '#ac815a',
        clay: '#e5ac74',
        ivory: '#ffedbc',
        slate: '#718385',
        ink: '#231e20',
      }
    : {
        dark,
        stem: '#83674d',
        shadow: '#483122',
        edge: '#d9b78a',
        leaf: '#817f56',
        deep: '#343e33',
        light: '#c2af83',
        rose: '#ad393d',
        blush: '#de7974',
        cream: '#fff4dc',
        petal: '#f6d3bf',
        rim: '#bc544c',
        gold: '#b06c24',
        cocoa: '#604638',
        wing: '#96765a',
        clay: '#cda377',
        ivory: '#fff0cc',
        slate: '#798384',
        ink: '#2f221b',
      };
}
export type Paint = ReturnType<typeof palette>;
export type Stamp = (c: Ctx, x: number, y: number, scale?: number) => void;
// 沿轮廓缓慢走偏，保留急转处的纸毛。
export function grain(points: Point[], r: Random, size: number): Point[] {
  let x = 0,
    y = 0;
  return points.map(([u, v], i) => {
    x = 0.76 * x + (r() - 0.5) * size;
    y = 0.76 * y + (r() - 0.5) * size;
    return i && i < points.length - 1 ? [u + x, v + y] : [u, v];
  });
}
export function broken(c: Ctx, r: Random, points: Point[], color: string, w: number, alpha: number) {
  for (let i = 0; i < points.length - 1; ) {
    const end = i + 2 + Math.floor(r() * 12);
    line(c, points.slice(i, end + 1), w * (0.3 + r()), color, alpha * (0.08 + r() * 0.92));
    i = end + Math.floor(r() * 4);
  }
}
// 色斑积在纸上，透明度仅由花瓣与叶面的底色决定。
export function mottled(
  c: Ctx,
  r: Random,
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  inks: string[],
  size: number,
  a: number,
) {
  for (let i = 0; i < n; i++) {
    const s = size * (0.09 + 0.91 * r() ** 2);
    dot(
      c,
      x + w * r(),
      y + h * r(),
      s,
      s * (0.28 + 0.69 * r()),
      inks[i % inks.length],
      a * r(),
      r() * 3,
    );
  }
}
// 翅面的鳞粉压在不透底的底色上，不对整张画稿做透明化渗墨。
export function opaque(
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  draw: (c: Ctx, r: Random) => void,
): Stamp {
  const c = sheet(w * 3, h * 3);
  c.scale(3, 3);
  c.translate(-x, -y);
  draw(c, randomFor('butterfly:' + name));
  return (dst, u, v) => dst.drawImage(c.canvas, u + x, v + y, w, h);
}
