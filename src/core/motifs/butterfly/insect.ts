import {
  broken,
  dot,
  drag,
  fill,
  line,
  opaque,
  path,
  pool,
  trace,
  type Ctx,
  type Paint,
  type Point,
} from './ink';

export function insect(p: Paint) {
  const body = opaque('thorax', 982, 566, 125, 96, (c, r) => {
    const { ink, clay, ivory, wing, cocoa } = p;
    // 足的基节落在胸节上。远侧足淡于近侧足，末端沿花瓣的承托面弯折。
    const legs: Point[][] = [
      [
        [1024, 610],
        [1014, 614],
        [1008, 610],
        [1009, 631],
        [1005, 637],
      ],
      [
        [1031, 613],
        [1027, 619],
        [1016, 614],
        [1019, 635],
        [1015, 641],
      ],
      [
        [1037, 610],
        [1044, 619],
        [1048, 617],
        [1047, 636],
        [1041, 641],
      ],
      [
        [1023, 611],
        [1013, 616],
        [1000, 608],
        [1003, 624],
        [1006, 638],
        [1004, 642],
        [999, 644],
      ],
      [
        [1029, 614],
        [1033, 621],
        [1023, 620],
        [1019, 636],
        [1016, 647],
        [1011, 649],
      ],
      [
        [1036, 614],
        [1042, 622],
        [1041, 631],
        [1036, 643],
        [1031, 645],
      ],
    ];
    legs.forEach((pts, i) => {
      const a = i < 3 ? 0.49 : 0.98;
      line(c, pts, 1.06, p.dark ? p.edge : cocoa, a);
      line(c, pts.slice(0, 3), 1.45, p.dark ? clay : cocoa, a);
      for (const [x, y] of pts.slice(1, 4)) dot(c, x, y, 0.8, 0.89, ink, a);
    });
    const abdomen = trace(
      [
        [1035, 604],
        [1052, 605],
        [1088, 633],
        [1082, 636],
        [1070, 638],
        [1047, 626],
        [1032, 616],
        [1026, 613],
        [1027, 605],
        [1035, 604],
      ],
      0.65,
    );
    path(c, abdomen);
    fill(c, cocoa);
    c.save();
    c.clip();
    pool(c, 1053, 621, 32, 7, clay, 1, 0.48);
    for (let i = 0; i < 7; i++) {
      const x = 1044 + 6 * i,
        y = 612 + i * 3.3;
      line(
        c,
        trace(
          [
            [x + 2, y - 9],
            [x + 5, y - 2],
            [x - 3, y + 6],
            [x - 7, y + 7],
          ],
          0.8,
        ),
        1.2,
        ink,
        0.8,
      );
      drag(c, r, x, y, -3, 10, 3, ivory, 0.58);
    }
    c.restore();
    dot(c, 1030, 606, 17, 11, cocoa, 1, 0.49);
    pool(c, 1028, 610, 17, 11, p.clay, 1, 0.6);
    for (let i = 0; i < 195; i++) {
      const a = r() * 6.28,
        t = Math.sqrt(r());
      const x = 1029 + t * Math.cos(a) * 14,
        y = 605 + t * Math.sin(a) * 10;
      const col = i % 4 === 0 ? ink : y > 604 ? ivory : clay;
      line(
        c,
        [
          [x, y],
          [x + 3 + r() * 6, y + 2 + r() * 6],
        ],
        0.38 + 0.74 * r(),
        col,
        0.64,
      );
    }
    dot(c, 1010, 594, 10, 10.6, wing, 1, -0.31);
    pool(c, 1009, 598, 11, 9, ivory, 0.85);
    for (let i = 0; i < 34; i++) {
      const x = 1002 + r() * 17;
      line(
        c,
        [
          [x, 593],
          [x - 3 * r(), 586 - r() * 6],
        ],
        0.6 + r(),
        ink,
        0.76,
      );
    }
    dot(c, 1011, 594, 5.8, 7.25, p.clay, 1);
    dot(c, 1011, 593, 4.5, 6, ink, 1, -0.09);
    dot(c, 1012, 590, 1.04, 1.3, ivory, 1);
    dot(c, 1006, 602, 1.35, 1.9, ink, 0.79);
    line(
      c,
      trace(
        [
          [1006, 600],
          [998, 603],
          [1009, 607],
          [1010, 603],
        ],
        0.45,
      ),
      0.8,
      cocoa,
      0.94,
    );
    broken(c, r, abdomen, ink, 0.85, 0.8);
  });
  return (c: Ctx, sway: number) => {
    for (let i = 0; i < 2; i++) {
      const tip: Point = i ? [909, 524 + sway * 4] : [926, 529 - sway * 2];
      const pts = trace([[1008 + i * 3, 589], [994, 564], [947, 517 + i * 3], tip], 1.3);
      line(c, pts, i ? 0.95 : 0.68, p.dark ? p.edge : p.ink, i ? 0.92 : 0.56);
      line(c, pts.slice(-10), 1.65, p.dark ? p.light : p.cocoa, 0.87);
      dot(c, ...tip, 1.69, 0.93, p.dark ? p.edge : p.ink, 0.89, -0.15);
    }
    body(c, 0, 0);
  };
}
