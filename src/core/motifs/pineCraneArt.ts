import { noise, randomFor, lerp, PI, TAU, smooth, clamp } from '../brushes/geometry.js';
import { surface } from '../runtime/surface';

type Context = CanvasRenderingContext2D;
type Point = [number, number];
type Node = [number, number, number];
type Paint = string | CanvasGradient;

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
    for (let i = 0; i < Math.min(n, 14); i++) axis[i][2] *= 0.13 + 0.87 * Math.sin((i / 14) * PI * 0.5);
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
      return [x + u * r, y + v * r];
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
    this.wash(this.bark, 0.94);
    strip(-0.37, 0.11);
    this.wash(this.paper, 0.32);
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
    for (const sign of [-1, 1]) {
      let last: Point = [0, 0];
      const n = Math.ceil(w / 14);
      for (let j = 0; j < n; j++) {
        const t = (j + 1) / n;
        const px = w * t * sign,
          py = -rise * (1 - t * t) * 0.61 + this.range(-5, 5);
        const mid: Point = [
          lerp(last[0], px, j ? 0.52 : 0.78),
          lerp(last[1], py, 0.62) + this.range(-4, 4),
        ];
        this.line([last, mid, [px, py]], (1 - t) * 3.7 + 1, this.ink, 0.88);
        this.line([last, mid, [px, py]], (1 - t) * 1.6 + 0.38, this.bark, 0.96);
        const tx = px + sign * this.range(-6, 13),
          ty = py - this.range(6, 16);
        this.line(
          [
            [px, py],
            [px + sign * 6, py - 2],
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
          const lean = this.range(-0.47, 0.47) + sign * t * 0.57;
          for (let i = 0; i < 21; i++) {
            const a = lean + this.range(-1.48, 1.48),
              l = size * this.range(11, 29);
            const shade = i % 5 === 0 ? leaf : i % 3 === 1 ? this.jade : this.ink;
            this.flick(
              ax,
              ay,
              Math.sin(a) * l,
              -Math.cos(a) * l,
              this.range(-2.7, 2.7),
              this.range(0.8, 2.48),
              shade,
              this.range(0.41, 0.88),
            );
          }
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
  for (const [x, y] of rim) {
    const l = p.range(0.19, 0.86) * Math.max(1, depth + top - y);
    const f = noise(x * 0.025, y * 0.01, 33) + 0.28 * noise(x * 0.09, y * 0.15, 27);
    const color = f > 0.68 ? p.ink : p.paper;
    const dx = (slant * l) / depth + p.range(-30, 23);
    p.flick(x, y, dx, l, p.range(-29, 23), p.range(7, 24), color, p.range(0.055, 0.155));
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
    p.dot(x, y, p.range(1, 6), p.range(0.73, 3.4), p.ink, p.range(0.22, 0.68), -0.3);
    if (f > 0.49) {
      const r = p.range(0.6, 3.3);
      p.dot(x, y - 2, r * 1.6, r, p.moss, 0.79, -0.4);
      p.dot(x + 1, y - 4, r, r * 0.5, p.paper, 0.54);
    }
  }
}

function cliff(p: Ink) {
  crag(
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
  p.soft(267, 1, 174, 27, p.paper, 0.59, -0.086);
  p.soft(271, 4, 119, 9, p.bark, 0.46, -0.045);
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
  crag(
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
  for (const [x, y] of [
    [323, -16],
    [500, 118],
    [593, 165],
    [35, -52],
  ]) {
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
    [410, 93],
    [547, 151],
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

// 鹤足以石台为零点，颈从肩部另起一笔，顾盼时不牵动足趾。
function standingCrane(p: Ink) {
  const c = p.c;
  const bone = p.dark ? '#c8bda7' : '#524639';
  const grey = p.dark ? '#7e817d' : '#aa9989';
  const black = p.dark ? '#343c40' : '#29292a';
  for (const [x, y, dx] of [
    [251, -7, 10],
    [263, 1, 13],
  ]) {
    p.soft(x + 6, y + 1, 31, 5, p.ink, 0.37);
    p.line(
      [
        [x + dx, -115],
        [x - 1, -75],
        [x, y],
      ],
      4,
      bone,
      0.95,
    );
    p.line(
      [
        [x + dx + 1, -115],
        [x + 0.2, -75],
        [x + 0.9, y],
      ],
      1,
      p.paper,
      0.67,
    );
    p.dot(x - 1, -75, 3.2, 5, bone, 1, 0.07);
    p.dot(x - 1, -77, 1.6, 1.2, p.paper, 0.62);
    for (let i = 0; i < 19; i++)
      p.line(
        [
          [x - 1.7, -68 + 3 * i],
          [x + 0.9, -69 + 3 * i],
        ],
        0.62,
        p.ink,
        0.48,
      );
    for (const [u, v] of [
      [-17, 5],
      [18, -5],
      [27, 2],
      [21, 12],
    ]) {
      p.flick(x, y - 4, u, v + 5, -3, 3.4, bone, 1);
      p.line(
        [
          [x, y - 3],
          [x + u * 0.34, y + v * 0.44 - 2],
          [x + u, y + v],
        ],
        1.4,
        bone,
        0.98,
      );
    }
  }
  function feather(x: number, y: number, dx: number, dy: number, w: number, shade: Paint, k: number) {
    const l = Math.hypot(dx, dy),
      a = Math.atan2(dy, dx);
    c.save();
    c.translate(x, y);
    c.rotate(a);
    const bend = w * 0.66;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(0.25 * l, -w * 0.88, 0.79 * l, -w * 0.89, l, -bend);
    c.bezierCurveTo(0.72 * l, w * 0.34, 0.31 * l, w * 0.98, 0, 0);
    p.wash(shade, 0.94);
    c.strokeStyle = grey;
    c.lineWidth = 0.76;
    c.globalAlpha = k > 10 ? 0.24 : 0.59;
    c.stroke();
    p.flick(0, 0, l * 0.94, -bend * 0.85, w * 0.6, 0.85, p.paper, 0.32);
    if (k > 10)
      for (let i = 0; i < 9; i++) {
        p.flick(
          l * 0.32,
          0,
          l * p.range(0.48, 0.75),
          p.range(-w * 0.83, w * 0.22),
          w * 0.22,
          p.range(0.41, 2.3),
          black,
          0.78,
        );
      }
    for (let j = 0; j < k; j++) {
      const t = p.range(0.24, 0.83);
      p.flick(
        l * t,
        -bend * t * t,
        w * p.range(0.26, 0.78),
        w * p.range(0.25, 0.55),
        1,
        0.68,
        j % 3 ? p.paper : p.ink,
        0.24,
      );
    }
    c.restore();
  }
  const white = c.createLinearGradient(254, -204, 287, -123);
  white.addColorStop(0, p.paper);
  white.addColorStop(0.55, p.dark ? '#c6ccc7' : '#f5eee4');
  white.addColorStop(1, grey);
  for (let i = 0; i < 2; i++) {
    const x = 266 + i * 13,
      y = -111 + i * 3;
    p.flick(x + 8, y - 42, -11, 56, 5, 21, grey, 0.96);
    for (let j = 0; j < 9; j++)
      p.flick(x + p.range(-4, 11), y - 34, p.range(-13, -2), p.range(32, 55), 3, 5, p.paper, 0.9);
  }
  c.beginPath();
  c.moveTo(333, -216);
  c.bezierCurveTo(346, -188, 322, -148, 286, -129);
  c.bezierCurveTo(262, -116, 226, -127, 208, -156);
  c.bezierCurveTo(225, -185, 267, -203, 302, -201);
  c.quadraticCurveTo(319, -200, 321, -220);
  p.wash(white, 1);
  c.globalAlpha = 0.55;
  c.strokeStyle = grey;
  c.lineWidth = 1.3;
  c.stroke();
  for (let j = 0; j < 26; j++) {
    const x = p.range(276, 332),
      y = -192 + (329 - x) * 0.48;
    p.flick(x, y, p.range(-26, -7), p.range(17, 36), -5, p.range(2, 6), j % 5 ? p.paper : grey, 0.63);
  }
  // 黑色飞羽下垂，白色覆羽按肩胛到翼缘逐排搭接。
  for (let j = 0; j < 13; j++) {
    const t = j / 12;
    const x = 218 + t * 55,
      y = -168 + 35 * t;
    feather(
      x,
      y,
      -58 + 32 * t + p.range(-9, 7),
      31 + 50 * Math.sin(t * PI) + p.range(-8, 6),
      p.range(12, 21),
      black,
      14,
    );
  }
  for (let row = 0; row < 4; row++)
    for (let j = 0; j < 9 - row; j++) {
      const t = j / (8 - row);
      const x = 259 + 60 * t - row * 4,
        y = -177 - 9 * t - row * 4;
      const dx = -59 + 29 * t + row * 7,
        dy = (19 + 30 * Math.sin(t * PI * 0.75)) * (1 - row * 0.19);
      feather(
        x,
        y,
        dx + p.range(-6, 3),
        dy + p.range(-6, 4),
        p.range(10, 16) - row,
        row === 0 ? (p.dark ? '#b8bdb7' : '#efe4d6') : p.paper,
        6,
      );
    }
  p.soft(282, -185, 36, 14, p.paper, 0.94, -0.25);
}

function craneHead(p: Ink) {
  const c = p.c,
    dark = '#212226',
    red = '#b33925';
  c.beginPath();
  c.moveTo(306, -200);
  c.bezierCurveTo(348, -216, 275, -251, 321, -271);
  c.quadraticCurveTo(330, -273, 330, -266);
  c.bezierCurveTo(294, -241, 346, -237, 335, -186);
  c.quadraticCurveTo(324, -205, 306, -200);
  p.wash(p.paper, 1);
  c.globalAlpha = 0.5;
  c.strokeStyle = p.bark;
  c.lineWidth = 1.22;
  c.stroke();
  c.beginPath();
  c.moveTo(315, -199);
  c.bezierCurveTo(342, -224, 286, -242, 318, -263);
  c.quadraticCurveTo(323, -273, 332, -268);
  c.quadraticCurveTo(332, -263, 323, -258);
  c.bezierCurveTo(299, -241, 342, -228, 327, -204);
  p.wash(dark, 1);
  for (let j = 0; j < 15; j++)
    p.flick(325 + p.range(-4, 5), -224, p.range(-12, 4), p.range(15, 28), -5, 1.8, dark, 0.67);
  p.flick(307, -256, 23, -14, -8, 6, red, 1);
  p.dot(325, -266, 2.24, 2.12, '#c58b4b', 0.94);
  p.dot(325.5, -266, 1.42, 1.4, dark, 1);
  p.dot(326, -266.6, 0.48, 0.48, p.paper, 1);
  p.line(
    [
      [329, -267],
      [365, -282],
      [329, -262],
    ],
    1.15,
    p.bark,
    0.94,
  );
  p.wash('#a27a46', 1);
  p.line(
    [
      [330, -265],
      [364, -282],
    ],
    1,
    dark,
    0.97,
  );
}

function flyingCrane(p: Ink) {
  const c = p.c;
  const shade = p.dark ? '#b4bcb5' : '#c7b9a9';
  for (let j = 0; j < 2; j++) {
    const y = 10 + j * 4;
    p.line(
      [
        [9, 5],
        [28, y],
        [46, 15 + j * 5],
      ],
      1,
      p.dark ? p.paper : p.ink,
      0.77,
    );
  }
  for (let side = 0; side < 2; side++) {
    c.save();
    c.scale(side ? 1 : -0.89, side ? 1 : 0.58);
    c.rotate(side ? 0 : 0.82);
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const reach = 38 - 24 * t + 10 * Math.sin(PI * t);
      p.flick(-3 + i, 1, reach, -46 + t * 42, 5, 7.3, shade, 0.98);
      p.flick(6, 0, reach * 0.84, -40 + t * 34, 4, 6, i > 5 ? p.ink : p.paper, 0.77);
      p.flick(-3, 1, reach * 0.82, -30 + 20 * t, 2, 8.2, p.paper, 0.88);
    }
    c.restore();
  }
  p.dot(0, 1, 19, 6, shade, 0.99, 0.34);
  p.flick(-21, -9, 37, 12, -4, 7, p.paper, 0.95);
  p.line(
    [
      [-10, -3],
      [-21, -10],
      [-31, -13],
      [-38, -18],
    ],
    3,
    shade,
    1,
  );
  p.line(
    [
      [-25, -12],
      [-37, -19],
      [-41, -19],
    ],
    2.34,
    p.ink,
    0.84,
  );
  p.dot(-39, -20, 2.6, 1.27, '#a6311c', 1, 0.24);
  p.line(
    [
      [-40, -19],
      [-54, -22],
    ],
    1.1,
    p.bark,
    0.95,
  );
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
        rise += height * Math.exp(-(((t - center) / span) ** 2));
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
      if (id < 3 || v > h * y - 24 * s) continue;
      p.flick(x, v, -d * 0.17, d * p.range(0.43, 0.9), -12 * s, 4 * s, p.paper, 0.07 * t);
      if (t > 0.5) {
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
  ridge(4, 0.93, 81, 0.54, [
    [0.79, 0.068, 72],
    [0.85, 0.031, 146],
    [0.93, 0.047, 202],
    [1, 0.036, 181],
  ]);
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
      const m = (y - 0.5 - shift) * 4.6;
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
  if (horizon * 0.667 - 56 * s < w) {
    c.save();
    c.translate(horizon * 0.667, h * (h <= 480 ? 0.767 : 0.657));
    c.scale(s, s);
    flyingCrane(new Ink(c, dark, 'flight'));
    c.restore();
  }
  c.save();
  c.translate(0, foot);
  c.scale(s, s);
  cliff(new Ink(c, dark, 'cliff'));
  c.save();
  c.translate(0, -651);
  pine(new Ink(c, dark, 'old-pine'), 651);
  c.restore();
  standingCrane(new Ink(c, dark, 'white-crane'));
  c.restore();
  return { s, foot, horizon };
}

export function glance(c: Context, dark: boolean, angle: number) {
  c.save();
  c.translate(324, -203);
  c.rotate(angle);
  c.translate(-324, 203);
  craneHead(new Ink(c, dark, 'crown'));
  c.restore();
}
