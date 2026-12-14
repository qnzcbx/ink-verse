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
// 远林以树顶为锚，向山腰渐隐。个别穿云的高松保留透空的枝架。
function wood(p: Ink, x: number, y: number, h: number, color: string, alpha: number) {
  const lean = p.range(-0.045, 0.045);
  const crown = x + lean * h;
  p.flick(x, y, lean * h, -h, lean * h * 0.35, h * 0.023, color, alpha);
  for (let i = 0; i < 8; i++) {
    const k = i / 8,
      d = (i % 2 ? 1 : -1) * h * p.range(0.12, 0.32) * (0.52 + 0.52 * k);
    const a = crown - lean * h * 0.5 * k,
      b = y - h * (0.94 - 0.35 * k);
    const u = a + d,
      v = b - p.range(0.046, 0.19) * h;
    p.line(
      [
        [a, b],
        [a + d * 0.28, b + 0.011 * h],
        [u, v],
      ],
      h * 0.009,
      color,
      alpha * 0.94,
    );
    const tall = h > 65;
    const density = tall ? 23 : 6;
    for (let j = 0; j < density; j++) {
      const f = p.range(-1, 1),
        r = h * p.range(0.012, tall ? 0.032 : 0.055);
      const tx = u + h * f * 0.098,
        ty = v + h * (0.047 * f * f + p.range(-0.017, 0.023));
      if (tall && j % 4 === 0)
        p.line(
          [
            [lerp(a, u, 0.65), lerp(b, v, 0.65)],
            [tx, ty],
          ],
          h * 0.005,
          color,
          alpha * 0.86,
        );
      p.dot(tx, ty, r * 1.24, r * 0.79, color, alpha * p.range(0.35, 0.85), f * 0.5);
      if (tall) p.dot(tx + r, ty - r, r * 0.65, r * 0.61, color, alpha * 0.59);
    }
  }
}

export function hills(c: Context, dark: boolean, w: number, h: number, frame: Frame) {
  const p = new Ink(c, dark, 'distant-grove');
  moon(p, frame);
  const color = dark ? '#97aca3' : '#586459';
  const unit = Math.min(w / 1170, h / 900);
  const lift = 0.068 * frame.narrow;
  for (const [i, [level, slope, opacity]] of [
    [0.8, 0.21, 0.13],
    [0.94, 0.28, 0.195],
    [1, 0.158, 0.207],
  ].entries()) {
    const ridge = (t: number) =>
      h *
      (level +
        lift -
        slope * t +
        0.029 * Math.sin(t * 16 + i * 2.9) +
        0.021 * (noise(t * 23, 1, 30 + i) - 0.5) -
        0.054 * Math.exp(-(((t - 0.866) / 0.095) ** 2)));
    const start = 0.23 + i * 0.13;
    const edge: Point[] = [];
    for (let j = 0; j <= 480; j++) {
      const t = lerp(start, 1.08, j / 480);
      edge.push([t * w, ridge(t) + p.range(-3, 3) * unit]);
    }
    c.beginPath();
    for (const pt of edge) c.lineTo(...pt);
    c.lineTo(w * 1.1, h * 1.3);
    c.lineTo(0, h * 1.3);
    const g = c.createLinearGradient(w * start, 0, w * 0.83, 0);
    g.addColorStop(0, color + '00');
    g.addColorStop(1, color);
    p.wash(g, opacity);
    for (const [x, y] of edge) {
      const k = smooth((x / w - start) / 0.3);
      const l = unit * p.range(19, 111);
      p.flick(x, y, -l * 0.62, l, p.range(-11, 18), p.range(5, 26) * unit, color, opacity * 0.28 * k);
      for (let j = 0; j < 5; j++) {
        const u = x + p.range(-9, 12) * unit,
          v = y + p.range(-11, 32) * unit;
        p.dot(u, v, p.range(1.4, 6) * unit, p.range(1, 5) * unit, color, opacity * 0.45 * k, -0.45);
      }
    }
    for (let j = 0; j < 96; j++) {
      const t = p.range(start + 0.04, 1.04);
      wood(
        p,
        t * w,
        ridge(t) + unit * 17,
        unit * p.range(21, 64),
        color,
        opacity * 0.54 * smooth((t - start) / 0.37),
      );
    }
    const clusters =
      i === 0
        ? [
            [0.61, 88],
            [0.65, 51],
            [0.92, 78],
          ]
        : i === 1
          ? [
              [0.733, 126],
              [0.751, 99],
              [0.862, 145],
              [0.881, 128],
              [0.846, 104],
              [0.962, 82],
            ]
          : [
              [0.925, 112],
              [0.957, 75],
              [0.786, 66],
            ];
    for (const [t, size] of clusters)
      wood(p, t * w, ridge(t) + 25 * unit, size * unit, color, opacity * 1.49);
    c.save();
    c.globalCompositeOperation = 'destination-out';
    for (let j = 0; j <= 45; j++) {
      const t = lerp(start, 1.08, j / 45);
      p.soft(w * t, ridge(t) + h * 0.116, w * 0.103, h * 0.147, '#000000', 0.64, -0.17);
    }
    c.restore();
  }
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
