import { drag, fill, line, path, pool, type Ctx, type Point, type Random } from './brush';

// Break a contour along its normal. Keep the corners that determine the turn of the rock.
export function broken(nodes: Point[], r: Random, spread = 1.6) {
  const edge: Point[] = [];
  for (let i = 1; i < nodes.length; i++) {
    const [x, y] = nodes[i - 1],
      [u, v] = nodes[i];
    const length = Math.hypot(u - x, v - y) || 1,
      n = Math.ceil(length / 2.4);
    let d = 0;
    for (let j = 0; j < n; j++) {
      d = j ? d * 0.68 + (r() - 0.5) * spread : 0;
      const t = j / n;
      edge.push([x + (u - x) * t + ((y - v) * d) / length, y + (v - y) * t + ((u - x) * d) / length]);
    }
  }
  edge.push(nodes.at(-1)!);
  return edge;
}

// Side-loaded brush. A wet ledge feeds short split strokes on the face below it.
// The fall vector follows the local bedding, including the near-vertical cliff shoulders.
export function cleave(c: Ctx, r: Random, ink: string, lip: Point[], dx: number, dy: number, tone: number) {
  const rim = broken(lip, r, 2.6);
  const [a, b] = rim[Math.floor(rim.length / 2)];
  const g = c.createLinearGradient(a, b, a + dx, b + dy);
  g.addColorStop(0, ink + 'cf');
  g.addColorStop(0.46, ink + '58');
  g.addColorStop(1, ink + '00');
  const tail: Point[] = [];
  let split = 0.7;
  for (let i = rim.length - 1; i >= 0; i--) {
    const [x, y] = rim[i];
    split = Math.max(0.1, Math.min(1.3, split * 0.76 + 0.18 + (r() - 0.48) * 0.67));
    tail.push([x + dx * split, y + dy * split]);
  }
  path(c, rim.concat(tail));
  fill(c, g, tone * 0.79);
  for (let i = 0; i < rim.length - 1;) {
    const [x, y] = rim[i],
      end = Math.min(rim.length - 1, i + 1 + Math.floor(r() * 6));
    const [u, v] = rim[end];
    const w = Math.hypot(u - x, v - y) + 1,
      len = 0.25 + r() * 0.92;
    const h = dy * len,
      k = dx * len + (r() - 0.5) * (w + Math.abs(dy) * 0.24);
    line(c, rim.slice(i, end + 1), 0.6 + r() * 2, ink, tone * (0.31 + r() * 0.59));
    path(c, [
      ...rim.slice(i, end + 1),
      [u + k * 0.27, v + h * 0.18],
      [u + k * 0.39 - 1, v + h * 0.35],
      [u + k, v + h],
      [x + k * 0.61, y + h * 0.68],
      [x + k * 0.31 + 1, y + h * 0.53],
      [x + k * 0.21 - 1, y + h * 0.16],
    ]);
    fill(c, g, tone * (0.14 + r() * 0.45));
    drag(c, r, x, y, k * 0.61, h * 0.64, w * 1.33, ink, tone * 0.53);
    if (r() < 0.45) pool(c, x, y, w * 1.6, w * 0.93, ink, tone * 0.43);
    i = end;
  }
}

// Ink collects in small groups at a bend, then runs out along the brush.
export function fleck(
  c: Ctx,
  r: Random,
  x: number,
  y: number,
  spread: number,
  size: number,
  ink: string,
  alpha: number,
) {
  // Load the whole broken dab once. Small tapered marks can share one clip
  // and one paint operation, even on the complex skyline of the ridge.
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const d = (r() - 0.5) * spread,
      u = x + d,
      v = y + (r() - 0.5) * spread * 0.52 - d * 0.2;
    const w = size * (0.32 + r() ** 2),
      h = w * (0.47 + r() * 0.66);
    c.moveTo(u - w, v);
    c.lineTo(u - w * 0.18, v - h);
    c.lineTo(u + w, v - h * 0.33);
    c.lineTo(u + w * 0.63, v + h * 0.66);
    c.lineTo(u - w * 0.5, v + h * 0.8);
    c.closePath();
  }
  fill(c, ink, alpha * 0.82);
}
