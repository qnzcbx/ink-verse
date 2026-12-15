import { noise, randomFor, lerp, PI, smooth } from '../brushes/geometry.js';
import { surface } from '../runtime/surface';
import { feet, hocks, standingPose, flightPose } from './craneMotion';
import { Ink, spine, type Context, type Point, type Node, type Paint } from '../brushes/pineInk';

// 先画背枝，再以近枝遮住接笔处。树根和鹤足在同一条石台基线上。
const pineH = 651;
function pine(p: Ink) {
  const y = pineH;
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

function crag(p: Ink, edge: Point[], depth: number, slant: number, feather = 0) {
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
  const face = new Path2D();
  for (const q of rim) face.lineTo(...q);
  face.lineTo(rim.at(-1)![0] + slant, top + depth);
  face.lineTo(rim[0][0] + slant, top + depth);
  face.closePath();
  if (feather > 0) {
    // 仅在下层石面的底色上沿左侧闭合线的法向退墨，不擦除后面的石壁和远山。
    const [x, y] = rim[0];
    const width = Math.ceil(rim.at(-1)![0] + slant - x);
    const scale = c.getTransform().a;
    const sheet = surface(null, { W: width, H: depth, dpr: scale });
    const wash = sheet.getContext('2d')!;
    wash.translate(-x, -top);
    wash.fillStyle = g;
    wash.fill(face);
    const slope = slant / (top + depth - y);
    const dx = feather / (1 + slope * slope);
    const fade = wash.createLinearGradient(x, y, x + dx, y - slope * dx);
    fade.addColorStop(0, '#0000');
    fade.addColorStop(0.5, '#0008');
    fade.addColorStop(1, '#000');
    wash.globalCompositeOperation = 'destination-in';
    wash.fillStyle = fade;
    wash.fillRect(x, top, width, depth);
    c.globalAlpha = 0.94;
    c.drawImage(sheet, x, top, width, depth);
    sheet.width = sheet.height = 0;
  } else {
    c.fillStyle = g;
    c.globalAlpha = 0.94;
    c.fill(face);
  }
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

function cliff(p: Ink, feather: number) {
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
    feather,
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
    [a, b] = pose.nape,
    [m1x, m1y] = pose.mid1,
    [m2x, m2y] = pose.mid2;
  const dark = '#222326',
    grey = p.dark ? '#8d9696' : '#b2a188';
  // 以连续脊线展开颈背和喉侧。扭颈时黑喉与白项随朝向(facing)绕颈柱连贯翻转，保证左右来回一致。
  const { back, nest, facing, front } = pose;
  const raw = spine([
    [319, -190, 29 + 1.5 * nest],
    [m1x, m1y, 19 + 1.5 * nest],
    [m2x, m2y, 15 + 1.2 * nest],
    [a, b, 13 + 0.8 * nest],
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
  const tone = c.createLinearGradient(0, -225 + 6 * nest, 0, -190);
  tone.addColorStop(0, p.paper);
  tone.addColorStop(1, p.paper + '00');
  ribbon(-0.52, 0.53, tone, 1);
  // 白项外缘淡墨勾边随转颈在左/右项背之间平滑过渡
  const leftRim = 0.5 * (1 + facing);
  const rightRim = 0.5 * (1 - facing);
  if (leftRim > 0.02) ribbon(-0.52, -0.455, grey, 0.4 * leftRim);
  if (rightRim > 0.02) ribbon(0.455, 0.52, grey, 0.4 * rightRim);
  // 黑颈羽带中心随 facing 在 [-0.215,0.43] <-> [-0.43,0.215] 对称滚转，正面(facing=0)居中对称；
  // 渐变起点在静立时严格保持 (310,-255)，扭颈/埋羽时跟随头颈延展。
  const track = Math.max(back, nest);
  const black = c.createLinearGradient(lerp(310, x, track), lerp(-255, y, track), 329 - 6 * nest, -194);
  black.addColorStop(0, dark);
  black.addColorStop(0.75, p.dark ? '#374145' : '#393731');
  black.addColorStop(1, grey + '00');
  const bandCenter = 0.1075 * facing;
  const bandLo = bandCenter - 0.3225;
  const bandHi = bandCenter + 0.3225;
  ribbon(bandLo, bandHi, black, 1);
  for (let j = 0; j < 30; j++) {
    const i = 2 + (j % (sides.length - 3));
    const edge = j % 2 ? bandHi - 0.02 : bandLo + 0.015;
    const q = sides[i](edge),
      r = sides[Math.max(0, i - 5)](edge + 0.05 * Math.sin(j));
    p.flick(...q, r[0] - q[0], r[1] - q[1], 0.42, 0.83, j % 3 ? dark : p.paper, 0.38);
  }
  for (let j = 0; j < 27; j++) {
    const dx = p.range(-5, 5);
    p.flick(
      m1x + dx,
      m1y - 4,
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
  const f2 = front * front;
  const absF = Math.abs(facing);
  p.dot(-1.2 * facing, -0.1, 8.6 + 3.6 * facing * facing, 7, dark, 0.99, -0.41 * facing);
  p.flick(-15 * facing, 7, 20 * facing, -14, -7 * facing, 3.7, p.paper, 0.91 * absF);
  for (let i = 0; i < 12; i++) {
    const ox = -12 + p.range(-1, 1);
    const oy = 0.8 + p.range(-0.7, 1);
    const len = p.range(12, 18);
    const w = p.range(1, 4);
    if (absF > 0.04)
      p.flick(ox * facing, oy, len * facing, -7, -4 * facing, w, i % 4 ? '#b33423' : '#8a2c24', 0.57 * absF);
  }
  p.dot(-4 * facing, -5, 6 - 1.1 * f2, 2.2 + 0.45 * f2, '#ac3020', 0.93, -0.27 * facing);
  // 3D 水平扫转长喙：静立 [45,-19]，经正面(facing=0)柔和透视收短至 [0,7.5]，左转完全镜像对称。
  const tip: Point = [45 * facing, -19 * facing * facing + 7.5 * f2];
  const uBase: Point = [6 * facing - 2.1 * f2, -3 + 1.5 * f2];
  const lBase: Point = [11 * facing + 2.1 * f2, 1 - 2.5 * f2];
  const open = 1 - 0.96 * pose.blink;
  const drawEye = (side: number) => {
    const ez = 4 * front + side * 5 * facing;
    if (ez <= 0.1) return;
    const vis = smooth(ez / 2.6);
    const ex = 4 * facing - side * 4.5 * front;
    const scaleX = Math.min(1, 0.42 + 0.58 * (ez / 4.5));
    const look = absF > 0.05 ? facing : -side * 0.25;
    p.dot(ex, -2, 2 * scaleX, 1.87 * open, '#b28448', vis);
    p.dot(ex + 0.3 * look, -2, 1.36 * scaleX, 1.41 * open, dark, vis);
    p.dot(ex + 0.7 * look, -2.5, 0.47 * scaleX, 0.47 * open, p.paper, open * vis);
  };
  // 远侧眼在刚露头时绘于喙底之后，避免穿帮；主视眼绘于喙之后，与静立原版层级一致。
  const farSide = facing >= 0 ? -1 : 1;
  const nearSide = -farSide;
  drawEye(farSide);
  p.line([uBase, tip, lBase], 0.86, p.bark, 1);
  p.wash('#ad8755', 1);
  p.line([[8 * facing, -1], tip], 0.92, dark, 0.92);
  drawEye(nearSide);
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

export interface PineCraneLayout {
  s: number;
  pineX: number;
  pineY: number;
  pineS: number;
  pineH: typeof pineH;
  rockFeather: number;
  rockX: number;
  rockY: number;
  rockS: number;
  craneX: number;
  craneY: number;
  craneS: number;
  rangeX: number;
  rangeW: number;
  flightX: number;
  flightY: number;
  flightS: number;
  flightRoom: number;
}

// 静态树稿、松针和指针逆变换共用画稿原点。
export function pineTop(layout: PineCraneLayout) {
  return layout.pineY - layout.pineH * layout.pineS;
}

export function pineCraneLayout(w: number, h: number): PineCraneLayout {
  const aspect = w / Math.max(1, h);
  const crop = smooth((h / Math.max(1, w) - 0.59) / 0.69);
  const origS = Math.min(w / 413, h / lerp(930, 816, crop));
  const origFoot = h - lerp(273, 165, crop) * origS;
  const origHorizon = Math.max(w, 1530 * origS);
  const deskCenter = origHorizon * 0.667;
  const deskRoom = Math.min(196 * origS, w - deskCenter - 60 * origS);
  const deskAlt = h * (0.657 + 0.11 * smooth((530 - h) / 100));

  // 桌面与手机横屏（aspect >= 1.35）完全沿用原版构图与比例。
  const port = smooth((1.35 - aspect) / (1.35 - 0.45));
  if (port <= 0) {
    return {
      s: origS,
      pineX: 0,
      pineY: origFoot,
      pineS: origS,
      pineH,
      rockFeather: 0,
      rockX: 0,
      rockY: origFoot,
      rockS: origS,
      craneX: 0,
      craneY: origFoot,
      craneS: origS,
      rangeX: 0,
      rangeW: origHorizon,
      flightX: deskCenter,
      flightY: deskAlt,
      flightS: origS,
      flightRoom: deskRoom,
    };
  }

  // 平板竖屏作为桌面到手机的过渡；手机竖屏进一步释放右侧远山与中央留白。
  const mob = smooth((0.88 - aspect) / (0.88 - 0.45));
  const farBlend = smooth((1.35 - aspect) / (1.35 - 0.8));

  // 1. 立鹤：取消窄屏额外放大（手机端约为原尺寸 68%~75%），身体中心（x=257）居容器 30%~34%。
  const targetCraneS = Math.min(w / 590, h / 1100);
  const craneS = lerp(origS, targetCraneS, port);
  const targetCraneCx = w * lerp(0.29, 0.335, mob);
  const craneX = lerp(0, targetCraneCx - 257 * craneS, port);
  const footY = lerp(origFoot, h * lerp(0.775, 0.805, mob), port);

  // 2. 近景岩石：与立鹤站立台面（x≈257, y=0）严格绑定，适度收敛右侧岩石占比以露出远山。
  const rockS = craneS * lerp(1, 0.94, port);
  const craneFootWorldX = craneX + 257 * craneS;
  const rockX = lerp(0, craneFootWorldX - 262 * rockS, port);
  const rockY = footY;

  // 以根部为锚点等比取景。竖屏允许树冠和部分根系自然出画。
  const targetPineS = Math.min(h / 760, w / 345);
  const pineS = lerp(origS, targetPineS, port);
  const pineX = -lerp(86, 121, mob) * pineS * port;
  const pineY = footY;

  // 4. 远山：独立控制横向取景范围，将中右谷口与右侧青绿群峰自然引入画面右下方。
  const targetRangeW = Math.max(w * lerp(1.26, 1.5, mob), 580);
  const targetRangeX = w - targetRangeW * 0.99;
  const rangeW = lerp(origHorizon, targetRangeW, farBlend);
  const rangeX = lerp(0, targetRangeX, farBlend);

  // 5. 飞鹤：独立分配右侧远山谷口上方的活动空间。
  const flightS = lerp(origS, craneS * 0.74, port);
  const flightX = lerp(deskCenter, w * lerp(0.74, 0.77, mob), farBlend);
  const flightY = lerp(deskAlt, h * lerp(0.615, 0.625, mob), farBlend);
  const targetRoom = Math.min(115 * flightS, Math.max(24, w * 0.22));
  const flightRoom = lerp(Math.max(0, deskRoom), targetRoom, farBlend);

  return {
    s: craneS,
    pineX,
    pineY,
    pineS,
    pineH,
    rockFeather: 85 * port,
    rockX,
    rockY,
    rockS,
    craneX,
    craneY: footY,
    craneS,
    rangeX,
    rangeW,
    flightX,
    flightY,
    flightS,
    flightRoom,
  };
}

// 雾沿谷地成带，三种尺度的墨粒控制边缘的浓淡。低分辨率底稿只生成一次。
export function paintPineCrane(c: Context, w: number, h: number, dark: boolean) {
  const layout = pineCraneLayout(w, h);
  c.save();
  c.translate(layout.rangeX, 0);
  ranges(new Ink(c, dark, 'cloud-peaks'), layout.rangeW, h);
  c.restore();

  c.save();
  c.translate(layout.rockX, layout.rockY);
  c.scale(layout.rockS, layout.rockS);
  cliff(new Ink(c, dark, 'cliff'), layout.rockFeather);
  c.restore();

  c.save();
  // 与 pineTop 等价。保持底稿的变换顺序，避免桌面端子像素舍入变化。
  c.translate(layout.pineX, layout.pineY);
  c.scale(layout.pineS, layout.pineS);
  c.translate(0, -layout.pineH);
  const tree = new Ink(c, dark, 'old-pine');
  pine(tree);
  c.restore();

  c.save();
  c.translate(layout.craneX, layout.craneY);
  c.scale(layout.craneS, layout.craneS);
  legs(new Ink(c, dark, 'white-crane'));
  c.restore();

  return {
    layout,
    tips: tree.tips.filter((q) => {
      const sx = layout.pineX + q.x * layout.pineS;
      return sx > -120 && sx < w + 40;
    }),
  };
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
  // 埋头入羽时重心随颈回缩自然微沉、略倾，躯干与头颈协同呼吸。
  const sink = pose.inhale + 2.1 * pose.settle;
  if (pose.settle > 1e-4) {
    c.translate(268, -120 + sink);
    c.rotate(-0.02 * pose.settle);
    c.translate(-268, 120);
  } else {
    c.translate(0, pose.inhale);
  }
  c.globalAlpha = 1;
  c.drawImage(layers.body, 138, -220, 230, 182);
  craneHead(new Ink(c, dark, 'crown'), pose);
  // 近翼随肩关节柔和微抬以留出羽隙，幅度克制自然，避免尾羽生硬掀翻。
  c.globalAlpha = 1;
  c.translate(307, -179 - 2.6 * pose.wing);
  c.rotate(0.115 * pose.wing);
  c.translate(-307, 179);
  c.save();
  c.translate(245, -161);
  c.rotate(0.052 * pose.flightLift);
  c.translate(-245, 161);
  c.drawImage(layers.flights, 138, -220, 230, 182);
  c.restore();
  c.drawImage(layers.wing, 138, -220, 230, 182);
  c.restore();
}
