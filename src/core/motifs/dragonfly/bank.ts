import { noise, randomFor, TAU } from '../../brushes/geometry.js';
import { dot, drag, fill, line, path, pool, type Ctx, type Point, type Random } from '../peach/brush';
import { stroke } from '../geese/ink';
import { curve, plate, type Paint } from './ink';

// 远岸以水线为零点，山脚留空，树影到右侧逐渐断开。
export function bank(p: Paint) {
  return plate('shore', [0, -195, 800, 243], (c, r) => {
    for (const layer of [0, 1]) {
      const ridge: Point[] = [];
      for (let x = 0; x <= 690; x++) {
        const peak = (u: number, w: number) => Math.exp(-(((x - u) / w) ** 2));
        const y = layer ? -20 - 88 * peak(287, 166) - 38 * peak(84, 123) - 24 * peak(462, 100)
          : -33 - 125 * peak(34, 199) - 32 * peak(322, 172);
        ridge.push([x, y + 17 * (noise(x / 47, layer, 41) - 0.5)
          + 6 * (noise(x / 10, layer, 5) - 0.5) + r() * 3]);
      }
      c.save();
      path(c, [...ridge, [690, 0], [0, 0]]);
      c.clip();
      const g = c.createLinearGradient(0, layer ? -114 : -165, 0, layer ? -35 : -79);
      g.addColorStop(0, p.mist);
      g.addColorStop(1, p.mist + '00');
      fill(c, g, layer ? 0.21 : 0.16);
      for (let i = 0; i < 240; i++) {
        const [x, y] = ridge[Math.floor(r() * ridge.length)];
        const a = (1 - x / 700) * r();
        pool(c, x, y + 7 + r() * 29, 16 + r() * 44, 9 + r() * 24, p.mist, a * 0.063, r() - 0.4);
        if (layer && i < 70) drag(c, r, x, y, -25, 3 + r() * 22, 15, p.mist, a * 0.125);
      }
      c.restore();
      for (const [x, y] of ridge) {
        if (r() < 0.5) dot(c, x, y, 1 + r() * 5, 3 * r(), p.mist,
          (layer ? 0.24 : 0.09) * (1 - x / 700) * r(), r() - 0.6);
      }
    }
    for (let i = 0; i < 380; i++) {
      const x = r() * 700, k = 1 - x / 700;
      const y = -k * (5 + 35 * noise(x / 95, 1, 8) * k ** 2) * r();
      pool(c, x, y, r() * 55, 3 + 24 * r() * k, p.mist, 0.093 * k);
      dot(c, x, y, 1 + 9 * r(), 1 + 3 * r(), p.mist, 0.19 * k * r(), r() - 0.5);
      if (i % 4 === 0) drag(c, r, x, y + 2, r() * 54, 1, 5, p.wash, k * 0.19);
    }
    for (const [x, h, lean] of [[18, 33, -10], [70, 47, 12], [118, 65, -17], [152, 39, -11],
      [192, 35, 4], [267, 17, -4], [295, 12, 3], [322, 10, -3]]) {
      const trunk = curve([x, -6], [x - 2, -h * 0.4], [x + lean, -h * 0.6], [x + lean, -h], 20);
      stroke(c, r, trunk, t => 0.073 * h * (1 - t), p.wash, 0.52);
      for (let i = 0; i < 12; i++) {
        const [a, b] = trunk[7 + i];
        const u = a + (0.5 - r()) * h * 0.86, v = b - r() * 0.24 * h;
        line(c, [[a, b], [u, v]], 0.016 * h, p.ink, 0.25);
        pool(c, u, v, h * 0.26, h * 0.13, p.green, r() * 0.31);
        for (let j = 0; j < 12; j++)
          dot(c, u + (r() - 0.5) * h * 0.38, v + (r() - 0.5) * h * 0.13,
            h * 0.086 * r(), h * 0.061 * r(), p.green, 0.26 * r(), r() - 0.68);
      }
      pool(c, x, 8, h * 0.64, h * 0.52, p.mist, 0.14);
    }
    for (let i = 0; i < 190; i++) {
      const x = r() * 709, y = r() ** 2 * 29;
      drag(c, r, x, y, 13 + 83 * r(), r() * 2, 1 + r() * 7, p.mist, 0.27 * (1 - y / 32));
    }
    c.globalCompositeOperation = 'destination-in';
    const edge = c.createLinearGradient(0, 0, 797, 0);
    edge.addColorStop(0.32, '#000');
    edge.addColorStop(1, '#0000');
    c.fillStyle = edge;
    c.fillRect(0, -195, 800, 243);
  });
}

function panicle(c: Ctx, p: Paint, r: Random, x: number, y: number, w: number, h: number) {
  for (let i = 0; i < 13; i++) {
    const u = w * (0.2 + r() * 0.8), dy = h * (0.19 + 0.71 * r());
    const axis = curve([x, y], [x + u * 0.49, y - h * (0.4 + r() * 0.36)], [x + u * 0.86, y - dy - 9],
      [x + u, y - dy + i * 1.6], 20);
    stroke(c, r, axis, t => 2 - t * 1.3, p.straw, 0.45, 0.65);
    for (let j = 0; j < 10; j++) {
      const [a, b] = axis[7 + Math.floor(r() * 14)];
      const size = 0.29 + r() * 0.8;
      dot(c, a, b + 8 * r(), size * 4.7, size * 1.8, j % 6 ? p.straw : p.wash,
        0.18 + r() * 0.56, 0.91 * r());
    }
  }
}

export function reeds(p: Paint) {
  // 沿用原画稿的随机序列，每根高苇连同穗子单独缓存。
  const r = randomFor('pond:rushes');
  const stalks = [
    [-64, 12, -348, 134, -431, 244, -365, 6, 0.58],
    [-25, 31, -267, 76, -316, 160, -277, 14, 0.51],
    [11, 74, -193, 188, -255, 327, -315, 5, 0.85],
    [23, 51, -127, 181, -326, 378, -246, 9, 0.82],
    [54, 82, -135, 165, -157, 304, -202, 11, 0.43],
    [90, 172, -171, 322, -205, 388, -43, 14, 0.79],
    [148, 284, -139, 466, -168, 576, -34, 12, 0.73],
    [205, 258, -38, 337, -78, 424, -1, 9, 0.45],
  ];
  function stalk(c: Ctx, [x, x1, y1, x2, y2, u, v, w, a]: number[]) {
    const axis = curve([x, -18], [x1, y1], [x2, y2], [u, v], 124);
    const pigment = u === 327 ? p.straw : p.wash;
    stroke(c, r, axis, t => 0.62 + 4.6 * (1 - t), pigment, a, 0.59);
    stroke(c, r, axis, t => 0.3 + w * Math.exp(-(((t - 0.79) / 0.09) ** 2)), p.ink, a, 0.53);
    for (let i = 0; i < 79; i++) {
      const j = Math.floor(121 * r());
      const [ax, ay] = axis[j], [bx, by] = axis[j + 3];
      drag(c, r, ax, ay, bx - ax, by - ay, 2 + 3 * r(), pigment, a * 0.76);
      if (j % 23 < 2) dot(c, ax, ay, r() * 4, r() * 3, p.ink, r() * a);
    }
    if (u === 327) {
      panicle(c, p, r, ...axis[117], 209, 52);
      panicle(c, p, r, ...axis[60], 129, 67);
    }
  }

  const high = stalks.slice(0, 4).map((spec, i) => {
    const h = [418, 320, 384, 300][i], w = [268, 185, 534, 402][i];
    const paint = plate('rush' + i, [-10, -h, w, h], c => {
      stalk(c, spec);
      const fade = c.createLinearGradient(0, -110, 0, -38);
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, '#0000');
      c.globalCompositeOperation = 'destination-in';
      c.fillStyle = fade;
      c.fillRect(-10, -h, w, h);
    });
    return { root: spec[0], paint, angle: [0.0125, 0.0105, 0.009, 0.008][i] };
  });
  const low = plate('rushes', [-10, -422, 630, 450], c => {
    for (const spec of stalks.slice(4)) stalk(c, spec);
    for (let i = 0; i < 42; i++) {
      const x = (r() ** 2 * 250) - 45, w = 43 + 112 * r(), h = (38 + r() ** 2 * 257) * (1 - x / 340);
      const pigment = i % 4 ? (i % 3 ? p.wash : p.ink) : p.straw;
      const blade = curve([x, -3], [x + w * 0.28, -h * 0.47], [x + w * 0.68, -h], [x + w, -h * 1.07], 35);
      const alpha = 0.23 + 0.65 * r();
      stroke(c, r, blade, t => (11 + 23 * r()) * (1 - t), pigment, alpha, 0.55);
      for (let j = 0; j < 20; j++) {
        const [a, b] = blade[j], [u, v] = blade[j + 3];
        drag(c, r, a, b, u - a, v - b, (1 - j / 25) * 27, pigment, alpha * r());
      }
    }
    for (let i = 0; i < 140; i++) {
      const x = r() * 268, y = -r() * 93;
      pool(c, x, y, 38, 22, p.wash, r() * 0.11);
      dot(c, x, y, r() * 14, r() * 7, p.wash, r() * 0.55, -r());
    }
    c.globalCompositeOperation = 'destination-in';
    const fade = c.createLinearGradient(0, -68, 0, 12);
    fade.addColorStop(0, '#000');
    fade.addColorStop(1, '#0000');
    c.fillStyle = fade;
    c.fillRect(-10, -422, 630, 450);
  });

  // 两阵缓风叠加，长短苇秆略有时差。底部短草不跟着摆动。
  return (c: Ctx, x: number, y: number, scale: number, ms: number) => {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.globalAlpha = 0.84;
    for (let i = 0; i < high.length; i++) {
      const { root, paint, angle } = high[i];
      const t = TAU * (ms - i * 185 * Math.min(1, ms / 1600));
      const breeze = 0.74 * Math.sin(t / 8800) + 0.26 * Math.sin(t / 14400);
      c.save();
      c.translate(root, -18);
      c.rotate(breeze * angle);
      paint(c, -root, 18);
      c.restore();
    }
    low(c, 0, 0);
    c.restore();
  };
}
