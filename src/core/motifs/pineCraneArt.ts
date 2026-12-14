import { noise, randomFor, lerp, PI, TAU, smooth, clamp } from '../brushes/geometry.js';
import { surface } from '../runtime/surface';
import { feet, hocks, standingPose, flightPose } from './craneMotion';

type Context = CanvasRenderingContext2D;
type Point = [number, number];
type Node = [number, number, number];
type Paint = string | CanvasGradient;
type Spray = { x: number; y: number; angle: number; path: Path2D; color: string };

// 笔路的第三个分量是笔腹宽度。树皮的皴线与树干共用同一条中轴。
function spine(nodes: Node[]) {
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

class Ink {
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

// 先画背枝，再以近枝遮住接笔处。树根和鹤足在同一条石台基线上。
function pine(p: Ink, y: number) {
  p.branch([
    [210, 301, 26],
    [153, 291, 18],
    [126, 269, 16],
    [136, 247, 9],
    [103, 218, 10],
    [85, 175, 6],
    [39, 164, 2],
  ]);
  p.branch([
    [135, 249, 11],
    [99, 237, 7],
    [71, 256, 6],
    [42, 252, 3],
    [-15, 271, 0.5],
  ]);
  p.crown(46, 176, 84, 44, -0.15);
  p.crown(147, 219, 61, 24, 0.04);
  p.crown(22, 261, 78, 36, -0.34);
  p.branch([
    [399, 194, 36],
    [470, 145, 27],
    [488, 99, 22],
    [452, 73, 16],
    [420, 70, 12],
    [390, 47, 6],
    [342, 37, 2],
  ]);
  p.branch([
    [461, 82, 13],
    [440, 53, 8],
    [452, 28, 2],
  ]);
  p.branch([
    [486, 100, 18],
    [521, 70, 11],
    [601, 67, 9],
    [658, 55, 6],
    [744, 73, 1],
  ]);
  p.crown(409, 56, 100, 43, -0.15);
  p.crown(562, 48, 87, 40, 0.05);
  p.crown(690, 65, 91, 42, 0.16);
  p.branch([
    [255, 246, 32],
    [287, 194, 18],
    [338, 157, 13],
    [373, 119, 8],
    [456, 110, 1],
  ]);
  p.crown(392, 117, 55, 20, -0.1);
  p.branch([
    [315, 206, 52],
    [402, 182, 53],
    [447, 163, 44],
    [510, 122, 38],
    [567, 130, 33],
    [606, 169, 27],
    [636, 177, 21],
    [692, 140, 17],
    [778, 164, 11],
    [848, 147, 10],
    [912, 178, 7],
    [978, 166, 5],
    [1050, 146, 2],
  ]);
  p.branch([
    [511, 132, 23],
    [560, 96, 14],
    [590, 95, 9],
    [636, 117, 1],
  ]);
  p.crown(570, 107, 78, 32, 0.19);
  p.branch([
    [771, 166, 11],
    [826, 137, 8],
    [856, 138, 7],
    [881, 113, 6],
    [922, 118, 3],
    [951, 114, 1],
  ]);
  p.branch([
    [882, 114, 7],
    [899, 88, 4],
    [928, 69, 2],
  ]);
  p.crown(844, 139, 88, 41, -0.18);
  p.crown(908, 98, 60, 33, 0.24);
  p.branch([
    [894, 166, 9],
    [929, 200, 7],
    [980, 218, 5],
    [1019, 214, 3],
    [1091, 240, 1],
  ]);
  p.crown(977, 205, 72, 31, -0.12);
  p.crown(1066, 238, 46, 14, 0.24);
  p.branch([
    [970, 169, 9],
    [1049, 146, 9],
    [1103, 167, 7],
    [1151, 161, 5],
    [1213, 207, 0.8],
  ]);
  p.crown(1064, 162, 64, 46, 0.18);
  p.crown(1161, 194, 74, 31, 0.43);
  p.branch([
    [642, 175, 7],
    [672, 166, 5],
    [720, 184, 4],
    [751, 173, 3],
    [803, 183, 2],
    [827, 194, 0.4],
  ]);
  p.cones(755, 175);
  p.cones(987, 215);
  p.branch([
    [363, 196, 19],
    [393, 220, 13],
    [416, 250, 11],
    [466, 254, 6],
    [501, 241, 5],
    [558, 250, 1],
  ]);
  p.crown(499, 246, 64, 32, 0.13);
  p.crown(561, 260, 46, 21, 0.36);
  p.cones(476, 252);
  p.branch([
    [65, y + 25, 152],
    [86, y - 92, 115],
    [42, y - 175, 97],
    [52, y - 236, 94],
    [81, 369, 88],
    [139, 345, 78],
    [183, 302, 83],
    [232, 271, 66],
    [293, 204, 58],
    [336, 188, 52],
    [408, 177, 42],
    [452, 159, 21],
    [486, 136, 1],
  ]);
  p.soft(96, y + 14, 96, 18, p.ink, 0.45, 0.08);
  p.soft(170, y + 40, 66, 13, p.ink, 0.48, -0.71);
  p.soft(180, y - 7, 55, 12, p.ink, 0.48, 0.42);
  p.branch([
    [76, y - 88, 61],
    [63, y - 27, 51],
    [12, y + 7, 32],
    [-22, y + 61, 5],
  ]);
  p.branch([
    [82, y - 102, 66],
    [116, y - 48, 52],
    [172, y - 25, 35],
    [203, y + 1, 22],
    [241, y + 4, 6],
  ]);
  p.branch([
    [99, y - 50, 48],
    [94, y - 9, 36],
    [151, y + 8, 30],
    [179, y + 32, 18],
    [151, y + 62, 9],
    [109, y + 89, 1],
  ]);
  p.branch([
    [83, y - 14, 41],
    [71, y + 21, 24],
    [33, y + 52, 15],
    [29, y + 88, 1],
  ]);
  p.crown(283, 175, 71, 30, -0.16);
}

function crag(p: Ink, edge: Point[], depth: number, slant: number) {
  const c = p.c;
  const rim: Point[] = [];
  for (let j = 1; j < edge.length; j++) {
    const [x, y] = edge[j - 1],
      [u, v] = edge[j];
    const steps = Math.ceil(Math.hypot(x - u, y - v) / 2);
    for (let i = 0; i < steps; i++) {
      const t = i / steps,
        a = lerp(x, u, t),
        b = lerp(y, v, t);
      rim.push([a, b + 11 * (noise(a * 0.077, b * 0.04, 92) - 0.5) + p.range(-2.2, 2.2)]);
    }
  }
  const top = Math.min(...rim.map((q) => q[1]));
  const g = c.createLinearGradient(0, top, 0, top + depth);
  const stone = p.dark ? '#778581' : '#a49784';
  g.addColorStop(0, stone);
  g.addColorStop(0.47, stone + 'ad');
  g.addColorStop(1, stone + '00');
  c.beginPath();
  for (const q of rim) c.lineTo(...q);
  c.lineTo(rim.at(-1)![0] + slant, top + depth);
  c.lineTo(rim[0][0] + slant, top + depth);
  c.closePath();
  p.wash(g, 0.94);
  // 顶面压平，石肩以下分成正面与背阴侧面，皴笔在裂隙处换向。
  const ledge = depth === 259;
  const split = depth === 215 ? 437 : ledge ? 357 : 299;
  for (const [x, y] of rim) {
    const side = smooth((x - split + noise(y * 0.04, x * 0.02, 24) * 25) / 43);
    const l = p.range(0.13, 0.72) * Math.max(1, depth + top - y);
    const f = noise(x * 0.025, y * 0.01, 33) + 0.28 * noise(x * 0.09, y * 0.15, 27) + 0.21 * side;
    const color = f > 0.68 ? p.ink : p.paper;
    const dx = lerp(slant / depth, depth === 215 ? 0.2 : -0.27, side) * l + p.range(-30, 23);
    p.flick(x, y, dx, l, p.range(-29, 23), p.range(6, 21), color, p.range(0.043, 0.124));
    for (let j = 0; j < 3; j++) {
      const a = p.range(0, 0.43),
        z = p.range(0.04, 0.56);
      p.flick(
        x + dx * a,
        y + l * a,
        dx * z,
        l * z,
        p.range(-10, 7),
        p.range(0.35, 3),
        j === 1 ? p.ink : color,
        p.range(0.09, 0.36),
      );
      for (let m = 0; m < 6; m++) {
        const t = p.range(0, 0.88);
        p.dot(
          x + dx * t + p.range(-10, 9),
          y + l * t,
          p.range(0.45, 3),
          p.range(0.4, 1.7),
          m % 4 ? color : p.ink,
          p.range(0.08, 0.38),
          Math.atan2(l, dx),
        );
      }
    }
    p.dot(
      x,
      y,
      p.range(1, 6),
      p.range(0.73, 3.4),
      p.ink,
      p.range(0.22, 0.68) * (ledge ? 0.55 : 1),
      -0.3,
    );
    if (f > 0.49 && (!ledge || x < 215 || x > 302)) {
      const r = p.range(0.6, 3.3);
      p.dot(x, y - 2, r * 1.6, r, p.moss, 0.79, -0.4);
      p.dot(x + 1, y - 4, r, r * 0.5, p.paper, 0.54);
    }
  }
  const random = randomFor('rock-face' + depth);
  for (let i = 0; i < rim.length; i += 3 + Math.floor(random() * 11)) {
    const [x, y] = rim[i];
    const shade = x > split;
    const tilt = (shade ? (depth === 215 ? 0.22 : -0.31) : slant / depth) + random() * 0.27 - 0.13;
    const length = (0.07 + random() * 0.41) * (top + depth - y);
    if (length < 12) continue;
    const joint: Point = [x + tilt * length * 0.27 + random() * 10, y + length * 0.31];
    const end: Point = [x + tilt * length - 12 * random(), y + length];
    const width = 3 + random() * 11;
    p.flick(x, y, end[0] - x, length, random() * 8, width, shade ? p.ink : p.paper, shade ? 0.2 : 0.21);
    if (random() > 0.53) {
      p.line([[x, y], joint, [joint[0] - 7, joint[1] + 4], end], 0.6 + random(), p.ink, 0.27);
      p.flick(...joint, end[0] - joint[0], end[1] - joint[1], 4, 3.5, p.ink, 0.36);
    }
  }
  return rim;
}

function cliff(p: Ink) {
  const upper = crag(
    p,
    [
      [-120, -44],
      [30, -62],
      [168, -38],
      [238, -9],
      [359, -17],
      [412, 5],
      [420, 74],
    ],
    259,
    -161,
  );
  p.c.save();
  p.c.beginPath();
  for (const point of upper) p.c.lineTo(...point);
  p.c.lineTo(390, 60);
  p.c.lineTo(0, 60);
  p.c.clip();
  p.soft(267, 1, 174, 27, p.paper, p.dark ? 0.46 : 0.78, -0.086);
  p.soft(271, 4, 119, 9, p.bark, 0.31, -0.045);
  p.flick(182, 10, 150, -14, -2, 13, p.paper, 0.5);
  p.c.restore();
  crag(
    p,
    [
      [-98, 80],
      [50, 50],
      [103, 37],
      [232, 14],
      [302, 13],
      [361, -6],
      [385, 6],
      [338, 41],
    ],
    222,
    -157,
  );
  const lower = crag(
    p,
    [
      [194, 162],
      [291, 115],
      [353, 112],
      [439, 85],
      [499, 113],
      [542, 153],
      [619, 173],
      [711, 232],
    ],
    215,
    127,
  );
  const seat = (x: number) => {
    const points = x > 402 ? lower : upper;
    return points.reduce((a, b) => (Math.abs(a[0] - x) < Math.abs(b[0] - x) ? a : b))[1] + 2;
  };
  for (const x of [323, 500, 593, 35]) {
    const y = seat(x);
    for (let j = 0; j < 21; j++) {
      const dx = p.range(-44, 57),
        dy = p.range(-41, 3);
      p.flick(
        x + p.range(-10, 10),
        y,
        dx,
        dy,
        Math.sign(-dx) * p.range(5, 27),
        p.range(1.2, 4.6),
        j % 3 ? p.moss : p.ink,
        0.79,
      );
    }
  }
  for (const [x, y] of [
    [410, seat(410)],
    [547, seat(547)],
    [109, -115],
  ]) {
    for (let j = 0; j < 6; j++) {
      const dx = p.range(-21, 66),
        dy = p.range(-56, -14);
      p.line(
        [
          [x, y],
          [x + dx * 0.39, y + dy * 0.75],
          [x + dx, y + dy],
        ],
        1.32,
        p.ink,
        0.78,
      );
      for (let k = 0; k < 12; k++)
        p.flick(
          x + dx + p.range(-9, 9),
          y + dy + p.range(-10, 4),
          p.range(-15, 17),
          p.range(-7, 8),
          -5,
          4,
          p.jade,
          0.74,
        );
    }
  }
}

// 鹤足以石台为零点。两只足掌的方向、受力点与岩面相接，跗跖不参与呼吸。
function legs(p: Ink) {
  const bone = p.dark ? '#a59880' : '#504439';
  feet.forEach(([x, y], i) => {
    const [a, b] = hocks[i];
    const thigh: Point = [261 + 15 * i, -119];
    p.soft(x + 5, y + 1, 27, 5, p.ink, 0.54, -0.04);
    p.line([thigh, [a, b], [x, y]], 3.65, bone, 0.98);
    p.line(
      [
        [thigh[0] + 0.8, -119],
        [a + 0.78, b],
        [x + 0.85, y - 1],
      ],
      0.85,
      p.paper,
      0.57,
    );
    p.dot(a, b, 3.06, 4.5, bone, 1, 0.09);
    p.flick(a - 2, b + 1, 4, -2, -1, 1, p.paper, 0.61);
    for (let j = 0; j < 15; j++) {
      const u = p.range(0.11, 0.93),
        tx = lerp(a, x, u),
        ty = lerp(b, y, u);
      p.flick(tx - 1.72, ty, 2.6, -0.28, 0.35, p.range(0.38, 0.96), p.ink, 0.45);
    }
    for (const [u, v] of [
      [-14, 4],
      [17, -4],
      [26, 2],
      [16, 8],
    ]) {
      const tx = x + u,
        ty = y + v * (i ? 1 : 0.72);
      p.line(
        [
          [x, y - 3],
          [x + u * 0.31, y + v * 0.31 - 0.56],
          [tx - 2, ty],
          [tx, ty + 1],
        ],
        1.42,
        bone,
        0.97,
      );
      p.flick(x, y - 2, u, v + 2, -Math.sign(u) * 2.1, 2.1, bone, 0.95);
      p.dot(x + u * 0.35, y + v * 0.35, 1.5, 0.95, bone, 0.81);
    }
  });
}

// 白羽不勾整圈，以羽片下面的一笔淡墨分层。飞羽的分锋顺羽轴收束。
function standingCrane(p: Ink, wing: Ink, flights: Ink) {
  const c = p.c;
  const grey = p.dark ? '#777f7f' : '#ae9a84';
  const silver = p.dark ? '#bfc7c4' : '#f6ede1';
  function feather(p: Ink, x: number, y: number, dx: number, dy: number, w: number, black = false) {
    const c = p.c;
    const l = Math.hypot(dx, dy);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(dy, dx));
    const bend = p.range(0.065, 0.19) * l;
    const g = c.createLinearGradient(l * 0.24, -w * 0.7, l * 0.74, w * 0.58);
    if (black) {
      g.addColorStop(0, p.dark ? '#555e60' : '#514e48');
      g.addColorStop(0.55, p.dark ? '#20272b' : '#222222');
      g.addColorStop(1, p.dark ? '#475054' : '#373635');
    } else {
      g.addColorStop(0, p.paper + '00');
      g.addColorStop(0.57, p.paper);
      g.addColorStop(1, silver);
    }
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(l * 0.29, bend - w * 0.53, l * 0.76, bend - w * 0.88, l, 0);
    c.bezierCurveTo(l * (black ? 0.72 : 1.02), bend + w * 0.25, l * 0.38, bend + w * 0.41, 0, 0);
    p.wash(g, black ? 0.99 : p.range(0.66, 0.93));
    if (black) {
      p.flick(l * 0.16, bend * 0.51, l * 0.81, -bend * 0.49, bend * 0.71, 0.86, p.paper, 0.24);
      for (let i = 0; i < 23; i++) {
        const t = p.range(0.39, 0.87);
        p.flick(
          l * t,
          bend * 3 * t * (1 - t) + p.range(-0.3, 0.24) * w,
          l * (1 - t) * p.range(0.68, 1.18),
          -bend * 2 * t * (1 - t) + p.range(-0.25, 0.18) * w,
          p.range(-0.5, 1.7),
          p.range(0.4, 1.8),
          i % 6 ? p.ink : p.paper,
          i % 6 ? 0.46 : 0.19,
        );
      }
    } else {
      p.flick(
        l * 0.62,
        bend * 0.67 - w * 0.41,
        l * 0.38,
        -bend * 0.67 + w * 0.41,
        -w * 0.24,
        p.range(0.55, 1.63),
        grey,
        p.range(0.18, 0.61),
      );
      for (let j = 0; j < 4; j++)
        p.flick(
          l * 0.69,
          bend * 0.62,
          l * p.range(0.13, 0.35),
          p.range(-0.2, 0.23) * w - bend * 0.57,
          1,
          0.68,
          grey,
          0.17,
        );
    }
    c.restore();
  }
  const white = c.createLinearGradient(254, -204, 287, -123);
  white.addColorStop(0, p.paper);
  white.addColorStop(0.58, silver);
  white.addColorStop(1, grey);
  // 短尾和折入翼后的白色初级飞羽
  for (let i = 0; i < 6; i++) feather(p, 247, -157, -85 + i * 4, 26 + i * 5, 16);
  for (const x of [262, 277]) {
    p.flick(x + 7, -152, -9, 59, 6, 21, grey, 0.97);
    p.flick(x + 7, -137, -9, 40, 3, 16, silver, 0.98);
    for (let i = 0; i < 30; i++)
      p.flick(
        x + p.range(-1, 12),
        -134,
        p.range(-11, -4),
        p.range(27, 39),
        2,
        2.1,
        i % 5 ? silver : grey,
        0.67,
      );
  }
  c.beginPath();
  c.moveTo(334, -207);
  c.bezierCurveTo(348, -167, 311, -129, 278, -120);
  c.bezierCurveTo(252, -113, 213, -132, 200, -158);
  c.bezierCurveTo(219, -183, 264, -204, 300, -199);
  c.quadraticCurveTo(317, -197, 323, -212);
  p.wash(white, 1);
  p.flick(204, -160, 104, -39, -21, 1.2, grey, 0.57);
  p.flick(334, -201, -43, 76, -23, 1.45, grey, 0.55);
  for (let j = 0; j < 86; j++) {
    const x = p.range(275, 333),
      y = -188 + (330 - x) * 0.65;
    p.flick(
      x,
      y,
      p.range(-23, -5),
      p.range(16, 32),
      -4,
      p.range(0.8, 4),
      j % 6 ? p.paper : grey,
      p.range(0.14, 0.62),
    );
  }
  // 次级及延长的三级飞羽下垂，最长的几支落在跗关节后方。
  for (const [x, y, u, v, w] of [
    [265, -154, 222, -89, 21],
    [252, -159, 205, -77, 20],
    [243, -164, 189, -82, 18],
    [237, -164, 179, -69, 21],
    [232, -169, 167, -89, 19],
    [225, -169, 173, -82, 18],
    [219, -168, 156, -88, 20],
    [227, -168, 154, -100, 19],
    [224, -169, 160, -117, 17],
    [224, -172, 164, -132, 13],
    [245, -168, 204, -97, 18],
    [261, -163, 235, -104, 14],
  ])
    feather(flights, x, y, u - x, v - y, w, true);
  // 外缘大覆羽、较短的中覆羽、肩羽三组，基部以湿笔融为一体。
  const top = wing.c;
  top.beginPath();
  top.moveTo(208, -158);
  top.bezierCurveTo(219, -183, 264, -204, 300, -199);
  top.quadraticCurveTo(324, -192, 295, -160);
  top.quadraticCurveTo(239, -141, 208, -158);
  wing.wash(silver, 1);
  wing.flick(204, -156, 96, -42, -18, 1.6, grey, 0.52);
  for (const [x, y, u, v, w] of [
    [270, -173, 209, -136, 20],
    [277, -170, 222, -125, 17],
    [281, -167, 236, -130, 20],
    [292, -170, 252, -132, 16],
    [307, -177, 264, -131, 19],
    [311, -177, 280, -141, 16],
    [257, -177, 196, -150, 14],
    [281, -184, 219, -149, 18],
    [275, -181, 241, -145, 13],
    [301, -186, 255, -147, 16],
    [312, -187, 273, -149, 13],
    [308, -184, 289, -154, 14],
    [266, -189, 208, -159, 11],
    [281, -194, 228, -162, 17],
    [299, -194, 245, -160, 13],
    [310, -190, 264, -163, 12],
    [314, -187, 285, -164, 10],
  ])
    feather(wing, x, y, u - x, v - y, w);
  wing.soft(280, -181, 44, 17, p.paper, 0.86, -0.26);
  for (let j = 0; j < 34; j++) {
    const x = p.range(230, 309);
    wing.flick(
      x,
      -191 + (290 - x) * 0.24,
      p.range(-21, -9),
      p.range(6, 16),
      2,
      p.range(0.44, 1.17),
      grey,
      p.range(0.1, 0.37),
    );
  }
}

function craneHead(p: Ink, pose: ReturnType<typeof standingPose>) {
  const c = p.c,
    [x, y] = pose.head,
    [a, b] = pose.nape;
  const dark = '#222326',
    grey = p.dark ? '#8d9696' : '#b2a188';
  // 以连续脊线展开颈背和喉侧。回首时颈弓向后倾，喙绕过肩峰再藏进覆羽。
  const { back, nest, facing } = pose;
  const raw = spine([
    [319, -190, 29],
    [326 - 5 * nest, -214, 19],
    [319 + 8 * back - 13 * nest, -231 - 7 * back + 7 * nest, 15],
    [a, b, 13],
    [x, y, 12],
  ]);
  const axis = raw.map(([x, y, w], i) => {
    const d = Math.min(4, i, raw.length - 1 - i);
    const q = raw[i - d],
      r = raw[i + d];
    return [(q[0] + 2 * x + r[0]) * 0.25, (q[1] + 2 * y + r[1]) * 0.25, w];
  });
  const sides = axis.map(([u, v, w], i) => {
    const q = axis[Math.max(0, i - 1)],
      r = axis[Math.min(axis.length - 1, i + 1)];
    const d = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
    return (f: number): Point => [u + ((q[1] - r[1]) * w * f) / d, v + ((r[0] - q[0]) * w * f) / d];
  });
  const ribbon = (lo: number, hi: number, color: Paint, alpha: number) => {
    c.beginPath();
    for (const at of sides) c.lineTo(...at(lo));
    for (let i = sides.length - 1; i >= 0; i--) c.lineTo(...sides[i](hi));
    p.wash(color, alpha);
  };
  const tone = c.createLinearGradient(0, -225, 0, -190);
  tone.addColorStop(0, p.paper);
  tone.addColorStop(1, p.paper + '00');
  ribbon(-0.52, 0.53, tone, 1);
  ribbon(-0.52, -0.455, grey, 0.4);
  const black = c.createLinearGradient(310, -255, 329, -194);
  black.addColorStop(0, dark);
  black.addColorStop(0.75, p.dark ? '#374145' : '#393731');
  black.addColorStop(1, grey + '00');
  ribbon(-0.215, 0.43, black, 1);
  for (let j = 0; j < 30; j++) {
    const i = 2 + (j % (sides.length - 3));
    const edge = j % 2 ? 0.41 : -0.2;
    const q = sides[i](edge),
      r = sides[Math.max(0, i - 5)](edge + 0.05 * Math.sin(j));
    p.flick(...q, r[0] - q[0], r[1] - q[1], 0.42, 0.83, j % 3 ? dark : p.paper, 0.38);
  }
  for (let j = 0; j < 27; j++) {
    const dx = p.range(-5, 5);
    p.flick(
      326 - 5 * nest + dx,
      -218,
      p.range(-13, 0),
      p.range(10, 23),
      -4,
      p.range(0.6, 1.7),
      j % 7 ? dark : p.paper,
      p.range(0.21, 0.53),
    );
  }
  c.save();
  c.translate(x, y);
  c.rotate(pose.tilt * facing);
  p.dot(-1.2 * facing, -0.1, 10.2 + 2 * facing * facing, 7, dark, 0.99, -0.41 * facing);
  p.flick(-15 * facing, 7, 20 * facing, -14, -7 * facing, 3.7, p.paper, 0.91 * Math.abs(facing));
  for (let i = 0; i < 12; i++)
    p.flick(
      (-12 + p.range(-1, 1)) * facing,
      0.8 + p.range(-0.7, 1),
      p.range(12, 18) * facing,
      -7,
      -4 * facing,
      p.range(1, 4),
      i % 4 ? '#b33423' : '#8a2c24',
      0.57,
    );
  p.dot(-4 * facing, -5, 6, 2.2, '#ac3020', 0.93, -0.27 * facing);
  const tip: Point = [45 * facing, 10 - 29 * facing * facing];
  p.line([[8 * facing - 2, -3], tip, [9 * facing + 2, 1]], 0.86, p.bark, 1);
  p.wash('#ad8755', 1);
  p.line([[8 * facing, -1], tip], 0.92, dark, 0.92);
  const open = 1 - 0.96 * pose.blink;
  const eye = 4 * facing + 4 * (1 - facing * facing);
  p.dot(eye, -2, 2, 1.87 * open, '#b28448', 1);
  p.dot(eye + 0.3, -2, 1.36, 1.41 * open, dark, 1);
  p.dot(eye + 0.7, -2.5, 0.47, 0.47 * open, p.paper, open);
  c.restore();
}

// 两翼沿肩肘腕轴布羽。近翼盖过背部，远翼根由胸背遮住。
export function flyingCrane(c: Context, dark: boolean, t: number) {
  const p = new Ink(c, dark, 'flight');
  const pose = flightPose(t);
  const shade = dark ? '#a8b6b3' : '#bcac99',
    ink = dark ? '#515d61' : '#342f2e';
  c.save();
  c.translate(0, pose.lift);
  c.rotate(pose.pitch);
  function wing({ shoulder, elbow, wrist, finger }: typeof pose.near, near: boolean) {
    const pale = near ? (dark ? p.paper : '#f6ecde') : dark ? '#aebbb7' : '#e5d9c9';
    const chord = (q: Point, d: number): Point => [q[0] + d, q[1] + (near ? 1 : -1) * d * 0.12];
    const mid = (a: Point, b: Point, u: number): Point => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    // 次级飞羽沿尺骨生出，白色初级飞羽随腕部折转、末端分指。
    const fan = (q: Point, v: Point, w: number, color: string, a: number) => {
      p.flick(...q, v[0] - q[0], v[1] - q[1], near ? -0.96 : 0.96, w, color, a);
    };
    const joint = mid(shoulder, elbow, 0.45);
    c.beginPath();
    c.moveTo(...shoulder);
    c.lineTo(...elbow);
    c.lineTo(...wrist);
    c.lineTo(...mid(wrist, finger, 0.72));
    c.lineTo(...chord(mid(wrist, finger, 0.49), 12));
    c.lineTo(...chord(wrist, 17));
    c.lineTo(...chord(elbow, 13));
    c.lineTo(...chord(shoulder, 10));
    c.closePath();
    p.wash(shade, 0.83);
    for (let j = 0; j < 12; j++) {
      const u = j / 11;
      const q = u < 0.4 ? mid(joint, elbow, u / 0.4) : mid(elbow, wrist, (u - 0.4) / 0.6);
      const end = chord(q, 13 + 5 * u + Math.sin(PI * u) * 1.2);
      fan(q, end, 6, ink, near ? 0.93 : 0.77);
      p.dot(end[0] - 1.4, end[1], 1.42, 1.16, ink, 0.87);
      fan(q, mid(q, end, 0.64), 5.3, pale, 0.98);
    }
    for (let j = 8; j >= 0; j--) {
      const u = j / 8,
        base = mid(wrist, finger, 0.32 - u * 0.29);
      const v = chord(mid(wrist, finger, 1.14 - u ** 1.72 * 1.1), u * 21 - 5);
      fan(base, v, 4.3, shade, 0.96);
      fan(base, v, 3.7, pale, 0.97);
    }
    c.beginPath();
    c.moveTo(...chord(shoulder, -2));
    c.quadraticCurveTo(...elbow, ...chord(wrist, -1));
    c.lineTo(...mid(wrist, finger, 0.68));
    c.lineTo(...chord(wrist, 11));
    c.quadraticCurveTo(...chord(elbow, 9), ...chord(shoulder, 8));
    p.wash(pale, 0.99);
    p.line([shoulder, elbow, wrist, mid(wrist, finger, 0.76)], 0.64, shade, 0.82);
    for (let j = 1; j < 8; j++) {
      const q = mid(elbow, wrist, j / 8);
      fan(q, chord(q, 12), 2.9, pale, 0.8);
    }
  }
  for (let i = 0; i < 2; i++) {
    const y = i * 3.4;
    p.line(
      [
        [7, 1],
        [26, y * 0.62],
        [47, y],
      ],
      0.99,
      dark ? shade : ink,
      0.83,
    );
    p.flick(46, y, 5, 1, 0.36, 0.95, shade, 1);
  }
  wing(pose.far, false);
  for (let i = 0; i < 5; i++) p.flick(7, 0, 15, i * 1.8 - 4, 1, 4.8, i % 2 ? shade : p.paper, 0.92);
  p.dot(0, 1, 16.8, 6.2, shade, 1, 0.02);
  p.flick(-19, -1, 37, 2, -4, 8, p.paper, 0.97);
  p.line(
    [
      [-10, 1],
      [-25, -1],
      [-39, -2],
    ],
    3.2,
    shade,
    1,
  );
  p.line(
    [
      [-17, -1],
      [-30, -2],
      [-42, -3],
    ],
    2.8,
    p.paper,
    1,
  );
  p.flick(-26, 0.34, 17, 3.6, 0.15, 1.72, shade, 0.98);
  p.line(
    [
      [-24, 0.14],
      [-32, -0.5],
      [-41, -2],
    ],
    2.55,
    dark ? '#586364' : ink,
    0.95,
  );
  p.dot(-41, -2.1, 3.82, 2.28, ink, 1);
  p.dot(-40, -4, 2.48, 0.97, '#b6321e', 1, 0.1);
  p.flick(-43, -2, -13, -0.25, 0.1, 1.83, p.bark, 1);
  wing(pose.near, true);
  c.restore();
}

// 多重山脊在不同高度化入纸色。用短皴线与点苔压出峰顶，谷口留空。
function ranges(p: Ink, w: number, h: number) {
  const c = p.c,
    color = p.dark ? '#a1b7b3' : '#464f49';
  const s = Math.min(w / 1280, h / 780);
  function ridge(id: number, y: number, depth: number, strength: number, peaks: Node[]) {
    const edge: Point[] = [];
    const n = Math.min(1100, Math.ceil(w / 1.8));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      let rise = 0;
      for (const [center, span, height] of peaks)
        if (id === 4) {
          const u = (t - center) / span;
          // 右群峰以陡壁临谷，缓坡接后岭，错开轮廓相近的山头。
          const hill = height * Math.exp(-(Math.abs(u * (u < 0 ? 1.04 : 0.84)) ** 2.8));
          rise = Math.max(rise, hill);
        } else rise += height * Math.exp(-(((t - center) / span) ** 2));
      const f =
        (noise(t * 19, 2, id) - 0.5) * 29 +
        (noise(t * 87, 4, id) - 0.5) * 12 +
        (noise(t * 291, 9, id) - 0.5) * 6;
      edge.push([t * w, h * y - (rise + f + p.range(-1.8, 1.8)) * s]);
    }
    const g = c.createLinearGradient(0, Math.min(...edge.map((q) => q[1])), 0, h * y + depth * s);
    g.addColorStop(0, color);
    g.addColorStop(0.48, color + '85');
    g.addColorStop(1, color + '00');
    c.beginPath();
    for (const xy of edge) c.lineTo(...xy);
    c.lineTo(w, h);
    c.lineTo(0, h);
    p.wash(g, strength);
    for (const [x, v] of edge) {
      const d = h * y + depth * s - v;
      const t = noise(x / (s * 23), 0, id);
      p.flick(
        x,
        v,
        -d * 0.2 + p.range(-16, 10) * s,
        d * p.range(0.25, 0.91),
        p.range(-14, 14) * s,
        (4 + t * 9) * s,
        color,
        strength * 0.08 * t,
      );
      for (let j = 0; j < 8; j++) {
        const a = p.range(0, 1) ** 2;
        p.dot(
          x - d * a * 0.19 + p.range(-6, 6) * s,
          v + d * a,
          s * p.range(0.5, 3.3),
          s * p.range(0.6, 3.9),
          j % 4 ? color : p.paper,
          strength * 0.21 * (1 - a),
        );
      }
      if (id === 4 && v < h * 0.87) {
        const seam = noise(x / (s * 31), v / (s * 54), 18);
        const grain = noise(x * 2, v, 77);
        const run = Math.min(d * 0.54, s * 148) * (0.24 + 0.72 * grain),
          dx = run * (0.12 - seam * 0.41) + s * (grain - 0.54) * 24;
        const joint: Point = [x + dx * 0.37 - 4 * s, v + run * 0.41];
        p.flick(
          x,
          v,
          dx,
          run,
          (grain - 0.54) * s * 24,
          s * (3 + t * 7),
          seam > 0.48 ? p.ink : p.paper,
          (p.dark ? 0.085 : 0.115) * t,
        );
        if (t > 0.48 && grain > 0.74) {
          const end: Point = [x + dx - 13 * s, v + run];
          p.line([[x, v + 3 * s], joint, [joint[0] + s * 4, joint[1] + s * 6]], s * 1.1, color, 0.29);
          p.flick(...joint, end[0] - joint[0], end[1] - joint[1], -4 * s, 5 * s, p.ink, 0.16);
          p.soft(x + dx - 8 * s, v + run, s * 16, s * 35, p.paper, 0.06, 0.34);
        }
        if (t > 0.56 && noise(x / s, 0.5, 89) > 0.84) {
          const height = s * (8 + 11 * seam);
          p.line(
            [
              [x, v + 2],
              [x - 1, v - height * 0.56],
              [x + 3, v - height],
            ],
            s * 1.25,
            color,
            0.84,
          );
          p.dot(x + 3, v - height, height * 0.55, 2 * s, color, 0.89, -0.13);
          p.dot(x - 3, v - height * 0.66, height * 0.53, 1.8 * s, color, 0.71, 0.17);
        }
      }
      if (id < 3 || v > h * y - 24 * s) continue;
      p.flick(x, v, -d * 0.17, d * p.range(0.32, 0.7), -12 * s, 4 * s, p.paper, 0.048 * t);
      if (t > 0.5 && (id !== 4 || noise(x, v, 19) > 0.38)) {
        const r = p.range(0.8, 2.9) * s;
        p.dot(x, v - r, r * 2, r, color, strength * 0.85);
        p.dot(x + 3 * s, v - r * 2, r * 1.1, r * 0.7, color, strength * 0.91);
        if (t > 0.79) {
          p.line(
            [
              [x, v],
              [x + 2 * s, v - 9 * s],
            ],
            s,
            color,
            strength,
          );
          p.dot(x + 2 * s, v - 9 * s, r * 2.5, r * 0.84, color, strength);
        }
      }
    }
  }
  ridge(1, 0.749, 36, 0.17, [
    [0.41, 0.091, 52],
    [0.49, 0.12, 21],
    [0.85, 0.089, 82],
    [1, 0.11, 57],
  ]);
  ridge(2, 0.835, 48, 0.21, [
    [0.3, 0.19, 53],
    [0.62, 0.09, 29],
    [0.79, 0.12, 59],
    [0.98, 0.09, 79],
  ]);
  ridge(3, 0.91, 39, 0.31, [
    [0.44, 0.094, 115],
    [0.56, 0.056, 54],
    [0.86, 0.12, 67],
  ]);
  // 在层与层之间提白，雾后才落下一重山。透明模式下此处透出宿主底色。
  function valley(x: number, y: number, rx: number, ry: number, angle: number) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    p.soft(x * w, y * h, rx * w, ry * h, p.paper, 0.92, angle);
    c.restore();
  }
  valley(0.69, 0.815, 0.33, 0.085, -0.09);
  valley(0.37, 0.876, 0.19, 0.052, 0.08);
  ridge(4, 0.93, 81, 0.49, [
    [0.797, 0.085, 86],
    [0.848, 0.038, 154],
    [0.894, 0.047, 128],
    [0.937, 0.04, 206],
    [0.986, 0.044, 176],
  ]);
  valley(0.873, 0.892, 0.27, 0.108, -0.17);
  valley(0.53, 0.95, 0.34, 0.12, 0.095);
  ridge(5, 1.055, 52, 0.14, [
    [0.57, 0.12, 89],
    [0.81, 0.067, 69],
    [0.993, 0.14, 114],
  ]);
}

// 雾沿谷地成带，三种尺度的墨粒控制边缘的浓淡。低分辨率底稿只生成一次。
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

export function paintPineCrane(c: Context, w: number, h: number, dark: boolean) {
  // 531 × 816 的竖幅从左缘取景，保留整段树干与立鹤。窄屏不压缩横枝。
  const crop = smooth((h / w - 0.59) / 0.69);
  const s = Math.min(w / 413, h / lerp(930, 816, crop));
  const foot = h - lerp(273, 165, crop) * s;
  const horizon = Math.max(w, 1530 * s);
  ranges(new Ink(c, dark, 'cloud-peaks'), horizon, h);
  c.save();
  c.translate(0, foot);
  c.scale(s, s);
  cliff(new Ink(c, dark, 'cliff'));
  c.save();
  c.translate(0, -651);
  const tree = new Ink(c, dark, 'old-pine');
  pine(tree, 651);
  c.restore();
  legs(new Ink(c, dark, 'white-crane'));
  c.restore();
  return { s, foot, horizon, tips: tree.tips.filter((q) => q.x * s < w + 40) };
}

// 羽丝缓存与肩颈共用呼吸位移，脚部始终留在静态底稿上。
export function plumage(dark: boolean) {
  const layer = (name: string) => {
    const c = surface(null, { W: 230, H: 182, dpr: 2.5 }).getContext('2d')!;
    c.translate(-138, 220);
    return new Ink(c, dark, name);
  };
  const body = layer('white-crane'),
    wing = layer('scapulars'),
    flights = layer('secondaries');
  standingCrane(body, wing, flights);
  return { body: body.c.canvas, wing: wing.c.canvas, flights: flights.c.canvas };
}

export function glance(
  c: Context,
  dark: boolean,
  layers: ReturnType<typeof plumage>,
  t: number,
  sinceTouch: number,
) {
  const pose = standingPose(t, sinceTouch);
  c.save();
  c.translate(0, pose.inhale);
  c.globalAlpha = 1;
  c.drawImage(layers.body, 138, -220, 230, 182);
  craneHead(new Ink(c, dark, 'crown'), pose);
  // 近翼随肩关节打开，外段有惯性。让覆羽真正挡住喙，不裁切鹤首。
  c.globalAlpha = 1;
  c.translate(307, -179 - 4 * pose.wing);
  c.rotate(0.19 * pose.wing);
  c.translate(-307, 179);
  c.save();
  c.translate(245, -161);
  c.rotate(0.105 * pose.flightLift);
  c.translate(-245, 161);
  c.drawImage(layers.flights, 138, -220, 230, 182);
  c.restore();
  c.drawImage(layers.wing, 138, -220, 230, 182);
  c.restore();
}
