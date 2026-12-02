// Neon Breakout — the game itself. One job: own the loop and the rules —
// states (title / serve / play / wave-clear / game-over), ball physics,
// brick hits, power-ups, scoring, lives, and the demo autopilot. Entities
// (paddle, ball, bricks, particles) do their own drawing; this file decides
// what happens.

import { SoundBank } from './audio.js';
import { Ball } from './ball.js';
import { BrickField, circleBrickSide } from './bricks.js';
import {
  BALL_BASE_SPEED,
  BALL_MAX_SPEED,
  BALL_R,
  BALL_SLOW_FACTOR,
  BALL_SPEED_PER_WAVE,
  BOLT_SPEED,
  COLORS,
  HUD_H,
  LASER_SECONDS,
  MAX_LIVES,
  PADDLE_SPEED,
  PADDLE_Y,
  POINTS,
  SLOW_SECONDS,
  START_LIVES,
  VIEW_H,
  VIEW_W,
  WAVE_CLEAR_BONUS,
  WIDE_SECONDS,
} from './config.js';
import { Hud } from './hud.js';
import { InputHandler } from './input.js';
import { Paddle } from './paddle.js';
import { FloatTexts, ParticleSystem, Shaker } from './particles.js';
import { PowerUp, powerupColor, powerupName, rollDrop } from './powerups.js';
import { makeRng, range } from './random.js';
import { waveBallSpeed, waveSpecs, waveTitle } from './waves.js';

export const PHASE = {
  TITLE: 'title',
  SERVE: 'serve',
  PLAY: 'play',
  WAVE_CLEAR: 'waveclear',
  GAME_OVER: 'gameover',
};

const WALL = 6;

export class NeonGame {
  constructor(app, opts = {}) {
    this.app = app;
    this.demo = Boolean(opts.demo);
    this.rng = opts.seed != null ? makeRng(opts.seed) : Math.random;
    this.now = 0;
    this.time = 0; // wall-clock-ish time for moving bricks (never pauses)
    this.phase = PHASE.TITLE;
    this.paused = false;
    this.score = 0;
    this.best = 0;
    this.lives = START_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.slowUntil = 0;
    this.clearTimer = 0;
    this.serveTimer = 0;
    this.gameOverTimer = 0;

    this.sound = new SoundBank();
    this.paddle = new Paddle();
    this.paddle.reset(VIEW_W / 2, PADDLE_Y);
    this.balls = [];
    this.field = new BrickField();
    this.powerups = [];
    this.bolts = [];
    this.particles = new ParticleSystem();
    this.floats = new FloatTexts();
    this.shaker = new Shaker();

    // Layers: background grid (static), world (shaken), HUD on top.
    this.stage = app.stage;
    this.bgG = new PIXI.Graphics();
    this.stage.addChild(this.bgG);
    this.drawBackground();

    this.world = new PIXI.Container();
    this.stage.addChild(this.world);
    this.brickG = new PIXI.Graphics();
    this.entityG = new PIXI.Graphics();
    this.fxG = new PIXI.Graphics();
    this.world.addChild(this.brickG, this.entityG, this.fxG);

    // Text pools: power-up letters ride their capsules; floats are reused.
    this.powerupLabels = [];
    for (let i = 0; i < 8; i += 1) {
      const t = new PIXI.Text('', { fontFamily: 'Verdana, Arial, sans-serif', fontSize: 13, fontWeight: 'bold', fill: 0xffffff });
      t.anchor.set(0.5);
      t.visible = false;
      this.world.addChild(t);
      this.powerupLabels.push(t);
    }
    this.floatPool = [];
    for (let i = 0; i < 14; i += 1) {
      const t = new PIXI.Text('', { fontFamily: 'Verdana, Arial, sans-serif', fontSize: 15, fontWeight: 'bold', fill: 0xffffff });
      t.anchor.set(0.5);
      t.visible = false;
      this.world.addChild(t);
      this.floatPool.push(t);
    }

    this.hud = new Hud(this.stage);
    this.hud.setScore(0);
    this.hud.setLives(START_LIVES);
    this.hud.setWave(1);

    this.input = new InputHandler(app.view, (cx, cy) => this.toLogical(cx, cy));
    this.input.onFirstGesture = () => this.sound.unlock();
    // Filled in by main.js: maps client pixels to logical game coordinates.
    this.toLogical = (cx, cy) => ({ x: cx, y: cy });

    this.showTitle();
    if (this.demo) this.startGame();
  }

  // ---- setup -------------------------------------------------------------

  drawBackground() {
    const g = this.bgG;
    g.clear();
    g.beginFill(COLORS.bg, 1);
    g.drawRect(0, 0, VIEW_W, VIEW_H);
    g.endFill();
    // Faint grid.
    g.lineStyle(1, COLORS.bgGrid, 0.55);
    for (let x = 0; x <= VIEW_W; x += 48) {
      g.moveTo(x, HUD_H);
      g.lineTo(x, VIEW_H);
    }
    for (let y = HUD_H; y <= VIEW_H; y += 48) {
      g.moveTo(0, y);
      g.lineTo(VIEW_W, y);
    }
    g.lineStyle(0);
    // A few static stars above the grid.
    const starRng = makeRng(20261202);
    for (let i = 0; i < 46; i += 1) {
      const x = starRng() * VIEW_W;
      const y = HUD_H + starRng() * (VIEW_H - HUD_H);
      g.beginFill(0xffffff, 0.12 + starRng() * 0.25);
      g.drawCircle(x, y, 1 + starRng() * 1.4);
      g.endFill();
    }
  }

  showTitle() {
    this.phase = PHASE.TITLE;
    this.hud.showOverlay({
      title: 'NEON BREAKOUT',
      titleColor: COLORS.cyan,
      sub: 'Break every brick. Chase the combo. Survive the wave.',
      score: '',
      hint: 'CLICK OR PRESS SPACE TO START  ·  MOUSE OR ← → TO MOVE  ·  SPACE FIRES LASER',
    });
  }

  startGame() {
    this.score = 0;
    this.lives = START_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.slowUntil = 0;
    this.powerups = [];
    this.bolts = [];
    this.particles.parts = [];
    this.floats.items = [];
    this.hud.hideOverlay();
    this.hud.setScore(0);
    this.hud.setLives(this.lives);
    this.startWave(1);
  }

  startWave(n) {
    this.wave = n;
    this.field.build(waveSpecs(n, this.rng));
    this.paddle.reset(VIEW_W / 2, PADDLE_Y);
    this.balls = [new Ball(VIEW_W / 2, PADDLE_Y - BALL_R - 8)];
    this.balls[0].stickTo(this.paddle.x, PADDLE_Y);
    this.combo = 0;
    this.hud.setWave(n);
    this.hud.setCombo(0);
    this.hud.flash(`WAVE ${n} — ${waveTitle(n)}`, COLORS.cyan, this.now, 2);
    this.phase = PHASE.SERVE;
    this.serveTimer = 0;
  }

  currentBallSpeed() {
    const base = waveBallSpeed(this.wave, BALL_BASE_SPEED, BALL_SPEED_PER_WAVE, BALL_MAX_SPEED);
    return this.now < this.slowUntil ? base * BALL_SLOW_FACTOR : base;
  }

  serveBall() {
    const ball = this.balls.find((b) => b.stuck);
    if (!ball) return;
    ball.serve(range(this.rng, -28, 28), this.currentBallSpeed());
    this.phase = PHASE.PLAY;
    this.sound.serve();
  }

  // ---- scoring -----------------------------------------------------------

  award(base, x, y) {
    const mult = 1 + Math.min(this.combo, 10) * 0.1;
    const pts = Math.round(base * mult);
    this.score += pts;
    this.hud.setScore(this.score);
    this.floats.add(x, y, `+${pts}`, COLORS.yellow);
    return pts;
  }

  // ---- main loop ---------------------------------------------------------

  update(rawDt) {
    const dt = Math.min(rawDt, 1 / 30);
    this.time += dt;
    if (!this.paused) this.now += dt;
    this.hud.update(this.now);
    this.handleActions();
    if (this.paused) {
      this.draw();
      return;
    }

    this.updatePaddle(dt);
    if (this.phase === PHASE.SERVE) {
      this.serveTimer += dt;
      for (const b of this.balls) if (b.stuck) b.stickTo(this.paddle.x, PADDLE_Y);
      if (this.demo && this.serveTimer > 0.55) this.serveBall();
    }
    if (this.phase === PHASE.PLAY) this.updatePlay(dt);
    if (this.phase === PHASE.WAVE_CLEAR) {
      this.clearTimer -= dt;
      if (this.clearTimer <= 0) {
        this.hud.hideOverlay();
        this.startWave(this.wave + 1);
      }
    }
    if (this.phase === PHASE.GAME_OVER) {
      this.gameOverTimer += dt;
      if (this.demo && this.gameOverTimer > 1.6) this.startGame();
    }

    this.field.update(this.time);
    this.particles.update(dt);
    this.floats.update(dt);
    this.shaker.update(dt);
    this.draw();
  }

  handleActions() {
    for (const action of this.input.drain()) {
      if (action === 'mute') {
        const muted = this.sound.toggleMute();
        this.hud.flash(muted ? 'SOUND OFF' : 'SOUND ON', COLORS.dimText, this.now, 1);
      } else if (action === 'pause') {
        if (this.phase === PHASE.PLAY || this.phase === PHASE.SERVE) {
          this.paused = !this.paused;
          if (this.paused) {
            this.hud.showOverlay({ title: 'PAUSED', titleColor: COLORS.dimText, sub: '', hint: 'PRESS P TO RESUME' });
          } else this.hud.hideOverlay();
        }
      } else if (action === 'restart') {
        if (this.phase === PHASE.GAME_OVER || this.phase === PHASE.TITLE) this.startGame();
      } else if (action === 'tap') {
        this.sound.unlock();
        if (this.phase === PHASE.TITLE) this.startGame();
        else if (this.phase === PHASE.SERVE) this.serveBall();
        else if (this.phase === PHASE.PLAY) this.fireLaser();
        else if (this.phase === PHASE.GAME_OVER) this.startGame();
      }
    }
  }

  updatePaddle(dt) {
    const p = this.paddle;
    p.update(this.now, dt);
    if (this.demo && (this.phase === PHASE.PLAY || this.phase === PHASE.SERVE)) {
      // Autopilot: chase the lowest live ball, with a little human wobble.
      let target = null;
      for (const b of this.balls) {
        if (!b.stuck && (target === null || b.y > target.y)) target = b;
      }
      if (target) {
        const wobble = Math.sin(this.time * 2.3) * 6;
        p.moveToward(target.x + wobble, dt, PADDLE_SPEED * 1.25);
      }
      if (this.phase === PHASE.PLAY && p.laser && p.laserCooldown <= 0) this.fireLaser();
      return;
    }
    if (this.input.pointerX !== null) {
      p.moveToward(this.input.pointerX, dt, PADDLE_SPEED * 1.6);
    }
    if (this.input.left) p.moveBy(-PADDLE_SPEED * dt);
    if (this.input.right) p.moveBy(PADDLE_SPEED * dt);
  }

  fireLaser() {
    const p = this.paddle;
    if (!p.laser || p.laserCooldown > 0 || this.phase !== PHASE.PLAY) return;
    p.laserCooldown = 0.28;
    for (const o of p.boltOrigins()) this.bolts.push({ x: o.x, y: o.y, dead: false });
    this.sound.laserShot();
  }

  updatePlay(dt) {
    const speed = this.currentBallSpeed();
    // Balls.
    for (const ball of this.balls) {
      const prevX = ball.x;
      const prevY = ball.y;
      ball.setSpeed(speed);
      ball.update(dt);
      this.bounceWalls(ball);
      this.bouncePaddle(ball);
      this.hitBricks(ball, prevX, prevY);
      if (ball.y - ball.r > VIEW_H) ball.dead = true; // dropped: a life is lost
    }
    this.balls = this.balls.filter((b) => !b.dead);
    if (this.balls.length === 0) this.loseLife();

    // Laser bolts.
    for (const bolt of this.bolts) {
      bolt.y -= BOLT_SPEED * dt;
      if (bolt.y < HUD_H) {
        bolt.dead = true;
        continue;
      }
      for (const brick of this.field.bricks) {
        if (!brick.alive) continue;
        if (bolt.x >= brick.x - 2 && bolt.x <= brick.x + brick.w + 2 && bolt.y >= brick.y && bolt.y <= brick.y + brick.h) {
          bolt.dead = true;
          this.hitBrick(brick, bolt.x, bolt.y, true);
          break;
        }
      }
    }
    this.bolts = this.bolts.filter((b) => !b.dead);

    // Falling power-ups.
    for (const pu of this.powerups) {
      pu.update(dt);
      if (pu.dead) continue;
      const p = this.paddle;
      if (
        pu.y + pu.h / 2 >= p.y - 7 && pu.y - pu.h / 2 <= p.y + 7 &&
        pu.x >= p.left - 8 && pu.x <= p.right + 8
      ) {
        pu.dead = true;
        this.applyPowerup(pu.kind, pu.x, pu.y);
      }
    }
    this.powerups = this.powerups.filter((pu) => !pu.dead);

    // Wave cleared when no breakable brick is left.
    if (this.phase === PHASE.PLAY && this.field.breakableLeft() === 0) this.waveCleared();
  }

  bounceWalls(ball) {
    if (ball.x - ball.r < WALL) {
      ball.x = WALL + ball.r;
      ball.vx = Math.abs(ball.vx);
      this.sound.wallHit();
    } else if (ball.x + ball.r > VIEW_W - WALL) {
      ball.x = VIEW_W - WALL - ball.r;
      ball.vx = -Math.abs(ball.vx);
      this.sound.wallHit();
    }
    if (ball.y - ball.r < HUD_H) {
      ball.y = HUD_H + ball.r;
      ball.vy = Math.abs(ball.vy);
      this.sound.wallHit();
    }
  }

  bouncePaddle(ball) {
    if (ball.vy <= 0) return;
    const p = this.paddle;
    if (
      ball.y + ball.r >= p.y - 7 && ball.y - ball.r <= p.y + 7 &&
      ball.x >= p.left - ball.r && ball.x <= p.right + ball.r
    ) {
      const offset = Math.max(-1, Math.min(1, (ball.x - p.x) / p.half));
      const angle = offset * ((60 * Math.PI) / 180);
      const s = ball.speed;
      ball.vx = Math.sin(angle) * s;
      ball.vy = -Math.cos(angle) * s;
      ball.y = p.y - 7 - ball.r - 0.5;
      this.combo = 0;
      this.hud.setCombo(0);
      this.sound.paddleHit();
      this.particles.burst(ball.x, ball.y + ball.r, COLORS.cyan, 5, 120);
    }
  }

  hitBricks(ball, prevX, prevY) {
    for (const brick of this.field.bricks) {
      if (!brick.alive) continue;
      const side = circleBrickSide(ball, prevX, prevY, brick);
      if (!side) continue;
      if (side === 'x') {
        ball.vx = -ball.vx;
        ball.x = prevX;
      } else {
        ball.vy = -ball.vy;
        ball.y = prevY;
      }
      this.hitBrick(brick, brick.x + brick.w / 2, brick.y + brick.h / 2, false);
      break; // one brick per ball per frame keeps bounces readable
    }
  }

  hitBrick(brick, fx, fy, byBolt) {
    const result = brick.damage();
    if (result === 'solid') {
      this.sound.steelHit();
      this.particles.burst(fx, fy, COLORS.steel, 4, 90);
      return;
    }
    this.combo += 1;
    this.hud.setCombo(this.combo);
    this.sound.brickHit(this.combo);
    this.particles.burst(fx, fy, brick.color, result === 'broken' ? 16 : 7, result === 'broken' ? 300 : 160);
    if (result === 'damaged') {
      this.award(POINTS.armouredHit, fx, fy);
      return;
    }
    // Broken.
    const base = brick.type === 'armoured' ? POINTS.armouredBreak : brick.type === 'moving' ? POINTS.moving : POINTS.normal;
    this.award(base, fx, fy);
    const kind = rollDrop(brick.type, this.rng);
    if (kind) this.powerups.push(new PowerUp(fx, fy, kind));
    void byBolt;
  }

  applyPowerup(kind, x, y) {
    this.sound.powerup();
    this.hud.flash(powerupName(kind), powerupColor(kind), this.now, 1.6);
    this.particles.ring(x, y, powerupColor(kind));
    if (kind === 'M') {
      const speed = this.currentBallSpeed();
      const anchors = this.balls.filter((b) => !b.stuck).slice(0, 1);
      const src = anchors[0] || this.balls[0];
      for (const angle of [-30, 30]) {
        if (this.balls.length >= 5) break;
        const nb = new Ball(src.x, src.y);
        nb.serve(angle, speed);
        this.balls.push(nb);
      }
      if (this.phase === PHASE.SERVE) this.phase = PHASE.PLAY;
    } else if (kind === 'W') {
      this.paddle.widen(this.now, WIDE_SECONDS);
    } else if (kind === 'L') {
      this.paddle.armLaser(this.now, LASER_SECONDS);
    } else if (kind === 'S') {
      this.slowUntil = this.now + SLOW_SECONDS;
    } else if (kind === 'E') {
      this.lives = Math.min(MAX_LIVES, this.lives + 1);
      this.hud.setLives(this.lives);
    }
  }

  loseLife() {
    this.lives -= 1;
    this.hud.setLives(Math.max(0, this.lives));
    this.combo = 0;
    this.hud.setCombo(0);
    this.shaker.shake(9, 0.4);
    this.sound.loseLife();
    this.powerups = [];
    this.bolts = [];
    if (this.lives <= 0) {
      this.gameOver();
      return;
    }
    this.paddle.reset(VIEW_W / 2, PADDLE_Y);
    this.balls = [new Ball(VIEW_W / 2, PADDLE_Y - BALL_R - 8)];
    this.balls[0].stickTo(this.paddle.x, PADDLE_Y);
    this.phase = PHASE.SERVE;
    this.serveTimer = 0;
  }

  waveCleared() {
    this.score += WAVE_CLEAR_BONUS;
    this.hud.setScore(this.score);
    this.phase = PHASE.WAVE_CLEAR;
    this.clearTimer = 1.7;
    this.sound.waveClear();
    this.particles.ring(VIEW_W / 2, VIEW_H / 2, COLORS.green);
    this.hud.showOverlay({
      title: `WAVE ${this.wave} CLEAR!`,
      titleColor: COLORS.green,
      sub: `BONUS +${WAVE_CLEAR_BONUS}`,
      score: '',
      hint: '',
      dim: 0.22,
    });
  }

  gameOver() {
    this.phase = PHASE.GAME_OVER;
    this.gameOverTimer = 0;
    this.best = Math.max(this.best, this.score);
    this.sound.gameOver();
    this.hud.showOverlay({
      title: 'GAME OVER',
      titleColor: COLORS.red,
      sub: `YOU REACHED WAVE ${this.wave}`,
      score: `FINAL SCORE ${this.score}`,
      hint: this.demo ? '' : 'CLICK OR PRESS R TO PLAY AGAIN',
    });
  }

  // ---- debug / test hooks (used by headless playtests and shot staging) --

  debugState() {
    return {
      phase: this.phase,
      score: this.score,
      lives: this.lives,
      wave: this.wave,
      combo: this.combo,
      balls: this.balls.length,
      breakableLeft: this.field.breakableLeft(),
      powerups: this.powerups.length,
      paused: this.paused,
    };
  }

  // Leave exactly one breakable brick so a playtest can clear the wave fast.
  debugLeaveOneBrick() {
    let kept = false;
    for (const b of this.field.bricks) {
      if (!b.alive || !b.breakable) continue;
      if (!kept) {
        kept = true;
        continue;
      }
      b.alive = false;
    }
  }

  // Drop the ball straight down, far from the paddle, so the next frames
  // lose a life without waiting for a real miss.
  debugDropBall() {
    const ball = this.balls.find((b) => !b.stuck) || this.balls[0];
    if (!ball) return;
    ball.stuck = false;
    ball.x = 40;
    ball.y = PADDLE_Y - 120;
    ball.vx = 0;
    ball.vy = this.currentBallSpeed();
    this.paddle.x = VIEW_W - 60;
    if (this.phase === PHASE.SERVE) this.phase = PHASE.PLAY;
  }

  // ---- render ------------------------------------------------------------

  draw() {
    // Bricks.
    this.brickG.clear();
    this.field.draw(this.brickG);
    // Entities.
    const g = this.entityG;
    g.clear();
    this.paddle.draw(g);
    for (const ball of this.balls) ball.draw(g);
    for (const bolt of this.bolts) {
      g.beginFill(COLORS.yellow, 0.35);
      g.drawRoundedRect(bolt.x - 4, bolt.y - 14, 8, 26, 4);
      g.endFill();
      g.beginFill(COLORS.white, 1);
      g.drawRoundedRect(bolt.x - 2, bolt.y - 12, 4, 20, 2);
      g.endFill();
    }
    this.powerups.forEach((pu, i) => {
      pu.draw(g);
      if (i < this.powerupLabels.length) pu.drawLabel(this.powerupLabels[i]);
    });
    for (let i = this.powerups.length; i < this.powerupLabels.length; i += 1) {
      this.powerupLabels[i].visible = false;
    }
    // FX.
    this.fxG.clear();
    this.particles.draw(this.fxG);
    this.floats.sync(this.floatPool);
    // Shake the world, not the HUD.
    const off = this.shaker.offset();
    this.world.x = off.x;
    this.world.y = off.y;
  }
}
