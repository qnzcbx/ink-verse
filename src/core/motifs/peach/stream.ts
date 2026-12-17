import {
  dot,
  drag,
  fill,
  line,
  path,
  pool,
  random,
  sheet,
  tau,
  type Ctx,
  type Paint,
  type Point,
  type Random,
} from './brush';
import { terrace } from './terrace';
import { petal } from './flower';

// World-space shoreline shared by the water wash, static floating petals and contact tests.
const bank: Point[] = [
  [0, 855],
  [320, 831],
  [516, 808],
  [749, 786],
  [878, 790],
  [1130, 797],
  [1333, 781],
  [1452, 783],
  [1553, 797],
  [1731, 812],
  [1990, 787],
  [2180, 790],
];
export function shore(x: number) {
  for (let i = 1; i < bank.length; i++) {
    const [a, b] = bank[i - 1],
      [u, v] = bank[i];
    if (x <= u) return b + ((v - b) * (x - a)) / (u - a);
  }
  return 941;
}
type Stone = [number, number, number, number];
const stones: Stone[] = [
  [980, 800, 53, 15],
  [1267, 817, 101, 25],
  [1483, 804, 43, 13],
  [1734, 847, 75, 34],
  [1892, 827, 62, 27],
  [740, 852, 98, 57],
  [874, 850, 28, 10],
  [908, 851, 16, 5],
  [130, 774, 159, 107],
  [288, 825, 111, 109],
  [96, 835, 130, 126],
  [453, 882, 110, 90],
  [233, 901, 118, 143],
  [592, 920, 64, 26],
  [34, 960, 239, 226],
  [1344, 996, 184, 127],
  [1902, 1003, 186, 136],
];
function outline([x, y, w, h]: Stone, i: number) {
  const r = random(617 + 712 * i),
    points: Point[] = [];
  const peak = 0.23 + 0.49 * r();
  let n = 0;
  for (let j = 0; j <= 56; j++) {
    const t = j / 56,
      m = (t - peak) / (t < peak ? peak : 1 - peak);
    const rise = (1 - Math.abs(m) ** 1.8) ** 0.57;
    n = n * 0.76 + (r() - 0.5) * 0.079;
    points.push([x - w + 2 * w * t, y - h * rise * (1 + n + 0.075 * Math.sin(14 * t + i))]);
  }
  return points;
}
// Preserve the indices as brush seeds and keep the bank reflections stable.
const shallows = [0, 1, 2, 3, 4, 5, 6, 7];
const foreground = [13, 15, 16];
const inStream = [...shallows, ...foreground];
const edges = stones.map(outline);
export function onWater(x: number, y: number, pad = 0) {
  if (x < 0 || x > 2180 || y < shore(x) + pad || y > 941 || x < 330 + pad) return false;
  if (x < 660 + pad && y < 878 + pad) return false; // shallow lip above the riffle
  if (x < 554 + pad && y < 887 + pad) return false; // ledge and chips at the waterline
  for (const i of inStream) {
    const [u, v, w] = stones[i];
    if (Math.abs(x - u) > w + pad || y > v + pad + 4) continue;
    const idx = Math.max(0, Math.min(56, Math.round(((x - u + w) * 28) / w)));
    const span = Math.ceil((pad * 28) / w) + 1;
    for (let j = Math.max(0, idx - span); j <= Math.min(56, idx + span); j++)
      if (y >= edges[i][j][1] - pad) return false;
  }
  return true;
}
function rock(out: Ctx, p: Paint, i: number, c: Ctx) {
  const [x, y, w, h] = stones[i],
    ridge = edges[i],
    r = random(894 + i * 300);
  const left = x - w - 4,
    top = y - h * 1.3 - 8;
  const width = w * 2 + 8,
    height = Math.ceil(h * 1.3 + 19);
  c.clearRect(0, 0, width, height);
  c.save();
  c.translate(-left, -top);
  pool(out, x, y, w * 1.2, h * 0.28, p.stone, 0.49);
  c.beginPath();
  c.rect(left, top, width, height);
  fill(c, p.light, 0.91);
  const tint = c.createLinearGradient(x - w * 0.42, y - h, x, y);
  tint.addColorStop(0, p.stone + '38');
  tint.addColorStop(0.64, p.stone + 'b8');
  tint.addColorStop(1, p.stone + 'c1');
  fill(c, tint, 0.91);
  for (let j = 0; j < 12; j++) {
    const [u, v] = ridge[3 + Math.floor(r() * 50)];
    const dx = (r() - 0.32) * w * 0.64,
      dy = h * (0.33 + r() * 0.74);
    const k = 0.08 * w + r() * w * 0.17;
    const a = u + r() * 10 - 5,
      b = v + r() * h * 0.56;
    path(c, [
      [a - k, b - k * 0.23],
      [a, b],
      [a + dx * 0.43, b + dy * 0.24],
      [a + dx * 0.35, b + dy * 0.38],
      [a + dx + k * 0.6, b + dy],
      [a + dx - k * 0.62, b + dy * 0.84],
      [a - k * 0.63, b + k * 0.13],
    ]);
    fill(c, j % 3 ? p.stone : p.ink, 0.13 + r() * 0.37);
    pool(c, a, b, k * 1.84, k * 1.1, j % 2 ? p.light : p.ink, 0.42);
    drag(c, r, a - k, b, k * 1.6, -k * 0.27, k * 0.38, p.light, 0.93);
    drag(c, r, a, b, dx * 0.7, dy * 0.56, k * 0.98, j % 3 ? p.ink : p.light, 0.41);
    line(
      c,
      [
        [a, b],
        [a + dx * 0.25 - 2, b + dy * 0.28],
        [a + dx * 0.61, b + dy * 0.58],
      ],
      0.47 + r() * 1.83,
      p.ink,
      0.37,
    );
  }
  for (let j = 0; j < 180; j++) {
    const a = x + w * (r() * 2 - 1),
      b = y - r() * h;
    dot(
      c,
      a,
      b,
      0.53 + r() ** 2 * 3,
      0.5 + r() ** 2 * 2,
      j % 3 ? p.light : p.ink,
      0.16 + r() * 0.52,
      r() * 3,
    );
  }
  c.globalCompositeOperation = 'destination-in';
  const foot: Point[] = [];
  for (let k = 0; k <= 44; k++)
    foot.push([x + w - (w * k) / 22, y + Math.sin(i + k * 0.58) * 1.7 + r() * 3 - 1.5]);
  path(c, ridge.concat(foot));
  fill(c, p.ink);
  c.restore();
  out.save();
  out.globalAlpha = h < 30 ? 0.64 : 0.94;
  out.drawImage(c.canvas, 0, 0, width, height, left, top, width, height);
  out.restore();
  for (let j = 1; j < 53; j += 3 + Math.floor(r() * 8)) {
    line(out, ridge.slice(j, j + 6), 0.62 + r() * 1.7, p.ink, 0.55);
    const [a, b] = ridge[j];
    if (h > 35)
      for (let k = 0; k < 9; k++)
        dot(out, a + r() * 17 - 8, b + r() * 7 - 2, 0.54 + r() * 2, 0.52 + r() * 1.84, p.moss, 0.67);
  }
  if (y > 789 && x > 180)
    for (let j = 0; j < 7; j++) {
      const a = x + r() * w * 2 - w * 1.54,
        b = y + r() * 8 - 4;
      drag(out, r, a, b, w * 0.81, 1, 3, p.white, 0.96);
    }
}
function grass(c: Ctx, p: Paint, r: Random, x: number, y: number, size: number) {
  for (let i = 0; i < 12; i++) {
    const dx = (r() - 0.5) * size * 2.7,
      dy = (0.18 + r() * 0.73) * size;
    const base = x + r() * 10 - 5;
    c.beginPath();
    c.moveTo(base, y);
    c.quadraticCurveTo(x + dx * 0.47, y - dy * 1.69, x + dx, y - dy * 0.67);
    c.quadraticCurveTo(x + dx * 0.48, y - dy * 1.58, base + 1, y);
    fill(c, i % 2 ? p.moss : p.leaf, 0.42 + r() * 0.4);
  }
}

function water(out: Ctx, p: Paint, r: Random) {
  const c = sheet(2180, 165);
  c.translate(0, -776);
  for (let i = 0; i < 210; i++) {
    const x = 230 + r() * 1950,
      y = 777 + r() * 185;
    pool(c, x, y, 42 + r() * 162, 6 + r() * 42, p.water, 0.08 + r() * 0.23);
  }
  for (let j = 0; j < 390; j++) {
    const x = 250 + r() * 1930,
      y = 779 + r() * 178;
    const w = 11 + r() ** 2 * 133;
    drag(c, r, x, y, w, r() * 3 - 1.5, 1 + r() * 3.3, j % 3 ? p.white : p.stone, 0.26 + r() * 0.45);
    if (j % 4 === 0)
      line(
        c,
        [
          [x, y],
          [x + w * 0.37, y + 1],
          [x + w, y - 0.2],
        ],
        0.25 + r(),
        p.white,
        0.65,
      );
  }
  for (const [x, y, w, h] of stones) {
    pool(c, x, y + 5, w * 1.2, 22, p.ink, 0.21);
    for (let k = 0; k < 15; k++)
      drag(c, r, x - w * r(), y + r() * h * 0.6, w * r(), 1, 2.5, p.stone, 0.3);
  }
  c.globalCompositeOperation = 'destination-in';
  path(c, [...bank, [2180, 942], [0, 942]]);
  fill(c, p.ink);
  out.drawImage(c.canvas, 0, 776);
}

// 石隙的浅水先摊平，越过高低不同的唇口后收束下坠，在水脚翻成碎白。
function riffle(c: Ctx, p: Paint) {
  const r = random(4273);
  c.save();
  c.lineCap = 'round';
  const white = p.white;
  const shadow = p.dark ? p.ink : p.stone;
  // 上游浅滩。草根旁的暗笔与断开的反光把水面接到石沿。
  for (const [x, y, w] of [
    [548, 817, 9],
    [615, 820, 15],
    [636, 823, 6],
    [579, 815, 5],
  ]) {
    pool(c, x, y + 2, w * 1.7, 4, shadow, 0.68);
    for (let i = 0; i < 12; i++) {
      const u = x + (r() - 0.5) * w * 1.7;
      dot(c, u, y - r() * 2, 1 + r() * 3, r() * 2.7, p.stone, 0.83, r() * 0.5);
      drag(c, r, u - 3, y - 2, 6, 0, 2, p.light, 0.83);
    }
  }
  for (let i = 0; i < 24; i++) {
    const x = 542 + r() * 90,
      y = 813 + r() * 13;
    drag(c, r, x, y, 5 + r() * 37, r() * 2, 1 + r() * 3, white, 0.67);
  }
  // 湿岩的折面从白练之间透出，保留两岸已有石形。
  for (const [x, y, w, h] of [
    [538, 832, 30, 30],
    [562, 827, 51, 34],
    [603, 825, 38, 30],
    [632, 826, 27, 25],
  ]) {
    const crest: Point[] = [
      [x - 6, y + 5],
      [x, y + 1],
      [x + w * 0.34, y - 1],
      [x + w * 0.6, y + 1],
      [x + w * 0.88, y + 4],
    ];
    path(c, [...crest, [x + w + 6, y + h], [x + 7, y + h]]);
    fill(c, p.stone, p.dark ? 0.51 : 0.68);
    line(c, crest, 2, p.light, 0.82);
    for (let j = 0; j < 12; j++) {
      const a = x + r() * w * 0.75,
        b = y + r() * h * 0.51;
      drag(c, r, a, b, 6 + r() * 7, h * 0.5, 5 + r() * 8, j % 4 ? p.ink : p.light, 0.52);
    }
  }
  for (const [x, y, w, dx, h] of [
    [537, 831, 7, 15, 34],
    [548, 829, 19, 22, 36],
    [572, 827, 8, 21, 33],
    [590, 824, 28, 21, 34],
    [617, 824, 8, 17, 35],
    [632, 825, 12, 20, 31],
    [647, 826, 9, 16, 28],
  ]) {
    // 同一股水的边缘不平行。横向初速与重力分别决定弧线的两轴。
    const arc = (k: number, t: number): Point => [
      x + k * w + (dx - w * k * 0.13) * t + Math.sin(t * 3.1 + k * 2) * 1.5,
      y + h * t * t + Math.sin(k * 4 + 1.3 * x) * 1.4 + t * 2 * k,
    ];
    const trace = (k: number, start: number, end: number) =>
      Array.from({ length: 12 }, (_, i): Point => {
        const t = start + ((end - start) * i) / 11;
        const [u, v] = arc(k, t);
        return [u + (r() - 0.5) * 1.6, v + (r() - 0.5) * 1.1];
      });
    path(c, [...trace(0, 0, 1), ...trace(1, 1, 0)]);
    fill(c, white, p.dark ? 0.44 : 0.76);
    for (let i = 0; i < w * 1.14; i++) {
      const k = r() * 1.26 - 0.12,
        start = r() ** 2 * 0.61;
      const a = trace(k, start, Math.min(1, start + 0.27 + r() * 0.86));
      line(
        c,
        a,
        0.38 + r() * 1.67,
        i % 5 ? white : shadow,
        i % 5 ? 0.36 + r() * 0.53 : 0.14 + r() * 0.17,
      );
    }
    const [u, v] = arc(0.5, 1);
    pool(c, u, v, w + 13, 7 + r() * 4, white, 0.91);
    for (let j = 0; j < 34; j++) {
      const a = u + (r() - 0.5) * (w + 18),
        b = v + r() * 5 - r() ** 4 * 15;
      dot(c, a, b, 0.43 + r() * 2.1, 0.38 + r() * 1.15, white, 0.45 + r() * 0.5, r() - 0.5);
    }
  }
  // 水脚的泡沫向两侧散开，再顺下游的浅石绕回去。
  for (const [x, y, w] of [
    [515, 875, 83],
    [543, 870, 119],
    [600, 864, 126],
    [628, 869, 86],
    [556, 877, 112],
    [663, 857, 97],
    [450, 891, 111],
    [615, 885, 141],
  ]) {
    for (let j = 0; j < 9; j++) {
      const u = x + r() * w * 0.65,
        v = y + r() * 6 - 3;
      drag(
        c,
        r,
        u,
        v,
        (0.15 + 0.42 * r()) * w,
        -1.7 + r() * 2,
        1 + r() * 3.5,
        j % 5 ? white : shadow,
        0.72,
      );
    }
  }
  for (const [x, y, w, h, from, to] of [
    [569, 884, 92, 9, 3, 5.4],
    [624, 887, 120, 11, 4.1, 6.8],
    [580, 893, 108, 10, 1.85, 3.6],
    [608, 892, 88, 10, -0.19, 1.21],
    [629, 884, 82, 6, 5.35, 6.88],
  ]) {
    for (let t = from; t < to; t += 0.13 + r() * 0.27) {
      const pts: Point[] = [];
      for (let i = 0; i < 7; i++) {
        const a = t + i * 0.039;
        pts.push([x + w * Math.cos(a), y + h * Math.sin(a) + r() * 0.8]);
      }
      line(c, pts, r() * 1.6 + 0.42, white, 0.43 + r() * 0.5);
      if (t < 3) drag(c, r, ...pts[0], r() * 23 - 10, 1, 3, white, 0.63);
    }
  }
  c.restore();
}

export function* stream(c: Ctx, p: Paint) {
  const r = random(8503);
  water(c, p, r);
  yield;
  // Low grassy banks and the path through the gate break up the horizontal shoreline.
  for (let i = 0; i < 172; i++) {
    const x = r() * 2160,
      base = shore(x);
    const slope = x < 600 ? 705 : x < 1040 ? 752 : x < 1500 ? 744 : 722;
    const y = slope + r() * (base - slope - 13);
    pool(c, x, y, 46 + r() * 97, 10 + r() * 31, i % 3 ? p.light : p.moss, 0.15 + r() * 0.23, -0.08);
    drag(c, r, x, y, 30 + r() * 62, -4, 10, p.stone, 0.29);
  }
  for (const [x, y, w] of [
    [202, 730, 300],
    [991, 757, 145],
    [1250, 751, 134],
    [1740, 718, 300],
    [2043, 749, 206],
  ]) {
    for (let j = 0; j < 48; j++) {
      const a = x + (r() - 0.5) * w * 2,
        b = y - (a - x) * 0.13 + r() * 19;
      pool(c, a, b, 35 + r() * 52, 21, p.moss, 0.085, -0.19);
      drag(c, r, a, b, 20, -6, 9, p.stone, 0.41);
    }
  }
  for (let i = 0; i < 80; i++) {
    const x = r() * 2100;
    grass(c, p, r, x, shore(x) - r() * 14, 3 + r() * 8);
  }
  for (let j = 0; j < 9; j++) {
    const y = 720 + j * 7;
    drag(c, r, 1377 - j * 2, y, 36 - j * 1.7, 1, 9, p.light, 0.86);
  }
  const tile = sheet(400, 280);
  yield;
  // Only the isolated channel stones use the small rounded stone brush.
  for (const i of shallows) rock(c, p, i, tile);
  yield;
  yield* terrace(c, p);
  riffle(c, p);
  for (const i of foreground) rock(c, p, i, tile);
  for (const [x, y, h] of [
    [548, 817, 54],
    [615, 821, 41],
    [1150, 949, 76],
    [1437, 902, 38],
    [1286, 789, 24],
    [402, 792, 27],
    [355, 804, 30],
  ])
    grass(c, p, r, x, y, h);
  // 固定 V1.2 第一枚浮瓣落笔时的随机状态，使水口的笔数与花瓣解耦。
  const petals = random(-1780793011);
  for (const [x, y, l] of [
    [355, 906, 20],
    [433, 889, 19],
    [480, 916, 24],
    [573, 885, 19],
    [805, 887, 25],
    [1034, 840, 16],
    [1064, 883, 23],
    [1224, 854, 18],
    [849, 808, 12],
    [1421, 844, 12],
    [992, 927, 18],
  ]) {
    if (!onWater(x, y, 3)) continue;
    pool(c, x, y + 5, l * 0.76, 4, p.blush, 0.31);
    c.save();
    c.translate(x - l * 0.5, y);
    c.rotate(-0.15 + petals() * 0.23);
    c.scale(l, l * 0.38);
    c.rotate(-tau / 4);
    petal(c, p, petals, 0.72);
    c.restore();
  }
}
