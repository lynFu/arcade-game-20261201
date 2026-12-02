// Neon Breakout — falling power-up capsules. One job: decide what drops from
// a broken brick, fall straight down, and draw the capsule with its letter.

import { POWERUP_FALL_SPEED, POWERUP_KINDS, POWERUP_DROP_CHANCE, VIEW_H } from './config.js';
import { chance, pick } from './random.js';

// Armoured bricks pay better and drop more often; extra life is rare and only
// ever comes from an armoured brick.
export function rollDrop(brickType, rng) {
  const p = brickType === 'armoured' ? POWERUP_DROP_CHANCE + 0.08 : POWERUP_DROP_CHANCE;
  if (!chance(rng, p)) return null;
  if (brickType === 'armoured' && chance(rng, 0.12)) return 'E';
  return pick(rng, ['M', 'W', 'L', 'S']);
}

export class PowerUp {
  constructor(x, y, kind) {
    this.x = x;
    this.y = y;
    this.kind = kind;
    this.vy = POWERUP_FALL_SPEED;
    this.w = 46;
    this.h = 20;
    this.dead = false;
    this.bob = 0;
  }

  update(dt) {
    this.y += this.vy * dt;
    this.bob += dt * 6;
    if (this.y - this.h > VIEW_H) this.dead = true;
  }

  draw(g) {
    const def = POWERUP_KINDS[this.kind];
    const wobble = Math.sin(this.bob) * 2;
    const x = this.x - this.w / 2 + wobble;
    const y = this.y - this.h / 2;
    g.beginFill(def.color, 0.25);
    g.drawRoundedRect(x - 3, y - 3, this.w + 6, this.h + 6, 10);
    g.endFill();
    g.beginFill(0x0b0b20, 0.95);
    g.drawRoundedRect(x, y, this.w, this.h, 9);
    g.endFill();
    g.lineStyle(2, def.color, 1);
    g.drawRoundedRect(x + 1, y + 1, this.w - 2, this.h - 2, 8);
    g.lineStyle(0);
    // The letter is drawn by the HUD text layer; here we paint a bright pill
    // the renderer can also label. (Text is added in drawLabel.)
  }

  // Drawn with a PIXI.Text created once per capsule by the game (kept in
  // sync here so the letter rides the capsule).
  drawLabel(textObj) {
    const def = POWERUP_KINDS[this.kind];
    textObj.text = def.label;
    textObj.style.fill = def.color;
    textObj.x = this.x + Math.sin(this.bob) * 2;
    textObj.y = this.y;
    textObj.visible = true;
  }
}

export function powerupName(kind) {
  return POWERUP_KINDS[kind].name;
}

export function powerupColor(kind) {
  return POWERUP_KINDS[kind].color;
}
