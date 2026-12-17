import { dot, drag, fill, line, path, pool, random, type Ctx, type Paint, type Point } from './brush';
import { fleck } from './stoneInk';

// 柱身从柱础到柱头缩短一成，梁架和屋盖随柱头下落，栏杆与石台不动。
const columnFoot = 4;
const columnTop = columnFoot + 110 * 0.9;
const beamHeight = columnTop - 6;

// 临溪正面为 v = -1。后排柱向左退，正面近乎水平，只在桃枝下露出窄窄的左侧。
// 四面由左前柱起依次为正、右、后、左，沿同一方向绕行。
function project(u: number, v: number, z: number): Point {
  return [164 + 50 * u - 14 * v, 655 - 0.4 * u - 2.4 * v - z];
}
function bay(side: number, t: number, z: number, span = 1): Point {
  const k = (2 * t - 1) * span;
  if (side === 0) return project(k, -span, z);
  if (side === 1) return project(span, k, z);
  if (side === 2) return project(-k, span, z);
  return project(-span, -k, z);
}

// t 沿檐，s 由攒尖到滴水。檐角上挑，正身放缓，翼角随出檐渐起。
function slope(side: number, t: number, s: number): Point {
  const lift = 13.5 * Math.abs(t * 2 - 1) ** 3.6;
  const span = 1.96 * s;
  const rise = bay(side, t, 0, span)[1] - 655;
  const z = beamHeight + 74 - 61 * (1 - (1 - s) ** 1.7) + s * s * lift + 0.35 * rise;
  return bay(side, t, z, span);
}
const curve = (n: number, at: (i: number) => Point) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
const shift = (pts: Point[], dx: number, dy: number): Point[] => pts.map(([x, y]) => [x + dx, y + dy]);

export function pavilion(c: Ctx, p: Paint) {
  const r = random(52),
    timber = p.dark ? p.edge : p.bark;
  c.save();
  // 沿用放大试样的缩放中心，台脚仍由近岸岩肩遮挡。
  c.translate(195, 663);
  c.scale(1.2, 1.2);
  c.translate(-195, -663);
  c.lineCap = c.lineJoin = 'round';
  const wash = (points: Point[], tone: string, alpha: number) => {
    path(c, points);
    fill(c, tone, alpha);
  };
  function beam(a: Point, b: Point, w: number) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      vertical = Math.abs(dy) > Math.abs(dx);
    const spine: Point[] = [
      a,
      [a[0] + dx * 0.46 + r() * 0.8 - 0.4, a[1] + dy * 0.46 + r() * 0.9 - 0.45],
      b,
    ];
    line(c, spine, w, timber, 0.93);
    line(c, shift(spine, vertical ? -w * 0.27 : 0, vertical ? 0 : -w * 0.32), w * 0.24, p.light, 0.68);
    if (w >= 2.6) {
      drag(c, r, ...a, dx, dy, w * 0.9, p.ink, 0.64);
      drag(c, r, ...a, dx, dy, w * 0.78, p.edge, 0.43);
    }
  }
  function plinth() {
    const rim = (z: number) => [0, 1, 2, 3].map((i) => bay(i, 0, z, 1.22));
    wash(rim(0), p.light, 0.88);
    for (const side of [3, 0]) {
      const at = (t: number, z: number) => bay(side, t, z, 1.22);
      const a = at(0, 0),
        b = at(1, 0);
      // 多砌两皮石，沉入远低于两侧的岩缝。露出的高度由前方岩面决定。
      const face = [a, b, at(1, -42), at(0, -42)];
      wash(face, p.light, 1);
      wash(face, side ? p.ink : p.white, side ? 0.34 : 0.25);
      c.save();
      c.clip();
      for (let j = 0; j < 36; j++) {
        const [x, y] = at(r(), -r() * 24);
        drag(c, r, x, y, r() * 27 - 12, r() * 6 - 3, 3 + 6 * r(), j % 3 ? p.stone : p.white, 0.4);
      }
      for (const z of [-4, -12, -20]) {
        line(c, [at(0, z), at(0.46, z + r()), at(1, z)], z === -4 ? 2.6 : 1, p.stone, 0.73);
        for (let t = 0.08 + r() * 0.25; t < 1; t += 0.17 + r() * 0.22)
          line(c, [at(t, z), at(t + 0.006, z - 4), at(t, z - 8)], 0.95, p.ink, 0.5);
      }
      const foot = random(175 + side);
      line(c, [at(0, -28), at(0.58, -27), at(1, -28)], 1.25, p.stone, 0.76);
      for (const [x, y] of [
        [76, 674],
        [102, 685],
        [128, 687],
        [156, 685],
        [175, 688],
        [196, 678],
        [223, 673],
        [245, 671],
      ]) {
        pool(c, x, y, 25, 10, p.ink, 0.51);
        drag(c, foot, x - 13, y, 22, -4, 7, p.stone, 0.86);
        fleck(c, foot, x, y - 3, 13, 1.6, p.ink, 0.69);
      }
      if (!side) {
        for (const [x, y] of [
          [81, 673],
          [101, 676],
          [112, 682],
          [119, 687],
          [166, 686],
        ]) {
          fleck(c, foot, x, y, 15, 2.4, p.ink, 0.87);
          fleck(c, foot, x - 3, y - 2, 12, 1.5, p.moss, 0.82);
        }
      }
      c.restore();
      line(c, [a, b], 2, p.bark, 0.86);
      line(c, [at(0, -1.6), at(1, -1.6)], 1.8, p.white, 0.89);
    }
  }
  function rail(side: number) {
    const at = (t: number, z: number) => bay(side, t, z);
    const n = side % 2 ? 3 : 7;
    const far = side === 1 || side === 2;
    for (let i = 0; i < n; i++) {
      const pos = (f: number, z: number) => at((i + f) / n, z);
      beam(pos(0, 2), pos(0, 26), 2.6);
      dot(c, ...pos(0, 27), 1.8, 1.6, timber, 0.94);
      if (side === 0 && i % 3 !== 1)
        line(
          c,
          [pos(0.17, 17), pos(0.17, 9), pos(0.6, 9), pos(0.6, 13), pos(0.41, 13)],
          1.35,
          timber,
          0.85,
        );
      else if (!far) beam(pos(0.53, 6), pos(0.53, 18), 1.45);
    }
    for (const z of far ? [5, 24] : [5, 18, 24]) beam(at(0, z), at(1, z), z === 24 ? 3.3 : 2.2);
    const below = (t: number, offset: number) => at(t, beamHeight - offset);
    beam(below(0, 11), below(1, 11), 3.2);
    beam(below(0, 0), below(1, 0), 8);
    if (far) return;
    for (let i = 1; i < n * 2; i++) {
      const t = i / (n * 2);
      line(c, [below(t, 4), below(t, 9), below(t + 0.025, 9), below(t + 0.025, 7)], 1.3, timber, 0.89);
    }
    for (const dir of [-1, 1]) {
      const x = dir < 0 ? 1 : 0;
      beam(below(x, 25), below(x + dir * 0.17, 9), 2.8);
      beam(below(x, 18), below(x + dir * 0.08, 9), 1.6);
    }
  }
  function column(i: number) {
    const at = (z: number) => bay(i, 0, z);
    const [x, y] = at(0);
    pool(c, x, y, 15, 3, p.ink, 0.64);
    beam(at(columnFoot), at(columnTop), 7.6);
    // 柱身中段留出褪色木纹，柱头与柱脚压深。
    drag(c, r, ...at(27), 0, -51, 7, p.light, 0.76);
    drag(c, r, ...at(columnTop - 29), 0, -44, 6, p.edge, 0.46);
    for (const [z, w] of [
      [2, 13],
      [5, 10],
      [beamHeight - 7, 13],
      [beamHeight - 3, 18],
      [beamHeight + 3, 24],
    ]) {
      const [u, v] = at(z);
      beam([u - w / 2, v], [u + w / 2, v + 0.5], 4);
    }
    line(c, [at(beamHeight - 21), at(beamHeight + 2)], 7, p.ink, 0.28);
  }
  plinth();
  c.globalAlpha = 0.28;
  rail(2);
  rail(1);
  c.globalAlpha = 0.55;
  column(2);
  column(3);
  c.globalAlpha = 0.88;
  rail(3);
  rail(0);
  column(0);
  column(1);

  function roof(side: 0 | 3) {
    const lip = curve(42, (t) => slope(side, t, 1));
    const hip = (t: number) => curve(20, (s) => slope(side, t, s));
    const outline = [...hip(0), ...lip, ...hip(1).reverse()];
    // 檐底从柱头挑至滴水，转角处正、侧面共用一根角梁。
    const a = bay(side, 0, beamHeight),
      b = bay(side, 1, beamHeight);
    wash([a, ...lip, b], p.bark, 0.72);
    if (side === 3) beam(a, lip[42], 5);
    beam(a, lip[0], 4.2);
    if (!side) beam(b, lip[42], 4.2);
    const eave = lip.map(
      ([x, y], i): Point => [
        x + (side ? 10 : -3) * Math.sin((i / 42) * Math.PI),
        y + 3 + 10 * Math.sin((i / 42) * Math.PI),
      ],
    );
    wash([...lip, ...eave.reverse()], p.bark, 0.82);
    line(c, shift(lip, 0, 4), 3.6, p.bark, 0.78);
    line(c, shift(lip, 0, 6), 1.3, p.edge, 0.68);
    for (let i = 1; i < 41; i += side ? 6 : 3) {
      const [x, y] = lip[i];
      line(
        c,
        [
          [x, y + 4],
          [x + (side ? 5 : -2), y + 6 + 5 * Math.sin((i / 42) * Math.PI)],
        ],
        3,
        timber,
        0.86,
      );
    }
    wash(outline, p.stone, 0.99);
    wash(outline, side ? p.ink : p.light, side ? 0.34 : 0.27);
    c.save();
    c.clip();
    // 瓦垄平行顺坡铺排，到戗脊处截断。靠上只留断笔与淡墨。
    const point = (t: number, s: number) => slope(side, 0.5 + (t - 0.5) / s, s);
    const n = side ? 21 : 32;
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n,
        start = Math.max(0.075, Math.abs(t * 2 - 1));
      const at = (s: number) => point(t, start + (1 - start) * s);
      const row = curve(9, at);
      line(c, row, 3 + r() * 3, j % 3 ? p.ink : p.white, 0.06 + r() * 0.19);
      for (let k = 0; k < 4; k++) {
        const s = r() * 0.97,
          a = at(s),
          b = at(Math.min(1, s + 0.12 + r() * 0.42));
        drag(
          c,
          r,
          ...a,
          b[0] - a[0],
          b[1] - a[1],
          3.5 + r() * 4,
          k % 2 ? p.white : p.ink,
          0.18 + r() * 0.38,
        );
        line(c, [a, b], 0.45 + r() * 0.86, k === 1 ? p.light : p.ink, 0.12 + r() * 0.31);
      }
      for (let s = start + 0.07 + r() * 0.08; s < 1; s += 0.088 + r() * 0.08) {
        if (r() < 0.38) continue;
        const a = point(t - 0.36 / n, s),
          b = point(t + 0.32 / n, s);
        line(c, [a, b], 0.8 + r(), r() < 0.55 ? p.ink : p.white, 0.13 + 0.33 * r());
      }
    }
    c.restore();
    line(c, shift(lip, 0, -1.7), 1.7, p.light, 0.62);
    line(c, lip, 3.3, p.ink, 0.78);
    for (let i = 0; i <= n; i++) {
      const [x, y] = slope(side, i / n, 1);
      dot(c, x, y + 0.7, side ? 1.72 : 2.72, 1.62 + r() * 1.4, p.ink, 0.61 + r() * 0.39);
      dot(c, x - 0.45, y + 0.3, 1.25, 0.96, p.light, 0.2 + 0.8 * r());
    }
    for (const t of side ? [0] : [0, 1]) {
      const edge = hip(t);
      line(c, edge, 4.9, p.ink, 0.83);
      line(c, shift(edge, 0, -1.7), 1.3, p.light, 0.95);
      for (let i = 3; i < 20; i += 2) line(c, edge.slice(i, i + 2), 2.4, p.edge, 0.23 + r() * 0.45);
      const [x, y] = edge[20];
      line(
        c,
        [
          [x + (t ? -4 : 4), y + 2],
          [x, y],
          [x + (t ? 3 : -3), y - 4],
        ],
        2.6,
        timber,
        0.95,
      );
    }
  }
  c.globalAlpha = 1;
  roof(3);
  roof(0);
  const [x, y] = slope(0, 0, 0);
  beam([x - 6, y], [x + 6, y], 4);
  dot(c, x, y - 6, 4, 5, timber, 1);
  dot(c, x, y - 13, 8, 8, p.bark, 0.93);
  dot(c, x - 1, y - 14, 5.9, 6, p.light, 0.79);
  dot(c, x, y - 12, 2.5, 3.4, p.ink, 0.94);
  c.restore();
}
