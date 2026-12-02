// Neon Breakout — transient effects: particle bursts, floating score numbers,
// and the screen shake that sells a lost life. One job: short-lived visual
// feedback, drawn on a single Graphics layer the game clears each frame.

import { COLORS } from './config.js';

export class ParticleSystem {
  constructor() {
    this.parts = [];
  }

  burst(x, y, color, count = 14, speed = 260) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.85);
      this.parts.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        size: 2 + Math.random() * 3.5,
        color,
      });
    }
  }

  // A soft ring that expands and fades — used for wave clears and extra lives.
  ring(x, y, color) {
    this.parts.push({ x, y, vx: 0, vy: 0, life: 0.6, maxLife: 0.6, size: 6, color, ring: true });
  }

  update(dt) {
    for (const p of this.parts) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt; // gentle gravity on sparks
      p.vx *= 1 - 1.6 * dt;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
  }

  draw(g) {
    for (const p of this.parts) {
      const f = Math.max(0, p.life / p.maxLife);
      if (p.ring) {
        g.lineStyle(3, p.color, f);
        g.drawCircle(p.x, p.y, (1 - f) * 90 + 8);
        g.lineStyle(0);
      } else {
        g.beginFill(p.color, f);
        g.drawCircle(p.x, p.y, p.size * f + 0.6);
        g.endFill();
      }
    }
  }

  get count() {
    return this.parts.length;
  }
}

export class FloatTexts {
  constructor() {
    this.items = [];
  }

  add(x, y, text, color = COLORS.white) {
    this.items.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  update(dt) {
    for (const it of this.items) {
      it.life -= dt;
      it.y -= 42 * dt;
    }
    this.items = this.items.filter((it) => it.life > 0);
  }

  // The game owns one PIXI.Text per live item; this keeps them in sync.
  sync(textPool) {
    this.items.forEach((it, i) => {
      const t = textPool[i];
      t.text = it.text;
      t.style.fill = it.color;
      t.alpha = Math.max(0, it.life / it.maxLife);
      t.x = it.x;
      t.y = it.y;
      t.visible = true;
    });
    for (let i = this.items.length; i < textPool.length; i += 1) textPool[i].visible = false;
  }
}

// Screen shake: a decaying offset the game adds to its world container.
export class Shaker {
  constructor() {
    this.time = 0;
    this.mag = 0;
  }

  shake(mag, seconds = 0.35) {
    this.mag = Math.max(this.mag, mag);
    this.time = Math.max(this.time, seconds);
  }

  update(dt) {
    if (this.time > 0) this.time -= dt;
    else this.mag = 0;
  }

  offset() {
    if (this.time <= 0 || this.mag === 0) return { x: 0, y: 0 };
    const f = this.time / 0.35;
    return {
      x: (Math.random() - 0.5) * 2 * this.mag * f,
      y: (Math.random() - 0.5) * 2 * this.mag * f,
    };
  }
}
