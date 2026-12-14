import { Ink, spine, type Point, type Node, type Paint, type Context } from '../brushes/pineInk';
import { smooth, noise } from '../brushes/geometry.js';
import { surface } from '../runtime/surface';

const umber = '#4c3628',
  bone = '#fff4de',
  soot = '#30251f';
function wash(p: Ink, shape: string, paint: Paint, alpha = 1) {
  const c = p.c;
  c.fillStyle = paint;
  c.globalAlpha = alpha;
  const path = new Path2D(shape);
  c.fill(path);
  return path;
}
function tint(p: Ink, a: Point, b: Point, ...colors: string[]) {
  const g = p.c.createLinearGradient(...a, ...b);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
// 顺毛流落细笔，深浅墨在轮廓内洇开，边缘偶尔挑出几根细毛。
function coat(p: Ink, shape: Path2D, x: number, y: number, w: number, h: number, angle: number) {
  const c = p.c;
  c.save();
  c.clip(shape);
  for (let i = 0; i < (w * h) / 10; i++) {
    const u = x + p.range(0, w),
      v = y + p.range(0, h);
    const lean = angle + 1.2 * (noise(u * 0.035, v * 0.031, 33) - 0.5) + p.range(-0.3, 0.3);
    const l = p.range(2, 10);
    const light = noise(u * 0.068, v * 0.071, 16) + p.range(-0.55, 0.55) > 0.5;
    const color = light ? bone : soot;
    if (i % 7 === 0) p.dot(u, v, p.range(2, 7), p.range(1, 4), color, 0.045, lean);
    p.flick(
      u,
      v,
      Math.cos(lean) * l,
      Math.sin(lean) * l,
      0.5,
      p.range(0.25, 1.2),
      color,
      p.range(0.05, 0.29),
    );
  }
  c.restore();
}

export const hooves: Point[] = [
  [154, 702],
  [217, 692],
  [289, 691],
  [306, 697],
];
// 远侧两腿略收在身后。后腿由膝折向跗关节，前腿从胸下垂到系部。
export function legs(p: Ink) {
  const paths = [
    'M188 550 Q180 573 182 589 Q184 611 165 623 L163 636 L151 685 Q150 691 156 698 L157 689 L171 637 Q172 630 180 624 Q211 604 220 567Z',
    'M207 538 Q188 554 207 586 Q217 603 202 626 Q198 631 204 640 L216 678 L213 685 L219 688 L221 677 L210 635 Q208 631 216 622 Q251 588 249 560Z',
    'M273 568 Q282 587 284 614 L286 633 L286 677 L283 684 L290 688 L291 676 L293 640 Q298 635 294 627 L297 566Z',
    'M304 560 Q290 577 297 604 L299 626 Q296 636 301 643 L302 681 L300 687 L306 694 L307 681 L306 644 Q311 636 307 630 Q309 598 323 579 L326 559Z',
  ];
  for (const i of [0, 2, 1, 3]) {
    const [x, y] = hooves[i];
    const hide = wash(
      p,
      paths[i],
      tint(p, [x, 573], [x, 696], i % 2 ? '#b4977f' : '#856d5a', '#dbc1a4', '#8a6f59', '#e5ccaa'),
    );
    const c = p.c;
    c.save();
    c.clip(hide);
    c.lineWidth = 2.7;
    c.strokeStyle = umber;
    c.globalAlpha = 0.57;
    c.stroke(hide);
    p.soft(x + (i === 0 ? 12 : i === 1 ? -12 : 0), 633, 13, 12, umber, 0.71);
    c.restore();
    coat(p, hide, x - 17, 577, 55, 111, 1.84);
    p.soft(x + 3, y, 16, 3, soot, 0.59);
    c.save();
    c.translate(x, y);
    wash(p, 'M-3 -10 L2 -8 Q3 -4 9 0 L-2 0 Z', soot);
    p.flick(1, -7, 4, 6, -0.7, 1, bone, 0.7);
    c.restore();
  }
}

function torso(p: Ink) {
  const c = p.c;
  const body = wash(
    p,
    'M181 553 C184 524 204 507 240 512 Q269 518 295 512 C321 510 328 491 330 461 L357 464 C353 498 376 519 342 552 C332 565 340 584 310 595 Q304 603 298 596 Q290 582 267 594 Q249 598 235 592 Q230 606 215 610 Q197 591 191 581 Q181 575 181 553Z',
    tint(p, [244, 506], [251, 601], '#624532', '#906442', '#b28a68', '#d2b295', '#f8ebd6'),
  );
  c.save();
  c.clip(body);
  p.soft(242, 523, 84, 38, umber, 0.61);
  p.soft(318, 548, 32, 48, '#845330', 0.5);
  p.soft(206, 572, 32, 34, bone, 0.54);
  wash(p, 'M181 538 Q187 561 206 566 Q197 559 199 545 Q203 571 217 585 L186 600Z', bone, 0.63);
  wash(p, 'M219 569 Q268 593 301 564 Q284 582 304 586 L263 609 L228 595Z', bone, 0.46);
  wash(p, 'M249 538 Q256 563 232 597 Q244 570 236 563Z', umber, 0.24);
  wash(
    p,
    'M309 514 C326 503 321 478 332 463 L367 458 L374 536 L329 574Z',
    tint(p, [322, 506], [358, 519], '#614638', '#b49072', '#f4e4cb'),
  );
  wash(
    p,
    'M345 477 Q345 503 351 510 L347 505 Q352 522 339 541 L343 530 Q330 550 335 563 L372 548 L370 463Z',
    bone,
    0.84,
  );
  for (let j = 0; j < 100; j++) {
    const x = p.range(236, 324),
      y = 584 + Math.sin((x - 256) * 0.095) * 5 + p.range(-5, 6);
    p.flick(x, y, p.range(-4, 3), p.range(4, 14), 1, p.range(0.4, 2), bone, 0.5);
  }
  for (let j = 0; j < 4; j++) {
    for (let x = 192 + p.range(0, 12); x < 329; x += p.range(8, 14)) {
      const y = 518 + j * 10 + 4 * Math.cos((x - 267) * 0.065) + p.range(-4, 3);
      if ((x < 200 && y < 528) || p.range(0, 1) < j * 0.12) continue;
      const r = p.range(2.4, 4.3) * (1 - j * 0.12);
      const slope = p.range(-1, 0.3);
      p.dot(x, y, r * 1.12, r * 0.64, bone, p.range(0.64, 1) - j * 0.05, slope);
      p.flick(x + 1, y - 1, -r - 1, 3, 0.2, r * 0.7, p.paper, 0.7);
    }
  }
  for (let j = 0; j < 21; j++) {
    const x = p.range(325, 343),
      y = p.range(484, 529);
    p.flick(x, y, -1, 4, 0.2, 2.2, bone, p.range(0.45, 0.83));
  }
  c.restore();
  coat(p, body, 179, 459, 191, 145, 2.12);
  p.flick(197, 526, 48, -13, -9, 1.7, umber, 0.64);
  p.flick(242, 513, 57, -1, 6, 1.1, soot, 0.64);
  p.flick(251, 553, -23, 49, -9, 1.3, umber, 0.58);
  p.flick(246, 591, 41, -3, 9, 1.27, umber, 0.8);
  p.flick(297, 565, 1, 39, 6, 1.45, umber, 0.61);
  p.flick(336, 554, -20, 35, -6, 1.9, umber, 0.74);
  for (let i = 0; i < 35; i++) {
    const y = p.range(487, 546),
      x = 359 - ((y - 507) / 8) ** 2;
    p.flick(x - 3, y, p.range(1, 7), p.range(6, 16), 1, p.range(0.6, 2.1), i % 4 ? bone : umber, 0.54);
  }
  p.soft(224, 580, 24, 30, '#c19e7e', 0.6, -0.42);
  p.soft(308, 577, 12, 27, '#c19e7e', 0.68, 0.21);
  // 尾毛压在白色臀斑上。
  for (let i = 0; i < 56; i++) {
    const a = p.range(-5, 6);
    p.flick(
      198 + a,
      528 + p.range(-4, 4),
      -20 + a * 0.31,
      p.range(26, 47),
      8,
      p.range(0.8, 4.7),
      i % 7 ? umber : bone,
      p.range(0.38, 0.9),
    );
  }
}

function antler(p: Ink, nodes: Node[], far = false) {
  const pts = spine(nodes);
  const c = p.c;
  for (let i = 1; i < pts.length; i++) {
    const [x, y, w] = pts[i],
      [a, b] = pts[i - 1];
    const color = p.dark ? (far ? '#ac9677' : '#c6aa88') : far ? '#88674a' : umber;
    p.line(
      [
        [a, b],
        [x, y],
      ],
      w + p.range(0, 0.4),
      color,
      1 - 0.61 * (i / pts.length) ** 2,
    );
  }
  c.save();
  for (let i = 1; i < pts.length; i++) {
    const [x, y, w] = pts[i],
      [a, b] = pts[i - 1];
    p.line(
      [
        [a, b - 0.16 * w],
        [x, y - 0.16 * w],
      ],
      w * 0.39,
      '#ecc999',
      p.range(0.27, 0.64),
    );
    if (i % 5 === 0) p.dot(a, b, 0.43 * w, 0.16 * w, soot, p.range(0.12, 0.35), 0.4);
  }
  c.restore();
}
function face(p: Ink) {
  antler(
    p,
    [
      [342, 454, 6],
      [333, 436, 5],
      [342, 423, 4],
      [345, 411, 2.3],
      [339, 399, 0.48],
    ],
    true,
  );
  antler(
    p,
    [
      [337, 431, 3],
      [331, 417, 2],
      [332, 408, 0.4],
    ],
    true,
  );
  antler(
    p,
    [
      [335, 448, 4],
      [311, 431, 3],
      [305, 410, 2],
      [296, 398, 0.4],
    ],
    true,
  );
  antler(p, [
    [337, 456, 8],
    [318, 443, 6.4],
    [283, 444, 6.2],
    [254, 426, 5.4],
    [248, 403, 3.8],
    [254, 382, 2.3],
    [270, 361, 0.3],
  ]);
  antler(p, [
    [314, 444, 5],
    [322, 429, 4],
    [319, 413, 3],
    [300, 389, 0.35],
  ]);
  antler(p, [
    [318, 418, 3.7],
    [300, 416, 2.8],
    [283, 408, 0.45],
  ]);
  antler(p, [
    [288, 444, 4],
    [279, 431, 3],
    [273, 414, 0.4],
  ]);
  antler(p, [
    [257, 428, 4],
    [240, 432, 3],
    [224, 420, 0.4],
  ]);
  antler(p, [
    [250, 410, 3.7],
    [235, 402, 2],
    [224, 386, 0.25],
  ]);
  antler(p, [
    [252, 391, 2.3],
    [253, 375, 0.3],
  ]);
  wash(p, 'M347 450 Q350 428 366 425 Q369 442 354 451Z', '#856648');
  wash(p, 'M349 445 Q352 432 365 426 Q359 439 353 445Z', '#d7bc96');
  p.flick(352, 446, 10, -16, -3, 3, umber, 0.67);
  const shape = wash(
    p,
    'M330 469 Q325 453 340 446 Q348 441 364 446 Q376 446 383 442 Q391 440 388 451 Q386 458 377 461 Q365 477 355 480 Q334 483 330 469Z',
    tint(p, [342, 444], [356, 480], '#654635', '#b7906c', '#e9d0af', '#fff4db'),
  );
  p.soft(347, 457, 13, 12, umber, 0.78);
  wash(p, 'M338 459 Q347 447 362 452 Q351 451 345 458 L354 458Z', bone, 0.93);
  wash(p, 'M344 458 Q348 450 358 454 L354 456 Q352 461 344 458Z', soot);
  p.dot(350, 455.8, 2.6, 2.8, '#201911', 1);
  p.dot(350.7, 454.7, 1, 1, p.paper, 1);
  p.flick(357, 451, 20, -4, -1, 1.5, umber, 0.77);
  p.flick(359, 454, 20, 0, -4, 3, bone, 0.67);
  wash(p, 'M377 445 Q390 437 388 449 Q384 454 379 450Z', '#231d18');
  p.dot(384, 444, 2, 0.75, bone, 0.68, -0.36);
  p.flick(387, 451, -16, 11, 2, 1.7, soot, 0.95);
  p.flick(356, 480, 15, -17, -3, 1.4, umber, 0.83);
  p.flick(335, 468, 12, 12, 4, 1.4, umber, 0.54);
  coat(p, shape, 329, 442, 60, 39, 2.7);
}
function ear(p: Ink) {
  wash(p, 'M0 0 Q-15 -21 -35 -14 Q-25 7 -7 3Z', umber);
  wash(p, 'M-3 0 Q-18 -17 -32 -13 Q-20 3 -5 2Z', bone);
  wash(p, 'M-7 -1 Q-19 -13 -28 -11 Q-18 1 -7 0Z', '#886451');
  p.flick(-6, 1, -17, -9, -3, 2.8, soot, 0.66);
  for (let i = 0; i < 10; i++) p.flick(-3, 1, p.range(-14, -4), p.range(-6, 3), 0.5, 1, bone, 0.88);
}

// 各片保留同一组画稿坐标，耳根随头骨，胸廓绕腹底呼吸，四蹄始终落在静态坡面。
export function sika(dark: boolean) {
  const layer = (x: number, y: number, w: number, h: number, paint: (p: Ink) => void) => {
    const sheet = surface(null, { W: w, H: h, dpr: 2.5 });
    const c = sheet.getContext('2d')!;
    c.translate(-x, -y);
    paint(new Ink(c, dark, 'sika' + x));
    if (dark) {
      c.globalCompositeOperation = 'source-atop';
      c.globalAlpha = 0.21;
      c.fillStyle = '#4c5a56';
      c.fillRect(x, y, w, h);
    }
    return { sheet, draw: (ctx: Context) => ctx.drawImage(sheet, x, y, w, h) };
  };
  const body = layer(158, 451, 218, 168, torso),
    head = layer(213, 352, 186, 142, face),
    near = layer(-40, -24, 46, 36, ear);
  return {
    draw(c: Context, t: number, age: number) {
      const alert = smooth(age / 0.62) * (1 - smooth((age - 1.32) / 1.72));
      const listen = smooth((noise(t * 0.26, 2, 82) - 0.56) * 3);
      const twitch = Math.sin(age * 15) * Math.exp(-age * 3.4);
      const breath = 0.007 * Math.sin(t * 1.96 + 0.4 * Math.sin(t * 0.76));
      c.save();
      c.globalAlpha = 1;
      c.translate(0, 595);
      c.scale(1, 1 + breath);
      c.translate(0, -595);
      body.draw(c);
      c.translate(344, 470);
      c.rotate(-0.125 * alert - 0.048 * listen + 0.012 * Math.sin(t * 0.81));
      c.translate(-344, -470);
      head.draw(c);
      c.translate(337, 464);
      c.rotate(
        0.37 * alert +
          0.44 * twitch +
          0.24 * listen +
          0.12 * Math.sin(t * 11) * smooth((noise(t * 1.14, 1, 75) - 0.7) * 4),
      );
      near.draw(c);
      c.restore();
    },
    destroy() {
      for (const { sheet } of [body, head, near]) sheet.width = sheet.height = 0;
    },
  };
}
