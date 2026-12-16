import { dot, drag, fill, line, pool, random, sheet, tau, type Ctx, type Paint, type Random } from './brush';

function outline(c: Ctx, swell: number, lean: number, cleft: number) {
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-0.17, 0.16, -swell - 0.17, 0.52, lean - 0.41, 0.83);
  c.bezierCurveTo(lean - 0.29, 1.03, lean - 0.14, 1.08, lean, 0.99 - cleft);
  c.bezierCurveTo(lean + 0.24, 1.13, lean + swell, 0.91, lean + swell * 0.9, 0.68);
  c.bezierCurveTo(lean + swell, 0.38, 0.16, 0.08, 0, 0);
}

// Local petal coordinates: narrow heel at the origin, distal margin near y = 1.
export function petal(c: Ctx, p: Paint, r: Random, dye: number, reverse = false) {
  const swell = 0.42 + r() * 0.14,
    lean = (r() - 0.5) * 0.24,
    cleft = r() * 0.085;
  const g = c.createLinearGradient(-0.05, 0, lean + 0.12, 1);
  g.addColorStop(0, p.rose);
  g.addColorStop(0.32, reverse ? p.blush : p.petal);
  g.addColorStop(0.78, p.tip);
  g.addColorStop(1, p.petal);
  outline(c, swell, lean, cleft);
  fill(c, g, 0.94);
  c.save();
  c.clip();
  pool(c, lean - 0.18, 0.66, 0.64, 0.76, p.blush, dye);
  pool(c, 0.06, 0.19, 0.22, 0.58, p.rose, 0.62);
  pool(c, lean + 0.23, 0.76, 0.21, 0.5, p.tip, 0.64);
  for (let i = 0; i < 6; i++) {
    const x = r() - 0.5,
      y = 0.36 + r() * 0.68;
    drag(c, r, x + lean, y, x * 0.22, -0.25, 0.12, r() < 0.48 ? p.tip : p.rose, 0.08 + r() * 0.18);
  }
  for (let i = 0; i < 7; i++) {
    const t = (r() - 0.5) * 0.65;
    line(
      c,
      [
        [t * 0.11, 0.07],
        [t * 0.5, 0.31],
        [t + lean, 0.4 + r() * 0.53],
      ],
      r() * 0.009 + 0.003,
      p.rose,
      0.12 + r() * 0.26,
    );
  }
  c.restore();
  // Leave most of the rim open, with a trace of pooled colour on the folded edge.
  c.beginPath();
  c.moveTo(lean - 0.41, 0.83);
  c.bezierCurveTo(lean - 0.29, 1.03, lean - 0.14, 1.08, lean, 0.99 - cleft);
  c.save();
  c.strokeStyle = p.rose;
  c.lineWidth = 0.006 + r() * 0.016;
  c.globalAlpha *= 0.56;
  c.stroke();
  c.restore();
}
// The same silhouette as a loose petal, with pigment gathered against its
// neighbours. Depth is the order within the cup, from the far lip to the near.
function attachedPetal(c: Ctx, p: Paint, r: Random, dye: number, depth: number) {
  const swell = 0.41 + r() * 0.12,
    lean = (r() - 0.5) * 0.23,
    cleft = 0.01 + r() * 0.095;
  const strength = Math.max(0.04, Math.min(0.94, dye * 0.63 + (1 - depth) * 0.24 + (r() - 0.45) * 0.34));
  const pale = p.dark ? '#e7a8ac' : '#ffede4';
  const edge = p.dark ? '#772e48' : '#b43049';
  const wash = c.createLinearGradient(-lean, 0, lean + (r() - 0.5) * 0.38, 1);
  wash.addColorStop(0, p.rose);
  wash.addColorStop(0.16, p.petal);
  wash.addColorStop(0.36 + r() * 0.22, pale);
  wash.addColorStop(0.92, p.tip);
  wash.addColorStop(1, pale);
  outline(c, swell, lean, cleft);
  fill(c, wash, 0.99);
  c.save();
  c.clip();
  const dyeWash = c.createLinearGradient(-0.46, 0.54, 0.32, 0.78);
  dyeWash.addColorStop(0, p.blush);
  dyeWash.addColorStop(0.68, p.blush + 'c9');
  dyeWash.addColorStop(1, p.blush + '79');
  fill(c, dyeWash, strength);
  pool(c, 0, 0.06, 0.22, 0.42, p.rose, 0.7);
  // A pale split in the pigment, following the fold.
  drag(c, r, lean * 0.5, 0.32, lean + 0.12, 0.62, 0.28, p.tip, 0.2);
  // Broken, tapering veins laid into the wash.
  for (let j = 0; j < 5; j++) {
    const d = (r() - 0.5) * 0.66;
    drag(
      c,
      r,
      d * 0.21,
      0.18,
      d * 0.62 + lean,
      0.25 + r() * 0.53,
      0.04 + r() * 0.08,
      j % 2 ? p.tip : p.rose,
      0.08 + r() * 0.18,
    );
  }
  c.restore();
  c.save();
  const trace = c.createLinearGradient(-0.4, 0.54, 0.31, 0.88);
  trace.addColorStop(0, edge);
  trace.addColorStop(0.27, edge + '79');
  trace.addColorStop(0.64, edge + 'cf');
  trace.addColorStop(1, edge);
  c.strokeStyle = trace;
  c.lineCap = 'round';
  c.lineWidth = 0.015 + r() * 0.021;
  c.globalAlpha *= 0.47 + strength * 0.28;
  c.setLineDash([0.37 + r() * 0.52, 0.12 + r() * 0.4, 0.26, 0.19]);
  c.lineDashOffset = r() * 1.7;
  outline(c, swell, lean, cleft);
  c.stroke();
  if (r() < 0.74) {
    const side = r() < 0.55 ? -1 : 1;
    dot(c, lean + side * 0.087, 1.005 - cleft * 0.43, 0.044, 0.024, edge, 0.91, side * 0.52);
  }
  c.restore();
}

export function leaf(c: Ctx, p: Paint, r: Random, x: number, y: number, angle: number, length: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(length, length);
  const bend = (r() - 0.5) * 0.59;
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(0.33, -0.23, 0.65, bend - 0.12, 1, bend);
  c.bezierCurveTo(0.65, bend - 0.04, 0.44, 0.23, 0, 0);
  fill(c, r() < 0.6 ? p.leaf : p.moss, 0.47 + r() * 0.35);
  line(
    c,
    [
      [0, 0],
      [0.36, bend * 0.23],
      [0.82, bend * 0.82],
    ],
    0.021,
    p.bark,
    0.53,
  );
  c.restore();
}

export interface Flower {
  open: number; // inclination of the petals, in radians from the flower axis
  tilt: number; // 0 faces the viewer; beyond pi/2 shows the calyx
  phase: number;
  dye: number;
  seed: number;
}
export function bloom(c: Ctx, p: Paint, f: Flower) {
  const r = random(f.seed),
    back = f.tilt > Math.PI / 2;
  const cos = Math.cos(f.tilt),
    sin = Math.sin(f.tilt);
  const bud = f.open < 0.36;
  function cup() {
    dot(c, 0, 0.014, 0.18, 0.11, p.sepal, 0.95);
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5 + f.phase;
      const dx = 0.34 * Math.cos(a),
        dy = 0.3 * Math.sin(a) * cos - 0.32 * sin;
      c.beginPath();
      c.moveTo(-0.06, 0);
      c.quadraticCurveTo(dx * 0.75 - 0.11, dy * 0.55, dx, dy);
      c.quadraticCurveTo(dx * 0.67 + 0.12, dy * 0.8, 0.05, 0.04);
      fill(c, j % 2 ? p.bark : p.sepal, 0.88);
    }
    dot(c, 0.018, 0.03, 0.07, 0.048, p.moss, 0.81);
  }
  if (!back) cup();
  const petals = Array.from({ length: 5 }, (_, i) => {
    const a = f.phase + (tau * i) / 5 + (r() - 0.5) * 0.18,
      open = f.open + (r() - 0.5) * 0.26;
    const radial = Math.sin(open),
      lift = Math.cos(open);
    return {
      a,
      dx: Math.cos(a) * radial,
      dy: Math.sin(a) * radial * cos - lift * sin,
      z: Math.sin(a) * radial * sin + lift * cos,
    };
  }).sort((a, b) => a.z - b.z);
  function heart() {
    pool(c, 0, -0.06 * sin, 0.22, 0.17, p.rose, 0.89);
    for (let j = 0; j < 17; j++) {
      const a = f.phase + j * 2.4 + r() * 0.25,
        len = (0.19 + r() * 0.31) * Math.sin(f.open);
      const x = Math.cos(a) * len,
        y = Math.sin(a) * len * cos - sin * (0.28 + r() * 0.21);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(x * 0.28, y * 0.63 - 0.05, x, y);
      c.lineWidth = 0.012 + r() * 0.013;
      c.strokeStyle = j % 3 ? p.rose : p.tip;
      c.stroke();
      dot(c, x, y, 0.022 + r() * 0.017, 0.018 + r() * 0.012, j % 4 ? p.sepal : p.pollen, 0.98, a);
      dot(c, x * 0.35, y * 0.4, 0.025, 0.019, j % 3 ? p.pollen : p.tip, 0.98, a);
    }
  }
  let hidden = false;
  for (const [rank, { a, dx, dy, z }] of petals.entries()) {
    if (!back && !bud && !hidden && z > 0.64 && f.tilt > 0.72) {
      heart();
      hidden = true;
    }
    c.save();
    const span = (0.87 + r() * 0.2) * (bud ? 0.58 : 1),
      size = 0.89 + r() * 0.19;
    // Tangential and outward directions are projected separately. A cupped
    // flower hides the near stamens; the back exposes the five sepals.
    c.transform(-Math.sin(a) * span, Math.cos(a) * cos * span, dx * size, dy * size, 0, 0);
    attachedPetal(c, p, r, f.dye + (back || bud ? 0.21 : 0), rank / 4);
    c.restore();
  }
  if (!back && !bud && !hidden) heart();
  if (back) cup();
}

export function variety(i: number): Flower {
  const r = random(7509 + i * 17491),
    kind = i % 8;
  return {
    open: [0.21, 0.62, 1.02, 1.27, 1.48, 1.31, 1.58, 1.22][kind],
    tilt: [1.24, 1.05, 1.32, 0.76, 0.16, 2.38, 0.48, 0.31][kind] + (r() - 0.5) * 0.28,
    phase: r() * tau,
    dye: [0.04, 0.27, 0.54, 0.82][Math.floor(i / 8)] + r() * 0.13,
    seed: 182 + i * 911,
  };
}
export function flowers(p: Paint) {
  const cell = 144,
    radius = 56;
  const page = sheet(8 * cell, 4 * cell);
  for (let i = 0; i < 32; i++) {
    page.save();
    page.translate((i % 8) * cell + cell / 2, (i >> 3) * cell + cell / 2);
    page.scale(radius, radius);
    bloom(page, p, variety(i));
    page.restore();
  }
  return (c: Ctx, x: number, y: number, size: number, turn: number, i: number) => {
    const h = (size * cell) / (2 * radius);
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.drawImage(page.canvas, (i % 8) * cell, (i >> 3) * cell, cell, cell, -h, -h, h * 2, h * 2);
    c.restore();
  };
}
