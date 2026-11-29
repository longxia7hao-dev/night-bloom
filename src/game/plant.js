import { drawArt } from '../art.js';
import { darknessAlpha } from './darkness.js';
import { tuning as defaultTuning } from './tuning.js';

export function silhouetteAlpha(brightness) {
  return Math.max(0, Math.min(1, (brightness - (1 - darknessAlpha)) / darknessAlpha));
}

export function glowTarget(state, tuning) {
  return !state.paused && !state.outcome && !state.lampOnPlant && state.growthHoldTimer >= tuning.lamp.growthHoldDelay;
}

export function stageForGrowth(growth, thresholds = defaultTuning.stageThresholds) {
  let stage = 0;
  for (let i = 0; i < thresholds.length; i++) if (growth >= thresholds[i]) stage = i;
  return stage;
}

// Monotonic stage selection also prevents noisy inputs from toggling a threshold.
export function createPlant({ tuning, bounceScale = tuning.presentation.bounceScale, growth = 0 }) {
  const p = tuning.presentation;
  let stage = stageForGrowth(growth), previousStage = stage;
  let transition = p.transitionSec, shake = 0, elapsed = 0, outcome = null, glow = 0;
  return {
    get stage() { return stage; },
    get previousStage() { return previousStage; },
    get transitionProgress() { return Math.min(1, transition / p.transitionSec); },
    get shakeRemaining() { return shake; },
    damage() { shake = p.shakeSec; },
    update(dt, nextGrowth, nextOutcome = null, growing = false) {
      dt = Math.max(0, Math.min(dt, tuning.sim.maxDt));
      glow = growing ? Math.min(1, glow + dt / p.growthGlowFadeSec) : Math.max(0, glow - dt / p.growthGlowFadeSec);
      transition = Math.min(p.transitionSec, transition + dt);
      shake = Math.max(0, shake - dt);
      elapsed += dt;
      outcome = nextOutcome;
      const nextStage = stageForGrowth(nextGrowth);
      if (nextStage > stage) {
        previousStage = stage;
        stage = nextStage;
        transition = 0;
      }
    },
    drawSilhouette(ctx, layout, lamp, growing) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.arc(lamp.x, lamp.y, tuning.lamp.radius, 0, Math.PI * 2, true);
      ctx.clip();
      if (growing && glow > 0) {
        const radius = p.growthGlowRadius * layout.plantScale;
        const y = layout.potBottom - p.plantHeight * layout.plantScale / 2;
        const gradient = ctx.createRadialGradient(layout.anchor.x, y, 0, layout.anchor.x, y, radius);
        const pulse = (1 + Math.sin(elapsed * Math.PI * 2 * Math.min(p.growthGlowPulseHz, 1))) / 2;
        gradient.addColorStop(0, `rgba(180, 210, 105, ${p.growthGlowAlpha * glow * (0.8 + 0.2 * pulse)})`);
        gradient.addColorStop(1, "rgba(180, 210, 105, 0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(layout.anchor.x - radius, y - radius, radius * 2, radius * 2);
      }
      // Account for the plant already transmitted through the darkness.
      ctx.globalAlpha *= silhouetteAlpha(p.plantSilhouetteBrightness);
      this.draw(ctx, layout);
      ctx.restore();
    },
    draw(ctx, layout) {
      const progress = this.transitionProgress;
      const bounce = Math.sin(Math.PI * progress) * bounceScale;
      const pulse = outcome === 'win' ? p.winPulse * (1 + Math.sin(elapsed * Math.PI * 2 * p.outcomeHz)) / 2 : 0;
      const droop = outcome && outcome !== 'win' ? p.loseScale : 1;
      const jitter = shake > 0 ? Math.sin((p.shakeSec - shake) * Math.PI * 2 * p.shakeHz) * p.shakeAmplitude * shake / p.shakeSec : 0;
      ctx.save();
      ctx.translate(layout.anchor.x + jitter, layout.potBottom);
      ctx.scale(layout.plantScale * (1 + bounce + pulse), layout.plantScale * (1 + bounce + pulse) * droop);
      if (outcome && outcome !== 'win') ctx.globalAlpha *= p.loseAlpha;
      const x = -p.plantWidth / 2, y = -p.plantHeight;
      // Keep the old stage fully opaque underneath; fading both made the pot see-through mid-transition.
      if (progress < 1) drawArt(ctx, `plant_${previousStage}`, x, y, p.plantWidth, p.plantHeight);
      drawArt(ctx, `plant_${stage}`, x, y, p.plantWidth, p.plantHeight, { alpha: progress });
      ctx.restore();
    },
  };
}
