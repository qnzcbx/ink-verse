import { lerp, randomFor, smooth } from '../../brushes/geometry.js';
import { fill, type Ctx, type Point } from '../peach/brush';
import { trace, type Paint } from './ink';

type Stroke = {
  knots: Point[];
  // 弧长比例、笔宽。每片叶分别安排按笔、翻腕、再按和收锋。
  pressure: Point[];
  tone: 'deep' | 'leaf' | 'veil' | 'dry';
  alpha: number;
  washTip?: boolean;
  split: number;
};

const strokes: Stroke[] = [
  // 石后只露半丛淡叶。
  {
    knots: [
      [-20, 768],
      [64, 647],
      [89, 525],
      [-12, 545],
    ],
    pressure: [
      [0, 4],
      [0.43, 12],
      [0.75, 3],
      [0.88, 7],
      [1, 0],
    ],
    tone: 'veil',
    alpha: 0.29,
    split: 0.41,
  },
  {
    knots: [
      [-14, 742],
      [-7, 634],
      [93, 486],
      [202, 583],
    ],
    pressure: [
      [0, 4],
      [0.28, 14],
      [0.62, 3],
      [0.81, 10],
      [1, 0],
    ],
    tone: 'veil',
    alpha: 0.38,
    split: 0.3,
  },
  {
    knots: [
      [-18, 756],
      [12, 682],
      [80, 589],
      [159, 671],
    ],
    pressure: [
      [0, 5],
      [0.37, 13],
      [0.71, 4],
      [1, 0],
    ],
    tone: 'leaf',
    alpha: 0.27,
    split: 0.68,
  },
  {
    knots: [
      [139, 820],
      [163, 717],
      [89, 650],
      [-19, 714],
    ],
    pressure: [
      [0, 3],
      [0.22, 2],
      [0.51, 10],
      [0.75, 3],
      [1, 0],
    ],
    tone: 'leaf',
    alpha: 0.56,
    split: 0.47,
  },
  // 腰间倒伏的一笔，以枯赭破开灰绿。
  {
    knots: [
      [144, 832],
      [205, 723],
      [336, 674],
      [442, 652],
      [535, 633],
      [605, 627],
      [696, 650],
    ],
    pressure: [
      [0, 3],
      [0.18, 12],
      [0.45, 4],
      [0.61, 1.7],
      [0.83, 8],
      [1, 0],
    ],
    tone: 'leaf',
    alpha: 0.51,
    split: 0.43,
  },
  {
    knots: [
      [155, 822],
      [231, 693],
      [442, 641],
      [555, 636],
    ],
    pressure: [
      [0, 3],
      [0.32, 3.1],
      [0.57, 1.2],
      [0.8, 3],
      [1, 0],
    ],
    tone: 'dry',
    alpha: 0.71,
    split: 0.28,
  },
  {
    knots: [
      [155, 838],
      [191, 692],
      [343, 715],
      [388, 736],
      [450, 766],
      [478, 817],
      [466, 875],
    ],
    pressure: [
      [0, 5],
      [0.17, 9],
      [0.47, 5],
      [0.6, 1.1],
      [0.79, 11],
      [0.9, 4],
      [1, 0],
    ],
    tone: 'veil',
    alpha: 0.5,
    split: 0.49,
  },
  {
    knots: [
      [153, 829],
      [196, 779],
      [195, 630],
      [338, 571],
      [447, 529],
      [610, 507],
      [666, 575],
    ],
    pressure: [
      [0, 4],
      [0.22, 12],
      [0.44, 2],
      [0.65, 15],
      [0.76, 3],
      [0.9, 3.5],
      [1, 0],
    ],
    tone: 'leaf',
    alpha: 0.78,
    split: 0.69,
  },
  // 立叶在中段折锋，两次提按后用笔尖带出细弧。
  {
    knots: [
      [143, 840],
      [134, 786],
      [159, 705],
      [130, 644],
      [110, 582],
      [137, 485],
      [190, 423],
      [239, 366],
      [340, 280],
      [406, 309],
    ],
    pressure: [
      [0, 3],
      [0.12, 6],
      [0.25, 1.6],
      [0.37, 15],
      [0.48, 6],
      [0.56, 2],
      [0.69, 10],
      [0.86, 3],
      [0.95, 1.4],
      [1, 0],
    ],
    tone: 'deep',
    alpha: 0.76,
    split: 0.49,
  },
  {
    knots: [
      [149, 839],
      [187, 730],
      [391, 645],
      [513, 530],
      [662, 441],
      [826, 429],
      [906, 510],
    ],
    pressure: [
      [0, 5],
      [0.19, 6],
      [0.28, 2],
      [0.42, 18],
      [0.58, 3],
      [0.69, 1.6],
      [0.81, 10],
      [0.94, 3],
      [1, 0],
    ],
    tone: 'leaf',
    alpha: 0.77,
    washTip: true,
    split: 0.43,
  },
  // 短弓叶切过上方的凤眼，末笔从下方穿入，掠水渐收。
  {
    knots: [
      [140, 836],
      [151, 731],
      [264, 585],
      [429, 608],
      [564, 625],
      [729, 716],
      [710, 839],
    ],
    pressure: [
      [0, 5],
      [0.15, 18],
      [0.34, 10],
      [0.49, 15],
      [0.61, 2],
      [0.76, 12],
      [0.86, 7],
      [0.95, 2.5],
      [1, 0],
    ],
    tone: 'deep',
    alpha: 0.96,
    split: 0.44,
  },
  {
    knots: [
      [145, 840],
      [199, 709],
      [314, 764],
      [494, 716],
      [655, 677],
      [900, 646],
      [1064, 715],
      [1121, 738],
      [1161, 776],
      [1172, 813],
    ],
    pressure: [
      [0, 6],
      [0.12, 10],
      [0.23, 1.6],
      [0.39, 21],
      [0.52, 8],
      [0.63, 2],
      [0.75, 17],
      [0.88, 7],
      [0.96, 1.4],
      [1, 0],
    ],
    tone: 'deep',
    alpha: 0.87,
    split: 0.49,
  },
  {
    knots: [
      [140, 841],
      [124, 784],
      [136, 758],
      [113, 720],
    ],
    pressure: [
      [0, 3],
      [0.26, 8],
      [0.67, 2.3],
      [1, 0],
    ],
    tone: 'deep',
    alpha: 0.87,
    split: 0.19,
  },
  {
    knots: [
      [153, 834],
      [165, 806],
      [207, 782],
      [230, 783],
    ],
    pressure: [
      [0, 4],
      [0.38, 7],
      [0.71, 3],
      [1, 0],
    ],
    tone: 'deep',
    alpha: 0.97,
    split: 0.52,
  },
  {
    knots: [
      [151, 832],
      [155, 782],
      [197, 748],
      [236, 722],
    ],
    pressure: [
      [0, 3],
      [0.24, 6],
      [0.63, 3.4],
      [1, 0],
    ],
    tone: 'leaf',
    alpha: 0.91,
    split: 0.34,
  },
];

function sketch({ knots, pressure, tone, alpha, washTip, split }: Stroke, index: number) {
  const r = randomFor('orchid:blade:' + index);
  const axis = trace(knots, 3.6);
  const n = axis.length;
  let length = 0;
  const distance = axis.map(([x, y], i) => {
    if (i) length += Math.hypot(x - axis[i - 1][0], y - axis[i - 1][1]);
    return length;
  });
  let k = 1,
    wobble = 0;
  const spine = axis.map(([x, y], i) => {
    const t = distance[i] / length;
    while (t > pressure[k][0]) k++;
    const [a, w] = pressure[k - 1],
      [b, v] = pressure[k];
    const s = (t - a) / (b - a);
    const width = lerp(w, v, k === pressure.length - 1 ? s : 0.58 * s + 0.42 * smooth(s));
    const [x0, y0] = axis[Math.max(0, i - 1)],
      [x1, y1] = axis[Math.min(n - 1, i + 1)];
    const angle = Math.atan2(y1 - y0, x1 - x0);
    const nx = -Math.sin(angle),
      ny = Math.cos(angle);
    wobble = 0.77 * wobble + (r() - 0.5) * 0.42;
    // 干处笔毫分束。偏移与宽度都留在笔路坐标内，风过时随该段一同弯曲。
    const dry = Math.max(0, 1 - Math.abs(t - split) * 11);
    return {
      x: x + nx * wobble,
      y: y + ny * wobble,
      nx,
      ny,
      t,
      dry,
      w: width * (0.94 + 0.12 * r()),
      flex: t * t * (0.48 + 0.52 * Math.min(1, length / 480)),
    };
  });
  const fiber = (offset: number, radius: number, opacity: number) => {
    let drift = 0;
    const bands = spine.map(({ w, dry, t }) => {
      drift = drift * 0.72 + (r() - 0.5) * 0.024;
      const mid = w * (offset + drift);
      const half = w * radius * (0.8 + 0.38 * r()) * (1 - dry * (0.36 + r() * 0.6));
      // 湿笔的细锋在最后一段逐渐消失。
      const hair = radius > 0.2 ? 0.27 * Math.min(1, (1 - t) * 22) : 0;
      return [mid + Math.max(0, half) + hair, mid - Math.max(0, half) - hair];
    });
    return { opacity, bands };
  };
  const strands = [fiber(0, 0.43, 0.54), fiber(-0.19, 0.28, 0.43), fiber(0.26, 0.22, 0.38)];
  for (let i = 0; i < 7; i++)
    strands.push(fiber((i - 3) * 0.16, 0.032 + 0.058 * r(), 0.19 + 0.21 * r()));
  // 提锋处只留几束枯毫，笔腹断续露出细小的纸隙。
  for (const strand of strands.slice(3)) {
    let gap = 0;
    for (let i = 0; i < n; i++) {
      if (r() < 0.06) gap = 1 + Math.floor(6 * r());
      if (gap-- > 0) strand.bands[i][0] = strand.bands[i][1];
    }
  }
  const lag = 0.24 + r() * 0.47 + 0.42 * Math.min(1, length / 800);
  return { spine, strands, tone, alpha, washTip, lag, tilt: Math.sin(index * 1.7) * 0.29 };
}

// 阵风之间静歇。每笔的迟滞沿弧长连续增加。
export function wind(t: number) {
  const wave = (start: number, duration: number) => {
    const u = (t - start) / duration;
    return smooth(u / 0.44) - smooth((u - 0.44) / 0.56);
  };
  return (
    wave(0.55, 4.35) -
    0.21 * wave(4.32, 2.65) +
    0.39 * wave(7.35, 3.1) -
    0.78 * wave(11.41, 4.65) +
    0.18 * wave(15.45, 2.37)
  );
}

export const leaves = () => strokes.map(sketch);
type Leaf = ReturnType<typeof sketch>;
type Touch = { at: number; t: number; dx: number; dy: number };

export function pen(c: Ctx, p: Paint, leaf: Leaf) {
  const { spine, strands, tone, alpha, lag, tilt } = leaf;
  const x = new Float32Array(spine.length),
    y = new Float32Array(spine.length);
  // 弧叶提至留白处渐转淡墨。色带沿笔路两处采样点铺开，随叶身一起移动。
  const washStart = spine.findIndex((a) => a.t >= 0.57);
  const washEnd = spine.findIndex((a) => a.t >= 0.79);
  let touch: Touch | undefined;
  function draw(time: number, ms: number, still: boolean) {
    if (still || (touch && (ms < touch.at || ms - touch.at > 2100))) touch = undefined;
    const age = touch ? (ms - touch.at) / 2100 : 0;
    const impulse = smooth(age / 0.16) * (1 - smooth((age - 0.16) / 0.84));
    for (let i = 0; i < spine.length; i++) {
      const a = spine[i];
      const breeze = wind(time - a.t * lag) * a.flex;
      const local = touch ? impulse * a.t * Math.exp(-6 * (a.t - touch.t) ** 2) : 0;
      x[i] = a.x + breeze * (9 + 7 * Math.abs(a.nx)) + (touch?.dx ?? 0) * local;
      y[i] = a.y + breeze * (tilt * 10 - 9 * a.ny * a.ny) + (touch?.dy ?? 0) * local;
    }
    let pigment: string | CanvasGradient = p[tone];
    if (leaf.washTip) {
      pigment = c.createLinearGradient(x[washStart], y[washStart], x[washEnd], y[washEnd]);
      pigment.addColorStop(0, p[tone]);
      pigment.addColorStop(1, p[tone] + '38');
    }
    for (const [k, { opacity, bands }] of strands.entries()) {
      c.beginPath();
      for (let side = 0; side < 2; side++) {
        for (let j = 0; j < spine.length; j++) {
          const i = side ? spine.length - 1 - j : j;
          const d = bands[i][side];
          c.lineTo(x[i] + spine[i].nx * d, y[i] + spine[i].ny * d);
        }
      }
      c.fillStyle = k === 5 && tone === 'deep' ? p.leaf : pigment;
      c.globalAlpha = alpha * opacity;
      c.fill();
    }
    c.globalAlpha = 1;
  }
  function disturb(u: number, v: number, dx: number, dy: number, ms: number) {
    let nearest = 29,
      t = 0;
    for (let i = 0; i < spine.length; i++) {
      const d = Math.hypot(x[i] - u, y[i] - v);
      if (d < nearest) {
        t = spine[i].t;
        nearest = d;
      }
    }
    if (t < 0.08) return false;
    if (!touch) {
      const force = ((1 - nearest / 42) * 21) / Math.max(6, Math.hypot(dx, dy));
      touch = { at: ms, t, dx: dx * force, dy: dy * force };
    }
    return true;
  }
  function covers(u: number, v: number) {
    return spine.some(
      ({ w }, i) => Math.abs(u - x[i]) < w * 0.6 + 3 && Math.abs(v - y[i]) < w * 0.6 + 3,
    );
  }
  return {
    draw,
    disturb,
    covers,
    get active() {
      return !!touch;
    },
  };
}
