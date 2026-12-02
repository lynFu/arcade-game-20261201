// Neon Breakout — all sound is synthesized with WebAudio. No audio files.
// The context is created lazily on the first user gesture; every call is safe
// before that (it simply does nothing), so headless runs stay silent and clean.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Call from a user gesture. Safe to call repeatedly.
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.35;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      this.startMusic();
    } catch {
      // No audio device (headless): stay silent.
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  // One oscillator blip with an exponential decay envelope.
  tone(freq, dur, type = 'square', vol = 0.5, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Ignore audio errors; the game must never depend on sound.
    }
  }

  paddleHit() {
    this.tone(220, 0.07, 'square', 0.35, 180);
  }

  wallHit() {
    this.tone(160, 0.05, 'square', 0.22, 140);
  }

  // Pitch climbs with the combo so a hot streak sounds hotter.
  brickHit(combo) {
    const base = 340 + Math.min(combo, 12) * 28;
    this.tone(base, 0.08, 'square', 0.4, base * 1.6);
  }

  steelHit() {
    this.tone(110, 0.06, 'sawtooth', 0.3, 90);
  }

  powerup() {
    this.tone(520, 0.09, 'sine', 0.45, 780);
    this.tone(780, 0.12, 'sine', 0.4, 1170, 0.08);
  }

  laserShot() {
    this.tone(880, 0.08, 'sawtooth', 0.22, 220);
  }

  serve() {
    this.tone(300, 0.1, 'sine', 0.4, 520);
  }

  loseLife() {
    this.tone(320, 0.28, 'sawtooth', 0.4, 70);
    this.tone(160, 0.35, 'square', 0.3, 55, 0.1);
  }

  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.4, null, i * 0.09));
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.4, null, i * 0.18));
  }

  // A quiet two-bar bass pulse. Only runs after unlock, so it never
  // autoplays; the timer is cheap and stops itself when muted.
  startMusic() {
    if (this.musicTimer !== null || !this.ctx) return;
    const bass = [55, 0, 65.41, 0, 49, 0, 58.27, 0];
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx) return;
      const note = bass[this.musicStep % bass.length];
      this.musicStep += 1;
      if (note > 0) this.tone(note, 0.2, 'triangle', 0.16);
    }, 230);
  }
}
