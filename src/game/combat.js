import { BUG_TYPES } from './roster.js';

const typeOf = p => BUG_TYPES[p.type] ?? BUG_TYPES.beetle;

// Which bug a swat at the lamp would hit (no side effects). Airborne hoppers cannot be hit.
export function pickTarget({ lamp, pests, tuning }) {
  let nearest = null, nearestDistance = Infinity, airborne = false;
  for (const pest of pests) {
    if (pest.telegraph > 0) continue;
    const distance = Math.hypot(pest.x - lamp.x, pest.y - lamp.y);
    if (distance > tuning.lamp.radius) continue;
    if (pest.air > 0) { airborne = true; continue; }
    if (distance < nearestDistance) { nearest = pest; nearestDistance = distance; }
  }
  return { pest: nearest, airborne };
}

// Resolve against the displayed lamp position; pointer coordinates are irrelevant.
// `bugs` is the pests module (createPests). Returns { hit, reason, kills: [pest], hurt: [pest], firefly }.
export function resolveTap({ lamp, bugs, tuning }) {
  if (lamp.speed > tuning.swat.maxLampSpeed) return { hit: false, reason: 'tooFast', kills: [], hurt: [] };
  const { pest, airborne } = pickTarget({ lamp, pests: bugs.pests, tuning });
  if (!pest) return { hit: false, reason: airborne ? 'airborne' : 'miss', kills: [], hurt: [] };
  if (typeOf(pest).friendly) { bugs.remove(pest); return { hit: true, firefly: pest, kills: [], hurt: [] }; }
  const kills = [], hurt = [];
  // Aphids come in swarms: one swat squashes every aphid under the light.
  const targets = pest.type === 'aphid'
    ? bugs.pests.filter(p => p.type === 'aphid' && p.telegraph <= 0 && Math.hypot(p.x - lamp.x, p.y - lamp.y) <= tuning.lamp.radius)
    : [pest];
  for (const target of targets) {
    const outcome = bugs.hit(target, 1);
    if (outcome === 'killed') kills.push(target); else if (outcome === 'hurt') hurt.push(target);
  }
  return { hit: true, kills, hurt, pest };
}

// A steady pest near the pause control takes priority over opening the menu.
// Check the same pest that a swat would select, without changing the pest list.
export function shouldSwatOnControl({ lamp, pests, tapPoint, tuning }) {
  if (lamp.speed > tuning.swat.maxLampSpeed) return false;
  const { pest } = pickTarget({ lamp, pests, tuning });
  return Boolean(pest) && Math.hypot(pest.x - tapPoint.x, pest.y - tapPoint.y) <= tuning.lamp.radius;
}
