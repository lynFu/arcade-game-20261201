// Neon Breakout — shared constants: playfield size, layout, palette, scoring.
// One job: every number the rest of the game agrees on lives here.

export const VIEW_W = 960;
export const VIEW_H = 640;

export const HUD_H = 72;
export const BRICK_TOP = 96;
export const BRICK_COLS = 10;
export const BRICK_W = 84;
export const BRICK_H = 26;
export const BRICK_GAP = 6;
export const BRICK_START_X = 30;

export const PADDLE_Y = VIEW_H - 36;
export const PADDLE_H = 14;
export const PADDLE_W = 112;
export const PADDLE_WIDE_W = 172;
export const PADDLE_SPEED = 620;

export const BALL_R = 7;
export const BALL_BASE_SPEED = 380;
export const BALL_SPEED_PER_WAVE = 26;
export const BALL_MAX_SPEED = 660;
export const BALL_SLOW_FACTOR = 0.62;

export const START_LIVES = 3;
export const MAX_LIVES = 5;

export const POWERUP_FALL_SPEED = 150;
export const POWERUP_DROP_CHANCE = 0.16;
export const BOLT_SPEED = 720;
export const LASER_SECONDS = 9;
export const WIDE_SECONDS = 10;
export const SLOW_SECONDS = 8;

export const WAVE_CLEAR_BONUS = 500;

// Neon-on-dark palette. Brick rows cycle through ROW_COLORS by row index.
export const COLORS = {
  bg: 0x070716,
  bgGrid: 0x1a1a3a,
  hudLine: 0x2a2a55,
  text: 0xf2f2ff,
  dimText: 0x9a9ac2,
  cyan: 0x00f0ff,
  magenta: 0xff2bd6,
  yellow: 0xffe600,
  green: 0x39ff6a,
  orange: 0xff7a1a,
  purple: 0xa06bff,
  red: 0xff3b5b,
  steel: 0x8a8fa8,
  steelDark: 0x565b70,
  white: 0xffffff,
};

export const ROW_COLORS = [
  COLORS.magenta,
  COLORS.orange,
  COLORS.yellow,
  COLORS.green,
  COLORS.cyan,
  COLORS.purple,
  COLORS.magenta,
];

// Points per brick type. Armoured pays per hit, so a 2-hit brick pays 50 + 100.
export const POINTS = {
  normal: 50,
  armouredHit: 50,
  armouredBreak: 100,
  moving: 150,
  steel: 0,
};

export const BRICK_TYPE = {
  NORMAL: 'normal',
  ARMOURED: 'armoured',
  STEEL: 'steel',
  MOVING: 'moving',
};

// Falling capsule kinds: label, colour, and the one-line name the HUD flashes.
export const POWERUP_KINDS = {
  M: { label: 'M', name: 'MULTI-BALL', color: COLORS.magenta },
  W: { label: 'W', name: 'WIDE PADDLE', color: COLORS.cyan },
  L: { label: 'L', name: 'LASER', color: COLORS.yellow },
  S: { label: 'S', name: 'SLOW BALL', color: COLORS.green },
  E: { label: 'E', name: 'EXTRA LIFE', color: COLORS.red },
};
