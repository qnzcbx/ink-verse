export type Ctx = CanvasRenderingContext2D;
export type Point = [number, number];
export type Random = () => number;
export const tau = Math.PI * 2;
export function random(seed: number): Random {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
}
export function palette(dark: boolean) {
  return dark
    ? {
        dark,
        ink: '#131718',
        bark: '#796052',
        edge: '#bda58c',
        wood: '#997c66',
        moss: '#777555',
        leaf: '#a0a486',
        stone: '#747573',
        light: '#c5beb0',
        mist: '#98a4a6',
        water: '#77888d',
        wall: '#958979',
        petal: '#d6929b',
        blush: '#a55368',
        rose: '#85384f',
        tip: '#efb2ae',
        sepal: '#67343d',
        pollen: '#ddb77c',
        white: '#c3bfb5',
      }
    : {
        dark,
        ink: '#302925',
        bark: '#644b40',
        edge: '#cb9e7d',
        wood: '#93725b',
        moss: '#70633f',
        leaf: '#909064',
        stone: '#81746b',
        light: '#dbc8b0',
        mist: '#877f78',
        water: '#98908b',
        wall: '#f0dfc7',
        petal: '#f7a5ab',
        blush: '#eb727f',
        rose: '#bb314b',
        tip: '#fff0df',
        sepal: '#7b3032',
        pollen: '#edbf65',
        white: '#fff9ed',
      };
}
export type Paint = ReturnType<typeof palette>;
export function sheet(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d', { willReadFrequently: true })!;
}
export function path(c: Ctx, points: Point[]) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
}
export function fill(c: Ctx, color: string | CanvasGradient, a = 1) {
  const old = c.globalAlpha;
  c.globalAlpha = old * a;
  c.fillStyle = color;
  c.fill();
  c.globalAlpha = old;
}
export function line(c: Ctx, points: Point[], w: number, color: string, a = 1) {
  const old = c.globalAlpha;
  path(c, points);
  c.globalAlpha = old * a;
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
  c.globalAlpha = old;
}
export function dot(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  a: number,
  turn = 0,
) {
  c.beginPath();
  c.ellipse(x, y, w, h, turn, 0, tau);
  fill(c, color, a);
}
export function pool(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  a: number,
  turn = 0,
) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(1, color + '00');
  c.globalAlpha *= a;
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
// One side-loaded brush, dry bristles dragged along the tangent.
export function drag(
  c: Ctx,
  r: Random,
  x: number,
  y: number,
  dx: number,
  dy: number,
  w: number,
  color: string,
  a: number,
) {
  const len = Math.hypot(dx, dy) || 1,
    nx = -dy / len,
    ny = dx / len;
  c.beginPath();
  for (let i = 0; i < 7 + w * 0.4; i++) {
    const off = (r() - 0.5) * w,
      t = r() * 0.78,
      end = t + 0.04 + r() * 0.41;
    const size = (0.12 + r() ** 2 * 0.32) * Math.min(7, w);
    const u = x + off * nx,
      v = y + off * ny;
    c.moveTo(u + t * dx, v + t * dy);
    c.lineTo(u + dx * (t + 0.05) + size * nx, v + dy * (t + 0.05) + size * ny);
    c.lineTo(u + dx * end, v + dy * end);
    c.lineTo(u + dx * (t + 0.04) - size * nx * 0.32, v + dy * (t + 0.04) - size * ny * 0.32);
    c.closePath();
  }
  fill(c, color, a);
}
// Pigment granulates only where ink was deposited. Empty pixels stay transparent.
export function settle(c: Ctx, seed: number) {
  const { width: w, height: h } = c.canvas;
  const r = random(seed),
    pixels = c.getImageData(0, 0, w, h),
    d = pixels.data;
  const fiber = new Float32Array(65536);
  for (let n = 0; n < fiber.length; n++) fiber[n] = r() - 0.5;
  const cells = new Float32Array(128 * 128);
  for (let n = 0; n < cells.length; n++) cells[n] = r() - 0.5;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4 + 3;
      if (!d[i]) continue;
      const coarse = cells[((y >> 2) & 127) * 128 + ((x >> 2) & 127)];
      const f = fiber[(x + 641 * y) & 65535];
      const j =
        i + 4 * ((f > 0.24 ? 1 : f < -0.24 ? -1 : 0) + (coarse > 0.25 ? w : coarse < -0.25 ? -w : 0));
      d[i] = (d[i] * 0.78 + d[j] * 0.22) * (1 + f * 0.21 + coarse * 0.11);
    }
  c.putImageData(pixels, 0, 0);
}
