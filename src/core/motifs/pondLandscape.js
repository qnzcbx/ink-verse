import { hash, noise, randomFor, TAU } from '../brushes/geometry.js';
import { stacked } from '../layout/sceneLayout';
import { surface, line, dot, contour } from './lotusBrush.js';

// 各组湿笔先铺淡墨，墨层在交叠处自然加深。画稿只随主题生成一次。
function cloud(c, ink, x, y, w, h, tilt, opacity) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, ink);
  g.addColorStop(0.48, ink + '96');
  g.addColorStop(1, ink + '00');
  dot(c, 0, 0, 1, 1, g, opacity);
  c.restore();
}

// 山脊、山脚分别落在同一条水线上方。只画两岸的低对比度侧景，中间留给首页。
function ridge(c, p, r, x, y, w, h, seed, weight) {
  const crest = [];
  for (let i = -w; i <= w; i++) {
    const u = i / w,
      a = 1 - Math.abs(u);
    const rough = (noise(i * 0.034, 0, seed) - 0.5) * 0.34 + (noise(i * 0.16, 0, seed) - 0.5) * 0.085;
    const lift = a ** 1.5 * (1 + rough) + 0.12 * Math.sin(12 * u) * a;
    crest.push([x + i, y - h * lift + r() * 2]);
  }
  c.save();
  const path = contour([...crest, [x + w, y + 26], [x - w, y + 26]]);
  c.clip(path);
  const g = c.createLinearGradient(x, y - h, x - 6, y + 5);
  // 夜山将墨色留在山腹，山脊只露出淡淡的起伏。
  g.addColorStop(0, p.night ? p.vein + '99' : p.vein);
  g.addColorStop(0.58, p.leaf + (p.night ? '77' : '62'));
  g.addColorStop(1, p.leaf + '00');
  c.globalAlpha = weight;
  c.fillStyle = g;
  c.fill(path);
  // 顺原山脊落几笔侧锋，湿笔在坡面相接，山脚仍留出水气。
  const detail = randomFor('pond:slope:' + seed);
  for (let i = 9; i < crest.length - 9; i += 5) {
    const [a, b] = crest[i];
    const slope = (crest[i + 9][1] - crest[i - 9][1]) / 18;
    const depth = Math.max(0, y - b);
    const len = depth * (0.17 + detail() * 0.47);
    if (len < 4) continue;
    const dx = len * (0.34 * slope - 0.31 + detail() * 0.21);
    const shade = noise(a * 0.029, b * 0.03, seed);
    const opacity = weight * (0.17 + shade * 0.53) * Math.min(1, depth / 55);
    cloud(c, p.night ? p.ink : p.vein, a + dx * 0.48, b + len * 0.46,
      4 + detail() * 11, len * 0.72, -Math.atan2(dx, len), opacity * 0.44);
    if (shade > 0.46 && len > 12) {
      // 坡折只擦出断续墨痕，避开从山脊笔直垂下的平行线。
      const turn = (noise(a * 0.055, seed, 43) - 0.5) * 15;
      for (let j = 0; j < 13; j++) {
        const u = (j + hash(i, j, seed)) / 17;
        const drift = turn * Math.sin(u * Math.PI) + 5 * (hash(j, i, seed) - 0.5);
        dot(c, a + dx * u + drift, b + len * u, 0.8 + hash(i, seed, j) * 2.6,
          1 + hash(seed, i, j) * 4, p.vein, opacity * (1 - u) * 0.49, 0.28 - slope);
      }
    }
    for (let k = 0; k < 5; k++) {
      const u = detail(), v = a + u * dx + (detail() - 0.5) * 11;
      dot(c, v, b + u * len, 0.4 + detail() * 2.3, 0.6 + detail() * 2.6,
        k === 2 ? p.paper : p.vein, opacity * (1 - u), slope);
    }
  }
  for (let j = 0; j < 850; j++) {
    const [a, b] = crest[Math.floor(r() * crest.length)];
    const depth = r() ** 1.5;
    dot(
      c,
      a,
      b + depth * (y - b),
      1 + r() * 9,
      0.7 + r() * 5,
      j % 3 ? p.vein : p.paper,
      weight * (1 - depth) * (p.night ? 0.17 : 0.26) * r() * Math.max(0, Math.min(1, (y - b) / 37)),
      r() - 0.4,
    );
  }
  c.restore();
  for (let i = 0; i < crest.length; i += 2) {
    const [a, b] = crest[i];
    const pressure = weight * Math.max(0, y - b) / h;
    dot(c, a, b + 2, 0.7 + r() * 3, 0.5 + r() * 3.6, p.leaf, pressure * (p.night ? 0.26 : 0.44));
    if (detail() < 0.47)
      dot(c, a, b, 0.35 + detail() * 1.9, 0.54 + detail() * 1.86, p.vein, pressure * detail());
    if (i % 4 === 0)
      dot(
        c,
        a,
        b + r() * 36,
        2 + r() * 8,
        1 + r() * 7,
        p.leaf,
        (weight * r() * (p.night ? 0.21 : 0.37) * Math.max(0, y - b)) / h,
      );
  }
}

function grove(c, p, r) {
  const base = 365;
  const bark = p.vein;
  const detail = randomFor('pond:west-bank');
  // 点苔与碎墨连成低岸，树冠疏处露出细枝。
  for (let i = 0; i < 380; i++) {
    const x = r() * 335 + 142,
      height = Math.sin(((x - 142) / 335) * Math.PI);
    const y = base - r() * 23 * height;
    dot(c, x, y, 3 + r() * 23, 1 + r() * 8, p.leaf, 0.056 * r(), r() - 0.5);
    const d = noise(x * 0.06, 0, 25);
    dot(c, x, y - d * 6, 0.6 + detail() * 5, 0.45 + detail() * 2.5,
      i % 5 ? bark : p.paper, d * 0.26 * detail(), detail() - 0.5);
  }
  for (const [x, h, lean] of [
    [223, 36, -11],
    [256, 46, 4],
    [294, 68, -24],
    [322, 42, 12],
    [339, 52, 6],
    [365, 82, 13],
    [378, 60, -7],
    [415, 35, 9],
  ]) {
    // 保持根、梢与树冠锚点不动，在原主干上补侧枝和细梢。
    const bend = (detail() - 0.5) * h * 0.089;
    const axis = (u) => [x + lean * u + bend * Math.sin(u * 2 * Math.PI), base - h * u];
    const tone = (p.night ? 0.28 : 0.41) * (0.78 + detail() * 0.42);
    const trunk = Array.from({ length: 9 }, (_, j) => axis(j / 8));
    line(c, trunk, 0.96, bark, tone);
    line(c, trunk.slice(0, 5), 1.74, bark, tone * 0.72);
    line(c, [[x - 5, base], axis(0.08), [x + 4, base + 1]], 1.12, bark, tone * 0.66);
    cloud(c, bark, x, base - 2, 19, 4, 0, tone * 0.46);
    for (let i = 0; i < 11; i++) {
      const side = i % 2 ? 1 : -1,
        u = r() * 0.56 + 0.4;
      const bx = x + lean * u,
        by = base - u * h,
        ex = bx + side * (0.09 + r() * 0.33) * h,
        ey = by - r() * 11;
      const joint = [bx + (ex - bx) * 0.44, by - 1 + detail() * 4];
      const tip = [ex + side * (detail() * 6 + 2), ey - detail() * 7];
      line(c, [axis(Math.max(0, u - 7 / h)), joint, [ex, ey]], 0.95, bark, tone * 0.8);
      line(c, [joint, [ex, ey - 2], tip], 0.68, bark, tone * 0.68);
      cloud(c, bark, ex, ey, h * 0.25, h * 0.105, side * -0.14, tone * 0.22);
      // 树冠倒影压低、打散，让水纹从空隙中透出来。
      const depth = (base - ey) * 0.71;
      for (let k = 0; k < 12; k++) {
        const drift = hash(x, i, k) - 0.5;
        const ripple = hash(i, k, x) - 0.5;
        dot(c, ex + drift * h * 0.45, base + depth + ripple * 14,
          3 + 7 * Math.abs(ripple), 0.6 + 3 * Math.abs(drift), bark, tone * (1 - depth / 85) * 0.12);
      }
      for (let j = 0; j < 23; j++) {
        const a = r() * TAU,
          d = r() * h * 0.24;
        dot(
          c,
          ex + Math.cos(a) * d,
          ey + Math.sin(a) * d * 0.42,
          0.65 + r() * 3.1,
          0.5 + r() * 1.86,
          j % 6 ? bark : p.paper,
          r() * tone * 0.56,
          r() - 0.5,
        );
        if (j % 3 === 0)
          dot(c, tip[0] + (detail() - 0.5) * 13, tip[1] + (detail() - 0.5) * 6,
            0.6 + detail() * 1.5, 0.43 + detail() * 0.94, bark, tone * detail(), a);
      }
    }
    for (let j = 0; j < 68; j++) {
      const d = r() * h * 0.76;
      dot(
        c,
        x + (lean * d) / h + Math.sin(0.45 * d) * 6 + r() * 21 - 10,
        base + 5 + d,
        2 + r() * 12,
        r() * 2.4,
        p.water,
        (0.084 - 0.074 * d / h) * r(),
      );
    }
  }
  for (const [x, w] of [[173, 42], [258, 58], [337, 76], [422, 37]]) {
    dot(c, x, base + 2, w, 1.4, p.water, 0.11);
    dot(c, x + 12, base + 4, w * 0.76, 0.78, p.light, p.night ? 0.09 : 0.41);
  }
  for (let i = 0; i < 116; i++) {
    const x = 125 + r() * 359;
    dot(
      c,
      x,
      base + 2 + r() ** 2 * 45,
      6 + r() * 88,
      0.38 + r() * 1.6,
      i % 4 ? p.light : p.vein,
      r() * (p.night ? 0.043 : 0.14),
    );
  }
}

function shore(p, right) {
  const c = surface(621, 520, 1),
    r = randomFor('mountains' + right);
  if (right) {
    ridge(c, p, r, 132, 304, 344, 124, 53, 0.107);
    ridge(c, p, r, 275, 289, 241, 79, 57, 0.067);
    ridge(c, p, r, 8, 466, 203, 122, 56, 0.132);
  } else {
    ridge(c, p, r, -36, 193, 303, 147, 73, 0.076);
    ridge(c, p, r, 364, 206, 247, 124, 13, 0.174);
    ridge(c, p, r, 109, 284, 312, 118, 37, 0.161);
    ridge(c, p, r, 176, 294, 162, 60, 17, 0.105);
    // 鱼尾前留白。跳过原水中山峰的随机序列，保持岸线、树枝和倒影的落点。
    const removedRidgeSamples = 395 + 850 * 6 + 198 * 2 + 99 * 4;
    for (let i = 0; i < removedRidgeSamples; i++) r();
    for (let i = 0; i < 84; i++)
      dot(c, r() * 266, 339 + 10 * r(), r() * 149, r() * 5, p.water, r() * 0.016);
    grove(c, p, r);
  }
  // 水雾切开山脚，最远的墨色隐入纸面。
  const fade = c.createLinearGradient(0, 0, 621, 0);
  fade.addColorStop(0, '#000');
  fade.addColorStop(0.62, '#000');
  fade.addColorStop(1, 'transparent');
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = fade;
  c.globalAlpha = 1;
  c.fillRect(0, 0, 621, 520);
  return c.canvas;
}

// 只取叶影的宽窄与荷梗的落点，投在不同长度的横笔上，笔间水隙透出纸色。
function reflections(p) {
  const c = surface(760, 154, 1),
    r = randomFor('lotus-shadow');
  for (const [x, y, rx, ry, opacity] of [
    [345, 1, 290, 104, 0.09],
    [552, 19, 164, 71, 0.07],
    [436, 73, 9, 84, 0.35],
    [613, 57, 7, 99, 0.32],
    [182, 86, 74, 38, 0.07],
    [330, 109, 180, 41, 0.043],
  ]) {
    for (let i = 0; i < 285; i++) {
      const v = r(),
        u = (r() - 0.5) * 2;
      const a = x + rx * u * (1 - v * 0.41) + 5 * Math.sin(v * 12);
      const b = y + v * ry;
      // 细梗的倒影笔数集中，用深浅不一的水隙断开，末端比叶影更快隐去。
      const depth = p.night && rx < 12
        ? (1 - v) ** 2 * (0.045 + 0.32 * Math.sin(v * 16 + x) ** 2)
        : (1 - v) * (p.night ? 0.57 : 1);
      dot(
        c,
        a,
        b,
        1 + r() * (rx < 12 ? 9 : 42),
        0.4 + r() * 2.8,
        i % 5 ? p.leaf : p.light,
        opacity * depth * (0.36 + r() * 0.64),
        0.025 * Math.sin(i),
      );
    }
  }
  for (let j = 0; j < 96; j++)
    dot(c, 130 + r() * 510, 44 + r() * 102, r() * 66, r() * 2, p.glint, r() * (p.night ? 0.12 : 0.5));
  return c.canvas;
}

export function landscape(p) {
  return { west: shore(p, false), east: shore(p, true), reflection: reflections(p) };
}

export function drawPondWater(c, art, view, w, h, t) {
  const { west, east, reflection } = art;
  const { lotus, portrait } = view;
  const s = portrait ? Math.min(w / 1210, h / 2020) : Math.min(w / 1700, h / 864);
  const low = !portrait && stacked(w, h);
  // 竖屏先让出顶部题字和试写行，短横屏将树丛收至左边。
  const horizon = portrait ? Math.max(h * 0.63, h * 0.41 + 95 + s * 262) : h * (low ? 0.606 : 0.515);
  c.save();
  c.globalAlpha = portrait || low ? 0.62 : 0.83;
  c.translate(portrait ? -s * 145 : low ? -s * 238 : 0, horizon - 365 * s);
  c.scale(s, s);
  c.drawImage(west, 0, 0);
  c.restore();
  c.save();
  c.globalAlpha = portrait ? 0.54 : 0.66;
  c.translate(w, horizon - 365 * s);
  c.scale(-s, s);
  c.drawImage(east, 0, 0);
  c.restore();
  c.save();
  c.translate(lotus.x, lotus.y);
  c.scale(lotus.scale, lotus.scale);
  for (let y = 0; y < reflection.height; y += 4) {
    const offset = Math.sin(t * 0.79 + y * 0.23) * 4.7 + Math.sin(t * 0.47 - y * 0.38) * 2.9;
    const height = Math.min(4, reflection.height - y);
    c.drawImage(reflection, 0, y, reflection.width, height, 850 + offset, 792 + y, reflection.width, height);
  }
  c.restore();
}
