import { cubic, randomFor, seedOf } from '../../brushes/geometry.js';
import { settle, sheet, type Ctx, type Point, type Random } from '../peach/brush';

export function palette(dark: boolean) {
  return dark ? {
    paper: '#171c1d', ink: '#c2b392', wash: '#948977', bark: '#756756', straw: '#b59b75',
    leaf: '#959680', sage: '#83958a', vein: '#d3c6a1', shade: '#303d37', mist: '#a19c90',
    cream: '#c5b18d', gold: '#cc9952', rust: '#824f25', silk: '#f6deb0', pollen: '#edc77d',
  } : {
    paper: '#f8f6f0', ink: '#3e3027', wash: '#826c58', bark: '#ad8d70', straw: '#bd945d',
    leaf: '#706d53', sage: '#88866e', vein: '#383c2e', shade: '#e1cca1', mist: '#786d62',
    cream: '#f2dbac', gold: '#e3ae56', rust: '#995e24', silk: '#fff6db', pollen: '#70421d',
  };
}

export type Paint = ReturnType<typeof palette>;
export type Curve = [Point, Point, Point, Point];
export const trace = (curve: Curve, n = 24) =>
  Array.from({ length: n + 1 }, (_, i) => cubic(...curve, i / n));

// 小幅独立落墨，原点放在花托或叶柄接点。动画只移动画稿，不重新取样。
export function stamp(
  name: string, rect: [number, number, number, number],
  draw: (c: Ctx, r: Random) => void, density = 2,
) {
  const [x, y, w, h] = rect;
  const c = sheet(Math.ceil(w * density), Math.ceil(h * density));
  c.scale(density, density);
  c.translate(-x, -y);
  draw(c, randomFor('fence:' + name));
  settle(c, seedOf(name));
  return (ctx: Ctx, at: Point, angle = 0, scale = 1, opacity = 1) => {
    ctx.save();
    ctx.translate(...at);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.globalAlpha *= opacity;
    ctx.drawImage(c.canvas, x, y, w, h);
    ctx.restore();
  };
}

export type Stamp = ReturnType<typeof stamp>;
