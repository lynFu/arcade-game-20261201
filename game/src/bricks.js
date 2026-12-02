// Neon Breakout — bricks and the brick field. One job: hold every brick's
// type, hit points and motion, damage them, and draw them as neon tiles.

import { BRICK_TYPE, COLORS, ROW_COLORS } from './config.js';

export class Brick {
  constructor(spec) {
    this.col = spec.col;
    this.row = spec.row;
    this.x = spec.x;
    this.y = spec.y;
    this.w = spec.w;
    this.h = spec.h;
    this.baseX = spec.x;
    this.type = spec.type;
    this.maxHits = spec.type === BRICK_TYPE.ARMOURED ? 2 : 1;
    this.hits = this.maxHits;
    this.alive = true;
    this.color = spec.color;
    this.moveRange = spec.moveRange || 0; // px of horizontal sway (moving bricks)
    this.moveSpeed = spec.moveSpeed || 0;
    this.phase = spec.phase || 0;
  }

  get breakable() {
    return this.type !== BRICK_TYPE.STEEL;
  }

  // Apply one hit. Returns 'broken', 'damaged' or 'solid'.
  damage() {
    if (this.type === BRICK_TYPE.STEEL) return 'solid';
    this.hits -= 1;
    if (this.hits <= 0) {
      this.alive = false;
      return 'broken';
    }
    return 'damaged';
  }

  update(time) {
    if (this.moveRange > 0) {
      this.x = this.baseX + Math.sin(time * this.moveSpeed + this.phase) * this.moveRange;
    }
  }

  draw(g) {
    if (!this.alive) return;
    const { x, y, w, h } = this;
    if (this.type === BRICK_TYPE.STEEL) {
      // Dark riveted plate: unbreakable, clearly different from the rest.
      g.beginFill(COLORS.steelDark, 1);
      g.drawRoundedRect(x, y, w, h, 4);
      g.endFill();
      g.lineStyle(1.5, COLORS.steel, 0.9);
      g.drawRoundedRect(x + 1, y + 1, w - 2, h - 2, 4);
      g.lineStyle(0);
      g.beginFill(COLORS.steel, 0.9);
      g.drawCircle(x + 8, y + h / 2, 2.2);
      g.drawCircle(x + w - 8, y + h / 2, 2.2);
      g.endFill();
      return;
    }
    const glowColor = this.type === BRICK_TYPE.MOVING ? COLORS.white : this.color;
    const alpha = this.type === BRICK_TYPE.ARMOURED && this.hits === 1 ? 0.55 : 1;
    // Glow underlay.
    g.beginFill(this.color, 0.25 * alpha);
    g.drawRoundedRect(x - 2, y - 2, w + 4, h + 4, 6);
    g.endFill();
    // Body.
    g.beginFill(this.color, 0.92 * alpha);
    g.drawRoundedRect(x, y, w, h, 4);
    g.endFill();
    // Bright top edge.
    g.beginFill(COLORS.white, 0.35 * alpha);
    g.drawRoundedRect(x + 3, y + 2, w - 6, 4, 2);
    g.endFill();
    if (this.type === BRICK_TYPE.ARMOURED) {
      // A cracked plate reads as "needs one more hit".
      g.lineStyle(2, 0x10202a, 0.85);
      g.moveTo(x + w * 0.3, y + 3);
      g.lineTo(x + w * 0.45, y + h * 0.55);
      g.lineTo(x + w * 0.35, y + h - 3);
      g.moveTo(x + w * 0.65, y + 3);
      g.lineTo(x + w * 0.55, y + h - 3);
      g.lineStyle(0);
    }
    if (this.type === BRICK_TYPE.MOVING) {
      // Chevron marks the slider.
      g.beginFill(0x10202a, 0.7);
      g.moveTo(x + w / 2 - 8, y + 6);
      g.lineTo(x + w / 2 + 2, y + h / 2);
      g.lineTo(x + w / 2 - 8, y + h - 6);
      g.lineTo(x + w / 2 - 2, y + h - 6);
      g.lineTo(x + w / 2 + 8, y + h / 2);
      g.lineTo(x + w / 2 - 2, y + 6);
      g.closePath();
      g.endFill();
    }
    void glowColor;
  }
}

export class BrickField {
  constructor() {
    this.bricks = [];
  }

  build(specs) {
    this.bricks = specs.map((s) => new Brick(s));
  }

  update(time) {
    for (const b of this.bricks) b.update(time);
  }

  get alive() {
    return this.bricks.filter((b) => b.alive);
  }

  breakableLeft() {
    let n = 0;
    for (const b of this.bricks) if (b.alive && b.breakable) n += 1;
    return n;
  }

  draw(g) {
    for (const b of this.bricks) b.draw(g);
  }
}

// Circle-vs-AABB test returning which side the circle came from, so the ball
// bounces the right way. Uses the ball's previous position to pick the axis.
export function circleBrickSide(ball, prevX, prevY, brick) {
  const overlapX = Math.min(ball.x + ball.r, brick.x + brick.w) - Math.max(ball.x - ball.r, brick.x);
  const overlapY = Math.min(ball.y + ball.r, brick.y + brick.h) - Math.max(ball.y - ball.r, brick.y);
  if (overlapX <= 0 || overlapY <= 0) return null;
  const wasAbove = prevY + ball.r <= brick.y + 1;
  const wasBelow = prevY - ball.r >= brick.y + brick.h - 1;
  if (wasAbove || wasBelow) return 'y';
  const wasLeft = prevX + ball.r <= brick.x + 1;
  const wasRight = prevX - ball.r >= brick.x + brick.w - 1;
  if (wasLeft || wasRight) return 'x';
  return overlapX < overlapY ? 'x' : 'y';
}
