import { noise, TAU } from '../../brushes/geometry.js';
import { stroke } from '../geese/ink';
import { dot, drag, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
import { stamp, trace, type Paint } from './ink';

export function hills(p: Paint) {
  return stamp('mist', [0, 0, 680, 205], (c, r) => {
    for (const layer of [0, 1]) {
      const ridge: Point[] = [];
      for (let x = 0; x <= 680; x++) {
        const crest = (center: number, width: number) => Math.exp(-(((x - center) / width) ** 2));
        const y = layer ? 164 - 49 * crest(242, 114) - 64 * crest(389, 115)
          : 101 - 38 * crest(115, 86) - 34 * crest(20, 190);
        ridge.push([x, y + 14 * (noise(x / 45, layer, 4) - 0.5) + 5 * noise(x / 7, 0, 21) + 3 * r()]);
      }
      c.save();
      path(c, [...ridge, [681, 205], [0, 205]]);
      c.clip();
      // 后山的脚在前山肩上方收尽；坡面分段积墨，山口留出纸色。
      const g = c.createLinearGradient(0, layer ? 95 : 46, 0, layer ? 192 : 124);
      g.addColorStop(0, p.mist);
      g.addColorStop(0.44, p.mist + '85');
      g.addColorStop(1, p.mist + '00');
      fill(c, g, layer ? 0.12 : 0.105);
      const slopes = layer
        ? [[56, 169, 85, 22, 0.065, -0.09], [164, 151, 91, 39, 0.13, -0.29],
          [239, 121, 76, 44, 0.19, -0.36], [280, 145, 69, 40, 0.065, -0.53],
          [350, 111, 87, 39, 0.15, -0.23],
          [414, 120, 73, 53, 0.11, 0.41], [488, 152, 91, 27, 0.09, 0.28]]
        : [[36, 74, 149, 57, 0.07, -0.14], [124, 54, 107, 56, 0.09, 0.2],
          [217, 93, 105, 29, 0.06, 0.19], [390, 104, 210, 20, 0.05, 0.01]];
      for (const [x, y, w, h, alpha, turn] of slopes) {
        pool(c, x, y, w, h, p.mist, alpha, turn);
        for (let i = 0; i < 32; i++) {
          const dx = (r() - 0.5) * w * 1.6;
          pool(c, x + dx, y + dx * turn + (r() - 0.4) * h,
            7 + r() * 28, 3 + r() * 13, p.mist, r() * alpha * 0.44, turn + r() - 0.5);
        }
      }
      if (layer) {
        // 山肩的碎墨只在几处聚散，不沿整条轮廓排笔。
        for (const [cx, span] of [[177, 23], [234, 32], [311, 16], [375, 23], [422, 15]]) {
          for (let i = 0; i < span; i++) {
            const x = cx + Math.round((r() - 0.5) * span * 2);
            const y = ridge[x][1] + 2 + r() ** 2 * 21;
            pool(c, x, y, 2 + 8 * r(), 1 + 4 * r(), p.mist, r() * 0.085, r() * 1.6 - 0.8);
          }
        }
        for (const [x, depth, dx, dy] of [[161, 6, -19, 9], [209, 11, -14, 13],
          [234, 8, -23, 7], [257, 3, 12, 5], [329, 8, -16, 5], [366, 14, -12, 11], [407, 9, 19, 7]]) {
          const y = ridge[x][1] + depth;
          pool(c, x, y, 18, 8, p.mist, 0.07, Math.atan2(dy, dx));
          drag(c, r, x, y, dx, dy, 7, p.mist, 0.12);
        }
      }
      c.restore();
      for (const [x, y] of ridge) {
        const a = noise(x / 18, layer, 7) * (layer ? 0.15 : 0.08);
        dot(c, x, y, r() * 2.8, r() * 3.5, p.mist, a * r(), r());
      }
    }
    c.globalCompositeOperation = 'destination-in';
    const edge = c.createLinearGradient(0, 0, 680, 0);
    edge.addColorStop(0.61, '#fff');
    edge.addColorStop(1, '#fff0');
    c.fillStyle = edge;
    c.fillRect(0, 0, 680, 205);
  }, 1.5);
}

// 顺木料长度走笔。单侧留白，另一侧以断续枯墨压边，端头劈成参差的缺口。
function timber(c: Ctx, p: Paint, r: Random, from: Point, to: Point, w: number, taper: number, a: number) {
  const dx = to[0] - from[0], dy = to[1] - from[1], length = Math.hypot(dx, dy);
  c.save();
  c.translate(...from);
  c.rotate(Math.atan2(dy, dx));
  c.globalAlpha *= a;
  const n = Math.ceil(length / 4);
  const rim = (side: number): Point[] => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [length * t, w * (1 + t * (taper - 1)) * (side * 0.47 + 0.16 * (noise(t * 13, side, 13) - 0.5))
      + Math.sin(t * 10) * Math.min(10, length * 0.008) + (r() - 0.5) * 2.4];
  });
  const top = rim(-1), bottom = rim(1);
  const end: Point[] = Array.from({ length: 21 }, (_, i) =>
    [length - (0.4 - i / 50 + 0.3 * r()) * w * taper, (i / 20 - 0.5) * w * taper]);
  path(c, [...top, ...end, ...bottom.slice().reverse()]);
  fill(c, p.bark, 0.89);
  c.save();
  c.clip();
  const g = c.createLinearGradient(0, -w / 2, 0, w / 2);
  g.addColorStop(0, p.wash);
  g.addColorStop(0.43, p.straw + '44');
  g.addColorStop(0.72, p.paper + '86');
  g.addColorStop(1, p.ink);
  fill(c, g, 0.43);
  for (let i = 0; i < length * 0.11; i++) {
    const x = r() * length, y = (r() - 0.5) * w * (1 + x / length * (taper - 1));
    const color = i % 3 ? p.ink : p.paper;
    dot(c, x, y, 3 + 12 * r(), 1 + r() * 4, color, 0.28 * r(), 0.4 * r() - 0.2);
    drag(c, r, x, y, 12 + r() * 62, r() * 5 - 2, w * 0.3, color, 0.42 * r());
  }
  for (let i = 0; i < length / 12; i++) {
    const x = r() * length, y = w * (r() - 0.5);
    dot(c, x, y, 2 + r() * 9, 0.5 + r() * 3, p.ink, r() * 0.42, -0.14 + r() * 0.24);
    if (r() < 0.16) drag(c, r, x, y, 56, -1.4, w * 0.6, p.paper, 0.5);
  }
  c.restore();
  stroke(c, r, top, t => (w * 0.22 + 1) * (1 - t * 0.2), p.ink, 0.58, 0.52);
  stroke(c, r, bottom, () => 3, p.ink, 0.52, 0.5);
  for (let i = 0; i < 8; i++) {
    const [x, y] = end[Math.floor(r() * end.length)];
    drag(c, r, x, y, -w * (0.3 + r()), r() * 3, w * 0.19, p.ink, 0.72);
  }
  c.restore();
}

function twine(c: Ctx, p: Paint, r: Random, x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  c.scale(size * (0.87 + 0.29 * r()), size);
  c.rotate(r() * 0.88 - 0.41);
  pool(c, 1, 6, 36, 29, p.ink, 0.86);
  for (let i = 0; i < 8; i++) {
    const d = (i - 4) * (1.5 + r() * 1.8);
    const cord = trace(i < 4 ? [[-17 + r() * 12, -17 + d], [-11, d + 9], [-4, d + 18], [21 + r() * 7, d + 8 + r() * 18]]
      : [[-12 - r() * 12, 25 - d], [-9, d], [8, -d + 16], [20 - r() * 8, -17 - d]]);
    line(c, cord, 3.3, p.ink, 0.61);
    line(c, cord, 1.9, i % 2 ? p.bark : p.straw, 0.82);
    stroke(c, r, cord, () => 1.6, p.paper, 0.53);
  }
  for (let i = 0; i < 6; i++) {
    const cord = trace([[-17, -18 + i], [-27, -7], [-21 + i * 3, 25], [-4, 22]]);
    line(c, cord, 2.1, i % 2 ? p.straw : p.ink, 0.81);
  }
  for (let i = 0; i < 26; i++) {
    const a = r() * TAU;
    drag(c, r, -18, 8, Math.sin(a) * 22, r() * 52 - 17, 2, i % 2 ? p.ink : p.straw, 0.82);
  }
  c.restore();
}

const railY = (x: number, lower: number) => lower ? 970 - x * 0.16 : 978 - x * 0.25;

export function fence(p: Paint, narrow: boolean) {
  return stamp('timber', [420, 420, 1300, 540], (c, r) => {
    const posts = narrow ? [[911, 670, 18, 0.15], [1450, 510, 33, -0.08]]
      : [[657, 772, 11, 0.15], [816, 709, 18, 0.14], [1142, 570, 21, -0.22], [1598, 465, 47, 0.06]];
    for (const [x, y, w, k] of posts) {
      const foot = 948 - x * 0.063;
      timber(c, p, r, [x - k * (foot - y), foot], [x, y], w, 1.04, Math.min(1, x / 1230));
    }
    for (const lower of [1, 0]) {
      const left = lower ? 561 : 485;
      timber(c, p, r, [left, railY(left, lower)], [1702, railY(1702, lower)], lower ? 10 : 13,
        lower ? 2.2 : 2.7, lower ? 0.81 : 0.97);
      for (const [x, y, w, k] of posts) {
        if (x < left) continue;
        const u = x - (railY(x, lower) - y) * k / (1 - k * (lower ? 0.16 : 0.25));
        const bow = Math.sin((u - left) / (1702 - left) * 10) * (lower ? 11 : 9);
        twine(c, p, r, u, railY(u, lower) + bow, 0.28 + w / 50);
      }
    }
    c.globalCompositeOperation = 'destination-in';
    const fade = c.createLinearGradient(475, 0, 1060, 0);
    fade.addColorStop(0, '#fff0');
    fade.addColorStop(1, '#fff');
    c.fillStyle = fade;
    c.fillRect(420, 420, 1300, 540);
  }, 1.5);
}

function stone(c: Ctx, p: Paint, r: Random, x: number, y: number, w: number, h: number) {
  const ridge: Point[] = [];
  for (let i = 0; i <= w; i += 2) {
    const t = i / w;
    ridge.push([x + i, y - h * (Math.sin(Math.PI * t) ** 0.55
      + 0.22 * (noise(i * 0.036, x, 5) - 0.5)) + r() * 4]);
  }
  pool(c, x + w * 0.53, y, w * 0.84, 26, p.wash, 0.36);
  const base: Point[] = Array.from({ length: 88 }, (_, i) => [x + (87 - i) * w / 87, y + r() * 13 - 7]);
  path(c, [...ridge, ...base]);
  fill(c, p.bark, 0.51);
  c.save();
  c.clip();
  for (let i = 0; i < 125; i++) {
    const t = r(), u = x + t * w, v = y - r() * h;
    const color = t < 0.39 || v > y - 21 ? p.ink : p.paper;
    dot(c, u, v, 3 + 19 * r(), 2 + 6 * r(), color, 0.21 * r(), t - 0.8);
    drag(c, r, u, v, -14, 16 * r(), 12, p.wash, 0.24);
  }
  for (let i = 0; i < 170; i++) {
    const u = x + r() * w, v = y - r() ** 1.6 * h;
    dot(c, u, v, r() * 8, r() * 6, i % 3 ? p.paper : p.ink, r() * 0.27, -0.6);
  }
  c.restore();
  stroke(c, r, ridge, t => (6 + 5 * Math.sin(t * 14)) * Math.sin(t * Math.PI), p.ink, 0.58, 0.46);
  for (let i = 0; i < 34; i++) {
    const u = x + r() * w;
    dot(c, u, y + r() * 9, 3 + r() * 13, r() * 5, p.mist, r() * 0.51, r() - 0.8);
  }
  for (let i = 0; i < 50; i++) {
    const [u, v] = ridge[Math.floor(r() * ridge.length)];
    dot(c, u, v + r() * 9, 6 * r(), 1 + 2 * r(), p.ink, r() * 0.53, r() - 0.55);
  }
  return ridge;
}

export function ground(p: Paint) {
  const behindStone = new Path2D();
  const earth = stamp('grass', [0, 515, 1730, 450], (c, r) => {
    for (let i = 0; i < 870; i++) {
      const x = 160 + r() * 1550, k = Math.min(1, (x - 160) / 990);
      const y = 924 - 0.039 * x + 14 * Math.sin(x / 142) + (r() - 0.4) * 44;
      const color = i % 3 ? p.bark : p.wash;
      dot(c, x, y, 2 + r() * 17, 2 + r() * 5, color, k * 0.22 * r(), -r() * 0.74);
      if (i % 5 === 0) pool(c, x, y - 3, 78, 23, color, k * 0.13);
      drag(c, r, x, y, r() * 42, -r() * 16, 6, color, k * r() * 0.39);
    }
    function grass(n: number, size: number) {
      for (let i = 0; i < n; i++) {
        const x = 236 + 1500 * r(), y = 927 - x * 0.041 + 11 * Math.sin(x / 135) + 24 * (r() - 0.5);
        if (size > 100 && ((x > 835 && x < 1080) || (x > 1330 && x < 1555))) continue;
        const k = Math.min(1, (x - 236) / 735), h = (8 + size * r() ** 4) * (0.5 + k * 0.5);
        const bend = (r() - 0.38) * h;
        const points = trace([[x, y], [x + bend * 0.47, y - h * 0.53],
          [x + bend, y - h], [x + bend + h * 0.48, y - h * (0.6 + r() * 0.6)]], 13);
        stroke(c, r, points, t => (1 - t) * (2 + i % 6), i % 3 ? p.straw : p.wash, k * 0.84);
      }
    }
    grass(287, 144);
    stone(c, p, r, 813, 907, 275, 80);
    // 沿右石实际落笔的上缘遮住后方花茎，向下延至土中，避免根部从石脚透出。
    const rim = stone(c, p, r, 1317, 873, 240, 97);
    behindStone.moveTo(rim[0][0], 941);
    for (const point of rim) behindStone.lineTo(...point);
    behindStone.lineTo(rim.at(-1)![0], 941);
    behindStone.closePath();
    grass(307, 45);
    for (let i = 0; i < 155; i++) {
      const x = 741 + r() * 964, y = 956 - x * 0.048 + r() * 24;
      drag(c, r, x, y, r() * 31, -r() * 14, r() * 19, i % 3 ? p.wash : p.straw, 0.32 * r());
      pool(c, x, y, 51, 12, p.wash, r() * 0.11);
    }
  }, 1.5);
  return { earth, behindStone };
}
