// Neon Breakout — the HUD and the full-screen overlays (title, wave banner,
// game over). One job: everything the player reads. The HUD is drawn in the
// same neon art as the world so screenshots read at a glance: SCORE at the
// top, WAVE on the left, LIVES counted in the top-right corner, combo under
// the score, and a game-over screen that shows the final score big.

import { COLORS, HUD_H, VIEW_W } from './config.js';

const FONT = 'Verdana, Arial, sans-serif';

function makeText(text, size, fill, opts = {}) {
  const t = new PIXI.Text(text, {
    fontFamily: FONT,
    fontSize: size,
    fontWeight: 'bold',
    fill,
    align: opts.align || 'left',
    dropShadow: true,
    dropShadowColor: fill,
    dropShadowBlur: opts.glow === false ? 0 : 8,
    dropShadowDistance: 0,
  });
  t.anchor.set(opts.anchorX ?? 0, opts.anchorY ?? 0);
  return t;
}

export class Hud {
  constructor(stage) {
    this.layer = new PIXI.Container();
    stage.addChild(this.layer);

    // Divider under the HUD strip.
    const line = new PIXI.Graphics();
    line.beginFill(COLORS.hudLine, 1);
    line.drawRect(0, HUD_H - 2, VIEW_W, 2);
    line.endFill();
    this.layer.addChild(line);

    this.waveText = makeText('WAVE 1', 22, COLORS.cyan);
    this.waveText.x = 24;
    this.waveText.y = 22;
    this.layer.addChild(this.waveText);

    this.scoreLabel = makeText('SCORE', 13, COLORS.dimText, { glow: false });
    this.scoreLabel.anchor.set(0.5, 0);
    this.scoreLabel.x = VIEW_W / 2;
    this.scoreLabel.y = 8;
    this.layer.addChild(this.scoreLabel);

    this.scoreText = makeText('0', 30, COLORS.white);
    this.scoreText.anchor.set(0.5, 0);
    this.scoreText.x = VIEW_W / 2;
    this.scoreText.y = 26;
    this.layer.addChild(this.scoreText);

    this.comboText = makeText('', 15, COLORS.yellow);
    this.comboText.anchor.set(0.5, 0);
    this.comboText.x = VIEW_W / 2;
    this.comboText.y = 58;
    this.layer.addChild(this.comboText);

    this.livesLabel = makeText('LIVES', 13, COLORS.dimText, { glow: false });
    this.livesLabel.anchor.set(1, 0);
    this.livesLabel.x = VIEW_W - 24;
    this.livesLabel.y = 8;
    this.layer.addChild(this.livesLabel);

    // Lives are drawn as little paddles in the top-right corner.
    this.livesIcons = new PIXI.Graphics();
    this.layer.addChild(this.livesIcons);

    // A dark pill behind the flash line so it reads over the brick field.
    this.flashBg = new PIXI.Graphics();
    this.layer.addChild(this.flashBg);

    this.flashText = makeText('', 20, COLORS.yellow);
    this.flashText.anchor.set(0.5, 0.5);
    this.flashText.x = VIEW_W / 2;
    this.flashText.y = HUD_H + 34;
    this.layer.addChild(this.flashText);
    this.flashUntil = 0;

    // Full-screen overlay (title / banner / game over) lives in its own
    // container so the game can show and hide it as one unit.
    this.overlay = new PIXI.Container();
    this.overlay.visible = false;
    stage.addChild(this.overlay);
    this.overlayBg = new PIXI.Graphics();
    this.overlay.addChild(this.overlayBg);
    this.overlayTitle = makeText('', 54, COLORS.cyan);
    this.overlayTitle.anchor.set(0.5, 0.5);
    this.overlayTitle.x = VIEW_W / 2;
    this.overlayTitle.y = 210;
    this.overlay.addChild(this.overlayTitle);
    this.overlaySub = makeText('', 22, COLORS.text);
    this.overlaySub.anchor.set(0.5, 0.5);
    this.overlaySub.x = VIEW_W / 2;
    this.overlaySub.y = 300;
    this.overlay.addChild(this.overlaySub);
    this.overlayHint = makeText('', 17, COLORS.dimText, { glow: false });
    this.overlayHint.anchor.set(0.5, 0.5);
    this.overlayHint.x = VIEW_W / 2;
    this.overlayHint.y = 420;
    this.overlay.addChild(this.overlayHint);
    this.overlayScore = makeText('', 40, COLORS.yellow);
    this.overlayScore.anchor.set(0.5, 0.5);
    this.overlayScore.x = VIEW_W / 2;
    this.overlayScore.y = 355;
    this.overlay.addChild(this.overlayScore);
  }

  setWave(wave) {
    this.waveText.text = `WAVE ${wave}`;
  }

  setScore(score) {
    this.scoreText.text = String(score);
  }

  setCombo(combo) {
    this.comboText.text = combo >= 2 ? `COMBO x${combo}` : '';
  }

  setLives(lives) {
    const g = this.livesIcons;
    g.clear();
    for (let i = 0; i < lives; i += 1) {
      const x = VIEW_W - 24 - i * 34 - 26;
      const y = 34;
      g.beginFill(COLORS.magenta, 0.9);
      g.drawRoundedRect(x, y, 26, 9, 4);
      g.endFill();
      g.beginFill(COLORS.white, 0.9);
      g.drawRoundedRect(x + 3, y + 3, 20, 3, 1.5);
      g.endFill();
    }
  }

  // A one-line announcement under the HUD (power-up names, wave bonuses).
  flash(text, color, now, seconds = 1.6) {
    this.flashText.text = text;
    this.flashText.style.fill = color;
    this.flashUntil = now + seconds;
    const w = this.flashText.width + 28;
    const h = 32;
    this.flashBg.clear();
    this.flashBg.beginFill(0x05050f, 0.78);
    this.flashBg.drawRoundedRect(VIEW_W / 2 - w / 2, HUD_H + 34 - h / 2, w, h, 16);
    this.flashBg.endFill();
  }

  update(now) {
    const on = now < this.flashUntil;
    this.flashText.visible = on;
    this.flashBg.visible = on;
  }

  showOverlay({ title, titleColor, sub, score, hint, dim = 0.55 }) {
    this.overlayTitle.text = title;
    this.overlayTitle.style.fill = titleColor;
    this.overlaySub.text = sub || '';
    this.overlayScore.text = score || '';
    this.overlayHint.text = hint || '';
    this.overlayBg.clear();
    this.overlayBg.beginFill(0x05050f, dim);
    this.overlayBg.drawRect(0, 0, VIEW_W, 640);
    this.overlayBg.endFill();
    this.overlay.visible = true;
  }

  hideOverlay() {
    this.overlay.visible = false;
  }
}
