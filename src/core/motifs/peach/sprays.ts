import { dot, fill, line, pool, random, sheet, tau, type Ctx, type Paint, type Random } from './brush';

// 林中的花只占几像素。用分开的瓣尖、花心和花萼交代朝向，笔墨在建稿期间复用。
export function sprays(c: Ctx, p: Paint) {
  const d = 36,
    cols = 8,
    atlas = sheet(d * cols, d * 4),
    r = random(195);
  for (let kind = 0; kind < 4; kind++) {
    for (let i = 0; i < cols; i++) {
      atlas.save();
      atlas.translate((i + 0.5) * d, (kind + 0.5) * d);
      const shade = i === 0 ? p.blush : i % 3 === 1 ? p.tip : p.petal;
      if (kind === 3) {
        dot(atlas, 0, 3, 6, 9, p.sepal, 0.74);
        dot(atlas, -1, -2, 6.5, 9, p.blush, 0.96, -0.24);
        dot(atlas, 1, -4, 5, 6, p.petal, 0.96, 0.38);
        dot(atlas, 2, -6, 2.3, 3.5, p.tip, 0.91, 0.54);
      } else {
        if (kind) dot(atlas, 0, 4, 5, 3, p.sepal, 0.89);
        const count = 5 - kind;
        for (let j = 0; j < count; j++) {
          atlas.save();
          const angle = kind ? (j / (count - 1) - 0.5) * (kind === 1 ? 2.96 : 1.68) : (tau * j) / count;
          atlas.rotate(angle + r() * 0.22);
          atlas.scale(0.84 + r() * 0.28, 0.74 + r() * 0.36);
          atlas.beginPath();
          atlas.moveTo(0, 1);
          atlas.bezierCurveTo(-4, -1, -10, -12, -4, -14);
          atlas.quadraticCurveTo(-1, -15, 0.3, -13.4);
          atlas.bezierCurveTo(6, -17, 10, -6, 0, 1);
          fill(atlas, j % 3 ? shade : p.petal, 0.92);
          dot(atlas, -1, -10, 4.5, 3.7, p.tip, 0.33 + 0.5 * r(), -0.4);
          dot(atlas, 0, -3, 2, 4, p.blush, 0.52);
          atlas.restore();
        }
        pool(atlas, 0, 0, 6, 6, p.rose, 0.72);
        dot(atlas, 0, 0, 2.1, 1.8, p.sepal, 0.87);
        if (kind < 2)
          for (let j = 0; j < 6; j++) {
            const a = r() * (kind ? 2.68 : tau) - (kind ? 1.34 : 0);
            const u = Math.sin(a) * 6,
              v = -Math.cos(a) * 6;
            line(
              atlas,
              [
                [0, 0],
                [u, v],
              ],
              0.76,
              p.rose,
              0.92,
            );
            dot(atlas, u, v, 0.95, 0.9, j % 2 ? p.pollen : p.rose, 0.95);
          }
      }
      atlas.restore();
    }
  }
  return function bloom(x: number, y: number, size: number, angle: number, kind: number, r: Random) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.globalAlpha *= 0.71 + r() * 0.29;
    c.drawImage(
      atlas.canvas,
      Math.floor(r() * cols) * d,
      kind * d,
      d,
      d,
      -size,
      -size,
      size * 2,
      size * 2,
    );
    c.restore();
  };
}
