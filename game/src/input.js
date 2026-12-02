// Neon Breakout — keyboard + mouse input. One job: turn DOM events into game
// state (pointer x in logical coordinates, held keys, one-shot actions) and
// nothing else. The game polls this; it never touches the DOM itself.

export class InputHandler {
  // toLogical maps a client (x, y) to logical game coordinates.
  constructor(canvas, toLogical) {
    this.toLogical = toLogical;
    this.pointerX = null;
    this.keys = new Set();
    this.queue = [];
    this.onFirstGesture = null;
    this._gestured = false;

    const gesture = () => {
      if (!this._gestured) {
        this._gestured = true;
        if (this.onFirstGesture) this.onFirstGesture();
      }
    };

    window.addEventListener('pointermove', (e) => {
      gesture();
      this.pointerX = this.toLogical(e.clientX, e.clientY).x;
    });
    window.addEventListener('pointerdown', (e) => {
      gesture();
      this.pointerX = this.toLogical(e.clientX, e.clientY).x;
      this.queue.push('tap');
    });
    window.addEventListener('keydown', (e) => {
      gesture();
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) {
        if (e.code === 'Space' || e.code === 'Enter') this.queue.push('tap');
        if (e.code === 'KeyR') this.queue.push('restart');
        if (e.code === 'KeyM') this.queue.push('mute');
        if (e.code === 'KeyP') this.queue.push('pause');
      }
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  get left() {
    return this.keys.has('ArrowLeft') || this.keys.has('KeyA');
  }

  get right() {
    return this.keys.has('ArrowRight') || this.keys.has('KeyD');
  }

  // Drain one-shot actions queued since the last frame.
  drain() {
    const out = this.queue;
    this.queue = [];
    return out;
  }
}
