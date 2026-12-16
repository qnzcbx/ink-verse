import { bloom, petal, variety } from './flower';
import { drag, fill, line, path, pool, random, type Ctx, type Paint, type Point } from './brush';
import { broken, cleave, fleck } from './stoneInk';

type Face = [lip: Point[], dx: number, dy: number, tone: number];

// Deposits sit in the plane of each shelf. Painting them between slabs lets
// the next lip hide the downhill petals without masking the rest of the flower.
function litter(
  c: Ctx,
  p: Paint,
  x: number,
  y: number,
  angle: number,
  tilt: number,
  size: number,
  petals: number,
) {
  const r = random(x * 317 + y);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size, size * tilt);
  pool(c, 0, 0.19, 1.3, 1, p.ink, 0.44);
  if (petals === 5) {
    bloom(c, p, variety(x % 2 ? 4 : 15));
  } else {
    for (let i = 0; i < petals; i++) {
      c.save();
      c.rotate(-1.57 + i * 1.47 + r() * 0.48);
      c.scale(0.72 + r() * 0.28, 0.78 + r() * 0.35);
      petal(c, p, r, 0.21 + r() * 0.51, i === 2);
      c.restore();
    }
  }
  c.restore();
}

export function* terrace(c: Ctx, p: Paint) {
  const r = random(80402);
  const paper = p.dark ? '#8c867c' : '#f6e9dd',
    shadow = p.dark ? '#11161a' : '#332c2a';
  const slab = (rim: Point[], faces: Face[], light: number, turn: number, fade = false) => {
    const edge = broken(rim, r, 2.4);
    const ys = rim.map((q) => q[1]);
    const top = Math.min(...ys),
      bottom = Math.max(...ys);
    const x = rim[0][0];
    const wash = c.createLinearGradient(x, top, x + turn, bottom);
    wash.addColorStop(0, paper);
    wash.addColorStop(0.41, p.light);
    wash.addColorStop(0.93, paper);
    c.save();
    path(c, edge);
    c.closePath();
    fill(c, wash, 0.99);
    c.clip();

    fill(c, p.dark ? shadow : p.stone, light);
    for (const [lip, dx, dy, tone] of faces) {
      const [u, v] = lip[Math.floor(lip.length / 2)];
      const depth = Math.hypot(dx, dy);
      pool(
        c,
        u + dx * 0.4,
        v + dy * 0.4,
        depth * 0.82,
        depth * 0.52,
        shadow,
        tone * 0.53,
        Math.atan2(dy, dx),
      );
      cleave(c, r, shadow, lip, dx, dy, tone * 0.88);
      const grain = random(Math.floor(u * 571 + v));
      // A second dilute wash cuts across the fissure, leaving patches of bare stone.
      for (let k = 0; k < 9; k++) {
        const t = grain(),
          [a, b] = lip[Math.floor(grain() * lip.length)];
        const x = a + t * dx + (grain() - 0.5) * 19,
          y = b + t * dy;
        const color = k % 3 ? p.light : shadow;
        pool(c, x, y, 6 + grain() * 14, 6 + grain() * 11, color, 0.38);
        fleck(c, grain, x, y, 8 + grain() * 19, 1 + grain() * 2.8, k % 2 ? p.white : p.stone, 0.5);
        drag(c, grain, x - 9, y + 5, 8 + grain() * 21, -grain() * 17, 4 + grain() * 10, color, 0.43);
      }
      for (let j = 0; j < lip.length - 1; j++) {
        const [a, b] = lip[j],
          [e, f] = lip[j + 1];
        drag(c, r, a, b - 2, e - a, f - b, 4 + r() * 5, p.white, 0.59);
        if (r() < 0.67) fleck(c, r, a + dx * 0.2, b + dy * 0.19, 14, 2.4, p.light, 0.72);
      }
    }
    // Damp and dry marks cluster around folds, leaving the broad lights unworked.
    for (let i = 1; i < edge.length - 4; i += 4 + Math.floor(r() * 11)) {
      const [a, b] = edge[i],
        [u, v] = edge[i + 4];
      pool(c, a, b, 8 + r() * 22, 5 + r() * 15, i % 3 ? p.stone : p.light, 0.36);
      drag(c, r, a, b, u - a, v - b, 5 + r() * 11, i % 2 ? shadow : p.white, 0.48);
    }
    if (fade) {
      // Let a few dry brush ends trail off into the unpainted margin.
      for (let i = 0; i < 23; i++) {
        const x = 46 + r() * 194,
          y = 737 + x * 0.47 + r() * 21;
        drag(c, r, x, y, 16 + r() * 19, 14 + r() * 42, 9 + r() * 20, i % 2 ? p.stone : shadow, 0.21);
        fleck(c, r, x, y, 29, 2.5, p.stone, 0.43);
      }
      const mist = c.createLinearGradient(199, 794, 148, 922);
      mist.addColorStop(0, shadow + '00');
      mist.addColorStop(0.85, shadow + 'de');
      mist.addColorStop(1, shadow);
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = mist;
      c.fillRect(-30, 713, 341, 250);
    }
    c.restore();
    for (let i = 1; i < edge.length - 3; i += 3 + Math.floor(r() * 10)) {
      if (fade && edge[i][1] > 885) continue;
      line(c, edge.slice(i, i + 2 + Math.floor(r() * 9)), 0.45 + r() * 1.84, shadow, 0.26 + r() * 0.47);
    }
  };

  // Corners of the plinth sit on two adjacent stones. Their feet disappear
  // into the joint between the tilted ledge and the broad rock in the stream.
  slab(
    [
      [-20, 682],
      [60, 673],
      [110, 690],
      [157, 684],
      [193, 703],
      [218, 776],
      [121, 802],
      [-20, 788],
    ],
    [
      [
        [
          [19, 722],
          [56, 693],
          [84, 691],
          [110, 701],
        ],
        -20,
        46,
        0.84,
      ],
      [
        [
          [93, 711],
          [136, 688],
          [169, 694],
          [192, 706],
        ],
        -18,
        56,
        0.69,
      ],
      [
        [
          [68, 729],
          [117, 720],
          [142, 735],
        ],
        6,
        34,
        0.6,
      ],
    ],
    0.5,
    -19,
  );
  slab(
    [
      [139, 764],
      [155, 713],
      [171, 688],
      [202, 675],
      [234, 671],
      [258, 672],
      [279, 684],
      [286, 720],
      [312, 745],
      [287, 784],
      [181, 798],
    ],
    [
      [
        [
          [144, 745],
          [158, 697],
          [184, 687],
          [204, 682],
        ],
        -5,
        51,
        0.72,
      ],
      [
        [
          [220, 674],
          [247, 674],
          [266, 681],
          [278, 706],
        ],
        11,
        58,
        0.8,
      ],
      [
        [
          [193, 711],
          [201, 698],
          [222, 690],
          [231, 696],
        ],
        -5,
        28,
        0.36,
      ],
      [
        [
          [231, 698],
          [245, 703],
          [249, 716],
        ],
        9,
        31,
        0.55,
      ],
      [
        [
          [170, 713],
          [186, 721],
          [190, 743],
        ],
        6,
        27,
        0.62,
      ],
    ],
    0.14,
    -2,
  );
  slab(
    [
      [253, 765],
      [284, 731],
      [302, 719],
      [330, 716],
      [350, 718],
      [378, 725],
      [389, 739],
      [402, 780],
      [445, 807],
      [427, 847],
      [300, 861],
    ],
    [
      [
        [
          [274, 746],
          [302, 733],
          [338, 728],
          [361, 737],
        ],
        -19,
        39,
        0.78,
      ],
      [
        [
          [330, 724],
          [355, 731],
          [379, 738],
          [390, 752],
        ],
        13,
        59,
        0.94,
      ],
      [
        [
          [318, 753],
          [345, 746],
          [356, 754],
        ],
        9,
        48,
        0.54,
      ],
      [
        [
          [377, 790],
          [386, 766],
          [399, 778],
        ],
        9,
        47,
        0.7,
      ],
    ],
    0.32,
    -12,
  );
  yield;
  slab(
    [
      [238, 815],
      [297, 766],
      [327, 754],
      [357, 764],
      [377, 781],
      [403, 790],
      [414, 822],
      [389, 863],
      [276, 882],
    ],
    [
      [
        [
          [318, 769],
          [350, 776],
          [362, 790],
          [391, 788],
        ],
        9,
        44,
        0.73,
      ],
      [
        [
          [340, 814],
          [368, 797],
          [384, 811],
        ],
        -11,
        39,
        0.82,
      ],
    ],
    0.28,
    11,
  );

  for (const [x, y, angle, size, n] of [
    [340, 776, -1.6, 18, 3],
    [364, 784, -0.61, 15, 1],
    [378, 798, -0.54, 16, 3],
    [315, 766, -0.47, 12, 1],
    [343, 798, 0.48, 13, 1],
  ]) {
    litter(c, p, x, y, angle, 0.69, size, n);
  }
  // Rounded block at the drop. Its shaded face turns under a broken horizontal lip.
  slab(
    [
      [311, 876],
      [338, 842],
      [357, 811],
      [390, 797],
      [419, 795],
      [445, 787],
      [484, 786],
      [513, 795],
      [529, 809],
      [545, 844],
      [552, 870],
      [532, 878],
      [494, 879],
      [459, 876],
      [406, 883],
      [369, 880],
    ],
    [
      [
        [
          [340, 847],
          [376, 819],
          [405, 816],
          [430, 804],
          [460, 809],
        ],
        -24,
        56,
        0.63,
      ],
      [
        [
          [391, 835],
          [423, 818],
          [459, 811],
          [488, 826],
          [503, 850],
        ],
        -12,
        48,
        0.81,
      ],
      [
        [
          [457, 801],
          [482, 797],
          [507, 806],
          [526, 825],
          [527, 846],
        ],
        19,
        49,
        0.93,
      ],
      [
        [
          [495, 836],
          [509, 838],
          [524, 859],
        ],
        7,
        35,
        0.93,
      ],
      [
        [
          [410, 863],
          [452, 857],
          [464, 846],
        ],
        -19,
        29,
        0.52,
      ],
    ],
    0.28,
    6,
  );
  // A tilted shelf above the water, then a pale slab running out of frame.
  slab(
    [
      [91, 813],
      [136, 783],
      [164, 768],
      [210, 753],
      [236, 747],
      [266, 750],
      [289, 761],
      [309, 774],
      [326, 799],
      [336, 837],
      [335, 862],
      [323, 886],
      [283, 893],
      [194, 893],
    ],
    [
      [
        [
          [150, 788],
          [192, 771],
          [214, 772],
          [246, 766],
          [271, 777],
        ],
        4,
        48,
        0.93,
      ],
      [
        [
          [232, 773],
          [266, 769],
          [289, 787],
          [301, 808],
        ],
        22,
        46,
        0.58,
      ],
      [
        [
          [264, 754],
          [296, 766],
          [311, 788],
          [319, 808],
        ],
        17,
        61,
        0.89,
      ],
      [
        [
          [312, 816],
          [322, 838],
          [324, 865],
        ],
        -9,
        36,
        0.9,
      ],
      [
        [
          [207, 805],
          [237, 792],
          [256, 805],
          [269, 832],
        ],
        18,
        47,
        0.75,
      ],
    ],
    0.17,
    3,
  );
  yield;
  litter(c, p, 293, 759, 0.37, 0.77, 22, 5);
  litter(c, p, 204, 798, -0.31, 0.72, 18, 5);
  litter(c, p, 248, 751, -0.32, 0.56, 12, 2);
  litter(c, p, 259, 744, 0.38, 0.68, 11, 1);
  litter(c, p, 196, 784, 0.38, 0.59, 9, 1);
  slab(
    [
      [-24, 727],
      [30, 737],
      [91, 755],
      [139, 768],
      [173, 789],
      [214, 812],
      [238, 840],
      [266, 880],
      [288, 949],
      [-28, 956],
    ],
    [
      [
        [
          [-9, 734],
          [26, 737],
          [67, 750],
          [92, 768],
        ],
        -9,
        34,
        0.33,
      ],
      [
        [
          [82, 757],
          [131, 768],
          [160, 784],
          [184, 804],
        ],
        13,
        32,
        0.37,
      ],
      [
        [
          [156, 793],
          [180, 802],
          [209, 823],
          [217, 841],
        ],
        17,
        51,
        0.45,
      ],
      [
        [
          [203, 811],
          [222, 822],
          [234, 848],
          [261, 875],
        ],
        15,
        53,
        0.54,
      ],
    ],
    0.07,
    17,
    true,
  );
  for (const [x, y, w] of [
    [342, 872, 12],
    [358, 875, 8],
    [517, 874, 11],
    [528, 875, 6],
    [321, 886, 8],
    [395, 804, 14],
    [417, 799, 7],
  ]) {
    const crown = broken(
      [
        [x - w, y],
        [x - w * 0.6, y - w * 0.56],
        [x + w * 0.36, y - w * 0.73],
        [x + w, y],
        [x + w * 0.6, y + w * 0.21],
      ],
      r,
      1.3,
    );
    path(c, crown);
    fill(c, p.stone);
    drag(c, r, x - w * 0.25, y - w * 0.61, w * 0.6, w * 0.75, 5, shadow, 0.83);
    line(c, crown.slice(0, Math.ceil(crown.length * 0.6)), 1.3, p.light, 0.95);
  }
  for (const [x, y] of [
    [115, 691],
    [160, 700],
    [187, 693],
    [276, 685],
    [338, 720],
    [357, 731],
    [367, 799],
    [204, 779],
    [247, 805],
    [292, 783],
    [415, 810],
    [483, 811],
    [510, 842],
    [227, 843],
  ]) {
    fleck(c, r, x, y, 22, 3.6, r() < 0.6 ? shadow : p.moss, 0.93);
    fleck(c, r, x + 6, y - 5, 15, 1.75, p.edge, 0.83);
  }
  pool(c, 428, 780, 94, 29, p.moss, 0.44);
  for (const [x, y] of [
    [415, 787],
    [457, 790],
    [484, 795],
    [377, 789],
    [431, 778],
  ]) {
    pool(c, x, y + 7, 49, 27, p.moss, 0.51);
    for (let i = 0; i < 8; i++) {
      const dx = (r() - 0.5) * 48,
        dy = 6 + r() * 24;
      line(
        c,
        [
          [x, y],
          [x + dx * 0.3, y - dy * 0.73],
          [x + dx, y - dy],
        ],
        0.6 + r(),
        p.moss,
        0.49,
      );
      fleck(c, r, x + dx, y - dy, 16, 2.5, i % 2 ? p.moss : p.wood, 0.56);
    }
  }
  for (const [x, y] of [
    [275, 876],
    [385, 868],
    [429, 863],
    [204, 720],
    [131, 723],
  ]) {
    drag(c, r, x - 16, y, 32, -5, 9, p.stone, 0.47);
    fleck(c, r, x, y, 24, 2.7, shadow, 0.49);
  }
  for (let i = 0; i < 18; i++) {
    const x = 315 + r() * 227;
    drag(c, r, x, 880 + r() * 7, 10 + r() * 45, -1, r() * 4 + 1, p.white, 0.74);
  }
}
