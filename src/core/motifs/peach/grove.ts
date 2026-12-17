import {
  dot,
  drag,
  line,
  path,
  fill,
  pool,
  random,
  type Ctx,
  type Paint,
  type Point,
  type Random,
} from './brush';
import { sprays } from './sprays';
export { hills } from './hills';

type Limb = [width: number, ...points: Point[]];
// 每根次枝从母枝的一个节上长出，坐标相对根颈。老枝压低，梢头再向上折。
const leaning: Limb[] = [
  [11, [0, 0], [4, -18], [17, -30], [22, -47], [43, -58], [57, -67], [79, -72], [94, -84], [101, -101]],
  [5, [17, -30], [17, -50], [7, -62], [4, -85], [-7, -97], [-11, -112]],
  [2.9, [7, -62], [-16, -68], [-27, -77], [-44, -75], [-59, -84]],
  [2.4, [4, -85], [19, -96], [22, -110], [34, -119]],
  [4.2, [43, -58], [55, -76], [55, -88], [69, -101], [70, -115]],
  [2.1, [55, -88], [43, -95], [39, -105]],
  [3.5, [57, -67], [78, -64], [102, -72], [122, -70], [145, -61], [163, -62], [182, -55]],
  [1.9, [122, -70], [131, -80], [155, -85]],
  [2, [145, -61], [154, -52], [165, -42]],
  [3.8, [22, -47], [42, -39], [58, -41], [74, -34], [91, -34], [115, -27], [135, -29]],
  [1.8, [91, -34], [104, -24], [119, -12]],
  [1.9, [78, -64], [86, -57], [101, -54], [111, -46]],
  [2.3, [42, -39], [54, -53], [65, -51]],
];
const spreading: Limb[] = [
  [
    10,
    [0, 0],
    [1, -14],
    [-7, -21],
    [-6, -31],
    [-19, -46],
    [-38, -51],
    [-52, -67],
    [-73, -70],
    [-90, -82],
  ],
  [3.2, [-19, -46], [-19, -61], [-32, -77], [-33, -92], [-46, -100]],
  [2, [-52, -67], [-51, -80], [-61, -93]],
  [2.8, [-38, -51], [-52, -46], [-70, -50], [-89, -47]],
  [6.2, [-6, -31], [8, -40], [15, -51], [38, -60], [48, -76], [66, -82], [75, -94]],
  [3.3, [15, -51], [13, -70], [22, -79], [24, -101], [18, -112]],
  [2, [13, -70], [1, -78], [-6, -93]],
  [3, [38, -60], [53, -54], [73, -62], [84, -59], [102, -65]],
  [1.6, [48, -76], [39, -83], [43, -97]],
  [2.7, [8, -40], [20, -35], [38, -42], [51, -39]],
  [1.8, [13, -70], [5, -65], [-9, -69]],
];
const rising: Limb[] = [
  [10, [0, 0], [-5, -16], [0, -27], [-8, -48], [-6, -62], [4, -75], [2, -94], [14, -107], [15, -126]],
  [3.9, [-6, -62], [-19, -72], [-27, -91], [-42, -98], [-48, -109]],
  [2.5, [2, -94], [-9, -107], [-10, -124], [-22, -135]],
  [5.4, [0, -27], [14, -43], [29, -51], [31, -65], [52, -83], [70, -86]],
  [2.6, [31, -65], [28, -77], [36, -98], [53, -108]],
  [2.1, [29, -51], [49, -47], [69, -56], [83, -54]],
  [5, [-5, -16], [-21, -36], [-42, -44], [-52, -57], [-77, -69], [-89, -67]],
  [2.8, [-42, -44], [-38, -63], [-49, -77], [-70, -80]],
  [2.2, [-52, -57], [-68, -53], [-86, -58]],
];
const arching: Limb[] = [
  [9, [0, 0], [5, -15], [2, -34], [13, -44], [16, -64], [34, -79], [39, -96], [49, -104]],
  [5, [2, -34], [-14, -53], [-35, -59], [-47, -69], [-65, -65], [-86, -74]],
  [2.1, [-35, -59], [-36, -77], [-46, -88]],
  [3, [-14, -53], [-16, -67], [-8, -77], [-10, -92], [-2, -102]],
  [3, [16, -64], [11, -82], [19, -96]],
  [4, [13, -44], [36, -52], [50, -50], [74, -64], [95, -62]],
  [2, [50, -50], [71, -46], [84, -39]],
];
const forms = [leaning, spreading, rising, arching];

function between([x, y]: Point, [u, v]: Point, t: number): Point {
  return [x + (u - x) * t, y + (v - y) * t];
}

// 从墨迹的中线取分叉点和花梗落点，弯曲的枝节也不脱开。
function along(points: Point[], t: number) {
  const k = t * (points.length - 1),
    i = Math.min(points.length - 2, Math.floor(k));
  return between(points[i], points[i + 1], k - i);
}

// 侧锋先写有宽度的树骨，再以断续的深墨和飞白刻节疤。
function branch(c: Ctx, p: Paint, r: Random, limb: Limb) {
  const [width, ...nodes] = limb;
  const spine: Point[] = [],
    top: Point[] = [],
    bottom: Point[] = [];
  const tone = p.dark ? p.edge : p.bark;
  for (let i = 1; i < nodes.length; i++) {
    const [x, y] = nodes[i - 1],
      [u, v] = nodes[i],
      dx = u - x,
      dy = v - y;
    const length = Math.hypot(dx, dy) || 1;
    const bow = (r() - 0.5) * length * 0.21;
    const steps = width > 3 ? 5 : 2;
    for (let k = 0; k < steps; k++) {
      const t = k / steps,
        h = (i - 1 + t) / (nodes.length - 1);
      const w = 0.26 + width * (1 - h) ** 1.55 * (0.32 + 0.28 * r());
      const j = 4 * t * (1 - t) * (bow + (r() - 0.5) * Math.min(1.7, w));
      const edge = (d: number): Point => [x + t * dx - (d * dy) / length, y + t * dy + (d * dx) / length];
      spine.push(edge(j));
      top.push(edge(j + w));
      bottom.push(edge(j - w * (0.6 + 0.45 * r())));
    }
  }
  spine.push(nodes[nodes.length - 1]);
  path(c, [...top, nodes[nodes.length - 1], ...bottom.reverse()]);
  fill(c, tone, width > 3 ? 0.84 : 0.78);
  if (width < 3) return spine;
  line(c, top, 0.88, p.ink, 0.53);
  for (let i = 1; i < nodes.length - 1; i++) {
    const [x, y] = nodes[i - 1],
      [u, v] = nodes[i];
    const w = width * (1 - i / nodes.length);
    drag(c, r, x, y, u - x, v - y, w * 1.28, p.ink, 0.65);
    if (w > 2) {
      drag(c, r, x, y, u - x, v - y, w, p.light, 0.74);
      dot(c, u, v, w * 0.4, w * 0.3, p.ink, 0.48, r() * 3);
    }
  }
  return spine;
}

export function orchard(c: Ctx, p: Paint) {
  const bloom = sprays(c, p);
  // 山脚的树只用几笔淡墨和细碎色点，不在村舍后面铺整层粉底。
  function distant(x: number, y: number, h: number, a: number, r: Random) {
    c.save();
    c.translate(x, y);
    c.globalAlpha *= a;
    const lean = (r() - 0.5) * h * 0.57;
    const haze = x < 830 || (x > 1340 && x < 1435);
    if (haze) {
      h *= 0.83;
      c.globalAlpha *= 0.75;
    }
    // 屋脊以上只露出半树，淡去坡后树根。把新笔触的随机数与整片林带的位置隔开。
    const high = x > 1175 && y < 705;
    const ink = random(Math.floor(x * 34));
    const fork: Point = [lean * 0.5, -h * (high ? 0.32 + ink() * 0.17 : 0.27)];
    const tone = p.dark ? p.light : p.bark;
    if (high) {
      if (y < 630) c.globalAlpha *= 0.82;
      c.lineCap = c.lineJoin = 'round';
      const base: Point = [lean * 0.24 + h * (ink() - 0.5) * 0.12, fork[1] + h * 0.17];
      const bend = between(base, fork, 0.56);
      bend[0] += (ink() - 0.5) * 6;
      line(c, [base, bend], h * 0.019, tone, 0.17);
      line(c, [bend, [bend[0] - 1, bend[1] - 2], fork], h * 0.027, tone, 0.48);
      // 树脚压在下一重花梢里，只在根颈留一小段断墨。
      pool(c, ...base, h * 0.61, h * 0.16, p.stone, 0.28, -0.14);
      drag(c, random(x | 0), base[0] - h * 0.25, base[1] + 2, h * 0.48, -3, h * 0.066, p.stone, 0.35);
    } else {
      line(
        c,
        [[0, 0], [lean * 0.21 + ink() * 5 - 2, -h * 0.12], fork, [lean, -h * 0.52]],
        h * 0.027,
        tone,
        0.84,
      );
    }
    for (const side of [-1, 1, 0]) {
      const end: Point = [
        lean + h * side * (0.34 + r() * 0.27),
        -h * (side ? 0.44 + r() * 0.29 : 0.61 + ink() * 0.28),
      ];
      const knee = between(fork, end, 0.48);
      knee[1] -= h * 0.09;
      let arm: Point[] | undefined;
      if (high) {
        // 在枝节错开转折，花梢沿中线抽出。
        const direction = side || (ink() < 0.5 ? -1 : 1);
        const joint = between(fork, knee, 0.37);
        joint[1] += h * (ink() - 0.4) * 0.15;
        knee[0] += direction * (ink() - 0.5) * h * 0.22;
        end[0] += side ? 0 : direction * h * 0.21;
        arm = branch(c, p, ink, [
          h * 0.021,
          fork,
          joint,
          knee,
          [knee[0] + direction * h * 0.1, knee[1] + ink() * 7 - 3],
          [end[0] - direction * h * 0.1, end[1] + ink() * 8],
          end,
        ]);
      } else {
        line(c, [fork, knee, [knee[0] + side * 6, knee[1] + ink() * 4 - 2], end], h * 0.017, tone, 0.82);
      }
      for (let j = 0; j < 3; j++) {
        const [u, v] = arm ? along(arm, 0.37 + j * 0.31) : between(knee, end, 0.28 + j * 0.36);
        const tx = u + (r() - 0.5) * h * 0.26,
          ty = v - r() * h * 0.17;
        if (arm) {
          const kink: Point = [(u + tx) / 2 + ink() * 5 - 2.5, (v + ty) / 2 - ink() * 2];
          line(c, [[u, v], kink, [tx, ty]], 0.75, tone, 0.67);
          const reach = h * (0.07 + ink() * 0.1) * (ink() < 0.5 ? -1 : 1);
          const tip: Point = [tx + reach, ty - h * ink() * 0.09];
          line(c, [[tx, ty], tip], 0.66, tone, 0.49);
          for (let k = 0; k < 4; k++) {
            const [bx, by] = between([tx, ty], tip, k / 3);
            bloom(
              bx,
              by + (k % 2 ? 1 : -1) * ink() * 2.4,
              2.5 + ink() * 2.8,
              ink() * 5,
              k === 3 ? 3 : ink() < 0.5 ? 1 : 0,
              ink,
            );
          }
        } else
          line(
            c,
            [
              [u, v],
              [tx, ty],
            ],
            0.75,
            p.bark,
            0.76,
          );
        if (j === 1) pool(c, tx, ty, h * 0.41, h * 0.26, p.petal, high ? 0.36 : 0.62);
        for (let k = 0; k < 9; k++) {
          const size = (0.011 + r() * 0.034) * h * (high ? 0.79 : 1);
          dot(
            c,
            tx + (r() - 0.5) * h * 0.31,
            ty + (r() - 0.5) * h * 0.23,
            size,
            size * 0.65,
            k % 4 ? p.petal : p.blush,
            0.4 + r() * 0.47,
            r() * 3,
          );
        }
      }
    }
    c.restore();
  }
  function tree(x: number, y: number, scale: number, form: number, flip: number, alpha: number) {
    const seed = 361 + x * 19,
      r = random(seed),
      bark = random(seed + 911);
    const near = scale >= 1.05;
    c.save();
    c.translate(x, y);
    c.scale(scale * flip, scale);
    c.globalAlpha *= alpha;
    c.lineJoin = c.lineCap = 'round';
    pool(c, 0, 1, 24, 5, p.stone, 0.36);
    const limbs = forms[form];
    const twigs: Point[][] = [];
    for (const limb of limbs) {
      const spine = branch(c, p, bark, limb);
      const [, ...nodes] = limb;
      // 只在末端几节抽新梢，分叉之间刻意空出一节老枝。
      let side = r() < 0.5 ? -1 : 1;
      for (let i = nodes.length - 1; i > Math.max(0, nodes.length - 4); i--) {
        if (i < nodes.length - 1 && r() < 0.29) continue;
        const [a, b] = nodes[i - 1],
          [u, v] = nodes[i];
        const start = along(spine, (i - 1 + 0.32 + r() * 0.61) / (nodes.length - 1));
        const turn = Math.atan2(v - b, u - a) + side * (0.41 + r() * 0.91);
        const length = 9 + r() * 18;
        const dx = Math.cos(turn) * length,
          dy = Math.sin(turn) * length - 6;
        const end: Point = [start[0] + dx, start[1] + dy];
        const knee = between(start, end, 0.57);
        knee[0] += r() * 6 - 3;
        twigs.push(branch(c, p, bark, [1.25, start, knee, end]));
        side *= -1;
      }
      const step = (spine.length - 1) / (nodes.length - 1);
      twigs.push(spine.slice(-2 * step - 1));
    }

    const flowers = random(seed + 154);
    for (const twig of twigs) {
      const a = twig[0],
        end = twig[twig.length - 1];
      const density = r();
      if (density < 0.07) continue;
      const count = density < 0.3 ? 2 : near ? 4 + Math.floor(r() * 4) : 4 + Math.floor(r() * 3);
      const tilt = Math.atan2(end[1] - a[1], end[0] - a[0]);
      const offset = r() * 0.4;
      for (let i = 0; i < count; i++) {
        const t = offset + ((1 - offset) * (i + r() * 0.6)) / count;
        const [u, v] = along(twig, t);
        const angle = tilt + (i % 2 ? -1 : 1) * (0.65 + r() * 1.32);
        const kind = i === count - 1 && r() < 0.65 ? 3 : r() < 0.49 ? 0 : r() < 0.54 ? 1 : 2;
        const radius =
          (near ? 4.95 : 4.66) * (1 + r() * 0.84) * (kind === 3 ? 0.53 : kind === 2 ? 0.84 : 1);
        const length = radius * (0.51 + r() * 0.98);
        const tx = u + Math.cos(angle) * length,
          ty = v + Math.sin(angle) * length;
        line(
          c,
          [
            [u, v],
            [tx, ty],
          ],
          0.76,
          p.sepal,
          0.57,
        );
        if (near && i === 0 && flowers() < 0.37) {
          dot(c, u + Math.cos(tilt) * 3, v + Math.sin(tilt) * 3, 4.8, 1.12, p.leaf, 0.76, tilt);
        }
        bloom(tx, ty, radius, angle + Math.PI * 0.5, kind, flowers);
      }
    }
    c.restore();
  }
  return {
    far() {
      const r = random(562);
      // 屋后成组的桃梢从屋脊和山脚之间露出。
      const ridge = random(916);
      for (const x of [964, 1008, 1093, 1131, 1184, 1224, 1283, 1308, 1351, 1396, 1488, 1545, 1630]) {
        distant(
          x,
          711 - (x - 964) * 0.17 + ridge() * 16,
          60 + ridge() * 38,
          0.31 + ridge() * 0.14,
          ridge,
        );
      }
      // 宽幅右坡的树脚会从前排树冠的空隙露出，低处以几株更淡的花枝承接。
      const lower = random(1386);
      for (const [x, y, h] of [
        [1719, 641, 54],
        [1758, 650, 65],
        [1790, 633, 54],
        [1824, 621, 60],
        [1867, 629, 68],
        [1907, 603, 45],
      ]) {
        distant(x, y, h, 0.23, lower);
      }
      for (let i = 0; i < 36; i++) {
        const x = 586 + r() * 1490;
        distant(
          x,
          756 - Math.max(0, x - 762) * 0.16 + r() * 17,
          36 + r() * 51,
          (x < 850 ? 0.19 : 0.27) + r() * 0.14,
          r,
        );
      }
    },
    *middle() {
      const r = random(126);
      for (const x of [
        635, 712, 796, 858, 899, 968, 1044, 1103, 1168, 1202, 1299, 1342, 1372, 1471, 1519, 1610, 1683,
        1754, 1828, 1970, 2094,
      ]) {
        distant(x, 750 - Math.max(0, x - 1080) * 0.102 + r() * 11, 42 + r() * 39, 0.26 + r() * 0.21, r);
      }
      yield;
      // 隔溪树群、村口、右岸、亭后的疏枝。先淡后浓，让门洞和树冠间的山色透出来。
      let n = 0;
      for (const [x, y, scale, form, flip, alpha] of [
        [780, 747, 0.48, 3, -1, 0.29],
        [876, 751, 0.62, 3, 1, 0.55],
        [939, 745, 0.85, 2, -1, 0.65],
        [1176, 742, 0.59, 3, -1, 0.59],
        [1226, 731, 0.58, 2, 1, 0.36],
        [1282, 743, 0.73, 1, 1, 0.73],
        [1491, 728, 0.72, 3, -1, 0.72],
        [1057, 760, 1.08, 1, 1, 0.91],
        [1650, 731, 1.33, 2, 1, 0.78],
        [1583, 733, 1.17, 3, -1, 0.9],
        [1780, 741, 1.03, 1, 1, 0.72],
        [1893, 744, 1.34, 2, -1, 0.86],
        [2021, 764, 1.26, 0, -1, 0.75],
        [130, 703, 0.85, 3, -1, 0.63],
        [243, 732, 0.94, 2, -1, 0.46],
        [281, 730, 1.14, 0, 1, 0.89],
      ] as const) {
        tree(x, y, scale, form, flip, alpha);
        if (++n % 3 === 0) yield;
      }
    },
  };
}
