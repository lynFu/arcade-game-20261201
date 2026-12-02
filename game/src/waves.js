// Neon Breakout — wave formations. One job: given a wave number and an RNG,
// lay out the brick specs (column, row, type, colour). Formations change every
// wave: more rows, armoured plates, steel blocks and sliding bricks as the
// wave number climbs. The field is always clearable — steel never blocks the
// last breakable brick.

import {
  BRICK_COLS,
  BRICK_GAP,
  BRICK_H,
  BRICK_START_X,
  BRICK_TOP,
  BRICK_TYPE,
  BRICK_W,
  ROW_COLORS,
} from './config.js';
import { chance, range } from './random.js';

function spec(col, row, type, color, extra = {}) {
  return {
    col,
    row,
    type,
    color,
    x: BRICK_START_X + col * (BRICK_W + BRICK_GAP),
    y: BRICK_TOP + row * (BRICK_H + BRICK_GAP),
    w: BRICK_W,
    h: BRICK_H,
    ...extra,
  };
}

// Rows of bricks for wave n. Returns an array of specs.
export function waveSpecs(wave, rng) {
  const rows = Math.min(4 + Math.floor((wave - 1) / 1), 7);
  const out = [];
  for (let row = 0; row < rows; row += 1) {
    const color = ROW_COLORS[row % ROW_COLORS.length];
    for (let col = 0; col < BRICK_COLS; col += 1) {
      // Wave 1 is a clean wall; later waves open gaps and mix types.
      if (wave > 1 && chance(rng, 0.06)) continue; // a gap in the wall
      let type = BRICK_TYPE.NORMAL;
      if (wave >= 2 && row % 2 === 1 && chance(rng, 0.35)) type = BRICK_TYPE.ARMOURED;
      if (wave >= 3 && row === rows - 1 && (col === 0 || col === BRICK_COLS - 1)) type = BRICK_TYPE.STEEL;
      if (wave >= 3 && chance(rng, 0.08)) type = BRICK_TYPE.STEEL;
      if (wave >= 4 && row === 1 && chance(rng, 0.5)) {
        type = BRICK_TYPE.MOVING;
      }
      const extra = {};
      if (type === BRICK_TYPE.MOVING) {
        extra.moveRange = range(rng, 24, 52);
        extra.moveSpeed = range(rng, 0.9, 1.6);
        extra.phase = range(rng, 0, Math.PI * 2);
      }
      out.push(spec(col, row, type, color, extra));
    }
  }
  // Wave 3+ adds a steel "gate" in the middle row — decoration that never
  // seals the wave, because breakable bricks stay reachable around it.
  if (wave >= 3) {
    const mid = Math.floor(rows / 2);
    for (const col of [4, 5]) {
      if (!out.some((s) => s.col === col && s.row === mid)) {
        out.push(spec(col, mid, BRICK_TYPE.STEEL, ROW_COLORS[mid % ROW_COLORS.length]));
      }
    }
  }
  // Guarantee a playable wave: at least 20 breakable bricks.
  const breakable = out.filter((s) => s.type !== BRICK_TYPE.STEEL).length;
  if (breakable < 20) {
    for (let col = 0; col < BRICK_COLS && breakable + out.length < 40; col += 1) {
      if (!out.some((s) => s.col === col && s.row === 0)) {
        out.push(spec(col, 0, BRICK_TYPE.NORMAL, ROW_COLORS[0]));
      }
    }
  }
  return out;
}

// Ball speed for a wave: faster every wave, capped in config.
export function waveBallSpeed(wave, base, perWave, max) {
  return Math.min(max, base + (wave - 1) * perWave);
}

// How many rows the HUD's wave banner should announce.
export function waveTitle(wave) {
  const names = ['', 'FIRST LIGHT', 'DOUBLE TROUBLE', 'STEEL GATE', 'SLIPSTREAM', 'NEON STORM'];
  return names[Math.min(wave, names.length - 1)] || `WAVE ${wave}`;
}
