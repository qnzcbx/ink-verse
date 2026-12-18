import { plate } from '../dragonfly/ink';
import { cubic, randomFor, seedOf } from '../../brushes/geometry.js';
import { settle, sheet, type Ctx, type Random, type Point } from '../peach/brush';

export { plate };

// 长笔分段让出主线程。各段继续使用同一画布和随机序列，保留皴擦、裁剪和叠墨顺序。
export async function landscape(
  signal: AbortSignal,
  name: string,
  [x, y, w, h]: [number, number, number, number],
  draw: (c: Ctx, r: Random) => Generator<void>,
  density: number,
) {
  const c = sheet(Math.ceil(w * density), Math.ceil(h * density));
  c.scale(density, density);
  c.translate(-x, -y);
  let start = performance.now();
  for (const _ of draw(c, randomFor('pond:' + name))) {
    if (performance.now() - start < 16) continue;
    await yieldBrush();
    if (signal.aborted) return;
    start = performance.now();
  }
  await yieldBrush();
  if (signal.aborted) return;
  settle(c, seedOf(name));
  return (ctx: Ctx, u: number, v: number, scale = 1) =>
    ctx.drawImage(c.canvas, u + x * scale, v + y * scale, w * scale, h * scale);
}

export const yieldBrush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
export function palette(dark: boolean) {
  return dark
    ? {
        dark,
        ink: '#c0c5b4',
        brush: '#bdb9ad',
        stone: '#848887',
        chalk: '#373f41',
        moss: '#d3c9ad',
        leaf: '#a2ae99',
        deep: '#d9deca',
        dry: '#b89160',
        twig: '#b5aa85',
        veil: '#91a39d',
        petal: '#dcd9bf',
        fold: '#858e7e',
        rim: '#ede6c9',
        lip: '#f9e6ba',
        pollen: '#cd904a',
        eye: '#66452e',
      }
    : {
        dark,
        ink: '#2e2926',
        brush: '#574f4b',
        stone: '#91847c',
        chalk: '#ebdfd1',
        moss: '#3d3b2c',
        leaf: '#545749',
        deep: '#202d29',
        dry: '#a17a4d',
        twig: '#716747',
        veil: '#78776c',
        petal: '#ece9d8',
        fold: '#868975',
        rim: '#464739',
        lip: '#fff6e1',
        pollen: '#ac6e2e',
        eye: '#643c22',
      };
}
export type Paint = ReturnType<typeof palette>;

// 相邻两段共用节点。按控制多边形长度取样，短促的转笔也有足够的采样点。
export function trace(knots: Point[], step = 4) {
  const points = [knots[0]];
  for (let i = 0; i + 3 < knots.length; i += 3) {
    const [a, b, c, d] = knots.slice(i, i + 4);
    const length = (u: Point, v: Point) => Math.hypot(v[0] - u[0], v[1] - u[1]);
    const n = Math.ceil((length(a, b) + length(b, c) + length(c, d)) / step);
    for (let j = 1; j <= n; j++) points.push(cubic(a, b, c, d, j / n));
  }
  return points;
}
