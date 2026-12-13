import { clamp, smooth } from '../math';
import { rippleInk } from '../brushes/waterInk';
import type { View } from '../types';
export class Ripples {
  constructor(
    readonly env: View,
    readonly lotusFish: boolean,
  ) {}
  nextFall = 0;
  rings: { x: number; y: number; age: number; life: number; alpha: number }[] = [];
  falling: { x: number; y: number; start: number; life: number; alpha: number }[] = [];
  addRing(x: number, y: number, alpha: number = 0.3) {
    this.rings.push({ x, y, age: 0, life: 1.6 + Math.random() * 0.8, alpha });
    if (this.rings.length > 55) this.rings.shift();
  }
  rainFall(now: number) {
    const x =
      (Math.random() < 0.57 ? 0.05 + Math.random() * 0.32 : 0.67 + Math.random() * 0.3) *
      this.env.W;
    const y = (0.35 + Math.random() * 0.55) * this.env.H;
    this.falling.push({
      x,
      y,
      start: now,
      life: 0.23 + Math.random() * 0.32,
      alpha: 0.16 + Math.random() * 0.23,
    });
    if (Math.random() < 0.78) this.addRing(x, y + 10, 0.19 + Math.random() * 0.15);
    this.nextFall = now + 48 + Math.random() * 78;
  }
  ripple(c: CanvasRenderingContext2D, ring: Ripples['rings'][number]) {
    let t = ring.age / ring.life,
      s = smooth(clamp(t, 0, 1)),
      radius = 4 + s * 47;
    c.save();
    c.translate(ring.x, ring.y);
    c.scale(1, 0.32);
    if (this.lotusFish && this.env.dark) {
      // 夜水只留一道断波，不与鱼尾和荷梗的浅纹重复勾边。
      c.beginPath();
      c.arc(0, 0, radius, 0.24, Math.PI - 0.15);
      c.strokeStyle = rippleInk(c, '#919999', [-radius, 0], [radius, 0]);
      c.globalAlpha *= ring.alpha * (1 - t) * 0.7;
      c.lineWidth = 1.5;
      c.stroke();
      c.restore();
      return;
    }
    for (let j = 0; j < 2; j++) {
      c.beginPath();
      const rr = radius * (1 + j * 0.36);
      c.ellipse(0, 0, rr, rr, -0.08, 0.2 + Math.sin(ring.x * 0.02) * 0.3, Math.PI * 1.38);
      c.strokeStyle = `rgba(26,40,36,${ring.alpha * (1 - t) * (0.62 - j * 0.24)})`;
      c.lineWidth = 0.75 + j * 0.22;
      c.stroke();
    }
    c.restore();
  }

  draw(c: CanvasRenderingContext2D, dt: number, now: number, rain: boolean) {
    c.save();
    if (rain) {
      if (now > this.nextFall) this.rainFall(now);
      for (let i = this.falling.length - 1; i >= 0; i--) {
        let d = this.falling[i],
          life = (now - d.start) / 1000,
          pr = life / d.life;
        if (pr >= 1) {
          this.falling.splice(i, 1);
          continue;
        }
        c.beginPath();
        c.moveTo(d.x - pr * 4, d.y - pr * 14);
        c.lineTo(d.x + 1 - pr * 4, d.y + 6 + pr * 12);
        c.strokeStyle = `rgba(29,35,34,${d.alpha * (1 - pr) * 0.72})`;
        c.lineWidth = 0.55;
        c.stroke();
      }
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      let q = this.rings[i];
      q.age += dt;
      if (q.age >= q.life) {
        this.rings.splice(i, 1);
        continue;
      }
      this.ripple(c, q);
    }
    c.restore();
  }
}
