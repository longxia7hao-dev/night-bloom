export class SceneManager {
  constructor() {
    this.current = null;
    this._queue = null;
  }

  change(scene) {
    this._queue = scene;
  }

  _flush() {
    if (!this._queue) return;
    const next = this._queue;
    this._queue = null;
    if (this.current && this.current.leave) this.current.leave();
    this.current = next;
    if (this.current && this.current.enter) this.current.enter();
  }

  update(dt, now) {
    this._flush();
    if (this.current && this.current.update) this.current.update(dt, now);
    this._flush();
  }

  draw(ctx, size) {
    if (this.current && this.current.draw) this.current.draw(ctx, size);
  }

  onResize(size) {
    if (this.current && this.current.onResize) this.current.onResize(size);
  }
}
