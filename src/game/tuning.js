// The mature plant keeps the same foliage as its bud opens.
const matureLeafTargets = [[145, 447], [225, 337], [284, 357], [368, 442]];

// Starting values from SPEC §1.8; intentionally mutable for future tuning.
export const tuning = {
  roundSeconds: 200, // SPEC §1.8: dawn limit
  growthRate: 2.2, // 2026-11-29: two blooms per night (goal 200), so roughly double the old 1.15
  // 2026-11-29 睿哥: each night grows two flowers. The first opens at `first`; from then on bugs come
  // faster and more at once; the night is won when the second opens at `goal`.
  bloom: { first: 100, goal: 200, spawnMul: 0.6, extraAlive: 2, bannerSec: 2.8 },
  // Growth needed to reach each plant art stage: 0-3 grow, 4 = first flower, 5 = second bud, 6 = both open.
  stageThresholds: [0, 20, 45, 70, 100, 150, 200],
  hpMax: 3, // SPEC §1.8: starting health
  lamp: {
    radius: 150, // SPEC §1.8: light radius
    plantRadius: 320, // SPEC §1.8: plant detection radius
    maxSpeed: 6000, // 2026-11-29 playtest: 725 felt laggy on phone ("doesn't follow the finger"); lamp now tracks the finger. Swat steadiness still uses swat.maxLampSpeed
    touchOffsetY: 90, // SPEC §1.8: touch offset
    growthHoldDelay: 0.3, // SPEC §1.8: delay before growth
  },
  pause: { tapSlopPx: 12 }, // maximum pointer displacement in CSS pixels
  swat: { maxLampSpeed: 450, speedSmoothing: 0.08 },
  pest: {
    arriveRadius: 60, // SPEC §1.8: arrival radius
    attachRadius: 24, // 2026-11-29: pest latches on once this close to its leaf target
    attachSec: 2.5, // 2026-11-29: grace period on the leaves (HP flashes) before the bite lands
    leafTargets: [ // [x, y] on a green stem in both this sprite and the next stage (512×768)
      [[235, 444], [245, 460], [255, 465]],
      [[226, 377], [309, 444], [354, 409]],
      [[161, 452], [222, 343], [279, 390], [365, 461]],
      matureLeafTargets,
      matureLeafTargets,
      matureLeafTargets,
      matureLeafTargets,
    ],
    telegraphSec: 1, // pre-entry warning duration
    flashHz: 2, // low-area eye flash cycles per second
    spriteSize: 80, // placeholder pest display size
    eyeRadius: 3, // small warning dots
    eyeSpacing: 10, // distance between eye dots
  },
  tap: {
    get radius() { return tuning.lamp.radius; }, // D2: producer-approved shared light and swat radius
  },
  beetle: {
    speed: 48, // SPEC §1.8: beetle speed
    litSpeedMul: 0.7, // SPEC §1.8: speed multiplier in light
    lightAversion: 0.25, // SPEC §1.8: aversion steering weight
  },
  moth: {
    speed: 78, // SPEC §1.8: moth speed
    unlockSec: 35, // SPEC §1.8: unlock time
    mixWeight: 0.5, // moth probability after unlock
    lightBias: 0.35, // SPEC §1.8: attraction steering weight
    lightRangeMul: 1.2, // SPEC §1.8: attraction range multiplier
    snakeFrequency: 2, // oscillation cycles per second
    snakeStrength: 0.3, // lateral steering relative to plant direction
  },
  spawn: {
    startInterval: 3.6, // SPEC §1.8: initial spawn interval
    endInterval: 2.0, // SPEC §1.8: final spawn interval
    maxAlive: 4, // SPEC §1.8: simultaneous pest limit
  },
  // Presentation only; independent of the SPEC §1.8 gameplay values.
  presentation: { steadyToastSec: 2.5, fastLightFade: 0.6, fastFadeSec: 0.1, trailDuration: 0.15, trailSampleSec: 0.03, trailAlpha: 0.28, trailWidth: 5, fastEdgeAlpha: 0.55, fastEdgeWidth: 8, fastRingScale: 1.35, plantWidth: 512, plantHeight: 768, plantScalePortrait: 1, plantScaleLandscape: 0.74, plantSilhouetteBrightness: 0.2, // Target range 0.15–0.25
    growthGlowAlpha: 0.12, growthGlowFadeSec: 0.3, growthGlowPulseHz: 0.5, growthGlowRadius: 280, transitionSec: 0.25, bounceScale: 0.08, shakeSec: 0.4, shakeAmplitude: 6, shakeHz: 8, outcomeHz: 0.8, winPulse: 0.04, loseScale: 0.9, loseAlpha: 0.65 },
  audio: {
    gain: 0.035, fadeFloor: 0.0001, comboStep: 0.04, comboCap: 5,
    sounds: {
      swat: { from: 520, to: 330, duration: 0.09, type: 'sine' },
      miss: { from: 300, to: 240, duration: 0.07, type: 'sine' },
      damage: { from: 220, to: 130, duration: 0.16, type: 'triangle' },
      stage: { from: 420, to: 660, duration: 0.18, type: 'sine' },
      win: { from: 440, to: 880, duration: 0.3, type: 'sine' },
      lose: { from: 300, to: 145, duration: 0.3, type: 'triangle' },
      dawn: { from: 340, to: 210, duration: 0.4, type: 'sine' },
    },
  },
  effects: { duration: 0.5, smokeCount: 6, smokeSpread: 22, smokeRadius: 7, rippleRadius: 24, lineWidth: 3 },
  combo: {
    window: 2.0, // SPEC §1.8: combo duration
  },
  score: {
    winBonus: 500, // SPEC §1.8: victory bonus
  },
  sim: {
    maxDt: 0.1, // SPEC §1.8: maximum simulation step
  },
  tutorial: {
    waitSec: 1.5, // pause on the final frame before a replay
    bounceScale: 0.3,
    unlitPlantAlpha: 0.65, // tutorial-only visibility above the darkness
    endAnimationSec: 1,
    seg1End: 2.0, // SPEC §1.8: first segment end
    seg2End: 5.0, // SPEC §1.8: second segment end
    maxReplays: 2, // SPEC §1.8: automatic replay limit
  },
};

export default tuning;
