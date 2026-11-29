// Pure round state; the lamp position is supplied by the caller.
export function createGameState({ tuning, isLampOnPlant }) {
  let growth = 0;
  let hp = tuning.hpMax;
  let kills = 0;
  let bugPoints = 0;
  let combo = 0;
  let comboTimer = 0;
  let elapsed = 0;
  let growthHoldTimer = 0;
  let outcome = null;
  let paused = false;

  const state = {
    get growth() { return growth; },
    get hp() { return hp; },
    get kills() { return kills; },
    get combo() { return combo; },
    get comboTimer() { return comboTimer; },
    get elapsed() { return elapsed; },
    get remaining() { return Math.max(0, tuning.roundSeconds - elapsed); },
    get growthHoldTimer() { return growthHoldTimer; },
    get outcome() { return outcome; },
    get paused() { return paused; },
    get lampOnPlant() { return isLampOnPlant(); },
    update(dt) {
      if (paused || outcome) return;
      dt = Math.max(0, Math.min(dt, tuning.sim.maxDt));
      dt = Math.min(dt, Math.max(0, tuning.roundSeconds - elapsed));
      elapsed += dt;
      if (tuning.roundSeconds - elapsed < 1e-9) elapsed = tuning.roundSeconds;
      if (combo > 0) {
        comboTimer = Math.max(0, comboTimer - dt);
        if (comboTimer === 0) combo = 0;
      }
      if (isLampOnPlant()) {
        growthHoldTimer = 0;
      } else {
        const before = growthHoldTimer;
        growthHoldTimer = Math.min(tuning.lamp.growthHoldDelay, before + dt);
        const growingTime = Math.max(0, dt - Math.max(0, tuning.lamp.growthHoldDelay - before));
        growth = Math.min(tuning.bloom.goal, growth + tuning.growthRate * growingTime);
      }
      if (growth >= tuning.bloom.goal) outcome = 'win';
      else if (elapsed >= tuning.roundSeconds) outcome = 'dawn';
    },
    testSetGrowth(value) { growth = Math.max(0, Math.min(tuning.bloom.goal, value)); },
    get firstBloomed() { return growth >= tuning.bloom.first; },
    pause() { paused = true; },
    resume() { paused = false; },
    damage(amount = 1) {
      if (paused || outcome) return;
      hp = Math.max(0, hp - amount);
      if (hp === 0) outcome = 'lose';
    },
    registerKill(points = 5) {
      if (paused || outcome) return;
      kills += 1;
      bugPoints += points;
      combo = comboTimer > 0 ? combo + 1 : 1;
      comboTimer = tuning.combo.window;
    },
    score() {
      return growth * 10 + bugPoints + hp * 50 +
        (outcome === 'win' ? state.remaining * 2 + tuning.score.winBonus : 0);
    },
    computeScore() { return state.score(); },
    spawnInterval() {
      // Ramps from start to end while the first flower grows; after it opens, bugs come faster still.
      const ramp = Math.min(growth, tuning.bloom.first) / tuning.bloom.first;
      const base = tuning.spawn.startInterval + (tuning.spawn.endInterval - tuning.spawn.startInterval) * ramp;
      return growth >= tuning.bloom.first ? base * tuning.bloom.spawnMul : base;
    },
    maxAlive() {
      return tuning.spawn.maxAlive + (growth >= tuning.bloom.first ? tuning.bloom.extraAlive : 0);
    },
  };
  return state;
}
