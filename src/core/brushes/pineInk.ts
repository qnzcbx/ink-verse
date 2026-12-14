import { noise, randomFor, lerp, PI, TAU, smooth, clamp } from './geometry.js';
import { surface } from '../runtime/surface';

export type Context = CanvasRenderingContext2D;
export type Point = [number, number];
export type Node = [number, number, number];
export type Paint = string | CanvasGradient;
type Spray = { x: number; y: number; angle: number; path: Path2D; color: string };

// 笔路的第三个分量是笔腹宽度。树皮的皴线与树干共用同一条中轴。
export function spine(nodes: Node[]) {
  const samples: Node[] = [];
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[Math.max(0, i - 2)],
      b = nodes[i - 1],
      d = nodes[i],
      e = nodes[Math.min(i + 1, nodes.length - 1)];
    const n = Math.ceil(Math.hypot(d[0] - b[0], d[1] - b[1]) / 2);
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const axis = (k: number) =>
        b[k] +
        t *
          0.5 *
          (d[k] -
            a[k] +
            t * (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k] + t * (3 * (b[k] - d[k]) + e[k] - a[k])));
      samples.push([axis(0), axis(1), axis(2)]);
    }
  }
  samples.push(nodes[nodes.length - 1]);
  return samples;
}

export class Ink {
  readonly tips: Spray[] = [];
  private boughs: Node[] = [];
  readonly ink: string;
  readonly paper: string;
  readonly bark: string;
  readonly jade: string;
  readonly moss: string;
  private rand: () => number;
  constructor(
    readonly c: Context,
    readonly dark: boolean,
    seed: string,
  ) {
    this.rand = randomFor(seed);
    this.ink = dark ? '#090f13' : '#261f1c';
    this.paper = dark ? '#dedacf' : '#fffbf4';
    this.bark = dark ? '#817c70' : '#957760';
    this.jade = dark ? '#819991' : '#273f37';
    this.moss = dark ? '#b4b291' : '#716b3f';
    c.lineCap = c.lineJoin = 'round';
  }
  range(lo: number, hi: number) {
    return lerp(lo, hi, this.rand());
  }
  wash(color: Paint, alpha: number) {
    this.c.fillStyle = color;
    this.c.globalAlpha = clamp(alpha);
    this.c.fill();
  }
  dot(x: number, y: number, w: number, h: number, color: Paint, alpha: number, angle = 0) {
    const c = this.c;
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, TAU);
    this.wash(color, alpha);
  }
  soft(x: number, y: number, w: number, h: number, color: string, alpha: number, angle = 0) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(w, h);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(0.55, color + '72');
    g.addColorStop(1, color + '00');
    this.dot(0, 0, 1, 1, g, alpha);
    c.restore();
  }
  line(pts: Point[], width: number, color: Paint, alpha: number) {
    const c = this.c;
    c.beginPath();
    c.moveTo(...pts[0]);
    for (let j = 1; j < pts.length; j++) c.lineTo(...pts[j]);
    c.strokeStyle = color;
    c.globalAlpha = alpha;
    c.lineWidth = width;
    c.stroke();
  }
  // 侧锋由宽收窄，末端不描边。
  flick(x: number, y: number, dx: number, dy: number, bow: number, w: number, color: Paint, a: number) {
    const c = this.c,
      l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l,
      ny = dx / l;
    const px = x + dx * 0.39 + bow * nx,
      py = y + dy * 0.39 + bow * ny;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(px + w * nx, py + w * ny, x + dx, y + dy);
    c.quadraticCurveTo(px - w * nx, py - w * ny, x, y);
    this.wash(color, a);
  }
  branch(nodes: Node[]) {
    const c = this.c,
      axis = spine(nodes),
      n = axis.length - 1,
      seed = this.range(1, 5000) | 0;
    const heavy = nodes[0][2] > 23;
    this.boughs.push(...axis);
    const join = heavy ? 14 : 5;
    for (let i = 0; i < Math.min(n, join); i++)
      axis[i][2] *= 0.46 + 0.54 * Math.sin((i / join) * PI * 0.5);
    for (let i = 0; i < Math.min(n, 10); i++) axis[n - i][2] *= 0.14 + 0.86 * smooth(i / 10);
    const normals = axis.map((_, i) => {
      const [x, y] = axis[Math.max(i - 1, 0)],
        [xx, yy] = axis[Math.min(i + 1, n)];
      const l = Math.hypot(xx - x, yy - y) || 1;
      return [(y - yy) / l, (xx - x) / l];
    });
    function at(i: number, f: number): Point {
      const [x, y, w] = axis[i],
        [u, v] = normals[i];
      const r =
        w * f * (0.89 + 0.24 * noise(i * 0.13, f, seed) + 0.12 * (noise(i * 0.66, f, seed) - 0.5));
      const twist = heavy ? w * 0.09 * Math.sin(i * 0.056 + seed) * Math.max(0, 1 - 4 * f * f) : 0;
      return [x + u * (r + twist), y + v * (r + twist)];
    }
    function strip(lo: number, hi: number, start = 0, end = n) {
      c.beginPath();
      for (let i = start; i <= end; i++) c.lineTo(...at(i, lo));
      for (let i = end; i >= start; i--) c.lineTo(...at(i, hi));
      c.closePath();
    }
    strip(-0.52, 0.52);
    this.wash(this.ink, 0.93);
    strip(-0.47, 0.42);
    this.wash(this.bark, heavy ? 0.94 : 0.55);
    strip(-0.37, 0.11);
    this.wash(this.paper, heavy ? 0.32 : 0.12);
    strip(0.18, 0.46);
    this.wash(this.ink, 0.43);
    if (!heavy && nodes[0][2] < 6) return;
    // 局部飞白、纵裂和树皮鳞片，根部留出扭曲的亮脊。
    for (let j = 0; j < n * (heavy ? 2.5 : 1.1); j++) {
      const k = Math.floor(this.range(0, n)),
        end = Math.min(n, k + Math.floor(this.range(3, heavy ? 42 : 23)));
      const f = this.range(-0.5, 0.5),
        light = this.rand() < (f < 0.06 ? 0.54 : 0.16);
      const delta = this.range(-0.16, 0.16),
        width = this.range(0.008, 0.079);
      const edge = (i: number, side: number) => {
        const t = (i - k) / (end - k);
        return at(
          i,
          f +
            delta * t +
            0.057 * Math.sin(t * 4 + j) +
            side * width * Math.sin(PI * t) +
            (this.rand() - 0.5) * 0.025,
        );
      };
      c.beginPath();
      for (let i = k; i <= end; i++) c.lineTo(...edge(i, 1));
      for (let i = end; i >= k; i--) c.lineTo(...edge(i, -1));
      this.wash(light ? this.paper : this.ink, this.range(0.12, 0.64));
    }
    if (heavy) {
      // 贴着亮脊两侧皴擦，弯折处落短横裂，枯笔断在树皮的凸面。
      for (let i = 4; i < n - 9; i += 4) {
        const f = noise(i * 0.21, 2, seed) * 0.8 - 0.4;
        const q = at(i, f),
          r = at(i + 9, f + 0.035);
        this.flick(
          ...q,
          r[0] - q[0],
          r[1] - q[1],
          0.84,
          f < 0 ? 1.5 : 2.3,
          f < 0 ? this.paper : this.ink,
          0.46,
        );
        if (i % 12 === 4) {
          const v = at(i + 3, f + 0.13);
          this.line([q, at(i + 1, f + 0.08), v, at(i + 6, f + 0.12)], 0.84, this.ink, 0.52);
        }
      }
    }
    for (let j = 0; j < n * 1.6; j++) {
      const i = this.range(0, n) | 0;
      const f = this.rand() < 0.5 ? -0.47 : 0.48;
      const size = this.range(0.3, Math.min(4, axis[i][2] * 0.12) + 0.4);
      this.dot(
        ...at(i, f + this.range(-0.1, 0.1)),
        size,
        size * 0.68,
        this.ink,
        this.range(0.28, 0.83),
        this.range(-1, 1),
      );
      if (j % 4 === 0) this.dot(...at(i, f * 1.08), size * 0.78, size * 0.63, this.moss, 0.72);
    }
  }

  // 一层平展的松枝，分出有节的小枝。每一簇松针从同一芽点向外挑。
  crown(x: number, y: number, w: number, rise: number, tilt: number) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    const leaf = this.dark ? '#b4beb0' : '#535841';
    const fork: Point = [Math.sin(x) * 5, -rise * 0.26];
    // 芽丛的构图锚点未必恰好落在枝干上，短枝从最近的枝轴生出。
    const distance = ([u, v]: Node) => (u - x) ** 2 + (v - y) ** 2;
    const [bx, by] = this.boughs.reduce((a, b) => (distance(a) < distance(b) ? a : b));
    const root: Point = [
      (bx - x) * Math.cos(tilt) + (by - y) * Math.sin(tilt),
      (by - y) * Math.cos(tilt) - (bx - x) * Math.sin(tilt),
    ];
    this.line(
      [root, [(root[0] + fork[0]) * 0.5 + 2, (root[1] + fork[1]) * 0.5], fork],
      3.3,
      this.dark ? this.bark : '#403528',
      0.95,
    );
    this.flick(...root, fork[0] - root[0], fork[1] - root[1], 1, 2, this.ink, 0.77);
    for (const sign of [-1, 1]) {
      let last: Point = fork;
      const n = Math.ceil(w / 14);
      for (let j = 0; j < n; j++) {
        const t = (j + 1) / n;
        const px = w * t * sign,
          py = -rise * (1 - t * t) * 0.61 + this.range(-5, 5);
        const mid: Point = [
          lerp(last[0], px, j ? 0.52 : 0.29),
          lerp(last[1], py, 0.62) + this.range(-4, 4),
        ];
        const width = (1 - t) * 3.7 + 1;
        c.beginPath();
        c.moveTo(...last);
        c.quadraticCurveTo(...mid, px, py);
        c.strokeStyle = this.dark ? '#827e70' : '#47392c';
        c.globalAlpha = 0.9;
        c.lineWidth = width;
        c.stroke();
        this.flick(...last, px - last[0], py - last[1], sign * 0.81, width * 0.51, this.ink, 0.73);
        const tx = px + sign * this.range(-6, 13),
          ty = py - this.range(6, 16);
        this.line(
          [
            [px, py],
            [lerp(px, tx, 0.68), py - 3],
            [tx, ty],
          ],
          this.range(0.7, 2.1),
          this.ink,
          0.95,
        );
        if (j % 3 === 1)
          this.line(
            [last, [px, py + 6], [px + sign * 15, py + 9], [px + sign * 23, py + 15]],
            0.96,
            this.ink,
            0.74,
          );
        last = [px, py];
        const size = this.range(0.66, 1.25) * (1 - 0.24 * t);
        const cx = tx + sign * 7,
          cy = ty - 6;
        this.soft(cx, cy, size * 27, size * 19, this.jade, 0.26);
        for (let b = 0; b < 3; b++) {
          const ax = tx + this.range(-12, 12),
            ay = ty + this.range(-10, 13);
          this.line(
            [
              [tx, ty],
              [ax, ay],
            ],
            1.5,
            this.ink,
            0.76,
          );
          const lean = this.range(-0.47, 0.47) + sign * t * 0.71 + (ax - tx) * 0.047;
          const density = noise(ax * 0.09, ay * 0.17, x);
          const path = new Path2D();
          this.soft(ax + 3, ay - 6, 15 * size, 11 * size, this.jade, 0.18 + density * 0.23, lean);
          for (let i = 0; i < 21; i++) {
            const a = lean + this.range(-1.48, 1.48) * (0.44 + 0.66 * density),
              l = size * this.range(10, 29) * (0.86 + 0.24 * density);
            const shade = i % 5 === 0 ? leaf : i % 3 === 1 ? this.jade : this.ink;
            const bow = this.range(-2.7, 2.7),
              weight = this.range(0.69, 2.3),
              alpha = this.range(0.41, 0.88);
            const dx = Math.sin(a) * l,
              dy = -Math.cos(a) * l;
            if (i > 10 + density * 11) continue;
            if (b === 1 && i < 5) {
              path.moveTo(0, 0);
              path.quadraticCurveTo(dx * 0.43 + bow, dy * 0.43, dx, dy);
              path.quadraticCurveTo(dx * 0.43 + bow + weight, dy * 0.43 + weight * 0.42, 0, 0);
            } else this.flick(ax, ay, dx, dy, bow, weight, shade, alpha * (b === 2 ? 0.68 : 1));
          }
          if (b === 1)
            this.tips.push({
              x: x + ax * Math.cos(tilt) - ay * Math.sin(tilt),
              y: y + ax * Math.sin(tilt) + ay * Math.cos(tilt),
              angle: tilt,
              path,
              color: leaf,
            });
          this.dot(ax, ay, 2, 1.3, this.moss, 0.72);
        }
      }
    }
    c.restore();
  }
  cones(x: number, y: number) {
    for (let j = 0; j < 3; j++) {
      const u = x + 15 * (j - 1) + this.range(-4, 5),
        v = y + this.range(14, 36);
      this.line(
        [
          [x - 10, y - 7],
          [x, y + 3],
          [lerp(x, u, 0.63), y + 10],
          [u, v],
        ],
        1.25,
        this.dark ? this.bark : this.ink,
        0.82,
      );
      for (let i = 0; i < 7; i++)
        for (let k = -1; k <= 1; k++) {
          const r = Math.sin(((i + 1) * PI) / 8) * 2.2;
          const px = u + k * r * 1.9 + (i % 2) * 1.2,
            py = v + i * 2.4 + this.range(-1, 1);
          this.dot(px, py, r, r * 1.22, this.ink, 0.82, k * 0.57);
          this.dot(px, py - 1, r * 0.88, r * 0.53, this.bark, 0.96, k * 0.57);
        }
    }
  }
}

export function cloud(dark: boolean) {
  const sheet = surface(null, { W: 600, H: 112, dpr: 1 });
  const c = sheet.getContext('2d')!;
  const image = c.createImageData(600, 112);
  for (let j = 0; j < 112; j++)
    for (let i = 0; i < 600; i++) {
      const x = i / 600,
        y = j / 112;
      const shift = (noise(x * 7, 0, 45) - 0.5) * 0.31 + (noise(x * 24, y * 5, 14) - 0.5) * 0.14;
      const m = (y - 0.5 - shift) * (3.6 + 2.1 * noise(x * 11, 0, 97));
      const f =
        noise(x * 13, y * 6, 35) * 0.61 +
        noise(x * 52, y * 22, 7) * 0.27 +
        noise(x * 139, y * 60, 23) * 0.12;
      const a = Math.sin(PI * x) ** 0.68 * Math.exp(-m * m) * clamp((f - 0.15) * 1.9);
      image.data.set(dark ? [155, 180, 181, 106 * a] : [255, 253, 247, 255 * a], (j * 600 + i) * 4);
    }
  c.putImageData(image, 0, 0);
  return sheet;
}
