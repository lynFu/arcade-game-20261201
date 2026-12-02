// Neon Breakout — staged screenshot scenes (?shot=cover|powerup|gameover|early).
// Each scene builds a genuine game state with the game's own constructors and
// lets the real renderer paint it, so the frame is what a real game looks like
// at that moment. Nothing here edits pixels after the fact.

import { PHASE } from './game.js';
import { COLORS } from './config.js';
import { Ball } from './ball.js';
import { PowerUp } from './powerups.js';
import { makeRng } from './random.js';

// Break a realistic scattering of bricks: the top rows mostly intact, the
// middle chewed through where the ball has been working.
function chewBricks(game, rng, fraction) {
  const alive = game.field.bricks.filter((b) => b.alive && b.breakable);
  for (const b of alive) {
    const depth = b.row / 7; // deeper rows break first
    if (rng() < fraction * (0.4 + depth)) {
      b.alive = false;
      game.particles.burst(b.x + b.w / 2, b.y + b.h / 2, b.color, 6, 200);
    }
  }
}

function midGameBall(game, x, y, angleDeg) {
  const ball = new Ball(x, y);
  ball.serve(angleDeg, game.currentBallSpeed());
  // A visible trail needs history: fake a short flight path behind it.
  const a = (angleDeg * Math.PI) / 180;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  for (let i = 1; i <= 10; i += 1) {
    ball.trail.push({ x: x - dx * i * 9, y: y - dy * i * 9 });
  }
  return ball;
}

// Cover: wave 2, ball mid-flight, bricks breaking, particles in the air,
// a falling power-up capsule, combo running, HUD complete.
function stageCover(game) {
  const rng = makeRng(7);
  game.startGame();
  game.startWave(2);
  game.score = 2480;
  game.combo = 6;
  game.hud.setScore(2480);
  game.hud.setCombo(6);
  chewBricks(game, rng, 0.5);
  game.balls = [midGameBall(game, 430, 380, -20)];
  game.phase = PHASE.PLAY;
  game.paddle.x = 430;
  game.paddle.widen(game.now, 10);
  game.powerups.push(new PowerUp(620, 300, 'M'));
  game.powerups.push(new PowerUp(300, 210, 'W'));
  game.particles.burst(560, 150, COLORS.magenta, 18, 320);
  game.particles.burst(300, 180, COLORS.yellow, 12, 260);
  game.floats.add(560, 140, '+150', COLORS.yellow);
  game.floats.add(300, 170, '+100', COLORS.yellow);
}

// Power-up moment: wave 3, multi-ball in flight, laser armed, a capsule
// dropping toward the paddle.
function stagePowerup(game) {
  const rng = makeRng(21);
  game.startGame();
  game.startWave(3);
  game.score = 5120;
  game.combo = 9;
  game.hud.setScore(5120);
  game.hud.setCombo(9);
  chewBricks(game, rng, 0.55);
  game.balls = [
    midGameBall(game, 380, 340, -18),
    midGameBall(game, 520, 420, 22),
    midGameBall(game, 640, 300, -25),
  ];
  game.phase = PHASE.PLAY;
  game.paddle.x = 500;
  game.paddle.armLaser(game.now, 9);
  game.powerups.push(new PowerUp(500, 430, 'L'));
  game.particles.burst(420, 200, COLORS.cyan, 14, 280);
  game.floats.add(420, 190, '+150', COLORS.yellow);
}

// Game over: the real game-over screen with a final score and the wave
// reached, over a played board.
function stageGameOver(game) {
  const rng = makeRng(33);
  game.startGame();
  game.startWave(4);
  game.score = 4120;
  game.hud.setScore(4120);
  chewBricks(game, rng, 0.6);
  game.lives = 0;
  game.hud.setLives(0);
  game.gameOver();
}

// Early wave: wave 1, ball just served, a few bricks already broken — the
// opening minute of a run.
function stageEarly(game) {
  const rng = makeRng(5);
  game.startGame();
  game.score = 350;
  game.combo = 3;
  game.hud.setScore(350);
  game.hud.setCombo(3);
  chewBricks(game, rng, 0.18);
  game.balls = [midGameBall(game, 480, 470, -8)];
  game.phase = PHASE.PLAY;
  game.paddle.x = 480;
  game.particles.burst(430, 200, COLORS.green, 10, 240);
  game.floats.add(430, 190, '+50', COLORS.yellow);
}

export function stageShot(game, name) {
  if (name === 'cover') stageCover(game);
  else if (name === 'powerup') stagePowerup(game);
  else if (name === 'gameover') stageGameOver(game);
  else if (name === 'early') stageEarly(game);
  else throw new Error(`unknown shot: ${name}`);
}
