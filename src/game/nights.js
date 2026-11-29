// M2 night settings; only the spawn cadence and moth mix vary.
export const NIGHT_COUNT = 7;
export const NIGHT_OVERRIDES = Object.freeze([
  [3.6, 2.0, 4, 35, 0.50],
  [3.4, 1.8, 4, 30, 0.50],
  [3.2, 1.6, 5, 25, 0.55],
  [3.0, 1.5, 5, 20, 0.60],
  [2.8, 1.4, 6, 15, 0.65],
  [2.6, 1.3, 6, 10, 0.70],
  [2.4, 1.2, 6, 5, 0.75],
].map(([startInterval, endInterval, maxAlive, unlockSec, mixWeight]) => Object.freeze({
  spawn: Object.freeze({ startInterval, endInterval, maxAlive }),
  moth: Object.freeze({ unlockSec, mixWeight }),
})));

function clampNight(night) {
  const value = Number(night);
  return Number.isNaN(value) ? 1 : Math.max(1, Math.min(NIGHT_COUNT, Math.trunc(value)));
}

export function getNightConfig(night) {
  const config = NIGHT_OVERRIDES[clampNight(night) - 1];
  return { spawn: { ...config.spawn }, moth: { ...config.moth } };
}

export function applyNight(tuningObj, night) {
  const applied = clampNight(night);
  const config = NIGHT_OVERRIDES[applied - 1];
  Object.assign(tuningObj.spawn, config.spawn);
  Object.assign(tuningObj.moth, config.moth);
  return applied;
}

export function nextNight(current, outcome) {
  const night = clampNight(current);
  return outcome === 'win' ? Math.min(NIGHT_COUNT, night + 1) : night;
}
