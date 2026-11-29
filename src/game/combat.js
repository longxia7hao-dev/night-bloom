// Resolve against the displayed lamp position; pointer coordinates are irrelevant.
export function resolveTap({ lamp, pests, tuning }) {
  if (lamp.speed > tuning.swat.maxLampSpeed) return { hit: false, reason: 'tooFast' };
  let nearest = -1;
  let nearestDistance = Infinity;
  for (let i = 0; i < pests.length; i++) {
    const pest = pests[i];
    if (pest.telegraph > 0) continue;
    const distance = Math.hypot(pest.x - lamp.x, pest.y - lamp.y);
    if (distance <= tuning.lamp.radius && distance < nearestDistance) {
      nearest = i;
      nearestDistance = distance;
    }
  }
  if (nearest < 0) return { hit: false, reason: 'miss' };
  return { hit: true, pest: pests.splice(nearest, 1)[0] };
}

// A steady pest near the pause control takes priority over opening the menu.
// Check the same pest that a swat would select, without changing the pest list.
export function shouldSwatOnControl({ lamp, pests, tapPoint, tuning }) {
  const result = resolveTap({ lamp, pests: pests.slice(), tuning });
  return result.hit && Math.hypot(result.pest.x - tapPoint.x, result.pest.y - tapPoint.y) <= tuning.lamp.radius;
}
