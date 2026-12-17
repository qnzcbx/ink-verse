import { cubic, randomFor, seedOf } from '../../brushes/geometry.js';
import { settle, sheet, type Ctx, type Point, type Random } from '../peach/brush';

export const palette = (dark: boolean) => dark ? {
  dark, paper: '#171c1d', ink: '#d6c6ab', wash: '#9d9180', mist: '#99a39c',
  leaf: '#858974', green: '#b2ad88', straw: '#c79c68', rust: '#ce9063', rose: '#bc7e6c',
  silk: '#a09380', light: '#454a40', eye: '#131716',
} : {
  dark, paper: '#f8f6f0', ink: '#372d24', wash: '#74604c', mist: '#776f61',
  leaf: '#888467', green: '#55523b', straw: '#b27d44', rust: '#a25832', rose: '#ad5343',
  silk: '#917258', light: '#efe3c8', eye: '#281e17',
};

export type Paint = ReturnType<typeof palette>;
export const curve = (a: Point, b: Point, d: Point, e: Point, n = 40) =>
  Array.from({ length: n + 1 }, (_, i) => cubic(a, b, d, e, i / n));

// 各处景物独立取种、渗墨。母稿只保留有笔迹的局部。
export function plate(name: string, bounds: [number, number, number, number],
  draw: (c: Ctx, r: Random) => void, density = 1.6) {
  const [x, y, w, h] = bounds;
  const c = sheet(Math.ceil(w * density), Math.ceil(h * density));
  c.scale(density, density);
  c.translate(-x, -y);
  draw(c, randomFor('pond:' + name));
  settle(c, seedOf(name));
  return (ctx: Ctx, u: number, v: number, scale = 1) =>
    ctx.drawImage(c.canvas, u + x * scale, v + y * scale, w * scale, h * scale);
}
