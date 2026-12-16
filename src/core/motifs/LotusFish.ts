import type { Factory, View as SceneView } from '../types';
import { surface } from '../runtime/surface';
import { Ripples } from './Ripples';
import { pondLayout, type LotusFishArt } from './PondComposition';
import { lotusFishArt, drawPondWater, leafPivot } from './lotusFishArt.js';
import { clamp, smooth, motifOpacity } from '../math';
import { swimmers, school, type Swimmer } from './swimmers';
// 以吻端为锚点。小鱼绕卷叶走一圈，沿途的弦方向决定头部朝向与身体的弯度。
function lotusSchool(env: SceneView, time: number) {
  const view = pondLayout(env.W, env.H);
  const { portrait, phone } = view;
  // 短屏保持鱼身尺寸，收一点尾梢，并把穿叶游线压低，给两尾留出水道。
  const tight = phone ? clamp((2.08 - env.H / env.W) / 0.26, 0, 1) : 0;
  const fish: Swimmer[] = [];
  if (!phone)
    fish.push({
      ...school[2],
      x: portrait ? 1054 : 449,
      y: portrait ? 463 : 680,
      scale: portrait ? 0.73 : 0.71,
      tailScale: 1.12,
      rate: 0.84,
      angle: 3.79,
      bend: -1.19,
      alpha: 0.94,
    });
  // 手机保留斜向上游的中鱼，吻端避开试写行，尾部留给下方穿叶的小鱼。
  if (!portrait || phone)
    fish.push({
      ...school[1],
      pattern: 'ink',
      x: phone ? 970 : 781,
      y: phone ? clamp((env.H * 0.61 - view.y) / view.scale, 220, 313) : 541,
      scale: phone ? 0.71 : 0.51,
      tailScale: 1.19 - 0.15 * tight,
      rate: 1.02,
      angle: 1.82,
      bend: 0.55,
      alpha: 0.86,
    });
  // 叶下稍歇，出水时加快划动。相位始终向前，不改变绕叶路径。
  const phase = time * 0.22 - 1.16 + 0.15 * Math.sin(time * 0.44);
  const rx = portrait ? 182 : 155,
    ry = portrait ? 96 - 14 * tight : 72;
  const heading = (q: number) => Math.atan2(-ry * Math.sin(q), -rx * Math.cos(q));
  const angle = heading(phase - 0.12);
  const turn = heading(phase - 1.04) - angle;
  fish.push({
    ...school[0],
    pattern: 'ink',
    x: (phone ? 905 : 951) + rx * Math.sin(phase),
    y: (phone ? 726 + 34 * tight : 747) - ry * Math.cos(phase),
    scale: portrait ? 0.43 : 0.375,
    tailScale: 0.95,
    rate: 1.29,
    angle,
    bend: Math.atan2(Math.sin(turn), Math.cos(turn)),
    alpha: 0.79,
  });
  return { ...view, fish };
}

// 两个场景只共用轮廓命中和尾部短波。莲池继续按原游线绕叶。
function pondPose(f: Swimmer, time: number) {
  const sec = time + f.phase;
  const cycle = sec * f.rate;
  const glide = Math.sin(cycle * 0.26 + 0.23 * Math.sin(cycle * 0.53));
  const circlesLeaf = f.seed === 13;
  const turn = Math.sin(sec * 0.41) * 0.048;
  return {
    ...f,
    pond: true,
    x: f.x + (circlesLeaf ? 0 : 30 * glide),
    y:
      f.y +
      (circlesLeaf
        ? 0
        : f.seed === 91
          ? 13 * glide + 6 * Math.sin(cycle * 0.46)
          : 16 * Math.cos(cycle * 0.27)),
    effort: (0.8 + 0.21 * Math.cos(sec * 0.37)) * (circlesLeaf ? 0.86 : 0.72),
    beat: cycle + 0.47 * Math.sin(sec * 0.37),
    angle: f.angle + turn,
    bend: f.bend + 0.12 * Math.sin(sec * 0.35) - turn * 1.6,
    lift: 0,
    paddle: 1,
  };
}

export const create: Factory = (root, env) => {
  const { W, H, dark } = env,
    rgba = surface(root, env),
    front = surface(root, { W, H, dpr: Math.min(1.5, env.dpr) });
  const c = rgba.getContext('2d')!,
    g = front.getContext('2d')!,
    group = swimmers(c, dark);
  const art = lotusFishArt(dark),
    rings = new Ripples(env, true),
    curl = { kick: 0, vel: 0 };
  let settled = false,
    last = -100,
    wasStill = false;
  function drawLotusFish(c: CanvasRenderingContext2D, art: LotusFishArt) {
    const view = pondLayout(env.W, env.H);
    const { x, y, scale } = view.lotus;
    const paint = ({ canvas, left, top, w, h }: typeof art.leaf) =>
      c.drawImage(canvas, left, top, w, h);
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    paint(art.back);
    c.save();
    c.translate(...leafPivot);
    c.rotate(curl.kick * 0.29);
    c.translate(-leafPivot[0], -leafPivot[1]);
    if (scale < 0.7) c.imageSmoothingQuality = 'high';
    paint(art.leaf);
    c.restore();
    c.restore();
    // 以原稿底边中点落位，不跟随手机上荷组的放大和左移，给两片近景留水隙。
    c.save();
    c.translate(W * (view.phone ? 0.55 : 0.5), H);
    c.scale(view.scale, view.scale);
    c.translate(-836, -941);
    paint(art.front);
    c.restore();
    const size = view.scale * (view.portrait ? 0.72 : 0.83);
    // 横屏侧边留白变窄时，近叶下沉，避开大鱼下摆的尾尖。
    const drop = view.portrait ? 0 : Math.max(0, 46 * view.scale - view.x * 0.6);
    c.save();
    c.translate(0, env.H - art.corner.h * size + drop);
    c.scale(size, size);
    paint(art.corner);
    c.restore();
  }
  return {
    layers: { rgba, front },
    ownReveal: true,
    frame(ms, still) {
      if (wasStill !== still) {
        wasStill = still;
        settled = false;
        last = -100;
        group.reset();
        rings.rings.length = 0;
        curl.kick = curl.vel = 0;
      }
      const t = ms / 1000,
        view = lotusSchool(env, t),
        reveal = still ? 1 : smooth(clamp(t / 2.6, 0, 1));
      rgba.style.opacity = String(still ? 1 : motifOpacity(t));
      c.clearRect(0, 0, W, H);
      drawPondWater(c, art, view, W, H, t);
      c.save();
      c.translate(view.x, view.y);
      c.scale(view.scale, view.scale);
      group.begin();
      for (const f of view.fish) group.paint(f, pondPose(f, t), t, view.x, view.y, view.scale);
      c.restore();
      if (settled || (!still && ms - last < 30)) return;
      g.clearRect(0, 0, W, H);
      g.globalAlpha = reveal * (dark ? 0.81 : 1);
      curl.vel = (curl.vel - curl.kick * 0.034) * 0.89;
      curl.kick = clamp(curl.kick + curl.vel, -0.13, 0.13);
      settled =
        reveal === 1 && !rings.rings.length && Math.abs(curl.kick) + Math.abs(curl.vel) < 0.0005;
      if (settled) curl.kick = curl.vel = 0;
      drawLotusFish(g, art);
      rings.draw(g, Math.min(0.055, (ms - last) / 1000), ms, false);
      last = ms;
    },
    pointer({ phase, x, y, dx, dy }, ms) {
      if (phase !== 'move' && phase !== 'down') {
        group.release();
        return false;
      }
      settled = false;
      const view = pondLayout(env.W, env.H).lotus;
      const u = (x - view.x) / view.scale,
        v = (y - view.y) / view.scale;
      const onLeaf = Math.hypot((u - 1205) / 244, (v - 705 + (u - 1205) * 0.29) / 95) < 1;
      if (onLeaf) curl.vel += clamp(dx * 0.002 + dy * 0.003, -0.07, 0.07);
      const wave = v > 535 && Math.hypot(dx, dy) > 7 && rings.rings.length < (env.dark ? 4 : 9);
      if (wave) rings.addRing(x, y, 0.23);
      return group.hit(x, y, ms / 1000, dx, dy) || onLeaf || wave;
    },
  };
};
