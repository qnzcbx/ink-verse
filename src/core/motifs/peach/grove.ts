import {
  dot,
  drag,
  fill,
  line,
  path,
  pool,
  random,
  sheet,
  type Ctx,
  type Paint,
  type Point,
  type Random,
} from './brush';

function ridge(c: Ctx, p: Paint, r: Random, nodes: Point[], height: number, alpha: number) {
  const rim: Point[] = [];
  for (let i = 1; i < nodes.length; i++) {
    const [x, y] = nodes[i - 1],
      [u, v] = nodes[i];
    const n = Math.ceil(Math.hypot(u - x, v - y) / 3);
    let jitter = 0;
    for (let j = 0; j < n; j++) {
      jitter = jitter * 0.79 + (r() - 0.5) * 6;
      rim.push([x + ((u - x) * j) / n, y + ((v - y) * j) / n + jitter]);
    }
  }
  c.save();
  const ink = p.dark ? p.light : p.stone;
  c.globalAlpha = alpha * 0.8;
  const base = Math.max(...nodes.map((a) => a[1])) + height;
  const stroke = c.createLinearGradient(0, base - height * 1.5, 0, base);
  stroke.addColorStop(0, ink + '44');
  stroke.addColorStop(1, ink + '00');
  path(c, [...rim, [rim.at(-1)![0], base], [rim[0][0], base]]);
  fill(c, stroke, 0.29);
  c.clip();
  for (let i = 0; i < rim.length; i += 3) {
    c.globalAlpha = alpha * 0.72 * Math.min(1, i / 39, (rim.length - i) / 43);
    const [x, y] = rim[i],
      depth = height * (0.31 + 0.74 * r());
    const angle = 1.74 + 0.28 * Math.sin(x * 0.015) + r() * 0.69 - 0.34;
    const dx = Math.cos(angle) * depth,
      dy = Math.sin(angle) * depth;
    pool(c, x, y + 11, depth * 0.69, 13 + r() * 16, ink, 0.17 + r() * 0.19, angle);
    if (r() < 0.44) drag(c, r, x, y, dx * 0.7, dy * 0.53, 7 + r() * 21, ink, 0.39);
    if (r() < 0.17) {
      line(
        c,
        [
          [x, y],
          [x + dx * 0.22 - 2, y + dy * 0.29],
          [x + dx * 0.28 + 3, y + dy * 0.36],
          [x + dx * 0.66, y + dy * 0.72],
        ],
        1 + r() * 3,
        ink,
        0.61,
      );
      drag(c, r, x, y, dx * 0.6, dy * 0.7, 13, p.light, 0.56);
    }
  }
  c.restore();
  for (let k = 0; k < rim.length; k += 4) {
    if (k < 13 || k > rim.length - 13) continue;
    const [x, y] = rim[k];
    if (r() < 0.52) continue;
    for (let i = 0; i < 10; i++)
      dot(
        c,
        x + r() * 23 - 10,
        y + r() * 13 - 6,
        0.6 + r() * 3,
        0.8 + r() * 2,
        ink,
        alpha * (0.23 + r() * 0.48),
      );
  }
}
export function* hills(c: Ctx, p: Paint) {
  const r = random(895);
  ridge(
    c,
    p,
    r,
    [
      [356, 729],
      [534, 682],
      [581, 694],
      [632, 716],
      [750, 741],
      [886, 725],
      [985, 748],
    ],
    63,
    0.14,
  );
  ridge(
    c,
    p,
    r,
    [
      [611, 637],
      [704, 601],
      [759, 618],
      [810, 605],
      [873, 627],
      [999, 636],
    ],
    73,
    0.1,
  );
  ridge(
    c,
    p,
    r,
    [
      [724, 656],
      [864, 603],
      [950, 567],
      [1013, 586],
      [1077, 571],
      [1142, 548],
      [1195, 558],
      [1311, 550],
      [1331, 502],
      [1440, 472],
      [1600, 562],
      [1720, 557],
    ],
    96,
    0.17,
  );
  yield;
  ridge(
    c,
    p,
    r,
    [
      [1219, 604],
      [1279, 531],
      [1328, 480],
      [1364, 472],
      [1386, 423],
      [1432, 404],
      [1451, 383],
      [1485, 387],
      [1515, 436],
      [1578, 477],
      [1641, 439],
      [1694, 418],
      [1880, 522],
      [2009, 595],
      [2176, 612],
    ],
    127,
    0.24,
  );
  yield;
  ridge(
    c,
    p,
    r,
    [
      [1160, 649],
      [1302, 590],
      [1355, 564],
      [1386, 475],
      [1427, 435],
      [1460, 446],
      [1496, 464],
      [1528, 510],
      [1593, 472],
      [1676, 465],
      [1780, 526],
      [1906, 540],
      [2040, 690],
    ],
    110,
    0.29,
  );
  yield;
  for (let i = 0; i < 82; i++) {
    const x = 906 + r() * 1100,
      y = 643 - (x - 1000) * 0.12 + r() * 57;
    const h = 14 + r() * 68;
    c.save();
    c.globalAlpha = 0.11 + r() * 0.16;
    line(
      c,
      [
        [x, y],
        [x - 1, y - h],
      ],
      1.5,
      p.mist,
      0.72,
    );
    for (let j = 1; j < 10; j++) {
      const w = h * j * 0.027;
      drag(c, r, x - w, y - h + j * h * 0.084, w * 2, 2, 6, p.mist, 0.83);
      pool(c, x, y - h + j * h * 0.07, w + 3, 10, p.mist, 0.27);
    }
    c.restore();
  }
}

// A crown is a collection of flowering twig ends, not a filled circle.
function clusters(p: Paint) {
  const c = sheet(384, 96),
    r = random(681);
  for (let i = 0; i < 8; i++) {
    const x = (i % 4) * 96 + 48,
      y = (i >> 2) * 48 + 24;
    for (let k = 0; k < 5; k++) {
      const u = x + r() * 49 - 25,
        v = y + r() * 21 - 11;
      pool(c, u, v, 22, 13, p.petal, 0.47);
      for (let j = 0; j < 15; j++) {
        const a = u + r() * 25 - 12,
          b = v + r() * 18 - 9,
          rad = 1 + r() * 3.5;
        dot(c, a, b, rad, rad * 0.72, j % 3 ? p.petal : p.tip, 0.34 + r() * 0.49, r() * 3);
        if (j % 2 === 0) dot(c, a - 1, b + 1, 0.7 + r(), 1.5, p.rose, 0.34 + r() * 0.39);
      }
    }
  }
  return c.canvas;
}
export function orchard(c: Ctx, p: Paint) {
  const spray = clusters(p);
  function sapling(x: number, y: number, h: number, alpha: number, r: Random, far: boolean) {
    c.save();
    c.translate(x, y);
    c.scale(h / 100, h / 100);
    c.globalAlpha *= alpha * 0.89;
    const bark = random(Math.floor(743 + x * 32));
    const lean = (r() - 0.5) * 44;
    c.lineJoin = c.lineCap = 'round';
    function twig(x: number, y: number, dx: number, dy: number, w: number, depth: number) {
      const u = x + dx,
        v = y + dy;
      const elbow: Point = [x + dx * 0.44 + (r() - 0.5) * 10, y + dy * 0.56];
      const knots: Point[] = [[x, y], elbow, [x + dx * 0.7 + 2, y + dy * 0.68], [u, v]];
      const grain: Point[] = [];
      for (let i = 1; i < knots.length; i++) {
        const [a, b] = knots[i - 1],
          [e, f] = knots[i];
        for (let j = 0; j < 4; j++)
          grain.push([
            a + ((e - a) * j) / 4 + (bark() - 0.5) * 1.92,
            b + ((f - b) * j) / 4 + (bark() - 0.5) * 1.6,
          ]);
      }
      grain.push([u, v]);
      line(c, grain, w * 0.62, p.bark, 0.72);
      if (w > 2) {
        drag(c, bark, x, y, dx, dy, w * 1.41, p.bark, 0.64);
        line(c, grain, w * 0.16, p.edge, 0.57);
      }
      if (depth) {
        const dir = Math.sign(dx) || 1;
        twig(u, v, dx * 0.5 + dir * (8 + r() * 15), -4 - r() * 20, w * 0.53, depth - 1);
        twig(...elbow, dx * 0.41 - dir * (9 + r() * 19), -13 - r() * 21, w * 0.47, depth - 1);
        if (!far && depth === 2) twig(u, v, dx * 0.33 - 7, -13 - r() * 20, w * 0.57, 1);
        return;
      }
      const style = Math.floor(r() * 8),
        s = (far ? 1.1 : 0.57) + r() * 0.35;
      c.save();
      c.translate(u, v);
      c.rotate((r() - 0.5) * 1.3);
      c.globalAlpha *= 0.63;
      c.drawImage(spray, (style % 4) * 96, (style >> 2) * 48, 96, 48, -48 * s, -24 * s, 96 * s, 48 * s);
      if (!far) {
        c.globalAlpha /= 0.63;
        for (let j = 0; j < 6; j++) {
          const tx = r() * 28 - 14,
            ty = r() * 20 - 13;
          const rad = 0.46 + r() * 1.7;
          dot(c, tx, ty, rad * 0.96, rad * 1.37, p.blush, 0.94, r() * 3);
          dot(c, tx + rad, ty - 1, rad, rad, p.tip, 0.88);
          dot(c, tx - 0.3, ty + 0.1, rad * 0.4, rad * 0.54, p.rose, 0.93);
        }
      }
      c.restore();
    }
    pool(c, 0, 2, 24, 7, p.stone, 0.41);
    drag(c, bark, -12, 2, 30, -3, 8, p.wood, 0.47);
    const h1 = 17 + r() * 21;
    twig(0, 1, lean * 0.5, -h1, far ? 4 : 6.5, far ? 1 : 2);
    twig(lean * 0.29, -h1 * 0.62, lean - 20 - r() * 13, -21 - r() * 29, 3.3, far ? 1 : 2);
    twig(lean * 0.29, -h1 * 0.62, lean + 23 + r() * 19, -10 - r() * 27, 3.7, far ? 1 : 2);
    c.restore();
  }
  return {
    far() {
      const r = random(562);
      for (let i = 0; i < 39; i++) {
        const x = 574 + r() * 1520;
        const y = 756 - Math.max(0, x - 762) * 0.16 + r() * 17;
        sapling(x, y, 28 + r() * 58, (x < 850 ? 0.17 : 0.26) + r() * 0.16, r, true);
      }
    },
    *middle() {
      const r = random(126);
      for (let i = 0; i < 24; i++) {
        const x = 750 + r() * 1110;
        sapling(
          x,
          749 - Math.max(0, x - 1080) * 0.102 + r() * 16,
          39 + r() * 57,
          0.3 + r() * 0.27,
          r,
          true,
        );
      }
      yield;
      let painted = 0;
      for (const [x, y, h, a] of [
        [880, 746, 62, 0.45],
        [957, 747, 104, 0.72],
        [1057, 761, 118, 0.92],
        [1176, 748, 73, 0.65],
        [1282, 743, 66, 0.74],
        [1491, 729, 86, 0.65],
        [1592, 739, 158, 0.9],
        [1650, 733, 189, 0.85],
        [1780, 741, 127, 0.67],
        [1893, 744, 168, 0.83],
        [2021, 764, 150, 0.69],
        [256, 739, 151, 0.78],
        [332, 756, 125, 0.91],
        [127, 710, 112, 0.74],
      ]) {
        sapling(x, y, h, a, r, false);
        if (++painted % 5 === 0) yield;
      }
    },
  };
}
