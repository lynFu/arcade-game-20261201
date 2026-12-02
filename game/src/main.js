// Neon Breakout — boot. One job: create the Pixi application, fit the fixed
// 960x640 stage into the window, start the game loop, and honour the query
// params the game supports: ?demo=1 (autopilot attract mode) and
// ?shot=cover|powerup|gameover|early&seed=N (staged screenshot scenes).
// Exposes window.__neon for headless playtests: { game, app, version }.

import { VIEW_H, VIEW_W } from './config.js';
import { NeonGame, PHASE } from './game.js';
import { stageShot } from './shots.js';

const VERSION = 'neon-breakout-1.0.0';

const params = new URLSearchParams(window.location.search);
const demo = params.get('demo') === '1';
const shot = params.get('shot');
const seedParam = params.get('seed');
const seed = seedParam === null ? null : Number(seedParam);

const app = new PIXI.Application({
  width: VIEW_W,
  height: VIEW_H,
  backgroundColor: 0x070716,
  antialias: true,
});
document.getElementById('game').appendChild(app.view);

const game = new NeonGame(app, { demo, seed });
window.__neon = { game, app, version: VERSION, phase: PHASE };

// Fit the stage into the window, centred, keeping the aspect ratio.
function fitStage() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  app.renderer.resize(window.innerWidth, window.innerHeight);
  app.stage.scale.set(scale);
  app.stage.position.set((window.innerWidth - VIEW_W * scale) / 2, (window.innerHeight - VIEW_H * scale) / 2);
  game.toLogical = (cx, cy) => ({
    x: (cx - app.stage.position.x) / scale,
    y: (cy - app.stage.position.y) / scale,
  });
}
window.addEventListener('resize', fitStage);
fitStage();

// Staged shots freeze the action right after staging so the frame is stable:
// the game loop still ticks (particles drift, bricks sway), but the staged
// state is built once, immediately.
if (shot) {
  stageShot(game, shot);
}

let last = performance.now();
app.ticker.add(() => {
  const now = performance.now();
  const dt = (now - last) / 1000;
  last = now;
  game.update(dt);
});
