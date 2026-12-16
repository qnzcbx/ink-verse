import { inkHitMap } from '../brushes/inkHit';

// 画笔、随机序列、离屏投影均归当前实例所有。
export function createBoatArt(canvas, river, dark) {
  const state = { dark };
  const display = river.getContext('2d');
  let c, masterBoat, lamp, stamp, layout, active = [];
  const PI = Math.PI,
    TAU = PI * 2;

  // 沿用 plumModel.js 的曲线运算、噪声和按部件分种的墨粒。
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const add = ([x, y], [a, b]) => [x + a, y + b];
  const sub = ([x, y], [a, b]) => [x - a, y - b];
  const mul = ([x, y], s) => [x * s, y * s];
  const lengthOf = ([x, y]) => Math.hypot(x, y);
  const unit = (p) => mul(p, 1 / (lengthOf(p) || 1));
  const normal = ([x, y]) => [-y, x];
  const cubic = (a, b, c, d, t) =>
    mix(mix(mix(a, b, t), mix(b, c, t), t), mix(mix(b, c, t), mix(c, d, t), t), t);
  // 墨竹 的确定性噪声场，各岸与舟船分别取种。
  function hash(x, y, z) {
    let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1446648777)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function noise(x, y, z) {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = smooth(x - i),
      v = smooth(y - j);
    return lerp(
      lerp(hash(i, j, z), hash(i + 1, j, z), u),
      lerp(hash(i, j + 1, z), hash(i + 1, j + 1, z), u),
      v,
    );
  }
  function seedOf(id) {
    let n = 5381;
    for (const ch of id) n = Math.imul(n, 33) ^ ch.charCodeAt(0);
    return n;
  }

  function randomFor(id) {
    let n = seedOf(id);
    return () => {
      n ^= n << 13;
      n ^= n >>> 17;
      n ^= n << 5;
      return (n >>> 0) / 4294967296;
    };
  }

  // 暗夜用冷青灰作底，墨骨仍深于木色，月光只落在向上的棱面。
  const palettes = [
    {
      paper: '#f8f5f1',
      white: '#fffdf4',
      stone: '#535952',
      hill: '#6b7166',
      land: '#383c34',
      water: '#87847b',
      ink: '#242327',
      dark: '#464342',
      wood: '#857b73',
      rail: '#e0d6cb',
      plank: '#aaa49f',
      mat: '#d1c8bb',
      robe: '#a09f9a',
      silk: '#ded9d1',
      skin: '#e4cabb',
      lamp: '#ffedcb',
      joint: '#a8432f',
      bone: '#535f5e',
    },
    {
      paper: '#182329',
      white: '#d8ded5',
      stone: '#98a7a6',
      hill: '#819594',
      land: '#acb9b3',
      water: '#82999f',
      ink: '#090f14',
      dark: '#182126',
      wood: '#504940',
      rail: '#b5a38b',
      plank: '#6b6861',
      mat: '#59615f',
      robe: '#85908d',
      silk: '#acb5aa',
      skin: '#c7a896',
      lamp: '#ffc674',
      joint: '#e4976d',
      bone: '#b1c2bf',
    },
  ];
  let p = palettes[+dark],
    rand;
  const samples = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1), i));
  const brush = (path, color, alpha = 1, dry = 0) => new InkBrush(path).draw(color, alpha, dry);
  function grad(a, b, stops) {
    const g = c.createLinearGradient(...a, ...b);
    for (const [t, color] of stops) g.addColorStop(t, color);
    return g;
  }
  function clip(path, draw) {
    c.save();
    c.clip(path);
    draw();
    c.restore();
  }
  function surface(w, h, d = 1) {
    const sheet = document.createElement('canvas');
    sheet.width = Math.ceil(w * d);
    sheet.height = Math.ceil(h * d);
    const ctx = sheet.getContext('2d', { willReadFrequently: true });
    ctx.scale(d, d);
    ctx.lineJoin = ctx.lineCap = 'round';
    return ctx;
  }
  function edge(path, color, width, opacity = 1) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.globalAlpha = opacity;
    c.stroke(path);
  }
  function oval(x, y, w, h) {
    const path = new Path2D();
    path.ellipse(x, y, w, h, 0, 0, TAU);
    return path;
  }

  function range(a, b) {
    return lerp(a, b, rand());
  }
  function polygon(points) {
    const path = new Path2D();
    path.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) path.lineTo(...points[i]);
    path.closePath();
    return path;
  }
  function fill(path, color, opacity = 1) {
    c.fillStyle = color;
    c.globalAlpha = clamp(opacity);
    c.fill(path);
  }
  function dot(x, y, rx, ry, color, a, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, TAU);
    c.fillStyle = color;
    c.globalAlpha = clamp(a);
    c.fill();
  }
  function line(pts, width, color, a) {
    if (pts.length < 2) return;
    c.beginPath();
    c.moveTo(...pts[0]);
    for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.globalAlpha = clamp(a);
    c.stroke();
  }
  // 同一条样条可用于闭合外轮廓或带压力的开放笔路。
  function curve(nodes, closed = false, step = 3) {
    const pts = [],
      n = nodes.length,
      get = (i) => nodes[closed ? (i + n) % n : Math.max(0, Math.min(i, n - 1))];
    for (let i = 0; i < n - (closed ? 0 : 1); i++) {
      const a = get(i - 1),
        b = get(i),
        d = get(i + 1),
        e = get(i + 2);
      const count = Math.max(4, Math.ceil(lengthOf(sub(d, b)) / step));
      const ctrl = (v, t) =>
        add(v, mul(unit(t), Math.min(lengthOf(t) * 0.157, lengthOf(sub(d, b)) * 0.39)));
      const u = ctrl(b, sub(d, a)),
        v = ctrl(d, sub(b, e));
      for (let j = 0; j < count; j++) {
        const t = j / count,
          q = cubic(b.slice(0, 2), u, v, d.slice(0, 2), t);
        if (b.length === 3) q.push(lerp(b[2], d[2], t));
        pts.push(q);
      }
    }
    pts.push(closed ? pts[0] : nodes[n - 1]);
    return pts;
  }
  function frame(pts, i) {
    return normal(unit(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])));
  }
  function blot(x, y, size, color, a) {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = range(0.48, 1.3) * size;
      c.lineTo(x + Math.cos(i * PI / 4) * r, y + Math.sin(i * PI / 4) * r);
    }
    c.closePath();
    c.fillStyle = color;
    c.globalAlpha = clamp(a);
    c.fill();
  }
  function haze(x, y, w, h, angle, color, alpha) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(w, h);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(0.48, color + '95');
    g.addColorStop(1, color + '00');
    dot(0, 0, 1, 1, g, alpha);
    c.restore();
  }
  class InkBrush {
    // 以每个截面的法线展开笔腹，厚薄的变化与侧锋的偏移分开计算。
    constructor(path) {
      this.axis = curve(path, false, 2.6);
      this.rails = this.axis.map((_, i) => frame(this.axis, i));
      this.seed = rand() * 2209;
    }
    point(i, v, rough = 0, k = 0) {
      const q = this.axis[i],
        w = q[2];
      const grain =
        (noise(i * 0.19, k, this.seed | 0) - 0.5) * 0.98 +
        (noise(i * 0.73, 3 + k, this.seed | 0) - 0.5) * 0.46;
      return add(q, mul(this.rails[i], w * (v + rough * grain)));
    }
    ribbon(left, right, rough, from = 0, to = this.axis.length - 1) {
      const pts = [];
      for (let j = from; j <= to; j++) pts.push(this.point(j, left, rough, 1 + left * 11));
      for (let j = to; j >= from; j--) pts.push(this.point(j, right, rough, 2 + right * 7));
      return polygon(pts);
    }
    draw(color, alpha, dry) {
      const n = this.axis.length;
      if (!dry) {
        fill(this.ribbon(-0.5, 0.5, 0.075), color, alpha);
        return;
      }
      // 湿边叠染，墨骨偏在一侧。中间露纸、两端分毫。
      for (let k = 0; k < 4; k++) {
        const half = [0.93, 0.64, 0.46, 0.32][k],
          bias = (k - 1) * 0.05;
        fill(
          this.ribbon(-half + bias, half + bias, 0.24 + 0.19 * dry),
          color,
          alpha * [0.094, 0.22, 0.32, 0.28][k],
        );
      }
      const count = Math.min(38, Math.ceil(7 + dry * 12 + n * 0.12));
      for (let k = 0; k < count; k++) {
        const u = range(-0.66, 0.66),
          start = Math.floor(rand() * n * 0.69);
        const end = Math.min(n - 1, start + Math.ceil(n * range(0.08, 0.68)));
        const pts = [];
        for (let i = start; i <= end; i++) pts.push(this.point(i, u, 0.044, k));
        line(pts, range(0.27, 1.38), k % 6 === 1 ? p.white : color, alpha * range(0.09, 0.47) * dry);
        if (k % 3 === 0) {
          const q = pts[0];
          blot(...q, range(0.38, 1.85), color, alpha * range(0.2, 0.74));
        }
      }
    }
  }
  function relief(ctx, d) {
    const { width: w, height: h } = ctx.canvas;
    const wash = ctx.getImageData(0, 0, w, h),
      ink = wash.data,
      src = ink.slice();
    const tile = 256,
      grid = new Float32Array(tile * tile);
    for (let i = 0; i < grid.length; i++) grid[i] = noise((i % tile) * 0.093, (i >> 8) * 0.092, 85) - 0.5;
    for (let y = 6; y < h - 6; y++)
      for (let x = 6; x < w - 6; x++) {
        const i = (y * w + x) * 4;
        if (!src[i + 3]) continue;
        const fine = hash(x, y, 120) - 0.5;
        const flow = grid[((y & 255) << 8) + (x & 255)];
        const dry = grid[(((x * 4) & 255) << 8) + ((y * 4) & 255)];
        const r = 0.41 * d;
        const u = Math.round(r * (flow * 1.8 + dry * 0.96 + fine * 0.46)),
          v = Math.round(r * (dry * 1.53 + fine * 0.88));
        const j = i + 4 * (u + w * v);
        const lift = (flow + fine * 0.72) * 13 + dry * 12;
        for (let k = 0; k < 3; k++) ink[i + k] = src[i + k] * 0.34 + src[j + k] * 0.66 + lift;
        ink[i + 3] = src[i + 3] * 0.33 + src[j + 3] * 0.67;
      }
    ctx.putImageData(wash, 0, 0);
  }
  // 画稿水线为 y=0；s 沿龙骨从首到尾，z 从远舷 -1 到近舷 +1。
  class BoatHull {
    length = 356;
    rail(s, z = 1) {
      const u = 2 * s - 1,
        beam = Math.sin(PI * s) ** 0.72;
      return [this.length * s + z * 29 * beam, -26 - 9 * u ** 4 + 2 * u + z * 6.5 * beam];
    }
    keel(s) {
      const u = 2 * s - 1;
      return [this.length * s + 15 * Math.sin(PI * s), -1.2 - 8 * u ** 4 - 26 * u ** 10 + 2 * u];
    }
    far = samples(129, (t) => this.rail(t, -1));
    near = samples(129, (t) => this.rail(t));
    base = samples(129, (t) => this.keel(t));
    side = polygon([...this.near, ...this.base.slice().reverse()]);
    draw() {
      const seam = (v, t) => mix(this.rail(t), this.keel(t), v);
      fill(
        this.side,
        grad(
          [0, -31],
          [0, 0],
          [
            [0, p.wood],
            [0.28, p.dark],
            [0.58, p.plank],
            [0.85, p.wood],
            [1, p.plank],
          ],
        ),
      );
      clip(this.side, () => {
        haze(76, -12, 97, 17, 0.04, p.ink, 0.32);
        haze(279, -10, 86, 9, -0.06, p.rail, 0.4);
        for (let i = 0; i < 138; i++) {
          const q = seam(rand(), rand());
          haze(...q, range(2, 28), range(1, 5), range(-0.4, 0.4), i % 2 ? p.ink : p.rail, 0.26);
        }
        for (let i = 0; i < 275; i++) {
          const t = rand(),
            len = range(0.025, 0.38),
            v = rand();
          const pts = samples(13, (u) => {
            const q = seam(v, Math.min(1, t + len * u));
            q[1] += range(-0.26, 0.26) + u * range(-0.55, 0.55);
            return q;
          });
          line(pts, range(0.12, 1.24), i % 3 ? p.ink : p.rail, range(0.025, 0.19));
        }
        for (const v of [0.26, 0.66]) {
          const path = samples(100, (t) => seam(v, t));
          line(path, 1.1, p.ink, 0.22);
          line(
            path.map(([x, y]) => [x, y + 0.83]),
            0.49,
            p.rail,
            0.49,
          );
        }
        for (const t of [0.04, 0.08, 0.21, 0.47, 0.72, 0.91, 0.97]) {
          const a = seam(0.03, t),
            b = seam(0.99, t + 0.021);
          line([a, b], 0.72, p.ink, 0.31);
          for (const v of [0.18, 0.48, 0.81]) dot(...mix(a, b, v), 0.65, 0.49, p.ink, 0.52);
        }
      });
      line(this.base, 1.2, p.dark, 0.4);
      brush(
        [
          [0, -37, 1.2],
          [22, -31, 2],
          [80, -23, 1.9],
          [196, -19.5, 2.4],
          [289, -23, 1.3],
          [356, -33, 2],
        ],
        p.ink,
        0.68,
        0.58,
      );
      line(this.near, 2.15, p.dark, 0.83);
      line(
        this.near.map(([x, y]) => [x, y - 0.78]),
        0.88,
        p.rail,
        0.96,
      );
      for (const [x, y] of [this.near[0], this.near.at(-1)]) {
        dot(x, y, 2.3, 1.8, p.wood, 1);
        dot(x, y - 0.67, 1.65, 0.46, p.rail, 0.92);
      }
    }
  }
  class BoatDeck {
    constructor(hull) {
      this.hull = hull;
      this.floor = polygon([...hull.far, ...hull.near.slice().reverse()]);
      this.boards = samples(23, (t) => [hull.rail(t, -1), hull.rail(t)]);
    }
    draw() {
      {
        fill(
          this.floor,
          grad(
            [21, -25],
            [345, -25],
            [
              [0, p.rail],
              [0.3, p.plank],
              [0.55, p.dark],
              [0.82, p.wood],
              [1, p.rail],
            ],
          ),
        );
        line(this.hull.far, 2.5, p.wood, 0.92);
        line(this.hull.far, 0.75, p.rail, 1);
      }
      clip(this.floor, () => {
        for (const [a, b] of this.boards) {
          line([a, b], 0.66, p.ink, 0.65);
          line([add(a, [2, 0]), add(b, [2, 0])], 0.89, p.rail, 0.64);
        }
        {
          for (let i = 0; i < 190; i++) {
            const j = range(0.06, 0.9),
              z = range(-0.95, 0.97);
            line(
              [this.hull.rail(j, z), this.hull.rail(j + rand() * 0.09, z)],
              rand() * 0.66,
              i % 2 ? p.rail : p.dark,
              0.56,
            );
          }
          haze(193, -25, 129, 14, 0, p.ink, 0.48);
          haze(265, -27, 65, 10, 0, p.rail, 0.65);
          haze(114, -24, 52, 6, 0, p.dark, 0.72);
        }
      });
    }
  }
  // 篷脚取自同一截面的两舷，竹弓上的角度决定篾片的位置及缩短量。
  class BoatCanopy {
    stations = [0, 0.045, 0.21, 0.43, 0.49, 0.71, 0.89, 1];
    constructor(hull) {
      this.hull = hull;
    }
    bow(s, u) {
      const t = 0.444 + s * 0.358,
        ang = PI * u;
      const q = this.hull.rail(t, -Math.cos(ang));
      q[1] -= (79 + 0.9 * Math.sin(PI * s) + 0.48 * Math.sin(23 * s)) * Math.sin(ang);
      return q;
    }
    hoop(s, a = 0, b = 1) {
      return samples(61, (u) => this.bow(s, lerp(a, b, u)));
    }
    run(u, a = 0, b = 1) {
      return samples(26, (s) => this.bow(lerp(a, b, s), u));
    }
    inside() {
      for (const s of [1, 0.71, 0.46, 0.24, 0]) {
        const pts = this.hoop(s, 0, 0.51);
        line(pts, 1.86, p.dark, 0.64);
        line(pts.map(([x, y]) => [x - 0.6, y]), 0.66, p.rail, 0.88);
      }
      {
        const shade = polygon([
          ...this.hoop(0, 0.32, 0.5),
          ...this.run(0.5, 0, 0.35),
          ...this.hoop(0.35, 0.5, 0.32),
          ...this.run(0.32, 0, 0.35).reverse(),
        ]);
        fill(shade, p.dark, 0.53);
        for (let i = 0; i < 45; i++) {
          const s = range(0, 0.35);
          line(this.hoop(s, range(0.33, 0.42), 0.52), range(0.25, 1.25), i % 3 ? p.wood : p.ink, 0.45);
        }
      }
    }
    draw() {
      // 篷席下沿参差，船尾露出竹弓。留出灯光沿弧面透下来的空处。
      const hem = (s) => 0.959 - 0.021 * s ** 4 + 0.003 * Math.sin(31 * s) + 0.002 * Math.sin(122 * s);
      const roof = polygon([
        ...this.hoop(0, 0.48, hem(0)),
        ...samples(109, s => this.bow(s, hem(s))),
        ...this.hoop(1, 0.48, hem(1)).reverse(),
        ...this.run(0.48).reverse(),
      ]);
      {
        fill(
          roof,
          grad(
            [223, -106],
            [220, -19],
            [
              [0, p.rail],
              [0.085, p.plank],
              [0.36, state.dark ? p.wood : p.mat],
              [0.64, p.mat],
              [0.85, state.dark ? '#70736a' : '#e6dccd'],
              [1, p.wood],
            ],
          ),
        );
        clip(roof, () => {
          haze(186, -64, 34, 64, -0.28, p.ink, 0.33);
          haze(262, -52, 67, 42, -0.11, p.white, state.dark ? 0.14 : 0.76);
          haze(247, -91, 44, 12, 0, p.ink, 0.25);
          // 弧面用不等长的经篾擦出，横向压条仅局部见光。
          for (let i = 0; i < 570; i++) {
            const s = rand(),
              u = range(0.46, 0.99),
              v = Math.min(1, u + range(0.02, 0.43));
            const str = samples(19, (t) => {
              const a = this.bow(s + 0.0028 * Math.sin(t * 4 + i), lerp(u, v, t));
              return add(a, [range(-0.22, 0.22), range(-0.15, 0.15)]);
            });
            line(str, range(0.1, 1.13), i % 3 ? p.ink : p.white, range(0.023, 0.142));
          }
          for (let i = 0; i < 245; i++) {
            const s = rand(),
              u = range(0.5, 1);
            line(
              this.run(u, s, Math.min(1, s + rand() * 0.32)),
              range(0.12, 0.67),
              i % 2 ? p.white : p.ink,
              range(0.035, 0.18),
            );
          }
          for (const u of [0.57, 0.69, 0.86]) {
            line(this.run(u), 0.96, p.dark, 0.31);
            line(this.run(u + 0.004), 0.63, p.rail, 0.68);
          }
          for (let i = 0; i < 950; i++) {
            const pt = this.bow(rand(), range(0.49, 1));
            dot(...pt, range(0.1, 1.24), range(0.09, 0.49), i % 2 ? p.ink : p.white, rand() * 0.3);
          }
        });
      }
      for (const s of this.stations) {
        const pts = this.hoop(s, 0.48, 1);
        line(
          pts,
          s === 0 || s === 1 ? 2.25 : 1.22,
          p.dark,
          s === 0 ? 0.86 : s === 1 ? 0.58 : 0.26,
        );

        line(
          pts.map(([x, y]) => [x + 0.69, y]),
          0.74,
          p.rail,
          0.58,
        );
        for (const u of [0.57, 0.69, 0.86, 0.985]) {
          const [x, y] = this.bow(s, u);
          for (let i = -1; i <= 1; i++)
            line(
              [
                [x - 1.25, y - 0.05 + i * 0.61],
                [x + 1.5, y - 1 + i * 0.61],
              ],
              0.45,
              i ? p.wood : p.rail,
              0.66,
            );
        }
        const foot = this.bow(s, 1);
        dot(...foot, 1.16, 1.63, p.ink, 0.72);
      }
      {
        line(this.run(0.49), 1.1, p.dark, 0.45);
        line(samples(109, s => this.bow(s, hem(s))), 0.88, p.wood, 0.46);
        for (let i = 0; i < 37; i++) {
          const s = hash(i, 17, 4);
          const [x, y] = this.bow(s, hem(s));
          line([[x, y - 1], [x + s, y + 1 + 4 * hash(i, 7, 5)]], 0.48, p.wood, 0.69);
        }
        // 篷口探出的短篾沿半圆弧向内垂落。
        for (let i = 0; i < 16; i++) {
          const [x, y] = this.bow(0, 0.32 + i * 0.017);
          line([[x, y], [x - 4, y + 3 + hash(i, 7, 6) * 8]], 0.71, p.wood, 0.63);
        }
        for (let i = 0; i < 54; i++) {
          const s = rand();
          line(this.hoop(s, 0.47, range(0.49, 0.55)), range(0.19, 0.62), p.dark, 0.61);
        }
      }
    }
  }

  class BoatPassenger {
    constructor(hull) {
      this.seat = hull.rail(0.324, 0.1);
    }
    draw() {
      c.save();
      c.translate(...this.seat);
      c.transform(0.985, 0, 0.028, 1.015, -1, 0);
      // 面朝船首，衣领、宽袖与屈膝分别落笔。
      const cloth = (nodes, paint, alpha = 0.88) => {
        const path = polygon(curve(nodes, true, 0.72));
        {
          fill(path, paint, 1);
          edge(path, p.dark, 0.48, alpha);
        }
        return path;
      };
      const robe = cloth(
        [
          [-27, 0],
          [-32, -5],
          [-28, -12],
          [-20, -13],
          [-13, -18],
          [-7, -31],
          [1, -39],
          [9, -41],
          [15, -37],
          [20, -25],
          [21, -13],
          [25, -3],
          [29, 1],
          [21, 2],
          [12, 1],
          [5, 2],
          [-8, 2],
        ],
        grad(
          [-14, -31],
          [15, 1],
          [
            [0, p.silk],
            [0.32, p.robe],
            [0.64, p.robe],
            [1, p.silk],
          ],
        ),
      );

        clip(robe, () => {
          haze(6, -26, 13, 22, 0.45, p.dark, 0.39);
          haze(17, -21, 6, 19, -0.28, p.silk, 0.68);
          haze(-16, -6, 21, 8, 0, p.silk, 0.5);
          for (let i = 0; i < 100; i++) {
            let x = range(-19, 21),
              y = range(-38, 0);
            line(
              [
                [x, y],
                [x + range(-4, 2), y + rand() * 9],
              ],
              rand() * 0.8,
              i % 3 ? p.dark : p.rail,
              rand() * 0.3,
            );
          }
        });
      cloth(
        [
          [-3, -47],
          [-2, -51],
          [2, -54],
          [8, -52],
          [10, -46],
          [8, -41],
          [10, -38],
          [3, -36],
          [2, -41],
          [-2, -41],
          [-3, -44],
          [-4.5, -45.5],
        ],
        p.skin,
      );
      cloth(
        [
          [-3, -50],
          [-1, -54],
          [2, -56],
          [8, -55],
          [11, -51],
          [10, -46],
          [8, -42],
          [4, -42],
          [2, -47],
          [0.5, -48],
          [0, -45],
          [-1, -47],
        ],
        p.ink,
      );
      cloth(
        [
          [5, -55],
          [5, -59],
          [8, -61],
          [11, -59],
          [10, -56],
          [8, -54],
        ],
        p.ink,
      );
      cloth(
        [
          [0, -38],
          [7, -42],
          [12, -41],
          [14, -38],
          [8, -39],
          [2, -36],
        ],
        p.silk,
      );
      cloth(
        [
          [-26, -10],
          [-33, -11],
          [-35, -14],
          [-34, -16],
          [-32, -13],
          [-27, -13],
          [-24, -12],
        ],
        p.skin,
      );
      cloth(
        [
          [-5, -32],
          [-10, -24],
          [-15, -18],
          [-23, -15],
          [-27, -16],
          [-29, -8],
          [-24, -1],
          [-16, 0],
          [-7, -3],
          [-1, -13],
          [4, -26],
          [4, -33],
        ],
        grad(
          [-21, -14],
          [2, -5],
          [
            [0, p.silk],
            [0.42, p.robe],
            [0.76, p.plank],
            [1, p.robe],
          ],
        ),
        0.45,
      );
      for (const path of [
        [
          [-22, -15, 0.35],
          [-23, -9, 1.28],
          [-21, -4, 0.2],
        ],
        [
          [-18, -14, 0.25],
          [-18, -8, 0.92],
          [-14, -6, 0.66],
          [-9, -9, 0.2],
        ],
        [
          [-15, -12, 0.18],
          [-10, -14, 0.87],
          [-5, -24, 1.05],
          [1, -32, 0.18],
        ],
        [
          [-6, -7, 0.12],
          [-2, -14, 1.23],
          [3, -18, 0.15],
        ],
        [
          [7, -34, 0.19],
          [9, -28, 1],
          [4, -18, 0.24],
        ],
        [
          [14, -34, 0.4],
          [13, -22, 1.03],
          [6, -14, 0.81],
          [-2, -12, 0.28],
        ],
        [
          [-3, -11, 0.53],
          [7, -10, 1.26],
          [15, -15, 0.29],
        ],
        [
          [-4, -10, 0.33],
          [2, -5, 0.99],
          [4, 1, 0.22],
        ],
        [
          [6, -8, 0.28],
          [12, -2, 0.94],
          [16, -2, 0.35],
          [16, -13, 0.2],
        ],
        [
          [16, -25, 0.25],
          [18, -8, 1.46],
          [21, 0, 0.18],
        ],
      ]) {
        brush(path, p.ink, 0.58);
        brush(
          path.map(([x, y, w]) => [x + 0.81, y + 0.67, w]),
          p.silk,
          0.62,
        );
      }
      {
        brush(
          [
            [-1, -54, 0.16],
            [4, -55, 0.49],
            [9, -51, 0.08],
          ],
          p.silk,
          0.45,
        );
        brush(
          [
            [5, -57, 0.1],
            [9, -60, 0.69],
            [11, -59, 0.15],
          ],
          p.rail,
          0.49,
        );
        line(
          [
            [2, -57],
            [14, -55.5],
          ],
          0.68,
          p.rail,
          1,
        );
        dot(14, -55.5, 0.8, 0.76, p.wood, 1);
        brush(
          [
            [14, -36, 0.16],
            [17, -28, 1.31],
            [18, -19, 0.26],
          ],
          p.silk,
          0.89,
        );
        dot(-2.35, -47, 0.49, 0.22, p.ink, 0.74);
        line([[-1, -48], [-1.4, -45], [0, -43]], 0.51, p.ink, 0.82);
        line([[-32, -11], [-33, -9], [-36, -8]], 0.69, p.dark, 0.76);
        line([[11, -6], [15, -4], [17, -8], [17, -13]], 0.64, p.dark, 0.72);
        line([[-5, -10], [1, -8], [4, -3]], 0.58, p.dark, 0.73);
      }
      c.restore();
    }
  }
  class BoatOar {
    constructor(hull) {
      this.pin = add(hull.rail(0.854), [0, -4]);
      this.end = [382, 1.4];
      this.dir = unit(sub(this.end, this.pin));
      this.start = add(this.pin, mul(this.dir, -41));
      this.blade = add(this.end, mul(this.dir, -33));
    }
    draw() {
      const n = normal(this.dir),
        q = (origin, x, y) => add(add(origin, mul(this.dir, x)), mul(n, y));
      const pivot = polygon([
        q(this.pin, -2, 1),
        add(this.pin, [-2, -7]),
        add(this.pin, [1, -7]),
        q(this.pin, 1, 2),
      ]);
      const oar = polygon([
        q(this.start, 0, -1.35),
        q(this.blade, 0, -1.06),
        q(this.blade, 9, -2.52),
        q(this.end, -5, -2.42),
        q(this.end, 1, 0.5),
        q(this.end, -4, 2),
        q(this.blade, 10, 2.7),
        q(this.blade, 0, 1.35),
        q(this.start, 0, 1.12),
      ]);
      fill(pivot, p.wood);

      fill(
        oar,
        grad(this.start, this.end, [
          [0, p.wood],
          [0.3, p.dark],
          [0.76, p.wood],
          [1, p.plank],
        ]),
      );
      edge(oar, p.ink, 0.41, 0.74);
      line([q(this.start, 0, -0.68), q(this.end, -1, -1)], 0.52, p.rail, 0.89);
      for (let j = 0; j < 9; j++)
        line(
          [q(this.blade, 6, range(-2, 2)), q(this.end, -rand() * 12, range(-2, 2))],
          0.32,
          p.dark,
          0.6,
        );
      for (let j = -2; j <= 2; j++)
        line([q(this.pin, j, -2), q(this.pin, j + 0.6, 2)], 0.77, j % 2 ? p.wood : p.rail, 0.98);
    }
  }
  class BoatLantern {
    constructor(hull) {
      this.base = hull.rail(0.817, 0.11);
      this.tip = [333, -130];
      const [x, y] = this.base;
      this.post = [
        [x, y, 2.45],
        [x - 0.7, -93, 1.88],
        [x - 1, -123, 1.22],
      ];
      this.arm = [
        [x - 1, -115, 1.3],
        [x + 8, -126, 1.44],
        [316, -129, 1.23],
        [338, -130, 0.98],
      ];
    }
    pole() {
      const col = p.dark;
      for (const path of [this.post, this.arm]) {
        brush(path, col, 1);

          brush(
            path.map(([x, y, w]) => [x + 1, y, w * 0.57]),
            p.rail,
            0.95,
          );
      }
      const x = this.base[0];
      line(
        [
          [x - 1, -108],
          [x + 13, -127],
        ],
        0.67,
        col,
        0.92,
      );
      for (let i = 0; i < 5; i++)
        line(
          [
            [x - 2, -119 + i * 0.92],
            [x + 1, -119 + i * 0.92],
          ],
          0.64,
          i % 2 ? p.rail : p.ink,
          0.9,
        );
    }
    shade() {
      line(
        [
          [0, 0],
          [0, 8],
        ],
        0.85,
        state.dark ? p.rail : p.dark,
        1,
      );
      line(
        [
          [-4, 13],
          [0, 8],
          [4, 13],
        ],
        0.54,
        state.dark ? p.rail : p.wood,
        0.92,
      );
      const shell = polygon(
        curve(
          [
            [-5, 14],
            [5, 14],
            [8.3, 17],
            [8.3, 38],
            [5, 42],
            [-5, 42],
            [-8.4, 38],
            [-8.4, 17],
          ],
          true,
          0.5,
        ),
      );
      {
        fill(
          shell,
          grad(
            [-8, 25],
            [8, 25],
            [
              [0, state.dark ? '#cc9154' : '#dbc7a3'],
              [0.17, p.lamp],
              [0.48, '#fff8da'],
              [0.84, p.lamp],
              [1, state.dark ? '#ce8e4a' : '#ddc8a4'],
            ],
          ),
        );
        haze(0, 30, 9.6, 14, 0, '#fffdeb', 0.95);
        edge(shell, p.wood, 0.45, 0.71);
        for (let i = -2; i <= 2; i++)
          line(
            [
              [i * 2.5, 14],
              [i * 3.27, 20],
              [i * 3.27, 36],
              [i * 2.5, 42],
            ],
            0.34,
            '#a96329',
            0.41,
          );
        for (let i = 0; i < 17; i++)
          line(
            [
              [-8, 17 + 1.34 * i],
              [8, 17 + 1.34 * i],
            ],
            0.22,
            p.wood,
            0.24,
          );
      }
      for (const y of [14, 42]) {
        const cap = polygon([
          [-6, y - 1.4],
          [6, y - 1.4],
          [5, y + 1.5],
          [-5, y + 1.5],
        ]);
        {
          fill(cap, p.dark);
          line(
            [
              [-5, y],
              [5, y],
            ],
            0.5,
            p.rail,
            0.9,
          );
        }
      }
      line(
        [
          [0, 43],
          [0, 46],
        ],
        0.58,
        p.wood,
        0.88,
      );
      dot(0, 46, 0.98, 1.36, p.wood, 0.93);
    }
  }
  class Boat {
    hull = new BoatHull();
    deck = new BoatDeck(this.hull);
    canopy = new BoatCanopy(this.hull);
    passenger = new BoatPassenger(this.hull);
    oar = new BoatOar(this.hull);
    lamp = new BoatLantern(this.hull);
    paint() {
      rand = randomFor('black-awning');
      this.deck.draw();
      this.canopy.inside();
      this.lamp.pole();
      this.passenger.draw();
      this.canopy.draw();
      this.hull.draw();
      this.oar.draw();
    }
  }
  const boat = new Boat();
  // 山脊湿墨与渗边共用细纹场，只在静景上叠染，透明底也保留山脚的空隙。
  const fibres = new Float32Array(256 * 256);
  for (let i = 0; i < fibres.length; i++) {
    const x = i & 255, y = i >> 8;
    fibres[i] = noise(x * 0.173, y * 0.21, 61) * 0.59 + hash(x, y, 62) * 0.41;
  }
  function slopeWash(points, floor, min, weight, seed, stone) {
    const left = Math.floor(points[0][0]);
    const top = Math.floor(min) - 4;
    const w = Math.ceil(points.at(-1)[0]) - left;
    const h = floor - top;
    const sheet = surface(w, h);
    const wash = sheet.createImageData(w, h);
    const rgb = parseInt((stone ? p.land : p.stone).slice(1), 16);
    const depth = Math.min(h, stone ? 102 : 153);
    for (let col = 0, i = 0; col < w; col++) {
      const x = left + col;
      while (i + 1 < points.length && points[i][0] < x) i++;
      const y0 = points[i][1];
      const run = floor - y0;
      if (run <= 0) continue;
      // 顶部以山势定浓淡，坡脚的云带横向延伸，避开等距描边。
      const pool = noise(x * 0.016, seed, 17);
      const reach = Math.min(run, depth * (0.65 + pool * 0.53));
      const tone = weight * points[i][2] * smooth(run / (stone ? 31 : 55)) * (stone ? 0.56 : 0.98);
      const cloud = 0.026 * x + 0.004 * y0;
      // 大尺度云气隔八行取样，细纹逐像素着墨。
      const first = Math.floor(y0) - 3;
      let wet = noise(cloud + first * 0.012, first * 0.026, seed);
      let step = 0;
      for (let y = first; y < y0 + reach; y++, wet += step) {
        if ((y - first) % 8 === 0) {
          step = (noise(cloud + (y + 8) * 0.012, (y + 8) * 0.026, seed) - wet) / 8;
        }
        const t = (y - y0) / reach;
        const tooth = fibres[((y & 255) << 8) | ((x + seed) & 255)];
        const edge = smooth((y - y0 + 3 * tooth) / 2.8);
        const fog = 1 - smooth(t + (wet - 0.5) * 0.26);
        const ink = edge * fog * (0.39 + 0.58 * wet + 0.74 * tooth);
        const k = ((y - top) * w + col) * 4;
        wash.data[k] = rgb >> 16;
        wash.data[k + 1] = (rgb >> 8) & 255;
        wash.data[k + 2] = rgb & 255;
        wash.data[k + 3] = 255 * tone * ink;
      }
    }
    sheet.putImageData(wash, 0, 0);
    c.globalAlpha = 1;
    c.drawImage(sheet.canvas, left, top);
  }

  // 远山的轮廓逐层退入纸色。岸、亭、芦苇各自拥有局部坐标。
  function ridge(nodes, floor, weight, seed, stone = false) {
    rand = randomFor('shore' + seed);
    weight *= state.dark ? (stone ? 0.66 : 0.48) : stone ? 0.76 : 0.64;
    const points = curve(nodes, false, 1.35).map(([x, y]) => {
      const grain =
        (noise(x * 0.025, seed, 3) - 0.5) * 10 + (noise(x * 0.15, seed, 9) - 0.5) * 4 + range(-1.1, 1.1);
      const left = nodes[0][0],
        right = nodes.at(-1)[0];
      // 两段岩台交界只退墨，不把两端弯到坡底形成交叉的尖角。
      const fade = Math.min(
        left < 0 ? 1 : smooth((x - left) / (stone ? 114 : 206)),
        right > 1672 ? 1 : smooth((right - x) / 155),
      );
      return [x, y + grain * (stone ? 1.1 : 1), fade];
    });
    const min = Math.min(...points.map((q) => q[1])),
      height = floor - min;
    const path = polygon([...points, [points.at(-1)[0], floor], [points[0][0], floor]]);
    const ink = stone ? p.land : p.stone;
    slopeWash(points, floor, min, weight, seed, stone);
    clip(path, () => {
      for (let i = 0; i < points.length * 1.82; i++) {
        const [x, y, fade] = points[Math.floor(rand() * points.length)],
          v = rand() ** 1.65;
        const a = weight * fade * (1 - v) * rand() * clamp((floor - y) / 48);
        const depth = y + (floor - y) * v;
        dot(x, depth, range(1, 9), range(0.65, 5), i % 5 ? ink : p.paper, a * 0.16, range(-1.2, 0.8));
        if (i % 4 === 0)
          line(
            [
              [x, depth],
              [x - 2, depth + 3],
              [x - 1 - 8 * v, depth + 4 + v * 9],
            ],
            range(0.3, 1.9),
            ink,
            a * 0.11,
          );
      }
    });
    for (const [j, [x, y, fade]] of points.entries()) {
      const v = fade * clamp((floor - y) / height) * noise(x * 0.046, y * 0.02, seed);
      dot(x, y + 1, range(0.56, 3.5), range(0.5, 4.1), ink, weight * v * range(0.1, 0.67));
      if (j % 5 === 1) haze(x, y + 9, range(6, 28), range(4, 21), -0.6, ink, weight * v * 0.22);
    }
    return points;
  }
  // 每棵树沿自己的主干生枝。端梢分簇点叶，朝江面的一侧留些枯梢。
  function tree(x, y, h, lean, seed, alpha) {
    rand = randomFor('bank-tree-' + seed);
    const ink = p.land,
      grey = p.stone,
      a = alpha * (state.dark ? 0.66 : 0.87);
    const spread = range(1.03, 1.29);
    const bend = range(-0.073, 0.073);
    const trunk = curve(
      [
        [x, y + 1, h * 0.035],
        [x + lean * 0.28 + bend * h, y - h * 0.205, h * 0.026],
        [x + lean * 0.48 - bend * h * 0.39, y - h * 0.38, h * 0.021],
        [x + lean * 0.84 + bend * h * 0.21, y - h * 0.56, h * 0.016],
        [x + lean * 0.78 - bend * h * 0.63, y - h * 0.685, h * 0.009],
        [x + lean, y - h * 0.8, 0.14],
      ],
      false,
      1.7,
    );
    const on = (path, u) => path[Math.round(u * (path.length - 1))].slice(0, 2);
    function wood(axis, opacity) {
      // 一侧留出断续的树皮高光，枝节处积墨。
      const left = [],
        right = [];
      for (const [i, q] of axis.entries()) {
        const n = frame(axis, i),
          half = q[2] * range(0.4, 0.585);
        left.push(add(q, mul(n, half)));
        right.push(add(q, mul(n, -half)));
      }
      fill(polygon([...left, ...right.slice().reverse()]), ink, opacity);
      line(right, Math.max(0.3, h * 0.004), ink, opacity * 0.72);
      if (axis[0][2] > 2)
        line(left.slice(1, Math.ceil(axis.length * 0.68)), 0.68, p.paper, opacity * 0.78);
    }
    function leaves(tip, r, angle, k) {
      const tone = range(0.53, 0.97) * k * (state.dark ? 0.49 : 0.64);
      haze(...tip, r * 1.31, r * 0.65, angle, grey, a * tone * 0.21);
      for (let i = 0; i < 4; i++) {
        const sx = range(-0.98, 0.98) * r,
          sy = sx * angle + range(-0.47, 0.47) * r;
        const center = add(tip, [sx, sy]);
        const size = r * range(0.32, 0.66);
        dot(...center, size, size * 0.53, grey, a * tone * range(0.06, 0.17), angle);
        for (let j = 0; j < 9; j++) {
          const u = range(-1, 1),
            v = range(-0.57, 0.57);
          const [px, py] = add(center, [u * size, (v + angle * u) * size]);
          const w = range(0.059, 0.168) * r;
          dot(
            px,
            py,
            w,
            w * range(0.31, 0.73),
            j === 0 ? p.paper : ink,
            a * tone * range(0.58, 1.48),
            angle + range(-0.66, 0.66),
          );
          if (j === 2) blot(px + w * 0.75, py - w * 0.4, w * 0.69, ink, a * tone * 0.65);
        }
      }
    }
    wood(trunk, a * 0.94);
    const count = h > 80 ? 8 : 5;
    const sign = seed % 2 ? 1 : -1;
    for (let i = 0; i < count; i++) {
      const u = lerp(0.22, 0.92, (i + rand() * 0.52) / count),
        origin = on(trunk, u);
      const side = (i % 2 ? 1 : -1) * sign;
      const dx = side * h * spread * range(0.135, 0.34) * (1 - 0.38 * u),
        dy = -h * range(0.109, 0.254);
      const end = add(origin, [dx, dy]);
      const width = h * (0.023 - 0.012 * u);
      const branch = curve(
        [
          [...origin, width],
          [...add(origin, [dx * 0.37, dy * 0.57]), width * 0.69],
          [...add(origin, [dx * 0.72, dy * 0.63]), width * 0.39],
          [...end, 0.13],
        ],
        false,
        1.5,
      );
      wood(branch, a * range(0.66, 1));
      dot(...origin, width * 0.72, width * 0.44, ink, 0.38 * a);
      const bare = i === 0 && seed % 3 !== 0;
      for (let j = 0; j < 3; j++) {
        const root = on(branch, 0.37 + j * 0.29);
        const tip = add(root, [dx * range(-0.26, 0.46), -h * range(0.045, 0.14)]);
        const joint = add(mix(root, tip, 0.57), [h * range(-0.028, 0.028), h * 0.017]);
        brush(
          [
            [...root, width * 0.53],
            [...joint, width * 0.29],
            [...tip, 0.06],
          ],
          ink,
          a * 0.91,
        );
        if (!bare && rand() < 0.84)
          leaves(tip, h * range(0.066, 0.131), range(-0.41, 0.17), range(0.73, 1.19));
      }
      if (!bare) leaves(end, h * range(0.081, 0.137), range(-0.37, 0.26), 0.95);
    }
    leaves(on(trunk, 1), h * 0.125, -0.22, 1);
    // 树根隐进坡上的碎石和低灌木。
    haze(x, y - 3, h * 0.165, h * 0.075, 0.08, grey, a * 0.64);
    for (const side of [-1, 1]) {
      brush(
        [
          [x, y + 1, h * 0.018],
          [x + side * h * 0.014 + bend * h * 0.13, y - h * 0.029, h * 0.026],
          [x + side * h * 0.097, y + h * 0.026, 0.13],
        ],
        ink,
        a * 0.69,
      );
      leaves([x + side * h * 0.069, y - h * 0.035], h * 0.064, 0.12, 0.72);
    }
  }
  function pavilion(x, y) {
    c.save();
    c.translate(x, y);
    const ink = p.land;
    for (const dx of [-15, -10, 10, 15]) {
      line(
        [
          [dx, 0],
          [dx, -24],
        ],
        1.54,
        ink,
        0.54,
      );
      dot(dx, 0, 2, 1, ink, 0.6);
    }
    for (const h of [0, -5, -22, -24])
      line(
        [
          [-21, h],
          [21, h],
        ],
        1.12,
        ink,
        0.42,
      );
    for (let i = -19; i < 20; i += 4)
      line(
        [
          [i, 0],
          [i, -5],
        ],
        0.7,
        ink,
        0.44,
      );
    fill(
      polygon(
        curve(
          [
            [-30, -29],
            [-19, -28],
            [-4, -35],
            [0, -39],
            [5, -35],
            [20, -28],
            [30, -29],
            [23, -25],
            [0, -24],
            [-23, -25],
          ],
          true,
          1,
        ),
      ),
      ink,
      0.5,
    );
    for (let i = -6; i <= 6; i++)
      line(
        [
          [i * 0.56, -35],
          [i * 3.94, -25],
        ],
        0.66,
        p.paper,
        0.48,
      );
    brush(
      [
        [-31, -31, 0.16],
        [-23, -26, 1.7],
        [0, -25, 2],
        [24, -26, 1.48],
        [31, -31, 0.21],
      ],
      ink,
      0.66,
    );
    dot(0, -40, 1.67, 2.4, ink, 0.7);
    line(
      [
        [-24, 0],
        [26, 0],
      ],
      2.6,
      ink,
      0.55,
    );
    c.restore();
  }
  function bank() {
    ridge(
      [
        [-50, 534],
        [16, 511],
        [88, 523],
        [158, 536],
        [243, 539],
        [337, 548],
        [450, 565],
        [624, 578],
      ],
      582,
      0.46,
      22,
      true,
    );
    for (const [i, [x, y, h, lean, a]] of [
      [25, 517, 62, -3, 0.22],
      [79, 523, 65, 2, 0.26],
      [101, 527, 134, 16, 0.41],
      [149, 547, 102, 27, 0.49],
      [169, 544, 79, -7, 0.38],
      [185, 545, 127, 54, 0.53],
      [215, 541, 60, -6, 0.38],
      [355, 552, 34, 6, 0.48],
      [383, 559, 41, -10, 0.52],
      [460, 567, 21, 3, 0.41],
    ].entries())
      tree(x, y, h, lean, i, a);
    // 岸边疏树与低坡在雾里相接。
    tree(115, 525, 110, -32, 41, 0.24);
    haze(23, 501, 92, 48, 0, p.stone, 0.12);
    haze(176, 459, 40, 32, -0.28, p.land, 0.16);
    pavilion(303, 543);
    haze(304, 544, 61, 23, 0.08, p.stone, 0.16);
    rand = randomFor('bank');
    for (let j = 0; j < 680; j++) {
      const t = rand(),
        x = t * 612,
        y = 516 + 60 * t + rand() * 34 * (1 - t);
      dot(
        x,
        y,
        range(0.7, 6),
        range(0.5, 2.5),
        j % 5 ? p.land : p.white,
        range(0.03, 0.17) * (1 - t * 0.8),
        range(-0.45, 0.45),
      );
    }
    const stream = rand;
    rand = randomFor('shingle');
    // 岸脚碎石露出水面，亭下留一小段斜向的浅滩。
    for (const [x, y, w, h] of [
      [48, 541, 153, 33], [148, 554, 52, 18], [323, 556, 72, 14],
      [67, 563, 171, 23], [283, 566, 54, 15],
      [387, 566, 87, 10], [495, 574, 108, 5],
    ]) haze(x, y, w, h, 0.12, p.land, state.dark ? 0.14 : 0.18);
    for (const [x, y, w, angle] of [
      [118, 545, 31, 0.26], [164, 555, 27, 0.16], [212, 548, 22, 0.12],
      [268, 570, 29, 0.28], [351, 558, 20, 0.31], [467, 575, 38, 0.04],
    ]) {
      for (let i = 0; i < 27; i++) {
        const dx = range(-w, w);
        dot(x + dx, y + dx * angle + range(-3, 3), range(0.6, 5.2), range(0.35, 2.5),
          i % 6 ? p.land : p.paper, range(0.05, 0.27), angle + range(-0.42, 0.45));
      }
    }
    // 浅滩一直没入水线，避免岸与倒影之间出现一条空白。
    haze(109, 573, 231, 15, 0.006, p.stone, 0.14);
    haze(379, 577, 164, 6, 0, p.stone, 0.12);
    rand = stream;
    for (let i = 0; i < 190; i++) {
      const x = rand() * 560;
      dot(
        x,
        579 + rand() ** 2 * 37,
        range(1, 42),
        range(0.15, 1.02),
        i % 3 ? p.stone : p.white,
        rand() * 0.042,
      );
    }
  }
  function moon(x, y, r) {
    rand = randomFor('moon');
    if (!state.dark) haze(x, y, r * 2.94, r * 2.5, 0, p.hill, 0.102);
    haze(x, y, r * 2.35, r * 2.35, 0, p.white, state.dark ? 0.094 : 0.19);
    const orb = oval(x, y, r, r);
    fill(orb, state.dark ? '#e5e0cd' : '#fffdf6', state.dark ? 0.67 : 0.95);
    clip(orb, () => {
      for (let i = 0; i < 118; i++) {
        const a = rand() * TAU,
          d = rand() * r;
        dot(
          x + Math.cos(a) * d,
          y + Math.sin(a) * d,
          r * rand() * 0.18,
          r * rand() * 0.17,
          p.hill,
          rand() * 0.036,
          a,
        );
      }
    });
    for (let i = 0; i < 53; i++) {
      const v = i % 2 ? 1 : -1;
      dot(
        x + v * r * range(0.1, 3.8),
        y + r * ((v > 0 ? 1.3 : 0.5) + range(-0.16, 0.15)),
        r * range(0.32, 2.45),
        r * range(0.01, 0.07),
        state.dark ? p.stone : p.white,
        rand() * (state.dark ? 0.127 : 0.32),
        range(-0.045, 0.045),
      );
    }
  }
  // 穗轴沿苇秆末端的切向接笔。每束小穗先挑起，再随分量垂下。
  function plume(top, tangent, length, fall, opacity) {
    const gold = state.dark ? '#c1b49e' : '#8b735d';
    const end = add(top, [length, fall]);
    const axis = (t) =>
      cubic(
        top,
        add(top, mul(tangent, length * 0.42)),
        add(end, [-length * 0.34, -length * 0.22]),
        end,
        t,
      );
    line(samples(25, axis), 0.69, gold, opacity * 0.75);
    const tufts = Math.round(range(16, 24));
    for (let j = 0; j < tufts; j++) {
      const t = (j + rand() * 0.95) / tufts;
      const a = axis(t);
      const span = length * range(0.24, 0.5) * (1 - 0.51 * t);
      const spread = range(-0.84, 1.27);
      const tip = add(a, [span, span * (range(-0.1, 0.27) + t * 0.31 + spread * 0.52)]);
      const mid = add(mix(a, tip, 0.49), [0, -span * range(0.13, 0.29)]);
      const strength = opacity * range(0.21, 0.56);
      const w = span * range(0.068, 0.126);
      haze(...mid, span * 0.62, w, Math.atan2(tip[1] - a[1], span), gold, strength * 0.31);
      brush(
        [
          [...a, 0.27],
          [...mid, w],
          [...tip, 0.055],
        ],
        gold,
        strength * 0.86,
      );
      for (let k = 0; k < 4; k++) {
        const offset = range(-1.45, 1.45) * w;
        const q = add(mid, [range(-2, 2), offset * 0.68]);
        const tail = add(tip, [range(-0.2, 0.42) * span, offset + range(-1, 2)]);
        brush(
          [
            [...a, 0.14],
            [...q, range(0.27, 1.08)],
            [...tail, 0.045],
          ],
          k === 2 ? p.rail : gold,
          strength * range(0.47, 0.94),
        );
      }
    }
    // 穗心积一点淡赭，在穗轴两侧疏点籽粒，细芒断续留白。
    const tint = state.dark ? '#e2d5b8' : '#7c6a54';
    for (let j = 0; j < 39; j++) {
      const t = rand(),
        pt = axis(t),
        width = Math.sin(t * PI) * length * 0.073;
      const px = pt[0] + width * range(-0.48, 1.69),
        py = pt[1] + width * range(-0.69, 1.42);
      const angle = range(-0.6, 0.23) + 0.64 * t;
      const scale = length * range(0.008, 0.029);
      dot(px, py, scale, scale * 0.41, tint, opacity * range(0.22, 0.55), angle);
      if (j % 4 === 0)
        line(
          [
            [px, py],
            [px + scale * 3.3, py + angle * scale * 3],
          ],
          0.44,
          tint,
          opacity * 0.53,
        );
    }
  }
  // 高苇只在换景时落笔。茎叶保留笔锋轮廓，细碎的穗芒合成一张小图。
  const tallReeds = [];
  const plumeBox = { x: 16, y: 84, w: 176, h: 148 };
  function pivotAt([x, y], angle) {
    c.translate(x, y);
    c.rotate(angle);
    c.translate(-x, -y);
  }
  function swayReeds(time) {
    if (!tallReeds.length) return;
    c.save();
    c.imageSmoothingQuality = 'medium';
    c.lineCap = c.lineJoin = 'round';
    const breeze = smooth(time / 1.6) * (0.67 + 0.33 * Math.sin(time * 0.39));
    for (const reed of tallReeds) {
      // 风从左往右掠过，叶梢与穗头比苇秆稍迟回落。
      const t = time - reed.root[0] * 0.0036;
      const wave = 0.024 * Math.sin(t * 1.02) + 0.007 * Math.sin(t * 1.81 + reed.phase);
      c.setTransform(reed.matrix);
      pivotAt(reed.root, breeze * wave);
      for (const part of reed.parts) {
        c.save();
        if (part.joint) pivotAt(part.joint, breeze * 0.015 * Math.sin(t * 1.43 - part.delay));
        fill(part.path, reed.color, part.alpha);
        if (part.highlight) line(...part.highlight);
        c.restore();
      }
      pivotAt(reed.top, breeze * 0.019 * Math.sin(t * 1.02 - 0.56));
      c.globalAlpha = 1;
      c.drawImage(reed.head, reed.top[0] - plumeBox.x, reed.top[1] - plumeBox.y, plumeBox.w, plumeBox.h);
    }
    c.restore();
  }
  function reeds(x, y, height, lean, opacity, flower = true) {
    const color = state.dark ? '#a6b1a2' : '#4b503e';
    const root = [x, y],
      top = [x + lean, y - height];
    const bend = range(0.07, 0.22) * height;
    const a = add(root, [lean * 0.17 - bend * 0.39, -height * 0.47]),
      b = add(top, [-lean * 0.26 - bend, height * 0.18]);
    const stalk = (t) => cubic(root, a, b, top, t);
    const width = range(1.41, 2.42) * Math.min(1, height / 95);
    const stem = samples(8, (t) => [...stalk(t), width * (1 - t * 0.79)]);
    const parts = [];
    function stroke(nodes, alpha, highlight, joint, delay) {
      if (!flower) {
        brush(nodes, color, alpha);
        if (highlight) line(...highlight);
        return;
      }
      const path = new InkBrush(nodes).ribbon(-0.5, 0.5, 0.075);
      parts.push({ path, alpha, highlight, joint, delay });
    }
    stroke(
      stem,
      opacity,
      flower && [stem.slice(1).map(([x, y]) => [x + 0.64, y]), 0.38, p.rail, opacity * 0.52],
    );
    // 叶片从真实茎节分出，叶腹偏向根部，笔锋顺风舒展。
    const count = flower ? 4 : 2;
    for (let j = 0; j < count; j++) {
      const u = (j + range(0.45, 0.93)) * (flower ? 0.135 : 0.234);
      const pt = stalk(u),
        side = j % 2 && lean < height * 0.48 ? -1 : 1;
      const span = height * range(0.38, 0.83) * (side < 0 ? 0.75 : 1) * (1 - 0.37 * u);
      const raise = Math.min(span * 0.81, height * range(0.22, 0.56));
      const tip = add(pt, [span * side, range(-0.95, 0.33) * raise]);
      const p1 = add(pt, [side * span * range(0.15, 0.36), -raise * range(0.72, 1.35)]);
      const p2 = add(tip, [-side * span * range(0.28, 0.54), -raise * range(0.15, 0.67)]);
      const belly = range(1.48, 4.19) * Math.min(1, height / 87);
      const blade = samples(12, (t) => [
        ...cubic(pt, p1, p2, tip, t),
        0.048 + belly * Math.sin(PI * t) ** 1.1 * (1.47 - t) * (0.84 + 0.35 * Math.sin(9 * t + j)),
      ]);
      const tint = opacity * range(0.49, 0.95);
      const highlight = belly > 2.3 && [
        blade.slice(1, 9).map(([x, y, w]) => [x + 0.2 * w, y + 0.14 * w]),
        0.41,
        p.paper,
        tint * 0.58,
      ];
      stroke(blade, tint, highlight, pt, 0.25 + u);
    }
    if (!flower) return;
    const shore = c;
    const matrix = shore.getTransform();
    c = surface(plumeBox.w, plumeBox.h, 2);
    c.translate(plumeBox.x - top[0], plumeBox.y - top[1]);
    plume(
      top,
      unit(sub(top, b)),
      Math.min(90, height * range(0.53, 0.76)),
      range(-0.18, -0.058) * height,
      opacity,
    );
    tallReeds.push({ root, top, matrix, color, parts, phase: height * 0.09, head: c.canvas });
    c = shore;
  }
  function nearReeds(rocks) {
    // 从已画好的坡脊取露出位置，避免苇秆穿过岩面。
    function ledge(x) {
      let y = 941;
      for (const rock of rocks) for (const q of rock) if (Math.abs(q[0] - x) < 1.3) y = Math.min(y, q[1]);
      return y;
    }
    const clumps = [
      [20, 58, 6, 102],
      [108, 25, 3, 75],
      [251, 29, 3, 91],
      [309, 19, 2, 68],
      [379, 50, 3, 62],
      [541, 36, 4, 65],
      [626, 32, 2, 39],
    ];
    for (const [x, span, count, h] of clumps) {
      rand = randomFor('sedge' + x);
      for (let i = 0; i < count; i++) {
        const px = x + range(-span, span),
          py = ledge(px);
        reeds(
          px,
          py + range(0.5, 4),
          h * range(0.38, 1.26),
          range(0.06, 0.84) * h,
          range(0.21, 0.52),
          false,
        );
        haze(px, py + 3, 12, 5, 0.14, p.land, 0.13);
      }
    }
    for (const [x, height, lean, alpha] of [
      [-8, 112, 21, 0.38],
      [8, 128, 63, 0.74],
      [76, 119, 84, 0.78],
      [144, 62, 79, 0.36],
      [229, 93, 51, 0.44],
      [250, 132, 120, 0.82],
      [350, 81, 131, 0.68],
    ]) {
      rand = randomFor('plume' + x);
      const y = ledge(x);
      reeds(x, y + 3, height, lean, alpha);
      for (let j = 0; j < 15; j++)
        dot(
          x + range(-11, 11),
          y + range(-1, 6),
          range(0.43, 3.8),
          range(0.35, 1.62),
          p.land,
          alpha * rand() * 0.47,
          range(-0.63, 0.26),
        );
    }
  }
  function foreground() {
    const rocks = [
      ridge(
        [
          [-48, 854],
          [17, 812],
          [88, 789],
          [111, 795],
          [161, 802],
          [208, 811],
          [266, 851],
          [358, 881],
        ],
        935,
        0.68,
        11,
        true,
      ),
      ridge(
        [
          [176, 900],
          [247, 855],
          [297, 853],
          [365, 870],
          [518, 919],
          [669, 909],
          [838, 951],
        ],
        982,
        0.53,
        124,
        true,
      ),
      ridge(
        [
          [356, 963],
          [478, 899],
          [525, 903],
          [602, 932],
          [794, 944],
        ],
        964,
        0.55,
        86,
        true,
      ),
    ];

    for (let i = 0; i < 100; i++)
      dot(range(4, 549), range(893, 945), range(25, 138), range(6, 26), p.paper, rand() * 0.15);
    rand = randomFor('sedge-rocks');
    // 岩台仅在断面露出侧锋，以小块积墨压住芦苇根部。
    for (const [x, y, scale] of [
      [80, 793, 1], [159, 804, 0.72], [215, 818, 0.61],
      [308, 858, 0.86], [406, 886, 0.67], [514, 905, 0.53], [654, 912, 0.5],
    ]) {
      c.save();
      c.translate(x, y);
      c.scale(scale, scale);
      brush([[-46, 21, 0.12], [-12, 4, 3], [1, 0, 4.3], [29, 5, 1.5], [44, 15, 0.1]], p.land, 0.31, 0.78);
      const rake = Math.sin(x) * 28;
      brush([[1, 0, 0.5], [rake * 0.38, 7, 3.1], [rake, 22, 0.14]], p.stone, 0.13, 0.67);
      for (let i = 0; i < 28; i++) {
        const dx = range(-35, 32);
        dot(dx, Math.abs(dx) * 0.22 + range(-3, 4), range(0.7, 4.1), range(0.5, 3.6),
          i % 5 ? p.land : p.paper, range(0.08, 0.34), range(-1, 0.4));
      }
      c.restore();
    }
    for (const [x, y, w, slope] of [
      [41, 812, 38, -0.3], [180, 815, 50, 0.18], [253, 856, 52, 0.28],
      [339, 870, 63, 0.27], [432, 896, 49, 0.26], [512, 907, 45, 0.08],
    ]) {
      haze(x, y, w, 18, slope, p.land, 0.17);
      for (let j = 0; j < 28; j++) {
        const dx = range(-w, w);
        dot(x + dx, y + slope * dx + range(-6, 6), range(0.8, 6), range(0.35, 3.2),
          j % 4 ? p.land : p.paper, range(0.05, 0.21), slope + range(-0.22, 0.22));
      }
    }
    nearReeds(rocks);
  }

  // 只从已经画好的左岸取样。岸下的碎影逐行淡出。
  function shoreEcho() {
    const bank = surface(680, 200, 1.25);
    const { a, d, f } = c.getTransform();
    bank.drawImage(canvas, 0, f + 380 * d, 680 * a, 200 * d, 0, 0, 680, 200);
    for (let i = 0; i < 91; i++) {
      const f = i / 91;
      c.globalAlpha = (1 - f) ** 0.96 * range(0.29, 0.39);
      c.drawImage(
        bank.canvas,
        0,
        (198 - i * 1.54 + Math.sin(i * 0.91)) * 1.25,
        850,
        2.5,
        range(-0.9, 0.9) * (1 + f * 2) - 3,
        580 + i,
        683,
        1,
      );
    }
    // 留白只在近水平线断续露出，不横贯树影。
    for (const [x, y, w] of [[49, 582, 86], [212, 583, 114], [360, 587, 79], [462, 582, 48]]) {
      dot(x, y, w, 0.84, p.white, state.dark ? 0.11 : 0.54);
    }
  }
  function mountains(stack, horizon, compact, aspect) {
    const strength = 1 - 0.28 * compact;
    const mountain = (nodes, floor, weight, seed) => ridge(nodes, floor, weight * strength, seed);
    c.save();
    if (stack) {
      // 竖屏压低山带并向水平线收拢，给宿主上部留白。
      const lift = Math.min(0.46, aspect);
      c.translate(0, horizon - 610 * lift);
      c.scale(1, lift);
    }
    mountain(
      [
        [111, 255],
        [185, 276],
        [310, 202],
        [372, 224],
        [426, 209],
        [492, 234],
        [694, 302],
      ],
      333,
      0.093,
      52,
    );
    mountain(
      [
        [-21, 208],
        [35, 176],
        [76, 165],
        [106, 151],
        [161, 167],
        [196, 196],
        [218, 206],
        [247, 213],
        [328, 245],
        [453, 279],
        [652, 337],
      ],
      333,
      0.285,
      11,
    );
    mountain(
      [
        [-50, 307],
        [80, 331],
        [161, 309],
        [226, 281],
        [267, 294],
        [314, 330],
        [365, 345],
        [481, 372],
      ],
      404,
      0.175,
      8,
    );
    mountain(
      [
        [1280, 449],
        [1440, 348],
        [1486, 339],
        [1577, 282],
        [1626, 289],
        [1720, 348],
      ],
      429,
      0.137,
      105,
    );
    mountain(
      [
        [1430, 486],
        [1498, 447],
        [1552, 426],
        [1583, 385],
        [1619, 362],
        [1659, 371],
        [1725, 341],
      ],
      510,
      0.302,
      79,
    );
    c.restore();
    c.save();
    c.translate(0, horizon - 580);
    if (stack) {
      const lift = Math.min(0.62, aspect);
      c.translate(0, 580 * (1 - lift));
      c.scale(1, lift);
    }
    mountain(
      [
        [-60, 492],
        [103, 524],
        [219, 530],
        [391, 480],
        [499, 501],
        [560, 497],
        [686, 526],
        [894, 559],
      ],
      581,
      0.153,
      88,
    );
    mountain(
      [
        [925, 559],
        [1072, 536],
        [1230, 486],
        [1322, 493],
        [1399, 485],
        [1575, 538],
        [1750, 546],
      ],
      605,
      0.151,
      37,
    );
    c.restore();
  }

  // 窄屏沿用同一条远岸和芦苇近岸。只让远山随宽度退入留白。
  function backdrop(w, h, d, stack, compact) {
    tallReeds.length = 0;
    c = canvas.getContext('2d');
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);

    const sx = w / 1672,
      sy = h / 941;
    c.setTransform(d * sx, 0, 0, d * sy, 0, 0);
    {
      const horizon = stack ? lerp(632, 607, compact) : 580;
      mountains(stack, horizon, compact, sx / sy);
      c.setTransform(d, 0, 0, d, 0, 0);
      moon(
        w * (stack ? 0.82 : 0.725),
        h * (stack ? lerp(0.485, 0.502, compact) : 0.122),
        Math.min(w * (stack ? 0.057 : 0.025), h * 0.046),
      );
      c.save();
      const k = stack ? Math.min(w / 975, h / 1150) : Math.min(sx, sy * 1.22);
      c.translate(0, horizon * sy);
      c.scale(k, k);
      c.translate(0, -580);
      bank();
      shoreEcho();
      c.restore();
      c.save();
      const f = stack ? Math.min(w / lerp(1220, 1040, compact), h / 1630) : Math.min(sx, sy * 1.23);
      c.translate(0, h);
      c.scale(f, f);
      c.translate(0, -941);
      foreground();
      c.restore();
      if (!stack) {
        c.save();
        c.translate(w, 0.878 * h);
        c.scale(k * 0.48, k * 0.48);
        rand = randomFor('far-reeds');
        for (let j = 0; j < 19; j++)
          reeds(
            -rand() * 481,
            range(-6, 17),
            range(29, 154),
            range(24, 81),
            range(0.08, 0.32),
            j % 5 === 0,
          );
        c.restore();
      }
    }
    c.setTransform(d * sx, 0, 0, d * sy, 0, 0);
    rand = randomFor('silence');
    for (const [x, y, a, b] of [
      [241, 616, 172, 23],
      [588, 667, 116, 16],
      [1441, 614, 214, 51],
      [1354, 685, 164, 21],
      [1193, 872, 334, 26],
      [849, 850, 251, 38],
    ]) {
      for (let j = 0; j < 54; j++) {
        const px = x + range(-a, a),
          py = y + range(-1, 1) * b * rand();
        dot(
          px,
          py,
          range(9, a * 0.86),
          range(0.29, 2.45),
          j % 3 ? p.water : p.white,
          rand() * lerp(1, 0.48, compact) * (state.dark ? 0.021 : 0.049),
          range(-0.013, 0.013),
        );
      }
    }
  }

  const pivot = 178,
    margin = 26;
  function makePrint() {
    const d = 4.5;

    const ctx = surface(428, 162, d);
    c = ctx;
    c.translate(margin, 149);
    boat.paint();
    relief(ctx, d);
    masterBoat = ctx.canvas;
    c = surface(36, 54, d);
    c.translate(18, 2);
    boat.lamp.shade();
    lamp = c.canvas;
  }
  function compose(roll, bob, swing, warmth) {
    c = stamp;
    const d = layout.density;
    c.setTransform(d, 0, 0, d, margin * d, 153 * d);
    c.clearRect(-margin, -153, 428, 172);
    c.save();
    c.translate(pivot, bob);
    c.rotate(roll);
    c.translate(-pivot, 0);
    c.globalAlpha = state.dark ? 0.94 : 0.79;
    c.drawImage(masterBoat, -margin, -149, 428, 162);
    c.translate(...boat.lamp.tip);
    c.rotate(swing);
    haze(0, 27, 32, 39, 0, p.lamp, (state.dark ? 0.25 : 0.32) * warmth);
    {
      c.globalAlpha = 1;
      c.drawImage(lamp, -18, -2, 36, 54);
      haze(0, 28, 13, 17, 0, '#fff4c4', warmth * (state.dark ? 0.32 : 0.21));
    }
    const pos = c.getTransform().transformPoint({ x: 0, y: 28 });
    c.restore();
    return [pos.x / d - margin, pos.y / d - 153];
  }

  // 每帧只取当前舟与灯的小幅投影。以两个横向尺度的水面坡度打散影像，
  // 靠岸波峰压紧，远处的水纹逐渐拉开，沿行方向也连续改变取样深度。
  const incident = surface(428, 172),
    echo = surface(428, 132);
  const ghost = echo.createImageData(428, 132);
  const field = (() => {
    const grid = new Float32Array(512 * 132);
    for (let y = 0; y < 132; y++)
      for (let x = 0; x < 512; x++) {
        grid[y * 512 + x] =
          (noise(x * 0.033, y * 0.45, 43) - 0.5) * 1.36 + (noise(x * 0.123, y * 0.91, 14) - 0.5) * 0.61;
      }
    return grid;
  })();
  function reflection(t, point, light) {
    incident.clearRect(0, 0, 428, 172);
    incident.drawImage(stamp.canvas, 0, 0, 428, 172);
    const pixels = incident.getImageData(0, 0, 428, 172).data;
    const data = ghost.data;
    const drift = 36 + Math.sin(t * 0.64) * 14;
    for (let y = 0; y < 132; y++) {
      const v = y / 132,
        twist = Math.sin(0.81 * y + t) * 1.7 + Math.sin(y * 1.69 + t * 0.82);
      let shift = (0.67 + v * 2.11) * twist;
      for (const hit of active) {
        const age = t - hit.time;
        shift +=
          6 *
          Math.sin(0.44 * y - 12 * age) *
          Math.exp(-age * 1.28) *
          Math.exp(-Math.abs(Math.abs(y - hit.y) - age * 34) / 20);
      }
      const offset = drift + Math.sin(y * 0.47 + t) * 3,
        index = offset | 0;
      const amp = (state.dark ? 0.72 : 0.79) * (1 - v) ** 0.9;
      const row = 152 - y * 1.025 + twist;
      const contrast = state.dark ? 0 : 0.36 * smooth((y - 15) / 21);
      for (let x = 0; x < 428; x++) {
        const i = (y * 428 + x) * 4,
          idx = y * 512 + x + index;
        const wave = field[idx] + (field[idx + 1] - field[idx]) * (offset - index);
        const sx = Math.round(x - shift + wave * (6 + v * 7));
        const sy = Math.round(row + (5.4 + v * 7) * wave);
        if (sx < 0 || sx >= 428 || sy < 0 || sy >= 171) {
          data[i + 3] = 0;
          continue;
        }
        const j = (sy * 428 + sx) * 4;
        data[i] = pixels[j];
        data[i + 1] = pixels[j + 1];
        data[i + 2] = pixels[j + 2];
        // 人影较深，船底被短波打断，篷影在长波里渐淡。
        const strength = 1 + contrast * clamp((205 - pixels[j + 1]) / 85);
        data[i + 3] = pixels[j + 3] * amp * strength * clamp(0.72 + wave * 1.04 + twist * 0.084);
      }
    }
    echo.putImageData(ghost, 0, 0);
    c.globalAlpha = 1;
    c.drawImage(echo.canvas, -margin, -0.5);
    c.globalAlpha = 0.37;
    c.drawImage(echo.canvas, -margin - 3, 0.3, 434, 132);
    const [lx, ly] = point;
    haze(lx, -ly * 0.79, 28, 59, 0, state.dark ? p.lamp : '#eac38c', state.dark ? 0.13 : 0.36);
    for (let j = 0; j < 78; j++) {
      const y = 32 + j * 1.26,
        phase = j * 3.72 + field[j * 512 + 105] * 4;
      const shine = 0.5 + 0.5 * Math.sin(1.38 * t + phase);
      const a = (0.059 + 0.66 * Math.exp(-(((y + ly * 0.81) / 36) ** 2))) * light * shine;
      const x = lx + Math.sin(phase) * 4 + Math.sin(0.63 * y + t) * 3;
      const w = 2 + shine * 10;
      const ink = state.dark ? p.lamp : '#fffcf1';
      if (shine > 0.18) {
        const glint = [
          [x - w, y - 0.31],
          [x - 1, y - 0.99],
          [x + w * 0.78, y - 0.42],
          [x + w, y + 0.2],
          [x + 3, y + 0.55],
          [x, y + 0.94],
          [x - w * 0.74, y + 0.33],
        ];
        fill(polygon(glint), ink, a);
        dot(x + Math.cos(phase) * w, y + 0.43, w * 0.81, 0.46, ink, a * 0.91);
      }
    }
  }

  function ring(x, y, r, alpha, phase, aspect = 0.09) {
    const arc = (a, b, dy, color, weight) => {
      const pts = samples(36, (u) => {
        const angle = lerp(a, b, u);
        return [
          x + r * Math.cos(angle),
          y +
            dy +
            r * aspect * Math.sin(angle) +
            Math.sin(angle * 6 + phase) * 0.49 +
            Math.sin(angle * 18 + phase) * 0.18,
        ];
      });
      line(pts, weight, color, alpha);
    };
    arc(0.08 + phase * 0.11, 2.94, 0, p.water, 0.79);
    arc(3.24, 5.45 + phase * 0.16, 0, p.water, 0.79);
    arc(0.62, 2.68, 0.68, p.white, 0.5);
    arc(3.51, 4.34, 0.58, p.white, 0.42);
  }
  function paint(t, reduced) {
    const { w, h, d, x, y, s } = layout;
    const m = reduced ? 0 : 1;
    if (reduced) active = [];
    let bob = m * (0.71 * Math.sin(t * 1.17) + 0.21 * Math.sin(t * 1.76)),
      roll = 0.0036 * m * Math.sin(t * 0.87 + 0.2);
    active = active.filter((o) => t - o.time < 4.8);
    for (const hit of active) {
      if (!hit.rock) continue;
      const dt = t - hit.time,
        decay = Math.exp(-1.13 * dt);
      bob += m * 1.6 * decay * Math.sin(dt * 5.1);
      roll +=
        m *
        0.012 *
        Math.sin(dt * 4.7) *
        decay *
        clamp(Math.abs(hit.x - pivot) / 100 + 0.46) *
        Math.sign(hit.x - pivot || 1);
    }
    const light = 1 + 0.085 * m * Math.sin(t * 1.21);
    const point = compose(roll, bob, 0.031 * m * Math.sin(t * 1.43) - roll * 3.6, light);
    c = display;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, w, h);
    const time = m * t;
    swayReeds(time);
    c.translate(x, y);
    c.scale(s, s);
    {
      haze(182, 1, 212, 10, 0, p.ink, state.dark ? 0.78 : 0.45);
      haze(212, 28, 278, 44, 0.015, p.stone, state.dark ? 0.045 : 0.12);
      reflection(time, point, light);
      for (let j = 0; j < 6; j++) {
        const r = 165 + 27 * j + Math.sin(time * 0.81 + j) * 4;
        ring(
          183 + 22 * j + Math.cos(j * 3) * 13,
          2 + j * 1.26,
          r,
          (state.dark ? 0.16 : 0.32) * (1 - j * 0.125),
          j,
          0.042 + 0.008 * j,
        );
      }
      const wave = (time % 9) / 9;
      for (let j = 0; j < 3; j++)
        ring(
          380,
          1,
          12 + wave * 104 + 11 * j,
          (state.dark ? 0.17 : 0.31) * Math.sin(wave * PI) * (1 - j * 0.22),
          j,
          0.091,
        );
      for (const hit of active) {
        const dt = t - hit.time;
        for (let j = 0; j < 3; j++) {
          const age = dt - j * 0.28;
          if (age > 0)
            ring(hit.x, hit.y, 5 + age * 44, (1 - age / 4.8) ** 2 * (state.dark ? 0.19 : 0.27), j, 0.195);
        }
      }
    }
    c.globalAlpha = 1;
    c.drawImage(stamp.canvas, -margin, -153, 428, 172);
    {
      for (let j = 0; j < 22; j++)
        dot(
          31 + j * 14.4,
          1 + Math.sin(j * 2 + time) * 0.81,
          4 + 5 * Math.sin(j) ** 2,
          0.42 + (j % 3) * 0.18,
          j % 4 ? p.water : p.white,
          state.dark ? 0.16 : 0.29,
        );
    }

  }
  makePrint();
  const hit = inkHitMap(masterBoat, 428, 162);
  return {
    resize(view) {
      layout = view;
      const { w, h, d, stack, compact, density } = view;
      backdrop(w, h, d, stack, compact);
      river.width = Math.round(w * d);
      river.height = Math.round(h * d);
      display.lineJoin = display.lineCap = 'round';
      stamp = surface(428, 172, density);
    },
    paint,
    touch(px, py, time, reduced) {
      const x = (px - layout.x) / layout.s;
      const y = (py - layout.y) / layout.s;
      const rock = hit(x + margin, y + 149, 6) ||
        Math.hypot(x - boat.lamp.tip[0], y - boat.lamp.tip[1] - 28) < 16;
      if (!rock && (y < -4 || y > 136 || x < -78 || x > 459)) return false;
      if (!reduced) {
        if (rock) active = active.filter(o => !o.rock);
        active.push({ x, y: Math.max(3, y), time, rock });
        active = active.slice(-2);
      }
      return true;
    },
  };
}
