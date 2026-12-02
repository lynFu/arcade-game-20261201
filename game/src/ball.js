// Neon Breakout — the ball. One job: position, velocity, trail, and drawing
// itself as a glowing comet. Physics and collisions live in game.js.

import { BALL_R, COLORS } from './config.js';

export class Ball {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.r = BALL_R;
    this.trail = []; // [{x, y}] newest first, capped
    this.stuck = true; // rides the paddle until served
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  // Launch at angleDeg degrees off straight up (negative = up-left,
  // positive = up-right), at the given speed.
  serve(angleDeg, speed) {
    const a = (angleDeg * Math.PI) / 180;
    this.vx = Math.sin(a) * speed;
    this.vy = -Math.cos(a) * speed;
    this.stuck = false;
  }

  setSpeed(speed) {
    const s = this.speed;
    if (s > 0) {
      this.vx = (this.vx / s) * speed;
      this.vy = (this.vy / s) * speed;
    }
  }

  stickTo(paddleX, paddleY) {
    this.x = paddleX;
    this.y = paddleY - this.r - 8;
    this.vx = 0;
    this.vy = 0;
    this.trail.length = 0;
  }

  update(dt) {
    if (this.stuck) return;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.trail.unshift({ x: this.x, y: this.y });
    if (this.trail.length > 14) this.trail.pop();
  }

  draw(g) {
    // Trail: fading cyan dots behind the ball.
    for (let i = this.trail.length - 1; i >= 0; i -= 1) {
      const p = this.trail[i];
      const f = 1 - i / this.trail.length;
      g.beginFill(COLORS.cyan, 0.28 * f);
      g.drawCircle(p.x, p.y, this.r * (0.4 + 0.5 * f));
      g.endFill();
    }
    // Glow halo + hot white core.
    g.beginFill(COLORS.cyan, 0.3);
    g.drawCircle(this.x, this.y, this.r + 5);
    g.endFill();
    g.beginFill(COLORS.white, 1);
    g.drawCircle(this.x, this.y, this.r);
    g.endFill();
    g.beginFill(COLORS.cyan, 1);
    g.drawCircle(this.x - 1.5, this.y - 1.5, this.r * 0.45);
    g.endFill();
  }
}
