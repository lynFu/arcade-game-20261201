// Neon Breakout — the paddle. One job: position, width (normal / wide) and
// laser state, plus drawing itself as a neon bar with a hot core.

import { COLORS, PADDLE_H, PADDLE_W, PADDLE_WIDE_W, VIEW_W } from './config.js';

export class Paddle {
  constructor() {
    this.x = VIEW_W / 2; // centre
    this.y = 0; // set by the game (PADDLE_Y)
    this.width = PADDLE_W;
    this.wideUntil = 0; // game time when the wide effect ends (0 = off)
    this.laserUntil = 0; // game time when the laser effect ends (0 = off)
    this.laserCooldown = 0;
  }

  get half() {
    return this.width / 2;
  }

  get left() {
    return this.x - this.half;
  }

  get right() {
    return this.x + this.half;
  }

  get wide() {
    return this.width > PADDLE_W;
  }

  get laser() {
    return this.laserUntil > 0;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.width = PADDLE_W;
    this.wideUntil = 0;
    this.laserUntil = 0;
    this.laserCooldown = 0;
  }

  widen(now, seconds) {
    this.width = PADDLE_WIDE_W;
    this.wideUntil = now + seconds;
  }

  armLaser(now, seconds) {
    this.laserUntil = now + seconds;
  }

  // Move toward targetX at most speed*dt, clamped to the playfield.
  moveToward(targetX, dt, speed) {
    const dx = targetX - this.x;
    const step = Math.max(-speed * dt, Math.min(speed * dt, dx));
    this.x += step;
    this.clamp();
  }

  moveBy(dx) {
    this.x += dx;
    this.clamp();
  }

  clamp() {
    this.x = Math.max(this.half + 4, Math.min(VIEW_W - this.half - 4, this.x));
  }

  // Expire timed effects; returns true while the laser may fire.
  update(now, dt) {
    if (this.wideUntil > 0 && now >= this.wideUntil) {
      this.width = PADDLE_W;
      this.wideUntil = 0;
      this.clamp();
    }
    if (this.laserUntil > 0 && now >= this.laserUntil) this.laserUntil = 0;
    if (this.laserCooldown > 0) this.laserCooldown -= dt;
  }

  // Two bolt origins (the paddle's glowing tips) when the laser is armed.
  boltOrigins() {
    return [
      { x: this.x - this.half + 8, y: this.y - PADDLE_H / 2 },
      { x: this.x + this.half - 8, y: this.y - PADDLE_H / 2 },
    ];
  }

  draw(g) {
    const w = this.width;
    const h = PADDLE_H;
    const x = this.x - w / 2;
    const y = this.y - h / 2;
    const core = this.laser ? COLORS.yellow : COLORS.cyan;
    // Outer glow.
    g.beginFill(core, 0.22);
    g.drawRoundedRect(x - 5, y - 5, w + 10, h + 10, 9);
    g.endFill();
    // Body.
    g.beginFill(0x0e2a33, 1);
    g.drawRoundedRect(x, y, w, h, 7);
    g.endFill();
    // Hot core stripe.
    g.beginFill(core, 1);
    g.drawRoundedRect(x + 4, y + h / 2 - 2.5, w - 8, 5, 2.5);
    g.endFill();
    // Bright tips (laser emitters when armed).
    g.beginFill(this.laser ? COLORS.yellow : COLORS.white, 1);
    g.drawCircle(x + 6, y + h / 2, 3.2);
    g.drawCircle(x + w - 6, y + h / 2, 3.2);
    g.endFill();
  }
}
