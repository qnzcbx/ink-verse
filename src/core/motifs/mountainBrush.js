const PI = Math.PI,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, t) => a + (b - a) * t,
  smooth = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, y, s = 0) {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1446648777)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s = 0) {
  let i = Math.floor(x),
    j = Math.floor(y),
    u = smooth(x - i),
    v = smooth(y - j);
  return lerp(
    lerp(hash(i, j, s), hash(i + 1, j, s), u),
    lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u),
    v,
  );
}
function fb(x, y, s = 0) {
  return (
    noise(x, y, s) * 0.57 +
    noise(x * 2.07, y * 2.07, s + 4) * 0.27 +
    noise(x * 4.23, y * 4.23, s + 9) * 0.11 +
    noise(x * 8.3, y * 8.3, s + 19) * 0.05
  );
}
const AW = 1120,
  AH = 944;
function make(w = AW, h = AH) {
  const a = document.createElement('canvas');
  a.width = w;
  a.height = h;
  return a;
}
function ink(a) {
  return `rgba(30,35,31,${clamp(a)})`;
}
// Catmull-Rom ribs with irregular small fractures, each control point models a rock shoulder.
function curve(arr, t) {
  const v = clamp(t) * (arr.length - 1),
    i = Math.min(arr.length - 2, Math.floor(v)),
    u = v - i;
  const a = arr[Math.max(0, i - 1)],
    b = arr[i],
    c = arr[i + 1],
    d = arr[Math.min(arr.length - 1, i + 2)];
  return [0, 1].map(
    (k) =>
      0.5 *
      (2 * b[k] +
        (-a[k] + c[k]) * u +
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u +
        (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * u * u * u),
  );
}
function rib(arr, t, seed) {
  const p = curve(arr, t),
    n = fb(t * 13, seed * 0.37, seed) - 0.5;
  return [
    p[0] + n * 7 * Math.sin(t * PI),
    p[1] + (noise(t * 23, seed, 4) - 0.5) * 3 * Math.sin(t * PI),
  ];
}
function path(c, pts, close = false) {
  c.beginPath();
  c.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]);
  if (close) c.closePath();
}
function outline(ribs, seed) {
  const pts = [];
  for (let j = 0; j < ribs.length - 1; j++) {
    let a = ribs[j][0],
      b = ribs[j + 1][0];
    let num = Math.max(3, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
    for (let i = 0; i < num; i++) {
      let t = i / num;
      let d = (fb(t * 7, j * 2, seed) - 0.5) * 17 * Math.sin(t * PI);
      pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + d]);
    }
  }
  pts.push(ribs.at(-1)[0]);
  const ridgeEnd = pts.length - 1;
  for (let i = 1; i <= 80; i++) pts.push(rib(ribs.at(-1), i / 80, seed + 1));
  for (let j = ribs.length - 2; j >= 0; j--) pts.push(ribs[j].at(-1));
  for (let i = 79; i > 0; i--) pts.push(rib(ribs[0], i / 80, seed));
  return { contour: pts, ridgeEnd };
}
function dab(c, x, y, rx, ry, a, rot = 0) {
  if (a <= 0) return;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, ink(a));
  g.addColorStop(0.48, ink(a * 0.56));
  g.addColorStop(1, ink(0));
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
// A dry / wet brush mark with variable width, splayed bristles, and partially missing ink.
function stroke(c, pts, w, a, r, dry = 0.45) {
  if (pts.length < 2 || w < 0.08 || a <= 0) return;
  let side = [];
  for (let i = 0; i < pts.length; i++) {
    let p = pts[i],
      q = pts[Math.max(0, i - 1)],
      v = pts[Math.min(pts.length - 1, i + 1)],
      dx = v[0] - q[0],
      dy = v[1] - q[1],
      len = Math.hypot(dx, dy) || 1,
      t = i / (pts.length - 1),
      power = (0.16 + 0.84 * Math.sin(PI * Math.pow(t, 0.68))) * (0.7 + r() * 0.6);
    side.push([
      p[0] - (dy / len) * w * power * 0.5,
      p[1] + (dx / len) * w * power * 0.5,
      p[0] + (dy / len) * w * power * 0.5,
      p[1] - (dx / len) * w * power * 0.5,
    ]);
  }
  c.beginPath();
  c.moveTo(side[0][0], side[0][1]);
  for (let i = 1; i < side.length; i++) c.lineTo(side[i][0], side[i][1]);
  for (let i = side.length - 1; i >= 0; i--) c.lineTo(side[i][2], side[i][3]);
  c.closePath();
  c.fillStyle = ink(a * (1 - dry * 0.35));
  c.fill();
  if (w > 1.6 && dry > 0.48) {
    for (let j = 0; j < Math.min(4, Math.ceil(w)); j++) {
      // 侧毫沿法线分叉，在笔腹两侧自然断开。
      const offset = (r() - 0.5) * 1.65;
      const first = Math.floor(r() * pts.length * 0.43),
        end = Math.min(pts.length, first + 2 + Math.floor(r() * pts.length * 0.67));
      c.beginPath();
      for (let i = first; i < end; i++) {
        const [x, y] = pts[i];
        c.lineTo(x + (side[i][0] - x) * offset, y + (side[i][1] - y) * offset + (r() - 0.5) * 0.74);
      }
      c.lineWidth = 0.3 + r() * 0.65;
      c.strokeStyle = ink(a * (0.16 + r() * 0.42));
      c.stroke();
    }
  }
}
// 侧锋在一小段岩面上拖过。笔腹积墨，散毫成束，提笔时断开并露出底色。
// 沿笔路和法线直接送入同一路径，避免给每根毫单独配色和变换画布。
function scumble(c, x, y, dx, dy, width, tone, r) {
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length, ny = dx / length;
  const bend = width * (r() - 0.5) * 0.65;
  function mark(t, offset, move = false) {
    const d = offset + bend * (1 - Math.abs(2 * t - 1));
    const u = x + dx * t + nx * d, v = y + dy * t + ny * d;
    if (move) c.moveTo(u, v);
    else c.lineTo(u, v);
  }
  for (let pass = 0; pass < 2; pass++) {
    c.beginPath();
    const count = pass ? 6 + width * 0.82 : 4;
    for (let i = 0; i < count; i++) {
      const off = (r() - 0.5) * width;
      const start = r() * 0.82 - 0.09;
      const end = start + (pass ? 0.04 + r() ** 2 * 0.29 : 0.42 + r() * 0.33);
      const w = pass ? 0.55 + r() ** 2 * 2.57 : width * (0.12 + r() * 0.29);
      const middle = lerp(start, end, 0.37);
      const tail = off * 1.18 + (r() - 0.5) * w;
      mark(start, off, true);
      mark(middle, off - w * 0.54);
      mark(end, tail - w * 0.22);
      mark(lerp(middle, end, 0.32), off + w * 0.43);
      mark(start, off + w * 0.27);
      c.closePath();
    }
    c.fillStyle = ink(tone * (pass ? 0.95 : 0.39));
    c.fill();
  }
}

// 同一条断口既是迎光台面的下沿，也是背阴崖壁的起笔处。
// 先掩去后面的石纹，再从折角分出几块朝向不同的岩层。斜度由山肩决定。
function rockLedge(c, [lip, depth, weight, lean], r, distant) {
  const edge = [];
  for (let i = 1; i < lip.length; i++) {
    const [x, y] = lip[i - 1],
      [u, v] = lip[i];
    const n = Math.max(4, Math.ceil(Math.hypot(u - x, v - y) / 3));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      edge.push([lerp(x, u, t) + (r() - 0.5) * 2, lerp(y, v, t) + (r() - 0.5) * 3]);
    }
  }
  edge.push(lip.at(-1));
  const last = edge.length - 1;
  const point = (t) => edge[Math.round(clamp(t) * last)];
  const h = depth * (0.046 + r() * 0.087);
  const cap = edge.map(([x, y], i) => {
    const rise = h * Math.sin((PI * i) / last) * (0.7 + r() * 0.45);
    return [x - ((lean * rise) / depth) * 0.7, y - rise];
  });
  c.save();
  c.globalCompositeOperation = 'destination-out';
  path(c, edge.concat(cap.reverse()), true);
  c.fillStyle = ink(0.1 + weight * 0.41);
  c.fill();
  c.restore();
  for (let start = 0; start < last; ) {
    const end = Math.min(last, start + 4 + Math.floor(r() * 10));
    const u = (start + end) / 2 / last;
    const drop = depth * (0.42 + r() * 0.62) * Math.sin(PI * u) ** 0.47;
    const dx = drop * (lean / depth + (r() - 0.5) * 0.46);
    const [x, y] = point(u);
    const side = (t, offset = 0) => [x + dx * t + offset, y + drop * t];
    const split = (end - start) * (0.35 + r() * 0.6);
    const value = weight * (0.24 + r() * 0.6);
    const shadow = c.createLinearGradient(x, y, ...side(1));
    shadow.addColorStop(0, ink(value));
    shadow.addColorStop(0.34, ink(value * 0.7));
    shadow.addColorStop(1, ink(0));
    path(
      c,
      [
        ...edge.slice(start, end + 1),
        side(0.22, split),
        side(0.35, split * 0.44),
        side(0.62, split * 0.55),
        side(0.82, split * 0.32),
        side(0.75, -split * 0.76),
        side(0.56, -split),
        side(0.48, -split * 0.67),
        side(0.19, -split * 1.45),
      ],
      true,
    );
    c.fillStyle = shadow;
    c.fill();
    stroke(c, edge.slice(start, end + 1), 1 + r() * 3, weight * (0.28 + r() * 0.57), r, 0.62);
    if (!distant) {
      // 断面向下短劈，石台逆向横擦。只在石唇折角蘸浓墨。
      const [a, b] = edge[start], [u, v] = edge[end];
      scumble(c, x, y, dx, drop * 0.84, split * 2.8, 0.36 + value * 0.67, r);
      scumble(c, u, v - 1, a - u, b - v, 5.5, weight * 0.67, r);
      c.globalCompositeOperation = 'destination-out';
      scumble(c, a, b - h * 0.4, u - a, v - b, h * 0.72, weight * 0.64, r);
      c.globalCompositeOperation = 'source-over';
      stroke(c, cap.slice(last - end, last - start + 1), 1 + r() * 3, value * 0.68, r, 0.66);
      dab(c, x, y, split * 2, drop * 0.26, value * 0.38, -dx / drop);
    }
    start = end;
  }
}

function eraseMist(c, x, y, rx, ry, a, turn = 0) {
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.translate(x, y);
  c.rotate(turn);
  c.scale(rx, ry);
  let g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(0,0,0,${a})`);
  g.addColorStop(0.42, `rgba(0,0,0,${a * 0.76})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

// 云路沿山谷转向。每座近峰落笔前让后峰局部退入纸白，湿边留在谷底。
function valley(c, points, depth, seed) {
  const r = rng(seed);
  for (let i = 0; i < 15; i++) {
    const t = i / 15;
    const [x, y] = curve(points, t),
      [u, v] = curve(points, t + 0.04);
    const turn = Math.atan2(v - y, u - x);
    const w = depth * (1 + r() * 0.78),
      h = depth * (0.29 + r() * 0.54);
    const a = Math.sin(PI * t) ** 0.62;
    const lift = (noise(i * 0.63, seed) - 0.5) * depth * 1.26;
    eraseMist(c, x, y + lift, w, h, 0.19 * a, turn);
    dab(c, x, y + lift + h * 0.76, w * 0.75, h * 0.83, 0.029 * a, turn);
    for (let k = 0; k < 2; k++) {
      const px = x + (r() - 0.5) * w,
        py = y + lift + (r() - 0.5) * h * 1.65;
      dab(c, px, py + h * 0.72, 9 + r() * 25, 4 + r() * 11, 0.046 * a, turn * 0.5);
      eraseMist(c, px, py, 14 + r() * 35, 6 + r() * 15, 0.21 * a, turn * 0.5);
    }
    if (i % 2 === 0) eraseMist(c, x + 12, y + lift - h * 0.5, w * 0.73, h * 0.54, 0.18 * a, turn);
  }
}

// 各组控制点依次给出山脊、转折、入雾处的坐标。每行可有多处转折，末项是这条脊右侧的墨量。
// 左坡斜下，背光面集中在山头。峭壁从亮面折向石缝，给纸白留出完整的面。
const peaks = {
  // 谷口、偏锋与低鞍单独定势，避免将近山缩小后重复铺在右侧。
  pass: {
    seed: 376,
    weight: 0.75,
    ribs: [
      [-42, 444, -76, 473, -98, 529, 0.53],
      [41, 378, 17, 403, -34, 522, 0.7],
      [78, 363, 80, 391, 36, 538, 0.15],
      [97, 346, 119, 391, 111, 513, 0.54],
      [152, 332, 168, 371, 184, 547, 0.23],
      [189, 350, 206, 417, 252, 533, 0.8],
      [217, 397, 255, 428, 309, 532, 0.42],
      [260, 407, 291, 452, 351, 527, 0.43],
      [285, 429, 313, 478, 420, 508, 0],
    ],
    ledges: [
      [
        [
          [42, 403],
          [76, 378],
          [112, 380],
          [156, 351],
        ],
        64,
        0.75,
        -24,
      ],
    ],
  },
  bluff: {
    seed: 697,
    weight: 0.8,
    ribs: [
      [-68, 716, -72, 766, -90, 823, 0.34],
      [13, 676, -22, 722, -38, 806, 0.77],
      [53, 663, 47, 690, -20, 814, 0.84],
      [93, 622, 59, 683, 26, 832, 0.62],
      [132, 616, 139, 689, 112, 821, 0.15],
      [161, 633, 183, 689, 209, 814, 0.87],
      [191, 693, 212, 705, 296, 812, 0.41],
      [269, 750, 297, 777, 368, 810, 0.37],
      [349, 795, 391, 815, 442, 835, 0],
    ],
    ledges: [
      [
        [
          [2, 720],
          [44, 686],
          [60, 683],
          [98, 647],
          [140, 646],
        ],
        70,
        0.85,
        -43,
      ],
    ],
  },
  saddle: {
    seed: 893,
    weight: 0.83,
    ribs: [
      [-44, 307, -95, 337, -131, 362, 0.49],
      [38, 240, 20, 284, -43, 406, 0.46],
      [97, 228, 109, 271, 53, 427, 0.19],
      [141, 248, 157, 275, 187, 391, 0.78],
      [177, 232, 187, 280, 255, 417, 0.54],
      [222, 279, 256, 298, 297, 415, 0.61],
      [288, 294, 320, 363, 443, 416, 0],
    ],
    ledges: [],
  },
  high: {
    seed: 53,
    weight: 0.81,
    ribs: [
      [-20, 318, -50, 383, -76, 431, 0.42],
      [43, 275, 16, 322, -67, 419, 0.78],
      [80, 243, 61, 273, -17, 425, 0.96],
      [101, 232, 85, 266, 39, 410, 0.63],
      [135, 213, 119, 248, 111, 274, 91, 392, 0.37],
      [153, 223, 158, 259, 173, 397, 0.59],
      [167, 231, 176, 270, 196, 399, 0.26],
      [181, 255, 193, 288, 218, 404, 0.82],
      [201, 271, 212, 326, 247, 394, 0],
    ],
    ledges: [
      [
        [
          [30, 300],
          [75, 277],
          [92, 253],
          [119, 248],
        ],
        48,
        0.88,
        -35,
      ],
      [
        [
          [133, 217],
          [158, 228],
          [170, 249],
        ],
        62,
        0.64,
        11,
      ],
    ],
  },
  crest: {
    seed: 117,
    weight: 0.93,
    ribs: [
      [-16, 399, -45, 510, -65, 600, 0.55],
      [43, 377, 4, 445, -18, 560, 0.86],
      [89, 340, 75, 383, 34, 461, -24, 613, 0.98],
      [122, 351, 108, 406, 59, 458, -2, 611, 0.91],
      [146, 359, 119, 423, 42, 604, 0.56],
      [165, 365, 151, 431, 87, 592, 0.15],
      [178, 378, 189, 439, 189, 589, 0.68],
      [199, 390, 209, 430, 250, 567, 0.89],
      [214, 424, 233, 453, 282, 555, 0],
    ],
    ledges: [
      [
        [
          [0, 429],
          [30, 410],
          [44, 387],
          [82, 364],
          [118, 359],
        ],
        68,
        0.92,
        -46,
      ],
      [
        [
          [52, 464],
          [91, 433],
          [113, 402],
          [134, 397],
        ],
        95,
        0.72,
        -48,
      ],
      [
        [
          [149, 363],
          [166, 370],
          [181, 383],
        ],
        87,
        0.65,
        7,
      ],
    ],
  },
  wall: {
    seed: 233,
    weight: 0.93,
    ribs: [
      [54, 553, 17, 622, -34, 708, 0.41],
      [104, 510, 77, 560, 17, 703, 0.72],
      [148, 472, 108, 555, 48, 681, 0.97],
      [188, 466, 177, 503, 124, 716, 0.58],
      [212, 441, 212, 477, 187, 507, 138, 706, 0.82],
      [247, 443, 263, 471, 234, 508, 184, 739, 0.46],
      [269, 450, 271, 490, 288, 603, 293, 725, 0.12],
      [289, 454, 292, 509, 304, 548, 322, 720, 0.73],
      [301, 479, 316, 555, 339, 727, 0.49],
      [313, 541, 341, 576, 370, 730, 0.88],
      [346, 571, 358, 620, 393, 723, 0],
    ],
    ledges: [
      [
        [
          [117, 530],
          [141, 498],
          [185, 487],
          [224, 466],
          [259, 465],
        ],
        67,
        0.92,
        -38,
      ],
      [
        [
          [139, 557],
          [186, 522],
          [202, 510],
          [223, 515],
        ],
        78,
        0.75,
        -37,
      ],
      [
        [
          [160, 618],
          [191, 586],
          [194, 566],
          [226, 550],
          [241, 531],
        ],
        76,
        0.71,
        -25,
      ],
      [
        [
          [251, 449],
          [278, 453],
          [295, 464],
        ],
        85,
        0.79,
        13,
      ],
      [
        [
          [196, 586],
          [225, 560],
          [233, 522],
          [243, 512],
          [247, 489],
        ],
        87,
        0.87,
        -14,
      ],
      [
        [
          [245, 568],
          [277, 558],
          [290, 584],
          [299, 612],
        ],
        73,
        0.47,
        22,
      ],
    ],
  },
  spur: {
    seed: 317,
    weight: 0.85,
    ribs: [
      [-45, 669, -27, 710, -55, 831, 0.59],
      [33, 634, 13, 681, -44, 817, 0.68],
      [89, 611, 55, 657, 41, 713, -5, 820, 0.52],
      [109, 606, 103, 639, 117, 676, 82, 812, 0.84],
      [128, 622, 138, 663, 136, 680, 179, 820, 0.28],
      [144, 652, 162, 681, 208, 818, 0.87],
      [186, 670, 194, 706, 232, 818, 0.53],
      [198, 705, 211, 721, 244, 817, 0],
    ],
    ledges: [
      [[[1, 665], [42, 646], [69, 621], [94, 621]], 85, 0.62, -41],
      [[[91, 623], [110, 619], [126, 638]], 61, 0.86, 9],
      [[[46, 705], [77, 673], [100, 667], [140, 685], [151, 707]], 66, 0.64, -21],
      [[[139, 661], [158, 672], [182, 675], [196, 703]], 56, 0.83, 21],
    ],
  },
  near: {
    foreground: true,
    seed: 584,
    weight: 1,
    ribs: [
      [-40, 910, -54, 934, -65, 980, 0.06],
      [162, 804, 108, 822, 43, 967, 0.24],
      [210, 767, 191, 801, 125, 834, 77, 977, 0.65],
      [265, 750, 247, 773, 185, 822, 151, 976, 0.35],
      [307, 745, 271, 788, 249, 798, 216, 874, 185, 984, 0.45],
      [330, 734, 338, 761, 303, 791, 294, 847, 230, 986, 0.88],
      [349, 744, 347, 784, 337, 812, 328, 890, 284, 984, 0.47],
      [362, 754, 354, 782, 359, 806, 363, 869, 334, 972, 0.08],
      [381, 756, 384, 775, 390, 800, 405, 850, 400, 983, 0.84],
      [399, 813, 404, 831, 425, 871, 439, 978, 0.32],
      [419, 834, 450, 885, 462, 981, 0.61],
      [465, 850, 477, 883, 528, 969, 0.35],
      [488, 881, 520, 918, 563, 994, 0.43],
      [539, 918, 568, 944, 659, 985, 0.34],
      [633, 945, 676, 965, 742, 987, 0],
    ],
    // 横向的石板、断壁与斜向嵌入崖脚的石块分开定势。
    ledges: [
      [[[137, 823], [184, 798], [192, 787], [227, 778], [251, 777]], 41, 0.64, -36],
      [[[225, 783], [257, 773], [294, 766], [311, 758], [342, 756]], 53, 0.94, -25],
      [[[271, 804], [302, 791], [320, 792], [337, 778], [352, 777]], 51, 0.91, -17],
      [[[212, 857], [252, 839], [269, 823], [298, 819], [322, 807]], 58, 0.55, -24],
      [[[251, 871], [277, 847], [306, 840], [320, 827]], 66, 0.51, -32],
      [[[308, 860], [326, 837], [333, 813], [347, 806]], 73, 0.82, -11],
      [[[327, 746], [346, 751], [356, 759], [379, 760]], 64, 0.93, 8],
      [[[370, 780], [378, 776], [388, 801], [394, 802]], 53, 0.76, 4],
      [[[341, 916], [360, 871], [375, 864], [395, 834], [410, 829]], 67, 1, -8],
      [[[394, 842], [412, 834], [442, 841], [450, 850], [474, 860]], 73, 0.91, 32],
      [[[339, 909], [367, 885], [374, 863], [394, 852], [406, 852]], 60, 0.9, -13],
      [[[376, 899], [400, 876], [424, 867], [437, 888], [460, 883]], 62, 0.75, 13],
    ],
  },
};

// 岩脊围成的面在山肩弯折。暗面在沟底积墨，迎光的一侧只留淡染。
function face(g, a, b, shade, r, distant) {
  const at = (u, i) => [lerp(a[i][0], b[i][0], u), lerp(a[i][1], b[i][1], u)];
  const w = Math.max(10, Math.abs(a[16][0] - b[16][0]));
  const fold = 0.24 + r() * 0.55;
  const knee = 12 + Math.floor(r() * 15);
  const seam = a.map((_, i) =>
    at(
      fold + (i < knee ? i / knee : 1 - (i - knee) / (50 - knee)) * (0.49 - fold) + (r() - 0.5) * 0.08,
      i,
    ),
  );
  for (const [left, right, tone] of [
    [a, seam, 0.59],
    [seam, b, 0.34],
  ]) {
    const wash = g.createLinearGradient(...at(0.5, 0), ...at(0.5, 33 + Math.floor(fold * 13)));
    wash.addColorStop(0, ink(shade * tone));
    wash.addColorStop(0.53, ink(shade * tone * 0.79));
    wash.addColorStop(1, ink(shade * 0.09));
    path(g, left.concat(right.slice().reverse()), true);
    g.fillStyle = wash;
    g.fill();
  }
  const dark = shade > 0.54;
  // 宽湿笔在山肩下交错收束。
  for (let i = 0; i < (distant ? 4 : 7); i++) {
    const t = i < 2 ? 5 : 14 + Math.floor(r() * 24);
    const [x, y] = at(r(), t);
    const [u, v] = at(r() * 0.7, t + 9);
    const tilt = Math.atan2(v - y, u - x);
    dab(g, x, y, 27 + r() * 21, Math.min(34, w * 0.52 + 7), shade * (0.24 + 0.22 * r()), tilt);
  }
  // 从折脊引出侧锋，给下半段独立的皴点留一层相连的湿底。
  const foot = at(0.45, 35);
  const toe = at(0.35, 44);
  const tilt = Math.atan2(toe[1] - foot[1], toe[0] - foot[0]);
  dab(g, ...foot, 75, Math.min(52, 14 + w * 0.65), shade * 0.48, tilt);
  // 转折两侧的皴擦分组落笔。亮面只勾石筋。
  const count = distant ? 6 : dark ? 13 : 6;
  for (let i = 0; i < count; i++) {
    const t = i === 0 ? knee : Math.floor(r() * 38);
    const u = i % 3 === 0 ? fold : r() ** 2;
    const [x, y] = at(u, t), [ex, ey] = at(u, t + 7);
    const angle = Math.atan2(ey - y, ex - x);
    const cross = i % 3 === 1;
    const turn = angle + (r() - 0.5) * 0.49 + (cross ? 1.02 : 0);
    const steep = Math.abs(Math.cos(angle)) < 0.42;
    const length = cross ? 6 + r() * 15 : (steep ? 9 : 15) + r() * 25;
    const width = Math.min(23, w * (dark ? 0.52 : 0.27)) * (0.52 + r());
    const value = (dark ? 0.55 + shade * 0.46 : 0.14 + shade * 0.65) * (0.61 + r() * 0.39);
    const dx = Math.cos(turn) * length, dy = Math.sin(turn) * length;
    if (i % 3 === 0)
      dab(g, x, y, length * 1.35, width * 1.27, value * 0.47, angle);
    scumble(g, x, y, dx, dy, width, value, r);
    if (distant) continue;
    if (dark && i % 3 === 2) {
      g.globalCompositeOperation = 'destination-out';
      scumble(g, x + width * 0.43, y, dx, dy, width * 0.82, 0.47, r);
      g.globalCompositeOperation = 'source-over';
    }
    if (i % 2 === 0) {
      const kink = (r() - 0.5) * 6;
      const cut = [[x, y], [x + dx * 0.18 + kink, y + dy * 0.22],
        [x + dx * 0.4, y + dy * 0.36], [x + dx * 0.42 - kink, y + dy * 0.53],
        [x + dx, y + dy]];
      stroke(g, cut, 1.2 + r() * 3, value + 0.17, r, 0.68);
    }
  }
  for (const rail of [a, seam]) {
    const start = Math.floor(r() * 9);
    stroke(g, rail.slice(start, knee + 5), w * (0.11 + r() * 0.21), shade * 0.52, r, 0.55);
    stroke(g, rail.slice(knee - 3, knee + 13), 1 + r() * 3, shade * 0.68, r, 0.66);
  }
}

function rockDetails(g, rails, { seed, ribs, ledges }, distant) {
  // 沟底的行笔从山肩转向坡脚。尖折处留积墨，提笔后只续两三根细毫。
  const cracks = rng(seed + 198);
  for (let j = 1; j < rails.length - 1; j++) {
    const row = rails[j];
    const tone = Math.max(ribs[j - 1].at(-1), ribs[j].at(-1));
    for (let t = 4 + Math.floor(cracks() * 10); t < 38; t += 6 + Math.floor(cracks() * 8)) {
      const [x, y] = row[t], [u, v] = row[t + 8];
      const delta = (cracks() - 0.5) * 10;
      const pts = row.slice(t, t + 10).map(([a, b], i) => [
        a + delta + (cracks() - 0.5) * (i === 4 ? 11 : 3), b,
      ]);
      const load = tone * (0.57 + cracks() * 0.5) * (t > 27 ? 0.48 : 1);
      stroke(g, pts, 1 + cracks() * 2.6, load, cracks, 0.57);
      scumble(g, x + delta, y, u - x, v - y, 4 + cracks() * 8, load, cracks);
      if (!distant) {
        dab(g, x, y, 21, 7, load * 0.4, Math.atan2(v - y, u - x));
        scumble(g, x + delta, y, delta - 7, 5, 5, load, cracks);
      }
    }
  }
  // 受光的台面切入暗坡。只沿石唇的局部折线带出飞白。
  if (!distant) {
    for (const [lip, depth, weight] of ledges) {
      for (let i = 1; i < lip.length; i++) {
        const [x, y] = lip[i - 1], [u, v] = lip[i];
        if (u - x < 14 || v > y + 6) continue;
        g.globalCompositeOperation = 'destination-out';
        scumble(g, x, y - 2, u - x, v - y, depth * 0.16, 0.52, cracks);
        g.globalCompositeOperation = 'source-over';
        stroke(g, [[x, y], [(x + u) / 2, (y + v) / 2 + 1], [u, v]], 1.6, weight, cracks, 0.65);
      }
    }
  }
}

function lowerSlopes(g, rails, { seed, ribs }, distant) {
  // 宽侧锋横过相邻皴笔的尾梢，连成坡脚。
  const rub = rng(seed * 31);
  for (let j = 1; j < rails.length - 1; j++) {
    const tone = ribs[j].at(-1);
    if (tone < 0.2) continue;
    const row = rails[j];
    for (let n = 0; n < (distant ? 2 : 4); n++) {
      const t = 19 + Math.floor(rub() * 21);
      const [u, v] = row[t], [a, b] = row[t + 7];
      const dir = a > u ? 1 : -1;
      const dx = (a - u) * 0.58 + dir * (9 + rub() * 15);
      const dy = (b - v) * (0.12 + rub() * 0.58);
      const width = 14 + rub() * 17;
      const value = (0.26 + tone * 0.41) * (n === 0 ? 1 : 0.65);
      const x = u + (rub() - 0.5) * width;
      dab(g, x, v, width * 1.6, width, value * 0.48, Math.atan2(dy, dx));
      scumble(g, x, v, dx, dy, width, value, rub);
    }
  }
}

function mountain(c, g, peak, x = 0, y = 0, scale = 1, opacity = 1) {
  const { seed, weight, ribs, ledges, foreground } = peak;
  const r = rng(seed);
  const spine = ribs.map((row) =>
    Array.from({ length: (row.length - 1) / 2 }, (_, i) => [row[2 * i], row[2 * i + 1]]),
  );
  const { contour, ridgeEnd } = outline(spine, seed);
  const top = Math.min(...spine.map((p) => p[0][1])),
    base = Math.max(...spine.map((p) => p.at(-1)[1]));
  const left = Math.floor(Math.min(...contour.map((p) => p[0])) - 4);
  const right = Math.ceil(Math.max(...contour.map((p) => p[0])) + 4);
  const width = right - left,
    height = base - top + 15;
  // 只在当前峰的包围盒内叠染，避免为小山反复合成整幅画。
  if (width > g.canvas.width) g.canvas.width = width;
  if (height > g.canvas.height) g.canvas.height = height;
  g.clearRect(0, 0, width, height);
  g.save();
  g.translate(-left, 10 - top);
  // 先落笔，最后一次性按崖面裁剪，避免每一根细毫都参与复杂路径求交。
  g.fillStyle = ink(0.058);
  g.fillRect(left, top - 10, width, height);
  const rails = spine.map((points, j) =>
    Array.from({ length: 51 }, (_, i) => rib(points, i / 50, seed + j)),
  );
  for (let j = 0; j < rails.length - 1; j++) face(g, rails[j], rails[j + 1], ribs[j].at(-1), r, scale < 1);
  for (const ledge of ledges) rockLedge(g, ledge, r, scale < 1);
  lowerSlopes(g, rails, peak, scale < 1);
  rockDetails(g, rails, peak, scale < 1);
  // 脊线上有几处断崖，先点苔，再用重墨劈出短而斜的石隙。
  for (let j = 1; j < rails.length - 1; j++) {
    const row = rails[j];
    const [sx, sy] = row[0];
    const fissure = ribs[j].at(-1) > 0.4;
    if (scale === 1 && fissure) {
      // 湿墨团只在脊线弯折与崖顶聚集，断续的焦墨苔点压住石骨。
      for (const t of [1, 4 + Math.floor(r() * 22)]) {
        const [x, y] = row[t];
        dab(g, x, y, 15, 9, 0.46, r() - 0.5);
        for (let i = 0; i < 22; i++) {
          const u = (r() - 0.5) * 24,
            v = (r() - 0.5) * 10;
          g.beginPath();
          g.ellipse(
            x + u,
            y + v - u * 0.26,
            0.38 + r() ** 2 * 3,
            0.46 + r() * 1.46,
            r() - 0.8,
            0,
            2 * PI,
          );
          g.fillStyle = ink(0.25 + r() * 0.72);
          g.fill();
        }
      }
    }
    for (let k = 0; k < (scale < 1 ? 4 : 11); k++) {
      const t = Math.floor(r() ** 2 * (fissure ? 30 : 9));
      const [px, py] = row[t];
      const span = 3 + r() * 10,
        dx = (r() - 0.61) * span * 2,
        dy = (r() - 0.58) * span;
      const a = 0.28 + r() * 0.68;
      if (k % 4 === 0) {
        const [x1, y1] = row[t + 1],
          [x2, y2] = row[t + 3 + Math.floor(r() * 5)];
        stroke(
          g,
          [
            [px + dx, py + dy],
            [x1 + dx, y1 + dy],
            [x2 + dx * 0.58, y2],
          ],
          2 + r() * 6,
          a * 0.87,
          r,
          0.48,
        );
      } else {
        g.beginPath();
        g.ellipse(px + dx, py + dy, 0.8 + r() * 2.2, 0.42 + r() * 1.63, r() - 0.5, 0, PI * 2);
        g.fillStyle = ink(a);
        g.fill();
      }
    }
    if (fissure) dab(g, sx, sy + 11, 15, 28, 0.43, -0.2);
  }
  // 断续勾出崖顶，迎光一边随纸纹消失。
  for (let i = 0; i < contour.length - 5; i += 4 + Math.floor(r() * 8)) {
    if (contour[i][1] > base - 56 || (foreground && contour[i][0] < 140)) continue;
    stroke(
      g,
      contour.slice(i, i + 4 + Math.floor(r() * 11)),
      1.1 + 3 * r(),
      0.25 + 0.56 * r(),
      r,
      0.57,
    );
  }
  const mist = g.createLinearGradient(0, top, 0, base);
  mist.addColorStop(0, '#000');
  // 留足前壁的长度，只有远脊从半山开始退墨。
  mist.addColorStop(scale < 1 ? 0.4 : 0.57, '#000f');
  mist.addColorStop(0.81, foreground ? '#000e' : '#0009');
  mist.addColorStop(1, '#0000');
  g.save();
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = mist;
  path(g, contour, true);
  g.fill();
  g.restore();

  if (x > 0 || foreground) {
    const vanish = g.createLinearGradient(left, 0, foreground ? 190 : left + width * 0.32, 0);
    vanish.addColorStop(0, '#0000');
    vanish.addColorStop(0.5, '#0005');
    vanish.addColorStop(1, '#000');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = vanish;
    g.fillRect(left, top - 10, width, height);
  }
  g.restore();
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  // 让近峰遮住背后的山纹但在雾里交叠，不把纸白画死。
  if (x === 0) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    path(c, contour, true);
    c.fillStyle = mist;
    c.fill();
    c.restore();
  }
  c.globalAlpha = weight * opacity;
  c.drawImage(g.canvas, 0, 0, width, height, left, top - 10, width, height);

  // 破锋和苔点越出部分山肩，保留其余轮廓的虚边。只取脊顶，不沿坡脚描边。
  const moss = rng(seed + 931);
  for (let i = 1; i < ridgeEnd; i++) {
    const [u, v] = contour[i];
    if (v > top + (base - top) * 0.43 || moss() < 0.79) continue;
    if (foreground && u < 138) continue;
    const [a, b] = contour[i - 1];
    scumble(c, a, b + 1, (u - a) * 3, (v - b) * 3, 5, 0.53, moss);
    if (scale < 1 || Math.abs(v - b) > Math.abs(u - a) * 1.75) continue;
    for (let j = 0; j < 5; j++) {
      c.beginPath();
      c.ellipse(u + moss() * 10 - 5, v + moss() * 7 - 4,
        0.44 + moss() ** 2 * 2.3, 0.56 + moss() * 1.39, moss() - 0.5, 0, 2 * PI);
      c.fillStyle = ink(0.37 + moss() * 0.61);
      c.fill();
    }
  }
  c.restore();
}

// 淡墨远岸只有天际线与坡顶擦痕，山脚渐隐。
function distance(c, points, depth, tone, seed) {
  const r = rng(seed), grain = rng(seed + 32);
  const edge = [];
  for (let i = 0; i <= 240; i++) {
    const [x, y] = curve(points, i / 240);
    edge.push([x, y + (fb(i * 0.15, 0, seed) - 0.5) * 10]);
  }
  c.save();
  path(
    c,
    [
      ...edge,
      ...edge
        .slice()
        .reverse()
        .map(([x, y]) => [x, y + depth]),
    ],
    true,
  );
  c.clip();
  for (let i = 0; i < edge.length; i += 4) {
    const [x, y] = edge[i];
    const haze =
      tone *
      (0.61 + noise(x * 0.026, y * 0.018, seed) * 1.52) *
      smooth(i / 54) *
      smooth((edge.length - i) / 64);
    dab(c, x, y + 8, depth * 0.56, depth * (0.46 + r() * 0.34), haze * 0.21);
    const [u, v] = edge[Math.min(i + 8, edge.length - 1)];
    scumble(c, x, y, u - x + 6, v - y + 11, 17, haze * 1.43, grain);
    for (let k = 0; k < 3; k++) {
      const dx = r() * 43 - 17;
      dab(c, x + dx, y + r() * 23, 7 + r() * 21, 4 + r() * 16, haze * 0.35, (r() - 0.5) * 1.1);
    }
  }
  c.restore();
}

// 山松只向蒙版落墨。沿着枝轴挂芽，远树用湿点收束，近树才分出松针和树皮。
function pine(c, x, y, size, lean, seed, tone = 1) {
  const r = rng(seed + x * 13);
  const main = size > 0.9;
  const near = size > 0.5,
    far = size < 0.27 || tone < 0.51;
  c.save();
  c.translate(x, y);
  c.scale(size, main ? size * 0.87 : size);
  c.transform(1, 0, -lean, 1, 0, 0);
  c.globalAlpha = tone;
  c.lineCap = c.lineJoin = 'round';
  const twist = near ? 0.57 : r() * 1.5 - 0.75;
  const trunk = main ? [
    [0, 3], [4, -8], [6, -21], [21, -27], [27, -32], [24, -40], [16, -43], [15, -51], [17, -59],
  ] : [
    [0, 3],
    [7 * twist, -8],
    [9 * twist, -16],
    [24 * twist, -21],
    [28 * twist, -28],
    [24 * twist, -37],
    [12 * twist, -43],
    [15 * twist, -51],
    [10 * twist, -59],
  ];
  // 逐节收锋，留出肘部的飞白。根须顺石面斜下。
  function limb(nodes, w) {
    for (let j = 1; j < nodes.length; j++) {
      const [a, b] = nodes[j - 1],
        [u, v] = nodes[j];
      const weight = w * (1 - (0.78 * (j - 1)) / (nodes.length - 1));
      c.beginPath();
      c.moveTo(a, b);
      c.quadraticCurveTo((a + u) * 0.5 + r() * 5 - 2.5, (b + v) * 0.5 + r() * 5 - 2.5, u, v);
      c.strokeStyle = ink(0.9);
      c.lineWidth = weight;
      c.stroke();
      if (near && weight > 3) {
        c.globalCompositeOperation = 'destination-out';
        c.lineWidth = weight * (0.23 + r() * 0.28);
        c.strokeStyle = ink(0.45 + r() * 0.41);
        c.stroke();
        c.globalCompositeOperation = 'source-over';
        stroke(
          c,
          [
            [a + 1, b + 2],
            [a + weight * 0.47, b],
            [u + 1, v - 2],
          ],
          0.63 + r(),
          0.65,
          r,
          0.28,
        );
      }
    }
  }
  const stone = rng(seed * 43 + x);
  const needles = rng(seed * 29 + x);
  dab(c, -4, 4, 29, 10, 0.72, -0.19);
  if (!far) scumble(c, 8, 0, -37, 13, 11, 0.83, stone);
  limb(trunk, far ? 9 : 10);
  if (!far) {
    // 粗根贴着左斜的石层，右根绕过凸石，只让亮边露出石隙。
    limb([trunk[1], [1, -5], [-8, 0], [-11, 6], [-23, 9], [-36, 15]], 5.8);
    limb([[0, -4], [7, 2], [9, 9], [15, 11], [20, 18]], 4.7);
    limb([[-5, 1], [-4, 7], [-9, 14]], 3.2);
    c.globalCompositeOperation = 'destination-out';
    scumble(c, -26, 11, 39, -4, 6, 0.94, stone);
    c.globalCompositeOperation = 'source-over';
    scumble(c, -23, 14, 46, -6, 7, 0.92, stone);
    scumble(c, 12, 6, 9, 19, 8, 0.7, stone);
  }
  function spray(a, b, dir, width) {
    const tilt = dir * 0.43 + r() * 0.97 - 0.55;
    dab(c, a + tilt * 3, b - 3, width * 1.34, width * 0.58, 0.51, tilt * 0.57);
    if (far) {
      dab(c, a, b - 1, width * 1.53, 8, 0.56);
      stroke(
        c,
        [
          [a - width, b],
          [a - width * 0.36, b - 3],
          [a, b - 5],
          [a + width, b + tilt * 5],
        ],
        8,
        0.83,
        r,
        0.18,
      );
      return;
    }
    // 风口针叶成扇，枝腋稍重。补细碎点叶时不打乱树干与枝条的种子序列。
    for (let i = 0; i < (near ? 7 : 4); i++) {
      const spread = (needles() - 0.5) * width * 2.2;
      c.beginPath();
      c.ellipse(a + spread, b - needles() * 6 + tilt * spread * 0.38,
        0.8 + needles() * 2.6, 0.7 + needles() * 1.6, tilt * 0.6, 0, PI * 2);
      c.fillStyle = ink(0.33 + needles() * 0.61);
      c.fill();
    }
    // 每簇针叶从同一芽点攒出，枝端迎风，靠近枝腋处用浓墨。
    for (let j = 0; j < (near ? 2 : 1); j++) {
      c.beginPath();
      for (let i = 0; i < 12; i++) {
        const angle = tilt + (r() - 0.5) * 3.36;
        const l = width * (0.45 + r() * 0.84);
        const dx = Math.sin(angle) * l,
          dy = -Math.cos(angle) * l * (0.46 + r() * 0.33);
        c.moveTo(a, b);
        c.quadraticCurveTo(a + dx * 0.55, b + dy * 0.43 - 1, a + dx, b + dy);
      }
      c.strokeStyle = ink(0.46 + r() * 0.41);
      c.lineWidth = near ? 0.57 + r() * 0.67 : 1.74;
      c.stroke();
    }
  }
  const reach = main ? 0.96 : near ? 0.69 : 0.83 + r() * 0.39;
  const arms = far
    ? [
        [4, 57, 4],
        [5, -41, -1],
        [6, 30, 1],
        [8, -18, -2],
      ]
    : [
        [4, 75, main ? 9 : 14],
        [5, main ? -64 : -55, -1],
        [6, 42, 1],
        [7, -29, -5],
        [8, 19, -2],
      ];
  for (const [joint, span, sag] of arms) {
    const [u, v] = trunk[joint],
      dir = Math.sign(span);
    const length = span * reach * (0.8 + r() * 0.35);
    const drop = sag + r() * 10 - 5;
    const bough = [
      [u, v],
      [u + length * 0.21, v - 4],
      [u + length * 0.46, v + drop * 0.42 - 3],
      [u + length * 0.59, v + drop * 0.72],
      [u + length * 0.81, v + drop],
      [u + length, v + drop - 4],
    ];
    limb(bough, far ? 5 : 4.1);
    for (let i = 2; i < bough.length; i++) {
      if (i === 3 && !far && r() < 0.62) continue;
      const [a, b] = bough[i];
      const tx = a + dir * (r() * 9 - 3),
        ty = b - 3 - r() * 7;
      const bud = [tx, ty];
      limb([[a, b], [a + dir * 4, b - 3], bud], far ? 4 : 2.3);
      spray(tx, ty, dir, 8 + r() * 6);
      if (near) {
        const q = [tx + dir * (5 + r() * 7), ty + r() * 7 - 3];
        limb([bud, q], 1.3);
        spray(...q, dir, 5 + r() * 7);
        if (i === 4)
          limb(
            [
              [a, b],
              [a + dir * 6, b + 5],
              [a + dir * 14, b + 4],
              [a + dir * 17, b + 7],
            ],
            1.5,
          );
      }
    }
  }
  c.restore();
}

// 在最终合成的墨层上处理一次纸纹，避免给每座山单独读回整张画布。
function paper(c) {
  const pixels = c.getImageData(0, 0, AW, AH),
    d = pixels.data,
    src = d.slice();
  const fibers = new Float32Array(256 * 256);
  for (let i = 0; i < fibers.length; i++)
    fibers[i] = noise((i & 255) * 0.089, (i >> 8) * 0.096, 171) - 0.5;
  for (let y = 148; y < AH; y++) {
    for (let x = 0; x < AW; x++) {
      const i = 4 * (y * AW + x) + 3;
      if (!src[i]) continue;
      const fiber = hash(x, y, 83) - 0.5,
        wet = fibers[((y & 255) << 8) + (x & 255)];
      const a = Math.round(wet * 2.6 + fiber * 1.7),
        b = Math.round(fibers[(((y * 3) & 255) << 8) + ((x * 4) & 255)] * 2.9);
      const j = i + 4 * (clamp(a, -x, AW - 1 - x) + Math.min(b, AH - 1 - y) * AW);
      const pigment = src[i] * 0.81 + src[j] * 0.19;
      d[i] = pigment * (1.03 + fiber * 0.17 + wet * 0.48);
    }
  }
  c.putImageData(pixels, 0, 0);
}

export function paintMountain() {
  const layer = make(),
    c = layer.getContext('2d', { willReadFrequently: true });
  const g = make(1, 1).getContext('2d', { willReadFrequently: true });
  const trees = (rows) =>
    rows.forEach(([x, y, size, lean, opacity], i) => pine(c, x, y, size, lean, 113 + i, opacity));
  // 远景在中轴以前收住，避免题字和输入框后面出现深色块。
  distance(
    c,
    [
      [-22, 195],
      [32, 172],
      [82, 192],
      [143, 239],
      [224, 348],
      [294, 324],
      [402, 385],
      [479, 400],
    ],
    85,
    0.041,
    51,
  );
  distance(
    c,
    [
      [187, 546],
      [277, 505],
      [335, 519],
      [379, 549],
      [412, 535],
      [441, 556],
      [489, 569],
      [532, 622],
      [569, 636],
      [612, 629],
      [666, 617],
      [685, 604],
      [776, 635],
      [846, 653],
    ],
    70,
    0.039,
    37,
  );
  distance(
    c,
    [
      [454, 772],
      [553, 754],
      [651, 709],
      [742, 680],
      [792, 722],
      [826, 740],
      [851, 737],
      [896, 728],
      [930, 744],
      [1028, 771],
      [1103, 811],
    ],
    76,
    0.043,
    21,
  );
  distance(
    c,
    [
      [291, 849],
      [406, 822],
      [533, 794],
      [672, 853],
      [739, 862],
      [914, 919],
    ],
    83,
    0.054,
    67,
  );
  // 中景三道山脊错落，雾从岩肩后掠过。
  mountain(c, g, peaks.pass, 417, 414, 0.55, 0.81);
  mountain(c, g, peaks.bluff, 616, 287, 0.62, 0.76);
  mountain(c, g, peaks.saddle, 475, 676, 0.52, 0.7);
  trees([
    [468, 620, 0.33, -0.09, 0.34],
    [675, 680, 0.34, -0.13, 0.36],
    [701, 671, 0.15, -0.7, 0.34],
    [532, 803, 0.3, -0.11, 0.46],
    [602, 830, 0.24, -0.1, 0.39],
    [563, 805, 0.21, -0.13, 0.32],
    [815, 758, 0.25, -0.16, 0.22],
    [665, 857, 0.24, -0.14, 0.27],
  ]);
  valley(
    c,
    [
      [317, 703],
      [468, 686],
      [550, 720],
      [668, 770],
      [824, 748],
      [935, 789],
    ],
    23,
    905,
  );
  // 高峰藏在主峰之后。主峰明暗两面之间的松树只在崖肩露出。
  mountain(c, g, peaks.high);
  trees([
    [103, 238, 0.34, -0.46, 0.78],
    [134, 223, 0.32, -0.14, 0.71],
    [75, 257, 0.36, 0.02, 0.8],
    [187, 263, 0.29, 0.13, 0.65],
    [32, 290, 0.36, -0.07, 0.76],
  ]);
  valley(
    c,
    [
      [-41, 351],
      [54, 339],
      [136, 335],
      [229, 384],
      [342, 351],
      [475, 404],
    ],
    44,
    274,
  );
  mountain(c, g, peaks.crest);
  trees([
    [68, 362, 0.49, 0.26, 0.98],
    [112, 351, 0.44, 0.18, 0.93],
    [40, 383, 0.23, -0.56, 0.77],
    [148, 367, 0.22, 0.08, 0.84],
  ]);
  mountain(c, g, peaks.wall);
  trees([
    [234, 446, 0.69, -0.05, 1],
    [173, 476, 0.21, 0.03, 0.75],
    [281, 461, 0.16, 0.05, 0.79],
    [323, 560, 0.28, -0.18, 0.73],
  ]);
  valley(
    c,
    [
      [-13, 621],
      [102, 621],
      [177, 601],
      [255, 657],
      [390, 669],
      [504, 628],
    ],
    24,
    67,
  );
  mountain(c, g, peaks.spur);
  trees([
    [86, 617, 0.49, -0.05, 0.96],
    [126, 630, 0.42, 0.14, 0.76],
    [172, 673, 0.39, 0.17, 0.82],
    [194, 692, 0.29, 0.61, 0.75],
    [29, 647, 0.23, -0.4, 0.65],
  ]);
  valley(
    c,
    [
      [-64, 786],
      [37, 742],
      [116, 761],
      [190, 730],
      [263, 736],
      [330, 697],
    ],
    19,
    591,
  );
  mountain(c, g, peaks.near);
  trees([
    [342, 748, 1.04, 0.03, 1],
    [266, 754, 0.48, -0.04, 0.95],
    [214, 775, 0.37, -0.27, 0.86],
    [412, 843, 0.31, -0.56, 0.87],
    [564, 931, 0.41, -0.14, 0.42],
    [171, 802, 0.22, -0.1, 0.62],
  ]);
  // 近景只在画幅底边收笔，让主松下方的台面完整露出。
  eraseMist(c, 90, 923, 225, 111, 0.98, -0.29);
  eraseMist(c, 320, 966, 244, 65, 0.94, -0.08);
  eraseMist(c, 1030, 823, 269, 269, 0.97);
  paper(c);
  return layer;
}
