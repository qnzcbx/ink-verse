import { Ink, spine, type Context, type Point, type Node } from '../brushes/pineInk';
import { lerp, noise, smooth } from '../brushes/geometry.js';
import { legs, hooves } from './sikaDeer';

export function framing(w: number, h: number) {
  const narrow = smooth((1.3 - w / h) / 0.43);
  const s = Math.min(w / 530, h / 940);
  const foot = h * (0.742 + 0.082 * narrow);
  const x = -s * 46 * narrow;
  // 树冠按高度取景。竖幅可切去干底，鹿角与蹄尖仍在同一等比视框内。
  const treeScale = h / (940 + 128 * narrow),
    treeX = -treeScale * 150 * narrow;
  const moonX = w * (0.799 + 0.021 * narrow),
    moonY = h * (w <= h ? 0.528 : 0.208);
  const radius = Math.min(h * 0.072, w * 0.079);
  return { s, foot, x, treeScale, treeX, moonX, moonY, radius, narrow };
}
type Frame = ReturnType<typeof framing>;

function moon(p: Ink, { moonX: x, moonY: y, radius: r }: Frame) {
  const c = p.c;
  const tint = p.dark ? '#d7caa7' : '#ab8b70';
  p.soft(x, y, r * 3.65, r * 3.05, tint, p.dark ? 0.15 : 0.17, -0.32);
  p.soft(x - r * 0.52, y + r * 0.3, r * 3, r * 1.4, tint, 0.066, -0.54);
  p.dot(x, y, r, r, p.dark ? '#e7dcc1' : '#fffbef', p.dark ? 0.66 : 0.96);
  c.save();
  c.clip();
  for (let i = 0; i < 310; i++) {
    const a = p.range(-1, 1),
      b = p.range(-1, 1);
    const k = noise(a * 4, b * 4, 67);
    if (k > 0.44)
      p.dot(
        x + a * r,
        y + b * r,
        p.range(0.018, 0.19) * r,
        p.range(0.024, 0.13) * r,
        p.dark ? '#483f37' : tint,
        k * 0.042,
        p.range(-1, 1),
      );
  }
  c.restore();
}

// 三道山脊各自起伏。远岫露在林谷上方，中岭留出鞍部，近坡从右下斜入。
// 山肩上的林带由中心、半宽和树高确定，尺寸以画稿高 940 为准。
type Ridge = {
  crest: Point[];
  groves: [center: number, radius: number, height: number][];
  ink: number;
  tint: [string, string];
  portraitDrop: number;
};
const ranges: Ridge[] = [
  {
    crest: [
      [0.31, 0.785],
      [0.435, 0.727],
      [0.51, 0.697],
      [0.579, 0.636],
      [0.604, 0.641],
      [0.688, 0.665],
      [0.717, 0.618],
      [0.748, 0.602],
      [0.798, 0.545],
      [0.822, 0.559],
      [0.874, 0.487],
      [0.946, 0.535],
      [1.012, 0.51],
      [1.1, 0.5],
    ],
    groves: [
      [0.555, 0.07, 19],
      [0.72, 0.066, 15],
      [0.861, 0.047, 18],
      [0.978, 0.09, 24],
    ],
    ink: 0.081,
    tint: ['#818475', '#91a4a0'],
    portraitDrop: 0.146,
  },
  {
    crest: [
      [0.375, 0.849],
      [0.467, 0.791],
      [0.526, 0.781],
      [0.608, 0.728],
      [0.647, 0.723],
      [0.709, 0.74],
      [0.758, 0.726],
      [0.816, 0.68],
      [0.846, 0.672],
      [0.914, 0.615],
      [0.965, 0.65],
      [1.067, 0.574],
    ],
    groves: [
      [0.573, 0.067, 44],
      [0.632, 0.045, 60],
      [0.755, 0.068, 42],
      [0.848, 0.081, 79],
      [0.913, 0.05, 102],
      [0.999, 0.062, 63],
    ],
    ink: 0.135,
    tint: ['#607366', '#92aba5'],
    portraitDrop: 0.082,
  },
  {
    crest: [
      [0.475, 0.995],
      [0.578, 0.928],
      [0.626, 0.927],
      [0.704, 0.85],
      [0.769, 0.823],
      [0.81, 0.841],
      [0.862, 0.805],
      [0.944, 0.766],
      [1.025, 0.724],
      [1.079, 0.681],
    ],
    groves: [
      [0.694, 0.055, 57],
      [0.769, 0.064, 98],
      [0.869, 0.053, 48],
      [0.948, 0.069, 119],
      [1.016, 0.06, 87],
    ],
    ink: 0.178,
    tint: ['#535f53', '#99ada5'],
    portraitDrop: 0.029,
  },
];

// 只给高出林冠的松树留出长干。枝向、分叉高度与树冠的偏心各有差别。
function forestPine(p: Ink, x: number, y: number, h: number, color: string, alpha: number) {
  const lean = p.range(-0.11, 0.09),
    bow = p.range(-0.034, 0.034);
  const trunk = (t: number) => x + h * (lean * t + bow * Math.sin(t * Math.PI));
  const width = p.range(0.013, 0.025) * h;
  p.line(
    [
      [x, y],
      [trunk(0.42), y - h * 0.42],
      [trunk(0.75), y - h * 0.75],
      [trunk(1), y - h],
    ],
    width,
    color,
    alpha * 0.63,
  );
  p.flick(x, y, h * lean, -h, h * bow * 2, width * 1.3, color, alpha);
  const side = p.range(-1, 1) < 0 ? 1 : -1;
  const arch = p.range(0.18, 0.36);
  for (let i = 0; i < 8; i++) {
    const t = i === 0 ? 1 : 0.966 - i * 0.06 + p.range(-0.07, 0.07);
    const dir = i % 2 ? side : -side;
    const a = trunk(t),
      b = y - t * h;
    const reach = dir * h * (i === 0 ? 0.02 : arch * p.range(0.55, 1.28) * (1.42 - t));
    const u = a + reach,
      v = b - h * p.range(0.04, 0.16);
    const mid: Point = [a + reach * 0.36, b - h * p.range(-0.01, 0.055)];
    p.line([[a, b], mid, [u, v]], width * 0.48, color, alpha * 0.94);
    const spread = h * p.range(0.081, 0.158);
    // 小树冠以湿点代替细针，仍按相同顺序取样，缩放时相邻树的位置不变。
    const stride = spread < 5 ? 8 : spread < 10 ? 3 : 1;
    if (stride < 8) p.soft(u, v, spread * 1.65, spread * 0.8, color, alpha * 0.28);
    for (let j = 0; j < 6; j++) {
      const k = p.range(-1, 1),
        qx = u + spread * k,
        qy = v + spread * (k * k * 0.4 + p.range(-0.26, 0.24));
      if (stride < 8)
        p.flick(...mid, qx - mid[0], qy - mid[1], dir * width, width * 0.35, color, alpha * 0.85);
      for (let m = 0; m < 8; m++) {
        const r = spread * p.range(0.074, 0.26) * Math.sqrt(stride);
        const tx = qx + p.range(-0.33, 0.33) * spread,
          ty = qy + p.range(-0.2, 0.2) * spread;
        const density = alpha * p.range(0.45, 0.98);
        if (m % stride === 0) p.dot(tx, ty, r, r * 0.64, color, density, k * 0.31);
      }
    }
  }
}

function ridge(p: Ink, layer: Ridge, i: number, w: number, h: number, portrait: number) {
  const c = p.c;
  const color = layer.tint[p.dark ? 1 : 0],
    alpha = layer.ink;
  const span = Math.max(w, h * 0.82);
  // 竖屏围绕右侧主林取景，保留坡度和树高，林带两端可以出画。
  const place = (t: number) => 0.88 * w + (t - 0.88) * span;
  const unit = Math.min(h / 940, span / 1240);
  // 在同一幅画稿上采样，避免窗口变化改变山脊与树丛的随机序列。
  const edge = spine(layer.crest.map(([t, v]) => [t * 1672, v * 940, 1]));
  const start = place(layer.crest[0][0]);
  const depth = h * 0.16;
  const rim = edge.map(([u, v]) => {
    const t = u / 1672;
    const x = place(t),
      y = h * (v / 940 + portrait * layer.portraitDrop);
    const grain = (n: number) => noise(t * n, 1, i + 46) - 0.5;
    const height = y + (grain(32) * 29 + grain(105) * 14 + grain(333) * 6 + p.range(-1.8, 1.8)) * unit;
    const strength =
      smooth((x - start) / (span * 0.23)) * smooth((x / w - 0.36 - 0.18 * portrait) / 0.27);
    return { x, y: height, t, strength };
  });
  // 短皴顺着山体转向。相邻湿笔逐渐收淡，不在山脚合成硬边。
  for (let j = 0; j < rim.length; j += 5) {
    const { x, y, strength, t } = rim[j];
    if (!strength) continue;
    const l = depth * (0.56 + 0.33 * noise(t * 18, i, 205));
    p.soft(x, y + l * 0.36, 0.017 * span, l * 0.69, color, alpha * strength * 0.56, 0.21);
  }
  for (const { x, y, t, strength } of rim) {
    if (x < 0 || x > w + 80 * unit || !strength) continue;
    const shade = noise(t * 35, i, 26);
    const l = depth * p.range(0.29, 0.95);
    const dx = l * (shade - 0.82);
    const value = alpha * strength * (0.64 + 0.52 * noise(t * 11, i, 95));
    p.flick(
      x,
      y,
      dx,
      l,
      p.range(-13, 19) * unit,
      unit * p.range(6, 22),
      color,
      value * (0.09 + 0.19 * shade),
    );
    for (let j = 0; j < 7; j++) {
      const a = p.range(-0.018, 0.45);
      p.dot(
        x + a * dx + p.range(-7, 7) * unit,
        y + a * l,
        unit * p.range(1.5, 8),
        unit * p.range(1, 5),
        j === 0 ? p.bark : color,
        value * p.range(0.12, 0.46),
        -0.5,
      );
    }
    // 林缘的碎墨连成片，鞍部留下天光。远层只有浓淡剪影。
    for (const [center, radius, size] of layer.groves) {
      const k = smooth(1 - Math.abs(t - center) / radius);
      if (k <= 0) continue;
      const density = k * (0.36 + noise(t * 94, i, 82) * 0.83);
      const crownHeight = size * unit * density;
      const top = y - crownHeight * p.range(0.17, 0.41);
      p.flick(
        x,
        top,
        -unit * 7,
        crownHeight * 0.74 + unit * 7,
        unit * 2,
        unit * p.range(4, 11),
        color,
        value * density * 0.54,
      );
      for (let j = 0; j < 5; j++) {
        const r = unit * p.range(1.8, 6);
        p.dot(
          x + p.range(-7, 7) * unit,
          top + p.range(-0.08, 0.22) * crownHeight,
          r * 1.37,
          r,
          color,
          value * p.range(0.28, 0.86) * density,
          p.range(-0.63, 0.63),
        );
      }
    }
  }
  // 每丛独立取种，裁去边树时不影响留下的林相。
  if (i > 0) {
    for (const [center, radius, size] of layer.groves) {
      const trees = new Ink(c, p.dark, 'grove-' + center);
      const count = Math.round(radius * 163);
      for (let j = 0; j < count; j++) {
        const offset = j === 0 ? 0 : trees.range(-1, 1);
        const t = center + offset * radius;
        const q = rim.find((pt) => pt.t >= t);
        if (!q) continue;
        const tree =
          size * unit * (j === 0 ? 1.27 : trees.range(0.48, 1.19) * (1 - 0.48 * Math.abs(offset)));
        forestPine(
          trees,
          q.x,
          q.y + tree * trees.range(0.14, 0.38),
          tree,
          color,
          alpha * q.strength * (j === 0 ? 1.42 : trees.range(0.65, 1.24)),
        );
      }
    }
  }
  // 在下一层落墨前擦去本层山脚，雾谷深浅沿坡变化，透出宿主底色。
  c.save();
  c.globalCompositeOperation = 'destination-out';
  for (let j = 0; j < rim.length; j += 9) {
    const { x, y, t } = rim[j];
    const valley = noise(t * 10, i, 191);
    p.soft(x, y + depth * (0.68 + 0.38 * valley), span * 0.064, depth * 0.9, '#000000', 0.57, -0.14);
  }
  c.restore();
}

export function hills(c: Context, dark: boolean, w: number, h: number, frame: Frame) {
  moon(new Ink(c, dark, 'distant-grove'), frame);
  ranges.forEach((layer, i) =>
    ridge(new Ink(c, dark, 'forest-ridge-' + i), layer, i, w, h, frame.narrow),
  );
}

function oldPine(p: Ink) {
  const branches: Node[][] = [
    [
      [128, 298, 21],
      [133, 257, 17],
      [116, 226, 11],
      [65, 205, 6],
      [20, 212, 1],
    ],
    [
      [115, 228, 10],
      [151, 207, 7],
      [181, 172, 3],
      [209, 158, 1],
    ],
    [
      [228, 228, 23],
      [288, 216, 17],
      [353, 233, 12],
      [390, 264, 7],
      [462, 278, 5],
      [524, 290, 1],
    ],
    [
      [361, 239, 8],
      [369, 210, 7],
      [405, 201, 3],
      [435, 178, 1],
    ],
    [
      [426, 275, 7],
      [478, 259, 4],
      [515, 266, 1],
    ],
    [
      [-87, 676, 147],
      [-19, 502, 115],
      [34, 384, 88],
      [93, 314, 79],
      [126, 294, 81],
      [155, 252, 71],
      [219, 223, 60],
      [272, 151, 46],
      [339, 127, 36],
      [391, 88, 26],
      [439, 83, 22],
      [519, 124, 14],
      [567, 110, 12],
      [640, 133, 9],
      [690, 162, 6],
      [762, 157, 4],
      [821, 183, 2],
    ],
    [
      [385, 93, 18],
      [415, 61, 13],
      [398, 39, 6],
      [348, 27, 1],
    ],
    [
      [415, 61, 11],
      [439, 46, 8],
      [497, 37, 3],
      [536, 40, 1],
    ],
    [
      [510, 120, 10],
      [569, 81, 7],
      [617, 74, 4],
      [635, 62, 1],
    ],
    [
      [569, 109, 8],
      [634, 85, 6],
      [656, 65, 3],
      [706, 60, 1],
    ],
    [
      [673, 155, 6],
      [712, 139, 4],
      [778, 143, 2],
      [812, 124, 1],
    ],
    [
      [751, 159, 5],
      [803, 183, 4],
      [870, 200, 3],
      [932, 226, 1],
    ],
  ];
  for (const nodes of branches) p.branch(nodes);
  const sprays: [number, number, number, number, number][] = [
    [68, 219, 62, 39, -0.25],
    [145, 183, 61, 31, -0.27],
    [215, 181, 56, 36, 0.19],
    [347, 218, 62, 31, -0.21],
    [400, 215, 44, 23, 0.19],
    [458, 270, 57, 35, -0.19],
    [519, 294, 43, 29, 0.21],
    [365, 52, 58, 36, -0.13],
    [463, 51, 76, 42, -0.05],
    [533, 58, 42, 26, 0.21],
    [568, 108, 54, 34, 0.14],
    [621, 98, 62, 44, -0.18],
    [676, 71, 49, 34, -0.26],
    [733, 160, 51, 31, -0.23],
    [805, 157, 71, 38, 0.19],
    [899, 218, 51, 27, 0.24],
  ];
  for (const [x, y, w, h, angle] of sprays) p.crown(x, y, w, h, angle);
}

// 山石沿弧形石肩组织皴擦。裂隙背阴，苔点聚在脊线和落蹄处。
function ledge(p: Ink, surface: Point[], depth: number) {
  const edge = spine(surface.map(([x, y]) => [x, y, 1]));
  const top = Math.min(...edge.map((q) => q[1]));
  const shade = p.dark ? '#687876' : '#a79883';
  const rim = edge.map(([x, y], j) => {
    const rise = noise(x * 0.021, top, 84);
    const v = y + noise(x * 0.12, top, 3) * 5 + p.range(-2.5, 2.5) + 5 * rise;
    const k = noise(x * 0.033, top, 12);
    const fade = smooth((edge.length - j) / 62) * smooth(j / 47);
    const l = (top + depth - v) * 0.83;
    const dir = Math.atan2(edge[Math.min(edge.length - 1, j + 8)][1] - edge[Math.max(0, j - 8)][1], 25);
    return { x, v, rise, k, fade, l, dir };
  });
  // 底色止于石肩，苔点与破笔可越出轮廓。山脚留白。
  const c = p.c;
  c.save();
  c.beginPath();
  for (const q of rim) c.lineTo(q.x, q.v);
  c.lineTo(rim.at(-1)!.x, top + depth * 1.4);
  c.lineTo(rim[0].x, top + depth * 1.4);
  c.clip();
  for (let j = 0; j < rim.length; j += 4) {
    const { x, v, k, fade, l, dir } = rim[j];
    p.soft(x, v + l * 0.34, 42, l * 0.84, shade, 0.39 * fade, -dir * 0.58);
    p.soft(x, v + 22, 27, 28, k > 0.45 ? p.ink : p.moss, 0.68 * fade, dir);
  }
  c.restore();
  for (const { x, v, k, rise, l, fade, dir } of rim) {
    for (let i = 0; i < 16; i++) {
      const t = p.range(0, 1),
        f = (1 - t * t) * fade * 0.67;
      const u = x + Math.sin(dir) * l * t * 0.44 + p.range(-12, 12),
        b = v + l * t * 0.92;
      const light = noise(u * 0.029, b * 0.026, 96) + 0.31 * noise(u * 0.071, b * 0.097, 80);
      const color = light + 0.23 * k > 0.85 ? p.ink : light < 0.48 ? p.paper : shade;
      const a = dir + p.range(-0.61, 0.39) + 0.23;
      const r = p.range(2, 14);
      p.dot(u, b, r * 0.53, r * 0.28, color, p.range(0.11, 0.46) * f, a);
      p.flick(
        u,
        b,
        r * Math.cos(a),
        r * Math.sin(a),
        p.range(-6, -1),
        p.range(0.8, 4),
        color,
        p.range(0.14, 0.56) * f,
      );
      if (i % 4 === 0)
        p.flick(u, b, r * 0.8 * Math.sin(a), r * 1.3, 4, p.range(0.6, 2), p.ink, 0.32 * f);
    }
    if (k > 0.32) {
      p.flick(
        x,
        v + 3,
        20 * Math.cos(dir + 0.18),
        20 * Math.sin(dir + 0.18),
        -3,
        7,
        p.ink,
        0.46 * fade,
      );
      p.flick(x + 1, v + 2, 12 * Math.cos(dir), 12 * Math.sin(dir), -6, 2, p.paper, 0.38 * fade);
    }
    if (k > 0.46) p.flick(x, v + 2, 13 * Math.cos(dir), 13 * Math.sin(dir), -4, 4, p.ink, 0.55 * fade);
    if (rise > 0.24) {
      const y = v - p.range(0, 4);
      p.dot(x, y + 2, p.range(2, 8), p.range(1, 4), k > 0.46 ? p.ink : p.moss, 0.66 * fade, dir);
      p.dot(x + 2, y - 1, p.range(1.5, 5), p.range(1, 3), p.moss, 0.86 * fade, -0.6);
      p.dot(x + 1, y - 3, 2, 1.27, p.paper, 0.59 * fade, -0.45);
    }
  }
}

function foliage(p: Ink, x: number, y: number, length: number, lean: number, bamboo = false) {
  const w = length * lean;
  const pts: Point[] = [];
  for (let j = 0; j <= 7; j++) {
    const u = j / 7;
    const q: Point = [x + w * u * u + u * length * 0.11, y - length * u];
    pts.push(q);
    if (j < 3) continue;
    const dir = j % 2 ? -1 : 1;
    const end: Point = [q[0] + dir * length * p.range(0.08, 0.23), q[1] - length * 0.087];
    const fork: Point = [lerp(q[0], end[0], 0.48), end[1] + p.range(-6, 6)];
    p.line([q, fork, end], 0.9, p.bark, 0.68);
    p.flick(...q, fork[0] - q[0], fork[1] - q[1], 1, 1.33, p.jade, 0.42);
    for (let i = 0; i < 4; i++) {
      const l = p.range(18, 46),
        a = -0.29 + i * 0.46 + p.range(-0.2, 0.2);
      const sx = end[0] + i * dir,
        sy = end[1];
      const dx = dir * l * Math.cos(a),
        dy = l * Math.sin(a);
      const color = i % 3 ? p.jade : p.moss;
      const width = p.range(3, 7) * (bamboo ? 1 : 0.63);
      if (i !== 2) p.flick(sx, sy, dx, dy, -dir * 7, width, color, p.range(0.45, 0.82));
      else {
        const path = new Path2D();
        path.moveTo(0, 0);
        path.quadraticCurveTo(dx * 0.44, dy * 0.44 - 7 - width, dx, dy);
        path.quadraticCurveTo(dx * 0.44, dy * 0.44 - 7 + width, 0, 0);
        p.tips.push({ x: sx, y: sy, path, color, angle: 0 });
      }
    }
  }
  p.line(pts, bamboo ? 2.2 : 1, p.jade, 0.58);
  if (bamboo)
    for (const [x, y] of pts.slice(1, -1)) {
      p.dot(x, y, 2.4, 1.25, p.jade, 0.82, 0.38);
      p.flick(x - 1, y + 1, 4, -3, 0.8, 1.7, p.bark, 0.7);
    }
}

export function foreground(c: Context, dark: boolean, f: Frame) {
  c.save();
  c.translate(f.treeX, 0);
  c.scale(f.treeScale, f.treeScale);
  const pine = new Ink(c, dark, 'leaning-pine');
  oldPine(pine);
  c.globalCompositeOperation = 'source-atop';
  const glaze = c.createLinearGradient(45, 50, 600, 270);
  glaze.addColorStop(0, dark ? '#282c27' : '#ecd6b1');
  glaze.addColorStop(1, dark ? '#343a33' : '#ecdac1');
  c.globalAlpha = dark ? 0.18 : 0.21;
  c.fillStyle = glaze;
  c.fillRect(-190, -100, 1250, 890);
  c.restore();
  c.save();
  c.translate(f.x, f.foot - 698 * f.s);
  c.scale(f.s, f.s);
  const p = new Ink(c, dark, 'sika-bank');
  foliage(p, 27, 623, 161, 0.49, true);
  foliage(p, 40, 629, 201, 0.38, true);
  foliage(p, 57, 630, 143, 0.34, true);
  ledge(
    p,
    [
      [-104, 595],
      [22, 593],
      [80, 613],
      [177, 704],
    ],
    176,
  );
  for (const [x, y] of [
    [88, 682],
    [381, 704],
    [454, 752],
    [516, 793],
    [629, 823],
    [704, 846],
  ]) {
    for (let j = 0; j < 27; j++) {
      const a = p.range(-1.27, 0.88);
      const l = p.range(17, 83);
      p.flick(
        x + p.range(-23, 27),
        y + 5,
        l * Math.sin(a + 0.49),
        -l * Math.cos(a),
        p.range(-25, 8),
        p.range(0.53, 2.38),
        j % 2 ? p.jade : p.bark,
        p.range(0.42, 0.81),
      );
    }
  }
  foliage(p, 377, 710, 65, 0.8);
  foliage(p, 492, 781, 53, 0.53);
  ledge(
    p,
    [
      [-16, 765],
      [116, 707],
      [182, 678],
      [225, 674],
      [270, 687],
      [347, 671],
      [391, 679],
      [441, 748],
      [535, 780],
    ],
    203,
  );
  ledge(
    p,
    [
      [84, 822],
      [170, 768],
      [285, 727],
      [365, 744],
      [424, 759],
      [476, 810],
    ],
    157,
  );
  ledge(
    p,
    [
      [170, 873],
      [335, 787],
      [415, 770],
      [505, 790],
      [588, 828],
      [693, 822],
      [902, 916],
    ],
    168,
  );
  for (const [x, y] of [
    [126, 690],
    [167, 684],
    [198, 679],
    [241, 683],
    [282, 689],
    [320, 683],
    [351, 679],
    [383, 680],
    [412, 704],
    [467, 778],
    [601, 834],
  ]) {
    for (let j = 0; j < 42; j++) {
      const u = x + p.range(-17, 16),
        v = y + p.range(-4, 8),
        r = p.range(0.7, 4.8);
      p.dot(u, v, r, r * 0.64, j % 4 ? p.moss : p.ink, p.range(0.45, 0.9), p.range(-0.85, 0.34));
      if (j % 2) p.dot(u, v - r * 0.47, r * 0.74, r * 0.39, p.paper, 0.44, -0.22);
    }
  }
  for (const [x, y] of hooves) p.soft(x, y - 2, 34, 9, p.moss, 0.82);
  legs(p);
  c.restore();
  return { pine: pine.tips, grass: p.tips };
}
