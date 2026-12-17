import { noise, randomFor, smooth } from '../../brushes/geometry.js';
import { sheet, finish } from './ink';
import { dot, drag, fill, mark, path, plate, pool, stroke, type Paint, type Point } from './ink';

// 湿墨先在低分辨率上洇开，再铺上细纸纤维。天与地分开，透明时可独立去掉天空。
export function washSky(p: Paint) {
  const c = sheet(480, 240),
    pixels = c.createImageData(480, 240);
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const sky = rgb(p.sky),
    mist = rgb(p.mist);
  for (let j = 0; j < 240; j++)
    for (let i = 0; i < 480; i++) {
      const k = (j * 480 + i) * 4,
        u = i / 480,
        v = j / 240;
      const cloud =
        (noise(i / 75, j / 42, 21) - 0.5) * 22 +
        (noise(i / 25, j / 31, 41) - 0.5) * 12 +
        (noise(i / 9, j / 11, 5) - 0.5) * 8;
      const t = v ** 2.1 + 0.16 * (Math.cos(u * Math.PI * 2) + 0.2) * v;
      for (let n = 0; n < 3; n++)
        pixels.data[k + n] = sky[n] + (mist[n] - sky[n]) * t + cloud * (p.dark ? 1 : 0.51);
      pixels.data[k + 3] = 255;
    }
  c.putImageData(pixels, 0, 0);
  return finish(c);
}

export function fibers() {
  const size = 601,
    c = sheet(size, size),
    r = randomFor('snow:paper');
  const im = c.createImageData(size, size);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const k = (j * size + i) * 4;
      const v =
        (r() - 0.5) * 0.83 +
        (noise(i / 2.6, j / 2.6, 11) - 0.5) * 0.57 +
        (noise((i + j) / 1.9, (i - j) / 6, 9) - 0.5) * 0.45;
      im.data[k] = im.data[k + 1] = im.data[k + 2] = v > 0 ? 255 : 0;
      im.data[k + 3] = Math.abs(v) * 28;
    }
  c.putImageData(im, 0, 0);
  return finish(c);
}

export function field(p: Paint) {
  const c = sheet(1672, 480),
    r = randomFor('snow:plain');
  // 雪线以下从远处冷灰过渡到近处雪白。
  c.translate(0, -540);
  c.fillStyle = p.earth;
  c.fillRect(0, 540, 1672, 480);
  for (let i = 0; i < 390; i++) {
    const x = r() * 1710,
      y = 540 + r() * 490;
    pool(
      c,
      x,
      y,
      55 + r() * 290,
      6 + r() * 74,
      i % 3 ? p.white : p.shade,
      0.11 * r(),
      -0.12 + r() * 0.17,
    );
  }
  for (let i = 0; i < 420; i++) {
    const x = r() * 1672,
      y = 655 + r() ** 1.6 * 290;
    const h = r() * 0.75 + (y - 650) / 300;
    drag(c, r, x, y, r() * 117, -5 * r(), 1 + 7 * h, i % 3 ? p.white : p.shade, 0.055 * r());
  }
  for (const [x, y, w, h] of [
    [471, 701, 226, 13],
    [579, 751, 177, 23],
    [1356, 888, 310, 36],
    [1570, 785, 350, 21],
    [834, 749, 220, 14],
    [373, 679, 187, 9],
  ]) {
    pool(c, x, y, w, h, p.shade, 0.21, -0.024);
    for (let i = 0; i < 98; i++) {
      const t = r() - 0.5,
        u = x + w * t * 1.68,
        v = y - t * 9 + (r() - 0.5) * h * 0.78;
      dot(
        c,
        u,
        v,
        r() * w * 0.19,
        r() * h * 0.21,
        p.brush,
        r() * 0.1 * (1 - Math.abs(t)),
        r() * 0.2 - 0.12,
      );
      drag(c, r, u, v, 38 * r(), -2, 7, p.brush, r() * 0.09);
    }
  }
  c.globalCompositeOperation = 'destination-in';
  const g = c.createLinearGradient(0, 552, 0, 735);
  g.addColorStop(0, '#0000');
  g.addColorStop(0.46, '#0003');
  g.addColorStop(0.8, '#000d');
  g.addColorStop(1, '#000');
  c.fillStyle = g;
  c.fillRect(0, 540, 1672, 480);
  return finish(c);
}

export function mountains(p: Paint) {
  return plate('mountains', [-16, 432, 1108, 344], 1.25, (c, r) => {
    for (const [index, knots] of (
      [
        [
          [-20, 564],
          [91, 540],
          [206, 502],
          [239, 510],
          [365, 557],
          [522, 580],
          [715, 562],
          [912, 615],
          [1073, 602],
        ],
        [
          [-20, 582],
          [118, 528],
          [212, 504],
          [352, 570],
          [538, 589],
          [721, 640],
          [979, 654],
        ],
        [
          [-20, 650],
          [121, 620],
          [263, 582],
          [303, 590],
          [389, 557],
          [530, 597],
          [731, 644],
          [983, 680],
        ],
        [
          [-20, 679],
          [109, 650],
          [221, 618],
          [333, 592],
          [456, 620],
          [665, 650],
          [805, 686],
        ],
      ] as Point[][]
    ).entries()) {
      const ridge: Point[] = [];
      for (let k = 1; k < knots.length; k++) {
        const [x, y] = knots[k - 1],
          [u, v] = knots[k];
        for (let a = x; a < u; a++) {
          const t = (a - x) / (u - x);
          const rough =
            12 * (noise(a / 28, index, 5) - 0.5) + 6 * (noise(a / 8, index, 32) - 0.5) + 3 * r();
          ridge.push([a, y + (v - y) * (0.57 * t + 0.43 * smooth(t)) + rough]);
        }
      }
      const intensity = [0.17, 0.38, 0.48, 0.21][index] * (p.dark ? 1 : 0.76);
      c.save();
      path(c, [...ridge, [1054, 739], [-20, 739]]);
      c.clip();
      const g = c.createLinearGradient(0, 532 + index * 25, 0, 709);
      g.addColorStop(0, p.hill);
      g.addColorStop(1, p.hill + '00');
      fill(c, g, intensity);
      for (let j = 0; j < 460; j++) {
        const [x, y] = ridge[Math.floor(r() * ridge.length)];
        const w = 10 + r() * 81,
          v = y + 84 * r() ** 2;
        pool(
          c,
          x,
          v,
          w,
          9 + 27 * r(),
          j % 4 ? p.hill : p.snow,
          r() * intensity * 0.42,
          j % 3 ? -0.51 : 0.33,
        );
        if (j % 4 === 0) drag(c, r, x, v, -r() * 36, 14 + r() * 21, 11, p.hill, intensity * 0.22);
      }
      c.restore();
      for (const [x, y] of ridge) {
        const h = (index === 2 ? 10 : 5) * r() * (1 - x / 1180);
        if (r() < 0.61) dot(c, x, y, 2 + 4 * r(), h, p.hill, r() * intensity * 0.69, -0.32);
        if (index > 1 && r() < 0.2)
          mark(
            c,
            r,
            [
              [x, y + 4],
              [x + r() * 3, y - h],
            ],
            1.6,
            p.hill,
            r() * 0.27,
          );
      }
      stroke(c, r, ridge, () => 2, p.hill, intensity * 0.43, 0.58);
    }
    for (let j = 0; j < 185; j++) {
      const x = r() * 889,
        y = 620 + r() * 89;
      pool(c, x, y, 34 + r() * 125, 4 + 19 * r(), p.snow, r() * 0.115);
    }
    c.globalCompositeOperation = 'destination-in';
    const edge = c.createLinearGradient(238, 0, 1050, 0);
    edge.addColorStop(0, '#000');
    edge.addColorStop(0.62, '#0007');
    edge.addColorStop(1, '#0000');
    c.fillStyle = edge;
    c.fillRect(-16, 432, 1108, 344);
    const foot = c.createLinearGradient(0, 642, 0, 735);
    foot.addColorStop(0, '#000');
    foot.addColorStop(1, '#0000');
    c.fillStyle = foot;
    c.fillRect(-16, 432, 1108, 344);
  });
}
