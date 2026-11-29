import { tuning } from './game/tuning.js';

// Context and sound nodes are created only when needed after player input.
export function createAudio({ onPlay = () => {} } = {}) {
  let ctx = null, muted = false, unlocked = false;
  function context() {
    if (!ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    return ctx;
  }
  function resume() {
    if (muted) return;
    try {
      unlocked = true;
      const c = context();
      if (c?.state === 'suspended') Promise.resolve(c.resume()).catch(() => {});
    } catch { /* Audio is optional. */ }
  }
  function play(name, combo = 1) {
    if (muted || !unlocked) return;
    const sound = tuning.audio.sounds[name];
    if (!sound) return;
    try {
      const c = context();
      if (!c || c.state === 'suspended') return;
      const osc = c.createOscillator(), gain = c.createGain();
      const pitch = name === 'swat' ? 1 + Math.min(Math.max(0, combo - 1), tuning.audio.comboCap) * tuning.audio.comboStep : 1;
      const start = c.currentTime, end = start + sound.duration;
      osc.type = sound.type;
      osc.frequency.setValueAtTime(sound.from * pitch, start);
      osc.frequency.exponentialRampToValueAtTime(sound.to * pitch, end);
      gain.gain.setValueAtTime(tuning.audio.gain, start);
      gain.gain.exponentialRampToValueAtTime(tuning.audio.fadeFloor, end);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(start); osc.stop(end);
      onPlay(name);
    } catch { /* Unavailable or interrupted audio must never stop play. */ }
  }
  return {
    isMuted: () => muted,
    setMuted(value) { muted = Boolean(value); if (ctx && muted) { try { Promise.resolve(ctx.suspend()).catch(() => {}); } catch {} } },
    toggleMuted() { this.setMuted(!muted); return muted; },
    resume,
    play,
  };
}
